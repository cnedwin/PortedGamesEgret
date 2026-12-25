// Native Egret 2D: shared painted atlas, foot-sorted actors and bounded effects.
// Event clocks animate presentation only. Simulation owns every hit and move.
import { Bitmap, Mesh2D, DisplayObjectContainer, Sprite, createSharedGeometry2D, createSharedMaterial2D } from '@egret/engine';
import { MAPS } from './sim/data.mjs';
import { buildArt } from './art/paint.mjs';
import { PROFESSIONS } from './sim/arsenal.mjs';
import { advanceStride, actionSample, skeleton, point, weaponPose, footTrack } from './art/motion.mjs';
import { bindSkin } from './art/skin.mjs';
import { fallPose } from './art/effects.mjs';
import { imminentStrike, prepareSeal } from './art/danger-seal.mjs';
import { traceCapsuleCross } from './art/forecast-geometry.mjs';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const degrees = angle => angle * 180 / Math.PI;
const damageLift = age => (1 - Math.exp(-age * 7)) * 34;
// The vertical gap between two floating numbers decreases monotonically
// toward their starting gap. Check both endpoints before sharing a column.
export function damagePosition(live, x, y, length, direction, left, right) {
  const radius = Math.ceil((14 * length + 3) * .585) + 2;
  const origin = clamp(x + direction * 45, left, right);
  // Each living number blocks at most four rows (height plus remaining lift).
  for (let row = 0; row <= live.length * 4; row++) {
    const base = y - 84 + row * 32;
    for (const lane of [0, 1, -1]) {
      const pos = clamp(origin + lane * direction * (radius * 2 + 3), left, right);
      if (live.every(other => Math.abs(other.x - pos) >= other.radius + radius ||
        other.y <= base - 32 || other.y - damageLift(other.age) >= base + 32)) {
        return { x: pos, y: base, radius, age: 0 };
      }
    }
  }
  return { x: origin, y: y - 84, radius, age: 0 };
}
// A short browser viewport can be wider than the entire training ground.
// Hit testing and presentation both read the resulting camera transform.
export function sceneZoom(width, height, map) {
  const normal = width < 700 ? .92 : width > 1400 ? 1.12 : 1.04;
  return Math.max(normal, (width + 2) / map.width, (height + 2) / map.height);
}

// Let the painted field recede under the portrait HUD at both map edges.
// The strip borrows the ground texture. It never expands the walkable area.
function fieldEdge(map, bottom) {
  const {width:w,height:h}=map;
  const edge=bottom ? h : 0;
  const sign=bottom ? 1 : -1;
  const mid=edge+sign*h*.093, far=edge+sign*h*.46;
  const v=bottom ? 1 : 0, seam=v-sign*.072, inside=v-sign*.21;
  const shade=[.32,.36,.38,1], dim=[.035,.08,.09,1];
  return createSharedGeometry2D({
    positions:new Float32Array([0,edge,w,edge,0,mid,w,mid,0,far,w,far]),
    uvs:new Float32Array([0,v,1,v,0,seam,1,seam,0,inside,1,inside]),
    lightColors:new Float32Array([1,1,1,1,1,1,1,1,...shade,...shade,...dim,...dim]),
    darkColors:new Float32Array(18),
    indices:new Uint16Array(bottom ? [0,1,2,2,1,3,2,3,4,4,3,5] : [0,2,1,2,3,1,2,4,3,4,5,3])
  });
}

export function cameraLimits(width,height,map,zoom) {
  const span=height/zoom;
  const portrait=height>width;
  return {top:portrait ? -span*.435 : 0, bottom:map.height-span*(portrait ? .714 : 1)};
}
export function pulseProgress(cast) {
  if (cast.pulses <= 0) return null;
  const duration = cast.pulseIndex > 0 ? cast.interval : cast.total;
  return clamp(1 - cast.remaining / Math.max(.01, duration), 0, 1);
}
const HURT = createSharedMaterial2D({ light: [1, 1, 1, 1], dark: [.5, .16, .1] });
const WHITE = createSharedMaterial2D({ light: [1, 1, 1, 1], dark: [.48, .39, .24] });
const GOLD = createSharedMaterial2D({ light: [1, .95, .76, 1], dark: [.12, .065, .01] });
const JADE = createSharedMaterial2D({ light: [.81, 1, .93, 1], dark: [.015, .065, .05] });
const CINNABAR = createSharedMaterial2D({ light: [1, .62, .36, 1], dark: [.18, .035, .015] });
const GOLD_LIGHT = createSharedMaterial2D({ light: [1, .9, .62, 1], blend: 'screen' });
const JADE_LIGHT = createSharedMaterial2D({ light: [.68, 1, .85, 1], blend: 'screen' });
const TEAL_LIGHT = createSharedMaterial2D({ light: [.12, .86, 1, 1], dark: [.01, .18, .3], blend: 'screen' });
const FX_LIMIT = 76;

// Keep non-depth decorations ahead of the sorted sprites. Working from the
// back preserves the settled suffix, so a stable order writes no tree edges.
export function commitDepthOrder(lane, depth) {
  const first = lane.numChildren - depth.length;
  for (let i = depth.length - 1; i >= 0; i--) {
    const index = first + i, node = depth[i].node;
    if (lane.getChildAt(index) !== node) lane.setChildIndex(node, index);
  }
}

const FX_FALLBACKS = {
  'fx-cut': 'slash', 'fx-impact': 'impact', 'fx-spark': 'impact', 'fx-splinter': 'dust',
  'fx-brush': 'dust', 'fx-dust': 'dust', 'fx-ringtrail': 'ring', 'fx-ringreturn': 'ring',
  'fx-sigil': 'level', 'fx-talisman': 'seal', 'fx-glow': 'impact',
  'fx-flare': 'impact', 'fx-streak': 'slash', 'fx-shock': 'level'
};

