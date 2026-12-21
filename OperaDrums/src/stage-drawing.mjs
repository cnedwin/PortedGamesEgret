// Lacquer rail and struck surfaces are static vector artwork. The travelling seals use only
// coloured rectangles, so their gold rims, enamel and relief can share a batch.
export const INK = 0x131c1b,
  LACQUER = 0x281820,
  RED = 0xb52c21,
  CORAL = 0xff7855,
  GOLD = 0xf7c160,
  IVORY = 0xfff1d5,
  BRONZE = 0xa76a35,
  JADE = 0x75d6b3,
  ASH = 0xffb8ae,
  NOTE_HALF = 23;

export const rect = (g, color, x, y, width, height, alpha = 1) =>
  g.beginFill(color, alpha).drawRect(x, y, width, height).endFill();

const stops = (light, middle, dark) => [
  { offset: 0, color: light }, { offset: 0.53, color: middle }, { offset: 1, color: dark }
];
const dot = (g, color, x, y, radius, alpha = 1) =>
  g.beginFill(color, alpha).drawCircle(x, y, radius).endFill();

function lozenge(g, color, x, y, w, h) {
  g.beginFill(color).moveTo(x - w, y).lineTo(x, y - h).lineTo(x + w, y).lineTo(x, y + h).endFill();
}

// A pair of embroidered cloud curls beside the target. Keep the route to its right clear.
function cloud(g, x, y, side) {
  g.lineStyle(1.6, GOLD, 0.56)
    .moveTo(x, y).lineTo(x + 21, y)
    .cubicCurveTo(x + 25, y - 14 * side, x + 42, y - 16 * side, x + 46, y - 1 * side)
    .curveTo(x + 57, y - 6 * side, x + 60, y + 3 * side)
    .lineTo(x + 83, y + 3 * side)
    .moveTo(x + 7, y + 5 * side).lineTo(x + 38, y + 5 * side)
    .cubicCurveTo(x + 46, y + 5 * side, x + 38, y - 11 * side, x + 31, y - 3 * side)
    .moveTo(x + 14, y + 10 * side).lineTo(x + 60, y + 10 * side)
    .lineStyle(0);
}

export function drawLane(g, { laneTop, laneBottom, laneY, hitX }) {
  const h = laneBottom - laneTop;
  rect(g, 0x100a0d, 0, laneTop - 6, 960, h + 15, 0.9);
  g.beginLinearGradientFill(0, laneTop, 0, laneBottom, stops(0x090e19, 0x182c30, 0x0b141d))
    .drawRect(0, laneTop, 960, h).endFill();
  // Dusk-red silk backing, with a brass binding shaped around the stationary drum.
  g.beginLinearGradientFill(6, 0, hitX + 46, 0, stops(0x51171a, 0x7e241e, 0x301316))
    .drawRect(0, laneTop, hitX, h).endFill();
  for (const [y, side] of [[laneTop, 1], [laneBottom, -1]]) {
    rect(g, 0x6a1a15, 0, y - 4, 960, 8);
    rect(g, 0xe47a3e, 0, y - 3, 960, 2);
    rect(g, GOLD, 0, y, 960, 1.5, 0.93);
    rect(g, 0xffdc83, 0, y + 8 * side, 960, 1, 0.49);
    for (let x = 269; x < 960; x += 124) {
      rect(g, BRONZE, x - 21, y + 7 * side, 42, 1, 0.73);
      lozenge(g, GOLD, x, y + 8 * side, 7, 2.5);
    }
    cloud(g, 7, y + 31 * side, side);
  }
  rect(g, GOLD, 0, laneY - 1, 960, 2, 0.13);
  lozenge(g, BRONZE, 56, laneY, 38, 4);
  lozenge(g, GOLD, 68, laneY, 12, 2);
  lozenge(g, IVORY, 99, laneY, 6, 4);
  // Dark silk behind the readout keeps the characters distinct from the stage painting.
  g.beginLinearGradientFill(0, laneBottom, 0, laneBottom + 80, [
    { offset: 0, color: 0x130c11, alpha: 0.91 },
    { offset: 0.79, color: 0x170f11, alpha: 0.74 },
    { offset: 1, color: 0x170f11, alpha: 0 }
  ]).drawRect(0, laneBottom + 5, 960, 76).endFill();
}

const halfOf = note => note.big ? 27 : note.kind === 'gong' ? 19 : NOTE_HALF;
const halfSpan = note => note.big ? Math.hypot(39,21) : (halfOf(note) + 1) * (note.kind === 'gong' ? Math.SQRT2 : 1);

/** Keep the centres at the chart time. At a slow scroll speed leave daylight even between
 * two consecutive large gongs or the sixteenth-note drum fills in a hard chart. */
export function sealScale(notes, i, speed) {
  const n = notes[i], before = notes[i - 1], after = notes[i + 1];
  const r = halfSpan(n);
  const left = before ? ((n.t - before.t) * speed - 3) / (r + halfSpan(before)) : 1;
  const right = after ? ((after.t - n.t) * speed - 3) / (r + halfSpan(after)) : 1;
  return Math.min(1, left, right);
}

