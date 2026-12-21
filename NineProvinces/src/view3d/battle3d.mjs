// 地图上的战斗：战场就是天下图上的那一片格子，镜头飞过去，战场外的地暗下来；各部兵马按所在的格子站阵，走动时平滑
// 地挪过去，接敌就前冲后撤，溃逃时四散；城上的守兵站在城墙顶。头顶是部队的名牌，掉兵时冒出伤害数字，放战法时
// 战法名以大字浮现、火攻点起火焰，弓弩部队射出一阵阵箭雨，城门被攻破时门扇倒下。
// The battle on the map: the field is that stretch of the realm's hexes; the camera flies there and the land outside
// the field dims. Each unit stands in formation on its hex and slides smoothly as it moves, lunges and falls back in a
// melee, scatters when routed; defenders on the walls stand on the wall top. Over each unit is its plate; losses rise as
// numbers, a tactic's name appears in large characters, fire tactics set flames, bows loose volleys of arrows, and the
// gate's leaves fall when it is broken.
import {
  InstancedMesh3D,
  Mesh3D,
  Texture3D,
  createBoxGeometry3D,
  createGradientCubeTexture3D,
  createParticleEmitter3D,
  createRingGeometry3D,
  createStandardMaterial3D,
  linearColor3D,
  mat4Compose,
  quatFromEuler
} from '@egret/engine/world3d';
import { UNITS } from '../data/battle.mjs';
import { TACTICS } from '../data/tactics.mjs';
import { nm } from '../i18n.mjs';
import { distance, neighbours, ring as hexRing, tacticPreview } from '../sim/battle.mjs';
import { FERRY_HOLD_SECONDS } from '../sim/battle-ferry.mjs';
import { HEX_W, hexCenter } from '../sim/hexgrid.mjs';
import { FOOTPRINTS } from '../sim/land.mjs';
import { STUDY_DISTANCE, clearBearing } from './city-camera.mjs';
import { wallTop } from './cities.mjs';
import { battleFigureOf, isSiegeFigure } from './troops.mjs';
import {formationSlots, freshAttack, createSiegeLighting, battleCameraFrame} from './battle-staging.mjs';
import { createNativeBattleMarkers } from './native-battle-markers.mjs';
import {createBattleReframeGate,battleReframeIndices,chooseBattleLocateAnchor,locateCameraOffset} from './battle-viewport-reframe.mjs';
import { catapultStone, CATAPULT_ARM_PIVOT, CATAPULT_LOAD_POINT, TOWER_DECK_PIVOT, TOWER_DECK_PITCH } from './siege-tall-equipment.mjs';
import { RIM } from './siege-ram.mjs';
import { catapultPitch, siegeMount, CATAPULT_RELEASE_PITCH, CATAPULT_RELEASE_TIME, CATAPULT_RESET_TIME } from './siege-motion.mjs';
import { createSiegeShots } from './siege-shots.mjs';
import { createSiegeAir } from './siege-air.mjs';
import { stageColumn } from './nanpi-column.mjs';
import { createPortal, portalFrame } from './siege-portal.mjs';


function softDot() {
  const n = 32,
    data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const d = Math.hypot(x - n / 2 + 0.5, y - n / 2 + 0.5) / (n / 2);
      const a = Math.max(0, 1 - d) ** 1.6;
      data.set([255, 255, 255, Math.round(a * 255)], (y * n + x) * 4);
    }
  return new Texture3D({ width: n, height: n, data }, { colorSpace: 'srgb' });
}

/**
 * Lay the battle over the realm. The attached Play host draws native unit plates and calligraphy;
 * on hears taps on units and hexes.
 */
