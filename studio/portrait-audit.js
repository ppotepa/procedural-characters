// Research only. A single immutable input is handed to the two real geometry
// builders. No screenshots, pixel matching or game state.
import {actors} from "./portrait-people.js";
import {variants} from "./portrait-cast.js";
import {makeRig} from "./portrait-rig.js";
import {PRESETS} from "./portrait-styles.js";


import {phraseTimeline} from "./activity.js";
import {makeHead} from "./sculpt-head.js";
import {addEyes} from "./sculpt-eyes.js";
import {addFeatures,lipContours} from "./sculpt-features.js";
import {samplePerformance,createScene,sampleFrame} from "./human-performance.js";

function freeze(o) {
  if(o && typeof o==="object") {
    Object.values(o).forEach(freeze);
    Object.freeze(o);
  }
  return o;
}
function measures([innerR,outerR],[innerL,outerL],[a,b]) {
  const span=outerL.x-outerR.x;
  const eyeY=(innerR.y+innerL.y+outerR.y+outerL.y)/4;
  const values={mouth:(b.x-a.x)/span,gap:(innerL.x-innerR.x)/span,
    height:((a.y+b.y)/2-eyeY)/span,corner:(b.y-a.y)/span};
  if(!(span>0) || !Object.values(values).every(Number.isFinite)) throw Error("Invalid landmarks");
  return values;
}
function svgGeometry(host,rig,pose) {
  rig(pose,pose.blink,false);
  const ends=name=>{
    const p=host.querySelector('[data-layer="'+name+'"]'+(name.startsWith("lid-")?" > path[stroke-linecap=round]:not([data-layer])":""));
    if(!p || p.hasAttribute("transform")) throw Error("Unexpected landmark path "+name);
    const m=p.getCTM();
    return [0,p.getTotalLength()].map(t=>p.getPointAtLength(t).matrixTransform(m));
  };
  return measures(ends('lid-left'),ends('lid-right'),ends('lip-seam'));
}
function meshGeometry(person,pose) {
  const eyes=[];
  let mouth;
  const project=([x,y,z])=>({x:(x-200)/(1-z/2900),y:(y-390)/(1-z/2900)});
  const sink={grid(name,n,m,point){
    if(name!=="sclera" && name!=="upper") return;
    const ends=[0,1].map(u=>project(point(u,0)));
    if(name==="sclera") eyes.push(ends);
    else mouth=ends;
  }};
  const head=makeHead(person,pose);
  addEyes(sink,head,person,pose);
  addFeatures(sink,head,person,pose);
  return measures(...eyes,mouth);
}
const mean=a=>a.reduce((s,x)=>s+x,0)/a.length;
const round=n=>+n.toFixed(5);
function stats(rows,field) {
  const x=rows.map(r=>r.svg[field]),y=rows.map(r=>r.mesh[field]);
  const dx=x.map(v=>v-mean(x)),dy=y.map(v=>v-mean(y));
  const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
  const d=x.map((v,i)=>y[i]-v),err=d.map(v=>Math.abs(v));
  return {svg:round(mean(x)),mesh:round(mean(y)),bias:round(mean(d)),
    correlation:round(dot(dx,dy)/Math.sqrt(dot(dx,dx)*dot(dy,dy))),
    mae:round(mean(err)),worst:round(Math.max(...err)),npc:err.indexOf(Math.max(...err))+1};
}
// Seek from a serialized descriptor in reverse order. A dropped or looped
// sample would otherwise go unnoticed when both displays use the same clock.
function timing(cast,mode) {
  const options={mode,text:"Mamo, mam pomysł. Może jutro?",language:"PL"};
  const scene=createScene(options);
  const duration=scene.timeline?.duration??4000;
  let samples=0,afterEnd=0;
  for(const person of cast) {
    const restored=freeze(JSON.parse(JSON.stringify(person)));
    const baseline=[];
    for(let time=0;time<duration;time+=50) {
      const frame=sampleFrame(person,scene,time);
      if(!Object.isFrozen(frame.pose) || frame.person!==person) throw Error("Detached input");
      baseline.push([time,JSON.stringify(frame.pose)]);
      samples++;
    }
    for(const [time,pose] of baseline.reverse()) {
      if(JSON.stringify(sampleFrame(restored,scene,time).pose)!==pose) throw Error("Seek mismatch");
    }
    if(mode==="speech") for(let dt=0;dt<800;dt+=50) {
      if(sampleFrame(person,scene,duration+dt).pose.open>1) afterEnd++;
    }
  }
  return {samples,...(mode==="speech"?{openAfterEnd:afterEnd,afterEndSamples:cast.length*16}:{})};
}

