import { Object3D, createCustomShader3D } from '@egret/engine/world3d';
import { createBuilder, rgb } from './build.mjs';

// One additive draw for the objective's boundary, azimuth marks and advancing inner arc.
// It sits below danger telegraphs in both height and draw order.
const SIGNAL = `
float signalLine(float d, float width) {
    return 1.0 - smoothstep(0.0, width, abs(d));
}
vec4 customFragment(vec4 color, vec3 p, vec3 n, vec2 uv) {
    float t = uCustom[0].x;
    float progress = uCustom[0].y;
    float energy = uCustom[0].z;
    vec3 tint = uCustom[1].rgb;
    if (uCustom[0].w > 0.5) {
        float u = 1.0 - abs(uv.x * 2.0 - 1.0);
        float dust = sin(uv.x * 49.0 - uv.y * 5.0 + t) * 0.07;
        float ray = pow(u, 12.0) + u*u*(0.21 + dust);
        return vec4(tint * 1.4, energy * ray * (1.0 - uv.y) * (1.0 - uv.y));
    }
    vec2 q = (uv - 0.5) * 2.1;
    float r = length(q);
    float w = clamp(fwidth(r), 0.005, 0.035);
    float phase = fract(atan(q.x, -q.y + 0.00001) / 6.2831853 + 1.0);
    float corner = abs(fract(phase * 4.0 + 0.5) - 0.5);
    float jewel = signalLine(corner * 1.48 + abs(r - 0.929) - 0.064, w + 0.018);
    float rim = signalLine(r - 1.0, w + 0.014);
    float ticks = step(0.8, fract(phase * 48.0)) * signalLine(r - 0.956, w + 0.025);
    float arc = signalLine(r - 0.883, w + 0.026) * (1.0 - step(progress, phase));
    float wash = signalLine(r - 0.965, 0.115);
    float pulse = 0.76 + 0.24 * sin(t * 2.8 - phase * 12.56637);
    float a = 0.53 * rim + arc + jewel + 0.52 * ticks + wash * 0.19 * pulse;
    // Sword points inside the two formation seals. No broad fill over the combat lane.
    if (uCustom[1].a > 0.5) {
        float tooth = signalLine(corner + 0.40 * r - 0.235, w + 0.014);
        a += tooth * smoothstep(0.32, 0.47, r) * 0.54;
    }
    return vec4(tint * (1.28 + 0.86 * arc + 0.42 * jewel), clamp(a * energy, 0.0, 1.0));
}`;

const gold = rgb(0xe0a654), rope = rgb(0x853327), ink = rgb(0x241b27);
const dormant = [0.29, 0.46, 0.64], jade = [0.14, 1, 0.78], amber = [1, 0.57, 0.14], paper = [0.82, 0.71, 1];

function buildLetter({ mesh, standard }, group) {
  const b = createBuilder();
  b.box(0, 0, 0, 0.72, 0.55, 0.022, { tint: rgb(0xf5d696) });
  for (const side of [-1, 1]) {
    const y = side * 0.28;
    b.limb([-0.42, y, 0], [0.42, y, 0], 0.044, 0.044, { tint: gold });
    b.limb([-0.33, y, 0], [0.33, y, 0], 0.053, 0.053, { tint: rgb(0xffe3b0) });
    b.box(side * 0.32, 0, 0.016, 0.013, 0.49, 0.006, { tint: rope });
  }
  for (let i = 0; i < 5; i++) {
    for (let k = 0; k < 3 + i % 3; k++)
      b.box(0.236 - i * 0.085, 0.159 - k * 0.073, 0.018, k % 2 ? 0.02 : 0.033, 0.054, 0.01, { tint: ink });
  }
  b.box(-0.22, -0.126, 0.018, 0.117, 0.117, 0.015, { tint: rgb(0xb91f21), rz: 0.09 });
  const scroll = mesh('sealed-letter', b, standard({ emissive: [0.18, 0.10, 0.048] }), group, false);
  scroll.setRotation(-0.72, 0, 0);
  return scroll;
}

