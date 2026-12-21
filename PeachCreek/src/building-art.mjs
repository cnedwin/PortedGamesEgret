// Layered watercolor miniatures. Geometry is drawn once per kind/level/season;
// the town blits small sprites when a map repaint is needed.
import { YAMEN_SIGN } from './sim/i18n.mjs';

const W = 104, H = 88, DETAIL_SCALE = 3;
const MAX_SPRITES = 148;
const sheets = new Map();
import { drawQuay } from './riverfront.mjs';
export { landmarkKey, paintAtmosphere } from './riverfront.mjs';

export function paintLandmarks(g, state, season) {
  drawQuay(g, state, season, (kind, x, y, width) => {
    paintBuilding(g, kind, state.rank + 1, { x: x - width / 2, y: y - 65, w: width, h: 65 }, season, { scenic: true });
  }, illustrations.get('tokens'));
}

const subjects = [
  'house', 'manor', 'paddy', 'mulberry', 'teaGarden', 'brewery', 'loom', 'kiln',
  'market', 'teahouse', 'inn', 'dock', 'clinic', 'school', 'temple', 'theatre',
  'garden', 'pagoda', 'granary', 'forest', 'quarry', 'clay', 'iron', 'yamen'
];
// Boundaries follow the eaves, not exact thirds of a sheet.
const cuts = [[0, 314, 650, 1024], [0, 304, 681, 1024]];
const illustrations = new Map();
let loading;
export function loadBuildings() {
  return loading ??= Promise.all([0, 1, 'tokens'].map(async sheet => {
    try {
      const asset = sheet === 'tokens' ? 'keepsakes' : 'architecture-' + sheet;
      const url = new URL('../assets/' + asset + '.webp', import.meta.url);
      const response = await fetch(url);
      if (!response.ok) return false;
      const image = await createImageBitmap(await response.blob());
      illustrations.set(sheet, image);
      sheets.clear();
      return true;
    } catch {
      // Vector miniatures remain available when image decoding is unavailable.
      return false;
    }
  })).then(results => results.every(Boolean));
}

function vignette(g, kind, form, season) {
  const index = subjects.indexOf(kind), sheet = Math.floor(index / 12);
  const image = illustrations.get(sheet);
  if (!image) return false;
  const row = Math.floor(index % 12 / 4), sy = cuts[sheet][row], sh = cuts[sheet][row + 1] - sy;
  const official = kind === 'yamen', cx = official ? 134 : 52, foot = official ? 73 : 80;
  const scale = Math.min((official ? 109 : 100) / 384, (official ? 72 : 79) / sh)
    * (.85 + .15 * Math.sqrt(form.stage / 8));
  const w = 384 * scale, h = sh * scale;
  if (!official) {
    shade(g, cx - 3, foot - 6, w * .57, 11);
    if (form.stage >= 2) terrace(g, cx, foot - 1, Math.min(w, 90), form);
    if (form.stage >= 4) {
      hall(g, { cx: 77, base: 46, w: 37, h: 15, upper: true }, form, season);
      if (form.stage >= 6) hall(g, { cx: 25, base: 43, w: 32, h: 14 }, form, season);
    }
    foliage(g, 13, 63, 8 + form.stage * .76, season, true);
  }
  g.drawImage(image, index % 4 * 384 + 2, sy + 1, 380, sh - 2, cx - w / 2, foot - h, w, h);
  if (!official) {
    if (form.stage >= 1) pottery(g, 15, 79, 2.9 + form.pace);
    if (form.stage >= 3) flag(g, 91, 76, 22 + form.stage, form.stage >= 7 ? GOLD : LACQUER);
    if (form.stage >= 5) lanternglow(g, 10, 62);
    if (form.stage >= 7) lanternglow(g, 89, 59);
  }
  if (season === SEASONS[3]) {
    for (let i = 0; i < 12; i++) oval(g, cx + (rhythm(i, 42) - .5) * w, foot - rhythm(i, 3) * 4, 3, .9, '#f8f9ef');
  }
  return true;
}

const TAU = Math.PI * 2;
const INK = '#263d38';
const WOOD = '#75432e';
const GOLD = '#e3b153';
const LACQUER = '#c74329';
const SEASONS = [
  { leaves: '#95ad80', light: '#bdca99', blossom: '#e7a5a9', water: '#91bcb0' },
  { leaves: '#749b7b', light: '#a3bb8e', blossom: '#dbb998', water: '#82b7b3' },
  { leaves: '#bb935e', light: '#d4b180', blossom: '#dba983', water: '#9eb7a7' },
  { leaves: '#9baaa3', light: '#e7ebd9', blossom: '#c5ccd0', water: '#bdcfcc' }
];
const ROOFS = {
  slate: ['#709185', '#456963', '#213f40'],
  blue: ['#6c9b96', '#345e66', '#1b353c'],
  warm: ['#deae66', '#b47646', '#76432c'],
  red: ['#df875e', '#b74f36', '#773927'],
  olive: ['#a4b781', '#627e57', '#355044']
};

function path(g, points, fill, stroke, width = .65) {
  g.beginPath();
  g.moveTo(...points[0]);
  for (const point of points.slice(1)) g.lineTo(...point);
  if (fill) {
    g.closePath();
    g.fillStyle = fill;
    g.fill();
  }
  if (stroke) {
    g.lineWidth = width;
    g.strokeStyle = stroke;
    g.stroke();
  }
}
function oval(g, x, y, rx, ry, fill, angle = 0) {
  g.beginPath();
  g.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), angle, 0, TAU);
  g.fillStyle = fill;
  g.fill();
}
function tone(g, x1, y1, x2, y2, ...colors) {
  const result = g.createLinearGradient(x1, y1, x2, y2);
  colors.forEach((color, index) => result.addColorStop(index / (colors.length - 1), color));
  return result;
}
function shade(g, x, y, w, h) {
  const ink = g.createRadialGradient(x, y, 0, x, y, w);
  ink.addColorStop(0, 'rgba(69,81,61,.27)');
  ink.addColorStop(.46, 'rgba(91,100,72,.15)');
  ink.addColorStop(1, 'rgba(91,100,72,0)');
  oval(g, x, y, w, h, ink, -.08);
}
function rhythm(index, seed = 1) {
  const value = Math.sin((index + 1.47) * (12.9898 + seed)) * 43758.5453;
  return value - Math.floor(value);
}
function growth(level) {
  const lv = Math.max(1, Math.min(81, Math.floor(level) || 1));
  const stage = [2, 3, 4, 7, 14, 26, 45, 65].filter((at) => lv >= at).length;
  return { level: lv, stage, pace: (lv - 1) / 80, courses: (lv - 1) % 10 };
}

function foliage(g, x, y, size, season, blossoms = false) {
  shade(g, x + size * .5, y + 3, size * 1.45, size * .34);
  path(g, [[x, y + 3], [x + size * .06, y - size * .82], [x - size * .45, y - size * 1.15]], null, '#8b795c', .95);
  path(g, [[x + size * .06, y - size * .4], [x + size * .45, y - size * .97]], null, '#8b795c', .6);
  for (let i = 0; i < 11; i++) {
    const dx = (rhythm(i, x) - .5) * size * 1.7;
    const dy = rhythm(i, y) * size * .9;
    const bloom = blossoms && i % 3 === 0;
    g.globalAlpha = .69;
    oval(g, x + dx, y - size * .65 - dy, size * (.32 + rhythm(i, 5) * .3), size * .36, bloom ? season.blossom : i % 2 ? season.leaves : season.light, dx * .036);
    if (bloom) oval(g, x + dx + .3, y - size * .67 - dy, .8, .7, '#f9dfc0');
  }
  g.globalAlpha = 1;
}

