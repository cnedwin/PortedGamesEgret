// What the fight throws into the air: sparks where steel meets steel, a mist of blood, dust under feet, the
// sweep of a blade, arrows in flight and stuck where they landed, the blade wave, poison mist, the web, the blast,
// the ring of a slam, and the weather of each place.
import {
  Mesh3D,
  Texture3D,
  createGeometry3D,
  createParticleEmitter3D,
  createGpuParticles3D,
  createPointLight3D,
  createUnlitMaterial3D
} from '@egret/engine/world3d';
import { regimentAccent } from './battle-feedback.mjs';
import { createScratchCanvas } from './scratch-canvas.mjs';
import { createVisualPulse } from './presentation-envelope.mjs';
import { createLuminousAccents } from './luminous-accents.mjs';
import { createWeapon } from './weapons.mjs';
import { contactStroke, SKILL_CONTACT, SKILL_EFFECTS, SKILL_PREPARATION, SKILL_RELEASE } from './effect-profiles.mjs';
import { mountedContactBody, mountedContactPoint } from './mounted-contact.mjs';

/** A soft round dot (and a petal) for particles, drawn once on a small canvas. */
function spriteTexture(kind = 'dot') {
  const size = 64;
  const canvas = createScratchCanvas(size, size);
  const g = canvas.getContext('2d');
  if (kind === 'petal') {
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.ellipse(32, 32, 26, 14, 0.6, 0, Math.PI * 2);
    g.fill();
  } else {
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.35, 'rgba(255,255,255,0.75)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
  }
  const data = g.getImageData(0, 0, size, size).data;
  return new Texture3D({ width: size, height: size, data: new Uint8Array(data.buffer) }, { colorSpace: 'srgb', mipmaps: true });
}

const TRAIL = 10;
const UP = [0, 1, 0];
const EDGE_STEPS = 8;

function cueGeometry({ positions, indices, colors = new Float32Array(positions.length).fill(1) }) {
  return createGeometry3D({ positions, indices, colors });
}

function arcs(sectors, inside, outside) {
  const positions = [], indices = [];
  for (const [from, to, steps] of sectors) {
    for (let i = 0; i <= steps; i++) {
      const a = from + (to - from) * i / steps;
      const x = Math.sin(a), z = Math.cos(a);
      const index = positions.length / 3;
      positions.push(x * inside, 0, z * inside, x * outside, 0, z * outside);
      if (i) indices.push(index - 2, index - 1, index, index - 1, index + 1, index);
    }
  }
  return cueGeometry({ positions, indices });
}

/** Tapered strokes in the ground plane. A complete motif stays in one pooled draw. */
function strokes(...paths) {
  const positions = [], indices = [], colors = [];
  const bands = [-1, -0.43, 0.43, 1];
  for (const [width, ...points] of paths) {
    const first = positions.length / 3;
    for (let i = 0; i < points.length; i++) {
      const before = points[Math.max(i - 1, 0)], next = points[Math.min(i + 1, points.length - 1)];
      const [x, z] = points[i];
      const dx = next[0] - before[0], dz = next[1] - before[1];
      const w = width * (i === 0 || i === points.length - 1 ? 0.20 : 1) / (Math.hypot(dx, dz) || 1);
      for (const band of bands) {
        positions.push(x + dz * w * band, 0, z - dx * w * band);
        const light = Math.abs(band) === 1 ? 0.19 : 1;
        colors.push(light, light, light);
      }
      if (i) for (let k = 0; k < 3; k++) {
        const j = first + 4 * (i - 1) + k;
        indices.push(j + 1, j, j + 4, j + 5, j + 1, j + 4);
      }
    }
  }
  return cueGeometry({ positions, indices, colors });
}

const sweepPoints = (from, to, radius) => Array.from({ length: 12 }, (_, i) => {
  const a = from + (to - from) * i / 11;
  return [Math.sin(a) * radius, Math.cos(a) * radius];
});

// Two tapered, non-coplanar streaks in a single mesh. Curvature and
// width follow the action instead of scaling a flat circle around the feet.
function sweptSilk(wave = false) {
  const positions = [], colors = [], indices = [];
  for (const echo of [false, true]) {
    const n = echo ? 10 : 22;
    const first = positions.length / 3;
    for (let i=0; i<n; i++) {
      const t = i / (n-1), w = Math.sin(t * Math.PI);
      const a = echo ? -1.8 + 3.05*t : -2.66 + 5.4*t;
      const slope = wave ? 0 : .26*Math.sin(a-.28);
      for (const band of [-1, .37, 1]) {
        const offset = band*w*(echo ? .017 : .042);
        if (wave) {
          const x = (2*t-1)*(echo ? 1.19 : 1.52);
          const y = .48*w-.07 + x*.22 - (echo ? .1 : 0);
          positions.push(x, y+offset*1.65, -.27*x*x + offset*.41 - (echo ? .23 : 0));
        } else {
          const radius = (echo ? .79 : .92) + offset + .10*t;
          positions.push(Math.sin(a)*radius, slope + offset*.78 + (echo ? .07 : 0), Math.cos(a)*radius);
        }
        const bright = (.16+.84*w) * (echo ? .76 : 1);
        const tint = wave ? (band<0 ? [.51,.09,.01] : band===1 ? [.88,.36,.07] : [1,.91,.61])
          : (band<0 ? [.67,.27,.23] : band===1 ? [.96,.66,.48] : [1,1,1]);
        for (const c of tint) colors.push(bright*c);
      }
      if(i)for(let k=0;k<2;k++){
        const j=first+(i-1)*3+k;
        indices.push(j,j+1,j+3,j+1,j+4,j+3);
      }
    }
  }
  return cueGeometry({positions,colors,indices});
}

