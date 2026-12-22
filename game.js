import { trigger, timeline, moveCar } from "./events.js";
import catalog from "./gifts.json" with { type: "json" };
import { driverVoice, windowsVoice, drivers } from "./applicants.js";
import {
  giftKey,
  defaults,
  safe,
  clean,
  studioEvents,
  boost,
  local,
  climate,
} from "./rules.js";
import { check } from "./automod.js";
import {
  englishText,
  validHandle,
  rejection,
  freshReply,
  replyKey,
} from "./chat-filter.js";
const $ = (id) => document.getElementById(id),
  feed = location.search === "?feed",
  bus = new BroadcastChannel("bucktown-v1");
if (feed) {
  document.body.className = "clean";
  document.title = "Bucktown • Clean Feed";
} else {
  document.title = "Bucktown • Director";
  document.body.className = "director";
}
if (!feed && window.bucktownUpdates) {
  const updates = window.bucktownUpdates,
    button = $("updateAction");
  function renderUpdate({ version, action, message, target }) {
    $("updates").hidden = false;
    $("version").textContent = "v" + version;
    $("updateStatus").textContent = message;
    button.hidden = action === "source";
    button.textContent =
      {
        check: "Check for updates",
        checking: "Checking…",
        download: "Download " + target,
        downloading: "Downloading…",
        install: "Install & restart",
        installing: "Installing…",
      }[action] || "";
    button.disabled = !["check", "download", "install"].includes(action);
    button.onclick = () => updates.run(action);
  }
  updates.subscribe(renderUpdate);
  $("releases").onclick = () => updates.run("releases");
  updates
    .run("status")
    .then(renderUpdate)
    .catch(() => {
      $("updates").hidden = true;
    });
}
await document.fonts.load("900 20px Nunito");
const { draw, towns } = feed
  ? await import("./world.js")
  : { towns: ["Bellwick", "Coral Quay", "Frostpine"] };
const api = async (k, d = {}) => {
  try {
    return await (
      await fetch("/" + k, {
        method: "POST",
        headers: { "X-Bucktown": "1" },
        body: JSON.stringify(d),
      })
    ).json();
  } catch {
    return { error: "Check the Bucktown server" };
  }
};
let maps = JSON.parse(localStorage.maps || "null") || structuredClone(defaults),
  blocked = localStorage.blocked || "";
if (!feed && !localStorage.bucktownGifts) {
  for (const m of defaults.slice(6))
    if (!maps.some((saved) => giftKey(saved[0]) === giftKey(m[0])))
      maps.push([...m]);
  localStorage.maps = JSON.stringify(maps);
  localStorage.bucktownGifts = "1";
}
let crop = JSON.parse(localStorage.crop || "[80.5,19,18.5,78]"),
  demo = localStorage.demo !== "off",
  live = false,
  reading = false,
  armed = false;
let loadingOfficer = !feed && localStorage.officerAI !== "off";
let evacuated = false,
  generation = 0;
const order = drivers.map((_, i) => i);
let passing = null;
let q = [],
  credits = new Map(),
  cur = null,
  round = 0,
  town = 0,
  population = 0,
  no = 0,
  id = 100,
  step = 0,
  now = 0,
  until = {},
  banner = "",
  giftIcon = "",
  transition = 0,
  weather = 28;
let conditions = {},
  depth = 0,
  wet = 0,
  lightStart = 0;
function resetClimate() {
  conditions = {};
  depth = wet = 0;
  lightStart = now;
  weather = now + 32;
}
function setClimate(o) {
  Object.assign(conditions, o);
  if (o.light) lightStart = now;
  if (o.weather) {
    until.Rain = 0;
    weather = Infinity;
  }
}
function climateState() {
  let type =
    until.Rain > now
      ? town === 2
        ? "snow"
        : "rain"
      : conditions.weather || "clear";
  let lunar = timeline(until, now).space;
  if (!lunar) {
    depth = Math.max(
      0,
      Math.min(
        1,
        depth +
          delta *
            (type === "snow" ? 1 / 22 : type === "clear" ? -1 / 40 : -1 / 12),
      ),
    );
    wet = Math.max(
      0,
      Math.min(
        1,
        wet + delta * (type === "rain" || type === "storm" ? 1 / 12 : -1 / 22),
      ),
    );
  }
  let light = conditions.light || "cycle",
    phase =
      light === "cycle"
        ? ((now - lightStart) % 90) / 90
        : { day: 0, sunset: 0.25, night: 0.5, dawn: 0.75 }[light];
  return { type, light, phase, depth, wet, elapsed: now };
}
let sound = false,
  audio,
  beat = 0,
  note = 0,
  requests = [],
  busy = false,
  history = new Map(),
  baseline = true;
const questions = [
  ["Wren", "Can we get a late bus home after the movies?"],
  ["Otis", "Can my dog be the mayor just for a day?"],
  ["Ella", "What if every Friday was a snow day?"],
  ["Finch", "Can the bakery stay open past midnight?"],
  ["Zoe", "Can I pay my rent in homemade cookies?"],
  ["Leo", "Could we have a parade every time it rains?"],
  ["Tess", "Is there room for one more cat in the library?"],
  ["Max", "Can we put a waterslide on the way to school?"],
  ["June", "How about a whole week without homework?"],
  ["Ari", "Can I open a tiny pizza shop by the park?"],
  ["Bee", "What if the sun never sets here?"],
  ["Rey", "Can we leave the lights on for the fireflies?"],
  ["Ivy", "Could the ice cream truck come down our street?"],
  ["Ezra", "Can my grandma plant tomatoes in the square?"],
  ["Ben", "Would you let me fly to work instead of driving?"],
  ["Jo", "Does everyone get a wish on their birthday?"],
];
let bag = [];
function randomDemo() {
  if (!bag.length) bag = questions.slice();
  return bag.splice(Math.floor(Math.random() * bag.length), 1)[0];
}
function tone(freq, len = 0.16, volume = 0.05) {
  if (!sound) return;
  let o = audio.createOscillator(),
    g = audio.createGain();
  o.type = "triangle";
  o.frequency.value = freq;
  g.gain.value = volume;
  g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + len);
  o.connect(g).connect(audio.destination);
  o.start();
  o.stop(audio.currentTime + len);
}
const activeEffects = new Set();
function giftAudio(effect) {
  if (!sound) return;
  const pattern = {
    Space: [262, 392, 523, 784],
    Boost: [659, 988, 1318],
    Cash: [880, 1320, 1175, 1760],
    Hearts: [523, 659, 784, 659, 1047],
    Finale: [330, 494, 659, 784, 988, 1319],
    Nuke: [132, 98, 52],
    Donuts: [440, 554, 659, 880],
    Party: [523, 659, 784, 1047],
    Rain: [784, 659, 587, 392],
  }[effect] || [690];
  pattern.forEach((f, i) => setTimeout(() => tone(f, 0.27, 0.053), 110 * i));
  if (effect === "Nuke" || effect === "Space") {
    const blast = effect === "Nuke",
      len = blast ? 2.5 : 3.8;
    const buffer = audio.createBuffer(
      1,
      Math.ceil(len * audio.sampleRate),
      audio.sampleRate,
    );
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    const src = audio.createBufferSource(),
      filter = audio.createBiquadFilter(),
      gain = audio.createGain(),
      start = audio.currentTime + 0.51;
    src.buffer = buffer;
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(blast ? 1300 : 130, start);
    filter.frequency.exponentialRampToValueAtTime(
      blast ? 60 : 620,
      start + len,
    );
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.exponentialRampToValueAtTime(0.28, start + (blast ? 0.04 : 1.5));
    gain.gain.exponentialRampToValueAtTime(0.001, start + len);
    src.connect(filter).connect(gain).connect(audio.destination);
    activeEffects.add(src);
    src.onended = () => activeEffects.delete(src);
    src.start(start);
  }
}
const voiceAt = (serial) =>
  driverVoice(serial, $("girls").value, $("boys").value);
