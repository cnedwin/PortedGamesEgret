// Optional external bodies are packed in the same bind pose as the game's existing figures.
import { createAssetRef, createAssetType } from '@egret/engine';
import { Attribute3D, Mesh3D, createGeometry3D, createStandardMaterial3D, loadGltf3D } from '@egret/engine/world3d';
import { BONES, YARD_BONES, fitGarment } from './rig.mjs';
import { assetDeadline } from './asset-deadline.mjs';

const PATH = 'characters/';
const ROLES = ['hero', 'lu', 'blade', 'shield', 'bow'];
const LEVELS = ['high', 'mid', 'low'];
const CHARACTER_BODY = createAssetType('snowtemple.character-body', (value) =>
  value !== null && typeof value === 'object' && ROLES.includes(value.kind) &&
  (typeof value.error === 'string' || (value.parts?.length > 0 && typeof value.dispose === 'function')));
const registered = new WeakMap();
const requestLimits = new WeakMap();

function bodyParts(root, palette) {
  const parts = [];
  root.traverse((node) => {
    if (!(node instanceof Mesh3D)) return;
    const bones = node.skeleton?.bones;
    const joints = node.geometry.getAttribute('joints');
    const weights = node.geometry.getAttribute('weights');
    if (node.isInstanced || bones?.length !== palette.length ||
        !bones.every((bone, index) => bone.name === palette[index]) ||
        !joints || !weights || joints.data.length !== weights.data.length ||
        joints.data.some((joint) => joint >= palette.length)) {
      throw Error('Character skin does not match the game rig');
    }
    node.updateWorldMatrix();
    if (node.matrixWorld.some((value, index) => Math.abs(value - (index % 5 === 0 ? 1 : 0)) > 0.0001)) {
      throw Error('Character mesh must use the game bind space');
    }
    parts.push({ mesh: node, geometry: node.geometry, material: node.material });
  });
  if (!parts.length) throw Error('Character has no body mesh');
  return parts;
}

// The neck wrap stays sewn to the collar. Only its two loose ends take the
// cloak motion. One opaque skinned draw, no alpha sort or per-frame simulation.
function winterWrap(level) {
  const positions = [], uvs = [], colors = [], indices = [], joints = [], weights = [];
  const spine = BONES.indexOf('spine'), cloak = BONES.indexOf('cloak');
  const fine = level !== 'low', steps = fine ? 32 : 20;
  function vertex(x, y, z, shade, thread, loose = 0) {
    positions.push(x, y, z);
    uvs.push(1 + x + .4*z, y + .25*z);
    colors.push(shade * .178 + thread * .134, shade * .009 + thread * .075, shade * .007 + thread * .028);
    joints.push(spine, cloak, 0, 0);
    weights.push(1 - loose, loose, 0, 0);
  }
  function quad(a, b, stride) {
    indices.push(a, b, a + stride, b, b + stride, a + stride);
  }
  // Uneven, diagonal folds, with a narrow ochre selvedge on the bottom turn.
  const folds = [[1.531,.144,.45],[1.542,.158,.75],[1.552,.161,.96],[1.56,.151,.64],
    [1.573,.146,.38],[1.592,.15,.88],[1.601,.141,1],[1.619,.127,.62],[1.613,.084,.28]];
  for (const [row, [y, radius, shade]] of folds.entries()) {
    for (let k = 0; k < steps; k++) {
      const a = k * 2 * Math.PI / steps;
      const pleat = Math.sin(6*a + .34*row) + .64*Math.sin(9*a - .5*row);
      const r = radius + .004*pleat + .006*Math.sin(3*a + row*.25);
      const rise = .014 * Math.sin(a + row * .32) - .017 * Math.cos(a);
      vertex((r + .019) * Math.sin(a), y + rise, -.11 + (r - .015) * Math.cos(a), shade*(.81 + .16*pleat), row === 1 ? .63 : 0);
      if (row) quad((row-1)*steps+k, (row-1)*steps+(k+1)%steps, steps);
    }
  }
  for (const side of [-1, 1]) {
    const start = positions.length / 3, rows = fine ? 16 : 11, cols = fine ? 8 : 6;
    for (let j = 0; j <= rows; j++) {
      const t = j / rows;
      for (let k = 0; k <= cols; k++) {
        const u = k / cols - .5;
        const fold = Math.sin(8*u + t*5 + side);
        const x = side * (.032 + .093*t) + .027*Math.sin(6*t) + u*(.084 + .021*t);
        const y = 1.597 - (side > 0 ? .54 : .4)*t + t*t*(.045*u*side + .031*(.5-Math.abs(u)));
        const z = -.227 - .097*Math.sin(t*1.88) - .018*Math.sin(10*t) - .012*fold*t;
        vertex(x, y, z, .66 + .24*fold, j === rows-1 || k === 0 || k === cols ? .62 : 0,
          t*t*(3-2*t));
        if (k < cols && j < rows) {
          const i = start + j*(cols+1) + k;
          quad(i, i+1, cols+1);
        }
      }
    }
  }
  const geometry = createGeometry3D({ positions, colors, indices, uvs });
  geometry.setAttribute('joints', new Attribute3D(Uint16Array.from(joints), 4));
  geometry.setAttribute('weights', new Attribute3D(Float32Array.from(weights), 4));
  const material = createStandardMaterial3D({ vertexColors: true, roughness: .93, side: 'double' });
  material.name = 'winter-wrap';
  return { geometry, material };
}

