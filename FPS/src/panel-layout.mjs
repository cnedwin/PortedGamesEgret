import { cropSceneModel, mergeSceneReliefs, repeatSceneModel } from './scene-modules.mjs';
import { BOXES } from './level.mjs';

export const FACADES = {
  plant: { west: -8, east: 16, north: -26, south: -8, height: 8 },
  office: { west: 22, east: 36, north: -20, south: 2, height: 4 },
};

// A single layout serves both the worker and the per-box fallback. Look up
// completed panels by their authored key, never by task completion order.
export function createPanelLayout(prepared, modules = new Map()) {
  const facades = new Map();
  const repeated = (role, source, axis, length, scale) => {
    const key = role + '/' + length.toFixed(3) + '/' + scale.toFixed(3);
    if (!modules.has(key)) modules.set(key, prepared?.get(key) ?? repeatSceneModel(source, axis, length, scale,
      { facadeTemplate: role === 'plant' || role === 'office' }));
    return { key, model: modules.get(key) };
  };
  // Lay a fixed-size window pattern across each full facade, then cut the
  // original passages out of that pattern. Individual wall runs never stretch it.
  const placeFacade = (wall, source) => {
    if (!source) return;
    if (prepared?.has(wall.kind)) {
      if (!facades.has(wall.kind)) facades.set(wall.kind, []);
      return;
    }
    const layout = FACADES[wall.kind], base = wall.y - wall.h / 2;
    let length, centre, segment, yaw, at;
    if (wall.z === layout.north || wall.z === layout.south) {
      const south = wall.z === layout.south;
      length = layout.east - layout.west;
      centre = (wall.x - (layout.west + layout.east) / 2) * (south ? 1 : -1);
      segment = wall.w;
      yaw = south ? 0 : Math.PI;
      at = [wall.x, 0, wall.z + (south ? 1 : -1) * wall.d / 2];
    } else if (wall.x === layout.west || wall.x === layout.east) {
      const east = wall.x === layout.east;
      length = layout.south - layout.north;
      centre = (wall.z - (layout.north + layout.south) / 2) * (east ? -1 : 1);
      segment = wall.d;
      yaw = east ? Math.PI / 2 : -Math.PI / 2;
      at = [wall.x + (east ? 1 : -1) * wall.w / 2, 0, wall.z];
    } else return;
    const scale = layout.height / (source.bounds[4] - source.bounds[1]);
    const template = repeated(wall.kind, source, 0, length, scale).model, bounds = template.bounds;
    const clipped = cropSceneModel(template, [centre - segment / 2, bounds[1] + base, bounds[2],
      centre + segment / 2, bounds[1] + base + wall.h, bounds[5]]);
    // Tangent generation splits seams. Preserve the resulting indices but
    // drop the temporary tangent channel before assembling the final facade.
    for (const part of clipped.meshes) part.geometry.removeAttribute('tangent');
    if (!facades.has(wall.kind)) facades.set(wall.kind, []);
    facades.get(wall.kind).push({ model: clipped, origin: [centre, 0, bounds[2]], at, yaw, depth: 0.14 / (bounds[5] - bounds[2]) });
  };

  const placePanel = (b, sourceModel, placeModel = () => {}) => {
    if (!sourceModel) return false;
    if (b.kind === 'container') {
      const alongX = b.along === 'x', length = alongX ? b.w : b.d;
      const scale = b.h / (sourceModel.bounds[4] - sourceModel.bounds[1]);
      placeModel('container', [b.x, b.y - b.h / 2, b.z], alongX ? b.d : b.w, b.h, length,
        alongX ? -Math.PI / 2 : Math.PI, { ...repeated('container', sourceModel, 2, length, scale), fit: 'height' });
      return true;
    }
    if (b.kind === 'barrier' || b.kind === 'sandbag') {
      const role = b.kind, length = Math.max(b.w, b.d), depth = Math.min(b.w, b.d);
      const source = sourceModel.bounds, sourceHeight = source[4] - source[1];
      const rows = role === 'sandbag' ? 2 : 1;
      const scale = b.h / rows / sourceHeight;
      const height = sourceHeight * scale;
      const yaw = b.d > b.w ? Math.PI / 2 : 0, base = b.y - b.h / 2;
      for (let row = 0; row < rows; row++) {
        placeModel(role, [b.x, base + row * height, b.z], length, height, depth, yaw,
          { ...repeated(role, sourceModel, 0, length, scale), fit: 'height' });
      }
      return true;
    }
    if (b.kind === 'crate') {
      const source = sourceModel.bounds;
      const scale = Math.min(b.w / (source[3] - source[0]), b.d / (source[5] - source[2]));
      const base = b.y - b.h / 2;
      placeModel('crate', [b.x, base, b.z], b.w, b.h, b.d, 0,
        { ...repeated('crate', sourceModel, 1, b.h, scale), fit: 'height' });
      return true;
    }
    return false;
  };

  function finishFacade(role, source) {
    const pieces = facades.get(role);
    const model = prepared?.get(role) ?? mergeSceneReliefs(source.name, pieces);
    pieces.length = 0;
    return model;
  }
  return { placePanel, placeFacade, facades, finishFacade };
}

/** Return just the final meshes for one GLB, without scene nodes or material copies. */
export function buildPanels(role, model) {
  const modules = new Map();
  const layout = createPanelLayout(undefined, modules);
  const facade = Object.hasOwn(FACADES, role);
  for (const box of BOXES) {
    if (box.kind !== role) continue;
    if (facade) layout.placeFacade(box, model);
    else layout.placePanel(box, model);
  }
  if (facade) {
    // The repeated window templates are intermediate geometry only.
    modules.clear();
    if (layout.facades.has(role)) modules.set(role, layout.finishFacade(role, model));
  }
  return modules;
}
