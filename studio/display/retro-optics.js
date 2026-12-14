// Sample the displayed tile, including any phosphor trail. Keep the two
// optical layers out of the sprite, the history buffer and all exports.
export function createOptics() {
  const beam=document.createElement("canvas");
  const glow=document.createElement("canvas");
  const mask=document.createElement("canvas");
  const stripes=document.createElement("canvas");
  stripes.width=6;
  stripes.height=1;
  const stripeContext=stripes.getContext("2d");
  ["#ff6363","#71ff87","#819bff"].forEach((color,index)=>{
    stripeContext.fillStyle=color;
    stripeContext.fillRect(index*2,0,2,1);
  });
  beam.className="crt-beam";
  glow.className="crt-glow";
  mask.className="crt-mask";
  const beamContext=beam.getContext("2d");
  const glowContext=glow.getContext("2d");
  const maskContext=mask.getContext("2d");
  const stripePattern=maskContext.createPattern(stripes,"repeat");
  let beamImage,glowImage;
  let latest;
  const observer=new ResizeObserver(()=>{
    if(latest)draw(...latest);
  });

  function draw(host,tile,screen,pixels) {
    if(!latest)observer.observe(host);
    latest=[host,tile,screen,pixels];
    const paneWidth=Math.min(host.clientWidth,host.clientHeight);
    if(screen.mode==="crt"&&screen.mask&&paneWidth>220) {
      const density= Math.min(2,window.devicePixelRatio||1);
      const w=Math.round(paneWidth*density),h=Math.round(host.clientHeight*density);
      if(mask.width!==w||mask.height!==h) {
        mask.width=w;
        mask.height=h;
      }
      maskContext.globalCompositeOperation="copy";
      maskContext.fillStyle=stripePattern;
      maskContext.fillRect(0,0,w,h);
      maskContext.globalCompositeOperation="destination-in";
      maskContext.imageSmoothingEnabled=false;
      maskContext.drawImage(tile,0,0,w,h);
      mask.style.opacity=String(screen.mask/100*Math.min(1,(paneWidth-220)/130));
      if(!mask.parentNode)host.append(mask);
    } else mask.remove();
    if(screen.mode!=="crt"||(!screen.lines&&!screen.glow)) {
      beam.remove();
      glow.remove();
      return;
    }

    const {width,height}=tile;
    const source=pixels ?? tile.getContext("2d").getImageData(0,0,width,height).data;
    if(!beamImage||beam.width!==width||beam.height!==height*2) {
      beam.width=glow.width=width;
      beam.height=height*2;
      glow.height=height;
      beamImage=beamContext.createImageData(width,height*2);
      glowImage=glowContext.createImageData(width,height);
    }
    const bands=beamImage.data, light=glowImage.data;
    const lines=screen.lines/100, halo=screen.glow/100;
    // At low magnification, drop the gaps rather than alias the scanlines.
    const scale=paneWidth/width;
    const lineWeight=lines*Math.min(1,Math.max(0,scale-1));
    for(let y=0;y<height;y++) {
      for(let x=0;x<width;x++) {
        const i=(y*width+x)*4;
        const luma=(.2126*source[i]+.7152*source[i+1]+.0722*source[i+2])/255;
        if(lineWeight) {
          const row=i+y*width*4;
          bands[row+3]=0;
          bands[row+width*4+3]=source[i+3]*lineWeight*(1-.83*luma);
        }
        if(halo) {
          light[i]=source[i];
          light[i+1]=source[i+1];
          light[i+2]=source[i+2];
          light[i+3]=source[i+3]*halo*Math.max(0,(luma-.58)/.42);
        }
      }
    }
    if(lineWeight) {
      beamContext.putImageData(beamImage,0,0);
      if(!beam.parentNode)host.append(beam);
    } else beam.remove();
    if(halo) {
      glowContext.putImageData(glowImage,0,0);
      if(!glow.parentNode)host.append(glow);
    } else glow.remove();
  }
  return {draw,dispose(){observer.disconnect();latest=null;}};
}
