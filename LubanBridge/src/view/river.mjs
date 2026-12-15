// 江面、沿岸聚落和石岸剖面。世界坐标仍以米计，堤脚、路面和水线严格跟随关卡。
// Each bank faces the gap. Its local x grows inland; only the glints move during a crossing.
import { Sprite } from '@egret/engine';

const ink = 0x193438, pale = 0xffefc4, red = 0xae4229;
const REGIONS = [
  // tiles, walls, eaves, tree tops, leaves, shallows, deep water, stone faces
  [0x325053, 0xffefd1, 0xb5603a, 0xb0b969, 0x527652, 0x69b6a8, 0x17555c, 0x849791],
  [0x39494c, 0xe8b673, 0xac3723, 0xedb059, 0x956138, 0x87b8ad, 0x24505e, 0xad9d83],
  [0x2a494b, 0xd6ac75, 0xa8391f, 0x96b475, 0x346458, 0x62b5b5, 0x1b4150, 0x737e7a],
  [0x4e5850, 0xfcd69d, 0xad3d2f, 0x93ae72, 0x456f4e, 0x7dcaca, 0x15616b, 0x8a9d98],
  [0x33484a, 0xc38e60, 0x914722, 0xbaa742, 0x5e8146, 0x86b39a, 0x1d5153, 0x89927d]
].map(([roof, wall, timber, leaf, moss, light, deep, stone]) => ({ roof, wall, timber, leaf, moss, light, deep, stone }));

function sheet(parent, x = 0, y = 0, scale = 1) {
  const s = new Sprite();
  s.x = x; s.y = y;
  s.scaleX = s.scaleY = scale;
  parent.addChild(s);
  return s;
}

function rect(g, color, x, y, w, h, alpha = 1) {
  g.beginFill(color, alpha).drawRect(x, y, w, h).endFill();
}
function poly(g, color, points, alpha = 1) {
  g.beginFill(color, alpha).moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
  g.lineTo(points[0], points[1]).endFill();
}
function wash(g, x, y, w, h, from, to, a = 1, b = 1) {
  g.beginLinearGradientFill(x, y, x, y + h,
    [{ offset: 0, color: from, alpha: a }, { offset: 1, color: to, alpha: b }]).drawRect(x, y, w, h).endFill();
}

// Stepped tiles with upturned corners. The lanterns and shutters are visible even at phone scale.
function hall(g, p, x, y, w, h, tiers, frame) {
  const r = w * 0.5;
  rect(g, p.wall, x - r, y - h, w, h);
  rect(g, ink, x - r, y - h, w * 0.22, h, 0.26);
  rect(g, ink, x - r, y - h, w, h * 0.2, 0.35);
  for (const side of [-1, 0, 1]) {
    const at = x + side * w * 0.31, width = w * 0.185, bottom = side === 0 ? y : y - h * 0.29;
    rect(g, p.roof, at - width / 2, y - h * 0.78, width, bottom - y + h * 0.78);
    rect(g, pale, at - width * 0.41, y - h * 0.72, width * 0.82, h * 0.22, 0.76);
    rect(g, ink, at - width * 0.06, y - h * 0.74, width * 0.12, h * 0.26);
  }
  if (frame) {
    for (const i of [-0.96, -0.31, 0.31, 0.96]) rect(g, p.timber, x + r * i - 0.034, y - h, 0.068, h);
    rect(g, p.timber, x - r, y - h * 0.42, w, 0.05);
  }
  for (let i = 0; i < tiers; i++) {
    const a = r * (1 - i / (tiers * 1.5)), b = y - h - i * w * 0.31;
    if (i) {
      rect(g, p.timber, x - a * 0.76, b, 1.52 * a, w * 0.28);
      for (let k = -1; k <= 1; k++) rect(g, ink, x + (k * 0.44 - 0.13) * a, b, a * 0.26, w * 0.14);
    }
    rect(g, p.timber, x - a * 1.08, b, a * 2.16, a * 0.09);
    const ridge = i === tiers - 1 ? 0.24 : 0.56;
    for (const side of [-1, 1]) {
      const d = a * side;
      poly(g, p.roof, [x, b, x, b - a * 0.47, x + d * ridge, b - a * 0.47,
        x + d * 0.8, b - a * 0.17, x + d * 1.07, b - a * 0.09, x + d * 1.34, b - a * 0.15, x + d * 1.16, b + 0.03]);
      poly(g, ink, [x, b - a * 0.08, x + d, b - a * 0.04, x + d * 1.34, b - a * 0.15, x + d * 1.16, b + 0.03, x, b + 0.03], 0.82);
      for (let k = 1; k < 6; k++) poly(g, pale, [x + d * (ridge * k / 6), b - a * 0.45,
        x + d * k * 0.16, b - a * 0.1, x + d * k * 0.16 + 0.018, b - a * 0.1], 0.39);
    }
    rect(g, ink, x - a * (ridge + 0.08), b - a * 0.51, a * 2 * (ridge + 0.08), 0.056);
    if (i === tiers - 1 && tiers > 1) {
      rect(g, ink, x - 0.024, b - a * 0.85, 0.048, a * 0.4);
      g.beginFill(0xd69147).drawCircle(x, b - a * 0.82, 0.052).endFill();
    }
  }
}

