import { test } from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { setImmediate as flush } from "node:timers/promises";
import {
  WebcastChatMessage,
  User,
  CommonMessageData,
  ImageModel,
} from "tiktok-live-proto/v3";
import live from "../live.cjs";
const pic = "https://p16-sign-va.tiktokcdn.com/photo";
const blank = (type) => type.decode(new Uint8Array());
const event = WebcastChatMessage.decode(
  WebcastChatMessage.encode({
    ...blank(WebcastChatMessage),
    common: { ...blank(CommonMessageData), msgId: "990000000000000000" },
    user: {
      ...blank(User),
      displayId: "gamer.5",
      nickname: "🪽",
      avatarLarge: {
        ...blank(ImageModel),
        urlList: [pic, "https://not-tiktokcdn.com/bad"],
      },
      avatarThumb: { ...blank(ImageModel), urlList: [pic + "-small"] },
    },
    content: "let me in now",
  }).finish(),
);
function fake() {
  return Object.assign(new EventEmitter(), {
    async connect() {},
    async disconnect() {},
  });
}
test("real protobuf field names and full-size photos, no duplicate polls or replay", async () => {
  const clients = [];
  const stream = live.createLive(async () => {
    const c = fake();
    clients.push(c);
    return c;
  });
  stream.start("@streamer");
  await flush();
  const [c] = clients;
  c.emit("chat", event);
  c.emit("chat", event);
  assert.deepEqual(stream.poll().events, [
    { user: "gamer.5", law: "let me in now", photos: [pic, pic + "-small"] },
  ]);
  assert.deepEqual(stream.poll().events, []);
  stream.start("streamer");
  await flush();
  c.emit("chat", { ...event, common: { msgId: "new" } });
  clients[1].emit("chat", event);
  assert.deepEqual(stream.poll().events, []);
  stream.stop();
});
test("gift streaks count only once even when the final packet repeats", async () => {
  const c = fake(),
    s = live.createLive(() => c);
  s.start("test");
  await flush();
  const g = {
    gift: { type: 1, name: "Rose" },
    groupId: "18",
    user: event.user,
    giftId: "5655",
    repeatCount: 4,
  };
  c.emit("gift", g);
  assert.equal(s.poll().events.length, 0);
  for (const msgId of ["3", "4"])
    c.emit("gift", { ...g, common: { msgId }, repeatEnd: 1 });
  const events = s.poll().events;
  assert.equal(events.length, 1);
  assert.equal(events[0].qty, 4);
  c.emit("streamEnd");
  assert.equal(s.poll().phase, "ended");
});
test("no requests for invalid handles, no stale connection after failure", async () => {
  const s = live.createLive(async () => {
    throw Error("offline");
  });
  assert.throws(() => s.start("https://invalid"));
  s.start("@offline");
  await flush();
  assert.equal(s.poll().phase, "ended");
});
