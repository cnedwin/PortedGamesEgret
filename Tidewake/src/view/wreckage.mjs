// All positions are in world metres. Only the voyage advances these poses,
// including the last spray after a sinking and the rise of the strongbox.
import { Mesh3D, createStandardMaterial3D, createUnlitMaterial3D } from '@egret/engine/world3d';
import { SINK_SECONDS, sinking, floating } from '../sim/wrecks.mjs';
import { loft } from './ship.mjs';

const { min, max, sin, cos, hypot, PI } = Math;
const tau = PI * 2, oak = 0x884120, pine = 0xc0783c, pitch = 0x332025,
  brass = 0xffbd44, sun = 0xfff4bd, foam = 0xeaffff;

function strongbox(b) {
  // A broken section of the planked deck supports a brass-bound coffer.
  for (let i = -2; i <= 2; i++) {
    b.block([0.16 * sin(i * 5), 0, i * 0.265], 2.24 + 0.35 * cos(i * 1.9), 0.21, 0.25, i % 2 ? pine : oak);
  }
  b.block([0, 0.414, 0], 1.68, 0.63, 0.98, oak);
  for (const h of [0.18, 0.69]) b.block([0, h, 0], 1.75, 0.104, 1.04, pitch);
  // Alternating staves wrap the vaulted lid. Leave the end grain inset.
  function vault(x, width, r, color) {
    b.sheet(10, 1, (u, v, i) => [
      x + width * (v - 0.5), 0.73 + 0.73 * r * sin(u * PI), r * cos(u * PI),
      color === pine && i % 2 ? 0.71 : 1,
    ], color, true);
  }
  vault(0, 1.68, 0.5, pine);
  for (const side of [-1, 1]) {
    b.sheet(10, 1, (u, v) => [0.839 * side, 0.73 + v * 0.365 * sin(PI * u), 0.5 * cos(PI * u)], oak, side < 0);
    const x = side * 0.57;
    vault(x, 0.164, 0.516, pitch);
    vault(x, 0.101, 0.528, brass);
    b.block([x, 0.45, 0], 0.107, 0.62, 1.06, brass);
    b.block([0, 0.64, side * 0.535], 0.31, 0.37, 0.056, brass);
    b.oval([0, 0.64, side * 0.568], 0.047, 0.073, 0.021, pitch, 6, 3);
  }
}

function flotsam(b) {
  // A stave cask on its side and a splintered spar drift clear.
  for (const side of [-1, 1]) {
    b.beam([0, 0, 0], [0, 0, side * 0.53], 0.422, pine, 0.35, 10, true);
    for (const d of [0.12, 0.43])
      b.beam([0, 0, d * side], [0, 0, (d + 0.071) * side], 0.437 - 0.136 * d, pitch, 0.427 - 0.136 * d, 10);
  }
  b.beam([-1.32, 0, 0.87], [0.55, 0.075, 1.24], 0.125, oak, 0.086, 4, true);
  b.beam([-1.32, 0, 0.87], [-1.69, 0.16, 0.83], 0.126, pine, 0.006, 4);
}

function coin(b) {
  // A square-holed trade coin. The dark binding and pale rim read against
  // both reflected sunlight and the blue-green shadow of a swell.
  const radii = [0.21, 0.271, 0.52, 0.58, 0.636, 0.726];
  const tints = [pitch, sun, brass, sun, brass, pitch];
  b.sheet(32, 5, (u, v, i, j) => {
    const x = cos(tau * u), y = sin(tau * u);
    const r = j < 2 ? radii[j] / max(Math.abs(x), Math.abs(y)) : radii[j];
    return [r * x, r * y, 0, 1 + 0.3 * y - 0.13 * x, tints[j]];
  });
  for (const s of [-1, 1]) {
    b.panel([0, -1.13, 0], [s * 0.39, -0.73, 0], [s * 0.35, -0.91, 0], [0, -1.35, 0], sun);
    const x = s * 0.87, y = s * 0.421;
    for (const k of [-1, 1]) b.panel([x, y + 0.29, 0], [x + k * 0.055, y + 0.06, 0],
      [x + k * 0.178, y, 0], [x, y - 0.18, 0], sun);
  }
}

function whitecaps(b) {
  for (let j = 0; j < 13; j++) {
    b.sheet(7, 1, (u, v) => {
      const a = tau * (j + 0.84 * u) / 13;
      const r = 0.93 + 0.071 * cos(5 * a) + (0.059 + 0.034 * sin(11 * a)) * v * sin(PI * u);
      return [r * sin(a), 0, r * cos(a)];
    }, j % 3 ? foam : 0x7fe5e1);
  }
}

// Curved fans with a broken lip and droplets beyond the crest.
function breakers(b) {
  for (let j = 0; j < 27; j++) {
    const a = tau * j / 27 + 0.087 * cos(4.5 * j);
    const h = 0.65 + 0.37 * sin(7 * j) + 0.22 * cos(2.3 * j);
    b.sheet(5, 2, (u, v) => {
      const theta = a + (u - 0.5) * (0.36 - 0.16 * v) + v * sin(9 * j) * 0.08;
      const r = 0.71 + 0.31 * v * v + 0.22 * sin(j) + 0.084 * cos(8 * u + a);
      const crest = 0.56 + 0.24 * sin(PI * u) + 0.29 * sin(15 * u + j);
      return [r * sin(theta), h * v * crest, r * cos(theta), 1, v < 0.8 ? 0x68babc : foam];
    });
    for (let k = 0; k < 3; k++) {
      const r = 1.2 + 0.27 * cos(j + k * 1.5);
      const theta = a + 0.058 * k;
      b.oval([r * sin(theta), (1.35 - 0.18 * k) * h, r * cos(theta)], 0.032, 0.062, 0.032, foam, 3, 2);
    }
  }
}

