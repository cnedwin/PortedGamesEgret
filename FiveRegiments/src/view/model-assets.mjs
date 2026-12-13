import { loadGltf3D } from '@egret/engine/world3d';
import { bitmapOptions } from './mobile-textures.mjs';

// Keep sources alive until disposal unless the WebGL2 uploader has both
// confirmed a resident copy and retained the compressed recovery source.
export async function decodeModel(buffer, bitmap = createImageBitmap, uploader, defer = false) {
  const images = new Map();
  let retired = false;
  const release = () => {
    retired = true;
    for (const image of images.keys()) image.close?.();
    images.clear();
  };
  async function decodeImage({ bytes, mimeType }) {
    const blob = new Blob([bytes], { type: mimeType });
    const image = defer ? { width: 1, height: 1, data: new Uint8Array([255, 255, 255, 255]) } : await bitmap(blob, bitmapOptions);
    if (retired) image.close?.();
    else images.set(image, uploader ? blob : null);
    return image;
  }
  let asset;
  try {
    asset = await loadGltf3D(new Uint8Array(buffer), { decodeImage });
    async function prepare() {
      for (const texture of asset.textures) {
        let image = texture.source;
        const blob = images.get(image);
        if (!blob) continue;
        if (defer) {
          const decoded = await bitmap(blob, bitmapOptions);
          if (retired) { decoded.close(); return; }
          texture.setSource(decoded);
          images.delete(image);
          image = decoded;
          images.set(decoded, null);
        }
        if (asset.textures.filter(t => t.source === image).length === 1 && uploader.upload(texture, image, blob)) {
          images.delete(image);
        }
      }
      defer = false;
    }
    if (uploader && !defer) await prepare();
    return {
      scene: asset.scene,
      prepare: defer ? prepare : undefined,
      dispose() {
        if (retired) return;
        try { asset.dispose(); } finally { release(); }
      }
    };
  } catch (error) {
    // A sibling image can finish after the GLB has already failed.
    try { asset?.dispose(); } finally { release(); }
    throw error;
  }
}

// During a transition the outgoing and incoming places can reference the
// same prop. Retire its GPU resources only after the last place is gone.
export function createPropCache() {
  const entries = new Map();
  return (key, load, temporary) => {
    let entry = entries.get(key);
    if (!entry) {
      entry = { promise: load(), users: 0 };
      entries.set(key, entry);
      entry.promise.catch(() => { if (entries.get(key) === entry) entries.delete(key); });
    }
    entry.users++;
    let active = true;
    return {
      promise: entry.promise,
      dispose() {
        if (!active) return;
        active = false;
        if (--entry.users || !temporary || entries.get(key) !== entry) return;
        entries.delete(key);
        entry.promise.then(prop => prop.asset.dispose(), () => {});
      }
    };
  };
}
