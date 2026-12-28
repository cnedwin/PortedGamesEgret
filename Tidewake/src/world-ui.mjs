import { culture } from './sim/cultures.mjs';
import { completed, guide, guideSkill, localRefit, plans, regionOf, unlocked, yardTypes } from './sim/overseas.mjs';
import { quote } from './sim/career.mjs';
import { gold, ivory, jade, mist } from './ink.mjs';
import { route } from './sim/routes.mjs';
export function worldDesk({ a, L, w, btn, line, pick, len, u, y, sideMap, T, P }) {
  const c = a.c,
    p = a.place,
    k = regionOf(p),
    local = culture(p, c.lang),
    s = c.seas;
  const goTo = (id) => {
    a.place = id;
    a.receipt = '';
    a.go('region');
  };
  const sail = (id) => {
    if (id === c.port) return a.go('home');
    a.dest = id;
    a.go('chart');
  };
  const half = (len - 8) / 2;
  if (a.page === 'globe') {
    const selected = p === c.port ? p ^ 1 : p;
    sideMap(c.port, selected);
    line(
      L('已泊靠 ', 'Visited ') +
        c.reputation.filter(Boolean).length +
        '/28    ·    ' +
        L('双港船图 ', 'Plans ') +
        completed(c) +
        '/12    ·    ' +
        L('悬赏 ', 'Bounties ') +
        s.trophies.filter(Boolean).length +
        '/12',
      65,
      15,
      gold,
    );
    for (let i = 0; i < 4; i++)
      btn(
        'homePort' + i,
        w.ports[i],
        98,
        () => sail(i),
        i === c.port ? 2 : 0,
        (i * (len + 6)) / 4,
        (len + 6) / 4 - 6,
        40,
        15,
      );
    for (let j = 0; j < 12; j++) {
      const id = 4 + j * 2,
        r = culture(id, c.lang);
      const marker = unlocked(c, j) ? '✓ ' : s.stories[j * 2] || s.stories[j * 2 + 1] ? '◐ ' : '';
      btn(
        'area' + j,
        marker + r.region,
        148 + Math.floor(j / 2) * 46,
        () => {
          const target = k === j ? p : !s.stories[2 * j] || s.stories[2 * j + 1] ? id : id + 1;
          goTo(target);
        },
        k === j ? 1 : unlocked(c, j) ? 2 : 0,
        (j % 2) * (half + 8),
        half,
        41,
        15,
      );
    }
    return;
  }
  const mate = p ^ 1,
    here = p === c.port,
    d = here ? mate : p;
  sideMap(c.port, d);
  const n = yardTypes[k],
    owned = c.owned.includes(n),
    can = unlocked(c, k),
    fitted = s.refits[n] === k;
  const flags = s.stories[p - 4],
    hired = s.hire === p;
  pick(
    'region',
    local.region,
    k,
    12,
    (r) => {
      a.place = 4 + 2 * r;
      a.receipt = '';
    },
    63,
  );
  for (const id of [4 + k * 2, 5 + k * 2])
    btn(
      'port' + id,
      (s.stories[id - 4] ? '✓  ' : '') + w.ports[id],
      111,
      () => {
        a.place = id;
        a.receipt = '';
      },
      id === p ? 2 : 0,
      (id % 2) * (half + 8),
      half,
      38,
      16,
    );
  P(p + 4, u, y + 158, 88);
  const txt = (str, dy, sz, col) => T(str, u + 99, y + dy, len - 100, 22, sz, col, 0, true);
  txt(local.name + '  /  ' + local.job, 158, 17, gold);
  txt(local.goods + '  ' + quote(c, p, p) + L(' 银  ·  ', ' S  ·  ') + local.wonder, 181, 14, ivory);
  txt(
    (s.trophies[k] ? '✓ ' : '') +
      local.pirate +
      '  ·  ' +
      (s.charts[p - 4] ? L('已登岸', 'Surveyed') : L('护航悬赏', 'Escort bounty')),
    203,
    14,
    mist,
  );
  txt(guideSkill(p, c.lang), 225, 14, jade);
  line(
    here && a.receipt
      ? a.receipt
      : flags & 1
        ? L('商约已签 · 从本港送货，每件多得 5 银', 'Trade pact · +5 S per local lot shipped')
        : local.headline,
    249,
    15,
    ivory,
  );
  const bonus = plans[k]
    .map((v, i) =>
      v
        ? (v > 0 ? '+' : '') +
          v +
          [L('%航速', '% speed'), L('%舵效', '% helm'), L('耐久', ' hull'), L('火力', ' power'), L('射程', ' range')][i]
        : '',
    )
    .filter(Boolean)
    .join(' ');
  line(local.ship + '  /  ' + w.ships[n] + '  ·  ' + bonus, 276, 14, gold);
  btn(
    'guide',
    hired ? L('向导离队', 'Stand down') : flags & 2 ? L('任命向导', 'Appoint guide') : L('抵港结识向导', 'Meet on arrival'),
    309,
    () => {
      if (!guide(c, p)) return a.inform(L('抵港后选择第二封回信，邀请向导入队', 'Pick the second reply in port to recruit'));
      a.save(hired ? L('向导已离队', 'Guide relieved') : local.name + ' · ' + guideSkill(p, c.lang));
    },
    hired ? 2 : 0,
    0,
    half,
    43,
    15,
  );
  btn(
    'refitLocal',
    fitted
      ? L('恢复原船型', 'Restore hull')
      : !can
        ? L('双港解锁船图', 'Visit both ports')
        : !owned
          ? L('缺少龙骨', 'Keel needed')
          : L('套用船图', 'Fit plan'),
    309,
    () => {
      if (!can) return a.inform(L('抵达两港并回复来信，即可解锁', 'Reply at both ports to earn the plan'));
      if (!owned) {
        a.go('yard');
        a.keel = n;
        return;
      }
      if (localRefit(c, k)) a.save(fitted ? w.ships[n] : local.ship + '  ·  ' + bonus);
    },
    can && !fitted ? 2 : 0,
    half + 8,
    half,
    43,
    15,
  );
  btn('regions', L('全部航区', 'All seas'), 366, () => a.go('globe'), 0, 0, len * 0.32, 53, 15);
  btn(
    'plot',
    L('前往 ', 'Plot ') + w.ports[d] + '   ' + route(c.port, d).nm + L(' 海里', ' nm'),
    366,
    () => sail(d),
    1,
    len * 0.32 + 8,
    len * 0.68 - 8,
    53,
    16,
  );
}
