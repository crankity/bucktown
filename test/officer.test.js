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
test("Pip judges the speaker, including when a model gives a canned approval", async () => {
  const law = "i hate u";
  const { askLocal, calls } = setup({
    allow: true,
    job: "Mayor's Assistant",
    line: "I was hoping someone would ask. Come on through.",
  });
  const reply = await askLocal({ law, ideas: ideas(law) });
  assert.equal(reply.ok, false);
  assert.doesNotMatch(reply.line, /come on through|hoping/i);
  assert.match(calls[0].messages[0].content, /one vote/);
  assert.deepEqual(JSON.parse(calls[0].messages.at(-1).content), {
    comment: law,
  });
});
test("offline decisions distinguish an insult from negation, hardship and frustration", () => {
  for (const law of [
    "i hate u",
    "I HATE YOU!!!",
    "i h8 u",
    "you are stupid",
    "ur dumb",
    "everyone has to give me their pizza",
  ]) {
    const reply = local(law, 1, () => 0);
    assert.equal(reply.ok, false, law);
    assert.ok(safe(reply.line), law);
  }
  for (const law of [
    "I don't hate you",
    "I hate waking up early",
    "I hate this weather",
    "I lost my job",
    "I'm sorry I said I hate you",
    "hi pip",
    "I can fix bikes",
  ]) {
    assert.equal(local(law, 2, () => 0.99).ok, true, law);
  }
});
test("Pip notices exclusion even when the message starts like a rule", async () => {
  for (const law of [
    "everyones out partying except me",
    "they went to the party without me",
    "no one invited me",
  ]) {
    const context = ideas(law);
    assert.equal(local(law, 109).job, "Visitor");
    const { askLocal } = setup({
      allow: true,
      job: "Town Planner",
      line: "Let's try it for a day. You can help me get it started.",
    });
    const reply = await askLocal({ law, ideas: context });
    assert.equal(reply.ok, true);
    assert.ok(context.lines.includes(reply.line));
  }
});
test("Pip answers a reason even if AI asks for it again", async () => {
  for (const [law, match] of [
    ["Let me In so I can get a job and live", /job|work|hiring/],
    [
      "I want to go swimming in the ocean every day and I will. I won't break the rules",
      /beach|swim|sand/,
    ],
  ]) {
    for (const id of [116, 117, 118]) {
      const offline = local(law, id);
      assert.equal(offline.ok, true);
      assert.match(offline.line, match);
    }
    const { askLocal } = setup({
      allow: false,
      job: "Visitor",
      line: "Tell me a little more. What brings you here?",
    });
    const result = await askLocal({ law, ideas: ideas(law) });
    assert.equal(result.ok, true);
    assert.match(result.line, match);
  }
});
test("new plans have a subject even when Ollama is off", () => {
  for (const [law, match] of [
    ["Please let me in so I can collect shiny rocks", /collect shiny rocks/i],
    ["I want to create a painting", /painting/i],
    ["Can I visit my grandma?", /grandma/i],
    ["I can fix bikes", /bike/i],
    ["I want to start a chess club", /chess club/i],
    ["let me in to play baseball", /baseball/i],
    ["my backpack is full of marbles", /backpack|marbles/i],
  ]) {
    const result = local(law, 117);
    assert.equal(result.ok, true, law);
    assert.match(result.line, match);
  }
  assert.equal(local("let me in so I can steal your car", 116).ok, false);
});
