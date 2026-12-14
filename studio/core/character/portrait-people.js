import { resolvePerson } from "./human-appearance.js";
import faces from "./npc-faces.json" with { type: "json" };

const cast = [
  {id:"Marek", name:"Marek", gender:"male", hair:"crop", hairColor:"#735337", skin:"#eab98f", top:"#48667b", build:"slim", stature:"tall"},
  {id:"Marta", name:"Marta", gender:"female", hair:"bob", hairColor:"#302320", skin:"#f6d2b4", top:"#873f43", build:"athletic", stature:"average"},
  {id:"Robert", name:"Robert", gender:"male", hair:"buzz", hairColor:"#222020", skin:"#b8764a", top:"#646d43", build:"stocky", stature:"average"},
  {id:"Ania", name:"Ania", gender:"female", hair:"ponytail", hairColor:"#8b432d", skin:"#d69a6b", top:"#77598c", build:"slim", stature:"short"},
];

export const actors = cast.map((person,index) => resolvePerson({...person,face:faces[index]}, person.id, index));
