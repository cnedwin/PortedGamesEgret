// Eight enamel silhouettes, with a different border, lens, bag and stitch
// pattern for each maker. Thumbnails and mounted pieces use the same paths.
import { CAPSULES, CLOTHES } from '../data/items.mjs';
import { mix, shade, rgba, ellipse, star, rrect } from './draw.mjs';

const seals = {
  sakura: ['M0 -5C-17 -27 4 -33 0 -25C8 -32 15 -20 4 -7C28 -19 30 0 24 -2C29 7 10 9 6 4C25 21 5 31 8 23C-1 29 -3 13 -1 7C-10 29 -26 16 -19 14C-29 10 -12 2 -7 1C-31 1 -26 -17 -21 -12C-19 -23 -2 -9 0 -5Z', 'M0 0V-16M0 0L16 -5M0 0L8 14M0 0L-12 10M0 0L-14 -8'],
  moon: ['M15 16A23 23 0 1 1 9 -22C-16 -12 -10 20 15 16Z M13 -11L16 -3L25 0L16 3L13 12L10 3L1 0L10 -3Z','M-16 8Q-24 -13 -3 -19'],
  fox: ['M-26 -25L-7 -14Q0 -17 7 -14L26 -25L20 -1L24 6L0 25L-24 6L-20 -1Z','M-19 -13L-15 -6L-9 -10ZM19 -13L15 -6L9 -10ZM-18 0Q-7 2 0 15Q6 4 18 0L8 9M-3 15L0 18L3 15Z'],
  whale: ['M-26 0Q-8 -25 8 -6L15 -10L11 -23L23 -17L29 -23Q31 -10 21 -7Q16 13 2 16Q-20 20 -26 0Z','M-25 1Q-18 6 -8 5Q-7 19 7 15M-17 -4L-13 -4M-9 -13Q-11 -26 -20 -20M-9 -13Q-6 -25 0 -22'],
  keys: ['M-14 -17L19 -24V6C31 18 4 25 3 15Q1 5 14 5V-13L-9 -9V14C-8 23 -27 26 -27 16Q-27 8 -14 10Z','M-10 -14L14 -19M-21 15L-16 14M8 13L14 10'],
  iris: ['M0 23Q-6 8 -20 11Q-22 -1 -7 1C-24 -22 -8 -15 0 -26C8 -14 26 -21 7 1Q23 -1 22 11Q10 8 0 23Z','M0 -16V18M-17 -8Q-3 0 0 13Q7 -4 17 -9M-15 5L0 12L15 5'],
  cat: ['M-22 -22L-5 -14Q0 -15 5 -14L22 -22L20 -6C33 33 -33 33 -20 -6Z','M-12 -3V2M12 -3V2M-5 6Q-2 10 0 5Q2 10 5 6M-27 4L-13 6M-27 11L-14 9M27 4L13 6M27 11L14 9'],
  wings: ['M-26 -17Q-23 -22 -17 -17L0 -8L18 -19Q29 -24 25 -10L19 2H13L14 7L3 15L0 23L-5 15L-15 7L-13 2H-20Z','M-21 -11L-5 -3L0 10L5 -3L21 -11M-17 -4L-7 2M17 -4L7 2'],
};
const lenses = [
  'M-21 -9Q-18 -17 -3 -16Q17 -17 19 -9Q21 8 2 15Q-20 14 -21 -9Z',
  'M-18 -9L-8 -15H8L18 -6L15 10L4 16L-9 13L-18 5Z',
  'M-24 -16Q-12 -11 0 -13Q23 -12 17 3C12 23 -18 18 -24 -16Z',
  'M-20 -12Q0 -20 18 -12C30 18 -24 34 -20 -12Z',
  'M-21 -11Q-2 -16 21 -11L18 9Q0 15 -19 10Z',
  'M-19 -5C-19 -22 20 -22 20 -6Q19 15 0 15Q-19 14 -19 -5Z',
  'M-21 -19L-9 -13Q12 -16 19 -8Q23 15 0 15Q-19 14 -21 -19Z',
  'M-24 -14L20 -11L18 2L10 12H-10L-20 4Z',
];
const bags = [
  'M-34 -22Q0 -31 34 -22V17Q30 36 0 35Q-34 35 -34 17Z',
  'M-34 -8Q-18 -36 1 -32Q20 -34 36 -7Q31 35 0 33Q-33 32 -34 -8Z',
  'M-33 -27L-18 -22L19 -22L33 -27L31 28L0 37L-30 28Z',
  'M-43 -16Q-13 -26 35 -23Q50 -15 40 19Q18 31 -35 23Q-45 17 -43 -16Z',
  'M-25 -32Q0 -37 25 -32L28 33Q-3 41 -28 33Z',
  'M-24 -24Q4 -30 24 -24L35 24Q2 33 -35 24Z',
  'M-33 -31L-17 -23H18L34 -31L32 19Q0 48 -32 19Z',
  'M-40 -19L-22 -27H31L41 -15V18L20 27H-37Z',
];
const presets = Object.keys(CAPSULES);
const line = (g, d, color, width = 1.8) => {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.stroke(typeof d === 'string' ? new Path2D(d) : d);
};
function enamel(g, d, c, t, size = 22) {
  const path = typeof d === 'string' ? new Path2D(d) : d;
  const glaze = g.createLinearGradient(-size, -size, size, size);
  [[0, shade(c,.38)], [.27,c], [.55,shade(c,.15)], [.82,shade(c,-.26)], [1,c]]
    .forEach(([p, color]) => glaze.addColorStop(p, color));
  g.fillStyle = glaze;
  g.fill(path);
  line(g, path, shade(t,-.42), 2.25);
  line(g, path, t, 1.15);
}
function sign(g, motif, x, y, k, c, t) {
  const [shape, vein] = seals[motif];
  g.save();
  g.translate(x,y);
  g.scale(k,k);
  enamel(g, shape, c, t);
  line(g, vein, shade(t,.25), 2.6);
  g.fillStyle = '#ffffffd4';
  g.fill(ellipse(-11,-7,1.8,1.2));
  g.restore();
}
function trim(g, number, c, t, spread = 30) {
  g.save();
  g.beginPath();
  for (let i = -spread; i < spread; i += 6 + number) {
    g.moveTo(i,-spread);
    g.lineTo(i + (number & 1 ? -25 : 22), spread);
  }
  g.strokeStyle = rgba(t,.68);
  g.lineWidth = number % 3 + 1;
  g.stroke();
  g.restore();
}