// Embroidered clusters of leaves. A dark cut edge gives them separation against the masonry.
function foliage(g, p, rnd, x, y, size, flowers = false) {
  for (let i = 0; i < 3; i++) {
    const u = x + (i - 1) * size * 0.5, v = y - (i === 1 ? size * 0.2 : 0), d = size * (0.36 + rnd() * 0.28);
    poly(g, i === 0 ? ink : p.moss, [u - d, v, u - d * 0.55, v - d * 0.88, u, v - d, u + d * 0.63, v - d * 0.8,
      u + d, v - d * 0.12, u + d * 0.21, v + 0.14, u - d * 0.4, v + 0.09]);
    for (let j = 0; j < 7; j++) {
      const a = (rnd() - 0.5) * 2, l = u + a * d, h = v - (1 - a * a * 0.65) * d * (0.56 + rnd() * 0.56);
      poly(g, flowers && j % 2 ? 0xffbdaa : p.leaf,
        [l - d * 0.36, h + d * 0.09, l - d * 0.15, h - d * 0.2, l + d * 0.33, h - d * 0.14, l + d * 0.13, h + d * 0.24], 0.49 + rnd() * 0.46);
    }
  }
}

// A river landing, a many-eaved pagoda, cliffside houses, a junk harbour, and Dong drum towers.
function town(parent, p, rnd, region, side) {
  const skyline = sheet(parent);
  skyline.alpha = 0.83;
  const g = skyline.graphics;
  if (side > 0 && region !== 4) {
    const x = region === 2 ? 4.13 : 1.78;
    hall(g, p, x + 2.86, 0, 1.68, 1.42, region === 1 ? 2 : 1, true);
    teaStall(g, p, x);
  } else if (region === 3) {
    for (let i = 0; i < 3; i++) {
      const x = 1.6 + i * 1.42, y = 1.28 + i * 0.42;
      rect(g, ink, x, -y - 0.45, 0.045, y + 0.45);
      poly(g, i === 1 ? 0xbb613a : 0xedc481, [x + 0.08, -y - 0.29, x + 0.52, -y - 0.12,
        x + 0.86, -y * 0.35, x + 0.77, -0.26, x + 0.06, -0.36]);
      for (let t = 1; t < 5; t++) rect(g, p.timber, x, -y * t / 5 - 0.26, 0.84 - t * 0.053, 0.03, 0.68);
      poly(g, red, [x, -y - 0.43, x - 0.7, -y - 0.55, x, -y - 0.25]);
    }
  } else {
    const tiers = [1, 4, 2, 1, 5][region] ?? 1; // The sandbox has no chapter.
    const pos = (region === 2 ? 5 : 2.3) + (side < 0 ? 0.18 : 0);
    if (region !== 0 && side < 0) hall(g, p, pos, 0, 1.68, 0.76, tiers, true);
    else {
      hall(g, p, pos + 0.66, 0, 1.45, 1.13, 1, region !== 0);
      hall(g, p, pos - 0.32, 0, 1.28, 0.7, 1, true);
    }
  }
  const village = (region === 2 ? 11 : 7.6) + (side > 0 ? 0.51 : -0.27);
  hall(g, p, village, 0, 2.35, side < 0 ? 1.57 : 0.97, region === 4 ? 3 : 1, true);
  // Deeper shore foliage frames the activity without covering the building area.
  for (let i = 0; i < 8; i++) {
    const x = 0.8 + i * 1.43;
    if (side > 0 && x > 1.65 && x < 3.58) continue;
    foliage(g, p, rnd, x + rnd() * 0.5, -0.04, 0.34 + rnd() * 0.55, region === 0 && i % 3 === 0);
  }
}