function plinth(g, x, foot, w, depth, step, stone = '#c6b697') {
  shade(g, x + w / 2 + 5, foot, w * .68, depth * .6 + 2);
  path(g, [[x - 2, foot - 4], [x + w + 1, foot - 4], [x + w + depth, foot - depth * .46 - 4], [x + depth, foot - depth * .46 - 4]], '#e1d4b0');
  path(g, [[x - 2, foot - 4], [x + w + 1, foot - 4], [x + w + 1, foot + 1], [x - 2, foot + 1]], stone, '#ac9b7f');
  path(g, [[x + w + 1, foot - 4], [x + w + depth, foot - depth * .46 - 4], [x + w + depth, foot - depth * .46], [x + w + 1, foot + 1]], '#b3ad91', '#a59b83');
  for (let i = 1; i <= 7; i++) {
    const xx = x + i * w / 8;
    path(g, [[xx, foot - 3], [xx + .9, foot + .7]], null, '#9e947c75', .5);
  }
  if (step > 0) {
    const middle = x + w / 2;
    for (let i = 0; i < step; i++) {
      const spread = w * (.09 + i * .055);
      path(g, [[middle - spread, foot - 1 + i * 1.7], [middle + spread, foot - 1 + i * 1.7], [middle + spread + 1.5, foot + .8 + i * 1.7], [middle - spread - 1.5, foot + .8 + i * 1.7]], i % 2 ? '#c1b493' : '#ddd0ad', '#a89a805c', .4);
    }
  }
}

/** Each clay tile row follows the slope and curved eaves. */
function roof(g, x, y, w, rise, colors, stage, winter) {
  const left = x + w * .21, right = x + w * .81, ridge = y - rise;
  const flare = Math.min(6, rise * .43);
  const edge = (dy) => {
    g.beginPath();
    g.moveTo(x - 5, y - flare + dy);
    g.bezierCurveTo(x + w * .03, y + 3 + dy, x + w * .91, y + 3 + dy, x + w + 5, y - flare + dy);
  };
  path(g, [[x - 3, y - 2], [x + w + 6, y - 6], [x + w + 8, y - 2], [x + w, y + 2],
    [x + 1, y + 2.6]], '#422f23', '#483121');
  path(g, [[right, ridge], [x + w + 5, y - 8], [x + w + 8, y - 2.4],
    [x + w + 2, y + 1]], colors[2], '#324939');
  edge(0);
  g.quadraticCurveTo(x + w * .95, y - 1, right, ridge);
  g.lineTo(left, ridge);
  g.quadraticCurveTo(x + w * .06, y - 1, x - 5, y - flare);
  g.closePath();
  g.fillStyle = tone(g, x, ridge, x + 2, y + 3, ...colors);
  g.fill();
  g.strokeStyle = colors[2];
  g.lineWidth = .96;
  g.stroke();
  g.save();
  g.clip();
  const tiles = Math.ceil(w / 2.8);
  for (let i = 0; i <= tiles; i++) {
    const t = i / tiles, start = left + (right - left) * t, end = x - 4 + (w + 8) * t;
    path(g, [[start - .5, ridge], [end - 1, y + 1.4]], null, '#213c3e9a', .9);
    path(g, [[start, ridge], [end - .18, y + 1.4]], null, i % 3 ? '#f9e7c378' : '#e5f1dd98', .57);
  }
  for (let i = 1; i < rise / 3; i++) {
    g.beginPath();
    g.moveTo(x, ridge + 3 * i);
    g.quadraticCurveTo(x + w / 2, ridge + 3 * i + 2, x + w, ridge + 3 * i);
    g.strokeStyle = '#122b343e';
    g.lineWidth = .62;
    g.stroke();
  }
  g.restore();
  for (const [dy, width, color] of [[.9, 2.4, '#2b3630'], [0, 1, winter ? '#f8fcf5' : '#cfb582']]) {
    edge(dy);
    g.lineWidth = width;
    g.strokeStyle = color;
    g.stroke();
  }
  const crest = [[left - 3, ridge - 2.6], [left, ridge], [right, ridge], [right + 3, ridge - 2.6]];
  path(g, crest, null, colors[2], 2.7);
  path(g, crest.map(([px, py]) => [px, py - .95]), null, winter ? '#f6faf2' : stage >= 3 ? '#e2b861' : '#c6ccae', winter ? 1.7 : .84);
  if (w > 22) {
    for (const [px, side] of [[left, -1], [right, 1]]) {
      path(g, [[px + 2 * side, ridge], [px + 3.6 * side, ridge - 3.6], [px, ridge - 1.8]], colors[2]);
      if (stage >= 4) oval(g, px, ridge - 2, 1.3, 1.3, GOLD);
    }
  }
}

function lattice(g, x, y, w, h, wood = WOOD, curtain = null) {
  g.fillStyle = '#44372b';
  g.fillRect(x, y, w, h);
  g.fillStyle = curtain ?? '#f5d390';
  g.fillRect(x + .7, y + .7, w - 1.4, h * .53);
  g.strokeStyle = wood;
  g.lineWidth = .48;
  g.strokeRect(x, y, w, h);
  path(g, [[x + w / 2, y], [x + w / 2, y + h]], null, wood, .5);
  path(g, [[x, y + h * .42], [x + w, y + h * .42]], null, wood, .5);
  path(g, [[x, y + h * .7], [x + w, y + h * .7]], null, wood, .5);
}

function lanternglow(g, x, y, color = LACQUER) {
  path(g, [[x, y - 6], [x, y + 3.3]], null, '#986e44', .55);
  oval(g, x + .7, y + .4, 3.1, 4.1, '#632b1f');
  oval(g, x, y, 3, 4, color);
  oval(g, x - .8, y - .1, 1.4, 3.2, '#f88a39');
  path(g, [[x - 1.2, y - 3.6], [x + 1, y - 3.6]], null, '#f6c76e', 1);
  path(g, [[x, y + 3.5], [x - .2, y + 6]], null, '#db952e', .9);
}
function pottery(g, x, base, radius, color = '#a77456') {
  shade(g, x + 1, base, radius * 1.7, radius * .51);
  oval(g, x, base - radius, radius, radius * .93, color);
  oval(g, x, base - radius * 1.62, radius * .73, radius * .29, '#ceae81');
  oval(g, x, base - radius * 1.68, radius * .53, radius * .17, '#7c654e');
  path(g, [[x - 1.9, base - radius * 1.23], [x - 2.3, base - radius * .65], [x - 1.4, base - radius * .33]], null, '#edd2a994', .55);
}
function flag(g, x, foot, height, color) {
  path(g, [[x, foot], [x, foot - height], [x + 8, foot - height]], null, '#95795c', .85);
  path(g, [[x + 1, foot - height + 1], [x + 7.9, foot - height + 1], [x + 7.7, foot - height + 11], [x + 1, foot - height + 13]], color);
  path(g, [[x + 3, foot - height + 4], [x + 6, foot - height + 4]], null, '#ead6ad', .58);
}

