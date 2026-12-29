// Fixed scenery only. Stone and metal go into the strand's two existing
// builders. The wet masonry uses the same relief map as the island cliffs.
const { cos, sin, PI } = Math;
const tar = 0x30222a,
  oak = 0x834323,
  brass = 0xffc36a,
  bronze = 0xb86a32,
  verdigris = 0x298279;

// Unequal cut corners, a pale bevel and a darker foot. Derive each nick
// from the stone's position so the shoreline's random sequence is untouched.
function stoneBlock(b, x, y, z, w, h, d, paint, light = 1) {
  const edge = Math.min(w, h, d) * 0.14;
  const corners = [[-1, -1], [-1, 1], [1, 1], [1, -1]];
  const corner = (i, j) => {
    const [u, v] = corners[(i >> 1) % 4];
    const cut = edge * (1.2 + 0.73 * cos(37 * x + 11 * z + (i % 8) * 7));
    const bevel = j === 2 ? edge * 0.68 : 0;
    const alongX = (i + (i >> 1)) % 2 === 0;
    const a = x + u * (w / 2 - bevel - (alongX ? cut : 0));
    const c = z + v * (d / 2 - bevel - (alongX ? 0 : cut));
    const t = y + (j === 0 ? 0 : j === 1 ? h - edge : h);
    return [a, t, c, light * [0.53, 0.93, 1.28][j], paint, [(a - 0.43 * c) * 0.6, (t + 0.7 * c) * 0.55]];
  };
  // Eight cut edges and a repeated seam vertex on each of three rings.
  const ring = b.sheet(8, 2, (_, __, i, j) => corner(i, j), paint) + 2 * 9;
  for (let i = 1; i < 7; i++) b.triangle(ring, ring + i, ring + i + 1);
}

// Beyond the walking ellipse, give the landmark a waterline, not a shelf.
// The steps face the cache. Their gaps reveal the darker foot at low water.
export function landing(land, props, port, cache, stone, sand, spray, leaf) {
  const timber = [5, 6, 15, 22, 25, 26, 27].includes(port);
  const eroded = [8, 9, 10, 17, 23].includes(port);
  const stair = Math.round(cache.x);
  stoneBlock(land, 0, -1.2, -18.73, 12.68, 2.064, 7.73, stone, 0.7);
  for (let i = -6; i <= 6; i++) {
    const gap = Math.abs(i - stair) <= 1;
    const worn = eroded && (i + port) % 3 === 0;
    const z = -14.98 + 0.09 * cos(4 * i + port);
    if (gap) {
      for (let j = 0; j < 4; j++)
        stoneBlock(land, i, -0.58, z + 0.34 * j, 0.984, 1.42 - 0.219 * j, 0.57, j % 2 ? sand : stone);
      continue;
    }
    stoneBlock(land, i, -0.47, z, 0.987, worn ? 1.04 : 1.17, 0.86, stone);
    stoneBlock(land, i, worn ? 0.54 : 0.68, z, 1, 0.2, 1.02, sand, 0.78 + 0.12 * sin(i * 33));
    if (worn || i % 3 === 0) spray(i, 0.7, z + 0.25, 0.88, 0.53, 0.53 * i, 5, leaf);
    if (eroded && i % 2 === 0) {
      for (let j = 0; j < 1 + ((i + 6) % 3); j++)
        stoneBlock(land, i + 0.08 * j, 0.82 + 0.29 * j, z, 0.81 - 0.09 * j, 0.3, 0.57, sand);
    }
  }
  // Broken springers and inset stone piers articulate the existing
  // four blind arches without touching the shared harbour icon.
  if (port === 10) {
    for (let j = 0; j < 5; j++) {
      const x = (j - 2) * 2.35;
      const height = [1.8, 1.74, 3.6, 2.55, 2.3][j];
      const n = Math.ceil(height / 0.51);
      for (let i = 0; i < n; i++) {
        const h = height / n;
        stoneBlock(land, x, 0.86 + i * h, -15.88, 0.47, h - 0.015, 0.46, i % 4 ? sand : stone);
      }
      stoneBlock(land, x, height + 0.85, -15.88, 0.65, 0.27, 0.64, sand);
      spray(x, 0.81, -15.45, 1.54, 0.4 + 0.42 * sin(1 + j) ** 2, j * 0.84, 5, leaf);
    }
  }
  if (timber) {
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const x = side * (2.2 + 1.75 * i);
        props.beam([x, -0.4, -14.13], [x, 1.36, -14.13], 0.14, oak, 0.115, 7, true);
        props.beam([x, 1.19, -14.13], [x, 1.27, -14.13], 0.133, brass, 0.13, 7);
        if (i > 0)
          props.path([[x, 1.2, -14.13], [x - side * 0.87, 0.91, -14.03], [x - side * 1.75, 1.2, -14.13]], 0.042, oak);
      }
    }
  } else {
    for (const side of [-1, 1]) {
      const x = 5.63 * side;
      for (let i = 0; i < 3; i++)
        stoneBlock(land, x, 0.79 + i * 0.28, -15.28, i === 1 ? 0.57 : 0.76, 0.31, i === 1 ? 0.57 : 0.76, sand);
      if (!eroded) props.oval([x, 1.77, -15.28], 0.2, 0.21, 0.2, bronze);
    }
  }
}

