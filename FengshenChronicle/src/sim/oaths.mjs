import {MAPS} from './data.mjs';
import {OATHS} from './oath-data.mjs';
import {insideSafeZone} from './campaign-ai.mjs';

const orders = new Map(OATHS.map(order => [order.id, order]));
const ranks = ['未得', '铜印', '银印', '金印'];
const gates = {trial:'向姜尚领取乾坤圈', pass:'领取铜关回风', ford:'领取丹霞渡', siege:'领取朝歌外城'};
const failures = {
  wounds:'首领已负伤，清场后归营重入',
  skill:'有其他招式命中镇将',
  hit:'首领战中受伤',
  medicine:'首领战中已用药',
  death:'力竭，归营后可再战',
  leave:'已离开战场',
  short:'首领倒下前未达成目标'
};

export function newOaths() {
  return {selected:null, records:{}, attempt:null};
}

function unlocked(s, mapId) {
  if (mapId === 'trial') return s.quest.stage !== 'unaccepted';
  const chapter = mapId === 'pass' ? s.chapter : s.campaign[mapId];
  return ['active', 'return', 'complete'].includes(chapter.stage);
}

function record(s, order) {
  const {wins = 0, bestTime = null} = s.oaths.records[order.id] ?? {};
  const verses = order.verses.slice(0, wins);
  return {wins, bestTime, seal:order.seal, rank:ranks[Math.min(3, wins)], lore:verses.at(-1) ?? '', verses};
}

export function oathBook(s) {
  const {selected} = s.oaths;
  const rows = OATHS.map(order => {
    const {id, mapId, name, goal, hint} = order;
    const open = unlocked(s, mapId);
    const lockReason = !open ? gates[mapId] : s.mapId !== 'city' ? '回西岐后可领令' : '';
    return {id, mapId, mapName:MAPS[mapId].name, name, goal, hint,
      unlocked:open, lockReason, selectable:!lockReason && s.phase === 'play', selected:id === selected, ...record(s, order)};
  });
  return {selected, rows, total:rows.length, earned:rows.filter(row => row.wins > 0).length,
    mastered:rows.filter(row => row.wins >= 3).length};
}

const done = (order, a) => Object.keys(order.marks).every(key => a.marks[key] === (order.target ?? 1));
function progressText(order, attempt) {
  const result = Object.entries(order.marks).map(([key, label]) => {
    const amount = attempt.marks[key] ?? 0;
    return order.target ? label + ' ' + amount + '/' + order.target : label + (amount ? '✓' : '○');
  });
  if (order.noHit) result.push('无伤');
  if (order.noMedicine) result.push('禁药');
  if (order.basicOnly) result.push('限普攻');
  return result.join(' · ');
}

// Keep the collapsed objective legible on a narrow screen. The expanded
// text and progress events retain the individual requirements.
function objective(order, attempt) {
  if (done(order, attempt)) {
    if (order.noHit) return '守无伤';
    if (order.noMedicine) return '勿用药';
    if (order.basicOnly) return '限普攻';
    return '待斩将';
  }
  const keys = Object.keys(order.marks);
  if (order.target) return (attempt.marks[keys[0]] ?? 0) + '/' + order.target;
  if (keys.length === 1) return order.marks[keys[0]];
  return keys.filter(key => attempt.marks[key]).length + '/' + keys.length;
}

export function oathStatus(s) {
  const order = orders.get(s.oaths.selected);
  if (!order) return null;
  const {id, mapId, name, goal, hint} = order;
  const {attempt} = s.oaths, mapName = MAPS[mapId].name, stage = attempt?.stage ?? 'ready';
  const room = s.worlds[mapId], boss = room.enemies.find(foe => foe.boss);
  const awaitingReset = !room.cleared && boss && (boss.dead || boss.hp < boss.maxHp);
  const progress = attempt ? progressText(order, attempt) : '';
  let title = name + ' · ' + mapName;
  let text = awaitingReset ? '先清场，归营重入后再战。' : goal;
  if (stage === 'active') {
    title = name + ' · ' + objective(order, attempt);
    text = progress + '。' + (done(order, attempt) && !order.noHit && !order.noMedicine && !order.basicOnly
      ? '招式已成，击败首领取印。' : goal);
  } else if (stage === 'failed') {
    title = name + ' · 本战未成';
    text = failures[attempt.reason] + '。';
  } else if (stage === 'won') {
    const {rank, seal} = record(s, order);
    title = name + ' · ' + rank + '已得';
    text = seal + ' · ' + attempt.time.toFixed(2) + ' 秒。清场后归营再战。';
  }
  return {id, mapId, mapName, name, title, text, stage, progress, goal, hint};
}

export function selectOath(s, id) {
  if (s.mapId !== 'city' || s.phase !== 'play') return false;
  const order = orders.get(id);
  if (id !== null && (!order || !unlocked(s, order.mapId))) return false;
  s.oaths.selected = id;
  s.oaths.attempt = null;
  s.pendingEvents.push({type:'oathSelected', id, text:order ? '领令 · ' + order.name + ' · ' + MAPS[order.mapId].name : '已撤下演武令'});
  return true;
}

function fail(s, reason) {
  const a = s.oaths.attempt;
  if (a?.stage !== 'active') return;
  a.stage = 'failed';
  a.reason = reason;
  s.pendingEvents.push({type:'oathFailed', id:a.id, text:orders.get(a.id).name + ' · ' + failures[reason]});
}

