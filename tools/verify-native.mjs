// Run the bundled verifier unchanged except for the browser's GPU backend.
// Never mix this evidence into the default SwiftShader baseline.
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { GAMES } from '../showcase/games.js';
import { ROOT, identifyGpu, launch } from './lib/browser.mjs';

const [directory, ...selection] = process.argv.slice(2);
const catalog = GAMES.map(game => game.folder);
if (!directory || selection.some(id => !catalog.includes(id))) {
  throw new Error('Usage: node tools/verify-native.mjs NEW_OUTPUT_DIRECTORY [GameFolder ...]');
}
const folder = resolve(directory);
await mkdir(folder);
for (const id of new Set(selection.length ? selection : catalog)) {
  const root = join(ROOT, id);
  const out = join(folder, id);
  await mkdir(out);
  let renderer;
  const chromium = {
    async launch() {
      const browser = await launch({ nativeGpu: true });
      try {
        renderer = await identifyGpu(browser);
        return browser;
      } catch (error) {
        await browser.close();
        throw error;
      }
    }
  };
  try {
    const { verifyGame, loadPng } = await import(pathToFileURL(join(root, 'vendor/egret/tools/verify-game.mjs')));
    const result = await verifyGame({ chromium, PNG: loadPng().PNG, file: join(root, 'index.html'), out });
    if (!renderer) throw Error('No browser GPU record');
    await writeFile(join(out, 'native.json'), JSON.stringify({ ...result, renderer }, null, 2) + '\n');
    console.log(id, result.pass ? 'PASS' : 'FAIL', Object.keys(result.checks).filter(key => !result.checks[key].pass).join(' '));
    if (!result.pass) process.exitCode = 1;
  } catch (error) {
    console.error(id, error.message);
    process.exitCode = 1;
  }
}
