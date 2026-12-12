// Reversible transport for the fitted Wu Zu GLB. Encoding alone needs
// meshoptimizer@0.24.0 (or set MESHOPT_MODULE to its absolute directory).
// node tools/compact-hero.mjs fitted.glb compact.glb
// node tools/compact-hero.mjs --restore compact.glb fitted.glb
// node tools/compact-hero.mjs --verify compact.glb [expected-original.glb]
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';
const {decodeMeshopt3D}=await import('@egret/engine/world3d');

const ext='EXT_meshopt_compression';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
function read(bytes){
  assert.equal(bytes.toString('ascii',0,4),'glTF');
  assert.equal(bytes.readUInt32LE(4),2);
  assert.equal(bytes.readUInt32LE(8),bytes.length);
  const size=bytes.readUInt32LE(12);
  const doc=JSON.parse(bytes.toString('utf8',20,20+size));
  const bin=bytes.subarray(size+28);
  assert.equal(doc.buffers[0].byteLength,bin.length);
  return {doc,bin};
}
function aligned(bytes,pad=0){
  return Buffer.concat([bytes,Buffer.alloc((-bytes.length)&3,pad)]);
}
function glb(doc,bin){
  const json=aligned(Buffer.from(JSON.stringify(doc)),32);
  const words=(...values)=>{
    const b=Buffer.alloc(values.length*4);
    values.forEach((n,i)=>b.writeUInt32LE(n,i*4));
    return b;
  };
  return Buffer.concat([words(0x46546c67,2,28+json.length+bin.length,json.length,0x4e4f534a),
    json,words(bin.length,0x004e4942),bin]);
}
function repack(bytes,encoder){
  const {doc,bin}=read(bytes);
  const packed=doc.extensionsRequired?.includes(ext);
  assert.ok(encoder?!packed:packed,encoder?'Already packed':'Not a packed hero');
  assert.equal(doc.buffers.length,encoder?1:2);
  const chunks=[];
  let size=0,virtualSize=0;
  for(const [i,view] of doc.bufferViews.entries()){
    const spec=view.extensions?.[ext];
    const source=spec||view;
    assert.equal(source.buffer,0);
    const offset=source.byteOffset??0;
    let chunk=bin.subarray(offset,offset+source.byteLength);
    assert.equal(chunk.length,source.byteLength);
    if(spec){
      // Node Buffer.slice aliases its source. Use Uint8Array semantics so
      // the decoder's working tail cannot modify the compressed file.
      const stream=new Uint8Array(chunk.buffer,chunk.byteOffset,chunk.length);
      chunk=decodeMeshopt3D(stream,spec.count,spec.byteStride,spec.mode,spec.filter);
      assert.equal(chunk.length,view.byteLength);
      delete view.extensions;
    }
    view.buffer=0;
    view.byteOffset=size;
    if(encoder&&view.target){
      const entries=doc.accessors.filter(a=>a.bufferView===i);
      assert.equal(entries.length,1);
      const {count}=entries[0],byteStride=chunk.length/count;
      // The triangle codec is allowed to rotate corners. Sequence coding
      // keeps every index, including the first vertex of each face, intact.
      const mode=view.target===34963?'INDICES':'ATTRIBUTES';
      const compressed=encoder.encodeGltfBuffer(chunk,count,byteStride,mode);
      if(compressed.length+192<chunk.length){
        view.buffer=1;
        view.byteOffset=virtualSize;
        virtualSize+=(chunk.length+3)&~3;
        view.extensions={[ext]:{buffer:0,byteOffset:size,byteLength:compressed.length,byteStride,count,mode}};
        chunk=compressed;
      }
    }
    const next=aligned(chunk);
    size+=next.length;
    chunks.push(next);
  }
  doc.buffers=[{byteLength:size}];
  if(encoder){
    // The second buffer only describes unpacked offsets. It has no URI,
    // backing bytes or fallback copy in the published file.
    doc.buffers.push({byteLength:virtualSize,extensions:{[ext]:{fallback:true}}});
    doc.extensionsUsed=[ext];
    doc.extensionsRequired=[ext];
  }else{
    delete doc.extensionsRequired;
    delete doc.extensionsUsed;
  }
  return glb(doc,Buffer.concat(chunks));
}
const args=process.argv.slice(2);
const mode=args[0]?.startsWith('--')?args.shift():'pack';
const [from,to]=args;
if(!['pack','--restore','--verify'].includes(mode)||!from||(!to&&mode!=='--verify'))
  throw Error('Expected [--restore | --verify] input.glb output.glb');
const data=readFileSync(from);
let original=data,compact=data;
if(mode==='pack'){
  const {MeshoptEncoder}=createRequire(import.meta.url)(process.env.MESHOPT_MODULE||'meshoptimizer');
  await MeshoptEncoder.ready;
  compact=repack(original,MeshoptEncoder);
  assert.ok(compact.length<original.length);
}
const restored=repack(compact);
if(mode==='--verify'&&to)original=readFileSync(to);
if(mode==='pack'||(mode==='--verify'&&to))
  assert.ok(restored.equals(original),'The Egret decoder must reproduce the entire original GLB byte-for-byte');
if(mode!=='--verify')writeFileSync(to,mode==='pack'?compact:restored,{flag:'wx'});
console.log(JSON.stringify({compact:compact.length,original:restored.length,saved:restored.length-compact.length,
  encodedSha256:hash(compact),restoredSha256:hash(restored)},null,2));
