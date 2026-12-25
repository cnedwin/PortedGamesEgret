# 品质验收 · Quality — 汴京·漕运风云 · Bianjing · Tides of the Canal

## 7.5.0 · 独显复查 / Hardware follow-up

标题画未加载时可原地重试，恢复网络后实点复核。

A failed title painting can be retried in place. The reconnect route exercised the button.

Windows · Chrome 159 · RTX 5090 Laptop · D3D11 · 2026-12-25. [复跑条件 / Conditions](../docs/EGRET-7.5.md).

- 首屏帧时间 / F1 — p95 4.3 ms over 961 frames
- 限速首屏 / L1 — 4.4 s to the first playable screen, 1.3 MB
- 本次未达标的自动项 / Failed automated checks — L1

## 7.5.0 · 2026-12-25 本地回归 / Local regression

引擎副本检查通过，Node 84/84，Windows Chrome 159 独显打开本地发布包首屏。场景验收 **PASS**，通用 verify **TIME**，自动品质 **E2**。本轮真机未运行。下方保留历史记录。

Engine copy checked. Local Pages startup passed on Chrome with an RTX 5090 Laptop GPU. No phone run in this pass. Earlier results follow. [结果说明 / Test key](../docs/EGRET-7.5.md).

本轮未达标的自动项，含并行软件渲染采样 / Failed automatic checks, including concurrent software-rendered samples.

- E2 资源失败有错误界面和重试 · A failed file shows an error and a retry — 3 files refused; no uncaught error; no error screen with a retry

## 2026-12-15 版本与范围 · Build and scope

本轮按 [QUALITY-CHECKLIST.md](../docs/QUALITY-CHECKLIST.md) 分项复查。完整战役、短流程、模拟输入和真机采样分开记录。以下结果来自本机或局域网，未验收线上部署。旧版《漕河守闸》的完整质量表收在本文后半部分。

These checks follow the [quality checklist](../docs/QUALITY-CHECKLIST.md). Full playthroughs, focused routes, emulated input and physical device samples are recorded separately. This report covers local and LAN builds. It does not establish public deployment status. The original *Canal Watch* checklist follows the current results.

### 四塔新版 · Current tower build

| 项目 · Item | 版本 · Version |
|---|---|
| Egret Rebuild 7.2.6 / esbuild 0.28.2 | `ae9cdef4c91847a6694d1d07277a66910f3e0c0b` |
| 启动 / 河景 / 配乐 · Entry / river / score | `game-YSL65LJS.mjs` / `chunk-ABFGTLVR.mjs` / `score-Y7HEUDAL.mjs` |
| [清单 · Manifest](bundle/manifest.json) SHA-256 | `2e3ea107101994a18460c8fb7b871687e9eaf0d649781cd2c2f779a8753f17b5` |

#### 回归与画面 · Regression and visuals

- **规则 · Rules**　82 项 Node 测试通过。三卷战役、两档难度、四种策略（含锣哨）和四个种子共 96 局。只去掉 `hit` 事件新增的 `level` 和 `from` 后，127,510 条事件和各局结算的序列化结果与上一版一致。

  All 82 Node tests passed. The 96 simulations covered three chapters, both difficulties, four strategies including gong posts and four seeds. Omitting only the new `level` and `from` fields on `hit`, all 127,510 events and match results serialized identically to the previous build.
- **浏览器 · Browser**　默认包通过 Chromium 153 / SwiftShader 的 57 项经典验收和战役交互短测。标题、地图和结算截图与原基线差异为 0.00%、0.17%、0.01%。十种视口的 220 个控件均命中且无重叠，短横屏指令区最小控件高度为 44.67 CSS px。

  The default build passed 57 classic checks and a short campaign route in Chromium 153 with SwiftShader. Title, map and result images differed from the unchanged baselines by 0.00%, 0.17% and 0.01%. All 220 targets across ten viewports registered without overlap. The shortest command control in compact landscape measured 44.67 CSS px.
- **点选 · Selection**　Edge 159 / Metal 模拟 430×775 与 775×430 触屏。四种塔、各三级，`plot-5` 的塔身和铭牌共 45 处点选全部成功，其中 42 处超出原塔位热区。覆盖 1.8×、2.79×、3.5×、捏合、拖动、转屏和点空白收起。

  Edge 159 on Metal emulated touch at 430×775 and 775×430. All 45 taps on towers and badges at `plot-5` worked across four tower types and three levels, including 42 outside the old target. Checks included 1.8×, 2.79× and 3.5× zoom, pinching, dragging, rotation and tapping empty ground to dismiss.
- **锣声 · Gong**　Edge 源码入口检查了常速、三倍速、静音和减弱动画。三座锣哨只在敌人受减速时触发锣波，静音时未启动锣声音源。

  Edge checked the source entry at ×1, ×3, muted and with reduced motion. The three gong posts pulsed only while enemies were slowed. The gong audio source stayed silent when muted.
- **展示图 · Gallery**　Edge 159 / Metal 使用默认包 `?lang=zh&seed=13`，1152×648、DPR 2。封面为首波火箭飞向敌船，暮色图为第四波按住上闸时的锣波和投石。沿用原标题图。中英文展示页在 1440 与 393 CSS px 宽度均可浏览三张 2304×1296 图，无横向溢出。中文桌面试玩入口进入了 3D 战场。

  Edge 159 on Metal captured the default build at 1152×648 and DPR 2 with seed 13. The cover shows a fire arrow in wave one. At dusk in wave four, holding the upper sluice reveals the forecast during a gong pulse and stone throw. The title image is unchanged. Both languages displayed all three 2304×1296 images at 1440 and 393 CSS px without horizontal overflow. The Chinese desktop play link opened the 3D field.

#### 桌面河景开销 · Desktop river cost

M4 Pro 的 Edge / Metal 模拟 430×775、DPR 3，河景 793×1430，4× MSAA。固定首卷十塔战局，每波每版本各 5 轮，每轮 64 帧。WebGL2 每 8 帧计时，表中为每帧均值，绘制和三角形数含阴影。只测 3D 层，本场未布置锣哨。

Edge on Metal on an M4 Pro emulated 430×775 at DPR 3 with a 793×1430 river buffer and 4× MSAA. Each build ran five sets of 64 frames per wave with ten towers in chapter one. WebGL2 timers covered eight frames per query. Per-frame means include shadows. This test isolates the 3D layer and uses no gong posts.

