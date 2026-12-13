import {
  Mesh3D, RenderTarget3D, Scene3D, createOrthographicCamera3D, createPlaneGeometry3D, createUnlitMaterial3D
} from '@egret/engine/world3d';

export const bitmapOptions = { colorSpaceConversion: 'none', premultiplyAlpha: 'none' };

// RGBA8, including the exact mip tail used by the 7.2.5 WebGL2 backend.
function allocation(texture, image) {
  let {width, height} = image, bytes = 0;
  for (;;) {
    bytes += width * height * 4;
    if (!texture.mipmaps || (width === 1 && height === 1)) return bytes;
    width = Math.max(1, width >> 1);
    height = Math.max(1, height >> 1);
  }
}

// Use World3D itself to upload one full-size map at a time. The tiny
// offscreen destination only samples it, never replaces the original map.
export function createMobileTextures(renderer) {
  const scene = new Scene3D(), camera = createOrthographicCamera3D({ height: 1 });
  camera.setPosition(0, 0, 1);
  const material = createUnlitMaterial3D();
  const mesh = new Mesh3D(createPlaneGeometry3D(), material);
  mesh.castShadow = mesh.receiveShadow = false;
  scene.addChild(mesh);
  const target = new RenderTarget3D(1, 1, { depth: false });
  const sources = new Map();
  let disposed = false;
  function upload(texture, image, blob) {
    const memory = renderer.info.textureResidency;
    if (!memory || renderer.isContextLost || disposed) return false;
    const before = memory.residentBytes;
    material.map = texture;
    try {
      if (!renderer.render(scene, camera, target) || renderer.isContextLost ||
          memory.residentBytes - before !== allocation(texture, image)) return false;
    } finally {
      material.map = undefined;
    }
    if (!sources.has(texture)) {
      sources.set(texture, blob);
      texture.onDispose(() => sources.delete(texture));
    }
    image.close();
    return true;
  }
  return {
    upload,
    async restore() {
      // The Play view stays paused until every texture still in use has
      // an original source again. Keep a bitmap if upload isn't confirmed.
      for (const [texture, blob] of [...sources]) {
        if (disposed || renderer.isContextLost) return;
        if (texture.isDisposed) continue;
        const image = await createImageBitmap(blob, bitmapOptions);
        if (texture.isDisposed || disposed) { image.close(); continue; }
        texture.setSource(image);
        if (!upload(texture, image, blob)) texture.onDispose(() => image.close());
      }
    },
    dispose() {
      disposed = true;
      sources.clear();
      mesh.geometry.dispose();
      material.dispose();
      target.dispose();
    }
  };
}
