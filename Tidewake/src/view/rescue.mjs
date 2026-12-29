import {
  Attribute3D, Mesh3D, Object3D, createStandardMaterial3D, createUnlitMaterial3D,
} from '@egret/engine/world3d';
import { loft, mould } from './ship.mjs';

const { cos, sin, hypot, PI, min } = Math;
const oak = 0x664736, pine = 0xac7849, pitch = 0x382b26, jade = 0x176563;
const brass = 0xe7b45e, ivory = 0xffefc5, red = 0xe45628;
const xAxis = [1, 0, 0], zAxis = [0, 0, 1];
const heading = 0.79, dx = sin(heading), dz = cos(heading);

// The foremast snapped above the partners. The yard and top section have
// fallen outboard, caught on a shroud. The after sail still holds some air.
function rigging(b, plan) {
  const split = [0.04, 1.86, -1.92], broken = [2.35, 0.55, -2.71];
  b.beam([0, 0.72, -1.92], split, 0.129, oak, 0.104, 7);
  for (let i = -1; i <= 1; i++)
    b.beam(split, [0.14 * i, 2.19 - 0.088 * i, -1.92 + i * 0.065], 0.06, pine, 0.004, 4);
  b.beam(split, broken, 0.1, oak, 0.051, 6);
  b.beam([1.64, 1.01, -3.67], [2.07, 0.56, -1.33], 0.05, pine);
  b.path([broken, [1.43, 0.64, -3.67], plan.rim(0, 0, 0.19)], 0.019, pitch, 3);
  b.line(plan.rim(0.31, 1), [2.07, 0.56, -1.33], 0.019, pitch);

  const head = [-0.26, 4.09, 0.47];
  b.beam([0, 0.7, 0.47], head, 0.117, oak, 0.061, 7);
  for (const s of [-1, 1]) b.line(head, plan.rim(0.68, s), 0.019, pitch);
  b.path([head, [0, 2.47, -0.68], split], 0.018, pitch, 3);
  const tears = [0, 0.04, 0.06, 0.21, 0, 0.13, 0.04, 0.05, 0.1, 0.22, 0.03, 0.08, 0];
  const sail = (u, v) => {
    const f = u * 2 - 1, arc = 1 - f * f;
    const x = -0.21 + (1.43 + 0.29 * v) * f + 0.12 * v;
    const y = 3.81 - 0.38 * f - 0.15 * arc - v * (1.84 + 0.18 * arc);
    const z = 0.41 + 0.32 * f - arc * (0.092 + 0.55 * sin(PI * v));
    return [x, y, z];
  };
  for (let row = 0; row < 4; row++) {
    b.sheet(12, 3, (u, v, i) => {
      const drop = (row + v) * 0.25 - (row === 3 ? tears[i] * v : 0);
      const q = sail(u, drop);
      q[2] -= 0.057 * sin(PI * v);
      q[3] = 0.89 + 0.13 * sin(PI * v) + 0.047 * sin(7.51 * i);
      return q;
    }, row === 1 ? 0x9c4531 : row === 3 ? 0xd08851 : 0xeac288);
    b.path(Array.from({ length: 9 }, (_, i) => sail(i / 8, row / 4)), row ? 0.025 : 0.059, oak);
  }
  b.line(head, sail(0, 0), 0.018, pitch);
  b.line(head, sail(1, 0), 0.018, pitch);
  b.line(sail(0, 1), plan.rim(0.72, -1), 0.016, pitch);
  b.path([sail(1, 1), [1.83, 1.16, 0.91], plan.rim(0.75, 1)], 0.016, pitch, 3);
}

