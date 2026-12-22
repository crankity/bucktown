import { test } from "node:test";
import assert from "node:assert/strict";
import {
  timeline,
  trigger,
  flightSeconds,
  moveCar,
  passPose,
} from "../events.js";
import { local, ideas, safe } from "../rules.js";
import officer from "../officer.cjs";

test("Galaxy plays a launch then a single white wash and the full five minutes on the Moon", () => {
  const t = {};
  trigger(t, "Space", 12, 300);
  assert.ok(timeline(t, 13).launch);
  assert.equal(timeline(t, 13).space, false);
  const landing = 12 + flightSeconds;
  assert.ok(timeline(t, landing - 0.02).wash > 0.9);
  assert.equal(timeline(t, landing).space, true);
  assert.equal(timeline(t, landing).launch, 0);
  assert.equal(timeline(t, landing + 1).wash, 0);
  assert.equal(timeline(t, landing + 299.9).space, true);
  assert.equal(timeline(t, landing + 300).space, false);
});
test("A nuke interrupts launch and reschedules the complete flight", () => {
  const t = {};
  trigger(t, "Space", 0, 300);
  trigger(t, "Nuke", 1, 6);
  assert.equal(timeline(t, 3).launch, 0);
  assert.ok(timeline(t, 3).blast > 1.9);
  assert.equal(timeline(t, 7).blast, 0);
  assert.ok(timeline(t, 7).launch > 0);
  assert.ok(timeline(t, 12).space);
  assert.equal(t.Space - t.land, 300);
});
test("Rose, Donut, Umbrella and Confetti have independent clocks", () => {
  const t = {};
  for (const [effect, field] of [
    ["Boost", "roseAge"],
    ["Donuts", "donutAge"],
    ["Rain", "rainAge"],
    ["Party", "partyAge"],
  ]) {
    trigger(t, effect, 3, 5);
    assert.ok(timeline(t, 4)[field] > 0);
    assert.equal(timeline(t, 8)[field], 0);
  }
  assert.equal(timeline({}, 4).launch, 0);
});
test("Both pet swap verdicts address what changed even with a generic model draft", async () => {
  const law = "dogs are turned into cats cats are turned into dogs";
  for (const ok of [true, false]) {
    const result = local(law, 1, () => (ok ? 0 : 0.99));
    assert.match(result.line, /barking|nine lives/);
    assert.ok(safe(result.job + " " + result.line));
    const { askLocal } = officer.createOfficer(async () => ({
      message: {
        content: JSON.stringify({
          allow: ok,
          line: "Let's sort out who's cleaning up after them first.",
          job: "Animal Warden",
        }),
      },
    }));
    const reply = await askLocal({ law, ideas: ideas(law) });
    assert.equal(reply.line, result.line);
    assert.equal(reply.job, result.job);
  }
  assert.match(ideas("dogs can read books").allow, /library cards/);
  assert.equal(ideas("dogs can sing opera"), undefined);
  assert.match(
    local("bikes become boats", 1, () => 0.9).line,
    /bikes into boats/,
  );
});
test("Rose swaps cars through a passing lane and keeps the gate clear", () => {
  const order = [0, 1, 2, 3, 4, 5, 6];
  moveCar(order, 3, 2);
  assert.deepEqual(order, [0, 1, 3, 2, 4, 5, 6]);
  const pose = (i, progress) => passPose(i, { from: 3, to: 2, progress });
  assert.equal(pose(2, 0).slot, 3);
  assert.equal(pose(3, 0).slot, 2);
  assert.ok(pose(2, 0.5).x < -3);
  assert.equal(pose(3, 0.5).x, 0);
  for (const i of order) assert.equal(pose(i, 1).slot, i);
});
test("new gifts expire independently", () => {
  const timers = {};
  for (const [effect, age] of [
    ["Hearts", "heartsAge"],
    ["Cash", "cashAge"],
    ["Finale", "finaleAge"],
  ]) {
    trigger(timers, effect, 4, 12);
    assert.ok(timeline(timers, 6)[age] > 0);
    assert.equal(timeline(timers, 16)[age], 0);
  }
});
