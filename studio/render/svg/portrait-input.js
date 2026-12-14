import { portraitInput } from "../../core/character/portrait-input.js";

// Calibrate once against the studio's Naturalny preset. Subsequent style
// edits intentionally scale the entire feature, including its attachments.
export function svgInput(person,reference) {
  const input=portraitInput(person), a=input.anatomy;
  const eyeWidth=a.eyeHalfWidth/(30*reference.eyes);
  const mouthWidth=a.mouthSpan*(a.eyeHalfSpan+a.eyeHalfWidth)/(35*reference.mouth);
  const noseWidth=a.noseWidth/((a.wide?1.17:.96)*(.42+.65*a.noseSize));
  const identity={...input.identity,
    spacing:a.eyeHalfSpan-60,eyeY:a.eyeY*1.25,eyeSkew:a.eyeSkew,eyeWidth,
    lidSkew:a.lidSkew, noseX:a.noseX,noseY:a.noseY,noseWidth,
    mouthY:a.mouthY-9+.31*a.faceLength+.32*a.noseY,
    mouthWidth,jawWidth:a.jawWidth};
  return {...input,identity};
}