// A six-sided paper lantern with a bronze cage, hooked handle and pendant knot.
// The courier's hangs in the air. Ferry beacons have a foot on the boards.
function buildLantern(kit, group, trim, fixed) {
  const b = createBuilder(), pane = createBuilder();
  const fine = kit.detail !== 'low';
  const copper = rgb(0x98614a), red = rgb(0x9e2e1d), gleam = rgb(0xf6d08c);
  if (fixed) {
    b.limb([0, -1.14, 0], [0, -0.99, 0], 0.34, 0.28, { tint: ink });
    b.limb([0, -1.0, 0], [0, -0.29, 0], 0.14, 0.06, { tint: rope });
    for (const y of [-0.91, -0.45]) b.limb([0, y, 0], [0, y + 0.042, 0], 0.135, 0.13, { tint: gold });
  } else {
    b.limb([0, -0.28, 0], [0, -0.56, 0], 0.017, 0.015, { tint: gold });
    b.box(0, -0.52, 0, 0.11, 0.11, 0.07, { tint: gold, rz: Math.PI / 4 });
    b.limb([0, -0.55, 0], [0, -0.81, 0], 0.032, 0.057, { tint: rope });
    if (fine) for (let i = 0; i < 7; i++) {
      const a = i * 2.4;
      b.limb([0,-0.56,0], [0.077 * Math.cos(a), -0.85 + 0.024*Math.sin(a), 0.077*Math.sin(a)],
        0.019, 0.006, { tint: i%2 ? gold : red, tintB: red, caps: false, sides: 4 });
    }
  }
  const corner = (i, r, y) => [Math.cos(i * Math.PI / 3) * r, y, Math.sin(i * Math.PI / 3) * r];
  for (const side of [-1, 1]) {
    const y = side * 0.284;
    b.limb([0, y, 0], [0, y + side * 0.07, 0], 0.325, 0.183, { tint: ink, sides: 6 });
    b.limb([0, y, 0], [0, y - side * 0.022, 0], 0.32, 0.305, { tint: gold, sides: 6 });
    b.limb([side*0.155,0.31,0], [side*0.116,0.477,0], 0.017,0.016, { tint: gold, sides: 5, caps:false });
    b.limb([side*0.116,0.477,0], [0,0.53,0], 0.016,0.013, { tint: gold, sides: 5, caps:false });
  }
  for (let i = 0; i < 6; i++) {
    for (const side of [-1,1]) {
      const a = corner(i, 0.25, side*0.274), c = corner(i, 0.293, 0);
      const stitch = (j, u, t, lift = 0) => {
        const r = 0.284 - t*0.043 + lift, y = side*t*0.273;
        const left = corner(j,r,y), right = corner(j+1,r,y);
        return left.map((n,k) => n + (right[k]-n)*u);
      };
      // Warm heart and lacquered ends under the metal trellis. Model the ink
      // diamonds on the cage so they stay attached to the bobbing frame.
      const tones = [[1,0.71,0.25],[0.97,0.338,0.067],[0.78,0.081,0.008]];
      for (let k = 0; k < 2; k++) {
        const t = k*0.5;
        pane.sheet(stitch(i,0,t),stitch(i,1,t),stitch(i,1,t+0.5),stitch(i,0,t+0.5),
          { tint: tones[k], tintB: tones[k+1] });
      }
      b.limb(a, c, 0.021, 0.019, { tint: ink, tintB: copper, sides: 5, caps: false });
      for (const dir of [-1,1]) {
        const p = (u,t) => stitch(i,0.5+u*dir,t,0.008);
        b.sheet(p(0,0.485),p(0.335,0),p(0.25,0),p(0,0.354),{tint:red,tintB:ink});
        b.sheet(p(0,0.184),p(0.12,0),p(0.021,0),p(0,0.045),{tint:gold,tintB:copper});
        if (fine) b.sheet(p(0.44,0.51),p(0.44,0.655),p(0.19,0.92),p(0.076,0.92),{tint:copper});
      }
      // Six projecting eaves with a gilded lip and turned-up corners.
      const outer = corner(i,0.374,side*0.311), next = corner(i+1,0.374,side*0.311);
      const tip = corner(i+0.5,0.279,side*0.266), inner = corner(i,0.136,side*0.381);
      b.sheet(outer,tip,corner(i+0.5,0.131,side*0.375),inner,{tint:ink,tintB:copper});
      b.sheet(tip,next,corner(i+1,0.136,side*0.381),corner(i+0.5,0.131,side*0.375),{tint:ink,tintB:copper});
      b.limb(outer,tip,0.012,0.008,{tint:gold,sides:4,caps:false});
      b.limb(tip,next,0.008,0.012,{tint:gold,sides:4,caps:false});
      if (fine) b.limb(outer,inner,0.015,0.012,{tint:gleam,sides:4,caps:false});
    }
  }
  b.limb([0,0.339,0], [0,0.395,0], 0.149,0.073, { tint: gold, sides: 8 });
  b.limb([0,0.385,0], [0,0.445,0], 0.063,0.025, { tint: copper, tintB:gleam, sides: 7 });
  kit.mesh('bronze-lantern', b, trim, group, false);
  const shade = kit.unlit({ vertexColors: true });
  kit.mesh('lantern-paper', pane, shade, group, false);
  return shade;
}

