const test = require("node:test");
const assert = require("node:assert/strict");
const {
  cueFor, answerText, canResurface, gardenSuggestions, writingPrompts,
  followUps, discoveries, journalContext, findNotes, savedResponse, dailyQuestions, needsQuiet,
  rememberQuestion, draftQuestions,
} = require("../public/suggestions");

const now = new Date(2026, 5, 2, 12);
const daysAgo = days => new Date(2026, 5, 2 - days, 9).toISOString();
const note = (body, days = 0) => ({ body, createdAt: daysAgo(days) });
const plant = (title, entries, options = {}) => ({
  id: title, title, entries, gardenId: "current", status: "active", tags: [],
  createdAt: entries[0]?.createdAt ?? daysAgo(0),
  updatedAt: entries.at(-1)?.createdAt ?? daysAgo(0),
  ...options,
});
const garden = (...threads) => ({
  activeGardenId: "current", threads,
  gardens: [{ id: "current", createdAt: daysAgo(45) }],
});

test("an empty garden cycles through the full library once with a new starting point each day", () => {
  const prompts = date => gardenSuggestions(garden(), date).map(item => item.text);
  const deck = prompts(now);
  assert.ok(deck.length >= 120);
  assert.equal(new Set(deck).size, deck.length);
  assert.deepEqual(new Set(deck), new Set(writingPrompts));
  assert.deepEqual(prompts(now), deck);
  assert.notEqual(prompts(daysAgo(1))[0], deck[0]);
});

test("difficult and negated cues take priority over upbeat words and topics", () => {
  for (const [text, cue] of [
    ["I finished the project but I feel hopeless.", "heavy"],
    ["I loved the flowers at the funeral.", "loss"],
    ["A happy photo. Still so DEPRESSED.", "low"],
    ["I’m not very happy with my work.", "low"],
    ["I didn’t enjoy the walk.", "low"],
    ["I cant stop thinking about the meeting.", "worry"],
    ["I was exhausted after school.", "depleted"],
    ["I missed my grandma.", "loss"],
    ["I lost my dog.", "loss"],
    ["I lost my keys.", "open"],
    ["I’m not looking forward to tomorrow.", "low"],
    ["I can't do this anymore.", "heavy"],
    ["I’m frustrated with my project.", "friction"],
    ["I spent the morning painting.", "making"],
    ["I'm proud of my progress.", "progress"],
    ["I walked along the river.", "outdoors"],
    ["I planted tomatoes.", "open"],
    ["I heard a song again.", "music"],
    ["I read a novel.", "stories"],
    ["I went for a run.", "movement"],
    ["A blue envelope.", "open"],
  ]) assert.equal(cueFor(text), cue, text);
});

test("saving a mixed note pauses without quoting it, even on the fourth visit", () => {
  const thread = plant("Piano", [note("First"), note("Next"), note("Third"), note("Happy but I am grieving.")]);
  const reply = savedResponse(thread, now);
  assert.equal(reply.kind, "pause");
  assert.doesNotMatch(reply.text + reply.label, /piano|happy|grieving|bloom|read|revisit|[!?]/i);
  assert.ok(!reply.threadId);
  thread.entries[3].body = "I’m proud of this project.";
  const next = savedResponse(thread, now);
  assert.equal(next.kind, "follow");
  assert.equal(next.threadId, thread.id);
  assert.equal(next.question, followUps(thread, now)[0]);
  assert.ok(!gardenSuggestions(garden(thread), now)[0].text.includes(next.question));
  thread.keepQuiet = true;
  assert.equal(savedResponse(thread, now).kind, "pause");
});

test("quiet window uses local dates, then other plants return but the hard one stays out", () => {
  const sensitive = plant("Private", [note("I’m exhausted.", 1)]);
  const visible = plant("River", [note("I saw birds.", 8)]);
  const state = garden(sensitive, visible);
  assert.ok(needsQuiet(state.threads, now));
  assert.ok(gardenSuggestions(state, now).every(s => s.kind === "quiet"));
  assert.ok(discoveries(state.threads, now).every(s => !s.entry));
  assert.equal(dailyQuestions(now, true).length, 3);
  assert.notDeepEqual(dailyQuestions(now, true), dailyQuestions(now));
  const tomorrow = new Date(2026, 5, 3, 0, 1);
  assert.equal(needsQuiet(state.threads, tomorrow), false);
  assert.deepEqual(gardenSuggestions(state, tomorrow).filter(s => s.threadId).map(s => s.threadId), ["River"]);
  assert.deepEqual(discoveries(state.threads, tomorrow).filter(s => s.entry).map(s => s.thread.id), ["River"]);
});

