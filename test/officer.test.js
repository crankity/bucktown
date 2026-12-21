import { test } from "node:test";
import assert from "node:assert/strict";
import officer from "../officer.cjs";
import { ideas, local, safe } from "../rules.js";

function setup(...responses) {
  const calls = [];
  const game = officer.createOfficer(async (body) => {
    calls.push(structuredClone(body));
    const result = responses.shift();
    if (result instanceof Error) throw result;
    return { message: { content: JSON.stringify(result) } };
  });
  return { ...game, calls };
}
const dog = {
  allow: true,
  job: "Campaign Manager",
  line: "Leave the dog a little room in the mayor's chair.",
};
test("Officer makes a reasoned decision and never brings a previous driver's words along", async () => {
  const { askLocal, calls } = setup(
    dog,
    { pick: 1 },
    {
      allow: false,
      job: "Bus Driver",
      line: "The bus won't fit down that narrow lane.",
    },
    { pick: 1 },
  );
  assert.equal(
    (await askLocal({ law: "My dog Biscuit wants to be mayor" })).ok,
    true,
  );
  assert.equal(
    (await askLocal({ law: "Can the bus go down our lane?" })).ok,
    false,
  );
  assert.doesNotMatch(JSON.stringify(calls[2]), /Biscuit|mayor's chair/);
});
test("A contradictory reply is retried and verdict is kept out of spoken line", async () => {
  const { askLocal } = setup({ ...dog, line: "Denied! Go away." }, dog, {
    pick: 1,
  });
  assert.equal((await askLocal({ law: "Dog mayor?" })).line, dog.line);
});
test("Review can choose a more natural matching line", async () => {
  const law = "it snows everyday";
  const { askLocal } = setup(
    { ...dog, line: "Snow days sound fine to me." },
    { pick: 2 },
  );
  assert.equal(
    (await askLocal({ law, ideas: ideas(law) })).line,
    ideas(law).allow,
  );
});
test("A repeated, unrelated line cannot be read to the next viewer", async () => {
  const { askLocal } = setup(dog, { pick: 1 }, dog, { pick: 1 }, dog, {
    pick: 1,
  });
  await askLocal({ law: "dog mayor" });
  await assert.rejects(askLocal({ law: "Do buses run late?" }), /Off-topic/);
});
test("Gift effects are set by the game", async () => {
  const { askLocal } = setup({
    line: "Grab your helmets, we're on the moon!",
    effect: "Nuke",
  });
  assert.equal(
    (await askLocal({ kind: "gift", effect: "Space" })).effect,
    "Space",
  );
  await assert.rejects(askLocal({ kind: "gift", effect: "custom command" }));
});
test("Scripted answers match the whole word and pass moderation", () => {
  assert.equal(local("train to school", 1).job, "Station Manager");
  assert.equal(local("it rains everyday", 1).job, "Storm Watcher");
  assert.equal(ideas("I want to create a painting"), undefined);
  for (const law of [
    "it snows everyday",
    "rent in cookies",
    "my dog is mayor",
    "train to school",
    "grandma grows tomatoes",
    "flying cars",
    "no homework",
    "pizza",
    "ice cream",
    "fireflies",
    "bakery",
    "waterslide",
  ]) {
    for (const n of [0.2, 0.9]) {
      const { job, line } = local(law, 0, () => n);
      assert.ok(safe(job + " " + line), line);
    }
  }
});
