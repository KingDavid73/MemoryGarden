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
  "What have your hands spent the most time doing today?",
  "Where do things tend to pile up in your space? What’s there now?",
  "Which color kept turning up today?",
  "What could someone guess about your day from the contents of your pockets?",
  "What did you notice while you were waiting for something?",
  "Which part of your neighborhood changes first with the seasons?",
  "Where can you see the wear on something you use every day?",
  "What did the weather change about your plans?",
  "What would you hear if you stood outside a place you used to live?",
  "Which words do you still say in someone else’s voice?",
  "What’s a rule you had to follow as a kid that makes more sense now, or less?",
  "What used to feel like a long journey when you were small?",
  "Which food do you have a very particular way of eating?",
  "What did you do to pass the time before you had a phone?",
  "Which little corner of a past home can you picture with your eyes closed?",
  "What everyday thing has changed so slowly you barely noticed?",
  "How can you tell when someone is really listening to you?",
  "What kind of company would suit you today, if any?",
  "What would you say if you could skip the small talk?",
  "Which small gesture means more to you than people might guess?",
  "What do you notice about someone you see often but barely know?",
  "What would you put in a short guide to spending a day with you?",
  "What’s a question you wish someone would ask you?",
  "How do you let someone know you’re thinking of them?",
  "What’s something you looked up recently? What sent you looking?",
  "Which tool do you reach for most, and what would you change about it?",
  "What would you like to watch an expert do up close?",
  "Which part of a project never shows up in the finished piece?",
  "What’s a screenshot you’ve kept, and what made you save it?",
  "What have you been figuring out by trial and error?",
  "Which everyday thing would you take apart just to see how it works?",
  "What’s a tiny detail you notice because of something you know how to do?",
  "When does the day start to feel like your own?",
  "What do you tend to do in the few minutes between tasks?",
  "What’s a sign you’re ready for a change of scenery?",
  "How would you spend a day with no messages to answer?",
  "What’s one thing you’d like to do at your own pace?",
  "Which part of your day would you rather have some company for?",
  "What would you like to say no to without having to explain?",
  "How do you know when you’ve done enough for one day?",
  "What would you name this chapter of your life, just for now?",
  "If today had a soundtrack, where would the music change?",
  "What three things would you put in a tiny museum of this week?",
  "What would you draw on a map of the places your mind went today?",
  "If you could add a room to the place you live, what would it be for?",
  "Which ordinary scene from today would you paint, and in what colors?",
  "What would a bird perched outside your window have seen today?",
  "If you could put one sentence on a sign along your usual route, what would it say?",
];

// Only match what the writer supplied, not the questions saved with a check-in.
function answerText(entry) {
  if (!Array.isArray(entry.questions)) return entry.body;
  const questions = new Set(entry.questions);
  return entry.body.split(/\r?\n/).filter(line => !questions.has(line)).join("\n");
}

