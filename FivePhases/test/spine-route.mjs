import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';

export const SPINE_ROUTE_PATH = '/FivePhases/?spine-check';
const SKELETON_FILE = '/assets/spine-43/fire.skeleton.json';
const MANIFEST_FILE = '/assets/spine-43/fire.manifest.json';
const TIMEOUT = 45_000;

// Reuse the existing browser fixture's fixed seed without changing any game state.
export function seedSpineRoute() {
  Date.now = () => 7;
}

async function waitFor(driver, read, accepts, label) {
  const deadline = Date.now() + TIMEOUT;
  let result;
  do {
    result = await driver.evaluate(read);
    if (accepts(result)) return result;
    await delay(80);
  } while (Date.now() < deadline);
  throw new Error('Timed out waiting for ' + label + ' (last state ' + JSON.stringify(result) + ')');
}

function idle() {
  const game = window.fivephases;
  return game?.ready && game.lock === null && !game.busy;
}

function snapshot() {
  const game = window.fivephases;
  if (!game?.ready) return null;
  return {
    spine: window.__spine43?.snapshot(),
    backend: game.ui.backend,
    turn: game.battle.turn,
    steps: game.battle.steps,
    heroHp: game.battle.hero.hp,
    enemyHp: game.battle.enemy.hp,
    cardIds: game.battle.hand.map((card) => card.id),
    impact: game.stats().lastImpact,
    faults: game.stats().updateFaults,
  };
}

async function tapControl(driver, name) {
  const point = await driver.evaluate((button) => {
    const rect = window.fivephases.ui.clientRect(button);
    return rect ? [rect.x + rect.width / 2, rect.y + rect.height / 2] : null;
  }, name);
  assert(point, 'Missing control ' + name);
  await driver.tap(...point);
}

async function swap(driver, pair) {
  const before = await driver.evaluate(snapshot);
  const points = await driver.evaluate((cells) => {
    const rect = window.fivephases.ui.boardRect();
    return cells.map((cell) => [
      rect.x + (cell % 7 + 0.5) * rect.width / 7,
      rect.y + (Math.floor(cell / 7) + 0.5) * rect.height / 7,
    ]);
  }, pair);
  for (const point of points) await driver.tap(...point);
  await waitFor(driver, idle, Boolean, 'legal swap settled');
  const after = await driver.evaluate(snapshot);
  assert.equal(after.steps, before.steps - 1, 'A swap should spend exactly one move');
  assert.equal(after.enemyHp, before.enemyHp, 'A match must not apply card damage');
  assert.deepEqual(after.impact, before.impact, 'A match must not emit a combat impact');
}

async function observeFrames(driver) {
  await driver.evaluate(() => {
    const clips = new Map(), intervals = [];
    let id = 0, previous;
    const frame = (now) => {
      const spine = window.__spine43.snapshot();
      const prior = clips.get(spine.pose) ?? { gameFrames: 0, spineFrames: 0 };
      prior.gameFrames++;
      if (spine.renderer === 'spine' && spine.geometry?.commands > 0) prior.spineFrames++;
      clips.set(spine.pose, prior);
      if (previous !== undefined) intervals.push(now - previous);
      previous = now;
      id = requestAnimationFrame(frame);
    };
    id = requestAnimationFrame(frame);
    window.__fivePhasesSpineObservation = {
      read: () => ({ clips: Object.fromEntries(clips), intervals: [...intervals] }),
      stop: () => cancelAnimationFrame(id),
    };
  });
}

