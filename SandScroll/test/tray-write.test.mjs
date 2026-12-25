import '../vendor/node-register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { BOARD, createGame } from '../src/sim/sand.mjs';
const { createTrayPainter } = await import('../src/view/board.mjs');

test('both filling and clearing a grain upload one changed row, an idle row sends nothing', () => {
  const game = createGame(42);
  const writes = [];
  const tray = createTrayPainter(game, {
    write(rect, pixels) { writes.push([rect, pixels.slice()]); }
  });
  assert.equal(tray.uploads, 0);
  const i = 42 * BOARD.cols + 3;
  game.color[i] = 1;
  tray.update([42, 42]);
  tray.update([42, 42]);
  assert.equal(writes.length, 1);
  assert.deepEqual(writes[0][0], { x: 0, y: 42, width: BOARD.cols, height: 1 });
  assert.equal(writes[0][1].length, BOARD.cols * 4);
  assert.equal(writes[0][1][15], 255);
  game.color[i] = 0;
  tray.update([42, 42]);
  assert.equal(tray.uploads, 2);
  assert.ok(writes[1][1].every(b => b === 0));
});

test('adding a grain also refreshes the darker neighbours below the dirty region', () => {
  const game = createGame(9);
  const index = 30 * BOARD.cols;
  game.color[index] = 2;
  const writes = [];
  const tray = createTrayPainter(game, {
    write(rect, pixels) { writes.push([rect, pixels.slice()]); }
  });
  game.color[index - BOARD.cols] = 2;
  tray.update([29, 29]);
  assert.deepEqual(writes[1][0], { x: 0, y: 29, width: BOARD.cols, height: 2 });
  assert.notDeepEqual(writes[0][1], writes[1][1].slice(BOARD.cols * 4));
});
