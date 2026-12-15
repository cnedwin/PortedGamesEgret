import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createActorSurfaceMotion } from '../src/view/actor-surface-motion.mjs';

const material = (color=[.86,.72,.61]) => ({ color: new Float32Array(color), map: { source: true }, emissive: new Float32Array([0,0,0]) });
const same = (a,b,epsilon=1e-5) => a.every((v,i)=>Math.abs(v-b[i])<epsilon);
test('owned surface colors ease in and out with no geometry, texture, or emissive changes',()=>{
  const m=material(), base=[...m.color], map=m.map, glow=m.emissive;
  const motion=createActorSurfaceMotion([m,m],{owned:true});
  motion.update(0,{expressive:true}); assert.deepEqual([...m.color],base);
  motion.update(.12,{expressive:true});
  assert(m.color[2]<base[2]*.94); assert(m.color.every((v,i)=>v<=base[i]));
  motion.notice();
  motion.update(.08,{expressive:false});
  assert(m.color[0]<base[0]*.94); assert.strictEqual(m.map,map); assert.strictEqual(m.emissive,glow);
  const held=[...m.color];motion.update(0,{expressive:false});assert.deepEqual([...m.color],held);
  motion.update(2,{expressive:false}); assert.deepEqual([...m.color],base);
});
test('elapsed-time sampling produces the same surface colors and repeated notices stay bounded',()=>{
  const a=material([1,1,1]), b=material([1,1,1]);
  const x=createActorSurfaceMotion([a],{owned:true}),y=createActorSurfaceMotion([b],{owned:true});
  x.notice(); y.notice();
  for(let i=0;i<18;i++)x.update(1/60,{expressive:i<6});
  for(let i=0;i<9;i++)y.update(1/30,{expressive:i<3});
  assert(same([...a.color],[...b.color]));
  for(let i=0;i<18;i++){x.notice();x.update(1/60,{expressive:true});}
  assert(a.color.every(v=>v>=.80&&v<=1));
  x.reset();assert.deepEqual([...a.color],[1,1,1]);
});
test('reduced motion, preview, unowned/shared material and independent instances are safe',()=>{
  const a=material(),b=material(),base=[...a.color];
  const x=createActorSurfaceMotion([a],{owned:true}), y=createActorSurfaceMotion([b],{owned:false});
  x.notice();y.notice();x.update(.08,{expressive:true});y.update(.08,{expressive:true});
  assert(!same([...a.color],base));assert.deepEqual([...b.color],base);
  x.update(.02,{expressive:true,enabled:false});
  assert.deepEqual([...a.color],base);x.update(.02,{expressive:false,enabled:true});assert.deepEqual([...a.color],base);
});

test('five actual character assets animate only the owned surface and isolated head expression; other rig transforms and model state stay identical',async t=>{
  await import('../vendor/node-register.mjs');
  const { Scene3D, Mesh3D, loadGltf3D } = await import('@egret/engine/world3d');
  const { createFigure } = await import('../src/view/figure.mjs');
  const { createMotion } = await import('../src/view/motion.mjs');
  const { createFight } = await import('../src/sim/fight.mjs');
  const {readFileSync}=await import('node:fs');
  const assets=new URL('../assets/',import.meta.url);
  for(const id of ['yulin','tiger','vanguard','plume','archer']){
    const spec=JSON.parse(readFileSync(new URL('motion/'+id+'.json',assets)));
    const binary=readFileSync(new URL('motion/'+id+'.bin',assets));
    const motion=createMotion(spec,binary.buffer.slice(binary.byteOffset,binary.byteOffset+binary.byteLength));
    const bytes=readFileSync(new URL('characters/'+id+'-low.glb',assets));
    const load=()=>loadGltf3D(bytes,{decodeImage:async()=>({data:new Uint8Array(4),width:1,height:1})});
    const make=async()=>{const body=await load();let m;body.scene.traverse(n=>{if(n instanceof Mesh3D&&!m)m=n;});return {body,m,figure:createFigure({regiment:id,body,motion,world:new Scene3D()})};};
    const active=await make(),still=await make();
    try{
      const game=createFight({hero:{regiment:id},foes:[{regiment:'yulin'}]});
      const man=game.hero;Object.assign(man,{mounted:false,guard:false,draw:false,act:null,stun:0,face:0});
      const modelBefore=JSON.stringify({time:game.time,men:game.men});
      const base=[...active.m.material.color],geometry=active.m.geometry,texture=active.m.material.map;
      let headMoved=false;
      active.figure.struck();still.figure.struck();
      for(let i=0;i<5;i++){
        active.figure.update(man,game,1/60);
        still.figure.update(man,game,1/60,{reducedMotion:true});
        for(const name of motion.bones){
          const a=active.figure.rig.world(name),b=still.figure.rig.world(name);
          assert(same([...a.t],[...b.t]),id+' independent position');
          if(name==='head'){
            const angle=2*Math.acos(Math.min(1,Math.abs(a.r.reduce((sum,v,i)=>sum+v*b.r[i],0)/(Math.hypot(...a.r)*Math.hypot(...b.r)))));
            assert(angle<.05,id+' bounded decorative head orientation');headMoved||=angle>1e-4;
          }else assert(same([...a.r],[...b.r]),id+' independent orientation');
        }
      }
      assert(headMoved,id+' independent head expression');
      assert(!same([...active.m.material.color],base),id+' surface animated');
      assert.equal(active.figure.surfaceStats().responseFrames,5);assert.equal(still.figure.surfaceStats().responseFrames,0);
      assert(same([...still.m.material.color],base),id+' reduced unchanged');
      assert.strictEqual(active.m.geometry,geometry);assert.strictEqual(active.m.material.map,texture);
      assert.equal(JSON.stringify({time:game.time,men:game.men}),modelBefore);
      active.figure.update(man,game,1/60,{reducedMotion:true});assert(same([...active.m.material.color],base));
      t.diagnostic(id+' actual owned GLB; independent head expression and untouched other rig/model data');
    }finally{active.figure.dispose();still.figure.dispose();}
  }
});

test('the optional stylized head expression is a bounded noncontact transform with exact rest and no timing dependence',()=>{
  const m=material([1,1,1]), motion=createActorSurfaceMotion([m],{owned:true});
  const a=[0,0,0,1], out=motion.decorateHead(a);
  assert.strictEqual(out,a);
  motion.update(.12,{expressive:true});const first=motion.decorateHead(a);
  assert.notStrictEqual(first,a);assert.deepEqual(a,[0,0,0,1]);
  assert(Math.abs(Math.hypot(...first)-1)<1e-8);
  assert(2*Math.acos(Math.min(1,Math.abs(first[3])))<.05);
  const held=[...first]; motion.update(0,{expressive:false}); assert.deepEqual([...motion.decorateHead(a)],held);
  motion.notice();motion.update(.10,{expressive:false});const second=motion.decorateHead(a);
  assert.notDeepEqual([...second],held);assert(2*Math.acos(Math.min(1,Math.abs(second[3])))<.05);
  motion.update(2,{expressive:false});assert.strictEqual(motion.decorateHead(a),a);
  motion.update(.12,{expressive:true});motion.update(.01,{enabled:false});assert.strictEqual(motion.decorateHead(a),a);
});
