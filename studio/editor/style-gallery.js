import { png } from "./download.js";
import { withHat } from "./studio-controls.js";
import { makeRig } from "../render/svg/portrait-rig.js";

export function styleGallery(gallery,onExportError) {
  let rigs=[];
  // Skip whole offscreen pairs during playback. A pause samples every rig at the shared time.
  const visible = new Set();
  const viewport = new IntersectionObserver(entries => {
    for (const {target,isIntersecting} of entries) {
      if (isIntersecting && gallery.contains(target)) visible.add(target);
      else visible.delete(target);
    }
  }, {rootMargin:"80px"});
  function highlight(indexSelected,onlySelected) {
    gallery.classList.toggle("single",onlySelected);
    for (const {card,index} of rigs) {
      card.toggleAttribute("data-selected",index === indexSelected);
      card.hidden = onlySelected && index !== indexSelected;
    }
  }
  function mount({people,comparing,hat,reference,style}) {
    viewport.disconnect();
    visible.clear();
    gallery.replaceChildren();
    rigs = [];
    for (const [i,person] of people.entries()) {
      for (const side of comparing ? ["A","B"] : ["B"]) {
        const card = document.createElement("article");
        card.classList.toggle("ref", side === "A");
        card.innerHTML = '<div class="stage"><div class="portrait"></div></div><footer><span class="tag"></span><a></a><button>PNG</button></footer>';
        const target = card.querySelector(".portrait");
        target.id = "preview-" + i + side;
        const footer = card.querySelector("footer");
        footer.children[0].textContent = side;
        const link = footer.children[1];
        link.textContent = person.name;
        link.dataset.actor = i;
        link.dataset.side = side;
        link.title = "Otwórz w laboratorium mimiki";
        const name = person.name + "-" + side;
        footer.lastChild.title = "Eksportuj " + name + " (512 px)";
        footer.lastChild.onclick = () => png(target.querySelector("svg"), name)
          .catch(onExportError);
        gallery.append(card);
        const rig = makeRig(target, withHat(person,hat));
        rig.setStyle(side === "A" ? reference : style);
        viewport.observe(card);
        rigs.push({rig,side,link,card,index:i});
      }
    }
  }
  return {
    get rigs() { return rigs; },
    activeIndices(visibleOnly) {
      return visibleOnly === true && rigs.length>8 && visible.size
        ? new Set(rigs.filter(({card})=>visible.has(card)).map(({index})=>index)) : null;
    },
    mount,highlight,
    dispose() { viewport.disconnect(); },
  };
}
