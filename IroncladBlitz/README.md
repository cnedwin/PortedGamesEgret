# 钢铁狂潮：重装战区 · Ironclad Blitz

## 简介 · Introduction

《钢铁狂潮：重装战区》是基于[白鹭引擎 7.7.0](https://github.com/cnedwin/Egret_rebuild)开发的立体坦克对战游戏。选择四款战车之一，在巷道中转向、布雷，借钢墙反弹炮弹或打穿砖墙保护基地。机库中的装甲、履带和主炮会跟随战车进入战场。[在线试玩](https://cnedwin.github.io/PortedGamesEgret/IroncladBlitz/)

Ironclad Blitz is a tank defense game built on [Egret Engine 7.7.0](https://github.com/cnedwin/Egret_rebuild). Pick one of four chassis, lay mines, bank shots off steel or punch a route through the masonry. The same articulated armor, tracks and guns appear on the lift and in combat. [Play online](https://cnedwin.github.io/PortedGamesEgret/IroncladBlitz/)

## 玩法与操作 · How to play

战役和双人守家中，保住地图下方的基地核心，歼灭全部来袭敌军。打穿砖墙开辟射界，借钢墙反弹炮弹，或等敌车靠近油桶时引爆油桶。跳弹靶场要求在弹药耗尽前炸掉所有油桶，双人对决则以击毁对手为胜。

In Campaign and 2P Co-op, defend the HQ at the bottom of the map and destroy every attacker. Cut firing lanes through brick, bank shells off steel or wait until a tank closes on a fuel drum before detonating it. In Trials, destroy every drum with the available ammunition. In a 2P Duel, destroy the other tank.

| 动作 · Action | 1P 键鼠 · 1P Keyboard & Mouse | 2P 同屏 · 2P Local | 1P 触屏 · 1P Touch |
|---|---|---|---|
| 底盘驾驶 · Drive Hull | `WASD`（单人亦可用方向键 · Arrows in 1P） | 方向键或 `IJKL` · Arrows or `IJKL` | 左侧虚拟摇杆 · Left virtual stick |
| 炮塔瞄准与主炮 · Aim & Fire | 鼠标瞄准，左键或 `Space` 开火 · Mouse aim, LMB or `Space` to fire | 随移动方向 + `U` / `Enter` / `Numpad1` | 自动瞄准或点目标锁定，按住「开火」连射 · Auto-aim or tap to lock, hold FIRE to repeat |
| 战术副武器 · Sub-Weapon | 右键 / `E` / 左 `Shift` · RMB / `E` / `L-Shift` | `O` / `Numpad2` | 右侧「副武」 · SUB |
| 过载必杀技 · Overdrive Ult | `Q`（充能满 100%） · `Q` at 100% charge | `P` / `Numpad3` | 「大招」金色边框亮起时可用 · ULT when the gold rim lights up |
| 暂停 / 返回 · Pause / Back | `Esc` | `Esc` | 右上角「暂停」 · Pause at top right |

手柄方向键控制单人驾驶，`A` 用于菜单确认，`B` 用于暂停或返回。武器操作见上表。 · On a gamepad, use the D-pad to drive in solo play, `A` to confirm in menus and `B` to pause or go back. Use the controls above for weapons.

车顶短条显示剩余装甲，白色残影标出刚受到的伤害。装甲降至 35% 时短条变红，蓝线表示护盾。青线预览直射路径，金线预览首次反弹。双发炮分开显示两条轨迹。拾取火力星会显示每发伤害、装填时间和破钢能力。

The bar above each player shows armor, with a pale trail for recent damage. It turns red at 35%. A blue line indicates a shield. Cyan sights show the direct path and gold marks the first bounce. Twin guns show separate paths. Stars report damage per shell, reload time and steel-breaking ability.

### 触屏集火 · Touch targeting

自动瞄准会跟踪最近的敌车或油桶。拖动左摇杆时，可用另一根手指直接点战场中的敌车、首领或油桶。目标出现黄色准星和血条，右侧「自动」变为「锁定」。点选只转动炮塔，点「开火」发射一轮，按住按装填节奏连射，松手停火。炮弹仍会被墙体阻挡。

点另一个目标即可转火。再次点当前目标或点战场空地可恢复自动瞄准。目标被摧毁、离开画面或己方一号战车重生时也会解除锁定。正对「铁砧号」时，锁定会优先跟踪尚存的副炮，散热核心打开后改瞄核心。

Auto-aim tracks the nearest enemy or fuel drum. While steering with the left stick, tap a tank, the boss or a drum **on the battlefield** with another finger. A yellow reticle and health bar mark the target, and AUTO changes to LOCK. Tapping a target only turns the turret. Tap FIRE for one volley, or hold it to fire as the gun reloads. Release to stop. Walls still block shells.

Tap another target to switch. Tap the same target again or tap empty ground to return to auto-aim. The lock also clears when the target is destroyed, leaves the screen or P1 respawns. Facing Anvil head-on, the turret tracks a surviving side gun and shifts to the furnace core when it opens.

### 战区勋章与重打 · Sector medals and replays

战役和双人守家共享 12 个战区的 36 枚勋章。机库战区名下列出本关挑战，战斗中触屏版在顶栏下方显示进度，宽屏键鼠版在右下方显示。每关通关获得一枚，奇数关守住基地无伤或偶数关不损失战车可再获一枚，完成指定战术可获第三枚。第一关可点选并引爆两个油桶，第十关需要在至少 10 米外命中三次。挑战失败不影响通关。

胜利后勋章才计入档案，可分次集齐。战报显示新获勋章和本关最快用时，选择「再战本关」可补缺，选择「下一战区」可继续推进。已经取得的勋章不会随战败丢失。旧档保留解锁进度和设置，新增的分关记录从空白开始。

Campaign and 2P Co-op share 36 medals across 12 sectors. Check the orders below the sector name in the hangar and track progress below the status bar on touch screens or at the bottom right of a wide desktop layout. Each clear earns a medal. Keep HQ untouched in odd sectors or lose no tanks in even sectors for the second. The third rewards a tactical objective, such as detonating two drums in Sector 1 or landing three hits from at least 10 metres in Sector 10. These challenges are optional.

Only victories bank medals. Earn them across separate wins and keep them through defeats. The report shows new medals and your sector best time. Choose Replay to fill a gap or Next Sector to advance. Existing profiles keep their unlocked sectors and settings, with an empty record for each sector.

### 四大出击战车 · Four Playable Hero Chassis

| 战车 · Chassis | 特色与武装 · Loadout & Role |
|---|---|
| 斗牛犬 · M4-Bulldog | 均衡跳弹主战：主炮支持 1~2 次墙壁几何反弹（跳弹命中享 1.25× 暴击），副武器部署战术感应地雷，大招开启「超频风暴」高速连射与护盾 · Balanced ricochet MBT with 1–2 wall bounces, proximity mines and Overclock Storm |
| 猛犸 · T90-Mammoth | 重甲攻城巨兽：双联高爆臼炮大范围轰塌掩体（升星后可直接粉碎钛钢防爆墙），副武器发动推土冲锋撞飞敌坦并碾碎砖墙，大招倾泻 5 枚集束重炮 · Siege heavy tank with steel-breaking twin mortar, bulldozer ram and cluster barrage |
| 幻影 · X7-Phantom | 霓虹磁轨游侠：超高速贯穿电浆磁轨炮可一发洞穿直线多台轻甲目标，副武器相位涡轮瞬移闪避，大招释放全屏 EMP 瘫痪敌军并召唤天基轨道雷击 · High-speed rail hunter with piercing plasma beam, phase dash and arena EMP + orbital lightning |
| 地狱獾 · Pyro-Badger | 烈焰工程战车：发射等离子凝固汽油弹留下持续灼烧熔岩火海，副武器投掷高爆遥控燃料桶制造连环殉爆，大招倾泻扇面饱和火箭雨 · Flame engineer creating burning napalm pools, volatile fuel barrels and a 7-rocket hellfire salvo |

## 引擎能力对照表 · Engine capabilities

| 引擎入口 / API · Entry / API | 在本游戏中的用途 · Use in this game | 文件 · File |
|---|---|---|
| `createCustomShader3D` · `objectSpace` | 超载时的能量箭纹随车体、炮塔各自转动，电磁干扰时纹路静止。 · Overdrive chevrons turn with each piece of armour and stop flowing under EMP. | [装甲 / Armour](src/view/tank-models.mjs) |
| `createWebGL2Renderer3D` / `createWebGPURenderer3D` | 默认 WebGL2 渲染 3D 机库与立体战场，地址栏加 `?backend=webgpu` 无缝切换至 WebGPU 3D 后端 · WebGL2 3D rendering by default, switching to WebGPU via `?backend=webgpu` | `src/view/scene3d.mjs` |
| `createWorld3DOverlay` | 在 3D 画布上方铺设透明高分 2D 战术叠加层，按 `expand` 安全区自适应排版并透传战场鼠标点击 · Transparent high-DPI 2D UI overlay above the 3D canvas with safe-area expansion and pointer pass-through | `src/main.mjs`, `src/screens.mjs` |
| `projectToViewport3D` | 把可选目标投影到触屏坐标，随战车移动更新准星和血条 · Project target positions into touch coordinates and keep the reticle and health bar over the selected hull | `src/ui/targeting.mjs` |
| `createGeometry3D`, `InstancedMesh3D` | 四种底盘、独立炮塔与逐节转动的履带，机库和战场按镜头距离分配细节 · Four chassis, independent turrets and linked treads with separate detail budgets for preview and combat | `src/view/armor.mjs`, `src/view/workshop.mjs` |
| `Texture3D`, `createStandardMaterial3D` | 固定种子的表面颗粒与顶点色区分钢板、地面和掩体 · Seeded grain and vertex colors distinguish armor, flooring and cover | `src/view/finishes.mjs`, `src/view/arena3d.mjs` |
| `createCustomShader3D`（GLSL + WGSL） | 战车装甲菲涅尔冷暖边缘高光、过载发光脉冲、受击瞬时闪白与树林潜行半透明迷彩 · Dual-language armor fragment hook for Fresnel rim light, overclock pulse, hit flash and stealth cloak | `src/view/tank-models.mjs` |
| `InstancedMesh3D` | 两批次绘制全图 1768 个可破坏砖钢微体素，并驱动 600+ 刚体弹跳碎砖、飞脱装甲片、火星、履带印与焦痕 · Two-batch destructible sub-block walls plus 600+ bouncing debris chunks, tread tracks and scorch marks | `src/view/arena3d.mjs`, `src/view/shatter-vfx.mjs` |
| `createTrail3D` + `createGpuParticles3D` | 飞行炮弹挂载加法混合曳光彩带；几何跳弹与殉爆瞬间迸发受重力地面反弹的 GPU 金属火花束 · Additive projectile tracer ribbons and floor-bouncing GPU metallic ricochet spark bursts | `src/view/shatter-vfx.mjs` |
| `createWater3D` | 霓虹兵工厂与要塞战壕中的动态波纹水面 · Animated water canals blocking hulls while letting shells streak overhead | `src/view/arena3d.mjs` |
| `createCustomPost3D` + `postProcess`（ACES + Bloom + SSAO + FXAA） | 双后端球形空气折射冲击波环、爆炸径向色差撕裂、时空怀表冰蓝凝滞调色与四级 HDR 泛光 · Dual-backend spherical shockwave UV refraction, radial chromatic aberration, Chrono Stasis grading and 4-level HDR bloom | `src/view/post-fx.mjs` |
| `prepareGeometries`, `preparePrograms`, `createDynamicResolution3D` | 预备车体、隐蔽装甲、履带和掩体材质，自动调整渲染倍率 · Prepare body, cloaked armor, tread and cover variants and adjust resolution dynamically | `src/view/scene3d.mjs` |
| `createPointLight3D` + `renderer.tiledLights` | 开启屏幕分块多光源，让飞行曳光弹、爆炸火球、能量基地与首领敞开熔炉核心同时实时照亮战场 · Screen-tiled dynamic point lights on flying shells, blasts, power-ups, HQ core and Boss furnace vents | `src/view/scene3d.mjs`, `src/view/shatter-vfx.mjs` |
| `createBrowserAudio` + `encodeWav` | 实时合成 32 kHz 立体声工业铜管战斗曲、首领战配乐，以及主炮、磁轨炮、清脆金属跳弹声与砖墙崩解音效 · Procedural 32 kHz stereo industrial-brass scores and cannon/railgun/ricochet/shatter foley | `src/audio/sound.mjs` |
| `createSaveStore` + `shapeOf` + `createUiSemantics` | 版本化存档校验（战役解锁、首领击破、最高战功与画质语言设置）及无障碍 DOM 语义树同步 · Schema-validated persistent progress/settings and screen-reader DOM semantics projection | `src/saves.mjs`, `src/main.mjs`, `src/ui/kit.mjs` |

## 已验证 · Verified

- PC 与 Fold7 浏览器自动操作通关12 个战区，包括首领和进度重载。 · The PC and Fold7 campaign checks covered twelve sectors including the boss and a save reload.
- `node --test test/*.test.mjs` 检查确定性模拟、指令协议、掩体破坏、跳弹、首领弱点、存档恢复、双语文本和引擎入口。 · Checks deterministic simulation, command packets, wall damage, ricochets, boss weak points, save recovery, bilingual text and engine imports.
- `test/campaign.test.mjs` 用固定种子的盟军机器人验证战役通关和勋章可达性，另测旧档补全、重复挑战、连杀时限、首领瞄准和自爆车碰撞。 · Uses a seeded allied bot to check campaign clears and medal eligibility. Separate checks cover older saves, replays, timed kills, boss aim and carrier collisions.
- `node test/targeting.mjs` 在竖屏和横屏中点选实际投影的敌车，检查锁定、取消、转回自动、移动连射和松手停火。结算与重打使用预设胜利局面。 · Taps projected enemy hulls in portrait and landscape to check lock, cancellation, auto-aim recovery and firing on the move. A staged victory exercises saving and replay.
- `test/audio.test.mjs` 检查音效和配乐循环。`node test/audio-browser.mjs` 在浏览器离线混音中检查后台合成、回退路径、暂停音量和重复播放。 · Checks effect envelopes and music loops. The browser test uses offline mixing to check worker and fallback rendering, pause levels and repeated playback.
- `node vendor/egret.mjs check --strict` 核验游戏与引擎入口。 · Validate source and engine imports.
- `node test/controls.mjs` 验证选车、触屏自动瞄准、移动连射、松手、取消、暂停和鼠标瞄准。 · Checks vehicle selection, automatic targeting on touch, firing on the move, release, cancellation, pause and mouse aim.
- `node test/defeat.mjs` 检查浏览器工具栏变化时的双指连射、战败重试、返回机库和最后一击特效。开火键上的短条显示装填进度。 · Tests two-finger fire, retry, return to hangar and last-hit effects while browser bars shift. A strip on FIRE shows reload progress.
- `node test/accept.mjs` 对比机库、设置和首战，验证移动、开火、存读与坏档隔离。结算用测试局面触发。 · Checks cover driving, weapons, a staged victory, saves and damaged data.

- [7.5.0 本地回归](QUALITY.md)已核对首战画面、英文载入、重试和语义名称。 · The 7.5.0 pass checked combat visuals, English startup, retry and accessible names.

## 已知问题 · Known issues

- 尚未验证 iOS Safari、中端手机持续运行、实体手柄和手机外放听感。 · iOS Safari, sustained use on mid-range devices, physical gamepads and phone speaker listening remain untested.

## 已解决 · Solved

启动程序和图形准备分别显示进度。程序请求无响应时可选择继续等待、重试或换用源码。图形准备耗时较长才提供「兼容启动」或 `?compat=1`，本次使用低画质 WebGL2 并跳过可选预热，不写入画质设置。仍需浏览器支持 WebGL2。

Program loading and graphics preparation have separate progress stages. A stalled program offers wait, retry and source options. Slow graphics setup offers Compatibility mode (`?compat=1`), which uses low WebGL2 settings and skips optional warmup without changing the saved preset. WebGL2 is still required.

- 自爆车撞上玩家后曾在每一帧重复引爆。现在碰撞会销毁该车，每辆只引爆一次。 · A demolition carrier used to explode every frame while in contact. Contact now destroys the carrier in a single blast.

- 相邻 1m×1m 微体素子块在射线碰撞外扩半径（`pad`）时若保留内部共享接缝法线，斜射炮弹会在平整钢墙接缝处误触发反向跳弹；已在 `src/sim/destructible.mjs` 的 `traceRayVsGrid` 中检测邻接实心子块并剔除内缝面，使任意长度平墙反射与激光预瞄线达到亚毫米级一致 · Suppressed internal shared sub-block faces during padded ray-vs-AABB tests in `src/sim/destructible.mjs` so oblique bank shots never bounce off hidden seams on flat walls.
- 逐格创建默认参数 `createWater3D()` 会为每个 2m 水渠地块分配 96×96 网格与独立 512×512 平面反射渲染目标；改为 `segments: 10, reflectionSize: 0`（见 `ENGINE-NOTES.md` 第 2 条）后保留波纹法线高光且消除多余反射通道开销 · Tuned per-tile `createWater3D` to `segments: 10, reflectionSize: 0` (`ENGINE-NOTES.md` #2) to avoid per-tile reflection render targets on canal maps.
- 存档写入被拒时 `save.update` 返回布尔值 `false`（见 `ENGINE-NOTES.md` 第 1 条），界面据此给出会话级降级提示 · Handled boolean `false` from `save.update` (`ENGINE-NOTES.md` #1) with a non-blocking session notice.

## 未完成 · Unfinished

- 实时在线联机房间：确定性帧指令协议（`TankFrameCommand`、`encodeCommandPacket`、`createRemoteTransportSlot` 与 `computeStateChecksum`）已在 `src/sim/protocol.mjs` 就绪并通过单测，后续可对接 `@egret/egs-client` 实现跨设备在线合作与对战 · Online multiplayer room matchmaking: deterministic lockstep command packets, transport slots and state checksums are ready in `src/sim/protocol.mjs` for future `@egret/egs-client` integration.

## 目录结构 · Layout

| 路径 · Path | 内容 · Contents |
|---|---|
| `index.html`, `style.css` | 页面入口、完整引擎 import map、全屏 `#world` 3D 画布容器 · Page shell, import map and full-window 3D canvas host |
| `src/main.mjs` | 组装 `World3D`、`createWorld3DOverlay`、存档、声音、无障碍语义树与输入循环 · Main entry wiring World3D, 2D overlay, save store, audio, semantics and input loop |
| `src/sim/world.mjs`, `src/sim/destructible.mjs` | 确定性 3D 坦克物理、弹簧悬挂、无缝跳弹射线、2×2×2 微体素破坏、道具与胜负结算 · Deterministic tank simulation, spring suspension, wall ricochets, 2×2×2 sub-block destruction and rules |
| `src/sim/ai.mjs`, `src/sim/catalog.mjs`, `src/sim/stages.mjs` | 跳弹反解战术 AI、陆地巡洋舰多部位首领决策、四大战车数值与 12 战役 + 3 靶场 + 对决蓝图 · Tactical bank-shot AI, Boss controller, chassis catalog and stage blueprints |
| `src/view/scene3d.mjs`, `src/view/hangar.mjs`, `src/view/tank-models.mjs` | 机库、镜头、战车悬挂、分件装甲、首领与履带 · Hangar, camera, suspension, armor, boss and track motion |
| `src/view/scene3d.mjs`, `src/view/tank-models.mjs` | 3D 机库展示台与俯仰动态战斗相机、SDF 倒角战车与首领模型、双语菲涅尔装甲着色器 · World3D scene/camera manager, SDF bevelled tank & boss rigs, dual GLSL/WGSL armor shader |
| `src/view/arena3d.mjs`, `src/view/shatter-vfx.mjs`, `src/view/post-fx.mjs` | 实例化微体素地形、水面、激光跳弹线、刚体飞溅碎块、曳光尾迹、GPU 火花与空气折射冲击波后处理 · Instanced sub-block arena, water, laser sight, bouncing debris, trails, GPU sparks and shockwave post-FX |
| `src/screens.mjs`, `src/ui/kit.mjs`, `src/i18n.mjs` | 机库标题、设置、战斗 HUD、触屏摇杆、结算页与中英双语词表 · Overlay UI screens, keyboard/screen-reader widgets and bilingual word table |
| `src/ui/targeting.mjs`, `src/ui/mission.mjs`, `src/sim/campaign.mjs` | 触屏选敌、锁定瞄准、战区挑战计数、勋章与战报 · Target selection, aim tracking, sector objectives, medals and reports |
| `src/saves.mjs`, `src/audio/sound.mjs` | `shapeOf` 版本化存档与 32 kHz 立体声工业进行曲与合成音效 · Versioned save store and procedural stereo synthesizer |
| `test/*.test.mjs`, `test/accept.mjs`, `test/baseline/` | Node 规则/协议/存档/词表测试与 Playwright 无头浏览器验收及截图基线 · Node unit tests, Playwright acceptance walk and screenshot baselines |
| `vendor/` | 从共享快照还原的白鹭 7.7.0 与指南工具 · Egret 7.7.0 and its CLI guide restored from the shared snapshot |

## 引擎副本 · Engine copy

在仓库根目录运行以下命令，从共享快照还原本地引擎。 · Run this at the repository root to restore the local engine from the shared snapshot.

```sh
node tools/engine-files.mjs hydrate --game IroncladBlitz
```

引擎副本取自 [Egret_rebuild](https://github.com/cnedwin/Egret_rebuild) 提交 `8bf75d8048779bd53515ecd39a01f39942d65e81`，由引擎仓库的 `tools/vendor-game.mjs` 复制，详见 [vendor/SOURCE.md](vendor/SOURCE.md)。

The engine copy is from [Egret_rebuild](https://github.com/cnedwin/Egret_rebuild) commit `8bf75d8048779bd53515ecd39a01f39942d65e81`, generated by `tools/vendor-game.mjs`; see [vendor/SOURCE.md](vendor/SOURCE.md).

```sh
node tools/vendor-game.mjs ../PortedGamesEgret/IroncladBlitz @egret/engine @egret/engine/world3d @egret/engine/webgl2/world3d @egret/engine/webgpu/world3d @egret/engine/ui @egret/engine/ui/semantics @egret/engine/ui/testing @egret/engine/web/semantics @egret/engine/kit @egret/engine/web/kit @egret/engine/web/game @egret/engine/audio @egret/engine/web/audio @egret/engine/bitmapfont @egret/engine/web/gestures @egret/engine/web/hover @egret/engine/input/gamepad @egret/engine/web/gamepad @egret/engine/text @egret/engine/web/text @egret/engine/display
```

### 启动包 · Startup bundle

发布页通过 [index.html](index.html) 加载带内容版本号的主包。回环地址默认直接加载源码，`?bundle=1` 预览发布包，`?source=1` 强制走源码。加载失败时可在原地址重试。[声音模块](src/audio/sound.mjs) 先准备即时反馈，在后台合成其余音效与配乐，无法创建 Worker 时分步执行。

[index.html](index.html) loads a versioned bundle on deployed sites. Loopback hosts use source modules by default. Use `?bundle=1` to preview the release or `?source=1` to force source modules. Retry retains the URL. [Audio](src/audio/sound.mjs) prepares immediate cues first, then renders the remaining sounds and score in a worker with a cooperative fallback.

源码或引擎副本更新后，在仓库根目录使用 esbuild 0.28.2 重新生成两个游戏的启动包。可用 `ESBUILD_MODULE` 指向本机已安装的 esbuild 包目录。校验只需要 Node。 · After a source or engine update, rebuild both launch bundles at the repository root with esbuild 0.28.2. Set `ESBUILD_MODULE` to an installed esbuild package directory if needed. Verification requires only Node.

```sh
node tools/blitz-bundle.mjs
node --test tools/blitz-bundle.test.mjs
node tools/test-blitz-retry.mjs
```

### 峡谷前哨站 · First-sector bank shot

默认车在出生点向左上方瞄准侧巷最左侧的铆钉钢墙，金色折线穿过危险符号时开炮。无法反射的车辆可以驶到墙后沿纵向车道直射。每局首次瞄准可反射钢面时，折角会额外亮起圆环并短显提示，原勋章条件不变。

From spawn aim up and left at the riveted wall beside the alley. Fire when the gold ray touches the hazard lid. Other tanks can drive around and shoot up the lane. A brief ring introduces the first steel bounce of the round.
