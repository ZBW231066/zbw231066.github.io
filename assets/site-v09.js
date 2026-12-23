import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const byId = (id) => document.getElementById(id);
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const parts = {
  gate: { name: "前厅与中央入口", image: "hall-photo", credit: "EX-021 · 现场实拍",
    text: "圆窗、楹联板、木构宫灯与门前苏铁分别建模。蓝格按墙面彩绘处理。夹石和排水沟保留了埕面的分区。" },
  court: { name: "露天天井与侧廊", image: "court-photo", credit: "IN-037 · 现场实拍",
    text: "低位石板天井置有一口陶缸。周边地坪抬高，红砖沿对角线铺设，两侧廊道接续前厅与后厅。" },
  ridge: { name: "屋脊如何收头", image: "hall-v02-ridge", credit: "EX-021 · 本祠堂正脊局部",
    text: "燕尾脊的红蓝线脚、脊饰与上翘的脊尾沿瓦面展开，参照正立面与屋顶照片细化。航拍用于校对脊尾、披水和连续瓦垄的关系。" },
  wall: { name: "侧墙书画与博古架", image: "hall-v05-wall", credit: "IN-042 · 后厅侧墙实拍", text: "人物像两侧各有一幅条幅，下方是圈椅和错层木架。画框、搁板、带盖陶罐与浅盘可从侧面观察。" },
  rear: { name: "后厅神龛与家具", image: "hall-v03-rear", credit: "IN-097 · 现场实拍",
    text: "正对神龛的是供桌、小几和圈椅，陈列架靠一侧墙摆放。根据多张室内照片复建，细部纹饰作适度简化。" },
  entry: { name: "前檐挂饰与透雕", image: "hall-v04-entry", credit: "EX-019 · 前檐灯具实拍",
    text: "檐口下有花瓣形吊筒、卷端承托、透雕横枋和悬挂灯具。筒灯的「合境平安」取自实拍，沿红布曲面展开，口沿另有织金滚边。" },
  beam: { name: "厅内花鸟梁枋", image: "hall-v04-beam", credit: "IN-077 · 梁枋木雕实拍",
    text: "花鸟纹和卷叶按照片起伏成形。近看梁下透雕的羽毛与枝叶，留意它们和上层兽饰之间的空隙。" }
};
const records = [
  {title:"左侧圆窗与蓝格墙绘", image:"record-window-v09", text:"从青白卷纹的空隙能看到厅内。蓝格沿墙面平铺，窗套和窗芯则有清晰的前后层次。"},
  {title:"中央入口及格扇", image:"record-door-v09", text:"正对门洞和两侧格扇观察。模型保留门口与前厅的轴线，也能看到檐下的挂饰。"},
  {title:"埕前旗杆夹石", image:"record-stone-v09", text:"从近侧观察成对石件、孔位和叠置底座，以及它们与入口、埕面铺装的关系。"}
];
const stalls = [
  {z: 8, name: "构件观察", text: "从红瓦顺着白灰脊线看向两端，找一找燕尾从哪里分叉。桌面两侧摆放着不同颜色的瓦样。", color: 0xa34856, image: "ridge-photo"},
  {z: -5, name: "匠人示范", text: "老师傅把花盘立在桌上。对照前排的料盒，看看花心、花瓣和外圈各用了哪些颜色。", color: 0x9c735c, image: "hall-photo"},
  {z: -18, name: "试作交流", text: "俯看桌上未完成的剪瓷花盘。空出的轮廓留给下一片瓷料，可以和上一站的成品对照。", color: 0x545e71, image: "market-reference"}
];

if (!reducedMotion) {
  const hero = document.querySelector(".hero-image");
  window.addEventListener("scroll", () => {
    hero.style.setProperty("--float", Math.min(34, window.scrollY * .098) + "px");
  }, {passive:true});
}

const riverVideo = byId("river-video");
const film=document.querySelector("#film video");
const filmObserver=new IntersectionObserver(([e])=>{
  if(!e.isIntersecting)return;
  filmObserver.disconnect();
  if(film.readyState===0 && film.paused) film.preload="metadata";
},{rootMargin:"180px"});
filmObserver.observe(film);
let seekPending=null;
const routes = Array.from(document.querySelectorAll(".route"));
function updateRoute(index) {
  routes.forEach((button, i) => {
    button.classList.toggle("active", i === index);
    button.setAttribute("aria-pressed", String(i === index));
  });
}
routes.forEach((button, i) => button.addEventListener("click", () => {
  const seek = () => { riverVideo.currentTime = Number(button.dataset.time); };
  if (riverVideo.readyState >= 1) seek();
  else {
    if(seekPending)riverVideo.removeEventListener('loadedmetadata',seekPending);
    seekPending=seek;
    riverVideo.addEventListener("loadedmetadata", seek, {once:true});
    riverVideo.preload="metadata";
  }
  updateRoute(i);
  riverVideo.play().catch(() => {});
}));
riverVideo.addEventListener("timeupdate", () => {
  const index = riverVideo.currentTime >= 23.88 ? 2 : riverVideo.currentTime >= 12.5 ? 1 : 0;
  updateRoute(index);
});
updateRoute(0);

const recordButtons = [...document.querySelectorAll("[data-record]")];
const recordDialog = byId("record-dialog");
let selectedRecord = 0;
let recordTrigger;
function selectRecord(i) {
  selectedRecord = i;
  const {title, text, image} = records[i];
  byId("record-title").textContent = title;
  byId("record-text").textContent = text;
  byId("record-dialog-title").textContent = title;
  byId("record-dialog-text").textContent = text;
  if (recordDialog.open) byId("record-detail-image").src = "assets/" + image + ".webp";
  byId("record-detail-image").alt = title + "的前祠堂 v09 模型特写";
  byId("record-count").textContent = (i+1) + " / " + records.length;
  recordButtons.forEach((button, index) => {
    button.classList.toggle("current", index === i);
    button.setAttribute("aria-pressed", String(index === i));
  });
}
function openRecord(i, trigger) {
  recordTrigger = trigger;
  if (!recordDialog.open) recordDialog.showModal();
  selectRecord(i);
}
recordButtons.forEach((button,i) => button.addEventListener("click", () => openRecord(i, button)));
byId("record-preview").addEventListener("click", event => openRecord(selectedRecord, event.currentTarget));
byId("record-prev").addEventListener("click", () => selectRecord((selectedRecord+records.length-1)%records.length));
byId("record-next").addEventListener("click", () => selectRecord((selectedRecord+1)%records.length));
recordDialog.addEventListener("click", event => {
  if (event.target !== recordDialog) return;
  const box = recordDialog.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) recordDialog.close();
});
recordDialog.addEventListener("close", () => recordTrigger?.focus({preventScroll:true}));
selectRecord(0);

