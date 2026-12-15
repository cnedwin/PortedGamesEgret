// 卷宗草稿只在本次翻阅时可撤销。写入、清空和还原都经过同一条规则，不能动已盖印的页。
// Undo is local to this reading. Every edit and reversal follows the same rules, including the seal.
import { placeWord } from '../sim/rules.mjs';
import { fillDossier } from '../sim/text.mjs';
import { KINDS } from '../sim/kinds.mjs';

export function draftEdits(st, c) {
  const pages = new Map();
  return {
    put(page, blank, id) {
      const previous = st.place[page]?.[blank] ?? null;
      if (!placeWord(st, c, page, blank, id)) return false;
      if (!pages.has(page)) pages.set(page, []);
      const changes = pages.get(page);
      changes.push({ blank, previous });
      if (changes.length > 64) changes.shift();
      return true;
    },
    canUndo(page) {
      return !!pages.get(page)?.length && !st.sealed.includes(page);
    },
    undo(page) {
      const changes = pages.get(page);
      const last = changes?.at(-1);
      if (!last || !placeWord(st, c, page, last.blank, last.previous)) return false;
      changes.pop();
      return true;
    }
  };
}

// 空白标签用实字排版，以免换行时行尾空格被裁掉。标签只写类别，绝不带答案。
// Category labels give each blank real glyphs, even at a line break where trailing spaces can disappear.
export function passage(text, filled, words, lang, kinds) {
  const values = { ...filled };
  const labels = { ...words };
  for (const { id, kind } of kinds) {
    if (values[id]) continue;
    const key = '@' + kind;
    values[id] = key;
    labels[key] = { zh: '【' + KINDS[kind].zh + '】', en: '[' + KINDS[kind].en + ']' };
  }
  const doc = fillDossier(text, values, labels, lang, '');
  for (const blank of doc.blanks) blank.word = filled[blank.id] ?? null;
  return doc;
}

// 每页都显示完整的一行，不让拖词和滚动争同一根手指。
// Page whole rows, so paging and dragging a slip never compete for the same finger.
export function slipPages(items, width, height, rowHeight, gap) {
  const pages = [[]];
  let x = 0, y = 0;
  for (const { id, w } of items) {
    if (x && x + w > width) {
      x = 0;
      y += rowHeight + gap;
    }
    if (y + rowHeight > height) {
      y = 0;
      pages.push([]);
    }
    pages.at(-1).push({ id, x, y });
    x += w + gap;
  }
  return pages;
}
// Extend taps beyond the text, stopping at page edges and midway to any neighbouring blank.
// The coloured line itself keeps its original ink bounds.
export function tapArea(r, all, page, size) {
  const dx = Math.max(0, (size - r.w) / 2), dy = Math.max(0, (size - r.h) / 2);
  let x = Math.max(0, r.x - dx), y = Math.max(48, r.y - dy);
  let right = Math.min(page.w, r.x + r.w + dx), bottom = Math.min(page.h, r.y + r.h + dy);
  for (const q of all) {
    if (q === r) continue;
    if (q.y + q.h <= r.y || q.y >= r.y + r.h) {
      const gap = Math.max(q.x - r.x - r.w, r.x - q.x - q.w);
      if (gap >= dx + Math.max(0, (size - q.w) / 2)) continue;
      if (q.y < r.y) y = Math.max(y, (r.y + q.y + q.h) / 2);
      else bottom = Math.min(bottom, (r.y + r.h + q.y) / 2);
    } else if (q.x + q.w <= r.x) x = Math.max(x, (q.x + q.w + r.x) / 2);
    else if (q.x >= r.x + r.w) right = Math.min(right, (r.x + r.w + q.x) / 2);
  }
  return { ox: x - r.x, oy: y - r.y, w: right - x, h: bottom - y };
}
