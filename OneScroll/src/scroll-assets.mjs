import { Sprite } from '@egret/engine';
import { computeObjectBounds3D, Object3D } from '@egret/engine/world3d';
import { loadGltfFromUrl3D } from '@egret/engine/webgl2/world3d';

const coverURL = new URL('../assets/art/shuitingmen-cover.jpg', import.meta.url).href;
const griddleURL = new URL('../assets/props/maodoufu-griddle.glb', import.meta.url).href;

export function createCover(game, width, height) {
  const layer = game.ui.addChild(game.scope.use(new Sprite()));
  // Preserve the 810 × 1440 illustration on screens wider than the design.
  const coverWidth = height * 810 / 1440;
  let ready = false;
  const settled = game.image(coverURL, { x: width / 2, y: height / 2, width:coverWidth, height, layer }).then(() => {
    ready = true;
  }).catch((error) => { if (game.scope.state === 'open') console.warn('Cover art', error); });
  return {
    settled,
    get ready() { return ready; },
    show(visible) {
      layer.visible = visible;
      if (!visible) return;
      const screen = game.screen;
      const scale = Math.max(screen.width / coverWidth, screen.height / height);
      layer.scaleX = layer.scaleY = scale;
      layer.x = screen.x + (screen.width - scale * width) / 2;
      layer.y = screen.y + (screen.height - scale * height) / 2;
    }
  };
}

export async function addGriddle(game, world) {
  const controller = new AbortController();
  game.scope.use({ dispose: () => controller.abort() });
  const asset = await loadGltfFromUrl3D(griddleURL, { signal: controller.signal });
  try {
    const [left, bottom, front, right, top, rear] = computeObjectBounds3D(asset.scene);
    const scale = Math.min(0.68 / Math.max(right - left, rear - front), 0.65 / (top - bottom));
    if (!Number.isFinite(scale) || scale <= 0) throw new Error('The griddle has no usable model bounds.');
    const base = new Object3D();
    const normalized = new Object3D();
    normalized.setScale(scale, scale, scale);
    normalized.setPosition(-(left + right) * scale / 2, -bottom * scale, -(front + rear) * scale / 2);
    normalized.addChild(asset.scene);
    base.addChild(normalized);
    world.attachFoodProp(base);
    game.scope.use(asset);
  } catch (error) {
    asset.dispose();
    throw error;
  }
}
