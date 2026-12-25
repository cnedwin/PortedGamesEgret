import { SHARED_PAGE_LIMITS_2D } from '../shared/sharedPageResidency2D.js';
const DEFAULTS = Object.freeze({
    pixelRatio: 1,
    maxBackingPixels: 16777216,
    maxCommands: 65536,
    maxClipRectangles: 262144,
    maxPreparedVertices: 1048576,
    maxClipEdgeTests: 4194304,
    maxUploadBytes: 33554432,
    maxPendingUploadBytes: 67108864,
    maxPendingFrames: 2,
    maxReadbackBytes: 67108864,
    enableReadback: false,
    enableEffects: false,
    maxSourceTriangles: 65536,
    maxFrameGeometryBytes: 16777216,
    maxPendingGeometryBytes: 33554432,
    maxTupleComparisons: 4194304,
    outputAlpha: 'premultiplied',
    restoreTimeoutMs: 10000,
    // Read and judged after every earlier option, so their arrival changes no earlier refusal.
    maxFrameRegions: 4096,
    maxFramePageBytes: undefined,
    maxReadyPageBytes: undefined,
    blendSpace: 'linear',
    pageBatching: 'multi-page',
    preserveDrawingBuffer: false,
    presentationResize: 'direct',
    prepareLayerPrograms: false,
    sampling: 'exact'
});
const KEYS = [
    'canvas',
    'onDiagnostic',
    'pixelRatio',
    'maxBackingPixels',
    'maxCommands',
    'maxClipRectangles',
    'maxPreparedVertices',
    'maxClipEdgeTests',
    'maxUploadBytes',
    'maxPendingUploadBytes',
    'maxPendingFrames',
    'maxReadbackBytes',
    'enableReadback',
    'maxSourceTriangles',
    'maxFrameGeometryBytes',
    'maxPendingGeometryBytes',
    'maxTupleComparisons',
    'enableEffects',
    'outputAlpha',
    'restoreTimeoutMs',
    'measureSharedFrames',
    'maxFrameRegions',
    'maxFramePageBytes',
    'maxReadyPageBytes',
    'blendSpace',
    'pageBatching',
    'preserveDrawingBuffer',
    'presentationResize',
    'prepareLayerPrograms',
    'sampling'
];
function object(value) {
    return typeof value === 'object' && value !== null;
}
/** Capture all successful reads before semantics; preserve the first thrown getter value. */
export function admitSharedWebGL2Options(input) {
    if (!object(input))
        throw new TypeError('options');
    const captured = {};
    for (const key of KEYS)
        captured[key] = input[key];
    if (!object(captured.canvas))
        throw new TypeError('canvas');
    if (captured.onDiagnostic !== undefined && typeof captured.onDiagnostic !== 'function')
        throw new TypeError('diagnostic callback');
    if (captured.measureSharedFrames !== undefined && typeof captured.measureSharedFrames !== 'boolean')
        throw new TypeError('measureSharedFrames');
    const configuration = {};
    for (const key of Object.keys(DEFAULTS)) {
        const value = captured[key] === undefined ? DEFAULTS[key] : captured[key];
        if (key === 'enableReadback' ||
            key === 'enableEffects' ||
            key === 'preserveDrawingBuffer' ||
            key === 'prepareLayerPrograms') {
            if (typeof value !== 'boolean')
                throw new TypeError(key);
        }
        else if (key === 'outputAlpha') {
            if (value !== 'premultiplied' && value !== 'opaque')
                throw new TypeError(key);
        }
        else if (key === 'blendSpace') {
            if (value !== 'linear' && value !== 'srgb')
                throw new TypeError(key);
        }
        else if (key === 'presentationResize') {
            if (value !== 'direct' && value !== 'stable')
                throw new TypeError(key);
        }
        else if (key === 'pageBatching') {
            if (value !== 'multi-page' && value !== 'single-page')
                throw new TypeError(key);
        }
        else if (key === 'sampling') {
            if (value !== 'exact' && value !== 'hardware')
                throw new TypeError(key);
        }
        else if (value !== undefined || (key !== 'maxFramePageBytes' && key !== 'maxReadyPageBytes')) {
            if (typeof value !== 'number' ||
                !Number.isFinite(value) ||
                (key !== 'pixelRatio' && !Number.isSafeInteger(value)))
                throw new TypeError(key);
            const maximum = key === 'maxFramePageBytes' || key === 'maxReadyPageBytes'
                ? SHARED_PAGE_LIMITS_2D[key]
                : key === 'restoreTimeoutMs'
                    ? 30000
                    : DEFAULTS[key];
            if (value <= 0 || (key !== 'pixelRatio' && value > maximum))
                throw new RangeError(key);
        }
        Object.defineProperty(configuration, key, { value, enumerable: true });
    }
    // The current readback contract returns exact logical pixels from the default framebuffer.
    if (configuration.presentationResize === 'stable' && configuration.enableReadback)
        throw new TypeError('presentationResize');
    return {
        surface: captured.canvas,
        configuration: Object.freeze(configuration),
        callback: captured.onDiagnostic,
        measureSharedFrames: captured.measureSharedFrames === true
    };
}
