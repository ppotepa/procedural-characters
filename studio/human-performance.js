import { poseHairSwing } from "./sculpt-motion.js";
import { attentionAt } from "./human-attention.js";
import { normalizeIdle } from "./idle-profiles.js";
import { perform } from "./portrait-identity.js";
import { applyActivity, applyViseme, phraseTimeline } from "./activity.js";
import { DEFAULT_SETTINGS, emotionalPose, moods, reactions } from "./portrait-performance.js";

// Transition only the authored muscle targets. Identity, articulation,
// attention and timed gestures are composed once on the blended pose.
export function expressionAt(emotion,time,transition) {
  const target=moods[emotion]??reactions[emotion]??{};
  if(!transition || time===null || time>=transition.start+460) return {...target};
  if(time<=transition.start) return {...transition.from};
  const from=transition.from, result={};
  for(const key of new Set([...Object.keys(from),...Object.keys(target)])) {
    const eye=key==="gaze"||key==="vertical";
    const brow=key==="worry"||key==="asym"||key==="brow"||key==="lids";
    const delay=eye?0:brow?25:65;
    const duration=eye?140:brow?265:395;
    const t=Math.max(0,Math.min(1,(time-transition.start-delay)/duration));
    const s=t*t*(3-2*t);
    result[key]=(from[key]??0)*(1-s)+(target[key]??0)*s;
  }
  return result;
}

function timestamp(time) {
  if (!Number.isFinite(time) || time < 0) throw new RangeError("Time must be finite and nonnegative");
  return time;
}

function amount(value) {
  if (!Number.isFinite(value) || value < 0 || value > 100) throw new RangeError("Expected 0 to 100");
  return value;
}

export function createScene({mood = "Spokój", reaction = null, reactionAt = 0, mode = "idle",
  text = "", language = "PL", activityAt = 0, energy = 65, stress = 10, intensity = 85,
  trust = 55, close = 50, mask = 10, idle = true, idleProfile, loop = false, muted = false, aim = null} = {}) {
  if (!Object.hasOwn(moods,mood)) throw new RangeError("Unknown mood " + mood);
  if (reaction !== null && !Object.hasOwn(reactions,reaction)) throw new RangeError("Unknown reaction " + reaction);
  if (!["idle","typing","speech"].includes(mode)) throw new RangeError("Unknown activity");
  if (!["PL","EN"].includes(language)) throw new RangeError("Unknown language");
  if (typeof text !== "string" || (mode !== "idle" && !text.trim())) throw new TypeError("Activity needs text");
  if (aim !== null && (!Array.isArray(aim) || aim.length !== 2 ||
      ![aim[0],aim[1]].every(x => Number.isFinite(x) && Math.abs(x) <= 100))) {
    throw new RangeError("Expected two gaze coordinates in [-100,100]");
  }
  timestamp(reactionAt);
  timestamp(activityAt);
  const timeline = mode === "idle" ? null : phraseTimeline(text,mode === "typing",language);
  if (timeline) {
    timeline.cues.forEach(Object.freeze);
    Object.freeze(timeline.cues);
    Object.freeze(timeline);
  }
  const {onset,holdMs,release} = DEFAULT_SETTINGS;
  const duration = Math.max(timeline ? activityAt + timeline.duration : 0,
    reaction ? reactionAt + onset + holdMs + release : 0);
  return Object.freeze({
    settings:Object.freeze({mood,energy:amount(energy),stress:amount(stress),intensity:amount(intensity)}),
    relation:Object.freeze({trust:amount(trust),close:amount(close),mask:amount(mask)}),
    reaction, reactionAt, activityAt, mode, timeline, duration, idle:!!idle, idleProfile:normalizeIdle(idleProfile),
    loop:!!loop, muted:!!muted,
    aim:aim && Object.freeze([...aim]),
  });
}

// Resolved people are immutable. Copy the lab's optional contact point so
// changing the camera cannot alter a frame already handed to a renderer.
export function freezeFrame(person,timeMs,pose) {
  const resolved = {...pose};
  if (pose.hairSwing) resolved.hairSwing = Object.freeze([...pose.hairSwing]);
  if (pose.target) resolved.target = Object.freeze([...pose.target]);
  return Object.freeze({person,timeMs,pose:Object.freeze(resolved)});
}

