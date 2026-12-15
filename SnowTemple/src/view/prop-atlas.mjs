import { Texture3D } from '@egret/engine/world3d';
import { assetDeadline } from './asset-deadline.mjs';

const PATH = 'prop-surfaces/';
const FILES = [['map', 'color', 'srgb'], ['normalMap', 'normal', 'linear'], ['metallicRoughnessMap', 'metalrough', 'linear']];

/** A disposable map set shared by all sculpted props. A failed optional load leaves vertex colour available. */
export async function loadPropAtlas(assets, level, pageSignal) {
  const size = level === 'low' ? 'low' : 'high';
  const deadline = assetDeadline(pageSignal, 8000, 'Prop map request timed out');
  const { signal } = deadline;
  const loaded = [];
  const dispose = () => {
    for (const { texture, image } of loaded.splice(0)) {
      texture.dispose();
      image.close?.();
    }
  };
  try {
    const ready = await Promise.allSettled(FILES.map(async ([slot, file, colorSpace]) => {
      signal.throwIfAborted();
      const { status, bytes } = await assets.readBytes(PATH + size + '-' + file + '.png', { signal });
      if (status < 200 || status >= 300) throw Error('Prop map HTTP ' + status);
      signal.throwIfAborted();
      const image = await assets.decodeImage(bytes, { mimeType: 'image/png', signal });
      try {
        signal.throwIfAborted();
        const texture = new Texture3D(image, { colorSpace, mipmaps: true, wrapS: 'clamp', wrapT: 'clamp', anisotropy: 2 });
        return { slot, texture, image };
      } catch (error) {
        image.close?.();
        throw error;
      }
    }));
    loaded.push(...ready.filter(item => item.status === 'fulfilled').map(item => item.value));
    if (signal.aborted || loaded.length !== FILES.length) {
      dispose();
      pageSignal?.throwIfAborted();
      return null;
    }
    const maps = Object.fromEntries(loaded.map(({ slot, texture }) => [slot, texture]));
    return { maps, dispose };
  } finally {
    deadline.dispose();
  }
}
