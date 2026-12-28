// Lantern Shadows: the page. It hangs the cloth, loads the puppets and the level, and runs the play.
//
//   rules/act.mjs    an act: the ground, the hero, the soldiers, arrows, and the count that is kept
//   rules/hero.mjs   how the Monkey King moves, fights and is hurt (no drawing)
//   rules/foes.mjs   the soldiers of heaven
//   rules/boss.mjs   Nezha, who bars the gate
//   rules/erlang.mjs Erlang and his hound, who hold the way out of the orchard
//   rules/laozi.mjs  Laozi, his snare and his furnace
//   rules/clones.mjs the hairs he blows into copies of himself
//   rules/level.mjs  the ground, read from the level's Tiled map
//   puppets.mjs      Egret Bones skeletons, loaded as the engine's manifest lists them
//   pictures.mjs     pictures read in the way every browser allows
//   input.mjs        keyboard, gamepad and touch as one answer a step
//   sound.mjs        the stage score and foley mix
//
// Address options: ?act=2 begins with the second act, ?backend=webgpu draws with WebGPU instead of WebGL2, ?stats shows what is being drawn,
// ?lang=en starts in English, ?slow=0.25 plays at a quarter of the speed, to watch how he moves, and ?from=nezha
// begins at the court before the gate (and ?from=erlang at the second act's). ?clones=200 sets how many copies a tuft of hair makes (a hundred unless
// said), and keeps them all on the stage however slowly it is then drawn.
import { Bitmap, DisplayObjectContainer, Sprite } from '@egret/engine';
import { createCamera2D } from '@egret/engine/camera';
import { createParticleEmitter } from '@egret/engine/particles';
import { createTileMap, importTiledMap } from '@egret/engine/tilemap';
import { play as enginePlay } from '@egret/engine/play';
import { createUiSemantics } from '@egret/engine/ui/semantics';
import { createUiTester } from '@egret/engine/ui/testing';
import { createBrowserSemantics } from '@egret/engine/web/semantics';
import { prepareGrates, ventHeat } from './vent-light.mjs';
import { createLanternUi } from './native-ui.mjs';
import { createInput, stageBackend } from './input.mjs';
import { createPictures, readJson, watchReading } from './pictures.mjs';
import { prepareClones } from './clone-cache.mjs';
import { createPuppet, loadPuppets } from './puppets.mjs';
import { FURNACE, VENT, createAct, remaining, stepAct, tuftReady } from './rules/act.mjs';
import { BOSS, bossAnimation, present } from './rules/boss.mjs';
import { ERLANG, bossAnimation as erlangAnimation, houndAnimation } from './rules/erlang.mjs';
import { LAOZI, bossAnimation as laoziAnimation, furnaceWalls } from './rules/laozi.mjs';
import { HAIRS, cloneAnimation, out } from './rules/clones.mjs';
import { FOES, foeAnimation } from './rules/foes.mjs';
import { ATTACKS, PUNCH, TUNE, animationOf } from './rules/hero.mjs';
import { CELL, readLevel } from './rules/level.mjs';
import { createSound } from './sound.mjs';
import { ACT_GOALS, TRIAL_GOALS, createRecordBook, createTrialBook } from './records.mjs';

const STAGE = { width: 960, height: 540 };
const query = new URLSearchParams(location.search);
const booth = document.getElementById('booth'), boot = document.getElementById('boot');
const semantics = createUiSemantics({maxNodes:1024}), tester = createUiTester({semantics});
let canvas, play, ui, projection, projectionSize;
// ---- Words -----------------------------------------------------------------------------------------------------
let lang = query.get('lang') === 'en' || (!query.has('lang') && !navigator.language.startsWith('zh')) ? 'en' : 'zh';

const WORDS = {
  zh: { titles: { act1: '第一幕　南天门', act2: '第二幕　蟠桃园', act3: '第三幕　兜率宫' }, curtain: title => `${title}　落幕`, tuft: '毫毛攒足了，可以使身外身', blown: '身外身！', crowd: (n, bones, rate) => `身外身 ${n}　骨骼 ${bones}　每秒 ${rate} 帧`, bosses: { nezha: { name: '哪吒', enter: '哪吒三太子踏风火轮到', phases: ['', '乾坤圈！一棍打回去', '三头六臂，风火轮！上云躲火'], opened: '哪吒败走，南天门开了' }, erlang: { name: '二郎神', enter: '二郎真君提三尖两刃刀到，哮天犬随后', phases: ['', '他要变化了：变成鹰时把他打下来', '法天象地！他落地的震波要跳过去'], opened: '二郎神收兵，月洞门开了' }, laozi: { name: '太上老君', enter: '太上老君拂尘一摆，金刚琢在手', phases: ['', '他取出扇子：三道火舌，一道一道跳过去'], opened: '老君罢手，兜率宫的门开了' } }, taken: '金刚琢套走了金箍棒！别打那个圈，去另一头把棒捡回来', regained: '金箍棒回来了', shut: n => `八卦炉合上了：撑过 ${n} 秒`, broken: '破炉而出，炼成火眼金睛！出手加倍', finale: '全剧终', unplayed: '未演', places: { act1: '南天门', act2: '蟠桃园', act3: '兜率宫' }, soldiers: n => `天兵 ${n}`, barred: n => `南天门不开：还有 ${n} 名天兵`, rested: '歇脚处已记下', best: n => `最高连击 ${n}`, count: '最高连击', time: '用时', falls: '倒地', wounds: '受伤', felled: '击退天兵', times: n => `${n} 次`, none: '无', seconds: n => `${n} 秒` },
  en: { titles: { act1: 'Act one: the Southern Gate', act2: 'Act two: the Peach Orchard', act3: 'Act three: the Tushita Palace' }, curtain: title => `${title}. Curtain`, tuft: 'Hairs enough for the body beyond the body', blown: 'The body beyond the body!', crowd: (n, bones, rate) => `${n} clones, ${bones} bones moving, ${rate} frames a second`, bosses: { nezha: { name: 'Nezha', enter: 'Prince Nezha comes down on his wheels of wind and fire', phases: ['', 'The Universe Ring! Knock it back with the staff', 'Three heads, six arms, wheels ablaze! Take to a cloud'], opened: 'Nezha is driven off, and the gate stands open' }, erlang: { name: 'Erlang', enter: 'Erlang comes with his three-pointed glaive, and his hound behind him', phases: ['', 'He changes his shape: strike the hawk out of the air', 'He grows to the size of the sky! Jump the wave when he lands'], opened: 'Erlang calls off the fight, and the moon gate stands open' }, laozi: { name: 'Laozi', enter: 'Laozi comes with his whisk, and the Diamond Snare in his hand', phases: ['', 'He takes out his fan: three flames, to be jumped one by one'], opened: 'Laozi stays his hand, and the door of the palace stands open' } }, taken: 'The Snare has taken the staff! Do not strike the ring; fetch the staff from the far end', regained: 'The staff is his again', shut: n => `The furnace is shut: last ${n} seconds`, broken: 'Out of the furnace with eyes of fire! Every blow counts double', finale: 'The play is done', unplayed: 'not played', places: { act1: 'The Gate', act2: 'The Orchard', act3: 'The Palace' }, soldiers: n => `Soldiers ${n}`, barred: n => `The gate is shut: ${n} soldier${n === 1 ? '' : 's'} still standing`, rested: 'Resting place marked', best: n => `Best ${n}`, count: 'Best count', time: 'Time', falls: 'Falls', wounds: 'Wounds', felled: 'Soldiers felled', times: n => String(n), none: 'none', seconds: n => `${n} s` }
};
const state = { lang, ready:false, progress:0, error:'', screen:'title', paused:false, controls:false,
  muted:false, musicMuted:false, fullAvailable:!!document.fullscreenEnabled, full:false,
  actTitle:'', health:TUNE.health, maxHealth:TUNE.health, hairs:0, tuftReady:false, solo:false,
  soldiers:'', clock:'0:00', bossName:'', bossRatio:0, notice:'', combo:0, best:'', crowd:'', stats:'',
  records:[], trialRecords:[], result:null, stickAxis:0, heldActions:{},
  recordsEnabled:!query.has('slow') && !query.has('clones'), openingAct:'act1', openingFrom:undefined };
