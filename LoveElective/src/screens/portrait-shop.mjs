// The catalogue folds vertically on phones. All slots and the facing plate
// share the landscape shop's inventory, selection and purchase actions.
import { SERIF, THEME, wrapText } from '../engine/ui.mjs';
import { NAVY, IVORY, GOLD, glint, mark, blossom } from '../art/campus-ui.mjs';
import { mount, plate, ribbon } from '../art/shop-catalogue.mjs';
import { poly, rrect } from '../art/draw.mjs';

export function shopLayout(screen) {
  if (!screen.portrait) return;
  const w = Math.min(560, screen.w - 12), h = Math.min(860, screen.h - 12);
  return { w, h, x: (screen.w - w) / 2, y: (screen.h - h) / 2 };
}

function fit(p, str, width, size, family) {
  return Math.min(size, Math.floor(size * width / p.measure(str, size, 600, family)));
}

export function portraitBook(p, shopId, title, money, leave, close) {
  const { g, panel: { w, h } } = p;
  const top = 69;
  const details = Math.min(286, Math.max(211, Math.round(h * .34)));
  const fold = h - details;
  const row = (fold - top - 60) / 2;
  const col = (w - 24) / 3;

  p.sheet(0, 0, w, h, { dark: true });
  g.save();
  blossom(g, w - 56, fold + 49, 66, '#ffcccb16');
  const paper = g.createLinearGradient(0, 0, w, fold);
  paper.addColorStop(0, '#fff0df');
  paper.addColorStop(.45, '#fffcf6');
  paper.addColorStop(1, '#fae7de');
  p.card(6, 7, w - 12, fold - 10, { fill: paper, stroke: GOLD, shadow: 0, r: 12 });
  for (const y of [top - 4, top + row, top + 2 * row]) {
    g.fillStyle = '#c69e746e';
    g.fillRect(22, y, w - 44, 1);
    glint(g, w / 2, y, 4, '#bf8a59');
  }
  for (const x of [29, 48, w - 48, w - 29]) {
    g.fillStyle = '#653752';
    g.fill(rrect(x - 4, fold - 17, 8, 8, 4));
    g.fillStyle = GOLD;
    g.fill(rrect(x - 2, fold - 16, 4, 22, 2));
  }
  g.fillStyle = '#973759';
  g.fill(poly([[20, 2], [62, 2], [62, 62], [41, 52], [20, 62]]));
  mark(g, shopId, 41, 30, 27, IVORY);
  g.restore();
  const moneyText = '¥ ' + money;
  const titleSize = fit(p, title, w - 226, 23, SERIF);
  p.text(title, 70, 34 - titleSize * .6, { family: SERIF, weight: 600, size: titleSize, color: NAVY });
  p.text(moneyText, w - 91, 24, { weight: 600, align: 'right', color: THEME.gold, size: fit(p, moneyText, 65, 17) });
  p.button(w - 82, 11, 68, 50, leave, close, { kind: 'dark', size: 16 });

  return { w, h, top, fold, row, col, centre: w / 2, pagerY: fold - 33 };
}

export function portraitSwatch(p, book, { i, rowSize, name, price, colour, picked, qty, icon }) {
  const { g } = p;
  const { top, row, col, centre } = book;
  const cx = centre + (i % 3 - (rowSize - 1) / 2) * col;
  const y = top + Math.floor(i / 3) * row;
  p.font(16, 600);
  const lines = wrapText(g, name, col - 8);
  const size = Math.min(col - 20, (row - (lines.length > 1 ? 76 : 57)) * .87);
  const cy = y + (row - 35 - lines.length * 19) / 2;
  g.save();
  g.translate(cx, cy);
  g.scale(size / 116, size / 116);
  mount(g, 0, 0, picked);
  g.restore();
  icon(cx - size / 2, cy - size / 2, size);
  p.text(lines.join('\n'), cx, y + row - 35 - lines.length * 19, {
    align: 'center', size: 16, weight: 600, lineH: 19, color: picked ? THEME.rose : NAVY,
  });
  const band = Math.min(1, (col - 8) / 122);
  g.save();
  g.translate(cx, y + row - 18);
  g.scale(band, .9);
  ribbon(g, 0, 0, colour);
  g.restore();
  p.text(price, cx, y + row - 29, { size: 15, color: IVORY, align: 'center' });
  if (qty) p.chip('×' + qty, cx + col / 2 - 44, y + 3, { color: THEME.violet, size: 14, padX: 6, h: 24 });
  return [cx - col / 2 + 1, y + 1, col - 2, row - 2];
}

export function portraitDetail(p, book, { heading, name, bonus, style, caption, icon }) {
  const { g } = p;
  const { w, h, fold } = book;
  const buyH = Math.min(65, Math.max(54, (h - fold) * .23));
  const buyY = h - buyH - 15;
  const size = h - fold >= 245 ? 17 : 16;
  p.font(size);
  const lines = wrapText(g, caption.replaceAll('\n', ''), w - 48);
  const captionY = buyY - lines.length * (size + 4) - 7;
  const centre = (captionY + fold + 5) / 2;
  const radius = Math.min(w * .155, (captionY - fold - 20) * .47);
  const cx = radius * 1.35 + 17;
  const x = cx + radius * 1.35 + 12;
  const room = w - x - 18;
  g.save();
  g.translate(cx, centre);
  g.scale(radius / 106, radius / 106);
  plate(g, 0, 0);
  g.restore();
  icon(cx - radius * .83, centre - radius * .83, radius * 1.66);
  const label = [heading, bonus].filter(Boolean).join(' · ');
  p.font(16, 500);
  const styles = style ? wrapText(g, style, room) : [];
  const start = centre - (56 + styles.length * 19) / 2;
  p.text(label, x, start, { color: GOLD, size: fit(p, label, room, 16), weight: 600 });
  p.text(name, x, start + 22, { color: IVORY, size: fit(p, name, room, 23, SERIF), weight: 600, family: SERIF });
  if (styles.length) p.text(styles.join('\n'), x, start + 53, { size: 16, color: '#ffd4c7', lineH: 19 });
  p.text(lines.join('\n'), w / 2, captionY, { size, align: 'center', lineH: size + 4, color: IVORY });
  return [18, buyY, w - 36, buyH];
}