const layout = {
  2: [['courier', 'escort']],
  3: [['west', 'beacon'], ['east', 'beacon'], ['ferry', 'escort']],
  4: [['shield', 'seal'], ['arrow', 'seal']]
};

export function createObjectives(kit, chapter) {
  const { mesh, root, fx, unlit, standard, lamp } = kit;
  const trim = chapter !== 4 ? standard({ metallic: 0.33, roughness: 0.37, side: 'double' }) : null;
  const markers = new Map();
  function signal(parent, beam, seal) {
    const material = unlit({ blending: 'additive', fog: false });
    material.shader = createCustomShader3D({ key: 'journey-signal', glsl: SIGNAL,
      uniforms: [0, 0, 0, Number(beam), 0, 0, 0, Number(seal)] });
    const node = mesh(beam ? 'signal-beam' : 'signal-ring', beam ? fx.shapes.column : fx.shapes.pad, material, parent, false);
    node.renderOrder = 3;
    return node;
  }
  for (const [id, kind] of [...layout[chapter], ['letter', 'letter']]) {
    const letter = kind === 'letter', seal = kind === 'seal', courier = id === 'courier';
    const node = root.addChild(new Object3D());
    node.name = 'marker-' + id;
    node.visible = false;
    const ring = signal(node, false, seal), beam = signal(node, true, seal);
    ring.setPosition(0, 0.073, 0);
    beam.setScale(letter ? 0.84 : 1.25, letter ? 2.6 : 3.4, letter ? 0.84 : 1.25);
    const stand = node.addChild(new Object3D());
    const glass = courier || kind === 'beacon' ? buildLantern(kit, stand, trim, !courier) : null;
    if (letter) buildLetter(kit, stand);
    const source = glass ? lamp(0, 1.14, 0, 0, courier ? 7.6 : 9.8) : null;
    const signals = [ring.material.shader.uniforms, beam.material.shader.uniforms];
    markers.set(id, (target, state, time) => {
      const { x, z, r, progress, complete, active } = target;
      node.visible = !letter || !complete;
      node.setPosition(x, 0, z);
      ring.setScale(r * 1.05, 1, r * 1.05);
      const tone = complete ? amber : !active ? dormant : letter ? paper : courier ? amber : jade;
      const alert = courier && state.objective === 'signal';
      const pulse = 0.5 + 0.5 * Math.sin(time * (alert ? 8 : 3));
      const energy = complete ? 0.29 : active ? 0.82 + 0.18 * pulse : 0.33;
      for (const u of signals) {
        u[0] = time;
        u[1] = alert ? 1 - state.exposure : progress;
        u[2] = energy;
        u.set(tone, 4);
        if (alert) u[5] = 0.22 + pulse * 0.42;
      }
      beam.visible = active && !complete;
      ring.visible = !seal || !complete;
      if (letter || courier) {
        stand.setPosition(0, (letter ? 0.78 : 1.19) + 0.10 * pulse, 0);
        stand.setRotation(0, time * (letter ? 0.8 : 0.4), 0.09 * Math.sin(time * 2));
      } else stand.setPosition(0, 1.14, 0);
      if (glass) {
        const flame = courier || complete ? 1 : progress;
        const glow = 0.32 + flame * (1.83 + pulse * 0.36);
        glass.color.fill(glow);
        source.intensity = flame * (alert ? 7 + pulse * 6 : courier ? 7.4 : 10.7);
        source.halo.x = source.x = x;
        source.halo.z = source.z = z;
        source.halo.y = source.y = stand.position[1];
        source.light.setPosition(x, source.y, z);
      }
    });
  }
  return (state, time) => {
    for (const target of state.markers) markers.get(target.id)?.(target, state, time);
  };
}
