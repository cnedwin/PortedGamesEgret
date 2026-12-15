// Surface breakers shed by the outer tyres. A patch stays where the wheel
// entered the water, spreads across the stream, then dissolves in the current.
import { Attribute3D, Geometry3D, Mesh3D, Texture3D, createUnlitMaterial3D } from '@egret/engine/world3d';
import { clamp, noise2, seeded, smoothstep } from '../world/noise.mjs';

function froth() {
  const width = 128, height = 64, data = new Uint8Array(width * height * 4);
  // Two uneven ribbons of entrained air, with a dark trough between the
  // leading edge and the smaller bubbles. The ends must taper to nothing.
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const u = (x + 0.5) / width, v = (y + 0.5) / height, i = (y * width + x) * 4;
    const curl = noise2(u * 7, v * 3, 711) + noise2(u * 17, v * 8, 72) * 0.55;
    const cell = Math.abs(noise2(x * 0.18, y * 0.23, 513) + 0.42 * noise2(x * 0.48, y * 0.65, 37));
    const d = v - 0.63 + 0.55 * (u - 0.5) ** 2 + curl * 0.107;
    const lip = Math.exp(-120 * d * d), swash = Math.exp(-44 * (d + 0.23) ** 2);
    const veil = (0.68 + 0.53 * curl) * (lip + 0.63 * swash) + 0.08;
    const bubbles = 1 - smoothstep(0.04, 0.34, cell);
    const edge = smoothstep(0, 0.24, Math.min(u, 1-u)) * smoothstep(0, 0.23, Math.min(v, 1-v));
    const shade = clamp(0.22 + lip * 0.65 + swash * bubbles + curl * 0.21);
    data[i] = 80 + 173 * shade;
    data[i + 1] = 134 + 121 * shade;
    data[i + 2] = 138 + 116 * shade;
    data[i + 3] = 255 * clamp(veil * (0.35 + bubbles * 1.4)) * edge;
  }
  return new Texture3D({ width, height, data }, { flipY: false, mipmaps: true, wrapS: 'clamp', wrapT: 'clamp' });
}

export function createWake(scene, trucks, water) {
  // Four contact tracks per truck, a bounded circular pool and one shared draw.
  const count = trucks.length * 4 * 24;
  const slots = Array.from({ length: count }, () => ({ life: 0 }));
  const geometry = new Geometry3D(), position = new Attribute3D(new Float32Array(count * 12), 3);
  const tint = new Attribute3D(new Float32Array(count * 16).fill(1), 4);
  const uv = new Float32Array(count * 8), indices = new Uint16Array(count * 6);
  position.dynamic = tint.dynamic = true;
  for (let i = 0; i < count; i++) {
    const a = i * 4;
    indices.set([a, a + 1, a + 2, a, a + 2, a + 3], i * 6);
    uv.set([0,0, 1,0, 1,1, 0,1], i * 8);
  }
  geometry.setAttribute('position', position);
  geometry.setAttribute('color', tint);
  geometry.setAttribute('uv', new Attribute3D(uv, 2));
  geometry.setIndex(indices);
  const material = createUnlitMaterial3D({ map: froth(), vertexColors: true, side: 'double', alphaMode: 'blend', depthWrite: false });
  const mesh = new Mesh3D(geometry, material);
  mesh.name = 'Ford wheel wake';
  mesh.renderOrder = 2;
  mesh.visible = false;
  mesh.castShadow = mesh.receiveShadow = false;
  scene.addChild(mesh);

  let next = 0, timer = 0;
  const random = seeded(772);
  function shed(truck) {
    const { wheels, speed } = truck.vehicle;
    if (truck.driveState.depth < 0.03 || Math.abs(speed) < 0.7) return;
    const fast = clamp(Math.abs(speed) / 10);
    for (const index of [0, 1, 4, 5]) {
      const wheel = wheels[index];
      if (!wheel.grounded) continue;
      const [x,y,z] = wheel.contact, depth = water.depthAt(x,y,z);
      if (depth < 0.03) continue;
      const other = wheels[index ^ 1].contact;
      const span = Math.hypot(x - other[0], z - other[2]);
      if (span < 0.2) continue;
      const p = slots[next++ % count];
      p.truck = truck;
      p.reset = truck.resets;
      p.x = x;
      p.y = y + depth;
      p.z = z;
      p.nx = (x - other[0]) / span;
      p.nz = (z - other[2]) / span;
      p.side = (index % 2 ? 1 : -1) * Math.sign(speed);
      p.power = (0.06 + fast * 0.94) * smoothstep(0.025, 0.29, depth);
      p.bow = (index < 2) === (speed > 0);
      p.width = (0.56 + random() * 0.25) * (0.62 + fast * 0.55);
      p.velocity = (p.bow ? 3.45 : 1.28) * (0.42 + fast * 0.75) + random() * 0.56;
      p.life = p.duration = 0.92 + random() * 0.42;
    }
  }
  function update(seconds) {
    timer -= seconds;
    if (timer <= 0) {
      for (const truck of trucks) shed(truck);
      timer = 0.059 + Math.max(-0.025, timer);
    }
    if (!next) return;
    let active = 0;
    for (let i = 0; i < count; i++) {
      const p = slots[i];
      if (p.life <= 0) continue;
      p.life -= seconds;
      if (p.truck.resets !== p.reset) p.life = 0;
      const j = i * 12;
      if (p.life <= 0) {
        position.data.fill(0, j, j + 12);
        continue;
      }
      active++;
      const age = p.duration - p.life, fade = p.life / p.duration;
      const drift = p.velocity * age * (1 - 0.34 * age);
      const cx = p.x + p.nx * drift + 0.45 * age;
      const cz = p.z + p.nz * drift + 0.07 * age;
      const cy = p.y + 0.090 + p.power * (p.bow ? 0.34 : 0.19) * fade ** 6;
      const half = p.width + 0.36 * age, spread = 0.59 + 0.62 * age;
      const opacity = p.power * fade * (p.bow ? 1 : 0.66);
      for (let v = 0; v < 4; v++) {
        const at = j + v * 3;
        const f = (v === 0 || v === 3 ? -1 : 1) * half;
        const n = (v < 2 ? -spread : spread) - f * (p.bow ? 0.31 : 0.19);
        position.data[at] = cx + n * p.nx + f * p.nz * p.side;
        position.data[at + 1] = cy + (v < 2 ? -0.028 : 0.017) * fade;
        position.data[at + 2] = cz + n * p.nz - f * p.nx * p.side;
        tint.data[i * 16 + v * 4 + 3] = opacity;
      }
    }
    mesh.visible = !!active;
    if (!active) { next = 0; return; }
    position.touch();
    tint.touch();
    geometry.invalidateBounds();
  }
  return { mesh, update };
}
