import { AnimationMixer3D, Scene3D, createDirectionalLight3D, createHemisphereLight3D, createPerspectiveCamera3D } from '@egret/engine/world3d';
import { createWorldRenderer } from './jyx2/scene/world3d-renderer.mjs';
import { battleModelGroups } from './jyx2/actors/battle-models.mjs';
import { loadDreamActor, dreamActorKey } from './jyx2/actors/dream-loader.mjs';
import { createBattleCharacterArt } from './jyx2/scene/native-battle-character-art.mjs';
import { dreamRole } from './jyx2/actors/dream-roles.mjs';

const byId = id => document.getElementById(id);
const canvas = document.querySelector('canvas');
const actor = byId('actor'), clip = byId('clip'), seek = byId('seek'), zoom = byId('zoom');
const message = byId('message'), clock = byId('clock');
const query = new URL(location.href);
let en = query.searchParams.get('lang') === 'en';
const words = {
  title: ['江湖群像', 'The Cast'], back: ['返回遊戲', 'Back to game'], hint: ['拖曳轉身 · 滾輪或雙指縮放', 'Drag to rotate · Scroll or pinch to zoom'],
  choose: ['選擇角色', 'Choose a character'], prev: ['上一位', 'Previous character'], next: ['下一位', 'Next character'],
  motion: ['身法', 'Action'], pause: ['暫停', 'Pause'], play: ['播放', 'Play'], seek: ['動作進度', 'Action position'],
  turn: ['轉身', 'Turn'], detail: ['近觀', 'Portrait'], full: ['全身', 'Full view'], reset: ['復位', 'Reset'],
  zoom: ['縮放', 'Zoom'], out: ['拉遠', 'Zoom out'], in: ['拉近', 'Zoom in'],
  idle: ['靜立', 'Idle'], walk: ['行走', 'Walk'], attack: ['出招', 'Strike'], special: ['絕招', 'Special'],
  guard: ['守勢', 'Guard'], hit: ['受擊', 'Impact'], dodge: ['閃避', 'Dodge'], defeat: ['落敗', 'Defeat'],
  sit: ['坐姿', 'Seated'], wake: ['醒來', 'Wake'], inspect: ['端詳', 'Inspect'], look: ['張望', 'Look around'],
  injured: ['負傷', 'Injured'], address: ['招呼', 'Greet'], appear: ['登場', 'Arrive'],
  story: ['江湖人物', 'Characters'], troop: ['門派群俠', 'Schools'], beasts: ['五獸', 'Five beasts'], home: ['居所', 'Residence'],
  inn: ['客棧', 'Inn'], battle: ['擂臺', 'Arena'], loading: ['展卷中…', 'Loading…'],
  failed: ['人物未能載入，請切換角色或重新整理。','Could not load this model. Choose another or reload.'],
  context: ['無法顯示 3D 畫面，請檢查 WebGL 2 支援。','View unavailable. Check WebGL 2 support.'],
};
const t = key => words[key]?.[en ? 1 : 0] ?? key;
const beastNames = [['巨蟒','Python'],['大雪怪','Yeti'],['大鱷魚','Crocodile'],['大蜘蛛','Spider'],['蟒牯朱蛤','Crimson toad']];
// Frame the longer snouts in front of the skull joint. A crouching animal
// fills the lens much sooner than a standing figure at the same zoom.
const beastPortraits = {
  'troop-98': { zoom: 180, lead: .14 },
  'troop-99': { zoom: 225, lead: .18 },
  'troop-100': { zoom: 190, lead: .15 },
  'troop-101': { zoom: 203, lead: .055 },
  'troop-102': { zoom: 148, lead: .19 },
};
const groups = ['story', 'inn', 'troop', 'beasts', 'home', 'battle'];
const armory = createBattleCharacterArt();
// Battle appearances plus the non-combat keys used at home, in inns and on maps.
// Keep the two different source routes for the player and portrait 76 available.
const cast = [...battleModelGroups.map(([path]) => dreamActorKey(path)), 'actors/story-73','actors/story-74','actors/story-76',
  'home3d-actors/0','home3d-actors/doll','inn3d-actors/guest',
  'inn3d-actors/staff','inn3d-actors/weixiaobao'].map(key => {
  const role = dreamRole(key);
  const [folder, id] = key.split('/');
  const beast = beastNames[Number(id.split('-')[1]) - 98];
  const group = beast ? 'beasts' : folder.startsWith('home') ? 'home' : folder.startsWith('inn') && !/^\d+$/.test(id) ? 'inn'
    : id.startsWith('troop') ? 'troop' : id.startsWith('battle') ? 'battle' : 'story';
  const name = () => role?.name ?? (beast ?? ['軟體娃娃','Cloth doll'])[en ? 1 : 0];
  return { key, role, group, name, portrait: beastPortraits[id], order: Number(role?.id ?? id.split('-')[1]) || 0 };
}).sort((a,b) => groups.indexOf(a.group) - groups.indexOf(b.group) || a.order - b.order);

