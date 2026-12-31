import { observeDisplay } from '@egret/engine/display';
import {Scene3D,createPerspectiveCamera3D,createGradientCubeTexture3D} from '@egret/engine/world3d';
import {createWebGL2Renderer3D,isSoftwareRendered3D,loadGltfFromUrl3D,play3dAttached} from '@egret/engine/webgl2/world3d';
import {browserSaveStorage} from '@egret/engine/web/kit';
import {createGame,step,equip,jadeInfo} from './sim/game.mjs';
import {trackCache} from './sim/chapter.mjs';
import {realmTitle,unlocked,bindPact,realms} from './sim/realms.mjs';
import {depthLimit} from './sim/depth.mjs';
import {medals,award} from './medals.mjs';
import {createHunt,stepHunt,advanceHunt,routes} from './sim/hunt.mjs';
import {huntBoard,recordHunt} from './hunt-records.mjs';
import {createTrial,stepTrial} from './sim/trial.mjs';
import {loadSky} from './land/skyline.mjs';
import {createEnvironment} from './environment.mjs';
import {prepareVisible} from './first-light.mjs';
import {createActors} from './actors.mjs';
import {creatureTemplate} from './actors/creatures.mjs';
import {creatureLibrary} from './creature-library.mjs';
import {creatureBytes,withModelURL} from './model-url.mjs';
import {loadHero} from './actors/wuzu.mjs';
import {createEffects} from './effects.mjs';
import {vista} from './vista.mjs';
import {framing} from './camera.mjs';
import {accessibility} from './ui/accessibility.mjs';
import {createHud} from './ui/hud.mjs';
import {nextPromotion,promotionLabel} from './ui/paths.mjs';
import {controls} from './controls.mjs';
import {soundscape,eventCue} from './audio/sound.mjs';
import {localSession} from './session.mjs';
import {campaigns,fittingRoom,HERO_FILES} from './origins.mjs';
import {jobsFor,levelOf,promotionInfo,levelMilestone} from './sim/progression.mjs';
import {save,refineSaved,promoteSaved,forgeSaved} from './saves.mjs';
import {gearName,workshop,shopPanel,shopAction} from './ui/forge.mjs';
import {words} from './i18n.mjs';

