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
let unplanted = null;
const daily = document.querySelector("#daily");
const dailyForm = document.querySelector("#daily-form");
const dailyButton = document.querySelector("#check-in");
const destination = document.querySelector("#destination");
const draftStatus = document.querySelector("#draft-status");
const dayDialog = document.querySelector("#day-dialog");
const entryPrompt = document.querySelector("#entry-prompt");
const askFollow = document.querySelector("#ask-follow");
const hidePrompt = document.querySelector("#hide-prompt");
const keepQuiet = document.querySelector("#keep-quiet");
const quietHelp = document.querySelector("#quiet-help");
let checkInQuestions;
const noteDialog = document.querySelector("#note-dialog");
const noteForm = document.querySelector("#note-form");
const noteBody = document.querySelector("#note-body");
const noteStatus = document.querySelector("#note-status");
const notePlant = document.querySelector("#note-plant");
const notePrompt = document.querySelector("#note-prompt");
const askNote = document.querySelector("#ask-note");
const hideNotePrompt = document.querySelector("#hide-note-prompt");
const searchNotes = document.querySelector("#search-notes");
const discovery = document.querySelector("#discovery");
let editing = null;
let discoveryIndex = 0;
let discoveryDeck;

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
  if (unplanted && unplanted.id === id) return unplanted;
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

