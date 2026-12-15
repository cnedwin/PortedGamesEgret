// Keep the camera tools and the paper drawer in one Egret focus scope. A
// fitting opened by a date is modal, including the parts beside the model.
import { Painter, SERIF, THEME } from '../engine/ui.mjs';
import { NAVY, IVORY, GOLD, mark, glint } from '../art/campus-ui.mjs';
import { line, dot } from './wardrobe-portrait.mjs';
import { CLOTHES, STYLES } from '../data/items.mjs';
import { GARMENTS, drawGarmentIcon } from '../art/garments.mjs';
import { drawMannequin } from '../art/figure.mjs';
import { tones, studs } from '../art/avatar-finishes.mjs';
import { studArt } from '../art/avatar-cosmetics.mjs';
import { LOOK_SLOTS } from '../lookbook.mjs';
import { outfitStyles, outfitCharm } from '../sim.mjs';

// The drawer has its own local coordinates. Offset the native parts, hit
// targets and artwork together so all three survive the same rotation.
export function drawDrawer({ panel, g }, frame, draw) {
  const { x, y, w, h, scale = 1 } = frame;
  const local = {
    w, h, words: [], parts: [], alphas: panel.alphas,
    partName: type => panel.partName(type),
    control: (u, v, width, height, tap, opts) => panel.control(x + u * scale, y + v * scale,
      width * scale, height * scale, tap && ((a, b) => tap(a / scale, b / scale)), opts),
  };
  g.save();
  g.translate(x, y);
  g.scale(scale, scale);
  draw(new Painter(g, local));
  g.restore();
  for (const part of local.parts) panel.parts.push({ ...part, x: part.x * scale + x, y: part.y * scale + y,
    width: part.width * scale, height: part.height * scale, ...(part.size ? { size: part.size * scale } : {}) });
  for (const word of local.words) panel.words.push({ ...word, x: word.x * scale + x, y: word.y * scale + y,
    w: word.w * scale, h: word.h * scale, size: word.size * scale });
}

const lenses = [
  ['full', ['全身', 'Full'], ['檢視全身', 'Full view']],
  ['head', ['臉部', 'Face'], ['放大臉部', 'Zoom face']],
  ['body', ['衣著', 'Outfit'], ['放大衣著', 'Zoom outfit']],
  ['feet', ['鞋履', 'Shoes'], ['放大鞋履', 'Zoom shoes']],
];
const icons = {
  full: 'M8 3H3V8M16 3H21V8M8 21H3V16M16 21H21V16 M10 7a2 2 0 1 0 4 0a2 2 0 1 0 -4 0 M7 12h10 M10 12v6M14 12v6',
  head: 'M5 10C5 0 19 0 19 10v2C19 21 5 21 5 12ZM5 10Q10 10 13 6Q15 9 19 10 M3 22q2-4 6-4M21 22q-2-4-6-4',
  beauty: 'M2 10Q10 0 20 11Q11 21 2 10ZM8 10a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M19 15V23M15 19H23',
  compare: 'M12 2V22M8 5H3V19H8M16 5H21V19H16 M6 12H18M8 10L6 12L8 14M16 10L18 12L16 14',
};
function tool(p, key, label, spoken, x, y, w, h, active, onPress) {
  const colour = active ? GOLD : NAVY;
  const large = h > 90;
  const cx = x + w / 2, cy = y + h / 2 - (large ? 16 : 10);
  p.card(x, y, w, h, { r: 15, fill: active ? '#223354f8' : '#fffaf0ed', stroke: active ? GOLD : '#c7b5a6', shadow: .15 });
  if (icons[key]) {
    const g = p.g;
    g.save(); g.translate(cx, cy);
    if (large) g.scale(1.45, 1.45);
    g.translate(-12, -12);
    g.lineCap = g.lineJoin = 'round'; g.lineWidth = 1.75; g.strokeStyle = colour;
    g.stroke(new Path2D(icons[key])); g.restore();
  } else mark(p.g, key === 'feet' ? 'field' : key === 'body' ? 'dress' : key, cx, cy, large ? 35 : 24, colour);
  line(p, label, cx, cy + (large ? 18 : 12), w - 6, { size: large ? 25 : 15, color: active ? IVORY : NAVY, weight: 700, align: 'center' });
  p.hit(x, y, w, h, onPress, { label: spoken, selected: active });
}

