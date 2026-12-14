import { spectacleFit } from "./portrait-input.js";
import { lightVector, decode } from "./portrait-light.js";
import { LIP_SEGMENTS } from "./sculpt-features.js";
import { materials } from "./sculpt-mesh.js";

// Preserve the original portrait scale on the frontal eye plane at z=110.
// The projection divides by halfFrame * (1 - z / distance).
export function cameraParameters(crop=0, distance=2900) {
  const d=Number.isFinite(distance)?Math.min(4200,Math.max(1200,distance)):2900;
  const halfFrame=(370-145*crop)*(1-110/1700)/(1-110/d);
  return [390-78*crop,halfFrame,d];
}

const vertex = `#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in float surface;
layout(location=3) in float flexibility;
uniform vec2 hairSwing;
uniform vec3 angles;
uniform vec3 key;
uniform vec3 camera;
uniform vec3 skinGrid;
out float restY;
uniform float heightOffset;
uniform bool shadowPass;
out vec3 world, n, projected, local;
flat out int kind;
mat2 turn(float a) { return mat2(cos(a),-sin(a),sin(a),cos(a)); }
vec3 rotate(vec3 v) {
  v.yz=turn(angles.y)*v.yz;
  v.xz=turn(angles.x)*v.xz;
  v.xy=turn(angles.z)*v.xy;
  return v;
}
void main() {
  vec3 source=position, direction=normal;
  if(flexibility>0.) {
    // Keep roots static, attenuate at temples and shoulders. The same
    // transformation is used for both visible and shadow geometry.
    float w=flexibility*(.2+.8*smoothstep(260.,360.,source.y))*
      (1.-smoothstep(484.,545.,source.y));
    mat2 horizontal=turn(w*hairSwing.x);
    mat2 vertical=turn(w*hairSwing.y);
    source.xz=vec2(200.,-10.)+horizontal*(source.xz-vec2(200.,-10.));
    source.yz=vec2(340.,-10.)+vertical*(source.yz-vec2(340.,-10.));
    direction.xz=horizontal*direction.xz;
    direction.yz=vertical*direction.yz;
  }
  vec3 p=rotate(source-vec3(200.,418.,0.))+vec3(0.,418.+heightOffset,0.);
  if(flexibility>0. && p.y>490.) {
    // Conservatively bend distal locks away from the collar ring (y=526)
    // after pitch, yaw and roll. The shoulders slope down with radius.
    float limit=511.+.27*max(length(p.xz)-102.,0.);
    float d=p.y-limit;
    float bend=max(d,0.)+pow(max(12.-abs(d),0.),2.)/48.;
    p.y-=bend;
    p.xz+=normalize(p.xz+vec2(.001,0.))*bend*.36;
  }
  n=rotate(direction);
  kind=int(surface);
  local=position;
  // The head grid keeps its vertex IDs as the mandible moves. A row is
  // constant in rest-space Y, and the hinge leaves X unchanged.
  restY=skinGrid.y+float(gl_VertexID/int(skinGrid.x))*skinGrid.z;
  world=p;
  vec3 h=normalize(cross(vec3(0.,1.,0.),key));
  vec3 v=cross(key,h);
  vec3 q=p-vec3(0.,400.,0.);
  projected=vec3(dot(h,q),dot(v,q),-dot(key,q))/vec3(520.,520.,680.);
  float w=1.-p.z/camera.z;
  gl_Position=shadowPass?vec4(projected,1.):vec4(p.x/camera.y,(camera.x-p.y)/camera.y,-p.z/900.,w);
}`;

