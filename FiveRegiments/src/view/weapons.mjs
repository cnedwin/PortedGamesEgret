// Stylised late-Han props. Draws are grouped by material. Artwork stays in
// the existing local frame so changing a surface never changes a motion anchor.
import { Mesh3D, Object3D, createGeometry3D, createStandardMaterial3D, createSurfaceMaterial3D } from '@egret/engine/world3d';

const srgb = (hex) => {
  const c = [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255].map((v) => v / 255);
  return c.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
};

function createKit() {
  const parts = new Map();
  const piece = (mat) => {
    let p = parts.get(mat);
    if (!p) parts.set(mat, (p = { positions: [], normals: [], colors: [], indices: [] }));
    return p;
  };
  const kit = {
    /** A triangle soup with flat-shaded faces from quads/triangles given as point lists. */
    face(mat, points, colour) {
      const p = piece(mat);
      const base = p.positions.length / 3;
      const n = (() => {
        const a = points[0], b = points[1], c = points[2];
        const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
        const x = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        const l = Math.hypot(...x) || 1;
        return x.map((q) => q / l);
      })();
      const c = srgb(colour);
      for (const pt of points) {
        p.positions.push(...pt);
        p.normals.push(...n);
        p.colors.push(...c);
      }
      for (let i = 1; i < points.length - 1; i++) p.indices.push(base, base + i, base + i + 1);
    },
    /** A solid of revolution about Y: `profile` is [radius, y] from bottom to top; smooth sides. */
    lathe(mat, profile, { segments = 16, colour = 0xffffff, colours, offset = [0, 0, 0], squash = [1, 1] } = {}) {
      const p = piece(mat);
      const base = p.positions.length / 3;
      for (let i = 0; i < profile.length; i++) {
        const [r, y] = profile[i];
        const prev = profile[Math.max(0, i - 1)],
          next = profile[Math.min(profile.length - 1, i + 1)];
        const dr = next[0] - prev[0],
          dy = next[1] - prev[1];
        const c = srgb(colours?.[i] ?? colour);
        for (let s = 0; s <= segments; s++) {
          const a = (s / segments) * Math.PI * 2;
          const cx = Math.cos(a),
            sz = Math.sin(a);
          p.positions.push(offset[0] + cx * r * squash[0], offset[1] + y, offset[2] + sz * r * squash[1]);
          const nl = Math.hypot(dy, dr) || 1;
          p.normals.push((cx * dy) / nl, -dr / nl, (sz * dy) / nl);
          p.colors.push(...c);
        }
      }
      const row = segments + 1;
      for (let i = 0; i < profile.length - 1; i++)
        for (let s = 0; s < segments; s++) {
          const a = base + i * row + s,
            b = a + row;
          p.indices.push(a, b, a + 1, a + 1, b, b + 1);
        }
    },
    /** A tube through `points` (each [x, y, z]) with radius `r` (or per point). */
    tube(mat, points, r, { segments = 8, colour = 0xffffff, colours } = {}) {
      const p = piece(mat);
      const base = p.positions.length / 3;
      const baseColour = srgb(colour);
      for (let i = 0; i < points.length; i++) {
        const c = colours ? srgb(colours[i]) : baseColour;
        const a = points[Math.max(0, i - 1)],
          b = points[Math.min(points.length - 1, i + 1)];
        let t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
        const tl = Math.hypot(...t) || 1;
        t = t.map((v) => v / tl);
        let u = Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
        let n1 = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]];
        const l1 = Math.hypot(...n1);
        n1 = n1.map((v) => v / l1);
        const n2 = [t[1] * n1[2] - t[2] * n1[1], t[2] * n1[0] - t[0] * n1[2], t[0] * n1[1] - t[1] * n1[0]];
        const rr = Array.isArray(r) ? r[i] : r;
        for (let s = 0; s <= segments; s++) {
          const ang = (s / segments) * Math.PI * 2;
          const nx = n1[0] * Math.cos(ang) + n2[0] * Math.sin(ang),
            ny = n1[1] * Math.cos(ang) + n2[1] * Math.sin(ang),
            nz = n1[2] * Math.cos(ang) + n2[2] * Math.sin(ang);
          p.positions.push(points[i][0] + nx * rr, points[i][1] + ny * rr, points[i][2] + nz * rr);
          p.normals.push(nx, ny, nz);
          p.colors.push(...c);
        }
      }
      const row = segments + 1;
      for (let i = 0; i < points.length - 1; i++)
        for (let s = 0; s < segments; s++) {
          const a = base + i * row + s,
            b = a + row;
          p.indices.push(a, b, a + 1, a + 1, b, b + 1);
        }
    },
    box(mat, [x0, y0, z0], [x1, y1, z1], colour) {
      const v = (x, y, z) => [x ? x1 : x0, y ? y1 : y0, z ? z1 : z0];
      kit.face(mat, [v(0, 0, 1), v(1, 0, 1), v(1, 1, 1), v(0, 1, 1)], colour);
      kit.face(mat, [v(1, 0, 0), v(0, 0, 0), v(0, 1, 0), v(1, 1, 0)], colour);
      kit.face(mat, [v(1, 0, 1), v(1, 0, 0), v(1, 1, 0), v(1, 1, 1)], colour);
      kit.face(mat, [v(0, 0, 0), v(0, 0, 1), v(0, 1, 1), v(0, 1, 0)], colour);
      kit.face(mat, [v(0, 1, 1), v(1, 1, 1), v(1, 1, 0), v(0, 1, 0)], colour);
      kit.face(mat, [v(0, 0, 0), v(1, 0, 0), v(1, 0, 1), v(0, 0, 1)], colour);
    },
    /**
     * A blade from y0 to y1: a cross-section with a back (−Z) and an edge (+Z) or two edges, tapering to a point.
     * `width(t)` gives the width along it (t 0..1), `curve(t)` bends it toward −Z.
     */
    blade(mat, { y0, y1, width, thick = 0.007, double = false, curve = () => 0, steps = 14, tip = 0.12, colour = 0xd9dde2, edgeColour = 0xf4f6f8 }) {
      const rows = [];
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const y = y0 + (y1 - y0) * t;
        let w = width(t);
        const tipStart = 1 - tip;
        if (t > tipStart) w *= Math.max(0, 1 - (t - tipStart) / tip) ** (double ? 1 : 0.8);
        const z = -curve(t);
        const th = thick * (0.5 + 0.5 * (1 - t * 0.6));
        // back, flat sides, edge: the section [back-left, back-right, ridge-left, ridge-right, edge]
        if (double) rows.push([[0, y, z - w / 2], [-th, y, z], [th, y, z], [0, y, z + w / 2]]);
        else rows.push([[-th, y, z - w / 2], [th, y, z - w / 2], [th * 0.85, y, z + w * 0.15], [-th * 0.85, y, z + w * 0.15], [0, y, z + w / 2]]);
      }
      const at = (r, k) => rows[r][k];
      for (let r = 0; r < rows.length - 1; r++) {
        if (double) {
          kit.face(mat, [at(r, 0), at(r, 1), at(r + 1, 1), at(r + 1, 0)], colour);
          kit.face(mat, [at(r, 1), at(r, 3), at(r + 1, 3), at(r + 1, 1)], edgeColour);
          kit.face(mat, [at(r, 3), at(r, 2), at(r + 1, 2), at(r + 1, 3)], edgeColour);
          kit.face(mat, [at(r, 2), at(r, 0), at(r + 1, 0), at(r + 1, 2)], colour);
        } else {
          kit.face(mat, [at(r, 1), at(r, 0), at(r + 1, 0), at(r + 1, 1)], colour);
          kit.face(mat, [at(r, 0), at(r, 3), at(r + 1, 3), at(r + 1, 0)], colour);
          kit.face(mat, [at(r, 2), at(r, 1), at(r + 1, 1), at(r + 1, 2)], colour);
          kit.face(mat, [at(r, 3), at(r, 4), at(r + 1, 4), at(r + 1, 3)], edgeColour);
          kit.face(mat, [at(r, 4), at(r, 2), at(r + 1, 2), at(r + 1, 4)], edgeColour);
        }
      }
    },
    build(materials) {
      const root = new Object3D();
      for (const [mat, p] of parts) {
        const geometry = createGeometry3D({ positions: p.positions, normals: p.normals, colors: p.colors, indices: p.indices });
        const mesh = new Mesh3D(geometry, materials[mat]);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.name = mat;
        root.addChild(mesh);
      }
      return root;
    }
  };
  return kit;
}

