# 天穹轰炸：奥术铁砧 · Skyforge Blitz

## 简介 · Introduction

《天穹轰炸：奥术铁砧》是基于[白鹭引擎 7.7.0](https://github.com/cnedwin/Egret_rebuild)开发的立体弹道对战游戏。观察风向，带四位炮手越过飞艇船坞和熔炉塔。可以直接瞄准敌人，也能用一枚炮弹挖掉他脚下的浮岛。[在线试玩](https://cnedwin.github.io/PortedGamesEgret/SkyforgeBlitz/)

Skyforge Blitz is a turn-based artillery game built on [Egret Engine 7.7.0](https://github.com/cnedwin/Egret_rebuild). Read the wind and aim across the airship docks or the furnace tower. Land a direct hit or carve out the ground beneath an opponent. [Play online](https://cnedwin.github.io/PortedGamesEgret/SkyforgeBlitz/)

## 玩法与操作 · How to play

顶栏实底是当前炮手，空框预告他下次插入的位置。发射和跳过分别标出延迟与预计第几位再次行动，按住道具或聚焦跳过可试算。跳过会退掉未发射弹药的延迟，移动和已生效支援的耗时保留。预测假定其他人按基础延迟行动。

The filled badge is the current gunner. The open frame marks their next slot. Hold a mod or focus Pass to preview the cost and rank, assuming ordinary turns by other units. Passing waives unloaded ammo delay but still costs time for movement and immediate support.

### 模式与出击 · Choosing a battle

- **浮空远征战役 · Sky Campaign** — 从飞艇船坞打到熔炉塔。选主炮手和搭档，切换到对方已选的英雄会交换位置。第四、五关有一名敌人带盾驻守中央，护盾持续到他开始行动。 · Pick a captain and wingmate for six stages from the docks to the forge. Picking the other gunner swaps seats. In stages four and five the central defender starts shielded until their first turn.
- **巨兽首领突袭 · Boss Raid** — 先打碎背炮能削减弹幕。巨龙蓄力时瞄准炉心，看顶栏还要打出多少伤害才能打断吐息。 · Destroy the dorsal battery to thin the barrage. When the core opens, watch the damage remaining to interrupt the breath attack.
- **战术对决 · Tactical AI Duel** — 任选战场，挑战三档 AI，支持单挑和双人编队。 · Pick an arena, one of three AI levels and a solo or paired crew.
- **双人同屏 · Pass & Play** — 换边时把设备交给对手，轻触战场继续。 · Pass the device when the turn changes sides. Tap the field to continue.
- **神射靶场 · Trick-Shot Range** — 在固定风力和弹药限制下练习越障、引爆火药桶和跃迁。 · Practise high arcs, keg chains and teleports with fixed wind and a shot budget.

### 瞄准与开火 · Aiming and firing

| 操作 · Input | 做法 · How it works |
|---|---|
| 拉弓 · Pull back | 在战场空白处反向拖动，向左下拉会向右上射。读出角度、力度和风偏弧线，松手发射。 · Pull down and left on open ground to shoot up and right. Read the angle, power and initial arc, then release to fire. |
| 定力 · Set power | 点按或滑动力度条，松手只保留预览。本回合轻触开火键按锁定力度发射。按住超过 0.32 秒则从该值继续蓄力，松手发射。 · Tap or drag the gauge to set power for this turn. Releasing the gauge only previews. Tap Fire to shoot at that power, or hold for more than 0.32 seconds to resume charging and release to shoot. |
| 蓄力 · Charge | 未锁定力度时，按住开火键或 `Space` 从 6% 开始蓄力，2.35 秒达到 100% 后保持，松手发射。取消触控不会发射。金色三角标出该炮手的上次力度。 · Without a preset, hold Fire or `Space` to charge from 6% to 100% in 2.35 seconds. Full power holds until release. A cancelled contact never fires. The gold marker recalls that gunner’s last power. |
| 走位与调角 · Move and elevate | 左下按钮点按微调、按住连续移动或调角。每次轻点改变 1°，仰角受坡度限制。滚轮或双指捏合缩放。 · Tap the arrows to move or change elevation by one degree within the slope limits. Hold to repeat. Pinch or use the wheel to zoom. |
| 键盘 · Keyboard | `A/D` 或 `←/→` 移动，`W/S` 或 `↑/↓` 调角，`[` 和 `]` 微调力度，`Enter` 按预览发射，`Esc` 返回。 · Move with `A/D` or `←/→`, aim with `W/S` or `↑/↓`, trim power with `[` and `]`, fire the preview with `Enter` and return with `Esc`. |
| 手柄 · Gamepad | 方向键走位、调角，`A` 确认或按预览发射，`B` 返回。 · Use directional controls to walk and aim, `A` to confirm or fire the preview and `B` to go back. |

### 战术与勋章 · Tactics and badges

单发直接撞上敌人或巨龙部件，就能让存活的搭档满怒。单独作战时为自己充满怒气。可以叠加过载。溅射、连发、三叉戟和必杀无法触发。满怒后选择必杀，再瞄准开火。

A direct single shot against an enemy or dragon part fills your living partner’s POW, or your own when alone. Overcharge qualifies. Splash, volleys, Trident and POW shots do not. Arm POW when ready, then aim and fire.

- `1 / 2` 连发加一或加二，`3` 三叉戟，`4` 过载。连发叠加三叉戟时，首波瞄准，第二波打近，第三波打远，适合削掉大块落脚点。查看上方行动顺序再决定是否叠加。 · `1 / 2` add one or two waves, `3` arms Trident and `4` adds Overcharge. With Trident the first wave follows your aim, the next lands short and the third reaches farther. Use the spread to remove footing. Check the turn order before stacking.
- `F` 跃迁，`Q` 护盾，`E` 急救，`R` 必杀。护盾减伤一半，抵消八成击退，满血时不能浪费急救。 · `F` Blink, `Q` Shield, `E` Medkit, `R` POW. A shield halves damage and cuts knockback by 80%. Medkits are unavailable at full health.

每关达成下列战术并取胜，当前主炮手获得一枚勋章。四名主炮手共可收集 24 枚。星级独立计算。结算可重试、换阵容或继续下一关，选关页保留最少出击轮数和对应阵容。

Complete the feat and win to earn the badge for the selected captain. Four captains can collect 24 badges independently of star ratings. Retry, change the crew or advance after a win. Stage selection shows the fewest salvos and the crew that set the record.

| 关卡 · Stage | 战术 · Feat |
|---|---|
| 1 · 神射手 · Sharpshooter | 单发直击敌人。 · Land a direct single shot. |
| 2 · 借火 · Fuse | 引爆火药桶炸伤敌人。 · Damage a foe with a keg blast. |
| 3 · 穿云 · Skyfall | 以至少 60° 的仰角单发直击。 · Land a direct single shot at 60° or higher. |
| 4 · 断崖 · Landslide | 让敌人坠渊。 · Send an enemy over the edge. |
| 5 · 接力 · Relay | 单发直击充满搭档怒气，再让搭档用必杀命中敌人。 · Prime a partner with a direct single, then hit a foe with that partner’s POW. |
| 6 · 拆龙 · Disarm | 摧毁巨龙背部重炮。 · Destroy the dorsal turrets. |

回合指令、状态摘要与本地回放接口见 `src/sim/protocol.mjs`。 · See `src/sim/protocol.mjs` for turn commands, checksums and the local replay interface.

## 引擎能力对照表 · Engine capabilities

| 引擎入口 / API · Entry / API | 在本游戏中的用途 · Use in this game | 文件 · File |
|---|---|---|
| `observeDisplay` (7.6) | 瞄准区或开火键离开舞台时取消蓄力，防止恢复后松手误射。 · Taking the aiming surface or fire button off stage cancels a charge so a late release cannot fire it. | `src/ui/aim-interruption.mjs` |
| 7.4 · `createCustomShader3D({objectSpace:true})` | 相位盾的上升折纹随炮手移动，减弱动效时停住，护盾失效后消失。开战预热沿用同一球面和材质。 · The shield’s chevrons travel with the pilot, freeze with reduced motion and disappear when protection ends. Match warm-up reuses the same sphere and material. | `src/view/pilot3d.mjs`, `src/view/world-view.mjs` |
| 7.5 · `Graphics.beginRadialGradientFill`, `smoothing` | 血条旁的盾徽复用道具图案，重复色标分开暗底与亮边。 · The badge beside the health bar repeats the support icon. A pair of stops at the same radius separates the dark inset from its cyan rim. | `src/screens.mjs`, `src/ui/emblems.mjs` |
| `@egret/engine/webgl2/world3d` (`createWebGL2Renderer3D`, `isSoftwareRendered3D`) | 默认 WebGL2 ACES 色调映射 3D 渲染器、级联平行光阴影与软件渲染自适应降级 | `src/main.mjs` |
| `@egret/engine/webgpu/world3d` (`createWebGPURenderer3D`) | 通过 `?backend=webgpu` 无缝切换至原生 WebGPU 3D 渲染后端，共享同一套 GLSL/WGSL 着色逻辑 | `src/main.mjs` |
| `createWorld3DOverlay` | 横竖屏共用按需绘制的界面，转屏保留当前角色、对局和弹坑 · One on-demand overlay retains the loadout, match and craters across rotations. | `src/main.mjs` |
| `@egret/engine/webgl2/world3d` (`createCustomPost3D`, `postProcess`) | 多级 HDR 泛光 + 自定义 GLSL/WGSL 屏幕空间爆炸空气折射冲击波环、径向色差撕裂与黑洞引力透镜扭曲 | `src/view/post-fx.mjs` |
| `Geometry3D`, `Attribute3D`, `createCustomShader3D` | 距离场挤出的岩层表面附着碎石、藤蔓和机械构件，弹坑边缘随回合冷却 · Carved cliffs with attached scenery and cooling crater rims | `src/view/terrain-mesh3d.mjs` |
| `Object3D`, `Mesh3D`, `createStandardMaterial3D` | 手工分件、关节动画与顶点色。炮口随角度转动，巨龙头部、背炮、炉心各自响应 · Articulated gunners and independent dragon hit zones | `src/view/pilot3d.mjs`, `src/view/heroes3d.mjs`, `src/view/atelier3d.mjs` |
| `@egret/engine/world3d` (`createTrail3D`, `createGpuParticles3D`, `InstancedMesh3D`) | 炮弹三轨双螺旋霓虹彩焰尾迹、全场随风奥术微粒、受光体积烟云与碰撞 SDF 地形真实弹跳的 3D 碎石 | `src/view/vfx-particles.mjs` |
| `@egret/engine/world3d` (`createWater3D`, `projectToViewport3D`) | 雷暴水晶群岛底部的动态波浪反射风暴海，以及 3D 英雄坐标到 2D 悬浮血条/仰角量角器的精准投影 | `src/view/scenery3d.mjs` |
| `@egret/engine/world3d` (`prepareGeometries`, `preparePrograms`) | 对局挂载时预上传全部岛屿区块与特效网格并预编译着色变体，减少首次开火时的同步准备 | `src/view/world-view.mjs` |
| `@egret/engine/bitmapfont` (`parseBitmapFont`, `createBitmapText`) | 启动时一次性生成粗黑描边战斗位图字集，零重栅格化开销实时刷新度数、力度百分比与暴击伤害飘字 | `src/ui/combat-font.mjs` |
| `@egret/engine/web/gestures` (`createGestures`) | 识别战场单指/鼠标反向拉弓拖拽发射手势、侦察平移与双指捏合镜头缩放 | `src/screens.mjs` |
| `@egret/engine/ui` & `@egret/engine/ui/semantics` & `@egret/engine/web/semantics` | 原生按钮、开关、单选组、力度滑条、键盘焦点环与无障碍语义树 · Buttons, switches, crew selection, range input, focus and semantics | `src/ui/kit.mjs`, `src/screens.mjs` |
| `@egret/engine/kit` (`createSaveStore`, `shapeOf`, `createInputActions`, `encodeWav`) | 版本化星章与生涯存档结构校验、键鼠手柄统一轴向映射，以及双声道立体声 WAV 内存编码 | `src/saves.mjs` |
| `@egret/engine/web/audio` (`createBrowserAudio`) | 音乐与音效分轨混音，蓄力分档提示、精准直击和巨龙预警 · Music and effects buses, charge steps, direct hits and boss warnings | `src/audio/sound.mjs` |

## 已验证 · Verified

- 白鹭 7.5.0 · 模型与盾徽测试 5/5 通过。在 Windows 无头 Chromium 156 的 WebGL2 软件渲染中单独绘制炮手，分别改变波纹相位和移除护盾，两次回读均见像素变化，未报告 GL 错误。此轮未取得 WebGPU 适配器。 · All five model and badge tests passed. An isolated pilot draw in headless Chromium 156 on Windows with WebGL2 and SwiftShader showed distinct pixel changes when advancing the wave and removing the shield, with no GL errors. No WebGPU adapter was available in this run.

- PC 与 Fold7 浏览器自动操作通关6 关，包括机械巨龙、伙伴接力与重载后保留的 18 星。 · The PC and Fold7 campaign checks covered six stages, including the dragon. Fold7 also verified partner strikes and reloading all 18 stars.
- `node test/audio-browser.mjs` 检查后台配乐合成、无 Worker 回退、暂停音量和重复播放。 · Checks background music rendering, worker fallback, pause levels and repeated playback.
- `node --test test/*.test.mjs` 覆盖地形、弹道、存档、模型关节、后坐、巨龙部件与资源释放。 · Tests cover simulation, saves, recoil, the dragon and resource ownership.
- `node vendor/egret.mjs check --strict` 核验源码和引擎入口。 · Validate source and engine imports.
- `node --test test/tactics.test.mjs` 用固定种子的真实弹道、敌方行动和地形破坏通关各章，检查战术勋章、旧档升级和坠崖后的行动交接。 · Replays seeded campaign victories with real physics, AI and craters. Checks badges, legacy saves and recovery when the active gunner falls.
- `node test/precision.mjs` 在触屏模拟中用反向拉弓、滑条定力、逐度微调、取消和再次开火完成首战，读取勋章与阵容记录。 · Uses emulated touch to win the opening battle by pullback, preset power, one-degree adjustments, cancellation and a fresh tap. Reads the saved badge and crew.
- `node test/controls.mjs` 验证反向拖拽的角度和力度、蓄力取消与松手单发。 · Checks reverse drag angle and power, cancelled charges and single shots on release.
- `node test/accept.mjs` 对比标题、设置、首战，验证移动、三叉戟齐射、弹坑、首领进场和结算存档。结算用测试局面触发。 · Browser checks include campaign fire and craters, the raid and a staged victory for save verification.
- 设备与取样条件见 [QUALITY.md](QUALITY.md)。 · See the quality log for devices and measurement conditions.

- [7.5.0 本地回归](QUALITY.md)已核对首战画面、英文载入、重试和语义名称。 · The 7.5.0 pass checked combat visuals, English startup, retry and accessible names.

## 已知问题 · Known issues

- L1 并行测试首屏超过 3 秒，详见 [QUALITY.md](QUALITY.md)。 · L1 exceeded three seconds in a concurrent run.

- 尚未验证 iOS Safari、中端手机持续运行、实体手柄和手机外放听感。 · iOS Safari, sustained use on mid-range devices, physical gamepads and phone speaker listening remain untested.
- 当前版本按设计聚焦单人战役、巨兽首领战、高智商 AI 对抗、同屏双人热座与特训靶场，未连接在线匹配服务器（已通过 `src/sim/protocol.mjs` 完整预留帧同步指令与校验和接口）。

## 已解决 · Solved

- 瞄准时走下悬崖后，存活队友可继续战斗。伤害记录只累计己方造成的实际敌方生命损失。 · A fall during aiming hands the turn on to a surviving unit. Player damage records count enemy health actually removed by the crew.

- 竖横屏切换时保留当前对局与相机。WebGPU 使用独立的屏幕特效变量名，避免保留字导致着色器编译失败。 · Rotation preserves the match and camera. The WebGPU post effect avoids a reserved identifier.
- 软件渲染时复用静态菜单的场景帧，界面按需刷新。帧时间和设备见 [QUALITY.md](QUALITY.md)。 · Software rendering reuses the static menu scene. The overlay renders on demand. See the quality report for device-specific timings.
- **2D 矢量路径闭合与图层遮挡**：修复了记忆游标误调 `Graphics.closePath()`（改用显式 `lineTo` 闭合 `endFill()`）及底部蓄力槽被面板遮挡的问题，并将地形草皮与玄武岩交界升级为逐像素沃罗诺伊着色与连续法线插值，消除了 `0.25m` 网格阶梯锯齿。

## 未完成 · Unfinished

- 接入 `@egret/egs-client` 在线房间服务，将现有的 `createCommandBridge` 回合指令流连接到跨设备实时匹配对战。
- 补充更多可解锁英雄武器涂装与自定义风场词缀挑战周赛。

## 目录结构 · Layout

- `index.html`、`style.css` — 页面容器、WebGL2/WebGPU 3D 画布与引擎 `importmap`。
- `src/main.mjs` — 双后端渲染器初始化、`createWorld3DOverlay` 透明界面叠加、横竖屏自适应与后台监听。
- `src/i18n.mjs` — 中英双语完整词表。
- `src/saves.mjs` — 基于 `createSaveStore` 与 `shapeOf` 的战役星章、首领讨伐与设置存档。
- `src/screens.mjs` — 主城标题、战前整备、双模式瞄准战斗 HUD、战术评级结算与设置五大界面。
- `src/sim/` — 纯逻辑确定性模拟核心（Node 可直接运行）：
  - `rng.mjs` — 固定种子 `mulberry32` 伪随机与 FNV-1a 摘要；
  - `protocol.mjs` — 标准 `TurnCommand` 动作序列化校验与联机预留桥接器；
  - `heroes.mjs` — 四大潮玩英雄、8 项战术增幅与机械巨龙多部位定义；
  - `terrain-sdf.mjs` — 分块高分辨率 2D 有符号距离场地形与布尔弹坑雕刻；
  - `arenas.mjs` — 五大立体战场、交互火药桶/晶簇/标靶、6 关战役与 3 关神射试炼；
  - `ballistics.mjs` — 固定步长风偏重力积分、双螺旋集束分裂、跃迁瞬移、奇点黑洞与坠渊秒杀；
  - `tactical-ai.mjs` — 三档逆向弹道积分求解战术 AI 与机械巨龙多阶段预告决策；
  - `match.mjs` — CT 延迟回合状态机与快照导出。
- `src/view/` — 白鹭 7.7.0 `World3D` 立体表现与着色器层：
  - `terrain-mesh3d.mjs` — 厚岩层挤出、坡面装饰与熔岩焦痕 · Layered rock, surface details and molten scars.
  - `atelier3d.mjs`, `pilot3d.mjs`, `podium3d.mjs`, `heroes3d.mjs` — 分件网格、四名炮手、展台与机械巨龙 · Meshes, gunners, podium and Mecha-Drake.
  - `scenery3d.mjs` — 天空、环形观星台、高架桥、飞艇与水面 · Sky, ring observatories, viaducts, airships and water.
  - `vfx-particles.mjs` — `Trail3D` 双螺旋尾迹、`GpuParticles3D` 气流微粒与 `InstancedMesh3D` 地形弹跳碎石；
  - `post-fx.mjs` — 4 级 HDR 泛光与双后端冲击波折射/色差/黑洞透镜后处理；
  - `world-view.mjs` — 动态跟拍镜头、着色器预热与战斗事件分发。
- `src/ui/` — `kit.mjs` 欧美潮玩原生控件与 `combat-font.mjs` 描边位图数字字体。
- `src/audio/` — 乐器、配乐、音效与后台合成。 · Instruments, scores, effects and background rendering.
- `test/` — 规则、存档、模型、音频与双语测试，浏览器操作、真实首战和截图对照。 · Rules, saves, models, audio, localization, browser input, campaign play and screenshot checks.

## 引擎副本 · Engine copy

在仓库根目录运行以下命令，从共享快照还原本地引擎。 · Run this at the repository root to restore the local engine from the shared snapshot.

```sh
node tools/engine-files.mjs hydrate --game SkyforgeBlitz
```

- 引擎提交号 · Engine commit：`8bf75d8048779bd53515ecd39a01f39942d65e81`（与 `vendor/SOURCE.md` 一致）。
- 生成命令 · Command：
  ```sh
  node tools/vendor-game.mjs ../PortedGamesEgret/SkyforgeBlitz @egret/engine @egret/engine/world3d @egret/engine/webgl2/world3d @egret/engine/webgpu/world3d @egret/engine/ui @egret/engine/ui/semantics @egret/engine/ui/testing @egret/engine/web/semantics @egret/engine/kit @egret/engine/web/kit @egret/engine/web/game @egret/engine/audio @egret/engine/web/audio @egret/engine/bitmapfont @egret/engine/web/gestures @egret/engine/web/hover @egret/engine/text @egret/engine/web/text @egret/engine/display
  ```
- 用到的入口 · Entries used：`@egret/engine`、`@egret/engine/world3d`、`@egret/engine/webgl2/world3d`、`@egret/engine/webgpu/world3d`、`@egret/engine/ui`、`@egret/engine/ui/semantics`、`@egret/engine/ui/testing`、`@egret/engine/web/semantics`、`@egret/engine/kit`、`@egret/engine/web/kit`、`@egret/engine/web/game`、`@egret/engine/audio`、`@egret/engine/web/audio`、`@egret/engine/bitmapfont`、`@egret/engine/web/gestures`、`@egret/engine/web/hover`、`@egret/engine/text`、`@egret/engine/web/text`、`@egret/engine/display`。

### 启动包 · Startup bundle

发布页通过 [index.html](index.html) 加载带内容版本号的主包。回环地址默认直接加载源码，`?bundle=1` 预览发布包，`?source=1` 强制走源码。加载失败时可在原地址重试。[声音模块](src/audio/sound.mjs) 先准备即时反馈，在后台合成其余音效与配乐，无法创建 Worker 时分步执行。

[index.html](index.html) loads a versioned bundle on deployed sites. Loopback hosts use source modules by default. Use `?bundle=1` to preview the release or `?source=1` to force source modules. Retry retains the URL. [Audio](src/audio/sound.mjs) prepares immediate cues first, then renders the remaining sounds and score in a worker with a cooperative fallback.

源码或引擎副本更新后，在仓库根目录使用 esbuild 0.28.2 重新生成两个游戏的启动包。可用 `ESBUILD_MODULE` 指向本机已安装的 esbuild 包目录。校验只需要 Node。 · After a source or engine update, rebuild both launch bundles at the repository root with esbuild 0.28.2. Set `ESBUILD_MODULE` to an installed esbuild package directory if needed. Verification requires only Node.

```sh
node tools/blitz-bundle.mjs
node --test tools/blitz-bundle.test.mjs
node tools/test-blitz-retry.mjs
```
