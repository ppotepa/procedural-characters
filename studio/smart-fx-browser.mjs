import assert from "node:assert/strict";
import {writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";

// Runs on the paused paired portrait, with the original 2s6ur5 cast.
async function study() {
  const get=id=>document.getElementById(id);
  const set=(id,value,event="input")=>{
    get(id).value=value;
    get(id).dispatchEvent(new Event(event,{bubbles:true}));
  };
  const tiles=()=>["fxVector","fxMesh"].map(id=>get(id).firstChild);
  async function seek(time) {
    const old=tiles()[0];
    set("time",time);
    for(let i=0;i<200 && tiles()[0]===old;i++)await new Promise(r=>requestAnimationFrame(r));
    if(tiles()[0]===old)throw Error(get("error").textContent||"No FX frame");
    return tiles();
  }
  set("actor",13,"change");
  set("yaw",-2);
  set("fps",8,"change");
  document.querySelector("[data-profile=lcd]").click();
  const card=document.createElement("canvas");
  card.width=1560;card.height=888;
  const c=card.getContext("2d");
  c.imageSmoothingEnabled=false;
  c.fillStyle="#10151d";c.fillRect(0,0,1560,888);
  const counts=[];
  for(const size of [64,96]) {
    set("fxSize",size);
    const crop=(pair,top,height)=>pair.map(tile=>tile.getContext("2d")
      .getImageData(size*.34,size*top,size*.32,size*height).data);
    function checkChange(a,b,label) {
      if(a.some((patch,i)=>patch.every((v,j)=>v===b[i][j])))throw Error(size+" px lost "+label);
    }
    let original;
    for(const smart of [false,true]) {
      if(get("fxSmartOn").checked!==smart)get("fxSmartOn").click();
      if(smart && (get("fx-stability").value!=="92" || get("fx-features").value!=="95"))
        throw Error("Toggling Smart dithering lost the LCD controls");
      const sample=await seek(2500);
      if(!smart)original=crop(sample,.31,.12);
      else checkChange(original,crop(sample,.31,.12),"detail emphasis");
      const x=8+(smart?776:0), y=size===64?8:448;
      c.fillStyle="#1a242e";c.fillRect(x,y,768,432);
      c.font="bold 19px Tahoma";c.fillStyle="#f4d28c";
      c.fillText((smart?"Smart dithering":"Bez korekty")+"  ·  "+size+" × "+size,x+16,y+31);
      c.font="15px Tahoma";c.fillStyle="#cedce1";
      c.fillText("NPC 14    /    LCD    /    8 FPS",x+550,y+31);
      for(const [i,tile] of sample.entries()) {
        const left=x+i*384;
        c.fillStyle="#374953";c.fillRect(left,y+48,384,384);
        c.drawImage(tile,left,y+48,384,384);
        c.font="bold 15px Consolas";c.fillStyle="#eaf3f7";
        c.fillText(i?"3D":"2D",left+14,y+74);
      }
    }
    // Keep details fixed to isolate the effect of stabilization. Count
    // changes only between opaque samples, ignoring silhouette motion.
    for(const stability of [0,92]) {
      set("fx-stability",stability);
      const stats=["svg","webgl"].map(renderer=>({renderer,size,stability,shirt:0,face:0}));
      let prev,first;
      for(let f=0;f<16;f++) {
        const pair=await seek(125*f);
        if(!f)first=pair.map(t=>t.toDataURL());
        const now=pair.map(t=>t.getContext("2d").getImageData(0,0,size,size).data);
        if(prev)for(const [i,pixels] of now.entries())for(let j=0;j<pixels.length;j+=4) {
          if(!pixels[j+3]||!prev[i][j+3]||pixels[j]===prev[i][j])continue;
          const x=(j/4%size)/size,y=Math.floor(j/4/size)/size;
          if(y>=.82)stats[i].shirt++;
          if(y>=.30 && y<.61 && x>.33 && x<.67)stats[i].face++;
        }
        prev=now;
      }
      if(!(await seek(0)).every((tile,i)=>tile.toDataURL()===first[i]))throw Error("Seek changed FX");
      counts.push(...stats);
    }
    // At 8 FPS this actor's eyelids are fully closed at 18.375 s.
    const eyes=crop(await seek(18250),.35,.07);
    checkChange(eyes,crop(await seek(18375),.35,.07),"blink");
    const idle=await seek(2500);
    set("open",95);
    checkChange(crop(idle,.52,.11),crop(await seek(2500),.52,.11),"articulation");
    set("open",-1);
    get("extras").click();
    checkChange(crop(idle,.31,.12),crop(await seek(2500),.31,.12),"glasses switch");
    get("extras").click();
  }
  set("yaw",0);
  return {counts,png:card.toDataURL().split(",")[1]};
}

export async function smartCheck(evaluate) {
  const {counts,png}=await evaluate("("+study.toString()+")()",120000);
  const path=join(tmpdir(),"portrait-fx-smart.png");
  writeFileSync(path,Buffer.from(png,"base64"));
  console.log("NPC 14",path,counts);
  for(const row of counts.filter(c=>c.stability)) {
    const base=counts.find(c=>c.size===row.size && c.renderer===row.renderer && !c.stability);
    assert(row.shirt<=base.shirt*.7,"should reduce clothing shimmer by at least 30%");
    assert(row.face>base.face*.3,"should keep facial animation");
  }
}
