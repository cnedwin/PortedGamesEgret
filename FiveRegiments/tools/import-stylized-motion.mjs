// Offline asset preparation for independently authored, decorative KayKit clips.
// No simulation state, interaction geometry, reference trajectory, or root travel is used.
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

export const STYLIZED_CLIPS=Object.freeze([
  'Spellcast_Long','Spellcast_Raise','Spellcast_Shoot','Spellcasting',
  'Hit_A','Hit_B','Death_A','Death_B','Cheer'
]);
const SOURCE_SHA='cf898585da33fab50c724d31605fb931eb2912e6d2280092141e98ca81ad507d';
const LICENSE_SHA='ae322141814056dda0deea7540d74c41d87aee1da319977cd1bd84ee5a923629';
const SOURCE_COMMIT='672074b73ba276876a19e8816ecdc5241817ab47';
const SOURCE_ROOT='https://raw.githubusercontent.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0/'+SOURCE_COMMIT+'/';
const ROLES=['yulin','tiger','vanguard','plume','archer'];
const FPS=30;
const NAME_MAP=Object.freeze({
  pelvis:'hips',spine_01:'spine',spine_03:'chest',head:'head',
  upperarm_l:'upperarm.l',lowerarm_l:'lowerarm.l',hand_l:'hand.l',
  upperarm_r:'upperarm.r',lowerarm_r:'lowerarm.r',hand_r:'hand.r',
  thigh_l:'upperleg.l',calf_l:'lowerleg.l',foot_l:'foot.l',ball_l:'toes.l',
  thigh_r:'upperleg.r',calf_r:'lowerleg.r',foot_r:'foot.r',ball_r:'toes.r'
});
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
export const sourceBoneForTarget=name=>Object.hasOwn(NAME_MAP,name)?NAME_MAP[name]:null;

export function selectStylizedAnimations(animations){
  return STYLIZED_CLIPS.map(name=>{
    const matches=animations.filter(a=>a.name===name);
    assert(matches.length===1,(matches.length?'duplicate':'missing')+' approved clip: '+name);
    return matches[0];
  });
}
function chunksOf(bytes){
  const b=Buffer.from(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  assert(b.length>=20&&b.readUInt32LE(0)===0x46546c67&&b.readUInt32LE(4)===2&&b.readUInt32LE(8)===b.length,'expected GLB 2.0');
  const chunks=[];
  for(let offset=12;offset<b.length;){
    assert(offset+8<=b.length,'GLB chunk header');
    const size=b.readUInt32LE(offset),type=b.readUInt32LE(offset+4);
    assert(size%4===0&&offset+8+size<=b.length,'GLB chunk range');
    chunks.push({type,data:b.subarray(offset+8,offset+8+size)});
    offset+=8+size;
  }
  assert(chunks[0]?.type===0x4e4f534a,'GLB JSON first chunk');
  return chunks;
}
export function parseGlbJson(bytes){return JSON.parse(chunksOf(bytes)[0].data.toString('utf8'));}

// Remove the other animation descriptors before handing the temporary source
// to the official loader. The embedded bytes never enter the game output.
function approvedGlb(bytes){
  const chunks=chunksOf(bytes),json=JSON.parse(chunks[0].data.toString('utf8'));
  json.animations=selectStylizedAnimations(json.animations??[]);
  const encoded=Buffer.from(JSON.stringify(json)),padded=Buffer.alloc(Math.ceil(encoded.length/4)*4,0x20);
  encoded.copy(padded);
  const parts=[{type:0x4e4f534a,data:padded},...chunks.slice(1)];
  const length=12+parts.reduce((n,c)=>n+8+c.data.length,0),out=Buffer.alloc(length);
  out.writeUInt32LE(0x46546c67,0);out.writeUInt32LE(2,4);out.writeUInt32LE(length,8);
  let offset=12;
  for(const c of parts){
    out.writeUInt32LE(c.data.length,offset);out.writeUInt32LE(c.type,offset+4);
    c.data.copy(out,offset+8);offset+=8+c.data.length;
  }
  return out;
}

const ID=Object.freeze([0,0,0,1]);
function unit(q){
  assert(q.length===4&&q.every(Number.isFinite),'finite quaternion');
  const n=Math.hypot(...q);assert(n>1e-8,'nonzero quaternion');
  return Array.from(q,x=>x/n);
}
const inverse=q=>[-q[0],-q[1],-q[2],q[3]];
const multiply=(a,b)=>unit([
  a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],
  a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],
  a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],
  a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]
]);
const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0);

