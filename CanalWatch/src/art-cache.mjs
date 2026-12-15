// The browser admits one detached graphics preparation at a time. The field
// and the map share that lane, keeping live vector art until each lease is ready.
const pending = new WeakMap();
export function bake(game, root, options) {
  const previous = pending.get(game) ?? Promise.resolve();
  const result = previous.then(() => game.browser.textureFromStaticGraphics(root, options));
  pending.set(game, result.then(() => {}, () => {}));
  return result;
}
