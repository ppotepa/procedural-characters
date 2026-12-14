import { makeHead } from "./sculpt-head.js";
import { addEyes } from "./sculpt-eyes.js";
import { addFeatures } from "./sculpt-features.js";
import { orbitFrame } from "./eye-geometry.js";
import { lipContours } from "./lip-contours.js";
import { addBust } from "./sculpt-bust.js";
import { addHair } from "./sculpt-hair.js";
import { addHat } from "./sculpt-hats.js";
import { addGlasses } from "./sculpt-glasses.js";
import { meshBuffer, skinSurface } from "./sculpt-mesh.js";
import { portraitInput } from "../../core/character/portrait-input.js";

// Own geometry and its invalidation keys independently of camera and GPU state.
export function portraitGeometry(upload, onRebuild) {
  const mesh=meshBuffer(), skin=skinSurface();
  let head, person, orbits, contours, lastActor, lastUnderHat, previousShape, previousFace;
  return function prepare(source,pose,state) {
    const start = onRebuild ? performance.now() : 0;
    const actorDirty=lastActor!==source;
    if(actorDirty) person=portraitInput(source);
    const underHat=Boolean(state.extras&&person.hat);
    const hairDirty=actorDirty || underHat!==lastUnderHat;
    let featuresDirty=actorDirty;
    const planes={...pose,brow:Math.round((pose.brow??0)*.5)*2};
    const shape=["jaw","open","smile","brow","asym","worry","cheek","cheekL","cheekR","cornerL","cornerR"].map(k=>planes[k]??0).join("/");
    // These transforms are applied after mesh preparation. Keep the
    // sampled target because contact gaze can still move the eye geometry.
    const {hairSwing,followYaw,followPitch,tilt,nod,breath,...facePose}=pose;
    const face=JSON.stringify(facePose);
    if(actorDirty) {
      mesh.clear();addBust(mesh,person);upload(0,mesh);
    }
    if(actorDirty || shape!==previousShape) {
      head=makeHead(person,planes);
      skin.rebuild(head);
      upload(1,skin.mesh);
      head=Object.assign(Object.create(head),{depth:skin.depth});
      featuresDirty=true;
      previousShape=shape;
    }
    if(hairDirty) {
      const rest=makeHead(person);
      mesh.clear();addHair(mesh,rest,person,underHat);upload(3,mesh);
      if(actorDirty) {
        mesh.clear();addGlasses(mesh,rest,person);addHat(mesh,rest,person);upload(4,mesh);
      }
    }
    const faceChanged = face !== previousFace;
    if(featuresDirty || faceChanged) {
      orbits=head.eyes.map(anchor=>orbitFrame(head,anchor,person,pose));
      contours=lipContours(head,person,pose);
      mesh.clear();
      addEyes(mesh,head,person,pose,orbits);
      addFeatures(mesh,head,person,pose,contours);
      upload(2,mesh);
      previousFace=face;
    }
    lastActor=source; lastUnderHat=underHat;

    if (onRebuild && (featuresDirty || faceChanged || hairDirty)) onRebuild(performance.now()-start);
    return { head, person, orbits, contours };
  };
}