function lantern(g, x, y, k) {
  rect(g, ink, x - k * 0.045, y - k * 0.23, k * 0.09, k * 1.6);
  rect(g, red, x - 0.06 * k, y + k, k * 0.12, k * 0.45);
  g.beginFill(0x8d331e).drawEllipse(x - k * 0.43, y, k * 0.86, k).endFill();
  g.beginFill(0xeb582a).drawEllipse(x - k * 0.39, y, k * 0.69, k * 0.92).endFill();
  g.beginFill(0xffb444).drawEllipse(x - k * 0.29, y + k * 0.1, k * 0.37, k * 0.64).endFill();
  for (const d of [0, 0.91]) rect(g, pale, x - k * 0.27, y + k * d, k * 0.54, k * 0.09);
}

// The left landing dispatches the travellers. Across the water a striped tea awning
// marks their destination. The poles and counter sit behind the low balustrade.
function teaStall(g, p, x) {
  for (const i of [0, 1]) rect(g, ink, x + i * 1.62, -1.31, 0.055, 1.31);
  rect(g, p.timber, x, -0.57, 1.65, 0.57);
  rect(g, 0x582f20, x - 0.04, -0.63, 1.76, 0.09);
  for (let i = 0; i < 3; i++) {
    const u = x + 0.31 + i * 0.27;
    g.beginFill(i === 2 ? 0x21626a : 0xffdb9b).drawEllipse(u - 0.1, -0.816, 0.21, 0.186).endFill();
    rect(g, ink, u - 0.078, -0.844, 0.15, 0.055);
  }
  rect(g, ink, x + 1.0, -1.18, 0.48, 0.57);
  g.beginFill(0xf7bd81).drawCircle(x + 1.23, -1.14, 0.105).endFill();
  rect(g, ink, x + 1.092, -1.29, 0.27, 0.112);
  for (let i = 0; i < 7; i++) {
    const u = x + i * 0.23, b = x - 0.24 + i * 0.31;
    const c = i % 2 === 0 ? 0xa63922 : 0xfdd696;
    poly(g, c, [u, -1.63, u + 0.24, -1.63, b + 0.31, -1.23, b, -1.23]);
    poly(g, c, [b, -1.23, b + 0.31, -1.23, b + 0.155, -1.09]);
  }
  rect(g, ink, x - 0.09, -1.66, 1.78, 0.06);
  rect(g, 0xffd183, x - 0.26, -1.26, 2.17, 0.038);
}

// A persimmon-coloured wine pennant, blown inland. Its silhouette differs from an anchor.
function pennant(g, x) {
  rect(g, 0x4b3025, x - 0.036, -1.96, 0.072, 1.9);
  rect(g, pale, x - 0.031, -1.91, 0.023, 1.78, 0.75);
  g.beginFill(0xb76526).drawCircle(x, -1.99, 0.066).endFill();
  poly(g, 0xa63a23, [x + 0.032, -1.91, x + 0.48, -1.99, x + 0.73, -1.9, x + 1.07, -1.95,
    x + 0.92, -1.72, x + 1.06, -1.5, x + 0.56, -1.55, x + 0.37, -1.6, x + 0.032, -1.53]);
  poly(g, pale, [x + 0.18, -1.74, x + 0.37, -1.92, x + 0.57, -1.75, x + 0.37, -1.63]);
  rect(g, red, x + 0.326, -1.815, 0.09, 0.094);
}

// The mill casing, brace and foam stay in the static bank layer. Six double spokes
// and their cups make a single small rotating geometry on the other layer.
function millRadius(level) {
  const d = level.water - level.road.right.y;
  return level.chapter !== 2 && d >= 2.35 ? Math.min(1.22, d * 0.364) : 0;
}

function watermill(parent, x, r, p) {
  const support = sheet(parent, x, -r * 0.71, r).graphics;
  support.lineStyle(0.15, 0x42291d).drawCircle(0, 0, 0.93);
  support.lineStyle(0.064, 0xcd8c45).drawCircle(0, 0, 0.94);
  support.lineStyle(0.048, 0xe3b267).drawCircle(0, 0, 0.73);
  for (const k of [-1, 1]) {
    support.lineStyle(0.142, 0x533220).moveTo(0, 0).lineTo(k * 0.52, 0.93);
    support.lineStyle(0.052, 0xd9a55c).moveTo(0, 0).lineTo(k * 0.52, 0.93);
  }
  support.lineStyle(0.06, ink).beginFill(0xbb7838).drawCircle(0, 0, 0.187).endFill();
  support.lineStyle(0, 0, 0);
  support.beginFill(0xffdf83).drawCircle(0, 0, 0.075).endFill();
  const foam = sheet(parent, x, 0, r).graphics;
  wash(foam, -0.83, 0, 1.66, 0.47, ink, p.deep, 0.76, 0);
  rect(foam, p.light, -0.87, 0, 1.69, 0.051, 0.93);
  rect(foam, pale, -0.94, 0.09, 0.82, 0.036, 0.76);
}

