// The moving cart bodies have intricate, unchanging paint. Rasterize only those parts
// once per level. Feet and wheels keep their own pivots. A zoom-in uses the vectors.
// Engine preparations are serialized across quick level changes.
import { Sprite } from '@egret/engine';
import { VEHICLES } from '../sim/vehicles.mjs';
import { paintPart } from './paint.mjs';

const pending = new WeakMap();
export function travellerSheet(game, fleet, fitZoom) {
  if (!game.browser?.textureFromStaticGraphics || typeof AbortController === 'undefined') return;
  const stop = new AbortController();
  const shapes = new Map();
  let lease,
    status = 'pending',
    density = 0;
  async function prepare() {
    if (stop.signal.aborted) return;
    const scope = game.engine.createScope();
    try {
      const root = scope.use(new Sprite());
      density = Math.ceil(((fitZoom * game.canvas.width) / game.width) * 1.2);
      let height = 0,
        width = 0;
      for (const v of fleet) {
        for (const part of VEHICLES[v].parts) {
          if (shapes.has(part.look)) continue;
          const cart = scope.use(paintPart(part));
          const source = cart.bodyArt;
          cart.removeChild(source);
          root.addChild(source);
          const b = source.getBounds();
          const w = Math.ceil(b.width * density) + 4,
            h = Math.ceil(b.height * density) + 4;
          source.x = 2 - b.x * density;
          source.y = height + 2 - b.y * density;
          source.scaleX = source.scaleY = density;
          shapes.set(part.look, { b, x: source.x, y: source.y });
          height += h;
          width = Math.max(width, w);
        }
      }
      if (width > 2048 || height > 2048 || width * height > 524288) {
        status = 'vector';
        return;
      }
      const next = await game.browser.textureFromStaticGraphics(root, { width, height, signal: stop.signal });
      if (stop.signal.aborted) {
        next.release();
        return;
      }
      lease = next;
      status = 'ready';
    } catch (e) {
      if (!stop.signal.aborted) status = e.code ?? 'vector';
    } finally {
      scope.dispose();
    }
  }
  game.after(0.15, () => {
    if (!stop.signal.aborted) pending.set(game, (pending.get(game) ?? Promise.resolve()).then(prepare));
  });
  return {
    get state() {
      return status;
    },
    sync(s, look, zoom) {
      const shape = shapes.get(look);
      const show = lease && shape && zoom <= fitZoom;
      if (!show && !s.print) return;
      if (!s.print) {
        const { x, y, b } = shape;
        const k = 1 / density;
        const tile = new Sprite();
        tile.graphics
          .beginBitmapFill(lease, { a: k, b: 0, c: 0, d: k, tx: -x * k, ty: -y * k }, false)
          .drawRect(b.x - k, b.y - k, b.width + 2 * k, b.height + 2 * k)
          .endFill();
        s.addChildAt(tile, 0);
        s.print = tile;
      }
      s.print.visible = !!show;
      s.bodyArt.visible = !show;
    },
    dispose() {
      stop.abort();
      lease?.release();
    }
  };
}
