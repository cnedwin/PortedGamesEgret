# FivePhases · 五行牌阵

## 简介 · Introduction

2D 卡牌 + 三消混合玩法 Demo，基于[新白鹭引擎 Egret Rebuild](https://github.com/cnedwin/Egret_rebuild)。上半屏是带立绘与动效的卡牌回合对战，下半屏是消除盘；消除攒能量、也掉新卡，卡与卡之间的羁绊反过来改变你该怎么消。五行既是消除的配色，也是五个流派与羁绊网。[在线试玩](https://cnedwin.github.io/PortedGamesEgret/FivePhases/)

A 2D card battler over a match-three board, built on [Egret Rebuild](https://github.com/cnedwin/Egret_rebuild). The top half is turn-based card combat with animated portraits; the bottom half is the board. Matching charges energy and drops new cards, and the bonds between cards change how you want to match. The five phases are at once the board's colours, five playstyles, and a bond network. [Play online](https://cnedwin.github.io/PortedGamesEgret/FivePhases/)

三关依次迎战山魈、赤蛟和混沌。战斗有 30 张卡、五行羁绊、奖励三选一以及胜败结算。四套矿彩立绘、标题画、战场画与原创音乐随游戏提供。

Play through three encounters with 30 cards, elemental bonds, pick-one-of-three rewards and a win or defeat screen. Four articulated portraits, illustrated screens and original music are bundled with the game.

## 玩法与操作 · How to play

左下角可切换自动过回合，偏好保存在本机。默认等连锁、抽牌和演出结束，步数用完且无牌可出才自动过回合。想保留可用牌时，仍可直接点「结束回合」。

Toggle Auto-pass at the bottom left. It waits for cascades and draws to finish, and only passes with no moves or playable cards left. End turn manually to save a playable card. The setting is remembered locally.

下半屏的 7×7 消除盘：点一格再点相邻的一格交换，连成三个或以上同色即消除，连锁越长攒的能量越多，也会掉落新卡。上半屏是回合制卡牌对战：用能量从手牌里出牌攻击或防守，按「结束回合」让敌人行动。卡牌按五行结成羁绊，改变你该优先消哪种颜色。三关依次迎战山魈、赤蛟和混沌，每关胜利后从三张奖励卡里选一张。

The lower half is a 7 × 7 board: tap a tile, then a neighbouring one, to swap them; three or more of a colour in a line clear, longer chains charge more energy and drop new cards. The upper half is turn-based card combat: spend energy to play cards from the hand, then press End turn for the enemy to act. Cards form bonds by the five phases, which change which colour you want to match. Three encounters in turn, with a pick of one reward card from three after each win.

| 操作 · Action | 触屏和鼠标 · Touch and mouse |
|---|---|
| 观阵 · Hint | 点或按住一格，沿金箭头交换。也可按「观阵」循环查找可走的一手，按「交换」确认。键盘 H 查看，F 确认，Esc 取消。 · Hold a tile or cycle moves with Hint. Choose Swap to confirm. Keyboard H to inspect, F to commit, Esc to cancel. |
| 交换 · Swap | 点一格，再点相邻一格 · tap a tile, then a neighbour |
| 出牌 · Play a card | 点手牌 · tap a card in the hand |
| 结束回合 · End the turn | 「结束回合」按钮 · the End turn button |
| 静音 · Mute | 静音按钮（本机记住） · the mute button, remembered on this device |
| 语言 · Language | 标题页「阵法说明」→ English，或使用 [英文入口](./?lang=en)。英文界面可在 How to play 中选择 Chinese。 · Open the guide on the title screen and choose English or Chinese. The language travels with the link. |

金色箭头指示当前预览的方向，白色箭头是同一格的其他可行方向。角标圈出第一波消除位置。左上显示整手消除格数与连锁层数，右侧显示五行能量净增，青色飘带标出新增可用的手牌。详见[观阵和视觉反馈](docs/FORECAST.md)。

The gold arrow shows the current choice, white arrows show alternatives, and brackets mark first-wave cells. The panel shows the total number of cleared tiles and waves. Check energy gains on the right and new playable cards on mint ribbons. See [Move previews and visual feedback](docs/FORECAST.md).

震屏在系统开启「减弱动态效果」时关闭。 · Screen shake is off when the system asks for reduced motion.

## 怎么跑 · Running

默认入口使用从本游戏源码和自带引擎构建的 ES 模块。用 `?source=1` 对照源码模式。标题可以先打开说明与声音选项，此时第一关在后台准备。进入战斗后按序预取后两关，失败可以在当前进度重试。诊断接口的 `ready` 表示标题可操作。需要读取棋盘时先开阵，等待 `lock === null && !busy`。

The default entry loads split ES modules built from these sources and the local engine. Use `?source=1` for the source route. Title controls are available while the first fight loads. The next opponents preload in order during play. Retry keeps the current run. For automation, `ready` means an interactive title. Start the run and wait for `lock === null && !busy` before inspecting the board.

在游戏目录重建和复测 · Rebuild and verify in this game directory

```sh
npm ci --prefix tools/launch --ignore-scripts
node tools/launch/build.mjs
node --test test/launch.test.mjs
node test/streaming.mjs
node test/spine-route.mjs --delay-ms 1600
```

```bash
npx serve .            # 或 python -m http.server，起在仓库根目录
# 打开 /FivePhases/
```

**必须走 HTTP**：`type="importmap"` 与 ES module 在 `file://` 下都不工作。

### 测试与美术工具

```bash
node --test FivePhases/test/*.test.mjs FivePhases/src/portrait/*.test.mjs FivePhases/src/view/*.test.mjs
node --import ./FivePhases/vendor/node-register.mjs FivePhases/test/check-phase-shader.mjs
node FivePhases/test/forecast.mjs
node FivePhases/tools/spine-export.mjs
node FivePhases/tools/spine43-export.mjs
node FivePhases/tools/parts-table.mjs
```

浏览器诊断：

```bash
node FivePhases/tools/probe.mjs --url http://127.0.0.1:8123/FivePhases/ \
  --wait 2000 --shot FivePhases/.feel/shot.png \
  --eval "window.fivephases.hint()"

# 放大看细节：--clip x,y,w,h,倍数（页面坐标，不是设计坐标）
node FivePhases/tools/probe.mjs --url http://127.0.0.1:8123/FivePhases/ \
  --wait 2200 --size 540,1080 --clip "20,250,250,240,3" \
  --shot FivePhases/.feel/hero.png \
  --eval "window.fivephases.start()"
```

页面暴露了 `window.fivephases`：`start()` / `stage(n)` / `swap(a,b)` / `play(uid)` / `endTurn()` / `hint()` / `stats()`。
自动化测试和手感实测都从这里进，不靠像素点。

## 结构上的一条硬线 · The one rule

`src/core/` 不认识显示对象，也不自己播动画：它只改状态、吐一张事件表。
`src/main.mjs` 拿到事件表，翻译成演出队列。

```
core/battle.mjs  ──事件表──▶  main.mjs  ──▶  sequence / fx / hud / audio
   （判定）                     （演出）
```

好处是判定和演出可以分别改、分别测：棋盘逻辑的测试在 Node 里跑，一帧都不用画。
代价是事件表要设计得足够细——`clearStep`、`fall`、`energy`、`damage` 各是一条，
少一条表现层就得去猜。

## 立绘、界面与音频

四个角色使用同一套矿彩墨绘风格。每套都保存完整 `master.webp`、可编辑的透明部件、图集与关节清单。关节负责变换，独立绘制顺序保留头发、衣袍、持械手与护甲的层叠关系。游戏在白鹭 WebGL2 直接渲染这些部件。

查看 [30 个部件和 Spine 接入步骤](docs/PORTRAIT-PARTS.md)。预览页可切换四套骨架，并显示关节和轴心。标题与战斗的插画位于 `assets/art/`。素材与生成记录见 [美术与音频来源](docs/ART-SOURCES.md)。

棋盘和手牌共用同一套五行纹章。普通消除、行列扫击、炸弹、彩虹和双特殊各有自己的爆点。能量从消除中心飞向对应印记，到账时点亮同色可用手牌。首次有效点击或触控后启用声音，三关各有原创配乐，密集连锁时压低伴奏，静音设定在本机保留。

The board and cards share the same elemental emblems. Ordinary matches, row and column strikes, bombs, rainbow clears and double specials each have their own impact. Energy travels from the cleared cells to its seal and lights playable cards of the same element. Sound starts after the first eligible input. Each encounter has an original score, and the mix briefly lowers music during dense chains. The mute preference is saved locally.

## 前期矢量版的引擎测量 · Earlier vector-rendering measurements

这个仓库是 Egret Rebuild 的玩法验证场，每个游戏都是一次"用真实玩法压测引擎某条路径"的实验。本作压的是 2D 共享渲染在高频重绘下的表现，撞到两件事：

1. **几何预算按"每帧总量"记，不是按"这一帧新做了什么"记。** 抛 `WEBGL2_GEOMETRY_RANGE ← Geometry preparation budget`（每帧 prepared vertices 上限 1,048,576）时，第一反应是"每帧重画太多了"。但引擎有 retention：输入没变的 draw 会复用上一帧的几何。问题在于**复用的那份照样记账**——`prepareSharedDraws2D` 每帧新建一个 ledger，把整场戏的几何从头累一遍。所以压垮它的是**场景本身的复杂度**，不是某一帧的额外开销。

   量化下来（在 `admit()` 里临时打日志，量完还原并核对 md5）：静态待机一帧 754k，只剩 28% 余量，连锁一起来就破。两个大头：

   | 来源 | 每帧 | 占比 |
   |---|---|---|
   | 49 格棋盘的**圆角矩形描边** | 258k | 34% |
   | 立绘 40 个部件的**描边** | 195k | 26% |

   描边贵在轮廓要摊成三角形带、圆角还要加圆形接头，而填充只要扇形三角化。改成"外圈实心 + 内圈实心盖上去"、立绘干脆不描边（改用一个比袍子深半档的袖色分出手臂）之后，静态一帧 **268k**，长跑峰值 320k，机器人狂点压测连跑九次零复现。

   顺带一个反面教训：一开始把粒子池从 `visible` 改成 `alpha`，压测确实不报了——但那是把 754k 压到刚好不越线，不是把根因解决掉。换了个场景（立绘放大、敌人重画）立刻复发。**"改完不报了"不等于"改对了"。**

2. **"非零但极小"的坐标是致命错误，不是退化图形。** `prepareRectangles2D` 的 `coordinate()` 对 `|v| < 2^-100` 直接抛 `GeometryPreparationError('range')`，整帧渲染失败。震屏收尾那一帧的余量按比例平方下去，`world.x` 会落在 `1e-32` 这个量级——而闪光层的矩形是从 `(0,0)` 画的，四个角全落在这上面。症状是"十次里炸一次，只在震屏和白闪同一帧出现时"，查了很久。我们的修法是震屏余量小于一帧就直接归零；从引擎侧看，这种退化四边形更合理的处理是丢弃而不是报错。

3. **帧循环报错后停在 `failed`，画面还在但什么都不动了。** 这比崩溃更难查。`main.mjs` 里接了 `onError`：把真正的原因（`cause` 链）打出来，并有限次重启帧循环。引擎侧建议给 `createBrowserGame` 两个选项：一个"渲染失败后重试"，一个能调几何预算上限——现在每个 Demo 都要自己写重试，而 1,048,576 对一块 49 格的棋盘加立绘加特效是偏紧的。

复现方式：`node FivePhases/tools/probe.mjs` 用 `window.fivephases` 让机器人以最快速度出牌与交换，看控制台。

## 引擎能力对照表 · Engine capabilities

| 引擎入口 / API · Entry / API | 在本游戏中的用途 · Use in this game | 文件 · File |
|---|---|---|
| `beginLinearGradientFill`, `prepareTextures` | 七个色标画出连续的封面玉色渐变。棋盘和每关对手的图集在各自的加载阶段预备。 · Seven colour stops shade the cover in one pass. Each encounter prepares its own textures as they load. | [main](src/main.mjs) |
| `@egret/engine/play` `play` | 单画布世界与 UI 层、帧循环、原生加载 · single canvas, world/UI layers, frame loop and loading | `src/main.mjs` |
| `@egret/engine/shader2d` | 共用预编译材质，驱动标题五行盘、棋子扫光与消融、受击亮色 · shared precompiled dial, sheen, dissolve and impact material | [光效 · Light](src/view/phase-light.mjs), [着色器 · Shader](src/view/phase-shader.mjs) |
| `game.text` | 伤害、格挡与治疗数字的描边和阴影 · strokes and shadows on combat numbers | `src/ui/hud.mjs` |
| `game.browser.pointer.observe` | 引擎原生指针会话：点选、拖动和取消 · pointer sessions for tap, drag and cancellation | `src/main.mjs`、`src/view/board-input.mjs` |
| `game.show` | 标题、说明、血条、五行能量、手牌、奖励、结算、加载失败；绑定及原生画布焦点 · title, guide, combat HUD, hand, rewards, result and error with bound views | `src/ui/hud.mjs` |
| `createUiSemantics`、`createBrowserSemantics`、`createUiTester` | 原生控件语义、键盘焦点、按名称测试；浏览器仅投影无障碍信息 · semantics, keyboard focus and name-based tests | `src/main.mjs`、`test/accept.mjs` |
| `createCanvasParagraphProvider`、`createParagraphCache` | 中文卡牌与规则多行排版 · wrapped Chinese card and guide text | `src/ui/hud.mjs` |
| `Sprite`、`Bitmap`、`DisplayObjectContainer` | 棋盘格子池、立绘部件、粒子特效 · the pooled board tiles, portrait parts and particles | `src/view/board-view.mjs`、`src/view/portrait.mjs`、`src/view/fx.mjs` |
| `Sprite.graphics` | 棋盘格的实心圆角块和特效形状 · solid rounded tiles and effect shapes | `src/view/draw.mjs` |
| `createSharedGeometry2D`、`createSharedMaterial2D` | 复用消除碎光、横竖光刃和合击法阵 · shared shards, line strikes and fusion sigils | [棋盘特效 · Board effects](src/view/clear-fx.mjs) |
| `@egret/spine`、`@egret/spine/web` | 公开试玩默认加载主角的 4.3 骨架，清单校验失败时切回分层立绘 · public play loads the protagonist’s 4.3 skeleton by default, with a layered fallback on manifest failure | [接入 · Adapter](src/view/spine43-portrait.mjs)、[实测 · Evidence](docs/SPINE43-VERIFICATION.md) |


### 原生界面迁移 · Native UI migration

| 界面 · Surface | 实现 · Implementation |
|---|---|
| 标题、加载、阵法说明、声音 | Play 原生视图、进度条、模态层与绑定；原封面绘卷在同一舞台内 |
| 战况、回合、五行能量、羁绊 | 原生 panel / text / bar，状态只读绑定 |
| 手牌及当前详情 | 有原生焦点和动作的复合卡片、元素图标、段落说明；原生 UID 键控更新，仅重建内容或几何改变的行 |
| 棋盘点选和拖格 | Egret 指针会话，首触点拥有手势；取消不交换 |
| 敌招提示、连锁和伤害飘字 | 原生绑定视图和短生命周期的 Play 文本 |
| 奖励三选一、跳过、胜负结算、重开 | 原生模态；原有三关规则和卡组承接不变 |
| 宿主 | HTML/CSS 只负责画布尺寸及引擎初始化失败的紧急重试；读屏语义投影不是视觉 UI |

The playable UI is drawn through a single native Egret canvas. The original cover, battlefield, portraits, board, combat rules and sound preference remain. The five card emblems are cropped from the existing tile atlas via tools/extract-ui-icons.mjs; no new artwork provenance is introduced.
## 已验证 · Verified

- 2026-12-25 [观阵与光效的本地验证 · Local checks for move previews and effects](docs/FORECAST.md)。下方设备和线上结果属于各自记录的旧版本。 · Earlier device and public-page results below belong to their recorded versions.

- 2026-12-16：主角的 Spine 4.3 待机、出招、命中、受击和损坏资源回退已在 PC 和 Fold7 的公开试玩页通过。 · The protagonist’s Spine 4.3 motions, impact and damaged-asset fallback passed on the public page on PC and Fold7. [验收记录 · Verification](docs/SPINE43-VERIFICATION.md)
- 2026-11-28：WebKit 的标题及开阵战斗文字已回归，53 项目录 Node 测试通过。 · WebKit title and battle labels recovered; 53 directory Node tests passed. 使用 Windows Playwright WebKit 的 iPhone 15 Pro 配置，不是 iPhone 真机；详见 [QUALITY.md](QUALITY.md)。 · iPhone 15 Pro device profile on Windows Playwright WebKit, not a physical iPhone; see QUALITY.md.
- 2026-11-26：官方 8e70dcb3 副本，单 Canvas 原生界面，保持原三关和美术、音频、静音偏好。80 项 Node 测试覆盖规则、原生指针会话、静音存储。
- PC Edge 158 与 Galaxy Z Fold7/Chrome 157 真机完整自然通过三关；两次奖励承接和重开正常，零控制台错误。操作 rAF p95 4.3/16.7 ms，最大 20.9/34.6 ms。首领死亡语义树故障已修复；加高奖励卡在 Fold7 额外自然通过首关后验证。
- Official engine copy 8e70dcb3, one native canvas; 80 Node checks, all three acts completed on physical PC and Fold7 with real input. Details and limits in QUALITY.md.


- 2026-11-21 引擎副本升级到 `b5628eb` 后：`test/`、`src/portrait/`、`src/view/` 下 76 项 Node 测试通过；无头 Chromium 下机器人 90 秒内交换 72 次、结束 24 个回合，无控制台错误。 · After the engine update: 76 tests pass and a robot's 90 seconds of play run clean.
- 2026-11-21 在提交 `fc1dacb`、Node 22.23.4 下运行 `node --test test/*.test.mjs`：49 项全部通过（棋盘、战斗、棋盘视图）。另有 `src/portrait/`、`src/view/` 下的测试，本次没有跑。 · `node --test test/*.test.mjs` at commit `fc1dacb` with Node 22.23.4: all 49 pass; the tests under `src/portrait/` and `src/view/` were not run this time.
- 2026-11-20 `node tools/quality.mjs FivePhases` 在无头 Chromium + SwiftShader 下测了 16 个自动项，结果见 [QUALITY.md](QUALITY.md)。 · The 16 automatic quality items in headless Chromium, see QUALITY.md.
- 上面「前期矢量版的引擎测量」一节记录的压测：`tools/probe.mjs` 让机器人以最快速度出牌和交换，几何预算问题修复后连跑九次没有复现。 · The stress runs recorded above: after the geometry fix, nine runs of the fastest robot play showed no recurrence.

- 最终浏览器 12/12 通过（含故障重试），标题/手牌详情基线差异 0.00%；最终冻结文件 Fold7 9 个 SHA 一致的短回归通过。 · Final browser acceptance 12/12, both baselines unchanged; final exact-source Fold7 smoke passed.

## 已知问题 · Known issues

- 7.5.0 独显复查 / Hardware follow-up — [**L1**](QUALITY.md)。

- 原有界面及 `<html lang>` 仍为中文。`?lang=en` 支持观阵控件和本手交换的语义描述，全游戏英文版尚未完成。 · The forecast controls and their accessible description support `?lang=en`. The original game UI remains in Chinese.
- 2026-12-25 统一检查中，静止标题 F1 通过（p95 4.2 ms）。观阵提供英文提示，原有牌面、故事和菜单仍为中文，完整双语 I1 未通过。 · The idle-title F1 check passed at 4.2 ms p95. Move previews include English hints, but cards, story and menus remain in Chinese. The full bilingual check I1 is still open.

## 已解决 · Solved

- 几何预算超限（`WEBGL2_GEOMETRY_RANGE`）：棋盘描边改为两层实心块，立绘不再描边，静态一帧从约 754k 降到 268k 个预备顶点（`142ee83`，ENGINE-NOTES 第 1 条）。 · The geometry budget: outlines became two solid fills, the portraits lost their outlines, a still frame went from about 754k to 268k prepared vertices (item 1).
- 震屏收尾时坐标落到 `1e-32` 量级，整帧渲染失败：余量小于一帧就归零（`fa55164`，ENGINE-NOTES 第 2 条）。 · The dying shake left coordinates near `1e-32` and failed the frame; it now snaps to zero (item 2).
- 帧循环失败后画面冻住：`onError` 打出原因链并最多重启五次（ENGINE-NOTES 第 3 条）。 · A failed loop froze the picture; `onError` reports the cause and restarts it up to five times (item 3).
- 立绘部件的绘制顺序（`e4a68fd`）；隐藏的浮层仍拦截输入（`eeb8973`）；深层连锁时棋盘动画不稳（`024b5b1`）；潮汐填充和特殊格触发（`f667521`）。 · Portrait draw order, hidden overlays taking input, deep cascades, tide fills and special tiles.

## 未做的部分 · Not done yet

- 关间地图与事件节点（现在是固定三关）
- 存档与卡组成长（奖励只在单局内有效）

## 目录 · What is here

| 路径 | 是什么 |
|---|---|
| [`DESIGN.md`](DESIGN.md) | 完整设计草案：布局、核心循环、爽感工程化、卡牌约束、羁绊、数值、演出分级、里程碑 |
| `index.html` / `style.css` | 唯一画布的宿主与引擎尚未启动时的无障碍错误兜底；没有可玩的网页控件 |
| `src/main.mjs` | 入口：搭台、收输入、把事件表翻译成演出、走流程 |
| `src/core/` | **纯逻辑，不 import 任何显示对象**。棋盘、卡牌、战斗状态机 |
| `src/view/` | 表现层：棋盘视图、立绘绑定、粒子特效、演出队列、Web Audio 配乐与音效 |
| `src/ui/hud.mjs` | 白鹭声明式界面：标题、手牌、奖励、结算、血条、能量、飘字 |
| `src/view/board-input.mjs` | 原生指针会话与点选/拖动/取消的规则桥接 |
| `src/portrait/` | 贴图骨架清单与 Spine 导出 |
| `test/` | 逻辑层测试，`node --test` 直接跑，不需要浏览器 |
| `tools/` | 立绘预览、Spine 导出、无头浏览器探针 |
| `vendor/` | 本作自带的一份引擎（与 LanternShadows 一致，每个 Demo 各带一份） |

- 发布前将官方来源刷新至 f0dfde36；355 个 vendor 文件除 SOURCE.md 的提交标识外逐字节一致，测试运行时没有改变。 · Final pin f0dfde36 differs from the tested 8e70dcb3 vendor only in SOURCE.md. The runtime bytes are unchanged.

## 引擎副本 · Engine copy

在仓库根目录运行以下命令，从共享快照还原本地引擎。 · Run this at the repository root to restore the local engine from the shared snapshot.

```sh
node tools/engine-files.mjs hydrate --game FivePhases
```

引擎副本取自 [Egret_rebuild](https://github.com/cnedwin/Egret_rebuild) 提交 `8bf75d8048779bd53515ecd39a01f39942d65e81`（v7.7.0），由引擎仓库的 `tools/vendor-game.mjs` 复制（入口为 Play、原生 UI、语义树、段落、2D 着色器及相关浏览器模块），见 [vendor/SOURCE.md](vendor/SOURCE.md)。2026-11-21 之前的副本没有记录提交号，早于引擎 `66f7c59`。

The engine copy is from [Egret_rebuild](https://github.com/cnedwin/Egret_rebuild) commit `8bf75d8048779bd53515ecd39a01f39942d65e81` (v7.7.0), copied by the engine's `tools/vendor-game.mjs` (Play, UI, semantics, paragraph, 2D shaders and related browser entries); see [vendor/SOURCE.md](vendor/SOURCE.md). The copy before 2026-11-21 had no recorded commit and predated engine `66f7c59`.

主角使用同一引擎提交的 Spine 适配器和 Esoteric Software Spine Core 4.3.13。发布包随附 [Core 包原始许可及版权](vendor/@esotericsoftware__spine-core/LICENSE) 与 [Spine Runtimes License Agreement](docs/SPINE-RUNTIMES-LICENSE.txt)。

The protagonist uses the Spine adapter from that same engine revision and Esoteric Software Spine Core 4.3.13. The release includes the [original Core package license and copyright](vendor/@esotericsoftware__spine-core/LICENSE) and the [Spine Runtimes License Agreement](docs/SPINE-RUNTIMES-LICENSE.txt).
