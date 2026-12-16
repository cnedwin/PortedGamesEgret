// One shared sheet for the hand-painted figures and river. The first two rows
// stop above the original boat and particle strip at y=240..360.
export const TRADES = ['farmer', 'merchant', 'artisan', 'guard', 'resident'];
export const NEIGHBORS = ['farmer', 'artisan', 'merchant', 'scholar'];
export const CELL = { width: 96, height: 112, feet: 102, density: 2 };
export const POSES = { walk: 4, work: 4, greet: 5 };
const FRAMES = 6;
const COLUMNS = 12;
const COUNT = TRADES.length * 3 + NEIGHBORS.length;
export const SHEET = { width: COLUMNS * CELL.width, height: 368 + (Math.ceil(COUNT * FRAMES / COLUMNS) - 2) * CELL.height };

export function folkFrame(slot, pose) {
  const i = slot * FRAMES + pose, row = Math.floor(i / COLUMNS);
  return { x: i % COLUMNS * CELL.width, y: row < 2 ? row * CELL.height : 368 + (row - 2) * CELL.height,
    width: CELL.width, height: CELL.height };
}

export function figure(role, variant, id) {
  const named = id !== undefined;
  return { slot: named ? id : NEIGHBORS.length + TRADES.indexOf(role) * 3 + variant,
    size: named ? 1.23 : role === 'guard' ? 1.02 : [.98, .93, .96][variant] };
}

// Sunlit silk, shadow, lining. The first four match the sitters in the letter book.
const dyes = [
  ['#6fae99', '#235551', '#f7e3b8'], ['#c67245', '#753425', '#ebba7f'],
  ['#506997', '#262c4e', '#f1cf93'], ['#fbefd2', '#bec6ab', '#185755'],
  ['#668b65', '#345348', '#e8d397'], ['#c68b55', '#844b38', '#fde1a2'], ['#83a9a5', '#3d6462', '#fbe6ba'],
  ['#de8260', '#893d34', '#ffe4ae'], ['#c79a44', '#7f4c29', '#f9ecc9'], ['#8d7089', '#50394e', '#fbccae'],
  ['#6585a0', '#384965', '#eaca96'], ['#8e985c', '#485740', '#f8e0af'], ['#b46e59', '#714536', '#efd59e'],
  ['#668284', '#263e43', '#e5b578'], ['#687d9c', '#38445e', '#dfc583'], ['#906265', '#583a42', '#d9af7c'],
  ['#70a89b', '#335c51', '#f6e2af'], ['#af88a5', '#685173', '#f6e1d0'], ['#d88267', '#974936', '#ffdfa5']
];
const INK = '#3d302c';
const HAIR = '#30272a';
const WOOD = '#81502e';

