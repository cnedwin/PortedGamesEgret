// An atlas or mesh revision may change the target checksum without changing the rig.
// Refuse skeleton changes. Those require a new motion import, not an index refresh.
import { readFileSync as read, writeFileSync as write } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
const sha = b => createHash('sha256').update(b).digest('hex');
const edits = [];
for (const id of ['yulin','tiger','archer','vanguard','plume']) {
  const base = JSON.parse(read('assets/motion/'+id+'.json'));
  const models = ['low','mid','high'].map(tier => read('assets/characters/'+id+'-'+tier+'.glb'));
  for (const buf of models) {
    const {nodes} = JSON.parse(buf.subarray(20,20+buf.readUInt32LE(12)));
    for (const name of base.bones) {
      const found = nodes.filter(n => n.name === name);
      assert.equal(found.length,1,id+' '+name);
      const a = found[0].rotation ?? [0,0,0,1], b = base.rest[name];
      const cos = a.reduce((sum,x,i) => sum+x*b[i],0)/(Math.hypot(...a)*Math.hypot(...b));
      assert(Math.abs(cos)>0.99999,id+' rest pose changed at '+name);
    }
    for (const lib of ['independent','stylized','reaction-art']) {
      const path = 'assets/motion/'+lib+'/'+id+'.json';
      const raw=read(path,'utf8'), index=JSON.parse(raw);
      assert.deepEqual(index.bones,base.bones);
      assert.deepEqual(index.rest,base.rest);
      if (index.source.pelvisRest) assert.deepEqual(index.source.pelvisRest, nodes.find(n=>n.name==='pelvis').translation??[0,0,0]);
      if (buf !== models[0]) continue;
      const hash = sha(buf);
      if (index.source.targetSha256 === hash) continue;
      const replacement = raw.replace(/("targetSha256"\s*:\s*")[a-f0-9]{64}/,(_,prefix) => prefix+hash);
      index.source.targetSha256=hash;
      assert.deepEqual(JSON.parse(replacement),index);
      edits.push([path,replacement]);
    }
  }
}
if (process.argv.includes('--check')) assert(!edits.length,'Stale motion bindings. Run node tools/sync-actor-motion.mjs');
else for (const [path,data] of edits) write(path,data);
console.log(edits.length+' motion indexes refreshed');
