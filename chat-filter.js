import words from "./node_modules/an-array-of-english-words/index.json" with { type: "json" };
import { check } from "./automod.js";

// Fail closed. Check the original text before trimming, truncating or folding it.
const english = new Set(words);
for (const word of "bucktown bellwick frostpine pip tiktok wifi skateboard skateboarding everyone everyones everyday grandma grandpa okay ok hi hey yo hello pls plz thx thanks lol im dont wont didnt cant doesnt isnt arent ive ill youre hes shes lets wanna gonna gotta yall idk btw pizza donut donuts tacos".split(
  " ",
))
  english.add(word);
const ambiguous = new Set(
  "bonjour salut merci oui bonsoir adios amigo amigos bien buenos casa soy una uno dos tres hola gracias quiero por favorcito que como estas tu mi yo la el los las con para muy bitte hallo danke guten ciao grazie buongiorno sim nao ola bonjour monde mon est je suis vous le des une veux dans und ich ja das der die du hallo".split(
    " ",
  ),
);
const contraction =
  /^(?:(?:i|you|he|she|it|we|they|there|here|that|what|who|where|when|why|how|let|everyone|somebody|anyone|town|today)'(?:m|re|s|ll|ve|d)|(?:is|are|was|were|do|does|did|has|have|had|can|could|would|should|will|wo|ca|must|need)n?'t)$/;
export function englishText(raw) {
  if (typeof raw !== "string" || !raw || /[^A-Za-z0-9 .,!?'-]/.test(raw))
    return false;
  if (/[.,!?'-]{3}|[a-z]\d|\d[a-z]|(.)\1{3}/i.test(raw)) return false;
  const tokens = raw.toLowerCase().match(/[a-z']+|\d+/g) || [];
  let count = 0;
  for (const word of tokens) {
    if (/^\d{1,3}$/.test(word)) continue;
    if (
      ambiguous.has(word) ||
      !(
        /^[ai]$/.test(word) ||
        contraction.test(word) ||
        (word.length > 1 && english.has(word)) ||
        (word.endsWith("'s") && english.has(word.slice(0, -2)))
      )
    )
      return false;
    count++;
  }
  return count > 0;
}
export function validHandle(name) {
  return (
    typeof name === "string" && /^[A-Za-z0-9_][A-Za-z0-9_.]{0,23}$/.test(name)
  );
}
export function rejection(user, law, blocked = "") {
  if (!validHandle(user)) return "username";
  if (!law || law.length > 96 || !englishText(law))
    return "English plain text only";
  return check(user + " " + law, blocked) || check(law, blocked);
}
export function replyKey(text) {
  return text.toLowerCase().replace(/[^a-z0-9]/g, "");
}
export function freshReply(reply, used, blocked = "") {
  const text = reply.line.replace(/[’‘]/g, "'").trim();
  const job = reply.job.replace(/[’‘]/g, "'").trim();
  if (
    !englishText(text) ||
    !/^[a-zA-Z '-]{1,32}$/.test(job) ||
    check(job + " " + text, blocked) ||
    /\b(?:on my break|during my break|give me a reason|tell me more|you had me at|first for this gate|come on through|information desk|approved|denied)\b/i.test(
      text,
    )
  )
    return;
  const key = replyKey(text);
  if (!key || used.has(key)) return;
  return { ...reply, line: text, job };
}