/** The same game route accepts a PC mouse or the touchscreen on a physical device. */
export async function runSpine43Route(driver, { expected = 'ready', expectGather = false } = {}) {
  await waitFor(driver, () => window.fivephases?.ready && window.fivephases.lock === 'title',
    Boolean, 'the title');
  await tapControl(driver, 'start');
  await waitFor(driver, idle, Boolean, 'the first board');
  const entry = (await driver.evaluate(snapshot))?.spine;
  const opened = await waitFor(driver, snapshot, (result) => {
    const state = result?.spine?.state;
    if (!state || state === 'loading') return false;
    return state !== 'ready' || result.spine.renderer === 'spine';
  }, 'the selected portrait renderer');
  assert.equal(opened.spine.state, expected, JSON.stringify(opened.spine));
  assert.equal(opened.heroHp, 1000);
  assert.equal(opened.enemyHp, 520);
  assert.equal(opened.steps, 3);
  if (expected === 'fallback') {
    assert(opened.spine.failure, 'Record the original resource failure');
    assert.equal(opened.spine.renderer, 'layers');
    assert.equal(opened.spine.geometry, null);
  }

  await observeFrames(driver);
  try {
    if (expected === 'ready') {
      assert.equal(opened.spine.pose, 'idle');
      assert(opened.spine.geometry.commands > 0 && opened.spine.geometry.vertices > 0,
        'The actual Spine display must report geometry');
      await waitFor(driver, snapshot,
        (result) => result?.spine?.pose === 'idle' && result.spine.time !== opened.spine.time &&
          result.spine.geometry.revision > opened.spine.geometry.revision,
        'animated idle');
    }
    await driver.shot?.('idle');

    // The board is seeded, but every move and card is played through the visible controls.
    await swap(driver, [4, 5]);
    await swap(driver, [2, 3]);
    const attackControl = await driver.evaluate(() =>
      window.fivephases.ui.buttons().find((control) => control.card?.id === 'fire-spark' && control.uid)?.name);
    assert(attackControl, 'The seeded hand should contain 焚心');
    await tapControl(driver, attackControl);
    const attack = await waitFor(driver, snapshot, (result) => result?.impact?.actor === 'hero', 'the player hit');
    assert.equal(attack.enemyHp, 429, 'Original damage of 焚心 against 山魈');
    assert.equal(attack.impact.clip, 'attack');
    assert.equal(attack.impact.time, 0.18, 'Original player hit cue');
    await waitFor(driver, idle, Boolean, 'attack settled');

    await swap(driver, [5, 12]);
    await tapControl(driver, 'end-turn');
    await waitFor(driver, idle, Boolean, 'the second turn');
    await swap(driver, [5, 6]);
    await tapControl(driver, 'end-turn');

    const hurt = await waitFor(driver, snapshot, (result) => result?.impact?.actor === 'enemy', 'the boss counterattack');
    assert.equal(hurt.heroHp, 915, 'Original boss damage');
    assert.equal(hurt.impact.clip, 'attack');
    assert.equal(hurt.impact.time, 0.30, 'Original enemy hit cue');

    await waitFor(driver, idle, Boolean, 'boss attack settled');
    const finished = await waitFor(driver, snapshot,
      (result) => result?.spine?.state === expected && (expected !== 'ready' || result.spine.pose === 'idle'),
      'return to idle');
    assert.equal(finished.faults, 0, 'No faults in the game update loop');
    assert.equal(finished.turn, 3);
    assert(!finished.cardIds.includes('fire-spark'), 'The real card play consumes the card');

    const frames = await driver.evaluate(() => window.__fivePhasesSpineObservation.read());
    const clips = expectGather ? ['idle', 'gather', 'attack', 'hit'] : ['idle', 'attack', 'hit'];
    for (const clip of clips) {
      assert(frames.clips[clip]?.gameFrames > 0, 'Observed game frame for ' + clip);
      if (expected === 'ready') assert(frames.clips[clip].spineFrames > 0, 'Observed Spine frame for ' + clip);
    }
    if (expected === 'ready') {
      const markers = finished.spine.events.filter(({ name }) => name === 'windup' || name === 'impact');
      assert.deepEqual(markers.map(({ name }) => name), ['windup', 'impact'], 'Native Spine markers fire once in order');
      assert.equal(markers[1].animation, 'attack');
      assert(Math.abs(markers[1].time - 0.18) < 0.0001, 'Spine impact and game impact cue agree');
    }
    await driver.shot?.('after-hit');
    const intervals = frames.intervals.sort((a, b) => a - b);
    return {
      state: finished.spine.state,
      entryState: entry?.state,
      entryRenderer: entry?.renderer,
      failure: finished.spine.failure,
      backend: finished.backend,
      clips: frames.clips,
      markers: finished.spine.events,
      geometry: finished.spine.geometry,
      heroHp: finished.heroHp,
      enemyHp: finished.enemyHp,
      playerImpactSeconds: attack.impact.time,
      bossImpactSeconds: hurt.impact.time,
      samples: intervals.length,
      p95Ms: intervals[Math.floor((intervals.length - 1) * 0.95)],
      maxMs: intervals.at(-1),
    };
  } finally {
    await driver.evaluate(() => {
      window.__fivePhasesSpineObservation?.stop();
      delete window.__fivePhasesSpineObservation;
    });
  }
}

