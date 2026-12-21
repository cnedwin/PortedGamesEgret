// Original HUD ornaments. Paint the static inlays at double density once per game.
// Controls, bars, hotkeys and words remain live native view elements.
import { Bitmap } from '@egret/engine';
import { gearUrl, professionPortrait } from '../rpg-ui.mjs';

const gold = ['#ffeec1', '#e0ae62', '#915832', '#dbb06a', '#704521'];
const jade = ['#346b62', '#1e4846', '#0d282c', '#0e2222'];
const ink = ['#274339', '#192f2d', '#132429', '#0e1b1d'];
const red = ['#be5130', '#8b321f', '#501917', '#341817'];
const tau = Math.PI * 2;

function gradient(g, height, colors) {
  const fill = g.createLinearGradient(0, 0, 0, height);
  colors.forEach((color, i) => fill.addColorStop(i / (colors.length - 1), color));
  return fill;
}

function path(g, d, fill, stroke, weight = 1) {
  const p = typeof d === 'string' ? new Path2D(d) : d;
  if (fill) { g.fillStyle = fill; g.fill(p); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = weight; g.stroke(p); }
}

function disk(g, x, y, r, fill, stroke, weight) {
  const p = new Path2D();
  p.arc(x, y, r, 0, tau);
  path(g, p, fill, stroke, weight);
  return p;
}

function glow(g, x, y, radius, color) {
  const light = g.createRadialGradient(x, y, 0, x, y, radius);
  light.addColorStop(0, color);
  light.addColorStop(1, color.slice(0, 7) + '00');
  disk(g, x, y, radius, light);
}

function facet(w, h, pad, cut) {
  return 'M' + pad + ' ' + (cut + pad) + 'l' + cut + ' -' + cut +
    'h' + (w - 2 * (cut + pad)) + 'l' + cut + ' ' + cut + 'v' + (h - 2 * (cut + pad)) +
    'l-' + cut + ' ' + cut + 'h-' + (w - 2 * (cut + pad)) + 'l-' + cut + ' -' + cut + 'Z';
}

// Mirror the same cast bronze corners and raised square-spiral motif.
function plaque(g, w, h, enamel = ink, ornament = true) {
  const cut = Math.min(9, Math.round(h / 7));
  const rim = gradient(g, h, gold);
  path(g, facet(w, h, 1, cut), '#0f1315', '#180f0b', 1.5);
  path(g, facet(w, h, 2.5, cut - 1), gradient(g, h, enamel), rim, 1.8);
  if (w >= 56) path(g, facet(w, h, 5, cut - 2), null, '#e0bc7455', .8);
  if (!ornament) return;
  for (let i = 0; i < 4; i++) {
    g.save();
    g.translate(i & 1 ? w : 0, i & 2 ? h : 0);
    g.scale(i & 1 ? -.74 : .74, i & 2 ? -.74 : .74);
    path(g, 'M4 24V14L14 4H30L25 8H16L8 16V20Z', rim);
    path(g, 'M6 24L11 19V15L15 11H22V16H18V14', null, '#d3ac66', 1.2);
    path(g, 'M27 7L31 4L35 7L31 10Z', '#f7d894');
    g.restore();
  }
}

function seal(g, portrait, crop) {
  const rim = gradient(g, 96, gold);
  disk(g, 48, 48, 46, '#201712', '#19120d', 2);
  disk(g, 48, 48, 44, gradient(g, 96, jade), rim, 3);
  for (let i = 0; i < 20; i++) {
    g.save();
    g.translate(48, 48);
    g.rotate(i * tau / 20);
    path(g, 'M-5 -41H4V-38H-2V-39', null, '#c6934d', 1.15);
    g.restore();
  }
  const well = disk(g, 48, 48, 36, gradient(g, 96, red), rim, 2);
  if (portrait) {
    g.save();
    g.clip(well);
    glow(g, 63, 37, 46, '#e6a756');
    g.drawImage(portrait, ...crop, 12, 12, 72, 72);
    g.restore();
  }
  for (const y of [7, 89]) {
    g.save();
    g.translate(48, y);
    path(g, 'M-12 0L0 -6L12 0L0 6Z', '#7a3d23', '#ffc477', 1.3);
    path(g, 'M-6 0L0 -4L6 0L0 4Z', '#e6502f');
    path(g, 'M-6 0L0 -4L6 0Z', '#ffb45f');
    g.restore();
  }
}