test("recurring topics require separate days and an eligible plant", () => {
  const latest = plant("Canvas", [note("I painted again.")]);
  const past = plant("Studio", [note("I painted for an hour.")]);
  const pattern = () => gardenSuggestions(garden(latest, past), now).find(s => s.kind === "pattern");
  assert.equal(pattern(), undefined);
  past.entries[0].createdAt = daysAgo(5);
  assert.equal(pattern().threadId, latest.id);
  past.keepQuiet = true;
  assert.equal(pattern(), undefined);
  past.keepQuiet = false;
  past.entries[0].createdAt = daysAgo(15);
  assert.equal(pattern(), undefined);
});

test("shared plants can acknowledge a fresh interest without opening difficult history", () => {
  const thread = plant("Quick notes", [note("I cried today.", 25), note("I painted.")], {quickPlant: true});
  const reply = savedResponse(thread, now);
  assert.equal(reply.text, followUps(thread, now)[0]);
  assert.ok(!reply.threadId);
  assert.equal(canResurface(thread), false);
});

test("saved daily questions are not the writer’s words, but answers are still screened", () => {
  const question = "What’s an ordinary detail you’d hate to forget?";
  const entry = { ...note(question + "\r\nA tin cup.", 9), checkIn: true, questions: [question] };
  const daily = plant("Daily reflections", [entry]);
  assert.equal(answerText(entry), "A tin cup.");
  assert.equal(canResurface(daily), true);
  assert.deepEqual(journalContext(garden(daily)).threads[0].excerpts, ["A tin cup."]);
  entry.body = question + "\nI miss my dad.";
  assert.equal(canResurface(daily), false);
  assert.deepEqual(journalContext(garden(daily)).threads, []);
});

test("old notes, titles, tags and manual exclusions all block automatic recall, not search", () => {
  const ordinary = note("Saw a blue heron.", 31);
  const excluded = [
    plant("Shared notes", [note("I cried all day.", 40), ordinary]),
    plant("My grief", [ordinary]),
    plant("Trip", [ordinary], { tags: [{ name: "anxiety" }] }),
    plant("Private", [ordinary], { keepQuiet: true }),
    plant("Old season", [ordinary], { gardenId: "past", keepQuiet: true }),
    plant("Harvested", [note("A rough week.", 31)], { status: "harvested" }),
  ];
  const visible = plant("Creek", [ordinary], { tags: [{ name: "nature" }] });
  const state = garden(...excluded, visible);
  assert.ok(excluded.every(t => !canResurface(t)));
  assert.equal(findNotes(excluded, "heron").length, 5);
  const targets = gardenSuggestions(state, now).map(p => p.threadId).filter(Boolean);
  assert.deepEqual(new Set(targets), new Set([visible.id]));
  const memories = discoveries(state.threads, now).filter(item => item.entry);
  assert.deepEqual(memories.map(item => item.thread.id), [visible.id]);
  const context = journalContext(state);
  assert.deepEqual(context.threads.map(t => t.title), [visible.title]);
  assert.deepEqual(context.topics, ["nature"]);
});

test("recent heavy writing gets gentle alternatives, not celebratory or revisit prompts", () => {
  const difficult = plant("Rainy window", [note("I feel hopeless.")]);
  const deck = gardenSuggestions(garden(difficult), now);
  assert.ok(deck.length > 1);
  for (const item of deck) {
    assert.ok(!item.threadId);
    assert.doesNotMatch(item.text + " " + item.label, /rainy window|hopeless|revisit|small win|celebrat|in bloom|!/i);
  }
});

