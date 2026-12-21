import test from "node:test";
import assert from "node:assert/strict";
import { climate, parse, defaults, boost, safe, local } from "../rules.js";

test("plain rules and gifts remain linked to the viewer", () => {
  const rows = parse(
    "Sam: it snows everyday\nPia sent Rose x3\nMilo: In this town everyone can fly",
    defaults,
  );
  assert.deepEqual(
    rows.map((r) => [r.user, r.law || r.gift]),
    [
      ["Sam", "it snows everyday"],
      ["Pia", "Rose"],
      ["Milo", "everyone can fly"],
    ],
  );
  assert.equal(rows[1].qty, 3);
  assert.equal(rows[2].row, 2);
});
test("weather and daylight can change together", () => {
  assert.deepEqual(climate("it rains at midnight"), {
    weather: "rain",
    light: "night",
  });
  assert.equal(climate("it snows everyday").weather, "snow");
  assert.equal(climate("the sun never sets").light, "day");
  assert.equal(climate("it never rains").weather, "clear");
});
test("one rose moves one place or banks the boost", () => {
  const queue = ["Sam", "Pia", "Milo"].map((user) => ({ user }));
  const credits = new Map();
  boost(queue, credits, "milo");
  assert.deepEqual(
    queue.map((a) => a.user),
    ["Sam", "Milo", "Pia"],
  );
  boost(queue, credits, "Remy");
  assert.equal(credits.get("remy"), 1);
});
test("moderation checks custom phrases and links", () => {
  assert.equal(safe("everyone likes Pizza", "pizza"), false);
  assert.equal(safe("https://example.com"), false);
  assert.equal(safe("everybody can fly"), true);
});
test("each verdict is independent of slot and topic", () => {
  for (const law of ["it snows everyday", "can I open a shop?"]) {
    const sequence = [0.21, 0.34, 0.42, 0.87, 0.86, 0.28];
    assert.deepEqual(
      sequence.map((n, i) => local(law, i, () => n).ok),
      [true, true, true, false, false, true],
    );
  }
});