function hall(g, { cx, base, w, h, roofKind = 'slate', plaster = '#f1dec0', post = WOOD, door = true, steps = 0, lanterns = false, upper = false, pitch = 1 }, form, season) {
  const depth = Math.min(12, w * .17), x = cx - w / 2, top = base - h;
  plinth(g, x, base, w, depth, steps);
  path(g, [[x + w, top + 2], [x + w + depth, top - depth * .49], [x + w + depth, base - depth * .47 - 1], [x + w, base - 2]], tone(g, x + w, base, x + w + depth, top, '#b7ad8e', '#d2c5a4'), '#8e886c85');
  const sideX = x + w + depth * .49;
  if (depth >= 6) lattice(g, sideX - 1, top + h * .29 - 1.5, Math.min(6, depth * .42), h * .26, '#867761');
  g.fillStyle = tone(g, x, top, x, base, '#806246', plaster, '#fff2cc');
  g.fillRect(x, top, w, h - 2);
  g.fillStyle = post;
  g.fillRect(x, top + 1, w, 1.5);
  g.fillRect(x, base - 3, w, 1.1);
  const bays = w >= 88 ? 7 : w >= 54 ? 5 : 3;
  for (let i = 0; i <= bays; i++) {
    const column = x + w * i / bays;
    g.fillStyle = post;
    const pillar = w > 54 ? 2.54 : 1.87;
    g.fillRect(column - pillar * .5, top, pillar, h - 2);
    g.fillRect(column - pillar * 1.15, top + .8, pillar * 2.3, 2.6);
    g.fillStyle = '#4e4937';
    g.fillRect(column - pillar * .85, base - 4.5, pillar * 1.7, 1.9);
    g.fillStyle = '#f4d9a86e';
    g.fillRect(column -.28, top + 1, .35, h - 3);
  }
  for (let i = 0; i < bays; i++) {
    const col = x + w * (i + .5) / bays;
    const wide = w / bays * .52;
    if (door && i === Math.floor(bays / 2)) {
      g.fillStyle = '#2e3029';
      g.fillRect(col - wide / 2, base - h * .69, wide, h * .67 - 1);
      for (const side of [-1, 1]) path(g, [[col + side * .8, base - h * .62], [col + side * .8, base - 3.1]], null, '#dac69d', .52);
      path(g, [[col - wide * .64, base - h * .71], [col + wide * .64, base - h * .71]], null, '#aa9265', .98);
      if (form.stage >= 2) {
        g.fillStyle = post;
        g.fillRect(col - wide * .51, top + 2.1, wide * 1.02, 2.3);
        path(g, [[col - wide * .28, top + 3.25], [col + wide * .32, top + 3.25]], null, '#e0bd83', .42);
      }
    } else lattice(g, col - wide / 2, top + h * .27, wide, h * .38, post, upper ? '#d4b88b' : null);
  }
  for (let i = 0; i < 13; i++) {
    const px = x + 1 + rhythm(i, w) * (w - 3);
    const yy = base - 3 - rhythm(i, h) * (h - 4);
    path(g, [[px, yy], [px + .7 + rhythm(i, 7), yy - .5]], null, '#a8845657', .45);
  }
  roof(g, x, top + .4, w, (h * .3 + 4) * pitch, ROOFS[roofKind], form.stage, season === SEASONS[3]);
  if (lanterns) {
    lanternglow(g, x + w * .16, top + h * .32);
    lanternglow(g, x + w * .85, top + h * .32);
  }
}

/** Extra courses extend the terrace with tangible paving, not ranks painted onto the sprite. */
function terrace(g, cx, foot, span, form, color = '#d5c49c') {
  const x = cx - span / 2;
  shade(g, cx + 2, foot, span * .67, 8.2);
  path(g, [[x - 1, foot + 2], [x + span + 4, foot + 2], [x + span + 8, foot - 6], [x + 6, foot - 6]], color, '#a5936c69');
  for (let i = 0; i <= form.courses; i++) {
    const px = x + 6.7 + span * (.055 + (i % 5) * .179);
    const py = foot - 2.7 + Math.floor(i / 5) * 3.1;
    path(g, [[px - 2.6, py], [px + 2.5, py], [px + 3.25, py + 2.4], [px - 2.8, py + 2.4]], i % 2 ? '#eee1bd' : '#beac86', '#9f96746c', .45);
  }
}

function court(g, cx, foot, w, h, form, season, { roofKind = 'slate', plaster, post, lanterns = false, wings = false, pitch = 1 } = {}) {
  terrace(g, cx, foot + 2, w + form.stage * 2, form);
  if (wings || form.stage >= 4) hall(g, { cx: cx - w * .39, base: foot - h * .67, w: w * .41, h: h * .66, roofKind, upper: true }, form, season);
  if (form.stage >= 2 && w >= 40) {
    const uw = w * (.50 + form.pace * .11);
    hall(g, { cx: cx + 4, base: foot - h * .84, w: uw, h: h * .55 + form.stage * .25, roofKind, plaster, post, upper: true }, form, season);
  }
  if (form.stage >= 1 && w >= 40) {
    // A low service wing remains readable next to the main roof at map zoom.
    hall(g, { cx: Math.min(86, cx + w * .43 + 8), base: foot - 3, w: w * .27, h: h * .61, roofKind, plaster, post }, form, season);
  }
  hall(g, { cx, base: foot, w, h, roofKind, plaster, post, lanterns, pitch, steps: Math.min(3, Math.floor(form.stage / 2)) }, form, season);
  if (form.stage >= 3 && w >= 40) {
    for (const [x, sign] of [[16, 1], [89, -1]]) {
      path(g, [[x, foot], [x + sign * 5, foot + 4], [x + sign * 16, foot + 4]], null, '#b79367', 2.25);
      path(g, [[x, foot - 3], [x + sign * 5, foot + 1], [x + sign * 16, foot + 1]], null, '#86745b', .67);
      pottery(g, x + sign * 14, foot + 4, 2.5, '#b58a68');
    }
  }
  if (form.stage >= 5) {
    path(g, [[15, foot + 1], [23, foot - 3], [25, foot - 9]], null, '#7c7156', 1);
    path(g, [[80, foot + 1], [85, foot - 3], [88, foot - 9]], null, '#7c7156', 1);
    if (lanterns) lanternglow(g, 86, foot - 14);
  }
}

const HALLS = {
  house: { w: 55, h: 25, roofKind: 'slate', pitch: 1.43, lanterns: true },
  manor: { w: 57, h: 25, roofKind: 'blue', wings: true, lanterns: true },
  brewery: { w: 47, h: 20, roofKind: 'warm', plaster: '#e7c9a4' },
  loom: { w: 55, h: 22, roofKind: 'olive', plaster: '#e3d0b8', pitch: .81 },
  teahouse: { w: 47, h: 24, roofKind: 'olive', post: '#87664d', lanterns: true, pitch: 1.21 },
  inn: { w: 55, h: 32, roofKind: 'warm', plaster: '#e6cdb1', wings: true, lanterns: true },
  clinic: { w: 45, h: 21, roofKind: 'blue', plaster: '#eee0c2', pitch: .89 },
  school: { w: 55, h: 23, roofKind: 'blue', post: '#8a6b52', wings: true, pitch: 1.18 },
  temple: { w: 46, h: 29, roofKind: 'red', post: '#a45f53', lanterns: true, wings: true, pitch: 1.48 }
};