function makeRenderer(viewer) {
  const renderer = new THREE.WebGLRenderer({alpha:true, antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.setAttribute("aria-hidden","true");
  viewer.appendChild(renderer.domElement);
  return renderer;
}

function lighting(scene, strength=1) {
  scene.add(new THREE.HemisphereLight(0xecf4ff, 0x71625b, 2.45*strength));
  const sun = new THREE.DirectionalLight(0xffead4, 2.55*strength);
  sun.position.set(9,14,9);
  scene.add(sun);
  const edge = new THREE.DirectionalLight(0x93b5de, 1.0*strength);
  edge.position.set(-9,3,-8);
  scene.add(edge);
}


async function localAsset(name){
 if(!/^(front-hall-v09-(desk|lite)|market-v07)$/.test(name))throw Error('Unknown asset');
 if(location.protocol!=='file:')return fetch('assets/'+name+'.bin',{priority:'high'});
 const s=document.createElement('script');
 s.src='../offline/'+name+'.js';
 await new Promise((ok,fail)=>{s.onload=ok;s.onerror=fail;document.head.appendChild(s)});
 s.remove();
 const bytes=Uint8Array.from(atob(window.daimei09[name]),c=>c.charCodeAt(0));delete window.daimei09[name];
 return new Response(bytes,{headers:{'content-length':String(bytes.length)}})
}
// Retain the original chapter and part identifiers. Vectors use glTF +Y up.
const hallViewer=byId('hall-viewer'), picker=byId('hall-focus'), roofButton=byId('roof-toggle'), reset=byId('hall-reset');
const info=byId('hall-status'), poster=hallViewer.querySelector('.viewer-poster');
const chips=[...document.querySelectorAll('[data-part]')];
const compact=matchMedia('(max-width:760px), (pointer:coarse) and (max-width:1024px)').matches;
const tier=compact?'lite':'desk';
const tierName=compact?'轻量':'精细';
// eye, pivot, horizontal field of view in degrees (reference aspect ratio 1.58)
const views={
 archL:[[-3.36,-2.52,-8.15],[-5.99,-2.57,-8.49],61],
 archR:[[3.39,-2.61,-8.75],[5.99,-2.63,-8.34],61],
 home:[[12.6,3.8,22],[0,-1.72,-2.85],65],
 gate:[[0,.59,22.1],[0,-1.95,0],50],
 ridge:[[3.65,.77,8.02],[0,.02,0],61],
 court:[[6.5,14,4.6],[0,-3,-6.2],62],
 rear:[[.22,-2.34,-9.97],[-.11,-2.42,-15.15],78],
 wall:[[-3.21,-2.53,-11.9],[-5.74,-2.63,-11.85],91],
 entry:[[-.6,-2.77,6.66],[-.12,-2.23,1.97],66],
 beam:[[.8,-2.41,-1.45],[2.4,-1.53,-1.54],68],
 window:[[-3.66,-2.46,4.15],[-4.37,-2.74,1.89],47],
 lamp:[[1.24,-2.46,4.81],[2.18,-2.07,2.80],37],
 couplet:[[-.11,-2.93,5.22],[-.07,-2.83,1.18],49],
 east:[[5.025,-2.14,-5.93],[5.87,-2.14,-5.94],81],
 zhong:[[4.17,-2.12,-1.44],[5.87,-2.17,-1.31],49],
 west:[[-5.025,-2.12,-5.77],[-5.87,-2.12,-5.76],82],
 jie:[[-4.17,-2.12,-1.51],[-5.87,-2.15,-1.6],49],
 drum:[[3.48,-2.77,-.46],[5.09,-3.23,1.11],60],
 altar:[[-.14,-.73,-10.86],[-.11,-.21,-13.52],58],
 stone:[[6.72,-2.11,10.32],[4,-3.21,6.25],61],
 well:[[-.59,-3.38,-3.06],[-.12,-2.88,-8.3],86],
 pillar:[[-1.898,-3.271,-7.293],[-2.804,-3.791,-8.999],41],
 vessel:[[1.555,-2.912,-3.666],[-.077,-4.145,-5.862],36],
 plaza:[[-1.602,-2.03,8.352],[-3.552,-2.92,3.837],57],
 roof:[[13.7,20.1,12.68],[0,-2,-5.05],66],
 open:[[13.7,20.1,12.68],[0,-2,-5.05],66]
};
const anchors={gate:[-.05,-3.16,2.21],court:[-.07,-3.9,-5.85],ridge:[0,.53,.14],rear:[-.11,-1.45,-14.53],beam:[2.51,-1.42,-1.33]};
const partsFor={archL:'court',archR:'court',lamp:'entry',altar:'rear',well:'court',vessel:'court',pillar:'court',roof:'ridge'};
let current='home',active='gate',cut=false,beforeOpen='home',hall=null,request=null;
const vec=xyz=>new THREE.Vector3(...xyz);
const controlsLocked=b=>{picker.disabled=roofButton.disabled=reset.disabled=b};
// 09C: keep video audio within the current section. Never resume automatically.
const media=[riverVideo,film];
const haltMedia=()=>media.forEach(v=>v.pause());
for(const video of media){
 video.addEventListener('play',()=>{for(const v of media)if(v!==video)v.pause()});
 new IntersectionObserver(entries=>{if(!entries.at(-1).isIntersecting&&!video.paused&&!document.fullscreenElement&&document.pictureInPictureElement!==video)video.pause()}).observe(video);
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!document.pictureInPictureElement)haltMedia()});
window.addEventListener('pagehide',haltMedia);
function revealViewer(el){
 const box=el.getBoundingClientRect(),nav=document.querySelector('.topbar').getBoundingClientRect().height;
 if(box.top<nav||box.bottom>innerHeight){
  const gap=Math.max(6,(innerHeight-nav-box.height)/2);
  window.scrollTo({top:scrollY+box.top-nav-gap,behavior:'instant'});
 }
}
function makeRetry(){
 const retry=document.createElement('button');retry.id='hall-retry';retry.className='button accent';retry.type='button';retry.hidden=true;
 retry.textContent='重试载入前祠堂';retry.onclick=()=>warmHall();
 hallViewer.append(retry);return retry;
}
function keyboardViewer(h){
 hallViewer.addEventListener('keydown',ev=>{
  if(ev.target!==hallViewer||ev.ctrlKey||ev.altKey||ev.metaKey)return;
  const delta={ArrowLeft:-.12,ArrowRight:.12,ArrowDown:.09,ArrowUp:-.09};
  const {camera,controls}=h;
  if(ev.key in delta){
   const s=new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
   if(['ArrowLeft','ArrowRight'].includes(ev.key))s.theta+=delta[ev.key];else s.phi+=delta[ev.key];
   camera.position.setFromSpherical(s.makeSafe()).add(controls.target)
  }else if(['+','=','-','_'].includes(ev.key)){
   camera.position.sub(controls.target).multiplyScalar(['+','='].includes(ev.key) ? .85 : 1/.85).add(controls.target)
  }else if(ev.key==='Home')moveTo('home');
  else return;
  ev.preventDefault();controls.update();h.dirty=true;
 })
}
// Major wall volumes only. The apertures, lettering and sculpture stay out of the blocker set.
const blockers=[[0.0, -1.625, -18.19, 12.072, 3.083, 0.294], [-6.038, -1.53, -1.053, 0.297, 3.747, 6.435], [-6.038, -2.428, -5.877, 0.297, 1.918, 3.235], [6.038, -1.53, -1.053, 0.297, 3.747, 6.435], [6.038, -2.428, -5.877, 0.297, 1.918, 3.235], [-4.368, -2.739, 1.987, 2.942, 1.298, 0.306], [4.368, -2.739, 1.987, 2.942, 1.298, 0.306], [-6.04, -1.6, -12.92, 0.26, 3.15, 10.6], [6.04, -1.6, -12.92, 0.26, 3.15, 10.6]].map(([x,y,z,w,h,d])=>new THREE.Box3().setFromCenterAndSize(vec([x,y,z]),vec([w,h,d])));
const ray09=new THREE.Ray(),hit09=new THREE.Vector3();
function occluded(cam,node){
 ray09.origin.copy(cam);ray09.direction.subVectors(node,cam).normalize();
 const limit=cam.distanceTo(node)-.1;
 return blockers.some(b=>ray09.intersectBox(b,hit09)&&hit09.distanceTo(cam)<limit)
}


const retryHall=makeRetry();
function card(k){
 active=k;
 const p=parts[k];
 byId('part-img').src='assets/'+p.image+'.webp';byId('part-img').alt=p.name+'的现场照片';
 byId('part-credit').textContent=p.credit;byId('part-text').textContent=p.text;byId('part-title').textContent=p.name;
 for(const chip of chips){const on=chip.dataset.part===k;chip.classList.toggle('selected',on);chip.setAttribute('aria-pressed',String(on))}
}
function moveTo(k,hidden=['court','open'].includes(k)){
 if(!Object.hasOwn(views,k))return;
 current=k;cut=hidden;
 card(k==='open'?'court':partsFor[k]|| (Object.hasOwn(parts,k)?k:'gate'));
 picker.value=Array.from(picker.options).some(o=>o.value===k)?k:'';
 if(!hall)return;
 const {camera,controls,renderer,roof}=hall;
 if(roof.visible===cut){roof.visible=!cut;renderer.shadowMap.needsUpdate=true}
 roofButton.textContent=cut?'显示屋盖':'隐藏屋盖';roofButton.setAttribute('aria-pressed',String(cut));
 // Avoid flying through the roof and walls when crossing rooms.
 const [eye,aim]=views[k];camera.position.copy(vec(eye));controls.target.copy(vec(aim));camera.zoom=1;
 hall.frame();controls.update();hall.dirty=true;
 info.textContent='前祠堂 v09 · '+tierName+'档';
}
function go(k){
 moveTo(k);warmHall();
 revealViewer(hallViewer);
}
picker.onchange=()=>go(picker.value||'home');
chips.forEach(c=>c.onclick=()=>go(c.dataset.part));
reset.onclick=()=>moveTo('home');
roofButton.onclick=()=>{
 if(cut){moveTo(current==='open'?beforeOpen:'roof',false)}
 else {beforeOpen=current;moveTo('open',true)}
};
byId('record-locate').onclick=()=>{
 const key=['window','couplet','stone'][selectedRecord];
 recordTrigger=hallViewer;recordDialog.close();location.hash='hall';go(key);
};
function mark(h){
 const {camera,markers,controls,renderer}=h;
 const W=renderer.domElement.clientWidth,H=renderer.domElement.clientHeight;
 const occupied=[];
 const wide=['home','gate','ridge','court','open','roof'].includes(current);
 const facing=camera.position.z>3.7, overhead=camera.position.y>1.6;
 const tool=hallViewer.querySelector('.viewer-tools');
 for(const {node,button,key} of markers){
  const v=node.clone().project(camera);
  const x=(v.x+1)*.5*W,y=(1-v.y)*.5*H;
  const eligible=key==='ridge'?!cut&&((facing&&camera.position.y> -2.45)||(overhead&&camera.position.z> -5.2)):key==='gate'?facing&&(!cut?camera.position.y<6&&current!=='ridge':overhead):cut&&overhead;
  // Offset only labels, retaining the original 3D anchors.
  const test=(u,v)=>u>20&&u<W-20&&v>tool.offsetHeight+30&&v<H-38&&!occupied.some(p=>Math.hypot(p.x-u,p.y-v)<38);
  const choice=[[0,0],[38,0],[-38,0],[26,26],[-26,26],[0,-38],[0,38],[45,-19],[-45,-19]].find(([dx,dy])=>test(x+dx,y+dy));
  button.hidden=!wide||!eligible||camera.position.y< -4.35||occluded(camera.position,node)||v.z< -1||v.z>1||x<19||x>W-19||y<20||y>H-24||!choice;
  if(button.hidden)continue;
  const [dx,dy]=choice;
  occupied.push({x:x+dx,y:y+dy});button.style.left=(x+dx)+'px';button.style.top=(y+dy)+'px';
  button.style.setProperty('--leader',Math.max(0,Math.hypot(dx,dy)-14)+'px');
  button.style.setProperty('--angle',Math.atan2(-dy,-dx)+'rad');
  button.classList.toggle('current',active===key);
 }
}
const arr=new Uint8Array(256*256);let seed=907;
for(let i=0;i<arr.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;arr[i]=seed>>>24}
const fleck=new THREE.DataTexture(arr,256,256,THREE.RedFormat);fleck.wrapS=fleck.wrapT=THREE.RepeatWrapping;fleck.generateMipmaps=true;fleck.magFilter=THREE.LinearFilter;fleck.minFilter=THREE.LinearMipMapLinearFilter;fleck.needsUpdate=true;
function grain(mat){
 // Fixed in world space. Fade when a grain is smaller than a pixel.
 mat.onBeforeCompile=shader=>{
 shader.vertexShader='varying vec3 w09;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nw09=(modelMatrix*vec4(position,1.)).xyz;');
 shader.uniforms.patina09={value:fleck};
 shader.fragmentShader='uniform sampler2D patina09; varying vec3 w09;\nfloat speck09(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z)-.5;}\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nvec2 uv09=vec2(w09.x+.42*w09.z,w09.y-.78*w09.z);float d09=length(fwidth(w09));diffuseColor.rgb*=1.+.14*(texture2D(patina09,uv09*.043).r-.5)+.24*(texture2D(patina09,uv09*.33).r-.5)+.35*(texture2D(patina09,uv09*1.06).r-.5);diffuseColor.rgb*=1.+.085*speck09(floor(w09*27.))*(1.-smoothstep(.006,.038,d09))+.17*speck09(floor(w09*165.))*(1.-smoothstep(.002,.010,d09));');
 };
}