const scene = new Scene3D();
const camera = createPerspectiveCamera3D({ fov: 28, near: 0.015, far: 40, aspect: 1 });
scene.addChild(createHemisphereLight3D({ color: 0xcbe7fc, groundColor: 0xd8b89b, intensity: .5 }));
scene.addChild(createDirectionalLight3D({ color: 0xffe5c8, intensity: 1.24 })).setPosition(-5,5,4).lookAt(0,1,0);
scene.addChild(createDirectionalLight3D({ color: 0xb7daed, intensity: .32 })).setPosition(3,2,1).lookAt(0,1,0);
scene.addChild(createDirectionalLight3D({ color: 0xffdeab, intensity: .83 })).setPosition(3.6,3,-3).lookAt(0,1,0);
let renderer, current, action, ticket = 0, frame = 0, last = 0;
let paused = matchMedia('(prefers-reduced-motion: reduce)').matches, lost = false, closed = false;
let index = Math.max(0, cast.findIndex(entry => entry.key === query.searchParams.get('actor')));
let yaw, pitch, shift = 0;
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const focus = new Float32Array(3);
const fov = Math.tan(camera.fov * Math.PI / 360);
const contacts = new Map();

function notify(key) {
  message.hidden = !key;
  message.dataset.message = key || '';
  message.textContent = key ? t(key) : '';
}

function request() {
  if (!frame && !document.hidden && !lost && !closed && current) frame = requestAnimationFrame(draw);
}
function rest() {
  cancelAnimationFrame(frame);
  last = frame = 0;
}
function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h || !renderer || closed || lost) return;
  renderer.setSize(w,h,Math.min(2.5,Math.max(1.35,devicePixelRatio),Math.sqrt(2700000/(w*h))));
  camera.aspect = w/h;
  camera.updateProjectionMatrix();
  request();
}

function compose() {
  const { width, height, depth, head, beast } = current;
  const fly = action.clip.name === 'appear' ? 1.36 : 0;
  const h = height + fly;
  const view = zoom.valueAsNumber / 100;
  const breadth = beast ? Math.max(width,depth) : Math.max(width,height*.5);
  const armed = current.weapon && action.clip.name.startsWith('attack');
  const reachSpan = armed ? Math.min(3.82,2.85/camera.aspect) : 0;
  const span = Math.max(reachSpan, h * (beast ? 1.28 : 1.25) + (beast ? depth * .52 : 0), breadth * 1.15/camera.aspect);
  const distance = span / (2 * fov * view);
  const close = clamp((1 - 1/view) * (beast ? 2.13 : 1.19), 0, 1);
  const centre = h * (beast ? .44 : .465);
  if (head) head.getWorldPosition(focus);
  else focus.set([0, centre, 0]);
  const x = focus[0] * close, y = centre + (focus[1] - centre) * close + shift*h;
  const z = (focus[2] + (current.entry.portrait?.lead ?? 0)*depth) * close + (armed ? .49*(1-close) : 0);
  const reach = distance * Math.cos(pitch);
  camera.setPosition(x + reach*Math.sin(yaw), y + distance*Math.sin(pitch), z + reach*Math.cos(yaw)).lookAt(x,y,z);
  const shade = byId('shadow');
  shade.style.left = (50 + z*Math.sin(yaw)*view*100/(span*camera.aspect))+'%';
  shade.style.top = (50 + (centre + shift*h)*Math.cos(pitch)*view*100/span) + '%';
  shade.style.opacity = clamp(2 - view,0,1);
}

