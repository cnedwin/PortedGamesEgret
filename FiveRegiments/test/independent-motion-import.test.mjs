import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createMotion} from '../src/view/motion.mjs';
import {parseGlbJson} from '../tools/import-stylized-motion.mjs';
import {INDEPENDENT_CLIPS,selectArchiveEntries,parseApprovedBvh,sourceBoneForTarget} from '../tools/import-independent-motion.mjs';

const allowed=['absorb_energy','activate_rune_stomp','cast_area_explosion','cast_dark_summon','cast_fireball','cast_heal_self',
  'cast_ice_spike','cast_levitate_rising','cast_lightning_bolt','cast_shield_barrier','cast_teleport_vanish','cast_wind_blast',
  'float_idle','glide_forward','power_charge_buildup','raise_dead_gesture','ritual_dance_summon','time_stop_pose',
  'mount_horse_get_on','mount_horse_get_off','mount_horse_idle'];
const roles=['yulin','tiger','vanguard','plume','archer'];
const sha=data=>createHash('sha256').update(data).digest('hex');
const read=path=>readFileSync(new URL('../'+path,import.meta.url));
const json=path=>JSON.parse(read(path));
const near=(a,b,tol=1e-6)=>Math.abs(a-b)<=tol;
const rotationDot=(a,b)=>Math.abs(a.reduce((sum,x,i)=>sum+x*b[i],0)/(Math.hypot(...a)*Math.hypot(...b)));
const archiveSha='425a7955d90b555c5c9bd2313720396fcc2687af3312172f5c97246b3508f98d';
const fixture=(translation=1)=>`HIERARCHY
ROOT Hips
{
 OFFSET 0 0 0
 CHANNELS 6 Xposition Yposition Zposition Zrotation Yrotation Xrotation
 JOINT Head
 {
  OFFSET 0 1 0
  CHANNELS 3 Xrotation Yrotation Zrotation
  End Site { OFFSET 0 1 0 }
 }
}
MOTION
Frames: 2
Frame Time: 0.033333
0 0 0 0 0 0 0 0 0
${translation} 2 3 90 90 0 90 90 0
`;

test('only exact approved archive entries may be opened or parsed',()=>{
  assert.deepEqual(INDEPENDENT_CLIPS,allowed);
  assert(Object.isFrozen(INDEPENDENT_CLIPS));
  const paths=['README.txt',...allowed.map(n=>'BVH/'+n+'.bvh')];
  const names=[...paths,'BVH/Unapproved.bvh','extra/float_idle.bvh','Animations/float_idle.fbx'].reverse();
  assert.deepEqual(selectArchiveEntries(names).map(e=>e),paths);
  assert.throws(()=>selectArchiveEntries(names.filter(n=>n!=='README.txt')),/missing/i);
  assert.throws(()=>selectArchiveEntries([...names,paths[1]]),/duplicate/i);
  assert.throws(()=>parseApprovedBvh('Unapproved',Buffer.from(fixture())),/approved/i);
});

test('declared BVH Euler order is honored and source translation discarded',()=>{
  const a=parseApprovedBvh('float_idle',Buffer.from(fixture(1)));
  const b=parseApprovedBvh('float_idle',Buffer.from(fixture(10000)));
  assert.equal(a.frames,2);
  assert.equal(a.frameTime,.033333);
  assert.deepEqual(a.rotations(1),b.rotations(1),'root source travel must not reach rotations');
  const q=a.rotations(1);
  assert(near(rotationDot(q.get('Hips'),[-.5,.5,.5,.5]),1));
  assert(near(rotationDot(q.get('Head'),[.5,.5,.5,.5]),1));
  assert.throws(()=>parseApprovedBvh('float_idle',Buffer.from(fixture().replace('Frames: 2','Frames: 3'))),/frame/i);
});

test('author license, original-entry hashes, source durations and independent normalized output provenance are recorded',()=>{
  const dir='assets/motion/independent/',source=json(dir+'SOURCE.json');
  assert.equal(source.archiveSha256,archiveSha);
  assert.equal(source.licenseSha256,sha(read(dir+'LICENSE.txt')));
  assert.match(read(dir+'LICENSE.txt').toString(),/Free for personal and commercial use in your projects/);
  assert.match(read(dir+'LICENSE.txt').toString(),/Do not redistribute or resell these raw animation files as a standalone product/);
  assert.deepEqual(source.clips.map(c=>c.name),allowed);
  assert.equal(new Set(source.clips.map(c=>c.entrySha256)).size,allowed.length);
  for(const c of source.clips){
    assert.equal(c.entry,'BVH/'+c.name+'.bvh');
    assert.match(c.entrySha256,/^[a-f0-9]{64}$/);
    assert(c.originalFrames>c.frames);
    assert(c.frames>=32&&c.frames<=45);
    assert(near(c.originalDuration,(c.originalFrames-1)*c.originalFrameTime));
  }
  assert.equal(source.rootTranslation,'constant-target-rest');
  assert.equal(source.targets.length,roles.length);
});

