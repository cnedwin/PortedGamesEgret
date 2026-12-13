// Imperial Arena: choose a regiment, fit two skills and four talents, and fight the other four one at a time in
// four places, then two at once before the palace. Third-person cold-steel duels on the engine's World3D.
//
// Address options, for looking at one thing at a time:
//   ?backend=webgl2 | webgpu   the renderer (WebGL2 by default; WebGPU on request where the browser has it)
//   ?quality=low | medium | high
//   ?duel=yulin,tiger[,archer]&place=bamboo   straight into a free duel, the first named is you
//   ?auto            a brain plays for you (for checks)   ?seed=7  fixed dice   ?debug  the readout
//   ?fixed           each frame drawn is one tick of the world (slow-motion captures on slow machines)
import { Scene3D, createPerspectiveCamera3D, projectToViewport3D } from '@egret/engine/world3d';
import { createWorld3DApp, createDynamicResolution3D, WORLD3D_QUALITY_PRESETS, play3dAttached } from '@egret/engine/webgpu/world3d';
import { createUiSemantics } from '@egret/engine/ui/semantics';
import { createBrowserSemantics } from '@egret/engine/web/semantics';
import { createUiTester } from '@egret/engine/ui/testing';
import { useFixedWorldResolution } from './view/canvas-policy.mjs';
import { browserSaveStorage } from '@egret/engine/web/kit';
import { createFight, step, TICK } from './sim/fight.mjs';
import { incomingAttack } from './sim/combat-tells.mjs';
import { createBrain, createBrains } from './sim/brain.mjs';
import { ORDER, REGIMENTS, loadout, playerLoadout } from './sim/regiments.mjs';
import { PLACES, grade, planRoad, stageScore } from './sim/road.mjs';
import { planExpedition } from './sim/expedition.mjs';
import { floorAt } from './sim/terrain.mjs';
import { planDuelSeries, recordDuelRound, seriesStanding } from './sim/duel-series.mjs';
import { createInput } from './input.mjs';
import { createHud, createTouchControls } from './hud.mjs';
import { createScreens, placeName } from './screens.mjs';
import { createSound } from './audio.mjs';
import { MARKS, openSave, recordRun, settingsOf } from './saves.mjs';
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
import { previewFrame } from './view/menu-framing.mjs';
import { createPreviewIdleClock } from './view/preview-idle.mjs';
import { createMountedPresentation } from './view/mounted-presentation.mjs';
import { createMountedContactPresentation, mountedContactBody } from './view/mounted-contact.mjs';
import { createContactAccent } from './view/contact-accent.mjs';
import { advanceVirtualFrame } from './view/virtual-clock.mjs';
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
window.egretGame = { status };
let showFatal;

