const DB_NAME = "memory-garden";
const DB_VERSION = 1;
const STORE_NAME = "garden-state";
const STATE_KEY = "main";
const MAX_PLOTS = 7;

const elements = {
  gardenName: document.querySelector("#garden-name"),
  gardenYear: document.querySelector("#garden-year"),
  threadCount: document.querySelector("#thread-count"),
  threadListButton: document.querySelector("#thread-list-button"),
  threadListDialog: document.querySelector("#thread-list-dialog"),
  threadList: document.querySelector("#thread-list"),
  plots: document.querySelector("#plots"),
  birdMessage: document.querySelector("#bird-message"),
  speechCard: document.querySelector("#speech-card"),
  birdButton: document.querySelector("#bird-button"),
  usePromptButton: document.querySelector("#use-prompt-button"),
  archiveButton: document.querySelector("#archive-button"),
  ringsButton: document.querySelector("#rings-button"),
  treeRingsTree: document.querySelector("#tree-rings-tree"),
  threadDialog: document.querySelector("#thread-dialog"),
  ringsDialog: document.querySelector("#rings-dialog"),
  archiveDialog: document.querySelector("#archive-dialog"),
  threadDate: document.querySelector("#thread-date"),
  threadTitle: document.querySelector("#thread-title"),
  threadPlantPortrait: document.querySelector("#thread-plant-portrait"),
  threadPlantArt: document.querySelector("#thread-plant-art"),
  threadGrowthLabel: document.querySelector("#thread-growth-label"),
  entryStream: document.querySelector("#entry-stream"),
  entryForm: document.querySelector("#entry-form"),
  entryInput: document.querySelector("#entry-input"),
  saveStatus: document.querySelector("#save-status"),
  tagsToggle: document.querySelector("#tags-toggle"),
  tagEditor: document.querySelector("#tag-editor"),
  tagList: document.querySelector("#tag-list"),
  tagInput: document.querySelector("#tag-input"),
  addTagButton: document.querySelector("#add-tag-button"),
  harvestButton: document.querySelector("#harvest-button"),
  removeThreadButton: document.querySelector("#remove-thread-button"),
  threadActions: document.querySelector("#thread-actions"),
  ringsList: document.querySelector("#rings-list"),
  nextGardenName: document.querySelector("#next-garden-name"),
  cancelArchiveButton: document.querySelector("#cancel-archive-button"),
  confirmArchiveButton: document.querySelector("#confirm-archive-button"),
  toast: document.querySelector("#toast"),
};

let db;
let state;
let openThreadId = null;
let suggestionText = "";
let typeTimer = null;
let toastTimer = null;
let stateNormalizationChanged = false;
let currentSuggestion;
let suggestionIndex = 0;
let deckDay;
let deck;
let online = false;
const onlineToggle = document.querySelector("#online");
const reflect = document.querySelector("#reflect");
const reflection = document.querySelector("#reflection");
let suggestionRequest = 0;
let modelRetryAt = 0;
let availabilityCheck = null;
let pendingListPrompt = "";

async function modelAvailable() {
  if (!online || !navigator.onLine || Date.now() < modelRetryAt) return false;
  if (!availabilityCheck) {
    availabilityCheck = (async () => {
      try {
        const response = await fetch("/api/availability", { cache: "no-store", signal: AbortSignal.timeout(2000) });
        const data = response.ok ? await response.json() : null;
        if (data?.available !== true) throw new Error("Model not configured");
        return true;
      } catch {
        modelRetryAt = Date.now() + 5 * 60 * 1000;
        return false;
      } finally {
        availabilityCheck = null;
      }
    })();
  }
  return availabilityCheck;
}

async function modelRequest(url, body) {
  if (!await modelAvailable() || !online) throw new Error("Model unavailable");
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!response.ok) throw new Error("Model unavailable");
    return await response.json();
  } catch (error) {
    modelRetryAt = Date.now() + 5 * 60 * 1000;
    throw error;
  } finally {
    window.clearTimeout(timer);
  }
}