function paint(g, slot, pose) {
  const named = slot < NEIGHBORS.length;
  const role = named ? NEIGHBORS[slot] : TRADES[Math.floor((slot - NEIGHBORS.length) / 3)];
  const variant = (slot - NEIGHBORS.length) % 3;
  const [sun, shade, lining] = dyes[slot];
  const skirt = slot === 0 || slot === 3 || (role === 'resident' && variant !== 2);
  const skin = slot === 1 ? '#d59159' : variant === 2 ? '#df9e75' : '#f8c698';
  const work = pose === POSES.work, greet = pose === POSES.greet;
  const swing = [0, 1, 0, -1, 0, 0][pose], rise = pose === 2 ? -1 : 0;
  const step = 4.5 * swing;
  g.lineJoin = g.lineCap = 'round';

  function path(d, fill, stroke = INK, width = .8) {
    const p = new Path2D(d);
    if (fill) { g.fillStyle = fill; g.fill(p); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = width; g.stroke(p); }
  }
  function line(d, stroke = INK, width = 1) { path(d, null, stroke, width); }
  function oval(x, y, rx, ry, color) {
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    g.fillStyle = color;
    g.fill();
  }
  function cloth(a, b, span = 9) {
    const dye = g.createLinearGradient(-span, -30, span, -10);
    dye.addColorStop(0, a);
    dye.addColorStop(1, b);
    return dye;
  }

  const silk = cloth(sun, shade);
  const rim = '#fff3d5b8';
  const shadow = g.createRadialGradient(0, 0, 2, 0, 0, 14);
  shadow.addColorStop(0, '#392c25ad');
  shadow.addColorStop(1, '#41352200');
  g.save(); g.scale(1, .33); oval(0, 0, 14, 14, shadow); g.restore();
  for (const side of [1, -1]) {
    const x = side * (step + 1.8), y = side === 1 && rise ? -2 : side === -1 && pose === 0 ? -1 : 0;
    line(`M${side * 3} -11 L${x} ${y - 2}`, shade, 5);
    line(`M${x - .4} ${y - 2} l3 -.4`, '#e6ca9b', 2.3);
    oval(x + .7, y - .2, 3.6, 1.5, '#30282a');
  }
  g.translate(swing * .45, rise);
  // Fan the pleats and let the back hem trail the advancing ankle.
  const tail = -10 - 1.3 * swing;
  if (skirt) {
    path(`M-7 -20 Q-8 -10 ${tail} -5 Q-3 -.1 10 -4 L6 -20Z`, silk);
    for (const x of [-6, -2, 2, 6]) line(`M${x * .73} -15 L${x - swing} -5`, '#fff1c550', 1.1);
    line(`M${tail + 1} -6 Q-3 -2 9 -5`, lining, 1.3);
  }
  g.translate(0, -16);
  g.rotate(work ? (slot === 3 ? .1 : .23) : swing * .035);
  g.translate(0, 16);

  if (slot === 2) {
    // Cloth-wrapped bundle tied onto the peddler's bamboo pack.
    path('M-14 -23 Q-22 -28 -14 -30 L-11 -33 L-9 -31 Q-3 -30 -6 -23Z', '#dec088');
    path('M-18 -25 L-6 -26 L-6 -11 Q-10 -9 -15 -12Z', '#a86335');
    line('M-17 -22 L-7 -23 M-16 -16 L-8 -17 M-14 -28 L-11 -11', '#eed3a0', 1.3);
    path('M-14 -24 L-9 -25 L-8 -14 L-14 -15Z', '#3e4c63');
    line('M-12 -23 L-11 -17', '#e6c988');
  }
  if (role === 'merchant' && !named) {
    const tilt = swing * 1.5;
    line(`M-17 ${-25 - tilt} Q-3 -29 17 ${-25 + tilt}`, WOOD, 2.1);
    for (const s of [1, -1]) {
      g.save(); g.translate(s * 16, -25 + tilt * s); g.rotate(.12 * swing);
      line('M-4 11 L0 0 L4 11', WOOD);
      path('M-5 10 L5 10 L3.5 16 Q0 18 -3.5 16Z', '#b96e36');
      line('M-4 12 L4 12 M-3.5 14 L3.5 14', '#f0c289');
      oval(-1.8, 9, 2.4, 2.6, '#d44730'); oval(2, 9, 2.4, 2.2, '#829248');
      g.restore();
    }
  }
  // Far arm, crossed collar, side fastening and sash.
  const arm = greet ? -29 : work ? -16 : -13 - swing * 2;
  line(`M5 -25 Q10 -20 12 ${arm}`, INK, 6.5);
  line(`M5 -25 Q10 -20 12 ${arm}`, shade, 5);
  oval(12, arm - (greet ? 2 : 0), 2.1, 2.2, skin);
  path('M-3 -31 Q-10 -29 -8 -22 L-7 -17 L-10 -10 Q2 -5 9 -9 L7 -18 L8 -25 Q7 -29 3 -31Z', silk);
  if (skirt) {
    path('M-5 -29 L-1 -27 L-1 -13 L-4 -8 L-7 -10 L-4 -21Z', lining, '#68563b88');
    line('M4 -29 Q7 -24 5 -11', lining, 2);
  }
  path('M-4 -30 L1 -24 L5 -30 L3 -33 L-3 -33Z', skin);
  line('M-4 -29 L2 -22 L5 -29 M4 -26 L-2 -20', lining, 1.9);
  line('M-7 -17 Q0 -15 7 -18', '#563328', 3);
  line('M-7 -18 Q0 -16 7 -19', '#d9a15a', 1.1);
  const sash = named || role === 'guard' ? '#bd3828' : lining;
  path(`M-5 -17 Q-6 -12 ${-12 + swing} -9 L-9 -8 Q-4 -10 -4 -17Z`, sash, null);
  oval(-5, -17, 1.8, 1.7, '#e3ab51');

  // Hair is built in two layers around the face. Keep the face lit under the brim.
  g.save(); g.translate(0, -35); g.rotate(greet ? -.14 : work ? .16 : .02);
  if (skirt) {
    oval(-5, 3, 4.2, 4.4, HAIR);
    if (slot === 3) path('M-7 3 Q-10 9 -7 15 Q-13 12 -8 2Z', HAIR);
  }
  oval(.5, -.2, 7.3, 7.2, HAIR);
  path('M-3 -3 Q6 -8 7 -1 L7.2 1.2 L8 2 L7 2.5 Q6.5 7 2 6.4 Q-2 5 -4 2Z', skin, '#6f432e', .7);
  path('M-6 -2 Q-3 -9 4 -6 L7 -3 L4 -3 Q3 -.5 -2 .4 L-3 4 Q-6 2 -6 -2Z', HAIR, null);
  line('M-5 -1 Q-4 -4 .5 -5', '#876957', .9);
  oval(-2, 1.6, 1.3, 1.5, skin);
  oval(4.7, .6, .86, 1.15, INK);
  oval(3.4, 2.7, 1.45, .82, '#d85b4185');
  line('M4 4 q1 .6 2 -.2', '#9a4d32', .65);
  if (slot === 1) {
    path('M.2 3 Q2 5 7 4 Q6 8 3 8 L.5 6Z', HAIR, null);
    line('M3 3.6 Q5 2.5 7 3.4 M3 -1.5 L6 -1', HAIR, 1.2);
  }
  if (slot === 2 || (!named && role === 'farmer')) {
    oval(-2, -7, 3.2, 3.8, HAIR);
    g.rotate(-.16);
    path('M-13 -1 Q-3 -11 1 -10 Q9 -7 13 -2 Q0 1 -13 -1Z', cloth('#fce5a1', '#cc9049'));
    line('M-10 -2 Q-5 -6 1 -9 L7 -3 M-7 -2 L1 -9 L3 -3', '#9d692a', .7);
    line('M-12 -1.6 Q-2 .1 12 -2.5', '#ffe3a2', 1.2);
    line('M-7 -1 L-3 5 L3 7', '#c59658');
  } else if (role === 'guard') {
    path('M-8 -1 Q-7 -9 0 -9 Q7 -9 8 -1 L4 -2Z', '#283e46');
    line('M-7 -.6 L7 -1 M-1 -8 L0 -1', '#d1af71', 1.3);
    oval(-1, -10, 2, 2.2, sash);
  } else {
    oval(-2, -7.2, skirt ? 4.7 : 3.5, 3.8, HAIR);
    line('M-5 -7 Q-3 -11 0 -9', '#705341', 1);
    if (slot === 3 || (skirt && slot !== 0)) {
      line('M-10 -4 L2 -8', '#8f5d34', 1.9);
      line('M-10 -4.7 L2 -8.7', '#ffc96d', 1);
      oval(-7, -5.2, 2.1, 1.9, slot === 3 ? '#f5e8ce' : '#ec9287');
      oval(-7.4, -5.3, 1, 1, '#ffb444');
      line('M-8 -4 L-8 1', '#e5b057'); oval(-8, 2, 1, 1.1, '#fff6d7');
    } else {
      const wrap = slot === 0 ? '#4e8886' : slot === 1 ? '#96452a' : lining;
      path(`M-6 -5 Q-14 -6 -12 -2 Q-10 -1 -10 3 L${-15 - swing} 9 L-11 9 Q-6 5 -6 -5Z`, wrap);
      line('M-7 -2 Q-2 -8 5 -5', wrap, 3.3);
      line('M-7 -3 Q-2 -8 4 -6', rim, .95);
    }
  }
  g.restore();

  // Carry each trade's tools in front of the sleeve.
  const dx = named ? 6 : -6 - swing * 4;
  const hand = named ? -18 + (work ? 2 : 0) : -12 + Math.abs(swing);
  if (named) {
    g.save(); g.translate(dx, hand);
    if (slot === 0) {
      g.rotate(work ? .6 : .16 * swing);
      for (let i = 0; i < 4; i++) {
        g.save(); g.rotate(.16 * i);
        line('M-4 9 Q0 -6 4 -11 Q8 -14 10 -8', '#6d6322', 1.7);
        line('M-4 9 Q0 -6 4 -11 Q8 -14 10 -8', '#ffce4d', 1);
        for (const [x, y] of [[4,-11],[6,-12],[8,-11],[9,-9],[10,-7]]) oval(x, y, 1.2, 1.6, i % 2 ? '#f8b62a' : '#ffe695');
        g.restore();
      }
      line('M-3 -2 L4 -1', '#c24425', 2);
    } else if (slot === 1) {
      g.rotate(work ? 1.05 : .25);
      path('M-2 -17 H2 V11 H-2Z', '#efbc73');
      for (let i = 0; i < 12; i++) line(`M2 ${-15 + i * 2} h${i % 3 ? -1.3 : -2.6}`, WOOD, .9);
    } else if (slot === 2) {
      g.rotate(work || greet ? .7 : .18 + .14 * swing);
      line('M0 4 L0 -9', WOOD, 1.9);
      for (const side of [-1, 1]) {
        line(`M0 -10 L${side * 7} -5`, '#af3924');
        oval(side * 7, -5, 1.2, 1.4, '#ba321d');
      }
      oval(0, -10, 5, 5.1, '#75291d'); oval(-.6, -10.5, 4.4, 4.5, '#ba3325');
      oval(-1.3, -11.1, 1.6, 1.4, '#ffcb65');
      line('M-4 -13 Q-1 -16 2 -13', '#ffe7aa', 1);
    } else {
      g.rotate(work ? 1.1 : .18);
      path('M-5 -9 H5 V4 H-5Z', '#f7d498');
      path('M-5 -8 H5 V5 H-5Z', '#266162');
      path('M.5 -7 H3 V0 H.5Z', '#ffebbc', null);
      line('M-4 -7 V4 M-4 -5 H-3 M-4 2 H-3', '#e5c282', .8);
    }
    g.restore();
  } else if (role === 'farmer') {
    line(`M4 -24 L${work ? 17 : 12} -3`, WOOD, 2);
    line(`M${work ? 14 : 9} -3 l6 -.5`, '#4b5551', 2.5);
  } else if (role === 'artisan') {
    line('M10 -10 L13 -23', WOOD, 2);
    line('M10 -24 L17 -22', '#793e27', 5);
    line('M11 -25 L16 -24', '#c88c4f', 1.4);
  } else if (role === 'guard') {
    line('M-7 -22 Q2 -20 7 -23 M-6 -19 Q2 -17 7 -20', '#d0ac73', 1.2);
  } else if (role === 'resident' && variant === 0) {
    line('M8 -12 Q12 -20 16 -12', WOOD);
    path('M6 -12 H17 L15 -6 Q11 -5 8 -6Z', '#c2834d');
    line('M7 -11 H16 M8 -9 H15', '#efbd6f');
  }
  const sleeve = skirt ? 8.3 : 7;
  const turn = named ? -15 : -19;
  line(`M-5 -25 Q-11 ${turn} ${dx - 1} ${hand}`, INK, sleeve + 1.3);
  line(`M-5 -25 Q-11 ${turn} ${dx - 1} ${hand}`, slot === 0 ? lining : silk, sleeve);
  line(`M-6 -26 Q-10 ${turn} ${dx - 3} ${hand - 1}`, rim, 1.05);
  line(named ? `M${dx - 2} ${hand - 3} l1 6` : `M${dx - 3} ${hand - 2} h5`, slot === 0 ? shade : lining, 1.5);
  oval(dx + 1.4, hand, 2.3, 2.1, skin);
}

