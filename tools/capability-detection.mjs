// The matrix is static source evidence, not a runtime feature or device test.
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

const imports = /\b(?:from\s*|import\s*(?:\(\s*)?)(['"])(@egret\/[^'"\r\n]+)\1/g;
const gestures = /\b(?:game|play|g)\s*\.\s*gestures\s*\(/;
const pinch = /\bpinch\s*(?::|\()/;

export const KEY_APIS = [
  { id: 'createParticleEmitter', zh: '粒子发射器', en: 'Particle emitter', test: /\bcreateParticleEmitter\s*\(/ },
  { id: 'addJoint', zh: '2D 物理关节', en: '2D physics joints', test: /\.addJoint\s*\(/ },
  { id: 'createUiRoot', zh: '托管界面根节点', en: 'Managed UI root', test: /\bcreateUiRoot\s*\(/ },
  { id: 'createBrowserVideo', zh: '网页视频', en: 'Browser video', test: /\bcreateBrowserVideo\s*\(/ },
  { id: 'createTextInput', zh: '文字输入框', en: 'Text input', test: /\bcreate(?:Browser)?TextInput\s*\(/ },
  { id: 'Spine', zh: 'Spine 骨骼动画', en: 'Spine skeletons' },
  { id: 'touch-input-factories', zh: '触控与指针输入工厂', en: 'Touch and pointer input factories', test: /\b(?:createTouchStick|createTouchButton|createPlayTouch|createPointerInput|createBrowserPointerInput)\s*\(/ },
  { id: 'game.show', zh: '数据描述式原生界面', en: 'Declarative native UI', test: /\b(?:game|play|g)\s*\.\s*show\s*\(/ },
  { id: 'createUiScreenStack', zh: '界面栈与模态', en: 'UI screen stack and modals', test: /\bcreateUiScreenStack\s*\(/ },
  { id: 'createWorld3DOverlay', zh: '原生 3D 界面叠加层', en: 'Native World3D UI overlay', test: /\bcreateWorld3DOverlay\s*\(/ },
  { id: 'createScreenMarkers3D', zh: '3D 场景屏幕标记', en: 'World3D screen markers', test: /\bcreateScreenMarkers3D\s*\(/ },
  { id: 'createMovementControl', zh: '原生移动控件', en: 'Native movement controls', test: /\bcreateMovementControl\s*\(/ },
  { id: 'createControlKeys', zh: '控件键盘与手柄导航', en: 'Control key navigation', test: /\bcreateControlKeys\s*\(/ },
  { id: 'createBrowserAudio', zh: '浏览器音频宿主', en: 'Browser audio host', test: /\bcreateBrowserAudio\s*\(/ },
  { id: 'game.touchStick', zh: '原生虚拟摇杆', en: 'Native touch stick', test: /\b(?:game|play|g)\s*\.\s*touchStick\s*\(/ },
  { id: 'game.dragAndDrop', zh: '原生拖放', en: 'Native drag and drop', test: /\b(?:game|play|g)\s*\.\s*dragAndDrop\s*\(/ },
  { id: 'game.gestures', zh: '原生手势', en: 'Native gestures', test: gestures },
  { id: 'pinch-gesture', zh: '原生双指缩放回调', en: 'Native pinch callback' },
  // Recognize the play-host receiver names in the games, not cloth.pin or tarp.pin.
  { id: 'game.pin', zh: '屏幕安全区锚定', en: 'Screen-area pinning', test: /\b(?:game|play|g|p)\s*\.\s*pin\s*\(/ },
  { id: 'onScreenChange', zh: '屏幕变化响应', en: 'Screen change response', test: /\b(?:game|play|g|p|ui)(?:\s*\.\s*browser)?\s*\.\s*onScreenChange\s*\(/ }
];

const SKIP = new Set(['vendor', 'node_modules', '.git', 'media', 'test', 'tests', 'tools', 'docs', 'assets', 'build', 'bundle', 'dist']);

/** Source only: generated bundles contain engine implementation and would inflate usage. */
export function sourceScripts(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIP.has(entry.name)) sourceScripts(path, out);
    } else if (entry.isFile() && /\.(?:m?js|[cm]?ts|html)$/.test(entry.name)) out.push(path);
  }
  return out.sort();
}

/** Import/call indicators in a source file; a generic pointer factory is not proof of multitouch. */
export function detectCapabilities(text) {
  const found = new Set([...text.matchAll(imports)].map((match) => match[2]));
  for (const key of KEY_APIS) if (key.test?.test(text)) found.add(key.id);
  if ([...found].some((id) => id === '@egret/spine' || id.startsWith('@egret/spine/'))) found.add('Spine');
  if (gestures.test(text) && pinch.test(text)) found.add('pinch-gesture');
  return found;
}
