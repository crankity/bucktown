const fs = require("node:fs");
const { createHash } = require("node:crypto");
const assert = require("node:assert/strict");
const yaml = require("js-yaml");
const { version } = require("./package.json");
assert.match(version, /^\d+\.\d+\.\d+$/);
const dir = "build/portable/";
const installer = "Gatehouse-Setup-" + version + ".exe";
const meta = yaml.load(fs.readFileSync(dir + "latest.yml", "utf8"));
assert.equal(meta.version, version);
assert.equal(meta.path, installer);
const bytes = fs.readFileSync(dir + installer);
const hash = createHash("sha512").update(bytes).digest("base64");
assert.equal(meta.sha512, hash);
assert.equal(meta.files.length, 1);
assert.equal(meta.files[0].url, installer);
assert.equal(meta.files[0].size, bytes.length);
assert.equal(meta.files[0].sha512, hash);
for (const file of ["Gatehouse.exe", installer + ".blockmap"])
  assert.ok(fs.statSync(dir + file).size > 0);
const config = yaml.load(
  fs.readFileSync(dir + "win-unpacked/resources/app-update.yml", "utf8"),
);
assert.equal(config.provider, "github");
assert.equal(config.owner + "/" + config.repo, "crankity/inthistown");
console.log(
  "Verified installer SHA-512, update feed and Windows files for " + version,
);
