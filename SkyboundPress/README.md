# 云上活字局 · Skybound Press

## 简介 · Introduction

小墨狸要替人间的书页找回遗失的字。每次落脚都压下一块梨木活字，在云海上印出纸桥。穿过两道「山」「风」分岔，带着三枚可选字印抵达卷末。三卷十二关，每关藏着三句金字。

Skybound Press is an original 3D jumping game built with [Egret Rebuild](https://github.com/cnedwin/Egret_rebuild). Set type with each landing, choose a path twice and return a short letter to the reader.

本地运行时，在本目录执行 `python3 -m http.server 55178 --bind 127.0.0.1`，打开 [本地试玩](http://127.0.0.1:55178/)。如从仓库新检出，先在仓库根目录运行 `node tools/engine-files.mjs hydrate --game SkyboundPress`。[在线试玩](https://cnedwin.github.io/PortedGamesEgret/SkyboundPress/) · [在线展示站](https://cnedwin.github.io/PortedGamesEgret/)

## 玩法与操作 · How to play

| 操作 | 键盘 | 手柄映射 |
|---|---|---|
| 选卷、开版 | 方向键，Enter 或空格 | 方向键、A |
| 跑动、侧移 | WASD 或方向键 | 左摇杆、方向键 |
| 跳跃 | 点空格小跳，长按跳远 | A |
| 墨翼 | 有墨翼时，空中松开再按空格 | 空中再按 A |
| 慢走 | Shift | 左肩键 |
| 回最近印台 | R | X |
| 暂停、返回 | Esc | B 或 Start |

The first two boards form a safe runway. Hold W, jump near the brass lip and steer in the air. The mountain route has wider steps. Wind gives a short glide and more speed. Centre landings build a chain. Collect three seals for a complete letter. R keeps the clock running. Choose Retry while paused to start with a clean clock.

首关《雨霁开版》有 35 处能一口气跑过的接缝、29 处需要起跳的空隙。贴着地面的弧线引向侧边，升到空中的墨珠提示跳跃。沿线有 94 个收集位置，每六颗墨珠换来 2.7 秒疾行。分岔左右两列的墨珠共享进度。撞砚台会短暂减速并断掉连印，可以绕过或跃过。落地后马上就能调整方向。

The first page has 94 pickup slots. Follow the low line to dodge inkstones and the high arc to jump. A group of six grants a 2.7-second burst. Both paths offer the same collectible slots.

首关可提前按跳，离台也有很短的补跳窗口。每隔一段有朱印存档，退出后从卷首「续印」恢复。开启自动前进时，按住后退可停步。触屏用左下摇杆移动，右下按住跳远。空中松开再点一次，消耗一枚墨翼。设置可以调节音乐、音效、残影、自动前进、舒适镜头、减弱动效和语言。

### 跃砚集字 · Ink wings

首关第一座砚台上方是金色的「春」。左移到字下，距砚台约三分之一块字台时起跳，按住跳跃穿过它。接下来找「雨」「落」。每句三个字，漏掉一个还能在下一句重试。三句最多攒三枚墨翼，每次腾空只能用一枚。接近落地时提前按跳会保留给下一次起跳。回到印台或续印会保留已拾的字和剩余墨翼，重玩从头计算。选卷页左上角的金点记录单次集齐的最多句数。

Aim for the gold type above each inkstone. Hold jump as you approach it. Finish a line of three characters to earn one wing. Release and press jump again in midair to spend it. You can bank three wings and use one per flight. Checkpoints keep both the collected letters and unused wings. The three red seals remain a separate challenge.

## 引擎能力对照表 · Engine capabilities

| 入口 · API | 用途 · Use | 文件 · File |
|---|---|---|
| `startWorld3DLoop`, `clock.pause` (7.6) | 后台和图形上下文丢失期间暂停世界时钟。画面恢复后仍可从暂停菜单继续。 · A hidden tab or lost graphics context suspends the world clock. When the scene returns, the player resumes from the pause menu. | `src/flight-clock.mjs`, `src/main.mjs` |
| `createSurfaceMaterial3D` · `space: 'object'` (7.4) | 浮印的金属刻纹随印面摆动，沿用字盘的彩绘与法线贴图 · Engraving rocks with each floating seal and reuses the tray’s colour and normal maps. | `src/press.mjs` |
| `prepareTextures` (7.5) | 菜单绘制前预热已解码的题签和印章，空间不足时按需上传，缺图沿用矢量替代 · The menu prepares decoded title and seal textures before drawing. A full cache permits on-demand uploads. Missing signs keep their vector fallback. | `src/ui/press-ui.mjs` |
| `createWorld3DView`, `createWebGL2Renderer3D` | 透视相机、光照与帧循环 | `src/main.mjs`, `src/world.mjs` |
| `Skeleton3D`, `Bone3D`, `SkinnedMesh3D` | 小墨狸的跑跳与骨骼残影 | `src/fox.mjs`, `src/fox/surface.mjs` |
| `InstancedMesh3D` | 活字、折页、砚台、墨珠和纸屑合批 | `src/press.mjs`, `src/press/fold.mjs`, `src/trail.mjs` |
| `createWorld3DOverlay`, `createActionControl`, `createBitmapText` | 卷首、关卡、设置、连印与结算 | `src/ui/press-ui.mjs`, `src/ui/folios.mjs`, `src/ui/running.mjs` |
| `createGamepadInput` | 按键边沿及摇杆输入 | `src/input.mjs` |
| `createBrowserAudio`, `encodeWav` | 三卷音序、落地与拾取提示 | `src/audio/score.mjs`, `src/audio/sound.mjs`, `src/audio/arrangement.mjs`, `src/audio/instruments.mjs` |
| `createSaveStore`, `shapeOf` | 记录、分卷进度、设置与断点续印 | `src/saves.mjs` |

## 已验证 · Verified

- `node --test test/*.test.mjs` 覆盖 12 关的山风双路、计时、印记、模型、资源、中英文字表和存档。首关使用相同输入带回放 30、60、120 Hz 显示节奏。
- `node test/accept.mjs` 走正式入口，检查卷首和第一跳图像、焦点、暂停与恢复、切换语言、重试和选卷。需在仓库根安装 Playwright 与 Chromium。
- Edge PC 和 iPhone 15 Pro Max Safari 均已从开版跑完首关山、风两路，验证拾字、展翼和结算。iPhone 山路后半平均从 26.41 提至 32.33 FPS，仍有个别时段低于 30 FPS。详情见 [QUALITY.md](QUALITY.md)。

## 已知问题 · Known issues

- 7.5.0 独显复查 / Hardware follow-up — [**L1**](QUALITY.md)。

同一视口下的自动路线已测，第一次游玩时是否能凭画面掌握起跳点仍需玩家反馈。后续十一关的通过性来自模拟测试。Physical controllers and live runs through the later courses still need playtesting.

## 已解决 · Solved

发布版将启动模块打成单个版本化文件。卷首或朱印图片失败后各重试一次，仍失败时用游戏文字和图形代替。音乐和残影准备不阻塞卷首。本地默认走源码，`?bundle=1` 测试发布包，`?source=1` 切回源码。使用 esbuild 0.28.2 在本目录运行 `node tools/bundle.mjs` 重新生成，`node tools/bundle.mjs --check` 离线检查输入指纹、许可和成品。

Published builds use one versioned entry. The title and seal retry once each, then fall back to game text and shapes. Audio and ghost preparation no longer block the title. Local development uses source modules by default. Use `?bundle=1` for the release or `?source=1` for source. Rebuild here with esbuild 0.28.2 and `node tools/bundle.mjs`. Run `node tools/bundle.mjs --check` to check inputs, notices and output offline.

分岔存档点移到合流后的共用平台。旧版成绩与新版计时分开，保留字印并隔离旧路线残影。延长风线落点，修复连跳越过平台的问题。修正铜印与爪子的连接、标题处折桥遮挡和选卷焦点。残影共享几何与贴图，进入路线前准备透明材质，避免首次分岔重新建模。

高密度触屏复用现有模型预填深度，减少被遮挡材质的运算。横屏把计时和进度移至窄幅白鹭图层，保留原采样密度。

## 未完成 · Unfinished

各卷的大机关、纸张和披风解锁、实体手柄与手机操作仍待后续完善。Chapter set pieces and cosmetic rewards remain in development.

## 目录结构 · Layout

- `src/sim/` 固定步长规则，`test/pilot.mjs` 仅供测试读状态走路线。
- `src/world/`、`src/press/`、`src/fox/` 为运行时程序模型，资产索引见 [docs/ART.md](docs/ART.md)。
- `src/ui/`、`src/audio/` 为白鹭控件与音频。网页只承载画布和启动状态。
- `assets/press/` 是标题与朱印，`test/baseline/` 是验收图，不在游戏运行时加载。

## 引擎副本 · Engine copy

引擎副本取自 [Egret_rebuild](https://github.com/cnedwin/Egret_rebuild) 7.7.0，提交 `8bf75d8048779bd53515ecd39a01f39942d65e81`。引擎仓库的 `tools/vendor-game.mjs` 按 [vendor/SOURCE.md](vendor/SOURCE.md) 中列出的入口生成副本，`node tools/engine-files.mjs record SkyboundPress` 登记了 821 个文件。入口映射以 `vendor/importmap.json` 为准。最初的副本取自 main 提交 `bbcaff3a`。

The engine copy comes from [Egret_rebuild](https://github.com/cnedwin/Egret_rebuild) 7.7.0, commit `8bf75d8048779bd53515ecd39a01f39942d65e81`. The engine's `tools/vendor-game.mjs` generated the entries listed in [vendor/SOURCE.md](vendor/SOURCE.md), and `node tools/engine-files.mjs record SkyboundPress` registered 821 files. `vendor/importmap.json` is the entry map. The first copy came from main commit `bbcaff3a`.
