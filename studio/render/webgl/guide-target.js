import { decodeGuide } from "./decode-guide.js";

export function guideTarget(gl, canvas, renderGuide) {
  // Allocate on demand at sprite resolution. WebGL cannot read depth
  // directly from the antialiased default framebuffer.
  let guide, guideReadback;
  function bind(size) {
    guide??={buffer:gl.createFramebuffer(),color:gl.createRenderbuffer(),z:gl.createRenderbuffer()};
    gl.bindFramebuffer(gl.FRAMEBUFFER,guide.buffer);
    if(guide.size===size) return;
    for(const [target,format,attachment] of [
      [guide.color,gl.RGBA8,gl.COLOR_ATTACHMENT0],[guide.z,gl.DEPTH_COMPONENT24,gl.DEPTH_ATTACHMENT]
    ]) {
      gl.bindRenderbuffer(gl.RENDERBUFFER,target);
      gl.renderbufferStorage(gl.RENDERBUFFER,format,size,size);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER,attachment,gl.RENDERBUFFER,target);
    }
    gl.bindRenderbuffer(gl.RENDERBUFFER,null);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE) throw Error("Brak bufora głębi FX");
    guide.size=size;
    guide.bytes=new Uint8Array(size*size*4);
  }
  function read(person,state,size,samples=1,{depth:wantDepth=true,kinds:wantKinds=true}={}) {
    try {
      const side=size*samples;
      // One packed readback per draw and physical guide size. Decode each
      // requested plane into an independent array owned by the caller.
      if (!guideReadback || guideReadback.state!==state || guideReadback.person!==person || guideReadback.side!==side) {
        guideReadback=undefined;
        bind(side);
        renderGuide(person,state,side);
        gl.readPixels(0,0,side,side,gl.RGBA,gl.UNSIGNED_BYTE,guide.bytes);
        guideReadback={person,state,side};
      }
      return decodeGuide(guide.bytes,size,samples,wantDepth,wantKinds);
    } finally {
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.viewport(0,0,canvas.width,canvas.height);
    }
  }
  return {
    read,
    invalidate() { guideReadback=undefined; },
    memoryUsage() {
      const pixels=(guide?.size??0)**2;
      return {guideColor:pixels*4,guideDepth:pixels*3,cpuReadback:guide?.bytes.byteLength??0};
    },
    dispose() {
      if(guide) {
        gl.deleteFramebuffer(guide.buffer);
        gl.deleteRenderbuffer(guide.color);
        gl.deleteRenderbuffer(guide.z);
      }
      guide=guideReadback=undefined;
    },
  };
}
