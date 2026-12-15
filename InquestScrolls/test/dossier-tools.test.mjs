import test from 'node:test';
import assert from 'node:assert/strict';
import { CASES } from '../src/sim/cases/index.mjs';
import { blanksOfPage, checkPage, freshCase, placeWord } from '../src/sim/rules.mjs';
import { KINDS } from '../src/sim/kinds.mjs';
import { draftEdits, passage, slipPages, tapArea } from '../src/view/dossier-tools.mjs';

test('draft undo separates pages and restores replacements, clears and wrong guesses', () => {
  const c = CASES[0];
  const st = freshCase();
  st.found = ['aman', 'sunda', 'sash'];
  const draft = draftEdits(st, c);
  assert.equal(draft.undo('p1'), false);
  assert.equal(draft.put('p1', 'b1', 'sunda'), true);
  assert.equal(draft.put('p1', 'b1', 'sash'), false);
  assert.equal(draft.put('p1', 'b1', 'aman'), true);
  assert.equal(draft.put('p1', 'b1', null), true);
  assert.equal(draft.put('names', 'sunda', 'sunda'), true);
  assert.equal(draft.undo('p1'), true);
  assert.equal(st.place.p1.b1, 'aman');
  assert.equal(draft.undo('p1'), true);
  assert.equal(st.place.p1.b1, 'sunda');
  assert.equal(draft.undo('p1'), true);
  assert.equal(draft.canUndo('p1'), false);
  assert.deepEqual(st.place.names, { sunda: 'sunda' });
  assert.equal(draft.canUndo('names'), true);
  assert.equal(draftEdits(st, c).canUndo('names'), false);
});

test('no edit or reversal can change a sealed page or create a new save field', () => {
  for (const c of CASES) {
    const st = freshCase();
    const original = Object.keys(st);
    st.found = Object.keys(c.words);
    const draft = draftEdits(st, c);
    for (const { id } of c.pages) {
      const blanks = blanksOfPage(c, id);
      for (const blank of blanks) assert.equal(draft.put(id, blank.id, blank.answer), true);
      assert.equal(checkPage(st, c, id).result, 'sealed');
      const sealed = structuredClone(st);
      assert.equal(draft.put(id, blanks[0].id, null), false);
      assert.equal(draft.canUndo(id), false);
      assert.equal(draft.undo(id), false);
      assert.deepEqual(st, sealed);
      assert.deepEqual(Object.keys(st), original);
    }
  }
});

test('a missing word occupies a real labelled range in both languages, without exposing the answer', () => {
  for (const c of CASES) {
    const st = freshCase();
    st.found = Object.keys(c.words);
    for (const p of c.pages.filter(p => !p.names)) {
      const blanks = blanksOfPage(c, p.id);
      for (const [i, b] of blanks.entries()) {
        if (i % 2) placeWord(st, c, p.id, b.id, b.answer);
        for (const lang of ['zh', 'en']) {
          const filled = st.place[p.id] ?? {};
          const doc = passage(p.text[lang], filled, c.words, lang, blanks);
          assert.equal(doc.blanks.length, blanks.length);
          for (const range of doc.blanks) {
            const kind = blanks.find(b => b.id === range.id).kind;
            const label = KINDS[kind][lang];
            assert.equal(range.word, filled[range.id] ?? null);
            assert.equal(doc.plain.slice(range.start, range.end), range.word
              ? c.words[range.word][lang]
              : lang === 'zh' ? '【' + label + '】' : '[' + label + ']');
          }
        }
      }
    }
  }
});

test('a crowded pouch keeps every slip visible on exactly one sheet, without overlaps or clipped rows', () => {
  for (const [w, h, row] of [[420, 486, 54], [420, 412, 98], [632, 254, 82]]) {
    const items = Array.from({ length: 33 }, (_, id) => ({ id, w: 110 + id % 5 * 74 }));
    const pages = slipPages(items, w, h, row, 10);
    assert.ok(pages.length > 1);
    assert.deepEqual(pages.flat().map(p => p.id), items.map(p => p.id));
    for (const sheet of pages) {
      for (const [index, { id, x, y }] of sheet.entries()) {
        assert.ok(x >= 0 && x + items[id].w <= w && y >= 0 && y + row <= h);
        const prev = sheet[index - 1];
        if (prev) assert.ok(prev.y + row <= y || prev.x + items[prev.id].w <= x);
      }
    }
  }
  assert.deepEqual(slipPages([], 400, 360, 82, 10), [[]]);
});

test('a tap near the edge of a short word cannot land on its neighbour', () => {
  const page = { w: 500, h: 300 };
  const rects = [
    { x: 0, y: 65, w: 55, h: 30 }, { x: 90, y: 65, w: 36, h: 30 },
    { x: 79, y: 109, w: 68, h: 32 }, { x: 440, y: 260, w: 60, h: 40 },
    { x: 260, y: 130, w: 45, h: 40 }
  ];
  const hits = rects.map(r => {
    const { ox, oy, w, h } = tapArea(r, rects, page, 82);
    assert.ok(ox <= 0 && oy <= 0 && ox + w >= r.w && oy + h >= r.h);
    const x = r.x + ox, y = r.y + oy;
    assert.ok(x >= 0 && y >= 48 && x + w <= page.w && y + h <= page.h);
    return { x, y, w, h };
  });
  for (const a of hits) for (const b of hits) if (a !== b) {
    assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y);
  }
  assert.equal(hits.at(-1).h, 82);
  assert.equal(hits.at(-1).w, 82);
});