let shared = null;
function materials() {
  shared ??= {
    steel: createStandardMaterial3D({ vertexColors: true, metallic: .78, roughness: .32, side: 'double' }),
    darkSteel: createStandardMaterial3D({ vertexColors: true, metallic: 0.9, roughness: 0.42 }),
    bronze: createStandardMaterial3D({ vertexColors: true, metallic: .87, roughness: .39 }),
    // The grain runs along local Y, from the butt to the axe head.
    wood: createSurfaceMaterial3D({ surface: 'wood', space: 'object', scale: 18,
      strength: .38, bump: .18, vertexColors: true, metallic: 0, roughness: 0.62 }),
    lacquer: createStandardMaterial3D({ vertexColors: true, metallic: 0, roughness: 0.3 }),
    leather: createStandardMaterial3D({ vertexColors: true, metallic: 0, roughness: 0.8 }),
    cloth: createStandardMaterial3D({ vertexColors: true, metallic: 0, roughness: 0.92, side: 'double' }),
    string: createStandardMaterial3D({ color: 0xe8dcc0, roughness: 0.7 })
  };
  return shared;
}

/** A wrapped grip from y0 to y1 of radius r: leather with raised bands. */
function grip(kit, y0, y1, r, colour = 0x3a2416) {
  const prof = [];
  const n = 10;
  for (let i = 0; i <= n; i++) prof.push([r * (i % 2 ? 1.08 : 0.97), y0 + ((y1 - y0) * i) / n]);
  kit.lathe('leather', prof, { segments: 10, colour });
}

