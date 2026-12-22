const fs = require("node:fs"),
  p = require("node:path");
const { build, Platform, Arch } = require("electron-builder");
process.env.ELECTRON_BUILDER_COMPRESSION_LEVEL = "3";
const meta = require("./package.json");
const stage = p.join(__dirname, "build", "desktop-app");
function copy(file, dest = file) {
  let target = p.join(stage, dest);
  fs.mkdirSync(p.dirname(target), { recursive: true });
  fs.cpSync(p.resolve(file), target, {
    recursive: true,
    filter: (source) =>
      !/[\\/]napi-v3[\\/](darwin|linux|win32[\\/]arm64)/.test(source),
  });
}
fs.mkdirSync(stage, { recursive: true });
for (const f of [
  "index.html",
  "style.css",
  "game.js",
  "applicants.js",
  "events.js",
  "effects.js",
  "gifts.json",
  "preload.cjs",
  "updates.cjs",
  ...require("./gifts.json").map(({ id }) => "icons/" + id + ".webp"),
  "world.js",
  "rules.js",
  "automod.js",
  "chat-filter.js",
  "reader.ps1",
  "capture.ps1",
  "server.cjs",
  "live.cjs",
  "officer.cjs",
  "voice.cjs",
  "desktop.cjs",
  "rounded.js",
  "three.module.min.js",
  "three.core.min.js",
  "font.woff2",
  "USAGE.txt",
  "notices",
  "LICENSE",
  "NOTICES.md",
  "build/ChatCapture.dll",
  "voice/tokenizer.json",
  "voice/onnx/model_quantized.onnx",
])
  copy(f);
for (const voice of [
  "am_adam",
  "am_fenrir",
  "am_onyx",
  "af_heart",
  "af_bella",
  "am_michael",
  "am_puck",
])
  copy("voice/" + voice + ".bin");
for (const [name, location] of Object.entries({
  three: "LICENSE",
  "@fontsource/nunito": "LICENSE",
  "kokoro-js": "LICENSE",
}))
  copy(
    "node_modules/" + name + "/" + location,
    "notices/" + name + "-LICENSE.txt",
  );
for (const name of ["phonemizer", "onnxruntime-common", "onnxruntime-node"])
  copy("node_modules/" + name, "vendor/" + name);
// Resolve the updater's production dependencies, including nested versions.
const seen = new Set();
function includeModule(dir) {
  if (seen.has(dir)) return;
  seen.add(dir);
  copy(dir, p.join("vendor", p.relative("node_modules", dir)));
  const pkg = JSON.parse(fs.readFileSync(p.join(dir, "package.json")));
  for (const dep of Object.keys(pkg.dependencies || {})) {
    let parent = dir;
    while (
      !fs.existsSync(p.join(parent, "node_modules", dep, "package.json"))
    ) {
      if (parent === ".") throw Error("Missing dependency " + dep);
      parent = p.dirname(parent);
    }
    includeModule(p.join(parent, "node_modules", dep));
  }
}
includeModule("node_modules/an-array-of-english-words");
includeModule("node_modules/electron-updater");
includeModule("node_modules/tiktok-live-connector");
const manifest = {
  name: "bucktown-desktop",
  type: "module",
  description: meta.description,
  version: meta.version,
  author: "Bucktown contributors",
  main: "desktop.cjs",
  license: "MIT",
};
fs.writeFileSync(p.join(stage, "package.json"), JSON.stringify(manifest));
// Keep runtime modules explicit so the installer never bundles dev tools or user files.
build({
  publish: "never",
  targets: Platform.WINDOWS.createTarget(["nsis", "portable"], Arch.x64),
  config: {
    appId: "io.bucktown.director",
    productName: "Bucktown",
    electronDist: p.resolve("node_modules/electron/dist"),
    electronVersion: require("electron/package.json").version,
    directories: { app: stage, output: p.resolve("build/portable") },
    asar: false,
    npmRebuild: false,
    files: ["**/*", "!vendor/**/*", "!node_modules/**/*"],
    extraResources: [
      {
        from: p.join(stage, "vendor"),
        to: "app/node_modules",
        filter: ["**/*"],
      },
    ],
    win: { signAndEditExecutable: false },
    publish: [
      {
        provider: "github",
        owner: "crankity",
        repo: "bucktown",
        releaseType: "release",
      },
    ],
    nsis: {
      oneClick: false,
      perMachine: false,
      artifactName: "Bucktown-Setup-${version}.exe",
      differentialPackage: true,
    },
    portable: { artifactName: "Bucktown.exe", requestExecutionLevel: "user" },
    compression: "normal",
  },
}).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});