for (const [id, preview, slots] of [
  ["girls", "hearGirls", [0, 4]],
  ["boys", "hearBoys", [1, 2]],
]) {
  const select = $(id);
  select.value = localStorage[id + "Voice"] || "auto";
  select.onchange = () => (localStorage[id + "Voice"] = select.value);
  let sample = 0;
  $(preview).onclick = async () => {
    if (speaking) return;
    getAudio();
    await say(
      "What if every Friday was a snow day?",
      false,
      true,
      voiceAt(slots[sample++ % 2]),
    );
    if (!sound) $("soundStatus").textContent = "Preview finished · game muted";
  };
}
const preset = $("preset"),
  rate = $("rate"),
  verdict = $("verdict");
preset.value = localStorage.officerPreset || "am_adam";
rate.value = localStorage.officerRate || "1.35";
verdict.value = localStorage.officerVerdict || "synth";
function voiceSettings() {
  $("factor").textContent = Number(rate.value).toFixed(2) + "×";
  $("clips").hidden = verdict.value !== "custom";
  $("clipInfo").textContent = ["approved", "denied"]
    .map((k) => k + (localStorage["saved_" + k] ? " saved" : " empty"))
    .join(" · ");
}
voiceSettings();
rate.oninput = () => {
  localStorage.officerRate = rate.value;
  voiceSettings();
};
for (let b of document.querySelectorAll("[data-rate]"))
  b.onclick = () => {
    rate.value = b.dataset.rate;
    rate.oninput();
  };
preset.onchange = () => {
  localStorage.officerPreset = preset.value;
};
verdict.onchange = () => {
  localStorage.officerVerdict = verdict.value;
  voiceSettings();
};
function getAudio() {
  if (!audio) audio = new AudioContext();
  audio.resume();
  return audio;
}
for (let k of ["approved", "denied"])
  $(k).onchange = async () => {
    try {
      let f = $(k).files[0];
      if (!f) return;
      if (f.size > 800000) throw Error("Use a clip under 800 KB");
      let buf = await getAudio().decodeAudioData(await f.arrayBuffer());
      if (buf.duration > 7) throw Error("Choose a clip under 7 seconds");
      let r = new FileReader();
      r.onload = () => {
        try {
          localStorage["saved_" + k] = r.result;
          voiceSettings();
        } catch {
          $("clipInfo").textContent = "Browser storage full";
        }
      };
      r.readAsDataURL(f);
    } catch (e) {
      $("clipInfo").textContent = e.message;
    }
  };
$("forget").onclick = () => {
  for (let k of ["approved", "denied"]) {
    localStorage.removeItem("saved_" + k);
    $(k).value = "";
  }
  voiceSettings();
};
function splitReply(line) {
  const key = /Denied!$/i.test(line)
    ? "denied"
    : /Approved!$/i.test(line)
      ? "approved"
      : "";
  const clip =
    verdict.value === "original" && key === "denied"
      ? "original"
      : verdict.value === "custom" && key && localStorage["saved_" + key]
        ? key
        : "";
  return {
    text: clip ? line.replace(/\s*(Approved|Denied)!$/i, "") : line,
    clip,
  };
}
function spokenReply(c) {
  return (
    c.line.replace(
      /\s*(welcome in|approved|denied|access granted|access denied)[.!]*$/i,
      "",
    ) + (c.ok ? " Approved!" : " Denied!")
  );
}
$("listen").onclick = async () => {
  if (speaking) {
    $("soundStatus").textContent =
      "Wait for the current line to finish or mute first.";
    return;
  }
  getAudio();
  await say(
    "In this town, winter never comes. Great! I needed a forecast. Denied!",
    true,
    true,
  );
  if (!sound) $("soundStatus").textContent = "Preview finished · game muted";
};

const speechCache = new Map();
let voiceID = 0,
  speaking = false,
  currentSource = null;
