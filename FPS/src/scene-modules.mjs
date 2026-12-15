import { Attribute3D, Geometry3D, createGeometry3D, mat4Identity, vec3TransformMat4 } from '@egret/engine/world3d';

function clip(vertices, axis, boundary, keepGreater) {
  // Section vertices stay read-only. Most faces are wholly on one side of a plane:
  // skip allocation/interpolation in those cases, and keep the original order.
  let inside = 0;
  for (const vertex of vertices) {
    if (keepGreater ? vertex[axis] >= boundary : vertex[axis] <= boundary) inside++;
  }
  if (inside === vertices.length) return vertices;
  if (inside === 0) return [];
  const output = [];
  for (let index = 0; index < vertices.length; index++) {
    const a = vertices[index], b = vertices[(index + 1) % vertices.length];
    const insideA = keepGreater ? a[axis] >= boundary : a[axis] <= boundary;
    const insideB = keepGreater ? b[axis] >= boundary : b[axis] <= boundary;
    if (insideA) output.push(a);
    if (insideA !== insideB) {
      const t = (boundary - a[axis]) / (b[axis] - a[axis]);
      output.push(a.map((value, component) => value + (b[component] - value) * t));
    }
  }
  return output;
}

const IDENTITY = mat4Identity(new Float32Array(16));

function grow(buffer, size) {
  const next = new buffer.constructor(Math.max(size, buffer.length * 2));
  next.set(buffer);
  return next;
}

