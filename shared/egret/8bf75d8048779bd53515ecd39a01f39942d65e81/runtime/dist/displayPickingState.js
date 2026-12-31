let orders;
let pixels;
export function installOrderReader(reader) {
    orders ??= reader;
}
export function installPixelReader(reader) {
    pixels ??= reader;
}
export function visualIndices(node, count) {
    return orders?.read(node, count);
}
/** Undefined delegates to the original geometry and rectangle test. */
export function hitPixel(node, x, y) {
    return pixels?.read(node, x, y);
}
/** Terminal cleanup only updates private counters, references and bound WeakMap entries. */
export function releaseDisplayPicking(node) {
    orders?.remove(node);
    orders?.removeDepth(node);
    pixels?.remove(node);
}
