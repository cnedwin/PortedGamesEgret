import test from 'node:test';
import assert from 'node:assert/strict';
import { HEROINE_IDS } from '../src/data/cast.mjs';
import { TOGETHER } from '../src/data/together.mjs';
import { SCENE_IDS } from '../src/art/scenes.mjs';
import { stops } from '../src/data/trips.mjs';

function pair(words) {
  assert.equal(words.length, 2);
  assert.match(words[0], /\p{Script=Han}/u);
  assert.match(words[1], /[A-Za-z]/);
  assert.doesNotMatch(words[1], /\p{Script=Han}/u);
}

test('six distinct, bilingual moments per couple use available backdrops and the right theme', () => {
  const locations = new Set([...SCENE_IDS, ...stops, 'lounge']);
  const titles = [new Set(), new Set()];
  assert.deepEqual(Object.keys(TOGETHER).sort(), [...HEROINE_IDS].sort());
  for (const girl of HEROINE_IDS) {
    assert.equal(TOGETHER[girl].length, 6);
    for (const { title, scene, light, script } of TOGETHER[girl]) {
      pair(title);
      title.forEach((name, i) => {
        assert.ok(!titles[i].has(name), name);
        titles[i].add(name);
      });
      assert.ok(locations.has(scene), scene);
      assert.ok(['day', 'dusk', 'night'].includes(light), light);
      assert.deepEqual(script[0], ['music', 'heart-' + girl]);
      assert.deepEqual(script[1], ['bg', scene, light]);
      assert.deepEqual(script[2].slice(0, 2), ['in', girl]);
    }
  }
});

test('all 84 answers speak in both languages without committing points or story state', () => {
  for (const [girl, scenes] of Object.entries(TOGETHER)) {
    for (const { title, script } of scenes) {
      const questions = script.filter(([op]) => op === 'pick');
      assert.equal(questions.length, 1, title[0]);
      const answers = questions[0][1];
      assert.equal(answers.length, 2);
      for (const key of [0, 1]) {
        assert.notEqual(answers[0].t[key], answers[1].t[key], title[key]);
        assert.notEqual(answers[0].then[1][key + 2], answers[1].then[1][key + 2], title[key]);
      }
      for (const answer of answers) {
        assert.deepEqual(Object.keys(answer).sort(), ['t', 'then']);
        pair(answer.t);
        assert.equal(answer.then.length, 2);
        assert.deepEqual(answer.then[0], ['me', ...answer.t]);
        assert.equal(answer.then[1][0], girl);
        for (const [op, ...args] of script.slice(3).flatMap(step => step[0] === 'pick' ? answer.then : [step])) {
          if (op === 'fx') assert.deepEqual(args, ['heart']);
          else {
            assert.ok([girl, 'n', 'me'].includes(op), op);
            pair(op === girl ? args.slice(1) : args);
          }
        }
      }
    }
  }
});
