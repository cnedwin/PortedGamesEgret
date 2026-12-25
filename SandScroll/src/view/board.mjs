// 每粒沙对应一个像素。沙粒移动或消失时，只写回颜色或遮蔽变化的行。
// 每粒的颜色 = 颜料本色 × 自己的深浅；上面空着的沙粒受光、亮一点；越往沙堆里面越暗（向下数头顶压着几粒沙，
// 一种很便宜的环境光遮蔽）；正在闪的整片沙往白里提。积木和托盘里的块也用同一种着色，只是不算遮蔽。
// One writable texture for the tray. Send only rows whose colour, light or opacity changed.
// A grain’s colour is its pigment
// times its own shade; a grain with nothing above it catches the light; the deeper in a heap, the darker (counting the
// grains over it, a cheap ambient occlusion); a run that is shining is lifted toward white. Pieces in the air and in
// the tray are shaded the same way, without the occlusion.
import { Bitmap, DisplayObjectContainer } from '@egret/engine';
import { BOARD, FLASH, PIGMENTS, pieceGrains } from '../sim/sand.mjs';

const DEPTH = 10;

/** Write the colour of one grain into `out` at byte `o`. `lift` brightens (light, shine), `shade` darkens (depth). */
export function grainColour(out, o, pigment, tone, lift = 0, shade = 0) {
  const rgb = PIGMENTS[pigment].rgb,
    f = (0.72 + (tone / 255) * 0.46) * (1 - shade);
  // A few grains glint: the brightest shades read as specks of crystal in the pigment.
  const glint = tone > 236 ? 0.18 : 0;
  const up = lift + glint;
  out[o] = Math.min(255, rgb[0] * f + (255 - rgb[0] * f) * up);
  out[o + 1] = Math.min(255, rgb[1] * f + (255 - rgb[1] * f) * up);
  out[o + 2] = Math.min(255, rgb[2] * f + (255 - rgb[2] * f) * up);
  out[o + 3] = 255;
}

/** The pixels of a piece's grains: lit at the top edge of each block, as it looks before it breaks. */
export function piecePixels(piece) {
  const g = pieceGrains(piece),
    out = new Uint8Array(g.w * g.h * 4);
  for (let y = 0; y < g.h; y++)
    for (let x = 0; x < g.w; x++) {
      const k = y * g.w + x;
      if (!g.mask[k]) continue;
      const above = y > 0 && g.mask[k - g.w];
      grainColour(out, k * 4, piece.pigment, g.tone[k], above ? 0 : 0.22);
    }
  return { ...g, pixels: out };
}

/** Paint the tray in both game modes. Lease and bitmap have the lifetime of the current screen. */
export async function createBoardView(scope, parent, game, browser, { scale }) {
  const { cols, rows } = BOARD;
  const lease = await browser.createWritableTexture(cols, rows);
  // BrowserGame owns the lease. End it with this board, after its bitmap.
  scope.use({ dispose: () => lease.release() });
  const root = parent.addChild(scope.use(new Bitmap(lease)));
  root.scaleX = root.scaleY = scale;
  const painter = createTrayPainter(game, lease.value);
  return { root, update: painter.update, get uploads() { return painter.uploads; } };
}

export function createTrayPainter(game, texture) {
  const { cols, rows } = BOARD;
  const pixels = new Uint8Array(cols * rows * 4);
  const words = new Uint32Array(pixels.buffer);
  let uploads = 0;

  function paint(top, bottom) {
    let first = rows, last = -1;
    const { color, tone, frozen } = game;
    // A shining run lights up from the left wall to the right, the way it connects, then glows until it goes.
    const shineOf = new Map();
    for (const run of game.clearing) shineOf.set(run, Math.min(1, run.t / FLASH));
    const shineCell = new Map();
    if (shineOf.size)
      for (const [run, p] of shineOf)
        if (run.maxY >= top && run.minY <= bottom) {
          const front = p * 1.6 * cols;
          for (const i of run.cells) {
            const x = i % cols,
              lit = Math.max(0, Math.min(1, (front - x) / 24));
            shineCell.set(i, 0.12 + lit * (0.45 + 0.25 * ((tone[i] * 7 + x) % 13) / 13));
          }
        }
    for (let x = 0; x < cols; x++) {
      // How many grains lie straight above the first row, up to DEPTH.
      let depth = 0;
      for (let y = top - 1; y >= 0 && y >= top - DEPTH; y--) {
        if (!color[y * cols + x]) break;
        depth++;
      }
      for (let y = top; y <= bottom; y++) {
        const i = y * cols + x,
          o = i * 4,
          c = color[i];
        const previous = words[i];
        if (!c) {
          if (previous) {
            words[i] = 0;
            first = Math.min(first, y);
            last = Math.max(last, y);
          }
          depth = 0;
          continue;
        }
        const open = y === 0 || !color[i - cols],
          openLeft = x > 0 && y > 0 && !color[i - cols - 1];
        let lift = open ? 0.2 : openLeft ? 0.08 : 0;
        if (frozen[i]) lift = shineCell.get(i) ?? 0.5;
        grainColour(pixels, o, c, tone[i], lift, Math.min(depth, DEPTH) * 0.014);
        if (words[i] !== previous) {
          first = Math.min(first, y);
          last = Math.max(last, y);
        }
        depth++;
      }
    }
    if (first > last) return;
    texture.write({ x: 0, y: first, width: cols, height: last - first + 1 },
      pixels.subarray(first * cols * 4, (last + 1) * cols * 4));
    uploads++;
  }

  paint(0, rows - 1);
  return {
    get uploads() {
      return uploads;
    },
    /** Paint the changed rows (and the occlusion below them) and update the changed interval. */
    update(changed) {
      let top = rows,
        bottom = -1;
      if (changed) [top, bottom] = changed;
      for (const run of game.clearing) {
        top = Math.min(top, run.minY);
        bottom = Math.max(bottom, run.maxY);
      }
      if (bottom >= top) paint(Math.max(0, top), Math.min(rows - 1, bottom + DEPTH));
    }
  };
}
