const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const vm = require("node:vm");

const read = (file, encoding = "utf8") => readFileSync(join(__dirname, "../public", file), encoding);

test("install icons work offline and resolve within the hosted garden", () => {
  const manifest = JSON.parse(read("manifest.webmanifest"));
  const worker = read("sw.js");
  const html = read("index.html");
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.start_url, "./");
  assert.equal(manifest.scope, "./");
  for (const size of [180, 192, 512]) {
    const src = size === 180
      ? html.match(/rel="apple-touch-icon"[^>]+href="([^"]+)"/)[1]
      : manifest.icons.find(icon => icon.sizes === `${size}x${size}`).src;
    assert.ok(src.startsWith("./assets/"));
    assert.ok(worker.includes(`"${src}"`));
    const png = read(src, null);
    assert.equal(png.readUInt32BE(16), size);
    assert.equal(png.readUInt32BE(20), size);
  }
});

// Run the actual handlers with an in-memory browser and no access to a journal.
function fixture(userAgent, standalone = false) {
  const nodes = new Map();
  const window = new EventTarget();
  window.matchMedia = () => new EventTarget();
  const document = {
    querySelector(id) {
      if (!nodes.has(id)) nodes.set(id, Object.assign(new EventTarget(), {
        hidden: true,
        showModal() { this.open = true; },
        close() { this.open = false; },
      }));
      return nodes.get(id);
    },
  };
  const context = vm.createContext({
    window, document, location: { protocol: "https:" }, navigator: { userAgent, standalone },
  });
  const run = code => vm.runInContext(code, context);
  run(read("app.js").replace(/^initialize\(\);/m, ""));
  run("state = normalizeState(null)");
  const element = name => document.querySelector("#install-" + name);
  const click = name => element(name).dispatchEvent(new Event("click"));
  return { window, run, click, element, context };
}

test("iPhone guide reminds only for saved notes, including earlier harvests", () => {
  const { element, click, run } = fixture("iPhone");
  click("garden");
  assert.equal(element("ios").hidden, false);
  assert.equal(element("backup").hidden, true);
  run('state.threads.push({ status: "removed", entries: [{}] })');
  click("garden");
  assert.equal(element("backup").hidden, true);
  run('state.threads.push({ status: "harvested", gardenId: "past", entries: [{}] })');
  click("garden");
  assert.equal(element("backup").hidden, false);
  assert.equal(fixture("iPhone", true).element("garden").hidden, true);
});

test("install backup can be restored without removed notes or the tab draft", async () => {
  const { run, context, click, element } = fixture("iPad");
  let download;
  const link = { click() { download = link.href; }, remove() {} };
  context.document.createElement = () => link;
  context.document.body = { append() {} };
  context.window.setTimeout = () => {};
  context.URL = { createObjectURL: blob => blob };
  context.Blob = Blob;
  context.sessionStorage = { getItem: () => JSON.stringify({ values: ["unfinished"] }) };
  run(`const now = new Date().toISOString();
    const sample = {
      id: "seed", title: "Notebook", status: "active", gardenId: state.activeGardenId,
      plantFamily: 1, createdAt: now, updatedAt: now, tags: [],
      entries: [{ id: "one", createdAt: now, body: "First snow" }],
    };
    state.threads.push(sample, { ...sample, id: "deleted", status: "removed" });`);
  click("garden");
  assert.equal(element("draft").hidden, false);
  assert.equal(download, undefined);
  click("export");
  assert.match(link.download, /\.json$/);
  context.backup = await download.text();
  assert.doesNotMatch(context.backup, /unfinished|deleted/);
  const restored = run("validateBackup(JSON.parse(backup))");
  assert.equal(restored.threads.length, 1);
  assert.equal(restored.threads[0].entries[0].body, "First snow");
});

test("an install offer is used once, with manual steps on dismissal", async () => {
  const { window, click, element } = fixture("Android");
  let attempts = 0;
  const offer = new Event("beforeinstallprompt", { cancelable: true });
  offer.prompt = async () => { attempts++; return { outcome: "dismissed" }; };
  window.dispatchEvent(offer);
  assert.ok(offer.defaultPrevented);
  click("garden");
  assert.equal(attempts, 0);
  assert.equal(element("confirm").hidden, false);
  click("confirm");
  await new Promise(resolve => setImmediate(resolve));
  click("confirm");
  assert.equal(attempts, 1);
  assert.equal(element("manual").hidden, false);
  assert.equal(element("android").hidden, false);
  window.dispatchEvent(new Event("appinstalled"));
  assert.equal(element("dialog").open, false);
  assert.equal(element("garden").hidden, true);
});
