// Compare game recordings. The pure evaluator and GPU probes have separate protocols.
import {strict as assert} from 'node:assert';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
function stats(values) {
  const v = [...values].sort((a,b) => a-b);
  assert(v.length && v.every(n => Number.isFinite(n) && n >= 0), 'invalid timing or count');
  const q = p => v[Math.ceil(p * v.length)-1];
  return {n:v.length,mean:v.reduce((a,b)=>a+b,0)/v.length,p50:q(.5),p95:q(.95),p99:q(.99)};
}
const spans = ['demo.bones.advance','engine.frame.cpu','engine.frame.capture',
  'engine.webgl2.prepare.geometry','engine.webgl2.prepare.pack','engine.webgl2.upload',
  'engine.webgl2.draw','engine.webgl2.submit'];
function verify({protocol,fixedDt,status,geometry:g,rows}) {
  assert.equal(protocol,'lantern-dense-bones/1');
  assert.equal(fixedDt,1/60);
  assert(status.done && !status.failed && status.mode==='native-on');
  assert.deepEqual(status.issues,[]);
  assert.equal(rows.length,548);
  const dense = rows.filter(r => r.age >= 1 && r.age < 6.5);
  assert.equal(dense.length,330);
  const trace = dense.map((r,i) => {
    assert(Math.abs(r.age - (1+i/60)) < 1e-7, 'age gap');
    assert(r.stage==='act1' && r.playing && !r.paused && r.casts===1);
    assert.equal(r.randomState,734);
    assert(Number.isInteger(r.ruleDigest));
    assert([r.clones,r.out,r.shown,r.carried,r.made,r.posedClones+r.cachedClones].every(n=>n===100));
    if(g.liveClones) assert.equal(r.cachedClones,0);
    assert(Number.isFinite(r.rafMs) && r.rafMs>0);
    assert(!!r.render !== !!r.backpressure, 'missing or ambiguous Host admission');
    if (r.render) assert.deepEqual([r.render.width,r.render.height],g.canvasBacking);
    return [r.actTime,r.age,r.hero,r.camera,r.cloneRange,r.ruleDigest,r.randomState,r.actState];
  });
  // Safari changes the CSS origin with the safe area. The rendered extents must stay fixed.
  const control = [g.backend,g.blend,g.viewport,g.dpr,g.canvasCss.slice(2),g.canvasBacking];
  return {dense,control,live:g.liveClones,trace:hash(trace)};
}
export function compare(runs) {
  assert(runs.length>=2);
  const results = runs.map(verify);
  const {control,trace,live} = results[0];
  for(const item of results) {
    assert.deepEqual(item.control,control,'render geometry changed');
    assert.equal(item.live,live,'separate atlas and live runs');
    assert.equal(item.trace,trace,'simulation diverged');
  }
  const common = results[0].dense.map((_,i)=>i).filter(i=>results.every(r=>r.dense[i].render));
  assert(common.length,'no common submissions');
  const samples = results.map(({dense})=>{
    const rows = common.map(i=>dense[i]);
    const submitted = dense.filter(r=>r.render).length;
    const elapsed = dense.reduce((s,r)=>s+r.rafMs,0);
    const stages = Object.fromEntries(spans.map(name=>[name,stats(rows.map(r=>r.spans[name]?.[1]))]));
    return {submitted,skipped:dense.length-submitted,raf:stats(dense.map(r=>r.rafMs)),
      updateHz:dense.length*1000/elapsed,submitHz:submitted*1000/elapsed,
      // Only CPU work for admitted frames. Nested spans must not be summed.
      stages,bytes:stats(rows.map(r=>r.render.vertexBytes)),draws:stats(rows.map(r=>r.render.drawCalls)),
      hostTrace:hash(rows.map(r=>[r.render.commands,r.render.drawCalls,r.render.vertexBytes,r.render.uniformBytes]))};
  });
  return {control,trace,live,common:common.length,identicalWork:samples.every(r=>r.hostTrace===samples[0].hostTrace),samples};
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(compare(process.argv.slice(2).map(file=>JSON.parse(readFileSync(file,'utf8')))),null,2));
}
