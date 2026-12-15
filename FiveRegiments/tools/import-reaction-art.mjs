// Import one separately authored cartoon emotion into the neutral display rig.
// This offline converter has no game-state, interaction, or locomotion inputs.
import assert from 'node:assert/strict';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const REACTION_CLIPS = Object.freeze(['Dizzy']);
const COMMIT = '2d3d1ff03247d9e7e830d1ae375653da4e2146e2';
const SOURCE_SHA = 'a0d64d555e0d492026b72d58bf8e16c5e86779295f9093e376dcc001915c2c95';
const LICENSE_SHA = '52fec1c484df708c16b4c27b2bf0d7f0d3994105c57adc4b9e6f95bcfd9de65f';
const UPSTREAM = 'https://raw.githubusercontent.com/Mesh2Motion/mesh2motion-app/' + COMMIT + '/';
const SOURCE_FILE = 'static/animations/human-addon-animations.glb';
const ROLES = ['yulin', 'tiger', 'vanguard', 'plume', 'archer'];
const FPS = 24, START_FRAME = 1, END_FRAME = 58, FRAMES = END_FRAME - START_FRAME + 1;
const MATCHED = new Set([
  'pelvis', 'spine_01', 'spine_03', 'neck_01', 'head', 'clavicle_l', 'upperarm_l', 'lowerarm_l', 'hand_l',
  'clavicle_r', 'upperarm_r', 'lowerarm_r', 'hand_r', 'thigh_l', 'calf_l', 'foot_l', 'ball_l', 'thigh_r', 'calf_r', 'foot_r', 'ball_r'
]);
export const sourceBoneForTarget = name => MATCHED.has(name) ? name : null;
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

export function selectReactionAnimation(animations) {
  const matches = animations.filter(a => a.name === REACTION_CLIPS[0]);
  assert.equal(matches.length, 1, (matches.length ? 'duplicate' : 'missing') + ' approved cartoon emotion: Dizzy');
  return matches[0];
}

function parseContainer(bytes) {
  assert(bytes.length >= 20 && bytes.readUInt32LE(0) === 0x46546c67 && bytes.readUInt32LE(4) === 2, 'GLB 2.0 header');
  assert.equal(bytes.readUInt32LE(8), bytes.length, 'GLB length');
  const jsonSize = bytes.readUInt32LE(12), end = 20 + jsonSize;
  assert(jsonSize % 4 === 0 && end <= bytes.length && bytes.readUInt32LE(16) === 0x4e4f534a, 'GLB JSON extent');
  const json = JSON.parse(bytes.toString('utf8', 20, end));
  if (end === bytes.length) return { json, bin: null };
  const binSize = bytes.readUInt32LE(end);
  assert(binSize % 4 === 0 && end + 8 + binSize === bytes.length && bytes.readUInt32LE(end + 4) === 0x004e4942, 'single embedded BIN chunk');
  return { json, bin: bytes.subarray(end + 8) };
}

const IDENTITY = [0, 0, 0, 1];
const inner = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2] + a[3]*b[3];
function normalized(q) {
  assert(q.length === 4 && q.every(Number.isFinite), 'finite quaternion');
  const n = Math.hypot(...q);
  assert(n > 1e-8, 'nonzero quaternion');
  return q.map(v => v/n);
}
const inv = q => [-q[0], -q[1], -q[2], q[3]];
function product(a,b) {
  const [x,y,z,w]=a,[i,j,k,l]=b;
  return normalized([w*i+x*l+y*k-z*j,w*j-x*k+y*l+z*i,w*k+x*j-y*i+z*l,w*l-x*i-y*j-z*k]);
}
function slerp(a,b,t) {
  const cosine = inner(a,b), end = cosine < 0 ? b.map(v=>-v) : b;
  const c = Math.min(1,Math.abs(cosine));
  if (c > 0.9995) return normalized(a.map((v,i)=>v+(end[i]-v)*t));
  const angle = Math.acos(c), d = Math.sin(angle), left = Math.sin((1-t)*angle)/d, right = Math.sin(t*angle)/d;
  return normalized(a.map((v,i)=>v*left+end[i]*right));
}

// The two reviewed skeletons are TRS hierarchies. Resolve cumulative rest
// orientations so they use the same neutral reference frame, regardless of
// how many intermediate neutral joints the character rig contains.
function referenceSkeleton(model) {
  const nodes = model.nodes, parents = Array(nodes.length).fill(-1), names = new Map(), order = [], done = new Set(), path = new Set();
  for (const [i, node] of nodes.entries()) {
    assert(!node.matrix, 'TRS-only skeleton expected');
    if(node.name) {
      assert(!names.has(node.name), 'duplicate node name: '+node.name);
      names.set(node.name, i);
    }
    for (const c of node.children ?? []) {
      assert(Number.isInteger(c) && c >= 0 && c < nodes.length && parents[c] === -1, 'invalid skeleton parent');
      parents[c] = i;
    }
  }
  function visit(i) {
    if (done.has(i)) return;
    assert(!path.has(i), 'cyclic skeleton'); path.add(i);
    if(parents[i] >= 0) visit(parents[i]);
    path.delete(i); done.add(i); order.push(i);
  }
  nodes.forEach((_,i)=>visit(i));
  const rest = nodes.map(n=>normalized(n.rotation ?? IDENTITY));
  function absolute(local) {
    const world=Array(nodes.length);
    for(const i of order) world[i]=parents[i] < 0 ? local[i] : product(world[parents[i]],local[i]);
    return world;
  }
  function named(name) {
    assert(names.has(name),'missing neutral rig binding: '+name);
    return names.get(name);
  }
  return { nodes, parents, order, rest, absolute, named, restWorld:absolute(rest) };
}