function fail(cause) {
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
const save = openSave(browserSaveStorage(), (problem) => saveProblems.add(problem.kind));
const settings = settingsOf(save.data);
setLanguage(params.get('lang') ?? settings.language ?? (navigator.language?.startsWith('zh') ? 'zh' : 'en'));
/** The page's own words follow the language: its lang, its title and the name a screen reader gives the canvas. */
function showLanguage() {
  document.documentElement.lang = getLanguage() === 'zh' ? 'zh-CN' : 'en';
  document.title = getLanguage() === 'zh' ? `${t('title')} · Imperial Arena` : t('title');
  canvas.setAttribute('aria-label', t('canvasLabel'));
}
showLanguage();
const keep = () => save.update((d) => void (d.settings = { ...settings, language: getLanguage() }));

const fixedStep = params.has('fixed');
let holdAt = null;
const HEIGHT = { yulin: 1.8, tiger: 1.77, vanguard: 1.88, plume: 1.8, archer: 1.76 };

async function main() {
  const coarse = matchMedia('(pointer: coarse)').matches;
  const backend = params.get('backend') === 'webgpu' && navigator.gpu ? 'webgpu' : 'webgl2';
  const requestedQuality = params.get('quality') ?? (settings.quality === 'auto' ? 'auto' : settings.quality);
  const warmTitle = quality => {
    if (!params.has('duel')) assetDownloads.warm(titleAssetUrls(
      new URL('../assets/', import.meta.url), describePlace('county'), ORDER, REGIMENTS, quality));
  };
  // Network transfers can overlap renderer initialization. Auto quality only
  // warms shared dependencies until the engine has selected its actual tier.
  warmTitle(requestedQuality);
  let uploads;
  const app = await startupSpan('renderer-init', backend, () => createWorld3DApp(canvas, {
    ...(useFixedWorldResolution(globalThis.navigator) ? { dynamicResolution: false } : {}),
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
  const resolution = useFixedWorldResolution(globalThis.navigator) ? null : createDynamicResolution3D();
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
        renderer.resizeToDisplaySize(Math.min(globalThis.devicePixelRatio || 1, limit) * (resolution?.scale ?? 1));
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
    coarse, onError: fail,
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
    }
  });
  const touch = createTouchControls(ui, input, {
    semantics,
    onPause: () => {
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
      sound = await createSound(app.scope, { on: settings.sound });
      sound.setPaused(paused);
      sound.music(mode === 'fight' ? 'drums' : 'air');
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
      onStylizedSample:clipAudit&&man.id==='hero'?noteClipSample:null,height: HEIGHT[man.regiment] * (man.rank === 'boss' ? 1.08 : 1) });
    if (man.rank === 'troop') fig.holder.name = 'troop-figure-' + man.regiment;
    if (!horseBody) return fig;
    // A rider and his horse: the horse moves first, then he sits where its saddle is.
    const horse = createHorse({ body: horseBody, world });
    return {
      ...fig,
      horse,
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
    const arrived = () => onProgress?.(++count / (g.men.length + 1) * (isFirst ? 0.9 : 1));
    const [next, bodies] = await Promise.all([
      (isFirst ? startupSpan('stage-build', 'county', () => buildPlace(world, 'county', { renderer, quality, launchDecode: sceneDecode(), previewUploads: uploads }))
        : enter('county')).then(value => { arrived(); return value; }),
      Promise.all(g.men.map(m => loadFigure(m.regiment, quality === 'high' ? 'mid' : 'low', sceneDecode())
        .then(value => { arrived(); return value; })))
    ]);
    const figs = g.men.map((man, i) => figureFor(man, bodies[i], world));
    if (isFirst) {
      // Prepare the real first-frame meshes, with the same quality and poses,
      // before they enter the live render list. No dummy draw or lower LOD.
      applyLook(renderer, next.look, quality);
      g.men.forEach((man, i) => figs[i].update(man, g, TICK, { preview: true }));
      if (renderer.context?.getExtension('KHR_parallel_shader_compile')) {
        await startupSpan('program-prepare', 'title', () => prepareTitlePrograms(renderer, world, {
          fog: Boolean(world.fog), environment: Boolean(world.environment)
        })).catch(error => console.warn('Title program preparation failed; drawing will retry on demand.', error));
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
    lineup = { game: g, figs, focus: null, previewClock: createPreviewIdleClock() };
    cam.snap([0, 2.1, 8.2], [0, 1.25, 0]);
    return lineup;
  }
  function dropLineup() {
    if (!lineup) return;
    for (const f of lineup.figs) f.dispose();
    lineup = null;
  }

  // ---- state ---------------------------------------------------------------------------------------------------
  let mode = 'title';
  let game = null,
    brains = {},
    figures = new Map(),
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
  const runStats = () => ({ time: 0, deflects: 0, broken: 0, taken: 0 });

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
    const marks = Object.entries(save.data.marks)
      .map(([r, m]) => `${say(REGIMENTS[r].name)} ${t('marks')[MARKS.indexOf(m)]}`)
      .join(' · ');
    redraw = title;
    const note = saveProblems.has('write-failed') ? t('saveRefused') : saveProblems.size ? t('saveReset') : '';
    screens.title({ onRoad: () => choose(), onExpedition: () => choose(true), onFree: () => free(), onSeries: () => free(true),
      onSettings: () => openSettings(title), best: marks ? `${t('best')}：${marks}` : '', note });
  }

  let expeditionVeteran = false;
  function choose(expedition = false) {
    mode = 'choose';
    redraw = () => choose(expedition);
    screens.choose({
      selected: run?.regiment ?? 'yulin',
      title: expedition ? t('expedition') : undefined,
      veteran: expedition ? expeditionVeteran : null,
      onDifficulty: value => { expeditionVeteran = value; },
      onLook: (r) => lineup && (lineup.focus = ORDER.indexOf(r)),
      onBack: () => {
        if (lineup) lineup.focus = null;
        return title();
      },
      onPick: (r) => fit(r, expedition)
    });
  }

  function fit(regiment, expedition) {
    mode = 'loadout';
    redraw = () => fit(regiment, expedition);
    screens.loadout({
      regiment,
      chosen: run?.regiment === regiment ? run.loadout : undefined,
      onBack: () => choose(expedition),
      onDone: (picked) => {
        run = { regiment, loadout: picked, stages: expedition ? planExpedition({ veteran: expeditionVeteran }) : planRoad(regiment),
          at: 0, scores: [], stats: runStats(), expedition };
        card();
      }
    });
  }

  const freeState = { me: 'yulin', foes: ['tiger'], place: 'county' };
  const seriesState = { me: 'yulin', foes: ['tiger'], place: 'county' };
  function free(series = false) {
    mode = 'free';
    redraw = () => free(series);
    screens.free({
      state: series ? seriesState : freeState,
      series,
      onLook: (r) => lineup && (lineup.focus = ORDER.indexOf(r)),
      onBack: title,
      onGo: (s) => {
        const stages = series ? planDuelSeries(s.place, s.foes[0]) :
          [{ index: 0, place: s.place, foes: [...s.foes], level: 0.5, double: s.foes.length > 1, health: s.foes.length > 1 ? 0.8 : 1 }];
        run = { regiment: s.me, loadout: playerLoadout(s.me), stages, at: 0, scores: [], stats: runStats(), free: true,
          series: series ? seriesStanding() : null };
        card();
      }
    });
  }

  function card() {
    mode = 'card';
    sound?.music('air');
    const st = run.stages[run.at];
    redraw = card;
    screens.stageCard({ stage: st, total: run.stages.length, series: run.series,
      onBack: run.series ? title : null, onGo: () => begin(st) });
    // Fetch at most the player's and two upcoming units' bytes while the card is
    // readable. No decoding, scene replacement or busy work blocks the button.
    const upcoming = [...new Set([run.regiment, ...st.foes])].filter(id => REGIMENTS[id]).slice(0, 3);
    for (const id of upcoming) {
      void bodyBytes(id).catch(() => {});
      if (REGIMENTS[id].horse) void bodyBytes('horse').catch(() => {});
    }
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
    const seed = Number(params.get('seed') ?? Math.floor(Math.random() * 1e9));
    const spawn = st.expedition && stage.place.spawn;
    game = createFight({
      hero: { ...run.loadout, turn: 14, at: spawn && [spawn.x, spawn.z] },
      foes,
      place: stage.place,
      seed,
      health: st.health ?? 1,
      exit: st.expedition ? stage.place.exit : null
    });
    brains = st.expedition ? Object.fromEntries(game.men.slice(1).map(man => {
      const level = man.rank === 'troop' ? Math.min(0.42, st.level) : st.level + 0.14;
      return [man.id, createBrain(man, { level, rng: game.rng })];
    })) : createBrains(game, { level: st.level });
    autoBrain = params.has('auto') ? createBrain(game.hero, { level: 0.7, rng: game.rng }) : null;
    const list = game.men.map((man, i) => figureFor(man, bodies[i]));
    figures = new Map(game.men.map((m, i) => [m.id, list[i]]));
    hud.setup(game);
    over = null;
    overTime = 0;
    paused = false;
    // No lock-on by default, as the keys' layout has none; the middle button holds the camera on a foe. On a touch
    // screen a single foe is held from the start.
    locked = coarse && !st.double;
    tally = { deflects: 0, broken: 0 };
    input.setYaw(game.hero.face);
    cam.snap([game.hero.x, 2.2, game.hero.z + 3.5], [game.hero.x, 1.4, game.hero.z]);
    screens.hide();
    hud.show(true);
    touch.show(coarse, game.hero);
    mode = 'fight';
    status.mode = 'fight';
    sound?.music('drums');
    play('drum');
    hud.banner(run.series ? t('seriesRound', { n: run.at + 1 }) : st.double ? t('oneTwo') : t('fight'),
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

  function pause() {
    if (paused) return;
    paused = true;
    sound?.setPaused(true);
    input.capture(false);
    input.clear();
    if (game) {
      game.hero.queuedSwing = null;
      if (game.hero.act?.awaitingRelease) game.hero.act = null;
      // Losing input cancels a held draw. Releasing the mouse outside the game must not shoot on resume.
      game.hero.draw = null;
    }
    hud.show(false);
    touch.show(false);
    screens.pause({
      onResume: () => {
        paused = false;
        sound?.setPaused(false);
        screens.hide();
        hud.show(true);
        touch.show(coarse);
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
        if (key === 'sound') sound?.setOn(value);
        if (key === 'blood') fx.blood = value;
        keep();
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

  function finish() {
    const won = game.over === 'won';
    const st = run.stages[run.at];
    const hero = game.hero;
    const stats = { time: game.time, deflects: tally.deflects, broken: tally.broken, taken: hero.stats.taken, healthLeft: hero.hp / hero.maxHp };
    stats.score = won ? stageScore(stats) : 0;
    if (run.series) run.series = recordDuelRound(run.series, won);
    const last = run.series ? run.series.finished : run.at === run.stages.length - 1;
    let runMark = null;
    if (won && !run.series) {
      run.scores.push(stats.score);
      if (last && !run.free && !run.expedition) {
        runMark = grade(run.scores);
        save.update((d) => void recordRun(d, run.regiment, runMark));
      }
    }
    input.capture(false);
    hud.show(false);
    touch.show(false);
    mode = 'result';
    status.mode = 'result';
    sound?.music('air');
    status.last = { won, score: stats.score, time: stats.time };
    redraw = null;
    screens.result({
      won,
      expedition: run.expedition,
      double: st.double && won,
      stats,
      last,
      series: run.series,
      runMark,
      onNext: () => {
        run.at++;
        clearFight();
        card();
      },
      onRetry: () => {
        if (run.series) {
          run.at = 0;
          run.series = seriesStanding();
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
    const hero = game.hero;
    let best = null,
      bd = Infinity;
    for (const m of game.men) {
      if (m.side === 'hero' || !m.alive) continue;
      const d = Math.hypot(m.x - hero.x, m.z - hero.z);
      if (d < bd) [best, bd] = [m, d];
    }
    return best;
  }

  function onEvent(e, tickEvents) {
    const heroId = game.hero.id;
    const defender = fighter(e.who),
      attacker = fighter(e.by);
    const impact = e.mountedImpact;
    const bearing = impact
      ? Math.atan2(impact.at[0] - impact.from[0], impact.at[1] - impact.from[1])
      : attacker && defender && attacker !== defender
      ? Math.atan2(defender.x - attacker.x, defender.z - attacker.z)
      : undefined;
    if (impact) mountedContact.remember(attacker, e, e.type === 'hit' ? 0.23 : defender?.r.offhand === 'shield' ? 0.43 : 0.34);
    const contactKick = (amount) => cam.kick(amount * (game.hero.mounted ? 0.65 : 1), bearing);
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
        if (!tickEvents.some((next) => next.type === 'break' && next.by === e.by && next.who === e.who)) {
          if (e.arrow) play('shield', { volume: 0.8 });
          else play(defender?.r.offhand === 'shield' ? 'shield' : 'clash', { rate: 0.9 + Math.random() * 0.2 });
          if (e.who === heroId || e.by === heroId) contactKick(0.17);
        }
        break;
      case 'deflect':
        figures.get(e.who)?.struck(0, bearing, 'deflect');
        play('deflect');
        slow = 0.3;
        slowFor = 0.18;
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
        if (e.graze && tickEvents.some((next) => next.type === 'block' && next.by === e.by && next.who === e.who && next.line === e.line)) break;
        const heavy = (e.heavy ?? 0) > 0.5 || e.broke;
        const skillHit = e.skill && !e.arrow;
        const armoured = defender?.r.armour === 'heavy';
        const reaction = Math.max(e.heavy ?? 0, e.broke ? 0.65 : skillHit ? 0.38 : e.crit ? 0.28 : 0);
        figures.get(e.who)?.struck(reaction, bearing);
        const cue = e.kick ? 'kick' : e.arrow ? 'arrowHit' : e.crit ? 'crit' : heavy ? 'heavyHit'
          : skillHit ? (armoured ? 'skillArmourHit' : 'skillHit') : armoured ? 'armourHit' : 'hit';
        if (!e.broke) play(cue, { volume: 0.9 });
        if (e.who === heroId) contactKick(heavy ? 0.52 : skillHit ? 0.36 : 0.28);
        else if (e.by === heroId) {
          const close = attacker && defender && Math.hypot(defender.x - attacker.x, defender.z - attacker.z) < 3.35;
          const action = attacker?.act;
          if (close && !e.arrow && !e.broke && !e.glance &&
            (action?.kind === 'swing' && action.struck || action?.kind === 'skill' && action.id === e.skill)) {
            contactAccent.hold(attacker, heavy || skillHit ? 0.036 : 0.022);
          }
          // Keep ordinary follow-up inputs on the normal clock. Heavy blows still have a brief accent.
          if (heavy) {
            slow = Math.min(slow, 0.72);
            slowFor = Math.max(slowFor, 0.018);
          }
          if (!e.broke) contactKick(heavy ? 0.30 : skillHit ? 0.25 : 0.18);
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
          if (!left && game.men.filter((m) => m.side === 'foe').length > 1) hud.banner(t('double'), '', 2.5, 'win');
        }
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
        hud.banner(t('lost'), '', 2.6, 'lose');
        break;
    }
  }

  const tips = new Map();
  function fightFrame(dt) {
    if (!game || paused) return;
    const waitingForPointer = !over && input.waitingForPointer();
    if (!waitingForPointer) {
      if (slowFor > 0) slowFor -= dt;
      else slow += (1 - slow) * (1 - Math.exp(-dt * 10));
    }
    // A delayed or rejected lock should leave the picture available to click without advancing combat.
    const paced = !waitingForPointer && !over && !fixedStep && !autoBrain;
    const budget = advanceVirtualFrame(carry, dt, TICK, { scale: waitingForPointer ? 0 : over ? 0.35 : slow, paced });
    const k = budget.scale;
    carry = budget.remainder;
    const target = lockTarget();
    const events = [];
    for (let tick = 0; tick < budget.steps; tick++) {
      const inputs = {};
      for (const [id, b] of Object.entries(brains)) inputs[id] = b.think(game, TICK);
      if (autoBrain) inputs.hero = autoBrain.think(game, TICK);
      else {
        const aim = target && game.hero.regiment === 'archer' ? null : undefined;
        const threat = incomingAttack(game)?.line;
        inputs.hero = input.sample(TICK, { threat, aim, bow: game.hero.regiment === 'archer' && !game.hero.knife, mounted: game.hero.mounted });
        inputs.hero.skillGuardCancel = true;
        inputs.hero.recoveryHandoff = true;
      }
      for (const man of game.men) mountedPresentation.capture(man);
      const tickEvents = step(game, inputs);
      for (const e of tickEvents) {
        onEvent(e, tickEvents);
        events.push(e);
      }
      if (game.over && !over) {
        over = game.over;
        overTime = 0;
      }
    }
    if (over) {
      overTime += dt;
      if (overTime > 2.4) return finish();
    }
    // Figures, effects, camera.
    const fraction = carry / TICK;
    let cameraHero = game.hero;
    for (const m of game.men) {
      const f = figures.get(m.id);
      const shown = mountedPresentation.pose(m, fraction);
      if (m === game.hero) cameraHero = shown;
      const cut = mountedContact.target(game, m);
      const contactTime = cut?.time ?? contactAccent.sample(m, dt);
      f.update(shown, game, dt * k, { contactTime, mountedContact: cut?.point, reducedMotion: fixedStep || reduceMotion.matches });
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
      const trail = skillSweepStyle(act?.kind === 'skill' ? act.id : undefined, m.mounted);
      const meleeRibbon = m.id + ':melee';
      if (act?.kind === 'swing' && act.line !== 'T' && act !== was?.act) fx.sweep(meleeRibbon).clear();
      if (b && was?.mounted === m.mounted && act === was.act && step > 0 && trail.strength > 0 && (cutting || segment !== null)) {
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
        shield: defender?.r.offhand === 'shield',
        armoured: defender?.r.armour === 'heavy',
        heading: defender?.face
      });
    }
    fx.update(dt * k, game, (id) => figures.get(id)?.takeBowLaunch?.());
    // The picture eases between ticks, while aim assistance still uses combat positions.
    const targetYaw = target ? Math.atan2(target.x - game.hero.x, target.z - game.hero.z) : undefined;
    const yaw = cam.update(dt, { hero: cameraHero, yaw: input.state.yaw, pitch: input.state.pitch, target, targetYaw, place: stage.place, guard: game.hero.guard, dead: !game.hero.alive, finish: over ? Math.min(1, overTime) : 0, mounted: game.hero.mounted, view: input.state.view, zoom: input.state.zoom, eye: figures.get(game.hero.id)?.eye?.(),
      aimingBow: Boolean(game.hero.draw) && !reduceMotion.matches, reducedMotion: reduceMotion.matches });
    if (target) input.setYaw(yaw);
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    const project = (point) => {
      const p = projectToViewport3D(camera, point, w, h);
      return p.inFront && p.x > -80 && p.x < w + 80 && p.y > -80 && p.y < h + 80 ? [p.x, p.y] : null;
    };
    const heroAct = game.hero.act;
    if (game.exit) {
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
    hud.hint(waitingForPointer ? t('clickToFight') : null);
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
      stage?.update(dt);
      fx.tickWeather(dt);
      // Braziers burn.
      for (const f of stage?.fires ?? []) if (Math.random() < dt * 30) fx.flame([f.x, f.y, f.z]);
      if (mode === 'fight') fightFrame(dt);
      else {
        fx.update(dt, null);
        if (lineup) {
          const previewTime = lineup.previewClock.update(dt, {
            playing: screens.current === 'title' || screens.current === 'choose',
            still: fixedStep || reduceMotion.matches
          });
          lineup.game.men.forEach((m, i) => {
            m.guard = false; // The showcase uses a composed, upright pose rather than a combat guard.
            m.guardLine = 'R';
            lineup.figs[i].update(m, lineup.game, dt, { preview: true, previewTime });
          });
          const f = lineup.focus;
          if (screens.current === 'title' || screens.current === 'choose') {
            const panel = screens.view?.visibleRect('menu-panel');
            const focus = f === null || f === undefined ? null : lineup.game.men[f];
            const shot = previewFrame({ screen: { x: 0, y: 0, width: ui.browser.frame.width, height: ui.browser.frame.height }, panel, focus, clock: fixedStep || reduceMotion.matches ? 0 : clock });
            // Fixed capture mode uses a repeatable menu camera independent of load time.
            if (fixedStep) cam.snap(shot.from, shot.to);
            else cam.frame(dt, shot.from, shot.to, shot.speed,{reducedMotion:reduceMotion.matches});
          } else if (f !== null && f !== undefined) {
            const m = lineup.game.men[f];
            cam.frame(dt, [m.x + 0.9, 1.8, m.z + (m.mounted ? 4.6 : 3)], [m.x, m.mounted ? 1.65 : 1.2, m.z], 3,{reducedMotion:reduceMotion.matches});
          }
        }
      }
  };

  window.egretGame = {
    status, uiGame: ui, semantics, tester, hud, touch, input, startupTrace,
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
      if (!game) return false;
      autoBrain ??= createBrain(game.hero, { level: 0.7, rng: game.rng });
      for (let i = 0; i < seconds * 60 && !game.over; i++) {
        const inputs = { hero: autoBrain.think(game, TICK) };
        for (const [id, b] of Object.entries(brains)) inputs[id] = b.think(game, TICK);
        const tickEvents = step(game, inputs);
        for (const e of tickEvents) onEvent(e, tickEvents);
      }
      return game.over;
    }
  };
  // Hidden mid-fight (another tab, a phone call): held keys are let go and the fight waits on the pause page. The
  // engine's audio suspends itself while the page is hidden.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'hidden') return;
    input.clear();
    if (mode === 'fight' && !over && !autoBrain) pause();
  });
  document.querySelector('#boot')?.classList.add('done');

  const duel = params.get('duel');
  if (duel) {
    const [me, ...foes] = duel.split(',');
    run = { regiment: me, loadout: params.has('auto') ? loadout(me) : playerLoadout(me), stages: [{ index: 0, place: params.get('place') ?? 'county', foes, level: Number(params.get('level') ?? 0.5), double: foes.length > 1, health: foes.length > 1 ? 0.8 : 1 }], at: 0, scores: [], stats: runStats(), free: true };
    await begin(run.stages[0]);
  } else await title();
}

main().catch(fail);
