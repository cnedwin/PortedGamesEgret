// Offline preparation of approved, independently authored decorative fantasy display clips.
// No simulation state, root travel, contact geometry, or unapproved archive data is imported.
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {inflateRawSync} from 'node:zlib';
import {join,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {parseGlbJson} from './import-stylized-motion.mjs';

export const INDEPENDENT_CLIPS=Object.freeze([
  'absorb_energy','activate_rune_stomp','cast_area_explosion','cast_dark_summon','cast_fireball','cast_heal_self',
  'cast_ice_spike','cast_levitate_rising','cast_lightning_bolt','cast_shield_barrier','cast_teleport_vanish','cast_wind_blast',
  'float_idle','glide_forward','power_charge_buildup','raise_dead_gesture','ritual_dance_summon','time_stop_pose',
  'mount_horse_get_on','mount_horse_get_off','mount_horse_idle'
]);
const ARCHIVE_SHA='425a7955d90b555c5c9bd2313720396fcc2687af3312172f5c97246b3508f98d';
const ROLES=['yulin','tiger','vanguard','plume','archer'];
const FRAME_COUNT=45;
const ID=Object.freeze([0,0,0,1]);
const NAME_MAP=Object.freeze({
  pelvis:'Hips',spine_01:'Spine1',spine_03:'Spine2',spine_05:'Chest',neck_01:'Neck1',head:'Head',
  clavicle_l:'LeftShoulder',upperarm_l:'LeftArm',lowerarm_l:'LeftForeArm',hand_l:'LeftHand',
  clavicle_r:'RightShoulder',upperarm_r:'RightArm',lowerarm_r:'RightForeArm',hand_r:'RightHand',
  thigh_l:'LeftLeg',calf_l:'LeftShin',foot_l:'LeftFoot',ball_l:'LeftToeBase',
  thigh_r:'RightLeg',calf_r:'RightShin',foot_r:'RightFoot',ball_r:'RightToeBase'
});
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
export const sourceBoneForTarget=name=>Object.hasOwn(NAME_MAP,name)?NAME_MAP[name]:null;

export function selectArchiveEntries(names){
  return ['README.txt',...INDEPENDENT_CLIPS.map(name=>'BVH/'+name+'.bvh')].map(path=>{
    const found=names.filter(name=>name===path).length;
    assert(found===1,(found?'duplicate':'missing')+' approved archive entry: '+path);
    return path;
  });
}

// Only inspect ZIP directory metadata; decompress strictly selected entries in memory,
// never extract the archive, including its other formats/animations, to the project.
function readApprovedArchive(bytes){
  assert.equal(sha(bytes),ARCHIVE_SHA,'source archive is not the reviewed Motifect pack');
  const end=bytes.lastIndexOf(Buffer.from([0x50,0x4b,0x05,0x06]));
  assert(end>=0&&end+22<=bytes.length,'ZIP end directory');
  assert(bytes.readUInt16LE(end+4)===0&&bytes.readUInt16LE(end+6)===0,'single-disk ZIP required');
  const count=bytes.readUInt16LE(end+10),directorySize=bytes.readUInt32LE(end+12),directoryOffset=bytes.readUInt32LE(end+16);
  assert(count>0&&count<200&&directoryOffset+directorySize===end&&end+22+bytes.readUInt16LE(end+20)===bytes.length,'ZIP directory range');
  const entries=[];
  for(let i=0,offset=directoryOffset;i<count;i++){
    assert(offset+46<=end&&bytes.readUInt32LE(offset)===0x02014b50,'ZIP directory entry');
    const nameBytes=bytes.readUInt16LE(offset+28),extraBytes=bytes.readUInt16LE(offset+30),comments=bytes.readUInt16LE(offset+32);
    const next=offset+46+nameBytes+extraBytes+comments;
    assert(next<=end,'ZIP entry range');
    entries.push({name:bytes.toString('utf8',offset+46,offset+46+nameBytes),
      flags:bytes.readUInt16LE(offset+8),method:bytes.readUInt16LE(offset+10),compressed:bytes.readUInt32LE(offset+20),
      size:bytes.readUInt32LE(offset+24),offset:bytes.readUInt32LE(offset+42)});
    offset=next;
    if(i===count-1)assert(offset===end,'ZIP directory size');
  }
  const selected=selectArchiveEntries(entries.map(e=>e.name)),out=new Map();
  for(const name of selected){
    const e=entries.find(x=>x.name===name),o=e.offset;
    assert((e.flags&1)===0&&(e.method===0||e.method===8)&&e.size>0&&e.size<=2_000_000,'approved ZIP entry format');
    assert(o+30<=directoryOffset&&bytes.readUInt32LE(o)===0x04034b50,'ZIP local entry');
    const nameSize=bytes.readUInt16LE(o+26),extra=bytes.readUInt16LE(o+28),start=o+30+nameSize+extra;
    assert(start+e.compressed<=directoryOffset&&bytes.toString('utf8',o+30,o+30+nameSize)===name,'ZIP approved entry path/range');
    assert.equal(bytes.readUInt16LE(o+8),e.method);
    const compressed=bytes.subarray(start,start+e.compressed);
    const content=e.method===0?Buffer.from(compressed):inflateRawSync(compressed,{maxOutputLength:e.size});
    assert.equal(content.length,e.size,'ZIP entry length');
    out.set(name,content);
  }
  return out;
}

function unit(q){
  assert(q.length===4&&q.every(Number.isFinite),'finite quaternion');
  const n=Math.hypot(...q);assert(n>1e-8,'nonzero quaternion');
  return Array.from(q,x=>x/n);
}
const dot=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0);
const inverse=q=>[-q[0],-q[1],-q[2],q[3]];
function multiply(a,b){
  return unit([
    a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],
    a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],
    a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],
    a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]
  ]);
}
function slerp(a,b,t){
  if(t<=0)return a;if(t>=1)return b;
  let d=dot(a,b);
  if(d<0){b=b.map(x=>-x);d=-d;}
  if(d>.9995)return unit(a.map((x,i)=>x+(b[i]-x)*t));
  const angle=Math.acos(Math.max(-1,Math.min(1,d))),s=Math.sin(angle);
  return unit(a.map((x,i)=>(x*Math.sin((1-t)*angle)+b[i]*Math.sin(t*angle))/s));
}
function axisQuaternion(axis,degrees){
  const h=degrees*Math.PI/360,s=Math.sin(h),c=Math.cos(h);
  return [axis==='X'?s:0,axis==='Y'?s:0,axis==='Z'?s:0,c];
}

