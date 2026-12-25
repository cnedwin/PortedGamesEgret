// Imperial Arena: choose a regiment, fit two skills and four talents, and fight the other four one at a time in
// four places, then two at once before the palace. Third-person cold-steel duels on the engine's World3D.
//
// Address options, for looking at one thing at a time:
//   ?backend=webgl2 | webgpu   the renderer (WebGL2 by default; WebGPU on request where the browser has it)
//   ?quality=low | medium | high
//   ?duel=yulin,tiger[,archer]&place=bamboo   straight into a free duel, the first named is you
//   ?auto            a brain plays for you (for checks)   ?seed=7  fixed dice   ?debug  the readout
//   ?fixed           each frame drawn is one tick of the world (slow-motion captures on slow machines)
import { Scene3D, createPointLight3D, createPerspectiveCamera3D, projectToViewport3D } from '@egret/engine/world3d';
import { createWorld3DApp, createDynamicResolution3D, WORLD3D_QUALITY_PRESETS, play3dAttached as attach } from '@egret/engine/webgpu/world3d';
import { createUiSemantics } from '@egret/engine/ui/semantics';
import { createBrowserSemantics } from '@egret/engine/web/semantics';
import { createUiTester } from '@egret/engine/ui/testing';
import { useFixedWorldResolution } from './view/canvas-policy.mjs';
import { browserSaveStorage } from '@egret/engine/web/kit';
import { createExertion, eventSound, accentVoice, groundVoice, visualContact, contactFeedback, impactWeight, regimentAccent } from './view/battle-feedback.mjs';
import { paired } from './sim/precision.mjs';
import { createReplay, drillCommand, describeExchange } from './sim/sparring.mjs';
import { PLACE_LOOK } from './view/stage.mjs';
import { createDuelTrace } from './view/duel-trace.mjs';
import { selectTarget } from './sim/targeting.mjs';
import { issueSupplies } from './sim/expedition.mjs';
import { recordLastBlow } from './sim/last-blow.mjs';
import { ARROWS } from './precision-input.mjs';
import { practiceStage } from './sim/school.mjs';
import { aimAt, createFight, step, TICK } from './sim/fight.mjs';
import { incomingAttack } from './sim/combat-tells.mjs';
import { createBrain, createBrains } from './sim/brain.mjs';
import { ORDER, REGIMENTS, loadout, playerLoadout } from './sim/regiments.mjs';
import { grade, stageScore } from './sim/road.mjs';
import { createRing, applyRing, pickRing, settleRing } from './sim/ring.mjs';
import { missionObjective } from './sim/expedition.mjs';
import { floorAt } from './sim/terrain.mjs';
import { recordDuelRound } from './sim/duel-series.mjs';
import { createInput } from './input.mjs';
import { createHud, createTouchControls } from './hud.mjs';
import { createScreens, placeName } from './screens.mjs';
import { createSound } from './audio.mjs';
import { startTour, guardTour, commitTour, checkpoint, resumeList, slotOf, archive, award, rememberKit,
  readKit, totalMerit, progress, badge, wear, tallyForBout, observe, signature } from './career.mjs';
import { MARKS, campaignSave, recordRun, recordRing, ringRecord, settingsOf } from './saves.mjs';
import { setLanguage, getLanguage, t, say } from './i18n.mjs';
import { loadMotion, skillTrailSegment, swingTrailActive } from './view/motion.mjs';
import { combineMotionLibraries, createOptionalMotionLoader } from './view/stylized-cues.mjs';
import { createFigure } from './view/figure.mjs';
import { cloneFigureScene } from './view/figure-body.mjs';
import { prepareTroopMaterials } from './view/troop-materials.mjs';
import { createHorse } from './view/horse.mjs';
import { createEffects } from './view/effects.mjs';
import { skillSweepStyle } from './view/effect-profiles.mjs';
import { ARMS } from './view/weapons.mjs';
import { createCameraRig } from './view/camera.mjs';
import { createLineupPortrait } from './view/lineup-portrait.mjs';
import { previewFrame } from './view/menu-framing.mjs';
import { createPreviewIdleClock } from './view/preview-idle.mjs';
import { createMountedPresentation } from './view/mounted-presentation.mjs';
import { createMountedContactPresentation, mountedContactBody } from './view/mounted-contact.mjs';
import { createContactAccent } from './view/contact-accent.mjs';
import { advancePlayFrame } from './view/virtual-clock.mjs';
import { applyLook, buildPlace, describePlace } from './view/stage.mjs';
import { assetDownloads, startupSpan, startupTrace, titleAssetUrls } from './view/asset-downloads.mjs';
import { createMobileTextures } from './view/mobile-textures.mjs';
import { decodeModel } from './view/model-assets.mjs';
import { createFigureDecodeQueue } from './view/figure-decode-queue.mjs';
import { prepareTitlePrograms } from './view/title-programs.mjs';
import { createFrameProfile } from './view/frame-profile.mjs';

const params = new URLSearchParams(location.search);
const canvas = document.querySelector('#stage');
const frame = document.querySelector('#frame');
const status = { frames: 0, mode: 'boot', error: null };
window.egretGame = { status, ready: false };
let firstScreenReady = false;
async function revealFirstScreen() {
  await globalThis.egretLaunch?.ready();
  firstScreenReady = true;
}
let showFatal;

function fail(cause) {
  globalThis.egretLaunch?.fail();
  if (status.error !== null) return;
  status.error = String(cause?.message ?? cause);
  console.error(cause);
  if (showFatal) { try { showFatal(status.error); return; } catch (error) { console.warn(error); } }
  document.querySelector('#boot')?.classList.add('done');
  const box = document.querySelector('#error');
  if (box) {
    box.hidden = false;
    box.textContent = /webgl|context/i.test(status.error) ? t('noGl') : t('error') + '\n' + status.error;
  }
}

// ---- the save: settings and the best mark of each regiment ------------------------------------------------------
// A save that could not be read starts again (the old text kept aside); one that cannot be written is said on the title.
const saveProblems = new Set();
const save = campaignSave(browserSaveStorage(), (problem) => saveProblems.add(problem.kind));
const settings = settingsOf(save.data);
setLanguage(params.get('lang') ?? settings.language ?? (navigator.language?.startsWith('zh') ? 'zh' : 'en'));
/** The page's own words follow the language: its lang, its title and the name a screen reader gives the canvas. */
function showLanguage() {
  document.documentElement.lang = getLanguage() === 'zh' ? 'zh-CN' : 'en';
  document.title = getLanguage() === 'zh' ? `${t('title')} · Imperial Arena` : t('title');
  canvas.setAttribute('aria-label', t('canvasLabel'));
}
showLanguage();
const keep = key => save.update(d=>{
  if(key)d.settings[key]=settings[key];
  d.settings.language=getLanguage();
});

const fixedStep = params.has('fixed');
let holdAt = null;
const HEIGHT = { yulin: 1.8, tiger: 1.77, vanguard: 1.88, plume: 1.8, archer: 1.76 };

