// Build from this game's import map. The optional file:// edition inlines every dependency.
import {HERO_FILES} from '../src/origins.mjs';
import {collectibleIds} from '../src/actors/collection.mjs';
import {species} from '../src/creature-library.mjs';
import {createRequire} from 'node:module';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
process.chdir(fileURLToPath(new URL('..',import.meta.url)));
const esbuild=createRequire(import.meta.url)(process.env.ESBUILD_MODULE||'esbuild');
const {imports}=JSON.parse(await readFile('vendor/importmap.json','utf8'));
const options={entryPoints:['src/main.mjs'],bundle:true,write:false,platform:'browser',charset:'utf8',
  format:'esm',target:'es2022',minify:true,legalComments:'inline',metafile:true,
  plugins:[{name:'vendored-imports',setup(build){
    build.onResolve({filter:/^(@egret\/|robust-predicates|#egret-)/},args=>{
      if(!Object.hasOwn(imports,args.path))throw Error('Missing import '+args.path);
      return {path:resolve(imports[args.path])};
    });
  }}]};
// BrowserGame dynamically imports one of two backends. Keep the unused
// WebGPU host lazy in our WebGL2 page, even when building a single bundle.
// Resolve it against the page, since a blob: entry has no relative URL.
// The source import map and the self-contained edition remain unchanged.
const alternate={name:'lazy-webgpu',setup(build){
  build.onLoad({filter:/[\\/]web[\\/]webgpu\.js$/},({path})=>{
    const file='vendor/engine/dist/web/webgpu.js';
    if(path!==resolve(file))return;
    return {contents:`export const {createSharedWebGPUHost}=await import(new URL('./${file}',document.baseURI).href);`};
  });
}};
const build=await esbuild.build({...options,define:{INLINE_MODELS:'false'},plugins:[alternate,...options.plugins]});
const script=build.outputFiles[0].contents;
const hash=data=>createHash('sha256').update(data).digest('hex');
// The normal module and its gzip transport deliver identical JS. Keep both cache keys
// tied to those bytes, even if only the gzip encoder changes between builds.
const sha256=hash(script),version=sha256.slice(0,12);
const html=await readFile('index.html','utf8');
const page=html.replace(/\.\/bundle\/chapter\.(gz|mjs)(?:\?v=[a-f0-9]+)?(?=')/g,
  (_,ext)=>'./bundle/chapter.'+ext+'?v='+version);
for(const ext of ['gz','mjs'])if(!page.includes('./bundle/chapter.'+ext+'?v='+version+"'"))
  throw Error('Missing launch entry for '+ext);
const creatureIds=[...species,...collectibleIds];
const beasts=creatureIds.map(k=>'assets/creatures/'+k+'.glb');
const inputs=Object.keys(build.metafile.inputs).concat([...beasts,...HERO_FILES,'assets/title.ttf','assets/realms.webp','vendor/importmap.json']).sort();
const digest=createHash('sha256');
for(const file of inputs)digest.update(file).update(await readFile(file));
await mkdir('bundle',{recursive:true});
await writeFile('bundle/chapter.mjs',script);
// Static mirrors do not always apply HTTP compression. Keep the standard
// module for direct import, caching proxies and CSPs that disallow blob URLs.
const packed=gzipSync(script,{level:9});
await writeFile('bundle/chapter.gz',packed);
await writeFile('bundle/manifest.json',JSON.stringify({
  engine:(await readFile('vendor/SOURCE.md','utf8')).match(/commit .([a-f0-9]{40})/)[1],
  esbuild:esbuild.version,bytes:script.length,packedBytes:packed.byteLength,sha256,sources:digest.digest('hex'),inputs
},null,2)+'\n');
if(page!==html)await writeFile('index.html',page);
console.log('Bundled',inputs.length,'inputs into',script.length,'bytes');
const target=process.argv.find(s=>s.startsWith('--standalone='))?.slice(13);
if(target){
 const data=async(name,type)=>'data:'+type+';base64,'+(await readFile(name)).toString('base64');
 const css=(await readFile('style.css','utf8')).replace('./assets/title.ttf',await data('assets/title.ttf','font/ttf'));
 // Keep large payloads out of the JavaScript parser and V8's constant
 // pool. Only the active model is converted to bytes by the URL loader.
 const models=[...HERO_FILES,...beasts];
 const payloads=await Promise.all(models.map(async file=>
   '<script type="application/octet-stream" id="model-'+file+'">'+(await readFile(file)).toString('base64')+'</script>'));
 const result=await esbuild.build({...options,define:{INLINE_SKY:JSON.stringify(await data('assets/realms.webp','image/webp')),INLINE_SCORE:JSON.stringify(await readFile('src/audio/score.mjs','utf8')),INLINE_MODELS:'true'}});
 const text=result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
 const notices=await Promise.all(['vendor/NOTICE','vendor/LICENSE','vendor/robust-predicates/LICENSE','assets/OFL.txt'].map(f=>readFile(f,'utf8')));
 const html=(await readFile('index.html','utf8'))
    .replace(/<script id="transport">[\s\S]*?<\/script>/,'')
    .replace(/<link rel="stylesheet"[\s\S]*?<\/script>/,()=>'<style>'+css+'</style>')
    .replace(/<script type="module"[\s\S]*?<\/script>/,()=>payloads.join('\n')+'\n<script type="module">'+text+'</script>')
    .replace('</body>',()=>'<script type="text/plain" id="notices">'+notices.join('\n')+'</script></body>');
 await writeFile(target,html);
 console.log('Standalone',target,Buffer.byteLength(html));
}
