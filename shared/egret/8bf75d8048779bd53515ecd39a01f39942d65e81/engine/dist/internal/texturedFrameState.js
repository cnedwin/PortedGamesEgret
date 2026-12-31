const weakGet = WeakMap.prototype.get;
const weakSet = WeakMap.prototype.set;
const apply = Reflect.apply;
// Only the Engine registers a completed frame. The registry is not exported through the public SDK.
const completedSharedFrames = new WeakMap();
const detachedGraphicsCaptures = new WeakMap();
/** Engine construction binds the private detached snapshot capability to its genuine instance. */
export function registerDetachedGraphicsCapture(engine, capture) {
    apply(weakSet, detachedGraphicsCaptures, [engine, capture]);
}
/** Only the game's named texture owner consumes this private capability; the public Engine type is unchanged. */
export function readDetachedGraphicsCapture(engine) {
    return apply(weakGet, detachedGraphicsCaptures, [engine]);
}
const loadedTextureWatches = new WeakMap();
/** Only the game's texture owner watches: it uploads what was loaded before a frame draws it. */
export function watchLoadedTextures(engine, watch) {
    apply(weakSet, loadedTextureWatches, [engine, watch]);
}
/** Told by the Engine alone. A texture that cannot be uploaded ahead is uploaded by the frame that draws it. */
export function reportLoadedTexture(engine, texture) {
    const watch = apply(weakGet, loadedTextureWatches, [engine]);
    try {
        watch?.(texture);
    }
    catch {
        /* Loading it succeeded all the same. */
    }
}
export function registerSharedFrame(frame) {
    apply(weakSet, completedSharedFrames, [frame, frame]);
}
export function readOwnedSharedFrame(value) {
    return apply(weakGet, completedSharedFrames, [value]);
}
// Preserve the original identity through Host adapters. Only the first target request
// allocates the Engine or Host port with its capture, readback and accounting callbacks.
export const targetEngines = new WeakMap();
export const targetHosts = new WeakMap();
export const targetBakes = new WeakMap();
export const targetSamples = new WeakMap();
