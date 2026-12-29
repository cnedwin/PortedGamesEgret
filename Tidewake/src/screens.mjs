import { paintHelm, radar, chartName } from './helm-ui.mjs';
import { worldDesk } from './world-ui.mjs';
import { extraFreight, vesselName } from './sim/overseas.mjs';
import { windGauge, allLegs, legNumber } from './sim/regatta.mjs';
import { paintFolio } from './ports-ui.mjs';
import { pirateRisk } from './sim/world.mjs';
import { speedReport, cargoWeights } from './sim/sailing.mjs';
import { underwriting } from './sim/traffic.mjs';
import { describeFind } from './sim/discoveries.mjs';
import { makePassage, bearings } from './sim/passage.mjs';
import { canCommand, finalOpen, legacyLine, finalLetter, islandReward, seals, shipOrders } from './sim/legacy.mjs';
import { paintShore } from './shore-ui.mjs';
import { talentText, surveyRadius, surveySail } from './sim/talents.mjs';
import { nextGoal, eligibleAway, sendAway, promoteTalent } from './sim/training.mjs';
import { storyLine, storyProgress, letter, errand, reopenStory } from './sim/tales.mjs';
import { gold, ivory, mist, jade, red } from './ink.mjs';
import {
  tonnage,
  capacity,
  occupied,
  quote,
  exchange,
  buildable,
  build,
  promote,
  drydock,
  invest,
  hire,
  assign,
  refit,
  price,
  berth,
  requirements,
  favour,
  station,
  home,
  power,
  hulls,
} from './sim/career.mjs';
import { aim, hullStats } from './sim/naval.mjs';
import { words } from './i18n.mjs';
export function paint(ui, a, screen) {
  ui.begin();
  const { text: T, block: B, button: K, portrait: P } = ui;
  const c = a.c,
    s = screen.safe ?? screen,
    W = s.width,
    H = s.height,
    X = s.x || 0,
    Y = s.y || 0;
  const zh = c.lang === 'zh',
    w = words(c.lang),
    L = (cn, en) => (zh ? cn : en);
  const climate = {
    fair: L('晴', 'Fair'),
    rain: L('暴雨', 'Rain'),
    spout: L('水龙卷', 'Spout'),
    typhoon: L('台风', 'Typhoon'),
  };
  const page = a.page,
    wide = W >= 660 && W >= H * 1.12,
    port = c.port,
    dest = a.dest,
    f = c.line[0],
    ship = c.fleet[f];
  const shipName = (i) => vesselName(c, i, w.ships);
  const to = (k) => () => a.go(k),
    mut = (ok, message) => a.save(ok ? message : L('条件不足，或货舱已满', 'Check funds, cargo or requirements'));
  const arrow = (id, value, n, fn) => [() => fn((value + n - 1) % n), () => fn((value + 1) % n)];
  function card(x, y, width, height) {
    B(x, y, width, height);
    B(x + 16, y + 1, Math.min(76, width * 0.5), 2, gold, 1);
  }
  const center = (v, x, y, width, height, size = 16, col = ivory, b = false) => T(v, x, y, width, height, size, col, 0.5, b);
  const notice = () => {
    if (a.notice) {
      const m = Math.min(W - 12, 420);
      const base =
        Y +
        (page === 'sea' && a.v.roam
          ? wide
            ? 217
            : 310
          : page === 'sea' && a.spotted >= 0
            ? wide
              ? 175
              : 274
            : page === 'sea' || page === 'duel'
              ? wide
                ? 121
                : 213
              : 5);
      B(X + (W - m) / 2, base, m, 38);
      center(a.notice, X + (W - m) / 2 + 6, base + 1, m - 12, 36, 14, jade, true);
    }
  };
  function harbor() {
    const initial = page === 'home',
      width = wide ? Math.min(424, W * 0.405) : Math.min(W - 18, 460);
    const target = Math.max(38, Math.ceil(44 / (screen.scale || 1)));
    const compact = initial && wide && (target > 46 || H < 520);
    const height = initial ? (wide ? 484 : 365 + (target - 38) * 5) : 490;
    const x = wide ? X + 18 : X + (W - width) / 2,
      y = wide ? Y + (H - height) / 2 : Y + H - height - 10;
    const u = x + 18,
      len = width - 36,
      half = (len - 10) / 2;
    const btn = (k, t, dy, fn, style = 0, left = 0, bw = len, h = 42, size = 16) =>
      K(k, t, u + left, y + dy, bw, h, fn, style, '', size);
    const pair = (id, l, r, dy, fl, fr, style = 0, size = 16) => {
      const h = initial ? Math.max(42, target) : 42;
      btn(id + 'L', l, dy, fl, 0, 0, half, h, size);
      btn(id + 'R', r, dy, fr, style, half + 10, half, h, size);
    };
    const line = (v, dy, size = 15, col = ivory, h = 25, b = false) => T(v, u, y + dy, len, h, size, col, 0, b);
    const pick = (key, title, value, count, set, yy) => {
      const [l, r] = arrow(key, value, count, set);
      btn(key + 'Prev', '‹', yy, l, 0, 0, 45, 44, 24);
      btn(key + 'Next', '›', yy, r, 0, len - 45, 45, 44, 24);
      center(title, u + 48, y + yy, len - 96, 44, 19, ivory, true);
    };
    const go = to('home');
    const l = c.legacy,
      language = zh ? 0 : 1;
    if (['captains', 'training', 'crew'].includes(page)) {
      if (a.person === 0) ui.prepareFaces();
      else ui.prepareCompanions();
    }
    if (page === 'lookout') {
      const x = X + W / 2,
        target = Math.max(48, Math.ceil(44 / (screen.scale || 1))),
        side = Math.max(54, target),
        y = Y + H - target - 14;
      const font = Math.max(15, Math.ceil(12 / (screen.scale || 1)));
      const halfReturn = Math.max(59, Math.ceil(font * 3.66));
      const labelX = W >= 780 ? X + 14 : x - 115,
        labelY = W >= 780 ? y + (target - 38) / 2 : y - 48;
      B(labelX, labelY, 230, 38);
      center(w.ports[port], labelX + 4, labelY, 222, 38, Math.max(19, font), gold, true);
      const pan = (step) => () => {
        a.look += step;
        a.dirty = true;
      };
      if (a.look > -1) K('panLeft', '‹', x - halfReturn - 8 - side, y, side, target, pan(-1), 0, '', 28);
      if (a.look < 1) K('panRight', '›', x + halfReturn + 8, y, side, target, pan(1), 0, '', 28);
      const heightLabel = a.panorama ? L('↓ 码头近景', '↓ Quayside') : L('↑ 港城全景', '↑ City view');
      K(
        'changeHeight',
        heightLabel,
        X + 14,
        Y + 14,
        Math.max(134, font * 7),
        target,
        () => {
          a.panorama = !a.panorama;
          a.dirty = true;
        },
        0,
        '',
        Math.max(16, font),
      );
      K('close', L('返回船上', 'Back aboard'), x - halfReturn, y, halfReturn * 2, target, go, 1, '', font);
      return;
    }
    if (initial) {
      if (wide) B(0, 0, screen.width * 0.49, screen.height, 'wash', 0);
      else B(0, y - 56, screen.width, screen.height - y + 56, 'fade', 0);
      // Keep the entire city side of the screen open. On short landscape
      // screens the fleet link joins the footer and frees a row for touch.
      const foot = wide ? Y + H - target - 11 : Y + 9;
      const primary = Math.max(46, target),
        second = Math.max(40, target);
      const gap = compact ? 5 : 6;
      // Browser toolbars can leave less than 300 CSS px of height. Use
      // the free sea margin for the secondary links instead of squeezing
      // the title and the quest clue into the top few pixels.
      const rail = compact && H < 5 * target + 151;
      const railWidth = 2 * target + 8;
      const railX = X + W - 9 - railWidth;
      const stride = (H - 20 - target) / 4;
      const row1 = compact
        ? (rail ? foot + target + gap : foot) - y - primary - second - 2 * Math.max(42, target) - 4 * gap
        : 155 + (wide ? 74 : 0) + target - 38;
      const row2 = row1 + primary + gap,
        row3 = row2 + second + gap;
      const row4 = row3 + Math.max(42, target) + gap;
      const type = compact ? Math.ceil(12.5 / (screen.scale || 1)) : 16;
      const small = Math.max(14, Math.ceil(12 / (screen.scale || 1)));
      const chapter = c.tales.ending
        ? L('卷二   /   四海归帆', 'BOOK II    /    The homecoming')
        : L('卷一   /   双灯疑云', 'BOOK I    /    The twin lights');
      const title = L('航海世家', 'House of Sails');
      const lineInfo = w.ports[port] + '  ·  ' + shipName(f) + '  /  ' + c.gold + L(' 银', ' S');
      if (compact) {
        const room = y + row1 - Y - 6,
          unit = Math.min(31, room / 4.8);
        const top = Y + (room - unit * 4.8) / 2;
        T(title, u, top, len, unit * 1.8, unit * 1.48, ivory, 0, true);
        T(chapter, u, top + unit * 1.8, len, unit, type, gold, 0, true);
        T(storyLine(c, c.lang), u, top + unit * 2.8, len, unit, type, ivory, 0, true);
        T(lineInfo, u, top + unit * 3.8, len, unit, type, jade, 0, true);
      } else {
        const j = wide ? 74 : 0;
        T(zh ? 'H O U S E   O F   S A I L S' : '航  海  世  家', u, y + 3, len, 24, 14, gold, 0, true);
        T(title, u - 2, y + 26, len, wide ? 81 : 56, wide ? 62 : 44, ivory, 0, true);
        if (wide) {
          B(u, y + 123, 54, 2, gold, 1);
          T(chapter, u, y + 128, len, 30, 18, gold, 0, true);
        }
        line(storyLine(c, c.lang), 85 + j, 16, ivory, 29);
        T(lineInfo, u, y + 117 + j, len - 100, 27, 15, jade, 0, true);
      }
      const fleetX = rail ? railX : compact ? X + 291 : u + len - 94;
      K(
        'fleets',
        L('海上势力', 'Fleets'),
        fleetX,
        rail ? foot - stride : compact ? foot : y + 110 + (wide ? 74 : 0),
        rail ? railWidth : compact ? 122 : 94,
        target,
        to('fleets'),
        2,
        '',
        compact ? type : 14,
      );
      btn('roam', L('自由远航', 'Open sea'), row1, a.roam, 1, 0, half, primary, Math.max(18, type));
      btn('chart', L('展开海图', 'Set course'), row1, to('chart'), 2, half + 10, half, primary, Math.max(17, type));
      btn('globe', L('环球志', 'World'), row2, to('globe'), 2, 0, half, second, type);
      btn(
        'legacy',
        finalOpen(c) ? L('决战黑帆', 'Black Sail') : L('四岛远征', 'Expedition'),
        row2,
        to('legacy'),
        finalOpen(c) ? 3 : 2,
        half + 10,
        half,
        second,
        type,
      );
      pair('port', L('贸易行', 'Market'), L('船坞', 'Shipyard'), row3, to('market'), to('yard'), 0, type);
      const readyId = c.xp.findIndex((xp, id) => xp >= 0 && nextGoal(c, id)?.ready);
      const rosterLabel =
        readyId < 0 ? L('船员志', 'Crew') : L('船员志 · ', 'Crew · ') + w.names[readyId] + L('可提升', ' ↑');
      pair(
        'log',
        rosterLabel,
        L('改装与驻舱', 'Outfit'),
        row4,
        () => {
          if (readyId >= 0) a.person = readyId;
          a.go('crew');
        },
        to('fit'),
        0,
        type,
      );
      K(
        'captains',
        l.signed ? L('船长 ', 'Capt. ') + w.names[l.captain] : L('选择船长', 'Captain'),
        rail ? railX : X + 123,
        rail ? foot - 2 * stride : foot,
        rail ? railWidth : wide ? 160 : Math.min(W - 270, 148),
        target,
        to('captains'),
        l.signed ? 0 : 2,
        '',
        small,
      );
      K(
        'journal',
        L('航海志', 'Logbook'),
        rail ? railX : X + 12,
        rail ? foot - 3 * stride : foot,
        rail ? railWidth : 103,
        target,
        to('journal'),
        0,
        '',
        small,
      );
      K(
        'locale',
        zh ? 'EN' : '中文',
        X + W - Math.max(66, target) - Math.max(57, target) - 17,
        Y + 9,
        Math.max(57, target),
        target,
        () => {
          c.lang = zh ? 'en' : 'zh';
          a.save();
        },
        0,
        '',
        small,
      );

      const lookoutWidth = rail ? railWidth : Math.max(85, target);
      K(
        'lookout',
        L('观港', 'Harbour'),
        rail ? railX : wide ? X + W - 10 - lookoutWidth : u + len - lookoutWidth,
        wide ? foot : y - 8 - target,
        lookoutWidth,
        target,
        to('lookout'),
        0,
        '',
        small,
      );
      K(
        'sound',
        c.sound ? L('有声', 'Sound') : L('静音', 'Muted'),
        X + W - 9 - Math.max(66, target),
        Y + 9,
        Math.max(66, target),
        target,
        a.toggleSound,
        0,
        '',
        compact ? small : 13,
      );
      return;
    }
    card(x, y, width, height);
    const headings = {
      globe: L('环球志', 'World atlas'),
      region: L('双港来信', 'Port letters'),
      times: L('快船榜', 'Fastest runs'),
      fleets: L('海上势力', 'Fleets'),
      bulletins: L('海上快报', 'Dispatches'),
      records: L('发现录', 'Discoveries'),
      sailcloth: L('帆装', 'Rigging'),
      captains: L('船长人选', 'Captain'),
      legacy: L('四岛远征', 'Four islands'),
      epilogue: L('四海归帆', 'Homecoming'),
      training: L('个人修习', 'Mastery'),
      chart: L('航海图', 'Passage'),
      market: L('贸易行', 'Market'),
      crew: L('船员志', 'Crew'),
      yard: L('造船所', 'Shipyard'),
      fit: L('甲板与船舱', 'Fittings'),
      journal: L('航海志', 'Logbook'),
      result: L('港口来信', 'Letters ashore'),
    };
    line(headings[page], 13, 26, gold, 38, true);
    if (page === 'chart' && !c.legacy.signed)
      btn('chooseCaptain', L('首航沈砚 · 免费改签 ›', 'Shen · Choose free ›'), 8, to('captains'), 2, len - 162, 162, 42, 14);
    else T(w.ports[port] + '   /   ' + c.gold + ' ' + L('银', 'S'), u + len - 142, y + 17, 142, 29, 14, mist, 1);
    B(u, y + 57, len, 1, 0x547375, 0);
    if (page === 'captains' && a.signFrom === 'chart') btn('close', L('返回海图', 'Back to chart'), 431, to('chart'));
    else if (page === 'training') btn('backCrew', L('返回船员志', 'Back to crew'), 431, to('crew'));
    else if (page === 'sailcloth')
      btn('close', L('返回船坞', 'Shipyard'), 431, () => {
        a.pageBeforeRig = true;
        a.go('yard');
      });
    else if (page === 'bulletins') btn('close', L('返回海上势力', 'Fleets'), 431, to('fleets'));
    else if (page === 'records' || page === 'times') btn('close', L('返回航海志', 'Logbook'), 431, to('journal'));
    else if (page === 'chart') {
      btn('close', L('返回港口', 'Back to port'), 431, go, 0, 0, half);
      btn('worldChart', L('环球选港', 'World atlas'), 431, to('globe'), 2, half + 10, half);
    } else if (page !== 'result') btn('close', L('返回港口', 'Back to port'), 431, go);
    function sideMap(from, to, h) {
      const side = wide ? Math.min(H - 36, W - width - 62) : Math.min(W - 20, H - height - 27);
      if (side <= 100) return;
      const ox = wide ? X + width + 28 + (W - width - 46 - side) / 2 : X + (W - side) / 2,
        oy = wide ? Y + (H - side) / 2 : Y + 8;
      const overview = page === 'globe';
      const widthOnMap = overview && !wide ? Math.max(side, Math.min(W - 20, (side - 96) * 2)) : side;
      const offset = (side - widthOnMap) * 0.5;
      ui.atlasView.draw(
        ui,
        ox + offset,
        oy + offset,
        widthOnMap,
        from,
        to,
        null,
        w.ports,
        h
          ? null
          : (id) => {
              if (overview && id >= 4) {
                a.place = id;
                a.go('region');
              } else if (id !== c.port) {
                a.dest = id;
                a.go('chart');
              }
            },
        c.world,
        h,
        overview,
      );
    }
    if (page === 'globe' || page === 'region') worldDesk({ a, L, w, btn, line, pick, len, u, y, sideMap, T, P });
    else if (page === 'times') {
      const races = allLegs
        .map(([p, d], id) => ({ p, d, id, r: c.times[id] }))
        .sort(
          (a, b) =>
            Number(!!b.r.best) - Number(!!a.r.best) ||
            Number(b.p === port || b.d === port) - Number(a.p === port || a.d === port),
        );
      const golds = c.times.filter((t) => t.stars === 3).length;
      line(
        L('金帆   ', 'Gold sails   ') +
          golds +
          ' / ' +
          allLegs.length +
          '   ·   ' +
          (golds === allLegs.length
            ? L('环球飞帆王', 'Master of the seas')
            : L('三次借风成功获金帆', 'Three trims earn gold')),
        69,
        16,
        gold,
      );
      const last = Math.ceil(races.length / 6),
        offset = a.racePage * 6;
      btn('racePrev', '‹', 90, () => (a.racePage = (a.racePage + last - 1) % last), 0, 0, 40, 40, 20);
      btn('raceNext', '›', 90, () => (a.racePage = (a.racePage + 1) % last), 0, len - 40, 40, 40, 20);
      center(
        a.racePage + 1 + ' / ' + last + L('   带本港特产通商，往返共榜', '   Carry local goods to race'),
        u + 44,
        y + 90,
        len - 88,
        40,
        14,
        mist,
      );
      races.slice(offset, offset + 6).forEach(({ p, d, id, r }, i) => {
        const time = r.best ? (r.best / 100).toFixed(2) + ' s' : '—',
          here = p === port || d === port;
        btn(
          'recordLeg' + id,
          w.ports[p] +
            ' ↔ ' +
            w.ports[d] +
            '    ' +
            time +
            '   ' +
            ('◆'.repeat(r.stars) + '◇'.repeat(3 - r.stars)) +
            (here ? '   ›' : ''),
          137 + i * 47,
          () => {
            if (!here) return a.inform(L('先抵达其中一港', 'Sail to either port first'));
            a.route = 0;
            a.dest = port === p ? d : p;
            a.go(c.cargo[port] ? 'chart' : 'market');
          },
          r.stars === 3 ? 1 : here ? 2 : 0,
          0,
          len,
          41,
          15,
        );
      });
      return;
    }
    if (['fleets', 'bulletins', 'sailcloth', 'records'].includes(page)) {
      paintFolio({ a, L, w, btn, line, pick, mut, len, B, u, y, sideMap });
      return;
    }
    if (page === 'captains') {
      const id = a.person,
        can = canCommand(c, id),
        skill = talentText(id, c.lang, c.training.rank[id]);
      pick('lead', w.names[id] + '   ' + (id + 1) + ' / 8', id, 8, (i) => (a.person = i), 68);
      P(id, u, y + 124, 113);
      T(L('招募港 · ', 'Recruit in ') + w.ports[home[id]], u + 127, y + 125, len - 128, 33, 20, gold, 0, true);
      T(w.jobs[id], u + 127, y + 163, len - 128, 24, 15, jade);
      T(L('特长 · ', 'Talent · ') + skill.name, u + 127, y + 199, len - 128, 23, 15, ivory);
      line(w.bio[id], 245, 16, ivory);
      line(shipOrders[id][language], 277, 16, gold);
      line(skill.detail, 306, 14, jade);
      line(
        !l.signed
          ? L('首航前可免费签约一人，之后从队内选任', 'One free charter before sailing. Recruit the rest.')
          : L('舰队指挥随特长成长 · 接舷时亲自出战', 'Lead the fleet and fight aboard enemy ships'),
        335,
        14,
        mist,
      );
      btn(
        'appoint',
        !can
          ? c.training.away === id
            ? L('请先召回', 'Recall first')
            : L('需先招募  ·  ', 'Recruit in ') + w.ports[home[id]]
          : !l.signed
            ? L('签约为首任船长', 'Sign founding captain')
            : l.captain === id
              ? L('正在掌舵', 'In command')
              : L('接任船长', 'Take command'),
        373,
        a.appoint,
        can ? 1 : 0,
        0,
        len,
        44,
      );
    } else if (page === 'legacy') {
      const opened = finalOpen(c);
      line(legacyLine(c), 67, 16, gold);
      line(L('取齐四件遗物，双灯案结案后迎战黑帆号。', 'Resolve the case and recover all four relics.'), 94, 14, ivory);
      for (let i = 0; i < 4; i++) {
        const seen = l.marks[i];
        const prompt = i === port ? L('所在港', 'Here') : L('前往 ›', 'Sail ›');
        btn(
          'island' + i,
          (seen ? '✓  ' : '◇  ') + w.ports[i] + '   ·   ' + seals[i][language] + '      ' + prompt,
          130 + 47 * i,
          () => a.explore(i),
          seen ? 2 : 0,
          0,
          len,
          42,
          15,
        );
      }
      line(
        opened
          ? L('亲自开炮破甲或接舷夺船，清敌后驶向金标。', 'Fire to breach or board. Clear all foes, then sail to gold.')
          : L('探险 · 勘察青标 → 登岛寻宝 → 安全送达', 'Explore · Survey the beacon, land and return.'),
        322,
        14,
        jade,
      );
      line(
        opened
          ? L('建议带僚舰 · 敌舰半血后换装重炮', 'Bring an escort. Heavy guns at half hull.')
          : L('首获每件 +86 银，重访找回补给 +24 银', 'First finds +86 S · Return visits +24 S'),
        346,
        14,
        mist,
      );
      btn(
        'finale',
        opened
          ? l.victories
            ? L('再战黑帆  ·  已胜 ', 'Rematch · Wins ') + l.victories
            : L('决战黑帆号', 'Hunt the Black Sail')
          : L('收集进度   ', 'Relics   ') + l.marks.filter(Boolean).length + ' / 4',
        377,
        a.finale,
        opened ? 3 : 0,
      );
    } else if (page === 'epilogue') {
      line(legacyLine(c), 77, 18, gold);
      P(l.captain, u, y + 128, 120);
      T(w.names[l.captain], u + 133, y + 136, len - 133, 29, 20, ivory, 0, true);
      T(
        l.captured ? L('接舷夺下黑帆号', 'Black Sail captured') : L('击沉黑帆号', 'Black Sail sunk'),
        u + 133,
        y + 177,
        len - 133,
        24,
        15,
        jade,
      );
      T(
        L('航历  ', 'Voyages  ') + c.day + L('  ·  凯旋  ', '  ·  Wins  ') + l.victories,
        u + 133,
        y + 212,
        len - 133,
        24,
        15,
        ivory,
      );
      line(
        l.ending === 1
          ? L('各港挂出新图，售价最多可多得两银。', 'Every port posts the chart. Sales gain up to 2 S.')
          : L('领港学徒沿途拓图，探险报酬多得二十八银。', 'Students map the coast. Exploration pays 28 S more.'),
        277,
        15,
        ivory,
      );
      line(L('灯火越过白礁，照亮回家的船。', 'The beacons guide the last ship home.'), 314, 16, gold);
      btn('viewLog', L('翻阅航海志', 'Open logbook'), 370, to('journal'), 2);
    } else if (page === 'chart') {
      const plan = makePassage(port, dest);
      sideMap(port, dest);
      const risk = pirateRisk(c.world, port, dest);
      const destinations = [...w.ports.keys()].filter((i) => i !== port);
      pick(
        'dest',
        w.ports[port] + '   →   ' + w.ports[dest],
        destinations.indexOf(dest),
        destinations.length,
        (i) => (a.dest = destinations[i]),
        62,
      );
      line(
        w.goods[port] +
          '    ' +
          L('买 ', 'Buy ') +
          quote(c, port, port) +
          '   /   ' +
          L('估售 ', 'Est. ') +
          quote(c, dest, port, true) +
          L('   另补每件 ', '   Freight +') +
          (plan.freight + underwriting(c, dest) + extraFreight(c)) +
          L('银', ' S'),
        108,
        15,
        jade,
      );
      line(
        plan.nm +
          L(' 海里 · 约 ', ' nm · ~') +
          plan.days +
          L(' 天  /  ', ' days  /  ') +
          climate[a.forecast()] +
          '  /  ' +
          w.wonders[dest] +
          (c.found[dest] ? ' ✓' : ''),
        132,
        15,
        gold,
      );
      const hints = [
        c.cargo[port]
          ? L('借风竞速 · ', 'Trim race · ') +
            (c.times[legNumber(port, dest)].best
              ? (c.times[legNumber(port, dest)].best / 100).toFixed(2) + ' s'
              : L('带货挑战金帆', 'Gold sail challenge'))
          : L('带本港特产 · 快捷航线可竞速', 'Local goods · Race on Quick sail'),
        L('青标减帆 · 勘察后登岛寻宝', 'Survey teal, then land for relics'),
        risk
          ? c.world.pirates[risk.id][c.lang] +
            L(' · 战力 ', ' · Power ') +
            risk.strength +
            L('   额外悬赏 ', '   Bonus ') +
            2 * risk.strength
          : L('迎战私掠船   ·   舷炮击沉或接舷夺取', 'Privateers · Sink or board for a bounty'),
      ];
      for (let i = 0; i < 3; i++) {
        btn(
          'route' + i,
          w.paths[i] + '     ' + hints[i],
          160 + i * 47,
          () => (a.route = i),
          a.route === i ? 2 : 0,
          0,
          len,
          44,
          15,
        );
      }
      const candidates = c.xp.map((x, i) => (x >= 0 && i !== c.training.away ? i : -1)).filter((i) => i >= 0);
      const id = a.companion,
        skill = talentText(id, c.lang, c.training.rank[id]);
      pick(
        'companion',
        L('同行  ', 'Partner  ') + w.names[id] + '  ·  ' + skill.name,
        candidates.indexOf(id),
        candidates.length,
        (i) => (a.companion = candidates[i]),
        305,
      );
      line(skill.detail, 349, 13, jade, 20);
      btn('depart', L('快捷航线', 'Quick sail'), 371, () => a.depart(), 0, 0, half, 47, 16);
      btn('castOff', L('自由远航', 'Open sea'), 371, () => a.depart(false, true), 1, half + 10, half, 47, 17);
    } else if (page === 'market') {
      const rated = speedReport(c, f);
      line(
        L('载货 ', 'Cargo ') +
          occupied(c) +
          ' / ' +
          capacity(c) +
          '     ·     ' +
          L('旗舰 ', 'Lead ') +
          rated.topSpeed.toFixed(2) +
          ' m/s   ' +
          L('载重 ', 'Load ') +
          Math.round(100 * rated.load) +
          '%',
        69,
        16,
        jade,
      );
      for (let j = 0; j < 4; j++) {
        const i = a.stock[a.stockPage * 4 + j];
        const top = 103 + j * 60,
          gw = (len - 97) / 2;
        T(w.goods[i] + ' ×' + c.cargo[i], u, y + top, 81, 24, 15, i === port ? gold : ivory);
        T(cargoWeights[i] + L(' 吨 / 件', ' t / unit'), u, y + top + 24, 81, 21, 12, mist);
        const buy = quote(c, port, i),
          sell = quote(c, port, i, true);
        const full = occupied(c) >= capacity(c);
        const trade = (selling) => {
          const price = selling ? sell : buy;
          if (!exchange(c, i, selling)) {
            a.inform(
              selling
                ? L('舱内没有', 'No stock · ') + w.goods[i]
                : full
                  ? L('货舱已满 · 先卖出一件货物', 'Hold full · Sell an item first')
                  : L('还差 ', 'Short ') + (buy - c.gold) + L(' 银', ' S'),
            );
            return;
          }
          a.save(w.goods[i] + '  ' + (selling ? '−1   ·   +' : '+1   ·   −') + price + L(' 银', ' S'));
        };
        btn('buy' + i, L('买入 ', 'Buy ') + buy, top, () => trade(false), full || c.gold < buy ? 5 : 0, 85, gw, 46, 14);
        btn('sell' + i, L('卖出 ', 'Sell ') + sell, top, () => trade(true), c.cargo[i] ? 2 : 5, 93 + gw, gw, 46, 14);
      }
      const pages = a.stock.length / 4;
      btn('goodsPrev', '‹', 338, () => (a.stockPage = (a.stockPage + pages - 1) % pages), 0, 0, 42, 40, 20);
      btn('goodsNext', '›', 338, () => (a.stockPage = (a.stockPage + 1) % pages), 0, len - 42, 42, 40, 20);
      center(
        a.stockPage +
          1 +
          '/' +
          pages +
          '   ·   ' +
          w.ports[dest] +
          L(' 特产估利 ', '  Est. ') +
          (quote(c, dest, port, true) - quote(c, port, port)),
        u + 46,
        y + 338,
        len - 92,
        40,
        14,
        gold,
      );
      btn('load', L('带货选航线', 'Choose route'), 383, to('chart'), 1, 0, len, 39);
    } else if (page === 'crew') {
      const i = a.person;
      pick('person', w.names[i] + '   ' + (i + 1) + ' / 8', i, 8, (n) => (a.person = n), 70);

      P(i, u, y + 127, 135);
      T(L('招募港 · ', 'Recruit in ') + w.ports[home[i]], u + 146, y + 129, len - 148, 32, 20, gold, 0, true);
      T(w.jobs[i], u + 146, y + 166, len - 148, 23, 15, jade);
      T(w.mods[station[i]] + L('专精', ' specialist'), u + 146, y + 194, len - 148, 24, 15, ivory);
      T(
        c.xp[i] < 0
          ? L('尚未入队', 'Not signed')
          : L('航历  ', 'Voyages  ') + c.xp[i] + L('  ·  实践  ', '  ·  Uses  ') + c.training.practice[i],
        u + 146,
        y + 224,
        len - 148,
        24,
        14,
        mist,
      );
      line(w.bio[i], 273, 16, ivory, 30);
      const rank = c.training.rank[i],
        skill = talentText(i, c.lang, rank);
      line(skill.name + '  ' + (rank + 1) + '  ·  ' + skill.detail, 302, 14, jade);
      const aboard = c.fleet.findIndex((v) => v.staff.includes(i));
      line(
        c.training.away === i
          ? L('出差中 · 下次抵港归队', 'Away until next arrival')
          : aboard < 0
            ? errand(c, i, c.lang)
            : shipName(aboard) + '  ·  ' + w.mods[c.fleet[aboard].staff.indexOf(i)],
        333,
        14,
        mist,
      );
      if (c.xp[i] < 0)
        btn(
          'hire',
          (i >= 4 && c.day < 2 ? L('两次航行后 · ', 'After 2 voyages · ') : '') +
            w.ports[home[i]] +
            L('招募  50 银', ' · Recruit 50'),
          372,
          () => mut(hire(c, i), L('欢迎登船', 'Welcome aboard')),
          1,
        );
      else
        pair(
          'boardCrew',
          L('前往驻舱', 'Station'),
          nextGoal(c, i)?.ready ? L('可突破  ›', 'Advance  ›') : L('特长与出差', 'Mastery'),
          372,
          () => {
            a.mod = station[i] < 4 ? ship.deck : ship.room;
            a.go('fit');
          },
          to('training'),
          1,
        );
    } else if (page === 'training') {
      const id = a.person,
        t = c.training,
        r = t.rank[id],
        goal = nextGoal(c, id);
      const feat = talentText(id, c.lang, r);
      const relic = (
        zh
          ? ['父亲的刻刀', '礁路铅锤', '缺口佩剑', '香料铜锅', '乌木曲尺', '星纹骨笔', '银柄药杵', '潮汐金针']
          : [
              'Family burin',
              'Reef lead',
              'Notched sword',
              'Spice pot',
              'Ebony square',
              'Star quill',
              'Silver pestle',
              'Tide needle',
            ]
      )[id];
      const away = t.away === id;
      P(id, u, y + 67, 54);
      T(w.names[id] + '   /   ' + feat.name + '   ' + (r + 1) + ' / 4', u + 66, y + 66, len - 66, 26, 19, gold, 0, true);
      T(feat.detail, u + 66, y + 96, len - 66, 25, 15, jade);
      line(goal ? L('下一阶   ', 'Next   ') + talentText(id, c.lang, r + 1).detail : L('已精通', 'Mastered'), 128, 14);
      const bar = (label, now, required, dy) => {
        const progress = required ? Math.min(1, now / required) : 1;
        const met = required && now >= required;
        const status = met ? '  ✓' : required ? ' / ' + required : '';
        line(label + '  ' + now + status, dy, 14, met ? jade : ivory, 18);
        B(u, y + dy + 21, len, 4, 0x274450, 2);
        if (progress) B(u, y + dy + 21, progress * len, 4, jade, 2);
      };
      bar(L('航历 · 同行、驻舱或出差后抵港', 'Voyages · sail, serve or dispatch'), c.xp[id], goal?.xp, 161);
      bar(L('实践 · 同行并发挥特长后抵港', 'Practice · trigger talent and arrive'), t.practice[id], goal?.practice, 195);
      line(errand(c, id, c.lang), 229, 14, gold);
      line(
        (c.tales.jobs[id] ? '✓  ' : '◇  ') +
          L('个人委托   ', 'Job   ') +
          (r === 3 || t.relic[id] ? '✓  ' : '◇  ') +
          relic +
          '  ' +
          (r === 3 ? L('已用', 'Used') : t.relic[id] ? L('已获得', 'Owned') : L('回信赠予', 'From reply')),
        255,
        14,
      );
      const can = eligibleAway(c, id);
      const restriction =
        id === 0 || id === l.captain
          ? L('船长常驻，选择其他伙伴出差', 'Dispatch a crew member, not the captain')
          : L('请先撤下驻舱或召回出差伙伴', 'Withdraw a post or recall your envoy');
      line(
        away
          ? L('正在出差，船队下次抵港时归来', 'Returns on your next arrival')
          : id === 0 || id === l.captain
            ? L('常驻船队 · 可选同行，无法外派', 'Stays with the fleet')
            : can
              ? L('外派一航 +1 航历，期间不能同行或驻舱', 'Dispatch · +1 voyage, no talent or station')
              : L('需先撤下驻舱或召回在外伙伴', 'Vacate a post or recall the other envoy'),
        281,
        13,
        mist,
      );
      const need = !goal
        ? L('已精通', 'Mastered')
        : goal.ready
          ? goal.relic
            ? L('消耗', 'Spend ') + relic + L('突破', ' to advance')
            : L('提升特长', 'Advance')
          : goal.job && !c.tales.jobs[id]
            ? L('先完成个人委托', 'Complete personal job')
            : goal.relic && !t.relic[id]
              ? L('等待回信信物', 'Await keepsake')
              : L('继续积累航历和实践', 'Gain experience');
      btn(
        'breakthrough',
        need,
        315,
        () => {
          if (goal?.ready) mut(promoteTalent(c, id), L('特长提升', 'Talent improved'));
          else a.inform(need);
        },
        goal?.ready ? 1 : 0,
      );
      pair(
        'dispatch',
        away ? L('召回', 'Recall') : can ? L('派遣出差', 'Dispatch') : L('暂不可派遣', 'Unavailable'),
        away ? L('需先召回', 'Away') : L('选为同行', 'Sail together'),
        372,
        () => {
          if (!away && !can) return a.inform(restriction);
          if (sendAway(c, away ? -1 : id)) {
            if (a.companion === id) a.companion = 0;
            a.save(away ? L('归队', 'Recalled') : L('已外派', 'Dispatched'));
          }
        },
        () => {
          if (away) return a.inform(L('召回后可选为同行', 'Recall first'));
          a.companion = id;
          a.go('chart');
        },
        away ? 0 : 2,
      );
    } else if (page === 'yard') {
      const views = zh ? ['近看船艉', '近看船艏', '整船'] : ['Stern', 'Bow', 'Full rig'];
      K(
        'inspect',
        views[a.inspect || 0],
        X + W - 126,
        Y + 12,
        112,
        45,
        () => {
          a.inspect = ((a.inspect || 0) + 1) % 3;
        },
        0,
        '',
        15,
      );
      const i = a.keel,
        have = c.owned.includes(i),
        portName = berth[i] < 0 ? L('任意港', 'Any port') : w.ports[berth[i]];
      pick('keel', shipName(i) + '   ' + (i + 1) + ' / 7', i, 7, (n) => (a.keel = n), 73);
      line(
        L('基础运力 ', 'Base cargo ') +
          tonnage[i] +
          '    ·    ' +
          (have ? L('已收藏', 'Owned') : L('龙骨 ', 'Keel ') + price[i] + L(' 银', ' S')),
        132,
        17,
        jade,
      );
      line(
        portName + '    /    ' + L('船厂 ', 'Yard ') + requirements[i] + L(' 级   信任 ', '   Trust ') + favour[i],
        164,
        15,
      );
      line(
        L('本港船厂 ', 'Local yard ') + c.yards[port] + L(' 级   ·   信任 ', '   ·   Trust ') + c.reputation[port],
        199,
        15,
        gold,
      );
      btn(
        'invest',
        c.yards[port] === 3 ? L('船厂已满级', 'Yard complete') : L('扩建本港船厂   ', 'Invest   ') + 100 * c.yards[port],
        236,
        () => mut(invest(c)),
        0,
      );
      T(
        L('在航  ', 'At sea  ') + c.line.map((k) => shipName(k)).join(' / '),
        u,
        y + 294,
        len - (have ? 104 : 0),
        24,
        14,
        mist,
      );
      if (have) btn('rig', L('帆装 ›', 'Rigging ›'), 285, to('sailcloth'), 2, len - 100, 100, 40, 15);
      const st = hullStats(hulls[i]);
      line(
        L('龙骨基础 · 耐久 ', 'Base hull ') +
          st.hp +
          L('  齐射 ', '  Volley ') +
          st.volley +
          (i === 5
            ? L('   逆风桨进  ·  射程 −7', '   Oars  ·  range −7')
            : L('   舵效 ', '   Helm ') + st.helm + '    ' + st.speed + ' m/s'),
        326,
        14,
        jade,
      );
      if (have)
        pair(
          'fleet',
          L('停泊', 'Moor'),
          L('任旗舰', 'Flagship'),
          368,
          () => mut(drydock(c, i)),
          () => {
            mut(promote(c, i));
            a.mod = c.fleet[c.line[0]].deck;
          },
          1,
        );
      else
        btn(
          'build',
          buildable(c, i) ? L('委托建造', 'Commission') : L('未满足建造条件', 'Requirements unmet'),
          368,
          () => mut(build(c, i), L('新船下水', 'Launched')),
          buildable(c, i) ? 1 : 0,
        );
    } else if (page === 'fit') {
      const m = a.mod,
        active = m === ship.deck || m === ship.room,
        id = ship.staff[m],
        tier = ship.tier[m];
      const pickable = c.xp.map((xp, i) => (xp >= 0 && c.training.away !== i ? i : -1)).filter((i) => i >= 0);
      pick('mod', w.mods[m] + '  ·  ' + (m < 4 ? L('甲板', 'Deck') : L('舱内', 'Below')), m, 8, (n) => (a.mod = n), 70);
      line(shipName(f) + '    /    ' + w.mods[ship.deck] + '  +  ' + w.mods[ship.room], 120, 14, mist);
      const bonus = (k) => [3.5, 2, 1.5, 7, 2, 2.29, 0.16, 7][m] * k;
      const info = (k) => w.bonuses[m] + ' +' + Number(bonus(k).toFixed(2)) + ['%', '', '', '', '', '°', '', ''][m];
      line(
        w.effects[m] +
          '    ·    ' +
          (active ? L('生效 ', 'Extra ') + info(power(c, f, m) - 1) : L('替换当前同区配置', 'Replaces this section')),
        150,
        15,
        jade,
      );
      const learned = c.learned[m],
        max = active && tier === 2;
      btn(
        'install',
        !learned
          ? L('图纸未得  ·  出航寻访', 'Plan missing · Sail to find it')
          : max
            ? L('已满级', 'Fully upgraded')
            : active
              ? L('扩容 ', 'Expand ') + info(1) + '    /    ' + 60 * (tier + 1)
              : L('换装   25 银', 'Refit   25 S'),
        184,
        () => mut(refit(c, f, m)),
        learned && !max ? 1 : 0,
      );
      line(
        L('驻守   ', 'Station   ') +
          (id < 0 ? L('空缺', 'Vacant') : w.names[id]) +
          '    ·    ' +
          L('扩容 ', 'Tier ') +
          tier +
          '/2',
        239,
        15,
        gold,
      );
      const who = pickable.includes(a.person) ? a.person : pickable[0];
      const extra = (station[who] === m ? 2 : 1) + Math.min(2, Math.floor(c.xp[who] / 3));
      pick(
        'posting',
        w.names[who] + '   ' + info(extra),
        pickable.indexOf(who),
        pickable.length,
        (n) => (a.person = pickable[n]),
        272,
      );
      line(
        w.jobs[who] +
          (station[who] === m ? L('   ·   专精', '   ·   Master') : '') +
          (active ? '' : L('  /  请先换装', '  /  Fit first')),
        324,
        14,
        mist,
      );
      line(
        L('同职业的被动每船计一次，驻舱加成各自生效', 'One passive per role per hull · stations add up'),
        347,
        12,
        mist,
        16,
      );
      pair(
        'assign',
        L('撤下', 'Withdraw'),
        L('派驻', 'Assign'),
        370,
        () => mut(assign(c, f, m, -1)),
        () => mut(assign(c, f, m, who)),
        active ? 2 : 0,
      );
    } else if (page === 'journal') {
      T(storyLine(c, c.lang), u, y + 70, len - 108, 26, 16, gold);
      btn(
        'records',
        L('发现录', 'Finds') + ' ' + c.discoveries.found.filter(Boolean).length + '/' + c.discoveries.found.length,
        63,
        to('records'),
        2,
        len - 101,
        101,
        39,
        14,
      );
      line(
        L('航行 ', 'Voyages ') +
          c.day +
          L('     夺船 ', '   Captured ') +
          c.prizes +
          L('     收藏 ', '    Collection ') +
          c.owned.length +
          '/7  ·  ' +
          c.xp.filter((n) => n >= 0).length +
          '/8',
        106,
        16,
      );
      for (let n = 0; n < 4; n++)
        line(
          (c.found[n] ? '✓  ' : '◇  ') + w.ports[n] + '   /   ' + w.wonders[n],
          144 + n * 30,
          16,
          c.found[n] ? jade : mist,
        );
      T(storyProgress(c, c.lang), u, y + 268, len - 106, 26, 15, gold);
      btn('times', L('快船榜', 'Races') + '  ›', 261, to('times'), 2, len - 101, 101, 38, 14);
      c.history
        .slice(c.tales.ending ? -2 : -3)
        .reverse()
        .forEach((v, i) => line(v, 306 + i * 31, 14, mist));
      if (c.tales.ending)
        btn(
          'replay',
          L('重查双灯 · 保留船队', 'Reopen case · Keep fleet'),
          374,
          () => {
            reopenStory(c);
            c.story = 0;
            a.save();
          },
          2,
        );
    } else if (page === 'result') {
      const o = a.offer,
        msg = o.finale ? finalLetter(c, o) : letter(c, o, c.lang),
        id = msg.id;
      line(w.ports[dest] + '   ·   ' + w.paths[o.route] + (o.discovery ? '   /   ' + w.wonders[dest] : ''), 69, 16, jade);
      P(id, u, y + 110, 114);
      T(w.names[id], u + 126, y + 114, len - 127, 31, 21, gold, 0, true);
      T(
        o.roam
          ? L('海获 +', 'Loot +') +
              (o.roam.silver + 76 * o.kills + 90 * o.prizes) +
              L(' 银 · 劫掠 ', ' S · Raids ') +
              o.roam.infamy
          : msg.job && !o.raid
            ? msg.job
            : L('击沉 ', 'Sunk ') + o.kills + L('    夺船 ', '  Captured ') + o.prizes,
        u + 126,
        y + 152,
        len - 127,
        25,
        14,
        ivory,
      );
      T(
        o.raid?.defeated
          ? L('击退海盗 · 悬赏 +', 'Bounty +') + o.raid.strength * 2
          : o.island
            ? (dest >= 4 ? w.wonders[dest] : seals[dest][language]) +
              '  +' +
              (dest >= 4 ? (c.seas.charts[dest - 4] ? 24 : 86) : islandReward(c, o)) +
              L(' 银', ' S')
            : o.finale
              ? L('四海归帆  ·  凯旋', 'Black Sail · Victory')
              : L('货物留舱，入港后可出售', 'Sell your cargo in port'),
        u + 126,
        y + 187,
        len - 127,
        23,
        14,
        mist,
      );
      line(msg.headline, 232, 17, ivory, 26, true);
      line(msg.detail, 261, 15, gold, 24);
      const t = o.talent;
      line(
        o.race?.freight
          ? L('快船榜 · ', 'Race · ') +
              o.race.elapsed.toFixed(2) +
              L(' 秒    借风 ', ' s    Trims ') +
              o.race.hits +
              '/3' +
              (o.race.hits === 3 ? L('  金帆', '  Gold') : '')
          : t?.used
            ? w.names[t.id] +
              ' · ' +
              talentText(t.id, c.lang, t.rank).done +
              L(' · 实践 +1', ' · Practice +1') +
              (t.silver ? '  +' + t.silver + L('银', ' S') : '') +
              (t.trust ? L('  信任+', '  Trust +') + t.trust : '')
            : storyProgress(c, c.lang),
        287,
        13,
        mist,
        20,
      );
      btn('profit', msg.left, 315, () => a.finish(0), 0, 0, len, 46);
      btn('accord', msg.right, 376, () => a.finish(1), 1, 0, len, 46);
    }
  }
  function voyage() {
    const v = a.v,
      q = v.ships[v.active],
      d = a.duel,
      battle = page === 'duel',
      r = !battle && v.roam,
      m = r && a.nextTarget() ? 2 : a.offer.route;
    const left = X + 12,
      right = X + W - 12,
      top = Y + 12,
      bot = Y + H - 14;
    // Keep a thumb-sized target after the stage has been scaled to the viewport.
    // Leave the bottom corners free for simultaneous steering and broadsides.
    const hit = Math.max(41, Math.ceil(44 / (screen.scale || 1))),
      caption = Math.ceil(12 / (screen.scale || 1)),
      cap = Math.max(48, hit),
      chart = wide ? 102 : Math.max(hit, 60),
      gap = 6,
      step = hit + gap,
      split = wide && hit > 48,
      rail = split ? Math.min(152, Math.floor((W / 2 - 185) / 2)) : 139;
    const b = (id, t, x, y, w, h, fn, style = 0, hold = '', size = 15) =>
      K(id, wide ? t : t.replace(/ [FCERPM]$/, ''), x, y, w, h, fn, style, hold, Math.max(size, caption));
    const panel = wide ? 248 : W - 24 - cap - gap - (battle ? 0 : chart + gap);
    card(left, top, panel, 76);
    const first = battle ? w.names[c.legacy.captain] : shipName(c.line[v.active]);
    T(
      first + '   ' + Math.ceil(battle ? d.hp : q.hp) + ' / ' + (battle ? 100 : q.maxHp),
      left + 11,
      top + 6,
      panel - 21,
      23,
      16,
      ivory,
      0,
      true,
    );
    const bar = (x, y, len, percent, col) => {
      B(x, y, len, 6, 0x071728, 2);
      if (percent > 0) B(x, y, len * Math.min(1, percent), 6, col, 2);
    };
    bar(left + 10, top + 34, panel - 20, battle ? d.hp / 100 : q.hp / q.maxHp, jade);
    const detail = battle
      ? d.riposte > 0
        ? L('破绽！立即斩击', 'Riposte now')
        : L('闪避  ', 'Dodge  ') + (d.dodgeCd > 0 ? d.dodgeCd.toFixed(1) : L('就绪', 'Ready'))
      : L('帆 ', 'Sail ') +
        Math.round(q.sail * 100) +
        '%  ·  ' +
        q.speed.toFixed(1) +
        ' m/s   ' +
        L('风效 ', 'Wind ') +
        Math.round(100 * q.windFactor) +
        '%';
    T(detail, left + 11, top + 43, panel - 21, 25, 14, mist);
    b('pause', 'Ⅱ', right - cap, top, cap, Math.max(45, hit), a.pause, 0, '', 19);
    const target = battle ? null : a.nextTarget(),
      distance = (p) => Math.ceil(Math.hypot(q.x - p.x, q.z - p.z));
    const hint = wide ? X + W / 2 - 156 : left,
      hy = wide ? top : top + 80,
      hw = wide ? 312 : W - 24;
    card(hint, hy, hw, battle ? 65 : wide ? 65 : 50);
    if (battle) {
      center(
        (d.boss ? L('黑帆提督', 'Admiral') : L('私掠船长', 'Corsair')) + '   ' + Math.ceil(d.enemyHp),
        hint + 8,
        hy + 2,
        hw - 16,
        25,
        16,
        red,
        true,
      );
      bar(hint + 14, hy + 29, hw - 28, d.enemyHp / (d.boss ? 128 : 100), red);
      center(
        d.enemy.windup > 0
          ? d.enemy.windup <= 0.22
            ? L('现在弹反！', 'Parry now!')
            : L('敌人蓄力！', 'Winding up…')
          : L('攻击前瞬间格挡可弹反', 'Time a guard to parry'),
        hint,
        hy + 37,
        hw,
        24,
        14,
        gold,
      );
    } else {
      const near = a.survey && distance(a.survey) <= surveyRadius(a.offer.talent),
        reef = Math.round((surveySail(a.offer.talent) - 0.01) * 100) + '%';
      const tgt = r ? a.heading() : a.survey && q.z > a.survey.z - 15 ? a.survey : v.goal;
      const heading = Math.atan2(tgt.x - q.x, q.z - tgt.z) - q.yaw;
      const angle = Math.atan2(Math.sin(heading), Math.cos(heading));
      const head = Math.abs(angle) < 0.09 ? '↑' : angle > 0 ? '↱' : '↰';
      center(
        head +
          '  ' +
          (r ? chartName(a, tgt) : tgt === v.goal ? w.ports[dest] : w.wonders[dest]) +
          '    ' +
          distance(tgt) +
          ' m',
        hint + 5,
        hy + (wide ? 4 : 0),
        hw - 10,
        26,
        17,
        gold,
        true,
      );
      const info = target
        ? target.boss && !target.breached && target.phase2 && !a.canBoard()
          ? L('黑帆装甲 · 亲自开炮或按追击接舷', 'Citadel · Fire a broadside or close to board')
          : a.canBoard()
            ? wide
              ? L('可抛钩！按 F 接舷', 'Grapple now! Press F')
              : L('点「接舷」抛钩！', 'Tap Board!')
            : (target.boss
                ? target.phase2
                  ? L('黑帆 · 重炮 ', 'Heavy ')
                  : L('黑帆号 ', 'Black Sail ')
                : target.raider
                  ? target.name + ' '
                  : L('敌舰 ', 'Foe ')) +
              distance(target) +
              'm   ' +
              L('帆 ', 'Sail ') +
              Math.round(target.sailHp * 100) +
              '%  ·  ' +
              L('船体 ', 'Hull ') +
              Math.ceil(target.hp)
        : near
          ? L('收帆至 ' + reef + ' 后勘察', 'Reef to ' + reef + ' and survey')
          : r
            ? r.anchored
              ? L('已抛锚 · 升帆或转向继续', 'At anchor · Steer or raise sail')
              : tgt === v.goal
                ? L('靠近金标后自主入港', 'Dock manually by the gold beacon')
                : tgt === a.survey
                  ? L('驶近后收帆勘察', 'Reef and survey at the mark')
                  : tgt.patrol
                    ? tgt.merchant
                      ? L('30 米内可以招呼、补给或劫掠', 'Approach within 30 m to hail or raid')
                      : L('海盗巡弋 · 35 米内交战', 'Pirate patrol · Hostile within 35 m')
                    : [
                        L('靠近石拱 · 探秘借风', 'Investigate the arch for a boost'),
                        L('靠近灯塔 · 修复全队船帆', 'Approach to mend sails'),
                        L('靠近残骸 · 打捞宝物', 'Approach to salvage'),
                        L('靠近海湾 · 船体补给', 'Approach to repair hulls'),
                      ][tgt.kind]
            : tgt === v.goal
              ? L('驶入金色航标  ·  可用领航', 'Reach gold beacon · Pilot available')
              : L('靠近青色航标后收帆', 'Approach teal beacon, reduce sail');
      center(info, hint + 4, hy + (wide ? 31 : 23), hw - 8, 27, 14, near ? jade : ivory);
    }
    if (!battle) {
      b('course', L('海图 M', 'Map M'), right - cap - gap - chart, top, chart, Math.max(45, hit), a.course, 2, '', 14);
      const f = v.weather,
        arrow = (v) => ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'][((Math.round((v * 4) / Math.PI) % 8) + 8) % 8];
      const warn = f.warning && q.sail > 0.51;
      const msg = warn
        ? climate[f.pattern] + L('逼近，收帆至 50% 或绕行', ' ahead · Reef to 50% or turn')
        : climate[f.pattern] +
          '   ' +
          L('风向 ', 'Wind ') +
          arrow(v.wind - q.yaw) +
          '    ' +
          L('洋流 ', 'Drift ') +
          arrow(Math.atan2(f.currentX, -f.currentZ) - q.yaw) +
          ' ' +
          Math.hypot(f.currentX, f.currentZ).toFixed(2) +
          ' m/s';
      B(hint, hy + (wide ? 69 : 53), hw, 30);
      center(msg, hint + 5, hy + (wide ? 69 : 53), hw - 10, 30, 14, warn ? red : mist);
    }
    const t = a.offer.talent;
    if (t) {
      const tag = (t.used ? '✓ ' : '◇ ') + w.names[t.id] + ' · ' + talentText(t.id, c.lang, t.rank).name;
      const ty = wide ? top + 80 : hy + (battle ? 69 : 86);
      B(left, ty, wide ? 202 : 178, 26);
      center(tag, left + 4, ty, wide ? 194 : 170, 26, 13, t.used ? jade : mist);
    }
    const k = Math.max(wide ? 58 : 48, hit),
      pad = 6,
      mid = left + k + pad,
      low = bot - k;
    const ctrl = (id, name, x, y, s = 0, width = k) =>
      b(id, wide ? name : name.replace(/ [QEF]$/, ''), x, y, width, k, null, s, id, wide ? 17 : 15);
    ctrl('up', battle ? '↑' : L('升帆', 'Raise'), mid, low - k - pad);
    ctrl('down', battle ? '↓' : L('收帆', 'Reef'), mid, low);
    ctrl('left', '◀', left, low - k * 0.5);
    ctrl('right', '▶', mid + k + pad, low - k * 0.5);
    const rw = wide ? 110 : Math.min(94, (W - 3 * k - 45) / 2),
      rx = right - rw * 2 - pad;
    if (battle) {
      ctrl('guard', L('格挡  Q', 'Guard Q'), rx, low, 2, rw);
      ctrl('attack', L('斩击  E', 'Cut E'), right - rw, low, 1, rw);
      ctrl('dodge', L('闪避  F', 'Dodge F'), right - rw, low - k - pad, 0, rw);
    } else {
      const gun = (side, key, x, id) => {
        const timer = side < 0 ? q.left : q.right,
          locked = aim(v, side, a.ammo).target;
        ctrl(
          id,
          (side < 0 ? L('左舷', 'Port') : L('右舷', 'Stbd')) + ' ' + (timer > 0 ? timer.toFixed(1) : key),
          x,
          low,
          timer > 0 ? 0 : locked ? 1 : 2,
          rw,
        );
      };
      if (m === 2) {
        gun(-1, 'Q', rx, 'port');
        gun(1, 'E', right - rw, 'starboard');
        b('ammo', w.ammo[a.ammoIndex] + ' R', rx, low - k - pad, rw, k, a.round, 0, '', 14);
        b(
          'grapple',
          target && !a.canBoard() && (target.sailHp < 0.65 || target.hp < target.maxHp * 0.55)
            ? L('追击 F', 'Close F')
            : L('接舷 F', 'Board F'),
          right - rw,
          low - k - pad,
          rw,
          k,
          a.interact,
          a.canBoard() ? 1 : 0,
          '',
          14,
        );
      } else if (m === 1)
        b(
          'survey',
          a.offer.island
            ? L('已寻获', 'Secured')
            : a.offer.discovery
              ? L('登岛寻宝 F', 'Land F')
              : L('勘察   F', 'Survey F'),
          right - rw * 1.6,
          low,
          rw * 1.6,
          k,
          a.interact,
          (a.survey && distance(a.survey) <= surveyRadius(a.offer.talent)) || (a.offer.discovery && !a.offer.island) ? 1 : 0,
        );
      if (m === 0 && v.race) {
        const wind = windGauge(v),
          r = v.race;
        const ww = rw * 2 + pad,
          surge = r.burstUntil > v.t;
        B(rx, low - 30, ww, 22, 0x071d2c, 3);
        B(rx + ww * 0.39, low - 26, ww * 0.25, 14, wind.green ? jade : gold, 2);
        B(rx + (ww - 5) * wind.cursor, low - 30, 5, 22, ivory, 1);
        const trim = surge
          ? L('借风加速', 'Riding wind')
          : !wind.open
            ? L('已过风带', 'Gust passed')
            : wind.green
              ? L('借风 F', 'Trim F')
              : L('金区按借风 F', 'Trim in gold F');
        b('trim', trim + '   ' + r.hits + '/3', rx, low, ww, k, a.interact, wind.green ? 1 : surge ? 2 : 0, '', 15);
      }
      const extra = wide ? right - rail : r && c.line.length === 1 ? right - rw : rx;
      const ey = wide ? top + Math.max(48, hit) + gap : low - k - pad - step;
      b(
        'pilot',
        a.auto ? L('领航中', 'Pilot on') : L('领航 P', 'Pilot P'),
        extra,
        ey,
        wide ? rail : rw,
        hit,
        a.pilot,
        a.auto ? 2 : 0,
        '',
        14,
      );
      if (c.line.length > 1)
        b(
          'switch',
          L('切舰 C', 'Swap C'),
          wide ? extra - (split ? rail + gap : 0) : right - rw,
          wide && !split ? ey + step : ey,
          wide ? rail : rw,
          hit,
          a.transfer,
          0,
          '',
          14,
        );
    }
    // Stack transient actions beside the radar, even when loot and a berth coincide.
    const actionH = Math.max(hit, 44);
    let nextY = hy + (wide ? 109 : 123);
    const actionY = () => {
      const y = nextY;
      nextY += actionH + gap;
      return y;
    };
    const pw = wide ? hw - 32 : Math.min(222, hw - 105);
    const px = wide ? hint + 16 : right - pw;
    if (r) {
      const by = wide ? top + 113 : top + 198;
      radar(B, a, left, by, wide ? 114 : 94);
      const ax = wide ? right - rail : rx,
        ay = wide
          ? top + Math.max(48, hit) + gap + step * (split || c.line.length === 1 ? 1 : 2)
          : low - k - pad - 2 * step;
      b(
        'signals',
        wide ? L('瞭望  N', 'Lookout N') : L('瞭望', 'Lookout'),
        ax,
        ay,
        wide ? rail : rw,
        hit,
        a.orders,
        2,
        '',
        14,
      );
      b(
        'anchor',
        (r.anchored ? L('起锚', 'Weigh') : L('抛锚', 'Anchor')) + (wide ? '  X' : ''),
        wide ? ax - (split ? rail + gap : 0) : right - rw,
        wide && !split ? ay + step : ay,
        wide ? rail : rw,
        hit,
        a.anchor,
        r.anchored ? 1 : 0,
        '',
        14,
      );
      const loot = L('海获 ', 'Loot ') + (r.silver + 76 * a.offer.kills + 90 * a.offer.prizes) + L(' 银', ' S');
      B(left, by + (wide ? 118 : 98), wide ? 114 : 94, 24);
      center(loot, left, by + (wide ? 118 : 98), wide ? 114 : 94, 24, 13, gold);
      const place = a.nearby(),
        canDock = distance(v.goal) <= v.goal.radius;
      if (canDock) b('dock', L('入港 · ', 'Dock · ') + w.ports[dest] + (wide ? '  H' : ''), px, actionY(), pw, actionH, a.dock, 1);
      if (place)
        b(
          'inspectSea',
          (place.merchant
            ? L('交涉 · ', 'Hail · ')
            : place.kind === 2
              ? L('打捞 · ', 'Salvage · ')
              : L('探索 · ', 'Visit · ')) +
            chartName(a, place) +
            (wide && a.spotted < 0 ? '  G' : ''),
          px,
          actionY(),
          pw,
          actionH,
          () => a.inspectSea(place),
          1,
        );
    }
    // Put ephemeral actions after the held controls. Ink keeps their contact by slot.
    if (!battle && a.spotted >= 0) {
      const d = describeFind(a.spotted, c.lang);
      b(
        'collect',
        (d.type === 'wreck' ? L('打捞', 'Salvage') : L('调查', 'Inspect')) + '  ·  ' + d.name + (wide ? '  G' : ''),
        r ? px : hint + 16,
        actionY(),
        r ? pw : hw - 32,
        actionH,
        a.collect,
        1,
        '',
        16,
      );
    }
    if (wide) B(X + W / 2 - 176, bot - 30, 352, 29);
    if (wide)
      center(
        battle
          ? L('WASD 移动     Q 格挡     E 攻击     F 闪避', 'WASD move     Q guard     E attack     F evade')
          : r && !target
            ? L('A D 转向   W S 调帆   N 瞭望   G 互动', 'A D steer   W S sails   N lookout   G interact')
            : m === 0
              ? L('A D 转向   W S 调帆   F 借风   G 调查', 'A D steer    W S sails    F trim    G inspect')
              : L('A D 转向   W S 调帆   Q E 舷炮   F 互动', 'A D steer    W S sails    Q E guns    F action'),
        X + W / 2 - 180,
        bot - 29,
        360,
        27,
        13,
        ivory,
      );
  }
  function course() {
    const v = a.v,
      pos = bearings(v);
    const keyH = Math.max(46, Math.ceil(44 / (screen.scale || 1))),
      keyFont = Math.max(16, Math.ceil(12 / (screen.scale || 1))),
      frame = 94 + keyH,
      size = Math.min(W - 22, H - frame - 10),
      ox = X + (W - size) / 2,
      oy = Y + (H - size - frame) / 2;
    card(ox - 4, oy, size + 8, size + frame);
    center(
      w.ports[port] + '   →   ' + w.ports[dest] + '    /    ' + v.plan.nm + L(' 海里', ' nm'),
      ox,
      oy + 5,
      size,
      32,
      17,
      gold,
      true,
    );
    ui.atlasView.draw(ui, ox, oy + 40, size, port, dest, pos.fraction, w.ports, null, a.offer.world);
    const readout =
      Math.abs(pos.lat).toFixed(2) +
      (pos.lat >= 0 ? '°N   ' : '°S   ') +
      Math.abs(pos.lon).toFixed(2) +
      (pos.lon >= 0 ? '°E   ·   ' : '°W   ·   ') +
      L('余 ', 'Left ') +
      pos.remain +
      L(' 海里', ' nm');
    center(readout, ox + 6, oy + size + 42, size - 12, 31, 14, ivory);
    if (v.roam)
      K(
        'redirect',
        L('改换目的港', 'Change port'),
        ox + size / 2 + 4,
        oy + size + 80,
        size / 2 - 16,
        keyH,
        () => {
          a.list = 0;
          a.go('redirect');
        },
        2,
        '',
        keyFont,
      );
    K(
      'resumeCourse',
      L('继续航行', 'Resume sailing'),
      ox + 12,
      oy + size + 80,
      v.roam ? size / 2 - 16 : size - 24,
      keyH,
      a.course,
      1,
      '',
      keyFont,
    );
  }
  function modal() {
    const hit = Math.max(46, Math.ceil(44 / (screen.scale || 1))),
      font = Math.max(16, Math.ceil(12 / (screen.scale || 1))),
      width = Math.min(W - 22, Math.max(390, font * 25)),
      height = 142 + hit * 2,
      x = X + (W - width) / 2,
      y = Y + (H - height) / 2,
      lose = page === 'lost';
    card(x, y, width, height);
    const risk =
      !lose &&
      (a.v.t > 30 ||
        a.offer.island ||
        a.offer.discovery ||
        a.offer.prizes ||
        a.offer.kills ||
        a.offer.finds?.claimed.length ||
        a.v.roam?.silver);
    const confirm = risk && a.abandonAt === a.epoch;
    center(
      confirm ? L('放弃本次航程？', 'Abandon voyage?') : lose ? L('救援船抵达', 'Rescued') : L('暂歇', 'Pause'),
      x,
      y + 15,
      width,
      43,
      25,
      gold,
      true,
    );
    center(
      confirm
        ? L('未入港的海获和探索记录将丢失', 'Unsaved finds and voyage earnings will be lost.')
        : lose
          ? L('保留船只与货物，回港重新整备', 'Ships and goods safe. Refit in port.')
          : L('海洋与甲板战斗均已暂停', 'The action is paused'),
      x + 10,
      y + 61,
      width - 20,
      26,
      15,
    );
    K(
      'resume',
      lose ? L('重新启航', 'Retry') : L('继续', 'Resume'),
      x + 22,
      y + 106,
      width - 44,
      hit,
      lose ? () => a.depart(!!a.offer?.finale, !!a.v?.roam) : a.pause,
      1,
      '',
      font,
    );
    K(
      'return',
      confirm ? L('确认放弃 · 撤回港口', 'Abandon and return') : L('撤回港口', 'Return to port'),
      x + 22,
      y + 121 + hit,
      width - 44,
      hit,
      () => {
        if (risk && !confirm) {
          a.abandonAt = a.epoch;
          a.focus = -1;
        } else a.abort();
      },
      confirm ? 3 : 0,
      '',
      font,
    );
  }
  if (['scope', 'parley', 'redirect'].includes(page)) paintHelm(ui, a, screen);
  else if (page === 'course') course();
  else if (page === 'shore') paintShore(ui, a, screen);
  else if (page === 'sea' || page === 'duel') voyage();
  else if (page === 'pause' || page === 'lost') modal();
  else harbor();
  notice();
  ui.end();
}