export async function createView(game, scope, { width = 1280, height = 720, reducedMotion = false, onProgress, onFootstep } = {}) {
  const [art, sealInk] = await Promise.all([
    buildArt(game, scope, MAPS, { onProgress }), prepareSeal(game, scope)
  ]);
  const use = object => scope.use(object);
  const container = parent => parent.addChild(use(new DisplayObjectContainer()));
  const root = use(new DisplayObjectContainer()), world = container(root);
  const groundLane = container(world), underLane = container(world), depthLane = container(world), fxLane = container(world);
  const warning = underLane.addChild(use(new Sprite())), pathLine = underLane.addChild(use(new Sprite()));
  const warningOutline = fxLane.addChild(use(new Sprite()));
  // Brackets sit above roofs, outside the hero. Even an unshaded, still pair marks danger.
  const seal = fxLane.addChild(use(new Sprite()));
  seal.material = sealInk;
  seal.visible = false;
  for (const side of [-1, 1]) {
    seal.graphics.lineStyle(2, 0xffd89a).beginFill(0xc63722, .96)
      .moveTo(38*side, -8).lineTo(26*side, 0).lineTo(38*side, 8)
      .lineTo(35*side, 0).lineTo(38*side, -8).endFill();
  }
  const tideRoute = fxLane.addChild(use(new Sprite()));
  const beacon = fxLane.addChild(use(new Sprite()));
  for (const [weight,color] of [[6,0x112b2c],[3,0x9ef8e0]]) {
    beacon.graphics.lineStyle(weight,color,1).moveTo(-11,-5).lineTo(0,2).lineTo(11,-5).lineStyle(0);
  }
  const camera = { x: 0, y: 0, zoom: 1, width, height, mapId: null };
  const scenery = {}, grounds = {}, actors = new Map(), drops = new Map(), motions = new Map();
  const portalEntries = [], ambientEntries = [], gatherNodes = new Map(), projectileNodes = new Map(), projectilePool = [];
  const effects = [], effectPool = [], numbers = [], numberPool = [];
  let time = 0, lastState, activeMap = null, disposed = false, fxMade = 0, numberMade = 0;
  let ringClock = 0, lastRing = null, rageDuration = .42, projectileMade = 0;
  const shakeSlots = Array.from({ length: 6 }, () => ({ age: 1, life: 0, power: 0, x: 1, y: 0 }));
  let shakeCursor = 0;
  const frameStats = { actors: 0, scenery: 0, effects: 0, effectsCreated: 0, effectLimit: FX_LIMIT,
    atlasSizes: art.atlasSizes,
    shakeX: 0, shakeY: 0, gearGlows: 0,
    ambient: 0, gatherables: 0, portals: 0, projectiles: 0, casts: 0, hazards: 0, profession: 'guard',
    textures: art.atlases.length, native2D: true };

  function frameKey(key) {
    if (art.frames[key]) return key;
    return FX_FALLBACKS[key.replace(/:\d+$/, '')] ?? key;
  }
  function setFrame(bitmap, requested) {
    const key = frameKey(requested), frame = art.frames[key];
    if (!frame) { bitmap.visible = false; return; }
    if (bitmap.frameKey === key) return frame;
    const lease = art.atlases?.[frame.page ?? 0] ?? art.atlas;
    // Changing the lease resets its crop. Always bind the new page first.
    if (bitmap.textureLease !== lease) bitmap.textureLease = lease;
    bitmap.sourceRect = { x: frame.x, y: frame.y, width: frame.width, height: frame.height };
    bitmap.anchorOffsetX = frame.width / 2;
    bitmap.anchorOffsetY = frame.pivotY * art.res;
    bitmap.scaleX = bitmap.scaleY = 1 / art.res;
    bitmap.frameKey = key;
    return frame;
  }
  function sprite(key, parent) {
    const frame = art.frames[frameKey(key)];
    const bitmap = parent.addChild(use(new Bitmap(art.atlases?.[frame?.page ?? 0] ?? art.atlas)));
    setFrame(bitmap, key);
    return bitmap;
  }
  function shadow(radius = 24) {
    const node = underLane.addChild(use(new Sprite()));
    node.graphics.beginFill(0x10201d, .13).drawEllipse(-radius, -radius * .28, radius * 2, radius * .56).endFill()
      .beginFill(0x10201d, .18).drawEllipse(-radius * .62, -radius * .15, radius * 1.24, radius * .3).endFill();
    return node;
  }
  function mountMap(id, {ground, structures}) {
    if (grounds[id]) return;
    const bitmap = groundLane.addChild(use(new Bitmap(ground.lease)));
    bitmap.visible = false;
    const edges=[false,true].map(bottom=>{
      const strip=groundLane.addChild(use(new Mesh2D(ground.lease,fieldEdge(MAPS[id],bottom))));
      strip.visible=false;
      return strip;
    });
    grounds[id] = { bitmap, edges };
    scenery[id] = structures.map((structure, index) => {
      const node = depthLane.addChild(use(new Bitmap(structure.lease)));
      node.anchorOffsetX = structure.pivotX;
      node.anchorOffsetY = structure.pivotY;
      node.x = structure.x;
      node.y = structure.y;
      node.visible = false;
      return { node, y: structure.y, id: `scenery:${id}:${index}` };
    });
    frameStats.textures += 1 + structures.length;
  }
  mountMap('city', art.city);
  async function prepareMap(id) {
    if (!grounds[id]) mountMap(id, await art.loader.load(id));
  }
  async function warmMaps(preferred) {
    if (!art.loader.background) return;
    if (Object.hasOwn(MAPS, preferred)) await prepareMap(preferred);
    for (const id of Object.keys(MAPS)) {
      if (!art.loader.background) break;
      await prepareMap(id);
    }
  }
  const heroShadow = shadow(27), hero = container(depthLane);
  const heroSelection = underLane.addChild(use(new Sprite()));
  heroSelection.graphics.lineStyle(1, 0xe5cf92, .3).drawEllipse(-21, -8, 42, 16).lineStyle(0);
  const artifact = sprite('ring', fxLane), charm = sprite('seal', depthLane), quest = sprite('quest', fxLane);
  const gearBack = container(depthLane), gearFront = container(depthLane);
  const armorGlow = sprite('fx-glow', gearBack), shoulderLeft = sprite('fx-glow', gearFront), shoulderRight = sprite('fx-glow', gearFront);
  const edge = gearFront.addChild(use(new Sprite()));
  let edgeStyle='', glintAt=-Infinity;
  const weaponGlow = sprite('fx-streak', gearFront), weaponFlare = sprite('fx-glow', gearFront);
  const charmGlow = sprite('fx-glow', gearFront), charmSigil = sprite('fx-sigil', gearFront);
  const offhand = sprite('seal', gearFront);
  const artifactGlow = sprite('fx-glow', fxLane);
  const gearGroups = [gearBack, gearFront];
  const shoulderNodes = [shoulderLeft, shoulderRight];
  let weaponAnchor;
  gearFront.addChild(charm);
  for (const node of [weaponGlow,weaponFlare,shoulderLeft,shoulderRight,artifactGlow]) node.sharedMaterial = GOLD_LIGHT;
  for (const node of [armorGlow,charmGlow,charmSigil]) node.sharedMaterial = JADE_LIGHT;
  artifact.visible = charm.visible = quest.visible = offhand.visible = false;
  for (const [mapId, map] of Object.entries(MAPS)) {
    for (const point of map.portals ?? [map.portal]) {
      const body = sprite('portal', underLane), labelKey = `portal:${mapId}:${point.id}`;
      const label = art.frames[labelKey] ? sprite(labelKey, fxLane) : null;
      body.x = point.x; body.y = point.y; body.visible = false;
      if (label) { label.x = point.x; label.y = point.y - 65; label.visible = false; }
      portalEntries.push({ mapId, point, body, label });
    }
    for (const source of art.ambientActors?.[mapId] ?? []) {
      const body = sprite(`ambient:${source.kind}:0`, depthLane), groundShadow = shadow(source.kind === 'dog' ? 14 : 7);
      body.visible = groundShadow.visible = false;
      ambientEntries.push({ ...source, mapId, body, shadow: groundShadow, routeIndex: 1,
        distance: 0, wait: source.phase ?? 0, mirror: 1 });
    }
  }

  function impulse(power, life, direction = 0) {
    if (reducedMotion) return;
    const slot = shakeSlots[shakeCursor];
    shakeCursor = (shakeCursor + 1) % shakeSlots.length;
    slot.age = 0;
    slot.life = life;
    slot.power = power;
    slot.x = Math.cos(direction);
    slot.y = Math.sin(direction);
  }

  function updateCamera(state, dt, snap = false) {
    const map = MAPS[state.mapId], zoom = sceneZoom(width,height,map);
    const x = clamp(state.hero.x - width / (2 * zoom), 0, Math.max(0, map.width - width / zoom));
    const {top,bottom}=cameraLimits(width,height,map,zoom);
    const y = clamp(state.hero.y - height * .64 / zoom, top, bottom);
    const ease = snap || reducedMotion ? 1 : 1 - Math.exp(-9 * Math.max(0, dt));
    camera.zoom = zoom;
    camera.x += (x - camera.x) * ease;
    camera.y += (y - camera.y) * ease;
    let shakeX = 0, shakeY = 0;
    for (const pulse of shakeSlots) {
      // Menus receive dt=0: clear pending kicks so resuming cannot replay them.
      if (snap || dt <= 0 || reducedMotion) { pulse.age = pulse.life; continue; }
      if (pulse.age >= pulse.life) continue;
      const envelope = (1 - pulse.age / pulse.life) ** 2;
      const wave = Math.cos(pulse.age * 78);
      shakeX += pulse.x * wave * pulse.power * envelope;
      shakeY += (pulse.y * wave * .66 + Math.sin(pulse.age * 65) * .24) * pulse.power * envelope;
      pulse.age += dt;
    }
    const magnitude = Math.hypot(shakeX, shakeY), limit = 9;
    if (magnitude > limit) { shakeX *= limit / magnitude; shakeY *= limit / magnitude; }
    shakeX = clamp(shakeX, width - (map.width - camera.x) * zoom, camera.x * zoom);
    shakeY = clamp(shakeY, (camera.y-bottom)*zoom, (camera.y-top)*zoom);
    const [north,south]=grounds[state.mapId].edges;
    north.visible=camera.y*zoom<shakeY;
    south.visible=(map.height-camera.y)*zoom+shakeY<height;
    frameStats.shakeX = shakeX;
    frameStats.shakeY = shakeY;
    world.scaleX = world.scaleY = zoom;
    world.x = -camera.x * zoom + shakeX;
    world.y = -camera.y * zoom + shakeY;
  }
  function changeMap(state) {
    activeMap = state.mapId;
    camera.mapId = activeMap;
    for (const [id, {bitmap,edges}] of Object.entries(grounds)) {
      bitmap.visible = id === activeMap;
      for(const strip of edges)strip.visible=false;
    }
    for (const [id, list] of Object.entries(scenery)) for (const entry of list) entry.node.visible = id === activeMap;
    for (const actor of actors.values()) { actor.body.visible = actor.bar.visible = actor.shadow.visible = actor.channel.visible = actor.aura.visible = false; if (actor.tag) actor.tag.visible = false; }
    for (const drop of drops.values()) drop.body.visible = drop.glow.visible = drop.beam.visible = false;
    for (const entry of gatherNodes.values()) entry.body.visible = entry.glow.visible = false;
    for (const entry of projectileNodes.values()) { entry.visible = false; projectilePool.push(entry); } projectileNodes.clear();
    for (const entry of ambientEntries) entry.body.visible = entry.shadow.visible = entry.mapId === activeMap;
    for (const entry of portalEntries) entry.body.visible = entry.mapId === activeMap;
    for (const fx of effects) { fx.body.visible = false; effectPool.push(fx); }
    for (const n of numbers) { n.root.visible = false; numberPool.push(n); }
    effects.length = numbers.length = 0;
    motions.clear();
    ringClock = 0;
    lastRing = null;
    updateCamera(state, 0, true);
  }
  function motionFor(id) {
    if (!motions.has(id)) motions.set(id, { step: 0, x: null, y: null, attackAt: -Infinity,
      hurtAt: -Infinity, deathAt: -Infinity, direction: null, dustAt: -Infinity });
    return motions.get(id);
  }
  function actorEntry(id, kind) {
    if (!actors.has(id)) { const aura=sprite('fx-glow',underLane);aura.visible=false;
      const channel=fxLane.addChild(use(new Sprite()));channel.visible=false;
      actors.set(id, { id, body: container(depthLane),
      shadow: shadow(['boss','riverLord','warMarshal'].includes(kind) ? 39 : kind === 'wolf' ? 31 : 22),
      bar: fxLane.addChild(use(new Sprite())), kind, hp: -1, maxHp: 0,
      channel, aura,
      tag: id.startsWith('npc:') && art.frames[`npc-tag:${id.slice(4)}`] ? sprite(`npc-tag:${id.slice(4)}`, fxLane) : null }); }
    return actors.get(id);
  }
  const skins=new Map();
  function bodyFrame(body, groundShadow, kind, who, id, dt, boots=null) {
    const motion = motionFor(id), isHero=id==='hero', npc=id.startsWith('npc:');
    const profile = isHero ? frameStats.profession : npc ? 'resident' : kind==='wolf' ? 'wolf' : who.boss ? 'heavy' : 'foot';
    const dead = Boolean(who.dead || who.action==='dead');
    const windup=who.telegraph ? clamp(1-who.telegraph.remaining/Math.max(.001,who.telegraph.total),0,1) : 0;
    const action=actionSample(motion,time,profile,windup);
    const attacking=action.active && motion.direction!==null;
    const angle=attacking ? motion.direction : Number.isFinite(who.facing) ? who.facing : Math.PI/2;
    const dx=motion.x===null ? 0 : who.x-motion.x, dy=motion.y===null ? 0 : who.y-motion.y;
    motion.x=who.x;
    motion.y=who.y;
    motion.offset ??= (who.x*.02+who.y*.17)%TAU;
    if(npc && !reducedMotion) {
      const near=Math.hypot(who.x-lastState.hero.x,who.y-lastState.hero.y)<110;
      if(near && !motion.near)motion.greetAt=time;
      motion.near=near;
      motion.greeting=Math.sin(Math.PI*clamp((time-(motion.greetAt??-Infinity))/.68,0,1))**2;
    }
    advanceStride(motion,{ dx,dy,dt,time,profile,facing:angle,speed:who.speed,simulationTime:lastState.time,
      walking:!dead && (who.action==='walk'||who.state==='walk'||isHero && who.action==='attack' && Math.hypot(dx,dy)>.06),
      combat:dead || attacking || windup>0 });
    const {mirror,back}=motion;
    const key=kind+(back?'Back':'');
    const fall=dead ? fallPose(time-motion.deathAt,reducedMotion,who.boss) : null;
    const idle=kind+':0', oriented=key+':0';
    const step='stride:'+(isHero ? oriented : idle);
    const striding=motion.walking && !dead && action.key==='0' && art.frames[step];
    const requested=striding ? step : key+':'+(fall?.action??action.key);
    const frame=art.frames[requested]??art.frames[idle];
    if (!frame) { body.visible=groundShadow.visible=false; return; }
    // Keep far-away actors' clocks correct without rebuilding or submitting
    // invisible meshes. Include room for long weapons, boss caps and lunges.
    body.visible=isHero || (who.x>camera.x-185 && who.x<camera.x+width/camera.zoom+185
      && who.y>camera.y-55 && who.y<camera.y+height/camera.zoom+240);
    groundShadow.visible=body.visible;
    if (!body.visible) return frame;
    const force = profile==='heavy' ? 11 : profile==='wolf' ? 16 : isHero && profile!=='guard' ? 2 : 8;
    const gain=reducedMotion?.3:1;
    const lunge = dead ? fall.x : gain*(action.release*force - action.charge*2);
    const recoil = dead ? 0 : gain*action.recoil*(who.boss ? 2 : 5);
    const away = motion.hurtDirection ?? angle+Math.PI;
    body.x=who.x+Math.cos(angle)*lunge+Math.cos(away)*recoil;
    body.y=who.y+(Math.sin(angle)*lunge+Math.sin(away)*recoil)*.55+(fall?.y??0)
      -(profile==='wolf' ? gain*action.release*4 : 0);
    body.scaleX=mirror;
    body.rotation=dead ? -mirror*clamp((time-motion.deathAt-.08)/.38,0,1)*78 : 0;
    body.alpha=fall?.alpha??1;
    groundShadow.x=who.x;
    groundShadow.y=who.y+1;
    groundShadow.alpha=dead ? body.alpha*.65 : 1;
    const rest = !motion.walking && !attacking && !windup && !action.recoil && !dead;
    const clock = dead ? 0 : rest ? reducedMotion ? 0 : Math.floor(time*(isHero?30:14)) : time;
    const dxFeet=body.x-hero.x, dyFeet=body.y-hero.y;
    const inFront=!dead && !isHero && !npc && lastState.hero.hp>0 && who.y>=lastState.hero.y;
    const weight=inFront ? clamp((87-Math.abs(dxFeet))/36,0,1)*clamp((121-dyFeet)/45,0,1) : 0;
    const cover = weight>0 ? {x:-dxFeet*mirror,y:-dyFeet-70,weight} : null;
    const coverMoved = cover ? body.cover?.x!==cover.x || body.cover.y!==cover.y || body.cover.weight!==weight : !!body.cover;
    const frontal=Boolean(frame.legs?.[0].boot && motion.frontal);
    if (coverMoved || body.frameKey!==requested || body.frontal!==frontal || body.sampleAt!==clock || body.boots!==boots || body.rest!==rest) {
      body.frontal=frontal;
      body.sampleAt=clock; body.frameKey=requested; body.boots=boots; body.rest=rest;
      body.cover=cover;
      const bones=skeleton(motion,action,profile,frame,dead||rest&&reducedMotion ? 0 : time,reducedMotion);
      const skinKey=frontal ? requested+':front' : requested;
      if (!skins.has(skinKey)) skins.set(skinKey,bindSkin(art,requested,profile,frontal));
      const geometry=skins.get(skinKey)(bones,boots,cover), lease=art.atlases[frame.page];
      if (!body.mesh) body.mesh=body.addChild(use(new Mesh2D(lease,geometry)));
      else body.mesh.setContent(lease,geometry);
      if (isHero) {
        body.bones=bones;
        body.action=action;
        weaponAnchor=weaponPose(frame.weaponAnchor,bones);
      }
    }
    body.mesh.sharedMaterial=!dead && time-motion.hurtAt<.075 ? (isHero ? HURT : WHITE) : null;
    if(isHero) {
      if(motion.cut && (Number.isFinite(motion.releasedAt) || time-motion.attackAt>=motion.windup-.024)) {
        motion.cut=false;
        if(!dead && action.active) {
          // The sweep follows the actual hand and blade; only a rule hit
          // makes fragments, damage numbers and camera impulses.
          const a=weaponAnchor, x=body.x+mirror*a.tipX, y=body.y+a.tipY;
          const rotate=degrees(angle)+65;
          spawnFx('fx-cut',x,y,{life:.175,frames:4,rotation:rotate,scale:1.05,alpha:reducedMotion?.48:1});
          if(!reducedMotion) spawnFx('fx-cut',x+mirror*7,y+3,{life:.21,frames:4,rotation:rotate+9,
            scale:1.14,delay:.026,tint:GOLD_LIGHT,alpha:.64});
        }
      }
      frameStats.motion={ gait:!motion.walking?'idle':motion.run>.5?'run':'walk', phase:action.phase,
        frame:requested, step:motion.step, bones:Object.keys(body.bones).length,
        vertices:body.mesh.geometry.vertexCount, tipX:weaponAnchor.tipX, tipY:weaponAnchor.tipY };
    }
    if(isHero && dt>0 && motion.contact && striding) onFootstep?.(motion.run);
    if(motion.contact && !reducedMotion && (striding || kind==='wolf')) {
      const foot=Math.floor(motion.step/Math.PI)%2;
      const track=footTrack(motion,foot);
      const boot=frame.legs?.[frontal ? 0 : 1]?.boot;
      const sole=boot ? point(body.bones['foot'+foot],boot[0],boot[1]) : {x:track.x,y:track.y*.28};
      spawnFx('fx-brush',who.x+mirror*sole.x,who.y+sole.y+1,{life:.29,scale:who.boss?.68:.36,vy:-7,
        vx:-Math.cos(motion.gaitFacing)*22,alpha:.3+.27*motion.run});
    }
    return frame;
  }
  function health(entry, who, frame) {
    const channeling = Boolean(!who.dead && who.telegraph?.channeling);
    entry.channel.visible = channeling;
    if(channeling){const p=clamp(1-who.telegraph.remaining/Math.max(.01,who.telegraph.total),0,1);entry.channel.graphics.clear()
      .beginFill(0x132b31,.9).drawRect(-34,0,68,5).endFill().beginFill(0x8bd5cd,.95).drawRect(-34,0,68*p,5).endFill();
      entry.channel.x=who.x;entry.channel.y=who.y-(frame?.pivotY??120)+23;}
    entry.aura.visible = Boolean(!who.dead && (who.bossPhase===2 || channeling));
    if(entry.aura.visible){entry.aura.x=who.x;entry.aura.y=who.y-7;entry.aura.scaleX=1.45/art.res;entry.aura.scaleY=.8/art.res;
      entry.aura.alpha=channeling?.38:.2;entry.aura.sharedMaterial=who.kind==='riverLord'?TEAL_LIGHT:CINNABAR;}
    entry.bar.visible = !who.dead && (who.hp < who.maxHp || who.boss || who.state === 'windup');
    if (!entry.bar.visible) return;
    const size = who.boss ? 86 : 48;
    if (entry.hp !== who.hp || entry.maxHp !== who.maxHp) {
      entry.hp = who.hp;
      entry.maxHp = who.maxHp;
      entry.bar.graphics.clear().lineStyle(1, 0x131d1b, .9).beginFill(0x202823, .92)
        .drawRoundRect(-size / 2 - 2, -2, size + 4, 9, 3, 3).endFill().lineStyle(0)
        .beginFill(who.boss ? 0xc08a57 : 0xb56b53, 1)
        .drawRoundRect(-size / 2, 0, Math.max(0, size * clamp(who.hp / who.maxHp, 0, 1)), 5, 2, 2).endFill();
    }
    entry.bar.x = who.x;
    entry.bar.y = who.y - (frame?.pivotY ?? (who.boss ? 128 : 96)) + 8;
  }
  function spawnFx(kind, x, y, options = {}) {
    let fx = effectPool.pop();
    if (!fx) {
      if (fxMade >= FX_LIMIT) return;
      fx = { body: sprite(kind, fxLane) };
      fxMade++;
    }
    const { life = .35, scale = 1, rotation = 0, vx = 0, vy = 0, tint = null,
      delay = 0, frames = 0, gravity = 0, spin = 0, endScale = 1, alpha = 1, stretch = 1, flipX = false } = options;
    Object.assign(fx, { kind, x, y, age: -delay, life, scale, rotation, vx, vy, frames, gravity, spin, endScale, alpha, stretch, flipX });
    setFrame(fx.body, frames ? `${kind}:0` : kind);
    fx.body.visible = false;
    fx.body.sharedMaterial = tint;
    effects.push(fx);
  }
  function burst(x, y, { direction = 0, strong = false, jade = false, enemy = false } = {}) {
    spawnFx('fx-flare', x, y, { life: .14, scale: strong ? 1.2 : .8, tint: jade ? JADE_LIGHT : GOLD_LIGHT, endScale: .6 });
    spawnFx('fx-impact', x, y, { life: .23, frames: 3, scale: strong ? 1.45 : 1.08, rotation: degrees(direction), tint: jade ? JADE : enemy ? CINNABAR : null });
    if (!reducedMotion) {
      spawnFx('fx-streak',x,y,{life:.14,rotation:degrees(direction)-26,scale:.61,
        stretch:strong?1.5:1.1,tint:enemy?CINNABAR:jade?JADE_LIGHT:GOLD_LIGHT,endScale:.22});
      spawnFx('fx-shock',x,y,{life:.19,scale:.16,endScale:strong?4:3,tint:enemy?CINNABAR:jade?JADE:GOLD});
    }
    const count = reducedMotion ? 2 : strong ? 9 : 6;
    for (let i = 0; i < count; i++) {
      const angle = direction + (i - (count - 1) / 2) * .51, speed = 95 + i % 4 * 43;
      spawnFx(i % 3 === 2 ? 'fx-splinter' : 'fx-spark', x, y, { life: .2 + i % 3 * .07,
        scale: .67 + i % 2 * .24, stretch: i % 3 === 2 ? 1 : 1.6, rotation: degrees(angle), vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed * .65 - 22, gravity: 160, spin: i % 2 ? 95 : -80,
        tint: jade ? JADE_LIGHT : enemy ? CINNABAR : GOLD_LIGHT, endScale: .25 });
    }
  }
  function number(amount, x, y, heroHit = false) {
    if (!Number.isFinite(amount) || amount <= 0) return;
    let n = numberPool.pop();
    if (!n) {
      if (numberMade >= 18) return;
      const node = container(fxLane);
      n = { root: node, digits: Array.from({ length: 4 }, () => sprite('digit:0', node)) };
      numberMade++;
    }
    const text = String(Math.round(amount)).slice(0, 4);
    const left = camera.x + 38, right = camera.x + width / camera.zoom - 38;
    Object.assign(n, damagePosition(numbers, x, y, text.length, heroHit ? -1 : 1, left, right));
    n.root.visible = true;
    n.root.alpha = 1;
    for (let i = 0; i < 4; i++) {
      const bitmap = n.digits[i];
      bitmap.visible = i < text.length;
      if (!bitmap.visible) continue;
      setFrame(bitmap, `digit:${text[i]}`);
      bitmap.x = (i - (text.length - 1) / 2) * 14;
      bitmap.y = 0;
      bitmap.sharedMaterial = heroHit ? CINNABAR : null;
    }
    numbers.push(n);
  }
  function lightning(x,y,scale,delay=0) {
    spawnFx('fx-thunder',x,y-82*scale,{life:reducedMotion?.14:.24,scale,delay,alpha:reducedMotion?.48:1});
    spawnFx('fx-shock',x,y,{life:.32,scale:.42,endScale:3.8,tint:TEAL_LIGHT,delay});
    if(!reducedMotion) spawnFx('fx-flare',x,y-5,{life:.17,scale:1.3,endScale:.52,tint:TEAL_LIGHT,delay});
  }
  function castGesture(state,direction) {
    const motion=motionFor('hero');
    // A simultaneous ring throw must not erase a pending weapon release.
    if(time-motion.attackAt<(motion.windup??0)+.16)return;
    motion.attackAt=time;
    motion.direction=direction??state.hero.facing;
    motion.windup=0;
    motion.gesture=null;
    motion.cut=false;
  }
  function releaseGesture(kind) {
    const motion=motionFor('hero');
    if(motion.gesture===kind && time-motion.attackAt < motion.windup+.08) {
      motion.releasedAt=time;
      motion.gesture=null;
    }
  }
  function events(state, list) {
    for (const event of list) {
      const x = Number.isFinite(event.x) ? event.x : state.hero.x, y = Number.isFinite(event.y) ? event.y : state.hero.y;
      const direction = event.direction ?? Math.atan2((event.targetY ?? y) - y, (event.targetX ?? x) - x);
      switch (event.type) {
        case 'attack': {
          const motion = motionFor(event.id ?? 'hero');
          motion.attackAt = time;
          motion.windup = PROFESSIONS[event.profession??state.profession??'guard'].attackWindup;
          if (state.flags.firstWeaponDelta!=null) glintAt=time;
          motion.direction = event.direction ?? state.hero.facing;
          motion.gesture=event.attackKind;
          motion.releasedAt=null;
          motion.cut=(event.profession??state.profession??'guard')==='guard';
          break;
        }
        case 'hit': {
          if(event.cause==='melee')releaseGesture('melee');
          motionFor(event.id).hurtAt = time;
          const source = event.sourceId ? state.enemies.find(foe => foe.id === event.sourceId) : state.hero;
          const angle = source ? Math.atan2(y - source.y, x - source.x) : 0;
          motionFor(event.id).hurtDirection = angle;
          burst(x, y - 42, { direction: angle,
            strong: event.cause==='rage' || event.cause==='classSkill' || source?.boss,
            enemy: event.id === 'hero', jade: event.cause === 'artifact' || event.cause === 'wind' });
          number(event.amount, x, y, event.id === 'hero');
          if (event.cause !== 'artifact') impulse(event.id === 'hero' ? (source?.boss ? 7.5 : 4.4) : 3.3,
            event.id === 'hero' ? .2 : .14, angle);
          break;
        }
        case 'artifactHit': {
          // `hit` already paints contact; this adds the readable ring inscription.
          const returning = event.phase === 'return';
          spawnFx('fx-sigil', x, y - 40, { life: .28, scale: .53, rotation: event.phase === 'return' ? -15 : 15,
            tint: event.phase === 'return' ? JADE : GOLD, endScale: 1.15 });
          spawnFx('fx-shock', x, y - 25, { life: .27, scale: .45, endScale: returning ? 3.6 : 2.7,
            tint: returning ? JADE_LIGHT : GOLD_LIGHT });
          impulse(returning ? 5.8 : 4.7, returning ? .21 : .17, Math.atan2(y-state.hero.y,x-state.hero.x));
          break;
        }
        case 'enemyAttack': {
          const motion = motionFor(event.id);
          motion.attackAt = time;
          motion.windup = 0;
          motion.direction = direction;
          const tx = event.targetX ?? x, ty = event.targetY ?? y;
          if (event.kind === 'bolt') {
            const dx = tx - x, dy = ty - y;
            for (let i = 0; i < 6; i++) spawnFx('fx-spark', x + dx * i / 5, y - 35 + dy * i / 5,
              { life: .16, scale: 1.1, stretch: 1.7, rotation: degrees(direction), tint: CINNABAR });
            spawnFx('fx-talisman', tx, ty - 34, { life: .3, scale: .7, rotation: -12, vy: -12 });
          } else if (event.kind === 'slam') {
            spawnFx('fx-sigil', tx, ty, { life: .38, scale: event.radius / 48, endScale: 1.08, tint: CINNABAR });
            for (let i = 0; i < 6; i++) {
              const angle = i * TAU / 6;
              spawnFx('fx-dust', tx + Math.cos(angle) * 35, ty + Math.sin(angle) * 24,
                { life: .5, scale: 1.3, vx: Math.cos(angle) * 100, vy: Math.sin(angle) * 65 - 12, alpha: .85 });
            }
            spawnFx('fx-shock', tx, ty, { life: .32, scale: .6, endScale: 4.6, tint: GOLD_LIGHT });
          } else spawnFx('fx-cut', tx, ty - 34, { life: .2, frames: 4, scale: event.radius > 50 ? 1.2 : .83,
            rotation: degrees(direction) + 55, tint: CINNABAR });
          for (const mark of event.extra ?? []) {
            spawnFx('fx-shock', mark.x, mark.y, { life: .3, scale: .35, endScale: mark.radius / 16, tint: CINNABAR });
            spawnFx('fx-cut', mark.x, mark.y - 20, { life: .23, frames: 4, scale: 1, rotation: degrees(direction) + 55, tint: CINNABAR });
          }
          break;
        }
        case 'skillCast':
          castGesture(state,state.hero.facing);
          spawnFx('fx-sigil', x, y, { life: .55, scale: event.radius / 52, endScale: 1.06, tint: JADE, alpha: .75 });
          spawnFx('fx-talisman', x, y - 58, { life: .85, scale: .7, vy: -13, tint: JADE });
          break;
        case 'classSkill': {
          const motion=motionFor('hero');
          motion.attackAt=time;
          motion.windup=event.profession==='ritualist'?.25:0;
          motion.gesture=event.profession==='ritualist'?'spirit-array':null;
          motion.releasedAt=null;
          motion.cut=false;
          motion.direction=Math.atan2((event.targetY??y)-y,(event.targetX??x)-x);
          if(event.profession==='guard'){
            spawnFx('fx-shock',x,y,{life:.32,scale:.6,endScale:(event.radius??120)/20,tint:GOLD_LIGHT});
            spawnFx('fx-cut',x,y-36,{life:.28,frames:4,scale:1.9,tint:GOLD});impulse(4,.18,motion.direction);
          }else if(event.profession==='ranger'){
            spawnFx('fx-streak',x,y-40,{life:.18,scale:.7,rotation:degrees(motion.direction),tint:TEAL_LIGHT});
          }else spawnFx('fx-sigil',event.targetX??x,event.targetY??y,{life:.6,scale:(event.radius??120)/52,endScale:1.05,tint:GOLD});
          break;
        }
        case 'castHit':
          releaseGesture(event.kind);
          lightning(x,y,event.kind==='spirit-array'?1.22:.84);
          spawnFx('fx-sigil',x,y,{life:.33,scale:(event.radius??48)/52,endScale:1.12,tint:GOLD});
          spawnFx('fx-flare',x,y-16,{life:.17,scale:.8,tint:GOLD_LIGHT});
          break;
        case 'projectile':
          if(event.skillId==='basic-arrow')releaseGesture('arrow');
          break;
        case 'projectileHit':
          spawnFx('fx-spark',x,y-36,{life:.22,scale:1.15,rotation:35,tint:TEAL_LIGHT});
          break;
        case 'interrupt':
          motionFor(event.id).hurtAt=time;
          spawnFx('fx-sigil',x,y-45,{life:.28,scale:1.2,endScale:1.7,tint:JADE});
          for(let i=0;i<4;i++)spawnFx('fx-talisman',x+(i-1.5)*13,y-55,{life:.45,scale:.45,vx:(i-1.5)*35,vy:-23,gravity:140,spin:(i-1.5)*60,tint:CINNABAR});
          break;
        case 'bossPhase':
          spawnFx('fx-sigil',x,y,{life:.85,scale:2.2,endScale:1.25,tint:CINNABAR});
          spawnFx('fx-shock',x,y,{life:.6,scale:.6,endScale:4.8,tint:GOLD_LIGHT});impulse(5,.25,0);
          break;
        case 'hazardAttack':
          spawnFx('fx-shock',x,y,{life:.32,scale:.45,endScale:(event.radius??65)/18,tint:CINNABAR});
          spawnFx('fx-impact',x,y-18,{life:.25,frames:3,scale:1.3,tint:CINNABAR});
          break;
        case 'skillPulse':
          spawnFx('fx-shock', x, y, { life: .42, scale: .6, endScale: event.radius / 27, tint: JADE_LIGHT, alpha: .8 });
          for (let i = 0; i < (reducedMotion ? 2 : 5); i++) {
            const angle = i * TAU / 5 + event.pulse * .7;
            spawnFx('fx-cut', x + Math.cos(angle) * 80, y + Math.sin(angle) * 65 - 14,
              { life: .34, frames: 4, scale: 1.15, rotation: degrees(angle) + 70, tint: JADE, alpha: .8 });
          }
          break;
        case 'rageTelegraph': {
          const motion=motionFor('hero');
          motion.attackAt=time;
          motion.windup=event.duration??.42;
          motion.gesture='rage';
          motion.releasedAt=null;
          motion.cut=false;
          motion.direction=x===state.hero.x && y===state.hero.y ? state.hero.facing : Math.atan2(y-state.hero.y,x-state.hero.x);
          rageDuration=event.duration??.42;
          spawnFx('fx-glow', x, y - 38, { life: event.duration ?? .42, scale: 1.2, endScale: 1.8, tint: GOLD_LIGHT, alpha: .65 });
          break;
        }
        case 'rage':
          releaseGesture('rage');
          if((event.profession??state.profession)==='ritualist'){
            lightning(x,y,1.5);
            if(!reducedMotion) for(const side of [-1,1])lightning(x+side*event.radius*.54,y+side*16,1.05,.065);
          }
          if((event.profession??state.profession)==='ranger'){
            const side = reducedMotion ? 1 : 3;
            for(let i=-side;i<=side;i++)spawnFx('fx-arrow',x+i*18,y-55-Math.abs(i)*8,{life:.2,scale:.6,rotation:80,vy:330,tint:TEAL_LIGHT});
          }
          impulse(8, .32, -.3);
          spawnFx('fx-flare', x, y - 35, { life: .22, scale: 2.25, endScale: 1.25, tint: GOLD_LIGHT });
          spawnFx('fx-shock', x, y, { life: .48, scale: .55, endScale: event.radius / 16, tint: GOLD_LIGHT });
          spawnFx('fx-sigil', x, y, { life: .52, scale: event.radius / 52, endScale: 1.06, tint: GOLD, alpha: .8 });
          for (let i = 0; i < (reducedMotion ? 2 : 6); i++) {
            const angle = i * TAU / 6;
            spawnFx('fx-dust', x + Math.cos(angle) * 46, y + Math.sin(angle) * 30,
              { life: .55, scale: 1.2, vx: Math.cos(angle) * 100, vy: Math.sin(angle) * 65, alpha: .7 });
          }
          break;
        case 'rageHit':
          // The paired rule `hit` already owns the damage number and recoil.
          spawnFx('fx-sigil', x, y - 40, { life: .28, scale: .7, endScale: 1.45, tint: GOLD });
          break;
        case 'kill': {
          motionFor(event.id).deathAt = time;
          spawnFx('fx-dust', x, y + 2, { life: .6, delay: .18, scale: event.boss ? 1.9 : .9, endScale: 1.4, vy: -4 });
          if (event.boss) {
            impulse(9, .38, -.4);
            spawnFx('fx-flare', x, y - 45, { life: .28, scale: 2.1, tint: GOLD_LIGHT, endScale: 1.45 });
            spawnFx('fx-shock', x, y, { life: .5, scale: .8, endScale: 5.2, tint: GOLD_LIGHT });
            spawnFx('fx-sigil', x, y - 35, { life: .85, scale: 1.35, endScale: 1.5, tint: GOLD });
            for (let i = 0; i < 7; i++) spawnFx('fx-talisman', x + (i - 3) * 12, y - 35,
              { life: .75 + i * .04, scale: .5 + i % 2 * .15, vx: (i - 3) * 24, vy: -65 - i % 3 * 10,
                gravity: 85, spin: (i - 3) * 35, rotation: (i - 3) * 14 });
          }
          break;
        }
        case 'death': motionFor('hero').deathAt = time; break;
        case 'heal':
        case 'level':
        case 'equip': {
          const green = event.type === 'heal';
          spawnFx('fx-sigil', x, y - 28, { life: green ? .65 : .8, scale: green ? .7 : .9,
            endScale: 1.25, vy: -13, tint: green ? JADE : GOLD });
          for (let i = 0; i < 3; i++) spawnFx('fx-talisman', x + (i - 1) * 24, y - 18,
            { life: .7, delay: i * .045, scale: .35, vy: -40 - i * 7, rotation: (i - 1) * 14, tint: green ? JADE : null });
          break;
        }
        case 'artifactCast':
          castGesture(state,event.direction);
          spawnFx('fx-sigil', x, y - 27, { life: .28, scale: .72, endScale: 1.35, tint: GOLD });
          spawnFx('fx-flare', x, y - 29, { life: .19, scale: .9, endScale: 1.3, tint: GOLD_LIGHT });
          ringClock = .06;
          break;
        case 'artifactReturn':
          spawnFx('fx-ringreturn', x, y - 22, { life: .3, scale: 1.2, endScale: 1.6, tint: JADE });
          break;
        case 'artifactCatch':
          burst(x, y - 35, { jade: true });
          spawnFx('fx-shock', x, y - 20, { life: .24, scale: .35, endScale: 2.6, tint: GOLD_LIGHT });
          impulse(1.8, .09, 0);
          lastRing = null;
          break;
        case 'gather':
          spawnFx('fx-sigil', x, y - 12, { life: .55, scale: .45, vy: -20, tint: JADE });
          break;
        case 'pickup':
          spawnFx('fx-spark', x, y - 12, { life: .35, scale: .7, rotation: -60, vy: -40, tint: GOLD });
          break;
        case 'bossSpawn':
          spawnFx('fx-sigil', x, y, { life: 1, scale: 1.9, endScale: 1.15, tint: CINNABAR });
          spawnFx('fx-dust', x, y - 2, { life: 1, scale: 2, endScale: 1.5, vy: -12 });
          break;
      }
    }
  }
  function drawWarnings(state) {
    const g = warning.graphics;
    const outline=warningOutline.graphics;g.clear();outline.clear();
    const drawMark = (mark, p, kind, friendly = false) => {
      const radius = mark.radius, fill=friendly?0xc89a50:p>.77?0xe75025:0xaf3628;
      const edgeColor=friendly?0xffecae:p>.77?0xffdb90:0xf38256;
      // Exact collision footprint, with a dark keyline readable on either map.
      if(mark.shape==='ring'&&mark.innerRadius>0){
        const inner=Math.min(radius-1,mark.innerRadius);g.lineStyle(radius-inner,fill,.13+p*.16).drawCircle(mark.x,mark.y,(radius+inner)/2);
        g.lineStyle(2,0xe2b17c,.97).drawCircle(mark.x,mark.y,radius).lineStyle(2,0x99d3b5,.95).drawCircle(mark.x,mark.y,inner).lineStyle(0);
        g.beginFill(0x4a9878,.06).drawCircle(mark.x,mark.y,inner).endFill();
      }else if(mark.shape==='cross'){
        g.lineStyle(2,0xe4aa73,.95).beginFill(fill,.13+p*.15);
        traceCapsuleCross(g,mark.x,mark.y,radius,mark.width??70);
        g.endFill().lineStyle(0);
      }else{
        g.lineStyle(5,friendly?0x243c31:0x301e1b,.88).beginFill(fill,.09+p*.15).drawCircle(mark.x,mark.y,radius).endFill();
        g.lineStyle(1.6,friendly?0xffdf91:p>.75?0xffe4a4:0xda9870,.97).drawCircle(mark.x,mark.y,radius);
      }
      // Only a thin unfilled edge passes over roof overhangs. Ground tint and
      // all filled danger areas stay below scenery; bodies remain readable.
      outline.lineStyle(1.3+p*1.3,edgeColor,.68+p*.24);
      if(mark.shape==='cross'){
        traceCapsuleCross(outline,mark.x,mark.y,radius,mark.width??70);
      }else outline.drawCircle(mark.x,mark.y,radius);
      if(mark.shape==='ring'&&mark.innerRadius>0)outline.lineStyle(1.3,0xa9e5c3,.75).drawCircle(mark.x,mark.y,mark.innerRadius);
      outline.lineStyle(0);
      g.lineStyle(3.2+p*1.4, friendly?0xffeca0:0xffcc79, 1);
      if(mark.shape==='cross')traceCapsuleCross(g,mark.x,mark.y,radius,mark.width??70,p);
      else g.drawArc(mark.x, mark.y, Math.max(4, radius - 4), -Math.PI / 2, -Math.PI / 2 + p * TAU);
      for (let i = 0; i < 4; i++) {
        const angle = i * Math.PI / 2, dx = Math.cos(angle), dy = Math.sin(angle);
        const tip = radius + (mark.shape==='cross'?(mark.width??70)/2:0) + 5+(reducedMotion?0:8*(1-p));
        const cx = mark.x + dx * tip, cy = mark.y + dy * tip;
        g.lineStyle(2, 0xf3d29a, .9).moveTo(cx - dy * 5 - dx * 5, cy + dx * 5 - dy * 5)
          .lineTo(cx, cy).lineTo(cx + dy * 5 - dx * 5, cy - dx * 5 - dy * 5);
      }
      const cross = kind === 'slam' ? 16 : 9;
      g.lineStyle(2, 0xf7d49b, .7 + p * .25).moveTo(mark.x, mark.y - cross).lineTo(mark.x + cross, mark.y)
        .lineTo(mark.x, mark.y + cross).lineTo(mark.x - cross, mark.y).lineTo(mark.x, mark.y - cross).lineStyle(0);
      for(const safe of mark.safeZones??[]){g.lineStyle(2.5,0x9de0bb,.98).beginFill(0x399270,.16).drawCircle(safe.x,safe.y,safe.radius).endFill().lineStyle(0);
        outline.lineStyle(1.5,0xa9e5c3,.84).drawCircle(safe.x,safe.y,safe.radius).lineStyle(0);}
    };
    for (const foe of state.enemies) {
      const mark = foe.telegraph;
      if (!mark || foe.dead) continue;
      const p = clamp(1 - mark.remaining / Math.max(.01, mark.total), 0, 1);
      for (const target of [mark, ...(mark.extra ?? [])]) {
        drawMark(target, p, mark.kind);
        if (['bolt', 'dash', 'crosswind'].includes(mark.kind)) g.lineStyle(mark.kind === 'dash' ? 3 : 1.5, 0xf0bb7a, .35 + p * .3)
          .moveTo(foe.x, foe.y - 24).lineTo(target.x, target.y).lineStyle(0);
      }
      for(const target of mark.followUps??[]){g.lineStyle(1.5,0xcaa8ce,.55);for(let i=0;i<4;i++)g.drawArc(target.x,target.y,target.radius,i*TAU/4,i*TAU/4+TAU/8);g.lineStyle(0);}
    }
    for(const mark of state.hazards??[])drawMark(mark,clamp(1-mark.remaining/Math.max(.01,mark.total),0,1),mark.kind);
    for (const cast of state.casts ?? []) {
      const p = pulseProgress(cast);
      g.lineStyle(2,0xebce93,.7).beginFill(0xb38a49,.055).drawCircle(cast.x,cast.y,cast.radius).endFill().lineStyle(0);
      if (p !== null) g.lineStyle(3,0xf2df9c,.9).drawArc(cast.x,cast.y,cast.radius,-Math.PI/2,-Math.PI/2+p*TAU).lineStyle(0);
    }
    frameStats.casts=state.casts?.length??0;frameStats.hazards=state.hazards?.length??0;
    if (state.rage?.phase === 'charging') drawMark(state.rage, clamp(1 - state.rage.remaining / rageDuration, 0, 1), 'slam', true);
  }
  function placeNameplate(label, x, y) {
    const frame = art.frames[label.frameKey];
    const heroClearance = Math.max(Math.abs(x-hero.x)-frame.w/2-27,
      y-frame.pivotY-hero.y-5, hero.y-122-(y-frame.pivotY+frame.h));
    const margin = Math.min(x - camera.x - frame.w/2, camera.x + width/camera.zoom - x - frame.w/2,
      y - camera.y - frame.pivotY, camera.y + height/camera.zoom - y - frame.h + frame.pivotY, heroClearance);
    label.x = x;
    label.y = y;
    label.visible = margin > 4;
    label.alpha = clamp((margin - 4)/10, 0, 1);
  }
  function drawPath(state) {
    const g = pathLine.graphics;
    g.clear();
    if (state.moveTarget) {
      const { x, y } = state.moveTarget;
      g.lineStyle(1.4, 0xe3c78b, .75).moveTo(x, y - 6).lineTo(x + 10, y).lineTo(x, y + 6).lineTo(x - 10, y).lineTo(x, y - 6).lineStyle(0);
    }
    let portalsVisible = 0;
    for (const entry of portalEntries) {
      const active = entry.mapId === activeMap;
      entry.body.visible = active;
      if (entry.label) {
        if (active) placeNameplate(entry.label, entry.point.x, entry.point.y - 65);
        else entry.label.visible = false;
      }
      if (!active) continue;
      portalsVisible++;
      const returning = entry.point.to === 'city' && (state.quest?.stage === 'return' || state.chapter?.stage === 'return');
      entry.body.alpha = returning ? .85 : reducedMotion ? .65 : .61 + Math.sin(time * 1.4) * .12;
      entry.body.rotation = 0;
    }
    frameStats.portals = portalsVisible;
    const progress = imminentStrike(state);
    seal.visible = progress !== null;
    if (seal.visible) {
      seal.x = state.hero.x;
      seal.y = state.hero.y;
      if (sealInk) seal.setShaderParameter('elapsed', reducedMotion ? 1 : progress);
    }
    heroSelection.x = state.hero.x;
    heroSelection.y = state.hero.y;
    if (state.targetId) {
      const foe = state.enemies.find(entry => entry.id === state.targetId && !entry.dead);
      if (foe) {
        const r = foe.radius + 7;
        for (const side of [-1, 1]) g.lineStyle(2, 0xf2c080, .95)
          .moveTo(foe.x + side * (r - 5), foe.y - 8).lineTo(foe.x + side * r, foe.y)
          .lineTo(foe.x + side * (r - 5), foe.y + 8).lineStyle(0);
      }
    }
    if (state.skillEffect) {
      g.lineStyle(2, 0x90d8ba, .43).drawCircle(state.hero.x, state.hero.y, state.skillEffect.radius).lineStyle(0);
    }
    if (state.hero.ward > 0) g.lineStyle(1.8, 0xb8e1c0, .6).drawEllipse(state.hero.x - 29, state.hero.y - 15, 58, 26).lineStyle(0);
  }

  function drawTideRoute(state, guide) {
    const g = tideRoute.graphics;
    g.clear();
    if (!guide?.target || !state.enemies.some(foe => foe.telegraph?.kind === 'undertow' && !foe.dead)) return;
    const hero = state.hero;
    const {x, y} = guide.target;
    const distance = Math.hypot(x - hero.x, y - hero.y);
    if (distance < 12) return;
    const dx = (x - hero.x) / distance;
    const dy = (y - hero.y) / distance;
    const start = Math.min(24, distance * .25);
    const tip = Math.min(88, distance);
    function arrow(width, color) {
      const tx = hero.x + dx * tip, ty = hero.y + dy * tip;
      g.lineStyle(width, color, .96)
        .moveTo(hero.x + dx * start, hero.y + dy * start).lineTo(tx, ty)
        .moveTo(tx - dx * 14 - dy * 8, ty - dy * 14 + dx * 8).lineTo(tx, ty)
        .lineTo(tx - dx * 14 + dy * 8, ty - dy * 14 - dx * 8).lineStyle(0);
    }
    arrow(9, 0x123128);
    arrow(4, 0xb4ffe5);
    g.beginFill(0x9deccc, .72);
    for (let step = tip + 14; step < distance - 8; step += 20) {
      g.drawCircle(hero.x + dx * step, hero.y + dy * step, 3);
    }
    g.endFill().lineStyle(5, 0x123128, .85).drawCircle(x, y, 8)
      .lineStyle(2.5, 0xb4ffe5, 1).drawCircle(x, y, 8).lineStyle(0);
  }
  function updateAmbient(dt, depth) {
    let count = 0;
    for (const entry of ambientEntries) {
      const visible = entry.mapId === activeMap;
      entry.body.visible = entry.shadow.visible = visible;
      if (!visible) continue;
      count++;
      let walking = false;
      if (!reducedMotion && dt > 0 && entry.route?.length > 1) {
        if (entry.wait > 0) entry.wait -= dt;
        else {
          const target = entry.route[entry.routeIndex % entry.route.length], dx = target.x - entry.x, dy = target.y - entry.y;
          const distance = Math.hypot(dx, dy), step = Math.min(distance, entry.speed * dt);
          if (distance > .1) { entry.x += dx / distance * step; entry.y += dy / distance * step; entry.distance += step; walking = true; if (Math.abs(dx) > 1) entry.mirror = dx < 0 ? -1 : 1; }
          if (distance <= step + .1) { entry.routeIndex = (entry.routeIndex + 1) % entry.route.length; entry.wait = entry.kind === 'hen' ? 1.7 + (entry.phase ?? 0) * .2 : .7; }
        }
      }
      const frame = walking ? Math.floor(entry.distance / (entry.kind === 'dog' ? 11 : 5) + (entry.phase ?? 0)) % 4
        : !reducedMotion && entry.kind === 'hen' && Math.sin(time * 2 + (entry.phase ?? 0)) > .2 ? 2 : 0;
      setFrame(entry.body, `ambient:${entry.kind}:${frame}`);
      entry.body.x = entry.shadow.x = entry.x; entry.body.y = entry.shadow.y = entry.y;
      entry.body.scaleX = entry.mirror / art.res; entry.body.scaleY = 1 / art.res;
      depth.push({ node: entry.body, y: entry.y, id: entry.id });
    }
    frameStats.ambient = count;
  }
  function updateGatherables(state, depth) {
    const live = new Set();
    for (const plant of state.gatherables ?? []) {
      if (plant.collected) continue;
      const id = `${activeMap}:${plant.id}`, key = plant.kind==='rescue'?'scout:0':plant.kind==='beacon'?'node:beacon':`item:${plant.itemId ?? 'qingxin-herb'}`;
      let entry = gatherNodes.get(id);
      if (!entry) { entry = { body: sprite(key, depthLane), glow: sprite('fx-sigil', underLane) }; gatherNodes.set(id, entry); }
      live.add(id); entry.body.visible = entry.glow.visible = true; setFrame(entry.body, key);
      entry.body.x = entry.glow.x = plant.x; entry.body.y = plant.y - 7; entry.glow.y = plant.y;
      entry.body.scaleX = entry.body.scaleY = (plant.kind==='rescue'?.67:plant.kind==='beacon'?.85:.7) / art.res;
      entry.glow.scaleX = .38 / art.res; entry.glow.scaleY = .19 / art.res;
      entry.glow.sharedMaterial = JADE_LIGHT; entry.glow.alpha = reducedMotion ? .5 : .43 + Math.sin(time * 1.6 + plant.x) * .1;
      depth.push({ node: entry.body, y: plant.y, id: `gather:${id}` });
    }
    for (const [id, entry] of gatherNodes) if (!live.has(id)) entry.body.visible = entry.glow.visible = false;
    frameStats.gatherables = live.size;
  }
  function updateProjectiles(state){
    const seen=new Set();
    for(const shot of state.projectiles??[]){
      let body=projectileNodes.get(shot.id);
      if(!body){
        body=projectilePool.pop();
        if(!body){
          if(projectileMade>=24)continue;
          body=container(fxLane);
          body.wake=sprite('fx-wake',body);
          body.wake.sharedMaterial=TEAL_LIGHT;
          body.wake.x=-17;
          body.arrow=sprite('fx-arrow',body);
          projectileMade++;
        }
        body.startX=state.hero.x; body.startY=state.hero.y;
        body.launchY=hero.action.key==='attack' ? weaponAnchor.tipY : -86;
        projectileNodes.set(shot.id,body);
      }
      const volley=shot.skillId!=='basic-arrow';
      seen.add(shot.id);
      body.visible=true;
      // Loft starts at the bow. The projectile's planar position and all
      // collision tests continue to come from the simulation.
      const travel=Math.hypot(shot.x-body.startX,shot.y-body.startY);
      const progress=clamp(travel/180,0,1);
      body.x=shot.x;
      body.y=shot.y+body.launchY+(-48-body.launchY)*progress;
      body.rotation=degrees(Math.atan2(shot.dy,shot.dx));
      body.wake.visible=!reducedMotion;
      body.wake.alpha=volley?.95:.68;
      body.wake.scaleX=(volley?.88:.62)/art.res;
      body.arrow.scaleX=body.arrow.scaleY=.56/art.res;
      body.arrow.sharedMaterial=volley?TEAL_LIGHT:null;
    }
    for(const[id,body]of projectileNodes)if(!seen.has(id)){
      body.visible=false; projectileNodes.delete(id); projectilePool.push(body);
    }
    frameStats.projectiles=seen.size;
  }
  function updateGear(state, armor, steel, equipped) {
    const alive = state.hero.action !== 'dead';
    gearBack.visible = gearFront.visible = alive;
    frameStats.gearGlows = 0;
    if (!alive) return;
    for (const group of gearGroups) {
      group.x = hero.x;
      group.y = hero.y;
      group.scaleX = hero.scaleX;
      group.scaleY = hero.scaleY;
      group.rotation = hero.rotation;
    }

    const anchor = weaponAnchor;
    const profession=state.profession??'guard';
    const uid=state.equipment.weapon;
    edge.visible=Boolean(uid && uid!=='starter-sword');
    if (edge.visible) {
      edge.x=anchor.x;edge.y=anchor.y;edge.rotation=anchor.rotation;edge.scaleX=anchor.length/38;
      const style=profession+':'+equipped('weapon');
      if(edgeStyle!==style) {
        edgeStyle=style;
        const g=edge.graphics;
        // Inlay the painted asset; a second full-size icon would obscure
        // the original guard, bow limbs or staff head during rotation.
        g.clear();
        if(profession==='guard') {
          g.lineStyle(2.1,0xf7b044,.72).moveTo(-18,0).lineTo(19,0)
            .lineStyle(.8,0xfff5d8,.95).moveTo(-17,-.6).lineTo(18,0)
            .lineStyle(1.4,0xfbd07d,.94).moveTo(-18,-5).lineTo(-16,0).lineTo(-18,5);
        } else if(profession==='ritualist') {
          g.lineStyle(1.1,0xffdd85,.88).drawCircle(19,0,5.7)
            .lineStyle(0).beginFill(0xb9fff0).drawCircle(19,0,2.1).endFill();
        } else {
          g.lineStyle(1,0x8cdedf,.92).moveTo(-11,0).lineTo(-4,-1.4).lineTo(7,0)
            .lineStyle(0).beginFill(0xffdf8e).drawCircle(-7,0,1.7).endFill();
        }
      }
    }
    const wind = equipped('weapon') === 'wind-sword';
    const pulse = reducedMotion ? 1 : 1 + Math.sin(time * 3.8) * .08;
    const striking = hero.action.release>.25;
    weaponGlow.x = anchor.x;
    weaponGlow.y = anchor.y;
    weaponGlow.rotation = anchor.rotation;
    weaponGlow.scaleX = anchor.length / 112 / art.res;
    weaponGlow.scaleY = (profession==='guard'?(steel?.59:.24):.18) / art.res;
    weaponGlow.alpha = (profession==='guard'?(steel?.7:.2):.16) * pulse + (striking ? .17 : 0);
    weaponGlow.sharedMaterial = profession==='ranger'||wind ? TEAL_LIGHT : GOLD_LIGHT;
    weaponFlare.x = anchor.tipX;
    weaponFlare.y = anchor.tipY;
    weaponFlare.scaleX = weaponFlare.scaleY = (profession==='ritualist'?.33:steel?.49:.19) / art.res;
    weaponFlare.alpha = profession==='ritualist'?.45* pulse:steel?.55*pulse:.17;
    const glow=(time-glintAt)/.32;
    if (edge.visible && glow<1 && !reducedMotion) {
      weaponFlare.x=anchor.x+(glow*2-1)*(anchor.tipX-anchor.x);
      weaponFlare.y=anchor.y+(glow*2-1)*(anchor.tipY-anchor.y);
      weaponFlare.scaleX=weaponFlare.scaleY=.83/art.res;
      weaponFlare.alpha=1;
      weaponGlow.alpha=.95;
    }
    weaponFlare.sharedMaterial = profession==='ranger'||wind ? TEAL_LIGHT : GOLD_LIGHT;
    if(hero.action.charge>0) {
      const energy=hero.action.charge*(reducedMotion?.42:1);
      weaponFlare.alpha=Math.min(1,weaponFlare.alpha+.67*energy);
      weaponFlare.scaleX=weaponFlare.scaleY=weaponFlare.scaleX+.76*energy/art.res;
      weaponGlow.alpha=Math.min(1,weaponGlow.alpha+.58*energy);
    }
    armorGlow.visible = shoulderLeft.visible = shoulderRight.visible = armor;
    if (armor) {
      armorGlow.x = striking ? 5 : 0;
      armorGlow.y = -62;
      armorGlow.scaleX = 1.16 / art.res;
      armorGlow.scaleY = 1.65 / art.res;
      armorGlow.alpha = .25 * pulse;
      for (let i = 0; i < shoulderNodes.length; i++) {
        const node = shoulderNodes[i];
        const at=point(hero.bones.chest,i?17:-17,-76);
        node.x=at.x; node.y=at.y;
        node.scaleX = node.scaleY = .31 / art.res;
        node.alpha = .5 * pulse;
      }
    }
    const ringSlot = Object.hasOwn(state.equipment ?? {}, 'ring') ? 'ring' : 'charm', ringId = equipped(ringSlot);
    const ringKey = `item:${ringId}`;
    charm.visible = charmGlow.visible = Boolean(ringId && art.frames[ringKey]);
    charmSigil.visible = charm.visible && ['jade-seal', 'storm-ring'].includes(ringId);
    if (charm.visible) {
      setFrame(charm, ringKey);
      // The grip is the endpoint opposite the tip, not a floating waist charm.
      charm.x = charmGlow.x = charmSigil.x = anchor.x * 2 - anchor.tipX + 1;
      charm.y = charmGlow.y = charmSigil.y = anchor.y * 2 - anchor.tipY + 1;
      charm.scaleX = charm.scaleY = .25 / art.res;
      charm.alpha = 1;
      charm.sharedMaterial = null;
      charmGlow.scaleX = charmGlow.scaleY = .25 / art.res;
      charmGlow.alpha = .5 * pulse;
      charmSigil.scaleX = charmSigil.scaleY = .14 / art.res;
      charmSigil.alpha = .55;
      charmSigil.rotation = reducedMotion ? 0 : time * 15;
    }
    const offhandId = equipped('offhand'), offhandKey = `item:${offhandId}`;
    offhand.visible = Boolean(offhandId && art.frames[offhandKey]);
    if (offhand.visible) {
      setFrame(offhand, offhandKey);
      const back = hero.frameKey.includes('Back'), attacking = hero.frameKey.endsWith(':attack'), hurt = hero.frameKey.endsWith(':hurt');
      const frame = art.frames[hero.frameKey], point = frame?.offhandAnchor ?? {
        x: back ? hurt ? -2 : attacking ? -29 : -31 : hurt ? 9 : 21,
        y: back ? -88 : -73, width: back ? 46 : 48, height: 52, rotation: back ? 17 : -13
      };
      const bone=hero.bones.elbow;
      offhand.x=bone.a*point.x-bone.b*point.y+bone.x;
      offhand.y=bone.b*point.x+bone.a*point.y+bone.y;
      offhand.rotation=(point.rotation??0)+degrees(Math.atan2(bone.b,bone.a));
      const icon = art.frames[offhandKey];
      offhand.scaleX = (point.width ?? 48) / icon.w / art.res;
      offhand.scaleY = (point.height ?? 52) / icon.h / art.res;
      offhand.sharedMaterial = offhandId === 'vanguard-shield' ? JADE : null;
    }
    const bootsId=equipped('boots');
    frameStats.gearGlows = 2 + (armor ? 3 : 0) + (charm.visible ? 1 : 0) + (charmSigil.visible ? 1 : 0);
    frameStats.gear = { weapon: equipped('weapon') ?? null, offhand: offhand.visible ? offhandId : null,
      boots: bootsId??null, ring: charm.visible ? ringId : null, heroFrame: hero.frameKey,
      bootsFrame: bootsId ? hero.frameKey : null };
  }
  function updateArtifact(state, dt) {
    const ring = state.artifact;
    artifact.visible = Boolean(ring && ring.phase !== 'idle');
    artifactGlow.visible = artifact.visible;
    if (!artifact.visible) { lastRing = null; ringClock = 0; return; }
    const returning = ring.phase === 'return';
    artifact.x = ring.x;
    artifact.y = ring.y - 22;
    artifact.rotation = time * (returning ? -680 : 680);
    artifact.sharedMaterial = returning ? JADE : GOLD;
    artifact.scaleX = artifact.scaleY = 1.12 / art.res;
    artifactGlow.x = artifact.x;
    artifactGlow.y = artifact.y;
    artifactGlow.scaleX = artifactGlow.scaleY = (returning ? 1.5 : 1.25) / art.res;
    artifactGlow.alpha = .7;
    artifactGlow.sharedMaterial = returning ? JADE_LIGHT : GOLD_LIGHT;
    ringClock += dt;
    const direction = lastRing ? Math.atan2(ring.y - lastRing.y, ring.x - lastRing.x) : Math.atan2(ring.dy, ring.dx);
    if (ringClock >= (reducedMotion ? .12 : .035)) {
      ringClock %= reducedMotion ? .12 : .035;
      spawnFx(returning ? 'fx-ringreturn' : 'fx-ringtrail', ring.x, ring.y - 22,
        { life: returning ? .24 : .2, scale: 1.15, stretch: 1.35, rotation: degrees(direction),
          tint: returning ? JADE_LIGHT : GOLD_LIGHT, endScale: .52, alpha: .92 });
      spawnFx('fx-streak', ring.x - Math.cos(direction) * 23, ring.y - 22 - Math.sin(direction) * 23,
        { life: .14, scale: .82, stretch: 1.3, rotation: degrees(direction),
          tint: returning ? JADE_LIGHT : GOLD_LIGHT, endScale: .4, alpha: .8 });
    }
    lastRing = { x: ring.x, y: ring.y };
  }
  function updateEffects(dt) {
    for (let i = effects.length - 1; i >= 0; i--) {
      const fx = effects[i];
      fx.age += dt;
      if (fx.age >= fx.life) {
        fx.body.visible = false;
        effects.splice(i, 1);
        effectPool.push(fx);
        continue;
      }
      if (fx.age < 0) { fx.body.visible = false; continue; }
      fx.body.visible = true;
      const p = fx.age / fx.life;
      if (fx.frames) setFrame(fx.body, `${fx.kind}:${Math.min(fx.frames - 1, Math.floor(p * fx.frames))}`);
      fx.body.x = fx.x + fx.vx * fx.age;
      fx.body.y = fx.y + fx.vy * fx.age + fx.gravity * fx.age * fx.age / 2;
      fx.body.alpha = fx.alpha * Math.pow(1 - p, fx.frames ? .55 : .85);
      fx.body.rotation = fx.rotation + fx.spin * fx.age;
      const scale = fx.scale * (1 + (fx.endScale - 1) * p) / art.res;
      fx.body.scaleX = scale * fx.stretch * (fx.flipX ? -1 : 1);
      fx.body.scaleY = scale;
    }
    for (let i = numbers.length - 1; i >= 0; i--) {
      const n = numbers[i];
      n.age += dt;
      if (n.age > .72) { n.root.visible = false; numbers.splice(i, 1); numberPool.push(n); continue; }
      n.root.x = n.x;
      n.root.y = n.y - damageLift(n.age);
      const punch = reducedMotion ? 1 : 1 + .17 * Math.max(0, 1 - n.age / .12);
      n.root.scaleX = n.root.scaleY = punch;
      n.root.alpha = clamp((.72 - n.age) / .25, 0, 1);
    }
  }
  function update(state, dt = 1 / 60, list = [], tideGuide = null) {
    if (disposed || !state || !MAPS[state.mapId]) return;
    dt = clamp(Number.isFinite(dt) ? dt : 0, 0, .2);
    time += dt;
    if (lastState !== state || activeMap !== state.mapId) changeMap(state);
    lastState = state;
    events(state, list);
    updateCamera(state, dt);
    drawWarnings(state);
    drawTideRoute(state, tideGuide);
    drawPath(state);
    const equipped = slot => state.inventory?.find(item => item.uid === state.equipment?.[slot])?.itemId;
    const armor = equipped('armor') === 'scale-armor', steel = ['iron-sword', 'wind-sword'].includes(equipped('weapon'));
    const profession=state.profession??'guard';frameStats.profession=profession;
    const requestedKind = profession==='ritualist'||profession==='ranger'?profession:armor ? (steel ? 'heroEliteSteel' : 'heroElite') : (steel ? 'heroSteel' : 'hero');
    const heroKind = art.frames[`${requestedKind}:0`] ? requestedKind : armor ? 'heroElite' : 'hero';
    bodyFrame(hero, heroShadow, heroKind, state.hero, 'hero', dt, equipped('boots'));
    updateGear(state, armor, steel, equipped);
    const depth = [...scenery[activeMap], { node: gearBack, y: state.hero.y - .1, id: 'gear-back' },
      { node: hero, y: state.hero.y, id: 'hero' }, { node: gearFront, y: state.hero.y + .1, id: 'gear-front' }], seen = new Set();
    for (const npc of MAPS[activeMap].npcs) {
      const requested = art.frames[`${npc.id}:0`] ? npc.id : npc.artKind ?? (npc.id === 'elder' ? 'elder' : 'smith');
      const kind = art.frames[`${requested}:0`] ? requested : 'elder', entry = actorEntry(`npc:${npc.id}`, kind);
      seen.add(entry.id);
      entry.bar.visible = false;
      const frame = bodyFrame(entry.body, entry.shadow, kind, { ...npc, facing: Math.PI / 2 }, entry.id, dt);
      if (entry.tag) placeNameplate(entry.tag, npc.x, npc.y - (frame?.pivotY ?? 100) - 17);
      depth.push({ node: entry.body, y: npc.y, id: entry.id });
    }
    beacon.visible = false;
    for (const foe of state.enemies) {
      const kind = art.frames[`${foe.kind}:0`]?foe.kind:foe.artKind ?? foe.kind, entry = actorEntry(foe.id, kind);
      seen.add(entry.id);
      const frame = bodyFrame(entry.body, entry.shadow, kind, foe, foe.id, dt);
      health(entry, foe, frame);
      if (entry.body.visible && entry.body.cover?.weight>.5 && Math.abs(entry.body.x-hero.x)<(foe.boss?59:41)) {
        if (!beacon.visible) beacon.y = hero.y-127;
        beacon.visible = true;
        beacon.x = hero.x;
        if (entry.bar.visible && Math.abs(entry.bar.y-beacon.y)<14) beacon.y=entry.bar.y-14;
      }
      depth.push({ node: entry.body, y: foe.y, id: entry.id });
    }
    for (const [id, entry] of actors) if (!seen.has(id)) { entry.body.visible = entry.bar.visible = entry.shadow.visible = entry.channel.visible = entry.aura.visible = false; if (entry.tag) entry.tag.visible = false; }
    const liveDrops = new Set();
    for (const drop of state.drops) {
      const legacy = drop.itemId === 'gold' ? 'gold' : drop.itemId === 'potion' ? 'potion'
        : drop.itemId.includes('armor') ? 'armor' : drop.itemId.includes('sword') ? 'sword' : 'seal';
      const key = art.frames[`item:${drop.itemId}`] ? `item:${drop.itemId}` : legacy;
      if (!drops.has(drop.id)) drops.set(drop.id, { body: sprite(key, depthLane),
        glow: sprite('fx-sigil', underLane), beam: sprite('fx-streak', depthLane) });
      const entry = drops.get(drop.id);
      setFrame(entry.body, key);
      liveDrops.add(drop.id);
      entry.body.visible = entry.glow.visible = true;
      const rare = !['gold', 'potion', 'qingxin-herb', 'scrap-iron'].includes(drop.itemId);
      const seal = ['jade-seal', 'storm-ring', 'verdant-ring', 'wind-sword', 'wind-boots'].includes(drop.itemId);
      entry.beam.visible = rare;
      entry.body.x = drop.x;
      entry.body.y = drop.y - 10 + (reducedMotion ? 0 : Math.sin(time * 2.2 + drop.x) * 1.5);
      const f = art.frames[key], itemScale = f && f.w > 48 ? 36 / f.w : 1;
      entry.body.scaleX = entry.body.scaleY = itemScale / art.res;
      entry.glow.x = drop.x;
      entry.glow.y = drop.y;
      entry.glow.scaleX = (rare ? .67 : .25) / art.res;
      entry.glow.scaleY = (rare ? .36 : .13) / art.res;
      entry.glow.alpha = rare ? .8 : .32;
      entry.glow.sharedMaterial = seal ? JADE_LIGHT : GOLD_LIGHT;
      if (rare) {
        entry.beam.x = drop.x;
        entry.beam.y = drop.y - 31;
        entry.beam.rotation = -90;
        entry.beam.scaleX = .62 / art.res;
        entry.beam.scaleY = .85 / art.res;
        entry.beam.alpha = reducedMotion ? .65 : .65 + Math.sin(time * 3 + drop.x) * .1;
        entry.beam.sharedMaterial = seal ? JADE_LIGHT : GOLD_LIGHT;
        depth.push({ node: entry.beam, y: drop.y - .1, id: `beam:${drop.id}` });
      }
      depth.push({ node: entry.body, y: drop.y, id: `drop:${drop.id}` });
    }
    for (const [id, drop] of drops) if (!liveDrops.has(id)) drop.body.visible = drop.glow.visible = drop.beam.visible = false;
    updateGatherables(state, depth);
    updateAmbient(dt, depth);
    depth.sort((a, b) => a.y - b.y || a.id.localeCompare(b.id));
    commitDepthOrder(depthLane, depth);
    updateArtifact(state, dt);
    updateProjectiles(state);
    const elder = MAPS[activeMap].npcs.find(npc => npc.id === 'elder');
    quest.visible = Boolean(elder && (['unaccepted', 'return'].includes(state.quest?.stage)
      || state.quest?.stage === 'complete' && ['locked', 'offer', 'return'].includes(state.chapter?.stage)));
    if (quest.visible) {
      quest.x = elder.x;
      const frame = art.frames['elder:0'];
      quest.y = elder.y - (frame?.pivotY ?? 96) - 8 + (reducedMotion ? 0 : Math.sin(time * 2) * 2);
    }
    updateEffects(dt);
    frameStats.actors = seen.size + 1;
    frameStats.scenery = scenery[activeMap].length;
    frameStats.effects = effects.length;
    frameStats.effectsCreated = fxMade;
  }
  function resize(w, h) {
    if (disposed) return;
    width = Math.max(1, w);
    height = Math.max(1, h);
    camera.width = width;
    camera.height = height;
    if (lastState) updateCamera(lastState, 0, true);
  }
  scope.use({ dispose() { disposed = true; } });
  return { root, update, resize, camera, stats: frameStats, prepareMap, warmMaps, hasMap: id => !!grounds[id],
    readyMaps: () => Object.keys(grounds),
    worldAt: (x, y) => ({ x: (x - frameStats.shakeX) / camera.zoom + camera.x, y: (y - frameStats.shakeY) / camera.zoom + camera.y }),
    screenAt: (x, y) => ({ x: (x - camera.x) * camera.zoom + frameStats.shakeX, y: (y - camera.y) * camera.zoom + frameStats.shakeY }),
    dispose() { if (!disposed) { disposed = true; root.visible = false; } }
  };
}
