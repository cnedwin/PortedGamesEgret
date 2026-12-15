import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createLineupPortrait } from '../src/view/lineup-portrait.mjs';

function actor(regiment) {
  return { man: { regiment }, base: { holder: { visible: true }, eye: () => regiment + '-base' } };
}

function setup() {
  const downloads = [], models = [], errors = [];
  const portrait = createLineupPortrait({
    load(man) {
      return new Promise((resolve, reject) => {
        const asset = { disposed: 0, dispose() { this.disposed++; } };
        downloads.push({ man, asset, finish: () => resolve(asset), reject });
      });
    },
    build(man, asset) {
      if (asset.error) throw asset.error;
      const model = {
        man, calls: [], disposed: 0,
        eye: () => man.regiment + '-close',
        update(...args) { this.calls.push(args); },
        dispose() { this.disposed++; asset.dispose(); }
      };
      models.push(model);
      return model;
    },
    onError: e => errors.push(e)
  });
  return { portrait, downloads, models, errors };
}

test('the regular figure stays visible until its single portrait is ready, then returns on switch and exit', async () => {
  const { portrait, downloads, models } = setup();
  const a = actor('tiger'), b = actor('archer');
  const pending = portrait.select(a.base, a.man);
  await portrait.select(a.base, a.man);
  assert.equal(downloads.length, 1);
  assert.equal(a.base.holder.visible, true);
  assert.equal(portrait.update(a.base, a.man), 'tiger-base');
  assert.equal(portrait.update(b.base, b.man), null);
  downloads[0].finish();
  await pending;
  await portrait.select(a.base, a.man);
  assert.equal(downloads.length, 1);
  assert.equal(a.base.holder.visible, false);
  assert.equal(portrait.update(a.base, a.man), 'tiger-close');
  assert.equal(downloads[0].asset.disposed, 0);

  const next = portrait.select(b.base, b.man);
  assert.equal(a.base.holder.visible, true);
  assert.equal(models[0].disposed, 1);
  assert.equal(portrait.update(a.base, a.man), null);
  assert.equal(portrait.update(b.base, b.man), 'archer-base');
  downloads[1].finish();
  await next;
  assert.equal(b.base.holder.visible, false);
  assert.equal(portrait.update(b.base, b.man), 'archer-close');
  portrait.clear();
  portrait.clear();
  assert.equal(b.base.holder.visible, true);
  assert.equal(portrait.update(b.base, b.man), null);
  assert.deepEqual(models.map(m => m.disposed), [1, 1]);
  assert.deepEqual(downloads.map(d => d.asset.disposed), [1, 1]);
});

test('switching away and back ignores both a late success for the same figure and a stale failure', async () => {
  const { portrait, downloads, models, errors } = setup();
  const a = actor('yulin'), b = actor('vanguard');
  const old = portrait.select(a.base, a.man);
  const other = portrait.select(b.base, b.man);
  const current = portrait.select(a.base, a.man);
  downloads[2].finish();
  await current;
  downloads[0].finish();
  downloads[1].reject(Error('late'));
  await Promise.all([old, other]);
  assert.deepEqual(errors, []);
  assert.deepEqual(downloads.map(d => d.asset.disposed), [1, 0, 0]);
  assert.equal(models.length, 1);
  assert.equal(models[0].man, a.man);
  assert.equal(portrait.update(a.base, a.man), 'yulin-close');
  assert.equal(b.base.holder.visible, true);
  portrait.clear();
});

test('leaving while the portrait downloads disposes late data without constructing a figure', async () => {
  const { portrait, downloads, models } = setup();
  const { base, man } = actor('archer');
  const pending = portrait.select(base, man);
  portrait.clear();
  downloads[0].finish();
  await pending;
  assert.equal(downloads[0].asset.disposed, 1);
  assert.equal(models.length, 0);
  assert.equal(base.holder.visible, true);
  assert.equal(portrait.update(base, man), null);
});

test('download and build failures keep normal framing, release failed assets and permit re-entry', async () => {
  const { portrait, downloads, errors } = setup();
  const { base, man } = actor('tiger');
  const network = Error('offline'), build = Error('rig');
  const first = portrait.select(base, man);
  downloads[0].reject(network);
  await first;
  assert.equal(base.holder.visible, true);
  assert.equal(portrait.update(base, man), 'tiger-base');
  portrait.clear();
  const second = portrait.select(base, man);
  downloads[1].asset.error = build;
  downloads[1].finish();
  await second;
  assert.deepEqual(errors, [network, build]);
  assert.equal(downloads[1].asset.disposed, 1);
  assert.equal(base.holder.visible, true);
  assert.equal(portrait.update(base, man), 'tiger-base');
  portrait.clear();
  const third = portrait.select(base, man);
  downloads[2].finish();
  await third;
  assert.equal(portrait.update(base, man), 'tiger-close');
  portrait.clear();
});

test('a mounted portrait samples the original horse each frame without mutating shared preview options', async () => {
  const { portrait, downloads, models } = setup();
  const { base, man } = actor('plume');
  const game = {}, pose = Object.freeze({ preview: true });
  let seat = 0;
  base.horse = { seat: () => ++seat };
  const pending = portrait.select(base, man);
  downloads[0].finish();
  await pending;
  for (const dt of [1 / 60, 1 / 30]) portrait.update(base, man, game, dt, pose);
  assert.deepEqual(models[0].calls, [
    [man, game, 1 / 60, { preview: true, seat: 1 }],
    [man, game, 1 / 30, { preview: true, seat: 2 }]
  ]);
  portrait.clear();
  assert.equal(portrait.update(base, man, game, 1 / 60, pose), null);
  assert.equal(seat, 2);
});
