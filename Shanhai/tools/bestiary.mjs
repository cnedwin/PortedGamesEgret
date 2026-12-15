// node tools/bestiary.mjs <standalone.html> [--capture=<folder>]
// --draft is for checking an incomplete art drop. A release needs every GLB.
import {createRequire} from 'node:module';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {dirname,resolve,join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {species} from '../src/creature-library.mjs';

const args=process.argv.slice(2);
const target=args.find(v=>!v.startsWith('--'));
if(!target)throw Error('Usage: node tools/bestiary.mjs <output.html> [--capture=<folder>] [--draft]');
const output=resolve(target);
const capture=args.find(v=>v.startsWith('--capture='))?.slice(10);
const root=fileURLToPath(new URL('..',import.meta.url));
const read=(path,encoding='utf8')=>readFile(join(root,path),encoding);
const esbuild=createRequire(import.meta.url)(process.env.ESBUILD_MODULE||'esbuild');
const {imports}=JSON.parse(await read('vendor/importmap.json'));

// Camera settings are in metres: focus height, subject width, vertical span,
// initial yaw and elevation. All rotations leave the actual stage fixed.
const book=[
  ['grunt','潮卒','潮生','登潮古岸','近身扑击','成群逼近。落爪前，圆形预兆会在你脚下亮起。',.96,1.85,2.12,-.42,.115,.58,'circle'],
  ['archer','唤雷者','潮生','古城废墟','引雷成线','远处蓄力，朝锁定的方向放出一线雷光。',1.04,1.95,2.28,-.45,.116,.86,'line'],
  ['brute','石卫','潮生','枯鼓台','裂地重击','挥臂震碎脚下石板。稍远处，裂痕会沿直线蔓延。',1.24,2.65,2.83,-.39,.149,.86,'circle'],
  ['turtle','旋龟','守印','青铜水闸','回旋震波','伏身蓄势，震开近敌。夺印后可开启水闸，降低神殿水位。',.98,4.62,2.90,-.84,.257,.93,'circle'],
  ['fish','赤鱬','守印','沉没宝库','三叠落雷','三道雷光并排落下，随后涌起环形波。击败它可开启海藏。',1.91,4.62,3.65,-1.03,.136,.86,'bolt'],
  ['wing','蠃鱼','守印','风雨高台','逐浪连雷','展翅划破长空，落雷接连追至。夺印后能更早察觉雷击。',1.96,5.52,4.02,-.31,.193,.70,'line'],
  ['kui','夔','神兽','夔神殿','雷鸣震岳','独足踏地，雷环向外层层荡开。以驭雷之力可反制雷环。',2.29,5.48,5.24,-.58,.12,.70,'ring'],
];
const entries=[];
if(species.join()!==book.map(row=>row[0]).join())throw Error('Refresh the bestiary for the current creature library');
for(const [kind,name,rank,site,move,detail,y,span,height,yaw,pitch,windup,shape] of book){
  let bytes;
  try{bytes=await read('assets/creatures/'+kind+'.glb',null)}
  catch(error){if(args.includes('--draft')&&error.code==='ENOENT')continue;throw error}
  entries.push({kind,name,rank,site,move,detail,y,span,height,yaw,pitch,windup,shape,
    url:'data:model/gltf-binary;base64,'+bytes.toString('base64')});
}
if(!entries.length)throw Error('No creature assets found');

// The inspector is a separate offline tool. It instantiates the production
// shoreline, lights, rig controllers and skin shaders without booting a save.
async function inspect({Scene3D,Object3D,createPerspectiveCamera3D,createWebGL2Renderer3D,loadGltfFromUrl3D,createEnvironment,createActors},entries){
  const $=id=>document.getElementById(id);
  const canvas=$('world'),stage=$('stage'),loader=$('loader');
  const mobile=matchMedia('(pointer:coarse)').matches;
  const portrait=matchMedia('(max-aspect-ratio:1/1)');
  const scene=new Scene3D();
  const camera=createPerspectiveCamera3D({near:.07,far:196,aspect:1,fov:28});
  const renderer=await createWebGL2Renderer3D({canvas,antialias:!mobile,shadows:!mobile,toneMapping:'none'});
  Object.assign(renderer.postProcess,{enabled:!mobile,bloom:true,bloomThreshold:.84,
    bloomIntensity:.19,bloomLevels:3,fxaa:true,contrast:1.075,saturation:.97,vignette:.21});
  const pivot=scene.addChild(new Object3D());
  pivot.setPosition(0,0,56);
  const actors=createActors(pivot,{low:mobile}),land=createEnvironment(scene,{low:mobile});
  const point={x:0,z:56,title:true};
  const s={time:0,player:{x:0,z:0},enemies:[],hazards:[],phase:0,power:-1};
  const ready=new Map();
  const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
  const buttons=[...$('index').querySelectorAll('button')];
  let current,entry,actor,action='idle',elapsed=0,paused=false,spin=false,yaw,pitch,zoom,raf,last=0,room;
  function resize(){
    renderer.resizeToDisplaySize(Math.min(mobile?1.25:1.65,devicePixelRatio||1));
    camera.aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight);
    room=portrait.matches?.90:Math.max(.33,.948-2*$('index').getBoundingClientRect().right/canvas.clientWidth);
    draw(0);
  }
  function draw(dt){
    if(!actor)return;
    if(paused)dt=0;
    s.time+=dt;elapsed+=dt;
    if(spin)yaw+=dt*.52;
    const strike=action==='attack',duration=entry.windup;
    const cycle=duration+1.08,age=elapsed%cycle;
    pivot.setRotation(0,yaw,0);
    actor.moving=action==='walk';
    actor.windupMax=duration;
    actor.windup=strike?Math.max(0,duration-age):0;
    actor.moveNo=1+Math.floor(elapsed/cycle);
    actor.attack=strike&&age>=duration?Math.max(0,.4-(age-duration)):0;
    actors.update(s,dt);
    land.update(s,dt,point);
    const size=Math.max(entry.height/.695,entry.span/(camera.aspect*room))/zoom;
    const distance=size/(2*Math.tan(camera.fov*Math.PI/360));
    const aim=entry.y-size*(portrait.matches?.025:.045)+Math.max(0,zoom-1)*entry.height*(entry.kind==='wing'||entry.kind==='fish'?.012:.19);
    camera.setPosition(0,aim+distance*Math.sin(pitch),56+distance*Math.cos(pitch));
    camera.lookAt(0,aim,56);
    renderer.render(scene,camera);
  }
  function frame(now){
    draw(last?Math.min(.055,(now-last)/1000):0);
    last=now;
    if(!paused&&!document.hidden)raf=requestAnimationFrame(frame);
  }
  function wake(){
    cancelAnimationFrame(raf);
    last=0;
    if(!document.hidden)raf=requestAnimationFrame(frame);
  }
  function reset(){
    if(!entry)return;
    yaw=entry.yaw;pitch=entry.pitch;
    magnify(1);
  }
  function magnify(n){
    if(!entry)return;
    zoom=clamp(n,.72,1.94);
    $('zoom').value=Math.round(zoom*100);
    $('amount').textContent=Math.round(zoom*100)+'%';
    if(paused)draw(0);
  }
  function play(next){
    action=next;elapsed=0;
    for(const b of document.querySelectorAll('[data-action]'))b.setAttribute('aria-pressed',b.dataset.action===next);
    pause(false);
  }
  function pause(value){
    paused=value;
    $('pause').setAttribute('aria-pressed',value);
    $('pause').textContent=value?'播放':'暂停';
    wake();
  }
  function rotate(value){
    spin=value;
    $('turn').setAttribute('aria-pressed',spin);
  }
  async function select(index){
    current=(index+entries.length)%entries.length;
    const item=entries[current];
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===current));
    buttons[current].scrollIntoView({block:'nearest',inline:'center'});
    if(!ready.has(item)){
      loader.hidden=false;
      ready.set(item,loadGltfFromUrl3D(item.url).then(asset=>actors.setCreature(item.kind,asset)));
    }
    await ready.get(item);
    if(entries[current]!==item)return;
    entry=item;
    const {kind,name,rank,site,move,detail,windup,shape}=item;
    actor={id:kind,kind,x:0,z:0,angle:0,hp:1,maxHp:1,major:rank!=='潮生',phase:1};
    s.enemies=[actor];
    s.hazards=[{source:kind,duration:windup,kind:shape,lightning:shape==='bolt'}];
    if(kind==='kui')for(const offset of [.30,.60])s.hazards.push({source:kind,duration:windup+offset,kind:'ring'});
    for(const [key,text] of Object.entries({name,rank,site,move,detail}))$(key).textContent=text;
    $('folio').textContent=String(current+1).padStart(2,'0')+' / '+String(entries.length).padStart(2,'0');
    elapsed=0;reset();draw(0);
    loader.hidden=true;
    stage.dataset.subject=kind;
    wake();
  }
  const contacts=new Map();
  const distance=()=>{const [a,b]=contacts.values();return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
  canvas.onpointerdown=e=>{
    if(!entry)return;
    canvas.setPointerCapture(e.pointerId);
    contacts.set(e.pointerId,{x:e.clientX,y:e.clientY});
    rotate(false);
  };
  canvas.onpointermove=e=>{
    const p=contacts.get(e.pointerId);
    if(!p)return;
    const d=contacts.size===2?distance():0;
    if(contacts.size===1){
      yaw+=(e.clientX-p.x)*.009;
      pitch=clamp(pitch+(e.clientY-p.y)*.004,.015,.56);
    }
    p.x=e.clientX;p.y=e.clientY;
    if(d)magnify(zoom*distance()/d);
    if(paused)draw(0);
  };
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>contacts.delete(e.pointerId);
  canvas.addEventListener('wheel',e=>{e.preventDefault();magnify(zoom*Math.exp(-e.deltaY*.001))},{passive:false});
  $('zoom').oninput=e=>magnify(+e.target.value*.01);
  $('reset').onclick=()=>{rotate(false);reset()};
  $('pause').onclick=()=>pause(!paused);
  $('turn').onclick=()=>{rotate(!spin);if(spin)pause(false)};
  buttons.forEach((b,i)=>b.onclick=()=>select(i));
  for(const b of document.querySelectorAll('[data-action]'))b.onclick=()=>play(b.dataset.action);
  document.addEventListener('keydown',e=>{
    if(!entry||e.altKey||e.ctrlKey||e.metaKey||e.target.tagName==='INPUT')return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight')select(current+(e.key==='ArrowRight'?1:-1));
    else if(+e.key>=1&&+e.key<=entries.length)select(+e.key-1);
    else if(e.code==='Space'&&e.target.tagName!=='BUTTON')pause(!paused);
    else if(e.key==='+'||e.key==='=')magnify(zoom+.1);
    else if(e.key==='-')magnify(zoom-.1);
    else return;
    e.preventDefault();
  });
  addEventListener('resize',resize);
  document.addEventListener('visibilitychange',wake);
  addEventListener('pagehide',e=>{
    cancelAnimationFrame(raf);
    if(!e.persisted){actors.dispose();land.dispose();renderer.dispose()}
  });
  addEventListener('pageshow',wake);
  resize();
  const start=entries.findIndex(e=>e.kind===location.hash.slice(1));
  await select(start<0?entries.length-1:start);
}

