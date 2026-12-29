// Stroked emblems in the same 24-unit grid as the chart rose. These are
// drawn into cached Egret button faces, never per frame or into the DOM.
const marks = {
  roam: 'sail',
  chart: 'map',
  globe: 'globe',
  legacy: 'rose',
  portL: 'cargo',
  portR: 'anchor',
  logL: 'crew',
  logR: 'helm',
  journal: 'book',
  captains: 'star',
  lookout: 'eye',
  signals: 'eye',
  course: 'map',
  pilot: 'rose',
  anchor: 'anchor',
  survey: 'rose',
  worldChart: 'globe',
  load: 'cargo',
  sailcloth: 'sail',
  rig: 'sail',
  build: 'anchor',
  resumeCourse: 'sail',
  resume: 'sail',
  redirect: 'map',
  dispatch: 'map',
  grapple: 'anchor',
  dock: 'anchor',
  depart: 'sail',
  castOff: 'rose',
  close: 'back',
  backCrew: 'back',
  hire: 'crew',
  inspect: 'eye',
  records: 'book',
  guard: 'shield',
  attack: 'sword',
  dodge: 'wind',
  trim: 'wind',
  switch: 'sail',
};
export function markFor(id, w, h, style) {
  if (style === 4 || h < 36 || w < 116) return '';
  if (/^route[012]$/.test(id)) return ['cargo', 'rose', 'sword'][+id.at(-1)];
  return marks[id] ?? '';
}
export function emblem(g, key, x, y, size, color) {
  const k = size / 24;
  const point = (a, b) => [x + k * a, y + k * b];
  function path(...pts) {
    g.moveTo(...point(pts[0], pts[1]));
    for (let i = 2; i < pts.length; i += 2) g.lineTo(...point(pts[i], pts[i + 1]));
  }
  const ring = (r) => g.drawCircle(x, y, r * k);
  g.lineStyle(Math.max(1.2, 1.45 * k), color, 1);
  switch (key) {
    case 'sail':
      path(-10, 4, 10, 4, 6, 9, -6, 9, -10, 4);
      path(-1, 3, -1, -11, 8, 1, 2, 1);
      path(-4, -6, -10, 1, -4, 1, -4, -6);
      break;
    case 'map':
      path(-10, -7, -3, -10, 3, -7, 10, -10, 10, 7, 3, 10, -3, 7, -10, 10, -10, -7);
      path(-3, -10, -3, 7);
      path(3, -7, 3, 10);
      break;
    case 'globe':
      ring(10);
      path(-10, 0, 10, 0);
      path(-8, -5, 8, -5);
      path(-8, 5, 8, 5);
      for (const d of [-1, 1]) path(0, -10, 4 * d, -5, 5 * d, 0, 4 * d, 5, 0, 10);
      break;
    case 'rose':
      ring(9);
      path(-11, 0, -7, 0);
      path(7, 0, 11, 0);
      path(0, -12, 0, -7);
      path(0, 7, 0, 12);
      path(-5, 6, -2, -2, 5, -6, 2, 2, -5, 6, 5, -6);
      break;
    case 'star':
      path(0, -11, 3, -3, 11, 0, 3, 3, 0, 11, -3, 3, -11, 0, -3, -3, 0, -11);
      break;
    case 'cargo':
      path(-10, -6, 0, -11, 10, -6, 10, 5, 0, 11, -10, 5, -10, -6, 0, 0, 10, -6);
      path(0, 0, 0, 11);
      path(-5, -8, 5, -3, 5, 2);
      break;
    case 'anchor':
      g.drawCircle(x, y - 8 * k, 2.6 * k);
      path(0, -5, 0, 10);
      path(-6, -3, 6, -3);
      path(-10, 1, -7, 7, 0, 10, 7, 7, 10, 1);
      path(-10, 1, -5, 3);
      path(10, 1, 5, 3);
      break;
    case 'crew':
      g.drawCircle(x, y - 5 * k, 4 * k);
      path(-8, 9, -7, 4, -3, 1, 3, 1, 7, 4, 8, 9, -8, 9);
      path(7, -7, 9, -5, 9, -3, 7, -1);
      path(9, 2, 11, 6);
      break;
    case 'helm':
      ring(8);
      ring(3);
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * i) / 4;
        const c = Math.cos(a),
          s = Math.sin(a);
        path(3 * c, 3 * s, 12 * c, 12 * s);
      }
      break;
    case 'eye':
      ring(4);
      path(-11, 0, -5, -5, 0, -6, 5, -5, 11, 0, 5, 5, 0, 6, -5, 5, -11, 0);
      break;
    case 'book':
      path(-10, -9, -4, -9, 0, -6, 4, -9, 10, -9, 10, 7, 4, 7, 0, 10, -4, 7, -10, 7, -10, -9);
      path(0, -6, 0, 10);
      break;
    case 'back':
      path(-9, 0, 9, 0);
      path(-2, -7, -9, 0, -2, 7);
      break;
    case 'shield':
      path(0, -10, 9, -7, 8, 3, 0, 10, -8, 3, -9, -7, 0, -10);
      path(0, -6, 0, 6);
      break;
    case 'sword':
      path(-6, 3, 5, -9, 10, -10, 9, -5, -3, 6);
      path(-9, 0, 0, 9);
      path(-5, 5, -10, 10);
      break;
    case 'wind':
      path(-10, -4, 0, -4, 2, -7, 0, -9, -3, -8);
      path(-8, 0, 8, 0, 10, -3, 8, -5, 6, -4);
      path(-10, 4, 4, 4, 6, 7, 4, 9, 1, 8);
      break;
  }
  g.lineStyle(0);
}

