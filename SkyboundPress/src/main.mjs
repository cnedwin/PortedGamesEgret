import {createEngine} from '@egret/engine';
import {Scene3D,createPerspectiveCamera3D} from '@egret/engine/world3d';
import {createWorld3DHost,createWebGL2Renderer3D,createWorld3DView,startWorld3DLoop} from '@egret/engine/webgl2/world3d';
import {browserSaveStorage} from '@egret/engine/web/kit';
import {createRun,buildCourse,advance,resetAtSeal,resume,checkpoint,DT} from './sim/world.mjs';
import {createWorld} from './world.mjs';
import {createPress} from './press.mjs';
import {createTrail} from './trail.mjs';
import {createFox} from './fox.mjs';
import {watchFlightClock} from './flight-clock.mjs';
import {createControls} from './input.mjs';
import {createScore} from './audio/score.mjs';
import {openSave,bindResult,unlocked} from './saves.mjs';
import {textFor} from './ui/i18n.mjs';
import {createPressUI} from './ui/press-ui.mjs';

const canvas=document.querySelector('#stage'),label=document.querySelector('#loading');
const params=new URLSearchParams(location.search),profile=params.has('profile');
const compatibility=params.get('compat')==='1';
const status={ready:false,error:null,frames:0,loaded:0,input:[],delta:[],warnings:[]};
globalThis.egretGame={status};
function fail(error){
 if(status.error)return;
 const launch=globalThis.egretLaunch;
 if(launch?.fatal)launch.fatal(error);
 else launch?.fail();
 status.error=String(error?.stack||error);console.error(error);
 label.textContent=String(error?.message??error);label.hidden=false;
 if(!label.isConnected)document.querySelector('#frame').appendChild(label);
}
const mix=(a,b,f)=>a+(b-a)*f;
const ease=a=>a*a*(3-2*a);
const cap=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));