function stopVoice() {
  voiceID++;
  speaking = false;
  if (currentSource) {
    currentSource.stop();
    currentSource = null;
  }
  window.speechSynthesis?.cancel();
}
function prepare(line, cop = false, clip = false, speaker) {
  let k = JSON.stringify({
    line,
    cop,
    clip,
    voice: cop ? preset.value : speaker,
  });
  if (!speechCache.has(k)) {
    if (speechCache.size >= 14)
      speechCache.delete(speechCache.keys().next().value);
    let job = fetch("/voice", {
      method: "POST",
      headers: { "X-Bucktown": "1" },
      body: k,
      signal: AbortSignal.timeout(25000),
    })
      .then((r) => r.arrayBuffer())
      .then((b) => audio.decodeAudioData(b))
      .catch(() => {
        speechCache.delete(k);
        return null;
      });
    speechCache.set(k, job);
  }
  return speechCache.get(k);
}
async function say(line, cop = false, preview = false, speaker) {
  if (!cop) speaker ??= voiceAt(order[0]);
  if (!sound && !preview) return;
  stopVoice();
  let id = voiceID;
  speaking = true;
  const { text, clip } = cop ? splitReply(line) : { text: line, clip: "" };
  const speed = Number(rate.value);

  $("soundStatus").textContent = "Preparing local voice…";
  try {
    const parts = [prepare(text, cop, false, speaker)];
    if (clip === "original") parts.push(prepare("", true, true));
    else if (clip)
      parts.push(
        fetch(localStorage["saved_" + clip])
          .then((r) => r.arrayBuffer())
          .then((b) => audio.decodeAudioData(b))
          .catch(() => null),
      );
    for (let j = 0; j < parts.length; j++) {
      let buf = await parts[j];
      if (j) await new Promise((r) => setTimeout(r, 125));
      if (id !== voiceID) return;
      if (!buf) throw Error("No voice");
      const source = audio.createBufferSource();
      source.buffer = buf;
      source.playRate = cop && j === 0 ? speed : 1;
      source.playbackRate.value = pausedDialogue ? 0 : source.playRate;
      source.connect(audio.destination);
      currentSource = source;
      $("soundStatus").textContent = j
        ? "Verdict clip"
        : cop
          ? "Officer Pip speaking"
          : "Applicant speaking";
      await new Promise((resolve) => {
        source.onended = resolve;
        source.start();
      });
      if (id !== voiceID) return;
      currentSource = null;
    }
    $("soundStatus").textContent = "Local voices on";
  } catch {
    if (id !== voiceID) return;
    $("soundStatus").textContent =
      "Local voice unavailable · using Windows speech";
    if (window.speechSynthesis) {
      let u = new SpeechSynthesisUtterance(line);
      const v = speechSynthesis
        .getVoices()
        .filter((t) => t.localService && t.lang.startsWith("en"));
      if (v.length) {
        u.voice = windowsVoice(v, cop ? "am_adam" : speaker);
        u.pitch = cop ? 1.27 : 1;
        await new Promise((r) => {
          u.onend = u.onerror = r;
          speechSynthesis.speak(u);
          setTimeout(r, 14000);
        });
      }
    }
  } finally {
    if (id === voiceID) speaking = false;
  }
}
function profile(user, icon, demo) {
  if (icon && /^[A-Za-z0-9+/=]+$/.test(icon))
    return "data:image/png;base64," + icon;
  const n = Array.from(user).reduce((a, c) => a + c.codePointAt(0), 0);
  const bg = demo
    ? ["#52caba", "#bf99f7", "#ffa72e", "#71bdff"][n % 4]
    : "#c4d7e9";
  const face = demo
    ? '<rect x="15" y="10" width="34" height="35" rx="10" fill="#ffd488"/><path d="M13 23 Q12 3 31 5 Q54 3 51 23 L38 15 Q29 25 13 23" fill="#623943"/><g fill="#172344"><circle cx="25" cy="28" r="2"/><circle cx="39" cy="28" r="2"/></g><path d="M27 35 Q32 40 37 35" fill="none" stroke="#172344" stroke-width="2"/>'
    : '<circle cx="32" cy="23" r="13" fill="#496383"/>';
  return (
    "data:image/svg+xml," +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="' +
        bg +
        '"/><ellipse cx="32" cy="62" rx="26" ry="21" fill="#496383"/>' +
        face +
        "</svg>",
    )
  );
}

function log(s) {
  $("log").textContent = s;
}
let blockedCount = 0;
const usedReplies = new Set(),
  submitted = new Map();
