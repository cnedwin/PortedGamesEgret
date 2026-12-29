import { craft, inset } from './quay-craft.mjs';

// South Atlantic (20/21), Humboldt Current and Pacific city approaches.
// Quay coordinates are in the ship's frame, +Z towards the water. Keep the
// centre low for the sails and put the skyline breaks either side of them.
const wood = 0x613a29,
  ochre = 0xb97845,
  bronze = 0xeab04e,
  white = 0xfff0cc,
  ink = 0x242735,
  red = 0xbf3f2c;
const sides = [-1, 1];
const { sin, cos, PI } = Math;

export function buildPacific(b, p, kit) {
  const [rock, sand, , leaf, tip, tile, frame, plaster] = kit.region;
  const scene = {
    ...kit,
    b,
    rock,
    sand,
    leaf,
    tip,
    tile,
    frame,
    plaster,
    tree: (x, y, z, h) => kit.tree(b, x, y, z, h, p),
    person: (x, y, z, c, hat = false) => kit.porter(b, x, y, z, c, -1, hat),
    stone: (x, z, w, h, d, cap = leaf, n = 8) => kit.crag(b, x, -0.7, z, w, h + 0.7, d, rock, cap, n),
    house: (x, y, z, w, h, id, style = 'arcade', detail = true) =>
      kit.quayHouse(b, x, y, z, w, h, id, kit.region, style, detail),
  };
  [salvador, montevideo, valparaiso, callao, acapulco, honolulu, sydney, papeete][p - 20](scene);
}

// A relief, not a billboard. Shoulder spurs run down every slope, so light
// catches the ribs all the way from the rim to the vegetation at the foot.
function ridge({ b }, x, z, w, d, heights, colors, fold = 0.12) {
  const n = (heights.length - 1) * 6,
    layers = colors.length * 2;
  let prev;
  for (let i = 0; i <= n; i++) {
    const j = Math.min(heights.length - 2, Math.floor(i / 6)),
      u = i / 6 - j,
      t = i / n;
    const crest = (heights[j] * (1 - u) + heights[j + 1] * u) * (0.965 + 0.07 * b.rand());
    const spur = (b.rand() - 0.5) * fold,
      dx = (t - 0.5) * w;
    const points = Array.from({ length: layers + 1 }, (_, k) => {
      const f = (k + (k === 0 || k === layers ? 0 : b.rand() * 0.63 - 0.31)) / layers,
        rise = f ** 1.37;
      const ripple = 0.12 * sin(i * 0.37 + f * 4.31) + spur * 0.65 + 0.067 * cos(k * 0.97 - i * 0.53);
      return [
        x + dx * (1 - 0.22 * rise) + d * spur * 0.34 * (1 - rise),
        -1 + (crest + 1) * rise * (1 + spur * (1 - f)),
        z - d * f + d * ripple * (1 - 0.55 * f),
      ];
    });
    if (prev)
      for (let k = 0; k < layers; k++) {
        const c = colors[Math.min(colors.length - 1, Math.floor((k + 1.07 * b.rand()) * 0.5))],
          shade = 0.81 + 0.35 * b.rand();
        b.face([points[k], points[k + 1], prev[k + 1]], c, shade, 0.8);
        b.face([points[k], prev[k + 1], prev[k]], c, 0.95 * shade, 0.75);
        // Small groups of shrubs follow the valleys rather than a straight contour.
        if (k && k < layers * 0.65 && b.rand() < 0.33) {
          const [a, v, dz] = points[k];
          b.grass(a, v - 0.45, dz + 0.14, 1.72, 0.65 + 0.64 * b.rand(), 5, c);
        }
      }
    prev = points;
  }
}
function quad(b, x, y, z, w, h, c, k = 1) {
  b.face(
    [
      [x + w / 2, y, z],
      [x + w / 2, y + h, z],
      [x - w / 2, y + h, z],
      [x - w / 2, y, z],
    ],
    c,
    k,
    0.8,
  );
}
function flag(b, x, y, z, h, c) {
  b.column(x, y, z, 0.065, h, wood, 0.036, 5);
  for (let j = 0; j < 6; j++) {
    const a = (i, f) => [x + i * h * 0.063, y + h * (0.99 - f * 0.178 - 0.044 * sin(i * 0.76)), z + 0.17 * sin(i * 1.32)];
    b.face([a(j, 1), a(j + 1, 1), a(j + 1, 0), a(j, 0)], c);
  }
}
function bunting(b, x, y, z, length, color) {
  for (let i = 0; i < 15; i++) {
    const pt = (k, v) => [x + (k * length) / 15, y - 0.76 * sin((k * PI) / 15) - v, z + 0.05 * sin(k * 6)];
    b.face([pt(i, 0), pt(i + 0.45, 0.5), pt(i + 0.91, 0)], color[i % color.length]);
    b.face([pt(i, 0), pt(i, 0.038), pt(i + 1, 0.038), pt(i + 1, 0)], wood);
  }
}
// Wood and stone fronts are placed separately from the terrain. Warehouses
// can step into the bay without a wall closing off the water between them.
function apron({ b, rock, sand }, x, z, w, y = 1.54, d = 12) {
  b.block(x, -2, z - d / 2, w, 2 + y, d, rock, 0.66);
  const n = Math.ceil(w / 1.42),
    a = w / n;
  for (let i = 0; i < n; i++) {
    const X = x - w / 2 + (i + 0.5) * a;
    for (let j = 0; j < 3; j++)
      b.block(X, -0.16 + (j * y) / 3, z, a - 0.018, y / 3 - 0.02, 0.24, rock, 0.59 + j * 0.18 + 0.22 * b.rand());
    b.block(X, y - 0.16, z, a - 0.02, 0.16, 0.65, sand);
    if (i % 4 === 2) b.column(X, y, z - 0.12, 0.135, 0.48, wood, 0.14, 6);
    b.spray(
      [
        [X - a / 2, -0.1, z + 0.136],
        [X - a / 2, 0.59, z + 0.136],
        [X + a / 2, 0.59, z + 0.136],
        [X + a / 2, -0.1, z + 0.136],
      ],
      7,
      0x70824f,
    );
  }
}
function pier({ b, frame }, x, z, w, d, y = 1.22) {
  const n = Math.ceil(w / 1.81);
  for (let i = 0; i <= n; i++) {
    const X = x - w / 2 + (i * w) / n;
    for (const v of [0, 0.9]) b.column(X, -0.64, z - v * d, 0.138, 1 + y, wood, 0.118, 7);
    if (i < n) b.column(X, -0.21, z, 0.078, y + 0.17, frame, 0.089, 5, w / n);
    if (i > 0) b.column(X, -0.21, z - 0.11, 0.078, y + 0.17, wood, 0.089, 5, -w / n);
    b.column(X, y + 0.18, z, 0.142, 0.107, white, 0.142, 7);
  }
  b.block(x, y - 0.36, z - d / 2, w, 0.19, d, wood);
  const m = Math.ceil(w * 3);
  for (let i = 0; i < m; i++)
    b.block(
      x - w / 2 + ((i + 0.5) * w) / m,
      y - 0.17,
      z - d / 2,
      w / m - 0.012,
      0.17,
      d + 0.3,
      ochre,
      0.79 + 0.24 * b.rand(),
    );
}
function steps({ b, sand }, x, z, w, y, top, n, run) {
  for (let i = 1; i <= n; i++)
    b.block(
      x,
      y - 0.21,
      z - (run * (i - 0.5)) / n,
      w,
      0.21 + ((top - y) * i) / n,
      run / n + 0.02,
      sand,
      0.82 + 0.16 * b.rand(),
    );
}
function bales({ b }, x, y, z, n, c) {
  for (let i = 0; i < n; i++)
    for (let k = 0; k < Math.min(3, n - i); k++) {
      const X = x + 0.94 * (i + 0.5 * k),
        Y = y + 0.59 * k;
      b.block(X, Y, z, 0.924, 0.574, 1.04, c, 0.77 + 0.25 * b.rand());
      if (b.town && c === ochre) inset(b, X, Y, z + 0.529, 0.919, 0.564, craft.oak);
      for (const s of sides) b.block(X + s * 0.23, Y, z, 0.059, 0.59, 1.067, wood);
    }
}
function casks({ b }, x, y, z, n) {
  for (let i = 0; i < n; i++) {
    const X = x + i * 0.82,
      Z = z + 0.2 * sin(i * 4);
    b.column(X, y, Z, 0.32, 0.46, ochre, 0.396, 10);
    b.column(X, y + 0.46, Z, 0.396, 0.46, ochre, 0.32, 10);
    for (const v of [0.17, 0.72]) b.column(X, y + v, Z, 0.359, 0.055, ink, 0.36, 10);
  }
}
function beach({ b, leaf, tip, sand }, x, z, w, d) {
  const ring = (u, h) =>
    b.poly(x, h, z, w * u, d * u, 36).map(([a, y, c], i) => [a, y, c + 0.44 * sin(i * 1.43) + 0.58 * cos(i * 0.65)]);
  let prev = ring(1.18, -1);
  for (const [u, h, c] of [
    [1, 0.28, 0xffdeab],
    [0.93, 0.65, sand],
    [0.84, 0.99, tip],
    [0.8, 1.24, leaf],
  ]) {
    const hi = ring(u, h);
    b.band(prev, hi, c, 1, 0.72);
    prev = hi;
  }
  b.face(prev.reverse(), leaf);
  for (let i = 0; i < 42; i++) {
    const a = i * 2.4;
    b.grass(x + w * 0.75 * cos(a), 0.81, z + d * 0.74 * sin(a), 2.22, 0.78 + 1.06 * b.rand(), 5, i % 3 ? leaf : tip);
  }
}
function coastalBoat(s, x, z, l, h, color, crewed = true) {
  const { b, person } = s;
  for (const side of sides) {
    const point = (i, j) => [
      x + i * l,
      0.04 + h * (j + 0.36 * i ** 4),
      z + side * (0.52 + j * 0.48) * h * (1 - 0.88 * i ** 4),
    ];
    for (let i = -8; i < 8; i++)
      for (const [a, v, c] of [
        [-0.55, 0.64, color],
        [0.64, 0.82, bronze],
        [0.82, 1, wood],
      ]) {
        b.face([point(i / 8, a), point(i / 8, v), point((i + 1) / 8, v), point((i + 1) / 8, a)], c, 1, 0.63);
      }
    b.column(x + side * l, 0.84 * h, z, h * 0.14, 0.8 * h, wood, h * 0.093, 5, side * 0.33);
  }
  b.block(x, 0.5 * h, z, 1.6 * l, 0.44 * h, 1.47 * h, ochre);
  if (crewed) person(x - l * 0.51, h, z, red);
}

