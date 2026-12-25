import assert from 'node:assert/strict';
import { test } from 'node:test';
import { prepareScene, sceneQuality } from '../src/engine/scene-quality.mjs';

test('sharp campus paintings use extra detail only with enough pixels and room', () => {
  const canvas = { width: 1920, height: 1080 };
  const painting = { naturalWidth: 1536, naturalHeight: 1024 };
  assert.deepEqual(sceneQuality({}, canvas, { painting }), { density: 1.2, keep: 6 });
  assert.equal(sceneQuality({}, canvas, { painting, cell: 0 }).density, 1);
  assert.equal(sceneQuality(undefined, canvas, { painting }).density, 1);
  assert.equal(sceneQuality({}, { width: 800, height: 450 }, { painting }).density, 1);
  for (const pressure of [{ halved: 1 }, { missing: 1 }, { deviceLimitBytes: 40000000 }]) {
    assert.deepEqual(sceneQuality(pressure, canvas, { painting }), { density: .8, keep: 3 });
  }
});

test('the fade waits for the painting and prop, and a refused upload still permits drawing', async () => {
  const pages = [], { promise, resolve } = Promise.withResolvers();
  const layers = { mid: { lease: 'painting' }, near: { lease: 'sakura' }, far: { lease: null } };
  const wait = prepareScene({ prepareTextures(batch) { pages.push(...batch); return promise; } }, layers);
  assert.deepEqual(pages, ['painting', 'sakura']);
  resolve(true);
  assert.ok(await wait);
  assert.equal(await prepareScene({ prepareTextures: async () => { throw Error('full'); } }, layers), false);
});