function buildSections(model, sections, facadeTemplate = false) {
  // The original clipping contract ignores every nonfinite plane, including
  // opposite infinities and NaN. Normalize once for the broad rejection path.
  const clippedSections = sections.map(section => ({ ...section,
    range: section.range.map((value, axis) => Number.isFinite(value) ? value : axis < 3 ? -Infinity : Infinity) }));
  const bounds = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  const point = new Float32Array(3);
  const meshes = model.meshes.map(part => {
    const position = part.geometry.getAttribute('position').data;
    const normal = part.geometry.getAttribute('normal')?.data;
    const uv = part.geometry.getAttribute('uv')?.data;
    const faces = part.geometry.index?.data ?? Array.from({ length: position.length / 3 }, (_, index) => index);
    // Reused indices refer to the same immutable source tuple. A flat, local
    // cache retains the original double-precision normal/UV values without
    // keeping a large object graph alive across every face of this part.
    // Already assembled walls are in the crop frame. Reject whole faces by
    // their source XYZ before reading their other attributes. An expanded
    // wall is almost de-indexed, so a full tuple cache here costs more than
    // the handful of shared corners it would save on every doorway.
    const m = part.matrix;
    const localRange = clippedSections.length === 1 && position instanceof Float32Array &&
      IDENTITY.every((v, i) => v === m[i]) ? clippedSections[0].range : null;
    const vertexCount = position.length / 3, reuse = !localRange && faces.length > vertexCount;
    const tuples = reuse ? new Float64Array(vertexCount * 8) : undefined;
    const converted = reuse ? new Uint8Array(vertexCount) : undefined;
    // Keep the output in native precision. Interpolation and bounds stay
    // in double precision until the same final Float32 conversion as before.
    const capacity = localRange ? Math.min(faces.length, 4096) : faces.length;
    let positions = new Float32Array(capacity * 3), normals = new Float32Array(capacity * 3);
    let uvs = new Float32Array(capacity * 2), indices = new Uint32Array(capacity);
    let vertices = 0, corners = 0;
    // Only clipping intersections allocate new tuples. The three source
    // corners can be reused after the previous face's output has been consumed.
    const triangle = [new Array(8), new Array(8), new Array(8)];
    for (let face = 0; face < faces.length; face += 3) {
      if (localRange) {
        const i = faces[face] * 3, j = faces[face + 1] * 3, k = faces[face + 2] * 3;
        if (Math.max(position[i], position[j], position[k]) < localRange[0] ||
            Math.min(position[i], position[j], position[k]) > localRange[3] ||
            Math.max(position[i+1], position[j+1], position[k+1]) < localRange[1] ||
            Math.min(position[i+1], position[j+1], position[k+1]) > localRange[4] ||
            Math.max(position[i+2], position[j+2], position[k+2]) < localRange[2] ||
            Math.min(position[i+2], position[j+2], position[k+2]) > localRange[5]) continue;
      }
      for (let corner = 0; corner < 3; corner++) {
        const vertex = faces[face + corner], tuple = triangle[corner], at = vertex * 8;
        if (converted?.[vertex]) {
          for (let component = 0; component < 8; component++) tuple[component] = tuples[at + component];
        } else {
          const offset = vertex * 3;
          if (localRange) {
            // Adding positive zero matches the identity transform at -0.
            point[0] = position[offset] + 0;
            point[1] = position[offset + 1] + 0;
            point[2] = position[offset + 2] + 0;
          } else {
            point.set(position.subarray(offset, offset + 3));
            vec3TransformMat4(point, point, m);
          }
          const nx = normal ? normal[offset] : 0, ny = normal ? normal[offset + 1] : 1, nz = normal ? normal[offset + 2] : 0;
          tuple[0] = point[0]; tuple[1] = point[1]; tuple[2] = point[2];
          tuple[3] = m[0] * nx + m[4] * ny + m[8] * nz;
          tuple[4] = m[1] * nx + m[5] * ny + m[9] * nz;
          tuple[5] = m[2] * nx + m[6] * ny + m[10] * nz;
          tuple[6] = uv?.[vertex * 2] ?? 0; tuple[7] = uv?.[vertex * 2 + 1] ?? 0;
          if (tuples) {
            for (let component = 0; component < 8; component++) tuples[at + component] = tuple[component];
            converted[vertex] = 1;
          }
        }
      }
      const [a, b, c] = triangle;
      const minX = Math.min(a[0], b[0], c[0]), maxX = Math.max(a[0], b[0], c[0]);
      const minY = Math.min(a[1], b[1], c[1]), maxY = Math.max(a[1], b[1], c[1]);
      const minZ = Math.min(a[2], b[2], c[2]), maxZ = Math.max(a[2], b[2], c[2]);
      for (const { range, offset, scale } of clippedSections) {
        // A disjoint triangle cannot survive the six clipping planes. Equality
        // remains inside, so boundary vertices and the original triangulation stay exact.
        if (maxX < range[0] || minX > range[3] || maxY < range[1] || minY > range[4] || maxZ < range[2] || minZ > range[5]) continue;
        let polygon = triangle;
        if (minX < range[0] || minY < range[1] || minZ < range[2] ||
            maxX > range[3] || maxY > range[4] || maxZ > range[5]) {
          for (let axis = 0; axis < 3 && polygon.length; axis++) {
            if (Number.isFinite(range[axis])) polygon = clip(polygon, axis, range[axis], true);
            if (Number.isFinite(range[axis + 3])) polygon = clip(polygon, axis, range[axis + 3], false);
          }
        }
        if (polygon.length < 3) continue;
        const base = vertices, needed = vertices + polygon.length;
        if (needed * 3 > positions.length) {
          positions = grow(positions, needed * 3);
          normals = grow(normals, needed * 3);
          uvs = grow(uvs, needed * 2);
        }
        for (const vertex of polygon) {
          for (let component = 0; component < 3; component++) {
            const value = (vertex[component] + offset[component]) * scale;
            positions[vertices * 3 + component] = value;
            bounds[component] = Math.min(bounds[component], value);
            bounds[component + 3] = Math.max(bounds[component + 3], value);
          }
          const magnitude = Math.hypot(vertex[3], vertex[4], vertex[5]) || 1;
          normals[vertices * 3] = vertex[3] / magnitude;
          normals[vertices * 3 + 1] = vertex[4] / magnitude;
          normals[vertices * 3 + 2] = vertex[5] / magnitude;
          uvs[vertices * 2] = vertex[6];
          uvs[vertices * 2 + 1] = vertex[7];
          vertices++;
        }
        const count = corners + (polygon.length - 2) * 3;
        if (count > indices.length) indices = grow(indices, count);
        for (let corner = 1; corner < polygon.length - 1; corner++) {
          indices[corners++] = base;
          indices[corners++] = base + corner;
          indices[corners++] = base + corner + 1;
        }
      }
    }
    const geometry = createGeometry3D({
      positions: positions.subarray(0, vertices * 3), normals: normals.subarray(0, vertices * 3),
      uvs: uvs.subarray(0, vertices * 2), indices: indices.subarray(0, corners),
    });
    // Cropping emits independent triangles; it consumes no tangent data.
    // Keep normal seam handling on every rendered mesh and every final merge.
    if (!facadeTemplate && part.material.normalMap) geometry.computeTangents();
    return { geometry, material: part.material,
      matrix: mat4Identity(new Float32Array(16)) };
  }).filter(part => part.geometry.drawCount > 0);
  return { name: model.name, bounds, meshes, parts: {} };
}

/** Crop a facade around its original doorways without rescaling the window pattern. */
export function cropSceneModel(model, range) {
  return buildSections(model, [{ range, offset: [0, 0, 0], scale: 1 }]);
}

