// What a blow looks like: spear light, warnings on the ground, the formation of the pear-blossom rain,
// sparks, fire and falling snow. The shapes are plain meshes; one small fragment shader gives them
// their sweep, grain and decay, so nothing here is a picture pasted on a card.
import {
  InstancedMesh3D,
  Mesh3D,
  createCustomShader3D,
  createGeometry3D,
  createPointLight3D,
  createUnlitMaterial3D
} from '@egret/engine/world3d';
import { createBuilder, rgb } from './build.mjs';

const FX_GLSL = `
float fHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float fNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
    return mix(mix(fHash(i), fHash(i + vec2(1.0, 0.0)), u.x), mix(fHash(i + vec2(0.0, 1.0)), fHash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fLine(float v, float at, float w) { return 1.0 - smoothstep(0.0, w, abs(v - at)); }
vec4 customFragment(vec4 color, vec3 worldPosition, vec3 normal, vec2 uv) {
    float age = uCustom[0].x, seed = uCustom[0].y, k = uCustom[0].z;
    int mode = int(uCustom[0].w + 0.5);
    vec3 tint = uCustom[1].rgb;
    float power = uCustom[1].a, a = 0.0, hot = 0.0;
    if (mode == 0) {
        // A cut: the head of the sweep runs along the arc and leaves a tail; the edge is a thin bright
        // core at the rim that thins to nothing inward and to a point at both ends.
        float behind = 0.11 + age * 1.83 - uv.x;
        float tail = smoothstep(0.0, 0.06, behind) * (1.0 - smoothstep(0.04, 0.94, behind));
        float ends = max(0.0, sin(uv.x * 3.14159));
        float edge = 0.85 + ends * 0.05;
        float width = clamp(fwidth(uv.y), 0.009, 0.05);
        float core = fLine(uv.y, edge, width + 0.039 * ends);
        float silk = fLine(uv.y, edge - 0.09 * ends, width + 0.018)
                   + fLine(uv.y, edge + 0.062 * ends, width + 0.009);
        float wash = fLine(uv.y, edge - 0.13 * ends, 0.26 * ends + width);
        float grain = fNoise(vec2(uv.x * 16.0 - age * 5.0 + seed, uv.y * 24.0));
        a = tail * smoothstep(0.0, 0.32, ends) * (1.48 * core + 0.68 * silk + wash * (0.14 + grain * 0.39));
        hot = core * 0.87 + tail * 0.11;
    } else if (mode == 1) {
        // A ring of force running outward.
        float grain = fNoise(vec2(uv.x * 40.0 + seed, age * 3.0));
        float offset = (uv.y - 0.78) * 8.0;
        a = (exp(-offset * offset) + smoothstep(0.2, 0.8, uv.y) * 0.12 * step(uv.y, 0.8)) * pow(1.0 - age, 1.5) * (0.6 + grain * 0.7);
        hot = a * 0.5;
    } else if (mode == 2) {
        // A seal drawn in one pass. Five overlapping petals open from the
        // spear butt, then a counter-rotating band tightens before the burst.
        vec2 p = uv * 2.0 - 1.0;
        float r = length(p), ang = atan(p.y, p.x + 0.00001);
        float w = clamp(fwidth(r), 0.0035, 0.028);
        float charge = max(0.0, k - 1.0);
        float opened = smoothstep(r - 0.08, r + 0.15, k * 1.16);
        float phase = ang * 5.0 - age * 1.12;
        float lobe = 0.5 + 0.5 * cos(phase);
        float petal = 0.16 + 0.51 * lobe - 0.10 * charge;
        float inner = fLine(r, petal, w * 2.0 + 0.007);
        float veins = fLine(r, 0.14 + (1.0 - lobe) * 0.42, w * 1.4 + 0.008);
        float ink = fLine(r, petal - 0.045, w + 0.009) * lobe;
        float rings = fLine(r, 0.974, w + 0.009) + fLine(r, 0.80, w + 0.006) + fLine(r, 0.19, w + 0.009);
        float heart = fLine(r, 0.13 + lobe * 0.17, w + 0.008);
        float dial = abs(fract(ang * 1.59155 + age * 0.24) - 0.5);
        float tips = fLine(dial + abs(r - 0.89) * 1.12, 0.084, 0.027 + w);
        float teeth = fLine(fract(dial * 6.0), 0.50, 0.12) * fLine(r, 0.887, 0.038);
        float gather = charge * fLine(r, 0.93 - charge * 0.72, w + 0.042);
        float strokes = inner + veins * 0.67 + ink * 0.58 + rings + tips + teeth * 0.78 + heart;
        a = opened * (strokes * (0.81 + charge * 0.19) + gather + 0.12 * fLine(r, petal, 0.11)) * uCustom[2].x;
        hot = tips * 0.58 + gather * 0.82 + veins * 0.30;
    } else if (mode == 3) {
        // The dark backing stays visible on snow. A continuous amber edge means guard;
        // diagonal stripes and an interrupted vermilion edge mean get out of the shape.
        float hard = uCustom[2].y, edgeType = uCustom[2].z;
        float edge = 1.0 - uv.y;
        if (edgeType > 0.5) edge = min(edge, min(uv.x, 1.0 - uv.x));
        if (edgeType > 1.5) edge = min(edge, uv.y);
        float thickness = clamp(fwidth(edge) * 1.2, 0.009, 0.036);
        float outer = 1.0 - smoothstep(thickness * 2.8, thickness * 4.5, edge);
        float rim = 1.0 - smoothstep(thickness, thickness * 2.4, abs(edge - thickness * 1.4));
        float slash = smoothstep(0.52, 0.72, fract(uv.x * 16.0 - uv.y * 9.0));
        float front = 1.0 - smoothstep(0.015, 0.045, abs(uv.y - max(0.07, k)));
        // Keep the same geometric and temporal cue, but separate it from
        // bright snow, lamps and decorative bursts with a dark outer keyline.
        float chevron = fLine(fract((uv.y + abs(uv.x - 0.5) * 0.10 - k * 0.22) * 4.0), 0.50, 0.087);
        float arrow = step(1.5, edgeType) * chevron * (1.0 - smoothstep(0.22, 0.38, abs(uv.x - 0.5)));
        float signal = max(rim * mix(1.0, 0.22 + slash * 0.78, hard), front * 0.91);
        signal = max(signal, arrow * (0.55 + k * 0.28));
        signal = max(signal, hard * slash * mix(0.36, 0.59, uv.y));
        vec3 body = mix(vec3(0.080, 0.019, 0.009), vec3(0.27, 0.009, 0.016), hard);
        vec3 line = mix(tint, vec3(1.0, 0.90, 0.60), front * 0.30 + k * 0.11);
        float fill = 0.29 + hard * 0.08 + step(uv.y, k) * 0.16;
        a = max(fill, max(outer * 0.82, signal * 0.95)) * uCustom[2].x;
        return vec4(mix(body, line, signal), a);
    } else if (mode == 4) {
        // A standing column of light.
        float across = 1.0 - abs(uv.x * 2.0 - 1.0);
        float grain = fNoise(vec2(uv.x * 4.0 + seed, uv.y * 7.0 - age * 3.0));
        a = (pow(across, 6.0) * 1.4 + pow(across, 2.0) * 0.45 * (0.5 + grain)) * pow(1.0 - uv.y, max(k, 0.2)) * uCustom[2].x;
        hot = pow(across, 8.0);
    } else if (mode == 6) {
        // A scar on the ground: cracks running out from where the blow fell, and a broken ring round it.
        vec2 p = uv * 2.0 - 1.0;
        float r = length(p), ang = atan(p.y, p.x);
        float wander = fNoise(vec2(ang * 2.5 + seed, r * 3.0)) - 0.5;
        float ray = abs(fract((ang + wander * 0.9) * 7.0 / 6.28318 + seed) - 0.5);
        float cracks = smoothstep(0.05 + r * 0.05, 0.0, ray * (0.25 + r)) * smoothstep(1.0, 0.25, r) * step(fHash(vec2(floor((ang + wander * 0.9) * 7.0 / 6.28318 + seed), seed)), 0.8);
        float ring = fLine(r + wander * 0.25, 0.42, 0.035) * 0.7 * step(0.35, fNoise(vec2(ang * 5.0, seed)));
        a = (cracks * 1.3 + ring + exp(-r * 5.0) * 1.2) * uCustom[2].x;
    } else if (mode == 7) {
        // The counter window empties around the hero's feet as the opening closes.
        float rim = 1.0 - smoothstep(0.028, 0.09, abs(uv.y - 0.9));
        float progress = smoothstep(0.0, 0.04, k) * step(uv.x, k);
        a = rim * (0.18 + progress * 0.82);
        hot = progress * 0.55;
    } else if (mode == 8) {
        // The retained impact ring: thin, split accents instead of another
        // broad disk of light. k selects a fictional light/heavy/counter/spell
        // motif, using one shader and the same geometry as the old hit ring.
        float heavy = 1.0 - step(0.4, abs(k - 1.0));
        float counter = 1.0 - step(0.4, abs(k - 2.0));
        float spell = 1.0 - step(0.4, abs(k - 3.0));
        float width = clamp(fwidth(uv.y) * 1.45, 0.016, 0.05);
        float centre = 0.78 + age * 0.07;
        float rim = 1.0 - smoothstep(width, width * 2.4, abs(uv.y - centre));
        float cells = 7.0 + heavy * 4.0 + counter * 9.0 + spell * 2.0;
        float piece = smoothstep(0.15, 0.35, fract(uv.x * cells + seed * 0.22));
        float broken = mix(0.44, 1.0, piece);
        float second = 1.0 - smoothstep(width * 0.8, width * 2.0, abs(uv.y - (centre - 0.18)));
        float trail = (0.17 + heavy * 0.14 + counter * 0.22 + spell * 0.10) * second * (0.4 + piece * 0.6);
        float grain = fNoise(vec2(uv.x * cells + seed, uv.y * 4.0));
        a = (rim * broken * (0.78 + 0.22 * grain) + trail) * pow(1.0 - age, 1.65) * uCustom[2].x;
        hot = rim * 0.68;
    } else if (mode == 9) {
        // Two slender blue arcs and a spearhead mark Lin's facing even when
        // several figures overlap. Keep the gold counter window distinct.
        float side = abs(uv.x - 0.5);
        float w = clamp(fwidth(uv.y), 0.018, 0.075);
        float cut = smoothstep(0.045, 0.15, side) * (1.0 - smoothstep(0.3, 0.47, side));
        float spine = fLine(uv.y, 0.71, w + 0.047) * cut;
        float point = fLine(uv.y + side * 4.9, 0.97, w + 0.085) * (1.0 - smoothstep(0.038, 0.062, side));
        float rim = fLine(uv.y, 0.71, w + 0.15) * cut;
        float edge = max(spine, point);
        return vec4(mix(vec3(0.009, 0.031, 0.062), tint * power, edge), max(edge, rim * 0.62) * uCustom[2].x);
    } else {
        // A bolt: bright at the head, torn along its tail.
        float across = 1.0 - abs(uv.x * 2.0 - 1.0);
        float grain = fNoise(vec2(uv.x * 5.0 + seed, uv.y * 9.0 + age * 9.0));
        float whisker = fLine(across, 0.53 + uv.y * 0.41, 0.080) * grain;
        a = pow(uv.y, 1.5) * (pow(across, 9.0) * 1.5 + pow(across, 1.6) * 0.5 * grain + whisker) * uCustom[2].x;
        hot = pow(uv.y, 6.0) * pow(across, 6.0);
    }
    return vec4(mix(tint, vec3(1.0), clamp(hot, 0.0, 0.6)) * power, clamp(a, 0.0, 1.0));
}`;

