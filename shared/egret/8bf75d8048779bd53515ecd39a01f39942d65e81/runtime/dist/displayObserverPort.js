export let displayObservers;
export function setDisplayObservers(port) {
    displayObservers = port;
}
let depth = 0;
export function beginDisplayBatch() {
    depth++;
}
export function endDisplayBatch() {
    if (--depth === 0)
        displayObservers?.flush();
}
export function displayBatchOpen() {
    return depth !== 0;
}
/** @internal Delay notifications until a synchronous owner releases its commit lock. */
export function runDisplayBatch(operation) {
    beginDisplayBatch();
    try {
        return operation();
    }
    finally {
        endDisplayBatch();
    }
}
