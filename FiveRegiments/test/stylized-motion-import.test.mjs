import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createMotion} from '../src/view/motion.mjs';
import {STYLIZED_CLIPS,sourceBoneForTarget,selectStylizedAnimations,parseGlbJson} from '../tools/import-stylized-motion.mjs';

const roles=['yulin','tiger','vanguard','plume','archer'];
const allowed=['Spellcast_Long','Spellcast_Raise','Spellcast_Shoot','Spellcasting','Hit_A','Hit_B','Death_A','Death_B','Cheer'];
const reviewedFrames=[77,64,29,21,21,27,25,80,51];
const read=relative=>readFileSync(new URL('../'+relative,import.meta.url));
const json=relative=>JSON.parse(read(relative));
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');

test('the converter exports only the exact allowlisted stylized authored clips',()=>{
  assert.deepEqual(STYLIZED_CLIPS,allowed);
  assert.ok(Object.isFrozen(STYLIZED_CLIPS));
  const fixture=[...allowed.map(name=>({name})),{name:'UnapprovedClip'},{name:'AnotherUnapprovedClip'}].reverse();
  assert.deepEqual(selectStylizedAnimations(fixture).map(a=>a.name),allowed);
  assert.throws(()=>selectStylizedAnimations(fixture.filter(a=>a.name!==allowed[0])),/missing/i);
  assert.throws(()=>selectStylizedAnimations([...fixture,{name:allowed[0]}]),/duplicate/i);
});

test('all quality variants have the same imported animation target names and rest rotations',()=>{
  for(const role of roles){
    const index=json('assets/motion/stylized/'+role+'.json');
    for(const tier of ['mid','high']){
      const model=parseGlbJson(read('assets/characters/'+role+'-'+tier+'.glb'));
      for(const name of index.bones){
        const nodes=model.nodes.filter(n=>n.name===name);
        assert.equal(nodes.length,1,`${role}/${tier}/${name}`);
        const a=nodes[0].rotation??[0,0,0,1],b=index.rest[name];
        const dot=Math.abs(a.reduce((sum,v,i)=>sum+v*b[i],0)/(Math.hypot(...a)*Math.hypot(...b)));
        assert(dot>0.99999,`${role}/${tier}/${name}: rest mismatch`);
      }
    }
  }
});

test('all five generated libraries retain the original 22-bone order and independently verified target bindings',()=>{
  for(const role of roles){
    const base=json('assets/motion/'+role+'.json'),index=json('assets/motion/stylized/'+role+'.json');
    assert.deepEqual(index.bones,base.bones);assert.deepEqual(index.rest,base.rest);
    // Git checkout line endings are not part of the motion-index content.
    assert.equal(index.source.baseIndexSha256,hash(Buffer.from(JSON.stringify(base))));
    assert.equal(index.bones.length,22);
    assert.equal(index.bones.filter(name=>sourceBoneForTarget(name)!==null).length,18);
    const modelBytes=read('assets/characters/'+role+'-low.glb'),model=parseGlbJson(modelBytes);
    for(const name of index.bones)assert.equal(model.nodes.filter(n=>n.name===name).length,1);
    const pelvis=model.nodes.find(n=>n.name==='pelvis');
    assert.deepEqual(index.source.pelvisRest,pelvis.translation??[0,0,0]);
    assert.equal(index.source.targetSha256,hash(modelBytes));
    assert.equal(index.source.mappedBones,18);
    const bytes=read('assets/motion/stylized/'+role+'.bin');
    assert.equal(index.source.binSha256,hash(bytes));
    assert.equal(bytes.length,index.quatBytes+index.hipBytes);
    assert.equal(index.quatBytes%2,0);
  }
});

test('all allowed clips are nonlooping, finite, normalized and variable, with unchanged pelvis translation',()=>{
  for(const role of roles){
    const index=json('assets/motion/stylized/'+role+'.json'),bytes=read('assets/motion/stylized/'+role+'.bin'),
      motion=createMotion(index,bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
    assert.deepEqual(index.clips.map(c=>c.name),allowed);
    assert.deepEqual(index.clips.map(c=>c.frames),reviewedFrames);
    let start=0;const varied=new Set();
    for(const clip of index.clips){
      assert.equal(clip.start,start);start+=clip.frames;
      assert.equal(clip.loop,false);assert.equal(clip.fps,30);
      assert(Number.isSafeInteger(clip.frames)&&clip.frames>=2&&clip.frames<=181);
      const dur=motion.duration(clip.name),first=motion.pose(),sample=motion.pose(),last=motion.pose(),held=motion.pose();
      motion.sample(clip.name,0,first);let changed=false;
      for(let i=0;i<clip.frames;i++){
        motion.sample(clip.name,i/clip.fps,sample);
        for(let b=0;b<index.bones.length;b++){
          const a=first.subarray(b*4,b*4+4),q=sample.subarray(b*4,b*4+4);
          assert(q.every(Number.isFinite));
          assert(Math.abs(Math.hypot(...q)-1)<.0001,'quantized normalized quaternion');
          const dot=a.reduce((n,x,k)=>n+x*q[k],0)/(Math.hypot(...a)*Math.hypot(...q));
          if(1-Math.abs(dot)>1e-5){changed=true;varied.add(index.bones[b]);}
          if(sourceBoneForTarget(index.bones[b])===null){
            const rest=index.rest[index.bones[b]],same=Math.abs(rest.reduce((n,x,k)=>n+x*q[k],0)/(Math.hypot(...rest)*Math.hypot(...q)));
            assert(same>1-1e-8,'unmapped target joint keeps its authored rest orientation');
          }
        }
        for(let k=0;k<3;k++)assert.equal(sample[index.bones.length*4+k],Math.fround(index.source.pelvisRest[k]));
      }
      assert(changed,role+'/'+clip.name+' must contain authored variation');
      motion.sample(clip.name,dur,last);motion.sample(clip.name,dur+8,held);assert.deepEqual(held,last);
    }
    assert.equal(start*index.bones.length*8,index.quatBytes);
    assert.equal(start*12,index.hipBytes);
    // The reviewed source's right toe has no measurable local variation at this
    // tolerance; the converter must not fabricate movement for it or missing joints.
    assert.deepEqual([...varied].sort(),index.bones.filter(name=>sourceBoneForTarget(name)!==null&&name!=='ball_r').sort(),
      'preserve the reviewed source variation without fabricating extra channels');
  }
});

test('generated provenance is CC0, tied to exact source bytes and no translated root channels',()=>{
  const source=json('assets/motion/stylized/SOURCE.json');
  assert.equal(source.license,'CC0-1.0');
  assert.deepEqual(source.clips,allowed);
  assert.equal(source.rootTranslation,'constant-target-rest');
  assert.equal(source.sourceSha256,'cf898585da33fab50c724d31605fb931eb2912e6d2280092141e98ca81ad507d');
  assert.equal(source.licenseSha256,hash(read('assets/motion/stylized/LICENSE.txt')));
  assert.equal(source.sourceCommit,'672074b73ba276876a19e8816ecdc5241817ab47');
  assert(source.sourceUrl.includes('/'+source.sourceCommit+'/'));
  assert(source.originalLicenseUrl.includes('/'+source.sourceCommit+'/'));
});
