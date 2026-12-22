const http = require("node:http"),
  fs = require("node:fs"),
  path = require("node:path"),
  { spawn } = require("node:child_process"),
  rl = require("node:readline");
const port = Number(process.env.BUCKTOWN_PORT) || 48932;
const host = "127.0.0.1:" + port,
  url = "http://" + host;
const direct = require("./live.cjs").createLive();
let reader,
  latest = { error: "Reader off" },
  last = 0,
  seq = 0;
function stop() {
  direct.stop();
  reader?.kill();
  reader = null;
  latest = { error: "Reader off" };
}
function run(c) {
  stop();
  if (
    !Array.isArray(c) ||
    ![4, 7].includes(c.length) ||
    c.slice(0, 4).some((n) => !Number.isFinite(n) || n < 0 || n > 100) ||
    c[2] < 2 ||
    c[3] < 2 ||
    c[0] + c[2] > 100 ||
    c[1] + c[3] > 100
  )
    throw Error("Check crop percentages");
  if (
    c.length === 7 &&
    c
      .slice(4)
      .some((n, i) => !Number.isInteger(n) || n < (i === 2 ? -64 : 0) || n > 96)
  )
    throw Error("Check photo settings");
  reader = spawn(
    "powershell.exe",
    [
      "-NoProfile",
      "-ExecutionPolicy",
      "Bypass",
      "-File",
      path.join(__dirname, "reader.ps1"),
      ...c.map(String),
    ],
    { windowsHide: true },
  );
  let child = reader;
  latest = { error: "Starting…" };
  rl.createInterface({ input: child.stdout }).on("line", (l) => {
    try {
      if (reader === child) latest = JSON.parse(l);
    } catch {}
  });
  child.on("exit", () => {
    if (reader === child) stop();
  });
}
// Local models through Ollama. Viewer text never leaves this PC.
const ollama = "http://127.0.0.1:11434/api/";
const catalog = ["qwen3.5:4b", "qwen3.5:2b", "qwen3.5:0.8b", "qwen3.5:9b"];
let pulling = false;
async function pullModel(model, res) {
  if (!catalog.includes(model)) throw Error("Choose a listed model");
  if (pulling) throw Error("A model download is already running");
  pulling = true;
  const controller = new AbortController();
  res.once("close", () => controller.abort());
  try {
    const response = await fetch(ollama + "pull", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model, stream: true }),
      signal: controller.signal,
    });
    if (!response.ok)
      throw Error((await response.json()).error || "Ollama download failed");
    res.setHeader("Content-Type", "application/x-ndjson");
    for await (const chunk of response.body) {
      if (!res.write(chunk))
        await require("node:events").once(res, "drain", {
          signal: controller.signal,
        });
    }
    res.end();
  } catch (e) {
    if (!res.destroyed)
      res.end(
        "\n" +
          JSON.stringify({
            error:
              e.message === "fetch failed"
                ? "Start Ollama and try again."
                : e.message,
          }) +
          "\n",
      );
  } finally {
    pulling = false;
  }
}
let localModel = "";
async function callOllama(route, body, ms) {
  let res;
  try {
    res = await fetch(ollama + route, {
      method: body ? "POST" : "GET",
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(ms),
    });
  } catch (e) {
    throw Error(
      e.name === "TimeoutError"
        ? "The model took too long"
        : "Ollama is not running. Install or start it, then click Find models",
    );
  }
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw Error(out.error || "Ollama returned " + res.status);
  return out;
}
async function listModels() {
  const { models = [] } = await callOllama("tags", null, 3000);
  return models
    .filter((m) => !m.remote_host && !/cloud$|embed/i.test(m.name))
    .map((m) => m.name);
}
async function useLocal(model) {
  const old = localModel;
  localModel = "";
  if (old && old !== model)
    await callOllama("generate", { model: old, keep_alive: 0 }, 5000).catch(
      () => {},
    );
  if (!model) return { ready: false };
  if (!(await listModels()).includes(model))
    throw Error("Choose an installed model");
  // Preload the selected model so the first viewer does not wait on a cold start.
  localModel = model;
  try {
    await callOllama(
      "generate",
      { model, keep_alive: "15m", options: { num_ctx: 2048 } },
      150000,
    );
  } catch (e) {
    localModel = "";
    throw e;
  }
  return { ready: true };
}
const { askLocal } = require("./officer.cjs").createOfficer((body, ms) => {
  if (!localModel) throw Error("Local AI is off");
  return callOllama("chat", { model: localModel, ...body }, ms);
});
const files = [
  "index.html",
  "style.css",
  "font.woff2",
  "game.js",
  "applicants.js",
  "events.js",
  "effects.js",
  "gifts.json",
  ...require("./gifts.json").map(({ id }) => "icons/" + id + ".webp"),
  "world.js",
  "rounded.js",
  "three.module.min.js",
  "three.core.min.js",
  "rules.js",
  "automod.js",
  "chat-filter.js",
  "node_modules/an-array-of-english-words/index.json",
];
const server = http.createServer(async (req, res) => {
  if (
    req.headers.host !== host ||
    (req.headers.origin && req.headers.origin !== url)
  ) {
    res.writeHead(403);
    return res.end();
  }
  res.setHeader("Cache-Control", "no-store");
  let key = req.url.split("?")[0].slice(1) || "index.html";
  if (files.includes(key)) {
    res.setHeader(
      "Content-Type",
      {
        js: "text/javascript",
        json: "application/json",
        webp: "image/webp",
        html: "text/html",
        css: "text/css",
        woff2: "font/woff2",
      }[key.split(".").pop()],
    );
    return fs.createReadStream(path.join(__dirname, key)).pipe(res);
  }
  if (req.method !== "POST" || req.headers["x-bucktown"] !== "1") {
    res.writeHead(404);
    return res.end();
  }
  res.setHeader("Content-Type", "application/json");
  try {
    let s = "";
    for await (let chunk of req) {
      s += chunk;
      if (s.length > 2048) throw Error("Too long");
    }
    let d = JSON.parse(s),
      out = {};
    if (key === "voice") {
      const clip = path.join(__dirname, "voice", "denied.wav");
      const b =
        d.clip && fs.existsSync(clip)
          ? fs.readFileSync(clip)
          : await require("./voice.cjs")(
              d.clip ? { ...d, line: "Access denied!" } : d,
            );
      res.setHeader("Content-Type", "audio/wav");
      return res.end(b);
    }
    if (key === "direct") {
      stop();
      last = Date.now();
      if (d.handle) direct.start(d.handle);
    }
    if (key === "directPoll") {
      last = Date.now();
      out = direct.poll();
    }
    if (key === "reader") {
      last = Date.now();
      if (d.crop) run(d.crop);
      else stop();
    }
    if (key === "poll") {
      last = Date.now();
      out = latest;
    }
    if (key === "ask") {
      const { ideas } = await import("./rules.js");
      out = await askLocal({
        ...d,
        ideas:
          d.kind === "gift" ? undefined : ideas(String(d.law).slice(0, 100)),
      });
    }
    if (key === "models") out = { models: await listModels(), catalog };
    if (key === "pull") return await pullModel(d.model, res);
    if (key === "local") out = await useLocal(d.model);
    if (key === "getollama") {
      const link = "https://ollama.com/download";
      if (process.versions.electron)
        await require("electron").shell.openExternal(link);
      else spawn("explorer.exe", [link], { windowsHide: true });
    }
    res.end(JSON.stringify(out));
  } catch (e) {
    res.end(JSON.stringify({ error: e.message.slice(0, 135) }));
  }
});
setInterval(() => {
  if ((reader || direct.active) && Date.now() - last > 15000) stop();
}, 2000);
process.on("exit", stop);

const ready = new Promise((resolve, reject) => {
  server.once("error", reject);
  server.listen(port, "127.0.0.1", () => {
    if (process.argv.includes("--open"))
      spawn("explorer.exe", [url], { windowsHide: true });
    resolve();
  });
});
module.exports = { ready, stop };
if (require.main === module)
  ready
    .then(() => console.log("Bucktown Director at " + url))
    .catch((e) => {
      console.error(e.message);
      process.exit(1);
    });