let hostTopic = "";
function blockReason(reason) {
  if (reason) {
    blockedCount++;
    $("modInfo").textContent =
      "Automod on · " + blockedCount + " blocked · last: " + reason;
  }
  return !reason;
}
function setPhoto(img, entry) {
  const first = entry.photos?.[0] || entry.photo;
  if (img.dataset.source === first) return;
  img.dataset.source = first;
  img.referrerPolicy = "no-referrer";
  let index = 0;
  img.onerror = () => {
    const next = entry.photos?.[++index];
    if (!next) img.onerror = null;
    img.src = next || entry.photo;
  };
  img.src = first;
}
function enqueue(
  user,
  law,
  fake = false,
  icon = "",
  label = "",
  photos,
  viewer = false,
) {
  if (!fake && !blockReason(rejection(user, law, blocked))) return false;
  if (viewer && label) return false;
  user = clean(user).slice(0, 24);
  law = clean(law)
    .replace(/^in this town[ ,.…-]*/i, "")
    .slice(0, 96);
  if (
    !user ||
    !law ||
    q.length >= 40 ||
    [cur, ...q].some((e) => e?.user.toLowerCase() === user.toLowerCase()) ||
    (fake && !!check(user + " " + law, blocked))
  )
    return false;
  if (viewer) {
    if (!armed && !loadingOfficer) {
      $("localInfo").textContent =
        "Live chat paused. Enable local AI for fresh replies.";
      return false;
    }
    const phrase = replyKey(law);
    if (now - (submitted.get(phrase) ?? -Infinity) < 45) return false;
    submitted.set(phrase, now);
    if (submitted.size > 512) submitted.delete(submitted.keys().next().value);
  }
  let n = ++id,
    key = user.toLowerCase(),
    e = {
      user,
      law,
      photo: profile(user, icon, fake),
      photos,
      label,
      id: n,
      fake,
      fresh: viewer || (!fake && armed),
      topic: hostTopic,
      ...(viewer ? {} : local(law, n)),
    };
  q.splice(Math.max(0, q.length - (credits.get(key) || 0)), 0, e);
  credits.delete(key);
  return true;
}
function fill() {
  for (let n = 0; demo && q.length < 7 && n < 32; n++) {
    let pair = randomDemo();
    enqueue(...pair, true);
  }
}
function request(payload, accept, expire, fail) {
  if (!armed || requests.length >= 6) return fail?.();
  const task = { payload, accept, expire, fail };
  if (payload.kind === "law") requests.unshift(task);
  else requests.push(task);
  pump();
}
let session = 0;
function setAI(on) {
  session++;
  armed = on;
  for (const r of requests) r.fail?.();
  requests = [];
  for (const e of [cur, ...q])
    if (e?.pending) {
      e.pending = false;
      e.asked = false;
    }
  $("localArm").textContent = on ? "Disable local AI" : "Enable local AI";
}
const usesAI = (e) => armed && !e.asked && !e.ready;
function skip(e, why) {
  const i = q.indexOf(e);
  if (i >= 0) q.splice(i, 1);
  $("localInfo").textContent = "Entry skipped · " + why;
}
async function pump() {
  if (busy || !armed) return;
  busy = true;
  while (requests.length && armed) {
    let r = requests.shift(),
      token = generation,
      used = session;
    if (now > r.expire) {
      r.fail?.();
      continue;
    }
    let reply = await api("ask", r.payload);
    if (token !== generation || !armed || used !== session) {
      if (r.payload.kind === "gift") r.fail?.();
      continue;
    }
    if (reply.error) {
      r.fail?.(undefined, reply.error);
      if (!r.payload.fresh)
        $("localInfo").textContent = "Scripted reply used · " + reply.error;
      continue;
    }

    if (
      armed &&
      now <= r.expire &&
      safe(reply.job + " " + reply.line, blocked) &&
      !(/denied|no entry/i.test(reply.line) && reply.ok) &&
      !(/approved|access granted/i.test(reply.line) && !reply.ok)
    ) {
      const usedReply = r.accept(reply);
      if (r.payload.kind === "law" && !(r.payload.fresh && usedReply === false))
        $("localInfo").textContent =
          usedReply === false
            ? "Contextual fallback · AI arrived after the verdict"
            : "Local AI · last reply accepted";
    } else {
      if (!r.payload.fresh)
        $("localInfo").textContent = "Scripted reply used · filtered or late";
      r.fail?.();
    }
  }
  busy = false;
}
function gift(user, map, qty = 1, test = false) {
  if (!map) return;
  // The gift still counts, but a blocked name never reaches the screen.
  const shownName =
    validHandle(user) && safe(user, blocked) ? user : "A viewer";
  let [gift, effect, duration] = map;
  const action = (reply) => {
    let msg = {
      Space: "Next stop, the Moon!",
      Nuke:
        "Evacuate " +
        (timeline(until, now).space ? "Luna Base" : towns[town]) +
        "!",
      Donuts: "Donuts for everyone!",
      Rain: "Storm incoming!",
      Party: "Party time!",
      Cash: "Make it rain!",
      Hearts: "Love is in the air!",
      Finale: "Light up the sky!",
    }[effect];
    trigger(until, effect, now, duration);
    if (effect === "Boost") {
      const before = q.findIndex(
        (e) => e.user.toLowerCase() === user.toLowerCase(),
      );
      msg = boost(q, credits, user, qty);
      if (before > 0) {
        const from = before + 1,
          to = Math.max(1, from - qty);
        moveCar(order, from, to);
        // A pass outside the draw distance gets a close-up of the back of the line.
        const startSlot = Math.min(6, from),
          endSlot = Math.min(5, to);
        if (
          !passing &&
          cur &&
          step !== 4 &&
          now >= transition &&
          !(until.Nuke > now || until.land > now)
        ) {
          passing = {
            from: startSlot,
            to: endSlot,
            start: now,
            length: 3.25 + 0.21 * (startSlot - endSlot - 1),
          };
          until.Boost = now + passing.length;
        }
      }
    } else if (effect === "Nuke") {
      population = 0;
      evacuated = true;
    }
    giftIcon = iconFor(gift);
    banner =
      shownName +
      " • " +
      (["Boost", "Space", "Nuke"].includes(effect)
        ? msg
        : reply?.line && englishText(reply.line)
          ? reply.line
          : msg);
    until.banner =
      now + (effect === "Space" ? 4.6 : effect === "Nuke" ? duration : 4);
    giftAudio(effect);
    log(shownName + " · " + gift + " · " + msg);
  };
  if (test || effect === "Boost" || !armed || requests.length >= 6) action();
  else {
    let done = false,
      token = generation;
    const once = (r) => {
      if (token === generation && !done) {
        done = true;
        action(r);
      }
    };
    request({ kind: "gift", gift, effect }, once, now + 8, once);
    setTimeout(() => once(), 8100);
  }
}
function change() {
  resetClimate();
  town = (town + 1) % 3;
  evacuated = false;
  population = no = 0;
  round = now;
  transition = now + 0.85;
  weather = now + 25 + Math.random() * 45;
}
function clearQueue() {
  generation++;
  passing = null;
  q = [];
  cur = null;
  step = 0;
  credits.clear();
  requests = [];
  stopVoice();
}
function start() {
  fill();
  const next = q[0];
  if (next?.fresh && !next.ready) {
    if (!armed && !loadingOfficer)
      skip(next, "Enable local AI for live replies.");
    else if (usesAI(next) && !busy) query(next);
    return;
  }
  cur = q.shift();
  if (!cur) return;
  cur.start = now;
  step = 1;
  cur.read = Math.max(3.5, 1.4 + cur.law.length / 14);
  if (usesAI(cur)) query(cur);
  say(cur.law);
}
function query(e) {
  e.asked = true;
  e.pending = true;
  request(
    { kind: "law", law: e.law, fresh: e.fresh, topic: e.topic },
    (r) => {
      e.pending = false;
      if (e.fresh) {
        if (!q.includes(e)) return false;
        const answer = freshReply(r, usedReplies, blocked);
        if (!answer) {
          if (!e.retried) {
            e.retried = true;
            e.asked = false;
            return false;
          }
          skip(e, "No new English reply.");
          return false;
        }
        usedReplies.add(replyKey(answer.line));
        Object.assign(e, answer, { ready: true });
        return true;
      }
      if (cur === e && step !== 1) return false;
      Object.assign(e, r);
    },
    now + 16,
    (_, why) => {
      e.pending = false;
      if (e.fresh) skip(e, why || "No usable reply in time.");
    },
  );
}
const stampHold = 0.88,
  driveTime = (ok) => (ok ? 1.54 : 3.25);
