import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BEFORE, ENDING, INTRO_LINES, SPEAKERS } from '../src/story.mjs';
import { CHALLENGES } from '../src/challenges.mjs';
import { CLUES } from '../src/clues.mjs';
import { dialogueBreak, english, enClues, enEnding, enGoals, enIntro, enLines, enNames } from '../src/language.mjs';

const levels = JSON.parse(readFileSync(new URL('../levels/levels.json', import.meta.url), 'utf8'));
const checkText = text => {
  assert.equal(typeof text, 'string');
  assert.ok(text.trim().length);
  assert.doesNotMatch(text, /\p{Script=Han}/u);
};

test('default locale and complete English catalogue for every puzzle and seal', () => {
  assert.equal(english, false);
  assert.deepEqual(Object.keys(enGoals), Object.keys(CHALLENGES));
  assert.deepEqual(Object.keys(enClues), Object.keys(CLUES));
  for (const { id, en } of levels) {
    checkText(en);
    checkText(enClues[id]);
    assert.equal(enGoals[id].length, 2);
    enGoals[id].forEach(checkText);
  }
});

test('prologue cues, portraits and word-safe line breaks cover the full story', () => {
  assert.deepEqual(Object.keys(enNames), Object.keys(SPEAKERS));
  Object.values(enNames).forEach(checkText);
  assert.equal(enIntro.length, INTRO_LINES.length);
  enIntro.forEach(checkText);
  assert.equal(enLines.length, levels.length);
  for (const [index, lines] of [...enLines, enEnding].entries()) {
    assert.equal(lines.length, (index === levels.length ? ENDING : BEFORE[index]).length);
    for (const line of lines) {
      checkText(line);
      const divider = dialogueBreak(line);
      assert.ok(divider > 0 && (divider === line.length || line[divider] === ' '));
      assert.ok(Math.max(divider, line.length - divider) <= 46, line);
    }
  }
});
