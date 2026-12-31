// Tidewake shipyard. -Z points to the bow, X to starboard, Y=0 is the waterline.
// Length, beam, freeboard, masthead, plank sheer aft, gunports per side.
// Each set of waterline offsets runs from stem to stern in tenths of the length.
import {
  Mesh3D,
  Object3D,
  Texture3D,
  createGeometry3D,
  createLambertMaterial3D,
  createStandardMaterial3D,
  linearColor3D,
} from '@egret/engine/world3d';
import { clothDamage } from './cloth-damage.mjs';
import { batteryStress, createRigStress, flagHead, leanRig } from './rig-stress.mjs';

const plans = {
  sloop: [7.6, 2.35, 0.86, 7.2, 0.33, 3, [0, 0.39, 0.74, 0.91, 0.98, 1, 0.98, 0.94, 0.84, 0.72, 0.54]],
  brig: [10, 3.1, 1.2, 9, 0.46, 7, [0, 0.45, 0.78, 0.94, 1, 0.99, 0.96, 0.9, 0.8, 0.69, 0.59]],
  fluyt: [10.8, 3.88, 1.5, 9.2, 0.53, 3, [0, 0.67, 0.9, 0.98, 1, 1, 1, 0.99, 0.96, 0.8, 0.36]],
  galleon: [12, 3.55, 1.45, 10.4, 0.7, 9, [0, 0.43, 0.76, 0.93, 0.99, 1, 0.97, 0.92, 0.86, 0.78, 0.66]],
  spanish: [13.5, 4.1, 1.89, 11.5, 0.85, 10, [0, 0.51, 0.8, 0.94, 1, 1, 0.99, 0.95, 0.91, 0.84, 0.72]],
  turtle: [10, 3.75, 1.28, 6.3, 0.18, 7, [0.48, 0.81, 0.96, 1, 1, 1, 1, 1, 0.98, 0.9, 0.62]],
  treasure: [14, 5.1, 1.82, 10.8, 0.86, 6, [0.29, 0.65, 0.89, 0.97, 1, 1, 1, 0.98, 0.94, 0.87, 0.74]],
};
const pi = Math.PI,
  tau = 2 * pi,
  { sin, cos } = Math,
  sides = [-1, 1];
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const plus = ([x, y, z], dx, dy, dz) => [x + dx, y + dy, z + dz];
const gold = 0xa48b63,
  gilt = 0xd2b782,
  timber = 0x564339,
  spar = 0x89715c,
  pitch = 0x2e2926;
const steel = 0x49545a,
  black = 0x1a1c20,
  rope = 0x524537,
  scarlet = 0x743b32,
  bone = 0xebdcc2;
const tones = new Map();
function tone(c) {
  if (!tones.has(c)) tones.set(c, linearColor3D(c));
  return tones.get(c);
}

// Indexed surfaces share normals around a curve. A new strip at each arris
// keeps highlights sharp on the wales, transom mouldings and deck beams.
export function loft(mapped = false, tagged = false) {
  const pigments = tagged ? [] : undefined;
  const positions = [],
    indices = [],
    colors = [],
    uvs = [];
  const point = ([x, y, z], c, k = 1, uv) => {
    if (pigments) pigments.push(c);
    const rgb = tone(c);
    colors.push(k * rgb[0], k * rgb[1], k * rgb[2]);
    if (uv) uvs.push(uv[0], uv[1]);
    else if (mapped) {
      const row = c === gold || c === gilt ? 216 : c === steel ? 232 : c === timber || c === spar || c === pitch ? 174 : 248;
      uvs.push((x + z) * 0.3, (row + 5 * sin(y * 11 + z * 5)) / 256);
    }
    return positions.push(x, y, z) / 3 - 1;
  };
  function quad(a, b, c, d, flip = false) {
    if (flip) indices.push(a, d, b, b, d, c);
    else indices.push(a, b, d, b, c, d);
  }
  function panel(a, b, c, d, col, k = 1) {
    quad(point(a, col, k), point(b, col, k), point(c, col, k), point(d, col, k));
  }
  function sheet(nx, ny, fn, col, flip = false) {
    const start = positions.length / 3;
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i <= nx; i++) {
        const p = fn(i / nx, j / ny, i, j);
        const h = point(p, p[4] ?? col, p[3] ?? 1, p[5]);
        if (i && j) quad(h - nx - 2, h - nx - 1, h, h - 1, flip);
      }
    return start;
  }
  function beam(a, b, r, col, r2 = r, n = 5, cap = false) {
    let x = b[0] - a[0],
      y = b[1] - a[1],
      z = b[2] - a[2];
    const m = Math.hypot(x, y, z) || 1;
    x /= m;
    y /= m;
    z /= m;
    const l = Math.hypot(x, z);
    const ux = l > 1e-6 ? z / l : 1,
      uz = l > 1e-6 ? -x / l : 0;
    const vx = y * uz,
      vy = z * ux - x * uz,
      vz = -y * ux;
    const h = positions.length / 3;
    const row =
      col === rope
        ? 200
        : col === spar || col === pitch || col === timber
          ? 176
          : col === gold || col === gilt
            ? 216
            : col === steel
              ? 232
              : 248;
    const repeat = row === 200 ? 0.95 : 0.24;
    for (let j = 0; j < n; j++) {
      const c = cos((tau * j) / n),
        s = sin((tau * j) / n);
      const dx = ux * c + vx * s,
        dy = vy * s,
        dz = uz * c + vz * s;
      const v = (row + (row === 176 ? 24 : 13) * (j / n - 0.5)) / 256;
      point(plus(a, r * dx, r * dy, r * dz), col, 0.87 + dy * 0.12, mapped ? [0, v] : undefined);
      point(plus(b, r2 * dx, r2 * dy, r2 * dz), col, 1.05 + dy * 0.12, mapped ? [m * repeat, v] : undefined);
      const i = h + j * 2,
        k = h + ((j + 1) % n) * 2;
      quad(i, k, k + 1, i + 1);
      if (cap && j > 0 && j < n - 1) indices.push(h, k, i, h + 1, i + 1, k + 1);
    }
  }
  function line(a, b, r = 0.012, c = rope) {
    beam(a, b, r, c, r, 3);
  }
  function path(pts, r, col, n = 4) {
    for (let i = 1; i < pts.length; i++) beam(pts[i - 1], pts[i], r, col, r, n);
  }
  function block([x, y, z], w, h, d, col) {
    const a = [x - w / 2, y - h / 2, z - d / 2],
      b = plus(a, w, 0, 0),
      c = plus(b, 0, 0, d),
      e = plus(a, 0, 0, d);
    const f = plus(a, 0, h, 0),
      g = plus(b, 0, h, 0),
      j = plus(c, 0, h, 0),
      k = plus(e, 0, h, 0);
    panel(a, b, c, e, col, 0.53);
    panel(f, k, j, g, col, 1.13);
    panel(a, f, g, b, col);
    panel(c, j, k, e, col);
    panel(e, k, f, a, col, 0.91);
    panel(b, g, j, c, col, 0.91);
  }
  function oval([x, y, z], rx, ry, rz, c, n = 8, m = 5) {
    sheet(
      n,
      m,
      (u, v) => {
        const t = pi * (v - 0.5);
        return [x + rx * cos(t) * sin(u * tau), y + ry * sin(t), z + rz * cos(t) * cos(u * tau), 0.91 + 0.2 * sin(t)];
      },
      c,
    );
  }
  return {
    point,
    triangle: (a, b, c) => indices.push(a, b, c),
    quad,
    panel,
    sheet,
    beam,
    line,
    path,
    block,
    oval,
    positions,
    colors,
    pigments,
    build: () => createGeometry3D({ positions, indices, colors, uvs: uvs.length ? uvs : undefined }),
  };
}

export function mould(kind, enemy) {
  const [L, B, H, M, rise, guns, offsets] = plans[kind];
  const turtle = kind === 'turtle',
    junk = kind === 'treasure',
    merchant = kind === 'fluyt';
  const sloop = kind === 'sloop',
    spanish = kind === 'spanish',
    eastern = junk || turtle;
  const big = kind === 'galleon' || spanish;
  const navy = enemy
    ? 0x2f2430
    : {
        sloop: 0x203e52,
        brig: 0x29414a,
        fluyt: 0x324939,
        galleon: 0x29364a,
        spanish: 0x243542,
        turtle: 0x273f3d,
        treasure: 0x204b45,
      }[kind];
  const stripe = enemy ? 0x773c39 : spanish ? 0x663130 : eastern ? 0x73352c : merchant ? 0x6c5846 : 0x455863;
  function breadth(u) {
    const i = Math.min(9, Math.floor(clamp(u) * 10)),
      f = clamp(u) * 10 - i;
    const a = offsets[i],
      b = offsets[i + 1];
    const da = 0.5 * (b - (offsets[i - 1] ?? 2 * a - b)),
      db = 0.5 * ((offsets[i + 2] ?? 2 * b - a) - a);
    return 0.5 * B * (mix(a, b, f * f * (3 - 2 * f)) + f * (1 - f) * mix(da, -db, f));
  }
  const deck = (u) => H + rise * (2 * u - 1) ** 2 + (1 - u) ** 8 * (junk ? 0.55 : sloop ? 0.13 : 0.21);
  // h=0 on the water, 1 at deck level. Below the waterline the forefoot
  // curves back, while the after run narrows gradually onto the sternpost.
  function skin(u, h, side, lip = 0) {
    const low = clamp(-h),
      top = clamp(h);
    const tuck = merchant ? 0.32 : eastern ? -0.065 : big ? 0.095 : 0.035;
    const counter = eastern ? 1 : 1 - (merchant ? 0.54 : 0.46) * u ** 7 * (1 - top) ** 1.25;
    // A fine entry at the water, flaring back out to the original deck beam.
    // The fuller flat bows of the two eastern hulls retain their plan.
    const entry = eastern ? 1 : 1 - 0.16 * (1 - u) ** 7 * (1 - top ** 2);
    const w = entry * counter * breadth(u) * (1 + 0.035 * sin(top * pi) - tuck * top ** 2) * (1 - 0.96 * low ** (eastern ? 4 : 2.3));
    const z =
      (u - 0.5) * L +
      L *
        (top * (0.023 * u ** 4 - 0.044 * (1 - u) ** 5) -
          (eastern ? 0 : 0.025 * u ** 7 * (1 - top) ** 1.6) +
          low * (0.13 * (1 - u) ** 3 - 0.085 * u ** 4));
    return [side * (w + lip), h >= 0 ? deck(u) * h : h * B * 0.29, z];
  }
  const rim = (u, s = 1, dy = 0, lip = 0) => plus(skin(u, 1, s, lip), 0, dy, 0);
  const quarter = turtle ? 0 : sloop ? 0.31 : junk ? 1.01 : spanish ? 1.24 : big ? 0.93 : merchant ? 0.69 : 0.64;
  const afterdeck = turtle ? 1 : sloop ? 0.802 : big ? 0.704 : 0.754;
  return {
    kind,
    enemy,
    L,
    B,
    H,
    M,
    guns,
    turtle,
    junk,
    merchant,
    sloop,
    spanish,
    eastern,
    big,
    navy,
    ensign: navy,
    stripe,
    skin,
    rim,
    deck,
    quarter,
    afterdeck,
  };
}

// The wale has a broad outer face and two bevels cut into the oak. One
// continuous strip replaces the cylinders on every pair of adjacent frames.
function wale(b, p, side, h, radius, color) {
  const brass = color === gilt;
  const level = [-1, -0.59, 0.57, 1], projection = [-0.16, 1, 1, -0.16];
  const shade = [0.41, 0.75, 1.1, 1.36];
  b.sheet(28, 3, (u, v, i, j) => {
    const width = radius * (p.eastern ? 1 : 0.66 + 0.34 * clamp(u * 9));
    const k = h + level[j] * radius / p.deck(u);
    const point = p.skin(u, Math.min(k, 1), side, width * projection[j]);
    if (k > 1) point[1] += level[j] * radius;
    return [...point, shade[j], color, [u * p.L * 0.24, ((brass ? 210 : 164) + v * (brass ? 12 : 24)) / 256]];
  }, color, side > 0);
}

// Bronze cheeks and a dark hawse bore follow the changing bow tangent.
// The cable leads up to the existing cathead, clear of the first gunport.
function hawse(b, p, side) {
  const u = 0.108, h = 0.574;
  const a = p.skin(u - 0.01, h, side), d = p.skin(u + 0.01, h, side);
  const slope = (d[0] - a[0]) / (d[2] - a[2]);
  const n = side / Math.hypot(1, slope);
  const center = p.skin(u, h, side, 0.013);
  const at = (offset) => plus(center, n * offset, 0, -n * slope * offset);
  const r = p.sloop ? 0.083 : 0.106;
  b.beam(at(-0.022), at(0.039), r * 1.26, timber, r * 1.17, 9);
  b.beam(at(0.039), at(0.056), r * 1.17, gold, r, 9, true);
  b.beam(at(0.056), at(0.061), r * 0.71, black, r * 0.71, 9, true);
  const fairlead = p.skin(0.15, 0.77, side, 0.118);
  b.path([at(0.062), fairlead, p.rim(0.162, side, 0.128, 0.045)], 0.022, rope, 4);
}

