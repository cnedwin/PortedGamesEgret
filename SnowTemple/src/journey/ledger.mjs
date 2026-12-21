import { openSave } from '../saves.mjs';
import { BOONS } from '../rules/boons.mjs';

// The postscript has its own book. It cannot advance a tier, erase a mark,
// or claim the original chapter's clear when entered from the title.
export const BOOK = 'snow-temple-lanterns';
const chapters = [2, 3, 4];
const slots = value => Array.isArray(value) ? value : [];
const ordinaryVow = value => value === 'pursuit' ? value : 'guard';
const gift = { 2: 'keen', 3: 'piercing', 4: 'parryBreath' };

function readBook(saved) {
  const cleared = [];
  for (const chapter of chapters) {
    if (!slots(saved?.cleared).includes(chapter)) break;
    cleared.push(chapter);
  }
  const letters = cleared.filter(id => slots(saved.letters).includes(id));
  const hunted = cleared.length === 3 ? chapters.filter(id => slots(saved.hunted).includes(id)) : [];
  const lessons = {}, best = {};
  for (const id of cleared) {
    const skill = saved.lessons?.[id];
    if (typeof skill === 'string' && Object.hasOwn(BOONS, skill) && !Object.values(gift).includes(skill)) lessons[id] = skill;
    for (const key of [String(id), 'hunt' + id]) {
      const seconds = saved.best?.[key];
      if (Number.isFinite(seconds) && seconds > 0 && seconds < 86400) best[key] = seconds;
    }
  }
  return { cleared, letters, hunted, lessons, best, vow: ordinaryVow(saved?.vow), hunt: cleared.length === 3 && saved.hunt === true };
}

export function openJourney(storage, practice = false) {
  const store = openSave(storage, BOOK, { defaults: () => ({}) });
  const data = readBook(store.data);
  let volatile = storage.persistent === false;
  const highest = () => Math.min(4, 2 + data.cleared.length);
  let chapter = highest();
  function keep() {
    if (!practice) volatile = !store.save(data) || storage.persistent === false;
  }
  function choose(id) {
    if (!chapters.includes(id) || id > highest()) return false;
    chapter = id;
    return true;
  }
  function carried() {
    const skills = [];
    for (const id of data.cleared) {
      if (id < chapter || data.hunt) skills.push(gift[id], data.lessons[id]);
    }
    return [...new Set(skills.filter(Boolean))];
  }
  return {
    get chapter() { return chapter; },
    get data() { return data; },
    get open() { return highest(); },
    get volatile() { return volatile; },
    get boons() { return carried(); },
    get unlockedHunt() { return data.cleared.includes(4); },
    choose,
    oath(vow) { data.vow = ordinaryVow(vow); keep(); },
    toggleHunt() { if (this.unlockedHunt) { data.hunt = !data.hunt; keep(); } },
    result(game, elapsed) {
      const j = game.journey;
      if (j?.chapter !== chapter || game.stage !== 'done' || !game.over || game.hero.hp <= 0) return null;
      const first = !data.cleared.includes(chapter);
      if (first) data.cleared.push(chapter);
      if (j.letter && !data.letters.includes(chapter)) data.letters.push(chapter);
      if (j.hunt && !data.hunted.includes(chapter)) data.hunted.push(chapter);
      // Carry one discovered technique per chapter. Replays cannot farm
      // another slot or replace the choice learned on a previous clear.
      const carriedIn = carried();
      const learned = game.boons.find(id => Object.hasOwn(BOONS, id) && !carriedIn.includes(id) && !Object.values(gift).includes(id));
      if (!data.lessons[chapter] && learned) data.lessons[chapter] = learned;
      const key = (j.hunt ? 'hunt' : '') + chapter;
      const seconds = Math.max(0.1, Math.round(elapsed * 10) / 10);
      const record = !data.best[key] || seconds < data.best[key];
      if (record) data.best[key] = seconds;
      keep();
      return { gift: first ? gift[chapter] : undefined, record, seconds, best: data.best[key] };
    }
  };
}
