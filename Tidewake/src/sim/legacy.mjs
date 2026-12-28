// The ledger travels with the family. Changing the flagship never resets the campaign.
export function freshLegacy(day = 0) {
  return { captain: 0, signed: day > 0, marks: [false, false, false, false], victories: 0, ending: 0, captured: false };
}

export function validLegacy(c) {
  const l = c.legacy;
  return (
    !!l &&
    Number.isInteger(l.captain) &&
    l.captain >= 0 &&
    l.captain < 8 &&
    c.xp[l.captain] >= 0 &&
    c.training.away !== l.captain &&
    typeof l.signed === 'boolean' &&
    (l.signed || (!c.day && !l.captain)) &&
    Array.isArray(l.marks) &&
    l.marks.length === 4 &&
    Array.from(l.marks).every((m, i) => m === false || (m === true && c.found[i])) &&
    Number.isSafeInteger(l.victories) &&
    l.victories >= 0 &&
    l.victories + l.marks.filter(Boolean).length <= c.day &&
    (!l.captured || c.prizes > 0) &&
    [0, 1, 2].includes(l.ending) &&
    typeof l.captured === 'boolean' &&
    (l.victories ? l.ending !== 0 && l.marks.every(Boolean) : !l.ending && !l.captured)
  );
}

export function canCommand(c, id) {
  return (
    Number.isInteger(id) && id >= 0 && id < 8 && c.training.away !== id && (c.xp[id] >= 0 || (!c.day && !c.legacy.signed))
  );
}
export function appoint(c, id) {
  if (!canCommand(c, id)) return false;
  if (c.xp[id] < 0) c.xp[id] = 0;
  c.legacy.captain = id;
  c.legacy.signed = true;
  return true;
}

// Unique captain manoeuvres apply once at departure and benefit all allied hulls.
export function commandFleet(c, v) {
  const id = c.legacy.captain;
  for (const s of v.ships) {
    if (s.enemy) continue;
    const n = 1 + c.training.rank[id] * 0.1;
    if (id === 0) s.rangeBonus += 3 * n;
    if (id === 1) s.helm *= 1 + 0.14 * n;
    if (id === 2) s.reload *= 1 - 0.09 * n;
    if (id === 3) s.assist += 0.11 * n;
    if (id === 4) s.repair += 0.28 * n;
    if (id === 5) s.topSpeed *= 1 + 0.06 * n;
    if (id === 6) s.hp = s.maxHp += Math.round(10 * n);
    if (id === 7) s.rigGuard = 0.25 * n;
  }
}

export function finalOpen(c) {
  return !!c.tales.ending && c.legacy.marks.every(Boolean);
}
export function islandReward(c, o) {
  if (o.dest >= 4 || !o.island || !o.discovery || o.route !== 1) return 0;
  return c.legacy.marks[o.dest] ? 24 : 86;
}
export function canSettleFinal(c, o) {
  return (
    !o.finale || (finalOpen(c) && o.route === 2 && o.flagshipDown === true && (o.captured ? o.prizes >= 1 : o.kills >= 1))
  );
}
export function closeLedger(c, o, choice) {
  const l = c.legacy;
  l.signed = true;
  if (islandReward(c, o)) l.marks[o.dest] = true;
  if (!o.finale) return;
  l.victories++;
  l.captured = !!o.captured;
  if (!l.ending) l.ending = choice + 1;
}

export function legacyLine(c, lang = c.lang) {
  const L = (zh, en) => (lang === 'en' ? en : zh);
  const l = c.legacy,
    n = l.marks.filter(Boolean).length;
  if (!c.tales.ending) return L('先查清双灯案，途中可登岛拓印。', 'Solve the twin lights. Collect seals on shore.');
  if (l.ending)
    return l.ending === 1
      ? L('四港共持航图，灯下再无私税。', 'Four free ports share the chart.')
      : L('归航学舍开门，孩子们学会了读星。', 'The navigation school opens its doors.');
  if (n === 4) return L('四印合图，黑帆号正赶来夺图。', 'Four seals. The Black Sail comes for the chart.');
  return L('探险勘察后再按登岛，寻齐四方潮印。', 'Survey, then land to trace all four seals.');
}
export function finalLetter(c, o, lang = c.lang) {
  const L = (zh, en) => (lang === 'en' ? en : zh);
  return {
    id: c.legacy.captain,
    headline: o.captured
      ? L('从黑帆号的暗舱里找到了原版潮图。', 'We found the master chart in the hold.')
      : L('黑帆沉没，幸好四方拓印都在。', 'The ship is gone. Our four rubbings survived.'),
    detail: c.legacy.ending ? legacyLine(c, lang) : L('船长，我们把这张图留给谁？', 'Captain, who inherits the chart?'),
    left: c.legacy.ending
      ? L('刊印航志 · +32银', 'Print the log · +32 S')
      : L('公开航图 · 卖价最多 +2', 'Publish · sales up to +2'),
    right: c.legacy.ending
      ? L('赠予学徒 · 信任 +1', 'Teach sailors · Trust +1')
      : L('创办学舍 · 探险额外 +28银', 'Start a school · surveys +28 S'),
  };
}
export const shipOrders = [
  ['校正炮尺 · 舰队射程 +3 米', 'Range tables · +3 m'],
  ['辨流转舵 · 舰队舵效 +14%', 'Read currents · helm +14%'],
  ['轮班齐射 · 装填耗时 −9%', 'Gun crews · reload −9%'],
  ['算准提前量 · 炮角 +6°', 'Lead the shot · arc +6°'],
  ['船底堵漏 · 每秒修复 0.28', 'Caulking · repair 0.28/s'],
  ['星路捷径 · 舰队航速 +6%', 'Star path · speed +6%'],
  ['配发药箱 · 每船耐久 +10', 'First aid · hull +10'],
  ['双线锁边 · 链弹帆损 −25%', 'Reinforced seams · rig damage −25%'],
];
export const seals = [
  ['潮表铜版', 'Tide plate'],
  ['珊瑚航针', 'Coral compass'],
  ['铸炮样模', 'Brass mould'],
  ['夜航镜', 'Star lens'],
];
