import test from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';
import { TYPE, POEMS } from '../src/i18n.mjs';
import { buildCourse } from '../src/sim/world.mjs';
import { cuts } from '../src/press/cuts.mjs';
const { platform, typeface, boat, escapement, sealCase, wingCase, trailEdge, shard, folio } = await import('../src/press/die.mjs');
const { makeFolds } = await import('../src/press/fold.mjs');

function verify(g) {
  const points=g.getAttribute('position').data;
  for(const name of ['normal','position','color','uv']){
    assert.ok(g.getAttribute(name).data.every(Number.isFinite), name);
  }
  assert.equal(g.index.data.length%3,0);
  assert.ok(g.index.data.every(i=>i*3<points.length));
  assert.ok(g.index.data.length>0);
  const alt=points.filter((_,i)=>i%3===1);
  return [Math.min(...alt),Math.max(...alt)];
}

test('Every course type and optional seal uses an original raised character',()=>{
  const required=new Set([...TYPE,...POEMS.join('')]);
  for(const letter of required){
    assert.ok(cuts[letter],letter);
    const g=typeface(letter);
    const [base,high]=verify(g);
    assert.ok(base<-.01 && high>=.023 && high<=.025);
    g.dispose();
  }
});

test('All mechanisms keep the playable surface flush and below the contact decal',()=>{
  for(const chapter of [0,1,2]) {
    const course=buildCourse(chapter*4);
    for(const kind of new Set(course.tiles.map(t=>t.kind))){
      const g=platform(kind,chapter);
      const [low,high]=verify(g);
      assert.ok(low<-.16 && high<.055 && high>-.025,kind);
      assert.ok(g.index.data.length/3<5000,kind);
      g.dispose();
    }
  }
  for(const make of [boat,escapement,sealCase,wingCase,trailEdge,shard,folio]){
    const g=make();verify(g);g.dispose();
  }
});

test('Folding paper preserves length and joins every contiguous edge',()=>{
  const list=[], draws=[];
  const batch=(name,geometry,material)=>{list.push({name,geometry,material});return name;};
  const place=(name,x,y,z,w,h,d,color,rotation)=>draws.push({name,x,y,z,w,h,d,rotation:[...rotation]});
  const book=makeFolds(batch,place,{},false,32,2);
  const t={row:10,kind:'bridge',w:4,d:7.4,x:2,y:1.7,z:-81};
  for(const open of [0,.12,.27,.56,.87,.989]){
    draws.length=0;
    assert.equal(book.visible({...t,open}),false);
    assert.equal(draws.length,8);
    let prevZ=t.z+t.d/2,prevY=t.y,length=0;
    for(const leaf of draws){
      const angle=2*Math.asin(leaf.rotation[0]);
      const dz=Math.cos(angle)*leaf.d/2,dy=Math.sin(angle)*leaf.d/2;
      assert.ok(Math.abs(prevZ-leaf.z-dz)<1e-6);
      assert.ok(Math.abs(prevY-leaf.y+dy)<1e-6);
      prevZ=leaf.z-dz;prevY=leaf.y+dy;length+=leaf.d;
    }
    assert.ok(Math.abs(prevY-t.y)<1e-6);
    assert.ok(Math.abs(length-t.d)<1e-6);
  }
  assert.equal(book.visible({...t,open:1}),true);
  for(const b of list){b.geometry.dispose();b.material.dispose?.();}
});

const { compose, sortMesh, cellAt, stepCells, drawCells } = await import('../src/press/composition.mjs');
const { beadMesh, wellMesh } = await import('../src/press/motifs.mjs');