function paddles(parent, x, r) {
  const wheel = sheet(parent, x, -r * 0.71, r), g = wheel.graphics;
  for (let i = 0; i < 12; i++) {
    const a = Math.PI * i / 6, u = Math.cos(a), v = Math.sin(a);
    g.lineStyle(0.075, 0x86542f).moveTo(u * 0.19, v * 0.19).lineTo(u, v);
    g.lineStyle(0.034, 0xd5a661).moveTo(u * 0.19, v * 0.19).lineTo(u, v);
    g.lineStyle(0.075, 0xc18141).moveTo(u - v * 0.17, v + u * 0.17).lineTo(u + v * 0.06, v - u * 0.06);
  }
  return wheel;
}

function railing(g, p, d, region, side) {
  const x = d + 0.59;
  const paint = region === 0 || region === 1 ? 0x91856d : p.timber;
  // Low balustrade, interrupted at the bridgehead by a lamp on a timber bracket.
  for (const y of [-0.39, -0.13]) {
    rect(g, ink, d + 0.4, y, 11, 0.09);
    rect(g, paint, d + 0.4, y, 11, 0.055);
    rect(g, pale, d + 0.4, y - 0.016, 11, 0.02, 0.82);
  }
  for (let i = 0; i < 10; i++) {
    const u = x + i * 1.18;
    rect(g, ink, u - 0.08, -0.55, 0.17, 0.55);
    rect(g, paint, u - 0.08, -0.55, 0.11, 0.55);
    rect(g, pale, u - 0.11, -0.56, 0.23, 0.041);
    poly(g, p.roof, [u - 0.14, -0.56, u, -0.69, u + 0.14, -0.56]);
  }
  if (side > 0) return pennant(g, x + 0.21);
  rect(g, ink, x - 0.056, -1.86, 0.112, 1.8);
  rect(g, p.timber, x - 0.039, -1.83, 0.046, 1.42);
  rect(g, ink, x - 0.52, -1.76, 0.73, 0.081);
  poly(g, ink, [x - 0.36, -1.68, x, -1.63, x, -1.34]);
  lantern(g, x - 0.385, -1.56, 0.49);
}

function stoneWall(g, p, rnd, w, h) {
  // Large ashlar courses. Keep the detail in a fixed number of metres at the edge.
  const foot = Math.min(15, h);
  wash(g, 0, 0, w, foot, p.stone, ink);
  for (let row = 0, y = 0.18; y < foot; row++, y += 0.46) {
    const t = 1 - y / foot;
    let x = 0;
    while (x < w) {
      const len = Math.min(w - x, 0.94 + rnd() * 0.52 - (row % 2 && !x ? 0.48 : 0));
      const b = Math.min(y + 0.46, h);
      rect(g, ink, x, y, len, b - y, 0.12 + rnd() * 0.28);
      rect(g, ink, x, b - 0.03, len, 0.03, 0.68);
      rect(g, ink, x, y, 0.025, b - y, 0.65);
      if (len > 0.15) poly(g, pale, [x + 0.02, y, x + len - 0.04, y, x + len - 0.12, y + 0.055, x + 0.055, y + 0.036], 0.18 + 0.47 * t);
      x += len;
    }
  }
  rect(g, ink, 0, 0.12, w, 0.22, 0.42);
  rect(g, ink, 0, 0.08, 0.16, foot - 0.08, 0.63);
  rect(g, pale, 0.16, 0.08, 0.034, foot - 0.08, 0.53);
}