function salvador(s) {
  const { b, tree, person, rock, sand, leaf, plaster, tip, tile, house, arches } = s;
  ridge(s, 0, -30, 104, 19, [0, 5, 12, 7, 9, 6, 12, 4, 0], [leaf, tip, leaf]);
  // The lower-city street and upper escarpment break at the drummer's steps.
  apron(s, 0, -16, 56);
  apron(s, 11, -11.2, 11, 1.549, 4.82);
  steps(s, 4, -12, 2.6, 0.02, 1.54, 9, 4);
  b.block(0, 1.54, -31, 53, 5.1, 20, rock);
  b.block(0, 6.6, -31, 53, 0.18, 20.3, sand);
  for (let i = -6; i <= 6; i++) {
    const x = i * 4.12;
    if (i !== 1 && i !== 2 && i !== 3) house(x, 6.78, -24.1, 4, 3.6 + b.rand() * 2.5, i + 6, 'arcade', false);
    house(x, 6.78, -30.1, 4, 5.9 + 3 * b.rand(), i + 9, 'arcade', false);
    if (i <= 0 || i >= 4) house(x, 1.54, -19.66, 3.99, 3 + b.rand() * 2, i + 8, 'arcade', Math.abs(i) < 5);
  }
  const x = 8.1,
    y = 6.78,
    z = -22,
    front = z + 0.16;
  b.block(x, y, z - 2.82, 6.9, 4.38, 5.64, white);
  s.hip(b, x, y + 4.38, z - 2.82, 7.02, 6.1, 1.74, tile);
  arches(b, x, y, front, 5, 2.01, 3, bronze);
  // Golden scrollwork, twin glazed spires, chapel bell and central finial.
  for (const side of sides) {
    const a = x + side * 3.26;
    b.block(a, y, z - 1.02, 1.98, 6.38, 2.62, white);
    for (const v of [1.83, 4.09, 6.28]) b.block(a, y + v, z - 1.02, 2.2, 0.195, 2.83, bronze);
    for (const k of sides) b.block(a + 0.79 * k, y, z + 0.297, 0.21, 6.32, 0.12, plaster);
    arches(b, a, y + 4.46, z + 0.31, 1.21, 1.57, 1, bronze);
    b.column(a, y + 4.73, z + 0.39, 0.37, 0.52, bronze, 0.19, 9);
    for (let j = 0; j < 2; j++) arches(b, a, y + 0.26 + j * 1.99, z + 0.31, 0.87, 1.37, 1, bronze);
    b.column(a, y + 6.47, z - 1, 1.06, 0.66, 0x378494, 0.86, 8);
    b.column(a, y + 7.13, z - 1, 0.89, 1.21, 0x297288, 0.1, 8);
    b.column(a, y + 8.31, z - 1, 0.13, 0.46, bronze, 0.029, 6);
    for (let j = 0; j < 5; j++)
      b.block(x + side * (2.13 - j * 0.44), y + 4.33, z - 0.08, 0.48, 0.28 + j ** 2 * 0.083, 0.55, white);
    b.block(x + side * 2.1, y, z + 0.13, 0.19, 4.47, 0.18, bronze);
  }
  for (let j = -1; j <= 1; j++) arches(b, x + j * 1.41, y + 2.44, front, 1, 1.29, 1, bronze);
  b.block(x, y + 5.77, z, 0.136, 1.61, 0.17, bronze);
  b.block(x, y + 6.77, z, 0.98, 0.125, 0.16, bronze);
  steps(s, 8.1, -14.91, 3.12, 1.54, 6.78, 22, 6.21);
  // Painted shutters and wrought balconies over the two retaining walls.
  for (const i of [-2, -1, 0, 4, 5]) {
    const X = i * 4.12;
    b.block(X, 7.36, -21.96, 4.07, 0.14, 0.86, ink);
    for (let j = -5; j <= 5; j++) b.block(X + 0.37 * j, 7.48, -21.53, 0.061, 0.61, 0.064, 0x1d4c53);
    b.block(X, 8.06, -21.53, 4.07, 0.073, 0.085, ink);
    for (let j = -1; j <= 1; j += 2) {
      b.block(X + j * 1.91, 6.78, -22.17, 0.174, 3.61, 0.36, i % 2 ? 0x2e7293 : 0xc77753);
      for (let k = -1; k <= 1; k++) b.grass(X + j * 1.24 + k * 0.31, 7.44, -21.68, 0.65, 0.83, 5, tip);
    }
  }
  for (const side of sides) {
    b.column(8.1 + side * 1.55, 1.54, -14.91, 0.13, 5.24, sand, 0.132, 6, 0, -6.21);
    b.column(8.1 + side * 1.55, 2.2, -14.91, 0.079, 5.24, wood, 0.079, 6, 0, -6.21);
    for (let j = 0; j <= 11; j++)
      b.column(8.1 + side * 1.55, 1.54 + (j * 5.24) / 11, -14.91 - (j * 6.21) / 11, 0.074, 0.74, wood, 0.074, 5);
  }
  for (const i of [2.7, 4.8, 11.4, 13.71]) tree(i, 1.51, -17.5, 4.22 + b.rand() * 1.8);
  // Patterned tiles are concentrated at the foot of the church steps.
  for (const i of sides)
    for (let k = 0; k < 8; k++) {
      const dx = 8.1 + i * (2.1 + 0.39 * k);
      for (let j = 0; j < 4; j++) b.block(dx, 5.07 + j * 0.38, -20.91, 0.37, 0.36, 0.16, (k + j) % 2 ? 0x477987 : plaster);
    }
  for (const a of [4.05, 12.02, 14.52]) {
    tree(a, 6.74, -21.61, 3.6);
    person(a - 0.59, 6.78, -21.41, white);
  }
  for (const i of [5.62, 14.81]) {
    b.column(i, 1.54, -13.07, 0.064, 3.75, wood);
    bunting(b, i, i > 10 ? 5.23 : 4.61, -13.07, i > 10 ? -9.19 : 9.19, [tile, white, 0x3cabb8, bronze]);
  }
  for (let j = 0; j < 5; j++) {
    const a = 8.51 + j * 1.22,
      c = -12.84 + 0.66 * sin(j * 1.7);
    person(a, 1.54, c, [red, white, 0x179286, bronze, white][j], j % 2);
    b.column(a, 1.54, c + 0.45, 0.22, 0.72, j % 2 ? red : ochre, 0.34, 8);
    b.column(a, 2.26, c + 0.45, 0.356, 0.074, white, 0.355, 8);
  }
  casks(s, -5, 1.54, -16.91, 4);
  coastalBoat(s, -6, -12.29, 3.56, 0.76, 0x23636e);
}

