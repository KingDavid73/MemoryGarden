const writingPrompts = [
  "What sound would you put on a recording of today?",
  "Which ordinary object has a story only you know?",
  "What did you do with an unexpected five minutes?",
  "Where did the light fall this morning?",
  "Which part of your day would you slow down?",
  "What was the first thing you noticed when you got home?",
  "Which smell brings back a place you haven’t seen in years?",
  "What would a photograph of your afternoon leave out?",
  "What would you like to ask someone who knew you as a kid?",
  "Who taught you a habit you still have?",
  "Which compliment do you still remember?",
  "Who would enjoy hearing about a small win today?",
  "When did you feel understood this week?",
  "What did someone show you without saying a word?",
  "What would you put in a postcard to an old friend?",
  "Whose way of seeing things surprised you?",
  "What would you build with a free afternoon and things at hand?",
  "What’s the roughest version of an idea you’d like to try?",
  "Which part of a hobby do you enjoy even when it goes badly?",
  "What skill would you enjoy teaching a beginner?",
  "When did you last lose track of time?",
  "Which unfinished idea still makes you curious?",
  "What did a mistake help you figure out?",
  "What would you try if nobody saw the result?",
  "What did you put down today that can wait until tomorrow?",
  "Where did you find a moment of quiet?",
  "Which small decision took a surprising amount of effort?",
  "What would you happily do less often?",
  "Which part of your routine could use a little help?",
  "What would make a difficult task easier to start?",
  "When did you notice yourself relaxing today?",
  "What would you do with an hour that belonged only to you?",
  "What do you remember about a kitchen you grew up around?",
  "What did you collect when you were younger?",
  "Which walk could you still trace from memory?",
  "What everyday luxury would your younger self find amazing?",
  "What did you once find hard that now comes naturally?",
  "What did you used to imagine this year would look like?",
  "Which tradition would you like to bring back?",
  "What’s a tiny detail you remember from a big day?",
  "What would you like to see out your window a year from now?",
  "What could you put on the calendar just for fun?",
  "What would you like to know by next weekend?",
  "What’s worth another attempt with a different approach?",
  "Which decision might get easier with a little time?",
  "What would be a good enough ending to this week?",
  "What could you leave ready for your future self?",
  "Which part of today would you like to repeat?",
  "What gave you a little energy today?",
  "What would you like to remember about today?",
  "What small thing are you curious about right now?",
  "What have you been making, learning, or practicing lately?",
  "What is something you want to try, without needing to be good at it?",
  "Who made your day a little easier? What did they do?",
  "What conversation has stayed with you, and why?",
  "Where do you feel most like yourself lately?",
  "What did you notice outside today that you might usually miss?",
  "What song, book, game, or artwork has stayed with you recently?",
  "What small detail made you smile today?",
  "What is taking more energy than you expected?",
  "What would make tomorrow a little gentler?",
  "What are you looking forward to, even in a small way?",
  "What have you changed your mind about recently?",
  "What question would you like to leave open for a while?",
  "What is one thing you are quietly proud of?",
  "What would you like to make more room for this week?",
  "What routine is helping you, and which one might need a change?",
  "What does rest look like for you right now?",
  "What is something you miss, and what do you miss about it?",
  "What would you tell yourself at the beginning of this month?",
  "What small step would help with a project you care about?",
  "What surprised you about yourself today?",
];

// Build an ephemeral map from explicit topics, not inferred personality traits.
function journalContext(state) {
  const visible = state.threads.filter((thread) => thread.status !== "removed" && thread.entries.length);
  const recent = (threads) => [...threads].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  const active = recent(visible.filter((thread) => thread.gardenId === state.activeGardenId)).slice(0, 7);
  const past = recent(visible.filter((thread) => thread.gardenId !== state.activeGardenId)).slice(0, 3);
  const topics = new Map();
  for (const thread of [...active, ...past]) {
    for (const tag of thread.tags) {
      const name = tag.name.trim().slice(0, 30);
      if (name) topics.set(name, (topics.get(name) || 0) + (thread.gardenId === state.activeGardenId ? 3 : 1));
    }
  }
  return {
    topics: [...topics].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([name]) => name),
    threads: [...active, ...past].map((thread) => ({
      title: thread.title.slice(0, 80),
      tags: thread.tags.slice(0, 6).map((tag) => tag.name.slice(0, 30)),
      previousSeason: thread.gardenId !== state.activeGardenId,
      excerpts: thread.entries.slice(-2).map((entry) => entry.body.slice(0, 350)),
    })),
  };
}