export function mirrorTools(p, frame, opts) {
  const { L, portrait, focus, zoom, comparing, compare, album, toggleAlbum, favourite, recall } = opts;
  const available = portrait ? frame.y : p.panel.h;
  const edge = portrait ? 9 : frame.compact ? 6 : 19;
  const step = portrait ? 64 : frame.compact ? 105 : 81, h = step - 6, w = portrait ? 56 : frame.compact ? 98 : 72;
  const y = Math.round((available - step * 4) / 2);
  lenses.forEach(([id, label, spoken], i) =>
    tool(p, id, L(label), L(spoken), edge, y + i * step, w, h, focus === id, () => zoom(id)));
  const right = (portrait ? frame.w : frame.x) - w - edge;
  tool(p, 'compare', L(comparing ? ['試穿', 'After'] : ['對照', 'Before']),
    L(comparing ? ['查看試穿後', 'Show changes'] : ['查看試穿前', 'Compare original']),
    right, y, w, h, comparing, compare);
  tool(p, 'library', L(['搭配簿', 'Album']), L(['搭配簿', 'Lookbook']),
    right, y + step, w, h, album, toggleAlbum);
  tool(p, 'beauty', L(['妝點','Style']), L(['妝色與耳飾','Makeup and earrings']),
    right, y + step * 2, w, h, opts.studio, opts.openStudio);
  if (favourite != null) tool(p, 'date', L(['最愛', 'Fave']), L(['穿上最愛搭配', 'Wear favourite']),
    right, y + step * 3, w, h, false, () => recall(favourite));
}

function strip(p, wear, x, y, size, max) {
  const items = [wear.outer, wear.dress ?? wear.top, wear.bottom, wear.shoes, ...(wear.acc ?? [])].filter(Boolean).slice(0, max);
  items.forEach((item, i) => {
    p.g.save();
    p.g.translate(x + i * (size + 7), y);
    drawGarmentIcon(p.g, item.id, size, undefined, drawMannequin);
    p.g.restore();
    const ink = item.c?.[0] ?? GARMENTS[item.id].c[0];
    dot(p.g, x + i * (size + 7) + size - 4, y + size - 4, 5, ink);
  });
}

export function albumDrawer(p, { L, portrait, row, recall, store, pin, pending, cancel, notice, palette, back }) {
  const { w, h } = p.panel;
  const left = portrait ? 10 : 23, top = portrait ? 72 : 104;
  const step = Math.floor((h - top - (portrait ? 65 : 94)) / LOOK_SLOTS);
  for (let i = 0; i < LOOK_SLOTS; i++) {
    const saved = row?.slots[i], favourite = row?.star === i;
    const y = top + step * i, centre = y + (step - 6) * .5;
    const width = w - 2 * left, index = i + 1;
    p.card(left, y, width, step - 6, { fill: favourite ? '#fff2ed' : '#fffcf7', stroke: favourite ? THEME.rose : THEME.line, shadow: .03 });
    const number = '0' + index;
    const actionW = portrait ? 58 : 101, x = w - left - 8 - 2 * actionW - 6;
    const label = saved ? L(CLOTHES[saved.wear.dress?.id ?? saved.wear.top.id].name) : L(['空白搭配', 'Empty slot']);
    const main = left + (portrait ? 58 : 88);
    const dy = centre - (portrait ? 26 : 32);
    if (pending === i) {
      line(p, L(['覆蓋搭配 ', 'Replace look ']) + number + L(['？', '?']), left + 13, centre - 13, x - left - 20,
        { size: portrait ? 17 : 22, color: THEME.rose, weight: 700 });
      p.button(x, dy, actionW, 2 * (centre - dy), L(['取消','Cancel']), cancel, { size: 16 });
      p.button(x + actionW + 6, dy, actionW, 2 * (centre - dy), L(['確定', 'Yes']), () => store(i, true), { kind: 'primary', size: 16 });
      continue;
    }
    if (saved) {
      p.heart(left + (portrait ? 29 : 42), centre - 9, portrait ? 11 : 14, favourite ? THEME.rose : '#c6b8b6');
      p.hit(left + 3, centre - 26, portrait ? 52 : 74, 52, () => pin(i),
        { label: L(favourite ? ['取消最愛 ', 'Unpin look '] : ['設為最愛 ', 'Pin look ']) + number, selected: favourite });
    } else glint(p.g, left + (portrait ? 29 : 42), centre - 9, 9, '#c9ac82');
    p.text(number, left + (portrait ? 29 : 42), centre + 4,
      { size: 15, color: THEME.gold, weight: 750, align: 'center' });
    if (saved?.finish) {
      const { tone, stud } = saved.finish;
      const faceY = centre - (portrait ? 19 : 39);
      if (tone !== 'bare') dot(p.g, x - 37, faceY, 7, tones[tone][1]);
      if (stud !== 'none') studArt(p.g, stud, x - 15, faceY - 7, .7);
    }
    line(p, label, main, centre - (portrait ? 29 : 53), x - main - (saved?.finish ? 51 : 5),
      { size: portrait ? 17 : 22, color: saved ? palette : THEME.soft, family: SERIF, weight: 700 });
    if (saved) {
      const size = portrait ? 29 : 72;
      strip(p, saved.wear, main, centre + (portrait ? -4 : -19), size, Math.floor((x - main - 4) / (size + 7)));
    } else {
      line(p, L(['可存整套與配色', 'Save outfit and dyes']), main, centre + 4, x - main - 7,
        { size: portrait ? 15 : 18, color: THEME.soft });
    }
    const save = L(saved ? ['更新', 'Save'] : ['存入', 'Save']);
    p.button(x, dy, actionW, 2 * (centre - dy), save, () => store(i), { size: 16,
      accessibleName: L(saved ? ['更新搭配 ', 'Replace look '] : ['儲存搭配 ', 'Save look ']) + number });
    p.button(x + actionW + 6, dy, actionW, 2 * (centre - dy), L(['穿上', 'Wear']), () => recall(i),
      { kind: 'dark', disabled: !saved, size: 16, accessibleName: L(['穿上搭配 ', 'Wear look ']) + number });
  }
  const by = h - (portrait ? 60 : 82), bw = portrait ? 95 : 194;
  line(p, notice || L(['點愛心，就能一鍵穿上最愛。', 'Pin a look for quick changes.']),
    left + 4, by + 14, w - bw - 2 * left - 14, { size: portrait ? 16 : 19, color: palette, weight: 650 });
  p.button(w - left - bw, by, bw, portrait ? 52 : 58, L(['返回','Back']), back, { size: 17, kind: 'dark' });
}

