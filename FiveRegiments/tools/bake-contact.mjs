// Offline fit in character-local space. Run after changing the actors or swing animation.
// Records no skin, textures or mesh data. The deterministic simulation never imports the renderer.
import '../vendor/node-register.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const { Scene3D, loadGltf3D } = await import('@egret/engine/world3d');
import { createMotion, swingPhase } from '../src/view/motion.mjs';
const { createFigure } = await import('../src/view/figure.mjs');
import { createFight, TICK } from '../src/sim/fight.mjs';

const read = name => readFileSync(new URL('../assets/' + name, import.meta.url));
const samples = {};
const height = { yulin:1.8, tiger:1.77, vanguard:1.88, plume:1.8, archer:1.76 };
for (const regiment of Object.keys(height)) {
  const bin = read('motion/' + regiment + '.bin');
  const motion = createMotion(JSON.parse(read('motion/' + regiment + '.json')),
    bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength));
  const rows = samples[regiment] = {};
  for (const direction of ['L','UL','DL','R','UR','DR','O','T']) {
    const line = direction.slice(-1);
    const body = await loadGltf3D(read('characters/' + regiment + '-high.glb'), {
      decodeImage: async () => ({ data: new Uint8Array(4), width:1, height:1 })
    });
    const figure = createFigure({regiment, body, motion, world:new Scene3D(), height:height[regiment]});
    try {
      const game = createFight({hero:{regiment,mounted:false,at:[0,0]},foes:[{regiment:'tiger',at:[0,-9]}],seed:5});
      game.precision = true;
      const h = game.hero;
      h.knife = regiment === 'archer';
      for(let i=0;i<36;i++) figure.update(h,game,TICK);
      const blow=h.r.blows[line];
      const a=h.act={kind:'swing',line,direction,precision:true,blow,wind:blow.wind,
        recover:blow.recover,reach:blow.reach,t:0,releaseOnly:true,held:0,releaseAt:TICK,prepCap:blow.wind*.72};
      const row=rows[direction]=[];
      for(let i=1;i<=65;i++){
        game.time=a.t=i*TICK;
        if(a.t>=a.wind && !a.struck){a.struck=true;a.strikeAt=a.t}
        figure.update(h,game,TICK);
        const phase=swingPhase(a,h.knife ? h.r.offhand : h.r.weapon,false);
        if(phase>=1 && phase<=2.92){
          figure.holder.updateWorldMatrices(true);
          const [base,tip]=figure.blade();
          // metres, +x right, +z forward, +y above ground.
          const sample=[phase,base[0],base[1],-base[2],tip[0],tip[1],-tip[2]].map(n=>Math.round(n*1000));
          // An animation tick can round to the centre just before the actual
          // strike. Keep a unique phase, preferring the real strike pose.
          if(row.at(-1)?.[0]===sample[0]) row.pop();
          row.push(sample);
        }
        if(phase>2.92)break;
      }
      if(!row.some(r=>r[0]===2000))throw Error('missing centre for '+regiment+direction);
    } finally { figure.dispose() }
  }
}
const path=fileURLToPath(new URL('../src/sim/contact-tracks.mjs',import.meta.url));
const content='// Generated in millimetres and milli-phases by tools/bake-contact.mjs\nexport const CONTACT_TRACKS = '+
    JSON.stringify(samples).replaceAll('":[[','": [[').replaceAll(']],"',']],\n    "').replaceAll('":{"','": {\n    "').replaceAll('},"','},\n"')+';\n';
if(process.argv.includes('--check')){
  if(readFileSync(path,'utf8')!==content)throw Error('Contact paths out of date');
}else writeFileSync(path,content);
