import test from 'node:test';
import assert from 'node:assert/strict';
import { gameFileUrl, gameAssetUrl } from '../src/launch-paths.mjs';

test('source and production chunks resolve game-relative files at the same depth', () => {
  for (const entry of ['https://demo.invalid/PortedGamesEgret/NineProvinces/src/launch-paths.mjs',
    'https://demo.invalid/PortedGamesEgret/NineProvinces/bundle/chunk-XYZ.mjs']) {
    assert.equal(gameAssetUrl('audio/title-score.mp3', entry).href,
      'https://demo.invalid/PortedGamesEgret/NineProvinces/assets/audio/title-score.mp3');
    assert.equal(gameAssetUrl('portraits/panel/type-0.webp', entry).href,
      'https://demo.invalid/PortedGamesEgret/NineProvinces/assets/portraits/panel/type-0.webp');
    assert.equal(gameFileUrl('src/view3d/terrain-worker.mjs', entry).href,
      'https://demo.invalid/PortedGamesEgret/NineProvinces/src/view3d/terrain-worker.mjs');
  }
});

test('default source path is the real game directory and is independent of the route query', () => {
  assert.equal(gameFileUrl('src/view3d/terrain-worker.mjs').href,
    new URL('../src/view3d/terrain-worker.mjs', import.meta.url).href);
  assert.equal(gameAssetUrl('audio/realm-score.mp3').href,
    new URL('../assets/audio/realm-score.mp3', import.meta.url).href);
});