export function createBattle3D(realm, b, { colours, side, rulers, on, calm, canDeploy, showMarkers=()=>true, isPaused=()=>false }) {
  const { scene, land, troops, camera, rig } = realm;
  const siegeSample = b.setup.presentation === 'nanpi-sunset';
  const tacticalFormation = siegeSample || (b.setup.kind === 'field' && !b.setup.special);
  const sunset = siegeSample ? createGradientCubeTexture3D([83,103,137],[224,160,96],[109,91,69],32) : null;
  const lightLease = siegeSample ? createSiegeLighting(realm.stage,sunset) : null;
  // The existing lighting lease restores every borrowed light and the
  // environment when leaving this presentation. Lift the blue shadow fill
  // so layered dark cloth remains visible against the amber field.
  const dayFog = scene.fog;
  const studyHaze=[.241,.121,.112],fieldHaze=[.89,.498,.281];
  const duskFog = {kind:'linear',color:[.89,.498,.281],near:0,far:0};
  if (siegeSample && realm.stage?.sun && realm.stage.sky) {
    realm.stage.sun.color.set([1,.58,.317]);
    realm.stage.sky.color.set([.58,.684,.92]);
    realm.stage.sky.groundColor.set([.46,.33,.288]);
    realm.stage.sky.intensity=.82;
    scene.environmentIntensity=.275;
  }
  realm.select?.({});
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const isCalm = () => Boolean(calm?.() || reduced?.matches);
  const n = b.tiles.length;
  // Where each hex is on the map, and the height a soldier stands at there.
  const place = b.setup.place?.node ? FOOTPRINTS[b.setup.place.node] : null;
  const top = place && b.setup.kind === 'siege' ? wallTop(place) : null;
  const pos = Array.from({ length: n }, (_, i) => {
    const [wc, wr] = b.world[i];
    const p = hexCenter(wc, wr);
    const ground = Math.max(0, land.heightAt(p.x, p.z));
    const tile = b.tiles[i];
    const water = tile === 'water' || tile === 'ship';
    return { x: p.x, z: p.z, y: tile === 'wall' && top !== null ? top : water ? Math.max(ground, 0) : ground, water };
  });
  let minX = Infinity,
    minZ = Infinity,
    maxX = -Infinity,
    maxZ = -Infinity;
  for (const p of pos) (minX = Math.min(minX, p.x)), (minZ = Math.min(minZ, p.z)), (maxX = Math.max(maxX, p.x)), (maxZ = Math.max(maxZ, p.z));
  const centre = { x: (minX + maxX) / 2, z: (minZ + maxZ) / 2 };
  let introFramed=false,lastOrderFrame='',framing=null;
  const viewportReframe=createBattleReframeGate();
  function frameScene(indices, seconds=.6, entering=false) {
    const points=indices.map(i=>pos[i]).filter(Boolean);if(!points.length)return;
    const r=realm.canvasRect(),host=realm.uiHost,mapper=host.mapper(),safe=host.metrics().safe;
    const lo=mapper.toScene(safe.x,safe.y),hi=mapper.toScene(safe.x+safe.width,safe.y+safe.height);
    const field={width:r.width,height:r.height,left:Math.max(20,lo.x+12),right:Math.min(r.width-20,hi.x-12),top:Math.max(20,lo.y+12),bottom:Math.min(r.height-25,hi.y-12)};
    for(const rect of host.mapOcclusionRects()){
      const a=mapper.toScene(rect.x,rect.y),b=mapper.toScene(rect.x+rect.width,rect.y+rect.height),w=b.x-a.x;
      if(w>r.width*.55&&a.y<r.height*.2)field.top=Math.max(field.top,b.y+12);
      else if(w<r.width*.4&&a.x<r.width*.2)field.left=Math.max(field.left,b.x+12);
      else if(w<r.width*.45&&b.x>r.width*.8)field.right=Math.min(field.right,a.x-12);
      else if(a.y>r.height*.35)field.bottom=Math.min(field.bottom,a.y-12);
    }
    const target=battleCameraFrame(points,field,siegeSample);framing={...target,field,indices:indices.slice()};
    follow=null;
    // Enter close to the destination; flying from the title's distant capital
    // leaves a nominally ready deployment looking at empty ground for a second.
    if(entering)rig.jumpTo(target.x,target.z+4,target.distance*1.04);
    rig.glideTo(target.x,target.z,target.distance,isCalm()?0:seconds);
  }
  land.setField([minX - HEX_W / 2, minZ - HEX_W / 2, maxX + HEX_W / 2, maxZ + HEX_W / 2]);
  // Look between the two sides where they will meet: the gate, or the middle of the defenders, and the attackers' line.
  const meanOf = (side) => {
    const list = b.units.filter((u) => u.side === side && u.pos >= 0).map((u) => pos[u.pos]);
    if (!list.length) return centre;
    return { x: list.reduce((a, p) => a + p.x, 0) / list.length, z: list.reduce((a, p) => a + p.z, 0) / list.length };
  };
  const front = b.gate ? pos[b.gate.at] : meanOf(1),
    them = meanOf(0);
  const openingDistance = Math.max(siegeSample?44:48, Math.min(siegeSample?60:72, Math.hypot(front.x-them.x,front.z-them.z)*1.35));
  rig.glideTo((front.x+them.x)/2, (front.z+them.z)/2+2, openingDistance, 1.2);
  const cols = colours.map((c) => linearColor3D(c));

  // ——— Selection ring and the gate ———
  const ringMaterial = createStandardMaterial3D({ color: 0xf3cf6a, emissive: 0xf3cf6a, emissiveIntensity: 1.5, roughness: 1, metallic: 0 });
  ringMaterial.depthWrite = false;
  const ring = new Mesh3D(createRingGeometry3D({ innerRadius: 1.15, outerRadius: 1.32, thetaSegments: 48 }), ringMaterial);
  ring.setRotation(-Math.PI / 2, 0, 0);
  ring.visible = false;
  ring.pickable = false;
  scene.addChild(ring);
  const own = [ring];
  const flat = [0, 0, 0, 1];
  quatFromEuler(flat, -Math.PI / 2, 0, 0);
  const cellGeometry = createRingGeometry3D({ innerRadius: 1.53, outerRadius: 1.64, thetaSegments: 6, thetaStart: Math.PI / 6 });
  const makeCells = (colour, opacity, through = false) => {
    const material = createStandardMaterial3D({ color: colour, emissive: colour, emissiveIntensity: .9, opacity, roughness: 1, depthWrite: false, depthTest: !through, side: 'double' });
    const mesh = new InstancedMesh3D(cellGeometry, material, n);
    // Markings, not objects: since Egret 7.3 the shadow pass tests depth for every
    // caster, so one that cast would print a hex ring or route on the ground.
    mesh.castShadow = false;
    mesh.count = 0; mesh.pickable = false; mesh.frustumCulled = false;scene.addChild(mesh);own.push(mesh);return mesh;
  };
  const rangeCells = makeCells(0x84aeb2, .55), targetCells = makeCells(0xe8bb61, .9), dangerCells = makeCells(0xcb6650, .8, true);
  rangeCells.name='battle-range';targetCells.name='battle-order';dangerCells.name='battle-area-preview';
  const lineGeometry=createBoxGeometry3D({width:siegeSample?.165:.075,height:.045,depth:1});
  const makeOrderLines=colour=>{
    const mesh=new InstancedMesh3D(lineGeometry,createStandardMaterial3D({color:colour,emissive:colour,emissiveIntensity:.8,roughness:1,depthTest:false,depthWrite:false}),n);
    mesh.castShadow=false;
    mesh.count=0;mesh.pickable=false;mesh.frustumCulled=false;scene.addChild(mesh);own.push(mesh);return mesh;
  };
  const routeLines=makeOrderLines(0x9bd5cf),attackLine=makeOrderLines(0xe38462);
  const flankOwn = makeOrderLines(0xebc972), flankFoe = makeOrderLines(0xe68065);
  const flankCues = [null, null];
  const previewLines=makeOrderLines(0xe8cb85),previewCells=makeCells(0xe8cb85,.95,true);
  previewLines.name='battle-pending-route';previewCells.name='battle-pending-order';
  routeLines.name='battle-route-lines';attackLine.name='battle-target-line';
  const lineMatrix=new Float32Array(16),lineRotation=[0,0,0,1];
  function orderSegment(mesh,index,from,to){
    const a=pos[from],c=pos[to];if(!a||!c||index>=n)return index;
    const length=Math.hypot(c.x-a.x,c.z-a.z);if(length<.001)return index;
    quatFromEuler(lineRotation,0,Math.atan2(c.x-a.x,c.z-a.z),0);
    mat4Compose(lineMatrix,[(a.x+c.x)/2,Math.max(a.y,c.y)+.25,(a.z+c.z)/2],lineRotation,[1,1,length]);mesh.setMatrixAt(index,lineMatrix);return index+1;
  }
  let viewPhase = 'deploy', armedTactic = null, previewKey = '', pendingOrder = null;
  const previewMatrix = new Float32Array(16);
  function putCells(mesh, cells) {
    let count = 0;
    for (const i of cells) {
      const p = pos[i];if (!p || count >= n) continue;
      mat4Compose(previewMatrix, [p.x, p.y + .14, p.z], flat, [1, 1, 1]);mesh.setMatrixAt(count++, previewMatrix);
    }
    mesh.count = count;
  }

  let commandPaths;
  function drawCommandPlan(orders) {
    if (orders.some(order => order.valid) && !commandPaths) {
      const create = colour => ({ lines: makeOrderLines(colour), cells: makeCells(colour, .78, true) });
      commandPaths = { move: create(0x88d4d6), attack: create(0xe8a27a) };
      commandPaths.move.lines.name = 'battle-plan-moves';
      commandPaths.attack.lines.name = 'battle-plan-attacks';
    }
    if (!commandPaths) return;
    for (const [kind, { lines, cells }] of Object.entries(commandPaths)) {
      let count = 0;
      const destinations = new Set();
      for (const order of orders) {
        if (!order.valid || order.kind !== kind) continue;
        let from = b.units[order.unit]?.pos;
        if (from === undefined || from < 0) continue;
        for (const at of order.path) {
          count = orderSegment(lines, count, from, at);
          from = at;
        }
        if (kind === 'attack') count = orderSegment(lines, count, from, order.hex);
        destinations.add(order.hex);
      }
      lines.count = count;
      putCells(cells, destinations);
    }
  }
  // Match the simulation's target footprint, including its three-hex line order.
  function tacticCells(u, tc, centre) {
    if (tc.shape === 'ring1' || tc.shape === 'ring2') return hexRing(centre, tc.shape === 'ring1' ? 1 : 2);
    if (tc.shape === 'line') {
      const cells = [centre];let at = centre;
      for (let k = 0; k < 2; k++) { const next = neighbours(at).slice().sort((x, y) => distance(y, u.pos) - distance(x, u.pos))[0];if (next === undefined) break;cells.push(next);at = next; }
      return cells;
    }
    if (tc.shape === 'one') return [centre];
    return b.units.filter(o => !o.gone && o.pos >= 0 && o.side !== u.side).map(o => o.pos);
  }
  function refreshPreview() {
    const u = selected !== null ? b.units[selected] : null;
    const key = [viewPhase, selected, u?.pos,u?.order,u?.goal,u?.path?.join(','),u?.target?.id,u?.intent,u?.intentAnchor, armedTactic?.tactic,armedTactic?.target, pendingOrder?.unit,pendingOrder?.kind,pendingOrder?.hex,pendingOrder?.target,pendingOrder?.valid,pendingOrder?.path?.join(','), hoverHex, goalHex, b.units.map(o => o.gone ? -1 : o.pos).join(',')].join('|');
    if (key === previewKey) return;previewKey = key;
    rangeCells.count = targetCells.count = dangerCells.count = 0;
    routeLines.count=attackLine.count=0;
    previewLines.count=previewCells.count=0;
    if(siegeSample) {
      const focus=Boolean(pendingOrder);
      previewLines.material.emissiveIntensity=focus?1.6:.8;
      rangeCells.visible=!focus;
      ringMaterial.emissiveIntensity=focus?2.4:1.5;
    }
    targetable.clear();
    if (study || !u || u.gone || u.pos < 0 || u.side !== side||viewPhase==='result') return;
    if (viewPhase === 'deploy') {
      putCells(rangeCells, pos.flatMap((_, i) => canDeploy?.(u, i) ? [i] : []));
      return;
    }
    const tc = armedTactic ? TACTICS[armedTactic.tactic] : null;
    const reach = tc ? tacticPreview(b,u,tc.id).reach : UNITS[u.kind].range;
    putCells(rangeCells, !tc && u.intent === 'guard' && Number.isInteger(u.intentAnchor)
      ? hexRing(u.intentAnchor, 2) : hexRing(u.pos, reach));
    if (pendingOrder && !tc) {
      const ordered=b.units[pendingOrder.unit];
      if(ordered&&!ordered.gone){
        const colour=pendingOrder.valid?0xf0d391:0xcf765b;
        previewLines.material.setColor(colour);previewLines.material.setEmissive(colour);previewCells.material.setColor(colour);previewCells.material.setEmissive(colour);
        let previous=ordered.pos,count=0;
        for(const at of pendingOrder.path??[]){count=orderSegment(previewLines,count,previous,at);previous=at;}
        previewLines.count=count;
        const destination=pendingOrder.gate?pendingOrder.hex:pendingOrder.kind==='attack'?b.units[pendingOrder.target]?.pos:pendingOrder.hex;
        if(Number.isInteger(destination)&&destination>=0)putCells(previewCells,[destination]);
      }
      return;
    }
    if (!tc) {
      let previous=u.pos,count=0;for(const at of u.path??[]){count=orderSegment(routeLines,count,previous,at);previous=at;}routeLines.count=count;
      const foe=u.order==='attack'&&u.target&&!u.target.gone?u.target:null;
      if(foe)attackLine.count=orderSegment(attackLine,0,u.pos,foe.pos);
      const goal=foe?.pos??u.goal;if(goal!==null)putCells(targetCells,[goal]);return;
    }
    const target=armedTactic.target!=null?b.units[armedTactic.target]:b.units.find(o=>!o.gone&&o.pos===hoverHex&&o.side!==u.side);
    for(const o of b.units)if(o.side!==u.side&&tacticPreview(b,u,tc.id,o).valid)targetable.add(o.id);
    const preview=tacticPreview(b,u,tc.id,target);if(preview.valid)putCells(dangerCells,preview.hexes);
  }
  const gateHex = b.gate ? pos[b.gate.at] : null;
  const gateArt = gateHex && place?.kind==='city' ? portalFrame(place,gateHex) : gateHex;
  if (siegeSample && gateArt) stageColumn(scene,land,gateArt,FOOTPRINTS.pingyuan,own);
  const portal = gateArt && place?.kind==='city' ? createPortal(scene,gateArt) : null;
  let gateMesh = null, gateYaw = 0, gateImpact = 0, gateFall = 0;
  if (gateHex && !portal) {
    gateYaw = place ? Math.atan2(gateHex.x - place.x, gateHex.z - place.z) : 0;
    gateMesh = new Mesh3D(createBoxGeometry3D({ width: .95, height: .95, depth: .25 }), createStandardMaterial3D({ color: 0x5a3a22, roughness: .8, metallic: .1 }));
    gateMesh.setPosition(gateHex.x, (place?.level ?? gateHex.y) + .47, gateHex.z);
    gateMesh.setRotation(0, gateYaw, 0);
    gateMesh.castShadow = true;
    scene.addChild(gateMesh);
    own.push(gateMesh);
  }
  const keepRing=(siegeSample||b.ferry)&&b.keep!==null?new Mesh3D(createRingGeometry3D({innerRadius:1.25,outerRadius:1.4,thetaSegments:48}),createStandardMaterial3D({color:0xd4b16f,emissive:0xd4b16f,emissiveIntensity:.8,roughness:1,opacity:.65,depthWrite:false,side:'double'})):null;
  if(keepRing){const p=pos[b.keep];keepRing.name=b.ferry?'battle-crossing-objective':'battle-keep-objective';keepRing.setPosition(p.x,p.y+.12,p.z);keepRing.setRotation(-Math.PI/2,0,0);keepRing.pickable=false;scene.addChild(keepRing);own.push(keepRing);}

  // ——— Fire and dust ———
  const dot = softDot();
  const sand = siegeSample ? createSiegeAir(scene,dot,b.wind,realm.stage?.app?.quality==='low',portal&&gateArt,top) : null;
  const gateHealth = Math.max(1,b.gate?.hp??1);
  function releaseEmitter(e) {
    scene.removeChild(e);
    e.geometry.dispose();
    e.material.dispose();
  }
  const fires = new Map();
  const fireOptions = { capacity: 160, rate: 34, lifetime: [0.5, 1.1], speed: [0.4, 1.1], direction: [0, 1, 0], spread: 0.5, gravity: [0, 1.2, 0], drag: 0.6, startSize: 0.55, endSize: 0.15, startColor: [1, 0.62, 0.18], endColor: [0.55, 0.12, 0.04], startOpacity: 0.95, endOpacity: 0, shape: 'sphere', radius: 0.7, map: dot, blending: 'additive' };
  const smokeOptions = { capacity: 90, rate: 10, lifetime: [1.4, 2.6], speed: [0.4, 0.9], direction: [0, 1, 0], spread: 0.35, gravity: [0.3, 0.5, 0], drag: 0.3, startSize: 0.6, endSize: 2.2, startColor: [0.25, 0.22, 0.2], endColor: [0.45, 0.43, 0.42], startOpacity: 0.55, endOpacity: 0, shape: 'sphere', radius: 0.6, map: dot };
  function fireAt(i) {
    const p = pos[i];
    const flame = createParticleEmitter3D(fireOptions),
      smoke = createParticleEmitter3D(smokeOptions);
    for (const e of [flame, smoke]) {
      e.setPosition(p.x, p.y + 0.3, p.z);
      e.pickable = false;
      scene.addChild(e);
    }
    flame.name='battle-fire';smoke.name='battle-smoke';
    fires.set(i, { flame, smoke });
  }
  const bursts = [];
  function burst(i, colour, count = 28, p = pos[i]) {
    if (!p) return;
    let item = bursts.find(o => o.life <= 0);
    if (!item) {
      if (bursts.length >= (isCalm() ? 6 : 12)) return;
      const e = createParticleEmitter3D({ capacity: 64, rate: 0, lifetime: [.18, .55], speed: [1.1, 3.6], direction: [0, 1, 0], spread: 1.1, gravity: [0, -5, 0], drag: 1.2, startSize: .17, endSize: .025, startOpacity: .95, endOpacity: 0, shape: 'sphere', radius: .4, map: dot, blending: 'additive' });
      e.name='battle-sparks';
      e.pickable = false;scene.addChild(e);item = {e, life: 0};bursts.push(item);
    }
    const e = item.e;e.reset();e.visible = true;e.startColor.set(colour);e.endColor.set(colour);
    e.setPosition(p.x, p.y + 0.5, p.z);
    e.burst(Math.min(64, isCalm() ? Math.ceil(count * .45) : count));item.life = .75;
  }
  const pulseGeometry = {
    arc: createRingGeometry3D({ innerRadius: .68, outerRadius: 1, thetaSegments: 28, thetaLength: Math.PI * 1.15 }),
    wave: createRingGeometry3D({ innerRadius: .91, outerRadius: 1, thetaSegments: 48 }),
    ward: createRingGeometry3D({ innerRadius: .86, outerRadius: 1, thetaSegments: 6, thetaStart: Math.PI / 6 })
  };
  const pulses = [];
  function pulse(i, colour = 0xe8c37c, kind = 'wave', strength = 1, heading = 0, p = pos[i]) {
    if (!p) return;
    let item = pulses.find(o => o.life <= 0 && o.kind === kind);
    if(!item){item=pulses.find(o=>o.life<=0);if(item){item.kind=kind;item.mesh.geometry=pulseGeometry[kind];item.mesh.name='battle-impact-'+kind;}}
    if (!item) {
      if (pulses.length >= 18) return;
      const material = createStandardMaterial3D({color: colour, emissive: colour, emissiveIntensity: 1.15, opacity: .8, depthWrite: false, side:'double', roughness:1});
      const mesh = new Mesh3D(pulseGeometry[kind], material);mesh.pickable = false;scene.addChild(mesh);item = {mesh, material, kind, life:0};pulses.push(item);
      mesh.name='battle-impact-'+kind;
    }
    item.material.setColor(colour);item.material.setEmissive(colour);item.life = item.duration = isCalm() ? .28 : kind === 'ward' ? .8 : .48;item.p = p;item.strength = strength;item.heading = heading;item.mesh.visible = true;
  }

  // ——— Arrows ———
  const arrowCap = 600;
  const arrows = new InstancedMesh3D(createBoxGeometry3D({ width: 0.025, height: 0.025, depth: 0.42 }), createStandardMaterial3D({ color: 0x3a2a1c, roughness: 0.8, metallic: 0 }), arrowCap);
  arrows.count = 0;
  arrows.name='battle-arrows';
  arrows.frustumCulled = false;
  arrows.pickable = false;
  scene.addChild(arrows);
  own.push(arrows);
  const flights = [];
  const volleyAt = new Map();
  const shots = b.units.some(unit => unit.kind === 'catapult')
    ? createSiegeShots(scene, catapultStone(false).plain, target => {
        if (!isCalm()) sand?.impact(target);
        burst(target.at, [.68, .56, .4], 18);
        pulse(target.at, 0xcab48e, 'wave', 1.5);
        on.siegeImpact?.();
      })
    : null;

  // ——— Units as drawn ———
  const shown = b.units.map((u) => {
    const p = pos[u.pos] ?? centre;
    return { x: p.x, z: p.z, y: p.y ?? 0, heading: 0, stride: 0, roll: 0, travel: 0, drill: 1, troops: u.troops, loss: 0, lossAt: 0, lunge: 0, attackStamp:null, attackPose:0, siegePose:0, hit:0, hitWait:0, colour:new Float32Array(3), slots:[], slotsKey:'',
      cell: u.pos, trail: 0, climbPose: 0, deck: 0, throwAge: CATAPULT_RESET_TIME, stoneTarget: null };
  });
  const targetable=new Set();
  const nativeMarkers=createNativeBattleMarkers(realm.uiHost,{camera,canvasRect:realm.canvasRect,units:b.units,shown,colours,side,
    onTap:i=>on.tapUnit(i),onHover:i=>{hoverHex=b.units[i].pos;},onFocus:on.focusUnit,visible:showMarkers});
  function floatText(x,y,z,text,kind){nativeMarkers.spawn(x,y,z,text,kind);}

  function showTactic(u, tacticId, targetId) {
    const tc = TACTICS[tacticId];
    const s = shown[u.id];
    nativeMarkers.spawn(s.x,s.y+2.2,s.z,nm(tc),'brush',{ours:u.side===side,signature:Boolean(tc.general)});
    const helping = ['atk','def','spd','heal','rally','rage'].includes(tc.kind);
    const colour = tc.kind === 'burn' ? 0xe58237 : tc.kind === 'heal' || tc.kind === 'rally' ? 0x88c8ad : tc.kind === 'confuse' || tc.kind === 'fear' ? 0xb6a0cf : 0xe6c078;
    const affected = helping ? b.units.filter(o => !o.gone && o.pos >= 0 && o.side === u.side && (tc.shape==='all'||tc.shape==='self'&&o===u||tc.shape==='allies'&&distance(u.pos,o.pos)<=3)).map(o=>o.pos) : tacticCells(u, tc, b.units[targetId]?.pos ?? u.pos);
    pulse(u.pos, colour, 'ward', 1.5);
    for(const at of affected.slice(0,12)) {pulse(at, colour, helping ? 'ward' : tc.kind==='dmg' ? 'arc' : 'wave', tc.general ? 2.1 : 1.4, s.heading);if(!helping)burst(at,tc.kind==='burn'?[1,.52,.12]:[.95,.8,.5],18);}
  }

  // ——— Picking ———
  const nearestHex = (g) => {
    let best = -1,
      bd = HEX_W * 0.62;
    for (let i = 0; i < n; i++) {
      const d = Math.hypot(pos[i].x - g.x, pos[i].z - g.z);
      if (d < bd) (bd = d), (best = i);
    }
    return best;
  };
  let study=null;
  let hoverHex = -1,
    selected = null,
    goalHex = -1,
    follow = null, followOffset={x:0,z:2};
  realm.setMode({
    hides: (a) => Boolean(a.inBattle),
    pick(g) {
      const i = nearestHex(g);
      if (i < 0) return null;
      const u = b.units.findIndex((o) => !o.gone && o.pos === i);
      return u >= 0 ? { unit: u, hex: i } : { hex: i };
    },
    hover(g) {
      hoverHex = g ? nearestHex(g) : -1;
    },
    hexes() {
      if(study)return {hover:null,chosen:null,grid:0};
      const sel = selected !== null ? b.units[selected] : null;
      const chosen = goalHex >= 0 ? pos[goalHex] : sel && sel.pos >= 0 ? pos[sel.pos] : null;
      return { hover: hoverHex >= 0 ? pos[hoverHex] : null, chosen, grid: siegeSample&&viewPhase==='fight'?0:1 };
    },
    /** The player moved the view by hand: stop following a unit. */
    release() {
      follow = null;
    },
    tap(hit) {
      if (study||!hit) return;
      if (hit.unit !== undefined) on.tapUnit(hit.unit);
      else on.tapHex(hit.hex);
    }
  });

  let time = 0;
  const m = new Float32Array(16),
    q = [0, 0, 0, 1];
  const stop = realm.onFrame((elapsed) => {
    // Inspection and tactical pause stop combat in place. The camera and
    // native controls keep their own clock, as does the pre-battle tableau.
    const dt = viewPhase==='fight' && (isPaused() || study) ? 0 : elapsed;
    time += dt;
    if(siegeSample&&!introFramed){introFramed=true;frameScene([...b.units.map(u=>u.pos),b.gate?.at].filter(Number.isInteger),.7,true);}
    const viewport=realm.canvasRect(),host=realm.uiHost;
    if(viewportReframe.observe(viewport.width,viewport.height,host.metrics().portrait,host.game.pointer.down||!showMarkers())){
      // Native HUD has already arranged this size. Refit the same battle
      // extents without advancing it, resurrecting a unit, or making a new
      // renderer. Do not alter the player's camera on unchanged viewports.
      const indices=battleReframeIndices(b,{selected,preview:pendingOrder,includeObjectives:siegeSample});
      if(indices.length){frameScene(indices,0);rig.snap();}
    }
    lightLease?.update(centre,land.heightAt(centre.x,centre.z),rig.inspection?.bearing);
    if (siegeSample) {
      duskFog.color=study?studyHaze:fieldHaze;
      duskFog.near = study ? rig.view.d*.81 : rig.view.d*.99+2;
      duskFog.far = study ? rig.view.d*3.2+22 : rig.view.d*1.98+19;
      scene.fog=duskFog;
    }
    // Events since the last frame.
    for (; seenEvents < b.events.length; seenEvents++) {
      const ev = b.events[seenEvents];
      if (ev.kind === 'tactic') showTactic(b.units[ev.unit], ev.tactic, ev.target);
      if (ev.kind === 'flankContact' && pos[ev.at]) {
        const ours = ev.side === side;
        const lines = ours ? flankOwn : flankFoe;
        const at = pos[ev.at];
        flankCues[ours ? 0 : 1] = time + 1.4;
        lines.count = ev.approaches.reduce((count, from) => orderSegment(lines, count, from, ev.at), 0);
        pulse(ev.at, ours ? 0xebc972 : 0xe68065, 'wave', 1.5);
        floatText(at.x, at.y + 2, at.z, nm({ zh: '夹击', en: 'Pincer' }), 'hit');
      }
      if (ev.kind === 'rout') { const u=b.units[ev.unit];if(u?.pos>=0){floatText(shown[u.id].x,shown[u.id].y+2,shown[u.id].z,nm(UNITS[u.kind]),'rout');pulse(u.pos,0xa88e78,'wave',1.7);} }
      if (ev.kind === 'gateOpen' && gateArt) {
        if (!dt) gateFall=1;
        if(gateMesh)gateMesh.setRotation(Math.PI / 2.2, gateYaw, 0);
        if (!isCalm()) sand?.impact(gateArt,true);
        burst(b.gate.at, [0.8, 0.7, 0.5], 50, gateArt);
        pulse(b.gate.at,0xe8c37c,'wave',3,0,gateArt);
      }
      if(ev.kind==='structureHit'&&ev.structure==='gate'&&siegeSample){
        gateImpact=.3;const attacker=shown[ev.unit];if(attacker){attacker.siegePose=.42;attacker.attackPose=.42;}
        if(!isCalm() && ev.hp>0)sand?.impact(gateArt);
        burst(ev.at,[.78,.62,.38],16,gateArt);pulse(ev.at,0xd7bd88,'wave',1.2,0,gateArt);
      }
      on.event?.(ev);
    }
    if (flankCues[0] !== null && time >= flankCues[0]) { flankOwn.count = 0; flankCues[0] = null; }
    if (flankCues[1] !== null && time >= flankCues[1]) { flankFoe.count = 0; flankCues[1] = null; }
    if(portal){
      gateImpact=Math.max(0,gateImpact-dt);
      if(b.gate.open)gateFall=Math.min(1,gateFall+dt/(isCalm() ? .2 : .7));
      portal.pose(gateFall,isCalm() ? 0 : gateImpact);
    }
    if (keepRing) {
      const attacking = b.keepHeld > 0;
      const progress = attacking ? b.keepHeld / 10 : b.ferry ? b.ferry.secured / FERRY_HOLD_SECONDS : 0;
      keepRing.material.opacity = .5 + Math.min(1, progress) * .4;
      keepRing.material.setColor(attacking ? 0x9bd5cf : progress > 0 ? 0x8bb8d4 : 0xd4b16f);
      const p = pos[b.keep];
      troops.add('standard', p.x, p.y, p.z, 0, cols[attacking ? 0 : 1], 0, 1.2, isCalm()?0:time);
    }
    // Fires.
    for (const [i, f] of fires) {
      if (!b.fire[i]) {
        f.flame.emitting = false;
        f.smoke.emitting = false;
        if (f.flame.aliveCount === 0 && f.smoke.aliveCount === 0) {
          releaseEmitter(f.flame);
          releaseEmitter(f.smoke);
          fires.delete(i);
          continue;
        }
      }
      f.flame.update(dt);
      f.smoke.update(dt);
    }
    for (const i of Object.keys(b.fire)) if (b.fire[i] && !fires.has(+i) && fires.size < (isCalm()?10:20)) fireAt(+i);
    for (const item of bursts) if(item.life>0){item.life-=dt;item.e.update(dt);if(item.life<=0)item.e.visible=false;}
    for(const item of pulses) if(item.life>0){item.life-=dt;const a=1-Math.max(0,item.life)/item.duration,scale=item.strength*(.45+a*.9);item.mesh.setScale(scale);item.mesh.setPosition(item.p.x,item.p.y+.2+(item.kind==='ward'?a*.6:0),item.p.z);item.mesh.setRotation(item.kind==='arc'?-Math.PI*.3:-Math.PI/2,item.kind==='arc'?item.heading:0,item.kind==='arc'?-a*.5:0);item.material.opacity=(1-a)*.75;item.mesh.visible=item.life>0;}
    shots?.update(dt);
    // Units.
    b.units.forEach((u, i) => {
      const s = shown[i];
      if (u.gone || u.pos < 0) return;
      const p = pos[u.pos];
      s.throwAge = Math.min(CATAPULT_RESET_TIME, s.throwAge + dt);
      s.climbPose = Math.max(0, s.climbPose - dt);
      if (s.cell !== u.pos) {
        if (viewPhase === 'fight' && u.side === 0 && u.onWall && u.climbing === u.pos && UNITS[u.kind].group === 'inf') {
          s.climbPose = .55;
          pulse(u.pos, 0xcbb17d, 'wave', 1.05);
          floatText(p.x, p.y + 1.25, p.z, nm({ zh: '登墙', en: 'Wall scaled' }), 'hit');
        }
        s.cell = u.pos;
      }
      const wall = u.kind === 'tower' && !u.routed && Number.isInteger(u.climbing) &&
        b.tiles[u.climbing] === 'wall' && distance(u.pos, u.climbing) <= 1 ? pos[u.climbing] : null;
      if (u.kind === 'tower') {
        s.deck = isCalm() ? Number(Boolean(wall)) : Math.max(0, Math.min(1, s.deck + (wall ? dt : -dt) / .28));
      }
      const dx = p.x - s.x,
        dz = p.z - s.z;
      // Advance the stride by actual displayed displacement, including
      // the last part of a move after the simulation path is already empty.
      const remaining = Math.hypot(dx,dz);
      const mounted = UNITS[u.kind].group === 'cav';
      // Cap travel during ordinary turns so the first frame does not take
      // most of a step. Accelerated battles can still catch up over long gaps.
      const speed = Math.max(mounted ? 6.8 : 4.9, remaining * 1.85);
      const k = remaining > 0 ? Math.min(1,dt*speed/remaining,1-Math.exp(-dt*12)) : 1;
      const distanceMoved = remaining * k;
      if(u.kind==='ram'&&!isCalm())s.roll+=distanceMoved;
      s.stride += Math.min(distanceMoved,dt*(mounted ? 7 : 5.4)) * (mounted ? 3.25 : 4.8);
      s.drill = viewPhase==='deploy' ? 1 : isCalm() ? 0 : Math.max(0,s.drill-dt*3.4);
      const pace = dt > 0 ? Math.min(1,distanceMoved / (dt * 2)) : 0;
      s.travel += (pace-s.travel) * (1-Math.exp(-dt*14));
      s.x += dx * k;
      s.z += dz * k;
      s.y += (p.y - s.y) * k;
      // The simulation holds a unit object, while some callers may still use an id.
      let foe = typeof u.target === 'number' ? b.units[u.target] : u.target;
      const attack=freshAttack(u,s.attackStamp),attackTick=Boolean(attack);
      if (attack) {
        s.attackStamp = attack.stamp;
        s.attackPose = .38;
        foe = b.units[attack.target];
        if (u.kind === 'catapult' && foe?.pos >= 0) {
          s.throwAge = 0;
          s.stoneTarget = foe.pos;
        }
        on.attack?.({ unit: attack.unit, target: attack.target, kind: attack.kind, t: attack.t });
      }
      s.attackPose=Math.max(0,s.attackPose-dt);s.siegePose=Math.max(0,s.siegePose-dt);
      let face = s.heading;
      if (wall) face = Math.atan2(wall.x - s.x, wall.z - s.z);
      else if (remaining > 0.2) face = Math.atan2(dx, dz);
      else if (foe && foe.pos >= 0) face = Math.atan2(pos[foe.pos].x - s.x, pos[foe.pos].z - s.z);
      // A routed company faces its route. Turn away only while stationary
      // with a known opponent, otherwise it would spin with every update.
      if (u.routed && foe?.pos >= 0 && remaining <= .2) face += Math.PI;
      let dh = face - s.heading;
      dh = Math.atan2(Math.sin(dh), Math.cos(dh));
      s.heading += dh * Math.min(1, dt * 6);
      // Losses show as rising numbers, gathered over a moment.
      if (u.troops < s.troops - 0.5) {
        s.loss += s.troops - u.troops;
        s.hit = .22;
        if(s.hitWait<=0){
          pulse(u.pos,0xe7c494,'arc',.8,s.heading+Math.PI/2);
          if(sand && !isCalm()) sand.contact(s.x+Math.sin(s.heading)*.82,s.y+.72,s.z+Math.cos(s.heading)*.82);
          else burst(u.pos,[.95,.83,.6],8);
          s.hitWait=.35;
        }
        s.troops = u.troops;
      } else s.troops = u.troops;
      s.lossAt += dt;
      s.hit=Math.max(0,s.hit-dt);s.hitWait=Math.max(0,s.hitWait-dt);
      if (s.loss >= 1 && s.lossAt > 0.35) {
        floatText(s.x + (Math.random() - 0.5) * 0.8, s.y + 1.4, s.z, '-' + Math.round(s.loss), u.side === side ? 'hurt' : 'hit');
        s.loss = 0;
        s.lossAt = 0;
      }
      // In melee: a lunge toward the foe and back.
      const melee = foe && foe.pos >= 0 && !foe.gone && distance(u.pos, foe.pos) <= 1;
      if (attackTick && melee) s.lunge=.38;
      else s.lunge=Math.max(0,s.lunge-dt);
      drawUnit(u, study?.gatePose?.unit===i ? study.gatePose : s, i);
      if (sand && viewPhase==='fight' && !isCalm() && !p.water && !u.onWall && distanceMoved>.001) {
        s.trail+=distanceMoved;
        if(s.trail>.69) {
          sand.trail(s.x,s.y,s.z,s.heading,mounted || UNITS[u.kind].group==='siege');
          s.trail%=.69;
        }
      }
      // Volleys from bows at their target.
      if (attackTick && foe && u.kind !== 'catapult' && UNITS[u.kind].range > 1 && foe.pos >= 0 && distance(u.pos, foe.pos) <= UNITS[u.kind].range && !u.routed) {
        const last = volleyAt.get(i) ?? -9;
        if (time - last > .15 && flights.length < arrowCap - 7) {
          volleyAt.set(i, time);
          const f = pos[foe.pos];
          for (let a = 0; a < (isCalm()?3:7); a++) flights.push({ fx: s.x + (Math.random() - 0.5), fy: s.y + 0.65, fz: s.z + (Math.random() - 0.5), tx: f.x + (Math.random() - 0.5) * 1.4, ty: f.y + 0.2, tz: f.z + (Math.random() - 0.5) * 1.4, t: -a * 0.022, dur: 0.42 });
        }
      }
    });
    // Arrows in flight.
    let na = 0;
    for (let k = flights.length - 1; k >= 0; k--) {
      const f = flights[k];
      f.t += dt;
      if (f.t >= f.dur) {
        flights.splice(k, 1);
        continue;
      }
      if (f.t < 0 || na >= arrowCap) continue;
      const t = f.t / f.dur;
      const x = f.fx + (f.tx - f.fx) * t,
        z = f.fz + (f.tz - f.fz) * t,
        y = f.fy + (f.ty - f.fy) * t + Math.sin(t * Math.PI) * 2.4;
      const vy = (f.ty - f.fy) + Math.cos(t * Math.PI) * Math.PI * 2.4;
      const horiz = Math.hypot(f.tx - f.fx, f.tz - f.fz);
      quatFromEuler(q, -Math.atan2(vy, horiz), Math.atan2(f.tx - f.fx, f.tz - f.fz), 0);
      mat4Compose(m, [x, y, z], q, [1, 1, 1]);
      arrows.setMatrixAt(na++, m);
    }
    arrows.count = na;
    sand?.frame(dt,camera,isCalm(),study&&follow!==null?(study.gatePose??shown[follow]):null,1-Math.max(0,b.gate?.hp??0)/gateHealth);
    // The view keeps a unit it was asked to look at in the middle, until the player moves it.
    if (follow !== null) {
      const fu = b.units[follow];
      if (fu.gone || fu.pos < 0) follow = null;
      else {
        rig.view.tx = shown[follow].x+followOffset.x;
        rig.view.tz = shown[follow].z+followOffset.z;
      }
    }
    // The ring under the chosen unit.
    const su = selected !== null ? b.units[selected] : null;
    refreshPreview();
    ring.visible = Boolean(!study && su && !su.gone && su.pos >= 0);
    if (ring.visible) {
      const s = shown[selected];
      ring.setPosition(s.x, s.y + 0.08, s.z);
      ringMaterial.emissiveIntensity = isCalm()?1.1:1.15+Math.sin(time*3)*.18;
    }
    nativeMarkers.frame(elapsed,{selected,targetable});
  });
  let seenEvents = b.events.length;

  function drawUnit(u, s, i) {
    const kind = battleFigureOf(u.kind);
    const quiet = isCalm();
    const baseColour = cols[u.side];
    const ordering=siegeSample && pendingOrder?.unit===i;
    const flash = ordering ? .5 : quiet ? 0 : Math.min(.35,s.hit*1.6);
    for(let c=0;c<3;c++)s.colour[c]=baseColour[c]*(1-flash)+flash;
    const colour = s.colour;
    const engine = isSiegeFigure(kind);
    const mounted = UNITS[u.kind].group === 'cav', ship = UNITS[u.kind].group === 'navy';
    const cap = ship ? 2 : engine ? 1 : kind==='elephant' ? 3 : mounted ? 6 : siegeSample ? 16 : 9;
    const count = Math.max(1, Math.min(cap, Math.ceil(u.troops / (ship ? 2500 : siegeSample&&!engine ? 350 : 700))));
    const S = siegeSample&&kind==='ram' ? 2.05 : mounted ? 1.48 : ship ? 1.63 : 1.75;
    const sin = Math.sin(s.heading), cos = Math.cos(s.heading);
    const lunge = quiet ? 0 : Math.sin(s.lunge*Math.PI/.38);
    const advance = lunge*.34, travel = quiet ? 0 : s.travel;
    const slotsKey = u.formation+':'+count;
    if(!engine && s.slotsKey!==slotsKey) {
      // Preserve the formation silhouette but leave more room between
      // mounted ranks. Put one commander at the front closest to centre.
      s.slots=formationSlots(tacticalFormation ? u.formation : 'square',count);
      if (mounted && u.formation==='arrowhead') {
        // A partially filled rear rank must not pull the wedge to one side.
        const ranks = new Map();
        for (const slot of s.slots) {
          const row=ranks.get(slot[1])??[];
          row.push(slot);
          ranks.set(slot[1],row);
        }
        for (const row of ranks.values()) {
          const center=(row[0][0]+row[row.length-1][0])*.5;
          for (const slot of row) slot[0]-=center;
        }
      }
      s.slotsKey=slotsKey;
      s.leader=0;
      let best=-Infinity;
      for(let j=0;j<count;j++) {
        const [x,z]=s.slots[j], score=z-Math.abs(x)*.48;
        if(score>best){best=score;s.leader=j;}
      }
    }
    for (let k = 0; k < count; k++) {
      let lx = engine ? 0 : ship ? (k-(count-1)*.5)*1.49 : s.slots[k][0] * (mounted ? 1.17 : 1);
      let lz = engine || ship ? 0 : s.slots[k][1] * (mounted ? 1.65 : 1);
      // Fixed personal spacing avoids a locked grid without jittering
      // between frames or changing the simulation's formation slots.
      const seed=i*13.37+k*7.71;
      if(!engine&&!ship){
        lx+=.046*Math.sin(seed*1.51);
        lz+=.057*Math.cos(seed*1.87)+(k===s.leader && u.general ? (kind==='bow' ? .43 : .13) : 0);
      }
      if (u.routed) {
        lx += Math.sin(i * 7 + k * 3.1) * 0.6;
        lz += Math.cos(i * 5 + k * 2.3) * 0.6;
      }
      const x = s.x + lx * cos + lz * sin + sin * advance * (k % 2 ? 1 : 0.6),
        z = s.z - lx * sin + lz * cos + cos * advance * (k % 2 ? 1 : 0.6);
      const ground = b.tiles[u.pos] === 'wall' || u.onWall ? s.y : Math.max(0, land.heightAt(x, z));
      const phase = s.stride + k * 1.33 + i;
      if(siegeSample&&kind==='ram'){
        troops.add('ram-frame',x,ground,z,s.heading,colour,0,S,s.roll/(S*RIM.radius));
        const stroke=isCalm()?0:Math.sin(Math.min(1,s.siegePose/.42)*Math.PI/2)*.36;
        troops.add('ram-beam',x+sin*stroke,ground,z+cos*stroke,s.heading,colour,0,S);
        for (const direction of [-1, 1]) for (const rank of [-1, 1]) {
          // Keep the forward pair behind the stone footings at the gate.
          // Stagger both files permanently, so turning and halting preserve
          // the same spacing, gait and build for each of the four escorts.
          const front = rank > 0, near = direction < 0;
          const line = front ? (study?.gatePose===s ? .116 : near ? .388 : .496) : near ? -.423 : -.43;
          const cx = direction * S * (front ? .566 : .575), cz = line * S + direction * .047;
          const crewX = x + cx * cos + cz * sin, crewZ = z - cx * sin + cz * cos;
          const look = front ? (near ? .13 : -.37) : (near ? .31 : -.25);
          const turn = direction * (front ? (near ? .1 : .16) : (near ? .79 : .23));
          const stature = front ? (near ? 1.58 : 1.72) : (near ? 1.68 : 1.61);
          const breathe = quiet ? 0 : .013 * Math.sin(time * 2.2 + direction + rank * 1.73);
          const lean = (front ? .117 : .035) + breathe + travel * .067 + stroke * .19;
          troops.add('sword', crewX, Math.max(0, land.heightAt(crewX, crewZ)), crewZ,
            s.heading + turn * (1 - .78 * travel), colour, lean, stature, phase + direction * 1.63 + rank * .75,
            travel, null, 0, look * (1 - .78 * travel) + breathe, direction * 5 + rank);
        }
      } else if (kind === 'catapult') {
        const pitch = quiet ? 0 : catapultPitch(s.throwAge);
        const pivot = siegeMount(x, ground, z, s.heading, S, CATAPULT_ARM_PIVOT);
        troops.add('catapult-base', x, ground, z, s.heading, colour, 0, S);
        troops.add('catapult-arm', ...pivot, s.heading, colour, pitch, S);
        if (s.throwAge < CATAPULT_RELEASE_TIME || s.throwAge >= CATAPULT_RESET_TIME || quiet) {
          const loaded = siegeMount(x, ground, z, s.heading, S, CATAPULT_ARM_PIVOT, CATAPULT_LOAD_POINT, pitch);
          troops.add('catapult-load', ...loaded, s.heading, colour, pitch, S);
        }
        if (s.stoneTarget !== null) {
          const release = siegeMount(x, ground, z, s.heading, S, CATAPULT_ARM_PIVOT, CATAPULT_LOAD_POINT, CATAPULT_RELEASE_PITCH);
          shots?.launch(release, { ...pos[s.stoneTarget], at: s.stoneTarget }, CATAPULT_RELEASE_TIME, quiet);
          s.stoneTarget = null;
        }
      } else if (kind === 'tower') {
        troops.add(kind, x, ground, z, s.heading, colour, 0, S);
        const pivot = siegeMount(x, ground, z, s.heading, S, TOWER_DECK_PIVOT);
        const angle = TOWER_DECK_PITCH.idle + (TOWER_DECK_PITCH.deployed - TOWER_DECK_PITCH.idle) * s.deck;
        troops.add('tower-board', ...pivot, s.heading, colour, angle, S);
      } else {
        const braced=viewPhase==='fight'&&kind==='spear'&&!u.routed&&(u.order==='hold'||s.attackPose>0);
        const posed=braced?'spear-braced':kind==='bow'&&s.attackPose>0?'bow-loose':kind;
        const climb = quiet ? 0 : Math.sin(Math.PI * s.climbPose / .55);
        const leader = k===s.leader && !ship ? u.general : null;
        const rhythm = quiet ? 0 : Math.sin(time*(2.1+.21*Math.sin(seed))+i+k*1.7);
        const breeze=quiet?0:Math.sin(time*3.12-lx*1.34+i)*.61+Math.sin(time*1.53-lz)*.39;
        const gaze=Math.sin(seed)*.115+rhythm*.043;
        const lean = quiet ? 0 : ship ? rhythm*.023 :
          .013*rhythm + .043 + .029*Math.sin(seed*2.5)+travel*.098 + lunge*.29 - s.hit*.84 + climb*.21;
        const drill = s.drill * (mounted ? .54 : ship ? -.12 : -.21);
        const heading = s.heading + drill + (u.routed ? Math.sin(k)*.48 : rhythm*.026 + (ship ? 0 : leader ? .095 : .11*Math.sin(seed*1.82)));
        const height = ship ? Math.max(ground,s.y)+rhythm*.023 : ground+climb*.16;
        if(leader){s.portrait??={};Object.assign(s.portrait,{x,y:height,z,heading});}
        troops.add(posed,x,height,z,heading,colour,lean,S*(leader?1.19:ship?1:.99+.049*Math.cos(seed*1.84)),phase,travel,leader,breeze,gaze,seed);
      }
    }
    if (u.general) {
      const x=s.x-cos*1.34-sin*.78, z=s.z+sin*1.34-cos*.78;
      const y=u.onWall || ship || b.tiles[u.pos]==='wall' ? s.y : Math.max(0,land.heightAt(x,z));
      // The silk follows a prevailing breeze, independently of unit heading.
      troops.add('standard',x,y,z,-.28+(quiet?0:.14*Math.sin(time*2.7+i)),colour,0,1.48,quiet?0:time);
    }
  }

  return {
    markers:nativeMarkers,
    preview(phase, armed) { viewPhase=phase;armedTactic=armed; },
    commandPlan: drawCommandPlan,
    orderPreview(preview) {
      pendingOrder=preview?{...preview,path:preview.path?.slice()??[]}:null;previewKey='';
      if(siegeSample&&preview){
        const key=[preview.unit,preview.kind,preview.hex,preview.target,preview.path?.join(',')].join(':');
        if(key!==lastOrderFrame){lastOrderFrame=key;const unit=b.units[preview.unit],destination=preview.gate?preview.hex:preview.kind==='attack'?b.units[preview.target]?.pos:preview.hex;frameScene([unit?.pos,...(preview.path??[]),destination].filter(Number.isInteger));}
      }else lastOrderFrame='';
    },
    get framing(){return framing?{...framing,field:{...framing.field},indices:framing.indices.slice()}:null;},
    select(i) {
      selected = i;
      goalHex = -1;
    },
    goal(hexIndex) {
      goalHex = hexIndex;
    },
    study(i,shot=0){
      study??={camera:{...rig.view},follow,followOffset};
      previewKey='';
      const index=b.units.findIndex(u=>!u.gone&&u.pos===i);
      if(index<0)return;
      const unit=b.units[index],family=UNITS[unit.kind].group;
      // The artwork centres its entrance on the wall, up to a hex away from
      // the logical gate. Align the tableau only while the grid and input
      // are hidden. Leave shown[] intact for tactical picking and markers.
      study.gatePose=null;
      if(portal && siegeSample && unit.kind==='ram' && unit.atGate && !b.gate.open && !unit.routed) {
        const x=gateArt.x+Math.sin(gateArt.yaw)*1.98, z=gateArt.z+Math.cos(gateArt.yaw)*1.98;
        study.gatePose={...shown[index],unit:index,x,z,y:Math.max(0,land.heightAt(x,z)),heading:gateArt.yaw+Math.PI};
      }
      const spec={subject:study.gatePose??shown[index],shot,quiet:isCalm(),short:realm.canvasRect().height<=500,
        vehicle:family==='siege'?unit.kind:null,group:family==='siege'||family==='navy'||family==='cav'||!unit.general};
      const obstacles=[];
      for(let j=0;j<pos.length;j++)if(j!==i&&(b.tiles[j]==='wall'||j===b.gate?.at))
        obstacles.push({x:pos[j].x,z:pos[j].z,r:j===b.gate?.at?2.65:1.84,wall:true});
      b.units.forEach((other,j)=>{
        if(index!==j&&!other.gone&&other.pos>=0)obstacles.push({x:shown[j].x,z:shown[j].z,r:1.53});
      });
      spec.bearing=clearBearing(spec,camera.aspect,obstacles,(x,z)=>land.heightAt(x,z));
      rig.inspect(spec);
      this.lookAtHex(i,true);
      rig.snap();
    },
    endStudy(overview){
      if(!study)return;
      rig.inspect(false);
      const prior=study;
      study=null;previewKey='';
      if(overview){this.overview();return;}
      follow=prior.follow;followOffset=prior.followOffset;
      Object.assign(rig.view,prior.camera);
    },
    lookAtHex(i, inspect=false) {
      if (i < 0 || !pos[i]) return;
      const u=b.units.findIndex(o=>!o.gone&&o.pos===i),r=realm.canvasRect(),host=realm.uiHost;
      const close=inspect&&u>=0;
      const d=close?(r.width<r.height?14:r.height<=500?9.3:STUDY_DISTANCE):Math.min(rig.view.td,45);
      follow=u>=0?u:null;
      followOffset={x:0,z:close?0:u>=0?2:0};
      if(!close&&(r.height<=500||r.height>r.width)){
        const mapper=host.mapper(),rectCss=box=>{
          const a=mapper.toScene(box.x,box.y),b=mapper.toScene(box.x+box.width,box.y+box.height);
          return {left:a.x,top:a.y,right:b.x,bottom:b.y};
        };
        const field={width:r.width,height:r.height,safe:rectCss(host.metrics().safe),obstacles:host.mapOcclusionRects().map(rectCss)};
        const anchor=chooseBattleLocateAnchor(field);
        if(anchor)followOffset=locateCameraOffset(field,d,anchor,u>=0?2.9:0);
      }
      const point=u>=0?shown[u]:pos[i];
      rig.glideTo(point.x+followOffset.x,point.z+followOffset.z,d,isCalm()?0:.6);
    },
    overview(){
      if(siegeSample){frameScene([...b.units.filter(u=>!u.gone).map(u=>u.pos),b.gate?.at,b.keep].filter(Number.isInteger));return;}
      follow=null;const rect=realm.canvasRect(),aspect=Math.max(.45,rect.width/Math.max(1,rect.height));
      const extent=Math.max((maxX-minX)/aspect,maxZ-minZ),d=Math.max(78,Math.min(170,extent*1.65));
      rig.glideTo(centre.x,centre.z,d,isCalm()?0:.6);
    },
    destroy() {
      stop();
      nativeMarkers.dispose();
      shots?.destroy();
      realm.setMode(null);
      land.setField(null);
      const geometries = new Set(Object.values(pulseGeometry));
      for (const mesh of own) {
        scene.removeChild(mesh);
        mesh.material.dispose();
        geometries.add(mesh.geometry);
      }
      for (const geometry of geometries) geometry.dispose();
      for (const f of fires.values()) {
        releaseEmitter(f.flame);
        releaseEmitter(f.smoke);
      }
      for (const x of bursts) releaseEmitter(x.e);
      for (const p of pulses) {
        scene.removeChild(p.mesh);
        p.material.dispose();
      }
      portal?.destroy();
      sand?.dispose();
      dot.dispose();
      if(scene.fog===duskFog) scene.fog=dayFog;
      lightLease?.dispose();sunset?.dispose();
    }
  };
}
