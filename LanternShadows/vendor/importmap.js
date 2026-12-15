// Adds the engine's import map to the page. Load it with a plain <script src> before any module script.
const imports = {
  "@egret/contracts": "./contracts/dist/index.js",
  "@egret/runtime": "./runtime/dist/index.js",
  "@egret/contracts/resources": "./contracts/dist/resources/index.js",
  "@egret/engine": "./engine/dist/index.js",
  "robust-predicates": "./robust-predicates/index.js",
  "#egret-textured-frame-state": "./engine/dist/internal/texturedFrameState.js",
  "@egret/runtime/text": "./runtime/dist/text/index.js",
  "@egret/engine/text": "./engine/dist/text.js",
  "@egret/runtime/input": "./runtime/dist/input/index.js",
  "#egret-pointer-input": "./engine/dist/input/pointerInput.js",
  "#egret-keyboard-input": "./engine/dist/input/keyboardInput.js",
  "@egret/engine/input/hover": "./engine/dist/hover.js",
  "@egret/runtime/paragraph": "./runtime/dist/paragraph/index.js",
  "@egret/engine/paragraph": "./engine/dist/paragraph.js",
  "@egret/engine/bitmapfont": "./engine/dist/bitmapfont.js",
  "@egret/engine/web/game": "./engine/dist/web/game.js",
  "@egret/engine/webgl2": "./engine/dist/web/webgl2.js",
  "@egret/engine/webgpu": "./engine/dist/web/webgpu.js",
  "@egret/engine/camera": "./engine/dist/camera.js",
  "@egret/engine/particles": "./engine/dist/particles.js",
  "@egret/engine/tilemap": "./engine/dist/tilemap.js",
  "@egret/engine/audio": "./engine/dist/audio.js",
  "@egret/engine/web/audio": "./engine/dist/web/audio.js",
  "@egret/engine/input/gamepad": "./engine/dist/gamepad.js",
  "@egret/engine/web/gamepad": "./engine/dist/web/gamepad.js",
  "@esotericsoftware/spine-core": "./@esotericsoftware__spine-core/dist/index.js",
  "@egret/engine/resources": "./engine/dist/resources.js",
  "@egret/spine": "./spine/dist/index.js",
  "@egret/engine/kit": "./engine/dist/kit.js",
  "@egret/runtime/ui": "./runtime/dist/ui/index.js",
  "@egret/engine/ui": "./engine/dist/ui/index.js",
  "@egret/engine/play": "./engine/dist/web/play.js",
  "@egret/engine/ui/semantics": "./engine/dist/semantics.js",
  "@egret/engine/ui/testing": "./engine/dist/ui/testing.js",
  "@egret/engine/web/semantics": "./engine/dist/web/semantics.js",
  "@egret/engine/web/paragraph": "./engine/dist/web/paragraph.js",
  "@egret/engine/web/gestures": "./engine/dist/web/gestures.js"
};
const base = document.currentScript.src;
for (const name of Object.keys(imports)) imports[name] = new URL(imports[name], base).href;
const map = document.createElement('script');
map.type = 'importmap';
map.textContent = JSON.stringify({ imports });
document.currentScript.after(map);
