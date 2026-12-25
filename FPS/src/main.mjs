// One native Play clock advances the existing 3D view, game rules and UI.
import { createUiSemantics } from '@egret/engine/ui/semantics';
import { createUiTester } from '@egret/engine/ui/testing';
import { createBrowserSemantics } from '@egret/engine/web/semantics';
import { openBrowserBundleCache, prefersReducedMotion, watchReducedMotion } from '@egret/engine/web/kit';
import { Scene3D, createPerspectiveCamera3D } from '@egret/engine/world3d';
import { loadModels } from './asset-models.mjs?v=20261128-tripo-scene';
import { installStationDetail, readIndexPack } from './station-detail.mjs';
import { createArtTransport } from './art-transport.mjs';
import { streamRooms } from './room-stream.mjs';
import { ROOM_ROLES } from './station-rooms.mjs';
import { ART_REVISION, DETAIL_REVISION, MODEL_FILES } from './art-revision.mjs';
import { createAudio } from './audio.mjs';
import { createBot } from './bot.mjs';
import { createInput } from './input.mjs';
import { createGame } from './sim.mjs';
import { createStats } from './native-stats.mjs';
import { loadSettings, saveSettings } from './native-settings.mjs';
import { createMenus } from './ui/menus.mjs';
import { createCombatHud } from './ui/hud.mjs';
import { HUD_DENSITY } from './ui/station-captions.mjs';
import { createTouchControls } from './ui/touch.mjs';
import {PANEL_ROLES,preparePanels} from './prepare-panels.mjs';
import {assemble,bindStationLifetime,prepareSurfaces} from './prepare-station.mjs';
import {deferModelShadows,prepareModelShadows,canOffloadShadow,prepareLargeShadow} from './model-shadows.mjs';
import { viewSteps } from './view.mjs?v=20261128-tripo-scene';

