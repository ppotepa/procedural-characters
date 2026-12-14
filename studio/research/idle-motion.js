// Study only. Neutral, silent portraits. Nothing here changes the studio API.
import {samplePerformance} from "../core/animation/human-performance.js";
import {attentionAt} from "../core/animation/human-attention.js";
import {idleAt} from "../core/animation/portrait-identity.js";
import {hairSwing} from "../editor/sculpt-motion.js";

export const channels = {
  blink:"Mruganie", eyes:"Spojrzenia", turn:"Obrót głowy", tilt:"Przechył głowy",
  nod:"Kiwnięcia", brow:"Ruch brwi", breath:"Oddech torsu",
  echo:"Głowa przy oddechu", hair:"Bezwładność włosów"
};
const gains = value => Object.fromEntries(Object.keys(channels).map(key=>[key,value]));
const still = {...gains(0),snap:false,spacing:1};
const full = {...gains(1),snap:false,spacing:1};
const eyes = {...still,blink:1,snap:true};
export const profiles = {
  full, noBreath:{...full,breath:0,echo:0}, retro:{...eyes,eyes:.55,turn:1,spacing:2},
  turns:{...eyes,turn:1,spacing:2},eyes,still
};

// Detect a rising threshold crossing inside the frame's sampling interval.
// This discrete variant needs no playback history or stochastic per-frame state.
export function steppedBlink(identity,t,fps) {
  const d=1000/fps;
  const left=t-d/2;
  const n=Math.ceil(d/5);
  for(let i=0;i<=n;i++) {
    const ms=left+i*d/n;
    if(idleAt(identity,ms).blink>=.8) return i===0 ? 0 : 1;
  }
  return 0;
}

export function idleFrame(person,t,config,fps=8) {
  const {identity} = person;
  const fixed = samplePerformance(person);
  function poseAt(time) {
    const pose = samplePerformance(person,{time});
    if(config===full) return pose;
    // The production sampler overwrites its initial idle gaze in attentionAt.
    // Keep each shift's original speed and insert empty time between events.
    const period=3650+identity.phase*480;
    const window=period*config.spacing;
    const local=time%window;
    const look=attentionAt(identity,local<period ? Math.floor(time/window)*period+local : null);
    pose.gaze=look.gaze*config.eyes;
    pose.vertical=look.vertical*config.eyes;
    pose.followYaw=look.yaw*config.turn;
    pose.followPitch=look.pitch*config.turn;
    pose.tilt*=config.tilt;
    pose.brow=fixed.brow+(pose.brow-fixed.brow)*config.brow;
    const echo=pose.breath*.42;
    pose.nod=(pose.nod-echo)*config.nod+echo*config.echo;
    pose.breath*=config.breath;
    return pose;
  }
  const pose=poseAt(t);
  pose.blink=config.blink*(config.snap ? steppedBlink(identity,t,fps) : pose.blink);
  pose.hairSwing=config.hair ? hairSwing(ago=>{
    const p=ago?poseAt(Math.max(t-ago,0)):pose;
    return [p.followYaw,p.followPitch+(p.nod??0)*.32];
  }).map(v=>v*config.hair) : [0,0];
  return {person,pose,timeMs:t};
}