function hull(b, p) {
  const { skin, rim, navy, stripe, deck, L, eastern, turtle, junk, spanish, sloop } = p;
  // The garboard stays tar-dark under the waterline. A cooler, worn
  // strake separates its damp edge from the dry oak higher on the hull.
  const oak = spanish ? 0x815339 : junk ? 0x804a33 : p.merchant ? 0x866949 : 0x855b3c;
  const bands = [
    [-1, 0x2b2422],
    [-0.72, 0x43302a],
    [-0.32, 0x5c3d30],
    [-0.07, 0x263d3d],
    [0.048, 0x43554b],
    [0.106, 0x837155],
    [0.13, 0x5c4533],
    [0.2, navy],
    [0.265, 0x79634f],
    [0.295, navy],
    [0.36, oak],
    [0.465, spanish ? 0x9c714b : junk ? 0x985f40 : 0x9a724e],
    [0.568, oak],
    [0.68, navy],
    [0.735, spar],
    [0.76, spanish ? 0x77614c : navy],
    [0.86, navy],
    [0.907, stripe],
    [0.955, timber],
    [1],
  ];
  for (let i = 1; i < bands.length; i++) {
    const [low, col] = bands[i - 1],
      [high] = bands[i];
    const damp = low < 0.106;
    for (const side of sides) {
      b.sheet(
        28,
        1,
        (u, v) => {
          const level = mix(low, high, v);
          // Keep the tide mark nearly horizontal while the upper strakes
          // follow the sheer. Adjacent strips use identical boundary points.
          const waterline = level > 0 && level <= 0.13
            ? level * p.H / deck(u) * (1 + 0.072 * sin(pi * u) * sin(47 * u + side))
            : level;
          const a = skin(u, waterline, side);
          const stain = 0.147 * cos(57 * u + side) + 0.084 * sin(92 * u) + 0.17 * cos(17 * u);
          const wet = 1 - clamp(waterline * 2.7),
            weather = (1 - 0.21 * wet) * (1 + stain * wet);
          const rust = 0.95 + 0.072 * sin(13 * u + i * 7) + 0.046 * cos(42 * u + i * 7 + side);
          const recess = 0.96 - 0.23 * clamp((waterline - 0.69) * 4);
          const shade = (0.87 + 0.27 * v) * rust * recess * (0.81 + 0.19 * sin(pi * u)) * weather;
          const frieze = low === 0.76 && !spanish;
          a.push(
            frieze ? 0.91 * recess : shade,
            frieze ? 0xffffff : col,
            frieze
              ? carvingUV(u * (sloop ? 1.04 : p.L * 0.135), v, eastern)
              : plankUV(u * L * (0.159 + 0.025 * sin(i * 31)), v, i, damp),
          );
          return a;
        },
        col,
        side > 0,
      );
    }
    for (const end of [0, 1]) {
      if (end === 0 && !eastern) continue;
      b.sheet(
        6,
        1,
        (u, v) => {
          const level = mix(low, high, v);
          const k = level > 0 && level <= 0.13 ? level * p.H / deck(end) : level;
          const frieze = low === 0.76;
          const corner = Math.abs(2 * u - 1);
          const round = eastern ? 0 : 0.027 * (1 - corner ** 2) * sin(pi * clamp(k));
          return [
            ...plus(lerp(skin(end, k, -1), skin(end, k, 1), u), 0, 0, round),
            (0.79 + 0.26 * v) * (1 - 0.26 * corner ** 2) * (damp ? 0.79 : 1),
            frieze ? 0xffffff : col,
            frieze ? carvingUV(u, v, eastern) : plankUV(u * p.B * 0.16, v, i, damp),
          ];
        },
        col,
        end === 0,
      );
    }
  }
  // Teak strakes and the contrasting covering board follow the sheer.
  const n = Math.ceil(p.B / 0.175);
  for (let i = 0; i < n; i++) {
    b.sheet(
      18,
      1,
      (u, v) => {
        const f = (i + v) / n;
        const a = lerp(rim(u, -1), rim(u, 1), f);
        a[1] += 0.031 * sin(pi * f) * sin(pi * u);
        const shade = 0.55 + 0.45 * sin(pi * f);
        const hatch = Math.max(0, 1 - Math.abs(u - (sloop ? 0.645 : 0.437)) * 0.92 * L - Math.abs(f - 0.5) * 2.8);
        a.push(
          (0.79 + 0.22 * v) * shade * (1 - 0.62 * hatch) * (0.93 + 0.07 * sin(u * 37 + i * 7)),
          undefined,
          plankUV(u * L * 0.242, v, i),
        );
        return a;
      },
      [0xa48d74, 0x9e8469, 0xa89072, 0xa58c6b, 0xab947b][i % 5],
    );
  }
  for (const side of sides) {
    for (const [h, r, c] of [
      [0.19, 0.039, pitch],
      [0.34, 0.026, spar],
      [0.7, 0.037, pitch],
      [0.93, 0.018, gilt],
      [1, 0.045, timber],
    ]) wale(b, p, side, h, r, c);
    const railTop = turtle ? 0.11 : sloop ? 0.22 : 0.275,
      stanchions = Math.ceil(p.afterdeck * 22);
    for (const [y, r, c] of [
      [railTop, 0.029, spar],
      [railTop - 0.05, 0.028, timber],
      [0.105, 0.016, spar],
    ]) {
      b.path(
        Array.from({ length: stanchions + 1 }, (_, i) => rim((p.afterdeck * i) / stanchions, side, y)),
        r,
        c,
      );
    }
    for (let i = 0; i <= stanchions; i++) {
      const u = (p.afterdeck * i) / stanchions;
      b.beam(rim(u, side), rim(u, side, railTop), 0.039, timber, 0.029, 5);
    }
    if (!turtle) hawse(b, p, side);
    for (let row = 0; row < (spanish ? 2 : 1); row++) {
      const count = p.guns - row;
      for (let i = 0; i < count; i++) {
        const u = 0.22 + (0.56 * i) / (count - 1) + 0.025 * row;
        gunport(b, p, u, row ? 0.812 : 0.527, side, sloop ? 0.76 : spanish ? 1.06 : p.merchant ? 0.88 : 1);
      }
    }
  }
  if (!eastern) {
    // One stem on the centreline, with a sacrificial metal shoe below the beak.
    const heel = skin(0, -0.84, 1), foot = skin(0, 0, 1);
    b.path([heel, foot, rim(0, 1, 0.18), rim(0, 1, 0.4)], 0.085, timber, 6);
    b.beam(plus(foot, 0, 0, -0.052), plus(skin(0, 0.34, 1), 0, 0, -0.054), 0.058, steel, 0.049, 6);
    for (const h of [0.32, 0.7]) {
      b.beam(skin(0, h - 0.023, 1), skin(0, h + 0.023, 1), 0.097, gold, 0.097, 7);
    }
  }
  if (!turtle) gallery(b, p);
  if (p.big || junk) {
    // A recessed lower gallery with carved supports breaks the broad
    // flat counter beneath the officers' cabins.
    const at = (u, v, d) => plus(lerp(skin(1, v, -1), skin(1, v, 1), u), 0, 0, d);
    const count = junk ? 6 : spanish ? 5 : 4;
    const foot = (u, v, d = 0.067) => at(0.102 + 0.796 * u, 0.422 + v * 0.251, d);
    b.sheet(10, 1, (u, v) => foot(u, v), navy);
    for (let i = 0; i < count; i++) {
      b.sheet(
        2,
        2,
        (u, v) => [
          ...foot((i + 0.085 + u * 0.83) / count, v, 0.087),
          0.73 + 0.19 * sin(4.88 * i),
          0xffffff,
          detailUV(junk ? 1 : 0, u, v),
        ],
        navy,
      );
    }
    for (let i = 0; i <= count; i++) {
      const u = i / count;
      b.beam(foot(u, 0, 0.109), foot(u, 1, 0.109), 0.029, timber, 0.039);
      b.beam(at(0.102 + 0.796 * u, 0.309, 0.01), foot(u, 0, 0.143), 0.019, pitch, 0.044);
    }
    for (const v of [0, 1]) b.beam(foot(0, v, 0.113), foot(1, v, 0.113), 0.042, v ? gold : timber);
  }
  if (!eastern) joinery(b, p);
  else sternFrames(b, p);
}

// Turn a raised muzzle ring inwards to a dark recessed bore. Both the
// rim and its inner face use the port's tangent, including on a curved bow.
function muzzleBore(b, q, d, r, h) {
  const radii = [1, 0.88, 0.63, 0.54], depths = [0, 0.12, 0.05, -0.57], shades = [1.1, 1.45, 0.51, 0.11];
  b.sheet(9, 3, (u, v, i, j) => {
    const radius = r * radii[j];
    const depth = d + r * depths[j];
    const point = q(depth, h + radius * sin(tau * u), radius * cos(tau * u));
    return [...point, shades[j], j < 2 ? 0x928674 : steel];
  }, steel);
}

// A port is recessed into the local hull tangent. Its tilted shutter
// casts a short shadow over an iron barrel with a hollow flared muzzle.
function gunport(b, p, u, h, s, k) {
  const start = b.positions.length;
  const [x, y, z] = p.skin(u, h, s, 0.017);
  const slope = (p.skin(u + 0.01, h, s)[0] - p.skin(u - 0.01, h, s)[0]) / (p.L * 0.02);
  const q = (d, v = 0, w = 0) => [x + (s * d + slope * w) * k, y + v * k, z + (w - s * slope * d) * k];
  const frame = (r, d, c) => b.panel(q(d, -r, -r), q(d, r, -r), q(d, r, r), q(d, -r, r), c);
  frame(0.171, 0.004, timber);
  frame(0.144, 0.011, 0x292323);
  const shutter = b.positions.length;
  const rise = 0.213 + 0.032 * sin(u * 71 + s);
  b.panel(q(0.013, 0.15, -0.168), q(0.013, 0.15, 0.168), q(0.16, rise, 0.165), q(0.16, rise, -0.165), p.stripe);
  b.line(q(0.161, rise, -0.168), q(0.161, rise, 0.168), 0.014, timber);
  for (const j of sides) b.line(q(0.02, -0.15, 0.156 * j), q(0.02, 0.16, 0.156 * j), 0.015, 0x917353);
  const barrel = b.positions.length;
  b.beam(q(0.008), q(0.205, 0.012), 0.101 * k, steel, 0.069 * k, 9, true);
  const muzzle = b.positions.length;
  b.beam(q(0.19, 0.009), q(0.252, 0.012), 0.076 * k, 0x787061, 0.086 * k, 9);
  muzzleBore(b, q, 0.252, 0.086, 0.012);
  p.ports.push({ start, shutter, barrel, muzzle, end: b.positions.length, x, y, z, side: s });
}

function gallery(b, p) {
  const { rim, quarter: h, navy, stripe, sloop, spanish, junk } = p;
  const start = p.afterdeck;
  const at = (u, v, s) => {
    const a = rim(mix(start, 1, u), s, h * v);
    a[0] *= 0.924 + 0.076 * v;
    a[2] += 0.148 * v * u;
    return a;
  };
  for (const side of sides) {
    b.sheet(10, 2, (u, v) => at(u, v, side), navy, side > 0);
    for (const [v, c] of [
      [0.06, gold],
      [0.84, stripe],
      [1, gold],
    ])
      b.path(
        Array.from({ length: 11 }, (_, i) => at(i / 10, v, side)),
        0.04,
        c,
      );
    if (sloop) {
      const panel = (u, v) => plus(at(0.024 + 0.952 * u, 0.127 + 0.644 * v, side), side * 0.013, 0, 0);
      b.sheet(10, 1, (u, v) => [...panel(u, v), 0.87, 0xffffff, carvingUV(0.59 * u, v, false)], navy, side > 0);
      for (const u of [0, 1]) b.beam(panel(u, 0), panel(u, 1), 0.023, gold);
    } else {
      const count = spanish ? 7 : junk ? 6 : p.merchant ? 4 : 5;
      for (let i = 0; i < count; i++) {
        const box = (u, v) => plus(at((i + 0.036 + 0.928 * u) / count, v, side), 0.024 * side, 0, 0);
        const glow = 0.63 + 0.31 * cos(i * 2.4 + side * 3);
        b.sheet(
          3,
          1,
          (u, v) => [...box(u, 0.139 + 0.657 * v), glow + 0.22 * (1 - v), 0xffffff, detailUV(junk ? 1 : 0, u, v)],
          navy,
          side > 0,
        );
        b.beam(box(-0.037, 0.106), box(-0.037, 0.837), 0.022, junk ? scarlet : timber, 0.032, 5);
      }
      // The gallery projects beyond the hull on shaped knees.
      const sill = (u) => plus(at(u, 0.128, side), side * 0.068, 0, 0);
      b.path(
        Array.from({ length: 11 }, (_, i) => sill(i / 10)),
        0.043,
        timber,
        5,
      );
      for (let i = 0; i <= count; i++) {
        const u = i / count,
          anchor = sill(u);
        b.beam(plus(anchor, -side * 0.172, -0.37, 0), anchor, 0.034, navy, 0.059, 5);
      }
    }
    const posts = sloop ? 5 : 8,
      rise = sloop ? 0.218 : 0.235;
    b.path(
      Array.from({ length: posts + 1 }, (_, i) => plus(at(i / posts, 1, side), 0, rise, 0)),
      0.033,
      spar,
    );
    for (let i = 0; i < posts; i++) {
      const a = at(i / posts, 1, side);
      b.beam(a, plus(a, 0, rise, 0), 0.03, timber, 0.024);
    }
  }
  const transom = (u, v, d = 0) => plus(lerp(at(1, v, -1), at(1, v, 1), u), 0, 0, d);
  b.sheet(8, 1, (u, v) => transom(u, v), navy);
  b.sheet(
    8,
    1,
    (u, v) => [...lerp(at(0, v, -1), at(0, v, 1), u), 0.78 + 0.2 * v, timber, [u * 0.8, (0.5 + v * 127) / 256]],
    timber,
    true,
  );
  if (!sloop) {
    const sill = lerp(at(0, 0, 1), at(0, 0, -1), 0.5);
    b.block(plus(sill, 0, h * 0.423, -0.024), 0.392, h * 0.85, 0.051, pitch);
    for (const side of sides) {
      const foot = plus(sill, p.B * 0.194 * side, 0, -h * 0.68);
      for (const s of sides) b.beam(plus(foot, 0.164 * s, 0, 0), plus(foot, 0.164 * s, h, h * 0.68), 0.029, spar);
      for (let i = 1; i <= 5; i++) b.block(plus(foot, 0, h * i * 0.2, h * i * 0.136), 0.35, 0.041, 0.097, spar);
    }
  }
  b.sheet(
    10,
    12,
    (u, v) => [
      ...lerp(at(u, 1, -1), at(u, 1, 1), v),
      0.79 + 0.11 * cos(v * pi * 12),
      0xa38160,
      [u * 0.57, (0.5 + v * 127) / 256],
    ],
    0xa38160,
  );
  for (const v of [0, 0.13, 0.91, 1]) b.beam(transom(0, v), transom(1, v), 0.026, v === 0.91 ? gilt : timber);
  if (sloop) return;
  const n = spanish || junk ? 7 : p.merchant ? 3 : 5;
  for (let i = 0; i < n; i++) {
    const atWindow = (u, v) => transom(0.032 + (0.936 * (i + 0.022 + u * 0.956)) / n, 0.149 + v * 0.741, 0.031);
    b.sheet(
      4,
      1,
      (u, v) => [...atWindow(u, v), 1.02 + 0.24 * cos(i * 7.16) - 0.13 * v, 0xffffff, detailUV(junk ? 1 : 0, u, v)],
      navy,
    );
    b.beam(transom(i / n, 0.12, 0.05), transom(i / n, 0.94, 0.05), 0.037, timber, 0.031);
    b.beam(transom(i / n, 0.12, 0.069), transom(i / n, 0.176, 0.069), 0.043, gold, 0.051);
  }
  b.beam(transom(1, 0.12, 0.05), transom(1, 0.95, 0.05), 0.042, timber, 0.031);
  b.beam(transom(0, 1, 0.02), transom(1, 1, 0.02), 0.055, timber);
  const span = at(1, 1, 1)[0];
  const lofted = spanish ? 0.41 : junk ? 0.13 : p.merchant ? 0.16 : p.big ? 0.27 : 0.18;
  const crest = (u, v) =>
    plus(transom(u, 1, 0.038), 0, v * (0.109 + lofted * sin(u * pi) ** 4 + 0.047 * cos(u * tau * 3)), 0.064 * v);
  b.sheet(28, 1, (u, v) => [...crest(u, v), 1, 0xffffff, carvingUV(u * 0.67, v, junk)], navy);
  b.path(
    Array.from({ length: 23 }, (_, i) => crest(i / 22, 1)),
    0.031,
    gold,
  );
  const emblem = plus(crest(0.5, 0.43), 0, 0, 0.078);
  badge(b, emblem, Math.min(span * 0.27, spanish ? 0.265 : p.big ? 0.212 : 0.165), junk);
  for (const side of sides) {
    const a = at(1, 1, side);
    b.beam(a, plus(a, 0, 0.36, 0), 0.026, gold);
    sternLight(b, plus(a, 0, 0.39, 0), p.navy, spanish ? 1.24 : 1);
  }
}

function sternLight(b, a, navy, k) {
  const at = (y) => plus(a, 0, y * k, 0);
  b.beam(at(-0.158), at(-0.096), 0.039 * k, steel, 0.105 * k, 6);
  b.beam(at(-0.096), at(0.082), 0.087 * k, 0xc78549, 0.101 * k, 6);
  b.beam(at(0.082), at(0.167), 0.122 * k, navy, 0.034 * k, 6, true);
  b.beam(at(0.148), at(0.199), 0.038 * k, gold, 0.011 * k, 5);
  for (let i = 0; i < 6; i++) {
    const x = k * sin((i * pi) / 3),
      z = k * cos((i * pi) / 3);
    b.line(plus(at(-0.096), 0.088 * x, 0, 0.088 * z), plus(at(0.082), 0.104 * x, 0, 0.104 * z), 0.009 * k, steel);
  }
  b.beam(at(-0.018), at(-0.003), 0.099 * k, gold, 0.099 * k, 6);
}

