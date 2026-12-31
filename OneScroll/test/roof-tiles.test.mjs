import test from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';

test('a continuous tiled hip has no open joints between the four slopes or side skirts', async () => {
  const { tiledRoof } = await import('../src/roof-tiles.mjs');
  const geom = tiledRoof(4.75, 3.06, .71);
  const p = geom.getAttribute('position').data;
  const index = geom.index.data;
  assert.ok(p.every(Number.isFinite));
  assert.ok(index.length/3 < 5600, 'the watchtower roof has a mobile triangle budget');
  const edges = new Map();
  for (let i=0;i<index.length;i+=3) {
    for (let j=0;j<3;j++) {
      const a=index[i+j], b=index[i+(j+1)%3];
      assert.notEqual(a,b);
      const key=Math.min(a,b)+':'+Math.max(a,b);
      edges.set(key,(edges.get(key)??0)+1);
    }
  }
  assert.ok([...edges.values()].every(count=>count===2), 'even the underside is closed');
  assert.ok(geom.getAttribute('color').data.some(value=>value>1));
});

test('rounded tile courses follow eight lifted corners on each pagoda level', async () => {
  const { pagodaEaves } = await import('../src/roof-tiles.mjs');
  const geometry = pagodaEaves(2.96,false);
  const p = geometry.getAttribute('position').data;
  let corners = 0;
  for(let i=0;i<p.length;i+=3) {
    if(Math.hypot(p[i],p[i+2])>1.47 && p[i+1]>.061) corners++;
  }
  assert.equal(corners,8);
  assert.ok(geometry.index.data.length/3 < 1500);
});

test('the projecting trim stays at the height of each pagoda eave, including the spire', async () => {
  const { pagodaTrim } = await import('../src/shuitingmen.mjs');
  for (let floor=0;floor<5;floor++) {
    const width=2.96-.36*floor;
    const p=pagodaTrim(width,floor===4).getAttribute('position').data;
    assert.ok(p.every(Number.isFinite));
    let tips=0;
    for (let i=0;i<p.length;i+=3) {
      if (Math.hypot(p[i],p[i+2])>width*.509 && Math.abs(p[i+1]-(.041*width+.003))<1e-6) tips++;
    }
    assert.equal(tips,16,'both ends of all eight lips extend past the roof');
  }
});
