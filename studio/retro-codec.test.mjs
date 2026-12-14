import test from "node:test";
import assert from "node:assert/strict";
import {createRetro,patchRetro,presets} from "./retro-presets.js";
import {readRetro,writeRetro,retroMetadata} from "./retro-codec.js";

const roundTrip=state=>{
  const params=new URLSearchParams("actor=7&phrase=hello%20there");
  writeRetro(params,state);
  return {params,state:readRetro(params)};
};

test("reads the six legacy and three added presets from fx alone",()=>{
  for(const id of ["vga","amiga","psx","neon","lcd","ink","portrait96","cgaNight","threeInks"])
    assert.deepEqual(readRetro(new URLSearchParams(`fx=${id}`)),createRetro(id),id);
});

test("omits the default off state and preserves unrelated URL fields",()=>{
  const params=new URLSearchParams("actor=7&fx=vga&fxv1=%7B%7D&phrase=hello");
  writeRetro(params,createRetro("off"));
  assert.equal(params.has("fx"),false);
  assert.equal(params.has("fxv1"),false);
  assert.equal(params.get("actor"),"7");
  assert.equal(params.get("phrase"),"hello");
});

test("writes one field as a base-relative delta and repeats without growing the URL",()=>{
  const state=patchRetro(createRetro("vga"),{grid:{size:96}});
  const {params,state:restored}=roundTrip(state);
  assert.equal(params.get("fx"),"vga");
  assert.deepEqual(JSON.parse(params.get("fxv1")),{grid:{size:96}});
  assert.deepEqual(restored,state);
  const length=params.toString().length;
  writeRetro(params,state);
  assert.equal(params.toString().length,length);
  assert.equal(params.get("actor"),"7");
});

test("keeps Smart choices and disabled preview state in the link",()=>{
  const state=patchRetro(createRetro("vga"),{
    enabled:false,smart:{enabled:false,stability:35,features:22},screen:{mode:"crt",tint:"amber"},
  });
  const {params,state:restored}=roundTrip(state);
  assert.deepEqual(restored,state);
  assert.equal(JSON.parse(params.get("fxv1")).enabled,false);
  assert.deepEqual(JSON.parse(params.get("fxv1")).smart,{enabled:false,stability:35,features:22});
});

test("restoring the selected base removes the delta",()=>{
  const base=createRetro("cgaNight");
  const params=new URLSearchParams("keep=yes");
  writeRetro(params,patchRetro(base,{tone:{contrast:20}}));
  assert.equal(params.has("fxv1"),true);
  writeRetro(params,base);
  assert.equal(params.get("fx"),"cgaNight");
  assert.equal(params.has("fxv1"),false);
  assert.deepEqual(readRetro(params),base);
});

test("unknown and malformed bases or differences fall back safely",()=>{
  assert.deepEqual(readRetro(new URLSearchParams("fx=not-a-preset&fxv1=%7B%7D")),createRetro("off"));
  assert.deepEqual(readRetro(new URLSearchParams("fx=vga&fxv1=%7Bbad-json")),createRetro("vga"));
  assert.deepEqual(readRetro(new URLSearchParams("fx=vga&fxv1=%5B1%2C2%5D")),createRetro("vga"));
});

test("valid delta objects ignore unknown keys and out-of-range values",()=>{
  const params=new URLSearchParams();
  params.set("fx","vga");
  params.set("fxv1",JSON.stringify({
    enabled:false,grid:{size:64,secret:1,alpha:999},tone:{contrast:30,extra:true},
    screen:{mode:"bad",strength:40},actor:{id:"untrusted"},base:"off",v:2,
  }));
  const restored=readRetro(params);
  const expected=patchRetro(createRetro("vga"),{enabled:false,grid:{size:64},tone:{contrast:30},screen:{strength:40}});
  assert.deepEqual(restored,expected);
});

test("export metadata is a detached complete state snapshot",()=>{
  const state=patchRetro(createRetro("threeInks"),{screen:{mode:"crt",strength:42}});
  const metadata=retroMetadata(state);
  assert.deepEqual(metadata,state);
  assert.equal(metadata.v,1);
  metadata.screen.strength=0;
  assert.equal(state.screen.strength,42);
  assert.notEqual(metadata.screen,state.screen);
  assert.ok(Object.hasOwn(presets,"threeInks"));
});
