// Shared time base keeps the broadcast window in sync even after dropped frames.
export const flightSeconds = 4.6;
export function trigger(timers, effect, now, duration) {
  timers[effect + "Start"] = now;
  if (effect === "Space") {
    const delay = Math.max(0, (timers.Nuke || 0) - now);
    timers.SpaceStart = now + delay;
    timers.land = timers.SpaceStart + flightSeconds;
    timers.Space = timers.land + duration;
  } else {
    timers[effect] = now + (effect === "Boost" ? 2.6 : duration);
    if (effect === "Nuke") {
      timers.Party = 0;
      if (timers.land > now) {
        const length = timers.Space - timers.land;
        timers.SpaceStart = timers.Nuke;
        timers.land = timers.Nuke + flightSeconds;
        timers.Space = timers.land + length;
      }
    }
  }
}
export function timeline(t, now) {
  const age = (effect) =>
    t[effect] > now && now >= t[effect + "Start"]
      ? now - t[effect + "Start"] + 0.0001
      : 0;
  const launch = now < t.land ? age("Space") : 0;
  const blast = age("Nuke")
    ? Math.min(6, (age("Nuke") * 6) / (t.Nuke - t.NukeStart))
    : 0;
  const space = now >= t.land && now < t.Space;
  const wash = launch
    ? Math.max(0, 1 - (flightSeconds - launch) / 0.38)
    : space
      ? Math.max(0, 1 - (now - t.land) / 0.54)
      : 0;
  return {
    launch,
    blast,
    space,
    wash,
    roseAge: age("Boost"),
    donutAge: age("Donuts"),
    partyAge: age("Party"),
    rainAge: age("Rain"),
  };
}