// Recessed flood arches, not building targets. Stones radiate from the spring line.
function arcade(g, p, rnd, x, y, r, bottom) {
  const n = 13, outer = r + 0.32;
  const at = (i, radius) => [x - Math.cos(Math.PI * i / n) * radius, y - Math.sin(Math.PI * i / n) * radius];
  const curve = [];
  for (let i = 0; i <= n; i++) curve.push(...at(i, r));
  poly(g, 0x122e33, [...curve, x + r, bottom, x - r, bottom]);
  const vault = [];
  for (let i = 0; i <= n; i++) vault.push(...at(i, r - 0.21));
  poly(g, 0x0a2224, [...vault, x + r - 0.21, bottom, x - r + 0.21, bottom]);
  wash(g, x - r, y, 2 * r, bottom - y, p.deep, p.light, 0, 0.5);
  for (let i = 0; i < 5; i++) rect(g, p.light, x - r + rnd() * r, bottom - 0.25 - rnd() * (bottom - y) * 0.48, r * 0.61, 0.028, 0.35);
  for (let i = 0; i < n; i++) {
    const a = at(i, outer), b = at(i + 1, outer), c = at(i + 1, r), d = at(i, r);
    poly(g, p.stone, [...a, ...b, ...c, ...d]);
    poly(g, pale, [...a, ...b, ...c, ...d], i === 6 ? 0.58 : rnd() * 0.27);
    poly(g, ink, [...a, ...d, d[0] - 0.027, d[1] - 0.026], 0.91);
    poly(g, pale, [...a, ...b, ...at(i + 1, outer - 0.064)], 0.7);
  }
  for (const dx of [r, -outer]) {
    rect(g, p.stone, x + dx, y, outer - r, bottom - y);
    for (let v = y; v < bottom; v += 0.46) rect(g, ink, x + dx, v, outer - r, 0.04, 0.63);
    rect(g, pale, x + dx - 0.034, y - 0.04, 0.4, 0.11, 0.95);
  }
}

function rock(g, p, rnd, x, y, w, h) {
  const l = x + w * (0.08 + rnd() * 0.2), m = x + w * 0.61, b = y + h;
  poly(g, ink, [x, b, l, y + h * 0.1, m, y, x + w, y + h * 0.29, x + w * 1.05, b]);
  poly(g, p.stone, [x, b * 0.99, l, y + h * 0.1, m, y, m - w * 0.13, b], 0.41 + rnd() * 0.46);
  poly(g, p.moss, [l, y + h * 0.1, m, y, x + w, y + h * 0.29, m - w * 0.06, y + h * 0.21, l - w * 0.02, y + h * 0.34]);
  poly(g, p.leaf, [l, y + h * 0.09, m, y, x + w * 0.88, y + h * 0.19, m, y + h * 0.11, l, y + h * 0.16]);
  for (let i = 0; i < 3; i++) {
    const u = l + rnd() * (m - l);
    poly(g, ink, [u, y + h * 0.32, u + w * 0.028, y + h * 0.37, u - w * 0.09, b], 0.58);
  }
}

function cliff(g, p, rnd, depth, side) {
  const high = depth > 8;
  for (let i = 0; i < 11; i++) {
    const x = high ? 2.6 + i * 1.8 : 5.9 + i * 1.06;
    const y = high ? 0.18 + rnd() * 2.26 : 0.17 + rnd() * 0.23;
    rock(g, p, rnd, x, y, high ? 2.1 + rnd() * 1.76 : 2.12, depth - y + 0.4);
    if (high) {
      foliage(g, p, rnd, x + 1.18, y + 0.42, 0.4 + rnd() * 1.27);
      rock(g, p, rnd, x - 0.81, 0.26, 1.64 + rnd() * 1.26, 0.55 + rnd() * 1.83);
    }
  }
  for (let i = 0; i < 9; i++) {
    const y = depth * (0.72 + rnd() * 0.29), x = 0.38 + i * (high ? 1.96 : 1.16);
    if (side > 0 && !high && x < 3.1) continue;
    rock(g, p, rnd, x, y, high ? 3.41 : 2.6, depth + 0.64 - y);
    foliage(g, p, rnd, x + 0.91, y + 0.01, 0.25 + rnd() * 0.54);
  }
  // Thin streams descending the Shu Road cliffs; bright foam meets the river level.
  if (high) {
    const streams = side > 0 ? [6.4] : [4.1, 11.3];
    for (const start of streams) {
      const x = start + rnd() * 1.8, y = 0.7 + rnd() * depth * 0.5;
      const width = side > 0 ? 1.12 : 0.55;
      poly(g, p.light, [x, y, x + width, y, x + width + 0.31, depth, x - 0.26, depth], 0.85);
      rock(g, p, rnd, x - 0.56, y - 0.66, 1.6 + width, 0.76);
      foliage(g, p, rnd, x + width, y - 0.36, 0.71);
      for (let j = 0; j < 5; j++) {
        const u = x + rnd() * width;
        poly(g, pale, [u, y, u + 0.07, y, u + rnd() * 0.6 - 0.3, depth], 0.62);
      }
      for (let j = 0; j < 5; j++) g.beginFill(0xcdeade, 0.74).drawEllipse(x - 0.48 + j * 0.3, depth - rnd() * 0.45, 0.58, 0.47).endFill();
    }
  }
}

