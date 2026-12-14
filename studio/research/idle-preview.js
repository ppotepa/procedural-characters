import {cast,renderer} from "./idle-render.js";
import {channels,profiles,idleFrame} from "./idle-motion.js";
import {fxProfiles} from "../core/pixel/post-profiles.js";

document.body.innerHTML=`
<style>
*{box-sizing:border-box}
:root{color-scheme:dark;--panel:#1a242e;--well:#111b24;--line:#425661;--gold:#e4b471;--text:#e9eeee;--muted:#b4c6cf;--stage:radial-gradient(ellipse at 42% 34%,#586973,#32434c 70%,#27323b)}
body{margin:0 auto;width:min(1440px,96%);background:#10151d;color:var(--text);font:14px/1.45 Tahoma,Arial,sans-serif}
header,.row,label,.actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
header{margin:22px 0 14px;justify-content:space-between}
h1{font:23px Impact,Tahoma,Arial,sans-serif;margin:0;color:#e0d9c8;letter-spacing:.04em}
h1 span{color:#e0806b} h2,.overline{font:bold 12px Tahoma,Arial;letter-spacing:.09em;color:var(--gold);text-transform:uppercase;margin:0}
label,small,p{color:var(--muted)}
p{font-size:13px;margin:9px 0 0}
input,button,select{min-width:0;max-width:100%;margin:0;accent-color:var(--gold);cursor:pointer}
select,button{padding:8px 11px;background:#354651;border:1px solid #738b96;box-shadow:inset 1px 1px #61727c;color:var(--text);font:inherit}
button:hover,select:hover{border-color:var(--gold)}
:focus-visible{outline:2px solid #ffe6aa;outline-offset:3px}
button[aria-pressed=true],button[aria-expanded=true]{background:#884e34;border-color:var(--gold);box-shadow:inset 1px 1px #bd865e;color:#fff4df}
input[type=checkbox]{width:16px;height:16px}
:disabled{opacity:.42;cursor:default}
[hidden]{display:none!important}
main{display:grid;grid-template-columns:minmax(0,1fr) clamp(340px,30vw,390px);align-items:start;gap:16px;margin:14px 0 20px}
section,aside,#top{background:var(--panel);border:1px solid var(--line);box-shadow:3px 3px #090e14;min-width:0}
.row{padding:12px 14px}
#top{background:#202d38}
#top .right{margin-left:auto}
#tiles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));position:relative;background:var(--stage);background-size:50% 100%}
#tiles canvas{display:block;width:100%;image-rendering:pixelated;aspect-ratio:1}
#tiles.solo{grid-template-columns:minmax(0,1fr);background-size:100%}
#tiles.solo canvas{max-width:540px;margin:auto}
#tiles:not(.solo):after{content:"";position:absolute;left:50%;height:100%;border-left:1px solid #b9c9cd55}
#tiles b{position:absolute;top:10px;left:10px;padding:4px 8px;font:bold 12px Consolas,monospace;background:#101b24d9}
#tiles b:last-child{left:auto;right:10px}
#tiles.solo b:last-child{display:none}
#motion{border-top:1px solid var(--line);justify-content:space-between;gap:8px}
#motion label{flex:1}
#motion select{flex:auto}
#transport{background:var(--well);border-block:1px solid var(--line);flex-wrap:nowrap}
#time{flex:1}
output{color:#f4d28c;font:13px Consolas,monospace}
#play{min-width:96px}
#jumps{gap:7px;justify-content:flex-start}
#jumps button{font-size:13px}
#compare{margin-left:auto}
aside>div,aside>details{padding:15px 16px}
aside>div+div,details{border-top:1px solid var(--line)}
#heading{justify-content:space-between;min-height:54px}
#heading button{font-size:12px}
#counter{margin-left:auto}
.control{display:grid;align-items:center;grid-template-columns:1.55fr 1fr 40px;gap:8px;min-height:39px}
.control label{flex-wrap:nowrap;gap:7px;font-size:13px}
.control label:has(:checked){color:var(--text)}
.control input[type=range]{width:100%}
.control output{text-align:right}
summary{cursor:pointer;color:var(--gold);font-weight:bold;font-size:13px}
#pace{display:flex;flex-direction:column;align-items:stretch;gap:14px}
#pace label{font-size:13px;gap:8px}
#interval{margin-left:auto;font-size:13px}
#note{margin:0}
#hint{padding:0 12px 16px}
#status{margin-top:16px}
@media(min-width:901px){section{position:sticky;top:10px}}
@media(max-width:900px){main{grid-template-columns:minmax(0,1fr)}#top .right{margin-left:0}body{max-width:760px}}
@media(max-width:570px){body{width:95%;font-size:13px}header{margin:12px 0}h1{font-size:19px}.row,aside>div,aside>details{padding:10px}#top label{gap:5px}button,select{padding:7px}#tiles b{padding:2px 6px;top:4px;font-size:10px}#motion label{gap:5px}#jumps{gap:6px}#compare{margin:0}#play{min-width:76px}#interval{margin-left:0}.control{grid-template-columns:minmax(130px,1.35fr) minmax(0,1fr) 37px}.overline{font-size:11px}}
</style>
<header><h1>PROCEDURAL <span>CHARACTERS</span></h1><span class="overline">Portret · próba ruchu spoczynkowego</span></header>
<div id="top" class="row"><label>Postać <select id="actor"></select></label>
<label>PostFX <select id="fx"></select></label>
<label>Rozmiar <select id="size"><option value="64">64 px</option><option value="96" selected>96 px</option><option value="128">128 px</option></select></label>
<label>Tempo <select id="fps"><option value="4">4 FPS</option><option value="8" selected>8 FPS</option><option value="12">12 FPS</option></select></label>
<label class="right"><input type="checkbox" id="stable" checked> Stabilizacja rastra</label></div>
<main><section>
<div id="tiles"><div></div><div></div><b>2D</b><b>3D</b></div>
<div class="row" id="transport"><button id="play">▶ Animuj</button>
<input id="time" type="range" min="0" max="19999" step="1" value="2000" aria-label="Czas próbki"><output id="timeOut"></output></div>
<div class="row" id="motion">
<label>Ruch <select id="preset">
<option value="full">Pełny</option><option value="noBreath">Bez oddechu</option><option value="retro" selected>Retro · dialog</option><option value="turns">Mruganie + obrót 3D</option><option value="eyes">Tylko mruganie</option><option value="still">Bez ruchu</option>
<option value="manual" hidden>Własny</option></select></label>
<button id="edit" aria-expanded="true" aria-controls="settings">Dostosuj</button>
</div>
<div class="row" id="jumps"><button id="jumpBlink">Do mrugnięcia</button><button id="jumpTurn">Do obrotu</button>
<button id="compare" aria-pressed="false">Porównaj z pełnym</button></div>
<p id="hint" role="status">Porównanie przełącza profil na tej samej klatce. W 2D kierunek pokazują oczy, w 3D obraca się też głowa.</p>
</section>
<aside id="settings">
<div class="row" id="heading"><h2>Ruch spoczynkowy</h2><output id="counter"></output><button id="reset">Przywróć</button></div>
<div id="basic"></div>
<div id="pace"><label>Zmiana spojrzenia <select id="interval"><option value="1">co ok. 4 s</option><option value="2">co ok. 8 s</option><option value="3">co ok. 12 s</option></select></label>
<label><input type="checkbox" id="snap"> Mrugnięcie na jedną klatkę</label>
<p id="note">Wyłączony kanał zachowuje ostatnią siłę ruchu. Oddech torsu można włączyć bez poruszania głową.</p></div>
<details><summary>Pozostałe ruchy <span id="extraCount"></span></summary><div id="extra"></div></details>
</aside></main>`;

