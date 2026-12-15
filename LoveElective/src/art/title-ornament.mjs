// Drawn below the native text and touch targets, in the same 1280 × 720 space.
// The menu repeats the sealed envelope and brass armillary in the cover art.
import { heart, rgba, star } from './draw.mjs';

const GOLD = '#ffdb99';
const ROSE = '#ffabac';

function line(g, d, color, width = 1) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.stroke(new Path2D(d));
}

function gleam(g, x, y, r, color = GOLD) {
  const light = g.createRadialGradient(x, y, 0, x, y, r * 2);
  light.addColorStop(0, rgba(color, .55));
  light.addColorStop(1, rgba(color, 0));
  g.fillStyle = light;
  g.fillRect(x - 2 * r, y - 2 * r, r * 4, r * 4);
  g.fillStyle = color;
  g.fill(star(x, y, r, r * .18, 4));
}

function petal(g, x, y, angle, scale) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.scale(scale, scale);
  const blush = g.createLinearGradient(0, -9, 0, 8);
  blush.addColorStop(0, '#fff3de');
  blush.addColorStop(.5, ROSE);
  blush.addColorStop(1, '#ce637d');
  g.fillStyle = blush;
  g.fill(new Path2D('M0 9 Q-11 0 -4 -9 L0 -6 L3 -9 Q10 -3 0 9'));
  line(g, 'M0 9 Q2 3 1 -1', '#fff2d9ab', .7);
  g.restore();
}

function blossom(g, x, y, size) {
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 2 / 5 + .2;
    petal(g, x + Math.sin(a) * size * .43, y - Math.cos(a) * size * .43, a, size / 16);
  }
  g.fillStyle = '#843553';
  g.fill(star(x, y, size * .35, size * .15));
  gleam(g, x, y, size * .34);
}

/** A brass orbit frames the logotype. Keep the cover clear beyond the left colonnade. */
export function drawOrbits(g) {
  g.save();
  const veil = g.createLinearGradient(0, 0, 550, 0);
  veil.addColorStop(0, '#10142bf2');
  veil.addColorStop(.44, '#141631cf');
  veil.addColorStop(.77, '#18172f8a');
  veil.addColorStop(1, '#26152e00');
  g.fillStyle = veil;
  g.fillRect(0, 0, 550, 720);

  const gold = g.createLinearGradient(0, 0, 485, 0);
  gold.addColorStop(0, '#ffdaa400');
  gold.addColorStop(.25, '#ffdaa4af');
  gold.addColorStop(.64, '#ffd29e55');
  gold.addColorStop(.93, '#ffcb9ee8');
  gold.addColorStop(1, '#ffdaa400');
  line(g, 'M-15 279 C-39 258 158 114 364 94 C519 79 421 231 280 267 C158 298 65 278 23 264', '#ffc9a02f');
  line(g, 'M-8 253 C106 294 385 270 449 186 C507 110 477 73 383 85', gold, 1.1);
  line(g, 'M43 273 C178 304 416 246 460 173', '#ffc8aa4a');
  line(g, 'M332 52 L375 73 L422 58 L440 109 L411 139', '#ffdaa34c');
  for (const [x, y, r] of [[375,73,4],[422,58,7],[440,109,3],[43,119,4],[97,271,6],
    [312,257,3],[408,220,6],[457,172,10],[352,35,2],[190,251,2],[35,361,3],[315,48,2]]) {
    gleam(g, x, y, r);
  }
  blossom(g, 433, 104, 17);
  petal(g, 392, 84, 1, .72);
  petal(g, 44, 252, -.47, .95);
  petal(g, 429, 238, .74, 1.05);
  petal(g, 346, 269, 1.8, .62);
  g.restore();
}

/** In portrait the page already carries the cover above the game stage. */
export function drawLetterPaper(g) {
  const wash = g.createRadialGradient(915, 220, 35, 770, 270, 860);
  wash.addColorStop(0, '#3c3255');
  wash.addColorStop(.58, '#1c1d3a');
  wash.addColorStop(1, '#111429');
  g.fillStyle = wash;
  g.fillRect(0, 0, 1280, 720);
  line(g, 'M-68 385 C162 -83 1086 -84 1250 157 C1373 342 1024 758 237 688', '#ffd6a54c', 2);
  line(g, 'M287 728 C1217 662 1490 137 1167 -22', '#ffd6a52e', 2);
  line(g, 'M1092 22 L1149 104 L1240 76 L1189 213 L1270 243', '#ffd6a56c', 2);
  for (const [x, y] of [[122,160],[1174,234],[1149,104],[1240,76],[1189,213],[577,655],[232,685]]) {
    gleam(g, x, y, 12);
  }
  blossom(g, 98, 80, 36);
  petal(g, 73, 250, -.6, 2);
  petal(g, 1101, 607, 1.9, 2);
}