function compass(g, thumb) {
  const rim = gradient(g, 100, gold);
  if (!thumb) {
    disk(g, 50, 50, 48, '#0e2525ad', rim, 1.4);
    disk(g, 50, 50, 39, null, '#e9be737d', .8);
    disk(g, 50, 50, 28, '#08161644', '#dba55466', .8);
    for (let i = 0; i < 8; i++) {
      g.save();
      g.translate(50, 50);
      g.rotate(i * tau / 8);
      if (i % 2) path(g, 'M-3 -41L0 -44L3 -41L0 -38Z', '#d1ac65');
      else path(g, 'M-8 -33L0 -45L8 -33L0 -37Z', '#ffdd9f', '#a27543');
      g.restore();
    }
  } else {
    disk(g, 50, 50, 47, '#192b2c', rim, 5);
    disk(g, 50, 50, 39, gradient(g, 100, ['#bbefce', '#359987', '#22514b', '#123339']), rim, 2);
    path(g, 'M50 20L59 41L80 50L59 59L50 80L41 59L20 50L41 41Z', '#19524a', rim, 2.7);
    disk(g, 50, 50, 9, rim);
  }
}

function medallion(g, light, attack) {
  const rim = gradient(g, 96, gold);
  const shape = (r, color, edge, thickness) => attack
    ? disk(g, 48, 48, r, color, edge, thickness)
    : path(g, facet(96, 96, 48 - r, 11), color, edge, thickness);
  shape(46, '#1f1412', '#211816', 2);
  shape(44, gradient(g, 96, attack ? red : ink), rim, attack ? 4 : 2.3);
  shape(40, '#121d22', attack ? '#e79348' : '#9d793f', 1.4);
  glow(g, 48, 45, 40, light);
  for (let i = 0; i < 18; i++) {
    g.save();
    g.translate(48, 45);
    g.rotate(i * tau / 18);
    path(g, 'M-4 -4Q-15 -14 0 -36Q-7 -20 4 -4Z', '#ffe6ae1a');
    g.restore();
  }
  if (attack) {
    for (let i = 0; i < 8; i++) {
      g.save();
      g.translate(48, 48);
      g.rotate(i * tau / 8);
      path(g, 'M-10 -42L0 -48L10 -42L0 -37Z', '#c18036', '#ffc977');
      path(g, 'M-5 -42L0 -45L5 -42L0 -39Z', '#c83e1f');
      g.restore();
    }
  } else {
    path(g, 'M75 6H82L90 14V24L86 20V16L80 10H78Z', rim);
    path(g, 'M82 10L86 14L82 18L78 14Z', '#f8db88');
  }
}

