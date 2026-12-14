import test from "node:test";
import assert from "node:assert/strict";
import {createScreen} from "./display/retro-screen.js";

class TestCanvas {
  constructor(){this.width=0;this.height=0;this.data=new Uint8ClampedArray(0);this.context={
    getImageData:(x,y,w,h)=>({data:this.data.slice(0,w*h*4)}),
    createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
    putImageData:image=>{this.data=image.data.slice();}
  };}
  getContext(){return this.context;}
}
globalThis.document={createElement:()=>new TestCanvas()};

function tile(width,height,color=[0,0,0,255]) {
  const result=new TestCanvas();result.width=width;result.height=height;
  result.data=new Uint8ClampedArray(width*height*4);
  for(let i=0;i<width*height;i++)result.data.set(color,i*4);
  return result;
}
function linear(byte) {
  const value=byte/255;
  return value<=0.04045?value/12.92:((value+0.055)/1.055)**2.4;
}
function level(result,x=0,y=0,c=0) {return linear(result.canvas.data[(y*result.canvas.width+x)*4+c]);}
const crt={mode:"crt",strength:28,halfLifeMs:55,tint:"native",protect:false};

test("white-to-black trace follows linear half-life and draw count does not affect it",()=>{
  const one=createScreen(),many=createScreen();
  for(const screen of [one,many])screen.submit(tile(1,1,[255,255,255,255]),0,crt);
  const white=tile(1,1,[0,0,0,255]);
  one.submit(white,0,crt);many.submit(tile(1,1,[0,0,0,255]),0,crt);
  for(const time of [0,20,50,80,110])many.draw(time);
  const at125=one.draw(125),manyAt125=many.draw(125);
  assert.equal(at125.pending,true);
  assert.ok(Math.abs(level(at125)-0.28*2**(-125/55))<0.003);
  assert.ok(Math.abs(level(at125)-level(manyAt125))<0.001);
  const at55=createScreen();
  at55.submit(tile(1,1,[255,255,255,255]),0,crt);
  const at55Result=at55.submit(tile(1,1,[0,0,0,255]),0,crt);
  assert.ok(Math.abs(level(at55Result)-0.28)<0.003);
  assert.ok(Math.abs(level(at55.draw(55))-0.14)<0.003);
  assert.equal(one.draw(1000).pending,false);
  assert.equal(one.draw(1000).canvas,white);
});

test("screen instances are isolated and zero strength passes through",()=>{
  const a=createScreen(),b=createScreen();
  a.submit(tile(1,1,[255,255,255,255]),0,crt);
  const black=tile(1,1,[0,0,0,255]);
  a.submit(black,0,crt);
  assert.equal(a.draw(0).pending,true);
  assert.equal(b.draw(0).pending,false);
  const off={...crt,strength:0};
  const clean=createScreen(),source=tile(1,1,[22,48,77,255]);
  assert.deepEqual(clean.submit(source,0,off),{canvas:source,pending:false});
  assert.deepEqual(clean.draw(500),{canvas:source,pending:false});
  const strict={width:3,height:2,getContext(){throw Error("disabled screen read the canvas");}};
  assert.deepEqual(clean.submit(strict,600,{mode:"off",strength:28}),{canvas:strict,pending:false});
});

test("steady input does not relight, reset clears history and accepts new dimensions",()=>{
  const screen=createScreen();
  screen.submit(tile(2,1,[255,255,255,255]),0,crt);
  screen.submit(tile(2,1,[0,0,0,255]),0,crt);
  const steady=tile(2,1,[0,0,0,255]);
  screen.submit(steady,30,crt);
  assert.ok(Math.abs(level(screen.draw(30))-0.28*2**(-30/55))<0.001);
  screen.reset();
  const next=tile(3,2,[18,33,49,255]);
  assert.deepEqual(screen.submit(next,0,crt),{canvas:next,pending:false});
  assert.equal(screen.draw(100).canvas,next);
});

test("a bright replacement hides and clears an older trail",()=>{
  const screen=createScreen();
  screen.submit(tile(1,1,[255,255,255,255]),0,crt);
  screen.submit(tile(1,1,[0,0,0,255]),0,crt);
  const bright=tile(1,1,[255,255,255,255]);
  assert.deepEqual(screen.submit(bright,20,crt),{canvas:bright,pending:false});
  const stillBright=screen.draw(50);
  assert.equal(stillBright.canvas,bright);
  assert.equal(stillBright.pending,false);
});

test("transparent source has no hidden RGB trail and alpha fades explicitly",()=>{
  const screen=createScreen();
  screen.submit(tile(1,1,[255,0,0,255]),0,crt);
  const clear=tile(1,1,[255,0,0,0]);
  const result=screen.submit(clear,0,crt);
  assert.equal(result.pending,true);
  assert.ok(result.canvas.data[3]>0);
  assert.equal(result.canvas.data[1],0);
  assert.equal(result.canvas.data[2],0);
  assert.equal(clear.data[0],255);
  assert.equal(clear.data[3],0);
});

test("region and 1–3 px contrast protection weaken a single detail",()=>{
  const width=11,height=11,bright=tile(width,height),dark=tile(width,height);
  for(let y=2;y<9;y++)for(let x=2;x<9;x++)bright.data.set([255,255,255,255],(y*width+x)*4);
  bright.data.set([255,255,255,255],(1*width+1)*4);
  const screen=createScreen(),settings={...crt,protect:true};
  screen.submit(bright,0,settings);
  screen.submit(dark,0,settings);
  const protectedOut=screen.draw(0).canvas;
  const single=level({canvas:protectedOut},1,1);
  const broad=level({canvas:protectedOut},5,5);
  assert.ok(single<broad*0.6,`${single} should be weaker than broad ${broad}`);

  const mapped=createScreen();
  mapped.submit(tile(1,1,[255,255,255,255]),0,settings,Uint8Array.of(1));
  const mappedOut=mapped.submit(tile(1,1,[0,0,0,255]),0,settings,Uint8Array.of(1));
  const unguarded=createScreen();
  unguarded.submit(tile(1,1,[255,255,255,255]),0,{...settings,protect:false});
  const unguardedOut=unguarded.submit(tile(1,1,[0,0,0,255]),0,{...settings,protect:false});
  assert.ok(level(mappedOut)<level(unguardedOut)*0.3);
});