/** A folded invitation with a wax seal. Its painted tip fits within the hit box. */
export function drawInvitation(g, x, y, w, h) {
  g.save();
  g.translate(x, y);
  g.scale(w / 358, h / 84);
  const paper = new Path2D('M4 11 L326 6 L354 41 L327 76 L4 72 L16 41 Z');
  const wash = g.createLinearGradient(70, 4, 84, 80);
  wash.addColorStop(0, '#fff4de');
  wash.addColorStop(.46, '#fff5e9');
  wash.addColorStop(1, '#eac2af');
  g.save();
  g.shadowColor = '#080717b3';
  g.shadowOffsetY = 6;
  g.shadowBlur = 14;
  g.fillStyle = wash;
  g.fill(paper);
  g.restore();
  g.strokeStyle = '#eac38a';
  g.lineWidth = 1.3;
  g.stroke(paper);
  line(g, 'M11 15 L324 10 L348 41 L325 72 L11 68 L23 41 Z', '#b3775f92');
  line(g, 'M15 12 L51 42 L92 10 M11 71 L53 41 L93 72', '#b97d6895', 1.3);
  line(g, 'M18 13 L51 40 L89 11', '#fff8ee', 2);
  line(g, 'M306 32 L316 41 L306 50', '#854357', 2);
  line(g, 'M314 32 L324 41 L314 50', '#bd805e');
  g.translate(53, 42);
  g.scale(358 / w * h / 84, 1);
  const seal = g.createLinearGradient(-10, -20, 10, 20);
  seal.addColorStop(0, '#f8978c');
  seal.addColorStop(.32, '#bb415e');
  seal.addColorStop(1, '#6d1739');
  g.fillStyle = seal;
  g.beginPath();
  g.arc(0, 1, 21, 0, 2 * Math.PI);
  g.fill();
  g.beginPath();
  g.arc(0, 0, 17, 0, 2 * Math.PI);
  g.strokeStyle = '#ffcd90';
  g.lineWidth = 1;
  g.stroke();
  g.fillStyle = '#ffd696';
  g.fill(heart(0, 0, 9));
  gleam(g, -12, -12, 6, '#fff4df');
  g.restore();
}

const marks = {
  new: 'M-12 11 C-16 -7 8 -10 16 -15 Q14 -5 9 -2 L4 -1 L8 1 Q3 9 -9 9 M-16 15 L8 -7',
  album: 'M0 -7 Q-8 -13 -16 -10 L-16 10 Q-8 7 0 13 Q8 7 16 10 L16 -10 Q8 -13 0 -7 L0 13',
  language: 'M-12 0 A12 12 0 1 1 12 0 A12 12 0 1 1 -12 0 L12 0 M0 -12 Q-11 0 0 12 Q11 0 0 -12',
  sound: 'M-12 -4 L-6 -4 L0 -10 V10 L-6 4 H-12 Z M5 -6 Q11 0 5 6 M9 -10 Q18 0 9 10',
  muted: 'M-12 -4 L-6 -4 L0 -10 V10 L-6 4 H-12 Z M6 -4 L14 4 M6 4 L14 -4',
};

export function drawMark(g, key, x, y, scale = 1) {
  g.save();
  g.translate(x, y);
  g.scale(scale, scale);
  g.lineJoin = g.lineCap = 'round';
  line(g, marks[key], GOLD, 1.7);
  if (key === 'new' || key === 'album') gleam(g, 12, -10, 5, '#ffbdc1');
  g.restore();
}

/** Secondary choices lie along gold hairlines that dissolve into the scene. */
export function drawLine(g, x, y, w) {
  const rule = g.createLinearGradient(x, y, x + w, y);
  rule.addColorStop(0, rgba(GOLD, 0));
  rule.addColorStop(.24, rgba(GOLD, .57));
  rule.addColorStop(1, rgba(GOLD, 0));
  g.fillStyle = rule;
  g.fillRect(x, y, w, 1);
  gleam(g, x + w * .16, y, 4);
}
