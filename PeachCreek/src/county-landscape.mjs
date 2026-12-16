// Hand-painted ground cover uses small reusable stamps. Only the current season
// is kept. A site's coordinates, not the simulation RNG, determine its scenery.
import { PLOTS_PER_DISTRICT, seeded } from './sim/world.mjs';

const TAU = Math.PI * 2;
const foliage = [
  [['#344f43', '#527953', '#7e9f56', '#b5c871'], ['#234945', '#316356', '#548770', '#8aaa7a'], ['#9e5351', '#df7e7a', '#f8b2a3', '#fff0d3']],
  [['#214843', '#33705a', '#598f5d', '#a3bc69'], ['#1d4241', '#285849', '#437763', '#87a978'], ['#5b6432', '#87a146', '#b7bf5d', '#ffe29e']],
  [['#755635', '#aa7238', '#dd9738', '#f7cf70'], ['#334d43', '#4f6d49', '#909957', '#c5b96e'], ['#893e32', '#c85635', '#e68949', '#ffd384']],
  [['#395353', '#68827a', '#b4c7bb', '#faf9e8'], ['#2e4843', '#56746f', '#a0b4b1', '#eef4ed'], ['#745555', '#bb7870', '#e0c5b5', '#fffaf5']]
];
const meadow = [
  ['#a5b862', '#d6d38d', '#bfc877', '#89ad69'],
  ['#8eac58', '#bfc77f', '#abc474', '#6da06a'],
  ['#cca758', '#edd28d', '#d6994b', '#a9a459'],
  ['#bbcbc0', '#f4f5e9', '#d7e2de', '#a0b6b1']
];
const stamps = new Map();
let current;
function stamp(season, key, w, h, paint) {
  if (current !== season) {
    stamps.clear();
    current = season;
  }
  if (stamps.has(key)) return stamps.get(key);
  const canvas = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(w, h)
    : Object.assign(document.createElement('canvas'), { width: w, height: h });
  // Each brush is a small source read by many drawImage calls. Keep it in
  // a software surface so drawing its individual leaf marks never stalls
  // the composited map on a separate GPU transfer per brush.
  paint(canvas.getContext('2d', { willReadFrequently: true }));
  stamps.set(key, canvas);
  return canvas;
}
function dab(g, x, y, w, h, color, rotation = 0) {
  g.beginPath();
  g.ellipse(x, y, w, h, rotation, 0, TAU);
  g.fillStyle = color;
  g.fill();
}
function line(g, color, width, x, y, ...points) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.beginPath();
  g.moveTo(x, y);
  for (let k = 0; k < points.length; k += 2) g.lineTo(points[k], points[k + 1]);
  g.stroke();
}
function wash(g, x, y, w, h, color) {
  g.save();
  g.translate(x, y);
  g.scale(w, h);
  const pigment = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  pigment.addColorStop(0, color);
  pigment.addColorStop(1, color.slice(0, 7) + '00');
  g.fillStyle = pigment;
  g.fillRect(-1, -1, 2, 2);
  g.restore();
}

// Low, uneven belts of scrub tie the freestanding trees to the village paths.
// Render each arrangement once, then vary its width and height to fit the verge.
export function hedgerow(g, x, y, w, h, season) {
  const variant = Math.floor(Math.abs(x + y)) % 3;
  const tile = stamp(season, 'verge' + variant, 242, 62, ctx => {
    const rand = seeded(1937 + variant * 599);
    const leaves = foliage[season][0];
    const grass = meadow[season];
    wash(ctx, 121, 34, 119, 26, grass[0] + 'bb');
    for (let i = 0; i < 18; i++) {
      const xx = 28 + rand() * 185, yy = 32 + (rand() - .5) * 23;
      wash(ctx, xx, yy + 3, 33, 13, grass[3] + 'd9');
      if (i % 4 === 0) rock(ctx, xx, yy, .6 + rand() * .5, season === 3);
      for (let j = 0; j < 23; j++) {
        const dx = (rand() - .5) * 33, dy = rand() * 9;
        dab(ctx, xx + dx, yy + dy, 2.1 + rand() * 6, 2 + rand() * 3, leaves[j % 4] + 'a8', rand());
        if (j % 4 === 0) dab(ctx, xx + dx, yy + dy - 1, 1.7, 1.4, j % 3 ? '#fff1af' : '#ffc4ac');
      }
    }
  });
  g.drawImage(tile, x, y, w, h);
}

export function foothills(g, season) {
  const rand = seeded(4021);
  const cover = (x, y, w, h) => {
    const rows = Math.ceil(w / 151);
    for (let i = 0; i < rows; i++) {
      const cx = x + w * (i + .4) / rows, cy = y + rand() * h;
      hedgerow(g, cx - 113, cy - 36, 224, 70, season);
      for (let j = 0; j < 7; j++) {
        const size = 14 + rand() * (j === 1 ? 30 : 16);
        groveTree(g, cx - 65 + rand() * 130, cy + j * 8 - 45, size, season, rand() < .31);
      }
      rock(g, cx - 24, cy + 12, 1 + rand() * 1.5, season === 3);
    }
  };
  cover(77, 240, 543, 48);
  cover(2341, 244, 559, 43);
  cover(762, 219, 591, 16);
  cover(1639, 212, 576, 21);
  cover(56, 1279, 567, 97);
  cover(44, 1467, 619, 53);
  cover(2306, 1294, 575, 83);
  cover(2307, 1439, 590, 60);
  cover(1296, 1288, 133, 100);
  cover(1546, 1321, 155, 113);
}