function badge(b, origin, r, east) {
  const at = (u, v) => plus(origin, (u - 0.5) * r * 2, (v - 0.5) * r * 2, 0);
  b.sheet(1, 1, (u, v) => [...at(u, v), 1.2, 0xffffff, detailUV(east ? 3 : 2, u, v)], gold);
  const ring = (i, k) => plus(origin, r * k * sin(i), r * k * cos(i), 0.008);
  b.path(
    Array.from({ length: 17 }, (_, i) => ring((i * pi) / 8, 0.97)),
    r * 0.094,
    gold,
    4,
  );
  for (let i = 0; i < 8; i++)
    b.beam(plus(origin, 0, 0, 0.037), ring((i * pi) / 4, i % 2 ? 0.5 : 0.787), r * 0.177, i % 2 ? gold : gilt, 0.003, 4);
  for (const s of sides) {
    const plume = [
      [0.88, 0],
      [1.22, 0.18],
      [1.69, 0.14],
      [1.9, -0.09],
      [1.83, -0.36],
      [1.61, -0.41],
      [1.53, -0.23],
    ];
    b.path(
      plume.map(([x, y]) => plus(origin, x * s * r, y * r, 0.008)),
      r * 0.064,
      gold,
      4,
    );
  }
}

// The loft sews two bolts of canvas into one small atlas. The first carries a
// crescent and an eight-point pilot star. The other is plain for the headsails.
const fabrics = new Map();
// Body, doubled hem, dark yarn and highlight. Both halves of the atlas
// carry the weave, so a jib can be recognised even with its crest furled.
const clothDyes = [
  null,
  [
    [222, 239, 232],
    [157, 202, 211],
    [30, 82, 118],
    [45, 155, 174],
  ],
  [
    [229, 167, 91],
    [196, 115, 60],
    [100, 45, 34],
    [255, 225, 157],
  ],
  [
    [43, 94, 110],
    [27, 66, 91],
    [235, 226, 192],
    [101, 203, 187],
  ],
];
function fabric(enemy, reinforced = false, sailId = 0) {
  const key = (enemy ? 2 : 4 * sailId) + Number(reinforced);
  if (fabrics.has(key)) return fabrics.get(key);
  return complete(weaveCanvas(key, enemy, reinforced, sailId));
}

// The two creases and three stains are sums of a warp and a weft phase.
// Tabulate the warp once for every dye. Keeping double precision here
// preserves even the last byte of the original painted highlights.
let warp;
function warpPhases(n) {
  // Adjacent entries store sine then cosine for one horizontal phase.
  const phases = new Float64Array(n * 10);
  for (let i = 0, k = 0; i < n; i++) {
    const u = (i + 0.5) / n;
    for (const x of [pi * u, pi * 17 * u, 22 * u, 17 * u, 127 * u]) {
      phases[k++] = sin(x);
      phases[k++] = cos(x);
    }
  }
  return phases;
}

function* weaveCanvas(key, enemy, reinforced, sailId) {
  const N = 384,
    data = new Uint8Array(2 * N * N * 4);
  const dyes = clothDyes[sailId];
  const blue = dyes?.[2] ?? (enemy ? [56, 34, 31] : [76, 90, 91]),
    ochre = dyes?.[3] ?? (enemy ? [197, 128, 74] : [157, 120, 75]);
  const linen = dyes?.[0] ?? (enemy ? [147, 57, 43] : [224, 208, 174]);
  const ropeEdge = enemy ? [88, 41, 37] : [144, 121, 90],
    doubleCloth = dyes?.[1] ?? (enemy ? [122, 57, 45] : [201, 182, 151]);
  const phases = (warp ??= warpPhases(N));
  let seed = 169;
  for (let j = 0; j < N; j++) {
    if (j && j % 8 === 0) yield;
    row(j);
  }
  function row(j) {
    const v = (j + 0.5) / N,
      y = (v - 0.48) * 1.944;
    // A and B are the two creases. C and E are sine stains, D a cosine
    // stain running diagonally in the opposite direction.
    const a = pi * 5 * v, b = pi * v, c = sin(v * 15), d = v * 49, e = v * 96;
    const sa = sin(a), ca = cos(a), sb = sin(b), cb = cos(b), sc = sin(c), cc = cos(c),
      sd = sin(d), cd = cos(d), se = sin(e), ce = cos(e);
    for (let i = 0, p = 0; i < N; i++, p += 10) {
      const u = (i + 0.5) / N;
      const edge = Math.min(u, v, 1 - u, 1 - v),
        seam = Math.abs(u * 12 - Math.round(u * 12));
      const corner = Math.min(u, 1 - u) + Math.min(v, 1 - v);
      const patch = Math.max(Math.abs(u - 0.183), Math.abs(v - 0.668) * 1.45);
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const crease = 0.007 * (phases[p] * ca + phases[p + 1] * sa) +
        0.003 * (phases[p + 2] * cb + phases[p + 3] * sb);
      const stain = 0.038 * (phases[p + 4] * cc + phases[p + 5] * sc) +
        0.02 * (phases[p + 6] * sd + phases[p + 7] * cd) +
        0.016 * (phases[p + 8] * ce + phases[p + 9] * se);
      const salt = edge * 11 >= 1 ? 0 : (1 - edge * 11) * (0.121 + 0.076 * cos(u * 83 + v * 77));
      let light =
        0.968 +
        0.112 * (seed / 4294967296 - 0.5) +
        0.018 * ((i + j) % 2) -
        0.039 * cos((u + crease) * 24 * pi) +
        stain -
        salt;
      const reinforcement = corner < 0.167 || patch < 0.046 || edge < 0.023;
      let field = reinforcement ? doubleCloth : linen;
      if (seam < 0.023) light *= 0.72;
      else if (seam < 0.066) light *= 0.92;
      if (seam > 0.071 && seam < 0.1 && j % 6 < 3) light *= 0.68;
      // A swallow's paired wings, a cargo net and alternating tidal crests.
      if (sailId === 1) {
        const wing = Math.abs(v - 0.81 + 0.43 * Math.abs(u - 0.5));
        if (wing < 0.029) field = blue;
        else if (wing < 0.048) field = ochre;
      } else if (sailId === 2) {
        const twill = Math.abs(cos(12 * pi * u) - cos(12 * pi * v));
        if (edge < 0.106) field = twill < 0.23 ? ochre : blue;
        else if (seam < 0.135) field = doubleCloth;
      } else if (sailId === 3) {
        const wave = Math.abs(v - 0.5) - 0.326 - 0.045 * sin(tau * 3 * u);
        if (Math.abs(wave) < 0.024) field = ochre;
        else if (Math.abs(wave - 0.046) < 0.009) field = blue;
      }
      if (edge < 0.006) field = ropeEdge;
      if ((Math.abs(corner - 0.166) < 0.004 || Math.abs(patch - 0.046) < 0.003) && i % 5 < 3) light *= 0.49;
      if (Math.abs(v - 0.802) < 0.019 || Math.abs(v - 0.232) < 0.016) {
        light *= 0.94;
        if (Math.abs(v - 0.799) < 0.003 || Math.abs(v - 0.235) < 0.003) light *= 0.76;
        if (seam < 0.074) light *= 0.66;
      }
      if (reinforced && edge > 0.007 && v > 0.947) {
        field = doubleCloth;
        if (v > 0.961 && v < 0.971) field = blue;
        if (v > 0.973 && v < 0.979) field = ochre;
      }
      let ink = field;
      // The graduated ring surrounds a crescent, leaving the pilot star offset
      // towards the opening. Long cardinal points and short rhumb marks alternate.
      const x = (u - 0.5) * 1.944;
      const radius2 = x * x + y * y;
      if (radius2 < 0.375 ** 2) {
        const r = Math.sqrt(radius2);
        if ((r > 0.323 && r < 0.331) || (r > 0.282 && r < 0.289)) ink = ochre;
        if (r > 0.293 && r < 0.315 && cos(48 * Math.atan2(y, x)) > 0.78) ink = blue;
        if (r > 0.28 && r < 0.375 && Math.min(Math.abs(x), Math.abs(y)) < (0.376 - r) * 0.3) ink = blue;
        if ((x + 0.014) ** 2 + y * y < 0.244 ** 2 && (x - 0.07) ** 2 + (y + 0.037) ** 2 > 0.219 ** 2) ink = blue;
        const X = x - 0.066,
          Y = y + 0.03;
        const A = Math.abs(X),
          D = Math.abs(Y);
        if (Math.max(A, D) + Math.min(A, D) * 4.15 < 0.18 || Math.abs(A - D) * 2.9 + A + D < 0.184)
          ink = X * Y > 0 ? ochre : blue;
        if (A * A + D * D < 0.00082) ink = ochre;
      }
      const at = (j * 2 * N + i) * 4;
      const faded = 0.13 + 0.18 * (seed / 4294967296);
      for (let k = 0; k < 3; k++) {
        const plain = Math.min(255, light * field[k]);
        data[at + k] = ink === field ? plain : Math.min(255, light * mix(ink[k], field[k], faded));
        data[at + 4 * N + k] = plain;
      }
      data[at + 3] = data[at + 4 * N + 3] = 255;
    }
  }
  const map = new Texture3D({ width: N * 2, height: N, data }, { name: 'Tidewake | moon and pilot star' });
  const mat = createLambertMaterial3D({ side: 'double', vertexColors: true, map });
  fabrics.set(key, mat);
  return mat;
}

// Local fittings are cut into the same hull and canvas meshes. In particular
// no new texture is required for any combination of sail grade and home port.
const finishes = [
  // Wales, rubbing strake, sail dye.
  [0x27534e, 0xc65231, 0xc15338],
  [0x553026, 0xe59539, 0xba6126],
  [0x1d4253, 0xb78945, 0x478786],
  [0x42352d, 0xb34a37, 0xbb6337],
  [0x284c42, 0xcd8f42, 0x438274],
  [0x305379, 0xd5ad69, 0xb33a38],
  [0x1f4772, 0x61a2a5, 0x4478ad],
  [0x2d303d, 0xbd4b3c, 0xa84131],
  [0x3c5e71, 0xe4a556, 0x4f95b3],
  [0x284349, 0xd6843d, 0xa04f39],
  [0x3c3b55, 0xcd9d49, 0x63468c],
  [0x783d28, 0xc66f39, 0xa54c30],
];
// Sew along the existing panel grid. Only the vertices on a colour boundary
// need a twin: no colour bleeding across a seam, no extra animated triangles
// or texture per design. Coordinates are measured in cells from the centre.
function dyedSheet(b, p, nx, ny, fn) {
  const stride = nx + 1,
    slots = stride * (ny + 1);
  const lookup = new Int32Array(slots * 2);
  const id = p.livery;
  const small = ny <= 10;
  const ink = p.enemy ? 0x86675b : finishes[id][2];
  function mark(u, v) {
    const x = Math.abs(u),
      y = Math.abs(v),
      r = small ? 3 : 6;
    switch (id) {
      case 0:
        return v >= ny / 2 - 2 || v < -ny / 2 + 1 || (v < 1 - x && v >= -1 - x);
      case 1:
        return x >= nx / 2 - 2 || v >= ny / 2 - 1;
      case 2:
        return Math.abs(x + y - r) < 1 || v >= ny / 2 - 1;
      case 3:
        return y >= ny / 2 - 1 || x + y < r;
      case 4:
        return v >= ny / 2 - 1 || (v >= ny / 2 - 3 && v < ny / 2 - 2);
      case 5:
        return (x < 2 && y < ny / 2 - 1) || (y < 2 && x < ny / 2 - 2);
      case 6:
        return x >= nx / 2 - 1 || (x > nx / 2 - 4 && x < nx / 2 - 3);
      case 7:
        return Math.abs(x - y) < 1 || y > ny / 2 - 1;
      case 8:
        return (v >= x - 3 && v < x - 1) || v >= ny / 2 - 1;
      case 9:
        return Math.abs(u + v) > nx / 2 - 2;
      case 10:
        return Math.abs(x + y - r) < 1 || x + y > nx / 2 + 1;
      case 11:
        return x > nx / 2 - 1 || Math.floor(30 + x + y) % 5 < 2;
    }
  }
  function vertex(i, j, dyed) {
    const k = i + j * stride + (dyed ? slots : 0);
    if (!lookup[k]) {
      const pt = fn(i / nx, j / ny, i, j);
      lookup[k] = b.point(pt, dyed ? ink : 0xffffff, pt[3], pt[5]) + 1;
    }
    return lookup[k] - 1;
  }
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const x = i - nx / 2 + 0.5,
        y = j - ny / 2 + 0.5;
      // Reflect the diagonal with the chevron. Triangle centroids always fall
      // on one side of the cut, including on the secondary 18 x 10 sail grid.
      const mirror = id === 9 ? false : id === 8 ? x > 0 : id === 0 ? x < 0 : id === 7 ? x * y > 0 : x * y < 0;
      const a = mark(x - 1 / 6, y + (mirror ? 1 : -1) / 6),
        c = mark(x + 1 / 6, y + (mirror ? -1 : 1) / 6);
      if (mirror) {
        b.triangle(vertex(i, j, a), vertex(i + 1, j + 1, a), vertex(i, j + 1, a));
        b.triangle(vertex(i, j, c), vertex(i + 1, j, c), vertex(i + 1, j + 1, c));
      } else {
        b.triangle(vertex(i, j, a), vertex(i + 1, j, a), vertex(i, j + 1, a));
        b.triangle(vertex(i + 1, j, c), vertex(i + 1, j + 1, c), vertex(i, j + 1, c));
      }
    }
}

// The three lateen cuts have different yard sweeps, peak height and clew.
// Hoists are anchored above each raised quarterdeck, even on captured hulls.
function localCut(b, p, cloth, slot, k, z, h) {
  const id = p.livery;
  if (slot > 1 || p.eastern) return false;
  const single = p.sloop;
  const reach = p.L * (single ? 0.5 : slot ? 0.334 : 0.267);
  const y = p.H + p.quarter + (single ? 0.83 : 0.88);
  const heel = [0, y, z],
    head = [0, h - 0.13, z];
  if (id === 0 || id === 8) {
    const peak = [-reach * 0.42, h * (id === 0 ? 0.898 : 0.948), z + reach * 0.89];
    const throat = [0, h * (id === 0 ? 0.7 : 0.807), z];
    const clew = [-reach * 0.46, y + 0.18, z + reach];
    b.beam(throat, peak, 0.055, spar, 0.037, 6, true);
    b.beam(heel, clew, 0.062, spar, 0.046, 6, true);
    b.line(head, peak, 0.015);
    b.line(peak, clew, 0.013);
    b.tie(clew, p.rim(slot ? 0.963 : 0.57, -1, 0.23), 0.016);
    cloth.cut(throat, peak, heel, clew, 0.43, k === 1, 'gaff');
    if (id === 0)
      cloth.cut(head, plus(head, -0.04, -0.2, 0.1), plus(throat, 0, 0.15, 0), plus(peak, 0, 0.12, 0), 0.16, false, 'jib');
    return true;
  }
  if (id === 11 && single) {
    // Split, upswept crab claw: both spars meet forward and the outer
    // clews remain separate. The reef travels towards the leading spar.
    const foot = [0, y - 0.13, z - 0.33],
      tip = [0, h - 0.14, z],
      outer = [-1.31, h * 0.75, z + reach * 0.88];
    b.beam(foot, tip, 0.058, spar, 0.039, 7, true);
    b.beam(foot, outer, 0.067, spar, 0.048, 7, true);
    b.line(tip, outer, 0.011);
    b.tie(outer, p.rim(0.93, -1, 0.28), 0.017);
    cloth.cut(tip, outer, foot, lerp(foot, outer, 0.032), 0.46, true, 'gaff');
    return true;
  }
  if ([1, 2, 3, 5, 6, 11].includes(id)) {
    const sweep = id === 3 ? 0.63 : id === 6 ? 0.36 : 0.46;
    const tack = [sweep * reach * 0.39, y + 0.17, z - reach * 0.39];
    const peak = [-sweep * reach * 0.86, h * 0.985, z + reach * 0.86];
    const clew = [-sweep * reach, y + (id === 3 ? 0.69 : id === 1 ? 0.43 : 0.13), z + reach];
    const foot = plus(tack, 0, id === 2 ? -0.42 : -0.073, 0.042);
    b.beam(tack, peak, 0.068, spar, 0.036, 7, true);
    b.line(head, lerp(tack, peak, 0.51), 0.019);
    b.line(head, peak, 0.014);
    b.line(peak, clew, 0.012);
    b.tie(clew, p.rim(slot || single ? 0.93 : 0.56, -1, 0.27), 0.018);
    cloth.cut(tack, peak, foot, clew, 0.52, k === 1, 'gaff');
    return true;
  }
  return false;
}

