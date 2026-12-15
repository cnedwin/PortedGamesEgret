// Focused character rendering check. The roster here is a staging fixture,
// independent of the new-term acceptance walk and the player's saved games.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { launch, openPage, serve } from '../../tools/lib/browser.mjs';

const server = await serve();
const browser = await launch().catch(async error => { await server.close(); throw error; });
const shots = process.env.LOVE_QA_SHOTS;

try {
  const page = await openPage(browser, server.url + 'LoveElective/?lang=zh-TW', { width: 1600, height: 900 });
  await page.waitForFunction(() => window.loveElective?.stage);
  const roster = await page.evaluate(async () => {
    const { stage, lang, spec } = window.loveElective;
    const { preloadCharacterArt } = await import('./src/art/character-art.mjs');
    const { createCampusAvatar } = await import('./src/art/avatar.mjs');
    const { newGame } = await import('./src/sim.mjs');
    const { HEROINE_IDS } = await import('./src/data/cast.mjs');
    await preloadCharacterArt();
    const parent = stage.group(stage.overlay);
    stage.rect(parent, 0xfef3e5);
    const state = newGame();
    const ids = ['hero', ...HEROINE_IDS];
    const actors = ids.map(() => createCampusAvatar(stage, parent));
    await Promise.all(actors.map((actor, i) => actor.show(spec(ids[i], 'smile', state), 86 + i * 158, 646, 515)));
    for (const actor of actors) {
      if (actor.error || actor.animation?.format !== 'egret.bones/1' || !actor.animation.meshes)
        throw actor.error ?? new Error('Expected a live Egret Bones mesh');
    }
    window.rosterCheck = { parent, actors };
    return { count: actors.length, lang, locale: document.documentElement.lang };
  });
  assert.deepEqual(roster, { count: 8, lang: 'zh', locale: 'zh-TW' });
  if (shots) {
    await mkdir(shots, { recursive: true });
    await page.waitForTimeout(750);
    await page.screenshot({ path: resolve(shots, 'wardrobe-avatars.png') });
  }

  const rigResult = await page.evaluate(async () => {
    const { actors, parent } = window.rosterCheck;
    const { newGame } = await import('./src/sim.mjs');
    const { spec } = window.loveElective;
    const state = newGame();
    const moving = actors.map((actor, i) => actor.walkTo(107 + i * 158, 674, .3));
    await Promise.all(moving);
    const arrived = actors.every((actor, i) => actor.node.x === 107 + i * 158 && actor.node.y === 674);
    const hero = spec('hero', 'smile', state);
    const alternate = { ...hero, hair: { ...hero.hair, bangs: 'curtain', color: '#4d256b' } };
    const actor = actors[0];
    const standing = actor.node.numChildren;
    await Promise.all([actor.show(alternate, 60, 610), actor.show(hero, 95, 603)]);
    const latestWins = actor.node.numChildren === standing && actor.node.x === 95;
    await actor.show(alternate, 60, 610);
    const { hasLayeredHead } = await import('./src/art/character-art.mjs');
    const styled = actor.node.numChildren === standing && hasLayeredHead(alternate);
    const custom = spec('linxia', 'smile', state);
    custom.hair = { ...custom.hair, color: '#445522' };
    await actor.show(custom, 60, 610);
    // Advance a real mounted mesh to the brief lid keys, even on a software
    // renderer that may only present a few frames per second with eight actors.
    const { fitAtlas, loadFullFigure } = await import('./src/art/avatar-atlas.mjs');
    const { loadRig } = await import('./src/art/avatar-bones.mjs');
    const stage = window.loveElective.stage;
    const atlas = fitAtlas(stage, await loadFullFigure('linxia'), 'linxia', custom);
    const sample = await loadRig(stage, atlas, () => true);
    parent.addChild(sample.node);
    sample.play('greet', false);
    const open = sample.animation.meshes;
    for (let i = 0; i < 9; i++) sample.advance(.05);
    const closed = sample.animation.meshes;
    for (let i = 0; i < 30; i++) sample.advance(.05);
    const blinking = open > 0 && closed === open + 1 && sample.animation.meshes === open && sample.animation.clip === 'idle';
    sample.dispose();
    const pending = actor.show(hero, 120, 620);
    for (const item of actors) item.destroy();
    await pending;
    const released = parent.numChildren === 1;
    parent.parent.removeChild(parent);
    parent.dispose();
    delete window.rosterCheck;
    return { arrived, latestWins, styled, blinking, released };
  });
  assert.deepEqual(rigResult, { arrived: true, latestWins: true, styled: true, blinking: true, released: true });

  const dyed = await page.evaluate(async () => {
    const { characterSpec } = await import('./src/art/story-looks.mjs');
    const { loadStoryPortrait } = await import('./src/art/character-art.mjs');
    const { HEROINE_IDS, HEROINES } = await import('./src/data/cast.mjs');
    const { newGame } = await import('./src/sim.mjs');
    const results = [];
    async function exercise(spec, expected) {
      const original = await loadStoryPortrait(spec);
      for (const slot of ['top', 'outer', 'dress']) {
        if (spec.wear[slot]) spec.wear[slot].c = ['#00636f', '#ff8f40'];
      }
      const painted = await loadStoryPortrait(spec);
      if (painted?.name !== expected || original.key === painted.key) throw Error('Missing costume: ' + expected);
      const canvas = document.createElement('canvas');
      canvas.width = painted.image.width;
      canvas.height = painted.image.height;
      const g = canvas.getContext('2d', { willReadFrequently: true });
      g.drawImage(original.image, 0, 0);
      const before = g.getImageData(0, 0, canvas.width, canvas.height).data;
      const after = painted.image.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
      let changed = 0;
      for (let i = 0; i < before.length; i += 4) {
        if (before[i + 3] !== after[i + 3]) throw Error('Alpha changed: ' + expected);
        if (after[i + 3] < 192) continue;
        const delta = Math.abs(after[i] - before[i]) + Math.abs(after[i+1] - before[i+1]) + Math.abs(after[i+2] - before[i+2]);
        if (delta > 80) changed++;
      }
      if (changed < 512) throw Error('No visible colour change: ' + expected);
      const repeat = await loadStoryPortrait(spec);
      if (repeat.image !== painted.image) throw Error('Repeated repaint: ' + expected);
      results.push({ art: expected, changed });
    }
    for (const preset of ['uniform', 'casual', 'date']) {
      for (const id of ['hero', ...HEROINE_IDS]) {
        if (id === 'hero' && preset !== 'uniform') continue;
        const state = newGame();
        if (id !== 'hero') state.girls[id].wear = structuredClone(HEROINES[id].outfits[preset]);
        await exercise(characterSpec(id, 'normal', state), preset === 'uniform' ? id : id + '-' + preset);
      }
    }
    for (const [id, name, slot, garment] of [
      ['linxia', 'pool', 'dress', 'swim-onepiece'], ['tangmi', 'pajama', 'top', 'pajama-top'],
      ['bailu', 'lounge', 'outer', 'lounge-robe'], ['bailu', 'stargazing', 'outer', 'cardigan'],
    ]) {
      const spec = characterSpec(id);
      spec.wear[slot] = { id: garment };
      await exercise(spec, id + '-' + name);
    }
    return results;
  });
  assert.equal(dyed.length, 26);
  assert.deepEqual(page.problems, []);
  console.log('Eight actors, movement, rapid changes, disposal, 26 illustrated dye checks passed.');
  console.table(dyed);
} finally {
  await browser.close();
  await server.close();
}