const flaps = [
  'V-4Q-23 7 -7 3Q0 15 7 3Q23 7 45 -4',
  'V-15Q-30 9 0 10Q30 9 45 -15',
  'V-12L-23 -5L0 12L23 -5L45 -12',
  'V4Q-18 -8 0 4Q18 13 45 -6',
  'V3L-10 3L0 11L10 3L45 3',
  'V-12Q-21 6 0 9Q21 6 45 -12',
  'V-8L-14 7Q-7 -2 0 6Q7 -2 14 7L45 -8',
  'V-4L-13 2L-7 8H7L13 2L45 -4',
];
function satchel(g,n,motif,c,t) {
  const body = new Path2D(bags[n]);
  const brass = mix(t,'#f4d099',.55);
  const rim = mix(c,'#3a2638',.42);
  g.save();
  g.translate(1.4,2.4);
  g.fillStyle = '#341d2c77';
  g.fill(body);
  g.restore();
  enamel(g,body,shade(c,-.15),rim,35);
  g.save();
  g.clip(body);
  g.save();
  g.globalAlpha = .21;
  trim(g,n,c,t,46);
  g.scale(-1,1);
  trim(g,n,c,t,46);
  g.restore();
  const flap = new Path2D('M-45 -44'+flaps[n]+'V-44Z');
  g.save();
  g.translate(.7,2);
  line(g,flap,'#2411206e',4);
  g.restore();
  enamel(g,flap,mix(c,'#704353',.12),rim,39);
  g.save();
  g.translate(0,-2.7);
  g.setLineDash([1.5,1.68]);
  line(g,flap,rgba(brass,.8),.97);
  g.restore();
  const sheen = g.createLinearGradient(-28,0,28,-4);
  for (const [f,a] of [[0,'#230d2425'],[.23,'#ffd9bb17'],[.66,'#dbdcfc05'],[1,'#2d1a324d']]) sheen.addColorStop(f,a);
  g.fillStyle = sheen;
  g.fill(body);
  g.save();
  g.scale(.91,.9);
  line(g,body,rgba(t,.57),.8);
  g.restore();
  g.restore();
  for (const side of [-1,1]) {
    const x = side * (n === 4 || n === 5 ? 19 : 23);
    enamel(g,ellipse(x,-9,1.62,1.62),brass,rim);
  }
  enamel(g,rrect(-6,2,12,17,4),c,rim);
  enamel(g,rrect(-5,10,10,5.7,1.5),brass,rim);
  line(g,'M-2 13H2',rim,1.3);
  sign(g,motif,0,-2,.39,brass,rim);
}