function drawHall(g, kind, form, season) {
  const style = HALLS[kind], w = style.w + form.pace * 22, h = style.h + form.pace * 4;
  foliage(g, 18, 47, 7 + form.pace * 4, season, kind === 'house' || kind === 'manor');
  if (kind === 'school' || kind === 'temple' || form.stage > 2) foliage(g, 82, 52, 7 + form.pace * 4, season, kind === 'temple');
  if (kind === 'temple') {
    hall(g, { cx: 51, base: 43, w: 27 + 8 * form.pace, h: 14, roofKind: 'red', post: '#a45f53', upper: true }, form, season);
  }
  if (kind === 'school') {
    hall(g, { cx: 69, base: 48 - form.pace * 5, w: 27 + 8 * form.pace, h: 14, roofKind: 'blue', upper: true }, form, season);
  }
  if (kind === 'inn' && form.stage >= 2) {
    hall(g, { cx: 34, base: 32, w: 24 + 5 * form.pace, h: 14, roofKind: 'warm', post: '#925f4b', upper: true, lanterns: true }, form, season);
  }
  if (kind === 'temple' && form.stage >= 2) {
    hall(g, { cx: 22, base: 44, w: 15 + 5 * form.pace, h: 15, roofKind: 'red', post: '#956155', upper: true }, form, season);
    oval(g, 21, 37, 1.9, 2.6, '#c5a365');
  }
  court(g, 49, 70, w, h, form, season, style);
  if (kind === 'house' || kind === 'manor') {
    path(g, [[10, 71], [10, 63], [24, 65], [35, 65], [35, 74]], '#f5e1b9', '#786553');
    path(g, [[9, 63], [24, 65], [36, 65]], null, '#365048', 2.6);
    for (let xx = 63; xx < 88; xx += 6) {
      path(g, [[xx, 75], [xx, 68]], null, WOOD, 1.3);
    }
    path(g, [[61, 71], [89, 71]], null, '#a17042', 1.9);
    pottery(g, 26, 73, 3.8, '#aa6038');
    pottery(g, 19, 74, 2.3, '#a6834d');
    if (form.stage >= 1) foliage(g, 84, 70, 5.8, season, true);
  }
  if (kind === 'brewery') {
    for (let i = 0; i < 3 + Math.min(3, form.stage); i++) pottery(g, 17 + i * 10, 72 + i % 2 * 2, 3.5 - i % 2 * .65);
    pottery(g, 76, 67, 5.2 + form.pace * 1.9, '#a7644e');
    pottery(g, 85, 72, 4.6, '#a7644e');
    if (form.stage >= 1) {
      for (const xx of [15, 25]) {
        pottery(g, xx, 67, 5.9, '#a2694f');
        path(g, [[xx - 5, 63.8], [xx + 4.9, 63.8]], null, '#d1aa78', 1.17);
      }
    }
    flag(g, 80, 74, 30 + form.pace * 6, '#bd8258');
  }
  if (kind === 'loom') {
    path(g, [[17, 70], [17, 48], [36, 48], [36, 70]], null, WOOD, .85);
    for (let i = 0; i < 3; i++) {
      const px = 20 + i * 5;
      path(g, [[px, 49], [px + 4, 49], [px + 4.5, 59 + i + form.pace * 3], [px, 60 + i]], ['#c98782', '#d5a96f', '#79a19a'][i]);
    }
  }
  if (kind === 'teahouse') {
    const canopy = ['#9ca875', '#75916d', '#536f58'];
    path(g, [[64, 71], [64, 57], [85, 57], [85, 71]], null, WOOD, .8);
    roof(g, 64, 57, 20, 5.8, canopy, form.stage, false);
    if (form.stage >= 1) {
      path(g, [[12, 73], [12, 57], [33, 57], [33, 73]], null, WOOD, .8);
      path(g, [[10, 59], [15, 51], [30, 51], [35, 59]], '#95a679', '#667f63');
      path(g, [[16, 53], [15, 58], [19, 58], [20, 53]], '#c9cca0');
    }
    flag(g, 82, 72, 31 + 8 * form.pace, '#8aa582');
    oval(g, 21, 72, 5.6, 2, '#a18863');
    oval(g, 20, 70.7, 3.8, 1.4, '#e3ccb0');
    pottery(g, 22, 70, 1.35, '#cba37a');
  }
  if (kind === 'inn') {
    flag(g, 86, 72, 32 + 8 * form.pace, LACQUER);
    const edge = 49 - w * .43, length = w * .86;
    path(g, [[edge - 1, 54], [edge + length + 1, 54]], null, '#916747', 2.6);
    for (let i = 0; i <= 7; i++) path(g, [[edge + i * length / 7, 49], [edge + i * length / 7, 54]], null, '#ad805a', .75);
    path(g, [[edge, 49], [edge + length, 49]], null, '#ad805a', .85);
    lanternglow(g, edge + length + 2, 57);
  }
  if (kind === 'clinic') {
    path(g, [[24, 75], [24, 46], [11, 46]], null, WOOD, .9);
    oval(g, 15.5, 52, 2.5, 3.5, '#c8a157');
    oval(g, 15, 57, 4.2, 4.5, '#c5a35f');
    path(g, [[13, 48.5], [18.2, 48.5]], null, '#86694f', .7);
    for (let i = 0; i < 3; i++) {
      oval(g, 25 + i * 6.8, 74, 3.2, 1.25, '#c3a376');
      oval(g, 25 + i * 6.8, 73.4, 2.7, .65, season.leaves);
    }
    pottery(g, 78, 74, 2.9, '#9baf88');
  }
  if (kind === 'school') {
    path(g, [[38, 71], [51, 71], [57, 76], [39, 76]], '#a2805f', '#896849');
    path(g, [[43, 71], [49, 70], [52, 73], [46, 74]], '#f5e4bc');
    path(g, [[46, 71], [48.2, 73]], null, '#856c55', .52);
  }
  if (kind === 'temple') {
    pottery(g, 50, 73.7, 4.1, '#969074');
    for (const xx of [37, 63]) {
      path(g, [[xx - 1.7, 74], [xx + 1.7, 74], [xx + 1, 64], [xx - 1, 64]], '#b0a487');
      roof(g, xx - 2.1, 64, 4.2, 2.2, ROOFS.slate, form.stage, false);
    }
    path(g, [[50, 69], [49, 65], [50, 63]], null, '#7a878080', .78);
    flag(g, 77, 74, 28 + form.pace * 7, '#c19c59');
  }
}

function crops(g, kind, form, season) {
  const span = 76 + form.pace * 7, extent = 43 + form.pace * 9;
  const front = 72, upper = front - extent, left = (W - span) / 2 - 4, right = left + span;
  const rows = 4 + Math.floor(form.stage / 2);
  const soil = kind === 'paddy' ? tone(g, left, upper, left + 4, front, '#658d78', season.water, '#d8d393') : '#cdb783';
  const rice = ['#77a331', '#4a943e', '#cf891c', '#90aba6'][SEASONS.indexOf(season)];
  terrace(g, 50, 73, span, form, '#d1b782');
  path(g, [[left, front - 3], [right, front - 3], [right + 10, upper], [left + 12, upper]], soil, '#817747', 2.2);
  path(g, [[left, front - 2], [left + 11, upper], [right + 10, upper]], null, '#f1d688', 1.6);
  for (let row = 0; row < rows; row++) {
    const t = row / rows, y = upper + (t + .56 / rows) * (extent - 3), offset = (1 - t) * 10;
    const green = kind === 'teaGarden' ? '#477855' : rice;
    const x = left + 3 + offset;
    path(g, [[x, y - 2.5], [right - 3 + offset, y - 2.5]], null, kind === 'paddy' ? '#f4edc9b0' : '#9a8b66', kind === 'paddy' ? .64 : .85);
    const plants = kind === 'mulberry' ? 5 : 10;
    for (let i = 0; i < plants; i++) {
      const px = x + 3 + (span - 15) * (i + .22 * rhythm(i, row)) / (plants - 1.0);
      if (kind === 'mulberry') foliage(g, px, y + 1.3, 2.9, season);
      else if (kind === 'teaGarden') {
        oval(g, px, y, 2.55, 1.85, green, -.12);
        oval(g, px - 1, y - .45, 1.25, .62, season.light);
      } else {
        const height = (season === SEASONS[3] ? 3 : season === SEASONS[0] ? 6 : 8) + rhythm(i, row) * 3;
        oval(g, px + 1, y, 3.4, 1.3, '#254b354c');
        path(g, [[px - 3, y - height * .69], [px, y + .2], [px + 2, y - height]], null, '#385e32', 1.6);
        path(g, [[px - 1, y - height], [px, y - 1], [px + 3.3, y - height * .64]], null, green, 1.8);
        path(g, [[px - 2.1, y - height], [px + .1, y - 2]], null, season === SEASONS[3] ? '#f8f8ef' : '#deeb75', .95);
        if (season === SEASONS[2]) oval(g, px + 1.9, y - height, 2.7, 1.5, '#f9ce49', .65);
      }
    }
  }
  const bank = upper + 1;
  path(g, [[left + 12, bank], [right + 10, bank], [right, front - 3]], null, '#ead4a0', 1.58);
  if (form.stage >= 1) hall(g, { cx: left + 12, base: bank + 7, w: 15 + form.pace * 5, h: 9, roofKind: 'warm' }, form, season);
  else {
    // A thatched rain shelter and a straw hat on the narrow bank.
    path(g, [[13, bank + 12], [15, bank - 2], [27, bank - 3], [25, bank + 9]], null, WOOD, 1.75);
    roof(g, 12, bank, 14, 7, ROOFS.warm, 0, false);
    oval(g, 76, 41, 2.8, 5.7, '#644f37', -.23);
    oval(g, 75, 35, 5.4, 2.5, '#ead29b', -.13);
  }
  if (form.stage >= 2) {
    path(g, [[right + 7, bank + 3], [right - 3, front - 3]], null, '#72a9a9', 2);
    pottery(g, right - 8, front - 1, 2.2, '#b88c62');
  }
  if (form.stage >= 3) {
    const midst = left + span * .57;
    path(g, [[midst + 11, upper], [midst, front - 3]], null, '#f1d7a0', 2.1);
    path(g, [[midst + 10, upper + 1], [midst - 1, front - 3]], null, '#a99169', .45);
    hall(g, { cx: right - 3, base: bank + 5, w: 13 + form.pace * 5, h: 7, roofKind: 'olive' }, form, season);
  }
}