// Use the very same samples as the two inner edges of the lip meshes.
// The view, shadow and facial-hair passes all interpolate the same segment.
const aperture = `
uniform int part;
uniform vec4 lips;
uniform vec4 lipEdge[${LIP_SEGMENTS+1}];
in vec3 local;
vec4 lipAt(float x) {
  float i=clamp(.5+(x-200.)/(2.*lips.x),0.,1.)*float(${LIP_SEGMENTS});
  int k=min(int(i),${LIP_SEGMENTS-1});
  return mix(lipEdge[k],lipEdge[k+1],i-float(k));
}
bool oralOpening(){
  if(part!=1 || local.z<=45. || abs(local.x-200.)>=lips.x || lips.z-lips.y<.5) return false;
  vec2 edge=lipAt(local.x).xy;
  return local.y>edge.x && local.y<edge.y;
}
`;
const fragment = `#version 300 es
precision highp float;
precision highp sampler2DShadow;
uniform sampler2DShadow shadowMap;
uniform vec3 key;
uniform vec3 camera;
uniform vec3 pigments[${materials.length}];
uniform float fill;
uniform bool clay, shadows;
uniform vec4 eyeCenters;
uniform vec4 gaze;
uniform vec4 eyelid[17];
uniform float eyeWidth;
uniform vec4 noseTip;
uniform int beard, outfit, hatStyle;
${aperture}
uniform float seed;
uniform bool freckles;
in float restY;
in vec3 world, n, projected;
flat in int kind;
out vec4 outColor;
float hash2(vec2 uv) {
  vec3 p=fract(vec3(uv.xyx)*vec3(.1031,.1030,.0973)+seed);
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
float valueNoise(vec2 p) {
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash2(i),hash2(i+vec2(1.,0.)),f.x),
             mix(hash2(i+vec2(0.,1.)),hash2(i+1.),f.x),f.y)-.5;
}
float visibility(float cosine) {
  vec3 p=projected*.5+.5;
  if(!shadows || any(lessThan(p,vec3(0.))) || any(greaterThan(p,vec3(1.)))) return 1.;
  float lit=0.;
  float bias=.0008+.0025*(1.-cosine);
  for(int x=-2;x<=2;x++) for(int y=-2;y<=2;y++){
    lit+=texture(shadowMap,vec3(p.xy+vec2(x,y)*.00115,p.z-bias));
  }
  return lit/25.;
}
void main(){
  if(oralOpening()) discard;
  vec3 V=normalize(vec3(0.,camera.x,camera.z)-world);
  vec3 N=normalize(n+vec3(0.,0.,.000001));
  if(dot(N,V)<0.) N=-N;
  float ndl=dot(N,key);
  float exposed=visibility(max(0.,ndl));
  float wrapped=max(0.,(ndl+.105)/1.105);
  float diff=wrapped*(.10+.90*exposed);
  float sky=.5-.5*N.y;
  vec3 albedo=pigments[kind];
  vec3 ambient=vec3(.76,.87,1.)*fill*(.52+.58*sky);
  vec3 direct=vec3(1.075,1.035,.985)*diff;
  vec3 bounce=vec3(.115,.076,.056)*max(0.,N.y);
  float fresnel=pow(1.-clamp(dot(N,V),0.,1.),3.);
  vec3 rimLight=normalize(vec3(-key.x,-.4,-.54));
  float rim=max(dot(N,rimLight),0.)*fresnel;
  vec3 H=normalize(V+key);
  bool eye=kind>=1 && kind<=3;
  float gloss=clay ? .034 : eye ? .06 : kind==7 ? .014 : kind==14 ? .035 : .043;
  float spec=clamp(dot(H,N),0.,1.);
  float shine=pow(spec,clay ? 27. : eye ? 105. : 36.)*gloss*exposed;
  // Fade fine detail before the projected samples become subpixel.
  float detail=1.-smoothstep(.85,3.8,length(fwidth(local)));
  vec2 center=local.x<200.?eyeCenters.xy:eyeCenters.zw;
  vec2 delta=local.xy-center;
  if(kind==0 && part==0) {
    // Limit indirect sky light at the junction between jaw and throat.
    ambient*=.58+.42*smoothstep(435.,548.,local.y);
  }
  if(kind==0 && !clay) {
    // Broaden the red response at grazing incidence. This approximates a
    // warm terminator without extending the cast-shadow visibility test.
    float wrap=max(0.,(ndl+.42)/1.42)-wrapped;
    direct+=vec3(.39,.119,.065)*wrap*(.29+.71*exposed);
    // Approximate soft red spill at a cast-shadow boundary and diffuse
    // skylight in the half-tone. Retain the silhouette of the nose shadow.
    float penumbra=4.*exposed*(1.-exposed)*max(ndl,0.);
    direct+=vec3(.105,.058,.042)*penumbra;
    ambient+=vec3(.063,.056,.055)*(1.-.52*diff)*sqrt(fill);
    shine*=.46;
  }
  if(kind==0 && part!=0 && local.z>-32.) {
    vec2 d=(delta-vec2(0.,-4.))/vec2(37.,20.);
    float socket=exp(-dot(d,d));
    albedo*=1.-.24*socket;
    if(!clay) {
      float front=smoothstep(-32.,35.,local.z);
      float ear=part==2?smoothstep(103.,126.,abs(local.x-200.)):0.;
      vec2 c=(delta-vec2(sign(local.x-200.)*10.,46.))/vec2(47.,32.);
      float flush=front*exp(-dot(c,c));
      vec2 nose=(local.xy-noseTip.xy)/vec2(22.*noseTip.z,20.);
      float tip=exp(-dot(nose,nose));
      vec2 bridge=(local.xy-noseTip.xy+vec2(0.,34.))/vec2(17.,41.);
      vec2 forehead=(local.xy-vec2(200.,250.))/vec2(74.,49.);
      float oil=clamp(tip+.57*exp(-dot(bridge,bridge))+.52*exp(-dot(forehead,forehead)),0.,1.);
      // Use undeformed rows for the face. Avoid a hard left/right boundary
      // in the noise at the nose and avoid a screen-space grain overlay.
      vec2 uv=vec2(local.x+.21*local.z,part==1?restY:local.y);
      float mottling=valueNoise(uv*.088);
      float pores=(hash2(floor(uv*1.26))-.5)*detail;
      // Cool the thin skin under the eyes and warm the malar ridge.
      vec2 trough=(delta-vec2(0.,15.))/vec2(27.,9.);
      albedo*=1.-vec3(.118,.108,.045)*exp(-dot(trough,trough))*front;
      float blood=.64*flush+.67*tip+.93*ear+.45*socket;
      albedo*=vec3(.995,1.01,1.025)+blood*vec3(.072,-.132,-.068)
        +mottling*vec3(.037,.068,.071)+pores*.059;
      vec2 underLip=(local.xy-vec2(200.,lips.z+13.))/vec2(30.,9.);
      albedo*=1.-.105*exp(-dot(underLip,underLip));
      // A broad skin lobe and tighter, wetter reflection over the T-zone.
      float polish=clamp(oil+.12*mottling+.11*pores,0.,1.);
      float highlight=.019*pow(spec,14.)+(.012+.054*polish)*pow(spec,40.+55.*polish);
      shine=mix(shine,highlight*exposed*(1.+pores*.33),front);
      float thin=.76*ear+.38*tip;
      bounce+=vec3(.145,.029,.015)*thin*smoothstep(-.05,.82,-ndl)*(.45+.55*exposed);
      if(freckles && flush>.05) {
        vec2 uv=local.xy/7.;
        vec2 cell=floor(uv);
        float density=hash2(cell);
        vec2 spot=vec2(hash2(cell+17.),hash2(cell+32.))*.54+.23;
        float d=distance(fract(uv),spot);
        albedo*=1.-.33*(1.-smoothstep(.055,.25,d))*smoothstep(.46,.78,density)*flush;
      }
      if(beard>0 && part==1 && restY>290.) {
        float sx=local.x-200., x=abs(sx), y=local.y;
        // Signed distance to the external vermilion band in posed space.
        // Outside each corner the clamped end sample gives a rounded margin.
        vec4 rim=lipAt(local.x);
        float above=rim.z-y,below=y-rim.w;
        float clearance=length(max(vec2(x-lips.x,max(above,below)),vec2(0.)));
        float margin=smoothstep(.8,4.2,clearance);
        // Use angular distance around the jaw so stubble does not stretch
        // into horizontal stripes when viewed from the side.
        vec2 uv=vec2(128.*atan(sx,max(1.,local.z+28.)),restY);
        float patchiness=valueNoise(uv*.047);
        float tuft=valueNoise(uv*.194);
        float fleck=hash2(floor(mat2(.83,.56,-.56,.83)*uv*1.17))-.5;
        float irregular=patchiness*14.+tuft*6.+fleck*3.;
        float edge=437.-.0045*x*x-.000000106*x*x*x*x;
        float jaw=smoothstep(-14.,14.,restY-edge+irregular);
        // Thin out below the lip, preserving a small tuft at the midline.
        float hollow=smoothstep(6.,21.,x)*(1.-smoothstep(26.,52.,x));
        jaw*=1.-.77*hollow*(1.-smoothstep(1.,22.,below));
        if(beard==2) {
          float taper=1.-smoothstep(428.,485.,restY);
          jaw*=1.-smoothstep(19.,44.,x-18.*taper+irregular*.65);
        }
        // A short paired moustache follows the upper vermilion. The nasal
        // exclusion also limits cheek hair on wide vowels and raised smiles.
        float nasal=abs(local.x-noseTip.x)/noseTip.z;
        float base=19.*noseTip.w-7.*smoothstep(15.,29.,nasal);
        float guard=max(y-noseTip.y-base,nasal-26.);
        float moustache=smoothstep(0.,3.2,above)*
          (1.-smoothstep(11.,23.,above+irregular*.46))*
          (1.-smoothstep(.65,1.13,x/max(23.,lips.x)+tuft*.08))*
          (.69+.31*smoothstep(0.,8.,x));
        float sideburn=smoothstep(92.,120.,x)*smoothstep(300.,331.,restY);
        if(beard!=2) jaw=max(jaw,sideburn);
        float coverage=max(moustache,jaw)*margin*smoothstep(0.,3.5,guard+tuft*1.6)*
          smoothstep(-30.,7.,local.z)*smoothstep(290.,340.,restY);
        float density=beard==3?.38:beard==2?.87:.93;
        float alpha=coverage*clamp(density*(1.+.26*patchiness+.27*tuft+.25*fleck),0.,1.);
        vec3 pigment=pigments[14]*(1.+.28*tuft+.49*fleck);
        albedo=mix(albedo,pigment,alpha);
        shine*=1.-.66*alpha;
      }
    }
  }
  if(kind==17 && !clay) {
    // Invert the tilted nasal opening parameterization from addFeatures.
    // The thin alar rim merges with the surrounding skin at the perimeter.
    vec2 p=(local.xy-noseTip.xy)/noseTip.zw;
    float u=(abs(p.x)-12.)/6.6;
    float v=(p.y-14.+1.4*u)/3.1;
    float edge=smoothstep(.48,1.,length(vec2(u,v)));
    albedo=mix(albedo,pigments[0]*vec3(1.,.86,.8),.87*edge);
    shine*=.06+.33*edge;
  }
  if((kind==9||kind==10)&&!clay) {
    vec4 rim=lipAt(local.x);
    float travel=kind==9?(rim.x-local.y)/max(.1,rim.x-rim.z):(local.y-rim.y)/max(.1,rim.w-rim.y);
    float moist=1.-smoothstep(.22,.96,travel);
    float groove=valueNoise(vec2(local.x*.78,travel*1.7))*detail;
    albedo*=.99+.09*groove;
    albedo=mix(albedo,pigments[0],.36*smoothstep(.72,1.,travel));
    shine=(.017*pow(spec,20.)+(.02+.065*moist)*pow(spec,95.))*
      exposed*(kind==10?1.:.60)*(1.+groove*.48);
    float seam=abs(local.y-.5*(rim.x+rim.y));
    float contact=(1.-smoothstep(.15,2.1,seam))*(1.-smoothstep(.2,3.,rim.y-rim.x));
    albedo*=1.-.76*contact;
    shine*=1.-contact;
  }
  if(kind==4&&!clay) {
    float fiber=valueNoise(vec2(local.x+sign(local.x-200.)*local.y*.57,local.y*.21));
    albedo*=1.+.41*fiber*detail;
    shine*=.39;
  }
  if(kind==5&&!clay) {
    // Crease strips include the upper lash line and the softer lid fold.
    float fold=1.-smoothstep(-17.,-10.,delta.y);
    albedo=mix(albedo,pigments[0],.085+.30*fold);
    shine*=.28;
  }
  if(kind==12 && !clay) {
    float x=abs(local.x-200.);
    vec4 gum=lipAt(local.x);
    float cavity=min(local.y-gum.x,gum.y-local.y);
    albedo*=.94*(1.-.47*smoothstep(12.,38.,x))*(.48+.52*smoothstep(0.,6.,cavity));
    shine*=.36;
  }
  if(kind==7 && !clay) {
    float seamY=local.y-.083*local.z+.00018*(local.x-200.)*(local.x-200.);
    if(outfit==1) albedo=mix(albedo,pigments[8],smoothstep(.39,.55,cos(seamY*.156)));
    if(outfit==2) albedo*=1.-.45*(1.-smoothstep(1.7,3.8,abs(local.x-200.)));
    if(outfit==3) albedo*=.92+.045*cos(local.x*.85+3.*sin(local.y*.045));
    albedo*=.975+.05*hash2(floor(local.xy*.85));
  }
  if(kind==16 && !clay) {
    albedo*=.97+.06*hash2(floor(local.xy*1.1));
    float a=atan(local.x-200.,local.z+9.);
    if(hatStyle==1) albedo*=1.-.72*smoothstep(169.,172.,local.y)*(1.-smoothstep(198.,200.,local.y));
    if(hatStyle==2) albedo*=.91+.12*sin(89.*a+sin(local.y*.08));
    if(hatStyle==3&&local.y<206.) albedo*=1.-.31*pow(abs(cos(a*3.)),240.);
    if(hatStyle==4) albedo*=1.-.32*smoothstep(157.,159.,local.y)*(1.-smoothstep(178.,180.,local.y));
  }
  if(kind==14 && !clay) {
    // Break up highlights at two scales without a repeating comb pattern.
    vec2 uv=local.xy+local.z*vec2(.51,-.24);
    float clump=valueNoise(uv*.052);
    float strand=valueNoise(vec2(uv.x*.57+clump*3.,uv.y*.095));
    albedo*=1.+.30*clump+.23*strand*detail;
    shine=(.009*pow(spec,11.)+.022*pow(spec,52.))*exposed*
      (1.+.32*clump+.42*strand*detail);
    rim*=.67;
  }
  if(eye && !clay) {
    vec2 offset=local.x<200.?gaze.xy:gaze.zw;
    vec2 iris=delta-offset;
    float r=length(iris);
    float lateral=clamp(delta.x*sign(local.x-200.)/eyeWidth,-1.,1.);
    float index=(lateral+1.)*8.;
    int j=min(15,int(index));
    vec4 bounds=mix(eyelid[j],eyelid[j+1],index-float(j));
    vec2 opening=local.x<200.?bounds.xy:bounds.zw;
    float contact=smoothstep(-1.,9.,local.y-opening.x);
    float meniscus=1.-smoothstep(0.,1.4,abs(opening.y-local.y));
    if(kind==1) {
      float corner=smoothstep(.33,1.,abs(lateral));
      albedo*=mix(vec3(.94,.97,1.),vec3(.8,.66,.61),corner);
    }
    if(kind==2) {
      vec2 ray=iris/max(.1,r);
      float fibers=valueNoise(ray*17.+r*.12);
      albedo*=(.84+.42*fibers*detail+.37*smoothstep(-5.,8.,iris.y))*
        (1.-.47*smoothstep(9.,12.4,r));
      albedo*=1.-.25*(1.-smoothstep(6.,7.8,r));
    }
    albedo*=.54+.43*contact;
    vec2 spot=iris-vec2(5.5*key.x,4.5*key.y-1.45);
    float d2=dot(spot,spot);
    shine=(.035*pow(spec,52.)+.14*pow(spec,410.))*exposed;
    shine+=(.36+.64*exposed)*(.76*exp(-d2*.25)+.06*exp(-d2*.045));
    shine*=.44+.56*contact;
    shine+=.11*meniscus*contact*exposed*(1.-abs(lateral));
    rim*=.32;
  }
  vec3 color=albedo*(ambient+direct+bounce)+vec3(shine)+vec3(.37,.45,.53)*rim*.44;
  if(!clay && kind==0) {
    // Scale all channels together at the shoulder to preserve skin hue.
    float peak=max(color.r,max(color.g,color.b));
    float high=max(0.,peak-.76);
    color*=(peak-high+high/(1.+high/.24))/max(peak,.00001);
  }
  // The drawing buffer expects display-referred sRGB.
  color=max(color,vec3(0.));
  outColor=vec4(mix(12.92*color,1.055*pow(color,vec3(1./2.4))-.055,
    greaterThan(color,vec3(.0031308))),1.);
}`;

