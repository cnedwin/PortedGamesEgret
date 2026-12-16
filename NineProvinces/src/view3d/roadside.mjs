// A small world-space patch, retained across camera changes. Its seeded clumps
// are keyed to the same half-metre grid on each visit. Single opaque batch,
// no alpha cards or per-blade animation, no work in the normal campaign view.
import { createGeometry3D, Mesh3D, createLambertMaterial3D, linearColor3D } from '@egret/engine/world3d';

const pigments = [
  0x3d3523, 0x837345, 0xb69d62, 0x575e34, 0x7d804b, 0xb7ad72, 0x423a32, 0x66584b, 0x9d8768, 0x504940, 0x898074, 0xb4a89a
].map((c) => linearColor3D(c));
export function roadsideGeometry(x, z, ground, edge, low, pavement) {
  const positions = [],
    normals = [],
    colors = [];
  function vertex(x, h, z, c, v, nx, ny, nz) {
    positions.push(x, h, z);
    normals.push(nx, ny, nz);
    const p = pigments[c];
    colors.push(p[0] * v, p[1] * v, p[2] * v);
  }
  const span = low ? 12 : 16;
  for (let iz = -span; iz <= span; iz++)
    for (let ix = -span; ix <= span; ix++) {
      const u = (x * 2 + ix) | 0,
        v = (z * 2 + iz) | 0;
      let k = (Math.imul(u, 73856093) ^ Math.imul(v, 19349663)) >>> 0;
      const rng = () => {
        k = (Math.imul(k, 1664525) + 1013904223) >>> 0;
        return k / 4294967296;
      };
      const a = (ix + rng()) * 0.5,
        b = (iz + rng()) * 0.5;
      const mask = Math.sin((u + v) * 0.36) + Math.cos((u - v) * 0.27) + rng() * 2.1;
      if (a * a + b * b > span * span * 0.25 || mask < 0.3) continue;
      if (pavement && Math.abs(a - pavement.x) < 5.12 && b - pavement.z > -0.32 && b - pavement.z < 3.15) continue;
      const h = ground(x + a, z + b),
        e = edge(x + a, z + b);
      if (h < 0.05 || e < -0.07) continue;
      const tint = 0.39 + rng() * 0.37;
      if (rng() < 0.34) {
        // Asymmetric chipped stones. A tilted, broken top catches the
        // light without turning every pebble into a bright pyramid.
        const size = 0.025 + rng() ** 3 * 0.072,
          H = size * (0.24 + rng() * 0.31),
          c = rng() < 0.74 ? 6 : 9;
        const angle = 6.28 * rng();
        for (let j = 0; j < 5; j++) {
          const t = angle + j * 1.257,
            dx = Math.cos(t),
            dz = Math.sin(t);
          const X = Math.cos(t + 1.257),
            Z = Math.sin(t + 1.257);
          const point = (u, v, top) => {
            const r = size * (top ? 0.53 + 0.19 * u : 0.99);
            vertex(
              a + u * r,
              h + (top ? H * (0.71 + 0.29 * v) : -0.012),
              b + v * r * 0.72,
              c + (top ? 1 : 0),
              tint * (top ? 0.85 : 0.5),
              u * 0.66,
              top ? 0.81 : 0.31,
              v * 0.66
            );
          };
          point(dx, dz, 0);
          point(dx, dz, 1);
          point(X, Z, 0);
          point(X, Z, 0);
          point(dx, dz, 1);
          point(X, Z, 1);
          point(dx, dz, 1);
          vertex(a, h + H * 0.91, b, c + 1, tint, 0.15, 0.96, 0.17);
          point(X, Z, 1);
        }
      }
      // Thin stubble on the shoulder, taller ochre stalks in uncultivated pockets.
      const reach = Math.min(1, Math.max(0, e) * 4);
      const y = h - 0.018;
      const spikes = low ? 5 : 8;
      const length = (0.068 + 0.188 * rng() ** 2) * (0.7 + 0.4 * reach);
      const c = rng() < 0.61 ? 0 : 3;
      const bend = 0.22 + 0.24 * Math.sin(u * 0.51 + v * 0.35);
      for (let j = 0; j < spikes; j++) {
        const angle = rng() * Math.PI * 2,
          dx = Math.cos(angle),
          dz = Math.sin(angle);
        const off = 0.016 + rng() * 0.063,
          thick = 0.004 + rng() * 0.008;
        const r = a + dx * off,
          s = b + dz * off,
          H = length * (0.48 + 0.72 * rng());
        const tipX = r + (dx * 0.68 + bend) * H,
          tipZ = s + dz * 0.65 * H;
        const midX = r + dx * 0.2 * H,
          midZ = s + dz * 0.19 * H;
        const blade = (k, l) => {
          const f = k ? 0.46 : 1;
          vertex(
            (k ? midX : r) + dz * thick * l * f,
            y + H * k * 0.64,
            (k ? midZ : s) - dx * thick * l * f,
            c + k,
            tint * (k ? 0.72 : 0.38),
            dx * 0.7,
            k ? 0.67 : 0.3,
            dz * 0.7
          );
        };
        blade(0, -1);
        blade(0, 1);
        blade(1, -1);
        blade(1, -1);
        blade(0, 1);
        blade(1, 1);
        blade(1, -1);
        blade(1, 1);
        vertex(tipX, y + H, tipZ, c + 2, tint * 0.9, dx * 0.65, 0.71, dz * 0.65);
        if (j === 0 && H > 0.14) {
          for (const side of [-1, 1]) {
            vertex(tipX, y + H, tipZ, c + 1, tint, 0, 1, 0);
            vertex(tipX + 0.012 * side, y + H + 0.021, tipZ + 0.01, c + 2, tint, 0, 1, 0);
            vertex(tipX + 0.014, y + H + 0.059, tipZ + 0.012, c + 2, tint * 1.2, 0, 1, 0);
          }
        }
      }
    }
  return positions.length
    ? createGeometry3D({ positions: new Float32Array(positions), normals: new Float32Array(normals), colors: new Float32Array(colors) })
    : null;
}

export function createRoadside(scene, land, roads, low) {
  let mark = '',
    mesh = null;
  const release = () => {
    if (!mesh) return;
    mesh.removeFromParent();
    mesh.geometry.dispose();
    mesh.material.dispose();
    mesh = null;
  };
  return {
    update(view, active, street = false) {
      if (!active) {
        if (mark) {
          mark = '';
          release();
        }
        return;
      }
      const x = Math.round(view.x),
        z = Math.round(view.z);
      const key = x + ',' + z + ',' + street;
      if (key === mark) return;
      mark = '';
      release();
      // At most four terrain chunks intersect this small patch.
      for (const i of [-9, 9]) for (const j of [-9, 9]) if (!land.ready(x + i, z + j, 0)) return;
      mark = key;
      const pavement = street ? { x: view.x - x, z: view.z - z } : null;
      const geometry = roadsideGeometry(x, z, land.heightAt, roads.vergeAt(x, z), low, pavement);
      if (!geometry) return;
      mesh = new Mesh3D(geometry, createLambertMaterial3D({ vertexColors: true, side: 'double' }));
      mesh.name = 'nine-roadside';
      mesh.pickable = false;
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      mesh.setPosition(x, 0, z);
      scene.addChild(mesh);
    },
    dispose: release
  };
}
