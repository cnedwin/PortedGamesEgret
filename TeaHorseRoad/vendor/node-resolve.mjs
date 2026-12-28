// Lets Node find the engine copy in this folder under the names the page's import map uses,
// so rules and tests run unchanged outside a browser. Registered by node-register.mjs.
export const MAP = {
  "@egret/contracts": "./contracts/dist/index.js",
  "@egret/runtime": "./runtime/dist/index.js",
  "@egret/contracts/resources": "./contracts/dist/resources/index.js",
  "@egret/engine": "./engine/dist/index.js",
  "@egret/engine/world3d": "./engine/dist/rendering/world3d/index.js",
  "@egret/runtime/ui": "./runtime/dist/ui/index.js",
  "@egret/runtime/paragraph": "./runtime/dist/paragraph/index.js",
  "@egret/engine/ui": "./engine/dist/ui/index.js",
  "#egret-textured-frame-state": "./engine/dist/internal/texturedFrameState.js",
  "robust-predicates": "./robust-predicates/index.js",
  "@egret/runtime/text": "./runtime/dist/text/index.js",
  "@egret/engine/text": "./engine/dist/text.js",
  "@egret/runtime/input": "./runtime/dist/input/index.js",
  "#egret-pointer-input": "./engine/dist/input/pointerInput.js",
  "#egret-keyboard-input": "./engine/dist/input/keyboardInput.js",
  "@egret/engine/input/hover": "./engine/dist/hover.js",
  "@egret/engine/paragraph": "./engine/dist/paragraph.js",
  "@egret/engine/bitmapfont": "./engine/dist/bitmapfont.js",
  "@egret/engine/kit": "./engine/dist/kit.js",
  "@egret/engine/input/gamepad": "./engine/dist/gamepad.js",
  "@egret/engine/audio": "./engine/dist/audio.js",
  "@egret/engine/webgl2/world3d": "./engine/dist/web/world3d/index.js",
  "@egret/engine/webgpu/world3d": "./engine/dist/web/world3d/webgpu.js",
  "@egret/engine/ui/semantics": "./engine/dist/semantics.js",
  "@egret/engine/web/semantics": "./engine/dist/web/semantics.js",
  "@egret/engine/web/kit": "./engine/dist/web/kit.js",
  "@egret/engine/web/game": "./engine/dist/web/game.js",
  "@egret/engine/video": "./engine/dist/video.js",
  "@egret/engine/web/video": "./engine/dist/web/video.js",
  "@egret/engine/web/gamepad": "./engine/dist/web/gamepad.js",
  "@egret/engine/web/text": "./engine/dist/web/text.js",
  "@egret/engine/web/screen": "./engine/dist/web/screen.js",
  "@egret/engine/web/pointer": "./engine/dist/web/pointer.js",
  "@egret/engine/webgl2": "./engine/dist/web/webgl2.js",
  "#egret-display": "./engine/dist/display.js",
  "@egret/engine/display": "./engine/dist/web/display.js"
};
export function resolve(specifier, context, next) {
  const file = MAP[specifier];
  return file ? { url: new URL(file, import.meta.url).href, shortCircuit: true } : next(specifier, context);
}
