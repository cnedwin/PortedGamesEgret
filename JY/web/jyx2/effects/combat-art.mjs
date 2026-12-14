import { createImageData2D } from '@egret/engine';
import { technique } from './dream-techniques.mjs';
import { bakePage } from './dream-atlas.mjs';

const width = 96, height = 46;
export const combatArtGroup = 'remastered-combat';
export const impactArtId = magicId => 10_000 + magicId;

// The first two IDs and logical anchor are the original public pair.
// Additional poses are only leased on the flat battle board.
const poses = [
  ['trail', .12], ['hit', .085], ['gather', .54], ['gather', .91],
  ['trail', .01], ['trail', .32], ['trail', .65], ['hit', .36],
];

export function combatPoseId({ magicId, phase, t }) {
  if (phase === 'hit') return t < .23 ? impactArtId(magicId) : 70_000 + magicId;
  if (phase === 'gather') return (t < .77 ? 20_000 : 30_000) + magicId;
  return (t < .06 ? 40_000 : t < .22 ? 0 : t < .48 ? 50_000 : 60_000) + magicId;
}

function addPage(textures, cells, density) {
  const columns = Math.min(cells.length, 4);
  const w = width * density, h = height * density;
  const pageWidth = w * columns, pageHeight = h * Math.ceil(cells.length / columns);
  let image;
  // Geometry-only arenas never need to allocate or duplicate these pixels.
  // No global cache: releasing the view's maps also releases unbaked pages.
  for (const [i, cell] of cells.entries()) {
    cell.region = { x: i % columns * w, y: Math.floor(i / columns) * h, width: w, height: h };
    textures.set(cell.id, {
      get image() {
        return image ??= createImageData2D({ width: pageWidth, height: pageHeight,
          pixels: bakePage(pageWidth, pageHeight, cells, density) });
      },
      dx: width / 2, dy: height / 2, region: cell.region, scale: 1 / density,
    });
  }
}

export function createCombatArt(usedMagics, density = 1, animated = false) {
  const textures = new Map();
  const scale = Number.isFinite(density) ? Math.max(1, Math.min(3, Math.round(density))) : 1;
  let cells = [];
  for (const id of new Set(usedMagics)) {
    const style = technique(id);
    if (!style) continue;
    for (let i = 0; i < (animated ? poses.length : 2); i++) {
      const [phase, at] = poses[i];
      cells.push({ id: i * 10_000 + id, style, phase, at });
    }
    if (cells.length === 8) {
      addPage(textures, cells, scale);
      cells = [];
    }
  }
  if (cells.length) addPage(textures, cells, scale);
  return textures;
}
