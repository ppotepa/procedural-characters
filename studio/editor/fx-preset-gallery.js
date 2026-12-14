import { surface } from "../postfx.js";
import { fxProfiles } from "../core/pixel/post-profiles.js";

export function fxPresetGallery(host, select) {
  const buttons=new Map();
  for(const [key,{name,hint,size}] of Object.entries(fxProfiles)) {
    const button=document.createElement("button");
    button.dataset.profile=key;
    button.title=size+" px · "+hint;
    button.append(surface(size),name);
    button.onclick=()=>select(key);
    host.append(button);
    buttons.set(key,button);
  }
  let current;
  return {
    refresh(state) {
      for (const [key,button] of buttons) {
        button.setAttribute("aria-pressed",String(state.enabled&&state.base===key));
      }
    },
    begin(person,target) {
      if (current?.person===person && current.target===target) return null;
      const request=current={person,target};
      return sample=>{
        if (current!==request) return;
        for (const [key,button] of buttons) {
          const {size,fx}=fxProfiles[key];
          button.firstChild.replaceWith(sample(size,fx));
        }
      };
    },
    invalidate() { current=null; },
  };
}
