import { RAINBOW } from '../core/board.mjs';

const TILE = 128;
const KINDS = 6;
const VARIANTS = 4;

// Five matches award a rainbow on the ordinary wild ring. The extra corner
// stars belong to the pooled tile, so they follow swaps, drops and clear FX.
function drawRainbowStars(g) {
  for (const x of [-45, 45]) {
    for (const y of [-45, 45]) {
      g.beginFill(0xffbe41);
      g.moveTo(x, y - 17);
      g.lineTo(x + 5, y - 5);
      g.lineTo(x + 15, y);
      g.lineTo(x + 5, y + 5);
      g.lineTo(x, y + 17);
      g.lineTo(x - 5, y + 5);
      g.lineTo(x - 15, y);
      g.lineTo(x - 5, y - 5);
      g.endFill();
      g.beginFill(0xfffce0);
      g.moveTo(x, y - 12);
      g.lineTo(x + 6, y);
      g.lineTo(x, y + 12);
      g.lineTo(x - 6, y);
      g.endFill();
    }
  }
}

/** 本色、横消、竖消和炸弹纹章放在同一张图集。 */
export function createTilePainter({ Bitmap, Sprite, scope, textureLease }) {
  const { width, height } = textureLease.value;
  if (width !== KINDS * TILE || height !== VARIANTS * TILE) {
    throw new Error('棋子图集尺寸与纹章布局不符');
  }
  const tiles = new WeakMap();
  return (sprite, { kind, special, size }) => {
    let tile = tiles.get(sprite);
    if (!tile) {
      const bitmap = scope.use(new Bitmap(textureLease));
      bitmap.anchorOffsetX = bitmap.anchorOffsetY = TILE / 2;
      sprite.addChild(bitmap);
      tile = { bitmap, stars: null };
      tiles.set(sprite, tile);
    }
    const { bitmap } = tile;
    const row = special > 0 && special < VARIANTS ? special : 0;
    bitmap.sourceRect = { x: kind * TILE, y: row * TILE, width: TILE, height: TILE };
    bitmap.scaleX = bitmap.scaleY = (size * 0.95) / TILE;

    if (special === RAINBOW && !tile.stars) {
      tile.stars = scope.use(new Sprite());
      drawRainbowStars(tile.stars.graphics);
      sprite.addChild(tile.stars);
    }
    if (tile.stars) {
      tile.stars.visible = special === RAINBOW;
      tile.stars.scaleX = tile.stars.scaleY = bitmap.scaleX;
    }
  };
}