export function roadsideLantern(g, x, y) {
  dab(g, x + 1, y, 8, 2.3, '#63513672');
  line(g, '#60351d', 2.7, x, y, x, y - 30, x + 10, y - 30);
  line(g, '#d9ab76', 1.1, x - 1, y - 2, x - 1, y - 31);
  line(g, '#905d38', 1.4, x + 7, y - 29, x + 7, y - 10);
  dab(g, x + 7, y - 21, 4.5, 6.1, '#a52f1e');
  dab(g, x + 6, y - 21, 2.5, 5, '#f27034');
  line(g, '#d28f32', 1.4, x + 4, y - 27, x + 10, y - 27);
}

// The trunk forks in front of the rear canopy. Loose dabs in the foreground
// break the outline, with a strip of pale blossom on sun-facing branches.
function crown(g, season, kind, variant) {
  const rand = seeded(811 + variant * 293 + kind * 12);
  const colors = foliage[season][kind];
  const lean = (variant - 1) * 9;
  const tall = variant === 2 && kind !== 2;
  const branch = (x, y, width, toX, toY) => {
    const midX = (x + toX) / 2 + (rand() - .5) * 13, midY = (y + toY) / 2;
    line(g, '#493f30', width, x, y, midX, midY, toX, toY);
    line(g, '#bd9864', width * .33, x - 1, y - 3, midX - 1, midY, toX, toY);
  };
  const spray = (cx, cy, r, light) => {
    const height = tall ? 1.23 : .74;
    for (let k = 0; k < 54; k++) {
      const a = rand() * TAU, d = r * Math.sqrt(rand());
      const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * height;
      const value = Math.floor((cy - y) / r * 1.65 + rand() * 2 + light);
      const size = r * (.37 - k * .005);
      dab(g, x, y, size * 1.3, size, colors[Math.max(0, Math.min(value, 3))] + (k < 18 ? 'a8' : 'e3'), rand() * 3);
    }
    for (let k = 0; k < 13; k++) {
      const x = cx + r * (rand() - .68) * 1.8, y = cy + r * (rand() - .8) * height;
      dab(g, x, y, 1 + rand() * 2, .8 + rand(), colors[3] + 'cd', -rand());
    }
  };
  wash(g, 68, 97, 51, 11, '#263e2fb5');
  g.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const x = 55 + lean + (i - 1.5) * (tall ? 10 : 17);
    spray(x, 42 + rand() * 14, 16, 0);
  }
  branch(58, 95, 6.5, 54 + lean * .5, 61);
  for (let i = 0; i < 7; i++) {
    const dx = (i - 3) * (tall ? 6 : 11);
    const x = 53 + dx + lean, y = 26 + Math.abs(dx) * .53 + rand() * 18;
    branch(56 + lean * .4, 66 + rand() * 14, 3.6 - Math.abs(dx) * .045, x, y);
    branch(x - dx * .38, y + 15, 1.1, x + 9 - rand() * 18, y - 6);
  }
  for (let i = 0; i < 9; i++) {
    const dx = (i - 4) * (tall ? 5 : 8.6);
    const y = 22 + Math.abs(dx) * .77 + rand() * 17;
    spray(54 + dx + lean, y, 9 + rand() * 9, 1.2 - dx * .016);
  }
  for (let i = 0; i < 19; i++) {
    const x = 58 + rand() * 37 - 18;
    dab(g, x, 94 + rand() * 5, 2.3, 1.6, i % 3 ? colors[2] : colors[3], rand());
  }
}

export function groveTree(g, x, y, r, season, bloom = false) {
  const variant = Math.abs(Math.round(x + y * 2)) % 3;
  const kind = bloom ? 2 : Math.abs(Math.floor(x / 13)) % 2;
  const art = stamp(season, 'tree' + kind + variant, 120, 112, (ctx) => crown(ctx, season, kind, variant));
  g.drawImage(art, x - r * 1.34, y - r * 1.36, r * 2.83, r * 2.64);
}

function rock(g, x, y, size, snow = false) {
  g.save();
  g.translate(x, y);
  g.scale(size, size);
  dab(g, 0, 1, 13, 4, '#30433e58');
  g.lineJoin = 'round';
  for (const [dx, dy, r] of [[0, 0, 1], [8, 2, .54], [-7, 2, .39]]) {
    g.save();
    g.translate(dx, dy);
    g.scale(r, r);
    g.beginPath();
    g.moveTo(-9, 0);
    for (const point of [[-6, -9], [-1, -12], [5, -11], [8, -4], [7, 0], [0, 1]]) g.lineTo(...point);
    g.closePath();
    g.fillStyle = '#778678';
    g.fill();
    line(g, '#445d56', 2.3, 4, -9, 2, -5, 4, -1, 7, -2);
    line(g, snow ? '#f6f5eb' : '#bdc2a3', 3, -7, -4, -5, -9, -1, -11, 4, -10);
    line(g, '#aeb39a', .9, -4, -4, -2, -8, 2, -8);
    g.restore();
  }
  g.restore();
}

