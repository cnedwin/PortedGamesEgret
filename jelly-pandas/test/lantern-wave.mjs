// Compare two checkouts with the same seed, inputs, card priorities and fixed simulation steps.
// Run with node test/lantern-wave.mjs. JELLY_GAME_DIR may point to another served game tree.
// Measures real browser intervals between updates. Never interpret these as GPU presentation times.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { openPage, serve } from '../../tools/lib/browser.mjs';
import { ready, tap } from './screen-route.mjs';

// The optional long run uses the same decisions but renders all of the second half.
const withGpu = process.argv.includes('--gpu');
const withHud = process.argv.includes('--hud');
const sustained = process.argv.includes('--sustained');
const range = sustained ? {warm:88, start:90, samples:2700} : {warm:150, start:154, samples:360};

function installReplay({warm, start: first, samples, withHud}) {
  const app = window.__jellyPandas, preview = app.game;
  const rows = [];
  window.wave = { rows, done: false };

  // Capture the new run before the first display tick. Remove the hook immediately.
  Object.defineProperty(app, 'game', {
    configurable: true, enumerable: true, get: () => preview,
    set(game) {
      Object.defineProperty(app, 'game', { value: game, writable: true, configurable: true, enumerable: true });
      if (!game.lantern || game.t !== 0) throw Error('Expected a fresh Lantern Run');
      const panda = game.pandas[0], update = game.update, step = game.world.step;
      const rank = card => {
        if (card.type === 'evo') return 15;
        if (card.type === 'toy') return {1:10, 3:9, 9:8, 10:7, 11:8, 2:6}[card.id] ?? 4;
        if (card.type === 'charm') return {1:9, 9:8, 0:8, 2:7, 3:8}[card.id] ?? 3;
        return 1;
      };
      function advance() {
        const t = game.t, target = game.boss ?? game.lantern.trail[0];
        const dx = (target?.x ?? 10 * Math.sin(t * .65)) - panda.x;
        const dz = (target?.z ?? 10 * Math.cos(t * .65)) - panda.z;
        const size = Math.max(1, Math.hypot(dx, dz));
        update.call(game, 1/30, {
          moveX: dx/size, moveZ: dz/size, roll: !!target,
          jump: !target && t % 1.61 < .13, slam: !target && t % 1.61 > .5 && t % 1.61 < .58,
        });
        while (game.waitingForChoice()) {
          const pick = panda.offer.reduce((best, card, i) => rank(card) > rank(panda.offer[best]) ? i : best, 0);
          if (!game.choose(panda.index, pick)) throw Error('Could not select offered card');
        }
      }
      // Only the unrendered warm-up discards transient events. Let both renderers
      // follow the horde for a few seconds before measuring the selected window.
      let previous, physicsMs = 0;
      game.world.step = function(dt) {
        const start = performance.now();
        const result = step.call(this, dt);
        physicsMs += performance.now() - start;
        return result;
      };
      game.update = function() {
        if (previous === undefined) {
          for (let i = 0; game.t < warm && i < 4600 && game.state === 'play'; i++) {
            advance();
            game.events.length = 0;
          }
          if (game.t < warm) throw Error('Could not finish replay warm-up');
        }
        const t = game.t, now = performance.now();
        physicsMs = 0;
        advance();
        if (t >= first) {
          // The 2,048-sample diagnostic ring covers the last minute, not all 2,700 updates.
          if (withHud) {
            if (rows.length === (154 - first) * 30) window.wave.surgeStart = app.frames;
            if (rows.length === Math.max(0, samples - 1800)) window.wave.hudStart = now;
            if (rows.length === samples - 1) window.wave.hudEnd = now;
          }
          rows.push([now - previous, physicsMs, game.aliveCount, game.lantern.score, game.kills, game.shots.length]);
        }
        previous = now;
        if (rows.length === samples || game.state !== 'play') {
          game.update = update;
          game.world.step = step;
          window.wave.done = true;
        }
      };
    },
  });
}

// Diagnostic only. Capture the existing draws, never redraw or read pixels for timing.
function installGpuProbe(offset) {
  const renderer = window.__jellyPandas.stats.renderer, wave = window.wave;
  const passes = wave.passes = [];
  wave.gpuFrames = 0;
  for (const method of ['renderReflectionPass', 'render']) {
    const draw = renderer[method];
    if (!draw) continue;
    renderer[method] = function(...args) {
      if (wave.rows.length <= offset || wave.gpuFrames >= 360) return draw.apply(this, args);
      let result;
      const frame = renderer.measureFrame(() => { result = draw.apply(this, args); }, {gpuTiming:true});
      passes.push(...(frame.allPasses ?? frame.passes));
      if (method === 'render') wave.gpuFrames++;
      return result;
    };
  }
}

async function gpuReport(page) {
  await page.waitForFunction(() => {
    window.__jellyPandas.stats.renderer.pollFrameTimings();
    return window.wave.passes.every(p => p.gpuTime.status !== 'pending');
  }, null, {timeout:10000});
  const {frames, passes} = await page.evaluate(() => ({
    frames: window.wave.gpuFrames, passes: window.wave.passes.map(p => [p.view + '.' + p.kind, p.gpuTime, p.triangles]),
  }));
  assert.equal(frames, 360);
  const groups = {};
  for (const [key, timing, triangles] of passes) {
    const group = groups[key] ??= {drawn:0, statuses:{}, triangles:0, totalMs:0};
    group.drawn++;
    group.triangles += triangles;
    group.statuses[timing.status] = (group.statuses[timing.status] ?? 0) + 1;
    if (timing.status === 'ready') {
      assert.ok(Number.isFinite(timing.milliseconds) && timing.milliseconds >= 0);
      group.totalMs += timing.milliseconds;
    }
  }
  assert.equal(groups['main.color']?.drawn, frames);
  for (const group of Object.values(groups)) {
    // Include frames reusing the mirror. Missing queries must never look like zero time.
    group.meanMsPerFrame = group.statuses.ready === group.drawn ? group.totalMs / frames : null;
    delete group.totalMs;
  }
  return {frames, groups};
}

