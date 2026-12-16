// SPDX-License-Identifier: Apache-2.0
// node test/perf/gpu-bench.mjs --out /tmp/lantern-gpu [--engine /path/to/EgretEngine] [--run]
// Build an offline diagnostic. The game and its normal import map never load this page.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, existsSync, realpathSync } from 'node:fs';
import { dirname, resolve, relative, isAbsolute } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { createBonesRig } from '../../src/bones-runtime/egret-bones.mjs';
import { parseAtlas } from '../../src/bones-runtime/motionforge/atlas.mjs';

const { values } = parseArgs({options: {out:{type:'string'}, engine:{type:'string'}, run:{type:'boolean'}}});
if (!values.out) throw Error('Supply a private directory with --out');
const game = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const out = resolve(values.out);
mkdirSync(out, { recursive:true });
const rel = relative(realpathSync(resolve(game,'..')),realpathSync(out));
if (!isAbsolute(rel) && !rel.startsWith('..')) throw Error('Keep this diagnostic outside the game repository');
const engine = values.engine && realpathSync(values.engine);
if (engine) {
  const inside = relative(engine,realpathSync(out));
  if (!isAbsolute(inside) && !inside.startsWith('..')) throw Error('Keep diagnostic outputs outside the engine');
}
const read = file => readFileSync(resolve(game, file));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const asset = ext => 'assets/files/wukong.' + ext;
const files = [...['atlas','png','json'].map(asset),'src/bones-runtime/egret-bones.mjs',
  ...['pose','atlas'].map(name => 'src/bones-runtime/motionforge/'+ name + '.mjs'),
  'test/perf/gpu-runtime.mjs','test/perf/gpu-bench.mjs'];
const engineFiles = engine ? ['egret-bones.mjs', 'motionforge/pose.mjs', 'motionforge/atlas.mjs']
  .map(name=>'Wing/public/runtime/'+name) : [];
const fingerprints = () => Object.fromEntries([
  ...files.map(file=>[file,sha(read(file))]),
  ...engineFiles.map(file=>[file,sha(readFileSync(resolve(engine,file)))])
]);
const sources = fingerprints();
const json = JSON.parse(read(asset('json')));
const atlas = parseAtlas(read(asset('atlas')).toString('utf8'));
const rig = createBonesRig(json, atlas);
// The original game evaluator remains the CPU oracle in both modes. When
// supplied, the engine must provide the binding. Never fall back silently.
const renderer = engine && (await import(pathToFileURL(resolve(engine,engineFiles[0])).href))
  .createBonesRig(json,atlas);