function createCuePool(scene, capacity) {
  // Regular marks share geometry. A blade extension uses the slot's own short dynamic strip.
  // Swept pen strokes in local ground space. These motifs share the existing
  // cue pool. They never participate in depth, shadow or contact tests.
  const radial = (count, width, path) => strokes(...Array.from({length:count}, (_,i)=>{
    const a=i*Math.PI*2/count, c=Math.cos(a),s=Math.sin(a);
    return [width,...path.map(([x,z])=>[x*c+z*s,z*c-x*s])];
  }));
  const shapes = {
    splitGuard: strokes(...Array.from({length:7},(_,i)=>{
      const a=i*Math.PI*2/7, r=.66+.20*Math.cos(7.3*i);
      return [.068,[Math.sin(a)*r,Math.cos(a)*r],
        [Math.sin(a+.27)*(r+.12),Math.cos(a+.27)*(r+.12)],
        [Math.sin(a+.49)*(r+.24),Math.cos(a+.49)*(r+.24)]];
    })),
    shelter: strokes([.064,...sweepPoints(-1.2,1.2,.94)],[.046,...sweepPoints(-.94,.94,.73)],[.056,[-.12,.48],[0,.22],[.12,.48]]),
    turnHeel: strokes([.068,...sweepPoints(-2.9,1.86,.86)],[.05,...sweepPoints(1.5,3.6,.56)]),
    newMoon: strokes([.08,...sweepPoints(-1.45,1.45,.99)],[.041,...sweepPoints(-1.06,.85,.86)]),
    mistSwirl:radial(3,.045,[[0,.18],[.22,.35],[.28,.60],[.19,.79],[0,.96],[-.34,1.02]]),
    wheel:radial(4,.076,[[.25,.27],[.28,.60],[0,.90],[-.42,.86]]),
    spring:strokes(...[.18,.51,.84].map(z=>[.065,[-.53,z-.26],[0,z],[.53,z-.26]])),
    rally:radial(8,.057,[[0,.49],[.036,.74],[0,1.03]]),
    lotus:radial(6,.044,[[0,.15],[-.17,.50],[0,.93],[.17,.5],[0,.15]]),
    shards:radial(5,.071,[[-.13,.87],[0,.31],[.08,.46],[.13,.18]]),
    ember:radial(4,.061,[[.09,.17],[.25,.49],[-.04,1],[-.13,.53]]),
    net:radial(6,.041,[[0,.18],[0,.94],[.38,.66],[.65,.40]]),
    resolve:radial(7,.04,[[-.022,.11],[0,.37],[.05,.49],[.11,.97]]),
    parryLine:strokes([.045,...sweepPoints(-2.92,-.22,.93)],[.046,...sweepPoints(.22,2.92,.93)],[.061,[-1.33,0],[0,.01],[1.33,0]]),
    bell:strokes([.045,...sweepPoints(-1.5,1.5,.94)],[.04,...sweepPoints(-1.35,1.35,.74)]),
    ring: arcs([[-Math.PI, Math.PI, 32]], 0.91, 1),
    arc: arcs([[-1.16, 1.16, 16]], 0.91, 1),
    split: arcs([[-2.1, -0.24, 12], [0.28, 1.74, 10]], 0.90, 1),
    fan: arcs([[-0.58, 0.58, 12]], 0.88, 1),
    chargeLane: strokes([0.05, [-0.52, -0.15], [-0.45, 0.50], [0, 1.33], [0.45, 0.50], [0.52, -0.15]],
      [0.043, [0, 0.12], [0, 0.61], [0, 1.13]]),
    bullHorns: strokes([0.067, [-0.87, 0.81], [-0.65, 0.53], [0, 0.30], [0.65, 0.53], [0.87, 0.81]],
      [0.059, [-0.43, 0.45], [-0.34, 0.95], [0, 1.18], [0.34, 0.95], [0.43, 0.45]]),
    spinGather: strokes([0.051, ...sweepPoints(-2.62, 0.03, 0.83)], [0.064, ...sweepPoints(0.17, 2.79, 1.04)]),
    swingBeats: strokes(...[-0.38, 0, 0.38].map((x, i) => [0.062, [x - 0.10, 0.29 - i * 0.11],
      [x, 0.61 - i * 0.11], [x + 0.13, 0.88 - i * 0.11]])),
    axePlant: strokes([0.082, [-0.86, 0.48], [-0.56, 0.27], [0, 0.21], [0.56, 0.27], [0.86, 0.48]],
      [0.053, [-0.72, 0.73], [-0.37, 0.68], [-0.18, 1.09]], [0.053, [0.72, 0.73], [0.37, 0.68], [0.18, 1.09]]),
    waveFold: strokes([0.079, ...sweepPoints(-1.22, 1.22, 0.82)], [0.045, ...sweepPoints(-0.73, 0.73, 0.63)]),
    returnPlant: strokes([0.056, [-1.06, -0.45], [-0.72, -0.57], [-0.34, -0.28], [-0.37, 0.17]],
      [0.05, [0.91, 0.20], [0.65, 0.52], [0.33, 0.84]]),
    sidePlant: strokes([0.066, ...sweepPoints(0.32, 2.34, 0.91)], [0.050, [-0.46, -0.21], [-0.24, 0.24], [0.07, 0.56]]),
    boarStep: strokes([0.071, [-0.64, 0.19], [0, 0.69], [0.64, 0.19]], [0.056, [-0.48, 0.62], [0, 1.16], [0.48, 0.62]]),
    fanFeathers: strokes(...[-0.59, -0.3, 0, 0.3, 0.59].map(x => [0.036, [x * 0.31, 0.19], [x * 0.76, 0.55], [x * 1.35, 1.04 - Math.abs(x) * 0.25]])),
    retreatHeel: strokes([0.069, [-0.64, -0.20], [-0.35, -0.58], [0, -0.84], [0.35, -0.58], [0.64, -0.20]],
      [0.042, [-0.42, -0.58], [0, -1.15], [0.42, -0.58]]),
    galeChannel: strokes([0.075, [0, 0.29], [0, 0.88], [0, 1.52]],
      [0.044, [-0.35, 0.42], [-0.17, 0.68], [0, 0.9], [0.17, 0.68], [0.35, 0.42]]),
    sabreDrive: strokes([0.075, [-0.19, -0.34], [-0.13, 0.28], [0, 0.90]], [0.045, [0.20, -0.19], [0.17, 0.20], [0.10, 0.54]]),
    bullBuckle: strokes([0.075, [-0.89, 0.32], [-0.42, 0.08], [0, 0], [0.42, 0.08], [0.89, 0.32]],
      [0.037, [-0.65, 0.56], [0, 0.28], [0.65, 0.56]]),
    spinEdge: sweptSilk(),
    swordBeat: strokes([0.087, ...sweepPoints(-1.44, 0.83, 0.99)], [0.042, ...sweepPoints(-0.91, 0.46, 0.82)]),
    spearDrive: strokes([0.054, [0, -0.39], [0, 0.14], [0, 1.14]],
      [0.026, [-0.20, -0.08], [-0.08, 0.35], [0, 0.85]], [0.026, [0.20, -0.08], [0.08, 0.35], [0, 0.85]]),
    boarDrive: strokes([0.118, [-0.39, -0.21], [0, 0.26], [0.39, -0.21]], [0.065, [-0.41, 0.23], [0, 0.89], [0.41, 0.23]]),
    waveCast: strokes([0.103, ...sweepPoints(-1.48, 1.48, 1.00)], [0.043, ...sweepPoints(-0.97, 0.97, 0.74)]),
    fanCast: strokes(...[-0.61, -0.29, 0.07, 0.31, 0.64].map(x => [0.034, [x * 0.04, -0.22], [x * 0.44, 0.17], [x, 0.76]])),
    retreatCast: strokes([0.061, [-0.54, -0.57], [-0.1, -0.16], [0, 0.65]], [0.043, [0.58, -0.62], [0.2, -0.22], [0, 0.40]]),
    galeCast: strokes([0.061, [0, -0.41], [0, 0.22], [0, 1.15]], [0.041, [-0.38, 0.16], [0, 0.78], [0.38, 0.16]]),
    axeImpact: strokes(...[-2.14, -1.05, -0.08, 0.81, 1.83, 2.78].map((a, i) => {
      const length = i % 2 ? 1 : 0.8;
      return [0.053, [0.09 * Math.sin(a), 0.09 * Math.cos(a)], [0.44 * Math.sin(a), 0.44 * Math.cos(a)],
        [length * Math.sin(a + 0.27), length * Math.cos(a + 0.27)]];
    })),
    thrust: cueGeometry({
      positions: [-0.16, 0, -0.48, -0.026, 0, 0.20, 0, 0, 1, 0.026, 0, 0.20, 0.16, 0, -0.48],
      indices: [0, 1, 2, 2, 3, 4]
    }),
    glint: cueGeometry({
      positions: [-1, 0, 0, 0, -0.065, 0, 1, 0, 0, 0, 0.065, 0, 0, -0.55, 0, 0, 0.55, 0, -0.055, 0, 0, 0.055, 0, 0],
      indices: [0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 5, 7]
    })
  };
  const stripIndices = [];
  for (let i = 0; i < EDGE_STEPS * 2; i += 2) stripIndices.push(i, i + 1, i + 2, i + 1, i + 3, i + 2);
  const slots = Array.from({ length: capacity }, () => {
    const material = createUnlitMaterial3D({ vertexColors: true, blending: 'normal', depthWrite: false, side: 'double', fog: false, opacity: 0 });
    const mesh = new Mesh3D(shapes.ring, material);
    mesh.name = 'skill-cue';
    mesh.castShadow = false;
    mesh.visible = false;
    mesh.renderOrder = 4;
    scene.addChild(mesh);
    const strip = cueGeometry({ positions: new Float32Array((EDGE_STEPS + 1) * 6), indices: stripIndices });
    strip.getAttribute('position').dynamic = true;
    return { mesh, material, strip, remaining: 0 };
  });
  const take = () => slots.reduce((lowest, item) => item.remaining < lowest.remaining ? item : lowest);
  function show(slot, geometry, at, yaw, radius, tint, { time = 0.28, opacity = 0.56, growth = 0.38, initial = 0.65, pitch = 0 } = {}) {
    Object.assign(slot, { remaining: time, time, radius, opacity, growth, initial, yaw, pitch });
    const { mesh, material } = slot;
    const bridge = geometry === slot.strip;
    mesh.name = bridge ? 'mounted-edge-bridge' : 'skill-cue';
    mesh.frustumCulled = !bridge;
    mesh.geometry = geometry;
    mesh.setPosition(...at);
    mesh.setRotation(pitch, yaw, 0);
    mesh.setScale(radius * initial, radius * initial, radius * initial);
    material.color.set(tint);
    material.opacity = opacity;
    mesh.visible = true;
  }
  return {
    show(shape, at, yaw, radius, tint, options) {
      show(take(), shapes[shape], at, yaw, radius, tint, options);
    },
    bridge(blade, end) {
      const [base, tip] = blade;
      const axis = tip.map((value, i) => value - base[i]);
      const lengthSq = axis.reduce((total, value) => total + value * value, 0);
      if (lengthSq < 1e-8) return;
      // Start on the working edge. Very close hits already read through the regular contact glint.
      const projection = axis.reduce((total, value, i) => total + value * (end[i] - base[i]), 0) / lengthSq;
      const reach = Math.max(0.5, Math.min(1, projection));
      const from = base.map((value, i) => value + axis[i] * reach);
      const [dx, dy, dz] = end.map((value, i) => value - from[i]);
      const gap = Math.hypot(dx, dy, dz);
      if (!(gap >= 0.46 && gap <= 1.6)) return;

      const slot = take();
      const position = slot.strip.getAttribute('position');
      const horizontal = Math.hypot(dx, dz);
      const sideX = horizontal > 1e-6 ? dz / horizontal : 1;
      const sideZ = horizontal > 1e-6 ? -dx / horizontal : 0;
      const curvature = Math.min(0.22, gap * 0.20);
      for (let i = 0; i <= EDGE_STEPS; i++) {
        const t = i / EDGE_STEPS;
        const bend = 2 * t * (1 - t);
        const x = from[0] + dx * t + sideX * bend * curvature;
        const y = from[1] + dy * t + bend * 0.10;
        const z = from[2] + dz * t + sideZ * bend * curvature;
        const width = 0.046 * Math.sin(Math.PI * t) ** 0.75;
        position.data.set([
          x - sideX * width * 0.45, y - width * 0.89, z - sideZ * width * 0.45,
          x + sideX * width * 0.45, y + width * 0.89, z + sideZ * width * 0.45
        ], i * 6);
      }
      position.touch();
      show(slot, slot.strip, [0, 0, 0], 0, 1, [0.79, 0.88, 1], { time: 0.13, opacity: 0.87, growth: 0, initial: 1 });
    },
    update(dt) {
      for (const slot of slots) {
        if (slot.remaining <= 0) continue;
        slot.remaining = Math.max(0, slot.remaining - dt);
        slot.mesh.visible = slot.remaining > 0;
        const fade = slot.remaining / slot.time;
        if (slot.mesh.geometry === shapes.spinEdge)
          slot.mesh.setRotation(slot.pitch, slot.yaw + .93*(1-fade*fade), 0);
        const size = slot.radius * (slot.initial + slot.growth * (1 - fade ** 2));
        slot.material.opacity = slot.opacity * fade ** 2;
        slot.mesh.setScale(size, size, size);
      }
    },
    clear() {
      for (const slot of slots) {
        slot.remaining = 0;
        slot.mesh.visible = false;
      }
    }
  };
}

