// 画：全部用代码画，单位是米（画在一个按比例放大的容器里）。笔法学界画：尺子画的直线、工整的木构、墨线勾边；
// 背景是青绿山水。静止的东西（山、水、岸、网格）每关只画一次；杆件、车、碎木每帧只挪位置、改透明度，不重画。
// Painting, all in code, in metres (inside a container scaled up to the stage). The manner is ruled-line painting:
// straight lines drawn with a rule, neat timberwork, ink outlines; the background blue-and-green landscape. What does
// not move (hills, water, banks, the grid) is painted once a level; members, carts and debris only move and fade each
// frame, and are not painted again.
import { Sprite } from '@egret/engine';
import { createShader2D, createShaderMaterial2D } from '@egret/engine/shader2d';
import { paintBanks, paintWaterMotion } from './river.mjs';
import { MATERIALS } from '../sim/materials.mjs';
import { C } from './kit.mjs';

const INK = C.ink;

/** A small seeded random for the painting, so a level looks the same each time. */
export function seeded(text) {
  let s = 0;
  for (const ch of String(text)) s = (Math.imul(s, 31) + ch.charCodeAt(0)) >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

/** The five chapters use their own mineral-pigment palette. */
const REGIONS = [
  { sky:0xc8d5c7, light:0xf5e8c9, far:0xb2c6b8, mid:0x90b1aa, near:0x71978a, water:0x6aa3a0, wet:0x377674, earth:0xb9a487, deep:0x7b6955, grass:0x678452, roof:0x475f60 },
  { sky:0xdacba7, light:0xffefcf, far:0xc5b9a2, mid:0xb6a486, near:0x9f9578, water:0x849e9d, wet:0x4c7779, earth:0xc3ad8b, deep:0x897258, grass:0x808d60, roof:0x526267 },
  { sky:0xa9b7bc, light:0xe8d8b5, far:0xaababb, mid:0x819fa3, near:0x657f7e, water:0x67958f, wet:0x365f60, earth:0x9d927e, deep:0x605b55, grass:0x657a5a, roof:0x354d54 },
  { sky:0xaccacb, light:0xf6dfb7, far:0xb6c5ba, mid:0x86aaa9, near:0x61938d, water:0x76acad, wet:0x397e80, earth:0xbba17d, deep:0x776451, grass:0x6e8657, roof:0x50696a },
  { sky:0xbbd3c5, light:0xf6e5bf, far:0xb6c7af, mid:0x8bb29d, near:0x6e9a80, water:0x6b9c91, wet:0x376f67, earth:0xb39b75, deep:0x756451, grass:0x6b8856, roof:0x3d605a }
];

function polygon(g, points, colour, alpha = 1) {
  g.beginFill(colour, alpha).moveTo(points[0][0], points[0][1]);
  for (const [x, y] of points.slice(1)) g.lineTo(x, y);
  g.lineTo(points[0][0], points[0][1]).endFill();
}

/** A continuous painted ridge with restrained folds, concentrated near the actual working space. */
function ridge(g, rnd, x0, x1, floor, height, tint, facet, limit, interval) {
  const points = [[x0, floor], [-14, floor - height * 0.13]];
  const detailRight = Math.min(x1, limit + 14);
  for (let left = -14; left < detailRight; ) {
    const end = Math.min(detailRight, left + interval * (0.8 + rnd() * 0.6));
    const w = end - left;
    const peak = floor - height * (0.62 + rnd() * 0.38);
    points.push([left + w * 0.16, floor - height * 0.29], [left + w * 0.43, peak],
      [left + w * 0.63, peak + height * 0.16], [left + w * 0.78, peak + height * 0.4],
      [end, floor - height * (0.06 + rnd() * 0.18)]);
    left = end;
  }
  points.push([x1, floor - height * 0.13], [x1, floor]);
  polygon(g, points, tint);
  for (let index = 3; index < points.length - 3; index += 5) {
    const [x, y] = points[index];
    polygon(g, [[x, y + height * 0.045], points[index + 2],
      [points[index + 3][0], floor], [x + interval * 0.18, floor - height * 0.16]], facet, 0.6);
  }
}

/** The background is drawn once per scene; construction stays in the original level coordinates. */
export function paintScenery(level) {
  const s = new Sprite(), backdrop = new Sprite(), rnd = seeded(level.id);
  s.addChild(backdrop);
  s.backdrop = backdrop;
  let g = backdrop.graphics;
  const palette = REGIONS[level.chapter] ?? REGIONS[0];
  const left = -40, right = level.span + 40;
  const top = level.area.y0 * 0.5 - 40, bottom = level.bed + 40;
  const roadMin = Math.min(level.road.left.y, level.road.right.y);
  const horizon = roadMin + Math.min(4.2, level.water * 0.35 + 1.5);
  const bandTop = roadMin - (level.chapter === 2 ? 16 : 9);
  g.beginFill(palette.sky).drawRect(left, top, right - left, Math.max(0, bandTop - top)).endFill();
  for (let i = 0; i < 6; i++) {
    const y = bandTop + (horizon - bandTop) * i / 6;
    g.beginFill(mixColour(palette.light, palette.sky, i / 5))
      .drawRect(left, y, right - left, (horizon - bandTop) / 6 + 0.016).endFill();
  }
  g.beginFill(palette.light).drawRect(left, horizon, right - left, bottom - horizon).endFill();
  g.beginFill(0xffe4b3, 0.75).drawCircle(level.span * 0.66 + 0.8,
    roadMin - (level.chapter === 2 ? 7 : 5), level.chapter === 2 ? 1.32 : 0.85).endFill();
  const heights = level.chapter === 2 ? [12, 9, 6.2] : [6.4, 4.7, 3.3];
  ridge(g, rnd, left, right, horizon + 0.2, heights[0], palette.far,
    mixColour(palette.mid, palette.far, 0.28), level.span, 8.8);
  ridge(g, rnd, left - 1, right, horizon + 1.4, heights[1], palette.mid,
    mixColour(palette.near, palette.mid, 0.2), level.span, 7.5);
  ridge(g, rnd, left - 2, right, horizon + 4.2, heights[2], palette.near,
    mixColour(palette.deep, palette.near, 0.16), level.span, 6.7);
  s.addChild(paintBanks(level, seeded('banks/' + level.id)));
  paintWaterMotion(s, level, seeded('water/' + level.id));
  const foreground = new Sprite();
  s.addChild(foreground);
  g = foreground.graphics;
  // Individual fallback trees can be replaced by the illustrated sprites, without touching the engineering world.
  s.trees = [[-4.32,level.road.left.y],[level.span+5.19,level.road.right.y]].map(([x,y],index) => {
    const node = new Sprite();
    s.addChild(node);
    willow(node.graphics,x,y,rnd,palette,level.chapter);
    return { node,x,y,index };
  });
  for (const [x, y] of level.towers) tower(g, x, y, x < level.span / 2 ? level.road.left.y : level.road.right.y, palette);

  // Engineering marks are deliberately drawn after the landscape.
  if (level.channel) {
    const ch = level.channel, topY = level.water - ch.clear;
    g.lineStyle(0.06, C.cinnabar, 0.9);
    for (const x of [ch.x0, ch.x1]) g.moveTo(x, level.water + 0.3).lineTo(x, topY);
    for (let x = ch.x0; x < ch.x1; x += 0.4) g.moveTo(x, topY).lineTo(Math.min(ch.x1, x + 0.22), topY);
    g.lineStyle(0, 0, 0);
  }
  for (const p of level.piers) {
    const x = p.x * 0.5, y = p.top * 0.5;
    g.lineStyle(0.04, INK, 0.45);
    for (let yy = y; yy < level.bed; yy += 0.35)
      g.moveTo(x - 0.6, yy).lineTo(x - 0.6, Math.min(level.bed, yy + 0.18))
        .moveTo(x + 0.6, yy).lineTo(x + 0.6, Math.min(level.bed, yy + 0.18));
    g.lineStyle(0, 0, 0);
  }
  for (const [gx, gy] of level.anchors) {
    const x = gx * 0.5, y = gy * 0.5;
    const radius = Math.min(0.38, 0.23 + level.span * 0.004);
    g.beginFill(0x132c2d, 0.85).drawCircle(x, y, radius + 0.043).endFill();
    g.beginFill(0xffdf9a).drawCircle(x, y, radius).endFill();
    g.lineStyle(0.035, INK, 0.92).beginFill(C.cinnabar).drawCircle(x, y, radius * 0.79).endFill();
    g.lineStyle(0, 0, 0);
    const pin = radius * 0.32;
    polygon(g, [[x, y - pin], [x + pin, y], [x, y + pin], [x - pin, y]], 0xfff1c7);
  }
  return s;
}

/**
 * Fine ruled lines every half metre over the area that may be built in, a little stronger every two metres: a sprite
 * of its own, hidden while a test crossing runs.
 */
export function paintGrid(level) {
  const s = new Sprite(),
    g = s.graphics;
  const a = level.area,
    x0 = a.x0 * 0.5,
    x1 = a.x1 * 0.5,
    y0 = a.y0 * 0.5,
    y1 = a.y1 * 0.5;
  // Only over open air and water: the lines stop at the banks' tops.
  const top = (x) => {
    let t = Infinity;
    for (const r of level.ground) if (x > r.x0 - 1e-6 && x < r.x1 + 1e-6) t = Math.min(t, r.y0);
    return t;
  };
  for (let x = x0; x <= x1 + 1e-6; x += 0.5) {
    const strong = Math.abs(x / 2 - Math.round(x / 2)) < 1e-6,
      end = Math.min(y1, top(x));
    if (end > y0) g.lineStyle(strong ? 0.019 : 0.013, INK, strong ? 0.16 : 0.078).moveTo(x, y0).lineTo(x, end);
  }
  for (let y = y0; y <= y1 + 1e-6; y += 0.5) {
    const strong = Math.abs(y / 2 - Math.round(y / 2)) < 1e-6;
    g.lineStyle(strong ? 0.019 : 0.013, INK, strong ? 0.16 : 0.078);
    // Walk along the row, drawing where it is above the ground.
    let from = null;
    for (let x = x0; x <= x1 + 0.25; x += 0.25) {
      const open = x <= x1 && y <= top(x) + 1e-6;
      if (open && from === null) from = x;
      if (!open && from !== null) {
        g.moveTo(from, y).lineTo(Math.min(x1, x - 0.25), y);
        from = null;
      }
    }
  }
  g.lineStyle(0, 0, 0);
  // Two-metre register marks carry the grid on pale skies and dark reflections alike.
  g.beginFill(INK, 0.54);
  for (let x = 0; x < x1; x += 2) {
    const limit = Math.min(y1, top(x));
    for (let y = Math.ceil(y0 / 2) * 2; y <= limit; y += 2)
      g.drawRect(x - 0.033, y - 0.033, 0.066, 0.066);
  }
  g.endFill();
  return s;
}

/** A colour `t` of the way from `b` to `a` (0 is all b, 1 all a). */
export function mixColour(a, b, t) {
  const ch = (c, k) => (c >> k) & 255;
  const mix = (k) => Math.round(ch(a, k) * t + ch(b, k) * (1 - t));
  return (mix(16) << 16) | (mix(8) << 8) | mix(0);
}

function willow(g, x, y, rnd, palette, chapter) {
  const tall = chapter === 2 ? 3.6 : chapter === 4 ? 3.2 : 2.9;
  const bark = 0x58473b, leaf = palette.grass;
  g.lineStyle(0.06, bark, 0.9);
  polygon(g, [[x - 0.14, y], [x + 0.16, y], [x + 0.03, y - tall * 0.72],
    [x - 0.12, y - tall], [x - 0.21, y - tall * 0.7]], bark);
  g.lineStyle(0.075, bark, 0.85);
  for (let i = 0; i < 5; i++) {
    const dx = (i - 2) * 0.46;
    g.moveTo(x, y - tall * 0.63).curveTo(x + dx * 0.35, y - tall * 0.75, x + dx, y - tall * 0.91);
  }
  g.lineStyle(0, 0, 0);
  const pine = chapter === 1 || chapter === 2;
  for (let i = 0; i < 8; i++) {
    const sx = x + (rnd() - 0.5) * 2.1 - 0.65, sy = y - tall + rnd() * 0.8 - 0.3;
    const width = 0.83 + rnd() * 0.53, height = pine ? 0.3 + rnd() * 0.26 : 0.65 + rnd() * 0.55;
    g.beginFill(mixColour(leaf, palette.near, 0.55 + rnd() * 0.32), 0.95).drawEllipse(sx, sy, width, height).endFill();
  }
  if (!pine) {
    g.lineStyle(0.026, mixColour(leaf, palette.deep, 0.67), 0.88);
    for (let i = 0; i < 17; i++) {
      const sx = x - 1.05 + rnd() * 2.1, sy = y - tall + 0.3 + rnd() * 0.65;
      g.moveTo(sx, sy).curveTo(sx + 0.12, sy + 0.52, sx + 0.07, sy + 0.86 + rnd() * 0.44);
    }
  } else {
    g.lineStyle(0.028, 0x465b48, 0.66);
    for (let i = 0; i < 10; i++) {
      const sx = x - 1.2 + rnd() * 2.2, sy = y - tall - 0.05 + rnd() * 0.85;
      g.moveTo(sx, sy).lineTo(sx + 0.35 + rnd() * 0.24, sy - 0.06);
    }
  }
  g.lineStyle(0, 0, 0);
}

/** Ruled-line architecture: coursed stone, carved wood, lattice and a tiled, upturned roof. */
function tower(g, x, top, road, palette) {
  const w = 2.6, left = x - w / 2, right = x + w / 2, baseTop = top + 1.2;
  const stone = 0x748782, dark = 0x254449;
  if (road > baseTop) {
    g.lineStyle(0.04, INK, 0.8).beginFill(stone).drawRect(left, baseTop, w, road - baseTop).endFill();
    g.lineStyle(0, 0, 0);
    g.beginFill(dark, 0.24).drawRect(right - 0.38, baseTop, 0.38, road - baseTop).endFill();
    g.beginFill(C.white, 0.17).drawRect(left + 0.08, baseTop, 0.25, road - baseTop).endFill();
    g.lineStyle(0.028, dark, 0.7);
    for (let y = baseTop + 0.55, i = 0; y < road; y += 0.55, i++) {
      g.moveTo(left, y).lineTo(right, y);
      for (const j of [x - (i % 2 ? 0.37 : 0.7), x + (i % 2 ? 0.7 : 0.37)])
        g.moveTo(j, y).lineTo(j, Math.min(road, y + 0.55));
    }
    g.lineStyle(0, 0, 0);
    // Cross-braced timber storeys, with a covered gate at road level.
    for (let y = baseTop; y < road - 1.7; y += 1.34) {
      const h = Math.min(1.28, road - y - 1.5);
      g.beginFill(0x112f34).drawRect(left + 0.31, y, w - 0.62, h).endFill();
      g.lineStyle(0.1, 0x9c593a, 1).moveTo(left + 0.35, y).lineTo(right - 0.35, y + h)
        .moveTo(right - 0.35, y).lineTo(left + 0.35, y + h);
      g.lineStyle(0, 0, 0);
      g.beginFill(0x533629).drawRect(left - 0.13, y, w + 0.26, 0.18).endFill();
      g.beginFill(0xf4bc74).drawRect(left - 0.13, y, w + 0.26, 0.055).endFill();
    }
    g.beginFill(0x162e30).moveTo(x - 0.68, road).lineTo(x - 0.68, road - 0.91)
      .curveTo(x - 0.65, road - 1.5, x, road - 1.5).curveTo(x + 0.65, road - 1.5, x + 0.68, road - 0.91)
      .lineTo(x + 0.68, road).lineTo(x - 0.68, road).endFill();
    for (const sign of [-1, 1]) {
      const a = x + 1.43 * sign;
      g.beginFill(0xa13c25).drawRect(a - 0.14, baseTop + 0.06, 0.28, 1.36).endFill();
      g.beginFill(0xffcc65).drawRect(a - 0.1, baseTop + 0.25, 0.2, 0.72).endFill();
    }
  }
  const sill = top + 1.15;
  g.lineStyle(0.045, INK, 0.85).beginFill(0x9c4a36).drawRect(left + 0.22, top + 0.23, w - 0.44, 0.93).endFill();
  g.lineStyle(0, 0, 0);
  for (let i = 0; i < 3; i++) {
    const cx = x - 0.68 + i * 0.68;
    g.beginFill(0x302c2a).drawRect(cx - 0.24, top + 0.38, 0.48, 0.62).endFill();
    g.lineStyle(0.032, 0xc6a16a, 0.9).moveTo(cx, top + 0.38).lineTo(cx, top + 1)
      .moveTo(cx - 0.23, top + 0.64).lineTo(cx + 0.23, top + 0.64);
    g.lineStyle(0, 0, 0);
  }
  g.beginFill(0x693626).drawRect(left + 0.13, sill - 0.09, w - 0.26, 0.12).endFill();
  g.lineStyle(0.05, INK, 0.88);
  g.beginFill(palette.roof).moveTo(left - 0.68, top + 0.2)
    .curveTo(left - 0.29, top + 0.25, left + 0.1, top + 0.04)
    .curveTo(x - 0.72, top - 0.42, x - 0.48, top - 0.54)
    .lineTo(x + 0.48, top - 0.54)
    .curveTo(x + 0.72, top - 0.42, right - 0.1, top + 0.04)
    .curveTo(right + 0.29, top + 0.25, right + 0.68, top + 0.2)
    .lineTo(right + 0.52, top + 0.32).lineTo(left - 0.52, top + 0.32)
    .lineTo(left - 0.68, top + 0.2).endFill();
  g.lineStyle(0.03, 0xc0b09c, 0.63);
  for (let i = 0; i < 9; i++) {
    const t = i / 8, bx = left - 0.45 + t * (w + 0.9);
    g.moveTo(x - 0.38 + t * 0.76, top - 0.47).lineTo(bx, top + 0.22);
  }
  g.lineStyle(0.065, INK, 0.9).moveTo(x - 0.52, top - 0.56).lineTo(x + 0.52, top - 0.56);
  g.lineStyle(0, 0, 0);
  g.beginFill(C.gold).drawCircle(x - 0.53, top - 0.56, 0.06)
    .drawCircle(x + 0.53, top - 0.56, 0.06).endFill();
}

/** Thickness of a member as drawn, metres. */
export const thicknessOf = (material) => ({ plank: 0.26, slab: 0.32, wood: 0.166, bamboo: 0.13, stone: 0.32, rope: 0.082, chain: 0.095 })[material];

/**
 * A member as a sprite lying along +x from 0 to `length`, its middle line on y = 0: its material, and two washes over
 * it (cinnabar for a pull, azurite for a push) whose strength shows how hard it works.
 */
export function paintMember(material, length, { ghost = false, bad = false } = {}) {
  const s = new Sprite();
  const g = s.graphics,
    t = thicknessOf(material),
    m = MATERIALS[material],
    a = ghost ? 0.55 : 1;

  const fill = bad ? C.cinnabar : m.colour;
  const dark = mixColour(0x162129, fill, 0.63), light = mixColour(C.white, fill, 0.52);
  if (material === 'rope') {
    g.lineStyle(t * 1.2, dark, a).moveTo(0, 0).lineTo(length, 0);
    g.lineStyle(t * 0.82, fill, a).moveTo(0, -t * 0.08).lineTo(length, -t * 0.08);
    g.lineStyle(0.012, light, 0.85 * a);
    for (let x = 0.045; x < length - 0.06; x += 0.15) g.moveTo(x, -t * 0.42).lineTo(x + 0.06, t * 0.35);
  } else if (material === 'chain') {
    g.lineStyle(0.062, dark, a);
    for (let x = 0; x < length; x += 0.2) g.drawEllipse(x, -0.048, 0.22, 0.096);
    g.lineStyle(0.012, light, 0.65 * a);
    for (let x = 0.035; x < length - 0.07; x += 0.4) g.moveTo(x, -0.035).lineTo(x + 0.07, -0.035);
  } else {
    g.lineStyle(0.037, dark, 0.98 * a);
    g.beginFill(fill, a).drawRect(0, -t / 2, length, t).endFill();
    g.lineStyle(0, 0, 0);
    // An illuminated upper edge and darker lower face give the member a readable section in elevation.
    g.beginFill(dark, 0.57 * a).drawRect(0, t * 0.09, length, t * 0.39).endFill();
    g.beginFill(light, 0.95 * a).drawRect(0, -t * 0.46, length, t * 0.17).endFill();
    const step = { plank: 0.45, slab: 0.5, bamboo: 0.4, stone: 0.5, wood: 0 }[material];
    if (step) {
      g.lineStyle(0.016, dark, 0.75 * a);
      for (let x = step; x < length - 0.05; x += step) {
        g.moveTo(x, -t / 2).lineTo(x, t / 2);
        if (material === 'bamboo') g.moveTo(x + 0.045, -t * 0.48).lineTo(x + 0.045, t * 0.48);
      }
    }
    if (material === 'wood' || material === 'plank') {
      g.lineStyle(0.013, light, 0.58 * a);
      g.moveTo(0.08, -t * 0.12).curveTo(length * 0.48, t * 0.02, Math.max(0.08, length - 0.05), -t * 0.13);
      g.lineStyle(0.013, dark, 0.52 * a);
      g.moveTo(0.08, t * 0.07).lineTo(Math.max(0.08, length - 0.08), t * 0.02);
    } else if (material === 'slab' || material === 'stone') {
      g.lineStyle(0.012, light, 0.6 * a);
      for (let x = step * 0.4; x < length - 0.08; x += step * 2)
        g.moveTo(x, -t * 0.18).lineTo(Math.min(length, x + step * 0.3), -t * 0.06);
    }
  }
  g.lineStyle(0, 0, 0);
  if (!ghost && material !== 'rope' && material !== 'chain' && length > 0.42) {
    for (const x of [0.13, length - 0.17]) {
      g.beginFill(0x203638, 0.83).drawRect(x - 0.01, -t / 2, 0.075, t).endFill();
      g.beginFill(0xf4c777, 0.94).drawRect(x, -t / 2, 0.032, t * 0.81).endFill();
    }
  }
  g.beginFill(0x242529, a).drawCircle(0, 0, 0.099).drawCircle(length, 0, 0.099).endFill();
  g.beginFill(0xeeb963, a).drawCircle(0, 0, 0.065).drawCircle(length, 0, 0.065).endFill();
  g.beginFill(0x462b1c, a).drawCircle(0, 0, 0.032).drawCircle(length, 0, 0.032).endFill();

  if (!ghost) {
    for (const [colour, key] of [
      [C.cinnabar, 'pull'],
      [C.azurite, 'push']
    ]) {
      const wash = new Sprite();
      wash.graphics.beginFill(colour, 1).drawRect(0, -Math.max(t, 0.08) / 2 - 0.02, length, Math.max(t, 0.08) + 0.04).endFill();
      // Arrowheads face away from the joint under tension, inwards in compression.
      const span = Math.min(.2, length * .18);
      for(const side of [-1,1]){
        const x=length/2+side*span, facing=(key==='pull'?1:-1)*side;
        wash.graphics.lineStyle(.047,0xfff4c7).moveTo(x-facing*span*.62,-.08)
          .lineTo(x,0).lineTo(x-facing*span*.62,.08);
      }
      wash.alpha = 0;
      wash.visible = false;
      s.addChild(wash);
      s[key] = wash;
    }
  }
  s.restLength = length;
  return s;
}

/** Lay a member sprite between two points (metres), stretched to their distance. */
export function lay(sprite, ax, ay, bx, by) {
  sprite.x = ax;
  sprite.y = ay;
  sprite.rotation = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI;
  sprite.scaleX = Math.hypot(bx - ax, by - ay) / (sprite.restLength || 1);
}

// Warn at the same load as the creaking sound. Opposed, stationary
// hatching survives a muted speaker and preserves the bright force arrows.
const overload = createShader2D({
  name: 'strain-hatching',
  uniforms: {
    slant: { type: 'float', value: 1 },
    centre: { type: 'float', value: 0 }
  },
  fragment: `vec4 customFragment(vec4 color, vec2 uv) {
    float line = 3.5 * (localPosition.x + slant * localPosition.y);
    float band = smoothstep(0.28, 0.58, cos(line * 6.283185));
    float clearZone = smoothstep(0.32, 0.39, abs(localPosition.x - centre));
    float amount = band * 0.68 * clearZone * (1.0 - step(0.73, color.g));
    return vec4(mix(color.rgb, vec3(1.0, 0.86, 0.58), amount), color.a);
  }`
});

export function strainInk(scope) {
  return createShaderMaterial2D(scope, { shader: overload });
}

/** Show how hard a member works, −1 (crushing) to 1 (tearing). */
export function showStrain(sprite, strain, ink) {
  const pull = Math.max(0, strain),
    push = Math.max(0, -strain);
  const set = (wash, k) => {
    if (!wash) return;
    const v = k < 0.06 ? 0 : Math.min(0.91, .38 + k * .63);
    wash.visible = v > 0;
    wash.alpha = v;
    const alert = k > .7 && ink ? ink : null;
    if (wash.material !== alert) {
      if (alert) {
        wash.material = alert;
        wash.setShaderParameter('slant', wash === sprite.pull ? 1 : -1);
        wash.setShaderParameter('centre', sprite.restLength / 2);
      } else {
        wash.setShaderParameter('slant', undefined);
        wash.setShaderParameter('centre', undefined);
        wash.material = null;
      }
    }
  };
  set(sprite.pull, pull);
  set(sprite.push, push);
}

/** A floating sampan with planked hull and woven canopy. */
export function paintPontoon() {
  const s = new Sprite(), g = s.graphics;
  g.lineStyle(0.046, INK, 1);
  g.beginFill(0x7f5935).moveTo(-1.1, 0.05).lineTo(1.1, 0.05)
    .curveTo(0.91, 0.5, 0.6, 0.6).lineTo(-0.6, 0.6)
    .curveTo(-0.91, 0.5, -1.1, 0.05).endFill();
  g.lineStyle(0, 0, 0);
  polygon(g, [[-0.95, 0.16], [0.95, 0.16], [0.68, 0.53], [-0.68, 0.53]], 0x563d2a);
  g.lineStyle(0.024, 0xd1ae71, 0.8).moveTo(-0.97, 0.13).lineTo(0.97, 0.13)
    .moveTo(-0.83, 0.37).lineTo(0.83, 0.37);
  g.lineStyle(0.034, INK, 0.9).beginFill(0xc4a76b).moveTo(-0.62, 0.05)
    .curveTo(0, -0.49, 0.62, 0.05).lineTo(-0.62, 0.05).endFill();
  g.lineStyle(0.018, 0x725636, 0.7);
  for (let x = -0.47; x < 0.5; x += 0.15) g.moveTo(x, 0).lineTo(x * 0.8, -0.19);
  g.lineStyle(0.03, INK, 0.9).moveTo(-0.63, 0.06).lineTo(0.63, 0.06);
  g.lineStyle(0, 0, 0);
  return s;
}

/** A pier of staggered stone courses, with beveled sides and a cap under the deck. */
export function paintPier(x, top, bed, water = bed) {
  const s = new Sprite(), g = s.graphics;
  const y1 = bed + 0.5, w = 1.2, left = x - w / 2, right = x + w / 2;
  if (y1 <= top) return s;
  g.lineStyle(0.04, INK, 0.85).beginFill(0x8c9a8d).drawRect(left, top, w, y1 - top).endFill();
  g.lineStyle(0, 0, 0);
  g.beginFill(0x67665d, 0.55).drawRect(right - 0.25, top, 0.25, y1 - top).endFill();
  g.beginFill(C.white, 0.23).drawRect(left + 0.03, top, 0.17, y1 - top).endFill();
  g.lineStyle(0.028, 0x5b5a56, 0.75);
  let row = 0;
  for (let y = top + 0.4; y < y1; y += 0.4, row++) {
    g.moveTo(left, y).lineTo(right, y);
    const split = x + (row % 2 ? -0.18 : 0.17);
    g.moveTo(split, y).lineTo(split, Math.min(y1, y + 0.4));
  }
  g.lineStyle(0.038, INK, 0.9).beginFill(0xc4ba9e).drawRect(left - 0.06, top, w + 0.12, 0.16).endFill();
  g.lineStyle(0, 0, 0);
  g.beginFill(0x213a39).drawRect(left - 0.16, top + 0.12, w + 0.32, 0.14).endFill();
  g.beginFill(0xe4b96c).drawRect(left - 0.11, top + 0.26, w + 0.22, 0.052).endFill();
  for (const side of [left + 0.11, right - 0.16]) g.beginFill(0x233d40, 0.68).drawRect(side, top + 0.33, 0.06, y1 - top - 0.36).endFill();
  if (water < bed) {
    g.beginLinearGradientFill(x, water, x, y1,
      [{ offset: 0, color: 0x1a6961, alpha: 0.67 }, { offset: 1, color: 0x163d42, alpha: 0.98 }])
      .drawRect(left - 0.02, water, w + 0.04, y1 - water + 0.04).endFill();
    g.beginFill(0xfae4ad, 0.83).drawRect(left - 0.27, water, w + 0.54, 0.047)
      .drawRect(left - 0.61, water + 0.12, 0.93, 0.045).drawRect(right - 0.8, water + 0.19, 1.07, 0.033).endFill();
  }
  g.beginFill(0x254244).drawRect(left - 0.18, bed - 0.26, w + 0.36, 0.42).endFill();
  g.beginFill(0xc2cbab, 0.51).drawRect(left - 0.18, bed - 0.3, w + 0.36, 0.055).endFill();
  g.lineStyle(0, 0, 0);
  return s;
}

// Marching feet and turning wheels derive their phase from the physical body's position.
// No independent clock, redraw, timer, or changes to the solver are needed when replaying in slow motion.
function gait(root) {
  const legs = [], wheels = [];
  const joint = (x, y) => {
    const s = new Sprite();
    s.x = x; s.y = y;
    root.addChild(s);
    return s;
  };
  root.advance = (distance) => {
    const stride = Math.sin(distance * 4.62);
    for (const limb of legs) {
      const swing = stride * limb.side;
      limb.node.rotation = swing * limb.arc;
      limb.node.y = limb.y + 0.039 * swing * swing;
    }
    for (const { node, radius } of wheels) node.rotation = (distance / radius) * (180 / Math.PI);
  };
  return {
    step(x, y, h, side, color, hoof = false) {
      const node = joint(x, y), g = node.graphics;
      const width = hoof ? 0.086 : 0.067, knee = hoof ? side * 0.068 : 0.025;
      polygon(g, [[-width, 0], [width, 0], [width * 0.52 + knee, h * 0.52], [0.028, h], [-0.044, h],
        [-0.046 + knee, h * 0.58]], color);
      polygon(g, [[-0.044, h - 0.066], [0.042, h - 0.066], [0.117, h - 0.01], [-0.053, h]], 0x182528);
      if (!hoof) g.beginFill(0xaaa28a).drawRect(-0.041, h * 0.61, 0.088, h * 0.17).endFill();
      legs.push({ node, side, arc: hoof ? 18 : 23, y });
    },
    wheel(x, y, radius) {
      const node = joint(x, y), g = node.graphics;
      g.lineStyle(0.045, INK, 1).beginFill(0x422e23).drawCircle(0, 0, radius).endFill();
      g.lineStyle(0.038, 0xd0a15a, 1).drawCircle(0, 0, radius * 0.83);
      g.lineStyle(0.046, 0xb0763f, 1);
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        g.moveTo(0, 0).lineTo(Math.cos(a) * radius * 0.83, Math.sin(a) * radius * 0.83);
      }
      g.lineStyle(0.04, INK, 1).beginFill(0xffd080).drawCircle(0, 0, radius * 0.22).endFill();
      wheels.push({ node, radius });
    }
  };
}

