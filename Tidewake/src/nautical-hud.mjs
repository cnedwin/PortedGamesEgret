import { floating, spoils } from './sim/wrecks.mjs';

// A bow-up instrument. The sailing model's -Z axis follows the passage,
// so these marks describe turns relative to the helm, not true north.
const brass = 0xebbe73,
  light = 0xfff0d2,
  indigo = 0x102732,
  jade = 0x92dac6,
  cinnabar = 0xa63423,
  wood = 0x673b25,
  shadow = 0x051822;
const tau = Math.PI * 2;

function disc(g, x, y, r, color, alpha = 1) {
  g.lineStyle(0).beginFill(color, alpha).drawCircle(x, y, r).endFill();
}
function diamond(g, x, y, r, color) {
  g.lineStyle(0).beginFill(color).moveTo(x, y - r).lineTo(x + r, y).lineTo(x, y + r).lineTo(x - r, y).lineTo(x, y - r).endFill();
}
function lacquer(g, h) {
  g.lineStyle(1, brass, 0.85).beginLinearGradientFill(0, 0, 0, h, [
    { offset: 0, color: 0x23434b, alpha: 0.97 },
    { offset: 0.55, color: indigo, alpha: 0.97 },
    { offset: 1, color: shadow, alpha: 0.92 },
  ]);
}
function pennant(g, w, h) {
  lacquer(g, h);
  g.moveTo(0, 1).lineTo(w, 1).lineTo(w - 10, h * 0.46).lineTo(w - 5, h - 8)
    .lineTo(w * 0.5, h - 1).lineTo(5, h - 8).lineTo(10, h * 0.46).lineTo(0, 1).endFill();
  g.lineStyle(1, brass, 0.5).moveTo(6, 4).lineTo(w - 6, 4);
  for (const x of [15, w - 15]) diamond(g, x, h * 0.45, 3, brass);
}
function compass(g, w, h) {
  const r = h / 2;
  lacquer(g, h);
  g.moveTo(r, 3).lineTo(w - 13, 3).lineTo(w - 2, 14).lineTo(w - 2, h - 13)
    .lineTo(w - 13, h - 3).lineTo(r, h - 3).lineTo(r, 3).endFill();
  g.lineStyle(1, brass, 0.33).moveTo(h, 6).lineTo(w - 15, 6).lineTo(w - 5, 16);
  disc(g, r, r, r, shadow);
  disc(g, r, r, r - 1, brass);
  disc(g, r, r, r - 3, wood);
  disc(g, r, r, r - 5, indigo);
  const ring = r - 11;
  g.lineStyle(0.8, brass, 0.53).drawCircle(r, r, ring);
  g.lineStyle(0.9, jade, 0.31).drawCircle(r, r, ring / 2);
  // Twenty-four brass divisions, with longer meridians and diagonal spokes.
  for (let i = 0; i < 48; i++) {
    const a = i * tau / 48, dx = Math.sin(a), dy = -Math.cos(a);
    const end = r - (i % 2 ? 8 : 10);
    g.lineStyle(i % 6 ? 0.85 : 1.65, i % 6 ? brass : light, i % 2 ? 0.6 : 1)
      .moveTo(r + dx * (r - 6), r + dy * (r - 6)).lineTo(r + dx * end, r + dy * end);
    if (!(i % 6)) {
      g.lineStyle(0.8, jade, i % 12 ? 0.17 : 0.4)
        .moveTo(r + dx * 7, r + dy * 7).lineTo(r + dx * ring, r + dy * ring);
    }
  }
  // The red foremark and pale split hull stay fixed as the world turns.
  diamond(g, r, 6, 4, cinnabar);
  g.beginFill(light).moveTo(r, r - 8).lineTo(r + 5, r + 6).lineTo(r, r + 3)
    .lineTo(r - 5, r + 6).lineTo(r, r - 8).endFill();
  g.beginFill(brass).moveTo(r, r - 8).lineTo(r + 5, r + 6).lineTo(r, r + 3).lineTo(r, r - 8).endFill();
  // Battened sail beside the live sail setting.
  const sx = h + (w - h - 9) * 0.54, sy = h * 0.57;
  g.lineStyle(1.4, brass).moveTo(sx, sy - 8).lineTo(sx, sy + 7).moveTo(sx - 5, sy + 7).lineTo(sx + 7, sy + 7);
  g.lineStyle(0).beginFill(light).moveTo(sx + 1, sy - 7).lineTo(sx + 6, sy - 3)
    .lineTo(sx + 8, sy + 4).lineTo(sx + 1, sy + 5).lineTo(sx + 1, sy - 7).endFill();
  g.lineStyle(1, wood, 0.7).moveTo(sx + 1, sy - 1).lineTo(sx + 6, sy - 1)
    .moveTo(sx + 1, sy + 2).lineTo(sx + 7, sy + 2).lineStyle(0);
}