async function startHall(){
 const res=await localAsset('front-hall-v09-'+tier);
 if(!res.ok)throw Error('模型读取失败 '+res.status);
 const total=Number(res.headers.get('content-length'))||(compact?4336244:9211524);
 let bytes=0,last=-1;
 const stream=res.body.pipeThrough(new TransformStream({transform(chunk,sink){
  bytes+=chunk.length;const pct=Math.min(100,Math.floor(100*bytes/total));
  if(pct>last+3){info.textContent='载入前祠堂 · '+pct+'%';last=pct}sink.enqueue(chunk)
 }})).pipeThrough(new DecompressionStream('gzip'));
 const raw=await new Response(stream).arrayBuffer();
 const {scene:model}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(raw,'');
 const roof=model.getObjectByName('ROOF_TOGGLE');if(!roof?.children.length)throw Error('屋盖分组缺失');
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(40,1,.026,155);
 const renderer=makeRenderer(hallViewer);
 renderer.toneMapping=THREE.NoToneMapping;
 renderer.setPixelRatio(Math.min(devicePixelRatio,compact?1.4:1.65));
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
 const sky=new THREE.HemisphereLight(0xf3f8ff,0xe4dbd4,2.85),sun=new THREE.DirectionalLight(0xfff4e8,1.72);
 sun.position.set(-11,19,9);sun.target.position.set(0,-1,-5);sun.castShadow=true;
 const sc=sun.shadow.camera;Object.assign(sc,{left:-16,right:16,top:15,bottom:-15,near:.5,far:55});sc.updateProjectionMatrix();
 sun.shadow.mapSize.setScalar(compact?1024:2048);sun.shadow.bias=-.00022;sun.shadow.normalBias=.018;
 const shrine=new THREE.PointLight(0xffebd7,25,5.2,2);shrine.position.set(-.25,-1.25,-11.74);
 scene.add(sky,sun,sun.target,shrine,model);
 model.traverse(x=>{if(!x.isMesh)return;x.castShadow=x.receiveShadow=true;
  if(x.material.map)x.material.map.anisotropy=4;else if(!/gold|water/.test(x.material.name))grain(x.material)});
 
// A shallow stone apron, raking light and distant haze. No skyline survey is implied.
const environment=new THREE.Group();scene.add(environment);
const haze=new THREE.FogExp2(0xc2c1b1,.019);scene.fog=haze;
const stoneD=new THREE.MeshStandardMaterial({roughness:.91,metalness:0});
stoneD.onBeforeCompile=sh=>{
 sh.vertexShader='varying vec3 slate;\n'+sh.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nslate=(modelMatrix*vec4(transformed,1.)).xyz;');
 sh.fragmentShader=`varying vec3 slate;
 float hashD(vec2 p){return fract(sin(dot(p,vec2(23.41,55.29)))*4375.91);}
 float grainD(vec2 p){vec2 a=floor(p),b=smoothstep(0.,1.,fract(p));return mix(mix(hashD(a),hashD(a+vec2(1,0)),b.x),mix(hashD(a+vec2(0,1)),hashD(a+1.),b.x),b.y);}
 `+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec2 p=slate.xz; vec2 q=p/vec2(1.24,.58);q.x+=.5*mod(floor(q.y),2.);
 vec2 f=abs(fract(q)-.5);float line=smoothstep(.473,.498,max(f.x,f.y))*(1.-smoothstep(10.,23.,length(p-cameraPosition.xz)));
 float ao=length(max(abs(p+vec2(0,4.16))-vec2(6.19,14.15),0.));
 float amt=.193+.045*hashD(floor(q))+.061*grainD(p*3.)+.036*grainD(p*35.)-.048*line;
 float cloud=grainD(.21*p)*.65+grainD(.8*p)*.28+grainD(2.5*p)*.07;
 float edge=smoothstep(6.,16.,abs(p.x))+smoothstep(10.,18.,p.y);
 amt*=mix(.36,1.,smoothstep(0.,1.32,ao))*(1.-.4*smoothstep(.38,.74,cloud)*min(1.,edge));
 diffuseColor.rgb=mix(vec3(1.02,.941,.798)*amt,vec3(.22,.257,.19),smoothstep(14.,35.,length(p-vec2(0,-5))));`);
};
const pavement=new THREE.Mesh(new THREE.PlaneGeometry(216,216),stoneD);
pavement.position.y=-4.842;pavement.rotation.x=-Math.PI/2;pavement.receiveShadow=true;environment.add(pavement);
const dome=new THREE.Mesh(new THREE.SphereGeometry(103,48,24),new THREE.ShaderMaterial({
 side:THREE.BackSide,depthWrite:false,uniforms:{warm:{value:0}},
 vertexShader:'varying vec3 dv;void main(){dv=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 dv;uniform float warm;
 void main(){vec3 d=normalize(dv);float a=atan(d.z,d.x);
 float noise=sin(231.*a)*.002+sin(594.*a)*.0015+cos(115.*a)*.004+cos(53.*a)*.004;
 float h=.037+noise+.023*sin(9.*a)+.014*sin(21.*a)+.003*cos(93.*a);
 float h2=.019+noise*.81+.011*sin(12.*a)+.012*cos(29.*a)+.002*cos(123.*a);
 vec3 sky=mix(vec3(.87,.853,.78),vec3(.348,.536,.649),smoothstep(.0,.59,d.y));
 sky=mix(sky,vec3(.51,.597,.575),.41*(1.-smoothstep(h-.016,h+.009,d.y))*smoothstep(-.032,h,d.y));
 sky=mix(sky,vec3(.27,.393,.38),.39*(1.-smoothstep(h2-.009,h2+.004,d.y))*smoothstep(-.055,h2,d.y));
 sky=mix(sky,vec3(.762,.758,.695),1.-smoothstep(-.01,.027,d.y));sky+=vec3(.106,.017,-.085)*warm;gl_FragColor=vec4(sky,1.);}`}));
