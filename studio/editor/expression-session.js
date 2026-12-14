import { groups } from "./expression-controls.js";

export function expressionSessions() {
  const defaults = Object.fromEntries(Object.values(groups).flat().map(([key,,value]) => [key,value]));
  const sessions = new Map();
  const relations = new Map();
  const baseline = [
    {mood:"Spokój"}, {mood:"Przygnębienie", energy:25, stress:70},
    {mood:"Ciepło", energy:78, stress:18},
  ];
  return function load(actor,listener,context,contextIndex,reset=false) {
    const key = JSON.stringify([actor.id,context]);
    const pair = JSON.stringify([actor.id,listener]);
    if (reset || !sessions.has(key)) sessions.set(key, {...defaults,...baseline[contextIndex]});
    if (reset || !relations.has(pair)) {
      const friend = [actor.name, listener].sort().join("/");
      const [trust,close] = ({"Ania/Marta":[90,88],"Marek/Marta":[78,75],
        "Marta/Robert":[53,48],"Ania/Marek":[74,56],"Marek/Robert":[55,48],
        "Ania/Robert":[55,50]})[friend] ?? [45,30];
      relations.set(pair,{trust,close,mask:Math.round((100-trust)*.55)});
    }
    return {settings:sessions.get(key),relation:relations.get(pair)};
  };
}
