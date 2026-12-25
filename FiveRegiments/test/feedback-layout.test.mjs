import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';
import { feedbackLook } from '../src/view/hud-feedback.mjs';
import { placeFloatingFeedback, placedFeedbackFrame } from '../src/view/feedback-layout.mjs';
const { Sprite } = await import('@egret/engine');
const { createHud } = await import('../src/hud.mjs');
const { createFight } = await import('../src/sim/fight.mjs');

function fixture(w, h, safe, reduced = false) {
  const ui = new Sprite();
  let plan = { screen: { x: 0, y: 0, width: w, height: h }, safe };
  let resize = () => {};
  const game = {
    ui, get screen() { return plan.screen; }, get safe() { return plan.safe; },
    browser: { screen: { scale: 1 }, onScreenChange(fn) { resize = fn; return () => {}; } },
    text(value, opt) {
      const n = new Sprite(); n.text = String(value);
      Object.assign(n, { x: opt.x ?? 0, y: opt.y ?? 0, size: opt.size ?? 16, color: opt.color, strokeColor: opt.strokeColor });
      opt.layer.addChild(n); return n;
    }
  };
  const previous = globalThis.matchMedia;
  globalThis.matchMedia = () => ({ matches: reduced });
  const hud = createHud(game);
  const f = createFight({ hero: { regiment: 'tiger' }, foes: [{ regiment: 'archer' }] });
  hud.setup(f); hud.show(true);
  const nodes = hud.root.getChildByName('battle-panels').getChildByName('floating-values');
  const all = () => Array.from({ length: nodes.numChildren }, (_, i) => nodes.getChildAt(i));
  const cards = () => all().filter(node => node.visible).map(node => {
    const label = node.getChildAt(1);
    const look = feedbackLook(label.text.length > 5 ? 'crit' : '', label.text);
    return { node, left: node.x - look.width * node.scaleX / 2, right: node.x + look.width * node.scaleX / 2,
      top: node.y, bottom: node.y + look.height * node.scaleY };
  });
  return {
    hud, all, cards, setScale(scale) { game.browser.screen.scale = scale; resize(); }, tick(dt) { hud.update(dt, f, { line: 'R', input: {} }); },
    resize(w, h, safe) { plan = { screen: { x: 0, y: 0, width: w, height: h }, safe }; resize(); },
    dispose() { hud.dispose(); ui.dispose(); if (previous === undefined) delete globalThis.matchMedia; else globalThis.matchMedia = previous; }
  };
}
const overlaps = (a, b) => a.left < b.right - .01 && b.left < a.right - .01 && a.top < b.bottom - .01 && b.top < a.bottom - .01;
function assertLayout(cards, safe, distinct = true) {
  for (const item of cards) {
    assert(item.left >= safe.x - .01 && item.right <= safe.x + safe.width + .01, 'feedback extends horizontally beyond safe area');
    assert(item.top >= safe.y - .01 && item.bottom <= safe.y + safe.height + .01, 'feedback extends vertically beyond safe area');
  }
  if (distinct) for (let i = 0; i < cards.length; i++) for (let j = i + 1; j < cards.length; j++) {
    assert(!overlaps(cards[i], cards[j]), 'simultaneous feedback obscures another card');
  }
}

test('the first feedback card uses a small corner lane instead of covering its original center point', () => {
  for (const [w, h] of [[1280, 800], [873, 325], [393, 852]]) {
    const safe = { x: 0, y: 0, width: w, height: h };
    const f = fixture(w, h, safe);
    try {
      const anchor = [w / 2, h / 2];
      f.hud.number(anchor, '1115', 'bad');
      const [card] = f.cards();
      assert(card.node.x > anchor[0] && card.node.y < anchor[1], 'default feedback did not move to its decorative corner lane');
      assert(card.left > anchor[0] || card.bottom <= anchor[1], 'default card still covers its original center point');
      assert(card.node.x - anchor[0] <= w * .12 + .01 && anchor[1] - card.node.y <= h * .12 + .01,
        'the decorative displacement is too large for this viewport');
      assertLayout([card], safe);
    } finally { f.dispose(); }
  }
});

