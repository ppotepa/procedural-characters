import { identityFor } from "./identity.js";
import { randomSource } from "./random.js";
import { anatomyFor } from "./human-anatomy.js";

function freezeTree(value) {
  if (value && typeof value === "object") {
    for (const child of Object.values(value)) freezeTree(child);
    Object.freeze(value);
  }
  return value;
}

/** Resolve once per actor or wardrobe edit. Replay stores the whole descriptor. */
export function resolvePerson(person, id = person.id, actorIndex = person.actorIndex) {
  if (typeof id !== "string" || !id.trim()) throw new TypeError("Expected a stable actor id");
  if (!Number.isInteger(actorIndex) || actorIndex < 0) throw new RangeError("Invalid actor index");
  const identity = person.identity ?? identityFor(id);
  const hair = randomSource("hair3d/" + identity.phase);
  const hairPhase = hair() * (2 * Math.PI);
  const partSide = hair() > .5 ? 1 : -1;
  const {face, gender, build = "athletic", stature = "average", top = "#48667b"} = person;
  const appearance = {
    cut: person.cut ?? person.hair,
    partSide, hairPhase,
    beard: person.beard ?? null, glasses: person.glasses ?? null, hat: person.hat ?? null,
    freckles: face.miscLine?.id === "freckles1",
    build, stature,
    outfit: person.outfit ?? (gender === "female" ? (build === "slim" ? "v" : "scoop") : "crew"),
    skin: person.skin ?? face.body?.color,
    hairColor: person.hairColor ?? face.hair?.color,
    irisColor: person.irisColor ?? "#50392d",
    hatColor: person.hatColor ?? top, top, accent: person.accent ?? "#c6b79f",
  };
  const resolved = {...person, id, actorIndex, identity, appearance};
  resolved.anatomy = anatomyFor(resolved);
  // Detach nested face presets and optional fields before freezing the snapshot.
  return freezeTree(JSON.parse(JSON.stringify(resolved)));
}