// Hand-painted cloud scrolls on a curved lacquer surface. The mirrored quads
// follow the dome rather than floating above it on a separate textured plane.
function cloudPattern(kit) {
  const vermilion = 0xb93e2b, ochre = 0xe5b767;
  function mark(a, points, colour) {
    const p = points.map(([u, v]) => {
      const x = u * Math.cos(a) - v * Math.sin(a);
      const z = u * Math.sin(a) + v * Math.cos(a);
      const h = .034 + .07 * Math.cos(Math.hypot(u, v) * Math.PI / .8);
      return [x, h, z];
    });
    const [v0, v1, v2] = p;
    const up = (v1[2] - v0[2]) * (v2[0] - v0[0]) - (v1[0] - v0[0]) * (v2[2] - v0[2]);
    kit.face('lacquer', up > 0 ? p : p.reverse(), colour);
  }
  const sector = Math.PI / 3;
  for (let j = 0; j < 6; j++) {
    const angle = j * sector;
    const ink = (points, colour = vermilion) => mark(angle, points, colour);
    // Sweeping wing, return curl and gilt lozenge.
    ink([[.071, .005], [.154, -.059], [.18, -.018], [.088, .028]]);
    ink([[.154, -.059], [.24, -.096], [.263, -.046], [.18, -.018]]);
    ink([[.24, -.096], [.31, -.074], [.288, -.029], [.263, -.046]]);
    ink([[.31, -.074], [.325, -.004], [.278, .013], [.288, -.029]]);
    ink([[.325, -.004], [.282, .062], [.257, .027], [.278, .013]]);
    ink([[.282, .062], [.214, .051], [.233, .015], [.257, .027]]);
    ink([[.214, .051], [.201, .002], [.24, -.008], [.233, .015]]);
    ink([[.122, .036], [.192, .051], [.266, .101], [.21, .089]], ochre);
    ink([[.133, -.059], [.184, -.109], [.227, -.128], [.19, -.091]], ochre);
    ink([[.346, -.045], [.37, -.002], [.346, .046], [.323, .002]], ochre);
    for (let k = 0; k < 4; k++) {
      const a = angle + .177 + k * .176;
      const p = (u, r) => [r * Math.cos(u), r * Math.sin(u)];
      mark(a, [p(0, .353), p(.178, .353), p(.178, .372), p(0, .372)], vermilion);
    }
  }
}

