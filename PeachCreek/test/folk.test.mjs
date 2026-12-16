import test from 'node:test';
import assert from 'node:assert/strict';
import { CELL, NEIGHBORS, POSES, SHEET, TRADES, figure, folkFrame } from '../src/folk-art.mjs';

test('every walking and working pose has its own cell, clear of the river atlas', () => {
  const slots = TRADES.flatMap((role) => [0, 1, 2].map((variant) => figure(role, variant)));
  slots.push(...NEIGHBORS.map((role, id) => figure(role, undefined, id)));
  const cells = new Set();
  for (const { slot } of slots) {
    for (let pose = 0; pose <= POSES.greet; pose++) {
      const { x, y, width, height } = folkFrame(slot, pose);
      assert.ok(x >= 0 && x + width <= SHEET.width);
      assert.ok(y >= 0 && y + height <= SHEET.height && (y + height <= 240 || y >= 360));
      cells.add(x + ',' + y);
    }
  }
  assert.equal(cells.size, 114);
  assert.ok(SHEET.width * SHEET.height * 4 < 6 * 1024 ** 2);
  assert.ok(CELL.feet < CELL.height);
});

test('correspondents follow the letter book order and read distinctly from the crowd', () => {
  assert.deepEqual(NEIGHBORS, ['farmer', 'artisan', 'merchant', 'scholar']);
  const residents = [0, 1, 2].map((i) => figure('resident', i).size);
  for (const [id, role] of NEIGHBORS.entries()) {
    assert.ok(figure(role, undefined, id).size > Math.max(...residents));
  }
});
