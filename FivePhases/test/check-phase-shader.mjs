// Run from FivePhases after engine hydration. Verification is read-only.
// With --emit, redirect stdout through the repository's canonical text writer.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compileShader2D, createShader2D } from '@egret/engine/shader2d';
import { phaseShader } from '../src/view/phase-shader.mjs';

const output = new URL('../src/view/phase-shader-built.mjs', import.meta.url);
const built = await compileShader2D(phaseShader);
assert.deepEqual(Object.keys(built.texts).sort(), ['glsl', 'msl', 'wgsl']);
assert.ok(!built.inputs.includes('screen') && !built.inputs.includes('time'));
assert.equal(createShader2D({ ...phaseShader, compiled:built }).state, 'ready');
const source = '// Generated from phase-shader.mjs by Egret compileShader2D. See docs/FORECAST.md.\n'
  + 'export default ' + JSON.stringify(built) + ';\n';
if (process.argv.includes('--emit')) process.stdout.write(source);
else {
  // A Git checkout may use CRLF outside the literal. Compare the emitted data
  // itself, including exact shader strings for every target.
  const { default: stored } = await import(output.href);
  assert.equal(JSON.stringify(stored), JSON.stringify(built));
  console.log('Precompiled material is current', built.key, readFileSync(output).length, 'bytes');
}
