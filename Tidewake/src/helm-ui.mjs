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
  const width = Math.min(parley ? 432 : 504, rect.width - 18);
  const height = parley ? 402 : Math.max(340, Math.min(594, rect.height - 18));
  const scale = Math.min(1, (rect.height - 18) / height);
  const x = (rect.x || 0) + (rect.width - width) / 2,
    y = (rect.y || 0) + (rect.height - height * scale) / 2;
  const L = (zh, en) => (a.c.lang === 'zh' ? zh : en);
  const wds = words(a.c.lang),
    w = width - 32,
    half = (w - 8) / 2;
  const label = (t, dy, col = mist, size = 14, left = 0, len = w, align = 0, h = 24) =>
    ui.text(t, x + 16 + left, y + dy * scale, len, h * scale, size, col, align, true);
  const btn = (id, t, dy, fn, style = 0, left = 0, len = w, h = 44, size = 15) =>
    ui.button(id, t, x + 16 + left, y + dy * scale, len, h * scale, fn, style, '', size);
  const distance = (t) => Math.round(Math.hypot(q.x - t.x, q.z - t.z));
  const back = () => a.go('sea');
  ui.block(x, y, width, height * scale);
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
    ui.block(x + 16, y + 54 * scale, w, 65 * scale, sea, 8);
    const stats = [
      [L('航次余银', 'Silver'), r.silver, gold],
      [L('船体', 'Hull'), hull, ivory],
      [L('船帆', 'Sails'), sails, jade],
    ];
    stats.forEach(([name, value, color], i) => {
      if (i) ui.block(x + 16 + (i * w) / 3, y + 67 * scale, 1, 39 * scale, edge, 0);
      label(name, 60, mist, 13, (i * w) / 3, w / 3, 0.5);
      label(value, 83, color, 19, (i * w) / 3, w / 3, 0.5);
    });
    if (!n.hailed) btn('greet', L('交换见闻     +12 银', 'Exchange news     +12 silver'), 132, () => action('greet'), 1);
    else label(L('已交换见闻，收到 12 银', 'News exchanged · 12 silver received'), 132, jade, 15, 0, w, 0.5, 44);
    if (!n.traded)
      btn(
        'supply',
        reason ? L('补给 · ', 'Supplies · ') + reason : L('修补船只     −10 银', 'Repair ship     −10 silver'),
        184,
        () => action('supply'),
        reason ? 5 : 2,
      );
    else label(L('已完成补给', 'Supplies aboard'), 184, jade, 15, 0, w, 0.5, 44);
    label(
      L('一次补给最多修复 30 点船体、35% 船帆', 'One repair restores up to 30 hull and 35% sails'),
      232,
      mist,
      13,
      0,
      w,
      0.5,
    );
    ui.block(x + 16, y + 271 * scale, w, 1, edge, 0);
    label(
      confirm
        ? L('对方会还击。再次点按确认，或告别离开。', 'They will return fire. Confirm or leave peacefully.')
        : L('劫掠会开战，抵港时声望 −2', 'A raid starts a fight and costs 2 standing on arrival'),
      284,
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
      339,
      () => {
        if (confirm) return action('raid');
        a.raidPrompt = { epoch: a.epoch, ship: n.index };
      },
      confirm ? 3 : 0,
      0,
      half,
      46,
    );
    btn('farewell', L('告别 · 继续航行', 'Resume sailing'), 339, back, 2, half + 8, half, 46);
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
  const top = redirect ? 108 : 174,
    bottom = height - 111;
  const rows = Math.max(1, Math.floor((bottom - top) / 45)) * (redirect ? 2 : 1);
  const step = (bottom - top) / (redirect ? rows / 2 : rows);
  const pages = Math.max(1, Math.ceil(list.length / rows)),
    page = Math.min(a.list, pages - 1);
  const visible = list.slice(rows * page, rows * (page + 1));
  label(redirect ? L('改换目的港', 'Change port') : L('海上瞭望', 'Lookout'), 12, gold, 23, 0, half, 0, 31);
  label(
    redirect ? L('原定 ', 'Bound for ') + wds.ports[a.dest] : L('目标 ', 'Target ') + chartName(a, heading),
    16,
    jade,
    14,
    half + 8,
    half,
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
    label(hint[selected], 45);
    const pick = (id, t, dy, left = 0, len = w, h = 44) => {
      const head = Math.atan2(t.x - q.x, q.z - t.z) - q.yaw;
      const arrow = bearings[((Math.round((head * 4) / Math.PI) % 8) + 8) % 8];
      const style = heading === t ? 1 : t.enemy ? 3 : t.merchant || t === v.goal ? 0 : 2;
      const name = chartName(a, t),
        range = distance(t) + ' m';
      if (id.startsWith('mark'))
        return btn(id, arrow + '  ' + name + '  ' + range, dy, () => a.choose(t), style, left, len, h);
      const benefit = t.patrol ? '' : L(['加速', '修帆', '45 银', '修船'], ['Boost', 'Sails', '45 S', 'Hull'])[t.kind];
      btn(id, benefit ? name + ' · ' + benefit : name, dy, () => a.choose(t), style, left, len, h, w < 307 ? 13 : 15);
      const accent = style === 1 ? 0x422d16 : ivory;
      label(arrow, dy, accent, 20, 9, 27, 0.5, h);
      label(range, dy, accent, 14, w - 71, 60, 1, h);
    };
    pick('markPort', v.goal, 76, 0, a.survey ? half : w);
    if (a.survey) pick('markSurvey', a.survey, 76, half + 8, half);
    const cell = (w - 15) / 4;
    filters.forEach(([key, title, entries], i) => {
      btn(
        'filter' + key,
        title + ' ' + entries.length,
        128,
        () => {
          a.filterEpoch = a.epoch;
          a.signalFilter = i;
          a.list = 0;
        },
        selected === i ? 1 : 0,
        i * (cell + 5),
        cell,
        38,
        14,
      );
    });
    visible.forEach((t, i) => pick('signal' + i, t, top + i * step, 0, w, step - 6));
    if (!visible.length)
      label(L('此类目标已全部处理', 'No remaining targets in this group'), (top + bottom) / 2 - 12, mist, 15, 0, w, 0.5);
  }
  if (pages > 1) {
    const turn = (d) => {
      a.list = (page + d + pages) % pages;
    };
    btn('signalsPrev', L('‹ 上页', '‹ Prev'), bottom + 3, () => turn(-1), 0, 0, 84, 39);
    label(page + 1 + '  /  ' + pages, bottom + 10, ivory, 15, 84, w - 168, 0.5);
    btn('signalsNext', L('下页 ›', 'Next ›'), bottom + 3, () => turn(1), 0, w - 84, 84, 39);
  }
  btn('closeHelm', L('继续掌舵', 'Resume'), height - 58, back, 0, 0, redirect ? w : half);
  if (!redirect)
    btn(
      'redirect',
      L('更改目的港', 'Change port'),
      height - 58,
      () => {
        a.list = 0;
        a.go('redirect');
      },
      2,
      half + 8,
      half,
    );
}