export function paintFolk(g) {
  for (let slot = 0; slot < COUNT; slot++) {
    for (let pose = 0; pose < FRAMES; pose++) {
      const frame = folkFrame(slot, pose);
      g.save();
      g.translate(frame.x + CELL.width / 2, frame.y + CELL.feet);
      g.scale(CELL.density, CELL.density);
      paint(g, slot, pose);
      g.restore();
    }
  }
}

// Small props share the open space to the right of the river strip.
const propFrame = (x, width, height, foot) => ({ rect: { x, y: 229, width, height }, foot });
export const PROPS = {
  umbrella: [propFrame(490, 104, 106, 134), propFrame(594, 104, 106, 134), propFrame(698, 104, 106, 134)],
  lantern: propFrame(802, 112, 100, 75),
  letter: propFrame(914, 56, 48, 142),
  knot: propFrame(970, 56, 48, 42)
};

export function paintProps(g) {
  function draw({ rect, foot }, paint) {
    g.save();
    g.translate(rect.x + rect.width / 2, rect.y + foot);
    g.scale(2, 2);
    g.lineCap = 'round';
    paint();
    g.restore();
  }
  function path(d, color, fill, width = .8) {
    const p = new Path2D(d);
    if (fill) { g.fillStyle = fill; g.fill(p); }
    g.lineWidth = width;
    g.strokeStyle = color;
    g.stroke(p);
  }
  PROPS.umbrella.forEach((frame, i) => draw(frame, () => {
    const paper = ['#c0432c', '#aa7632', '#286d74'][i];
    path('M8 -53 L12 -17', '#623824', null, 1.9);
    path('M8 -53 L12 -17', '#eeb176', null, .7);
    g.translate(0, -52);
    g.rotate(-.09);
    path('M-22 3 Q-13 -5 0 -9 Q14 -5 22 3 Q0 8 -22 3Z', '#602f26', paper);
    for (const x of [-18, -12, -6, 0, 6, 12, 18]) {
      path(`M0 -9 Q${x * .66} -5 ${x} ${5 - Math.abs(x) / 9}`, '#ffe9af85');
    }
    path('M-21 2 Q0 6 21 2 M-17 -.5 Q0 2 17 -.5 M0 -11 V-9', '#ffdda4', null, .9);
    path('M-21 4 V9', '#873423', null, 1.1);
  }));
  draw(PROPS.lantern, () => {
    const halo = g.createRadialGradient(12, -11, 3, 12, -11, 14);
    halo.addColorStop(0, '#ffca61af'); halo.addColorStop(1, '#ff992000');
    g.fillStyle = halo;
    g.fillRect(-2, -25, 28, 28);
    path('M8 -16 L12 -20 L16 -16', WOOD);
    path('M9 -16 Q4 -12 9 -6 H15 Q20 -11 15 -16Z', '#8d3021', '#dd4d22');
    path('M11 -16 Q8 -11 11 -6 H13 Q16 -11 13 -16Z', '#ffae49', '#ffeb8a');
    path('M12 -6 V-2', '#be4923', null, 1.7);
    path('M9 -16 H15 M9 -6 H15', '#863124', null, 1.4);
  });
  draw(PROPS.letter, () => {
    path('M-10 -65 H10 V-52 H3 L0 -49 L-3 -52 H-10Z', '#723e27', '#ffefbd', 1.4);
    path('M-9 -64 L0 -57 L9 -64', '#b1874b', null, 1.1);
    path('M-1 -58 H1 V-56 H-1Z', '#c23a27', '#c23a27', 2);
  });
  draw(PROPS.knot, () => {
    path('M-6 -18 L-9 -14 L-6 -10 L-3 -14Z M-6 -10 L-7 -6 M-6 -10 L-4 -6', '#c73c24', '#f8bd55', 1.6);
  });
}