| 上一版 → 四塔版 · Previous → current | GPU (ms) | 绘制 · Draw calls | 三角形 · Triangles |
|---|---:|---:|---:|
| 第四波 · Wave 4 | 1.421 → 1.605 | 67 → 76 | 259,674 → 267,063 |
| 第五波 · Wave 5 | 1.437 → 1.572 | 67 → 72 | 266,748 → 275,000 |

33 个脚本共 1,597,645 → 1,615,729 字节，Node 逐文件 gzip（等级 9）后为 558,090 → 566,078 字节。含页面、样式和题图的 36 个可分发文件共 1,796,489 字节。实际首屏流量取决于异步加载与缓存。

The 33 scripts grew from 1,597,645 to 1,615,729 bytes, or 558,090 to 566,078 bytes with Node gzip at level 9 per file. All 36 distributable files, including HTML, CSS and title art, total 1,796,489 bytes. Startup traffic depends on deferred loading and caching.

#### 首卷真机 · Rainbow Bridge on iPhone

iPhone16,2（iOS 27.2.1），SafariDriver 局域网默认包，种子 35182。竖屏 430×775，河景 793×1430。只计同一波交战期间 3D 帧号变化的浏览器回调，保留全部长帧。各波次栏为有效 FPS / 帧间隔 p95（ms）。

SafariDriver used the default bundle over LAN on iPhone16,2 with iOS 27.2.1, seed 35182, a 430×775 portrait viewport and a 793×1430 river buffer. Effective FPS counts browser callbacks where the 3D frame advanced within the same live wave. All long intervals are included. Wave columns show FPS / p95 in ms.

| 布阵 · Setup | 交战秒数 · Combat s | 全卷 · All | 第四波 · Wave 4 | 第五波 · Wave 5 | 后两波 · Waves 4+5 | 后两波 >50 ms · Late gaps |
|---|---:|---:|---:|---:|---:|---:|
| 四塔同场，含截屏 · All four types, screenshots | 113.569 | 45.90 / 32 | 40.26 / 37 | 35.90 / 38 | 37.73 / 38 | 43/1,979 |
| 沿用三类塔，战斗中未截屏 · Three types, no combat captures | 99.920 | 44.11 / 33 | 37.08 / 44 | 36.91 / 43 | 36.97 / 43 | 63/1,647 |

第一局 79 次可信单指操作，第三波后放大到 1.8× 再复位。运抵 12 船，击退 104 人，第五波城防归零。第二局沿用上一版三类塔布阵，88 次单指操作，运抵 12 船，击退 116 人，城防剩 12，获两星并解锁第二卷。两局均无脚本或 HTTP 错误。两局操作、布阵和截屏不同，不能用来单独衡量新版开销。留证后核实测试标签页关闭、原页面和竖屏恢复、服务退出。

The first run used 79 trusted single touches, including 1.8× zoom and reset after wave three. It delivered 12 barges and defeated 104 raiders before the wall fell in wave five. The second run used the previous three-type layout and 88 single touches. It delivered 12 barges, defeated 116 raiders and unlocked chapter two with 12 lives and two stars. Neither run logged script or HTTP errors. Input, layout and screenshot timing differed, so the runs cannot isolate the cost of the update. After saving evidence, checks confirmed closure of the test tab, restoration of the original tabs and portrait orientation, and service shutdown.

### 上一版性能优化记录 · Previous build performance

| 项目 · Item | 版本 · Version |
|---|---|
| Egret Rebuild 7.2.6 / esbuild 0.28.2 | `ae9cdef4c91847a6694d1d07277a66910f3e0c0b` |
| 启动 / 河景 / 配乐 · Entry / river / score | `game-I4USGGOZ.mjs` / `chunk-RO6572XO.mjs` / `score-Y7HEUDAL.mjs` |
| 上一版清单 · Previous manifest SHA-256 | `b73548b74d9720e05600c464c8ea4792d20f5a3fa8067180f7c8a03670d489e7` |

#### 首卷 iPhone 对照 · Rainbow Bridge on iPhone

在同一台 iPhone16,2（iOS 27.2.1）上，SafariDriver 从局域网加载默认包，种子 35182，每版各一局。竖屏 430×775，河景 793×1430，未开启减弱动画。最终包结算后核实 DPR 3，河景与 1080×1946 的界面均使用 WebGL2。表中依次是旧包重测、河景与界面优化、复用升级面板、修复状态栏空白。

SafariDriver completed one LAN run per build on the same iPhone16,2 with iOS 27.2.1 and seed 35182. Each used a 430×775 portrait viewport, a 793×1430 river buffer and full motion. A post-run check of the final build confirmed DPR 3 and WebGL2 for the river and 1080×1946 HUD. Columns track the fresh baseline, river and HUD optimizations, panel reuse and the status text fix.

每格为**有效 FPS / 帧间隔 p95（ms）/ 超过 50 ms 的占比**。同一波交战中，相邻浏览器帧回调之间的 3D 帧号变化计一次更新。合计汇总原始样本，含触控、建造、截屏和全部长帧。

Each cell shows **effective FPS / p95 interval in ms / share over 50 ms**. An advance of the 3D frame counter between consecutive callbacks in the same live wave counts as one update. Totals pool the samples, including touch, construction, screenshots and all long intervals.

| 波次 · Wave | 旧包 · Baseline | 首轮 · First pass | 面板 · Panel | 最终 · Final |
|---|---:|---:|---:|---:|
| 记录 · Run | `before` | `after2` | `after5` | `after7` |
| 入口 · Entry | `IS6LB6QM` | `LQ45MGTQ` | `JPQPOIKE` | `I4USGGOZ` |
| 1 | 52.97 / 21 / 0.42% | 55.75 / 21 / 0.39% | 57.10 / 20 / 0.38% | 54.99 / 22 / 0.34% |
| 2 | 47.18 / 27 / 1.45% | 51.18 / 25 / 1.18% | 49.73 / 26 / 1.10% | 52.29 / 25 / 1.11% |
| 3 | 40.05 / 42 / 3.79% | 39.26 / 55 / 5.53% | 39.94 / 39 / 3.39% | 43.57 / 32 / 2.11% |
| 4 | 37.30 / 40 / 3.78% | 39.07 / 51 / 5.47% | 37.47 / 44 / 4.33% | 38.29 / 39 / 3.10% |
| 5 | 28.18 / 73 / 8.67% | 38.02 / 50 / 4.94% | 35.24 / 53 / 5.47% | 38.76 / 37 / 2.67% |
| **4+5 ×2** | 32.03 / 58 / 6.27% | 38.40 / 51 / 5.14% | 36.13 / 50 / 5.00% | 38.60 / 38 / 2.81% |
| **全卷 · All** | 39.96 / 41 / 3.40% | 44.20 / 39 / 3.21% | 43.65 / 35 / 2.67% | 45.53 / 33 / 1.71% |

