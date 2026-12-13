import { randomSource } from "./portrait-identity.js";

const tau=2*Math.PI;
const mix=(a,b,t)=>a+(b-a)*t;
const bump=(x,w)=>Math.exp(-x*x/(w*w));
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>{
  const length=Math.hypot(...a)||1;
  return a.map(x=>x/length);
};

// Sample a centreline once, transporting the cross section along the guide.
// The first ring collapses to a scalp point. The fourth coordinate is a
// static influence for later motion, never an offset to the rest mesh.
function strand(mesh,guide,width,depth,weight,phase,rows=20,cols=10) {
  const path=Array.from({length:rows+1},(_,i)=>guide(i/rows));
  let axis;
  const rings=path.map((p,i)=>{
    const a=path[Math.max(i-1,0)], b=path[Math.min(i+1,rows)];
    const along=unit([b[0]-a[0],b[1]-a[1],b[2]-a[2]]);
    if(!axis) {
      const normal=unit([p[0]-200,Math.min(p[1]-217,0),p[2]+10]);
      axis=Math.abs(normal.reduce((sum,n,k)=>sum+n*along[k],0))>.96
        ? (Math.abs(along[1])<.9?[0,1,0]:[1,0,0]) : normal;
    }
    const across=unit(cross(along,axis));
    axis=cross(across,along);
    return {p,across,normal:axis};
  });
  mesh.grid("hair",cols,rows,(u,t)=>{
    const {p,across,normal}=rings[Math.round(t*rows)];
    const angle=tau*u;
    const taper=smooth(t/.23)*(1-smooth((t-.58)/.42))**.45;
    const size=taper*(1+.07*Math.cos(4*angle+phase+4*t));
    const a=size*width*Math.cos(angle), b=size*depth*Math.sin(angle);
    const point=p.map((v,k)=>v+a*across[k]+b*normal[k]);
    point.push(weight*smooth((t-.35)/.65));
    return point;
  });
}

// Root rows sit just inside each brim or cuff. Longer lengths emerge only
// below the overhang. No dome or elevated parting is generated inside hats.
const cuff={beanie:228,cap:203,beret:205,bucket:183,flatcap:205,fedora:202};

