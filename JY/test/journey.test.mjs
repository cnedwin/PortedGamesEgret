import test from 'node:test';
import assert from 'node:assert/strict';
import {initialProgress, restoreJourney, captureJourney, storeJourney} from '../src/journey.mjs';

test('a failed write never grants the reward or marks the opening as read', async () => {
  const initial = {sceneId:70,x:19,y:20,inventory:{4:2},base:{mainX:100,mainY:77,party:[0,-1]}};
  const baseline = initialProgress(initial);
  const autoSave = {write:async () => {throw Error('quota');}};
  const open = save => restoreJourney({initial,baseline,autoSave,save,preferences:{}});
  const game = open(baseline);
  const changes = {inventory:new Map([[4,3]]),openingDone:true};
  const snapshot = captureJourney(game, baseline.location, changes);
  await assert.rejects(storeJourney(game, snapshot, changes),/quota/);
  assert.equal(game.openingDone,false);
  assert.equal(game.inventory.get(4),2);
  assert.equal(game.save,baseline);
  autoSave.write = async data => ({...data,revision:2});
  await storeJourney(game,snapshot,changes);
  const back = open(game.save);
  assert.equal(game.save.revision,2);
  assert.equal(back.openingDone,true);
  assert.equal(back.inventory.get(4),3);
  assert.deepEqual(back.party,[0]);
  assert.equal(captureJourney(back,baseline.location).mainX,100);
  assert.equal(captureJourney(back,{id:'world',x:310,y:55}).mainX,310);
});
