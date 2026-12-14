import manifest from "../../../rust/material-ids.json" with {type:"json"};

// PCGE v1–v5 uses these positions on the wire and in the guide buffers.
export const materials = Object.freeze([...manifest]);

export const ids = Object.freeze(Object.fromEntries(materials.map((key,i)=>[key,i])));