const DOT_GLSL = `
vec4 customFragment(vec4 color, vec3 worldPosition, vec3 normal, vec2 uv) {
    float d = length(uv - 0.5) * 2.0;
    return vec4(color.rgb, color.a * smoothstep(1.0, 0.2, d));
}`;

/** A flat sector on the ground, opening toward +z: `u` runs across the arc, `v` outward. */
function sectorGeometry(inner, outer, arc, upright = false) {
  const N = 28,
    positions = [],
    uvs = [],
    indices = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N,
      a = -arc / 2 + arc * t;
    for (const [r, v] of [
      [inner, 0],
      [outer, 1]
    ]) {
      if (upright) positions.push(0, Math.cos(a) * r, Math.sin(a) * r);
      else positions.push(Math.sin(a) * r, 0, Math.cos(a) * r);
      uvs.push(t, v);
    }
    if (i < N) indices.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2);
  }
  return createGeometry3D({ positions, uvs, indices });
}
/** A strip on the ground from the origin toward +z: `u` across, `v` along. */
const stripGeometry = () => createGeometry3D({ positions: [-0.5, 0, 0, 0.5, 0, 0, 0.5, 0, 1, -0.5, 0, 1], uvs: [0, 0, 1, 0, 1, 1, 0, 1], indices: [0, 1, 2, 0, 2, 3] });
/** A square on the ground about the origin. */
const padGeometry = () => createGeometry3D({ positions: [-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], uvs: [0, 0, 1, 0, 1, 1, 0, 1], indices: [0, 1, 2, 0, 2, 3] });
/** Two upright cards crossed, standing on the origin. */
const columnGeometry = () =>
  createGeometry3D({
    positions: [-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0, 0, 0, -0.5, 0, 0, 0.5, 0, 1, 0.5, 0, 1, -0.5],
    uvs: [0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1],
    indices: [0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]
  });
