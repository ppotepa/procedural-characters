export function castSession(castFor) {
  let cast, index, lastSeed;
  const slots=new Map();
  return {
    get cast(){ return cast; },
    get index(){ return index; },
    set(seed,slot){
      const changed=!cast || seed!==cast.seed;
      if (changed) {
        cast={seed,people:castFor(seed || undefined)};
        if (seed) lastSeed=seed;
      }
      index=Math.max(0,Math.min(cast.people.length-1,Number.parseInt(slot,10)||0));
      slots.set(seed ? "npc" : "base",index);
      return changed;
    },
    selection(group,roll){
      return [slots.get(group)??0,group==="npc" ? lastSeed || roll() : ""];
    },
    reset(){
      cast=index=lastSeed=undefined;
      slots.clear();
    },
  };
}

export function mountCastControls(get,session,onChange) {
  const actor=get("actor"), seedField=get("seed");
  function set(seed,slot){
    if (session.set(seed,slot)) {
      actor.replaceChildren(...session.cast.people.map((person,i)=>new Option(person.name,i)));
      get("seedTools").hidden=!seed;
    }
    get("castMode").value=seed ? "npc" : "base";
    seedField.value=seed;
    actor.value=String(session.index);
  }
  function select(slot,seed=session.cast.seed){
    set(seed,slot);
    onChange();
  }
  const roll=()=>crypto.getRandomValues(new Uint32Array(1))[0].toString(36);
  get("castMode").onchange=event=>select(...session.selection(event.target.value,roll));
  get("again").onclick=()=>select(session.index,roll());
  seedField.onchange=()=>select(session.index,seedField.value.trim().slice(0,64)||session.cast.seed);
  seedField.onkeydown=event=>{if(event.key==="Enter") seedField.blur();};
  actor.onchange=()=>select(actor.value);
  const rotate=delta=>{
    const count=session.cast.people.length;
    select((session.index+delta+count)%count);
  };
  get("prev").onclick=()=>rotate(-1);
  get("next").onclick=()=>rotate(1);
  return {set,select};
}
