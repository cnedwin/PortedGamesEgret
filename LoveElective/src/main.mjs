// Start-up and the overall flow of a play-through:
// title → prologue → days on campus → the last night → ending → title.
import { createGame, sim } from './game.mjs';
import { titleScreen } from './screens/title.mjs';
import { playScript } from './screens/story.mjs';
import { campus } from './screens/campus.mjs';
import { finale } from './screens/finale.mjs';
import { openAlbum, pickPerk } from './screens/memories.mjs';
import { replayMemoryScene } from './screens/memory-replay.mjs';
import { KEEPSAKES } from './story/keepsake-dates.mjs';
import { PROLOGUE } from './story/scenes.mjs';
import { preparePhoneSky } from './art/campus-art.mjs';
import { preloadCharacterArt } from './art/character-art.mjs';

const holder = document.getElementById('game');
const params = new URLSearchParams(location.search);

function showError(error) {
  console.error(error);
  // If WebGPU was asked for and failed, play with WebGL2 instead.
  if (holder.dataset.backend === 'webgpu') {
    params.set('backend', 'webgl2');
    location.replace(`${location.pathname}?${params}`);
    return;
  }
  window.showCampusRetry();
}

async function start() {
  globalThis.egretLaunch?.stage('assets');
  const characterArt = preloadCharacterArt();
  // WebGL2 by default; ?backend=webgpu draws with WebGPU where the browser has it.
  let backend = params.get('backend') === 'webgpu' && navigator.gpu ? 'webgpu' : 'webgl2';
  const pixelRatio = Math.min(2, Math.max(1, Number(params.get('ratio')) || Math.min(devicePixelRatio || 1, 1.5)));
  let game;
  holder.dataset.backend = backend;
  try {
    game = await createGame(holder, { backend, pixelRatio, onError: showError });
  } catch (error) {
    if (backend !== 'webgpu') throw error;
    backend = 'webgl2';
    holder.replaceChildren();
    holder.dataset.backend = backend;
    game = await createGame(holder, { backend, pixelRatio, onError: showError });
  }
  globalThis.egretLaunch?.stage('scene');
  const canvas = game.stage.canvasElement;
  canvas.addEventListener('pointerdown', () => game.audio.unlock());
  addEventListener('keydown', () => game.audio.unlock());
  window.loveElective = game; // handy for inspecting a running game from the console

  // Optional journal art loads while the title is already interactive.
  void preparePhoneSky();
  let launch = globalThis.egretLaunch;
  for (;;) {
    const choice = await titleScreen(game, characterArt, launch);
    launch = undefined;
    if (choice === 'album') {
      game.importMemoryScenes();
      await game.fadeIn(0.3);
      let selected, section='branches';
      for (;;) {
        const scene = await openAlbum(game, section, selected?.girl);
        if (!scene) break;
        if (scene==='cinema') {
          const { gallery } = await import('./screens/gallery.mjs');
          await gallery(game);
          continue;
        }
        selected = KEEPSAKES.find(item => item.id === scene);
        section = selected ? 'keepsakes' : scene.startsWith('future-') ? 'endings' : 'branches';
        await replayMemoryScene(game, scene);
      }
      continue;
    }
    if (choice === 'continue' && game.load()) {
      await game.fadeIn();
    } else {
      // From the second term on, one perk earned earlier may come along.
      let perk = null;
      if (sim.unlockedPerks(game.memories).length) {
        await game.fadeIn(0.3);
        perk = await pickPerk(game);
        await game.fadeOut(0.3);
      }
      game.newGame(perk);
      await game.world.setScene('gate', 'day');
      await game.fadeIn();
      if(game.memories.postcard){
        const { firstPostcard }=await import('./screens/postcard.mjs');
        await firstPostcard(game);
      }
      await playScript(game, PROLOGUE, { light: 'day' });
      game.save();
    }
    await campus(game);
    await finale(game);
    await game.fadeOut();
  }
}

start().catch(showError);