dome.renderOrder=-3;environment.add(dome);
sun.position.set(-12,12,4);sun.intensity=2.48;sky.intensity=2.13;
const glowRig=new THREE.Group();scene.add(glowRig);
for(const x of [-2.19,2.19]){let pt=new THREE.PointLight(0xffb360,0,4.2,2);pt.position.set(x,-2.22,3);glowRig.add(pt)}
const lightControl=byId('sunset');
lightControl.disabled=false;
lightControl.onclick=()=>{
 const warm=lightControl.getAttribute('aria-pressed')!=='true';
 lightControl.setAttribute('aria-pressed',String(warm));lightControl.textContent=warm?'日光':'斜阳';
 sun.position.set(...(warm?[13,7,6]:[-12,12,4]));sun.color.setHex(warm?0xffb06f:0xfff4e8);sky.intensity=warm?1.7:2.13;
 sky.color.setHex(warm?0xb6c6ef:0xf3f8ff);dome.material.uniforms.warm.value=+warm;
 glowRig.children.forEach(l=>l.intensity=warm?4.3:0);haze.color.setHex(warm?0xddc59c:0xc2c1b1);
 renderer.shadowMap.needsUpdate=true;h.dirty=true
};


 const controls=new OrbitControls(camera,renderer.domElement);
 controls.maxPolarAngle=Math.PI*.615;controls.minDistance=.16;controls.maxDistance=65;controls.zoomToCursor=true;
 const markers=Object.entries(anchors).map(([key,pos],i)=>{
   const button=document.createElement('button');button.type='button';button.className='marker';button.dataset.anchor=key;
   button.textContent=i+1;button.title=parts[key].name;button.setAttribute('aria-label',parts[key].name);
   button.onclick=()=>go(key);button.hidden=true;byId('hall-hotspots').append(button);
   return {key,node:vec(pos),button}
 });
 const frame=()=>{
  const a=camera.aspect;
  camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(views[current][2]/2))/Math.min(a,1.58)));
  camera.updateProjectionMatrix()
 };
 const h=hall={camera,controls,renderer,roof,markers,frame,dirty:true,shown:true};
 const resize=()=>{
  const w=hallViewer.clientWidth,hgt=hallViewer.clientHeight;if(!w||!hgt)return;
  camera.aspect=w/hgt;frame();renderer.setSize(w,hgt,false);h.dirty=true
 };
 new ResizeObserver(resize).observe(hallViewer);resize();
 keyboardViewer(h);controls.addEventListener('change',()=>{h.dirty=true});
 new IntersectionObserver(([e])=>{h.shown=e.isIntersecting;h.dirty=true}).observe(hallViewer);
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();poster.hidden=false;controlsLocked(true);byId('hall-hotspots').hidden=true;hallViewer.dataset.rendered='false';info.textContent='三维暂不可用，显示预览图'});
 renderer.domElement.addEventListener('webglcontextrestored',()=>{renderer.shadowMap.needsUpdate=true;h.dirty=true;controlsLocked(false);byId('hall-hotspots').hidden=false;info.textContent='前祠堂 v09 · '+tierName+'档'});
 moveTo(current,cut);controlsLocked(false);
 Object.assign(hallViewer.dataset,{version:'v09',tier,loaded:'true',bytes});
 function tick(){
  requestAnimationFrame(tick);
  if(!h.dirty||renderer.getContext().isContextLost())return;
  if(!h.shown && hallViewer.dataset.rendered==='true'){
   const bounds=hallViewer.getBoundingClientRect();
   if(bounds.bottom<0||bounds.top>innerHeight)return;
   h.shown=true;
  }
  h.dirty=false;
  if(camera.position.y< -4.35){camera.position.y=-4.35;camera.lookAt(controls.target)}
  dome.position.copy(camera.position);pavement.visible=true;renderer.render(scene,camera);mark(h);
  poster.hidden=true;
  Object.assign(hallViewer.dataset,{rendered:'true',view:current,roof:roof.visible?'on':'off',triangles:renderer.info.render.triangles,calls:renderer.info.render.calls,eye:camera.position.toArray().map(t=>t.toFixed(3)).join(',')})
 }
 tick()
}
let timer;
function warmHall(){
 if(request)return request;
 observer.disconnect();retryHall.hidden=true;info.textContent='正在载入前祠堂…';
 request=startHall().catch(e=>{console.warn('Hall fallback',e);controlsLocked(true);poster.hidden=false;retryHall.hidden=false;info.textContent='三维暂不可用，仍可浏览照片';request=null});
 return request
}
const navLinks=[...document.querySelectorAll('nav[aria-label="章节导航"] a')];
let queued=false;
function updateNav(){
 queued=false;const line=Math.min(innerHeight*.37,280);
 let section='';for(const link of navLinks){if(document.querySelector(link.hash).getBoundingClientRect().top<=line)section=link.hash}
 if(scrollY+innerHeight>=document.documentElement.scrollHeight-3)section='#film';
 for(const link of navLinks){if(link.hash===section)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current')}
}
for(const name of ['scroll','resize','load'])addEventListener(name,()=>{if(!queued){queued=true;requestAnimationFrame(updateNav)}},{passive:true});
updateNav();
const observer=new IntersectionObserver(([e])=>{
 clearTimeout(timer);if(e.isIntersecting)timer=setTimeout(warmHall,location.hash==='#market'?520:175)
});
observer.observe(hallViewer);
document.querySelectorAll('a[href="#hall"]').forEach(a=>a.addEventListener('click',warmHall));
if(location.hash==='#hall')warmHall();




const marketViewer = byId("market-viewer");
const stallButtons = [...document.querySelectorAll("[data-stall]")];
let market=null,chosenStall=-1,navigationTicket=0;
const resetMarket=byId("market-reset"),focusMarket=byId("market-focus");
function fitStand(cam){
 const narrow=cam.aspect<1.16;
 const at=marketViewer.dataset.mode;
 const base=({ferry:62,tea:52,shade:61,photo:57,pair:59})[at]||(at==='water'?68:at?.startsWith('detail')?(narrow?[69,62,62]:[51,54,51])[chosenStall]:(narrow?73:68));
 const scale=Math.min(1,cam.aspect/(at==='water'?1.10:['walk','ferry','shade'].includes(at)?.59:.88));
 cam.fov=Math.min(at==='water'?112:102,2*Math.atan(Math.tan(base*Math.PI/360)/scale)*180/Math.PI);
 cam.updateProjectionMatrix()
}
function moveMarket(i,detail=false) {
  if(!market)return;
  const camera=market.camera,small=camera.aspect<1.16;
  chosenStall=i;market.detail=detail;
  marketViewer.classList.toggle("close-view",detail);
  marketViewer.dataset.mode=i<0?"walk":(detail?"detail":"stand")+i;
  focusMarket.hidden=i<0;
  focusMarket.textContent=detail?"看全摊":"看工件";
  if(i<0){
    camera.position.set(-2.30,1.56,12.17);market.heading=small?.242:.109;market.pitch=-.038;
    byId("stall-title").textContent="沿河步道";
    byId("stall-text").textContent="拖动转身，按方向键或画面按钮前行。点摊名，到桌边细看。";
    stallButtons.forEach(b=>b.setAttribute("aria-pressed","false"));
  }else{
    const z=stalls[i].z;
    if(detail){
      const loc=i===2?[-4.71,1.68,z+.17]:i===1?[-4.26,1.438,z+.275]:[-4.11,1.47,z+.42];
      camera.position.set(...loc);
    }else camera.position.set(small?-2.28:-2.44,1.58,z+.42);
    const dx=camera.position.x+5.33,dz=camera.position.z-z;
    market.heading=Math.atan2(dx,dz);
    market.pitch=Math.atan2((detail?[1.132,1.112,.92][i]:1.445)-camera.position.y,Math.hypot(dx,dz));
  }
  fitStand(camera);
  camera.updateProjectionMatrix();
  market.applyView();
  byId("market-status").textContent=detail?stalls[i].name+" · 拖动细看":"方向键移动 · 拖动转向";
  marketViewer.focus({preventScroll:true});
}
resetMarket.addEventListener("click",()=>moveMarket(-1));
focusMarket.addEventListener("click",()=>{if(chosenStall>=0)moveMarket(chosenStall,!market.detail)});
marketViewer.addEventListener("keydown",e=>{if(e.key==="Escape"&&market)moveMarket(market.detail?chosenStall:-1)});
function showStall(i, goThere) {
  const stall = stalls[i];
  byId("stall-title").textContent=stall.name;
  byId("stall-text").textContent=stall.text;
  stallButtons.forEach((b,n) => b.setAttribute("aria-pressed",String(i===n)));
  if(goThere&&market)moveMarket(i);
}

function makeMarket(model) {
  const renderer = makeRenderer(marketViewer);
  const small=compact;
  renderer.setPixelRatio(Math.min(devicePixelRatio,small?1.4:1.65));
  renderer.setClearColor(0x8499b7);
  renderer.toneMappingExposure=.91;
  const scene=new THREE.Scene();
  scene.fog=new THREE.FogExp2(0x535f71,.020);
  const sky=new THREE.Mesh(new THREE.SphereGeometry(143,32,18),new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,
    vertexShader:"varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:'varying vec3 dir;void main(){float h=clamp(normalize(dir).y,0.,1.);gl_FragColor=vec4(mix(vec3(.57,.309,.219),vec3(.012,.053,.129),1.-exp(-7.6*h)),1.);\n#include <colorspace_fragment>\n}'
  }));
  scene.add(sky,model);
  scene.add(new THREE.HemisphereLight(0xabc7ef,0x656096,.89));
  const sun=new THREE.DirectionalLight(0xadcaef,.76);
  sun.position.set(5,9,3);
  scene.add(sun);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate=false;
  const taskLight=new THREE.SpotLight(0xffdc9d,1.24,3.6,1.19,.57,2);
  taskLight.castShadow=true;
  taskLight.shadow.mapSize.set(small?768:1536,small?768:1536);
  taskLight.shadow.camera.near=.11;
  taskLight.shadow.bias=-.00026;
  taskLight.shadow.normalBias=.002;
  scene.add(taskLight,taskLight.target);
  function stallLighting(){
    const z=THREE.MathUtils.clamp(Math.round((camera.position.z-8)/13),-2,0)*13+8;
    if(taskLight.position.z===z)return;
    taskLight.position.set(-4.941,2.079,z+.365);
    taskLight.target.position.set(-5.33,.76,z);
    renderer.shadowMap.needsUpdate=true;
  }
  const lightCode=String.raw`
    varying vec3 quay;
    float pool(vec3 v,vec3 n,float reach){
      float d=dot(v,v);
      return (.22+.78*max(0.,dot(v,n)*inversesqrt(.02+d)))/(reach+d);
    }
    float lane(float v,float p){return mod(v+p*.5,p)-p*.5;}
    vec3 streetLight(vec3 p,vec3 n){
      float stand=lane(p.z-8.,13.);
      float cart=lane(p.z-1.5,13.);
      float span=lane(p.z-8.,6.5);
      float lamp=lane(p.z-1.6,5.16);
      float r=pool(vec3(-5.13-p.x,1.97-p.y,-stand),n,.47)*1.42;
      r+=pool(vec3(-4.60-p.x,1.69-p.y,1.26-abs(stand)),vec3(n.xy,n.z*sign(stand)),.257)*.78;
      r+=pool(vec3(-1.44-p.x,1.72-p.y,-cart),n,.38)*1.46;
      r+=pool(vec3(-5.42-p.x,1.74-p.y,-cart),n,.44)*1.36;
      r+=pool(vec3(-3.16-p.x,2.81-p.y,-span),n,.92)*2.85;
      r+=pool(vec3(-6.73-p.x,2.41-p.y,-lamp),n,.58)*1.12;
      r+=pool(vec3(-.79-p.x,2.58-p.y,-stand),n,.5)*1.46;
      r+=pool(vec3(-4.12-p.x,2.03-p.y,1.46-abs(stand)),vec3(n.xy,n.z*sign(stand)),.18)*.82;
      r+=pool(vec3(-5.47-p.x,1.49-p.y,-lane(p.z-1.5,26.)),n,.42)*.78;
      r+=pool(vec3(1.72-p.x,.46-p.y,8.314-p.z),n,.255)*.79;
      r+=pool(vec3(-5.419-p.x,1.85-p.y,-lane(p.z-4.57,13.)),n,.65)*.85;
      float ao=1.;
      if(p.y<.15){
        float worn=sin(p.x*2.4+sin(p.z*4.))*sin(p.z*2.3+p.x*.63)*.5+.5;
        ao*=.85+.15*worn;
        vec2 edge=abs(vec2(p.x+5.39,stand))-vec2(.45,1.19);
        vec2 booth=abs(vec2(abs(p.x+3.47)-2.47,cart))-vec2(.59,.92);
        float shade=min(length(max(edge,vec2(0.))),length(max(booth,vec2(0.))));
        ao*=.29+.71*smoothstep(0.,.6,shade);
        ao*=.6+.4*smoothstep(0.,.42,abs(p.x+7.));
      }
      return vec3(r*ao,ao,max(0.,r-.5));
    }
  `;
  const tidalCam=new THREE.PerspectiveCamera(), ebb=new THREE.Matrix4(), skipped=[];
  const reflectTarget=new THREE.WebGLRenderTarget(small?352:720,small?240:448,{depthBuffer:true});
  const reflectUni={tideTime:{value:0},tidalMap:{value:reflectTarget.texture},tidalMat:{value:ebb}};
  let lastRenderE=0, settleE=0, recordedMode='', invalidE=true;
  const recordedPos=new THREE.Vector3(), recordedRot=new THREE.Quaternion();
  renderer.domElement.addEventListener('webglcontextrestored',()=>{invalidE=true});
  function drawReflection(now,rest){
    const mode=marketViewer.dataset.mode;
    const shift=recordedPos.distanceToSquared(camera.position),spin=recordedRot.angleTo(camera.quaternion);
    if(!rest&&!invalidE&&mode===recordedMode&&camera.aspect===tidalCam.aspect&&spin<.125&&shift<.08&&now-lastRenderE<(small?112:75)){
      settleE=now+112;
      return;
    }
    lastRenderE=now;recordedMode=mode;invalidE=false;settleE=0;
    recordedPos.copy(camera.position);recordedRot.copy(camera.quaternion);
  
    tidalCam.copy(camera);tidalCam.fov=Math.min(camera.fov+11,138);tidalCam.updateProjectionMatrix();
    tidalCam.position.y=-camera.position.y-THREE.MathUtils.lerp(.03,1.50,camera.position.x>0?1:THREE.MathUtils.smoothstep(-camera.rotation.y,.25,.93));
    tidalCam.rotation.set(-camera.rotation.x,camera.rotation.y,0,"YXZ");
    tidalCam.updateMatrixWorld(true);
    ebb.multiplyMatrices(tidalCam.projectionMatrix,tidalCam.matrixWorldInverse);
    for(const m of skipped)m.visible=false;
    renderer.setRenderTarget(reflectTarget);
    renderer.render(scene,tidalCam);
    renderer.setRenderTarget(null);
    for(const m of skipped)m.visible=true;
  }
  const tideHeader='uniform float tideTime; uniform sampler2D tidalMap; uniform mat4 tidalMat; vec3 shoreRGB(vec3 pos,vec2 jitter){vec4 a=tidalMat*vec4(pos,1.); vec2 u=a.xy/max(a.w,.01)*.5+.5;return texture2D(tidalMap,clamp(u+jitter,.003,.997)).rgb;}';
  const waterShader=String.raw`
    vec2 uv=quay.xz;
    float camDist=length(cameraPosition.xz-uv);
    float bends=sin(uv.y*2.+cos(uv.x*.9))+sin(uv.x*2.5-uv.y*.8);
    uv.x+=.036*bends;
    float scatter=sin(uv.x*111.+bends*6.+uv.y*3.57)*sin(uv.x*29.-uv.y*6.);
    float projected=uv.y+(uv.y-cameraPosition.z)*(11.85-uv.x)/max(.41,uv.x-cameraPosition.x);
    float ripple=sin(uv.x*61.+tideTime+sin(uv.y*6.+sin(uv.x*11.+tideTime*.61))*2.2)+.65*sin(uv.x*29.-uv.y*5.);
    float line=lane(mix(uv.y,projected,.84)-37.+ripple*.39+scatter*.5,5.6);
    float shore=lane(uv.y-8.+ripple*.19,13.);
    float reflections=exp(-abs(line)*4.3)*smoothstep(5.,11.,uv.x)+exp(-abs(shore)*4.)*exp(-uv.x*.33);
    outgoingLight = vec3(.022,.060,.081)*(.65+ripple*.069+scatter*.084+.08*bends+.12*sin(projected*1.34+ripple*.19))+vec3(1.,.45,.13)*reflections*(.75+.26*ripple+.17*scatter);
      vec2 axis=vec2(uv.x-2.31,(uv.y-5.9)*.31);
      float under=smoothstep(.54,1.03,length(axis)+.04*ripple);
      vec3 surfaceE=shoreRGB(quay,vec2(.004*ripple+.002*scatter,.016*ripple+.009*bends+.006*scatter));
      outgoingLight=outgoingLight*.70+surfaceE*vec3(.41,.48,.50);
      outgoingLight*=.29+.71*under;
      vec2 seek=uv-vec2(1.72,8.31);
      outgoingLight+=vec3(1.,.51,.15)*exp(-abs(seek.y-.53*seek.x+.11*ripple)*6.-abs(seek.x)*1.6)*(.81+.28*ripple);
      outgoingLight+=vec3(.021,.019,.012)*smoothstep(.76,1.36,ripple)*exp(-abs(length(axis)-1.)*4.);

  `;
  const laterite=String.raw`
     float glint=sin(37.*quay.x+18.*quay.z)*sin(quay.z*64.-quay.x*5.);
     float wearE=smoothstep(-.72,.83,.53*sin(1.7*quay.x+quay.z*1.34)+.36*sin(quay.z*6.3-quay.x*3.6)+.27*sin(quay.z*13.4+quay.x*4.9));
     vec3 gh=shoreRGB(quay,vec2(glint*.003,glint*.008+normal.x*.012));
     float vAngle=1.-smoothstep(.05,.86,abs(normalize(cameraPosition-quay).y));
     outgoingLight=outgoingLight*vec3(.69,.69,.78)*(.91+.15*wearE)+gh*(.023+.20*wearE)*vAngle*(.7+.29*glint);
  const vec3 contactF[33]=vec3[](vec3(-6.011,8.661,.175),vec3(-6.032,8.748,.061),vec3(-6.063,8.532,.061),vec3(-6.015,-4.421,.175),vec3(-6.011,-4.303,.061),vec3(-6.054,-4.532,.061),vec3(-6.010,-18.471,.175),vec3(-6.031,-18.375,.061),vec3(-5.990,-18.630,.061),vec3(-3.950,-8.680,.175),vec3(-3.755,-8.661,.061),vec3(-3.932,-8.739,.061),vec3(-4.104,-5.936,.175),vec3(-4.129,-6.001,.061),vec3(-4.068,-5.834,.061),vec3(-3.920,-7.780,.175),vec3(-3.870,-7.779,.061),vec3(-4.063,-7.659,.061),vec3(-5.075,3.681,.175),vec3(-5.133,4.070,.061),vec3(-4.938,4.041,.061),vec3(-1.675,6.510,.175),vec3(-1.620,6.495,.061),vec3(-1.735,6.497,.061),vec3(-1.694,1.580,.175),vec3(-1.808,1.650,.061),vec3(-1.530,1.364,.061),vec3(-3.614,1.000,.175),vec3(-3.586,0.964,.061),vec3(-3.705,1.185,.061),vec3(-3.610,-15.830,.175),vec3(-3.672,-16.013,.061),vec3(-3.568,-15.759,.061));
  float groundF=0.;
  for(int h=0;h<33;h++){
   vec3 q=contactF[h];vec2 d=(quay.xz-q.xy)*vec2(1.,.88);
   float w=max(0.,1.-dot(d,d)/q.z);
   groundF+=w*w*(.91-3.3*q.z);
   if(q.z>.15){
    vec2 moved=d+vec2(-.182,.187);
    vec2 penumbraF=vec2(moved.x+moved.y,(moved.y-moved.x)*.42);
    float weight=max(0.,1.-dot(penumbraF,penumbraF)*3.);
    groundF+=.38*weight*weight;
   }
  }
  outgoingLight*=max(.24,1.-groundF);
  `;
  const lampShader=String.raw`
    vec3 wallNormal=inverseTransformDirection(normal,viewMatrix);
    vec3 warmth=streetLight(quay,wallNormal);
    float shade=1.-.71*(1.-getShadowMask())*(1.-smoothstep(1.56,2.36,abs(quay.x+5.26)));
    outgoingLight=outgoingLight*warmth.g+diffuseColor.rgb*vec3(1.,.545,.242)*warmth.r*shade*.85;
    vec3 highlight=normalize(vec3(-.45,-.86,.4)+normalize(vViewPosition));
    if(quay.y<.06){
      float contact=length(max(abs(quay.xz-vec2(-.73,5.9))-vec2(.25,.75),0.));
      float seat=length(max(vec2(abs(quay.x+.8),abs(lane(quay.z-10.62,6.5)))-vec2(.25,.92),0.));
      float patchE=sin(quay.z*.9)*sin(quay.x*1.56+quay.z*.77)+.38*sin(quay.x*3.+quay.z*1.1);
      outgoingLight*=.873+.109*patchE;
      outgoingLight*=1.-.54*exp(-4.*min(contact,seat));
      outgoingLight*=1.-.49*exp(-3.*length(vec2(quay.x+4.91,lane(quay.z-4.57,6.5))));
    }
    outgoingLight+=.059*pow(max(dot(normal,highlight),0.),22.)*warmth.b*(1.-roughnessFactor)*vec3(1.,.7,.45);
  `;
  model.traverse(item=>{
    if(!item.isMesh)return;
    const mat=item.material;
    const water=mat.name.includes('缓流'),wet=mat.name.includes('旧红砖铺地');
    if(wet||water)skipped.push(item);
    mat.side=THREE.DoubleSide;
    if(/叶群|三角梅/.test(mat.name)){mat.emissive.copy(mat.color).multiplyScalar(.20);mat.roughness=.94}
    if(mat.map)mat.map.anisotropy=small?2:4;
    item.castShadow=/craft|wooden|basket|pottery|杉木|街坊 /.test(item.name);
    item.receiveShadow=true;
    if(mat.name.includes('釉彩'))mat.color.lerp(new THREE.Color(0x988675),.109);
    if(mat.map)mat.map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
    if(mat.name==='灯火')mat.emissiveIntensity=5;
    if(mat.name==='纱灯')mat.emissiveIntensity=1.85;
    if(mat.name==='灯罩绢')mat.emissiveIntensity=2.1;
    if(mat.name==='生宣灯芯')mat.emissiveIntensity=1.62;
    mat.customProgramCacheKey=()=>water?"water03":wet?"quayFeet07":"glow03";
    mat.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 quay;\n'+shader.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nquay=(modelMatrix*vec4(transformed,1.)).xyz;');
      if(wet||water)Object.assign(shader.uniforms,reflectUni);
      shader.fragmentShader=(wet||water?tideHeader:'')+lightCode+shader.fragmentShader.replace('#include <shadowmap_pars_fragment>','#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>').replace('#include <opaque_fragment>',(water?waterShader:wet?lampShader+laterite:lampShader)+'\n#include <opaque_fragment>');
    };
  });
  // Glow limited to the actual light positions, with depth testing against roof and canvas.
  const lights=[];
  function garland(a,b,sag,num=15){
    for(let i=0;i<num;i++){
      const u=i/num;
      lights.push(a[0]+u*(b[0]-a[0]),a[2]+u*(b[2]-a[2])-4*sag*u*(1-u)-.105,-a[1]-u*(b[1]-a[1]));
    }
  }
  for(let i=0;i<11;i++){
    const y=-21+6.5*i;
    if(i%2===0)garland([-.273,y,3.50],[-6.758,y,3.74],.51,12);
    if(i<10)for(const [x,z] of [[-.273,3.44]])garland([x,y,z],[x,y+6.5,z],.41);
  }
  const glowGeometry=new THREE.BufferGeometry();
  glowGeometry.setAttribute('position',new THREE.Float32BufferAttribute(lights,3));
  const glowMat=new THREE.ShaderMaterial({depthWrite:false,transparent:true,blending:THREE.AdditiveBlending,
    uniforms:{scale:{value:200}},
    vertexShader:'uniform float scale;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(scale/(-p.z),3.,150.);}',
    fragmentShader:'void main(){float a=max(0.,1.-2.*length(gl_PointCoord-.5));gl_FragColor=vec4(1.,.57,.23,.44*a*a*a);}'
  });
  scene.add(new THREE.Points(glowGeometry,glowMat));
  const camera=new THREE.PerspectiveCamera(62,1,.033,198);
  camera.rotation.order="YXZ";
  camera.position.set(-2.30,1.56,12.17);



  const pickables=[];
  const surfaces = new THREE.PlaneGeometry(1.36,.45);
  const hitMaterial = new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false});
  for (const [i,stall] of stalls.entries()) {
    const board = new THREE.Mesh(surfaces,hitMaterial);
    board.position.set(-4.284,2.286,stall.z);
    board.rotation.y = Math.PI/2;
    board.userData.stall=i;
    scene.add(board);
    pickables.push(board);
  }
  const state={renderer, scene, camera, heading:.22,pitch:-.025,inView:true,dirty:true,detail:false};
  const movement=new Set();
  const aliases={ArrowUp:"forward",w:"forward",ArrowDown:"back",s:"back",ArrowLeft:"left",a:"left",ArrowRight:"right",d:"right"};
  state.applyView=()=>{state.dirty=true;camera.rotation.set(state.pitch,state.heading,0,"YXZ")};
  function resize() {
    const {width,height}=marketViewer.getBoundingClientRect();
    camera.aspect=width/height;fitStand(camera);
    camera.updateProjectionMatrix();
    renderer.setSize(width,height,false);
    glowMat.uniforms.scale.value=height*.39*renderer.getPixelRatio();
    state.dirty=true;
  }
  new ResizeObserver(resize).observe(marketViewer);
  new IntersectionObserver(([entry])=>{state.inView=entry.isIntersecting;if(!state.inView) movement.clear();else state.dirty=true;}).observe(marketViewer);
  resize();
  marketViewer.addEventListener('focusout',e=>{if(!marketViewer.contains(e.relatedTarget))movement.clear()});
  marketViewer.addEventListener("keydown",event=>{
    if(event.target.tagName==='SELECT')return;const dir=aliases[event.key];
    if(!dir) return;
    event.preventDefault();
    movement.add(dir);
  });
  window.addEventListener("keyup",event=>movement.delete(aliases[event.key]));
  window.addEventListener("blur",()=>movement.clear());
  document.querySelectorAll("[data-move]").forEach(button=>{
    const dir=button.dataset.move;
    button.addEventListener("pointerdown",event=>{
      button.setPointerCapture(event.pointerId);
      step(dir,.22);
      movement.add(dir);
    });
    for(const type of ["pointerup","pointercancel","lostpointercapture"]) button.addEventListener(type,()=>movement.delete(dir));
    button.addEventListener("click",event=>{if(event.detail===0) step(dir,.58);});
  });
  let drag=null;
  const canvas=renderer.domElement;
  const cover=marketViewer.querySelector('.viewer-poster');
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();movement.clear();drag=null;marketViewer.dataset.rendered='false';
    marketViewer.classList.add('recovering');canvas.hidden=true;cover.hidden=false;
    byId('market-status').textContent='三维暂不可用，显示集市预览图';
  });
  canvas.addEventListener('webglcontextrestored',()=>{
    marketViewer.classList.remove('recovering');canvas.hidden=false;cover.hidden=true;
    renderer.shadowMap.needsUpdate=true;state.dirty=true;
    byId('market-status').textContent='已恢复 · 拖动转向';
  });
  const ray=new THREE.Raycaster();
  canvas.addEventListener("pointerdown",event=>{
    canvas.setPointerCapture(event.pointerId);
    marketViewer.focus({preventScroll:true});
    drag={x:event.clientX,y:event.clientY,delta:0};
  });
  canvas.addEventListener("pointermove",event=>{
    if(!drag) return;
    const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
    drag.delta+=Math.abs(dx)+Math.abs(dy);
    state.heading-=dx*.005;
    state.pitch=THREE.MathUtils.clamp(state.pitch-dy*.004,-1.35,.88);
    drag.x=event.clientX;drag.y=event.clientY;state.dirty=true;
  });
  canvas.addEventListener("pointercancel",()=>{drag=null;});
  canvas.addEventListener("pointerup",event=>{
    if(drag && drag.delta<6){
      const rect=canvas.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(2*(event.clientX-rect.x)/rect.width-1,1-2*(event.clientY-rect.y)/rect.height),camera);
      const hit=ray.intersectObjects(pickables)[0];
      if(hit&&!state.detail) showStall(hit.object.userData.stall,true);
    }
    drag=null;
  });

  function step(dir, distance) {
    if(['water','tea','ferry','shade','pair','photo'].includes(marketViewer.dataset.mode))moveMarket(-1);if(state.detail)moveMarket(chosenStall);state.dirty=true;
    const side = (dir==="right"?1:0)-(dir==="left"?1:0);
    const fore = (dir==="forward"?1:0)-(dir==="back"?1:0);
    const safeX=camera.position.x,safeZ=camera.position.z;
    camera.position.x = THREE.MathUtils.clamp(camera.position.x + (side*Math.cos(state.heading)-fore*Math.sin(state.heading))*distance,-4.11,-2.17);
    camera.position.z = THREE.MathUtils.clamp(camera.position.z - (fore*Math.cos(state.heading)+side*Math.sin(state.heading))*distance,-38,18.3);
  for(const [x,y] of [[-6.011, -8.661], [-6.015, 4.421], [-6.01, 18.471], [-3.95, 8.68], [-4.104, 5.936], [-3.92, 7.78], [-5.075, -3.681], [-1.675, -6.51], [-1.694, -1.58], [-3.614, -1.0], [-3.61, 15.83]]){
   if(Math.hypot(camera.position.x-x,camera.position.z+y)<.565){
    if(Math.hypot(safeX-x,camera.position.z+y)>.565)camera.position.x=safeX;
    else if(Math.hypot(camera.position.x-x,safeZ+y)>.565)camera.position.z=safeZ;
    else {camera.position.x=safeX;camera.position.z=safeZ}
   }
  }
  }
  let previous=performance.now();
  function tick(now) {
    requestAnimationFrame(tick);
    const dt=Math.min(.045,(now-previous)/1000);
    previous=now;
    if(!state.inView||renderer.getContext().isContextLost()) return;
    movement.forEach(dir=>step(dir,dt*3.4));
    const restE=settleE>0&&now>=settleE;const movingE=state.dirty||restE;
    if(!movingE&&(reducedMotion||!['ferry','water'].includes(marketViewer.dataset.mode)||now-(state.lastE||0)<(small?100:65)))return;
    reflectUni.tideTime.value=reducedMotion?0:now*.00138;state.lastE=now;
    state.applyView();
    stallLighting();sky.position.copy(camera.position);if(movingE)drawReflection(now,restE);
    renderer.render(scene,camera);
    state.dirty=false;marketViewer.dataset.rendered="true";marketViewer.dataset.version="v07";
    marketViewer.dataset.draws=renderer.info.render.calls;
    marketViewer.dataset.triangles=renderer.info.render.triangles;
    marketViewer.dataset.position=camera.position.toArray().map(v=>v.toFixed(2)).join(",");
  }
  requestAnimationFrame(tick);
  return state;
}

