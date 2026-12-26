const test = require("node:test");
const assert = require("node:assert/strict");
const { recentDays, dailyQuestions, checkInTarget, findNotes, discoveries } = require("../public/suggestions");

const sampleGarden = [
  {status: "harvested", title: "Creek", tags: [{name:"Outdoors"}],
    entries: [{createdAt: "2026-06-01T09:00:00", body: "A heron"}]},
  {status: "active", title: "Morning", tags: [],
    entries: [{createdAt: "2026-06-02T11:00:00", body: "Another heron"}]},
  {status: "removed", title: "Heron", tags: [],
    entries: [{createdAt: "2026-05-31T09:00:00", body: "Hidden"}]},
];

test("search matches tags, titles and notes, newest first, without removed plants", () => {
  assert.deepEqual(findNotes(sampleGarden, " HERON ").map(n => n.entry.body), ["Another heron", "A heron"]);
  assert.equal(findNotes(sampleGarden, "outdoors")[0].thread.title, "Creek");
  assert.equal(findNotes(sampleGarden, "creek").length, 1);
  assert.equal(findNotes(sampleGarden, "hidden").length, 0);
});

test("discoveries only revisit previous days and still work in an empty garden", () => {
  const now = new Date(2026, 5, 2, 12);
  const deck = discoveries(sampleGarden, now);
  assert.deepEqual(deck.filter(item => item.entry).map(item => item.entry.body), ["A heron"]);
  assert.ok(deck[1].question && !deck[1].entry);
  assert.equal(new Set(discoveries([], now).map(item => item.question)).size, 12);
});

test("daily prompts stay put until local midnight", () => {
  const morning = dailyQuestions(new Date(2026, 2, 8, 0, 1));
  assert.equal(morning.length, 3);
  assert.deepEqual(morning, dailyQuestions(new Date(2026, 2, 8, 23, 59)));
  assert.notDeepEqual(morning, dailyQuestions(new Date(2026, 2, 9)));
});

test("a week counts writing dates, includes harvests and excludes removed or out-of-range notes", () => {
  const note = (day, hour = 12) => ({createdAt: new Date(2026, 2, day, hour).toISOString()});
  const days = recentDays([
    {status: "active", entries: [note(2), note(3), note(8,23), note(9,0), note(10)]},
    {status: "harvested", entries: [note(9)]},
    {status: "removed", entries: [note(4)]},
  ], new Date(2026, 2, 9, 14));
  assert.deepEqual(days.map(d => d.date.getDate()), [3,4,5,6,7,8,9]);
  assert.deepEqual(days.map(d => d.notes.length), [1,0,0,0,0,1,2]);
});

test("check-ins reuse a daily plant and respect an explicit draft destination", () => {
  const plants = Array.from({length: 7}, (_, i) => ({id: String(i)}));
  assert.equal(checkInTarget([], false), "");
  assert.equal(checkInTarget(plants, true), null);
  assert.equal(checkInTarget(plants, true, "missing"), null);
  plants[4].dailyPlant = true;
  assert.equal(checkInTarget(plants, true), "4");
  assert.equal(checkInTarget(plants, true, "1"), "1");
});