function figure(g, motion, x, y, h, colour = 0x1a5961, hat = true) {
  motion.step(x - 0.072, y - h * 0.366, h * 0.366, -1, 0x223337);
  motion.step(x + 0.072, y - h * 0.366, h * 0.366, 1, 0x475152);
  const waist = y - h * 0.5, head = y - h * 0.86;
  g.lineStyle(0.026, INK, 0.97);
  polygon(g, [[x - 0.13, y - h * 0.76], [x + 0.14, y - h * 0.78], [x + 0.11, waist],
    [x + 0.2, y - h * 0.33], [x - 0.21, y - h * 0.34], [x - 0.14, waist]], colour);
  g.lineStyle(0.04, 0xffdfa3).moveTo(x - 0.066, y - h * 0.76).lineTo(x + 0.12, waist);
  g.lineStyle(0.062, 0xe68a34).moveTo(x - 0.14, waist).lineTo(x + 0.14, waist);
  g.lineStyle(0.105, colour).moveTo(x - 0.08, y - h * 0.67).lineTo(x + 0.06, y - h * 0.53).lineTo(x + 0.27, y - h * 0.62);
  g.lineStyle(0, 0, 0);
  g.beginFill(0xffbf88).drawCircle(x + 0.04, head, 0.127).drawCircle(x + 0.29, y - h * 0.618, 0.055).endFill();
  g.beginFill(INK).drawCircle(x + 0.106, head - 0.02, 0.022).drawEllipse(x - 0.101, head - 0.11, 0.098, 0.2).endFill();
  if (hat) {
    g.lineStyle(0.024, 0x583e28);
    polygon(g, [[x - 0.32, head - 0.094], [x, head - 0.29], [x + 0.32, head - 0.094]], 0xe2ad56);
    g.lineStyle(0.032, 0xffecb1).moveTo(x - 0.23, head - 0.132).lineTo(x + 0.23, head - 0.132);
  } else g.beginFill(INK).drawEllipse(x - 0.09, head - 0.17, 0.27, 0.115).drawCircle(x - 0.015, head - 0.2, 0.069).endFill();
  g.lineStyle(0, 0, 0);
}

