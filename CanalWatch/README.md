# 汴京·漕运风云 · Bianjing · Tides of the Canal

## 简介 · Introduction

从虹桥到东水门，守城和运粮共用两道水闸。闸落早了，官粮堵在城外。闸落迟了，敌船就会冲进城门。这款基于[新白鹭引擎 Egret Rebuild 7.7.0](https://github.com/cnedwin/Egret_rebuild)的单人 3D 塔防游戏有三卷战役、十五波水陆交锋。原作《漕河守闸》的十二波守城和五波双闸截漕收在「经典演武」里。

From Rainbow Bridge to the East Water Gate, grain barges and raiders share two sluices. Shut a gate too early and the city loses grain. Wait too long and the raiders break through. This single-player 3D tower defence game uses [Egret Rebuild 7.7.0](https://github.com/cnedwin/Egret_rebuild) for a three-chapter campaign spanning fifteen waves. **Challenges** also includes the original *Canal Watch* twelve-wave defence and five-wave Sluice Intercept.

[试玩入口 · Game entry](https://cnedwin.github.io/PortedGamesEgret/CanalWatch/) · [English](https://cnedwin.github.io/PortedGamesEgret/CanalWatch/?lang=en) · [本地启动 · Run locally](#run) · [验收记录 · Test results](QUALITY.md)

![虹桥晓渡，金标粮船过闸，火箭飞向敌船 · A fire arrow streaks towards a raider as grain barges clear the gate at Rainbow Bridge](../showcase/media/canal/cover.webp)

## 玩法与操作 · How to play

### 从第一船粮开始 · Your first delivery

1. 点「入汴守河」或在标题页按 Enter。点金圈建弩楼，再在上闸附近布置砲车。开局有 300 两，留一点给纤道上的守军。

   Select **Guard the canal** or press Enter on the title screen. Build a crossbow tower on the highlighted plot and place a trebuchet near the upper gate. Save some of your 300 silver for the towpath.
2. 点「迎敌」。每波自动派一艘金标粮船。按住上闸或下闸，时间暂停，金线和赤线分别预判粮船和敌船接下来六秒的航迹。青色标记是船员可能上岸的位置。

   Select **Start**. Each wave sends a grain barge marked in gold. Hold either gate to pause and preview six seconds of traffic. Gold tracks show barges, red tracks show raiders, and jade markers indicate possible crew landings.
3. 若金线被拦，先滑出按钮取消预判，让船继续走。粮船过闸后，再按下并松手落闸。被闸拦住的敌船多受 50% 伤害。闸最多关闭 8 秒，粮船初始只能累计受阻 6 秒，必要时再点一次提早抬闸。

   If the gold route is blocked, slide off the button to cancel and let time resume. Once the barge is clear, press and release to close the gate. Trapped enemy ships take 50% extra damage. Gates stay down for up to eight seconds. A new barge can withstand only six seconds of accumulated delay, so tap again to release it early.

![暮色下锣波扩散，按住上闸查看两路船的航迹 · Gong ripples at dusk as the upper gate preview shows both routes](../showcase/media/canal/detail-1.webp)

### 三卷战役 · The campaign

每卷五波，守住城门并完成本卷目标才算胜利。胜利解锁下一卷，出战将领升一阶，最高五阶。点「选关与将领」可重打已解锁的章节，或更换将领。

Each chapter has five waves. Keep the wall standing and meet the chapter objective to unlock the next map. The winning officer gains one rank, up to rank five. Open **Chapters** to revisit a map or change officers.

| 章节 · Chapter | 初始城防 · Lives | 过关条件 · Objective |
|---|---:|---|
| 虹桥晓渡 · Rainbow Bridge | 18 | 运抵至少 3 船粮 · Deliver at least 3 barges |
| 汴河雨汛 · Bian River Flood | 13 | 运抵至少 4 船粮，第二次溃堤即败 · Deliver at least 4 barges and allow at most one breach |
| 东水门夜守 · East Water Gate | 14 | 运抵至少 5 船粮，击沉旗舰 · Deliver at least 5 barges and sink the flagship |

- **水位 · Water**　水位到 75，敌船加快 28%。涨到 100 会溃堤，扣 3 点城防，水位回到 50。开侧渠通常降水 35，淹没一段纤道 8 秒。积水减慢步兵，迫使船员改在上游干岸登陆。水位低于 20，粮船也会变慢。

  At 75, enemy ships move 28% faster. At 100, a breach costs three lives and resets the water to 50. The spillway drains 35 by default and floods part of the towpath for eight seconds. Infantry slow down and crews land upstream on dry ground. Below 20, grain barges slow down too.
- **运粮 · Grain**　可每隔 24 秒补派一船。两次扩码头分别花 85、110 两，每船收益从 35 增至 55、75 两，耐堵时间也逐级多一秒。裹油布后基础耐堵增至 10 秒。按住闸柄，篷顶纹代表粮船，尖旗代表受阻敌船。最危险的粮船下方显示剩余秒数和绳结。

  Dispatch an extra barge every 24 seconds. Dock upgrades cost 85 and 110 silver. They raise income per delivery from 35 to 55 and then 75, adding one second of delay tolerance per level. Wrapping grain sets the base to 10 seconds. Hold a gate to see striped barges and flagged raiders. The knot under the most vulnerable barge shows its remaining time.
- **将令与急报 · Officers and incidents**　殿前都虞候擂鼓提升攻速，转运使催漕可得银并加快粮船。第一、三波后各有一次三选一的急报。夜间攻速降低 15%，选「添夜哨」可以免除。

  The Marshal’s **Drums** speed up towers. The Steward’s **Convoy** grants silver and speeds up barges. Choose one of three responses after waves one and three. **Lookouts** cancels the 15% night penalty to tower fire rate.
- **星级 · Stars**　守住即得一星。保住一半城防得两星。至少保住八成、全程无溃堤且未失粮得三星。

  A win earns one star. Keep at least half the wall’s health for two. Keep at least 80% with no breaches or lost barges for three.

### 布防与快捷键 · Towers and controls

每张地图有十二个建造位，每座塔可升两级，拆除退还总投入的七成，向下取整。触屏先点塔种预览射程和价格，再点「建造」确认。鼠标单击塔种即可建造。

Each map has twelve plots. Upgrade each tower twice or sell it for 70% of total spending, rounded down. On touch screens, select a tower to preview its range and price, then tap **Build**. With a mouse, clicking the tower type buys it immediately.

在 3D 河景中，点塔身、塔顶或等级铭牌，打开升级和拆除面板。点空白处收起面板。四种塔各有三级造型，建造和升级栏的图标与塔身同色。

In the 3D view, tap a tower, its top or its level badge to open the upgrade and sell menu. Tap empty ground to dismiss it. Each tower has three distinct models, with matching colours in the build and upgrade menus.

| 操作 · Action | 键盘 · Keyboard | 鼠标与触屏 · Mouse and touch |
|---|---|---|
| 选位并打开建造栏 · Choose a plot and open its menu | Tab / Shift+Tab, Enter | 点建造位 · Select a plot |
| 弩楼 70 两 · Crossbow tower, 70 | 1 | 青羽弩楼转向快射，命中时闪出青光，盾兵减伤 · Rapid bolts flash green on impact. Shields reduce damage |
| 砲车 120 两 · Trebuchet, 120 | 2 | 紫色砲石划弧落地，范围伤害，对船 1.5 倍，有近距盲区 · Arcing stones deal area damage, 1.5× against boats. Targets too close are out of range |
| 火箭台 100 两 · Fire arrows, 100 | 3 | 红莲火箭台点燃敌人，船只灼烧伤害翻倍 · The red lotus tower ignites targets. Boats take double burn damage |
| 铜锣哨 80 两 · Gong post, 80 | 4 | 铜锣减慢范围内的敌人，提高邻塔攻速 · The bronze gong slows enemies in range and speeds up nearby towers |
| 升级 / 拆除 · Upgrade / sell | U / X | 点已建的塔 · Select a tower |
| 上闸 / 下闸 · Upper / lower sluice | Q / E | 点闸柄，战役可按住预判 · Select a gate, hold for a campaign preview |
| 开侧渠 / 派粮船 / 扩码头 / 将令 · Spillway / Dispatch / Expand / officer skill | R / B / D / H | 战役底栏 · Campaign controls |
| 迎敌 / 加速 · Start wave / change speed | N / F | 提前迎敌每秒得 2 两，速度 ×1、×2、×3 · Earn 2 silver per second saved, cycle through ×1, ×2 and ×3 |
| 3D 视角 · 3D view | + / −, 0 / Home | 滚轮或双指缩放，拖动平移，点「全景」复位 · Scroll or pinch to zoom, drag to pan, select Reset to recenter |
| 暂停 · Pause | P / Esc | 点「暂停」· Select Pause |

拉近看砲石的落点，击水会溅起水花，落在岸上则扬起碎石。敌人受铜锣减速时，锣声响起，青金波纹向外扩散。受加速的塔脚下有金圈。多个锣哨覆盖时，减速和加速各取最强效果。

Zoom in to see stones kick up spray in water and debris on land. When a gong slows an enemy, it sounds and sends out rings of jade and gold. A gold circle marks each boosted tower. Where gongs overlap, only the strongest slow and the strongest boost apply.

失焦或切到后台会暂停。可在标题或暂停菜单切换中英文、音效、配乐和减弱动画。游戏也会读取系统的减少动态效果设置。浏览器在 `canal-watch` 下保存设置、章节星级、解锁进度、将领阶位和最近一次战役结算。中途刷新会结束当前战斗。

The game pauses when it loses focus or goes into the background. Change language, sound effects, music and reduced motion on the title screen or pause menu. The system motion preference also applies. The browser stores settings, best stars, unlocked chapters, officer ranks and the latest campaign result under `canal-watch`. Reloading ends a battle in progress.

### 经典演武 · Challenges

「寻常」和「险峻」各守十二波，起手 240 两，分别有 20 和 15 点城防。每波间隔 12 秒。闸门关闭 6 秒，开启后再等 20 秒。保住九成或五成城防分别得三或两星，其余胜局一星。两档成绩独立记录。

**Normal** and **Hard** each last twelve waves. Both start with 240 silver and give 20 or 15 lives respectively. Waves are twelve seconds apart. Gates shut for six seconds and recharge for twenty after opening. Keep 90% or 50% of your lives for three or two stars. Other wins earn one. Each difficulty keeps its own record.

「双闸截漕」共五波，原版以 ×1 速度约需 5–6 分钟。首波水陆齐进，第二波起有载人楼船。点击楼船或「登陆预判」查看它此刻沉没时的上岸点。上闸截船能为岸防留出更长的拦截路线。战报分列两闸截船、登陆、拦下和漏兵数，不计入标准守城成绩。

**Sluice Intercept** lasts five waves, about 5–6 minutes at ×1 in the original game. Both routes come under attack immediately. Crewed junks arrive from wave two. Select a ship or **Landing preview** to see where its crew would land if it sank now. Stopping ships upstream gives more time to catch crews ashore. The report counts ships held at each gate and crews landed, stopped and leaked, separate from standard records.

<a id="run"></a>

## 本地启动与开发 · Run locally and develop

在仓库根目录还原白鹭副本，再用本地 HTTP 服务打开 [CanalWatch](http://127.0.0.1:8080/CanalWatch/)。默认入口读取 `bundle/`。要调试源码，请用 [固定种子 13 的源码入口](http://127.0.0.1:8080/CanalWatch/?source=1&seed=13&lang=zh)。

From the repository root, restore the engine copy and serve the game over HTTP. Open [the default bundle](http://127.0.0.1:8080/CanalWatch/?lang=en) or [the English source build with seed 13](http://127.0.0.1:8080/CanalWatch/?source=1&seed=13&lang=en).

```sh
node tools/engine-files.mjs hydrate --game CanalWatch
python3 -m http.server 8080 --bind 127.0.0.1
```

| 参数 · Query | 用途 · Effect |
|---|---|
| `?lang=en` / `?lang=zh` | 指定界面语言 · Select English or Chinese |
| `?quality=low` | 较小阴影贴图和渲染尺寸，触屏设备默认采用 · Smaller shadow atlas and render target, the default on touch devices |
| `?view=2d` | 使用平面图和同一套规则 · Use the flat map with the same rules |
| `?source=1` | 从 `src/main.mjs` 启动，便于调试改动 · Load `src/main.mjs` directly during development |
| `?seed=13` | 固定战役与标准守城的随机种子，双闸截漕另用固定种子 1 · Fix the campaign and standard seed, Sluice Intercept always uses 1 |

修改源码后，从仓库根目录执行以下命令更新默认入口。`tools/bundle.mjs` 使用 esbuild 0.28.2，读取已还原的白鹭副本，更新入口、异步河景、配乐 Worker 和哈希清单。

After a source change, rebuild the default entry from the repository root. The build reads the restored engine and writes the entry, deferred river scene, score worker and hash manifest with esbuild 0.28.2.

```sh
npm install --ignore-scripts --package-lock=false --no-save esbuild@0.28.2
node CanalWatch/tools/bundle.mjs
```

当前包有 33 个脚本，共 1,615,729 字节，逐文件 gzip（等级 9）后为 566,078 字节。入口和按需加载的河景分别为 150,885 和 143,774 字节，均为压缩前大小。

The 33 scripts total 1,615,729 bytes, or 566,078 bytes with gzip at level 9 per file. The entry and deferred river module weigh 150,885 and 143,774 bytes respectively before compression.

## 引擎能力对照表 · Engine capabilities

| 引擎入口 / API · Entry / API | 在本游戏中的用途 · Use in this game | 文件 · File |
|---|---|---|
| `@egret/engine/world3d` · `sdfSweep` | 虹桥两端共用一副卷云轮廓，弯钩随桥体一起投影、倒映 · Four cloud scrolls share one curved profile and join the bridge shadow and reflection | `src/river/architecture.mjs` |
| `@egret/engine/play` · `game.text` | 给波次倒计时和战利数字加深色描边，横跨亮水面时仍可辨认 · Dark outlines keep the countdown and rewards legible against bright water | `src/chart.mjs`, `src/combat-fx.mjs` |
| `@egret/engine/play` · `play` | 在透明舞台上运行界面与战局，统一调速、暂停和恢复 · One clock drives the transparent HUD, battle, speed changes and pause | `src/main.mjs` |
| `@egret/engine/world3d` · `Scene3D` | 每卷按各自河道、闸位和码头构造场景 · Build a district around each chapter’s channel, sluices and dock | `src/river/scene.mjs` |
| `createOrthographicCamera3D` | 河岸、塔位和点击区域跟随同一相机缩放平移 · Keep the banks, plots and hit areas aligned while panning and zooming | `src/river/scene.mjs`, `src/river/lens.mjs` |
| `Geometry3D` · `Mesh3D` | 用索引几何体生成四塔、瓦顶、船只和市集 · Build towers, roofs, vessels and stalls from indexed geometry | `src/river/models.mjs`, `src/river/workshop.mjs` |
| `@egret/engine/webgl2/world3d` · `createWebGL2Renderer3D` | 绘制河景、昼夜光影、弹道和命中特效 · Render the river, day and night lighting, projectiles and impacts | `src/river/scene.mjs`, `src/river/tower-fx.mjs` |
| `disposeSubtree3D` | 切换地图时释放上一场景 · Release the previous scene when changing maps | `src/river/scene.mjs` |
| `game.show` | 标题、选关、急报、底栏、建造和结算均为原生视图 · Native title, chapters, incidents, control deck, tower menus and reports | `src/native-ui.mjs`, `src/native-screens.mjs`, `src/native-field-ui.mjs` |
| `@egret/engine` · `Sprite` · `Bitmap` | 缓存全景塔位和按钮纹饰。纹理不可用时保留矢量图 · Cache static plot badges and button ornaments with a vector fallback | `src/chart.mjs`, `src/engraving.mjs`, `src/art-cache.mjs` |
| `game.sprite` · Graphics | 在河面上方画射程、船路、登陆标记和血条 · Draw range rings, traffic forecasts, landing markers and health bars over the river | `src/chart.mjs` |
| `game.text` | 标出两闸和战斗飘字 · Label sluices, damage and silver earned | `src/chart.mjs` |
| `game.reducedMotion` | 跟随系统与游戏设置减少动态效果 · Respect system and player motion preferences | `src/main.mjs` |
| `createUiSemantics` · `createBrowserSemantics` | 把按钮名称、状态和焦点投影到浏览器 · Expose names, state and focus to the browser | `src/main.mjs` |
| `@egret/engine/web/audio` · `createBrowserAudio` | 原创琴笛、琵琶和鼓声随备战、交锋和旗舰登场切换，市声、雨声、桨声随局势变化 · The score follows preparation, battle and flagship arrival. Market, rain and rowing sounds follow the scene | `src/sound.mjs` |
| `@egret/engine/kit` · `createTextTable` | 中英文切换，检查缺失的词条 · Switch languages and check for missing strings | `src/i18n.mjs` |
| `@egret/engine/web/kit` · `browserSaveStorage` | 连接浏览器本地存储，报告写入失败 · Connect local storage and report write failures | `src/main.mjs` |
| `createSaveStore` | 将旧档迁移到第 2 版，保留经典成绩，分开记录章节与将领 · Migrate v1 records to v2 and track campaign stars and ranks separately | `src/saves.mjs` |

## 已验证 · Verified

- 四塔版通过 82 项 Node 测试、57 项经典验收、战役交互短测和十种视口的 220 个控件检查。Edge 模拟触屏的 45 次塔身和铭牌点选全部成功。

  The tower update passed 82 Node tests, 57 classic checks, a short campaign route and checks of 220 targets across ten viewports. All 45 emulated taps on towers and badges in Edge worked.
- iPhone Safari 实测首卷。四种塔同场的一局在第五波失守。沿用上一版三类塔布阵的第二局以两星解锁第二卷，交战期间平均 44.11 FPS。

  On iPhone Safari, the run with all four tower types ended in defeat in wave five. A second run using the previous three-type layout unlocked chapter two with two stars and averaged 44.11 FPS during combat.
- 优化前，macOS Edge 在默认包和源码入口均以种子 13、三倍速打完三卷十五波。刷新后均保留三卷解锁和四阶殿前都虞候。iPhone 短测另覆盖转屏、按钮缩放、平移和暂停恢复。

  Before optimization, Edge on macOS completed all fifteen waves from both the default and source entries at ×3 with seed 13. All chapters and a rank-four Marshal persisted after reload. A short iPhone run also covered rotation, button zoom, pan and pause/resume.
- Node 模拟 2,100 局。末卷各跑 100 个种子，始终开闸守住 17 局，择机截船守住 63 局，再扩一次码头守住 84 局。

  Across 2,100 Node simulations, the final chapter yielded 17 wins per 100 seeds with gates open, 63 with managed gates and 84 with managed gates plus one dock upgrade.
- [QUALITY.md](QUALITY.md) 区分完整战局、浏览器短路线、手机实测和历史基线，附复查命令。

  [QUALITY.md](QUALITY.md) lists commands and separates full runs, shorter browser checks, physical device observations and historical baselines.

## 已知问题 · Known issues

- 7.5.0 独显复查 / Hardware follow-up — [**L1**](QUALITY.md)。

- 六秒预判按当下速度推演，未计入未来攻击、船只沉没和增援，实际航迹可能变化。

  The six-second preview holds current speeds constant. Later attacks, sinkings and reinforcements can change the outcome.
- 3D 场景启动失败或 WebGL 上下文丢失时，当前页面会切换到平面图。平面图不提供 3D 缩放和平移。

  If 3D startup fails or the river loses its WebGL context, play continues on a flat map without 3D zoom or pan.
- 新塔和命中特效增加了绘制开销。桌面固定战局中第四、五波的河景 GPU 耗时每帧平均增加约 0.18 和 0.14 ms。真机表现还受布阵、操作和截屏影响。

  The new towers and impacts add rendering work. A fixed desktop test measured about 0.18 and 0.14 ms more river GPU time per frame in waves four and five. Phone results also vary with placement, input and screenshots.
- 旧版软件渲染的 F1 和装饰图加载失败的 E2 曾未达标。本轮未复跑整套自动量表，详见 [QUALITY.md](QUALITY.md)。

  Historical F1 software frame timing and E2 decorative-image recovery missed their targets. This revision has focused checks only.

## 已解决 · Solved

- [ENGINE-NOTES.md](ENGINE-NOTES.md) 1、2、4–6 记录了键盘焦点、透明舞台、画布访问、输入来源和扩展布局。当前使用 `game.canvas` 与引擎原生按钮，镜头投影同步塔位与命中区域。

  [ENGINE-NOTES.md](ENGINE-NOTES.md) items 1, 2 and 4–6 cover focus, transparency, canvas access, activation source and expanded layouts. The game uses `game.canvas`, native buttons and camera-projected plot targets.
- 第 3 条的静态底图缓存保留在平面图。第 7、8 条对应无音频宿主时继续运行，以及首波计时与可变数字分开显示。

  Item 3’s cached ground remains in the flat view. Items 7 and 8 cover running without an audio host and separating changing countdown digits from stable labels.

## 未完成 · Unfinished

- iPhone 双指捏合目前只验证了合成事件。暂无手柄操作。尚缺中端手机长局、系统读屏器和扬声器实听验收。

  iPhone pinch is covered only by synthetic events. Gamepad controls, long runs on mid-range phones, system screen-reader checks and listening tests on phone speakers remain outstanding.

## 目录结构 · Layout

| 路径 · Path | 内容 · Contents |
|---|---|
| `index.html`, `style.css`, `assets/canal-dusk.webp` | 页面入口、加载提示与为原作生成的雨夜题图 · Boot page, loading notice and original generated title illustration |
| `src/main.mjs`, `src/chart-input.mjs` | 对局、键位、按住预判和手势 · Match controller, keys, holds and gestures |
| `src/river/`, `src/chart.mjs` | 白鹭 3D 河岸、船只、相机、特效与战术标记 · Egret 3D banks, vessels, camera, effects and tactical overlays |
| `src/tower-hit.mjs`, `src/tower-insignia.mjs` | 塔身与铭牌点选、塔种图标 · Tower and badge hit testing, tower icons |
| `src/ground.mjs`, `src/view.mjs`, `src/combat-fx.mjs` | 平面图底图、精灵和战斗特效 · Cached 2D ground, sprites and combat effects |
| `src/native-*.mjs`, `src/engraving.mjs`, `src/art-cache.mjs` | 原生界面、布局和装饰缓存 · Native views, layout and ornament caching |
| `src/i18n.mjs`, `src/sim/locale/` | 双语界面、章节与事件 · Bilingual UI, chapters and incidents |
| `src/sound.mjs`, `src/saves.mjs` | 合成配乐、音效与存档迁移 · Synthesized score, effects and save migration |
| `src/sim/` | `campaign.mjs` 管战役，`maps.mjs` 管地图，`data.mjs` 和 `world.mjs` 管公用数值与战斗规则 · Campaign, maps, shared data and combat simulation |
| `tools/`, `test/` | 经典与战役平衡模拟、打包、Node 和浏览器测试、截图基线 · Balance simulations, bundling, Node and browser checks, screenshot baselines |
| `bundle/`, `vendor/` | 默认浏览器入口和白鹭副本 · Default browser build and engine copy |

## 引擎副本 · Engine copy

引擎副本取自 [Egret_rebuild](https://github.com/cnedwin/Egret_rebuild) 7.7.0，提交 `8bf75d8048779bd53515ecd39a01f39942d65e81`。以下命令在引擎仓库内生成副本。常规开发只需按上文还原 `engine-files.json` 中登记的文件。引擎入口、来源和授权见 [vendor/SOURCE.md](vendor/SOURCE.md)。

The copy uses [Egret_rebuild](https://github.com/cnedwin/Egret_rebuild) 7.7.0, commit `8bf75d8048779bd53515ecd39a01f39942d65e81`. The command below regenerates it from the engine repository. For routine development, hydrate the files listed in `engine-files.json` as shown above. See [vendor/SOURCE.md](vendor/SOURCE.md) for entries, provenance and licences.

```sh
node tools/vendor-game.mjs ../PortedGamesEgret/CanalWatch @egret/engine @egret/engine/play @egret/engine/kit @egret/engine/web/kit @egret/engine/ui @egret/engine/ui/semantics @egret/engine/ui/testing @egret/engine/web/semantics @egret/engine/web/audio @egret/engine/world3d @egret/engine/webgl2/world3d @egret/engine/display
```
