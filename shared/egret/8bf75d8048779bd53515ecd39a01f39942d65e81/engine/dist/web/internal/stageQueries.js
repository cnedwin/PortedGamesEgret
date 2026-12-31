/**
 * The budgets of what one frame draws: 65,536 nodes, the node limit of the shared frame capture, and 262,144
 * primitives, the most a bounds query admits. With them, whatever a browser game draws its own code can pick and
 * measure, while `hitTest` and `getBounds` keep their documented defaults for the application.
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