function uid(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

function createInitialState() {
  const now = new Date().toISOString();
  return {
    version: 1,
    activeGardenId: uid("garden"),
    gardens: [
      {
        id: null,
        name: "My first garden",
        createdAt: now,
        archivedAt: null,
      },
    ],
    threads: [],
  };
}

function normalizeState(value) {
  const normalized = value || createInitialState();
  stateNormalizationChanged = false;

  if (!normalized.gardens[0].id) {
    normalized.gardens[0].id = normalized.activeGardenId;
    stateNormalizationChanged = true;
  }

  if (normalized.plotLayoutVersion !== 7) {
    for (const garden of normalized.gardens) {
      const usedPlots = new Set();
      const threads = normalized.threads
        .filter(
          (thread) =>
            thread.gardenId === garden.id && thread.status === "active",
        )
        .sort(
          (a, b) =>
            (a.plotIndex ?? Number.MAX_SAFE_INTEGER) -
              (b.plotIndex ?? Number.MAX_SAFE_INTEGER) ||
            new Date(a.createdAt) - new Date(b.createdAt),
        );

      for (const thread of threads) {
        const plotIsAvailable =
          Number.isInteger(thread.plotIndex) &&
          thread.plotIndex >= 0 &&
          thread.plotIndex < MAX_PLOTS &&
          !usedPlots.has(thread.plotIndex);

        if (plotIsAvailable) {
          usedPlots.add(thread.plotIndex);
          continue;
        }

        const openPlot = Array.from(
          { length: MAX_PLOTS },
          (_, index) => index,
        ).find((index) => !usedPlots.has(index));

        if (openPlot !== undefined) {
          thread.plotIndex = openPlot;
          usedPlots.add(openPlot);
        }
      }
    }

    normalized.plotLayoutVersion = 7;
    stateNormalizationChanged = true;
  }

  return normalized;
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function readState() {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readonly");
    const request = transaction.objectStore(STORE_NAME).get(STATE_KEY);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function saveState() {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readwrite");
    transaction.objectStore(STORE_NAME).put(state, STATE_KEY);
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error || new Error("Local save aborted"));
  });
}

function activeGarden() {
  return state.gardens.find((garden) => garden.id === state.activeGardenId);
}

function activeThreads() {
  return state.threads.filter(
    (thread) =>
      thread.gardenId === state.activeGardenId && thread.status === "active",
  );
}

function threadById(id) {
  return state.threads.find((thread) => thread.id === id);
}

function growthStage(thread) {
  return Math.min(4, Math.max(1, thread.entries.length));
}

function isDormant(thread) {
  return thread.entries.length > 0 && dayNumber(Date.now()) - dayNumber(thread.entries.at(-1).createdAt) >= 21;
}

function plantClassName(thread, baseClass) {
  const dormantClass = isDormant(thread) ? " dormant" : "";
  return `${baseClass} family-${thread.plantFamily} stage-${growthStage(thread)}${dormantClass}`;
}

function growthLabel(thread) {
  if (isDormant(thread)) return "Resting and ready for attention";
  return [
    "A newly planted seed",
    "Sending up its first leaves",
    "Growing into itself",
    "In full bloom",
  ][growthStage(thread) - 1];
}

function formatDate(value, withTime = false) {
  const options = withTime
    ? {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      }
    : { month: "long", day: "numeric", year: "numeric" };
  return new Intl.DateTimeFormat(undefined, options).format(new Date(value));
}