const source=`
import {Scene3D,Object3D,createPerspectiveCamera3D} from '@egret/engine/world3d';
import {createWebGL2Renderer3D,loadGltfFromUrl3D} from '@egret/engine/webgl2/world3d';
import {createEnvironment} from './src/environment.mjs';
import {createActors} from './src/actors.mjs';
const fail=error=>{
  const loader=document.getElementById('loader');
  loader.hidden=false;
  loader.textContent='载入失败，请使用支持 WebGL2 的浏览器重新打开。';
  console.error(error);
};
addEventListener('unhandledrejection',e=>fail(e.reason));
(${inspect.toString()})({Scene3D,Object3D,createPerspectiveCamera3D,createWebGL2Renderer3D,loadGltfFromUrl3D,createEnvironment,createActors},${JSON.stringify(entries)}).catch(fail);
`;
const result=await esbuild.build({
  stdin:{contents:source,resolveDir:root},platform:'browser',format:'esm',bundle:true,write:false,
  target:'es2022',minify:true,legalComments:'inline',charset:'utf8',plugins:[{name:'egret',setup(build){
    build.onResolve({filter:/^(@egret\/|robust-predicates|#egret-)/},args=>{
      if(!Object.hasOwn(imports,args.path))throw Error('Missing import '+args.path);
      return {path:resolve(root,imports[args.path])};
    });
  }}]
});
const notices=await Promise.all(['vendor/NOTICE','vendor/LICENSE','vendor/robust-predicates/LICENSE','assets/OFL.txt'].map(f=>read(f)));
const script=result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
const face=(await read('assets/title.ttf',null)).toString('base64');
const index=entries.map(({kind,name,rank},i)=>`<button data-kind="${kind}"><i>${'壹贰叁肆伍陆柒'[i]}</i><strong>${name}</strong><small>${rank}</small></button>`).join('');
const html=`<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>山海·夺天｜流波雷渊 · 异兽图鉴</title>
<style>
@font-face{font-family:Liubo;src:url(data:font/ttf;base64,${face}) format('truetype')}
:root{color-scheme:dark;--gold:#f8deaf;--muted:#cfbd9b;--line:#d7bd8b4f;--edge:4.5vw}
*{box-sizing:border-box}
body{margin:0;position:relative;height:100vh;height:100dvh;overflow:hidden;background:#050e15;color:#f2e6c7;
font-family:"Songti SC","STSong","SimSun","Noto Serif CJK SC",serif;user-select:none}
button,input{font:inherit;color:inherit;cursor:pointer;touch-action:manipulation}
button{outline-offset:2px;border:0;background:none;letter-spacing:.09em;white-space:nowrap}
button:focus-visible,input:focus-visible{outline:2px solid var(--gold)}
button:hover{color:white;background:#d5b16422}
button[aria-pressed=true]{color:#ffe5ae}
small,#amount,#help{font:normal 12px/1.5 system-ui,sans-serif;letter-spacing:.17em}
#stage,#stage::after,#loader{position:absolute;inset:0}
#stage::after{content:'';pointer-events:none;background:
 linear-gradient(0deg,#041017 0%,#041017cf 9%,transparent 25%,transparent 83%,#050f18eb 100%),
 linear-gradient(90deg,#06101a 0%,#061219cf 14%,transparent 31%,transparent 69%,#07151ad6 87%,#061017 100%)}
#world{width:100%;height:100%;display:block;touch-action:none;cursor:grab}
#world:active{cursor:grabbing}
#loader{z-index:1;display:grid;place-items:center;background:#03101bc9;font-size:18px;letter-spacing:.2em}
#loader[hidden]{display:none}
header,footer,nav,article{position:absolute}
header{left:var(--edge);right:var(--edge);top:4vh;display:flex;align-items:center;gap:12px;pointer-events:none}
h1{font:400 clamp(26px,min(3.2vw,5.4vh),64px)/1 Liubo,serif;color:#ffe3ac;letter-spacing:.04em;margin:0}
.seal{display:inline-block;background:#87261e;border:1px solid #efb880;box-shadow:inset 0 0 0 2px #69231b;
 font-size:clamp(10px,1.1vw,15px);padding:3px 5px;color:#ffe9c3;letter-spacing:.1em}
header .seal{writing-mode:vertical-rl;font-size:clamp(9px,min(1.1vw,1.6vh),16px);padding:3px;line-height:1}
.rule{flex:1;height:1px;background:linear-gradient(to right,var(--line),transparent 25%,transparent 60%,var(--line))}
header small{font-size:clamp(11px,1vw,16px);letter-spacing:.34em;color:var(--gold)}
#folio{margin-left:10px;border-left:1px solid var(--line);padding-left:22px;letter-spacing:.16em;font:normal 16px Georgia,serif}
#folio,#amount{font-variant-numeric:tabular-nums}
nav,article{top:46%;transform:translateY(-50%);width:clamp(160px,17vw,335px)}
nav{left:var(--edge)}
nav button{position:relative;display:flex;align-items:center;padding:0 7%;gap:7%;height:min(7.52vh,89px);width:100%;
 border-bottom:1px solid var(--line);text-align:left}
nav button:first-child{border-top:1px solid var(--line)}
nav i{font-size:clamp(12px,min(1.2vw,2.1vh),21px);color:#cfaf78;font-style:normal}
nav strong{font-family:inherit;font-weight:600;font-size:clamp(16px,min(1.55vw,2.8vh),30px)}
nav small{margin-left:auto;font-size:clamp(10px,.85vw,15px);letter-spacing:.12em;color:var(--muted)}
nav button[aria-pressed=true]{background:linear-gradient(100deg,#9b3826,#592721bd 65%,transparent);border-color:#f6c87a83}
nav button[aria-pressed=true]::before{content:'';position:absolute;width:.55em;height:.55em;transform:rotate(45deg);
 left:-.29em;background:#ffe1a1;box-shadow:0 0 0 3px #501f1b,0 0 0 4px #ebb974}
article{right:var(--edge);pointer-events:none;line-height:1.8;text-shadow:0 2px 8px #000}
article>div{display:flex;align-items:center;gap:12px;color:var(--muted)}
#site{font-size:clamp(12px,1vw,17px)}
h2,h3,p{margin:0}
h2{font:600 clamp(36px,min(4.45vw,8vh),89px)/1.3 "Songti SC","SimSun",serif;letter-spacing:.09em;
 color:#ffedc1;border-bottom:1px solid var(--line);padding:.18em 0 .38em}
h3{color:var(--gold);margin:1.4em 0 .5em;font-size:clamp(18px,min(1.5vw,3.2vh),28px);letter-spacing:.16em}
h3:before{content:'◇';margin-right:.6em;font-weight:400;color:#dd9558}
p{font-size:clamp(14px,min(1.17vw,2.5vh),23px);line-height:1.86;letter-spacing:.08em;color:#ded8c8}
footer{left:0;right:0;bottom:3.8%;display:grid;justify-items:center;gap:1.6vh;pointer-events:none}
#actions,#tools,#tools label{display:flex;align-items:center;pointer-events:auto}
#actions{border-block:1px solid #e0c27f8f;background:#07161fbb}
#actions button{min-width:clamp(105px,9vw,165px);line-height:clamp(39px,5.55vh,62px);font-size:clamp(16px,1.3vw,23px);
 font-weight:600;letter-spacing:.25em;padding:0 0 0 .25em}
#actions button[aria-pressed=true]{background:linear-gradient(0deg,#c4924c50,transparent);box-shadow:inset 0 -2px #f6d38e}
#tools{gap:1vw;font-size:clamp(14px,1.02vw,19px)}
#tools label{gap:10px;color:var(--muted);border-inline:1px solid var(--line);padding:0 1.5vw}
#tools button{min-height:30px;padding:0 .6em}
#tools button[aria-pressed=true]{background:#ab783d55}
#amount{width:4em;color:var(--gold);letter-spacing:.06em}
#zoom{width:clamp(96px,9vw,200px);height:4px;accent-color:#e2c38f}
#help,#credit{position:absolute;bottom:0;color:#a7b5b3;font-size:clamp(10px,.84vw,14px);letter-spacing:.09em}
#help{left:var(--edge)}
#credit{right:var(--edge)}
@media(max-width:1050px){#help,#credit{display:none}}
@media(max-height:560px) and (min-aspect-ratio:1/1){
 :root{--edge:3vw}nav,article{width:20vw}nav button{height:8.6vh}nav small{display:none}
 article{line-height:1.4}h2{font-size:7vh;padding:.08em 0 .22em}h3{font-size:16px;margin:.5em 0 .2em}p{font-size:12px;line-height:1.52}
 footer{display:flex;justify-content:center;gap:3vw;bottom:2.8%}
 #actions button{min-width:10vw;line-height:33px;font-size:14px}
 #tools{font-size:13px}#zoom{width:12vw}
}
@media(max-aspect-ratio:1/1){
 header{top:max(12px,env(safe-area-inset-top));gap:6px}h1{font-size:26px}header small{letter-spacing:.16em}
 #folio{font-size:13px;margin-left:4px;padding-left:10px}
 #stage{top:calc(max(12px,env(safe-area-inset-top)) + 65px);bottom:calc(186px + env(safe-area-inset-bottom))}
 #stage::after{background:linear-gradient(0deg,#050e15,transparent 13%,transparent 88%,#050e15)}
 nav{display:flex;width:100%;left:0;top:calc(max(12px,env(safe-area-inset-top)) + 37px);transform:none;
 overflow-x:auto;padding:0 var(--edge);scrollbar-width:none}
 nav button{height:40px;width:auto;padding:0 14px;gap:6px;flex:none}
 nav i{font-size:11px}nav strong{font-size:16px}nav small{display:none}
 article{left:var(--edge);width:auto;top:auto;bottom:calc(112px + env(safe-area-inset-bottom));transform:none;
 display:grid;grid-template-columns:auto 1fr;align-items:center;column-gap:12px;line-height:1.4}
 article>div{gap:6px}.seal{padding:2px 4px}#site{font-size:11px}
 h2{font-size:25px;grid-row:1;padding:0;border:0}
 h3{grid-row:1;grid-column:2;justify-self:end;font-size:16px;margin:0}
 p{grid-column:span 2;font-size:13px;line-height:1.6;letter-spacing:.01em;min-height:3.2em;margin-top:6px}
 footer{bottom:calc(12px + env(safe-area-inset-bottom));gap:9px}
 #actions button{min-width:29vw;line-height:40px}
 #tools{gap:1vw;font-size:14px}#tools button{padding:0 .35em}#tools label{gap:4px;padding:0 2vw}#zoom{width:22vw}
}
</style></head>
<body>
<div id="stage"><canvas id="world" aria-label="异兽三维展示，可拖动旋转和双指缩放"></canvas><div id="loader" role="status">展开图卷…</div></div>
<header><h1>山海夺天</h1><span class="seal">图鉴</span><div class="rule"></div><small>流波雷渊 · 异兽录</small><span id="folio"></span></header>
<nav id="index" aria-label="选择异兽">${index}</nav>
<article aria-live="polite"><div><span id="rank" class="seal"></span><small id="site"></small></div>
<h2 id="name"></h2><h3 id="move"></h3><p id="detail"></p></article>
<footer>
<div id="actions" role="group" aria-label="动作">
<button data-action="idle" aria-pressed="true">待机</button><button data-action="walk" aria-pressed="false">移动</button><button data-action="attack" aria-pressed="false">出招</button>
</div>
<div id="tools"><button id="pause" aria-pressed="false">暂停</button><button id="turn" aria-pressed="false">自转</button>
<label>缩放<input id="zoom" type="range" min="72" max="194" value="100"><span id="amount">100%</span></label><button id="reset">复位</button></div>
<small id="help">拖动旋转　·　滚轮缩放　·　← → 切换</small><small id="credit">白鹭引擎　7.2.6</small>
</footer>
<script type="module">${script}</script><script type="text/plain" id="notices">${notices.join('\n')}</script>
</body></html>`;
await mkdir(dirname(output),{recursive:true});
await writeFile(output,html);
console.log('Standalone',output,Buffer.byteLength(html));

// Reproducible photos through the public buttons. A virtual display clock
// holds the peak of the wind-up and walks the same rig into its first hit.
if(capture){
  const {chromium}=await import('playwright');
  await mkdir(capture,{recursive:true});
  const browser=await chromium.launch(process.env.EDGE?{channel:'msedge',args:['--use-angle=metal']}:
    {args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:1600,height:1000},offline:true});
    const failures=[];
    page.on('pageerror',e=>failures.push(e.message));
    page.on('console',m=>{if(m.type()==='error')failures.push(m.text().slice(0,280))});
    page.on('request',r=>{if(/^https?:/.test(r.url()))failures.push(r.url())});
    await page.clock.install({time:1000});
    await page.clock.pauseAt(2000);
    await page.goto(pathToFileURL(output).href);
    const wait=kind=>page.waitForFunction(k=>document.querySelector('#stage').dataset.subject===k,kind,{polling:40,timeout:12000});
    const click=selector=>page.locator(selector).evaluate(button=>button.click());
    await wait(entries.at(-1).kind);
    await page.evaluate(()=>document.fonts.ready);
    for(const [i,{kind,name,windup}] of entries.entries()){
      await click('[data-kind='+kind+']');
      await wait(kind);
      const stem=String(i+1).padStart(2,'0')+'-'+name+'-';
      const still=async(label,ms)=>{
        await page.clock.runFor(ms);
        if(failures.length)throw Error(failures.join('\n'));
        await page.screenshot({path:join(capture,stem+label+'.png')});
      };
      await click('[data-action=idle]');
      await still('待机',208);
      await click('[data-action=walk]');
      await still('移动',416);
      await click('[data-action=attack]');
      const charge=Math.round(windup*710);
      await still('蓄力',charge);
      await still('出招',Math.round(windup*1000)-charge+32);
      console.log(name,'4 frames');
    }
    await page.close();
    if(failures.length)throw Error(failures.join('\n'));
  }finally{await browser.close()}
}
