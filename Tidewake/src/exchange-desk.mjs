import { words } from './i18n.mjs';
import { capacity, occupied, quote, exchange } from './sim/career.mjs';
import { cargoWeights, speedReport } from './sim/sailing.mjs';

const paper = 0xefdfb9,
  ink = 0x252b29,
  copper = 0x886039,
  stamp = 0xa53925,
  indigo = 0x1c514e;

// Small woodcuts on a 32-unit block. The port number is also the index of
// its speciality, even when carried stock moves to the front of the ledger.
function woodcut(g, size, id) {
  const k = size / 32;
  const pen = (color = 0x503c29) => g.lineStyle(1.35 * k, color, 1);
  const dot = (x, y, r) => g.drawCircle(x * k, y * k, r * k);
  function path(...points) {
    g.moveTo(points[0] * k, points[1] * k);
    for (let i = 2; i < points.length; i += 2) g.lineTo(points[i] * k, points[i + 1] * k);
  }
  function print(color, ...points) {
    g.beginFill(color);
    path(...points, points[0], points[1]);
    g.endFill();
  }
  pen();
  switch (id) {
    case 0: // Celadon bottle with a double foot and a painted sprig
      print(0x86b4a2, 11, 3, 21, 3, 19, 6, 19, 10, 24, 14, 26, 19, 25, 24, 21, 28, 11, 28, 7, 24, 6, 19, 8, 14, 13, 10, 13, 6);
      path(10, 29, 22, 29);
      path(13, 7, 19, 7);
      pen(indigo);
      path(11, 24, 16, 18, 21, 16);
      path(16, 18, 14, 14, 12, 15, 16, 18, 20, 20, 18, 21, 15, 20);
      pen(0xf2f0d4);
      path(9, 20, 10, 16, 13, 13);
      break;
    case 1: // Star anise
      for (let n = 0; n < 8; n++) {
        const angle = n * Math.PI / 4 + 0.18,
          x = Math.cos(angle),
          y = Math.sin(angle);
        print(0xbe6132, 16, 16, 16 + 7 * x - 3 * y, 16 + 7 * y + 3 * x,
          16 + 14 * x, 16 + 14 * y, 16 + 7 * x + 3 * y, 16 + 7 * y - 3 * x);
        dot(16 + 7 * x, 16 + 7 * y, 1);
      }
      break;
    case 2:
    case 16: {
      const bar = id === 2 ? 0xc97b47 : 0x98a473;
      for (const [x, y] of [[2, 19], [15, 19], [8, 11]]) {
        print(bar, x, y, x + 8, y, x + 13, y - 5, x + 14, y + 1, x + 9, y + 6, x - 1, y + 6);
        print(id === 2 ? 0xecab69 : 0xbcc797, x, y, x + 5, y - 5, x + 13, y - 5, x + 8, y);
        path(x + 8, y, x + 9, y + 6);
      }
      break;
    }
    case 3:
    case 17:
    case 21: {
      const dye = id === 3 ? 0x48627e : id === 17 ? 0xc4ac87 : 0x9c5c37;
      for (const y of [20, 14]) {
        print(dye, 3, y, 14, y - 9, 29, y - 7, 29, y - 3, 18, y + 7, 4, y + 5, 2, y + 3);
        path(3, y, 18, y + 2, 29, y - 7);
      }
      pen(paper);
      path(8, 14, 18, 6);
      path(11, 14, 21, 6);
      break;
    }
    case 4:
    case 11:
    case 23:
    case 26:
      for (const r of [11, 8, 5, 2]) dot(16, 16, r);
      print(id < 12 ? 0xc99157 : 0xe2c99e, 6, 7, 10, 4, 26, 25, 22, 28);
      path(8, 9, 12, 7);
      path(20, 25, 24, 22);
      break;
    case 5:
    case 7:
    case 15:
    case 18:
    case 27:
      for (const d of [0, 6, 12]) {
        print(0xaf7040, 2 + d, 18 + d / 2, 12 + d, 4 + d / 2, 17 + d, 7 + d / 2, 7 + d, 21 + d / 2);
        path(3 + d, 17 + d / 2, 8 + d, 20 + d / 2);
      }
      path(6, 12, 23, 21);
      path(7, 10, 24, 19);
      break;
    case 10:
      for (let n = 0; n < 12; n++) {
        const angle = n * Math.PI / 6;
        g.beginFill(n % 3 ? 0x548680 : 0xb8422b);
        dot(16 + 10 * Math.cos(angle), 15 + 11 * Math.sin(angle), 2.4);
        g.endFill();
      }
      break;
    case 13:
      print(0xad9161, 2, 16, 8, 10, 15, 9, 23, 15, 29, 10, 28, 17, 29, 23, 23, 18, 15, 23, 8, 22);
      dot(8, 15, 1.4);
      path(12, 11, 14, 16, 12, 21);
      path(16, 13, 18, 16, 16, 19);
      break;
    case 14:
      print(0x6a9792, 3, 4, 28, 4, 28, 28, 3, 28);
      print(paper, 16, 5, 27, 16, 16, 27, 5, 16);
      print(indigo, 16, 9, 19, 16, 16, 23, 13, 16);
      break;
    case 20:
      print(0xab5540, 4, 9, 28, 9, 25, 26, 8, 26);
      print(0xe6c792, 4, 9, 9, 5, 23, 5, 28, 9, 22, 13, 10, 13);
      path(7, 12, 12, 25, 16, 13, 20, 25, 25, 12);
      break;
    default: // Sacks of coffee, pepper, dyes and mineral goods
      print(id === 24 ? 0xbb6352 : 0xd6ac71, 10, 4, 22, 4, 19, 10, 25, 16, 28, 24, 24, 28, 8, 28, 4, 24, 7, 16, 13, 10);
      path(10, 10, 22, 10, 25, 13);
      path(13, 6, 15, 9);
      path(17, 10, 18, 6);
      dot(16, 20, 4);
      path(14, 23, 18, 17);
  }
  g.lineStyle(0);
}