function stall(g, x, base, w, awning, goods) {
  shade(g, x + w * .5, base + 1, w * .69, 3);
  path(g, [[x + 2, base], [x + 2, base - 19], [x + w - 2, base - 19], [x + w - 2, base]], null, WOOD, 1.15);
  path(g, [[x - 1, base - 14], [x + 4, base - 24], [x + w - 6, base - 24], [x + w + 1, base - 14]], awning, '#825f4e82');
  for (let i = 1; i < 5; i++) {
    const ratio = i / 5;
    path(g, [[x + 3 + (w - 8) * ratio, base - 23.6], [x + w * ratio, base - 14.1]], null, '#f8e7be98', 1.35);
  }
  path(g, [[x + 1, base - 7], [x + w - 1, base - 7], [x + w - 1, base - 3], [x + 1, base - 3]], '#ad8864');
  for (let i = 0; i < 4; i++) oval(g, x + 4 + i * (w - 8) / 3, base - 8 + i % 2 * .4, 1.47, 1.16, goods[i % 2]);
}
function market(g, form, season) {
  const span = 75 + form.pace * 8;
  terrace(g, 50, 75, span, form);
  hall(g, { cx: 48, base: 53, w: 40 + form.pace * 14, h: 19, roofKind: 'slate', lanterns: true }, form, season);
  if (form.stage >= 2) hall(g, { cx: 75, base: 48, w: 22, h: 14, roofKind: 'warm' }, form, season);
  const awnings = ['#bd4531', '#da9c40', '#39796d'];
  const count = form.stage >= 1 ? 3 : 2, w = span / count - 2.5;
  for (let i = 0; i < count; i++) {
    stall(g, 50 - span / 2 + i * (w + 4), 68 + (i % 2) * 3, w, awnings[i], ['#ffb73c', '#94b542']);
  }
  for (const [x, y, robe] of [[18, 74, '#783e24'], [40, 76, '#2e5952'], [74, 74, '#b14029']]) {
    oval(g, x + 1, y, 4.1, 1.5, '#775a3766');
    oval(g, x, y - 4, 2.6, 4.9, robe);
    oval(g, x, y - 9, 2.2, 2.5, '#e4ac70');
    oval(g, x, y - 11, 2.4, 1.6, '#352e28');
  }
  if (form.stage >= 3) {
    path(g, [[22, 72], [45, 72], [61, 74], [79, 74]], null, '#be9273', 2.7);
    for (const x of [19, 82]) {
      path(g, [[x, 72], [x, 44]], null, WOOD, .85);
      lanternglow(g, x - 1, 49, '#c48067');
    }
  }
  flag(g, 87, 72, 30 + 6 * form.pace, '#9cab8a');
}

function kiln(g, form, season) {
  const span = 64 + form.pace * 24;
  terrace(g, 51, 73, span, form, '#c5af86');
  hall(g, { cx: 28, base: 69, w: 25 + form.pace * 8, h: 16, roofKind: 'warm' }, form, season);
  if (form.stage >= 2) {
    oval(g, 48, 62, 9, 9.8, tone(g, 42, 49, 48, 69, '#dcb68e', '#a97956', '#987154'));
    oval(g, 47, 66, 3.1, 3.2, '#716052');
  }
  const mouth = 61 - form.pace;
  const dome = tone(g, mouth - 15, 38, mouth + 16, 71, '#d6ac81', '#a86f54', '#84624f');
  oval(g, mouth + 1, 58, 18 + form.pace * 5, 13 + form.pace * 4, dome);
  g.fillStyle = '#6d6660';
  const stack = 38 - form.pace * 10 - (form.stage >= 3 ? 6 : 0);
  g.fillRect(mouth + 8, stack, 7.2, 57 - stack);
  oval(g, mouth + 11.8, stack, 4.7, 1.6, '#544f46');
  oval(g, mouth + 11.8, stack - 9, 6.7, 4.2, '#8e8c7d52');
  oval(g, mouth + 14, stack - 13, 8.3, 4.3, '#a19a8346');
  oval(g, mouth - 1, 63, 5.8 + form.pace, 5.9, '#61544d');
  oval(g, mouth - 1, 66, 3.2, 1.72, '#d58b62');
  if (form.stage >= 1) {
    path(g, [[13, 72], [13, 56], [34, 56], [34, 72]], null, WOOD, .82);
    roof(g, 12, 56, 21, 5, ROOFS.olive, form.stage, season === SEASONS[3]);
    path(g, [[14, 69], [36, 69], [36, 73], [14, 73]], '#9e8f72', '#877451');
    for (const x of [17, 22, 27, 32]) pottery(g, x, 69, 2.35, '#b4c0a9');
  }
  for (let i = 0; i < 3 + Math.min(3, form.stage); i++) pottery(g, 43 + i * 7, 75, 2.4, i % 2 ? '#8eafa9' : '#dfd6bc');
}

function dock(g, form, season) {
  const span = 59 + form.pace * 24;
  oval(g, 51, 70, 43, 13, season.water);
  path(g, [[12, 76], [90, 76]], null, '#dfdec19a');
  path(g, [[15, 67], [86, 67]], null, '#dfdec19a');
  terrace(g, 49, 60, span, form, '#b99467');
  for (let i = 0; i < 6; i++) {
    const x = 17 + i * span / 6;
    path(g, [[x, 59], [x + .6, 68]], null, WOOD, .9);
  }
  hall(g, { cx: 31, base: 56, w: 26 + form.pace * 12, h: 14, roofKind: 'blue' }, form, season);
  if (form.stage >= 1) {
    path(g, [[13, 70], [39, 68], [35, 74], [19, 75]], '#a08259', '#876f4d');
    path(g, [[20, 71], [33, 70]], null, '#d1b38b', 1.31);
  }
  if (form.stage >= 2) {
    for (const x of [51, 57, 62]) pottery(g, x, 56 + (x % 3), 3.1);
    path(g, [[50, 62], [50, 46], [68, 46], [68, 62]], null, '#8c7b5a', 1.1);
    path(g, [[48, 46], [52, 40], [65, 40], [70, 46]], '#b88c66', '#8c7b5a', .71);
    path(g, [[53, 41], [52, 45], [56, 44], [57, 41]], '#f0d5a2');
    path(g, [[61, 41], [61, 45], [65, 46], [64, 41]], '#f0d5a2');
  }
  if (form.stage >= 3) {
    hall(g, { cx: 71, base: 53, w: 20 + form.pace * 5, h: 10, roofKind: 'blue', door: false }, form, season);
  }
  const hull = 64 + form.pace * 3;
  path(g, [[hull - 14, 71], [hull + 15, 69], [hull + 12, 75], [hull - 9, 77]], '#987753', '#7c6244');
  path(g, [[hull, 72], [hull, 49 - form.pace * 4]], null, WOOD, .7);
  path(g, [[hull + 1, 50 - form.pace * 4], [hull + 11 + form.pace * 4, 67], [hull + 1, 69]], '#ead6ab', '#a99b76');
}

