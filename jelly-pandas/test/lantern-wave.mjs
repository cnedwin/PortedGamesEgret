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

function installReplay() {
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
      // follow the horde from 150 s, including the approach to the third surge.
      let previous, physicsMs = 0;
      game.world.step = function(dt) {
        const start = performance.now();
        const result = step.call(this, dt);
        physicsMs += performance.now() - start;
        return result;
      };
      game.update = function() {
        if (previous === undefined) {
          for (let i = 0; game.t < 150 && i < 4600 && game.state === 'play'; i++) {
            advance();
            game.events.length = 0;
          }
          if (game.t < 150) throw Error('Did not reach the third wave');
        }
        const t = game.t, now = performance.now();
        physicsMs = 0;
        advance();
        if (t >= 154 && t < 166) {
          rows.push([now - previous, physicsMs, game.aliveCount, game.lantern.score, game.kills, game.shots.length]);
        }
        previous = now;
        if (t >= 166) {
          game.update = update;
          game.world.step = step;
          window.wave.done = true;
        }
      };
    },
  });
}

const root = resolve(process.env.JELLY_GAME_DIR ?? dirname(fileURLToPath(import.meta.url)) + '/..');
const server = await serve({ root });
let browser;
try {
  browser = await chromium.launch({
    ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
    args: ['--enable-gpu', '--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])],
  });
  const page = await openPage(browser, server.url + '?lang=zh&seed=7', {
    width: 932, height: 320, touch: true, scale: 3, reducedMotion: false,
  });
  const player = { page, read: (fn, arg) => page.evaluate(fn, arg) };
  await ready(player);
  await page.evaluate(installReplay);
  await tap(player, {id: 'menu-title-rush'});
  await page.waitForFunction(() => window.wave.done || window.__jellyPandas.error, null, { timeout: 120000 });
  const {rows, error} = await page.evaluate(() => ({ rows: window.wave.rows, error: window.__jellyPandas.error }));
  assert.ok(!error, error);
  assert.deepEqual(page.problems, []);
  assert.equal(rows.length, 360);
  const mean = i => rows.reduce((sum, row) => sum + row[i], 0) / rows.length;
  const intervals = rows.map(row => row[0]).sort((a,b) => a-b);
  assert.ok(mean(2) >= 75, 'Replay no longer represents a crowded third wave');
  console.log(JSON.stringify({
    samples: rows.length, meanEnemies: mean(2), updatesPerSecond: 1000 / mean(0),
    p95Ms: intervals[Math.floor(intervals.length * .95)], over50Ms: intervals.filter(ms => ms > 50).length,
    meanPhysicsMs: mean(1),
    stateSHA256: createHash('sha256').update(JSON.stringify(rows.map(row => row.slice(2)))).digest('hex'),
  }, null, 2));
} finally {
  try { await browser?.close(); } finally { await server.close(); }
}
