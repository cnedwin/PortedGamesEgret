import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, serialize, deserialize } from '../src/sim.mjs';
import { HEROINE_IDS } from '../src/data/cast.mjs';
import { stops } from '../src/data/trips.mjs';
import { futureGirl, futureScript } from '../src/story/future.mjs';
import { createMemoryScenes } from '../src/memory-scenes.mjs';
import { tracks } from '../src/data/speech-tracks.mjs';

test('Future scenes, voice tracks and eight-stamp bonus replay from isolated term copies',()=>{
  const db=new Map(), archive=createMemoryScenes(k=>db.get(k),(k,v)=>db.set(k,v));
  for(const girl of HEROINE_IDS){
    const s=newGame(),id='future-'+girl;
    const ordinary=futureScript(s,girl);
    assert.equal(futureGirl(id),girl);
    s.girls[girl].trips=Object.fromEntries(stops.map(key=>[key,{reply:1,day:1,score:0,extra:true}]));
    archive.unlock(id,s);
    const copy=archive.read(id), lines=futureScript(copy,girl);
    assert.ok(lines.length>ordinary.length);
    assert.ok(tracks[lines.find(([op])=>op==='voice')[1]]);
    assert.equal(lines.at(-2)[0],'n');
    assert.equal(lines.at(-3)[1],id);
    copy.girls[girl].aff=95;
    assert.equal(archive.read(id).girls[girl].aff,0);
    assert.equal(deserialize(serialize(s)).girls[girl].aff,0);
  }
});
