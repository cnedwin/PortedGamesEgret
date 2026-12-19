# 钢铁狂潮：重装战区 · Ironclad Blitz

## 简介 · Introduction

《钢铁狂潮：重装战区》是一款基于[新白鹭引擎 Egret Rebuild](https://github.com/cnedwin/Egret_rebuild) 7.3.0 开发的欧美潮玩重装风 3D 坦克大战游戏。本作融合了经典《Battle City》（保卫基地核心、五维地形微破坏、六大逆转道具与同屏双人守家）、《Wii Play: Tanks!》（360° 底盘差速转向 + 360° 独立炮塔激光瞄准 + 墙壁几何跳弹反射 + 战术布雷）以及欧美爆款载具竞技的四大英雄战车与巨型多炮塔陆地巡洋舰首领战。视觉层采用 SDF 倒角硬表面建模、`InstancedMesh3D` 2×2×2 微体素物理飞溅掩体、屏幕分块多光源与 WebGL2 / WebGPU 双后端空气折射冲击波后处理。[在线试玩](https://cnedwin.github.io/PortedGamesEgret/IroncladBlitz/)

Ironclad Blitz is a Western stylized 3D arcade tank battle game built on [Egret Rebuild](https://github.com/cnedwin/Egret_rebuild) 7.3.0. Blending classic *Battle City* HQ defense, five tactical terrain types, six iconic power-ups and 2-player local co-op with *Wii Play: Tanks!* 360° independent turret aiming, geometric wall-ricochet bank shots, proximity mines, four playable hero chassis and a multi-part Landcruiser Anvil boss raid, it pairs deterministic Node-tested combat rules with SDF bevelled armor, 2×2×2 rigid-body shattering masonry, tiled dynamic lighting and dual WebGL2/WebGPU shockwave refraction post-processing. [Play online](https://cnedwin.github.io/PortedGamesEgret/IroncladBlitz/)

## 玩法与操作 · How to play

保卫地图下方的基地能量核心（或在对决/跳弹靶场中达成歼灭目标），利用掩体修墙角、高爆油桶链式殉爆与复合钛钢墙几何跳弹击败全部来袭装甲军团与终章「铁砧号」多炮塔陆地巡洋舰。Defend your allied HQ Energy Core (or complete duel and ricochet trial objectives), carving half-wall firing notches, triggering chain-exploding fuel barrels, and banking ricochet shells off titanium walls to defeat enemy armor waves and the colossal Landcruiser Anvil boss.

| 动作 · Action | 1P 键鼠 · 1P Keyboard & Mouse | 2P 同屏热座 · 2P Local Hotseat | 手柄 / 触屏 · Gamepad / Touch |
|---|---|---|---|
| 底盘驾驶 · Drive Hull | `WASD`（单人亦可用方向键 · Arrows in 1P） | 方向键或 `IJKL` · Arrows or `IJKL` | 左摇杆 / 左侧虚拟摇杆 · Left stick / virtual pad |
| 炮塔瞄准与主炮 · Aim & Fire | 鼠标光标瞄准 + 左键或 `Space` · Mouse + LMB / `Space` | 随移动方向 + `U` / `Enter` / `Numpad1` | 右摇杆 + `A` / 右侧「开火」 · Right stick + `A` / FIRE |
| 战术副武器 · Sub-Weapon | 右键 / `E` / 左 `Shift` · RMB / `E` / `L-Shift` | `O` / `Numpad2` | `B` / 右侧「副武」 · `B` / SUB |
| 过载必杀技 · Overdrive Ult | `Q`（满 100% 怒气激活） · `Q` at 100% gauge | `P` / `Numpad3` | `Y` / 右侧「大招」 · `Y` / ULT |
| 暂停 / 返回 · Pause / Back | `Esc` | `Esc` | `Start` / 右上角「暂停」 · Pause button |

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
| `createWebGL2Renderer3D` / `createWebGPURenderer3D` | 默认 WebGL2 渲染 3D 机库与立体战场，地址栏加 `?backend=webgpu` 无缝切换至 WebGPU 3D 后端 · WebGL2 3D rendering by default, switching to WebGPU via `?backend=webgpu` | `src/view/scene3d.mjs` |
| `createWorld3DOverlay` | 在 3D 画布上方铺设透明高分 2D 战术叠加层，按 `expand` 安全区自适应排版并透传战场鼠标点击 · Transparent high-DPI 2D UI overlay above the 3D canvas with safe-area expansion and pointer pass-through | `src/main.mjs`, `src/screens.mjs` |
| `createSdfGeometry3D`（`sdfUnion` / `sdfSubtract` / `sdfMirror` / `sharp` / `edges`） | 程序化雕刻带掉漆磨损高光倒角的四大重装底盘、炮塔、多炮塔陆地巡洋舰 Boss、微体素砖块与灌木 · Bevelled hard-surface SDF tank hulls, turrets, Landcruiser boss, masonry sub-blocks and stealth bushes | `src/view/tank-models.mjs`, `src/view/arena3d.mjs` |
| `createSurfaceMaterial3D` | 为地面岩层、2×2×2 红砖掩体与复合钛钢防爆墙生成双后端程序化凹凸法线与材质纹理 · Procedural normal-mapped stone, brick and metallic relief materials in GLSL and WGSL | `src/view/arena3d.mjs` |
| `createCustomShader3D`（GLSL + WGSL） | 战车装甲菲涅尔冷暖边缘高光、过载发光脉冲、受击瞬时闪白与树林潜行半透明迷彩 · Dual-language armor fragment hook for Fresnel rim light, overclock pulse, hit flash and stealth cloak | `src/view/tank-models.mjs` |
| `InstancedMesh3D` | 两批次绘制全图 1768 个可破坏砖钢微体素，并驱动 600+ 刚体弹跳碎砖、飞脱装甲片、火星、履带印与焦痕 · Two-batch destructible sub-block walls plus 600+ bouncing debris chunks, tread tracks and scorch marks | `src/view/arena3d.mjs`, `src/view/shatter-vfx.mjs` |
| `createTrail3D` + `createGpuParticles3D` | 飞行炮弹挂载加法混合曳光彩带；几何跳弹与殉爆瞬间迸发受重力地面反弹的 GPU 金属火花束 · Additive projectile tracer ribbons and floor-bouncing GPU metallic ricochet spark bursts | `src/view/shatter-vfx.mjs` |
| `createWater3D` | 霓虹兵工厂与要塞战壕中的动态波纹水面 · Animated water canals blocking hulls while letting shells streak overhead | `src/view/arena3d.mjs` |
| `createCustomPost3D` + `postProcess`（ACES + Bloom + SSAO + FXAA） | 双后端球形空气折射冲击波环、爆炸径向色差撕裂、时空怀表冰蓝凝滞调色与四级 HDR 泛光 · Dual-backend spherical shockwave UV refraction, radial chromatic aberration, Chrono Stasis grading and 4-level HDR bloom | `src/view/post-fx.mjs` |
| `prepareGeometries` + `preparePrograms` + `createDynamicResolution3D` | 启动期预上传重型 SDF 网格并预链接着色程序消除首炮卡顿，自动画质档按帧率平滑伸缩渲染倍率 · Startup geometry/shader prewarming and frame-rate-driven dynamic resolution scaling | `src/view/scene3d.mjs` |
| `createPointLight3D` + `renderer.tiledLights` | 开启屏幕分块多光源，让飞行曳光弹、爆炸火球、能量基地与首领敞开熔炉核心同时实时照亮战场 · Screen-tiled dynamic point lights on flying shells, blasts, power-ups, HQ core and Boss furnace vents | `src/view/scene3d.mjs`, `src/view/shatter-vfx.mjs` |
| `createBrowserAudio` + `encodeWav` | 实时合成 32 kHz 立体声工业铜管战斗曲、首领战配乐，以及主炮、磁轨炮、清脆金属跳弹声与砖墙崩解音效 · Procedural 32 kHz stereo industrial-brass scores and cannon/railgun/ricochet/shatter foley | `src/audio/sound.mjs` |
| `createSaveStore` + `shapeOf` + `createUiSemantics` | 版本化存档校验（战役解锁、首领击破、最高战功与画质语言设置）及无障碍 DOM 语义树同步 · Schema-validated persistent progress/settings and screen-reader DOM semantics projection | `src/saves.mjs`, `src/main.mjs`, `src/ui/kit.mjs` |

## 已验证 · Verified

- `node --test test/*.test.mjs`（Node 24）：通过 17 项测试——确定性帧同步状态校验和、远程指令包编解码、2×2×2 半墙微破坏、几何跳弹反射通关靶场、陆地巡洋舰正面推土铲弹开/侧翼副炮击毁/散热核心 2.3× 暴击、基地钢化道具与 AI 自动通关第 1 战区、存档升级与坏档恢复、中英双语占位符及引擎副本 import map 一致性 · 17 Node tests covering deterministic lockstep checksums, remote packet serialization, 2×2×2 partial wall carving, wall-ricochet puzzle solving, multi-part Boss hitboxes, HQ steel fortification, save migration/recovery, bilingual table integrity and import map parity.
- `node vendor/egret.mjs check --strict`：24 个源码文件、20 处引擎导入，0 错误 0 警告 · 0 errors and 0 warnings across 24 files and 20 engine imports.
- `node test/accept.mjs` & `node vendor/egret.mjs verify`：无头 Chromium（SwiftShader 软件渲染）走完 3D 机库标题 → 战术设置（关音效存档、切英文无障碍按钮校验）→ 出击第 1 战区驾驶与开火 → 歼灭敌军结算写档 → Esc 返回机库 → 坏档恢复提示，截图基线比对一致，0 控制台错误与 0 引擎告警 · Headless Chromium (SwiftShader) full acceptance walk, baseline comparison and engine verification with 0 console errors and 0 engine warnings.

## 已知问题 · Known issues

- 真机（手机触屏、桌面独立显卡 WebGPU）尚未人工实测；当前帧时间与截图均采集自无头 Chromium + SwiftShader 软件渲染环境 · Not yet tested on physical mobile devices or discrete desktop WebGPU hardware; frame timings and captures come from headless Chromium with SwiftShader software rendering.

## 已解决 · Solved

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
| `src/sim/protocol.mjs`, `src/sim/rng.mjs` | 预留联机扩展的帧指令序列化协议、状态哈希校验与确定性 PRNG · Lockstep multiplayer command protocol, FNV-1a state checksum and seeded PRNG |
| `src/view/scene3d.mjs`, `src/view/tank-models.mjs` | 3D 机库展示台与俯仰动态战斗相机、SDF 倒角战车与首领模型、双语菲涅尔装甲着色器 · World3D scene/camera manager, SDF bevelled tank & boss rigs, dual GLSL/WGSL armor shader |
| `src/view/arena3d.mjs`, `src/view/shatter-vfx.mjs`, `src/view/post-fx.mjs` | 实例化微体素地形、水面、激光跳弹线、刚体飞溅碎块、曳光尾迹、GPU 火花与空气折射冲击波后处理 · Instanced sub-block arena, water, laser sight, bouncing debris, trails, GPU sparks and shockwave post-FX |
| `src/screens.mjs`, `src/ui/kit.mjs`, `src/i18n.mjs` | 机库标题、设置、战斗 HUD、触屏摇杆、结算页与中英双语词表 · Overlay UI screens, keyboard/screen-reader widgets and bilingual word table |
| `src/saves.mjs`, `src/audio/sound.mjs` | `shapeOf` 版本化存档与 32 kHz 立体声重金属合成配乐/音效 · Versioned save store and procedural stereo synthesizer |
| `test/*.test.mjs`, `test/accept.mjs`, `test/baseline/` | Node 规则/协议/存档/词表测试与 Playwright 无头浏览器验收及截图基线 · Node unit tests, Playwright acceptance walk and screenshot baselines |
| `vendor/` | 白鹭引擎 7.3.0 独立副本与指南工具 · Vendored Egret 7.3.0 copy and CLI guide |

## 引擎副本 · Engine copy

引擎副本取自 [Egret_rebuild](https://github.com/cnedwin/Egret_rebuild) 提交 `bf18c6c9b9b22cc5eebf40cf86c96a97e4b4b9d8`，由引擎仓库的 `tools/vendor-game.mjs` 复制，详见 [vendor/SOURCE.md](vendor/SOURCE.md)。

The engine copy is from [Egret_rebuild](https://github.com/cnedwin/Egret_rebuild) commit `bf18c6c9b9b22cc5eebf40cf86c96a97e4b4b9d8`, generated by `tools/vendor-game.mjs`; see [vendor/SOURCE.md](vendor/SOURCE.md).

```sh
node tools/vendor-game.mjs ../PortedGamesEgret/IroncladBlitz @egret/engine @egret/engine/world3d @egret/engine/webgl2/world3d @egret/engine/webgpu/world3d @egret/engine/ui @egret/engine/ui/semantics @egret/engine/ui/testing @egret/engine/web/semantics @egret/engine/kit @egret/engine/web/kit @egret/engine/web/game @egret/engine/audio @egret/engine/web/audio @egret/engine/bitmapfont @egret/engine/web/gestures @egret/engine/web/hover @egret/engine/input/gamepad @egret/engine/web/gamepad @egret/engine/text @egret/engine/web/text
```