const params=new URLSearchParams(location.search);
const boot=document.querySelector('#boot');
const touch=matchMedia('(pointer:coarse)').matches;
// A desktop without GPU acceleration pays for every shaded pixel on the CPU.
// Leave touch defaults, explicit presets and the independent UI resolution intact.
const software=!touch&&!params.has('quality')&&isSoftwareRendered3D();
const low=params.has('quality')?params.get('quality')==='low':touch||software;
const verify=params.get('verify')==='1';
const still=verify&&params.has('still');
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
// One-shot marks for a cold navigation. The model, HUD and scene overlap,
// so their durations must not be added together.
const mark=phase=>performance.mark('shanhai:'+phase);
async function warrior(scene,id,signal){
  const request=window.egretGame?.heroIndex===id&&window.egretGame.warrior;
  if(window.egretGame)delete window.egretGame.warrior;
  if(!request)return withModelURL(HERO_FILES[id],url=>loadHero(scene,url,{signal}),signal);
  const {blob,error}=await request;
  if(error)throw error;
  const url=URL.createObjectURL(blob);
  try{return await loadHero(scene,url)}
  finally{URL.revokeObjectURL(url)}
}
async function run(){
  mark('entry');
  const shared=browserSaveStorage(),saves=campaigns(shared);
  let active=saves.current(),storage=saves.slots[active];
  const saved=saves.read(active);
  const settings={en:false,muted:false,...saved.settings};
  if(params.has('lang'))settings.en=params.get('lang')==='en';
  function syncLocale(){
    document.documentElement.lang=settings.en?'en':'zh-CN';
    document.title=words('title',settings.en)+' | '+realmTitle(s.chapter??1,settings.en);
    document.querySelector('#game').setAttribute('aria-label',words('title',settings.en));
  }
  let hasSave=!!saved.state && saved.state.mode!=='won';
  const next=()=>verify?722:(Date.now()>>>0);
  let s=hasSave?saved.state:createGame(next(),saved.profile);
  syncLocale();
  let destination=1,entry=0,volume=1;
  let sim=localSession(s,step);
  const scene=new Scene3D();
  // Cool sky, a narrow band of reflected lantern light, then the dark sea.
  // Six 32 px faces generated locally, shared by all the lit character rigs.
  scene.environment=createGradientCubeTexture3D([117,167,214],[196,157,121],[29,42,55],32);
  const camera=createPerspectiveCamera3D({near:.095,far:196,fov:43,aspect:16/9});
  const eye=framing(camera),view=vista();
  let finale=-1,finished=null;
  const typeReady=document.fonts?.load('88px LiuboTitle','山海夺天').catch(()=>{});
  let fitting,originSlots=[];
  const model=warrior(scene,active).then(hero=>{mark('hero-bound');return {hero}},error=>({error}));
  mark('world-start');
  const opening=createWebGL2Renderer3D({canvas:document.querySelector('#world'),antialias:!low,shadows:!low,toneMapping:'none'});
  // The coast, scene buffers and FX don't depend on the model. Assemble them
  // while a cold connection is still receiving its texture data.
  const environment=createEnvironment(scene,{low,reduced,sky:loadSky}),actors=createActors(scene,{low});
  const fx=createEffects(scene,{low,reduced,firstMonument:s.objects[0]});
  const renderer=await opening;
  mark('world-built');
  Object.assign(renderer.postProcess,{enabled:!low,bloom:!low,bloomThreshold:.79,bloomIntensity:.235,bloomLevels:3,fxaa:true,contrast:1.095,saturation:.96,vignette:.27});
  // Link the title shore while Play starts its own display and the active
  // hero finishes loading. Include the empty combat streams before they are
  // hidden, so the first warning ring won't link on the player's first tap.
  environment.update(s,0,eye.move(s,0,true,reduced,still));
  actors.update(s,0,{title:true,eye});
  mark('coast-start');
  const coast=prepareVisible(renderer,scene).then(()=>{mark('coast-ready');return null},error=>({error}));
  fx.update(s,0,{title:true});
  const audio=soundscape();audio.setMute(settings.muted);
  const library=creatureLibrary(async(kind,options)=>{
    const asset=await withModelURL('assets/creatures/'+kind+'.glb',
      async url=>loadGltfFromUrl3D(url,{...options,bytes:await creatureBytes(url,options)}),options.signal);
    // Keep late arrivals in the existing streaming gate while linking.
    // The library also owns disposal if a realm changes during this wait.
    if(!options.signal.aborted){
      try{await prepareVisible(renderer,scene,creatureTemplate(asset,low))}
      catch(error){asset.dispose();throw error}
    }
    return asset;
  },actors.setCreature);
  let prepared=0,startUp=0,waitingForText=false,textReady=false;
  let title=true,waiting=false,overlay=null,lastPanel='',parentPanel=null;
  let game,hud,menus,input,clock=0,tip='',tipTime=0,flash=0,flashColor=0,ready=false;
  let float=[],unremembered=false,warn=!storage.persistent,saveDue=0;
  const playing=()=>!title&&!waiting&&!overlay&&s.mode==='play';
  const panel=()=>finale>=0?'finale':overlay||(waiting?'stream':title||s.mode==='play'?null:s.mode);
  let saving=0,selected=-1,refineError=false;
  let shop=null,gearNotice='',gearTime=0;
  let preview=0,pathError=false,pendingJob=null;
  let route=0,records=[];
  let expedition=null,trophies=medals(shared,active),awardState='',fromRoster=false;
  function openChallenge(origin,roster=false){
    fromRoster=roster;
    preview=origin===active&&s.profile.job>=3?s.profile.job:3;
    trophies=medals(shared,origin);overlay='challenge';reset();audio.play('open');
  }
  const checkpoint=()=>{
    // The title, chapter snapshot and profile stay intact throughout a trial,
    // even on pagehide, a failed load, a fatal hit or a storage exception.
    if(expedition)return;
    const then=verify?performance.now():0;
    warn=!save(storage,hasSave?s:null,settings,s.profile)||!storage.persistent||unremembered;
    saveDue=1.8;
    if(verify)saving+=performance.now()-then;
  };
  const toast=(msg,time=2)=>{tip=msg;tipTime=time};
  function reset(){
    sim.reset();input?.reset();
    float=[];tipTime=gearTime=flash=0;
    if(title||s.mode!=='won')gearNotice='';
  }
  function start(fresh,chapter=s.chapter??1){
    if(fresh||!hasSave){
      if(chapter>unlocked(s.profile))return;
      s=createGame(next(),s.profile,chapter);sim=localSession(s,step);
      driver=null;syncLocale();
      if(chapter!==1)eye.move(s,0,false,true);
    }
    else {
      // Resuming a telegraphed hit must never simulate it under the shoreline cinematic.
      eye.move(s,0,false,true);
    }
    library.request(s,true);
    waiting=s.mode==='play'&&library.blocking(s);
    hasSave=true;title=false;overlay=null;reset();audio.play('open');
    if(s.chapter&&s.tick===0)toast(realmTitle(s.chapter,settings.en),2.2);
    checkpoint();
  }
  function enterTrial(challenge=false){
    if(!expedition)expedition={s,sim,challenge,returnTo:overlay,origin:fitting.status.originPreview};
    awardState='';
    const coach=challenge&&s.challenge?s.lastMiss?.outcome:null;
    s=createTrial(preview,challenge,expedition.origin);
    if(coach)s.coach=coach;
    sim=localSession(s,stepTrial);
    library.request(s);waiting=library.blocking(s);
    title=false;overlay=null;driver=null;reset();
    eye.move(s,0,false,true);audio.play('open');
  }
  function enterHunt(run){
    if(run===s)return;
    if(!expedition)expedition={s,sim,returnTo:'hunt',origin:fitting.status.originPreview};
    s=run;finished=null;sim=localSession(s,stepHunt);
    overlay=null;driver=null;title=false;awardState='';
    reset();syncLocale();eye.move(s,0,false,true);
    // Decode only the actual encounter. Block both input and simulation
    // until its model can participate, including on a repeated route.
    library.request(s,true);
    waiting=library.blocking(s);
    audio.play('open');
  }
  function leaveTrial(){
    overlay=expedition.returnTo;finished=null;
    ({s,sim}=expedition);expedition=null;driver=null;
    title=true;waiting=false;pathError=false;
    reset();syncLocale();eye.move(s,0,true,true);library.request(s);
  }
  function command(key){
    const mode=panel();
    if(mode==='finale'){finale=-1;return}
    if(mode==='vista'){
      if(key==='back'){view.close();overlay='pause';reset()}
      else if(key==='closer'||key==='farther')view.scale(key==='closer'?1.16:1/1.16);
      else if(key==='reframe')view.open(!!s.phase);
      return;
    }
    if(key==='vista'&&mode==='pause'){
      view.open(!!s.phase);overlay='vista';reset();return;
    }
    if(key==='origins'&&title&&!mode){
      originSlots=saves.summaries(active,s,hasSave);
      overlay='origins';reset();audio.play('open');return;
    }
    if(mode==='origins'){
      if(key==='back'||key==='quit'){
        fitting.cancel();overlay=null;reset();
      }else if(/^tryOrigin[0-3]$/.test(key)){
        const id=Number(key.at(-1)),room=fitting.status;
        // Audition the visible skin without committing it or opening its save.
        if(id===room.originPreview&&!room.originLoading&&!room.originError)openChallenge(id,true);
      }else if(/^origin[0-3]$/.test(key))void fitting.tryOn(Number(key.at(-1)));
      else if(key==='retryOrigin')void fitting.tryOn(fitting.status.originPreview);
      else if(/^selectOrigin[0-3]$/.test(key)){
        const id=Number(key.at(-1));
        if(!fitting.accept(id))return;
        if(id!==active){
          const record=saves.read(id);
          active=id;storage=saves.slots[id];
          hasSave=!!record.state&&record.state.mode!=='won';
          s=hasSave?record.state:createGame(next(),record.profile);
          sim=localSession(s,step);driver=null;
          preview=entry=0;destination=1;pendingJob=null;pathError=false;shop=null;
          trophies=medals(shared,active);awardState='';syncLocale();
        }
        unremembered=!saves.select(active);
        start(false);
      }
      return;
    }
    if(key==='challenge'&&title&&!mode){openChallenge(active);return}
    if((key==='duel'||key==='spar')&&title&&mode==='challenge'&&preview>=3){
      enterTrial(key==='duel');return;
    }
    if(mode==='challenge'&&/^job[3-6]$/.test(key)){preview=Number(key.at(-1));return}
    if(key==='trial'&&mode==='path'&&title&&preview>=3){enterTrial();return}
    if(mode==='challenge'&&key==='hunt'&&title&&preview>=3){
      records=huntBoard(shared,preview,fitting.status.originPreview);
      overlay='hunt';reset();audio.play('open');return;
    }
    if(mode==='hunt'&&title){
      if(/^route[0-9]$/.test(key)){route=Number(key.at(-1));audio.play('open');return}
      if(key==='back'){overlay='challenge';reset();return}
      if(key==='chase'){enterHunt(createHunt(preview,fitting.status.originPreview,route,next()));return}
    }
    if(expedition){
      if(s.hunt){
        if(mode==='huntPick'&&/^gift[0-2]$/.test(key)){
          enterHunt(advanceHunt(s,Number(key.at(-1))));return;
        }
        if((mode==='huntWin'||mode==='huntLoss')&&key==='again'){
          enterHunt(createHunt(preview,expedition.origin,s.hunt.route,s.hunt.seed));return;
        }
        if(key==='back'&&['huntPick','huntWin','huntLoss'].includes(mode)){leaveTrial();return}
      }
      if(key==='again'&&['trialWin','trialLoss'].includes(mode)){enterTrial(expedition.challenge);return}
      if(key==='quit'||key==='back'&&['stream','trialWin','trialLoss'].includes(mode)){leaveTrial();return}
      if(['bag','forge','path','map','begin','confirm'].includes(key))return;
    }
    if(key==='retryModels'){library.retry();return}
    if(key==='language'){settings.en=!settings.en;syncLocale();tipTime=0;checkpoint();return}
    if(key==='sound'){settings.muted=!settings.muted;audio.setMute(settings.muted);checkpoint();return}
    if(mode==='map'&&/^trail[0-2]$/.test(key)){
      if(trackCache(s,Number(key.at(-1)))){checkpoint();audio.play('open')}
      return;
    }
    if(key==='conquest'&&(mode==='realms'||mode==='map')&&s.profile.nightClears){
      parentPanel=mode;volume=s.chapter??1;
      overlay='conquest';reset();audio.play('open');return;
    }
    if(mode==='conquest'&&title&&/^volume([1-9]|10)$/.test(key)){
      volume=Number(key.slice(6));audio.play('open');return;
    }
    if(key==='bestiary'&&(mode==='realms'||mode==='map')){
      parentPanel=mode;entry=((s.chapter??1)-1)*4;
      overlay='bestiary';reset();return;
    }
    if(mode==='bestiary'&&['bookPrev','bookNext'].includes(key)){
      entry=Math.max(0,Math.min(3,Math.floor(entry/12)+(key==='bookNext'?1:-1)))*12;
      reset();audio.play('open');return;
    }
    if(mode==='bestiary'&&/^entry([0-9]|[1-3][0-9])$/.test(key)){
      entry=Number(key.slice(5));audio.play('open');return;
    }
    if(key==='pacts'&&mode==='bag'&&s.profile.mirrorClears){overlay='pacts';reset();return}
    if(mode==='pacts'&&/^pact([4-9]|10)$/.test(key)){
      if(bindPact(s,Number(key.slice(4)))){checkpoint();audio.play('chest')}
      return;
    }
    if(key==='forge'&&(mode==='bag'||playing())){
      shop=workshop(s);overlay='forge';reset();return;
    }
    if(shopPanel(mode)){
      overlay=shopAction(s,shop,mode,key,quote=>{
        if(!forgeSaved(storage,s,settings,quote))return false;
        warn=!storage.persistent;
        audio.play(quote.op==='wear'?'open':'chest');
        return true;
      });
      if(!shopPanel(overlay))shop=null;
      reset();return;
    }
    if(key==='back'){
      if(mode==='bestiary'||mode==='conquest'){overlay=parentPanel;parentPanel=null;reset();return}
      if(mode==='switchRealm'){overlay=parentPanel==='realms'?'conquest':'realms';reset();return}
      if(mode==='returnDepth'){overlay=null;reset();return}
      if(mode==='changePath'){overlay='path';pathError=false;reset();return}
      if(mode==='challenge'){
        overlay=fromRoster?'origins':null;fromRoster=false;
        trophies=medals(shared,active);reset();return;
      }
      if(overlay){overlay=overlay==='refine'||overlay==='pacts'?'bag':overlay==='guide'?parentPanel:null;parentPanel=null}
      else if(['blessing','altar','inscribe'].includes(s.mode))step(s,{cancel:true});
      else if(playing())overlay='pause';
      reset();checkpoint();return;
    }
    if(key==='path'&&(playing()||title&&!mode||mode==='won'&&nextPromotion(s))){
      preview=nextPromotion(s)||s.profile.job||0;
      pathError=false;overlay='path';reset();return;
    }
    if(mode==='path'&&key==='nextPath'&&nextPromotion(s)){
      preview=nextPromotion(s);pathError=false;return;
    }
    if(mode==='path'&&/^job[0-6]$/.test(key)){
      preview=Number(key.at(-1));pathError=false;return;
    }
    // A second pointer can still hit the old choice before the next HUD frame.
    // Only an action from the confirmation view can spend rebirth jade.
    if(mode==='path'&&/^adopt[1-6]-[0-6]$/.test(key)||
      mode==='changePath'&&/^confirmPath[1-6]-[0-6]$/.test(key)){
      const target=Number(key.at(-3)),expected=Number(key.at(-1));
      const offer=promotionInfo(s.profile,target);
      if(preview!==target||expected!==(s.profile.job??0)||!offer.allowed||s.player.ultimate>0)return;
      if(!offer.cost&&mode==='changePath')return;
      if(offer.cost&&mode==='path'){overlay='changePath';reset();return}
      if(promoteSaved(storage,s,settings,target,expected,hasSave)){
        pathError=false;warn=!storage.persistent;pendingJob=target;
        overlay='path';reset();audio.play('chest');
      }else pathError=true;
      return;
    }
    if(key==='realms'&&title&&!mode){
      overlay='realms';reset();audio.play('open');return;
    }
    const pursue=mode==='conquest'&&title&&key==='pursue';
    if(pursue||mode==='realms'&&/^realm([1-9]|10)$/.test(key)){
      const n=pursue?volume:Number(key.slice(5));
      if(n>unlocked(s.profile))return;
      if(!hasSave||n===(s.chapter??1)){parentPanel=null;start(!hasSave,n)}
      else {destination=n;overlay='switchRealm';reset()}
      return;
    }
    if(key==='travel'&&mode==='switchRealm'){parentPanel=null;start(true,destination);return}
    if(key==='realmNext'&&mode==='won'&&(s.chapter??1)<realms.length){start(true,(s.chapter??1)+1);return}
    if(key==='guide'){parentPanel=overlay;overlay='guide';reset();return}
    if(key==='begin'&&title&&!mode){start(false);return}
    if(key==='abandon'&&title){overlay=key;return}
    if(key==='confirm'&&mode==='abandon'||key==='again'&&mode==='won'){start(true);return}
    if(key==='quit'&&['pause','won','dead','stream'].includes(mode)){
      hasSave=s.mode!=='won';waiting=false;title=true;overlay=null;reset();checkpoint();return;
    }
    if(['pause','bag','map'].includes(key)&&playing()){overlay=key;reset();checkpoint();return}
    if(mode==='bag'&&/^polish[0-2]$/.test(key)){
      selected=Number(key.at(-1));
      if(!s.profile.items.includes(selected))return;
      refineError=false;overlay='refine';reset();return;
    }
    if(mode==='refine'&&/^commit[0-2]-[01]$/.test(key)&&Number(key.at(-3))===selected){
      const info=jadeInfo(s.profile,selected);
      const level=Number(key.at(-1));
      if(!info.affordable||!info.refinable||info.level!==level)return;
      if(refineSaved(storage,s,settings,selected,level)){
        warn=!storage.persistent;overlay='bag';reset();audio.play('chest');
      }else refineError=true;
      return;
    }
    if(key.startsWith('equip')&&mode==='bag'){equip(s,Number(key.slice(5)));checkpoint();audio.play('open');return}
    // Depth buttons have separate IDs so a second altar tap on the old HUD
    // cannot commit the highest tier before the new menu has even appeared.
    if(mode==='returnDepth'&&/^depth[1-3]$/.test(key)){
      const depth=Number(key.at(-1));
      if(s.mode!=='altar'||depth>depthLimit(s))return;
      overlay=null;choose({choice:2,depth});return;
    }
    if(/^choice[0-2]$/.test(key)&&['blessing','altar','inscribe'].includes(mode)){
      if(mode==='altar'&&key==='choice2'){
        overlay='returnDepth';reset();audio.play('open');return;
      }
      choose({choice:Number(key.at(-1))});return;
    }
    if(key==='retry'&&mode==='dead'){step(s,{interact:true});reset();feedback(s.events);checkpoint()}
  }
  function choose(intent){
    step(s,intent);reset();feedback(s.events);audio.play('open');checkpoint();
  }
  function feedback(events){
    if(!events.length)return;
    const sounds=new Set();let contact=null,warningPan=0,chainPan=0;
    const pan=x=>Math.max(-.78,Math.min(.78,(x-s.player.x)*.115));
    for(const e of events){
      fx.emit(e);environment.emit(e);actors.emit(e);sounds.add(eventCue(e));
      if(e.type==='stoneBeat'){
        sounds.delete('stoneBeat');
        audio.play('stoneBeat',1,Math.sin(e.angle)*.81);
      }
      if(e.type==='thunder')chainPan=pan(e.x);
      if(e.type==='ultimate')eye.shake(.28,e.angle);
      if(e.type==='hit'&&!e.lightning&&(!contact||e.major&&!contact.major||
          e.major===contact.major&&e.amount>contact.amount))contact=e;
      // Only one impulse per swing regardless of the size of the crowd.
      if(e.type==='impact'){
        eye.impact(e);
        const heavy=e.riposte||e.combo===3;
        eye.shake(e.riposte?.24:heavy?.17:e.major?.10:.066,e.angle);
        if(e.chain>1){
          sounds.add('chain');
          const gained=e.bonus?'  +'+e.bonus+(settings.en?' Energy':' 神力'):'';
          const refund=e.refund>0?'  '+(settings.en?'Surge':'雷震')+' −'+e.refund.toFixed(2)+'s':'';
          toast(words('chain',settings.en)+'  × '+e.chain+gained+refund,1.08);
        }
        if(heavy){sounds.delete('hit');sounds.add(e.riposte?'counter':'heavy')}
      }
      if(e.type==='windup'&&e.major){sounds.add(s.chapter===2&&e.ripple?'ripple':s.chapter===3&&e.kind==='kui'?'glass':e.kind);warningPan=pan(e.x)}
      if(e.type==='release'&&e.kind==='kui'){
        sounds.add('drum');warningPan=pan(e.x);
        eye.shake(.125,e.angle);
      }
      if(e.type==='notice')toast(settings.en?e.en:e.text);
      if(e.type==='hit'||e.type==='hurt'||e.type==='heal'){
        const heal=e.type==='heal',ouch=e.type==='hurt';
        const key=!ouch&&!heal&&e.id!=null?e.id+'|'+(e.ultimate?'ult'+e.ultimate:e.lightning?'bolt':'strike'+s.actionTick):null;
        const prior=key&&float.find(f=>f.key===key&&f.age<.26);
        if(prior){
          prior.total+=e.amount;
          prior.text=String(Math.round(prior.total));
          prior.age=0;
          prior.size=Math.max(prior.size,26);
        }else float.push({key,total:e.amount,x:e.x,z:e.z,text:(heal?'+':ouch?'−':'')+Math.round(e.amount),age:0,shift:(Math.random()-.5)*70,
          c:heal?0x84ffc7:ouch?0xff795e:e.lightning?0x75edff:e.riposte?0xffb637:0xffe3a6,size:e.riposte?32:ouch||e.combo===3?26:20});
        if(float.length>12)float.shift();
        if(ouch)eye.shake(.19,e.angle);
      }
      if(e.type==='perfect')toast(words(e.relay?(s.coach?'coach'+s.coach:'returnNow'):e.cleansed?'cleansed':'perfect',settings.en),.75);
      if(e.type==='impact'&&e.riposte&&e.chain===1)toast(words('riposteLanded',settings.en),.8);
      if(['hurt','perfect','skill','win'].includes(e.type)){
        flash=e.type==='win'?.6:e.type==='skill'?.056:.175;
        flashColor=e.type==='hurt'?0xde1908:0xa1e7ff;
        if(e.type==='skill'&&!e.echo)eye.shake(.14,e.angle);
      }
    }
    const link=events.find(e=>e.type==='link');
    if(link)toast(words('linked'+link.job,settings.en)+'   ·   '+words('linked',settings.en),.8);
    if(events.some(e=>e.type==='thunder'&&e.relay))toast(words('boltLanded',settings.en),1.05);
    const advancement=events.findLast(e=>e.type==='levelup'||e.type==='promotion'||e.type==='ultimate');
    if(advancement){
      const e=advancement,en=settings.en,entry=jobsFor(s.profile.origin)[e.job??s.profile.job??0];
      if(e.type==='levelup'){
        const milestone=levelMilestone(e);
        const go=(milestone===15||milestone===35)&&promotionLabel(s,en);
        const note=go?go+'  ·  '+words(touch?'pathTap':'pathKey',en):
          words(({10:'awaken',45:'ultimateHint',60:'maxLevel'})[milestone]??'',en);
        toast('Lv. '+e.level+(note?'  ·  '+note:''),note?3.3:1.3);
        checkpoint();
      }else if(e.type==='promotion')toast(words('ascended',en)+'   ·   '+(en?entry.en:entry.name),2.2);
      else toast(en?entry.ultimateEn:entry.ultimate,1.1);
    }
    const reward=events.find(e=>e.type==='gear'||e.type==='inscribe');
    if(reward){
      const tr=k=>words(k,settings.en);
      if(reward.type==='inscribe')toast(tr('inscribed')+' · '+tr('rune'+reward.rune),2);
      else{
        const prefix=reward.converted?tr('gearConvert')+' +'+reward.converted:tr(reward.worn?'gearWear':'gearNew');
        // Chest rewards and level unlocks can arrive on this same tick.
        // Keep both lines visible without discarding the earlier notice.
        const grade=s.mode==='won'?tr('grade'+reward.gear.tier)+(settings.en?' ':'色 · '):'';
        gearNotice=prefix+' · '+grade+gearName(reward.gear,settings.en);
        gearTime=2.5;
      }
    }
    // One material accent per hit, even in a pack of mixed creatures.
    if(contact){
      sounds.delete('hit');
      audio.play(contact.surface,sounds.has('heavy')||sounds.has('counter')?.44:.89,pan(contact.x));
    }
    for(const name of sounds){
      const side=name==='thunder'?chainPan:
        (name==='ripple'||name==='glass'||name==='drum'||name==='kui'||name==='turtle'||name==='fish'||name==='wing')?warningPan:
        contact&&(name==='counter'||name==='heavy'||name==='kill')?pan(contact.x):0;
      audio.play(name,1,side);
    }
    if(advancement?.type!=='levelup'&&(reward?.type==='gear'||sounds.has('chest')||sounds.has('heal')||sounds.has('notice')||sounds.has('win')))checkpoint();
  }
  let menuConfirmHeld=false;
  function keys(dt){
    const k=game.keys,mode=panel();
    if(mode==='finale'){
      if(k.pressed('escape','enter','space','pad:b','pad:a'))finale=-1;
      return true;
    }
    if(mode==='vista'){
      if(k.pressed('escape','pad:b','pad:start'))command('back');
      else view.move(k,game.pointer.wheel,dt);
      return true;
    }
    if(mode==='pause'&&k.pressed('f','pad:y')){command('vista');return true}
    // A confirms menu choices and doubles as continuous attack in the field.
    if(k.pressed('pad:a'))menuConfirmHeld=!!mode||title;
    else if(menuConfirmHeld&&!k.down('pad:a'))menuConfirmHeld=false;
    const confirm=k.pressed('enter','pad:a','space');
    if(k.pressed('m'))command('sound');
    if(title&&!mode&&k.pressed('t','pad:y')){command('challenge');return true}
    if(title&&!mode&&k.pressed('o','pad:l1')){command('origins');return true}
    if(title&&!mode&&k.pressed('v','pad:r1')){command('realms');return true}
    if(mode==='won'&&s.chapter!==realms.length&&k.pressed('n','pad:r1')){command('realmNext');return true}
    if(k.pressed('escape','pad:start')||mode&&k.pressed('pad:b')){command('back');return true}
    if(mode==='origins'){
      if(k.pressed('t','pad:y'))command('tryOrigin'+fitting.status.originPreview);
      else menus.pad(k);
      return true;
    }
    if((mode==='path'||!mode&&(title||playing())||mode==='won'&&nextPromotion(s))&&k.pressed('c','pad:l2')){
      command(mode==='path'?'back':'path');return true;
    }
    if((mode==='bag'||playing())&&k.pressed('g')||(mode==='bag'&&k.pressed('pad:l1'))){
      command('forge');return true;
    }
    if(shopPanel(mode)){
      if(k.pressed('g'))command('back');
      else menus.pad(k);
      return true;
    }
    if(mode==='challenge'&&k.pressed('h','pad:y')){command('hunt');return true}
    if(mode==='hunt'||mode==='huntPick'||mode==='huntWin'||mode==='huntLoss'){
      if(menus.pad(k))return true;
      if(mode==='hunt'||mode==='huntPick'){
        const picking=mode==='huntPick';
        for(let i=0;i<(picking?3:routes.length);i++)if(k.pressed(String((i+1)%10))){
          command((picking?'gift':'route')+i);return true;
        }
        if(!picking&&confirm)command('chase');
      }else if(confirm)command('again');
      return true;
    }
    if(mode&&['bag','refine','path','changePath','challenge','trialWin','trialLoss','pause','stream','inscribe','altar','returnDepth'].includes(mode)&&menus.pad(k))return true;
    if((mode==='map'||mode==='realms')&&s.profile.nightClears&&k.pressed('u','pad:r1')){command('conquest');return true}
    if(mode==='conquest'){
      if(menus.pad(k))return true;
      if(title){
        if(confirm)command('pursue');
        else for(let i=1;i<=realms.length;i++)if(k.pressed(String(i%10)))command('volume'+i);
      }
      return true;
    }
    if((mode==='map'||mode==='realms')&&k.pressed('i','pad:l1')){command('bestiary');return true}
    if(mode==='bestiary'){
      if(k.pressed('q','pad:l1'))command('bookPrev');
      else if(k.pressed('r','pad:r1'))command('bookNext');
      else menus.pad(k);
      return true;
    }
    if(mode==='pacts'){menus.pad(k);return true}
    if(mode==='bag'&&k.pressed('p','pad:r1')){command('pacts');return true}
    if(mode==='map'){
      for(let i=0;i<3;i++)if(k.pressed(String(i+1))){command('trail'+i);return true}
      if(menus.pad(k))return true;
    }
    if(mode==='realms'||mode==='switchRealm'){
      if(menus.pad(k))return true;
      if(mode==='realms'){
        for(let i=1;i<=realms.length;i++)if(k.pressed(String(i%10)))command('realm'+i);
      }else if(confirm)command('travel');
      return true;
    }
    if(mode==='challenge'||mode==='path'||mode==='changePath')return true;
    if(mode==='trialWin'||mode==='trialLoss'){if(confirm)command('again');return true}
    if(mode==='refine')return true;
    if(mode==='stream'){if(confirm&&library.degraded)command('retryModels');return true}
    if(mode==='map'&&k.pressed('tab')||mode==='bag'&&k.pressed('b')){command('back');return true}
    if(mode==='pause'||mode==='guide'||mode==='map'||mode==='bag'){
      if(confirm)command('back');return true;
    }
    if(mode==='altar'||mode==='blessing'||mode==='inscribe'||mode==='returnDepth'){
      for(let i=0;i<3;i++)if(k.pressed(''+(i+1),['pad:x','pad:a','pad:y'][i])){
        command(mode==='returnDepth'?'depth'+(i+1):'choice'+i);break;
      }
      return true;
    }
    if(mode==='won'||mode==='dead'||mode==='abandon'){
      if(confirm)command(mode==='won'?'again':mode==='dead'?'retry':'confirm');
      return true;
    }
    if(title){if(confirm)command('begin');return true}
    if(k.pressed('tab','pad:select')){command('map');return true}
    if(k.pressed('b','pad:l1')){command('bag');return true}
    return false;
  }
  const frameTimes=[],slow=[];
  let profile=null,sceneTiming=null;
  let driver=null,last=0,frames=0;
  const project=(x,z,y)=>{
    const loc=eye.project(x,z,y);
    return loc?hud.project(loc.u,loc.v):null;
  };
  function update(elapsed){
    const stamp=verify?performance.now():0;
    const dt=title&&still?0:Math.min(.1,elapsed);
    clock+=dt;
    const skip=keys(dt);
    waiting=!title&&!overlay&&s.mode==='play'&&library.blocking(s);
    if(!expedition&&playing()&&pendingJob!=null){
      const {x,z,angle}=s.player;
      feedback([{type:'promotion',job:pendingJob,x,z,angle}]);
      pendingJob=null;
    }
    if(driver&&!title&&!waiting&&!overlay&&s.mode!=='won'&&(!expedition||s.mode==='play')){
      const amount=driver.rate;
      for(let i=0;i<amount;i++){
        const prev=s.mode;
        sim.advance(1/60,driver.next(s),feedback);
        if(!driver||prev!==s.mode||s.mode==='won'||library.blocking(s))break;
      }
    }else if(!skip&&playing()){
      const intent=input.read();
      if(menuConfirmHeld&&!intent.attackPressed&&!game.keys.down('j'))intent.attack=false;
      sim.advance(dt,intent,feedback);
    }
    // The finishing camera is presentation time only. The fixed-step
    // result and record are already final, even when skipped or hidden.
    if(finished!==s&&s.hunt&&s.victory){
      finished=s;
      if(!reduced&&!still)finale=0;
    }else if(finale>=0){
      finale+=dt/.7;
      if(finale>=1)finale=-1;
    }
    const mode=panel();
    if(s.mode==='huntWin'&&!awardState){
      awardState=recordHunt(shared,s);
      records=huntBoard(shared,preview,expedition.origin);
    }
    if(mode==='trialWin'&&s.challenge&&!awardState){
      awardState=award(shared,s);
      trophies=medals(shared,expedition.origin);
    }
    if(mode!==lastPanel){
      if(mode==='stream'||lastPanel==='stream'&&playing())input.stream(mode==='stream');
      else input.reset();
      sim.reset();
      if(!title)checkpoint();
      lastPanel=mode;
    }
    if(!expedition&&playing()&&(saveDue-=dt)<=0)checkpoint();
    flash=Math.max(0,flash-dt*1.6);
    tipTime-=dt;
    if(!mode&&gearTime>0&&(gearTime-=dt)<=0)gearNotice='';
    for(const item of float)item.age+=dt;
    float=float.filter(f=>f.age<.67);
    const beforeWorld=verify?performance.now():0;
    const target=eye.move(s,view.lens?0:dt,title,reduced,still,mode==='origins',view.lens,finale);
    if(view.lens)target.scenic=true;
    const worldDt=mode&&finale<0?0:dt;
    environment.update(s,worldDt,target);
    actors.update(s,worldDt,{title,eye,inView:eye.inView});
    fx.update(s,worldDt,{title,cover:actors.cover,inView:eye.inView,flash,flashColor,finale,quiet:reduced||!!mode&&finale<0});
    audio.update(!title,s.phase>0&&!s.victory,s.chapter??1);
    const beforeHud=verify?performance.now():0;
    const vm={s,lens:view.lens,route,records,trialFromBoard:expedition?.returnTo==='challenge'||expedition?.returnTo==='hunt',...fitting.status,originSlots,destination,entry,volume,shop,gearNotice,trophies,awardState,cover:actors.cover,selected,refineError,preview,pathError,degraded:library.degraded,panel:mode,title,hasSave,clock,inputs:input.touches(),low,reduced,project,touch,banner:tipTime>0?tip:'',warn,float,...settings};
    hud.draw(vm);menus(vm);
    if(!waitingForText){
      waitingForText=true;
      hud.textReady().then(()=>{
        textReady=true;
        boot.style.setProperty('--loaded','1');
        prepared=renderer.info.frame;
        game.invalidate();
      },error=>{
        // A turn of the phone can replace the opening text revisions.
        if(error?.name==='AbortError')waitingForText=false;
        else window.retryChapter(error);
      });
    }
    if(verify){
      const now=performance.now();
      if(last){
        const gap=stamp-last;
        frameTimes.push(gap);
        if(gap>=33&&profile){
          slow.push({...profile,ms:gap,between:stamp-profile.end,afterFrame:stamp-(profile.callbackEnd??profile.end)});
          if(slow.length>200)slow.shift();
        }
      }
      profile={frame:frames,tick:s.tick,room:s.room,time:stamp,sim:beforeWorld-stamp,
        world:beforeHud-beforeWorld,hud:now-beforeHud,save:saving,end:now,combo:s.player.combo,flash,events:s.events.map(e=>e.type)};
      saving=0;last=stamp;frames++;
      if(frameTimes.length>1600)frameTimes.shift();
    }
  }
  mark('play-start');
  await play3dAttached({
    parent:document.querySelector('#game'),width:1100,height:630,fit:'expand',backend:'webgl2',audio:false,
    webgl2PageBatching:'single-page',pixelRatio:low?1.25:undefined,
    async setup(play){
      mark('play-setup');
      game=play;
      for(const resource of [scene.environment,environment,actors,fx,audio,library])game.scope.use(resource);
      const fighter=model.then(async({hero,error})=>{
        if(error)throw error;
        actors.setHero(hero);
        const skin=prepareVisible(renderer,scene,hero.root);
        // The nearest guard can stream behind the title. A slow or missing
        // guard is handled at the encounter, never a title dependency.
        library.request(s);
        await skin;
        return hero;
      });
      const [hero,failure]=await Promise.all([fighter,coast,typeReady]);
      if(failure)throw failure.error;
      mark('scene-ready');
      boot.style.setProperty('--loaded','.9');
      fitting=fittingRoom(hero,active,(id,signal)=>warrior(scene,id,signal),actors.setHero);
      game.scope.use(fitting);
      if(verify)startUp=performance.now();
      game.canvas.focus({preventScroll:true});
      game.scope.use({dispose:game.keys.claim('tab',()=>playing()||panel()==='map')});
      hud=createHud(game);
      menus=accessibility(game,hud,command);
      input=controls(game,hud,command,f=>eye.magnify(f),playing,view,(u,v)=>eye.aim(u,v,s.player));
      // Detaching the HUD cancels queued attacks and movement independently
      // of page visibility. Model streaming keeps the same HUD and left thumb.
      game.scope.use({dispose:observeDisplay(game.ui,{removedFromStage:input.reset})});
      const hidden=()=>{if(document.hidden&&playing())command('pause')};
      const pagehide=()=>{input.reset();if(!title)checkpoint()};
      document.addEventListener('visibilitychange',hidden);
      window.addEventListener('pagehide',pagehide);
      game.scope.use({dispose(){document.removeEventListener('visibilitychange',hidden);window.removeEventListener('pagehide',pagehide)}});
      if(verify)window.liubo={
        drive(next,rate=1){driver=next?{next,rate:Math.max(1,Math.min(24,rate))}:null},
        read(){return {ready,title,startUp,active,lens:view.lens,finale,route,records,hunt:s.hunt,...fitting.status,originSlots,entry,volume,conquestReward:s.lastReward?.conquest,trail:s.trail,target:s.target,nextRoom:s.nextRoom,chapter:s.chapter??1,trial:!!expedition,challenge:!!s.challenge,review:s.lastMiss??s.lastRelay,coach:s.coach,rank:s.rank,returns:s.returns,trophies,awardState,environment:environment.info(),skyReady:environment.sky.ready,creatures:library.info(),panel:panel(),mode:s.mode,phase:s.phase,kills:s.kills,maxChain:s.maxChain,ripostes:s.ripostes,actionTick:s.actionTick,room:s.room,tick:s.tick,player:s.player,
          keys:s.keys,level:levelOf(s.profile),profile:s.profile,runes:s.runes??null,shop,seen:s.seen,power:s.power,depth:s.depth??1,blessing:s.blessing,zoom:eye.zoom,warning:warn,
          buttons:Object.fromEntries(hud.buttons.map(b=>[b.id,hud.page(b)])),contacts:input.touches(),locator:hud.locator,cover:actors.cover,framing:eye.framing,audio:audio.info(),frames,draws:renderer.info.drawCalls,triangles:renderer.info.triangles,low}},
        lastFrame(){return profile&&{...profile}},
        slowFrames(){return slow.splice(0)},
        timings(){return frameTimes.splice(0)}
      };
    },
    ...(verify?{measureSharedFrames:true}:{}),
    onFrameTiming:sample=>{
      // The world can advance while the overlay skips a frame under load.
      // Reveal only an accepted HUD submission after the glyphs are ready.
      if(!ready&&textReady&&renderer.info.frame>prepared&&sample.outcome==='submitted'){
        mark('title');
        ready=true;boot.hidden=true;
        delete window.egretGame.transfer;
      }
      if(!verify)return;
      if(profile)Object.assign(profile,sceneTiming,{overlaySubmit:sample.renderMs,callbackStart:sample.callbackStartMs,
        callbackEnd:sample.callbackEndMs,pending:sample.pendingFrames,preparation:sample.preparation});
      sceneTiming=null;
    },
    world:()=>({renderer,scene,camera,maxPixelRatio:software?.68:low?1.1:1.62,updateParticles:false,
      onFrameTiming:verify?sample=>{
        // Play advances the 3D clock before update() starts the current profile.
        // Group all clock steps with the HUD submitted in that same browser frame.
        sceneTiming??={sceneStart:sample.callbackStartMs,sceneSubmit:0,sceneUpdate:0};
        sceneTiming.sceneSubmit+=sample.renderMs;
        sceneTiming.sceneUpdate+=sample.updateMs;
      }:undefined}),
    update
  });
}
run().catch(window.retryChapter);