// One common meadow and the footpaths span several sites. The domestic
// vignettes above it have no roofs, rank plaques or other building markers.
export function villageGround(g, ward, season, kind) {
  const style = kind === 'market' ? 1 : kind === 'farm' ? 0 : 2;
  const layer = stamp(season, 'common' + style, 474, 240, ctx => {
    const rand = seeded(17632 + style * 173);
    const grass = meadow[season];
    const warm = season === 3 ? '#e5ece3' : '#f5d697';
    wash(ctx, 247, 116, 302, 166, (style === 1 ? warm : grass[0]) + 'd4');
    for (let i = 0; i < 44; i++) {
      const x = 46 + rand() * 382, y = 12 + rand() * 215;
      wash(ctx, x, y, 52 + rand() * 77, 18 + rand() * 45, (i % 4 ? grass[i % 4] : warm) + 'ae');
    }
    for (let i = 0; i < 640; i++) {
      const x = 12 + rand() * 447, y = 14 + rand() * 214;
      dab(ctx, x, y, .6 + rand() * 2.9, .4 + rand() * .6, i % 3 ? '#fff3ca92' : '#60804454', -.24);
      if (i % 13 === 1) line(ctx, '#516b3675', .88, x - 2, y - 3, x, y, x + 1, y - 4);
    }
    const path = (x, y, x1, y1, x2, y2, x3, y3, spread) => {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(x1, y1, x2, y2, x3, y3);
      for (const [w, fill] of [[spread + 4, '#81663c36'], [spread, warm + 'eb'], [spread * .6, '#fff0c557']]) {
        ctx.lineWidth = w;
        ctx.strokeStyle = fill;
        ctx.stroke();
      }
    };
    path(0, 72, 158, 127, 238, 14, 474, 105, 10);
    path(0, 175, 234, 106, 317, 223, 474, 146, 9);
    path(130 + 79 * style, 0, 82, 98, 214, 94, 328, 240, 6.5);
    for (let i = 0; i < 31; i++) {
      const x = 27 + rand() * 428;
      const y = 42 + rand() * 165;
      dab(ctx, x, y, 3 + rand() * 4, 1.7, '#735c3f4b');
      dab(ctx, x - 1, y - 1.6, 3.7, 1.65, '#f0dbac');
    }
    ctx.globalCompositeOperation = 'destination-in';
    for (const [x, y] of [[474, 0], [0, 240]]) {
      const edge = ctx.createLinearGradient(0, 0, x, y);
      edge.addColorStop(0, '#ffffff00');
      edge.addColorStop(.09, '#ffffff');
      edge.addColorStop(.91, '#ffffff');
      edge.addColorStop(1, '#ffffff00');
      ctx.fillStyle = edge;
      ctx.fillRect(0, 0, 474, 240);
    }
  });
  g.drawImage(layer, ward.x, ward.y + 37, ward.w, ward.h - 37);
}

function fence(g, x, y, span) {
  const end = x + span;
  line(g, '#55381d86', 3, x, y, end + 2, y + 3);
  line(g, '#73452a', 2.4, x, y - 6, end, y - 4);
  line(g, '#dcad71', .95, x, y - 7, end, y - 5);
  for (let dx = 1; dx < span; dx += 7) {
    const px = x + dx, foot = y + dx * 2 / span;
    line(g, '#784b2f', 2.5, px, foot, px + .9, foot - 11);
    line(g, '#e8b873', 1, px - .6, foot, px, foot - 11);
  }
}

function flowers(g, season, rand, x, y, w) {
  wash(g, x, y + 2, w + 5, 11, '#576e439e');
  const leaves = foliage[season][0];
  for (let i = 0; i < 24; i++) {
    const px = x + (rand() - .5) * w * 1.8;
    const py = y + rand() * 8 - 4;
    dab(g, px, py, 3.3, 2.1, leaves[i % 4] + 'e5', rand() * 2);
    if (i % 3) {
      const bud = ['#ed8780', '#fffaca', '#f6c45a', '#fbecdf'][i % 4];
      line(g, leaves[0], .8, px, py, px + .6, py - 4.5);
      dab(g, px + .6, py - 4.3, 2.2, 1.9, season === 3 ? '#fffdf1' : bud);
      dab(g, px, py - 5.3, 1.05, .86, '#fff5d1');
    }
  }
}

function kitchenGarden(g, season, rand) {
  for (let row = 0; row < 3; row++) {
    const x = 40 - row * 3, y = 46 + row * 9;
    line(g, '#7e6742', 9.8, x, y + 1, x + 42, y + 1);
    line(g, season === 3 ? '#d7ddcc' : '#bc8a52', 8.1, x, y, x + 42, y);
    for (let j = 0; j < 5; j++) {
      const px = x + 1 + j * 9 + rand() * 2, py = y - 2 + rand() * 2;
      dab(g, px, py + 2, 4.7, 2.3, '#42552a');
      dab(g, px - 1.5, py - 1, 3, 4, '#649248', -.73);
      dab(g, px + 1.5, py - 1.3, 2.8, 4.2, '#94b555', .6);
      dab(g, px - .4, py - 2.5, 2, 3, season === 3 ? '#e5edda' : '#d2df83');
      if (row === 2 && j % 2) dab(g, px + 1, py, 2.2, 2.3, '#e89029');
    }
  }
}