let pausedDialogue = false;
function tick() {
  if (
    passing &&
    (now >= passing.start + passing.length ||
      until.Nuke > now ||
      until.land > now)
  )
    passing = null;
  const cinematic = until.Nuke > now || until.land > now || !!passing;
  if (cinematic !== pausedDialogue) {
    pausedDialogue = cinematic;
    if (currentSource)
      currentSource.playbackRate.value = cinematic ? 0 : currentSource.playRate;
    if (cinematic) window.speechSynthesis?.pause();
    else window.speechSynthesis?.resume();
  }
  if (now - round >= 120) change();
  if (now >= weather) {
    until.Rain = now + 15;
    weather = now + 135;
  }
  if (sound && !cinematic && now >= beat) {
    beat = now + 0.345;
    tone(
      [
        392, 494, 587, 740, 659, 494, 440, 330, 392, 494, 523, 659, 587, 0, 294,
        0,
      ][note++ % 16] || 1,
      0.34,
      0.013,
    );
  }
  if (now < transition || cinematic) {
    if (cur) cur.start += delta;
    return;
  }
  if (!cur) start();
  else if (step === 1 && usesAI(cur)) query(cur);
  if (!cur) return;
  let a = now - cur.start;
  if (sound && step === 1 && !cur.pending && !cur.prepared) {
    cur.prepared = true;
    prepare(splitReply(spokenReply(cur)).text, true);
  }
  if (sound && step === 2 && q[0] && !q[0].warmed) {
    q[0].warmed = true;
    prepare(q[0].law, false, false, voiceAt(order[1]));
  }
  if (
    step === 1 &&
    !speaking &&
    a >= cur.read &&
    ((!loadingOfficer && (!armed || !cur.pending)) || a >= 9)
  ) {
    if (armed && cur.pending)
      $("localInfo").textContent = "Contextual fallback · AI still responding";
    step = 2;
    cur.line = spokenReply(cur);
    cur.end = a + Math.max(3.5, cur.line.length / 13);
    say(cur.line, true);
  }
  if (step === 2 && !speaking && a >= cur.end) {
    cur.end = a;
    step = 3;
    cur.ok ? population++ : no++;
    tone(cur.ok ? 880 : 180, 0.42, 0.12);
    if (cur.ok) {
      setClimate(climate(cur.law));
      until.Party = Math.max(until.Party || 0, now + 1.7);
    }
  } else if (step === 3 && a > cur.end + stampHold) step = 4;
  else if (step === 4 && a > cur.end + stampHold + driveTime(cur.ok)) {
    order.push(order.shift());
    cur = null;
    step = 0;
    fill();
  }
  if (q[0] && usesAI(q[0]) && !busy) query(q[0]);
}
function state() {
  let a = cur ? now - cur.start : 0,
    leave =
      step === 4
        ? Math.min(1, (a - cur.end - stampHold) / driveTime(cur.ok))
        : 0;
  return {
    ...climateState(),
    evacuated,
    town,
    population,
    no,
    order,
    pass: passing
      ? {
          ...passing,
          progress: Math.min(1, (now - passing.start) / passing.length),
        }
      : null,
    cur,
    step,
    leave,
    ok: cur?.ok,
    talk: step === 2,
    count: q.length + Number(!!cur),
    queueView: step === 4 || !cur,
    ...timeline(until, now),
    donut: until.Donuts > now,
    rain: until.Rain > now,
    party: until.Party > now,
    giftIcon,
    gift: until.banner > now ? banner : "",
    prompt: cur?.topic ?? hostTopic,
    remaining: Math.ceil(120 - now + round),
    wipe: transition - now,
  };
}
let lastParty = false;
function displayUser(el, entry) {
  if (entry?.label) {
    if (el.firstElementChild?.dataset.label === entry.label) return;
    const image = document.createElement("img");
    image.dataset.label = entry.label;
    image.alt = "Viewer name";
    image.className = "studioName";
    image.src = "data:image/png;base64," + entry.label;
    el.replaceChildren(image);
  } else if (el.firstElementChild || el.textContent !== (entry?.user || ""))
    el.textContent = entry?.user || "";
}
function paint(s) {
  let c = s.cur,
    stamp = s.step === 3;
  $("speech").style.fontSize =
    (s.step === 1 ? c.law.length : c?.line.length || 0) > 65
      ? "3.27cqw"
      : "3.95cqw";
  function put(id, msg) {
    if ($(id).textContent !== String(msg)) $(id).textContent = msg;
  }
  put("prompt", s.prompt || "Tell Pip why you should get in");
  put("pop", s.population);
  put("no", s.no);
  put("town", s.space ? "Luna Base" : towns[s.town]);
  put(
    "timer",
    Math.floor(s.remaining / 60) +
      ":" +
      String(s.remaining % 60).padStart(2, "0"),
  );
  put("waiting", Math.max(0, s.count - Number(!!c)) + " in line");
  put("gift", s.gift);
  const badge = $("gift");
  if (badge.dataset.icon !== s.giftIcon) {
    badge.dataset.icon = s.giftIcon;
    badge.style.backgroundImage = s.giftIcon ? "url(" + s.giftIcon + ")" : "";
  }
  $("who").hidden = !c || s.step === 4;
  displayUser($("tag"), c);
  $("card").hidden = !c || s.step === 4;
  if (c) {
    for (let id of ["avatar", "mini"]) setPhoto($(id), c);
    displayUser($("name"), c);
    put("job", c.job);
    put("form", stamp && c.ok ? "★  CITIZEN CARD" : "★  ENTRY APPLICATION");
    put("num", "Nº " + String(c.id).padStart(5, "0"));
    put("rule", "“" + c.law + "”");
    put("stamp", stamp ? (c.ok ? "APPROVED" : "DENIED") : "");
    $("stamp").style.color = c.ok ? "#09834f" : "#dc3426";
  }
  if (s.step === 1) displayUser($("speaker"), c);
  else put("speaker", "OFFICER PIP");
  put(
    "line",
    s.step === 1
      ? c.law
      : s.step === 4
        ? c.ok
          ? "Welcome to " + (s.space ? "Luna Base" : towns[s.town]) + "!"
          : "Take the exit on your right!"
        : c
          ? c.line
          : "Why should I let you into " +
            (s.space ? "Luna Base" : towns[s.town]) +
            "?",
  );
  put("wipe", "");
  $("wipe").style.opacity = Math.min(1, Math.max(0, s.wipe));
  const cinema = !!(s.launch || s.blast || s.wash || s.pass);
  document
    .querySelector("main")
    .classList.toggle("cinema", cinema || s.wipe > 0);
  const curtain = s.blast
    ? Math.max(0, 1 - Math.abs(s.blast - 5.76) / 0.238)
    : 0;
  $("flash").style.background = curtain ? "#211a31" : "white";
  $("flash").style.opacity = Math.max(
    s.wash || 0,
    curtain,
    s.blast ? Math.max(0, 1 - Math.abs(s.blast - 1.12) / 0.36) : 0,
  );
  if (cinema) $("wipe").style.opacity = 0;
  if (lastParty && !s.party)
    document.querySelectorAll(".confetti").forEach((d) => d.remove());
  if (s.party && !lastParty)
    for (let i = 0; i < 46; i++) {
      let d = document.createElement("div");
      d.className = "confetti";
      d.style.cssText =
        "position:absolute;width:1.5%;height:1.5%;top:-2%;left:" +
        Math.random() * 100 +
        "%;background:hsl(" +
        Math.random() * 360 +
        ",95%,60%)";
      document.querySelector("main").append(d);
      d.animate(
        [
          { transform: "translateY(0)" },
          { transform: "translateY(7300%) rotate(840deg)" },
        ],
        { duration: 1600 + Math.random() * 1600, iterations: Infinity },
      ).onfinish = () => d.remove();
    }
  lastParty = s.party;
}
let delta = 0;
if (feed) {
  // Coalesce stale updates when WebGL is slower than the Director.
  let latest,
    previous = performance.now();
  bus.onmessage = (e) => {
    if (typeof e.data === "object") latest = e.data;
  };
  setInterval(() => {
    if (!latest) return;
    const s = latest,
      ms = performance.now();
    latest = null;
    paint(s);
    draw(s, Math.min(0.2, (ms - previous) / 1000));
    previous = ms;
  }, 1000 / 30);
} else {
  // Keep the clock and queue in the Director. Only the game renders WebGL.
  const epoch = performance.now();
  let last = epoch;
  setInterval(() => {
    let ms = performance.now();
    delta = Math.min((ms - last) / 1000, 1);
    last = ms;
    now = (ms - epoch) / 1000;
    tick();
    const s = state();
    bus.postMessage({ ...s, dt: delta });
    const label =
      (s.space ? "Luna Base" : towns[town]) +
      "   ·   " +
      (cur
        ? (cur.label ? "Viewer" : cur.user) + "   ·   " + q.length + " waiting"
        : "Waiting for a rule");
    if ($("activity").textContent !== label) $("activity").textContent = label;
  }, 1000 / 30);
}
const giftList = catalog.map(({ name, id }) => [
  id === 5879 ? "Donut" : id === 9521 ? "Dino" : name,
  id,
  name,
]);
function iconFor(value) {
  const item = giftList.find(([name]) => giftKey(name) === giftKey(value));
  return item ? "icons/" + item[1] + ".webp" : "";
}
function giftLabel(btn, name) {
  const label = document.createElement("span");
  label.textContent = name || "Custom…";
  btn.replaceChildren(label);
  btn.title = label.textContent;
  if (name) {
    const img = new Image();
    img.alt = "";
    img.src = iconFor(name);
    btn.prepend(img);
  }
}
const picker = $("giftPicker"),
  search = $("giftSearch"),
  options = $("giftOptions");
