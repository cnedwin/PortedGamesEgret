// 规则：看过哪些证物、收了哪些词、每个空放了什么、哪一页盖了印、提示到了第几级、判词对不对。
// 全部是普通数据，能存档、能在 Node 里跑，不碰页面也不碰引擎。
// The rules: which evidence has been seen, which words collected, what sits in each blank, which pages are sealed,
// how far the hints have gone, and whether the verdict holds. All of it is plain data that saves and runs in Node,
// touching neither the page nor the engine.
import { blanksOf, evidenceFor } from './audit.mjs';
import { CASES, caseById } from './cases/index.mjs';
import { wordsIn } from './text.mjs';

/** A page is checked when every blank is filled; this many wrong or fewer earns the "close" answer. */
export const NEAR = 2;
export const HINT_LEVELS = 3;

export function freshProgress() {
  return { prologue: false, cases: {} };
}

export function freshCase() {
  return { opened: false, seen: [], found: [], place: {}, sealed: [], tries: {}, hints: 0, hint: null, notes: '', solved: false, verdict: null };
}

/** The state of one case, made on first use. */
export function caseState(progress, id) {
  return (progress.cases[id] ??= freshCase());
}

/** A case is open to play once the case before it is solved. */
export function unlocked(progress, id) {
  const i = CASES.findIndex((c) => c.id === id);
  return i === 0 || (i > 0 && !!progress.cases[CASES[i - 1].id]?.solved);
}

/** The case to resume: the first one not solved, or the last. */
export function currentCase(progress) {
  return (CASES.find((c) => !progress.cases[c.id]?.solved) ?? CASES.at(-1)).id;
}

/** Look at a spot. Returns true the first time. */
export function seeSpot(st, c, spotId) {
  if (!c.spots[spotId] || st.seen.includes(spotId)) return false;
  st.seen.push(spotId);
  return true;
}

/** Words a spot offers, in either language (both mark the same words). */
export function wordsOfSpot(c, spotId) {
  return [...new Set(wordsIn(c.spots[spotId]?.text?.zh ?? ''))];
}

/** Collect a word shown in a spot that has been seen. Returns true when it is new. */
export function collect(st, c, wordId) {
  if (!c.words[wordId] || st.found.includes(wordId)) return false;
  if (!st.seen.some((s) => wordsOfSpot(c, s).includes(wordId))) return false;
  st.found.push(wordId);
  return true;
}

const pageOf = (c, pageId) => c.pages.find((p) => p.id === pageId);

/** The blanks of a page, in order, with the kind each wants. */
export function blanksOfPage(c, pageId) {
  return blanksOf(c)
    .filter((b) => b.page === pageId)
    .map((b) => ({ ...b, kind: c.words[b.answer].kind }));
}

/**
 * Put a word in a blank, or `null` to empty it. Only a collected word of the blank's kind goes in, and nothing
 * changes on a sealed page. Returns true when the blank changed.
 */
export function placeWord(st, c, pageId, blankId, wordId) {
  if (st.sealed.includes(pageId)) return false;
  const blank = blanksOfPage(c, pageId).find((b) => b.id === blankId);
  if (!blank) return false;
  const filled = (st.place[pageId] ??= {});
  if (wordId === null) {
    if (!(blankId in filled)) return false;
    delete filled[blankId];
    return true;
  }
  if (!st.found.includes(wordId) || c.words[wordId]?.kind !== blank.kind) return false;
  if (filled[blankId] === wordId) return false;
  filled[blankId] = wordId;
  return true;
}

export function pageFull(st, c, pageId) {
  const filled = st.place[pageId] ?? {};
  return blanksOfPage(c, pageId).every((b) => filled[b.id]);
}

/**
 * Check a full page. Every blank right seals it; two or fewer wrong is "near"; more is "wrong". How many are wrong is
 * returned for the rules and tests, never shown as a number beyond "two or fewer".
 */
