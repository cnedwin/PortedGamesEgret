import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
// SHA-256 of the uncompressed Wu Zu after closing the hair seam behind the
// right ear with two triangles. Covers every image, vertex,
// joint, weight and face index without storing a second character asset.
const original='b0f7d6549bc9ca48e64f9460e61532c93b7fdd00a45ef89b82e96a8d83fcbbac';

test('the shipped warrior restores exactly with the built-in Egret decoder',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'liubo-hero-'));
  try{
    const path=join(root,'assets/wuzu.glb'), restored=join(dir,'restored.glb');
    const source=await readFile(path);
    const report=JSON.parse(execFileSync(process.execPath,[
      join(root,'tools/compact-hero.mjs'),'--restore',path,restored
    ],{encoding:'utf8'}));
    const bytes=await readFile(restored);
    assert.equal(digest(bytes),original);
    assert.equal(report.encodedSha256,digest(source),'decoding must leave the packed bytes intact');
    assert.ok(source.length<bytes.length);
  }finally{
    await rm(dir,{recursive:true,force:true});
  }
});
