// A ribbon over the paper drawer, with the same named controls in both orientations.
import { THEME, SERIF, wrapText } from '../engine/ui.mjs';
import { rrect, rgba } from '../art/draw.mjs';
import { mark, glint, blossom } from '../art/campus-ui.mjs';
import { SLOTS, STYLES } from '../data/items.mjs';

const champagne = '#ffe0a9', rose = '#ffb3c2';

export function line(p, text, x, y, width, style) {
  const size = Math.min(style.size, style.size * width / Math.max(1, p.measure(text, style.size, style.weight, style.family)));
  p.text(text, x, y, { ...style, size });
}

export function dot(g, x, y, r, colour) {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fillStyle = colour;
  g.fill();
  g.strokeStyle = '#242f423d';
  g.lineWidth = 1;
  g.stroke();
}

function ribbonTab(p, label, x, y, w, active, tap, disabled) {
  const ink = disabled ? '#a8a7b7' : active ? champagne : '#fff8ef';
  if (active) {
    const g = p.g;
    g.fillStyle = '#ffe7ce17';
    g.fill(rrect(x, y, w, 50, 10));
    g.fillStyle = champagne;
    g.fillRect(x + 6, y + 48, w - 12, 2);
    glint(g, x + w / 2, y + 49, 4, champagne);
  }
  line(p, label, x + w / 2, y + 13, w - 6, { size: 17, weight: 700, color: ink, align: 'center' });
  p.hit(x, y, w, 52, tap, { label, selected: active, disabled });
}

export function fittingRibbon(p, { L, name, charm, portrait, mode, openRack, mix, canMix, showLooks, close, walk, pose, greet }) {
  const { w } = p.panel, g = p.g;
  const h = portrait ? 62 : 80;
  const y = (h - 52) / 2;
  const fabric = g.createLinearGradient(0, 0, w, h);
  fabric.addColorStop(0, '#172b4a');
  fabric.addColorStop(.58, '#363756');
  fabric.addColorStop(1, '#512d4f');
  g.save();
  g.clip(rrect(1, 1, w - 2, h + 20, 17));
  g.fillStyle = fabric;
  g.fillRect(0, 0, w, h);
  blossom(g, w - 80, -8, 51, '#ffb3c21c');
  blossom(g, 0, h - 6, 37, '#ffdfba20');
  g.strokeStyle = '#ffdfb770';
  g.lineWidth = 1;
  g.setLineDash([3, 4]);
  g.beginPath(); g.moveTo(0, h - 2); g.lineTo(w, h - 2); g.stroke();
  g.restore();
  if (!portrait) {
    mark(g, 'dress', 35, 38, 30, champagne);
    p.button(191, y, 106, 52, L(['試走兩步', 'Try walking']), walk, { size: 16, kind: 'dark' });
    if (pose) p.button(301, y, 62, 52, L(['擺姿勢', 'Pose']), pose, { size: 16, kind: 'dark' });
    if (greet) p.button(367, y, 62, 52, L(['致意', 'Greet']), greet, { size: 16, kind: 'dark' });
  }
  const x = portrait ? 13 : 58;
  const left = portrait ? Math.min(145, w * .29) : 435;
  const end = portrait ? w - Math.min(110, w * .189) : 634;
  const span = (end - left) / (portrait ? 3 : 2);
  line(p, name, x, y + 1, (portrait ? left : 192) - x - 8, { size: portrait ? 20 : 23, family: SERIF, weight: 750, color: THEME.light });
  line(p, L(['魅力', 'Charm']) + '  +' + charm, x, y + (portrait ? 29 : 34), 102, { size: 15, weight: 700, color: rose });
  ribbonTab(p, L(['衣櫥', 'Wardrobe']), left, y, span - 3, mode === 'rack', openRack);
  ribbonTab(p, L(['染色', 'Dye']), left + span, y, span - 3, mode === 'dye', mix, !canMix);
  if (portrait) ribbonTab(p, L(['搭配', 'Looks']), left + 2 * span, y, span - 3, mode === 'looks', showLooks);
  p.button(end + 2, y, w - end - (portrait ? 9 : 25), 52, L(['穿好了', 'Done']), close, { kind: 'primary', size: portrait ? 16 : 19 });
}