// Stone courses, a projecting cap, moss and trailing vines make the bank lip a clear attachment point.
function bank(parent, level, p, side, rnd) {
  const start = side < 0 ? level.road.left : level.road.right;
  const s = sheet(parent, start.x, start.y);
  s.scaleX = side;
  const d = level.water - start.y, ch = level.chapter;
  town(s, p, rnd, ch, side);
  const g = sheet(s).graphics;
  rect(g, ink, 0, 0, 42, d + 0.16);
  stoneWall(g, p, rnd, ch === 2 ? 5.7 : 8.3, d + 0.15);
  if (ch !== 2 && d >= 2.35) {
    const radius = Math.min(1.1, (d - 0.64) * 0.42);
    if (side < 0) {
      for (let i = 0; i < 2; i++) arcade(g, p, rnd, 2.24 + i * 3.06, 0.93 + radius, radius, d + 0.2);
    } else {
      arcade(g, p, rnd, 2.56, 0.84 + radius * 1.33, radius * 1.33, d + 0.2);
    }
  }
  cliff(g, p, rnd, d, side);
  railing(g, p, ch === 2 ? 2.2 : 0.24, ch, side);
  rect(g, ink, 0, -0.07, 42, 0.32);
  rect(g, 0x928571, 0, -0.05, 42, 0.21);
  rect(g, pale, 0, -0.076, 42, 0.054);
  rect(g, p.stone, 0, 0.19, 42, 0.032);
  for (let i = 0; i < 19; i++) rect(g, ink, 0.54 + i * 0.74, -0.04, 0.026, 0.19, 0.69);
  for (let i = 0; i < 11; i++) {
    const x = 0.39 + i * 1.03 + rnd() * 0.68;
    const h = 0.17 + rnd() * (side < 0 ? 0.42 : 0.92);
    for (let j = 0; j < 6; j++) {
      const u = x + rnd() * 0.43;
      poly(g, j % 2 ? p.moss : p.leaf, [u, 0.12, u + 0.11, 0.22, u - 0.07, 0.24 + h * rnd()], 0.84);
    }
  }
  for (let i = 0; i < 5; i++) foliage(g, p, rnd, i * 1.81 + 0.6, 0.25, 0.15 + rnd() * 0.21);
  for (const x of lamps(side)) {
    rect(g, p.timber, x, 0.17, 0.1, 0.25);
    lantern(g, x + 0.05, 0.3, 0.31);
  }
}

function lamps(side) {
  return side < 0 ? [1.4, 3.6, 5.8, 8] : [0.82, 4.67, 5.14, 7.83];
}

// Close reeds and lily pads keep the flooded riverbed visible beneath a long span in portrait.
function reeds(g, p, rnd, x, y, r) {
  for (let i = 0; i < 13; i++) {
    const dx = (rnd() - 0.5) * r, u = x + dx, v = y - r * (0.25 + rnd() * 0.85);
    const h = (y - v) * 0.63, d = r * (rnd() - 0.5) * 0.82;
    const color = i % 3 === 0 ? p.leaf : i % 3 === 1 ? p.moss : 0x284844;
    g.beginFill(color, 0.93).moveTo(u, y).curveTo(u + d * 0.18, y - h, u + d, v)
      .curveTo(u + d * 0.12, y - h * 0.76, u - r * 0.073, y).lineTo(u, y).endFill();
    if (i % 5 === 1)
      poly(g, 0xe0b774, [u + d, v, u + d - 0.047 * r, v - 0.15 * r, u + d - 0.034 * r, v - 0.32 * r, u + d + 0.056 * r, v - 0.13 * r]);
  }
}

