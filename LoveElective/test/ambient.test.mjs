import test from 'node:test';
import assert from 'node:assert/strict';
import { createAmbient, skyFor } from '../src/engine/ambient.mjs';

test('outdoor scenes use the campus forecast; story-only and indoor scenes stay dry',()=>{
  for (const id of ['campus-map','gate','field','street','rooftop']) {
    assert.equal(skyFor(id,'rain','night'),'rain');
    assert.equal(skyFor(id,'clear','night'),'glow');
    assert.equal(skyFor(id,'clear','dusk'),'glow');
    assert.equal(skyFor(id,'clear','day'),'flight');
    assert.equal(skyFor(id,'cloud','day'),'cloud');
    assert.equal(skyFor(id,null,'day'),null);
  }
  for (const id of ['library','musicroom','classroom','dorm','wheel','bailu','future-qingge'])
    assert.equal(skyFor(id,'rain','night'),null);
});

test('outdoor art is lazy, retained across ticks and disabled by the native motion preference',()=>{
  const parent={removeChild(n){assert.equal(n,layer);}};
  const layer={parent,dispose(){this.closed=true;}};
  const shots=[];
  const stage={
    group(){return layer;},rect(){return {};},canvas(){return {res:2};},
    pic(){
      const pic={node:{}, show(source,res,key){this.key=key;},destroy(){this.dead=true;}};
      shots.push(pic);
      return pic;
    },
    layout:{w:1280,h:720,portrait:false},native:{reducedMotion:true},
  };
  const map={x:0,y:0,scaleX:1,scaleY:1};
  const weather=createAmbient(stage,parent,map);
  weather.show('campus-map','rain','day');
  weather.tick(.02);
  assert.equal(shots.length,0);
  stage.native.reducedMotion=false;
  weather.tick(.02);
  assert.ok(layer.visible);
  const count=shots.length, keys=new Set(shots.map(n=>n.key));
  assert.equal(keys.size,3);
  const drop=shots[0].node, before=drop.y;
  for(let i=0;i<100;i++)weather.tick(.02);
  assert.notEqual(drop.y,before);
  assert.equal(shots.length,count);
  assert.ok(shots.every(p=>!p.node.touchEnabled));
  const ring=shots.find(p=>p.key.endsWith(':pool')).node;
  const oldX=ring.x;
  map.x=10;
  weather.tick(.02);
  assert.equal(ring.x,oldX+10);
  stage.layout={w:400,h:869,portrait:true};
  weather.tick(.02);
  assert.ok(ring.x>200&&ring.x<220);
  assert.ok(ring.y>400&&ring.y<425);
  weather.tick(.02,true);
  assert.ok(!layer.visible);
  weather.show('campus-map','clear','day');
  weather.tick(.02);
  assert.equal(drop.visible,false);
  assert.ok(shots.some(p=>p.key.endsWith(':wing')&&p.node.visible));
  weather.show('campus-map','clear','night');
  weather.tick(.02);
  assert.ok(shots.some(p=>p.key.endsWith(':light')&&p.node.visible));
  const peak=shots.length;
  weather.show('campus-map','rain','day');
  weather.tick(.02);
  assert.equal(shots.length,peak);
  stage.native.reducedMotion=true;
  weather.tick(.02);
  assert.equal(layer.visible,false);
  weather.destroy();
  assert.ok(shots.every(p=>p.dead));
  assert.ok(layer.closed);
});