// Fine outlines on a 24-unit grid identify the seven categories without
// compressing their longer English names into the available thumb targets.
const shapes = {
  top: 'M8 3Q12 10 16 3L22 6L20 12L17 11V21H7V11L4 12L2 6Z',
  bottom: 'M7 3H17L20 21H14L12 11L10 21H4Z M7 7H17 M12 7V9',
  dress: 'M8 3Q12 9 16 3L17 6L15 10L21 19Q12 23 3 19L9 10L7 6Z M9 10H15',
  outer: 'M8 3L12 10L16 3L20 6L22 17L18 18L16 11V21H8V11L6 18L2 17L4 6Z M12 10V21 M8 3L6 8L12 13L18 8L16 3',
  legs: 'M9 3H18V13Q18 18 15 19L9 22Q1 22 4 16L9 13Z M9 7H18 M14 13Q14 16 18 16',
  acc: 'M3 4Q12 22 21 4 M12 13L16 17L12 22L8 17Z M4 6L2 8L4 10L6 8Z',
  hair: 'M5 19C-5 3 19-5 21 10Q22 16 18 20L18 12Q13 10 12 7Q11 11 5 13Z M8 14Q9 20 12 21Q15 20 16 14',
};
const brief = { outer: 'Coat', legs: 'Socks', acc: 'Extras' };

function categories(p, slots, tab, browse, L, palette) {
  const step = (p.panel.w - 12) / slots.length;
  slots.forEach((id, i) => {
    const x = 6 + i * step, mid = x + step / 2, active = tab === id;
    const ink = active ? palette : THEME.soft;
    const g = p.g;
    if (active) {
      g.fillStyle = rgba(palette, .11);
      g.fill(rrect(x + 1, 66, step - 2, 55, 10));
    }
    if (id === 'shoes') mark(g, 'field', mid, 81, 22, ink);
    else {
      g.save();
      g.translate(mid - 12, 69);
      g.lineWidth = 1.65; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = ink;
      g.stroke(new Path2D(shapes[id]));
      g.restore();
    }
    const label = L(SLOTS[id]);
    line(p, L([SLOTS[id][0], brief[id] ?? SLOTS[id][1]]), mid, 94, step - 4,
      { size: 15, weight: active ? 750 : 550, color: ink, align: 'center' });
    p.hit(x + 1, 65, step - 2, 57, () => browse(id), { label, selected: active });
  });
}

function sample(p, { id, title, colours, select, picked, on, palette, icon, L }, x, y, w, h) {
  p.card(x, y, w, h, { r: 12, fill: picked ? '#fffefa' : '#f8eee8', stroke: picked ? palette : THEME.line,
    lineW: picked ? 2.2 : 1, shadow: picked ? .11 : 0 });
  const label = title(id), mid = x + w / 2;
  let lines, size = 16;
  do {
    p.font(size, 700);
    lines = wrapText(p.g, label, w - 8);
    if (lines.length <= 2 || size <= 13) break;
    size--;
  } while (true);
  const bottom = y + h - (size + 3) * lines.length - 7;
  const side = Math.min(w - 13, bottom - y - 5);
  icon(p, id, mid, y + (bottom - y - side) / 2, side);
  p.text(lines.join('\n'), mid, bottom, { size, lineH: size + 3, weight: 700, color: picked ? palette : THEME.ink, align: 'center' });
  if (on) {
    dot(p.g, x + 15, y + 15, 10, picked ? palette : THEME.mint);
    p.g.save();
    p.g.translate(x + 15, y + 15);
    p.g.strokeStyle = '#fff9ec'; p.g.lineWidth = 2;
    p.g.stroke(new Path2D('M-5 0L-1 4L5-4'));
    p.g.restore();
  }
  colours(id).forEach((tint, j) => dot(p.g, x + w - 12, y + 13 + 16 * j, 6, tint));
  p.hit(x, y, w, h, () => select(id), { label: on ? label + ' · ' + L(['穿著中', 'Worn']) : label, selected: picked });
}