// Keep the bound edge, the ruling and the carved merchant seal on a single
// cached sheet. A purchase only changes the type and the button states.
function sheet(g, w, h, unit, left, right, title, head, row, edge) {
  const line = (x, y, x2, y2) => g.moveTo(x * unit, y * unit).lineTo(x2 * unit, y2 * unit);
  const rect = (x, y, a, b) => g.drawRect(x * unit, y * unit, a * unit, b * unit);
  const pen = (width, color, a = 1) => g.lineStyle(width * unit, color, a);
  g.beginFill(0x201810, 0.34);
  rect(4, 5, w, h);
  g.endFill().beginFill(0x997144);
  rect(1, 3, w, h);
  g.endFill().beginLinearGradientFill(0, 0, w * unit, 0, [
    { offset: 0, color: 0xbc975f, alpha: 1 },
    { offset: 0.075, color: paper, alpha: 1 },
    { offset: 0.58, color: 0xf7eacb, alpha: 1 },
    { offset: 1, color: 0xe5cca0, alpha: 1 },
  ]);
  rect(0, 0, w, h);
  g.endFill();
  pen(0.9, copper, 0.64);
  rect(left - 6, 5, w - left, h - 10);
  pen(0.7, copper, 0.2);
  for (let i = 1; i <= 55; i++) {
    const x = (i * 103) % (w - 14),
      y = (i * 57.2) % (h - 8);
    line(x, y, x + 3 + (i % 9), y + 0.8);
  }
  pen(1.2, 0x67472b, 0.8);
  for (let i = 0; i < 5; i++) {
    const y = 18 + (h - 36) * (i / 4);
    line(0, y + 1, left - 10, y);
    line(0, y + 4, left - 10, y + 3);
    g.drawCircle((left - 10) * unit, (y + 1.5) * unit, 1.8 * unit);
  }
  pen(1.4, stamp);
  line(left, title, right, title);
  pen(0.85, copper, 0.7);
  line(left, head, right, head);
  if (edge < right) line(edge + 6, head, edge + 6, h - 10);
  for (let n = 1; n <= 4; n++) line(left, head + row * n, edge, head + row * n);
  pen(0);
}

function seal(g, width) {
  const k = width / 28;
  g.lineStyle(1.5 * k, stamp).drawRect(k, k, 26 * k, 26 * k);
  g.lineStyle(0).beginFill(stamp).drawRect(3 * k, 3 * k, 22 * k, 22 * k).endFill();
  g.lineStyle(1.4 * k, paper)
    .moveTo(6 * k, 17 * k).lineTo(22 * k, 17 * k).lineTo(19 * k, 21 * k).lineTo(9 * k, 21 * k).lineTo(6 * k, 17 * k)
    .moveTo(13 * k, 16 * k).lineTo(13 * k, 6 * k).lineTo(21 * k, 14 * k).lineTo(16 * k, 14 * k)
    .moveTo(10 * k, 9 * k).lineTo(6 * k, 14 * k).lineTo(10 * k, 14 * k).lineTo(10 * k, 9 * k);
  g.lineStyle(0);
}

