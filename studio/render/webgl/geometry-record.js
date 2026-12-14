import { outfits } from "../../core/character/wardrobe.js";
import { materialColors } from "./material-colors.js";
import { LIP_SEGMENTS } from "./lip-contours.js";
import { portraitGeometry } from "./portrait-geometry.js";

// PCGE version 5. Five parts in renderer draw order. Each part stores
// vertex count, index count, flexibility count, then packed LE arrays.
export function geometryRecord(frame, {extras=true,clay=false,hair=true,beard="auto"} = {}) {
  const parts=[];
  let skinGrid;
  const prepare=portraitGeometry((part,mesh)=>{
    if(part===1) skinGrid=mesh.skinGrid;
    parts[part]={
      vertices:mesh.vertices.slice(), indices:mesh.indices.slice(),
      flexibility:part===3 ? mesh.flexibility.slice() : new Float32Array(),
    };
  });
  const {head,person,orbits,contours}=prepare(frame.person,frame.pose,{extras});
  const {half,bounds}=contours;
  const mouth=Array.from({length:LIP_SEGMENTS+1},(_,i)=>bounds(i/LIP_SEGMENTS));
  const colors=materialColors(person,clay);
  const size=16+3*colors.length+4+(9+2*37+3+2*mouth.length)*4+4+mouth.length*8+parts.reduce((sum,p)=>sum+12+p.vertices.byteLength+p.indices.byteLength+p.flexibility.byteLength,0);
  const bytes=new Uint8Array(size);
  const view=new DataView(bytes.buffer);
  bytes.set([80,67,71,69]);
  view.setUint16(4,5,true);
  view.setUint16(6,parts.length,true);
  let offset=8;
  const u32=value=>{view.setUint32(offset,value,true);offset+=4;};
  const f32=value=>{view.setFloat32(offset,value,true);offset+=4;};
  for(const {vertices,indices,flexibility} of parts) {
    u32(vertices.length/7);u32(indices.length);u32(flexibility.length);
    for(const v of vertices) f32(v);
    for(const i of indices) u32(i);
    for(const w of flexibility) f32(w);
  }
  f32(half);
  u32(mouth.length);
  for(const {top,bottom} of mouth) { f32(top); f32(bottom); }
  for(const color of colors) for(const channel of color) bytes[offset++]=Math.round(channel*255);
  bytes[offset++]=outfits[person.outfit]?.shading??0;
  bytes[offset++]=({fedora:1,beanie:2,cap:3,bucket:4})[person.hat]??0;
  bytes[offset++]=Number(clay);
  bytes[offset++]=Number(person.appearance?.freckles??(person.face.miscLine?.id==="freckles1"));
  for (const eye of head.eyes) { f32(eye.x); f32(eye.y); }
  f32(head.nose.x);f32(head.nose.y);f32(head.nose.width);f32(head.nose.length);
  f32(person.identity.phase);
  for (const orbit of orbits) {
    f32(orbit.offset[0]);f32(orbit.offset[1]);f32(orbit.width);
    for(let i=0;i<=16;i++) {
      const [top,bottom]=orbit.bounds(i/8-1);
      f32(top);f32(bottom);
    }
  }
  const beardStyle=beard==="auto" ? (hair ? person.beard : null) : beard;
  u32(({beard:1,goatee:2,stubble:3})[beardStyle]??0);
  u32(skinGrid[0]);f32(skinGrid[1]);f32(skinGrid[2]);
  for(const {top,bottom,upper,lower} of mouth) { f32(top-upper);f32(bottom+lower); }
  return bytes;
}
