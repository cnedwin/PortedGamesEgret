import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
import {SECTS} from '../src/data/sects.mjs';

register('../tools/egret-resolve.mjs',import.meta.url);
const {createFigure} = await import('../src/view/figure.mjs');
const {AnimationMixer3D} = await import('@egret/engine/world3d');
const {clipOf} = await import('../src/view/figure-motion.mjs');

test('swords share a curved casting that keeps both tips and the painted low guard', async () => {
  const {weaponDetails} = await import('../src/view/figure-details.mjs');
  const {checkSdfGeometry3D} = await import('@egret/engine/world3d');
  const guard = (trim,low) => weaponDetails('sword',{trim},low)[2][0];
  const mesh = guard(0xad7634,false);
  assert.equal(mesh,guard(0xffce53,false));
  assert.notEqual(mesh,guard(0xad7634,true));
  assert.deepEqual(checkSdfGeometry3D(mesh).thin,[]);
  assert.ok(mesh.index.data.length / 3 <= 128);
  const [left,, ,right,top] = mesh.boundingBox;
  assert.ok(left < -.1 && right > .1 && top > .03);
});

test('twelve schools share one costume atlas and a single skinned draw per figure',()=>{
  const counts={low:0,high:0};
  let material;
  for(const {id,leader} of SECTS) for(const rank of [1,5]) for(const quality of ['low','high']){
    const f=createFigure({school:id,rank,quality,age:rank===5?leader.age:24,female:leader.female,
      portraitId:rank===5?'leader-'+id:undefined});
    assert.equal(f.node.children.length,1);
    assert.equal(f.bones.length,14);
    material ??= f.mesh.material;
    assert.strictEqual(f.mesh.material,material);
    const geometry=f.mesh.geometry;
    const uv=geometry.getAttribute('uv').data;
    assert.equal(uv.length*3,geometry.getAttribute('position').data.length*2);
    assert.ok(uv.every(x=>x>=0&&x<=1));
    assert.ok(geometry.getAttribute('normal').data.every(Number.isFinite));
    counts[quality]+=geometry.index.data.length/3;
  }
  // Old geometry for this roster had ~98k low and ~111k high triangles.
  assert.ok(counts.low<98000 && counts.high<117000,JSON.stringify(counts));
  assert.equal(material.map.source.data.length,256*256*4);
  assert.equal(material.metallicRoughnessMap.source.data.length,256*256*4);
  assert.equal(material.map.colorSpace,'srgb');
  assert.equal(material.metallicRoughnessMap.colorSpace,'linear');
});

test('on every step a shoe touches the ground, running has a flight phase',()=>{
  for(const name of ['walk','run']){
    const f=createFigure({school:'huashan'});
    const mixer=new AnimationMixer3D(f.node);
    const clip=clipOf(name), action=mixer.clipAction(clip).play();
    const knees=f.bones.filter(b=>b.name.startsWith('knee'));
    const ground=[];
    for(let i=0;i<80;i++){
      action.time=i*clip.duration/80;
      mixer.update(0);
      f.node.updateWorldMatrices();
      const contacts=knees.map(({matrixWorld:m})=>{
        let lowest=Infinity;
        for(let j=0;j<9;j++){
          const a=2*Math.PI*j/9;
          const heel=m[13]+m[1]*.046*Math.sin(a)-m[5]*.45+m[9]*(.054+.101*Math.cos(a));
          lowest=Math.min(lowest,heel);
        }
        return lowest;
      });
      ground.push(Math.min(...contacts));
    }
    assert.ok(Math.min(...ground)>-.009,'sole sinks '+Math.min(...ground));
    if(name==='walk') assert.ok(Math.max(...ground)<.009,'floating '+Math.max(...ground));
    else assert.ok(Math.max(...ground)>.035,'no flight');
  }
});
