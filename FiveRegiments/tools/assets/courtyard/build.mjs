// Rebuild the three levels of detail offline. Usage and dependency versions in README.md.
import { mkdirSync,writeFileSync } from 'node:fs';
import { mesh,encode } from './mesh.mjs';
import { atlas } from './finish.mjs';
import { gate,gatehouse,wall,watchtower,pavilion,palace,beacon } from './architecture.mjs';

import * as camp from './camp.mjs';
import * as garden from './garden.mjs';
import { clay,dawn } from './weather.mjs';

const models={...garden,...camp,gate,gatehouse,wall,watchtower,pavilion,palace,beacon};
const large = new Set(['gate','gatehouse','banner','palace','tent','pavilion','wall']);
const target = new URL('../../../assets/props/',import.meta.url);
mkdirSync(target,{recursive:true});
clay();
dawn();
for(const [name,build] of Object.entries(models)) {
  const sizes=[];
  for(const level of ['high','mid','low']) {
    const instance=mesh(level);
    build(instance);
    const id=name+'-'+level;
    const data=encode(id,instance,atlas(large.has(name)?instance.lod(128,80,48):instance.lod(64,48,32)));
    writeFileSync(new URL(id+'.glb',target),data);
    sizes.push([instance.indices.length/3,data.length]);
  }
  console.log(name,sizes);
}
