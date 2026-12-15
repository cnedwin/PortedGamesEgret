import {test} from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';
import {TOWER_KINDS} from '../src/sim/data.mjs';
import {createWorld} from '../src/sim/world.mjs';
import {towerSocket} from '../src/river/towers.mjs';

const {Scene3D,disposeSubtree3D}=await import('@egret/engine/world3d');
const {createDaylight}=await import('../src/river/light.mjs');
const {createActors}=await import('../src/river/actors.mjs');

function stage() {
  const scene=new Scene3D(),world=createWorld(13,'normal',{mode:'campaign',chapter:0});
  const district={ways:world.ways,gates:[],center:{x:185,y:125,angle:0},berths:[],lamps:[],smoke:[],contacts:[]};
  const actors=createActors(scene,createDaylight(scene,1024),district,true);
  const group=name=>scene.children.find(n=>n.name==='People and traffic · '+name);
  const frame=(t,events=[],quiet=false,angle=.14)=>actors(world,t,angle,-5,.033,events,quiet);
  return {scene,world,group,frame};
}

test('all twelve tower silhouettes grow within their plots and meet their effect origins',()=>{
  const {world,scene,group,frame}=stage();
  try {
    world.towers=world.plots.map(([x,y],i)=>({
      kind:TOWER_KINDS[i%4],level:Math.floor(i/4),plot:i,x,y,angle:.34
    }));
    const before=JSON.stringify(world);
    frame(1);
    const footprints=new Set(),lastHeight={};
    for(const {kind,level} of world.towers) {
      const {height,reach}=towerSocket(kind,level);
      const suffix=level||'',crown=group(kind+suffix);
      const base={crossbow:'hall',trebuchet:'fort'}[kind];
      const parts=base?[group(base+suffix),crown]:[crown];
      let top=0,triangles=0,nearest=Infinity;
      const profile=new Array(16).fill(0);
      for(const part of parts) {
        assert.ok(part.castShadow && part.visible);
        const mesh=part.geometry,points=mesh.getAttribute('position').data;
        triangles+=mesh.index.data.length/3;
        assert.ok(mesh.index.data.every(i=>i<mesh.vertexCount));
        for(const a of mesh.attributes.values())assert.ok(a.data.every(Number.isFinite));
        for(let i=0;i<points.length;i+=3) {
          const x=points[i],y=points[i+1],z=points[i+2];
          const radius=Math.hypot(x,z);
          assert.ok(radius<23 && y>=2,kind+' extends beyond plot');
          top=Math.max(top,y);
          profile[Math.floor(y/4)]=Math.max(profile[Math.floor(y/4)],Math.round(radius));
          if(part===crown)nearest=Math.min(nearest,Math.hypot(x-reach,y-height,z));
        }
      }
      assert.ok(nearest<=8.1,kind+' origin outside crown');
      assert.ok(top>(lastHeight[kind]??0));
      lastHeight[kind]=top;
      assert.ok(triangles<1250);
      footprints.add(profile.join());
    }
    assert.equal(footprints.size,12);
    assert.equal(JSON.stringify(world),before);
    const gong=group('gong');
    for(const angle of [.14,Math.PI/2]) {
      frame(2,[],false,angle);
      const m=gong.instanceMatrices;
      assert.ok(m[8]*Math.sin(angle)+m[10]*Math.cos(angle)>.9,'gong faces camera');
    }
  } finally {disposeSubtree3D(scene);}
});

test('only the moving crowns turn and respond to simulation time, replacement and reduced motion',()=>{
  const {world,scene,group,frame}=stage();
  try {
    const fixed=['hall','fort'];
    for(const [i,kind] of ['crossbow','trebuchet'].entries()) {
      const [x,y]=world.plots[i];
      world.towers[i]={kind,plot:i,x,y,level:0,angle:.37};
    }
    frame(0);
    const nodes=scene.numChildren;
    const bases=fixed.map(k=>group(k).instanceVersion);
    const positions=()=>world.towers.slice(0,2).map(t=>group(t.kind).instanceMatrices.slice(12,15));
    const rest=positions();
    for(const tower of world.towers.slice(0,2))tower.angle=1.3;
    frame(.1,[{type:'shot',from:0},{type:'shot',from:1}]);
    world.time+=.062;
    frame(.2);
    const movement=positions();
    assert.notEqual(movement[0][2],rest[0][2]);
    assert.ok(movement[1][1]>0);
    frame(3);
    assert.deepEqual(positions(),movement,'paused simulation holds the pose');
    frame(4,[],true);
    assert.deepEqual(positions(),rest);
    world.towers[0]={...world.towers[0]};
    frame(5);
    assert.deepEqual(positions()[0],rest[0]);
    assert.deepEqual(positions()[1],movement[1]);
    world.time+=.36;
    frame(5.01);
    assert.deepEqual(positions(),rest);
    assert.deepEqual(fixed.map(k=>group(k).instanceVersion),bases);
    assert.equal(scene.numChildren,nodes);
    world.towers[0]=null;
    frame(6);
    assert.ok(!group('hall').visible && !group('crossbow').visible);
  } finally {disposeSubtree3D(scene);}
});