const renderOptions = {regionBindings:true};
const bound = renderer?.renderPose({},renderOptions);
if(bound) {
  assert.equal(renderer.hasWeightedMeshes,false);
  assert.equal(bound.draws.length,rig.slots.length);
  assert.ok(bound.draws.every(draw=>draw.binding),'This engine does not offer single-bone region bindings');
}
const animation = 'run', duration = rig.animations.find(clip => clip.name === animation).duration;
const actors = 100, frames = 12, width = 960, height = 540;
const vertices = rig.slots.length * 4, bones = rig.bones.length;
assert.deepEqual([bones, vertices, atlas.pages.length, atlas.pages[0].pma],[25,96,1,false]);
assert.ok(vertices * actors <= 65536);
const local = new Float32Array(vertices * 2), uv = new Float32Array(vertices * 2);
const boneIds = new Uint16Array(vertices), indices = new Uint16Array(vertices / 4 * 6);
const skin = json.skins.find(skin => skin.name === rig.initialSkin);
const setup = rig.pose();
assert.equal(setup.draws.length, rig.slots.length);
// Each region is bound to one bone. Resolve the trimmed local rectangle using
// the attachment transform before projecting it with any animated matrix.
for (const [k, slot] of rig.slots.entries()) {
  const draw = setup.draws[k], part = skin.attachments[slot.name][draw.attachment];
  const region = atlas.regions.find(r => r.name === (part.path ?? part.name ?? draw.attachment));
  assert.equal(draw.type, 'region');
  assert.equal(draw.slot, slot.name);
  assert.equal(draw.vertexCount, 4);
  const bone = rig.bones.findIndex(b => b.name === slot.bone);
  assert.ok(bone >= 0 && region.page === 0);
  if (bound) {
    const d=bound.draws[k];
    assert.equal(d.slot,draw.slot);
    const {influences,uvs,triangles}=d.binding.buffers();
    assert.deepEqual(uvs,draw.uvs);
    assert.deepEqual(triangles,draw.triangles);
    assert.equal(influences.length,64);
    // Repack the unchanged one-joint coordinates for the three-texel WebGL2 shader.
    for (let i=0;i<4;i++) {
      const v=4*k+i, t=16*i;
      assert.equal(influences[t+2],1);
      assert.equal(influences[t+3],bone);
      assert.ok(influences.subarray(t+4,t+16).every(value=>value===0));
      local[2*v]=influences[t];
      local[2*v+1]=influences[t+1];
      boneIds[v]=influences[t+3];
    }
    uv.set(uvs,k*8);
    indices.set(triangles.map(v=>4*k+v),k*6);
    continue;
  }
  const sx = part.width / region.originalWidth, sy = part.height / region.originalHeight;
  const left = -part.width/2 + sx * region.offsetX, low = -part.height/2 + sy * region.offsetY;
  const right = left + region.width * sx, high = low + region.height * sy;
  const angle = (part.rotation ?? 0) * Math.PI / 180;
  const c = Math.cos(angle), s = Math.sin(angle);
  for (let i=0;i<4;i++) {
    const x = (i<2 ? left : right) * (part.scaleX ?? 1);
    const y = (i===1 || i===2 ? high : low) * (part.scaleY ?? 1);
    const v = 4*k+i;
    local[2*v] = x*c-y*s+(part.x ?? 0);
    local[2*v+1] = x*s+y*c+(part.y ?? 0);
    boneIds[v] = bone;
  }
  uv.set(draw.uvs,8*k);
  indices.set(draw.triangles.map(v=>4*k+v),6*k);
}
const palettes = new Float32Array(frames * actors * bones * 6);
let maxPoseError = 0;
const phases = Array.from({length:actors}, (_,i)=>((37*i)%actors)/actors);
assert.equal(new Set(phases).size,actors);
for (let f=0;f<frames;f++) {
  for (let i=0;i<actors;i++) {
    const phase=(phases[i]+f/frames)%1;
    const options={ animation, time:phase*duration,
      x:60+(i%10)*(width-120)/9, y:108+Math.floor(i/10)*46,
      scaleX:i%2 ? -.68 : .68, scaleY:-.68 };
    const pose=rig.pose(options);
    const rendered=renderer?.renderPose(options,renderOptions);
    if (rendered) {
      assert.deepEqual(rendered.bones,pose.bones);
      assert.equal(rendered.draws.length,pose.draws.length);
      for (const [j,d] of rendered.draws.entries()) {
        assert.equal(d.binding,bound.draws[j].binding);
        assert.deepEqual(d.positions,pose.draws[j].positions);
      }
    }
    assert.equal(pose.draws.length,setup.draws.length);
    const base=(f*actors+i)*bones*6;
    for (const [b,m] of (rendered??pose).bones.entries()) {
      assert.equal(m.name,rig.bones[b].name);
      palettes.set([m.a,m.b,m.c,m.d,m.worldX,m.worldY],base+b*6);
    }
    for (const [slot,draw] of pose.draws.entries()) {
      const reference=setup.draws[slot];
      assert.equal(draw.slot,reference.slot);
      assert.equal(draw.attachment,reference.attachment);
      assert.equal(draw.blend,'normal');
      assert.equal(draw.page,0);
      assert.deepEqual(draw.uvs,reference.uvs);
      assert.deepEqual(draw.triangles,reference.triangles);
      assert.deepEqual(draw.color,[1,1,1,1]);
      for (let k=0;k<4;k++) {
        const v=4*slot+k, x=local[2*v], y=local[2*v+1], o=base+6*boneIds[v];
        const px=Math.fround(palettes[o]*x+palettes[o+1]*y+palettes[o+4]);
        const py=Math.fround(palettes[o+2]*x+palettes[o+3]*y+palettes[o+5]);
        maxPoseError=Math.max(maxPoseError,Math.abs(px-draw.positions[2*k]),Math.abs(py-draw.positions[2*k+1]));
      }
    }
  }
}
assert.ok(maxPoseError<.001,'single-bone projection disagrees with Egret Bones');
assert.equal(new Uint8Array(new Uint16Array([1]).buffer)[0],1);
const bytes = array => Buffer.from(array.buffer,array.byteOffset,array.byteLength);
const inputs={ actors, frames, width, height, animation, duration, phases, bones, vertices, slots:rig.slots.length,
  atlasWidth:atlas.pages[0].width, atlasHeight:atlas.pages[0].height, maxPoseError,
  bindings:bound?'engine-region-bindings':'game-atlas-regions',
  engineBindings:bound ? new Set(bound.draws.map(d=>d.binding)).size : 0,
  staticSha256:sha(Buffer.concat([local,uv,boneIds,indices].map(bytes))),
  matricesSha256:sha(bytes(palettes)),sources };
