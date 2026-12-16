import { Bitmap } from '@egret/engine';

const libraries = new WeakMap();
const bindings = new WeakMap();

/** Keep one texture per sitter. A recycled row may be showing a different person by the time the request settles. */
export function portrait(game, group, id) {
  let library = libraries.get(game);
  if (!library) libraries.set(game, library = new Map());
  const tile = group === 'keepsakes';
  const asset = tile ? group : group + '-' + id;
  const frame = group + '-' + id;
  return (node, { w, h }) => {
    const old = bindings.get(node);
    if (old?.frame === frame) {
      old.width = w;
      old.height = h;
      if (old.image) { old.image.width = w; old.image.height = h; }
      return;
    }
    old?.image?.dispose();
    const slot = { frame, width: w, height: h };
    bindings.set(node, slot);
    if (!library.has(asset)) {
      library.set(asset, game.browser.loadTexture(new URL('../assets/' + asset + '.webp', import.meta.url).href));
    }
    library.get(asset).then((lease) => {
      if (node.isDisposed || bindings.get(node) !== slot) return;
      const image = slot.image = new Bitmap(lease);
      if (tile) image.sourceRect = { x: (id % 6) * 256, y: Math.floor(id / 6) * 256, width: 256, height: 256 };
      image.width = slot.width;
      image.height = slot.height;
      image.touchEnabled = false;
      node.addChild(image);
      game.invalidate?.();
    }).catch((error) => {
      library.delete(asset);
      bindings.delete(node);
      console.warn('Portrait unavailable', asset, error);
    });
  };
}
