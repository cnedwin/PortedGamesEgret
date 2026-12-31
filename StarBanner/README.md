# 星旗战记 · Starbanner Tactics

## 简介 · Introduction

星旗战记是基于[新白鹭引擎 Egret Rebuild](https://github.com/cnedwin/Egret_rebuild)独立开发的斜 45 度 3D 战棋游戏 Demo，日系西幻风格，卡通渲染。晨星王国与夜鸦公国在一块浮空沙盘上对阵：用村庄和要塞的收入在兵营、飞羽塔、港口招兵，派剑士和枪兵去占领村庄，用骑士冲锋、弓手守点、投石车轰城，最后击倒敌方指挥官或攻破敌方要塞取胜。

- 战斗规则：伤害随攻方剩余生命变化，防御星随守方生命打折，河流与沙滩反而加重伤害；每个兵种有自己的暴击条件（骑士整整冲出 6 格、弓手原地不动、枪兵并肩站、猎犬围猎……）；被打的一方若还活着、够得着就会反击；占领、收入、建筑回血、援军、法师治疗、魔女诅咒、运输采用固定数值。详见 [docs/DESIGN.md](docs/DESIGN.md)。
- 四位指挥官（赛琳、埃德蒙、维蕾塔、格伦）、两个阵营、三张地图、全部兵种和建筑的外观与设定都是本作原创；音乐和音效全部由代码合成。
- 遭遇战可选地图、双方指挥官、难度（轻松 / 标准 / 困难）和先后手；每个回合结束自动存档，关掉页面回来能接着打。

Starbanner Tactics is a 45-degree 3D tactics game demo built independently on the [new Egret engine, Egret
Rebuild](https://github.com/cnedwin/Egret_rebuild), in a toon-shaded Japanese western-fantasy style. The Morningstar
Kingdom and the Nightraven Duchy face each other on a floating diorama: spend the income of villages and strongholds
on troops from barracks, aeries and harbours, send swordsmen and pikemen to take villages, charge with knights, hold
ground with archers, batter walls with trebuchets, and win by felling the enemy commander or breaking their
stronghold.

- Combat rules: damage scales with the attacker's remaining health, cover stars weaken as the
  defender is hurt, rivers and beaches make wounds worse; each unit has its own critical condition (a knight charging
  exactly six tiles, an archer standing still, pikemen side by side, hounds hunting in pairs…); a surviving defender
  within reach strikes back; capture, income, building repair, reinforcing, a mage's healing, a witch's hex and
  carrying use the fixed game values. See [docs/DESIGN.md](docs/DESIGN.md).
- The four commanders (Seline, Edmund, Vireta, Garron), the two factions, the three maps and the look and lore of
  every unit and building are this game's own; all music and sound is synthesized in code.
- A skirmish picks the map, both commanders, the difficulty (easy, normal, hard) and who moves first; the battle is
  saved at the end of every turn and can be resumed later.

试玩 · Play: <https://cnedwin.github.io/PortedGamesEgret/StarBanner/>

## 玩法与操作 · How to play

**目标 · Goal**：击倒敌方指挥官，或把敌方要塞的耐久打到 0。 · Fell the enemy commander, or bring the enemy stronghold to 0.

**一个回合 · A turn**

1. 回合开始，你的要塞和每座村庄各给 100 金；你的建筑回复 10 点耐久，指挥官回复 5 点生命。 · Your stronghold and each village give 100 gold; your buildings mend 10, your commander 5.
2. 选一个还没行动的单位 → 选一个能走到的蓝色格子 → 在菜单里选攻击、占领、援军、治疗、诅咒、登乘、卸下、战意技或待命。每个单位每回合行动一次，行动后变灰。 · Pick a ready unit → a blue tile → an action. Each unit acts once a turn and greys out after.
3. 在自己的兵营、飞羽塔或港口选兵种，再从绿色出兵格中挑一格。触屏第一次点选预览，第二次确认。每座建筑每回合可招募一次，新兵下回合行动。 · Choose a unit at a barracks, aerie or harbour, then select a green deployment tile. On touch, tap once to preview and again to deploy. Each building recruits once per turn. Recruits act on the next turn.
4. 结束回合，电脑行动。 · End the turn; the computer moves.

**战斗 · Fighting**：攻击前的预测面板写着这一击的伤害范围、会不会暴击、对方的反击。单位卡写着每个兵种的暴击条件；指挥官的战意槽满了就能放战意技。 · The forecast shows the damage range, whether it is critical, and the counter. The unit card states each unit's critical condition; a full rally meter lets the commander use their art.

| 输入 · Input | 操作 · Controls |
|---|---|
| 鼠标 · Mouse | 左键点模型选兵或打开兵营，空地只查看。悬停预览路径和伤害，左键确认落点、目标或出兵格。左键或中键拖动平移，滚轮围绕指针缩放，游戏区域内右键取消或返回。 · Click pieces or barracks to select them, and empty ground to inspect. Hover for paths and forecasts, then click a tile or target to confirm. Drag with the left or middle button to pan, scroll to zoom at the pointer, or right-click inside the game to go back. |
| 键盘 · Keys | 方向键 / WASD 移动光标，Enter / 空格 / Z 确定，Esc / X 取消，Q / E 转视角，Tab 下一个待命单位，R 敌方威胁范围，F 结束回合，M 菜单，+ / − 缩放 · arrows or WASD move the cursor, Enter / Space / Z confirm, Esc / X cancel, Q / E turn the view, Tab next ready unit, R enemy threat, F end turn, M menu, + / − zoom |
| 手柄 · Gamepad | 摇杆 / 十字键移动光标，A 确定，B 取消，LB / RB 转视角，Y 下一个单位，X 威胁范围，Start 菜单，Select 结束回合，右摇杆平移 · stick or d-pad move, A confirm, B cancel, LB / RB turn, Y next unit, X threat, Start menu, Select end turn, right stick pans |
| 触屏 · Touch | 点选单位和格子（移动时点一次看路线、再点一次确认），双指缩放，拖动平移，屏幕下方有结束回合、下一个、威胁范围、转视角、缩放按钮 · tap units and tiles (in a move, one tap shows the path, a second goes), pinch to zoom, drag to pan; buttons along the bottom |

选中骑士时，金色蹄印标出能对已见敌军打出暴击的落点。点敌人反查，重复点选可切换路线。比较伤害、反击后，选蹄印试走。冲锋要求离回合起点恰好六格，绕行凑够六步无效。底座的星纹和双刻线区分双方。

Select a knight to reveal gold hoofprints for critical hits against visible enemies. Pick an enemy to compare routes and damage, then pick a hoofprint to try the move. A charge must end exactly six tiles from the start of the turn. Detours do not count. Stars and twin bars distinguish the two armies.

网址参数 · URL parameters：`?quality=low|medium|high`、`?backend=webgpu`、`?lang=en`、`?seed=`、`?battle=wheat|coves|spine`（直接开打 · straight into a battle）。

## 战役与迷雾 · Campaign and fog

- 标题页的「星旗战役」从麦浪渡口开打。胜利后解锁双子海湾和龙脊，战果页可进入下一章或重打。战役与遭遇战分别保存，通过战场菜单的「保存并返回标题」可切换。 · Start the campaign at Wheatwater Ford. Victories unlock Twin Coves and Dragonspine. The campaign and skirmishes have separate saves. Use Save and return to title to switch between modes.
- 遭遇战准备页可开关战争迷雾。友军和已占建筑提供视野，雾中的敌兵、归属和战斗情报需侦察后才能看见。电脑也按已观察到的敌情选择目标。 · Toggle fog of war at skirmish setup. Friendly troops and buildings provide sight. Enemy positions, ownership and battle intelligence are hidden outside sight, and the AI targets what it has observed.

## 美术、声音与数值 · Art, sound and numbers

- 兵种、指挥官、建筑和树木山石先由文字描述生成原创的概念图，再用 Tripo 生成 3D 模型；人形单位和指挥官绑定骨骼，带待机、行走、出手、受击、倒下五段动作；再压成高、中、低三档。头像取自同一批概念图。来源和处理见 [docs/ASSETS.md](docs/ASSETS.md)。 · Units, commanders, buildings, trees and peaks were first drawn as original concept pictures from written descriptions, then modelled by Tripo; humanoids are rigged with idle, walk, strike, hurt and fall; all packed into high, medium and low sets. Portraits come from the same concept pictures. See docs/ASSETS.md.
- 卡通渲染：分层明暗、边缘光、阵营换色（模型上的蓝色按阵营换成绯红）、行动后变灰、受击闪白，都在一个自定义片元着色器里；单位和建筑另有后期描边。 · Toon shading: banded light, rim light, the team colour swap, grey once acted and a white flash on a hit live in one custom fragment hook; units and buildings get a post-process ink outline.
- 声音：三段循环曲和两段胜负短曲从原创合成曲谱预先导出为 MP3，按需加载。短音效仍用代码合成。 · The three music loops and two result cues are exported from the original synthesized scores to MP3 and loaded as needed. Short effects are synthesized in the browser.
- 电脑对手按期望伤害、被反击和下回合挨打的风险、占领和地形估值，三档难度的谨慎程度和随机性不同。 · The computer weighs expected damage, the counter and next turn's danger, capture and cover; the three levels differ in caution and noise.

## 引擎能力对照表 · Engine capabilities

| 引擎入口 / API · Entry / API | 在本游戏中的用途 · Use in this game | 文件 · File |
|---|---|---|
| `setSortableChildren`, `setZIndex` (7.6) | 伤害与治疗数字复用后仍浮在军徽上方，新数字优先。 · Reused damage and healing labels stay above unit badges, with the newest number in front. | `src/hud.mjs` |
| `sdfSweep` · `createSdfGeometry3D` (7.4) | 一个渐细笔触转出战棋光标四角 · Four rotations of one tapered stroke frame the cursor tile. | `src/view/overlay.mjs` |
| `@egret/engine/shader2d` · `setShaderParameter` (7.5) | 生命低于一半时头像逐渐褪色并显出红边，隐藏的敌军不显示伤情 · Portraits lose colour and gain a red edge below half health. Hidden units reveal no injury cues. | `src/hud.mjs` |
| `@egret/engine/webgpu/world3d` · `createWorld3DApp` | 3D 程序、画质档位、帧循环；默认 WebGL2，`?backend=webgpu` 走 WebGPU · the 3D app, quality presets and frame loop; WebGL2 by default, WebGPU with `?backend=webgpu` | [src/view/stage.mjs](src/view/stage.mjs) |
| `@egret/engine/world3d` · `createPerspectiveCamera3D`、`createDirectionalLight3D`、`createHemisphereLight3D`、`createGradientCubeTexture3D` | 斜 45 度镜头、带阴影的日光、天光与渐变天空 · the 45-degree camera, shadowed sun, sky light and gradient sky | [src/view/stage.mjs](src/view/stage.mjs) |
| `renderer.postProcess`（`outlineLayers`、`bloom`、`fxaa`） | 单位与建筑的墨线描边、泛光、抗锯齿 · ink outlines on units and buildings, bloom, antialiasing | [src/view/stage.mjs](src/view/stage.mjs) |
| `createToonMaterial3D`、`createCustomShader3D`（片元钩子） | 卡通分层光照、边缘光、阵营换色、变灰、闪白 · banded toon light, rim, team colour swap, grey and flash | [src/view/toon.mjs](src/view/toon.mjs) |
| `createCustomShader3D`（顶点钩子） | 水面起伏、草花摇摆 · the water's swell, swaying grass and flowers | [src/view/board.mjs](src/view/board.mjs) |
| `createGeometry3D`、`InstancedMesh3D` | 沙盘地面、岸壁和侧壁；树、山、礁石、桥板、草丛按实例批量画 · the board's ground, banks and walls; trees, peaks, reefs, planks and grass as instanced batches | [src/view/board.mjs](src/view/board.mjs) |
| `loadGltf3D`（meshopt）、`computeObjectBounds3D`、`Skeleton3D` | 读压缩后的模型、量尺寸放进格子、每个单位一副独立骨骼 · compressed models loaded, measured to fit a tile, each unit its own bones | [src/view/assets.mjs](src/view/assets.mjs) |
| `AnimationMixer3D` | 人形单位的待机、行走、出手、受击、倒下动作与淡入淡出 · humanoid idle, walk, strike, hurt and fall clips with cross-fades | [src/view/figures.mjs](src/view/figures.mjs) |
| `InstancedMesh3D`、`createUnlitMaterial3D` | 移动、攻击、战意技范围和路线、光标 · move, attack and art ranges, the path, the cursor | [src/view/overlay.mjs](src/view/overlay.mjs) |
| `InstancedMesh3D`、`createRingGeometry3D` | 火花、光点、箭矢弩箭石弹魔弹、占领光环 · sparks, motes, missiles, capture rings | [src/view/effects.mjs](src/view/effects.mjs) |
| `Raycaster3D` | 鼠标和触屏点到的格子 · the tile under the mouse or finger | [src/view/stage.mjs](src/view/stage.mjs) |
| `projectToViewport3D` | 单位头顶的生命数字、伤害飘字、菜单位置 · health badges, damage figures and menu placement | [src/play.mjs](src/play.mjs) |
| `@egret/engine/kit` · `createSaveStore` | 设置、进行中的一局、战绩，带版本和坏档另存 · settings, the battle in progress and the record, versioned, a bad save set aside | [src/saves.mjs](src/saves.mjs) |
| `@egret/engine/web/kit` · `browserSaveStorage` | 浏览器里的存档存储，拒绝写入时不报错 · the browser's save storage, quiet when refused | [src/main.mjs](src/main.mjs) |
| `@egret/engine/kit` · `encodeWav` | 合成好的音效与曲子编码成 WAV 交给混音器 · synthesized effects and pieces encoded for the mixer | [src/audio/sound.mjs](src/audio/sound.mjs) |
| `@egret/engine/web/audio` · `createBrowserAudio` | 音效与音乐两条总线、循环曲、淡入淡出、限幅 · effects and music buses, looping pieces, fades, a limiter | [src/audio/sound.mjs](src/audio/sound.mjs) |
| `@egret/engine/input/gamepad` · `createGamepadInput` | 手柄按键、摇杆、方向连发 · gamepad buttons, sticks and repeat | [src/input.mjs](src/input.mjs) |
| `createWorld3DOverlay` · `fit: 'expand'`、`portrait`、`game.onScreenChange`、`uiScale` | 透明 2D 舞台随 3D 画布扩展并原地适配横竖屏；UI 独立缩放、空白手势穿透 · transparent 2D stage above 3D, in-place orientation, independent UI scale and empty-area gesture routing | [src/ui/host.mjs](src/ui/host.mjs) |
| `createWorld3DOverlay` · `renderMode:'on-demand'`、`webgl2PageBatching:'single-page'`、`getStartupTiming()` | 静止画面保留原生提交、画面变化才重新绘制；单页纹理批处理与启动阶段观测 · native retained frames and redraw on change, single-page batching and startup attribution | [src/ui/host.mjs](src/ui/host.mjs)、[test/perf-route.mjs](test/perf-route.mjs) |
| `@egret/engine/ui` · `createActionControl`、`createToggleControl`、`createSelectionGroup`、`createControlKeys`、`createHoverControl` | 操作、开关、单选、键盘与鼠标状态 · action, toggle, choice, key and hover state | [src/ui/kit.mjs](src/ui/kit.mjs) |
| `createUiLayerManager`、`createUiScreenStack`、`createUiRoot`、`setTree(tree,{responsive:true})`、`onAttach` | 标题到结算；原生托管根按屏幕变化改变布局树，控件发布后注册输入及语义 · native pages and modal stack, responsive root topology and registration after attachment | [src/screens.mjs](src/screens.mjs) |
| `createUiSemantics`、`createBrowserSemantics`、`createUiTester` | 发布命名语义树、浏览器辅助功能映射与按名称验收 · named semantic tree, browser accessibility projection and named-control testing | [src/ui/host.mjs](src/ui/host.mjs) |
| `createAtlasLabel`、`loadTexture`、`textureFromCanvas` | 双语文字、头像与地图缩略图；引擎排队限制图片并发占用，游戏保留去重及纹理租约 · bilingual labels, portraits and thumbnails; native admission with game-owned reuse and leases | [src/ui/kit.mjs](src/ui/kit.mjs)、[src/ui/host.mjs](src/ui/host.mjs) |
| `verify --screens` | 原生实际命中矩形参与安全区、触控目标及间距检测 · native hit rectangles participate in safe-area, touch-target and separation checks | [test/screen-route.mjs](test/screen-route.mjs) |

## 已验证 · Verified

- WebKit 首场景追加检查：遭遇战→出阵→第 1 回合后的真实 3D 场景可见；移动 Apple WebKit 固定背缓冲，保留画质档及玩法；65/65 Node。详见 QUALITY，未测 iPhone 真机性能。 / Actual first-world-scene screenshots pass after the mobile Apple WebKit fixed-back-buffer fallback, preserving quality and rules; 65/65 Node tests. See QUALITY; physical iPhone performance untested.

- 2026-11-28：Windows Playwright WebKit iPhone 15 Pro 配置下修复启动兼容问题，标题截图及触摸设置通过，64/64 Node 测试通过；不是 iPhone 真机验收。见 [QUALITY.md](QUALITY.md)。 · Startup, title screenshot and touch Settings pass on Windows Playwright WebKit in an iPhone 15 Pro profile; 64/64 Node tests pass. Not a physical iPhone test. See QUALITY.md.

- `node --test test/*.test.mjs` 覆盖战斗数值和规则、AI 装卸与迷雾、战役解锁、存档迁移和双语文字。 · Node tests cover battle rules, AI transport and fog, chapter unlocks, save migration and bilingual text.
- `node test/accept.mjs` 覆盖键盘出阵、移动、手选出兵、敌方回合、续档和坏档恢复。随仓库的截图基线来自 Linux 软件渲染，Windows 上需单独核对实际画面。 · The browser acceptance covers keyboard setup, movement, deployment, enemy turns, save resume and damaged save recovery. The bundled reference images use Linux software rendering. Review current images separately on Windows.
- 原生叠加层相关的按名称控件验收、`test/touch-accept.mjs` 的拖动及多触点、`test/art-accept.mjs` 的合法存档战意技与 `test/screen-route.mjs` 的可重放多屏检查，详见 [UI-MIGRATION.md](UI-MIGRATION.md) 和 [QUALITY.md](QUALITY.md)。 · See UI-MIGRATION and QUALITY for native named-control acceptance, multi-touch, legal replay-based rally art and the multi-screen route.
- 品质验收见 [QUALITY.md](QUALITY.md)（`node ../tools/quality.mjs .`）。 · Quality results in QUALITY.md.
- Windows Edge RTX 5090 Laptop 与 Fold7 外屏实际浏览器已验证操作和横竖屏；手柄使用浏览器标准 Gamepad 模拟，未验真手柄、Fold7 内屏或读屏器。 · Actual Windows Edge/RTX and Fold7 outer-screen browser input were tested. The standard Gamepad path was simulated; a physical controller, inner display and screen reader were not tested.

- 正式引擎 0e7b2932 的本地候选通过 50 项 Node、10 项原生接口专项、40 项功能验收，以及 8 机型 64 个新鲜原生命中区域检查点，以及最紧横屏英文 12 状态（均 0 错误、0 警告）；Windows RTX 与 Fold7 实体外屏的操作和静止叠加层提交复测见 QUALITY。 · The official engine-copy candidate passes 50 Node, 10 native interface and 40 functional checks, plus 64 fresh native screen checkpoints and 12 additional tight-landscape English checkpoints (zero errors/warnings). QUALITY records the hardware PC and Fold7 outer-screen interaction and idle-overlay dispatch results.
- 本次原生接口的专项入口为 `node test/native-ui-accept.mjs`；静止叠加层原生提交、持续更新与启动阶段由 `test/perf-route.mjs` 记录，实际结果见 QUALITY。 · Native-interface regression has a dedicated route; the performance route records static overlay submits, continuing updates and startup phases. See QUALITY for results.

- 本次生产包重生成 31 路径一致、Node 53/53；浏览器功能 40/40、触屏 12/12、战意技 2/2、原生 UI 10/10、21 项模型资源拒绝恢复，以及实际 PC WebGPU 10/10。原截图基线未修改，无浏览器错误；未实听扬声器。 · Reproducible production delivery, 53 Node and 40 functional checks, touch 12/12, rally 2/2, native UI 10/10, deliberate model failure and actual PC WebGPU 10/10. Reference images unchanged; speaker listening not tested.
- 同一原生引擎的生产 ESM 交付专项：实体 PC 在固定 40 ms/10/5 Mbps 模拟网络下，打开至标题的两次平均 8.50→4.60 s，脚本 329→12；出阵仍 102–142 ms。实际公网及手机结果见 QUALITY。 · Controlled real-PC browser delivery tests reduce mean title time from 8.50 to 4.60 s and script requests from 329 to 12; Deploy is still 102–142 ms. QUALITY distinguishes public and device runs. 同网络实体 Fold7 标题两次平均 7.81→4.09 s，出阵不声称加速。 / The physical Fold7 controlled title mean falls from 7.81 to 4.09 s; Deploy is not claimed faster.

- 首屏预取专项 Node 60/60、实际硬件浏览器分档/503/直接战斗/非法配置 5 cases / 18 assertions；原 21 项模型拒绝恢复、主流程 40/40、触屏 12/12、战意技 2/2 均通过，0 浏览器错误且原截图基线未更新。详见 QUALITY。 · Model-prefetch unit and real-browser boundaries, original failure recovery, 40 functional, 12 touch and two rally checks pass without errors; reference images remain unchanged. See QUALITY.
- 标题模型传输专项补充：World3D 选择真实画质后，与后续 2D 叠加层初始化并行准备同一批模型 bytes；保留原解析/解码与完整沙盘标题，实测 同约束 PC 4566.5→4200.5 ms（-8.0%），13 个模型 bytes不变；实体 Fold7 4113→4033ms（观察1.9%，手机实际重叠仅16.0/10.8ms，不能全归因），出阵时间不声称加速。 · After the actual World3D quality selection, fetch the same title model bytes in parallel with 2D startup; original decoding and the full attract scene are preserved. Controlled PC title 4566.5→4200.5ms (8.0%); physical Fold7 observed 4113→4033ms (1.9%, not fully attributable to overlap). Deploy is not claimed faster. See QUALITY.

## 已知问题 · Known issues

- 7.5.0 独显复查 / Hardware follow-up — [自动项通过 / automatic checks passed](QUALITY.md)。

- 软件渲染下只有每秒几帧，验收截图之外的动画流畅度要在真 GPU 上看。 · Software rendering runs at a few frames a second; smoothness needs a real GPU.
- 骑士、马车、器械、热气球、飞兵和舰船是整体模型，只有颠簸、悬浮、摇摆和前冲，没有分件动画。 · Knights, carts, engines, the balloon, fliers and ships are single meshes with bobbing, hovering, rolling and lunging only.
- 品质验收未达标 · Quality item failing（[QUALITY.md](QUALITY.md)，2026-11-27，无头 Chromium + SwiftShader · headless software rendering）：F1 桌面帧时间 p95 ≤ 16.7 ms（本轮 p95 175.0 ms / 43 帧；软件单次样本不证明相对前版改善 / 175.0 ms p95 over 43 frames; a single software sample does not prove improvement）。实体 RTX 和 Fold7 另测 / real-GPU results measured separately.
- 软件渲染动态画面仍需独立评估；即使静止叠加层不再重复提交，也不能推出复杂棋盘和动画达到 16.7 ms。冷启动、动态帧及静止帧分列于 QUALITY。 · Dynamic software rendering still needs independent assessment; retaining a static overlay does not prove an animated board meets 16.7 ms. QUALITY separates startup, animated and static frames.

## 已解决 · Solved

- 克隆的材质共用同一个自定义着色器参数，一个单位变灰会让同类全变灰：每个单位的材质克隆后重新 `createCustomShader3D`（ENGINE-NOTES 第 1 条）。 · Cloned materials shared custom shader parameters, so greying one unit greyed its kind: each copy gets its own `createCustomShader3D` (ENGINE-NOTES 1).
- 只有顶点钩子的着色器误填进 `glsl` 会编译失败：改用 `glslVertex` / `wgslVertex`（ENGINE-NOTES 第 2 条）。 · A vertex-only hook passed as `glsl` failed to compile; it now goes in `glslVertex` / `wgslVertex` (ENGINE-NOTES 2).
- 软件渲染下镜头插值跟不上，截图前用 `rig.snap()` 直接落位。 · Under software rendering the camera's easing lagged; captures snap it into place first.
- 生成的模型朝向与引擎约定相反：人形单位整体转半圈。 · Generated rigs faced away from the engine's forward; humanoids are turned half round.
- 模型文件读不到时（品质验收 E2）不再只在控制台里警告：画面下方说明哪里出了问题，给出「重试」（重新载入）和「先这样玩」（用代码画的替身继续）。 · When model files fail to arrive (quality item E2) the page now says so and offers to try again or play on with stand-in shapes.
- 英文模式下标题副标和页面标题里还留着中文（品质验收 I1）：都改成英文。 · Chinese left in the English title and page title (quality item I1) is now English.
- 战斗中切换语言时界面按钮仍是旧语言：切换后整套战斗界面按新语言重建；战斗界面不再清空页面上的画面层，设置和战果面板能在战斗中正常弹出。 · Switching the language mid-battle now rebuilds the battle interface, and the HUD no longer wipes the screens' layer, so settings and the result show over a battle.
- 原 DOM 界面的宽屏刘海遮挡、窄屏点击面积和焦点问题，改用引擎 `screen.safe`、原生焦点控件、页面栈和安全区几何验证；转屏保持同一叠加层及战斗实例。 · Replaced DOM notch/target/focus handling with the engine's safe geometry, control focus and screen stack; orientation keeps the same overlay and battle.
- ENGINE-NOTES 5–10 的六项缺口由引擎 #528 提供原生按需绘制、WebGL2 启动阶段、独立缩放、控件报告、图片排队及响应式根；正式验收见 QUALITY。 · Engine #528 addresses the six gaps with retained drawing, startup phases, independent scaling, control reports, image admission and responsive roots; see QUALITY for tested adoption.

## 未完成 · Unfinished

- 天气、本地双人对战、地图编辑器。 · Weather, local two-player, a map editor.
- 更多兵种和指挥官。 · Additional unit types and commanders.
- 骑士和器械的分件动画（马腿、投石车的抛臂）。 · Part animation for knights and engines (horse legs, the trebuchet's arm).

## 目录结构 · Layout

| 路径 · Path | 用途 · What |
|---|---|
| `index.html`、`style.css` | 页面、import map、两套引擎画布宿主样式 · the page, import map and canvas host styles |
| `src/main.mjs` | 入口：舞台、存档、声音、操作、画面切换 · entry: stage, save, sound, input, screens |
| `src/play.mjs` | 一局战斗：操作流程、事件演出、电脑回合、存档 · a battle: the order flow, events played out, computer turns, saving |
| `src/hud.mjs`、`src/screens.mjs` | 战斗界面；标题、准备、设置、玩法、战果 · battle HUD; title, preparation, settings, help, result |
| `src/ui/` | 原生叠加层、绘制、控件、语义与布局 · native overlay, art, controls, semantics and layout |
| `src/input.mjs` | 键盘、鼠标、触屏、手柄 · keys, mouse, touch, gamepad |
| `src/i18n.mjs` | 中英文字表 · the word table |
| `src/saves.mjs` | 存档 · the save |
| `src/sim/` | 规则（不碰页面和引擎）：`terrain.mjs` 地形、`units.mjs` 兵种与建筑、`commanders.mjs` 指挥官与战意技、`maps.mjs` 地图、`rules.mjs` 规则与伤害、`ai.mjs` 电脑 · the rules, free of page and engine |
| `src/view/` | 画面：`stage.mjs` 舞台与镜头、`board.mjs` 沙盘、`toon.mjs` 卡通材质、`figures.mjs` 单位与建筑、`overlay.mjs` 范围与光标、`effects.mjs` 特效、`assets.mjs` 模型载入 · the picture |
| `src/audio/` | `synth.mjs` 合成乐器、原创曲子与音效，`sound.mjs` 接到引擎混音器 · synthesis and the mixer |
| `assets/models/` | 模型的高、中、低三档 · models in three sets |
| `assets/portraits/` | 头像 · portraits |
| `tools/assets/` | 模型描述表、打包和头像脚本 · model descriptions, packing and portrait scripts |
| `docs/DESIGN.md`、`docs/ASSETS.md` | 规则与数值的来源；素材来源 · where the rules and numbers come from; where the assets come from |
| `test/` | Node 测试、浏览器验收和截图基线 · Node tests, browser acceptance and baselines |
| `src/asset-url.mjs` | 源代码和生产入口共用的游戏根资产地址 · game-root asset URLs shared by source and bundle |
| `bundle/`、`tools/launch-bundle/` | 生成的生产 ESM、依赖/来源 manifest 与固定开发构建工具 · generated production ESM, provenance/dependency manifest and pinned development builder |
| `vendor/` | 引擎副本 · the engine copy |

## 引擎副本 · Engine copy

在仓库根目录运行以下命令，从共享快照还原本地引擎。 · Run this at the repository root to restore the local engine from the shared snapshot.

```sh
node tools/engine-files.mjs hydrate --game StarBanner
```

- 引擎提交 · Engine commit：`8bf75d8048779bd53515ecd39a01f39942d65e81`（v7.7.0，见 · see [vendor/SOURCE.md](vendor/SOURCE.md)；引擎 #528 merge `0e7b29321a07ec956f66efb293c79798270512bd`）。
- 生成命令 · Made with：`node tools/vendor-game.mjs ../PortedGamesEgret/StarBanner @egret/engine @egret/engine/world3d @egret/engine/webgpu/world3d @egret/engine/webgl2/world3d @egret/engine/kit @egret/engine/web/kit @egret/engine/audio @egret/engine/web/audio @egret/engine/input/gamepad @egret/engine/web/gamepad @egret/engine/input/hover @egret/engine/web/hover @egret/engine/ui/semantics @egret/engine/web/semantics @egret/engine/animation @egret/engine/ui @egret/engine/ui/testing @egret/engine/shader2d @egret/engine/display`
- 用到的入口 · Entries used：`@egret/engine/world3d`、`@egret/engine/webgpu/world3d`、`@egret/engine/webgl2/world3d`、`@egret/engine/kit`、`@egret/engine/web/kit`、`@egret/engine/web/audio`、`@egret/engine/input/gamepad`、`@egret/engine/ui`、`@egret/engine/ui/semantics`、`@egret/engine/web/semantics`、`@egret/engine/ui/testing`。
- 生产交付 / Production delivery：固定开发期 esbuild 0.28.2，`npm ci --prefix tools/launch-bundle --ignore-scripts`，`node tools/launch-bundle/build.mjs`；更新引擎或修改游戏源码后重新生成 `bundle/`、入口 HTML 的 preload 和 manifest。普通用户直接打开网页，不需要 Node 或开发服务器。原 vendor/ 与可读 src/ 保留。 · Rebuild the content-hashed ESM outputs, HTML preloads and provenance manifest after source/vendor updates. The public player needs no Node or server; raw source and vendor remain available.
- 生产包专项 / Delivery check：`node --test test/bundle.test.mjs` 校验生成来源、文件 hash、共享依赖、可选后端与资源 URL。 · Verify source/output identity, chunk graph, optional backend preload and asset URL placement.
