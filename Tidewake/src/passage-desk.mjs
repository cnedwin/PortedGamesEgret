import { words } from './i18n.mjs';
import { emblem } from './brass.mjs';
import { quote } from './sim/career.mjs';
import { extraFreight } from './sim/overseas.mjs';
import { makePassage } from './sim/passage.mjs';
import { legNumber } from './sim/regatta.mjs';
import { ports } from './sim/routes.mjs';
import { talentText } from './sim/talents.mjs';
import { underwriting } from './sim/traffic.mjs';
import { pirateRisk } from './sim/world.mjs';

const ink = 0x252b29, copper = 0x886039, seal = 0xa53723, sea = 0x174949, paper = 0xefdfb9, ivory = 0xfff0ce;

// A chart case with a graduated brass edge. Only the inset holds the map;
// its route, headlands, ship pennants and clickable port labels stay in the atlas.
function casework(g, w, h, k) {
  g.beginFill(0x122f34).drawRect(0, 0, w, h).endFill();
  g.lineStyle(k, 0xc59455).drawRect(k, k, w - 2 * k, h - 2 * k);
  g.lineStyle(0.8 * k, 0xe4bd79, 0.75);
  for (const edge of [0, 1]) {
    const dir = edge ? -1 : 1;
    for (let i = 1; i < 40; i++) {
      const x = w * i / 40, y = h * i / 40, end = (i % 5 ? 3.5 : 6) * dir * k;
      g.moveTo(x, edge * h + dir * k).lineTo(x, edge * h + end);
      g.moveTo(edge * w + dir * k, y).lineTo(edge * w + end, y);
    }
  }
  g.lineStyle(0);
}

function sheet(g, w, h, k) {
  g.beginFill(0x221b14, 0.36).drawRect(3 * k, 4 * k, w, h).endFill();
  g.beginLinearGradientFill(0, 0, w, h * 0.18, [
    { offset: 0, color: 0xd2b37c, alpha: 1 },
    { offset: 0.09, color: paper, alpha: 1 },
    { offset: 0.72, color: 0xf8ebcc, alpha: 1 },
    { offset: 1, color: 0xe3c997, alpha: 1 },
  ]).drawRect(0, 0, w, h).endFill();
  g.lineStyle(0.85 * k, copper, 0.74).drawRect(4 * k, 4 * k, w - 8 * k, h - 8 * k);
  for (const x of [0, w]) {
    const d = x ? -k : k;
    for (const y of [0, h]) {
      const e = y ? -k : k;
      g.moveTo(x + 3 * d, y + 13 * e).lineTo(x + 10 * d, y + 13 * e)
        .lineTo(x + 10 * d, y + 7 * e).lineTo(x + 7 * d, y + 7 * e)
        .lineTo(x + 7 * d, y + 10 * e).lineTo(x + 14 * d, y + 10 * e).lineTo(x + 14 * d, y + 4 * e);
    }
  }
  g.lineStyle(0.7 * k, copper, 0.21);
  for (let n = 1; n <= 47; n++) {
    const x = (n * 99.6 * k) % (w - 15 * k), y = (n * 73.6 * k) % (h - 5 * k);
    g.moveTo(x, y).lineTo(x + (n % 7 + 4) * k, y + 0.8 * k);
  }
  g.lineStyle(0);
}

function compass(g, w) {
  const r = w / 2;
  g.lineStyle(r / 12, seal).drawCircle(r, r, r * 0.82).drawCircle(r, r, r * 0.61);
  g.lineStyle(0);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, u = Math.sin(a), v = -Math.cos(a), d = i % 2 ? r * 0.65 : r;
    g.beginFill(i % 2 ? copper : seal)
      .moveTo(r - r * v * 0.17, r + r * u * 0.17).lineTo(r + u * d, r + v * d)
      .lineTo(r + r * v * 0.17, r - r * u * 0.17).endFill();
  }
  g.beginFill(ivory).drawCircle(r, r, r * 0.13).endFill();
}

