// Offline build: ESBUILD_MODULE points to a local esbuild installation.
// node tools/bundle.mjs --check checks the shipped files with Node alone.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {lstatSync,mkdirSync,readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {join,relative,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const version='0.28.2',entry='src/main.mjs',output='bundle/game.mjs',manifest='bundle/manifest.json';
const map='vendor/importmap.json',copy='vendor/egret-copy.json',inventory='engine-files.json';
const legal=['vendor/LICENSE','vendor/NOTICE','vendor/robust-predicates/LICENSE'];
const records=[map,copy,inventory,'vendor/SOURCE.md',...legal];
const rev=/\.\/bundle\/game\.mjs\?v=[\da-f]{16}(?![\da-f])/g;
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const url=hash=>'./'+output+'?v='+hash.slice(0,16);
const read=file=>readFileSync(join(root,file));

// An entry must keep the spelling and owner of the browser import, including
// on a case-insensitive checkout. No package search or URL resolution.
function moduleFile(file){
  assert.match(file,/^(src\/[\w/-]+\.mjs|vendor\/(engine|contracts|runtime|robust-predicates)\/[\w./-]+\.js)$/);
  const parts=file.split('/');
  let dir=root;
  for(const part of parts){
    assert.ok(readdirSync(dir).includes(part),'Unknown module '+file);
    dir=join(dir,part);
    assert.ok(!lstatSync(dir).isSymbolicLink(),'Unexpected link '+file);
  }
  return dir;
}

function metadata(load){
  const {revision,files}=JSON.parse(load(inventory));
  const owned=JSON.parse(load(copy));
  assert.match(revision,/^[0-9a-f]{40}$/);
  assert.equal(owned.source.commit,revision,'Engine copy revision');
  assert.ok(load('vendor/SOURCE.md').includes(revision),'Engine source revision');
  const {imports}=JSON.parse(load(map));
  const html=load('index.html').toString();
  assert.equal(html.match(rev)?.length,1,'Expected one bundle URL');
  assert.deepEqual(JSON.parse(/<script type="importmap">([\s\S]*?)<\/script>/.exec(html)[1]),{imports});
  return {revision,files:new Set(files),owned:owned.files,imports,html};
}

function engineInputs(external,meta){
  assert.ok(external.includes('@egret/engine')&&external.includes('@egret/engine/webgl2/world3d'));
  return external.map(name=>{
    assert.ok(name.startsWith('@egret/')&&Object.hasOwn(meta.imports,name),'Unmapped external '+name);
    return meta.imports[name].slice(2);
  });
}

function fingerprints(modules,meta,load){
  const inputs={};
  for(const file of [...modules,...records].sort()){
    if(!records.includes(file))moduleFile(file);
    const hash=digest(load(file));
    if(file.startsWith('vendor/')&&file!==copy){
      const key=file.slice(7);
      if(key.includes('/'))assert.ok(meta.files.has(key),'Unregistered engine input '+key);
      assert.equal(hash,meta.owned[key]?.sha256,'Engine fingerprint '+file);
    }
    inputs[file]=hash;
  }
  return inputs;
}

function banner(meta,inputs,load){
  const origin='Skybound Press | Egret '+meta.revision+' | esbuild '+version;
  const declarations=legal.map(file=>file+'\n'+load(file)).join('\n');
  return '/*!\n'+origin+'\nInputs SHA-256 '+digest(JSON.stringify(inputs))+'\n'+declarations+'*/\n';
}

export function check(load=read){
  const receipt=JSON.parse(load(manifest)),meta=metadata(load);
  assert.equal(receipt.engine,meta.revision,'Bundle engine revision');
  assert.equal(receipt.esbuild,version);
  const modules=Object.keys(receipt.inputs).filter(file=>!records.includes(file));
  assert.ok(modules.includes(entry));
  assert.deepEqual(modules.filter(name=>name.startsWith('vendor/')).sort(),engineInputs(receipt.external,meta).sort());
  for(const name of receipt.external)assert.ok(load(output).includes(JSON.stringify(name)),'Missing import '+name);
  const inputs=fingerprints(modules,meta,load);
  assert.deepEqual(receipt.inputs,inputs,'Stale bundle inputs');
  const bytes=load(output);
  assert.equal(receipt.bundle,digest(bytes),'Bundle fingerprint');
  assert.equal(receipt.bytes,bytes.length);
  assert.ok(bytes.toString().startsWith(banner(meta,inputs,load)),'Bundle provenance');
  assert.equal(meta.html.match(rev)[0],url(receipt.bundle),'Entry cache version');
  return receipt;
}

export async function build(write=(file,bytes)=>writeFileSync(join(root,file),bytes)){
  const esbuild=createRequire(import.meta.url)(process.env.ESBUILD_MODULE||'esbuild');
  assert.equal(esbuild.version,version);
  const meta=metadata(read);
  const result=await esbuild.build({
    absWorkingDir:root,entryPoints:[entry],outfile:output,
    format:'esm',platform:'browser',target:'es2022',charset:'utf8',
    minify:true,bundle:true,legalComments:'inline',metafile:true,write:false,
    plugins:[{
      name:'local-game',
      setup(builder){
        builder.onResolve({filter:/.*/},({path,kind,resolveDir})=>{
          let file;
          if(kind==='entry-point')file=entry;
          else if(path.startsWith('./')||path.startsWith('../')){
            file=relative(root,resolve(resolveDir,path)).split(sep).join('/');
          }else{
            assert.ok(path.startsWith('@egret/')&&Object.hasOwn(meta.imports,path),'Missing import map entry '+path);
            return {path,external:true};
          }
          return {path:moduleFile(file)};
        });
      },
    }],
  });
  assert.equal(result.outputFiles.length,1);
  assert.equal(result.outputFiles[0].path,join(root,output));
  const external=[...new Set(result.metafile.outputs[output].imports.map(item=>{
    assert.ok(item.external,'Unexpected split module '+item.path);
    return item.path;
  }))].sort();
  const modules=Object.keys(result.metafile.inputs);
  assert.ok(modules.every(name=>name.startsWith('src/')),'Unexpected bundled engine code');
  const inputs=fingerprints([...modules,...engineInputs(external,meta)],meta,read);
  const bytes=Buffer.concat([Buffer.from(banner(meta,inputs,read)),result.outputFiles[0].contents]);
  const bundle=digest(bytes);
  const receipt={engine:meta.revision,esbuild:version,bundle,bytes:bytes.length,external,inputs};
  mkdirSync(join(root,'bundle'),{recursive:true});
  write(output,bytes);
  write(manifest,JSON.stringify(receipt,null,2)+'\n');
  write('index.html',meta.html.replace(rev,url(bundle)));
  return check();
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  const report=process.argv.includes('--check')?check():await build();
  console.log('Skybound Press:',Object.keys(report.inputs).length,'inputs,',report.bytes,'bytes,',url(report.bundle));
}
