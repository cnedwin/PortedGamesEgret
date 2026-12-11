import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';

const { createScrollWorld } = await import('../src/world.mjs');
const world = createScrollWorld();
const meshes = [];
world.scene.traverse(node => { if (node.geometry) meshes.push(node); });

test('the water gate keeps a clear vaulted opening and a single static masonry batch', () => {
  const gates = meshes.filter(node => node.name === 'Shuitingmen barrel vault');
  assert.equal(gates.length,1);
  const gate = gates[0].geometry;
  const p = gate.getAttribute('position').data;
  assert.ok(p.every(Number.isFinite));
  assert.ok(gate.index.data.length / 3 < 30000, 'keep the complete gate below 30k triangles');
  assert.ok(p.length / 3 < 65536, 'retain 16-bit indices');
  const heights = [];
  for (let i=0;i<p.length;i+=3) {
    const [x,y,z] = p.subarray(i,i+3);
    if (z < .82 || z > 1.15 || y < .2) continue;
    if (Math.abs(x) < .5) assert.ok(y > 1.55, 'leave the centre of the vault open');
    if (Math.abs(x) < .06) heights.push(y);
  }
  assert.ok(heights.some(h=>h>1.82 && h<1.96), 'the keystone frames a full-height opening');
});

test('neighbouring masonry courses break joints and fold around the exposed east corner', () => {
  const gate = meshes.find(node => node.name === 'Shuitingmen barrel vault').geometry;
  const p = gate.getAttribute('position').data;
  const rows = new Map();
  const east = new Set();
  for (let i=0;i<p.length;i+=3) {
    const [x,y,z] = p.subarray(i,i+3);
    if (y < .2 || y > 1.78) continue;
    if (x > 2.413 && z > -.8 && z < .8) east.add(z.toFixed(2));
    if (x < -5 || x > -1.2 || z < .85 || z > .98) continue;
    const k = y.toFixed(2);
    if (!rows.has(k)) rows.set(k, new Set());
    rows.get(k).add(x.toFixed(2));
  }
  const courses = [...rows.values()].filter(row => row.size > 10);
  assert.ok(courses.length >= 12, 'at least six close-laid courses with recessed mortar');
  assert.ok(east.size >= 12, 'the return wall is coursed up to the landing');
  assert.ok(courses.some((a,i) => courses.slice(i+1).some(b => [...a].every(x=>!b.has(x)))), 'no repeating grid');
});

test('light from the arch, inn windows and quay lanterns shares the existing emissive batch', () => {
  const bright = meshes.filter(node => node.name === 'Light through oiled paper');
  assert.equal(bright.length,1);
  const p = bright[0].geometry.getAttribute('position').data;
  const inside = [], paper = [];
  for (let i=0;i<p.length;i+=3) {
    const [x,y,z] = p.subarray(i,i+3);
    if (Math.abs(x+3.75)<.78 && Math.abs(z+5.8)<.8 && y>1) inside.push(y);
    if (Math.abs(x+3.75)<.44 && Math.abs(z+4.7)<.12 && y>2.5) paper.push(y);
  }
  assert.ok(inside.length && paper.length, 'both a visible passage lamp and the central paper lattice catch the light');
  assert.equal(bright[0].castShadow,false);
});

test('the braided quay rope sags between its two actual attachment points without a step', async () => {
  const { mooringRope } = await import('../src/shuitingmen.mjs');
  const rope = mooringRope();
  const p = rope.getAttribute('position').data;
  const sections=new Map();
  for(let i=0;i<p.length;i+=3) {
    const x=p[i].toFixed(4);
    const heights=sections.get(x) || [];
    heights.push(p[i+1]);
    sections.set(x,heights);
  }
  const centres=[...sections].map(([x,y])=>[Number(x),y.reduce((a,b)=>a+b)/y.length]);
  assert.ok(centres.length>10);
  assert.equal(centres[0][0],0);
  assert.equal(centres.at(-1)[0],1.6);
  assert.ok(centres[0][1]-Math.min(...centres.map(row=>row[1]))>.17);
  for(let i=1;i<centres.length;i++)assert.ok(Math.abs(centres[i][1]-centres[i-1][1])<.06);
  assert.ok(rope.index.data.length/3<=128);
});

test('the carved gallery screen alternates raised borders, diagonal openwork and recessed paper', async () => {
  const { galleryScreen, gatePaper } = await import('../src/shuitingmen.mjs');
  const screen = galleryScreen();
  const p = screen.getAttribute('position').data;
  const depths=new Set(), heights=new Set();
  for(let i=0;i<p.length;i+=3) {
    depths.add(p[i+2].toFixed(3));
    if(Math.abs(p[i])<.31) heights.add(p[i+1].toFixed(3));
  }
  assert.ok(depths.size>=3 && heights.size>7);
  assert.ok(screen.index.data.length/3<245, 'repeat the screen without adding a new mesh');
  const paper=gatePaper();
  const tint=paper.getAttribute('color').data;
  assert.ok(Math.max(...tint)>2*Math.min(...tint), 'light falls off into the frame');
  assert.ok([...p].every(Number.isFinite));
});

test('clerestory and both return walls of the gate transmit light in the same batch', () => {
  const p=meshes.find(node=>node.name==='Light through oiled paper').geometry.getAttribute('position').data;
  let top=0, left=0, right=0;
  for(let i=0;i<p.length;i+=3) {
    const x=p[i]+3.75,y=p[i+1],z=p[i+2]+5.8;
    if(Math.abs(x)<1.3 && y>4.19 && y<4.66 && z>.7 && z<1.06)top++;
    if(y<2.82 || y>3.4 || Math.abs(z)>.9 || Math.abs(x)<1.53 || Math.abs(x)>1.59)continue;
    if(x<0)left++; else right++;
  }
  assert.ok(top>=24 && left>=24 && right>=24);
});

test('both door lamps sit beneath the tower lintel, clear of the steps and the route', () => {
  const p=meshes.find(node=>node.name==='Light through oiled paper').geometry.getAttribute('position').data;
  const sides=new Set();
  for(let i=0;i<p.length;i+=3) {
    const x=p[i]+.45,y=p[i+1],z=p[i+2]+14;
    if(z<1.28 || z>1.59 || y<.34 || y>.88) continue;
    assert.ok(Math.abs(x)>.286 && Math.abs(x)<.566);
    sides.add(Math.sign(x));
  }
  assert.equal(sides.size,2);
});

test('the ceramic ridge guardian has a buried foot and a lifted snout', async () => {
  const { ridgeGuardian } = await import('../src/shuitingmen.mjs');
  const p = ridgeGuardian().getAttribute('position').data;
  const base = [], snout = [];
  for(let i=0;i<p.length;i+=3) {
    if(p[i+1]<-.087) base.push(p[i]);
    if(p[i]>.14) snout.push(p[i+1]);
  }
  assert.ok(Math.max(...base)-Math.min(...base)>.14, 'a broad foot beds into the curved roof');
  assert.ok(Math.min(...snout)>.04);
});