export function portraitRack(p, data) {
  const { L, slots, tab, browse, palette, selected, visible, owns, page, pages, turn, edit, remove, title, details, walk, pose, greet, hero } = data;
  const { w, h } = p.panel, footer = h - 62, info = footer - 60;
  categories(p, slots, tab, browse, L, palette);
  if (!visible.length) {
    mark(p.g, 'dress', w / 2, 160, 40, palette);
    p.text(L(['這裡還沒有衣服', 'Nothing in this section yet']), w / 2, 190,
      { family: SERIF, size: 20, weight: 750, align: 'center' });
    p.text(L(hero ? ['到商店街的花漾衣櫥看看吧。', 'Find new pieces at Bloom Boutique on the shopping street.']
      : ['送她一件新衣，或解鎖新的套裝。', 'Give her a new piece or unlock another outfit.']),
      w / 2, 224, { size: 16, align: 'center', maxW: w - 42, lineH: 21, color: THEME.soft });
  } else {
    const step = (w - 16) / Math.max(2, visible.length);
    visible.forEach((id, i) => sample(p, { ...data, id, picked: id === selected, on: owns(id) },
      12 + i * step, 128, step - 8, info - 130));
    if (visible.length === 1) {
      const x = 18 + step;
      p.text(L(['試穿小提醒', 'Fitting tip']), x, 140, { size: 18, weight: 700, color: palette });
      p.text(L(tab === 'hair' ? ['到髮廊換髮型，回衣櫥調整髮色。', 'Find new cuts at the Hair Studio. Change hair colour here.']
        : ['每件衣服都會記住你挑的顏色。', 'Each piece remembers its own colours.']),
        x, 169, { size: 15, maxW: w - x - 14, color: THEME.soft, lineH: 19 });
    }
    if (selected) {
      line(p, title(selected), 16, info + 4, w - (remove ? 146 : 32), { size: 18, weight: 750, color: palette });
      const detailW = w - (remove ? 146 : 32);
      const compact = p.measure(details, 15, 550) > detailW
        ? details.replaceAll('  ·  ', '  ').replaceAll(' +', '+') : details;
      line(p, compact, 16, info + 30, detailW, { size: 15, weight: 550, color: THEME.soft });
      if (remove) p.button(w - 124, info + 3, 112, 52, L(['卸下這件', 'Remove']), remove,
        { size: 16, accessibleName: L(['卸下這件', 'Remove piece']) });
    } else {
      p.text(L(['選一件試穿，再替它配色。', 'Try it on, then choose its colours.']), 16, info + 16, { size: 16, color: THEME.soft });
    }
  }
  const left = (w - 26) * .594;
  const first = left * .42, small = (left - first - 8) / 2;
  p.button(10, footer, first, 52, L(['試走兩步', 'Walk']), walk, { size: 16, kind: 'dark', accessibleName: L(['試走兩步', 'Try walking']) });
  p.button(14 + first, footer, small, 52, L(['擺姿勢', 'Pose']), pose, { size: 16, kind: 'dark', disabled: !pose });
  p.button(18 + first + small, footer, small, 52, L(['致意', 'Greet']), greet, { size: 16, kind: 'dark', disabled: !greet });
  if (pages > 1) {
    p.button(left + 16, footer, 52, 52, '‹', () => turn(-1), { accessibleName: L(['上一頁', 'Previous page']), size: 26 });
    p.text((page + 1) + '/' + pages, (left + w + 6) / 2, footer + 14, { size: 16, align: 'center' });
    p.button(w - 62, footer, 52, 52, '›', () => turn(1), { accessibleName: L(['下一頁', 'Next page']), size: 26 });
  } else p.button(left + 16, footer, w - left - 26, 52, L(['調整配色', 'Edit colours']), edit,
    { size: 16, disabled: !selected });
}

export function portraitLooks(p, { L, stats, palette, presets, apply, aff, likes, openRack }) {
  const { w, h } = p.panel, row = (h - 218) / 4;
  const columns = (w - 24) / 2;
  const sorted = Object.entries(STYLES).map(([id, label]) => [L(label), stats[id] ?? 0]).sort((a, b) => b[1] - a[1]);
  p.heart(25, 86, 8, THEME.rose);
  line(p, likes ? L(['她偏愛', 'She likes']) + '  ·  ' + likes : L(['穿搭風格', 'Outfit style']), 42, 74, w - 60,
    { size: 18, family: SERIF, weight: 750, color: THEME.rose });
  sorted.forEach(([name, points], i) => {
    const x = 15 + (i % 2) * columns, y = 108 + Math.floor(i / 2) * row;
    line(p, name, x, y, columns - 56, { size: 15, color: THEME.soft, weight: 600 });
    p.text(String(points), x + columns - 14, y, { size: 16, color: palette, align: 'right', weight: 700 });
    p.bar(x, y + 23, columns - 14, 7, points, 10, { color: palette });
  });
  if (likes) {
    p.text(L(['整套試穿', 'Try an outfit']), 16, h - 100, { size: 17, color: THEME.soft, weight: 700 });
    const span = (w - 16) / 3;
    presets.forEach(([id, label, need], i) => {
      const locked = need > aff;
      p.button(11 + i * span, h - 68, span - 6, 57, L(label), () => apply(id), {
        size: 16, disabled: locked, sub: locked ? '♥ ' + need : undefined, kind: 'dark',
      });
    });
  } else {
    p.text(L(['搭配學姊喜歡的風格，聊天時更容易拉近距離。', 'Match her style to grow closer in conversation.']),
      14, h - 110, { maxW: w - 28, size: 16, lineH: 21, color: THEME.soft });
    p.button(12, h - 62, w - 24, 52, L(['回衣櫥繼續搭配', 'Back to wardrobe']), openRack, { size: 16, kind: 'dark' });
  }
}