function accessory(g, item, c, t, existingStrap = false) {
  const { motif, cut } = item;
  const n = presets.indexOf(motif);
  const dir = n % 2 ? -1 : 1;
  const stud = (x, y, k = 1) => sign(g, motif, x, y, k, t, c);
  const pearl = (x, y, radius) => enamel(g, ellipse(x, y, radius, radius), '#fff7e6', t);
  g.save();
  g.lineJoin = g.lineCap = 'round';
  if (cut === 'frames') {
    line(g,'M-11 0Q0 -10 11 0', c, 3.4);
    for (const s of [-1,1]) {
      g.save();
      g.scale(-s,1);
      g.translate(-25,0);
      const lens = new Path2D(lenses[n]);
      g.fillStyle = rgba(t, .12);
      g.fill(lens);
      line(g, lens, c, 3.2);
      line(g, 'M-16 -8Q-7 -13 1 -11', '#ffffffa8', 1.4);
      stud(-20,-9,.15);
      g.restore();
    }
  }
  if (cut === 'clip') {
    line(g, 'M-21 2L21 -5', c, 5);
    line(g, 'M-21 2L21 -5', t, 1.2);
    for (const s of [-1,1]) {
      const end = 18 + (s + 2) * 3 + n;
      line(g, 'M' + s*5 + ' 0v' + end, t, 1.35);
      pearl(s*5,end,2.8);
    }
    stud(-8,0,.54);
    stud(9,-5,.32);
  }
  if (cut === 'ribbon' || cut === 'rosette') {
    const ribbon = cut === 'ribbon';
    if (ribbon) g.rotate(dir*.25);
    else g.scale(.71,.71);
    for (const s of [-1,1]) {
      g.save();
      g.scale(s,1);
      g.rotate(n * .035);
      enamel(g,'M0 3Q21 10 24 50L14 43L7 54Q9 21 0 10Z', c,t);
      enamel(g, ribbon ? 'M0 -4C19 -22 40 -33 37 -7Q41 22 8 8Z' :
        'M0 -1Q-1 -23 16 -24Q30 -27 22 -6Q40 -5 27 12Q17 19 0 9Z',c,t);
      line(g,'M7 2Q18 -5 30 -9M5 8L17 35', shade(c,.43));
      g.restore();
    }
    stud(0,0,.55);
  }
  if (cut === 'chain') {
    for (const d of ['M-19 -18Q-9 -3 0 1Q10 -1 19 -18','M-19 -14Q-12 7 0 19Q15 4 19 -14']) {
      line(g,d,shade(c,-.45),3.3);
      line(g,d,c,1.7);
    }
    for (const s of [-1,1]) pearl(12*s,1,2);
    stud(0,20,.4);
    pearl(0,35,2.7);
  }
  if (cut === 'tie') {
    const blade = new Path2D('M-6 2H6L12 89L0 107L-12 89Z');
    enamel(g, blade,c,t);
    g.save();
    g.clip(blade);
    for (let y = 15; y < 96; y += 18 + n) {
      line(g, 'M-13 '+ y + 'l26 -12', t, 3.8);
      line(g, 'M-13 '+ (y+4) + 'l26 -12', t, 1.3);
    }
    g.restore();
    enamel(g,'M-12 -12H12L6 5H-6Z', c,t);
    stud(0,67,.35);
  }
  if (cut === 'wrap') {
    g.scale(dir,1);
    const silk = new Path2D('M-3 6C-2 39 6 86 32 109L37 92L51 91Q20 61 8 1Z');
    enamel(g,silk,c,t);
    g.save();
    g.clip(silk);
    g.translate(14,60);
    trim(g,n,c,t,52);
    g.restore();
    enamel(g,'M-24 -20Q0 3 28 -20L31 -6Q17 17 0 24Q-21 19 -30 -5Z',c,t);
    line(g,'M-24 -8Q-1 10 21 -8',shade(c,.4));
    stud(7,14,.51);
  }
  if (cut === 'pouch') {
    g.scale(dir,1);
    if (!existingStrap) {
      line(g,'M-8 -14L92 -181',shade(c,-.32),7);
      line(g,'M-8 -14L92 -181',t,3.2);
    }
    satchel(g,n,motif,c,t);
  }
  g.restore();
}

const hems = [
  'Q59 74 40 61Q23 78 10 59L0 62',
  'Q45 33 39 66Q25 92 0 69',
  'L51 69L24 50L16 70L0 56',
  'Q56 83 36 67Q11 53 0 70',
  'Q55 66 40 65L18 87L0 59',
  'Q54 72 43 54Q34 82 21 65L0 77',
  'L56 74Q47 57 34 58L13 71L0 53',
  'L48 41L32 60L23 55L0 74',
];

