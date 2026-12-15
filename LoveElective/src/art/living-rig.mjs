import { portraits } from './living-landmarks.mjs';

// Period, inhale, head tilt, hair response, glance, first blink, turn.
const timing = {
  hero: [4.1, 2.3, .85, .6, .9, 2.53, -1],
  qingge: [4.5, 2.2, .95, 1.8, 1.15, 2.72, 1],
  linxia: [3.3, 3.7, 1.5, 2.45, 1.35, 1.83, -1],
  wanqing: [4.3, 2.6, 1.3, 1.45, .88, 2.12, 1],
  xinglan: [3.8, 2.8, 1.45, .96, 1.5, 2.65, -1],
  zhiwei: [3.9, 2.2, .92, 1.05, .9, 1.67, 1],
  tangmi: [3.45, 3.3, 1.48, 1.48, 1.3, 1.97, 1],
  bailu: [5.1, 2.35, .92, 1.72, .75, 2.89, -1],
  professor: [4.4, 2.1, .8, .7, .8, 2.41, -1],
};

// Head roll, nod, brow lift, width of the eyes, glance, mouth corners.
const moods = {
  normal: [0, 0, 0, 1, 0, 0],
  smile: [.9, .7, .3, .96, 0, .9],
  joy: [2.2, 2.3, 1.3, .88, 0, 1.4],
  tease: [-1.8, 1.6, .7, .87, -.6, 1.3],
  angry: [-.8, -1.4, -1.3, .91, .3, -.7],
  sad: [1.9, -3.4, .5, .9, -1, -.8],
  shy: [2.4, -3.2, -.6, .94, 1.3, .5],
  blush: [2.1, -2, -.45, .96, -.6, .8],
  surprise: [-1.1, 2.4, 1.65, 1.11, 0, 0],
};
export const expressionName = expr => Object.hasOwn(moods, expr) ? expr : 'normal';

