import test from 'node:test';
import assert from 'node:assert/strict';
import { newLog, offer, settle, validLog } from '../src/sim/career.mjs';
import { planFinds, updateFinds, claimFind } from '../src/sim/discoveries.mjs';
import { beginTraffic } from '../src/sim/traffic.mjs';
import { letter } from '../src/sim/tales.mjs';
import { straitReceipt } from '../src/strait-receipt.mjs';

function arrival(c, action, prizes, kills, salvaged) {
  const order = {
    ...offer(c, 3, 2), strait: true, prizes, kills, salvaged,
    action: { seconds: 56, ...action },
  };
  beginTraffic(c, order);
  order.escortDefeats = prizes + kills;
  return order;
}

test('both displayed purses match the actual deposit without changing the log or cashing the order', () => {
  for (const [flags, prizes, kills, salvaged, bonus, total] of [
    [{ style: 0, capturedLeader: true, manualHits: 1 }, 1, 2, 1, 68, 321],
    [{ style: 0, capturedLeader: true }, 3, 0, 0, 68, 425],
    [{ style: 0 }, 1, 2, 0, 0, 177],
    [{ style: 0, manualHits: 1 }, 0, 3, 1, 36, 199],
    [{ style: 1, rescued: true }, 0, 0, 0, 62, 149],
    [{ style: 2 }, 0, 0, 0, 54, 141],
  ]) {
    for (const choice of [0, 1]) {
      const c = newLog(), o = arrival(c, flags, prizes, kills, salvaged);
      const initial = structuredClone({ c, o });
      const receipt = straitReceipt(c, o);
      assert.deepEqual(receipt, {
        fare: 55, tow: 90 * prizes, salvage: 76 * salvaged, bonus, extra: 0, totals: [total, total - 32],
      });
      assert.equal(straitReceipt(c, o), receipt);
      assert.deepEqual({ c, o }, initial);
      assert.equal(settle(c, o, choice).purse, receipt.totals[choice]);
      assert.equal(c.gold - initial.c.gold, receipt.totals[choice]);
      assert.ok(validLog(c));
      assert.equal(straitReceipt(c, o), null);
      assert.equal(settle(c, o, choice), false);
    }
  }
});

test('a discovery counts on both choices and is still unspent before confirmation', () => {
  const c = newLog();
  c.day = 1;
  const o = arrival(c, { style: 0, capturedLeader: true }, 1, 2, 1);
  const f = o.finds = planFinds(c, 3, 2, 0);
  updateFinds(f, f.seaAt);
  assert.ok(claimFind(f) >= 0);
  const receipt = straitReceipt(c, o);
  assert.equal(receipt.extra, 26);
  assert.deepEqual(receipt.totals, [347, 315]);
  assert.ok(!f.paid);
  assert.equal(settle(c, o, 1).purse, receipt.totals[1]);
  assert.ok(f.paid);
});

await import(new URL('../vendor/node-register.mjs', import.meta.url));
const { paint } = await import('../src/screens.mjs');

test('the letter keeps its story and two labelled choices inside the safe area', () => {
  for (const lang of ['zh', 'en']) {
    const c = newLog();
    c.lang = lang;
    const o = arrival(c, { style: 0, capturedLeader: true }, 1, 2, 1);
    const msg = letter(c, o);
    for (const [width, height, scale, inset] of [
      [960, 540, 1, 0], [1750, 540, 269 / 540, 0], [1450, 540, 325 / 540, 24], [390, 760, 1, 22],
    ]) {
      const safe = { x: inset, y: inset, width: width - inset * 2, height: height - inset * 2 };
      const labels = [], buttons = [], picks = [];
      const ui = {
        begin() {}, end() {}, portrait() {}, block() {},
        text(value, x, y, w, h) { labels.push({ value, x, y, w, h }); },
        button(id, name, x, y, w, h, run) { buttons.push({ id, name, x, y, w, h, run }); },
      };
      paint(ui, { page: 'result', c, offer: o, dest: 3, finish: (i) => picks.push(i) }, { width, height, scale, safe });
      const body = labels.map(({ value }) => value).join(' ');
      assert.ok(body.includes(msg.headline) && body.includes(msg.detail));
      if (lang === 'en') assert.doesNotMatch(body, /\p{Script=Han}/u);
      for (const value of [90, 76, 68, 55, 321, 289]) assert.ok(body.includes('+' + value));
      assert.deepEqual(buttons.map((b) => b.id), ['profit', 'accord']);
      for (const [i, b] of buttons.entries()) {
        assert.ok(b.name.includes(i ? msg.right : msg.left));
        assert.ok(b.name.includes(i ? '+289' : '+321'));
        assert.ok(Math.min(b.w, b.h) * scale >= 44);
        assert.ok(b.x >= safe.x && b.y >= safe.y && b.x + b.w <= safe.x + safe.width && b.y + b.h <= safe.y + safe.height);
        for (const t of labels.filter((t) => t.value === msg.headline || t.value === msg.detail)) assert.ok(t.y + t.h <= b.y);
        b.run();
      }
      assert.deepEqual(picks, [0, 1]);
    }
  }
});
