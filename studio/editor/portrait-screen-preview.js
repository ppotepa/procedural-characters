import { createScreen } from "../display/retro-screen.js";
import { createOptics } from "../display/retro-optics.js";
import { portraitTileRegions } from "../render/portrait-tile.js";

export function portraitScreenPreview(get, settings) {
  const screens=new Map(["fxVector","fxMesh"].map(id=>[id,createScreen()]));
  const optics=new Map([...screens.keys()].map(id=>[id,createOptics()]));
  let screenTime=0;
  const screenPending=new Set();
  for(const id of screens.keys()) {
    const el=document.createElement("div");
    el.id=id;el.className="fx-preview";el.setAttribute("aria-hidden","true");
    get("stage").append(el);
  }
  function publish(id,{canvas,pending}) {
    const host=get(id);
    if(host.firstChild!==canvas)host.replaceChildren(canvas);
    optics.get(id).draw(host,canvas,settings(),screens.get(id).sourcePixels(canvas));
    if(pending)screenPending.add(id);
    else screenPending.delete(id);
  }
  function advanceScreen(delta) {
    if(!delta)return;
    screenTime+=delta;
    for(const id of screenPending)publish(id,screens.get(id).draw(screenTime));
  }
  function reset() {
    screenPending.clear();
    for (const screen of screens.values()) screen.reset();
  }
  return {
    advance:advanceScreen,
    reset,
    submit(id,tile) {
      publish(id,screens.get(id).submit(tile,screenTime,settings(),portraitTileRegions(tile)));
    },
    dispose() {
      reset();
      for (const layers of optics.values()) layers.dispose();
    },
  };
}
