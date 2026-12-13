import { cheekAction } from "./human-expression.js";
import { anatomyFor } from "./human-anatomy.js";

const clamp = t=>Math.min(1,Math.max(0,t));
function smooth(t) {const w=clamp(t);return w*w*(3-2*w);}
function bump(x,width) {const u=x/width;return Math.exp(-u*u);}

// Cross-sections in local head space. Each row specifies elevation,
// half-width, frontal depth, rear depth and the plane of the side contour.
// At the mandible the back curves forward under the chin.
const skull=[
  [95,0,-12,-12,-12],[100,39,33,-59,-12],[118,79,70,-100,-13],
  [150,112,96,-133,-15],[191,132,110,-151,-13],[231,137,116,-155,-12],
  [270,136,116,-154,-10],[307,132,110,-147,-8],[340,136,110,-132,-5],
  [372,132,109,-108,-2],[406,121,112,-78,2],[433,110,111,-46,13],
  [454,96,108,-15,28],[475,76,108,20,50],[492,49,103,54,76],
  [499,27,96,72,84],[502,0,86,86,86],
];

// The mobile tissue blends over a longer vertical span out on the cheeks.
// The inverse depth sampler must start on this same unmoved boundary.
function jawStart(x,seamY) {
  return seamY-21-19*smooth((Math.abs(x-200)-26)/66);
}

// Hinge the mandible around a transverse condylar axis. A short forward
// and downward slide accompanies rotation. Skin blends progressively from
// the upper lip to the chin. Dental surfaces use the full rigid transform.
function jawMotion(amount,seamY) {
  const angle=.17*amount, c=Math.cos(angle), s=Math.sin(angle);
  const pivotY=339, pivotZ=-26;
  function transform([x,y,z],weight=1) {
    const dy=(c-1)*(y-pivotY)+s*(z-pivotZ)+5.4*amount;
    const dz=(c-1)*(z-pivotZ)-s*(y-pivotY)+6.2*amount;
    return [x,y+dy*weight,z+dz*weight];
  }
  function skin(p) {
    const start=jawStart(p[0],seamY);
    if(!amount||p[1]<=start) return p;
    return transform(p,smooth((p[1]-start)/(seamY+27-start)));
  }
  return {transform,skin,angle,pivotY,pivotZ};
}

// Interpolate squared radius toward the chin to close the contour with a
// rounded tangent. Retain the original upper skull and hair attachment.
const squaredWidth=skull.map(([y,w])=>[y,w*w]);
function section(y,k,rows=skull) {
  let i=0;
  while(i<rows.length-2 && y>rows[i+1][0]) i++;
  const a=rows[Math.max(0,i-1)], b=rows[i], c=rows[i+1], d=rows[Math.min(i+2,rows.length-1)];
  const span=c[0]-b[0],t=clamp((y-b[0])/span);
  const m=span*(c[k]-a[k])/(c[0]-a[0]), n=span*(d[k]-b[k])/(d[0]-b[0]);
  return b[k]+t*(m+t*(3*(c[k]-b[k])-2*m-n+t*(2*(b[k]-c[k])+m+n)));
}

