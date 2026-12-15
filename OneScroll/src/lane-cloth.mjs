import { Mesh3D, createGeometry3D, createLambertMaterial3D } from '@egret/engine/world3d';

// Pixel rectangles in the 512 by 896 woodcut and lettering atlas, measured from top left.
const patterns = {
  shop: [0, 0, 512, 150], tofu: [0, 152, 120, 358], tea: [124, 152, 122, 216],
  paper: [250, 152, 126, 216], wine: [380, 152, 130, 216],
  peaks: [124, 372, 192, 138], bamboo: [320, 372, 190, 138],
  水亭门: [0, 512, 512, 128], 南孔书屋: [0, 640, 512, 128], 许国石坊: [0, 768, 512, 128],
};

export function fabricUV(pattern, u, v) {
  const [x, y, w, h] = patterns[pattern];
  return [(x + 3 + (w - 6) * u) / 512, (y + 3 + (h - 6) * v) / 896];
}

export function fabricMaterial(texture) {
  return createLambertMaterial3D({ map: texture, vertexColors: true, side: 'double' });
}

export function plaque(parent, texture, name, x, y, z, width) {
  const w = width / 2, h = width / 8;
  const geometry = createGeometry3D({
    positions: [-w, h, 0, -w, -h, 0, w, h, 0, w, -h, 0],
    uvs: [...fabricUV(name, 0, 0), ...fabricUV(name, 0, 1),
      ...fabricUV(name, 1, 0), ...fabricUV(name, 1, 1)],
    indices: [0, 1, 2, 2, 1, 3],
  });
  const node = new Mesh3D(geometry, createLambertMaterial3D({ map: texture, color: texture ? 0xffffff : 0x6e503e }));
  node.name = name;
  node.setPosition(x, y, z);
  node.castShadow = false;
  return parent.addChild(node);
}
