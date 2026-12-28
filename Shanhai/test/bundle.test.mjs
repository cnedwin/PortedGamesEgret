import {fileURLToPath} from 'node:url';
import {join,relative,sep} from 'node:path';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {HERO_FILES} from '../src/origins.mjs';
import {collectibleIds} from '../src/actors/collection.mjs';
import {species} from '../src/creature-library.mjs';
import {readFile,readdir} from 'node:fs/promises';
const file=name=>readFile(new URL('../'+name,import.meta.url));
test('the launch build matches the pinned engine and all source files',async()=>{
  const manifest=JSON.parse(await file('bundle/manifest.json'));
  const src=createHash('sha256');
  for(const input of manifest.inputs)src.update(input).update(await file(input));
  assert.equal(src.digest('hex'),manifest.sources,'Rebuild with node tools/bundle.mjs');
  assert.match(String(await file('vendor/SOURCE.md')),new RegExp(manifest.engine));
  const data=await file('bundle/chapter.mjs');
  const packed=await file('bundle/chapter.gz');
  assert.equal(packed.byteLength,manifest.packedBytes);
  assert.deepEqual(gunzipSync(packed),data);
  assert.equal(data.byteLength,manifest.bytes);
  assert.match(data.toString(), /from\s*['"]@egret\/engine/);
  assert.equal(manifest.inputs.some(name=>name.startsWith('vendor/engine/')),false);
  assert.equal(createHash('sha256').update(data).digest('hex'),manifest.sha256);
  const page=String(await file('index.html'));
  for(const ext of ['gz','mjs'])assert.ok(page.includes("'./bundle/chapter."+ext+"?v="+manifest.sha256.slice(0,12)+"'"),'Stale '+ext+' cache key');
});
test('the mobile GLB contains a full skinned hero and embedded PBR maps',async()=>{
 const bytes=await file('assets/wuzu.glb');
 assert.equal(bytes.toString('ascii',0,4),'glTF');
 assert.equal(bytes.readUInt32LE(8),bytes.length);
 const content=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));
 assert.equal(content.meshes.length,1);
 const parts=content.meshes[0].primitives;
 assert.deepEqual(parts.map(p=>content.accessors[p.indices].count/3),[16596,12704]);
 assert.equal(content.skins.length,1);
 assert.equal(content.skins[0].joints.length,65);
 const images=new Set();
 for(const prim of parts){
   for(const name of ['POSITION','NORMAL','JOINTS_0','WEIGHTS_0','TEXCOORD_0'])
     assert.ok(Number.isInteger(prim.attributes[name]),name);
   const mat=content.materials[prim.material],pbr=mat.pbrMetallicRoughness;
   for(const t of [mat.normalTexture,pbr.baseColorTexture,pbr.metallicRoughnessTexture]){
     const index=content.textures[t.index].source;
     assert.ok(Number.isInteger(content.images[index].bufferView));
     images.add(index);
   }
 }
 assert.equal(images.size,6);
 assert.equal(images.size,content.images.length);
 assert.ok(bytes.length<3*1024*1024,'mobile hero size');
});
test('the gallery ships only live models, without prototypes or backup meshes',async()=>{
 const root=new URL('../assets/',import.meta.url);
 const models=[...HERO_FILES,...[...species,...collectibleIds].map(k=>'assets/creatures/'+k+'.glb')].sort();
 const files=(await readdir(root,{recursive:true,withFileTypes:true}))
   .filter(e=>e.isFile()).map(e=>'assets/'+relative(fileURLToPath(root),join(e.parentPath,e.name)).split(sep).join('/'));
 assert.deepEqual(files.sort(),[...models,'assets/title.ttf','assets/OFL.txt','assets/realms.webp'].sort());
 const manifest=JSON.parse(await file('bundle/manifest.json'));
 assert.deepEqual(manifest.inputs.filter(f=>f.endsWith('.glb')).sort(),models);
 const sky=await file('assets/realms.webp');
 assert.equal(sky.toString('ascii',8,12),'WEBP');
 assert.ok(sky.length<320*1024&&manifest.inputs.includes('assets/realms.webp'));
 assert.equal(HERO_FILES.length,4);
 assert.equal(models.length,47);
 assert.equal(models.length,new Set(models).size);
 const unique=new Set();
 for(const path of models){
   const hash=createHash('sha256').update(await file(path)).digest('hex');
   assert.ok(!unique.has(hash),'duplicate GLB at '+path);
   unique.add(hash);
 }
 for(const fileName of HERO_FILES){
   const data=await file(fileName);
   const model=JSON.parse(data.toString('utf8',20,20+data.readUInt32LE(12)));
   assert.equal(model.meshes.length,1);
   assert.equal(model.skins.length,1);
   assert.equal(model.skins[0].joints.length,65);
   if(fileName!==HERO_FILES[0]){
     assert.equal(model.meshes[0].primitives.length,1);
     assert.equal(model.materials.length,1);
     assert.equal(model.images.length,3);
   }
   assert.ok(data.length<3*1024*1024);
 }
});