function montevideo(s) {
  const { b, person, tree, rock, leaf, tip, house, sand, plaster, light } = s;
  ridge(s, -3, -48, 104, 14, [0, 4, 6, 5, 8, 3, 4, 2, 0], [leaf, tip, leaf]);
  apron(s, -12, -18, 30);
  apron(s, 20, -19, 11);
  pier(s, 6, -10.25, 10, 9.4);
  // Cerro's old light sits above a broad tapering grass slope and low fort.
  const x = 9,
    z = -30;
  const ring = (y, w, d) =>
    b.poly(x, y, z, w, d, 42).map(([a, v, c], i) => [a + 0.42 * sin(i * 4), v, c + 0.54 * sin(i * 1.78)]);
  let prev = ring(-2, 19, 16);
  for (const [y, w, d, c] of [
    [1, 18, 14.7, rock],
    [2, 17, 14, leaf],
    [6, 10, 8, tip],
    [8.31, 6, 5, leaf],
  ]) {
    const pts = ring(y, w, d);
    b.band(prev, pts, c, 1, 0.69);
    prev = pts;
  }
  b.face(prev.reverse(), tip);
  b.block(x, 8.31, z, 9.72, 2.83, 6.21, sand);
  b.block(x, 11.14, z, 9.96, 0.22, 6.42, plaster);
  for (const u of sides) {
    b.column(x + 4.12 * u, 8.31, z + 2.69, 1.83, 3.14, sand, 1.45, 6);
    b.column(x + 4.12 * u, 11.45, z + 2.69, 1.61, 0.21, plaster, 1.61, 6);
  }
  s.arches(b, x, 8.31, z + 3.13, 1.42, 2.22, 1, white);
  for (const i of [-2, -1, 1, 2]) quad(b, x + i * 1.31, 9.97, z + 3.15, 0.23, 0.62, ink);
  light(b, x - 0.62, 11.26, z, 4.24, white);
  for (let i = 0; i < 8; i++) {
    const a = x + 2.9 + 0.55 * i,
      m = 7.7 - 0.6 * i;
    s.stone(a, -25.21 + i * 0.79, 1.74, m + 1.09, 1.92, tip, 9);
    tree(a + 0.67, m - 0.16, -25 + i * 0.74, 2.14 + b.rand() * 1.35);
    tree(x - i * 1.24 - 2.13, m - 0.62, -24 + i * 0.67, 2.14 + b.rand() * 1.67);
  }
  // The gate needs a path down to the sheds. Cut a flight of stairs
  // between two low brick retaining walls, with timber rails either side.
  for (let i = 0; i <= 34; i++) {
    const t = i / 34,
      Z = -14.58 - t * 12.37,
      Y = Math.min(8.35, 1.4 + 9 * t);
    const U = x + 2.4 * sin(4.2 * t) * (1 - t);
    b.block(U, 0, Z, 1.74, Y, 0.38, sand);
    for (const k of sides) b.block(U + k * 0.91, Y - 1.66, Z, 0.19, 2, 0.381, rock);
  }
  for (let i = 0; i < 15; i++) {
    if (i < 6 || i > 10) s.stone(2 + i, -18.97 + sin(i * 4), 1.04, 1.76 + 1.22 * b.rand(), 1.56, leaf, 7);
    const a = x + 4 + 0.51 * i;
    s.stone(a, -19.21 + 1.4 * sin(i * 7), 1.31, 3.62 + b.rand() * 1.46, 1.69, leaf, 9);
    b.grass(a, 3.43, -18.83, 2.1, 1.51, 5, tip);
    b.grass(5 + i * 0.81, 1.83, -17.06, 1.82, 1.84, 5, tip);
  }
  for (const i of [0, 1, 5, 6]) s.stone(3.8 + i * 1.8, -24, 1.8, 7.23 + b.rand() * 0.72, 1.74, leaf, 9);
  flag(b, x + 3.34, 11.24, z, 3.05, 0x4e98bb);
  for (let i = -6; i <= 0; i++)
    house(4.31 * i, 1.54, -22.62 - b.rand() * 1.81, 4.28, 3.5 + b.rand() * 2.4, i + 7, 'arcade', i > -5);
  for (let i = 0; i < 7; i++) {
    const a = 6.57 + i * 1.6;
    s.stone(a, -16.74, 1.92, 0.71 + b.rand(), 1.62, tip, 7);
    tree(16.3 + i * 0.73, 1.54, -21 - b.rand() * 4, 3.65 + b.rand() * 3.15);
    b.grass(a, 1.4, -16.27, 2, 1.7, 5, leaf);
  }
  for (let i = 0; i < 5; i++) tree(-14 + i * 3.43, 1.42, -19.12, 4 + b.rand() * 2.9);
  // Hides pegged to frames on the wharf.
  for (let i = 0; i < 3; i++) {
    const a = 4.7 + i * 2.53;
    for (const k of sides) b.column(a + k, 1.22, -14, 0.071, 2.5, wood);
    b.block(a, 3.43, -14, 2.19, 0.077, 0.096, wood);
    const pt = (side, j) => [a + side * [0.74, 0.36, 0.49, 0.72, 0.42][j], 3.44 - 0.403 * j, -13.94 + 0.15 * sin(j)];
    for (let j = 0; j < 4; j++)
      b.face([pt(-1, j), pt(-1, j + 1), pt(1, j + 1), pt(1, j)], [0x994923, 0xe49956, 0x9f6440][i]);
  }
  casks(s, 2.2, 1.22, -11.57, 3);
  person(5.18, 1.22, -11.21, red, true);
  person(8.43, 1.22, -12.5, white);
  bales(s, 9.31, 1.22, -11.4, 2, ochre);
  coastalBoat(s, -6.61, -12.4, 5.81, 1.34, 0x265778);
  for (let i = 0; i < 2; i++) {
    const a = -9.1 + i * 4.16,
      h = 9.4 - i * 1.6;
    b.column(a, 1, -12.4, 0.127, h, wood, 0.054, 6, -0.52);
    b.face(
      [
        [a, 2, -12.37],
        [a - 0.43, h - 0.47, -12.37],
        [a - 3.23, h + 0.71, -12.16],
        [a - 3.61, 2.18, -12.39],
      ],
      white,
    );
    flag(b, a - 0.46, h, -12.4, 1.68, red);
  }
}
function valparaiso(s) {
  const { b, person, tree, leaf, tip, rock, sand, hip } = s;
  ridge(s, 0, -40, 106, 19, [0, 7, 14, 14, 18, 16, 20, 13, 8, 0], [leaf, tip, 0x3d5662]);
  const rainbow = [0xe7a632, 0xcd4934, 0x40979a, 0x5996c4, 0xf48f34, 0xf8d574, 0x38a191, 0xb73837, 0xedeece];
  apron(s, 0, -15, 55);
  const home = (x, y, z, w, h, c) => {
    const top = y + h,
      front = z + 1.554;
    b.block(x, y, z, w, h, 3, c);
    b.block(x, top, z, w + 0.17, 0.16, 3.18, ink);
    hip(b, x, top + 0.16, z, w + 0.32, 3.27, 0.64, b.rand() < 0.46 ? 0x415462 : 0xae553f);
    for (let k = 0; k < 2; k++)
      for (const i of [-1, 0, 1]) {
        const a = x + i * w * 0.31,
          u = top - 1.36 - k * 1.56;
        if (b.town && z > -26 && i === (k ? -1 : 1)) {
          inset(b, a, u - 0.08, front, 0.92, 1.16, craft.shutter, 1.19);
          continue;
        }
        quad(b, a, u - 0.082, front, 0.73, 1.15, white);
        quad(b, a, u, front + 0.064, 0.54, 0.98, ink);
        quad(b, a, u + 0.61, front + 0.118, 0.55, 0.065, white);
      }
    b.block(x, top - 1.43, front, w + 0.24, 0.107, 0.37, white);
  };
  // A pair of steep cable tracks cuts through the coloured steps.
  for (let j = 0; j < 5; j++) {
    const z = -19.31 - 4.04 * j;
    for (let i = -7; i <= 7; i++) {
      const x = 3.63 * i,
        y = 1.57 + 3.38 * j + 1.62 * b.rand() + Math.abs(i) * 0.26;
      if (i === 1 || i === 2 || i === 3 || i === 4) continue;
      b.block(x, 1.1, z, 3.66, y - 1.1, 4.17, rock);
      home(x, y, z, 3.51, 3 + b.rand() * 1.62, rainbow[(i + 9 + j * 4) % rainbow.length]);
    }
    const top = 1.59 + 3.38 * j;
    b.block(9, 0.7, z - 1, 14.62, top - 0.7, 4.37, rock);
    // Cast-iron piers below the switchback streets and a stepped garden
    // alongside the lifts close the gap to the east-facing row of houses.
    const aRight = 15.01 - j * 0.32;
    b.block(aRight, 1.21, z, 3.35, top + 0.31 - 1.21, 4.21, rock);
    for (let i = 0; i < 9; i++) b.block(aRight + 0.77, top - 2.39 + 0.31 * i, z + 2.28 - 0.42 * i, 1.13, 0.44, 0.44, sand);
    for (const i of sides) {
      tree(aRight + i * 0.81, top + 0.32, z, 3.41 + b.rand() * 1.32);
      b.grass(aRight + i * 0.61, top + 0.21, z + 1.44, 2.52, 1.47, 5, tip);
    }
    const a = 4.31 + 1.61 * j;
    home(a + 4.56, top, z - 1.24, 3.83, 3.85, rainbow[j + 1]);
    if (j > 1) home(a - 4.43, top, z - 1.09, 3.62, 3.34, rainbow[j + 4]);
    b.block(a + 4.56, top - 0.14, z + 0.51, 4.1, 0.15, 0.67, sand);
    for (const k of sides) b.block(a + 4.56 + k * 1.71, top - 3.4, z + 0.51, 0.17, 3.26, 0.19, ink);
    tree(a + 6.62, top, z - 2, 3.45);
    if (j > 1) {
      b.block(a - 4.43, top - 0.22, z + 0.64, 3.88, 0.23, 0.53, sand);
      for (const k of sides) b.block(a - 4.43 + k * 1.46, top - 3.4, z + 0.71, 0.18, 3.31, 0.18, ink);
    }
  }
  const point = (t, d, v = 0) => [3.07 + 7.42 * t + d, 1.54 + 14.56 * t + v, -15.31 - 19.9 * t];
  for (const k of [-2, -0.5, 0.5, 2]) {
    b.column(...point(0, k), 0.156, 14.56, ink, 0.135, 6, 7.42, -19.9);
    b.column(...point(0, k, 0.154), 0.051, 14.56, sand, 0.065, 5, 7.42, -19.9);
  }
  for (let i = 0; i < 40; i++) {
    b.block(...point(i / 40, 0, -0.12), 4.42, 0.16, 0.32, wood);
    if (i % 4 === 0) for (const a of sides) b.block(...point(i / 40, a * 1.71, -2.64), 0.28, 2.52, 0.32, ink);
  }
  for (const k of sides) {
    const [x, y, z] = point(0.5 + k * 0.21, k * 1.23, 0.24);
    b.block(x, y, z, 2, 2.27, 2.42, k > 0 ? bronze : red);
    b.block(x, y + 2.27, z, 2.31, 0.23, 2.67, ink);
    for (const i of [-1, 0, 1]) {
      quad(b, x + i * 0.61, y + 0.65, z + 1.23, 0.564, 1.31, white);
      quad(b, x + i * 0.61, y + 0.74, z + 1.25, 0.441, 1.11, 0x254353);
    }
    b.block(x, y + 0.41, z + 1.22, 2.1, 0.129, 0.18, white);
  }
  for (let j = 0; j < 9; j++) tree(12.97 + j * 0.79, 1.53, -17.21, 3.9 + b.rand() * 2.21);
  for (let j = 0; j < 5; j++) s.stone(13.21 + j * 1.24, -18.4, 2.05, 2.85 + b.rand(), 1.87, leaf, 10);
  home(11.08, 16.02, -36.72, 4.57, 3.81, 0xf39232);
  pier(s, 10, -11.3, 9.42, 4.9);
  casks(s, 7.66, 1.22, -12.19, 4);
  bales(s, 11.66, 1.22, -12.74, 3, white);
  person(6.56, 1.22, -12.41, white, true);
  person(11, 1.22, -11.74, red);
  for (let i = 0; i < 8; i++) {
    const a = 1.6 * i - 0.4;
    b.grass(a, 1.41, -16.38, 2, 1.24, 5, tip);
    if (i % 2 && Math.abs(a - 3.62) > 2.61) person(a, 1.54, -16.37, white, true);
  }
  for (let j = 0; j < 6; j++) tree(-15 + j * 3.21, 1.54, -17.66, 3.8 + b.rand() * 2.21);
  coastalBoat(s, -6, -12.23, 4.54, 1.12, 0x284457);
  for (const i of sides) b.column(-6 + i * 1.5, 1, -12.2, 0.084, 5.72 + i * 0.65, wood, 0.043, 6);
  bunting(b, -7.5, 5.9, -12.2, 3, rainbow);
}

