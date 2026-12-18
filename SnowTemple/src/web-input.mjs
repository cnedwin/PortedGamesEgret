import { createBrowserHoverInput } from '@egret/engine/web/hover';
import { bindBrowserInputActions } from '@egret/engine/web/kit';
import { createBrowserPointerInput } from '@egret/engine/web/pointer';
import { createInput } from './input.mjs';

export function createSnowControls(engine, scope, page, ui, keys, onError) {
  const geometry = { engine, scope, width: 1, height: 1 };
  const hover = createBrowserHoverInput({ ...geometry, canvas: page.canvas, onError });
  const world = createBrowserPointerInput(geometry);
  const input = scope.use(createInput(keys, {
    focusWorld: () => page.focus(page.canvas),
    hoverPoint: () => hover.hovers[0]?.point
  }));
  scope.use(bindBrowserInputActions(input.keyboard, { skipPrevented: true, gamepads: false }));
  const stopWorld = world.observe(input.contact);
  const stopOverlay = ui.pointer.observe(event => {
    if (input.rebindPointer(event)) {
      const { session } = event.contact;
      queueMicrotask(() => ui.pointer.cancel(session, 'owner'));
    }
  });
  // A lost WebGL context suspends both adapters, and the restored context does not resume them.
  const resume = () => {
    for (const adapter of [hover, world]) if (adapter.state === 'suspended') adapter.setInteractive(true);
  };
  page.canvas.addEventListener('webglcontextrestored', resume);
  scope.use({ dispose() { page.canvas.removeEventListener('webglcontextrestored', resume); stopOverlay(); stopWorld(); } });
  return input;
}
