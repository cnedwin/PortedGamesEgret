import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { HEROINE_IDS } from '../src/data/cast.mjs';
import { highlights } from '../src/data/highlights.mjs';
import { tracks } from '../src/data/speech-tracks.mjs';
import { SCENE_IDS } from '../src/art/scenes.mjs';
import { stops } from '../src/data/trips.mjs';

function bilingual([zh, en]) {
  assert.match(zh, /\p{Script=Han}/u);
  assert.match(en, /[a-z]/i);
  assert.doesNotMatch(en, /\p{Script=Han}/u);
}

test('each route has eight independent memories, two different replies and an unchanged term', () => {
  const backgrounds = new Set([...SCENE_IDS, ...stops, 'pool']);
  const titles = new Set(), endings = new Set();
  assert.deepEqual(Object.keys(highlights).sort(), [...HEROINE_IDS].sort());
  for (const girl of HEROINE_IDS) {
    assert.equal(highlights[girl].length, 8);
    for (const [i, { id, title, scene, light, script }] of highlights[girl].entries()) {
      assert.equal(id, girl + '-' + i);
      bilingual(title);
      titles.add(title[0]);
      assert.ok(backgrounds.has(scene), scene);
      assert.ok(['day','dusk','night'].includes(light));
      assert.deepEqual(script[0], ['music','heart-' + girl]);
      assert.deepEqual(script[1], ['bg',scene,light]);
      assert.equal(script[2][0], 'in');
      assert.equal(script[2][1], girl);
      assert.ok(script.some(([op, effect]) => op === 'fx' && effect === 'heart'));
      const choices = script.filter(([op]) => op === 'pick');
      assert.equal(choices.length, 1);
      const answers = choices[0][1];
      assert.equal(answers.length, 2);
      assert.notDeepEqual(answers[0].t, answers[1].t);
      assert.notDeepEqual(answers[0].then.at(-1), answers[1].then.at(-1));
      for (const answer of answers) {
        assert.equal(answer.fx, undefined);
        bilingual(answer.t);
        assert.equal(answer.then.at(-1)[0], girl);
        const path = script.flatMap(step => step[0] === 'pick' ? answer.then : [step]);
        let lines = 0;
        for (const [op,...args] of path) {
          if (['bg','music','in','voice','fx'].includes(op)) continue;
          assert.ok([girl,'n','me'].includes(op), id + ' ' + op);
          bilingual(args.slice(-2));
          lines++;
        }
        assert.ok(lines >= 6, id);
        endings.add(path.at(-1)[1]);
      }
    }
  }
  assert.equal(titles.size, 56);
  assert.equal(endings.size, 56);
});

test('the 35 new takes and 28 voice notes match the speaker, subtitle, file and mouth track', () => {
  const folder = new URL('../assets/audio/voice/', import.meta.url);
  const { cues } = JSON.parse(readFileSync(new URL('manifest.json', folder), 'utf8'));
  const byId = new Map(cues.map(cue => [cue.id, cue]));
  const voiced = new Set();
  for (const girl of HEROINE_IDS) {
    for (const [index, { script }] of highlights[girl].entries()) {
      let takes = 0;
      for (const [i, [op, id]] of script.entries()) {
        if (op !== 'voice') continue;
        const cue = byId.get(id);
        assert.equal(cue?.speaker, girl, id);
        assert.equal(script[i+1][0], girl);
        assert.equal(script[i+1][2], cue.text);
        assert.equal(cue.file, id + '.mp3');
        const bytes = readFileSync(new URL(cue.file, folder));
        assert.equal(createHash('sha256').update(bytes).digest('hex'), cue.sha256);
        assert.ok(cue.seconds > 1 && cue.seconds < 10);
        assert.ok(Math.abs(tracks[id].length - cue.seconds * 25) <= 1);
        voiced.add(id);
        takes++;
      }
      assert.equal(takes, index === 6 ? 2 : 1);
    }
  }
  assert.equal(voiced.size, 63);
  assert.equal([...voiced].filter(id => id.startsWith('highlight-')).length, 35);
  assert.equal([...voiced].filter(id => id.startsWith('heart-')).length, 28);
});
