// The joiner's bench is entirely in the Egret scene. World hints stay in metres,
// while instruments and tool targets stay in stage coordinates at any zoom.
import { Sprite } from '@egret/engine';
import { GRID } from '../sim/design.mjs';
import { CHAPTERS } from '../sim/levels.mjs';
import { MATERIALS } from '../sim/materials.mjs';
import { weightOf } from '../sim/vehicles.mjs';
import { C, brackets, landscapeTouchSize } from './kit.mjs';

const jade = 0x88e0c0,
  warning = 0xff9979;
export function benchLayout(game) {
  const W = game.width,
    H = game.height,
    tall = H > W,
    thumb = landscapeTouchSize(game);
  const TOP = tall ? 152 : Math.max(76, thumb + 18);
  const row = tall ? 96 : Math.max(64, thumb + 8);
  const bottomH = row * (tall ? 3 : 2) + 18;
  const materialY = row / 2 + 9,
    toolY = row + materialY;
  const actionW = tall ? (W - 56) / 2 : Math.max(178, thumb + 104);
  return {
    W,
    H,
    tall,
    thumb,
    TOP,
    row,
    bottomH,
    materialY,
    toolY,
    benchW: W - (tall ? 32 : actionW + 46),
    test: { x: W - 16 - actionW / 2, y: tall ? toolY + row : toolY, w: actionW, h: row - 8 },
    option: { x: tall ? 16 + actionW / 2 : W - 16 - actionW / 2, y: tall ? toolY + row : materialY, w: actionW, h: row - 8 },
    viewRect: { x: 0, y: TOP, w: W, h: H - TOP - bottomH - (tall ? 56 : 38) }
  };
}

