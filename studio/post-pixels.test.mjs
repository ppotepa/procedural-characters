import test from "node:test";
import assert from "node:assert/strict";
import { palettes, processPixels } from "./core/pixel/post-pixels.js";
import { fxProfiles } from "./core/pixel/post-profiles.js";
import { patterns } from "./core/pixel/post-patterns.js";

function image(width = 13, height = 11) {
  const data = Uint8ClampedArray.from({ length: width * height * 4 }, (_, i) => (i * 73) % 256);
  return { width, height, data };
}

test("neutral effects preserve every byte and the input buffers", () => {
  const frame = image();
  const original = frame.data;
  const bytes = original.slice();
  assert.equal(processPixels(frame), frame);
  processPixels(frame, { palette: "none", levels: 0, dither: "none", contrast: 0, saturation: 0, alpha: 0 });
  assert.equal(frame.data, original);
  assert.deepEqual(frame.data, bytes);
});

test("alpha cutoff includes the threshold and leaves hidden RGB alone", () => {
  const frame = image(4, 1);
  frame.data.set([10, 20, 30, 0, 40, 50, 60, 127, 70, 80, 90, 128, 100, 110, 120, 255]);
  processPixels(frame, { alpha: 128, contrast: -100 });
  assert.deepEqual([...frame.data], [10, 20, 30, 0, 40, 50, 60, 0, 128, 128, 128, 255, 128, 128, 128, 255]);
});

for (const dither of ["floyd", "atkinson"]) test(dither+" stops at transparent pixels and row edges", () => {
  for (const [width, height] of [[3, 1], [1, 3], [2, 2]]) {
    const frame = image(width, height);
    frame.data.fill(0);
    frame.data.set([120, 120, 120, 255]);
    frame.data.set([126, 126, 126, 255], frame.data.length - 4);
    // For 2x2 the diagonal legitimately receives 1/16 of the first pixel's error.
    if (width === 2) frame.data.set([110, 110, 110, 255], 12);
    processPixels(frame, { levels: 2, dither });
    assert.equal(frame.data.at(-4), 0);
  }
});

for (const dither of ["bayer2", "bayer", "blue", "floyd", "atkinson"]) {
  test(dither + " produces deterministic palette colors after grading", () => {
    for (const [palette, swatches] of Object.entries(palettes)) {
      const fx = { palette, dither, amount: 80, contrast: 25, saturation: -30 };
      const { data } = processPixels(image(), fx);
      assert.deepEqual(data, processPixels(image(), { ...fx, levels: 2 }).data);
      const original = image().data;
      for (let i = 0; i < data.length; i += 4) {
        assert.equal(data[i + 3], original[i + 3]);
        assert.ok(swatches.some(hex => hex.toLowerCase() === "#" + Buffer.from(data.subarray(i, i + 3)).toString("hex")));
      }
    }
  });

  test(dither + " alone uses six levels and respects amount", () => {
    const plain = processPixels(image(), { levels: 6 }).data;
    assert.deepEqual(processPixels(image(), { dither, amount: 0 }).data, plain);
    const { data } = processPixels(image(), { dither, saturation: -100 });
    assert.notDeepEqual(data, processPixels(image(), { levels: 6, saturation: -100 }).data);
    for (let i = 0; i < data.length; i += 4) {
      assert.equal(data[i] % 51, 0);
      assert.equal(data[i], data[i + 1]);
      assert.equal(data[i], data[i + 2]);
    }
  });
}

function flat(width, height, gray) {
  const frame = image(width,height);
  frame.data.fill(gray);
  for (let i=3; i<frame.data.length; i+=4) frame.data[i]=255;
  return frame;
}

test("PSX adds signed offsets before saturating and truncating to 5 bits", () => {
  const fx = { dither:"psx", palette:"retro", levels:2 };
  const frame = flat(4,4,130);
  for(let i=0;i<64;i+=4) {
    frame.data[i+1] = 0;
    frame.data[i+2] = 255;
  }
  const {data} = processPixels(frame,fx);
  assert.deepEqual([...data.filter((_,i)=>!(i%4))], [
    123,132,123,132, 132,132,132,132, 123,132,123,132, 132,132,132,132,
  ]);
  for(let i=0;i<64;i+=4)assert.deepEqual([...data.slice(i+1,i+4)], [0,255,255]);
  assert.ok(processPixels(flat(4,4,130),{...fx,amount:0}).data.every((v,i)=>v===(i%4===3?255:132)));
});

test("threshold maps cover each rank exactly once and only change edited pixels", () => {
  for(const [dither,size] of [["bayer2",2],["bayer",4],["blue",32]]) {
    const ranks = new Set();
    for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
      const t=patterns[dither](x,y);
      assert.equal(t,patterns[dither](x+size,y+size));
      ranks.add(t*size*size-.5);
    }
    for(let i=0;i<size*size;i++)assert.ok(ranks.has(i));
    const fx={palette:"vga",dither};
    const frame=flat(32,32,144);
    frame.data[0]=255;
    assert.deepEqual(processPixels(frame,fx).data.slice(4),processPixels(flat(32,32,144),fx).data.slice(4));
  }
});

test("near-side contours use Z breaks, ignore slopes and never paint the background", () => {
  const width=128;
  const make=()=>{
    const frame=flat(width,3,155);
    frame.data[3]=0;
    return frame;
  };
  const slope=Float32Array.from({length:width*3},(_,i)=>i%width*2);
  const step=slope.map((v,i)=>v+(i%width>=64?100:0));
  const fx={edges:100,depth:true};
  const plain=processPixels(make(),fx).data;
  assert.deepEqual(processPixels(make(),fx,slope).data,plain);
  assert.deepEqual(processPixels(make(),{...fx,depth:false},step).data,plain);
  const ink=processPixels(make(),fx,step).data;
  assert.deepEqual([...ink.slice(0,4)],[155,155,155,0]);
  for(let x=0;x<width;x++)assert.equal(ink[(width+x)*4]<plain[(width+x)*4],x===64);
});

test("warm complexion ramps never pick green or cyan, but teal cloth stays teal", () => {
  for(const palette of ["retro","vga","amiga"]) {
    for(const dither of ["none","bayer2","bayer","blue","floyd","atkinson"]) {
      const frame=flat(256,8,0);
      for(let i=0;i<256*8;i++) {
        const scale=.25+(i%256)/340;
        frame.data.set([246*scale,210*scale,180*scale],4*i);
      }
      const {data}=processPixels(frame,{palette,dither});
      // The darkest Retro ink (#151827) is navy, with G slightly above R.
      for(let i=0;i<data.length;i+=4)assert.ok(data[i]>=data[i+1] || data[i+2]>data[i+1],palette+" "+dither);
    }
    const cloth=flat(1,1,0);
    cloth.data.set([37,104,108]);
    const {data}=processPixels(cloth,{palette});
    assert.ok(data[0]<data[1]);
  }
});

test("profiles give six distinct results, independent of prior frames", () => {
  const render=({fx})=>Buffer.from(processPixels(image(48,48),fx).data).toString("base64");
  const profiles=Object.values(fxProfiles);
  const first=profiles.map(render);
  assert.equal(new Set(first).size,6);
  assert.deepEqual(profiles.reverse().map(render).reverse(),first);
});