export function checkPage(st, c, pageId) {
  if (!pageOf(c, pageId)) return { result: 'none', wrong: 0 };
  if (st.sealed.includes(pageId)) return { result: 'sealed', wrong: 0 };
  if (!pageFull(st, c, pageId)) return { result: 'incomplete', wrong: 0 };
  const filled = st.place[pageId];
  const wrong = blanksOfPage(c, pageId).filter((b) => filled[b.id] !== b.answer).length;
  st.tries[pageId] = (st.tries[pageId] ?? 0) + 1;
  if (wrong === 0) {
    st.sealed.push(pageId);
    if (st.hint?.page === pageId) st.hint = null;
    if (!c.verdict && c.pages.every((p) => st.sealed.includes(p.id))) st.solved = true;
    return { result: 'sealed', wrong };
  }
  return { result: wrong <= NEAR ? 'near' : 'wrong', wrong };
}

/** Every page sealed: the case is closed, or (for the last case) the verdict can be written. */
export const pagesDone = (st, c) => c.pages.every((p) => st.sealed.includes(p.id));

// The location can be a clue even where the exhibit title would give the answer away.
const CLUES = {
  'c2/boat': { zh: '岸边系缆处', en: 'The mooring by the bank' },
  'c2/bales': { zh: '杜家纸坊的封条', en: 'The seal of the Du paper mill' },
  'c3/ewer': { zh: '点茶用的器物', en: 'The vessel used to pour the tea' },
  'c4/knives': { zh: '案头空着的一格', en: 'The empty slot on the workbench' },
  'c5/purse': { zh: '死者腰间的物件', en: 'What hangs at the dead man’s waist' },
  'c6/inkstone': { zh: '书案上磨墨的地方', en: 'Where ink is ground on the desk' },
  'c6/brazier': { zh: '残信所在之处', en: 'Where the half-burned letter lay' }
};

/**
 * A dossier can ask about a particular blank. When the first clue takes the player back to the scene,
 * the next request follows the same unfinished page and blank, even after a reload. Never single out
 * a wrong answer on a full page. Only the player may choose which filled blank to revisit.
 */
export function nextHint(st, c, focusPage, focusBlank) {
  const available = (id) => !st.sealed.includes(id) && pageOf(c, id);
  const page = available(focusPage) || available(st.hint?.page) || c.pages.find((p) => available(p.id));
  if (!page) return null;
  const blanks = blanksOfPage(c, page.id);
  const filled = st.place[page.id] ?? {};
  const previous = st.hint?.page === page.id && blanks.find((b) => b.id === st.hint.blank);
  const chosen = focusPage === page.id && blanks.find((b) => b.id === focusBlank);
  const blank = chosen || (previous && !filled[previous.id] && previous) || blanks.find((b) => !filled[b.id]) || previous || blanks[0];
  const level = previous === blank ? Math.min(HINT_LEVELS, st.hint.level + 1) : 1;

  // Some testimony proves a fact but only a register gives the collectible name.
  // A narrow view can frame just the first exhibit, so lead with a source of the missing slip.
  const spots = evidenceFor(c, blank);
  if (!st.found.includes(blank.answer)) {
    const offers = (id) => wordsOfSpot(c, id).includes(blank.answer);
    const source = spots.find(offers) ?? Object.keys(c.spots).find(offers);
    if (source && spots[0] !== source) {
      if (spots.includes(source)) spots.splice(spots.indexOf(source), 1);
      spots.unshift(source);
    }
  }
  const names = spots.map((id) => CLUES[c.id + '/' + id] ?? c.spots[id].title);
  const evidenceNames = { zh: names.map((s) => s.zh), en: names.map((s) => s.en) };
  st.hint = { page: page.id, blank: blank.id, level };
  st.hints++;
  return { ...st.hint, spots, evidenceNames, why: blank.why };
}

