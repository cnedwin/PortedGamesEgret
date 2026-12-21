import { createBrowserAudio } from '@egret/engine/web/audio';
import { createAudio } from './audio.mjs';

const BASE = new URL('../assets/', import.meta.url);
const DIALOGUE_TAKE = '20261117';

function openMixer() {
  try {
    return createBrowserAudio({
      volume: 0.87,
      limiter: { threshold: -12, knee: 18, ratio: 4.2, attack: 0.008, release: 0.22 },
      buses: [
        { name: 'music', volume: 0.42 },
        { name: 'ambience', volume: 0.22 },
        { name: 'effects', volume: 0.83 },
        { name: 'menu', volume: 0.64 },
        { name: 'dialogue', volume: 0.96 }
      ]
    });
  } catch (error) {
    if (error.code !== 'AUDIO_HOST_UNAVAILABLE') throw error;
    return null;
  }
}

export function createSnowWebAudio(browser = globalThis) {
  // Install Egret's gesture handler before the first title press.
  async function load(name) {
    const url = new URL(name, BASE);
    if (name.startsWith('dialogue/')) url.searchParams.set('take', DIALOGUE_TAKE);
    else url.searchParams.set('score', 'lanterns-1');
    const response = await browser.fetch(url);
    return response.ok ? response : null;
  }
  return createAudio({
    output: openMixer(),
    async readBytes(name) { return (await load(name))?.arrayBuffer(); },
    async readJson(name) { return (await load(name))?.json(); }
  });
}
