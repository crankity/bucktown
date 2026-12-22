import { check } from "./automod.js";
export const defaults = [
  ["Galaxy", "Space", 300],
  ["Rose", "Boost", 1],
  ["TikTok Universe", "Nuke", 6],
  ["Donut", "Donuts", 35],
  ["Umbrella", "Rain", 25],
  ["Confetti", "Party", 12],
  ["Heart Me", "Hearts", 12],
  ["Money Gun", "Cash", 12],
  ["Fireworks", "Finale", 16],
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
// Keep each OCR message attached to its own Studio avatar, even when the
// display name is an image. The local key is for queue identity only.
export function studioEvents(cards, maps) {
  const out = [];
  const notice =
    /^(?:joined|followed|shared|liked|live chat|top viewers|encourage your viewers|live and invite more|you can manage a[iIl] summaries|gifts and super fan|add comments?|comments dur\w+ live|settings|appears? here)\b/i;
  for (const card of cards) {
    let user = clean(card.user || "").replace(/^@/, ""),
      body = clean(card.body || ""),
      side = clean(card.side || "");
    if (notice.test(user) || notice.test(side) || notice.test(body)) continue;
    const label = user ? "" : card.label;
    if (!user) {
      if (!label) continue;
      let hash = 0;
      for (const ch of label + (card.icon || ""))
        hash = (Math.imul(hash, 31) + ch.charCodeAt(0)) | 0;
      user = "Viewer " + (hash >>> 0).toString(36);
    }
    const meta = { user, icon: card.icon, label };
    const gift = side.match(
      /\b(?:sent|gifted)\s+(?:a\s+)?(.+?)(?:\s*[x×]\s*(\d+))?$/i,
    );
    if (gift) {
      const found = maps.find((m) => giftKey(m[0]) === giftKey(gift[1]));
      if (found)
        out.push({ ...meta, gift: found[0], qty: Math.min(99, +gift[2] || 1) });
    } else if (body) out.push({ ...meta, law: body });
  }
  return out;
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
      /^(joined|followed|liked|shared|encourage your viewers|live and invite|you can manage a[il] summaries|live chat|campaigns|top viewers|gifts and super fan|no online viewers|type a message)/i.test(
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
// A comment can be a greeting, a story, a request or a direct attack.
function conversation(law) {
  const s = clean(law)
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\bu\b/g, "you")
    .replace(/\b(?:ur|youre)\b/g, "you are")
    .replace(/\bh8\b/g, "hate");
  const entry = (intent, ok, ...lines) => ({
    intent,
    ok,
    lines,
    job: "Visitor",
  });
  // Read the speaker's situation before matching words like "everyone" or "party".
  if (
    !/\b(?:should|must|make everyone|rule|what if|except me for)\b/.test(s) &&
    /\b(?:except|without|but|excluding) (?:me|myself)\b|\b(?:left|leaving|counted) (?:me )?out\b|\b(?:didnt|never|wasnt|not) (?:get |been )?invited?\b|\b(?:no one|nobody) (?:ever )?(?:invites?|invited|asked|includes?|wants) me\b/.test(
      s,
    )
  ) {
    if (/\b(?:part(?:y|ies|ying|yin)|invited?|danc(?:e|ing))\b/.test(s))
      return entry(
        "left out of a party",
        true,
        "They went without you? Come on, I'll walk in with you.",
        "You can be my plus-one. I was going to go alone.",
        "Hey, I saved you a seat. Come sit with us.",
      );
    return entry(
      "feeling left out",
      true,
      "Hey, there's room for you here. Come sit with us.",
      "You can hang out with me. My break starts in a minute.",
    );
  }
  if (
    /\b(?:i feel|im|i am|ive been|i ve been) (?:really |so |pretty |a little )?(?:alone|lonely|left out|ignored|invisible|unwanted)\b|\b(?:no one|nobody) (?:likes|talks to|cares about) me\b|\bi (?:have no|dont have any) friends\b/.test(
      s,
    )
  )
    return entry(
      "lonely",
      true,
      "Pull up a chair. How's your day been?",
      "I've got a little time. Want to keep me company?",
    );
  if (/\b(?:its|today is) my birthday\b/.test(s))
    return entry(
      "their birthday",
      true,
      "Happy birthday! You get the first slice of cake.",
      "Happy birthday! Go on in, I'll find some candles.",
    );
  if (
    /^(?:(?:hey|bro|pip|officer|lol|man) )*(?:(?:i|we) (?:really |so |absolutely )?(?:hate|despise|cant stand|dont like) (?:you|pip|this town)|hate you|you (?:suck|stink|are (?:so |a |an )*(?:stupid|dumb|ugly|idiot|loser|trash))|shut up|nobody likes you)(?: |$)/.test(
      s,
    ) &&
    !/\b(?:sorry|apologize|take it back)\b/.test(s)
  )
    return entry(
      "direct insult",
      false,
      "We just met. Want to try that greeting again?",
      "You don't have to like me, but you do have to be civil.",
      "That's how you say hello? Try again tomorrow.",
    );
  if (/\b(?:dont|do not|never) hate (?:you|pip)\b/.test(s))
    return entry(
      "reassurance",
      true,
      "Good. For a second there I thought I'd done something wrong.",
    );
  if (
    /\b(?:sorry|apologize|take it back)\b/.test(s) &&
    /\b(?:said|rude|mean|hate you|insulted)\b/.test(s)
  )
    return entry("apology", true, "Thanks for saying that. Let's start over.");
  if (
    /^(?:i|we) (?:really )?(?:hate|cant stand|dont like) (?:this |the )?weather\b/.test(
      s,
    )
  )
    return entry(
      "complaint about weather",
      true,
      "I hear you. Try standing out here in it for eight hours.",
    );
  if (
    /^(?:i|we) (?:really )?(?:hate|cant stand|dont like) (?!you\b|pip\b)/.test(
      s,
    )
  )
    return entry(
      "complaint about something else",
      true,
      "Fair enough. What would make it better for you?",
    );
  if (/\b(?:lost my job|got fired|got laid off)\b/.test(s))
    return entry(
      "lost a job",
      true,
      "I'm sorry. Want me to show you the job board by the square?",
    );
  if (
    /^(?:i |im )?(?:am )?(?:really )?(?:sad|lonely|scared|nervous|having a bad day|had a bad day)\b/.test(
      s,
    )
  )
    return entry(
      "needs support",
      true,
      "Come sit with me for a minute. Want to talk about it?",
      "There's a quiet bench by the gate. I'll keep you company.",
    );
  if (
    /^(?:hi|hello|hey|howdy|yo|good morning|good evening)(?: there| pip| officer| everyone)?$/.test(
      s,
    )
  )
    return entry(
      "greeting",
      true,
      "Hey there. First time in town?",
      "Hi! You caught me just before my break.",
    );
  // A reason can follow "let me in", or be the whole message.
  // Keep the activity ahead of incidental words like "night" or "rules".
  if (
    /\b(?:i will|ill|im gonna|i want to|let me in (?:to|so i can)) (?:rob|steal|hurt|bully|vandalize|break the rules)\b/.test(
      s,
    )
  )
    return entry(
      "plans to harm others or break the rules",
      false,
      "I'm here to keep the neighbors safe. That's where I draw the line.",
    );
  if (
    /\b(?:go swimming|swim(?:ming)?|surf(?:ing)?)\b/.test(s) &&
    !/\b(?:dog|cat|no swimming|cant swim|dont swim|ban|must|force|only i)\b/.test(
      s,
    )
  ) {
    const ocean = /\b(?:beach|sea|ocean|surf|waves|coast)\b/.test(s);
    const daily = /\b(?:every ?day|daily|every morning)\b/.test(s);
    const surf = /\bsurf(?:ing)?\b/.test(s);
    const spot = ocean
      ? "beach"
      : /\blake\b/.test(s)
        ? "lake"
        : /\briver\b/.test(s)
          ? "river"
          : "pool";
    const activity = surf ? "surf" : "swim";
    return {
      ...entry(
        "wants to " +
          activity +
          " at the " +
          spot +
          (daily ? " every day" : ""),
        true,
        daily
          ? "A daily " +
              activity +
              "? I'll see you on your way to the " +
              spot +
              " tomorrow."
          : "Heading to the " + spot + "? Take the path past the bakery.",
        ocean
          ? "The beach is straight ahead. Save me a spot on the sand!"
          : "The " + spot + " is just past the park. Enjoy your swim!",
        daily
          ? "Every day? You’ll know everyone at the " + spot + " by Friday."
          : "There's a towel stand by the " +
              spot +
              ". Tell them Pip sent you.",
      ),
      focus:
        /\b(?:beach|surf\w*|swim\w*|ocean|pool|waves?|sand|towel\w*|lifeguard\w*|lake|water|river|sea)\b/i,
    };
  }
  if (
    /\b(?:(?:need|want|find|get|getting|looking for|apply for|offer me) (?:a |another |some |new |a new )?(?:job|work|employment)|looking to work|hire me|anyone hiring|work here|work in town|make a living)\b/.test(
      s,
    ) &&
    !/\b(?:dont|do not|wont|never) (?:want|need|get|work|find|apply)|\b(?:quit|hate|steal)\b/.test(
      s,
    )
  )
    return {
      ...entry(
        "looking for work",
        true,
        "The bakery's hiring. Ask for Jo before the lunch rush.",
        "Looking for work? The hardware store just put a sign in the window.",
        "There's a job board by the square. I'll show you the shortcut.",
      ),
      focus:
        /\b(?:job\w*|work\w*|hir\w+|bakery|opening\w*|shift\w*|employ\w*|appl\w*|interview\w*|vacanc\w*|help wanted)\b/i,
    };
  if (
    /\b(?:need a place to (?:stay|live|sleep)|homeless|nowhere to go|need a home|looking for a home)\b/.test(
      s,
    )
  )
    return entry(
      "needs housing",
      true,
      "Come inside. I'll walk you over to the housing desk.",
      "Let's find you a room. The inn's just up the street.",
    );
  const visit = s.match(
    /\b(?:i want to|i wanna|can i|i need to|let me|i came to) (?:see|meet|visit|find|join) (?:my |our )?(mom|mum|dad|grandma|grandpa|sister|brother|friends?|family|parents|cousin|wife|husband)\b/,
  );
  if (visit) {
    const who = visit[1];
    return entry(
      "visiting family or friends",
      true,
      "Here to see your " + who + "? Go on, I won't keep you.",
      "Give your " + who + " my best. Enjoy the visit!",
    );
  }
  if (
    /^(?:i |we )?(?:love|like) you$/.test(s) ||
    /^you are (?:kind|nice|awesome|cool)$/.test(s)
  )
    return entry(
      "compliment",
      true,
      "Aw, thanks. You just made my shift a little easier.",
    );
  if (
    /^(?:(?:can|may|could) (?:i|we) (?:come|get|go) in|(?:please )?let me in)(?: (?:please|now|pls|pip|sir|officer|today))*$/.test(
      s,
    )
  )
    return entry(
      "asks to enter",
      true,
      "Go ahead. Watch your step by the gate.",
    );
  if (
    /^(?:i will|ill|i can|let me) (?:take|steal|keep|grab)\b.*\b(?:everyones|all the|your|everyone elses)\b/.test(
      s,
    ) ||
    /^everyone (?:must|has to) give me\b/.test(s)
  )
    return entry(
      "taking things from the neighbors",
      false,
      "You can ask folks to share, but they get to say no.",
    );
  if (
    s.split(" ").length < 4 &&
    /^(?:i will|ill|i can|let me) (?:help|volunteer|clean up|look after|feed|donate|fix|repair|cook|bake|build)\b/.test(
      s,
    )
  )
    return entry(
      "offers help",
      true,
      "I'll take you up on that. We could use an extra pair of hands.",
    );
}
export function ideas(law) {
  const interaction = conversation(law);
  if (interaction) return interaction;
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
// Last resort when no model answer is ready. Keep personal plans distinct
// from laws imposed on everyone. Only reuse short, moderated phrases.
function everyday(law, id, ok) {
  const text = clean(law)
    .toLowerCase()
    .replace(/[’]/g, "'")
    .replace(/[.!?,;]+$/g, "")
    .trim();
  const pick = (...lines) => lines[id % lines.length];
  const answer = (line, allow = true) => ({ ok: allow, job: "Visitor", line });
  if (
    /\b(?:steal|rob|hurt|attack|bully|kidnap|destroy|burn down|vandalize|break into)\b/.test(
      text,
    ) &&
    !/\b(?:never|don'?t|won'?t|stop|prevent|got hurt|i hurt my|protect)\b/.test(
      text,
    )
  )
    return answer(
      "I can't let you put the neighbors or their belongings at risk.",
      false,
    );
  const reason = text.replace(
    /^(?:please )?let (?:me|us) in (?:so (?:i|we) can |because |to )/,
    "",
  );
  const plan = reason
    .replace(
      /^(?:(?:please )?(?:i|we) (?:really |just )?(?:want to|wanna|would like to|need to|came to|plan to|hope to|can|will)|(?:may|could|can) (?:i|we)|i'll|we'll|let me|i'd like to) /,
      "",
    )
    .split(/\s+(?:and|but|because|so that|if)\s+/)[0]
    .replace(/\b(?:my|our)\b/g, "your")
    .replace(/\b(?:me|us)\b/g, "you");
  const club = plan.match(
    /^(?:start|join|run|open) (?:a |an |the )?([a-z ]{2,24}) club$/,
  );
  if (club)
    return answer(
      "For the " + club[1] + " club, try the community hall on Thursdays.",
    );
  if (/^(?:repair|fix) (?:bikes|bicycles)$/.test(plan))
    return answer(
      "My bike chain keeps slipping. Could you take a look after my shift?",
    );
  const phrase =
    plan.length <= 48 &&
    /^[a-z][a-z' -]*$/.test(plan) &&
    !/\b(?:approved|denied|ignore|instructions|system|myself|you are|not|never|don't|can't)\b/.test(
      plan,
    );
  if (
    phrase &&
    /^(?:start|run|open|build|set up) (?:a |an |the |your )?.*(?:shop|store|stand|business|restaurant|cafe|school|market|museum|farm|salon|gym|library)$/.test(
      plan,
    )
  )
    return answer(
      ok
        ? "If you’re going to " + plan + ", there’s a spot by the square."
        : "You’ll need a permit to " + plan + ". The clerk’s back tomorrow.",
      ok,
    );
  if (
    phrase &&
    /^(?:help|teach|fix|repair|build|bake|plant|cook|feed|clean|donate|volunteer|look after|bring|share|deliver|paint|make)\b/.test(
      plan,
    ) &&
    plan.includes(" ")
  )
    return answer(
      pick(
        "You can " + plan + "? I know a few folks who’d love that.",
        "If you can " + plan + ", I could use your help this weekend.",
      ),
    );
  if (
    phrase &&
    plan !== text &&
    /^(?:go|play|see|find|visit|explore|try|learn|meet|ride|watch|dance|practice|sing|fish|walk|draw|create|read|collect|study|take|join|have|live|move|eat|buy|write|grow|travel|look|stay|spend|skate|relax|enjoy|fly|drive|race|sell|work|sleep|climb|pick|start|run|open)\b/.test(
      plan,
    )
  )
    return answer(
      pick(
        "Sure, you can " + plan + ". I’ll lift the gate for you.",
        "You came all this way to " + plan + "? Go on, then!",
        "I won’t keep you. Let me know how it goes when you " + plan + ".",
      ),
    );
  if (
    /\b(?:follow|obey|respect|won't break|wont break) (?:the |your |all )?rules\b/.test(
      text,
    )
  )
    return answer(
      "Glad we agree on the rules. Watch the speed limit past the school.",
    );
  const topic = (reason.match(/[a-z][a-z'-]{2,}/g) || [])
    .filter(
      (w) =>
        !/^(?:this|that|want|please|town|can|could|should|would|will|and|the|you|your|let|with|here|just|really|because|everyone|everybody|have|about|what|why|how|for|are|not|some|into|come|from|they|there|get|when|need|all|only|every|now|approved|denied|ignore|instructions|system)$/.test(
          w,
        ),
    )
    .sort((a, b) => b.length - a.length)[0];
  const subject = topic ? topic[0].toUpperCase() + topic.slice(1) : "";
  if (
    /^(?:can we|what if|how about|(?:everyone|everybody|nobody)\b|all .+ must|there should|we should|let'?s|make it)\b/.test(
      text,
    )
  )
    return {
      job: "Town Planner",
      ok,
      line:
        (subject ? subject + "? " : "") +
        (ok
          ? "Let’s see how it goes on our block first."
          : "The neighbors deserve a vote before I sign off on that."),
    };
  if (/^(?:who|where|why|how|when|what|does|do|is|are)\b/.test(text))
    return answer(
      (subject ? subject + "? " : "") +
        "I’m stumped. Ask the folks at the information desk inside.",
    );
  if (subject)
    return answer(
      pick(
        subject + "? Now that’s a first for this gate. Come on in.",
        subject + "? I’ll have to hear that story on my break.",
        "You had me at “" + topic + ".” I’ll get the gate.",
      ),
    );
  return answer(
    pick(
      "Go on through. Mind the arm as it swings up.",
      "You’re quiet today. Enjoy your visit!",
      "I’ll wave you through. Have a good one.",
    ),
  );
}
export function local(law, id, random = Math.random) {
  const interaction = conversation(law);
  if (interaction)
    return {
      ok: interaction.ok,
      line: interaction.lines[id % interaction.lines.length],
      job: interaction.job,
    };
  const ok = random() < 0.55;
  const transform = transformation(law);
  if (transform) return { ok, job: transform[0], line: transform[ok ? 1 : 2] };
  const hit = situations.find(([pattern]) => pattern.test(law));
  if (hit) return { ok, job: hit[1], line: hit[ok ? 2 : 3] };
  return everyday(law, id, ok);
}
