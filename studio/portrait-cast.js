import { resolvePerson } from "./human-appearance.js";
import { randomSource } from "./portrait-identity.js";

const IRIS_PALETTE = Object.freeze([
  "#493126", "#63432f", "#77533b", "#8a6244", "#3e2b24",
  "#51402b", "#6e5933", "#897141", "#a1844e", "#544a35",
  "#46533a", "#596b42", "#718250", "#85885b", "#445c58",
  "#52736d", "#63827a", "#526b85", "#6f8494", "#798078",
]);


export const hats = {
  beanie:"Czapka z dzianiny", cap:"Bejsbolówka", beret:"Beret",
  bucket:"Kapelusz rybacki", flatcap:"Kaszkiet", fedora:"Fedora",
};

const outfits = ["hoodie","blazer","zip","stripes","scarf","polo","sweater","denim"];
const colors = [
  ["#384f68","#d7b983"], ["#843c48","#edd4af"], ["#436457","#d1c488"],
  ["#67547a","#c8bad1"], ["#a25532","#eedcc0"], ["#405563","#97bec3"],
  ["#b08444","#423035"], ["#56543d","#d8d1b3"], ["#3b3948","#b96c61"],
  ["#397178","#dedcc6"], ["#794f42","#e5b075"], ["#766966","#e4d7b8"],
];
const hairColors = ["#35251f","#825236","#4e3427","#aa693e","#b7905b","#282026","#773b2c","#625049","#c3a472"];

export function personById(people, id) {
  return people.find(person => person.id === id);
}

// Each family has a fixed starting draw in the gallery seed. A change to one
// deal cannot move the others. New traits get their own randomSource(id + "/…").
function galleryPlan(seed) {
  const random = randomSource(seed);
  const draws = Array.from({length:78}, random);
  function shuffle(offset, items) {
    const list = [...items];
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(draws[offset++] * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }
  const iris = shuffle(0, IRIS_PALETTE);
  const headwear = [];
  const firstHat = Math.floor(draws[24] * 3);
  shuffle(19, Object.keys(hats)).forEach((hat, i) => { headwear[firstHat + 3*i] = hat; });
  const wardrobe = shuffle(25, outfits);
  const palette = shuffle(32, colors);
  const cuts = {
    male: shuffle(43, ["crop","buzz","waves","curls","sidepart","pixie","crop","buzz","sidepart","waves"]),
    female: shuffle(52, ["bob","ponytail","waves","curls","long","bun","pixie","long","bob","ponytail"]),
  };
  const specs = shuffle(61, ["round","square","oval","round","square"]).reverse();
  const framesAt = shuffle(65, [0,1,2,3]).concat(Math.floor(draws[68]*4));
  const beards = shuffle(69, ["stubble","beard","goatee",null,null,null,null,null,null,null]);
  return Array.from({length:20}, (_, actorIndex) => {
    const gender = actorIndex % 2 === 0 ? "male" : "female";
    const slot = Math.floor(actorIndex / 2);
    const group = Math.floor(actorIndex / 4);
    const shift = [0,3,5][Math.floor(actorIndex / outfits.length)];
    const beard = gender === "male" ? beards[slot] : null;
    // Reserve all face and pigment draws now, before applying wardrobe edits.
    const [base, skin, hair, hatColor] = Array.from({length:4}, random);
    const darkHair = beard ? random() : null;
    const [head, nose, eyebrow, fatness, eyeSize, noseSize] = Array.from({length:6}, random);
    return {
      actorIndex, id: seed + "/" + actorIndex, gender,
      cut: cuts[gender][slot], beard,
      hat: headwear[actorIndex],
      glasses: actorIndex % 4 === framesAt[group] ? specs[group] : null,
      outfit: wardrobe[(actorIndex + shift) % outfits.length],
      colors: palette[actorIndex < colors.length ? actorIndex : actorIndex - colors.length + 3],
      irisColor: iris[actorIndex],
      base, skin, hair, hatColor, darkHair, head, nose, eyebrow, fatness, eyeSize, noseSize,
    };
  });
}

const pick = (pool, draw) => pool[Math.floor(draw * pool.length)];
const size = (draw, min, max) => Math.round((min + draw * (max - min)) * 100) / 100;

/** Create a stable, balanced 20-person cast from the four authored face presets. */
export function variants(cast, seed) {
  if (typeof seed !== "string" || !seed.trim()) throw new TypeError("seed must be a nonempty string");
  if (!Array.isArray(cast) || cast.length < 2) throw new TypeError("cast must include male and female prototypes");
  // Authored actors have fixed indices. Custom keyed prototypes can omit them.
  const presets = [...cast].sort((a,b) => {
    const order = (a.actorIndex ?? Infinity) - (b.actorIndex ?? Infinity);
    if (order) return order;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
  const pools = {
    male: presets.filter(person => person?.gender === "male"),
    female: presets.filter(person => person?.gender === "female"),
  };
  if (!pools.male.length || !pools.female.length) throw new TypeError("cast must include both male and female prototypes");
  return galleryPlan(seed).map(plan => {
    const {actorIndex, gender, cut} = plan;
    const base = pick(pools[gender], plan.base);
    const face = {
      ...base.face,
      head: pick(presets, plan.head).face.head,
      nose: {...pick(presets, plan.nose).face.nose, size:size(plan.noseSize,.72,1.08)},
      eyebrow: pick(presets, plan.eyebrow).face.eyebrow,
      fatness: size(plan.fatness,.2,.76),
      eye: {...base.face.eye, size:size(plan.eyeSize,.82,1.02)},
    };
    const customCut = !["crop","buzz","bob","ponytail"].includes(cut);
    return resolvePerson({
      ...base, face, identity: undefined,
      name: "NPC " + String(actorIndex + 1).padStart(2, "0"),
      skin: pick(presets, plan.skin).skin,
      cut: customCut ? cut : undefined, hair: customCut ? "crop" : cut,
      hairColor: plan.beard ? pick(hairColors.slice(0,4), plan.darkHair) : pick(hairColors, plan.hair),
      outfit: plan.outfit, top: plan.colors[0], accent: plan.colors[1],
      hat: plan.hat, hatColor: pick(colors, plan.hatColor)[0],
      glasses: plan.glasses, beard: plan.beard, irisColor: plan.irisColor,
    }, plan.id, actorIndex);
  });
}
