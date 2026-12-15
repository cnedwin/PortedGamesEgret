import test from 'node:test';
import assert from 'node:assert/strict';
import { CAPSULES, CLOTHES } from '../src/data/items.mjs';
import { fitAtlas, outfitIllustration } from '../src/art/avatar-atlas.mjs';
import { outfitSkeleton } from '../src/art/avatar-rig.mjs';
import { GARMENTS } from '../src/art/garments.mjs';
import { characterSpec } from '../src/art/story-looks.mjs';
import { buy, dye, give, newGame, toggleWear } from '../src/sim.mjs';

const stage = { canvas: (w,h,k) => ({ width:w*k, height:h*k }) };
const products = Object.entries(CLOTHES).filter(([,v]) => v.cut);
function load(s, who) {
  const spec = characterSpec(who, 'normal', s);
  return fitAtlas(stage, null, outfitIllustration(spec), spec);
}

test('every collection style is sold, wearable and independently labelled on an atlas page', () => {
  assert.equal(Object.keys(CAPSULES).length, 8);
  assert.equal(products.length, 80);
  for (const [id, piece] of products) {
    const state = newGame();
    const who = piece.only === 'f' ? 'qingge' : 'hero';
    assert.ok(GARMENTS[id], id);
    state.money = piece.price;
    assert.ok(buy(state, 'boutique', id), id);
    if (who !== 'hero') assert.equal(give(state, who, id)?.clothes, true);
    assert.ok(toggleWear(state, who, id), id);
    assert.ok(dye(state, who, id, 0, '#882255'), id);
    assert.ok(dye(state, who, id, 1, '#ffeebb'), id);
    const { layers, pages } = load(state, who);
    const part = layers.find(l => l.binding && l.skin === 'item/' + id);
    assert.ok(part, id);
    const { width, height } = pages[part.page];
    const [u,v,w,h] = part.region;
    assert.ok(u >= 2 && v >= 2 && u + w < width && v + h < height, id);
    assert.ok(width * height <= 1_048_576, id);
  }
});

test('independent trims stack by zone, animate, replace and detach with their own colours', () => {
  const state = newGame();
  state.money = 10000;
  const items = ['sakura-clip','moon-chain','iris-ribbon','cat-outer'];
  for (const id of items) {
    assert.ok(buy(state, 'boutique', id));
    give(state, 'qingge', id);
    assert.ok(toggleWear(state, 'qingge', id));
  }
  const { rig, layers } = load(state, 'qingge');
  const skin = outfitSkeleton(rig, layers);
  assert.equal(new Set(layers.map(l=>l.name)).size, layers.length);
  const worn = Object.values(skin._wingBonesMeta.garments);
  for (const id of items) assert.ok(worn.includes('item/' + id), id);
  assert.ok(layers.some(l=>l.binding==='hair0'));
  assert.ok(layers.some(l=>l.binding==='skirt'));
  assert.ok(dye(state, 'qingge', 'sakura-clip', 1, '#f7b683'));
  assert.ok(toggleWear(state, 'qingge', 'sakura-clip'));
  assert.ok(!load(state, 'qingge').layers.some(l=>l.skin==='item/sakura-clip'));
  assert.ok(toggleWear(state, 'qingge', 'sakura-clip'));
  assert.equal(state.girls.qingge.wear.acc.find(p=>p.id==='sakura-clip').c[1], '#f7b683');
});