// Bronze strap hinges follow the camber of the wooden staves. All fittings
// stay inside the original collision circle and the clasp still submerges.
export function tideChest(b, x, y, z, port) {
  const paint = [verdigris, 0x992d20, 0x295271, 0x9b4922][port % 4];
  const pt = (a, h, c) => [x + a, y + h, z + c];
  b.block(pt(0, 0.21, 0), 1.12, 0.45, 0.72, tar);
  for (let j = 0; j < 3; j++) {
    b.block(pt(0, 0.066 + j * 0.132, 0), 1.14, 0.119, 0.753, j % 2 ? oak : 0xa35b2a);
  }
  const lid = (u, r, a) => pt(u, 0.427 + r * sin(a), r * cos(a));
  for (let j = 0; j < 9; j++) {
    const a = (j * PI) / 9,
      c = ((j + 1) * PI) / 9;
    b.panel(lid(-0.577, 0.368, a), lid(0.577, 0.368, a), lid(0.577, 0.368, c), lid(-0.577, 0.368, c), j % 2 ? 0xb8602e : oak);
  }
  b.block(pt(0, 0.403, 0), 1.153, 0.059, 0.775, paint);
  b.block(pt(0, 0.047, 0), 1.153, 0.06, 0.775, bronze);
  for (const side of [-1, 1]) {
    const u = side * 0.464;
    const end = 0.577 * side;
    const middle = b.point(pt(end, 0.427, 0), oak);
    for (let j = 0; j <= 9; j++) {
      const edge = b.point(lid(end, 0.368, (PI * j) / 9), oak);
      if (j) b.triangle(middle, edge - 1, edge);
    }
    b.sheet(9, 1, (v, t) => lid(u + 0.105 * (t - 0.5), 0.383, PI * v), brass);
    b.block(pt(u, 0.207, 0), 0.105, 0.44, 0.787, brass);
    for (const h of [0.107, 0.333, 0.597]) {
      const d = h > 0.5 ? 0.35 : 0.395;
      b.oval(pt(u, h, d), 0.031, 0.031, 0.024, tar, 5, 2);
    }
    b.path([pt(end, 0.32, -0.13), pt(end * 1.12, 0.23, 0), pt(end, 0.32, 0.13)], 0.035, bronze);
  }
  for (const [r, d, color] of [[0.171, 0.389, brass], [0.123, 0.41, paint]]) {
    b.panel(pt(0, 0.415 - r, d), pt(r, 0.415, d), pt(0, 0.415 + r, d), pt(-r, 0.415, d), color);
  }
  b.oval(pt(0, 0.439, 0.424), 0.047, 0.047, 0.024, brass, 6, 3);
  b.block(pt(0, 0.38, 0.424), 0.034, 0.07, 0.025, brass);
}


