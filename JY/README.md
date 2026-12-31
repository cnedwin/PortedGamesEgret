# JY · 江湖侠客梦 · A Wuxia Dream

## 简介 · Introduction

JY 是基于[新白鹭引擎 Egret Rebuild](https://github.com/cnedwin/Egret_rebuild)独立开发的武侠网页游戏 Demo，向《金庸群侠传》、智冠公司和金庸先生致敬。游戏包含地图探索、剧情对白、队友招募、经典回合制战斗和浏览器存档。[在线试玩](https://cnedwin.github.io/PortedGamesEgret/JY/)

JY is an independently developed wuxia browser game demo built with [Egret Rebuild](https://github.com/cnedwin/Egret_rebuild). It pays tribute to *Heroes of Jin Yong*, Soft-World, and Jin Yong. The game features exploration, story dialogue, companion recruitment, classic turn-based combat, and browser saves. [Play online](https://cnedwin.github.io/PortedGamesEgret/JY/)

## 江湖群像 · Cast gallery

[近看角色与动作](https://cnedwin.github.io/PortedGamesEgret/JY/cast.html) · [Explore the cast in English](https://cnedwin.github.io/PortedGamesEgret/JY/cast.html?lang=en)

选择人物或异兽，拖动模型转身，用双指或滚轮拉近。切换动作后可以暂停，拖动时间条查看起手、命中和收势。群像页直接使用游戏里的模型和动作，不下载剧情数据包，也不读写游戏存档。部分场景共用同一人物的造型。

Choose a figure or creature, drag to turn and pinch or scroll to zoom. Pause a motion and scrub to compare anticipation, contact and recovery. The gallery uses the same models and clips as the game. It runs without the story archive and leaves game saves alone. Some scene entries share a character design.

本次改版保留原有角色默认名、事件、战斗规则、存档格式和 `JY/` 地址。重做的角色使用蒙皮与骨骼动画。客栈座位、世界地图标注和战斗选格仍按原地图交互。招式从聚气到命中分段绘制，开启系统的减少动态效果可简化表现。首次操作后才启用音频，音乐与音效共用一个输出。

The original default names, events, combat rules, save format and `JY/` address carry over. A skinned cast moves through the same inn seats, map entrances and tactical grid. Skill effects follow the cast and impact phases and respect reduced motion. Audio starts on interaction and shares an output between music and effects.

## 浏览器完整版 · Full browser game

通过 HTTPS 或 localhost 打开[试玩页](https://cnedwin.github.io/PortedGamesEgret/JY/)。首次进入读取核心资料，选好人物或存档后按目的地加载。想在无网络时游玩，可在地址后加 `?offline=1` 先完整预备。仍可导入自备的 4in1 `.7z` 或 `game` 文件夹。

Use HTTPS or localhost. [Play online](https://cnedwin.github.io/PortedGamesEgret/JY/) with a small core group and destination-specific downloads. Use `?offline=1` while online to prepare the full game in that browser. The original 4in1 archive and folder imports remain available.

[原项目的 4in1 资源说明 · Original 4in1 resource information](https://github.com/scarsty/kys-cpp#readme)

## 取名与天赋 · Character creation

点击姓名可以改名。根骨、武学、医毒三栏同时显示 13 项数值。选「重擲天賦」会整组重掷，保留姓名。资质、生命成长和内力性质也会变化，建角时隐藏。可以直接选第一组，也可反复重掷。「還原」可撤销最近一次重掷。无需分配点数。

选「踏入江湖」才会写入自动存档。返回不会替换原来的角色。写入失败时可以原样重试。若浏览器在启动时无法读取存档库，临时进度只在当前页面保留，离开页面会丢失。旧版正常存档仍能继续游戏。

Select the name to edit it. Compare thirteen visible values across Vitals, Martial arts and Medicine. Reroll replaces all traits together, including hidden aptitude, health growth and energy type. Your name stays in place. Accept the first result, roll again or undo the last roll. There are no points to distribute.

Set out commits the automatic save. Back leaves the previous character intact. If a write fails, retry with the same draft. When the save store is unavailable at startup, temporary progress lasts only until the page closes or reloads. Compatible older records still work.

## 探索与操作 · Travel and controls

- 标题左侧开始或继续旅程，读档、设定和指南独立排列。拖动左下摇杆移动和连续转向，松开即停。也可点地面寻路。右下方可开行囊或呼出江湖选单。大地图按「附近」或 Enter 可查看可到达的地点和实际路程，选定后沿路前往。室内按「對話」与面前的人物交谈。身旁只有一个目标并且未面向对方时，先转身，再次确认才互动。
- 在对白里点「回看」翻阅手卷。长段落先翻到末行再继续。同一次游玩中，完整读过的场景对白再次出现时可点「跳過已讀」，遇到新台词、选择或其他事件指令会停下。在江湖行囊里点选物品查看说明，再点同一件或按「使用」。战斗道具仍可直接选择。
- 客栈确认页列出房价、余额、缺少的银两或付款后的余款。钱不够仍可选择住店，掌柜会按原剧情答复。
- 触屏战斗只有一个可走格时会自动预览该格，按确认才会移动。取消可重新选指令。空放、满血医疗和未中毒时解毒会显示红色感叹号，仍可确认执行。

Drag the stick to steer, release to stop or tap terrain to navigate. On the world map, Nearby or Enter lists reachable gates by walking distance. Choose one to follow a route. Indoors, Talk turns to a single adjacent target if needed. Confirm again to interact. At inns the room price and available silver appear before the choice. Review past lines on the scroll. Continue reveals any remaining lines before advancing. Skip read works on repeated scene dialogue in the current journey and pauses at new lines, choices and other script commands. Tap an inventory item once to inspect it, then tap it again or press Use. In battle, item selection stays immediate. A sole legal movement tile previews automatically and still needs confirmation.

### 看路与行船 · Camera and sailing

在 3D 大地图上，用滚轮或双指张合连续缩放。按「拉近鏡頭」「還原鏡頭」「拉遠鏡頭」切换近、中、远三档。游戏画面获得焦点后也可按 `+`、`0`、`-`。各档朝向相同。拉远看岸线和城镇，拉近再点地面或地名。被山坡挡住的地面请换个位置再点。

在原有可通航水域，主角自动改乘带白鹭帆标的木船。回到陆地后继续步行。摇杆和点地寻路都可用于行船。开启系统的「减少动态效果」可取消镜头跟随的缓动，并简化帆布、草木和室内光尘的动画。

Use the wheel or pinch on the 3D world map for continuous zoom. Choose Closer view, Reset view or Wider view, or focus the game and press `+`, `0` or `-`. All three distances keep the same bearing. Pull back to find a town or shore, then move closer to tap terrain or a place name. Reposition if a ridge hides the destination.

The traveller boards a wooden boat with the Egret sail mark on navigable water and disembarks on land. Steer or tap a destination as on foot. The system’s reduced motion setting removes camera easing and reduces movement in the sail, vegetation and shafts of light.

### 室内与预览 · Interiors and previews

小虾米居的窗格光照在笔墨和半展开的画卷旁。河洛客栈里，沿地毯经过蒸笼和食客，酒旗下面就是账台。两地都能看清桌面，走出屋子时镜头会退回原位。可从试玩入口加上查询参数，分别看 [小虾米居](https://cnedwin.github.io/PortedGamesEgret/JY/?preview=home)、[河洛客栈](https://cnedwin.github.io/PortedGamesEgret/JY/?preview=heluo)、[高昇客栈](https://cnedwin.github.io/PortedGamesEgret/JY/?preview=inn) 和 [海岸](https://cnedwin.github.io/PortedGamesEgret/JY/?preview=coast)。预览存档与正常旅程分开。`?world=2d` 可切换到等距大地图。

Look for the brush and half-open scroll in the study. Follow the runner past the steaming baskets at Heluo Inn to the ledger below the wine flag. The camera moves closer indoors and returns to its outdoor distance as you leave. Try [Home](https://cnedwin.github.io/PortedGamesEgret/JY/?preview=home&lang=en), [Heluo Inn](https://cnedwin.github.io/PortedGamesEgret/JY/?preview=heluo&lang=en), [Gaosheng Inn](https://cnedwin.github.io/PortedGamesEgret/JY/?preview=inn&lang=en) or [the coast](https://cnedwin.github.io/PortedGamesEgret/JY/?preview=coast&lang=en). Preview saves are separate from ordinary journeys. Use `?world=2d` for the isometric world map.

## 运行与开发 · Run and develop

[架构与运行边界 · Architecture](ARCHITECTURE.md)

游戏使用白鹭原生 World3D 和 WebGL2。角色移动、剧情事件、战斗和存档使用同一套游戏状态。项目内的 `web/` 是浏览器客户端，`src/` 是游戏规则，`tools/` 负责本地资源读取和启动。

The game uses Egret World3D and WebGL2. Movement, story events, combat, and saves share the same game state. The browser client lives in `web/`, the game rules in `src/`, and local launch and data tools in `tools/`.

大地图上点地面或地标即可寻路。路线和终点会显示在画面上，点另一处可以改道。战斗中，青色表示移动范围，朱色表示攻击范围。点亮格预览路线或招式，选定后按「前往」「出招」或 Enter 执行。落点有误可改选，按 Esc 可取消。按「更多」调整镜头、开关动镜或休息。

Select terrain or a landmark on the world map to see your route and destination. Select another point to reroute. In combat, jade marks movement and vermilion marks attacks. Pick a tile to preview the path or technique. Choose Go, Cast or Enter to commit. Pick another tile to change your aim or press Esc to cancel. Open More to rest, zoom or toggle camera motion.

高像素密度手机按可见区域分别设置大地图、室内和战斗画布。地名在接近时才绘制，拉远镜头能看到随高度变化的雾效。小虾米居与客栈的木框、铺石、茶具和人物衣饰沿用原有贴图。详见[真机对照记录](QUALITY.md)。

On high-density phones, the world, rooms and battle board each have their own pixel budget. Nameplates load nearby and the overview adds height haze. Woodwork, stone paths, tea sets and clothing reuse existing textures. See the [device results](QUALITY.md).

### 部署在线游戏数据 · Deploy hosted game data

请一并部署 [资料清单、分组和离线索引](data/README.md)，切勿把原始整包和角色备份放回站点。导出时必须在仓库根使用项目的 Pages 工具，先还原共享引擎，再打包场景。若改动入口、资源或模块，请按文末顺序更新两个清单。

Deploy the [manifest, data groups and offline index](data/README.md) together. Use the repository Pages tools to hydrate the shared engine before packing the scenes. Regenerate both lists after changing entry points, resources or modules.

### 本地试玩 · Local play

使用支持 WebGL2 的浏览器和 Node.js 24 或更新版本。在 `JY/` 目录中运行下列命令，传入你有权使用的 4in1 `game` 目录。

Use a WebGL2 browser and Node.js 24 or later. Run the following command from `JY/` and pass the path to a 4in1 `game` directory you are entitled to use.

```sh
node tools/launch.mjs /path/to/4in1/game --no-browser
```

打开终端显示的本地地址。存档保存在浏览器中，继续游戏时请使用相同的浏览器和地址。

Open the local URL printed in the terminal. Continue with the same browser and URL to access your saves.

### 测试 · Tests

从仓库根目录执行下列命令。第三条从本地 Git 历史加载对照版本，需保留 `f35ed3d0`。两次输出中的 `counts` 和 `signatures` 应一致。浏览器验收和限制见 [QUALITY.md](QUALITY.md)。

Run from the repository root. The third command needs commit `f35ed3d0` in local Git history. Compare the two reports’ `counts` and `signatures`. See [QUALITY.md](QUALITY.md) for browser checks and scope.

```sh
node --test --test-concurrency=2 JY/test/*.test.mjs
node JY/tools/verify-world-preservation.mjs
node JY/tools/verify-world-preservation.mjs --original
```

## 资源与版权 · Assets and credits

游戏相关原作和美术的权利归各自权利人所有。随项目分发的美术、引擎和第三方组件各自保留版权及许可文件。

Rights to the original works and artwork belong to their respective holders. Distributed artwork, engine files, and third-party components retain their copyright and license notices.

[素材来源与许可 · Asset sources and licenses](ASSETS.md)

## 玩法与操作 · How to play

从小村出发，在大地图和各处场景里走动、和人物对话、触发剧情、招募队友，遇敌后进入经典的回合制格子战斗：轮到己方角色时选择移动、武学、药品或暗器、休息，打倒全部敌人获胜。进度存在浏览器里。

Set out from the village, walk the world map and its places, talk to people, follow the story and recruit companions. Fights are classic turn-based battles on a grid: on each of your turns choose to move, use a martial art, an item or a thrown weapon, or rest, until every enemy is down. Progress is kept in the browser.

主动邀请失败且原对白没有解释原因时，旅途笔记会提醒你腾出位置，或留下一条关于对方态度的线索。战斗中，实线与虚线底座区分双方，笔锋金圈标出当前行动者，细线表示路径，实心四角标出终点。

When you invite a companion and the dialogue leaves the refusal unexplained, a travel note hints at party space or the companion’s attitude. Solid and broken rings distinguish allies from enemies. A gold brushstroke marks the active fighter, thin lines trace movement, and four filled corners mark the destination.

| 操作 · Action | 键盘 · Keyboard | 触屏和鼠标 · Touch and mouse | 手柄 · Gamepad |
|---|---|---|---|
| 行走 · Walk | 方向键 / WASD · arrows or WASD | 拖动摇杆或点地面寻路，点另一处改道 · drag the stick or tap terrain to travel, then tap again to reroute | 十字键 · d-pad |
| 大地图镜头 · World camera | `+` 拉近、`0` 还原、`-` 拉远 · closer, reset, wider | 滚轮、双指缩放或三档按钮 · wheel, pinch or three on-screen controls | |
| 交谈、确认 · Talk, confirm | Enter / Space | 点人物或按钮 · tap | A |
| 菜单 · Menu | Esc（B 直接打开物品） · Esc (B opens the items) | 菜单按钮 · menu button | B / Start |
| 战斗：移动、武学、状态 · Battle: move, martial art, status | M、I、V | 点高亮格预览，再按「确定」 · tap a highlighted tile to preview, then confirm | 按键映射见 `web/jyx2/ui/native/input-mapping.mjs` · see the native mapping |
| 战斗：切换武学、休息、药品暗器、支援 · Battle: change art, rest, items, support | Q / F、L、B、T | 战斗菜单 · the battle menu | |
| 战斗：取消、投降、重开本场 · Battle: cancel, give up, restart | Esc、Esc、R | 战斗菜单 · the battle menu | |
| 战斗镜头 · Battle camera | `=`、`-`、`C` | 更多 → 拉近、拉远、动镜 · More → zoom in, zoom out, camera motion | |

PC 上悬停预览移动路线，单击锁定落点，再按「前往」或 Enter。教学切磋「先試一招」双方相隔两格。移动一步就能试拳，切磋不计战绩。系统开启「减少动态效果」时停用动态镜头。

Hover to preview a move on PC. Click to lock a tile, then choose Go or press Enter. The practice duel starts two tiles apart. Step once to get into punching range. Practice leaves the record unchanged. The camera respects the system reduced motion setting.

## 引擎能力对照表 · Engine capabilities

| 引擎入口 / API · Entry / API | 在本游戏中的用途 · Use in this game | 文件 · File |
|---|---|---|
| `@egret/engine/display` · `createRenderTexture2D`, `cacheAsBitmap`, `enablePixelHit` | 建角饰纹、缓存和像素命中 · Character creation art, cache and hit testing | `web/jyx2/ui/native/birth-view.mjs` |
| `@egret/engine/world3d` · `createTrail3D`, `createDecal3D`, `createGpuParticles3D` | 跟随兵器的尾迹、地面痕迹与接触火花 · Weapon trails, contact marks and sparks | `web/jyx2/effects/steel-and-dust.mjs` |
| `@egret/engine/web/audio` · `createBrowserAudio` | 依场景切换环境声，隔离打击与脚步 · Cancellable ambience and separate impact and footstep voices | `web/jyx2/effects/acoustics.mjs`, `web/main.mjs` |
| `@egret/engine/world3d` · `createCustomShader3D` (7.4) | 航行时旧水痕跟随杉木船舷起伏，船尾白浪仍留在水面上。 · Water stains follow the rolling cedar hull while the wake stays on the water. | `web/jyx2/scene/native-world-ship.mjs` |
| `@egret/engine/play` · `browser.prepareTextures` (7.5) | 战斗开始前按图集页预热闪光及平面棋盘招式，3D 战场自行管理招式。预热返回 false 时仍可按需上传。 · Battle setup prepares each flash and flat-board attack page once. The 3D arena owns its moves. A busy host can still upload on first use. | `web/battle-view.mjs` |
| `@egret/engine/play` `play`, `fit: expand`, `portrait`, `uiScale` | 游戏内原生 2D 宿主、单一时钟、横竖屏与安全区 · native in-game host, one clock, responsive orientation and safe area | [web/game-host.mjs](web/game-host.mjs)、[web/main.mjs](web/main.mjs) |
| `PlayGame.browser.host.whenIdle`, `onFrameTiming`, `staticLayers` | 等待真正接受的 2D 帧及批量地图缓存；World3D 渲染器各自拥有场景画布 · accepted frame and static layers; independent World3D scene canvases | [web/game-host.mjs](web/game-host.mjs)、[web/jyx2/scene/gpu-ground.mjs](web/jyx2/scene/gpu-ground.mjs) |
| `@egret/engine/webgl2/world3d` `createWebGL2Renderer3D` | 大地图、场景和战场的 3D 绘制 · drawing the world map, places and battlefields | `web/jyx2/scene/world3d-renderer.mjs` |
| `@egret/engine/webgl2/world3d` `createRegionStream3D` | 分帧预绘大地图前方地块，所有地块共享固定 UV 缓冲 · prepaint incoming terrain in slices and share static UV buffers | `web/jyx2/scene/world-terrain-stream.mjs`, `web/jyx2/scene/native-world-terrain.mjs` |
| `loadGltfFromUrl3D`、`loadTexture3D` | 载入场景和战场模型与贴图 · loading scenery, battlefield meshes and textures | `web/jyx2/scene/native-battle-view.mjs` |
| `createAtmosphere3D` | 普通像素密度下的远景高度雾 · overview haze at standard pixel densities | `web/jyx2/scene/native-world-view.mjs` |
| `createCustomShader3D`、`createGeometry3D`、`createStandardMaterial3D` | 程序生成的大地图地形 · the world map's generated terrain | `web/jyx2/scene/native-world-terrain.mjs` |
| `AnimationMixer3D`、`Skeleton3D` | 场景人物的骨骼动画 · skinned figures in the places | `web/jyx2/scene/native-scene-actor.mjs` |
| `InstancedMesh3D` | 战场上成片的树木和草 · trees and grass on the battlefields | `web/jyx2/scene/native-battle-generic.mjs` |
| `renderer.preparePrograms` | 进入战斗前在加载画面里预编译战场的着色器 · preparing the battlefield's shaders under the loading screen | `web/jyx2/scene/native-battle-view.mjs` |
| `game.browser.createParagraphLabel`、`createAtlasLabel` | 原生段落、逐帧文字准备与现有战斗读数 · native paragraph and engine-owned atlas label work | [web/opening-dialogue.mjs](web/opening-dialogue.mjs)、[web/battle-view.mjs](web/battle-view.mjs) |

| `game.keys.claim` / `pressed` / `down`, `game.onTap`, `game.pointer` | 原生键盘、点地寻路、格子及 UI 命中路由 · native keyboard, stage tap, hover and UI routing | [web/jyx2/ui/native/native-input.mjs](web/jyx2/ui/native/native-input.mjs)、[web/main.mjs](web/main.mjs) |
| Play `pad:*` and `createBrowserGamepadInput` | 原生菜单和标准手柄键；低阶正式快照仅补模拟扳机、原始轴与 L3/R3 · native menu and standard gamepad, official raw extras for original thresholds and stick clicks | [web/jyx2/ui/native/native-input.mjs](web/jyx2/ui/native/native-input.mjs)、[web/main.mjs](web/main.mjs) |
| `Texture3D(canvas, { flipY: true })` | 直接上传大地图地标和船尾浪花的 Canvas 贴图 · direct canvas uploads for map markers and the boat wake | `web/jyx2/scene/native-world-canvas-texture.mjs` |
| `@egret/engine/web/audio` `createBrowserAudio` | 剧情、出招和受击 WAV 共用一个音效总线 · one effects bus for story, attack and impact WAV cues | `web/wav-effects.mjs` |
| `Bitmap`、`createSharedMaterial2D`、`Graphics` | 既有贴图及原生路径图形 · existing texture presentation and native route geometry | [web/battle-view.mjs](web/battle-view.mjs)、[web/jyx2/ui/world-navigation.mjs](web/jyx2/ui/world-navigation.mjs) |

| `@egret/engine/play` `play`、`game.show`、`fit: expand` | 原生标题、载入状态、设置、存档及帮助 · responsive native title, preparation, settings, saves and help | [browser/import-ui.mjs](browser/import-ui.mjs)、[web/jyx2/ui/native/front-end.mjs](web/jyx2/ui/native/front-end.mjs) |
| `createUiScreenStack`、`createUiSemantics`、`createBrowserSemantics` | 页面栈、模态、焦点、具名控件 · screen stack, modal focus and named controls | [web/jyx2/ui/native/front-end.mjs](web/jyx2/ui/native/front-end.mjs)、[web/jyx2/ui/game-shell.mjs](web/jyx2/ui/game-shell.mjs) |
| `createSaveStore`、`browserSaveStorage`、`createTextTable`、`pickLanguage` | 设置版本和界面语言 · versioned preferences and shell language | [web/jyx2/ui/native/preferences.mjs](web/jyx2/ui/native/preferences.mjs)、[web/jyx2/ui/native/words.mjs](web/jyx2/ui/native/words.mjs) |
| `createUiTester` | 具名浏览器验收、尺寸及焦点检测 · named browser acceptance and geometry/focus checks | [test/accept.mjs](test/accept.mjs) |

| `game.show`, `createUiScreenStack`, `createActionControl` | 地图状态、行囊、队伍、对白与回看、原生探索触键 · map status, bag, party, dialogue/journal and native travel input | [web/jyx2/ui/native/choice-menu.mjs](web/jyx2/ui/native/choice-menu.mjs)、[web/jyx2/ui/native/explore-controls.mjs](web/jyx2/ui/native/explore-controls.mjs)、[web/jyx2/ui/native/reading-view.mjs](web/jyx2/ui/native/reading-view.mjs) |

| `game.show`, `createUiScreenStack` 与 toggle / bar 绑定 | 战斗指令、目标/体力预览、确认及结算 · battle commands, target/resource readouts, confirmation and settlement | [web/jyx2/ui/native/battle-ui.mjs](web/jyx2/ui/native/battle-ui.mjs)、[web/jyx2/ui/native/battle-result-ui.mjs](web/jyx2/ui/native/battle-result-ui.mjs) |
| `Sprite.graphics` | 以原格点坐标显示移动/目标预览，稳定画面复用图形 · movement/target markers in original board coordinates, retained graphics | [web/battle-view.mjs](web/battle-view.mjs) |
| `game.browser.createGlyphFont` / `createBitmapText`, `textWorkBudgetMs` / `textWorkBudgetWhen` | 共享固定数字字形、密集非数字原生工作预算 · shared immutable numeric glyphs and conditional engine text work | [web/jyx2/ui/native/fixed-labels.mjs](web/jyx2/ui/native/fixed-labels.mjs)、[web/battle-view.mjs](web/battle-view.mjs) |
| `renderer.prepareGeometries` | 已存在真实网格分批上传，不上传程序预热替身几何 · sliced preparation of unique real geometries | [web/jyx2/scene/prepare-battle-resources.mjs](web/jyx2/scene/prepare-battle-resources.mjs) |
| `createTextTable` / `pickLanguage` | 程序生成的运行时界面文字，资料原文不变 · generated runtime interface copy without rewriting source data | [web/jyx2/ui/native/runtime-words.mjs](web/jyx2/ui/native/runtime-words.mjs) |
## 已验证 · Verified

- 白鹭 7.5.0 · 在 Windows 的无头 Chromium 156（WebGL2、SwiftShader）中单独绘制并回读行船与尾浪。此项未覆盖真机性能。 · On Windows, headless Chromium 156 with WebGL2 and SwiftShader rendered the sailing boat and wake in isolation and read back the pixels. Device performance was outside this check.

- 白鹭 7.2.6 的 305 项 Node 测试全部通过。桌面浏览器验证了新建角色、进入场景 70 和损坏存档恢复。iPhone Safari 通过局域网运行器验证了重掷天赋、进入江湖和开场对白。
- All 305 Node tests passed on Egret 7.2.6. Desktop browsers covered character creation, entry into scene 70 and recovery from a damaged save. The LAN build on iPhone Safari covered rerolling talents, starting a journey and advancing the opening dialogue.

- 2026-12-15 · Egret 7.2.5 · 305 项 Node 测试通过。核对大地图十组签名、开场到出门、训练战、存档恢复和重载。详见 [验收记录](QUALITY.md) 和 [场景来源](web/jyx2/scene/WORLD-SOURCE.md)。
- 2026-12-15 · Egret 7.2.5 · 305 Node tests passed. Checks cover ten map signatures, opening through departure, training, save recovery and reload. See [acceptance evidence](QUALITY.md) and [scene sources](web/jyx2/scene/WORLD-SOURCE.md).

- 2026-11-29：最终第五批 Windows Edge 158 RTX 5090 Laptop **683/683** 具名检查（原 691、692 战斗48、四类手动指令、原有自动战斗结束、胜利奖励与自动存档刷新）；Fold7 SM-F966U1 外屏实机在真实测试存档上完成同一战场的四类手动指令、原有自动战斗结束、胜利领奖及刷新 revision4。屏幕九配置标题零错误/警告，实际战斗五尺寸保留同一宿主。Native renderer fixture jointly verifies fixed glyphs and preparation; see QUALITY for measured results and untested cases. · Final hardware desktop and physical Fold7 native controls and victory/reload; these were not all-manual victories or complete-campaign runs.

- 2026-11-29：第三批原生宿主、地图 HUD、探索控制、行囊与队伍菜单、对白/回看。PC RTX 5090 Laptop 138/138 具名路线检查，完成 691 并进入原生 3D 世界；Fold7 真实横屏完成 691、出门与菜单，短帧采样 p95 16.7 ms；大地图曾回退至 2D，修复原因及最终回归见 QUALITY。 · Native in-game host, travel, bag/party, dialogue and journal. Hardware PC route and physical Fold7 opening checks, with the 3D-world fallback diagnosis and regression recorded separately.

- 2026-11-29：原生标题、数据准备、设置、帮助及存档槽已迁移，独立取消／重试，具名语义与中英文标题。自动首屏检测 37.9 → 2.0 s（只代表标题可操作）；86/86 Node，严格接口检查 0 错误／0 警告。完整数据就绪单独计时，真机未覆盖。 · Native title and preparation, preferences, guide, saves, named semantics and bilingual title; automatic early-title L1 37.9 → 2.0 s, 86/86 Node and strict API check clean. This is not full-game readiness or a physical device measurement.

- 2026-11-29：引擎从 `ca9ff2a0` 升级到 `21297267`，原有 UI、玩法、存档和素材保持不变。旧、新 SDK 各 76/76 Node；同一 Windows Edge 158 / RTX 5090 Laptop（ANGLE D3D11）实际跑完 691、692（48）和奖励保存；刷新后读回 revision 2、勝場 1。WebKit 手机配置冷启动与开场复测无错误；三秒静止画面 rAF p95 均为 4.3 ms，战斗仍约 60 次原生绘制/秒。详见 QUALITY。 · Engine-only refresh; 76/76 Node on both copies, hardware Edge opening and training/reward save, and WebKit first-scene regression. Same 3 s frame samples: p95 4.3 ms and ~60 native battle draws/s; not a phone GPU measurement.

- 2026-11-28：Windows Playwright WebKit iPhone 15 Pro 配置下首次导入原版数据、标题、触摸开始新游戏、事件 691 首句对白及小蝦米居 3D 场景实拍通过，76/76 Node 测试通过；不是 iPhone 真机验收。见 [QUALITY.md](QUALITY.md)。 · Fresh data import, title, actual touch Start, opening event 691 dialogue and the 3D Home scene are verified on Windows Playwright WebKit in an iPhone 15 Pro profile; 76/76 Node tests pass. Not a physical iPhone test. See QUALITY.md.

- 引擎副本 `c1570b0`：59 项 Node 测试通过。Windows Edge 使用同一套原版数据完成 691 开场、692 练功战（战斗 48）与奖励读档；实际 WebGL2 大地图可切换远近、出海和返岸。 · On `c1570b0`, 59 Node tests pass. Windows Edge runs opening 691, training fight 692 (battle 48), rewards and reload from the same original data, plus World3D zoom, sailing and return to shore.
- 2026-11-21 引擎副本升级到 `b5628eb` 后：59 项 Node 测试通过；无头 Chromium 下下载原版数据、开始新游戏、第一个 3D 房间画出并走动，无控制台错误，与升级前相同。 · After the engine update: 59 tests pass, and a new game starts and walks in the first 3D room with a clean console, as before.
- 2026-11-21 在提交 `fc1dacb`、Node 22.23.4 下运行 `node --test test/*.test.mjs`：59 项全部通过（原版数据格式、导航、事件、招募、经典战斗、原版存档、手柄映射）。 · `node --test` at commit `fc1dacb` with Node 22.23.4: all 59 tests pass.
- 2026-11-20 `node tools/quality.mjs JY` 在无头 Chromium + SwiftShader 下测了 16 个自动项，结果见 [QUALITY.md](QUALITY.md)。首屏一项量的是第一次下载并检查约 37.5 MB 原版数据的过程。 · The 16 automatic quality items in headless Chromium; the start-up item measured the first download and check of the original data.
- 没有在真机上做过记录在案的整局验收。 · No recorded whole-game acceptance on a real device.

## 已知问题 · Known issues

- 7.5.0 [手机画质菜单与读档复测 / Phone display menu and save recovery](QUALITY.md) · 竖屏三种画质各有图标和整行点击区，横屏与平板延用并排布局。 / Portrait phones give each display mode an icon and a full row. Landscape and tablets retain the side-by-side layout.

- 完整数据仍为单一压缩包，进入实际游戏前必须验证完成；标题及设置可先使用。 · The existing pack is monolithic; validation is required before play, while title and preferences are usable earlier.
- 程序产生的标题、设置、资料准备、地图、对白控件、战斗、结算、提示、存档及选择列表支持中英文。原版剧情、人名、场景地名、道具与武学原始文字仍保持原文；英文模式不是完整剧情翻译。 · Generated interface copy is bilingual; original story, names, places, item/skill descriptions and other source text are unchanged. English mode is not a translation of the source narrative.
- 品质验收及限制见 [QUALITY.md](QUALITY.md)。2026-11-29 首屏与禁止误触检测通过，页面到真实可玩的耗时另计。 · See QUALITY for current measurements. Early title readiness and full data readiness are reported separately.

## 已解决 · Solved

- 范围攻击一次出现很多不同的伤害数字，超出文字缓存一次能栅格化的数量，报 `TEXT_CACHE_BUDGET`：原手写队列已移除；整数采用共享引擎字形图集，其他文字走原生 Atlas 和工作预算（ENGINE-NOTES 第 1 条）。 · The manual queue is removed; integers share a fixed engine glyph page and other labels use the native atlas and cooperative work budget (item 1).
- 第一次进战斗时链接着色器卡顿：在加载画面里对战场所有网格调用 `renderer.preparePrograms`；还没有网格的纸片人用替身网格预编译（`58783c3`、`e8db2ea`，ENGINE-NOTES 第 2 条）。 · The first battle stalled on shader links; every battlefield mesh is prepared under the loading screen, with a stand-in for the billboard actors (item 2).
- 经典战斗的结算错误（`04313eb`）；手机横屏下战斗按钮和结算按钮被挤出屏幕、竖屏对白超出短屏（`7e61c85`、`6f33093`、`58783c3`）。 · Classic battle settlement; battle and settlement controls pushed off short landscape screens, and dialogue overflowing short portrait screens.

## 未完成 · Unfinished

84 个内景和 140 场战斗分别经过桌面渲染检查。[剧情回归](tools/verify-story.md) 中一条按规则到结局的路线触发了 994 个脚本中的 155 个。分支探测与脚本签名独立统计，仍有隐藏条件及互斥路线待玩家逐项确认。场景 17 的第二入口沿用基线阻挡。

All 84 interiors and 140 encounters received desktop rendering checks. The [rules-based route](tools/verify-story.md) reached an ending and fired 155 of 994 scripts. Branch probes and matching signatures have separate coverage. Some secrets and mutually exclusive routes remain unplayed. Scene 17 retains its blocked second gate.

## 目录结构 · Layout

| 路径 · Path | 内容 · Contents |
|---|---|
| `index.html`、`web/` | 浏览器客户端：页面、界面、场景和战斗画面、输入、音乐 · the browser client |
| `web/jyx2/` | 3D 场景、人物、战场、特效及其美术 · 3D places, figures, battlefields, effects and their art |
| `src/` | 游戏规则：原版数据格式、导航、事件、招募、经典战斗、原版存档，不含绘制 · the rules, with no drawing |
| `browser/` | 在浏览器里导入、解压和检查 4in1 数据包 · importing and checking a 4in1 pack in the browser |
| `play/`、`server.mjs`、`tools/` | 本地启动和数据检查工具 · local launch and data tools |
| `data/` | 在线数据清单 `full-game.json` · the hosted-data manifest |
| `test/` | Node 测试、具名浏览器验收和截图基线 · Node tests, named browser acceptance and screenshot baselines |
| `web/jyx2/ui/native/` | 原生界面样式、标题、设置、词表与屏幕栈 · native theme, title, preferences, words and screen stack |
| `ASSETS.md`、`licenses/`、`third-party/` | 素材来源和许可 · asset sources and licences |
| `vendor/` | 引擎副本 · the engine copy |

## 引擎副本 · Engine copy

引擎副本取自 [Egret_rebuild](https://github.com/cnedwin/Egret_rebuild) 提交 `8bf75d8048779bd53515ecd39a01f39942d65e81`（v7.7.0）的官方发行模块，由 `tools/vendor-game.mjs` 按实际入口生成。浏览器服务工作线程和本地服务读取正式的 `vendor/importmap.json`，见 [vendor/SOURCE.md](vendor/SOURCE.md)。

The engine copy uses release packages from [Egret_rebuild](https://github.com/cnedwin/Egret_rebuild) commit `8bf75d8048779bd53515ecd39a01f39942d65e81` (v7.7.0). It was generated for the actual entries by `tools/vendor-game.mjs`. The service worker and local server consume the generated `vendor/importmap.json`. See [vendor/SOURCE.md](vendor/SOURCE.md).

本地开发或独立导出时，先在仓库根目录执行 `node tools/engine-files.mjs hydrate --game JY`，再使用还原完整的 `JY/`。Pages 发布包中的标题、群像和游戏内页共用站点的 `shared/egret/<提交号>/`，部署时须保留该目录与 `JY/` 的相对位置。发布工具会在合并模块后重新生成预载和离线清单。

For local development or a standalone export, run `node tools/engine-files.mjs hydrate --game JY` at the repository root and use the restored `JY/` folder. In a Pages export the title, gallery and game share the site's `shared/egret/<commit>/`. Keep it alongside `JY/`. The exporter regenerates preloads and offline hashes after bundling.

引擎副本、标题入口或小蝦米居渲染器的静态导入变更后，在 `JY/` 下重新生成托管版的模块预载清单。 · Regenerate the hosted title and Home scene module hints after updating the engine copy or either entry's static imports.

```sh
node --experimental-vm-modules tools/generate-startup-preloads.mjs
node tools/build-offline-client.mjs
node tools/build-offline-client.mjs --check
```

本次副本使用的正式入口 · Actual vendor entries: `@egret/engine`, `@egret/engine/display`, `@egret/engine/text`, `@egret/engine/web/audio`, `@egret/engine/web/gamepad`, `@egret/engine/web/keyboard`, `@egret/engine/web/text`, `@egret/engine/webgl2`, `@egret/engine/webgl2/world3d`, `@egret/engine/world3d`, `@egret/engine/play`, `@egret/engine/kit`, `@egret/engine/web/kit`, `@egret/engine/ui`, `@egret/engine/ui/semantics`, `@egret/engine/ui/testing`, `@egret/engine/web/semantics`, `@egret/engine/web/view`（测试 / tests）.
