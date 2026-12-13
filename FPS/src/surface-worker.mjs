// The station and sky use the very same procedural art as the synchronous path.
// Transfer the buffers once. The worker owns no canvas and creates no GPU device.
import {createSurfaces, skyTexture} from './textures.mjs';

const faces=skyTexture([.72,.4,.56]).faces;
const transfer=faces.map(face=>face.data.buffer);
const surfaces={};
for(const [label,{map,normalMap}] of Object.entries(createSurfaces())){
  surfaces[label]=[map.source,normalMap.source];
  transfer.push(map.source.data.buffer,normalMap.source.data.buffer);
}
self.postMessage({faces,surfaces},transfer);
