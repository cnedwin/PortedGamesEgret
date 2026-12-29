import test from 'node:test';
import assert from 'node:assert/strict';
import { assign, manifests, newLog, offer, settle, validLog } from '../src/sim/career.mjs';
import { beginTraffic } from '../src/sim/traffic.mjs';
import { words } from '../src/i18n.mjs';

await import(new URL('../vendor/node-register.mjs', import.meta.url));
const { paint } = await import('../src/screens.mjs');

function draw(a, width = 960, height = 540, scale = 1, inset = 0) {
  const buttons = [], labels = [];
  const safe = { x: inset, y: inset, width: width - inset * 2, height: height - inset * 2 };
  paint({
    begin() {}, end() {}, block() {}, ornament() {}, masthead() { return true; },
    text(value) { labels.push(value); },
    button(id, name, x, y, w, h, run) { buttons.push({ id, name, x, y, w, h, run }); },
  }, a, { width, height, scale, safe });
  return { safe, buttons, text: labels.join(' '), button: id => buttons.find(b => b.id === id) };
}

test('a strait prize leads to a paid flagship refit without enlisting the prize or spending on a preview', () => {
  for (const lang of ['zh', 'en']) {
    const c = newLog();
    c.lang = lang;
    assert.ok(assign(c, 0, 0, 0));
    const a = { c, mod: 0, person: 0, page: 'home', go(page) { this.page = page; }, save() {} };
    const ordinary = draw(a).button('logR').name;
    const order = { ...offer(c, 3, 2), strait: true, kills: 2, prizes: 1, salvaged: 0,
      escortDefeats: 3, action: { style: 0, seconds: 58, capturedLeader: true } };
    beginTraffic(c, order);
    a.portPlan = settle(c, order, 0).learned;
    assert.equal(a.portPlan, 1);
    const link = draw(a).button('logR');
    assert.match(link.name, lang === 'zh' ? /重炮/ : /guns/);
    link.run();
    assert.equal(a.page, 'fit');
    assert.equal(a.mod, 1);
    const preview = draw(a);
    assert.match(preview.text, lang === 'zh' ? /沈砚将撤下/ : /Shen Yan will leave/);
    assert.match(preview.text, /×1\.8/);
    assert.equal(c.gold, 410);
    assert.deepEqual(c.owned, [0]);
    assert.equal(c.fleet[0].staff[0], 0);
    preview.button('install').run();
    assert.equal(c.gold, 385);
    assert.equal(c.fleet[0].staff[0], -1);
    assert.ok(validLog(c));
    const restored = JSON.parse(JSON.stringify(c));
    assert.ok(manifests(restored, words(lang).ships)[0].mods.includes('heavy'));
    assert.equal(draw({ c: restored, page: 'home' }).button('logR').name, ordinary);
    assert.match(draw(a).text, lang === 'zh' ? /连点弹种 3 次切到重炮/ : /tap ammo 3 times for Heavy/);
    assert.doesNotMatch(draw(a).text, /快捷键|Key 4/);
    assert.match(draw({ ...a, mouseAim: true }).text, lang === 'zh' ? /快捷键 4/ : /Key 4/);
    assert.match(draw(a).text, /27 m/);
    assert.doesNotMatch(draw(a).text, /(齐射|Volley) \+0/);
  }
});

test('both fitting selectors and actions remain separate and thumb-sized on short and upright screens', () => {
  const c = newLog();
  for (const lang of ['en', 'zh']) {
    c.lang = lang;
    for (const dims of [[960, 540, 1], [1450, 540, 325 / 540, 24], [1752, 540, 269 / 540, 34], [390, 760, 0.82, 16]]) {
      const { safe, buttons, text } = draw({ c, page: 'fit', mod: 1, person: 0 }, ...dims);
      assert.match(text, lang === 'zh' ? /击沉或夺船/ : /Sink or capture/);
      if (lang === 'en') assert.doesNotMatch(text, /\p{Script=Han}/u);
      assert.equal(buttons.length, 8);
      for (const b of buttons) {
        assert.ok(Math.min(b.w, b.h) * dims[2] >= 44);
        assert.ok(b.x >= safe.x && b.y >= safe.y && b.x + b.w <= safe.x + safe.width && b.y + b.h <= safe.y + safe.height);
        for (const t of buttons) if (b !== t)
          assert.ok(t.x >= b.x + b.w || b.x >= t.x + t.w || t.y >= b.y + b.h || b.y >= t.y + t.h);
      }
    }
  }
});
