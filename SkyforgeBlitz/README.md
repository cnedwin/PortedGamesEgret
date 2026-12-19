# 天穹轰炸：奥术铁砧 · Skyforge Blitz

## 简介 · Introduction

《天穹轰炸：奥术铁砧》是一款基于[新白鹭引擎 7.3.0（Egret Engine community rebuild）](https://github.com/cnedwin/Egret_rebuild)构建的欧美潮玩奇幻科技风格 2.5D 横版立体破坏弹道对战游戏。作品完整传承《弹弹堂》经典的角度、力度、实时风偏、CT 行动延迟队列与三叉戟挖坑埋人战术博弈，同时以全 3D 有符号距离场（SDF）多层岩层挤出、逐像素沃罗诺伊玄武岩晶脉着色器、双螺旋彩焰尾迹、地形物理二次弹跳碎石及双后端（WebGL2 / WebGPU）空气折射冲击波与黑洞引力透镜后处理打造次世代视觉表现。在线试玩：<https://cnedwin.github.io/PortedGamesEgret/SkyforgeBlitz/>。

*Skyforge Blitz* is a Western blockbuster-stylized 2.5D side-view destructible artillery game built on the [new Egret Engine 7.3.0 (`Egret_rebuild`)](https://github.com/cnedwin/Egret_rebuild). It captures the classic *DDTank* tactical loop—slope-constrained elevation angles, wind drift compensation, previous-shot power memory ticks, CT turn-delay queues, and Trident pitfall K.O.s—while upgrading every visual layer to a real-time 3D pipeline with chunked SDF-extruded floating islands, Voronoi crystal-vein & molten-crater shaders, double-helix `Trail3D` plasma ribbons, terrain-bouncing `InstancedMesh3D` rock debris, and dual WebGL2/WebGPU Shockwave & Gravity-Singularity screen-space post-processing. Play online: <https://cnedwin.github.io/PortedGamesEgret/SkyforgeBlitz/>.

## 玩法与操作 · How to play

- **目标与五大模式 · Modes & Goals**：
  - **浮空远征战役（Sky Campaign）**：6 大渐进战术关卡，横跨「齿轮飞艇船坞」「雷暴水晶石拱岛」「熔火铁砧黑曜台」，终章迎战盘踞熔炉铁塔的巨型机械熔岩龙 Boss。
  - **巨兽首领突袭（Colossal Boss Raid）**：双英雄协同讨伐「伊格尼斯-09 · 熔炉机械巨龙」——优先击碎背部四联火炮阵列可永久削减 Boss 弹幕；在巨龙敞开胸腔熔炉蓄力预告时高抛轰击胸口弱点可打出双倍暴击并触发破招眩晕。
  - **高智商 AI 自由对抗（Tactical AI Duel）**：支持 `1v1` 与 `2v2`，内置新兵、精英、宗师三档逆向风偏积分弹道求解 AI（高阶 AI 具备 65°/高抛绕障、绝境跃迁飞梭逃生与三叉戟挖坑秒杀策略）。
  - **双人同屏热座（2P Pass & Play）**：好友同屏轮流轰炸，支持回合交接提示。
  - **神射特训靶场（Trick-Shot Range）**：逆风高抛绕柱、三叉火药桶连锁爆破、跃迁飞梭夺高狙击三项精准试炼。
- **键盘操作 · Keyboard**：`A / D` 或 `← / →` 沿立体地形法线爬坡走位；`W / S` 或 `↑ / ↓` 精确调节炮管仰角（受脚下坡度扇区约束）；按住 `Space` 推进刻度蓄力槽（黄金游标 `▲` 标记上一发力度以便修风偏），松开即发射；数字键 `1 / 2 / 3 / 4` 切换 `连发+1 / 连发+2 / 三叉戟 / 过载+50%`，`F` 切换 `跃迁飞梭（瞬移）`，`Q / E` 释放 `相位护盾 / 战地急救`，`R` 激活满怒气英雄专属 `POW 终极必杀`；`Esc` 返回。
- **鼠标与触屏 · Mouse & Touch**：支持在战场空白处按住向反方向拖拽**直觉拉弓瞄准**（实时显示受风力弯曲的前段 3D 发光预测弹道珠链，松手发射），也可点击左下走位/调角按钮并长按右下「按住蓄力开火」巨钮；鼠标滚轮或触屏双指捏合可自由缩放纵览全图。
- **手柄 · Gamepad**：左摇杆 / 十字键移动与调节仰角，`A` 键确认菜单，`B` 键返回。
- **联机扩展预留 · Multiplayer Seam**：所有战斗动作均封装为确定性 `TurnCommand`（`src/sim/protocol.mjs`）并附带 FNV-1a 状态摘要校验，预留 `createCommandBridge` 无缝对接未来 `@egret/egs-client` 帧同步房间。

## 引擎能力对照表 · Engine capabilities

| 引擎入口 / API · Entry / API | 在本游戏中的用途 · Use in this game | 文件 · File |
|---|---|---|
| `@egret/engine/webgl2/world3d` (`createWebGL2Renderer3D`, `isSoftwareRendered3D`) | 默认 WebGL2 ACES 色调映射 3D 渲染器、级联平行光阴影与软件渲染自适应降级 | `src/main.mjs` |
| `@egret/engine/webgpu/world3d` (`createWebGPURenderer3D`) | 通过 `?backend=webgpu` 无缝切换至原生 WebGPU 3D 渲染后端，共享同一套 GLSL/WGSL 着色逻辑 | `src/main.mjs` |
| `@egret/engine/webgl2/world3d` (`createWorld3DOverlay`) | 在 3D 战场画布上方铺设自适应透明 2D 原生交互舞台，空白处点击穿透至 3D 弹弓手势 | `src/main.mjs` |
| `@egret/engine/webgl2/world3d` (`createCustomPost3D`, `postProcess`) | 4 级 HDR 泛光 + 自定义 GLSL/WGSL 屏幕空间爆炸空气折射冲击波环、径向色差撕裂与黑洞引力透镜扭曲 | `src/view/post-fx.mjs` |
| `@egret/engine/world3d` (`createCustomShader3D`, `createSurfaceMaterial3D`) | 逐像素沃罗诺伊多面体玄武岩裂隙、自发光奥术青晶脉、实时冷却的弹坑熔岩裂纹及沸腾熔岩海着色器 | `src/view/terrain-mesh3d.mjs` |
| `@egret/engine/world3d` (`createSdfRig3D`, `Skeleton3D`, `createSdfGeometry3D`, `sdfDisplace`) | 四大欧美潮玩英雄程序化 SDF 蒙皮骨骼模型与待机/爬坡动作，以及远景自然风化浮空石峰雕刻 | `src/view/heroes3d.mjs` |
| `@egret/engine/world3d` (`createTrail3D`, `createGpuParticles3D`, `InstancedMesh3D`) | 炮弹三轨双螺旋霓虹彩焰尾迹、全场随风奥术微粒、受光体积烟云与碰撞 SDF 地形真实弹跳的 3D 碎石 | `src/view/vfx-particles.mjs` |
| `@egret/engine/world3d` (`createWater3D`, `projectToViewport3D`) | 雷暴水晶群岛底部的动态波浪反射风暴海，以及 3D 英雄坐标到 2D 悬浮血条/仰角量角器的精准投影 | `src/view/scenery3d.mjs` |
| `@egret/engine/world3d` (`prepareGeometries`, `preparePrograms`) | 对局挂载时预上传全部岛屿区块与特效网格并预编译着色变体，彻底消除第一炮开火卡顿 | `src/view/world-view.mjs` |
| `@egret/engine/bitmapfont` (`parseBitmapFont`, `createBitmapText`) | 启动时一次性生成粗黑描边战斗位图字集，零重栅格化开销实时刷新度数、力度百分比与暴击伤害飘字 | `src/ui/combat-font.mjs` |
| `@egret/engine/web/gestures` (`createGestures`) | 识别战场单指/鼠标反向拉弓拖拽发射手势、侦察平移与双指捏合镜头缩放 | `src/screens.mjs` |
| `@egret/engine/ui` & `@egret/engine/ui/semantics` & `@egret/engine/web/semantics` | 原生按钮、开关、分段单选组、键盘焦点环及 DOM 无障碍语义树同步 | `src/ui/kit.mjs` |
| `@egret/engine/kit` (`createSaveStore`, `shapeOf`, `createInputActions`, `encodeWav`) | 版本化星章与生涯存档结构校验、键鼠手柄统一轴向映射，以及双声道立体声 WAV 内存编码 | `src/saves.mjs` |
| `@egret/engine/web/audio` (`createBrowserAudio`) | 双总线（`music` / `effects`）限幅混音器，驱动 2 首程序化立体声铜管/重金属战歌与 16 种声像定位火炮音效 | `src/audio/sound.mjs` |

## 已验证 · Verified

- **Node v24.19.0 确定性与规范单元测试**（`node --test test/*.test.mjs`，12 项全通过）：覆盖 2D SDF 石拱桥与挖坑坠渊秒杀、风偏积分与雷克斯高抛滞空加成、CT 延迟队列与三叉戟/跃迁飞梭/五弹集束核爆、双端帧同步指令 `TurnCommand` 状态校验和一致性、机械巨龙多部位受击与宗师 AI 完赛率、版本化存档容错迁移、双语词表完整性及引擎副本映射一致性。
- **白鹭引擎静态与无头盲测校验**（Windows x64，无头 Chromium `156.0.8078.4` + SwiftShader）：`node vendor/egret.mjs check --strict` 扫描 27 个文件 23 项引擎导入，0 错误 0 警告；`verify-game.mjs` 盲测确认首屏就绪、持续渲染、键鼠拖拽响应、Web Audio 16 次发声正常，且 `engineWarnings` 与 `consoleWarnings` 均为 0。
- **Playwright 浏览器全流程与截图基线验收**（`node test/accept.mjs`，无头 Chromium + SwiftShader，13 项全通过）：比对 `title`、`settings`、`battle` 三张截图基线（0.00% 差异），实测音效开关存档、中英切换无残留中文、键盘爬坡走位、三叉戟轰出 3D 熔岩弹坑、机械巨龙首领战零报错渲染、战役胜利星章持久化及损坏存档恢复提示。
- **仓库自动品质清单实测**（`node ../tools/quality.mjs SkyforgeBlitz`，无头 Chromium + SwiftShader）：自动项全部达标——桌面帧时间 `F1` p95 `12.5 ms`（≤ `16.7 ms`），4G + 4×CPU 限速首屏 `L1` `1.5 s`（≤ `3 s`），横竖屏四尺寸与实时缩放 `O1` 正常，无障碍 `A1/A2/A3`、双语 `I1/I3`、存档容错 `S1/S2/S3` 及后台切换 `E1/E3` 全部通过。

## 已知问题 · Known issues

- 真机触屏全流程（`T1`）、中端手机真机高负载帧时间（`F2`）与手机切后台 30 秒音频恢复（`E4`）尚未在实体手机设备上实测，已在 `QUALITY.md` 按规范记为「未运行」。
- 当前版本按设计聚焦单人战役、巨兽首领战、高智商 AI 对抗、同屏双人热座与特训靶场，未连接在线匹配服务器（已通过 `src/sim/protocol.mjs` 完整预留帧同步指令与校验和接口）。

## 已解决 · Solved

- **World3D 光源颜色缓冲与平行光朝向**（见 `ENGINE-NOTES.md` #1）：`Light3D.color` 与 `groundColor` 为 `Float32Array` 线性 RGB 缓冲，直接赋十六进制整数会覆盖数组导致场景全黑；统一改用 `setColor3D(light.color, hex)` 并对平行太阳光调用 `sunLight.lookAt(0, 1, 0)` 后立体光影完全正常。
- **无头 SwiftShader 软件渲染检测参数**（见 `ENGINE-NOTES.md` #2）：`isSoftwareRendered3D()` 默认接收 `document` 而非 `renderer`；修正为无参调用后，软件渲染环境自动降低像素比并复用静态菜单背景帧，使桌面无头 p95 帧时间稳定在 `12.5 ms`。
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
  - `heroes.mjs` — 四大潮玩英雄、8 项《弹弹堂》战术增幅与机械巨龙多部位定义；
  - `terrain-sdf.mjs` — 分块高分辨率 2D 有符号距离场地形与布尔弹坑雕刻；
  - `arenas.mjs` — 五大立体战场、交互火药桶/晶簇/标靶、6 关战役与 3 关神射试炼；
  - `ballistics.mjs` — 固定步长风偏重力积分、双螺旋集束分裂、跃迁瞬移、奇点黑洞与坠渊秒杀；
  - `tactical-ai.mjs` — 三档逆向弹道积分求解战术 AI 与机械巨龙多阶段预告决策；
  - `match.mjs` — CT 延迟回合状态机与快照导出。
- `src/view/` — 白鹭 7.3.0 `World3D` 立体表现与着色器层：
  - `terrain-mesh3d.mjs` — Marching Squares 3D 厚岩层挤出与逐像素沃罗诺伊晶脉/熔岩焦痕着色器；
  - `heroes3d.mjs` — `createSdfRig3D` 四英雄蒙皮骨骼、专属重炮与机械熔岩龙三维组装；
  - `scenery3d.mjs` — 天穹渐变、SDF 风化浮空石峰、测风蒸汽飞艇、`createWater3D` 风暴海与熔岩海着色器；
  - `vfx-particles.mjs` — `Trail3D` 双螺旋尾迹、`GpuParticles3D` 气流微粒与 `InstancedMesh3D` 地形弹跳碎石；
  - `post-fx.mjs` — 4 级 HDR 泛光与双后端冲击波折射/色差/黑洞透镜后处理；
  - `world-view.mjs` — 动态跟拍镜头、着色器预热与战斗事件分发。
- `src/ui/` — `kit.mjs` 欧美潮玩原生控件与 `combat-font.mjs` 描边位图数字字体。
- `src/audio/sound.mjs` — 立体声电子铜管/工业重金属循环配乐与 16 种物理合成音效。
- `test/` — `sim.test.mjs`、`saves.test.mjs`、`words.test.mjs`、`vendor.test.mjs`、`accept.mjs` 与 `baseline/*.png`。

## 引擎副本 · Engine copy

- 引擎提交号 · Engine commit：`bf18c6c9b9b22cc5eebf40cf86c96a97e4b4b9d8`（与 `vendor/SOURCE.md` 一致）。
- 生成命令 · Command：
  ```sh
  node tools/vendor-game.mjs ../PortedGamesEgret/SkyforgeBlitz @egret/engine @egret/engine/world3d @egret/engine/webgl2/world3d @egret/engine/webgpu/world3d @egret/engine/ui @egret/engine/ui/semantics @egret/engine/ui/testing @egret/engine/web/semantics @egret/engine/kit @egret/engine/web/kit @egret/engine/web/game @egret/engine/audio @egret/engine/web/audio @egret/engine/bitmapfont @egret/engine/web/gestures @egret/engine/web/hover @egret/engine/text @egret/engine/web/text
  ```
- 用到的入口 · Entries used：`@egret/engine`、`@egret/engine/world3d`、`@egret/engine/webgl2/world3d`、`@egret/engine/webgpu/world3d`、`@egret/engine/ui`、`@egret/engine/ui/semantics`、`@egret/engine/ui/testing`、`@egret/engine/web/semantics`、`@egret/engine/kit`、`@egret/engine/web/kit`、`@egret/engine/web/game`、`@egret/engine/audio`、`@egret/engine/web/audio`、`@egret/engine/bitmapfont`、`@egret/engine/web/gestures`、`@egret/engine/web/hover`、`@egret/engine/text`、`@egret/engine/web/text`。
