import { check } from "./automod.js";
export const defaults = [
  ["Galaxy", "Space", 300],
  ["Rose", "Boost", 1],
  ["TikTok Universe", "Nuke", 6],
  ["Donut", "Donuts", 35],
  ["Umbrella", "Rain", 25],
  ["Confetti", "Party", 12],
];
export function clean(s) {
  return String(s)
    .replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
export function safe(s, blocked = "") {
  return !check(s, blocked);
}
export function climate(text) {
  let t = clean(text).toLowerCase().replace(/[’']/g, ""),
    r = {};
  if (
    /\b(snow|snows|snowy|snowing|snowfall|snowstorm|blizzard\w*|rain|rains|raining|rainy|rainfall|drizzl\w*|pouring|storm\w*|thunder\w*|sunny|clear skies|dry weather)\b/.test(
      t,
    )
  ) {
    let kind = /snow|blizzard/.test(t)
      ? "snow"
      : /thunder|storm/.test(t)
        ? "storm"
        : /rain|drizzl|pouring/.test(t)
          ? "rain"
          : "clear";
    if (
      /\b(never|no more|no|stop|stops|doesnt|cannot|cant|without)\b.{0,15}(snow|rain|storm)|(?:snow|rain)\w* (?:never|stops|ends)/.test(
        t,
      ) &&
      !/never stops|doesnt stop/.test(t)
    )
      kind = "clear";
    r.weather = kind;
  }
  if (
    /day.{0,8}(and|to|then|\/).{0,5}night|night.{0,8}(and|to|then|\/).{0,5}day|\bcycles?\b|time (moves|flies|passes)/.test(
      t,
    )
  )
    r.light = "cycle";
  else if (
    /sun never sets|sun doesnt set|no night|night never falls|never (gets )?(dark|night)|night never comes|endless (day|sunshine)|permanent daylight/.test(
      t,
    )
  )
    r.light = "day";
  else if (
    /never (gets )?(light|day)|no daylight|sun (never|doesnt) rise|always dark|midnight|\bnight(time)?\b|darkness/.test(
      t,
    )
  )
    r.light = "night";
  else if (/sunset|dusk|golden hour|evening/.test(t)) r.light = "sunset";
  else if (/sunrise|dawn|morning/.test(t)) r.light = "dawn";
  else if (
    /daytime|daylight|always day\b|forever day\b|day forever|noon|sunny|perpetual day|endless sunlight|constant sunshine/.test(
      t,
    )
  )
    r.light = "day";
  return r;
}
export function giftKey(value) {
  const key = value.trim().toLowerCase();
  return key === "doughnut" ? "donut" : key === "dinosaur" ? "dino" : key;
}
export function parse(rows, maps) {
  const out = [];
  let prev = "",
    row = -1;
  const name = (s) =>
    clean(s)
      .replace(/[: •]+$/, "")
      .replace(/^@\s*/, "")
      .slice(-25);
  for (let raw of rows.split("\n")) {
    row++;
    const l = clean(raw);
    if (
      !l ||
      /^(live chat|campaigns|top viewers|gifts and super fan|no online viewers|type a message)/i.test(
        l,
      )
    ) {
      prev = "";
      continue;
    }
    let gift = l.match(
      /^([^:]*?)\s*\b(?:sent|gifted)\s+(?:a\s+)?(.+?)(?:\s*[x×]\s*(\d+))?$/i,
    );
    if (gift) {
      let m = maps.find((a) => giftKey(a[0]) === giftKey(gift[2])),
        user = name(gift[1] || prev);
      if (m && user)
        out.push({ user, gift: m[0], qty: Math.min(99, +gift[3] || 1) });
      prev = "";
      continue;
    }
    let m =
      l.match(/^(.{1,30}?)\s*[:：•]\s*(.+)$/) ||
      l.match(/^(.*?)\bin this town\b[ ,.:…-]*(.+)$/i) ||
      l.match(/^(@[\w.]+)\s+(.+)$/);
    if (!m && prev && /\s/.test(l)) m = [l, prev, l];
    if (!m) {
      let line = l.match(/^([\w.]+)\s+(.+)$/);
      if (
        line &&
        Object.keys(climate(line[2])).length &&
        !/^(it|the|always|make|let|its|every|sun|no|we|everyone|there)$/i.test(
          line[1],
        )
      )
        m = line;
    }
    if (m) {
      let user = name(m[1] || prev),
        law = clean(m[2]).replace(/^in this town[ ,.…-]*/i, "");
      if (
        user &&
        law &&
        !/^(joined|followed|liked|shared|sent|gifted)\b/i.test(law)
      )
        out.push({ user, law, row: !m[1] || m[1] === prev ? row - 1 : row });
      prev = "";
    } else prev = /^@?[\p{L}\p{N}_.-]{1,25}:?$/u.test(l) ? l : "";
  }
  return out;
}

export function boost(q, credits, user, n = 1) {
  const key = user.toLowerCase(),
    i = q.findIndex((a) => a.user.toLowerCase() === key);
  if (i > 0) {
    q.splice(Math.max(0, i - n), 0, ...q.splice(i, 1));
    return "Moved up " + Math.min(n, i);
  }
  if (i === 0) return "Already first in line";
  credits.set(key, Math.min(40, (credits.get(key) || 0) + n));
  if (credits.size > 500) credits.delete(credits.keys().next().value);
  return "Boost saved";
}

// Specific situations first. Never match fragments such as "rain" inside "train".
const situations = [
  [
    /\b(dogs?|cats?)\b.*\b(read|reading)\b/i,
    "Library Assistant",
    "I'll get them library cards. Think they can sign with a paw print?",
    "The library still charges for chewed pages. Who's paying that bill?",
  ],
  [
    /\b(dogs?|cats?)\b.*\b(soccer|football)\b/i,
    "Team Captain",
    "They can play, but carrying the ball in your mouth is a foul.",
    "Last time they ran off with the ball before halftime.",
  ],
  [
    /\b(dogs?|cats?)\b.*\b(pool|swimming)\b/i,
    "Lifeguard",
    "I'll set aside a swim hour and put towels by the pool.",
    "We just got the fur out of the pool filter.",
  ],
  [
    /\bpark\b.*\b(myself|mine|my own)\b/i,
    "Park Ranger",
    "You can book the park for an hour before it opens.",
    "Where will the kids play if you get the whole park?",
  ],
  [
    /\b(stubbed|hurt)\b.*\btoe\b/i,
    "First Aid Helper",
    "Ouch. Put your foot up for a minute. I'll get some ice.",
    "Hold on. Let's get some ice on that toe before you drive.",
  ],
  [
    /\bsleep\b.*\bgrand(pa|ma)\b/i,
    "Night Watch",
    "Grandpa can have the bedroom. We’ll keep the noise down.",
    "I'm on the early shift. I need sleep too.",
  ],
  [
    /\bdog\b.*\bmayor\b/i,
    "Campaign Manager",
    "He can have the office, but I'm keeping the squeaky chair.",
    "He chased the mail carrier. Who's going to deliver his votes?",
  ],
  [
    /\btrain(s)?\b/i,
    "Station Manager",
    "I’ll put a station just past the gate. Mind the gap.",
    "We'd need tracks right through somebody's kitchen.",
  ],
  [
    /\b(late bus|bus home)\b/i,
    "Night Dispatcher",
    "I'll have the driver wait until the credits finish.",
    "Our last driver clocks out before the movie ends.",
  ],
  [
    /\brent\b.*\bcookies?\b/i,
    "Cookie Accountant",
    "You bring the cookies. I'll get the landlord a glass of milk.",
    "Your landlord can't pay the plumber in cookies.",
  ],
  [
    /\b(bakery|baker)\b/i,
    "Night Baker",
    "Save me a warm roll for the night shift.",
    "The neighbors upstairs already wake up at four.",
  ],
  [
    /\bparade\b.*\brain/i,
    "Parade Marshal",
    "I'll find the marching band some raincoats.",
    "Those drums would fill up with water before the first turn.",
  ],
  [
    /\bcat\b.*\blibrary\b/i,
    "Library Assistant",
    "There's a sunny spot between the dictionaries.",
    "The last cat slept on the only copy of my book.",
  ],
  [
    /\bwater\s?slide\b/i,
    "Slide Inspector",
    "I'll put a towel rack by the school doors.",
    "I'm still drying out the school hallway.",
  ],
  [
    /\bhomework\b/i,
    "Student Rep",
    "I'll tell the teachers to give those pencils a rest.",
    "You'll have to take that up with your teacher.",
  ],
  [
    /\bpizza\b/i,
    "Pizza Chef",
    "Save me a corner slice. I like the crispy bits.",
    "There are already three pizza shops on that block.",
  ],
  [
    /\bfireflies\b/i,
    "Park Keeper",
    "Let's use dim lights so we can still see the fireflies.",
    "The fireflies shine brighter with the lights off.",
  ],
  [
    /\bice cream\b/i,
    "Sundae Specialist",
    "Tell the driver to slow down when he passes my booth.",
    "Our freezer quit this morning. All we'd have is soup.",
  ],
  [
    /\btomatoes\b/i,
    "Town Gardener",
    "The square gets plenty of sun. I'll bring a watering can.",
    "They'd get trampled on market day.",
  ],
  [
    /\bfly\b.*\bwork\b/i,
    "Flight Dispatcher",
    "Take the high route. The school kites go up at eight.",
    "There's nowhere to land by the office.",
  ],
  [
    /\bwish\b.*\bbirthday\b/i,
    "Candle Keeper",
    "One wish each, even if you blow out all the candles.",
    "Last year somebody wished for a second birthday every day.",
  ],
  [
    /\b(no|never|stop)\b.*\b(snow|rain|rains|snowing)\b/i,
    "Weather Planner",
    "I'll tell the forecast team they can take the day off.",
    "The farmers are counting on that water.",
  ],
  [
    /\b(snow\w*|winter)\b/i,
    "Snowplow Driver",
    "Grab a sled. I'll close the steep street to traffic.",
    "Who's going to shovel this whole line of cars out?",
  ],
  [
    /\b(rain\w*|storm\w*)\b/i,
    "Storm Watcher",
    "I'll put a roof over the bus stop first.",
    "The river's already level with the bridge.",
  ],
  [
    /\b(sun|sunny|daylight|daytime)\b/i,
    "Sunshine Director",
    "That gives me more time to finish painting the gate.",
    "My bedroom faces east. When am I supposed to sleep?",
  ],
  [
    /\b(night|midnight|dark)\b/i,
    "Night Watch",
    "I'll make sure the streetlights stay on.",
    "I can't keep working the night shift forever.",
  ],

  [
    /\b(fly|flying|wings?)\b/i,
    "Flight Instructor",
    "Stay above the rooftops and watch for the weather vane.",
    "We'd need traffic lights in the sky.",
  ],
  [
    /\b(free|money|rent)\b/i,
    "Treasurer",
    "I'll see if we can cover it out of the town budget.",
    "Who pays the bill when the town runs out of money?",
  ],
];
// Prefer the action and both sides of a transformation over a lone topic word.
function transformation(law) {
  const action =
    /\b([a-z]{2,18})\s+(?:(?:are|is|can|will|must|all|be|gets?|become|to)\s+)*(?:(?:turn|transform|chang|morph)(?:s|ed|ing|es|e)?\s+(?:into|to)|becomes?)\s+(?:(?:a|an|the)\s+)?([a-z]{2,18})\b/i;
  const match = law.match(action);
  const swap = /\b(?:swap|switch|trade|exchange)\b/i.test(law);
  const pair = /\bdogs?\b/i.test(law) && /\bcats?\b/i.test(law);
  if (
    pair &&
    (swap ||
      (match &&
        /^(dogs?|cats?)$/i.test(match[1]) &&
        /^(dogs?|cats?)$/i.test(match[2]))) &&
    !/\b(?:not|never|don't)\b/i.test(law)
  ) {
    const both = swap || /dogs?.+cats?.+dogs?|cats?.+dogs?.+cats?/i.test(law);
    if (both)
      return [
        "Pet Exchange Clerk",
        "The dogs get nine lives and the cats get to play fetch. Deal!",
        "How do I explain to my cat why she’s barking at the mailman?",
      ];
    return /dog/i.test(match[1])
      ? [
          "Cat Wrangler",
          "My dog’s going to love climbing trees as a cat.",
          "My dog just learned to sit. A cat won’t listen to me.",
        ]
      : [
          "Dog Walker",
          "I've always wanted to take my cat for a walk. A dog makes that easier.",
          "My cat sleeps on my pillow. Where would a big dog fit?",
        ];
  }
  if (!match || /\b(not|never|don't)\b/i.test(law)) return;
  const a = match[1].toLowerCase(),
    b = match[2].toLowerCase();
  if (
    [
      "we",
      "it",
      "can",
      "will",
      "all",
      "you",
      "they",
      "them",
      "and",
      "that",
    ].includes(a) ||
    a === b
  )
    return;
  return [
    "Transformation Clerk",
    "Let's try turning " + a + " into " + b + " for one afternoon.",
    "If we turn " + a + " into " + b + ", how do we change them back?",
  ];
}
export function ideas(law) {
  const change = transformation(law);
  if (change)
    return {
      allow: change[1],
      refuse: change[2],
      job: change[0],
      specific: true,
    };
  const hit = situations.find(([pattern]) => pattern.test(law));
  if (hit)
    return {
      allow: hit[2],
      refuse: hit[3],
      specific:
        /\b(stubbed my toe|sleep except my grandpa|dog be (?:the )?mayor|late bus|bus home|rent in (?:homemade )?cookies|bakery stay open|parade every time|cat in the library|waterslide on the way|no homework|without homework|pizza shop|lights on for the fireflies|ice cream truck|plant tomatoes|fly to work|wish on their birthday|train to school|park to myself|snows? every ?day)\b/i.test(
          law,
        ),
    };
}
export function local(law, id, random = Math.random) {
  const ok = random() < 0.55;
  const transform = transformation(law);
  if (transform) return { ok, job: transform[0], line: transform[ok ? 1 : 2] };
  const hit = situations.find(([pattern]) => pattern.test(law));
  if (hit) return { ok, job: hit[1], line: hit[ok ? 2 : 3] };
  const lines = ok
    ? [
        "Let's give it a week. You can tell me how it went.",
        "All right, but you're helping me explain this to the mayor.",
        "I'll put you down as the first volunteer.",
        "I was hoping someone would ask. Come on through.",
      ]
    : [
        "I need a little more detail before I sign off on that.",
        "What's the plan if the neighbors object?",
        "That's a bigger call than I can make from this booth.",
        "Come back with a plan that works for the whole street.",
      ];
  return {
    ok,
    job: [
      "Town Inventor",
      "Rule Inspector",
      "Mayor’s Assistant",
      "Town Planner",
    ][id % 4],
    line: lines[Math.floor(random() * lines.length)],
  };
}
