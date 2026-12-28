import { charter } from './sim/traffic.mjs';
import { position, distanceNM, strength, stance, fleetCapacity } from './sim/world.mjs';
import { ports } from './sim/routes.mjs';
import { sails, speedReport, equipSail, buySail, sailUnlocked } from './sim/sailing.mjs';
import { describeFind } from './sim/discoveries.mjs';
import { gold, ivory, mist, jade, red } from './ink.mjs';

const signed = (n) => (n >= 0 ? '+' : '') + n.toFixed(2);
export function paintFolio({ a, L, w, btn, line, pick, mut, len, B, u, y, sideMap }) {
  const c = a.c,
    lang = c.lang,
    idx = lang === 'zh' ? 0 : 1;
  if (a.page === 'sailcloth') {
    const i = a.keel,
      k = a.canvasId,
      s = sails[k],
      r = speedReport(c, i, k);
    const owned = c.rig.plans[k],
      fitted = c.rig.fitted[i] === k;
    pick('cloth', s.name[idx], k, sails.length, (n) => (a.canvasId = n), 66);
    line(w.ships[i] + L('  ·  龙骨 ', '  ·  Keel ') + r.base.toFixed(2) + ' m/s', 120, 17, gold);
    line(s.detail[idx], 151, 15, ivory);
    line(
      L('帆装 ', 'Sail ') +
        signed(r.sail) +
        L('   改舱 ', '   Fit ') +
        signed(r.fit) +
        L('   货载 ', '   Load ') +
        signed(r.topSpeed - r.empty),
      182,
      15,
      mist,
    );
    line(
      L('载重线  ', 'Load line  ') +
        r.weight.toFixed(2) +
        ' / ' +
        r.loadLine.toFixed(2) +
        L(' 吨   ·   水线 +', ' t   ·   Draft +') +
        Math.round(r.draft * 100) +
        L(' 厘米', ' cm'),
      214,
      15,
      jade,
    );
    B(u, y + 248, len, 6, 0x16394a);
    if (r.load) B(u, y + 248, len * r.load, 6, r.load > 0.8 ? gold : jade);
    line(
      L('预计航速  ', 'Rated  ') +
        r.topSpeed.toFixed(2) +
        ' m/s   ' +
        (fitted ? L('现用', 'Fitted') : '(' + signed(r.change) + ')'),
      269,
      21,
      ivory,
      31,
      true,
    );
    line(L('未计风向、船长和同行加成', 'Before wind, captain & partner bonuses'), 306, 14, mist);
    const tip = owned
      ? L('已掌握图纸 · 全船队免费换装', 'Known plan · Free refits for all ships')
      : s.unlock[idx] + '   /   ' + s.price + L(' 银购图', ' S plan');
    line(tip, 335, 15, gold);
    btn(
      'tailor',
      fitted ? L('正在使用', 'In use') : owned ? L('换装', 'Fit sail') : L('购图并换装', 'Buy plan & fit'),
      371,
      () => {
        if (fitted) return;
        if (!owned && !buySail(c, k))
          return a.inform(sailUnlocked(c, k) ? L('银币不足', 'Need more silver') : s.unlock[idx]);
        mut(equipSail(c, i, k), s.name[idx] + L(' · 换装完成', ' · Fitted'));
      },
      fitted ? 0 : 1,
    );
  } else if (a.page === 'fleets') {
    const world = c.world,
      all = [...world.fleets, ...world.pirates],
      h = all[a.house],
      p = h.pirate;
    const destination = h.port === h.to ? (h.port >= 4 ? h.port ^ 1 : (h.port + 1) % 4) : h.to;
    sideMap(h.port, destination, h);
    pick('house', h[lang] + '   ' + (a.house + 1) + ' / ' + all.length, a.house, all.length, (i) => (a.house = i), 66);
    line(
      (p ? L('海盗', 'Pirate') : L('商团', 'Company')) +
        L('   ·   战力 ', '   ·   Power ') +
        strength(h) +
        L('   ·   第 ', '   ·   Day ') +
        world.day +
        L(' 天', ''),
      116,
      16,
      p ? red : jade,
    );
    const course =
      h.port === h.to
        ? w.ports[h.port] + L('  ·  在港整备', '  ·  In port')
        : w.ports[h.port] + '  →  ' + w.ports[h.to] + '   ' + Math.floor(100 * h.progress) + '%';
    line(course, 145, 16, ivory);
    if (p) {
      line(
        L('距泉州约 ', 'From Quanzhou · ') + Math.round(distanceNM(ports[0], position(h))) + L(' 海里', ' nm'),
        178,
        16,
        gold,
      );
      line(
        h.disabled
          ? L('重整中，', 'Regroups in ') + h.disabled + L(' 天后出航', ' days')
          : L('巡弋中 · 离出生港越远，火力越强', 'On patrol · Power rises farther from home'),
        207,
        15,
        mist,
      );
      line(L('海图红旗为海盗，蓝旗为商团。', 'Red flags are pirates. Blue flags trade.'), 238, 14, mist);
      line(L('选择护航线，可截击沿途的海盗。', 'Take an escort route to fight a patrol.'), 267, 15, jade);
      line(
        L('击退后有八天休整期，另得战力两倍悬赏。', 'Win twice its power in silver and 8 days of respite.'),
        296,
        14,
        gold,
      );
    } else {
      line(h.line.map((i) => w.ships[i]).join(' · ') + '   +' + h.level, 174, 15, gold);
      line(
        h.gold +
          L(' 银    货舱 ', ' S    Hold ') +
          h.cargo.reduce((n, x) => n + x, 0) +
          ' / ' +
          fleetCapacity(h) +
          L('    胜负 ', '    W/L ') +
          h.wins +
          ' / ' +
          h.losses,
        202,
        15,
        ivory,
      );
      const other = world.fleets.filter((x) => x !== h);
      for (let j = 0; j < 2; j++) {
        const labels = other.slice(j * 2, j * 2 + 2).map((x) => {
          const val = world.relations[h.id][x.id];
          return (
            x[lang] +
            ' ' +
            { ally: L('盟', 'Ally'), neutral: '', enemy: L('敌', 'War') }[stance(val)] +
            (val > 0 ? '+' : '') +
            val
          );
        });
        line(labels.join('   /   '), 230 + j * 25, 14, mist);
      }
      line(
        L('盟友在航线两端活动时，每件特产运费 +4 银', 'Ally on either end · +4 S per local crate on trade runs'),
        284,
        14,
        jade,
      );
      const ally = stance(h.affinity) === 'ally';
      btn(
        'charter',
        ally ? L('已签互助约', 'Under contract') : L('资助商团 · 48 银签约', 'Finance ally · 48 S'),
        317,
        () => {
          if (!ally) mut(charter(c, h.id), h[lang] + L(' · 缔结互助', ' · Ally'));
        },
        ally ? 2 : 1,
      );
    }
    btn('dispatches', L('翻阅海上快报   ›', 'Read dispatches   ›'), 371, () => a.go('bulletins'), 2);
  } else if (a.page === 'bulletins') {
    const news = c.world.news.slice().reverse(),
      pages = Math.max(1, Math.ceil(news.length / 6));
    pick(
      'issue',
      L('第 ', 'Day ') + c.world.day + L(' 天   ', '   ') + (a.bulletin + 1) + ' / ' + pages,
      a.bulletin,
      pages,
      (i) => (a.bulletin = i),
      67,
    );
    if (!news.length) {
      line(L('五家商团今晨同从泉州起步。', 'Five houses start together in Quanzhou.'), 135, 16, gold);
      line(L('一艘单桅船、165 银。出航后再来看。', 'One sloop and 165 silver. Return after sailing.'), 172, 15, ivory);
    }
    news.slice(6 * a.bulletin, 6 * a.bulletin + 6).forEach((s, n) => {
      line('D' + s.day + '  ·  ' + s[lang], 125 + n * 45, 15, n % 2 ? ivory : jade, 34);
    });
  } else {
    const found = c.discoveries.found,
      k = a.findIndex,
      seen = found[k],
      d = describeFind(k, lang);
    pick('record', seen ? d.name : L('尚未发现', 'Undiscovered'), k, found.length, (i) => (a.findIndex = i), 68);
    line(d.area + '   /   ' + d.kind, 132, 18, gold);
    line(
      seen ? d.story : L('途经不同海域时，留意海面与海岸的线索。', 'Watch the sea and coast on each passage.'),
      175,
      15,
      ivory,
    );
    line(
      seen ? d.treasure : L('出航后点击发现提示，抵港后收入图鉴。', 'Tap an encounter, then reach port to record it.'),
      210,
      15,
      jade,
    );
    line(L('已记载  ', 'Recorded  ') + found.filter(Boolean).length + ' / ' + found.length, 254, 16, mist);
    const offset = Math.floor(k / 16) * 16;
    const jump = (direction) => () => {
      a.findIndex = 16 * ((offset / 16 + direction + Math.ceil(found.length / 16)) % Math.ceil(found.length / 16));
    };
    btn('foliosPrev', '‹', 246, jump(-1), 0, len - 90, 41, 40, 21);
    btn('foliosNext', '›', 246, jump(1), 0, len - 43, 41, 40, 21);
    for (let n = offset; n < Math.min(offset + 16, found.length); n++) {
      const gap = len / 8;
      btn(
        'find' + n,
        String(n + 1),
        294 + Math.floor((n - offset) / 8) * 53,
        () => (a.findIndex = n),
        n === k ? 1 : found[n] ? 2 : 0,
        (n % 8) * gap,
        gap - 3,
        44,
        15,
      );
    }
  }
}