let marketRequest;
let marketBytes=null;
function fetchMarket(){
  if(marketBytes)return marketBytes;
  const status=byId("market-status");
  marketBytes=(async()=>{
    const res=await localAsset('market-v07');
    if(!res.ok)throw new Error("Market "+res.status);
    let received=0,previous=-5;
    const total=Number(res.headers.get("content-length"))||11741630;
    const stream=res.body.pipeThrough(new TransformStream({transform(chunk,sink){
      received+=chunk.byteLength;
      const pct=Math.min(100,Math.floor(100*received/total));
      if(pct>=previous+4||pct===100){
        previous=pct;
        if(byId("market-open").disabled)status.textContent="载入集市 · "+pct+"%";
      }
      sink.enqueue(chunk);
    }})).pipeThrough(new DecompressionStream("gzip"));
    return await new Response(stream).arrayBuffer();
  })();
  marketBytes.catch(()=>{marketBytes=null});
  return marketBytes;
}
function prepareMarket(){
  if(!market&&!marketRequest&&!navigator.connection?.saveData)fetchMarket();
}
document.querySelector('nav a[href="#market"]')?.addEventListener("click",prepareMarket);
if(location.hash==="#market")prepareMarket();



function openMarket() {
  if (marketRequest) return marketRequest;
  const openButton=byId("market-open");
  const status=byId("market-status");
  openButton.disabled = true;
  status.textContent="正在载入集市模型…";
  marketRequest=(async () => {
    try{
      const raw=await fetchMarket();
      marketBytes=null;
      status.textContent="正在展开工件细节…";
      const {scene:model}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(raw,"");
      market=makeMarket(model);
      byId("market-start").hidden=true;
      marketViewer.querySelector(".viewer-poster").hidden=true;
      marketViewer.classList.add("running");marketViewer.querySelector(".market-actions").hidden=false;moveMarket(-1);
      status.textContent="方向键移动 · 拖动转向";
      marketViewer.focus({preventScroll:true});
      return true;
    } catch(error) {
      console.warn('Market fallback',error);
      status.textContent="三维暂未载入，仍可查看各展位效果";
      openButton.disabled = false;
      openButton.textContent="重试进入集市";
      return false;
    }
  })();
  marketRequest.then(entered => { if (!entered) marketRequest=null; });
  return marketRequest;
}
byId("market-open").addEventListener("click",openMarket);