function renderGarden() {
  const garden = activeGarden();
  const threads = activeThreads();
  elements.gardenName.textContent = garden.name;
  elements.gardenYear.textContent = new Date().toLocaleDateString(undefined, {
    weekday: "short", month: "short", day: "numeric", year: "numeric",
  });
  document.querySelector("#plot-hint").textContent = threads.length === MAX_PLOTS
    ? "Choose a plant to tend or harvest."
    : threads.length ? "Tend a plant or start a thought in an empty plot."
    : "Choose an empty plot to plant a thought.";
  elements.threadCount.textContent = threads.length;
  elements.plots.replaceChildren();

  for (let plotIndex = 0; plotIndex < MAX_PLOTS; plotIndex += 1) {
    const thread = threads.find((item) => item.plotIndex === plotIndex);
    const button = document.createElement("button");
    button.type = "button";
    button.className = `plot plot-${plotIndex} ${thread ? "planted" : "empty"}`;

    if (thread) {
      button.setAttribute("aria-label", `Open ${thread.title}`);
      const plant = document.createElement("span");
      plant.className = plantClassName(thread, "plant");
      button.append(plant);

      const label = document.createElement("span");
      label.className = "plot-label";
      label.textContent = thread.title;
      button.append(label);
      button.addEventListener("click", () => openThread(thread.id));
    } else {
      button.setAttribute("aria-label", `Plant a thought in plot ${plotIndex + 1}`);
      button.addEventListener("click", () => plantThread(plotIndex));
    }

    elements.plots.append(button);
  }

  renderThreadList();
}

function renderThreadList() {
  const threads = [...activeThreads()].sort(
    (a, b) => new Date(b.updatedAt) - new Date(a.updatedAt),
  );
  elements.threadList.replaceChildren();

  if (!threads.length) {
    const empty = document.createElement("p");
    empty.className = "thread-list-empty";
    empty.textContent = "Plant your first thought and it will appear here.";
    elements.threadList.append(empty);
    return;
  }

  for (const thread of threads) {
    const button = document.createElement("button");
    button.className = "thread-list-item";
    button.type = "button";

    const plantWrap = document.createElement("span");
    plantWrap.className = "thread-list-plant-wrap";
    const plant = document.createElement("span");
    plant.className = plantClassName(thread, "thread-plant-art");
    plantWrap.append(plant);

    const copy = document.createElement("span");
    copy.className = "thread-list-copy";
    const title = document.createElement("strong");
    title.textContent = thread.title;
    const meta = document.createElement("span");
    const entryCount = thread.entries.length;
    meta.textContent = entryCount === 0 ? `Planted ${formatDate(thread.createdAt)}` : `Tended ${formatDate(thread.updatedAt)} · ${entryCount} ${
      entryCount === 1 ? "entry" : "entries"
    }`;
    copy.append(title, meta);

    button.append(plantWrap, copy);
    button.addEventListener("click", () => {
      elements.threadListDialog.close();
      const prompt = pendingListPrompt;
      pendingListPrompt = "";
      openThread(thread.id, prompt);
    });
    elements.threadList.append(button);
  }
}

async function plantThread(plotIndex, initialPrompt = "") {
  const now = new Date().toISOString();
  const thread = {
    id: uid("thread"),
    gardenId: state.activeGardenId,
    plotIndex,
    title: "A new thought",
    createdAt: now,
    updatedAt: now,
    status: "active",
    plantFamily: plotIndex % 3,
    tags: [],
    entries: [],
  };
  if (activeThreads().some(t => t.plotIndex === plotIndex)) return;
  state.threads.push(thread);
  try {
    await saveState();
  } catch {
    state.threads = state.threads.filter((item) => item.id !== thread.id);
    showToast("Could not save this plant. Check that browser storage is allowed.");
    return;
  }
  renderGarden();
  deck = null;
  openThread(thread.id, initialPrompt);
}

function nextEmptyPlot() {
  const occupied = new Set(activeThreads().map((thread) => thread.plotIndex));
  for (let index = 0; index < MAX_PLOTS; index += 1) {
    if (!occupied.has(index)) return index;
  }
  return null;
}

function openThread(id, initialPrompt = "") {
  const thread = threadById(id);
  if (!thread) return;
  openThreadId = id;
  elements.threadDate.textContent = `Planted ${formatDate(thread.createdAt)}`;
  elements.threadTitle.value = thread.title;
  renderGrowth(thread);
  reflection.hidden = true;
  reflect.hidden = !online || !thread.entries.length;
  elements.saveStatus.textContent = "Saved on this device";
  elements.threadTitle.readOnly = thread.status !== "active" || thread.gardenId !== state.activeGardenId;
  elements.tagEditor.querySelector(".tag-add").hidden = elements.threadTitle.readOnly;
  elements.tagInput.value = "";
  renderEditor(thread, initialPrompt);
}