// Count local calendar days, including across daylight saving transitions.
function dayNumber(value) {
  const d = new Date(value);
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
}

// A stable set for the entire local day. Different cycle lengths vary the combinations.
function dailyQuestions(now = Date.now()) {
  const day = dayNumber(now);
  const groups = [
    [
      "What’s the first image that comes to mind from today?",
      "What did you notice on a familiar route?",
      "What was happening the last time you smiled?",
      "What did you hear when you paused for a moment?",
      "What’s one small thing that went differently today?",
      "What did you do today that nobody else saw?",
      "What would you put in a snapshot of right now?",
      "Which few minutes of today would you keep?",
      "What did you make, fix or figure out?",
      "What’s an ordinary detail you’d hate to forget?",
      "What would you tell a friend about today?",
    ],
    [
      "How did that feel at the time?",
      "What’s still on your mind about it?",
      "What took more energy than you expected?",
      "What did you need most today?",
      "Who or what made things a little easier?",
      "What are you seeing differently now?",
      "Where did you feel most like yourself?",
      "What did you wish you’d said?",
      "What surprised you about your reaction?",
      "What’s worth giving yourself credit for?",
      "What part of today could you let go of?",
      "What would you like someone to understand?",
      "What gave you a little breathing room?",
    ],
    [
      "What’s one thing you want to remember tomorrow?",
      "What could you make a little easier for yourself?",
      "Who would you like to reach out to?",
      "What would you like to make time for?",
      "What’s something you’re curious to try next?",
      "What can wait until another day?",
      "What would you like to do again?",
      "What’s a small next step you could take?",
      "What would you like to wake up to?",
    ],
  ];
  return groups.map(group => group[day % group.length]);
}

function recentDays(threads, now = Date.now()) {
  const today = dayNumber(now);
  const days = Array.from({length: 7}, (_, index) => {
    const date = new Date(now);
    date.setDate(date.getDate() + index - 6);
    return { date, notes: [] };
  });
  for (const thread of threads) {
    if (thread.status === "removed") continue;
    for (const entry of thread.entries) {
      days[6 + dayNumber(entry.createdAt) - today]?.notes.push({ thread, entry });
    }
  }
  return days;
}

// Never silently attach a check-in to an arbitrary plant in a full bed.
function checkInTarget(plants, full, savedId) {
  const saved = plants.find(t => t.id === savedId);
  if (saved) return saved.id;
  const daily = plants.find(t => t.dailyPlant);
  if (daily) return daily.id;
  return full ? null : "";
}