const captureButton = byId("capture-open");
captureButton.addEventListener("click", () => {
  captureButton.disabled = true;
  byId("capture-status").textContent = "正在载入高斯泼溅试样…";
  const script = document.createElement("script");
  script.src = "assets/capture.bundle.js";
  script.onerror = () => {
    byId("capture-status").textContent = "试样未载入，显示预览图";
    captureButton.disabled=false;captureButton.textContent='重试载入三维试样';
  };
  document.head.append(script);
});
stallButtons.forEach((button,i)=>button.addEventListener("click",async()=>{
  const image = ["market-observe","market-demo","market-try"][i];
  const poster=marketViewer.querySelector(".viewer-poster");
  if (!market) {
    poster.src="assets/"+image+"-v07.webp";
    poster.alt=stalls[i].name+"展位的三维模型效果图";
  }
  showStall(i,false);const ticket=++navigationTicket;
  const entered=await openMarket();
  if (entered && ticket===navigationTicket) {showStall(i,true);revealViewer(marketViewer);}
}));

let expanded=null,originFocus;
for(const id of ['hall','market']){
 const area=byId(id+'-viewer'),button=byId(id+'-zoom');
 button.onclick=()=>{
  const on=expanded!==area;
  if(on)originFocus=document.activeElement;
  document.body.classList.toggle('immersive',on);
  area.classList.toggle('enlarged',on);button.setAttribute('aria-pressed',String(on));button.textContent=on?'收起':'放大';
  expanded=on?area:null;
  if(on)area.focus({preventScroll:true});else originFocus?.focus({preventScroll:true});
 }
}
document.addEventListener('keydown',e=>{
 if(!expanded)return;
 if(e.key==='Escape'){e.stopPropagation();expanded.querySelector('.zoomD').click()}
 else if(e.key==='Tab'){
 const targets=[...expanded.querySelectorAll('button:not(:disabled),select:not(:disabled)')].filter(t=>!!t.offsetWidth);
 if(!targets.length)return;
 if(e.shiftKey&&(document.activeElement===targets[0]||document.activeElement===expanded)){e.preventDefault();targets.at(-1).focus()}
 if(!e.shiftKey&&document.activeElement===targets.at(-1)){e.preventDefault();expanded.focus()}
 }
},true);
const shore=byId('quay');
shore.onclick=async()=>{
 if(!market&&!await openMarket())return;
 moveMarket(-1);
 market.camera.position.set(-.435,1.834,7.11);market.heading=-1.148;market.pitch=-.401;market.applyView();
 marketViewer.dataset.mode='water';fitStand(market.camera);byId('stall-title').textContent='临水望舟';byId('stall-text').textContent='灯影落在水面。转身回望瓦檐下的铺面，或沿木栏继续走。';revealViewer(marketViewer)
};
for(const [i,el] of [...document.querySelectorAll('.section-head .overline')].entries()){
 const cn=['水岸','古厝','灯市','图档','影像'][i];el.innerHTML='<b>0'+(i+1)+'</b> '+el.textContent.trim()
}
const progress=byId('scrollD');
function progressD(){progress.style.transform='scaleX('+Math.min(1,scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight))+')'}
addEventListener('scroll',progressD,{passive:true});progressD();