/** Generic glTF quaternion hierarchy. These exact authored inputs use TRS. */
function rotationGraph(model){
  const nodes=model.nodes,parent=new Array(nodes.length).fill(-1),byName=new Map();
  nodes.forEach((n,i)=>{
    assert(!n.matrix,'matrix nodes require an explicit supported rest decomposition');
    if(n.name){assert(!byName.has(n.name),'duplicate node name: '+n.name);byName.set(n.name,i);}
    for(const child of n.children??[]){
      assert(Number.isInteger(child)&&child>=0&&child<nodes.length&&parent[child]===-1,'invalid node hierarchy');
      parent[child]=i;
    }
  });
  const order=[],visited=new Set(),checking=new Set();
  function visit(i){
    if(visited.has(i))return;
    assert(!checking.has(i),'cyclic node hierarchy');checking.add(i);
    if(parent[i]>=0)visit(parent[i]);
    checking.delete(i);visited.add(i);order.push(i);
  }
  nodes.forEach((_,i)=>visit(i));
  const local=nodes.map(n=>unit(n.rotation??ID));
  function world(rotations){
    const out=new Array(nodes.length);
    for(const i of order)out[i]=parent[i]===-1?rotations[i]:multiply(out[parent[i]],rotations[i]);
    return out;
  }
  return {nodes,parent,byName,local,order,world,restWorld:world(local)};
}
function requireNamed(graph,name){
  assert(graph.byName.has(name),'required skeleton binding missing: '+name);
  return graph.byName.get(name);
}

function sourcePoses(graph,clips,sampleTrack){
  const bindings=new Map(Object.values(NAME_MAP).map(name=>[name,requireNamed(graph,name)]));
  const relevant=new Set();
  for(const index of bindings.values())for(let i=index;i>=0;i=graph.parent[i])relevant.add(i);
  const data=[];
  for(const clip of clips){
    assert(clip.duration>0&&clip.duration<=6,'invalid decorative clip duration');
    const frames=Math.round(clip.duration*FPS)+1;
    assert(Math.abs((frames-1)/FPS-clip.duration)<.0001,'clip is not on the expected 30 Hz source grid');
    const tracks=new Map();
    for(const track of clip.tracks){
      // The source's global root and every translation/scale channel are
      // deliberately discarded. No imported travel or global orientation.
      if(track.path!=='quaternion'||track.targetName==='root'||track.targetName==='Rig')continue;
      const index=graph.byName.get(track.targetName);
      if(index===undefined||!relevant.has(index))continue;
      assert(!tracks.has(index),'duplicate rotation track');
      tracks.set(index,{track,hint:{index:0}});
    }
    for(const index of bindings.values())assert(tracks.has(index),'mapped source rotation absent: '+graph.nodes[index].name);
    const poses=[],scratch=new Float32Array(4);
    for(let frame=0;frame<frames;frame++){
      const time=frame/(frames-1)*clip.duration,local=graph.local.slice();
      for(const [index,{track,hint}] of tracks){
        sampleTrack(track,time,scratch,hint);
        local[index]=unit(scratch);
      }
      const world=graph.world(local),offsets=new Map();
      for(const [name,index] of bindings)offsets.set(name,multiply(world[index],inverse(graph.restWorld[index])));
      poses.push(offsets);
    }
    data.push({name:clip.name,frames,poses});
  }
  return data;
}

function convertTarget(graph,base,source){
  const indices=base.bones.map(name=>requireNamed(graph,name)),mapped=new Map();
  for(const [i,name] of base.bones.entries()){
    const bone=indices[i],rest=unit(base.rest[name]);
    assert(Math.abs(dot(rest,graph.local[bone]))>.99999,'target rest differs from motion index: '+name);
    const binding=sourceBoneForTarget(name);
    if(binding)mapped.set(bone,binding);
  }
  assert(indices.length===22&&mapped.size===18,'expected 22 indexed bones and 18 exact bindings');
  const pelvis=graph.nodes[requireNamed(graph,'pelvis')].translation??[0,0,0];
  assert(pelvis.length===3&&pelvis.every(Number.isFinite),'target pelvis rest');
  const count=source.reduce((n,c)=>n+c.frames,0),quatBytes=count*indices.length*8,hipBytes=count*12;
  const bin=Buffer.alloc(quatBytes+hipBytes),clips=[];
  let start=0;
  for(const clip of source){
    clips.push({name:clip.name,start,frames:clip.frames,fps:FPS,loop:false});
    let previous=null;
    for(const offsets of clip.poses){
      const local=graph.local.slice(),world=new Array(graph.nodes.length);
      // Move only the source's rest-relative orientation across neutral glTF
      // world bases, then express it in the target parent's local basis.
      // Unmapped intermediate nodes retain exactly their authored rest pose.
      for(const i of graph.order){
        const parent=graph.parent[i]===-1?ID:world[graph.parent[i]],binding=mapped.get(i);
        if(binding){
          const desired=multiply(offsets.get(binding),graph.restWorld[i]);
          local[i]=multiply(inverse(parent),desired);
        }
        world[i]=multiply(parent,local[i]);
      }
      const row=indices.map((i,j)=>{
        const q=local[i];
        return previous&&dot(previous[j],q)<0?q.map(x=>-x):q;
      });
      row.forEach((q,b)=>q.forEach((v,k)=>bin.writeInt16LE(Math.max(-32767,Math.min(32767,Math.round(v*32767))),(start*indices.length*4+b*4+k)*2)));
      pelvis.forEach((v,k)=>bin.writeFloatLE(v,quatBytes+start*12+k*4));
      previous=row;start++;
    }
  }
  assert(start===count,'generated frame count');
  return {clips,bin,quatBytes,hipBytes,pelvis,mappedBones:mapped.size};
}

