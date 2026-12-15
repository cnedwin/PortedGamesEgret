import assert from 'node:assert/strict';
import test from 'node:test';
import { newGame, serialize, deserialize, dye, wearPreset } from '../src/sim.mjs';
import { characterSpec } from '../src/art/story-looks.mjs';
import { photoRecord, keepPhoto, removePhoto, normalizeSnapshots, PHOTO_LIMIT, PHOTO_PLACES } from '../src/snapshots.mjs';

function setup(state) {
  return {
    hero: characterSpec('hero', 'smile', state), lead: characterSpec('qingge', 'smile', state),
    girl: 'qingge', day: 5, scene: 'wheel', light: 'night',
    cast: 'pair', pose: 'greet', filter: 'rose', frame: 'close',
  };
}

test('a print recalls both outfits, dye, scene, pose, framing and tone independently of later changes', () => {
  const s = newGame();
  assert(dye(s, 'hero', 'tee', 1, '#f6ceb3'));
  const shot = setup(s);
  assert(keepPhoto(s, shot));
  const saved = structuredClone(s.snapshots[0]);
  assert(dye(s, 'hero', 'tee', 1, '#000000'));
  s.girls.qingge.aff = 75;
  assert(wearPreset(s, 'qingge', 'date'));
  shot.hero.wear.top.id = 'shirt';
  const copy = normalizeSnapshots(deserialize(serialize(s)));
  assert.deepEqual(copy.snapshots[0], saved);
  assert.equal(saved.hero.wear.top.c[1], '#f6ceb3');
  assert.equal(saved.lead.wear.top.id, 'shirt');
  assert.equal(saved.pose, 'greet');
  assert.equal(saved.frame, 'close');
  assert.equal(saved.filter, 'rose');
  assert.equal(saved.scene, 'wheel');
  assert.equal(saved.light, 'night');
  assert.equal(saved.day, 5);
  assert.equal(saved.hero.wear.top.id, 'tee');
  assert(copy.girls.qingge.wear.dress);
  assert.equal(copy.hero.wear.top.c[1], '#000000');
  assert(!('snapshots' in normalizeSnapshots(newGame())));
});

test('a full album never evicts a photo automatically and deleting the last print clears the field', () => {
  const s = newGame(), shot = setup(s);
  for (let i = 1; i <= PHOTO_LIMIT; i++) assert(keepPhoto(s, { ...shot, day: i }));
  assert(!keepPhoto(s, shot));
  assert(!removePhoto(s, -1));
  assert(!removePhoto(s, PHOTO_LIMIT));
  assert.equal(s.snapshots.at(-1).day, 1);
  for (let i = 0; i < PHOTO_LIMIT; i++) assert(removePhoto(s, 0));
  assert(!('snapshots' in s));
});

test('a single portrait captures only its subject and bad records never invalidate a whole term', () => {
  const s = newGame(), shot = setup(s);
  for (const scene of Object.keys(PHOTO_PLACES)) assert.equal(photoRecord({ ...shot, scene }).scene, scene);
  assert(!photoRecord({ ...shot, scene: '__proto__' }));
  assert(!photoRecord({ ...shot, girl: 'unknown' }));
  assert(!photoRecord({ ...shot, hero: null }));
  assert(!photoRecord({ ...shot, lead: null }));
  s.snapshots = [null, { ...shot, cast: 'hero' }, { ...shot, scene: 'unknown' }, { ...shot, cast: 'girl' }];
  normalizeSnapshots(s);
  assert.equal(s.snapshots.length, 2);
  assert(!s.snapshots[0].lead);
  assert(!s.snapshots[1].hero);
  assert(s.snapshots[0].hero && s.snapshots[1].lead);
});
