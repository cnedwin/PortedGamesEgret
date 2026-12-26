// Jelly Pandas: hold a toy island for fifteen minutes against a candy horde.
//
// This file starts the game and runs its frame. The other modules each own
// one concern:
//   sim.mjs, toys.mjs  the rules (no page needed)
//   island.mjs         the height grid shared by drawing and collision
//   data.mjs           pandas, toys, charms, enemies, bosses and text
//   view.mjs, panda.mjs  everything drawn in 3D
//   hud.mjs            the native overlay and native world markers
//   input.mjs, audio.mjs  devices and sound
import { createEngine } from '@egret/engine';
import { createWorld3DOverlay } from '@egret/engine/webgl2/world3d';
import { loadSettings, saveSettings, bestScore, submitScore } from './save.mjs';
import { Scene3D, createFollowCamera3D, createPerspectiveCamera3D } from '@egret/engine/world3d';
import { createJournal } from './journal.mjs';
import { createAudio } from './audio.mjs';
import { createHud } from './hud.mjs';
import { createInput } from './input.mjs';
import { createIslandWindow, groundHeight } from './island.mjs';
import { createGame, prepareIsland } from './sim.mjs';
import { createStats } from './stats.mjs';
import { createView } from './view.mjs';

// ---- address options ----------------------------------------------------------------
//   ?backend=webgpu  draw with WebGPU instead of WebGL2
//   ?lang=en|zh      interface language (defaults to the browser's)
//   ?jelly=0         plain glossy pandas instead of see-through ones
//   ?post=0          no bloom, colour grading or FXAA      ?ssao=0  no contact shading
//   ?shadows=0       no shadows          ?shadowSize=1024  smaller shadow maps
//   ?reflect=0       no mirror image on the water
//   ?ratio=1         cap on the device pixel ratio (default 1.5)
//   ?seed=123        replay the same run
//   ?stats=1         show frame timings and what was drawn
const params = new URLSearchParams(location.search);
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches||params.get('reduceMotion')==='1';
const useWebGPU = params.get('backend') === 'webgpu';
const backend = await (useWebGPU ? import('@egret/engine/webgpu/world3d') : import('@egret/engine/webgl2/world3d'));
const { createWorld3DHost, createWorld3DView, startWorld3DLoop } = backend;

const canvas = document.querySelector('#stage');

/** State for the browser console and for automated checks; the game never reads it. */
const status = { error: '', frames: 0, mode: 'title', game: undefined };
globalThis.__jellyPandas = status;

// The repository's startup contract means an actual playable or recoverable
// screen, not merely a canvas that has been allocated.
let bootReady=false;
const garden = globalThis.egretGame?.garden;
globalThis.egretGame=Object.freeze({
  get ready(){
    if(bootReady)return true;
    const nodes=status.ui?.semantics.snapshot.nodes??[];
    const usable=id=>nodes.some(n=>n.id===id&&!n.hidden&&!n.inert&&!n.disabled);
    if(status.error)bootReady=usable('menu-failure-reload')||!document.querySelector('#error').hidden;
    else bootReady=status.frames>1&&(usable('menu-title-play')||['play','paused','over'].includes(status.mode));
    return bootReady;
  }
});

let nativeFailure;
function fail(cause) {
  globalThis.egretLaunch?.fail();
  // If preparing the recovery UI itself failed, do not enqueue the same page again.
  const recover=status.mode==='error'?undefined:nativeFailure;
  status.error=String(cause?.stack??cause);
  status.mode='error';
  if(recover){try{recover(cause);return;}catch(secondary){status.error+='\n'+String(secondary?.stack??secondary);}}
  const box=document.querySelector('#error');
  box.textContent=document.documentElement.lang.startsWith('zh')?'加载失败。请重新加载页面重试。':'Loading failed. Reload the page to retry.';
  box.hidden=false;
}

