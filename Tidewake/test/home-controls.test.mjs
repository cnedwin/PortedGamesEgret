import assert from 'node:assert/strict';
import test from 'node:test';
import { newLog } from '../src/sim/career.mjs';
await import(new URL('../vendor/node-register.mjs', import.meta.url));
const { paint } = await import('../src/screens.mjs');

test('the quay menu and viewpoint controls keep 44 CSS px and stay apart in both languages', () => {
  for (const [width, height, scale, inset] of [
    [1170, 540, 393 / 540, 0],
    [1450, 540, 325 / 540, 24],
    [1750, 540, 269.4 / 540, 0],
    [960, 540, 1, 14],
    [390, 845, 393 / 390, 26],
    [429, 760, 568 / 760, 16],
  ]) {
    const safe = { x: inset, y: inset, width: width - 2 * inset, height: height - 2 * inset };
    for (const lang of ['zh', 'en'])
      for (const page of ['home', 'lookout']) {
        const c = newLog();
        c.lang = lang;
        const buttons = [];
        const noop = () => {};
        const ui = {
          begin: noop,
          end: noop,
          text: noop,
          block: noop,
          button(id, _name, x, y, w, h) {
            buttons.push({ id, x, y, w, h });
          },
        };
        paint(ui, { c, page, look: 0, panorama: true }, { width, height, scale, safe });
        assert.ok(buttons.some((b) => b.id === (page === 'home' ? 'roam' : 'changeHeight')));
        for (const b of buttons) {
          const note = [width, height, lang, page, b.id].join(' ');
          assert.ok(Math.min(b.w, b.h) * scale >= 43.99, note);
          assert.ok(
            b.x >= safe.x && b.y >= safe.y && b.x + b.w <= safe.x + safe.width && b.y + b.h <= safe.y + safe.height,
            note,
          );
          for (const other of buttons)
            if (b !== other)
              assert.ok(
                b.x + b.w <= other.x || other.x + other.w <= b.x || b.y + b.h <= other.y || other.y + other.h <= b.y,
                note + ' overlaps ' + other.id,
              );
        }
      }
  }
});
