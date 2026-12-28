// The sculpted models: one packed file, read once, turned into geometry the renderer can draw.
// They are made by tools/models.mjs; see tools/sculpt.mjs for how.
import { Attribute3D, createGeometry3D } from '@egret/engine/world3d';
import { hasPropSurface, propSurfaceGeometry } from './prop-surface.mjs';
import { loadModelPack } from './model-pack.mjs';
import { assetDeadline } from './asset-deadline.mjs';

// The quantized colour channel has 256 inputs. Cache the same Float32 result used by the vertex format.
const linearColor = Float32Array.from({ length: 256 }, (_, value) => Math.pow(value / 255, 2.2));

/** Read scene geometry and the stock body of any character unavailable as a GLB. */
export async function loadModels(assets, level = 'high', replacementBodies, signal, { mark, yieldTask, onProgress } = {}) {
  mark?.('scene.request');
  const { index, skip, spans } = await loadModelPack(assets, level, replacementBodies, signal, onProgress);
  mark?.('scene.unpack.begin');
  const models = {};
  const sliceMs = 8;
  let deadline = yieldTask && performance.now() + sliceMs;
  for (const [name, info] of Object.entries(index)) {
    if (skip.has(name)) continue;
    if (yieldTask && performance.now() >= deadline) {
      await yieldTask();
      signal?.throwIfAborted();
      deadline = performance.now() + sliceMs;
    }
    const { bin, offset } = spans.find(({ bin, offset }) =>
      info.offset >= offset && info.offset + info.bytes <= offset + bin.byteLength);
    // The SDK also extracts this decoder from the vertex count onward.
    const n = info.count;
    const textured = hasPropSurface(name);
    let at = info.offset - offset;
    const take = (Type, length) => {
      const view = new Type(bin, at, length);
      at += Math.ceil((length * Type.BYTES_PER_ELEMENT) / 4) * 4;
      return view;
    };
    const steps = take(Uint16Array, n * 3),
      normal = take(Int8Array, n * 3),
      colour = take(Uint8Array, n * 3),
      stuff = take(Uint8Array, n),
      uvs = textured ? null : new Float32Array(n * 2),
      positions = new Float32Array(n * 3),
      normals = new Float32Array(n * 3),
      colors = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i++) {
      positions[i] = info.lo[i % 3] + (steps[i] / 65535) * info.size[i % 3];
      normals[i] = normal[i] / 127;
      colors[i] = linearColor[colour[i]];
    }
    // Seal the rattan under a dark lacquer. Apply the woven rings once in
    // bind space, keeping their scale constant through a shield bash.
    if (name === 'rattan') {
      for (let i = 0; i < positions.length; i += 3) {
        const x = positions[i] - .05, y = positions[i+1], r = Math.hypot(x,y);
        if (r < .097 || r > .368 || positions[i+2] < .088) continue;
        const angle = Math.atan2(y,x);
        const braid = .5 + .5 * Math.sin(168*r + .95*Math.cos(24*angle));
        const knot = .5 + .5 * Math.cos(16*angle + 6*Math.sin(23*r));
        const edge = Math.abs(r-.318) < .021 || Math.abs(r-.142) < .014;
        const dye = edge ? .25 : .32 + .48*braid + .18*knot;
        colors[i] *= dye;
        colors[i+1] *= edge ? .09 : dye*.76;
        colors[i+2] *= edge ? .1 : dye*.72;
      }
    }
    // A stable place for fine pattern to be drawn from: the sculpted position seen a little from the side,
    // with what the point is made of carried in the whole part of the first number.
    if (uvs) for (let i = 0; i < n; i++) {
      uvs[i * 2] = stuff[i] * 16 + 4 + positions[i * 3] + positions[i * 3 + 2] * 0.37;
      uvs[i * 2 + 1] = positions[i * 3 + 1] + positions[i * 3 + 2] * 0.21;
    }
    const joints = info.skinned ? take(Uint8Array, n * 4) : null,
      weights = info.skinned ? take(Uint8Array, n * 4) : null,
      indices = take(info.wide ? Uint32Array : Uint16Array, info.indices),
      geometry = createGeometry3D(textured ? propSurfaceGeometry(info, positions, normals, colors, indices, stuff) :
        { positions, normals, colors, uvs, indices: info.wide ? indices : Uint32Array.from(indices) });
    if (joints) {
      geometry.setAttribute('joints', new Attribute3D(Uint16Array.from(joints), 4));
      geometry.setAttribute('weights', new Attribute3D(Float32Array.from(weights, (w) => w / 255), 4));
    }
    models[name] = geometry;
  }
  mark?.('scene.unpack.end');
  return models;
}

/** Shared stock bodies, needed only when an external character is unavailable. */
export async function loadStockCharacters(assets, pageSignal) {
  // With no external body, these bytes are the only playable fallback.
  const deadline = assetDeadline(pageSignal, 20000, 'Stock character request timed out', 30000, assets.recoveryIdleMs);
  try {
    return await loadModels(assets, 'stock-characters', undefined, deadline.signal, { onProgress: deadline.progress });
  } finally {
    deadline.dispose();
  }
}