function clothesline(g) {
  for (const x of [25, 85]) {
    line(g, '#6a4c3387', 3.5, x, 66, x + 16, 66);
    line(g, '#734025', 2.6, x, 66, x + 1, 33);
    line(g, '#ddb070', 1, x - .7, 65, x, 33);
  }
  line(g, '#74512e', 1.2, 25, 35, 56, 38, 85, 35);
  for (const [x, y, w, h, color] of [[32, 36, 12, 18, '#bb5443'], [48, 37, 16, 14, '#fff4ce'], [66, 36, 12, 20, '#427774']]) {
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + w, y);
    g.quadraticCurveTo(x + w, y + 11, x + w - 3, y + h);
    g.lineTo(x - 4, y + h + 1);
    g.closePath();
    g.fillStyle = color;
    g.fill();
    g.strokeStyle = '#76553495';
    g.lineWidth = .8;
    g.stroke();
    line(g, '#fff2bca8', 1.2, x + 3, y + 2, x, y + h - 2);
    line(g, '#f7d48b', 1, x - 2, y + h - 2, x + w - 3, y + h - 3);
  }
}

function bird(g, x, y, size, duck, reverse) {
  g.save();
  g.translate(x, y);
  g.scale(reverse ? -size : size, size);
  dab(g, 1, 1, 8, 2.6, '#60452664');
  if (!duck) {
    line(g, '#c78225', 1.3, -2, -3, -2, 0, 0, 0);
    dab(g, -5, -6, 4, 2.2, '#355543', .67);
  }
  g.strokeStyle = '#a27145';
  dab(g, 0, -4, 6.5, 4.3, '#fff6d4', -.16);
  g.stroke();
  dab(g, -.5, -3.8, 4.3, 2.65, duck ? '#e7d3a4' : '#c6784c', -.15);
  dab(g, 4, -8, 2.9, 3.6, duck ? '#316454' : '#fdf1cf');
  dab(g, 7.2, -7.8, 2.4, .97, '#d98c33');
  dab(g, 5, -8.7, .79, .79, '#382720');
  if (!duck) dab(g, 3, -11.3, 2.4, 1.4, '#c3402b');
  g.restore();
}

function harvest(g, x, y, rad, color) {
  dab(g, x + 2, y + 1, rad + 2, rad * .48, '#704d3279');
  dab(g, x, y - 4, rad, rad * .65, '#81502b');
  dab(g, x, y - 5.6, rad - 1, rad * .58, '#d09e58');
  dab(g, x, y - 7.8, rad - 1, rad * .38, '#875c39');
  for (let k = 0; k < 5; k++) {
    const xx = x + (k % 3 - 1) * rad * .55, yy = y - 8 - (k < 3 ? 0 : 3.5);
    dab(g, xx, yy, rad * .34, rad * .3, color);
    dab(g, xx - 1, yy - 1, .95, .75, '#ffeeb5');
  }
}

function teaTable(g) {
  dab(g, 57, 62, 19, 5, '#58463169');
  for (const x of [44, 68]) line(g, '#673f25', 3.4, x, 52, x, 62);
  line(g, '#7d452b', 6, 40, 53, 72, 53);
  line(g, '#dfad73', 4.6, 42, 50, 73, 50);
  for (const x of [47, 66]) {
    dab(g, x, 48, 3.4, 2.7, '#fff4d1');
    dab(g, x, 46.5, 2.7, 1.2, '#75461e');
  }
  dab(g, 56, 45, 5.4, 4.9, '#44645d');
  dab(g, 57, 41, 2.9, 1.9, '#78988a');
  line(g, '#496b58', 2, 53, 45, 49, 42);
  for (const x of [32, 74]) {
    line(g, '#694727', 3, x, 70, x, 64, x + 11, 64, x + 11, 70);
    line(g, '#b77e43', 3.5, x - 2, 63, x + 12, 63);
  }
}