test("requested follow-ups vary with the note, stay distinct, and respect a quiet plant", () => {
  const thread = plant("Afternoon", [note("I painted a watercolor.")]);
  const before = structuredClone(thread);
  const questions = followUps(thread, now);
  assert.deepEqual(thread, before);
  assert.ok(questions.length > 1);
  assert.ok(questions.every(q => typeof q === "string" && q.trim()));
  assert.equal(new Set(questions).size, questions.length);
  thread.entries[0].body = "I am worried about tomorrow.";
  assert.notEqual(followUps(thread, now)[0], questions[0]);
  thread.keepQuiet = true;
  assert.deepEqual(followUps(thread, now), []);
});

test("a short reply uses the actual question without adding it to stored notes or excerpts", () => {
  const entry = note("Sam.");
  const thread = plant("Piano", [entry]);
  const before = JSON.stringify(thread);
  rememberQuestion(entry, "Who taught you a habit you still have?");
  const follow = savedResponse(thread, now);
  assert.equal(follow.kind, "follow");
  assert.match(follow.question, /they do/);
  assert.equal(JSON.stringify(thread), before);
  assert.deepEqual(journalContext(garden(thread)).threads[0].excerpts, ["Sam."]);
  entry.body = "I bought a camera";
  assert.doesNotMatch(followUps(thread, now)[0], /they do/);
});

test("conversation looks for an actual turn and doesn't connect unrelated quick notes", () => {
  const thread = plant("Choices", [note("I feel torn between two trips.", 2), note("I decided to go north.")]);
  assert.match(savedResponse(thread, now).question, /tipped the balance/);
  thread.entries = [note("I want to build a website.", 1), note("I tried it.")];
  assert.match(savedResponse(thread, now).question, /imagined/);
  assert.doesNotMatch(followUps({...thread, quickPlant: true}, now)[0], /imagined/);
  thread.entries[1].body = "I haven’t tried it yet.";
  assert.doesNotMatch(followUps(thread, now)[0], /imagined/);
  thread.entries[1].body = "I tried it but feel hopeless.";
  assert.equal(savedResponse(thread, now).kind, "pause");
  assert.ok(!followUps(thread, now).some(q => /website|imagined|project/.test(q)));
});

test("draft questions stay local, avoid repeating the prompt and protect muted or difficult text", () => {
  const thread = plant("Quick notes", []);
  const before = structuredClone(thread);
  const first = draftQuestions(thread, "My guitar", "", now);
  assert.match(first[0], /play|fingers/);
  assert.ok(!draftQuestions(thread, "My guitar", first[0], now).includes(first[0]));
  assert.match(draftQuestions(thread, "Rain.", "What did you hear?", now)[0], /rain/);
  assert.deepEqual(draftQuestions({...thread, keepQuiet: true}, "Rain.", "", now), []);
  assert.ok(!draftQuestions(thread, "I feel lonely playing guitar.", "", now).some(q => /play|fingers/.test(q)));
  assert.deepEqual(thread, before);
});

test("brief refusals and completed exchanges get a pause, not another question", () => {
  for (const body of ["Not now.", "I’d rather not", "No.", "Just listen", "Nothing"]) {
    const thread = plant("Guitar", [note(body)]);
    assert.equal(savedResponse(thread, now).kind, "pause");
    assert.deepEqual(followUps(thread, now), []);
    assert.ok(!gardenSuggestions(garden(thread), now).some(card => card.threadId));
  }
  const entry = note("No rain today.");
  const next = note("A lawn mower.");
  const thread = plant("Weather", [entry, next]);
  rememberQuestion(entry, "What was the weather like?");
  rememberQuestion(next, "What else could you hear behind it?");
  const response = savedResponse(thread, now);
  assert.equal(response.kind, "today");
  assert.doesNotMatch(response.text, /\?/);
  assert.ok(followUps(thread, now).length > 1);
});

test("the transient cue cache follows edits and changes to check-in question lines", () => {
  const entry = note("A great time.", 20);
  const thread = plant("A page", [entry]);
  assert.ok(canResurface(thread));
  entry.body = "A sad song.\nMy guitar.";
  assert.ok(!canResurface(thread));
  entry.questions = ["A sad song."];
  assert.ok(canResurface(thread));
  entry.questions[0] = "My guitar.";
  assert.ok(!canResurface(thread));
});