let staged = false;
function speak() {
  state.lang = lang; document.documentElement.lang = lang==='zh'?'zh-CN':'en';
  canvas?.setAttribute('aria-label', lang==='zh'?'皮影戏台':'Shadow-puppet stage');
  if (staged) { showCount(); showRecords(); showResult(); }
  ui?.refresh();
}
speak();
// ---- The engine ------------------------------------------------------------------------------------------------
/** An error and what caused it, each by its code where it has one. */
const describe = cause => {
  const parts = [];
  for (let at = cause; at && parts.length < 5; at = at.cause) parts.push(String(at.code ?? at.message ?? at.assetId ?? at));
  return parts.join(' ← ');
};
let game;
let lastPrecisionFault = -Infinity, consecutivePrecisionFaults = 0, settleView = false;
// A clipped sliver can reverse winding when packed to f32. The engine retries
// only rejected renders; keep the original narrow error predicate and burst limit.
function recoverRender(cause) {
  const reason = describe(cause);
  if (!staged || cause?.code !== 'FRAME_RENDER_FAILED' ||
      !reason.includes('WEBGL2_PRECISION_UNSUPPORTED') || !reason.includes('Shared preparation precision')) return false;
  const now = performance.now();
  if (now - lastPrecisionFault > 1400) consecutivePrecisionFaults = 0;
  lastPrecisionFault = now;
  if (++consecutivePrecisionFaults > 2) return false;
  settleView = true;
  return true;
}
// Only settle presentation transforms just before a newly admitted capture.
// The game clock, rules, input, Egret Bones events and all animation updates still run.
function settleRetryView() {
  if (settleView) {
    for (const node of [world, far, drift]) {
      node.x = Math.round(node.x);
      node.y = Math.round(node.y);
      node.rotation = 0;
    }
    settleView = false;
  }
}
const fail = cause => {
  globalThis.egretLaunch?.fail();
  const reason = describe(cause);
  state.error = (lang === 'zh' ? '戏台没搭起来：' : 'The booth could not be set up: ') + reason;
  ui?.refresh();
  if (!ui || game?.loop.state === 'failed') {
    boot.hidden = false; boot.querySelector('p').textContent = state.error;
    boot.querySelector('button').hidden = false;
  }
  console.error(cause);
};
const sound = createSound(), input = createInput({ active:() => staged && playing && !paused && act.state === 'play' });
state.muted = sound.muted; state.musicMuted = sound.musicMuted;
const mobilePointer = matchMedia('(pointer: coarse)');
let showDesktopControls = matchMedia('(any-pointer: coarse)').matches;
try { const saved = localStorage.getItem('lantern-screen-controls'); if (saved !== null) showDesktopControls = saved === 'on'; } catch { /* Session only. */ }
function showControls() { input.clear(); state.controls = mobilePointer.matches || showDesktopControls; ui?.refresh(); }
function toggleControls() {
  showDesktopControls = !showDesktopControls;
  try { localStorage.setItem('lantern-screen-controls',showDesktopControls?'on':'off'); } catch { /* Session only. */ }
  showControls(); canvas?.focus({preventScroll:true});
}
mobilePointer.addEventListener('change',showControls); showControls();
function arrange(made) {
  input.clear();
  const {width,height}=made.screen, key=width+':'+height;
  // Keep the original cloth framing when the stage expands into a portrait HUD.
  made.world.clipRect = width!==STAGE.width || height!==STAGE.height ? {x:0,y:0,width:STAGE.width,height:STAGE.height} : undefined;
  if(key!==projectionSize){ projection?.dispose(); projection=createBrowserSemantics({semantics,canvas:made.canvas,width,height,label:lang==='zh'?'皮影戏台':'Shadow-puppet stage',onError:fail}); projectionSize=key; }
  else projection?.sync();
  ui?.refresh();
}
const callbacks = {
  start(name,where) { if(staged)raise(name,where); }, trial(name) { if(staged)startTrial(name); },
  again() { if(staged)replay(); }, next() { if(staged)nextAct(); },
  playbill() { if(staged)playbill(); }, pause() { if(staged)playPauseCue(); },
  lang() { lang=lang==='zh'?'en':'zh'; speak(); },
  mute() { sound.muted=!sound.muted; state.muted=sound.muted; if(!sound.muted)sound.play('confirm',{volume:0.57}); ui?.refresh(); },
  music() { sound.musicMuted=!sound.musicMuted; state.musicMuted=sound.musicMuted; sound.play(sound.musicMuted?'cancel':'confirm',{volume:0.48}); ui?.refresh(); },
  controls:toggleControls,
  full() { if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{}); else booth.requestFullscreen?.().catch(()=>{}); },
  showcase() { location.href='../'; }, reload() { location.reload(); }
};
document.addEventListener('fullscreenchange',()=>{state.full=!!document.fullscreenElement; ui?.refresh();});
booth.addEventListener('contextmenu',event=>event.preventDefault());
/** Keep the expanded canvas near the physical display density, not the old
 * fixed 960×540 backing. Reserve modest density on portrait-first phones so
 * rotating during play does not immediately pixelate the text. */
const initialPixelRatio = () => {
  const w = booth.clientWidth, h = booth.clientHeight, dpr = devicePixelRatio || 1;
  const current = dpr * Math.min(w/STAGE.width, h/STAGE.height);
  const rotation = h > w && mobilePointer.matches ?
    Math.min(1.6, dpr * Math.min(h/STAGE.width, w/STAGE.height)) : current;
  return Math.min(2, Math.max(1, current, rotation));
};
try {
  play=await enginePlay({
    parent:booth,fontFamily:'Times New Roman, sans-serif',width:STAGE.width,height:STAGE.height,background:0x2a1208,fit:'expand',audio:false,semantics,
    pixelRatio:initialPixelRatio(),
    backend:stageBackend(query.get('backend')),
    setup(made) {
      play=made; game=made.browser; canvas=made.canvas; canvas.id='stage'; canvas.tabIndex=0; made.world.visible=false;
      ui=createLanternUi(made,state,callbacks);
      made.scope.use({dispose:()=>projection?.dispose()});
      made.scope.use({dispose:made.browser.pointer.observe(note=>input.contact(note,ui,staged && playing && !paused && state.screen==='play' && state.controls))});
      arrange(made); boot.hidden=true;
    },arrange,update,beforeRender:settleRetryView,onError:fail,renderRetry:{maxConsecutive:2,shouldRetry:recoverRender}
  });
} catch(cause) { fail(cause); throw cause; }
const { engine, scope } = game;

// ---- What is loaded --------------------------------------------------------------------------------------------
const loadPicture = createPictures(engine, scope),
  asset = path => new URL(`../assets/${path}`, import.meta.url);
const PICTURES = ['screen', 'frame', 'far', 'gate', 'wisp', 'spark', 'chaff', 'tiles', 'arrow', 'pennant', 'ring', 'far2', 'tree', 'peach', 'moongate', 'orchard', 'far3', 'furnace', 'pill', 'vent', 'door', 'palace', 'staff'],
  PUPPETS = ['wukong', 'dummy', 'spearman', 'archer', 'nezha', 'guard', 'crane', 'erlang', 'hawk', 'hound', 'fanner', 'alchemist', 'laozi'],
  /** The acts, in the order they are played. */
  ACTS = ['act1', 'act2', 'act3'];
// The line under the gong fills as the files come in: the pictures, three files for each puppet, the list of
// them, and the levels.
const awaited = PICTURES.length + PUPPETS.length * 3 + 2 + ACTS.length,
  filled=watchReading(count=>{state.progress=Math.min(1,count/awaited); ui.refresh();});
let art, puppetOf, maps, grateInk;
globalThis.egretLaunch?.stage('assets');
try {
  const [pictures, puppets, levelMaps, hudSkin, ink] = await Promise.all([
    // The cloth is the one picture with nothing to see through, and is kept as a JPEG.
    Promise.all(PICTURES.map(name => loadPicture(asset(`scene/${name}.${name === 'screen' ? 'jpg' : 'png'}`).href))),
    loadPuppets(engine, scope, PUPPETS, asset('')),
    Promise.all(ACTS.map(name => readJson(asset(`levels/${name}.tmj`).href))),
    // A small shared decoration atlas reduces HUD geometry. A missing optional skin retains the vector art.
    loadPicture(asset('ui/hud-skin.png').href).catch(() => null),
    prepareGrates(game)
  ]);
  grateInk = ink;
  ui.setHudSkin(hudSkin);
  art = Object.fromEntries(PICTURES.map((name, index) => [name, pictures[index]]));
  puppetOf = puppets;
  maps = Object.fromEntries(ACTS.map((name, index) => [name, levelMaps[index]]));
} catch (cause) {
  fail(cause);
  throw cause;
}
globalThis.egretLaunch?.stage('scene');
const levels = Object.fromEntries(ACTS.map(name => [name, readLevel(maps[name])]));
/** Which act is on the stage, and where it begins: at its beginning, or at the court before the gate. */
const asked = query.get('from');
let from = asked === 'nezha' || asked === 'erlang' || asked === 'laozi' ? 'boss' : undefined,
  onStage = asked === 'erlang' ? 'act2' : asked === 'laozi' ? 'act3' : !from && ACTS[Number(query.get('act')) - 1] ? ACTS[Number(query.get('act')) - 1] : 'act1',
  level = levels[onStage],
  mapSource = maps[onStage];
/** How many copies a tuft of hair makes; if the address says, that many are kept whatever it costs. */
const TUFT = Math.max(10, Math.min(400, Math.round(Number(query.get('clones'))) || HAIRS.count)),
  keepAll = query.has('clones');
let act = createAct(level, { from, clones: TUFT });

// ---- The stage -------------------------------------------------------------------------------------------------
/** A picture placed by its top left corner and drawn `width` stage units wide. */
function picture(parent, lease, x, y, width) {
  const bitmap = parent.addChild(scope.use(new Bitmap(lease)));
  bitmap.x = x;
  bitmap.y = y;
  bitmap.scaleX = bitmap.scaleY = width / bitmap.naturalWidth;
  return bitmap;
}
const layer = parent => parent.addChild(scope.use(new DisplayObjectContainer()));

// From the lamp outward: the cloth, what hangs far behind it, the level and its puppets, and the front of the booth.
picture(play.world, art.screen, 0, 0, STAGE.width);
const far = layer(play.world),
  drift = layer(play.world),
  world = layer(play.world);
// Leather only darkens the light that comes through it.
const shadowBlend = query.get('blend') ?? 'multiply';
far.blendMode = drift.blendMode = shadowBlend;
const wisps = [[120, 96, 26], [620, 150, -18], [1100, 70, 14], [1680, 128, -22], [2300, 90, 20], [2900, 140, -16], [3500, 80, 18]].map(([x, y, speed]) => ({ bitmap: picture(drift, art.wisp, x, y, 150), speed }));

// What an act is dressed with goes into these, and is taken out again when the next act is set: the scenery, the
// ground, and (among the cast) the puppets of whoever stands in the way.
const scenery = layer(world),
  ground = layer(world);
scenery.blendMode = ground.blendMode = shadowBlend;
const cast = layer(world),
  flights = layer(world),
  effects = layer(world);
// Cutouts and live Mesh2D actors need the same source-over compositing.
// Multiplying a hundred overlapping doubles turns the crowd black.
flights.blendMode = shadowBlend;

// Each cutout is drawn once and reused. Only the player's strike gets a long trail.
function cutout(paint, color, opacity, [head, ...rest]) {
  paint.beginFill(color, opacity).moveTo(...head);
  for (const point of rest) paint.lineTo(...point);
  paint.lineTo(...head).endFill();
}