async function main(){
  const [sourceFile,licenseFile]=process.argv.slice(2);
  assert(sourceFile&&licenseFile&&process.argv.length===4,'usage: node tools/import-stylized-motion.mjs <approved Mage.glb> <original LICENSE.txt>');
  const root=resolve(fileURLToPath(new URL('..',import.meta.url))),out=join(root,'assets/motion/stylized');
  const sourceBytes=await readFile(resolve(sourceFile)),licenseBytes=await readFile(resolve(licenseFile));
  assert.equal(sha(sourceBytes),SOURCE_SHA,'source is not the reviewed Mage GLB');
  assert.equal(sha(licenseBytes),LICENSE_SHA,'original CC0 license bytes changed');
  const sourceModel=parseGlbJson(sourceBytes),sourceGraph=rotationGraph(sourceModel);
  await import(pathToFileURL(join(root,'vendor/node-register.mjs')).href);
  const {loadGltf3D,sampleAnimationTrack3D}=await import('@egret/engine/world3d');
  // Pixel decoding is irrelevant to this rotations-only offline conversion.
  const asset=await loadGltf3D(approvedGlb(sourceBytes),{decodeImage:async()=>({width:1,height:1,data:new Uint8Array(4)})});
  const produced=[];
  try{
    const source=sourcePoses(sourceGraph,selectStylizedAnimations(asset.animations),sampleAnimationTrack3D);
    for(const role of ROLES){
      const indexBytes=await readFile(join(root,'assets/motion',role+'.json')),base=JSON.parse(indexBytes);
      const targetBytes=await readFile(join(root,'assets/characters',role+'-low.glb'));
      const result=convertTarget(rotationGraph(parseGlbJson(targetBytes)),base,source);
      const index={bones:base.bones,clips:result.clips,quatBytes:result.quatBytes,hipBytes:result.hipBytes,rest:base.rest,
        source:{file:'Mage.glb',license:'CC0-1.0',sourceSha256:SOURCE_SHA,targetSha256:sha(targetBytes),
          baseIndexSha256:sha(Buffer.from(JSON.stringify(base))),binSha256:sha(result.bin),mappedBones:result.mappedBones,pelvisRest:result.pelvis,
          rootTranslation:'constant-target-rest'}};
      produced.push({role,index,bin:result.bin});
    }
  }finally{asset.dispose();}
  // All conversion and binding checks must succeed before any output is written.
  await mkdir(out,{recursive:true});
  for(const {role,index,bin} of produced){
    await writeFile(join(out,role+'.json'),JSON.stringify(index,null,2)+'\n');
    await writeFile(join(out,role+'.bin'),bin);
    console.log(role,index.clips.length,'clips',bin.length,'bytes,',index.source.mappedBones,'bindings');
  }
  await writeFile(join(out,'LICENSE.txt'),licenseBytes);
  const provenance={source:'KayKit: Adventurers Character Pack (1.0), Mage.glb',author:'Kay Lousberg',website:'https://www.kaylousberg.com/',
    license:'CC0-1.0',licenseUrl:'https://creativecommons.org/publicdomain/zero/1.0/',sourceSha256:SOURCE_SHA,licenseSha256:LICENSE_SHA,
    sourceCommit:SOURCE_COMMIT,sourceUrl:SOURCE_ROOT+'addons/kaykit_character_pack_adventures/Characters/gltf/Mage.glb',
    originalLicenseUrl:SOURCE_ROOT+'LICENSE.txt',
    clips:STYLIZED_CLIPS,fps:FPS,rootTranslation:'constant-target-rest',rootRotation:'not-imported',
    note:'Only reviewed authored stylized fantasy/display rotations were imported. Translation and scale tracks are omitted; unmatched target joints retain rest. Base index hashes use compact UTF-8 JSON, independent of checkout line endings. These assets are decorative, not a gameplay trajectory.',
    targets:produced.map(({role,index,bin})=>({role,sha256:index.source.targetSha256,indexSourceSha256:index.source.baseIndexSha256,outputSha256:sha(bin),bytes:bin.length}))};
  await writeFile(join(out,'SOURCE.json'),JSON.stringify(provenance,null,2)+'\n');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)await main();