function yard(g, season, motif) {
  const rand = seeded(7501 + motif * 331);
  const tree = (x, y, size, bloom = false) => groveTree(g, x, y, size, season, bloom);
  const clump = (x, y, w) => flowers(g, season, rand, x, y, w);
  g.lineJoin = g.lineCap = 'round';
  const grass = meadow[season];
  wash(g, 61, 57, 60, 43, grass[motif % 4] + 'd7');
  wash(g, 46, 60, 44, 23, season === 3 ? '#f6fbf9eb' : '#f9de9bd7');
  switch (motif) {
    case 0:
      tree(86, 38, 24, true);
      clump(91, 66, 18);
      tree(22, 60, 12);
      break;
    case 1:
      tree(29, 38, 22);
      clothesline(g);
      harvest(g, 85, 70, 8, '#fff4cd');
      clump(31, 74, 18);
      break;
    case 2:
      fence(g, 27, 40, 57);
      kitchenGarden(g, season, rand);
      clump(92, 68, 13);
      break;
    case 3:
      tree(79, 44, 29);
      tree(100, 50, 15, true);
      teaTable(g);
      clump(24, 67, 14);
      break;
    case 4:
      tree(21, 30, 17, true);
      fence(g, 11, 54, 32);
      bird(g, 51, 57, 1.17, false, false);
      bird(g, 84, 65, 1.02, false, true);
      bird(g, 68, 72, .76, false, false);
      clump(98, 45, 13);
      break;
    case 5:
      tree(86, 43, 18);
      tree(49, 42, 28, true);
      fence(g, 20, 65, 40);
      clump(60, 67, 22);
      clump(89, 74, 19);
      break;
    case 6:
      tree(28, 37, 21);
      rock(g, 36, 61, 1.39, season === 3);
      harvest(g, 62, 68, 10, '#de9038');
      harvest(g, 79, 63, 9, '#e86041');
      break;
    case 7:
      clump(25, 61, 15);
      clump(57, 52, 23);
      clump(73, 67, 13);
      break;
    case 8:
      tree(43, 36, 24, true);
      tree(77, 37, 18);
      rock(g, 71, 56, 1.04, season === 3);
      clump(33, 61, 18);
      break;
    case 9:
      pond(g, 64, 58, 35, 18, season, rand);
      if (season !== 3) {
        bird(g, 58, 55, 1.06, true, false);
        bird(g, 81, 61, .88, true, true);
      }
      tree(27, 41, 19);
      clump(93, 74, 15);
      break;
    case 10:
      tree(70, 35, 22);
      tree(44, 28, 15);
      tree(93, 46, 17, true);
      clump(57, 63, 29);
      break;
    case 11:
      tree(35, 47, 23, true);
      rock(g, 41, 73, .92, season === 3);
      clump(79, 62, 16);
      break;
  }
}

// Group small scenes by lane, leaving quiet stretches between clusters.
const lanes = [
  [8, 0, 1, 5, 4, 7, 10, 2, 11, 3, 6, 9],
  [6, 5, 0, 3, 10, 7, 4, 8, 1, 11, 3, 6],
  [5, 2, 6, 4, 9, 8, 11, 1, 4, 2, 7, 10]
];

export function restingPlot(g, r, season, index, quay, guide) {
  const row = Math.floor(index / PLOTS_PER_DISTRICT);
  const motif = guide ? 0 : quay ? (index % 2 ? 11 : 4) : lanes[row % lanes.length][index % PLOTS_PER_DISTRICT];
  const art = stamp(season, 'yard' + motif, 124, 102, ctx => yard(ctx, season, motif));
  const rand = seeded(7121 + index * 3559);
  const dx = guide ? 0 : Math.round(rand() * 16) - 8;
  const dy = guide ? 0 : Math.round(rand() * 20) - 10;
  if (quay) wash(g, r.x + 50, r.y + 20, 65, 36, '#58bbaabf');
  g.save();
  g.translate(r.x + 51 + dx, r.y + 36 + dy);
  if (!guide && rand() < .5) g.scale(-1, 1);
  g.drawImage(art, -62, -51);
  g.restore();
}

export function plotMarker(g, r, guide) {
  g.save();
  g.translate(r.x + 51, r.y + 36);
  const radius = guide ? 16 : 13.5;
  dab(g, 0, 2, radius + 1, radius + 1, '#7046296e');
  dab(g, 0, 0, radius, radius, '#fff2bc');
  dab(g, 0, 0, radius - 2.2, radius - 2.2, '#305b4c');
  g.lineCap = 'round';
  line(g, '#fff2bd', 3.4, -6, 0, 6, 0);
  line(g, '#fff2bd', 3.4, 0, -6, 0, 6);
  g.restore();
}

function paddock(g, season, kind, variant) {
  const rand = seeded(71 + variant * 331);
  const colors = meadow[season];
  const paved = kind === 'market', quay = kind === 'quay';
  const shape = [[5, 12], [10, 7], [91, 6], [98, 10], [96, 61], [89, 66], [6, 65], [3, 60]];
  g.beginPath();
  for (const [x, y] of shape) g.lineTo(x + rand() * 2, y + rand() * 2);
  g.closePath();
  const turf = g.createLinearGradient(0, 6, 12, 67);
  turf.addColorStop(0, quay ? '#77b7b0' : paved ? '#d6b680' : colors[variant % 3]);
  turf.addColorStop(1, quay ? '#b6d7c6' : paved ? '#eddaaa' : colors[1]);
  g.strokeStyle = '#82764b88';
  g.lineWidth = 3.5;
  g.stroke();
  g.fillStyle = turf;
  g.fill();
  g.lineWidth = 1.35;
  g.strokeStyle = '#fff0c8c7';
  g.stroke();
  g.save();
  g.clip();
  for (let k = 0; k < 22; k++) {
    const fill = k % 3 === 0 ? '#f2e5b840' : paved ? '#94744926' : colors[3] + '47';
    wash(g, rand() * 105, rand() * 71, 11 + rand() * 29, 5 + rand() * 14, fill);
  }
  for (let i = 0; i < 64; i++) {
    const px = rand() * 100, py = 5 + rand() * 65;
    dab(g, px, py, .7 + rand() * 1.5, .55, i % 2 ? '#fff3c999' : '#805a352e');
    if (paved || quay) {
      if (i % 4 === 0) line(g, '#96755650', .8, px, py, px + 8, py, px + 10, py - 3);
    } else if (i % 5 === 0) line(g, '#58864593', 1.1, px - 3, py - 3, px, py, px + 2, py - 4);
  }
  g.restore();
  const edge = variant % 2 ? 68 : 9;
  const base = variant < 2 ? 11 : 66;
  line(g, '#6c502f', 2, edge, base - 2, edge + 22, base - 1);
  for (let k = 0; k < 4; k++) {
    const px = edge + 7 * k;
    line(g, '#866543', 2.4, px, base + 1, px + 1, base - 7);
    line(g, '#f6de96', .85, px - 1, base, px, base - 7);
  }
  if (variant === 1 || variant === 3) rock(g, 12, 57, .64, season === 3);
  const cornerX = variant % 2 ? 92 : 13, cornerY = variant < 2 ? 59 : 14;
  for (let k = 0; k < 34; k++) {
    const x = cornerX + rand() * 24 - 12, y = cornerY + rand() * 13 - 6;
    dab(g, x, y, 3.2, 2.2, foliage[season][0][k % 3] + 'bc', rand());
    if (k % 4 === 0) dab(g, x - 1, y - 1, 1.6, 1.3, k % 8 ? '#fff1be' : '#f7af86');
  }
}

