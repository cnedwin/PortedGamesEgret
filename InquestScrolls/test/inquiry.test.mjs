import '../vendor/node-register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { CASES } from '../src/sim/cases/index.mjs';
import { freshCase } from '../src/sim/rules.mjs';
import { compare, inquiry, QUESTIONS } from '../src/sim/inquiry.mjs';
const { freshSave, saveIsWhole } = await import('../src/saves.mjs');

test('each investigation has one optional two-way link, only after reading both exhibits', () => {
  for (const c of CASES) {
    const [left, right] = QUESTIONS[c.id];
    const st = freshCase();
    assert.ok(c.spots[left] && c.spots[right]);
    st.seen.push(left);
    assert.equal(compare(c, st, left, right), false);
    assert.equal(compare(c, st, left, left), false);
    assert.equal(inquiry(c, st, 'zh').finding, '');
    st.seen = Object.keys(c.spots);
    const prior = structuredClone(st);
    for (const a of st.seen) for (const b of st.seen)
      assert.equal(compare(c, st, a, b), a === left && b === right || a === right && b === left);
    assert.deepEqual(st, { ...prior, inference: true });
    for (const lang of ['zh', 'en']) {
      const { question, finding } = inquiry(c, JSON.parse(JSON.stringify(st)), lang);
      assert.ok(question && finding);
      assert.equal(/[\u4e00-\u9fff]/.test(question + finding), lang === 'zh');
    }
    const save = freshSave();
    save.progress.cases[c.id] = prior;
    assert.ok(saveIsWhole(save));
    save.progress.cases[c.id] = st;
    assert.ok(saveIsWhole(save));
  }
});