// Bind exactly one fresh duel to a particular boss and room generation. The
// first damaging hit or the boss's first forecast starts the clock, whichever
// happens first. Merely crossing aggro range while clearing guards is free.
export function startOath(s, foe) {
  if (!foe.boss || !s.oaths.selected || s.oaths.attempt) return;
  const order = orders.get(s.oaths.selected);
  if (order.mapId !== s.mapId) return;
  const {id} = order;
  s.oaths.attempt = {id, bossId:foe.id, run:s.worlds[s.mapId].run, start:s.time, marks:{}, stage:'active'};
  if (foe.hp !== foe.maxHp) return fail(s, 'wounds');
  s.pendingEvents.push({type:'oathStart', id, text:order.name + ' · ' + order.goal});
}

export function leaveOath(s) {
  fail(s, 'leave');
  s.oaths.attempt = null;
}

export function oathSetback(s, reason) {
  const a = s.oaths.attempt;
  if (a?.stage !== 'active') return;
  const order = orders.get(a.id);
  if (reason === 'death' || (reason === 'hit' && order.noHit) || (reason === 'medicine' && order.noMedicine))
    fail(s, reason);
}

function mark(s, key) {
  const a = s.oaths.attempt, order = orders.get(a.id);
  if (!Object.hasOwn(order.marks, key)) return;
  const amount = a.marks[key] ?? 0;
  if (amount >= (order.target ?? 1)) return;
  a.marks[key] = amount + 1;
  s.pendingEvents.push({type:'oathProgress', id:a.id, text:progressText(order, a)});
}

function dueling(s, foe) {
  const a = s.oaths.attempt;
  return a?.stage === 'active' && a.bossId === foe.id;
}

export function oathStrike(s, foe, cause, fatal) {
  startOath(s, foe);
  if (!dueling(s, foe)) return;
  const order = orders.get(s.oaths.selected);
  if (['melee', 'arrow', 'sigil'].includes(cause)) mark(s, 'basic');
  else if (order.basicOnly) fail(s, 'skill');
  else if (cause === 'classSkill' || cause === 'classSkill-arrow') mark(s, 'skill');
  else if (cause === 'artifact' || cause === 'wind') {
    mark(s, 'relic');
    if (cause === 'wind') mark(s, 'wind');
  } else if (cause === 'rage') {
    mark(s, 'rage');
    if (fatal) mark(s, 'finish');
  }
}

export function oathInterrupt(s, foe) {
  if (dueling(s, foe)) mark(s, 'interrupt');
}

// Called only for an actual geometric miss (including all satellite circles).
// Invulnerability, reduced damage and canceled warnings never count as dodges.
export function oathDodge(s, foe, attack) {
  if (!dueling(s, foe)) return;
  mark(s, 'dodge');
  if (attack.kind === 'dash' || attack.kind === 'crosswind') mark(s, attack.kind);
  const inside = insideSafeZone(s.hero, attack);
  if (attack.kind === 'undertow') mark(s, inside ? 'eye' : 'bank');
  if (attack.kind === 'siege-cross' && inside) mark(s, 'post');
}

export function finishOath(s, foe) {
  if (!dueling(s, foe) || !foe.dead) return;
  const a = s.oaths.attempt, order = orders.get(a.id);
  if (!done(order, a)) return fail(s, 'short');
  a.stage = 'won';
  a.time = Math.max(.01, Math.round((s.time - a.start) * 100) / 100);
  const old = s.oaths.records[a.id];
  s.oaths.records[a.id] = {wins:(old?.wins ?? 0) + 1, bestTime:Math.min(old?.bestTime ?? Infinity, a.time)};
  const prize = record(s, order);
  s.pendingEvents.push({type:'oathWon', id:a.id, ...prize, first:!old, time:a.time,
    text:order.name + ' · ' + prize.rank + ' · ' + a.time.toFixed(2) + ' 秒'});
}

// The extension is optional in v1. Discard malformed or stale order data
// locally, without invalidating the player's inventory, story or current map.
export function restoreOaths(s, saved) {
  const book = newOaths();
  for (const order of OATHS) {
    const row = saved?.records?.[order.id];
    if (row && Number.isSafeInteger(row.wins) && row.wins > 0 && Number.isFinite(row.bestTime) && row.bestTime > 0)
      book.records[order.id] = {wins:row.wins, bestTime:row.bestTime};
  }
  const order = orders.get(saved?.selected);
  if (!order || !unlocked(s, order.mapId)) return book;
  book.selected = order.id;
  const a = saved.attempt;
  if (!a || s.mapId !== order.mapId || a.id !== order.id || !Number.isFinite(a.start) || a.start < 0 || a.start > s.time
    || a.run !== s.worlds[s.mapId].run || !a.marks || typeof a.marks !== 'object' || Array.isArray(a.marks)) return book;
  const boss = s.enemies.find(foe => foe.boss && foe.id === a.bossId);
  if (!boss) return book;
  const marks = {};
  for (const [key, n] of Object.entries(a.marks)) {
    if (!Object.hasOwn(order.marks, key) || !Number.isInteger(n) || n < 1 || n > (order.target ?? 1)) return book;
    marks[key] = n;
  }
  const attempt = {id:a.id, bossId:boss.id, run:a.run, start:a.start, stage:a.stage, marks};
  if (a.stage === 'active' && !boss.dead && s.phase === 'play') book.attempt = attempt;
  if (a.stage === 'failed' && typeof a.reason === 'string' && Object.hasOwn(failures, a.reason))
    book.attempt = {...attempt, reason:a.reason};
  if (a.stage === 'won' && boss.dead && book.records[a.id] && done(order, attempt) && Number.isFinite(a.time) && a.time > 0)
    book.attempt = {...attempt, time:a.time};
  return book;
}