function localFittings(b, p) {
  const { L, B, H, skin, rim, livery: id } = p;
  const n = [12, 16, 9, 8, 19, 10, 13, 14, 11, 17, 20, 7][id];
  for (const s of sides) {
    // Inlaid chevrons follow the actual hull frames and taper at the stem.
    for (let i = 0; i < n; i++) {
      const point = (u, v) => skin(0.087 + ((i + u) * 0.84) / n, v, s, 0.023);
      b.panel(point(0, 0.63), point(0.46, 0.477), point(0.54, 0.477), point(0.88, 0.63), i % 2 ? p.stripe : gilt);
    }
    if (id === 2 || id === 10 || id === 4) {
      // Stern galleries, alternating shutter and cap colours.
      const low = (u, y) => rim(0.817 + 0.181 * u, s, p.quarter + y, 0.088);
      for (let j = 0; j < 6; j++) {
        const a = j / 6,
          c = (j + 1) / 6;
        b.panel(low(a, -0.34), low(a, -0.035), low(c, -0.035), low(c, -0.34), j % 2 ? p.stripe : p.navy);
        b.beam(low(a, -0.36), low(a, -0.021), 0.018, gilt, 0.014, 5);
      }
      if (id === 2 || id === 10)
        b.beam(low(1, -0.24), plus(low(1, -0.24), s * 0.11, 1.18, 0.37), 0.052, gold, 0.023, 6, true);
    }
    if (id === 7)
      for (const u of [0.15, 0.225, 0.73]) {
        const root = rim(u, s, 0.22, 0.085);
        b.beam(root, plus(root, 0.41 * s, 0.081, 0), 0.082, black, 0.061, 8, true);
        b.beam(plus(root, 0.33 * s, 0.065, 0), plus(root, 0.37 * s, 0.071, 0), 0.074, gold, 0.074, 8);
      }
  }
  if (id !== 11 || !p.sloop) return;
  // The smaller companion hull has its own sheer, keel and gunwale. Deck
  // beams and lashings bridge to the main hull; no extra scene node.
  const X = B * 0.95;
  for (const s of sides)
    b.sheet(
      24,
      6,
      (u, v) => [
        X + s * 0.56 * Math.sin(pi * u) ** 0.72 * (0.15 + 0.85 * Math.sin(v * pi * 0.59)),
        -0.44 + v * (H + 0.39) + 0.48 * (2 * u - 1) ** 4,
        (u - 0.5) * L * 0.96,
        0.73 + 0.27 * v,
        v === 1 ? p.stripe : timber,
      ],
      timber,
      s < 0,
    );
  b.sheet(
    24,
    1,
    (u, v) => [X + (2 * v - 1) * 0.536 * Math.sin(pi * u) ** 0.72, H - 0.05 + 0.48 * (2 * u - 1) ** 4, (u - 0.5) * L * 0.96],
    spar,
  );
  for (const d of [-0.25, -0.15, 0.07, 0.16]) {
    const z = L * d;
    b.beam([X + 0.61, H + 0.11, z], [0, H + 0.11, z], 0.077, timber, 0.072, 6, true);
    for (const a of [X - 0.49, X + 0.49, B * 0.49])
      b.beam([a - 0.14, H + 0.11, z], [a + 0.14, H + 0.11, z], 0.092, rope, 0.09, 6);
  }
  for (const s of sides) {
    const stem = [X, H + 0.42, L * 0.48 * s];
    const peak = plus(stem, 0, 0.54, 0.13 * s);
    b.beam(plus(stem, 0, -0.83, 0), peak, 0.086, timber, 0.069, 7, true);
    b.beam(peak, plus(peak, 0, 0.11, 0), 0.077, gilt, 0.083, 7, true);
    b.line(peak, [X, H + 0.112, L * (s > 0 ? 0.16 : -0.25)], 0.026, rope);
    b.path(
      Array.from({ length: 19 }, (_, i) => [
        X + s * 0.548 * Math.sin((pi * i) / 18) ** 0.72,
        H - 0.04 + 0.48 * ((2 * i) / 18 - 1) ** 4,
        (i / 18 - 0.5) * L * 0.96,
      ]),
      0.043,
      gold,
      4,
    );
  }
  for (let j = 0; j < 7; j++)
    b.block([X - 0.25 - j * 0.13, H + 0.2, -0.048 * L], 0.116, 0.048, 0.465 * L, j % 2 ? spar : timber);
}

// Spin a range of packed vertices from its rest pose. Directions rotate about
// zero, while points use their own mast station (or the stern for the helm).
function swing(out, src, start, end, c, s, pivot = 0, target = pivot) {
  if (s === 0 && c === 1 && pivot === target) {
    if (out !== src) for (let i = start; i < end; i++) out[i] = src[i];
    return;
  }
  for (let i = start; i < end; i += 3) {
    const x = src[i],
      z = src[i + 2] - pivot;
    out[i] = c * x - s * z;
    out[i + 2] = target + s * x + c * z;
  }
}

// All yards, braces and the rudder share one small dynamic mesh. Neither
// steering nor trimming touches the much larger hull and standing rigging.
function runningGear(node, p, spars, masts, canvas, clothRest) {
  const helm = spars.positions.length,
    stern = p.L * (p.eastern ? 0.501 : 0.479);
  rudder(spars, p);
  const geo = yardGeometry(spars);
  addMesh(node, geo, yardMaterial(), 'Helm');
  const pos = geo.getAttribute('position'),
    normal = geo.getAttribute('normal'),
    rest = pos.data.slice(),
    directions = normal.data.slice(),
    cloth = canvas.data.slice();
  pos.dynamic = normal.dynamic = canvas.dynamic = true;
  for (let i = 0; i < masts.length; i++) {
    const next = masts[i + 1];
    masts[i].end = next?.start ?? helm;
    masts[i].to = next?.from ?? cloth.length;
  }
  let lastTrim, lastRudder, lastLean = 0;
  return (angle, rudderAngle, lean) => {
    if (angle === lastTrim && rudderAngle === lastRudder && lean === lastLean) return;
    if (angle !== lastTrim || lean !== lastLean) {
      // Swing only writes X and Z. Undo the previous list before a new
      // brace, including under sail when the ship pool changes hands.
      if (lastLean) {
        for (let i = 1; i < helm; i += 3) {
          pos.data[i] = rest[i];
          normal.data[i] = directions[i];
        }
        canvas.data.set(cloth);
      }
      lastTrim = angle;
      lastLean = lean;
      for (const mast of masts) {
        const delta = angle === undefined ? 0 : angle - mast.rest;
        const c = cos(delta),
          s = sin(delta);
        mast.c = c;
        mast.s = s;
        swing(pos.data, rest, mast.start, mast.end, c, s, mast.z);
        swing(normal.data, directions, mast.start, mast.end, c, s);
        swing(canvas.data, cloth, mast.from, mast.to, c, s);
        leanRig(pos.data, normal.data, mast.start, mast.end, p.H, lean, pos.data, mast.hinge);
        leanRig(null, canvas.data, mast.clothStart, mast.to, p.H, lean, clothRest, mast.hinge);
        // A brace pays out from the turning yard to a fixed deck fitting.
        for (const i of mast.anchors) {
          pos.data[i] = rest[i];
          pos.data[i + 1] = rest[i + 1];
          pos.data[i + 2] = rest[i + 2];
          normal.data[i] = directions[i];
          normal.data[i + 1] = directions[i + 1];
          normal.data[i + 2] = directions[i + 2];
        }
      }
      canvas.touch();
    }
    if (rudderAngle !== lastRudder) {
      lastRudder = rudderAngle;
      const c = cos(rudderAngle * 0.62),
        s = sin(rudderAngle * 0.62);
      swing(pos.data, rest, helm, rest.length, c, s, 0, stern);
      swing(normal.data, directions, helm, rest.length, c, s);
    }
    pos.touch();
    normal.touch();
    geo.invalidateBounds();
  };
}

// Reef each panel in its own frame before turning the whole rig about its mast.
function sailmaker(p) {
  const b = loft(),
    reef = [],
    bend = [],
    phase = [],
    damage = [],
    panels = [];
  const panel = p.livery >= 0 ? (nx, ny, fn) => dyedSheet(b, p, nx, ny, fn) : b.sheet;
  const spars = loft(true),
    masts = [];
  let canvasNormals, clothRest;
  function mast(z, hinge) {
    const joint = { z, start: spars.positions.length, from: b.positions.length, anchors: [], c: 1, s: 0 };
    joint.hinge = hinge;
    joint.clothStart = masts.length ? joint.from : 0;
    masts.push(joint);
    return {
      beam: spars.beam,
      line: spars.line,
      tie(a, d, r) {
        // loft.line interleaves one vertex from each end of the rope.
        const start = spars.positions.length;
        spars.line(a, d, r);
        for (let i = start + 3; i < spars.positions.length; i += 6) joint.anchors.push(i);
      },
    };
  }
  function cut(a, c, d, e, depth, crest = false, style = 'square') {
    // The bowsprit's headsails precede the first mast. Each main yard
    // defines the original sweep in plan, modulo a half turn for gaffs.
    const joint = masts.at(-1);
    if (joint && joint.rest === undefined) joint.rest = Math.atan((c[2] - a[2]) / (c[0] - a[0]));
    const eastern = style === 'batten',
      triangle = style === 'jib';
    const nx = crest ? 36 : 18,
      ny = eastern ? 24 : crest ? 18 : 10;
    panels.push({ nx, ny, jib: triangle });
    const wx = e[0] - d[0],
      wz = e[2] - d[2],
      width = Math.hypot(wx, wz) || 1;
    const dx = wz / width,
      dz = -wx / width;
    panel(
      nx,
      ny,
      (u, v, i, j) => {
        const top = lerp(a, c, u),
          foot = lerp(d, e, u),
          flat = lerp(top, foot, v);
        const fullness = sin(pi * u) ** 0.91;
        const belly = (0.11 * v + 1.19 * sin(pi * (v + 0.058 * sin(v * pi))) ** 0.87) * fullness;
        const seam = (0.018 * sin(u * tau * 12 + v * 0.24) + 0.023 * sin(u * tau * 4 - v * 3)) * sin(v * pi);
        const wrinkle = sin((u - 0.5) * 37 + sin(3 * pi * v)) * 0.023 * ((1 - v) ** 3 + v ** 3);
        const edge = (1 - v) ** 6 + v ** 6;
        const wave = eastern ? 0.055 * sin(pi * ((v * 6) % 1)) : 0;
        const draft = (belly + seam + wave + wrinkle) * depth;
        const drop =
          style === 'square'
            ? v * v * (0.094 * sin(pi * u) + 0.02 * cos(u * 8 * pi))
            : v ** 5 * 0.042 * fullness * cos(u * 10 * pi);
        const scallop = sin(v * pi) * (eastern ? 0.042 * u : style === 'square' ? (0.5 - u) * 0.064 : -0.039 * u);
        const pos = plus(flat, dx * draft + wx * scallop, drop, dz * draft + wz * scallop);
        const gathered = plus(
          top,
          dx * 0.038 * sin(v * 31),
          -0.083 * v - 0.11 * sin(pi * u * 4) ** 2 * v,
          dz * 0.038 * sin(v * 31),
        );
        const fold = triangle ? lerp(a, d, v) : gathered;
        for (let k = 0; k < 3; k++) reef.push(fold[k] - pos[k]);
        bend.push(dx * draft, dz * draft);
        phase.push(tau * (u + v * 0.26) + a[1]);
        damage.push(v ** 6 * (0.65 + 0.35 * sin(17 * i + 3 * a[1])));
        const slat = eastern && j % 4 === 0;
        const shade = (0.733 + 0.263 * sin(v * pi) + 0.037 * cos(u * pi * 24) - 0.126 * edge) * (0.89 + 0.11 * sin(pi * u));
        const tint = slat ? 0xae7d55 : p.junk ? 0xf2d5ac : p.turtle ? 0xd4bd9a : 0xffffff;
        return [
          ...pos,
          shade,
          tint,
          [(0.003 + 0.994 * u + (crest && (p.livery < 0 || p.enemy) ? 0 : 1)) * 0.5, 0.003 + 0.994 * v],
        ];
      },
      bone,
    );
  }
  function finish(node) {
    const geo = b.build(),
      attr = geo.getAttribute('position'),
      pos = attr.data,
      rest = pos.slice();
    attr.dynamic = true;
    canvasNormals = geo.getAttribute('normal');
    clothRest = rest;
    const mesh = addMesh(node, geo, fabric(p.enemy), 'Running canvas');
    const tear = clothDamage(geo, panels);
    let previous = 0;
    return (t, opening, hp, force, wind, mods, sailId, angle, lean) => {
      tear(hp);
      const cloth = mods.includes('canvas');
      const id = !p.enemy && Number.isInteger(sailId) && clothDyes[sailId] ? sailId : 0;
      const key = 2 * id + Number(cloth);
      const furl = 1 - (0.045 + 0.955 * opening) * (0.43 + 0.57 * hp);
      const pressure = (0.26 * force - 0.12 + 0.14 * cos(wind)) * (1 - furl);
      const trimmed = angle === undefined ? pressure : (0.26 * force - 0.12 + 0.14 * cos(wind - angle)) * (1 - furl);
      const headsails = masts[0].from;
      if (previous !== key) {
        previous = key;
        mesh.material = fabric(p.enemy, cloth, id);
      }
      for (let i = 0, k = 0; i < phase.length; i++, k += 3) {
        const blow = (k < headsails ? pressure : trimmed) + 0.049 * sin(t * 3.1 + phase[i]) * (1 - furl);
        pos[k] = rest[k] + reef[k] * furl + bend[2 * i] * blow;
        pos[k + 1] = rest[k + 1] + reef[k + 1] * furl + damage[i] * (1 - hp) * 0.38;
        pos[k + 2] = rest[k + 2] + reef[k + 2] * furl + bend[2 * i + 1] * blow;
      }
      for (const m of masts) {
        swing(pos, pos, m.from, m.to, m.c, m.s, m.z);
        leanRig(pos, null, m.clothStart, m.to, p.H, lean, pos, m.hinge);
      }
      attr.touch();
      mesh.geometry.invalidateBounds();
    };
  }
  return { cut, mast, finish, gear: (node) => runningGear(node, p, spars, masts, canvasNormals, clothRest) };
}

