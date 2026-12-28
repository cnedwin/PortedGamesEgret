/**
 * The budgets of what one frame draws: the node limit of the shared frame capture, which pointer and hover input also
 * pick with when their options give none, and the most primitives a bounds query admits, which covers the content of
 * such a frame. With them, whatever the engine draws its own code can pick and measure. `hitTest` and `getBounds` keep
 * their documented defaults for the application; tests/display/first-party-stage-queries.test.mjs refuses a call of
 * either from first-party code outside these two modules.
 */
const PICK = Object.freeze({ maxNodes: 65536 });
const MEASURE = Object.freeze({ maxNodes: 65536, maxPrimitives: 262144 });
/** The topmost node under a point of the stage, as its `hitTest` finds it, with the node budget of one frame. */
export function hitTestStage(stage, x, y) {
    return stage.hitTest(x, y, PICK);
}
/** What a node and its children draw, in its own units, as `getBounds` measures it, with the budgets of one frame. */
export function boundsOf(node) {
    return node.getBounds(MEASURE);
}
