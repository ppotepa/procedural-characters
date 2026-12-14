import {randomSource} from "../../core/character/random.js";

// Local hair paths share a 280-unit temple span. Each cut has its own parting.
const cuts = {
  waves: {
    back: "M64 172 Q-4 230 32 340 C-8 418 58 432 30 495 Q114 493 122 447 H284 Q350 487 380 453 Q332 420 366 347 Q385 257 325 159Z",
    front: "M62 352 C18 317 43 257 34 210 Q30 148 76 129 Q86 76 151 87 Q206 48 259 87 Q330 78 349 161 Q380 196 341 320 Q328 253 315 219 Q252 238 162 169 Q153 210 79 242 Q90 308 62 352Z",
    locks: "M56 228 Q46 119 141 117 Q76 155 56 228 M135 115 Q238 36 308 145 Q241 83 135 115 M180 152 Q242 187 299 179 Q266 210 180 152",
  },
  curls: {
    back: "M48 182 Q13 248 68 309 L308 305 Q380 264 338 185Z",
    locks: "M63 187 Q22 141 89 137 Q54 153 63 187 M101 133 Q94 80 152 98 Q121 100 101 133 M159 151 Q171 86 228 137 Q188 115 159 151 M233 92 Q292 77 284 135 Q269 97 233 92 M293 178 Q319 131 341 186 Q314 161 293 178",
  },
  sidepart: {
    front: "M63 287 Q29 200 68 148 Q77 92 137 93 Q213 48 273 102 Q341 107 342 213 L333 285 L306 209 Q273 191 261 153 Q205 218 88 209Z",
    locks: "M68 187 Q123 75 250 106 Q137 106 68 187 M96 190 Q194 158 235 123 Q210 172 96 190 M280 125 Q323 143 325 200 Q307 149 280 125",
  },
  pixie: {
    front: "M65 300 Q28 249 54 192 L33 199 Q37 129 111 111 L86 90 Q134 71 171 88 Q238 46 298 100 L325 91 L320 127 Q378 169 339 271 L306 206 Q277 208 251 165 Q237 204 169 224 L185 199 Q139 237 88 240Z",
    locks: "M61 176 Q94 103 203 107 Q135 117 61 176 M103 212 Q199 148 227 116 Q207 173 103 212 M257 106 Q315 126 316 184 Q278 131 257 106",
  },
  long: {
    back: "M53 210 C3 330 65 445 9 576 L113 556 Q143 513 141 446 L252 414 Q250 544 307 592 L390 625 Q346 526 359 381 Q375 190 288 121Z",
    front: "M51 474 Q62 388 33 293 C8 81 154 66 203 91 C307 64 379 166 351 324 Q334 405 364 524 Q299 426 322 288 Q242 259 202 157 Q178 235 79 264 Q101 372 51 474Z",
    locks: "M52 316 Q20 123 180 108 Q62 155 52 316 M222 104 Q345 121 341 271 Q309 148 222 104 M213 134 Q264 210 301 229 Q249 218 213 134",
  },
  bun: {
    front: "M62 278 Q28 185 79 136 Q132 73 202 88 Q328 73 345 208 L338 293 Q295 196 235 190 Q139 169 85 226Z",
    locks: "M64 209 Q72 102 189 105 Q100 132 64 209 M106 182 Q149 111 203 106 Q137 150 106 182 M233 104 Q293 101 322 193 Q270 124 233 104",
  },
};

// Keep the temple anchors fixed. Each lock arcs out from neighbouring
// roots on a common dome, so varying its depth never exposes the scalp.
function curlyShape(phase) {
  const random = randomSource("curl/" + phase);
  const vary = n => Math.round((random()*2-1)*n);
  const crown = [[43,144],[82,103],[131,82],[192,72],[251,77],[311,101],[350,141]];
  const fringe = [[317,218],[284,209],[233,201],[193,212],[131,203],[83,215]];
  function edge(roots, side) {
    let path = "";
    let [x,y] = roots[0];
    for (let i=1;i<roots.length;i++) {
      const [rx,ry] = roots[i];
      const last = i===roots.length-1;
      const u = rx + (last ? 0 : vary(8)), v = ry + (last ? 0 : vary(7));
      const height = 22 + vary(9);
      const lean = vary(10);
      const slope = (v-y)*.35;
      path += ` C${x+lean+slope} ${y+side*height} ${u+lean+slope} ${v+side*(height+vary(9))} ${u} ${v}`;
      x=u; y=v;
    }
    return path;
  }
  return `M59 282 Q12 263 34 219 Q-3 171 43 144${edge(crown,-1)} Q390 160 365 214 Q383 257 337 282 L317 218${edge(fringe,1)} Q67 250 59 282Z`;
}

export function customHair({hair, hairBack, person, headAnchor, create, layer}) {
  const {cut,hairColor:fill,hat} = person;
  let {front,back,locks} = cuts[cut];
  if (cut === "curls") front = curlyShape(person.appearance?.hairPhase ?? person.identity.phase);
  const scale = (120 + 30 * person.face.fatness) / 140;
  const side=person.appearance?.partSide ?? 1;
  // The paths are authored around x=200 with the head pivot at y=440.
  const matrix = `translate(${headAnchor.x} ${headAnchor.y-440}) scale(${side*scale} 1) translate(-200 0)`;
  const shape = d => create("path",{d,fill,stroke:"#302324","stroke-width":5,"stroke-linejoin":"round"});
  hair.removeAttribute("transform");
  hair.replaceChildren();
  const frontGroup = create("g",{transform:matrix});
  const backGroup = create("g",{transform:matrix});
  if (back) backGroup.append(shape(back));
  if (cut === "bun" && !hat) {
    backGroup.append(shape("M207 145 C156 128 165 47 247 48 Q343 46 319 144Z"));
  }
  if (backGroup.childElementCount) hairBack.append(backGroup);
  if (hat) {
    // Fold the crown under the hat, preserving the longer strands at the temples.
    frontGroup.setAttribute("transform", matrix + " translate(0 68) scale(1 .74)");
  }
  frontGroup.append(shape(front));
  const highlights = layer(create("g"),"hair-highlights");
  highlights.append(create("path",{d:locks,fill:"#ffdfae",opacity:.34}));
  frontGroup.append(highlights);
  hair.append(frontGroup);
  return highlights;
}
