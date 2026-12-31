// The matrix is static source evidence, not a runtime feature or device test.
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

const imports = /\b(?:from\s*|import\s*(?:\(\s*)?)(['"])(@egret\/[^'"\r\n]+)\1/g;
const gestures = /\b(?:game|play|g)\s*\.\s*gestures\s*\(/;
const pinch = /\bpinch\s*(?::|\()/;
const bonesPlayerImport = /\bfrom\s*(['"])\.\/bones-runtime\/egret-bones\.mjs\1/;

export const KEY_APIS = [
  { id: 'createParticleEmitter', zh: '粒子发射器', en: 'Particle emitter', test: /\bcreateParticleEmitter\s*\(/ },
  { id: 'addJoint', zh: '2D 物理关节', en: '2D physics joints', test: /\.addJoint\s*\(/ },
  { id: 'createUiRoot', zh: '托管界面根节点', en: 'Managed UI root', test: /\bcreateUiRoot\s*\(/ },
  { id: 'createBrowserVideo', zh: '网页视频', en: 'Browser video', test: /\bcreateBrowserVideo\s*\(/ },
  { id: 'createTextInput', zh: '文字输入框', en: 'Text input', test: /\bcreate(?:Browser)?TextInput\s*\(/ },
  { id: 'Spine', zh: 'Spine 运行时接入', en: 'Spine runtime integration' },
  { id: 'EgretBones', zh: '白鹭龙骨 7 独立播放器', en: 'Standalone Egret Bones 7 player' },
  { id: 'touch-input-factories', zh: '触控与指针输入工厂', en: 'Touch and pointer input factories', test: /\b(?:createTouchStick|createTouchButton|createPlayTouch|createPointerInput|createBrowserPointerInput)\s*\(/ },
  { id: 'game.show', zh: '数据描述式原生界面', en: 'Declarative native UI', test: /\b(?:game|play|g)\s*\.\s*show\s*\(/ },
  { id: 'createUiScreenStack', zh: '界面栈与模态', en: 'UI screen stack and modals', test: /\bcreateUiScreenStack\s*\(/ },
  { id: 'createUiSemantics', zh: '界面语义树', en: 'UI semantics tree', test: /\bcreateUiSemantics\s*\(/ },
  { id: 'createActionControl', zh: '原生动作按键', en: 'Native action buttons', test: /\bcreateActionControl\s*\(/ },
  { id: 'createSaveStore', zh: '版本化存档', en: 'Versioned saves', test: /\bcreateSaveStore\s*\(/ },
  { id: 'createTextTable', zh: '多语言文本表', en: 'Localized text tables', test: /\bcreateTextTable\s*\(/ },
  { id: 'createWorld3DApp', zh: 'World3D 应用', en: 'World3D application', test: /\bcreateWorld3DApp\s*\(/ },
  { id: 'createWorld3DView', zh: 'World3D 场景视图', en: 'World3D scene view', test: /\bcreateWorld3DView\s*\(/ },
  { id: 'createDynamicResolution3D', zh: '3D 动态分辨率', en: 'Dynamic resolution', test: /\bcreateDynamicResolution3D\s*\(/ },
  { id: 'createWorld3DStats', zh: '3D 帧性能统计', en: 'World3D frame statistics', test: /\bcreateWorld3DStats\s*\(/ },
  { id: 'createPositionalAudio3D', zh: '3D 空间音源', en: 'Positional audio', test: /\bcreatePositionalAudio3D\s*\(/ },
  { id: 'createWorld3DOverlay', zh: '原生 3D 界面叠加层', en: 'Native World3D UI overlay', test: /\bcreateWorld3DOverlay\s*\(/ },
  { id: 'createScreenMarkers3D', zh: '3D 场景屏幕标记', en: 'World3D screen markers', test: /\bcreateScreenMarkers3D\s*\(/ },
  { id: 'native-screen-markers', zh: '原生 World3D 屏幕标记', en: 'Native World3D screen markers', test: /\bcreate(?:Native|Overlay)ScreenMarkers3D\s*\(/ },
  { id: 'play3dAttached', zh: '现有 World3D 渲染器接入 Play', en: 'Attach Play to an existing World3D renderer', test: /\bplay3dAttached\s*\(/ },
  { id: 'createTerrainStream3D', zh: '流式地形', en: 'Terrain streaming', test: /\bcreateTerrainStream3D\s*\(/ },
  { id: 'createWater3D', zh: 'World3D 水面', en: 'World3D water', test: /\bcreateWater3D\s*\(/ },
  { id: 'waterPreset3D', zh: '海岸、河流与湖泊预设', en: 'Coast, river and lake presets', test: /\bwaterPreset3D\s*\(/ },
  { id: 'Water3D.turnWind', zh: '短波随风转向', en: 'Wind-driven short waves', test: /\b(?:sea|water)\s*\.\s*turnWind\s*\(/ },
  { id: 'createWake3D', zh: '船行浪迹', en: 'Surface wakes', test: /\bcreateWake3D\s*\(/ },
  { id: 'createRockGeometry3D', zh: '程序化岩石', en: 'Procedural rock geometry', test: /\bcreateRockGeometry3D\s*\(/ },
  { id: 'createGrovePlan3D', zh: '按生境分布植被', en: 'Habitat-based vegetation', test: /\bcreateGrovePlan3D\s*\(/ },
  { id: 'InstancedMesh3D', zh: 'World3D 网格实例化', en: 'World3D mesh instancing', test: /\bnew\s+InstancedMesh3D\s*\(/ },
  { id: 'Skeleton3D', zh: 'World3D 骨骼与蒙皮', en: 'World3D skeletons and skinning', test: /\bnew\s+(?:Skeleton3D|SkinnedMesh3D)\s*\(/ },
  { id: 'preparePrograms', zh: 'World3D 着色程序预热', en: 'World3D shader program preparation', test: /\brenderer\s*\.\s*preparePrograms\s*\(/ },
  { id: 'prepareGeometries', zh: 'World3D 网格分批预上传', en: 'Batched World3D geometry preparation', test: /\brenderer\s*\.\s*prepareGeometries\s*\(/ },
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

const SKIP = new Set(['vendor', 'node_modules', '.git', 'media', 'test', 'tests', 'tools', 'docs', 'assets', 'build', 'bundle', 'dist', 'bones-runtime']);
const SCRIPT = /\.(?:[cm]?js|[cm]?ts|html)$/;
const TEST_SCRIPT = /\.(?:test|spec)\.[cm]?[jt]s$/;

/** Count authored sources only. Generated bundles repeat the game code. */
export function sourceScripts(dir, out = []) {
  const entries = readdirSync(dir, { withFileTypes: true });
  const names = new Set(entries.filter(entry => entry.isFile()).map(entry => entry.name));
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    // A sync conflict such as "view 2.mjs" must not replace "view.mjs" in
    // evidence links. Keep numbered titles when there is no original sibling.
    const original = entry.name.replace(/ \d+(?=\.[^.]+$)/, '');
    if (original !== entry.name && names.has(original)) continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIP.has(entry.name)) sourceScripts(path, out);
    } else if (entry.isFile() && SCRIPT.test(entry.name) && !TEST_SCRIPT.test(entry.name)) out.push(path);
  }
  return out.sort();
}

/** Import/call indicators in a source file; a generic pointer factory is not proof of multitouch. */
export function detectCapabilities(text) {
  const found = new Set([...text.matchAll(imports)].map((match) => match[2]));
  for (const key of KEY_APIS) if (key.test?.test(text)) found.add(key.id);
  if ([...found].some((id) => id === '@egret/spine' || id.startsWith('@egret/spine/'))) found.add('Spine');
  if (bonesPlayerImport.test(text) && /\bcreateBonesPlayer\s*\(/.test(text)) found.add('EgretBones');
  const directPinch = found.has('@egret/engine/web/gestures') && /\bcreateGestures\s*\(/.test(text) && /\bonPinch\s*(?::|\()/.test(text);
  if (directPinch || (gestures.test(text) && pinch.test(text))) found.add('pinch-gesture');
  return found;
}
