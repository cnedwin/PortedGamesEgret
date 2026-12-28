// node tools/bundle.mjs (or set ESBUILD to the absolute path of its entry module).
// Split at the same import() boundaries as the source, with no remote runtime.
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const at=name=>path.join(root,name);
const from=name=>fs.readFileSync(at(name),'utf8');
const digest=input=>createHash('sha256').update(input).digest('hex');
const map=()=>JSON.parse(from('index.html').match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports;

export function sourceHash(vendor=at('vendor')){
  const h=createHash('sha256');
  const src=fs.readdirSync(at('src'),{recursive:true}).filter(f=>f.endsWith('.mjs'));
  for(const file of src.map(name=>name.split(path.sep).join('/')).sort()){
    const name='src/'+file;
    h.update(name).update(from(name));
  }
  // Only the restored engine snapshot is a build input. A local sync client
  // can leave unrelated copies next to modules. Missing declared files fail.
  const manifest=JSON.parse(from('engine-files.json'));
  const engine=manifest.files.filter(name=>name.endsWith('.js'));
  for(const file of [...engine,'importmap.js'].sort()){
    h.update('vendor/'+file).update(fs.readFileSync(path.join(vendor,file),'utf8'));
  }
  return h.update(from('art-handoff/assets.mjs')).update(JSON.stringify(map())).update(from('tools/bundle.mjs')).digest('hex');
}

async function bundle(){
  const esbuild=await import(process.env.ESBUILD||'esbuild'),imports=map();
  const output=await esbuild.build({
    absWorkingDir:root,entryPoints:['src/main.mjs'],outdir:'build',chunkNames:'part-[name]-[hash]',
    minify:true,charset:'utf8',format:'esm',splitting:true,target:'es2022',bundle:true,
    write:false,legalComments:'none',metafile:true,
    banner:{js:'/*! Wulin / Egret Rebuild (Apache-2.0). Original modules, licenses and notices in src/ and vendor/. */'},
    plugins:[{name:'wulin-page',setup(builder){
      builder.onResolve({filter:/^[^./]/},a=>a.kind==='entry-point'?undefined:imports[a.path]?{path:a.path,external:true}:{errors:[{text:'Unmapped module '+a.path}]});
      // Preserve every URL relative to the authoring module when moving it into build/.
      builder.onLoad({filter:/\.mjs$/},a=>{
        const source=fs.readFileSync(a.path,'utf8');
        if(!source.includes('import.meta.url'))return;
        return {loader:'js',contents:source.replace(/new URL\((['"])([^'"]+)\1,\s*import\.meta\.url\)/g,(_,q,file)=>{
          const target=path.resolve(path.dirname(a.path),file);
          const relative=path.relative(at('build'),target).split(path.sep).join('/')+(file.endsWith('/')?'/':'');
          if(!fs.existsSync(target)||!target.startsWith(root))throw Error('Invalid local asset '+file);
          return 'new URL('+JSON.stringify(relative)+',import.meta.url)';
        })};
      });
    }}],
  });
  const files={},dir=at('build');
  fs.mkdirSync(dir,{recursive:true});
  for(const item of output.outputFiles){
    const name=path.basename(item.path);
    files[name]={bytes:item.contents.length,sha256:digest(item.contents)};
    fs.writeFileSync(item.path,item.contents);
  }
  for(const file of fs.readdirSync(dir))if(/^part-[\w-]+\.js$/.test(file)&&!files[file])fs.unlinkSync(at('build/'+file));
  const preload=new Set();
  function collect(name){
    if(preload.has(name))return;
    preload.add(name);
    for(const c of output.metafile.outputs[name].imports)if(!c.external&&c.kind==='import-statement')collect(c.path);
  }
  collect('build/main.js');
  // The module and its dependencies use the same URL for preload and import.
  const version=files['main.js'].sha256.slice(0,12);
  const urls=[...preload].map(n=>'./'+n+(n==='build/main.js'?'?v='+version:''));
  const html=from('index.html').replace(/<!-- build:start -->[\s\S]*?<!-- build:end -->/,'<!-- build:start -->\n  '+urls.map(url=>'<link rel="modulepreload" href="'+url+'">').join('\n  ')+'\n  <!-- build:end -->').replace(/\.\/build\/main\.js\?v=[a-f0-9]+/g,urls[0]);
  if(!html.includes('<!-- build:start -->')||!html.includes("import('"+urls[0]+"')"))throw Error('Missing game entry');
  fs.writeFileSync(at('index.html'),html);
  const record={version:esbuild.version,inputs:sourceHash(),initial:urls,files};
  fs.writeFileSync(at('build/wulin.json'),JSON.stringify(record,null,2)+'\n');
  console.log(Object.keys(files).length+' chunks, '+preload.size+' before play, '+[...preload].reduce((t,n)=>t+files[path.basename(n)].bytes,0)+' initial JS bytes');
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))await bundle();