$("closeGifts").onclick = () => picker.close();
function chooseGift(target) {
  search.value = "";
  search.oninput = () => {
    options.replaceChildren();
    for (const [name, , alias] of [...giftList, [""]]) {
      if (
        name &&
        !(name + " " + alias)
          .toLowerCase()
          .includes(search.value.toLowerCase().trim())
      )
        continue;
      const option = document.createElement("button");
      giftLabel(option, name);
      option.classList.toggle("on", name === target.value);
      option.onclick = () => {
        picker.close();
        target.value = name;
        target.onchange();
      };
      options.append(option);
    }
  };
  search.oninput();
  picker.showModal();
  options.scrollTop = 0;
  search.focus();
}
function mapping(a) {
  let row = document.createElement("div");
  row.className = "mapping";
  row.innerHTML =
    '<button class="giftChoice" aria-haspopup="dialog"></button><select aria-label="Event"></select><input aria-label="Seconds" type="number" min="1" max="3600"><button title="Test gift">▶</button><button title="Remove gift">×</button><input aria-label="Custom gift" placeholder="Gift name" maxlength="32">';
  let [gift, type, seconds, play, del, custom] = row.children;
  gift.onclick = () => chooseGift(gift);
  for (let [, effect] of defaults) type.add(new Option(effect, effect));
  gift.value =
    giftList.find(([name]) => giftKey(name) === giftKey(a[0]))?.[0] || "";
  custom.value = gift.value ? "" : a[0];
  type.value = a[1];
  seconds.value = a[2];
  gift.onchange = () => {
    giftLabel(gift, gift.value);
    custom.hidden = !!gift.value;
  };
  type.onchange = () => {
    seconds.disabled = type.value === "Boost";
    seconds.title = seconds.disabled
      ? "Moves one place per rose"
      : "Duration in seconds";
  };
  gift.onchange();
  type.onchange();
  row.read = () => [
    gift.value || custom.value.trim(),
    type.value,
    Math.max(1, Math.min(3600, +seconds.value || 1)),
  ];
  play.onclick = () => window.testGift(row.read());
  del.onclick = () => row.remove();
  $("maps").append(row);
}

window.testGift = (m) =>
  gift(q[2]?.user || q.at(-1)?.user || "River", m, 1, true);
maps.forEach(mapping);
$("add").onclick = () =>
  mapping([
    giftList.find(
      ([n]) => ![...$("maps").children].some((r) => r.read()[0] === n),
    )?.[0] || "Rose",
    "Rain",
    20,
  ]);
$("save").onclick = () => {
  maps = [...$("maps").children].map((o) => o.read()).filter((m) => m[0]);
  localStorage.maps = JSON.stringify(maps);
  log("Mappings saved");
};
$("topicForm").onsubmit = (event) => {
  event.preventDefault();
  const text = $("topicText").value;
  if (text && (!englishText(text) || check(text, blocked))) {
    $("topicNote").textContent = "Use plain English without blocked words.";
    return;
  }
  hostTopic = text.trim();
  $("topicNote").textContent = hostTopic
    ? "On air for new entries: " + hostTopic
    : "Open applications";
};
$("clearTopic").onclick = () => {
  $("topicText").value = "";
  $("topicForm").requestSubmit();
};
$("block").value = blocked;
$("store").onclick = () => {
  blocked = localStorage.blocked = $("block").value;
  log("Filter saved");
};
$("next").onclick = change;
$("rain").onclick = () => (until.Rain = now + 25);
$("reset").onclick = () => {
  for (const src of activeEffects) src.stop();
  until = {};
  passing = null;
  resetClimate();
};
for (let el of document.querySelectorAll("[data-sky]"))
  el.onclick = () => setClimate({ [el.dataset.sky]: el.value });
