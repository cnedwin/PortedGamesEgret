import { isKtx2File } from './ktx2Container.js';
/** The transcoder's number for each target (its `transcoder_texture_format`), which its public interface fixes. */
export const BASIS_TARGETS = Object.freeze({
    'etc2-rgb8': 0,
    'etc2-rgba8': 1,
    bc1: 2,
    bc3: 3,
    bc7: 6,
    'astc-4x4': 10,
    rgba8: 13
});
/** A refused or failed transcode: `reason` names the step and the message says what it found. */
export class Ktx2TranscodeError extends Error {
    reason;
    constructor(reason, message, options) {
        super(message, options);
        this.reason = reason;
        this.name = 'Ktx2TranscodeError';
    }
}
/** Calls a method of an object the module made, refusing a method it lacks. */
export function callBasis(object, name, ...args) {
    const method = object[name];
    if (typeof method !== 'function')
        throw new Ktx2TranscodeError('module', 'decoder module has no ' + name);
    return method.apply(object, args);
}
/** A flag of the file: builds of the transcoder answer true or 1. */
export function basisFlag(file, name) {
    const value = callBasis(file, name);
    return value === true || value === 1;
}
/** Transcodes levels `first` to `end - 1` of a file whose transcoding has started, each into an array of its own. */
export function transcodeBasisLevels(file, target, first, end) {
    const levels = [];
    for (let level = first; level < end; level++) {
        const size = callBasis(file, 'getImageTranscodedSizeInBytes', level, 0, 0, target);
        if (typeof size !== 'number' || !Number.isSafeInteger(size) || size < 0)
            throw new Ktx2TranscodeError('output', 'level ' + level + ' has no transcoded size');
        const pixels = new Uint8Array(size);
        if (!callBasis(file, 'transcodeImage', pixels, level, 0, 0, target, 0, -1, -1))
            throw new Ktx2TranscodeError('level', 'level ' + level + ' could not be transcoded');
        levels.push(pixels);
    }
    return levels;
}
function invalid(message, cause) {
    throw new Ktx2TranscodeError('invalid', message, cause === undefined ? undefined : { cause });
}
function field(request, key) {
    try {
        return request[key];
    }
    catch (cause) {
        return invalid('the request could not be read', cause);
    }
}
const levelSide = (side, level) => Math.max(1, Math.floor(side / 2 ** level));
/** Reads a request's fields once, in order, and checks them against the header of its file. */
export function checkKtx2TranscodeRequest(request) {
    if (typeof request !== 'object' || request === null)
        invalid('a request is an object');
    const file = field(request, 'file'), target = field(request, 'target'), first = field(request, 'firstLevel'), count = field(request, 'levelCount');
    if (!(file instanceof Uint8Array))
        invalid('the file is not a Uint8Array');
    if (!isKtx2File(file) || file.byteLength < 80)
        invalid('the file is not a KTX 2.0 file');
    if (typeof target !== 'string' || !Object.hasOwn(BASIS_TARGETS, target))
        invalid('target ' + (typeof target === 'string' ? JSON.stringify(target) : typeof target) + ' is not known');
    const view = new DataView(file.buffer, file.byteOffset, file.byteLength);
    const width = view.getUint32(20, true), height = view.getUint32(24, true), levels = Math.max(1, view.getUint32(40, true));
    if (width === 0 || height === 0)
        invalid('the file has no size');
    const firstLevel = first === undefined ? 0 : first;
    if (typeof firstLevel !== 'number' || !Number.isSafeInteger(firstLevel) || firstLevel < 0 || firstLevel >= levels)
        invalid('firstLevel is not a level of the file');
    const levelCount = count === undefined ? levels - firstLevel : count;
    if (typeof levelCount !== 'number' ||
        !Number.isSafeInteger(levelCount) ||
        levelCount < 1 ||
        firstLevel + levelCount > levels)
        invalid('levelCount is not a count of levels of the file');
    const name = target;
    return Object.freeze({
        file,
        target: name,
        format: BASIS_TARGETS[name],
        firstLevel,
        levelCount,
        width: levelSide(width, firstLevel),
        height: levelSide(height, firstLevel)
    });
}
/** Reads the abort state of a signal: undefined while it runs on, or the reason it was aborted with. */
export function abortedReason(signal) {
    if (signal === undefined)
        return undefined;
    return signal.aborted ? { reason: signal.reason } : undefined;
}
/** Closes and deletes a file; a failure of either is thrown after both were tried. */
function release(file) {
    let failure;
    for (const name of ['close', 'delete']) {
        try {
            callBasis(file, name);
        }
        catch (cause) {
            failure ??= { cause };
        }
    }
    if (failure !== undefined)
        throw failure.cause;
}
/** Transcodes a checked request with a module that is initialized. */
export function transcodeWithBasis(basis, request) {
    let file;
    try {
        file = new basis.KTX2File(request.file);
    }
    catch (cause) {
        throw new Ktx2TranscodeError('module', 'the module could not open the file', { cause });
    }
    let result, failure;
    try {
        if (!callBasis(file, 'isValid'))
            throw new Ktx2TranscodeError('rejected', 'the transcoder rejected the file');
        const hasAlpha = basisFlag(file, 'getHasAlpha');
        if (!callBasis(file, 'startTranscoding'))
            throw new Ktx2TranscodeError('start', 'transcoding could not start');
        const levels = transcodeBasisLevels(file, request.format, request.firstLevel, request.firstLevel + request.levelCount);
        result = Object.freeze({ width: request.width, height: request.height, hasAlpha, levels: Object.freeze(levels) });
    }
    catch (cause) {
        failure = { cause };
    }
    try {
        release(file);
    }
    catch (cause) {
        // A failure to release does not replace the failure of the work.
        failure ??= { cause: new Ktx2TranscodeError('module', 'the file could not be released', { cause }) };
    }
    if (failure !== undefined)
        throw failure.cause;
    return result;
}
/**
 * A transcoder that runs an initialized Basis Universal module on the caller's thread: each request is transcoded
 * at once, so the caller waits as long as the module works. The module is initialized on the first request.
 */
export function createBasisTranscoder(basis) {
    if ((typeof basis !== 'object' && typeof basis !== 'function') ||
        basis === null ||
        typeof basis.KTX2File !== 'function' ||
        typeof basis.initializeBasis !== 'function')
        invalid('not an initialized Basis Universal transcoder module');
    let initialized = false, closed = false;
    const transcoder = {
        async transcode(request, signal) {
            if (closed)
                throw new Ktx2TranscodeError('closed', 'the transcoder was closed');
            const before = abortedReason(signal);
            if (before !== undefined)
                throw before.reason;
            const checked = checkKtx2TranscodeRequest(request);
            if (!initialized) {
                try {
                    basis.initializeBasis();
                }
                catch (cause) {
                    throw new Ktx2TranscodeError('module', 'the module could not be initialized', { cause });
                }
                initialized = true;
            }
            const result = transcodeWithBasis(basis, checked);
            // A callback of the module may abort or close; the result of a request withdrawn so is dropped.
            if (closed)
                throw new Ktx2TranscodeError('closed', 'the transcoder was closed');
            const after = abortedReason(signal);
            if (after !== undefined)
                throw after.reason;
            return result;
        },
        close() {
            closed = true;
        }
    };
    return Object.freeze(transcoder);
}