export function makeHead(person,pose={}) {
  const anatomy=person.anatomy ?? anatomyFor(person);
  const {jawShape,skullWidth,chinScale,cheekWidth,templeWidth,jawAngle,faceLength,
    noseProjection,midfaceProjection,chinProjection,occiputShape,bridgeSpan,orbitalDepth,
    jawSoftness,bridgeHeight,cheekHeight,cant,delicate,fat,jawWidth,
    eyeHalfSpan,eyeHalfWidth,eyeY,eyeSkew,noseX,noseY,noseWidth,noseLength,noseSize,mouthY,mouthSpan}=anatomy;
  const jaw=clamp((pose.jaw??pose.open??0)/100);
  const smile=Math.max(-1,Math.min(1,(Number(pose.smile)||0)/100));
  const smileLift=Math.max(0,smile);
  const eyes=[-1,1].map(sign=>({sign,x:200+sign*eyeHalfSpan,y:310+1.25*eyeY+sign*eyeSkew}));
  const eyeLine=(eyes[0].y+eyes[1].y)*.5;
  const nose={x:200+noseX,y:370+noseY,width:noseWidth,length:noseLength};
  const mouthHalfWidth=mouthSpan*(eyeHalfSpan+eyeHalfWidth);
  const mouth={x:200,y:427+mouthY+faceLength*.31+noseY*.32,
    scale:2*mouthHalfWidth/(70*1.04)};
  const sideExpressions=[-1,1].map(sign=>cheekAction(pose,sign));
  for(let i=0;i<eyes.length;i++) eyes[i].cheekLift=sideExpressions[i].cheekLift;
  const height=407+faceLength;
  const mandible=jawMotion(jaw,mouth.y);
  const rows=new Map();
  function profile(y) {
    if(rows.has(y)) return rows.get(y);
    const rest=y-faceLength*smooth((y-384)/(height-289));
    const lower=smooth((rest-346)/110), chin=smooth((rest-441)/56);
    let radius=section(rest,1);
    if(rest>433) radius+=smooth((rest-433)/42)*(Math.sqrt(Math.max(0,section(rest,1,squaredWidth)))-radius);
    const width=radius*skullWidth*(1+(jawWidth-1)*lower+chin*(chinScale-1)
      +fat*.15*lower+cheekWidth*bump(rest-365,58)+templeWidth*bump(rest-278,46)
      +jawAngle*bump(rest-397,60)-jawShape*.022*bump(rest-452,39)
      +jawSoftness*smooth((rest-353)/97)+.025*delicate*bump(rest-360,45));
    const front=section(rest,2)+midfaceProjection*bump(rest-354,66)
      +chinProjection*bump(rest-486,23);
    const back=section(rest,3)*(1+occiputShape*bump(rest-232,92));
    const out={width,center:200+cant*lower,front,back,side:section(rest,4)};
    // Gaze and speech supply continuously changing subpixel coordinates.
    if(rows.size>=4096) rows.clear();
    rows.set(y,out);
    return out;
  }

  function relief(x,y) {
    const eye=eyes[x<200?0:1], dx=(x-eye.x)*eye.sign, dy=y-eye.y;
    const sagittalY=y-eyeLine;
    // The brow and root need opposite curvatures along the midline.
    // The orbital rim also turns less abruptly than an elliptical skull.
    const centerLine=x-nose.x;
    const glabella=(4.8+2.6*anatomy.brow)*bump(centerLine,23)*bump(sagittalY+32,20);
    const radix=-(4.25+2.5*anatomy.root)*bump(centerLine,17)*bump(sagittalY+1,19);
    const outside=dx*anatomy.rimSlope*bump(dx,44)*bump(dy+3,38);
    const zygoma=(3.2+2.5*anatomy.arch)*bump(dx-28,34)*bump(dy-36,36);
    const infraorbital=2.15*bump(dx+20,26)*bump(dy-22,22);
    const midface=outside+zygoma+infraorbital;
    const cheekY=dy-43+smile*9;
    const arch=dy+29+(pose.brow??0)*.13+eye.sign*(pose.asym??0)*.10-dx*(pose.worry??0)*.002;
    const orbit=-orbitalDepth*bump(dx,41)*bump(dy,25)+(7-3*delicate)*bump(dx,43)*bump(arch+.007*dx*dx,17)
      +3.5*bump(dx,29)*bump(dy-17,10);
    const cheek=(cheekHeight+smile*4+fat*9+delicate*2)*bump(dx-9,46)*bump(cheekY,42)
      -(1.6-fat*8)*bump(dx-30,37)*bump(cheekY-55,48);
    // Broad zygomatic activation keeps the cheek attached to the orbital and
    // muzzle anatomy. Independent image-side controls avoid a pinched seam.
    const expression=sideExpressions[eye.sign<0?0:1];
    const cheekRaise=(4.8*expression.drive+1.6*expression.cheek)*
      bump(dx-10,40)*bump(dy-46+smile*8,40);
    const cheekLower=2.2*expression.frown*bump(dx-10,39)*bump(dy-44+smile*8,36);
    const temple=-7*bump(dx-49,19)*bump(dy+35,47);
    const a=(x-nose.x)/nose.width, b=(y-nose.y)/nose.length;
    // Let the bridge widen into the tip and paired alae without a crease
    // where the nasal axis crosses the tip.
    const bridgeWidth=bridgeSpan+3.6*bump(b+3,28);
    const bridge=.89*bridgeHeight*noseProjection*bump(a,bridgeWidth)*bump(b+21,41)*(.63+.37*smooth((sagittalY+5)/26));
    const tip=(21+5*noseSize)*nose.length*noseProjection*bump(a,21+2*fat)*bump(b-1,17.9);
    const wings=12.8*(bump(a-20,12)+bump(a+20,12))*bump(b-9,13)
      -1.5*bump(Math.abs(a)-31,7)*bump(b-11,14);
    const columella=6*bump(a,9.5)*bump(b-15,11)-4*bump(Math.abs(a)-12,5.5)*bump(b-15,5);
    const mx=x-mouth.x,my=y-mouth.y;
    const muzzle=11.8*bump(mx,65)*bump(my+6,38)-1.2*bump(mx,26)*bump(my+33,9);
    const philtrum=(.85*bump(Math.abs(mx)-6.3,5.3)-.69*bump(mx,6))*bump(my+22,13);
    const chin=(11-3*delicate)*bump(mx,43)*bump(my-45-faceLength*.4,23)-3*bump(mx,32)*bump(my-23,11);
    const fold=-(.45+2.7*smileLift)*bump(Math.abs(mx)-(30+.49*(my+40)),9)*bump(my+20,22);
    // Paired glabellar furrows compress under a frown. Smile creases fan
    // out at the external canthus as the cheek rises against the lower lid.
    const tension=Math.max(0,-(pose.worry??0)/75);
    const furrow=-1.85*tension*bump(Math.abs(mx)-8+.15*(dy+40),3.7)*bump(dy+43,19);
    const creases=-1.1*smileLift*bump(dx-39,11)*
      (bump(dy-.32*(dx-31),2.3)+bump(dy+.24*(dx-31)+3,2.1));
    const lowerLid=-.96*bump(dx+4,26)*bump(dy-21+.009*dx*dx+5*smileLift,4.7);
    const corner=-2.2*smileLift*bump(Math.abs(mx)-mouthHalfWidth,8)*bump(my+smileLift*14,9);
    const cornerLift=(expression.corner>=0?4.2*expression.corner:2.5*expression.corner)*
      bump(mx-eye.sign*35*mouth.scale/1.32,16)*bump(my+3,18);
    const bilateral=(midface+orbit+cheek+cheekRaise-cheekLower+temple+creases+lowerLid+cornerLift)*smooth(Math.abs(mx)/30);
    return bilateral+glabella+radix+bridge+tip+wings+columella+muzzle+philtrum+chin+fold
      +furrow+corner;
  }
  function frontZ(row,x,y,c) {
    return row.side+(row.front-row.side)*Math.pow(c,.78) +
      relief(x,y)*smooth(c*1.6)*smooth(row.width/40);
  }
  function point(u,v) {
    const y=95+v*height,row=profile(y);
    const t=2*u-1, a=Math.PI*(.32*t+.68*t*t*t);
    const c=Math.cos(a),x=row.center+row.width*Math.sin(a);
    const z=c>0?frontZ(row,x,y,c):row.side+(row.side-row.back)*c;
    return mandible.skin([x,y,z]);
  }
  function restDepth(x,y) {
    const row=profile(y);
    const s=(x-row.center)/Math.max(row.width,.001);
    return frontZ(row,x,y,Math.sqrt(Math.max(0,1-s*s)));
  }
  // Invert the deformed frontal strip so that anatomy attached at a
  // requested screen-row in local head space stays flush with the skin.
  function depth(x,y) {
    const start=jawStart(x,mouth.y);
    if(!jaw || y<=start) return restDepth(x,y);
    let hi=y, lo=Math.max(start,y-jaw*40);
    let low=mandible.skin([x,lo,restDepth(x,lo)]);
    let high=mandible.skin([x,hi,restDepth(x,hi)]);
    if(low[1]>=y) return low[2];
    if(high[1]<=y) return high[2];
    // Near a narrow jawline the projected rows bunch up at full opening.
    for(let i=0;i<16;i++) {
      const t=(y-low[1])/(high[1]-low[1]);
      const row=lo+t*(hi-lo);
      const sample=mandible.skin([x,row,restDepth(x,row)]);
      if(Math.abs(sample[1]-y)<.003) return sample[2];
      if(sample[1]<y) {lo=row;low=sample;}
      else {hi=row;high=sample;}
    }
    return low[2]+(high[2]-low[2])*(y-low[1])/(high[1]-low[1]);
  }
  let cachedRestLandmarks;
  function makeRestLandmarks() {
    // Landmark data is identity/rest geometry even if a caller asks from an
    // animated head. Construct lazily so speech and gaze never pay this cost.
    const restHead=makeHead(person,{});
    const {nose,mouth,eyes,profile,depth}=restHead;
    const eyeY=(eyes[0].y+eyes[1].y)*.5;
    const bottom=restHead.point(.5,1);
    function peak(start,end,score) {
      let best=-Infinity,at=start;
      for(let j=0;j<=64;j++) {
        const y=start+(end-start)*j/64,value=score(y);
        if(value>best) { best=value; at=y; }
      }
      return at;
    }
    const ridge=y=>depth(nose.x,y);
    const root=peak(eyeY-15,eyeY+18,y=>-ridge(y));
    const tip=peak(nose.y-15*nose.length,nose.y+12*nose.length,ridge);
    const base=nose.y+22*nose.length;
    const chin=peak(mouth.y+24,bottom[1],y=>depth(profile(y).center,y));
    function extent(start,end) {
      function side(sign) {
        const y=peak(start,end,h=>profile(h).width+sign*profile(h).center);
        const row=profile(y);
        return {point:[row.center+sign*row.width,y,row.side]};
      }
      return {left:side(1),right:side(-1)};
    }
    // Rest-space proxies. Use the actual nasal axis and the local chin
    // midline so asymmetric heads do not inherit a fictional X=200 ridge.
    return {
      noseRoot:[nose.x,root,ridge(root)],
      noseTip:[nose.x,tip,ridge(tip)],
      noseBase:[nose.x,base,ridge(base)],
      chinFront:[profile(chin).center,chin,depth(profile(chin).center,chin)],
      chinBottom:bottom,
      cheekExtrema:extent(eyeY+12,base),
      jawExtrema:extent(mouth.y,chin),
    };
  }
  return {point,depth,restDepth,jaw:mandible,eyes,nose,mouth,profile,
    get restLandmarks() { return cachedRestLandmarks ??= makeRestLandmarks(); }};
}