const mJump=document.createElement('select');
mJump.id='mJump';mJump.setAttribute('aria-label','集市视角');
for(const [k,name] of [['walk','河岸漫步'],['water','临水望舟'],['0','构件观察'],['1','匠人示范'],['2','试作交流']])mJump.add(new Option(name,k));
marketViewer.querySelector('.market-actions').append(mJump);
mJump.onchange=()=>{if(mJump.value==='water')shore.click();else if(mJump.value==='walk')moveMarket(-1);else showStall(+mJump.value,true)};
new MutationObserver(()=>{mJump.value=marketViewer.dataset.mode.replace(/^(detail|stand)/,'')}).observe(marketViewer,{attributes:true,attributeFilter:['data-mode']});
const captionD=document.createElement('div');captionD.id='captionD';captionD.setAttribute('aria-live','polite');hallViewer.append(captionD);
function guideD(){
 const k=hallViewer.dataset.view;
 const txt={archL:'左廊券门',archR:'右廊券门',altar:'后厅 · 横匾',home:'前祠堂全貌',open:'俯瞰天井',court:'天井与两廊',ridge:'燕尾脊',gate:'正立面',rear:'后厅',beam:'前厅木雕',entry:'前檐挂饰',wall:'侧墙陈设'};
 captionD.textContent=txt[k]||picker.selectedOptions[0]?.textContent||'';
}
new MutationObserver(guideD).observe(hallViewer,{attributes:true,attributeFilter:['data-view']});