test('five libraries have exactly the original 22 target bindings, rest, hashes and genuine finite distinct art clips',()=>{
  const dir='assets/motion/independent/',source=json(dir+'SOURCE.json');
  for(const role of roles){
    const index=json(dir+role+'.json'),bin=read(dir+role+'.bin'),base=json('assets/motion/'+role+'.json');
    assert.deepEqual(index.bones,base.bones);assert.deepEqual(index.rest,base.rest);assert.equal(index.bones.length,22);
    assert.equal(new Set(index.bones.map(sourceBoneForTarget)).size,22);
    assert.equal(index.source.mappedBones,22);
    assert.equal(index.source.archiveSha256,archiveSha);
    assert.equal(index.source.baseIndexSha256,sha(Buffer.from(JSON.stringify(base))));
    const target=read('assets/characters/'+role+'-low.glb'),model=parseGlbJson(target);
    assert.equal(index.source.targetSha256,sha(target));assert.equal(index.source.binSha256,sha(bin));
    for(const tier of ['mid','high']){
      const targetTier=parseGlbJson(read('assets/characters/'+role+'-'+tier+'.glb'));
      for(const name of index.bones){
        const joints=targetTier.nodes.filter(n=>n.name===name);
        assert.equal(joints.length,1);
        assert(rotationDot(joints[0].rotation??[0,0,0,1],index.rest[name])>1-1e-5,
          role+'/'+tier+': retains the same reviewed neutral rig');
      }
    }
    assert.deepEqual(index.source.pelvisRest,model.nodes.find(n=>n.name==='pelvis').translation??[0,0,0]);
    const entry=source.targets.find(t=>t.role===role);
    assert.equal(entry.outputSha256,sha(bin));assert.equal(entry.bytes,bin.length);
    assert.equal(bin.length,index.quatBytes+index.hipBytes);
    assert.deepEqual(index.clips.map(c=>c.name),allowed);
    const motion=createMotion(index,bin.buffer.slice(bin.byteOffset,bin.byteOffset+bin.length));
    let start=0;const fingerprints=new Set();
    for(const [n,c] of index.clips.entries()){
      assert.equal(c.start,start);start+=c.frames;
      assert.equal(c.frames,source.clips[n].frames);assert.equal(c.loop,false);
      assert(near((c.frames-1)/c.fps,source.clips[n].originalDuration));
      const first=motion.pose(),pose=motion.pose();motion.sample(c.name,0,first);let changed=false;
      for(let f=0;f<c.frames;f++){
        motion.sample(c.name,f/c.fps,pose);
        for(let b=0;b<22;b++){
          const q=pose.subarray(b*4,b*4+4);
          assert(q.every(Number.isFinite));assert(near(Math.hypot(...q),1,.0001));
          if(rotationDot(q,first.subarray(b*4,b*4+4))<1-1e-5)changed=true;
        }
        for(let k=0;k<3;k++)assert.equal(pose[88+k],Math.fround(index.source.pelvisRest[k]));
      }
      assert(changed,role+'/'+c.name+' must contain original authored orientation variation');
      const fingerprint=sha(bin.subarray(c.start*22*8,(c.start+c.frames)*22*8));
      assert(!fingerprints.has(fingerprint),'distinct authored data, no aliases');fingerprints.add(fingerprint);
    }
    assert.equal(index.quatBytes,start*22*8);assert.equal(index.hipBytes,start*12);
  }
});

test('seated display clip preserves measurable lower-body art variation rather than fabricated channels',()=>{
  for(const role of roles){
    const dir='assets/motion/independent/',index=json(dir+role+'.json'),bin=read(dir+role+'.bin');
    const motion=createMotion(index,bin.buffer.slice(bin.byteOffset,bin.byteOffset+bin.byteLength));
    const clip=index.clips.find(c=>c.name==='mount_horse_idle'),first=motion.pose(),pose=motion.pose();
    motion.sample(clip.name,0,first);const varied=new Set();
    for(let f=1;f<clip.frames;f++){
      motion.sample(clip.name,f/clip.fps,pose);
      for(let b=0;b<22;b++)if(/^(thigh|calf|foot|ball)_/.test(index.bones[b])&&rotationDot(pose.subarray(b*4,b*4+4),first.subarray(b*4,b*4+4))<1-1e-5)varied.add(index.bones[b]);
    }
    assert.equal(varied.size,8,role+' seated source has measurable variation in all eight lower display joints');
  }
});