export function addHair(mesh,head,person,underHat=false) {
  const rand=randomSource("hair3d/"+person.identity.phase);
  const cut=person.appearance?.cut??person.cut??person.hair;
  const curls=cut==="curls",buzz=cut==="buzz", tied=cut==="ponytail"||cut==="bun";
  const hanging=["bob","long","waves"].includes(cut);
  const hat=underHat?(person.hat||"cap"):null;
  const start=hat?(cuff[hat]??205):95;
  const clear=hat==="bucket"?253:hat?start+20:95;
  const initial=rand()*tau, initialSide=rand()>.5?1:-1;
  const phase=person.appearance?.hairPhase??initial, sign=person.appearance?.partSide??initialSide;
  const part=sign*((cut==="sidepart"?.45:.06)+rand()*.41);
  const lift=(.78+rand()*.43)*({buzz:4,curls:26,pixie:17,crop:12,sidepart:23,
    waves:21,bob:19,long:16,bun:11,ponytail:12}[cut]??14);
  const frontY=(tied?200:buzz?216:curls?213:207)+rand()*22-11;
  const temple=9+rand()*19, offset=rand()*12-6;
  function edge(a) {
    const f=Math.cos(a), side=Math.sin(a);
    const angle=Math.acos(Math.max(-1,Math.min(1,f)));
    const shape=frontY+side*offset+87*smooth((.73-f)/.68)+98*smooth(-f/.91);
    const temples=-temple*bump(angle-.82,.29)+15*bump(angle-1.24,.14);
    const fringe=6*Math.sin(a*4+phase)+3*Math.cos(a*11-phase)+2*Math.sin(a*31+phase);
    return Math.max(start+1,shape+temples+fringe+(tied||buzz?4:-6)*bump(a-part,.17));
  }

  // Polar angle runs from front (+Z) through the temple to the nape.
  // Rest roots use exactly the same sampled face and occiput as the skull.
  function scalp(a,y) {
    const row=head.profile(y), c=Math.cos(a);
    const x=row.center+Math.sin(a)*row.width;
    const z=c>0?head.depth(x,y):row.side+(row.side-row.back)*c;
    return [x,y,z];
  }
  function shell(a,v,amount=1,extra=0) {
    const y=mix(start,edge(a),v*v);
    const [x,,z]=scalp(a,y);
    const s=Math.sin(a), c=Math.cos(a), t=Math.sin(v*Math.PI/2);
    const swirl=a*15+3*Math.sin(v*3+phase)+v*sign*2;
    const wave=1.9*Math.sin(swirl)+1.4*Math.cos(a*31+swirl*.6+v*5)+.78*Math.sin(a*62+6*v);
    const curl=6*Math.sin(13*a+v*15)+4*Math.cos(18*a-v*21)+3*Math.cos(27*a+v*11);
    const grain=buzz?.48*Math.sin(68*a+v*42)+.45*Math.sin(50*a-19*v):0;
    const flow=1+.22*c+.12*s*Math.sin(phase)+.12*Math.cos(3*a+phase);
    const parting=buzz||curls||tied?0:lift*.59*bump(a-part-.1*Math.sin(v*4),.072)*smooth(c);
    const taper=1-smooth((v-(buzz?.81:.91))/(buzz?.19:.09));
    const band=hat==="beret"?210+15*Math.max(0,c)+6*s:start;
    const rise=hat?4*smooth((y-band)/Math.max(14,clear-start)):lift*mix(1,flow,t)
      +t*((curls?curl:wave*(buzz?.23:1))+grain-parting);
    const h=(rise*taper-.38*(1-taper))*amount+extra;
    const outward=hat?1:t;
    return [x+s*h*outward,y-(hat?0:h*Math.cos(v*Math.PI/2)),z+c*h*outward];
  }
  mesh.grid("hair",buzz?192:160,52,(u,v)=>[...shell(tau*(u-.5),v),0]);

  // Baby hairs and short temple hairs interrupt the hairline, including
  // on close cuts. Their short tips stay fixed under a hat.
  const fine=buzz?118:51;
  for(let i=0;i<fine;i++) {
    const a=(i+rand())/fine*2.96-1.48;
    if(hat && edge(a)<clear+3) continue;
    const width=buzz?.9+rand()*1.7:1.05+rand()*2.2;
    const offset=(a>part?1:-1)*(.04+rand()*(buzz?.05:.18));
    const length=(buzz?3:4)+rand()*(buzz?6:11);
    const arc=rand()*tau;
    strand(mesh,t=>{
      const az=a+offset*t;
      const p=shell(az,.85+.15*t,smooth(t*3),t*(buzz?1.7:4));
      p[1]+=length*t*t;
      return p;
    },width,width*.55,hat||buzz?0:.08,arc,8,6);
  }
  if(buzz) return;

  if(curls&&!hat) {
    // Spiral in the tangent plane of the skull. The distal arc folds
    // inward again to keep a soft scalloped outline instead of spikes.
    const count=78+Math.floor(rand()*16);
    for(let i=0;i<count;i++) {
      const a=i*2.39996323+rand()*.3;
      const centre=.23+.69*Math.sqrt((i+.5)/count);
      const radius=9+rand()*11, turns=(.68+rand()*.61)*tau;
      const phase0=rand()*tau, direction=rand()<.25?-1:1;
      const size=5.8+rand()*6.1;
      const thickness=8+rand()*12;
      strand(mesh,t=>{
        const angle=phase0+t*turns*direction;
        const az=a+Math.cos(angle)*radius/(45+90*centre);
        const v=centre+Math.sin(angle)*radius/(2*centre*(edge(az)-95));
        const growth=smooth(t*3.4);
        const h=thickness*Math.sin(Math.PI*t)*growth;
        return shell(az,Math.max(.09,Math.min(1,v)),growth,h);
      },size,size*.86,.11,phase0,21,10);
    }
  } else if(!hat && !tied) {
    // Broad sweeps and the lighter side of the part have different lengths.
    const crop=cut==="crop", pixie=cut==="pixie";
    for(const s of [-1,1]) {
      const across=s===-sign, n=across?19:12;
      for(let j=0;j<n;j++) {
        const d=(j+.75*rand())/n;
        const root=part+.035*s+.09*Math.sin(phase+2*d);
        const sweep=(crop?.55:pixie?1.25:across?1.92:1.13)*(.65+.53*rand());
        const from=.21+.57*d, to=.58+.39*d+.07*rand();
        const height=(crop?9:pixie?15:19)*(.56+.66*rand());
        const width=7+rand()*11;
        const bend=rand()*tau;
        strand(mesh,t=>{
          const a=root+s*sweep*t+.045*Math.sin(bend+7*t);
          const f=Math.sin(Math.PI*t);
          const v=mix(from,to,t)+f*(pixie?.13*d:crop?.06:-.04)+.024*Math.sin(bend+5*t);
          return shell(a,Math.min(1,v),smooth(t*4),f*height);
        },width,width*.54,crop?.11:.18,bend,19,10);
      }
    }
  }

  if(hanging) {
    // Layer overlapping bundles around the occiput. A common wave field
    // connects neighbouring locks, while each layer has a distinct hemline.
    const bob=cut==="bob", waves=cut==="waves";
    const bottom=(bob?458:waves?(person.gender==="male"?384:484):532)+rand()*36-18;
    const slope=rand()*44-22, width=rand()*12+9;
    const fringe=1.04+rand()*.16;
    const count=51;
    for(let i=0;i<count;i++) {
      const fraction=(i+.65*rand())/count;
      const a=mix(fringe,tau-fringe,fraction);
      const side=Math.sin(a);
      const depth=i%3===0?1:.45*rand();
      const around=rand()*.15-.075;
      const sway=rand()*.6+phase;
      const startY=hat?start+4:149+rand()*65;
      const fall=bottom+slope*side+rand()*(bob?22:47)-17-(bob?23:38)*depth
        +Math.cos(a*4+phase)*(bob?11:18);
      // Shorten the side layers above the shoulder. Keep extra length
      // behind the collar where the locks have room to fall.
      const endY=Math.min(fall,528+39*smooth(-Math.cos(a))+.23*(fall-bottom));
      const thickness=rand()*7+10;
      const reach=(i%3===0?.73:.97)*(bob?.66:1);
      const root=scalp(a,startY);
      const radius=head.profile(268).width;
      strand(mesh,t=>{
        if(!t) return root;
        const y=mix(startY,endY,t);
        const turn=a+around*t+.066*Math.sin(phase+a*4+5*t)*smooth((t-.52)/.48);
        const sn=Math.sin(turn), cs=Math.cos(turn);
        const arc=Math.sin(t*Math.PI);
        const wave=waves?14*Math.sin(10*t+sway+a*3):5*Math.sin(6*t+sway+4*a);
        const curl=(bob?-18:14*Math.sin(phase+a*6+around*15))*smooth((t-.7)/.3);
        const outward=width+20*depth+10*arc+wave+curl;
        const x=200+sn*(radius+outward);
        const z=-10+cs*(153+outward*.9)+(waves?10:4)*Math.sin(7*t+sway)-13*t;
        const h=hat?smooth((y-clear)/40):smooth(t/.36);
        if(h>=1) return [x,y,z];
        const [sx,,sz]=scalp(turn,y);
        return [mix(sx,x,h),y,mix(sz,z,h)];
      },thickness,thickness*.86,reach,sway,24,10);
    }
    // Looser temple wisps near the ears taper in front of the side mass.
    for(const side of [-1,1]) for(let i=0;i<6;i++) {
      const a=side*(.98+rand()*.23), y0=hat?clear+3:181+rand()*34;
      const root=scalp(a,y0), wave=rand()*tau;
      const endY=bottom-(26+rand()*65);
      const tip=rand()*23;
      strand(mesh,t=>{
        const arc=Math.sin(t*Math.PI);
        return [root[0]+side*(33*arc+tip*t+6*Math.sin(t*7+wave)*arc),
          mix(y0,endY,t),root[2]+9*arc+10*Math.sin(wave+t*5)*t];
      },3+rand()*4,3,.83,wave,17,7);
    }
  }

  if(tied&&!hat) {
    // Brushed bands run upward from the hairline to the gathering point.
    for(let i=0;i<29;i++) {
      const a=tau*((i+rand()*.4)/29-.5);
      const turn=Math.sign(a)*(.34+rand()*.42);
      const width=6+rand()*10;
      strand(mesh,t=>shell(a+t*turn,.97-t*.75,smooth(t*5),Math.sin(t*Math.PI)*4),
        width,4,0,a,16,8);
    }
  }
  if(cut==="bun"&&!hat) {
    // Coils emerge at the crown and wrap a raised, asymmetric knot.
    const cx=200+sign*(17+rand()*27),cy=90+rand()*17;
    const r=48+rand()*13;
    for(let i=0;i<19;i++) {
      const a=tau*i/19;
      const root=scalp(Math.PI+.33*Math.sin(a),119+9*Math.cos(a));
      const radius=r*(.81+.22*rand());
      strand(mesh,t=>{
        const angle=a+1.86*t;
        const phi=t*Math.PI;
        const arc=radius*Math.sin(phi);
        const h=smooth(t/.36);
        return [mix(root[0],cx+arc*Math.cos(angle),h),
          mix(root[1],cy+radius*.84*Math.cos(phi),h),
          mix(root[2],-91+arc*.83*Math.sin(angle),h)];
      },13,11,0,a,20,10);
    }
  }
  if(cut==="ponytail") {
    const y0=hat?clear+8:210+rand()*48;
    const tie=sign*(93+rand()*50);
    const length=196+rand()*57;
    for(let i=0;i<19;i++) {
      const phase0=rand()*tau, width=10+rand()*11;
      const root=scalp(Math.PI+.12*Math.sin(phase0),y0+8*Math.cos(phase0));
      const drop=length+rand()*63-30;
      const curl=rand()*30;
      strand(mesh,t=>{
        const arc=Math.sin(Math.PI*t);
        const radius=(32+curl*.42)*smooth(t/.38);
        return [root[0]+tie*(1.2*t-.2*t*t)+radius*Math.cos(phase0+2*t),
          root[1]+drop*t-(hat?0:54)*arc,
          root[2]-55*arc+radius*Math.sin(phase0+2*t)+58*t*t];
      },width,width*.82,1,phase0,23,10);
    }
  }
}