/** Two cards crossed along +z, for a bolt in flight. */
const boltGeometry = () =>
  createGeometry3D({
    positions: [-0.5, 0, -1, 0.5, 0, -1, 0.5, 0, 0, -0.5, 0, 0, 0, -0.5, -1, 0, 0.5, -1, 0, 0.5, 0, 0, -0.5, 0],
    uvs: [0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1],
    indices: [0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]
  });

export const TINT = {
  spear: [0.28, 0.78, 1.0],
  gold: [1.0, 0.66, 0.22],
  warn: [1.0, 0.52, 0.115],
  warnHard: [1.0, 0.09, 0.045],
  fire: [1.0, 0.45, 0.1],
  white: [0.9, 0.95, 1.0],
  jade: [0.4, 1.0, 0.75]
};

/** The four visual motifs share the existing effect pool and program. These
 * lengths, colours and powers are presentation values, never damage values. */
export function impactCue(source, heavy = false) {
  const counter = source === 'riposte', mystic = source === 'star' || source === 'rain';
  return {
    mode: 8, k: counter ? 2 : mystic ? 3 : heavy ? 1 : 0,
    tint: counter ? TINT.gold : mystic ? TINT.spear : heavy ? [1, 0.87, 0.65] : TINT.white,
    life: counter ? 0.26 : 0.2,
    radius: counter ? 2.45 : heavy ? 1.8 : 1.1,
    power: counter ? 3.2 : mystic ? 2.5 : heavy ? 2.8 : 2.15
  };
}

