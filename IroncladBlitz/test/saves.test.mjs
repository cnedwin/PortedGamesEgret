// 存档测试：新档、设置持久化、战役解锁与首领战绩记录、坏档另存恢复、版本过新重置、旧档补全缺省字段、只读存储降级。
// Save store tests: fresh profile, settings, campaign progression & boss kills, broken JSON quarantine, version checks, schema upgrade and read-only storage.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';

const { SAVE_KEY, freshSave, openSave, recordBattleResult, recordRound, saveShape } = await import('../src/saves.mjs');

function memory(initial = {}, { refuse = false } = {}) {
  const items = new Map(Object.entries(initial));
  return {
    items,
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => {
      if (refuse) throw new Error('QuotaExceededError');
      items.set(key, String(value));
    },
    removeItem: (key) => void items.delete(key)
  };
}

test('a fresh save speaks the page language and starts at sector 1 with M4-Bulldog', () => {
  const save = openSave(memory(), 'en');
  assert.deepEqual(save.data, freshSave('en'));
});

test('settings, campaign unlocks, boss kills and best time survive reopening', () => {
  const storage = memory(),
    save = openSave(storage);
  assert.equal(
    save.update((data) => {
      data.settings.language = 'en';
      data.selectedChassis = 'phantom';
      recordBattleResult(data, { victory: true, mode: 'campaign', stage: 1, score: 1840, seconds: 12.34, isBoss: true });
    }),
    true
  );
  const again = openSave(storage);
  assert.equal(again.data.settings.language, 'en');
  assert.equal(again.data.selectedChassis, 'phantom');
  assert.equal(again.data.unlockedStage, 2);
  assert.equal(again.data.bestScore, 1840);
  assert.equal(again.data.bossClears, 1);
  assert.equal(again.data.best, 12.3);
  assert.equal(again.data.plays, 1);
});

test('only a faster round is a new best', () => {
  const data = freshSave();
  assert.equal(recordRound(data, 20), true);
  assert.equal(recordRound(data, 25), false);
  assert.equal(recordRound(data, 15), true);
  assert.equal(data.best, 15);
  assert.equal(data.plays, 3);
});

test('a broken save is started again and the old text kept aside', () => {
  const problems = [],
    storage = memory({ [SAVE_KEY]: '{not json' }),
    save = openSave(storage, 'zh', (problem) => problems.push(problem.kind));
  assert.deepEqual(save.data, freshSave('zh'));
  assert.ok(problems.length > 0);
  assert.ok([...storage.items.keys()].some((key) => key !== SAVE_KEY && key.startsWith(SAVE_KEY)));
});

test('a save of another shape or from a newer build is started again', () => {
  const wrong = openSave(memory({ [SAVE_KEY]: JSON.stringify({ version: 1, savedAt: '', data: { best: 'fast' } }) }));
  assert.equal(wrong.data.best, null);
  const problems = [],
    newer = openSave(memory({ [SAVE_KEY]: JSON.stringify({ version: 99, savedAt: '', data: freshSave() }) }), 'zh', (problem) => problems.push(problem.kind));
  assert.equal(newer.data.plays, 0);
  assert.ok(problems.includes('too-new'));
});

test('a save from before new fields existed keeps what it has and receives defaults', () => {
  const old = { best: 10, plays: 2, settings: { language: 'en', sound: false } },
    problems = [],
    save = openSave(memory({ [SAVE_KEY]: JSON.stringify({ version: 1, savedAt: '', data: old }) }), 'zh', (problem) => problems.push(problem.kind));
  assert.equal(save.data.best, 10);
  assert.equal(save.data.plays, 2);
  assert.equal(save.data.unlockedStage, 1);
  assert.equal(save.data.selectedChassis, 'bulldog');
  assert.equal(save.data.settings.language, 'en');
  assert.equal(save.data.settings.sound, false);
  assert.equal(save.data.settings.music, true);
  assert.equal(save.data.settings.reducedMotion, false);
  assert.deepEqual(problems, []);
  const invalid = saveShape.problems({
    ...freshSave(),
    plays: 1.5,
    settings: { ...freshSave().settings, language: 'fr' }
  });
  assert.ok(invalid.some((s) => s.startsWith('plays:')));
  assert.ok(invalid.some((s) => s.startsWith('settings.language:')));
});

test('a storage that refuses to write does not stop the game', () => {
  const problems = [],
    save = openSave(memory({}, { refuse: true }), 'zh', (problem) => problems.push(problem.kind));
  assert.equal(
    save.update((data) => {
      data.settings.sound = false;
    }),
    false
  );
  assert.equal(save.data.settings.sound, false);
  assert.ok(problems.includes('write-failed'));
});
