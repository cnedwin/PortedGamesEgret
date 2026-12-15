import { COURSES } from './data/electives.mjs';
import { DAYS_IN_TERM, SLOTS_OF_DAY } from './data/places.mjs';
import { HEROINES } from './data/cast.mjs';
import { remember } from './bonds.mjs';
import { offerFirstEvening } from './first-evening.mjs';

export const TUITION = 15;
export const courseIds = Object.keys(COURSES);
const validPair = ids => ids.length === 2 && ids[0] !== ids[1] && ids.every(id => courseIds.includes(id));
const stamp = s => s.day * 4 + s.slot;
const smallInt = n => Number.isInteger(n) && n >= 0 && n <= 3;

// A timetable belongs to one term. Never manufacture a diploma from a
// completion flag, or grant stat changes again while loading an old save.
export function normalizeElectives(s) {
  const rows = s.electives;
  if (!Array.isArray(rows) || !validPair(rows.map(row => row?.id))) {
    delete s.electives;
    return;
  }
  const used = new Set();
  s.electives = rows.map(row => {
    const book = { id: row.id, log: [] };
    if (!Array.isArray(row.log)) return book;
    for (const entry of row.log.slice(0, 3)) {
      if (!entry || !Number.isInteger(entry.day) || entry.day < 1 || entry.day > DAYS_IN_TERM ||
        !smallInt(entry.slot) || !smallInt(entry.score) || ![0,1].includes(entry.answer) ||
        (book.log.length && book.log.at(-1).day >= entry.day) || used.has(stamp(entry)) ||
        stamp(entry) > stamp(s) || (!s.finale && stamp(entry) === stamp(s))) break;
      const { day, slot, score, answer } = entry;
      book.log.push({ day, slot, score, answer });
      used.add(stamp(entry));
    }
    return book;
  });
}

export function enroll(s, ids) {
  if (s.finale || s.electives || !Array.isArray(ids) || !validPair(ids)) return false;
  s.electives = ids.map(id => ({ id, log: [] }));
  return true;
}

const record = (s,id) => s.electives?.find(row => row.id === id);
export const hasProject = (s,id) => record(s,id)?.log.length === 3;
export function project(s,id) {
  if (!hasProject(s,id)) return null;
  const { log } = record(s,id);
  const votes = log.reduce((n,e) => n + e.answer, 0);
  return { title: COURSES[id].project[votes >= 2 ? 1 : 0], stars: log.reduce((n,e) => n + e.score, 0) };
}

// If two classes normally meet at the same time, the second switches section.
export function section(s,id) {
  const slot = COURSES[id].slot;
  return s.electives?.[1]?.id === id && COURSES[s.electives[0].id].slot === slot ? slot + 1 : slot;
}

export function lessonStatus(s,id) {
  const row = record(s,id);
  if (!row) return 'unregistered';
  if (row.log.length === 3) return 'finished';
  if (s.finale) return 'over';
  if (row.log.at(-1)?.day === s.day) return 'tomorrow';
  if (s.energy < TUITION) return 'tired';
  return section(s,id) === s.slot ? 'now' : 'makeup';
}

export function classNotice(s) {
  if (!s.electives || s.finale) return null;
  const next = s.electives.filter(r => r.log.length < 3).map(({ id, log }) => {
    const slot = section(s,id);
    const tomorrow = log.at(-1)?.day === s.day || slot < s.slot;
    return { id, slot, tomorrow, order: slot + (tomorrow ? 4 : 0) };
  }).sort((a,b) => a.order - b.order)[0];
  if (!next) return ['兩份共同作品 · 翻閱','Both projects ready'];
  const { id, slot, tomorrow } = next;
  if (tomorrow && s.day === DAYS_IN_TERM) {
    return s.electives.some(r => lessonStatus(s,r.id) === 'makeup') ? ['選修課可補課','Make-up available'] : null;
  }
  const time = SLOTS_OF_DAY[slot].name;
  const title = COURSES[id].name;
  return [(tomorrow ? '明天' : '') + time[0] + ' · ' + title[0],
    (tomorrow ? 'Tomorrow ' : '') + time[1] + ' · ' + title[1]];
}

// A practical and its desk conversation settle together, exactly once.
// Supply the ordinary semester rules from the caller to avoid a sim/save cycle.
export function attend(s, id, index, score, answer, { applyEffect, advance }) {
  const status = lessonStatus(s,id);
  if (!['now','makeup'].includes(status) || !smallInt(score) || ![0,1].includes(answer)) return null;
  const row = record(s,id);
  if (row.log.length !== index) return null;
  row.log.push({ day: s.day, slot: s.slot, score, answer });
  const stat = HEROINES[id].stat;
  const before = s.stats[stat];
  const gain = 2 + Number(score >= 2) + Number(score === 3);
  const aff = applyEffect(s,id,{
    stats: { [stat]: gain }, energy: -TUITION,
    aff: 1 + Number(status === 'now') + Number(index === 2),
    pull: answer === 0 ? 2 : -1,
  });
  remember(s,id,answer === 0 ? 'closer' : 'listen');
  s.counters.lecture = (s.counters.lecture ?? 0) + 1;
  advance(s);
  offerFirstEvening(s);
  return { stat, gain: s.stats[stat] - before, aff, score, answer, project: project(s,id) };
}

export const tempos = [1.12,.94,.8];
export const melodies = [[0,0,1,1],[0,1,0,1],[1,0,0,1]];
export const recipes = [[1,2,0],[1,1,2],[2,1,2]];
export const frames = [[1,0],[0,1],[2,2]];
export const cuts = [[2,1,0],[2,0,1],[1,2,0]];
// Binary features (seat, roof, outlet) form a tiny explainable classifier.
export const examples = [[4,2,5,3],[4,6,3,7],[6,7,5,3]];
export const rules = [4,6,7];
export const predictions = (index,mask) => examples[index].map(row => (row & mask) === mask);
export const relayX = (index,t) => .5 - .5 * Math.cos(Math.PI * t / (1.7 - .16 * index));
export const beatX = (index,t) => ((t / tempos[index]) % 4) / 4;

export function evaluate(id,i,v) {
  switch (id) {
    case 'qingge': return cuts[i].filter((k,j) => v[j] === k).length;
    case 'linxia': return v.filter(x => Math.abs(x - .5) <= .17).length;
    case 'wanqing': return Math.max(0, 3 - Math.abs(v[0] - frames[i][0]) - Math.abs(v[1] - frames[i][1]));
    case 'xinglan': {
      const hits = melodies[i].filter((key,j) => v[j]?.key === key && Math.abs(v[j].x*4 - j - .5) < .36).length;
      return Math.round(hits * .75);
    }
    case 'zhiwei': {
      const expected = predictions(i,rules[i]);
      return Math.max(0, 3 - predictions(i,v).filter((a,j) => a !== expected[j]).length);
    }
    case 'tangmi': return Math.max(0, 3 - recipes[i].reduce((n,a,j) => n + Math.max(0,a - v[j]),0));
    case 'bailu': return v === i ? 3 : 0;
    default: return 0;
  }
}