const BUILD = {
  sabre(kit) {
    grip(kit, -0.1, 0.1, 0.016, 0x402321);
    // Ring pommel.
    const ring = [];
    for (let i = 0; i <= 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      ring.push([0, -0.145 + Math.cos(a) * 0.036, Math.sin(a) * 0.036]);
    }
    kit.tube('bronze', ring, 0.0075, { segments: 6, colour: 0xba8952 });
    kit.lathe('bronze', [[0.0, -0.11], [0.019, -0.105], [0.019, -0.098], [0.0, -0.096]], { colour: 0xa98245 });
    // A small oval guard.
    kit.lathe('darkSteel', [[0, 0.1], [0.034, 0.103], [0.036, 0.112], [0.02, 0.118], [0, 0.12]], { segments: 14, colour: 0x70543c, squash: [0.55, 1] });
    kit.blade('steel', { y0: 0.118, y1: 0.93, width: (t) => 0.036 - 0.004 * t, thick: 0.0065, tip: 0.07, curve: (t) => 0.006 * t * t, colour: 0x989c9c, edgeColour: 0xe5dfcf });
    return { length: 0.93 };
  },
  jian(kit) {
    grip(kit, -0.09, 0.09, 0.014, 0x2a1d14);
    kit.lathe('bronze', [[0, -0.125], [0.022, -0.12], [0.026, -0.108], [0.018, -0.096], [0.014, -0.09]], { colour: 0x90724b });
    // A wide bronze guard.
    kit.lathe('bronze', [[0, 0.088], [0.03, 0.09], [0.05, 0.1], [0.045, 0.112], [0.02, 0.118], [0.0, 0.12]], { segments: 14, colour: 0x90724b, squash: [0.45, 1] });
    kit.blade('steel', { y0: 0.118, y1: 0.86, width: (t) => 0.042 - 0.012 * t, thick: 0.007, double: true, tip: 0.08, colour: 0xaab4b1, edgeColour: 0xd3cfbb });
    return { length: 0.86 };
  },
  zhanma(kit) {
    // A long two-handed grip, the main hand high on it and the other low.
    kit.lathe('wood', [[0.019, -0.52], [0.02, -0.4], [0.019, 0.1]], { colour: 0x4a2c1a });
    grip(kit, -0.48, 0.1, 0.021, 0x2b1a10);
    kit.lathe('bronze', [[0, -0.56], [0.025, -0.55], [0.027, -0.53], [0.02, -0.52]], { colour: 0x9f7a3e });
    kit.lathe('darkSteel', [[0, 0.1], [0.05, 0.104], [0.052, 0.118], [0.022, 0.126], [0, 0.128]], { segments: 14, colour: 0x5d5b58, squash: [0.5, 1] });
    kit.blade('steel', { y0: 0.126, y1: 1.12, width: (t) => 0.056 + 0.008 * Math.sin(t * Math.PI), thick: 0.009, tip: 0.1, curve: (t) => 0.035 * t * t, colour: 0xc9cdd2 });
    return { length: 1.12, butt: -0.56, second: [0, -0.33, 0] };
  },
  axe(kit) {
    // A single dark, flared silhouette without the old fantasy spikes.
    kit.lathe('wood', [[0.019, -0.86], [0.021, -0.4], [0.02, 0.2], [0.018, 0.62]], { segments: 10, colour: 0x4a2c1a });
    grip(kit, -0.62, 0.1, 0.022, 0x2b1a10);
    kit.lathe('bronze', [[0, -0.92], [0.026, -0.91], [0.028, -0.88], [0.021, -0.86]], { colour: 0x9f7a3e });
    kit.lathe('darkSteel', [[.02, .36], [.028, .395], [.027, .744], [.018, .769], [0, .772]],
      { segments: 10, colour: 0x524e45 });
    const outline = [[.405, .017], [.563, .026], [.732, .021]];
    const bevel = [[.322, .183], [.556, .232], [.83, .182]];
    const contour = [[.313, .201], [.556, .251], [.86, .196]];
    for (const side of [-1, 1]) {
      const band = (points, x) => points.map(([y, z]) => [x * side, y, z]);
      const a = band(outline, .013), b = band(bevel, .008), c = band(contour, 0);
      for (let i = 0; i < 2; i++) {
        const tile = (left, right, colour) => {
          const q = [left[i], left[i+1], right[i+1], right[i]];
          kit.face('steel', side > 0 ? q : q.reverse(), colour);
        };
        tile(a, b, i ? 0x797e7c : 0x696d6f);
        tile(b, c, 0xc2c5b8);
      }
    }
    for (const i of [0, 2]) {
      const end = [outline[i], bevel[i], contour[i]];
      for (let j = 0; j < 2; j++) {
        const q = [[.013 - j*.005, ...end[j]], [-.013 + j*.005, ...end[j]],
          [j ? 0 : -.008, ...end[j+1]]];
        if (!j) q.push([.008, ...end[j+1]]);
        kit.face('steel', q, 0x6c706c);
      }
    }
    return { length: 0.86, butt: -0.92, grip: [0, -.475, 0], second: [0, -.815, 0] };
  },
  spear(kit) {
    // The shaft runs from the butt (−1.05) through the main hand (0) to the head; the other hand rides forward on it.
    kit.lathe('lacquer', [[0.017, -1.02], [0.018, -0.5], [0.017, 0.4], [0.016, 1.38]], { segments: 10, colour: 0x7a1d16 });
    kit.lathe('bronze', [[0, -1.08], [0.02, -1.07], [0.021, -1.02], [0.017, -1.0]], { colour: 0xa07a40 });
    for (const y of [-0.06, 0.05, 0.42, 0.55]) kit.lathe('leather', [[0.0185, y], [0.0195, y + 0.006], [0.0195, y + 0.05], [0.0185, y + 0.056]], { segments: 10, colour: 0x24170f });
    kit.lathe('bronze', [[0.017, 1.36], [0.022, 1.38], [0.02, 1.44], [0.012, 1.46]], { colour: 0xa98245 });
    // A tuft of red horsehair under the head.
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const pts = [];
      for (let k = 0; k <= 4; k++) pts.push([Math.cos(a) * (0.018 + k * 0.013), 1.39 - k * 0.045, Math.sin(a) * (0.018 + k * 0.013)]);
      kit.tube('cloth', pts, [0.008, 0.009, 0.008, 0.006, 0.002], { segments: 4, colour: 0xb0201a });
    }
    kit.blade('steel', { y0: 1.45, y1: 1.78, width: (t) => 0.035 + 0.035 * Math.sin(Math.min(1, t * 1.4) * Math.PI * 0.85), thick: 0.008, double: true, tip: 0.35 });
    return { length: 1.78, butt: -1.08, second: [0, 0.38, 0] };
  },
  ji(kit) {
    // Mirrored silver moons and a vermilion ribbon for the literary Fangtian Ji.
    kit.lathe('lacquer', [[0.018, -0.046], [0.019, 0], [0.018, 0.5], [0.017, 1.5]], { segments: 10, colour: 0x6e1a14 });
    kit.lathe('bronze', [[0, -0.098], [0.021, -0.088], [0.023, -0.046], [0.018, -0.028]], { colour: 0xa07a40 });
    for (const y of [-0.06, 0.05, 0.44, 0.57]) kit.lathe('leather', [[0.0195, y], [0.0205, y + 0.006], [0.0205, y + 0.05], [0.0195, y + 0.056]], { segments: 10, colour: 0x24170f });
    kit.lathe('bronze', [[.018, 1.48], [.024, 1.5], [.024, 1.6], [.019, 1.64]],
      { segments: 12, colour: 0x9d774c });
    for (let i = 0; i < 10; i++) {
      const a = i * .2 * Math.PI;
      const ribbon = Array.from({length: 5}, (_, k) => [
        Math.cos(a) * (.02 + k * .008), 1.507 - k * (.039 + .004 * Math.sin(a)),
        Math.sin(a) * (.02 + k * .006) - .04 * (k / 4) ** 2
      ]);
      kit.tube('cloth', ribbon, [.008, .009, .008, .006, .002],
        { segments: 4, colour: i % 3 ? 0x8d2721 : 0xbc4935 });
    }
    // Two mirrored lunar motifs. Keep a clear negative space in each lobe at phone scale.
    for (const side of [-1, 1]) {
      const outer = [], inner = [], highlight = [];
      const count = 14;
      for (let i = 0; i <= count; i++) {
        const t = i / count, a = (t - .5) * Math.PI;
        const bow = Math.cos(a), y = 1.687 + .171 * Math.sin(a);
        outer.push([0, y, side * (.079 + .136 * bow)]);
        inner.push([0, y, side * (.079 + .061 * bow)]);
        highlight.push([0, y, side * (.079 + .119 * bow)]);
      }
      // Avoid collapsed quads at the tips of the moon.
      const band = (a, b, colour) => {
        for (let i = 0; i < count; i++) {
          const q = [a[i], b[i], b[i+1], a[i+1]];
          if (!i) q.shift();
          if (i === count - 1) q.pop();
          kit.face('steel', side > 0 ? q : q.reverse(), colour);
        }
      };
      band(inner, highlight, 0x9caeb0);
      band(highlight, outer, 0xe9e4cd);
      for (const sign of [-1, 1]) {
        const scroll = [[0, .095], [0, .008], [.027, .069], [.075, .141], [.053, .156]];
        for (const layer of [-1, 1]) {
          const points = scroll.map(([y,z]) => [layer * .004, 1.687 + y * sign, z * side]);
          kit.face('steel', points, 0x96774f);
        }
      }
    }
    kit.lathe('bronze', [[.017, 1.654], [.031, 1.682], [.031, 1.692], [.017, 1.717]],
      { segments: 8, colour: 0xb9925a });
    // The point, long and leaf-shaped.
    kit.blade('steel', { y0: 1.64, y1: 2.06, width: (t) => 0.034 + 0.03 * Math.sin(Math.min(1, t * 1.5) * Math.PI * 0.85), thick: 0.008, double: true, tip: 0.4 });
    return { length: 2.06, butt: -0.098, second: [0, 0.30, 0] };
  },
  knife(kit) {
    grip(kit, -0.07, 0.07, 0.013);
    kit.lathe('bronze', [[0, 0.07], [0.022, 0.072], [0.022, 0.08], [0, 0.082]], { colour: 0xa07a40, squash: [0.5, 1] });
    kit.blade('steel', { y0: 0.08, y1: 0.36, width: (t) => 0.03, thick: 0.005, tip: 0.18 });
    return { length: 0.36 };
  },
  bow(kit, pull = 0) {
    // Held at the middle: limbs along ±Y bending back (−Z) and recurving at the tips; the string is drawn apart.
    const limb = (sign) => {
      const pts = [],
        r = [];
      for (let i = 0; i <= 12; i++) {
        const t = i / 12;
        const y = sign * (0.06 + t * 0.66 - 0.065 * pull * t * t);
        const recurve = t > 0.78 ? 0.028 * ((t - 0.78) / 0.22) ** 2 : 0;
        const z = -0.25 * Math.sin(t * Math.PI * 0.77) + recurve - 0.16 * pull * t * t;
        pts.push([0, y, z]);
        r.push(0.017 - t * 0.009);
      }
      const colours = pts.map((_, i) => i < 2 || (i >= 7 && i < 10) ? 0x251e1d : 0xa73225);
      kit.tube('lacquer', pts, r, { segments: 7, colours });
      return pts.at(-1);
    };
    const top = limb(1),
      bottom = limb(-1);
    grip(kit, -0.07, 0.07, 0.019, 0x2b201e);
    for (const p of [top, bottom]) kit.lathe('bronze', [[0, p[1] - 0.01], [0.011, p[1]], [0, p[1] + 0.012]], { segments: 6, colour: 0xc29a50, offset: [0, 0, p[2]] });
    return { length: 0.8, nocks: [top, bottom], rest: [0.026, 0.099, 0.008] };
  },
  shield(kit) {
    // The original convex silhouette carries a dark lacquer field and six vermilion scrolls.
    const prof = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      prof.push([0.4 * (1 - t), 0.03 + 0.07 * Math.sin((t * Math.PI) / 2)]);
    }
    kit.lathe('lacquer', prof, { segments: 36, colour: 0x211f20 });
    cloudPattern(kit);
    // Rim and boss.
    kit.lathe('bronze', [[0.405, 0.0], [0.412, 0.02], [0.405, 0.04], [0.395, 0.035]], { segments: 36, colour: 0xa27844 });
    kit.lathe('bronze', [[0.075, 0.095], [0.07, 0.115], [0.05, 0.135], [0.0, 0.142]], { segments: 18, colour: 0xc29a52 });
    kit.lathe('leather', [[0.0, 0.0], [0.39, 0.0]], { segments: 28, colour: 0x3a2618 });
    // A grip bar across the back.
    kit.box('wood', [-0.09, -0.035, -0.014], [0.09, -0.005, 0.014], 0x4a2c1a);
    return { length: 0.4, grip: [0, -0.02, 0] };
  },
  arrow(kit) {
    kit.lathe('wood', [[0.004, -0.72], [0.0045, 0], [0.004, 0.02]], { segments: 5, colour: 0x9c7b52 });
    kit.lathe('darkSteel', [[0.006, 0.02], [0.009, 0.035], [0.0, 0.085]], { segments: 6, colour: 0x6e6a64 });
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2;
      const c = Math.cos(a),
        s = Math.sin(a);
      const pts = [[0, -0.7, 0], [0.028, -0.68, 0], [0.024, -0.56, 0], [0, -0.55, 0]].map(([x, y]) => [x * c, y, x * s]);
      kit.face('cloth', pts, k === 0 ? 0x8f2a20 : 0xd8d0bc);
      kit.face('cloth', [...pts].reverse(), k === 0 ? 0x8f2a20 : 0xd8d0bc);
    }
    return { length: 0.8 };
  }
};