test('native concurrent feedback stays distinct over its full lifetime, including around safe edges', () => {
  for (const [w, h, safe] of [[873, 325, { x: 40, y: 6, width: 793, height: 301 }],
    [393, 852, { x: 0, y: 53, width: 393, height: 765 }], [1280, 800, { x: 0, y: 0, width: 1280, height: 800 }]]) {
    const f = fixture(w, h, safe);
    try {
      // These are ordinary existing UI numbers, not generated game events.
      const point = [safe.x + 3, safe.y + 3];
      for (let i = 0; i < 3; i++) f.hud.number(point, String(100 + i));
      f.tick(.08);
      for (let i = 0; i < 3; i++) f.hud.number(point, String(100000 + i), 'crit');
      assert.equal(f.cards().length, 6);
      assert.deepEqual(f.cards().map(({ node }) => node.getChildAt(1).text), ['100','101','102','100000','100001','100002']);
      assertLayout(f.cards(), safe);
      for (const dt of [.08, .2, .2, .25]) { f.tick(dt); assertLayout(f.cards(), safe); }
      f.tick(.2);
      assert.equal(f.cards().length, 0);
    } finally { f.dispose(); }
  }
});

test('a partially entering notice retains the original entry time and expiry instead of becoming an off-screen indicator', () => {
  const safe = { x: 0, y: 0, width: 873, height: 307 };
  const f = fixture(873, 325, safe);
  try {
    f.hud.number([400, 340], '100');
    assert.equal(f.cards().length, 0);
    f.tick(.2); assert.equal(f.cards().length, 0);
    f.tick(.1); assert.equal(f.cards().length, 1);
    assertLayout(f.cards(), safe);
    f.tick(.61); assert.equal(f.cards().length, 0);
  } finally { f.dispose(); }
});

test('the finite saturated search is deterministic and reserves the entire animation envelope', () => {
  const safe = { left: 10, top: 6, right: 144, bottom: 104, width: 134, height: 98 };
  const make = () => {
    const slots = [];
    for (let i = 0; i < 24; i++) slots.push(placeFloatingFeedback([70, 60], feedbackLook('crit', '1234567890'), safe, slots));
    return slots;
  };
  const a = make(), b = make();
  assert.deepEqual(a, b);
  for (const slot of a) {
    assert(slot.reserve.left >= safe.left && slot.reserve.right <= safe.right &&
      slot.reserve.top >= safe.top && slot.reserve.bottom <= safe.bottom);
    assert(slot.fit > 0 && slot.fit <= 1);
    const buffer = {};
    assert.strictEqual(placedFeedbackFrame(slot, { offset: 30, scale: 1, alpha: .1 }, buffer), buffer);
  }
});

test('reduced-motion feedback stays static, remains inside new safe bounds on resize, and never increases the pool', () => {
  const safe = { x: 0, y: 0, width: 873, height: 307 };
  const f = fixture(873, 325, safe, true);
  try {
    const allocated = f.all();
    for (let i = 0; i < 6; i++) f.hud.number([862, 301], String(100 + i));
    const before = f.cards().map(({ node }) => [node.x, node.y, node.scaleX]);
    assertLayout(f.cards(), safe);
    f.tick(.3);
    assert.deepEqual(f.cards().map(({ node }) => [node.x, node.y, node.scaleX]), before);
    const nextSafe = { x: 0, y: 31, width: 393, height: 789 };
    f.resize(393, 852, nextSafe);
    assertLayout(f.cards(), nextSafe);

    for (let i = 0; i < 30; i++) f.hud.number([196, 400], String(200 + i));
    assert.equal(f.cards().length, allocated.length);
    assert.deepEqual(f.all(), allocated, 'feedback created extra display nodes');
    assertLayout(f.cards(), nextSafe, false);
    f.tick(.91);
    assert.equal(f.cards().length, 0, 'feedback lasted longer than the original lifetime');
    f.hud.number([-120, 400], '234');
    assert.equal(f.cards().length, 0, 'completely off-screen feedback was promoted into view');
  } finally { f.dispose(); }
});

test('damage strokes stay one CSS pixel wide when the HUD raster scale changes', () => {
  const f = fixture(800, 600, { x: 0, y: 0, width: 800, height: 600 });
  try {
    f.hud.number([400, 340], '128', 'crit');
    const label = f.cards()[0].node.getChildAt(1);
    assert.equal(label.strokeColor, 0x1e1812);
    assert.equal(label.stroke * label.scaleX, 1);
    f.setScale(.5);
    f.tick(.02);
    assert.equal(label.stroke, 2);
    assert.equal(label.stroke * label.scaleX, 1);
  } finally { f.dispose(); }
});
