import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, newMemories, deserialize, serialize } from '../src/sim.mjs';
import { createMemoryScenes } from '../src/memory-scenes.mjs';
import { finishTerm, alreadyRecorded } from '../src/term-receipt.mjs';
import { respond, thread } from '../src/bonds.mjs';
import { hook, threadScript } from '../src/story/after-class.mjs';

test('failed scene and album writes can be retried without consuming a term or unlocking a missing replay', () => {
  let room = false, album, slot;
  const archive = createMemoryScenes(() => null, () => room);
  const game = {
    state: newGame(), memories: newMemories(), memoryScenes: archive,
    save() { slot = serialize(this.state); return true; },
    saveMemories(value) { album = value; return false; },
    clearSave() { throw new Error('premature clear'); },
  };
  game.state.finale = true;
  const finish = () => finishTerm(game, 'qingge', 'love', ['future-qingge']);
  assert.equal(finish(), null);
  assert.equal(archive.read('future-qingge'), null);
  assert.ok(deserialize(slot).receipt);
  room = true;
  assert.equal(finish(), null);
  assert.equal(game.memories.terms, 0);
  assert.equal(album.terms, 1);
  assert.ok(archive.read('future-qingge'));
  game.saveMemories = value => { album = value; return true; };
  game.clearSave = () => false;
  assert.deepEqual(finish().endings, ['qingge:love']);
  assert.equal(game.memories.terms, 1);
  game.state = deserialize(slot);
  assert.equal(alreadyRecorded(game.state, album), true);
  assert.equal(alreadyRecorded(newGame(), album), false);
  assert.deepEqual(finish().endings, []);
  assert.equal(game.memories.terms, 1);
  assert.equal(game.memories.endings['qingge:love'], 1);
});

test('a final-day post leaves no invitation due after graduation', () => {
  const s = newGame();
  s.day = 30;
  s.girls.linxia.met = true;
  const script = threadScript(s, 'linxia', 'post');
  assert.doesNotMatch(JSON.stringify(script), /明天|tomorrow/iu);
  assert.ok(respond(s, 'linxia', 'post', 0));
  assert.equal(thread(s, 'linxia'), 'call');
  assert.doesNotMatch(hook(s,'linxia','call')[0], /31/);
});
