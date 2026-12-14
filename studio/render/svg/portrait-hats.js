import { hats } from "../../core/character/headwear.js";

const ink = "#382622";
let nextHat = 0;

const designs = {
  beanie({fabric, panel, stitch}) {
    fabric("M61 207 C53 169 66 124 90 96 C117 65 154 52 200 51 C248 50 288 66 314 95 C338 122 348 172 339 207 Q201 223 61 207 Z");
    panel("M65 190 Q200 204 335 190 L340 220 Q200 240 60 220 Z");
    for (let x = 70; x <= 330; x += 10) {
      const arc = 1 - ((x - 200) / 140) ** 2;
      stitch(`M${x} ${194 + arc * 5} Q${x + 1} ${206 + arc * 8} ${x} ${219 + arc * 8}`, .28);
    }
    stitch("M99 175 Q113 103 166 62 M268 172 Q263 110 226 55", .25);
    stitch("M70 187 Q200 200 330 187", .38, 1.8);
  },
  cap({fabric, panel, stitch, highlight, accent, shadow}) {
    fabric("M64 205 Q60 134 99 97 Q135 60 199 58 Q271 58 309 99 Q340 134 342 208 Q207 228 64 205 Z");
    stitch("M70 195 Q200 209 338 200 M134 193 Q135 104 190 63 M255 195 Q256 105 207 63", .43, 2.3);
    accent("M190 60 Q199 50 211 59 Q207 65 190 60 Z", .8);
    panel("M69 203 Q154 185 247 190 Q334 194 365 211 Q384 221 374 230 Q354 239 308 226 Q199 209 74 226 Q61 220 69 203 Z", shadow);
    highlight("M74 208 Q174 188 269 199 Q328 205 359 219", .43, 2.5);
    stitch("M75 219 Q175 203 265 215 Q317 222 348 230", .24, 1.6, "5 5");
  },
  beret({fabric, panel, stitch, highlight, accent, shadow}) {
    fabric("M61 202 Q47 179 56 149 Q70 103 119 74 C165 48 222 49 270 71 Q335 96 352 139 Q363 167 341 202 Q242 217 61 202 Z");
    accent("M187 58 Q182 47 190 43 Q195 43 198 47 Q189 49 194 58 Z", .72);
    panel("M61 193 Q175 202 250 193 Q313 188 342 185 L340 208 Q214 229 61 212 Z", shadow);
    stitch("M63 180 Q116 109 197 99 Q264 88 311 111 M261 193 Q318 185 338 155", .29, 2.6);
    highlight("M76 156 Q98 110 157 85 Q179 75 213 73", .34, 3.2);
    stitch("M70 207 Q206 218 333 202", .48, 1.8, "4 5");
  },
  bucket({fabric, panel, stitch, highlight, accent, shadow}) {
    panel("M70 170 Q200 150 330 170 L371 218 Q334 229 299 226 Q200 237 100 226 Q49 229 30 219 Z", shadow);
    fabric("M59 199 L75 155 L86 112 Q93 82 128 70 Q205 45 278 72 Q314 84 321 111 L341 199 Q214 222 59 199 Z");
    panel("M63 180 Q199 201 336 180 L342 201 Q201 223 58 201 Z");
    stitch("M94 111 Q193 80 310 111 M79 157 Q192 134 323 157", .42, 2.2);
    stitch("M44 214 Q200 235 355 214 M56 207 Q200 226 344 207", .52, 1.7, "4 5");
    highlight("M70 187 Q191 206 325 187", .38, 1.9);
    accent("M109 138 a3.4 3.4 0 1 1 0 .1 Z M285 138 a3.4 3.4 0 1 1 0 .1 Z", .55);
  },
  flatcap({fabric, panel, stitch, highlight, shadow}) {
    fabric("M56 202 Q58 158 85 120 Q112 84 156 72 Q208 58 254 74 Q320 93 340 140 Q356 174 346 203 Q219 219 56 202 Z");
    panel("M59 197 Q152 202 231 189 Q311 177 356 194 Q372 201 365 211 Q340 226 293 215 Q228 205 163 212 Q103 222 58 214 Z", shadow);
    panel("M59 200 Q89 152 156 120 Q236 80 291 102 Q324 117 343 160 Q355 173 347 190 Q306 182 243 192 Q151 207 59 200 Z");
    stitch("M66 197 Q157 201 241 188 Q318 177 342 186 M107 170 Q183 110 274 107", .38, 2.1, "5 4");
    highlight("M86 130 Q111 91 169 77 Q220 68 258 82", .36, 3.1);
  },
  fedora({fabric, panel, stitch, highlight, accent, shadow}) {
    panel("M71 178 Q199 157 330 179 C365 188 397 201 396 213 Q394 229 332 231 Q295 234 250 224 Q204 217 167 224 Q109 235 59 228 Q7 222 5 210 Q6 192 71 178 Z", shadow);
    fabric("M65 192 L78 125 Q82 91 111 68 Q139 48 166 65 Q199 80 231 63 Q269 44 292 69 Q324 95 330 123 L338 190 Q248 214 65 192 Z");
    panel("M67 172 Q204 197 334 171 L338 195 Q205 220 63 195 Z", shadow);
    accent("M68 187 Q199 212 336 186 L337 192 Q201 217 65 193 Z", .67);
    stitch("M123 72 Q158 92 197 91 Q238 91 273 71 M106 116 Q111 89 129 82 M294 113 Q290 92 275 82", .49, 2.5);
    highlight("M22 213 Q89 227 151 218 M252 219 Q337 235 378 218", .38, 2.6);
  },
};