// Fold only spelling variants used by this casebook. Never change what the player wrote in the save.
const VARIANTS = {
  陸: '陆', 馮: '冯', 祿: '禄', 韋: '韦', 孫: '孙', 遠: '远', 錢: '钱', 張: '张',
  吳: '吴', 謙: '谦', 鄭: '郑', 劉: '刘', 趙: '赵', 馬: '马', 滿: '满',
  偽: '伪', 僞: '伪', 會: '会', 鈔: '钞', 殺: '杀', 滅: '灭', 謀: '谋', 財: '财',
  檢: '检', 驗: '验', 屍: '尸', 實: '实', 書: '书', 並: '并', 無: '无', 沒: '没'
};
const normalize = (s) => String(s ?? '').normalize('NFKC').toLowerCase().replace(/\p{Script=Han}/gu, (ch) => VARIANTS[ch] ?? ch);
const squash = (s) => s.toLowerCase().replace(/[\s\p{P}\p{S}]/gu, '');
const denied = (s) => /不是|并非|未曾|没有|不曾|无罪|无关|否认|\b(?:no|not|never|neither|innocent|without|denied|didn't)\b/u.test(s);

// The case defines the charge groups and threshold. Match stems only as complete words or phrases.
// In particular, 自杀 is not a murder charge, and "discovery" and "information" do not allege false reports.
const PHRASES = {
  伪造会子: /(?:伪造|私印|印制|造假)(?:会子|纸币)|假钞/,
  杀: /刺杀|杀害|杀死|暗杀|行凶/,
  指使: /指使(?:他人|人)?(?:害人|行凶|行刺)/,
  格目: /格目|(?:篡改|伪造|代填|改写)(?:检验)?(?:文书|供词|认罪书|案卷)/,
  counterfeit: /\bcounterfeit(?:s|ing|ed)?\b/,
  forgednote: /\bforged\s*(?:notes?|banknotes?|paper money|currency|bills?)\b/,
  forgingnote: /\bforging\s*(?:notes?|banknotes?|paper money|currency|bills?)\b/,
  fakenote: /\bfake\s*(?:notes?|banknotes?|paper money|currency|bills?)\b/,
  murder: /\b(?:murder(?:s|ed|ing)?|homicide)\b/,
  kill: /\bkill(?:s|ed|ing|ings)?\b/,
  silenc: /\bsilenc(?:e|es|ed|ing)\b/,
  cover: /\bcover(?:ed|ing)?\s*up\b/,
  inquest: /\binquests?\b/,
  form: /\bforms?\b/,
  record: /\brecords?\b/,
  report: /\breports?\b/
};

function countCharges(groups, answer) {
  const clauses = answer.split(/[,.!?;，。！？；\n]+/).filter((s) => !denied(s));
  const text = clauses.join(' ').replace(/[-‐–—]/gu, ' ');
  const compact = squash(text);
  return groups.filter((group) => group.some((word) => {
    const pattern = PHRASES[word];
    if (/^[a-z]/.test(word)) return pattern ? pattern.test(text) : text.split(/[^a-z]+/).includes(word);
    return pattern ? pattern.test(compact) : compact.includes(word);
  })).length;
}

/** Every person's name in the book, in both languages, squashed: no name field may hold someone else's as well. */
const NAMES = [...new Set(CASES.flatMap((c) => Object.values(c.words).filter((w) => w.kind === 'person').flatMap((w) => [squash(w.zh), squash(w.en)])))];

/**
 * Judge a written verdict. A named field holds if one of its accepted spellings appears in what was written and no
 * other person's name does (writing every name is not an answer); the crimes hold if enough of the groups each have
 * one of their words. Only "holds" or "does not" goes back to the player.
 */
export function judgeVerdict(c, answers) {
  const v = c.verdict;
  const fields = {};
  for (const f of v.fields) {
    const written = normalize(answers?.[f.id]);
    if (f.groups) fields[f.id] = countCharges(f.groups, written) >= f.need;
    else {
      const said = squash(written);
      const accepted = f.accept.map(squash);
      const others = NAMES.filter((n) => !accepted.some((a) => a.includes(n) || n.includes(a)));
      fields[f.id] = !denied(written) && said.length > 0 && accepted.some((a) => said.includes(a)) && !others.some((n) => said.includes(n));
    }
  }
  return { ok: Object.values(fields).every(Boolean), fields };
}

/** Submit the verdict. The case closes when it holds. */
export function submitVerdict(st, c, answers) {
  if (!c.verdict || !pagesDone(st, c)) return { ok: false, fields: {} };
  const judged = judgeVerdict(c, answers);
  st.verdict = { answers: { ...answers }, ok: judged.ok };
  if (judged.ok) st.solved = true;
  return judged;
}

/** How far a case has gone, for its card on the case list. */
export function summary(progress, id) {
  const c = caseById(id),
    st = progress.cases[id];
  return {
    unlocked: unlocked(progress, id),
    solved: !!st?.solved,
    sealed: st?.sealed.length ?? 0,
    pages: c.pages.length,
    found: st?.found.length ?? 0,
    words: Object.keys(c.words).length,
    hints: st?.hints ?? 0
  };
}