// Access only the selected animation's rotation accessor data. In particular,
// there is no decoding or loading of the other animation descriptors, images,
// global translation, scale, or root orientation from the source container.
function floatAccessor(json,bin,index,width) {
  const a=json.accessors[index], v=json.bufferViews[a?.bufferView];
  assert(a && v && !a.sparse && a.componentType===5126 && a.type===(width===1?'SCALAR':'VEC4') && !a.normalized, 'approved floating-point rotation accessor');
  assert(v.buffer===0 && !json.buffers[0].uri && !v.byteStride && a.count >= 2 && Number.isInteger(a.count), 'tightly packed embedded data');
  const offset=(v.byteOffset??0)+(a.byteOffset??0), size=a.count*width*4;
  assert(offset>=0 && (a.byteOffset??0)+size<=v.byteLength && offset+size<=bin.length,'accessor extent');
  return Array.from({length:a.count},(_,i)=>Array.from({length:width},(_,k)=>bin.readFloatLE(offset+(i*width+k)*4)));
}

function authoredSamples(container, graph) {
  const {json,bin}=container, source=selectReactionAnimation(json.animations??[]);
  const mapped=[...MATCHED].map(name=>[name,graph.named(name)]), ancestors=new Set();
  for(const [,index] of mapped) for(let node=index;node>=0;node=graph.parents[node]) ancestors.add(node);
  const root=graph.named('root'), tracks=new Map();
  for(const channel of source.channels) {
    const node=channel.target.node;
    if(channel.target.path!=='rotation'||node===root||!ancestors.has(node))continue;
    assert(!tracks.has(node),'duplicate selected rotation');
    const sampler=source.samplers[channel.sampler];
    assert(sampler.interpolation==='STEP'||sampler.interpolation==='LINEAR'||sampler.interpolation===undefined,'supported source interpolation');
    const times=floatAccessor(json,bin,sampler.input,1).map(t=>t[0]);
    const rotations=floatAccessor(json,bin,sampler.output,4).map(normalized);
    assert.equal(times.length,rotations.length,'source time/value count');
    assert(times.every((v,i)=>Number.isFinite(v)&&(!i||v>times[i-1])),'ordered source clock');
    assert(Math.abs(times[0]-START_FRAME/FPS)<1e-5&&Math.abs(times.at(-1)-END_FRAME/FPS)<1e-5,'reviewed source time range');
    tracks.set(node,{times,rotations,step:sampler.interpolation==='STEP'});
  }
  for(const [,i] of mapped)assert(tracks.has(i),'selected clip has each mapped orientation');
  function at(track,time) {
    const {times,rotations,step}=track;
    let hi=times.findIndex(t=>t>=time-1e-6);
    if(hi<0)return rotations.at(-1);
    if(!hi||Math.abs(times[hi]-time)<1e-6)return rotations[hi];
    const lo=hi-1;
    return step?rotations[lo]:slerp(rotations[lo],rotations[hi],(time-times[lo])/(times[hi]-times[lo]));
  }
  // The source starts at authored frame 1 rather than time zero. Rebase its
  // exact source grid without rescaling or inventing a leading hold frame.
  return Array.from({length:FRAMES},(_,i)=>{
    const local=graph.rest.slice(), time=(i+START_FRAME)/FPS;
    for(const [node,track] of tracks)local[node]=at(track,time);
    const absolute=graph.absolute(local);
    return new Map(mapped.map(([name,node])=>[name,product(absolute[node],inv(graph.restWorld[node]))]));
  });
}

