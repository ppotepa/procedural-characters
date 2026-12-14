import test from "node:test";
import assert from "node:assert/strict";
import {materials} from "./render/webgl/sculpt-mesh.js";
import {featureMap,sampleCount} from "./core/pixel/features.js";
import {stabilize} from "./core/pixel/stabilize.js";
import {processPixels,palettes} from "./core/pixel/post-pixels.js";
import {fxProfiles} from "./core/pixel/post-profiles.js";

test("thin spectacle rim survives the LCD palette at 64 and 96 pixels",()=>{
  for(const size of [64,96]) {
    const n=sampleCount(size), side=size*n, mid=size>>1;
    const kinds=new Uint8Array(side*side);
    // A subpixel stroke, exactly centered. The two sides of the lens must stay clear.
    for(let y=mid*n;y<(mid+4)*n;y++)kinds[y*side+mid*n+(n>>1)]=materials.indexOf("frame");
    const guide=featureMap(kinds,size,n);
    const data=new Uint8ClampedArray(size*size*4).fill(150);
    for(let i=3;i<data.length;i+=4)data[i]=255;
    const image={width:size,height:size,data};
    const fx=fxProfiles.lcd.fx;
    processPixels(image,fx,undefined,guide);
    const pixel=(x,y)=>"#"+Buffer.from(data.subarray(4*(y*size+x),4*(y*size+x)+3)).toString("hex");
    for(let y=mid;y<mid+4;y++) {
      assert.equal(pixel(mid,y),palettes.handheld[0]);
      assert.notEqual(pixel(mid-1,y),pixel(mid,y));
      assert.notEqual(pixel(mid+1,y),pixel(mid,y));
    }
  }
});

test("features retain palette membership and never draw through alpha",()=>{
  const width=64,n=sampleCount(width);
  const kinds=Uint8Array.from({length:width*width*n*n},(_,i)=>Math.floor(i/n)%materials.length);
  const guide=featureMap(kinds,width,n);
  const original=Uint8ClampedArray.from({length:width*width*4},(_,i)=>i%4===3?(i%8===3?0:255):i%256);
  const render=(fx,map)=>processPixels({width,height:width,data:original.slice()},fx,null,map).data;
  for(const {fx} of Object.values(fxProfiles)) {
    const off={...fx,features:0};
    assert.deepEqual(render(off,guide),render(off));
    const pixels=render(fx,guide);
    for(let p=0;p<pixels.length;p+=8) {
      assert.deepEqual(pixels.subarray(p,p+4),original.subarray(p,p+4));
      if(fx.palette!=="none")assert.ok(palettes[fx.palette].includes("#"+Buffer.from(pixels.subarray(p+4,p+7)).toString("hex")));
    }
  }
});

test("stabilization holds small changes on cloth, releases expression, occlusion and light changes",()=>{
  const reference={raw:new Uint8Array(24).fill(110),printed:new Uint8Array(24).fill(60),
    parts:Uint8Array.of(2,1,2,2,2,0)};
  const source=new Uint8Array(24).fill(120),regions=Uint8Array.of(2,1,3,2,2,0);
  source[12]=225;
  const render=strength=>{
    const output=new Uint8Array(24).fill(95);
    for(let i=3;i<24;i+=4)output[i]=reference.printed[i]=255;
    output[19]=0;
    stabilize(source,output,regions,reference,strength,6);
    return [...output.filter((_,i)=>!(i%4))];
  };
  assert.deepEqual(render(0),[95,95,95,95,95,95]);
  assert.deepEqual(render(20),render(0));
  assert.deepEqual(render(95),[60,95,95,95,95,95]);
});