function palette(person, clay) {
  const colors = {
    skin:person.skin, sclera:"#d5cec2", iris:person.irisColor, pupil:"#211a1b", brow:person.hairColor,
    crease:"#55322c",wet:"#b97768",fabric:person.top,trim:person.accent,upper:"#96564d",
    lower:"#bf776b",mouth:"#391d25",teeth:"#eee4d3",tongue:"#a85b5f",hair:person.hairColor,
    frame:spectacleFit(person).ink,hat:person.hatColor,nostril:"#52332e",
  };
  return materials.flatMap(name=>{
    const hex = clay ? ["nostril","mouth"].includes(name)?"#706d69":"#c4c0b9" : colors[name] || "#8f7461";
    return hex.slice(1).match(/../g).map((channel,i)=>{
      const tone=parseInt(channel,16)/255;
      return decode(!clay && (name==="upper" || name==="lower")
        ? tone*.62 + parseInt(person.skin.slice(1+i*2,3+i*2),16)/255*.38 : tone);
    });
  });
}

export function renderer(canvas) {
  const gl=canvas.getContext("webgl2",{antialias:true,alpha:true,preserveDrawingBuffer:true});
  if (!gl) throw Error("Ta próba wymaga WebGL 2.");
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
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  const parts=["bust","head","features","hair","extras"].map(()=>{
    const vao=gl.createVertexArray(),vb=gl.createBuffer(),ib=gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,vb);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);
    for(let i=0;i<3;i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,i===2?1:3,gl.FLOAT,false,28,i*12);
    }
    return {vao,vb,ib,count:0};
  });
  const radians=Math.PI/180;
  // Allocate on demand at sprite resolution. WebGL cannot read depth
  // directly from the antialiased default framebuffer.
  let guide;
  function guideBuffer(size) {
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
  function upload(index,mesh) {
    const part=parts[index];
    if(index===1) part.grid=mesh.skinGrid;
    gl.bindVertexArray(part.vao);
    if(index===3) {
      part.weights??=gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER,part.weights);
      gl.bufferData(gl.ARRAY_BUFFER,mesh.flexibility,gl.STATIC_DRAW);
      gl.enableVertexAttribArray(3);
      gl.vertexAttribPointer(3,1,gl.FLOAT,false,0,0);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,part.vb);
    gl.bufferData(gl.ARRAY_BUFFER,mesh.vertices,gl.DYNAMIC_DRAW);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.DYNAMIC_DRAW);
    part.count=mesh.indices.length;
  }
  function draw(person,state,guideSize=0) {
    const {yaw,pitch,roll,body,azimuth,elevation,clay,fill,shadows,crop,nod,breath,hair}=state;
    const key=lightVector(azimuth,elevation);
    const pigments=palette(person,clay);
    const beardStyle=state.beard==="auto"?(hair?person.beard:null):state.beard;
    const camera=cameraParameters(crop,state.distance);
    for(const pass of guideSize?[depth]:shadows?[depth,main]:[main]) {
      const shadow=pass===depth && !guideSize;
      const {p,loc}=pass;
      gl.useProgram(p);
      if(guideSize) guideBuffer(guideSize);
      else gl.bindFramebuffer(gl.FRAMEBUFFER,shadow?buffer:null);
      gl.bindTexture(gl.TEXTURE_2D,shadow?null:map);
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
      gl.uniform1i(loc.outfit,({stripes:1,zip:2,sweater:3}[person.outfit]??0));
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
  function readGuide(person,state,size,samples=1) {
    try {
      const side=size*samples;
      draw(person,state,side);
      const {bytes}=guide;
      gl.readPixels(0,0,side,side,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
      // Odd supersampling keeps the Z sample at the original pixel center.
      const mid=samples>>1;
      const depth=new Float32Array(size*size);
      for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
        const i=(((size-1-y)*samples+mid)*side+x*samples+mid)*4;
        depth[y*size+x]=bytes[i+3]?(bytes[i]*256+bytes[i+1]-32768)/16:NaN;
      }
      const kinds=new Uint8Array(side*side);
      for(let y=0;y<side;y++) for(let x=0;x<side;x++)
        kinds[y*side+x]=bytes[((side-1-y)*side+x)*4+2];
      return {depth,kinds};
    } finally {
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.viewport(0,0,canvas.width,canvas.height);
    }
  }
  return {upload,draw,readGuide};
}