function voucher(g, w, h, k, id, selected, cut) {
  const color = selected ? ivory : copper, r = 4 * k;
  g.lineStyle(k, selected ? sea : copper, 0.85).beginFill(selected ? sea : 0xfff0ce, selected ? 1 : 0.76)
    .moveTo(r, 0).lineTo(w - r, 0).lineTo(w, r).lineTo(w, h - r).lineTo(w - r, h)
    .lineTo(r, h).lineTo(0, h - r).lineTo(0, r).lineTo(r, 0).endFill();
  g.lineStyle(0.9 * k, color, 0.7);
  for (let y = 3 * k; y < h - 3 * k; y += 5 * k) g.moveTo(cut, y).lineTo(cut, y + 2.6 * k);
  g.lineStyle(0);
  emblem(g, ['cargo', 'rose', 'sword'][id], cut / 2, h / 2, Math.min(cut * 0.69, h * 0.6), color);
  if (selected) {
    const x = w - 15 * k, y = h / 2;
    g.lineStyle(1.2 * k, 0xffda8d).drawCircle(x, y, 8 * k);
    g.lineStyle(2 * k, ivory).moveTo(x - 4 * k, y).lineTo(x - k, y + 3 * k).lineTo(x + 4 * k, y - 3 * k);
  }
  g.lineStyle(0);
}