export function clearPlot(g, r, season, kind, index) {
  const variant = (index * 7 + Math.floor(index / 4) * 3) % 5;
  const art = stamp(season, kind + variant, 102, 73, ctx => paddock(ctx, season, kind, variant));
  g.drawImage(art, r.x, r.y, r.w, r.h);
  if (index % 3 === 1) {
    const dx = index % 2 ? 91 : 10;
    groveTree(g, r.x + dx, r.y + 12, 11 + index % 5, season, index % 4 !== 0);
  }
}

function pond(g, x, y, w, h, season, rand) {
  g.save();
  g.translate(x, y);
  const water = g.createLinearGradient(0, -h, 0, h);
  water.addColorStop(0, season === 3 ? '#92acb4' : '#4f8981');
  water.addColorStop(.58, season === 3 ? '#bdced2' : '#8dbfb1');
  water.addColorStop(1, season === 3 ? '#e1eeeb' : '#adbda1');
  g.beginPath();
  for (let i = 0; i < 66; i++) {
    const t = TAU * i / 66;
    const radius = .95 + Math.sin(t * 3) * .1 + Math.cos(t * 6) * .09 + rand() * .08;
    g.lineTo(Math.cos(t) * w * radius, Math.sin(t) * h * radius);
  }
  g.closePath();
  g.lineJoin = 'round';
  for (const [width, color] of [[12, '#587f4a62'], [7, '#e7d09b'], [2, '#59714f']]) {
    g.lineWidth = width;
    g.strokeStyle = color;
    g.stroke();
  }
  g.fillStyle = water;
  g.fill();
  g.save();
  g.clip();
  for (let i = 0; i < 55; i++) {
    const px = rand() * 2 * w - w, py = rand() * 2 * h - h;
    dab(g, px, py, 4 + rand() * 16, .76, i % 3 ? '#fff5e177' : '#285a4b54', -.04);
  }
  for (let i = 0; i < 17 && season !== 3; i++) {
    const dx = Math.sqrt(rand()) * w * .74, dy = Math.cos(dx / w) * h * .36;
    dab(g, dx, dy + i % 5 * 3, 4 + rand() * 4, 2.4, i % 2 ? '#416f52cf' : '#8ba656e3', rand() * .36);
    if (i % 4 === 0) dab(g, dx, dy + i % 5 * 3 - 3, 2.3, 2.8, '#ffd5b4');
  }
  g.restore();
  for (let i = 0; i < 8; i++) {
    const a = i * .39 - .5;
    const px = -Math.cos(a) * w, py = -Math.sin(a) * h;
    if (i % 2 === 0) rock(g, px, py, .67 + rand() * .86, season === 3);
    for (let j = 0; j < 7; j++) {
      const p = px + rand() * 23 - 9;
      line(g, '#506f3eab', 1.4, p, py + 4, p - 3 + rand() * 8, py - rand() * 16);
    }
  }
  g.restore();
}

function terraces(g, season, rand) {
  const shades = meadow[season];
  for (let i = 0; i < 7; i++) {
    const x = 119 + rand() * 22, y = 49 + 19 * i;
    g.beginPath();
    g.moveTo(x, y);
    g.bezierCurveTo(196, y - 28, 246, y + 8, 334 - i * 12, y - 5);
    g.lineTo(307 - i * 12, y + 23);
    g.bezierCurveTo(248, y + 35, 176, y - 6, x - 35, y + 30);
    g.closePath();
    g.lineJoin = 'round';
    g.strokeStyle = '#846c43aa';
    g.lineWidth = 4;
    g.stroke();
    g.strokeStyle = '#f3dfa9';
    g.lineWidth = 2.5;
    g.stroke();
    g.fillStyle = shades[i % 3];
    g.fill();
    for (let j = 0; j < 16; j++) {
      const px = x + rand() * (165 - i * 13);
      const py = y + 1 + rand() * 8;
      dab(g, px, py, 2 + rand() * 7, .87, i % 3 ? '#fff2b987' : '#446d356a');
      if (j % 2 === 0) line(g, '#4d653768', 1.4, px, py, px - 2, py - 4);
    }
    for (let j = 0; j < 4; j++) {
      const dx = 20 + j * 29;
      line(g, '#f8e8b380', 1.2, x + dx, y + 4, x + dx + 15, y + 6);
    }
  }
}