async function main() {
  // ---- engine, renderer and scene ------------------------------------------------------
  const engine = await createEngine({ host: createWorld3DHost(canvas) });
  const scope = engine.createScope();
  const renderer = useWebGPU
    ? await backend.createWebGPURenderer3D({
        canvas,
        antialias: true,
        toneMapping: 'aces',
        onDeviceLost: (message) => fail(message || 'device lost'),
      })
    : backend.createWebGL2Renderer3D({ canvas, antialias: true, toneMapping: 'aces' });
  scope.use(renderer);
  Object.assign(renderer.postProcess, {
    bloom: true,
    bloomThreshold: 1.3,
    bloomIntensity: 0.35,
    fxaa: true,
    saturation: 1.12,
    contrast: 1.04,
    vignette: 0.16,
    ssaoRadius: 0.7,
    ssaoIntensity: 0.9,
  });

  // Frame timings; ?stats=1 shows them on the page.
  const stats = createStats(renderer, params.get('stats') === '1');
  status.stats = stats;

  const scene = new Scene3D();
  const camera = createPerspectiveCamera3D({ fov: 55, near: 0.3, far: 400 });
  scene.addChild(camera);

  const storage=()=>{try{return globalThis.localStorage;}catch{return undefined;}};
  const settings = loadSettings(storage());
  const journal = createJournal(storage());
  let view;
  /**
   * Picture quality. High: see-through pandas, contact shading, water mirror.
   * Medium: drops the contact shading and the mirror. Low: also drops
   * post-processing and shadows and draws plain glossy pandas. The address
   * options can switch single features off on top of that.
   */
  function applyQuality() {
    const high = settings.quality === 'high',
      low = settings.quality === 'low',
      off = (name) => params.get(name) === '0';
    renderer.postProcess.enabled = !low && !off('post');
    renderer.postProcess.ssao = high && !off('ssao');
    renderer.shadowsEnabled = !low && !off('shadows');
    view.setReflect(high && !off('reflect'));
    view.jelly = !low && !off('jelly');
  }


  const audio = createAudio();
  const input = createInput(canvas);
  audio.setMuted(settings.muted);

  // The camera orbits a point that eases toward the watched panda.
  const target = [0, 1, 0];
  const follow = createFollowCamera3D(camera, target, {
    distance: 12,
    minDistance: 3.5,
    maxDistance: 22,
    height: 1.3,
    pitch: 0.5,
    minPitch: 0.08,
    maxPitch: 1.35,
  });
  const moveScratch = [0, 0, 0];
  const simInput = { moveX: 0, moveZ: 0, jump: false, slam: false, roll: false };

  // ---- game flow: title -> play <-> paused -> over ----------------------------------------
  let hitStop = 0, runMode = 'classic', result;
  let mode = 'title',
    game,
    human,
    cardsShown = false,
    endAt = 0,
    now = 0;
  let prepareOpeningEffects = useWebGPU;
  let prepareOpeningReflection = true;
  let hud,titleLayout={portrait:false,previewRect:null},titleSnap=true,priorTouchMode=input.touchMode,priorPadMode=input.gamepadMode;
  // An opt-in bounded capture keeps normal gameplay free of timing observers.
  // These timestamps measure CPU/RAF and host admission, not presentation.
  const diagnostics=params.get('diag')==='1'?{world:[],view:[],ui:[],game:[]}:null;
  const capture=key=>sample=>{
    const rows=diagnostics[key];
    if(rows.length>=2048)rows.shift();
    rows.push(sample);
  };
  const captureGame=diagnostics?capture('game'):null;
  const phaseTime=()=>captureGame?performance.now():0;
  globalThis.egretLaunch?.stage('assets');
  const overlay=await createWorld3DOverlay(canvas,{
    width:960,height:540,portrait:{width:390,height:760},fit:'expand',
    uiScale:{min:1,max:1.25},renderMode:'on-demand',hover:true,
    // Let WebGL2 sample the native sRGB glyph and sticker pages in hardware.
    // This does not change either canvas scale or any World3D quality settings.
    webgl2Sampling:'hardware',
    pixelRatio:Math.min(devicePixelRatio||1,Number(params.get('ratio'))||2),
    update:()=>hud?.tick(),onError:fail,
    ...(diagnostics?{onFrameTiming:capture('ui'),measureSharedFrames:true}:{})
  });
  if(diagnostics) {
    const host=()=>overlay.game.host.getSharedFrameTiming?.();
    let baseline=host();
    status.diagnostics={
      reset(){for(const rows of Object.values(diagnostics))rows.length=0;baseline=host();},
      snapshot(){return {world:diagnostics.world.slice(),view:diagnostics.view.slice(),ui:diagnostics.ui.slice(),game:diagnostics.game.slice(),
        host:{before:baseline,after:host()}};}
    };
  }
  // The engine owns this canvas and its responsive holder for the entire game.
  overlay.canvas.parentElement.style.zIndex='2';
  scope.use({dispose:()=>{void overlay.dispose();}});
  const preparingHud = createHud(overlay,{canvas,input,camera,follow,lang:params.get('lang')??undefined,onError:fail,
    onTitleLayout(layout){titleLayout=layout??titleLayout;if(mode==='title')titleSnap=true;},
    onFailureReady(handler){nativeFailure=(cause)=>{mode="error";input.enabled=false;input.setTouchEnabled(false);input.release();handler(cause);};}
  });
  // Let the overlay fetch its atlases while building the shared mesh and
  // materials. The visible controls still commit before the loop starts.
  const gardenPixels = await garden;
  globalThis.egretLaunch?.stage('scene');
  view = createView(scene, { gardenPixels, shadowSize: Number(params.get('shadowSize')) || 2048 });
  const island = prepareIsland();
  const updateIslandWindow = createIslandWindow(view.attachIsland(island.geometry));
  hud = await preparingHud;
  status.ui=hud;status.input=input;status.follow=follow;status.camera=camera;
  let debugLabel,debugText='';
  if(params.get('stats')==='1') {
    debugLabel=await overlay.game.createAtlasLabel({text:'',fontSize:12,color:0xffffff,strokeColor:0x2a1838,strokeWidth:1});
    overlay.game.stage.addChild(debugLabel.display);
  }
  if(hud.failed){globalThis.egretLaunch?.fail();status.error=String(hud.failureCause?.stack??hud.failureCause??'UI initialization failed');status.mode='error';input.enabled=false;input.setTouchEnabled(false);input.release();return;}
  function syncTouchControls() {
    const playing=mode==='play'&&!cardsShown&&game?.state==='play';
    input.commandMode=cardsShown?'cards':playing?'play':'menu';
    input.enabled=!!playing;
    input.setTouchEnabled(!!playing&&input.touchMode);
    hud.setTouchControls(!!playing&&input.touchMode,input.touchMode);
  }
  input.onJumpCancel = () => {
    if(human){human.early=human.pressedAtContact=false;human.lateUntil=0;human.jumpHeld=false;human.jumpBuffer=human.charge=0;}
  };

  const setMode = (next) => {
    mode = next;
    status.mode = next;
    syncTouchControls();
  };
  const capturePointer = () => {
    if (!input.touchMode) canvas.requestPointerLock?.()?.catch?.(() => {});
  };

  function newGame(party, seed, previewMode = false) {
    game = createGame({ party, seed, island, teachBounce:!previewMode && !bestScore(storage(),party.length), mode:previewMode?'classic':runMode });
    human = game.pandas.find((panda) => panda.human) ?? game.pandas[0];
    applyQuality();
    hitStop=0;
    view.setPreview(previewMode);
    view.attach(game);
    target[0] = human.x;
    target[1] = human.y;
    target[2] = human.z;
    status.game = game;
  }
  /** A still scene behind the title: the chosen panda and its friends on the island. */
  let pressedPreview=false, previewRelease=0;
  function preview() {
    pressedPreview=false;
    previewRelease=0;
    newGame(
      Array.from({ length: settings.party }, (_, index) => ({ skin: (settings.skin + index) % 8, human: index === 0 })),
      1,
      true,
    );
    titleSnap = true;
    follow.distance = titleLayout.portrait ? 8 : 7.5;
    follow.pitch = 0.32;
  }
  function showTitle() {
    cardsShown = false;
    setMode('title');
    input.release();
    preview();
    hud.showTitle(settings, {
      onPlay: () => start('classic'),
      onRush: () => start('lantern'),
      journal: () => journal.summary(hud.lang),
      best: () => bestScore(storage(),settings.party),
      onSqueeze(held) {
        if(mode!=='title'||reducedMotion)return;
        pressedPreview=held;
        if(held){
          audio.unlock();
          audio.play('charge',{stage:1});
          previewRelease=now+.145;
          human.charge=.75;
        }
      },
      onChange() {
        saveSettings(storage(),settings);
        audio.setMuted(settings.muted);
        audio.unlock();
        audio.play('click');
        preview();
      },
    });
  }
  function start(nextMode=runMode) {
    runMode=nextMode;
    result=undefined;
    prepareOpeningEffects = false;
    audio.unlock();
    audio.play('start');
    // Friends get skins other than the player's, in a random order.
    const others = [0, 1, 2, 3, 4, 5, 6, 7].filter((index) => index !== settings.skin).sort(() => Math.random() - 0.5);
    const party = Array.from({ length: settings.party }, (_, index) => ({
      skin: index === 0 ? settings.skin : others[index - 1],
      human: index === 0,
    }));
    newGame(party, Number(params.get('seed')) || Date.now() & 0xffffff);
    cardsShown = false;
    setMode('play');
    endAt = 0;
    follow.yaw = 0;
    // Bring the elastic silhouette forward, while retaining the manual orbit and zoom.
    follow.distance = game.lantern ? 8.25 : 9.25;
    follow.pitch = game.lantern ? .35 : .418;
    hud.startPlay();
    hud.update(game,now,input.captured||input.touchMode);
    canvas.focus();
    capturePointer();
  }

  // Level-up cards: the run waits while the player chooses.
  function openCards() {
    cardsShown = true;
    syncTouchControls();
    input.release();
    hud.update(game,now,input.captured||input.touchMode);
    hud.showCards(human, { onPick: pickCard, onReroll: rerollCards });
  }
  function closeCards() {
    cardsShown = false;
    syncTouchControls();
    hud.hideCards();
    canvas.focus({preventScroll:true});
  }
  function pickCard(index) {
    if (!game.choose(human.index, index)) return;
    audio.play('pick');
    if (game.waitingForChoice()) openCards();
    else closeCards();
  }
  function rerollCards() {
    if (!game.reroll(human.index)) return;
    audio.play('reroll');
    openCards();
  }

  function setPaused(on) {
    if (mode !== 'play' && mode !== 'paused') return;
    setMode(on ? 'paused' : 'play');
    if (on) input.release();
    hud.showMenu(on, {
      onResume: () => setPaused(false),
      onRestart: () => {
        hud.showMenu(false);
        start();
      },
      onQuit: () => {
        hud.showMenu(false);
        showTitle();
      },
    });
    if(!on){
      canvas.focus({preventScroll:true});
      // A direct Resume gesture can restore mouse look immediately. Browsers
      // that deny this still allow a fresh click in the world.
      if(navigator.userActivation?.isActive)capturePointer();
    }
  }

  // Switching tabs may interrupt a jump, or leave an unattended phone running.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && mode === 'play' && !cardsShown && game.state === 'play') setPaused(true);
  });
  input.onCommand = (command) => {
    audio.unlock();
    if(hud.handleCommand(command))return true;
    if (command === 'menu') {
      if (!cardsShown) setPaused(mode === 'play');
      return true;
    }
    if (mode !== 'play' || !cardsShown) return;
    if (command === 'reroll') rerollCards();
    else pickCard(Number(command.slice(4)) - 1);
    return true;
  };
  // The browser releases the pointer on Esc before the key reaches the page, so losing capture mid-run opens the menu.
  document.addEventListener('pointerlockchange', () => {
    if (
      !input.touchMode &&
      !input.captured &&
      mode === 'play' &&
      !cardsShown &&
      game?.state === 'play' &&
      game.t > 0.5 &&
      document.hasFocus()
    )
      setPaused(true);
  });
  canvas.addEventListener('pointerdown', () => audio.unlock());

  // ---- one frame ---------------------------------------------------------------------------
  function frame(deltaSeconds) {
    const started=phaseTime();
    stats.begin();
    const real = Math.min(deltaSeconds, 1 / 20);
    now += real;
    status.frames++;
    if (status.frames === 2 && !status.error) globalThis.egretLaunch?.ready();
    // Hit-stop: after a heavy blow the world almost holds still for a few frames.
    if (view.freeze > 0) {
      hitStop = Math.max(hitStop, view.freeze);
      view.freeze = 0;
    }
    const dt = hitStop > 0 && mode === 'play' ? real * 0.08 : real;
    hitStop = Math.max(0, hitStop - real);

    // 1. Input: the mouse or right stick turns the camera in every mode.
    const pad = input.poll();
    if(priorTouchMode!==input.touchMode){priorTouchMode=input.touchMode,priorPadMode=input.gamepadMode;syncTouchControls();}
    follow.yaw -= pad.lookX * 0.0032;
    follow.pitch += pad.lookY * 0.0026;
    follow.distance += pad.zoom * 1.2;

    // 2. Rules.
    if (mode === 'title') {
      follow.yaw=reducedMotion?0:.16+.16*Math.sin(now*.53);
      if(settings.party===1)human.facing=follow.yaw+(titleLayout.portrait?0:.32);
      if(!pressedPreview&&previewRelease&&now>=previewRelease){
        previewRelease=human.charge=0;
        view.pandas[0]?.launch(1);
        audio.play('jump',{power:1});
      }
    }
    else if (mode === 'play') {
      if (game.state === 'play' && game.waitingForChoice()) {
        if (!cardsShown) openCards();
      } else if (game.state === 'play') {
        // Movement keys are relative to where the camera looks.
        const wish = follow.moveDirection(pad.forward, pad.right, moveScratch);
        simInput.moveX = wish[0];
        simInput.moveZ = wish[2];
        simInput.jump = pad.jump;
        simInput.slam = pad.slam;
        simInput.roll = pad.roll;
        game.update(dt, simInput);
      }
      // A moment after the run ends, show the result.
      if (game.state !== 'play' && !endAt) {
        syncTouchControls();
        endAt = now + 1.6;
        result = game.lantern ? submitScore(storage(), game.pandas.length, game.lantern.score) : {};
        result.journal = journal.settle(game, hud.lang);
        audio.play(game.state === 'won' ? 'won' : 'lost');
      }
      if (endAt && now >= endAt) {
        setMode('over');
        input.release();
        cardsShown = false;
        hud.showEnd(game, { result, onRestart: () => start(), onQuit: showTitle });
      }
    }

    stats.lap('rules');
    const rulesEnd=phaseTime();

    // 3. Effects, text and sound for what just happened.
    const events = game.events;
    if (events.length) {
      view.consume(events);
      if (mode !== 'title') {
        hud.consume(events, game, now);
        for (const event of events) {
          audio.play(event.type, event);
          if (event.type === 'rebound' && event.panda === human.index && input.touchMode &&
              !reducedMotion && !settings.muted && navigator.userActivation?.hasBeenActive) {
            navigator.vibrate?.(event.combo === 3 ? [15, 32, 11] : 9);
          }
        }
      }
      events.length = 0;
    }

    const effectsEnd=phaseTime();
    // 4. Camera: follow the player, or a standing friend while the player is down.
    //    Leave room for the title panel when it overlays the full-screen canvas.
    const watched = human.down ? (game.pandas.find((panda) => !panda.down) ?? human) : human;
    // Preview rect is in the overlay's current stage units; shift the camera's target,
    // rather than moving or resizing the 3D canvas around a portrait DOM panel.
    let aside=0,vertical=0;
    const snapTitle=mode==='title'&&(titleSnap||reducedMotion);
    if(mode==='title'){
      const s=overlay.game.screen,p=titleLayout.previewRect;
      // A small portrait preview needs a wider lens framing of the same 3D scene.
      if(titleLayout.portrait&&p&&p.height>0){
        follow.distance=Math.max(8,Math.min(22,3.35*s.height/p.height));
        follow.pitch=Math.min(.6,.32+.075*Math.max(0,s.height/p.height-2));
      } else {
        // Fit outstretched paws inside narrow preview panels as well.
        follow.distance=settings.party===1?Math.max(3.66,Math.min(7.5,2.19*s.height/Math.max(1,p?.width??s.width))):7.5;
        follow.pitch=settings.party===1?.172:.32;
      }
      const span=2*follow.distance*Math.tan(55*Math.PI/360);
      if(p){aside=Math.max(-12,Math.min(12,(.5-(p.x+p.width*.5)/s.width)*span*s.width/s.height));
        vertical=Math.max(-12,Math.min(4,((p.y+p.height*(titleLayout.portrait?.5:.575))/s.height-.5)*span-(titleLayout.portrait?0:.9)));}
      else aside=titleLayout.portrait?0:2.3;
    }
    const ease = snapTitle?1:Math.min(1, real * 12),
      // Look a little ahead of a moving panda so more of what is coming is in view.
      lead = mode === 'play' && !watched.down ? Math.min(1.35, watched.speedNow * .128) : 0;
    target[0] += (watched.x + watched.headingX * lead + Math.cos(follow.yaw) * aside - target[0]) * ease;
    target[2] += (watched.z + watched.headingZ * lead - Math.sin(follow.yaw) * aside - target[2]) * ease;
    // Follow the foot of the jump more closely than its apex. A small amount of
    // parallax makes a rebound read even when the background is all blue sky.
    const lift=mode==='title'?0:Math.max(0,watched.y-groundHeight(watched.x,watched.z));
    const drop=Math.min(.32*lift,1.3,Math.max(0,follow.distance-3)*.29);
    target[1] += (watched.y-drop+vertical-target[1])*(snapTitle?1:Math.min(1,real*(lift>1?7:5)));
    follow.update(snapTitle?0:real);
    titleSnap=false;
    // The view widens with speed: rolling, diving and big jumps feel faster.
    const rush =
      mode === 'play' && !watched.down
        ? (watched.rolling ? 7 : 0) + (watched.slamming ? 10 : 0) + Math.min(6, Math.max(0, watched.speedNow - 8) * 0.8)
        : 0;
    camera.fov += (55 + rush - camera.fov) * Math.min(1, real * 7);
    camera.updateProjectionMatrix();
    if (view.shake > 0&&!reducedMotion) {
      const p = camera.position,
        k = view.shake * view.shake * 0.35;
      camera.setPosition(p[0] + (Math.random() - 0.5) * k, p[1] + (Math.random() - 0.5) * k, p[2] + (Math.random() - 0.5) * k);
    }
    camera.updateWorldMatrix();
    camera.updateViewMatrices();

    const cameraEnd=phaseTime();
    // 5. Cull against the current camera, including manual pans and zoom. A paused game holds its pose.
    const poster = mode==='title'&&titleLayout.illustrated&&!prepareOpeningEffects&&!(prepareOpeningReflection&&view.reflect);
    scene.visible=!poster;
    if (!poster) {
      updateIslandWindow(camera);
      view.update(mode === 'paused'||(mode==='title'&&reducedMotion&&!previewRelease) ? 0 : dt, game);
    }
    const modelsEnd=phaseTime();

    // 6. Page and music. The tune is calm on the title and picks up for surges and bosses.
    if (mode==='play'&&!cardsShown) hud.update(game,now,input.captured||input.touchMode);
    const hudEnd=phaseTime();
    const playing=mode==='play'&&!cardsShown&&game.state==='play';
    const urgent=game.t<game.surgeUntil||game.t<game.lantern?.until||human.hp<human.maxHp*.25;
    audio.music(!playing?0:game.boss?3:urgent?2:1,playing?human.charge:0, playing && human.rainbow > 0);
    stats.lap('view');
    const musicEnd=phaseTime();

    // 7. Drawing starts here: the water's mirror image now, the main view as soon as this function returns.
    stats.end(game.aliveCount ?? 0);
    if(debugLabel&&debugText!==stats.readout){
      debugText=stats.readout;debugLabel.text=debugText.replaceAll('\n',' · ');
      void debugLabel.ready.then(()=>{const safe=overlay.game.screen.safe,b=debugLabel.bounds;
        debugLabel.display.x=safe.x+8;debugLabel.display.y=safe.y+safe.height-22;
        debugLabel.display.scaleX=debugLabel.display.scaleY=Math.min(1,(safe.width-16)/Math.max(1,b.width));});
    }
    if (prepareOpeningEffects && mode === 'title') {
      prepareOpeningEffects = false;
      // World3D draws the main view synchronously after onUpdate.
      queueMicrotask(view.prepareOpeningEffects());
    }
    const warmReflection = prepareOpeningReflection && mode === 'title' && view.reflect;
    if (warmReflection) prepareOpeningReflection = false;
    const reflectionStart=phaseTime();
    if(!poster)view.renderReflection(renderer, camera, warmReflection);
    if(captureGame){
      const end=performance.now();
      captureGame({id:status.frames,callbackStartMs:started,callbackEndMs:end,
        rulesMs:rulesEnd-started,effectsMs:effectsEnd-rulesEnd,modelsMs:modelsEnd-cameraEnd,
        cameraMs:cameraEnd-effectsEnd,hudMs:hudEnd-modelsEnd,musicMs:musicEnd-hudEnd,reflectionMs:end-reflectionStart});
    }
  }

  // The Engine clock calls `frame`, then the view draws the scene.
  createWorld3DView(engine, scope, {
    renderer,
    scene,
    camera,
    maxPixelRatio: Number(params.get('ratio')) || 1.5,
    onUpdate: frame,
    onError: fail,
    ...(diagnostics?{onFrameTiming:capture('view')}:{})
  });

  // For the console and automated checks: draw one extra frame and return what each pass cost (WebGL2 only).
  stats.measure = () =>
    renderer.measureFrame?.(() => {
      view.renderReflection(renderer, camera);
      renderer.render(scene, camera);
    });
  globalThis.egretLaunch?.stage('ui');
  showTitle();
  // Commit the native controls before the first expensive 3D shader warmup.
  // A failed text provider must also be able to show its recovery notice.
  await hud.menus.ready.catch(() => globalThis.egretLaunch?.fail());
  startWorld3DLoop(engine, fail, diagnostics?{onFrameTiming:capture('world')}:undefined);
}

main().catch(fail);