export function drawSeal(g, note) {
  const h = halfOf(note), w = 2 * h;
  const gong = note.kind === 'gong';
  if(note.big && gong){
    // Two linked diamonds in the space of the original 54-unit rotated seal.
    for(const x of [-18,18]){
      for(const [r,ink] of [[21,0x190d12],[19,GOLD],[16,0x793714]]){
        g.beginFill(ink).moveTo(x-r,0).lineTo(x,-r).lineTo(x+r,0).lineTo(x,r).lineTo(x-r,0).endFill();
      }
    }
    rect(g,0x572212,-16,-10,32,20);
    rect(g,IVORY,-9,-11,18,2);
    rect(g,IVORY,-9,9,18,2);
    return;
  }
  const face = gong ? 0x854315 : RED;
  const edge = gong ? 0xffbd42 : 0xffab7d;
  rect(g, 0x0d080d, -h - 1, -h - 1, w + 2, w + 2);
  rect(g, edge, -h, -h, w, w);
  rect(g, IVORY, -h, -h, w, 2);
  rect(g, gong ? 0xffdf84 : 0xff7045, -h + 1, -h + 2, w - 2, w - 5);
  rect(g, gong ? 0x59281a : 0x6c1018, -h + 2, -h + 3, w - 4, w - 5);
  rect(g, face, -h + 3, -h + 3, w - 6, w - 8);
  rect(g, gong ? 0xffbc42 : 0xff7158, -h + 3, -h + 3, w - 6, h - 4, 0.27);
  // The big gong's second gilded rim is legible even with the English syllable.
  if (note.big) {
    rect(g, GOLD, -h + 5, -h + 5, w - 10, w - 10);
    rect(g, 0x843a13, -h + 7, -h + 7, w - 14, w - 14);
  }
  const m = h - 4;
  g.beginFill(gong ? 0xffec9b : 0xffc697, 0.94)
    .drawRect(-m, -m, 6, 2).drawRect(-m, -m + 2, 2, 4)
    .drawRect(m - 6, m - 2, 6, 2).drawRect(m - 2, m - 6, 2, 4)
    .endFill();
}

/** The roll strip is 100 units wide here and is scaled to the remaining time by the view. */
export function drawStrip(g) {
  rect(g, 0x130f13, 0, -19, 100, 39);
  rect(g, GOLD, 0, -17, 100, 34);
  rect(g, 0xbd4128, 0, -14, 100, 28);
  rect(g, 0xeb8251, 0, -12, 100, 5);
  rect(g, 0x802125, 0, 6, 100, 8);
  rect(g, 0xffde86, 0, -3, 100, 5);
}

export function drawReceiver(g) {
  dot(g, 0x150c12, 0, 2, 57);
  g.beginLinearGradientFill(-15, -50, 20, 50, stops(0xffdf8b, 0x944513, 0xedb357))
    .drawCircle(0, 0, 53).endFill();
  dot(g, 0x3e1516, 0, 0, 50);
  g.beginRadialGradientFill(-7, -14, 57, stops(0xb34c2c, 0x6d2523, 0x271223))
    .drawCircle(0, 0, 45).endFill();
  g.lineStyle(2, GOLD, 0.88).drawCircle(0, 0, 43).lineStyle(0);
  g.lineStyle(1, GOLD, 0.56).drawCircle(0, 0, 39).lineStyle(0);
  dot(g, 0x220f19, 0, 0, 29, 0.67);
  g.lineStyle(1, GOLD, 0.73).drawCircle(0, 0, 29).lineStyle(0);
  for (let i = 0; i < 24; i++) {
    const angle = i * Math.PI / 12;
    const x = 47 * Math.cos(angle), y = 47 * Math.sin(angle);
    lozenge(g, i % 3 === 0 ? IVORY : GOLD, x, y, i % 3 === 0 ? 4 : 2, 2.2);
  }
  rect(g, GOLD, -1.5, -54, 3, 108, 0.93);
  rect(g, IVORY, -0.5, -54, 1, 108);
  for (const side of [-1, 1]) {
    const y = side * 55;
    g.beginFill(IVORY).moveTo(-9, y).lineTo(9, y).lineTo(0, y - side * 12).endFill();
    lozenge(g, IVORY, side * 34, 0, 6, 3);
  }
  lozenge(g, IVORY, 0, 0, 10, 5);
}

