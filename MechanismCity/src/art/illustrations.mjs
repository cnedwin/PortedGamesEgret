import { Bitmap } from '@egret/engine';

const CHAPTER_ART = ['outer-city.jpg', 'waterworks.jpg', 'citadel.jpg'];

export function createIllustrations(game) {
  // BrowserGame recognises each encoded format and owns the deduplicated leases.
  const load = path => game.loadTexture(new URL('../../art/' + path, import.meta.url).href);
  return {
    cover: () => load('illustrations/gate.webp'),
    heart: () => load('illustrations/heart.webp'),
    speakers: () => load('illustrations/speakers.webp'),
    chapter: (index) => load('scenery/' + CHAPTER_ART[index]),
    mechanisms: () => load('mechanisms.png'),
  };
}

/** Place a cropped illustration without stretching it, using the shared texture lease. */
export function placeIllustration(container, scope, texture, { x = 0, y = 0, width = 960, height = 540, focus = 0.5, focusX = 0.5 } = {}) {
  const image = scope.use(new Bitmap(texture));
  const sourceWidth = Math.min(image.naturalWidth, Math.floor(image.naturalHeight * width / height));
  const sourceHeight = Math.min(image.naturalHeight, Math.floor(image.naturalWidth * height / width));
  image.sourceRect = { x: Math.floor((image.naturalWidth - sourceWidth) * focusX), y: Math.floor((image.naturalHeight - sourceHeight) * focus),
    width: sourceWidth, height: sourceHeight };
  image.x = x;
  image.y = y;
  image.scaleX = width / sourceWidth;
  image.scaleY = height / sourceHeight;
  return container.addChild(image);
}