function theatre(g, form, season) {
  const w = 49 + form.pace * 25;
  terrace(g, 51, 74, w + 6, form);
  if (form.stage >= 2) hall(g, { cx: 48, base: 43, w: w * .6, h: 14, roofKind: 'red', lanterns: true }, form, season);
  const x = 50 - w / 2, top = 44;
  path(g, [[x, top - 4], [x + w, top - 4], [x + w, 66], [x, 66]], '#8f6759', '#785e51');
  path(g, [[x + 3, top + 2], [x + w - 3, top + 2], [x + w - 6, 62], [x + 6, 62]], '#b67565');
  for (const side of [-1, 1]) {
    const outer = 50 + side * (w / 2 - 2);
    path(g, [[outer, top], [outer - side * (w * .25), top], [outer - side * 12, 55], [outer - side * 9, 65], [outer, 65]], '#d69a84', '#a66c5c');
    lanternglow(g, outer, top + 5, '#b2845d');
  }
  const cloth = Math.round(12 * form.pace) + 6;
  path(g, [[49 - cloth / 2, 58], [49 + cloth / 2, 58], [50 + cloth / 2, 66], [48 - cloth / 2, 66]], '#e0c28f', '#ac925d80');
  roof(g, x - 2, top - 1, w + 4, 11 + 3 * form.pace, ROOFS.red, form.stage, season === SEASONS[3]);
  if (form.stage >= 1) {
    path(g, [[x + 1, 66], [x + w - 1, 66], [x + w + 3, 73], [x - 2, 73]], '#b79272', '#877058');
    path(g, [[x - 1, 70], [x + w + 1, 70]], null, '#debf95', .95);
  }
  if (form.stage >= 3) {
    for (const xx of [x + 8, x + w - 8]) {
      path(g, [[xx - 5, 69], [xx - 5, 53], [xx + 5, 53], [xx + 5, 69]], null, '#755b55', .85);
      oval(g, xx, 60, 5.1, 5, '#d3ac6e');
      oval(g, xx, 60, 3.7, 3.7, '#e6c190');
    }
    for (const side of [-1, 1]) {
      const wing = 50 + side * (w * .53 + 3);
      flag(g, wing, 72, 26, '#ae775e');
    }
  }
}
function garden(g, form, season) {
  const rx = 22 + 10 * form.pace, ry = 11 + form.pace * 5;
  terrace(g, 53, 76, 63 + form.pace * 15, form, '#cbc599');
  oval(g, 47, 60, rx + 3, ry + 2, '#a8a17f');
  oval(g, 47, 59, rx, ry, tone(g, 45, 46, 62, 69, '#c2d5ba', season.water, '#6fa098'));
  for (let i = 0; i < 9; i++) {
    const angle = i * 2.52;
    oval(g, 46 + Math.cos(angle) * rx * (.36 + i % 3 * .18), 59 + Math.sin(angle) * ry * .74, 2.2 + i % 2 * .7, 1.2, i % 3 ? '#809e7d' : '#e1afac', angle);
  }
  path(g, [[34, 65], [42, 55], [50, 54], [61, 63]], null, '#e2c596', 3.6);
  path(g, [[34, 63], [42, 53], [50, 52], [61, 61]], null, '#a48967', .78);
  foliage(g, 22, 51, 10 + form.pace * 2, season, true);
  if (form.stage >= 1) hall(g, { cx: 68, base: 43, w: 21 + form.pace * 15, h: 13, roofKind: 'olive', door: false }, form, season);
  if (form.stage >= 2) {
    path(g, [[18, 69], [12, 67], [15, 53], [25, 46], [31, 50], [34, 56], [30, 66], [25, 65], [25, 55], [20, 59]], '#a5a587', '#86917a');
    path(g, [[14, 65], [18, 53], [25, 48], [24, 54]], null, '#cbc3a3', .85);
  }
  if (form.stage >= 3) {
    path(g, [[14, 71], [26, 75], [46, 78], [64, 76], [76, 71]], null, '#e5d9ad', 3.4);
    foliage(g, 84, 51, 9.5, season, true);
    for (const x of [31, 63]) pottery(g, x, 72, 2.65, '#c09878');
  }
  foliage(g, 81, 65, 8 + form.pace * 2, season, true);
}

function pagoda(g, form, season) {
  const w = 30 + form.pace * 17;
  terrace(g, 50, 75, w + 16, form);
  const tiers = 3 + Math.min(form.stage, 3) + Math.floor(Math.max(0, form.stage - 3) / 2);
  const separation = (40 + 12 * form.pace) / tiers;
  for (let i = 0; i < tiers; i++) {
    const width = Math.max(14, w - i * (w / (tiers + 3)));
    const base = 69 - i * separation - form.pace * 1.5;
    hall(g, { cx: 49.5, base, w: width, h: Math.max(5.6, separation * .59), roofKind: i % 2 === 0 ? 'blue' : 'slate', post: '#a47655', upper: i > 0 }, form, season);
  }
  const final = 69 - (tiers - 1) * separation - form.pace * 1.5;
  path(g, [[49.5, final - 8], [49.5, final - 17]], null, GOLD, .9);
  oval(g, 49.5, final - 15, 1.2, 2.2, '#c9a869');
  foliage(g, 22, 69, 5, season);
}

function granary(g, form, season) {
  const span = 58 + form.pace * 26;
  terrace(g, 50, 73, span, form);
  if (form.stage >= 3) hall(g, { cx: 66, base: 54, w: 30, h: 17, roofKind: 'olive', upper: true }, form, season);
  if (form.stage >= 1) {
    oval(g, 22, 66, 9.4, 4.2, '#b69968');
    g.fillStyle = tone(g, 14, 57, 30, 67, '#d6ba86', '#a5865c');
    g.fillRect(13, 54, 18, 12);
    roof(g, 13, 54, 18, 7.5, ROOFS.warm, form.stage, season === SEASONS[3]);
  }
  const x = 49, radius = 16 + form.pace * 8, height = 21 + form.pace * 5;
  g.fillStyle = tone(g, x - radius, 72, x + radius, 63, '#be9a6a', '#e1c697', '#b4966c');
  g.fillRect(x - radius, 69 - height, radius * 2, height);
  oval(g, x, 69, radius, 3.4, '#c2a278');
  oval(g, x, 69 - height, radius, 4.8, '#e4ca96');
  for (let i = 0; i <= 10; i++) {
    const dx = (i - 5) * radius * .18;
    path(g, [[x + dx, 69 - height], [x + dx, 70.5]], null, '#97784e81', i % 3 ? .52 : .75);
  }
  path(g, [[x - radius + 1, 60], [x + radius - 1, 60]], null, '#a58555', 1.2);
  roof(g, x - radius, 69 - height - 3, radius * 2, 13 + form.pace * 3, ROOFS.warm, form.stage, season === SEASONS[3]);
  for (let i = 0; i < 5; i++) oval(g, 34 + i * 6.6, 75 - i % 2 * 1.4, 2.4, 1.63, '#e0c387', -.18);
  if (form.stage >= 2) {
    path(g, [[72, 74], [73, 56], [85, 56], [87, 72]], null, WOOD, .79);
    roof(g, 73, 56, 13, 5.8, ROOFS.olive, form.stage, season === SEASONS[3]);
    oval(g, 82, 72, 3.8, 2.02, '#c0a16d');
  }
}

const SPECIAL = { market, dock, kiln, theatre, garden, pagoda, granary };
const CROPS = new Set(['paddy', 'mulberry', 'teaGarden']);

function tent(g, x, foot, width, height) {
  const ridge = foot - height;
  shade(g, x + width * .4, foot, width * .65, 3.2);
  path(g, [[x + width * .25, ridge], [x + width * .7, ridge - 4], [x + width, foot - 2], [x + width * .62, foot]],
    tone(g, x, ridge, x + width, foot, '#e1cda5', '#967d57'), '#978264', .66);
  path(g, [[x, foot], [x + width * .25, ridge], [x + width * .62, foot]],
    tone(g, x, ridge, x + width * .56, foot, '#e7d6b2', '#bda57e'), '#968362', .65);
  path(g, [[x + width * .19, foot - .1], [x + width * .29, ridge + height * .38], [x + width * .41, foot - .1]], '#7c6e54');
  path(g, [[x + width * .7, ridge - 4], [x + width * .73, foot - .7]], null, '#e9d6ac', .65);
}