function waterGarden(parent, p, rnd, level, depth) {
  const g = sheet(parent).graphics, span = level.span;
  const w = (span + 6) * 0.08;
  for (const side of [-1, 1]) {
    const x = side < 0 ? -2.84 : span + 2.84;
    for (let i = 0; i < 2; i++) {
      const v = depth + w * (0.41 + rnd() * 0.4) + i * 2.65 * w;
      reeds(g, p, rnd, x, v, w * 0.87);
      for (let j = 0; j < 8; j++) {
        const u = x - side * w * (rnd() * 2.2 - 0.14), y = v + rnd() * w * 0.46;
        const r = w * (0.23 + rnd() * 0.52);
        g.beginFill(0x082d31, 0.68).drawEllipse(u - r / 2, y + r * 0.055, r, r * 0.22).endFill();
        g.beginFill(j % 2 ? p.moss : p.leaf, 0.82).drawEllipse(u - r / 2, y, r, r * 0.18).endFill();
        poly(g, ink, [u, y + r * 0.08, u + r * 0.26, y, u + r * 0.43, y + r * 0.03]);
        if (j % 4 === 0) {
          for (const k of [-1, 0, 1]) poly(g, k === 0 ? 0xffeed5 : 0xffac98, [u, y + r * 0.06,
            u + (k * 0.14 - 0.09) * r, y - r * 0.09, u + k * 0.22 * r, y + (k === 0 ? -0.32 : -0.19) * r,
            u + (k * 0.14 + 0.09) * r, y - r * 0.12]);
        }
      }
    }
  }
  // Shimmering veins of ochre and celadon; little shoals wander under them.
  const edge = -14, width = span + 28;
  for (let i = 0; i < 95; i++) {
    const x = edge + rnd() * width, y = depth + Math.pow(rnd(), 2) * (span * 0.53 + 4), l = 0.5 + rnd() * w;
    poly(g, i % 3 ? p.light : pale, [x, y, x + l * 0.43, y - w * 0.018, x + l, y, x + l * 0.5, y + w * 0.014], 0.12 + 0.21 * rnd());
  }
}

// The fish keep their own scales and headings, baked into one shoal in local
// coordinates. Crossing a frame moves one object instead of five children.
function koi(motion, rnd, span, depth) {
  const w = (span + 6) * 0.08, shoal = sheet(motion, span * 0.48, depth + w * 0.71), g = shoal.graphics;
  let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
  for (let i = 0; i < 5; i++) {
    const x = w * (i - 2) * 0.48, y = w * (rnd() - 0.38), s = w * (0.45 + rnd() * 0.41);
    const angle = (-17 + rnd() * 35) * Math.PI / 180, u = s * Math.cos(angle), v = s * Math.sin(angle);
    const at = (a, b) => {
      const px = x + u * a - v * b, py = y + u * b + v * a;
      left = Math.min(left, px); right = Math.max(right, px);
      top = Math.min(top, py); bottom = Math.max(bottom, py);
      return [px, py];
    };
    const tone = i % 3 ? 0xfa9650 : 0xf8da9e;
    g.beginFill(tone, 0.94).moveTo(...at(-0.47, 0.01))
      .curveTo(...at(0.12, -0.21), ...at(0.39, 0.02))
      .curveTo(...at(0.11, 0.18), ...at(-0.47, 0.01)).endFill();
    poly(g, tone, [...at(-0.38, 0), ...at(-0.62, -0.1), ...at(-0.56, -0.01), ...at(-0.61, 0.16)], 0.86);
    poly(g, 0xf7d5ab, [...at(-0.03, 0), ...at(-0.09, 0.18), ...at(0.13, 0.02)], 0.9);
    g.beginFill(0xa24030).drawCircle(...at(0.18, -0.005), s * 0.042).endFill();
  }
  return { shoal, left, right, top, bottom };
}

function sparkles(g, rnd, span, depth, bright, count) {
  for (let i = 0; i < count; i++) {
    const y = 0.08 + rnd() * depth * 0.83;
    const x = i < bright ? span * 0.61 + (rnd() - 0.5) * 2.6 : rnd() * (span + 36) - 18;
    const length = 0.11 + rnd() * 0.56, h = i < bright ? 0.044 : 0.03;
    poly(g, i < bright ? 0xffebac : 0xadf0da,
      [x, y, x + length, y, x + length * 0.89, y + h, x + length * 0.06, y + h], 0.36 + rnd() * 0.45);
  }
}

