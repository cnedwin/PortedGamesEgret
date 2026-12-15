// Printed stationery, foil and cloth beneath the catalogue's native labels.
import { ellipse, poly, rgba, rrect } from './draw.mjs';
import { NAVY, IVORY, GOLD, PEACH, glint, mark, blossom } from './campus-ui.mjs';

function trace(g, shape, fill, edge, width = 1) {
  if (fill) {
    g.fillStyle = fill;
    g.fill(shape);
  }
  if (edge) {
    g.lineWidth = width;
    g.strokeStyle = edge;
    g.stroke(shape);
  }
}

function silk(g, x, y, w, h, ...stops) {
  const ink = g.createLinearGradient(x, y, x + w, y + h);
  stops.forEach((s, i) => ink.addColorStop(i / (stops.length - 1), s));
  return ink;
}

const disc = (x, y, r) => ellipse(x, y, r, r);

/** The light stock page and the darker facing plate meet at the stitched fold. */
export function catalogue(g, shop) {
  g.save();
  const cover = rrect(8, 20, 893, 605, 18);
  g.shadowColor = '#1c0b1c86';
  g.shadowBlur = 14;
  g.shadowOffsetY = 7;
  trace(g, cover, NAVY, GOLD, 2);
  g.shadowColor = 'transparent';
  trace(g, rrect(15, 27, 879, 590, 14), null, '#fff1c85c');
  trace(g, new Path2D('M22 40 Q273 21 551 41 L551 611 Q270 589 22 607 Z'), '#c09372', GOLD);
  trace(g, new Path2D('M22 33 Q311 11 551 37 L551 602 Q271 583 22 599 Z'),
    silk(g, 130, 28, 225, 601, '#fff1df', '#fffaf4', '#fcf0e4'), '#f5d9b3');
  const right = new Path2D('M551 37 Q691 16 888 31 L888 603 Q702 584 551 602 Z');
  trace(g, right, silk(g, 557, 38, 280, 533, '#393153', '#19263f', '#263654'), '#c39f83');
  g.save();
  g.clip(right);
  blossom(g, 848, 502, 93, '#ad8cb527');
  blossom(g, 802, 540, 38, '#efd39d1c');
  blossom(g, 597, 108, 54, '#e9b7b61c');
  for (const r of [146, 161, 195]) trace(g, disc(765, 143, r), null, '#fbd5af1a');
  g.restore();
  trace(g, rrect(526, 37, 49, 565, 0),
    silk(g, 526, 0, 49, 0, '#815c3d00', '#85574135', '#220f22b0', '#0e1b2c48', '#172a5200'));
  for (const y of [74, 100, 532, 558]) {
    for (const x of [539, 562]) trace(g, disc(x, y, 4), '#301c2a', GOLD);
    trace(g, rrect(537, y - 4, 27, 7, 3), silk(g, 537, y - 4, 0, 7, '#d9ab74', '#fff2bc', '#80503a'));
  }

  // The shop icon and exit are woven into projecting bookmarks.
  trace(g, poly([[47,11],[106,11],[106,104],[77,89],[47,104]]),
    silk(g, 47, 0, 59, 0, '#68213c', '#b54766', '#83304d'), GOLD);
  trace(g, poly([[51,16],[102,16],[102,96],[77,83],[51,96]], false), null, '#fcd5a7af');
  mark(g, shop, 77, 57, 36, IVORY);
  trace(g, poly([[773,10],[866,10],[866,95],[820,81],[773,95]]),
    silk(g, 773, 10, 92, 0, '#182239', '#3f435f', '#21263a'), GOLD);
  trace(g, poly([[777,14],[862,14],[862,89],[820,76],[777,89]], false), null, '#fbd49f69');
  glint(g, 819, 23, 5);
  mark(g, 'arrow', 850, 52, 18, GOLD);

  const foil = silk(g, 40, 0, 480, 0, '#c5976200', '#c59762d4', '#c5976200');
  for (const y of [90, 302, 513]) trace(g, rrect(40, y, 480, 1, 0), foil);
  for (const y of [302, 513]) glint(g, 282, y, 5, '#bc875a');
  trace(g, disc(425, 60, 14), '#bc8350', '#f6c988');
  trace(g, disc(425, 60, 11), null, '#ffe9b988');
  g.restore();
}

/** The original illustration rests inside a foil-stamped oval mount. */
export function plate(g, cx, cy) {
  g.save();
  const light = g.createRadialGradient(cx - 21, cy - 42, 17, cx, cy, 128);
  light.addColorStop(0, '#fffdf6');
  light.addColorStop(.8, '#f9dec4');
  light.addColorStop(1, '#da9ba4');
  trace(g, ellipse(cx, cy, 106, 103), light, '#fed49d', 2);
  trace(g, ellipse(cx, cy, 113, 110), null, '#f4c59182');
  g.translate(cx, cy);
  g.rotate(-.38);
  trace(g, ellipse(0, 0, 148, 62), null, '#ffe2a98a');
  for (const side of [1, -1]) {
    glint(g, side * 145, side * 12, 8);
    glint(g, side * 137, side * 24, 4, PEACH);
  }
  g.restore();
}

/** The selected swatch carries a rose halo. Other items share bare paper. */
export function mount(g, x, y, selected) {
  g.save();
  if (selected) {
    trace(g, disc(x, y, 65), silk(g, x, y - 65, 0, 130, '#ffd6ce', '#e8b9b0'), '#ab575c');
    trace(g, disc(x, y, 61), null, '#fffaf1');
    glint(g, x + 51, y - 41, 9, '#9c364c');
    glint(g, x - 60, y + 19, 6, '#be683e');
  } else {
    trace(g, ellipse(x, y + 48, 48, 8), '#71323c16');
  }
  g.restore();
}

export function ribbon(g, x, y, color) {
  g.save();
  g.translate(x, y);
  for (const d of [-1, 1]) {
    trace(g, poly([[39*d,-9],[61*d,-9],[55*d,3],[61*d,15],[39*d,15]]), color);
    trace(g, poly([[39*d,8],[48*d,10],[39*d,15]]), rgba(NAVY,.44));
  }
  trace(g, rrect(-48, -15, 96, 26, 3), color, '#fff5e8d9');
  trace(g, rrect(-46, -13, 92, 22, 2), null, '#ffe9bf47');
  g.restore();
}

export function pageArrow(g, x, y, dir) {
  g.save();
  g.translate(x, y);
  g.scale(dir, 1);
  trace(g, new Path2D('M-37 -8 L11 -6 L5 -16 Q21 -6 36 0 Q21 7 5 16 L11 6 L-37 8 L-26 0 Z'),
    silk(g, -42, 0, 76, 0, '#c88967', '#954061'));
  glint(g, -14, 0, 5, IVORY);
  g.restore();
}