- 旧包至最终包，后两波战斗采样 45.333 → 45.125 秒，平均敌人数 8.70 → 5.63，截屏 3 → 1 次。自动化读取状态到触控开始的中位间隔为 110.5 → 487 ms。战况和操作时机不同，单局对照无法分离代码与温度的影响。

  Late-wave combat time was 45.333 s on the baseline and 45.125 s on the final build. Mean enemy counts fell from 8.70 to 5.63 and screenshots from three to one. The median delay from an automation state read to touch start rose from 110.5 to 487 ms. Different battles and input timing prevent isolating code or thermal effects.
- 排除与截屏请求重叠的区间后，第四波基本持平（38.33 → 38.29 FPS），第五波为 29.54 → 39.42 FPS。合计 33.33 → 39.03 FPS，超过 100 ms 的间隔为 20/1,403 → 3/1,709。此算法也排除了正常渲染时间，仅作参考。

  Excluding screenshot requests left wave four nearly flat at 38.33 → 38.29 FPS. Wave five went from 29.54 to 39.42 FPS. Together they averaged 33.33 → 39.03 FPS with 20/1,403 → 3/1,709 gaps over 100 ms. This secondary check also excludes normal rendering time.
- 排除截屏重叠后，再按波次和同屏敌人数逐个整数分组，以每组两版较短的时长为共同权重。第四波小幅退步，第五波改善。每版各一局，敌人位置、塔级和特效仍可能不同。

  After excluding screenshot overlaps, we grouped intervals by wave and exact enemy count, weighting each group to the shorter duration shared by both builds. Wave four regressed slightly and wave five improved. Each build had one run with potentially different positions, tower levels and effects.

  | 波次 · Wave | 每局加权秒数 · Weighted seconds per run | FPS | p95 (ms) | >50 ms |
  |---|---:|---:|---:|---:|
  | 4 | 11.471 | 40.12 → 38.48 | 35 → 38 | 2.079% → 2.271% |
  | 5 | 14.769 | 29.53 → 38.62 | 71 → 37 | 8.504% → 2.448% |
  | 4+5 | 26.240 | 34.16 → 38.56 | 53 → 37 | 5.205% → 2.371% |

- 最终包用 86 次可信单指操作获得两星，城防 9，运粮 12 船，存档与战报一致。留证后关闭测试页，核对原有页面、竖屏和服务退出。另四次 USB 会话中断，均留证并独立核实清理，未纳入统计。

  The final run used 86 trusted single touches and earned two stars with nine lives and 12 deliveries. The save matched the report. After saving evidence, the team closed the test tab and verified the original tabs, portrait orientation and service shutdown. Four interrupted USB sessions were excluded. Each had separate evidence and cleanup checks.

#### 画面与回归 · Rendering and regression checks

- **河景 · River**　只剔除视野外的街区、树木和倒影，完整保留阴影投射物。按太阳光和半球光计算双面材质，沿用九点阴影采样。两档的分辨率与 DPR 规则、MSAA、阴影图尺寸、粒子、人流和动画频率均不变。

  Camera culling skips offscreen streets, trees and reflections while retaining all shadow casters. Double-sided shading uses the sun, hemisphere light and nine shadow taps. Both presets retain their resolution and DPR rules, MSAA, shadow atlas sizes, particle and crowd counts, and animation rates.
- **桌面对照 · Desktop comparison**　M4 Pro 上用 Edge / Metal 固定模拟、时间、镜头和画质，十组河景涵盖横竖屏、2.65 倍缩放和高画质。12,247,060 个像素中有 22 个相差一个色阶，阴影三角形数均未变。每场景每版本 4 轮，每轮 64 帧，WebGL2 每 8 帧计时。首卷第四、五波竖屏河景每帧 GPU 耗时中位数分别为 1.379 → 0.984 和 1.348 → 0.835 ms，横屏为 1.221 → 0.840 和 1.156 → 0.805 ms。

  Ten paired river frames in Edge on Metal matched simulation state, time, camera and quality across both orientations, 2.65× zoom and the high preset. Only 22 of 12,247,060 pixels differed by one code value. Shadow triangle counts matched. An M4 Pro ran four sets of 64 frames per build and scene with eight-frame WebGL2 timer queries. Median river GPU time per frame for waves four and five fell from 1.379 to 0.984 and 1.348 to 0.835 ms in portrait, and from 1.221 to 0.840 and 1.156 to 0.805 ms in landscape.
- **界面 · HUD**　按布局缓存按钮纹饰和全景塔位。准备中、失败或像素密度不适合时保留矢量图，高亮或放大中的塔位也用矢量图。单独切换纹饰缓存，三组截图的 RGB 平均绝对差为 0.027–0.043（满量程 255），单通道最大差 110。桌面 Edge 固定旧河景，首轮的第四、五波 HUD 每帧上传的 `bufferSubData` 字节数平均减少 51.9% 和 66.8%。桌面第四波打开十次升级面板，新建视图从 10 个降至 1 个。

  Static button ornaments and unzoomed plot badges use layout-specific textures. Vectors cover pending or failed requests, unsuitable densities and highlighted or zoomed plots. Three screenshot pairs toggling the ornament cache alone had mean absolute RGB differences of 0.027–0.043 out of 255 and a peak channel difference of 110. In desktop Edge with the original river, mean HUD `bufferSubData` bytes per frame fell 51.9% and 66.8% in waves four and five on the first pass. Opening the upgrade panel ten times in a desktop wave-four test created one view instead of ten.
- **状态栏 · Counters**　面板版第五波曾截到银两空白。此后仅为银两、城防、粮船和水位启用 `retainLastText`，在新字就绪前显示旧字，数值和无障碍标签照常更新。Edge 脚本执行建造、升级并改写八次模拟数据。更新后首次绘制界面时，四项合计空白次数从 34 降至 0。

  A wave-five capture of the panel build showed a blank silver counter. The only subsequent change enabled `retainLastText` for silver, lives, deliveries and water to keep the previous text visible until the next is ready. Values and accessible labels keep updating. An Edge script built and upgraded a tower, then changed simulation values eight times. Across the four counters, blanks on the first HUD draw fell from 34 to zero.