async function loadCharacter(assets, kind, level, { signal, progress, received }) {
  const images = [];
  let asset, wrap, abandoned = false;
  const dispose = () => {
    if (abandoned) return;
    abandoned = true;
    try {
      wrap?.geometry.dispose();
      wrap?.material.dispose();
      asset?.dispose();
    } finally {
      for (const image of images.splice(0)) image.close?.();
    }
  };
  try {
    signal.throwIfAborted();
    const { status, bytes } = await assets.readBytes(PATH + kind + '-' + level + '.glb', { signal, onProgress: progress });
    received();
    if (status < 200 || status >= 300) throw Error('Character HTTP ' + status);
    signal.throwIfAborted();
    asset = await loadGltf3D(new Uint8Array(bytes), {
      decodeImage: async ({ bytes, mimeType }) => {
        signal.throwIfAborted();
        if (!bytes) throw Error('Character texture must be embedded');
        const image = await assets.decodeImage(bytes, { mimeType, signal });
        if (abandoned || signal.aborted) {
          image.close?.();
          signal.throwIfAborted();
          throw Error('Character asset already rejected');
        }
        images.push(image);
        return image;
      }
    });
    signal.throwIfAborted();
    const palette = kind === 'hero' || kind === 'lu' ? BONES : YARD_BONES;
    const parts = bodyParts(asset.scene, palette);
    for (const { geometry, material } of parts) {
      if (material.name !== 'original-articulated-hands') fitGarment(geometry, kind);
    }
    if (kind === 'hero') {
      wrap = winterWrap(level);
      parts.push(wrap);
    }
    return { kind, parts, dispose };
  } catch (error) {
    dispose();
    throw error;
  }
}

async function loadScopedCharacter(assets, ref, context) {
  const [, kind, level] = ref.id.split('/');
  const limit = requestLimits.get(ref);
  const deadline = assetDeadline(context.signal, limit ?? (kind === 'hero' ? 6500 : 15000),
    'Character request timed out', limit ?? 20000, limit === undefined ? assets.recoveryIdleMs : undefined);
  const { signal } = deadline;
  let interrupt;
  let body;
  try {
    signal.throwIfAborted();
    const cancelled = new Promise((_, reject) => {
      interrupt = () => reject(signal.reason);
      signal.addEventListener('abort', interrupt, { once: true });
    });
    // Decoders may finish after cancellation. loadCharacter closes any late image.
    body = await Promise.race([loadCharacter(assets, kind, level, deadline), cancelled]);
    signal.throwIfAborted();
    return body;
  } catch (error) {
    body?.dispose();
    if (context.signal.aborted) throw context.signal.reason;
    // A failed optional role keeps its stock body without rejecting healthy members.
    return { kind, error: String(error?.message ?? error) };
  } finally {
    if (interrupt) signal.removeEventListener('abort', interrupt);
    deadline.dispose();
  }
}

async function loadCharacterIndex(assets, pageSignal, timeoutMs = assets.recoveryIdleMs ?? 20000) {
  const deadline = assetDeadline(pageSignal, timeoutMs, 'Character request timed out');
  const { signal } = deadline;
  try {
    signal.throwIfAborted();
    const { status, value } = await assets.readJson(PATH + 'index.json', { signal });
    if (status < 200 || status >= 300) throw Error('Character index HTTP ' + status);
    signal.throwIfAborted();
    return value;
  } finally {
    deadline.dispose();
  }
}

/** Start the bounded asset group for the optional bodies advertised at this detail. */
export async function loadCharacterGroup(assets, engine, roleScope, level, pageSignal, { requested = ROLES, available, timeoutMs } = {}) {
  if (!LEVELS.includes(level)) throw Error('Unknown character detail: ' + level);
  available ??= await loadCharacterIndex(assets, pageSignal, timeoutMs);
  pageSignal?.throwIfAborted();
  const roles = ROLES.filter((kind) => requested.includes(kind) && Array.isArray(available?.[kind]) && available[kind].includes(level));
  if (!registered.has(engine.assets)) {
    engine.assets.register(CHARACTER_BODY, {
      load: (ref, context) => loadScopedCharacter(assets, ref, context),
      dispose: (body) => body.dispose?.()
    });
    registered.set(engine.assets, assets);
  } else if (registered.get(engine.assets) !== assets) {
    throw Error('Character asset transport changed for this engine');
  }
  const refs = roles.map((kind) => createAssetRef(CHARACTER_BODY, 'snowtemple-character/' + kind + '/' + level));
  if (timeoutMs !== undefined) for (const ref of refs) requestLimits.set(ref, timeoutMs);
  const group = engine.createAssetGroup(roleScope, refs, { concurrency: 2 });
  if (pageSignal) {
    const abort = () => group.dispose();
    if (pageSignal.aborted) abort();
    else pageSignal.addEventListener('abort', abort, { once: true });
    const detach = () => pageSignal.removeEventListener('abort', abort);
    void group.ready.then(detach, detach);
  }
  return { group, roles };
}

/** Resolve the opening body before the first scene, regardless of the speed of other roles. */
export async function loadOpeningCharacter(assets, engine, roleScope, level, pageSignal, timeoutMs) {
  let available;
  try {
    // Each request has its own idle deadline. A second wall-clock deadline
    // around the whole group would still cancel healthy streamed downloads.
    available = await loadCharacterIndex(assets, pageSignal, timeoutMs);
    const { group } = await loadCharacterGroup(assets, engine, roleScope, level, pageSignal, { requested: ['hero'], available, timeoutMs });
    const [lease] = await group.ready;
    pageSignal?.throwIfAborted();
    const hero = lease?.value;
    return { available, hero: hero?.parts ? hero : { error: hero?.error ?? 'Hero is missing from the character index' } };
  } catch (cause) {
    pageSignal?.throwIfAborted();
    return { available, hero: { error: String(cause?.message ?? cause) } };
  }
}