function glyph(g, id) {
  const rim = gradient(g, 64, gold);
  const light = '#fff1bb';
  g.lineJoin = 'round';
  g.lineCap = 'round';
  if (id === 'journal') {
    path(g, 'M16 12H51V49H16Z', rim, '#6e3e23', 2);
    for (const x of [10, 48]) {
      g.save();
      g.translate(x, 0);
      path(g, 'M4 6V58', null, '#301b14', 9);
      path(g, 'M4 6V58', null, '#edbf72', 6);
      path(g, 'M4 13V50', null, '#964529', 7);
      path(g, 'M3 15V48', null, '#ee8f58', 2);
      g.restore();
    }
    path(g, 'M23 20V36M30 20V39M37 20V29', null, '#773a1c', 3);
    path(g, 'M35 35H43V43H35Z', '#ae3020');
  } else if (id === 'inventory') {
    path(g, 'M23 20C22 1 42 1 41 20', null, rim, 5);
    path(g, 'M10 19L20 14H44L54 19L58 48L52 55H12L6 48Z', gradient(g, 64, red), rim, 3);
    path(g, 'M10 19L32 36L54 19L50 29L32 42L14 29Z', rim);
    path(g, 'M22 33L32 24L42 33L32 44Z', '#814022', light, 2);
    disk(g, 32, 33, 4, '#73e5c7');
  } else if (id === 'pause') {
    disk(g, 32, 32, 26, '#18534d', rim, 3);
    disk(g, 32, 32, 21, null, '#f9da9277');
    path(g, 'M20 18H29V46H20ZM35 18H44V46H35Z', rim, light);
  } else if (id === 'route') {
    path(g, 'M4 28L58 6L36 60L29 35Z', '#91e8cf', light, 3);
    path(g, 'M29 35L58 6L36 60Z', '#2a9884');
  } else if (id === 'guard') {
    path(g, 'M5 15L32 4L59 15Q56 49 32 60Q8 49 5 15Z', '#173844', rim, 4);
    path(g, 'M12 20L32 11L52 20Q50 40 32 53Q14 40 12 20Z', '#338e94', light, 1.5);
    path(g, 'M32 9L41 31L32 54L23 31Z', rim);
    path(g, 'M32 9L32 54L23 31Z', light);
    path(g, 'M15 26L22 30L19 35ZM49 26L42 30L45 35Z', '#c3fff1');
  } else if (id === 'ranger') {
    for (const n of [-1, 0, 1]) {
      g.save();
      g.translate(32, 32);
      g.rotate(Math.PI / 4 + n * .36);
      g.translate(n * 8, n ? 2 : -5);
      path(g, 'M0 -29L7 -11L2 -14V21L0 27L-2 21V-14L-7 -11Z', light, '#be853f', 1);
      path(g, 'M0 -29V8L2 -14L7 -11Z', '#86fff6');
      g.restore();
    }
  } else if (id === 'ritualist') {
    disk(g, 32, 32, 23, '#283456', rim, 2.4);
    path(g, 'M35 2L13 36L29 34L21 62L53 23L36 25L49 2Z', '#b0fdff', light, 2);
    path(g, 'M35 2L13 36L29 34L21 62L37 29L24 30Z', '#5496f6');
  } else if (id === 'rage') {
    path(g, 'M33 2Q48 14 45 30Q52 24 51 16C69 49 44 60 33 61C9 62 2 37 16 19Q16 30 23 33Q19 21 33 2Z',
      gradient(g, 64, ['#ffe688', '#ff9c31', '#ef371c', '#8d1413']), '#ffbf56', 2);
    path(g, 'M32 20Q40 29 36 42Q46 37 46 33Q51 50 32 59Q16 55 20 38Q25 44 29 44Q25 38 32 20Z', '#ffbb41');
    path(g, 'M33 36Q34 44 39 48Q37 56 32 58Q26 53 26 48Q32 49 33 36Z', light);
  }
}