function wheel(g, w, h) {
  const x = w / 2, y = h / 2 + 11, radius = w * 0.302;
  const spoke = (a, start, end, thickness, col) => {
    const dx = Math.sin(a), dy = -Math.cos(a);
    g.lineStyle(thickness, col).moveTo(x + dx * start, y + dy * start).lineTo(x + dx * end, y + dy * end);
  };
  for (let i = 0; i < 8; i++) {
    const a = (tau * i) / 8, end = radius + (i % 2 ? 12 : 1);
    spoke(a, 0, end, 8, shadow);
    spoke(a, 0, end, 6, wood);
    spoke(a, 0, end, 1.4, brass);
    if (i % 2) {
      disc(g, x + end * Math.sin(a), y - end * Math.cos(a), 4, wood);
      spoke(a, end - 3, end - 1, 7, brass);
    }
  }
  g.lineStyle(11, shadow).drawCircle(x, y, radius).lineStyle(9, brass).drawCircle(x, y, radius)
    .lineStyle(7, wood).drawCircle(x, y, radius).lineStyle(1, 0xbc8151).drawCircle(x, y, radius + 1);
  // Brass tiller scale above the wheel. Only its pin moves.
  for (let i = -6; i <= 6; i++) spoke(i * 0.145, y - 12, y - (i % 3 ? 8 : 5), i % 3 ? 1 : 2, brass);
  g.lineStyle(0);
}
function pin(g) {
  diamond(g, 6, 6, 6, shadow);
  diamond(g, 6, 6, 5, light);
  diamond(g, 6, 6, 3.4, cinnabar);
}
function strip(g, w, h) {
  g.beginLinearGradientFill(0, 0, w, 0, [
    { offset: 0, color: shadow, alpha: 0 },
    { offset: 0.11, color: shadow, alpha: 0.85 },
    { offset: 0.89, color: shadow, alpha: 0.85 },
    { offset: 1, color: shadow, alpha: 0 },
  ]).drawRect(0, 0, w, h).endFill();
  for (const x of [24, w - 24]) diamond(g, x, h / 2, 2.8, brass);
}

function contacts(ui, v, q, mark, cx, cy, radius) {
  const c = Math.cos(q.yaw), s = Math.sin(q.yaw);
  const B = ui.block;
  function dot(t, selected = false) {
    if (!t || (t === mark && !selected)) return;
    const dx = t.x - q.x, dz = t.z - q.z, d = Math.hypot(dx, dz);
    if (d > 160 && !selected) return;
    const scale = (radius - 14) / Math.max(160, d);
    const x = cx + scale * (c * dx + s * dz), y = cy + scale * (c * dz - s * dx);
    const color = t.expiresAt ? 0xffb337 : t === v.goal ? brass : t.enemy ? 0xff8365 : t.merchant ? light : t.taken ? 0x617c83 : jade;
    if (selected) {
      B(x - 6, y - 6, 12, 12, brass, 12);
      B(x - 4.5, y - 4.5, 9, 9, shadow, 9);
    }
    B(x - 2.6, y - 2.6, 5.2, 5.2, color, t.patrol || t.enemy ? 1 : 6);
  }
  if (v.roam) {
    for (const site of v.roam.sites) dot(site);
    for (const ship of v.roam.contacts) if (!ship.taken) dot(ship);
  }
  for (const ship of v.ships) if (ship.hp > 0 && ship.enemy) dot(ship);
  for (const wreck of v.wrecks) if (floating(v, wreck)) dot(wreck);
  dot(v.goal);
  dot(mark, true);
  const wind = v.wind - q.yaw;
  const x = cx + (radius - 7) * Math.sin(wind), y = cy - (radius - 7) * Math.cos(wind);
  B(x - 4, y - 4, 8, 8, shadow, 8);
  B(x - 2.8, y - 2.8, 5.6, 5.6, jade, 6);
}

