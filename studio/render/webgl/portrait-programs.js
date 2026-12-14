import {vertex,fragment,aperture} from "./shaders.js";

export function portraitPrograms(gl) {
  function program(frag) {
    const p=gl.createProgram();
    for(const [kind,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,frag]]) {
      const s=gl.createShader(kind);
      gl.shaderSource(s,source);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(p,s);
      gl.deleteShader(s);
    }
    gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    const loc={};
    loc.skinGrid=gl.getUniformLocation(p,"skinGrid");
    for(const key of ["hairSwing","angles","key","camera","heightOffset","shadowPass","pigments[0]","fill","clay","shadows","eyeCenters","eyelid[0]","eyeWidth","gaze","part","lips","lipEdge[0]","noseTip","seed","outfit","hatStyle","beard","freckles"])
      loc[key]=gl.getUniformLocation(p,key);
    return {p,loc};
  }
  const main=program(fragment);
  const depth=program(`#version 300 es
precision highp float;
${aperture}
in vec3 world;
flat in int kind;
out vec4 packedZ;
void main(){
  if(oralOpening()) discard;
  // The shadow target ignores color. For the camera pass, record the
  // winning fragment's linear Z in sixteenths of a model unit.
  float z=floor(world.z*16.+32768.5);
  packedZ=vec4(floor(z/256.),mod(z,256.),float(kind),255.)/255.;
}`);
  return {main,depth};
}