function renderGrowth(thread) {
  elements.threadPlantArt.className = plantClassName(
    thread,
    "thread-plant-art",
  );
  elements.threadPlantPortrait.className =
    `thread-plant-portrait growth-stage-${growthStage(thread)}` +
    (isDormant(thread) ? " dormant" : "");
  elements.threadGrowthLabel.textContent = growthLabel(thread);
}

function renderEditor(thread, initialPrompt) {
  elements.entryInput.value = "";
  elements.entryInput.placeholder = initialPrompt
    ? `Sprig suggests: ${initialPrompt}`
    : "Let the thought arrive as it is…";
  elements.tagEditor.hidden = true;
  elements.tagsToggle.setAttribute("aria-expanded", "false");
  const editable = thread.status === "active" && thread.gardenId === state.activeGardenId;
  elements.threadActions.hidden = !editable;
  elements.entryForm.hidden = !editable;
  elements.threadTitle.readOnly = !editable;
  renderEntries(thread);
  renderTags(thread);
  elements.threadDialog.showModal();
  resizeThreadTitle();
  if (!editable) return;
  window.setTimeout(() => {
    if (elements.threadDialog.open) elements.entryInput.focus();
  }, 100);
}

function resizeThreadTitle() {
  elements.threadTitle.style.height = "auto";
  elements.threadTitle.style.height = `${elements.threadTitle.scrollHeight}px`;
}

function renderEntries(thread) {
  elements.entryStream.replaceChildren();
  if (thread.entries.length === 0) {
    return;
  }

  for (const entry of thread.entries) {
    const article = document.createElement("article");
    article.className = "entry";
    const time = document.createElement("time");
    time.dateTime = entry.createdAt;
    time.textContent = formatDate(entry.createdAt, true);
    const body = document.createElement("p");
    body.textContent = entry.body;
    article.append(time, body);
    elements.entryStream.append(article);
  }
}

function renderTags(thread) {
  elements.tagList.replaceChildren();
  for (const tag of thread.tags) {
    const item = document.createElement("span");
    item.className = `tag ${tag.source === "ai" ? "ai" : ""}`;
    item.append(document.createTextNode(tag.name));
    const remove = document.createElement("button");
    remove.type = "button";
    remove.setAttribute("aria-label", `Remove ${tag.name} tag`);
    remove.textContent = "×";
    remove.addEventListener("click", async () => {
      thread.tags = thread.tags.filter((candidate) => candidate.name !== tag.name);
      await saveState();
      renderTags(thread);
    });
    if (!elements.threadTitle.readOnly) item.append(remove);
    elements.tagList.append(item);
  }
}

async function submitEntry(event) {
  event.preventDefault();
  const thread = threadById(openThreadId);
  const body = elements.entryInput.value.trim();
  if (!thread || !body) return;

  const before = { title: thread.title, updatedAt: thread.updatedAt };
  if (elements.entryInput.readOnly) return;
  elements.entryInput.readOnly = true;
  const now = new Date().toISOString();
  thread.entries.push({ id: uid("entry"), createdAt: now, body });
  thread.updatedAt = now;
  if (
    thread.title === "A new thought" &&
    body.length > 0
  ) {
    thread.title =
      body.split(/[.!?\n]/)[0].trim().slice(0, 55) || "A new thought";
    elements.threadTitle.value = thread.title;
  }

  try {
    await saveState();
  } catch {
    thread.entries.pop();
    Object.assign(thread, before);
    elements.threadTitle.value = before.title;
    elements.entryInput.readOnly = false;
    elements.saveStatus.textContent = "Not saved — please try again. Your text is still here.";
    return;
  }
  elements.entryInput.readOnly = false;
  elements.entryInput.value = "";
  elements.entryInput.placeholder = "Let the thought arrive as it is…";
  elements.saveStatus.textContent = online ? "Saved locally · noticing themes…" : "Saved on this device";
  renderGrowth(thread);
  resizeThreadTitle();
  reflect.hidden = !online;
  reflection.hidden = true;
  renderEntries(thread);
  renderGarden();
  requestSuggestion();
  if (online) analyzeEntry(thread, body);
}