export function portraitDye(p, { L, title, icon, colours, channel, setChannel, swatches, start, next, setColour, hair, undo, dismiss, spectrum }) {
  const { w, h } = p.panel;
  const current = colours[channel];
  const single = colours.length === 1;
  icon(p, w * .1, 69, 50);
  const room = w * .46 - 42, long = p.measure(title, 14, 700) > room;
  if (long) p.text(title, w * .1 + 33, 64, { size: 14, weight: 700, maxW: room, lineH: 17 });
  else line(p, title, w * .1 + 33, 69, room, { size: 17, weight: 700 });
  dot(p.g, w * .1 + 40, long ? 111 : 105, 7, current);
  p.text(current.toUpperCase(), w * .1 + 55, long ? 100 : 94, { size: 15, color: THEME.soft });
  if (single) {
    p.text(L(hair ? ['髮色', 'Hair colour'] : ['單色款', 'Single colour']), w - 20, 84, { size: 17, align: 'right', color: THEME.soft });
  } else {
    const span = (w * .44 - 10) / 2;
    [['主色', 'Main'], ['輔色', 'Trim']].forEach((name, i) => {
      const x = w * .56 + i * span;
      p.segment(x, 68, span - 4, 52, L(name), i === channel, () => setChannel(i), { size: 16 });
    });
  }
  // Each dye gets a full thumb target. Long palettes use the last column to turn pages.
  const page = swatches.length > 14;
  const span = (w - 18) / 7;
  const across = page ? 6 : 7;
  const row = Math.max(54, Math.min(62, (h - 264) / 2));
  swatches.slice(start, start + across * 2).forEach((colour, i) => {
    const x = 9 + (i % across) * span, y = 124 + Math.floor(i / across) * row;
    const on = current.toLowerCase() === colour.toLowerCase();
    const cx = x + span / 2, cy = y + row / 2;
    dot(p.g, cx, cy, 19, colour);
    if (on) {
      p.g.strokeStyle = THEME.ink;
      p.g.lineWidth = 2;
      p.g.beginPath(); p.g.arc(cx, cy, 22, 0, Math.PI * 2); p.g.stroke();
      dot(p.g, cx, cy, 8, '#fff9ec'); dot(p.g, cx, cy, 4, THEME.ink);
    }
    p.hit(x + 1, y + 1, span - 2, row - 2, () => setColour(colour), { label: L(['色票 ', 'Colour ']) + colour, selected: on });
  });
  if (page) {
    const x = w - span - 9, cy = 124 + row;
    p.card(x + 2, 127, span - 4, 2 * row - 6, { fill: '#eee3dd', stroke: THEME.line, shadow: 0 });
    p.text(start ? '‹' : '›', x + span / 2, cy - 38, { size: 31, align: 'center' });
    p.text(start ? '2/2' : '1/2', x + span / 2, cy + 10, { size: 15, align: 'center', color: THEME.soft });
    p.hit(x, 125, span, 2 * row - 2, next, { label: L(start ? ['上一頁', 'Previous page'] : ['下一頁', 'Next page']) });
  }
  const y = Math.round(128 + 2 * row);
  spectrum(p, 12, y, w - 24, h - 68 - y);
  const half = (w - 30) / 2;
  p.button(12, h - 62, half, 52, L(['復原這個顏色', 'Undo colour']), undo, { size: 16, disabled: !undo });
  p.button(18 + half, h - 62, half, 52, L(['回衣櫥繼續搭配', 'Back to wardrobe']), dismiss, { size: 16, kind: 'dark' });
}