function tint(color, toward, amount) {
  const colorAt = (hex, index) => parseInt(hex.slice(index, index + 2), 16);
  return "#" + [1, 3, 5].map(index => Math.round(
    colorAt(color, index) * (1 - amount) + colorAt(toward, index) * amount,
  ).toString(16).padStart(2, "0")).join("");
}

export function drawHat({head, person, create, layer}) {
  if (!Object.hasOwn(hats, person.hat)) return;
  const hex = (value, fallback) => /^#[0-9a-f]{6}$/i.test(value ?? "") ? value : fallback;
  const color = hex(person.hatColor, "#454956");
  const trim = hex(person.accent, "#c8a47f");
  const shadow = tint(color, "#221b23", .36);
  const light = tint(color, "#fff1d9", .34);
  const fatness = Math.min(1, Math.max(0, person.face?.fatness ?? .5));
  const scale = (120 + 30 * fatness) / 140;
  const hat = layer(create("g", {transform: `translate(200 0) scale(${scale} 1) translate(-200 0)`}), "headwear");
  hat.setAttribute("data-hat", person.hat);
  const id = `hat-fabric-${++nextHat}`;
  const gradient = create("linearGradient", {id, x1: "20%", y1: "5%", x2: "75%", y2: "98%"});
  gradient.append(
    create("stop", {offset: "0%", "stop-color": tint(color, "#fff1d9", .23)}),
    create("stop", {offset: "58%", "stop-color": color}),
    create("stop", {offset: "100%", "stop-color": shadow}),
  );
  const defs = create("defs");
  defs.append(gradient);
  hat.append(defs);
  const outline = {stroke: ink, "stroke-width": 4, "stroke-linejoin": "round"};
  const paint = (d, fill, attrs) => hat.append(create("path", {d, fill, ...attrs}));
  const line = (d, stroke, opacity, width, dash) => paint(d, "none", {
    stroke, opacity, "stroke-width": width, "stroke-linecap": "round",
    ...(dash ? {"stroke-dasharray": dash} : {}),
  });
  designs[person.hat]({
    fabric: d => paint(d, `url(#${id})`, outline),
    panel: (d, fill = tint(color, "#201922", .17)) => paint(d, fill, outline),
    stitch: (d, opacity, width = 2.4, dash) => line(d, ink, opacity, width, dash),
    highlight: (d, opacity, width) => line(d, light, opacity, width),
    accent: (d, opacity) => paint(d, trim, {opacity}),
    shadow,
  });
  head.append(hat);
}
