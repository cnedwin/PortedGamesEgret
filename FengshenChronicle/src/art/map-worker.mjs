import { landscapePainters, loadRegion } from './landscape.mjs';
import { mapPages } from './map-pages.mjs';

let sheets;
self.onmessage = async ({data: {sources, id, map}}) => {
  try {
    if (sources) sheets = sources;
    await loadRegion(sheets, id);
    const painters = landscapePainters(sheets);
    const transfer = [], pages = [];
    for (const {image, ...placement} of mapPages(painters, id, map, (w, h) => new OffscreenCanvas(w, h))) {
      const {width, height} = image;
      const {data} = image.getContext('2d').getImageData(0, 0, width, height);
      transfer.push(data.buffer);
      pages.push({ placement, width, height, data });
      image.width = image.height = 0;
    }
    self.postMessage({pages}, transfer);
  } catch (error) {
    self.postMessage({error: error.message});
  }
};