function river(parent, level, p, rnd) {
  const { span, water, bed } = level, depth = bed - water;
  const s = sheet(parent, 0, water), g = s.graphics;
  rect(g, p.deep, -42, 0, span + 84, depth + 42);
  wash(g, -42, 0, span + 84, depth, p.light, p.deep);
  const l = -18, r = span + 18;
  // Reflections at the wet faces, broken near the waterline.
  for (const side of [-1, 1]) {
    const x = side < 0 ? -25 : span;
    wash(g, x, 0, 25, depth, ink, p.deep, 0.86, 0.05);
    for (let i = 0; i < 24; i++) {
      const u = x + 25 * rnd(), h = (0.34 + rnd() * 0.64) * depth;
      poly(g, ink, [u, 0, u + 1.06, 0, u + 0.86, h * 0.66, u + 0.23, h], 0.19);
    }
    for (const lamp of lamps(side)) {
      const u = (side === -1 ? 0 : span) + lamp * side;
      for (let j = 0; j < 7; j++) {
        const q = u - 0.21 + rnd() * 0.17;
        rect(g, j % 3 ? 0xf8ae59 : 0xff6029, q, 0.05 + depth * j * 0.081, 0.18 + rnd() * 0.28, 0.052, 0.74 - j * 0.052);
      }
    }
  }
  for (let i = 0; i < 95; i++) {
    const x = l + rnd() * (r - l), y = rnd() * depth;
    const w = 0.44 + rnd() * 2.6, h = 0.047 + rnd() * 0.1;
    poly(g, i % 3 ? p.light : ink, [x, y, x + w * 0.22, y - h * 0.2, x + w, y, x + w * 0.44, y + h * 0.57], 0.26);
  }
  // Submerged pebbles briefly define the invert when building piers.
  for (let i = 0; i < span + 24; i++) {
    const x = i - 12, y = depth - rnd() * 0.14;
    poly(g, ink, [x, depth + 0.06, x + 0.29, y, x + 0.68, y - 0.058, x + 1.11, depth + 0.06], 0.31);
  }
  wash(g, -42, depth, span + 84, 0.74, ink, p.deep, 0.37, 0);
  wash(g, -42, depth + 0.4, span + 84, 0.55 * span + 3, p.deep, ink);
  rect(g, pale, 0, 0, span, 0.052, 0.82);
  waterGarden(s, p, rnd, level, depth);
  const radius = millRadius(level);
  if (radius) watermill(s, span + 2.56, radius, p);
  sparkles(g, rnd, span, depth, 10, 42);
}

// Movements are sampled from simulation time, not wall time. A slow replay
// and a normal replay therefore show the same pose at each simulation step.
export function paintWaterMotion(parent, level, rnd) {
  const { span, water, bed } = level, depth = bed - water;
  const motion = parent.waterMotion = sheet(parent, 0, water);
  const radius = millRadius(level);
  const mill = radius ? paddles(motion, span + 2.56, radius) : null;
  const { shoal, left, right, top, bottom } = koi(motion, rnd, span, depth);
  const originX = shoal.x, originY = shoal.y;
  const glitter = sheet(motion);
  sparkles(glitter.graphics, rnd, span, depth, 16, 24);
  let last = -1;
  parent.advance = (time, rect = parent.viewRect) => {
    const frame = Math.floor(time * 12 + 1e-6);
    if (frame === last && time !== 0) return;
    last = frame;
    const t = frame / 12, cam = parent.parent;
    const x = originX + Math.sin(t * 0.24) * (0.32 + span * 0.073);
    const y = originY + Math.sin(t * 0.91) * 0.14;
    // The bank camera is uniformly scaled and translated. At rest leave everything
    // available to pan/zoom, since the editor runs on demand with no animation ticks.
    if (time && rect && cam) {
      const z = cam.scaleX, x0 = (rect.x - cam.x) / z, x1 = x0 + rect.w / z;
      const y0 = (rect.y - cam.y) / z - water, y1 = y0 + rect.h / z;
      shoal.visible = x + right >= x0 && x + left <= x1 && y + bottom >= y0 && y + top <= y1;
      glitter.visible = y0 <= depth && y1 >= 0;
      if (mill) mill.visible = mill.x + radius * 1.16 >= x0 && mill.x - radius * 1.16 <= x1 &&
        y0 <= radius * 0.45 && y1 >= -radius * 1.87;
    } else {
      shoal.visible = glitter.visible = true;
      if (mill) mill.visible = true;
    }
    if (mill?.visible) mill.rotation = t * 22;
    if (shoal.visible) {
      shoal.x = x;
      shoal.y = y;
    }
    if (glitter.visible) {
      glitter.x = Math.sin(t * 1.48) * 0.3;
      glitter.alpha = 0.8 + Math.cos(t * 2.4) * 0.2;
    }
  };
}

/** Only stationary Graphics live here. Motion is driven separately by the crossing. */
export function paintBanks(level, rnd) {
  const scene = new Sprite();
  const p = REGIONS[level.chapter] ?? REGIONS[0];
  bank(scene, level, p, -1, rnd);
  bank(scene, level, p, 1, rnd);
  river(scene, level, p, rnd);
  return scene;
}