export function passageDesk(ui, a, screen) {
  const c = a.c, port = c.port, dest = a.dest, zh = c.lang === 'zh', w = words(c.lang),
    L = (cn, en) => zh ? cn : en;
  const plan = makePassage(port, dest), risk = pirateRisk(c.world, port, dest);
  const weather = {
    fair: L('晴', 'Fair'), rain: L('暴雨', 'Rain'), spout: L('水龙卷', 'Spout'), typhoon: L('台风', 'Typhoon'),
  };
  const s = screen.safe ?? screen, k = Math.max(1, 1 / (screen.scale || 1));
  const W = s.width / k, H = s.height / k,
    wide = W > H && W >= 470,
    split = wide && H < 460,
    span = Math.min(W - 16, wide ? 1060 : 466),
    height = wide ? Math.min(510, H - 12) : Math.min(510, Math.max(425, H - 260)),
    left = (W - span) / 2,
    top = wide ? (H - height) / 2 : H - height - 8,
    width = !wide ? span : split ? span * 0.348 : Math.min(480, Math.max(290, span * 0.469)),
    stub = split ? span * 0.329 : width;
  const X = x => (s.x || 0) + x * k, Y = y => (s.y || 0) + y * k;
  const art = (id, x, y, b, h, draw) =>
    ui.ornament('passage-' + id + '-' + k, X(x), Y(y), b * k, h * k, draw);
  const text = (name, x, y, b, h, size, color = ink, align = 0.5, bold = false) =>
    ui.text(name, X(x), Y(y), b * k, h * k, size * k, color, align, bold);
  const button = (id, name, x, y, b, h, run, style, size) =>
    ui.button(id, name, X(x), Y(y), b * k, h * k, run, style, '', size * k);
  const go = name => () => a.go(name);
  const frame = (g, b, h) => sheet(g, b, h, k);
  art('ledger', left, top, width, height, frame);
  if (split) art('ledger', left + span - stub, top, stub, height, frame);

  // Four rows on each leaf in a shallow viewport. Portrait puts the map above
  // a continuous ticket. Extra space goes to type and gaps, never smaller hits.
  const spare = Math.max(0, height - (split ? 252 : 425)),
    trim = split ? Math.max(0, 252 - height) : 0,
    gap = Math.min(7, (split ? 3 : 1) + spare * 0.045) - trim * 0.09,
    margin = Math.min(13, 7 + spare * 0.05) - trim * 0.2,
    facts = Math.min(58, 35 + spare * 0.19) - trim * 0.23,
    detail = Math.min(28, 17 + spare * 0.08) - trim * 0.1,
    rows = split ? 4 : 8,
    hit = Math.max(44, (height - 2 * margin - (rows - 1) * gap - facts - detail) / rows),
    pitch = hit + gap,
    x = left + 12, b = width - 24, y = top + margin,
    small = Math.min(15, 12.5 + spare * 0.03),
    font = Math.min(18, 15 + spare * 0.04);
  const stamp = Math.min(34, b * 0.11),
    charter = Math.min(b * 0.56, 183);
  art('rose', x, y + (hit - stamp) / 2, stamp, stamp, compass);
  text(L('航海图', 'Passage'), x + stamp + 6, y, b - charter - stamp - 10, hit, Math.min(26, b / 12), ink, 0, true);
  if (!c.legacy.signed) {
    button('chooseCaptain', L('首航沈砚 · 免费改签 ›', 'Shen · Choose free ›'), x + b - charter, y, charter, hit, go('captains'), 14, small + 1);
  } else {
    text(w.ports[port] + '   /   ' + c.gold + L(' 银', ' S'), x + b - charter, y, charter, hit, small + 1, copper, 1, true);
  }
  const foot = top + height - margin - hit, half = (b - 7) / 2;
  button('close', L('返回港口', 'Back to port'), x, foot, half, hit, go('home'), 11, font);
  button('worldChart', L('环球选港', 'World atlas'), x + b - half, foot, half, hit, go('globe'), 14, font);

  const mx = wide ? left + width + 7 : left,
    my = wide ? top : 6,
    mw = wide ? span - width - 7 - (split ? stub + 7 : 0) : span,
    mh = wide ? height : top - my - 5,
    earth = port >= 4 || dest >= 4,
    side = Math.min(mw - 14, earth ? (mh - 58) / 0.79 : mh - 14),
    chartX = mx + (mw - side) / 2, chartY = my + (mh - side) / 2;
  art('frame', mx, my, mw, mh, (g, width, height) => casework(g, width, height, k));
  if (!earth && mh - side >= 64) {
    const coords = id => {
      const [lon, lat] = ports[id];
      return Math.abs(lat).toFixed(2) + '°' + (lat < 0 ? 'S' : 'N') + '   ' +
        Math.abs(lon).toFixed(2) + '°' + (lon < 0 ? 'W' : 'E');
    };
    const band = (mh - side) / 2 - 5;
    text(coords(port), mx + 8, my + 5, mw - 16, band, small, 0x91dac5);
    text(coords(dest), mx + 8, chartY + side, mw - 16, band, small, 0xffd283);
  }
  ui.atlasView.draw(ui, X(chartX), Y(chartY), side * k, port, dest, null, w.ports, id => {
    if (id !== port) {
      a.dest = id;
      a.go('chart');
    }
  }, c.world, null, false, k, mw * k);

  function picker(id, line1, line2, separator, yy, choices, current, set) {
    const pick = delta => () => set(choices[(choices.indexOf(current) + choices.length + delta) % choices.length]);
    const arrow = Math.min(51, hit), room = b - arrow * 2 - 6, start = x + arrow + 3;
    button(id + 'Prev', '‹', x, yy, arrow, hit, pick(-1), 11, 25);
    button(id + 'Next', '›', x + b - arrow, yy, arrow, hit, pick(1), 11, 25);
    const name = line1 + separator + line2;
    if (room < name.length * (zh ? 13 : 8)) {
      text(line1, start, yy + 1, room, hit / 2 - 1, small, copper);
      text((id === 'dest' ? '→  ' : '') + line2, start, yy + hit / 2, room, hit / 2 - 1, font, ink, 0.5, true);
    } else text(name, start, yy, room, hit, font, ink, 0.5, true);
  }
  picker('dest', w.ports[port], w.ports[dest], '   →   ', y + pitch,
    [...w.ports.keys()].filter(i => i !== port), dest, i => { a.dest = i; });
  const freight = plan.freight + underwriting(c, dest) + extraFreight(c);
  const cargo = w.goods[port] + '   ' + L('买 ', 'Buy ') + quote(c, port, port) +
    L('  /  估售 ', '  /  Est. ') + quote(c, dest, port, true) + L('   另补每件 ', '   Freight +') + freight + L('银', ' S');
  const weatherLine = plan.nm + L(' 海里 · 约 ', ' nm · ~') + plan.days + L(' 天  /  ', ' days  /  ') +
    weather[a.forecast()] + '  /  ' + w.wonders[dest] + (c.found[dest] ? ' ✓' : '');
  const factsY = y + 2 * pitch - gap / 2;
  text(cargo, x, factsY, b, facts / 2, small, sea, 0.5, true);
  text(weatherLine, x, factsY + facts / 2, b, facts / 2, small, copper, 0.5, true);

  const best = c.times[legNumber(port, dest)].best;
  const hints = [
    c.cargo[port]
      ? L('借风竞速 · ', 'Trim race · ') + (best ? (best / 100).toFixed(2) + ' s' : L('带货挑战金帆', 'Gold sail challenge'))
      : L('带本港特产 · 快捷航线可竞速', 'Local goods · Race on Quick sail'),
    L('青标减帆 · 勘察后登岛寻宝', 'Survey teal, then land for relics'),
    risk
      ? c.world.pirates[risk.id][c.lang] + L(' · 战力 ', ' · Power ') + risk.strength +
        L('   额外悬赏 ', '   Bonus ') + 2 * risk.strength
      : L('迎战私掠船   ·   舷炮击沉或接舷夺取', 'Privateers · Sink or board for a bounty'),
  ];
  const rx = split ? left + span - stub + 12 : x, rw = stub - 24,
    ry = split ? y + Math.min(53, height * 0.147) : y + 2 * pitch + facts,
    row = split ? (foot - ry) / 3 - gap : hit,
    cut = Math.min(43, rw * 0.14);
  if (split) {
    text(L('航行票据', 'Sailing orders'), rx + 4, y, rw * 0.65, ry - y - 3, Math.min(23, rw * 0.087), ink, 0, true);
    text('No. ' + String(legNumber(port, dest) + 1).padStart(3, '0'), rx + rw * 0.65, y, rw * 0.35 - 4, ry - y - 3, small, seal, 1, true);
  }
  for (let i = 0; i < 3; i++) {
    const chosen = a.route === i,
      yy = ry + i * (row + gap),
      start = rx + cut + 6, room = rw - cut - 12;
    art('ticket-' + i + '-' + chosen, rx, yy, rw, row, (g, width, h) => voucher(g, width, h, k, i, chosen, cut * k));
    button('route' + i, w.paths[i] + '     ' + hints[i], rx, yy, rw, row, () => { a.route = i; }, 4, 0);
    const wrap = row >= 57 && hints[i].length * (zh ? 12 : 6.5) > room - 14;
    const heading = wrap ? row * 0.39 : row * 0.53;
    text(w.paths[i], start, yy + 1, room - 18, heading, font, chosen ? ivory : ink, 0, true);
    const body = hints[i], box = room - (chosen ? 13 : 0);
    if (wrap) {
      const pivot = Math.round(body.length / 2);
      const at = zh ? pivot : body.lastIndexOf(' ', pivot + 3) + 1 || pivot;
      const line = (row - heading - 3) / 2;
      text(body.slice(0, at).trim(), start, yy + heading, box, line, small, chosen ? ivory : ink);
      text(body.slice(at).trim(), start, yy + heading + line, box, line, small, chosen ? ivory : ink);
    } else text(body, start, yy + heading - 1, box, row - heading - 2, small, chosen ? ivory : ink, 0);
  }

  const id = a.companion, skill = talentText(id, c.lang, c.training.rank[id]);
  const crewY = y + 2 * pitch + facts + (split ? 0 : 3 * pitch);
  picker('companion', L('同行  ', 'Partner  ') + w.names[id], skill.name, '  ·  ', crewY,
    [...c.xp.keys()].filter(i => c.xp[i] >= 0 && i !== c.training.away), id, i => { a.companion = i; });
  text(skill.detail, x, crewY + hit, b, detail + gap, small, sea);

  const departY = split ? foot : foot - pitch,
    fare = (rw - 6) / 2;
  function sail(id, label, caption, xx, run, style) {
    button(id, label, xx, departY, fare, hit, run, style, 0);
    text(label, xx + 4, departY + 1, fare - 8, hit * 0.55, font, ivory, 0.5, true);
    text(caption, xx + 4, departY + hit * 0.55, fare - 8, hit * 0.4, small, ivory);
  }
  sail('depart', L('快捷航线', 'Quick sail'), L('短程 · 自动入港', 'Short · Auto dock'), rx, () => a.depart(), 14);
  sail('castOff', L('自由远航', 'Open sea'), L('随时停船 · 改航', 'Stop · Divert'), rx + rw - fare, () => a.depart(false, true), 12);
}
