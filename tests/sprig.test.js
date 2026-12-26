const test = require("node:test");
const assert = require("node:assert/strict");
const {
  cueFor, answerText, canResurface, gardenSuggestions, writingPrompts,
  followUps, discoveries, journalContext, findNotes, savedResponse, dailyQuestions, needsQuiet,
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
