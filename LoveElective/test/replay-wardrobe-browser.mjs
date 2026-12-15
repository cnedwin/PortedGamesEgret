// Exercise the real title, reader, invited fitting and return to the album.
// Only the two independent, already-earned save records are fixtures.
import assert from 'node:assert/strict';
import { launch, openPage, serve } from '../../tools/lib/browser.mjs';
import { newGame, serialize } from '../src/sim.mjs';

const termKey = 'love-elective-save-v1';
const sceneKey = 'love-elective-memory-scenes-v1';
const term = newGame({ seed: 730 });
const archived = newGame({ seed: 749 });
archived.girls.bailu.chapter = 2;
archived.bailuZero.stage = 5;
archived.bailuZero.ending = 'renew';
const records = { [termKey]: serialize(term), [sceneKey]: JSON.stringify({ 'bailu-zero': serialize(archived) }) };

const server = await serve();
const browser = await launch().catch(async error => { await server.close(); throw error; });
try {
  const page = await openPage(browser, server.url + 'LoveElective/?lang=en', {
    width: 1440, height: 810,
    before: tab => tab.addInitScript(entries => {
      for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value);
    }, records),
  });
  async function control(prefix, click = false) {
    const point = await page.waitForFunction(prefix => {
      const game = window.loveElective;
      if (!game?.ui) return;
      const tree = game.ui.semantics.publish();
      const node = tree.nodes.find(n => !n.inert && !n.hidden && !n.disabled && n.role !== 'group'
        && n.name?.startsWith(prefix) && n.bounds?.width > 0 && n.bounds?.height > 0);
      return node && game.ui.point(node.id);
    }, prefix, { timeout: 15000 }).catch(async error => {
      const nodes = await page.evaluate(() => window.loveElective?.ui.semantics.publish().nodes.map(n => n.name));
      throw Error('Missing ' + prefix + ': ' + JSON.stringify([page.problems, nodes]), { cause: error });
    });
    if (click) {
      const { x, y } = await point.jsonValue();
      await page.mouse.click(x, y);
    }
    await point.dispose();
  }
  async function unchanged() {
    const result = await page.evaluate(async keys => {
      const { serialize } = await import('./src/sim.mjs');
      return {
        saved: Object.fromEntries(keys.map(key => [key, localStorage.getItem(key)])),
        archive: serialize(window.loveElective.memoryScenes.read('bailu-zero')),
      };
    }, Object.keys(records));
    assert.deepEqual(result.saved, records);
    return result.archive;
  }
  await control('Continue');
  const before = await unchanged();
  await control('Memories', true);
  await control('Replay Bai Lu', true);
  const choices = [];
  for (let tick = 0; tick < 300; tick++) {
    assert.deepEqual(page.problems, []);
    const line = await page.evaluate(() => window.loveElective.storyStatus);
    if (line?.wardrobe === 'bailu') break;
    if (line?.choices?.length && !choices.includes(line.id)) {
      choices.push(line.id);
      await page.keyboard.press('1');
    } else if (line?.text) await page.keyboard.press('Space');
    await page.waitForTimeout(90);
  }
  assert.deepEqual(choices, ['bailu-zero-1', 'bailu-zero-2']);
  assert.equal(await page.evaluate(() => window.loveElective.storyStatus.wardrobe), 'bailu');
  await control('Lookbook', true);
  await control('Save look 01', true);
  await control('Pin look 01');
  assert.equal(await unchanged(), before);
  await control('Done', true);
  await page.waitForFunction(() => window.loveElective.storyStatus?.id === 'bailu-zero-2'
    && window.loveElective.storyStatus.text, null, { timeout: 10000 });
  await control('Exit replay', true);
  await control('Replay Bai Lu');
  assert.equal(await unchanged(), before);
  await control('Close', true);
  await control('Continue');
  assert.equal(await unchanged(), before);
  assert.deepEqual(page.problems, []);
  console.log('Bai Lu replay: choices, fitting, save look, resume, exit and term/archive isolation passed');
} finally {
  await browser.close();
  await server.close();
}