async function main() {
  globalThis.egretLaunch?.stage('assets');
  const coarse = matchMedia('(pointer: coarse)').matches;
  const backend = params.get('backend') === 'webgpu' && navigator.gpu ? 'webgpu' : 'webgl2';
  const requestedQuality = params.get('quality') ?? (settings.quality === 'auto' ? 'auto' : settings.quality);
  const warmTitle = quality => {
    if (!params.has('duel') && !params.has('practice')) assetDownloads.warm(titleAssetUrls(
      new URL('../assets/', import.meta.url), describePlace('county'), ORDER, REGIMENTS, quality));
  };
  // Network transfers can overlap renderer initialization. Auto quality only
  // warms shared dependencies until the engine has selected its actual tier.
  warmTitle(requestedQuality);
  let uploads;
  // A fixed-tick replay must also hold the raster grid still. Otherwise background
  // CPU load changes the resolution of identical poses on the same machine.
  const fixedResolution = fixedStep || useFixedWorldResolution(globalThis.navigator);
  const app = await startupSpan('renderer-init', backend, () => createWorld3DApp(canvas, {
    ...(fixedResolution ? { dynamicResolution: false } : {}),
    backend,
    quality: requestedQuality,
    onError: fail,
    onDeviceLost: () => { if (!uploads) fail('device lost'); }
  }));
  const renderer = app.renderer;
  let quality = app.quality;
  warmTitle(quality);
  const assetSet = () => quality === 'low' ? 'low' : quality === 'medium' ? 'mid' : 'high';
  const scene = new Scene3D();
  const camera = createPerspectiveCamera3D({ fov: 52, near: 0.08, far: 600 });
  scene.addChild(camera);
  const cam = createCameraRig(camera);
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const mountedPresentation = createMountedPresentation(TICK);
  const mountedContact = createMountedContactPresentation();
  const contactAccent = createContactAccent();
  let stage = null;
  const fx = createEffects(scene, { particles: quality === 'low' ? 0.5 : 1, blood: settings.blood,
    reducedMotion: () => reduceMotion.matches,
    groundAt: (x, z) => floorAt(stage?.place, x, z) });

  // The existing renderer keeps its quality and resource ownership. The native interface and
  // its attached World3D view share a single active Play frame clock.
  let frameTick = () => {};
  const semantics = createUiSemantics();
  const resolution = fixedResolution ? null : createDynamicResolution3D();
  const phoneRatio = !resolution && requestedQuality === 'auto' && /iPhone/.test(navigator.userAgent) ? 1.4 : 1;
  let lastQuality = app.quality;
  const frameProfile = params.has('frame-profile') ? createFrameProfile() : null;
  // Opt-in art audit for acceptance. Never records positions, contact events or
  // body poses; the ordinary frame path does not allocate or count samples.
  const clipAudit=params.has('clip-audit')?new Map():null;
  function noteClipSample(name,phase){
    let entry=clipAudit.get(name);
    if(!entry){entry={count:0,minPhase:1,maxPhase:0};clipAudit.set(name,entry);}
    entry.count++;entry.minPhase=Math.min(entry.minPhase,phase);entry.maxPhase=Math.max(entry.maxPhase,phase);
  }
  let session;
  const play3dAttached = globalThis.egretLaunch?.withUiFallback?.(attach) ?? attach;
  try { session = await play3dAttached({
    parent: document.querySelector('#ui'),
    width: 1280, height: 720, portrait: { width: 540, height: 960 },
    fit: 'expand', uiScale: { min: 1, max: 1.25 },
    renderMode: 'on-demand', audio: false, pixelRatio: Math.min(2, Math.max(1.5, globalThis.devicePixelRatio || 1)), semantics, onError: fail,
    ...(frameProfile ? {onFrameTiming: sample=>frameProfile.record('play',sample)} : {}),
    world: () => ({
      renderer, scene, camera, autoResize: false, updateParticles: false, onError: fail,
      ...(frameProfile ? {onFrameTiming: sample=>frameProfile.record('world',sample)} : {}),
      onUpdate(dt) {
        if (lastQuality !== app.quality) { lastQuality = app.quality; resolution?.reset(); }
        resolution?.update(dt);
        const limit = WORLD3D_QUALITY_PRESETS[app.quality].pixelRatio;
        renderer.resizeToDisplaySize(Math.min(globalThis.devicePixelRatio || 1, Math.max(phoneRatio, limit)) * (resolution?.scale ?? 1));
        const drawn = renderer.renderSize ?? renderer.canvas;
        if (drawn.height > 0) camera.aspect = drawn.width / drawn.height;
        frameTick(dt);
      }
    })
  }); } catch (cause) { await app.dispose(); throw cause; }
  const ui = session.game;
  const projection = createBrowserSemantics({ semantics, canvas: ui.canvas, width: ui.browser.frame.width,
    height: ui.browser.frame.height, label: t('canvasLabel') });
  const syncProjection = ui.browser.onScreenChange(() => projection.sync(ui.browser.frame));
  ui.scope.use({ dispose() { syncProjection(); projection.dispose(); app.dispose(); } });
  const tester = createUiTester({ semantics, update: () => ui.invalidate() });
  const hud = createHud(ui, { touch: coarse, semantics });
  const screens = createScreens(ui, {
    coarse, onError: fail, onTitleReady:revealFirstScreen,
    onLanguage: () => {
      setLanguage(getLanguage() === 'zh' ? 'en' : 'zh');
      showLanguage();
      ui.canvas.setAttribute('aria-label', t('canvasLabel'));
      keep();
      return redraw?.();
    }
  });
  let redraw = null;
  const input = createInput(ui, {
    isActive: () => mode === 'fight' && !paused && !over,
    settings,
    onPause: (why) => {
      if (mode === 'fight' && !over) pause();
      void why;
    },
    onLock: () => {
      locked = !locked;
      manualView = 0;
      input.state.manualTurn = false;
      game.hero.focusId = null;
      hud.toast(t(locked ? 'followOn' : 'followOff'));
    },
    onCycle: () => {
      const target = selectTarget(game,locked ? game.hero.focusId : null,true);
      if (!target) return;
      locked = true;
      manualView = 0;
      input.state.manualTurn = false;
      game.hero.focusId = target.id;
      hud.toast(t('switchTarget', {name:say(target.r.name)}));
    }
  });
  const touch = createTouchControls(ui, input, {
    semantics,
    onPause: () => {
      if (lesson && mode === 'review') return returnToResult();
      if (mode === 'fight' && !over) pause();
    }
  });
  ui.scope.use({ dispose() { touch.dispose?.(); hud.dispose?.(); input.dispose?.(); } });
  let sound = null;
  const startSound = async () => {
    if (sound) return;
    removeEventListener('pointerdown', startSound);
    removeEventListener('keydown', startSound);
    try {
      trace?.mark('audioStart',game?.time??0);
      sound = await createSound(app.scope, { on: settings.sound });
      trace?.mark('audioReady',game?.time??0);
      sound.setPaused(paused);
      sound.music(mode === 'fight' ? (game?.sparring?'court':'drums') : 'air');
    } catch (e) {
      console.warn(e);
    }
  };
  addEventListener('pointerdown', startSound);
  addEventListener('keydown', startSound);
  const play = (name, opts) => sound?.play(name, opts);

  // ---- characters ------------------------------------------------------------------------------------------
  const motions = {};
  const styleLoaders=['stylized','independent','reaction-art','seated'].map(directory=>createOptionalMotionLoader(
    regiment=>loadMotion(new URL(`../assets/motion/${directory}/${regiment}`,import.meta.url)),
    (regiment,error)=>console.warn('Optional animation unavailable:',directory,regiment,error)));
  async function loadStylizedMotion(regiment){
    const selected=REGIMENTS[regiment].horse?styleLoaders:styleLoaders.slice(0,3);
    return combineMotionLibraries(...await Promise.all(selected.map(load=>load(regiment))));
  }
  const bytes = {};
  const troopTemplates = new Map();
  // Keep network prefetch in parallel. Props, lineup, horse and combatants
  // share one decoder on touch devices at the two texture-heavy tiers.
  const mobile = coarse || useFixedWorldResolution(globalThis.navigator);
  if (mobile && quality === 'high' && app.backend === 'webgl2' && renderer.info.textureResidency) {
    uploads = createMobileTextures(renderer);
    const lost = () => { session.view.paused = true; };
    const restored = async () => {
      try {
        await uploads.restore();
        if (!renderer.isContextLost) session.view.paused = false;
      } catch (error) { fail(error); }
    };
    canvas.addEventListener('webglcontextlost', lost);
    canvas.addEventListener('webglcontextrestored', restored);
    ui.scope.use({ dispose() {
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', restored);
      uploads.dispose();
    } });
  }
  const mobileDecode = createFigureDecodeQueue({ serial: true });
  const sceneDecode = () => mobile && quality !== 'low' ? mobileDecode : undefined;
  function bodyBytes(regiment, which = assetSet()) {
    const key = regiment + which;
    if (!bytes[key]) {
      const request = assetDownloads.read(new URL(`../assets/characters/${regiment}-${which}.glb`, import.meta.url)).then((r) => {
        if (!r.ok) throw Error('Character HTTP ' + r.status);
        return r.bytes;
      });
      bytes[key] = request;
      // A failed speculative fetch must not poison a genuine retry.
      request.catch(() => { if (bytes[key] === request) delete bytes[key]; });
    }
    return bytes[key];
  }
  async function body(regiment, which = assetSet(), launchDecode) {
    const bytes = await bodyBytes(regiment, which);
    const decodeBody = () => startupSpan('gltf-decode', regiment + '-' + which, () =>
      decodeModel(bytes, createImageBitmap, uploads));
    return launchDecode ? launchDecode(decodeBody) : decodeBody();
  }
  function loadFigure(regiment, which, launchDecode, forMatch = false) {
    motions[regiment] ??= loadMotion(new URL(`../assets/motion/${regiment}`, import.meta.url));
    return Promise.all([body(regiment, which, launchDecode), motions[regiment],
      REGIMENTS[regiment].horse ? body('horse', which, launchDecode) : null,
      forMatch ? loadStylizedMotion(regiment) : null]);
  }
  async function prepareTroopPrograms(template) {
    if (!renderer.preparePrograms) return;
    const requests = [];
    template.scene.traverse((mesh) => {
      if (!mesh.skeleton) return;
      mesh.receiveShadow = true;
      for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        requests.push({ mesh, material, fog: true, environment: true, receiveShadows: renderer.shadowsEnabled });
        if (renderer.shadowsEnabled) requests.push({ mesh, material, pass: 'shadow' });
      }
    });
    // The detached template has the real uniform shader variant without drawing troops early.
    await renderer.preparePrograms(requests).catch(error => console.warn('Troop program preparation failed.', error));
  }
  async function loadTroopFigure(regiment, launchDecode) {
    motions[regiment] ??= loadMotion(new URL(`../assets/motion/${regiment}`, import.meta.url));
    if (!troopTemplates.has(regiment)) {
      // Keep one low-detail body and uniform per regiment for this page. Each soldier gets its own bones.
      const request = body(regiment, 'low', launchDecode).then(async (template) => {
        const disposeUniform = prepareTroopMaterials(template.scene, regiment);
        app.scope.use({
          dispose() {
            disposeUniform();
            template.dispose();
          }
        });
        await prepareTroopPrograms(template);
        return template;
      });
      troopTemplates.set(regiment,request);
      request.catch(()=>{if(troopTemplates.get(regiment)===request)troopTemplates.delete(regiment);});
    }
    const [template, motion, stylizedMotion] = await Promise.all([troopTemplates.get(regiment), motions[regiment], loadStylizedMotion(regiment)]);
    return [{ scene: cloneFigureScene(template.scene) }, motion, null, stylizedMotion];
  }
  function figureFor(man, figureAssets, world = scene) {
    const [b, motion, horseBody, stylizedMotion] = figureAssets;
    const fig = createFigure({ regiment: man.regiment, body: b, motion, world, stylizedMotion,
      light: quality==='low' && (!stage || stageName==='county') ? (stage?.look??PLACE_LOOK.county).sun.dir : null,
      onStylizedSample:clipAudit&&man.id==='hero'?noteClipSample:null,height: HEIGHT[man.regiment] * (man.rank === 'boss' ? 1.08 : 1) });
    if (man.rank === 'troop') fig.holder.name = 'troop-figure-' + man.regiment;
    if (!horseBody) return fig;
    // A rider and his horse: the horse moves first, then he sits where its saddle is.
    const horse = createHorse({ body: horseBody, world });
    return {
      ...fig,
      horse,
      get plant(){return fig.plant;},
      update(m, g, dt, options) {
        horse.update(m.horse, dt, { rearing: m.mounted && m.stunKind === 'rear' && m.stun > 0 });
        fig.update(m, g, dt, { ...options, seat: horse.seat() });
      },
      dispose() {
        fig.dispose();
        horse.dispose();
        horseBody.dispose();
      }
    };
  }

  // ---- places ----------------------------------------------------------------------------------------------
  let stageName = null, stageQuality = null;
  async function enter(name) {
    if (stageName === name && stageQuality === quality) {
      await stage.preparePlay();
      return stage;
    }
    const next = await buildPlace(scene, name, { renderer, quality, launchDecode: sceneDecode() });
    stage?.dispose();
    stage = next;
    stageName = name;
    stageQuality = quality;
    applyLook(renderer, stage.look, quality);
    fx.weather(stage.look.weather);
    return stage;
  }

  // ---- the lineup on the title and the choice ----------------------------------------------------------------
  let lineup = null;
  const bounce = createPointLight3D({ color:0xfff5ef, intensity:1.15, range:1.92 });
  function endPortrait() {
    bounce.removeFromParent();
    closeup.clear();
  }
  const closeup = createLineupPortrait({
    load: man => body(man.regiment, 'high', mobileDecode),
    build: (man, model) => createFigure({regiment: man.regiment, body:model,
      motion:lineup.previewMotions[ORDER.indexOf(man.regiment)], world:scene, height:HEIGHT[man.regiment]}),
    onError: error => console.warn('Portrait detail unavailable', error)
  });
  ui.scope.use({dispose:endPortrait});
  async function showLineup(onProgress) {
    if (lineup) return lineup;
    const g = createFight({ hero: { regiment: ORDER[0] }, foes: ORDER.slice(1).map((regiment) => ({ regiment })) });
    g.men.forEach((m, i) => {
      m.x = (i - 2) * 1.9;
      m.z = 0.5 - Math.abs(i - 2) * 0.35;
      m.face = 0;
      // The rider stands his horse a pace back from the line.
      if (m.horse) Object.assign(m.horse, { x: m.x, z: m.z - 0.6, face: 0 }), (m.z -= 0.6);
    });
    let count = 0;
    const isFirst = stage === null;
    const world = isFirst ? new Scene3D() : scene;
    const parallel = isFirst && renderer.context?.getExtension('KHR_parallel_shader_compile');
    const advance = parallel ? new Scene3D() : null;
    let firstFigure, actorPrograms;
    const arrived = () => onProgress?.(++count / (g.men.length + 1) * (isFirst ? 0.9 : 1));
    const [next, bodies] = await Promise.all([
      (isFirst ? startupSpan('stage-build', 'county', () => buildPlace(world, 'county', { renderer, quality, launchDecode: sceneDecode(), previewUploads: uploads }))
        : enter('county')).then(value => { arrived(); return value; }),
      Promise.all(g.men.map(async (m, i) => {
        const body = await loadFigure(m.regiment, quality === 'high' ? 'mid' : 'low', sceneDecode());
        arrived();
        if (advance && i === 0) {
          // This is the actual lead actor. Keep it detached until the county
          // has built, preserving scene order and the initial animation tick.
          firstFigure = figureFor(m, body, advance);
          actorPrograms = startupSpan('program-prepare', 'actor', () =>
            prepareTitlePrograms(renderer, advance, { fog: true, environment: true })
          ).catch(error => console.warn('Actor shader warmup deferred to full scene.', error));
        }
        return body;
      }))
    ]);
    if (advance) for (const child of [...advance.children]) world.addChild(child);
    const figs = g.men.map((man, i) => i === 0 && firstFigure ? firstFigure : figureFor(man, bodies[i], world));
    if (isFirst) {
      // Prepare the real first-frame meshes, with the same quality and poses,
      // before they enter the live render list. No dummy draw or lower LOD.
      applyLook(renderer, next.look, quality);
      g.men.forEach((man, i) => figs[i].update(man, g, TICK, { preview: true }));
      if (parallel) {
        // The renderer coalesces identical in-flight program keys. Start
        // remaining variants now, then wait for both batches before reveal.
        const worldPrograms = startupSpan('program-prepare', 'title', () => prepareTitlePrograms(renderer, world, {
          fog: Boolean(world.fog), environment: Boolean(world.environment)
        })).catch(error => console.warn('Title program preparation failed; drawing will retry on demand.', error));
        await Promise.all([worldPrograms, actorPrograms]);
      }
      for (const child of [...world.children]) scene.addChild(child);
      scene.background = world.background;
      scene.environment = world.environment;
      scene.environmentIntensity = world.environmentIntensity;
      scene.fog = world.fog;
      stage = next;
      stageName = 'county';
      stageQuality = quality;
      fx.weather(next.look.weather);
      onProgress?.(1);
    }
    lineup = { game: g, figs, previewMotions:bodies.map(parts => parts[1]), focus: null, previewClock: createPreviewIdleClock() };
    // The first layout supplies the actual menu width a frame later.
    // Compose the initial shot once from that width, then ease subsequent changes.
    lineup.needsFraming = true;
    cam.snap([0, 2.1, 8.2], [0, 1.25, 0]);
    return lineup;
  }
  function dropLineup() {
    endPortrait();
    if (!lineup) return;
    for (const f of lineup.figs) f.dispose();
    lineup = null;
  }

  // ---- state ---------------------------------------------------------------------------------------------------
  let mode = 'title';
  let game = null,
    brains = {},
    figures = new Map(),
    outcome = null, settling = false,
    over = null,
    overTime = 0,
    paused = false,
    locked = false,
    slow = 1,
    slowFor = 0,
    carry = 0,
    clock = 0,
    run = null,
    tally = null,
    autoBrain = null;
  let recorder = null, lesson = null;
  let replay = null, review = null, poseId = 0, lastYaw = 0, manualView = 0;
  const trace = params.has('timing') ? createDuelTrace() : null;
  if (trace) {
    const logEdge = e => {
      if(mode==='fight'&&!paused) trace.mark(e.type,game.time,{id:e.pointerId,button:e.button,key:e.code});
    };
    const edges=['keydown','keyup','pointerdown','pointerup','pointercancel'];
    for (const name of edges) addEventListener(name,logEdge,true);
    ui.scope.use({dispose(){for(const name of edges)removeEventListener(name,logEdge,true)}});
  }
  showFatal = (message) => {
    mode = status.mode = 'error';
    frameTick = () => {};
    input.clear(); input.capture(false); hud.show(false); touch.show(false);
    sound?.setPaused(true); session.view?.dispose();
    document.querySelector('#boot')?.classList.add('done');
    screens.error(message, () => location.reload());
    // The static fallback is only needed if the native UI host itself failed.
    setTimeout(() => { if (screens.current !== 'error' || !screens.view?.visible) {
      const box = document.querySelector('#error');
      if (box) { box.hidden = false; box.textContent = message; }
    } }, 250);
  };
  const bufferSeconds = () => {
    const value = Number(params.get('buffer'));
    return ([80,100,120].includes(value) ? value : settings.buffer)/1000;
  };

  async function title() {
    mode = 'title';
    status.mode = 'title';
    hud.show(false);
    touch.show(false);
    input.capture(false);
    sound?.setPaused(false);
    sound?.music('air');
    screens.loading(t('loading'));
    await showLineup(value => screens.progress(value, t('loadingMen')));
    globalThis.egretLaunch?.stage('ui');
    lineup.focus = null;
    save.refresh();
    const marks = Object.entries(save.data.marks)
      .map(([r, m]) => `${say(REGIMENTS[r].name)} ${t('marks')[MARKS.indexOf(m)]}`)
      .join(' · ');
    redraw = title;
    const note = saveProblems.delete('conflict') ? t('saveConflict') : saveProblems.has('write-failed') ? t('saveRefused') : saveProblems.size ? t('saveReset') : '';
    const crowns = ORDER.filter(id=>ringRecord(save.data,id)?.wins===5).length;
    const saved = resumeList(save.data)[0];
    screens.title({ crowns, saved, onContinue: () => restoreRun(saved), onCareer: () => serviceBook(),
      merit:totalMerit(save.data), onPractice: () => practice('yulin'), onSchool: school, onRing: () => choose(false,true), onRoad: () => choose(), onExpedition: () => choose(true), onFree: () => free(), onSeries: () => free(true),
      onSettings: () => openSettings(title), best: marks ? `${t('best')}：${marks}` : '', note });
  }

  function serviceBook(id) {
    mode = 'career';
    const selected = id ?? run?.regiment ?? resumeList(save.data)[0]?.regiment ?? save.data.lastRegiment;
    redraw = () => serviceBook(selected);
    screens.career({data:save.data, selected:ORDER.includes(selected)?selected:'yulin', saved:resumeList(save.data),
      onWear:(role,key)=>{
        save.update(d=>{ wear(d,role,key); });
        return serviceBook(role);
      },
      onContinue:restoreRun, onBack:title});
  }

  const seedForTour = () => Number(params.get('seed') ?? Math.floor(Math.random()*0x100000000));
  function restoreRun(saved) {
    run=saved;
    if (!run.pending) return card();
    mode=status.mode='result';
    presentResult({won:true,last:false,...run.pending});
  }
  function enlist(candidate,back){
    save.refresh();
    guardTour(save.data,candidate);
    const old=resumeList(save.data,candidate.regiment).find(s=>slotOf(s)===slotOf(candidate));
    const start=()=>{
      run=candidate;
      card(true);
    };
    if(!old)return start();
    screens.replace({saved:old,onBack:back,onContinue:()=>restoreRun(old),onRestart:start});
  }

  let expeditionVeteran = false, campaign='expedition';
  function choose(expedition = false, ring = false) {
    mode = 'choose';
    redraw = () => choose(expedition,ring);
    screens.choose({
      selected: run?.regiment ?? 'yulin',
      title: ring ? t('ring') : expedition ? t('expedition') : undefined,
      ringBest: ring ? id => ringRecord(save.data,id) : null,
      crowns: ring ? ORDER.filter(id=>ringRecord(save.data,id)?.wins===5).length : 0,
      veteran: expedition ? expeditionVeteran : null,
      campaign, onCampaign:expedition?value=>{campaign=value;}:null,
      service:save.data,
      onDifficulty: value => { expeditionVeteran = value; },
      onLook: (r, portrait) => {
        if (!lineup) return;
        const index = lineup.focus = ORDER.indexOf(r);
        if (!portrait) return endPortrait();
        return closeup.select(lineup.figs[index], lineup.game.men[index]);
      },
      onBack: () => {
        endPortrait();
        if (lineup) lineup.focus = null;
        return title();
      },
      onPick: (r) => fit(r, expedition, ring)
    });
  }

  function fit(regiment, expedition, ring) {
    endPortrait();
    mode = 'loadout';
    redraw = () => fit(regiment, expedition, ring);
    screens.loadout({
      regiment,
      chosen: readKit(save.data,regiment),
      onBack: () => choose(expedition,ring),
      onDone: picked => enlist(startTour(ring?'ring':expedition?campaign:'road',picked,
        {seed:seedForTour(),veteran:expeditionVeteran}),()=>fit(regiment,expedition,ring))
    });
  }

  const freeState = { me: 'yulin', foes: ['tiger'], place: 'county' };
  const seriesState = { me: 'yulin', foes: ['tiger'], place: 'county' };
  const practiceState = { me:'yulin', foes:['tiger'], place:'county', level:.55, fullKit:true };
  function school() {
    mode = 'free';
    redraw = school;
    screens.free({
      state: practiceState, training:true,
      onLook: r => { if (lineup) lineup.focus = ORDER.indexOf(r); },
      onBack: title,
      onFit: state => {
        mode = 'loadout';
        const me = state.me;
        redraw = () => screens.loadout({regiment:me,chosen:readKit(save.data,me),onBack:school,
          onDone:picked=>{
            save.update(d=>{rememberKit(d,picked);});
            return practice(me,{...state,fullKit:true,vs:state.foes[0]});
          }});
        redraw();
      },
      onGo: state => practice(state.me, { ...state, vs:state.foes[0] })
    });
  }
  function practice(regiment, options={}) {
    const seed = options.seed ?? Number(params.get('seed') ?? Math.floor(Math.random()*1e9));
    const st = practiceStage(regiment, {...options, seed});
    run={regiment:st.me,loadout:playerLoadout(st.me, st.fullKit ? readKit(save.data,st.me) : undefined),stages:[st],at:0,scores:[],free:true};
    return begin(st);
  }
  function free(series = false) {
    mode = 'free';
    redraw = () => free(series);
    screens.free({
      state: series ? seriesState : freeState,
      series,
      onLook: (r) => lineup && (lineup.focus = ORDER.indexOf(r)),
      onBack: title,
      onGo: (s) => {
        const loadout=readKit(save.data,s.me)??playerLoadout(s.me);
        if(series)return enlist(startTour('series',loadout,{place:s.place,foe:s.foes[0],seed:seedForTour()}),()=>free(true));
        const stages = [{ index: 0, place: s.place, foes: [...s.foes], level: 0.5, double: s.foes.length > 1, health: s.foes.length > 1 ? 0.8 : 1 }];
        run = { regiment:s.me, loadout, stages, at:0, scores:[], free:true };
        card();
      }
    });
  }

  function card(remember=false) {
    mode = 'card';
    sound?.music('air');
    const st = run.stages[run.at];
    redraw = card;
    if(run.type&&!commitTour(save,run,d=>{
      if(remember)rememberKit(d,run.loadout);
      checkpoint(d,run);
    })){
      saveProblems.add('conflict');
      return title();
    }
    const challenge=run.type?t('trial_'+run.regiment):'';
    screens.stageCard({stage:st, temporary:saveProblems.has('write-failed'),ring:run.ring,total:run.stages.length,series:run.series,
      challenge, insignia:run.type?progress(save.data,run.regiment).worn:null, honor:run.type?t(badge(save.data,run.regiment)):'',
      onBack:title,onGo:()=>{if(mode==='card')return begin(st);}});
    // Fetch at most the player's and two upcoming units' bytes while the card is
    // readable. No decoding, scene replacement or busy work blocks the button.
    const upcoming = [...new Set([run.regiment, ...st.foes])].filter(id => REGIMENTS[id]).slice(0, 3);
    for (const id of upcoming) {
      void bodyBytes(id).catch(() => {});
      if (REGIMENTS[id].horse) void bodyBytes('horse').catch(() => {});
    }
  }

  // Input handlers may run between the swap and the next fixed tick.
  function syncStance() {
    const h = game.hero;
    input.state.touch.mounted = h.mounted;
    input.state.touch.bow = Boolean(h.r.bow && !h.knife);
  }

  async function begin(st) {
    mode = 'loading';
    status.mode = 'loading';
    screens.loading(`${t('loadingPlace')} · ${placeName(st.place)}`);
    dropLineup();
    clearFight();
    const foes = st.units ?? st.foes.map(regiment => loadout(regiment));
    const roster = [run.loadout, ...foes];
    const launchDecode = sceneDecode() ?? createFigureDecodeQueue();
    let progress = 0;
    const arrived = (message) => screens.progress(++progress / 2, message);
    const [, bodies] = await Promise.all([
      enter(st.place).then(() => arrived(`${t('loadingMen')} · ${placeName(st.place)}`)),
      Promise.all(roster.map(unit => unit.rank === 'troop'
        ? loadTroopFigure(unit.regiment,launchDecode)
        : loadFigure(unit.regiment,undefined,launchDecode,true))).then((loaded) => {
        arrived();
        return loaded;
      })
    ]);
    const seed = st.seed ?? run.seed ?? Number(params.get('seed') ?? Math.floor(Math.random() * 1e9));
    const spawn = st.expedition && stage.place.spawn;
    const sparring = !!st.sparring;
    const precision = paired(run.regiment) && !params.has('legacy');
    const buffer = bufferSeconds();
    input.clear();
    input.state.precision = precision;
    input.state.sparring = sparring && !st.fullKit;
    recorder = run.ring ? recordLastBlow() : null;
    replay = sparring ? createReplay() : null;
    review = null;
    slow = 1; slowFor = carry = manualView = 0;
    if(sparring) input.state.pitch = .17;
    poseId = 0;
    exertion = createExertion();
    // Cross the raking sunlight instead of placing both silhouettes in the
    // reflection on the centre of the wet court. Leave room for the longer starts.
    const offset = (st.gap ?? 4.7) / 2;
    const dx = offset * Math.sin(.74), dz = offset * Math.cos(.74);
    game = createFight({
      hero: { ...run.loadout, turn: 14, at: sparring ? [-dx,dz] : spawn && [spawn.x, spawn.z] },
      foes: sparring ? [{...foes[0],at:[dx,-dz]}] : foes,
      precision, sparring, fullKit:!!st.fullKit, buffered:precision, buffer,
      place: stage.place,
      seed,
      health: st.health ?? 1,
      mission:st.mission,
      exit: st.expedition ? stage.place.exit : null
    });
    if (run.ring && !applyRing(run.ring,game)) throw Error('Invalid arena round');
    issueSupplies(game,st.supplies);
    syncStance();
    brains = st.expedition ? Object.fromEntries(game.men.slice(1).map(man => {
      const level = man.rank === 'troop' ? Math.min(0.42, st.level) : st.level + 0.14;
      return [man.id, createBrain(man, { level, rng: game.rng })];
    })) : createBrains(game, { level: st.level });
    autoBrain = params.has('auto') ? createBrain(game.hero, { level: 0.7, rng: game.rng }) : null;
    const list = game.men.map((man, i) => figureFor(man, bodies[i]));
    figures = new Map(game.men.map((m, i) => [m.id, list[i]]));
    hud.setup(game);
    over = outcome = null;
    settling = false;
    overTime = 0;
    paused = false;
    // Start a paired drill with both officers framed. Middle click always
    // returns full manual camera control. Other PC modes still start free.
    locked = sparring || (coarse && !st.double);
    tally = tallyForBout();
    input.setYaw(game.hero.face);
    lastYaw = game.hero.face;
    cam.snap([game.hero.x, 2.2, game.hero.z + 3.5], [game.hero.x, 1.4, game.hero.z]);
    screens.hide();
    hud.show(true);
    touch.show(coarse, game.hero);
    mode = 'fight';
    status.mode = 'fight';
    sound?.setPaused(false);
    sound?.music(sparring?'court':'drums');
    play('drum');
    if(st.mission) hud.banner(t(st.mission.titleKey),t(st.mission.commanderKey),1.6,'start');
    else if (run.ring) hud.banner(t('ringRound',{n:run.at+1}),placeName(st.place),1.8,'start');
    else if (sparring) {
      hud.toast(t(st.fullKit?'schoolReady':run.regiment==='archer'?'schoolBow':run.regiment==='plume'?'schoolRide':'drillHint'));
    } else hud.banner(run.series ? t('seriesRound', { n: run.at + 1 }) : st.double ? t('oneTwo') : t('fight'),
      st.expedition ? t('expeditionClimbTip') : placeName(st.place), 2.2, 'start');
    if (!coarse && !autoBrain) input.capture(true);
  }

  function clearFight() {
    for (const f of figures.values()) f.dispose();
    figures.clear();
    tips.clear();
    fx.clear();
    sound?.clearEffects();
    game = null;
  }

  function trainLastBlow() {
    const blow = recorder?.fatal;
    if (!blow || mode !== 'result') return;
    lesson = {blow, original:game, tally, autoBrain, locked, ticks:0};
    replay = blow.replay;
    hud.hideBanner();
    reviewLast();
    hud.hint(t('lastBlowSlow',{gap:blow.distance.toFixed(1)}));
  }

  const exitReview = e => {
    if (lesson && mode==='review' && e.code==='Escape') returnToResult();
  };
  addEventListener('keydown',exitReview);
  ui.scope.use({dispose:()=>removeEventListener('keydown',exitReview)});

  function defend() {
    const {blow} = lesson;
    review = null;
    lesson.drill = blow.attempt(stage.place);
    lesson.hp = lesson.drill.game.hero.hp;
    game = lesson.drill.game;
    tally = tallyForBout();
    autoBrain = null;
    locked = true;
    input.clear();
    input.setYaw(blow.yaw);
    input.state.pitch = blow.pitch;
    syncStance();
    hud.setup(game);
    hud.show(true);
    hud.toast(t('lastBlowDefend'));
    touch.show(coarse,game.hero);
    paused = false;
    over = null;
    slow = 1;
    slowFor = carry = manualView = 0;
    mode = status.mode = 'fight';
    sound?.setPaused(false);
    if (!coarse) input.capture(true);
  }

  function returnToResult() {
    if (!lesson) return;
    mode = status.mode = 'result';
    const {original, tally:prior, autoBrain:player, locked:follow} = lesson;
    lesson = review = replay = null;
    game = original;
    tally = prior;
    autoBrain = player;
    locked = follow;
    over = game.over;
    input.clear();
    fx.clear();
    tips.clear();
    sound?.setPaused(false);
    for (const m of game.men) figures.get(m.id).update(m,game,TICK);
    finish();
  }

  function reviewLast() {
    if(!replay?.length) return;
    screens.hide();
    fx.clear();
    tips.clear();
    sound?.setPaused(true);
    hud.show(true);
    hud.setup(game);
    hud.review();
    hud.hint(t('drillSlow'));
    review={elapsed:0,at:-1,back:mode};
    mode=status.mode='review';
  }

  function playReview(dt) {
    const index=Math.floor(review.elapsed/(2*TICK));
    review.elapsed+=dt;
    const frame=replay.at(index);
    if(!frame) {
      fx.clear();
      if (lesson) return defend();
      for(const m of game.men)figures.get(m.id).update(m,game,TICK);
      hud.show(false);
      hud.hint(null);
      mode=status.mode=review.back;
      review=null;
      if(mode==='result') finish();
      else {paused=false;pause()}
      return;
    }
    const ghost={...game,time:frame.time,hero:frame.men[0],men:frame.men,shots:frame.shots,clouds:frame.clouds};
    if(index!==review.at){
      for(const m of frame.men)figures.get(m.id).update(m,ghost,TICK*Math.max(1,index-review.at));
      for(let n=review.at+1;n<=index;n++){
        const note=replay.at(n).note;
        if(note && !lesson)hud.hint(t('drillMoment',{event:t(note)}));
      }
      fx.update(TICK*Math.max(1,index-review.at),ghost);
      review.at=index;
    }
    cam.update(dt,{hero:ghost.hero,duel:true,yaw:frame.yaw,pitch:frame.pitch,place:stage.place,guard:ghost.hero.guard,
      view:frame.view,zoom:frame.zoom,eye:figures.get(ghost.hero.id)?.eye?.(),reducedMotion:true});
  }

  function practiceActions() {
    if(!game?.sparring)return {};
    const st=run.stages[0];
    return {
      onReplay: replay?.length ? reviewLast : null,
      onReset: () => practice(run.regiment,{...st,vs:st.foes[0]}),
      onSwap: () => practice(st.foes[0],{...st,vs:run.regiment})
    };
  }
  function pause() {
    if (lesson) return returnToResult();
    if (paused) return;
    paused = true;
    sound?.setPaused(true);
    input.capture(false);
    input.clear();
    if (game) {
      game.hero.queuedSwing = null;
      game.hero.pendingArm = null;
      game.hero.pendingAction = null;
      if (game.hero.act?.awaitingRelease) game.hero.act = null;
      // Losing input cancels a held draw. Releasing the mouse outside the game must not shoot on resume.
      game.hero.draw = null;
    }
    hud.show(false);
    touch.show(false);
    screens.pause({hasCheckpoint:!!run?.type,
      ...practiceActions(),
      onResume: () => {
        paused = false;
        sound?.setPaused(false);
        screens.hide();
        hud.show(true);
        syncStance();
        if(game.sparring)hud.setup(game);
        touch.show(coarse,game.hero);
        if (!coarse && !autoBrain) input.capture(true);
      },
      onSettings: () => openSettings(() => ((paused = false), pause())),
      onLeave: () => {
        paused = false;
        clearFight();
        return title();
      }
    });
  }

  function openSettings(back) {
    redraw = () => openSettings(back);
    screens.settings({
      settings,
      onChange: (key, value) => {
        settings[key] = value;
        if (key === 'buffer' && game) game.buffer = bufferSeconds();
        if (key === 'sound') sound?.setOn(value);
        if (key === 'blood') fx.blood = value;
        keep(key);
        openSettings(back);
      },
      onDone: () => {
        if (settings.quality !== 'auto' && settings.quality !== app.quality) {
          app.setQuality(settings.quality);
          quality = app.quality;
          // The current renderer's display quality changes immediately; the new
          // scene picks the corresponding model/terrain LOD on its next entry.
          if (stage) applyLook(renderer, stage.look, quality);
        }
        return back();
      }
    });
  }

  // Save once at the deciding tick. The victory camera and replay can be
  // interrupted, and neither is allowed to issue or revoke a reward.
  // On hosts with Web Locks, serialize competing victory and supply writes
  // from two views of the same checkpoint. Older hosts still compare slots.
  function withSlotLock(fn) {
    if(!run.type||!navigator.locks?.request)return fn();
    const active=run;
    return navigator.locks.request('five-regiments/'+slotOf(run),()=>{
      if(run===active)return fn();
    }).catch(fail);
  }
  function settleOnce() {
    if(settling||outcome)return;
    settling=true;
    withSlotLock(()=>{outcome=settle();});
  }
  function settle() {
    const won = game.over === 'won';
    const hero = game.hero;
    const stats = { time: game.time, deflects: tally.deflects, broken: tally.broken, taken: hero.stats.taken, healthLeft: hero.hp / hero.maxHp };
    stats.score = won ? stageScore(stats) : 0;
    if (run.series) run.series = recordDuelRound(run.series, won);
    const last = run.series ? run.series.finished : run.at === run.stages.length - 1;
    let runMark = null, personalBest = false;
    if (run.ring) {
      if (!settleRing(run.ring,game,stats.score)) throw Error('Stale arena result');
    } else if (won && !run.series && !game.sparring) {
      run.scores.push(stats.score);
      if (last && !run.free && !run.expedition) runMark = grade(run.scores);
    }
    // A win and its next checkpoint are one save transaction. If the browser
    // closes before the reward is chosen, return directly to that choice.
    let receipt=null;
    const conflict=run.type&&!commitTour(save,run,d=>{
      if(runMark)recordRun(d,run.regiment,runMark);
      if(run.ring&&won)personalBest=recordRing(d,run.regiment,run.ring);
      receipt=award(d,run,stats,tally,won,last);
      const terminal=run.series?last:run.ring?run.ring.finished:won&&last;
      if(terminal)archive(d,run);
      else if(won&&(run.expedition||run.ring))checkpoint(d,run,{stats,receipt});
      else if(won||run.series)checkpoint(d,{...run,at:run.at+1});
    });
    return {won,last,stats,runMark,personalBest,receipt,conflict};
  }
  function finish() {
    if(game.sparring && autoBrain && params.has('endurance')) {
      void practice(run.regiment,{...run.stages[0],vs:run.stages[0].foes[0],seed:run.stages[0].seed+1}).catch(fail);
      return;
    }
    const {won,stats,conflict}=outcome;
    if(conflict){
      saveProblems.add('conflict');
      clearFight();
      return title();
    }
    input.capture(false);
    hud.show(false);
    touch.show(false);
    mode = 'result';
    status.mode = 'result';
    sound?.music('air');
    status.last = { won, score: stats.score, time: stats.time };
    presentResult(outcome);
  }
  function presentResult({won,last,stats,runMark,personalBest,receipt}) {
    const st=run.stages[run.at];
    redraw = null;
    screens.result({
      ...practiceActions(),receipt,data:save.data,regiment:run.regiment,
      timeout:game?.mission?.failed==='timeout',
      won,
      ring:run.ring, personalBest,
      onTrain: !won && recorder?.fatal ? trainLastBlow : null,
      ringBest:run.ring && ringRecord(save.data,run.regiment),
      expedition: run.expedition,
      double: st.double && won,
      stats,
      last,
      series: run.series,
      runMark,
      onNext: (choice) => withSlotLock(()=>{
        if (mode!=='result'||(run.ring && !pickRing(run.ring,choice))) return;
        delete run.pending;
        run.at++;
        if (run.expedition) run.stages[run.at].supplies = choice;
        clearFight();
        card();
      }),
      onRetry: () => {
        if (run.ring) {
          run.ring = createRing(run.regiment,run.ring.seed);
          run.stages = run.ring.stages;
          run.at = 0;
        }
        if (run.series) {
          const {place,foes}=run.stages[0];
          run=guardTour(save.data,startTour('series',run.loadout,{place,foe:foes[0],seed:seedForTour()}));
        }
        clearFight();
        card();
      },
      onTitle: () => {
        clearFight();
        return title();
      }
    });
  }

  // ---- one tick of the fight --------------------------------------------------------------------------------
  const fighter = (id) => game?.men.find((m) => m.id === id);
  const chestOf = (id) => {
    const m = fighter(id);
    return m ? [m.x, (m.floor ?? 0) + (m.mounted ? 2.15 : 1.3) + (m.act?.air ?? 0), m.z] : [0, 1.3, 0];
  };
  function lockTarget() {
    if (!locked) return null;
    const target = selectTarget(game,game.hero.focusId);
    game.hero.focusId = target?.id ?? null;
    return target;
  }

  let exertion;
  function onEvent(e, tickEvents) {
    const play=eventSound(sound,e,game,input.state.yaw);
    const heroId = game.hero.id;
    observe(tally,e,game.hero,game.time);
    const layer = accentVoice(e, stageName, heroId);
    if (layer) play(layer.cue,layer);
    const defender = fighter(e.who),
      attacker = fighter(e.by);
    const impact = e.mountedImpact;
    const bearing = impact
      ? Math.atan2(impact.at[0] - impact.from[0], impact.at[1] - impact.from[1])
      : attacker && defender && attacker !== defender
      ? Math.atan2(defender.x - attacker.x, defender.z - attacker.z)
      : undefined;
    if (impact) mountedContact.remember(attacker, e, e.type === 'hit' ? 0.23 : defender?.r.offhand === 'shield' ? 0.43 : 0.34);
    const contactKick = (amount) => !reduceMotion.matches && cam.kick(amount * (game.hero.mounted ? 0.65 : 1), bearing);
    switch (e.type) {
      case 'swingRelease': {
        const longWeapon = defender?.regiment === 'vanguard' || defender?.regiment === 'plume';
        const mountedRight = defender?.mounted && e.line === 'R';
        play(mountedRight ? 'mountedCut' : longWeapon || e.heavy > 0.5 ? 'heavy' : 'swing', {
          volume: e.line === 'T' ? 0.46 : 0.65,
          rate: e.line === 'T' ? 1.24 : 0.92 + Math.random() * 0.16
        });
        break;
      }
      case 'skillBeat': {
        // Wind and movement cues play even on a miss. Contact keeps its own hit or block sound.
        switch (e.id) {
          case 'spin': play('swing', { volume: 0.78, rate: 0.84 }); break;
          case 'swing': play('swing', { volume: 0.69, rate: [0.98, 1.13, 0.87][e.part] }); break;
          case 'charge': play('swing', { volume: 0.65, rate: 1.36 }); break;
          case 'moon': play('heavy', { volume: 0.64, rate: 1.2 }); break;
          case 'down': play('heavy', { volume: 0.71, rate: 0.81 }); break;
          case 'boar': play(e.part === 0 ? 'step' : 'heavy', { volume: 0.67, rate: e.part === 0 ? 0.84 : 1.39 }); break;
          case 'returnSpear': play(e.part < 0 ? 'spearPlant' : 'spearThrust', { volume: e.part < 0 ? 0.78 : 0.87 }); break;
          case 'turning':
          case 'stepCut': play('swing', { volume: 0.63, rate: 1.06 }); break;
          case 'flowers':
          case 'finisher': play('spearThrust', { volume: 0.49, rate: 1.24 }); break;
          case 'shieldSlam':
          case 'axeSmash':
          case 'poleAxeSmash': play('heavy', { volume: 0.71, rate: 0.9 }); break;
          case 'whirl': play('heavy', { volume: 0.59, rate: e.part % 2 ? 1.05 : 0.95 }); break;
        }
        break;
      }
      case 'skillCancel':
        figures.get(e.who)?.braceFromSpin?.();
        play('steelReady', { volume: 0.71 });
        if (e.who === heroId) hud.toast(t('spinGuard'), 'good');
        break;
      case 'recoveryCancel':
        if (e.who === heroId) play('steelReady', { volume: 0.58, rate: 0.92 });
        break;
      case 'feint':
        if (e.who === heroId) play('steelReady', { volume: 0.36, rate: 1.12 });
        break;
      case 'skill':
        if (e.id === 'gale') play('draw', { volume: 0.75, rate: 1.55 });
        else if (e.id === 'fan') play('draw', { volume: 0.46, rate: 1.9 });
        break;
      case 'block':
        figures.get(e.who)?.struck(e.heavy ?? 0, bearing, 'block');
        if (!e.arrow && !reduceMotion.matches) contactAccent.hold(attacker,.024);
        if (!tickEvents.some((next) => next.type === 'break' && next.by === e.by && next.who === e.who)) {
          if (e.arrow) play('shield', { volume: 0.8 });
          else play(defender?.r.offhand === 'shield' ? 'shield' : 'clash', { rate: 0.9 + Math.random() * 0.2 });
          if (e.who === heroId || e.by === heroId) contactKick(0.17);
        }
        break;
      case 'deflect':
        figures.get(e.who)?.struck(0, bearing, 'deflect');
        play('deflect');
        if (e.by === heroId) contactKick(.23);
        if(!game.precision){slow = 0.3; slowFor = 0.18;}
        if (e.who === heroId) {
          contactKick(0.18);
          tally.deflects++;
          hud.toast(t('deflected'), 'good');
        }
        break;
      case 'break':
        play('break');
        if (e.by === heroId) {
          contactKick(0.27);
          tally.broken++;
          hud.toast(t('broken'), 'good');
        } else if (e.who === heroId) hud.toast(t('broken'), 'bad');
        break;
      case 'hit': {
        if (e.quiet) break;
        const p = projectToViewport3D(camera, impact ? mountedContactBody(impact) : chestOf(e.who), canvas.clientWidth, canvas.clientHeight);
        if (p.onScreen) hud.number([p.x, p.y], e.damage, (e.who === heroId ? 'bad' : '') + (e.crit ? ' crit' : ''));
        // A shield covering another line can concede chip damage and still make one contact.
        if (!contactFeedback(e,tickEvents)) break;
        const accent = impactWeight(attacker?.regiment,e);
        const heavy = (e.heavy ?? 0) > 0.5 || e.broke;
        const skillHit = e.skill && !e.arrow;
        const armoured = defender?.r.armour === 'heavy';
        figures.get(e.who)?.struck(accent.recoil, bearing);
        const cue = e.kick ? 'kick' : e.arrow ? 'arrowHit' : e.crit ? 'crit' : heavy ? 'heavyHit'
          : skillHit ? (armoured ? 'skillArmourHit' : 'skillHit') : armoured ? 'armourHit' : 'hit';
        if (!e.broke) play(cue, { volume: Math.min(.97,.66+.21*accent.punch), rate:accent.rate });
        if (e.who === heroId) contactKick(heavy ? 0.52 : skillHit ? 0.36 : 0.28);
        else if (e.by === heroId) {
          const close = attacker && defender && Math.hypot(defender.x - attacker.x, defender.z - attacker.z) < 3.35;
          const action = attacker?.act;
          if (close && !e.arrow && !e.broke && !e.glance && !reduceMotion.matches &&
            (action?.kind === 'swing' && (action.struck || action.actionId && action.actionId === e.actionId)
              || action?.kind === 'skill' && action.id === e.skill)) {
            contactAccent.hold(attacker, accent.hold);
          }
          // Keep ordinary follow-up inputs on the normal clock. Heavy blows still have a brief accent.
          if (heavy && !game.precision) {
            slow = Math.min(slow, 0.72);
            slowFor = Math.max(slowFor, 0.018);
          }
          if (!e.broke) contactKick((heavy ? .27 : skillHit ? .2 : .16)*accent.punch);
        }
        break;
      }
      case 'kick':
        play('step', { volume: 0.6 });
        break;
      // The horse and the saddle.
      case 'horseRam':
        play('horseRam', { volume: 0.86 });
        if (e.who === heroId) {
          cam.kick(0.38, bearing);
          hud.toast(t('horseRamTaken'), 'bad');
        } else if (e.by === heroId) {
          cam.kick(0.19, bearing);
          hud.toast(t('horseRamHit'), 'good');
        }
        break;
      case 'horseHit': {
        const p = projectToViewport3D(camera, chestOf(e.who).map((v, i) => (i === 1 ? 1.2 : v)), canvas.clientWidth, canvas.clientHeight);
        if (p.onScreen) hud.number([p.x, p.y], e.damage, 'horse');
        break;
      }
      case 'horseDown':
        play('fall', { rate: 0.7 });
        break;
      case 'thrown':
        play('fall');
        if (e.who === heroId) hud.toast(t('thrown'), 'bad'), cam.kick(0.7);
        break;
      case 'mount':
      case 'dismount':
        play('step', { volume: 0.7, rate: 0.8 });
        break;
      case 'mountOnRecovery':
        if (e.who === heroId) hud.toast(t('mountOnRecovery'), 'good');
        break;
      case 'lance':
        play('heavy', { rate: 0.85 });
        break;
      case 'onFoot':
        if (e.who === heroId) hud.toast(t('needFoot'), 'bad');
        break;
      case 'noRage':
        if (e.who === heroId) hud.toast(t('needRage'), 'bad');
        break;
      case 'needHorse':
        if (e.who === heroId) hud.toast(t('needHorse'), 'bad');
        break;
      case 'needRun':
        if (e.who === heroId) hud.toast(t('needRun'), 'bad');
        break;
      case 'refund':
        if (e.who === heroId) hud.toast(t('refund'), 'good');
        break;
      case 'noArt':
        if (e.who === heroId) hud.toast(t('noArt'), 'bad');
        break;
      case 'daze':
        play('shield', { rate: 0.7 });
        if (e.who === heroId) hud.toast(t('dazed'), 'bad'), cam.kick(0.5);
        break;
      case 'noHorse':
        if (e.who === heroId) hud.toast(e.dead ? t('horseDead') : t('horseFar'), 'bad');
        break;
      case 'call':
        play('draw', { rate: 1.6, volume: 0.5 });
        break;
      case 'dressing':
        play('draw', { rate: 0.6, volume: 0.5 });
        break;
      case 'land':
        if (!e.who) break;
        if(e.mounted) { play('horseRam',{volume:.45,rate:1.18}); break; }
        play(fighter(e.who)?.r.armour==='heavy'?'ironR':'treadR',
          {volume:e.who===heroId?.78:.48,rate:.83});
        break;
      case 'evade':
      case 'step':
        play('step', { volume: 0.5 });
        break;
      case 'draw':
        play('bowDraw', { volume: e.who === heroId ? 0.7 : 0.5 });
        break;
      case 'loose':
        if (e.kind === 'arrow' && !e.skill) {
          figures.get(e.who)?.releaseBow?.(e.power);
          play('bowLoose', { volume: 0.62 + 0.30 * e.power, rate: 1.05 - 0.09 * e.power });
          if (e.who === heroId && !reduceMotion.matches) cam.kick(0.08 + 0.12 * e.power, e.yaw + Math.PI);
        } else play(({ wave: 'bladeWave', fan: 'fanLoose', gale: 'galeLoose' })[e.skill] ?? 'loose');
        break;
      case 'blast':
        play('blast');
        cam.kick(0.5);
        break;
      case 'mist':
        play('mist');
        break;
      case 'web':
        play('web');
        break;
      case 'shout':
        play('shout');
        break;
      case 'slam':
        play('kick');
        cam.kick(0.3);
        break;
      case 'down':
        play('fall');
        if (e.who !== heroId) {
          const left = game.men.filter((m) => m.side === 'foe' && m.alive).length;
          if (!left && !game.exit && game.men.filter((m) => m.side === 'foe').length > 1) hud.banner(t('double'), '', 2.5, 'win');
        }
        break;
      case 'missionWave':
      case 'missionProgress':
      case 'missionComplete':
        play(e.type==='missionComplete'?'gong':'drum');
        hud.toast(t(e.type),e.type==='missionWave'?'bad':'good');
        break;
      case 'bossPhase':
        play('gong', { rate: 1.15 });
        hud.banner(t('expeditionBossPhase'), t(defender.titleKey), 1.25, 'start');
        break;
      case 'mantle':
        if (e.who === heroId) hud.toast(t('expeditionMantle'), 'good');
        break;
      case 'expeditionBreath':
        hud.toast(t('expeditionBreath'));
        break;
      case 'won':
        play('gong');
        hud.banner(e.double ? t('double') : t('won'), '', 2.6, 'win');
        break;
      case 'lost':
        play('gong', { rate: 0.7 });
        hud.banner(t(game.mission?.failed==='timeout'?'frontierExpired':'lost'), '', 2.6, 'lose');
        break;
    }
    if(run.type&&!tally.notified&&signature(run.regiment,tally)){
      tally.notified=true;
      hud.toast(t('trialReady'), 'good');
    }
  }

  const tips = new Map();
  // Normal frames and the fast-forward runner must consume the seeded
  // random stream in the same order, including practice restrictions.
  function readCommands(target) {
    const inputs = {};
    if (lesson) inputs[game.men[1].id] = lesson.drill.command(lesson.ticks);
    else for (const [id, b] of Object.entries(brains)) {
      const command = inputs[id] = b.think(game, TICK);
      if (trace && b.decision) trace.mark('rival', game.time, {
        who: id, plan: b.decision, line: command.guardDirection ?? command.direction ?? command.line
      });
    }
    if (autoBrain) inputs.hero = autoBrain.think(game, TICK);
    else {
      const aim = target && game.hero.r.bow && !game.hero.knife
        ? aimAt(game.hero, target, game.hero.r.bow.speed) : undefined;
      const tell = incomingAttack(game);
      inputs.hero = input.sample(TICK, { threat:tell?.line, threatDirection:tell?.direction, aim, bow: game.hero.regiment === 'archer' && !game.hero.knife, mounted: game.hero.mounted });
      inputs.hero.skillGuardCancel = true;
      inputs.hero.recoveryHandoff = true;
    }
    if(game.sparring && !game.fullKit)for(const command of Object.values(inputs))drillCommand(command);
    return inputs;
  }

  function fightFrame(dt) {
    if (!game || paused) return;
    const waitingForPointer = !over && input.waitingForPointer();
    if (!waitingForPointer) {
      if (slowFor > 0) slowFor -= dt;
      else slow += (1 - slow) * (1 - Math.exp(-dt * 10));
    }
    // A delayed or rejected lock should leave the picture available to click without advancing combat.
    const paced = !waitingForPointer && !over && !fixedStep && !autoBrain && (!game.precision || params.get('tempo')==='0.9');
    const pending = !waitingForPointer && !fixedStep && !autoBrain && !over && !coarse &&
      game.precision && input.hasPendingPress();
    const budget = advancePlayFrame(carry, dt, TICK, { scale: waitingForPointer ? 0 : over ? 0.35 : slow, paced }, pending);
    const k = budget.scale;
    carry = budget.remainder;
    // Give a deliberate manual camera turn priority over follow assist.
    if(game.precision && coarse && Math.abs(input.state.yaw-lastYaw)>.003) manualView=.55;
    if (input.state.manualTurn) {
      if (game.precision && locked && !coarse) manualView = .3;
      input.state.manualTurn = false;
    }
    manualView=Math.max(0,manualView-dt);
    const target = manualView>0 ? null : lockTarget();
    const events = [];
    for (let tick = 0; tick < budget.steps && !(lesson && over); tick++) {
      const inputs = readCommands(target);
      for (const man of game.men) mountedPresentation.capture(man);
      const tickEvents = step(game, inputs);
      if (!lesson && !over) recorder?.capture(game, inputs, input.state.yaw, input.state.pitch, input.state.view, input.state.zoom);
      syncStance();
      trace?.sample(game,inputs.hero,tickEvents);
      if(game.sparring && !over){
        replay.capture(game,input.state.yaw,input.state.pitch,input.state.view,input.state.zoom);
        const note=describeExchange(tickEvents,game.hero);
        if(note)hud.exchange(note);
      }
      for (const e of tickEvents) {
        onEvent(e, tickEvents);
        if (visualContact(e,tickEvents)) events.push(e);
      }
      if (lesson) {
        if (game.over || ++lesson.ticks >= lesson.drill.limit) {
          over = 'practice';
          hud.hideBanner();
          hud.toast(t(game.hero.alive && game.hero.hp >= lesson.hp ? 'lastBlowHeld' : 'lastBlowHit'));
          overTime = 0;
          break;
        }
      } else if (game.over && !over) {
        settleOnce();
        over = game.over;
        overTime = 0;
      }
    }
    if (over) {
      overTime += dt;
      if (lesson && overTime > 1.1) return returnToResult();
      if (overTime > 2.4 && outcome) return finish();
    }
    // Figures, effects, camera.
    if (!waitingForPointer && !over) {
      const air = exertion(game.hero, game.time);
      if (air) play(air.cue,air);
    }
    const fraction = Math.max(0,carry) / TICK;
    let cameraHero = game.hero;
    for (const m of game.men) {
      const f = figures.get(m.id);
      const shown = mountedPresentation.pose(m, fraction);
      if (m === game.hero) cameraHero = shown;
      const cut = mountedContact.target(game, m);
      const contactTime = cut?.time ?? contactAccent.sample(m, dt);
      f.update(shown, game, dt * k, { contactTime, mountedContact: cut?.point, reducedMotion: fixedStep || reduceMotion.matches });
      if(f.plant && m.alive && !over){
        const far=Math.hypot(m.x-game.hero.x,m.z-game.hero.z);
        const surface = m===game.hero && !m.mounted && groundVoice(stageName);
        if (surface) play(surface,{volume:m.sprinting?.47:.32,rate:f.plant==='R'?1.07:.96});
        if(far<8) play((m.r.armour==='heavy'?'iron':'tread')+f.plant,
          {volume:(m===game.hero?.47:.36)*(1-far/8),rate:f.plant==='R'?1.04:.97});
      }
      if (trace && m===game.hero && m.act?.actionId && m.act.actionId!==poseId) {
        poseId=m.act.actionId;
        trace.mark('pose',game.time,{action:poseId,direction:m.act.direction});
      }
      // A sweep behind the outer half of a blade, only while a blow or a skill moves its point fast.
      const act = m.act,
        b = f.blade(),
        was = tips.get(m.id);
      // A galloping saddle moves faster than the ribbon's threshold by itself.
      // Use the held blade's movement in the rider's frame to measure an actual cut.
      const tip = b && (shown.mounted ? f.holder.worldToLocal([0, 0, 0], b[1]) : b[1]);
      tips.set(m.id, b ? { point: tip, act, mounted: m.mounted } : null);
      const step = dt * k;
      const visualAct = contactTime === null || !shown.act ? shown.act : { ...shown.act, t: contactTime };
      const cutting = swingTrailActive(visualAct, ARMS[m.regiment].main, m.prev?.attack);
      const segment = skillTrailSegment(visualAct);
      const trail = act?.kind === 'swing' && !m.mounted
        ? regimentAccent(m.regiment) : skillSweepStyle(act?.kind === 'skill' ? act.id : undefined, m.mounted);
      const meleeRibbon = m.id + ':melee';
      if (act?.kind === 'swing' && act.line !== 'T' && act !== was?.act) fx.sweep(meleeRibbon).clear();
      if (!reduceMotion.matches && b && was?.mounted === m.mounted && act === was.act && step > 0 && trail.strength > 0 && (cutting || segment !== null)) {
        const [x, y, z] = was.point;
        const speed = Math.hypot(tip[0] - x, tip[1] - y, tip[2] - z) / step;
        if (speed > 5.5) {
          const edge = b[0].map((v, i) => v + (b[1][i] - v) * trail.edge);
          // Adjacent cuts use different ribbons so a fading cut cannot bridge to the next one.
          const ribbon = cutting ? meleeRibbon : segment > 0 ? m.id + ':' + segment : m.id;
          fx.sweep(ribbon).push(edge, b[1], Math.min(1, (speed - 5.5) / 8) * trail.strength, trail.tint);
        }
      }
    }
    // Contact effects sample this frame's drawn weapon, after the combat pose and hit reaction have been applied.
    for (const e of events) {
      const defender = fighter(e.who);
      fx.event(e, chestOf, (id) => figures.get(id)?.blade(), {
        regiment: fighter(e.by)?.regiment,
        shield: defender?.r.offhand === 'shield',
        armoured: defender?.r.armour === 'heavy',
        heading: defender?.face
      });
    }
    fx.update(dt * k, game, (id) => figures.get(id)?.takeBowLaunch?.());
    // The picture eases between ticks, while aim assistance still uses combat positions.
    const targetYaw = target ? Math.atan2(target.x - game.hero.x, target.z - game.hero.z) : undefined;
    const yaw = cam.update(dt, { hero: cameraHero, duel:game.sparring, direct:game.precision && !coarse && !autoBrain, yaw: input.state.yaw, pitch: input.state.pitch, target, targetYaw, place: stage.place, guard: game.hero.guard, dead: !game.hero.alive, finish: over ? Math.min(1, overTime) : 0, mounted: game.hero.mounted, view: input.state.view, zoom: input.state.zoom, eye: figures.get(game.hero.id)?.eye?.(),
      aimingBow: Boolean(game.hero.draw) && !reduceMotion.matches, reducedMotion: reduceMotion.matches });
    if (target) input.setYaw(yaw);
    lastYaw=input.state.yaw;
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    const project = (point) => {
      const p = projectToViewport3D(camera, point, w, h);
      return p.inFront && p.x > -80 && p.x < w + 80 && p.y > -80 && p.y < h + 80 ? [p.x, p.y] : null;
    };
    const heroAct = game.hero.act;
    if(game.mission){
      stage.setExitOpen?.(game.mission.complete);
      hud.objective(missionObjective(game,t));
    }else if (game.exit) {
      const alive = game.men.filter(man => man.side === 'foe' && man.alive).length;
      stage.setExitOpen?.(!alive);
      hud.objective(alive ? t('expeditionEnemies', { n: alive })
        : t('expeditionGate', { m: Math.ceil(Math.hypot(game.hero.x - game.exit.x, game.hero.z - game.exit.z)) }));
    }
    const trackingSwing = heroAct?.kind === 'swing' && (!heroAct.struck || heroAct.t - heroAct.strikeAt < 0.08);
    const line = game.hero.guard ? game.hero.guardLine : trackingSwing ? heroAct.line : input.state.line;
    hud.update(dt, game, { line, preparedLine: heroAct?.awaitingRelease ? heroAct.line : undefined,
      incoming: incomingAttack(game), guard: game.hero.guard, locked: !!target, project, yaw: input.state.yaw, input: input.state });
    touch.cool(game.hero);
    const cue = lesson?.blow.guard;
    hud.hint(waitingForPointer ? t('clickToFight') : lesson && !over
      ? t('lastBlowTry',{move:cue ? t('guard')+' '+ARROWS[cue] : t('evade')}) : null);
  }

  // ---- one frame -----------------------------------------------------------------------------------------------
  frameTick = (dt) => {
      screens.update();
      status.frames++;
      // `?fixed` (for captures on slow machines): every frame drawn moves the world on by one tick, so motion and
      // blade trails look as they do at full speed.
      dt = fixedStep ? TICK : Math.min(dt, 0.1);
      // Held for a capture: the picture goes on drawing while the fight stands still at the time asked for.
      if (holdAt !== null && game && game.time >= holdAt) dt = 0;
      clock += dt;
      fx.tickWeather(dt);
      // Braziers burn.
      for (const f of stage?.fires ?? []) if (Math.random() < dt * 30) fx.flame([f.x, f.y, f.z]);
      if (mode === 'review') playReview(dt);
      else if (mode === 'fight') fightFrame(dt);
      else {
        fx.update(dt, null);
        if (lineup) {
          const previewTime = lineup.previewClock.update(dt, {
            playing: screens.current === 'title' || screens.current === 'choose',
            still: fixedStep || reduceMotion.matches
          });
          let eye = null;
          const pose = {preview:true, previewTime};
          lineup.game.men.forEach((m, i) => {
            m.guard = false; // The showcase uses a composed, upright pose rather than a combat guard.
            m.guardLine = 'R';
            const fig = lineup.figs[i];
            fig.update(m, lineup.game, dt, pose);
            if (i === lineup.focus) eye = closeup.update(fig, m, lineup.game, dt, pose);
          });
          if (eye) {
            if (!bounce.parent) scene.addChild(bounce);
            bounce.setPosition(eye[0]-.42,eye[1]+.36,eye[2]+1.05);
          }
          const f = lineup.focus;
          if (screens.current === 'title' || screens.current === 'choose') {
            const panel = screens.view?.visibleRect('menu-panel');
            const focus = f === null || f === undefined ? null : lineup.game.men[f];
            const shot = previewFrame({ screen: { x: 0, y: 0, width: ui.browser.frame.width, height: ui.browser.frame.height }, panel, focus, eye, clock: fixedStep || reduceMotion.matches ? 0 : clock });
            // Fixed capture mode uses a repeatable menu camera independent of load time.
            if (fixedStep || (lineup.needsFraming && panel?.width > 0)) {
              cam.snap(shot.from, shot.to);
              lineup.needsFraming = false;
            }
            else cam.frame(dt, shot.from, shot.to, shot.speed,{reducedMotion:reduceMotion.matches});
          } else if (f !== null && f !== undefined) {
            const m = lineup.game.men[f];
            cam.frame(dt, [m.x + 0.9, 1.8, m.z + (m.mounted ? 4.6 : 3)], [m.x, m.mounted ? 1.65 : 1.2, m.z], 3,{reducedMotion:reduceMotion.matches});
          }
        }
      }
      stage?.update(dt, mode === 'fight' || mode === 'review' || mode === 'result' ? game : null, camera, fixedStep || reduceMotion.matches);
  };

  window.egretGame = {
    status, uiGame: ui, semantics, tester, hud, touch, input, startupTrace,
    get ready() { return firstScreenReady && !globalThis.egretLaunch && !status.error; },
    ...(trace?{duelTrace:()=>trace.dump()}:{}),
    ...(clipAudit?{clipAudit:()=>Object.fromEntries([...clipAudit].map(([name,value])=>[name,{...value}]))}:{}),
    ...(frameProfile ? {frameProfile: ()=>frameProfile.snapshot()} : {}),
    ...(params.has('presentation-profile') ? {
      presentationStats: () => fx.presentationStats(),
      actorSurfaceStats: () => {
        const result={active:0,expressiveFrames:0,responseFrames:0};
        for(const figure of figures.values()){
          const state=figure.surfaceStats();
          result.active+=Number(state.active);
          result.expressiveFrames+=state.expressiveFrames;
          result.responseFrames+=state.responseFrames;
        }
        return result;
      }
    } : {}),
    get defense() { return lesson ? (review ? "review" : over ? "feedback" : "live") : null; },
    get game() {
      return game;
    },
    get mode() {
      return mode;
    },
    screens,
    renderer,
    camera,
    get lineup() {
      return lineup;
    },
    backend: app.backend,
    get quality() { return app.quality; },
    /** Stand the fight still once it reaches `seconds` (for screenshot baselines); null lets it go on. */
    holdAt(seconds) {
      holdAt = seconds;
    },
    /** Play the fight on by `seconds` at once with brains on both sides (for checks). */
    run(seconds) {
      if (!game || lesson) return false;
      autoBrain ??= createBrain(game.hero, { level: 0.7, rng: game.rng });
      for (let i = 0; i < seconds * 60 && !game.over; i++) {
        const inputs = readCommands(null);
        const tickEvents = step(game, inputs);
      if (!lesson && !over) recorder?.capture(game, inputs, input.state.yaw, input.state.pitch, input.state.view, input.state.zoom);
        for (const e of tickEvents) onEvent(e, tickEvents);
      }
      if(game.over)settleOnce();
      return game.over;
    }
  };
  // Hidden mid-fight (another tab, a phone call): held keys are let go and the fight waits on the pause page. The
  // engine's audio suspends itself while the page is hidden.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'hidden') return;
    input.clear();
    if (lesson) returnToResult();
    else if (mode === 'fight' && !over && !autoBrain) pause();
  });
  document.querySelector('#boot')?.classList.add('done');

  globalThis.egretLaunch?.stage('scene');
  const duel = params.get('duel');
  if (params.has('practice')) await practice(params.get('practice'),{
    vs:params.get('vs'), place:params.get('place'), level:Number(params.get('level')), fullKit:params.get('kit')==='full'
  });
  else if (duel) {
    const [me, ...foes] = duel.split(',');
    run = { regiment: me, loadout: params.has('auto') ? loadout(me) : playerLoadout(me), stages: [{ index: 0, place: params.get('place') ?? 'county', foes, level: Number(params.get('level') ?? 0.5), double: foes.length > 1, health: foes.length > 1 ? 0.8 : 1 }], at: 0, scores: [], free: true };
    await begin(run.stages[0]);
  } else return title();
  await revealFirstScreen();
}

main().catch(fail);
