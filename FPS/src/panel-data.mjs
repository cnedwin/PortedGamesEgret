// Keep material and texture ownership on the render thread. The cuts only
// need to know when Egret should compute tangents for the final normal map.
import { Attribute3D, Geometry3D } from '@egret/engine/world3d';

export function packPanel(model, materials, transfers) {
  const meshes = model.meshes.map(({ geometry, material, matrix }) => {
    const slot = materials.indexOf(material);
    if (slot < 0) throw Error('Station panel lost its source material');
    const attributes = [];
    for (const [key, attr] of geometry.attributes) {
      if (!transfers && !['position', 'normal', 'uv'].includes(key)) continue;
      attributes.push([key, attr.data, attr.itemSize, attr.normalized]);
      transfers?.add(attr.data.buffer);
    }
    const index = geometry.index?.data;
    if (index) transfers?.add(index.buffer);
    return { slot, matrix, attributes, index };
  });
  return { name: model.name, bounds: model.bounds, meshes };
}

export function unpackPanel(packet, materials) {
  const meshes = packet.meshes.map(({ slot, matrix, attributes, index }) => {
    const geometry = new Geometry3D();
    for (const [key, data, size, normalized] of attributes)
      geometry.setAttribute(key, new Attribute3D(data, size, normalized));
    if (index) geometry.setIndex(index);
    if (!materials[slot]) throw Error('Invalid station panel material');
    return { geometry, material: materials[slot], matrix };
  });
  return { name: packet.name, bounds: packet.bounds, meshes, parts: {} };
}
