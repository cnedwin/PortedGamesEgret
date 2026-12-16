// Keeps a small offline stamp book separate from settings and party records.
// Only settled rounds pay out. An unavailable store still gives session progress.
import { SKINS } from './data.mjs';

const key = 'jelly-pandas-journal-v1';
const badges = [
  ['花灯初上', 'First light', r => r?.chains >= 1],
  ['一气呵成', 'Perfect string', r => r?.perfect >= 1],
  ['踏鼓寻灯', 'Drum dancer', r => r?.drums >= 5],
  ['彩虹飞跃', 'Rainbow flight', (_, p) => p.bestCombo >= 3],
  ['点灯高手', 'Lamplighter', r => r?.chains >= 12],
  ['布丁克星', 'Baron breaker', r => r?.bossCleared],
  ['全能果冻', 'Jelly ace', (_, p) => allTricks(p)],
  ['守岛英雄', 'Island hero', (r, _, game) => !r && game.state === 'won'],
  ['八味团圆', 'Eight flavours', (_, __, ___, collection) => collection === 255],
];
const allTricks = p => !!(p.tricks?.bump && p.tricks.slam && p.tricks.roll);
const tasks = [
  ['点亮 3 串', 'Light 3 strings', 3, r => r?.chains ?? 0],
  ['击退 60 颗糖', 'Pop 60 sweets', 60, (_, __, g) => g.kills],
  ['完美追灯 2 次', '2 perfect strings', 2, r => r?.perfect ?? 0],
  ['弹鼓 3 次', 'Bounce on 3 drums', 3, r => r?.drums ?? 0],
  ['挑战二连弹', 'Rebound twice', 2, (_, p) => p.bestCombo ?? 0],
];
const safe = (n, max) => Number.isSafeInteger(n) && n >= 0 && n <= max ? n : 0;
function dayNumber(date) {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
}

export function createJournal(store, clock = () => new Date()) {
  let raw;
  try { raw = JSON.parse(store?.getItem(key) || '{}'); } catch { /* corrupt or private storage */ }
  const book = {
    stars: safe(raw?.stars, 9999999), collection: safe(raw?.collection, 255),
    badges: safe(raw?.badges, (1 << badges.length) - 1),
    day: safe(raw?.day, 999999), best: safe(raw?.best, 60)
  };
  const paid = new WeakMap();
  function today() {
    const day = dayNumber(clock());
    if (book.day !== day) { book.day = day; book.best = 0; }
    return tasks[day % tasks.length];
  }

  function summary(lang) {
    const task = today(), zh = lang === 'zh';
    const done = book.best >= task[2];
    const daily = (done ? (zh ? '今日达成' : 'Daily complete') :
      (zh ? '今日 ' : 'Daily ') + task[zh ? 0 : 1] + ' ' + book.best + '/' + task[2]);
    return { daily, rank: 1 + Math.floor(Math.sqrt(book.stars / 4)), stars: book.stars,
      medals: badges.filter((_, i) => book.badges & (1 << i)).length,
      total: badges.length, collection: book.collection };
  }

  function settle(game, lang) {
    if (game.state !== 'won' && game.state !== 'lost') return;
    if (paid.has(game)) return paid.get(game);
    const r = game.lantern, p = game.pandas.find(p => p.human);
    const task = today(), awards = [];
    const finished = book.best >= task[2];
    book.best = Math.max(book.best, Math.min(task[2], task[3](r, p, game)));
    const zh = lang === 'zh';
    let gained = game.state === 'won' ? 3 : 0;
    if (game.state === 'won' && r?.chains >= 12) {
      const gold = r.chains >= 25;
      awards.push(zh ? (gold ? '金星灯会' : '银星灯会') : (gold ? 'Gold' : 'Silver'));
      gained += gold ? 5 : 2;
    }
    if (r?.chains >= 1 || (!r && allTricks(p))) {
      gained++;
      if (!(book.collection & (1 << p.skin))) {
        book.collection |= 1 << p.skin;
        awards.push(SKINS[p.skin][zh ? 'zh' : 'en'] + (zh ? '印章' : ' stamp'));
        gained += 2;
      }
    }
    if (!finished && book.best === task[2]) {
      awards.push(zh ? '今日挑战' : 'Daily challenge');
      gained += 5;
    }
    badges.forEach(([cn, en, check], i) => {
      if ((book.badges & (1 << i)) || !check(r, p, game, book.collection)) return;
      book.badges |= 1 << i;
      awards.push(zh ? cn : en);
      gained += 2;
    });
    book.stars = Math.min(9999999, book.stars + gained);
    try { store?.setItem(key, JSON.stringify(book)); } catch { /* keep playing offline */ }
    const result = { ...summary(lang), gained, awards };
    paid.set(game, result);
    return result;
  }
  return { summary, settle };
}