function wildWard(g, season, variant) {
  const rand = seeded(2422 + variant * 287);
  const shades = meadow[season];
  const lake = variant % 2 === 0;
  g.save();
  const border = g.createLinearGradient(0, 0, 0, 239);
  border.addColorStop(0, '#ffffff00');
  border.addColorStop(.12, '#fff');
  border.addColorStop(.88, '#fff');
  border.addColorStop(1, '#ffffff00');
  wash(g, 245, 118, 315, 189, shades[0] + 'cd');
  for (let i = 0; i < 31; i++) {
    wash(g, 12 + rand() * 440, 30 + rand() * 170, 44 + rand() * 93, 17 + rand() * 42, shades[i % 4] + 'b8');
  }
  g.globalCompositeOperation = 'destination-in';
  g.fillStyle = border;
  g.fillRect(0, 0, 474, 239);
  g.restore();
  for (let i = 0; i < 420; i++) {
    const x = 19 + rand() * 430, y = 29 + rand() * 185;
    dab(g, x, y, 2 + rand() * 5, .7 + rand(), i % 2 ? '#5e814446' : '#fff2b887', -.2);
  }
  g.beginPath();
  g.moveTo(1, 105 + rand() * 44);
  g.bezierCurveTo(81, 61, 79, 237, 202, 201);
  g.bezierCurveTo(331, 167, 308, 45, 477, 92 + rand() * 97);
  for (const [width, color] of [[13, '#9572425c'], [10, '#ecd5a2'], [5, '#f9e2b2']]) {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.stroke();
  }
  for (let i = 0; i < 20; i++) {
    const x = 21 + rand() * 431, y = 35 + rand() * 154;
    if (x > 62 && x < 346 && y > 19) continue;
    if (i % 4 === 0) rock(g, x - 11, y + 9, rand() + .77, season === 3);
    groveTree(g, x, y, 14 + rand() * 19, season, i % 3 === 0);
  }
  if (lake) {
    const cx = variant === 2 ? 243 : 169;
    pond(g, cx, 116, 94 + rand() * 34, 46 + rand() * 13, season, rand);
    // Stepping stones join the shore to a small planted islet.
    for (let i = 0; i < 7; i++) {
      const px = cx + 3 * i + Math.sin(i * .59) * 13, py = 103 + i * 11;
      dab(g, px + 1, py + 2, 7.2, 3.9, '#456d68');
      dab(g, px, py, 7, 3, '#ccc7a9');
    }
    dab(g, cx, 96, 22, 8, '#84865a');
    rock(g, cx + 5, 92, 1.3, season === 3);
    groveTree(g, cx - 7, 82, 19, season, true);
  } else {
    g.save();
    if (variant === 3) {
      g.translate(438, 11);
      g.scale(-.9, .87);
    }
    terraces(g, season, rand);
    g.restore();
  }
  const clusters = [[47, 117], [118, 51], [340, 46], [415, 157], [345, 186], [122, 172]];
  for (const [x, y] of clusters) {
    const cx = x + rand() * 48 - 24;
    wash(g, cx, y + 8, 60, 24, '#4773487a');
    for (let j = 0; j < 5; j++) {
      const px = Math.max(22, Math.min(449, cx - 41 + rand() * 82)), py = y + j * 7 - 19;
      const r = 10 + rand() * (j === 1 ? 27 : 17);
      if (j === 0) rock(g, px, py + 8, 1 + rand(), season === 3);
      groveTree(g, px, py, r, season, rand() < .34);
    }
  }
}

// A ward opens as a unit. Its wild landscape disappears in one pass, without
// leaving decorations on the individual building sites or the blue quay row.
export function wilderness(g, ward, season, index, accessible, riverfront) {
  const variant = [0, 1, 3, 1, 2, 3, 0, 3, 0, 1, 3, 2][index] ?? 0;
  const art = stamp(season, 'dale' + variant, 474, 239, ctx => wildWard(ctx, season, variant));
  const y = ward.y + (riverfront ? 111 : 34), h = ward.y + ward.h - y;
  g.drawImage(art, ward.x, y, ward.w, h);
  if (accessible) {
    g.save();
    g.setLineDash([13, 5]);
    g.beginPath();
    g.roundRect(ward.x + 6, ward.y + 35, ward.w - 13, ward.h - 38, 17);
    g.strokeStyle = '#7954249c';
    g.lineWidth = 2.4;
    g.stroke();
    g.restore();
  }
}

// Roads are worn through the turf, with lighter banks, occasional flagstones
// and a sparse pebble texture. The center line follows the residents' routes.
export function paving(g, points, width) {
  const rand = seeded(9031 + Math.round(points[0][0] + points[0][1]));
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i - 1], [xx, yy] = points[i];
    const length = Math.hypot(xx - x, yy - y);
    g.save();
    g.translate(x, y);
    g.rotate(Math.atan2(yy - y, xx - x));
    for (let k = 4; k < length - 9; k += 9 + rand() * 15) {
      const dy = width * (rand() - .5) * .94;
      if (k > 21 && k < length - 22 && width >= 19) {
        line(g, '#7b653b42', .92, k - 1, -width * .46, k + 1, width * .43);
        line(g, '#fff0cd9e', .94, k, -width * .45, k + 2, width * .44);
      }
      dab(g, k + 6, dy, 1.6 + rand() * 2.5, .93, '#8e643833');
      dab(g, k, Math.sign(dy) * (width / 2 + 1), 2 + rand() * 7, 1.4, '#6e824432');
    }
    g.restore();
  }
}