// These are cues for choosing language, not an assessment of the writer.
// Prefer a quiet response for mixed signals. Never store a score or a mood.
const quietCues = {
  heavy: [
    /\b(?:suicid\w*|self[- ]harm\w*|hurt myself|kill myself|end my life|want to die|abuse[ds]?|assault\w*|trauma\w*|ptsd|unsafe|hopeless\w*|worthless\w*|despair)\b/,
    /\b(?:can't go on|can't do this anymore|don't want to (?:live|be here|wake up)|wish i (?:were|was) dead|end it all)\b/,
  ],
  loss: [
    /\b(?:grief|griev\w*|mourn\w*|bereave\w*|funeral|memorial|buried|death|died|dying|dead|passed away|loss|miscarriage|cancer|hospice|heartbro\w*|heartache|gone too soon|rest in peace)\b/,
    /\b(?:dog|cat|pet|mom|dad|grand\w+|mother|father|friend|partner|wife|husband|he|she) (?:has |had )?(?:passed|gone|been gone|is gone)\b/,
    /\b(?:lost|miss(?:ed|ing)?) (?:my |our |a |his |her |their |the )?(?:best |little |older |younger )?(?:you|him|her|them|someone|loved one|child|baby|grand\w+|mom|mum|dad|mother|father|parents?|partner|sister|brother|daughter|son|wife|husband|family|friend|pet|dog|cat|job|home)\b/,
    /\b(?:put (?:him|her|my dog|my cat) (?:down|to sleep)|still miss|break[- ]?up|broke up|divorc\w*|laid off|got fired)\b/,
  ],
  low: [
    /\b(?:depress\w*|sad(?:der|dest|ness|ly)?|lonel\w*|(?:feel|felt|feeling|all|so) alone|isolated|cry|crying|cried|tears|numb|miserable|unhappy|awful|terrible|devastated)\b|[😢😭💔😞😔]/u,
    /\b(?:ashamed|shame|guilt\w*|regret\w*|disappoint\w*|rejected|mistreated|bullied|bull(?:y|ying)|terrifying|unbearable|crushed|gutted|horrible|disaster|desperate|horrific|sucks|sucked)\b/,
    /\b(?:hard|can't|couldn't|don't want to|struggling) (?:to )?(?:get|getting) out of bed\b/,
    /\b(?:made me feel (?:so )?small|barely (?:got|made it) through|can't cope|can't take it|not (?:myself|looking forward)|let me down|in a dark place|one of those days|drinking again|relaps\w*|tough lately|things are hard)\b/,
    /\b(?:low mood|bad news|bleak|heartbreaking|devastating|dark thoughts|hardest day|embarrassed|humiliated|sorry for myself|fell apart|let go from|lost interest|don't care anymore|don't feel (?:like myself|good|happy|okay)|in a funk|hollow|shattered|out of hope|no motivation|drained of joy)\b/,
    /\b(?:hurt\w*|pain(?:s|ful(?:ly)?)?|sick|hospital|diagnos\w*|suffer\w*|struggl\w*|let down|(?:feel(?:ing)?|felt|i'm|i am) (?:so |really )?(?:down|low|lost|blue|bad|empty|broken|like a failure))\b/,
    /\b(?:(?:rough|bad|hard|difficult|worst|tough) (?:day|night|week|time)|(?:today|life) (?:was|is) (?:hard|rough|tough)|not (?:doing |feeling )?(?:it|well|ok(?:ay)?|fine|great)|no joy|nothing matters|had enough|no point)\b/,
    /\b(?:not|never|no longer|wasn't|isn't|didn't|don't|can't|couldn't|hardly|nothing to be)(?: \w+){0,3} (?:happy|excited|great|proud|grateful|enjoy\w*|love\w*|good|smile|laugh|joy|calm|relaxed|finish\w*|relieved|thrilled|pleased)\b/,
  ],
  worry: [/\b(?:anxi\w*|worried|worries|worry\w*|fear\w*|afraid|scared|terrified|nervous|dread\w*|panic\w*|spiraling|spiralling|on edge|uneasy|can't stop thinking|stress(?:ful|ed|ing)?|scary|restless|can't relax)\b/],
  depleted: [/\b(?:burn(?:t|ed)?[- ]?out|drained|exhaust\w*|overwhelm\w*|tired|weary|worn out|too much|can't sleep|couldn't sleep|insomnia|no energy|barely slept|running on empty)\b/],
  friction: [/\b(?:angry|anger|furious|rage|mad at|fight\w*|fought|argu\w*|upset|frustrat\w*|resent\w*|hate[ds]?|hating|annoy\w*|betray\w*|yelled|unfair|conflict|stuck|fail(?:ed|ure|ing)?)\b/],
};

const topicCues = {
  progress: /\b(?:proud|finished (?:my|the|a|building|writing|making|painting|reading)|managed to|finally (?:did|got|finished|built|solved)|got the job|nailed it|figured (?:it|out)|accomplish\w*|achiev\w*|succeeded|completed|milestone|won|promoted|graduated)\b/,
  delight: /\b(?:happy|happier|happiness|delighted|excited|loved|joy\w*|grateful|thankful|laughed|laughing|smiled|wonderful|amazing|great (?:day|time|night)|best day|enjoyed|thrilled)\b|[😊🥰🎉]/u,
  ease: /\b(?:peaceful|calm\w*|relie[fv]\w*|relax\w*|quiet|rested|at ease|unwind\w*|slow morning)\b/,
  decision: /\b(?:decid\w*|decision|choice|torn between|unsure|wondering (?:if|whether)|on the fence|should i|choose)\b/,
  music: /\b(?:song\w*|melody|album|music|piano|guitar|drums|singing|sang|concert|lyrics|playlist)\b/,
  stories: /\b(?:novel|book|chapter|film|movie|story|game|episode|reading|read a|watched a)\b/,
  movement: /\b(?:workout|swimming|swam|yoga|dancing|danced|gym|biking|bike ride|cycling|jogging|went for a run|ran a|running a|climbing)\b/,
  making: /\b(?:sketch\w*|draw(?:ing|ings)?|drew|paint\w*|(?:made|making) (?:a|an|some|my|our|the) (?!decision|choice|mistake|bed|call|plan|move|change|time)|craft\w*|wrote|writing (?:a|my|the)|programming|design\w*|built|building|coding|project|creat(?:e|ed|ing)|knit\w*|sewing|bak(?:ing|ed)|cook\w*|photo\w*)\b/,
  practice: /\b(?:learn\w*|stud(?:y|ied|ying)|practi[cs]\w*|rehears\w*|lessons?|training|trying to|improv\w*|working on)\b/,
  company: /\b(?:friends?|family|daughter|son|wife|husband|partner|parents?|mom|mum|dad|sister|brother|conversation|talked|chatted|called|together|visited|met up)\b/,
  outdoors: /\b(?:walk\w*|hike|hiking|outdoors|birds?|trees?|river|creek|beach|garden\w*|trail|forest|sunset|sunrise|woods|flowers?)\b/,
  plans: /\b(?:tomorrow|next (?:week|month|year)|plan(?:s|ning|ned)?|looking forward|hope to|going to|want to|goal\w*)\b/,
  work: /\b(?:work|job|office|meeting\w*|deadline|coworker\w*|manager|boss|client\w*|school|class)\b/,
};

function cueFor(text) {
  const words = text.toLowerCase().replace(/[‘’]/g, "'")
    .replace(/\b(don|didn|wasn|isn|couldn|can|aren|weren)t\b/g, "$1't")
    .replace(/\bim\b/g, "i'm").replace(/\s+/g, " ");
  for (const [cue, patterns] of Object.entries(quietCues)) {
    if (patterns.some(pattern => pattern.test(words))) return cue;
  }
  for (const [cue, pattern] of Object.entries(topicCues)) {
    if (pattern.test(words)) return cue;
  }
  return "open";
}

// Same note can be checked by the save, garden, editor and butterfly. Keep
// this cache in memory only and invalidate on changes, including in-place edits.
const entryCues = new WeakMap();
function entryCue(entry) {
  const cached = entryCues.get(entry);
  const questions = Array.isArray(entry.questions) ? JSON.stringify(entry.questions) : "";
  if (cached && cached.body === entry.body && cached.questions === questions) return cached.cue;
  const cue = cueFor(answerText(entry));
  entryCues.set(entry, {body: entry.body, questions, cue});
  return cue;
}

function quietThread(thread) {
  return !!thread.keepQuiet || !!quietCues[cueFor(thread.title)] ||
    thread.tags.some(tag => quietCues[cueFor(tag.name)]) ||
    thread.entries.some(entry => quietCues[entryCue(entry)]);
}

// A sensitive note anywhere in a plant rules out automatic recall, even when
// the excerpt itself seems harmless: opening it would show the whole thread.
function canResurface(thread) {
  const last = thread.entries.at(-1);
  return thread.status !== "removed" && !quietThread(thread) &&
    (!last || shortReply(answerText(last).toLowerCase()) !== "pause");
}

// Used after a save and when the writer explicitly asks inside a plant.
// No names, quotes or extracted keywords are needed in the reply.
const responses = {
  heavy: {
    replies: ["You can leave this here. You don’t owe the page another word.", "I’ll be quiet for a bit. Your words are saved.", "You don’t have to explain any more than you want to."],
    questions: [
      "Is there anything you’d like someone to hear without trying to fix it?",
      "What would you like to have close by right now?",
      "What would make the next few minutes easier to get through?",
      "If words feel like too much, what’s one thing you can see?",
    ],
  },
  loss: {
    replies: ["Some things take time to write about. You can stop here.", "You can let these words rest here for a while.", "There’s no hurry to put the rest into words."],
    questions: [
      "What would it help to have someone understand, if anything?",
      "Is there a part of today you’d like some company for?",
      "What feels worth making room for, even if it’s just quiet?",
      "What would you like people to stop asking of you for now?",
    ],
  },
  low: {
    replies: ["You don’t have to find a bright side here.", "This can stay just as you wrote it. No tidy ending needed.", "A few words can be enough. We can pause here.", "You can give this some space. I’ll stay by the tree."],
    questions: [
      "What would feel like a little less pressure right now?",
      "Is there something you wish you didn’t have to explain?",
      "What could stay unfinished today?",
      "What would you want a friend sitting beside you to know?",
    ],
  },
  worry: {
    replies: ["You don’t need an answer right now.", "It’s okay to leave some questions open.", "The page can hold this while you take a break."],
    questions: [
      "What’s one thing you know for sure, even if the rest is uncertain?",
      "What could wait until you know a little more?",
      "Which part would you like a hand with?",
      "What feels close enough to take care of today?",
    ],
  },
  depleted: {
    replies: ["This doesn’t need to turn into another task.", "That’s enough writing if you’d like to rest.", "We can leave a little space here."],
    questions: [
      "What could come off your list, just for today?",
      "Would rest look more like quiet, company, or a change of scene?",
      "What took more out of you than anyone could see?",
      "What would a smaller version of tomorrow look like?",
    ],
  },
  friction: {
    replies: ["There’s room for the unpolished version here.", "You can leave that unsettled for now.", "You don’t need to smooth the edges of what you wrote."],
    questions: [
      "What do you wish had gone differently?",
      "What’s the part you most want understood?",
      "What would have felt fair to you?",
      "Is there a boundary you’d like to put into words, just for yourself?",
    ],
  },
  progress: {
    replies: ["One more line, if you like.", "There’s a story behind that."],
    questions: [
      "What part took more tries than anyone would guess?",
      "When did you first think it might actually work?",
      "What would surprise you most if you could tell yourself at the start?",
      "What changed between the last attempt and this one?",
      "Which small choice made a difference along the way?",
    ],
  },
  delight: {
    replies: ["A small detail can bring a moment back.", "A little space for this one."],
    questions: [
      "What was happening just before you noticed that feeling?",
      "Who would understand why that mattered to you?",
      "If you could bottle ten seconds of it, which ten?",
      "What did you notice first: a sound, a face, or something else?",
      "What would you want to remember even if the rest fades?",
    ],
  },
  ease: {
    replies: ["No rush here.", "A little pause, if you like."],
    questions: [
      "What did you notice once things slowed down?",
      "Was there a moment when something shifted?",
      "What did that kind of quiet sound like?",
      "What made space for that feeling?",
    ],
  },
  decision: {
    replies: ["No need to settle it here.", "There’s room for both sides."],
    questions: [
      "Which part of the choice feels like yours alone?",
      "What would you try if you could change your mind tomorrow?",
      "What’s one thing you still want to know before choosing?",
      "What would each option make room for?",
      "Whose opinion is loudest in your head right now?",
    ],
  },
  music: {
    replies: ["A little listening note, maybe.", "A few words for the sound."],
    questions: [
      "Which part would you play for someone else first?",
      "What did you notice about the sound this time?",
      "What did the music change about the room?",
      "Which bit can you still hear without playing it?",
    ],
  },
  stories: {
    replies: ["A note in the margin, maybe.", "One more scene, if you like."],
    questions: [
      "Which moment are you still turning over in your mind?",
      "Whose side of the story would you like to hear?",
      "What would you have done differently in that world?",
      "Did anything remind you of your own life?",
    ],
  },
  movement: {
    replies: ["A pause to notice.", "A detail for next time, maybe."],
    questions: [
      "What did you notice about your pace today?",
      "How did the last few minutes compare with the first?",
      "Was there a moment when you found a rhythm?",
      "What was going through your mind as you moved?",
    ],
  },
  making: {
    replies: ["I’m curious about the process.", "One little detail, if you like."],
    questions: [
      "What detail would you point out to someone looking over your shoulder?",
      "What ended up different from the picture in your head?",
      "What would you keep even if you started over?",
      "Was there a moment when the work took a turn of its own?",
      "Where would you pick up if you had ten more minutes?",
      "Which part has the most of you in it?",
    ],
  },
  practice: {
    replies: ["Little changes can be hard to spot.", "A note for the next try, maybe."],
    questions: [
      "What’s one thing you notice now that you couldn’t see at first?",
      "What would you show a beginner first?",
      "Which bit would you like to try more slowly?",
      "What’s still a puzzle, even after trying it?",
      "What would you repeat next time, and what would you change?",
    ],
  },
  company: {
    replies: ["There’s often more between the lines.", "A small detail, if you like."],
    questions: [
      "What went unsaid that you still noticed?",
      "What would the other person remember differently?",
      "Which gesture or turn of phrase stayed with you?",
      "What did you want them to know in that moment?",
      "Is there a question you almost asked?",
    ],
  },
  outdoors: {
    replies: ["A field note, maybe.", "One more look, if you like."],
    questions: [
      "What was happening at the edges of the scene?",
      "What could you hear before you could see it?",
      "What would change if you went back at dusk?",
      "Which tiny thing would you have missed if you’d been in a hurry?",
      "Where did your eyes keep going?",
    ],
  },
  plans: {
    replies: ["A line for your future self, maybe.", "No need for a whole plan."],
    questions: [
      "What’s the first part you can picture clearly?",
      "What would you like to leave open to chance?",
      "What would make it easier to begin?",
      "What might you want to remember when the time comes?",
    ],
  },
  work: {
    replies: ["A moment away from the to-do list.", "One more detail, if you like."],
    questions: [
      "Which part of the day wouldn’t show up on a calendar?",
      "What did you spend energy on that nobody saw?",
      "What do you want to leave at the door today?",
      "What would you do differently if you set the pace?",
    ],
  },
  open: {
    replies: ["This is a good place to pause.", "I’ll keep watch until next time.", "Thanks for spending a moment here.", "There’s room for more whenever you like."],
    questions: [
      "What almost made it into that note but didn’t?",
      "What happened just before the part you wrote down?",
      "Which word would you underline?",
      "What would someone else have missed about that moment?",
      "What’s the sentence you’d write if you knew nobody would read it?",
      "What question are you left with?",
      "If you added a footnote, what would it say?",
      "What do you see differently now that it’s on the page?",
    ],
  },
};

const breathingRoom = [
  "What’s one thing you don’t need to decide today?",
  "Is there a small comfort you’d like within reach?",
  "What could be a little quieter right now?",
  "What would you like to take at your own pace?",
  "If a whole page feels like too much, what’s one word for right now?",
  "What could you set down for a while?",
  "What would make the next hour a little easier?",
  "Would you like some space or some company?",
  "What could someone take off your hands today?",
  "What’s one thing you’d like to do without an audience?",
  "What would you like to say without needing a reply?",
  "What’s the nearest sound you can hear?",
  "What shape is the light making where you are?",
  "Which color catches your eye first?",
  "What can you feel under your fingertips?",
  "What’s the stillest thing you can see?",
  "What’s something ordinary that’s here with you?",
  "What would you put in a drawing of this minute?",
  "Where is there a little movement around you?",
  "What’s an everyday sound you know by heart?",
  "What would you like to leave blank for now?",
  "What’s one thing that can be simple today?",
  "What would be enough for the next five minutes?",
  "What would you like to have a little more space for?",
];

function rotate(items, offset) {
  const start = offset % items.length;
  return items.slice(start).concat(items.slice(0, start));
}

function latestCue(thread) {
  const cue = entryCue(thread.entries.at(-1));
  if (quietCues[cue]) return cue;
  const title = thread.title === "A quiet note" ? "" : thread.title;
  const context = cueFor([title, ...thread.tags.map(tag => tag.name)].join(" "));
  if (quietCues[context]) return context;
  return cue === "open" ? context : cue;
}

// For the rest of a hard day and the next day, avoid memory prompts altogether.
// An older note can still block a specific plant without setting today's tone.
function needsQuiet(threads, now = Date.now()) {
  const today = dayNumber(now);
  return threads.some(thread => {
    if (thread.status === "removed") return false;
    for (let i = thread.entries.length - 1; i >= 0; i--) {
      const entry = thread.entries[i];
      const age = today - dayNumber(entry.createdAt);
      if (age < 0 || age > 1) continue;
      if (thread.keepQuiet || quietCues[entryCue(entry)] ||
          quietCues[cueFor(thread.title)] || thread.tags.some(tag => quietCues[cueFor(tag.name)])) return true;
    }
    return false;
  });
}

// Keep the last question separate from the note. It only has meaning during
// this visit and never becomes a tag, a journal excerpt or an exported field.
const answeredPrompts = new WeakMap();
function rememberQuestion(entry, question) {
  if (question) answeredPrompts.set(entry, {question, body: entry.body});
}

function answeredQuestion(entry) {
  const last = answeredPrompts.get(entry);
  if (last?.body === entry.body) return last.question;
  return entry.checkIn && entry.questions?.length === 1 && typeof entry.questions[0] === "string"
    ? entry.questions[0] : "";
}

// Specific, hand-written turns outrank broad categories. A common word like
// "work" in "working on my guitar" shouldn't lead to a question about the office.
const details = [
  [/\b(?:guitar|piano|drums|violin|ukulele|chords?|bass guitar)\b/, [
    "Which few bars would you play again just for the sound of them?",
    "What would you love to be able to play all the way through?",
    "Which part feels different under your fingers now?",
  ]],
  [/\b(?:paint(?:ing|ed)?|watercolou?rs?|sketch\w*|draw(?:ing)?|drew|canvas)\b/, [
    "Where does your eye go first when you step back from it?",
    "Which mark would you keep even if you started again?",
    "What part looked different once you put it on the page?",
  ]],
  [/\b(?:photos?|photograph\w*|camera|portraits?|took a picture)\b/, [
    "What was just outside the frame?",
    "What made that the moment to take the picture?",
    "What would you notice if you cropped in close?",
  ]],
  [/\b(?:code|coding|programming|debug\w*|prototype|built an app|website)\b/, [
    "What’s the first thing you’d want someone to try?",
    "Which little piece took more thought than it looks like?",
    "If you left a note for the next time you open the project, what would it say?",
  ]],
  [/\b(?:cooked|cooking|bak(?:e|ed|ing)|recipe|soup|bread|pasta|made dinner)\b/, [
    "What was the first sign it was coming together?",
    "What would you change if you made it again?",
    "Which smell would give away what was in the kitchen?",
  ]],
  [/\b(?:cat|dog|puppy|kitten|pup|kittens|dogs|cats)\b/, [
    "What little habit would you recognize anywhere?",
    "If you could borrow their eyes for a minute, what might you notice?",
    "Which part would have made a good ten-second video?",
  ]],
  [/\b(?:daughter|son|kids?|children|toddler|grandkids?|grandchild)\b/, [
    "Was there a turn of phrase you’d like to remember exactly?",
    "What would the story sound like from their side?",
    "What caught their attention that you might have walked past?",
  ]],
  [/\b(?:planted|seedlings?|harvested|watering|sprouted|bloomed|gardening)\b/, [
    "What’s the smallest change you can see in what’s growing?",
    "Where would you look first for a sign of new growth?",
    "What would you want a photo of before the season turns?",
  ]],
  [/\b(?:walk(?:ed|ing)?|hike|hiking|trail|stroll\w*)\b/, [
    "Where did your pace change along the way?",
    "Which stretch of the route can you still picture?",
    "What would you point out if we walked it together?",
  ]],
  [/\b(?:rain|raining|rainy|thunder|raindrops|drizzle)\b/, [
    "Was the rain steady, or did the rhythm keep changing?",
    "What did the rain sound like from where you were?",
    "What looked different in the rain?",
  ]],
  [/\b(?:interview|audition|presentation|first day)\b/, [
    "What part would you like to feel prepared for?",
    "What would you want someone there to know about you?",
    "What’s one thing you’d like to ask them?",
  ]],
  [/\b(?:thankful|grateful|appreciat\w*)\b/, [
    "What made you notice it today in particular?",
    "What’s the detail you’d put in a thank-you note?",
    "How did it change the next few minutes of your day?",
  ]],
];

// A short answer can make sense only in light of what was asked.
const continuations = [
  [/sound|hear|listen|rhythm/, ["What else could you hear behind it?", "If that sound stopped, what would you notice next?"]],
  [/smell|scent|taste/, ["What’s the first place you picture with it?", "Is there a time of year you associate with it?"]],
  [/colou?r|light|picture|look|frame|eye|mark/, ["What else was next to it?", "What would someone looking quickly miss?"]],
  [/^who\b|someone|friend|their|them\b/, ["What’s a small thing they do that’s very much them?", "What would you want to tell them in one sentence?"]],
  [/^where\b|place|route|room|window/, ["What can you see from there?", "What would tell you where you were with your eyes shut?"]],
  [/step|begin|start|next time|tomorrow/, ["What would make the first minute easier?", "How will you know when you’ve done enough?"]],
  [/change|different|compared|shift/, ["When did you first notice the difference?", "Which part, if any, would you keep that way?"]],
  [/keep|remember|repeat|again/, ["What would you want to keep exactly the same?", "What’s the first detail you’d tell someone else?"]],
  [/feel|feeling|need|energy/, ["Where did you notice it first?", "Did that stay with you, or did it pass?"]],
];

function shortReply(words) {
  const phrase = words.replace(/[’]/g, "'").trim().replace(/[.!?…]+$/, "");
  if (/^(?:no|nope|nothing|nothing else|stop|skip|not (?:now|today|really)|i'?d rather not|rather not|i don'?t want to (?:talk|write)(?: about it)?|that'?s (?:all|enough)|just listen|no questions|i just (?:need|want) to vent)$/.test(phrase)) return "pause";
  if (/^(?:maybe|unsure|idk|i don'?t know|(?:i'?m |i am )?not (?:really )?sure|hard to say|no idea)$/.test(phrase)) return "unsure";
  return "";
}

function conversationTurns(thread, words, question, seed) {
  if (shortReply(words) === "unsure") {
    return ["What’s one thing you can see from where you’re sitting?", "What’s one word that comes close, even if it isn’t quite right?"];
  }
  const turns = [];
  const previous = thread.entries.at(-2);
  const choice = /\b(?:decided|chose|picked|made up my mind|went with)\b/.test(words);
  if (previous && !thread.quickPlant && !thread.dailyPlant && !previous.checkIn && !thread.entries.at(-1).checkIn) {
    const before = answerText(previous).toLowerCase();
    if (/\b(?:want to|tomorrow|hoping|hope to|plan to|going to|thinking about)\b/.test(before) &&
        /\b(?:did it|actually did|tried it|started|went ahead|finished|managed to)\b/.test(words) &&
        !/\b(?:not|never|didn't|haven't|still haven't|can't)\b/.test(words.replace(/’/g, "'"))) {
      turns.push("How did doing it compare with the way you’d imagined it?", "What got you from thinking about it to trying it?");
    } else if (choice && /\b(?:decide|choice|unsure|wondering|should i|torn between)\b/.test(before)) {
      turns.push("What tipped the balance for you?");
    } else if (/\b(?:learning|practicing|practising|trying to)\b/.test(before) &&
               /\b(?:easier|better|clicked|figured it out|got it|improved)\b/.test(words)) {
      turns.push("What can you do now that you couldn’t quite do last time?");
    }
  }
  if (choice && !/\b(?:not|never|haven't|hadn't|hasn't|didn't)\b/.test(words.replace(/’/g, "'"))) {
    turns.push("How does the choice feel now that you’ve made it?", "What mattered most in the end?");
  }
  if (/\b(?:finished|end of|last page|ending)\b/.test(words) && topicCues.stories.test(words)) {
    turns.push("What stayed with you after the ending?", "What did you think would happen when you first started?");
  }
  if (/\b(?:first time|first steps|started walking|first words)\b/.test(words) && topicCues.company.test(words)) {
    turns.push("What happened in the next few seconds?", "What do you hope you’ll remember about their face?");
  }
  if (/\b(?:helped me|felt better|cleared my head|feel better|lifted my spirits)\b/.test(words)) {
    turns.push("When did you first notice the shift?", "What part of that would you want within reach another day?");
  }
  const detail = details.find(([pattern]) => pattern.test(words));
  if (detail) turns.push(...rotate(detail[1], seed));
  if (question && words.length <= 90) {
    const pair = continuations.find(([pattern]) => pattern.test(question.toLowerCase()));
    if (pair) turns.push(...pair[1]);
    else if (words.length < 40) turns.push("What made that the first thing that came to mind?");
  }
  return turns;
}

function followUps(thread, now = Date.now()) {
  if (thread.keepQuiet || !thread.entries.length) return [];
  const entry = thread.entries.at(-1);
  const words = answerText(entry).trim().toLowerCase();
  if (shortReply(words) === "pause") return [];
  const cue = latestCue(thread);
  const seed = dayNumber(now) + thread.entries.length;
  const quiet = quietCues[cue] || (quietThread(thread) && !thread.quickPlant && !thread.dailyPlant);
  const questions = rotate(responses[cue].questions, seed);
  const asked = new Set(thread.entries.slice(-4).map(answeredQuestion));
  const fresh = pool => [...new Set(pool)].filter(q => !asked.has(q));
  if (quiet) {
    const gentle = rotate(breathingRoom, seed);
    return fresh(quietCues[cue] ? questions.concat(gentle) : gentle);
  }
  const turns = conversationTurns(thread, words, answeredQuestion(entry), seed);
  const topic = Object.keys(topicCues).find(key => key !== cue && topicCues[key].test(words));
  if (topic) questions.splice(1, 0, ...rotate(responses[topic].questions, seed).slice(0, 2));
  if (thread.entries.length > 1 && !thread.quickPlant && !thread.dailyPlant) {
    questions.splice(2, 0, ...rotate([
      "What’s changed since you first started writing about this?",
      "Does this feel like a turning point or more of a continuation?",
      "What’s the thread connecting your last two notes?",
      "What keeps finding its way back onto this page?",
    ], seed).slice(0, 2));
  }
  return fresh([...turns, ...questions, ...rotate(responses.open.questions, seed)]);
}

// Run only on an explicit tap. A draft never enters the saved array or any API.
function draftQuestions(thread, draft, prompt, now = Date.now()) {
  if (thread?.keepQuiet) return [];
  const body = draft.trim();
  if (!body) {
    if (thread?.entries.length) return followUps(thread, now);
    return rotate(writingPrompts, dayNumber(now));
  }
  const entry = {body};
  rememberQuestion(entry, prompt);
  const context = thread || {title: "", tags: [], entries: []};
  return followUps({...context, entries: [...context.entries, entry]}, now);
}

function savedResponse(thread, now = Date.now(), resting = false) {
  const count = thread.entries.length;
  const seed = dayNumber(now) + count;
  const cue = thread.keepQuiet ? "open" : latestCue(thread);
  const {replies} = responses[cue];
  const reply = replies[seed % replies.length];
  const entry = thread.entries.at(-1);
  const words = answerText(entry).trim().toLowerCase();
  const style = shortReply(words);
  if (style === "pause") {
    return {kind: "pause", text: "We can stop here. Your note is saved.", label: "A different prompt"};
  }
  if (quietThread(thread)) {
    // A catch-all plant may contain an unrelated difficult note from years ago.
    // Acknowledge today's writing without inviting the writer back into its history.
    const shared = (thread.quickPlant || thread.dailyPlant) && !thread.keepQuiet;
    const text = quietCues[cue] ? reply : shared && cue !== "open" ? followUps(thread, now)[0]
      : "Your note is saved. You can leave it here.";
    return {kind: "pause", text, label: "A different prompt"};
  }
  const previous = thread.entries.at(-2);
  if (previous && answeredQuestion(entry) && answeredQuestion(previous) &&
      Date.parse(entry.createdAt) - Date.parse(previous.createdAt) < 15 * 60000) {
    const endings = [
      "That fills in a little more of the picture. We can leave it here.",
      "I’ll leave a little quiet after that last line.",
      "Your notes are here together. No need to wrap them up.",
    ];
    return {kind: "today", text: endings[seed % endings.length], label: "Read today’s notes"};
  }
  if (cue !== "open" || style || answeredQuestion(entry) || conversationTurns(thread, words, "", seed).length) {
    const question = followUps(thread, now)[0];
    const lead = style === "unsure" ? "We can leave that open. " :
      cue !== "open" && responses[cue].questions.includes(question) ? reply + " " : "";
    return {kind: "follow", text: lead + question, question, label: "Keep writing", threadId: thread.id};
  }
  const reward = resting ? "Your plant is awake again." : [
    "A new seed has taken root.", "Your plant has new leaves.",
    "Your plant is growing taller.", "Your plant is in bloom.",
  ][count - 1] || "Your note is saved.";
  return {kind: "today", text: reward + " " + reply, label: "Read today’s notes"};
}

// Build an ephemeral map from explicit topics, not inferred personality traits.
function journalContext(state) {
  const visible = state.threads.filter(thread => thread.entries.length && canResurface(thread));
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
      excerpts: thread.entries.slice(-2).map((entry) => answerText(entry).slice(0, 350)),
    })),
  };
}

// Count local calendar days, including across daylight saving transitions.
function dayNumber(value) {
  const d = new Date(value);
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
}

// A stable set for the entire local day. Different cycle lengths vary the combinations.
function dailyQuestions(now = Date.now(), quiet = false, legacyDraft = false) {
  const day = dayNumber(now);
  if (quiet) return [breathingRoom[11 + day % 9], breathingRoom[day % 11], breathingRoom[20 + day % 4]];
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
      "What was within reach when you woke up?",
      "Where did you spend the longest stretch of the day?",
      "What did you do on autopilot today?",
      "What did you notice about the sky?",
      "Which words caught your attention today?",
      "What’s the last thing you put down before writing?",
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
      "What felt different from the way you imagined it?",
      "Which part is hardest to put into words?",
      "What did you find yourself wanting more of?",
      "What felt familiar about today?",
      "What could a person watching from outside have missed?",
      "How does it feel to write that down?",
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
      "What would you like to notice next time?",
      "What would you like to leave just as it is?",
      "Where could you use an extra pair of hands?",
      "What would you like to take slowly tomorrow?",
      "What do you want to ask yourself a week from now?",
      "What could you give yourself permission to skip?",
    ],
  ];
  // Earlier versions stored only the date and answers in a tab's draft.
  const originalSizes = [11, 13, 9];
  return groups.map((group, i) => group[day % (legacyDraft ? originalSizes[i] : group.length)]);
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
  const full = plants.length >= 7;
  const label = full ? "Choose a plant" : "Write about this";
  if (needsQuiet(state.threads, now)) {
    return rotate(breathingRoom, today).map(text => ({kind: "quiet", text, label}));
  }
  const available = plants.filter(canResurface);
  const written = available.filter(t => t.entries.length).map(t => ({
    thread: t, last: Date.parse(t.entries.at(-1).createdAt),
    id: t.id, count: t.entries.length,
    days: Math.max(0, today - dayNumber(t.entries.at(-1).createdAt)),
    name: t.title.length > 26 ? t.title.slice(0, 25).trimEnd() + "…" : t.title,
  })).sort((a,b) => a.last - b.last);
  const daysWritten = new Set(current.flatMap(t => t.entries.map(e => dayNumber(e.createdAt))));
  const nudges = [];
  const add = (kind, text, label, threadId = null) => nudges.push({kind, text, label, threadId});
  const season = (text) => add("season", text, "Review this season");
  const revisit = (t, text) => add("revisit", text, "Revisit this thought", t.id);
  const oldest = written[0];
  const recent = written.at(-1);
  // Rotate a specific follow-up into the garden, never an extracted quote.
  if (recent?.days < 7) {
    const cue = latestCue(recent.thread);
    const questions = followUps(recent.thread, now);
    const question = questions[recent.days === 0 ? 1 : 0];
    if (question && (cue !== "open" || recent.days === 0)) {
      nudges.push({kind: "follow", text: question, question, label: "Keep writing", threadId: recent.id});
    }
    // Look for repeated interests across writing days, not repeated words in one note.
    const days = new Set();
    if (topicCues[cue]) {
      for (const {thread} of written) {
        for (const entry of thread.entries) {
          const day = dayNumber(entry.createdAt);
          if (day <= today && day > today - 14 && topicCues[cue].test(answerText(entry).toLowerCase())) days.add(day);
        }
      }
    }
    if (days.size >= 2) {
      const themes = {
        progress: "progress", delight: "bright moments", ease: "slowing down",
        decision: "choices", making: "making things", practice: "learning",
        stories: "stories", music: "music", movement: "movement",
        company: "time with others", outdoors: "being outside", plans: "plans", work: "work or school",
      };
      const text = `I’ve noticed ${themes[cue]} come up a few times. What keeps drawing your attention?`;
      add("pattern", text, "Add a thought", recent.id);
    }
  }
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
  const waiting = available.find(t => !t.entries.length);
  if (waiting) add("revisit", "One plant is waiting for its first note. What brought you here?", "Write its first note", waiting.id);
  if (full && !mature) add("list", "Every plot is growing. Which thought could use another note or a harvest?", "Choose a plant");
  if (!current.length && state.gardens.some(g => g.archivedAt)) {
    add("plant", "What would you like to make room for in this new garden?", "Write about this");
  }
  if (recent?.days === 1) revisit(recent, `You wrote about “${recent.name}” yesterday. What would you add now?`);
  if (recent?.days >= 2 && recent.days < 7) revisit(recent, `A few days since “${recent.name}”. What’s changed, if anything?`);
  if (recent?.days === 0 && recent.count === 4) revisit(recent, `“${recent.name}” is in bloom. How does your first note read to you now?`);
  if ([...daysWritten].filter(day => day <= today && day > today - 7).length >= 3)
    add("plant", "You’ve written on several days this week. What keeps coming up?", "Write about this");
  if (daysWritten.has(today) && new Date(now).getHours() >= 18)
    add("plant", "Before the day ends, what would you like to add to today’s memories?", "Write about this");
  for (const t of written.filter(t => t !== oldest && t.days >= 7))
    revisit(t, `What would you add to “${t.name}” after ${t.days} days?`);

  // A daily starting point and a coprime stride visit all 120 prompts once.
  const deck = [];
  for (let i = 0; i < writingPrompts.length; i++) {
    if (i === 0) deck.push(...nudges.splice(0, 2));
    else if (i % 3 === 0 && nudges.length) deck.push(nudges.shift());
    const text = writingPrompts[(today + i * 17) % writingPrompts.length];
    deck.push({kind: "plant", text, label});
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
  if (needsQuiet(threads, now)) return rotate(breathingRoom.slice(11, 20), today).map(question => ({question}));
  const memories = findNotes(threads.filter(canResurface)).filter(({entry}) =>
    dayNumber(entry.createdAt) < today && shortReply(answerText(entry).toLowerCase()) !== "pause");
  const reflections = [
    "What do you see in this moment that you didn’t see then?",
    "What happened next?",
    "What would you like to tell the person who wrote this?",
    "Which detail brings you right back?",
    "What’s stayed the same since then?",
    "If you retold this now, where would you begin?",
    "What would you add in the margin of this page?",
    "Which part feels closest to you now?",
    "What didn’t you know yet when you wrote this?",
    "What would you call this moment today?",
    "What did you notice this time through?",
    "Where does this fit in the story you’d tell today?",
  ];
  const deck = [];
  for (let i = 0; i < Math.max(memories.length, fieldNotes.length); i++) {
    if (i < memories.length) {
      const memory = memories[(today + i) % memories.length];
      const cue = entryCue(memory.entry);
      const pool = cue !== "open" && i % 2 === 0 ? responses[cue].questions : reflections;
      deck.push({...memory, question: pool[(today + i) % pool.length]});
    }
    if (i < fieldNotes.length) deck.push({question: fieldNotes[(today + i) % fieldNotes.length]});
  }
  return deck;
}

if (typeof module !== "undefined") module.exports = {
  gardenSuggestions, journalContext, writingPrompts, recentDays, dailyQuestions, checkInTarget, findNotes, discoveries,
  cueFor, answerText, canResurface, followUps, savedResponse, needsQuiet,
  rememberQuestion, draftQuestions,
};
