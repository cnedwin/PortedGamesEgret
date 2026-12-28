// Produce a content-addressed ESM launch graph, without changing the vendored engine or authoring sources.
import { build, version } from 'esbuild';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, readdirSync, lstatSync, mkdirSync, unlinkSync, existsSync } from 'node:fs';
import { dirname, basename, join, resolve, relative, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..');
const output=join(root,'bundle'), check=process.argv.includes('--check');
const posix=p=>p.replaceAll('\\','/');
const rel=p=>posix(relative(root,p));
const owned=p=>!isAbsolute(p)&&!p.split(/[\\/]/).includes('..');
const source=p=>{if(!owned(p))throw Error('Unowned launch input: '+p);return readFileSync(join(root,p));};
const canonical=bytes=>Buffer.from(bytes.toString('utf8').replace(/\r\n/g,'\n'));
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const generated=p=>p===basename(p)&&/^(?:main|chunk)-[A-Z0-9]+\.mjs$/.test(p);
if(version!=='0.28.2')throw Error('Expected pinned esbuild 0.28.2');
if(existsSync(output)&&(!lstatSync(output).isDirectory()||lstatSync(output).isSymbolicLink()))throw Error('Unexpected launch output');
const manifestPath=join(output,'manifest.json');
const old=existsSync(manifestPath)?JSON.parse(readFileSync(manifestPath,'utf8')):null;
if(existsSync(output))for(const name of readdirSync(output)){
  const info=lstatSync(join(output,name));
  if(!info.isFile()||info.isSymbolicLink()||(name!=='manifest.json'&&(!generated(name)||!Object.hasOwn(old?.outputs??{},name))))throw Error('Unexpected launch file: '+name);
}

const imports=JSON.parse(source('vendor/importmap.json')).imports;
const result=await build({
  absWorkingDir:root,entryPoints:['src/main.mjs'],outdir:output,bundle:true,splitting:true,
  format:'esm',platform:'browser',target:'es2022',minify:true,write:false,metafile:true,
  outExtension:{'.js':'.mjs'},entryNames:'[name]-[hash]',chunkNames:'chunk-[hash]',legalComments:'inline',
  external:['@egret/*'],
  banner:{js:'// Generated NineProvinces ESM. Egret is resolved through the document import map.'},
  plugins:[{name:'resolve-vendored-entries',setup(plugin){
    plugin.onResolve({filter:/^(?:@egret\/|#egret-|robust-predicates$)/},({path})=>{
      const target=imports[path];
      if(!target||!owned(target))return {errors:[{text:'Missing declared import '+path}]};
      return path.startsWith('@egret/')?{path,external:true}:{path:resolve(root,target)};
    });
  }}]
});
const artifacts=Object.fromEntries(result.outputFiles.map(file=>{
  const name=posix(relative(output,file.path));if(!generated(name))throw Error('Unexpected generated output: '+name);
  return [name,Buffer.from(file.contents)];
}));
const ordered=record=>Object.fromEntries(Object.entries(record).sort(([a],[b])=>a<b?-1:a>b?1:0));
const graph=ordered(Object.fromEntries(Object.entries(result.metafile.outputs).map(([path,item])=>{
  const name=posix(relative(output,resolve(root,path)));
  if(!Object.hasOwn(artifacts,name))throw Error('Unknown output: '+name);
  const engineImports=[];
  const dependencies=item.imports.filter(i=>{
    if(!i.external)return true;
    if(!i.path.startsWith('@egret/')||!Object.hasOwn(imports,i.path))throw Error('Unexpected external import: '+i.path);
    engineImports.push({specifier:i.path,kind:i.kind});
    return false;
  }).map(i=>{
    const file=posix(relative(output,resolve(root,i.path)));
    if(!Object.hasOwn(artifacts,file))throw Error('Unexpected external chunk: '+i.path);
    return {file,kind:i.kind};
  });
  return [name,{entry:item.entryPoint?posix(item.entryPoint):null,dependencies,engineImports}];
})));
const entryFor=path=>Object.keys(graph).find(name=>graph[name].entry===path);
const entry=entryFor('src/main.mjs');if(!entry)throw Error('Missing launch entry');
const startup=new Set();function visit(name){if(!name||startup.has(name))return;startup.add(name);for(const link of graph[name].dependencies)if(link.kind==='import-statement')visit(link.file);}
visit(entry);
// Modulepreload follows the document's engine map. Preload only generated
// game chunks here so both local and shared engine URLs remain usable.
const preload=[entry,...[...startup].filter(name=>name!==entry).sort()];
let html=canonical(source('index.html')).toString();
function block(id,contents){const begin=`  <!-- launch-${id}:start -->`,end=`  <!-- launch-${id}:end -->`,a=html.indexOf(begin),b=html.indexOf(end);if(a<0||b<a||html.indexOf(begin,a+1)!==-1||html.indexOf(end,b+1)!==-1)throw Error('Missing or duplicate launch block '+id);html=html.slice(0,a+begin.length)+'\n'+contents+'\n'+html.slice(b);}
block('preload',`  <script>\n    if (new URLSearchParams(location.search).get('raw') !== '1') {\n      for (const file of ${JSON.stringify(preload)}) {\n        const link = document.createElement('link');\n        link.rel = 'modulepreload'; link.href = './bundle/' + file; document.head.append(link);\n      }\n    }\n  </script>`);
block('entry',`  <script type="module">\n    try {\n      if (new URLSearchParams(location.search).get('raw') === '1') await import('./src/main.mjs');\n      else await import('./bundle/${entry}');\n    } catch (error) {\n      globalThis.egretLaunch?.fail();\n      const loading = document.querySelector('#loading');\n      if (loading) loading.textContent = '游戏加载失败，请刷新重试。 · Could not load the game; reload to retry.';\n      console.error(error);\n    }\n  </script>`);
const engine=source('vendor/SOURCE.md').toString().match(/commit `([a-f0-9]{40})`/)?.[1];if(!engine)throw Error('Missing engine pin');
const inputNames=[...new Set([...Object.keys(result.metafile.inputs).map(posix),
  // Independent module worker stays at its original URL and is part of the
  // delivered launch contract, even though it is not in the main ESM graph.
  'src/view3d/terrain-worker.mjs','tools/launch-bundle/build.mjs','tools/launch-bundle/package.json','tools/launch-bundle/package-lock.json','vendor/importmap.json','vendor/SOURCE.md'])].sort();
const inputs=Object.fromEntries(inputNames.map(name=>[name,digest(canonical(source(name)))]));
const outputs=ordered(Object.fromEntries(Object.entries(artifacts).map(([name,bytes])=>[name,digest(bytes)])));
const manifest=JSON.stringify({schema:1,engine,esbuild:version,entry,preload,sourceHash:'sha256-utf8-lf',inputs,outputs,graph},null,2)+'\n';
if(check){
  if(!old||readFileSync(manifestPath,'utf8').replace(/\r\n/g,'\n')!==manifest||canonical(source('index.html')).toString()!==html)throw Error('Launch graph is obsolete; rebuild');
  for(const [name,bytes] of Object.entries(artifacts))if(!readFileSync(join(output,name)).equals(bytes))throw Error('Launch output mismatch: '+name);
}else{
  mkdirSync(output,{recursive:true});
  for(const [name,bytes] of Object.entries(artifacts))writeFileSync(join(output,name),bytes);
  writeFileSync(join(root,'index.html'),html);writeFileSync(manifestPath,manifest);
  for(const name of Object.keys(old?.outputs??{}))if(generated(name)&&!Object.hasOwn(outputs,name))unlinkSync(join(output,name));
}
console.log(`${check?'Verified':'Built'} ${Object.keys(outputs).length} ESM chunks (${preload.length} startup preloads), ${Object.values(artifacts).reduce((s,b)=>s+b.length,0)} bytes, Egret ${engine}`);