/** Merge clipped facade reliefs into one static draw per authored material. */
export function mergeSceneReliefs(name, pieces) {
  const groups = new Map(), bounds = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  // The merged lengths are known, so fill the engine-owned typed arrays
  // directly. Keep material insertion order and preserve each source seam.
  for (const { model } of pieces) {
    for (const { geometry, material } of model.meshes) {
      if (!groups.has(material)) groups.set(material, { vertices: 0, corners: 0 });
      const group = groups.get(material);
      group.vertices += geometry.vertexCount;
      group.corners += geometry.index.data.length;
    }
  }
  for (const group of groups.values()) {
    group.positions = new Float32Array(group.vertices * 3);
    group.normals = new Float32Array(group.vertices * 3);
    group.uvs = new Float32Array(group.vertices * 2);
    group.indices = group.vertices > 65535 ? new Uint32Array(group.corners) : new Uint16Array(group.corners);
    group.base = group.cursor = 0;
  }
  for (const { model, origin, at, yaw, depth } of pieces) {
    const cosine = Math.cos(yaw), sine = Math.sin(yaw);
    for (const part of model.meshes) {
      const group = groups.get(part.material), base = group.base;
      const positions = part.geometry.getAttribute('position').data, normals = part.geometry.getAttribute('normal').data;
      const uv = part.geometry.getAttribute('uv').data, indices = part.geometry.index.data;
      for (let index = 0; index < positions.length; index += 3) {
        const x = positions[index] - origin[0], y = positions[index + 1], z = (positions[index + 2] - origin[2]) * depth + 0.016;
        const a = at[0] + cosine * x + sine * z, b = at[2] - sine * x + cosine * z;
        const nx = normals[index], ny = normals[index + 1], nz = normals[index + 2] / depth;
        const length = Math.hypot(nx, ny, nz) || 1, dst = base * 3 + index;
        group.positions[dst] = a;
        group.positions[dst + 1] = y;
        group.positions[dst + 2] = b;
        group.normals[dst] = (cosine * nx + sine * nz) / length;
        group.normals[dst + 1] = ny / length;
        group.normals[dst + 2] = (-sine * nx + cosine * nz) / length;
        bounds[0] = Math.min(bounds[0], a); bounds[3] = Math.max(bounds[3], a);
        bounds[1] = Math.min(bounds[1], y); bounds[4] = Math.max(bounds[4], y);
        bounds[2] = Math.min(bounds[2], b); bounds[5] = Math.max(bounds[5], b);
      }
      group.uvs.set(uv, base * 2);
      for (let i = 0; i < indices.length; i++) group.indices[group.cursor++] = base + indices[i];
      group.base += part.geometry.vertexCount;
      part.geometry.dispose();
    }
  }
  const meshes = [...groups].map(([material, arrays]) => {
    const geometry = new Geometry3D()
      .setAttribute('position', new Attribute3D(arrays.positions, 3))
      .setAttribute('uv', new Attribute3D(arrays.uvs, 2))
      .setAttribute('normal', new Attribute3D(arrays.normals, 3))
      .setIndex(arrays.indices);
    if (material.normalMap) geometry.computeTangents();
    return { geometry, material, matrix: mat4Identity(new Float32Array(16)) };
  });
  return { name, bounds, meshes, parts: {} };
}

/**
 * Repeat complete source panels with their UVs and PBR material. End caps keep
 * their original proportions. The caller caches each manufactured length.
 */
export function repeatSceneModel(model, axis, length, scale, { facadeTemplate = false } = {}) {
  const min = model.bounds[axis], max = model.bounds[axis + 3], span = max - min;
  const target = length / scale, cap = Math.min(span * 0.18, target * 0.22);
  const middle = Math.min(span * 0.28, target - cap * 2);
  const bands = [[min, min + cap, -target / 2], [max - cap, max, target / 2 - cap]];
  for (let at = -target / 2 + cap; at < target / 2 - cap - 1e-7; at += middle) {
    const size = Math.min(middle, target / 2 - cap - at);
    bands.push([(min + max - middle) / 2, (min + max - middle) / 2 + size, at]);
  }
  const sections = bands.map(([start, end, destination]) => {
    const range = [-Infinity, -Infinity, -Infinity, Infinity, Infinity, Infinity], offset = [0, 0, 0];
    range[axis] = start;
    range[axis + 3] = end;
    offset[axis] = destination - start;
    return { range, offset, scale };
  });
  return buildSections(model, sections, facadeTemplate);
}
