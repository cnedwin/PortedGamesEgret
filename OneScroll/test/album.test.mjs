import assert from 'node:assert/strict';
import { test } from 'node:test';
import { emptyAlbum, loadAlbum, mergeAlbum, saveAlbum, SEALS, STORAGE_KEY } from '../src/scroll-album.mjs';

function memoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem(key) { return map.has(key) ? map.get(key) : null; },
    setItem(key, value) { map.set(key, String(value)); },
  };
}

test('album save and load persist seals, endings, runs and highest rank across sessions', () => {
  const storage = memoryStorage();
  assert.deepEqual(loadAlbum(storage), emptyAlbum());

  const first = mergeAlbum(loadAlbum(storage), {
    seals: ['stele', 'reflection'],
    ending: 'boat',
    rank: '佳品',
    vermilionPrinted: false,
    completed: true,
  });
  saveAlbum(storage, first);

  const restored = loadAlbum(storage);
  assert.deepEqual(restored.seals, ['reflection', 'stele']);
  assert.deepEqual(restored.endings, ['boat']);
  assert.equal(restored.bestRank, '佳品');
  assert.equal(restored.vermilionMastered, false);
  assert.equal(restored.runs, 1);

  const second = mergeAlbum(restored, {
    seals: ['collate', 'pigment', 'tofu', 'arch', 'stele'],
    ending: 'scroll',
    rank: '神品',
    vermilionPrinted: true,
    completed: true,
  });
  saveAlbum(storage, second);

  const third = mergeAlbum(loadAlbum(storage), {
    seals: ['reflection'],
    ending: 'artist',
    rank: '妙品',
    vermilionPrinted: false,
    completed: true,
  });
  saveAlbum(storage, third);

  const finalAlbum = loadAlbum(storage);
  assert.deepEqual(finalAlbum.seals, SEALS.map(item => item.id));
  assert.deepEqual(finalAlbum.endings, ['boat', 'artist', 'scroll']);
  assert.equal(finalAlbum.bestRank, '神品');
  assert.equal(finalAlbum.vermilionMastered, true);
  assert.equal(finalAlbum.runs, 3);
});

test('corrupted or restricted storage falls back cleanly to an empty album', () => {
  const broken = memoryStorage({ [STORAGE_KEY]: '{not-valid-json' });
  assert.deepEqual(loadAlbum(broken), emptyAlbum());
  assert.deepEqual(loadAlbum(null), emptyAlbum());

  const readOnly = {
    getItem() { throw new Error('blocked'); },
    setItem() { throw new Error('quota'); },
  };
  assert.deepEqual(loadAlbum(readOnly), emptyAlbum());
  const saved = saveAlbum(readOnly, { seals: ['stele', 'unknown'], endings: ['scroll', 'bad'], bestRank: '神品', runs: 2 });
  assert.deepEqual(saved.seals, ['stele']);
  assert.deepEqual(saved.endings, ['scroll']);
  assert.equal(saved.bestRank, '神品');
});