const get=id=>document.getElementById(id);
const render=renderer();
for(const [i,p] of cast.entries()) get("actor").add(new Option(p.name,i));
for(const [key,p] of Object.entries(fxProfiles)) get("fx").add(new Option(p.name,key));
get("actor").value="13";
get("fx").value="lcd";
const basic=["blink","eyes","turn","breath"];
const knobs={};
for(const [key,label] of Object.entries(channels)){
  const row=document.createElement("div");
  row.className="control";
  row.innerHTML='<label><input type="checkbox">'+label+'</label><input type="range" aria-label="Siła · '+label+'" min="1" max="100"><output></output>';
  (basic.includes(key)?get("basic"):get("extra")).append(row);
  const [toggle,slider]=row.querySelectorAll("input");
  knobs[key]={toggle,slider,out:row.lastElementChild};
  slider.oninput=toggle.onchange=personalize;
}
let base="retro",config,compare=false,playing=false,time=2000,start=0,last,revision=0,busy=false;
const fps=()=>+get("fps").value;
const slot=()=>+get("actor").value;
const effective=()=>compare?profiles.full:config;
function read() {
  config={snap:get("snap").checked,spacing:+get("interval").value};
  let active=0,extra=0;
  for(const [key,{toggle,slider,out}] of Object.entries(knobs)) {
    slider.disabled=!toggle.checked;
    config[key]=toggle.checked?slider.valueAsNumber/100:0;
    out.value=toggle.checked?slider.value+"%":"—";
    if(toggle.checked) {
      active++;
      if(!basic.includes(key))extra++;
    }
  }
  get("counter").value=active+" / "+Object.keys(knobs).length;
  get("extraCount").textContent=" · "+extra+" z 5";
  get("interval").disabled=!config.eyes&&!config.turn;
  get("snap").disabled=!config.blink;
}
function personalize(){
  get("preset").value="manual";
  read();
  setCompare(false);
}
function choose(key){
  base=key;
  const values=profiles[key];
  get("preset").value=key;
  for(const [k,{toggle,slider}] of Object.entries(knobs)){
    toggle.checked=!!values[k];
    slider.value=values[k]?Math.round(100*values[k]):100;
  }
  get("snap").checked=values.snap;
  get("interval").value=values.spacing;
  read();
  setCompare(false);
}
function setCompare(value){
  compare=value;
  get("compare").textContent=value?"Wróć do ustawień":"Porównaj z pełnym";
  get("compare").setAttribute("aria-pressed",value);
  get("hint").textContent=value?"Podgląd pełnego ruchu. Kliknij ponownie, żeby wrócić do ustawień.":"Porównanie przełącza profil na tej samej klatce. W 2D kierunek pokazują oczy, w 3D obraca się też głowa.";
  get("jumpBlink").disabled=!effective().blink;
  get("jumpTurn").disabled=!effective().turn;
  refresh();
}
function play(value){
  playing=value;
  start=performance.now()-time;
  get("play").textContent=value?"Ⅱ Pauza":"▶ Animuj";
}
function jump(key){
  play(false);
  const rate=fps(),count=20*rate;
  let previous=false,events=[];
  for(let i=0;i<count;i++){
    const pose=idleFrame(cast[slot()],i*1000/rate,effective(),rate).pose;
    const strength=Math.abs(pose[key]);
    if(strength>.001) {
      if(!previous)events.push({t:i*1000/rate,strength});
      else if(strength>events.at(-1).strength)events[events.length-1]={t:i*1000/rate,strength};
    }
    previous=strength>.001;
  }
  const picked=events.find(e=>e.t>time+.1)??events[0];
  if(picked){time=picked.t;refresh();}
  else get("hint").textContent="W tym fragmencie nie ma próbki tego ruchu.";
}
function refresh(){revision++;last=null;}
async function draw(now){
  requestAnimationFrame(draw);
  if(playing)time=(now-start)%20000;
  const rate=fps();
  const t=Math.floor(time*rate/1000+1e-7)*1000/rate;
  if(busy||t===last)return;
  const stamp=revision;
  last=t;busy=true;
  const size=+get("size").value;
  try {
    const pair=await render({slot:slot(),config:effective(),fps:rate,t,size,profile:get("fx").value,stable:get("stable").checked});
    if(stamp!==revision)return;
    const host=get("tiles");
    host.classList.toggle("solo",pair.length===1);
    host.children[1].hidden=pair.length===1;
    pair.forEach((canvas,i)=>host.children[i].replaceChildren(canvas));
    get("time").value=t;
    get("timeOut").value=(t/1000).toFixed(2).replace(".",",")+" s";
  } finally {busy=false;}
}
get("time").oninput=()=>{play(false);time=get("time").valueAsNumber;refresh();};
get("edit").onclick=()=>{
  const panel=get("settings");
  panel.hidden=!panel.hidden;
  get("edit").setAttribute("aria-expanded",!panel.hidden);
  document.querySelector("main").style.gridTemplateColumns=panel.hidden?"minmax(0,1fr)":"";
  if(!panel.hidden && innerWidth<=900)panel.scrollIntoView({block:"nearest"});
};
get("play").onclick=()=>play(!playing);
get("reset").onclick=()=>choose(base);
get("preset").onchange=e=>choose(e.target.value);
get("interval").onchange=get("snap").onchange=personalize;
get("compare").onclick=()=>{play(false);setCompare(!compare);};
get("jumpBlink").onclick=()=>jump("blink");
get("jumpTurn").onclick=()=>jump("followYaw");
get("top").onchange=refresh;
choose(base);
requestAnimationFrame(draw);
