import test from 'node:test';
import assert from 'node:assert/strict';
import { translate } from '../src/english.mjs';
import { t } from '../src/locale.mjs';
import * as campaign from '../src/sim/data.mjs';
import * as equipment from '../src/sim/arsenal.mjs';
import { OATHS } from '../src/sim/oath-data.mjs';

test('English covers campaign, arsenal and all oath verses without modifying the source', () => {
  const strings = new Set();
  function visit(value) {
    if (typeof value === 'string' && /\p{Script=Han}/u.test(value)) strings.add(value);
    if (value && typeof value === 'object') Object.values(value).forEach(visit);
  }
  visit([campaign, equipment, OATHS]);
  assert(strings.size > 300);
  for (const text of strings) {
    assert.equal(t(text), text);
    assert.match(translate(text), /[a-z]/i, text);
    assert.doesNotMatch(translate(text), /\p{Script=Han}/u, text);
  }
});

test('dynamic numbers, talk prompts and equipment names use complete phrases', () => {
  assert.equal(translate('与姜尚交谈，快捷键 E'), 'Talk to Jiang Shang, key E');
  assert.equal(translate('玄甲晋升至 10 级'), 'Warden reached Lv.10');
  assert.equal(translate('已保存 · 存档 3'), 'Saved · Slot 3');
  assert.equal(translate('合成配方 · 精锻副手 ▾'), 'Recipes · Forged Offhand ▾');
  assert.equal(translate('气血 40 / 130   铜钱 8 文'), 'HP 40 / 130   8 gold');
  assert.equal(translate('Pick 2/3'), 'Pick 2/3');
  assert.equal(translate('尚未收录'), '尚未收录');
});