/**
 * Everything short-lived that is drawn over the scene. `manyLights` says the renderer lights every point
 * light it is given (past the first eight, by screen tile): fire on the ground and burning men then cast
 * light of their own, and more blows can flash at once.
 */
export function createEffects(scene, camera, { particles: amount = 1, manyLights = false } = {}) {
  const shapes = {
    arcWide: sectorGeometry(0.9, 3.5, 2.5),
    arcNarrow: sectorGeometry(0.6, 3.6, 1.0),
    arcUp: sectorGeometry(0.5, 3.4, 2.4, true),
    ring: sectorGeometry(0.02, 1, Math.PI * 2),
    strip: stripGeometry(),
    pad: padGeometry(),
    scar: padGeometry(),
    column: columnGeometry(),
    bolt: boltGeometry()
  };
  const sectors = new Map();
  const sector = (arc) => {
    const key = Math.round(arc * 20);
    if (!sectors.has(key)) sectors.set(key, sectorGeometry(0.02, 1, arc));
    return sectors.get(key);
  };
  const live = [],
    spare = new Map(),
    groundSpare = new Map();
  let serial = 0;

  function takeEffect(geometry, grounded) {
    const pool = grounded ? groundSpare : spare;
    const spareItem = pool.get(geometry)?.pop();
    if (spareItem) return spareItem;
    const shader = createCustomShader3D({ key: 'snow-fx', glsl: FX_GLSL });
    const material = createUnlitMaterial3D({ color: 0xffffff, alphaMode: 'blend', blending: grounded ? 'normal' : 'additive', depthWrite: false, side: 'double', fog: false });
    material.shader = shader;
    const mesh = new Mesh3D(geometry, material);
    mesh.frustumCulled = false;
    mesh.castShadow = false;
    scene.addChild(mesh);
    return { mesh, shader, geometry, pool };
  }

  /**
   * Show one shape. `mode` picks the shader's drawing; `life` is seconds; `from`/`to` are sizes it grows
   * between; `k` and `fade` are read by the shader; `track` is called each frame to move it.
   */
  function spawn(shape, { mode, x = 0, y = 0.07, z = 0, yaw = 0, life = 0.4, from = [1, 1, 1], to = from, tint = TINT.spear, power = 2, k = 0, fade = 1, track, hold = false, hard = false, edgeType = 0 }) {
    const geometry = typeof shape === 'string' ? shapes[shape] : shape;
    const item = takeEffect(geometry, mode === 3 || mode === 9 || geometry === shapes.scar);
    Object.assign(item, { age: 0, life, from, to, track, hold, k, fade, done: false });
    item.mesh.visible = true;
    item.mesh.renderOrder = mode === 3 ? 14 : 10;
    item.mesh.setPosition(x, y, z);
    item.mesh.setRotation(0, yaw, 0);
    item.mesh.setScale(from[0], from[1], from[2]);
    item.shader.uniforms.set([0, (++serial * 0.618) % 10, k, mode, tint[0], tint[1], tint[2], power * 0.62, fade, Number(hard), edgeType, 0]);
    live.push(item);
    return item;
  }
  function release(item) {
    if (item.done) return;
    item.mesh.visible = false;
    item.done = true;
    if (!item.pool.has(item.geometry)) item.pool.set(item.geometry, []);
    item.pool.get(item.geometry).push(item);
  }

  /** The draws that first happen in the middle of a fight, for the renderer to make ready beforehand. */
  function programs() {
    // A formation is drawn by the shared effect shader; any mesh and material of that kind stands for all.
    const pad = takeEffect(shapes.pad, false);
    release(pad);
    // Footprints and spears carry a colour per instance. Give them their colour arrays now, so the
    // programs made ready are the ones they will be drawn with; nothing shows while their counts are zero.
    printMesh.setColorAt(0, 0, 0, 0, 0);
    spearMesh.setColorAt(0, 0, 0, 0, 0);
    return [
      { mesh: pad.mesh, material: pad.mesh.material },
      { mesh: printMesh, material: printMesh.material },
      { mesh: spearMesh, material: spearMesh.material }
    ];
  }

  // ---- sparks, embers, dust: one pool of bright dots ----------------------------------------
  const dotShader = createCustomShader3D({ key: 'snow-dot', glsl: DOT_GLSL });
  const makeDots = (capacity, additive) => {
    const material = createUnlitMaterial3D({ color: 0xffffff, alphaMode: 'blend', blending: additive ? 'additive' : 'normal', depthWrite: false, fog: false });
    material.shader = dotShader;
    const mesh = new InstancedMesh3D(createGeometry3D({ positions: [-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], uvs: [0, 0, 1, 0, 1, 1, 0, 1], indices: [0, 1, 2, 0, 2, 3] }), material, capacity, 4);
    mesh.frustumCulled = false;
    mesh.castShadow = false;
    mesh.renderOrder = 11;
    mesh.layers = 2; // left out of the mirror picture
    mesh.count = 0;
    scene.addChild(mesh);
    return mesh;
  };
  const SPARKS = Math.round(700 * amount),
    sparkMesh = makeDots(SPARKS, true),
    sparks = [];
  /** Throw bright dots: `spread` scatters their direction, `speed` their pace, `rise` their pull upward. */
  function burst(x, y, z, { count = 10, dir = [0, 1, 0], spread = 1, speed = 4, life = 0.4, size = 0.09, tint = TINT.white, power = 3, rise = -9, drag = 2.5 } = {}) {
    const n = Math.max(1, Math.round(count * amount));
    for (let i = 0; i < n; i++) {
      if (sparks.length >= SPARKS) sparks.shift();
      const rx = Math.random() * 2 - 1,
        ry = Math.random() * 2 - 1,
        rz = Math.random() * 2 - 1,
        s = speed * (0.4 + Math.random() * 0.8);
      sparks.push({ x, y, z, vx: (dir[0] + rx * spread) * s, vy: (dir[1] + ry * spread) * s, vz: (dir[2] + rz * spread) * s, age: 0, life: life * (0.6 + Math.random() * 0.7), size: size * (0.6 + Math.random() * 0.8), tint, power, rise, drag });
    }
  }

  // ---- snow: flakes in a box that goes where the camera looks ----------------------------------
  const FLAKES = Math.round(1100 * amount),
    snowMesh = makeDots(FLAKES, false),
    flakes = Array.from({ length: FLAKES }, (_, i) => ({ x: Math.random(), y: Math.random(), z: Math.random(), sway: Math.random() * 6.28, speed: 1.6 + (i % 5) * 0.45, size: 0.035 + (i % 4) * 0.014 }));
  const BOX = [44, 16, 34];
  // Every flake has the same colour for good: written once, only where the flakes are is sent each frame.
  for (let i = 0; i < FLAKES; i++) snowMesh.setColorAt(i, 0.92, 0.95, 1, 0.85);

  // ---- low mist, streaks of wind, and the glow round every lamp ------------------------------
  // Mist: wide soft sheets lying just over the ground, drifting with the wind, in three layers.
  const WISPS = Math.round(46 * Math.min(1.3, amount)),
    mistMesh = makeDots(WISPS, false),
    wisps = Array.from({ length: WISPS }, (_, i) => ({ x: Math.random(), z: Math.random(), y: 0.075 + (i % 3) * 0.055, size: 7 + Math.random() * 7, speed: 0.7 + (i % 3) * 0.45, thin: 0.5 + Math.random() * 0.5 })),
    FLAT = [-Math.SQRT1_2, 0, 0, Math.SQRT1_2];
  // Wind: long thin streaks of blown snow that cross the picture quickly.
  const GUSTS = 14,
    gustMesh = makeDots(GUSTS, true),
    gusts = Array.from({ length: GUSTS }, () => ({ x: Math.random(), z: Math.random(), y: 0.4 + Math.random() * 2.2, speed: 11 + Math.random() * 8, long: 2.4 + Math.random() * 2.6 }));
  // Halos: the snow in the air lights up round a flame.
  const haloMesh = makeDots(24, true);
  let halos = [];

  // ---- footprints in the snow ----------------------------------------------------------------
  const printMaterial = createUnlitMaterial3D({ color: 0xffffff, alphaMode: 'blend', depthWrite: false });
  // One instanced quad per step. Depress the heel more than the toe and
  // light the small ridge of displaced snow on the windward side.
  printMaterial.shader = createCustomShader3D({ key:'boot-hollow',glsl:`
    vec4 customFragment(vec4 color,vec3 p,vec3 n,vec2 uv){
      vec2 q=uv*2.-1.;
      float d=min(length((q-vec2(0.,.31))*vec2(1.23,1.69)),
                  length((q+vec2(0.,.48))*vec2(1.52,2.65)));
      float edge=1.-smoothstep(.06,.17,abs(d-.95));
      float lip=edge*smoothstep(-.2,.7,q.x);
      float cut=(1.-smoothstep(.46,1.,d))*(.75-.24*q.y);
      return vec4(mix(color.rgb,vec3(.84,.92,1.),lip),color.a*(cut+.82*lip));
    }` });
  const printMesh = new InstancedMesh3D(createGeometry3D({ positions: [-0.5, 0, -0.5, 0.5, 0, -0.5, 0.5, 0, 0.5, -0.5, 0, 0.5], uvs: [0, 0, 1, 0, 1, 1, 0, 1], indices: [0, 2, 1, 0, 3, 2] }), printMaterial, 96, 4);
  printMesh.name = 'snow-footprints';
  printMesh.frustumCulled = false;
  printMesh.castShadow = false;
  printMesh.count = 0;
  scene.addChild(printMesh);
  const prints = Array.from({ length: 96 }, () => ({ x: 0, z: 0, yaw: 0, age: 99 })),
    PRINT = [0.25, 1, 0.46];
  let printAt = 0;

  // ---- flashes of light ----------------------------------------------------------------------
  const flashes = Array.from({ length: manyLights ? 6 : 2 }, () => {
    const light = createPointLight3D({ color: 0xffffff, intensity: 0, range: 12 });
    scene.addChild(light);
    return { light, left: 0, life: 1, peak: 0 };
  });
  function flash(x, z, colour, peak, life = 0.25, range = 12) {
    const slot = flashes.reduce((a, b) => (a.left < b.left ? a : b));
    slot.light.setPosition(x, 1.6, z);
    slot.light.color.set(colour);
    slot.light.range = range;
    Object.assign(slot, { left: life, life, peak });
  }

  // ---- firelight: what burns on the ground or on a man lights the snow round it ------------------
  const embers = Array.from({ length: manyLights ? 12 : 0 }, () => {
    const light = createPointLight3D({ color: 0xff7a30, intensity: 0, range: 8 });
    scene.addChild(light);
    return { light, key: null, level: 0, want: 0 };
  });
  /**
   * What is burning this frame: `{ key, x, y, z, power, range }` each. A fire keeps its light while it is
   * listed and lets it die down when it is not; with more fires than lights the first listed are lit.
   */
  function setFires(list) {
    for (const ember of embers) ember.want = 0;
    for (const fire of list) {
      const ember = embers.find((e) => e.key === fire.key) ?? embers.find((e) => e.level <= 0.01 && e.want === 0);
      if (!ember) break;
      if (ember.key !== fire.key) (ember.key = fire.key), (ember.level = 0);
      ember.want = fire.power;
      ember.light.setPosition(fire.x, fire.y, fire.z);
      ember.light.range = fire.range;
    }
  }

  // ---- the spears of the rain ----------------------------------------------------------------
  const spearShape = createBuilder();
  spearShape.limb([0, 0.25, 0], [0, 2.4, 0], 0.03, 0.03, { tint: [0.6, 0.8, 1], sides: 5 });
  spearShape.limb([0, -0.3, 0], [0, 0.25, 0], 0.004, 0.09, { tint: [0.9, 0.97, 1], sides: 4, flat: 0.3 });
  const spearMaterial = createUnlitMaterial3D({
    color: 0xffffff, vertexColors: true, fog: false, alphaMode: 'blend', blending: 'additive', depthWrite: false
  });
  spearMaterial.shader = createCustomShader3D({
    key: 'snow-spear-dissolve',
    glsl: `
vec4 customFragment(vec4 color, vec3 worldPosition, vec3 normal, vec2 uv) {
    float remaining = color.a;
    if (remaining <= 0.001) discard;
    if (remaining > 0.998) return color;
    vec3 cell = floor(worldPosition * vec3(24.0, 34.0, 24.0));
    float crystal = fract(sin(dot(cell, vec3(12.9898, 78.233, 21.651))) * 43758.5453);
    float edge = remaining - crystal;
    if (edge < 0.0) discard;
    float rim = 1.0 - smoothstep(0.0, 0.18, edge);
    return vec4(color.rgb * 0.72 + vec3(0.42, 0.76, 1.05) * rim, smoothstep(0.0, 0.24, remaining));
}
`
  });
  spearMaterial.color.set([1.3, 1.6, 2.1]);
  const SPEARS = 48,
    spearMesh = new InstancedMesh3D(spearShape.geometry(), spearMaterial, SPEARS, 4);
  spearMesh.frustumCulled = false;
  spearMesh.castShadow = false;
  spearMesh.count = 0;
  scene.addChild(spearMesh);
  let falling = [];
  /** Let one spear fall to (x, z) so that it lands `delay` seconds from now. */
  function dropSpear(x, z, delay, lean, turn) {
    falling.push({ x, z, at: delay, t: 0, lean, turn });
  }

  const quat = [0, 0, 0, 1],
    place = [0, 0, 0];
  const axisAngle = (ax, ay, az, angle) => {
    const s = Math.sin(angle / 2);
    quat[0] = ax * s;
    quat[1] = ay * s;
    quat[2] = az * s;
    quat[3] = Math.cos(angle / 2);
    return quat;
  };

  function update(dt, clock, rainTime) {
    for (const item of live) {
      if (item.done) continue;
      item.age += dt;
      const t = Math.min(1, item.age / item.life),
        u = item.shader.uniforms;
      item.track?.(item, t, dt);
      if (item.done) continue;
      u[0] = item.hold ? item.age : t;
      u[2] = item.k;
      u[8] = item.fade;
      if (item.to !== item.from) {
        const e = 1 - (1 - t) * (1 - t);
        item.mesh.setScale(item.from[0] + (item.to[0] - item.from[0]) * e, item.from[1] + (item.to[1] - item.from[1]) * e, item.from[2] + (item.to[2] - item.from[2]) * e);
      }
      if (item.age >= item.life) release(item);
    }
    for (let i = live.length - 1; i >= 0; i--) if (live[i].done) live.splice(i, 1);

    // Dots turn to the camera.
    const face = camera.quaternion;
    let n = 0;
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i];
      p.age += dt;
      if (p.age >= p.life) {
        sparks.splice(i, 1);
        continue;
      }
      const slow = Math.exp(-p.drag * dt);
      p.vx *= slow;
      p.vz *= slow;
      p.vy = p.vy * slow + p.rise * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (p.y < 0.03) (p.y = 0.03), (p.vy = Math.abs(p.vy) * 0.35);
    }
    for (const p of sparks) {
      const k = 1 - p.age / p.life;
      place[0] = p.x;
      place[1] = p.y;
      place[2] = p.z;
      sparkMesh.setTransformAt(n, place, face, p.size * (0.4 + k * 0.6));
      sparkMesh.setColorAt(n, p.tint[0] * p.power * 0.7, p.tint[1] * p.power * 0.7, p.tint[2] * p.power * 0.7, k * k);
      n++;
    }
    sparkMesh.count = n;

    const cx = camera.position[0],
      cz = camera.position[2] - 11;
    for (let i = 0; i < FLAKES; i++) {
      const f = flakes[i],
        fall = (f.y * BOX[1] - clock * f.speed) % BOX[1];
      place[0] = cx + ((((f.x * BOX[0] + clock * 1.6 + Math.sin(clock * 0.9 + f.sway) * 0.4 - cx) % BOX[0]) + BOX[0]) % BOX[0]) - BOX[0] / 2;
      place[1] = fall < 0 ? fall + BOX[1] : fall;
      place[2] = cz + ((((f.z * BOX[2] + clock * 0.5 - cz) % BOX[2]) + BOX[2]) % BOX[2]) - BOX[2] / 2;
      snowMesh.setTransformAt(i, place, face, f.size);
    }
    snowMesh.count = FLAKES;

    for (let i = 0; i < WISPS; i++) {
      const w = wisps[i];
      place[0] = cx + ((((w.x * 56 + clock * w.speed - cx) % 56) + 56) % 56) - 28;
      place[1] = w.y;
      place[2] = cz + ((((w.z * 44 + clock * 0.2 - cz) % 44) + 44) % 44) - 22;
      // A sheet thins out as it nears the edge of the box, so that none pops in or out.
      const inside = Math.min(1, (28 - Math.abs(place[0] - cx)) / 8, (22 - Math.abs(place[2] - cz)) / 6);
      mistMesh.setTransformAt(i, place, FLAT, [w.size * 1.8, w.size, 1]);
      // Intersections with horizontal wisps must stay below the boot cuff.
      // Keep distant drifts, spare foreground silhouettes the heavy blue wash.
      const drift = Math.min(1, (Math.abs(place[0] - cx) + Math.abs(place[2] - cz)) / 16);
      mistMesh.setColorAt(i, 0.5, 0.6, 0.82, (0.022 + 0.065 * drift) * w.thin * Math.max(0, inside));
    }
    mistMesh.count = WISPS;
    for (let i = 0; i < GUSTS; i++) {
      const g = gusts[i];
      place[0] = cx + ((((g.x * 60 + clock * g.speed - cx) % 60) + 60) % 60) - 30;
      place[1] = g.y + Math.sin(clock * 1.3 + i) * 0.2;
      place[2] = cz + ((((g.z * 40 - cz) % 40) + 40) % 40) - 20;
      gustMesh.setTransformAt(i, place, face, [g.long, 0.035, 1]);
      gustMesh.setColorAt(i, 0.8, 0.88, 1, 0.16 * Math.min(1, (30 - Math.abs(place[0] - cx)) / 8));
    }
    gustMesh.count = GUSTS;
    let h = 0;
    for (const halo of halos) {
      if (h >= 24 || halo.strength <= 0.01) continue;
      place[0] = halo.x;
      place[1] = halo.y;
      place[2] = halo.z;
      haloMesh.setTransformAt(h, place, face, halo.size * (1 + Math.sin(clock * 7 + halo.x) * 0.05));
      haloMesh.setColorAt(h++, halo.colour[0], halo.colour[1], halo.colour[2], 0.2 * halo.strength);
    }
    haloMesh.count = h;

    for (const slot of flashes) {
      slot.left = Math.max(0, slot.left - dt);
      slot.light.intensity = slot.peak * Math.pow(slot.left / slot.life, 1.5);
    }
    embers.forEach((ember, i) => {
      ember.level += (ember.want - ember.level) * Math.min(1, dt * (ember.want > ember.level ? 9 : 4));
      if (ember.want === 0 && ember.level < 0.01) (ember.level = 0), (ember.key = null);
      ember.light.intensity = ember.level * (1 + Math.sin(clock * 13 + i * 2.1) * 0.16 + Math.sin(clock * 29 + i) * 0.1);
    });

    // Footprints fade as the snow drifts back into them.
    let f = 0;
    for (const step of prints) {
      step.age += dt;
      if (step.age > 16) continue;
      place[0] = step.x;
      place[1] = 0.03;
      place[2] = step.z;
      printMesh.setTransformAt(f, place, axisAngle(0, 1, 0, step.yaw), PRINT);
      printMesh.setColorAt(f++, 0.1, 0.13, 0.24, 0.8 * Math.min(1, (16 - step.age) / 6));
    }
    printMesh.count = f;

    // Spears keep their shape through contact, then break up into cold light.
    let s = 0;
    // The combat clock stops during hit-stop. A blade meets the ground
    // on its hit tick, including when several ticks share a rendered frame.
    if (rainTime === null) falling.length = 0;
    for (const spear of falling) {
      spear.t = rainTime ?? spear.t + dt;
      const before = spear.at - spear.t,
        dx = Math.sin(spear.turn) * spear.lean,
        dz = Math.cos(spear.turn) * spear.lean;
      const lift = before > 0 ? before * 46 : -0.15,
        remain = Math.min(1, Math.max(0, (before + 0.9) / 0.34));
      if (before > 0.28 || remain <= 0 || s >= SPEARS) continue;
      place[0] = spear.x + dx * lift;
      place[1] = lift;
      place[2] = spear.z + dz * lift;
      spearMesh.setTransformAt(s, place, axisAngle(dz, 0, -dx, Math.atan(Math.hypot(dx, dz))), 1);
      spearMesh.setColorAt(s++, 1, 1, 1, remain);
    }
    spearMesh.count = s;
    falling = falling.filter((spear) => spear.t < spear.at + 0.9);
  }

  /** A scar left on the ground by a heavy blow; it stays a while and fades. */
  function scar(x, z, size, life = 7) {
    spawn('scar', { mode: 6, x, y: 0.05, z, yaw: Math.random() * 6.28, life, from: [size * 1.3, 1, size * 1.3], tint: [0.012, 0.014, 0.022], power: 1.6, track: (item, t) => (item.fade = Math.min(1, t * 30, (1 - t) * 3)) });
  }
  function clear() {
    for (const item of live) release(item);
    live.length = sparks.length = falling.length = 0;
    for (const step of prints) step.age = 99;
    printAt = 0;
    sparkMesh.count = printMesh.count = spearMesh.count = 0;
    for (const slot of flashes) {
      slot.left = 0;
      slot.light.intensity = 0;
    }
    for (const ember of embers) {
      ember.key = null;
      ember.level = ember.want = ember.light.intensity = 0;
    }
  }

  return { spawn, release, programs, burst, flash, setFires, dropSpear, update, clear, sector, shapes, rgb, scar, setHalos: (list) => (halos = list), print: (x, z, yaw) => (prints[(printAt = (printAt + 1) % prints.length)] = { x, z, yaw, age: 0 }) };
}
