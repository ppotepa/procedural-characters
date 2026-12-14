// A route contains the cast plus only the settings understood by this editor.
// Style A/B travels between the gallery and the expression preview.
export function viewRoute(name, slot, side, seed, views) {
  const options = new URLSearchParams({tab:name});
  if (seed) options.set("seed",seed);
  else options.set("cast","base");
  options.set("actor",slot);
  const own = views.get(name)?.options;
  if (name === "portrait" && !own) {
    for (const [k,v] of Object.entries({view:"both",color:1,extras:1,hair:1,yaw:0,pitch:0,body:0,live:1})) options.set(k,v);
  }
  if (own) for (const [k,v] of own) options.set(k,v);
  if (name === "expressions" || name === "styles") {
    const source = views.get("styles")?.options ?? views.get("expressions")?.options;
    for (const key of ["style","ref","hat","idle"]) {
      if (source?.has(key)) options.set(key,source.get(key));
      else options.delete(key);
    }
    options.delete("side");
    if (name === "expressions" && side === "A" && options.has("ref")) options.set("side","A");
  }
  if (name === "conversation" && !own && views.has("portrait")) {
    const view = views.get("portrait").options.get("view");
    if (!view || view === "webgl") options.set("renderer","webgl");
  }
  return options;
}
