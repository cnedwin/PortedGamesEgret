import { gold, ivory, mist, jade, red } from './ink.mjs';
import { makePassage } from './sim/passage.mjs';
import { words } from './i18n.mjs';

const sites = [
  ['穿鲸石拱', '白崖灯塔', '沉船残骸', '补给湾'],
  ['Whale Arch', 'White Beacon', 'Shipwreck', 'Supply Cove'],
];
export function chartName(a, t) {
  const lang = a.c.lang,
    w = words(lang);
  if (t === a.v.goal) return w.ports[a.dest];
  if (t === a.survey) return w.wonders[a.dest];
  if (t.patrol)
    return lang === 'zh' ? (t.merchant ? '商船 · ' : '海盗 · ') + t.zh : (t.merchant ? 'Trader · ' : 'Pirate · ') + t.name;
  return sites[lang === 'zh' ? 0 : 1][t.kind];
}

const sea = 0x092635,
  edge = 0x285463;
const bearings = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'];

export function radar(B, a, x, y, width) {
  const v = a.v,
    q = v.ships[v.active],
    r = v.roam,
    mark = a.heading();
  const radius = width / 2,
    cx = x + radius,
    cy = y + radius;
  const ring = (d, color) => B(cx - d / 2, cy - d / 2, d, d, color, d);
  ring(width, 0xc59b58);
  ring(width - 3, sea);
  ring(radius - 5, edge);
  ring(radius - 7, 0x103744);
  B(cx - 0.5, y + 4, 1, width - 8, edge, 0);
  B(x + 4, cy - 0.5, width - 8, 1, edge, 0);
  for (let i = 0; i < 12; i++) {
    const theta = (i * Math.PI) / 6,
      k = i % 3 ? 1.5 : 3;
    B(cx + (radius - 4) * Math.sin(theta) - k / 2, cy - (radius - 4) * Math.cos(theta) - k / 2, k, k, gold, 1);
  }
  const c = Math.cos(q.yaw),
    s = Math.sin(q.yaw);
  function dot(t, selected = false) {
    if (!t || (t === mark && !selected)) return;
    const dx = t.x - q.x,
      dz = t.z - q.z,
      d = Math.hypot(dx, dz);
    if (d > 160 && !selected) return;
    const scale = (radius - 8) / Math.max(160, d);
    const left = cx + scale * (c * dx + s * dz),
      top = cy + scale * (c * dz - s * dx);
    const col = t === v.goal ? gold : t.enemy ? red : t.merchant ? ivory : t.taken ? 0x617c83 : jade;
    const shape = t.patrol || t.enemy ? 1 : 8;
    if (selected) {
      B(left - 6, top - 6, 12, 12, gold, 12);
      B(left - 4.5, top - 4.5, 9, 9, sea, 9);
    }
    B(left - 3, top - 3, 6, 6, col, shape);
  }
  for (const t of r.sites) dot(t);
  for (const t of r.contacts) if (!t.taken) dot(t);
  for (const t of v.ships) if (t.hp > 0 && t.enemy) dot(t);
  dot(v.goal);
  dot(mark, true);
  B(cx - 1.5, cy - 6, 3, 3, gold, 1);
  B(cx - 3, cy - 3, 6, 3, gold, 1);
  B(cx - 4.5, cy, 9, 3, gold, 1);
}