// 09G. The cover only decodes photographs and a rendered still. No GLB preload.
const journals=[
 ['前祠堂','实景摄影','云上埭美','Daimei, between water and sky','沿着翘起的燕尾，走进两进厅堂。','进入前祠堂','#hall','屋脊'],
 ['环村水系','概念插画','水绕红厝','A village held by water','从桥头望向成排的红瓦，沿河走一段。','看航拍','#river','水岸'],
 ['滨水集市','三维提案','河埠暮集','Lanterns along the quay','灯下看一件手艺，转身就是河。','逛夜市','#market','暮集']
];
let leafIndex=0;
const cover=byId('top'),leaves=[...cover.querySelectorAll('[data-leaf]')];
function leafTurn(i){
 const v=leafIndex=(i+3)%3, [title,credit,name,en,text,link,ref]=journals[v];
 cover.dataset.leafIndex=String(v);
 byId('hero-title').textContent=name;byId('cover-en').textContent=en;
 byId('cover-copy').textContent=text;
 byId('doorway').href=ref;byId('doorway').querySelector('span').textContent=link;
 byId('cover-credit').textContent=title+'　/　'+credit;
 byId('folio').textContent='0'+(v+1);
 leaves.forEach((el,k)=>el.setAttribute('aria-pressed',String(k===v)));
}
leaves.forEach((el,i)=>el.onclick=()=>leafTurn(i));
byId('backE').onclick=()=>leafTurn(leafIndex-1);
byId('nextE').onclick=()=>leafTurn(leafIndex+1);
let touchE=null;
cover.addEventListener('touchstart',e=>{touchE=e.touches.length===1?e.touches[0]:null},{passive:true});
cover.addEventListener('touchend',e=>{if(!touchE)return;const t=e.changedTouches[0],dx=t.clientX-touchE.clientX;if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(t.clientY-touchE.clientY)*1.6)leafTurn(leafIndex+(dx<0?1:-1));touchE=null},{passive:true});
cover.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();leafTurn(leafIndex+(e.key==='ArrowRight'?1:-1))}};
const barE=document.querySelector('.topbar');
const rollE=()=>barE.classList.toggle('paperE',scrollY>Math.min(80,innerHeight*.12));
addEventListener('scroll',rollE,{passive:true});rollE();
const stationE={
  photo:[[-.62,1.53,8.55],.555,-.192,57,'留一张河岸照','游客举起手机拍篷船，背后是阿伯常坐的茶桌。'],
  pair:[[-1.60,1.56,-6.46],.953,-.124,59,'街角相遇','街坊在铺前给客人指路。顺着她的手望去，河岸就在木栏外。'],
  ferry:[[7.47,1.75,1.73],2.096,-.035,61,'从河上回望','篷船系在石岸边。隔着河面，可以看清摊棚和老屋檐口的高差。'],
  tea:[[-2.93,1.405,5.12],1.171,-.279,67,'在伞下歇脚','老茶客在竹伞下歇脚。壶边还摆着几只小盏，等街坊坐下来。'],
  shade:[[-2.31,1.48,9.66],-.42,-.057,61,'榕荫下的车','从沿河的花箱和停靠的单车旁，看向树影下的步道。']
};
async function sightE(k){
 if(!market&&!await openMarket())return;
 moveMarket(-1);
 const [p,y,t,f,title,copy]=stationE[k];marketViewer.dataset.mode=k;
 market.camera.position.set(...p);market.heading=y;market.pitch=t;fitStand(market.camera);market.applyView();
 byId('stall-title').textContent=title;byId('stall-text').textContent=copy;
 revealViewer(marketViewer);
}
for(const [k,v] of Object.entries(stationE)){
 mJump.add(new Option(v[4],k));
 byId('view-'+k).onclick=()=>sightE(k)
}
const jumpOld=mJump.onchange;
mJump.onchange=()=>stationE[mJump.value]?sightE(mJump.value):jumpOld();
function pressedE(){
 for(const k of ['ferry','tea','shade','water','photo','pair'])byId(k==='water'?'quay':'view-'+k).setAttribute('aria-pressed',String(marketViewer.dataset.mode===k))
}
const riverside=['ferry','photo','tea','shade','pair','water'];
function shiftF(step){
 const i=riverside.indexOf(marketViewer.dataset.mode),k=riverside[i<0?(step<0?5:0):(i+step+6)%6];
 byId(k==='water'?'quay':'view-'+k).click()
}
byId('bankNext').onclick=()=>shiftF(1);
byId('bankPrev').onclick=()=>shiftF(-1);
function labelF(){
 let i=riverside.indexOf(marketViewer.dataset.mode);
 byId('frameF').textContent=i<0?'沿河六景':('第 '+(i+1)+' 景　/　6');
}
new MutationObserver(labelF).observe(marketViewer,{attributes:true,attributeFilter:['data-mode']});
new MutationObserver(pressedE).observe(marketViewer,{attributes:true,attributeFilter:['data-mode']});
const field=byId('fieldE');
function lookE(){const src=byId('part-img');byId('fieldPic').src=src.src;byId('fieldPic').alt=src.alt;byId('fieldTxt').textContent=byId('part-title').textContent;byId('fieldRef').textContent=byId('part-credit').textContent;byId('fieldBody').textContent=byId('part-text').textContent;}
byId('openField').onclick=()=>{lookE();field.showModal()};
field.addEventListener('click',e=>{if(e.target===field)field.close()});
for(const step of [-1,1])byId(step===1?'fieldNext':'fieldPrev').onclick=()=>{
 const parts=[...document.querySelectorAll('[data-part]')];let i=parts.findIndex(x=>x.getAttribute('aria-pressed')==='true');
 parts[(i+step+parts.length)%parts.length].click();lookE();
};
field.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();byId(e.key==='ArrowRight'?'fieldNext':'fieldPrev').click()}};

