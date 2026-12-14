import { sheetPlan } from "../core/pixel/sheet-plan.js";

export function setupConversationSheet(get, cadence, current) {
  let revision = 0;
  const files = get("files"), count = get("count");
  const calculated = new Option();
  let manual = count.value, baking = false;
  function sheetOptions() {
    return {duration:current().duration,frames:Number(manual),size:Number(get("pixels").value),fps:cadence.fps};
  }
  function updateCount() {
    const {fps} = cadence;
    count.disabled = Boolean(fps);
    get("bake").disabled = baking;
    if (!fps) {
      calculated.remove();
      count.value = manual;
      return;
    }
    let frames;
    try {
      frames = sheetPlan(sheetOptions()).frames.length;
    } catch (error) {
      frames = Math.ceil(current().duration*fps/1000);
      files.textContent = error.message;
      get("bake").disabled = true;
    }
    calculated.text = calculated.value = String(frames);
    count.add(calculated);
    calculated.selected = true;
  }
  function clearExport() {
    revision++;
    for (const link of files.querySelectorAll("a")) URL.revokeObjectURL(link.href);
    files.replaceChildren();
    updateCount();
  }
  for (const id of ["side","pixels"]) get(id).onchange = clearExport;
  count.onchange = () => { manual = count.value; clearExport(); };
  get("bake").onclick = async () => {
    clearExport();
    const request = revision;
    const { players, actor } = current();
    const side = Number(get("side").value);
    const options = sheetOptions(), {size} = options;
    baking = get("bake").disabled = true;
    files.textContent = "Rysuję klatki…";
    try {
      const {png,meta} = await players[side].bake(options);
      if (request !== revision) return;
      files.replaceChildren();
      const name = "npc-" + (actor.index+1) + "-" + (side ? "obcy" : "bliski") + "-" + actor.renderer + "-" + size;
      for (const [type,blob] of [["png",png],["json",new Blob([JSON.stringify(meta,null,2)],{type:"application/json"})]]) {
        const link = document.createElement("a");
        link.download = name + "." + type;
        link.href = URL.createObjectURL(blob);
        link.textContent = type === "png" ? "Pobierz PNG" : "Opis klatek JSON";
        files.append(link);
      }
    } catch (error) {
      if (request === revision) files.textContent = "Nie udało się zapisać arkusza. Spróbuj mniejszego rozmiaru.";
      console.error(error);
    } finally { baking = false; updateCount(); }
  };
  return clearExport;
}