export function capelet(g, motif, c, t) {
  const n = presets.indexOf(motif);
  g.save();
  g.lineJoin = 'round';
  for (const s of [-1,1]) {
    g.save();
    g.scale(s,1);
    const shape = new Path2D('M0 20L17 -1Q61 5 69 45' + hems[n] + 'Z');
    enamel(g,shape,c,t,65);
    g.save();
    g.clip(shape);
    for (let k = 1; k < 4; k++) {
      g.translate(12,0);
      g.rotate(-.09);
      line(g,'M0 14Q10 57 -4 89',rgba(shade(c,-.69),.46),6);
      line(g,'M4 15Q13 57 0 89',rgba(shade(c,.7),.36),2);
    }
    g.restore();
    line(g,'M2 28Q15 35 26 12',t,1.8);
    line(g,'M5 29Q21 43 27 13',shade(t,.35),.85);
    g.restore();
  }
  enamel(g,'M-26 -2L0 17L26 -2L20 21L0 28L-21 20Z',shade(c,-.1),t);
  sign(g,motif,0,25,.48,t,c);
  g.restore();
}

// Cut-specific embroidery: a pocket on the club shirt, a medallion on
// sportswear, a round crest on the hoodie or a rectangular block print.
export function print(g, item, c, t) {
  const { motif, base } = item;
  const n = presets.indexOf(motif);
  const badges = {
    tee: rrect(-33,-26,66,52,5),
    shirt: new Path2D('M-24 -27L24 -24L21 20L-4 31L-26 19Z'),
    hoodie: ellipse(0,0,32,32),
    jersey: new Path2D('M0 -35L32 -20L28 12L0 38L-28 12L-32 -20Z'),
  };
  const badge = badges[base];
  g.save();
  enamel(g,badge,shade(c,-.28),t,37);
  g.clip(badge);
  g.globalAlpha = .32;
  trim(g,n,c,t,43);
  g.globalAlpha = 1;
  g.scale(.86,.86);
  g.setLineDash([2,2.5]);
  line(g,badge,t,1.25);
  g.setLineDash([]);
  sign(g,motif,0,0,base === 'shirt' ? .7 : .94, t, c);
  g.restore();
}

const sockets = {
  clip: [152,124,62,93], frames: [200,160,116,51],
  ribbon: [152,94,109,122], rosette: [171,284,57,86],
  chain: [200,265,55,70], tie: [200,261,52,132],
  wrap: [200,246,119,144], pouch: [124,450,174,244],
};
export function capsuleGarments(garments) {
  for (const [id, item] of Object.entries(CLOTHES)) {
    if (!item.motif) continue;
    const { slot, zone, cut, base, motif } = item;
    const [, , , , main, edge] = CAPSULES[motif];
    const c = cut === 'chain' || cut === 'clip' ? [edge, main] : [main, edge];
    if (slot === 'top') {
      const garment = garments[base];
      garments[id] = { ...garment, c, torso(g, B, a, b, spec) {
        garment.torso(g,B,a,b,spec);
        g.save();
        g.translate(base === 'shirt' ? 227 : 200, base === 'hoodie' ? 337 : 322);
        if (base === 'shirt') g.scale(.73,.73);
        print(g,item,a,b);
        g.restore();
      }};
    } else if (slot === 'outer') {
      garments[id] = { slot, c, only: 'f', iconFrame: [105,216,190,142],
        torso(g,B,a,b) {
          g.save();
          g.translate(200,237);
          g.scale(B.sh/56,B.sh/56);
          capelet(g,motif,a,b);
          g.restore();
        }};
    } else {
      const [x,y,w,h] = sockets[cut];
      const left = cut === 'pouch' ? (presets.indexOf(motif) % 2 ? 238 : 162) : x;
      const top = y + ({pouch:-77, tie:44, clip:13, wrap:42, chain:8, rosette:9, ribbon:9}[cut] ?? 0);
      garments[id] = { slot, zone, c, only: item.only, iconFrame: [left-w/2,top-h/2,w,h],
        layer: ['clip','ribbon'].includes(cut) ? 'head' : cut === 'frames' ? 'face' : 'body',
        paint(g,a,b,existingStrap) { accessory(g,item,a,b,existingStrap); },
        draw(g,B,a,b) {
          g.save();
          g.translate(cut === 'pouch' && presets.indexOf(motif) % 2 ? 276 : x,y);
          accessory(g,item,a,b);
          g.restore();
        }};
    }
  }
}
