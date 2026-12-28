// Build the browser launch graph, deferred river and independent score worker.
// Engine imports always resolve through the restored, unmodified local copy.
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { mkdir, readdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { resolve, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const esbuild = createRequire(import.meta.url)(process.env.ESBUILD_MODULE || 'esbuild');
if(esbuild.version !== '0.28.2') throw Error('Use esbuild 0.28.2');
const sha = value => createHash('sha256').update(value).digest('hex');
const text = async file => (await readFile(file,'utf8')).replaceAll('\r\n','\n');
const {imports} = JSON.parse(await text('vendor/importmap.json'));
const options = {
  bundle:true, format:'esm', target:'es2022', platform:'browser', charset:'utf8', minify:true,
  legalComments:'inline', write:false, metafile:true, outdir:'bundle',
  entryNames:'[name]-[hash]', chunkNames:'chunk-[hash]', outExtension:{'.js':'.mjs'},
  plugins:[{ name:'restored-engine', setup(build){
    build.onResolve({filter:/^(@egret\/|#egret-|robust-predicates$)/},({path})=>{
      if(!Object.hasOwn(imports,path)) throw Error('Missing engine entry '+path);
      return build.initialOptions.external && path.startsWith('@egret/')
        ? {path, external:true} : {path:resolve(imports[path])};
    });
  }}]
};
const score=await esbuild.build({...options, entryPoints:{score:'src/sound.mjs'}, define:{document:'undefined'}});
const worker=basename(score.outputFiles[0].path);
const game=await esbuild.build({...options, external:['@egret/*'], splitting:true, entryPoints:{game:'src/main.mjs'},
  define:{SCORE_WORKER:JSON.stringify('./'+worker)}});
const inputs={},outputs={},assets={};
const sources=new Set(['tools/bundle.mjs','vendor/importmap.json','vendor/SOURCE.md','engine-files.json','style.css',
  ...Object.keys(score.metafile.inputs),...Object.keys(game.metafile.inputs)]);
for(const file of [...sources].sort())inputs[file]=sha(await text(file));
for(const file of (await readdir('assets',{recursive:true})).sort()){
  if(/\.(webp|png|glb|bin)$/.test(file)) assets[file]=sha(await readFile('assets/'+file));
}
await mkdir('bundle',{recursive:true});
for(const {path,contents} of [...score.outputFiles,...game.outputFiles]){
  outputs[basename(path)]=sha(contents);
  await writeFile(path,contents);
}
function entryFor(source) {
  const path=Object.keys(game.metafile.outputs).find(key=>game.metafile.outputs[key].entryPoint===source);
  if(!path)throw Error('Missing bundle entry for '+source);
  return basename(path);
}
const entry=entryFor('src/main.mjs'), river=entryFor('src/river/scene.mjs');
const engine=JSON.parse(await text('engine-files.json')).revision;
const html=(await text('index.html')).replace(/'\.\/bundle\/game-[A-Z0-9]+\.mjs'/g,"'./bundle/"+entry+"'");
if(!html.includes("'./bundle/"+entry+"'"))throw Error('Missing production loader');
await writeFile('index.html',html);
inputs['index.html']=sha(html);
await writeFile('bundle/manifest.json',JSON.stringify({engine,esbuild:esbuild.version,entry,river,worker,assets,inputs,outputs},null,2)+'\n');
for(const file of await readdir('bundle'))
  if(/^(game|score|chunk)-[A-Z0-9]+\.mjs$/.test(file) && !Object.hasOwn(outputs,file)) await unlink('bundle/'+file);
console.log(entry,river,worker,sources.size,'inputs',Object.keys(outputs).length,'outputs');
