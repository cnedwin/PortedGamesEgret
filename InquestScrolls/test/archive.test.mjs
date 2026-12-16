import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';
import { CASES } from '../src/sim/cases/index.mjs';
import { freshCase } from '../src/sim/rules.mjs';
import { say } from '../src/words.mjs';

const { Sprite } = await import('@egret/engine');
const { createKit } = await import('../src/view/ui.mjs');
const { openArchive } = await import('../src/view/archive.mjs');
const wide = { width: 1280, height: 720, css: 1280 };
const tall = { width: 720, height: 1682, css: 411 };
const low = { width: 1934, height: 720, css: 873 };

function solvedCases() {
  return Object.fromEntries(CASES.map(c => [c.id, { ...freshCase(), solved: true, notes: 'note-' + c.id }]));
}

// Exercise the same buttons and focus records as the renderer, with deterministic character advances.
function read(cases, screen, lang = 'zh', saved, current = CASES[5]) {
  let closed = 0, reading;
  const type = {
    measure: (s, size) => [...s].length * size,
    discard(node) { node.dropSemantic?.(); node.parent?.removeChild(node); },
    label(parent, text) {
      const label = new Sprite();
      label.text = () => text;
      parent.addChild(label);
      return label;
    }
  };
  const game = { screen, canvas: { getBoundingClientRect: () => ({ width: screen.css }) }, onTap() {} };
  const book = openArchive(new Sprite(), {
    game, type, kit: createKit(game, type), case: current,
    lang: () => lang, say: key => say(lang, key), progress: () => ({ cases }),
    semantics: { add(node) { reading = node; return { remove() { reading = null; } }; } },
    onClose() { closed++; }, setFocus() {}
  }, saved);
  const name = item => item.sprite.getChildAt(1).text();
  const names = () => book.focus.map(name);
  const tap = text => {
    const control = book.focus.find(f => name(f) === text);
    assert.ok(control, text);
    control.activate();
  };
  return { ...book, names, tap, reading: () => reading.describe().name, closed: () => closed };
}

test('the archive excludes the current, future and unsolved cases even with an outdated bookmark', () => {
  const cases = solvedCases();
  cases.c2.solved = false;
  const before = structuredClone(cases);
  const view = read(cases, tall, 'zh', { caseId: 'c5', section: 'notes' }, CASES[3]);
  assert.equal(view.bookmark().caseId, 'c3');
  for (const i of [1, 3, 4, 5]) assert.ok(!view.names().includes(CASES[i].title.zh));
  assert.ok(!view.names().includes('对勘'));
  view.tap('笔录');
  assert.match(view.reading(), /note-c3/);
  view.tap(CASES[0].title.zh);
  assert.match(view.reading(), /note-c1/);
  view.tap('返回');
  view.close();
  assert.equal(view.closed(), 1);
  assert.deepEqual(cases, before);
  assert.deepEqual(read(cases, wide, 'en', null, CASES[0]).names(), ['Back']);
});

test('only a recorded comparison with both sources read can be revisited, in either language', () => {
  const cases = solvedCases();
  Object.assign(cases.c5, { inference: true, seen: ['roll'] });
  assert.ok(!read(cases, wide, 'en').names().includes('Finding'));
  cases.c5.seen.push('flysickle');
  const before = structuredClone(cases);
  for (const lang of ['zh', 'en']) {
    const book = read(cases, tall, lang);
    book.tap(lang === 'zh' ? '对勘' : 'Finding');
    assert.match(book.reading(), lang === 'zh' ? /名册/ : /register/);
  }
  assert.deepEqual(cases, before);
});

test('a long note keeps its reading position after rotation and rasterises only visible rows', () => {
  const cases = solvedCases();
  cases.c5.notes = Array.from({ length: 400 }, (_, i) => String(i + 1000) + '\n').join('');
  const book = read(cases, tall, 'en');
  book.tap('Notes');
  book.tap('Next');
  const mark = book.bookmark();
  assert.ok(mark.offset > 0);
  assert.ok(book.reading().length < 220);
  const other = read(cases, low, 'en', mark);
  assert.ok(other.reading().includes(cases.c5.notes.slice(mark.offset, mark.offset + 4)));
  other.tap('Prev');
  assert.ok(other.bookmark().offset < mark.offset);
  cases.c5.notes = '。'.repeat(2000);
  const many = read(cases, tall);
  many.tap('笔录');
  assert.ok(many.names().includes('下页'));
  assert.ok(many.reading().length < 600);
});

test('five files and the paging controls fit the portrait, short landscape and desktop panels', () => {
  const cases = solvedCases();
  cases.c5.notes = '文书\n'.repeat(200);
  for (const screen of [wide, tall, low]) for (const lang of ['zh', 'en']) {
    const book = read(cases, screen, lang);
    book.tap(lang === 'zh' ? '笔录' : 'Notes');
    book.tap(lang === 'zh' ? '下页' : 'Next');
    const boxes = [];
    for (const { sprite, w, h } of book.focus) {
      const { x, y } = sprite.localToGlobal(-w / 2, -h / 2);
      assert.ok(Math.min(w, h) * screen.css / screen.width >= 44);
      assert.ok(x >= 0 && y >= 0 && x + w <= screen.width && y + h <= screen.height);
      for (const b of boxes) assert.ok(b.x + b.w <= x || x + w <= b.x || b.y + b.h <= y || y + h <= b.y);
      boxes.push({ x, y, w, h });
    }
  }
});
