import { recordVisualChange, visualOf, VISUAL_CONTENT } from './displayVisualState.js';
import { assertLive } from './displayTreeState.js';
export function readRenderView(node) {
    return visualOf(node).renderView;
}
export function publishRenderView(node, view) {
    assertLive(node);
    const state = visualOf(node);
    state.renderView = view;
    // The same bounds serve measurement, picking and clipping, even though the source stays on the GPU.
    state.primitives = [{ rect: { x: 0, y: 0, width: view.width, height: view.height }, color: 0xffffff, alpha: 1 }];
    recordVisualChange(node, VISUAL_CONTENT);
}