function flexibleBow(node, info) {
  const kit = createKit();
  const drawn = BUILD.bow(kit, 1);
  const target = kit.build(materials());
  const limbs = node.children.flatMap((mesh, i) => {
    if (mesh.name === 'leather') return [];
    // The two poses share topology. Update the existing buffers and keep the handle fixed.
    mesh.frustumCulled = false;
    return ['position', 'normal'].map(name => {
      const attribute = mesh.geometry.getAttribute(name);
      attribute.dynamic = true;
      const base = attribute.data.slice();
      const end = target.children[i].geometry.getAttribute(name).data;
      return { attribute, base, end };
    });
  });
  const braced = info.nocks.map(point => [...point]);
  let previous = 0;
  return (pull) => {
    if (Math.abs(pull - previous) < 0.002 && pull !== 0) return;
    if (pull === previous) return;
    previous = pull;
    for (const { attribute, base, end } of limbs) {
      for (let j = 0; j < base.length; j++) attribute.data[j] = base[j] + (end[j] - base[j]) * pull;
      attribute.touch();
    }
    for (let i = 0; i < info.nocks.length; i++)
      for (let k = 0; k < 3; k++) info.nocks[i][k] = braced[i][k] + (drawn.nocks[i][k] - braced[i][k]) * pull;
  };
}

/** Make one weapon, with grip locations in model metres. A shield's face points along +Y. */
export function createWeapon(kind) {
  const kit = createKit();
  const info = BUILD[kind](kit);
  const node = kit.build(materials());
  node.name = kind;
  if (kind === 'bow') info.flex = flexibleBow(node, info);
  return { node, ...info };
}

/** What each regiment carries in which hand. */
export const ARMS = {
  yulin: { main: 'sabre', off: 'shield' },
  tiger: { main: 'jian' },
  vanguard: { main: 'axe', two: true },
  plume: { main: 'ji', two: true },
  archer: { main: 'knife', bow: 'bow' }
};
