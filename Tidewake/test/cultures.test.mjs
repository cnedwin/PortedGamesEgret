import test from 'node:test';
import assert from 'node:assert/strict';
import { culture } from '../src/sim/cultures.mjs';

// Index order is shared with the chart, portrait atlas and saved cargo.
const ports = [
  '马尼拉',
  '望加锡',
  '科泽科德',
  '加勒',
  '马斯喀特',
  '亚丁',
  '基尔瓦',
  '莫桑比克岛',
  '开普敦',
  '埃尔米纳',
  '里斯本',
  '阿姆斯特丹',
  '马赛',
  '亚历山大',
  '哈瓦那',
  '卡塔赫纳',
  '萨尔瓦多',
  '蒙得维的亚',
  '瓦尔帕莱索',
  '卡亚俄',
  '阿卡普尔科',
  '檀香山',
  '悉尼',
  '帕皮提',
];
test('regional letters never replace the founding ports and their chapters', () => {
  for (const id of [0, 1, 2, 3, 28, 4.2, '4', null, undefined, NaN]) assert.equal(culture(id), null);
  ports.forEach((port, index) => {
    assert.equal(culture(index + 4).port, port);
    assert.ok(Object.isFrozen(culture(index + 4)));
  });
});
for (const lang of ['zh', 'en']) {
  const values = ports.map((_, i) => culture(i + 4, lang));
  test('each harbour has its own people, goods, sights, investigation and branching story · ' + lang, () => {
    for (const key of ['port', 'name', 'job', 'goods', 'wonder', 'headline', 'detail', 'afterLeft', 'afterRight']) {
      assert.equal(new Set(values.map((p) => p[key])).size, ports.length, key);
    }
    for (const p of values) {
      for (const [key, s] of Object.entries(p)) {
        assert.ok(typeof s === 'string' && s.length > 0 && s.trim() === s && !/[\r\n]/u.test(s), key);
        const cap = key.startsWith('label') ? (lang === 'zh' ? 5 : 12) : lang === 'zh' ? 24 : 52;
        assert.ok([...s].length <= cap, p.port + ' ' + key + ' > ' + cap);
        if (lang === 'en') assert.doesNotMatch(s, /\p{Script=Han}/u);
      }
      for (const [a, b] of [
        ['label1', 'label2'],
        ['left', 'right'],
        ['afterLeft', 'afterRight'],
      ]) {
        assert.notEqual(p[a], p[b]);
      }
    }
  });
  test('each neighbouring pair shares one distinct local ship plan and corsair banner · ' + lang, () => {
    for (const key of ['region', 'ship', 'pirate']) {
      assert.equal(new Set(values.map((p) => p[key])).size, 12, key);
      for (let i = 0; i < values.length; i += 2) assert.equal(values[i][key], values[i + 1][key]);
    }
  });
}
