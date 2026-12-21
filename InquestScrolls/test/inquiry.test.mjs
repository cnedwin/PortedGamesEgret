import '../vendor/node-register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { CASES } from '../src/sim/cases/index.mjs';
import { freshCase } from '../src/sim/rules.mjs';
import { compare, inquiry, QUESTIONS } from '../src/sim/inquiry.mjs';
const { freshSave, saveIsWhole } = await import('../src/saves.mjs');

test('each investigation has a primary two-way link, only after reading both exhibits', () => {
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
      assert.equal(compare(c, st, a, b), a === left && b === right || a === right && b === left || c.id==='c1' && ['rope/vat','vat/rope'].includes(a+'/'+b));
    assert.deepEqual(st, { ...prior, inference: true,...(c.id==='c1'?{widthCompared:true}:{}) });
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

test('width comparison is independent of the original discovery and never fills an answer',()=>{
  for(const ids of [['rope','vat'],['vat','rope']]){
    const st={...freshCase(),notes:'retained',seen:['body','form',ids[0]],inference:true};
    assert.equal(compare(CASES[0],st,...ids),false);
    st.seen.push(ids[1]);
    const previous=structuredClone(st);
    assert.ok(compare(CASES[0],st,...ids));
    assert.deepEqual(st,{...previous,widthCompared:true});
  }
});