export function paintHelm(ui, a, screen) {
  const v = a.v,
    r = v.roam,
    q = v.ships[v.active],
    rect = screen.safe ?? screen;
  const parley = a.page === 'parley',
    redirect = a.page === 'redirect';
  // Use wider rows and fewer destinations per page before shrinking touch targets.
  const hit = Math.max(44, Math.ceil(44 / (screen.scale || 1)));
  const type = Math.ceil(12 / (screen.scale || 1));
  const split = !parley && !redirect && rect.width >= 880 && hit > 48;
  const width = Math.min(Math.max(parley ? 432 : 504, hit * (split ? 19 : 9)), rect.width - 18);
  const height = Math.min(parley ? 270 + hit * 3 : 594, rect.height - 18);
  const x = (rect.x || 0) + (rect.width - width) / 2,
    y = (rect.y || 0) + (rect.height - height) / 2;
  const L = (zh, en) => (a.c.lang === 'zh' ? zh : en);
  const wds = words(a.c.lang),
    w = width - 32,
    half = (w - 8) / 2;
  const label = (t, dy, col = mist, size = 14, left = 0, len = w, align = 0, h = 24) =>
    ui.text(t, x + 16 + left, y + dy, len, h, Math.max(size, type), col, align, true);
  const btn = (id, t, dy, fn, style = 0, left = 0, len = w, h = hit, size = 15) =>
    ui.button(id, t, x + 16 + left, y + dy, len, h, fn, style, '', Math.max(size, type));
  const distance = (t) => Math.round(Math.hypot(q.x - t.x, q.z - t.z));
  const back = () => a.go('sea');
  ui.block(x, y, width, height);
  ui.block(x + 17, y + 1, 73, 2, gold, 1);
  if (parley) {
    const n = a.visitor,
      confirm = a.raidPrompt?.epoch === a.epoch && a.raidPrompt?.ship === n.index;
    const hull = Math.ceil(q.hp) + '/' + q.maxHp,
      sails = Math.round(q.sailHp * 100) + '%';
    const haveDamage = q.hp < q.maxHp || q.sailHp < 1;
    const reason = !haveDamage
      ? L('船体和帆完好，无需修补', 'Hull and sails are sound')
      : r.silver < 10
        ? L('还需 ' + (10 - r.silver) + ' 银', 'Need ' + (10 - r.silver) + ' more silver')
        : '';
    function action(key) {
      a.raidPrompt = null;
      if (key === 'supply' && reason) return a.inform(reason);
      a.hail(key);
    }
    label(chartName(a, n), 13, gold, 22, 0, w, 0, 30);
    ui.block(x + 16, y + 54, w, 65, sea, 8);
    const stats = [
      [L('航次余银', 'Silver'), r.silver, gold],
      [L('船体', 'Hull'), hull, ivory],
      [L('船帆', 'Sails'), sails, jade],
    ];
    stats.forEach(([name, value, color], i) => {
      if (i) ui.block(x + 16 + (i * w) / 3, y + 67, 1, 39, edge, 0);
      label(name, 60, mist, 13, (i * w) / 3, w / 3, 0.5);
      label(value, 83, color, 19, (i * w) / 3, w / 3, 0.5);
    });
    const supplies = 140 + hit,
      last = height - 14 - hit;
    if (!n.hailed) btn('greet', L('交换见闻     +12 银', 'Exchange news     +12 silver'), 132, () => action('greet'), 1);
    else label(L('已交换见闻，收到 12 银', 'News exchanged · 12 silver received'), 132, jade, 15, 0, w, 0.5, hit);
    if (!n.traded)
      btn(
        'supply',
        reason ? L('补给 · ', 'Supplies · ') + reason : L('修补船只     −10 银', 'Repair ship     −10 silver'),
        supplies,
        () => action('supply'),
        reason ? 5 : 2,
      );
    else label(L('已完成补给', 'Supplies aboard'), supplies, jade, 15, 0, w, 0.5, hit);
    label(
      L('一次补给最多修复 30 点船体、35% 船帆', 'One repair restores up to 30 hull and 35% sails'),
      supplies + hit + 3,
      mist,
      13,
      0,
      w,
      0.5,
    );
    ui.block(x + 16, y + supplies + hit + 30, w, 1, edge, 0);
    label(
      confirm
        ? L('对方会还击。再次点按确认，或告别离开。', 'They will return fire. Confirm or leave peacefully.')
        : L('劫掠会开战，抵港时声望 −2', 'A raid starts a fight and costs 2 standing on arrival'),
      last - 40,
      confirm ? red : mist,
      14,
      0,
      w,
      0.5,
      36,
    );
    btn(
      'raid',
      confirm ? L('确认劫掠 · 声望 −2', 'Confirm raid · −2') : L('劫掠商船', 'Raid trader'),
      last,
      () => {
        if (confirm) return action('raid');
        a.raidPrompt = { epoch: a.epoch, ship: n.index };
      },
      confirm ? 3 : 0,
      0,
      half,
      hit,
    );
    btn('farewell', L('告别 · 继续航行', 'Resume sailing'), last, back, 2, half + 8, half, hit);
    return;
  }

  const heading = a.heading();
  const available = [...r.sites, ...r.contacts].filter((t) => !t.taken).sort((a, b) => distance(a) - distance(b));
  const filters = [
    ['All', L('全部', 'All'), available],
    ['Islets', L('岛礁', 'Islets'), available.filter((t) => !t.patrol)],
    ['Traders', L('商船', 'Traders'), available.filter((t) => t.merchant)],
    ['Pirates', L('海盗', 'Pirates'), available.filter((t) => t.enemy)],
  ];
  const selected = a.filterEpoch === a.epoch ? (a.signalFilter ?? 0) : 0;
  const list = redirect ? wds.ports.map((_, i) => i).filter((i) => i !== a.c.port && i !== a.dest) : filters[selected][2];
  const stride = hit + 6;
  const compact = !split && (w >= 540 || height < 5 * stride + 90);
  // In short landscape, give the filters a side rail and use both columns for targets.
  const rail = split ? Math.floor(w * 0.35) : w;
  const railHalf = (rail - 8) / 2;
  const listX = split ? rail + 16 : 0;
  const top = split ? 12 : redirect ? 108 : 76 + 2 * stride;
  const footer = height - hit - 12;
  const bottom = compact || split ? footer : footer - stride;
  const lines = Math.max(1, Math.floor((bottom - top) / stride));
  const cols = redirect || split ? 2 : 1;
  const rows = lines * cols;
  const step = (bottom - top) / lines;
  const pages = Math.max(1, Math.ceil(list.length / rows)),
    page = Math.min(a.list, pages - 1);
  const visible = list.slice(rows * page, rows * (page + 1));
  const title = redirect ? L('改换目的港', 'Change port') : L('海上瞭望', 'Lookout');
  const counter = page + 1 + ' / ' + pages;
  label(title + (compact && pages > 1 ? '   ' + counter : ''), 12, gold, 23, 0, railHalf, 0, 31);
  label(
    redirect ? L('原定 ', 'Bound for ') + wds.ports[a.dest] : L('目标 ', 'Target ') + chartName(a, heading),
    16,
    jade,
    14,
    railHalf + 8,
    railHalf,
    1,
  );
  if (redirect) {
    label(L('保留船位、船损和已领取的战利品', 'Your position, damage and loot carry over'), 46, ivory, 15);
    label(L('从' + wds.ports[a.c.port] + '出发的全程天数', 'Total passage days from ' + wds.ports[a.c.port]), 73);
    visible.forEach((p, i) => {
      const days = makePassage(a.c.port, p).days;
      btn(
        'toPort' + p,
        wds.ports[p] + '   ·   ' + days + L(' 天', ' d'),
        top + Math.floor(i / 2) * step,
        () => a.divert(p),
        0,
        (i % 2) * (half + 8),
        half,
        step - 6,
      );
    });
  } else {
    const hint = [
      L('按距离排列。选定后可自行掌舵或开启领航。', 'Nearest first. Select a target, then steer or use Pilot.'),
      L('驶入标记 14 米内，即可打捞或补给。', 'Approach within 14 m to salvage or resupply.'),
      L('靠近至 30 米内，可招呼商船、交换补给。', 'Come within 30 m to hail a trader or buy repairs.'),
      L('海盗会在 35 米内发起追击。', 'Pirates give chase within 35 m.'),
    ];
    label(hint[selected], 45, mist, 14, 0, rail);
    const pick = (id, t, dy, left = 0, len = w, h = hit) => {
      const head = Math.atan2(t.x - q.x, q.z - t.z) - q.yaw;
      const arrow = bearings[((Math.round((head * 4) / Math.PI) % 8) + 8) % 8];
      const style = heading === t ? 1 : t.enemy ? 3 : t.merchant || t === v.goal ? 0 : 2;
      const name = chartName(a, t),
        range = distance(t) + ' m';
      if (id.startsWith('mark'))
        return btn(id, arrow + '  ' + name + '  ' + range, dy, () => a.choose(t), style, left, len, h);
      const benefit = t.patrol ? '' : L(['加速', '修帆', '45 银', '修船'], ['Boost', 'Sails', '45 S', 'Hull'])[t.kind];
      const caption = benefit ? name + ' · ' + benefit : name;
      if (split)
        return btn(id, arrow + '   ' + caption + '    ' + range, dy, () => a.choose(t), style, left, len, h);
      btn(id, caption, dy, () => a.choose(t), style, left, len, h, w < 307 ? 13 : 15);
      const accent = style === 1 ? 0x422d16 : ivory;
      label(arrow, dy, accent, 20, 9, 27, 0.5, h);
      label(range, dy, accent, 14, w - 71, 60, 1, h);
    };
    const markY = split ? (76 + footer - 3 * stride) / 2 : 76;
    pick('markPort', v.goal, markY, 0, a.survey ? railHalf : rail);
    if (a.survey) pick('markSurvey', a.survey, markY, railHalf + 8, railHalf);
    const tabs = split ? 2 : 4;
    const cell = (rail + 5) / tabs - 5;
    filters.forEach(([key, title, entries], i) => {
      btn(
        'filter' + key,
        title + ' ' + entries.length,
        markY + stride * (1 + Math.floor(i / tabs)),
        () => {
          a.filterEpoch = a.epoch;
          a.signalFilter = i;
          a.list = 0;
        },
        selected === i ? 1 : 0,
        (i % tabs) * (cell + 5),
        cell,
        hit,
        14,
      );
    });
    const span = (w - listX + 8) / cols;
    visible.forEach((t, i) =>
      pick('signal' + i, t, top + Math.floor(i / cols) * step, listX + (i % cols) * span, span - 8, step - 6),
    );
    if (!visible.length)
      label(L('此类目标已全部处理', 'No remaining targets in this group'), (top + bottom) / 2 - 12, mist, 15, listX, w - listX, 0.5);
  }
  if (pages > 1) {
    const turn = (d) => {
      a.list = (page + d + pages) % pages;
    };
    const arrowW = split ? hit * 2 : Math.max(84, hit);
    btn('signalsPrev', compact ? '‹' : L('‹ 上页', '‹ Prev'), bottom, () => turn(-1), 0, listX, arrowW, hit, compact ? 32 : 15);
    if (!compact) label(counter, bottom, ivory, 15, listX + arrowW, w - listX - arrowW * 2, 0.5, hit);
    btn('signalsNext', compact ? '›' : L('下页 ›', 'Next ›'), bottom, () => turn(1), 0, w - arrowW, arrowW, hit, compact ? 32 : 15);
  }
  const gutter = compact && pages > 1 ? Math.max(84, hit) + 6 : 0;
  btn('closeHelm', L('继续掌舵', 'Resume'), footer, back, 0, gutter, redirect ? w - 2 * gutter : railHalf - gutter);
  if (!redirect)
    btn(
      'redirect',
      L('更改目的港', 'Change port'),
      footer,
      () => {
        a.list = 0;
        a.go('redirect');
      },
      2,
      railHalf + 8,
      railHalf - gutter,
    );
}