export function pleasureBoat(g, x, y, size, east, sail) {
  g.save();
  g.translate(x, y);
  g.scale(east ? size : -size, size);
  wash(g, 0, 5, 49, 7, '#1c453ad8');
  for (let i = 0; i < 5; i++) {
    const xx = Math.sin(i * 8) * 16;
    line(g, i % 2 ? '#f4ffeb98' : '#5f43305e', 1.35, xx - 22, 5 + i * 2, xx + 22, 5 + i * 2);
  }
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(-43, -9);
  g.quadraticCurveTo(-8, -3, 41, -12);
  g.quadraticCurveTo(35, -1, 23, 1);
  g.lineTo(-29, 1);
  g.closePath();
  g.fillStyle = '#634733';
  g.fill();
  line(g, '#d7a86b', 2, -40, -7, -11, -5, 22, -7, 39, -10);
  line(g, '#a26f46', 1.2, -34, -3, -8, -2, 28, -5);
  for (let i = 0; i < 4; i++) {
    const dx = -26 + 6 * i;
    g.beginPath();
    g.moveTo(dx, -7);
    g.bezierCurveTo(dx - 1, -27, dx + 13, -28, dx + 14, -7);
    g.fillStyle = i === 3 ? '#3f4741' : '#bb9359';
    g.fill();
    g.strokeStyle = '#71553b';
    g.lineWidth = 1.25;
    g.stroke();
  }
  if (sail) {
    line(g, '#765135', 2, 10, -6, 8, -57);
    g.beginPath();
    g.moveTo(8, -54);
    g.bezierCurveTo(31, -45, 28, -27, 33, -16);
    g.lineTo(8, -13);
    g.quadraticCurveTo(12, -31, 8, -54);
    const silk = g.createLinearGradient(10, -34, 31, -34);
    silk.addColorStop(0, '#e3bf8c');
    silk.addColorStop(.53, '#fcf2c6');
    silk.addColorStop(1, '#e7c799');
    g.fillStyle = silk;
    g.fill();
    g.lineWidth = .92;
    g.stroke();
    for (const [i, span] of [13, 17, 20, 23, 24].entries()) {
      line(g, '#866540a8', .9, 9, -46 + 8 * i, 8 + span, -46 + i * 7.6);
    }
    line(g, '#be452a', 3.5, 9, -55, 2, -56, -6, -53);
  }
  line(g, '#594733', 1.3, -27, -18, -49, 6);
  dab(g, -32, -12, 3.4, 6.7, '#354f4a', .14);
  dab(g, -31, -19, 2.9, 3.3, '#cb9868');
  dab(g, -31, -21, 5.5, 2.3, '#efd29a', -.1);
  g.restore();
}

export function stoneCrossing(g, x, y, h) {
  g.save();
  g.translate(x, y);
  wash(g, 12, h * .53, 65, h * .89, '#1e463bca');
  const stone = g.createLinearGradient(-31, 0, 31, 0);
  stone.addColorStop(0, '#afa48a');
  stone.addColorStop(.48, '#e7d8b7');
  stone.addColorStop(1, '#c6bb9e');
  g.fillStyle = stone;
  g.fillRect(-32, 0, 64, h);
  for (let i = 0; i < h - 1; i += 9) {
    line(g, '#8d8069bf', 1, -31, i, 31, i);
    line(g, '#f5efd0', 1, -31, i + 1, 31, i + 1);
    const dx = i % 2 ? 12 : -8;
    line(g, '#76604270', 1, dx, i, dx - 1, i + 8);
  }
  for (const sign of [-1, 1]) {
    const cx = 31 * sign;
    line(g, '#706858', 6, cx, 0, cx, h);
    for (let i = 0; i <= 10; i++) {
      const py = i * h / 10, px = cx + sign * Math.sin(i * Math.PI / 10) * 1.7;
      line(g, '#786c54', 6, px, py, px, py - 13);
      line(g, '#ece0bf', 3.9, px - 1, py - 1, px - 1, py - 13);
      dab(g, px, py - 13, 4.2, 3.5, '#80745f');
      dab(g, px - 1, py - 14, 3.6, 3, '#f8e9c8');
      if (i < 10) {
        line(g, '#72684f', 4, px, py - 7, px, py + h / 10 - 7);
        line(g, '#ebdfbd', 2, px, py - 8, px, py + h / 10 - 8);
      }
    }
    for (const py of [4, h - 3]) {
      line(g, '#674634', 3, cx, py, cx, py - 35, cx - 10 * sign, py - 35);
      dab(g, cx - 9 * sign, py - 25, 4.5, 6.6, '#b43220');
      dab(g, cx - 10 * sign, py - 25, 2.4, 5.5, '#ef7840');
      line(g, '#b17e42', 2, cx - 9 * sign, py - 19, cx - 9 * sign, py - 14);
    }
  }
  g.restore();
}
