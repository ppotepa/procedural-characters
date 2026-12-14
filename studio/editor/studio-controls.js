import {hats} from "../core/character/headwear.js";
import {validateStyle} from "../render/portrait-styles.js";
import {choices} from "./studio-options.js";

export function populate(root) {
  for (const select of root.querySelectorAll("select[data-options]")) {
    const {options,initial,exclude} = select.dataset;
    for (const [key,label] of Object.entries(choices[options]))
      if (key !== exclude) select.add(new Option(label,key));
    if (initial) select.value = initial;
  }
}

export function withHat(person, choice) {
  if (choice !== "none" && !Object.hasOwn(hats, choice)) return person;
  const hat=choice==="none"?null:choice, hatColor=person.hatColor??person.top;
  return {...person,hat,hatColor,appearance:{...person.appearance,hat,hatColor}};
}
export function linkedStyle(params, key = "style") {
  if (!params.has(key)) return;
  try {
    return validateStyle(JSON.parse(params.get(key)));
  } catch {
    return undefined;
  }
}