// A corbelled lime kiln and voussoirs cut around a missing blue bead.
// The half left in the ash matches the fragment in the arch.
export function coralRelic(land, props, second, x, y, z, stone, sand) {
  const pt = (u, v, w) => [x + u, y + v, z + w];
  const blue = 0x007eae;
  if (!second) {
    for (let j = 0; j < 5; j++) {
      land.sheet(14, 1, (u, v, i) => {
        const a = 2 * PI * u;
        const radius = 0.555 - (j + v) * 0.046 + 0.007 * sin(i * 3.45 + j);
        const h = 0.226 * j + 0.218 * v - 0.134;
        return [...pt(radius * sin(a), h, radius * cos(a)), 0.59 + v * 0.44, j === 4 ? sand : stone, [u * 2, h]];
      }, stone);
    }
    props.beam(pt(0, 0.896, 0), pt(0, 0.937, 0), 0.335, tar, 0.334, 14, true);
    props.beam(pt(0, 0.94, 0), pt(0, 1.015, 0), 0.346, sand, 0.334, 14);
    props.block(pt(0, 0.17, 0.52), 0.282, 0.39, 0.047, tar);
    for (const sign of [-1, 1]) stoneBlock(land, x + sign * 0.2, y - 0.08, z + 0.478, 0.115, 0.46, 0.19, sand);
    stoneBlock(land, x, y + 0.36, z + 0.469, 0.54, 0.124, 0.15, sand);
    for (let k = 0; k < 8; k++) props.oval(pt(0.19 * sin(k), 0.946, 0.19 * cos(k)), 0.069, 0.034, 0.064, 0x988676, 5, 3);
    props.oval(pt(0.054, 0.968, 0.08), 0.084, 0.072, 0.084, blue);
    return;
  }
  for (const sign of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      const foot = j === 0 || j === 3;
      stoneBlock(land, x + sign * 0.403, y - 0.09 + j * 0.191, z, foot ? 0.335 : 0.235, 0.184, foot ? 0.48 : 0.396, sand);
    }
    props.block(pt(sign * 0.403, 0.551, 0), 0.34, 0.05, 0.482, bronze);
  }
  for (let i = 0; i < 11; i++) {
    const key = i === 5;
    const tone = key ? stone : i % 3 === 1 ? 0xf2d196 : sand;
    const voussoir = (j, outer, front) => {
      const a = ((i + j * 0.95 + 0.025) * PI) / 11;
      const r = outer ? (key ? 0.634 : 0.531 + 0.034 * cos(i * 9)) : 0.308;
      return pt(r * cos(a), 0.667 + r * sin(a), (front ? 1 : -1) * (key ? 0.246 : 0.196));
    };
    for (const face of [0, 1]) {
      props.panel(voussoir(0, 0, face), voussoir(0, 1, face), voussoir(1, 1, face), voussoir(1, 0, face), tone, 0.84);
      props.panel(voussoir(0, face, 0), voussoir(0, face, 1), voussoir(1, face, 1), voussoir(1, face, 0), tone, face ? 1 : 0.55);
      props.panel(voussoir(face, 0, 0), voussoir(face, 1, 0), voussoir(face, 1, 1), voussoir(face, 0, 1), tone, 0.51);
    }
  }
  props.oval(pt(0, 1.106, 0.244), 0.084, 0.103, 0.036, brass);
  props.oval(pt(0, 1.106, 0.278), 0.057, 0.069, 0.03, blue);
}

// Shards of a celadon bowl, still showing the waterline under the glaze.
export function celadonTray(b, x, y, z) {
  const pt = (u, v, w) => [x + u, y + v, z + w];
  b.block(pt(0, 0.16, 0), 0.94, 0.38, 0.68, tar);
  for (let i = 0; i < 3; i++) b.block(pt(0, 0.06 + 0.117 * i, 0), 0.96, 0.105, 0.71, i % 2 ? oak : 0x9d4e29);
  for (const u of [-0.37, 0.37]) b.block(pt(u, 0.189, 0), 0.067, 0.42, 0.744, bronze);
  b.block(pt(0, 0.374, 0), 0.993, 0.062, 0.762, bronze);
  b.block(pt(0, 0.403, 0), 0.918, 0.024, 0.713, tar);
  for (const [a, arc, dx, dz, raise] of [
    [0.12, 2.23, 0.079, 0, 0.23],
    [2.59, 1.14, -0.023, -0.046, 0.31],
    [3.98, 1.68, -0.084, 0.02, 0.16],
  ]) {
    b.sheet(8, 4, (u, v, i, j) => {
      const angle = a + u * arc + 0.092 * sin(j * 6.9);
      const r = 0.075 + 0.223 * v;
      return pt(r * sin(angle) + dx, 0.406 + raise * v * v, r * cos(angle) + dz);
    }, 0x77cbbf);
    for (const k of [0.81, 1]) {
      b.sheet(8, 1, (u, v) => {
        const angle = a + u * arc + 0.092 * sin(k * 27.6);
        const f = k - v * 0.116;
        const r = 0.093 + 0.212 * f;
        return pt(r * sin(angle) + dx, 0.406 + raise * f * f, r * cos(angle) + dz);
      }, k === 1 ? brass : 0x0b6685);
    }
  }
}
