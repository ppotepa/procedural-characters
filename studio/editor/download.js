import { snapshotRelief } from "../render/svg/portrait-relief.js";
import { svgImage, surface } from "../render/raster.js";

export function download(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

export async function png(svg, name) {
  const copy = svg.cloneNode(true);
  snapshotRelief(svg,copy);
  copy.setAttribute("width", "512");
  copy.setAttribute("height", "512");
  const img = await svgImage(new XMLSerializer().serializeToString(copy));
  const canvas = surface(512);
  canvas.getContext("2d").drawImage(img, 0, 0, 512, 512);
  canvas.toBlob(blob => download(blob, name + ".png"));
}
