import { anatomyFor } from "../../core/character/human-anatomy.js";
// Coordinates are local to the pinned faces.js hair groups (before mirroring).
const locks = {
  crop: [
    "M78 192 Q122 102 222 108 Q135 128 78 192 M140 175 Q202 97 285 138 Q199 125 140 175",
    "M81 209 Q139 163 186 166 Q120 187 107 215 M214 194 Q289 162 328 206 Q273 183 214 207",
  ],
  bob: [
    "M58 249 Q54 112 202 87 Q82 135 58 249 M117 185 Q188 86 264 117 Q177 123 117 185 M279 138 Q365 216 329 356 Q345 211 279 138",
    "M95 374 Q34 225 142 122 Q68 239 95 374 M234 108 Q335 220 378 218 Q314 235 234 108",
  ],
  ponytail: [
    "M46 300 Q62 122 199 83 Q91 143 46 300 M115 201 Q137 106 250 98 Q160 126 115 201 M250 111 Q330 163 354 287 Q299 150 250 111",
    "M38 278 Q136 221 162 119 Q139 249 38 278 M253 119 Q281 251 368 307 Q279 274 253 119",
  ],
};

function hairTexture(hair, type, id, create, layer) {
  // faces.js reuses the gradient id across buzz cuts on the same page.
  const gradient = hair.querySelector("linearGradient");
  if (gradient) {
    gradient.id = id + "-fade";
    hair.querySelector("path").style.fill = "url(#" + gradient.id + ")";
  }
  const clip = create("clipPath", {id:id + "-locks"});
  for (const path of hair.querySelectorAll("path")) {
    clip.append(create("path", {d:path.getAttribute("d")}));
  }
  const detail = layer(create("g", {"clip-path":"url(#" + clip.id + ")"}), "hair-detail");
  if (type === "buzz") {
    // Short, staggered strokes follow the scalp without changing the hairline.
    let seed = 173;
    const random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const d = Array.from({length:900}, () => {
      const x = Math.round(50 + random() * 300);
      const y = Math.round(95 + random() * 215);
      return "M" + x + " " + y + "l" + Math.round((200 - x) / 75) + " -3";
    }).join("");
    detail.append(create("path", {d, stroke:"#241b18", "stroke-width":2, opacity:.35}));
  } else {
    const [light, dark] = locks[type];
    detail.append(create("path", {d:light, fill:"#ffe5bf", opacity:.32}),
      create("path", {d:dark, fill:"#130c13", opacity:.38}));
  }
  hair.append(clip, detail);
  return detail;
}

export function prepareGeometry({skinShape, silhouette, nose, hair, person, id, create, layer, highlights}) {
  const detail = highlights ?? hairTexture(hair, person.hair, id, create, layer);
  const noseBase = nose.getAttribute("transform") || "";
  // The pinned silhouette already carries the preset's head shape and build.
  // Blend the common lower-face proportions into it without moving the hairline.
  const {cranialShape,cheekShape,jawAngle,chinShape,cant,faceLength} = person.anatomy ?? anatomyFor(person);
  const cheekWidth = .018 * cranialShape + .027 * cheekShape;
  const chinTaper = .073 * chinShape;
  let samples, previousJaw, previousDrop;
  const frames = new Map();
  function jawPath(width, drop) {
    // Sample the original once. Leave the temples fixed and blend in below the ears.
    if (!samples) {
      const length = skinShape.getTotalLength();
      const raw=Array.from({length:256},(_,i)=>skinShape.getPointAtLength(i*length/256));
      samples = raw.map((point,i) => {
        // Round the angular jaw of the authored path once in arc-length
        // space. Keep the hairline, temples and ear attachments unchanged.
        const softness=Math.max(0,Math.min(1,(point.y-352)/68));
        let {x,y}=point;
        if(softness) for(let d=-7;d<=7;d++) {
          const neighbor=raw[(i+d+256)%256];
          // Never blend across a subpath jump or a disconnected segment.
          const distance=Math.hypot(neighbor.x-point.x,neighbor.y-point.y);
          const nearby=Math.max(0,Math.min(1,(48-distance)/14));
          const amount=softness*nearby*(8-Math.abs(d))/64;
          x+=amount*(neighbor.x-point.x);
          y+=amount*(neighbor.y-point.y);
        }
        const t = Math.max(0, Math.min(1, (y - 326) / 110));
        const weight = Math.max(0, Math.min(1, (point.y - 348) / 152));
        const cheek = Math.exp(-Math.pow((y - 378) / 37, 2));
        const lower = Math.max(0, Math.min(1, (y - 365) / 100));
        const chin = Math.max(0, Math.min(1, (y - 410) / 70));
        const center = Math.max(0, 1 - Math.abs(x - 200) / 42);
        return {x, y, weight:weight * weight, offset:(x - 200) * t*t*(3 - 2*t),
          cheek, lower, chin, center};
      });
    }
    return "M" + samples.map(({x,y,weight,offset,cheek,lower,chin,center}) => {
      const profile = 1 + cheekWidth * cheek + (jawAngle + .04 * cranialShape) * lower * (1 - lower * .55) + chinTaper * chin;
      const asym = cant * lower;
      const round = 4 * chinShape * chin * center;
      return ((x - 200) * profile + 200 + asym + (width - 1) * offset).toFixed(2) + " " +
        (y + (drop + faceLength) * weight + round).toFixed(2);
    }).join("L") + "Z";
  }
  function moveJaw(width, opening) {
    // Half-unit increments are below a pixel even in the 512 px export.
    const drop = Math.round(opening * .44) / 2;
    if (width === previousJaw && drop === previousDrop) return;
    if (width !== previousJaw) frames.clear();
    if (!frames.has(drop)) frames.set(drop, jawPath(width, drop));
    const path = frames.get(drop);
    skinShape.setAttribute("d", path);
    silhouette.setAttribute("d", path);
    previousJaw = width;
    previousDrop = drop;
  }
  function applyStyle({nose:scale, hairDetail}) {
    nose.setAttribute("transform", noseBase + ` scale(${scale} ${1 + (scale - 1) * .65})`);
    detail.setAttribute("opacity", hairDetail);
  }
  return {moveJaw, applyStyle};
}
