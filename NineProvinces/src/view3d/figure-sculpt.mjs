// Smooth, indexed volumes alongside sharply cut trim. Neighbouring rings share light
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
    colors = [],
    uvs = [];
  let finish = 'hide';
  function paint(name) {
    finish = name;
  }
  // Curve the texture around a sleeve or breastplate. Place the seam at
  // the back of closed volumes, away from the face and visible trim.
  function uv([x, y, z], i = 0, n = 0, v = 0) {
    if (finish === 'strand') {
      // Fine beard strips run lengthwise across the loft. Limit the
      // sampling footprint to avoid a dotted highlight on grazing curves.
      uvs.push(x * 3.8 + z * 1.2, (68 + 23 * y) / 128);
    } else if (finish === 'plates') {
      uvs.push(0.2 * (i > n * 0.5 ? i - n : i) + 0.03125, (2 + 27 * v) / 128);
    } else {
      const band = finish === 'hair' ? 64 : finish === 'silk' ? 32 : 96;
      const u = finish === 'hair' && n ? (i > n * 0.5 ? i - n : i) * 0.046 : x * 4.8 + z * 2.8;
      uvs.push(u, (band + 16 + 13 * Math.sin(37 * y + 3 * z)) / 128);
    }
  }
  function face(hex, ...corners) {
    const start = positions.length / 3,
      rgb = ink(hex);
    for (const p of corners) {
      positions.push(...p);
      uv(p);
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

  // Keep the seam closed and share normals around each volume, but split
  // its caps so the sole, collar, etc. retain a defined hard edge.
  function loft(color, rings, caps = false, open = false) {
    const n = rings[0].length,
      start = positions.length / 3;
    const dye = (i, j) => (typeof color === 'function' ? color(i, j) : Array.isArray(color) ? color[i % color.length] : color);
    for (let r = 0; r < rings.length; r++) {
      for (let i = 0; i < n; i++) {
        positions.push(...rings[r][i]);
        uv(rings[r][i], i, open ? Infinity : n, r / (rings.length - 1));
        colors.push(...ink(dye(i, r)));
        if (r > 0 && (!open || i + 1 < n)) {
          const a = start + (r - 1) * n + i,
            b = start + (r - 1) * n + ((i + 1) % n);
          indices.push(a, b, b + n, a, b + n, a + n);
        }
      }
    }
    if (caps) {
      face(dye(0, 0), ...rings[0].slice().reverse());
      face(dye(0, rings.length - 1), ...rings[rings.length - 1]);
    }
  }

  // Height, half-width, half-depth, centre z, centre x. The last
  // optional function allows local folds and asymmetric cloth hems.
  function profile(color, sections, n = 6, caps = true, warp = null) {
    const rings = sections.map(([y, rx, rz, z = 0, x = 0], r) =>
      Array.from({ length: n }, (_, i) => {
        const a = ((2 * i - 1) * Math.PI) / n;
        const pt = [x + Math.sin(a) * rx, y, z + Math.cos(a) * rz];
        return warp ? warp(pt, i, r, a) : pt;
      })
    );
    loft(color, rings, caps);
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
    loft(color, [a, b], caps);
  }

  function cloth(color, a, b, c, d) {
    face(color, a, b, c, d);
    face(color, d, c, b, a);
  }

  return {
    paint,
    face,
    band,
    loft,
    profile,
    limb,
    cloth,
    build: () => (indices.length ? createGeometry3D({ positions, indices, colors, uvs }) : null)
  };
}

export function sculpt() {
  const plain = surface(),
    coat = surface();
  return { plain, coat, finish: () => ({ plain: plain.build(), coat: coat.build() }) };
}