上一版通过 71 项 Node 26.7.0 测试、57 项经典验收、战役交互短测和十种视口的 22 个热区检查。旧包与首轮的 15 局脚本重放中，83,007 步序列化状态和 22,767 个事件全部一致。后续未改模拟逻辑。

The previous build passed 71 Node 26.7.0 tests, 57 classic checks, a short campaign route and hit testing for 22 targets in ten viewports. Across 15 scripted replays, the baseline and first pass matched on 83,007 serialized steps and 22,767 events. Later changes left simulation code untouched.

36 个可分发文件合计从 1,769,058 增至 1,778,405 字节。Node 逐文件 gzip（等级 9）后为 731,031 → 735,166 字节。首屏流量取决于异步加载和浏览器缓存。

The 36 distributable files grew from 1,769,058 to 1,778,405 bytes, or from 731,031 to 735,166 bytes with Node gzip at level 9 per file. Startup traffic depends on deferred loading and caching.

### 优化前的验收记录 · Earlier build results

下列桌面战役、短测和首卷 38.87 FPS 均来自旧包。上面的性能对照使用单独重测的基线。

The desktop campaign, short checks and 38.87 FPS chapter run below used the earlier build. The performance comparison above uses a separate baseline run.

| 项目 · Item | 旧包 · Earlier build |
|---|---|
| 启动 / 河景 / 配乐 · Entry / river / score | `game-IS6LB6QM.mjs` / `chunk-VPV53XCF.mjs` / `score-FFDBVJNH.mjs` |
| 旧清单 · Previous manifest SHA-256 | `faf25c384f84a26d1f64fba0bd6b3498c815cd1b22de7d56c2d5ff7ea2a48be7` |

#### 桌面战役与浏览器回归 · Desktop campaign and browser checks

macOS 27.2.1 arm64 · Node 26.7.0 · Playwright 1.63.0 · Chromium 153.0.8010.12 / SwiftShader · Edge 159.0.4402.55 / Metal

| 范围 · Scope | 验收方式与结果 · Method and observations |
|---|---|
| 完整战役 · Full campaign | Edge，种子 13，殿前都虞候，三倍速。Playwright 用 `ui.point()` 取按钮坐标，再用鼠标逐次点击。默认包与源码入口均打完三卷十五波、六次急报。刷新后两次均保留三卷解锁和四阶将领。 · Playwright used mouse clicks at native button coordinates in Edge. With seed 13 and the Marshal at ×3, both builds completed all fifteen waves and six incidents. All three chapters and rank four persisted after both reloads. |
| 战役星级 · Campaign ratings | 默认包 2 / 1 / 1，源码入口 2 / 2 / 2。相同种子下，实际点击时机仍会影响结果。 · The production run earned 2 / 1 / 1 stars and the source run earned 2 / 2 / 2. Input timing still matters with the same seed. |
| 规则与产物 · Rules and build | Node 26.7.0，63/63。覆盖双闸、船距、登陆、急报、四种败因、存档迁移、音频、投影和产物哈希。 · All 63 tests passed, including gates, vessel spacing, landings, incidents, four loss conditions, migration, audio, projection and bundle hashes. |
| 经典演武 · Challenges | 无头 Chromium + SwiftShader，`?view=2d`，57/57。标题、地图、结算的截图差异分别为 0.00%、0.04%、0.00%。胜败检查使用预设战局。 · All 57 checks passed. Title, map and result baselines differed by 0.00%, 0.04% and 0.00%. Preset outcomes exercise results. |
| 战役界面 · Campaign UI | 无头 Chromium + SwiftShader，默认包和源码入口均通过。`?quality=low&lang=zh&seed=3` 使用转运使，覆盖视角、塔位投影、触摸建造、长按取消、开关闸、粮船、侧渠、将令、事件、暂停和解锁。为检查急报与结算，脚本缩短了波次并设置末波状态。 · Both entry points passed. The Steward route checks camera movement, plot alignment, emulated touch, gate holds and cancellation, shipping, spillway, skill, incidents, pause and unlock. The script abbreviates waves and sets up the final outcome. |
| 旋转和热区 · Resize and targets | 英文战役十种浏览器视口，包括 568×320、932×320、393×852 和 1280×800。逐一核对 12 个塔位和 10 个指令控件的中心命中及边界。指令区没有遮挡塔位，10 个指令控件宽高均至少 44 CSS px。 · All 22 targets hit correctly at their centres and fit the stage in ten emulated sizes. The ten command controls measured at least 44 CSS px on each axis and did not overlap plot targets. |
| 地图切换与回退 · Scene changes and fallback | Edge / Metal 连续切换战役、双闸截漕与守城，共 12 次。已上传几何体数重复为 24 / 21 / 21。模拟河景 WebGL 上下文丢失后自动切到平面图，可继续建造、开波。 · Across twelve mode changes in Edge on Metal, uploaded geometry counts repeated at 24 / 21 / 21. Simulated WebGL context loss switched to the flat map. Building and wave calls still worked. |
| 展示图 · Gallery | Edge 159.0.4402.55，`?source=1&lang=zh&seed=13`，1152×648 CSS px，DPR 2。首卷第一波、第四波按住上闸预判和新标题均从实际页面截取。中英文展示页在宽 1440 和 393 CSS px 下均能打开三张 2304×1296 WebP，无横向溢出。点击试玩可进入 3D 战场。 · Edge captured wave one, a wave-four upper-gate hold and the title directly from the source entry. Both gallery languages opened all three images at both widths without horizontal overflow. The play link reached the 3D field. |

#### iPhone Safari 真机 · Physical iPhone Safari

##### 横竖屏短测 · Short orientation checks

iPhone16,2，iOS 27.2.1，Safari 27.2，DPR 3。SafariDriver 从局域网加载默认包，初次观察到标题已就绪为 359 ms，松开「入汴守河」后 1,506 ms 观察到战场。这一轮没有限速，不能据此判定 L1。

The default build ran over LAN on iPhone16,2 with iOS 27.2.1 and Safari 27.2 at DPR 3. SafariDriver first observed the title ready at 359 ms and the field 1,506 ms after releasing the campaign button. This unthrottled sample leaves L1 ungraded.