/** One immutable texture, borrowed by every layout. The browser game owns its lease. */
export async function createHudArt(game) {
  const roles = ['guard', 'ritualist', 'ranger'];
  const items = ['bronze-sword', 'iron-sword', 'ring', 'wind-banner', 'bow', 'potion'];
  const sources = [...roles.map(professionPortrait), gearUrl('willow-staff'), ...items.map(gearUrl)];
  const portraits = await Promise.all(sources.map(async src => {
    const image = new Image();
    image.src = src;
    await image.decode();
    return image;
  }));
  const sheet = document.createElement('canvas');
  const frames = new Map();
  sheet.width = 1280;
  sheet.height = 1088;
  const context = sheet.getContext('2d');
  let x = 2, y = 2, row = 0;
  function frame(name, w, h, paint) {
    if (x + 2 * w + 2 > sheet.width) {
      x = 2;
      y += row + 4;
      row = 0;
    }
    if (y + 2 * h > sheet.height) throw new Error('HUD atlas is too small');
    frames.set(name, { x, y, width: 2 * w, height: 2 * h });
    context.save();
    context.translate(x, y);
    context.scale(2, 2);
    paint(context, w, h);
    context.restore();
    x += w * 2 + 4;
    row = Math.max(row, 2 * h);
  }
  for (const [id, color] of [['plaque', ink], ['jade', jade], ['cinnabar', red]]) {
    frame(id, 296, 70, (g, w, h) => plaque(g, w, h, color));
  }
  frame('strip', 244, 48, (g, w, h) => plaque(g, w, h, ink, false));
  frame('utility', 72, 80, (g, w, h) => plaque(g, w, h, ink, false));
  frame('key', 30, 24, (g, w, h) => plaque(g, w, h, ['#654529', '#291810', '#1a130f'], false));
  frame('caption', 92, 30, (g, w, h) => plaque(g, w, h, ink, false));
  frame('glass', 200, 20, (g, w, h) => {
    const colors = ['#fff8c18c', '#ffffff26', '#ffffff00', '#160e2010', '#130c1999'];
    path(g, facet(w, h, .65, 2), gradient(g, h, colors), '#f8d58999', 1.3);
  });
  for (const [i, crop] of [[0, [92, 3, 260, 260]], [1, [72, 2, 119, 119]], [2, [74, 12, 126, 126]]]) {
    frame(roles[i] + '-portrait', 96, 96, g => seal(g, portraits[i], crop));
  }
  frame('stick', 100, 100, g => compass(g, false));
  frame('thumb', 100, 100, g => compass(g, true));
  for (const [id, color] of [['potion','#419361'], ['artifact','#935329'], ['class-skill','#1a95a7'], ['rage','#c44527'], ['attack','#ed6926']]) {
    frame(id + '-ring', 96, 96, g => medallion(g, color, id === 'attack'));
  }
  for (const id of ['journal', 'inventory', 'pause', 'route', 'guard', 'ranger', 'ritualist', 'rage']) {
    frame(id, 64, 64, g => glyph(g, id));
  }
  // The full staff is three times as tall as it is wide. Feature its sun disc at small sizes.
  frame('staff', 68, 68, g => {
    g.translate(34, 34);
    g.rotate(.54);
    g.drawImage(portraits[3], 0, 0, 168, 224, -24, -30, 48, 64);
    glow(g, 0, -8, 14, '#ffe1a1');
  });
  // Pack the actual action icons with their surrounds. No late image request
  // or empty weapon slot on the first frame after leaving the title.
  for (const [i,id] of items.entries()) {
    frame(id, 60, 60, g => {
      const item = portraits[4+i];
      const fit = 60 / Math.max(item.width, item.height);
      const w = item.width * fit, h = item.height * fit;
      g.drawImage(item, (60-w)/2, (60-h)/2, w, h);
    });
  }
  const lease = await game.textureFromCanvas(sheet);
  return {
    mount(view, decorations) {
      const drawings = [];
      for (const [part, motif, opacity] of decorations) {
        const node = view.get(part);
        const rect = view.rect(part);
        const bitmap = new Bitmap(lease);
        const frame = frames.get(motif);
        bitmap.sourceRect = frame;
        bitmap.scaleX = rect.width / frame.width;
        bitmap.scaleY = rect.height / frame.height;
        bitmap.alpha = opacity;
        node.addChildAt(bitmap, 0);
        drawings.push(bitmap);
      }
      return () => {
        for (const bitmap of drawings) bitmap.dispose();
      };
    }
  };
}
