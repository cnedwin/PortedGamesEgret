import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const [sdk, output] = process.argv.slice(2);
if (!sdk || !output || process.argv.length !== 4)
  throw Error('Usage: node tools/prepare-native.mjs <EgretEngine checkout> <new output directory>');

const source = fileURLToPath(new URL('../', import.meta.url));
const prepare = path.resolve(sdk, 'runtime-sdk/examples/snowtemple/prepare-portable-duel.mjs');
execFileSync(process.execPath, [
  prepare, source, path.resolve(output), '--full', '--source-lock', path.join(source, 'native/source-lock.json')
], { stdio: 'inherit' });