function merchant(plan) {
  const b = loft();
  const rows = [-0.94, 0.15, 0.43, 0.68, 0.76, 0.94, 1];
  const colors = [pitch, oak, 0x86523a, brass, jade, 0xb9804d];
  for (const side of [-1, 1]) {
    for (let i = 0; i < colors.length; i++) {
      b.sheet(18, 1, (u, v) => plan.skin(u, rows[i + v], side), colors[i], side > 0);
    }
    for (let i = 0; i < 12; i++) {
      if (side > 0 && (i === 2 || i === 3)) continue;
      const p = (j, y) => plan.rim(j / 12, side, y);
      b.line(p(i, 0), p(i, 0.25), 0.036, oak);
      b.line(p(i, 0.23), p(i + 1, 0.23), 0.041, brass);
    }
  }
  b.sheet(18, 1, (u, v) => plan.rim(u, 2 * v - 1), pine);
  for (let i = 0; i < colors.length; i++)
    b.sheet(1, 1, (u, v) => plan.skin(1, rows[i + v], 2 * u - 1), colors[i]);
  for (let i = 2; i <= 15; i++) {
    const u = i / 18;
    b.line(plan.rim(u, -1, 0.012), plan.rim(u, 1, 0.012), 0.011, oak);
  }
  // Lash down the remaining cargo. The stern awning has collapsed to port.
  b.block([0, 1.19, 2.77], 1.15, 0.53, 1.05, jade);
  b.panel([-0.76, 1.34, 2.06], [0.77, 1.67, 2.06], [0.77, 1.67, 3.42], [-0.76, 1.34, 3.42], ivory);
  for (const s of [-1, 1]) {
    b.block([s * 0.32, 1.22, 3.31], 0.32, 0.22, 0.033, 0xd18e46);
    b.block([s * 0.44, 1.07, -0.64], 0.55, 0.42, 0.63, oak);
    for (const e of [-1, 1]) b.block([s * 0.44 + 0.15 * e, 1.07, -0.64], 0.051, 0.44, 0.65, brass);
  }
  rigging(b, plan);
  return b;
}

function survivors(plan) {
  const b = loft();
  for (const side of [-1, 1]) {
    const x = side * 0.56, z = 1.37 - side * 0.15, y = plan.deck(0.5 + z / plan.L);
    const p = (a, h, r = 0) => [x + a, y + h, z + r];
    for (const s of [-1, 1]) {
      b.beam(p(0.109 * s, 0), p(0.05 * s, 0.31), 0.056, pitch);
      const elbow = p(s * 0.21, 0.57, 0.12);
      b.beam(p(0.12 * s, 0.48), elbow, 0.049, ivory);
      b.beam(elbow, p(0.28 * s, s === side ? 0.88 : 0.41, 0.14), 0.039, 0xbf845e);
    }
    b.beam(p(0, 0.23), p(0, 0.55), 0.124, side < 0 ? red : ivory, 0.143, 6, true);
    b.oval(p(0, 0.66), 0.103, 0.13, 0.11, 0xdba477, 6, 4);
    b.beam(p(0, 0.71), p(0, 0.817), 0.126, side > 0 ? red : pitch, 0.082, 6, true);
  }
  return b;
}

// Lanterns follow the rail. Vertex alpha gives them a soft falloff even in
// the water reflection, with neither a new shader nor moving point lights.
function lanterns(hull, plan) {
  const b = loft(), edges = [];
  for (const side of [-1, 1]) {
    for (const f of [0.19, 0.629, 0.94]) {
      const [x, y, z] = plan.rim(f, side, 0.47, 0.071);
      hull.beam([x, y - 0.54, z], [x, y + 0.18, z], 0.032, pitch, 0.024, 4);
      for (const s of [-1, 1]) hull.block([x, y + 0.136 * s, z], 0.21, 0.043, 0.21, oak);
      hull.oval([x, y, z], 0.095, 0.144, 0.095, 0x9b5333, 6, 3);
      b.oval([x, y, z], 0.119, 0.151, 0.119, 0xffd783, 6, 3);
      for (let k = 0; k < 2; k++) {
        const center = b.point([x, y, z], 0xffb343, 1.45);
        for (let i = 0; i <= 10; i++) {
          const u = cos(i * PI / 5) * 0.4, w = sin(i * PI / 5) * 0.4;
          const q = b.point([x + (k ? u : 0), y + (k ? 0 : u), z + w], 0xff681d);
          edges.push(q);
          if (i) b.triangle(center, q - 1, q);
        }
      }
    }
  }
  const geo = b.build(), colors = new Float32Array(geo.vertexCount * 4);
  for (let i = 0; i < geo.vertexCount; i++) {
    colors[i * 4] = b.colors[i * 3];
    colors[i * 4 + 1] = b.colors[i * 3 + 1];
    colors[i * 4 + 2] = b.colors[i * 3 + 2];
    colors[i * 4 + 3] = 1;
  }
  for (const i of edges) colors[i * 4 + 3] = 0;
  return geo.setAttribute('color', new Attribute3D(colors, 4));
}

