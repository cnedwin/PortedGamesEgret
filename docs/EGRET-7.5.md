# 29 款游戏的白鹭 7.5 适配 · Egret 7.5 across 29 games

[白鹭 7.5.0 · Egret 7.5.0](https://github.com/cnedwin/Egret_rebuild/releases/tag/v7.5.0) · [cb6e72e1](https://github.com/cnedwin/Egret_rebuild/commit/cb6e72e1a232a1fc286035f053b1d065e3c8ed68) · [能力矩阵 / Capability matrix](../CAPABILITIES.md)

27 款由 7.3.1 升级，另两款《五行牌阵》《哪吒闹海》原已使用 7.5.0，本次继续改进渲染与入场准备。3D 作品侧重 7.4 引入的物体空间材质与曲线扫掠，2D 作品选用 7.5 的着色器、可写纹理、渐变和文字能力。每款保留独立的入口与资源清单。复查时可以直接进入下表的场景。

27 games moved from 7.3.1. FivePhases and NezhaSea already shipped on 7.5.0 and gained further rendering and loading changes. The 3D games use 7.4 object-space shading or sweeps where useful. The 2D games use 7.5 shaders, writable textures, gradients and text effects. Each game retains its own entry list and manifest.

## 逐款复查 · What to try

| 代码 · Source | 观察点 | Check |
|---|---|---|
| [CanalWatch](../CanalWatch/src/river/architecture.mjs) | 河桥用曲线扫掠成形，检验桥体网格。核对倒计时与战利品描边。 | Inspect swept bridge details, mesh validation and outlined loot labels. |
| [FengshenChronicle](../FengshenChronicle/src/art/danger-seal.mjs) | 敌人蓄力时地面朱砂警示对齐预计命中位置。 | Check the warning against the predicted strike point. |
| [FivePhases](../FivePhases/src/main.mjs) | 封面七个色标取代 72 层色块。棋盘与对手按阵预备纹理。 | Inspect the continuous jade gradient and per-encounter uploads. |
| [FiveRegiments](../FiveRegiments/src/view/weapons.mjs) | 斧柄和箭杆的木纹随武器转动，战损数字适应缩放。 | Swing a weapon and inspect grain alignment and damage text. |
| [FPS](../FPS/src/ui/hud.mjs) | 开镜看单次径向渐变的内缘、暗角与随枪后坐的金属纹。 | Check scope centre, vignette and metal finish through recoil. |
| [InquestScrolls](../InquestScrolls/src/view/pictures.mjs) | 场景图分批预备，径向光晕突出线索。 | Change scenes and inspect the clue highlight. |
| [IroncladBlitz](../IroncladBlitz/src/view/tank-models.mjs) | 超载箭纹沿装甲行进，车体与炮塔各自转向。减少动效时纹路静止。 | Turn the turret under overdrive and repeat with reduced motion. |
| [jelly-pandas](../jelly-pandas/src/panda.mjs) | 八套外观共用曲线双尾围巾，挑战进度点亮灯笼光环。 | Inspect scarf tails across skins and the lantern progress glow. |
| [JY](../JY/web/jyx2/scene/native-world-ship.mjs) | 出海转向观察木纹与水渍。[首招前](../JY/web/battle-view.mjs)按纹理页去重预热。 | Turn the ship and inspect its hull. Check deduplicated battle texture preparation. |
| [LanternShadows](../LanternShadows/src/vent-light.mjs) | 兜率宫炉口随喷火阶段变色，按渲染路径分包。 | Follow the furnace warning through ignition. Compare the split renderer paths. |
| [LoveElective](../LoveElective/src/engine/scene-quality.mjs) | 快速切换地点时按缓存状态准备场景，过期请求不覆盖新选择。 | Switch locations rapidly. Check the latest scene wins. |
| [LubanBridge](../LubanBridge/src/view/paint.mjs) | 高负载时斜纹区分受拉和受压，材料按钮与渲染材质分离。 | Load a bridge and compare tension and compression stripes. |
| [MechanismCity](../MechanismCity/src/play/level.mjs) | 金菱形开锁后变玉环，关闭动态仍可辨认。 | Compare locked and open shapes with motion disabled. |
| [NezhaSea](../NezhaSea/src/actor-art.mjs) | 出海前预备角色图集，集市槽位和拖动标记在金底上有深描边。 | Start a wave and drag treasure over bright slots. |
| [NightWardens](../NightWardens/src/view/crossbow.mjs) | 观察弩箭蓄力和第四击连锁的不同提示。 | Compare charging and the fourth chained strike. |
| [NineProvinces](../NineProvinces/src/view3d/cities.mjs) | 城旗织纹随旗面变化，低画质保留彩绘。战斗飘字单标记投影。 | Inspect flags at both detail levels and battle text shadows. |
| [OneScroll](../OneScroll/src/world.mjs) | 船板纹路不随水面滑动，朱印浅字增加投影。 | Watch the ferry move and read the seal. |
| [OperaDrums](../OperaDrums/src/view.mjs) | 演奏前预备纹理，渐变与描边突出节拍和通过线。 | Start a song and inspect beats against the passing line. |
| [PeachCreek](../PeachCreek/src/view.mjs) | 夜间河灯照亮过桥行人和船，白天卸载。 | Watch the lantern light fall on passing boats and people, then advance to noon. |
| [Rally](../Rally/src/racers.mjs) | 筋斗云金卷纹并入共享车体，漂移条标出蓄力阈值。 | Inspect the swept gold scrollwork and drift thresholds. |
| [SandScroll](../SandScroll/src/view/board.mjs) | 一张可写纹理代替分片替换。仅写颜色、遮蔽或透明度变化的行。 | Fill and clear a grain. Check for one dirty row and no idle writes. |
| [Shanhai](../Shanhai/src/land/relics.mjs) | 雷庭钩角并入石雕，镜像处反转绕序。核对标签投影。 | Check the mirrored horns for missing faces and inspect label shadows. |
| [SkyboundPress](../SkyboundPress/src/press.mjs) | 浮印刻纹随金属印面移动，提前准备题签与印章。 | Follow a moving seal and inspect sign preparation. |
| [SkyforgeBlitz](../SkyforgeBlitz/src/view/pilot3d.mjs) | 相位盾折纹与盾徽同步，减少动效时冻结波纹。 | Apply a shield and check its badge and reduced-motion state. |
| [SnowTemple](../SnowTemple/src/view/figures.mjs) | 衣料与金属起伏跟随动作，防反与蓄力弧有径向明暗。 | Inspect cloth and metal in motion, then the parry and charge arcs. |
| [StarBanner](../StarBanner/src/view/overlay.mjs) | 曲线光标标出选格。半血以下头像显红边，不透露迷雾中的伤情。 | Select a tile and compare wounded units in and out of fog. |
| [TaiwanMahjong](../TaiwanMahjong/src/view.mjs) | 比较两种试打，区分选中与听牌，收牌后清掉标记。 | Compare two discards and verify the highlights clear. |
| [TeaHorseRoad](../TeaHorseRoad/src/models/truck.mjs) | 24 捆茶包共用织纹，后视镜一并预热，订单灯用未取整车速判断。 | Check the cargo, mirror and unrounded delivery speed limits. |
| [Wulin](../Wulin/src/view/figure-details.mjs) | 弧形剑格按档位简化，选中时名牌投影变化。 | Inspect sword guards across quality settings and select a character. |

## 2026-12-25 · 第二轮修复 / Follow-up

下方初测表保留第一次失败。两轮合计，29 款均有游戏验收路线通过记录，部分使用项目自带的硬件模式。另用 Chrome 159 和 RTX 5090 Laptop 分别从 29 个入口运行白鹭通用检查，全部通过。显卡检查保留引擎的判据，仅改变浏览器启动方式并记录实际渲染器。原版 SwiftShader 检查仍有超时和资源取消。两种环境的结果分列，不能用显卡结果覆盖软件检查。游戏路线只覆盖脚本经过的场景。

The initial failures are retained below. Across both rounds, each game passed its scripted route, including project-specific hardware profiles. A separate Chrome 159 run on an RTX 5090 Laptop passed all 29 general checks using the engine verifier with a hardware browser launcher and renderer receipts. Stock SwiftShader still has timeouts and cancelled requests. These runs cover scripted scenes, not complete campaigns or device performance.

| 复查 / Evidence | 结果 / Result |
|---|---|
| 游戏 / Games | 29 个副本均为 7.5.0，3,814 项 Node 测试通过 / 29 copies pinned to 7.5.0, 3,814 Node tests passed |
| 工具 / Tools | 100 项工具测试、43 项启动包检查 / 100 utility tests and 43 bundle checks passed |
| 首屏、输入和恢复 / Entry, input and recovery | 资源遮罩退出后再判就绪。复测图片断网重试、画质选择、营地油门释放、熊猫及伙伴选择、坏档恢复、英文字体和读屏焦点。 / The launcher must release input before readiness. Rechecked artwork retries, visual choices, throttle release, character and party selection, corrupt saves, English type and accessibility focus. |
| 画面 / Visual checks | 2% 阈值未改。两款 Blitz 战场和 LoveElective 五图采用逐张核对过的升级前实拍。FiveRegiments 选角、TeaHorseRoad 标题和 JY 竖屏设置因实际布局或语言入口变化单独复核。其余参考图保留。 / The 2% threshold is unchanged. Reviewed pre-upgrade captures for the two Blitz arenas and five LoveElective screens. Reviewed the new FiveRegiments selection, TeaHorseRoad title and JY portrait preferences separately after layout or language changes. Other references are unchanged. |
| 仍需复查 / Open checks | 未用实体手机、Safari、Firefox、实体手柄或读屏软件复测。多款游戏限速启动仍超过 3 秒，FPS 进入完整场景时仍有长帧。 / No phone, Safari, Firefox, physical controller or screen reader in this round. Several throttled starts still exceed 3 s. FPS retains a long frame before deployment. |

### 启动对照 / Startup comparison

本地同机 390×844 触屏模拟，10/5 Mbps、40 ms 延迟、CPU ×4。每种入口各一次。从源模块入口到同一画面的打包入口，按同一时点记录标题和点击后等待。开发时的对照与下方独立 L1 抽测分开，不能推断公网提速幅度。

Local 390×844 touch emulation, 10/5 Mbps, 40 ms latency, 4× CPU throttling. One sample for each source and bundled entry, with matching title and action milestones. These development pairs are separate from L1 and do not predict public-network timings.

| 游戏 / Game | 脚本请求 / JS requests | 标题 / Title (s) | 点击后 / After action (s) |
|---|---:|---:|---:|
| jelly-pandas | 246 → 3 | 24.45 → 6.40 | 1.75 → 0.82 |
| Rally | 249 → 1 | 19.35 → 12.99 | 4.01 → 3.64 |
| LubanBridge | 248 → 1 | 7.25 → 3.60 | 未测 / Not sampled |
| OneScroll | 248 → 1 | 15.04 → 5.88 | 5.69 → 3.98 |

《封神》按地图分段准备。相同限速下实测可操作时间 32.22 → 18.54 秒。故意阻断后台构建时，古道续档在地图备齐之前保留标题，未进入空地图。 / FengshenChronicle stages its maps. Time to interaction fell from 32.22 to 18.54 s under the same throttling. With the worker blocked, a trail save waited on the title until its destination was complete.

独立桌面采样使用 1280×800 窗口，就绪后等待 3 秒，采集 4 秒动画帧间隔。FiveRegiments、TeaHorseRoad、SnowTemple、Wulin 的 p95 均为 4.3 ms，最长分别为 4.7、8.3、4.5、29.2 ms。FPS 的 p95 为 8.3 ms，但最长为 929.5 ms。首次预绘试验见 [FPS/QUALITY.md](../FPS/QUALITY.md)。这些是入口采样，不能代表实战帧率，也没有替换品质工具的原始记录。

Serial 1280×800 samples collected four seconds of animation frame intervals three seconds after initial readiness. FiveRegiments, TeaHorseRoad, SnowTemple and Wulin measured p95 4.3 ms with maxima of 4.7, 8.3, 4.5 and 29.2 ms. FPS reached p95 8.3 ms and a maximum of 929.5 ms. See its warm-up comparison above. Entry sampling does not measure combat or replace the quality runs.

## 2026-12-25 · 首轮回归 / Initial regression

29 款游戏全部通过引擎副本检查和 3802 项 Node 测试。本地 Pages 构建在 Windows Chrome 159、RTX 5090 Laptop、D3D11 上分别加载到首屏。独立页面没有未捕获异常或失败的游戏资源请求。只检查本机构建，未推送或更新线上。此轮未测手机真机、Safari、Firefox、实体手柄、读屏软件与 WebGPU。

All 29 copies passed their checks and 3802 Node tests. The local Pages build opened in separate Chrome 159 contexts on Windows (RTX 5090 Laptop, D3D11) with no uncaught exceptions or failed game requests. This is local evidence. Physical phones, Safari, Firefox, hardware controllers, screen readers and WebGPU were not tested in this pass.

场景验收与首屏检查分开统计。21 款通过项目验收脚本（含支持 GPU 模式的测试），两款在补充独显路线通过。其余保留原图和阈值，逐项复核差异。通用品质扫描与其他任务并行，F1、L1 受软件渲染和主机负载影响，不能用于比较设备性能。表中列出自动项的失败编号，真机和人工项另计。

The scripted routes passed for 21 titles, including opt-in hardware runs. Two additional hardware checks are marked separately. Screenshot references and thresholds were left intact. Concurrent SwiftShader runs are diagnostics only. F1 and L1 do not establish device performance. The quality column lists failed automated IDs, excluding manual and device-only checks.

| 游戏 / Game | Node | 场景 / Route | 通用检查 / verify | [品质 / Quality](QUALITY-CHECKLIST.md) |
|---|---:|---|---|---|
| [CanalWatch](../CanalWatch/QUALITY.md) | 84 | PASS | TIME | E2 |
| [FengshenChronicle](../FengshenChronicle/QUALITY.md) | 92 | PASS | PASS | L1,I1 |
| [FivePhases](../FivePhases/QUALITY.md) | 70 | PASS | ABORT | I1 |
| [FiveRegiments](../FiveRegiments/QUALITY.md) | 525 | 图差 / diff | TIME | F1 |
| [FPS](../FPS/QUALITY.md) | 211 | GPU | TIME | F1,I1 |
| [InquestScrolls](../InquestScrolls/QUALITY.md) | 50 | PASS | WASM | L1 |
| [IroncladBlitz](../IroncladBlitz/QUALITY.md) | 31 | 图差 / diff | TIME | I1 |
| [jelly-pandas](../jelly-pandas/QUALITY.md) | 104 | PASS | TIME | F1,L1 |
| [JY](../JY/QUALITY.md) | 310 | GPU† | ABORT | L1,E2 |
| [LanternShadows](../LanternShadows/QUALITY.md) | 120 | PASS | PASS | OK |
| [LoveElective](../LoveElective/QUALITY.md) | 178 | 图差 / diff | PASS | T3,F1,I1,E2 |
| [LubanBridge](../LubanBridge/QUALITY.md) | 56 | PASS | PASS | L1 |
| [MechanismCity](../MechanismCity/QUALITY.md) | 69 | PASS | PASS | I1 |
| [NezhaSea](../NezhaSea/QUALITY.md) | 51 | PASS | PASS | OK |
| [NightWardens](../NightWardens/QUALITY.md) | 29 | PASS | PASS | T2,E2 |
| [NineProvinces](../NineProvinces/QUALITY.md) | 378 | PASS | PASS | F1,L1,E2 |
| [OneScroll](../OneScroll/QUALITY.md) | 87 | GPU‡ | ABORT | F1,I1,A1,A2,E3 |
| [OperaDrums](../OperaDrums/QUALITY.md) | 59 | PASS | PASS | OK |
| [PeachCreek](../PeachCreek/QUALITY.md) | 92 | PASS | PASS | E2 |
| [Rally](../Rally/QUALITY.md) | 84 | GPU | TIME | F1 |
| [SandScroll](../SandScroll/QUALITY.md) | 39 | PASS | PASS | OK |
| [Shanhai](../Shanhai/QUALITY.md) | 356 | PASS | TIME | F1,L1 |
| [SkyboundPress](../SkyboundPress/QUALITY.md) | 92 | GPU | TIME | F1,I1,A2 |
| [SkyforgeBlitz](../SkyforgeBlitz/QUALITY.md) | 31 | 图差 / diff | PASS | I1 |
| [SnowTemple](../SnowTemple/QUALITY.md) | 183 | GPU | TIME | F1 |
| [StarBanner](../StarBanner/QUALITY.md) | 70 | PASS | PASS | F1 |
| [TaiwanMahjong](../TaiwanMahjong/QUALITY.md) | 38 | 图差 / diff | PASS | E2 |
| [TeaHorseRoad](../TeaHorseRoad/QUALITY.md) | 80 | 图差 / diff | TIME | F1,I1,E2 |
| [Wulin](../Wulin/QUALITY.md) | 233 | PASS | INPUT | L1 |

- GPU† 金庸群侠传使用 --native-gpu --capture 验证坏档保护、重开及开场。软件设置页仍有图差和截图超时。 / JY passed recovery and opening on the native capture route. The software settings comparison and screenshot timeout remain separate.
- GPU‡ 墨印徽州的软件渲染在第二个页面等待续档超时。独立副本只调整浏览器启动和日志，原操作跑通三色合卷、续档和结局。 / OneScroll timed out opening another page in software. A separate hardware run with only launch and logging changes completed the same route, including saves and the combined ending.
- 图差 / diff — 原基线比较超限。PNG 标识对应自动截图，不表示所有交互已验收。 / Existing reference exceeded. This is not a full gameplay pass.
- TIME — 工具截图或外层进程超时。ABORT — 记录到中止的请求。WASM — 见洗冤笔录引擎笔记 14。INPUT — 通用按键不足以满足像素变化检测。 / Timeout, interrupted request, WebAssembly MIME issue (InquestScrolls note 14), or insufficient visual response to generic inputs, respectively.

复查要点 / Follow-up observations

- 主干与升级版在同机上复现了多项相同的截图差异。《钢铁狂潮》战场 2.27% → 2.17%，《天穹轰炸》4.47% → 4.69%，《茶马古道》3.328% → 3.330%，《島夜雀室》规则页均为 4.43%。这些值各自相对旧基准图，不能解读为两版直接图差。 / Both revisions exceeded these references. These rates compare each run to its original golden, not one run to the other.
- 《千机巧匠》重排后 390 宽的四个标题按钮高约 49 CSS 像素，320 宽约 46。模拟断开美术请求后，《千机巧匠》《墨印徽州》《封神》通过触控重试回到可玩标题。 / On a desktop touch profile, Mechanism City targets measured about 49 and 46 CSS px high at 390 and 320 wide. The three titles recovered from blocked artwork by tapping Retry.

通用 verify 有 14 款通过。29 款都采集了自动品质项，其中 4 款全部达标。两类结果与各自的游戏路线分开记录。四款依赖源码字节校验的游戏在 Windows 检出时固定 LF 换行，保留原有摘要校验。

The general verifier passed for 14 titles. Four of the 29 met every automated quality check. The table tracks these separately from the individual game routes. Four games pin LF on Windows for byte-sensitive source files and retain the original digest checks.

## 复跑 · Reproduce

硬件模式需要可用的独显或集成显卡。指定本机 Chrome 的可执行文件为 `CHROMIUM_PATH`，给通用检查传一个尚不存在的目录。默认检查仍按原方式使用软件渲染。 / Set `CHROMIUM_PATH` to Chrome for hardware runs. Supply a fresh output directory. Default verification still uses software rendering.

```sh
node tools/verify-native.mjs ../native-evidence
node tools/quality.mjs FPS --native-gpu --no-write --json
node --test tools/field-bundle.test.mjs
```

从干净的 LF 检出恢复副本。每款的构建命令、存档约束和基准图说明见各自 README。浏览器验收使用仓库锁定的 Playwright。不要以工具验证代替设备验收。

Use a clean LF checkout and restore the copies. Follow each README for its package build, saves and baselines. Browser checks use the repository's pinned Playwright. These checks do not establish device performance.

```sh
npm install --ignore-scripts --no-package-lock
npx playwright install chromium --only-shell
node tools/engine-files.mjs hydrate
node tools/check-engine-copies.mjs --commit cb6e72e1a232a1fc286035f053b1d065e3c8ed68
node tools/check-standard.mjs --strict
node tools/capability-matrix.mjs --check
node tools/duplication.mjs --check
node tools/engine-notes.mjs --check
npm run check:showcase
cd SandScroll
node --test test/*.test.mjs
node vendor/egret.mjs check
node test/accept.mjs
```