/** Place the effect at the near side of the defender, with a small correction from a nearby blade. */
function contact(e, body, from, blade, depth) {
  if (e.mountedImpact) {
    body = mountedContactBody(e.mountedImpact);
    from = [e.mountedImpact.from[0], body[1], e.mountedImpact.from[1]];
    blade = null;
  }
  const dx = body[0] - from[0],
    dz = body[2] - from[2],
    d = Math.hypot(dx, dz) || 1,
    x = dx / d,
    z = dz / d;
  const point = e.point ? [...e.point] : e.mountedImpact ? mountedContactPoint(e.mountedImpact, depth)
    : [body[0] - x * depth, body[1] + (e.kick ? -0.32 : e.line === 'O' ? 0.18 : 0), body[2] - z * depth];
  if (blade && !e.point) {
    const [base, tip] = blade;
    const ray = tip.map((v, i) => v - base[i]);
    const lengthSquared = ray.reduce((sum, v) => sum + v * v, 0);
    if (lengthSquared > 1e-6) {
      const t = ray.reduce((sum, v, i) => sum + v * (point[i] - base[i]), 0) / lengthSquared;
      const close = ray.map((v, i) => base[i] + v * Math.max(0, Math.min(1, t)));
      // The logical sweep can reach while the animated sword tip is far away. Keep those sparks at the body.
      if (Math.hypot(...close.map((v, i) => v - point[i])) < 0.6)
        for (let i = 0; i < point.length; i++) point[i] += (close[i] - point[i]) * 0.48;
    }
  }
  const yaw = Math.atan2(x,z);
  const side = e.line === 'L' ? -1 : e.line === 'R' ? 1 : 0;
  return { point, yaw, away: [x + side * z * 0.65, 0.24, z - side * x * 0.65], back: [-x + side * z * 0.65, 0.4, -z - side * x * 0.65] };
}

