// Replies and return visits use the county save. Reading a pre-mail save leaves it byte-for-byte alone.
// A path stores up to two decisions. The album stores one number per unique ending of a chapter:
// 0/1 for the opening, 2/3 after the first ruling, 4/5 after the other ruling.
import { RESIDENTS, TASKS } from './i18n.mjs';

const decision = (n) => n === 0 || n === 1;
const resident = (id) => Number.isInteger(id) && id >= 0 && id < RESIDENTS.length;
const fresh = () => ({ path: [], album: [], choice: null, pending: [], ready: false });
const page = (entry) => entry.path.length ? entry.path[0] + 1 : 0;
const stamp = (entry) => page(entry) * 2 + entry.choice;
const reply = (id, n) => RESIDENTS[id].chapters[Math.floor(n / 2)].replies[n % 2];

// A damaged optional entry must not make the county or another resident unreadable.
function read(state, id) {
  const entry = Array.isArray(state.mail) && state.mail[id];
  if (!entry || !Array.isArray(entry.path) || entry.path.length > 2 || !entry.path.every(decision) ||
      !Array.isArray(entry.album) || entry.album.length > 6 ||
      !entry.album.every((n) => Number.isInteger(n) && n >= 0 && n < 6 &&
        (n < 2 || entry.album.includes(Math.floor(n / 2) - 1))) ||
      new Set(entry.album).size !== entry.album.length ||
      (entry.path.length && !entry.album.includes(entry.path[0])) ||
      (entry.path.length === 2 && (!entry.album.includes(page(entry) * 2 + entry.path[1]) || entry.choice !== null)) ||
      (entry.choice !== null && !decision(entry.choice)) || typeof entry.ready !== 'boolean' ||
      !Array.isArray(entry.pending) || entry.pending.length > state.works.length ||
      !entry.pending.every((n) => Number.isInteger(n) && n >= 0 && n < state.plots.length) ||
      ((entry.choice === null || entry.ready) && entry.pending.length) || (entry.choice === null && entry.ready)) return null;
  return entry;
}

function keepsake(id, n, lang) {
  const index = Math.floor(n / 2);
  const [title] = RESIDENTS[id].chapters[index][lang];
  const [label, gift, result] = reply(id, n)[lang];
  return { tile: id * 6 + n, chapter: index ? 2 : 1, choice: n % 2, title, label, gift, result };
}

/** A detached, localized view. Only first-time keepsakes pay, including on replay. */
export function letters(state, language = 'zh') {
  if (!state) return [];
  const lang = language === 'en' ? 'en' : 'zh';
  return RESIDENTS.map((person, id) => {
    const entry = read(state, id) ?? fresh();
    const [name, job] = person[lang];
    const index = page(entry);
    const chapter = person.chapters[index];
    const [title, body] = chapter[lang];
    const phase = entry.path.length === 2 ? 'done' : entry.ready ? 'ready' : entry.choice === null ? 'new' : 'active';
    const choices = chapter.replies.map((ruling, i) => {
      const { action, kind, [lang]: goal } = TASKS[ruling.task];
      const [label, gift, result] = ruling[lang];
      const repeat = entry.album.includes(index * 2 + i);
      return { tile: id * 6 + index * 2 + i, label, goal, action, kind, reward: repeat ? {} : { ...ruling.reward }, gift, result, repeat };
    });
    return {
      id, name, job, title, body, phase, choices, choice: entry.path[1] ?? entry.choice, chapter: index ? 2 : 1,
      working: entry.pending.length > 0, album: entry.album.map((n) => keepsake(id, n, lang))
    };
  });
}

/** A ruling can be changed until it has been fulfilled. No goods are spent on the ruling itself. */
export function chooseLetter(state, id, choice) {
  if (!resident(id) || !decision(choice)) return { why: 'none' };
  const entry = read(state, id) ?? fresh();
  if (entry.path.length === 2 || entry.ready || entry.choice === choice) return { why: 'answered' };
  entry.choice = choice;
  entry.pending = [];
  if (!Array.isArray(state.mail)) state.mail = RESIDENTS.map(() => null);
  state.mail[id] = entry;
  return {};
}

export function claimLetter(state, id) {
  if (!resident(id)) return { why: 'none' };
  const entry = read(state, id);
  if (!entry?.ready) return { why: 'waiting' };
  const n = stamp(entry), reward = {};
  if (!entry.album.includes(n)) {
    Object.assign(reward, reply(id, n).reward);
    for (const [key, amount] of Object.entries(reward)) {
      if (key === 'fame') state.fame += amount;
      else state.res[key] += amount;
    }
    entry.album.push(n);
  }
  entry.path.push(entry.choice);
  entry.choice = null;
  entry.ready = false;
  return { reward };
}

export function restartLetter(state, id) {
  if (!resident(id)) return { why: 'none' };
  const entry = read(state, id);
  if (entry?.path.length !== 2) return { why: 'waiting' };
  entry.path = [];
  return {};
}

/** A promoted magistrate takes mementos, not unfinished orders for the old town. */
export function carryAlbums(state, next) {
  if (!Array.isArray(state.mail)) return;
  next.mail = RESIDENTS.map((_, id) => {
    const album = read(state, id)?.album;
    return album?.length ? { ...fresh(), album: [...album] } : null;
  });
}

// Called only from successful world actions. One project can fulfil several compatible promises.
// The works queue admits at most one project for a site. Remember the sites chosen AFTER a ruling,
// including queued projects. Works in progress when the player writes back cannot fulfil that reply.
export function onCountyAction(state, action, kind, key) {
  if (!state.mail) return;
  for (let id = 0; id < RESIDENTS.length; id++) {
    const entry = read(state, id);
    if (!entry || entry.choice === null || entry.ready) continue;
    const task = TASKS[reply(id, stamp(entry)).task];
    if (task.kind !== kind || task.action !== (action === 'start' ? 'build' : action)) continue;
    if (action === 'start') {
      entry.pending.push(key);
    } else if (action !== 'build' || entry.pending.includes(key)) {
      entry.ready = true;
      entry.pending = [];
    }
  }
}