/**
 * BVH hierarchy has zero local rest rotations. Read rotations in the declared
 * Euler channel order; positions/offsets are validated but never carried into
 * target motion. A fractional source frame is sampled by quaternion slerp.
 */
export function parseApprovedBvh(name,bytes){
  assert(INDEPENDENT_CLIPS.includes(name),'only approved display clip may be parsed');
  const value=Buffer.from(bytes).toString('utf8').replace(/^\uFEFF/,'');
  const motionBoundary=/^MOTION\s*$/m.exec(value);
  assert(motionBoundary,'BVH MOTION header');
  const tokens=value.slice(0,motionBoundary.index).match(/[^\s{}]+|[{}]/g)??[];
  let ptr=0,channelCount=0;const joints=[],byName=new Map();
  const take=()=>{assert(ptr<tokens.length,'truncated BVH hierarchy');return tokens[ptr++];};
  const expect=x=>assert.equal(take(),x,'BVH hierarchy token');
  function numbers(n){for(let k=0;k<n;k++)assert(Number.isFinite(Number(take())),'finite BVH offset');}
  function joint(parent,kind){
    expect(kind);const jointName=take();
    assert(!byName.has(jointName)&&joints.length<256,'unique bounded BVH hierarchy');
    const i=joints.length;byName.set(jointName,i);
    const j={name:jointName,parent,rotations:[]};joints.push(j);
    expect('{');expect('OFFSET');numbers(3);expect('CHANNELS');
    const n=Number(take());assert(n===3||n===6,'expected BVH three or six channels');
    const channels=[];
    for(let c=0;c<n;c++){
      const ch=take();assert(/^[XYZ](rotation|position)$/.test(ch),'declared BVH channel');
      channels.push(ch);
      if(ch.endsWith('rotation'))j.rotations.push({axis:ch[0],index:channelCount});
      channelCount++;
    }
    assert(new Set(channels).size===n&&j.rotations.length===3,'unique three Euler rotations per joint');
    while(tokens[ptr]!=='}'){
      if(tokens[ptr]==='JOINT')joint(i,'JOINT');
      else if(tokens[ptr]==='End'){expect('End');expect('Site');expect('{');expect('OFFSET');numbers(3);expect('}');}
      else throw Error('unsupported BVH joint child: '+tokens[ptr]);
    }
    expect('}');
  }
  expect('HIERARCHY');joint(-1,'ROOT');assert.equal(ptr,tokens.length,'trailing hierarchy tokens');
  const motion=value.slice(motionBoundary.index+motionBoundary[0].length).trim();
  const header=/^Frames:\s*(\d+)\s*\r?\n\s*Frame Time:\s*([\d.eE+-]+)\s*\r?\n/.exec(motion);
  assert(header,'BVH frame count and time');
  const frames=Number(header[1]),frameTime=Number(header[2]);
  assert(Number.isInteger(frames)&&frames>=2&&frames<=1200&&frameTime>0&&frameTime<1,'bounded BVH frame count/time');
  const rows=motion.slice(header[0].length).trim().split(/\r?\n/).filter(x=>x.trim());
  assert.equal(rows.length,frames,'BVH frame row count');
  // Retain rotations only, including those of unmapped ancestor joints.
  const samples=rows.map(row=>{
    const values=row.trim().split(/\s+/).map(Number);
    assert(values.length===channelCount&&values.every(Number.isFinite),'valid BVH frame channels');
    return joints.map(j=>j.rotations.reduce((q,channel)=>multiply(q,axisQuaternion(channel.axis,values[channel.index])),ID));
  });
  function rotations(frame){
    assert(Number.isFinite(frame),'finite source frame');
    const f=Math.max(0,Math.min(frames-1,frame)),a=Math.floor(f),b=Math.min(frames-1,a+1);
    return new Map(joints.map((j,i)=>[j.name,slerp(samples[a][i],samples[b][i],f-a)]));
  }
  return {name,joints,frames,frameTime,rotations};
}
function sourceOffsets(clip){
  const known=new Set(clip.joints.map(j=>j.name));
  for(const name of Object.values(NAME_MAP))assert(known.has(name),'approved source skeleton missing '+name);
  const poses=[];
  for(let f=0;f<FRAME_COUNT;f++){
    const local=clip.rotations(f*(clip.frames-1)/(FRAME_COUNT-1)),world=new Map();
    // BVH local rest is identity; zero-rotation rest world basis is identity.
    for(const joint of clip.joints){
      const parent=joint.parent===-1?ID:world.get(clip.joints[joint.parent].name);
      world.set(joint.name,multiply(parent,local.get(joint.name)));
    }
    poses.push(new Map(Object.values(NAME_MAP).map(name=>[name,world.get(name)])));
  }
  return poses;
}