function cash(g, width) {
  const k = width / 20;
  g.lineStyle(1.2 * k, copper).beginFill(0xd6a95d).drawCircle(10 * k, 10 * k, 9 * k).endFill();
  g.lineStyle(0.85 * k, copper).drawCircle(10 * k, 10 * k, 7 * k);
  g.beginFill(paper).drawRect(7.5 * k, 7.5 * k, 5 * k, 5 * k).endFill().lineStyle(0);
}

export function exchangeDesk(ui, a, screen) {
  const c = a.c,
    port = c.port,
    w = words(c.lang),
    L = (zh, en) => (c.lang === 'zh' ? zh : en);
  // Work in CSS pixels on small screens. On short landscape screens the
  // ledger's outer margin becomes the page turner and the sailing controls.
  const s = screen.safe ?? screen,
    unit = Math.max(1, 1 / (screen.scale || 1)),
    W = s.width / unit,
    H = s.height / unit,
    wide = W > H * 1.12,
    rail = H < 386 && wide,
    width = Math.min(W - 16, rail ? Math.max(450, Math.min(554, W * 0.66)) : wide ? Math.min(485, Math.max(380, W * 0.47)) : 446),
    height = Math.min(H - 16, wide ? 500 : 548),
    X = (s.x || 0) + (wide ? Math.min(18, W * 0.02) : (W - width) / 2) * unit,
    Y = (s.y || 0) + (wide ? (H - height) / 2 : H - height - 10) * unit;
  const text = (v, x, y, b, h, size, color = ink, align = 0, bold = false) =>
    ui.text(v, X + x * unit, Y + y * unit, b * unit, h * unit, size * unit, color, align, bold);
  const button = (id, label, x, y, b, h, run, style, size) =>
    ui.button(id, label, X + x * unit, Y + y * unit, b * unit, h * unit, run, style, '', size * unit);
  const art = (id, x, y, size, draw) =>
    ui.ornament('exchange-' + id, X + x * unit, Y + y * unit, size * unit, size * unit, draw);
  const left = width < 350 ? 18 : 22,
    right = width - 13,
    span = right - left,
    edge = rail ? right - Math.max(126, width * 0.27) - 12 : right,
    title = Math.min(60, Math.round(height * (rail ? 0.138 : 0.115))),
    head = title + Math.min(41, Math.round(height * (rail ? 0.097 : 0.078))),
    control = Math.max(44, Math.min(51, Math.floor(height / 10))),
    bottom = height - (rail ? 10 : 15),
    row = (bottom - head - (rail ? 0 : 2 * control + 11)) / 4;
  ui.ornament('exchange-sheet-' + unit + '-' + rail, X, Y, width * unit, height * unit, (g) =>
    sheet(g, width, height, unit, left, right, title, head, row, edge));
  const badge = Math.min(34, title - 13),
    heading = Math.min(27, title * 0.51),
    nameX = left + badge + 8,
    coin = Math.min(21, title * 0.43),
    wallet = Math.min(span * 0.4, Math.max(78, 34 + String(c.gold).length * 11));
  art('seal', left, (title - badge) / 2 + 2, badge, seal);
  text(w.ports[port] + L(' · 贸易行', ' · Market'), nameX, 3, right - wallet - nameX - 4, title - 3, heading, ink, 0, true);
  art('cash', right - wallet, (title - coin) / 2 + 2, coin, cash);
  text(c.gold + L(' 银', ' S'), right - wallet + coin + 3, 3, wallet - coin - 3, title - 3, Math.min(21, heading), copper, 1, true);

  const used = occupied(c),
    max = capacity(c),
    rated = speedReport(c, c.line[0]),
    small = Math.min(16, head * 0.21);
  text(L('载货 ', 'Cargo ') + used + ' / ' + max, left, title, span * 0.29, head - title, small, used >= max ? stamp : indigo, 0, true);
  text(L('旗舰 ', 'Lead ') + rated.topSpeed.toFixed(2) + ' m/s', left + span * 0.30, title, span * 0.42, head - title, small, ink, 0.5);
  text(L('载重 ', 'Load ') + Math.round(100 * rated.load) + '%', left + span * 0.73, title, span * 0.27, head - title, small, ink, 1);

  const priceArea = edge - left,
    gap = priceArea < 320 ? 5 : 8,
    key = Math.floor(priceArea * 0.265),
    first = edge - key * 2 - gap,
    hit = Math.max(44, Math.min(row - 9, 54)),
    font = Math.min(17, key * 0.18),
    icon = Math.min(42, Math.floor(priceArea * 0.105)),
    itemX = left + icon + 6;
  const nav = rail ? edge + 12 : left,
    navW = right - nav,
    turnY = rail ? bottom - control * 3 - 10 : bottom - control * 2 - 6,
    half = (span - 9) / 2,
    mainY = bottom - control;
  // Preserve the existing focus order, including a tappable explanation on
  // each unavailable quote. Prices are re-read on the next paint after saving.
  button('close', L('返回港口', 'Back to port'), nav, mainY, rail ? navW : half, control, () => a.go('home'), 11, rail ? 14 : 16);
  for (let j = 0; j < 4; j++) {
    const i = a.stock[a.stockPage * 4 + j],
      mid = head + row * (j + 0.5),
      y = mid - hit / 2,
      buy = quote(c, port, i),
      sell = quote(c, port, i, true);
    art('good-' + i, left, mid - icon / 2, icon, (g, size) => woodcut(g, size, i));
    text(w.goods[i] + ' ×' + c.cargo[i], itemX, mid - 21, first - itemX - gap, 22, font, i === port ? stamp : ink, 0, true);
    text(cargoWeights[i] + L(' 吨 / 件', ' t / unit'), itemX, mid + 1, first - itemX - gap, 19, Math.min(14, font), copper);
    const trade = (selling) => {
      const price = selling ? sell : buy;
      if (!exchange(c, i, selling)) {
        a.inform(
          selling
            ? L('舱内没有', 'No stock · ') + w.goods[i]
            : used >= max
              ? L('货舱已满 · 先卖出一件货物', 'Hold full · Sell an item first')
              : L('还差 ', 'Short ') + (buy - c.gold) + L(' 银', ' S'),
        );
        return;
      }
      a.save(w.goods[i] + '  ' + (selling ? '−1   ·   +' : '+1   ·   −') + price + L(' 银', ' S'));
    };
    button('buy' + i, L('买入 ', 'Buy ') + buy, first, y, key, hit, () => trade(false), used >= max || c.gold < buy ? 13 : 14, font);
    button('sell' + i, L('卖出 ', 'Sell ') + sell, edge - key, y, key, hit, () => trade(true), c.cargo[i] ? 12 : 13, font);
  }
  const pages = a.stock.length / 4,
    page = a.stockPage + 1 + ' / ' + pages,
    delta = quote(c, a.dest, port, true) - quote(c, port, port),
    profit = L('特产估利 ', 'Est. profit ') + (delta > 0 ? '+' : '') + delta + L(' 银', ' S');
  const turn = (step) => () => { a.stockPage = (a.stockPage + pages + step) % pages; };
  button('goodsPrev', '‹', nav, turnY, control, control, turn(-1), 11, 25);
  button('goodsNext', '›', right - control, turnY, control, control, turn(1), 11, 25);
  const between = nav + control + 3,
    center = navW - 2 * control - 6;
  if (rail) {
    const mid = (head + turnY) / 2;
    text(w.ports[a.dest], nav, mid - 19, navW, 19, 14, ink, 0.5, true);
    text(profit, nav, mid, navW, 19, 14, delta < 0 ? stamp : indigo, 0.5, true);
    text(page, between, turnY, center, control, 14, ink, 0.5, true);
  } else {
    text(page + '   ·   ' + w.ports[a.dest], between, turnY, center, control / 2, 15, ink, 0.5, true);
    text(profit, between, turnY + control / 2, center, control / 2, 14, delta < 0 ? stamp : indigo, 0.5, true);
  }
  button('load', L('带货选航线', 'Choose route'), rail ? nav : right - half, rail ? mainY - control - 5 : mainY,
    rail ? navW : half, control, () => a.go('chart'), 12, rail ? 14 : 16);
}