// The county hall has its own wide canvas so rafters, doors and the gilded
// plaque retain the same proportions as their counterparts in the town.
function yamen(g, form, season) {
  const axial = 134, post = '#a63521', winter = season === SEASONS[3];
  const span = 88 + form.pace * 17;
  shade(g, axial, 76, 133, 16);
  path(g, [[5, 82], [21, 26], [250, 26], [263, 82]], '#b49870', '#695945', 1.5);
  path(g, [[8, 79], [23, 28], [249, 28], [258, 79]], tone(g, 88, 30, 89, 81, '#ac9171', winter ? '#e9efe1' : '#dfc392'));
  for (let i = 0; i < 5; i++) {
    const y = 48 + i * 7;
    path(g, [[21, y], [251, y]], null, '#7e674847', .85);
  }
  for (const side of [-1, 1]) {
    const x = axial + side * 90;
    path(g, [[x - side * 27, 39], [x + side * 25, 39], [x + side * 32, 74]], null, '#e2c598', 11);
    path(g, [[x - side * 27, 33], [x + side * 25, 33], [x + side * 32, 68]], null, '#384e48', 4.5);
    hall(g, { cx: x, base: 57, w: 46, h: 19, roofKind: 'slate', pitch: 1.1, post }, form, season);
    if (form.level >= 5) {
      hall(g, { cx: x + side * 8, base: 39, w: 28 + 7 * form.pace, h: 13, roofKind: 'slate', upper: true }, form, season);
    }
    foliage(g, x - side * 22, 60, 8, season, true);
  }
  if (form.level >= 18) {
    hall(g, { cx: axial, base: 28, w: span * .64, h: 12, roofKind: 'blue', post, pitch: 1.2, upper: true }, form, season);
  }
  if (!vignette(g, 'yamen', form, season)) hall(g, { cx: axial, base: 53, w: span, h: 23, roofKind: 'blue', post, pitch: 1.28, steps: 3, lanterns: true }, form, season);
  if (form.level >= 10) {
    for (const dx of [-38, 38]) {
      flag(g, axial + dx, 57, 32, '#b73020');
      if (form.level >= 25) flag(g, axial + dx - 8, 55, 29, '#c8883a');
    }
  }
  for (const side of [-1, 1]) {
    const edge = axial + side * 124, near = axial + side * 24;
    path(g, [[near, 78], [edge, 78], [edge, 66], [near, 66]], '#f1dfb8', '#887352', 1.1);
    path(g, [[edge, 75], [near, 75]], null, '#b5976c', 2.8);
    path(g, [[edge + side * 2, 66], [near, 66]], null, '#273f3a', 4.1);
    path(g, [[edge + side * 2, 64.2], [near, 64.2]], null, winter ? '#f5f3e7' : '#71867a', 1.4);
    for (let i = 0; i < 8; i++) {
      const x = near + side * (8 + i * 12);
      path(g, [[x, 67], [x, 78]], null, '#917a524f', 1);
    }
    if (form.level >= 50) hall(g, { cx: edge - side * 16, base: 76, w: 21, h: 15, roofKind: 'slate', post }, form, season);
    const px = axial + side * 36;
    path(g, [[px - 5, 81], [px + 5, 81], [px + 4, 75], [px - 4, 75]], '#97967a', '#756b53');
    oval(g, px, 73, 4.1, 3.5, '#9a977e');
    oval(g, px - side * 2, 70, 2.8, 2.5, '#b6b599');
    if (form.level >= 75) lanternglow(g, edge - side * 29, 72);
  }
  hall(g, { cx: axial, base: 81, w: 50 + form.pace * 4, h: 18, roofKind: 'slate', post, pitch: 1.11, lanterns: true }, form, season);
  path(g, [[115, 33], [153, 33], [153, 44], [115, 44]], '#183333', '#e6b65d', 1.25);
  g.font = '700 8.3px "Noto Serif CJK SC", SimSun, serif';
  g.fillStyle = '#ffdb86';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(YAMEN_SIGN, axial, 39, 34);
}

// Colonnades belong to the northern wall walk, outside the buildable lots.
function gallery(g, form, season) {
  const winter = season === SEASONS[3];
  shade(g, 52, 74, 57, 8);
  for (let i = 0; i <= 6; i++) {
    const x = 10 + 14 * i;
    path(g, [[x, 72], [x, 55]], null, '#843f24', 2.2);
    if (i % 2 === 0) lanternglow(g, x + 4, 61);
  }
  path(g, [[10, 67], [94, 67]], null, '#a85234', 1.8);
  path(g, [[6, 73], [97, 73]], null, '#a29372', 3.2);
  roof(g, 8, 54, 88, 12, ROOFS.slate, 0, winter);
}

export function paintGallery(g, x, y, season) {
  g.drawImage(sprite('gallery', 1, season), x - 52, y - 73, W, H);
}

function gatehouse(g, form, season) {
  const w = 66 + form.pace * 10, x = 50 - w / 2, y = 74;
  plinth(g, x, y, w, 9.2, 0, '#b6b096');
  path(g, [[x + 3, y - 3], [x + 3, y - 23], [x + w - 3, y - 23], [x + w - 3, y - 3]], '#bcb598', '#948c73');
  for (let i = 0; i < 3; i++) {
    const row = y - 8 - i * 4.5;
    path(g, [[x + 3, row], [x + w - 3, row]], null, '#a79d81', .58);
    for (let j = 1; j <= 5; j++) {
      const joint = x + (j + (i % 2) * .29) * w / 6;
      path(g, [[joint, row], [joint, row - 4.5]], null, '#a79d81', .48);
    }
  }
  g.beginPath();
  g.moveTo(38, y - 3);
  g.lineTo(38, y - 12);
  g.bezierCurveTo(38, y - 23, 62, y - 23, 62, y - 12);
  g.lineTo(62, y - 3);
  g.fillStyle = '#2e3a34';
  g.fill();
  g.strokeStyle = '#d0bf98';
  g.lineWidth = 1.45;
  g.stroke();
  hall(g, { cx: 50, base: 30, w: w * (.53 + form.pace * .08), h: 11, roofKind: 'blue', pitch: 1.18, post: '#94412b', upper: true }, form, season);
  hall(g, { cx: 50, base: y - 23, w: w * .94, h: 17 + form.pace * 3, roofKind: 'blue', pitch: 1.32, post: '#94412b', lanterns: true }, form, season);
  if (form.stage >= 2) {
    path(g, [[24, 46], [77, 46]], null, '#a7492e', 1.9);
    for (let px = 25; px < 78; px += 6) path(g, [[px, 45], [px, 50]], null, '#8a3e24', 1.3);
  }
  for (const xx of [19, 82]) {
    flag(g, xx, y - 3, 21 + form.pace * 11, '#8ba39a');
  }
}

function camp(g, form, season) {
  const size = 55 + form.pace * 17;
  terrace(g, 49, 74, size, form, '#c7b687');
  for (let i = 0; i < 8; i++) {
    const x = 17 + i * (62 + form.pace * 6) / 8;
    path(g, [[x, 55], [x + .8, 43], [x + 1.7, 55]], '#a18b64', '#98835c', .6);
  }
  path(g, [[16, 50], [79, 50]], null, '#987c59', 1.2);
  const tents = form.stage >= 4 ? 3 : 2;
  for (let i = tents - 1; i >= 0; i--) {
    tent(g, 17 + i * 19, 70 - i * 11, 24 + form.pace * 7, 14 + form.pace * 5);
  }
  if (form.stage >= 1) {
    hall(g, { cx: 66, base: 73, w: 25 + form.pace * 8, h: 16 + form.pace * 3, roofKind: 'olive', pitch: 1.11 }, form, season);
  }
  for (const x of [11, 83]) flag(g, x, 68, 31 + form.pace * 11, '#bd785d');
  for (let i = 0; i < 3; i++) {
    const x = 36 + i * 5;
    path(g, [[x, 74], [x + 2, 67]], null, '#8e795a', .8);
    oval(g, x + 1, 69, 1.8, 2.4, i % 2 ? '#ad9065' : '#9b8061');
  }
}

function scenery(g, kind, form, season) {
  const span = 59 + form.pace * 24;
  terrace(g, 50, 73, span, form, '#c7b390');
  if (kind === 'forest') {
    for (let i = 0; i < 6 + Math.floor(form.stage / 2); i++) foliage(g, 21 + i % 5 * 12, 52 + Math.floor(i / 5) * 10 - rhythm(i, 8) * 8, 7 + form.pace * 3, season);
    for (let i = 0; i < 4; i++) path(g, [[30 + i * 6, 70 - i % 2 * 4], [34 + i * 6, 66 - i % 2 * 4]], null, '#997855', 2.1);
  } else if (kind === 'clay') {
    oval(g, 45, 58, 28 + form.pace * 8, 10 + form.pace * 2, '#a68061');
    oval(g, 43.5, 58, 22 + form.pace * 6, 7, '#bd936b');
    oval(g, 42.5, 58, 15 + form.pace * 6, 4.2, '#ab7d5d');
    pottery(g, 35, 69, 3.2);
  } else {
    const iron = kind === 'iron', rock = iron ? '#999c95' : '#bab8a5';
    const ridges = 3 + Math.floor(form.stage / 3);
    for (let i = 0; i < ridges; i++) {
      const x = 16 + i * (54 / ridges);
      const y = 41 + rhythm(i, 3) * 12 - form.pace * 8;
      path(g, [[x, 64], [x + 8, y], [x + 13, y - 2], [x + 21, 63]], rock, '#8b877479');
      path(g, [[x + 10, y], [x + 14, y - 2], [x + 21, 63], [x + 15, 63]], iron ? '#777f7a' : '#a5a38f');
      oval(g, x + 5, 65, 2.3, 1.15, iron ? '#a2765a' : '#ded3ae');
    }
    path(g, [[21, 73], [30, 63]], null, '#a2835d', .78);
    path(g, [[25, 73], [34, 63]], null, '#a2835d', .78);
  }
  hall(g, { cx: 76, base: 68, w: 19 + form.pace * 10, h: 13 + form.pace * 5, roofKind: 'olive' }, form, season);
  if (form.stage >= 3) flag(g, 84, 72, 25 + form.pace * 6, '#9b9b6e');
}

