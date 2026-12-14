import { spectacleFit } from "../../core/character/portrait-input.js";
import { materials } from "../../core/pixel/material-ids.js";

export function materialColors(person, clay=false) {
  const colors = {
    skin:person.skin, sclera:"#d5cec2", iris:person.irisColor, pupil:"#211a1b", brow:person.hairColor,
    crease:"#55322c",wet:"#b97768",fabric:person.top,trim:person.accent,upper:"#96564d",
    lower:"#bf776b",mouth:"#391d25",teeth:"#eee4d3",tongue:"#a85b5f",hair:person.hairColor,
    frame:spectacleFit(person).ink,hat:person.hatColor,nostril:"#52332e",
  };
  return materials.map(name=>{
    const hex = clay ? ["nostril","mouth"].includes(name)?"#706d69":"#c4c0b9" : colors[name] || "#8f7461";
    return hex.slice(1).match(/../g).map((channel,i)=>{
      const tone=parseInt(channel,16)/255;
      return !clay && (name==="upper" || name==="lower")
        ? tone*.62 + parseInt(person.skin.slice(1+i*2,3+i*2),16)/255*.38 : tone;
    });
  });
}