const smooth = (a, b, n) => {
  const t = Math.max(0, Math.min(1, (n - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
function gestures([period, inhale, tilt, hair, glance, first, side]) {
  const duration = 3 * period, bones = {};
  const beats = [first, period + first * .7, period * 2 + first * .89];
  if (period < 4) beats.push(beats[1] + .32);
  const write = (name, field, time, value) => {
    ((bones[name] ??= {})[field] ??= []).push({ time, value });
  };
  for (let i = 0; i <= 72; i++) {
    const t = duration * i / 72, phase = Math.PI * 2 * i / 24;
    const breath = Math.sin(phase), turn = Math.sin(phase / 3);
    // The eyes lead. One shoulder and the corner of the mouth answer a
    // moment later. Keep all channels periodic across the listening loop.
    const beat = (a,b,c,d) => smooth(a,b,i) * (1 - smooth(c,d,i));
    const response = beat(11,14,16,20) - .65 * beat(38,41,44,49);
    const tail = Math.sin(phase - .88) + .25 * Math.sin(phase * 2 - 1.2);
    write('chest', 'translatey', t, inhale * breath);
    write('chest', 'translatex', t, side * turn * 1.6);
    write('head', 'rotate', t, side * tilt * (.78 * turn + .22 * breath - .55 * response));
    write('head', 'translatey', t, -.45 * inhale * breath + .6 * Math.sin(phase * 2 / 3));
    for (const j of [0, 1]) {
      const k = j ? 1 : -1;
      write('shoulder' + j, 'translatey', t, .35 * inhale * breath + .83 * k * side * response);
      write('corner' + j, 'translatey', t, .37 * (1 + .34 * side * k) * response);
      write('brow' + j, 'translatey', t, .32 * response + .09 * k * breath);
      write('shoulder' + j, 'translatex', t, .6 * k * breath);
      write('hair' + j, 'translatex', t, hair * (Math.sin(phase - .54 + .27 * k) + .38 * turn));
      write('hair' + j, 'translatey', t, -.65 * breath + .42 * k * tail);
    }
  }
  for (const j of [0, 1]) {
    const eye = 'eye' + j;
    for (const time of beats.sort((a, b) => a - b)) {
      for (const [offset, height] of [[-.082, 1], [-.03, .5], [0, .22], [.052, .22], [.155, 1]]) {
        write(eye, 'scaley', time + offset, height);
        write('lash' + j, 'scaley', time + offset, height);
        write('lash' + j, 'translatey', time + offset, (height - 1) * 1.75);
      }
    }
    for (const [t, amount] of [[0, 0], [.13, 0], [.14, 1], [.21, 1], [.22, 0], [.51, 0], [.52, -.76], [.6, -.76], [.61, 0], [1, 0]]) {
      // Hold the outer corners nearly still while the iris moves.
      write(eye, 'translatex', duration * t, .36 * side * glance * amount);
      write('lash' + j, 'translatex', duration * t, 1.25 * side * glance * amount);
    }
  }
  return { bones };
}

function expressions(side, open) {
  const result = {};
  for (const [mood, [roll, nod, lift, eyes, look, smile]] of Object.entries(moods)) {
    for (let level = 0; level <= 3; level++) {
      const bones = {
        head: { rotate: side * roll, y: nod },
        jaw: { y: -.75 * level, x: side * .16 * level },
        lips: { scaleY: open ? .88 + .12 * level : 1, y: level * -.27 },
      };
      for (const i of [0, 1]) {
        const k = i ? 1 : -1;
        const coy = k === side && (mood === 'tease' || mood === 'shy');
        const down = mood === 'shy' || mood === 'sad';
        bones['eye' + i] = { scaleY: eyes, x: .4 * look * side };
        bones['lash' + i] = { scaleY: eyes, x: 1.1 * look * side, y: down ? -.43 : 0 };
        bones['brow' + i] = { y: lift + (coy ? .62 : .08 * level), rotate: k * (mood === 'angry' ? 6 : mood === 'sad' ? -4 : 0) };
        bones['corner' + i] = { y: smile + (coy ? .65 : 0) - level * .12, x: k * smile * .39 };
      }
      const attachments = {
        voice: !open && level ? 'lip' + level : null,
        cheeks: mood === 'shy' || mood === 'joy' || mood === 'blush' ? 'flush' : null,
      };
      result[mood + level] = { bones, attachments };
    }
  }
  return result;
}

function samples(start, end, spacing) {
  const count = Math.max(1, Math.ceil((end - start) / spacing));
  return Array.from({ length: count }, (_, i) => start + (end - start) * i / count);
}
const grid = (end, a, b, step) => [...samples(0, a, 51), ...samples(a, b, step), ...samples(b, end, 51), end];

export function portraitRig(key, glasses = false) {
  const [left, right, mouth, neck, shoulderL, shoulderR, locks] = portraits[key];
  const [mx, my, width, opening] = mouth;
  const [nx, ny] = neck;
  const [reach, tip] = locks;
  const [lx, ly] = left, [rx, ry] = right;
  const cx = (lx + rx) / 2, cy = (ly + ry) / 2;
  const angle = Math.atan2(ry - ly, rx - lx);
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const profile = timing[key.split('-')[0]];
  const bones = [], joints = {}, slots = [], attachments = {};
  function joint(name, parent, x, y, turn = 0) {
    const p = joints[parent];
    joints[name] = { x, y, id: bones.length, c: Math.cos(turn), s: Math.sin(turn) };
    bones.push({ name, ...(p ? { parent, x: x - p.x, y: p.y - y, rotation: -turn * 180 / Math.PI } : {}) });
  }
  joint('root', null, 0, 0);
  joint('chest', 'root', nx, ny + 96);
  joint('head', 'chest', nx, ny);
  joint('jaw', 'head', mx, my + 16);
  joint('lips', 'head', mx, my, angle);
  for (const i of [0, 1]) {
    const [ex, ey] = i ? right : left;
    joint('shoulder' + i, 'chest', ...(i ? shoulderR : shoulderL));
    joint('eye' + i, 'head', ex, ey, angle);
    joint('lash' + i, 'head', ex, ey, angle);
    joint('brow' + i, 'head', ex, ey - 15, angle);
    joint('corner' + i, 'head', mx + (i ? 1 : -1) * width / 2, my);
    joint('hair' + i, 'head', ex, cy);
  }

  function field(x, y) {
    const side = x < cx ? 0 : 1;
    const [ex, ey, radius] = side ? right : left;
    const distance = Math.abs(x - cx);
    const head = (1 - smooth(ny - 12, ny + 47, y)) * (1 - smooth(reach, reach + 58, distance));
    const hair = smooth(reach * .62, reach, distance) * (1 - smooth(reach + 3, reach + 59, distance))
      * smooth(cy - 40, cy + 20, y) * (1 - smooth(tip - 30, tip + 35, y));
    const [sx, sy] = side ? shoulderR : shoulderL;
    const shoulder = 1 - smooth(0, 75, Math.hypot(x - sx, y - sy));
    const torso = 1 - smooth(ny + 96, 590, y);
    const d = (x - ex) * cos + (y - ey) * sin, v = (y - ey) * cos - (x - ex) * sin;
    const lipX = (x - mx) * cos + (y - my) * sin, lipY = (y - my) * cos - (x - mx) * sin;
    const absX = Math.abs(lipX);
    const list = [];
    let remaining = 1;
    const use = (name, amount) => {
      if (amount * remaining > .0001) {
        list.push([joints[name], amount * remaining]);
        remaining *= 1 - amount;
      }
    };
    const lid = radius * .5;
    const socket = (1 - smooth(radius * .82, radius * 1.54, Math.abs(d))) * (1 - smooth(lid, lid + 8, Math.abs(v)));
    // The centre of a closed eyelid settles below the outer corners.
    if (socket) {
      const edge = smooth(0, radius, Math.abs(d));
      if (edge < 1) list.push([joints['lash' + side], socket * (1 - edge)]);
      if (edge > 0) list.push([joints['eye' + side], socket * edge]);
      remaining -= socket;
    }
    use('brow' + side, (1 - smooth(5, 21, Math.abs(d))) * (1 - smooth(2, 9, Math.abs(v + 16))));
    use('corner' + (lipX > 0 ? 1 : 0), 1 - smooth(0, 8, Math.hypot(absX - width / 2, lipY)));
    use('lips', (1 - smooth(width * .36, width * .9, absX)) * (1 - smooth(opening / 2 + 2, 15, Math.abs(lipY))));
    use('jaw', (1 - smooth(8, 36, absX)) * smooth(0, 15, lipY) * (1 - smooth(18, 48, lipY)));
    use('hair' + side, hair);
    use('head', head);
    use('shoulder' + side, shoulder);
    use('chest', torso);
    use('root', 1);
    return list.length > 4 ? list.sort((a, b) => b[1] - a[1]).slice(0, 4) : list;
  }

  function region(slot, name, path, xs, ys, sample, uv) {
    const uvs = [], vertices = [], triangles = [];
    const cols = xs.length;
    for (const [row, y] of ys.entries()) for (const [col, x] of xs.entries()) {
      const influences = sample(x, y);
      const total = influences.reduce((sum, [, weight]) => sum + weight, 0);
      vertices.push(influences.length);
      for (const [j, weight] of influences) {
        const dx = x - j.x, dy = j.y - y;
        vertices.push(j.id, j.c * dx - j.s * dy, j.s * dx + j.c * dy, weight / total);
      }
      uvs.push(...uv(x, y));
      if (row + 1 < ys.length && col + 1 < cols) {
        const k = row * cols + col;
        triangles.push(k, k + cols, k + 1, k + 1, k + cols, k + cols + 1);
      }
    }
    (attachments[slot] ??= {})[name] = { type: 'mesh', path, vertices, uvs, triangles };
  }

  // Each band samples the same atlas region. Its two shared edges use the
  // same coordinates and weights, including across slanted jawlines.
  const xs = grid(520, lx - 26, rx + 26, 5.75);
  const ys = grid(600, Math.min(ly, ry) - 29, my + 20, 5.3);
  const chin = ys.indexOf(my + 20), forehead = ys.indexOf(Math.min(ly, ry) - 29);
  for (const [name, rows] of [['crown', ys.slice(0, forehead + 1)], ['face', ys.slice(forehead, chin + 1)], ['body', ys.slice(chin)]]) {
    slots.push({ name, bone: 'root', attachment: name });
    region(name, name, 'figure', xs, rows, field, (x, y) => [x / 520, y / 600]);
  }
  slots.push({ name: 'cheeks', bone: 'head' }, { name: 'voice', bone: 'head' });
  const patch = (slot, name, x, y, w, h, joint) =>
    region(slot, name, name, [x - w / 2, x + w / 2], [y - h / 2, y + h / 2],
      () => [[joints[joint], 1]], (u, v) => [(u - x) / w + .5, (v - y) / h + .5]);
  if (glasses) {
    slots.push({ name: 'frames', bone: 'head', attachment: 'frames' });
    patch('frames', 'frames', cx, cy, 150, 90, 'head');
  }
  patch('cheeks', 'flush', cx, cy + 13, 144, 64, 'head');
  for (let i = 1; i <= 3; i++) patch('voice', 'lip' + i, mx, my, 48, 32, 'lips');
  return {
    format: 'egret.bones/1', skeleton: { width: 520, height: 600, fps: 30 },
    bones, slots, skins: [{ name: 'default', attachments }], animations: { listen: gestures(profile) },
    expressions: expressions(profile[6], opening > 6),
  };
}