function rig(b, p, cloth) {
  const { L, B, M, H, rim, deck, sloop, turtle, junk, merchant, eastern, big, spanish, navy } = p;
  const stations = sloop
    ? [[0.415, 1]]
    : turtle
      ? [
          [0.32, 0.83],
          [0.666, 1],
        ]
      : junk
        ? [
            [0.138, 0.69],
            [0.373, 1],
            [0.605, 0.91],
            [0.799, 0.65],
          ]
        : big || merchant
          ? [
              [0.228, 0.874],
              [0.53, 1],
              [0.788, 0.73],
            ]
          : [
              [0.283, 0.877],
              [0.625, 1],
            ];
  let previous, flag;
  const jibEnd = [0, deck(0) + 0.96, -0.722 * L];
  if (!eastern) {
    b.beam([0, deck(0.19), -0.31 * L], jibEnd, 0.105, spar, 0.046, 8, true);
    b.line(skinStem(p), jibEnd, 0.023);
    for (const s of sides) b.line(rim(0.127, s, 0.17), jibEnd);
  }
  for (const [slot, [f, k]] of stations.entries()) {
    const z = (f - 0.5) * L,
      h = M * k,
      foot = [0, deck(f), z],
      head = [0, h, z],
      mast = [0, h * 0.938, z];
    const top = h * 0.647;
    if (k === 1) {
      // Separate the two tapered sections above the lookout without a new mesh.
      p.joint = 0.752 * M;
      p.mainZ = z;
      const knuckle = [0, p.joint, z];
      const radius = mix(0.109, 0.034, (p.joint - foot[1]) / (h - foot[1]));
      b.beam(foot, knuckle, 0.109, spar, radius, 9, true);
      b.beam(knuckle, head, radius, spar, 0.034, 9, true);
    } else b.beam(foot, head, 0.109, spar, 0.034, 9, true);
    b.beam(foot, plus(foot, 0, 0.32, 0), 0.156, timber, 0.138, 8);
    for (let j = 0; j < 4; j++) {
      const y = 0.418 + 0.039 * j;
      b.beam(plus(foot, 0, y, 0), plus(foot, 0, y + 0.039, 0), 0.123, rope, 0.118, 7);
    }
    for (const y of [foot[1] + 0.275, top - 0.2, top, h - 0.21]) {
      const a = [0, y, z],
        r = y > top ? 0.056 : 0.103;
      b.beam(a, plus(a, 0, 0.064, 0), r, navy, r, 8);
    }
    b.oval(head, 0.066, 0.097, 0.066, gold, 6, 4);
    if (k === 1) flag = head;
    if (previous) b.line(previous, mast, 0.017);
    previous = mast;
    if (!eastern) {
      b.beam([0, top - 0.187, z], [0, top, z], 0.119, timber, 0.304, 10, true);
      b.beam([0, top, z], [0, top + 0.049, z], 0.316, gold, 0.316, 10, true);
    }
    for (const s of sides) {
      const a = [0.127 * s, top, z];
      const root = (u) => {
        const station = f - 0.022 + u * 0.104;
        const high = station > p.afterdeck;
        return rim(station, s, (high ? p.quarter : 0) + 0.155, 0.069);
      };
      for (let i = 0; i < 4; i++) {
        b.line(root(i / 3), plus(a, 0, 0, 0.18 * (i / 3 - 0.5)), 0.016);
        const anchor = root(i / 3);
        b.beam(plus(anchor, 0, -0.18, 0), anchor, 0.036, pitch, 0.037, 4);
        b.beam(plus(anchor, -s * 0.02, 0, 0), plus(anchor, s * 0.037, 0, 0), 0.063, gold, 0.055, 6, true);
        b.line(plus(anchor, s * 0.002, 0.05, 0), plus(anchor, -s * 0.057, 0.226, 0), 0.022, pitch);
      }
      if (!eastern)
        for (let i = 1; i <= 14; i++) {
          const q = i * 0.056;
          b.line(lerp(root(0), plus(a, 0, 0, -0.09), q), lerp(root(1), plus(a, 0, 0, 0.09), q), 0.009);
        }
      b.line(a, mast, 0.014);
      const stay = Math.min(0.98, f + 0.193);
      const anchor = rim(stay, s, 0.225 + (stay > p.afterdeck ? p.quarter : 0));
      if (k === 1) {
        p.stays.push({ start: b.positions.length, foot: anchor, side: s });
        for (let i = 0; i < 4; i++) b.line(lerp(mast, anchor, i / 4), lerp(mast, anchor, (i + 1) / 4), 0.02);
      } else b.line(mast, anchor, 0.012);
    }
    if (slot === 0 && !eastern && ![2, 3, 11].includes(p.livery)) {
      const peak = plus(mast, 0, -0.21, -0.088);
      b.line(peak, jibEnd, 0.022);
      b.line([0, top, z], rim(0, 1, 0.19), 0.017);
      const tack = lerp(peak, jibEnd, 0.95);
      const clew = [0.46, H + 0.86, z - 0.39];
      b.line(clew, rim(0.25, 1, 0.14), 0.014);
      if (p.livery === 0) {
        // Three overlapping headsails ahead of the two pairs of gaff sails.
        for (let i = 0; i < 3; i++) {
          const a = plus(peak, 0.017 * i, -0.12 - i * 0.48, 0.03 * i);
          const c = lerp(tack, clew, i * 0.31);
          const e = lerp(tack, clew, 0.36 + 0.32 * i);
          b.line(a, c, 0.011);
          cloth.cut(a, plus(a, 0, -0.13, 0.044), c, e, 0.16, false, 'jib');
        }
      } else cloth.cut(lerp(peak, jibEnd, 0.055), plus(peak, 0, -0.28, 0.036), tack, clew, 0.45, false, 'jib');
    }
    const moving = cloth.mast(z, k === 1 ? p.joint : 0);
    if (p.livery >= 0 && localCut(moving, p, cloth, slot, k, z, h)) continue;
    if (sloop || (!eastern && slot === 2)) {
      const dx = sloop ? -2.19 : -1.13,
        dz = sloop ? 3.8 : 2.95;
      const heel = [0, sloop ? H + p.quarter + 0.87 : deck(0.96) + p.quarter + 0.68, z];
      const throat = [0, sloop ? h * 0.773 : heel[1] - 0.18, z];
      const peak = plus(throat, dx * 0.84, h * 0.933 - throat[1], dz * 0.84);
      const clew = plus(heel, dx, 0.26, dz);
      const start = sloop ? throat : plus(throat, -dx * 0.42, 0, -dz * 0.42);
      moving.beam(start, peak, 0.059, spar, 0.044, 7, true);
      moving.beam(heel, clew, 0.065, spar, 0.048, 7, true);
      moving.line(peak, head);
      moving.line(peak, clew, 0.011);
      moving.line(head, clew, 0.013);
      moving.tie(clew, rim(0.94, 1, 0.16), 0.016);
      cloth.cut(start, peak, heel, clew, 0.57, sloop, 'gaff');
      if (sloop)
        cloth.cut(
          plus(head, 0, -0.31, 0),
          plus(head, -0.064, -0.32, 0.083),
          plus(throat, 0, 0.083, 0),
          plus(peak, 0.1, 0.03, -0.27),
          0.11,
          false,
          'jib',
        );
    } else if (eastern) {
      const w = B * (k === 1 ? 1.05 : 0.79),
        y0 = H + (turtle ? 1.22 : 1.07) + (junk && slot === 3 ? 1.65 : 0);
      const trim = junk ? [0.15, 0.06, 0.2, 0.26][slot] : 0.23;
      const yard = (x, y) => [x * w, y, z + x * w * trim];
      const a = yard(-0.38, h * (junk && slot === 3 ? 0.816 : 0.76)),
        c = yard(0.43, h * 0.94);
      const d = yard(-0.42, y0),
        e = yard(0.58, y0 + 0.67);
      moving.beam(a, c, 0.052, timber, 0.042, 6);
      moving.line(c, head, 0.02);
      cloth.cut(a, c, d, e, 0.47, k === 1, 'batten');
    } else {
      const levels = big ? 3 : 2;
      const limit = H + 0.83;
      const pitch = h * 0.918 - limit;
      const steps = big ? [0, 0.46, 0.78, 1] : [0, 0.571, 1];
      for (let i = 0; i < levels; i++) {
        const w = (merchant ? B * 1.22 : B * 1.58) * k * (1 - 0.226 * i);
        const y = limit + pitch * steps[i + 1],
          base = limit + pitch * steps[i] + 0.194;
        const yard = (u, v, w0) => [w0 * u, v, z + 0.27 * w0 * u - 0.125];
        const a = yard(-0.455, y, w),
          c = yard(0.455, y, w),
          d = yard(-0.503, base, w),
          e = yard(0.503, base, w);
        moving.beam(yard(-0.52, y, w), yard(0.52, y, w), 0.052, spar, 0.052, 7, true);
        for (const s of sides) {
          moving.line(yard(s * 0.485, y, w), [0, Math.min(h, y + 1.08), z], 0.014);
          moving.tie(yard(s * 0.477, y, w), rim(Math.min(0.98, f + 0.19), s, 0.2), 0.012);
        }
        cloth.cut(a, c, d, e, 0.162 * w, k === 1 && i === 0);
      }
    }
  }
  return flag;
}
const skinStem = (p) => p.skin(0, 0.26, 1);

// Paint the device on the cloth independently of the animated grid.
const flags = new Map();
function bunting({ kind, enemy, spanish, junk, turtle, sloop, merchant, big, ensign: navy }) {
  const key = enemy ? 'raider' : kind;
  if (flags.has(key)) return flags.get(key);
  const width = 128,
    height = 64,
    data = new Uint8Array(width * height * 4);
  const flax = 0xe6cea3,
    red = 0x873c36,
    ochre = 0xd2a662;
  for (let j = 0; j < height; j++)
    for (let i = 0; i < width; i++) {
      const u = (i + 0.5) / width,
        v = (j + 0.5) / height;
      const x = Math.abs(u - 0.24) * 2,
        y = Math.abs(v - 0.5),
        edge = y > 0.452;
      const star = x + 4 * y < 0.4 || 4 * x + y < 0.4 || 2.25 * Math.abs(x - y) + x + y < 0.314;
      let dye;
      if (enemy) dye = x + y < 0.26 ? ochre : u < 0.55 ? scarlet : navy;
      else if (spanish) dye = Math.abs(Math.abs(u - 0.5) - y) < 0.078 ? red : flax;
      else if (junk) dye = edge || Math.hypot(x, y) < 0.29 ? ochre : u < 0.073 ? red : navy;
      else if (turtle) dye = (u * 4) % 1 < 0.224 ? gold : navy;
      else if (sloop) dye = edge || star ? ochre : navy;
      else if (merchant) dye = y < 0.055 || u < 0.089 ? flax : navy;
      else if (big) dye = u < 0.5 === v < 0.5 ? red : navy;
      else dye = u + 0.43 * v < 0.619 ? navy : u + 0.43 * v < 0.79 ? flax : red;
      const weave = 0.975 + 0.028 * cos(i * 1.4) * sin(j * 0.84) - 0.18 * (u < 0.026 || y > 0.48);
      const k = (j * width + i) * 4;
      data[k] = (dye >> 16) * weave;
      data[k + 1] = ((dye >> 8) & 255) * weave;
      data[k + 2] = (dye & 255) * weave;
      data[k + 3] = 255;
    }
  const map = new Texture3D({ width, height, data }, { name: 'Tidewake | ' + key + ' ensign' });
  const mat = createLambertMaterial3D({ side: 'double', vertexColors: true, map });
  flags.set(key, mat);
  return mat;
}

// Only this small grid and the running canvas change every frame.
function pennant(node, head, p) {
  const b = loft(),
    n = 18,
    rows = 6;
  const { sloop, spanish, big, junk, turtle, merchant } = p;
  const len = sloop ? 1.54 : big ? 2.14 : junk ? 2 : 1.76,
    height = big ? 0.73 : junk ? 0.64 : sloop ? 0.436 : 0.525;
  const notch = spanish ? 0 : junk ? 0.29 : sloop ? 0.228 : 0.156;
  const taper = merchant || turtle ? 0.7 : sloop ? 0.36 : 0;
  b.sheet(
    n,
    rows,
    (u, v) => [0, -v * height, u * len, 0.88 + 0.127 * sin(13 * u - v), 0xffffff, [0.004 + 0.992 * u, 0.008 + 0.984 * v]],
    0xffffff,
  );
  const geo = b.build(),
    attr = geo.getAttribute('position');
  attr.dynamic = true;
  const m = addMesh(node, geo, bunting(p), 'Ensign');
  m.setPosition(...head);
  let lastLean = 0;
  return (t, wind, force, lean) => {
    if (lean !== lastLean) {
      flagHead(m, head, p.H, lean, p.joint);
      lastLean = lean;
    }
    m.setRotation(0, pi - wind, 0);
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= n; i++) {
        const u = i / n,
          v = j / rows,
          k = 3 * (j * (n + 1) + i);
        const wave = u * 9 - t * (5 + 4 * force);
        attr.data[k] = u * (0.148 * sin(wave - v * 0.73) + 0.036 * sin(2 * wave + v * 2));
        attr.data[k + 1] = -0.048 - height * (v + u * taper * (0.5 - v)) + u * (0.069 * cos(wave + v) - 0.139 * (1 - force));
        attr.data[k + 2] = len * u - notch * u ** 5 * Math.abs(sin(pi * v * (junk ? 2 : 1)));
      }
    attr.touch();
    geo.invalidateBounds();
  };
}

const paint = createLambertMaterial3D({ side: 'double', vertexColors: true });
function addMesh(parent, geometry, material, name) {
  const m = new Mesh3D(geometry, material);
  m.name = name;
  m.castShadow = true;
  parent.addChild(m);
  return m;
}

function complete(parts) {
  let step;
  do step = parts.next(); while (!step.done);
  return step.value;
}

export function createShip(kind = 'brig', enemy = false, livery = -1) {
  return complete(buildShip(kind, enemy, livery));
}

// Yield between work units without changing geometry, material keys or noise order.
export function* buildShip(kind, enemy = false, livery = -1) {
  if (enemy && !fabrics.has(2)) {
    yield* weaveCanvas(2, true, false, 0);
    yield;
  }
  const p = mould(kind, enemy);
  p.livery = Number.isInteger(livery) && finishes[livery] ? livery : -1;
  if (p.livery >= 0) {
    p.stripe = finishes[p.livery][1];
    if (!enemy) p.navy = finishes[p.livery][0];
  }
  const node = new Object3D(),
    b = loft(true),
    cloth = sailmaker(p);
  node.name = 'Tidewake | ' + kind + (enemy ? ' raider' : '');
  p.ports = [];
  p.stays = [];
  hull(b, p);
  yield;
  deckWork(b, p);
  yield;
  if (p.livery >= 0) localFittings(b, p);
  const rigStart = b.positions.length;
  const head = rig(b, p, cloth);
  yield;
  const body = addMesh(node, yardGeometry(b), yardMaterial(), 'Hull, spars and standing rigging');
  const stress = createRigStress(body.geometry, p, rigStart);
  yield;
  const sail = cloth.finish(node);
  yield;
  const flag = pennant(node, head, p);
  const gear = cloth.gear(node),
    row = p.turtle ? oars(node, p) : null,
    refit = outfitting(node, p);
  function update(
    t,
    { sail: opening = 1, sailHp = 1, speed = 0, rudder = 0, windAngle = 0.85, mods = [], sailId = 0, sailAngle, systems } = {},
  ) {
    const force = clamp(Math.abs(speed) * 0.085);
    const trim = Number.isFinite(sailAngle) ? Math.max(-pi / 3, Math.min(pi / 3, sailAngle)) : undefined;
    const lean = stress(systems, windAngle);
    gear(trim, rudder, lean);
    sail(t, clamp(opening), clamp(sailHp), force, windAngle, mods, sailId, trim, lean);
    flag(t, windAngle, force, lean);
    if (row) row(t, force);
    refit(mods, lean, systems);
  }
  update(0);
  return { node, update };
}