function gardenSuggestions(state, now = Date.now()) {
  const today = dayNumber(now);
  const garden = state.gardens.find(g => g.id === state.activeGardenId);
  const current = state.threads.filter(t => t.gardenId === garden.id && t.status !== "removed");
  const plants = current.filter(t => t.status === "active");
  const written = plants.filter(t => t.entries.length).map(t => ({
    id: t.id, count: t.entries.length,
    days: Math.max(0, today - dayNumber(t.entries.at(-1).createdAt)),
    name: t.title.length > 26 ? t.title.slice(0, 25).trimEnd() + "…" : t.title,
  })).sort((a,b) => b.days - a.days);
  const daysWritten = new Set(current.flatMap(t => t.entries.map(e => dayNumber(e.createdAt))));
  const nudges = [];
  const add = (kind, text, label, threadId = null) => nudges.push({kind, text, label, threadId});
  const season = (text) => add("season", text, "Review this season");
  const revisit = (t, text) => add("revisit", text, "Revisit this thought", t.id);
  const oldest = written[0];
  const full = plants.length >= 7;
  if (daysWritten.size && !plants.length) {
    season("The last plant is harvested. Would you like to keep this garden as a tree ring?");
  } else if (daysWritten.size && today - dayNumber(garden.createdAt) >= 90) {
    season(`You wrote on ${daysWritten.size} ${daysWritten.size === 1 ? "day" : "days"} this season. Ready to start a fresh garden?`);
  }
  if (oldest?.days >= 7) {
    const questions = oldest.days >= 21
      ? ["What still matters to you about it?", "What would you say to yourself back then?", "What can you see more clearly now?"]
      : ["What happened next?", "What would you add today?", "Did anything turn out differently?"];
    revisit(oldest, `“${oldest.name}” · ${oldest.days} days ago. ${questions[today % questions.length]}`);
  }
  const mature = written.find(t => t.days >= 30 || (t.count >= 4 && t.days >= 3));
  if (mature) add("harvest", `Is “${mature.name}” ready to harvest? You can still read it afterwards.`, "Review this plant", mature.id);
  const waiting = plants.find(t => !t.entries.length);
  if (waiting) add("revisit", "One plant is waiting for its first note. What brought you here?", "Write its first note", waiting.id);
  if (full && !mature) add("list", "Every plot is growing. Which thought could use another note or a harvest?", "Choose a plant");
  if (!current.length && state.gardens.some(g => g.archivedAt)) {
    add("plant", "What would you like to carry from the last garden into this one?", "Write about this");
  }
  const recent = written.at(-1);
  if (recent?.days === 1) revisit(recent, `You wrote about “${recent.name}” yesterday. How does it look after a night’s sleep?`);
  if (recent?.days >= 2 && recent.days < 7) revisit(recent, `A few days have passed since “${recent.name}”. What’s moved forward?`);
  if (recent?.days === 0 && recent.count === 4) revisit(recent, `“${recent.name}” is in bloom. How does your first note read to you now?`);
  if ([...daysWritten].filter(day => day <= today && day > today - 7).length >= 3)
    add("plant", "You’ve written on several days this week. What keeps coming up?", "Write about this");
  if (daysWritten.has(today) && new Date(now).getHours() >= 18)
    add("plant", "Before the day ends, what would you like to add to today’s memories?", "Write about this");
  for (const t of written.filter(t => t !== oldest && t.days >= 7))
    revisit(t, `What would you add to “${t.name}” after ${t.days} days?`);

  // A daily starting point and a coprime stride visit all 72 prompts once.
  const deck = [];
  for (let i = 0; i < writingPrompts.length; i++) {
    if (i === 0) deck.push(...nudges.splice(0, 2));
    else if (i % 3 === 0 && nudges.length) deck.push(nudges.shift());
    const text = writingPrompts[(today + i * 17) % writingPrompts.length];
    deck.push({kind: "plant", text, label: full ? "Choose a plant" : "Write about this"});
  }
  return deck;
}

const fieldNotes = [
  "Find the smallest moving thing you can see. Where is it going?",
  "Close your eyes for a breath. Which sound is farthest away?",
  "Find a little patch of light. What color is it, really?",
  "What’s the oldest thing within reach? How did it get here?",
  "Listen for a sound that usually fades into the background.",
  "Notice something someone made by hand. What detail gave it away?",
  "Look for three different shades of the same color.",
  "What’s growing nearby, even in a crack in the pavement?",
  "Look up. What do you usually miss at that height?",
  "What would a child point out first in this room?",
  "Look for a trace of someone who was here before you.",
  "Pick a familiar object. What would you miss about it if it disappeared?",
];

function findNotes(threads, query = "") {
  const term = query.trim().toLocaleLowerCase();
  const results = [];
  for (const thread of threads) {
    if (thread.status === "removed") continue;
    const whole = !term || [thread.title, ...thread.tags.map(tag => tag.name)]
      .some(text => text.toLocaleLowerCase().includes(term));
    for (const entry of thread.entries) {
      if (whole || entry.body.toLocaleLowerCase().includes(term)) results.push({thread, entry});
    }
  }
  return results.sort((a, b) => Date.parse(b.entry.createdAt) - Date.parse(a.entry.createdAt));
}

function discoveries(threads, now = Date.now()) {
  const today = dayNumber(now);
  const memories = findNotes(threads).filter(({entry}) => dayNumber(entry.createdAt) < today);
  const reflections = [
    "What do you see in this moment that you didn’t see then?",
    "What happened next?",
    "What would you like to tell the person who wrote this?",
    "Which detail brings you right back?",
    "What’s stayed the same since then?",
  ];
  const deck = [];
  for (let i = 0; i < Math.max(memories.length, fieldNotes.length); i++) {
    if (i < memories.length) {
      const memory = memories[(today + i) % memories.length];
      deck.push({...memory, question: reflections[(today + i) % reflections.length]});
    }
    if (i < fieldNotes.length) deck.push({question: fieldNotes[(today + i) % fieldNotes.length]});
  }
  return deck;
}

if (typeof module !== "undefined") module.exports = { gardenSuggestions, journalContext, writingPrompts, recentDays, dailyQuestions, checkInTarget, findNotes, discoveries };
