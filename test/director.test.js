import test from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { drivers, driverVoice } from "../applicants.js";
import { defaults, parse } from "../rules.js";
import catalog from "../gifts.json" with { type: "json" };
import api from "../updates.cjs";
import { readFileSync } from "node:fs";
import yaml from "js-yaml";

test("voice and car rotation stay aligned through prewarming, wrap and overrides", () => {
  assert.equal(drivers.length, 7);
  for (let i = 0; i < 21; i++) {
    const female = [0, 4, 6].includes(i % 7);
    assert.equal(driverVoice(i).startsWith("af_"), female);
    assert.equal(
      driverVoice(i, "af_bella", "am_puck"),
      female ? "af_bella" : "am_puck",
    );
    assert.equal(driverVoice(i, "am_puck", "af_bella"), driverVoice(i));
  }
});

test("TikTok catalog covers all presets and both spellings still work", () => {
  assert.equal(new Set(catalog.map((x) => x.id)).size, 22);
  for (const { name, url, sha256 } of catalog) {
    assert.match(url, /^https:\/\/p16-webcast\.tiktokcdn\.com\//);
    assert.match(sha256, /^[a-f0-9]{64}$/);
    assert.equal(
      parse("Pia sent " + name, [[name, "Party", 12]])[0]?.gift,
      name,
    );
  }
  for (const [name] of defaults)
    assert.ok(
      catalog.some(
        (g) => g.name === name || (name === "Donut" && g.name === "Doughnut"),
      ),
    );
  assert.equal(parse("Pia sent Doughnut x2", defaults)[0].gift, "Donut");
  assert.equal(
    parse("Pia sent Donut", [["Doughnut", "Donuts", 8]])[0].gift,
    "Doughnut",
  );
});

function fixture(latest, available = true) {
  const calls = [];
  const u = Object.assign(new EventEmitter(), {
    async checkForUpdates() {
      calls.push("check");
      return { isUpdateAvailable: available, updateInfo: { version: "1.1.0" } };
    },
    async downloadUpdate() {
      calls.push("download");
      this.emit("download-progress", { percent: 50 });
    },
    quitAndInstall(...args) {
      calls.push(["install", ...args]);
    },
  });
  const states = [];
  const run = api.createUpdates(
    u,
    "1.0.0",
    true,
    (s) => states.push(s),
    async () => latest,
  );
  return { run, calls, u, states };
}
test("check, download and installation require distinct user actions", async () => {
  const { run, calls, u, states } = fixture("1.1.0");
  assert.equal(u.autoDownload, false);
  assert.equal(u.autoInstallOnAppQuit, false);
  assert.equal(u.allowDowngrade, false);
  assert.equal(u.allowPrerelease, false);
  await run("install");
  await run("download");
  assert.deepEqual(calls, []);
  assert.equal((await run("check")).action, "download");
  assert.deepEqual(calls, ["check"]);
  await Promise.all([run("download"), run("download")]);
  assert.deepEqual(calls, ["check", "download"]);
  assert.ok(states.some((s) => s.message === "Downloading 50%"));
  assert.equal((await run("status")).action, "install");
  await run("install");
  assert.deepEqual(calls.at(-1), ["install", false, true]);
});
test("empty and current feeds keep the game running", async () => {
  const empty = fixture(null);
  assert.match((await empty.run("check")).message, /No releases/);
  assert.deepEqual(empty.calls, []);
  const current = fixture("1.1.0", false);
  assert.equal((await current.run("check")).action, "check");
  await current.run("install");
  assert.deepEqual(current.calls, ["check"]);
});
test("failed download prevents installation", async (t) => {
  const { u, run, calls } = fixture("1.1.0");
  t.mock.method(console, "warn", () => {});
  u.downloadUpdate = async () => {
    throw Error("integrity failure");
  };
  await run("check");
  assert.equal((await run("download")).action, "check");
  await run("install");
  assert.deepEqual(calls, ["check"]);
});
test("publishing is manual and requires the owner's exact confirmation", () => {
  const flow = yaml.load(
    readFileSync(
      new URL("../.github/workflows/release.yml", import.meta.url),
      "utf8",
    ),
  );
  assert.deepEqual(Object.keys(flow.on), ["workflow_dispatch"]);
  assert.equal(flow.on.workflow_dispatch.inputs.confirmation.required, true);
  assert.match(flow.jobs.release.if, /github.actor == 'crankity'/);
  assert.match(flow.jobs.release.steps[0].run, /-cne 'push release'/);
});