export function compareDrawer(p, { L, portrait, before, after, compare, palette }) {
  const { w, h } = p.panel;
  const y = portrait ? 80 : 115, bottom = h - (portrait ? 73 : 108);
  const width = (w - (portrait ? 32 : 72)) / 2;
  [before, after].forEach(({ wear, finish }, i) => {
    const x = (portrait ? 11 : 24) + i * (width + (portrait ? 10 : 24));
    p.card(x, y, width, bottom - y, { fill: i ? '#fcf4ed' : '#fffcf7', stroke: i ? THEME.line : palette, shadow: .04 });
    const mid = x + width / 2;
    p.text(L(i ? ['試穿後', 'After'] : ['試穿前', 'Before']), mid, y + (portrait ? 10 : 25),
      { size: portrait ? 19 : 25, family: SERIF, align: 'center', weight: 750, color: palette });
    const size = portrait ? 39 : 80;
    strip(p, wear, x + 15, y + (portrait ? 46 : 96), size, 3);
    if (before.finish || after.finish) {
      const {tone = 'bare', stud = 'none'} = finish ?? {};
      line(p, L(tones[tone][0]) + ' · ' + L(studs[stud]), mid, bottom - (portrait ? 27 : 43), width - 26,
        { size: portrait ? 15 : 19, weight: 700, color: palette, align: 'center' });
    }
    const stats = Object.entries(outfitStyles(wear)).sort((a, b) => b[1] - a[1]).slice(0, 2);
    const list = [[L(['魅力', 'Charm']), outfitCharm(wear)], ...stats.map(([k, n]) => [L(STYLES[k]), n])];
    list.forEach(([name, value], j) => {
      const lineY = y + (portrait ? 92 + 30 * j : 211 + 61 * j);
      p.text(name, x + 16, lineY, { size: portrait ? 16 : 20, color: THEME.soft, weight: 600 });
      p.text('+' + value, x + width - 16, lineY, { size: portrait ? 16 : 21, color: palette, weight: 750, align: 'right' });
    });
  });
  p.button(portrait ? 11 : 24, bottom + 12, w - (portrait ? 22 : 48), portrait ? 52 : 62,
    L(['回到試穿', 'Return to fitting']), compare, { kind: 'dark', size: 18 });
}