async function analyzeEntry(thread, body) {
  try {
    const data = await modelRequest("/api/analyze", {
        text: body,
        existingTags: thread.tags.map((tag) => tag.name),
    });
    if (!online || threadById(thread.id) !== thread || thread.status !== "active") return;
    const existing = new Set(thread.tags.map((tag) => tag.name.toLowerCase()));
    for (const name of data.tags || []) {
      const clean = String(name).trim().slice(0, 30);
      if (clean && !existing.has(clean.toLowerCase())) {
        thread.tags.push({ name: clean, source: "ai" });
        existing.add(clean.toLowerCase());
      }
    }
    await saveState();
    if (openThreadId === thread.id) renderTags(thread);
    if (openThreadId === thread.id) elements.saveStatus.textContent = "Saved locally · themes updated";
  } catch {
    if (openThreadId === thread.id) elements.saveStatus.textContent = "Saved locally · theme check skipped";
  }
}

async function addTag() {
  const thread = threadById(openThreadId);
  const name = elements.tagInput.value.trim().slice(0, 30);
  if (!thread || !name) return;
  if (!thread.tags.some((tag) => tag.name.toLowerCase() === name.toLowerCase())) {
    thread.tags.push({ name, source: "user" });
    await saveState();
    renderTags(thread);
  }
  elements.tagInput.value = "";
  elements.tagInput.focus();
}

async function updateThreadTitle() {
  const thread = threadById(openThreadId);
  if (!thread) return;
  if (elements.threadTitle.readOnly) return;
  thread.title = elements.threadTitle.value.trim() || "A new thought";
  await saveState();
  renderGarden();
  requestSuggestion();
}

async function harvestThread() {
  const thread = threadById(openThreadId);
  if (!thread) return;
  thread.status = "harvested";
  thread.updatedAt = new Date().toISOString();
  await saveState();
  elements.threadDialog.close();
  renderGarden();
  showToast("Thread harvested. It remains part of this garden.");
  requestSuggestion();
}

async function removeThread() {
  const thread = threadById(openThreadId);
  if (!thread) return;
  const confirmed = window.confirm(
    "Delete this plant and its notes from this device? Choose Harvest instead to keep them in Tree rings.",
  );
  if (!confirmed) return;
  state.threads = state.threads.filter(t => t !== thread);
  await saveState();
  elements.threadDialog.close();
  renderGarden();
  showToast("The plot is open again.");
  requestSuggestion();
}

function collectGardenThemes(gardenId) {
  const counts = new Map();
  state.threads
    .filter((thread) => thread.gardenId === gardenId && thread.status !== "removed")
    .flatMap((thread) => thread.tags)
    .forEach((tag) => {
      const key = tag.name.toLowerCase();
      counts.set(key, { name: tag.name, count: (counts.get(key)?.count || 0) + 1 });
    });
  return [...counts.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, 8)
    .map((item) => item.name);
}