/** Gold fittings above the instrument painting, in the same 960 by 540 space. */
export function drawMount(g) {
  // A skin stretched over two rows of brass trim.
  g.lineStyle(1.2, IVORY, 0.76).drawEllipse(84, 370, 70, 28).lineStyle(0);
  g.lineStyle(1, BRONZE).drawEllipse(89, 372, 60, 24).lineStyle(0);
  for (let i = -4; i <= 4; i++) {
    const y = 406 - i * i * 0.34;
    dot(g, 0x721716, 119 + i * 7.8, y, 2.4);
    dot(g, GOLD, 119 + i * 7.8, y - 0.9, 1.5);
  }
  // The top rail and the two feet carry the same lacquer and binding.
  rect(g, BRONZE, 179, 348, 92, 8);
  rect(g, RED, 179, 350, 92, 5);
  rect(g, GOLD, 177, 348, 96, 1.5);
  for (const x of [186, 264]) {
    rect(g, GOLD, x - 5, 351, 10, 2);
    rect(g, BRONZE, x - 3.5, 356, 1.5, 68);
    rect(g, GOLD, x - 7, 425, 14, 2);
    rect(g, BRONZE, x - 9, 427, 18, 2);
    const tx = x + (x === 186 ? -8 : 8);
    rect(g, BRONZE, tx - 1, 348, 2, 16);
    lozenge(g, GOLD, tx, 361, 3.5, 5);
    g.beginFill(RED).moveTo(tx, 364).lineTo(tx - 4, 384).lineTo(tx + 4, 384).endFill();
    rect(g, CORAL, tx - 1, 366, 1.5, 16);
    rect(g, GOLD, tx - 2, 366, 4, 2);
  }
  g.lineStyle(1.3, IVORY, 0.81).drawCircle(225, 395, 27).lineStyle(0);
  g.lineStyle(1, BRONZE, 0.76).drawCircle(225, 395, 22).lineStyle(0);
  dot(g, BRONZE, 225, 393, 8);
  dot(g, GOLD, 225, 392, 6);
  dot(g, IVORY, 224, 390, 2, 0.8);
}

export function drawStick(g, gong) {
  const length = gong ? 47 : 42;
  rect(g, 0x160d12, -4, -3, length + 5, 7);
  rect(g, 0xa85125, -3, -2, length + 4, 5);
  rect(g, 0xffd382, -3, -2, length + 3, 2);
  rect(g, RED, 0, -2, 12, 5);
  rect(g, GOLD, 10, -2, 2, 5);
  if (gong) {
    dot(g, 0x67151d, length, 0, 7);
    dot(g, 0xe44e30, length, -1, 5.5);
    dot(g, IVORY, length, -3, 2);
  } else rect(g, IVORY, length - 7, -2, 8, 4);
}

// A square red stamp for drum hits, a ringing bronze disc for gongs.
export function drawImpact(g, kind, big) {
  const drum = kind === 'drum';
  const color = drum ? CORAL : GOLD;
  const r = big ? 48 : 39;
  g.beginRadialGradientFill(0, 0, r, [
    { offset: 0, color: IVORY, alpha: 0.95 },
    { offset: 0.42, color, alpha: 0.66 },
    { offset: 1, color, alpha: 0.03 }
  ]).drawCircle(0, 0, r).endFill();
  if (drum) {
    g.lineStyle(3, CORAL).drawRoundRect(-34, -34, 68, 68, 12).lineStyle(0);
    g.lineStyle(1.5, IVORY).drawRoundRect(-31, -31, 62, 62, 9).lineStyle(0);
  } else {
    g.lineStyle(big ? 4 : 2.5, color).drawCircle(0, 0, r).lineStyle(0);
    g.lineStyle(1.5, IVORY).drawCircle(0, 0, r - 5).lineStyle(0);
  }
}

export function drawFlecks(g, kind, big) {
  // Fling gold leaf into the wake to the left, never over the notes to come.
  const n = big ? 17 : 10;
  for (let i = 0; i < n; i++) {
    const angle = (0.59 + 0.82 * i / (n - 1)) * Math.PI;
    const x = Math.cos(angle), y = Math.sin(angle);
    const radius = 42 + (i * 17 % 23), length = i % 3 ? 5 + i : 22;
    const color = i % 2 ? IVORY : kind === 'drum' ? CORAL : GOLD;
    const thickness = i % 3 ? 1.4 : 2.3;
    const cx = x * radius, cy = y * radius * 0.69;
    g.beginFill(color).moveTo(cx - y * thickness, cy + x * thickness)
      .lineTo(cx + x * length, cy + y * length * 0.69)
      .lineTo(cx + y * thickness, cy - x * thickness).endFill();
    if (i % 3 === 0) lozenge(g, GOLD, cx * 1.42, cy * 1.42, 2.7, 2);
  }
}

// The hit and the bloom share the same point on the painted instrument face.
export function drawResonance(g, gong) {
  const ry = gong ? 27 : 11;
  g.beginRadialGradientFill(0, 0, 34, [
    { offset: 0, color: IVORY, alpha: 0.94 },
    { offset: 0.4, color: GOLD, alpha: 0.58 },
    { offset: 1, color: gong ? GOLD : CORAL, alpha: 0 }
  ], ry).drawEllipse(-34, -ry, 68, ry * 2).endFill();
  g.lineStyle(1.6, IVORY, 0.9).drawEllipse(-30, -ry, 60, ry * 2).lineStyle(0);
}
