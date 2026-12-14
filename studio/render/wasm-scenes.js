import { createScene, saveScene } from "../core/animation/scene.js";
import { freezeFrame, sampleFrame } from "../core/animation/human-performance.js";

// Match the existing frame contract, including absent motion channels.
const baseChannels = [
  ["brow",11],["worry",22],["asym",15],["lids",9],["gaze",7],["vertical",8],["smile",14],["open",0],
  ["round",1],["cornerL",16],["cornerR",17],["tension",24],["teeth",23],["cheek",13],["tilt",10],
];

function decodePose(values,scene,time,actor) {
  const pose=Object.fromEntries(baseChannels.map(([key,i])=>[key,values[i]]));
  const elapsed=time-scene.activityAt;
  const timeline=scene.timeline;
  const active=timeline && elapsed>=0 && (scene.loop || elapsed<timeline.duration) &&
    !(scene.muted && scene.mode==="speech");
  let nod=false;
  if (active) {
    if (scene.mode==="typing") pose.nod=values[12];
    pose.seal=values[2];
    pose.jaw=values[3];
    // Order matches applyActivity for speech and applyViseme for typing.
    if (scene.mode==="typing") {
      pose.bite=values[6];
      pose.tongue=values[5];
      pose.spread=values[4];
    } else {
      pose.spread=values[4];
      pose.tongue=values[5];
      pose.bite=values[6];
      const local=elapsed%timeline.duration;
      const cue=timeline.cues.find(cue=>local<cue.start+cue.ms)??timeline.cues.at(-1);
      const index=Math.abs(Math.trunc(actor)||0);
      nod=cue.boundary && cue.ms>=150 && (cue.sentenceEnd || (cue.wordIndex+index)%(3+index%2)===0);
      if (nod) pose.nod=values[12];
    }
  } else pose.jaw=values[3];
  pose.blink=values[19];
  const weights=scene.idleProfile.weights;
  if(scene.idle && weights.breath) pose.breath=values[18];
  if(scene.idle && (weights.nod || weights.echo) && !nod) pose.nod=values[12];
  pose.followYaw=values[20];
  pose.followPitch=values[21];
  if (values[27]) pose.hairSwing=[values[25],values[26]];
  return pose;
}

export function attachScenes(process,getBackend) {
  process.prepareScene = (person, settings) => {
    const record = saveScene(settings).scene;
    const scene=createScene(record);
    const fallback = (timeMs,options) => sampleFrame(person,scene,timeMs,options);
    let disposed=false;
    const jsSampler = {sample(time,options) {
      if (disposed) throw new Error("Scene sampler is disposed");
      return fallback(time,options);
    },dispose() { disposed=true; }};
    if (typeof TextEncoder === "undefined") return jsSampler;
    const backend=getBackend();
    if (!backend?.scene_input) return jsSampler;
    const text=new TextEncoder().encode([record.mood,record.reaction ?? "",record.text].join("\n"));
    const textOffset=backend.scene_text(text.length);
    if (!textOffset) return jsSampler;
    new Uint8Array(backend.memory.buffer,textOffset,text.length).set(text);
    const {phase,smile,lids,brow,asym,corner}=person.identity;
    const {spacing,snap,weights:w}=record.idleProfile;
    const mode={idle:0,speech:1,typing:2}[record.mode];
    const input=backend.scene_input();
    new Float64Array(backend.memory.buffer,input,36).set([
      phase,smile,lids,brow,asym,corner,person.actorIndex ?? 0,mode,Number(record.language==="EN"),
      record.reactionAt,record.activityAt,record.energy,record.stress,record.intensity,
      record.trust,record.close,record.mask,Number(record.idle),Number(record.loop),Number(record.muted),
      ...(record.aim ?? [0,0]),spacing,Number(snap),w.eyes,w.turn,w.blink,w.tilt,w.brow,w.breath,w.nod,w.echo,w.hair,
      Number(Boolean(record.aim)),
    ]);
    let handle=backend.scene_prepare();
    if (!handle) return jsSampler;
    return {
      sample(timeMs,{stepMs=0}={}) {
        if (!handle) throw new Error("Scene sampler is disposed");
        const result=backend.scene_sample(handle,timeMs,stepMs);
        if (!result) return fallback(timeMs,{stepMs});
        const values=new Float64Array(backend.memory.buffer,result,28);
        return freezeFrame(person,timeMs,decodePose(values,scene,timeMs,person.actorIndex ?? 0));
      },
      dispose() {
        if (!handle) return;
        backend.scene_release(handle);
        handle=0;
      },
    };
  };
  process.sampleScene = (person,settings,time,options) => {
    const sampler=process.prepareScene(person,settings);
    try { return sampler.sample(time,options); }
    finally { sampler.dispose(); }
  };
}