export function plate(g, id, w, h, style, focus, mark, round) {
  const hot = style === 1,
    live = style === 2,
    danger = style === 3,
    dim = style === 5;
  const tone = hot ? 0x613514 : danger ? 0xffc0a4 : live ? 0x85edcf : dim ? 0x6d8e99 : 0xe8c683;
  const edge = focus ? 0xfffcdf : hot ? 0xffedbe : live ? 0x66d8bf : danger ? 0xec8c69 : 0x95bec2;
  const radius = round ? w : Math.min(17, Math.round(h * 0.32));
  const colors = hot
    ? [0xffe9ac, 0xf5c579, 0xd39851]
    : live
      ? [0x226665, 0x0e5059, 0x0a3740]
      : danger
        ? [0x994234, 0x742d28, 0x4d2325]
        : dim
          ? [0x132c37, 0x102937, 0x0b202d]
          : [0x163c4b, 0x0a2b3a, 0x061c29];
  g.lineStyle(focus ? 2.2 : 1, edge, focus ? 1 : dim ? 0.21 : hot || live ? 0.86 : 0.45)
    .beginLinearGradientFill(
      0,
      0,
      w * 0.04,
      h,
      colors.map((color, i) => ({ offset: i * 0.5, color, alpha: hot ? 0.99 : 0.93 })),
    )
    .drawRoundRect(0.5, 0.5, w - 1, h - 1, radius, radius)
    .endFill();
  if (round || hot || focus) {
    g.lineStyle(1, tone, focus ? 0.95 : 0.47).drawRoundRect(
      4,
      4,
      w - 8,
      h - 8,
      Math.max(4, radius - 6),
      Math.max(4, radius - 6),
    );
  } else if (!dim) {
    g.lineStyle(1, edge, 0.29)
      .moveTo(10, 3)
      .lineTo(w - 10, 3);
  }
  if (mark) {
    const sz = h > 44 ? 23 : 19;
    const inset = w >= 136 ? 24 : 19;
    emblem(g, mark, inset, h / 2, sz, tone);
    if (w >= 136)
      g.lineStyle(1, tone, 0.32)
        .moveTo(44, h * 0.25)
        .lineTo(44, h * 0.75);
  }
  if (/^route[012]$/.test(id) && live) {
    g.lineStyle(2, 0x9dffda)
      .moveTo(w - 23, h / 2)
      .lineTo(w - 19, h / 2 + 4)
      .lineTo(w - 11, h / 2 - 5);
  }
  g.lineStyle(0);
}