function renderRings() {
  const archived = state.gardens
    .filter((garden) => garden.archivedAt)
    .sort((a, b) => new Date(b.archivedAt) - new Date(a.archivedAt));
  elements.ringsList.replaceChildren();

  const harvest = state.threads.filter(t => t.status === "harvested" && t.gardenId === state.activeGardenId);
  if (harvest.length) {
    const section = document.createElement("div");
    section.className = "ring-threads";
    section.textContent = "Harvested this season";
    for (const t of harvest) {
      const button = document.createElement("button");
      button.textContent = t.title;
      button.onclick = () => { elements.ringsDialog.close(); openThread(t.id); };
      section.append(button);
    }
    elements.ringsList.append(section);
  }
  if (archived.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-rings";
    empty.textContent =
      "Your first ring will appear when you choose to archive this garden.";
    elements.ringsList.append(empty);
    return;
  }

  for (const garden of archived) {
    const threads = state.threads.filter(
      (thread) => thread.gardenId === garden.id && thread.status !== "removed",
    );
    const themes = garden.themes || collectGardenThemes(garden.id);
    const details = document.createElement("details");
    details.className = "ring-entry";
    const summary = document.createElement("summary");
    summary.textContent = garden.name;
    const meta = document.createElement("div");
    meta.className = "ring-meta";
    meta.textContent =
      `${formatDate(garden.createdAt)} – ${formatDate(garden.archivedAt)} · ` +
      `${threads.length} ${threads.length === 1 ? "thread" : "threads"}`;
    const themeList = document.createElement("div");
    themeList.className = "ring-themes";
    if (themes.length) {
      for (const theme of themes) {
        const pill = document.createElement("span");
        pill.textContent = theme;
        themeList.append(pill);
      }
    } else {
      const pill = document.createElement("span");
      pill.textContent = "A quiet season";
      themeList.append(pill);
    }
    const threadList = document.createElement("div");
    threadList.className = "ring-threads";
    for (const thread of threads) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = thread.title;
      button.addEventListener("click", () => {
        elements.ringsDialog.close();
        openThread(thread.id);
      });
      threadList.append(button);
    }
    const stats = document.createElement("p");
    const notes = threads.flatMap(t => t.entries);
    stats.textContent = `${notes.length} notes across ${new Set(notes.map(e => dayNumber(e.createdAt))).size} writing days`;
    details.append(summary, meta, stats, themeList, threadList);
    elements.ringsList.append(details);
  }
}

async function archiveGarden() {
  const garden = activeGarden();
  const now = new Date().toISOString();
  garden.archivedAt = now;
  garden.themes = collectGardenThemes(garden.id);

  const nextGarden = {
    id: uid("garden"),
    name: elements.nextGardenName.value.trim() || "A fresh garden",
    createdAt: now,
    archivedAt: null,
  };
  state.gardens.push(nextGarden);
  state.activeGardenId = nextGarden.id;
  await saveState();
  elements.archiveDialog.close();
  elements.nextGardenName.value = "A fresh garden";
  renderGarden();
  requestSuggestion();
  showToast("A new garden has begun. The last one is now a tree ring.");
}

async function requestSuggestion(immediate = false) {
  const requestId = ++suggestionRequest;
  if (!immediate || !deck || deckDay !== dayNumber(Date.now())) {
    deckDay = dayNumber(Date.now());
    deck = gardenSuggestions(state);
    suggestionIndex = 0;
  }
  const choices = deck;
  const previousText = suggestionText;
  let next;
  for (let attempt = 0; attempt < choices.length; attempt += 1) {
    next = choices[suggestionIndex++ % choices.length];
    if (next.text !== previousText) break;
  }
  currentSuggestion = { ...next };
  elements.usePromptButton.textContent = currentSuggestion.label;
  typeSuggestion(currentSuggestion.text, immediate);
  // Lifecycle suggestions are local actions, so the model must not change their meaning.
  if (!online || currentSuggestion.kind !== "plant") return;

  const context = journalContext(state);

  try {
    const data = await modelRequest("/api/suggest", { ...context, prompt: currentSuggestion.text });
    if (!online || requestId !== suggestionRequest) return;
    if (typeof data.suggestion === "string" && data.suggestion.trim() && data.suggestion.trim().slice(0, 500) !== previousText) {
      currentSuggestion.text = data.suggestion.trim().slice(0, 500);
      typeSuggestion(currentSuggestion.text, immediate);
    }
  } catch {
    // The actionable local suggestion is already visible.
  }
}

function typeSuggestion(text, immediate = false) {
  suggestionText = text;
  window.clearInterval(typeTimer);
  elements.birdMessage.parentElement.dataset.prompt = text;
  if (immediate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    elements.birdMessage.textContent = text;
    elements.speechCard.classList.add("done");
    return;
  }
  elements.speechCard.classList.remove("done");
  elements.birdMessage.textContent = "";
  let index = 0;
  typeTimer = window.setInterval(() => {
    index += 1;
    elements.birdMessage.textContent = text.slice(0, index);
    if (index >= text.length) {
      window.clearInterval(typeTimer);
      elements.speechCard.classList.add("done");
    }
  }, 14);
}

