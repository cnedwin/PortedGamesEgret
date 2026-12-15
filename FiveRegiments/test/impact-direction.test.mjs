import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';
import { createCameraRig } from '../src/view/camera.mjs';
const { Scene3D } = await import('@egret/engine/world3d');
const { createEffects } = await import('../src/view/effects.mjs');

globalThis.OffscreenCanvas ??= class {
  getContext(){return {
    fillRect(){},beginPath(){},ellipse(){},fill(){},
    createRadialGradient(){return {addColorStop(){}};},
    getImageData(){return {data:new Uint8ClampedArray(64*64*4)};}
  };}
};

function fixture() {
  const scene = new Scene3D();
  let still=false;
  const fx = createEffects(scene,{reducedMotion:()=>still});
  const actor = id => id==='hero'?[0,1.2,0]:[0,1.2,2];
  const draw = (type, data={}) => {
    fx.event({type,who:'foe',by:'hero',point:[0,1,2],...data},actor,()=>null);
    fx.update(1/60,null);
    return scene.children.find(node=>node.visible && node.name==='decorative-energy');
  };
  return {fx,scene,draw,reduce:()=>{still=true;}};
}

test('a locked strike has an oriented, tapering stroke unique to the eight paths, with no mesh upload',()=>{
  const {fx,scene,draw}=fixture(), nodes=scene.children.length;
  const orientations=new Set();
  for (const direction of ['R','L','UL','UR','DL','DR','O','T']) {
    const stroke=draw('hit',{line:direction.at(-1),direction});
    const pos=stroke.geometry.getAttribute('position');
    const version=pos.version;
    assert.ok(pos.data.length/3<=160);
    assert.ok(!stroke.castShadow && !stroke.material.depthWrite);
    assert.deepEqual([...stroke.position],[0,1,2]);
    orientations.add([...stroke.quaternion].map(x=>x.toFixed(3)).join(' '));
    const first=[...stroke.scale];
    fx.update(.055,null);
    assert.equal(pos.version,version);
    assert.ok(stroke.scale[0]>first[0]);
    assert.ok(stroke.scale[1]/stroke.scale[0]<first[1]/first[0],'a wider trail pinches inward');
    fx.clear();
  }
  assert.equal(orientations.size,8);
  assert.equal(scene.children.length,nodes);
});

test('deflection, block, break and projectile contacts cannot be mistaken for a clean slash or a glancing hit',()=>{
  const {fx,draw}=fixture();
  const shapes=new Set();
  for(const [event,data] of [['deflect'],['block'],['break'],['hit',{arrow:true}],['hit',{direction:'L'}],['hit',{glance:true}]]) {
    const accent=draw(event,data);
    assert.ok(accent,event);
    shapes.add(accent.geometry);
    fx.clear();
  }
  assert.equal(shapes.size,6);
  assert.equal(draw('whiff'),undefined);
  assert.equal(draw('hit',{poison:true}),undefined);
});

test('a change to reduced motion clears moving trails, afterglow and contact lighting immediately',()=>{
  const {fx,scene,draw,reduce}=fixture();
  const sweep=fx.sweep('hero');
  sweep.push([0,1,0],[0,1.1,0],.8,[1,1,1]);
  sweep.push([.1,1,0],[.1,1.1,0],.8,[1,1,1]);
  draw('deflect');
  assert.ok(sweep.mesh.visible);
  const light=scene.children.find(n=>n.intensity>0);
  assert.ok(light);
  reduce();
  fx.update(.001,null);
  assert.equal(sweep.mesh.visible,false);
  assert.equal(light.intensity,0);
  assert.equal(draw('deflect'),undefined);
  assert.equal(light.intensity,0);
});

test('a sweep samples a consistent duration at 30 and 144 Hz and never bridges across a missed action',()=>{
  function pass(fps) {
    const {fx}=fixture(), trail=fx.sweep('hero');
    for(let i=0;i<=fps*.5;i++) {
      const x=8*i/fps;
      trail.push([x,1,0],[x,1.1,0],.8,[1,.8,.4]);
      fx.update(1/fps,null);
    }
    const values=trail.mesh.geometry.getAttribute('position').data.filter((_,i)=>i%3===0);
    const width=Math.max(...values)-Math.min(...values);
    assert.ok(width>.74 && width<1.45,'trail extent '+width+' at '+fps);
    fx.update(.09,null);
    trail.push([4.3,1,0],[4.3,1.1,0],.8,[1,.8,.4]);
    fx.update(1/fps,null);
    assert.equal(trail.mesh.visible,false);
    return width;
  }
  assert.ok(Math.abs(pass(30)-pass(144))<.20);
});

test('a contact kick starts in the same phase after any idle duration, and a scene cut clears it',()=>{
  const options={hero:{x:0,z:0},place:{posts:[]},yaw:0,pitch:0,direct:true};
  function check(idle) {
    let eye;
    const camera=createCameraRig({setPosition(...p){eye=p;},lookAt(){}});
    camera.update(idle,options);
    camera.kick(.76,.42);
    camera.update(1/60,options);
    const kick=eye.map((v,i)=>v-camera.at[i]);
    camera.snap([0,1.8,-3],[0,1.4,0]);
    camera.update(1/60,options);
    assert.deepEqual(eye,camera.at);
    return kick;
  }
  const a=check(.05),b=check(.91);
  assert.ok(a.every((x,i)=>Math.abs(x-b[i])<1e-8));
});

test('a glancing camera angle still sees the forward and back edges of a confirmed cut',()=>{
  const {draw}=fixture();
  const hit=draw('hit',{line:'R'});
  const pos=hit.geometry.getAttribute('position').data;
  const depth=pos.filter((_,i)=>i%3===2);
  assert.ok(Math.min(...depth)<-.48 && Math.max(...depth)>.33);
  assert.ok(pos.length/3<=160);
});
