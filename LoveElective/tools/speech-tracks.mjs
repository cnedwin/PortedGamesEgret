// Precompute a compact 25 Hz amplitude track from the shipped speech.
// It shares the mixer clock, so a pause, replay or interrupted decode cannot
// leave an autonomous mouth timeline running.
import { writeFile, readFile } from 'node:fs/promises';
import { launch, serve } from '../../tools/lib/browser.mjs';
const site = await serve();
const browser = await launch().catch(async error => { await site.close(); throw error; });
try {
  const { cues } = JSON.parse(await readFile(new URL('../assets/audio/voice/manifest.json', import.meta.url)));
  const page = await browser.newPage();
  await page.goto(site.url + 'LoveElective/assets/audio/voice/manifest.json');
  const tracks = await page.evaluate(async cues => {
    const decoder = new OfflineAudioContext(1, 1, 24000);
    const tracks = {};
    for (const { id, file } of cues) {
      const response = await fetch(file);
      if (!response.ok) throw Error(file);
      const sound = await decoder.decodeAudioData(await response.arrayBuffer());
      const x = sound.getChannelData(0), levels = [];
      for (let i = 0; i < x.length; i += 960) {
        let power = 0;
        const end = Math.min(i + 960, x.length);
        for (let k = i; k < end; k++) power += x[k] * x[k];
        levels.push(Math.sqrt(power / (end - i)));
      }
      const peak = Math.max(.025, [...levels].sort((a,b) => a - b)[Math.floor(levels.length * .88)]);
      tracks[id] = levels.map(x => Math.round(15 * Math.min(1, Math.max(0, x / peak - .035) ** .6)).toString(16)).join('');
    }
    return tracks;
  }, cues);
  console.log('Speech tracks', Object.keys(tracks).length);
  await writeFile(new URL('../src/data/speech-tracks.mjs', import.meta.url),
    '// Generated from the game voice manifest by tools/speech-tracks.mjs.\nexport const tracks = ' + JSON.stringify(tracks, null, 2) + ';\n');
} finally { await browser.close(); await site.close(); }