// Deck figures use a common height in world space, with a braced stance
// and bent arms in three poses: trimming, watching the horizon, steering.
function sailor(b, [x, y, z], turn, coat, pose, complexion = 0xc17a50) {
  const c = cos(turn),
    s = sin(turn),
    watch = pose === 1,
    helm = pose === 2;
  const pt = (a, h, d) => [x + c * a + s * d, y + h, z - s * a + c * d];
  const ink = 0x172f49,
    red = 0xb4382a,
    hair = 0x2f211f,
    leather = 0x36231e;
  const lean = helm ? -0.046 : watch ? -0.026 : -0.016;
  // Shared rings keep the silhouettes continuous from sole to knee and chin to crown.
  function rings(n, rows) {
    let prev;
    for (const [h, d, w, r, col, a = 0] of rows) {
      const start = b.positions.length / 3;
      for (let i = 0; i < n; i++) {
        const t = (tau * i) / n,
          j = (i + 1) % n;
        b.point(pt(a + w * sin(t), h, d - r * cos(t)), typeof col === 'function' ? col(i) : col);
        if (prev !== undefined) b.quad(prev + i, start + i, start + j, prev + j);
      }
      prev = start;
    }
  }
  const trim = watch ? ink : gilt;
  rings(8, [
    [0.268, 0, 0.082, 0.059, coat],
    [0.35, 0, 0.055, 0.04, coat],
    [0.433, lean * 0.68, 0.069, 0.052, coat],
    [0.48, lean, 0.077, 0.042, coat],
    [0.507, lean, 0.036, 0.03, coat],
  ]);
  rings(8, [
    [0.327, 0, 0.063, 0.046, red],
    [0.354, -0.001, 0.058, 0.044, red],
  ]);
  b.panel(pt(-0.013, 0.332, -0.047), pt(-0.013, 0.35, -0.047), pt(0.013, 0.35, -0.047), pt(0.013, 0.332, -0.047), gilt);
  b.beam(pt(0, 0.49, lean), pt(0, 0.555, lean - 0.007), 0.022, complexion, 0.018, 5);
  b.beam(pt(0, 0.499, lean), pt(0, 0.522, lean - 0.003), 0.055, red, 0.03, 6, true);
  for (const side of sides) {
    const foot = side * (helm ? 0.035 : 0.047),
      a = side * 0.075,
      k = side * 0.059;
    rings(5, [
      [0, foot - 0.021, 0.027, 0.054, leather, a],
      [0.021, foot - 0.021, 0.027, 0.054, leather, a],
      [0.045, foot, 0.022, 0.023, leather, a],
      [0.114, foot * 0.64 - 0.021, 0.029, 0.03, leather, k],
      [0.129, foot * 0.59 - 0.025, 0.032, 0.031, 0x805034, k],
    ]);
    rings(5, [
      [0.125, foot * 0.59 - 0.025, 0.029, 0.029, ink, k],
      [0.167, foot * 0.49 - 0.038, 0.029, 0.031, ink, k],
      [0.292, 0, 0.034, 0.034, ink, side * 0.027],
    ]);
    // Contrast lapels on both the navy coat and the lookout’s linen shirt.
    b.panel(
      pt(side * 0.021, 0.492, lean - 0.042),
      pt(side * 0.044, 0.483, lean - 0.036),
      pt(side * 0.012, 0.428, lean * 0.68 - 0.053),
      pt(0, 0.421, lean * 0.64 - 0.054),
      trim,
    );
    const shoulder = pt(side * 0.061, 0.478, lean);
    const elbow = helm
      ? pt(side * 0.118, 0.389, -0.111)
      : watch
        ? pt(side * 0.096, 0.461, -0.134)
        : pt(side * 0.104, 0.372, side * 0.063 - 0.025);
    // Reach over the wheel rim, then curl the fingers around its forward edge.
    const grip = helm
      ? pt(side * 0.135, 0.46, -0.218)
      : watch
        ? pt(0.01, 0.569, side > 0 ? -0.126 : -0.197)
        : side > 0
          ? pt(0.058, 0.346, -0.042)
          : pt(-0.063, 0.346, -0.198);
    const wrist = lerp(elbow, grip, 0.76),
      cuff = lerp(elbow, grip, 0.64);
    b.beam(shoulder, lerp(shoulder, elbow, 1.08), 0.029, coat, 0.022, 5, true);
    b.beam(lerp(elbow, grip, -0.07), cuff, 0.023, coat, 0.017, 4, true);
    b.beam(cuff, wrist, 0.021, trim, 0.019, 4, true);
    b.beam(wrist, lerp(elbow, grip, 1.09), 0.014, complexion, 0.019, 4, true);
    if (helm) b.beam(grip, pt(side * 0.121, 0.446, -0.241), 0.018, complexion, 0.012, 4, true);
  }
  // One 79 mm head in a 616 mm figure. Hair wraps around the back of the jaw.
  const d = lean - 0.009,
    face = (i) => (i >= 2 && i <= 6 ? hair : complexion);
  rings(8, [
    [0.537, d - 0.009, 0.019, 0.022, complexion],
    [0.558, d, 0.03, 0.035, face],
    [0.587, d, 0.032, 0.035, face],
  ]);
  for (const side of sides) b.line(pt(side * 0.005, 0.575, d - 0.035), pt(side * 0.019, 0.576, d - 0.029), 0.002, hair);
  b.beam(pt(0, 0.573, d - 0.032), pt(0, 0.56, d - 0.04), 0.003, complexion, 0.006, 4, true);
  if (helm) {
    b.beam(pt(0, 0.586, d), pt(0, 0.593, d), 0.056, ink, 0.063, 8, true);
    b.beam(pt(0, 0.593, d), pt(0, 0.616, d), 0.042, ink, 0.035, 8, true);
  } else {
    rings(8, [
      [0.583, d, 0.033, 0.036, red],
      [0.597, d, 0.035, 0.038, red],
      [0.608, d + 0.005, 0.029, 0.031, hair],
      [0.616, d + 0.005, 0.001, 0.001, hair],
    ]);
    b.panel(
      pt(-0.004, 0.597, d + 0.034),
      pt(0.011, 0.585, d + 0.034),
      pt(0.027, 0.545, d + 0.083),
      pt(0.008, 0.553, d + 0.072),
      red,
    );
  }
  if (watch) {
    const glass = (z) => pt(0.01, 0.575, z);
    b.beam(glass(d - 0.034), glass(-0.247), 0.009, gold, 0.016, 5, true);
    b.beam(glass(-0.221), glass(-0.252), 0.018, gilt, 0.019, 5, true);
    b.beam(glass(-0.252), glass(-0.255), 0.015, ink, 0.015, 5, true);
  } else if (!helm) {
    b.sheet(
      8,
      3,
      (u, v) => {
        const r = 0.008 * cos(v * tau);
        return pt(-0.063 + (0.041 + r) * sin(u * tau), 0.26 + (0.086 + r) * cos(u * tau), -0.198 + 0.008 * sin(v * tau));
      },
      0xa77543,
    );
  }
}

function deckWork(b, p) {
  const { L, B, deck, rim, H, quarter, turtle, junk, sloop, navy, enemy } = p;
  if (turtle) {
    dragon(b, p);
    return;
  }
  const center = (u, x = 0, y = 0) => [x, deck(u) + 0.031 + y, (u - 0.5) * L];
  const watch = 0.307;
  sailor(b, center(watch, B * 0.215), -0.42, bone, 1);
  sailor(b, center(0.556, -B * 0.206), 0.87, enemy ? scarlet : navy, 0, 0x9b5436);
  const wheel = center(0.88, 0, quarter + 0.351);
  b.beam(plus(wheel, 0, -0.39, 0), wheel, 0.054, timber);
  const spoke = (a) => plus(wheel, 0.178 * sin(a), 0.178 * cos(a), 0);
  for (let i = 0; i < 12; i++) {
    const a = (i * pi) / 6;
    b.beam(spoke(a), spoke(a + pi / 6), 0.017, timber);
    if (i % 3 !== 0) b.line(wheel, plus(wheel, 0.224 * sin(a), 0.224 * cos(a), 0), 0.012, gold);
  }
  b.beam(plus(wheel, 0, 0, -0.08), plus(wheel, 0, 0, 0.07), 0.042, gold, 0.061, 6, true);
  sailor(b, plus(wheel, 0, -0.325, 0.22), 0, enemy ? scarlet : navy, 2, 0xe1a578);
  const hatch = center(sloop ? 0.645 : 0.437, 0, 0.026);
  b.block(hatch, B * 0.33, 0.082, 0.725, timber);
  b.block(plus(hatch, 0, 0.047, 0), B * 0.297, 0.03, 0.644, pitch);
  for (let i = -3; i <= 3; i++) {
    b.block(plus(hatch, i * 0.042 * B, 0.079, 0), 0.034, 0.036, 0.654, spar);
    b.block(plus(hatch, 0, 0.08, i * 0.098), B * 0.297, 0.036, 0.032, spar);
  }
  // Oak casks under the rail and amber hoops on the capstan.
  const barrel = (a) => {
    const at = (y) => plus(a, 0, y, 0);
    b.beam(a, at(0.19), 0.119, timber, 0.149, 9);
    b.beam(at(0.19), at(0.354), 0.149, spar, 0.122, 9, true);
    for (const y of [0.053, 0.261]) b.beam(at(y), at(y + 0.039), 0.145, steel, 0.145, 9);
  };
  for (const s of sides) {
    barrel(center(0.683, B * 0.235 * s));
    if ((p.merchant || junk) && s === 1) for (let i = 0; i < 3; i++) barrel(center(0.315 + 0.046 * i, -0.22 * B));
    const point = rim(0.162, s, 0.128, 0.045);
    b.line(point, plus(point, 0.141 * s, -0.394, 0.069), 0.024);
    const crown = plus(point, 0.175 * s, -0.713, 0.127);
    b.beam(crown, point, 0.04, steel, 0.032);
    b.beam(plus(point, 0, -0.124, -0.219), plus(point, 0, -0.124, 0.22), 0.029, spar);
    for (const sign of sides) {
      const el = plus(crown, 0.063 * s, 0.092, sign * 0.183);
      b.beam(crown, el, 0.036, steel, 0.041);
      b.beam(el, plus(el, 0, 0.123, sign * 0.066), 0.059, steel, 0.005);
    }
  }
  const winch = center(0.206);
  b.beam(winch, plus(winch, 0, 0.274, 0), 0.134, timber, 0.102, 8);
  b.beam(plus(winch, 0, 0.274, 0), plus(winch, 0, 0.347, 0), 0.183, gold, 0.164, 9, true);
  b.beam(plus(winch, -0.374, 0.302, 0), plus(winch, 0.374, 0.302, 0), 0.029, pitch);
  if (junk) pavilion(b, p);
  else swift(b, p);
}

// A carved swift rises from the knee of the stem. Each feather sweeps
// aft from the breast with a raised quill and a narrow gilded edge.
function swift(b, p) {
  const k = p.big ? 1.33 : p.sloop ? 0.948 : 1.08;
  const origin = p.rim(0, 1, 0.167);
  const at = (x, y, z) => plus(origin, x * k, y * k, z * k);
  b.beam(at(0, -0.236, 0.04), at(0, -0.034, -0.244), 0.071 * k, timber, 0.099 * k, 7);
  const back = [
    [0.299, -0.044, 0.008, 0.018],
    [0.07, -0.013, 0.124, 0.092],
    [-0.183, 0.005, 0.142, 0.131],
    [-0.309, 0.055, 0.108, 0.111],
    [-0.364, 0.173, 0.079, 0.084],
    [-0.459, 0.179, 0.068, 0.066],
    [-0.528, 0.163, 0.024, 0.031],
  ];
  b.sheet(
    10,
    back.length - 1,
    (u, v, i, j) => {
      const [z, y, w, h] = back[j],
        angle = u * tau;
      return [
        ...at(w * sin(angle), y + h * cos(angle), z),
        0.94 + 0.19 * cos(angle),
        j > 3 ? 0xc5ad84 : cos(angle) > 0.18 ? p.navy : gold,
      ];
    },
    gold,
  );
  b.beam(at(0, 0.157, -0.497), at(0, 0.114, -0.698), 0.044 * k, gold, 0.004 * k, 6);
  for (const s of sides) {
    b.oval(at(s * 0.068, 0.189, -0.434), 0.016 * k, 0.012 * k, 0.021 * k, pitch, 5, 3);
    for (let j = 0; j < 5; j++) {
      const tip = 0.251 + 0.108 * j;
      b.sheet(
        4,
        2,
        (u, v) => {
          const sweep = sin(u * pi),
            w = (1 - u * u) * v;
          const x = s * (0.084 + 0.23 * u + 0.077 * sweep - 0.026 * j * u);
          const y = 0.077 - j * 0.038 + 0.235 * u + 0.068 * sweep - 0.059 * w;
          const z = -0.224 + u * tip + 0.032 * j + 0.082 * w;
          return [...at(x, y, z), v === 0.5 ? 1.27 : 0.85, j === 0 || v === 0 ? gilt : gold];
        },
        gold,
      );
    }
    b.path(
      [
        [0.051, -0.153, -0.094],
        [0.118, -0.127, -0.131],
        [0.171, -0.045, -0.114],
        [0.163, 0.044, -0.062],
        [0.125, 0.066, 0.044],
        [0.121, 0.046, 0.087],
      ].map(([x, y, z]) => at(s * x, y, z)),
      0.018 * k,
      gold,
      4,
    );
  }
}

function pavilion(b, p) {
  const y = p.deck(0.88) + p.quarter,
    z = 0.399 * p.L;
  for (const s of sides)
    for (const f of sides) {
      const a = [s * 1.45, y - 0.166, z + f * 0.834];
      b.beam(a, plus(a, 0, 1.05, 0), 0.064, scarlet, 0.052, 7);
      b.beam(plus(a, 0, 0.793, 0), plus(a, -s * 0.283, 1.012, 0), 0.033, scarlet);
      const lamp = (h) => plus(a, s * 0.166, h, f * 0.118);
      b.line(lamp(0.52), lamp(1.17), 0.009, pitch);
      b.oval(lamp(0.72), 0.122, 0.159, 0.122, 0xbd472a, 8, 4);
      for (const h of [0.56, 0.853]) b.beam(lamp(h), lamp(h + 0.031), 0.079, gold, 0.079, 7, true);
      b.beam(lamp(0.568), lamp(0.384), 0.014, gold, 0.031, 5);
      if (s === 1) b.beam(plus(a, 0, 0.98, 0), plus(a, -2.9, 0.98, 0), 0.07, scarlet, 0.07, 6);
    }
  for (const s of sides) {
    const roof = (u, v) => [
      (u - 0.5) * (3.21 + v * 0.73),
      y + 1.495 - 0.536 * v ** 0.7 + v * 0.36 * (2 * u - 1) ** 4,
      z + s * 1.26 * v,
    ];
    b.sheet(32, 6, (u, v, i) => [...roof(u, v), i % 2 ? 0.71 : 1.11], 0x234846, s > 0);
    b.path(
      Array.from({ length: 15 }, (_, i) => roof(i / 14, 1)),
      0.044,
      gold,
    );
    b.path(
      Array.from({ length: 8 }, (_, i) => roof(1, i / 7)),
      0.052,
      scarlet,
    );
    b.path(
      Array.from({ length: 8 }, (_, i) => roof(0, i / 7)),
      0.052,
      scarlet,
    );
  }
  b.beam([-1.69, y + 1.495, z], [1.69, y + 1.495, z], 0.071, gold);
}

