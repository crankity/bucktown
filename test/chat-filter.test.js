import test from "node:test";
import assert from "node:assert/strict";
import {
  englishText,
  rejection,
  freshReply,
  replyKey,
} from "../chat-filter.js";
import { normalize } from "../live.cjs";
import { createOfficer } from "../officer.cjs";
import { ideas } from "../rules.js";
test("reject unsupported chat before trimming, including disguised or mixed text", () => {
  for (const text of [
    "你好",
    "привет",
    "مرحبا",
    "Bonjour tout le monde",
    "hola amigos",
    "ich liebe dich",
    "let me in hola",
    "me gusta pizza",
    "café",
    "ｈｅｌｌｏ",
    "hello\u200b",
    "hello\n",
    "💗",
    "12345",
    "h3llo",
    "!!!",
    "hello @everyone",
    "join me 🚀",
    "i want !!!",
    "a ".repeat(48) + "🚀",
  ]) {
    assert.ok(rejection("Game.1", text), text);
  }
  assert.ok(rejection("Ａlex", "hello"));
  assert.ok(rejection("Mia", "let me in", "let me"));
  assert.equal(
    normalize("chat", {
      user: { uniqueId: "hi" },
      content: "a ".repeat(48) + "🎉",
    }),
    undefined,
  );
});
test("normal English comments, short chat and game vocabulary", () => {
  for (const text of [
    "hi",
    "let me in now",
    "I want to go swimming in the ocean every day and I will. I won't break the rules",
    "I need a job",
    "Can I open a shop?",
    "it snows everyday",
    "I can fix bikes",
    "I don't hate you",
    "What would you build here?",
  ])
    assert.equal(rejection("Mia.12", text), "", text);
});
test("no repeated replies with changed punctuation, breaks or unsupported text", () => {
  const response = { line: "The bakery is hiring.", job: "Visitor", ok: true };
  const used = new Set();
  assert.ok(freshReply(response, used));
  used.add(replyKey(response.line));
  for (const line of [
    "THE BAKERY is hiring!",
    "I'll review that on my break.",
    "Hola amigos!",
    "hello🪽",
  ])
    assert.equal(freshReply({ ...response, line }, used), undefined);
});
test("fresh mode retries rejected drafts and never reads canned choices", async () => {
  const law = "I want to swim in the ocean every day";
  let count = 0;
  const api = createOfficer(async () => {
    count++;
    return {
      message: {
        content: JSON.stringify({
          line: "I'll review that on my break.",
          englishOnly: true,
          situation: "swimming",
          allow: true,
          job: "Visitor",
        }),
      },
    };
  });
  await assert.rejects(
    api.askLocal({ law, ideas: ideas(law), fresh: true }),
    /Off-topic/,
  );
  assert.equal(count, 2);
});