function birds({ b }, x, y, z, count) {
  for (let j = 0; j < count; j++) {
    const a = x + 6 * sin(j * 3.4),
      c = z + 4 * cos(j * 1.2),
      h = y + 1.23 * sin(3 * j) - 0.07 * j;
    const pt = (u, v, w) => [a + u, h + v, c + w];
    for (const s of sides) {
      b.face([pt(0, 0, 0.24), pt(0.29 * s, 0.18, 0), pt(0, 0, -0.12)], white, 1.5);
      b.face([pt(0.22 * s, 0.15, 0.09), pt(0.51 * s, 0.16 * sin(j), 0.15), pt(0.29 * s, 0.19, -0.06)], ink);
    }
  }
}
function callao(s) {
  const { b, tree, person, sand, rock, house, stone } = s;
  ridge(s, 0, -42, 107, 16, [0, 2, 3, 5, 3, 4, 5, 6, 2, 4, 5, 1, 0], [rock, 0xb69274, sand]);
  apron(s, -13, -19, 31);
  pier(s, 1, -12.1, 11.18, 7.4);
  for (let i = 0; i < 7; i++) {
    house(-2.9 - i * 4.1, 1.54, -22.42 - b.rand() * 1.07, 4.07, 4.21 + 1.41 * b.rand(), i, 'flat', i < 4);
    if (i % 3 === 0) tree(-3.51 - i * 3.96, 1.54, -20.11, 5);
  }
  // Palomino: a wind-carved colony, salt-stained tops and a broken toe of
  // rock awash below the ledge where the sea lions are hauled out.
  for (const [x, z, w, h, d] of [
    [6, -30, 7, 8, 7],
    [11, -29, 5.69, 11.6, 6.9],
    [15, -31, 5, 8.5, 6],
    [19, -30, 3, 5, 6],
    [27, -34, 6, 7.6, 7],
    [34, -36, 5, 5, 6],
  ]) {
    const ring = (v, u) =>
      b
        .poly(x + v * 1.36, h * v, z, w * u, d * u, 23)
        .map(([a, y, c], i) => [
          a + sin(i * 2.7) * 0.45,
          y + h * (0.045 * cos(i) + 0.043 * sin(i * 5)) * v,
          c + 0.39 * sin(i * 4),
        ]);
    let prev = ring(-0.11, 1);
    for (const [y, r, c] of [
      [0.11, 1, 0x614744],
      [0.42, 0.78, rock],
      [0.48, 0.74, 0xa67754],
      [0.83, 0.57, 0xaf9472],
      [0.92, 0.53, sand],
      [1, 0.35, white],
    ]) {
      const top = ring(y, r);
      b.band(prev, top, c, 1, 0.65);
      prev = top;
    }
    b.face(prev.reverse(), white);
    for (let j = 0; j < 9; j++) {
      const a = prev[j + 1][0],
        v = prev[j + 1][1],
        c = prev[j + 1][2];
      b.column(a, v, c, 0.17, 0.35, white, 0.113, 5);
      b.column(a, v + 0.32, c, 0.093, 0.135, ink, 0.07, 5, 0.122);
    }
  }
  birds(s, 10, 12.26, -22, 12);
  for (let j = 0; j < 12; j++) stone(6 + j * 1.91, -19.21 + 2 * sin(j * 4.45), 2.5, b.rand() * 3.45 + 1.08, 2.92, sand);
  for (let j = 0; j < 8; j++) {
    const a = 8.53 + j * 1.66,
      c = -14.53 + 1.62 * sin(j * 3.42),
      h = 0.46 + 0.51 * b.rand(),
      f = j % 2 ? -1 : 1;
    stone(a, c, 1.77, h, 1.33, 0x786566, 10);
    b.column(a - 0.31 * f, h - 0.17, c, 0.234, 0.372, 0x553733, 0.283, 8, 0.57 * f);
    b.column(a + 0.22 * f, h + 0.06, c, 0.267, 0.54, 0x553733, 0.141, 8, 0.24 * f);
    b.column(a + 0.41 * f, h + 0.55, c, 0.159, 0.18, 0x714e3d, 0.096, 7, 0.217 * f);
    for (const side of sides)
      b.column(a + 0.28 * f, h - 0.04, c + 0.34 * side, 0.083, 0.16, ink, 0.127, 5, -0.35 * f, -0.22 * side);
  }
  for (let i = 0; i < 2; i++) person(-3.69 - i * 1.35, 1.54, -19.71, i ? red : white, true);
  // Tide gauge, a rack of alpaca staples and the survey skiff.
  b.block(6.19, 0, -12, 0.34, 4.46, 0.29, white);
  for (let i = 0; i < 22; i++) quad(b, 6.19, i * 0.19, -11.77, i % 5 ? 0.14 : 0.34, 0.1, i % 5 ? ink : red);
  for (let j = 0; j < 8; j++) stone(15.64 + j * 1.25, -13.56 + sin(j * 4), 1.48, 0.64 + b.rand() * 0.6, 1.25, 0x968471);
  // A small cantilevered shed shades the combed wool ready for loading.
  for (const i of sides) for (const j of sides) b.column(1.9 + 2.74 * i, 1.22, -14.53 + j * 1.45, 0.087, 2.77, wood);
  for (let j = 0; j < 10; j++) {
    const x = -0.95 + 0.57 * j;
    b.face(
      [
        [x, 4.17, -16.14],
        [x + 0.57, 4.17, -16.14],
        [x + 0.57, 3.91, -12.76],
        [x, 3.91, -12.76],
      ],
      j % 2 ? white : red,
    );
    quad(b, x + 0.285, 3.71, -12.76, 0.57, 0.2, j % 2 ? white : red);
  }
  for (let j = 0; j < 13; j++) {
    const a = 6.44 + j * 1.12;
    stone(a, -21.88 + 0.72 * sin(1.67 * j), 1.47, 2.27 + b.rand() * 2.36, 1.68, 0xefe3ca, 10);
    b.grass(a, 0, -15.46, 1.54, 0.82, 6, 0x879c63);
  }
  if (b.town) {
    b.block(1.9, 1.22, -15.98, 5.51, 2.9, 0.14, wood);
    for (const i of [-1, 0, 1]) inset(b, 1.9 + 1.8 * i, 1.24, -15.89, 1.76, 2.84, craft.oak, i ? 0.74 : 0.48);
    for (const h of [1.66, 3.65]) b.block(1.9, h, -15.84, 5.52, 0.12, 0.1, wood);
  }
  bales(s, 0.22, 1.22, -13.31, 4, 0xe8e1cf);
  casks(s, -3.24, 1.22, -14.8, 3);
  for (let i = 0; i < 5; i++) person(-3 + i * 2.06, 1.22, i % 2 ? -15.61 : -12.7, i % 2 ? red : white, i % 3);
  coastalBoat(s, 10.69, -10.73, 3.42, 0.69, 0x35808b);
  casks(s, 11.58, 0.65, -10.82, 1);
  b.column(10.44, 0.54, -10.73, 0.069, 3.71, wood);
  b.column(13.02, 0.72, -10.81, 0.04, 3.4, wood, 0.037, 5, -2.55);
  b.column(10.44, 1.11, -10.73, 0.059, 0.094, wood, 0.06, 5, 2.81);
  for (const i of sides) b.column(10.44 + i * 2.2, 0.64, -10.73, 0.019, 3.59, wood, 0.022, 5, -i * 2.2);
  b.face(
    [
      [10.5, 1, -10.74],
      [13.24, 1.08, -10.74],
      [10.53, 4.16, -10.74],
    ],
    white,
  );
}
function acapulco(s) {
  const { b, leaf, tip, tree, stone, person, rock, sand, house } = s;
  ridge(
    s,
    -2,
    -30,
    111,
    26,
    [0, 9, 12, 11, 15, 19, 15, 13, 11, 15, 19, 16, 7, 0],
    [leaf, tip, leaf, 0x406751, 0x657658],
    0.28,
  );
  beach(s, 9, -31, 28, 13);
  apron(s, -11, -19, 23);
  for (let i = 0; i < 6; i++) house(-1.7 - 4.36 * i, 1.54, -22.54, 4.23, 3.9 + b.rand() * 2.4, i, 'arcade', i < 4);
  for (let i = 0; i < 36; i++) tree(-19 + i * 1.42, 1.08, -26 - b.rand() * 5, 5 + b.rand() * 5.28);
  for (let i = 0; i < 14; i++) stone(1 + i * 1.46, -19.44 + sin(i * 1.49), 2.51, 2.4 + b.rand() * 0.95, 3.51);
  // Angular ramparts of San Diego. The broad central bastion and two
  // projecting flanks have battered walls with a continuous stone cordon.
  const outline = [
    [-9, 2],
    [-6, 0.2],
    [-5, -4],
    [4, -5],
    [7, -3],
    [9, 1],
    [9, 5],
    [6, 3],
    [3, 3.7],
    [0.62, 6.34],
    [-1.8, 10.54],
    [-4, 5.13],
    [-6, 3],
    [-8, 5],
  ];
  const wall = (y, r) => outline.map(([x, z]) => [9 + x * r, y, -22.6 + z * r]);
  let prev = wall(-1, 1.28);
  for (const [y, r, c] of [
    [0.75, 1.24, rock],
    [0.96, 1.25, sand],
    [1.32, 1.25, rock],
    [2.9, 1.14, rock],
    [7.65, 1, sand],
    [7.71, 1.025, white],
    [7.94, 1.025, white],
    [7.97, 1, rock],
    [8.74, 1, 0xc68248],
    [8.89, 1.014, white],
  ]) {
    const top = wall(y, r);
    b.band(prev, top, c, 1, 0.56);
    prev = top;
  }
  // Fan from the interior: triangulating this concave floor from a
  // corner would project triangles across the open notches.
  for (let i = 0; i < prev.length; i++) b.face([[9, 8.89, -22.6], prev[(i + 1) % prev.length], prev[i]], sand);
  // The casemates follow the battered plane. Project individual stone
  // courses onto that plane so the joints turn with each point of the star.
  for (let j = 6; j < outline.length - 1; j++) {
    const [x, z] = outline[j],
      [u, v] = outline[j + 1],
      len = Math.hypot(u - x, v - z);
    const n = Math.ceil(len / 0.92);
    for (let k = 0; k < 10; k++) {
      const pt = (t, f) => {
        const r = 1.15 - f * 0.14;
        return [9 + (x + t * (u - x)) * r, 2.9 + 4.75 * f, -22.6 + (z + t * (v - z)) * r];
      };
      for (let i = 0; i < n; i++) {
        const a = (i + 0.025) / n,
          d = (i + 0.98) / n,
          l = (k + 0.031) * 0.1,
          h = (k + 0.963) * 0.1;
        b.face([pt(a, l), pt(a, h), pt(d, h), pt(d, l)], sand, 0.7 + 0.44 * b.rand(), 0.82);
      }
    }
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      b.block(9 + x + t * (u - x), 8.89, -22.6 + z + t * (v - z), 0.49, 0.43, 0.47, sand);
    }
  }
  for (const [dx, dz] of [
    [-1.8, 10.54],
    [-8, 5],
    [9, 5],
  ]) {
    const x = 9 + dx,
      z = -22.6 + dz;
    b.column(x, 7.48, z, 0.19, 1.22, sand, 0.84, 8);
    b.column(x, 8.7, z, 0.84, 1.55, 0xd99a5f, 0.788, 8);
    for (const i of [-1, 0, 1]) quad(b, x + 0.38 * i, 9.43, z + 0.797 - 0.13 * i * i, 0.141, 0.52, ink);
    b.column(x, 10.25, z, 0.93, 0.59, red, 0.6, 8);
    b.column(x, 10.84, z, 0.61, 0.38, red, 0.16, 8);
    b.column(x, 11.22, z, 0.144, 0.41, bronze, 0.034, 5);
  }
  for (const k of [-4.56, -2.73, 2.63, 4.56]) {
    b.column(9 + k, 8.96, -19, 0.26, 0.27, ink, 0.19, 8, 0.22 * k, 2.54);
    b.column(9 + k, 8.88, -19, 0.43, 0.29, wood, 0.41, 7);
  }
  s.arches(b, 4.88, 3.05, -18.15, 2.4, 3.87, 1, white);
  for (let k = 0; k < 12; k++) {
    const a = 4.88 + (k - 5.5) * 0.137;
    b.block(a, 2.91, -17.97, 0.129, 2.34 + 0.37 * cos((k - 5.5) * 0.24), 0.102, wood, k % 2 ? 0.7 : 1);
  }
  for (let j = 0; j < 8; j++) {
    b.block(4.88, 1.22, -14.21 - 0.53 * j, 1.92, 0.22 * (j + 1), 0.55, sand);
    for (const k of sides) b.column(4.88 + k, 1.22, -14.21 - 0.53 * j, 0.079, 0.64 + 0.22 * j, wood, 0.08, 6);
  }
  flag(b, 12.82, 8.89, -21, 4.27, 0xbf311f);
  for (let i = 0; i < 21; i++) {
    const a = 0.23 + i * 0.93,
      z = -15.65 + 0.52 * sin(i * 1.72);
    if (a > 6.2 && a < 13.1) continue;
    stone(a, z, 1.41, 1.23 + 1.22 * b.rand(), 1.31, leaf, 9);
    b.grass(a, 1.68, z + 0.41, 1.69, 1.36 + b.rand(), 5, tip);
    if (i % 5 === 3) tree(a, 1.8, z + 0.3, 3.95 + b.rand() * 1.29);
  }
  for (let i = 0; i < 6; i++) person(3.1 + i * 2.1, 8.89, -20.6 + sin(i), i % 2 ? 0xf1cea1 : ink);
  pier(s, 3.16, -10.28, 5.84, 7.17);
  // Cochineal yard with narrow bolts of red-dyed cloth drying off the rail.
  {
    const a = 2.41;
    for (const f of sides) b.column(a + f * 1.72, 1.22, -13.46, 0.073, 3.28, wood);
    b.block(a, 4.38, -13.46, 3.67, 0.123, 0.136, wood);
    for (let j = -1; j <= 1; j++) {
      const x = a + j * 1.058,
        y = 2.09 + b.rand() * 0.53;
      quad(b, x, y, -13.33, 0.975, 4.43 - y, [0x9b112e, 0xea3d28, 0xb9283c][j + 1]);
      for (const h of [y + 0.21, y + 0.34]) quad(b, x, h, -13.31, 0.984, 0.073, bronze);
    }
  }
  casks(s, 1.2, 1.22, -11.49, 3);
  bales(s, 4.96, 1.22, -11.69, 2, ochre);
  for (let i = 0; i < 2; i++) person(3.41 + i, 1.22, -11.62 + 0.68 * sin(i * 4), i % 2 ? white : red, i % 2);
  for (const i of [-1, 1, 16, 18, 20]) tree(i, 1.37, -17, 6.2 + b.rand() * 2.4);
  // A separate fishing stage leads past the bastion to open water.
  pier(s, 20.22, -9.12, 4.36, 10.03, 0.86);
  coastalBoat(s, 26.44, -11.1, 3.51, 0.63, 0x35808b);
  casks(s, 18.79, 0.86, -12.94, 3);
  person(19.53, 0.86, -10.76, red, true);
  for (const j of sides) b.column(20 + j * 1.18, 0.86, -14.16, 0.082, 2.17, wood, 0.059, 5);
  for (let j = 0; j < 7; j++) {
    const a = 18.82 + j * 0.39;
    b.column(a, 1.5, -14.16, 0.026, 1.52, white, 0.022, 4);
    if (j !== 6) b.column(a, 1.5, -14.16, 0.023, 1.52, white, 0.022, 4, 0.39);
  }
  // A moored galleon to seaward of the east bastion, clear of the
  // player's own canvas. A lateen mizzen breaks up the two square sails.
  coastalBoat(s, 12.11, -10.72, 3.84, 1.36, 0x744126);
  for (let k = 0; k < 9; k++) {
    b.column(10.32 + 0.4 * k, 1.37, -9.64, 0.039, 0.35, wood, 0.032, 5);
    b.block(10.53 + 0.4 * k, 1.72, -9.64, 0.43, 0.056, 0.07, bronze);
    b.block(10.53 + 0.4 * k, 1.37, -9.64, 0.43, 0.056, 0.07, wood);
  }
  b.block(14.66, 1, -10.72, 1.69, 1.56, 1.58, wood);
  for (let j = 0; j < 5; j++) quad(b, 14.01 + 0.319 * j, 1.71, -9.89, 0.21, 0.46, bronze);
  for (let j = 0; j < 11; j++) quad(b, 9.73 + j * 0.46, 0.67, -9.33, 0.21, 0.21, ink);
  for (const i of [-1, 0, 1]) {
    const a = 12.1 + i * 2.34,
      h = 9.1 - i * i * 1.84;
    b.column(a, 1.14, -10.72, 0.11, h, wood, 0.063, 7);
    for (const k of sides) b.column(a + k * 1.26, 1.31, -10.72, 0.028, h - 0.3, wood, 0.025, 5, -k * 1.26);
    flag(b, a, h + 0.97, -10.72, 1.64, red);
    if (i === 1) {
      b.face(
        [
          [a - 0.87, 4.04, -10.61],
          [a + 1.31, 3.18, -10.64],
          [a + 0.54, 7.91, -10.73],
        ],
        white,
      );
      continue;
    }
    for (let j = 0; j < 2; j++) {
      const w = 2.48 - j * 0.43,
        y = h - 4.43 + j * 2.78;
      b.block(a, y + 2.36, -10.65, w + 0.21, 0.117, 0.132, wood);
      b.face(
        [
          [a - w * 0.41, y, -10.41],
          [a + w * 0.41, y, -10.41],
          [a + w * 0.5, y + 2.32, -10.61],
          [a - w * 0.5, y + 2.32, -10.61],
        ],
        white,
      );
      if (i === 0 && j === 0) {
        quad(b, a, y + 0.31, -10.3, 0.23, 1.69, red);
        quad(b, a, y + 1.34, -10.25, 1.28, 0.21, red);
      }
    }
  }
}
function honolulu(s) {
  const { b, tree, tip, rock, leaf, sand, stone, person } = s;
  // Lēʻahi's low shoulder rises towards one steep, fluted rim.
  ridge(
    s,
    7,
    -23,
    57,
    17,
    [0, 3, 5, 8, 10, 13.8, 15.1, 13.57, 12.7, 12.6, 12.81, 13.2, 14.28, 16.21, 14.23, 10, 7, 3, 0],
    [leaf, 0x749544, 0xa7935b, 0x90734e, 0x71694c, 0x94654c],
    0.16,
  );
  beach(s, -6, -28, 30, 13);
  for (let i = 0; i < 14; i++) stone(15.2 + i * 1.58, -19.62 + sin(i * 2) * 2, 2.71, 0.88 + b.rand() * 1.78, 2.36, rock);
  for (let i = 0; i < 12; i++) stone(-17.63 + 1.44 * i, -16.6 + sin(i), 1.6, 0.61 + b.rand() * 0.81, 1.72, sand, 7);
  for (let j = 0; j < 27; j++) {
    const a = j * 0.97 - 18;
    tree(a, 1.21, -22.4 - 3.55 * b.rand(), 3.61 + b.rand() * 3.19);
  }
  // Black lava fingers and pandanus undergrowth break the pale beach.
  for (let i = 0; i < 29; i++) {
    const x = 7.31 + i * 0.91,
      z = -23.5 + 2.24 * sin(i * 0.54);
    stone(x, z, 1.74, 1.97 + 2.48 * b.rand(), 1.98, i % 4 ? leaf : tip, 10);
    b.grass(x, 1.08, z + 1.8, 1.6, 2.41, 5, leaf);
    if (i > 15) tree(x, 1.61, z, 4.71 + b.rand() * 3.16);
  }
  for (let i = 0; i < 21; i++) {
    const a = 16.64 + i * 0.74;
    stone(a, -15.8 + 1.48 * sin(i), 1.49, 0.4 + b.rand() * 0.77, 1.51, rock, 8);
    b.grass(a, -0.21, -14.73 + 1.48 * sin(i), 1.42, 0.74, 6, 0x7d9558);
  }
  // A cut-cane shed and chimney by the sugar landing.
  s.house(-3.31, 1.24, -20.71, 8.81, 3.64, 1, 'stone');
  b.column(-0.31, 1.21, -22, 1.11, 8.47, 0x854730, 0.55, 10);
  for (let i = 0; i < 2; i++) b.column(-0.31, 9.18 + i * 0.39, -22, 0.68, 0.173, rock, 0.68, 10);
  pier(s, 3.21, -11.2, 7.11, 8.34);
  for (let i = 0; i < 3; i++) {
    const x = 1.6 + i * 1.37;
    for (let k = 0; k < 9; k++)
      b.column(
        x + 0.14 * sin(k * 2.4),
        1.22,
        -14.42 + 0.16 * cos(k * 2.4),
        0.07,
        1.6 + 0.4 * b.rand(),
        k % 3 ? bronze : tip,
        0.07,
        5,
        0.14 * sin(k),
      );
    for (const y of [1.71, 2.43]) b.column(x, y, -14.42, 0.32, 0.073, wood, 0.32, 8);
  }
  casks(s, 3.98, 1.22, -12.05, 3);
  person(2.76, 1.22, -12.61, red, true);
  person(0.63, 1.22, -13.56, white);
  // The mill's open verandah and loading awning sit over a cart track.
  for (let i = 0; i < 7; i++) {
    const a = -6.9 + i * 1.25;
    b.column(a, 1.23, -17.92, 0.083, 2.13, wood, 0.073, 6);
    b.block(a, 3.32, -18.27, 1.38, 0.13, 1.17, 0x993e32);
  }
  bales(s, -2.4, 1.24, -17.11, 3, 0xe8e1cf);
  for (const a of [5.67, 7.73, 13.91]) tree(a, 1.18, -19.66, 4 + b.rand() * 2.61);
  for (let j = 0; j < 98; j++) {
    const x = 6.1 + b.rand() * 8.26;
    b.grass(x, 0.52, -20 - b.rand() * 2.57, 1.46, 1.34 + b.rand() * 1.61, 5, j % 2 ? leaf : tip);
  }
  coastalBoat(s, 10.79, -12.98, 3.83, 0.59, 0x9c3f2d, false);
  coastalBoat(s, 10.79, -11.12, 2.81, 0.29, wood, false);
  for (let i = -1; i <= 1; i++) b.block(10.79 + i * 1.68, 0.48, -12.04, 0.11, 0.15, 2.21, ochre);
  // A second, low canoe drawn ashore beside the racks.
  coastalBoat(s, -6.52, -14.77, 3.97, 0.54, 0x4b3924);
  for (let j = 0; j < 7; j++) {
    const a = -8.72 + j * 0.67;
    b.column(a, 0.18, -14.15, 0.029, 0.66, ochre, 0.043, 4, 0.34, -0.92);
    b.block(a - 0.074, 0.07, -14.02, 0.21, 0.19, 0.32, wood);
  }
  for (let i = 0; i < 6; i++) stone(-2.32 + i * 1.42, -16.42, 1.16, 0.6 + b.rand() * 0.51, 0.96, rock, 8);
  for (let i = 0; i < 4; i++) {
    const a = -5.71 + i * 0.83;
    b.column(a, 1.24, -17.58, 0.16, 1.42, ochre, 0.13, 6);
    for (let j = 0; j < 5; j++)
      b.column(
        a + 0.12 * sin(j),
        1.25,
        -17.58 + 0.15 * cos(j),
        0.062,
        1.72 + 0.13 * sin(j + i),
        tip,
        0.053,
        5,
        0.06 * sin(j),
      );
    b.column(a, 2.21, -17.58, 0.23, 0.083, wood, 0.23, 7);
  }
  for (let i = 0; i < 9; i++) stone(18.24 + i * 1.3, -12.54 + 0.7 * sin(i * 3), 1.24, 0.6 + 0.37 * b.rand(), 1.62, rock, 8);
  b.column(10.74, 0.47, -12.98, 0.067, 4.23, wood, 0.042, 6, 1.42);
  b.column(10.74, 0.48, -12.98, 0.061, 3.11, wood, 0.045, 6, -2.22);
  const pt = (u, v) => [10.74 + (-2.22 + 3.67 * u) * v, 0.56 + (3.09 + 1.11 * u) * v, -12.94 + sin(u * PI) * v * 0.37];
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 8; j++) {
      const a = i / 12,
        d = (i + 1) / 12,
        l = j / 8,
        v = (j + 1) / 8;
      const c = j === 7 || j === 3 || i === 0 || i === 11 ? 0x9e4026 : 0xf8cd82;
      b.face(j ? [pt(a, l), pt(a, v), pt(d, v), pt(d, l)] : [pt(a, 0), pt(a, v), pt(d, v)], c);
    }
  for (let j = 0; j < 4; j++) person(9.24 + j * 0.93, 0.59, -12.99, j % 2 ? red : white, true);
  for (let i = 0; i < 5; i++) b.column(9.23 + i * 0.9, 0.29, -11.13, 0.052, 0.37, wood, 0.051, 5, 0.25, -1.85);
  for (let i = 0; i < 4; i++) b.column(9.73 + i * 0.63, 0.55, -12.89, 0.056, 0.69, wood, 0.04, 5, 0.29, 0.88);
  birds(s, 9, 11.03, -19, 6);
}

