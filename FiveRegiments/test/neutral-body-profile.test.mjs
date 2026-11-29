import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import '../vendor/node-register.mjs';

const {Scene3D,loadGltf3D}=await import('@egret/engine/world3d');
const {createFigure}=await import('../src/view/figure.mjs');
const {createMotion}=await import('../src/view/motion.mjs');
const {createFight}=await import('../src/sim/fight.mjs');

test('whole-body neutral playback diagnostics count genuine ordinary render frames only',async()=>{
  const assets=new URL('../assets/',import.meta.url),id='yulin';
  const bin=readFileSync(new URL(`motion/${id}.bin`,assets));
  const motion=createMotion(JSON.parse(readFileSync(new URL(`motion/${id}.json`,assets))),
    bin.buffer.slice(bin.byteOffset,bin.byteOffset+bin.byteLength));
  const body=await loadGltf3D(readFileSync(new URL(`characters/${id}-low.glb`,assets)),
    {decodeImage:async()=>({data:new Uint8Array(4),width:1,height:1})});
  const fig=createFigure({regiment:id,world:new Scene3D(),motion,body,presentationProfile:true});
  try{
    const game=createFight({hero:{regiment:id},foes:[{regiment:'yulin'}]});
    const man=game.hero;
    Object.assign(man,{mounted:false,guard:false,draw:false,act:null,stun:0,face:0,vx:0,vz:0});
    const play=(count,options={})=>{for(let i=0;i<count;i++)fig.update(man,game,1/60,options);};
    play(10);
    man.vz=1.3;play(20);
    man.vz=0;play(20);
    const counts=fig.neutralMotionStats();
    assert.equal(counts.neutralFrames,50);
    assert(counts.movingFrames>0);
    assert(counts.stopBlendFrames>0);
    assert(counts.stopBlendFrames<=20);
    fig.update(man,game,0);
    assert.deepEqual(fig.neutralMotionStats(),counts);
    play(4,{preview:true});
    assert.deepEqual(fig.neutralMotionStats(),counts);
    counts.neutralFrames=-1;
    assert.equal(fig.neutralMotionStats().neutralFrames,50);
  }finally{fig.dispose();}
});