| 路线 · Route | 视口 / 河景像素 · CSS viewport / river buffer | 采样 · Window | 有效帧率 · Effective FPS | 有效帧间隔 · p95 / max | >50 ms | 每帧绘制 / 三角形中位数 · Draws / median triangles |
|---|---|---:|---:|---:|---:|---:|
| 竖屏第一波 ×1 · Portrait, wave 1 | 430×775 / 793×1430 | 5.705 s | 56.62 | 20 / 23 ms | 0 | 36 / 161,610 |
| 横屏第二波 ×2 · Landscape, wave 2 | 932×320 / 1430×490 | 3.805 s | 53.61 | 22 / 25 ms | 0 | 39 / 167,760 |

- 31 个步骤含观察和合成事件，另统计到 27 次可信 `touchstart`。完成三座塔、补派粮船、上闸预判暂停与松手、开侧渠、暂停恢复、急报选择、转屏和第二波。结束时击退 14 人、运粮 2/3、城防 18。未见脚本或资源错误。
  The 31 steps include observations and synthetic input. The browser recorded 27 trusted touch starts. The route built three towers, dispatched grain, held and released a gate, opened the spillway, paused and resumed, chose an incident response, rotated and reached wave two. It ended at 14 raiders defeated, two deliveries and 18 lives with no recorded script or resource errors.
- 可信单指输入验证了「拉近」到 1.8 倍、拖动和平移复位。SafariDriver 尝试双指时最多同时检测到一个触点。另用页内合成 PointerEvent 验证缩放至 1.772 倍并正常松开，真实双指仍未验证。
  Trusted single-touch input verified 1.8× button zoom, pan and reset. SafariDriver delivered at most one simultaneous contact. Separate synthetic PointerEvents reached 1.772× and released cleanly. Physical two-finger pinch remains unverified.

##### 首卷五波完整通关 · Full five-wave Rainbow Bridge run

同一台 iPhone 在另一次测试中通过局域网打开默认包，竖屏 430×775，河景缓冲区 793×1430。首卷「虹桥晓渡」使用种子 35182，SafariDriver 完成 94 次可信单触点操作，五波均自然结束。战报与浏览器本地存档一致。获得两星，剩余城防 13，击退 117，截船 14 次，12 船粮到港，失粮和溃堤均为零。解锁「汴河雨汛」，殿前都虞候升至二阶。未记录到脚本或资源错误。

A separate LAN run used the same iPhone and default bundle in portrait at 430×775 CSS pixels with a 793×1430 river buffer. SafariDriver issued 94 trusted single-touch inputs with seed 35182. All five waves of Rainbow Bridge played to completion. The report and local save agreed on two stars, 13 lives, 117 raiders defeated, 14 interceptions, 12 deliveries, no lost barges and no breaches. Bian River Flood unlocked and the Marshal reached rank two. No script or resource errors were recorded.

| 波次 · Wave | 倍速 · Speed | 波内采样 · Combat time | 有效帧率 · Effective FPS | 帧间隔 p95 / 最长 · p95 / max | >50 ms |
|---|---|---:|---:|---:|---:|
| 1 | ×1 | 17.827 s | 52.56 | 22 / 484 ms | 4 |
| 2 | ×1 → ×2 | 16.582 s | 47.40 | 26 / 518 ms | 9 |
| 3 | ×2 | 15.932 s | 40.55 | 45 / 529 ms | 27 |
| 4 | ×2 | 17.092 s | 30.31 | 78 / 597 ms | 37 |
| 5 | ×2 | 26.932 s | 29.00 | 72 / 748 ms | 62 |
| **合计 · Total** | ×1 / ×2 | **94.365 s** | **38.87** | **42 / 748 ms** | **139** |

只统计同一波交战期间的相邻采样，排除备战、波间休整与急报。浏览器帧回调之间的场景帧号发生变化，计一次有效更新。五波共 3,668 次，除以 94.365 秒得 38.87 FPS。第四、五波降至约 30 FPS。波内计时包含触控、建造和截屏，保留全部长帧。未单独测量截屏开销，最长 748 ms 的原因尚未定位。前两波的独立短测不计入本表。

The table counts adjacent samples within the same active wave, excluding preparation, breaks and incidents. An advance in the scene frame counter between browser callbacks counts as one update. The five waves yielded 3,668 updates over 94.365 seconds, or 38.87 FPS. Waves four and five ran at about 30 FPS. The sample includes touch input, building, screenshots and all long intervals. Screenshot overhead was not measured separately and the cause of the 748 ms maximum remains unknown. The earlier short checks are excluded.

##### 收尾与范围 · Cleanup and limits

两次测试均先保存证据，再关闭测试标签页，核对原有标签页句柄及初始竖屏方向，结束隔离会话。未安装 App。首卷长测仅使用单触点。真实双指、中端机表现、独立 GPU 耗时、系统读屏器和手机扬声器实听仍未验证。本轮未完整重跑旧版自动量表。

Both runs saved evidence before closing the test tab. The original tab handles and portrait orientation were verified and the isolated sessions ended. No app was installed. The full chapter used single-touch input only. Physical pinch, mid-range performance, isolated GPU time, system screen readers and phone speaker playback remain unverified. The historical automated checklist was not repeated in full.

### 战役平衡 · Campaign balance

`node CanalWatch/tools/campaign-balance.mjs 100` 按每卷、每策略使用种子 1–100，初始为一阶殿前都虞候，步长 0.05 秒。下表每格为 100 局中守住的局数，三卷共 2,100 局。脚本逐卷独立开局，末行险峻战役只用于规则压力测试。

Each cell counts wins over seeds 1–100 with a rank-one Marshal and a fixed 0.05-second step. The 2,100 simulations start each chapter independently. The last row exercises a harder simulation configuration available only in the rules tool.

| 策略 · Policy | 虹桥晓渡 · Rainbow Bridge | 汴河雨汛 · Bian River Flood | 东水门夜守 · East Water Gate |
|---|---:|---:|---:|
| `idle` 不布防 · No defence | 0 | 0 | 0 |
| `build` 只建造升级和提前叫波 · Build, upgrade and call early | 58 | 0 | 0 |
| `novice` 每 2.5 秒决策 · Act every 2.5 seconds | 100 | 77 | 6 |
| `open` 全程开闸 · Leave gates open | 100 | 100 | 17 |
| `managed` 择机截船 · Time the gates | 100 | 97 | 63 |
| `harbour` 在择机截船基础上扩建一次码头 · Time gates and upgrade the dock once | 100 | 95 | 84 |
| `managed` 险峻模拟 · Hard simulation | 100 | 76 | 23 |

末卷 `open` 的 83 局失败均因旗舰进城。`managed` 将该数字降至 37。扩码头在第二卷的胜局少于 `managed` 两局。以上仅反映这些脚本策略与种子的差异。

