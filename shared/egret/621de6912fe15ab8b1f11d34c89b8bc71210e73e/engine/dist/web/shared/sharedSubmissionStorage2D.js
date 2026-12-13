import { copySharedPagePixels } from '../../rendering/sharedColor2D.js';
import { noteOwnedPreparationFailure } from '../../rendering/ownedPreparationFailure2D.js';
// Page texture bytes awaiting completion, and conversion memory held at once, are each bounded by
// two frames' worth of pages, as the number of accepted frames is bounded by two.
const pendingPageBytes = (framePageBytes) => 2 * Math.min(67108864, framePageBytes ?? 67108864);
const waitForWork = 'Submit or dispose held uploads and wait for outstanding submissions to complete.';
const hints = {
    color: 'Lower pixelRatio, shrink the backing surface or reduce the area and nesting of effects.',
    upload: 'Reduce draws or split the work across frames to fit maxUploadBytes.',
    readback: 'Reduce the readback surface or disable readback if it is unused.',
    canonical: 'Use fewer or smaller texture pages to reduce conversion memory.',
    'pending-frames': waitForWork,
    'pending-upload': waitForWork + ' Reduce draws if one frame exceeds maxPendingUploadBytes.',
    'pending-readback': waitForWork,
    'pending-pages': waitForWork,
    'pending-geometry': waitForWork + ' Reduce geometry if one frame exceeds maxPendingGeometryBytes.',
    'pending-color': waitForWork,
    'pending-canonical': waitForWork
};
// Retain only the scalar inputs of the first failed check, never a prepared frame or its pages.
function budgetDetails(prepared, reason, requested, limit) {
    const { width, height } = prepared, depth = prepared.effects.depth, hint = hints[reason];
    return reason === 'pending-frames'
        ? Object.freeze({ reason, width, height, depth, hint, requestedFrames: requested, limitFrames: limit })
        : Object.freeze({ reason, width, height, depth, hint, requestedBytes: requested, limitBytes: limit });
}
export class SharedStorageError2D extends Error {
    reason;
    details;
    constructor(reason, details) {
        super('Shared storage ' + reason);
        this.reason = reason;
        this.details = details;
    }
}
function fail(reason, details) {
    throw noteOwnedPreparationFailure(new SharedStorageError2D(reason, details));
}
/** Joint logical fees precede readback layout, native limits, pending checks and payloads. */
export function planSharedStorageFees2D(prepared, options) {
    const { width, height } = prepared, colorBytes = 4 * width * height, effectBytes = prepared.effects.depth === 0
        ? 0
        : prepared.effects.levels.reduce((bytes, level) => bytes + 2 * 4 * level.width * level.height, 0), upload = prepared.upload;
    const totalColor = colorBytes + effectBytes;
    if (!Number.isSafeInteger(colorBytes) || totalColor > 67108864)
        fail('budget', budgetDetails(prepared, 'color', totalColor, 67108864));
    if (!Number.isSafeInteger(upload) || upload > options.maxUploadBytes)
        fail('budget', budgetDetails(prepared, 'upload', upload, options.maxUploadBytes));
    return { prepared, options, upload, colorBytes, effectBytes };
}
/** No allocator or callback is accepted; the caller supplies its already computed layout. */
export function withSharedReadbackLayout2D(fees, layout) {
    const { rowPitch, staging, output } = layout;
    if (!Number.isSafeInteger(staging) || staging + output > fees.options.maxReadbackBytes)
        fail('budget', budgetDetails(fees.prepared, 'readback', staging + output, fees.options.maxReadbackBytes));
    return { ...fees, rowPitch, staging, output };
}
export function checkSharedCapacity2D(storage, owner, canonicalBytes = 0, sourceCopy = 0) {
    const { options, prepared } = storage;
    const check = (reason, used, amount, limit) => {
        if (!Number.isSafeInteger(used) || used < 0 || !Number.isSafeInteger(amount) || amount < 0 || amount > limit - used)
            fail('backpressure', budgetDetails(prepared, reason, used + amount, limit));
    };
    check('pending-frames', owner.pendingFrames, 1, options.maxPendingFrames);
    check('pending-upload', owner.pendingUploadBytes, storage.upload, options.maxPendingUploadBytes);
    check('pending-readback', owner.pendingReadbackBytes, storage.staging + storage.output, options.maxReadbackBytes);
    const pagesAtOnce = pendingPageBytes(options.maxFramePageBytes);
    check('pending-pages', owner.pendingTextureBytes, prepared.pageBytes, pagesAtOnce);
    check('pending-geometry', owner.pendingGeometryBytes, prepared.geometryBytes, options.maxPendingGeometryBytes);
    check('pending-color', owner.pendingColorBytes, storage.colorBytes + storage.effectBytes, 134217728);
    if (canonicalBytes + sourceCopy > pagesAtOnce)
        fail('budget', budgetDetails(prepared, 'canonical', canonicalBytes + sourceCopy, pagesAtOnce));
    check('pending-canonical', owner.pendingCanonicalBytes, canonicalBytes + sourceCopy, pagesAtOnce);
    if (!Number.isSafeInteger(owner.serial) || owner.serial < 0 || owner.serial >= Number.MAX_SAFE_INTEGER)
        fail('serial');
}
/** Only current READY identities authorize omitted whole-page copies. */
export function materializeSharedPages2D(storage, cold, owner, diagnostics) {
    let canonicalBytes = 0, sourceCopy = 0;
    for (const index of cold) {
        const bytes = storage.projectionPlan.views[index].byteLength;
        canonicalBytes += bytes;
        sourceCopy = Math.max(sourceCopy, bytes);
    }
    checkSharedCapacity2D(storage, owner, canonicalBytes, sourceCopy);
    const before = diagnostics?.canonicalBytes;
    try {
        const projections = storage.projectionPlan.views.map((view, index) => cold.has(index) ? copySharedPagePixels(view.image, diagnostics, view.levels ?? 1) : undefined);
        return { projections, canonicalBytes };
    }
    catch (cause) {
        // No returned projection array owns the earlier completed copies on this exit.
        if (diagnostics)
            diagnostics.canonicalBytes = before;
        throw cause;
    }
}
