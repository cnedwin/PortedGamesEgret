import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
import {SECTS} from '../src/data/sects.mjs';
import {brocade} from '../src/view/figure-silk.mjs';
register('../tools/egret-resolve.mjs',import.meta.url);
const {createFigure}=await import('../src/view/figure.mjs');

function advance(f,n=20) {
  for(let i=0;i<n;i++)f.update(1/30);
  f.node.updateWorldMatrices();
}
function props(f) {
  const list=[];
  f.node.traverse(n=>{if(n.geometry&&n!==f.mesh)list.push(n)});
  return list;
}

test('each school has a separate embroidery chart inside the garment quadrant',()=>{
  const charts=new Set();
  for(const {id} of SECTS){
    const uv=brocade(id);
    for(const p of [0,1])assert.ok(uv(p,p).every(k=>k>.5&&k<1));
    charts.add(uv(0,0).join());
  }
  assert.equal(charts.size,12);
});

test('daily gestures stow equipment, skip redundant restarts and return the hands to idle',()=>{
  const f=createFigure({school:'emei',female:true,weapon:'sword'});
  const grip=f.bones.find(b=>b.name==='grip');
  for(const name of ['pray','talk','carry','sweeping','bow']){
    f.play(name);
    advance(f);
    assert.equal(f.action,name);
    assert.ok(grip.scale[0]<.01);
    assert.equal(props(f).length,Number(name==='sweeping'||name==='carry'));
    if(name!=='bow'){
      const at=f.time;
      f.play(name);
      assert.equal(f.time,at);
      f.play('idle');
    }
    advance(f,40);
    assert.equal(f.action,'idle');
    assert.equal(grip.scale[0],1);
    assert.equal(props(f).length,0);
  }
});

test('sweeping shares the broom mesh and tracks ground height through the stroke',()=>{
  const actors=[createFigure({school:'shaolin'}),createFigure({school:'emei',female:true})];
  let broom;
  for(const f of actors){
    f.play('sweeping');
    advance(f);
    for(let i=0;i<78;i++){
      advance(f,1);
      const [prop]=props(f);
      broom??=prop.geometry;
      assert.strictEqual(prop.geometry,broom);
      const m=prop.matrixWorld;
      assert.ok(Math.abs(m[13]-.907*m[5]-.031*f.height)<.006);
    }
  }
});