function targetGraph(model){
  const nodes=model.nodes,parent=new Array(nodes.length).fill(-1),byName=new Map();
  nodes.forEach((n,i)=>{
    assert(!n.matrix,'target matrix nodes require supported rest decomposition');
    if(n.name){assert(!byName.has(n.name),'duplicate target joint '+n.name);byName.set(n.name,i);}
    for(const c of n.children??[]){
      assert(Number.isInteger(c)&&c>=0&&c<nodes.length&&parent[c]===-1,'target hierarchy');parent[c]=i;
    }
  });
  const order=[],visiting=new Set(),visited=new Set();
  function visit(i){
    if(visited.has(i))return;
    assert(!visiting.has(i),'cyclic target skeleton');visiting.add(i);
    if(parent[i]>=0)visit(parent[i]);
    visiting.delete(i);visited.add(i);order.push(i);
  }
  nodes.forEach((_,i)=>visit(i));
  const local=nodes.map(n=>unit(n.rotation??ID)),restWorld=new Array(nodes.length);
  for(const i of order)restWorld[i]=multiply(parent[i]===-1?ID:restWorld[parent[i]],local[i]);
  return {nodes,parent,byName,order,local,restWorld};
}
function requireNamed(graph,name){
  assert(graph.byName.has(name),'target skeleton missing '+name);return graph.byName.get(name);
}

function convertTarget(graph,base,source){
  const indices=base.bones.map(name=>requireNamed(graph,name)),mapped=new Map();
  for(const [i,name] of base.bones.entries()){
    const bone=indices[i],rest=unit(base.rest[name]),sourceName=sourceBoneForTarget(name);
    assert(Math.abs(dot(rest,graph.local[bone]))>.99999,'target motion index rest differs: '+name);
    assert(sourceName,'target bind missing '+name);mapped.set(bone,sourceName);
  }
  assert(indices.length===22&&mapped.size===22,'expected 22 explicit target bindings');
  const pelvis=graph.nodes[requireNamed(graph,'pelvis')].translation??[0,0,0];
  assert(pelvis.length===3&&pelvis.every(Number.isFinite),'target pelvis rest');
  const total=source.length*FRAME_COUNT,quatBytes=total*indices.length*8,hipBytes=total*12;
  const bin=Buffer.alloc(quatBytes+hipBytes),clips=[],fingerprints=new Set();
  let start=0;
  for(const clip of source){
    const clipStart=start;let previous=null;
    clips.push({name:clip.name,start,frames:FRAME_COUNT,fps:(FRAME_COUNT-1)/clip.originalDuration,loop:false});
    for(const offsets of clip.poses){
      const local=graph.local.slice(),world=new Array(graph.nodes.length);
      // Transfer authored rest-relative world rotation to the target's authored
      // rest basis, then resolve in parent-local space. No translation or scale.
      for(const i of graph.order){
        const parent=graph.parent[i]===-1?ID:world[graph.parent[i]],binding=mapped.get(i);
        if(binding)local[i]=multiply(inverse(parent),multiply(offsets.get(binding),graph.restWorld[i]));
        world[i]=multiply(parent,local[i]);
      }
      const row=indices.map((i,j)=>previous&&dot(previous[j],local[i])<0?local[i].map(x=>-x):local[i]);
      row.forEach((q,b)=>q.forEach((v,k)=>bin.writeInt16LE(Math.max(-32767,Math.min(32767,Math.round(v*32767))),(start*indices.length*4+b*4+k)*2)));
      pelvis.forEach((v,k)=>bin.writeFloatLE(v,quatBytes+start*12+k*4));
      previous=row;start++;
    }
    const fingerprint=sha(bin.subarray(clipStart*indices.length*8,start*indices.length*8));
    assert(!fingerprints.has(fingerprint),'duplicate authored orientation data: '+clip.name);fingerprints.add(fingerprint);
  }
  assert.equal(start,total);
  return {clips,bin,quatBytes,hipBytes,pelvis,mappedBones:mapped.size};
}

