// Public, read-only LIVE connection. Do not forward account credentials.
function photos(user) {
  const urls = new Set();
  for (const field of [
    "profilePictureLarge",
    "avatarLarge",
    "profilePictureMedium",
    "avatarMedium",
    "profilePicture",
    "avatarThumb",
    "avatarJpg",
    "profilePictureUrl",
  ]) {
    const p = user[field];
    const values =
      typeof p === "string"
        ? [p]
        : p?.urlList || p?.urls || p?.mUrls || p?.url || [];
    for (const src of Array.isArray(values) ? values : [values]) {
      try {
        const u = new URL(src);
        if (
          u.protocol === "https:" &&
          !u.username &&
          !u.password &&
          !u.port &&
          /(^|\.)(tiktokcdn(?:-us|-eu)?\.com|tiktokv\.com|tiktok\.com|byteoversea\.com|ibytedtos\.com|muscdn\.com)$/i.test(
            u.hostname,
          )
        )
          urls.add(u.href);
      } catch {}
    }
  }
  return [...urls].slice(0, 8);
}
function normalize(type, d) {
  const u = d.user || {};
  const user = String(u.uniqueId || u.displayId || u.nickname || "").replace(
    /^@/,
    "",
  );
  if (user.length > 24) return;
  if (!user) return;
  const id = d.common?.msgId || d.event?.msgId || d.msgId;
  const base = { user };
  if (type === "gift") {
    const details = d.giftDetails || d.gift || d.extendedGiftInfo || {};
    const streak = Number(details.giftType ?? details.type ?? d.giftType) === 1;
    if (streak && Number(d.repeatEnd) !== 1) return;
    const group = streak && Number(d.groupId) ? d.groupId : "";
    const giftId = Number(d.giftId || details.id);
    const gift = String(
      details.giftName || details.name || d.extendedGiftInfo?.name || "",
    );
    if (!giftId && !gift) return;
    return {
      ...base,
      giftId,
      gift,
      qty: Math.min(99, Math.max(1, Number(d.repeatCount) || 1)),
      id: group ? "combo:" + user + ":" + giftId + ":" + group : id,
    };
  }
  const law = String(d.content || d.comment || "");
  if (law.length > 96) return;
  if (!law) return;
  return { ...base, id, law, photos: photos(u) };
}
async function open(handle) {
  const { TikTokLiveConnection } = await import("tiktok-live-connector");
  return new TikTokLiveConnection(handle, {
    processInitialData: false,
    enableExtendedGiftInfo: false,
    authenticateWs: false,
  });
}
function createLive(factory = open) {
  let current = null;
  const seen = new Map();
  function close(s) {
    clearTimeout(s.timer);
    if (s.client)
      Promise.resolve()
        .then(() => s.client.disconnect())
        .catch(() => {});
  }
  function stop() {
    const s = current;
    current = null;
    if (s) close(s);
  }
  function start(value) {
    const handle = String(value || "")
      .trim()
      .replace(/^@/, "")
      .toLowerCase();
    if (!/^[\w.]{1,24}$/.test(handle))
      throw Error("Enter the TikTok @username, without a link.");
    stop();
    const s = (current = {
      handle,
      events: [],
      phase: "connecting",
      message: "Connecting to @" + handle + "…",
    });
    const active = () => current === s && s.phase !== "ended";
    function end(message) {
      if (!active()) return;
      s.phase = "ended";
      s.message = message;
      close(s);
    }
    function receive(type, data) {
      if (!active()) return;
      const e = normalize(type, data);
      if (!e) return;
      const withId = e.id && String(e.id) !== "0";
      const key = JSON.stringify([
        handle,
        type,
        withId ? String(e.id) : [e.user, e.law, e.giftId, e.qty],
      ]);
      const now = Date.now();
      if (seen.has(key) && (withId || now - seen.get(key) < 4500)) return;
      seen.set(key, now);
      if (seen.size > 8000) seen.delete(seen.keys().next().value);
      delete e.id;
      s.events.push(e);
      if (s.events.length > 300) s.events.shift();
    }
    s.timer = setTimeout(
      () => end("Connection timed out. Verify the public LIVE and reconnect."),
      30000,
    );
    (async () => {
      try {
        const client = (s.client = await factory(handle));
        if (!active()) return close(s);
        client.on("error", () => {
          if (active() && s.phase === "connected")
            end("LIVE connection interrupted. Reconnect to continue.");
        });
        client.on("disconnected", () =>
          end("LIVE disconnected. Check the stream and reconnect."),
        );
        client.on("streamEnd", () => end("This LIVE ended."));
        client.on("chat", (d) => receive("chat", d));
        client.on("gift", (d) => receive("gift", d));
        await client.connect();
        if (!active()) return close(s);
        clearTimeout(s.timer);
        s.phase = "connected";
        s.message = "Connected to @" + handle;
      } catch (err) {
        end(
          /offline|not live|not currently live/i.test(err.message)
            ? "@" + handle + " is offline. Start a public LIVE first."
            : /429|rate limit|quota/i.test(err.message)
              ? "Connection limit reached. Try again later."
              : "Could not connect. Check the handle, public LIVE and network.",
        );
      }
    })();
  }
  return {
    start,
    stop,
    get active() {
      return !!current;
    },
    poll() {
      if (!current)
        return {
          phase: "ended",
          message: "Connection closed. Reconnect to continue.",
          events: [],
        };
      return {
        phase: current.phase,
        message: current.message,
        events:
          current.phase === "connected" ? current.events.splice(0, 60) : [],
      };
    },
  };
}
module.exports = { createLive, normalize };