const contactMarks = Object.fromEntries(Object.entries({
  hit: { color: 0xffc46d, duration: 0.16, dx: 15, dy: 1, points: [[-39, 14], [-16, 18], [16, 10], [49, -16], [14, -1], [-11, 4]] },
  lift: { color: 0xb9efde, duration: 0.20, dx: 10, dy: -23, points: [[-26, 24], [-4, 20], [26, -9], [43, -57], [10, -18], [-6, 3]] },
  slam: { color: 0xffad58, duration: 0.24, dx: 31, dy: 9, points: [[-53, 20], [-21, 5], [5, -34], [44, -64], [19, -17], [-5, 18]] },
  guard: { color: 0xe7d5ab, duration: 0.14, dx: -19, dy: -4, points: [[-18, -23], [-3, -13], [9, -27], [4, -6], [19, 15], [1, 8], [-12, 26], [-7, 3]] },
  guardBreak: { color: 0x9bdac3, duration: 0.22, dx: 24, dy: -32, points: [[-33, 23], [-13, 4], [-6, -21], [9, -8], [37, -31], [23, 1], [3, 21]] },
  parry: { color: 0xe4f7ed, duration: 0.20, dx: -13, dy: -18, points: [[-29, 13], [-5, 3], [19, -26], [16, -3], [37, 7], [7, 9], [-4, 30], [-2, 12]] },
  hurt: { color: 0xe8765c, duration: 0.21, dx: 21, dy: -5, points: [[-27, -14], [-4, -9], [12, -23], [9, -5], [35, 5], [10, 8], [2, 21], [-7, 7]] },
  swipeHit: { color: 0xffda94, duration: 0.12, points: [[8, -15], [42, -23], [99, -18], [142, -2], [155, 6], [128, 7], [87, -4], [41, -9]] },
  swipeLift: { color: 0xccebd6, duration: 0.14, points: [[9, 40], [53, 29], [87, 7], [115, -35], [117, -68], [130, -39], [115, -5], [84, 26], [50, 41]] },
  swipeSlam: { color: 0xffc078, duration: 0.15, points: [[10, -63], [56, -68], [102, -57], [143, -27], [156, 17], [138, 45], [124, 6], [105, -23], [67, -49]] },
  swipeFist: { color: 0xffdb9b, duration: 0.09, points: [[8, -11], [35, -16], [62, -6], [50, 0], [23, -4]] },
}).map(([kind, { color, duration, dx, dy, points }]) => {
  const node = effects.addChild(scope.use(new Sprite()));
  node.visible = false;
  const paint = node.graphics;
  const strike = kind.startsWith('swipe');
  cutout(paint, color, strike ? 0.36 : 0.85, points);
  if (!strike) {
    cutout(paint, 0xfff0bc, kind === 'hurt' ? 0.38 : 0.87, [[-10, 0], [0, -9], [13, -3], [2, 8]]);
    cutout(paint, color, 0.65, [[19, -11], [25, -18], [32, -19], [27, -13]]);
  }
  return [kind, { node, duration, dx, dy, left: 0, side: 1, x: 0, y: 0 }];
}));

function showContact(kind, x, y, side) {
  const mark = contactMarks[kind];
  Object.assign(mark, { x, y, side: side || 1, left: mark.duration });
  Object.assign(mark.node, { x, y, scaleX: mark.side, scaleY: 1, alpha: 1, visible: true });
}

const SWIPE = { hit: 'swipeHit', lift: 'swipeLift', slam: 'swipeSlam' };

// Mark the actual fire walls and the landing points with a few reusable shapes.
// The moving gold edges remain readable even when the furnace fills with smoke.
const wallLights = Array.from({ length: 2 }, (_, side) => {
  const light = effects.addChild(scope.use(new Sprite())), width = LAOZI.furnace.wall;
  const g = light.graphics;
  g.beginFill(0x932d10, 0.65).drawRect(0, -540, width, 540).endFill();
  g.beginFill(0xed7424, 0.76).drawRect(side ? 0 : width - 9, -540, 9, 540).endFill();
  g.beginFill(0xffd78c, 0.84).drawRect(side ? 1 : width - 3, -540, 2, 540).endFill();
  light.visible = false;
  return light;
});
const dropLights = Array.from({ length: 5 }, () => {
  const light = effects.addChild(scope.use(new Sprite()));
  const g = light.graphics, half = LAOZI.furnace.width / 2;
  g.beginFill(0xb84214, 0.82).drawRect(-half, -5, half * 2, 5).endFill();
  g.beginFill(0xfff0a8, 0.9).drawRect(-half + 3, -3, half * 2 - 6, 2).endFill();
  light.visible = false;
  return light;
});

// The lamp is a flame: a wash over the cloth that is never quite steady.
const flicker = play.world.addChild(scope.use(new Sprite()));
flicker.graphics.beginFill(0x2a1208).drawRect(0, 0, STAGE.width, STAGE.height).endFill();
flicker.alpha = 0;
// And a white one, for the moment he breaks out of the furnace.
const glare = play.world.addChild(scope.use(new Sprite()));
glare.graphics.beginFill(0xfff6d2).drawRect(0, 0, STAGE.width, STAGE.height).endFill();
glare.alpha = 0;
let flash = 0;
picture(play.world, art.frame, 0, 0, STAGE.width);

// ---- The cast --------------------------------------------------------------------------------------------------
const troupe = layer(cast);
troupe.blendMode = shadowBlend;
/** What each act is dressed differently with: what hangs far behind, its way out, and its ground. */
const DRESS = {
  act1: { far: 'far', gate: ['gate', 420, 398], tiles: 'tiles' },
  act2: { far: 'far2', gate: ['moongate', 380, 378], tiles: 'orchard' },
  act3: { far: 'far3', gate: ['door', 340, 378], tiles: 'palace' }
};
let posts = [],
  soldiers = [],
  pennants = [],
  peachesShown = [],
  ventsShown = [],
  furnacesShown = [],
  tiles;
/** Everything that was put up for the act now on the stage, to be taken down with it. */
const dressed = [];
/** Dresses the stage for the act that is about to be played. */
function dress() {
  const look = DRESS[onStage],
    floor = level.things.find(thing => thing.type === 'spawn').y,
    hang = (parent, lease, x, y, width) => {
      const bitmap = parent.addChild(new Bitmap(lease));
      bitmap.x = x;
      bitmap.y = y;
      bitmap.scaleX = bitmap.scaleY = width / bitmap.naturalWidth;
      dressed.push({ node: bitmap, parent });
      return bitmap;
    };
  for (const x of [-80, 1240]) hang(far, art[look.far], x, floor - 344, 1400).alpha = 0.41;
  for (const thing of level.things) if (thing.type === 'tree') hang(scenery, art.tree, thing.x - 160, thing.y - 378, 320);
  const [gate, wide, tall] = look.gate;
  if (act.gate) hang(scenery, art[gate], act.gate.x - wide / 2, act.gate.y - tall, wide);
  pennants = act.checkpoints.map(point => hang(scenery, art.pennant, point.x - 14, point.y - 120, 56));
  // The ground is the level's tile map, drawn by the engine from the same file the rules read. The map is stored
  // at twice the size of a cell, so it is shown at half.
  tiles = createTileMap({ map: importTiledMap(mapSource), textures: { [level.set]: art[look.tiles] }, chunkSize: 16 });
  tiles.display.scaleX = tiles.display.scaleY = CELL / mapSource.tilewidth;
  tiles.display.blendMode = shadowBlend;
  ground.addChild(tiles.display);
  const stand = (name, size = 1) => {
    const puppet = createPuppet(puppetOf(name));
    puppet.scale(size);
    troupe.addChild(puppet.node);
    dressed.push({ node: puppet.node, parent: troupe, puppet });
    return puppet;
  };
  posts = act.posts.map(post => {
    const puppet = stand('dummy');
    puppet.node.x = post.x;
    puppet.node.y = post.y;
    puppet.play('idle', { loop: true });
    return { puppet, blows: 0 };
  });
  soldiers = act.foes.map(foe => ({ puppet: stand(foe.kind, foe.flies ? 1.2 : 1) }));
  // Grates lie on the floor; a furnace stands on its feet, and is turned about them when it is knocked over.
  ventsShown = act.vents.map(vent => {
    const grate = hang(flights, art.vent, vent.x - 32, vent.y - 14, 64);
    // A double notch remains visible on a host without custom materials.
    const notch = effects.addChild(new Sprite());
    notch.x = vent.x;
    notch.y = vent.y - 20;
    notch.visible = false;
    for (const y of [0, -8]) notch.graphics.lineStyle(3, 0xffdf79).moveTo(-8, y).lineTo(0, y-5).lineTo(8, y);
    dressed.push({ node: notch, parent: effects });
    const node = effects.addChild(new Sprite()), g = node.graphics, half = VENT.width / 2;
    // A cutout of the live flame, with a smaller gold core; only the loose embers need particles.
    g.beginFill(0xc74819, 0.7).moveTo(-half, 0).lineTo(-19, -27).lineTo(-23, -54)
      .lineTo(-11, -84).lineTo(-8, -66).lineTo(4, -VENT.height).lineTo(9, -100)
      .lineTo(20, -77).lineTo(13, -49).lineTo(half, -29).lineTo(half, 0)
      .lineTo(-half, 0).endFill();
    g.beginFill(0xffca70, 0.84).moveTo(-13, 0).lineTo(-10, -31).lineTo(-13, -49)
      .lineTo(-3, -40).lineTo(4, -101).lineTo(8, -63).lineTo(15, -33)
      .lineTo(10, 0).lineTo(-13, 0).endFill();
    Object.assign(node, { x: vent.x, y: vent.y, visible: false });
    dressed.push({ node, parent: effects });
    return { grate, notch, flame: node };
  });
  furnacesShown = act.furnaces.map(furnace => {
    const shown = hang(scenery, art.furnace, furnace.x, furnace.y, 96);
    shown.anchorOffsetX = shown.naturalWidth / 2;
    shown.anchorOffsetY = shown.naturalHeight;
    return shown;
  });
  // Peaches hang in front of the scenery, each turned about its middle.
  peachesShown = act.peaches.map(peach => {
    const shown = hang(flights, art.peach, peach.x, peach.y, 30);
    shown.anchorOffsetX = shown.naturalWidth / 2;
    shown.anchorOffsetY = shown.naturalHeight / 2;
    return shown;
  });
}
/** Takes down what the last act was dressed with. */
function undress() {
  for (const { node, parent, puppet } of dressed.splice(0)) {
    parent.removeChild(node);
    if (puppet) puppet.dispose();
    else node.dispose();
  }
  ground.removeChild(tiles.display);
  tiles.dispose();
}
// Nezha waits out of sight until he is called down.
const nezha = createPuppet(puppetOf('nezha'));
nezha.node.visible = false;
// He is a boy, and drawn small; on the stage he is shown a quarter larger, as the rules measure him.
nezha.scale(1.25);
nezha.layer(1, 'calm', 0);
nezha.layer(2, 'held', 0);
cast.addChild(nezha.node);
// Erlang, the hawk he becomes, and his hound wait out of sight too.
const [erlang, hawk, hound] = ['erlang', 'hawk', 'hound'].map(name => {
  const puppet = createPuppet(puppetOf(name));
  puppet.node.visible = false;
  cast.addChild(puppet.node);
  return puppet;
});
hawk.scale(1.5);
hound.scale(1.3);
// Laozi, and the staff his snare may take, standing where it was flung.
const sage = createPuppet(puppetOf('laozi'));
sage.scale(1.2);
sage.node.visible = false;
cast.addChild(sage.node);
const staffShown = flights.addChild(scope.use(new Bitmap(art.staff)));
staffShown.scaleX = staffShown.scaleY = 14 / staffShown.naturalWidth;
staffShown.anchorOffsetX = staffShown.naturalWidth / 2;
staffShown.anchorOffsetY = staffShown.naturalHeight;
staffShown.visible = false;
const ringShown = flights.addChild(scope.use(new Bitmap(art.ring)));
ringShown.scaleX = ringShown.scaleY = (BOSS.ring.radius * 2.2) / ringShown.naturalWidth;
ringShown.anchorOffsetX = ringShown.naturalWidth / 2;
ringShown.anchorOffsetY = ringShown.naturalHeight / 2;
ringShown.visible = false;
// The clones stand between the soldiers and the Monkey King himself. Their puppets are made a few a frame once
// the stage is up, so that a hundred skeletons are waiting by the time a tuft can be plucked.
const mob = layer(cast);
const crowd = [];
function warm(some) {
  for (; some > 0 && crowd.length < TUFT; some--) {
    const puppet = createPuppet(puppetOf('wukong'), { clone: true });
    puppet.scale(HAIRS.scale);
    puppet.node.visible = false;
    mob.addChild(puppet.node);
    crowd.push(puppet);
  }
}
const wukong = createPuppet(puppetOf('wukong'));
cast.addChild(wukong.node);
wukong.play('idle', { loop: true });
wukong.layer(1, 'held', 0);
/** Arrows in the air, each with the picture that shows it; and the alchemists' pills likewise. */
const arrows = new Map(),
  pills = new Map();