$("entry").onsubmit = (e) => {
  e.preventDefault();
  if (enqueue($("user").value, $("text").value)) {
    let i = q.findIndex((e) => e.user === clean($("user").value).slice(0, 24));
    let a = q.splice(i, 1)[0];
    a.test = true;
    q.unshift(a);
    log("Test queued next");
  } else log("Entry blocked, duplicate, or queue full");
};
$("out").onclick = () =>
  window.open("/?feed", "BucktownFeed", "width=504,height=896");
$("audio").onclick = () => {
  getAudio();
  sound = !sound;
  if (!sound) {
    stopVoice();
    for (const src of activeEffects) src.stop();
    $("soundStatus").textContent = "Muted";
  } else if (cur && step <= 2) say(step === 1 ? cur.law : cur.line, step === 2);
  $("audio").textContent = sound ? "Mute" : "Enable sound";
  tone(700);
};
function modeLabel() {
  $("demo").textContent = demo ? "Stop demo" : "Start demo";
  $("demo").classList.toggle("on", demo);
  if (!reading)
    $("status").textContent = demo
      ? "Demo running · simulated viewers"
      : "Demo off · only manual entries until connected";
}
function mode(on) {
  resetClimate();
  demo = on;
  localStorage.demo = demo ? "on" : "off";
  evacuated = false;
  until = {};
  transition = 0;
  clearQueue();
  modeLabel();
  population = no = 0;
  round = now;
}
modeLabel();
$("demo").onclick = () => {
  if (!live) mode(!demo);
};
function stopLocal() {
  api("local");
  $("localInfo").textContent = "Local AI off · scripted replies";
}
let downloadController;
function modelChoice() {
  const opt = $("model").selectedOptions[0];
  const missing = !!opt?.dataset.download;
  $("pullModel").hidden = !missing;
  $("pullStatus").hidden = true;
  $("localArm").disabled = !armed && (!opt || missing);
  if (missing) $("pullModel").textContent = "Download " + opt.value;
  return missing;
}
async function findModels(preferred) {
  $("localInfo").textContent = "Looking for Ollama…";
  const r = await api("models"),
    list = r.models || [];
  $("model").replaceChildren(...list.map((name) => new Option(name, name)));
  const group = document.createElement("optgroup");
  group.label = "Available to download";
  for (const name of r.catalog || []) {
    if (list.includes(name)) continue;
    const opt = new Option(name, name);
    opt.dataset.download = "1";
    group.append(opt);
  }
  if (group.children.length) $("model").append(group);
  if (list.includes(preferred)) $("model").value = preferred;
  else if (list.includes(localStorage.localModel))
    $("model").value = localStorage.localModel;
  $("model").disabled = !$("model").options.length;
  modelChoice();
  if (armed && list.includes(localStorage.localModel)) {
    $("localInfo").textContent = "Local AI active · " + localStorage.localModel;
    return;
  }
  $("localInfo").textContent =
    r.error ||
    (list.length
      ? "Pick a model, then enable. Runs on this PC with no account."
      : "Choose a model and click Download.");
}
$("findModels").onclick = () => findModels();
$("pullModel").onclick = async () => {
  if (downloadController) {
    downloadController.abort();
    return;
  }
  const model = $("model").value,
    status = $("pullStatus");
  const controller = (downloadController = new AbortController());
  $("model").disabled =
    $("findModels").disabled =
    $("localArm").disabled =
      true;
  $("pullModel").textContent = "Cancel download";
  status.hidden = false;
  status.textContent = "Starting download…";
  let done = false;
  try {
    const response = await fetch("/pull", {
      method: "POST",
      headers: { "X-Bucktown": "1" },
      body: JSON.stringify({ model }),
      signal: controller.signal,
    });
    const reader = response.body
      .pipeThrough(new TextDecoderStream())
      .getReader();
    let buffer = "";
    while (true) {
      const part = await reader.read();
      buffer += part.value || "";
      const lines = buffer.split("\n");
      buffer = part.done ? "" : lines.pop();
      for (const line of lines) {
        if (!line.trim()) continue;
        const info = JSON.parse(line);
        if (info.error) throw Error(info.error);
        if (info.status === "success") done = true;
        status.textContent = info.total
          ? "Downloading " +
            model +
            " · " +
            Math.floor((100 * (info.completed || 0)) / info.total) +
            "%"
          : info.status;
      }
      if (part.done) break;
    }
    if (!done) throw Error("Download interrupted. Try again.");
  } catch (e) {
    status.textContent = controller.signal.aborted
      ? "Download cancelled."
      : e.message;
    controller.abort();
  } finally {
    downloadController = null;
    $("model").disabled = $("findModels").disabled = false;
    $("localArm").disabled = !armed;
    $("pullModel").textContent = "Download " + model;
  }
  if (done) {
    await findModels(model);
    if (
      $("model").value === model &&
      !$("model").selectedOptions[0].dataset.download
    ) {
      if (armed) await enableLocal();
      else
        $("localInfo").textContent =
          model + " downloaded. Click Enable local AI.";
    }
  }
};
$("getOllama").onclick = async () => {
  const r = await api("getollama");
  if (r.error) $("localInfo").textContent = r.error;
};
async function enableLocal() {
  const model = $("model").value;
  loadingOfficer = true;
  localStorage.localModel = model;
  $("findModels").disabled =
    $("localArm").disabled =
    $("model").disabled =
      true;
  $("localInfo").textContent = "Loading " + model + "…";
  const r = await api("local", { model });
  $("findModels").disabled =
    $("localArm").disabled =
    $("model").disabled =
      false;
  loadingOfficer = false;
  if (r.ready) localStorage.officerAI = "on";
  setAI(!!r.ready);
  $("localInfo").textContent =
    r.error || "Ready · viewers, tests and demo get AI replies";
}
$("localArm").onclick = () => {
  if (armed) {
    localStorage.officerAI = "off";
    setAI(false);
    stopLocal();
    modelChoice();
  } else enableLocal();
};
$("model").onchange = () => {
  if (!modelChoice() && armed) enableLocal();
};
if (!feed)
  findModels()
    .then(() => {
      const selected = localStorage.localModel || "qwen3.5:4b";
      if (
        localStorage.officerAI !== "off" &&
        [...$("model").options].some(
          (o) => !o.dataset.download && o.value === selected,
        )
      ) {
        $("model").value = selected;
        return enableLocal();
      }
    })
    .finally(() => {
      loadingOfficer = false;
    });