const data={inputs,local:[...local],uv:[...uv],boneIds:[...boneIds],indices:[...indices],
  palette:bytes(palettes).toString('base64'), image:read(asset('png')).toString('base64')};
const js=read('test/perf/gpu-runtime.mjs');
const html='<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
  '<title>Wukong · WebGL2 skinning diagnostic</title><link rel="icon" href="data:,">'+
  '<style>body{margin:0;background:#231a18;color:#ffe6bf;font:14px system-ui}p{margin:10px}canvas{display:block;width:min(100vw,150vh);margin:auto}</style>'+
  '<p id="status">Wukong · 100 actors · WebGL2 · Ready</p><canvas id="stage"></canvas>'+
  '<script type="application/json" id="fixture">'+JSON.stringify(data)+'</script><script src="./gpu.js"></script>\n';
assert.deepEqual(sources,fingerprints());
if (existsSync(resolve(out,'index.html')) && !readFileSync(resolve(out,'index.html'),'utf8').includes('Wukong · WebGL2 skinning diagnostic'))
  throw Error('Use a dedicated output directory');
const write=(name,body)=>writeFileSync(resolve(out,name),body);
write('index.html',html);
write('gpu.js',js);
write('gpu-build.json', JSON.stringify({...inputs,html:sha(html),js:sha(js)},null,2)+'\n');
console.log({out,html:sha(html),gpu:sha(js),maxPoseError});
if (values.run) {
  const { chromium }=await import('playwright');
  const { serve }=await import('../../../tools/lib/browser.mjs');
  const server=await serve({root:out});
  let browser;
  try {
    browser=await chromium.launch({channel:process.env.GPU_BROWSER ?? 'msedge',headless:true});
    const page=await browser.newPage();
    const problems=[];
    page.on('pageerror', err=>problems.push(err.message));
    await page.goto(server.url);
    const result=await page.evaluate(()=>globalThis.runGpu());
    write('gpu-desktop.json',JSON.stringify({browser:browser.version(),problems,result},null,2)+'\n');
    console.log(result.renderer,result.wallMs,result.summary,result.comparison);
    assert.deepEqual(problems,[]);
    assert.equal(result.ok,true,JSON.stringify(result.error));
    await page.close();
  } finally {
    try { await browser?.close(); } finally { await server.close(); }
  }
}
