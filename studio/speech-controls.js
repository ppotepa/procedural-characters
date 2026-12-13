const labels = {
  AUTO:"Automatycznie", REST:"Spoczynek", CLOSED:"M · B · P", BITE:"F · W / V",
  OPEN:"A", WIDE:"E", NARROW:"I · Y", ROUND:"O", PUCKER:"U · Ó",
  HUSH:"SZ · CZ · Ż", TEETH:"S · Z · C", TONGUE:"L · T · D · N", BREATH:"Oddech",
};

export function mouthOptions(select) {
  for (const [value,name] of Object.entries(labels)) select.add(new Option(name,value));
}

export function cueAt(timeline, time) {
  return timeline.cues.findIndex(cue => time < cue.start + cue.ms);
}

export function cueName(label) {
  return labels[label] ?? label;
}