const gameArea=document.querySelector('#game'), canvas=document.querySelector('#stage'), boot=document.querySelector('#boot');
const params=new URLSearchParams(location.search), useWebGPU=params.get('backend')==='webgpu';
const status={error:'',frames:0,mode:'boot',game:undefined,buildVersion:new URL(import.meta.url).pathname.split('/').pop(),boot:{code:performance.now()}};
globalThis.__cutoff=status;
const settings=loadSettings(params), semantics=createUiSemantics();
const chinese=()=>settings.lang==='zh';
const reduced=()=>settings.reducedMotion==='reduce'||(settings.reducedMotion!=='normal'&&prefersReducedMotion());
function pageLanguage(){document.documentElement.lang=chinese()?'zh-CN':'en';document.title=chinese()?'断流行动 / Operation Cutoff':'Operation Cutoff / 断流行动';}
pageLanguage();
let menus,combatHud,input,touchControls,worldView,updatePaused;
const stationJob=new AbortController();
globalThis.egretLaunch?.stage('boot',0.4);
const surfacesReady=prepareSurfaces(stationJob.signal);
const backend=await (useWebGPU?import('@egret/engine/webgpu/world3d'):import('@egret/engine/webgl2/world3d'));
status.boot.backend=performance.now();
globalThis.egretLaunch?.stage('boot',0.7);
// The presentation can already accept settings and input help. Only enable
// deployment after the first view has actually been assembled and uploaded.
let lastProgress=-Infinity;
function showProgress(phase,fraction=0) {
  if(stationJob.signal.aborted||!menus||status.mode!=='boot')return;
  const {complete=0,total=0,bytes=0,size=0}=status.assetProgress??{};
  if(((phase===0&&complete!==total)||(phase===1&&fraction>0))&&performance.now()-lastProgress<120)return;
  lastProgress=performance.now();
  const loaded=phase===0 ? (size?Math.floor(70*bytes/size+5*complete/total):0)
    : phase===1?75+Math.floor(20*fraction) : phase===2?96:99;
  if(phase===0)globalThis.egretLaunch?.stage('assets',loaded/75);
  else globalThis.egretLaunch?.stage('scene',(loaded-75)/25);
  menus.setBriefing(phase,loaded);
}
function loadStationArt(panels){
  const cache=params.get('cache')==='0'?undefined:openBrowserBundleCache('cutoff-station-glb-v1');
  const progress=status.assetProgress={complete:0,total:0,bytes:0,size:0};
  const received=new Map();
  const transport=createArtTransport({
    files:MODEL_FILES,cache,decode:backend.loadGltfFromUrl3D,
    progress(file,n){
      if(!received.has(file))return;
      progress.bytes+=n-received.get(file);
      received.set(file,n);
      showProgress(0);
    }
  });
  status.transport=transport.stats;
  return loadModels(transport,{
    firstRoles:panels?PANEL_ROLES:[],onModel:panels?.enqueue,
    strict:true,revision:ART_REVISION,signal:stationJob.signal,
    deferRoles:staged?[...ROOM_ROLES,'helicopter']:[],
    onPlan({start,background}){
      for(const {file} of start){
        received.set(file,0);
        progress.size+=MODEL_FILES[file]?.size??0;
      }
      status.stream={initialFiles:start.length,lateFiles:background.length,
        lateBytes:background.reduce((sum,{file})=>sum+(MODEL_FILES[file]?.size??0),0),
        mounted:[],done:!background.length};
    },
    onProgress({complete,total}){Object.assign(progress,{complete,total});showProgress(0);}
  });
}
const staged=params.get('art')!=='original'&&params.get('stream')!=='0';
let cancelPendingLock=()=>false;
function fail(cause){
  if(status.error||stationJob.signal.aborted)return;
  if(!menus && globalThis.egretLaunch?.fatal)globalThis.egretLaunch.fatal(cause);
  else globalThis.egretLaunch?.fail();
  const message=cause?.code==='MODEL_LOAD_FAILED'
    ? (chinese()?'美术资源加载未完成，请检查网络后重试。':'Game art could not finish loading. Check your connection and retry.')
    : (chinese()?'出错了：':'Error: ')+(cause?.message??cause);
  stationJob.abort();
  status.error=[cause?.code,cause?.message,cause?.stack??cause].filter(Boolean).join('\n');status.mode='error';
  if(cause?.code==='MODEL_LOAD_FAILED')status.models={loaded:[],failures:cause.failures};
  input?.setEnabled(false);input?.release();if(worldView)worldView.paused=true;
  combatHud?.setVisible(false);touchControls?.setVisible(false);
  if(menus){menus.setError(message);boot.hidden=true;}else{boot.hidden=false;boot.textContent=message;}
}
async function setup(p){
  const scope=p.scope;
  const projection=createBrowserSemantics({semantics,canvas:p.canvas,width:p.browser.frame.width,height:p.browser.frame.height,label:chinese()?'断流行动':'Operation Cutoff',onError:fail});
  // The native menu has its own clock. Let the world present the final gameplay
  // pose and refresh on viewport changes, then stop the costly 3D passes.
  let pauseDraws=0;
  function refreshWorld(){
    pauseDraws=2;
    if(worldView&&!status.error)worldView.paused=false;
  }
  const stopProjection=p.browser.onScreenChange(()=>{
    projection.sync(p.browser.frame);
    refreshWorld();
  });
  scope.use({dispose(){stopProjection();projection.dispose();}});
  const noContextMenu=event=>event.preventDefault();
  gameArea.addEventListener('contextmenu',noContextMenu);
  scope.use({dispose(){gameArea.removeEventListener('contextmenu',noContextMenu);}});
  let worldOptions,game,bot,deployed=false,mode='title',mouseAttempt=0,time=0,endIn=0,view,renderer,focusOn=true,stats,atmosphere,baseFov=settings.fov,statText,lastStats=0,menuWeapon='';
  const SUNLIGHT=[-.72,-.4,-.56],auto=params.get('auto')==='1';
  let deploy=()=>{},resume=()=>{},pause=()=>{},setMode=()=>{},applyQuality=()=>{},openBag=()=>{},closeBag=()=>{};
  const audio=createAudio();audio.setVolume(settings.volume);
  scope.use({dispose:()=>audio.dispose?.()});
  const actions={
    deploy:()=>deploy(),restart:()=>deploy(),resume:()=>resume(),
    selectWeapon(weapon){if(mode==='play'&&['rifle','pistol','marksman'].includes(weapon))menuWeapon=weapon;},
    requestCloseBag(){closeBag();},
    'drag-look'(){if(mode!=='pause'||input.capturePending)return;audio.resume();input.dragLook=true;setMode('play');},
    click(){audio.resume();audio.click();},
    changed(key){
      saveSettings(settings);
      if(key==='quality'||key==='fov')refreshWorld();
      if(key==='quality')applyQuality();
      if(key==='volume')audio.setVolume(settings.volume);
      if(key==='fov')view?.setFov(settings.fov);
      if(key==='lang'){
        pageLanguage();combatHud?.setLanguage(settings.lang);touchControls?.setLanguage(settings.lang);
        p.canvas.setAttribute('aria-label',chinese()?'断流行动':'Operation Cutoff');
      }
      if(key==='reducedMotion'&&view)view.reducedMotion=reduced();
      if(input){input.sensitivity=settings.sensitivity;input.adsSensitivity=settings.adsSensitivity;input.invertY=settings.invertY;}
    },onError:fail
  };
  menus=createMenus(p,gameArea,settings,actions);
  scope.use({dispose:()=>menus.dispose()});
  status.ui={game:p,canvas:p.canvas,semantics,tester:createUiTester({semantics}),menus,ready:menus.titleReady};
  menus.setTouch(p.device==='touch');
  status.menuBack=()=>menus.handleBack();
  showProgress(0);
  boot.hidden=true;
  status.boot.ui=performance.now();
  // Make the native briefing, input help and settings usable during the download.
  // The deploy binding remains disabled through assembly and GPU preparation.
  void menus.titleReady().then(async()=>{
    if(stationJob.signal.aborted||status.error||status.mode!=='boot')return;
    p.invalidate();
    await globalThis.egretLaunch?.ready();
    status.boot.briefing=performance.now();
  }).catch(error=>{if(!stationJob.signal.aborted)fail(error);});
  const cuts=typeof PANEL_WORKER!=='undefined'&&typeof Worker==='function'&&params.get('panels')!=='0'
    ? preparePanels(stationJob.signal,()=>new Worker(new URL(PANEL_WORKER,import.meta.url),{type:'module'}))
    : undefined;
  const modelsReady=params.get('art')==='original'?Promise.resolve({bundle:null}):
    loadStationArt(cuts).then(bundle=>({bundle}),error=>({error}));
  // Only an optimisation. Never delay deployment or discard full geometry if the
  // extra index stream is unavailable. The GLBs remain the sole art source.
  const detailReady=params.get('art')==='original'||params.get('lod')==='0'?null:
    fetch(new URL('../assets/station.lod?v='+DETAIL_REVISION,import.meta.url),{priority:'low',signal:AbortSignal.timeout?.(60000)})
    .then(async response=>{
      if(!response.ok)throw Error('Station detail HTTP '+response.status);
      return readIndexPack(new Uint8Array(await response.arrayBuffer()));
    }).catch(error=>{status.detail={fallback:String(error)};return null;});
  try{
    const rendererReady=useWebGPU
      ? backend.createWebGPURenderer3D({canvas,antialias:true,toneMapping:'aces',onDeviceLost:message=>fail(message||'device lost')})
      : Promise.resolve(backend.createWebGL2Renderer3D({canvas,antialias:true,toneMapping:'aces'}));
    renderer=await rendererReady;
    if(stationJob.signal.aborted){renderer.dispose();return;}
    scope.use(renderer);
    const art=await modelsReady;
    if(stationJob.signal.aborted)return;
    status.boot.assets=performance.now();
    if(art.error)throw art.error;
    if(art.bundle)scope.use(art.bundle);
    showProgress(1);
    const models=art.bundle?.models??{},rooms=staged?[]:undefined;
    status.models={loaded:Object.keys(models),failures:art.bundle?.failures??{}};
    status.renderer=renderer;
    const gl=useWebGPU?null:renderer.context,ext=gl?.getExtension('WEBGL_debug_renderer_info');
    status.adapter=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'';
    Object.assign(renderer.postProcess,{bloom:true,bloomThreshold:1.15,bloomIntensity:.4,fxaa:true,saturation:1.04,contrast:1.07,vignette:.28,ssaoRadius:.6,ssaoIntensity:1});
    atmosphere=backend.createAtmosphere3D({fogColor:0xcfb7a2,fogDensity:.0065,fogHeight:0,fogFalloff:.07,shaftIntensity:.5,shaftLength:.7});
    renderer.postProcess.custom=atmosphere.post;
    const scene=new Scene3D(),camera=createPerspectiveCamera3D({fov:settings.fov,near:.03,far:460});
    scene.addChild(camera);status.scene=scene;status.camera=camera;
    // Keep the existing scene and custom rendering configuration, rather than play3d's default lights and preset.
    const share=cuts ? .4 : 0;
    const [preparedArt,panels]=await Promise.all([surfacesReady,cuts?.complete(part=>showProgress(1,part*share))]);
    status.boot.panels=panels?.size??0;
    status.boot.worker=!!preparedArt;
    // Present the asset milestone before starting the heavier construction steps.
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    if(stationJob.signal.aborted)return;
    status.boot.sceneStart=performance.now();
    const advance=settings.quality==='low'||params.get('shadows')==='0' ? deferModelShadows : next=>next();
    view=await assemble(viewSteps(scene,camera,{fov:settings.fov,models,rooms,panels,art:preparedArt}),
      advance,progress=>{
        if(stationJob.signal.aborted||scope.state!=='open')throw Error('Station setup cancelled');
        showProgress(1,share+progress*(1-share));
      });
    status.view=view;
    status.boot.sceneEnd=performance.now();
    const active=()=>scope.state==='open'&&!stationJob.signal.aborted&&!status.error;
    const installDetail=(batches,objects)=>{
      if(!batches.length)return;
      // Snapshot the initial batches before late meshes join view.stationBatches.
      const batchList=batches.slice();
      detailReady?.then(rows=>{
        if(!rows||!active())return;
        const handle=scope.use(installStationDetail(batchList,rows,canvas,objects));
        status.detail={matched:(status.detail?.matched??0)+handle.matched,
          objects:(status.detail?.objects??0)+(handle.objectCount??0)};
      }).catch(error=>{status.detail={...status.detail,fallback:String(error)};});
    };
    installDetail(view.stationBatches,view.detailObjects);
    const slots=new Map(rooms?.map(item=>[item.role,scope.use(item)]));
    function loadScenery(){
      if(!art.bundle?.loadDeferred||!active())return;
      const mount=(model,signal,schedule)=>{
        if(!active())return;
        const slot=slots.get(model.name);
        if(!slot)throw Error('No staging slot for '+model.name);
        const attach=nodes=>{
          // The animated helicopter is attached directly and has no static batches.
          if(nodes.length)installDetail(view.addStationProps(nodes));
          status.models.loaded.push(model.name);
          status.stream.mounted.push(model.name);
        };
        if(renderer.shadowsEnabled && schedule && slot.mountPrepared && canOffloadShadow(model)){
          return deferModelShadows(()=>slot.mountPrepared(model,async(group,commit)=>{
            const finish=await prepareLargeShadow(group,signal);
            if(signal.aborted||!active())return;
            await schedule('upload',()=>{
              if(signal.aborted||!active())return;
              if(finish?.())status.stream.shadowWorker=true;
              if(renderer.shadowsEnabled)prepareModelShadows(group);
              attach(commit());
            });
          }));
        }
        const build=()=>slot.mount(model);
        attach(renderer.shadowsEnabled?build():deferModelShadows(build));
      };
      status.stream.start=performance.now();
      const stream=(jobs,load,signal)=>streamRooms(jobs,load,signal,slots,status.stream,{
        residency:()=>renderer.info.textureResidency,
      });
      void art.bundle.loadDeferred(mount,stream).then(()=>{
        if(!active())return;
        status.stream.done=true;
        status.stream.finished=performance.now();
        if(Object.keys(status.models.failures).length)status.stream.fallback=Object.keys(status.models.failures);
      }).catch(error=>{
        if(active())Object.assign(status.stream,{done:true,fallback:String(error)});
      });
    }
    view.reducedMotion=reduced();
    scope.use({dispose:watchReducedMotion(value=>{if(!settings.reducedMotion||settings.reducedMotion==='system')view.reducedMotion=value;})});
    stats=createStats(renderer);scope.use(stats);status.stats=stats;
    if(params.get('trace')==='1')stats.startTrace({capacity:1800,slowMs:50});
    if(params.get('stats')==='1'){statText=p.text('',{size:14,color:0xa4f5cb,layer:'ui'});p.pin(statText,{left:7,top:7});}
    combatHud=createCombatHud(p,{camera,stage:canvas,settings,actions});status.ui.hud=combatHud;
    input=createInput(p,{gameArea,canLook:()=>!menus.bagOpen,
      onBag(){if(mode==='play'&&!menus.bagOpen)openBag();},
      onPause(reason){if(menus.handleBack())return;pause(reason);},
      onTouch(){mouseAttempt++;menus.setTouch(true);combatHud.setTouch(true);menus.setMouseStatus(null);},
      onMouse(){menus.setTouch(false);combatHud.setTouch(false);if(!auto)pause('released');}
    });
    input.sensitivity=settings.sensitivity;input.adsSensitivity=settings.adsSensitivity;input.invertY=settings.invertY;
    touchControls=createTouchControls(p,input,semantics,settings);status.ui.touch=touchControls;status.input=input;
    menus.setTouch(input.touchMode);combatHud.setTouch(input.touchMode);
    let wasFullscreen=document.fullscreenElement===gameArea;
    const fullscreenChanged=()=>{
      const current=document.fullscreenElement===gameArea;
      if(wasFullscreen&&!current&&!input.touchMode&&!auto)pause('released');
      wasFullscreen=current;
    };
    document.addEventListener('fullscreenchange',fullscreenChanged);
    scope.use({dispose(){document.removeEventListener('fullscreenchange',fullscreenChanged);}});
    applyQuality=()=>{
      const high=settings.quality==='high',low=settings.quality==='low',off=name=>params.get(name)==='0';
      renderer.postProcess.enabled=!low&&!off('post');
      renderer.postProcess.ssao=high&&!off('ssao');
      renderer.shadowsEnabled=!low&&!off('shadows');
      if(renderer.shadowsEnabled)prepareModelShadows(scene);
      view.setShadowSize(high?2048:1024);
      view.setReflections(!low&&!off('reflect'));
      focusOn=high&&!off('dof');
      renderer.tiledLights=params.get('lights')!=='near';
      view.setTiledLamps(renderer.tiledLights===true);
      if(!focusOn)renderer.postProcess.dof=false;
    };
    applyQuality();
    function newGame(){
      const seed=Number(params.get('seed'))||(Date.now()%100000)+1;
      game=createGame({seed});menuWeapon='';bot=auto?createBot(game):undefined;view.attach(game);status.game=game;
    }
    setMode=next=>{
      refreshWorld();
      mouseAttempt++;mode=next;status.mode=next;
      menus.show(next==='play'?'none':next);menus.setMouseStatus(null);
      input.setEnabled(next==='play');menus.toggleBag(false);
      combatHud.setVisible(next==='play');combatHud.setTouch(input.touchMode);menus.setTouch(input.touchMode);
      audio.setPaused(next!=='play'&&next!=='title');
      if(next!=='play'){input.dragLook=false;input.release();}
    };
    resume=()=>{
      if(!input||input.capturePending)return;
      audio.resume();
      if(auto||input.touchMode||p.device==='gamepad')return setMode('play');
      if(settings.mouseMode==='drag'){input.dragLook=true;return setMode('play');}
      // Request in the real native control activation; do not run rules until lock is confirmed.
      setMode('pause');menus.setMouseStatus('waiting');
      const attempt=mouseAttempt;
      void input.capture(settings.mouseMode==='raw').then(locked=>{
        if(attempt!==mouseAttempt)return;
        if(locked&&input.locked&&document.hasFocus()&&!document.hidden&&!menus.snapshot().panel)setMode('play');
        else{input.release();menus.setMouseStatus('failed');}
      });
    };
    // A real inventory is an interactive native view: give it the cursor and
    // prevent menu contacts from becoming gameplay input. Rules keep running
    // exactly as before while the bag is open; resume requests lock again from
    // the actual Close/weapon control gesture, with the existing retry path.
    openBag=()=>{if(mode!=='play'||menus.bagOpen)return;input.setEnabled(false);input.release();menus.toggleBag(true);};
    closeBag=()=>{if(mode!=='play'||!menus.bagOpen)return;menus.toggleBag(false);resume();};
    deploy=()=>{if(!view||!input||input.capturePending)return;if(deployed)newGame();deployed=true;combatHud.reset();endIn=0;resume();};
    cancelPendingLock=()=>{
      if(!input.capturePending)return false;
      mouseAttempt++;input.release();menus.setMouseStatus('released');return true;
    };
    pause=reason=>{
      if(!(mode==='play'&&game.state!=='dead'&&game.state!=='won')&&!input.capturePending)return;
      setMode('pause');menus.setMouseStatus(reason);
    };
    newGame();

    // Existing picture response and rule update order.
    const BASE={saturation:1.04,contrast:1.07,vignette:.28};
    renderer.postProcess.dofRadius=0;
    let focus=30,focusIn=0,hurt=0,deadFor=0;
    function flinch(amount){hurt=Math.min(1.2,hurt+.25+amount/35);}
    function grade(dt){
      const post=renderer.postProcess,player=game.player,playing=mode==='play';
      hurt=Math.max(0,hurt-dt*1.4);
      deadFor=playing&&game.state==='dead'?deadFor+dt:0;
      const low=playing?Math.max(0,1-player.health/45):0,gone=Math.min(1,deadFor/1.5);
      post.saturation=BASE.saturation*(1-Math.min(.9,low*.55+hurt*.25+gone*.9));
      post.vignette=BASE.vignette+low*.3+hurt*.3+gone*.35;
      post.contrast=BASE.contrast+hurt*.12;
      if(!focusOn)return;post.dof=true;
      if(!playing){
        post.dofFocus=.4;post.dofRange=.2;
        post.dofRadius+=((mode==='title'?0:5)-post.dofRadius)*Math.min(1,dt*6);
        if(mode==='title'&&post.dofRadius<.01)post.dofRadius=0;
        return;
      }
      focusIn-=dt;if(focusIn<=0){focusIn=.12;focus+=(Math.max(1.5,game.sightDistance())-focus)*.5;}
      post.dofFocus=focus;post.dofRange=Math.max(2.5,focus*(1.1-.45*player.aim));
      // Both backends run the full-screen blur for any positive radius.
      // Settle a decaying focus at zero once it passes below 1/100 of a pixel.
      const target=player.aim*3.2+hurt*3+low*1.6+gone*5;
      post.dofRadius+=(target-post.dofRadius)*Math.min(1,dt*10);
      if(target<.01&&post.dofRadius<.01)post.dofRadius=0;
    }
    updatePaused=dt=>{
      if(status.error||mode!=='pause'||!worldView||pauseDraws>0)return;
      worldView.paused=true;
      audio.update(Math.min(dt,.1),game,view.helicopter,mode);
    };
    const STEP=1/60;
    function frame(dt){
      const particleDelta=dt;
      stats.begin();status.frames++;
      if(status.frames===1&&auto)queueMicrotask(deploy);
      dt=Math.min(dt,.1);time+=dt;
      if(mode==='play'&&dt>1e-5){
        const record=bot?bot.think(dt):input.sample(dt);
        if(mode==='play'){
          if(!menus.bagOpen&&menuWeapon){record.weapon=menuWeapon;menuWeapon='';}
          if(record.weapon==='swap'||record.weapon==='next'||record.weapon==='previous'){
            const order=['rifle','pistol','marksman'],at=order.indexOf(game.player.weapon);
            record.weapon=order[(at+(record.weapon==='previous'?order.length-1:1))%order.length];
          }
          for(let left=dt;left>1e-5;left-=STEP){
            game.update(Math.min(STEP,left),record);
            record.lookYaw=record.lookPitch=0;record.firePressed=false;record.weapon='';
          }
          for(const event of game.events){
            if(event.type==='playerHit')flinch(event.amount);
            view.handle(event,game);combatHud.handle(event);audio.handle(event,game);
          }
          game.events.length=0;
          if(game.state==='dead'||game.state==='won'){
            endIn+=dt;
            if(endIn>(game.state==='dead'?1.8:4)){
              if(game.state==='dead')menus.setDead(game);else menus.setDebrief(game);
              setMode(game.state==='dead'?'dead':'debrief');
            }
          }
        }
      }
      stats.lap('rules');
      camera.fov=baseFov;
      view.update(mode==='pause'?0:dt,game,mode==='title'?'title':'play',time);
      baseFov=camera.fov;
      // Same documented keepWidthBelow projection for the retained low-level Camera3D, not a changed game rule.
      if(camera.aspect<1)camera.fov=Math.min(170,2*Math.atan(Math.tan(baseFov*Math.PI/360)/camera.aspect)*180/Math.PI);
      if(mode!=='title'){
        const player=game.player;
        combatHud.update(game,dt,{x:player.x,y:player.y+player.eye,z:player.z,yaw:player.yaw,pitch:player.pitch+player.kick,fov:camera.fov,aspect:camera.aspect});
      }
      menus.updateBag(game);
      touchControls.setVisible(mode==='play'&&input.touchMode&&!menus.bagOpen);touchControls.update(game.player);
      if(statText&&time-lastStats>=.25){
        lastStats=time;statText.text=Math.round(stats.fps)+' FPS | '+stats.average.frame.toFixed(1)+' ms | '+stats.drawCalls+' draws';
      }
      atmosphere.update(camera,SUNLIGHT);audio.update(dt,game,view.helicopter,mode);grade(dt);view.renderReflection(renderer);
      // Preserve the World3D ordering and original clock, including a long frame.
      if(!worldView?.paused)view.updateParticles(particleDelta);
      stats.lap('view');stats.end(game.aliveCount());
      if(mode==='pause'&&pauseDraws>0)pauseDraws--;
    }
    stats.measure=options=>renderer.measureFrame?.(()=>{view.renderReflection(renderer);renderer.render(scene,camera);},options);
    showProgress(2);
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    if(!active())return;
    const pixelRatio=Math.min(typeof devicePixelRatio==='number'?devicePixelRatio:1,Number(params.get('ratio'))||1.5);
    renderer.resizeToDisplaySize(pixelRatio);if(canvas.height>0)camera.aspect=canvas.width/canvas.height;
    status.warmup={startedAt:performance.now()};performance.mark('fps.boot.first-view.start');
    status.warmup.prepared=await view.prepare(renderer);
    if(!active())return;
    showProgress(3);
    await new Promise(resolve=>requestAnimationFrame(resolve));
    if(!active())return;
    // Native preparation compiles variants; the bounded initial draw still uploads the existing mesh/texture data.
    Object.assign(status.warmup,view.warm(renderer,game),{finishedAt:performance.now()});
    performance.mark('fps.boot.first-view.end');
    if(status.error)return;
    globalThis.egretLaunch?.stage('ui');
    setMode('title');
    requestAnimationFrame(loadScenery);
    // Attach the configured world through the public single-clock companion after warmup.
    worldOptions={renderer,scene,camera,updateParticles:false,maxPixelRatio:Number(params.get('ratio'))||1.5,onUpdate:frame,onError:fail};
  }catch(cause){
    void modelsReady.then(art=>{if(!status.models)art.bundle?.dispose();});fail(cause);
  }
  status.menuBack=()=>{if(mode!=='play')menus.handleBack();};
  // An asset failure keeps the native retry interface active without an attached world.
  return worldOptions;
}
try{
  const session=await backend.play3dAttached({
    parent:gameArea,width:960,height:540,portrait:{width:420,height:760},fit:'expand',
    uiScale:{min:44/48,max:1.25},audio:false,semantics,
    ...(params.get('trace')==='1' ? {
      measureSharedFrames:true,onFrameTiming:sample=>status.stats?.observeFrame(sample),
    } : {}),
    // Independent 2D raster density keeps small labels sharp on ordinary DPR=1 desktops as well.
    backend:useWebGPU?'webgpu':'webgl2',renderMode:'on-demand',pixelRatio:HUD_DENSITY,
    // Start Play with the native loading UI. A world factory that waits for
    // every GLB would also delay the first UI presentation on mobile.
    world:()=>undefined,onError:fail,onWarning:warning=>{status.warnings??=[];if(status.warnings.length<50)status.warnings.push(String(warning?.message??warning));},
    update(dt,p){
      try{
        updatePaused?.(dt);
        if(p.keys.pressed('Escape','pad:b')&&!cancelPendingLock()&&(status.mode!=='play'||status.ui?.menus.bagOpen)){
          status.ui?.menus.bagOpen?status.ui.menus.handleBack():status.menuBack?.();
        }
      }finally{
        // The native key, mouse and relative-delta snapshot survives every
        // World3D substep of this browser frame, then clears after Play.update.
        input?.endFrame();
      }
    }
  });
  if(stationJob.signal.aborted)throw stationJob.signal.reason;
  globalThis.egretLaunch?.stage('assets');
  bindStationLifetime(window,session.game,stationJob,status);
  const options=await setup(session.game);
  if(options&&!stationJob.signal.aborted&&!status.error){
    worldView=session.setWorld(options);
    // The final deploy label replaces the live percentage only when the
    // station is complete. Present that revision over the attached world.
    await menus.titleReady();
    session.game.invalidate();
    await globalThis.egretLaunch?.ready();
    status.boot.ready=performance.now();
  }
  Object.defineProperty(status,'worldView',{enumerable:true,get:()=>session.view});
}catch(cause){fail(cause);}