// A small orange and ivory life ring, distinct from the coin on a wreck.
function lifebuoy() {
  const b = loft();
  for (let i = 0; i < 8; i++) {
    b.sheet(4, 6, (u, v) => {
      const a = (i + u) * PI / 4, q = 2 * PI * v;
      const r = 0.56 + 0.166 * cos(q);
      return [r * sin(a), r * cos(a), 0.166 * sin(q), 0.83 + 0.25 * sin(q)];
    }, i % 2 ? 0xff6424 : ivory);
    const a = (i + 0.5) * PI / 4, q = a + PI / 4;
    b.line([0.77 * sin(a), 0.77 * cos(a), 0], [0.77 * sin(q), 0.77 * cos(q), 0], 0.028, brass);
  }
  b.panel([-0.39, -0.88, 0], [0, -1.31, 0], [0.39, -0.88, 0], [0, -0.99, 0], 0xffb243);
  return b.build();
}

function build(root) {
  const group = root.addChild(new Object3D()), hull = group.addChild(new Object3D());
  group.name = 'Strait • stranded merchant';
  const plan = mould('sloop', false), body = merchant(plan), lights = lanterns(body, plan);
  const paint = createStandardMaterial3D({ side: 'double', vertexColors: true, roughness: 0.81 });
  function attach(parent, name, geo, material) {
    const mesh = parent.addChild(new Mesh3D(geo, material));
    mesh.name = name;
    mesh.pickable = false;
    mesh.castShadow = mesh.receiveShadow = material === paint;
    return mesh;
  }
  attach(hull, 'Merchant • broken spar and battened sail', body.build(), paint);
  const people = attach(hull, 'Merchant • waiting crew', survivors(plan).build(), paint);
  const lamps = attach(hull, 'Merchant • distress lanterns', lights, createUnlitMaterial3D({
    side: 'double', vertexColors: true, alphaMode: 'blend', depthWrite: false, fog: false,
  }));
  const cue = attach(group, 'Merchant • life ring', lifebuoy(),
    createUnlitMaterial3D({ side: 'double', vertexColors: true, fog: false }));
  return { group, hull, people, lamps, cue };
}

export function createRescue(root, sea) {
  let model;
  return (v, t, camera = null) => {
    const rescue = v?.strait?.rescue;
    if (!rescue) {
      if (model) model.group.visible = false;
      return;
    }
    model ??= build(root);
    const { group, hull, people, lamps, cue } = model;
    const { x, z, saved } = rescue;
    const bow = sea.heightAt(x - 2.5 * dx, z - 2.5 * dz);
    const stern = sea.heightAt(x + 2.5 * dx, z + 2.5 * dz);
    const list = 0.39 * (sea.heightAt(x + dz, z - dx) - sea.heightAt(x - dz, z + dx));
    const y = (bow + stern) / 2 - 0.19;
    group.visible = true;
    group.setPosition(x, 0, z);
    hull.setPosition(0, y, 0).setRotation(0, heading, 0)
      .rotateOnAxis(xAxis, (bow - stern) / 5 - 0.037)
      .rotateOnAxis(zAxis, list - 0.118 + 0.023 * sin(1.34 * t));
    people.visible = cue.visible = lamps.visible = !saved;
    if (saved) return;
    const actor = v.ships?.[v.active];
    const range = actor ? hypot(actor.x - x, actor.z - z) : 0;
    const size = min(1.94, 0.91 + 0.018 * range);
    lamps.material.opacity = 0.82 + 0.16 * sin(t * 3.3);
    const height = y + 4.41 + 1.25 * size + 0.13 * sin(t * 2.67);
    cue.setScale(size);
    // Lift the ring along the camera's up vector at steep tactical angles
    // so it stays clear of the crew and the sail even in the north-up view.
    const q = camera?.quaternion, m = camera?.matrixWorld;
    if (q && m) {
      const lift = Math.max(0, 0.86 - m[5]) * 4.8;
      cue.setPosition(lift * m[4], height + lift * m[5], lift * m[6]).setQuaternion(q[0], q[1], q[2], q[3]);
    } else cue.setPosition(0, height, 0).setRotation(0, -(actor?.yaw ?? 0), 0).rotateOnAxis(xAxis, -0.52);
  };
}
