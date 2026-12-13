import { randomSource } from "./portrait-identity.js";

const clamp = t=>Math.min(1,Math.max(0,t));

// Resolve the shared facial proportions once per person.
// All values are scalars. X and Y offsets use the unposed frontal portrait.
export function anatomyFor(person) {
  const identity=person.identity, face=person.face;
  const rng=randomSource("planes/"+identity.phase);
  const delicate=person.gender==="female"?1:0;
  const square=face.head.id==="head13"?1:face.head.id==="head17"?-1:0;
  const fat=face.fatness-.46;
  const cranialShape=2*rng()-1;
  const jawShape=clamp((.62*cranialShape+.78*(2*rng()-1)+1)/2)*2-1;
  const cheekShape=clamp((.55*cranialShape+.84*(2*rng()-1)+1)/2)*2-1;
  const midfaceShape=clamp((.52*cranialShape+.85*(2*rng()-1)+1)/2)*2-1;
  const chinShape=.58*jawShape+.42*cranialShape;
  const skullWidth=.974+.074*cranialShape+fat*.108-.012*delicate;
  const chinScale=.94+.13*chinShape;
  // Cheek fullness only adds a shallow, broad zygomatic roll; it cannot cut
  // a narrow groove into the face when a random seed happens to be low.
  const cheekWidth=.011+.024*(.5+.5*cheekShape), templeWidth=.014+.018*(.5+.5*cranialShape);
  const jawAngle=.04*jawShape;
  const faceLength=(rng()-.5)*21-14*delicate;
  const noseProjection=.93+.085*midfaceShape-.09*delicate;
  const midfaceProjection=3.5+2.7*(.5+.5*midfaceShape);
  const chinProjection=3+4.5*(.5+.5*chinShape);
  const occiputShape=.045*cranialShape;
  const bridgeSpan=14+6*rng();
  const eyeSpacing=identity.spacing*.70+cranialShape*3.2;
  const orbitalDepth=9+4*rng()-delicate*1.4;
  const jawSoftness=.041*square-.069*delicate;
  const bridgeHeight=22+8*rng(), cheekHeight=5+4*rng(), cant=(rng()-.5)*5;
  const brow=rng(), root=rng(), arch=rng(), rimSlope=.23+.08*rng();
  const wide=face.nose.id==="nose3", noseSize=face.nose.size;
  const noseWidth=(wide?1.17:.96)*(.42+.65*noseSize)*identity.noseWidth;
  const noseLength=(wide?.91:1.04)*(.46+.6*noseSize);
  const {eyeY,eyeSkew,eyeWidth,lidSkew,noseX,noseY,mouthWidth,mouthY,jawWidth}=identity;
  const eyeHalfSpan=59+eyeSpacing;
  const eyeHalfWidth=(27.78+.38*(Math.abs(eyeHalfSpan)-59))*(1+.61*(eyeWidth-1));
  const eyeSlope=1.8+3.8*Math.sin(identity.phase*2*Math.PI);
  // Neutral mouth width as a fraction of the full outer eye span.
  const mouthSpan=.55*(1+.71*(mouthWidth-1))*(1+.042*cranialShape+.023*jawShape);
  return Object.freeze({
    cranialShape,jawShape,cheekShape,midfaceShape,chinShape,
    skullWidth,chinScale,cheekWidth,templeWidth,jawAngle,faceLength,
    noseProjection,midfaceProjection,chinProjection,occiputShape,
    bridgeSpan,orbitalDepth,jawSoftness,bridgeHeight,cheekHeight,cant,
    brow,root,arch,rimSlope,delicate,fat,jawWidth,
    eyeSpacing,eyeHalfSpan,eyeHalfWidth,eyeY,eyeSkew,eyeWidth,eyeSlope,lidSkew,eyeSize:face.eye.size,
    wide,noseFlip:!!face.nose.flip,noseSize,noseWidth,noseLength,noseX,noseY,
    mouthSpan,mouthWidth,mouthY,
  });
}
