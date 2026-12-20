/**
 * The texture format of a shared page for each source format. Each is sRGB, so the GPU decodes what the page holds,
 * premultiplied sRGB codes or blocks of them, into linear light as the shaders read it.
 */
const SHARED_PAGE_FORMATS = {
    rgba8unorm: 'rgba8unorm-srgb',
    'astc-4x4': 'astc-4x4-unorm-srgb',
    bc7: 'bc7-rgba-unorm-srgb',
    'etc2-rgba8': 'etc2-rgba8unorm-srgb'
};
/** Accumulates demand into the submission's existing maps without taking ownership of any native resources. */
export function collectWebGPUImageDemand(projectionPlan, draws, shared, directory, enabled, epoch, hits, candidates, borrowSubmitted) {
    const buckets = new Map();
    let bytes = 0;
    for (const draw of draws) {
        if (draw.kind === 'rect' ||
            draw.packed.vertexCount === 0 ||
            hits.has(draw.viewIndex) ||
            candidates.has(draw.viewIndex))
            continue;
        const view = projectionPlan.views[draw.viewIndex], region = view.region;
        // A compressed page and a page of RGBA8 pixels are different textures: the key names the format.
        const format = shared ? SHARED_PAGE_FORMATS[view.image.format] : 'rgba8unorm';
        const cropKey = (shared ? 'shared:egret.alpha8-capped-srgb-pma8/1:' + format + ':' : '') +
            `${region.x},${region.y},${region.width},${region.height}` +
            // A page kept with one level cannot serve a draw that samples its smaller copies.
            ((view.levels ?? 1) === 1 ? '' : `:levels=${view.levels}`);
        let bucket = directory.get(view.image) ?? buckets.get(view.image);
        if (!bucket) {
            bucket = new Map();
            buckets.set(view.image, bucket);
        }
        const entry = bucket.get(cropKey);
        if (enabled &&
            entry?.epoch === epoch &&
            (entry.state === 'ready' || (borrowSubmitted && entry.state === 'submitted')))
            hits.set(draw.viewIndex, entry);
        else {
            candidates.set(draw.viewIndex, {
                image: view.image,
                viewIndex: draw.viewIndex,
                transferred: false,
                entry: {
                    format,
                    identity: {},
                    epoch,
                    bucket,
                    cropKey,
                    bytes: view.byteLength,
                    resource: undefined,
                    view: undefined,
                    pinCount: 0,
                    previous: undefined,
                    next: undefined,
                    state: 'cold'
                }
            });
            bytes += view.byteLength;
        }
    }
    return bytes;
}
/** Reads the ready list in eviction order. The Host retains all mutation and retirement authority. */
export function selectWebGPUImageVictims(oldest, epoch, available, count, maxReadyBytes, bytes, candidateCount, hits) {
    const protectedHits = new Set(hits.values()), victims = [];
    for (let entry = oldest; entry; entry = entry.next) {
        if (available + bytes <= maxReadyBytes && count + candidateCount <= 256)
            break;
        if (entry.epoch !== epoch || entry.state !== 'ready' || entry.pinCount !== 0 || protectedHits.has(entry))
            continue;
        victims.push(entry);
        available -= entry.bytes;
        count--;
    }
    return victims;
}