const root = resolve(process.env.JELLY_GAME_DIR ?? dirname(fileURLToPath(import.meta.url)) + '/..');
const server = await serve({ root });
let browser;
try {
  browser = await chromium.launch({
    ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
    args: ['--enable-gpu', '--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])],
  });
  const page = await openPage(browser, server.url + '?lang=zh&seed=7' + (withHud ? '&diag=1' : ''), {
    width: 932, height: 320, touch: true, scale: 3, reducedMotion: false,
  });
  const player = { page, read: (fn, arg) => page.evaluate(fn, arg) };
  await ready(player);
  await page.evaluate(installReplay, {...range, withHud});
  const offset = (154 - range.start) * 30;
  if (withGpu) await page.evaluate(installGpuProbe, offset);
  await tap(player, {id: 'menu-title-rush'});
  await page.waitForFunction(() => window.wave.done || window.__jellyPandas.error, null, { timeout: sustained ? 240000 : 120000 });
  const {rows, error} = await page.evaluate(() => ({ rows: window.wave.rows, error: window.__jellyPandas.error }));
  assert.ok(!error, error);
  assert.deepEqual(page.problems, []);
  assert.equal(rows.length, range.samples);
  function summarize(input) {
    const mean = i => input.reduce((sum, row) => sum + row[i], 0) / input.length;
    const intervals = input.map(row => row[0]).sort((a,b) => a-b);
    return {
      samples: input.length, meanEnemies: mean(2), updatesPerSecond: 1000 / mean(0),
      p95Ms: intervals[Math.floor(intervals.length * .95)], over50Ms: intervals.filter(ms => ms > 50).length,
      meanPhysicsMs: mean(1),
      stateSHA256: createHash('sha256').update(JSON.stringify(input.map(row => row.slice(2)))).digest('hex'),
    };
  }
  const report = summarize(rows);
  // The 12-second overlap must still be the same high-pressure third wave as the short replay.
  const surge = summarize(rows.slice(offset, offset + 360));
  assert.ok(surge.meanEnemies >= 75, 'Replay no longer represents a crowded third wave');
  if (sustained) {
    report.surge = surge;
    report.lastMinute = summarize(rows.slice(-1800));
    report.lastThirty = summarize(rows.slice(-900));
  }
  if (withHud) {
    const {complete, samples, phases} = await page.evaluate(() => {
      const {hudStart, hudEnd} = window.wave;
      const {ui, game, view} = window.__jellyPandas.diagnostics.snapshot();
      // Use frame IDs to keep the 12-second window identical in both modes,
      // even if a timer is coarser than an individual phase.
      const inSurge = r => r.id >= window.wave.surgeStart && r.id < window.wave.surgeStart + 360;
      const scene = new Map(view.filter(inSurge).map(r => [r.id, r]));
      return {
        phases: game.filter(inSurge).map(r => [r.rulesMs, r.modelsMs, r.reflectionMs, scene.get(r.id)?.renderMs]),
        complete: ui.length < 2048 || ui[0].callbackStartMs <= hudStart,
        samples: ui.filter(r => r.callbackStartMs >= hudStart && r.callbackStartMs < hudEnd)
          .map(r => [r.renderMs, r.preparation?.rebuiltVertices]),
      };
    });
    assert.ok(complete, 'The diagnostic ring lost the start of the HUD window');
    assert.ok(samples.length && samples.every(([ms,n]) => Number.isFinite(ms) && Number.isInteger(n)),
      'Expected native HUD timing and geometry samples');
    assert.equal(phases.length, 360);
    assert.ok(phases.every(row => row.every(ms => Number.isFinite(ms) && ms >= 0)), 'Missing frame timing');
    // Physics is a subset of rules. Submission includes CPU work and possible
    // driver waits and cannot be interpreted as the time spent by the GPU.
    const meanPhase = i => phases.reduce((sum,row) => sum + row[i], 0) / phases.length;
    report.thirdWave = {
      samples: phases.length, rulesMs: meanPhase(0), physicsMs: surge.meanPhysicsMs,
      modelsMs: meanPhase(1), reflectionMs: meanPhase(2), mainRenderMs: meanPhase(3),
    };
    const times = samples.map(row => row[0]).sort((a,b) => a-b);
    report.hud = {
      window: sustained ? 'last minute' : 'third wave',
      callbacks: times.length,
      meanMs: times.reduce((sum, ms) => sum + ms, 0) / times.length,
      p95Ms: times[Math.floor(times.length * .95)], p99Ms: times[Math.floor(times.length * .99)],
      over20Ms: times.filter(ms => ms > 20).length,
      rebuiltVertices: samples.reduce((sum, row) => sum + row[1], 0),
      largeRebuilds: samples.filter(row => row[1] >= 6500).length,
    };
  }
  if (withGpu) report.gpu = await gpuReport(page);
  console.log(JSON.stringify(report, null, 2));
} finally {
  try { await browser?.close(); } finally { await server.close(); }
}