/** Keep a short time window of the drawn edge. On fast displays, coalesce
 * intermediate samples while always drawing the current tip. The four bands
 * give one tapered stroke a coloured wash and a narrow pale ridge. */
function createSweep(scene) {
  const windowSeconds=.139, bands=[0,.58,.88,1], stride=bands.length;
  const positions = new Float32Array(TRAIL * stride * 3);
  const colors = new Float32Array(positions.length);
  const indices = [];
  for (let i = 0; i < TRAIL-1; i++) {
    for(let j=0;j<stride-1;j++){
      const a=i*stride+j;
      indices.push(a,a+1,a+stride,a+1,a+stride+1,a+stride);
    }
  }
  const geometry = createGeometry3D({ positions, colors, indices });
  const position=geometry.getAttribute('position'), color=geometry.getAttribute('color');
  position.dynamic = color.dynamic = true;
  const material = createUnlitMaterial3D({ vertexColors:true, blending:'additive', depthWrite:false, side:'double', fog:false });
  const mesh = new Mesh3D(geometry, material);
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.renderOrder = 5;
  mesh.visible = false;
  scene.addChild(mesh);
  const points = [];
  return {
    mesh,
    push(base, tip, strength, tint) {
      const last = points[0];
      if (last && (last.age>.082 || Math.hypot(tip[0]-last.tip[0],tip[1]-last.tip[1],tip[2]-last.tip[2])>1.35))
        points.length=0;
      if(points.length>=2 && points[1].age<windowSeconds/(TRAIL-1))points.shift();
      points.unshift({base,tip,strength,tint,age:0});
      if(points.length>TRAIL)points.pop();
    },
    clear() {
      points.length=0;
      mesh.visible=false;
    },
    update(dt) {
      mesh.visible=points.length>1;
      if(!points.length)return;
      if(mesh.visible){
        for(let i=0;i<TRAIL;i++){
          const p=points[Math.min(i,points.length-1)];
          const t=Math.min(1,p.age/windowSeconds);
          const light=(1-t)*(1-t)*p.strength;
          const width=(1-.85*t*t);
          for(let j=0;j<stride;j++){
            const index=(i*stride+j)*3;
            const inset=(1-bands[j])*width;
            const gain=light*(j===0?0:j===1?.14:j===2?.72:.21);
            for(let k=0;k<3;k++){
              position.data[index+k]=p.tip[k]+(p.base[k]-p.tip[k])*inset;
              color.data[index+k]=gain*(j===2 ? .26+.74*p.tint[k] : p.tint[k]);
            }
          }
        }
        position.touch();
        color.touch();
      }
      for(const p of points)p.age+=dt;
      while(points.length && points.at(-1).age>windowSeconds)points.pop();
    }
  };
}