// Fixed engravings precede the changing contacts in the shared graphics pool.
// A moving pin only changes its position, never the wheel's drawing commands.
export function radar(ui, a, layout) {
  const { left, top, bot, panel, hint, hy, hw, wide, k, title, mark, tag, screenX, screenW } = layout;
  const v = a.v, q = v.ships[v.active], duel = a.page === 'duel';
  const h = wide ? 106 : 76;
  const dial = duel ? 10 : h;
  const face = duel ? 76 : h;
  const text = ui.text;
  ui.ornament?.(duel ? 'fencer' : 'luopan', left, top, panel, face, duel ? pennant : compass);
  ui.ornament?.('bearing-pennant', hint, hy, hw, duel ? 70 : wide ? 85 : 80, pennant);
  if (wide) ui.ornament?.('helm-keys', screenX + screenW / 2 - 203, bot - 30, 406, 29, strip);
  if (!duel) {
    const w = 3 * k + 12, height = 2 * k + 28;
    ui.ornament?.('tiller', left, bot - height, w, height, wheel);
    const arc = Math.max(-1, Math.min(1, q.rudder)) * 0.87, r = height / 2 + 3;
    ui.ornament?.('tiller-pin', left + w / 2 + Math.sin(arc) * r - 6, bot - k - 9 - Math.cos(arc) * r, 12, 12, pin);
  }
  const x = left + dial + (duel ? 12 : 3), w = panel - (x - left) - (duel ? 22 : 13);
  const hp = Math.max(0, duel ? a.duel.hp : q.hp), max = duel ? 100 : q.maxHp;
  const health = hp / max, ink = health < 0.3 ? 0xff9676 : jade;
  const damaged = !duel && (health < 1 || q.sailHp < 1);
  const barY = top + face * 0.33;
  const hullWidth = damaged ? Math.round(w * 0.54) : w;
  if (damaged) {
    const cloth = q.sailHp, sailInk = cloth < 0.5 ? 0xff9676 : brass;
    const rigX = x + hullWidth + 7, rigW = w - hullWidth - 7;
    const label = a.c.lang === 'zh' ? '船体 ' : 'Hull ';
    const canvas = a.c.lang === 'zh' ? '帆况 ' : 'Rig ';
    text(label + Math.ceil(hp) + '/' + max, x, top + face * 0.08, hullWidth, face * 0.22, wide ? 15 : 13, ink, 0, true);
    text(canvas + Math.round(cloth * 100) + '%', rigX, top + face * 0.08, rigW, face * 0.22, wide ? 15 : 13, sailInk, 1, true);
    ui.block(rigX, barY, rigW, 5, shadow, 2);
    if (cloth > 0) ui.block(rigX, barY, rigW * cloth, 5, sailInk, 2);
  } else {
    text(title, x, top + face * 0.08, w * 0.54, face * 0.22, wide ? 16 : 14, light, 0, true);
    text(Math.ceil(hp) + ' / ' + max, x + w * 0.54, top + face * 0.08, w * 0.46, face * 0.22, wide ? 15 : 13, ink, 1, true);
  }
  ui.block(x, barY, hullWidth, 5, shadow, 2);
  if (health > 0) ui.block(x, barY, hullWidth * Math.min(1, health), 5, ink, 2);
  if (!duel) {
    text(q.speed.toFixed(1) + ' m/s', x, top + h * 0.44, w * 0.49, h * 0.26, wide ? 20 : 16, light, 0, true);
    text((a.c.lang === 'zh' ? '帆量 ' : 'Set ') + Math.round(q.sail * 100) + '%',
      x + w * 0.56 + 6, top + h * 0.44, w * 0.44 - 6, h * 0.26, wide ? 15 : 14, brass, 1, true);
    contacts(ui, v, q, mark, left + h / 2, top + h / 2, h / 2);
  }
  const roam = !duel && v.roam;
  if (tag) text(tag, x, top + face * 0.70, w * (roam ? 0.67 : 1), face * 0.2, wide ? 13 : 12,
    a.offer.talent.used ? jade : 0xc1d6d4, 0, true);
  if (roam) {
    const silver = roam.silver + spoils(a.offer);
    text(silver + (a.c.lang === 'zh' ? ' 银' : ' S'), x + w * 0.68, top + h * 0.70, w * 0.32, h * 0.2, 14, brass, 1, true);
  }
}
