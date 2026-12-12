// Fit the jade-crowned portrait to the warrior's existing bind pose.
// Inputs: original Mixamo rig and one unskinned portrait, each with an
// embedded colour, normal and ORM atlas. Output: a standalone skinned GLB.
// node tools/fit-hero-head.mjs original.glb portrait.glb fitted.glb
import {readFileSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';

const [bodyPath,headPath,outPath]=process.argv.slice(2);
if(!outPath||[bodyPath,headPath].some(p=>resolve(p)===resolve(outPath)))
  throw new Error('Supply the original body, the new portrait and a separate output path');
const width={VEC2:2,VEC3:3,VEC4:4,SCALAR:1,MAT4:16};
const arrays={5126:Float32Array,5125:Uint32Array,5123:Uint16Array,5121:Uint8Array};

function readModel(path){
  const bytes=readFileSync(path), size=bytes.readUInt32LE(12);
  const gltf=JSON.parse(bytes.toString('utf8',20,20+size)), bin=bytes.subarray(size+28);
  if(gltf.buffers.length!==1||gltf.meshes.length!==1||gltf.meshes[0].primitives.length!==1)
    throw new Error('Expected one embedded triangle mesh in '+path);
  const primitive=gltf.meshes[0].primitives[0];
  function view(id){
    const v=gltf.bufferViews[id],offset=v.byteOffset||0;
    if(v.byteStride)throw new Error('Expected packed geometry');
    return bin.subarray(offset,offset+v.byteLength);
  }
  function array(id){
    const a=gltf.accessors[id],data=view(a.bufferView);
    return new arrays[a.componentType](data.buffer,data.byteOffset+(a.byteOffset||0),a.count*width[a.type]);
  }
  const attr=name=>array(primitive.attributes[name]);
  return {gltf,primitive,view,array,attr};
}
const body=readModel(bodyPath), head=readModel(headPath);
const {nodes,scenes,scene,skins}=body.gltf;
const skin=skins[0];
function joint(name){
  const id=skin.joints.findIndex(n=>nodes[n].name==='mixamorig:'+name);
  if(id<0||id>255)throw new Error('Missing joint '+name);
  return id;
}
const skull=joint('Head'),neck=joint('Neck'),spine=joint('Spine2');
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};

// Rebuild all buffer views. Never leave unused vertices or old index data
// in the output, even when an atlas is shared across the original garment.
const output={asset:{version:'2.0',generator:'Shanhai portrait fitting'},scene,scenes,nodes,skins,
  meshes:[{name:'Wu Zu',primitives:[]}],materials:[],textures:[],images:[],samplers:[],
  accessors:[],bufferViews:[],buffers:[]};
const chunks=[];
let bytes=0;
function append(data,target){
  const raw=Buffer.from(data.buffer,data.byteOffset,data.byteLength);
  const chunk=Buffer.alloc((raw.length+3)&~3);
  raw.copy(chunk);
  const index=output.bufferViews.push({buffer:0,byteOffset:bytes,byteLength:raw.length,...(target?{target}:{})});
  bytes+=chunk.length;
  chunks.push(chunk);
  return index-1;
}
function accessor(data,type,target,extra={}){
  const componentType=Number(Object.keys(arrays).find(code=>data instanceof arrays[code]));
  if(!componentType)throw new Error('Unexpected component type');
  return output.accessors.push({bufferView:append(data,target),componentType,
    count:data.length/width[type],type,...extra})-1;
}
function material(src,name){
  const doc=src.gltf;
  const m=structuredClone(doc.materials[src.primitive.material]);
  m.name=name;
  const p=m.pbrMetallicRoughness;
  const linked=new Map();
  for(const slot of [p.baseColorTexture,p.metallicRoughnessTexture,m.normalTexture,m.occlusionTexture,m.emissiveTexture]){
    if(!slot)continue;
    const id=slot.index;
    if(!linked.has(id)){
      const texture=doc.textures[id],image=doc.images[texture.source];
      const source=output.images.push({mimeType:image.mimeType,bufferView:append(src.view(image.bufferView))})-1;
      const item={source};
      if(texture.sampler!=null)item.sampler=output.samplers.push(doc.samplers[texture.sampler])-1;
      linked.set(id,output.textures.push(item)-1);
    }
    slot.index=linked.get(id);
  }
  return output.materials.push(m)-1;
}

function garment(){
  const p=body.attr('POSITION');
  const ids=body.array(body.primitive.indices),kept=[],remap=new Map();
  function limit(i){
    // The collar is higher at the nape and flares at the shoulders.
    const x=p[i*3], z=Math.abs(p[i*3+2]);
    return .814+.014*smooth(.034,.061,z)+.013*smooth(.021,-.033,x);
  }
  for(let i=0;i<ids.length;i+=3){
    const tri=ids.subarray(i,i+3);
    if(tri.every(v=>p[3*v+1]>limit(v)))continue;
    for(const v of tri){
      if(!remap.has(v))remap.set(v,remap.size);
      kept.push(remap.get(v));
    }
  }
  const data={};
  for(const [key,id] of Object.entries(body.primitive.attributes)){
    const original=body.array(id),n=width[body.gltf.accessors[id].type];
    const packed=new original.constructor(remap.size*n);
    for(const [v,k] of remap)packed.set(original.subarray(v*n,v*n+n),k*n);
    data[key]=packed;
  }
  for(const [v,k] of remap){
    const i=k*3,y=p[3*v+1],top=limit(v);
    const collar=smooth(.787,top,y)*(1-smooth(.048,.072,Math.abs(p[3*v+2])));
    data.POSITION[i]+=(.018-p[3*v])*.74*collar;
    data.POSITION[i+1]=Math.min(y,top);
    data.POSITION[i+2]*=1-.59*collar;
  }
  lining(data,kept);
  return {data,indices:new Uint16Array(kept)};
}