dress();

// Sparks from the staff, straw from the posts, and dust from his feet.
const emitter = (lease, options, blend) => {
  const made = scope.use(createParticleEmitter({ texture: lease, running: false, ...options }));
  made.display.blendMode = blend;
  effects.addChild(made.display);
  return made;
};
const sparks = emitter(art.spark, { maxParticles: 400, lifetime: [0.18, 0.42], speed: [160, 520], angle: [0, 360], gravity: { x: 0, y: 500 }, drag: 2.4, size: 14, startScale: [0.6, 1.3], endScale: 0.1, startColor: 0xfff3c0, endColor: 0xff6a1a, startAlpha: 1, endAlpha: 0, shape: { kind: 'circle', radius: 6 }, seed: 31 }, 'add');
const straw = emitter(art.chaff, { maxParticles: 300, lifetime: [0.5, 1], speed: [120, 420], angle: [200, 340], gravity: { x: 0, y: 1300 }, drag: 1.2, size: { width: 15, height: 5 }, startColor: 0x7a4a14, endColor: 0x5a3410, startAlpha: 0.95, endAlpha: 0, rotation: [0, 360], spin: [-900, 900], shape: { kind: 'circle', radius: 10 }, seed: 47 }, 'normal');
const dust = emitter(art.spark, { maxParticles: 200, lifetime: [0.3, 0.6], speed: [30, 150], angle: [180, 360], gravity: { x: 0, y: -60 }, drag: 2, size: 26, startScale: [0.5, 1], endScale: 1.8, startColor: 0x6a4424, endColor: 0x6a4424, startAlpha: 0.34, endAlpha: 0, shape: { kind: 'rectangle', width: 30, height: 4 }, seed: 59 }, 'normal');
// Fire: from his wheels when he is angered, and along the ground where they have been.
const flames = emitter(art.spark, { maxParticles: 700, lifetime: [0.25, 0.6], speed: [40, 190], angle: [245, 295], gravity: { x: 0, y: -320 }, drag: 1.2, size: 24, startScale: [0.6, 1.3], endScale: 0.15, startColor: 0xffe08a, endColor: 0xff3a10, startAlpha: 0.95, endAlpha: 0, shape: { kind: 'rectangle', width: 26, height: 6 }, seed: 73 }, 'add');
const burst = (made, x, y, count) => {
  if (count <= 0) return;
  made.x = x;
  made.y = y;
  made.burst(count);
};

// ---- The camera ------------------------------------------------------------------------------------------------
let lead = 0;
const camera = scope.use(
  createCamera2D({ world, width: STAGE.width, height: STAGE.height, center: { x: act.hero.x, y: STAGE.height / 2 }, bounds: { x: 0, y: 0, width: level.width, height: STAGE.height }, shakeOffset: 11, roundToPixel: true, seed: 5 })
);
camera.addLayer(far, { factor: 0.3 });
camera.addLayer(drift, { factor: 0.55 });
/** Where the camera looks: a little ahead of him, and nowhere outside the court once he is met there. */
function aim() {
  const boss = act.boss,
    x = act.hero.x + lead;
  return { x: boss && present(boss) ? Math.min(boss.arena.right - STAGE.width / 2, Math.max(boss.arena.left + STAGE.width / 2, x)) : x, y: STAGE.height / 2 };
}
camera.follow(aim, { smoothing: 0.1 });

// ---- What is told in front of the cloth ------------------------------------------------------------------------
function showCombo(struck) { state.combo=act.combo>=2?act.combo:0; if(struck && state.combo)ui.pulseCombo?.(); }
function showCount() {
  const words=WORDS[lang];
  state.actTitle=act.solo?trialWords[lang].name:words.titles[onStage];
  state.best=act.best>=3?words.best(act.best):''; state.soldiers=words.soldiers(remaining(act)); state.health=act.hero.health;
  state.hairs=Math.max(0,Math.min(1,act.hairs/HAIRS.need)); state.tuftReady=tuftReady(act); state.solo=!!act.solo;
  state.bossName=act.boss && present(act.boss)?words.bosses[act.boss.kind].name:'';
  state.bossRatio=state.bossName?Math.max(0,act.boss.health/({erlang:ERLANG,laozi:LAOZI}[act.boss.kind]??BOSS).health):0;
}
let noticeUntil=0;
function notice(text) { state.notice=text; noticeUntil=clock+2.6; }
let store;
try { store = globalThis.localStorage; } catch { /* The book can live in memory. */ }
const recordBook = createRecordBook(store);
const trialBook = createTrialBook(store);
const recordsEnabled = !query.has('slow') && !query.has('clones');
const scoredRun = () => recordsEnabled && act.from !== 'boss';
const currentBook = () => act.solo ? trialBook : recordBook;
const trialWords = {
  zh: { name: '单棒试演', description: '仅凭金箍棒过关，本幕不能使用身外身。试演成绩单独保存。', enter: '单棒试演本幕',
    start: goal => `单棒试演 · 身外身禁用 · 目标 ${goal.time} 秒内落幕` },
  en: { name: 'Staff Trial', description: 'Clear the act with your staff and no clones. Trials keep their own records.', enter: 'Play the Staff Trial',
    start: goal => `Staff Trial · No clones · Aim for ${goal.time} s` },
};
function startTrial(actName) { raise(actName,undefined,true); notice(trialWords[lang].start(TRIAL_GOALS[actName])); }
function showRecords() {
  const words=WORDS[lang];
  state.records=ACTS.flatMap(name=>{const saved=recordBook.get(name); return saved?[words.places[name]+' '+saved.rank+' · '+saved.goals.filter(Boolean).length+'/3']:[];});
  state.trialRecords=ACTS.map(name=>{const saved=trialBook.get(name); return words.places[name]+(saved?' · '+saved.rank+' · '+saved.goals.filter(Boolean).length+'/3':'');});
}
function showResult() {
  const result=act.result, words=WORDS[lang];
  state.screen=playing?result?'result':'play':'title'; state.result=null; if(!result)return;
  const hasNext=!act.solo && !!ACTS[ACTS.indexOf(onStage)+1], saved=scoredRun() && currentBook().get(onStage), goal=(act.solo?TRIAL_GOALS:ACT_GOALS)[onStage];
  const labels=lang==='zh'?[goal.time+' 秒内落幕',goal.combo+' 连击','全程不倒地']:['Finish in '+goal.time+' s',goal.combo+' hits','No falls'];
  state.result={act:onStage,title:act.solo?words.places[onStage]+' · '+trialWords[lang].name:words.curtain(words.titles[onStage]),rank:result.rank,hasNext,
    finale:!act.solo && !hasNext?words.finale+'　'+ACTS.map(name=>words.places[name]+' '+(recordBook.get(name)?.rank??words.unplayed)).join('　'):'',
    tally:[[words.time,words.seconds(Math.round(result.time))],[words.felled,String(result.felled)],[words.count,String(result.best)],[words.wounds,result.wounds?words.times(result.wounds):words.none],[words.falls,result.falls?words.times(result.falls):words.none]].map(([name,value])=>name+'　'+value),
    personalBest:saved?(lang==='zh'?'个人最好':'Personal best')+'　'+saved.rank+' · '+words.seconds(Math.round(saved.time))+' · '+words.best(saved.combo):'',
    goals:saved?labels.map((label,index)=>(saved.goals[index]?'✓':'○')+' '+label):[],trialEntry:saved && !act.solo?trialWords[lang].enter:''};
  input.clear(); showRecords();
}
// ---- One frame -------------------------------------------------------------------------------------------------
const STEP = 1 / 120,
  PACE = Math.min(1, Math.max(0.02, Number(query.get('slow')) || 1));
let carry = 0,
  freeze = 0,
  clock = 0,
  tick,
  zoomBack = 0,
  playing = false,
  paused = false;
