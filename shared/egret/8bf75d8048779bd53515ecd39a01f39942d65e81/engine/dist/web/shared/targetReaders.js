import { EgretError } from '@egret/runtime';
export const targetReaders = {};
/** Install only with the bitmap cache. This port has no runtime dependency on either browser backend. */
export function createTargetReplay() {
    // The retention key changes at every full preparation, resize, trim and context loss.
    // No textures, pins, page plan or mutable batch belong to this table.
    const layouts = new WeakMap();
    /** A stand-alone cached subtree occupies one isolated, immutable draw between its two explicit barriers. */
    return function repeatedTarget(retention, frame, options, keep) {
        if (frame.commands.length !== 3 ||
            frame.materials.length !== 1 ||
            frame.pages.length ||
            frame.geometries.length ||
            frame.regions.length ||
            frame.shaders ||
            frame.shaderUses ||
            frame.shaderRows ||
            frame.shadersReading ||
            frame.time !== undefined)
            return;
        const [enter, draw, exit] = frame.commands;
        if (enter?.kind !== 'barrier' ||
            enter.reason !== 'explicit-enter' ||
            enter.effect ||
            exit?.kind !== 'barrier' ||
            exit.reason !== 'explicit-exit' ||
            exit.effect ||
            draw?.kind !== 'rect' ||
            !draw.target2D ||
            draw.shader)
            return;
        const key = retention.layoutKey;
        if (!key)
            return;
        if (keep) {
            const { storage, batch, arena } = keep;
            if (!batch.bytes &&
                !arena.regionTable &&
                !storage.prepared.shading &&
                arena.sharedRanges.length === 1 &&
                retention.holdsPacked(arena.sharedRanges[0].draw) &&
                !retention.batches &&
                retention.draws === 1)
                layouts.set(key, { storage, arena, options });
            return;
        }
        const previous = layouts.get(key);
        if (!previous || previous.options !== options)
            return;
        const { storage, arena } = previous;
        const { prepared } = storage, { budget, frame: old } = prepared;
        const [start, command, end] = old.commands;
        // Only the capture path can reuse this frozen command, including its token, clips, opacity and transform.
        // The barriers are new. Check all their values and the charges for this exact set of inputs.
        if (frame.width !== old.width ||
            frame.height !== old.height ||
            frame.materials[0] !== old.materials[0] ||
            draw !== command ||
            start?.kind !== 'barrier' ||
            end?.kind !== 'barrier' ||
            enter.ordinal !== start.ordinal ||
            enter.boundaryId !== start.boundaryId ||
            enter.occurrenceId !== start.occurrenceId ||
            exit.ordinal !== end.ordinal ||
            exit.boundaryId !== end.boundaryId ||
            exit.occurrenceId !== end.occurrenceId ||
            budget.preparedVerticesCharged > options.maxPreparedVertices ||
            budget.predicatesCharged > options.maxClipEdgeTests ||
            budget.tupleComparisonsCharged > options.maxTupleComparisons)
            return;
        const packed = arena.sharedRanges[0].draw;
        if (!retention.holdsPacked(packed))
            return;
        return {
            storage: { ...storage, prepared: { ...prepared, frame } },
            arena,
            batch: {
                draws: [packed],
                logicalDraws: undefined,
                logicalSpans: [{ first: 1, count: 1 }],
                bytes: 0,
                transferred: false,
                released: false
            }
        };
    };
}
/** Same limit and two charges as a frame readback. WebGPU requires 256-byte rows in its staging buffer. */
export function targetReadbackBytes(backend, width, height, limitBytes, pending) {
    const stride = width * 4, pitch = backend === 'WEBGL2' ? stride : Math.ceil(stride / 256) * 256, amount = (pitch + stride) * height;
    if (amount <= limitBytes - pending)
        return amount;
    const over = amount > limitBytes;
    throw new EgretError(backend + (over ? '_FRAME_BUDGET' : '_BACKPRESSURE'), {
        details: {
            reason: over ? 'readback' : 'pending-readback',
            width,
            height,
            depth: 0,
            limitBytes,
            requestedBytes: over ? amount : pending + amount,
            hint: over ? 'Reduce the render texture size.' : 'Wait for an earlier readback to finish.'
        }
    });
}