function dragon(b, p) {
  const { L, B, deck, rim, navy } = p;
  function shield(u, v) {
    const f = 0.058 + 0.868 * u;
    const point = lerp(rim(f, -1), rim(f, 1), v);
    point[0] *= 0.979;
    point[1] += 0.148 + 0.79 * (1 - (2 * v - 1) ** 2) * (0.7 + 0.3 * sin(pi * u));
    return point;
  }
  for (let i = 0; i < 16; i++) {
    b.sheet(
      2,
      14,
      (u, v, _, j) => [
        ...shield((i + u) / 16, v),
        0.69 + 0.33 * u,
        j === 7 || i === 7 ? timber : i % 2 ? 0x416460 : 0x365457,
        plankUV(v * 0.85, u, i),
      ],
      navy,
    );
    if (i % 2 === 0)
      b.path(
        Array.from({ length: 15 }, (_, j) => shield(i / 16, j / 14)),
        0.025,
        gold,
      );
    for (let j = 1; j <= 9; j++) {
      if (j === 5 || i === 7) continue;
      const a = shield((i + 0.5) / 16, j / 10);
      b.beam(a, plus(a, (j - 5) * 0.027, 0.216, 0), 0.056, steel, 0.003, 4);
    }
  }
  for (const s of sides) {
    b.sheet(16, 1, (u, v) => lerp(shield(u, (s + 1) / 2), rim(0.058 + 0.868 * u, s), v), timber);
    b.sheet(
      14,
      1,
      (u, v) => [
        ...lerp(shield((s + 1) / 2, u), lerp(rim(s < 0 ? 0.058 : 0.926, -1), rim(s < 0 ? 0.058 : 0.926, 1), u), v),
        0.91,
        navy,
        [u * 0.78, (0.5 + v * 127) / 256],
      ],
      navy,
    );
    b.path(
      Array.from({ length: 15 }, (_, j) => shield((s + 1) / 2, j / 14)),
      0.041,
      spar,
      4,
    );
  }
  // Bronze-scaled head enclosing the forward gun. The two jaws and
  // pierced nostrils frame the muzzle, leaving the iron visible inside.
  const snout = [0, 2.39, -0.585 * L],
    jade = 0x314840,
    bronze = 0x837154;
  b.beam([0, 1.32, -0.42 * L], plus(snout, 0, 0, 0.28), 0.445, navy, 0.292, 9);
  for (let i = 0; i < 4; i++) {
    const a = plus(snout, 0, -0.18 - i * 0.171, 0.41 + i * 0.231);
    b.beam(a, plus(a, 0, 0.057, -0.092), 0.338 + i * 0.029, i === 0 ? bronze : jade, 0.351 + i * 0.029, 9);
  }
  const head = [
    [0.471, -0.098, 0.274, 0.202],
    [0.24, 0.042, 0.315, 0.253],
    [0, 0.056, 0.334, 0.225],
    [-0.188, 0.024, 0.308, 0.175],
    [-0.338, -0.014, 0.217, 0.126],
    [-0.591, -0.016, 0.216, 0.091],
    [-0.697, 0.01, 0.194, 0.114],
    [-0.759, -0.041, 0.132, 0.063],
  ];
  b.sheet(
    12,
    head.length - 1,
    (u, v, i, j) => {
      const [z, y, w, h] = head[j],
        a = u * tau;
      return [...plus(snout, w * sin(a), y + h * cos(a), z), 0.87 + 0.22 * cos(a), j === 6 ? bronze : jade];
    },
    jade,
  );
  b.beam(plus(snout, 0, -0.183, -0.093), plus(snout, 0, -0.183, -0.672), 0.185, pitch, 0.107, 9, true);
  b.beam(plus(snout, 0, -0.183, -0.598), plus(snout, 0, -0.183, -0.712), 0.125, steel, 0.126, 9);
  b.beam(plus(snout, 0, -0.232, 0.092), plus(snout, 0, -0.298, -0.672), 0.184, jade, 0.075, 9, true);
  for (const s of sides) {
    const at = (x, y, z) => plus(snout, s * x, y, z);
    b.oval(at(0.269, 0.046, -0.193), 0.061, 0.046, 0.07, 0xc49254, 7, 4);
    b.oval(at(0.306, 0.052, -0.221), 0.026, 0.032, 0.024, black, 5, 3);
    b.oval(at(0.156, 0.051, -0.687), 0.038, 0.037, 0.045, pitch, 5, 3);
    const horn = at(0.183, 0.194, 0.04),
      tip = at(0.316, 0.403, 0.444);
    b.beam(horn, tip, 0.091, bronze, 0.056, 6);
    b.beam(tip, at(0.363, 0.426, 0.79), 0.056, gold, 0.003);
    b.beam(at(0.287, 0.353, 0.349), at(0.246, 0.571, 0.417), 0.059, bronze, 0.004);
    b.beam(at(0.183, 0.066, -0.343), at(0.319, 0.152, -0.091), 0.031, bronze, 0.061);
    b.beam(at(0.319, 0.152, -0.091), at(0.384, 0.273, 0.18), 0.063, bronze, 0.003);
    for (let i = 0; i < 5; i++) {
      const z = 0.039 * i,
        y = 0.08 - i * 0.072;
      b.beam(at(0.248, y, -0.135), at(0.426, y + 0.025, 0.174 + z), 0.081, i % 2 ? bronze : navy, 0.043);
      b.beam(at(0.426, y + 0.025, 0.174 + z), at(0.405, y + 0.14, 0.397 + z), 0.044, gold, 0.004);
    }
    for (const z of [-0.359, -0.55]) b.beam(at(0.141, -0.079, z), at(0.138, -0.211, z + 0.026), 0.036, gilt, 0.005);
    b.path(
      [
        [0.115, -0.061, -0.72],
        [0.233, -0.127, -0.563],
        [0.327, -0.064, -0.431],
        [0.423, -0.025, -0.234],
        [0.55, -0.056, -0.007],
        [0.601, -0.176, 0.169],
        [0.577, -0.231, 0.282],
        [0.504, -0.236, 0.341],
      ].map((a) => at(...a)),
      0.022,
      gold,
    );
    b.path(
      [
        [0.237, -0.168, -0.073],
        [0.19, -0.27, -0.231],
        [0.123, -0.311, -0.539],
        [0.062, -0.27, -0.68],
      ].map((a) => at(...a)),
      0.029,
      bronze,
    );
  }
  sailor(b, [0, deck(0.972) + 0.02, L * 0.481], 0, navy, 1);
}

function rudder(b, p) {
  b.beam([0, -0.44, 0], [0, p.H * 0.94, 0], 0.072, pitch);
  // A tapered heel, brass pintles and a rounded trailing edge.
  const foil = (s, u, v) => {
    const y = -0.5 + v * 1.32;
    return [s * (0.052 - u * 0.026), y, -0.01 + 0.25 * v + 0.392 * u * (1 - 0.86 * v ** 3)];
  };
  for (const s of sides) b.sheet(2, 9, (u, v) => [...foil(s, u, v), 1, timber, plankUV(v * 0.52, u, 2)], timber, s > 0);
  b.sheet(1, 9, (u, v) => foil(u * 2 - 1, 1, v), pitch);
  for (const v of [0.343, 0.624, 0.91]) {
    const a = foil(0, 0, v),
      end = foil(0, 1, v);
    b.block(lerp(a, end, 0.5), 0.116, 0.042, end[2] - a[2] + 0.013, gold);
    b.beam(plus(a, 0, 0, -0.25), a, 0.053, steel, 0.053);
  }
}

function oars(node, p) {
  const b = loft(),
    pivots = [];
  for (const s of sides)
    for (let i = 0; i < 9; i++) {
      const a = p.skin(0.161 + 0.083 * i, 0.427, s);
      const d = plus(a, 1.334 * s, -0.55, 0.409),
        e = plus(d, 0.466 * s, -0.21, 0.114);
      const start = b.positions.length;
      b.beam(a, d, 0.047, spar, 0.036);
      b.beam(d, e, 0.089, timber, 0.126, 5, true);
      pivots.push({ start, end: b.positions.length, a });
    }
  const geo = b.build(),
    attr = geo.getAttribute('position'),
    base = attr.data.slice();
  attr.dynamic = true;
  addMesh(node, geo, paint, 'Sweeps');
  return (t, force) => {
    const stroke = 0.35 + force * 0.65;
    for (const { start, end, a } of pivots) {
      const phase = t * 3.62 + a[2] * 0.093;
      const dz = 0.63 * sin(phase) * stroke,
        dy = 0.225 * cos(phase) * stroke;
      for (let i = start; i < end; i += 3) {
        const k = Math.abs(base[i] - a[0]) * 0.57;
        attr.data[i + 1] = base[i + 1] + dy * k;
        attr.data[i + 2] = base[i + 2] + dz * k;
      }
    }
    attr.touch();
    geo.invalidateBounds();
  };
}

function outfitting(node, p) {
  const built = new Map();
  let deckGuns;
  function fit(mod) {
    const b = loft(true),
      { skin, rim, B, L, M, deck, quarter } = p;
    if (mod === 'armor') {
      for (const s of sides)
        for (let i = 0; i < 16; i++) {
          const at = (u, v) => skin(0.12 + (0.76 * (i + 0.03 + 0.94 * u)) / 16, 0.099 + 0.269 * v, s, 0.071);
          b.sheet(2, 1, (u, v) => [...at(u, v), 0.7 + u * 0.42], 0x456477, s > 0);
          b.beam(at(0, 1), at(1, 1), 0.023, gold);
          b.beam(at(0, 0), at(0, 1), 0.018, steel);
        }
    } else if (mod === 'heavy') {
      const ports = [];
      for (const s of sides)
        for (let i = 0; i < 3; i++) {
          const a = rim(0.293 + i * 0.153, s, 0.26);
          const start = b.positions.length;
          const q = (d, h, w) => plus(a, s * d, h, w);
          b.block(q(-0.127, -0.122, 0), 0.521, 0.314, 0.334, timber);
          const barrel = b.positions.length;
          b.beam(q(-0.47, 0, 0), q(0.412, 0.04, 0), 0.183, steel, 0.115, 9, true);
          const muzzle = b.positions.length;
          b.beam(q(0.392, 0.04, 0), q(0.489, 0.04, 0), 0.135, gold, 0.135, 9);
          muzzleBore(b, q, 0.489, 0.135, 0.04);
          ports.push({ start, barrel, muzzle, end: b.positions.length, x: a[0], y: a[1], z: a[2], side: s });
        }
      const mesh = addMesh(node, yardGeometry(b), yardMaterial(), 'Refit | heavy');
      deckGuns = batteryStress(mesh.geometry, ports);
      return mesh;
    } else if (mod === 'lookout') {
      const z = L * ((p.sloop ? 0.415 : p.junk ? 0.373 : p.turtle ? 0.666 : p.big || p.merchant ? 0.53 : 0.625) - 0.5);
      const y = M * 0.675;
      b.beam([0, y - 0.295, z], [0, y, z], 0.209, timber, 0.508, 12, true);
      b.beam([0, y, z], [0, y + 0.147, z], 0.511, p.navy, 0.528, 12);
      b.beam([0, y + 0.148, z], [0, y + 0.199, z], 0.529, gold, 0.534, 12);
      sailor(b, [0.245, y + 0.012, z], 0.154, bone, 1);
    } else if (mod === 'hold') {
      for (const s of sides)
        for (let i = 0; i < 2; i++) {
          if (p.turtle && i === 1) continue;
          const u = p.turtle ? 0.977 : 0.614 + 0.058 * i;
          const a = [s * B * (p.turtle ? 0.209 : 0.127), deck(u) + 0.219, (u - 0.5) * L];
          b.block(a, 0.362, 0.384, 0.353, 0x76523a);
          for (const h of [-0.132, 0.132]) b.block(plus(a, h, 0, 0), 0.033, 0.401, 0.366, timber);
          for (const h of [-0.11, 0.11]) b.block(plus(a, 0, 0, h), 0.397, 0.395, 0.024, rope);
          b.line(plus(a, -0.174, 0.202, -0.17), plus(a, 0.174, 0.202, 0.17), 0.02, spar);
        }
    } else if (mod === 'pump') {
      const a = plus(rim(0.599, 1), -0.32, p.turtle ? 0.54 : 0, 0);
      b.beam(a, plus(a, 0, 0.592, 0), 0.087, steel, 0.101, 7, true);
      b.beam(plus(a, -0.131, 0.61, 0), plus(a, 0.349, 0.533, 0), 0.04, gold);
    } else if (mod === 'chart' || mod === 'clinic') {
      const a = plus(rim(0.943, -1), 0.258, quarter + 0.121, 0);
      b.beam(a, plus(a, 0, 0.877, 0), 0.02, spar);
      b.block(plus(a, 0.187, 0.656, 0), 0.377, 0.311, 0.027, mod === 'chart' ? p.navy : bone);
      b.oval(plus(a, 0.187, 0.656, 0), 0.099, 0.106, 0.049, mod === 'chart' ? gold : 0x1a8680);
    } else return;
    return addMesh(node, yardGeometry(b), yardMaterial(), 'Refit | ' + mod);
  }
  return (mods, lean, systems) => {
    for (const mod of mods) if (mod !== 'canvas' && !built.has(mod)) built.set(mod, fit(mod));
    deckGuns?.(systems);
    for (const [key, m] of built) if (m) m.visible = mods.includes(key);
    const lookout = built.get('lookout');
    if (lookout?.visible) {
      lookout.setRotation(0, 0, lean);
      lookout.setPosition(p.H * sin(lean), p.H * (1 - cos(lean)), 0);
    }
  };
}

