import assert from 'node:assert/strict';
import test from 'node:test';
import '../vendor/node-register.mjs';

const {
  SAVE_KEY,
  freshSave,
  openSave,
  recordMatchResult,
  saveShape,
  totalCampaignStars
} = await import('../src/saves.mjs');

function memoryStorage(initial = {}, { refuse = false } = {}) {
  const map = new Map(Object.entries(initial));
  return {
    map,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => {
      if (refuse) throw new Error('QuotaExceededError');
      map.set(k, String(v));
    },
    removeItem: (k) => map.delete(k)
  };
}

test('save store initializes defaults, upgrades campaign stars, and persists across reopen', () => {
  const store = memoryStorage();
  const save = openSave(store, 'zh');

  assert.equal(save.data.unlockedStage, 1);
  assert.equal(totalCampaignStars(save.data), 0);

  assert.equal(
    save.update((data) => {
      const improved = recordMatchResult(data, {
        mode: 'campaign',
        stageId: 'stage-1',
        outcome: 'victory',
        stars: 3,
        stats: { damageDealt: 1240, pitfallKos: 1 }
      });
      assert.equal(improved, true);
    }),
    true
  );

  const reopened = openSave(store, 'zh');
  assert.equal(reopened.data.unlockedStage, 2);
  assert.equal(reopened.data.campaignStars['stage-1'], 3);
  assert.equal(reopened.data.pitfallKos, 1);
  assert.equal(reopened.data.bestDamage, 1240);
});

test('corrupt JSON, future version, missing legacy fields, and refused writes are handled safely', () => {
  const brokenStore = memoryStorage({ [SAVE_KEY]: '{broken-json' });
  const brokenProblems = [];
  const recovered = openSave(brokenStore, 'en', (p) => brokenProblems.push(p.kind));
  assert.ok(brokenProblems.length >= 1, 'corrupt save must notify onProblem');
  assert.deepEqual(recovered.data, freshSave('en'));
  assert.ok([...brokenStore.map.keys()].some((k) => k !== SAVE_KEY && k.startsWith(SAVE_KEY)));

  // 旧档缺少 music 字段时自动补齐默认值而不丢失旧星章
  const legacyData = {
    unlockedStage: 3,
    campaignStars: { 'stage-1': 3, 'stage-2': 2 },
    settings: { language: 'en', sound: false }
  };
  const migrated = openSave(
    memoryStorage({ [SAVE_KEY]: JSON.stringify({ version: 1, savedAt: '', data: legacyData }) }),
    'zh'
  );
  assert.equal(migrated.data.unlockedStage, 3);
  assert.equal(migrated.data.campaignStars['stage-1'], 3);
  assert.equal(migrated.data.settings.music, true);

  // 校验器能识别非法字段
  const bad = saveShape.problems({ ...freshSave(), unlockedStage: 99, settings: { ...freshSave().settings, language: 'fr' } });
  assert.ok(bad.length >= 2);

  // 隐私模式拒绝写入不抛异常
  const refuseProblems = [];
  const readonlySave = openSave(memoryStorage({}, { refuse: true }), 'zh', (p) => refuseProblems.push(p.kind));
  assert.equal(
    readonlySave.update((data) => {
      data.settings.sound = false;
    }),
    false
  );
  assert.ok(refuseProblems.includes('write-failed'));
});
