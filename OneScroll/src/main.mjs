import { Sprite } from '@egret/engine';
import { createWebGL2Renderer3D, play3dAttached, createCustomPost3D, loadTexture3D } from '@egret/engine/webgl2/world3d';
import { createExpedition, TRAVELER_NAME } from './expedition.mjs';
import { createScrollWorld } from './world.mjs';
import { createScrollUI, WIDTH, HEIGHT } from './scroll-ui.mjs';
import { addGriddle, createCover } from './scroll-assets.mjs';
import { createScrollProfile } from './scroll-profile.mjs';
import { createSoundscape } from './soundscape.mjs';

import { positionCamera, positionPortrait, walkAxes, inkStroke, createDragTrace } from './framing.mjs';
import { inkFinish } from './ink-light.mjs';

const parent = document.querySelector('#game');
const loading = document.querySelector('#loading');
const testMode = new URLSearchParams(location.search).get('verify') === '1';
const districtNames = { river: '衢州 · 水亭门', huizhou: '徽州 · 印坊', temple: '衢州 · 南孔书屋' };
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

async function start() {
  const renderer = await createWebGL2Renderer3D({
    canvas: document.querySelector('#scene'), antialias: true, shadows: true,
    toneMapping: 'none'
  });
  Object.assign(renderer.postProcess, {
    enabled: true, bloom: true, bloomLevels: 3, bloomThreshold: .73, bloomIntensity: .238,
    fxaa: true, saturation: 1.01, vignette: .19, contrast: 1.046,
    custom: createCustomPost3D({ key:'xuanzhi', glsl: inkFinish })
  });
  const art = name => new URL('../assets/art/' + name, import.meta.url).href;
  const [dawn, road, maple, cloth] = await Promise.all([
    loadTexture3D(art('dawn.jpg'), {wrapS:'clamp',wrapT:'clamp'}),
    loadTexture3D(art('limestone.jpg'), {anisotropy:4}),
    loadTexture3D(art('maple.png'), {wrapS:'clamp',wrapT:'clamp'}),
    loadTexture3D(art('lane-cloth.png'), {wrapS:'clamp',wrapT:'clamp',flipY:false,anisotropy:2})
  ]);
  const world = createScrollWorld({dawn, road, maple, cloth});
  const expedition = createExpedition();
  const state = expedition.state;
  const timings = [];
  const soundscape = createSoundscape();
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let mode = 'title';
  let journal = false;
  let portrait = false;
  let closePortrait = false;
  let portraitDolly = 0;
  let initialAngle = 0;
  const sitter = {portrait:true,x:0,z:5,district:'river',moving:false,angle:0,bridgeProgress:0,printProgress:0};
  let muted = false;
  let district = state.district;
  let transition = 0;
  let targetZoom = 1;
  let zoom = 1;
  let arrival = 0;
  let pinchStart = 1;
  let stroke = 0;
  let motionX = state.x;
  let motionZ = state.z;
  let dragWorld = null;
  let ui;
  let game;
  let cover;
  let griddle = 'waiting';
  let stick;
  let movementNeedsRelease = false;

  const profile = testMode ? createScrollProfile(renderer, () => (mode === 'title' ? 'title' : portrait ? 'portrait' : district)) : null;

  function playSound(name) {
    soundscape.play(name);
  }

  function showDistrict() {
    if (district === state.district) return;
    district = state.district;
    world.showDistrict(district);
    soundscape.setDistrict(district);
    motionX = state.x;
    motionZ = state.z;
    transition = calm ? 0 : 0.8;
  }

  function begin() {
    mode = 'game';
    transition = calm ? 0 : .94;
    arrival = calm ? 0 : 1;
    profile?.firstTap();
    soundscape.start(district);
    playSound('open');
    if (griddle === 'waiting') {
      griddle = 'loading';
      void addGriddle(game, world).then(() => { griddle = 'ready'; }).catch((error) => {
        griddle = 'fallback';
        if (game.scope.state === 'open') console.warn('Griddle model', error);
      });
    }
  }

  function act() {
    const context = expedition.context();
    if (mode !== 'game' || journal || !context) return;
    if (expedition.action()) {
      const cue = context === '落笔' ? 'ink' : state.district !== district ? 'gate' : 'paper';
      playSound(cue);
    }
    showDistrict();
  }

  function press() {
    const ok = expedition.pressPrint();
    playSound(!ok ? 'denied' : state.printed ? 'stamp' : 'press');
    if (ok && state.printed) transition = calm ? 0 : 0.33;
  }

  function restart() {
    expedition.restart();
    showDistrict();
    journal = false;
    mode = 'title';
    soundscape.stop();
    transition = 0;
    targetZoom = 1;
    motionX = state.x;
    motionZ = state.z;
  }

  function inspect(active) {
    portrait = active;
    closePortrait = false;
    portraitDolly = 0;
    sitter.angle = initialAngle = active ? .52 : 0;
    journal = false;
    world.showDistrict(active ? 'river' : district);
    transition = calm ? 0 : .44;
  }
  const panel = () => state.ending ? 'complete' : portrait ? 'portrait' : journal ? 'journal' : state.panel;
  const actions = {
    start: begin,
    sound() {
      muted = !muted;
      soundscape.setMuted(muted);
      game.toast(muted ? '声音已关闭' : '声音已打开');
    },
    journal() { if (!state.panel && !portrait) journal = !journal; },
    portrait() { if (journal) inspect(true); },
    portraitZoom() { if (portrait) closePortrait = !closePortrait; },
    act,
    rotate(turn) { if (expedition.rotatePrint(turn)) playSound('block'); },
    press,
    food() {
      const stage = state.foodStage;
      const changed = expedition.foodAction();
      playSound(changed ? (stage === 'ready' ? 'paper' : 'food') : 'denied');
    },
    end(choice) { if (expedition.chooseEnding(choice)) playSound('finish'); },
    back() { if (portrait) inspect(false); else if (journal) journal = false; else expedition.cancelPanel(); },
    zoom(factor) { targetZoom = clamp(targetZoom * factor, 0.72, 1.7); },
    restart
  };

  function keys() {
    const confirm = game.keys.pressed('e', 'enter', 'space', 'pad:a');
    if (mode === 'title') {
      if (confirm) begin();
      return;
    }
    if (game.keys.pressed('escape', 'pad:b')) { actions.back(); return; }
    if (portrait) {
      if (game.keys.pressed('left','pad:left')) sitter.angle -= Math.PI/4;
      if (game.keys.pressed('right','pad:right')) sitter.angle += Math.PI/4;
      if (game.keys.pressed('r')) closePortrait = true;
      if (game.keys.pressed('q')) closePortrait = false;
      if (confirm || game.keys.pressed('j')) actions.back();
      return;
    }
    if (journal && confirm) { actions.portrait(); return; }
    if (game.keys.pressed('j')) actions.journal();
    if (game.keys.pressed('q')) actions.zoom(0.84);
    if (game.keys.pressed('r') && !state.ending) actions.zoom(1.18);
    if (state.panel === 'print') {
      if (game.keys.pressed('left', 'pad:left')) actions.rotate(-1);
      if (game.keys.pressed('right', 'pad:right')) actions.rotate(1);
      if (confirm) press();
    } else if (state.panel === 'reflection') {
      if (confirm) actions.back();
    } else if (state.panel === 'food') {
      if (confirm) actions.food();
    } else if (state.panel === 'ending') {
      if (confirm) actions.end('boat');
      if (game.keys.pressed('right', 'pad:right')) actions.end('artist');
    } else if (state.ending) {
      if (confirm) restart();
    } else if (confirm) act();
  }

  function hint() {
    if (district === 'river') return state.inked ? '踏过栈桥，前往徽州' : '走近岸边的系船石';
    if (district === 'huizhou') return state.printed ? '穿过石坊，前往南孔' : '去印坊，寻花青版';
    return '去书屋，补全游记';
  }

  function words(screen) {
    switch (screen) {
      case 'print': return ['两色套印', state.printPass === 'key'
        ? ['许霁说，先用墨版印下地标轮廓。', '印完底图，再套上花青。']
        : ['转动花青木版，对准色版和墨版。', '檐线与塔影重合时压印。']];
      case 'food': return ['煎毛豆腐', ['等边沿发金，再用铲翻面。', '两面煎好，和同行的人分一碟。']];
      case 'ending': return ['南孔夜读', [`${TRAVELER_NAME}把末页放回游记。`, '渡工记住了路，刻版匠留下了图。', state.foodShared ? '同行人也端来刚才分下的毛豆腐。' : '书屋门口还留着一线暖灯。', '你想在卷末补上谁的记录？']];
      case 'complete': return ['墨印徽州', [state.ending === 'artist' ? '卷末留着刻版匠的底稿。' : '卷末写下渡工口述的旧路。', '那段走过的路，终于有了落款。']];
      case 'journal': return ['游记', [
        '衢州水亭门 · 信安湖边的旧栈桥',
        '徽州印坊 · 取材于分版分色套印',
        '南孔书屋 · 以衢州南孔文化为原型',
        state.foodShared ? '街巷记事 · 分了一碟徽州毛豆腐' : '街巷记事 · 摊前有现煎毛豆腐',
        '画中道路与人物故事为创作设定'
      ]];
      default: return ['', []];
    }
  }

  let attached, frame = 0;
  attached = await play3dAttached({
    parent, width: WIDTH, height: HEIGHT, fit: 'expand', backend: 'webgl2',
    webgl2PageBatching: 'single-page', audio: false,
    ...(profile ? { onFrameTiming: profile.onPlay } : {}),
    setup(play) {
      game = play;
      dragWorld = game.world.addChild(game.scope.use(new Sprite()));
      dragWorld.hitArea = { x: -WIDTH, y: -HEIGHT / 2, width: WIDTH * 3, height: HEIGHT * 2 };
      dragWorld.touchEnabled = true;
      const traceStroke = createDragTrace();
      game.gestures(dragWorld, { drag(raw) {
        const event = traceStroke(raw);
        stroke = 0;
        if (portrait) {
          if (event.phase === 'start') initialAngle = sitter.angle;
          sitter.angle = initialAngle + (event.phase === 'cancel' ? 0 : event.totalX * Math.PI/180);
          return;
        }
        if (mode !== 'game' || panel() || expedition.context() !== '落笔' || event.phase === 'cancel') return;
        const amount = inkStroke(event);
        // Commit only on lift. A second finger cancels the pending stroke.
        if (event.phase === 'end') {
          if (amount === 1) act();
        } else stroke = amount;
      }, pinch(event) {
        stroke = 0;
        if (mode !== 'game' || panel()) return;
        if (event.phase === 'start') pinchStart = targetZoom;
        if (event.phase === 'move') targetZoom = clamp(pinchStart * event.scale, 0.72, 1.7);
      } });
      cover = createCover(game, WIDTH, HEIGHT);
      ui = createScrollUI(game, actions);
      game.scope.use(soundscape);
      for (const asset of [dawn,road,maple,cloth,world]) game.scope.use(asset);
      stick = game.touchStick({ radius: 49, floating: { area: { x: 0, y: 610, width: 225, height: 232 }, deadZonePx: 8, exclude: () => mode !== 'game' || Boolean(panel()) } });
    },
    world: () => ({ renderer, scene: world.scene, camera: world.camera, maxPixelRatio: 1.45,
      ...(profile ? { onFrameTiming: profile.onWorld } : {}) }),
    update(dt) {
      frame++;
      keys();
      // After the first frame has warmed the material programs there is no
      // reason to keep submitting the whole river behind an opaque cover.
      const covered = mode === 'title' && cover.ready && renderer.info.frame > 0;
      if (attached?.view) attached.view.paused = covered;
      const screen = panel();
      const walking = mode === 'game' && !screen;
      const axis = game.keys.axis();
      if (!walking) movementNeedsRelease = Math.hypot(axis.x,axis.y) >= .01;
      else if (Math.hypot(axis.x, axis.y) < 0.01) movementNeedsRelease = false;
      const { x, y } = walking && !movementNeedsRelease ? axis : { x: 0, y: 0 };
      expedition.step(mode === 'game' && dt < .35 ? Math.min(dt,.09) : 0, ...walkAxes(x, y));
      showDistrict();
      world.bridge(state.bridgeProgress);
      world.printRoute(state.printProgress);
      const subject = portrait ? sitter : state;
      const landing=world.update(calm || mode === 'title' ? 0 : Math.min(dt, .05), subject);
      soundscape.update(Math.min(dt, 0.08), walking && state.moving, calm ? undefined : landing);
      const ease = 1 - Math.exp(-dt * 11);
      motionX += (state.x - motionX) * ease;
      motionZ += (state.z - motionZ) * ease;
      const requestedZoom = mode === 'title' ? 0.78 : targetZoom;
      zoom += (requestedZoom - zoom) * ease;
      // Open on the river, then settle behind the traveler. Touch input always
      // takes priority over the short establishing move.
      arrival = Math.max(0, arrival - dt * (state.moving || targetZoom !== 1 ? 4 : .70));
      const glide = arrival * arrival * (3 - 2 * arrival);
      if (portrait) {
        const target = closePortrait ? 1 : 0;
        portraitDolly += (target - portraitDolly)*(calm ? 1 : 1 - Math.exp(-dt*10));
        if (Math.abs(portraitDolly-target)<.001) portraitDolly=target;
        positionPortrait(world.camera,sitter,portraitDolly);
      }
      else positionCamera(world.camera, { x:motionX-.62*glide, z:motionZ-2.12*glide, district }, zoom+.47*glide);
      if (!walking || state.inked || expedition.context() !== '落笔') stroke = 0;
      if (!covered) world.reflect(renderer,subject,stroke);
      transition = Math.max(0, transition - dt * 2);
      const [heading, lines] = words(screen);
      cover.show(mode === 'title');
      ui.draw({ mode, muted, closePortrait, coverReady: cover.ready, panel: screen, district: districtNames[district], hint: hint(), context: walking ? expedition.context() : '',
        heading, lines, turn: state.printTurn, printPass: state.printPass, printFeedback: state.printFeedback,
        foodStage: state.foodStage, foodProgress: state.foodProgress, foodFeedback: state.foodFeedback,
        moving: state.moving, z: state.z, inked: state.inked, printed: state.printed, foodShared: state.foodShared,
        observed: state.observed, offsetTurn: state.offsetTurn, printAttempts: state.printAttempts, ending: state.ending, transition });
      if (!walking) stick.visible = false;
      dragWorld.touchEnabled = walking || portrait;
      if (testMode && dt > 0 && timings.length < 1000) timings.push(dt * 1000);
    }
  });
  if (testMode) {
    Object.defineProperty(window, '__scrollReadout', { value: () => ({
      ...state, stroke, zoom, mode, journal, portrait, closePortrait, portraitDolly, portraitAngle:sitter.angle, district, context: expedition.context(), witness: [...timings],
      frame, worldFrame: renderer.info.frame, draws: renderer.info.drawCalls, coverReady: cover.ready, letteringReady: ui.letteringReady, griddleReady: griddle === 'ready', audio: soundscape.snapshot()
    }) });
    Object.defineProperty(window, '__scrollProfile', { value: () => profile.snapshot() });
  }
  loading.hidden = true;
  profile?.ready();
}

start().catch((error) => {
  loading.textContent = '无法展开游记。请重新载入并检查设备的 WebGL 2 支持。';
  console.error(error);
});
