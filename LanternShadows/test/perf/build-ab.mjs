// Isolated solver substitution test. Nothing in the retail game imports this file.
// node test/perf/build-ab.mjs GAME ENGINE NEW-OUTPUT
import fs from 'node:fs/promises';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {buildProfile} from './build-profile.mjs';

const [root,engine,out]=process.argv.slice(2).map(a=>path.resolve(a));
if(!out)throw Error('Expected GAME ENGINE NEW-OUTPUT');
const destination=path.join(await fs.realpath(path.dirname(out)),path.basename(out));
for(const checkout of [path.dirname(await fs.realpath(root)),await fs.realpath(engine)]) {
  const rel=path.relative(checkout,destination);
  if(!path.isAbsolute(rel) && !rel.startsWith('..'+path.sep)) throw Error('Use a private path outside the source trees');
}
const dir=await fs.mkdtemp(path.join(tmpdir(),'lantern-ab-'));
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
function change(source,from,to) {
  if (source.split(from).length!==2) throw Error('Expected one match: '+from);
  return source.replace(from,()=>to);
}
try {
  for(const file of ['assets','src','vendor','index.html','style.css'])
    await fs.cp(path.join(root,file),path.join(dir,file),{recursive:true});
  const core=await fs.readFile(path.join(engine,'Wing/public/vendor/spine/spine-core-4.3.13.min.mjs'));
  await fs.writeFile(path.join(dir,'src/bench-core.mjs'),core);
  const adapter=await fs.readFile(new URL('./solver-spine.mjs',import.meta.url),'utf8');
  await fs.writeFile(path.join(dir,'src/bench-spine.mjs'),change(adapter,"'lantern-spine-core'","'./bench-core.mjs'"));
  const file=path.join(dir,'src/puppets.mjs');
  let s=await fs.readFile(file,'utf8');
  s=`import {createSpineFactory} from './bench-spine.mjs';
const variant = new URL(location.href).searchParams.get('solver');
const compare = ['spine','bones','spine-mix','bones-mix','spine-batch','auto'].includes(variant);
if (!compare && !['cache','shared'].includes(variant)) throw Error('Unknown solver variant');
if (new URL(location.href).searchParams.has('liveClones') !== (variant!=='cache')) throw Error('Use liveClones for every group except cache');
`+s;
  s=change(s,'return [name, { rig, lease,',`const spine = name==='wukong' ? createSpineFactory(skeleton,new TextDecoder().decode(bytes), {alignLoops:true, slotOutput: variant!=='spine-batch'}) : null;
    return [name, { spine, rig, lease,`);
  const actor=s.match(/  const actor = createBonesPlayer\(rig, .*?\);/)?.[0];
  if(!actor)throw Error('Missing actor factory');
  s=change(s, actor,`  const actor = clone && compare ? (variant.startsWith('spine') ? asset.spine() : createBonesPlayer(rig)) :
    `+actor.split(' = ')[1]);
  s=change(s,'      actor.play(name,',`      if (clone && (['spine','bones','spine-batch'].includes(variant))) mix=0;
      actor.play(name,`);
  if (s.includes('createBonesPoseCache')) throw Error('Update the diagnostic for the native cache path');
  if ((await fs.readFile(path.join(dir,'src/bones-runtime/egret-bones.mjs'),'utf8')).includes('function createBonesPoseCache(')) {
    s="import {createBonesPoseCache} from './bones-runtime/egret-bones.mjs';\n"+s;
    s=change(s,'{ spine, rig, lease,',"{ auto: variant==='auto' ? createBonesPoseCache(rig,mesh) : null, spine, rig, lease,");
    s=change(s,'const data = mesh(actor.pose());','const data = asset.auto && clone ? asset.auto.sample(actor) : mesh(actor.pose());');
  } else {
    s+="\nif (variant==='auto') throw Error('Exact geometry cache is unavailable on this engine');\n";
  }
  await fs.writeFile(file,s);
  const main=path.join(dir,'src/main.mjs');
  let text=await fs.readFile(main,'utf8');
  // Wall time must not alter the glyphs submitted on otherwise identical frames.
  text=change(text,'if (now - toldAt < 200) return;', 'if (act.time - toldAt < .2) return;');
  text=change(text,'toldAt = now;', 'toldAt = act.time;');
  text=change(text,'Math.round(1000 / frameMs)', '60');
  await fs.writeFile(main,text);
  const built=await buildProfile({root:dir,out,backpressure:true});
  await fs.copyFile(path.join(engine,'third-party/spine-core-4.3.13.LICENSE'),path.join(out,'vendor/Spine-LICENSE'));
  console.log(JSON.stringify({...built,core:digest(core),adapter:digest(adapter)},null,2));
}finally{await fs.rm(dir,{recursive:true,force:true});}
