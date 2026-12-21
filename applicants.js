export const voices = ["am_michael", "af_heart", "am_puck", "af_bella"];
// Assign by arrival, never by guessing a viewer's gender from their name.
export function createCast() {
  const cast = new Map();
  let next = 0;
  return (user, choice) => {
    if (voices.includes(choice)) return choice;
    const key = String(user).trim().toLowerCase();
    if (!cast.has(key)) {
      if (cast.size >= 2000) cast.delete(cast.keys().next().value);
      cast.set(key, voices[next++ % voices.length]);
    }
    return cast.get(key);
  };
}
