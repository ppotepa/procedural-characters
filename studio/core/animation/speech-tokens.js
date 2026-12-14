const vowels = {
  a: "OPEN", ą: "OPEN", e: "WIDE", ę: "WIDE", i: "NARROW", y: "NARROW",
  o: "ROUND", ó: "PUCKER", u: "PUCKER",
};

const plDigraphs = new Map([
  ["dź", "NARROW"], ["dż", "HUSH"], ["ch", "NARROW"], ["cz", "HUSH"],
  ["rz", "HUSH"], ["sz", "HUSH"], ["dz", "NARROW"], ["ż", "HUSH"],
  ["ź", "NARROW"], ["ś", "NARROW"], ["ć", "NARROW"],
]);
const enDigraphs = new Map([["sh", "HUSH"], ["ch", "HUSH"], ["th", "TEETH"], ["ph", "BITE"]]);
const closure = new Set(["m", "b", "p"]);

export function normalizedLanguage(language) {
  const code = String(language ?? "PL").trim().toUpperCase();
  return code.startsWith("EN") ? "EN" : "PL";
}

export function tokenize(text, language) {
  const input = Array.from(String(text ?? "").trim().toLowerCase());
  const tokens = [];
  const digraphs = language === "PL" ? plDigraphs : enDigraphs;
  for (let i = 0; i < input.length;) {
    if (/\s/u.test(input[i])) {
      while (i < input.length && /\s/u.test(input[i])) i++;
      tokens.push({ text: " ", kind: "space" });
      continue;
    }
    if (/[.!?…,:;—–-]/u.test(input[i])) {
      const start = i;
      while (i < input.length && /[.!?…,:;—–-]/u.test(input[i])) i++;
      const raw = input.slice(start, i).join("");
      const sentence = /[.!?…]/u.test(raw);
      tokens.push({ text: raw, kind: sentence ? "sentence" : "pause" });
      continue;
    }
    const pair = input.slice(i, i + 2).join("");
    if (pair.length === 2 && digraphs.has(pair)) {
      tokens.push({ text: pair, label: digraphs.get(pair), kind: "sound" });
      i += 2;
      continue;
    }
    const letter = input[i++];
    if (closure.has(letter)) tokens.push({ text: letter, label: "CLOSED", kind: "sound" });
    else if (language === "PL" && letter === "w") tokens.push({ text: letter, label: "BITE", kind: "sound" });
    else if (language === "EN" && letter === "w") tokens.push({ text: letter, label: "ROUND", kind: "sound" });
    else if (/[fv]/u.test(letter)) tokens.push({ text: letter, label: "BITE", kind: "sound" });
    else if (vowels[letter]) tokens.push({ text: letter, label: vowels[letter], kind: "sound" });
    else if (/[szc]/u.test(letter)) tokens.push({ text: letter, label: "TEETH", kind: "sound" });
    else if (letter === "l") tokens.push({ text: letter, label: "TONGUE", kind: "sound" });
    else if (/[td]/u.test(letter)) tokens.push({ text: letter, label: "TONGUE", kind: "sound" });
    else if (letter === "n") tokens.push({ text: letter, label: "TONGUE", kind: "sound" });
    else tokens.push({ text: letter, label: "REST", kind: "sound" });
  }
  return tokens;
}