function rail(g, y, W) {
  g.lineStyle(0)
    .beginFill(0x081f21)
    .drawRect(-600, y - 3, W + 1200, 6)
    .endFill();
  g.lineStyle(1.6, C.brass, 0.95)
    .moveTo(-600, y)
    .lineTo(W + 600, y);
  g.lineStyle(0);
}
function span(s) {
  let w = 0;
  for (const c of s) w += c.charCodeAt(0) > 255 ? 1 : /[iIl1 .'·:]/.test(c) ? 0.31 : 0.6;
  return w || 1;
}
function write(t, value, size, width) {
  if (t.text !== value) t.say(value);
  const fitted = Math.min(size, width / span(value));
  if (t.size !== fitted) t.size = fitted;
}
export function instruments(app, parent, level, layout) {
  const { W, H, tall, thumb, TOP, bottomH, viewRect } = layout,
    { kit, say } = app;
  const bar = new Sprite(),
    tray = new Sprite();
  parent.addChild(bar);
  parent.addChild(tray);
  tray.y = H - bottomH;
  const g = bar.graphics;
  g.beginLinearGradientFill(0, 0, 0, TOP, [
    { offset: 0, color: 0x1b4646 },
    { offset: 1, color: 0x0c292c }
  ])
    .drawRect(-600, -600, W + 1200, TOP + 600)
    .endFill();
  rail(g, TOP - 3, W);
  const lower = tray.graphics;
  lower
    .beginLinearGradientFill(0, 0, 0, bottomH, [
      { offset: 0, color: 0x183f40 },
      { offset: 1, color: 0x091f24 }
    ])
    .drawRect(-600, -3, W + 1200, 600 + bottomH)
    .endFill();
  rail(lower, 0, W);
  // Draw a folding ruler into the lower edge of the woodwork.
  lower.lineStyle(1, C.brass, 0.42);
  for (let i = 0; i < W; i += 10) lower.moveTo(i, bottomH).lineTo(i, bottomH - (i % 50 ? 3 : 7));
  lower.lineStyle(0);
  const cy = tall ? 54 : TOP / 2 - 2;
  const stamp = new Sprite();
  stamp.x = 48;
  stamp.y = cy;
  bar.addChild(stamp);
  const seal = stamp.graphics;
  seal.beginFill(0xb33822).drawRoundRect(-28, -26, 56, 52, 5).endFill();
  seal.lineStyle(1.2, 0xf2cc89).drawRect(-24, -22, 48, 44);
  brackets(seal, -21, -19, 42, 38, 0xffeec0);
  kit.text(stamp, level.sandbox ? '∞' : level.id, { size: level.sandbox ? 32 : 20, align: 'center', baseline: 'middle', color: C.white, bold: true });
  const title = level.name[app.lang()];
  const heading = kit.spoken(bar, '', { x: 94, y: cy - 12, baseline: 'middle', bold: true, color: C.white }, 'heading');
  write(heading, title, tall || thumb ? 27 : 24, tall ? W - 355 : W * 0.3 - 105);
  const subtitle = kit.spoken(bar, '', { x: 95, y: cy + 16, baseline: 'middle', color: C.brass }, 'status');
  function updateFleet() {
    const fleet = level.sandbox ? app.sandboxVehicles() : level.vehicles;
    const kg = fleet.reduce((total, kind) => total + weightOf(kind), 0);
    const place = CHAPTERS[level.chapter]?.name[app.lang()];
    const label = level.sandbox ? fleet.map((v) => say('v_' + v)).join(' / ') : place + '  ·  ' + level.span + ' m';
    write(subtitle, label + '  ·  ' + kg + ' kg', tall || thumb ? 20 : 17, tall ? W - 345 : W * 0.3 - 103);
  }
  updateFleet();
  const costText = kit.spoken(bar, '', { baseline: 'middle', color: C.white, bold: true }, 'status');
  const deckText = kit.spoken(bar, '', { baseline: 'middle', color: C.white, bold: true }, 'status');
  const scales = new Sprite();
  bar.addChild(scales);
  const y = tall ? 117 : cy - 7;
  const start = tall ? 20 : W * 0.316;
  const width = tall ? (W - 84) / 2 : W * 0.195;
  const gap = tall ? 44 : W * 0.035;
  function meters(cost, deck) {
    const over = cost > level.budget;
    const budget = Number.isFinite(level.budget);
    const label = budget ? say('cost', { cost }) + ' / ' + level.budget : say('cost', { cost }) + ' · ∞';
    const pen = scales.graphics.clear();
    function gauge(t, text, x, value, tone) {
      t.x = x;
      t.y = y;
      write(t, text, tall || thumb ? 22 : 19, width);
      pen
        .beginFill(0x061d21)
        .drawRect(x, y + 18, width, 6)
        .endFill();
      const len = width * Math.min(1, value);
      if (len > 0)
        pen
          .beginFill(tone)
          .drawRect(x, y + 18, len, 6)
          .endFill();
      for (let i = 1; i < 10; i++)
        pen
          .beginFill(0x143839)
          .drawRect(x + (i * width) / 10, y + 18, 2, 6)
          .endFill();
    }
    gauge(deckText, say('deckMeter', deck), start, deck.percent / 100, jade);
    costText.color = over ? warning : C.white;
    gauge(costText, label, start + gap + width, budget ? cost / level.budget : 0, over ? warning : C.brass);
  }
  const h = H - bottomH - TOP - viewRect.h;
  lower
    .beginFill(0x09292d, 0.94)
    .drawRect(-600, -h, W + 1200, h - 3)
    .endFill();
  lower
    .beginFill(C.brass)
    .drawRect(20, -h / 2 - 8, 4, 14)
    .endFill();
  const caption = kit.spoken(tray, '', { x: 38, y: -h / 2 - 2, baseline: 'middle', color: C.white }, 'status');
  const info = {
    say(text) {
      write(caption, text, tall ? 25 : thumb ? 22 : 18, W - 68);
    }
  };
  return { bar, tray, info, meters, updateFleet };
}

// A miniature cutaway of each material. Stays inside the existing button hit area.
function sample(g, m) {
  const lines = (pts, tone, w) => {
    g.lineStyle(w, tone).moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
    g.lineStyle(0);
  };
  if (m === 'chain') {
    for (let x = -17, i = 0; i < 4; i++, x += 11) {
      const h = i % 2 ? 7 : 14;
      g.lineStyle(6, 0x122632).drawRoundRect(x - 8, -h / 2, 16, h, h / 2);
      g.lineStyle(3, 0xc3d5d6).drawRoundRect(x - 8, -h / 2, 16, h, h / 2);
      lines([x - 4, -h / 2 - 1, x + 4, -h / 2 - 1], 0xffffff, 1.5);
    }
  } else if (m === 'rope') {
    g.lineStyle(8, 0x5c3318).drawCircle(-4, 0, 13);
    g.lineStyle(5, 0xe4b760).drawCircle(-4, 0, 13);
    lines([-4, 13, 11, 13, 21, 7], 0x57371c, 8);
    lines([-4, 13, 11, 13, 21, 7], 0xeab965, 5);
    for (let i = 0; i < 14; i++) {
      const a = i * 0.449;
      lines([-4 + 11 * Math.cos(a), 11 * Math.sin(a), -4 + 16 * Math.cos(a + 0.12), 16 * Math.sin(a + 0.12)], 0x845728, 1.4);
    }
  } else if (m === 'bamboo') {
    for (const y of [-5, 6]) {
      lines([-20, y, 20, y], 0x213426, 12);
      lines([-20, y, 20, y], 0x8aa844, 9);
      lines([-19, y - 2, 20, y - 2], 0xdde797, 2);
      for (let x = -15; x < 21; x += 16) lines([x, y - 4, x, y + 4], 0x344e26, 2);
    }
  } else {
    const stone = m === 'stone' || m === 'slab',
      plank = m === 'plank';
    const c = stone ? [0xb3bdb8, 0x718581, 0x354953, 0xdee3d8] : [0xe9ae62, 0x9c532b, 0x582c1d, 0xffd492];
    g.lineStyle(1.5, c[2]).beginFill(c[1]).drawRect(-22, -6, 35, 19).endFill();
    g.beginFill(c[2]).moveTo(13, -6).lineTo(23, -14).lineTo(23, 5).lineTo(13, 13).endFill();
    g.beginFill(c[0]).moveTo(13, -6).lineTo(23, -14).lineTo(-12, -14).lineTo(-22, -6).endFill();
    lines([-21, -5, 12, -5], c[3], 1.7);
    if (stone || plank) for (let x = -21; x < 9; x += stone ? 17 : 9) lines([x, 12, x, -6, x + 10, -14], c[2], 1.5);
    if (stone) lines([-21, 3, 13, 3], c[2], 1.4);
    else for (const y of [0, 5, 9]) lines([-18, y, 0, y - 1, 8, y], 0xe0a059, 1.1);
    if (m === 'slab') lines([-14, -11, 17, -11], c[3], 2);
  }
  g.lineStyle(0);
}

export function materialButton(app, parent, m, box, select) {
  const { kit, say } = app;
  const price = MATERIALS[m].price;
  const button = kit.button(
    parent,
    say('item_' + m),
    {
      ...box,
      kind: 'dark',
      size: 22,
      iconOnly: true,
      name: say('material', { name: say('m_' + m), price })
    },
    select
  );
  const tiny = box.w < 130;
  const big = box.w > 220;
  const icon = new Sprite();
  button.addChild(icon);
  icon.x = tiny ? 0 : -Math.min(65, box.w * 0.26);
  icon.y = tiny ? -15 : 0;
  icon.scaleX = icon.scaleY = tiny ? 0.8 : big ? 1.24 : 0.98;
  icon.rotation = -9;
  sample(icon.graphics, m);
  const x = tiny ? 0 : big ? 35 : 26;
  const name = kit.text(button, say('item_' + m), { x, y: tiny ? 16 : -10, size: big ? 24 : 20, bold: true, align: 'center', baseline: 'middle' });
  const cost = kit.text(button, say('perMetre', { n: price }), { x, y: 13, size: big ? 18 : 15, align: 'center', baseline: 'middle' });
  if (tiny) {
    cost.visible = false;
    name.text += ' ' + price;
    name.size = Math.min(18, (box.w - 12) / span(name.text));
  }
  button.materialId = m;
  const toggle = button.setOn;
  button.setOn = (on) => {
    toggle(on);
    name.color = on ? C.lacquer : C.white;
    cost.color = on ? 0x624720 : C.brass;
  };
  return button;
}

// Markers use a solid dark keyline so they remain readable over sky, water and the completed bridge.
export function markStroke(g, targets, zoom, failure = false) {
  g.clear();
  if (!targets.length) return;
  const color = failure ? 0xff7555 : 0xffde78;
  const r = Math.max(0.16, Math.min(0.41, 14 / zoom));
  const line = (x1, y1, x2, y2, tone, width) => g.lineStyle(width, tone).moveTo(x1, y1).lineTo(x2, y2);
  const [x, y] = targets[0].map((n) => n * GRID);
  const circle = (x, y, solid) => {
    g.lineStyle(0)
      .beginFill(0x0d3838, 0.9)
      .drawCircle(x, y, r * 1.06)
      .endFill();
    g.lineStyle(r * 0.21, color).drawCircle(x, y, r * 0.86);
    g.lineStyle(0);
    if (solid)
      g.beginFill(color)
        .drawCircle(x, y, r * 0.39)
        .endFill();
  };
  if (targets.length === 2) {
    const [u, v] = targets[1].map((n) => n * GRID);
    const dx = u - x,
      dy = v - y,
      len = Math.hypot(dx, dy);
    const n = Math.max(3, Math.round(len / (r * 1.15)));
    for (let i = 0; i < n; i++) {
      const a = i / n,
        b = (i + 0.6) / n;
      line(x + dx * a, y + dy * a, x + dx * b, y + dy * b, 0x143538, r * 0.46);
      line(x + dx * a, y + dy * a, x + dx * b, y + dy * b, color, r * 0.24);
    }
    if (failure) {
      const mid = (x + u) / 2,
        h = (y + v) / 2;
      circle(mid, h, false);
      for (const i of [-1, 1]) line(mid - r * 0.4, h + r * 0.4 * i, mid + r * 0.4, h - r * 0.4 * i, color, r * 0.18);
      return;
    }
    circle(u, v, false);
  }
  circle(x, y, true);
  if (!failure) {
    g.lineStyle(r * 0.1, 0x244043)
      .beginFill(color)
      .moveTo(x - r * 0.46, y - r * 1.96)
      .lineTo(x + r * 0.46, y - r * 1.96)
      .lineTo(x, y - r * 1.34)
      .lineTo(x - r * 0.46, y - r * 1.96)
      .endFill()
      .lineStyle(0);
  }
}

// A small load recorder replaces the building tools during a test. The display refreshes
// at 8 Hz of simulation time. Slowing a crossing does not drop stress peaks.
export function recorder(app, tray, layout) {
  const { kit, say } = app;
  const { tall, benchW, row } = layout,
    x = 20,
    w = benchW - 8;
  const layer = new Sprite(),
    graph = new Sprite();
  tray.addChild(layer);
  layer.visible = false;
  const pen = layer.graphics;
  const y = 10 + row,
    size = tall ? 23 : 21,
    chartX = x + w * 0.28,
    chartW = w * 0.43,
    height = row * 0.94;
  const right = x + w * 0.75;
  for (let i = 0; i < 5; i++) {
    pen
      .lineStyle(1, i === 0 ? warning : jade, i === 0 ? 0.6 : 0.22)
      .moveTo(chartX, y + height * (i / 4 - 0.5))
      .lineTo(chartX + chartW, y + height * (i / 4 - 0.5));
  }
  for (let i = 0; i < 13; i++) {
    const px = chartX + (chartW * i) / 12;
    pen
      .lineStyle(1, jade, 0.14)
      .moveTo(px, y - height / 2)
      .lineTo(px, y + height / 2);
  }
  pen.lineStyle(0);
  layer.addChild(graph);
  const field = (px, py, n, color) => kit.spoken(layer, '', { x: px, y: py, size: n, color, bold: true, baseline: 'middle' }, 'status');
  const live = field(x + 8, y - 17, 30, jade),
    peak = field(x + 8, y + 21, size, C.brass);
  const crossed = field(right, y - 17, size, C.white),
    breaks = field(right, y + 21, size, C.brass);
  const values = [];
  let last = -1,
    bucket = 0;
  return {
    samples: () => values.slice(0, -1),
    reset(samples = []) {
      last = -1;
      bucket = 0;
      values.length = 0;
      values.push(...samples);
      layer.visible = true;
    },
    hide() {
      layer.visible = false;
    },
    update(time, current, log, count, force) {
      bucket = Math.max(bucket, current);
      const tick = Math.floor(time * 8);
      if (last === tick && !force) return;
      last = tick;
      const pct = Math.round(bucket * 100),
        color = pct >= 85 ? warning : pct >= 60 ? C.brass : jade;
      live.color = color;
      write(live, say('loadLive') + ' ' + pct + '%', 30, chartX - x - 22);
      write(peak, say('loadPeak', { percent: Math.round(log.peak * 100) }), size, chartX - x - 22);
      write(crossed, say('inTransit', { n: log.arrived, total: count }), size, w * 0.25);
      write(breaks, say('fracture', { n: log.broken }), size, w * 0.25);
      if (values.length === 64) values.shift();
      values.push(Math.min(1, bucket));
      bucket = 0;
      const g = graph.graphics.clear();
      const dx = chartW / 63,
        left = chartX + (64 - values.length) * dx;
      for (let i = 0; i < values.length; i++) {
        const v = values[i],
          px = left + i * dx;
        g.beginFill(v > 0.85 ? warning : v > 0.6 ? C.brass : jade, 0.4 + v * 0.5)
          .drawRect(px - dx / 3, y + height * (0.5 - v) - 1, dx * 0.66, 1 + v * height)
          .endFill();
      }
      g.beginFill(color)
        .drawCircle(chartX + chartW, y + height * (0.5 - values.at(-1)), 4)
        .endFill();
    }
  };
}