engine.clock.onTick(scope, value => {
  tick = value;
});

const panOf = x => (x - camera.snapshot().center.x) / (STAGE.width / 2);
/** The beat, the held breath and the shudder of the booth that a blow of the staff brings. */
function land(attack, pan) {
  sound.play(attack === PUNCH ? 'clap' : { hit: 'staff', lift: 'uplift', slam: 'smash' }[attack.kind], { volume: 0.93, pan });
  freeze = Math.max(freeze, attack.stop);
  camera.shake({ trauma: attack.shake });
  input.gamepads?.rumble(0, { duration: 90 + attack.power * 60, weak: 0.4, strong: 0.3 * attack.power });
  if (attack.kind === 'slam') (camera.zoomTo(1.07, 0.06), (zoomBack = 0.16));
}

let nextCrowdBeat = 0;
function happen(events) {
  const hero = act.hero,
    pan = panOf(hero.x);
  let counted = false, playerContact = false;
  for (const event of events) {
    const { type } = event;
    if (type === 'jump') (sound.play('jump', { volume: 0.65, pan }), burst(dust, hero.x, hero.y, 6));
    else if (type === 'land') (sound.play('land', { volume: Math.min(0.83, event.speed / 1000), pan }), burst(dust, hero.x, hero.y, event.speed > 500 ? 12 : 5));
    else if (type === 'dash') (sound.play('whirl', { volume: 0.64, pan }), burst(dust, hero.x, hero.y - 20, 10));
    else if (type === 'step') sound.play('tap', { volume: 0.42, pan });
    else if (type === 'swing') sound.play('swish', { volume: 0.57, rate: [1.04, 0.9, 0.78][ATTACKS.indexOf(event.attack)] ?? 1.1, pan });
    else if (type === 'strike') {
      const style = event.attack === PUNCH ? 'swipeFist' : SWIPE[event.attack.kind];
      showContact(style, hero.x, hero.y - 65, hero.facing);
    }
    else if (type === 'met') {
      if (event.blocked) continue;
      if (!event.crowd || clock >= nextCrowdBeat) burst(sparks, event.at.x, event.at.y, 8 + event.attack.power * 9);
      if (event.post) {
        const seat = posts[event.post.index];
        seat.puppet.face(event.side);
        seat.puppet.play(event.attack.kind, { key: ++seat.blows, mix: 0.03 });
        seat.puppet.then('idle');
        burst(straw, event.at.x, event.at.y, 4 + event.attack.power * 5);
      }
      // A blow of the crowd's is lighter on the ear and on the booth than one of his own.
      if (event.crowd) {
        if (clock >= nextCrowdBeat) {
          nextCrowdBeat = clock + 0.068;
          sound.play('clap', { volume: 0.36, pan: panOf(event.at.x) });
          camera.shake({ trauma: event.attack.shake });
        }
      } else if (!playerContact) {
        // One swing can meet several targets. It still has a single impact beat.
        playerContact = true;
        showContact(event.attack.kind, event.at.x, event.at.y, event.side);
        if (event.attack.kind === 'slam') {
          const feet = event.foe?.grounded ? event.foe.y : event.post?.y ?? event.at.y + 20;
          burst(dust, event.at.x + event.side * 16, feet - 5, 12);
        }
        land(event.attack, panOf(event.at.x));
      }
      counted = true;
    } else if (type === 'counter-hit') {
      showContact('parry',event.at.x,event.at.y,-event.foe.facing);
      burst(sparks,event.at.x,event.at.y,7);
    } else if (type === 'deflect' && event.counter) {
      flash=Math.max(flash,.24);
      sound.play('smallGong',{volume:.42,rate:1.21,pan:panOf(event.at.x)});
      notice(lang==='zh'?'回马棍':'Arrow reversal');
      freeze=Math.max(freeze,.045);
    } else if (type === 'deflect') {
      burst(sparks, event.at.x, event.at.y, event.ring ? 30 : 14);
      showContact('parry', event.at.x, event.at.y, hero.facing);
      sound.play('parry', { volume: 0.76, rate: event.ring ? 0.88 : 1.25, pan: panOf(event.at.x) });
      freeze = Math.max(freeze, event.ring ? 0.08 : 0.04);
    } else if (type.startsWith('boss') || type.startsWith('ring') || type.startsWith('hound') || type.startsWith('staff') || type.startsWith('furnace-') && type !== 'furnace-tipped' || type.startsWith('drop') || type === 'gate-open') (told(event), (counted = true));
    else if (type === 'hairs-full') (notice(WORDS[lang].tuft), sound.play('confirm', { volume: 0.64 }), (counted = true));
    else if (type === 'conjure') (sound.play('whirl', { volume: 0.58, rate: 1.13, pan }), (counted = true));
    else if (type === 'clones') {
      notice(WORDS[lang].blown);
      sound.play('magic', { volume: 0.85 });
      burst(dust, hero.x, hero.y - 40, 40);
      burst(sparks, hero.x, hero.y - 80, 30);
      camera.shake({ trauma: 0.7 });
      input.gamepads?.rumble(0, { duration: 300, weak: 0.9, strong: 0.6 });
      counted = true;
    } else if (type === 'clones-gone') {
      // Keep the same ordered puffs, but publish this emitter's combined geometry once.
      dust.burstAtMany(event.at.slice(0, 48).map(at => ({x: at.x, y: at.y - 30, count: 4})));
      sound.play('whirl', { volume: 0.6, rate: 0.8, pan });
      counted = true;
    } else if (type === 'foe-block') {
      // The shield takes it: a dull ring, and a few sparks where the staff met it.
      const { foe } = event;
      const edge = foe.x + foe.facing * 28;
      burst(sparks, edge, foe.y - 62, 8);
      showContact('guard', edge, foe.y - 62, -foe.facing);
      sound.play('guard', { volume: 0.88, pan: panOf(edge) });
      camera.shake({ trauma: 0.16 });
      freeze = Math.max(freeze, 0.03);
      counted = true;
    } else if (type === 'foe-open') {
      const { foe } = event;
      const edge = foe.x + foe.facing * 20;
      showContact('guardBreak', edge, foe.y - 66, -foe.facing);
      burst(sparks, edge, foe.y - 70, 22);
      sound.play('smallGong', { volume: 0.7, rate: 1.2, pan: panOf(edge) });
    }
    else if (type === 'foe-dive') sound.play('swish', { volume: 0.6, rate: 1.7, pan: panOf(event.foe.x) });
    else if (type === 'gust') sound.play('whirl', { volume: 0.7, rate: 0.7, pan: panOf(event.foe.x) });
    else if (type === 'pill') sound.play('swish', { volume: 0.5, rate: 1.5, pan: panOf(event.foe.x) });
    else if (type === 'burst') {
      burst(sparks, event.at.x, event.at.y - 10, 44);
      burst(dust, event.at.x, event.at.y, 16);
      sound.play('smash', { volume: 0.68, rate: 0.9, pan: panOf(event.at.x) });
      camera.shake({ trauma: 0.3 });
    } else if (type === 'furnace-tipped') {
      burst(sparks, event.furnace.x, event.furnace.y - 50, 30);
      sound.play('guard', { volume: 0.69, rate: 0.72, pan: panOf(event.furnace.x) });
      camera.shake({ trauma: 0.35 });
      counted = true;
    } else if (type === 'vent-on') inView(event.vent.x, camera.snapshot().center.x) && sound.play('ember', { volume: 0.44, pan: panOf(event.vent.x) });
    else if (type === 'peach-struck') (burst(dust, event.at.x, event.at.y, 5), sound.play('tap', { volume: 0.45, rate: 1.18, pan: panOf(event.at.x) }));
    else if (type === 'peach') (burst(sparks, event.at.x, event.at.y, 14), sound.play('confirm', { volume: 0.68, pan }), (counted = true));
    else if (type === 'foe-windup') sound.play('tap', { volume: 0.7, rate: event.foe.kind === 'archer' ? 1.8 : 0.6, pan: panOf(event.foe.x) });
    else if (type === 'foe-strike' || type === 'arrow') sound.play('swish', { volume: 0.55, rate: type === 'arrow' ? 1.7 : 1.3, pan: panOf(type === 'arrow' ? event.arrow.x : event.foe.x) });
    else if (type === 'foe-down') (sound.play('land', { volume: 0.45, rate: 0.82, pan: panOf(event.foe.x) }), (counted = true));
    else if (type === 'hurt') {
      sound.play('hurt', { volume: 0.95, pan });
      showContact('hurt', hero.x, hero.y - 60, Math.sign(hero.vx));
      burst(sparks, hero.x, hero.y - 60, 16);
      freeze = Math.max(freeze, 0.09);
      camera.shake({ trauma: 0.6 });
      input.gamepads?.rumble(0, { duration: 220, weak: 0.8, strong: 0.8 });
      counted = true;
    } else if (type === 'revive') (burst(dust, hero.x, hero.y, 14), (counted = true));
    else if (type === 'lapse') counted = true;
    else if (type === 'checkpoint') (notice(WORDS[lang].rested), sound.play('confirm', { volume: 0.72 }));
    else if (type === 'barred') notice(WORDS[lang].barred(event.left));
    else if (type === 'clear') {
      input.clear();
      sound.court(false);
      sound.dim(true);
      sound.play('smallGong', { volume: 0.77 });
      if (scoredRun()) currentBook().record(onStage, act.result);
      showResult();
      showRecords();
    }
  }
  if (counted) (showCombo(events.some(event => event.type === 'met')), showCount());
}

