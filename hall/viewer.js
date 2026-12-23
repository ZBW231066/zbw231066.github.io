import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";


const byId=id=>document.getElementById(id),hallViewer=byId('model'),info=document.querySelector('#spin span'),compact=innerWidth<760,tier=compact?'lite':'desk';
async function localAsset(){return fetch(compact?'./model-lite.bin':'./model-desk.bin')}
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
let active=false;
window.boot=()=>{if(active)return;active=true;startHall().catch(e=>{console.error(e);$('spin').innerHTML='<span>三维加载失败，请用支持 WebGL 2 的浏览器。可返回图册继续看图。</span>'})};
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


 
const h={dirty:true},controls=new OrbitControls(camera,renderer.domElement);
controls.maxDistance=65;controls.maxPolarAngle=Math.PI*.59;controls.minDistance=.15;
let current='home';
function resize(){let w=hallViewer.clientWidth,b=hallViewer.clientHeight;if(!w||!b)return;camera.aspect=w/b;camera.fov=Math.min(120,THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(views[current][2]/2))/Math.min(camera.aspect,1.58))));camera.updateProjectionMatrix();renderer.setSize(w,b,false);h.dirty=true}
function mask(hidden){roof.visible=!hidden;byId('roof').textContent=hidden?'合顶':'揭顶';renderer.shadowMap.needsUpdate=h.dirty=true;hallViewer.dataset.roof=hidden?'off':'on'}
window.choose=k=>{current=k;let [eye,pivot]=views[k];camera.position.set(...eye);controls.target.set(...pivot);controls.update();resize();mask(k==='open'||k==='court');hallViewer.dataset.view=k};
byId('reset').onclick=()=>window.choose(current);byId('roof').onclick=()=>mask(roof.visible);
controls.addEventListener('change',()=>h.dirty=true);new ResizeObserver(resize).observe(hallViewer);window.choose(list[i][3]);function draw(){if(h.dirty&&is3){renderer.render(scene,camera);h.dirty=false;hallViewer.dataset.eye=camera.position.toArray().map(a=>a.toFixed(2)).join(',');$('spin').hidden=true}requestAnimationFrame(draw)}draw()}