function sydney(s) {
  const { b, person, stone, tree, leaf, tip, sand, rock, hip } = s;
  // Horizontal beds and undercuts of the harbour heads. A pale cap
  // projects over a darker band of rock at the high-water line.
  for (const [x, z, w, h, d] of [
    [-25, -31, 14, 6, 9],
    [2, -44, 18, 6, 9],
    [19, -32, 13, 7.63, 8],
    [31, -24, 14, 6, 7],
  ]) {
    const ring = (v, r) =>
      b
        .poly(x, h * v, z, w * r, d * r, 38)
        .map(([a, y, c], i) => [
          a + 0.82 * sin(i * 2.7),
          y + 0.31 * sin(i * 0.38) + 0.12 * sin(7 * v + i),
          c + 0.49 * sin(i * 4),
        ]);
    let prev = ring(-0.32, 1.07);
    for (const [v, r, c] of [
      [0.14, 1.02, rock],
      [0.26, 0.98, 0xa26546],
      [0.3, 1.04, sand],
      [0.35, 1.05, 0xe09a58],
      [0.55, 1, 0xb16d4f],
      [0.6, 1.02, sand],
      [0.62, 1.03, 0x81493d],
      [0.89, 0.93, sand],
      [0.96, 0.94, rock],
      [1, 0.88, leaf],
    ]) {
      const top = ring(v, r);
      b.band(prev, top, c, 1, 0.71);
      prev = top;
    }
    b.face(prev.reverse(), tip);
    for (let j = 0; j < 12; j++) {
      const a = x + w * 0.64 * sin(j * 5.43),
        c = z + d * 0.69 * cos(j * 5.43);
      if (z === -32 && a < 18) continue;
      tree(a, h - 0.22, c, 2.1 + 2.63 * b.rand());
    }
  }
  for (const x of [8.56, 9.62, 15.61, 17.19]) {
    tree(x, 7.61, -30, 3.47);
    s.stone(x, -25.46, 1.76, 7.26, 1.42, leaf, 9);
  }
  s.light(b, 11.19, 7.38, -30.72, 5.86, white);
  b.block(13.25, 7.45, -30.3, 4.26, 1.94, 3, white);
  hip(b, 13.25, 9.39, -30.3, 4.62, 3.35, 1.11, 0x735046);
  for (let i = 0; i < 13; i++)
    stone(9.74 + i * 1.62, -23.33 + sin(4.63 * i) * 1.32, 2.53, 1.08 + 2.1 * b.rand(), 1.98, sand);
  apron(s, -3.07, -17.8, 25.88);
  pier(s, 6.68, -11.72, 8.35, 8.19);
  // Recessed loading doors on each floor and a hoist projecting beneath
  // the pitched gable distinguish the wool stores from ordinary houses.
  for (let j = 0; j < 4; j++) {
    const x = 5.78 - 6.3 * j,
      z = -20.77 - (j % 2) * 1.4,
      h = 10.08 - 0.96 * (j % 2);
    b.block(x, 1.54, z - 3, 6.12, h - 1.54, 6, sand);
    b.face(
      [
        [x - 3.06, h, z],
        [x + 3.06, h, z],
        [x, h + 2.17, z],
      ],
      sand,
    );
    for (const k of sides) {
      b.face(
        [
          [x, h + 2.24, z + 0.37],
          [x + 3.35 * k, h, z + 0.37],
          [x + 3.35 * k, h, z - 6.27],
          [x, h + 2.24, z - 6.27],
        ],
        b.town ? 0x9eafc1 : 0x534646,
        1,
        0.79,
        b.town ? craft.slate : undefined,
      );
      b.column(x + k * 3.18, h, z + 0.31, 0.14, 2.25, white, 0.116, 5, -k * 3.18);
      b.block(x + 2.88 * k, 1.54, z, 0.39, h - 1.54, 0.26, 0xe4aa6d);
    }
    for (let i = 0; i < 18; i++) {
      for (let k = 0; k < 8; k++)
        quad(
          b,
          x + (k - 3.5) * 0.76,
          1.55 + (i * (h - 1.54)) / 18,
          z + 0.028,
          0.739,
          (h - 1.54) / 18 - 0.024,
          sand,
          0.77 + 0.38 * b.rand(),
        );
    }
    for (let i = 0; i < 4; i++) {
      const y = 1.54 + ((h - 1.54) * i) / 4;
      b.block(x, y, z + 0.09, 5.98, 0.19, 0.34, 0xc38d56);
      b.block(x, y + 0.21, z + 0.04, 1.37, 1.62, 0.17, wood);
      if (b.town) {
        inset(b, x, y + 0.21, z + 0.14, 1.32, 1.62, craft.oak, 0.83);
        for (const r of [0.51, 1.49]) b.block(x, y + r, z + 0.16, 1.29, 0.078, 0.063, ink);
      }
      for (const k of sides) {
        b.block(x + k * 0.67, y + 0.21, z + 0.14, 0.09, 1.65, 0.19, ink);
        for (const u of [1.32, 2.09]) {
          const a = x + k * u;
          b.block(a, y + 0.43, z, 0.59, 1.21, 0.19, ink);
          b.block(a, y + 0.99, z + 0.11, 0.58, 0.06, 0.14, white);
          b.block(a, y + 0.41, z + 0.11, 0.057, 1.2, 0.14, white);
        }
      }
    }
    b.block(x, h + 0.62, z + 0.45, 0.18, 0.19, 2.32, wood);
    b.column(x, 1.64, z + 1.49, 0.032, h - 1, wood, 0.032, 5);
  }
  // Working derrick. A suspended bundle hangs above the lighter.
  const x = 8.14,
    z = -14.33;
  b.column(x, 1.22, z, 0.41, 1.22, ink, 0.33, 10);
  b.column(x, 2.44, z, 0.346, 8.11, wood, 0.217, 8);
  for (const i of sides) {
    b.column(x, 2.37, z + i * 0.24, 0.197, 5.48, ochre, 0.164, 6, 5.67, -i * 0.21);
    b.column(x + 5.67, 7.82, z, 0.054, 2.72, ink, 0.047, 5, -5.67, i * 0.08);
    b.column(x + i * 1.23, 1.22, z, 0.178, 3.77, wood, 0.12, 6, -i * 1.23);
  }
  for (const a of [x, x + 5.67]) {
    const y = a === x ? 10.47 : 8.09;
    for (const [r, c, d] of [
      [0.36, ink, 0.32],
      [0.23, bronze, 0.35],
      [0.094, ink, 0.38],
    ]) {
      b.face(
        Array.from({ length: 16 }, (_, j) => [a + r * cos((j * PI) / 8), y + r * sin((j * PI) / 8), z + d]),
        c,
      );
    }
  }
  b.column(x, 3.08, z, 0.151, 5.42, wood, 0.112, 6, 5.67);
  for (let i = 0; i < 10; i++) {
    const f = i * 0.1,
      g = (i + 1) * 0.1;
    const y0 = i % 2 ? 2.37 + 5.48 * f : 2.37 + 5.48 * g,
      y1 = i % 2 ? 3.08 + 5.42 * g : 3.08 + 5.42 * f;
    b.column(x + 5.67 * (i % 2 ? f : g), y0, z + 0.081, 0.062, y1 - y0, wood, 0.061, 5, (i % 2 ? 1 : -1) * 0.567);
  }
  for (let j = 0; j < 3; j++) {
    const X = 5.78 - 6.3 * j;
    for (const k of sides) b.column(X + k * 2.87, 1.54, -18.48, 0.142, 2.23, wood, 0.103);
    b.block(X, 3.71, -19.61, 6.18, 0.23, 2.69, 0x85654d);
    casks(s, X - 2.1, 1.54, -19.35, 4);
  }
  b.column(x + 5.67, 5.03, z, 0.04, 2.8, ink, 0.04, 5);
  for (const i of sides) b.column(x + 5.67 + i * 0.82, 4.16, z, 0.033, 0.94, wood, 0.032, 4, -i * 0.82);
  bales(s, 13.32, 3.02, z, 2, white);
  bales(s, 3.31, 1.22, -13.76, 4, 0xe8e1cf);
  casks(s, 8.79, 1.22, -12.56, 2);
  for (let j = 0; j < 5; j++) person(2.91 + j * 1.58, 1.22, -12.41 + 0.49 * sin(j * 2.12), j % 2 ? 0x31689a : white, j % 3);
  coastalBoat(s, 15.66, -14.55, 3.08, 0.89, 0x254052);
}