async function runDesktop() {
  const { launch, openPage, serve } = await import('../../tools/lib/browser.mjs');
  const args = process.argv.slice(2);
  const value = (flag) => args.includes(flag) ? args[args.indexOf(flag) + 1] : undefined;
  const useHardware = args.includes('--headed');
  const onlyFallback = args.includes('--fallback-only');
  const onlyUnavailable = args.includes('--unavailable-only');
  const delayMs = Number(value('--delay-ms') ?? 0);
  assert(Number.isFinite(delayMs) && delayMs >= 0 && delayMs <= 5000, 'Use a manifest delay between 0 and 5000 ms');
  const out = value('--out');
  if (out) await mkdir(out, { recursive: true });
  const server = value('--url') ? null : await serve();
  const url = new URL(value('--url') ?? SPINE_ROUTE_PATH, server?.url);
  url.searchParams.set('spine-check', '');
  let browser;
  try {
    if (useHardware) {
      const { chromium } = await import('playwright');
      browser = await chromium.launch({
        headless: false,
        ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
      });
    } else {
      browser = await launch();
    }
    const results = [];
    const modes = onlyUnavailable ? [{ expected: 'unavailable', label: 'unavailable' }]
      : [{ expected: 'fallback', label: 'fallback' }];
    if (!onlyFallback && !onlyUnavailable) {
      modes.unshift({ expected: 'ready', label: 'ready' });
      if (delayMs > 0) modes.push({ expected: 'ready', label: 'delayed' });
    }
    for (const { expected, label } of modes) {
      let corrupted = 0, delayed = 0;
      const page = await openPage(browser, url.href, {
        width: 900, height: 960, reducedMotion: false,
        before: async (target) => {
          await target.addInitScript(seedSpineRoute);
          if (expected === 'fallback') {
            await target.route((url) => url.pathname.endsWith(SKELETON_FILE), async (route) => {
              corrupted++;
              await route.fulfill({ contentType: 'application/json', status: 200, body: '{"corrupt":true}' });
            });
          }
          if (label === 'delayed') {
            await target.route((url) => url.pathname.endsWith(MANIFEST_FILE), async (route) => {
              delayed++;
              await delay(delayMs);
              await route.continue();
            });
          }
        },
      });
      try {
        const result = await runSpine43Route({
          evaluate: (read, arg) => page.evaluate(read, arg),
          tap: (x, y) => page.mouse.click(x, y),
          shot: out ? (name) => page.screenshot({ path: resolve(out, label + '-' + name + '.png') }) : null,
        }, { expected, expectGather: args.includes('--expect-gather') });
        if (expected === 'fallback') assert(corrupted >= 1, 'Deliver corrupt bytes to the actual browser loader');
        if (label === 'delayed') {
          assert(delayed >= 1, 'Delay the actual manifest response');
          assert.equal(result.entryRenderer, 'layers', 'The first board must be playable while Spine loads');
        }
        assert.deepEqual(page.problems, []);
        const gpu = await page.evaluate(() => {
          const gl = document.querySelector('#stage')?.getContext('webgl2');
          const debug = gl?.getExtension('WEBGL_debug_renderer_info');
          return debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : null;
        });
        results.push({ label, ...result, gpu, corruptedResponses: corrupted, delayedResponses: delayed });
      } catch (cause) {
        if (out) await page.screenshot({ path: resolve(out, label + '-failure.png') });
        throw new Error('Failed ' + label + ' portrait route: ' + page.problems.join(' | '), { cause });
      } finally {
        await page.context().close();
      }
    }
    console.log(JSON.stringify({
      browser: browser.version(), transport: useHardware ? 'headed Chromium mouse' : 'headless Chromium SwiftShader mouse', results,
    }, null, 2));
  } finally {
    await browser?.close();
    await server?.close();
  }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) await runDesktop();
