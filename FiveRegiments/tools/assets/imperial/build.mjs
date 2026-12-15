// Build-only dependencies are documented in README.md in this directory.
import { join } from 'node:path';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { drafting } from './mesh.mjs';
import { atlas } from './surface.mjs';
import { cast } from './roster.mjs';
import { tailor } from './tailor.mjs';
import { saddler } from './horse.mjs';

const args = process.argv.slice(2);
const check = args.includes('--check');
const names = args.filter(arg => arg !== '--check');
const ids = [...Object.keys(cast), 'horse'];
const limits = {high: 42000, mid: 18000, low: 7000};
const output = process.env.IMPERIAL_OUT;
const tiers = process.env.IMPERIAL_TIER ? [process.env.IMPERIAL_TIER] : Object.keys(limits);
for (const name of names) if (!ids.includes(name)) throw Error('Unknown regiment ' + name);
for (const tier of tiers) if (!Object.hasOwn(limits, tier)) throw Error('Unknown LOD ' + tier);
if (output && !check) mkdirSync(output, {recursive: true});

for (const id of names.length ? names : ids) {
  const file = tier => new URL('../../../assets/characters/' + id + '-' + tier + '.glb', import.meta.url);
  for (const quality of tiers) {
    const g = drafting(file('high'), id, quality);
    if (id === 'horse') saddler(g);
    else tailor(g);
    if (g.count() > limits[quality]) throw Error('Triangle budget exceeded for ' + id + ' ' + quality);
    const extras = id === 'horse' ? undefined : { regiment:id, ageGroup:'adult', ...cast[id] };
    const glb = g.glb(atlas(id, quality), extras);
    const target = output ? join(output, id + '-' + quality + '.glb') : file(quality);
    if (check) {
      if (!glb.equals(readFileSync(target))) throw Error('Out of date ' + target);
    } else writeFileSync(target, glb);
    console.log(id, quality, g.count(), 'triangles', glb.length, 'bytes');
  }
}
