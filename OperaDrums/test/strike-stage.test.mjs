// Use real engine sprites for bounds and transforms. The browser tests cover actual font rasterization and input.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';
import { buildChart } from '../src/sim/chart.mjs';
import { createRun, advance, strike } from '../src/sim/judge.mjs';
import { ENCORE_SONG } from '../src/sim/encore.mjs';
import { SONGS } from '../src/sim/songs.mjs';
import { drawSeal, sealScale } from '../src/stage-drawing.mjs';
import { createView, LAYOUT } from '../src/view.mjs';

const { Sprite } = await import('@egret/engine');
const { SPEEDS } = await import('../src/saves.mjs');

test('the projected outlines of neighbouring seals stay apart on every scroll speed', () => {
  const radius = new Map();
  for (const song of [...SONGS, ENCORE_SONG]) for (const level of ['easy', 'normal', 'hard']) {
    const { notes } = buildChart(song, level);
    for (const n of notes) if (!radius.has(n.syllable)) {
      const seal = new Sprite();
      drawSeal(seal.graphics, n);
      const w = n.kind === 'gong' ? Math.hypot(seal.width, seal.height) : seal.width;
      radius.set(n.syllable, w / 2);
      seal.dispose();
    }
    for (const multiplier of SPEEDS) {
      const speed = 260 * multiplier;
      let right = -Infinity;
      for (const note of notes) {
        const scale = sealScale(notes, note.index, speed);
        assert.ok(scale > 0 && scale <= 1);
        const extent = radius.get(note.syllable) * scale;
        assert.ok(note.t * speed - extent - right >= 2.99, song.id + ' ' + level + ' ×' + multiplier);
        right = note.t * speed + extent;
      }
    }
  }
});

function scene(reducedMotion) {
  const parent = new Sprite(), nodes = [], labels = [], bursts = [];
  const game = {
    reducedMotion,
    sprite(draw, into) {
      const node = into.addChild(new Sprite());
      draw?.(node.graphics);
      nodes.push(node);
      return node;
    },
    text(text, options) {
      const node = game.sprite(undefined, options.layer);
      Object.assign(node, { text, x: options.x ?? 0, y: options.y ?? 0, outline: options.stroke });
      labels.push(node);
      return node;
    },
    image: async () => {},
    remove: node => node.dispose(),
    burst: (...args) => bursts.push(args)
  };
  let english = false;
  const view = createView(game, { words: key => key, parent, roman: () => english, place: (x, y) => ({ x, y, scale: 1 }) });
  return { view, nodes, labels, bursts, switchLanguage: () => { english = true; }, dispose: () => parent.dispose() };
}

test('the densest score recycles its entire note pool, including after a speed or language switch', () => {
  const stage = scene(false);
  try {
    const { view, nodes, labels } = stage;
    const chart = buildChart(SONGS[2], 'hard'), run = createRun(chart);
    view.reset(chart);
    const total = nodes.length;
    const times = [0, ...chart.notes.map(n => n.t)];
    for (const time of times) {
      advance(run, time);
      view.show(run, time, 260, 1 / 60);
      const n = chart.notes.find(candidate => candidate.t === time);
      if (n) assert.ok(labels.some(l => l.visible && l.text === n.syllable && l.x === LAYOUT.hitX));
      if (n?.index === 1) assert.ok(!labels.some(l => l.visible && l.text === '嘟'), 'the opening roll lets go of the first drum');
    }
    stage.switchLanguage();
    const replay = createRun(chart);
    const gong = chart.notes.find(n => n.big);
    for (const multiplier of SPEEDS) {
      view.show(replay, gong.t, 260 * multiplier, 1 / 60);
      assert.ok(labels.some(l => l.visible && l.text === 'cang' && l.x === LAYOUT.hitX && l.outline >= 1));
    }
    assert.equal(nodes.length, total);
    view.clear();
  } finally { stage.dispose(); }
});

test('a ten-hit flourish only fires once and reduced motion keeps both sticks still through a double', () => {
  for (const reduced of [false, true]) {
    const stage = scene(reduced);
    try {
      const { view, nodes, bursts, labels } = stage;
      const chart = buildChart(SONGS[2], 'hard'), run = createRun(chart);
      view.reset(chart);
      const angles = nodes.map(s => s.rotation);
      let moved = false;
      for (const n of chart.notes) {
        advance(run, n.t);
        view.struck(n.kind, strike(run, n.kind, n.t, 'a'), '');
        if (n.big) {
          view.struck(n.kind, strike(run, n.kind, n.t, 'b'), '');
          view.setEncorePhase('active');
          view.encoreCue('start');
          assert.ok(labels.some(l => l.text === '×2'));
        }
        view.show(run, n.t, 390, 0.018);
        moved ||= nodes.some((s, i) => angles[i] !== s.rotation);
        if (run.combo >= 12) break;
      }
      assert.ok(run.doubles > 0);
      assert.equal(moved, !reduced);
      assert.equal(bursts.length, reduced ? 0 : 1);
      view.show(run, run.time, 390, 1);
      assert.deepEqual(nodes.map(s => s.rotation), angles);
    } finally { stage.dispose(); }
  }
});

test('moving a drum pad preserves a held stroke, leaving the stage ends its double window', async t => {
  const { watchPad } = await import('../src/ui/pad-contact.mjs');
  const { createEngine } = await import('@egret/engine');
  const engine = await createEngine({ host: { surface: {}, start(){}, stop(){}, async close(){}, setTimeout(){ return () => {}; } } });
  t.after(() => engine.dispose());
  const first = engine.stage.addChild(new Sprite()), next = engine.stage.addChild(new Sprite());
  const pad = first.addChild(new Sprite()), held = new Set();
  const app = { run: {}, hud: { padsDown: { f: 0, j: 1 } } };
  watchPad(pad, held, app, 'f');
  held.add(42);
  app.hud.padsDown.f = 1;
  app.run.lastBig = { hand: 'f' };
  next.addChild(pad);
  assert.equal(held.size, 1);
  assert.ok(app.run.lastBig);
  engine.stage.removeChild(next);
  assert.equal(held.size, 0);
  assert.equal(app.run.lastBig, null);
  assert.deepEqual(app.hud.padsDown, { f: 0, j: 1 });
  next.dispose();
});
