import assert from 'node:assert/strict';
import test from 'node:test';
import { createTilePainter } from './tile-atlas.mjs';
import { PLAIN, RAINBOW, WILD } from '../core/board.mjs';

class Bitmap {
  constructor(texture) { this.texture = texture; }
}

class Sprite {
  fills = 0;
  graphics = {
    beginFill: () => this.fills++,
    moveTo() {},
    lineTo() {},
    endFill() {},
  };
}

const scope = { use: (value) => value };
const textureLease = { value: { width: 768, height: 512 } };

test('棋盘翻色和特殊状态复用自己的图集位图', () => {
  const paint = createTilePainter({ Bitmap, Sprite, scope, textureLease });
  const tiles = [];
  const sprite = { addChild: (value) => tiles.push(value) };
  paint(sprite, { kind: 3, special: 2, size: 92 });
  assert.deepEqual(tiles[0].sourceRect, { x: 384, y: 256, width: 128, height: 128 });
  assert.equal(tiles[0].anchorOffsetX, 64);
  paint(sprite, { kind: WILD, special: PLAIN, size: 92 });
  assert.equal(tiles.length, 1);
  assert.deepEqual(tiles[0].sourceRect, { x: 640, y: 0, width: 128, height: 128 });
  assert.equal(tiles[0].texture, textureLease);
});

test('五连彩虹块显示星芒，复用为普通万能块时隐藏，再次使用无需重画', () => {
  const paint = createTilePainter({ Bitmap, Sprite, scope, textureLease });
  const children = [];
  const sprite = { addChild: child => children.push(child) };
  paint(sprite, { kind: WILD, special: RAINBOW, size: 92 });
  const [bitmap, stars] = children;
  assert.deepEqual(bitmap.sourceRect, { x: 640, y: 0, width: 128, height: 128 });
  assert.equal(stars.visible, true);
  const fills = stars.fills;
  assert.ok(fills > 0);
  paint(sprite, { kind: WILD, special: PLAIN, size: 92 });
  assert.equal(stars.visible, false);
  paint(sprite, { kind: WILD, special: RAINBOW, size: 60 });
  assert.equal(children.length, 2);
  assert.equal(stars.visible, true);
  assert.equal(stars.fills, fills);
  assert.equal(stars.scaleX, bitmap.scaleX);
  assert.equal(stars.scaleY, bitmap.scaleY);
});

test('棋子图集必须有六列、四行的固定区域', () => {
  assert.throws(() => createTilePainter({ Bitmap, scope, textureLease: {
    value: { width: 640, height: 512 },
  } }), /图集尺寸/);
});
