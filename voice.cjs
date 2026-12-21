const { fork } = require("node:child_process");
const fs = require("fs"),
  path = require("path"),
  dir = path.join(__dirname, "voice");
// Synthesis blocks its process, so it runs in a helper to keep the app responsive.
const helper = require.main === module;
let ort, phonemize, vocab;
if (helper) {
  ort = require("onnxruntime-node");
  ({ phonemize } = require("phonemizer"));
  vocab = require("./voice/tokenizer.json").model.vocab;
}
let model,
  queue = Promise.resolve();
function wav(pcm) {
  const b = Buffer.alloc(44 + pcm.length * 2);
  b.write("RIFF");
  b.writeUInt32LE(b.length - 8, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(24000, 24);
  b.writeUInt32LE(48000, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(b.length - 44, 40);
  for (let i = 0; i < pcm.length; i++)
    b.writeInt16LE(
      Math.round(Math.max(-1, Math.min(1, pcm[i])) * 32767),
      44 + i * 2,
    );
  return b;
}
async function synth({ line, cop, voice }) {
  let text = String(line).slice(0, 140),
    phones = "";
  for (let chunk of text.split(/([,;:.!?]+)/)) {
    if (!chunk.trim()) continue;
    if (/^[,;:.!?]+$/.test(chunk)) {
      phones += chunk + " ";
      continue;
    }
    phones += (await phonemize(chunk.trim(), "en-us")).join(" ");
  }
  phones = phones
    .replaceAll("ɚ", "əɹ")
    .replaceAll("aɪ", "I")
    .replaceAll("aʊ", "W")
    .replaceAll("eɪ", "A")
    .replaceAll("oʊ", "O")
    .replaceAll("ɔɪ", "Y")
    .replaceAll("tʃ", "ʧ")
    .replaceAll("dʒ", "ʤ")
    .trim();
  const tokens = Array.from(phones, (c) => vocab[c])
    .filter((n) => n != null)
    .slice(0, 480);
  if (!tokens.length) throw Error("Nothing to read");
  const preset = cop
    ? ["am_adam", "am_onyx", "am_fenrir"].includes(voice)
      ? voice
      : "am_adam"
    : ["am_michael", "am_puck", "af_bella", "af_heart"].includes(voice)
      ? voice
      : "af_heart";
  const bin = fs.readFileSync(path.join(dir, preset + ".bin"));
  let style = new Float32Array(
    bin.buffer,
    bin.byteOffset + tokens.length * 1024,
    256,
  );
  if (!model)
    model = ort.InferenceSession.create(
      path.join(dir, "onnx/model_quantized.onnx"),
      { intraOpNumThreads: 4, interOpNumThreads: 1 },
    );
  const result = await (
    await model
  ).run({
    input_ids: new ort.Tensor(
      "int64",
      BigInt64Array.from([0, ...tokens, 0], BigInt),
      [1, tokens.length + 2],
    ),
    style: new ort.Tensor("float32", style, [1, 256]),
    speed: new ort.Tensor(
      "float32",
      [cop ? (preset === "am_fenrir" ? 0.865 : 1) : 1.02],
      [1],
    ),
  });
  return wav(result.waveform.data);
}
let child,
  serial = 0;
const pending = new Map();
function startHelper() {
  const c = fork(__filename, [], {
    serialization: "advanced",
    windowsHide: true,
    execArgv: [],
  });
  const fail = (e) => {
    if (child !== c) return;
    child = null;
    for (const p of pending.values()) p.reject(e);
    pending.clear();
  };
  c.on("message", ({ id, bytes, error }) => {
    const p = pending.get(id);
    pending.delete(id);
    if (error) p?.reject(Error(error));
    else p?.resolve(Buffer.from(bytes));
  });
  c.on("error", fail);
  c.on("exit", () => fail(Error("Voice stopped")));
  return c;
}
if (helper) {
  process.on("disconnect", () => process.exit());
  process.on("message", ({ id, d }) => {
    queue = queue
      .then(() => synth(d))
      .then(
        (bytes) => process.send({ id, bytes }),
        (e) => process.send({ id, error: e.message }),
      );
  });
} else {
  process.on("exit", () => child?.kill());
  module.exports = (d) =>
    new Promise((resolve, reject) => {
      child ||= startHelper();
      const id = ++serial;
      pending.set(id, { resolve, reject });
      child.send({ id, d });
    });
}
