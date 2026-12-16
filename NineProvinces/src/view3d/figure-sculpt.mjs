// Small, flat-shaded silhouettes. Adjacent panels may have different light
// and dye, but share a single Egret geometry for each of the two materials.
import { createGeometry3D, linearColor3D } from '@egret/engine/world3d';

const inks = new Map();
function ink(hex) {
  if (!inks.has(hex)) inks.set(hex, linearColor3D(hex));
  return inks.get(hex);
}

function surface() {
  const positions = [],
    indices = [],
    colors = [];
  function face(hex, ...corners) {
    const start = positions.length / 3,
      rgb = ink(hex);
    for (const p of corners) {
      positions.push(...p);
      colors.push(...rgb);
    }
    for (let i = 2; i < corners.length; i++) indices.push(start, start + i - 1, start + i);
  }

  // Rings run counterclockwise as seen from the capped end.
  function band(color, a, b) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      face(Array.isArray(color) ? color[i % color.length] : color, a[i], a[j], b[j], b[i]);
    }
  }

  // Tailored cross-sections: height, half-width, half-depth, centre z, centre x.
  function profile(color, sections, n = 6, caps = true) {
    let ring;
    for (const [y, rx, rz, z = 0, x = 0] of sections) {
      const next = Array.from({ length: n }, (_, i) => {
        const a = ((2 * i - 1) * Math.PI) / n;
        return [x + Math.sin(a) * rx, y, z + Math.cos(a) * rz];
      });
      if (ring) band(color, ring, next);
      else if (caps) face(Array.isArray(color) ? color[0] : color, ...next.slice().reverse());
      ring = next;
    }
    if (caps) face(Array.isArray(color) ? color[0] : color, ...ring);
  }

  // Between two joints. With no end caps the joint is buried in the next volume.
  function limb(color, from, to, r, tip = r, n = 4, caps = false) {
    const dx = to[0] - from[0],
      dy = to[1] - from[1],
      dz = to[2] - from[2];
    const h = Math.hypot(dx, dy),
      len = Math.hypot(h, dz);
    const u = h ? [dy / h, -dx / h, 0] : [1, 0, 0];
    const v = [(u[1] * dz) / len, (-u[0] * dz) / len, h / len];
    const a = [],
      b = [];
    for (let i = 0; i < n; i++) {
      const angle = (i * 2 * Math.PI) / n;
      const p = u.map((e, k) => e * Math.sin(angle) + v[k] * Math.cos(angle));
      a.push(from.map((e, k) => e + p[k] * r));
      b.push(to.map((e, k) => e + p[k] * tip));
    }
    band(color, a, b);
    if (caps) {
      face(color, ...a.reverse());
      face(color, ...b);
    }
  }

  function cloth(color, a, b, c, d) {
    face(color, a, b, c, d);
    face(color, d, c, b, a);
  }

  return { face, band, profile, limb, cloth, build: () => (indices.length ? createGeometry3D({ positions, indices, colors }) : null) };
}

export function sculpt() {
  const plain = surface(),
    coat = surface();
  return { plain, coat, finish: () => ({ plain: plain.build(), coat: coat.build() }) };
}