/** What whoever bars the gate does, as it is heard and felt. */
function told(event) {
  const boss = act.boss,
    pan = panOf(boss.x),
    words = WORDS[lang].bosses[boss.kind],
    { type, move } = event;
  if (type === 'boss-enter') (notice(words.enter), sound.court(true), sound.play('gong', { volume: 0.86, rate: 0.9 }));
  // Erlang changes his shape in a puff of smoke; he lands from a leap with his whole weight; and his hound is
  // heard before it is seen to run.
  else if (type === 'boss-change') (burst(dust, boss.x, boss.y - boss.rise - 70, 36), burst(sparks, boss.x, boss.y - boss.rise - 70, 16), sound.play('whirl', { volume: 0.8, rate: event.form === 'hawk' ? 1.6 : 1, pan }));
  else if (type === 'boss-land') (burst(dust, boss.x, boss.y, 26), sound.play('drum', { volume: 1, rate: 0.5, pan }), camera.shake({ trauma: 0.4 + boss.size * 0.2 }), (freeze = Math.max(freeze, 0.05)));
  else if (type === 'hound-windup') sound.play('tap', { volume: 0.87, rate: 0.66, pan: panOf(event.hound.x) });
  else if (type === 'hound-run') sound.play('swish', { volume: 0.6, rate: 0.7, pan: panOf(event.hound.x) });
  else if (type === 'hound-yelp') sound.play('clap', { volume: 0.7, rate: 1.9, pan: panOf(event.hound.x) });
  // Laozi: the snare carrying off the staff, the staff found again, and the furnace shut and broken out of.
  else if (type === 'staff-taken') (burst(sparks, event.at.x, event.at.y, 40), sound.play('parry', { volume: 0.76, rate: 0.83 }), camera.shake({ trauma: 0.5 }), (freeze = Math.max(freeze, 0.12)), notice(WORDS[lang].taken));
  else if (type === 'staff-thrown') sound.play('swish', { volume: 0.7, rate: 0.8, pan });
  else if (type === 'staff-back') (burst(sparks, act.hero.x, act.hero.y - 70, 26), sound.play('confirm', { volume: 0.77 }), notice(WORDS[lang].regained));
  else if (type === 'furnace-shut') {
    sound.play('gong', { volume: 0.9, rate: 0.82 });
    camera.shake({ trauma: 1 });
    freeze = Math.max(freeze, 0.25);
    notice(WORDS[lang].shut(LAOZI.furnace.seconds));
  } else if (type === 'drop') sound.play('ember', { volume: 0.58, rate: 1.12, pan: panOf(event.drop.x) });
  else if (type === 'drop-landed') (burst(flames, event.at.x, event.at.y - 6, 16), burst(dust, event.at.x, event.at.y, 6), sound.play('land', { volume: 0.61, rate: 0.86, pan: panOf(event.at.x) }));
  else if (type === 'furnace-broken') {
    sound.play('magic', { volume: 0.94, rate: 0.9 });
    burst(sparks, act.hero.x, act.hero.y - 70, 120);
    camera.shake({ trauma: 1 });
    camera.zoomTo(1.12, 0.08);
    zoomBack = 0.7;
    freeze = Math.max(freeze, 0.35);
    flash = 1;
    notice(WORDS[lang].broken);
  }
  else if (type === 'boss-ready' || type === 'boss-halt') (sound.play('drum', { volume: 0.9, rate: 0.6, pan }), camera.shake({ trauma: 0.3 }), burst(dust, boss.x, boss.y, 14));
  else if (type === 'boss-windup') sound.play(move === 'charge' ? 'whirl' : 'tap', { volume: 0.8, rate: move === 'charge' ? 0.55 : move === 'ring' ? 1.5 : 0.5, pan });
  else if (type === 'boss-strike') (sound.play(move === 'charge' ? 'whirl' : 'swish', { volume: 0.8, rate: move === 'sweep' ? 0.8 : 1.2, pan }), move === 'charge' && camera.shake({ trauma: 0.4 }));
  else if (type === 'ring') sound.play('whirl', { volume: 0.6, rate: 1.7, pan });
  else if (type === 'ring-caught') sound.play('tap', { volume: 0.6, rate: 1.4, pan });
  else if (type === 'ring-home') (burst(sparks, event.at.x, event.at.y, 36), (freeze = Math.max(freeze, 0.1)), camera.shake({ trauma: 0.6 }));
  else if (type === 'boss-stun') sound.play('smallGong', { volume: 0.66, rate: 0.89, pan });
  else if (type === 'boss-phase' || type === 'boss-down') {
    // The turn of the fight: everything holds its breath, and the booth shakes.
    const last = type === 'boss-down';
    sound.play(last ? 'gong' : 'drum', { volume: last ? 0.94 : 0.83, rate: 0.84 });
    burst(sparks, boss.x, boss.y - 70, 60);
    freeze = Math.max(freeze, last ? 0.34 : 0.2);
    camera.shake({ trauma: 1 });
    camera.zoomTo(last ? 1.12 : 1.08, 0.08);
    zoomBack = last ? 0.7 : 0.4;
    input.gamepads?.rumble(0, { duration: 400, weak: 1, strong: 1 });
    if (!last) notice(words.phases[event.phase]);
  } else if (type === 'gate-open') (notice(words.opened), sound.play('confirm', { volume: 0.66 }));
}

/** Whether something at `x` is near enough to what the camera shows to be worth moving. */
const inView = (x, centre) => Math.abs(x - centre) < STAGE.width * 0.75;