export function createEffects(scene, { particles = 1, blood = true, groundAt = () => 0, reducedMotion = () => false } = {}) {
  const fx = { blood };
  const cues = createCuePool(scene, particles < 1 ? 8 : 14);
  const energy = createLuminousAccents(scene,{capacity:particles<1?3:6,reducedMotion});
  fx.presentationStats=()=>energy.snapshot();
  const mountedEdges = new Map();
  const dot = spriteTexture('dot'),
    petal = spriteTexture('petal');
  const emitter = (options) => {
    const capacity = Math.max(1, Math.round((options.capacity ?? 200) * particles));
    const e = createParticleEmitter3D({ space: 'world', rate: 0, map: dot, ...options, capacity });
    e.castShadow = false;
    scene.addChild(e);
    return e;
  };
  const sparks = emitter({ capacity: 260, lifetime: [0.18, 0.5], speed: [3, 9], spread: Math.PI, gravity: [0, -9, 0], drag: 1.2, startSize: 0.05, endSize: 0.01, startColor: 0xfff2c8, endColor: 0xff7a20, startOpacity: 1, endOpacity: 0, blending: 'additive', shape: 'sphere', radius: 0.04 });
  const parry = emitter({ capacity: 96, lifetime: [0.09, 0.29], speed: [4, 8], spread: 0.8, gravity: [0, -9, 0], drag: 2.8, startSize: 0.065, endSize: 0.009, startColor: 0xf3faff, endColor: 0x98c6ff, startOpacity: 1, endOpacity: 0, blending: 'additive', shape: 'sphere', radius: 0.025 });
  const impact = emitter({ capacity: 64, lifetime: [0.05, 0.16], speed: [0.55, 2.3], spread: 0.7, gravity: [0, -4, 0], drag: 4.8, startSize: 0.085, endSize: 0.025, startColor: 0xf5d4a2, endColor: 0xa88866, startOpacity: 0.8, endOpacity: 0, blending: 'normal', shape: 'sphere', radius: 0.047 });
  const red = emitter({ capacity: 220, lifetime: [0.3, 0.8], speed: [1, 3.6], spread: 1.1, gravity: [0, -7, 0], drag: 1.6, startSize: 0.07, endSize: 0.16, startColor: 0x7a0a06, endColor: 0x3a0503, startOpacity: 0.9, endOpacity: 0, shape: 'sphere', radius: 0.08 });
  const dust = emitter({ capacity: 200, lifetime: [0.6, 1.4], speed: [0.4, 1.4], spread: 1.3, direction: [0, 1, 0], gravity: [0, 0.3, 0], drag: 2.4, startSize: 0.2, endSize: 0.9, startColor: 0xb8a58a, endColor: 0xd8c8b0, startOpacity: 0.35, endOpacity: 0, shape: 'sphere', radius: 0.3 });
  const glow = emitter({ capacity: 160, lifetime: [0.25, 0.6], speed: [0.5, 2.5], spread: Math.PI, gravity: [0, 1.5, 0], drag: 2, startSize: 0.14, endSize: 0.02, startColor: 0xfff0b0, endColor: 0xffa040, startOpacity: 0.9, endOpacity: 0, blending: 'additive', shape: 'sphere', radius: 0.2 });
  const venom = emitter({ capacity: 260, lifetime: [1.2, 2.2], speed: [0.2, 0.7], spread: Math.PI, gravity: [0, 0.25, 0], drag: 1.2, startSize: 0.5, endSize: 1.4, startColor: 0x6a9a2a, endColor: 0x2c4a10, startOpacity: 0.32, endOpacity: 0, shape: 'sphere', radius: 1.6 });
  const fire = emitter({ capacity: 160, lifetime: [0.3, 0.8], speed: [2, 6], spread: Math.PI, gravity: [0, 3, 0], drag: 2.2, startSize: 0.5, endSize: 1.2, startColor: 0xffd890, endColor: 0x802010, startOpacity: 0.9, endOpacity: 0, blending: 'additive', shape: 'sphere', radius: 0.4 });
  const fightEmitters = [sparks, parry, impact, red, dust, glow, venom, fire];
  const burst = (e, at, n, dir) => {
    e.setPosition(at[0], at[1], at[2]);
    e.direction.set(dir ?? UP);
    e.burst(Math.max(1, Math.round(n * particles)));
  };

  // Light from a clash or a blast, fading fast.
  const flash = createPointLight3D({ color: 0xffc070, intensity: 0, range: 6 });
  scene.addChild(flash);
  const flashPulse = createVisualPulse();

  // Arrows: one model, cloned per shot.
  const arrowModel = createWeapon('arrow');
  const arrows = new Map();
  const waveMat = createUnlitMaterial3D({ vertexColors: true, blending: 'normal', depthWrite: false, side: 'double', opacity: 0.85 });
  const waveGeo = sweptSilk(true);
  // A shared, tapered wake around the actual arrow axis. Each kind changes width, length and hue.
  const wakeGeo = createGeometry3D({
    positions: [0, -1.58, 0, -0.10, -0.05, 0, 0, 0.35, 0, 0.10, -0.05, 0, 0, -0.05, -0.10, 0, -0.05, 0.10],
    colors: [0.08, 0.08, 0.08, 1, 1, 1, 0.55, 0.55, 0.55, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    indices: [0, 1, 2, 0, 2, 3, 0, 4, 2, 0, 2, 5]
  });
  const wakes = new Map();
  for (const [id, width, length, opacity] of [
    ['gale', 1.55, 1.45, 0.71], ['blast', 0.86, 0.72, 0.68], ['web', 0.54, 0.62, 0.44],
    ['fan', 0.44, 0.66, 0.43], ['volley', 0.58, 0.83, 0.57], ['backStep', 0.6, 0.78, 0.48]
  ]) {
    if (id === 'fan' && particles < 1) continue;
    wakes.set(id, {
      width, length,
      material: createUnlitMaterial3D({ color: SKILL_EFFECTS[id].tint, vertexColors: true,
        blending: 'normal', depthWrite: false, side: 'double', opacity })
    });
  }
  const webMat = createUnlitMaterial3D({ color: 0xe8e6dc, opacity: 0.55, blending: 'normal', depthWrite: false, side: 'double' });
  const webs = new Map();

  function webGeometry() {
    // Spokes and rings of thin quads, lying on the ground.
    const pos = [],
      idx = [];
    const quad = (a, b, w) => {
      const dx = b[0] - a[0],
        dz = b[1] - a[1],
        l = Math.hypot(dx, dz) || 1;
      const nx = (-dz / l) * w,
        nz = (dx / l) * w;
      const base = pos.length / 3;
      pos.push(a[0] + nx, 0.03, a[1] + nz, a[0] - nx, 0.03, a[1] - nz, b[0] + nx, 0.03, b[1] + nz, b[0] - nx, 0.03, b[1] - nz);
      idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    };
    for (let s = 0; s < 12; s++) {
      const a = (s / 12) * Math.PI * 2;
      quad([0, 0], [Math.cos(a), Math.sin(a)], 0.0045);
    }
    for (let r = 1; r <= 5; r++) {
      const rr = r / 5;
      for (let s = 0; s < 12; s++) {
        const a = (s / 12) * Math.PI * 2,
          b = ((s + 1) / 12) * Math.PI * 2;
        quad([Math.cos(a) * rr, Math.sin(a) * rr], [Math.cos(b) * rr, Math.sin(b) * rr], 0.0035);
      }
    }
    return createGeometry3D({ positions: pos, indices: idx });
  }
  const webGeo = webGeometry();

  const sweeps = new Map();
  fx.sweep = (id) => {
    let s = sweeps.get(id);
    if (!s) sweeps.set(id, (s = createSweep(scene)));
    return s;
  };

  const floor = (at, y = 0.07) => [at[0], groundAt(at[0], at[2]) + y, at[2]];
  const ahead = (at, yaw, metres, height = at[1]) => [at[0] + Math.sin(yaw) * metres, height, at[2] + Math.cos(yaw) * metres];
  function skillCue(id, at, yaw, blade, part, active) {
    const profile = SKILL_EFFECTS[id];
    const preparation = !active && SKILL_PREPARATION[id];
    if (preparation) {
      const { shape, radius, time } = preparation;
      cues.show(shape, floor(at), yaw, radius, profile.tint, { time, opacity: 0.81, initial: 0.86, growth: -0.16 });
      return;
    }
    const release = active && SKILL_RELEASE[id];
    if (release?.anchor) {
      const edge = release.anchor === 'edge';
      const origin = edge ? blade?.[1] ?? ahead(at, yaw, 0.55) : floor(at, 0.82);
      const angle = id === 'swing' ? yaw + (part % 2 ? 0.65 : -0.70) : yaw;
      const sweep = release.shape === 'spinEdge';
      cues.show(release.shape, origin, angle, release.radius, sweep ? [1,.77,.6] : profile.tint,
        { time: release.time, opacity: sweep ? .72 : .85, initial: 0.77, growth: 0.32, pitch: edge ? 0.20 : 0.04 });
      energy.show('halo',origin,profile.tint);
      return;
    }
    const shape = active ? profile?.release : profile?.preparation;
    if (!shape) return;
    const onTip = shape === 'glint' || active && shape === 'thrust';
    const place = onTip ? blade?.[1] ?? ahead(at, yaw, 0.55) : floor(at);
    const radius = shape === 'thrust' ? (active ? 0.68 : 0.83)
      : shape === 'glint' ? (active ? 0.38 : 0.32) : (active ? 1.22 : 0.78);
    const angle = shape === 'split' && active ? yaw + part * 1.77 : yaw;
    cues.show(shape, place, angle, radius, profile.tint,
      active ? { time: 0.23, opacity: 0.84, initial: 0.8, growth: 0.25 }
        : { time: 0.31, opacity: 0.70, initial: 0.90, growth: -0.33 });
    if(active)energy.show('halo',place,profile.tint);
  }

  /** Answer one event of the fight. `where(id)` gives a man's chest place. */
  fx.event = (e, where, bladeOf, { shield = false, armoured = false, heading = 0, regiment } = {}) => {
    const at = where(e.who);
    switch (e.type) {
      case 'block':
      case 'deflect': {
        const blade = e.arrow ? null : bladeOf(e.by);
        const { point, back, yaw } = contact(e, at, where(e.by), blade, shield ? 0.43 : 0.34);
        if (e.type === 'deflect') {
          if (!reducedMotion()) cues.show('parryLine', point, Math.atan2(back[0],back[2]),.41,[.74,.92,1],
            {time:.21, opacity:.86, initial:.43, growth:.73, pitch:1.39});
          burst(parry, point, 10, back);
          burst(glow, point, 4, back);
        } else if (shield) {
          burst(impact, point, e.arrow ? 3 : 6, back);
          burst(sparks, point, e.arrow ? 4 : 8, back);
        } else {
          burst(sparks, point, e.arrow ? 6 : e.heavy ? 17 : 12, back);
        }
        if (e.arrow || reducedMotion()) break;
        const {shape} = contactStroke(e);
        energy.show(shape,point,e.type==='deflect'?[.66,.86,1]:[1,.75,.32],{yaw,size:.48,duration:.23});
        flash.setPosition(point[0], point[1], point[2]);
        flash.color.set(e.type==='deflect'?[.66,.86,1]:[1,.60,.22]);
        flash.intensity = flashPulse.begin(e.type === 'deflect' ? .82 : shield ? .52 : .61, 0.095);
        break;
      }
      case 'hit': {
        if (e.quiet || e.poison) break;
        const strong = e.heavy > 0.5 || e.crit || e.broke;
        const special = SKILL_EFFECTS[e.skill];
        const style = regimentAccent(regiment);
        const blade = e.arrow || e.kick || !e.line ? null : bladeOf(e.by);
        const { point, yaw, away, back } = contact(e, at, e.by ? where(e.by) : at, blade, 0.23);
        // The generic rider marker (2.15 m) sits on the helmet in a gallop.
        // Only lower estimated contacts. Exact points and the committed
        // mounted sweep already have their own anchors, and a mount can fall
        // on this same hit, leaving a standing-height marker.
        const riderFallback = e.rider && !e.point && !e.mountedImpact && at[1] - groundAt(at[0], at[2]) > 1.9;
        if (riderFallback) point[1] = Math.min(point[1], at[1] - 0.47);
        const {shape,roll} = contactStroke(e);
        const size = riderFallback ? .16 : strong ? .59 : e.glance || e.graze ? .31 : .44;
        energy.show(shape, point, special?.tint ?? style.tint, { yaw, roll, size, duration: strong ? .24 : .19 });
        if (strong && !e.graze && !e.glance && !reducedMotion()) {
          cues.show('resolve',point, Math.atan2(away[0],away[2]),.49, special?.tint ?? style.tint,
            {time:.164, opacity:.92, initial:.37, growth:.82, pitch:1.38});
        }
        if (e.mountedImpact && e.line === 'R' && blade && !e.graze && !e.broke) {
          // A sweep can hit several targets. One extension follows the closest contact on that beat.
          const { at: [x, z], from: [rx, rz] } = e.mountedImpact;
          const rangeSq = (x - rx) ** 2 + (z - rz) ** 2;
          const previous = mountedEdges.get(e.by);
          if (!previous || e.time > previous.time || (e.time === previous.time && rangeSq < previous.rangeSq))
            mountedEdges.set(e.by, { time: e.time, rangeSq, blade, point });
        }
        burst(impact, point, strong || special?.impact === 'blunt' ? 8 : e.arrow ? 3 : 5, away);
        if (e.glance || armoured || e.crit || special?.impact === 'steel')
          burst(sparks, point, e.glance ? 9 : strong ? 8 : 4, back);
        if (fx.blood && !e.kick && !e.glance && special?.impact !== 'arcane')
          burst(red, point, strong ? 16 : e.arrow ? 4 : 8, away);
        if (e.kick || special?.impact === 'blunt') burst(dust, floor(at, 0.2), 6);
        const accent = SKILL_CONTACT[e.skill];
        if (accent && !e.graze && !e.broke) {
          const angle = Math.atan2(away[0], away[2]);
          cues.show(accent.shape, point, angle, accent.radius, special.tint,
            { time: 0.16, opacity: 0.92, initial: 0.68, growth: 0.46, pitch: 0.48 });
          if (e.skill === 'bull' || e.skill === 'boar') burst(dust, floor(point, 0.11), 6, away);
        } else if (special?.impact === 'steel' || e.mountedImpact)
          cues.show('glint', point, heading, 0.28, special?.tint ?? [0.85, 0.93, 1], { time: 0.13, opacity: 0.92 });
        break;
      }
      case 'break': {
        const origin = e.point ?? at;
        if (!reducedMotion()) cues.show('splitGuard',origin,heading,.58,[1,.61,.19],
          {time:.23, opacity:.89, initial:.31, growth:1.18, pitch:1.42});
        energy.show('shatter',origin,[1,.57,.19],{size:.51,duration:.24,yaw:heading});
        burst(sparks, origin, 16);
        burst(glow, origin, 9);
        break;
      }
      case 'land':
        if (e.who && !reducedMotion()) {
          burst(dust,floor(at,.07),e.mounted?12:6);
          if (e.mounted) cues.show('bell',floor(at,.028),heading,.86,[.90,.82,.64],{time:.23,opacity:.38});
        }
        break;
      case 'step':
        burst(dust, floor(at, 0.1), 5);
        break;
      case 'horseRam': {
        const [x, z] = e.at ?? [at[0], at[2]];
        const from = where(e.by);
        const direction = [x - from[0], 0, z - from[2]];
        const stride = Math.hypot(direction[0], direction[2]) || 1;
        const away = [direction[0] / stride, 0.35, direction[2] / stride];
        const feet = [x, 0, z];
        burst(impact, floor(feet, 0.84), 7, away);
        burst(dust, floor(feet, 0.13), 10, away);
        break;
      }
      case 'skillBeat':
        if (e.part < 0) {
          burst(dust, floor(at, 0.09), 7);
          break;
        }
        skillCue(e.id, at, heading, bladeOf(e.who), e.part ?? 0, true);
        if (['spin', 'charge', 'moon', 'boar', 'stepCut', 'turning', 'shieldSlam'].includes(e.id))
          burst(dust, floor(at, 0.1), e.id === 'boar' && e.part === 1 ? 9 : 5);
        break;
      case 'loose': {
        const profile = SKILL_EFFECTS[e.skill];
        if (!profile?.release) break;
        const wave = e.skill === 'wave';
        const release = SKILL_RELEASE[e.skill];
        if (release) {
          const origin = floor(ahead(at, e.yaw, wave ? 0.74 : 0.58), release.height);
          cues.show(release.shape, origin, e.yaw, release.radius, profile.tint,
            { time: release.time, opacity: 0.88, initial: 0.83, growth: 0.23, pitch: wave ? 0.33 : 0.08 });
          energy.show('halo',origin,profile.tint);
          break;
        }
        const origin = floor(ahead(at, e.yaw, wave ? 0.9 : 0.67), wave ? 0.92 : 1.45);
        cues.show(profile.release, origin, e.yaw, wave ? 0.96 : e.skill === 'fan' ? 0.67 : 0.48, profile.tint,
          { time: wave ? 0.21 : 0.18, opacity: 0.88, initial: 0.95 });
        energy.show('halo',origin,profile.tint);
        if (e.skill === 'backStep') burst(dust, floor(at, 0.13), 7);
        break;
      }
      case 'slam': {
        const at = [e.at[0], 0, e.at[1]];
        const tint = SKILL_EFFECTS[e.skill]?.tint ?? SKILL_EFFECTS.down.tint;
        cues.show(e.skill === 'down' ? 'axeImpact' : 'ring', floor(at, 0.075), heading, e.radius, tint,
          { time: 0.44, opacity: 0.95, initial: 0.39, growth: 0.61 });
        energy.show('halo',floor(at,.14),tint,{size:.92,duration:.36});
        if (e.skill === 'drop') cues.show('split', floor(at, 0.09), heading + Math.PI, e.radius * 0.73, tint,
          { time: 0.45, opacity: 0.64, initial: 0.55, growth: 0.43 });
        burst(dust, floor(at, 0.15), e.skill === 'leap' ? 19 : 28);
        burst(impact, floor(at, 0.28), 8);
        break;
      }
      case 'blast': {
        const at = [e.at[0], 0, e.at[1]];
        burst(fire, floor(at, 0.7), 32);
        burst(sparks, floor(at, 0.8), 24);
        burst(dust, floor(at, 0.2), 20);
        if (!reducedMotion()) {
          flash.setPosition(...floor(at, 1.2));
          flash.color.set([1,.50,.16]);
          flash.intensity = flashPulse.begin(8, 0.16);
        }
        cues.show('ring', floor(at, 0.075), 0, e.radius, SKILL_EFFECTS.blast.tint,
          { time: 0.4, opacity: 0.94, initial: 0.24, growth: 0.76 });
        energy.show('halo',floor(at,.13),SKILL_EFFECTS.blast.tint,{size:.92,duration:.36});
        break;
      }
      case 'mist': {
        const at = [e.at[0], 0, e.at[1]];
        burst(venom, floor(at, 0.55), 43);
        cues.show('split', floor(at, 0.075), 0, e.radius, SKILL_EFFECTS.mist.tint,
          { time: 0.54, opacity: 0.62, initial: 0.44, growth: 0.56 });
        break;
      }
      case 'web':
        cues.show('ring', floor([e.at[0], 0, e.at[1]]), 0, e.radius, SKILL_EFFECTS.web.tint,
          { time: 0.35, opacity: 0.71, initial: 0.58, growth: 0.42 });
        break;
      case 'shout':
        burst(glow, at, 13);
        cues.show('ring', floor(at, 0.08), heading, 2.1, SKILL_EFFECTS.shout.tint, { time: 0.35, opacity: 0.89 });
        cues.show('split', floor(at, 0.20), heading, 1.54, SKILL_EFFECTS.shout.tint, { time: 0.49, opacity: 0.69 });
        energy.show('halo',floor(at,.27),SKILL_EFFECTS.shout.tint,{size:.92,duration:.36});
        break;
      case 'skill':
        skillCue(e.id, at, heading, bladeOf(e.who), 0, false);
        break;
      case 'lance':
        skillCue('couch', at, heading, bladeOf(e.who), 0, false);
        break;
      case 'skillCancel':
        if (e.id === 'spin') cues.show('arc', floor(at), heading, 0.84, SKILL_EFFECTS.counter.tint, { time: 0.19, opacity: 0.65 });
        break;
    }
  };

  /** Each frame: fly the arrows, place webs, run the emitters. */
  fx.update = (dt, game, bowLaunchOf) => {
    for (const e of fightEmitters) e.update(dt);
    const still = reducedMotion();
    if (still) flashPulse.clear();
    flash.intensity = flashPulse.advance(dt);
    cues.update(dt);
    energy.update(dt);
    for (const { blade, point } of mountedEdges.values()) cues.bridge(blade, point);
    mountedEdges.clear();
    const live = new Set();
    for (const shot of game?.shots ?? []) {
      live.add(shot);
      const height = groundAt(shot.x, shot.z);
      // Arrow height already includes the ground under its origin. Only
      // travelling ground waves store an offset above the current surface.
      const worldY = shot.kind === 'wave' ? height + shot.y : shot.y;
      let entry = arrows.get(shot);
      if (!entry) {
        let view, wake, handoff;
        if (shot.kind === 'wave') {
          view = new Mesh3D(waveGeo, waveMat);
          view.castShadow = false;
          view.renderOrder = 4;
        } else {
          view = arrowModel.node.clone();
          if (shot.kind === 'arrow' && !shot.skill) {
            const launch = bowLaunchOf?.(shot.by);
            if (launch && !shot.done) {
              const offset = [launch.at[0] - shot.x, launch.at[1] - worldY, launch.at[2] - shot.z];
              const speed = Math.hypot(shot.vx, shot.vy, shot.vz);
              const [dx, dy, dz] = launch.direction;
              // Ignore stale views after a hitch or when the pose faces away from the shot.
              if (Math.hypot(...offset) <= 0.95 && dx * shot.vx + dy * shot.vy + dz * shot.vz > speed * 0.6)
                handoff = { offset, direction: launch.direction, age: 0 };
            }
          }
          const style = wakes.get(shot.skill ?? shot.kind);
          if (style) {
            wake = new Mesh3D(wakeGeo, style.material);
            wake.castShadow = false;
            wake.setScale(style.width, style.length, style.width);
            view.addChild(wake);
          }
        }
        scene.addChild(view);
        entry = { view, wake, handoff };
        arrows.set(shot, entry);
      }
      const { view, wake } = entry;
      if (wake) wake.visible = !shot.done;
      if (shot.kind === 'wave') {
        const yaw = Math.atan2(shot.vx, shot.vz);
        view.setPosition(shot.x, worldY, shot.z);
        view.setRotation(0, yaw, 0);
        view.visible = !shot.done;
        continue;
      }
      if (!shot.done || !shot.stuck) {
        const sp = Math.hypot(shot.vx, shot.vy, shot.vz) || 1;
        const d = [shot.vx / sp, shot.vy / sp, shot.vz / sp];
        const position = [shot.x, worldY, shot.z];
        if (entry.handoff && !shot.done) {
          const { offset, direction, age } = entry.handoff;
          const t = Math.min(1, age / 0.045);
          const weight = 1 - t * t * (3 - 2 * t);
          for (let i = 0; i < 3; i++) {
            position[i] += offset[i] * weight;
            d[i] += (direction[i] - d[i]) * weight;
          }
          const length = Math.hypot(...d);
          for (let i = 0; i < 3; i++) d[i] /= length;
          entry.handoff.age += dt;
          if (t === 1) entry.handoff = null;
        }
        // Arrow model points along +Y.
        const ax = [d[2], 0, -d[0]];
        const al = Math.hypot(ax[0], ax[2]);
        const angle = Math.acos(Math.max(-1, Math.min(1, d[1])));
        const s = Math.sin(angle / 2) / (al || 1);
        view.setQuaternion(ax[0] * s, 0, ax[2] * s, Math.cos(angle / 2));
        view.setPosition(position[0], Math.max(height + 0.02, position[1]), position[2]);
      }
      view.visible = !(shot.done && shot.stuck);
    }
    for (const [shot, { view }] of arrows) {
      if (!live.has(shot)) {
        view.removeFromParent();
        arrows.delete(shot);
      }
    }
    const clouds = new Set(game?.clouds ?? []);
    for (const c of clouds) {
      if (c.kind === 'web' && !webs.has(c)) {
        const m = new Mesh3D(webGeo, webMat);
        m.castShadow = false;
        m.setPosition(c.x, groundAt(c.x, c.z), c.z);
        m.setScale(c.radius, 1, c.radius);
        scene.addChild(m);
        webs.set(c, m);
      }
      if (c.kind === 'mist' && Math.random() < dt * 12) {
        const angle = Math.random() * 2 * Math.PI;
        const radius = Math.sqrt(Math.random()) * c.radius * 0.58;
        burst(venom, floor([c.x + Math.cos(angle) * radius, 0, c.z + Math.sin(angle) * radius], 0.57), 2);
      }
    }
    for (const [c, m] of webs) {
      if (!clouds.has(c)) {
        m.removeFromParent();
        webs.delete(c);
      }
    }
    for (const s of sweeps.values()) still ? s.clear() : s.update(dt);
  };

  const flames = emitter({ capacity: 260, lifetime: [0.4, 0.9], speed: [0.6, 1.6], direction: [0, 1, 0], spread: 0.35, gravity: [0, 1.2, 0], drag: 1.5, startSize: 0.34, endSize: 0.08, startColor: 0xffe2a0, endColor: 0xd03010, startOpacity: 0.9, endOpacity: 0, blending: 'additive', shape: 'sphere', radius: 0.22 });
  /** A tongue of flame at a fire. */
  fx.flame = (at) => {
    burst(flames, at, 2);
    if (Math.random() < 0.15) burst(glow, [at[0], at[1] + 0.3, at[2]], 1);
  };
  const tickFlames = (dt) => flames.update(dt);
  fx.tickFire = tickFlames;

  /** Clear everything for a new fight. */
  fx.clear = () => {
    for (const { view } of arrows.values()) view.removeFromParent();
    arrows.clear();
    for (const [, m] of webs) m.removeFromParent();
    webs.clear();
    for (const e of fightEmitters) e.reset();
    for (const s of sweeps.values()) s.clear();
    cues.clear();
    energy.clear();
    mountedEdges.clear();
    flashPulse.clear();
    flash.intensity = 0;
  };

  /** Weather: petals, snow, motes, embers — a slow field of particles around the camera. */
  fx.weather = (kind) => {
    fx.ambient?.removeFromParent();
    fx.ambient = null;
    if (!kind) return;
    const opts = {
      petals: { count: 520, lifetime: [5, 9], speed: [0.2, 0.7], direction: [0.4, -1, 0.2], spread: 0.6, gravity: [0.15, -0.35, 0.05], startSize: [0.05, 0.08], endScale: 0.9, startColor: 0xf6b8c8, endColor: 0xe890a8, startOpacity: 0.95, endOpacity: 0.7, spin: [-3, 3], shape: 'box', radius: 14 },
      snow: { count: 1400, lifetime: [5, 9], speed: [0.3, 0.9], direction: [0.2, -1, 0.1], spread: 0.4, gravity: [0.05, -0.5, 0], startSize: [0.03, 0.06], endScale: 1, startColor: 0xffffff, endColor: 0xf0f4ff, startOpacity: 0.9, endOpacity: 0.8, shape: 'box', radius: 16 },
      motes: { count: 320, lifetime: [6, 11], speed: [0.05, 0.2], direction: [0, 1, 0], spread: Math.PI, gravity: [0, 0.02, 0], startSize: [0.02, 0.04], endScale: 0.6, startColor: 0xfff6d0, endColor: 0xd8f0c0, startOpacity: 0.6, endOpacity: 0, shape: 'box', radius: 12 },
      embers: { count: 260, lifetime: [2, 4], speed: [0.4, 1.2], direction: [0, 1, 0], spread: 0.5, gravity: [0, 0.6, 0], startSize: [0.02, 0.05], endScale: 0.3, startColor: 0xffc070, endColor: 0xff5010, startOpacity: 1, endOpacity: 0, shape: 'box', radius: 12 },
      dust: { count: 260, lifetime: [6, 10], speed: [0.1, 0.4], direction: [1, 0.1, 0.2], spread: 0.6, gravity: [0, 0, 0], startSize: [0.03, 0.06], endScale: 1, startColor: 0xe8dcc0, endColor: 0xe8dcc0, startOpacity: 0.35, endOpacity: 0, shape: 'box', radius: 14 }
    }[kind];
    if (!opts) return;
    const gpu = createGpuParticles3D({ ...opts, map: kind === 'petals' ? petal : dot, count: Math.round(opts.count * particles), extents: [opts.radius, 5, opts.radius] });
    gpu.castShadow = false;
    gpu.setPosition(0, kind === 'embers' || kind === 'motes' ? 1.5 : 6, 0);
    scene.addChild(gpu);
    fx.ambient = gpu;
  };
  fx.tickWeather = (dt) => {
    fx.ambient?.update?.(dt);
    tickFlames(dt);
  };
  return fx;
}