const dateOnly = new Intl.DateTimeFormat(undefined, {month: "long", day: "numeric", year: "numeric"});
const dateTime = new Intl.DateTimeFormat(undefined, {
  month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit",
});
function formatDate(value, withTime = false) {
  return (withTime ? dateTime : dateOnly).format(new Date(value));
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
  renderWeek();
  document.body.dataset.light = gardenLight(new Date().getHours());
  elements.archiveButton.disabled = !state.threads.some(t => t.gardenId === garden.id && t.status !== "removed");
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

function renderWeek() {
  const week = recentDays(state.threads);
  const strip = document.querySelector("#week-days");
  strip.replaceChildren();
  const count = week.filter(day => day.notes.length).length;
  const meadow = document.querySelector("#meadow");
  meadow.replaceChildren();
  for (let i = 0; i < count; i++) {
    const flowers = document.createElement("span");
    flowers.className = "wildflowers";
    meadow.append(flowers);
  }
  for (const {date, notes} of week) {
    const day = document.createElement("button");
    const label = date.toLocaleDateString(undefined, {weekday: "short"});
    day.textContent = label;
    day.disabled = !notes.length;
    day.title = formatDate(date) + " · " + notes.length + (notes.length === 1 ? " note" : " notes");
    day.setAttribute("aria-label", day.title);
    day.onclick = () => showDay(date, notes);
    strip.append(day);
  }
  const today = week.at(-1).notes;
  document.querySelector("#week-caption").textContent = count
    ? `${count} ${count === 1 ? "day" : "days"} tended · Tap a leaf to read`
    : "Wildflowers grow each day you write";
  dailyButton.textContent = getDraft() ? "Resume check-in"
    : today.some(({entry}) => entry.checkIn) ? "Today’s notes" : "Daily check-in";
}

function gardenLight(hour) {
  if (hour < 6 || hour >= 20) return "twilight";
  if (hour >= 17) return "sunset";
  if (hour < 10) return "morning";
  return "day";
}

function explore() {
  if (!discovery.open || !discoveryDeck) discoveryDeck = discoveries(state.threads);
  const {entry, thread, question} = discoveryDeck[discoveryIndex++ % discoveryDeck.length];
  const old = thread && (thread.status !== "active" || thread.gardenId !== state.activeGardenId);
  document.querySelector("#discovery-date").textContent = entry ? formatDate(entry.createdAt) : "A field note from Sprig";
  document.querySelector("#discovery-title").textContent = thread?.title || "Pause and notice";
  const excerpt = document.querySelector("#discovery-text");
  excerpt.hidden = !entry;
  excerpt.textContent = entry?.body || "";
  document.querySelector("#discovery-question").textContent = question;
  const respond = document.querySelector("#respond");
  respond.textContent = entry && !old ? "Add a reflection" : "Write a note";
  respond.onclick = () => {
    discovery.close();
    if (entry && !old) openThread(thread.id, question);
    else quickNote(old ? thread.title + " · " + question : question);
  };
  if (!discovery.open) discovery.showModal();
  discovery.scrollTop = 0;
}

function showDay(date, notes) {
  document.querySelector("#day-heading").textContent = formatDate(date);
  const list = document.querySelector("#day-notes");
  list.replaceChildren();
  for (const {thread, entry} of [...notes].sort((a,b) => Date.parse(a.entry.createdAt) - Date.parse(b.entry.createdAt))) {
    const item = document.createElement("article");
    const link = document.createElement("button");
    link.className = "options-button";
    link.textContent = thread.title + " ↗";
    link.onclick = () => { dayDialog.close(); openThread(thread.id, "", entry); };
    item.append(link, editButton(thread, entry), noteText(entry));
    list.append(item);
  }
  const write = document.querySelector("#day-write");
  write.hidden = dayNumber(date) !== dayNumber(Date.now());
  write.textContent = notes.some(({entry}) => entry.checkIn) ? "Add another check-in" : "Write a check-in";
  if (!dayDialog.open) dayDialog.showModal();
  dayDialog.scrollTop = 0;
}

// Keep unfinished reflections in this tab only, outside journal exports and model context.
function draftKey() { return "memory-garden:daily:" + state.activeGardenId; }
function getDraft() {
  try { return JSON.parse(sessionStorage.getItem(draftKey())); }
  catch { return null; }
}
function clearDraft() {
  try { sessionStorage.removeItem(draftKey()); } catch { /* storage unavailable */ }
}
function answers() {
  return [...dailyForm.querySelectorAll("textarea")].map(field => field.value);
}
function rememberDraft() {
  const values = answers();
  const started = values.some(value => value.trim());
  dailyForm.querySelector("button").disabled = !started;
  draftStatus.textContent = "";
  if (!started) return clearDraft();
  try {
    sessionStorage.setItem(draftKey(), JSON.stringify({
      values, date: dailyForm.dataset.date, plant: destination.value, questions: checkInQuestions,
    }));
    draftStatus.textContent = "Draft kept in this tab";
  } catch {
    draftStatus.textContent = "Draft unavailable. Save before leaving.";
  }
}

function startDaily() {
  const draft = getDraft();
  const now = Date.now();
  dailyForm.dataset.date = draft?.date || new Date(now).toISOString();
  document.querySelector("#daily-date").textContent = formatDate(now);
  const fields = document.querySelector("#questions");
  fields.replaceChildren();
  checkInQuestions = draft
    ? draft.questions || dailyQuestions(draft.date, false, true)
    : dailyQuestions(now, needsQuiet(state.threads, now));
  checkInQuestions.forEach((question, index) => {
    const label = document.createElement("label");
    const caption = document.createElement("span");
    caption.textContent = ["Notice", "Reflect", "Look ahead"][index];
    const input = document.createElement("textarea");
    input.rows = 2;
    input.value = draft?.values[index] || "";
    label.append(caption, question, input);
    fields.append(label);
  });
  const plants = activeThreads();
  const full = nextEmptyPlot() === null;
  const target = checkInTarget(plants, full, draft?.plant);
  destination.replaceChildren();
  if (!plants.some(t => t.dailyPlant) && !full) destination.add(new Option("Daily reflections · new plant", ""));
  for (const plant of plants) destination.add(new Option(plant.title, plant.id));
  if (target === null) {
    destination.add(new Option("Choose a plant", ""), 0);
    destination.options[0].disabled = true;
    destination.selectedIndex = 0;
  } else destination.value = target;
  rememberDraft();
  daily.showModal();
  daily.scrollTop = 0;
}

async function submitDaily(event) {
  event.preventDefault();
  const responses = answers().map((value, index) => ({ question: checkInQuestions[index], answer: value.trim() }))
    .filter(response => response.answer);
  if (!responses.length) return;
  const body = responses.map(({question, answer}) => question + "\n" + answer).join("\n\n");
  let thread = activeThreads().find(t => t.id === destination.value);
  if (!thread) {
    const plot = nextEmptyPlot();
    if (plot === null) {
      draftStatus.textContent = "Choose a plant for this note.";
      destination.focus();
      return;
    }
    thread = newPlant(plot);
    thread.title = "Daily reflections";
    thread.dailyPlant = true;
  }
  await saveNote(thread, body, daily, draftStatus, responses.map(response => response.question));
}

function searchJournal() {
  const term = searchNotes.value.trim();
  if (!term) return renderThreadList();
  const matches = findNotes(state.threads, term);
  const list = elements.threadList;
  list.replaceChildren();
  document.querySelector(".thread-list-intro").textContent = matches.length
    ? `${matches.length} ${matches.length === 1 ? "note" : "notes"} across all seasons`
    : "No notes found. Try a different word or tag.";
  let offset = 0;
  function more() {
    for (const {thread, entry} of matches.slice(offset, offset + 20)) {
      const item = document.createElement("article");
      item.className = "search-hit";
      const link = document.createElement("button");
      link.className = "options-button";
      link.textContent = thread.title + " ↗";
      link.onclick = () => {
        elements.threadListDialog.close();
        openThread(thread.id, "", entry);
      };
      const date = document.createElement("time");
      date.textContent = formatDate(entry.createdAt);
      const snippet = document.createElement("p");
      const pos = Math.max(0, entry.body.toLocaleLowerCase().indexOf(term.toLocaleLowerCase()) - 38);
      snippet.textContent = (pos ? "…" : "") + entry.body.slice(pos, pos + 130) +
        (entry.body.length > pos + 130 ? "…" : "");
      item.append(editButton(thread, entry), date, link, snippet);
      list.append(item);
    }
    offset += 20;
    if (offset < matches.length) {
      const next = document.createElement("button");
      next.className = "text-button";
      next.textContent = "Show more notes";
      next.onclick = () => { next.remove(); more(); };
      list.append(next);
    }
  }
  more();
}

function renderThreadList() {
  searchNotes.hidden = !!pendingListPrompt;
  document.querySelector(".thread-list-intro").textContent = pendingListPrompt
    ? "Choose a plant for Sprig’s prompt." : "Choose a plant or search every season.";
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

function newPlant(plotIndex) {
  const now = new Date().toISOString();
  return {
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
}

function plantThread(plotIndex, initialPrompt = "") {
  if (activeThreads().some(t => t.plotIndex === plotIndex)) return;
  unplanted = newPlant(plotIndex);
  openThread(unplanted.id, initialPrompt);
}

function nextEmptyPlot() {
  const occupied = new Set(activeThreads().map((thread) => thread.plotIndex));
  for (let index = 0; index < MAX_PLOTS; index += 1) {
    if (!occupied.has(index)) return index;
  }
  return null;
}

function openThread(id, initialPrompt = "", targetEntry = null) {
  const thread = threadById(id);
  if (!thread) return;
  openThreadId = id;
  const planting = thread === unplanted;
  elements.threadDate.textContent = planting ? "Plant a thought" : `Planted ${formatDate(thread.createdAt)}`;
  elements.threadTitle.value = planting ? "" : thread.title;
  elements.threadTitle.placeholder = "Title (optional)";
  renderGrowth(thread);
  elements.threadPlantPortrait.hidden = planting;
  elements.tagsToggle.hidden = planting;
  reflection.hidden = true;
  keepQuiet.checked = !!thread.keepQuiet;
  quietHelp.hidden = !keepQuiet.checked;
  elements.saveStatus.textContent = planting ? "Your first note plants the seed." : "Saves on this device";
  elements.threadTitle.readOnly = thread.status !== "active" || thread.gardenId !== state.activeGardenId;
  elements.tagEditor.querySelector(".tag-add").hidden = elements.threadTitle.readOnly;
  elements.tagInput.value = "";
  renderEditor(thread, initialPrompt, targetEntry);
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

function attachQuestions(thread, input, prompt, ask, hide, initial, disabled = false) {
  let previousDraft;
  let pool = [];
  let index = 0;
  function show(text) {
    prompt.textContent = text;
    prompt.hidden = hide.hidden = !text;
    ask.textContent = text ? "Another question" : "Ask Sprig";
  }
  ask.hidden = disabled || !!thread?.keepQuiet;
  show(ask.hidden ? "" : initial);
  hide.onclick = () => {
    show("");
    previousDraft = undefined;
    input.focus();
  };
  ask.onclick = () => {
    const draft = input.value.trim();
    if (draft !== previousDraft) {
      const current = prompt.textContent;
      const quiet = !draft && (!thread?.entries.length || thread.quickPlant || thread.dailyPlant) && needsQuiet(state.threads);
      const choices = quiet ? gardenSuggestions(state).map(item => item.text)
        : draftQuestions(thread, draft, current);
      pool = choices.filter(q => q !== current);
      previousDraft = draft;
      index = 0;
    }
    if (pool.length) show(pool[index++ % pool.length]);
    else {
      show("");
      ask.textContent = "Ask Sprig";
      input.focus();
    }
  };
}

function setupFollowUps(thread, initialPrompt = "") {
  attachQuestions(thread, elements.entryInput, entryPrompt, askFollow, hidePrompt, initialPrompt);
  reflect.hidden = !online || !thread.entries.length || !!thread.keepQuiet;
}

async function changeRecall() {
  const thread = threadById(openThreadId);
  if (!thread) return;
  thread.keepQuiet = keepQuiet.checked;
  keepQuiet.disabled = true;
  ++suggestionRequest;
  reflection.hidden = true;
  setupFollowUps(thread);
  quietHelp.hidden = !thread.keepQuiet;
  try {
    if (thread !== unplanted) await saveState();
  } catch {
    thread.keepQuiet = !thread.keepQuiet;
    keepQuiet.checked = thread.keepQuiet;
    setupFollowUps(thread);
    quietHelp.hidden = !thread.keepQuiet;
    showToast("Couldn’t save that preference. Please try again.");
  } finally {
    keepQuiet.disabled = false;
    if (thread !== unplanted) requestSuggestion();
  }
}

function renderEditor(thread, initialPrompt, targetEntry) {
  elements.entryInput.value = "";
  setupFollowUps(thread, initialPrompt);
  elements.entryInput.placeholder = "Let the thought arrive as it is…";
  elements.entryForm.querySelector('[type="submit"]').textContent = thread === unplanted ? "Plant this thought" : "Tend this thought";
  elements.tagEditor.hidden = true;
  elements.tagsToggle.setAttribute("aria-expanded", "false");
  const editable = thread.status === "active" && thread.gardenId === state.activeGardenId;
  elements.threadActions.hidden = !editable || thread === unplanted;
  elements.entryForm.hidden = !editable;
  elements.threadTitle.readOnly = !editable;
  renderEntries(thread);
  renderTags(thread);
  elements.threadDialog.showModal();
  document.querySelector(".thread-paper").scrollTop = 0;
  resizeThreadTitle();
  if (targetEntry) {
    const item = elements.entryStream.children[thread.entries.indexOf(targetEntry)];
    item?.scrollIntoView({block: "center"});
    item?.classList.add("found-note");
    return;
  }
  if (!editable) return;
  window.setTimeout(() => {
    if (elements.threadDialog.open && openThreadId === thread.id) elements.entryInput.focus();
  }, 100);
}

function resizeThreadTitle() {
  elements.threadTitle.style.height = "auto";
  elements.threadTitle.style.height = `${elements.threadTitle.scrollHeight}px`;
}

function noteText(entry) {
  const body = document.createElement("p");
  const questions = new Set(Array.isArray(entry.questions) ? entry.questions : []);
  for (const line of entry.body.split("\n")) {
    if (body.hasChildNodes()) body.append("\n");
    if (questions.has(line)) {
      const prompt = document.createElement("em");
      prompt.className = "saved-question";
      prompt.textContent = line;
      body.append(prompt);
    } else body.append(line);
  }
  return body;
}

function editButton(thread, entry) {
  const edit = document.createElement("button");
  edit.className = "edit-note";
  edit.type = "button";
  edit.textContent = "Edit";
  edit.setAttribute("aria-label", "Edit note from " + formatDate(entry.createdAt, true));
  edit.onclick = () => {
    editing = {thread, entry};
    showNoteEditor(entry.body);
  };
  return edit;
}

function quickNote(prompt = "") {
  editing = null;
  const plants = activeThreads();
  const previous = plants.find(t => t.quickPlant);
  notePlant.replaceChildren();
  if (!previous) {
    const full = nextEmptyPlot() === null;
    const option = new Option(full ? "Choose a plant" : "Quick notes · new", "");
    option.disabled = full;
    notePlant.add(option);
  }
  for (const plant of plants) notePlant.add(new Option(plant.title, plant.id));
  notePlant.value = previous?.id || "";
  showNoteEditor("", prompt);
}

function showNoteEditor(value, prompt = "") {
  document.querySelector("#note-heading").textContent = editing ? "Edit note" : "Quick note";
  document.querySelector("#note-date").textContent = formatDate(editing?.entry.createdAt || Date.now());
  document.querySelector("#note-target").hidden = !!editing;
  document.querySelector("#save-note").textContent = editing ? "Save changes" : "Save note";
  noteBody.value = value;
  function refreshQuestions(initial) {
    attachQuestions(activeThreads().find(t => t.id === notePlant.value),
      noteBody, notePrompt, askNote, hideNotePrompt, initial, !!editing);
  }
  refreshQuestions(prompt);
  notePlant.onchange = () => refreshQuestions("");
  noteStatus.textContent = editing ? "Keeps the original date" : "Saves on this device";
  noteDialog.showModal();
  noteBody.focus();
  noteBody.setSelectionRange(value.length, value.length);
}

async function submitNote(event) {
  event.preventDefault();
  const body = noteBody.value.trim();
  if (savingNote) return;
  if (!body) {
    noteStatus.textContent = "Add a few words first.";
    return;
  }
  if (!editing) {
    let thread = activeThreads().find(t => t.id === notePlant.value);
    if (!thread) {
      const plot = nextEmptyPlot();
      if (plot === null) {
        noteStatus.textContent = "Choose a plant to save this note.";
        notePlant.focus();
        return;
      }
      thread = newPlant(plot);
      thread.title = "Quick notes";
      thread.quickPlant = true;
    }
    return saveNote(thread, body, noteDialog, noteStatus);
  }
  const {thread, entry} = editing;
  if (body === entry.body) return noteDialog.close();
  const previous = {body: entry.body, editedAt: entry.editedAt};
  savingNote = true;
  noteDialog.inert = true;
  entry.body = body;
  entry.editedAt = new Date().toISOString();
  try {
    await saveState();
  } catch {
    Object.assign(entry, previous);
    noteStatus.textContent = "Couldn’t save. Your changes are still here.";
    return;
  } finally {
    savingNote = false;
    noteDialog.inert = false;
  }
  noteDialog.close();
  requestSuggestion();
  if (elements.threadDialog.open) {
    renderEntries(thread);
    setupFollowUps(thread);
    reflection.hidden = true;
    const item = elements.entryStream.children[thread.entries.indexOf(entry)];
    item.classList.add("found-note");
    item.scrollIntoView({block: "nearest"});
  } else if (dayDialog.open) {
    const day = recentDays(state.threads).find(d => d.notes.some(n => n.entry === entry));
    if (day) showDay(day.date, day.notes);
    else dayDialog.close();
  } else if (elements.threadListDialog.open) searchJournal();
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
    time.textContent = formatDate(entry.createdAt, true) + (entry.editedAt ? " · Edited" : "");
    article.append(editButton(thread, entry), time, noteText(entry));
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
      setupFollowUps(thread);
      requestSuggestion();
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

  await saveNote(thread, body, elements.threadDialog, elements.saveStatus);
}

let savingNote = false;
async function saveNote(thread, body, dialog, status, questions = []) {
  if (savingNote) return;
  savingNote = true;
  dialog.inert = true;
  const planting = !state.threads.includes(thread);
  const resting = isDormant(thread);
  const before = { title: thread.title, updatedAt: thread.updatedAt };
  const now = new Date().toISOString();
  const entry = { id: uid("entry"), createdAt: now, body };
  const checkIn = questions.length > 0;
  if (checkIn) Object.assign(entry, { checkIn, questions });
  else if (!thread.keepQuiet) rememberQuestion(entry, (dialog === noteDialog ? notePrompt : entryPrompt).textContent);
  if (planting) state.threads.push(thread);
  thread.entries.push(entry);
  thread.updatedAt = now;
  if (thread.title === "A new thought" && !checkIn) {
    const line = body.split(/[.!?\n]/)[0].trim() || body;
    thread.title = quietThread(thread) ? "A quiet note" : line.length > 55
      ? line.slice(0, 54).replace(/\s+\S*$/, "") + "…" : line;
  }

  try {
    await saveState();
  } catch {
    thread.entries.pop();
    if (planting) state.threads = state.threads.filter(item => item !== thread);
    Object.assign(thread, before);
    status.textContent = "Not saved — please try again. Your text is still here.";
    return;
  } finally {
    savingNote = false;
    dialog.inert = false;
  }
  if (checkIn) clearDraft();
  else if (dialog === noteDialog) noteBody.value = "";
  else elements.entryInput.value = "";
  dialog.close();
  unplanted = null;
  openThreadId = null;
  renderGarden();
  const plot = elements.plots.querySelector(".plot-" + thread.plotIndex);
  if (!quietThread(thread)) plot.classList.add("just-tended");
  plot.focus({ preventScroll: true });
  showToast("Saved on this device");
  ++suggestionRequest;
  deck = null;
  deckDay = dayNumber(now);
  currentSuggestion = savedResponse(thread, now, resting);
  elements.usePromptButton.textContent = currentSuggestion.label;
  typeSuggestion(currentSuggestion.text, true);
  if (online && canResurface(thread)) analyzeEntry(thread, answerText(entry));
}

async function analyzeEntry(thread, body) {
  try {
    const data = await modelRequest("/api/analyze", {
        text: body,
        existingTags: thread.tags.map((tag) => tag.name),
    });
    if (!online || threadById(thread.id) !== thread || thread.status !== "active" || !canResurface(thread)) return;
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
    if (!canResurface(thread)) {
      if (openThreadId === thread.id) setupFollowUps(thread);
      requestSuggestion();
    }
  } catch {
    // Optional tagging never blocks the local save.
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
    setupFollowUps(thread);
    requestSuggestion();
  }
  elements.tagInput.value = "";
  elements.tagInput.focus();
}

async function updateThreadTitle() {
  const thread = threadById(openThreadId);
  if (!thread) return;
  if (elements.threadTitle.readOnly) return;
  thread.title = elements.threadTitle.value.trim() || "A new thought";
  if (thread === unplanted) return;
  await saveState();
  setupFollowUps(thread);
  renderGarden();
  requestSuggestion();
}

async function harvestThread() {
  const thread = threadById(openThreadId);
  if (!thread) return;
  if (elements.entryInput.value.trim()) {
    elements.saveStatus.textContent = "Save or clear your note before harvesting.";
    elements.entryInput.focus();
    return;
  }
  thread.status = "harvested";
  thread.updatedAt = new Date().toISOString();
  await saveState();
  elements.threadDialog.close();
  renderGarden();
  showToast("Harvested · Saved in Tree rings.");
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
  if (getDraft() && !confirm("Your unfinished check-in won’t carry over. Archive anyway?")) return;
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
  if (currentSuggestion.kind === "pause") return requestSuggestion(true);
  if (currentSuggestion.kind === "today") {
    const today = recentDays(state.threads).at(-1);
    if (today.notes.length) showDay(today.date, today.notes);
    else requestSuggestion();
    return;
  }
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
    if (thread?.status === "active" && thread.gardenId === state.activeGardenId && canResurface(thread)) {
      openThread(thread.id, currentSuggestion.question || currentSuggestion.text);
    } else requestSuggestion();
    return;
  }
  const plotIndex = nextEmptyPlot();
  if (plotIndex === null) {
    pendingListPrompt = suggestionText;
    renderThreadList();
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
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30000);
}

function setupInstallation() {
  if (!/^https?:$/.test(location.protocol) || window.Capacitor?.isNativePlatform?.()) return;
  const launch = document.querySelector("#install-garden");
  const guide = document.querySelector("#install-dialog");
  const confirm = document.querySelector("#install-confirm");
  const manual = document.querySelector("#install-manual");
  const standalone = window.matchMedia("(display-mode: standalone), (display-mode: window-controls-overlay)");
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const platform = ios ? "ios" : /Android/.test(navigator.userAgent) ? "android" : "desktop";
  document.querySelector("#install-" + platform).hidden = false;
  let prompt = null;
  let installed = false;

  function refreshInstall() {
    launch.hidden = installed || standalone.matches || !!navigator.standalone;
    confirm.hidden = !prompt;
    manual.hidden = !!prompt;
    if (launch.hidden && guide.open) guide.close();
  }

  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    prompt = event;
    refreshInstall();
  });
  window.addEventListener("appinstalled", () => {
    installed = true;
    prompt = null;
    refreshInstall();
  });
  standalone.addEventListener("change", refreshInstall);
  refreshInstall();

  launch.addEventListener("click", () => {
    document.querySelector("#install-backup").hidden =
      !state.threads.some(thread => thread.status !== "removed" && thread.entries.length);
    document.querySelector("#install-draft").hidden = !getDraft();
    guide.showModal();
    guide.scrollTop = 0;
  });
  document.querySelector("#install-export").addEventListener("click", exportJournal);
  confirm.addEventListener("click", async () => {
    if (!prompt) return;
    // The browser allows one attempt per event, directly from a user gesture.
    const request = prompt;
    prompt = null;
    confirm.disabled = true;
    try {
      const choice = await request.prompt() ?? await request.userChoice;
      if (choice?.outcome === "accepted") guide.close();
    } catch {
      // The browser may have withdrawn the prompt. Show its manual steps instead.
    } finally {
      confirm.disabled = false;
      refreshInstall();
    }
  });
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
  keepQuiet.onchange = changeRecall;
  document.querySelector("#quick-note").onclick = () => quickNote();
  document.querySelector("#visitor").onclick = explore;
  document.querySelector("#wander").onclick = explore;
  discovery.onclose = () => { discoveryDeck = null; };
  searchNotes.oninput = searchJournal;
  noteForm.onsubmit = submitNote;
  noteDialog.oncancel = event => {
    const changed = noteBody.value !== (editing?.entry.body || "");
    if (savingNote || (changed && !confirm("Discard your unsaved changes?"))) event.preventDefault();
  };
  noteDialog.querySelector("form").onsubmit = noteDialog.oncancel;
  for (const form of [noteForm, dailyForm, elements.entryForm]) {
    form.addEventListener("keydown", event => {
      if ((event.metaKey || event.ctrlKey) && event.key === "Enter" && !event.isComposing) {
        event.preventDefault();
        if (!event.repeat) form.requestSubmit();
      }
    });
  }
  dailyButton.onclick = () => {
    const today = recentDays(state.threads).at(-1);
    if (!getDraft() && today.notes.some(({entry}) => entry.checkIn)) showDay(today.date, today.notes);
    else startDaily();
  };
  dailyForm.oninput = rememberDraft;
  dailyForm.onsubmit = submitDaily;
  daily.onclose = renderWeek;
  document.querySelector("#day-write").onclick = () => { dayDialog.close(); startDaily(); };
  daily.oncancel = event => { if (savingNote) event.preventDefault(); };
  elements.threadDialog.oncancel = event => {
    if (savingNote || (elements.entryInput.value.trim() && !confirm("Discard your unsaved note?"))) event.preventDefault();
  };
  elements.threadDialog.querySelector("form").onsubmit = elements.threadDialog.oncancel;
  elements.threadDialog.onclose = () => {
    unplanted = null;
    openThreadId = null;
  };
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
    if (!online || !thread?.entries.length || thread.keepQuiet) return;
    const requestId = suggestionRequest;
    reflect.disabled = true;
    reflection.hidden = false;
    reflection.textContent = "Reading your recent notes…";
    try {
      const data = await modelRequest("/api/reflect", { notes: thread.entries.slice(-5).map(e => answerText(e).slice(0, 800)) });
      if (online && !thread.keepQuiet && openThreadId === thread.id && requestId === suggestionRequest)
        reflection.textContent = data.reflection || "No reflection available.";
    } catch {
      if (openThreadId === thread.id) reflection.textContent = "Online reflection unavailable. Your notes are here on this device.";
    } finally { reflect.disabled = false; }
  };
  function refreshDay() {
    document.body.dataset.light = gardenLight(new Date().getHours());
    if (!document.hidden && deckDay !== dayNumber(Date.now())) {
      renderGarden();
      requestSuggestion();
    }
  }
  document.addEventListener("visibilitychange", refreshDay);
  window.setInterval(refreshDay, 60000);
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
    elements.ringsDialog.close();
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
    searchNotes.value = "";
    renderThreadList();
    elements.threadListDialog.showModal();
    document.querySelector(".thread-list-card").scrollTop = 0;
  });
  elements.threadListDialog.addEventListener("close", () => {
    document.querySelector(".settings").open = false;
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

// Capture a browser install offer even while the local journal is opening.
setupInstallation();
initialize();
