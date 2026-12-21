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

export function local(law, id, random = Math.random) {
  const topics = [
    [
      /food|pizza|eat|donut|taco|pupusa|cake|bread|baker|cookies|cream/i,
      "Chief Taste Tester",
      "Can you save me the first batch?",
      "My dentist is already on the phone.",
    ],
    [
      /fly|sky|wing|space|moon/i,
      "Flight Instructor",
      "Mind the clock tower on your way up.",
      "Who’s going to pay for the broken windows?",
    ],
    [
      /rain|winter|sun|snow|summer|night|daylight/i,
      "Weather Wizard",
      "I’d better tell the weather station.",
      "I just put the snowplow away.",
    ],
    [
      /dog|cat|pet|animal/i,
      "Animal Warden",
      "Fine, but you’re in charge of the treats.",
      "Last time we tried that, the mayor got fleas.",
    ],
    [
      /power|magic|wish/i,
      "Town Magician",
      "Could you use one to fix my coffee machine?",
      "I still have a frog in the filing cabinet.",
    ],
    [
      /monster|zombie|ghost/i,
      "Night Watch Captain",
      "You’re taking the night shift, right?",
      "I’m the only one here after dark!",
    ],
    [
      /kind|love|happy|friend/i,
      "Welcome Committee",
      "That would make Mondays a little easier.",
      "I need to hear how you’d make that work.",
    ],
    [
      /bus|street|road|train|park|slide/i,
      "City Planner",
      "Have you spoken to the neighbors yet?",
      "We just finished paving that street.",
    ],
    [
      /school|homework/i,
      "School Council Chair",
      "I’d have loved that when I was ten.",
      "Your teacher called ahead. Nice try.",
    ],
    [
      /rent|money|free|pay/i,
      "Treasurer",
      "Let’s give it a week and see how it goes.",
      "How am I supposed to balance the budget?",
    ],
  ];
  const ok = random() < 0.55;
  const hit = topics.find((t) => t[0].test(law));
  const lines = ok
    ? [
        "Sounds fair. Want to run the first meeting?",
        "I can get behind that.",
        "You’ve got yourself a deal.",
        "I’ll bring it up at dinner tonight.",
      ]
    : [
        "What happens if the neighbors say no?",
        "I’m going to need a better reason.",
        "We tried that last year. It got expensive.",
        "That might be a little much for our town.",
      ];
  const line =
    hit && random() < 0.76
      ? hit[ok ? 2 : 3]
      : lines[Math.floor(random() * lines.length)];
  return {
    ok,
    job:
      hit?.[1] ||
      [
        "Town Inventor",
        "Rule Inspector",
        "Mayor’s Assistant",
        "Director of Oddities",
      ][id % 4],
    line,
  };
}