function draw(now) {
  frame = 0;
  if (document.hidden || lost || closed || !current) return;
  const delta = !paused && last ? Math.min(.06,(now-last)/1000) : 0;
  last = paused ? 0 : now;
  current.mixer.update(delta);
  compose();
  renderer.render(scene,camera);
  seek.value = Math.round(action.time * 1000 / action.clip.duration);
  clock.textContent = action.time.toFixed(2)+' / '+action.clip.duration.toFixed(2)+' s';
  canvas.dataset.calls = String(renderer.info.drawCalls);
  canvas.dataset.skin = current.asset.reserve ? 'reserve' : 'sculpt';
  canvas.dataset.triangles = String(renderer.info.triangles);
  canvas.dataset.actor = current.entry.key;
  canvas.dataset.action = action.clip.name;
  canvas.dataset.frame = String(renderer.info.frame);
  if (!paused) request();
}

function captions() {
  byId('play').textContent = t(paused ? 'play' : 'pause');
  byId('portrait').textContent = t(zoom.valueAsNumber > 137 ? 'full' : 'detail');
  byId('hint').hidden = zoom.valueAsNumber > 137;
}
function pose(name) {
  const chosen = current.asset.animations.find(c => c.name === name) ?? current.asset.animations[0];
  action?.stop();
  action = current.mixer.clipAction(chosen).reset().play();
  action.paused = paused;
  if (paused && chosen.name.startsWith('attack')) action.time = chosen.duration * .46;
  clip.value = chosen.name;
  last = 0;
  request();
}
function describe() {
  const { entry, asset } = current;
  byId('number').textContent = String(index+1).padStart(3,'0')+'  /  '+cast.length;
  byId('category').textContent = t(entry.group);
  canvas.setAttribute('aria-label', entry.name());
  const length = [...entry.name()].reduce((n,c) => n + (c.charCodeAt(0) < 128 ? .56 : 1), 0);
  actor.style.setProperty('--letters', length + .12);
  byId('dyes').replaceChildren(...(entry.role ? ['main','trim','sash'].map(key => {
    const swatch = document.createElement('span');
    swatch.style.backgroundColor = '#'+entry.role[key].toString(16).padStart(6,'0');
    return swatch;
  }) : []));
  clip.replaceChildren(...asset.animations.map(({name}) => new Option(name.startsWith('attack-') ? t('special') : t(name),name)));
  clip.value = action.clip.name;
}
function reset() {
  yaw = current.beast ? -.68 : -.29;
  pitch = current.beast ? .34 : .06;
  zoom.max = current.beast ? Math.round(current.entry.portrait.zoom * 1.46) : 440;
  zoom.value = 100;
  shift = 0;
  captions();
  request();
}
function release() {
  rest();
  if (!current) return;
  action?.stop();
  action = undefined;
  scene.removeChild(current.asset.scene);
  current.asset.dispose();
  current = undefined;
}
async function choose(next) {
  const token = ++ticket;
  index = (next + cast.length) % cast.length;
  const entry = cast[index], previous = clip.value;
  actor.value = entry.key;
  notify('loading');
  let asset;
  try {
    asset = await loadDreamActor(entry.key);
    if (token !== ticket || closed) { asset.dispose(); return; }
    let mesh;
    asset.scene.traverse(node => { if (node.skeleton) mesh = node; });
    const [left,bottom,back,right,top,front] = mesh.geometry.boundingBox;
    const head = mesh.skeleton.bones.find(b => ['Gaze','skull','occiput','cranium','ocelli'].includes(b.name))
      ?? mesh.skeleton.bones.find(b => b.name === 'Head');
    release();
    const weapon = armory.equip(asset.scene, entry.role);
    current = { asset, entry, head, weapon, mixer: new AnimationMixer3D(asset.scene), beast: entry.group === 'beasts',
      width: right-left, height: top-bottom, depth: front-back };
    scene.addChild(asset.scene);
    pose(previous);
    describe();
    reset();
    notify();
    updateUrl();
  } catch (error) {
    if (asset && current?.asset !== asset) asset.dispose();
    if (token === ticket && !closed) { release(); notify('failed'); console.error(error); }
  }
}
function updateUrl() {
  query.searchParams.set('actor',cast[index].key);
  if (en) query.searchParams.set('lang','en'); else query.searchParams.delete('lang');
  // Rapid keyboard selection can exceed the browser's history write quota.
  try { history.replaceState(null,'',query); } catch {}
}
function translate() {
  document.documentElement.lang = en ? 'en' : 'zh-Hant';
  document.title = t('title') + (en ? ' · A Wuxia Dream' : ' · 江湖俠客夢');
  byId('return').href = en ? './?lang=en' : './';
  byId('language').textContent = en ? '繁體中文' : 'English';
  byId('language').lang = en ? 'zh-Hant' : 'en';
  for (const el of document.querySelectorAll('[data-word]')) el.textContent = t(el.dataset.word);
  for (const el of document.querySelectorAll('[data-label]')) el.setAttribute('aria-label',t(el.dataset.label));
  actor.replaceChildren(...groups.map(group => {
    const opt = document.createElement('optgroup');
    opt.label = t(group);
    for (const entry of cast) if (entry.group === group) opt.append(new Option(entry.name(),entry.key));
    return opt;
  }));
  actor.value = cast[index].key;
  if (current) describe();
  captions();
  if (message.dataset.message) notify(message.dataset.message);
}
function pause(value) {
  paused = value;
  if (action) action.paused = value;
  last = 0;
  captions();
  request();
}
function magnify(value) {
  zoom.value = value;
  shift = 0;
  captions();
  request();
}
function drag(dx,dy) {
  yaw -= dx * 6 / canvas.clientWidth;
  if (zoom.valueAsNumber > 140) shift = clamp(shift + dy*110/(canvas.clientHeight*zoom.valueAsNumber),-.95,.25);
  else pitch = clamp(pitch+dy*2/canvas.clientHeight,-.44,1.05);
  request();
}
const distance = ([a,b]) => Math.hypot(a.x-b.x,a.y-b.y);
canvas.onpointerdown = event => {
  if (event.button || contacts.size >= 2) return;
  canvas.setPointerCapture(event.pointerId);
  contacts.set(event.pointerId,{x:event.clientX,y:event.clientY});
};
canvas.onpointermove = event => {
  const id = event.pointerId, prev = contacts.get(id);
  if (!prev) return;
  const before = contacts.size === 2 ? distance([...contacts.values()]) : 0;
  contacts.set(id,{x:event.clientX,y:event.clientY});
  if (contacts.size === 1) drag(event.clientX-prev.x,event.clientY-prev.y);
  else if (before > 1) magnify(zoom.valueAsNumber * distance([...contacts.values()])/before);
};
canvas.onpointercancel = canvas.onlostpointercapture = canvas.onpointerup = event => contacts.delete(event.pointerId);
canvas.addEventListener('wheel', event => {
  event.preventDefault();
  magnify(zoom.valueAsNumber * Math.exp(-event.deltaY * (event.deltaMode ? .045 : .0016)));
}, { passive:false });
canvas.onkeydown = event => {
  const command = {ArrowLeft:()=>drag(-26,0), ArrowRight:()=>drag(26,0), ArrowUp:()=>drag(0,-16),
    ArrowDown:()=>drag(0,16), ' ':()=>pause(!paused), Home:()=>reset()}[event.key];
  if (command && current) { event.preventDefault(); command(); }
};
actor.onchange = () => choose(cast.findIndex(entry => entry.key === actor.value));
clip.onchange = () => { if (current) pose(clip.value); };
byId('prev').onclick = () => choose(index-1);
byId('next').onclick = () => choose(index+1);
byId('language').onclick = () => { en = !en; translate(); updateUrl(); };
byId('play').onclick = () => pause(!paused);
byId('reverse').onclick = () => { yaw += Math.PI; request(); };
byId('portrait').onclick = () => magnify(zoom.valueAsNumber > 137 ? 100 : cast[index].portrait?.zoom ?? 285);
byId('reset').onclick = () => { if (current) reset(); };
byId('minus').onclick = () => magnify(zoom.valueAsNumber-25);
byId('plus').onclick = () => magnify(zoom.valueAsNumber+25);
zoom.oninput = () => magnify(zoom.valueAsNumber);
seek.oninput = () => {
  if (!action) return;
  pause(true);
  action.time = action.clip.duration * seek.valueAsNumber / 1000;
};
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { contacts.clear(); rest(); }
  else request();
});
const size = new ResizeObserver(resize);
addEventListener('pagehide', event => {
  rest();
  if (event.persisted) return;
  closed = true;
  ticket++;
  size.disconnect();
  release();
  armory.dispose();
  renderer?.dispose();
});
addEventListener('pageshow',resize);
translate();
try {
  renderer = createWorldRenderer({ canvas, alpha:true, toneMapping:'none', shadows:false, powerPreference:'low-power',
    onContextLost() { lost = true; rest(); notify('context'); },
    onContextRestored() { lost = false; resize(); notify(); request(); } });
  size.observe(canvas);
  resize();
  void choose(index);
} catch (error) { notify('context'); console.error(error); }