function update(seconds) {
  if(!staged || !playing){ui?.refresh(); return;}
  // The rules and the puppets keep the same time: the engine's tick, slowed if the address asks for it.
  const dt = Math.min(tick?.deltaSeconds ?? seconds, 0.1) * PACE;
  clock += dt;
  input.poll(performance.now());
  if (playing && !paused) {
    if (freeze > 0) freeze -= dt;
    else {
      carry += dt;
      let asked;
      while (carry >= STEP && freeze <= 0) {
        carry -= STEP;
        // Presses belong to the first step of a frame; what is held lasts through all of them.
        asked = asked ? { ...asked, jump: false, attack: false, dash: false, special: false } : input.read();
        happen(stepAct(act, asked, STEP));
      }
    }
  }
  // While a blow is being felt, or the play is paused, every puppet holds its pose.
  const still = paused || freeze > 0,
    held = still ? 0 : PACE,
    hero = act.hero,
    centre = camera.snapshot().center.x;

  // The puppets follow the rules.
  const { name, key } = animationOf(hero);
  wukong.play(name, { loop: name === 'idle' || name === 'run' || name === 'fall', key, mix: name.startsWith('attack') ? 0.04 : name === 'dash' ? 0.03 : 0.08 });
  wukong.face(hero.facing);
  wukong.node.x = hero.x;
  wukong.node.y = hero.y;
  // For the moment after a blow in which nothing can hurt him, he flickers.
  wukong.node.alpha = hero.safe > 0 && hero.state === 'move' && Math.floor(clock * 14) % 2 ? 0.45 : 1;
  wukong.speed(held);
  const moving = [wukong];
  posts.forEach(({ puppet }, index) => {
    if (!inView(act.posts[index].x, centre)) return;
    puppet.speed(held);
    moving.push(puppet);
  });
  soldiers.forEach(({ puppet }, index) => {
    const foe = act.foes[index];
    puppet.node.visible = !foe.gone;
    if (foe.gone || !inView(foe.x, centre)) return;
    const shown = foeAnimation(foe);
    puppet.play(shown.name, { loop: shown.name === 'idle' || shown.name === 'walk' || shown.name === 'fly' || shown.name === 'dive', key: shown.key, mix: shown.name === 'attack' || shown.name === 'block' ? 0.03 : 0.08 });
    puppet.face(foe.facing);
    puppet.node.x = foe.x;
    puppet.node.y = foe.y;
    // A fallen soldier fades from the cloth as he is cleared away.
    puppet.node.alpha = foe.state === 'down' ? Math.max(0, Math.min(1, (1.3 - foe.time) / 0.5)) : 1;
    puppet.speed(held);
    moving.push(puppet);
  });
  // The clones: each puppet of the crowd shows one of them, as many as the stage is drawn fast enough to carry.
  warm(2);
  let shown = 0;
  for (let index = 0; index < crowd.length; index++) {
    const puppet = crowd[index],
      clone = act.clones[index],
      visible = !!clone && out(clone) && index < carried;
    puppet.node.visible = visible;
    if (!visible) continue;
    shown++;
    const doing = cloneAnimation(clone);
    puppet.play(doing.name, { loop: doing.loop, key: doing.key, mix: 0.05 });
    puppet.face(clone.facing);
    puppet.node.x = clone.x;
    puppet.node.y = clone.y;
    puppet.speed(held);
    if (inView(clone.x, centre)) moving.push(puppet);
  }

  /** So many a second, as how many for this frame, whatever the frame's length. */
  const some = rate => Math.floor(rate * dt) + (Math.random() < (rate * dt) % 1 ? 1 : 0);
  // Nezha: what he is doing, with his rage and the ring in his hand each shown or put away on a track of its own.
  const boss = act.boss,
    met = !!boss && present(boss),
    here = met && boss.kind === 'nezha';
  nezha.node.visible = here;
  ringShown.visible = here && !!boss.ring;
  // Laozi; his snare in the air; the staff it took, in flight and then standing where it fell; and his furnace:
  // two walls of fire, and what falls between them, shown on the floor before it comes.
  const old = met && boss.kind === 'laozi';
  const walls = old ? furnaceWalls(boss) : null;
  wallLights.forEach((node, i) => {
    node.visible = !!walls;
    if (walls) {
      node.x = i ? walls.right : walls.left - LAOZI.furnace.wall;
      node.y = boss.y;
      node.alpha = 0.88 + 0.09 * Math.sin(clock * 9 + i);
    }
  });
  dropLights.forEach((node, i) => {
    const drop = walls && boss.drops[i];
    node.visible = !!drop && drop.warn > 0;
    if (node.visible) {
      node.x = drop.x;
      node.y = boss.y;
      node.alpha = 0.68 + 0.26 * Math.sin(clock * 18);
    }
  });
  sage.node.visible = old && boss.state !== 'furnace';
  if (met && boss.kind !== 'nezha') ringShown.visible = !!boss.ring;
  staffShown.visible = old && !!boss.staff;
  wukong.layer(1, act.hero.bare ? 'bare' : 'held', 0);
  if (old) {
    const shown = laoziAnimation(boss);
    sage.play(shown.name, { loop: shown.loop, key: shown.key, mix: boss.state === 'attack' ? 0.03 : 0.1 });
    sage.face(boss.facing);
    sage.node.x = boss.x;
    sage.node.y = boss.y - boss.rise;
    sage.node.alpha = boss.state === 'yield' ? Math.max(0, Math.min(1, (LAOZI.yield - boss.time) / 0.5)) : 1;
    sage.speed(held);
    if (sage.node.visible) moving.push(sage);
    if (boss.ring) ((ringShown.x = boss.ring.x), (ringShown.y = boss.ring.y), (ringShown.rotation = (ringShown.rotation + (still ? 0 : dt * 1100)) % 360));
    if (boss.staff) {
      // Flung, it turns end over end along an arc; landed, it stands in the floor.
      const flown = 1 - Math.max(0, boss.staff.wait) / LAOZI.staff.flight;
      staffShown.x = boss.staff.from.x + (boss.staff.x - boss.staff.from.x) * flown;
      staffShown.y = boss.staff.from.y + (boss.staff.y - boss.staff.from.y) * flown - 220 * flown * (1 - flown);
      staffShown.rotation = flown < 1 ? flown * 720 : 8;
    }
    if (walls && !still) {
      // A few sparks give the continuous light movement without filling the emitter.
      for (const x of [walls.left - 5, walls.right + 5])
        if (inView(x, centre)) burst(flames, x, boss.y - Math.random() * 380, some(38));
      for (const drop of boss.drops)
        if (drop.warn <= 0) burst(flames, drop.x, drop.y - 20, some(75));
      const left = Math.ceil(LAOZI.furnace.seconds - boss.time);
      if (left !== told.left && left > 0 && left < LAOZI.furnace.seconds) ((told.left = left), notice(WORDS[lang].shut(left)));
    }
  }
  // Out of the furnace his eyes burn.
  if (act.keen && !still) burst(sparks, act.hero.x + act.hero.facing * 10, act.hero.y - 96, some(26));
  // Erlang: himself or the hawk, whichever he is; grown as he has grown; and his hound when it shows itself.
  const god = met && boss.kind === 'erlang';
  erlang.node.visible = god && boss.form === 'man';
  hawk.node.visible = god && boss.form === 'hawk';
  hound.node.visible = false;
  if (god) {
    const shown = erlangAnimation(boss),
      puppet = boss.form === 'man' ? erlang : hawk;
    // He is drawn a soldier's size, and stands a third taller; grown, as much again as the rules say.
    erlang.scale(1.3 * boss.size);
    puppet.play(shown.name, { loop: shown.loop, key: shown.key, mix: boss.state === 'attack' ? 0.03 : 0.1 });
    puppet.face(boss.facing);
    puppet.node.x = boss.x;
    puppet.node.y = boss.y - boss.rise;
    puppet.node.alpha = boss.state === 'yield' ? Math.max(0, Math.min(1, (ERLANG.yield - boss.time) / 0.5)) : 1;
    puppet.speed(held);
    moving.push(puppet);
    const running = houndAnimation(boss.hound);
    if (running) {
      hound.node.visible = true;
      hound.play(running.name, { loop: running.loop, key: running.key, mix: 0.05 });
      hound.face(boss.hound.facing);
      hound.node.x = boss.hound.x;
      hound.node.y = boss.hound.y;
      hound.speed(held);
      moving.push(hound);
    }
    // The waves his landing sends along the ground are dust thrown up, with sparks in it.
    if (!still) for (const wave of boss.waves) (burst(dust, wave.x, boss.y - 6, some(150)), burst(sparks, wave.x, boss.y - 18, some(70)));
  }
  if (here) {
    const shown = bossAnimation(boss);
    nezha.play(shown.name, { loop: shown.loop, key: shown.key, mix: boss.state === 'attack' ? 0.03 : 0.1 });
    nezha.layer(1, boss.phase === 2 && boss.state !== 'flee' ? 'wrath' : 'calm', 0.5);
    nezha.layer(2, boss.ring ? 'bare' : 'held', 0);
    nezha.face(boss.facing);
    nezha.node.x = boss.x;
    nezha.node.y = boss.y - boss.rise;
    nezha.node.alpha = boss.state === 'flee' ? Math.max(0, Math.min(1, (BOSS.flee - boss.time) / 0.4)) : 1;
    nezha.speed(held);
    moving.push(nezha);
    if (boss.ring) {
      ringShown.x = boss.ring.x;
      ringShown.y = boss.ring.y;
      ringShown.rotation = (ringShown.rotation + (still ? 0 : dt * 1100)) % 360;
    }
    if (!still) {
      // His wheels burn once he is angered, and harder as he rides them; the ground burns where they went.
      const riding = boss.state === 'attack' && boss.move === 'charge';
      if (boss.phase === 2 || riding) burst(flames, boss.x - boss.facing * 8, boss.y - boss.rise - 10, some(riding ? 240 : 50));
      for (const fire of boss.fires) {
        const span = Math.abs(fire.to - fire.from);
        for (let n = some(span * 0.24); n > 0; n--) burst(flames, Math.min(fire.from, fire.to) + Math.random() * span, boss.y - 4, 1);
      }
    }
  }
  const before = performance.now();
  if (tick) {
    for (const puppet of moving) puppet.advance(tick);
    tick = undefined;
  }
  measure(shown, moving, performance.now() - before);

  // The palace's fires. A grate sputters before its turn and stands alight in it; a furnace knocked over lies on
  // its side with its fire along the floor; a fan's wind is dust blown the way it blows, and what it sends along
  // the floor is a tongue of flame.
  act.vents.forEach((vent, i) => {
    const { grate, notch, flame: shown } = ventsShown[i];
    const near = inView(vent.x, centre), alight = vent.state === 'on';
    notch.visible = near && vent.state === 'warn';
    if (grateInk) {
      const heat = near ? ventHeat(vent, act.time, play.reducedMotion) : 0;
      grate.material = heat > 0 ? grateInk : null;
      if (heat > 0) grate.setShaderParameter('heat', heat);
    }
    shown.visible = near && alight;
    if (shown.visible) {
      shown.scaleY = 0.94 + 0.08 * Math.sin(clock * 15 + i);
      shown.alpha = 0.83 + 0.12 * Math.sin(clock * 11 + i);
    }
    if (still || !near || (!alight && vent.state !== 'warn')) return;
    burst(flames, vent.x + (Math.random() - 0.5) * 20, vent.y - 8 - (alight ? Math.random() * 90 : 0), some(alight ? 64 : 24));
  });
  if (!still) {
    // Each burst rebuilds the emitter mesh. Emit the frame's embers in groups across the spill.
    for (const furnace of act.furnaces) {
      if (furnace.life <= 0) continue;
      for (let band = 0; band < 3; band++) {
        const offset = (band + Math.random()) * FURNACE.spill / 3;
        burst(flames, furnace.x + furnace.side * offset, furnace.y - 4, some(FURNACE.spill / 6));
      }
    }
    for (const foe of act.foes)
      if (foe.gust > 0) burst(dust, foe.x + foe.facing * (30 + Math.random() * FOES.fanner.gust.reach), foe.y - 16 - Math.random() * 80, some(90));
    for (const arrow of act.arrows) if (arrow.kind === 'ember') (burst(flames, arrow.x, arrow.y + 8, some(160)), burst(sparks, arrow.x, arrow.y, some(30)));
  }
  act.furnaces.forEach((furnace, index) => {
    const shown = furnacesShown[index],
      lying = furnace.state === 'tipped' ? furnace.side * 84 : 0;
    shown.rotation += (lying - shown.rotation) * Math.min(1, dt * 14);
    // On its side it rests on its belly, not on the point it was turned about.
    shown.y = furnace.y - (Math.abs(shown.rotation) / 84) * 36;
  });
  // Pills: a picture for each, turning as it flies and winking as it lies lit.
  for (const pill of act.pills) {
    let shown = pills.get(pill);
    if (!shown) {
      shown = flights.addChild(new Bitmap(art.pill));
      shown.scaleX = shown.scaleY = 20 / shown.naturalWidth;
      shown.anchorOffsetX = shown.naturalWidth / 2;
      shown.anchorOffsetY = shown.naturalHeight / 2;
      pills.set(pill, shown);
    }
    shown.x = pill.x;
    shown.y = pill.y;
    shown.rotation = pill.state === 'fly' ? pill.time * 900 : 0;
    shown.alpha = pill.state === 'fuse' && Math.floor(pill.time * 18) % 2 ? 0.4 : 1;
  }
  for (const [pill, shown] of pills)
    if (!act.pills.includes(pill)) {
      shown.dispose();
      pills.delete(pill);
    }
  // Arrows: a picture for each one in the air, turned the way it flies.
  for (const arrow of act.arrows) {
    if (arrow.kind === 'ember') continue;
    let shown = arrows.get(arrow);
    if (!shown) {
      shown = flights.addChild(new Bitmap(art.arrow));
      shown.scaleX = shown.scaleY = 46 / shown.naturalWidth;
      shown.anchorOffsetX = shown.naturalWidth / 2;
      shown.anchorOffsetY = shown.naturalHeight / 2;
      arrows.set(arrow, shown);
    }
    // The reflected projectile keeps its original bitmap and anchor.
    shown.rotation = (Math.atan2(arrow.vy, arrow.vx) * 180) / Math.PI;
    if(arrow.returning){
      shown.scaleX=58/shown.naturalWidth;
      shown.scaleY=66/shown.naturalWidth;
    }
    shown.x = arrow.x;
    shown.y = arrow.y;
  }
  for (const [arrow, shown] of arrows)
    if (!act.arrows.includes(arrow)) {
      shown.dispose();
      arrows.delete(arrow);
    }
  act.checkpoints.forEach((point, index) => (pennants[index].alpha = point.reached ? 1 : 0.4));
  // Peaches: one on its bough stirs a little; one that has been eaten is gone.
  act.peaches.forEach((peach, index) => {
    const shown = peachesShown[index];
    shown.visible = peach.state !== 'eaten';
    shown.x = peach.x;
    shown.y = peach.y;
    shown.rotation = peach.state === 'hung' ? Math.sin(clock * 1.7 + index * 2) * 7 : 0;
  });

  for (const made of [sparks, straw, dust, flames]) made.update(still ? 0 : dt);
  if (!paused) for (const mark of Object.values(contactMarks)) {
    if (mark.left <= 0) continue;
    mark.left = Math.max(0, mark.left - dt);
    const remaining = mark.left / mark.duration, travel = 1 - remaining * remaining;
    mark.node.alpha = Math.min(1, 1.7 * remaining);
    mark.node.visible = mark.left > 0;
    // Only the little contact pieces travel. The swing silhouette stays put.
    if (mark.dx !== undefined) {
      mark.node.x = Math.round(mark.x + mark.dx * mark.side * travel);
      mark.node.y = Math.round(mark.y + mark.dy * travel);
    }
  }
  for (const wisp of wisps) {
    wisp.bitmap.x += wisp.speed * (paused ? 0 : dt);
    if (wisp.bitmap.x > level.width) wisp.bitmap.x = -160;
    else if (wisp.bitmap.x < -160) wisp.bitmap.x = level.width;
  }
  lead += (hero.facing * 90 - lead) * Math.min(1, dt * 3);
  if (zoomBack > 0 && (zoomBack -= dt) <= 0) camera.zoomTo(1, 0.35);
  camera.update(paused ? 0 : dt);
  // A shake that has all but died away can leave the stage moved or turned by a number too small to be told
  // from nothing, and the renderer refuses a frame with such a number in it. What is that small is made nothing.
  for (const node of [world, far, drift]) for (const key of ['x', 'y', 'rotation']) if (node[key] !== 0 && Math.abs(node[key]) < 1e-6) node[key] = 0;
  // Two slow waves and a quick one make a flame's unevenness.
  // Shut in the furnace the whole cloth darkens and shudders with the fire; breaking out of it is a white flash.
  const shutIn = act.boss?.state === 'furnace' ? 0.16 + 0.05 * Math.sin(clock * 11) : 0;
  flash = Math.max(0, flash - dt * 2.4);
  flicker.alpha = 0.05 + 0.02 * Math.sin(clock * 2.3) + 0.012 * Math.sin(clock * 7.9 + 1) + 0.01 * Math.sin(clock * 23.7) + shutIn;
  glare.alpha = flash * 0.85;

  if(state.notice && clock>noticeUntil)state.notice='';
  if (playing && act.state === 'play') {
    const total = Math.floor(act.time);
    const shown = `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
    state.clock=shown;
  }
  if(stats)showStats(moving.length);
  state.stickAxis=input.stickState().shift; state.heldActions=input.heldActions(); ui.refresh();
}

// How fast the stage is being drawn, by the clock on the wall; and, while the clones are out, the line that
// tells how many there are and how many bones are being moved for them all.
let lastFrame = performance.now(),
  frameMs = 16.7,
  poseMs = 0,
  slowFor = 0,
  toldAt = 0,
  carried = TUFT;
function measure(shown, moving, posing) {
  const now = performance.now(),
    took = Math.min(500, now - lastFrame);
  lastFrame = now;
  frameMs += (took - frameMs) * 0.1;
  poseMs += (posing - poseMs) * 0.1;
  if(shown===0){state.crowd=''; return void(slowFor=0);}
  // A stage that cannot carry them all sends some of the hairs back, unless the address asked for every one.
  slowFor = frameMs > 45 && !paused ? slowFor + took : 0;
  if (!keepAll && slowFor > 700 && carried > 20) ((carried = Math.max(20, Math.floor(carried * 0.7))), (slowFor = 0));
  if (now - toldAt < 200) return;
  toldAt = now;
  state.crowd = WORDS[lang].crowd(shown, moving.reduce((sum, puppet) => sum + puppet.bones, 0), Math.round(1000 / frameMs));
}

// ---- Around the play -------------------------------------------------------------------------------------------
const stats=query.has('stats');
let frames = 0,
  since = performance.now(),
  rate = 0;
function showStats(moved) {
  frames++;
  const now = performance.now();
  if (now - since >= 500) (rate = (frames * 1000) / (now - since)), (frames = 0), (since = now);
  state.stats = `${game.backend}  ${rate.toFixed(0)} fps\npuppets moving ${moved} of ${posts.length + soldiers.length + 2 + crowd.length}, posed in ${poseMs.toFixed(1)} ms\n${animationOf(act.hero).name}  x ${act.hero.x.toFixed(0)}  y ${act.hero.y.toFixed(0)}`;
}

function pause(value = !paused) {
  if (!playing || act.state !== 'play') return;
  paused = value;
  input.clear();
  sound.dim(paused);
  state.paused=paused; state.stickAxis=0; state.heldActions={}; ui.refresh();
  if (!paused) canvas.focus();
}
function playPauseCue() {
  const wasPaused = paused;
  pause();
  if (paused !== wasPaused) sound.play(paused ? 'cancel' : 'confirm', { volume: 0.57 });
}
addEventListener('keydown',event=>{if(staged && playing && act.state==='play' && !event.repeat && (event.code==='KeyP'||event.code==='Escape')){event.preventDefault(); playPauseCue();}},true);
addEventListener('blur', () => pause(true));
// Device recovery rebuilds the stage. Keep the act paused until the player
// can see the cloth and deliberately resumes, even across a second loss.
const suspendAct = () => pause(true);
canvas.addEventListener('webglcontextlost', suspendAct);
scope.use({ dispose: () => canvas.removeEventListener('webglcontextlost', suspendAct) });


/** Puts the act back to its beginning. */
function again(solo = act.solo) {
  input.clear();
  paused = false;
  state.paused=false; state.notice=''; state.clock='0:00'; state.crowd=''; state.stickAxis=0; state.heldActions={};
  sound.court(false);
  sound.dim(false);
  if (playing) sound.score(onStage);
  act = createAct(level, { from, clones: TUFT, solo });
  for (const shown of [...arrows.values(), ...pills.values()]) shown.dispose();
  arrows.clear();
  pills.clear();
  for (const shown of furnacesShown) shown.rotation = 0;
  for (const mark of Object.values(contactMarks)) {
    mark.left = 0;
    mark.node.visible = false;
  }
  freeze = carry = lead = 0;
  camera.zoomTo(1, 0);
  camera.lookAt(act.hero.x, STAGE.height / 2);
  camera.follow(aim, { smoothing: 0.1 });
  showResult();
  showCombo(false);
  showCount();
  canvas.focus();
}
function replay() {
  again();
  if (act.solo) notice(trialWords[lang].start(TRIAL_GOALS[onStage]));
  sound.play('confirm',{volume:0.69}); ui.refresh();
}

/** Sets the stage for an act: from its beginning, or (the first act) from the court before the gate. */
function setAct(name, where, solo = false) {
  from = where;
  if (name !== onStage) {
    undress();
    onStage = name;
    level = levels[name];
    mapSource = maps[name];
    act = createAct(level, { from, clones: TUFT, solo });
    dress();
    camera.setBounds({ x: 0, y: 0, width: level.width, height: STAGE.height });
  }
  again(solo);
}
function nextAct() { const name=ACTS[ACTS.indexOf(onStage)+1]; if(!name)return; setAct(name); notice(WORDS[lang].titles[onStage]); sound.play('confirm',{volume:0.75}); ui.refresh(); }
const [openingAct,openingFrom]=[onStage,from]; state.openingAct=openingAct; state.openingFrom=openingFrom;
filled(); state.progress=1;
// Present the loaded cloth behind the opaque playbill before enabling Begin.
// Render initialization therefore stays in loading, not on the player's first tap.
play.world.visible=true;
await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
play.world.visible=false;
globalThis.egretLaunch?.stage('ui');
staged=true; state.ready=true; speak();
try {
  await ui.playbillReady();
  play.invalidate();
  globalThis.egretLaunch?.ready();
} catch (cause) { fail(cause); throw cause; }
// Let the playbill accept input before warming the derived clone page.
if (!query.has('liveClones')) {
  const monkey = puppetOf('wukong');
  requestAnimationFrame(() => {
    if (scope.state !== 'open') return;
    prepareClones(engine, scope, monkey).then(cache => { monkey.cache = cache; })
      .catch(cause => console.warn('Using live clone meshes', cause));
  });
}
/** Raises the curtain while retaining the rules and original sound cues. */
function raise(name=openingAct,where,solo=false) {
  if(name!==onStage||where!==from||solo!==act.solo||act.result)setAct(name,where,solo);
  playing=true; play.world.visible=true; state.screen='play'; state.result=null; state.paused=false;
  lastFrame=performance.now();
  input.clear(); showCount(); ui.refresh(); sound.score(onStage);
  sound.begin().then(()=>{if(playing&&onStage===name)sound.play('gong',{volume:0.83});}); canvas.focus({preventScroll:true});
}
function playbill() {
  playing=false; play.world.visible=false; sound.play('cancel',{volume:0.64}); sound.score();
  setAct(openingAct,openingFrom); state.screen='title'; ui.refresh(); canvas.focus({preventScroll:true});
}
const clientRect=name=>{
  const r=ui.rect(name==='move-stick'?'stick':name==='dash'?'dodge':name); if(!r)return null;
  const b=canvas.getBoundingClientRect(), screen=play.screen;
  return {x:b.x+r.x*b.width/screen.width,y:b.y+r.y*b.height/screen.height,width:r.width*b.width/screen.width,height:r.height*b.height/screen.height};
};
// What a check reads; the play does not need it.
globalThis.__lantern = {
  get act() {
    return act;
  },
  get hero() {
    return act.hero;
  },
  get playing() {
    return playing;
  },
  backend: game.backend,
  camera: () => camera.snapshot(),
  begin:where=>where==='nezha'?raise('act1','boss'):where==='act2'?raise('act2'):where==='erlang'?raise('act2','boss'):where==='act3'?raise('act3'):where==='laozi'?raise('act3','boss'):raise(openingAct,openingFrom),
  get ready(){return state.ready;}, get paused(){return paused;},
  ui:{tester,rect:clientRect,clientRect,buttons:()=>ui.buttons?.()??[],snapshot:()=>structuredClone(state),stickState:()=>input.stickState()},
  get stage() {
    return onStage;
  },
  next:nextAct,
  get boss() {
    return act.boss;
  },
  crowd: () => ({ made: crowd.length, carried, frameMs, poseMs, cache: !!puppetOf('wukong').cache }),
  tap: action => input.tap(action),
  hold: (action, down) => input.hold(action, down),
  sounds: () => sound.ready,
  soundState: () => sound.state(),
  get renderRecoveries() { return game?.loop.snapshot().recoveredRenderFailures ?? 0; },
  pause,
  again,
  health: TUNE.health
};