// One lazily built template per shape. Clones borrow its geometry and
// material. Unused slots stay hidden until the next simultaneous wreck.
function pool(root, name, build, opacity, lit = false) {
  const nodes = [];
  let used = 0;
  function take() {
    if (!nodes.length) {
      const b = loft();
      build(b);
      const common = { side: 'double', vertexColors: true };
      const material = lit ? createStandardMaterial3D(common) : createUnlitMaterial3D({
        ...common, fog: false, opacity, alphaMode: opacity < 1 ? 'blend' : 'opaque', depthWrite: opacity === 1,
      });
      nodes.push(root.addChild(new Mesh3D(b.build(), material)));
    }
    const m = nodes[used] ??= root.addChild(nodes[0].clone());
    used++;
    m.name = name;
    m.castShadow = m.pickable = false;
    m.visible = true;
    return m;
  }
  function finish() {
    for (let i = used; i < nodes.length; i++) nodes[i].visible = false;
    used = 0;
  }
  return { take, finish };
}

export function createWreckage(root, water) {
  const cargo = pool(root, 'Salvage • strongbox', strongbox, 1, true),
    cask = pool(root, 'Salvage • drifting staves', flotsam, 1, true),
    signal = pool(root, 'Salvage • trade coin', coin, 1),
    wash = pool(root, 'Wreck • foam', whitecaps, 0.83),
    spray = pool(root, 'Wreck • spray', breakers, 0.55);
  const pools = [cargo, cask, signal, wash, spray];

  function plunge(ship, age, reduced) {
    const { x, z, yaw, beam, length } = ship;
    const u = age / SINK_SECONDS, h = water.heightAt(x, z);
    const undertow = max(0, (u - 0.78) / 0.22);
    wash.take().setPosition(x, h + 0.132 - 0.62 * undertow * undertow, z).setRotation(0, -yaw, 0)
      .setScale(beam * (0.56 + u), 1, length * (0.45 + u * 0.41));
    // Water first sweeps the struck end, then breaks over the rolling
    // broadside. A smaller final upwelling follows the vanishing rig.
    for (let i = 0; i < 3; i++) {
      const f = (u - 0.304 * i) / 0.39;
      if (f <= 0 || f >= 1) continue;
      const end = ship.impacts?.at(-1)?.axial > 0 ? 1 : -1;
      const at = i === 0 ? end * length * 0.25 : 0;
      const px = x - sin(yaw) * at, pz = z + cos(yaw) * at;
      const r = beam * (0.34 + 0.61 * f);
      const height = (reduced ? 0.22 : 0.66) * beam * 4 * f * (1 - f);
      spray.take().setPosition(px, water.heightAt(px, pz) - 0.13, pz).setRotation(0, -yaw + i * 0.14, 0)
        .setScale(r, height * (i === 1 ? 1 : 0.68), i === 1 ? r * 1.59 : r);
    }
  }

  function afloat(w, t, camera, reduced) {
    const { x, z, yaw } = w;
    const distance = hypot(camera.position[0] - x, camera.position[1], camera.position[2] - z);
    if (distance > 180) return;
    const a = reduced ? 0 : (t - w.readyAt) * 1.83 + w.id * 2.4;
    const y = water.heightAt(x, z);
    const size = max(1, distance * 0.031);
    signal.take().setPosition(x, y + 1.48 + size * 1.57 + 0.12 * sin(a), z).setScale(size).lookAt(...camera.position);
    if (distance > 88) return;
    const rise = max(0, 1 - (t - w.readyAt) / 0.58);
    cargo.take().setPosition(x, y + 0.071 - 0.68 * rise * rise, z)
      .setRotation(0.089 * sin(a), -yaw + 0.45 + 0.122 * cos(a * 0.63), 0.091 * cos(a));
    const drift = 1.83 + 0.12 * sin(a);
    const dx = x + cos(yaw) * drift, dz = z + sin(yaw) * drift;
    cask.take().setPosition(dx, water.heightAt(dx, dz) + 0.119, dz)
      .setRotation(0.131 * cos(a), -yaw + 0.22 * sin(a * 0.61), 0.103 * sin(a));
    wash.take().setPosition(x, y + 0.128, z).setRotation(0, -yaw + a * 0.19, 0).setScale(2.55 + 0.21 * sin(a));
  }

  return (v, camera, reduced) => {
    if (v) {
      for (const s of v.ships) if (sinking(v, s)) plunge(s, v.t - s.sunkAt, reduced);
      if (v.wrecks) for (const w of v.wrecks) {
        if (floating(v, w)) afloat(w, v.t, camera, reduced);
      }
    }
    for (const p of pools) p.finish();
  };
}