function beast(g, motion, b, ground, ox) {
  const h = ox ? 0.91 : 1.11, y = ground - h, color = ox ? 0x67554b : 0x994a25;
  for (const side of [-1, 1]) {
    const limb = side * (b - 0.18);
    motion.step(limb - 0.11, y + 0.19, h - 0.19, side, 0x312e2c, true);
    motion.step(limb + 0.11, y + 0.19, h - 0.19, -side, color, true);
  }
  g.lineStyle(0.049, 0x2f2920);
  g.beginFill(color).drawEllipse(-b - 0.04, y - 0.35, b * 2 + 0.13, 0.66).endFill();
  g.lineStyle(0.065, 0x342923).moveTo(-b, y - 0.15).curveTo(-b - 0.24, y, -b - 0.34, y + 0.57);
  const nx = b + 0.24, ny = y - (ox ? 0.19 : 0.66);
  g.lineStyle(0, 0, 0);
  polygon(g, [[b - 0.29, y - 0.27], [nx - 0.12, ny - 0.22], [nx + 0.17, ny - 0.14],
    [nx + 0.4, ny + 0.22], [nx + 0.3, ny + 0.32], [nx + 0.005, ny + 0.15], [b - 0.04, y + 0.21]], color);
  if (ox) {
    g.lineStyle(0.071, 0xffda94).moveTo(nx + 0.05, ny - 0.13).curveTo(nx - 0.19, ny - 0.09, nx - 0.28, ny - 0.42);
    g.lineStyle(0, 0, 0);
  } else polygon(g, [[b - 0.42, y - 0.29], [nx - 0.12, ny - 0.24], [nx - 0.05, ny - 0.39],
    [nx, ny - 0.16], [b - 0.14, y - 0.26]], 0x382729);
  g.beginFill(0x302c29).drawEllipse(nx + 0.21, ny + 0.16, 0.23, 0.16).drawCircle(nx + 0.13, ny - 0.01, 0.04).endFill();
  g.lineStyle(0.047, 0xd39a52).moveTo(nx + 0.14, ny + 0.09).lineTo(nx + 0.29, ny - 0.03)
    .moveTo(nx + 0.28, ny + 0.18).curveTo(b, y + 0.18, -b - 0.27, y + 0.02);
  g.lineStyle(0, 0, 0);
  g.beginFill(0x882b1b).drawRect(-0.32, y - 0.36, 0.62, 0.44).endFill();
  g.beginFill(0xf6b951).drawRect(-0.32, y - 0.035, 0.62, 0.055).drawCircle(0, y - 0.19, 0.071).endFill();
}