async function main(){
  assert.equal(process.argv.length,3,'usage: node tools/import-independent-motion.mjs <approved Motifect ZIP>');
  const root=resolve(fileURLToPath(new URL('..',import.meta.url))),out=join(root,'assets/motion/independent');
  const entries=readApprovedArchive(await readFile(resolve(process.argv[2]))),license=entries.get('README.txt');
  assert.match(license.toString('utf8'),/Free for personal and commercial use in your projects/);
  assert.match(license.toString('utf8'),/Do not redistribute or resell these raw animation files as a standalone product/);
  const source=INDEPENDENT_CLIPS.map(name=>{
    const entry='BVH/'+name+'.bvh',bytes=entries.get(entry),clip=parseApprovedBvh(name,bytes);
    return {name,entry,entrySha256:sha(bytes),originalFrames:clip.frames,originalFrameTime:clip.frameTime,
      originalDuration:(clip.frames-1)*clip.frameTime,frames:FRAME_COUNT,poses:sourceOffsets(clip)};
  });
  const produced=[];
  for(const role of ROLES){
    const base=JSON.parse(await readFile(join(root,'assets/motion',role+'.json'))),target=await readFile(join(root,'assets/characters',role+'-low.glb'));
    const result=convertTarget(targetGraph(parseGlbJson(target)),base,source);
    const index={bones:base.bones,clips:result.clips,quatBytes:result.quatBytes,hipBytes:result.hipBytes,rest:base.rest,
      source:{archiveSha256:ARCHIVE_SHA,targetSha256:sha(target),baseIndexSha256:sha(Buffer.from(JSON.stringify(base))),
        binSha256:sha(result.bin),mappedBones:result.mappedBones,pelvisRest:result.pelvis,rootTranslation:'constant-target-rest'}};
    produced.push({role,index,bin:result.bin});
  }
  // No output is created until all selected entries and all target bindings pass.
  await mkdir(out,{recursive:true});
  for(const {role,index,bin} of produced){
    await writeFile(join(out,role+'.json'),JSON.stringify(index,null,2)+'\n');
    await writeFile(join(out,role+'.bin'),bin);
    console.log(role,index.clips.length,'clips',bin.length,'bytes,',index.source.mappedBones,'bindings');
  }
  await writeFile(join(out,'LICENSE.txt'),license);
  await writeFile(join(out,'SOURCE.json'),JSON.stringify({
    source:'Motifect Fantasy & Magic Motion Pack v1.0',author:'Motifect AI',website:'https://motifect.io',
    archive:'Motifect_fantasy_and_magic_v1_0.zip',archiveSha256:ARCHIVE_SHA,licenseSha256:sha(license),
    license:'Project use (personal/commercial); no standalone raw redistribution or resale. See original README in LICENSE.txt.',
    rootTranslation:'constant-target-rest',samplePolicy:'45 uniform samples over each source duration; all one-shot display clips; source Euler channel order retained.',
    note:'Only explicitly reviewed independently authored fantasy display and nonviolent mount display entries are imported. The raw archive, original BVH/FBX, all source translations and scales are excluded. This is retargeted project-local decorative orientation data, not a separate raw asset product or simulation trajectory. Source BVH zero Euler rest uses the same Y-up neutral coordinate convention as the target. Base index hashes use compact UTF-8 JSON.',
    clips:source.map(({poses,...metadata})=>metadata),
    targets:produced.map(({role,index,bin})=>({role,sha256:index.source.targetSha256,indexSourceSha256:index.source.baseIndexSha256,outputSha256:index.source.binSha256,bytes:bin.length}))
  },null,2)+'\n');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)await main();