if (crop.length === 4) crop.push(6, 26, 0);
crop.forEach((n, i) => {
  let el = document.createElement("input");
  el.type = "number";
  el.step = ".1";
  el.value = n;
  $(i < 4 ? "crop" : "photoCrop").append(el);
});
let direct = false,
  directSession = 0,
  polling = false,
  totalLive = 0;
$("handle").value = localStorage.broadcaster || "";
function directControls(active) {
  direct = active;
  directSession++;
  for (const id of ["handle", "inspect", "live", "demo"])
    $(id).disabled = active;
  $("connectLive").textContent = active ? "Disconnect" : "Connect LIVE";
  $("status").textContent = active
    ? "Screen reader off during direct connection."
    : "Screen reader off";
}
$("directForm").onsubmit = async (event) => {
  event.preventDefault();
  const handle = $("handle").value.trim().replace(/^@/, "");
  if (!direct && !/^[\w.]{1,24}$/.test(handle)) {
    $("directStatus").textContent =
      "Enter the channel @username, without a link.";
    return;
  }
  $("connectLive").disabled = true;
  if (direct) {
    directControls(false);
    await api("direct");
    clearQueue();
    $("directPreview").replaceChildren();
    $("directStatus").textContent = "Disconnected.";
  } else {
    mode(false);
    localStorage.broadcaster = handle;
    totalLive = 0;
    $("directPreview").replaceChildren();
    $("directStatus").textContent = "Connecting…";
    const r = await api("direct", { handle });
    if (r.error) $("directStatus").textContent = r.error;
    else directControls(true);
  }
  $("connectLive").disabled = false;
};
if (!feed)
  setInterval(async () => {
    if (!direct || polling) return;
    const token = directSession;
    polling = true;
    const r = await api("directPoll");
    polling = false;
    if (!direct || token !== directSession) return;
    if (r.error || r.phase === "ended") {
      directControls(false);
      $("directStatus").textContent = r.error || r.message;
      return;
    }
    for (const e of r.events || []) {
      totalLive++;
      const row = document.createElement("div"),
        photo = document.createElement("img");
      let message = e.law;
      if (!e.law) {
        const name = giftList.find(([, id]) => id === e.giftId)?.[0] || e.gift;
        const map = maps.find((m) => giftKey(m[0]) === giftKey(name));
        if (map) gift(e.user, map, e.qty);
        if (!validHandle(e.user) || !safe(e.user, blocked) || !map) continue;
        message = (name || "Gift") + " ×" + e.qty;
      } else {
        if (!enqueue(e.user, e.law, false, "", "", e.photos, true)) continue;
        if (e.photos?.length) {
          setPhoto(photo, { photos: e.photos, photo: profile(e.user) });
          row.append(photo);
        }
      }
      row.append(document.createTextNode("@" + e.user + " · " + message));
      $("directPreview").prepend(row);
      while ($("directPreview").childElementCount > 4)
        $("directPreview").lastElementChild.remove();
    }
    $("directStatus").textContent =
      r.message +
      (r.phase === "connected"
        ? " · " + totalLive + (totalLive === 1 ? " event" : " events")
        : "");
  }, 400);

async function reader(on, play) {
  if (direct) return;
  $("connectLive").disabled = on;
  reading = on;
  live = play;
  baseline = true;
  if (live) {
    mode(false);
  } else if (!on) {
    clearQueue();
    // Reader and local model have independent controls.
  }
  crop = [...$("crop").children, ...$("photoCrop").children].map(
    (el) => +el.value,
  );
  localStorage.crop = JSON.stringify(crop);
  $("live").textContent = live ? "Stop live reader" : "Start live reader";
  $("inspect").textContent = reading ? "Stop reader" : "Preview reader";
  $("inspect").disabled = live;
  $("demo").disabled = live;
  let r = await api("reader", { crop: on ? crop : null });
  $("status").textContent = r.error || (on ? "Reading Studio…" : "Reader off");
  if (!on) {
    modeLabel();
    $("preview").textContent = "";
  } else $("preview").parentElement.open = true;
}
$("inspect").onclick = () => reader(!reading, false);
$("live").onclick = () => reader(!live, !live);
if (!feed)
  setInterval(async () => {
    if (!reading) return;
    let token = generation,
      r = await api("poll");
    if (!reading || generation !== token) return;
    const events = studioEvents(
      (r.cards || []).filter(
        (c) =>
          !c.label &&
          validHandle(c.user) &&
          safe(c.user, blocked) &&
          (!c.body || !rejection(c.user, c.body, blocked)),
      ),
      maps,
    );
    $("status").textContent =
      r.error ||
      (live ? "Reader on" : "Preview") +
        " · " +
        events.length +
        " visible chat events · " +
        (r.method === "Window" ? "Studio window" : "screen");
    $("preview").replaceChildren();
    if (!events.length && !r.error)
      $("preview").textContent =
        "Waiting for viewer comments. Keep profile photos and messages inside the crop.";
    for (const event of events) {
      const row = document.createElement("div"),
        name = document.createElement("strong");
      if (event.icon) {
        const img = document.createElement("img");
        img.src = profile("", event.icon);
        row.append(img);
      }
      displayUser(name, event);
      row.append(
        name,
        document.createTextNode(
          " · " + (event.gift ? event.gift + " ×" + event.qty : event.law),
        ),
      );
      $("preview").append(row);
    }
    if (!live || r.error) return;
    const seen = new Map([...history].filter(([, v]) => now - v.time < 18));
    // Each viewer gets one place. Prefer their latest visible comment.
    const latest = new Map();
    for (const e of events) if (!e.gift) latest.set(e.user.toLowerCase(), e);
    for (const e of events) {
      const k = JSON.stringify([
          e.label ? "image-name" : e.user.toLowerCase(),
          e.gift || "",
          e.law?.toLowerCase(),
        ]),
        n = e.qty || 1,
        old = history.get(k)?.n || 0;
      seen.set(k, { n, time: now });
      if (old >= n) continue;
      if (e.gift) {
        if (!baseline)
          gift(
            e.user,
            maps.find((m) => m[0] === e.gift),
            n - old,
          );
      } else if (latest.get(e.user.toLowerCase()) === e)
        enqueue(e.user, e.law, false, e.icon, e.label, undefined, true);
    }
    history = seen;
    baseline = false;
  }, 570);
