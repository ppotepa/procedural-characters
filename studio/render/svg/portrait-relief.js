import { buildHeight } from "./portrait-height.js";
import { shadeHeight } from "./portrait-radiance.js";

const size = 128;
const step = (value, units) => Math.round((value ?? 0)/units)*units;
const bounds = {x:-40,y:60,width:480,height:480,"pointer-events":"none"};

// A cloned canvas loses its bitmap. Freeze just this layer before serializing
// a playing portrait, keeping the SVG self-contained under file://.
export function snapshotRelief(svg,copy) {
  const selector = 'foreignObject[data-layer="skin-relief"]';
  const live = svg.querySelector(selector);
  if (!live) return;
  const frozen = document.createElementNS(svg.namespaceURI,"image");
  for (const attr of live.attributes) frozen.setAttribute(attr.name,attr.value);
  frozen.setAttribute("href",live.firstElementChild.toDataURL("image/png"));
  copy.querySelector(selector).replaceWith(frozen);
}

export function addRelief({person, eyes, nose, mouth, lamp, create, layer}) {
  const anatomy = {person,eyes:eyes.map(eye => eye.anchor),nose,mouth,size};
  const image = layer(create("image",bounds),"skin-relief");
  const live = layer(create("foreignObject",bounds),"skin-relief");
  let context, style, geometry, illumination, height, shape, last;
  const frames = new Map();
  function setStyle(next) {
    style = next;
    if (style.relief === "paint" || !style.light.power) {
      image.remove();
      live.remove();
      return false;
    }
    if (!context) {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = size;
      canvas.style.cssText = "width:100%;height:100%;display:block";
      context = canvas.getContext("2d", {alpha:false,willReadFrequently:true});
      live.append(canvas);
    }
    const nextGeometry = [style.nose,style.jaw,style.mouth,style.eyes].join();
    const nextLight = JSON.stringify([style.light,style.relief,style.skinDetail]);
    if (geometry !== nextGeometry) {
      geometry = nextGeometry;
      shape = null;
      frames.clear();
    }
    if (illumination !== nextLight) {
      illumination = nextLight;
      frames.clear();
    }
    return true;
  }
  function draw(pose,blink,playing) {
    // Quantize only the soft underlying surface. The SVG features still move
    // continuously. Repeated visemes and the resting pose can reuse a tile.
    const sample = {
      open:step(pose.open,8),jaw:step(pose.jaw ?? pose.open,8),
      round:step(pose.round,12),smile:step(pose.smile,8),
      brow:step(pose.brow,8),blink:step(blink,.5),asym:step(pose.asym,8),
      bite:step(pose.bite,10),seal:step(pose.seal,10),tongue:step(pose.tongue,10),
      cheekL:step(pose.cheekL??pose.cheek,8),cheekR:step(pose.cheekR??pose.cheek,8),
      spread:step(pose.spread,10),cornerL:step(pose.cornerL,8),cornerR:step(pose.cornerR,8),
    };
    const tilt = step((pose.tilt ?? 0)*.075,1);
    const key = Object.values(sample).join();
    const frame = key + "/" + tilt;
    let tile = frames.get(frame);
    if (!tile) {
      if (shape !== key) {
        height ??= new Float32Array(size*size);
        buildHeight({...anatomy,style,output:height},sample);
        shape = key;
      }
      tile = context.createImageData(size,size);
      shadeHeight({height,size,skin:person.skin,light:style.light,nose,cast:style.relief === "cast",tilt,
        material:style.skinDetail,eyes:anatomy.eyes,phase:person.identity.phase},tile.data);
      if (frames.size >= 12) frames.delete(frames.keys().next().value);
      frames.set(frame,tile);
    }
    const node = playing ? live : image;
    if (tile === last && node.parentNode) return;
    if (tile !== last) context.putImageData(tile,0,0);
    last = tile;
    if (!playing) image.setAttribute("href",context.canvas.toDataURL("image/png"));
    if (!node.parentNode) {
      (playing ? image : live).remove();
      lamp.after(node);
    }
  }
  return {setStyle,draw};
}