// One set of shared surface maps for all hulls. Four rows of dry planks,
// one of wet planking, one continuous length of spar stock, then hemp, brass,
// iron and neutral cloth. Texture rows run in the direction of the grain.
const plankUV = (u, v, row, damp = false) => [
  u + 0.213 * row + 0.094 * cos(row * 19),
  ((damp ? 4 : row % 4) * 32 + v * 31 + 0.5) / 256,
];
// Existing loft coordinates use the first 256 rows. Reserve another 256
// for relief work, glass and lacquer so the ship still draws as one hull.
const carvingUV = (u, v, east) => [u, (260 + (east ? 64 : 0) + v * 56) / 256];
const detailUV = (tile, u, v) => [(tile * 128 + 3 + 122 * u) / 512, (387 + 122 * v) / 256];
export function yardGeometry(b) {
  const g = b.build(),
    uv = g.getAttribute('uv');
  for (let i = 1; i < uv.data.length; i += 2) uv.data[i] *= 0.5;
  return g;
}
function adorn(ink, relief, finish, x, y, grain) {
  const i = y * 512 + x,
    k = i * 4;
  const tile = x >> 7,
    u = ((x % 128) + 0.5) / 128,
    v = ((y % 128) + 0.5) / 128;
  const X = u * 2 - 1,
    Y = v * 2 - 1,
    r = Math.hypot(X, Y);
  let base = 0x213948,
    z = 0.1,
    rough = 178,
    metal = 0,
    light = 1;
  if (y < 384) {
    const east = y >= 320,
      t = ((y % 64) + 0.5) / 64;
    const a = ((x + 0.5) * tau) / 128;
    const curl = Math.abs(t - 0.5 - 0.26 * sin(a));
    const leaf = Math.abs(t - 0.5 - 0.19 * sin(a * 2)) + 0.13 * Math.abs(cos(a));
    const rim = Math.abs(t - 0.5);
    const knot = Math.abs(Math.hypot(X, (t - 0.5) * 0.65) - 0.088);
    base = east ? 0x225148 : 0x203649;
    const line = east
      ? Math.min(
          Math.abs(Math.abs(X) - 0.45) + Math.max(0, rim - 0.29),
          Math.abs(rim - 0.266) + Math.max(0, Math.abs(X) - 0.48),
          Math.abs(Math.abs(X) + rim * 1.34 - 0.341),
        )
      : Math.min(curl, leaf - 0.104, knot + 0.011);
    if (rim > 0.373 || line < 0.038) {
      base = east ? 0xbd9b63 : 0xc0a470;
      z = 0.6;
      rough = 133;
      metal = 113;
      light = 0.87 + 0.27 * sin(a * 2) + 0.17 * cos(34 * t);
    } else if (line < 0.079) {
      z = -0.26;
      light = 0.52;
    }
  } else if (tile < 2) {
    const east = tile === 1;
    const top = east ? 0.9 : 0.7 + 0.218 * Math.sqrt(Math.max(0, 1 - X * X));
    const edge = Math.min(0.89 - Math.abs(X), v - 0.077, top - v);
    const lattice = east
      ? Math.min(Math.abs(((u * 4) % 1) - 0.5), Math.abs(((v * 4) % 1) - 0.5)) < 0.086
      : Math.min(Math.abs((u * 3) % 1), Math.abs(((u * 3) % 1) - 1)) < 0.052 ||
        Math.abs(v - 0.401) < 0.021 ||
        Math.abs(v - 0.696) < 0.021;
    base = east ? 0x562d25 : 0x213343;
    if (edge > 0.042 && !lattice) {
      const glow = 0.12 + 0.85 * (1 - v) ** 1.7 + 0.14 * sin(13 * u) * sin(9 * v);
      const warmth = clamp((glow - 0.1) * 1.72);
      base = (Math.round(99 + 113 * warmth) << 16) | (Math.round(117 + 39 * warmth) << 8) | Math.round(128 - 40 * warmth);
      light = 0.54 + 0.67 * glow;
      z = -0.22;
      rough = 67;
      metal = 28;
    } else if (edge > -0.004 && edge < 0.041) {
      base = 0xb19970;
      metal = 123;
      rough = 119;
      z = 0.68;
    } else if (edge > 0) {
      base = 0x40332a;
      z = 0.39;
    }
  } else {
    const east = tile === 3;
    const a = Math.atan2(Y, X),
      s = Math.sin((east ? 6 : 4) * a);
    const rim = Math.abs(r - 0.79),
      hub = Math.abs(r - 0.253);
    const spoke = east ? Math.abs(r - 0.48 - 0.147 * s) : r * (1 + 0.73 * Math.abs(s));
    base = east ? 0x673933 : 0x243545;
    if (rim < 0.047 || hub < 0.034 || r < 0.126 || (east ? spoke < 0.073 : spoke < 0.356 + 0.29 * Math.abs(cos(4 * a)))) {
      base = 0xc2a16b;
      metal = 115;
      rough = 109;
      z = 0.77;
      light = 0.95 + 0.21 * sin(a * 8);
    } else if (rim < 0.09 || hub < 0.07) {
      light = 0.55;
      z = -0.26;
    }
    if (r > 0.955) base = 0x292625;
  }
  light *= 0.973 + 0.065 * grain + 0.034 * sin(x * 0.26 + y * 0.71);
  ink[k] = Math.min(255, (base >> 16) * light);
  ink[k + 1] = Math.min(255, ((base >> 8) & 255) * light);
  ink[k + 2] = Math.min(255, (base & 255) * light);
  ink[k + 3] = 255;
  relief[i] = z + 0.068 * grain;
  finish[k] = 255;
  finish[k + 1] = rough;
  finish[k + 2] = metal;
  finish[k + 3] = 255;
}
let varnish;
function yardMaterial() {
  if (varnish) return varnish;
  const width = 512,
    height = 512;
  const albedo = new Uint8Array(width * height * 4),
    finish = albedo.slice(),
    normal = albedo.slice();
  const relief = new Float32Array(width * height);
  let seed = 1729;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const i = y * width + x,
        off = i * 4;
      const grain = random() - 0.5,
        a = (tau * x) / width,
        row = y >> 5;
      if (y >= 256) {
        adorn(albedo, relief, finish, x, y, grain);
        continue;
      }
      let value = 255,
        rough = 204,
        metal = 0,
        h = 0;
      if (y < 192) {
        const v = ((y % 32) + 0.5) / 32;
        const bend = 1.63 * sin(a * 2 + row * 8) + 0.37 * cos(a * 5 + y * 0.17) + 0.14 * sin(a * 19);
        const knotX = (x - 81 - 53 * row) / 21,
          knotY = (v - 0.54) * 3;
        const radius = knotX * knotX + knotY * knotY;
        const ring = radius < 3 ? sin(radius * 12) * (1 - radius / 3) : 0;
        const fiber = y + bend + ring + 1.2 * knotY * Math.exp(-radius);
        const grainLine = 0.44 * sin(fiber * 2.8) + 0.29 * cos(fiber * 5.2 + a * 2) + 0.26 * sin(fiber * 0.84 + a * 3);
        const pegX = (x + 69 * row) % 256;
        const peg = Math.hypot(Math.abs(pegX - 128) - 5, Math.abs(v - 0.5) * 32 - 8);
        const crack = Math.min(v, 1 - v) * 32;
        const joint = Math.abs(pegX - 128 + (v - 0.5) * (row % 2 ? 3 : -3));
        const seam = row < 5 && (crack < 1 || joint < 1.1);
        const fastener = row < 5 && peg < 1.94;
        const salt = Math.max(
          0,
          0.36 * sin(3 * a + y * 0.061) + 0.19 * cos(8 * a + y * 0.17) + 0.27 * sin(y * 0.33 + a) - 0.29,
        );
        const sawn = row < 5 ? (pegX < 128 ? -1 : 1) * (7 + 4 * sin(a * 2 + row)) : 0;
        value = 217 + sawn + grainLine * 28 + grain * 29 + 18 * sin(a + row * 7) + ring * 20 + salt * 41;
        h = grainLine * 0.105 + grain * 0.088;
        rough = (row === 4 ? 97 + salt * 62 : 178) - grainLine * 29 + grain * 23;
        if (seam) {
          value = 109;
          h = -0.48;
          rough = 229;
        } else if (fastener) {
          value = peg < 1.22 ? 184 : 99;
          h = peg < 1.22 ? 0.17 : -0.24;
          metal = 141;
          rough = 123;
        } else if (row < 5 && Math.min(crack, joint) < 2.25) {
          h = 0.16;
          value += 12;
        } else if (row < 5 && crack < 3.9) value -= 19;
      } else if (y < 208) {
        const twist = sin(32 * a + y * 0.52);
        value = 194 + twist * 43 + grain * 27;
        h = twist * 0.6 + grain * 0.2;
        rough = 220;
      } else if (y < 240) {
        const brass = y < 224;
        const patina = sin(a * 8 + y * 0.33) * cos(a * 17 - y * 0.65);
        value = 236 + patina * 18 + grain * 24;
        h = grain * 0.068 + patina * 0.031;
        rough = (brass ? 146 : 168) + grain * 42 + patina * 27;
        metal = brass ? 146 : 121;
      }
      relief[i] = h;
      albedo[off] = albedo[off + 1] = albedo[off + 2] = Math.round(clamp(value / 255) * 255);
      finish[off] = 255;
      finish[off + 1] = rough;
      finish[off + 2] = metal;
      albedo[off + 3] = finish[off + 3] = 255;
    }
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const du = relief[y * width + ((x + width - 1) % width)] - relief[y * width + ((x + 1) % width)];
      const dv = relief[Math.max(i - width, 0)] - relief[Math.min(i + width, relief.length - 1)];
      const k = 127 / Math.hypot(du, dv, 1);
      normal[i * 4] = 128 + k * du;
      normal[i * 4 + 1] = 128 + k * dv;
      normal[i * 4 + 2] = 128 + k;
      normal[i * 4 + 3] = 255;
    }
  const layer = (name, data, colorSpace = 'linear') =>
    new Texture3D({ width, height, data }, { name, anisotropy: 4, colorSpace });
  varnish = createStandardMaterial3D({
    side: 'double',
    vertexColors: true,
    map: layer('Oak strakes and hemp', albedo, 'srgb'),
    normalMap: layer('Countersunk pegs, seams and rope lay', normal),
    normalScale: 0.74,
    metallicRoughnessMap: layer('Tar, iron and burnished brass', finish),
    roughness: 1,
    metallic: 1,
    environmentIntensity: 0.81,
  });
  return varnish;
}

// Shipwright's finishing work. Rail returns follow the counter, and a
// pair of brass lamps is carried on the aftermost stanchions of the sloop.
function joinery(b, p) {
  const { skin, rim, sloop, B, L, deck, quarter } = p;
  const transom = (u, h, z = 0.034) => plus(lerp(skin(1, h, -1), skin(1, h, 1), u), 0, 0, z);
  const span = p.merchant ? 0.49 : 1;
  for (const s of sides) {
    const sidePoint = (h) => plus(skin(1, h, s), 0, 0, 0.028);
    b.path([0, 0.25, 0.49, 0.68, 0.91, 1].map(sidePoint), 0.055, timber, 5);
    b.path(
      [0.23, 0.51, 0.818, 1].map((h) => plus(sidePoint(h), s * 0.026, 0, 0.046)),
      0.018,
      gold,
      4,
    );
    const origin = transom(0.5 + s * (p.big ? 0.399 : 0.221), p.big ? 0.295 : 0.527, 0.041);
    b.beam(origin, plus(origin, 0, 0, 0.066), 0.086 * span, gold, 0.083 * span, 9);
    b.beam(plus(origin, 0, 0, 0.065), plus(origin, 0, 0, 0.074), 0.067 * span, steel, 0.067 * span, 8, true);
    b.line(plus(origin, -0.051 * span, 0, 0.078), plus(origin, 0.051 * span, 0, 0.078), 0.007, gold);
    // Knees support the overhang at either quarter. Taper each heel to
    // the transom and pick out only its outer arris with a narrow gilt line.
    const knee = (q, h, d) => transom(0.5 + s * q, h, d * span);
    const foot = knee(0.31, 0.18, 0.054);
    const elbow = knee(0.414, 0.53, 0.103);
    const head = knee(0.445, 0.948, 0.162);
    b.beam(foot, elbow, 0.027 * span, timber, 0.053 * span, 5);
    b.beam(elbow, head, 0.053 * span, timber, 0.076 * span, 5);
    b.path([plus(foot, 0, 0, 0.024 * span), plus(elbow, 0, 0, 0.05 * span),
      plus(head, 0, 0, 0.07 * span)], 0.011 * span, gilt, 3);
    b.beam(head, knee(0.445, 0.954, 0.014), 0.078 * span, gold, 0.065 * span, 5, true);
    const coilX = B * 0.245 * s;
    for (let i = 0; i < 2; i++) {
      const r = 0.091 + 0.036 * i;
      b.path(
        Array.from({ length: 12 }, (_, j) => {
          const a = (j * tau) / 11;
          return [coilX + r * sin(a), deck(0.463) + 0.045 + 0.006 * i, -L * 0.037 + r * cos(a) * 1.35];
        }),
        0.018,
        0xb4864d,
        3,
      );
    }
    // Folding steps down to the boat, clear of the after gun port.
    if (!p.merchant) for (const u of [0.851, 0.895]) b.line(skin(u, 0.29, s, 0.054), skin(u, 0.912, s, 0.054), 0.021, rope);
    if (!p.merchant)
      for (let i = 0; i < 4; i++) {
        const h = 0.326 + i * 0.159;
        b.beam(skin(0.849, h, s, 0.064), skin(0.897, h, s, 0.064), 0.031, timber, 0.031, 4, true);
      }
    if (!sloop) continue;
    const rail = plus(rim(1, s, quarter), 0, 0, 0.148);
    b.beam(rail, plus(rail, 0, 0.333, 0), 0.035, timber, 0.027);
    sternLight(b, plus(rail, 0, 0.356, 0), p.navy, 1);
  }
  for (const h of [0.198, 0.324, 0.725, 0.937]) {
    const c = h < 0.3 ? pitch : gold;
    b.beam(transom(0, h), transom(1, h), 0.027, c, 0.027, 6);
  }
  if (!sloop) return;
  const aft = (u) => plus(lerp(rim(1, -1, quarter), rim(1, 1, quarter), u), 0, 0.162 + 0.055 * (2 * u - 1) ** 2, 0.148);
  b.path(
    Array.from({ length: 9 }, (_, i) => aft(i / 8)),
    0.032,
    spar,
    5,
  );
  for (let i = 1; i < 8; i++) {
    const a = aft(i / 8);
    b.beam(plus(a, 0, -0.181, 0), a, 0.019, timber, 0.016, 4);
  }
  const middle = plus(aft(0.5), 0, -0.306, 0.046);
  badge(b, middle, 0.141, false);
}
function sternFrames(b, p) {
  const { skin, rim, turtle } = p;
  for (const end of [0, 1]) {
    const edge = (u, h, d) => plus(lerp(skin(end, h, -1), skin(end, h, 1), u), 0, 0, d * (end ? 1 : -1));
    for (const h of [0.21, 0.362, 0.721, 0.938]) b.beam(edge(0, h, 0.03), edge(1, h, 0.03), 0.036, h > 0.72 ? gold : timber);
    for (const u of [0, 0.175, 0.825, 1]) {
      b.path(
        [0.054, 0.527, 0.942, 1].map((h) => edge(u, h, 0.052)),
        0.047,
        timber,
        5,
      );
    }
    const high = turtle ? 0.18 : 0.282;
    b.beam(rim(end, -1, high), rim(end, 1, high), 0.038, spar);
    for (let i = 0; i <= 6; i++) {
      const start = edge(i / 6, 1, 0);
      b.beam(start, plus(start, 0, high, 0), 0.029, timber);
    }
    if (!turtle && !end)
      for (const u of [0.276, 0.724]) {
        // Painted wake curling over a single scupper on each bow board.
        const at = (d) => edge(u, 0.543, d);
        const sign = u < 0.5 ? -1 : 1;
        b.beam(at(0.005), at(0.046), 0.123, gold, 0.104, 9, true);
        b.beam(at(0.046), at(0.052), 0.079, black, 0.079, 9, true);
        b.path(
          [
            [0.258, 0.191],
            [0.051, 0.186],
            [-0.1, 0.125],
            [-0.166, -0.012],
            [-0.15, -0.124],
            [-0.061, -0.147],
          ].map(([x, y]) => plus(at(0.058), sign * x, y, 0)),
          0.027,
          scarlet,
          4,
        );
      }
  }
}
