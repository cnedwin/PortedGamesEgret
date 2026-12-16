// The 19 empty rows from the published capability matrix at this commit.
export const REVIEW_BASE = '6b2e9d0e7efac5c986882fa47ea209a55c4aa982';

const text = (zh, en) => ({ zh, en });
const use = (file, via, ...signals) => ({ file, via, signals });
const candidate = (game, file, zh, en) => ({ game, file, route: text(zh, en) });
const spineEvaluation = {
  file: 'FivePhases/src/view/spine43-portrait.mjs',
  report: 'FivePhases/docs/SPINE43-VERIFICATION.md',
};

export const COVERAGE_REVIEW = [
  {
    id: '@egret/engine/webgpu',
    note: text('《沙画江山》在 2D 画布上选择 WebGPU。固定引擎的浏览器宿主会创建共享 2D WebGPU Host。',
      'Sand Scroll selects WebGPU for its 2D canvas. The pinned browser game host creates the shared 2D WebGPU host.'),
    examples: [use('SandScroll/src/main.mjs', 'createBrowserGame → 2D WebGPU',
      "from '@egret/engine/web/game'", 'await createBrowserGame({', "'webgpu' : 'webgl2'")],
  },
  {
    id: '@egret/engine/webgl2',
    note: text('《灯影·闹天宫》默认选择 2D WebGL2，皮影、半透明效果和百身术通过共享 2D 宿主绘制。',
      'Lantern Shadows selects 2D WebGL2 by default. Puppets, translucency and the clone sequence draw through the shared 2D host.'),
    examples: [use('LanternShadows/src/main.mjs', 'play → 2D WebGL2',
      "from '@egret/engine/play'", 'await enginePlay({', "'webgpu':'webgl2'")],
  },
  {
    id: '@egret/engine/text',
    note: text('《洗冤笔录》的短标签使用浏览器宿主管理的文本显示对象和栅格缓存。卷宗长文另用段落排版。',
      'The Inquest Scrolls uses host-managed text display objects and a raster cache for short labels. Long case text uses paragraph layout.'),
    examples: [use('InquestScrolls/src/view/type.mjs', 'game.browser.createLabel → TextField',
      'const making = game.browser', '.createLabel({ text: state.text')],
  },
  {
    id: '@egret/engine/web/text',
    note: text('《洗冤笔录》创建第一批界面标签时，由固定引擎加载 Canvas 文本栅格提供器。',
      'The pinned engine loads its Canvas text raster provider when The Inquest Scrolls creates its first UI labels.'),
    examples: [use('InquestScrolls/src/view/type.mjs', 'game.browser.createLabel → createCanvasTextRasterProvider',
      'const making = game.browser', '.createLabel({ text: state.text')],
  },
  {
    id: '@egret/engine/web/image',
    note: text('《云上活字局》通过叠加层加载标题和印章 PNG。固定引擎将 PNG 交给浏览器纹理提供器。',
      'Skybound Press loads its title and seal PNGs through the overlay. The pinned engine sends those PNGs through its browser texture provider.'),
    examples: [use('SkyboundPress/src/ui/press-ui.mjs', 'game.loadTexture → createBrowserTextureProvider',
      "game.loadTexture(new URL('../../assets/press/title.png'", "game.loadTexture(new URL('../../assets/press/seal.png'")],
  },
  {
    id: '@egret/engine/resources',
    note: text('《洗冤笔录》从卷宗清单装载字体。浏览器清单加载器委托核心字体内容加载器管理资源。',
      'The Inquest Scrolls loads its casebook fonts from a manifest. Its browser manifest loader delegates resource handling to the core font content loader.'),
    examples: [use('InquestScrolls/src/view/type.mjs', 'createManifestFontContentLoader → createFontContentLoader',
      "from '@egret/engine/web/resources'", 'transport = createManifestFontContentLoader(')],
  },
  {
    id: '@egret/engine/input',
    note: text('《风雪山神庙》把画布指针采样交给战斗瞄准。浏览器指针适配器使用核心指针输入。',
      'Snow Temple uses canvas pointer samples for combat aim. The browser pointer adapter uses core pointer input.'),
    examples: [use('SnowTemple/src/web-input.mjs', 'createBrowserPointerInput → createPointerInput',
      "from '@egret/engine/web/pointer'", 'const world = createBrowserPointerInput(geometry)')],
  },
  {
    id: '@egret/engine/ui/view-session',
    note: text('《桃溪县令》的营建等界面用 game.show 创建，Play 通过原生视图会话管理绑定和生命周期。',
      'Peach Creek creates its construction and other screens with game.show. Play manages bindings and lifecycle through a native view session.'),
    examples: [use('PeachCreek/src/ui.mjs', 'game.show → createPlayViewSession',
      'record.view = buildWithSemantics(', 'game.show(description, {')],
  },
  {
    id: '@egret/engine/ui/view',
    note: text('《鲁班造桥》的选关界面通过浏览器兼容入口调用同一个 planView 布局实现。',
      'Luban Bridge lays out its level selector with the same planView implementation through the browser compatibility entry.'),
    examples: [use('LubanBridge/src/view/screens.mjs', '@egret/engine/web/view → planView',
      "import { planView } from '@egret/engine/web/view'", 'const plan = planView({')],
  },
  {
    id: '@egret/engine/web/keyboard',
    note: text('《心动选修课》使用 Play 的键盘状态处理界面按键。固定引擎的 Play 宿主接入浏览器键盘适配器。',
      'Love Elective uses Play keyboard state for UI key handling. Its pinned Play host connects the browser keyboard adapter.'),
    examples: [use('LoveElective/src/engine/stage.mjs', 'play / keys.pressed → createBrowserKeyboardInput',
      "import { play } from '@egret/engine/play'", 'native.keys.pressed(event.code)')],
  },
  {
    id: '@egret/engine/input/hover',
    note: text('《洗冤笔录》的案卷证物使用浏览器悬停适配器。它用核心 Hover Input 处理命中和状态变化。',
      'Inquest Scrolls case-file evidence uses the browser hover adapter, which uses core Hover Input for picking and state transitions.'),
    examples: [use('InquestScrolls/src/view/casebook.mjs', 'createBrowserHoverInput → createHoverInput',
      "from '@egret/engine/web/hover'", 'hover = createBrowserHoverInput(')],
  },
  {
    id: '@egret/engine/video',
    note: text('《茶马古道》的结尾短片和《千机巧匠》的剧情视频都用浏览器视频适配器，适配器通过核心视频 API 管理播放。',
      'The Tea Horse Road ending and Mechanism City story clips use the browser video adapter, which manages playback through the core video API.'),
    examples: [
      use('TeaHorseRoad/src/ui/screens.mjs', 'createBrowserVideo → createVideo',
        "from '@egret/engine/web/video'", 'createBrowserVideo({'),
      use('MechanismCity/src/screens.mjs', 'createBrowserVideo → createVideo',
        "from '@egret/engine/web/video'", 'createBrowserVideo({'),
    ],
  },
  {
    id: '@egret/engine/web/loop',
    note: text('《千机巧匠》完成资源准备后显式启动 game.loop。该循环由浏览器宿主的帧调度器驱动。',
      'Mechanism City explicitly starts game.loop after asset preparation. The browser host’s frame scheduler drives that loop.'),
    examples: [use('MechanismCity/src/main.mjs', 'createBrowserGame / loop.start → createBrowserFrameLoop',
      "from '@egret/engine/web/game'", 'autoStart: false', 'game.loop.start()')],
  },
  {
    id: '@egret/spine',
    priority: 1,
    evaluation: spineEvaluation,
    note: text('《五行牌阵》的主角使用现有立绘和动作生成 4.3 骨架，在私有评估环境创建实例并绘制蒙皮。公开试玩使用原有骨骼播放器。',
      'Five Phases generates a 4.3 skeleton from its existing protagonist art and motions, and instantiates and draws it in a private evaluation. Public play uses the existing portrait player.'),
    candidate: candidate('FivePhases', 'FivePhases/src/view/portrait.mjs',
      '选一套有权使用的立绘重新导出 4.3，验证骨架实例创建、蒙皮和首帧姿态。',
      'Re-export one authorized portrait in 4.3 and verify skeleton instantiation, skinning and the first pose.'),
  },
  {
    id: '@egret/spine/web',
    priority: 1,
    evaluation: spineEvaluation,
    note: text('同一立绘使用白鹭的浏览器清单加载器加载骨架、图集和纹理。损坏的骨架响应会触发原播放器回退。',
      'The same portrait loads its skeleton, atlas and texture through the Egret browser manifest loader. A damaged skeleton response activates the existing player as fallback.'),
    candidate: candidate('FivePhases', 'FivePhases/tools/spine-export.mjs',
      '从网页清单加载骨架和图集，核对完整资源、缺页或坏摘要时的回退，以及离开战斗后的释放。',
      'Load a skeleton and atlas from a browser manifest. Verify intact assets, fallback on missing pages or a bad digest, and disposal on leaving combat.'),
  },
  {
    id: 'Spine',
    priority: 1,
    evaluation: spineEvaluation,
    note: text('《五行牌阵》在原战斗流程中验证待机、出招、命中事件、受击和回到待机。命中计时与战斗判定仍由原演出队列控制。',
      'Five Phases validates idle, attack, the impact event, hit response and return to idle in its existing combat flow. The original presentation timeline continues to own the impact timing and combat result.'),
    candidate: candidate('FivePhases', 'FivePhases/src/view/portrait.mjs',
      '用同一套立绘跑完待机、出招、命中事件、受击和重置，核对音画时点和缺资源时的替代演出。',
      'Run idle, attack, impact event, hit and reset on the same portrait. Check audio-visual cues and the fallback when assets are missing.'),
  },
  {
    id: '@egret/engine/ui/editing',
    priority: 2,
    note: text('现有页面已验证普通浏览器文本框和字形提供器。独立的画布富文本编辑器仍缺真实游戏案例。',
      'Existing pages use browser text fields and a glyph provider. The standalone canvas text editor still needs a game case.'),
    candidate: candidate('InquestScrolls', 'InquestScrolls/src/view/notes.mjs',
      '在笔录编辑中验证中文输入法组合、跨行选择、撤销、键盘收起后焦点恢复和草稿保存。',
      'Use the case notes to verify Chinese IME composition, cross-line selection, undo, focus restoration after keyboard dismissal and draft saving.'),
  },
  {
    id: '@egret/engine/web/wechat-text-input',
    priority: 3,
    note: text('《洗冤笔录》目前在微信兼容场景用字盘。独立微信键盘适配器需要真微信小游戏环境。',
      'The Inquest Scrolls currently uses its character palette for WeChat compatibility. The dedicated keyboard adapter needs a real WeChat Mini Game environment.'),
    candidate: candidate('InquestScrolls', 'InquestScrolls/src/view/verdict.mjs',
      '在判词输入中复测微信键盘的确认、取消、切后台恢复和判词存档，保留字盘回退。',
      'Exercise keyboard confirm, cancel, background recovery and verdict saving in WeChat, with the character palette available as fallback.'),
  },
  {
    id: '@egret/engine/web/input',
    priority: 3,
    note: text('这一路提供独立鼠标事件和位图按钮。现有指针锁定、指针适配器与菜单控件分别走别的入口。',
      'This entry provides standalone mouse input and bitmap buttons. Existing pointer lock, pointer adapters and menu controls use other entries.'),
    candidate: candidate('LoveElective', 'LoveElective/src/screens/wardrobe.mjs',
      '选一个衣柜饰品图按钮，核对悬停、按压、拖离取消、禁用和弹层遮挡，同时复测原有键盘和触屏。',
      'Use one wardrobe accessory image button to verify hover, press, drag-out cancellation, disabled state and modal occlusion. Recheck keyboard and touch.',
    ),
  },
];

export function hasReviewSignals(example, source) {
  return example.signals.every((signal) => source.includes(signal));
}