function encodeDisplayLibrary(graph,base,poses) {
  const targets=base.bones.map(n=>graph.named(n)), bindings=new Map();
  for(const [j,node] of targets.entries()) {
    const name=base.bones[j];
    assert(Math.abs(inner(graph.rest[node],normalized(base.rest[name])))>0.99999,'target rest/index mismatch: '+name);
    if(sourceBoneForTarget(name))bindings.set(node,name);
  }
  assert(targets.length===22&&bindings.size===21,'expected 22 target bones / 21 source matches');
  const pelvis=graph.nodes[graph.named('pelvis')].translation??[0,0,0];
  assert(pelvis.length===3&&pelvis.every(Number.isFinite),'finite target pelvis rest');
  const quatBytes=FRAMES*targets.length*8, hipBytes=FRAMES*12;
  const packed=Buffer.alloc(quatBytes+hipBytes);
  let previous=null;
  for(const [frame,relative] of poses.entries()) {
    const locals=graph.rest.slice(),world=Array(graph.nodes.length);
    for(const i of graph.order) {
      const p=graph.parents[i]<0?IDENTITY:world[graph.parents[i]];
      const name=bindings.get(i);
      if(name)locals[i]=product(inv(p),product(relative.get(name),graph.restWorld[i]));
      world[i]=product(p,locals[i]);
    }
    const row=targets.map((i,j)=>{
      const q=locals[i];return previous&&inner(previous[j],q)<0?q.map(v=>-v):q;
    });
    for(const [j,q] of row.entries())for(const [k,v] of q.entries())packed.writeInt16LE(Math.max(-32767,Math.min(32767,Math.round(v*32767))),8*(frame*targets.length+j)+k*2);
    pelvis.forEach((v,k)=>packed.writeFloatLE(v,quatBytes+12*frame+k*4));
    previous=row;
  }
  return {packed,quatBytes,hipBytes,pelvis,mappedBones:bindings.size,clips:[{name:'Dizzy',start:0,frames:FRAMES,fps:FPS,loop:false}]};
}

async function run() {
  const [file,licenseFile]=process.argv.slice(2);
  assert(file&&licenseFile&&process.argv.length===4,'usage: node tools/import-reaction-art.mjs <reviewed Mesh2Motion.glb> <original LICENSE-CC0.MD>');
  const root=resolve(fileURLToPath(new URL('..',import.meta.url))),out=join(root,'assets/motion/reaction-art');
  const bytes=await readFile(resolve(file)),license=await readFile(resolve(licenseFile));
  assert.equal(digest(bytes),SOURCE_SHA,'reviewed Mesh2Motion source SHA256');
  assert.equal(digest(license),LICENSE_SHA,'reviewed CC0 license SHA256');
  const source=parseContainer(bytes),graph=referenceSkeleton(source.json),poses=authoredSamples(source,graph),produced=[];
  for(const role of ROLES) {
    const base=JSON.parse(await readFile(join(root,'assets/motion',role+'.json')));
    const target=await readFile(join(root,'assets/characters',role+'-low.glb'));
    const result=encodeDisplayLibrary(referenceSkeleton(parseContainer(target).json),base,poses);
    const index={bones:base.bones,clips:result.clips,quatBytes:result.quatBytes,hipBytes:result.hipBytes,rest:base.rest,
      source:{file:SOURCE_FILE.split('/').at(-1),clip:'Dizzy',license:'CC0-1.0',sourceSha256:SOURCE_SHA,targetSha256:digest(target),
        baseIndexSha256:digest(Buffer.from(JSON.stringify(base))),binSha256:digest(result.packed),mappedBones:result.mappedBones,pelvisRest:result.pelvis,
        rootTranslation:'constant-target-rest',rootRotation:'not-imported'}};
    produced.push({role,index,bin:result.packed});
  }
  // Complete all binding/extent validation before any generated file changes.
  await mkdir(out,{recursive:true});
  for(const {role,index,bin} of produced) {
    await writeFile(join(out,role+'.json'),JSON.stringify(index,null,2)+'\n');
    await writeFile(join(out,role+'.bin'),bin);
    console.log(role,'Dizzy',FRAMES,'frames',bin.length,'bytes,',index.source.mappedBones,'bindings');
  }
  await writeFile(join(out,'LICENSE-CC0.MD'),license);
  const provenance={source:'Mesh2Motion human add-on animations',author:'Scott Petrovic',website:'https://mesh2motion.org/',
    license:'CC0-1.0',licenseUrl:'https://creativecommons.org/publicdomain/zero/1.0/',sourceCommit:COMMIT,
    sourceUrl:UPSTREAM+SOURCE_FILE,originalLicenseUrl:UPSTREAM+'LICENSE-CC0.MD',sourceSha256:SOURCE_SHA,licenseSha256:LICENSE_SHA,
    clips:REACTION_CLIPS,fps:FPS,sourceStartFrame:START_FRAME,sourceEndFrame:END_FRAME,rootTranslation:'constant-target-rest',rootRotation:'not-imported',
    note:'Only the independently authored generic cartoon emotion Dizzy is selected. Rotations are represented against neutral rig rest orientations; all source position and scale channels are discarded and unmatched target bones remain at rest. Source frame 1 begins at local time 0; the source grid is preserved. No other source motions or source GLB are distributed.',
    targets:produced.map(({role,index,bin})=>({role,sha256:index.source.targetSha256,indexSourceSha256:index.source.baseIndexSha256,outputSha256:digest(bin),bytes:bin.length}))};
  await writeFile(join(out,'SOURCE.json'),JSON.stringify(provenance,null,2)+'\n');
  await writeFile(join(out,'.gitattributes'),'# Preserve the licensed upstream text bytes and recorded fingerprint.\nLICENSE-CC0.MD -text\n');
}

if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)await run();