async function boot(){
 globalThis.egretLaunch?.stage('assets');
 let saveWarning=false;
 const save=openSave(browserSaveStorage(),'zh',p=>{
  if(p.kind==='write-failed'||p.kind==='invalid')saveWarning=true;
  status.warnings.push(p.kind);
 });
 const data=save.data,opt=data.settings;
 if(['en','zh'].includes(params.get('lang')))opt.language=params.get('lang');
 function syncLanguage(){
  document.documentElement.lang=opt.language;
  document.title=textFor(opt.language).t('title');
  canvas.setAttribute('aria-label',document.title);
 }
 syncLanguage();
 const engine=await createEngine({host:createWorld3DHost(canvas)});
 const scope=engine.createScope();
 // On dense touch screens the world pass already draws above CSS
 // resolution. Filter its edges once, before the crisp 2D overlay.
 const touchAA=matchMedia('(pointer: coarse)').matches&&devicePixelRatio>=1.75;
 const renderer=scope.use(createWebGL2Renderer3D({canvas,antialias:!touchAA&&!compatibility,shadows:!compatibility,toneMapping:'aces',onContextRestored:discardGhost}));
 const scene=new Scene3D(),camera=createPerspectiveCamera3D({fov:55,near:.068,far:460});
 scene.addChild(camera);
 const warn=message=>status.warnings.push(message);
 const uiWork=createPressUI(canvas,dispatch,fail,warn,compatibility);
 const fox=createFox(),trail=createTrail(scene);
 scene.addChild(fox.root);
 let s,world,press,shade,trace=[],time=0,cover=1,cx=0,cy=0,lift=0,lead=0,drift=0,yaw=Math.PI,resetCamera=false,stampAge=1;
 let mode='title',previous='title',waitForRelease=false;
 let score,ui,heldAt,lastFrame=0;
 // A suspended audio decoder must not delay the title. Adopt the current
 // scene and settings even if the player started a run while it decoded.
 createScore(scope).then(value=>{
  if(scope.signal.aborted)return;
  value.sync(mode,opt);score=value;
 }).catch(error=>{if(!scope.signal.aborted)warn(error.message);});
 const controls=createControls(()=>mode,key=>{
  if(key==='back')dispatch('back');
  else if(key==='reset'&&(mode==='play'||mode==='fall'))dispatch('reset');
  else if(key==='reset'&&mode==='result')dispatch('retry');
  else if(!live())ui?.command(key);
 },()=>{if(live())dispatch('pause');},()=>ui.pad());
 function live(){return mode==='play'||mode==='fall';}
 function scenery(chapter){
  const environment=createWorld(scene,renderer,{touchAA,chapter,reduced:opt.reducedMotion});
  if(compatibility)renderer.postProcess.enabled=false;
  return environment;
 }
 function load(index,q=null,rebuild=false){
  const old=s?.course,course=old?.index===index?old:buildCourse(index);
  s=(q&&resume(course,q))||createRun(course);
  s.resumed=!!q;s.stamp=0;
  if(old?.chapter!==course.chapter||rebuild){
   world?.dispose();world=scenery(course.chapter);
  }
  if(old!==course||rebuild){
   press?.dispose();press=createPress(scene,course,{reduced:opt.reducedMotion});
  }
  trace=[];resetCamera=true;
  score?.reset();
 }
 function start(index,q=null){
  if(!Number.isInteger(index)||index<0||index>unlocked(data))return;
  const intro=mode==='title'&&!q;
  load(index,q);
  mode='play';cover=intro&&!opt.reducedMotion?1:0;stampAge=intro?0:1;
  if(!q&&data.checkpoint?.index===index){data.checkpoint=null;save.save();}
 }
 function snapshot(){
  if(!s.lastSeal||s.mode==='result')return;
  data.checkpoint=checkpoint(s);save.save();
 }
 function dispatch(action,value){
  if(!s||!ui)return;
  score?.tap(opt);
  controls.clear();heldAt=undefined;waitForRelease=false;
  if(action==='back'){
   if(mode==='pause')mode=s.mode;
   else if(live()){mode='pause';snapshot();}
   else if(mode==='settings'||mode==='book')mode=previous;
   else if(mode==='result')dispatch('home');
  }else if(action==='start')start(Number.isInteger(value)?value:0);
  else if(action==='continue'){
   if(mode==='pause')mode=s.mode;
   else if(data.checkpoint)start(data.checkpoint.index,data.checkpoint);
   else start(0);
  }else if(action==='retry')start(s.course.index);
  else if(action==='reset'){
   s.events.length=0;
   if(s.mode!=='fall'&&s.started)s.falls++;
   resetAtSeal(s);resetCamera=true;mode='play';cover=0;stampAge=1;
  }else if(action==='next'){
   if(s.course.index<11)start(s.course.index+1);else dispatch('home');
  }else if(action==='book'||action==='settings'){
   previous=mode;mode=action;
  }else if(action==='toggle'&&Object.hasOwn(opt,value)){
   if(value==='language'){opt.language=opt.language==='zh'?'en':'zh';syncLanguage();}
   else opt[value]=!opt[value];
   if(value==='reducedMotion'){
    world.dispose();world=scenery(s.course.chapter);
    press.dispose();press=createPress(scene,s.course,{reduced:opt.reducedMotion});
   }
   save.save();
  }else if(action==='pause'&&live()){snapshot();mode='pause';}
  else if(action==='home'){
   if(mode==='pause'||live())snapshot();
   mode='title';load(0);cover=1;stampAge=1;
  }
  score?.sync(mode,opt);
 }
 // Prepare at the title, on finishing a first run, or after re-enabling
 // the option. Never let a replay draw while its transparent programs link.
 function discardGhost(){
  shade?.dispose();shade=undefined;
 }
 function warmGhost(path){
  if(shade||!opt.ghost||!(path?.length>=6))return;
  const actor=shade=fox.createGhost();
  return actor.prepare(renderer,scene).then(()=>{
   if(shade===actor)scene.addChild(actor.root);
  }).catch(error=>{
   // Keep a failed actor detached until disposal or context restoration.
   // Retrying here would launch the same compilation every frame.
   if(shade===actor&&!renderer.isContextLost)warn(error.message);
  });
 }
 function ghost(x,y,z,dt){
  if(!opt.ghost){discardGhost();return;}
  const record=data.records[s.course.index];
  const path=record?.revision===s.course.revision?record.trace:null;
  if(!shade){warmGhost(path);return;}
  shade.root.visible=false;
  const k=Math.floor(s.clock*10),i=k*3;
  if(!shade.root.parent||!live()||!s.started||!(path?.length>i+5))return;
  const a=s.clock*10-k;
  const coord=j=>mix(path[i+j],path[i+j+3],a)*.01;
  const gx=coord(0),gy=coord(1),gz=coord(2);
  if(Math.hypot(x-gx,z-gz)<1.36||Math.abs(z-gz)>25||Math.abs(path[i+5]-path[i+2])>200)return;
  shade.root.visible=true;shade.root.setPosition(gx,gy,gz);
  const vy=(path[i+4]-path[i+1])*.10;
  shade.update(dt,{time:s.clock,mode:'play',speed:8,vy,grounded:Math.abs(vy)<.75,strafe:0,land:0,reduced:opt.reducedMotion});
 }
 function frame(seconds){
  const dt=cap(seconds,0,.12),now=performance.now();
  const input=controls.poll(opt.auto);
  const paused=mode==='pause'||(mode==='settings'&&previous==='pause');
  const step=paused?0:dt;
  time+=step;
  if(live()){
   if(input.at!==undefined)heldAt=input.at;
   if(heldAt!==undefined&&now-heldAt>240)heldAt=undefined;
   if(waitForRelease){
    if(!input.forward&&!input.side)waitForRelease=false;
    else {input.forward=0;input.side=0;}
   }
   const events=advance(s,dt,input);
   mode=s.mode;
   if(events.includes('respawn')){resetCamera=true;waitForRelease=!opt.auto;controls.clear();}
   if(events.includes('checkpoint'))snapshot();
   if(s.started&&!s.resumed&&trace.length<7200&&trace.length/3<=s.clock*10)
    trace.push(Math.round(s.x*100),Math.round(s.y*100),Math.round(s.z*100));
   score?.frame(dt,s,opt);
   if(mode==='result'){
    bindResult(data,s,trace);save.save();controls.clear();
   }
  }
  const result=mode==='result'||(mode==='book'&&previous==='result');
  const title=mode==='title'||(mode==='book'&&previous==='title')||(mode==='settings'&&previous==='title');
  if(title)cover=1;else if(result)cover=Math.min(1,cover+step*1.2);
  else cover=Math.max(0,cover-step*2.15);
  stampAge+=step;
  s.stamp=stampAge<.39?Math.sin(Math.PI*stampAge/.39):0;
  const f=cap(s.carry/DT,0,1);
  const x=mix(s.px,s.x,f),y=mix(s.py,s.y,f),z=mix(s.pz,s.z,f);
  const t=ease(cover),slope=opt.comfort?.45:1;
  const nextRow=s.course.rows[Math.min(s.row+1,s.course.rows.length-1)];
  const next=s.tiles[s.x>0?nextRow.at(-1):nextRow[0]];
  const ground=mix(s.safeY,next.y,.22);
  if(resetCamera){cx=x;cy=ground;lift=lead=drift=0;resetCamera=false;}
  cx=mix(cx,x,1-Math.exp(-step*9));
  cy=mix(cy,ground,1-Math.exp(-step*(opt.comfort?3.2:5.2)));
  // Keep the tips of the ears inside the frame on a wing jump. Leave
  // ordinary hops anchored to the road, ease out during the descent.
  const rise=Math.max(0,y-cy-1.39);
  const follow=rise*rise/(rise+.25)*.84;
  lift=mix(lift,follow,1-Math.exp(-step*(follow>lift?16:9)));
  const eye=cy+lift;
  const motion=opt.reducedMotion?0:slope;
  const reach=Math.min(1,s.speed/10)*motion;
  const stride=motion*(s.draft>0||s.wind>0?1:0);
  drift=mix(drift,stride,1-Math.exp(-step*5));
  lead=mix(lead,cap(next.lane?0:next.x-x,-2.6,2.6)*.17*motion,1-Math.exp(-step*5));
  const portrait=innerWidth<innerHeight;
  const dx=portrait?0:(result?-1.59:-.97)*cap(innerWidth/innerHeight/1.78,.82,1.7);
  const b=opt.reducedMotion?0:Math.sin(time*.48)*.045;
  const fx=title||result?x:mix(cx,x,.36);
  camera.setPosition(mix(fx,x+dx+.51,t),mix(eye+(portrait?4.8:3.32)+reach*.16+drift*.07,y+(portrait?1.65:1.38)+b,t),z+mix((portrait?6.64:4.18)+reach*.11+drift*.22,portrait?3.25:result?2.81:2.58,t));
  camera.lookAt(mix(fx+lead,x+dx,t),mix(eye+.59,y+(portrait?1.27:.86)+b,t),z+mix(-3.6-reach*.32,0,t));
  const direction=s.speed>.45?Math.atan2(-s.vx,-s.vz):0;
  const target=cover>.62?Math.PI+(result?-.21:.14):direction;
  yaw+=Math.atan2(Math.sin(target-yaw),Math.cos(target-yaw))*(1-Math.exp(-step*17));
  if(opt.reducedMotion&&cover===0)yaw=direction;
  fox.root.setPosition(x,y,z).setRotation(0,yaw,0);
  fox.update(step,{...s,mode,time,reduced:opt.reducedMotion});
  ghost(x,y,z,step);
  world.update(step,{time,x,y,z,mode,cover:t,course:s.course,replay:shade?.root.visible?shade.root.position:null});
  const view={...s,x,y,z,mode,time};
  press.update(step,view);
  trail.update(view,!title&&!result,opt.reducedMotion||opt.comfort);
  if(profile&&heldAt!==undefined&&(s.events.includes('jump')||s.events.includes('soar'))){
   status.input.push(performance.now()-heldAt);heldAt=undefined;
  }
  ui.update({mode,s,input,settings:opt,records:data.records,unlocked:unlocked(data),canContinue:!!data.checkpoint,time,touch:controls.touch,warning:saveWarning});
  if(profile&&lastFrame&&live()&&status.delta.length<40000)status.delta.push(now-lastFrame);
  lastFrame=now;
  status.frames++;
  if(!status.ready&&!status.error&&status.frames>=2&&ui.labelsPlaced){
   status.loaded=performance.now();status.ready=true;label.remove();
   globalThis.egretLaunch?.ready();
  }
 }
 globalThis.egretLaunch?.stage('scene');
 load(0);
 const record=data.records[data.checkpoint?.index??0];
 // The actor is attached only after preparation, and only if still current.
 warmGhost(record?.revision===s.course.revision?record.trace:null);
 function dispose(){
  controls.dispose();ui?.dispose();discardGhost();fox.dispose();trail.dispose();press.dispose();world.dispose();scope.dispose();engine.dispose?.();
 }
 try { ui=await uiWork; }
 catch(error){fail(error);dispose();return;}
 if(status.error){dispose();return;}
 globalThis.egretLaunch?.stage('ui');
 score?.sync(mode,opt);
 createWorld3DView(engine,scope,{scene,camera,renderer,maxPixelRatio:compatibility?1:1.75,updateParticles:false,onUpdate:frame,onError:fail});
 globalThis.egretGame={status,get mode(){return mode;},get screen(){return mode;},get ready(){return status.ready;},
  get game(){return s;},get info(){return renderer.info;},get progress(){return data;},ui};
 window.addEventListener('pagehide',event=>{
  if(live())dispatch('pause');
  if(event.persisted)return;
  dispose();
 });
 watchFlightClock(engine.clock,canvas,scope,()=>{if(live())dispatch('pause');});
 scope.use(startWorld3DLoop(engine,fail));
}
boot().catch(fail);
