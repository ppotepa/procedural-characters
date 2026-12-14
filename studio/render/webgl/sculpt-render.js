import { outfits } from "../../core/character/wardrobe.js";
import { meshBuffers } from "./mesh-buffers.js";
import { cameraParameters } from "./camera-projection.js";
import { guideTarget } from "./guide-target.js";
import { portraitPrograms } from "./portrait-programs.js";
import { materialColors } from "./material-colors.js";
import { lightVector, decode } from "../portrait-light.js";
export { cameraParameters } from "./camera-projection.js";

const palette = (person,clay) => materialColors(person,clay).flat().map(decode);

export function renderer(canvas) {
  const gl=canvas.getContext("webgl2",{antialias:true,alpha:true,preserveDrawingBuffer:true});
  if (!gl) throw Error("Ta próba wymaga WebGL 2.");
  const {main,depth}=portraitPrograms(gl);
  let shadowTarget;
  function shadowBuffer() {
    if (shadowTarget) return shadowTarget;
    const map=gl.createTexture(), buffer=gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D,map);
    gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,1024,1024);
    for(const [key,value] of [[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],
      [gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],
      [gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D,key,value);
    gl.bindFramebuffer(gl.FRAMEBUFFER,buffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,map,0);
    gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE) throw Error("Brak bufora cieni");
    shadowTarget={map,buffer};
    return shadowTarget;
  }
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  const meshes=meshBuffers(gl);
  const {parts}=meshes;
  const radians=Math.PI/180;
  const guide=guideTarget(gl,canvas,renderPass);
  function upload(index,mesh) {
    guide.invalidate();
    meshes.upload(index,mesh);
  }
  function draw(person,state) {
    guide.invalidate();
    renderPass(person,state);
  }
  function renderPass(person,state,guideSize=0) {
    const {yaw,pitch,roll,body,azimuth,elevation,clay,fill,shadows,crop,nod,breath,hair}=state;
    const key=lightVector(azimuth,elevation);
    const pigments=palette(person,clay);
    const beardStyle=state.beard==="auto"?(hair?person.beard:null):state.beard;
    const camera=cameraParameters(crop,state.distance);
    const target=!guideSize&&shadows?shadowBuffer():null;
    for(const pass of guideSize?[depth]:shadows?[depth,main]:[main]) {
      const shadow=pass===depth && !guideSize;
      const {p,loc}=pass;
      gl.useProgram(p);
      if(!guideSize) gl.bindFramebuffer(gl.FRAMEBUFFER,shadow?target.buffer:null);
      gl.bindTexture(gl.TEXTURE_2D,shadow?null:target?.map??null);
      gl.viewport(0,0,shadow?1024:guideSize||canvas.width,shadow?1024:guideSize||canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform2fv(loc.hairSwing,state.hairSwing??[0,0]);
      gl.uniform3fv(loc.key,key);
      gl.uniform3fv(loc.camera,camera);
      gl.uniform3fv(loc.skinGrid,parts[1].grid);
      gl.uniform1i(loc.shadowPass,shadow);
      gl.uniform3fv(loc["pigments[0]"],pigments);
      gl.uniform1f(loc.fill,fill);
      gl.uniform1i(loc.clay,clay);
      gl.uniform1i(loc.shadows,shadows);
      gl.uniform4fv(loc.eyeCenters,state.eyeCenters);
      gl.uniform4fv(loc.gaze,state.gaze);
      gl.uniform4fv(loc["eyelid[0]"],state.lids);
      gl.uniform1f(loc.eyeWidth,state.eyeWidth);
      gl.uniform4fv(loc.lips,state.lips);
      gl.uniform4fv(loc["lipEdge[0]"],state.edges);
      gl.uniform4fv(loc.noseTip,state.noseTip);
      gl.uniform1i(loc.beard,({beard:1,goatee:2,stubble:3}[beardStyle]??0));
      gl.uniform1i(loc.hatStyle,({fedora:1,beanie:2,cap:3,bucket:4}[person.hat]??0));
      gl.uniform1i(loc.outfit,outfits[person.outfit]?.shading??0);
      gl.uniform1i(loc.freckles,person.appearance?.freckles??(person.face.miscLine?.id==="freckles1"));
      gl.uniform1f(loc.seed,person.identity.phase);
      if(shadow) {gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.45,1.);}
      else gl.disable(gl.POLYGON_OFFSET_FILL);
      for (let i=0;i<parts.length;i++) {
        const part=parts[i];
        if(!part.count || (i===3 && !hair) || (i===4 && !state.extras)) continue;
        gl.uniform1i(loc.part,i);
        gl.uniform3f(loc.angles,(i?yaw:body)*radians,i?pitch*radians:0,i?roll*radians:0);
        gl.uniform1f(loc.heightOffset,i?nod:breath);
        gl.bindVertexArray(part.vao);
        gl.drawElements(gl.TRIANGLES,part.count,gl.UNSIGNED_INT,0);
      }
    }
  }
  function memoryUsage() {
    return {
      meshBuffers:meshes.byteLength(),
      ...guide.memoryUsage(),
      shadowDepth:shadowTarget ? 1024*1024*3 : 0,
    };
  }
  let disposed=false;
  function dispose() {
    if (disposed) return;
    disposed=true;
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER,null);
    gl.bindTexture(gl.TEXTURE_2D,null);
    gl.useProgram(null);
    meshes.dispose();
    guide.dispose();
    if(shadowTarget) {
      gl.deleteFramebuffer(shadowTarget.buffer);
      gl.deleteTexture(shadowTarget.map);
    }
    shadowTarget=undefined;
    gl.deleteProgram(main.p);
    gl.deleteProgram(depth.p);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
  return {upload,draw,readGuide:guide.read,memoryUsage,dispose};
}