const LANDMARKS = { yamen, gate: gatehouse, camp, gallery };

// Foreground silhouettes survive the loss of fine atlas detail at county scale.
function courtyard(g, kind, form, season) {
  if (kind === 'yamen') {
    for (const x of [74, 194]) flag(g, x, 69, 54, LACQUER);
    path(g, [[97, 10], [111, 14], [157, 14], [171, 10], [157, 20], [111, 20]], '#294748', '#192e36', 1.4);
    path(g, [[97, 10], [111, 14], [157, 14], [171, 10]], null, '#edba61', 2.2);
  } else if (kind === 'granary') {
    for (const x of [25, 76]) {
      const y = x === 25 ? 61 : 56;
      oval(g, x, y + 19, 21, 5, '#67543887');
      path(g, [[x - 14, y], [x + 14, y], [x + 12, y + 17], [x - 12, y + 17]], '#c79147', WOOD, 1.4);
      for (const dy of [5, 11]) path(g, [[x - 13, y + dy], [x, y + dy + 2], [x + 13, y + dy]], null, WOOD, 1.5);
      path(g, [[x - 20, y], [x, y - 25], [x + 20, y], [x, y + 4]], '#edb13c', '#815529', 1.7);
      for (let dx = -16; dx <= 16; dx += 5) path(g, [[x, y - 23], [x + dx, y + 1]], null, '#fff2a5', 1);
      oval(g, x, y - 24, 3, 3, WOOD);
    }
  } else if (kind === 'brewery' || kind === 'dock') {
    const x = kind === 'brewery' ? 75 : 26;
    hall(g, { cx: x, base: 71, w: 34, h: 19, roofKind: 'blue', pitch: .76, post: WOOD }, form, season);
    path(g, [[x - 21, 66], [x + 17, 66], [x + 22, 82], [x - 25, 82]], '#b18050', WOOD, 1.2);
    for (let y = 68; y < 82; y += 4) path(g, [[x - 21, y], [x + 17, y]], null, '#f1c78a', 1.3);
    if (kind === 'brewery') {
      for (const dx of [-11, 0, 11]) pottery(g, x + dx, 76, 5, '#83432c');
    } else flag(g, x - 12, 79, 46, '#28706d');
  }
}

function sprite(kind, level, seasonNumber) {
  const key = `${kind}/${level}/${seasonNumber}`;
  const available = sheets.get(key);
  if (available) {
    sheets.delete(key);
    sheets.set(key, available);
    return available;
  }
  const width = (kind === 'yamen' ? 268 : W) * DETAIL_SCALE;
  const layer = typeof OffscreenCanvas === 'function'
    ? new OffscreenCanvas(width, H * DETAIL_SCALE)
    : Object.assign(document.createElement('canvas'), { width, height: H * DETAIL_SCALE });
  // These small sprites are sampled repeatedly by a CPU map surface.
  const g = layer.getContext('2d', { willReadFrequently: true });
  g.scale(DETAIL_SCALE, DETAIL_SCALE);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  const season = SEASONS[seasonNumber] ?? SEASONS[0], form = growth(level);
  if (kind === 'yamen') yamen(g, form, season);
  else if (vignette(g, kind, form, season)) { /* Illustrated lot. */ }
  else if (HALLS[kind]) drawHall(g, kind, form, season);
  else if (CROPS.has(kind)) crops(g, kind, form, season);
  else if (SPECIAL[kind]) SPECIAL[kind](g, form, season);
  else if (LANDMARKS[kind]) LANDMARKS[kind](g, form, season);
  else scenery(g, kind, form, season);
  courtyard(g, kind, form, season);
  if (sheets.size === MAX_SPRITES) sheets.delete(sheets.keys().next().value);
  sheets.set(key, layer);
  return layer;
}
export function paintLevelBadge(g, rect, level) {
  const wide = level >= 10 ? 23 : 16;
  g.fillStyle = INK;
  g.beginPath();
  g.roundRect(rect.x + 1, rect.y + 1, wide, 15, 5);
  g.fill();
  g.lineWidth = 1.2;
  g.strokeStyle = '#edc87b';
  g.stroke();
  g.fillStyle = '#fff0bc';
  g.font = '700 11.5px system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(String(level), rect.x + 1 + wide / 2, rect.y + 9);
}
function paint(g, kind, architectureLevel, rect, season, displayLevel) {
  const layer = sprite(kind, architectureLevel, season);
  const aspect = kind === 'yamen' ? 3.4 : kind === 'camp' ? 2.1 : 1.53;
  const w = Math.min(rect.w, rect.h * aspect);
  const h = Math.min(rect.h + (kind === 'yamen' || kind === 'camp' ? 2 : 7), w * .9);
  g.save();
  g.drawImage(layer, rect.x + (rect.w - w) * .5, rect.y + rect.h - h + 1, w, h);
  if (displayLevel > 0) paintLevelBadge(g, rect, displayLevel);
  g.restore();
}

export function paintBuilding(g, kind, level, rect, season, { scenic = false } = {}) {
  paint(g, kind, Math.max(1, level), rect, season, scenic ? 0 : level);
}
export function paintFacility(g, kind, level, rect, season, { scenic = false } = {}) {
  const displayLevel = scenic || ['yamen', 'gate', 'camp'].includes(kind) ? 0 : level;
  const architectureLevel = kind === 'yamen' ? [1, 5, 10, 18, 25, 50, 75][level] ?? level : level + 1;
  paint(g, kind, architectureLevel, rect, season, displayLevel);
}
export function paintWallDetail(g, rect, level, season, { side = 0 } = {}) {
  if (level <= 0) return;
  const { x, y, w, h } = rect;
  const form = growth(level);
  const horizontal = side === 0 || side === 2 || side === 'north' || side === 'south';
  g.save();
  g.globalAlpha = .79;
  g.translate(horizontal ? x : x + w / 2, horizontal ? y + h * .42 : y);
  if (!horizontal) g.rotate(Math.PI / 2);
  const length = horizontal ? w : h;
  const size = 19 + form.pace * 14;
  path(g, [[3, -1], [length - 3, -1]], null, '#decd9e', 1.2 + form.pace * 1.6);
  path(g, [[3, 2.3 + form.pace * 2], [length - 3, 2.3 + form.pace * 2]], null, '#9e9779', .74);
  const slots = Math.ceil(length / 125);
  for (let i = 0; i < slots; i++) {
    const middle = ((i + .5) / slots) * length;
    if (Math.abs(middle - length / 2) < 76) continue;
    path(g, [[middle - size * .5, -1.2], [middle + size * .5, -1.2], [middle + size * .5, -3.6 - form.pace * 1.8], [middle - size * .5, -3.6 - form.pace * 1.8]],
      level >= 25 ? '#e2c993' : '#c6bc96', '#a39a7a', .42);
    for (let j = 0; j <= form.courses; j++) {
      const xx = middle + (j - 4.5) * size / 14;
      path(g, [[xx, -2.1], [xx, .3]], null, '#767960', .43);
    }
    if (form.stage >= 1 && i % 3 === 0) {
      flag(g, middle - 1, 1.6, 11 + form.pace * 8, season === 3 ? '#879aa3' : '#ac6f5b');
    }
  }
  g.restore();
}