/** In local wheel coordinates, feet rest at +radius. The same drawings are used in the convoy chooser. */
export function paintPart(part) {
  const s = new Sprite();
  s.bodyArt = s.addChild(new Sprite());
  const g = s.bodyArt.graphics, b = part.base / 2, r = part.radius, motion = gait(s);
  g.beginFill(0x122026, 0.28).drawEllipse(-b - 0.29, r - 0.046, part.base + 0.56, 0.086).endFill();
  switch (part.look) {
    case 'porter':
      figure(g, motion, 0, r, 1.65);
      g.lineStyle(0.055, 0x604025).moveTo(-0.71, r - 1.16).curveTo(0, r - 1.48, 0.71, r - 1.16);
      for (const x of [-0.68, 0.68]) {
        g.lineStyle(0.024, INK).moveTo(x - 0.2, r - 0.73).lineTo(x, r - 1.18).lineTo(x + 0.2, r - 0.73);
        polygon(g, [[x - 0.21, r - 0.73], [x + 0.21, r - 0.73], [x + 0.14, r - 0.42], [x - 0.14, r - 0.42]], 0xd49041);
        g.lineStyle(0.041, 0x774125).moveTo(x - 0.18, r - 0.64).lineTo(x + 0.18, r - 0.64)
          .moveTo(x - 0.16, r - 0.52).lineTo(x + 0.16, r - 0.52);
      }
      break;
    case 'barrow':
      motion.wheel(b - 0.1, 0, r);
      g.lineStyle(0.052, INK).beginFill(0x9d5f34).drawRect(-b + 0.08, -0.55, part.base, 0.32).endFill();
      g.beginFill(0xe6ad6a).drawRect(-b + 0.19, -0.91, 0.72, 0.36).endFill();
      g.moveTo(-b + 0.1, -0.4).lineTo(-b - 0.29, -0.69);
      for (const dx of [0.36, 0.71]) g.moveTo(-b + dx, -0.92).lineTo(-b + dx, -0.28);
      figure(g, motion, -b - 0.54, r, 1.61, 0x883c30);
      break;
    case 'sedan':
      for (const side of [-1, 1]) figure(g, motion, side * b, r, 1.6, 0x8f2a1d, false);
      g.lineStyle(0.063, 0x563521).moveTo(-b - 0.2, r - 1.24).lineTo(b + 0.2, r - 1.24);
      g.lineStyle(0.038, INK).beginFill(0xcc3622).drawRect(-0.56, r - 1.92, 1.12, 1.34).endFill();
      polygon(g, [[-0.73, r - 1.9], [-0.37, r - 2.05], [0, r - 2.32], [0.37, r - 2.05], [0.73, r - 1.9]], 0x8b271b);
      g.lineStyle(0, 0, 0);
      g.beginFill(0xffce72).drawRect(-0.68, r - 1.93, 1.36, 0.08).drawRect(-0.57, r - 0.76, 1.14, 0.095)
        .drawCircle(0, r - 2.31, 0.075).endFill();
      g.lineStyle(0.039, 0xffce72).beginFill(0x572026).drawRect(-0.29, r - 1.71, 0.58, 0.66).endFill();
      for (const dx of [-0.14, 0, 0.14]) g.moveTo(dx, r - 1.71).lineTo(dx, r - 1.06);
      g.moveTo(-0.29, r - 1.35).lineTo(0.29, r - 1.35);
      break;
    case 'horse':
    case 'ox':
      beast(g, motion, b, r, part.look === 'ox');
      break;
    case 'cart':
    case 'oxcart':
    case 'stonecart':
      g.lineStyle(0.05, INK).beginFill(0xa36b36).drawRect(-b - 0.2, -r - 0.33, part.base + 0.4, 0.4).endFill();
      g.moveTo(b + 0.2, -r - 0.15).lineTo(b + 0.84, -r - 0.05);
      if (part.look === 'stonecart') {
        for (let i = 0; i < 3; i++) {
          const x = -b + i * 0.62;
          g.lineStyle(0.047, INK).beginFill(0x919e93).drawRect(x, -r - 0.94, 0.58, 0.61).endFill();
          g.lineStyle(0.047, 0xe1d1a2).moveTo(x + 0.05, -r - 0.89).lineTo(x + 0.53, -r - 0.89);
        }
      } else if (part.look === 'oxcart') {
        g.beginFill(0xd7ac61).drawEllipse(-b - 0.1, -r - 1.15, part.base + 0.2, 0.85).endFill();
        g.lineStyle(0.036, 0x7a4526);
        for (const dx of [-0.48, 0, 0.48]) g.moveTo(dx * 0.72, -r - 1.12).lineTo(dx, -r - 0.23);
      } else {
        g.beginFill(0x285961).drawRect(-b, -r - 1.25, part.base, 0.9).endFill();
        g.beginFill(0x3b3a38).moveTo(-b - 0.2, -r - 1.25).curveTo(0, -r - 1.75, b + 0.2, -r - 1.25).lineTo(-b - 0.2, -r - 1.25).endFill();
        g.lineStyle(0.034, 0xffcb78);
        for (const dx of [-0.54, -0.27, 0, 0.27, 0.54]) g.moveTo(dx, -r - 1.18).lineTo(dx, -r - 0.52);
      }
      motion.wheel(0, 0, r);
      break;
  }
  g.lineStyle(0, 0, 0);
  return s;
}