function useSuggestion() {
  if (!currentSuggestion) return;
  ++suggestionRequest;
  if (currentSuggestion.kind === "list") {
    elements.threadListButton.click();
    return;
  }
  if (currentSuggestion.kind === "season") {
    elements.archiveDialog.showModal();
    return;
  }
  if (currentSuggestion.threadId) {
    const thread = threadById(currentSuggestion.threadId);
    if (thread?.status === "active" && thread.gardenId === state.activeGardenId) {
      openThread(thread.id, currentSuggestion.text);
    } else requestSuggestion();
    return;
  }
  const plotIndex = nextEmptyPlot();
  if (plotIndex === null) {
    renderThreadList();
    pendingListPrompt = suggestionText;
    elements.threadListDialog.showModal();
    showToast("Choose a thought to write in, or harvest a plant for a new topic.");
    return;
  }
  plantThread(plotIndex, suggestionText);
}

function showToast(message) {
  window.clearTimeout(toastTimer);
  elements.toast.textContent = message;
  elements.toast.classList.add("visible");
  toastTimer = window.setTimeout(
    () => elements.toast.classList.remove("visible"),
    3500,
  );
}

function openTreeRings() {
  renderRings();
  elements.ringsDialog.showModal();
}

function exportJournal() {
  const backup = { ...state, threads: state.threads.filter(t => t.status !== "removed") };
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `memory-garden-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function validateBackup(value) {
  const validDate = (date) => typeof date === "string" && Number.isFinite(Date.parse(date));
  const uniqueIds = (items) => items.every((item) => typeof item.id === "string" && item.id.length > 0) && new Set(items.map((item) => item.id)).size === items.length;
  if (!value || value.version !== 1 || !Array.isArray(value.gardens) || !value.gardens.length || !Array.isArray(value.threads) || !uniqueIds(value.gardens) || !uniqueIds(value.threads)) throw new Error("Invalid backup");
  if (!value.gardens.every((garden) => typeof garden.name === "string" && validDate(garden.createdAt) && (garden.archivedAt === null || validDate(garden.archivedAt)))) throw new Error("Invalid gardens");
  if (value.gardens.some(g => g.themes != null && (!Array.isArray(g.themes) || g.themes.some(t => typeof t !== "string")))) throw new Error("Invalid themes");
  if (!value.gardens.some((garden) => garden.id === value.activeGardenId && !garden.archivedAt)) throw new Error("Missing current garden");
  for (const thread of value.threads) {
    if (!value.gardens.some((garden) => garden.id === thread.gardenId) || typeof thread.title !== "string" || !validDate(thread.createdAt) || !validDate(thread.updatedAt) || !["active", "harvested", "removed"].includes(thread.status) || !Number.isInteger(thread.plantFamily) || thread.plantFamily < 0 || thread.plantFamily > 2 || !Array.isArray(thread.tags) || !thread.tags.every((tag) => typeof tag.name === "string") || !Array.isArray(thread.entries) || !uniqueIds(thread.entries) || !thread.entries.every((entry) => typeof entry.body === "string" && validDate(entry.createdAt))) throw new Error("Invalid thread");
  }
  for (const garden of value.gardens) {
    if (value.threads.filter((thread) => thread.gardenId === garden.id && thread.status === "active").length > MAX_PLOTS) throw new Error("Too many active plots");
  }
  value.plotLayoutVersion = 0;
  return normalizeState(value);
}

async function importJournal(event) {
  const file = event.target.files[0];
  event.target.value = "";
  if (!file) return;
  const previous = state;
  try {

    const imported = validateBackup(JSON.parse(await file.text()));
    if (!window.confirm("Load this backup? It will replace the journal in this browser. Save a JSON backup first if you want to keep the current journal.")) return;
    online = onlineToggle.checked = false;
    state = imported;
    await saveState();
    ++suggestionRequest;
    openThreadId = null;
    elements.threadListDialog.close();
    renderGarden();
    requestSuggestion();
    showToast("Your journal backup is now saved on this device.");
  } catch (error) {
    state = previous;
    showToast("Could not load this backup. Use a Memory Garden JSON backup.");
    console.error(error);
  }
}

function bindEvents() {
  const stage = document.querySelector(".garden-stage");
  function fitBoard() {
    const scale = window.innerWidth <= 980
      ? Math.min(.78, stage.clientWidth / 830)
      : Math.min(1, stage.clientWidth / 900, Math.max(.72, (window.innerHeight - 294) / 560));
    stage.style.setProperty("--board-scale", scale);
    if (elements.threadDialog.open) resizeThreadTitle();
  }
  fitBoard();
  window.addEventListener("resize", fitBoard);
  document.querySelector("#online-settings").hidden = !/^https?:$/.test(location.protocol) || !!window.Capacitor?.isNativePlatform?.();
  onlineToggle.checked = false;
  onlineToggle.onchange = () => {
    online = onlineToggle.checked;
    modelRetryAt = 0;
    requestSuggestion();
  };
  reflect.onclick = async () => {
    const thread = threadById(openThreadId);
    if (!online || !thread?.entries.length) return;
    const count = thread.entries.length;
    reflect.disabled = true;
    reflection.hidden = false;
    reflection.textContent = "Reading your recent notes…";
    try {
      const data = await modelRequest("/api/reflect", { notes: thread.entries.slice(-5).map(e => e.body.slice(0, 800)) });
      if (online && openThreadId === thread.id && count === thread.entries.length)
        reflection.textContent = data.reflection || "No reflection available.";
    } catch {
      if (openThreadId === thread.id) reflection.textContent = "Online reflection unavailable. Your notes are here on this device.";
    } finally { reflect.disabled = false; }
  };
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && deckDay !== dayNumber(Date.now())) {
      renderGarden();
      requestSuggestion();
    }
  });
  document.querySelector("#export-journal").addEventListener("click", exportJournal);
  document.querySelector("#import-journal").addEventListener("click", () => document.querySelector("#journal-file").click());
  document.querySelector("#journal-file").addEventListener("change", importJournal);
  elements.entryForm.addEventListener("submit", submitEntry);
  elements.threadTitle.addEventListener("change", updateThreadTitle);
  elements.threadTitle.addEventListener("input", resizeThreadTitle);
  elements.tagsToggle.addEventListener("click", () => {
    elements.tagEditor.hidden = !elements.tagEditor.hidden;
    elements.tagsToggle.setAttribute("aria-expanded", String(!elements.tagEditor.hidden));
  });
  elements.addTagButton.addEventListener("click", addTag);
  elements.tagInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      addTag();
    }
  });
  elements.harvestButton.addEventListener("click", harvestThread);
  elements.removeThreadButton.addEventListener("click", removeThread);
  elements.ringsButton.addEventListener("click", openTreeRings);
  elements.treeRingsTree.addEventListener("click", openTreeRings);
  elements.archiveButton.addEventListener("click", () => {
    elements.archiveDialog.showModal();
  });
  elements.cancelArchiveButton.addEventListener("click", () =>
    elements.archiveDialog.close(),
  );
  elements.confirmArchiveButton.addEventListener("click", archiveGarden);
  elements.birdButton.addEventListener("click", () => requestSuggestion(true));
  document.querySelector("#another").addEventListener("click", () => requestSuggestion(true));
  elements.usePromptButton.addEventListener("click", useSuggestion);
  elements.threadListButton.addEventListener("click", () => {
    pendingListPrompt = "";
    renderThreadList();
    elements.threadListDialog.showModal();
  });
}

async function initialize() {
  try {
    db = await openDatabase();
    const storedState = await readState();
    state = normalizeState(storedState);
    if (!storedState || stateNormalizationChanged) {
      await saveState();
    }
    bindEvents();
    renderGarden();
    requestSuggestion();
    navigator.storage?.persist?.().catch(() => {});

    if (
      location.protocol !== "file:" && !window.Capacitor?.isNativePlatform?.() &&
      "serviceWorker" in navigator
    ) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }
  } catch (error) {
    console.error(error);
    document.body.innerHTML =
      "<main style='padding:3rem;font-family:system-ui'><h1>Memory Garden could not open its local storage.</h1><p>Please allow site storage and refresh.</p></main>";
  }
}

initialize();
