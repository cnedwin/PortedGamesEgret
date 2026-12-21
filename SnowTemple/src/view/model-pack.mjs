// Stock characters occupy the prefix and scene geometry follows them in the same pack.
const BODY_NAMES = new Set(['hero', 'blade', 'shield', 'bow', 'lu']);
const PACK_VERSION = '3';

function layout(index) {
  const entries = Object.entries(index).sort((a, b) => a[1].offset - b[1].offset);
  let scene, total = 0;
  for (const [name, info] of entries) {
    if (info.offset !== total || !Number.isSafeInteger(info.bytes) || info.bytes < 4 || info.bytes % 4 !== 0) return null;
    if (BODY_NAMES.has(name)) {
      if (!info.skinned || scene !== undefined) return null;
    } else {
      scene ??= total;
    }
    total += info.bytes;
  }
  return scene > 0 && Number.isSafeInteger(total) ? { entries, scene, total } : null;
}

async function fullPack(assets, name, signal, onProgress) {
  signal?.throwIfAborted();
  const { status, bytes } = await assets.readBytes(name, { signal, version: PACK_VERSION, onProgress });
  signal?.throwIfAborted();
  if (status < 200 || status >= 300) throw new Error('Model pack HTTP ' + status);
  return { bin: bytes, offset: 0 };
}

async function rangedPack(assets, name, start, end, total, signal) {
  try {
    signal?.throwIfAborted();
    const { status, bytes, offset } = await assets.readBytes(name, {
      signal, version: PACK_VERSION, range: { start, end, total }
    });
    signal?.throwIfAborted();
    // Some hosts cannot seek. Keep a valid complete file from that first read.
    if (status === 200 && bytes?.byteLength === total) return { bin: bytes, offset: 0 };
    if (status === 206 && offset === start && bytes?.byteLength === end - start + 1) {
      return { bin: bytes, offset };
    }
  } catch {
    signal?.throwIfAborted();
    // Let the caller make one ordinary request if the host rejected a byte range.
  }
  return null;
}

function missingBodyRanges(entries, skip) {
  const ranges = [];
  for (const [name, info] of entries) {
    if (!BODY_NAMES.has(name)) break;
    if (skip.has(name)) continue;
    const end = info.offset + info.bytes - 1;
    const previous = ranges.at(-1);
    if (previous?.end === info.offset - 1) previous.end = end;
    else ranges.push({ start: info.offset, end });
  }
  return ranges;
}

async function loadScenePack(assets, name, index, signal) {
  const ranges = layout(index);
  const scene = ranges && await rangedPack(assets, name, ranges.scene, ranges.total - 1, ranges.total, signal);
  return { ranges, spans: [scene ?? await fullPack(assets, name, signal)] };
}

export async function loadModelPack(assets, level, replacementBodies, signal, onProgress) {
  signal?.throwIfAborted();
  const name = 'models-' + level;
  // The index and binary must both use the offsets from the split scene packs.
  const filename = name + '.bin';
  const manifest = assets.readJson(name + '.json', { signal, version: PACK_VERSION }).then(({ status, value }) => {
    if (status < 200 || status >= 300) throw new Error('Model index HTTP ' + status);
    return value;
  });
  // Start the scene transfer as soon as its offsets are known. External GLBs decode independently.
  const packed = replacementBodies
    ? manifest.then((index) => loadScenePack(assets, filename, index, signal))
    : fullPack(assets, filename, signal, onProgress).then((span) => ({ spans: [span] }));
  const [index, candidates, { ranges, spans }] = await Promise.all([
    manifest, replacementBodies, packed
  ]);
  signal?.throwIfAborted();
  const skip = new Set([...BODY_NAMES].filter((name) => candidates?.[name]?.length > 0));
  if (spans[0].offset !== 0) {
    for (const { start, end } of missingBodyRanges(ranges.entries, skip)) {
      const part = await rangedPack(assets, filename, start, end, ranges.total, signal);
      if (!part || part.bin.byteLength === ranges.total) {
        return { index, skip, spans: [part ?? await fullPack(assets, filename, signal)] };
      }
      spans.push(part);
    }
  }
  return { index, skip, spans };
}