function scenePose(person,scene,timeMs,idleProfile,stepMs) {
  const {settings,relation,reaction,reactionAt,activityAt,idle} = scene;
  const age = timestamp(timeMs) - reactionAt;
  const base = emotionalPose(settings,relation,reaction ?? "Powitanie",reaction && age >= 0 ? age : null,person.identity);
  const pose = samplePerformance(person,{
    ...scene, base, time:idle ? timeMs : null, activityTime:timeMs-activityAt,
    idleProfile, stepMs,
  });
  return pose;
}

export function sampleFrame(person,scene,timeMs,{stepMs=0}={}) {
  const idleProfile=normalizeIdle(scene.idleProfile);
  const pose=scenePose(person,scene,timeMs,idleProfile,stepMs);
  if(scene.idle) {
    pose.hairSwing=poseHairSwing(
      ago=>ago?scenePose(person,scene,Math.max(0,timeMs-ago),idleProfile,stepMs):pose,
      {weight:idleProfile.weights.hair},
    );
  }
  return freezeFrame(person,timeMs,pose);
}

const signed = value => Math.max(-100,Math.min(100,value));

// A null motion clock disables idle movement while still allowing a fixed
// articulation sample. The activity clock starts at the beginning of a line.
export function samplePerformance(person, {
  emotion, transition, base, mode="idle", timeline, time=null, activityTime=time??0,
  actor=person.actorIndex??0, loop=false, muted=false, open=-1, aim=null, adjustments={},
  viseme="AUTO", articulation=100, gestures=65, jawRange=100, expression=1, motion=1, blinkSpeed=1,
  idle=true, idleProfile, stepMs=0, motionRate=1,
} = {}) {
  const pose = base ? {...base} : expressionAt(emotion,time,transition);
  const active = timeline && mode !== "idle" && !(muted && mode === "speech") &&
    activityTime >= 0 && (loop || activityTime < timeline.duration);
  if (!active) mode = "idle";
  if (active) {
    applyActivity(pose,mode,timeline,activityTime % timeline.duration,articulation,gestures,actor);
  } else if (viseme !== "AUTO") {
    applyViseme(pose,viseme,articulation);
  } else if (open >= 0) {
    pose.open = pose.jaw = open;
  }
  pose.open ??= 0;
  pose.jaw = Math.max(0,Math.min(100,(pose.jaw ?? pose.open) * (jawRange / 100)));
  if (pose.seal === 100) pose.open = pose.jaw = 0;
  const intentX = pose.gaze ?? 0, intentY = pose.vertical ?? 0;
  const profile = normalizeIdle(idleProfile);
  const idleTime = idle ? time : null;
  perform(pose,person.identity,idleTime,{mode,expression,motion,blinkSpeed,idleProfile:profile,stepMs,motionRate});
  for (const key of ["cornerL","cornerR","cheekL","cheekR"]) {
    if (!adjustments[key]) continue;
    const cheek = key.startsWith("cheek");
    const amount = (pose[key] ?? (cheek ? pose.cheek : 0) ?? 0) + adjustments[key];
    pose[key] = Math.max(cheek ? 0 : -100,Math.min(100,amount));
  }
  // Replace idle eye drift with the same eye-first fixation in every view.
  const focus = attentionAt(person.identity,idleTime,profile.spacing);
  const attention = motion * (mode === "typing" ? .09 : mode === "speech" ? .52 : 1);
  const manual = mode === "typing" ? null : aim;
  const {eyes,turn} = profile.weights;
  pose.gaze = manual?.[0] ?? signed(intentX + focus.gaze*attention*eyes);
  pose.vertical = manual?.[1] ?? signed(intentY + focus.vertical*attention*eyes);
  pose.followYaw = manual || !turn ? 0 : focus.yaw*attention*turn;
  pose.followPitch = manual || !turn ? 0 : focus.pitch*attention*turn;
  pose.lids = signed(pose.lids);
  pose.tilt = signed(pose.tilt ?? 0);
  return pose;
}