function doubleCanoe(s, x, z) {
  const { b, person } = s;
  for (const side of sides) coastalBoat(s, x, z + side * 1.03, 5.25, 0.74, 0x9e3423, false);
  for (let j = -7; j <= 7; j++) b.block(x + j * 0.48, 0.78, z, 0.42, 0.14, 2.81, ochre);
  for (const i of sides) {
    const a = x + 5.55 * i;
    b.column(a, 1.02, z + 1.03, 0.119, 1.27, wood, 0.071, 7, 0.24 * i);
    for (let j = 0; j < 4; j++)
      b.column(a + i * j * 0.05, 1.22 + j * 0.237, z + 1.03, 0.139, 0.084, j % 2 ? bronze : white, 0.13, 7);
  }
  person(x - 2.64, 0.92, z + 0.74, 0x186a72, true);
  person(x + 0.7, 0.92, z, white);
  person(x + 2, 0.92, z + 0.24, red, true);
  // The sail is a curved woven triangle. Separate strips of coloured fibre
  // follow its spars all the way to the fork at the head.
  const pt = (u, v) => [
    x - 0.67 + (5.32 * u - 2.12) * v,
    1.37 + v * (6.2 + 2.46 * u - 1.28 * sin(PI * u)),
    z + 1.91 * u * (1 - u) * v,
  ];
  b.column(x - 0.67, 0.84, z, 0.13, 9.17, wood, 0.068, 7, 3.19);
  b.column(x - 0.67, 0.84, z, 0.13, 6.92, wood, 0.068, 7, -2.19);
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 13; j++) {
      const u = i / 12,
        v = j / 13,
        w = (i + 1) / 12,
        h = (j + 1) / 13;
      const color = i === 0 || i === 11 || j === 12 ? red : j === 4 || j === 6 ? ochre : white;
      b.face(j ? [pt(u, v), pt(u, h), pt(w, h), pt(w, v)] : [pt(u, 0), pt(u, h), pt(w, h)], color, 0.86 + b.rand() * 0.12);
      if (j === 9 && i % 2)
        b.face(
          [pt(u, h), pt(w, h), pt((u + w) / 2, v)].map(([a, y, c]) => [a, y, c + 0.032]),
          red,
        );
    }
}
function thatch(s, x, y, z, w) {
  const { b } = s;
  const ring = (v, r) => b.poly(x, y + v, z, r * w * 0.61, r * w * 0.451, 26);
  for (const k of sides)
    for (const j of [-1, 0, 1]) b.column(x + w * 0.33 * j, y - 1.41, z + w * 0.22 * k, 0.117, 3.66, wood, 0.095);
  b.block(x, y, z, w, 0.19, w * 0.65, wood);
  b.block(x, y + 0.19, z - 0.25, w * 0.69, 2.14, w * 0.41, ochre);
  if (b.town) {
    const cell = w > 5 ? craft.fruit : craft.oak;
    inset(b, x, y + 0.19, z + w * 0.21 - 0.241, w * 0.62, 1.86, cell, w > 5 ? 1.43 : 0.68);
  }
  for (const j of sides) b.block(x + j * 0.17 * w, y + 0.21, z + w * 0.21 - 0.25, w * 0.16, 1.63, 0.13, wood);
  for (let j = 0; j < 8; j++) {
    const u = j / 8,
      r = Math.sqrt(1 - u);
    const lo = ring(1.91 + u * 2.94, r),
      hi = ring(1.91 + (u + 0.132) * 2.94, Math.sqrt(1 - u - 0.125) * 0.94 + 0.035);
    if (b.town) {
      // Weathered reed bundles hang below the next course of thatch.
      for (let k = 0; k < lo.length; k++) {
        const a = (k + 1) % lo.length;
        b.face([lo[k], hi[k], hi[a], lo[a]], 0xfceaab, 1.27 + 0.14 * sin(k + j), 0.66, craft.oak);
      }
    } else b.band(lo, hi, 0xc38a43, 1.12, 0.62);
    b.band(
      lo.map(([a, v, c], i) => [a, v - 0.12 - 0.093 * sin(i * 3), c]),
      lo,
      0x794424,
    );
    if (j === 7) b.face(hi.reverse(), ochre);
  }
}
function papeete(s) {
  const { b, tree, stone, person, tip, leaf } = s;
  // An open lagoon window separates the two foreground motu. Moorea's
  // ridges come down into the water in three overlapping planes.
  ridge(
    s,
    2,
    -30,
    84,
    19,
    [0, 4, 10, 7, 13, 18, 10, 9, 13, 10, 18, 22, 18, 11, 9, 14, 8, 3, 0],
    [0x306949, 0x2c563f, 0x265765, 0x39534e, 0x416754],
    0.22,
  );
  ridge(s, 20, -26, 40, 11, [0, 1, 5, 9, 8, 10, 15, 16, 11, 12, 4, 0], [leaf, 0x3b7150, 0x40724c, 0x438356], 0.18);
  ridge(s, -12, -22, 37, 10, [0, 3, 5, 8, 7, 11, 13, 11, 4, 7, 3, 1, 0], [leaf, tip, 0x4f833e], 0.22);
  for (let i = 0; i < 19; i++) stone(-20 + i * 2.46, -28 + 1.6 * sin(i), 3.18, 1.02 + 3.67 * b.rand(), 2.64, leaf, 10);
  beach(s, -8.34, -21.84, 11.6, 6.43);
  beach(s, 21.12, -17.4, 7.48, 5.2);
  for (let j = 0; j < 9; j++)
    stone(15.56 + j * 1.29, -11.84 + 0.61 * sin(j * 1.56), 1.23, 0.21 + 0.54 * b.rand(), 1.16, 0xe3c79a);
  for (let i = 0; i < 12; i++) tree(-16 + i * 0.82, 1.08, -22.48 - 1.44 * b.rand(), 5.23 + b.rand() * 4.1);
  for (let i = 0; i < 9; i++) tree(16.8 + i * 1.07, 1.14, -17.6 + 0.81 * sin(i), 5 + b.rand() * 5.26);
  pier(s, -1.16, -11.8, 7.12, 7.91);
  thatch(s, -4.03, 1.24, -18.93, 6.04);
  thatch(s, 1.07, 1.22, -14.48, 4.03);
  thatch(s, 16.76, 1.23, -16.12, 4.7);
  // Vanilla pods hanging in bunches under the drying frame.
  for (const i of sides) b.column(0.6 + 1.57 * i, 1.22, -12.07, 0.066, 2.11, wood, 0.061, 5);
  b.block(0.6, 3.21, -12.07, 3.37, 0.099, 0.141, wood);
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < 4; j++) {
      const a = -0.64 + i * 0.42;
      b.column(a + 0.12 * sin(4 * j), 2.33 + 0.23 * b.rand(), -12.06, 0.041, 0.77, ink, 0.027, 4, -0.11 * sin(4 * j));
    }
  for (let i = 0; i < 17; i++) {
    const a = 1.4 * i - 4,
      z = -22.39 + sin(i * 1.71);
    stone(a, z, 1.53, 0.89 + 1.68 * b.rand(), 1.39, leaf, 9);
    if (i % 3) tree(a, 0.91, z, 2.11 + b.rand() * 2.54);
    b.grass(a, 0.38, z + 1.07, 2.5, 1.29, 5, tip);
  }
  casks(s, -2.48, 1.22, -13.38, 3);
  person(-3.32, 1.22, -12.65, red, true);
  doubleCanoe(s, 9.33, -13.07);
  birds(s, 7, 13.2, -23, 8);
}
