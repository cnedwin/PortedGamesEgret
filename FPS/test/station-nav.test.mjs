import assert from 'node:assert/strict';
import {test} from 'node:test';
import {BOUNDS, CELL, GRID, WALKABLE, createWalkMesh} from '../src/level.mjs';

test('navigation matches every original grid cell and every boundary, without internal seams',()=>{
  const {positions:p,indices:t}=createWalkMesh();
  const vertices=[];
  for(let i=0;i<p.length;i+=3)
    vertices.push([(p[i]-BOUNDS.minX)/CELL,(p[i+2]-BOUNDS.minZ)/CELL]);
  const expected=new Set(), edges=new Map();
  const free=(x,z)=>x>=0&&z>=0&&x<GRID.cols&&z<GRID.rows&&WALKABLE[z*GRID.cols+x];
  const key=(a,b)=>a<b?a+'-'+b:b+'-'+a;
  let cells=0, area=0;
  for(let z=0;z<GRID.rows;z++)for(let x=0;x<GRID.cols;x++)if(free(x,z)){
    cells++;
    if(!free(x-1,z))expected.add(key([x,z],[x,z+1]));
    if(!free(x+1,z))expected.add(key([x+1,z],[x+1,z+1]));
    if(!free(x,z-1))expected.add(key([x,z],[x+1,z]));
    if(!free(x,z+1))expected.add(key([x,z+1],[x+1,z+1]));
  }
  for(let i=0;i<t.length;i+=3){
    const tri=t.slice(i,i+3).map(k=>vertices[k]), [[ax,az],[bx,bz],[cx,cz]]=tri;
    const cross=(bz-az)*(cx-ax)-(bx-ax)*(cz-az);
    assert.ok(cross>0);
    area+=cross/2;
    for(let x=Math.min(ax,bx,cx)|0;x<Math.max(ax,bx,cx);x++)
      for(let z=Math.min(az,bz,cz)|0;z<Math.max(az,bz,cz);z++)
        assert.ok(free(x,z),'a merged tile covered an obstacle');
    for(let j=0;j<3;j++){
      const a=t[i+j], b=t[i+(j+1)%3], id=key(a,b);
      const [x,z]=vertices[a],[u,v]=vertices[b];
      assert.ok(Math.hypot(u-x,v-z)>=1);
      const edge=edges.get(id);
      if(edge){assert.deepEqual(edge,[b,a]);edges.set(id,[]);}
      else edges.set(id,[a,b]);
    }
  }
  const actual=new Set();
  for(const [a,b] of edges.values())if(a!==undefined){
    const [x,z]=vertices[a],[u,v]=vertices[b];
    assert.ok(x===u||z===v);
    const dx=Math.sign(u-x),dz=Math.sign(v-z);
    for(let i=x,j=z;i!==u||j!==v;i+=dx,j+=dz)actual.add(key([i,j],[i+dx,j+dz]));
  }
  assert.equal(area,cells);
  assert.deepEqual(actual,expected);
  assert.ok(t.length/3<cells);
});