// No fitted coefficients are passed to either renderer. Compare the actual
// geometry at unchanged Naturalny settings against the same four poses.
function transfer(host,p,pose,rig) {
  const results={};
  for(const [name,q] of Object.entries({rest:pose,smile:{...pose,open:58,smile:85,cheek:60},
    rounded:{...pose,open:37,jaw:34,round:82},spread:{...pose,open:42,spread:72}})) {
    freeze(q);
    const a=svgGeometry(host,rig,q),b=meshGeometry(p,q);
    results[name]=Math.abs(a.mouth-b.mouth);
  }
  return results;
}
// Compare the local clear aperture at the midpoint of the SVG eye clip
// with the mesh sclera. This excludes camera perspective and lens frames.
function auditLids(host,rig,person,base,stats) {
  for(const settings of [{blink:0},{blink:.5},{blink:.987},{blink:1},
    {blink:0,smile:95,lids:-48,cheek:95},{blink:0,lids:55,vertical:65}]) {
    const pose=freeze({...base,...settings});
    rig(pose,pose.blink,false);
    const gaps=[];
    addEyes({grid(name,n,m,point){
      if(name==="sclera") gaps.push(point(.5,1)[1]-point(.5,0)[1]);
    }},makeHead(person,pose),person,pose);
    const closed=settings.blink>=.987;
    if(gaps.length!==(closed?0:2)) throw Error("Unexpected sclera count");
    for(const [i,side] of ["left","right"].entries()) {
      const clip=host.querySelector('[data-layer="lid-'+side+'"] clipPath path');
      const points=clip.getAttribute("d").match(/-?[\d.]+/g).map(Number);
      const ys=[];
      for(let j=0;j<points.length;j+=2) if(points[j]===0) ys.push(points[j+1]);
      if(ys.length!==2) throw Error("Expected two central eyelid points");
      const opening=ys[1]-ys[0],error=Math.abs(opening-(gaps[i]??0));
      if(!(opening>=0 && error<.5) || (closed && opening!==0))
        throw Error(person.id+" inconsistent eyelids "+side+" "+error);
      stats.samples++;
      if(closed) stats.closed++;
      stats.worst=Math.max(stats.worst,round(error));
    }
  }
}

function run() {
  const host=document.createElement("div");
  host.style.width="580px";
  document.body.append(host);
  const report={};
  for(const seed of ["2s6ur5","Wierzbin"]) {
    const cast=freeze(variants(actors,seed));
    const lids={samples:0,closed:0,worst:0};
    const speech={closed:0,opened:0,mismatch:0};
    const rows=cast.map((p,actor)=>{
      host.replaceChildren();
      const rig=makeRig(host,p);
      rig.setStyle(PRESETS.natural);
      const pose=freeze(samplePerformance(p));
      const svg=svgGeometry(host,rig,pose),mesh=meshGeometry(p,pose);
      auditLids(host,rig,p,pose,lids);
      const left=freeze({...pose,cornerL:80,cornerR:0});
      const right=freeze({...pose,cornerL:0,cornerR:80});
      const difference=get=>get(left).corner-get(right).corner;
      const sideOK=difference(q=>svgGeometry(host,rig,q))>0 && difference(q=>meshGeometry(p,q))>0;
      // Same resolved frame, including a conflicting smile, goes to both targets.
      for(const word of ["Ma","Ba","Pa"]) {
        const timeline=phraseTimeline(word,false,"PL");
        for(const [time,expected] of [[25,false],[150,true]]) {
          const frame=freeze(samplePerformance(p,{emotion:"Śmiech",actor,time,mode:"speech",timeline}));
          rig(frame,frame.blink,false);
          const path=host.querySelector('[data-layer="mouth-interior"]');
          const openSVG=!!path.getAttribute("d") && Number(path.getAttribute("opacity"))>0;
          const {bounds}=lipContours(makeHead(p,frame),p,frame);
          const rim=bounds(.5);
          const openMesh=rim.bottom-rim.top>=.5;
          if(openSVG!==expected || openMesh!==expected) speech.mismatch++;
          else speech[expected?"opened":"closed"]++;
        }
      }
      return {svg,mesh,sideOK};
    });
    const geometry={};
    for(const field of ["mouth","gap","height","corner"]) {
      geometry[field]=stats(rows,field);
    }
    report[seed]={actors:rows.length,speech,lids,sideOK:rows.filter(r=>r.sideOK).length,geometry,
      timing:Object.fromEntries(["idle","speech","typing"].map(mode=>[mode,timing(cast,mode)]))};
  }
  const trials=[];
  for(let i=0;i<10;i++) {
    const seed="portrait-transfer-"+i;
    for(const p of freeze(variants(actors,seed))) {
      host.replaceChildren();
      const rig=makeRig(host,p);
      rig.setStyle(PRESETS.natural);
      const pose=freeze(samplePerformance(p));
      const results=transfer(host,p,pose,rig);
      trials.push({seed,npc:p.name,results});
    }
  }
  report.transfer={actors:trials.length};
  for(const name of Object.keys(trials[0].results)) {
    const after=trials.map(r=>r.results[name]);
    const max=Math.max(...after),worst=trials[after.indexOf(max)];
    report.transfer[name]={mae:round(mean(after)),max:round(max),worst:worst.seed+" "+worst.npc};
  }
  for(const seed of ["2s6ur5","Wierzbin"]) {
    const {speech,sideOK,geometry,timing}=report[seed];
    if(speech.mismatch || sideOK!==20 || timing.speech.openAfterEnd)
      throw Error(seed+" inconsistent side, closure or end of utterance");
    for(const [field,limit] of Object.entries({mouth:.01,gap:.01,height:.025,corner:.012}))
      if(!(geometry[field].worst<limit)) throw Error(seed+" "+field+" exceeds "+limit);
  }
  for(const [name,row] of Object.entries(report.transfer))
    if(name!=="actors" && !(row.max<.01)) throw Error("Mouth mismatch in "+name);
  return report;
}
try { document.body.textContent=JSON.stringify(run()); }
catch(error) { document.body.textContent="ERROR "+error.stack; }