/** A piece of a broken member, centred, along +x. */
export function paintDebris(material, length, thick) {
  const s = new Sprite(),
    g = s.graphics;
  g.lineStyle(0.02, INK, 0.8).beginFill(MATERIALS[material].colour, 1).drawRect(-length / 2, -thick / 2, length, Math.max(0.05, thick)).endFill();
  g.lineStyle(0, 0, 0);
  return s;
}

/** A trading sampan with ribbed sail, hull planking and rigging. */
export function paintBoat() {
  const s = new Sprite(), g = s.graphics;
  g.lineStyle(0.04, INK, 1);
  g.beginFill(0x765238).moveTo(-1.4, 0).lineTo(1.4, 0)
    .curveTo(1.1, 0.45, 0.8, 0.5).lineTo(-0.8, 0.5)
    .curveTo(-1.1, 0.45, -1.4, 0).endFill();
  g.lineStyle(0, 0, 0);
  polygon(g, [[-1.21, 0.12], [1.21, 0.12], [0.8, 0.43], [-0.8, 0.43]], 0x543827);
  g.lineStyle(0.025, 0xd4b176, 0.76).moveTo(-1.23, 0.11).lineTo(1.23, 0.11);
  g.beginFill(0x174f53, 0.52).drawEllipse(-1.21, 0.39, 2.58, 0.27).endFill();
  g.beginFill(0xffdf95, 0.84).drawRect(-1.43, 0.42, 1.74, 0.045).drawRect(0.58, 0.37, 0.67, 0.036).endFill();
  g.lineStyle(0.06, INK, 0.94).moveTo(0, 0).lineTo(0, -2.6);
  g.lineStyle(0, 0, 0);
  polygon(g, [[0, -2.62], [-0.3, -2.7], [-0.74, -2.59], [-0.4, -2.49], [0, -2.37]], 0xc8492b);
  g.lineStyle(0.04, INK, 0.94);
  g.beginFill(0xd97e43, 0.96).moveTo(0.05, -2.5).curveTo(0.68, -2.51, 1.0, -2.2)
    .lineTo(0.9, -0.5).curveTo(0.55, -0.45, 0.05, -0.6).lineTo(0.05, -2.5).endFill();
  g.lineStyle(0, 0, 0);
  polygon(g, [[0.72, -2.32], [0.97, -2.2], [0.9, -0.5], [0.69, -0.51]], 0xb18e5e, 0.72);
  g.lineStyle(0.027, 0xffe4a9, 0.93);
  for (let y = -2.2; y < -0.6; y += 0.35) g.moveTo(0.05, y).curveTo(0.5, y + 0.095, 0.94, y + 0.08);
  g.lineStyle(0.023, INK, 0.8).moveTo(0, -2.6).lineTo(-1.08, -0.04).moveTo(0.92, -0.49).lineTo(1.13, -0.03);
  g.lineStyle(0, 0, 0);
  return s;
}
