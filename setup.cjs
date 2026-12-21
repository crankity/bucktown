// Resolve the same runtime assets on every install. Never fetch audio or account data.
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
process.chdir(__dirname);
const models = {
  "tokenizer.json":
    "77a02c8e164413299b4b4c403b14f8e0e1c1b727db4d46a09d6327b861060a34",
  "onnx/model_quantized.onnx":
    "fbae9257e1e05ffc727e951ef9b9c98418e6d79f1c9b6b13bd59f5c9028a1478",
};
const digest = (data) => createHash("sha256").update(data).digest("hex");
async function setup() {
  fs.mkdirSync("voice/onnx", { recursive: true });
  for (const file of ["three.core.min.js", "three.module.min.js"])
    fs.copyFileSync("node_modules/three/build/" + file, file);
  const geometry = fs.readFileSync(
    "node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js",
    "utf8",
  );
  fs.writeFileSync(
    "rounded.js",
    geometry.replace("from 'three'", "from './three.module.min.js'"),
  );
  fs.copyFileSync(
    "node_modules/@fontsource/nunito/files/nunito-latin-900-normal.woff2",
    "font.woff2",
  );
  for (const name of [
    "am_adam",
    "am_fenrir",
    "am_onyx",
    "af_heart",
    "am_michael",
    "af_bella",
    "am_puck",
  ]) {
    fs.copyFileSync(
      "node_modules/kokoro-js/voices/" + name + ".bin",
      "voice/" + name + ".bin",
    );
  }
  fs.mkdirSync("icons", { recursive: true });
  for (const { id, url, sha256, name } of require("./gifts.json")) {
    const dest = "icons/" + id + ".webp";
    if (fs.existsSync(dest) && digest(fs.readFileSync(dest)) === sha256)
      continue;
    const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
    const data = Buffer.from(await response.arrayBuffer());
    if (!response.ok || digest(data) !== sha256)
      throw Error("Could not verify the TikTok icon for " + name);
    fs.writeFileSync(dest, data);
  }
  for (const [file, hash] of Object.entries(models)) {
    const destination = path.join("voice", file);
    if (
      fs.existsSync(destination) &&
      digest(fs.readFileSync(destination)) === hash
    )
      continue;
    console.log("Downloading " + file + " from Hugging Face");
    const result = await fetch(
      "https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/" +
        file,
      { signal: AbortSignal.timeout(300000) },
    );
    if (!result.ok)
      throw Error("Model download returned HTTP " + result.status);
    const bytes = Buffer.from(await result.arrayBuffer());
    if (digest(bytes) !== hash)
      throw Error(
        "The model file differs from the verified version. Check the upstream release.",
      );
    fs.writeFileSync(destination, bytes);
  }
  console.log("Gatehouse is ready. Run npm start.");
}
setup().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
