// This is the same order used to build and rotate the seven rendered cars.
export const drivers = [
  { style: 0, voice: "af_heart" }, // bun and bow
  { style: 1, voice: "am_michael" }, // knit cap
  { style: 2, voice: "am_puck" }, // curls
  { style: 3, voice: "am_michael" }, // quiff
  { style: 4, voice: "af_bella" }, // twin puffs
  { style: 5, voice: "am_puck" }, // baseball cap
  { style: 6, voice: "af_heart" }, // bob
];
export function driverVoice(serial, female = "auto", male = "auto") {
  const voice = drivers[serial % drivers.length].voice;
  const femaleDriver = voice.startsWith("af_");
  const choice = femaleDriver ? female : male;
  return drivers.some((d) => d.voice === choice) &&
    choice.startsWith(voice.slice(0, 3))
    ? choice
    : voice;
}
export function windowsVoice(list, speaker) {
  const names = speaker?.startsWith("af_")
    ? /\b(zira|hazel|susan|jenny|aria|eva|samantha|karen|victoria)\b/i
    : /\b(david|mark|george|guy|ryan|james|daniel|alex)\b/i;
  return list.find((v) => names.test(v.name)) || list[0];
}
