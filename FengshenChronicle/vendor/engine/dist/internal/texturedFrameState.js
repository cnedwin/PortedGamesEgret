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
export function registerSharedFrame(frame) {
    apply(weakSet, completedSharedFrames, [frame, frame]);
}
export function readOwnedSharedFrame(value) {
    return apply(weakGet, completedSharedFrames, [value]);
}