In the final chapter all 83 losses with open gates came from flagship leaks. Managed gates reduced that count to 37. In chapter two the dock plan won two fewer runs than managed gates alone. These observations apply to the scripted policies and seeds.

### 如何复查 · Reproduction

在仓库根目录执行。先安装依赖，再还原本作的引擎副本。浏览器验收使用仓库的 Playwright 和 Chromium。完整流程从 [本地启动](README.md#run) 进入，全新浏览器存储、种子 13、殿前都虞候，逐卷完成五波后点击「续行下一卷」，末卷结束再刷新并检查「选关与将领」。星级取决于布防、急报和操作时机。

Run from the repository root. Install dependencies, then restore the game’s engine copy. Browser checks use Playwright and Chromium. To repeat the full route, [start locally](README.md#run) with fresh storage, seed 13 and the Marshal. Complete five waves per chapter and choose **Next chapter**. After the final report, reload and check **Chapters**. Star ratings depend on placements, choices and timing.

```sh
npm install --ignore-scripts --package-lock=false
node tools/engine-files.mjs hydrate --game CanalWatch
npx playwright install chromium
node --test CanalWatch/test/*.test.mjs
node CanalWatch/test/accept.mjs
node CanalWatch/test/campaign-browser.mjs
node CanalWatch/test/campaign-browser.mjs --source
node CanalWatch/tools/campaign-balance.mjs 100
node tools/check-standard.mjs CanalWatch --strict
node tools/check-showcase.mjs
node tools/capability-matrix.mjs --check
git diff --check
```

---

## 历史基线 · Historical baselines — 漕河守闸 · Canal Watch

以下记录对应旧版的画面、存档和规则。涉及首屏、F1、F2 或硬件帧率的数值只适用于当时的版本和测试条件。

The following records describe earlier art, saves and rules. Startup and timing figures belong to the dated builds and conditions below.

### 2026-11-21 经典守城平衡 · Original standard defence balance

在 `CanalWatch/` 内运行 `node tools/balance.mjs 12`。Node 22，种子 1–12。 · Run `node tools/balance.mjs 12` from `CanalWatch/`. The original run used Node 22 and seeds 1–12.

| 打法 · Way of playing | 寻常 守住 · Normal held | 寻常 平均星 · stars | 险峻 守住 · Hard held | 险峻 平均星 · stars |
|---|---|---|---|---|
| 按计划建 12 座、升级、关闸 · the plan, upgrades, gates | 12/12 | 3.00 | 12/12 | 2.00 |
| 不关闸 · no gates | 12/12 | 2.83 | 12/12 | 1.92 |
| 不升级 · no upgrades | 0/12 | 0 | 0/12 | 0 |
| 只建前 6 座 · half the plan | 12/12 | 1.33 | 1/12 | 0.08 |
| 全是弩楼 · crossbows only | 0/12（到第 9 波） | 0 | 0/12（到第 7 波） | 0 |
| 每波都提前叫 · every wave called early | 12/12 | 2.75 | 5/12 | 0.42 |

按 [QUALITY-CHECKLIST.md](../docs/QUALITY-CHECKLIST.md) 验收。自动项来自 `node tools/quality.mjs CanalWatch --no-write --json`，另有独立浏览器和真机验收；未覆盖的项目不计通过。· Automatic checks, independent browser acceptance and physical device results are distinguished.

### 测量环境 · Where it was measured

- 日期 · Date: 2026-11-26；Egret Rebuild `8e70dcb3a8a0b40c9966483c92cb9f691a1cefd8`。
- 软件渲染 · Software: Windows / Node 26.7.0 / headless Edge 158 / SwiftShader, 1280×800; start-up 10/5 Mbps, 40 ms RTT, CPU ×4.
- PC 真机 · Device: Windows, headed Edge 158.0.4370.33, ANGLE NVIDIA GeForce RTX 5090 Laptop GPU, 1280×800, real mouse input via automation.
- 手机真机 · Device: Samsung Fold7 SM-F966U1, Android 17, Chrome 157.0.8103.78, Adreno 830, WebGPU; internal display 873×325 and 411×813 CSS pixels, DPR 2.625; trusted touch events via device browser.
- 帧时间使用浏览器 rAF 间隔，非 GPU 单独执行时间。· Frame cadence is browser rAF, not isolated GPU time.

### 结果 · Results

| 编号 · Item | 标准 · Standard | 方式 · How | 结果 · Result | 测量 · Measured |
|---|---|---|---|---|
| T1 | 触屏走完主流程 · The whole game by touch | 真机 · device | 短关通过 · challenge pass | Fold7 five-wave lower route plus standard setup and pause, not full twelve-wave standard |
| T2 | 触控区 ≥ 44×44 CSS px · Touch targets ≥ 44 × 44 CSS px | 自动 · automatic | 达标 · pass | 8 controls, all at least 44×44 |
| T3 | 不误触下拉刷新和双击缩放 · No pull-to-refresh or double-tap zoom | 自动 · automatic | 达标 · pass | overscroll held, touch-action none, double-tap zoom off |
| F1 | 桌面帧时间 p95 ≤ 16.7 ms · Desktop frame time p95 ≤ 16.7 ms | 自动 · automatic | 未达标 · fail | p95 25.1 ms over 201 frames |
| F2 | 中端手机帧时间 p95 ≤ 33 ms · Mid-range phone frame time p95 ≤ 33 ms | 真机 · device | 未运行 · not run | Fold7 only (flagship, not mid-range): p95 16.7 ms |
| L1 | 首屏 ≤ 3 s（10/5 Mbps、40 ms、CPU ×4） · Start-up ≤ 3 s (10/5 Mbps, 40 ms, CPU ×4) | 自动 · automatic | 达标 · pass | 1.6 s to the first playable screen, 2.6 MB |
| O1 | 横竖屏与窗口尺寸 · Orientation and window sizes | 自动 · automatic | 达标 · pass | 1280×800, 390×844, 844×390, 768×1024 and live resizing: fits, no errors |
| I1 | 中英文全可切换，英文下无中文 · Both languages; no Chinese left in English | 自动 · automatic | 达标 · pass | html lang "en", no Chinese in page text or names |
| I2 | 画布上的字也随语言切换 · Words drawn on the canvas follow the language | 人工 · manual | 已检查 · checked | Native Chinese/English title, picker and field screenshots; 51-check browser suite |
| I3 | 长英文不溢出 · Long English does not overflow | 自动 · automatic | 达标 · pass | no page text cut off at 390 px in English |
| A1 | 键盘可到达控件，焦点可见 · The keyboard reaches controls; focus shows | 自动 · automatic | 达标 · pass | Tab → "漕河地图" (focus drawn by the game) |
| A1m | 只用键盘走完主流程 · The whole game by keyboard alone | 人工 · manual | 未运行 · not run | Keyboard route with deterministic outcome fixture passed, not manual full normal game |
| A2 | 读屏读出主要按钮 · A screen reader names the main buttons | 自动 · automatic | 达标 · pass | 8 named controls, e.g. button "寻常", button "险峻", button "双闸截漕" |
| A3 | 尊重 prefers-reduced-motion · prefers-reduced-motion is honoured | 自动 · automatic | 达标 · pass | the code reads prefers-reduced-motion or offers a setting |
| S1 | 存档损坏不崩溃 · A broken save does not crash | 自动 · automatic | 达标 · pass | unreadable text; started without an uncaught error (keys: canal-watch) |
| S2 | 存档版本不匹配不崩溃 · A save of another version does not crash | 自动 · automatic | 达标 · pass | a save from a newer version; started without an uncaught error (keys: canal-watch) |
| S3 | 存储不可用不崩溃 · Refused storage does not crash | 自动 · automatic | 达标 · pass | storage refused: started without an uncaught error |
| S4 | 存档出问题时提示并可重开 · A save problem is told and a fresh start offered | 人工 · manual | 自动覆盖 · automated | Corrupt save notice and fresh start passed acceptance |
| E1 | 无控制台错误 · No console errors | 自动 · automatic | 达标 · pass | 0 errors |
| E2 | 资源失败有错误界面和重试 · A failed file shows an error and a retry | 自动 · automatic | 未达标 · fail | 1 files refused; no uncaught error; no error screen with a retry |
| E3 | 切到后台再回来不出错 · Hidden and shown again without errors | 自动 · automatic | 达标 · pass | no errors; the game or the engine loop watches visibility |
| E4 | 切回后声音和计时正常 · Sound and timers right after coming back | 真机 · device | 未运行 · not run | Pause/resume time and independent toggles verified; actual speaker/return audio not listened to |

### 人工与真机结果 · By hand and on devices

#### 迁移前后 · Migration regression

- 旧版 b5628eb：26/26；只换引擎后 8e70dcb3 上的旧 UI：26/26。四种窗口、四类界面留存了 16 张对照截图。· 26/26 before and after the engine-only transition, 16 comparison screenshots.
- 新原生 UI：35/35 Node；51/51 浏览器，三张视觉基线（标题、开局、结算）独立复跑像素差异 0.00%。四视口真实交互冒烟均通过；地图与塔位最大偏差 <0.02 CSS px。· 35/35 Node, 51/51 browser, 0.00% differences against three reviewed baselines, four layout smoke routes.
- 原版规则 `src/sim/`、`src/saves.mjs` 与美术资源未改。原本 552 行 CSS 变为 11 行（非空行）；所有可操作界面由 `game.show` 原生视图绘制。 · Rules, save format and assets unchanged; 552 nonblank CSS lines reduced to 11; native views own all interaction.

#### 真机短关结果 · Physical-device challenge

| 设备 · Device | 路线 · Route | 波次 · Waves | 剩命 · Lives | 上/下截船 · Upper/lower | 登陆/拦下/漏兵 · Landed/stopped/leaked | rAF p95 | >50 ms |
|---|---|---|---:|---|---|---|---:|
| PC RTX 5090 | Upper | 5/5 win | 19 | 10 / 0 | 26 / 26 / 0 | 4.3 ms, 4.4 ms in preparation | 2 (~99.9 ms) |
| Fold7 landscape | Lower | 5/5 win | 7 | 0 / 9 | 26 / 17 / 9 | 16.7 ms | 0 |

- PC：标准战场 11/11 操作验收，上闸五波完整路线 10/10；×3 由实际 UI 设置，模拟时间 333.3 s，五波 rAF 约 238–239 FPS，观察到两帧 99.9 ms，未定位为引擎或业务原因。· Physical mouse controls, natural five-wave upper route, no game state injection.
- Fold7 横屏：20/20；短关全程由可信触摸输入，52 次 touch start / 208 个可信指针事件，模拟时间 355.85 s；每波 1160–1826 帧样本，约 60.33 FPS，最大 16.7 ms；结算全部五项数值一致，标准存档未改变。· Physical landscape touch controls, a complete lower route and matching scorecard.
- Fold7 竖屏：13/13；411×813 CSS，23 次触摸开始，92 个可信指针事件，正常建造、预览、升级、出售、设置存储与暂停恢复通过；无需滚动即可操作，未专门验证实际竖屏滚动。· Portrait standard setup and settings; no separate physical scroll gesture.
- 两台设备均为最终候选，核对 26/26 关键文件哈希且没有页面或控制台错误；真机输入通过自动化工具完成，不是玩家盲测。· 26/26 file fingerprints matched on both devices, zero app errors, automated actual-device input.
- 自动品质工具 F1 在并行运行时为 33.4 ms，单独复跑 25.1 ms，均高于 16.7 ms 软件基准；真实 GPU 的主流程符合上表。这不是对 GPU 执行耗时的归因。· F1 software-rendered title target was not met; real GPU measurements are separate.
- E2：拒绝一项装饰标题图资源，无未捕获异常，但没有单独重试按钮；标题可用性与装饰图缺失接受标准不同。· A refused decorative title image does not crash; the standalone retry check still fails.
- 未覆盖：标准 12 波两种难度完整真机手动战斗、低/中端设备、系统读屏器和扬声器实听、PC 两次长帧归因。· Full physical twelve-wave runs on both difficulties, low/mid-range devices, actual screen-reader and speaker listening, and PC long-frame attribution remain unverified.

### 2026-11-27 引擎更新回归 · Engine refresh regression

本轮先对同一游戏源码的引擎候选 `b1f275d7c208784f73824f20d8de4b093de3d00c` 完成实机和浏览器验收，再核对正式引擎提交的实际运行时字节。上面的完整质量表为历史基线，本轮不重新执行整个 `tools/quality.mjs` 自动量表。· The full table above is historical; this refresh uses focused regression and physical-device comparisons.

- Node `--test test/*.test.mjs`：35/35；`node test/accept.mjs`：56/56，无页面错误。既有截图标题 0.00%、地图 0.05%、结算 0.04% 差异，全部通过且不更新基线。新增验证 native panel 是语义按钮叶节点，移动设备模拟先触屏再点鼠标不串输入来源。· All tests pass; existing screenshot baselines retained, with the new native-role and mixed-input assertions.
- PC 真机 · Physical PC：Windows / Edge 158.0.4370.33 / RTX 5090 Laptop / WebGPU，1280×800 CSS，画布 1121×701。实际键盘 Enter 建塔位 5、鼠标建塔位 4，N 开第一波；两局均余银 189，塔位和地图布局一致。180 个 rAF 间隔 p95 4.3→4.3 ms，最大 12.6→12.5 ms，均无 >33.4 ms、零错误。同场景截图肉眼地图、塔和操作栏一致，敌人自然步进时间略有差异。· Matched foreground browser route and rendered scene; measured browser cadence, not GPU execution.
- Fold7 真机 · Physical Fold7：SM-F966U1 / Android 17 / Chrome 157 / Adreno 830，实际横屏 873×325 CSS，场地 backing 1073×603、UI 3652×1360；新版本确认 WebGPU，旧版本未单独读取后端。真实触控从标题、塔位 5、弩楼预览、明确确认（240→170 银）到暂停继续和第一波。场地和第一波各 121 个 rAF，p95 与最大值旧/新均为 16.7 ms，零页面错误。· Real touch input confirms the two-step purchase and controls; backend is recorded for the new build only.
- 边界 · Limits：本轮真机是回归短路线，不是新的完整十二波或双闸五波通关；胜败与分支存档仍由浏览器现有结果 fixture 及 Node 覆盖。不把真实旗舰机与中档设备、模拟尺寸或 GPU 执行时间混为一谈。#505 仅提供 WebGL2 retained layer，本作保持现有仅 resize 重画的 Canvas2D 美术，因此不声称 GPU 静态缓存速度提升。· Short physical regression, not a full campaign or GPU timer result.

正式副本 · Released engine copy：94bd70fb26b1f81794c9c6fbbb258c655fcd19df。官方工具重生成后，与实测候选的所有 356 个记录文件逐项校验 SHA-256，除 vendor/SOURCE.md 的正式版本标记外 355 个文件均完全相同（运行时、导入映射、页面均一致），因此上述实际验收适用于正式运行时代码。 · Official generation from main is byte-identical to the tested candidate except the provenance pin in SOURCE.md.

### 2026-11-28 WebKit 兼容回归 · WebKit compatibility regression

- 引擎副本 · Engine copy: `82561d6338a805f0e0459a2d5d42a284f9385b30` (official vendor tool).
- 环境 · Environment: Windows 上的 Playwright WebKit，iPhone 15 Pro 设备配置（393×659 页面视口、DPR 3），全新浏览器上下文及实际自动化触屏点击；改前 GitHub Pages，改后本地同一游戏目录。**不是 iPhone 或 iOS Safari 真机。** · Windows Playwright WebKit, iPhone 15 Pro device profile (393×659 page viewport, DPR 3), fresh context and actual browser touchscreen taps; public Pages baseline, local repaired build. **Not physical iPhone or iOS Safari.**
- 改前 · Before: 无 Web Audio 宿主时，Play 内置音频初始化报 AUDIO_HOST_UNAVAILABLE，无法进入。 · The built-in Play audio initialization failed with AUDIO_HOST_UNAVAILABLE on a host without Web Audio.
- 改后 · After: 实际触屏选择「寻常」，进入可读的首关地图和建造界面；无音频宿主仍可玩，有音频宿主的正常混音路径保留。 · Touching Normal entered the first map with readable UI. Gameplay continues on an audio-less host; the existing sound path is retained when available.
- 验证 · Evidence: title and post-tap screenshots visually reviewed; zero uncaught page errors, console errors and HTTP error responses on the repaired route. The directory's `node --test test/*.test.mjs` suite passed 35/35. 未改写旧的截图与帧率基线。 · Existing screenshot and timing baselines are unchanged.
- 范围 · Limits: 本轮为启动与代表性触屏路线，不是整局；没有测物理 iPhone、iOS Safari 音频、Safari GPU/帧时间、真机刘海区域或系统读屏。Windows WebKit 缺少 Web Audio 不代表实际 iPhone Safari 缺少 Web Audio。 · Startup and representative interaction, not a full session; no physical iPhone, iOS Safari audio, Safari GPU/frame time, physical notch or system screen reader was tested. Windows WebKit's absence of Web Audio does not imply the same limitation on an iPhone.

### 2026-11-28 线上二次回归：首波文字 · Public follow-up: first-wave captions

- 基线 · Baseline: Pages d1bcff69 在 Windows Playwright WebKit / iPhone 15 Pro 配置中，触控寻常进入地图后 1.18 s，倒计时和红色迎第一波按钮实际为空白；6.32 s 后自然显示，18 s 后仍显示。语义已有完整名字且无错误 / 拒帧。 · Both dynamic captions were visually absent 1.18 s into the map, although semantics were valid. They appeared by 6.32 s without intervention.
- 归因 · Cause evidence: 快速变化的整句文字在新原生光栅未完成时隐藏旧字；初次单靠等待就绪仍会遇到即时替换。 · The previous whole-string countdown and reward repeatedly superseded native label rasters; the first readiness gate alone was insufficient.
- 修复 · Change: 以原生叶子按钮容器和文字子节点分开稳定动作、计时上下文与数字，保留完整实时语义名称；仅第一批两个数字在 textReady 后保持 250 ms 可见时间，最长等待两秒，有状态变化或离开游戏即取消。模拟计时、奖励、选择、输入均未改变。 · Native button panel and separate numeric labels keep the context readable while numbers change. Initial numeric text readiness holds only the displayed value briefly (bounded at two seconds); phase changes or leaving clear the gate. Simulation, scoring and controls are unchanged.
- 候选 · Candidate: 同一配置本地实拍 1.1 s 后已见 "29 秒后第一波"、"迎第一波 +57"，而非空白。再实际触控叫波进入第一波，银钱、波次、敌人和进行中按钮可见，零 pageerror、console error、HTTP error。Node 39/39，包括中英词句拆分、限时和作废的 gate 测试。 · At the same 1.1-second sample both labels were visible; tapping the call action really began wave one with updated silver and visible raiders.
- 范围 · Limits: Windows WebKit，不含物理 iPhone、声音、完整十二波或真机帧率；候选尚待 Pages 发布后复核。 · Not physical iPhone, audio, twelve-wave completion or device performance testing. Public candidate check remains pending.