// Fold a narrow silk lining over the old neckline. It has a rolled rim
// and a V at the throat; its texels come from the original red lapel.
function lining(data,indices){
  const count=64, first=data.POSITION.length/3;
  const rows=[
    [.31,-.004,-.98,.19],[.79,.0006,-.56,.83],
    [.89,.0013,.12,.99],[.973,.0002,.72,.69],
    [1,-.002,.93,.36],[1.015,-.012,.96,.28],[.97,-.027,1,-.12]
  ];
  const extra={POSITION:[],NORMAL:[],TEXCOORD_0:[],WEIGHTS_0:[],JOINTS_0:[]};
  for(const [r,[radius,drop,out,up]] of rows.entries())for(let i=0;i<count;i++){
    const angle=i*2*Math.PI/count,c=Math.cos(angle),s=Math.sin(angle);
    const y=.819+.015*Math.max(-c,0)-.018*Math.max(c,0)+.009*Math.abs(s)+drop;
    const width=c>0?.048:.046;
    extra.POSITION.push(.019+radius*width*c,y,-.001+radius*.047*s);
    const len=Math.hypot(out,up);
    extra.NORMAL.push(c*out/len,up/len,s*out/len);
    extra.TEXCOORD_0.push(.142+.0017*Math.cos(6*angle),.333+.011*r/(rows.length-1));
    const bend=.58*smooth(.775,.818,y);
    extra.JOINTS_0.push(neck,spine,0,0);
    extra.WEIGHTS_0.push(bend,1-bend,0,0);
    if(r>0){
      const a=first+(r-1)*count+i,b=first+(r-1)*count+(i+1)%count;
      indices.push(a,b,b+count,a,b+count,a+count);
    }
  }
  for(const [key,values] of Object.entries(extra)){
    const attr=data[key],joined=new attr.constructor(attr.length+values.length);
    joined.set(attr);joined.set(values,attr.length);
    data[key]=joined;
  }
}

function portrait(){
  const p=head.attr('POSITION'), n=head.attr('NORMAL');
  const count=p.length/3;
  const {min,max}=head.gltf.accessors[head.primitive.attributes.POSITION];
  const size=.213/(max[1]-min[1]);
  const joints=new Uint8Array(4*count), weights=new Uint8Array(4*count);
  for(let k=0;k<count;k++){
    const i=k*3;
    // Narrow the portrait's flared display base inside the crossed collar.
    // Stretch only the neck below the chin; retain the sculpted jaw.
    const height=(p[i+1]-min[1])*size;
    const x=(p[i]-(min[0]+max[0])*.5)*size;
    const z=(p[i+2]-(min[2]+max[2])*.5)*size;
    const base=1-smooth(.002,.034,height);
    const low=1-smooth(.003,.026,height);
    const y=.791+height-.037*low;
    p[i]=.023+x*(1-.44*base)+.021*base;
    p[i+1]=y;
    p[i+2]=(-.002+z)*(1-.72*base);
    const h=Math.round(255*smooth(.799,.831,y));
    const s=Math.round((255-h)*(1-smooth(.779,.81,y)));
    joints.set([skull,neck,spine],k*4);
    weights.set([h,255-h-s,s],k*4);
  }
  const ids=head.array(head.primitive.indices);
  const indices=count<=65535?new Uint16Array(ids):new Uint32Array(ids);
  return {data:{POSITION:p,NORMAL:n,TEXCOORD_0:head.attr('TEXCOORD_0'),JOINTS_0:joints,WEIGHTS_0:weights},indices};
}

function primitive(src,name,{data,indices}){
  const min=[Infinity,Infinity,Infinity],max=min.map(x=>-x);
  data.POSITION.forEach((v,i)=>{min[i%3]=Math.min(min[i%3],v);max[i%3]=Math.max(max[i%3],v)});
  const attributes={};
  for(const [key,a] of Object.entries(data)){
    const type=key==='TEXCOORD_0'?'VEC2':key==='JOINTS_0'||key==='WEIGHTS_0'?'VEC4':'VEC3';
    const extra=key==='POSITION'?{min,max}:key==='WEIGHTS_0'&&a instanceof Uint8Array?{normalized:true}:{};
    attributes[key]=accessor(a,type,34962,extra);
  }
  output.meshes[0].primitives.push({attributes,indices:accessor(indices,'SCALAR',34963),material:material(src,name)});
  console.log(name,indices.length/3,'triangles',data.POSITION.length/3,'vertices',min,max);
}
primitive(body,'Armour',garment());
primitive(head,'Jade Crown',portrait());
skin.inverseBindMatrices=accessor(body.array(skin.inverseBindMatrices),'MAT4');
output.buffers.push({byteLength:bytes});
const json=Buffer.from(JSON.stringify(output)), padded=Buffer.alloc((json.length+3)&~3,32);
json.copy(padded);
const header=Buffer.alloc(20),binary=Buffer.alloc(8);
header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(bytes+padded.length+28,8);
header.writeUInt32LE(padded.length,12);header.write('JSON',16);
binary.writeUInt32LE(bytes);binary.write('BIN\0',4);
const result=Buffer.concat([header,padded,binary,...chunks]);
writeFileSync(outPath,result);
console.log('Total',result.length,'bytes');