test('A common tray holds three columns of independent sorts in all twelve courses',()=>{
  const kinds=new Set();
  for(let index=0;index<12;index++){
    const {chapter,tiles}=buildCourse(index);
    for(const t of tiles){
      const cells=compose(t,chapter);
      if(t.lane||t.kind==='bridge'){
        assert.equal(cells,null);
        continue;
      }
      kinds.add(t.kind);
      assert.equal(new Set(cells.map(c=>c.x)).size,3);
      assert.ok(cells.length<=11);
      assert.equal(new Set(cells.map(c=>c.glyph)).size,cells.length);
      assert.deepEqual(cells.filter(c=>c.leader).map(c=>c.glyph),[t.glyph]);
      const main=cells.find(c=>c.leader);
      assert.equal(main.x,0);
      for(let i=0;i<cells.length;i++){
        const c=cells[i];
        assert.equal(cellAt(cells,c.x,c.z),c);
        assert.ok(cuts[c.glyph]);
        if(!c.leader)assert.ok(!'山风'.includes(c.glyph));
        if(c.side)assert.ok(c.w<main.w&&c.size<main.size);
        assert.ok(Math.abs(c.x)+c.w*.5<t.w*.5&&Math.abs(c.z)+c.d*.5<t.d*.5);
        let closest=Infinity;
        for(let j=0;j<cells.length;j++){
          if(i===j)continue;
          const b=cells[j];
          closest=Math.min(closest,Math.max(Math.abs(c.x-b.x)-(c.w+b.w)*.5,
            Math.abs(c.z-b.z)-(c.d+b.d)*.5));
        }
        assert.ok(Math.abs(closest-.044)<1e-6);
      }
    }
  }
  for(const kind of kinds){
    const g=platform(kind,0,true);
    const [,top]=verify(g);
    assert.ok(top-.22<-.011);
    assert.ok(g.index.data.length/3<3600);
    g.dispose();
  }
  for(const side of [true,false]){
    const g=sortMesh(side);
    const [base,top]=verify(g);
    assert.ok(top<0&&top>-.015&&base<-.4);
    assert.ok(g.index.data.length/3<=384);
    g.dispose();
  }
});

test('Only the sort underfoot depresses, passes the impression to the next cell, then rebounds',()=>{
  const t={...buildCourse(0).tiles[1],press:.5};
  const cells=compose(t);
  const middle=cells.find(c=>c.leader),right=cells.find(c=>c.x>0);
  const state={x:t.x,z:t.z+middle.z,grounded:true,standing:t.id,speed:8};
  assert.equal(stepCells(cells,.1,t,state,false),middle);
  assert.ok(middle.height<0&&middle.lit);
  assert.ok(cells.every(c=>c===middle||c.height>.1&&!c.lit));
  state.x=t.x+right.x;state.z=t.z+right.z;t.press=0;
  assert.equal(stepCells(cells,.1,t,state,false),right);
  assert.ok(right.height<0&&middle.height>0);
  const snapshot=structuredClone(cells);
  stepCells(cells,0,t,state,false);
  assert.deepEqual(cells,snapshot);
  state.grounded=false;
  for(let i=0;i<12;i++)assert.equal(stepCells(cells,.08,t,state,false),null);
  assert.ok(cells.every(c=>Math.abs(c.height)<1e-6));
  const quiet=compose(t);
  state.grounded=true;
  stepCells(quiet,.06,t,state,true);
  assert.ok(quiet.every(c=>c.height===0));
  const letters=new Map(cells.map(c=>[c.glyph,c.glyph]));
  for(const close of [false,true]){
    const draws=[];
    drawCells(cells,(...args)=>draws.push(args),'main','margin',letters,t,close);
    assert.equal(draws.length,cells.length+cells.filter(c=>close||!c.side).length);
    assert.ok(draws.every(draw=>draw[0]&&draw.slice(1,7).every(Number.isFinite)));
  }
});

test('The jade pendant rotates around its centre and the inkstone scales from its foot',()=>{
  for(const [make,limit,bounds] of [
    [beadMesh,500,[[-.181,.181],[-.24,.24],[-.0995,.0995]]],
    [wellMesh,1000,[[-.5,.5],[0,1],[-.5,.5]]]
  ]){
    const g=make();
    verify(g);
    assert.ok(g.index.data.length/3<=limit);
    for(let axis=0;axis<3;axis++){
      const a=g.getAttribute('position').data.filter((_,i)=>i%3===axis);
      assert.ok(Math.abs(Math.min(...a)-bounds[axis][0])<.001);
      assert.ok(Math.abs(Math.max(...a)-bounds[axis][1])<.001);
    }
    g.dispose();
  }
});
