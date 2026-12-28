import { rewardCaps } from './talents.mjs';

// Training follows the sailor, independently of the hull and its fittings.
const member = (id) => Number.isInteger(id) && id >= 0 && id < 8;
const hired = (c, id) => member(id) && c.xp[id] >= 0;
const counter = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
const maxExperience = 1e8;

export function freshTraining(replies = []) {
  return {
    rank: Array(8).fill(0),
    practice: Array(8).fill(0),
    relic: Array.from({ length: 8 }, (_, id) => replies[id] === true),
    away: -1,
  };
}

function available(c, id) {
  // The captain stays available as the default companion. A berth on
  // a moored ship is still a posting until the sailor is withdrawn.
  return hired(c, id) && id !== 0 && id !== c.legacy?.captain && !c.fleet.some((ship) => ship.staff.includes(id));
}
export function eligibleAway(c, id) {
  return c.training.away === -1 && available(c, id);
}
export function sendAway(c, id) {
  if (id === -1 ? c.training.away === -1 : !eligibleAway(c, id)) return false;
  c.training.away = id;
  return true;
}

export function nextGoal(c, id) {
  if (!member(id) || c.training.rank[id] === 3) return null;
  const { rank, practice, relic } = c.training;
  const step = rank[id] + 1;
  const ready =
    c.xp[id] >= 2 * step &&
    practice[id] >= step &&
    (step < 2 || !!c.tales.jobs[id]) &&
    (step < 3 || (c.tales.replies[id] && relic[id]));
  return { xp: 2 * step, practice: step, job: step === 2, relic: step === 3, ready };
}
export function promoteTalent(c, id) {
  const goal = nextGoal(c, id);
  if (!goal?.ready) return false;
  if (goal.relic) c.training.relic[id] = false;
  c.training.rank[id]++;
  return true;
}

// Replies and jobs survive a reopened case. A spent relic is represented
// by a completed third rank and the original reply still in the log.
export function validTraining(c) {
  const t = c.training;
  if (!t || !hired(c, 0) || !(t.away === -1 || available(c, t.away))) return false;
  if (![t.rank, t.practice, t.relic].every((a) => Array.isArray(a) && a.length === 8)) return false;
  for (let i = 0; i < 8; i++) {
    const rank = t.rank[i],
      uses = t.practice[i];
    if (!counter(rank, 3) || !counter(uses, Math.max(0, c.xp[i])) || uses < rank) return false;
    if ((rank > 0 && c.xp[i] < 2 * rank) || (rank >= 2 && !c.tales.jobs[i]) || (rank === 3 && !c.tales.replies[i]))
      return false;
    if (t.relic[i] !== (c.tales.replies[i] && rank < 3)) return false;
  }
  return true;
}

// Called once on a paid passage, before the port can recruit anyone.
// One sailor can be both the companion and a posted specialist.
export function creditPassage(c, talent) {
  const training = c.training,
    crew = new Set();
  for (const i of c.line) for (const id of c.fleet[i].staff) if (id >= 0) crew.add(id);
  const id = talent?.id;
  const companion = hired(c, id) && id !== training.away && counter(talent.rank, training.rank[id]);
  if (companion) crew.add(id);
  if (training.away >= 0) crew.add(training.away);
  training.away = -1;
  for (const who of crew) c.xp[who] = Math.min(maxExperience, c.xp[who] + 1);
  if (!companion || talent.used !== true) return { silver: 0, trust: 0 };
  training.practice[id] = Math.min(maxExperience, training.practice[id] + 1);
  const caps = rewardCaps(talent);
  return {
    silver: counter(talent.silver, caps.silver) ? talent.silver : 0,
    trust: counter(talent.trust, caps.trust) ? talent.trust : 0,
  };
}
