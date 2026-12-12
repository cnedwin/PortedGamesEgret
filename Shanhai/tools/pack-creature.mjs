// Prepare the original Tripo binary without changing its surface topology.
// node tools/pack-creature.mjs kui input.glb assets/creatures/kui.glb
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
import {skin} from './myth-rig.mjs';

const [, ,kind,input,output]=process.argv;
const bytes=readFileSync(input);
const jsonSize=bytes.readUInt32LE(12);
const gltf=JSON.parse(bytes.toString('utf8',20,jsonSize+20));
const bin=bytes.subarray(jsonSize+28);
if(gltf.buffers.length!==1||gltf.meshes.length!==1||gltf.meshes[0].primitives.length!==1)
  throw Error('Expected a single indexed Tripo primitive');
const primitive=gltf.meshes[0].primitives[0];
const mat=gltf.materials[primitive.material];
const views=gltf.bufferViews.map(v=>{
  const offset=v.byteOffset||0;
  return Buffer.from(bin.subarray(offset,offset+v.byteLength));
});
function array(id){
  const a=gltf.accessors[id],v=views[a.bufferView];
  if(a.componentType!==5126||gltf.bufferViews[a.bufferView].byteStride)throw Error('Expected contiguous float32');
  return new Float32Array(v.buffer,v.byteOffset+(a.byteOffset||0),a.count*3);
}
function append(data,type,componentType,normalized=false){
  const bufferView=views.length;
  views.push(Buffer.from(data.buffer,data.byteOffset,data.byteLength));
  gltf.bufferViews.push({buffer:0,byteLength:data.byteLength});
  const count=data.length/(type==='MAT4'?16:4);
  return gltf.accessors.push({bufferView,componentType,type,count,...(normalized?{normalized}:{})})-1;
}
const hero=['kui','wing','fish','turtle'].includes(kind);
if(hero){
  const attr=primitive.attributes;
  const position=array(attr.POSITION),normal=array(attr.NORMAL);
  const {bones,ids,weights,bounds}=skin(kind,position,normal);
  Object.assign(gltf.accessors[attr.POSITION],bounds);
  const ibm=new Float32Array(bones.length*16);
  const joints=bones.map((bone,i)=>{
    const {name,point:[x,y,z],parent}=bone;
    ibm.set([1,0,0,0,0,1,0,0,0,0,1,0,-x,-y,-z,1],i*16);
    const translation=bone.point.map((v,k)=>v-(bones[parent]?.point[k]??0));
    const children=bones.flatMap((b,j)=>b.parent===i?[j+1]:[]);
    gltf.nodes[i+1]={name,translation,...(children.length?{children}:{})};
    return i+1;
  });
  gltf.nodes[0]={name:kind,mesh:0,skin:0};
  gltf.scenes=[{nodes:[0,1]}];gltf.scene=0;
  gltf.skins=[{joints,skeleton:1,inverseBindMatrices:append(ibm,'MAT4',5126)}];
  attr.JOINTS_0=append(ids,'VEC4',5121);
  attr.WEIGHTS_0=append(weights,'VEC4',5121,true);
}
if(!gltf.skins?.[0]?.joints.length)throw Error('Missing skeleton');
const color=gltf.textures[mat.pbrMetallicRoughness.baseColorTexture.index].source;
const tmp=mkdtempSync(join(tmpdir(),'liubo-'));
try{
  for(const [i,image] of gltf.images.entries()){
    const side=(kind==='kui'?[1536,1024]:hero?[1024,768]:[768,512])[i===color?0:1];
    const from=join(tmp,'in.'+(image.mimeType==='image/png'?'png':'jpg')),to=join(tmp,'out.jpg');
    writeFileSync(from,views[image.bufferView]);
    execFileSync('sips',['-Z',String(side),'-s','format','jpeg','-s','formatOptions',i===color?'90':'85',from,'--out',to]);
    views[image.bufferView]=readFileSync(to);
    image.mimeType='image/jpeg';
  }
}finally{rmSync(tmp,{recursive:true,force:true})}
function align(b,padding=0){return Buffer.concat([b,Buffer.alloc((4-b.length%4)%4,padding)])}
let size=0;
const chunks=views.map((v,i)=>{
  const data=align(v);
  Object.assign(gltf.bufferViews[i],{byteOffset:size,byteLength:v.length});
  size+=data.byteLength;
  return data;
});
gltf.buffers[0].byteLength=size;
const json=align(Buffer.from(JSON.stringify(gltf)),32);
const head=Buffer.from(bytes.subarray(0,20)),bh=Buffer.alloc(8);
head.writeUInt32LE(json.length+size+28,8);
head.writeUInt32LE(json.length,12);
bh.writeUInt32LE(size);bh.write('BIN\0',4);
writeFileSync(output,Buffer.concat([head,json,bh,...chunks]));
console.log(kind,head.readUInt32LE(8),'bytes',gltf.accessors[primitive.indices].count/3,'triangles',gltf.skins[0].joints.length,'joints');
