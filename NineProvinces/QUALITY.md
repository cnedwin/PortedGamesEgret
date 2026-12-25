# 品质验收 · Quality — 九州烽烟 · Nine Provinces Ablaze

## 7.5.0 · 独显复查 / Hardware follow-up

标题保留出征入口并提供画卷重试。实测同时拒绝画卷和音乐后，关闭音乐提示再重载画卷。

The title stays playable. With art and music blocked together the test handled the audio prompt and retried the painting.

Windows · Chrome 159 · RTX 5090 Laptop · D3D11 · 2026-12-25. [复跑条件 / Conditions](../docs/EGRET-7.5.md).

- 首屏帧时间 / F1 — p95 4.4 ms over 961 frames
- 限速首屏 / L1 — 9.2 s to the first playable screen, 2.9 MB
- 本次未达标的自动项 / Failed automated checks — L1

## 7.5.0 · 2026-12-25 本地回归 / Local regression

引擎副本检查通过，Node 378/378，Windows Chrome 159 独显打开本地发布包首屏。场景验收 **PASS**，通用 verify **PASS**，自动品质 **F1,L1,E2**。本轮真机未运行。下方保留历史记录。

Engine copy checked. Local Pages startup passed on Chrome with an RTX 5090 Laptop GPU. No phone run in this pass. Earlier results follow. [结果说明 / Test key](../docs/EGRET-7.5.md).

本轮未达标的自动项，含并行软件渲染采样 / Failed automatic checks, including concurrent software-rendered samples.

- F1 桌面帧时间 p95 ≤ 16.7 ms · Desktop frame time p95 ≤ 16.7 ms — p95 299.9 ms over 56 frames
- L1 首屏 ≤ 3 s（10/5 Mbps、40 ms、CPU ×4） · Start-up ≤ 3 s (10/5 Mbps, 40 ms, CPU ×4) — 5.8 s to the first playable screen, 2.8 MB
- E2 资源失败有错误界面和重试 · A failed file shows an error and a retry — 2 files refused; no uncaught error; no error screen with a retry

## 南皮随行与城门石道 · Nanpi escort and the market streets

白鹭 7.2.6（`ae9cdef4`），发布入口 `main-WIJULOXF.mjs`。相对 #393，29 个 ESM 文件由 2,522,809 增至 2,544,837 字节，启动仍预加载 18 项。相同 Node gzip 设置下逐文件压缩，预加载部分从 817,204 增至 826,988 字节，增量 9,784 字节。线上实际传输量取决于协商的压缩方式和缓存。

- 阅阵距离内切换近景头部，随车护卫错开身形与步态。四人静止、转身时检查落脚。南皮常规编队高档 120,304 面，低档 67,904 面，均为 22 批。包含车轮的完整冲车为 3,172 / 2,396 面，沿用原材质图集。贴地烟尘在平地上逐帧检查下缘。低分辨率仍可见细须锯齿和近景模型分面。
- 游戏单测 376 项通过。浏览器主流程 58 项通过，战斗基线差异 0.56%。键盘和模拟手柄 14 项、战斗 HUD 12 项、战斗界面 28 项、原生缓存 8 项以及天下、战场的标记保留检查均通过。未重录基线。
- Mac，Edge 159.0.4402.55，Metal。检查 76 城街巷横屏 932×320、竖屏 390×844 及镜头移动时的地面间距，退出后战役数据一致。三档阅阵进出未改战局。跑过暂停、城门接触、恢复和退出。高画质标题页在 1280×800 下测得浏览器帧回调约 60.0 FPS，P95 为 16.8 ms。
- iPhone 15 Pro Max，iOS 27.2.1，Safari 27.2，自动低档 WebGL2。局域网 HTTP 候选包完成 44 次触控。横屏 932×320 下完成三档阅阵、四倍速破门、刘备开局、巡城、街巷、立券、治略，切到竖屏 430×775 后再进巡城并返回。已保存原图和触控记录、关闭测试页、核对自动化页清零并恢复方向。
- 手机局域网导航到探测到就绪约 11.34 秒，包含自动化等待。阅阵 57.2 FPS，天下首段 41.5 FPS、加载稳定后 59.7 FPS，巡城与街巷均为 60.1 FPS。四倍速交战连续四个约 5 秒窗口为 16.3、18.5、17.5、17.4 FPS，与上一轮相同，本地路径仍有明显慢帧。游戏帧率按帧计数增量计算，不能代替长期温升测试或公开站点实测。
- 质量脚本 T2 通过。SwiftShader F1 在并行验收时 P95 为 100.1 ms，独立复跑为 66.7 ms，目标 16.7 ms。L1 独立限速启动为 4.5 秒，目标 3 秒（10/5 Mbps、40 ms、CPU 四倍降速）。以上两项未达标，保留原门槛。

## 临阵、车队与街巷 · Officers, vehicles and street life

白鹭 7.2.6（`ae9cdef4`），入口 `main-FU5JQUBO.mjs`。打包器不再为每个函数保留调试名，调试时仍可用 `?raw=1`。与 #391 相比，ESM 总字节数从 2,575,588 降到 2,522,809，启动预加载从 19 项、2,327,396 字节降到 18 项、2,279,379 字节。以上为文件原始大小，不含单独加载的图片、音乐与地形工作线程。

- 主角、阵列、城街、车队都使用实时三维网格。衣料与旧木分别使用共享贴图，初次出现对应兵种时生成。固定南皮编组高档 120,072 面、低档 68,642 面，各 22 个兵模批次。冲车连同车轮高档 3,164 面，低档 2,436 面。车轮共用一个实例批次。近距离可见分面，开篇插画与游戏实景仍有差距。
- Node 366 项与仓库 59 项通过。构建校验、双语展示站、能力矩阵与引擎副本校验通过。Chromium SwiftShader 七组自动验收覆盖主流程、键盘与模拟手柄、战斗交互、缓存及画面复用。主流程 58 项通过，标题和设置截图差异均为 0，战场为 0.57%，沿用原有基线与阈值。
- Mac M4 Pro，Edge 159 Metal。发布包以 932×320 和 390×844 低档各走完 76 个街巷，核对地形、退出前后的存档与视角。巡城、换队和切换阅阵距离均未推进模拟。高档实点南皮部署、交战、暂停、城门近观、破门与退出。1280×800 开篇短测约 60 FPS，帧间隔 P95 16.8 ms。
- iPhone 15 Pro Max，iOS 27.2.1 Safari，自动低档 WebGL2。候选包局域网 HTTP 实测 44 次触摸，横屏 932×320，竖屏 430×775。完成三档阅阵、冲车、四倍速破门、刘备开局、街巷、签约、治略和竖屏巡城。阅阵 57.4 FPS，已加载天下 59.7 FPS，巡城和街巷均约 60.1 FPS。四倍速交战四段各约五秒为 12.6、13.9、11.8、14.2 FPS，局域网重负载掉帧仍未解决。
- 环境对照使用同一台手机、相同军令、四倍速与 `perfMeasure=1`。#391 的同一入口在局域网 HTTP 下为 13.5～16.3 FPS，在 GitHub Pages HTTPS 下约 60 FPS。环境差异同时影响界面更新、渲染与三维提交，无法据此认定单一原因。尝试合并慢帧的界面刷新后没有稳定改善，未带入发布包。连接对照有一次未建成会话，重试成功。各轮均核对原方向与测试页关闭状态，未安装测试包。
- 专项质量检查 T2 通过。SwiftShader F1 单独运行 P95 66.7 ms（目标 16.7 ms），与其他测试并发时为 83.4 ms。L1 限速启动 4.5 秒（目标 3 秒，10/5 Mbps、40 ms、CPU 四倍降速）。这两项与 #391 一样未达标。

## 主将题画、军阵与七十六城 · Illustrated opening and field inspection

白鹭 7.2.6（`ae9cdef4`）。发布图 `main-VKHKZ4KH.mjs`，30 个 ESM 文件合计 2,575,588 字节，19 项启动预加载。三张美术 WebP 独立加载，阅阵天空在第一次进入时才请求。未改引擎副本、存档结构与战斗数值。

- 原生开场菜单使用原创插画和题字。加载成功时暂停被遮住的世界绘制，退出恢复原场景。Edge Metal 人工阻断封面请求及模拟切入新征程后才返回，均可进入准备界面。城防与兵阵截图来自游戏内手动可达的 3D 镜头，阅阵的远天使用绘制在场景深处的贴图。
- 76 座城市的详模各用 3 批，最高 19,818 个三角面。南皮仅兵模高档 40,837 → 120,086 面，低档 21,352 → 66,956 面，低档 67 人、22 批。标牌仅提交避让后的落点，紧凑模式将隐藏文字移入固定包围盒，避免字形吸附让整幅界面持续重绘。没有移除名牌的交互、焦点或无障碍信息。
- Mac M4 Pro，发布包构建一致，353 项 Node 测试、58 项 Chromium / SwiftShader 主流程检查与仓库 59 项测试通过。更新了标题、设置与战场三个视觉基线，复测差异分别为 0.00%、0.00%、0.15%，阈值未修改。新增 `node test/battle-retention-accept.mjs` 检查紧凑和完整名牌同时出现时的交互边界与界面提交、阅阵远天显隐、返回和继续指挥。Edge Metal 另测巡城循环、阅阵切换与返回，确认巡览不改变战役，阅阵不改变战局。
- iPhone 15 Pro Max，iOS 27.2.1 Safari，自动低档，横屏 932 × 320，竖屏 430 × 775。局域网发布包实点阅阵、换队、开战、退出、刘备开局、平原巡城、换景、立券、治略、转竖屏和返回。战斗前 5 秒的首次复测只有 18.7 FPS，已加载的天下与巡城约 60 FPS。
- 独立真机计时复测开启 `perfMeasure=1`。暂停时 96 次界面更新全部复用，恢复头一段 156 次更新中 141 次复用。恢复后连续四段各约 4 秒，实测 35.9、34.0、34.7、34.2 FPS，RAF 间隔 P95 为 46、50、47、49 ms。部署、暂停仍有明显长帧。两轮预热时间和记录方式不同，不能据此计算帧率提升百分比或保证全局稳定 30。另一次 SafariDriver 首次连接失败，未打开游戏，重连后完成测量。每轮保存证据、核对测试页关闭与原方向恢复。
- Edge Metal 1280 × 800 高档首页约 60 FPS，319 个间隔 P95 16.8 ms。自动工具 `node tools/quality.mjs NineProvinces --no-write` 的 T2 通过，英文竖屏七个触控目标达到 44 × 44 CSS px。F1 软件渲染 P95 66.7 ms（目标 16.7），L1 限速启动 4.5 秒（目标 3 秒，10/5 Mbps、40 ms、CPU ×4），均未达标。

The title screen uses original generated art. The armies, buildings and terrain are rendered in real time with a painted sky behind the inspection view. The hardware run, software renderer and phone tests are separate. Physical Safari reached 34–36 FPS in four consecutive short combat samples after warm-up. Early combat reached only 18.7 FPS in another run. The software frame-time and throttled startup targets remain open.

## 七十六城、阅阵与市集 · City tour, inspection and fairs (2026-12-16)

白鹭 7.2.6，副本 `ae9cdef4`。默认发布图 30 个 ESM 块，共 2,562,186 字节，19 个启动预加载项。引擎副本未修改。原始过程截图与测试日志存放在仓库外。仓库内保留三张展示图和三张浏览器断言基线。

- Mac Apple M4 Pro，macOS 27.2.1。最终包 `node tools/launch-bundle/build.mjs --check`、348 项 Node 测试、`node test/accept.mjs` 56 项通过。后者为 Chromium SwiftShader，覆盖武将创建、存读档、战役、南皮部署与战斗、竖横屏。标题、设置和战场已按新画面更新基线，未改变比较阈值。
- Edge 159.0.4402.55，Metal。巡城按顺序走完 76 城并回到起点，关闭后战役 JSON 逐字一致。验过南皮阅阵、换队、回指挥、开战、Esc 和退出，阅阵前后战局 JSON 一致。最后的开局镜头调整前还单测了原生键盘 / 模拟手柄 14 项、战斗 HUD 12 项、战斗界面 28 项、静态缓存 8 项与名牌保留 5 项。这些浏览器脚本与 iPhone 真机结果分开计。
- 城景详模每城 3 批，最多 16,362 个三角面，远景 1 批最多 660 面。南皮部署时仅兵模低档由 24,013 降至 21,352 面，高档从 24,869 增至 40,837 面，批次由 12 增至 17。预算不含地形、UI 和阴影。开场固定镜头流入地形块从 29 减至 17（1280×800），37 减至 16（390×844）。前者同机截图中差值超过 40 的通道约 0.0082%，后者逐像素一致。
- 真实 iPhone 15 Pro Max，iOS 27.2.1，Safari 27.2，低档自动选择，横屏视口 932×320，竖屏 430×775。局域网默认包实点新征程、刘备、故事、平原、巡城、换城、时辰、市集、立券、治略、转竖屏及返回。平原出粟当日粮 15,000 → 13,200。另一次真机路径在改动开局定位前也覆盖南皮阅阵、切队、返回、鸣鼓开战和退出。只关闭本次创建的 Safari 标签，复核无匹配页面并恢复原方向。未安装 App 或 Runner。

| 5 秒窗口 / 5 s window | 游戏帧计数速率 / frames per second | rAF 间隔 p95 / ms |
| --- | ---: | ---: |
| 原版首页 / Previous title | 49.6 | 60 |
| 新首页 / Title | 56.4 | 17 |
| 原版平原入场 / Previous Pingyuan entry | 55.0 | 18 |
| 新平原入场 / Pingyuan entry | 51.6 | 23 |
| 新平原地形就绪 / After streaming | 60.1 | 18 |
| 巡城 / City tour | 60.2 | 17 |

同种子、同主公、同镜头的入场窗口仍有回退。不要用就绪后的成绩替换入场成绩。Safari 以 `egretGame.frames` 差值计速，p95 来自 rAF。短窗口不是长期帧率或 GPU 呈现帧数。手机接触点以实际事件位置校准，误触小地图的首次旧版记录已淘汰。未跑完整个 184–280 年代或长期热稳测试。

**仍待改善**　Edge Metal 桌面高档首页 1280×800 约 60 FPS，319 个间隔 p95 16.8 ms。仓库 `node tools/quality.mjs NineProvinces --no-write` 的独立 SwiftShader 指标 F1 旧版 33.4 ms，本轮 50.0 ms，目标 16.7 ms。L1 限速冷启动旧版 4.4 秒，本轮 4.5 秒（10/5 Mbps、40 ms、CPU ×4），目标 3 秒。T2 英文竖屏 7 个控件全部达到 44×44 CSS px。以上为最后调整开局选主公镜头之前的首页数据，未改检测阈值。模拟经济与非玩家势力边界见 [BALANCE.md](BALANCE.md)。

The release bundle passed 348 Node tests and 56 Chromium acceptance checks. Short physical-device samples distinguish early streaming from a settled view. The desktop SwiftShader frame budget and throttled cold start remain above target. No full historical playthrough or sustained thermal run was performed.

## 天下图软件渲染剩余成本 · Remaining software-rendering cost (2026-11-29)

已发布对照 `067087fddfe883f35d049dfcd1070ec3fb82d3d8` / 引擎 `80bd1ff2d75a49b7cf547ceb28fe376e8680b3c5`。固定已有画质档、镜头、地形与存档，以原生计时器抽样真实绘制，CPU 提交、GPU pass、RAF 间隔分开。以下零部件开关仅诊断，在每次 draw 后恢复，均不交付；各边际差异有遮挡交互，不可相加。 / Fixed published reference, same camera/quality and simulation. Native GPU timer samples actual rendering, not extra draws; CPU submission and browser frame intervals are distinct. Diagnostic visibility/feature switches are immediately restored and not shipped; marginal costs are not additive.

| 自动低档，435×272 · Auto low, fixed pixel size | 实际三角 / 调用 · triangles/draws | 原生 color GPU median ms | RAF P95 ms |
|---|---:|---:|---:|
| 完整原版 · Complete reference | 35,110 / 70 | 21.13–23.10 | 37.5–37.6 (one 41.7) |
| 暂时隐藏地形 · Diagnostic no terrain | 25,190 / 44 | 14.04 | 33.3 |
| 暂时隐藏植被 · Diagnostic no flora | 20,526 / 50 | 15.09 | 29.3 |
| 暂时关闭阴影 · Diagnostic no shadow | 35,110 / 70 | 21.78 | 38.0 |
| 暂时仅停自定义地面着色 · No custom ground | 35,110 / 70 | 22.59 | 41.6 |
| 暂时隐藏天空 · No sky | 35,110 / 69 | 21.73 | 37.6 |

- 此低档本来没有 shadow/post/depth-prepass。CPU native median 0.6–0.8ms、颜色 CPU 约0.2ms，UI retained；瓶颈是软件栅格执行与剩余浏览器合成/调度，不是新的提交重复。地形、植被分别贡献可观察边际，不能把二者时长相加。 / Low quality already has no shadow/post/depth pass. CPU submission is small; terrain and vegetation have separate measured marginal costs. The software frame cadence is not identical to isolated GPU execution.
- 独立中档（435×272 viewport，真实渲染261×163，三级级联保留）正常阴影中位45.94/53.98/50.38ms、深度预绘30.62/30.80/31.40ms、颜色50.70/61.32/54.17ms；暂停实时阴影仅供诊断，三阴影 pass 消失，整帧 P95 约150–163→91.7ms。关闭 post 的独立试验更慢且呈现路径不同，不当作收益。中档不是原低档基线。 / Separate medium-quality diagnostic retains three real cascades and reports all passes; neither disabling shadows nor disabling post is a production change. Native GPU median has three or four ready samples per window at this slow tier.
- 实测无裁剪平面时移除 GLSL 无效循环的 A/B/B/A 只在 QA shaderSource hook（严格匹配唯一路径并证明 scene.clippingPlanes 为空），四张截图 SHA 完全相同、actual GPU 中位20–22ms重叠，未见值得新增着色变体的可靠收益。不改公共引擎 shader、默认行为或预热；目前无证据证明新的引擎缺陷。 / The tightly scoped zero-clipping diagnostic changes no production source and found no consistent sufficient benefit. No speculative engine PR or variant proliferation.

### 原生植被实例按空间分组 · Native spatial flora batches

候选验证每瓦片每物种仍使用原完整顺序、实例矩阵/颜色、近远模型、原全局 prefix 比例；低16单位、其他档32单位空间批次做原生视锥剔除。实际默认仅在引擎检测为软件 WebGL2 时启用；硬件（包括 WebGPU）保留原批次。原完整 native sphere 作为距离准入依据，不拿更小的子球做新的距离裁减；有阴影投射时整组不以主相机视锥拒绝，保留离屏有效 casters。已验证 public instance arrays/`instanceVersion`、`worldBoundingSphere`、`frustumIntersectsSphere`；不改美术或质量档。 / The tested candidate reorganizes existing instance data into 16-unit low-quality or 32-unit higher-quality spatial batches. The shipping default enables this only on engine-detected software WebGL2; GPU paths retain the original batches. Preserve original global prefix, model, instance transforms, colors, source distance gate, and all eligible shadow casters. Native frustum culling does the actual work. The full hidden source is a CPU-side exact bound witness, never an additional visible draw.

| 同场景对照 · Matched scene | 原路径 · Old | 新 · Native groups |
|---|---:|---:|
| 低档 32 单位，total tris/draws | 35,110 / 70 | 26,842 / 78 |
| 低档 32 单位 color GPU median ms (A/B/B/A, two windows each) | 21.52 / 21.29 / 20.74 / 21.78 | 17.91 / 18.67 / 18.19 / 17.32 |
| 低档 32 vs16 total tris/draws | 26,842 / 78 | 23,918 / 88 |
| 低档 16 color GPU median ms | 32-cell 18–20 approx | 17.19 / 17.07 / 17.37 / 17.59 |
| 低档 16 RAF P95 ms | original 37.5–37.6 | 33.4 / 37.5 / 33.4 / 37.5 |
| 中档 32，影图 tris | 665,691 | 605,647 |
| 中档 32，depth-prepass GPU median ms | 31.25 / 30.91 | 23.03 / 23.27 |
| 中档 32，color GPU median ms | 50.72 / 50.54 | 43.92 / 42.68 |
| 中档 32，shadow GPU median ms | 45.12 / 46.20 | 44.20 / 42.89 |
| 中档 32，RAF P95 ms | 145.8 / 149.9 | 129.2 / 133.3 |
| 软件真实鼠标同路径拖图 (25.65 map units), end triangles | 38,149 | 24,601 |
| 软件真实拖图 P95 ms | 75 / 75 | 62.6 / 66.7 |
| 独显高档同路径 (1280×800) end triangles | 874,339 | 539,907 |
| 独显高档 P95 ms，actual RTX | 4.3 / 4.3 | 4.3 / 4.3 |

低档两轮四独立截图与 32/16 对照 SHA-256 完全一致 (`C2DEFF9E70AFC0E583FA965B0AC5E19F6EE2FAE1300E0869EFA1551B10A0D107`)；中档和RTX保留水波动态，实际画面对照城墙、草木、阴影无新差异，不宣称动态像素逐字节一致。低档隔离 color GPU 约21.3→17.3ms；native CPU约0.8→1.1–1.3ms，绘制调用增加是明确取舍。真实地图移动仍有长帧，但端点和游戏日相同、零错误；独显四窗无>50ms。 / Byte-identical fixed low-tier screenshots; animated water differs by time in the higher tiers, but visual comparison preserves geometry and shadows. Finer batches trade more draw calls and small CPU cost for fewer offscreen triangles. Active software movement still has long frames. No reduction in authored trees, shadows, density, LOD, geometry, vegetation materials or gameplay.

### 真机隔离发现绘制调用 tradeoff · Actual device policy and exact retention

实际 Fold7（SM-F966U1 Android17/Chrome158/Adreno830，外屏873×325、中档，同冻结候选完整 82 文件校验）发现硬件上三角形减少并不必然改善帧时间。第一次 A/B 固定洛阳提交446,933–447,145→407,217–407,429（三角 -39,716、draw123→158），原逻辑树23,425/芦苇153/566,936 triangles/73 地块一致，241 个 RAF P95/max 都16.7ms。实际拖动、双指、原生标记152 retained/0 submit及位移179.86px均正常。 / Physical matched A/B keeps exact logical flora and fixed map cadence; extra draw calls can nevertheless reduce the hardware budget in a dense battle.

南皮暂停真实转横屏后，开启组的两次 P95 都33.2ms，关闭两次16.7ms；反向顺序复跑同一镜头 x2670.54678/z568.76452/d95.37162、同五部队27,100兵、同83近地块63,117树/1,140芦苇，B CPU native render median/P95 4.4/5.7ms vs A2.7/3.6，B draw169/478,761 tris vs A140/754,373，B 268 vs A297 回调/5sec。A 后测温度反而更高31.9→32.2°C（B30.9→31.1），不能归因于测试先后。一次 A reverse CDP target binding 拒绝在普通 reload，设备安全恢复并用独立 context 重跑成功；未把拒绝当作游戏错误。四次完整路线均实际点城、拖捏、战斗推进、暂停锁定、物理转屏、Continue 读回原存档，文件校验实际82/82，无运行错误。 / The paused landscape Nanpi difference reproduced in reversed order with matching positions and troops; the draw-call tradeoff is real, not just a software GPU extrapolation. A controller binding refusal is separately recorded, followed by a genuine successful retry.

因此正式默认严格使用引擎 `isSoftwareRendered3D` 与 backend（无设备型号黑名单）选择软件 WebGL2 空间组，硬件路径保持原组/LOD；`perfFloraSpatial=0|1` 与 `perfFloraCell=16|32` 保留诊断。当前画质、规则、渲染分辨率策略不变。 / Shipping policy avoids the measured mobile regression rather than applying one spatial cutoff to every backend. The quality policy is unchanged.

空间组静止时另外按完全相同的 view x/z/d/forceDetail、实际 eye/frustum 和 scene worldVersion 保留 LOD 与 whole-parent culling，任何新/退地块、LOD/投影/相机/scene 变动立即 invalidates。真实 Node 红测24帧192 geometry writes/168 parent culls→0/0，独立 native RenderList 对照移动、resize、scene 位移、near/far hysteresis、forceDetail、加载/卸载保持同一 opaque/caster tuple 和 stats。仅在软件空间组启用，画面/世界仍正常每帧绘制；没有冻结动效。 / Exact equality retention avoids repeated CPU work without freezing rendering. Invalidation is covered by real native render-list equivalence.

**最终实际软件默认交叉复测。** 同候选软件 WebGL2 `softwareRenderer=true`，435×272 固定洛阳，A 显式关闭、B 默认不指定开关，A/B/B/A 四个独立 browser session、每次两个4.5秒窗口。A 35,110tri/70draw、color GPU median21.55/21.33/21.75/21.18ms、P95皆37.6；B 23,918tri/88draw、color18.20/17.89/17.65/17.62、P95 37.4/37.4/33.4/33.4ms。原生 submission median0.8–0.9→1.1–1.3，World update0.7→0.8–0.9；固定画面每组实际126–146间隔，四张截图同一SHA（C2DEFF…D107），未降低画质/分辨率、无任何运行错误。软件 native color 接近16.7ms 单 pass预算，整帧仍未达标。 / Final policy A/B compares the actual default software path with its explicit-off control. All four fixed screenshots retain exact bytes. GPU execution improves, while CPU submission increases slightly and the whole-frame cadence remains above 16.7ms.
**最终真实移动和硬件默认。** 软件最终 A/B 仍同25.6502单位与435×272，P95 75→62.6ms，max100→83.3、>50ms 65→47，目标几何38,149→24,601，零错误。RTX5090 硬件高档最终默认与原版的四独立本地冷启 A/B/B/A 标题3072.0/3077.9→3119.0/3109.5ms，首击210.7/215.5→199.9/206.2，P95皆4.3，960间隔/窗口、0>50。真实同路径拖图 25.6602 单位，1280×800，默认与显式关闭均98 draws/874,339 tris、P95 4.3、max8.4/8.3 ms。没有硬件性能回退证据，未声称首屏加速。 / Final spatial software drag improves, while hardware runs use identical original batches, geometry, quality and actual controls. Local cold starts do not establish CDN timing.
**软件限定后的实体默认路径验收。** Fold7 同中档、实际 WebGL2 `softwareRenderer=false`、URL 未指定诊断开关，83/83 文件精确校验，原生 123 draws/447,145 fixed-world tris 恢复，洛阳241个间隔 P95/max16.7ms。南皮同部队/镜头暂停时140 draws/754,373 tris，5秒301回调、P95/max16.7/41.4ms、0>50，native render CPU median/P95 2.5/3.4 ms、callback11.8/16.0ms，故实际回归恢复。标题1565.5ms、首次触摸48.7ms、之后63ms长任务保留，不声称冷启动改善。真实地图拖捏/名牌、转屏不重建宿主、返回 Continue 读回存档、音乐解码和地形 Worker、无浏览器/请求错误、8/8恢复，设备租约释放。 / The final hardware default was verified on the actual Fold7 without a diagnostic override, restoring the original batching and 16.7ms paused-battle p95. The known forced-path regression is resolved by the measured policy; startup and nearby long task remain honestly reported.
新检出的 Windows Git CRLF guide 文件使 `node vendor/egret.mjs check . --strict --json` 与 verify 在实际扫描之前失败（`sequence-markers.txt: a card starts with a front matter line ---`）。旧正式80bd LF 官方 CLI 在当前候选 cwd 实际 strict 228 files/62 imports/0 findings，可进行浏览器验收，不手改 vendor；该真实工具缺陷独立修复，待正式主干副本复测。 / Fresh CRLF checkouts expose a genuine engine guide parser issue; the same-pin official LF CLI executes the current game checks as intermediate evidence. Final vendored validation will use the official merged fix.
### 正式主干复测 · Official merged-engine rerun

引擎工具修复 [#604](https://github.com/cnedwin/Egret_rebuild/pull/604) 正式主干 `e632968d0611f67f76a458c6f7b83279481e0b73`，[M0 46221066313](https://github.com/cnedwin/Egret_rebuild/actions/runs/46221066313) 全部必需检查及四 Windows 分片通过，23/23 相关测试，正式构建、真实 CRLF GD13/EC05 2/2。官方 tool 生成同17入口355文件，发布 ESM 28 chunks/18 preload/2,313,979 B、`main-U5U53LMA.mjs`。637 文件 canonical 对照，旧 Windows 工作树原始换行造成491 raw差异、15 canonical差异；含同期主干实际 Gltf3D 运行模块和关联 chunk/index，因此重新跑正式整套游戏验收，而不冒称运行文件完全相同。 / The official engine fix merged; regenerated copies include a contemporaneous native glTF runtime update, so the final production bundle is not simply byte-identical to the earlier candidate and must be retested. No hand modification of vendor.

- 正式软件 A/B 同435×272、native `softwareRenderer=true`、原35,110/70调用 vs 23,918/88，color21.50/22.41→17.75/16.97ms，P95原41.6/37.6→33.4/33.4ms，CPU native0.8→1.3/1.1ms；两固定PNG SHA 完全同 C2DEFF…D107。这是正式引擎独立实际测量，不把颜色 pass 当完整帧。 / With the actual official engine, the same shader/render-size/software profile reproduces the exact image and reduced native color time.
- 正式 RTX 高档两条真实拖图均25.6602 map units、1280×800、98 draws/874,339 tris、P95 4.3ms、max8.4、0>50、零错误，默认硬件不变。 / Actual hardware off/default retain exact original geometry and frame cadence.
- 正式 Fold7 实体外屏中档默认（无 override），actual backend `webgl2`, `softwareRenderer=false`，83/83 delivered SHA，洛阳123draw/447,145 tris、241 RAF P95/max16.7；原 Nanpi 相同五部队/兵力/rig、暂停4.9秒，140draw/754,373 tris、300 callbacks /5s P95/max16.7/33.1，0>50，native render median/P95 2.6/3.3ms。实际标题1482ms、首触35.7ms、后续68ms长任务；marker152 retained、移动179.85px并正确提交、真实拖捏P95≤16.7、自然图302回调16.7；物理转横同宿主与时钟，Continue/autosave、Worker及音频解码/切换正常；0错误，8/8设备恢复，租约释放。 / The exact official pinned bundle again restores the measured hardware regression, with real phone controls, rotation, save/load and worker/music runtime checks. Only local pre-publish observation, not public timing or speaker listening.
**正式完整验收（e632968d）**：310/310 Node、56/56完整 browser、5/5 marker retention、13/13 native input、8/8 native cache、strict 228 files/62 engine imports/0 findings、普通 verify 8/8且无 engineWarnings；九配置天下图126/126、战场54/54，共180/180 自动零 findings/warnings。原截图基线 title/settings/battle 0.28%/0.44%/1.02%，未刷新原图或阈值；百年规则推演累计 tally 完全一致。仓库能力矩阵59 rows/24 games、294 notes/24 games、standard/duplication/showcase检查通过；其他两个项目已有缺验收/基线记录，本轮不改。 / The exact merged vendor passes all specified logic, browser, input, cache, ordinary, strict, screen and balance tests. The original screenshot baselines remain unchanged; shared repository checks pass with unrelated existing omissions reported.

正式 e632 实际180张截图由27张不裁切联系图全部目检，并按机型旧软件策略对照：4张文件逐字节相同、176张存在动态采样差异；实际城池、植被边缘、道路水面、战场布阵、HUD与安全区未见新回归。已有短横屏标题滚动和列表截行仍如原版；模拟屏幕不是物理设备。 / All formal screen captures were visually reviewed and compared with the previous policy; 4 files are byte-identical, the varying animated scenes are not claimed pixel-identical. No new visible regression found. Existing short-screen scrolling limits remain.

正式自动质量工具 14/16（Windows Chromium/SwiftShader）：F1 33.4 ms over136，比原同工具41.7ms改善，仍不达16.7；L1 post-load 4.9s/2.2MB，仍超过3s（原工具不计完整导航）。未修改品质阈值，F1 与 L1 未达标独立保留。 / Stock automatic quality still reports two genuine unmet targets; do not infer all-frame60fps or a new cold-start gain. Full campaign, physical inner Fold display, iPhone/Safari, physical controller/reader and speaker listening not run.
## 天下图及冷启动专项 · Realm rendering and cold startup (2026-11-29)

固定已发布基线 `160cab4fe2591a7df1f630ed1206fbf9385dbb96`，引擎 `f990b1f7`。原生单页及交付 A/B 使用同一候选 `94808baf`；只改变诊断开关，无画质、玩法、数据、存档、素材或音频内容变化。 / The fixed public baseline and candidate are identified separately; each isolated A/B uses the same candidate and changes only its diagnostic switch. No gameplay, save, art or audio change is used to speed up the comparison.

| 同条件测量 · Matched measurement | A 原路径 · Old path | B 新路径 · New path |
|---|---:|---:|
| RTX 5090 Laptop 原生 2D programPreparation，ms（raw，multi→single） | 1777 / 1910 | 356 / 362 |
| RTX 标题就绪，ms | 4551 / 4729 | 3088 / 3183 |
| RTX 实际首点击至配置，ms | 156 / 156 | 143 / 151 |
| 50 ms 每响应延迟的本地 RTX 标题，ms（raw→ESM） | 9478 / 9450 | 4771 / 4731 |
| 标题前完成资源（同本地，不含跨边界配乐） | 455 | 25 |
| 同本地传输量，B | 5,394,591 | 2,165,845 |
| Fold7 本机四轮 raw→ESM 标题，ms | 1654.2 / 1603.8 | 1409.5 / 1365.6 |
| Fold7 首次实际 pointerup→配置文字，ms | 33.3 / 35.8 | 51.2 / 33.1 |
| Fold7 固定机位/移动地图 P95，ms | ≤16.7 | ≤16.7 |
| SwiftShader 固定洛阳原生三角形提交（435×272，两档空间分批均开启） | 85,408 | 34,534 |
| 同机位原生颜色 pass GPU median，ms | 23.07 / 23.36 | 21.87 / 21.10 / 21.53 |
| 同机位整帧 P95，ms | 37.6 / 37.5 | 37.5 / 37.6 / 37.5 |
| 软件实际地图同路径鼠标拖动，目标位置三角形 | 83,566 | 38,149 |
| 软件实际拖动窗口 P95，ms | 75.1 / 100.1 | 75.0 / 91.6 |

- 独显实际 P95 4.3 ms 不变；本机固定延迟不是公网链路（HTTP 服务每响应延迟 50 ms，无人工带宽限制），手机本机 ADB loopback 未人工节流。Fold7 四次均有实际触点图、81 个文件指纹、地形 Worker 和 title/realm 配乐实际解码/转换、0 运行时或网络错误、8 个设备状态恢复；首击存在波动，不宣称同步提速。早期设备控制器 ADB snapshot 超时单独记录，后续四次独立成功。 / Real hardware steady P95 is unchanged. The fixed-response delay is local, not CDN timing. Fold7 actual touch, active terrain workers and decoded/transitioned music pass. No claim of faster first clicks or speaker listening.
- 原生统计及 `measureFrame` 只抽样真实颜色 pass（每 12 次渲染一次，10–11 ready queries per window），不额外绘制或同步阻塞。道路全地图源几何不简化，241,792 个原近路三角形的完整属性字节及绕序多重集一致；桥河远道同样保真。相同软件像素预算的三角形下降59.6%，真实 color median 小幅改善，整帧仍高于标准。单独隐藏地面/自定义地面/环境/UI 的诊断均不用于交付，未降低质量档。 / Native opt-in GPU timers cover actual draw calls, not RAF or additional readback. Road/river/bridge attributes and triangle winding are retained exactly, with native culling of off-screen batches. Whole-frame software performance remains a limitation; no hidden-layer diagnostic is a shipped quality change.
- 真实公网 PC 基线冷启动标题 5184/5056/11972 ms，Fold7 10726/1796/5724 ms；额外 Fold7 完整二级资源记录（4096 容量）title 5329 ms、452 请求、1,657,042 B gzip/H2 transfer；默认容量250条的早期样本不作图完整性判断。公网波动明显，不能将单次或一次均值当因果加速。 / Public baseline timings varied widely; a complete buffered-resource trial separates actual request counts from truncated observations.
- 原截图首次候选失败（title 3.91%）：相同开关开/关均有 pending=0 但仅2块地形的错误截图门槛；等待完整60块 footprint 后旧版及候选均为0.40% 差异。后续再次复现，查明本机 Playwright 的 `waitForFunction(async...)` 先对 Promise 对象判断真值而不等待实际布尔值。验收专用 `waitForCompleteTerrain` 显式等待每次 page.evaluate 的结果，并用公开 tileSize/viewDistance/tileAt 验证完整请求范围；未改2%阈值、原截图基线或游戏启动路径。 / Both variants can fail at 3.91% when a screenshot captures the incomplete footprint; the 60-tile map matches to 0.40%. A subsequent recurrence revealed that this Playwright implementation treats an async predicate's Promise as truthy. The test-only awaited evaluation loop checks the actual footprint instead; no baseline, threshold, or player startup change.

### 原生定位专项 · Native marker retention

候选引擎 `87cf50717b59c5f87cacda3af2cb33c80cdbc2a3`，同一软件 browser、同全空间分批、固定 435×272、真实暂停战役和同一可见可点击地名，最终位置、相机和尺寸完全稳定。A/B/B/A 四轮仅切换正式 API 的 `deferredPlacement`，没有隐藏、冻结或跳过标记更新。 / Four matched trials at the identical software resolution and fixed campaign camera, one actual visible interactive marker. The only switch is the native option; all marker work and hit testing remain active.

| 指标 · Measure | 即时定位 A · Immediate | 延后定位 B · Deferred |
|---|---:|---:|
| 4 sec native UI submitted | 62 / 61 | 0 / 0 |
| Native UI backpressure | 5 / 6 | 0 / 0 |
| Native UI retained | 0 / 0 | 116 / 118 |
| RAF P95, ms | 91.7 / 91.7 | 37.6 / 37.5 |
| RAF >50 ms | 61 / 60 | 0 / 0 |

真实鼠标拖动 25.65 map units：两边都达到同一目的地、地图日期不变、无 runtime errors。移动中 UI 有真实提交，P95 有波动；不可把静止提速外推为整场60FPS。首次会话的动态分辨率切换窗单独保留，不纳入上述 matched 表。原游戏正式红测 36 世界帧/33 提交/0 retained → `test/realm-retention-accept.mjs` 真实绿测 36/36 retained/0 提交，位置不变、真实鼠标点击地名、0 错误（5/5）。 / Actual mouse dragging and the resulting map position still work. In-motion rendering and variable frame intervals are reported separately; windows containing dynamic resolution changes are not mixed into the stable measurement. The real red/green test retains the exact marker geometry and real pointer activation.

- 实体 Fold7 候选 87cf（非正式公网）：Android17/Chrome158/Adreno830，平原地名实际82×44 CSS、安全区与顶部 HUD/小地图不重叠；同位置2.5秒 Play152 retained/0 submit、World153 frames、P95/max16.7 ms。点击地名打开城卡，真实拖动/双指后地名位移179.86px并正确重投影，移动窗口11/76次提交、双指另5次 backpressure；自然天下图5秒 P95/max16.7、0>50ms。南皮战场正常开始、暂停、实际转屏保留同 host/battle/clock，退出后从标题读回刘备184年/第30日/平原，存档一致。81/81实际文件校验、0错误、8/8设备状态恢复；title1432.6ms/首触54.4ms，邻近54/74ms长任务保留；真实 Worker/音乐解码正常，不声称已实听。 / The physical candidate test retains a visible interactive marker at the same geometry, redraws during real movement, and preserves the battle clock through actual rotation and campaign save/load. Device and runtime evidence is distinct from final public release.

### 本轮正式发布候选验收 · Current merged-engine acceptance

- 正式引擎 `80bd1ff2d75a49b7cf547ceb28fe376e8680b3c5`，两项引擎修复 [#598](https://github.com/cnedwin/Egret_rebuild/pull/598) 与 [#602](https://github.com/cnedwin/Egret_rebuild/pull/602) 已进入主干，最终严格 M0（[46213942811](https://github.com/cnedwin/Egret_rebuild/actions/runs/46213942811)、[46215179586](https://github.com/cnedwin/Egret_rebuild/actions/runs/46215179586)）均含 Windows 主检查和四分片、Linux/macOS。正式引擎与 ad5089 候选 Git 文件树一致；用官方工具重新生成 vendor 和 28 个 ESM chunk（18 个首屏预加载，2,311,027 B）。637 个源/运行/交付文件逐个 SHA-256 检查，只有 `vendor/SOURCE.md` 和 `bundle/manifest.json` 的版本来源改变，实际运行文件完全一致。 / Both engine fixes are merged, all required CI passed. The exact merged tree matches the tested candidate. The regenerated vendor and launch graph differ only in the provenance over the 637-file fingerprint.
- 正式版本 Node 304/304、软件浏览器 56/56、保留渲染 5/5、原生键鼠与模拟标准手柄 13/13、原生静态棋盘 8/8、官方普通验收 8/8、严格扫描 227 文件/61 导入/0 findings；百年数值推演累计结果与组合候选完全一致。原标题、设置、战场截图差异 0.28% / 0.44% / 1.02%，不替换基线。 / Formal tests repeat the original gameplay, input, marker, board, ordinary and strict routes plus unchanged simulation outcomes; no screenshot baseline replacement.
- 字节一致组合版九屏验收：天下图 126/126、战场 54/54，共 180 原图，0 failed/findings/engineWarnings；27 张不裁切联系图逐张复核。短横屏切语言后标题滚动位置、平板布阵下方滚动行部分可见，已对照旧截图确认原有行为；无新安全区或画面回归。这是浏览器尺寸覆盖，不是真机。 / Nine-profile matrix and visual review reveal no new layout or rendering regression. Two pre-existing scroll-viewport clips are retained; emulated screen sizes do not establish physical-device coverage.
- 正式自动品质工具 `node tools/quality.mjs NineProvinces --no-write --json`（Windows 实际 Chromium/SwiftShader，无独显；原工具 10/5 Mbps、40 ms、CPU ×4）：14/16 自动通过，F1 41.7 ms over 109 frames，仍高于 16.7 ms；L1 5.0 s、2.2 MB，超过 3 s。组合候选 L1 5.1 s / F1 41.7 ms；均如实保留。此工具 `openPage` 默认等 load 后，才由 `settle` 启动计时；不能当成完整导航时间，原版本不同模块加载方式也会改变该计时边界。 / The stock quality checker still fails F1 and L1, with both candidate and merged measurements reported. Its settle clock starts after the default load navigation, not at navigation start; direct matched navigation evidence is separate.

#### 完整导航与慢网 · Full navigation under the stock slow-network profile

同一 Windows SwiftShader、390×844 触屏浏览器，禁用缓存、模拟 10/5 Mbps、40 ms、CPU ×4，同一明文配置、固定旧公开源码与正式新引擎源码（本地 HTTP；非公网实际网络），A/B/B/A 四次独立启动。计时从真实导航开头至标题三个关键文字完成，并实际点击新征程到配置文字就绪。 / Independent four-case cold navigations under the checklist's network/CPU profile, from navigation start instead of the post-load settle interval. Identical quality and route on the same software browser.

| 指标 · Measure | A 旧 · Before | B 正式新 · After |
|---|---:|---:|
| 导航至标题，ms · Navigation to title text ready | 11644.2 / 12309.5 | 7136.6 / 7335.5 |
| loadEventEnd，ms | 7429.0 / 7735.4 | 159.9 / 155.0 |
| 标题前资源请求 · Ready resource requests | 452 / 452 | 25 / 25 |
| 传输量（本机未压缩），B · Local transfer | 5,360,149 / 5,360,149 | 2,168,702 / 2,168,702 |
| 实际首点击至配置，ms · First real click to setup text | 661.6 / 845.5 | 880.1 / 927.9 |
| 此竖屏机位四秒 RAF P95，ms | 20.9 / 20.9 | 20.9 / 20.9 |

完整首屏平均 11.98→7.24 s（约 -39.6%），但依然不达三秒目标；首击在降速软件环境平均增加约 0.15 s，不宣称该阶段提速。旧静态 import 令 browser load 较晚，新的动态入口令 load 提前，仓库 post-load 数字不能与全导航直接比较。未改共享验收器或指标阈值。四次无错误；本试验不等于实体手机或公网 CDN。 / Full cold navigation improves at the tested profile despite the later first-action samples, and is still slower than three seconds. The load event moves earlier with the dynamic entry, which explains why a post-load timing is not an end-to-end comparison. All measured first-action and steady results remain disclosed.

#### 正式版实际 PC 同条件对照 · Formal PC hardware comparison

Windows Edge RTX 5090 Laptop/ANGLE D3D11 1280×800、高档、禁用缓存，本地 HTTP 无人工限速，旧完整版本对正式 `80bd1ff2` 完整版本 A/B/B/A。 / Complete old-to-merged build, four independent local cold starts, same hardware/quality and real first click.

| 指标 · Measure | 旧 · Before | 新 · After |
|---|---:|---:|
| 标题就绪 ms · Title ready | 4707.6 / 4732.7 | 3080.0 / 3239.5 |
| 实际首点击就绪 ms · First click to setup | 140.0 / 153.2 | 203.1 / 214.2 |
| 固定地图 4s RAF P95 ms | 4.3 / 4.2 | 4.3 / 4.3 |

均无运行时错误、四窗口各960帧且无 >50ms 帧间隔；平均标题约 -33.1%，首次响应约慢62ms。没有声称首击加速或把 RAF 当作独立 GPU render time。 / The mean title time drops about 33.1%, while the first click is about 62 ms slower. The steady intervals do not represent isolated GPU draw timings; there are no runtime errors or >50 ms intervals in these four windows.

## 正式主干专项最终验收 · Final merged-engine regression (2026-11-29)

- 正式副本 `f990b1f785282c281fdacdb54db1b85e92d25c83`，引擎 PR [#579](https://github.com/cnedwin/Egret_rebuild/pull/579)、[#582](https://github.com/cnedwin/Egret_rebuild/pull/582)、[#583](https://github.com/cnedwin/Egret_rebuild/pull/583) 已合并；#583 的最终 [M0](https://github.com/cnedwin/Egret_rebuild/actions/runs/46184283110) Windows 四分片及全部必需检查通过。正式官方副本和已测 f02 候选 481 个文件仅 SOURCE.md 不同；123 个游戏运行时源文件和页面/样式字节一致。 / Actual main pin; verified merged PRs and final required CI. The official copy differs from tested f02 only in provenance across 481 files; all 123 game runtime files also match.
- 正式工作树复测 Node 294/294；完整软件浏览器 56/56、真实键盘与模拟手柄 13/13、原生棋盘 8/8、通用验收 8/8、严格扫描 190 文件/59 引擎导入/0 findings；百年数值推演正常。9 屏幕同运行时代码：天下图 126/126、战场 54/54，无安全区或引擎警告，全部 9 配置接触表已复看，基线不刷新以掩盖差异。 / Final production worktree passes the full logic/browser/input/cache/ordinary and strict checks plus balance simulation. The byte-identical runtime passes 180 checkpoints across nine profiles, reviewed visually with no findings/warnings; no baseline refresh was used to conceal change.

同条件最终正式版 A/B/B/A，旧为公开 `12885fef`，新为上述主干副本；本地 HTTP、无缓存、相同机位/画质，首次操作为实际点击到开局文字就绪。后续公网实测单独记录。 / Final controlled local A/B, not public CDN or GPU completion timing.

| 测量 · Measurement | 旧 · Old, two runs | 新 · Final, two runs |
|---|---:|---:|
| SwiftShader 标题就绪 ms | 1971.9 / 2034.4 | 2020.1 / 2035.1 |
| SwiftShader 首次点击 ms | 50.1 / 315.0 | 273.0 / 276.6 |
| SwiftShader 洛阳 P95 ms | 41.7 / 41.7 | 41.7 / 45.8 |
| RTX 5090 Laptop 标题就绪 ms | 4592.2 / 4631.4 | 4675.4 / 4611.1 |
| RTX 首次点击 ms | 122.3 / 126.0 | 125.0 / 127.1 |
| RTX 洛阳 P95 ms | 4.3 / 4.3 | 4.3 / 4.3 |
| 演武配置就绪 ms · Trial configuration | 815.5 / 922.1 | 535.5 / 506.1 |
| 演武首次棋盘就绪 ms · First board | 581.3 / 433.3 | 562.9 / 548.7 |
| 演武总路线均值 ms · Mean combined readiness | 1376.1 | 1076.6 |
| 演武稳态 RAF P95 ms | 50.1 / 50.1 | 4.2 / 4.3 |
| 四秒隐藏 World3D 实际提交 | 100 / 100 | 0 / 0 |
| 演武 >50 ms 间隔数 | 6 / 5 | 0 / 0 |

- 首屏资源 442 项/5,422,145 B → 452 项/5,360,149 B；RTX 2D WebGL2 程序准备 1842.9–1901.0 ms → 1783.2–1897.7 ms（宿主 CPU 观测区间而非 GPU 时间）。可见天下图的纯软件 F1 仍不达 16.7 ms。正式软件第一次点击两次样本偏慢，旧版也有 315 ms 的慢样本；不宣称此阶段改善或所有场景消除长帧。相同真实显卡下稳态未退步，冷启动没有稳定显著提速。 / Full local transfer receipts, host program preparation, unchanged hardware p95 and software limitation. The software first-action samples vary, with a slow old run and two slower final runs; no universal improvement or absent long frames is claimed.
- 可重复主要收益：独立演武/回放完全覆盖 3D 时撤掉隐藏 World3D 提交，保留原生 Play 动态画面和战斗时钟，返回立即恢复。总进入路线缩短约 22%，但初次 CPU 静态烘焙单项不是总较快；4.2–4.3 ms 为 RAF 间隔，不是 240 FPS 的 3D GPU 测量。原数据、数值、规则、存档、美术及声音未改动。 / The repeatable benefit is removing hidden scene submissions rather than speeding every visible 3D scene or each first bake. No simulation, data, save, art or audio changes.

### 正式自动品质检查 · Final automatic quality checklist

Windows Edge / SwiftShader; repository quality tool with its prescribed throttled startup (10/5 Mbps, 40 ms, CPU ×4). Actual result: 15/16 automatic pass; F1 below its 16.7ms standard. The six manual/device statuses remain distinct from the separate physical tests.

| 编号 · Item | 结果 · Result | 实测 · Measured |
|---|---|---|
| T1 | 未运行 · not run |  |
| T2 | 达标 · pass | 7 controls, all at least 44×44 |
| T3 | 达标 · pass | overscroll held, touch-action none, double-tap zoom off |
| F1 | 不达标 · fail | p95 37.6 ms over 112 frames |
| F2 | 未运行 · not run |  |
| L1 | 达标 · pass | 1.5 s to the first playable screen, 3.0 MB |
| O1 | 达标 · pass | 1280×800, 390×844, 844×390, 768×1024 and live resizing: fits, no errors |
| I1 | 达标 · pass | html lang "en", no Chinese in page text or names |
| I2 | 未运行 · not run |  |
| I3 | 达标 · pass | no page text cut off at 390 px in English |
| A1 | 达标 · pass | Tab → "新的征程" (owned active descendant) |
| A1m | 未运行 · not run |  |
| A2 | 达标 · pass | 7 named controls, e.g. button "新的征程", button "读取", button "登录新武将" |
| A3 | 达标 · pass | the code reads prefers-reduced-motion or offers a setting |
| S1 | 达标 · pass | unreadable text; started without an uncaught error (keys: nine-provinces) |
| S2 | 达标 · pass | a save from a newer version; started without an uncaught error (keys: nine-provinces) |
| S3 | 达标 · pass | storage refused: started without an uncaught error |
| S4 | 未运行 · not run |  |
| E1 | 达标 · pass | 0 errors |
| E2 | 达标 · pass | 1 files refused; no uncaught error; offers to try again |
| E3 | 达标 · pass | no errors; the game or the engine loop watches visibility |
| E4 | 未运行 · not run |  |

此表是正式运行结果；物理 Fold7/RTX 专项见上方匹配流程，未覆盖长期战役、实际内屏、物理手柄、读屏和 iPhone/Safari 真机。 / This is the actual automated run. Physical matched routes are separately reported; long campaigns, inner display, physical controller, screen reader and actual iPhone/Safari were not covered by it.

## 原生引擎接口专项回归（2026-11-29） · Native engine interface regression

引擎候选：`17706693f0db2237bd631388676c43febec1acfb`，包含原生地形取消/逐地块选项、原生可交互投影标记及原生静态 Graphics 烘焙的三项变更。对照正式旧版 `12885fef`（引擎 `7fb371ac`）。本节的对照数据属于该完整候选代码；正式主干引擎副本及发布回归另记，不把候选当作线上。

Engine candidate includes all three native changes; comparison is against published game `12885fef` (engine `7fb371ac`). Measurements refer to the complete candidate; the final main pin and deployed checks are recorded separately.

### 同条件冷启动与固定洛阳机位 · Matched local cold starts and fixed Luoyang camera

Windows Edge, fresh browser processes, 1280×800 CSS, device scale 1, reduce-motion, disabled HTTP cache/service worker/shader disk cache. Hardware: RTX 5090 Laptop ANGLE D3D11 high; software: ANGLE SwiftShader auto, 0.34 World3D resolution scale. Title readiness includes actual heading/button/subtitle text and actionable native button; the next action is a real mouse click followed by setup text readiness. Then reset to the fixed camera, settle 1.4 s, sample 4 s RAF. Same scene and quality policy across each comparison. No browser-emulated device is described as a physical handset.

| 环境 · Host | 版本 · Revision | 标题就绪 ms · Title | 首次点击到开局文字就绪 ms · First action | 固定视图 P95 ms · Settled RAF P95 |
|---|---|---|---|---|
| SwiftShader (A/B/B/A repeat after other disk work ended) | 旧 · Old | 2603.3 / 2551.1 | 72.0 / 462.3 | 49.9 / 50.0 |
| SwiftShader | 新 · Candidate | 2522.5 / 2558.2 | 76.3 / 62.2 | 50.1 / 54.1 |
| RTX (A/B/B/A/A/B) | 旧 · Old | 7486.4 / 7218.0 / 7497.9 | 160.9 / 149.5 / 165.3 | 4.3 / 4.3 / 4.3 |
| RTX | 新 · Candidate | 5870.5 / 7530.9 / 8218.0 | 161.5 / 157.8 / 189.1 | 4.3 / 4.3 / 4.3 |

- 冷启动中位数未显示显著、可重复改善：软件约 2.58 → 2.54 s，RTX 7.49 → 7.53 s。RTX 引擎 2D WebGL2 着色程序准备观测区间：旧 3052.7–3746.5 ms，新 2451.7–3903.0 ms；这不是 GPU 执行时间。软件首次点击有单次旧版 462 ms 离群，不据此夸大收益。未发现把等待转移到开局的确定性证据；不把本地 HTTP 当公网 CDN。 / No consistent cold-start speedup. The RTX 2D WebGL2 startup preparation intervals are CPU-observed, not GPU timings. One old software first-click sample is an outlier; no causal gain or shifted delay is established. Local HTTP is not public CDN.
- 真实显卡稳定 P95 4.3 ms，三组均无超过 50 ms 帧间隔；旧/新固定视图绘制均 93，SwiftShader 均 71，软件天下图仍未达到 F1 16.7 ms。 / Hardware settled p95 is stable with no >50 ms interval; matched draw counts agree. Visible software realm still misses F1.

### 修复隔离依赖后的重复采样 · Repeat after consumer-isolation repair

候选 `d085536aa6d04fb33d14facba933b0d7b65fb958`：原 static cache 在调用处懒加载实际几何准备，保留 clean-consumer 隔离；同步 Play 文字与声音模块重排。无其他本机清理负载、同 A/B/B/A 方法，资源缓冲扩到 3000，不把前后不同时间段的绝对耗时直接比较。

| 环境 · Host | 版本 · Revision | 标题就绪 ms | 首次实际点击至文字就绪 ms | 固定洛阳 RAF P95 ms |
|---|---|---|---|---|
| SwiftShader auto | 旧 · Old | 2077.2 / 2042.2 | 54.3 / 50.1 | 41.7 / 41.7 |
| SwiftShader | 新 · Candidate | 2088.6 / 2022.1 | 49.2 / 51.1 | 41.7 / 41.7 |
| RTX high | 旧 · Old | 4749.9 / 4671.9 | 124.4 / 129.3 | 4.3 / 4.3 |
| RTX | 新 · Candidate | 4848.7 / 4792.9 | 125.5 / 135.6 | 4.3 / 4.3 |

- 完整本地资源记录旧 442 项 / 5,422,145 B，新 450 项 / 5,357,392 B；RTX 引擎 2D WebGL2 程序准备旧 1875.9–1901.7 ms，新 1894.3–1985.0 ms。最后一项资源完成时点包含分阶段请求，并不等同传输耗时或 CDN 首字节。软件与 RTX 稳态基本一致，冷启动及第一次点击没有显著、可重复改善或大量转移等待。F1 仍不达标。 / Full local resource records and the 2D program-preparation receipt separate resource observation from engine preparation; last response includes staged requests, not download-only or CDN TTFB. No material settled regression or confirmed cold-start acceleration; F1 remains below standard.
- 演武相同四轮：旧配置 900.5/895.2 ms，棋盘 419.2/600.6 ms；新配置 608.8/607.0 ms，棋盘 514.8/571.0 ms，总路径缩短但首次棋盘单项不总是更快。四秒稳态旧 p95 50.1/50.1、后台 World3D 99/98 帧、新 p95 4.2/4.3、World 0/0；>50 ms 5/8 → 0/0，拒绝帧全为 0。 / Repeat matches the hidden-world benefit. Setup plus board readiness is shorter, while the individual first bake is not uniformly faster; no frame admission refusal.

- Fold7 外屏同一正式严格候选 d085 三轮（与前文旧实机基线）：标题 1596.0/1644.7/1690.2 ms（均值 1643.6，旧 1676.3），首次实际触屏 53.2/50.5/36.0 ms（均值 46.6，旧 42.3），首次动作附近仍有 50–67 ms 长任务；固定地图 p95 16.6–16.7 ms、0 次 >50 ms，41 文件指纹、点标签、拖动、双指、8 项环境恢复全部通过。设备随后被其它验收持有，因此不重复候选静态演武；正式发布后单独回归。 / Physical same-route strict candidate: title nearly unchanged, mean first action 46.6 vs 42.3 ms; residual 50–67ms tasks nearby. Stable p95 16.6–16.7 and all three map/touch routes and fingerprint checks passed. The device was then leased by another QA; final published static trial is a separate check.

- 严格候选集中功能：Node 294/294、原验收 56/56、静态缓存 8/8、官方普通 8/8、百年数值脚本成功运行。额外模拟手柄脚本最初失败：软件显式 medium 画质的真实观测中，B 键模拟 213 ms 按住期间 `navigator.getGamepads` 读取 0 次；相关引擎轮询实现与旧版按换行归一后逐字相同。只改验收注入，等待真实轮询观察到按压、业务产生预期动作并观察到释放（均有超时，未改游戏输入或降低断言）。复测 13/13，包括实际键盘流程、设备切换、模拟手柄 B 取消与状态保留，0 浏览器错误。仍不是物理手柄验收；低帧率宿主可能漏采短脉冲。 / Strict candidate full regression passed except an initially missed simulated controller pulse. A measured 213ms button hold produced zero navigator gamepad polls on explicit medium software rendering, while the normalized polling implementation matches the baseline. The test now requires an actual poll, observable game action and subsequent release poll within timeouts; no gameplay input change. Recheck 13/13, no browser errors; a physical controller was not tested.

### 原生静态棋盘与遮住的 3D 场景 · Native static board and hidden World3D

同一软件浏览器，演武破关部署，A/B/B/A。动态棋盘、战斗时钟、原生输入和回放均保留。旧版 Canvas 静态位图换成引擎 `textureFromStaticGraphics` 的一次性 CPU 烘焙结果及显式租约；只有独立的全屏棋盘覆盖 3D 时停止不可见渲染提交，回到天下图恢复提交。不能把原生 CPU 烘焙叫做 GPU 纹理生成或证明所有 3D 玩法变快。

| 指标 · Measurement | 旧 · Old | 新 · Candidate |
|---|---:|---:|
| 首张棋盘就绪 ms · First board | 782.2 / 729.9 | 643.8 / 437.2 |
| 四秒 RAF P95 ms | 58.4 / 62.5 | 4.2 / 4.2 |
| 四秒后台 World3D 实际提交 · World frames | 86 / 87 | 0 / 0 |
| 超过 50 ms 的间隔 · Intervals >50 ms | 19 / 23 | 0 / 0 |
| 拒绝二维帧 · Refused 2D frames | 0 / 0 | 0 / 0 |

- 单独引擎复现：308 格、20,068 源三角形直接提交遇到几何准备拒绝；原生静态烘焙后保留 32 个动态/UI 三角形。软件独立烘焙同一场景新接口 253.3 ms，原 Canvas 148.0 ms；两者稳态 p95 均 45.9 ms。最终演武明显改善来自不提交被完全遮挡的世界，而非孤立烘焙绝对加速。 / Isolated engine reproduction: direct 20,068 source triangles refused; baked graphics leave 32 dynamic/UI triangles. Native CPU bake 253.3 ms vs canvas 148.0 ms; isolated steady p95 both 45.9 ms. The large sandbox benefit is suppression of fully covered world submission, not proof that baking alone is faster.
- 候选：Node 294/294；完整软件浏览器 56/56（战场参考差异 0.59%，不刷新基线）；新增棋盘流程 8/8（部署、转屏、真实战斗时钟、回放、返回、重新展示 3D）；实际 RTX 原生地图/战场标记 20/20 + 23/23。地形确定性对照 18/18 和精确边界 1/1，原/新高度/色彩/几何/着色输入 SHA-256 一致（78116fe77f328d435304a1176ecd20042171611176416ebd2aa25bb224d68062）。官方普通验收 8/8。 / Candidate: all 294 Node checks, 56 original browser assertions, 8 static-board route checks, 20 realm and 23 battle RTX marker checks, matched deterministic terrain checks and all 8 ordinary verification checks.
- 官方多屏候选 9 配置（小屏、刘海、折叠、平板、桌面等）：天下图 126/126、战场 54/54，180 个检查点均无 finding 或 engine warning，已逐配置查看截图接触表及关键原图；真实手柄、读屏、iPhone、实际安全区硬件仍非该检查覆盖。 / Nine official profiles, 126 realm and 54 battle checkpoints passed with zero findings/engine warnings. The contact sheets and key original captures were reviewed; this is not real controller, reader, iPhone or physical notch evidence.
- 实体 Galaxy Z Fold7 外屏 873×325（medium，三轮同路线，禁 HTTP 缓存）：旧标题 1767.0/1652.9/1609.1 ms，新 2325.6/1685.5/1575.4；实际触屏首次动作旧 37.7/41.5/47.6 ms，新 69.8/80.8/50.6 ms，后者偏慢，两轮有长任务，不声称具体归因为引擎。固定洛阳所有六样本 P95 16.7 ms，0 次 >50 ms；原生名牌、拖动、双指缩放及 Worker 加载通过；41 个文件指纹匹配。 / Physical Fold7 cover screen, same three-route comparison: title readiness varies; first action is slower in the candidate, with long tasks in two trials, not attributable to one engine subsystem. All settled camera samples p95 16.7 ms, no >50ms, map picking/pan/pinch/streaming passed, 41 file fingerprints matched.
- Fold7 同候选另一真实触屏短路线：演武部署、开战（时钟 2.2→3.8 s）、暂停、转屏、回放播放及拖动、返回。1.6 秒窗口 World3D 提交 98→0（config/deploy/fight/replay）→97（返回界面）；棋盘和回放 groundReady、拒绝帧 0、43 文件指纹、0 错误，设备环境已恢复。未打完整沙盘胜负、未用折叠屏内屏或扬声器实听。 / Separate real short sandbox route: deployment, running clock, pause, rotation, replay play/seek and return; hidden world frame delta zero, return 97, 43 fingerprints, no errors or refused frames. Not a full sandbox outcome, inner-display test or speaker-listening test.
- [原生地图和战场标记、棋盘与转屏截图 · Evidence](https://github.com/cnedwin/PortedGamesEgret/tree/160cab4fe2591a7df1f630ed1206fbf9385dbb96/NineProvinces/test/native-engine-gap-evidence)。图像基线未为通过检查而修改；游戏数据、数值、AI、规则、美术、音频、存档格式不变。 / No baseline changed merely to pass a check; game data, balance, AI, rules, art, audio and save format are unchanged.

## 第五批引擎适配与性能 · Batch-five engine adaptation and performance (2026-11-29, candidate)

这批沿用正式引擎 `7fb371acb8bab254cf1c49b9da0ac0eed0c06fb4`，在已发布第四批上逐项适配原生接口、输入易用性与实际性能。不是新引擎版本的差分，不改变数值/存档/现有玩法。以下独立实验和最终组合路线须分开。 / The pinned engine remains unchanged from published batch four. This batch adopts additional native interfaces, accessibility and measured performance improvements without altering game rules, balance or saves. Independent experiments and final combined acceptance are separate.

### 纯软件绘制预算 · Automatic software-renderer pixel budget

Windows Chromium / ANGLE SwiftShader Vulkan，1280×800 CSS px，自动质量选择（两版均 low），相同标题固定场景，四秒浏览器 RAF 短窗口，各一次；零报错，71 次 World3D draw calls 保持。 / One matched four-second software-browser title sample per variant, automatic quality remains low, identical scene and 71 World3D draws, no errors.

| 测项 · Measurement | 第四批对照 · Before | 自动软件预算候选 · After |
|---|---:|---:|
| 标题实际就绪 · Cold title ready | 2,281.0 ms | 2,004.0 ms |
| 3D 绘制比例/尺寸 · World render ratio/size | 0.70 · 896×560 | 0.34 · 435×272 |
| RAF 间隔数 · Intervals | 43 | 112 |
| p95 / max | 120.9 / 237.5 ms | 41.6 / 87.5 ms |

自动软件专用预算由 `createDynamicResolution3D` 管理，低档 3D 的范围 0.34…0.50，原生输入及 UI 纹理仍保持 2 倍密度；实际硬件或明确手动选择质量继续使用既有动态范围。截图显示纯软件专用 3D 地形/城池细节确实更柔、更低分辨率，不是等视觉质量的性能优化，不降低正常硬件效果。候选试验的同预算可选地面 shader guard 为 p95 41.7 ms、112 个间隔，未见可确认收益，因此保留原着色程序。**F1 桌面软件 p95≤16.7 ms 仍未通过**；不能把软件数字当真机 GPU 数据或用早期不同条件基线宣称消除卡顿。 / Only automatically selected software rendering receives a tighter native dynamic-resolution range; native UI remains density 2. The screenshots show intentionally softer 3D scenery on software, not an equal-visual-quality optimization. Hardware and explicit quality selections retain their ordinary range. The small guarded shader variant yielded 41.7 ms p95 with 112 intervals, no proven benefit, so the original shader remains. **The 16.7 ms software F1 requirement still fails.** This is neither hardware GPU performance nor a universal elimination of stutter.

### 同一 Play 时钟与原生文字调度 · Same-clock host and native text pacing

六次独立本地冷启动实际 Windows Edge / ANGLE D3D11 NVIDIA RTX 5090 Laptop GPU，高画质 1280×720，固定 reduced-motion、关闭网络/磁盘着色器缓存及 Service Worker；每次相同源文件指纹、同引擎。独立排除地形 Worker/首城准备以隔离宿主。A 立即提交、无文字预算；B 原生 `afterFrame + deferRender`、无文字预算；C **立即提交**、仅实际上下文 4 ms 文字预算。并非 C 同时启用两项。 / Six fresh real-hardware browser processes; identical measured source and explicit high quality. Terrain worker and city preparation are disabled for isolation. A immediate/none, B native deferred/none, C **immediate with text pacing only**. Final combined defaults are a separate candidate.

| Trial | 标题文字/操作就绪 · Title ready (ms) | 首次接受 World3D CPU draw (ms) | 首次实际操作→开局文字 · First action (ms) | 原生 2D 程序准备 · 2D program prep (ms) | 地图文字→安装 · Marker text (ms) |
|---|---:|---:|---:|---:|---:|
| A1 | 7283.2 | 4677.5 | 63.5 | 2180.2 | 20.5 |
| B2 | 6981.7 | 4257.6 | 65.7 | 1857.2 | 22.7 |
| C3 | 6840.1 | 4232.4 | 49.1 | 1831.4 | 21.1 |
| A4 | 6904.0 | 4183.6 | 61.9 | 1840.7 | 22.5 |
| B5 | 6826.5 | 4179.6 | 62.2 | 1850.7 | 22.5 |
| C6 | 6928.6 | 4255.6 | 50.0 | 1854.0 | 19.8 |

平原、洛阳、稳态标题和南皮布阵各约三秒，共 24 窗口：p95 均 4.2–4.3 ms、最大 25.0 ms、0 个 >50 ms；每窗口约 650–724 次已接受 World3D 帧。实际 RTX 路线每回调最多一次 3D 绘制，未自然出现可合并的追帧；B 的 updateMs 降低体现渲染 CPU 工作转入 afterFrameMs，不是 GPU 加速。每次 A/B/C 只抓到两个地图文字（城名/印章），2/2 均安装、无中止，无高密度标牌提速证据。冷启动数字含清除缓存/着色程序准备且只有两次各模式，不宣称显著的标题优化或和公开 CDN 数据直接比较。 / Across 24 ~3 s windows, p95 remained 4.2–4.3 ms, max25.0, no >50 ms. This hardware did not naturally need multiple catch-up World3D draws in one browser turn. Render work moving from update into afterFrame is not GPU speedup. Only two captured marker text revisions per trial reached 2/2; no dense-label workload proof. Cold times with disabled disk/cache and two trials per mode are not directly comparable to public-network or warm measurements. Actual GPU execution/presentation were not measured.

原生 `onFrameTiming` 两个观察者记录 CPU 阶段，共用 performance time origin，不能相加重叠的 Play/World3D 开销。独立受控时钟试验确认多次更新合并一次提交并保留首个/暂停/取消语义。候选最后选择启用同一时钟的 2D-first 与仅空闲天下图 4 ms 原生文字预算；标题/开局/模态/选中城池/战场及演武均禁用该文字预算，保留独立关闭开关。组合默认值另作完整设备回归。 / Independent native timing callbacks observe overlapping CPU phases; do not sum their totals. A controlled-clock fixture verified coalescing and first-frame/pause/cancellation. Candidate combined policy uses 2D-first and contextual native text pacing only on idle realm, with title/setup/modal/selection/battle/trial excluded; both have independent opt-outs. Final combined device route is separate.

### 原生文字与键盘 · Native text and keyboard

- B5 最终候选 Node R4 **291/291**，包含原生文字/列表专项 **33/33**：全部 502 个原中英文条目、7,028 次占位符/缺值等价对照、8 个旧语言归一化行为与具名目的地列表入口。独立草案还逐条验证 1,848 次日期、28 次数字和 12 次名称输出，完全相同；没有改动保存/查询优先级。 / Final Node R4 **291/291** includes 33 focused text/list checks, 502 original entries, 7,028 exact substitution pairs, eight language normalization cases and named list entry. Separate adapter evaluation also matches 1,848 dates, 28 numbers and 12 name outputs; no saved/query locale priority changes.
- 目的地列表使用正式 `game.select` 的分页滚动/具名操作与取消，保留原地图点击，选择最终 ID 仍走相同业务入口；过期战役/选择/模式或取消不得发出操作。5/5 纯生命周期测试通过。实际 Windows Edge/RTX 键盘 **14/14**：Tab/Enter 从标题、刘备开局、剧情、首月、城务、出征到按列表选择冀州/南皮，原游戏订单的军团 `target` 为 `nanpi`、原路径 `[nanpi]`；模拟标准手柄由实际 Play 轮询检测后 B 关闭设置，零浏览器错误。未用真手柄、未声称纯键盘完整战役。 / Five picker lifecycle checks pass, preserving existing map input and callback and rejecting cancelled/stale contexts. Actual keyboard on PC Edge/RTX **14/14** runs from title through the native campaign/guide/city sheet to the original destination order, with exact original target and path. Simulated standard controller polling and B cancellation of Settings pass, no browser errors. Not physical controller input or a full keyboard-only campaign.
- [实际键盘出征后的地图 · Actual keyboard destination receipt](https://github.com/cnedwin/PortedGamesEgret/blob/12885fef92ee9a4bb262f1b79d27707bdd74ea3e/NineProvinces/test/native-performance-evidence/pc-native-keyboard-destination.jpg)；原地图点击同时保留。第五批 I1 初轮发现浏览器原生 canvas label 是固定双语，改为应用自己的真实 canvas 前后切换中英名称；没有重建语义树。Windows 软件浏览器实际 en→zh→en 复测通过，英文可访问名称除切换语言「中文」按钮外无 CJK，零错误。 / Actual keyboard screenshot; original pointer path remains. The first quality check found a fixed bilingual canvas accessibility name; the real canvas now follows the selected locale without rebuilding browser semantics. Separate actual software-browser en→zh→en succeeds with no leftover CJK in English labels except the language toggle, zero errors.
- 百年种子 7、曹操演义：与此前基准 184–280 年全部统计行及最终 tally 完全一致（仅运行用时标题不同）；`src/sim`、`src/data`、存档和战役恢复规则没有差分。 / All seed-7 century-run era rows and final tally exactly match the existing baseline, excluding only the time header; no simulation/data/save/recovery-rule changes.

- 最终独立可复跑 `node test/native-input-accept.mjs` 在无头 Chromium 软件浏览器 **12/12**：原生键盘开局/城务/订单、Escape 取消列表并保留军团/模式/日期、精确目的地回调、模拟标准手柄 B 取消无命令，零浏览器错误。正式旧主流程 `node test/accept.mjs` 最终 **56/56**，含新增两个语言/真实 canvas 名称断言；标题/设置/战场固定参考差异仅 0.25% / 0.16% / 0.55%，未换参考图。 / Reproducible native keyboard/input acceptance passes all 12 checks in a software browser, including Escape and simulated controller B cancellation without state/command changes. The final original functional/screenshot route passes 56/56 including both new locale/canvas assertions; reference differences 0.25%/0.16%/0.55%, no rebaseline.

### 故障恢复 · Asset failure recovery

品质工具最初的拒绝加载路径中只拒绝了 `assets/audio/title-score.mp3`，原版仍可玩但没有重试提示（E2）。候选加入原生模态 `配乐暂未载入 / Music unavailable`、`重试配乐 / Retry music`（默认焦点）及 `继续游戏 / Continue playing`，无需伪造成功加载。实际中英画面可见。独立浏览器首个请求被拒后手动重试，实际共两次文件请求且第二次音频解码进入标题缓存；持续拒绝时继续游戏只保留第一次请求，正常标题上的 New campaign 可进入开局。故意拒绝网络时有一次预期资源失败控制台信息，无未捕获 pageerror；相关 Node **4/4**。未实测真实扬声器听感。最终品质工具 R2 已通过 E2：只拒绝一件资源、无未捕获异常且提供重试。 / The initial quality refusal route rejected only the title score and exposed the absent retry affordance (E2). The native bilingual modal now offers focused Retry and Continue. The actual temporary-failure retry uses two requests and decodes the second title score; the persistent-failure Continue uses one request and still permits normal New campaign entry. One expected failure console message under injected network refusal is not an uncaught page error. Four focused recovery/compatibility tests passed. This is not human speaker acceptance; the final quality-tool R2 passes E2 after the single refusal, with a retry and no uncaught error.

[实际原生重试提示 · Actual retry prompt](https://github.com/cnedwin/PortedGamesEgret/blob/12885fef92ee9a4bb262f1b79d27707bdd74ea3e/NineProvinces/test/native-performance-evidence/pc-music-retry.jpg) · 软件浏览器故障注入后的英文原生模态 / English native modal after the deliberate software-browser refusal.

### 地形流与首城 · Terrain streaming and first detailed city

- 正式 `createTerrainStream3D.load` 接受异步实际 HeightField3D。单个原生 Worker 只迁移确定性高度/颜色采样，用 transferable arrays；原公式主线程兜底。按正式 1.25×视距+四分之一块的保留范围及时结束过期队列，不让迟到数据进入当前地块。真实 Node worker/native tile 16/16 专项（含城市上传和取景）；改前/改后/终版四块高度/色彩与两块原生顶点位置、法线、UV、颜色、drawCount、原 GLSL/key/uniforms 的指纹完全一致 `78116fe77f328d435304a1176ecd20042171611176416ebd2aa25bb224d68062`。 / The public async terrain-loader contract permits a real module worker and transferred deterministic arrays. Retired requests are settled without publishing stale geometry, retaining the old synchronous formula. Sixteen focused tests (including city/viewport) pass. Pre/post/final deterministic tile data, native mesh attributes and original shader/uniform fingerprints are identical.
- 原生 WebGL2 `prepareGeometries` 以 4 ms/切片、最多 4 个几何的协作预算，将原实际详细城池和共享旗帜几何准备进正式缓存；不提交隐藏画面，不等待 GPU 完成；旧代理在准备期间保持实际可见，不支持/失败保留原普通路径。 / Public native geometry preparation cooperatively yields with a 4 ms/four-geometry slice budget. The existing proxy stays visible until actual detail geometry is admitted, without a hidden draw or GPU completion wait; unsupported or failed preparation retains ordinary rendering.

Windows 实际 Edge / RTX 5090 Laptop / ANGLE D3D11，显式 low、1280×800、禁用缓存、固定 reduced-motion、明确相同 defer/text 默认。每模式一次，原曹操暂停战役同一天，受控镜头 洛阳→襄阳→洛阳（距离 52）；并非玩家完整战役性能。三次真实地形与详细城池最终可见，零报错。 / Real hardware with explicit low quality, fixed paused campaign/camera route, one trial per mode, cache disabled. All real terrain and detailed cities become visible, no errors. A controlled camera benchmark, not a played campaign.

| 模式 · Variant | 首帧 / 初始地形 · First play/initial field ms | 洛阳地形就绪 / RAF p95 · Luoyang ms | 襄阳 · Xiangyang ms | 返回洛阳 · Return ms | 过期 Worker 任务 · Retired jobs |
|---|---:|---:|---:|---:|---:|
| A 主线程 / 无准备 · Sync | 4706.3 / 4817.8 | 36.5 / 27.6 | 77.4 / 66.0 | 12.2 / 12.3 | 0 |
| B Worker / 无准备 · Worker | 4292.2 / 4707.5 | 65.7 / 22.7 | 32.7 / 13.8 | 73.2 / 63.1 | 12 |
| C Worker + 正式准备 · Worker + preparation | 3903.9 / 4836.9 | 68.7 / 23.5 | 32.8 / 13.7 | 13.7 / 9.3 | 14 |

Worker 并非所有地点都更快：首个详细地区地形就绪反而延后，襄阳短窗由 66.0→13.8/13.7 ms，初始完整地形仍约 4.7–4.8 秒。与 B 相比 C 首次详细城池出现延后洛阳 20.0 ms、襄阳 8.8 ms（原代理始终可见）；样本没有证明缓存准备带来额外 p95 收益，保留其作为可独立关闭的引擎能力演示。早期不同宿主默认的过期队列曾为 114.5–159.4 ms，终版短至 65.7–68.7 ms，不能把非同条件数字写成因果加速。着色程序 `preparePrograms` 仅做过草案验证，没有在生产启用或把等待移到点开始之后。 / Worker improves some synchronous spikes, not every location; initial complete terrain stays near 4.7–4.8 s. Native city preparation keeps the existing proxy but adds ~20.0/8.8 ms before detail at the two targets. One sample does not establish an additional p95 gain, so it remains an independently disableable demonstration of the supported API. Preliminary backlog runs used different host defaults and are not a causal comparison. No production program prewarm or wait shifted to game entry.

同机位测试中，地形采样与原生几何指纹一致。动态帧可有像素差异。 / Terrain sample and mesh fingerprints matched at the fixed PC camera. Dynamic frames can differ.

### 最短横屏定位与实体手机 · Short-landscape Locate and physical Fold7 (interim)

- 实际 PC RTX 873×325 窗口专项 **6/6**，定位后原选中单位可见，暂停时间、单位、选择及 HUD 触控范围不变；无错误。不是实体旋转。 / Actual PC viewport regression **6/6** confirms the selected unit remains visible after Locate, preserving paused time and original selection. Not a handset rotation test.
- 三星 Galaxy Z Fold7 实体外屏，Android 17 / Chrome158 / Adreno830，中画质，实际 873×325／411×813 CSS px，中画质，36 个候选文件指纹、8 项恢复、零错误。第四批公开同路线是 5→3→定位 0→俯视 3 个名牌；第五批本地此候选 5→3→定位 3（选中完整名牌、仍原镜头距离 45）→俯视 3。实际野战回放拖到 6.061/7.9 并读战报，短横屏绘制棋盘仍约 200 CSS px，缩放行需滚动。 / Physical Fold7 cover-screen candidate passes all 36 tested hashes/eight restoration receipts and no errors. Published B4 yielded 5→3→Locate0→Overview3 plates; B5 local yields 5→3→Locate3 including the selected full plate at the same original camera distance 45→Overview3. Touch replay seek/report still work, while short-landscape replay board sizing remains a limitation.
- 此候选为最后地形过期队列修改前的真机快照，约 5 秒三窗（标题/进行中南皮/暂停野战）n=302/302/303，p95/max 均 16.7 ms、无 >50；本地单次就绪 1.924 s 不与旧公开 11.651 s 归为同网络对照。最终原始软件功能路线后来单独通过；没有重跑完整 390 秒南皮或完成整场野战。 / This handset route predates the final terrain-retirement changes. Three ~5 s browser RAF samples have n=302/302/303 and p95/max 16.7 ms, none >50. Its local 1.924 s title is not directly comparable with the published 11.651 s network run. Final software functional acceptance followed separately; neither full Nanpi nor a full field battle was repeated here.
- [实体外屏野战回放 · Physical cover-screen replay](https://github.com/cnedwin/PortedGamesEgret/blob/12885fef92ee9a4bb262f1b79d27707bdd74ea3e/NineProvinces/test/native-performance-evidence/fold7-b5-replay.jpg)。
- 最后地形版本后另一次 Fold7 英文重点路径：39 个实际文件指纹、8 项环境恢复、零报错；实际横竖切换保留同一宿主。英文标题真实 canvas `aria-label` 本地化，极短横屏 `Campaign paused` 两行清楚、Dismiss 69.67×44 CSS px；归城/关闭城务后原平原名牌由不可见恢复 138×44 CSS px（安全区顶栏下），实际点名牌和单独点 3D 城池均选择原地点。先前设备地形路线的过期 Worker 任务 0→8→15、真实 ready/pending=0 与本次最后名牌修正是两次独立记录，不合称同一个成功路径；最后资源失败处理在软件浏览器独立通过，未在该设备重新实测。 / A separate physical English follow-up after terrain changes matched 39 loaded fingerprints, eight restoration checks and zero errors, retaining the live host on rotation. The canvas name is localized, two-line coach fits and its actual Dismiss measures 69.67×44 CSS px. Returning home restores the previously absent Pingyuan plate (138×44 CSS px below the top bar); actual native plate and separate 3D city taps select the same place. Earlier worker-retirement and later marker-fix receipts remain separate, not one fabricated complete route. Final asset-failure recovery passes separately in the software browser, not again on the handset.

[实体 Fold7 英文提示 · English coach](https://github.com/cnedwin/PortedGamesEgret/blob/12885fef92ee9a4bb262f1b79d27707bdd74ea3e/NineProvinces/test/native-performance-evidence/fold7-english-coach.jpg) · [实体 Fold7 平原名牌 · Home nameplate](https://github.com/cnedwin/PortedGamesEgret/blob/12885fef92ee9a4bb262f1b79d27707bdd74ea3e/NineProvinces/test/native-performance-evidence/fold7-home-nameplate.jpg)。两张来自后期 39 指纹的同一重点路线，不是早期 36 指纹路线。 / Both are from the later 39-fingerprint focused route, not the earlier 36-fingerprint run.

### 官方多屏 · Official screen profiles

最终原生天下图矩阵为九种配置 ×14 检查点 **126/126**，所有 findings/engine warnings 为 0；126 张原始截图经独立适配缩放、不裁剪接触表复核。各安全区没有新增操作控制遮挡，873×325 城务名牌重新可见、英文双行引导清楚。仍有既有超短横屏滚动要求：中英切换后标题首入口可能被自身滚动视口部分裁切（滚动可见），英文尾注在首屏下方，短剧情/记录面板空间较多。纯软件自动预算的背景更柔，不代表硬件画质回退。 / All 126 final realm checkpoints passed, with zero findings or engine warnings, and every capture was visually reviewed in uncropped fit-only contact sheets. No new unsafe hit regions were found, the city plate is visible at 873×325 and the English coach wraps clearly. Existing short-title scroll behavior, attribution below the fold, and sparse short-story/chronicle sheets remain UX caveats. Softer background detail in automatic software captures is not evidence of hardware visual regression.

独立战场九种配置的首次报告 **54/54**，但 360 CSS px 窄竖屏暂停工具栏有 5 个实际热区警告（继续、1×/2×/4×、离开演武均 42×44 CSS px）。随后仅调整多按钮竖屏工具栏分配，保留间距和 2 px 余量；最终 Node R4 291/291（新增规划回归）。五种受影响竖屏配置重新验收 **30/30**，无 findings 或 engine warnings，30 张真实暂停/其他画面逐张复看，未见新增遮挡；四种未发生改动的横屏配置沿用此前 **24/24**，合计最终 **54/54**、零 findings/engine warnings。短横屏棋盘和竖屏滚动仍有限制。 / The initial nine-profile battle run passed 54/54 but showed five 42×44 CSS pixel touch-target warnings on the 360-pixel portrait paused toolbar. Reallocation fixes the portrait multi-control row while preserving gaps and two pixels of slack. All five affected portrait profiles reran 30/30 with no findings or engine warnings; their captures were visually checked, including actual pause. Four unchanged landscape profiles retain 24/24, for 54/54 final clear checkpoints. Compact replay and portrait scrolling remain limitations.

官方普通验收（最终 Windows 软件浏览器）**8/8**：声明式 ready 实测 4,071 ms（60 s 上限、0 待完成请求、29 回调观察）、实际画布非空、持续运行、输入反馈、音频启动及无错误/外部请求；1 条 Chromium Canvas2D readback 通知，0 engine warnings。此 4.071 s 属不同验收路径，不等于上述限速品质 L1 或设备冷启动，也不证明 GPU 提交 60 FPS。 / The final ordinary verifier passes all eight checks; declared readiness takes 4,071 ms (60 s timeout, zero pending requests, 29 observed RAF callbacks). No errors/external requests, visible canvas, ongoing frames, input response and sound start. One generic Chromium Canvas2D readback advisory, zero engine warnings. This is neither the throttled L1 measurement, a device cold-start nor GPU FPS.

### WebKit 配置回归 · WebKit compatibility profile

本地 Windows Playwright WebKit 26.6 iPhone 15 Pro 配置，最终独立 **6 个界面状态**（标题、开局竖屏/横屏/返回、天下图竖屏/横屏）零错误；实际 renderSize 从 393×659 ↔ 852×393，稳定呈现 backing 保持 393×659、测试 3D 比例固定 1。开局和两方向天下图可见，英文引导无重叠，竖屏正文可滚动；初始标题在仅两个 3D 帧时截到未完全就绪的地形而菜单已可操作（不是黑图），此前等待约十帧的独立样本地形已可见。未重复量化真实加载/长帧，未证明物理 iPhone、iOS Safari、正常 iOS 音频或动态缩放效果。 / Final local Windows Playwright WebKit 26.6 iPhone 15 Pro profile: six title/setup/rotation/realm states without errors. Real renderSize follows 393×659 ↔ 852×393 while the stable presentation backing stays 393×659; the tested 3D ratio stays 1. Setup and both realm orientations are visible, English coach no overlap and body scrolls in portrait. The initial title capture after only two 3D frames contains partially streamed terrain but a usable menu, not a black frame; the earlier distinct ten-frame sample displayed settled terrain. Not actual iOS Safari hardware, iOS audio, dynamic scaling or performance validation.

[WebKit 开局竖屏 · Setup portrait](https://github.com/cnedwin/PortedGamesEgret/blob/12885fef92ee9a4bb262f1b79d27707bdd74ea3e/NineProvinces/test/native-performance-evidence/webkit-setup-portrait.jpg) · [天下图竖屏 · Realm portrait](https://github.com/cnedwin/PortedGamesEgret/blob/12885fef92ee9a4bb262f1b79d27707bdd74ea3e/NineProvinces/test/native-performance-evidence/webkit-realm-portrait.jpg) · [天下图横屏 · Realm landscape](https://github.com/cnedwin/PortedGamesEgret/blob/12885fef92ee9a4bb262f1b79d27707bdd74ea3e/NineProvinces/test/native-performance-evidence/webkit-realm-landscape.jpg)。浏览器设备配置，不是手机实机。 / Browser profile only, not a physical handset.

### 最终自动品质检查 · Final automatic quality checklist (R2)

按本仓库 [QUALITY-CHECKLIST](../docs/QUALITY-CHECKLIST.md)，2026-11-29 Windows 无头软件 Chromium/SwiftShader，采用工具自动测试，**15 个自动项通过、1 个未达标、6 个人工/设备项本工具未运行**。不能用前文的物理 Fold7 部分路线替代完整清单；独立真机、键盘和人工画面详见上方。 / The final Windows software-browser quality-tool run passes 15 automatic items, fails one and does not run six device/manual items. The partial hardware routes are separate evidence, not full checklist credit.

| 编号 · ID | 标准 · Standard | R2 结果 · Result | 实际记录 · Measured |
|---|---|---|---|
| T1 | 触屏走完主流程 · The whole game by touch | 未运行 · not run |  |
| T2 | 触控区 ≥ 44×44 CSS px · Touch targets ≥ 44 × 44 CSS px | 通过 · pass | 7 controls, all at least 44×44 |
| T3 | 不误触下拉刷新和双击缩放 · No pull-to-refresh or double-tap zoom | 通过 · pass | overscroll held, touch-action none, double-tap zoom off |
| F1 | 桌面帧时间 p95 ≤ 16.7 ms · Desktop frame time p95 ≤ 16.7 ms | **未达标 · fail** | p95 41.6 ms over 109 frames |
| F2 | 中端手机帧时间 p95 ≤ 33 ms · Mid-range phone frame time p95 ≤ 33 ms | 未运行 · not run |  |
| L1 | 首屏 ≤ 3 s（10/5 Mbps、40 ms、CPU ×4） · Start-up ≤ 3 s (10/5 Mbps, 40 ms, CPU ×4) | 通过 · pass | 1.6 s to the first playable screen, 3.0 MB |
| O1 | 横竖屏与窗口尺寸 · Orientation and window sizes | 通过 · pass | 1280×800, 390×844, 844×390, 768×1024 and live resizing: fits, no errors |
| I1 | 中英文全可切换，英文下无中文 · Both languages; no Chinese left in English | 通过 · pass | html lang "en", no Chinese in page text or names |
| I2 | 画布上的字也随语言切换 · Words drawn on the canvas follow the language | 未运行 · not run |  |
| I3 | 长英文不溢出 · Long English does not overflow | 通过 · pass | no page text cut off at 390 px in English |
| A1 | 键盘可到达控件，焦点可见 · The keyboard reaches controls; focus shows | 通过 · pass | Tab → "新的征程" (owned active descendant) |
| A1m | 只用键盘走完主流程 · The whole game by keyboard alone | 未运行 · not run |  |
| A2 | 读屏读出主要按钮 · A screen reader names the main buttons | 通过 · pass | 7 named controls, e.g. button "新的征程", button "读取", button "登录新武将" |
| A3 | 尊重 prefers-reduced-motion · prefers-reduced-motion is honoured | 通过 · pass | the code reads prefers-reduced-motion or offers a setting |
| S1 | 存档损坏不崩溃 · A broken save does not crash | 通过 · pass | unreadable text; started without an uncaught error (keys: nine-provinces) |
| S2 | 存档版本不匹配不崩溃 · A save of another version does not crash | 通过 · pass | a save from a newer version; started without an uncaught error (keys: nine-provinces) |
| S3 | 存储不可用不崩溃 · Refused storage does not crash | 通过 · pass | storage refused: started without an uncaught error |
| S4 | 存档出问题时提示并可重开 · A save problem is told and a fresh start offered | 未运行 · not run |  |
| E1 | 无控制台错误 · No console errors | 通过 · pass | 0 errors |
| E2 | 资源失败有错误界面和重试 · A failed file shows an error and a retry | 通过 · pass | 1 files refused; no uncaught error; offers to try again |
| E3 | 切到后台再回来不出错 · Hidden and shown again without errors | 通过 · pass | no errors; the game or the engine loop watches visibility |
| E4 | 切回后声音和计时正常 · Sound and timers right after coming back | 未运行 · not run |  |

[第五批实际画面与每张出处 · Evidence index](test/native-performance-evidence/README.md)。

## 原生界面第四批 · Native interface batch four (2026-11-29)

公开追加验收 · Public follow-up: [PR #310](https://github.com/cnedwin/PortedGamesEgret/pull/310)，合并 `0133b0b48299295b783badf7b634f6aef2735936`，[Pages 运行 46166418090](https://github.com/cnedwin/PortedGamesEgret/actions/runs/46166418090)。实际 PC Edge/RTX 1280×720 中画质公开版 13/13（5 个浏览器实际响应 SHA、437 响应、0 错误），从标题、布阵到暂停保持约 1.1 秒并回标题；一次公开冷标题 10.818s。实际 Fold7 外屏 Android17/Chrome158/Adreno830，中画质 873×325/411×813，25 个指纹、全部 7 项环境恢复、零错误，实际演武/旋转/暂停及野战实时录制回放 6.061/7.9。约 5 秒标题/进行中南皮/暂停野战的 p95 都是 16.7、max 33.2/33.2/24.9 ms，均无 >50 ms；公开冷标题 11.651s。公开网络条件没有控制，未重复旧本地的完整 390 秒南皮结束，也没有完成野战整场或真实手柄。 / Public deployment passes actual PC 13/13 with five served-response hashes/437 responses, title/deployment/pause and return; physical Fold7 has all 25 source fingerprints, seven restoration checks and zero errors, with rotation, pause and partial live field replay. The short three device windows have 16.7 ms p95 and no >50 ms. Public title readiness 10.818 s PC and 11.651 s phone are uncontrolled network timings, not local A/B. The original complete 390-second local Nanpi trial was not repeated publicly.

范围 · Scope: 引擎 `7fb371acb8bab254cf1c49b9da0ac0eed0c06fb4`，原生战场布阵、速度/暂停、指挥面板、军团标牌与战场反馈、演武配置及棋盘、战报和回放。沿用已有战役、规则、数值、存档和 World3D 资源。网页只保留宿主嵌入、两张引擎可见画布（World3D 和 Play）及浏览器语义投影；离屏绘制棋盘/小地图静态纹理不是独立游戏界面或时钟。 / Native deployment, speed and pause, battle command panel, unit plates and feedback, trials/board, reports and replay share the existing engine host. Campaign simulation, balance, saves and World3D assets remain unchanged. Only host integration, the two engine presentation surfaces and browser semantics remain on the web layer. Offscreen static art preparation does not create another visible UI or clock.

### 验收明细 · Acceptance receipts

| 测项 · Check | 已测结果 · Observed | 适用范围 · Qualification |
|---|---:|---|
| Node R1 → R2 | 255/255 → **258/258** | 原生 UI/资源池/旋转、规则回归；严格接口检查零错误。 · Native UI/pooling/rotation and rule regression; zero strict interface errors. |
| 软件浏览器 R3 · Software route R3 | **54/54** | 原完整战役关键路线，零浏览器错误；标题/设置与原参考分别 0.00% / 0.16%，战场旧参考差异 27.58%（原生界面改造）；非真机，最后镜头/回放布局微调前。 · Original full key route and screenshot references; the 27.58% battle difference reflects the intentional interface migration. Before last camera/replay polish. |
| 最终软件浏览器（旧参考） · Final software route against old reference | **54/54** | 标题/设置 0.00% / 0.16%，战场 31.53% 有意变化；复核无提示遮挡后只更新战场 PNG 的固定参考。 · Final title/settings differ 0.00%/0.16%; the battle differs 31.53% intentionally. Only the reviewed battle PNG is rebaselined after checking the tooltip/layout. |
| 新固定参考重新验收 R2 · Rebaselined software rerun R2 | **54/54** | 新战场参考 0.00%，原有标题 0.00%、原有设置 0.16%，全部断言保留，无额外更新其他参考图。 · New battle reference 0.00%; the unchanged title/settings references 0.00%/0.16%. All assertions retained, no other baseline replacement. |
| 实际 PC 原生标牌 · Hardware marker route | **23/23** | 中文、点选同一单位、名牌语义焦点委托原生列表、键盘、实战反馈、三种窗口形态及资源预算；RTX。 · Chinese, marker picks, roster focus delegation, keyboard, live feedback, three viewport forms and bounded resources; real RTX. |
| 实际 PC 英文 · Hardware English route | **10/10** | 南皮布阵英文按钮/语义标签、短屏与画像/反馈池验证，无遗漏中文操作标签，无报错。 · English controls/marker labels, narrow viewport and bounded pools; no untranslated marked action captions or errors. |
| 实际 PC 旋转专项 · Hardware rotation follow-up | **19/19** | 针对相机取景修正，桌面 5、竖屏 5、极短横屏 3、恢复桌面 5 个可见标记；同一布阵状态和宿主；用户主动缩放不被强制重置。 · Camera reframing across viewport changes, visible plate counts 5/5/3/5; same deployment/host and no reset of intentional zoom. PC viewport, not physical rotation. |
| PC 键盘及模拟手柄 · Keyboard/controller preflight | **11/11** | 真 PC Edge 键盘从标题开始原生开局、剧情、首月和城务操作；标准手柄通过浏览器轮询模拟并检测 B 取消，不是真手柄。 · Actual keyboard route from title; standard controller simulated through browser input polling, not a physical controller. |
| 原生 HUD 软件交互 · Native HUD interactions | **12/12** | 软件浏览器，对战前后的具名操作及界面反馈。 · Software-browser native controls and feedback. |
| 演武结算/回放 · Sandbox R4 | **28/28** | 软件浏览器正常演武到结算及回放（31.9 秒模拟、34 帧记录），重开与不写战役存档通过。 · Software sandbox completed naturally to result/replay, 31.9 simulated seconds and 34 recorded tape frames; rematch and no campaign-save writes. |
| 官方多屏 R1→最终 · Official screen matrix | 18/18 → **54/54** | 最终 9 配置 ×6 个检查点，无 findings 或 engine warnings；逐张视觉复看结论另记。非真机。 · Nine final profiles × six checkpoints with no findings or engine warnings; visual-review observations separate. Not devices. |
| 三星实机 · Physical Fold7 | **通过 · Pass** | 实体外屏横竖屏，南皮正常完成至结算与回放，野战部分流程；为最终小幅镜头/回放调整前的一次完整南皮路径。 · Cover display, both orientations, natural Nanpi trial through result/replay and partial field route before the last camera/replay refinements. |
| 实体 Fold7 最后专项 R2 · Focused physical retest | **通过 · Pass** | 最后镜头/回放修正后的 25 个指纹、8 项恢复，实际转屏及回放拖动；没有再次完整跑南皮。 · All 25 final-candidate hashes and eight restoration receipts, native rotation and replay scrubbing; not another full Nanpi completion. |

实际 PC 环境为 Windows Edge、ANGLE D3D11 / NVIDIA GeForce RTX 5090 Laptop GPU。标牌按原始单位身份点选，与原生指挥列表共享焦点/业务回调；可见战斗事件有实际浮动反馈，图片页和文字池保持预算内，环境/窗口调整保留原有战斗状态。未用 PC 窗口尺寸模拟代替 Fold7。 / The actual hardware routes use Windows Edge and RTX 5090 Laptop GPU. Native projected controls select the original game IDs, delegate focus to the authored roster, show existing event feedback, respect image budgets, and retain state through viewport changes. PC emulation is not a handset test.

官方最终多屏 54 张检查点逐张复看（9 种配置 ×6）：未见按钮进入模拟刘海区；固定开战/离开及结算按钮处于安全区。873×325 的紧凑敌方卡片占据上方部分地图，保留 3 个自方标牌，852×393 至少 4 个；窄竖屏的阵型/指挥列表需滚动，375×667 的切换按钮可能在初始滚动边缘局部裁切，固定开战仍可见。短横屏回放棋盘约 200 CSS px，缩放/选择行要滚动；野战配置的开始按钮初始在滚动区下方，返回可用。南皮战果模态在竖屏/桌面仍有较多空白。官方名为 `native-battle-paused` 的检查点实际截图是战斗运行状态（开始演武已暂停，测试又切换一次）；它验证战斗控件布局，不作为暂停视觉证明。真实暂停计时由手机和交互路线单独验证。 / All 54 final checkpoint pictures were reviewed. Actionable elements and fixed Begin/Leave/Result buttons avoid simulated notches. Compact enemy cards consume some upper-map space at 873×325 while leaving three friendly plates, and at least four at 852×393. Narrow portrait lists scroll; the toggle can be partially clipped at the 375×667 initial offset while fixed Begin remains reachable. Short-landscape replay and start configuration require scrolling; the replay board is about 200 CSS pixels wide. Nanpi result still contains excess blank space. Screens named `native-battle-paused` actually show the running state due to a fixture toggle, so they establish battle-control layout, not paused visuals. Physical/interaction pause timing is separate evidence.

### 三星真机 · Physical Galaxy Z Fold7 candidate

- Galaxy SM-F966U1，Android 17 / Chrome 158.0.8127.44 / Adreno 830 WebGL2；外屏横向 873×325 与纵向 411×813 CSS px，DPR 2.625，实际 CDP 触摸注入、本地服务。22 个选定候选文件指纹一致，8 项设备/临时浏览器环境恢复通过，无页面/控制台/HTTP 错误。该候选快照早于最终镜头/回放布局修正，不冒充最新字节。 / Actual physical cover screen in both orientations, touch injection on the device; tested 22 exact served-file fingerprints and eight device/browser restoration receipts, zero errors. This candidate snapshot precedes the last camera/replay layout tweaks.
- 南皮独立演武：正常开局/点选原生单位、实际旋转、暂停/继续，4×速自然运行 390 模拟秒至日落败北，没有注入数值、下达额外指令或调用自动结束；实际里程碑暂停后继续一次。打开战果中的回放，播放时间从 0 到约 1.824 秒，手指拖动时间轴到 299.197/390 秒，再查看战报、返回标题。 / The independent Nanpi trial runs naturally at 4× to the sunset defeat, 390 simulated seconds, with one ordinary milestone pause/resume and no simulated data adjustment, additional orders or forced finish. Replay plays 0→about 1.824 s, actual timeline drag seeks 299.197/390 s, opens the report, and returns to title.
- 野战演武：实际配置、开局、暂停（约 1.9 秒）、4×、旋转和部分实时回放（实际拖动到 6.061/7.9 秒）及退出标题均通过；**未在手机完成一场完整野战演武**。 / Field-trial configuration, opening, pause (about 1.9 s), 4×, rotation, partial live replay and return to title pass; **not a complete handset field-trial playthrough**.

| 实体外屏短样本 (~5 秒 RAF) · Physical cover-screen short RAF sample | 间隔 · n | p95 / max (ms) | >50 ms |
|---|---:|---:|---:|
| 横屏标题 · Title | 302 | 16.7 / 16.7 | 0 |
| 南皮演武 · Nanpi trial | 302 | 16.7 / 16.7 | 0 |
| 野战演武（暂停） · Field trial (paused) | 302 | 16.7 / 24.9 | 0 |

单次本地标题就绪约 3,451 ms；缺少同机位同条件旧版/新版重复冷启动对照。本表是短浏览器 RAF 间隔，非实际 GPU 执行/合成，不代表整场战斗负载。实体转屏发现部分地图取景问题，已作 PC 专项 19/19 后继续以下实际手持设备复测。未测内屏、实际手柄、真实长期战役、完整手机野战或主观扬声器听感。 / A single local title readiness of approximately 3,451 ms is not a matched/repeated cold-start comparison. These short browser frame intervals are not GPU/compositor or full-battle performance. The physical route exposed framing on rotation; PC focused retest passed 19/19 after correction, followed by the physical device retest below. Physical inner display, real controller, full mobile field battle, sustained full campaign and human speaker listening remain untested.

最后实际 Fold7 R2 专项（同一设备、最后候选）：25 个文件哈希、8 项恢复与零错误均通过。实际竖屏 5 个可见单位标牌，旋转至 873×325 后自动重构为 3 个，保持同一宿主/战斗；实际点击「定位」镜头距离约 95.37→45，此时紧凑敌方卡片仍可能暂时遮住全部名牌；点击「俯视」恢复 3 个。最后回放时间轴实际拖至 6.061/7.9，战报可打开；但极短横屏棋盘可见宽度约 200 CSS px，仍有放大阅读的体验空间。没有重复完整 390 秒南皮路径。 / Final focused physical Fold7 R2 passed 25 source hashes, eight restoration receipts and zero errors. Five native unit plates in portrait become three after the short landscape auto-frame while retaining the same battle/host. Actual Locate reduces camera distance about 95.37→45 and can temporarily conceal all plate targets behind the compact enemy card; Overview restores three. Actual field replay seeks 6.061/7.9 and opens the report, but the short-landscape board visibly spans around 200 CSS pixels. This remains a minor UX improvement opportunity. The full 390-second Nanpi route was not repeated after polishing.

| 最后实体外屏专项 (~5 秒 RAF) · Final targeted physical sample | 间隔 · n | p95 / max (ms) | >50 ms |
|---|---:|---:|---:|
| 横屏标题 · Title | 302 | 16.7 / 16.7 | 0 |
| 南皮演武 · Nanpi trial | 301 | 16.7 / 33.2 | 0 |
| 野战演武（暂停） · Field trial (paused) | 303 | 16.7 / 16.7 | 0 |

### 画面检查 · Visual checks

新旧战场参考、原生布阵、名牌、战报及回放均已在各自配置中复核。Fold7 外屏另检查了南皮演武、转屏自动取景和定位遮挡。 · The matched battle views, native deployment, nameplates, reports and replays were reviewed under each recorded profile. The physical Fold7 cover-screen route also covered Nanpi, rotation framing and locate occlusion.

## 原生界面第三批 · Native interface batch three (2026-11-28–29)

- 公开发布 · Publication: [PR #308](https://github.com/cnedwin/PortedGamesEgret/pull/308) 合并 `41ff086f` 后，[Pages 46163054628](https://github.com/cnedwin/PortedGamesEgret/actions/runs/46163054628) 成功。下列仍为第三批各候选本地实测，不改写为第四批版本或公开真机复测。 / Batch three was deployed following merged PR #308, run 46163054628. Its recorded local candidate tests remain distinct from batch four and are not a public-device retest.

本节为本地候选阶段记录，沿用引擎 `7fb371acb8bab254cf1c49b9da0ac0eed0c06fb4`。原生化城池/军团详情、首月引导、记录/提示、互动地图名牌，以及包含原设置/存档在内的 18 类业务对话框。规则、数值、游戏资源、存档格式及 World3D 画质未改变；战场专用布阵、指挥与回放表现仍待第四批。 / This local-candidate record uses the same engine pin. The city/army sheets, first-month coach, journal/feedback, interactive map plates and 18 business-dialog types (including previous settings/saves) now use native UI. Simulation, balance, assets, save format and World3D quality remain unchanged. Battle-specific deployment, commands and replay presentation remain batch four.

### 本地验收 · Local acceptance

| 测项 · Check | 实际结果 · Observed result | 范围与限制 · Scope and limits |
|---|---|---|
| Node R1→R2 | 233/233 → **236/236** | 新增 3 项布局相关测试；R2 全集通过，严格引擎接口检查零错误。 · Three added layout-related tests; full R2 suite passes, with no strict engine-interface errors. |
| 软件浏览器 · Software browser R2 | 53/53 | 保留原流程及断言，包括开局、武将、战果/存读档、横竖布局、城市面板、速度与暂停；最终小幅布局调整前。 · Existing route and assertions, before the last minor layout refinements. Not a device test. |
| 最终软件浏览器 · Final software browser R5 | **54/54** | 最终确认取消回归新增一项，旧路线仍完整通过。固定参考截图：原生标题/设置 0.00% 差异、原战场 0.26%。 · All original assertions plus one native-confirmation cancellation; baseline title/settings 0.00% difference, original battle 0.26%. Not hardware/device metrics. |
| PC 对话框 · Hardware dialog R4 | 15/15 | Windows Edge/RTX 实际浏览器，鼠标、键盘及原生文本编辑；两个隔离预览见下文。 · Actual PC hardware with mouse, keyboard and native editing; two isolated previews noted below. |
| PC 地图名牌 · Hardware marker R1 | 20/20 | 同一个引擎和渲染器、城市/军团点击、模态遮挡、英文化、PC 窗口横竖重排、资源上限；非手机。 · Same renderer/engine, map picking, modal suppression, localization, desktop viewport reflow and bounded native resources. Not a phone test. |
| 官方多屏 R2 · Official screen matrix | **126/126** | 9 种屏幕配置各 14 个检查点，零 findings/engine warnings；浏览器布局配置非真机。 · Nine browser profiles, 14 checkpoints each; no findings or engine warnings. Not devices. |
| 实体 Fold7 · Physical Fold7 | **通过 · Pass** | 实际 Android 触摸、外屏横竖屏；22 个候选文件指纹及 8 项设备恢复均通过。详见下文。 · Actual Android touch on the cover display, all 22 selected source fingerprints and eight restoration checks. See below. |
| PC 原生确认追加 · Native confirmation R1 | **4/4** | 实际 RTX 浏览器的独立外交取消流程；保留原外交状态、下层界面及原生焦点；零页面/控制台/HTTP 错误。后续新增确认/通知/提示不是此前手机路线的一部分。 · Separate hardware route for canceling native diplomacy confirmation preserves state, underlying sheet and focus, with no console/page/HTTP errors. Newly added confirmation/badge/hint behaviors are not included in the earlier phone coverage. |

- R4 对话框实际流程：桃园结义事件不可被 Escape 跳过；武将名册通过引擎文本编辑器输入「刘备」、切换详情并显示画像；科技树 Graphics 连线与具名焦点、演义树 Graphics 连线、外交滚动。势力详情及出征滑条通过原有 `app.open` 独立预览（不执行出征）；实际键盘 Home/End 为原有范围 0/7,800。原第二批设置配乐滑条 Home 回归通过。无页面/控制台/HTTP 错误；此非完整战役或真人输入法验收。 / Actual R4 checks cover blocked story dismissal, browser-native roster search for 刘备, officer dossier and portrait, connected/focusable invention nodes, tale links and diplomacy scrolling. The realm sheet and muster slider use isolated existing-dialog entry, without issuing a campaign command; actual Home/End reaches 0/7,800, and the original music-volume Home check still passes. No console/page/HTTP errors. This is not a full campaign or physical IME test.
- R3 曾实际发现城池侧栏覆盖顶栏势力按钮及首月提示右边裁切；随后的 HUD 位置调整与名牌路线是另一次验收。 / Actual R3 exposed the city sheet covering the faction control and a clipped guide. The subsequent HUD position changes and marker route are a separate verification run, not retroactive credit for R3.
- 名牌 R1 环境：Windows Edge 158.0.4370.45，ANGLE D3D11 / NVIDIA GeForce RTX 5090 Laptop GPU。实点城市并选中对应原有 ID；通过已有游戏出征流程建立军团后，实点军团选中同一 ID；模态打开时地图名牌全部退场。英文和 PC 411×813 竖屏重排仍保留同一暂停战役、原有渲染器和 Engine；实际报告无页面/控制台报错、无遗留 campaign DOM 名牌。最终样本 127 个逻辑记录、2 个可见名牌/2 个池对象、1 个可见头像；本帧 7/64 图像页、refusedFrames=0。仅为该场景的诊断快照，非全部地图峰值或性能测量。 / Marker R1 used hardware Edge 158.0.4370.45 with RTX 5090 Laptop GPU. Actual pointer picks select the original city and newly mustered army IDs; modal views suppress underlying map plates. English and PC portrait reflow retain the paused campaign, engine and renderer. There are no runtime errors or remaining campaign DOM plates. The final snapshot has 127 logical records, two visible/pooled plates, one portrait, seven of 64 image pages and zero refused frames; this is neither a peak budget nor a frame-rate measurement.

### 实体三星 Fold7 · Physical Galaxy Z Fold7 (candidate)

- Galaxy SM-F966U1，Android 17 / Chrome 158.0.8127.44，ANGLE / Qualcomm Adreno 830，外屏实际 873×325 与 411×813 CSS px，DPR 2.625；本地候选和实际 CDP 触摸注入，22 个选定文件指纹匹配，零页面/HTTP 错误，8 项设备/测试环境恢复均通过。此为实体设备测试，不是徒手操作或内屏测试。 / Physical cover-display hardware in both orientations, local candidate with actual CDP touch injection; all 22 selected served-file hashes and all eight restoration checks passed, with no page/HTTP errors. This is device testing, not unaided hand input or inner-display testing.
- 跟随开局剧情、首月提示、触摸原生城市名牌；切换营建/政令/武将/概况标签，实际滚动科技、外交与武将名册（原生各约 379.3 单位），旋转保留宿主/战役状态，单指拖动约 117.8 CSS px、双指地图缩放跨度 344.9→411.2，继续至 day38 后暂停。 / Actual opening story, first-month guide, native city picking, all four city tabs, genuine native list scrolling (~379.3 units each in inventions, diplomacy and officers), orientation changes retaining the game/host, real drag and pinch, and resume then pause at day 38.

| 实体外屏场景 · Physical cover-screen (~5 s RAF sample) | 间隔数 · n | p95 / max (ms) | >50 ms |
|---|---:|---:|---:|
| 横屏标题 · Landscape title | 301 | 16.7 / 33.1 | 0 |
| 横屏地图 · Landscape realm | 302 | 16.7 / 16.7 | 0 |
| 竖屏地图 · Portrait realm | 304 | 16.7 / 16.7 | 0 |

三组短样本只反映浏览器帧间隔，不是 GPU 执行、合成或整场战斗数据；单次标题从导航等待就绪约 2,219 ms，未经重复冷启动对照。 / These short samples measure browser-frame intervals, not GPU execution, compositor or full battle performance. The single observed title readiness was about 2,219 ms; no repeated matched cold-start experiment was conducted.

官方多屏 R2：phone-small、phone-notch、phone-notch-wide、phone-tall、tablet、tablet-wide、foldable-cover-wide、foldable、desktop，全九种配置 14 个检查点通过；包含中英标题、设置、开局/自建势力/新武将、开篇、首月、城务、出征、科技、外交、武将和记录。自动验证通过不意味着每个滚动区域的初始所有文字同时可见。 / The nine official profiles passed all 126 listed checkpoints, including bilingual title, setup/registration, native campaign guide/city screens and dialog examples. This does not imply every scrollable item is simultaneously visible at the initial offset.

- 126 张检查点原图均已通过独立汇总视觉复看（18 张适配缩放、未裁剪接触表）。所有屏幕未见操作按钮或固定底栏进入模拟刘海遮挡区；首月提示、城池与小地图各占独立区域。极短横屏 873×325 的科技树节点与武将列表要向下滚动才能见到，出征先显示第一位武将；固定返回/取消/出征仍可见。第二批遗留 873×325 标题语言切换时的滚动位置可裁掉部分第一个入口；桌面/平板英文标题尾注位于初始滚动视口之外。短剧情和记录模态仍有较多空白。这些是实际看图所得的体验限制，不是自动布局失效。 / All 126 checkpoint images were visually reviewed via 18 uncropped fit-only contact sheets. No actionable controls or fixed footers intruded into simulated notches; the coach, city sheet and minimap occupy separate regions. The shortest landscape view (873×325) requires scrolling to reach invention and officer rows and initially exposes only the top muster officer; fixed Back/Cancel/Muster controls remain visible. The batch-two language-switch title clipping remains in that viewport, English title attribution lies below the initial desktop/tablet viewport, and short story/chronicle dialogs contain excess blank space. These are observed UX caveats, distinct from layout-verifier failures.
- 18 张实体 Fold7 画面复看确认首月引导、选择城市与四类城务标签、三类原生长列表滚动；近看部分小字号仍有轻微光栅阶梯。 / Review of all 18 physical-device captures corroborates the guide, picked city, four city tabs and three long-list scroll paths; some small native glyph edges remain visibly stepped at close inspection.

### 画面检查 · Visual checks

Windows 硬件浏览器核对了对话框与地图路线，包括城池与军团名牌、出征选择及竖屏窗口配置。实体 Fold7 外屏在 411×813 CSS 像素竖屏下另核对首月引导、城务政令、科技树滚动和地图手势。 · The PC browser covered dialogs, map markers, muster and portrait viewport emulation. The physical Fold7 cover display separately covered the coach, city orders, invention scrolling and map gestures in portrait.

目前没有第三批同机位性能对照、公开端完整实机复测、实体内屏/完整手机战役或长时间高负载结论。官方多屏 R2 和实体外屏路线早于最后一次原生确认/通知/提示微调；其后另有最终软件 R5 54/54 和 PC 隔离确认 4/4，但尚未在同一手机或全部配置重复最后变更。第二批的性能和真机数据仍单独保留，不挪用为第三批结果。 / Batch-three matched performance, full public-device retest, physical inner display/full mobile campaign and sustained high-load results remain unmeasured. The official screen matrix and physical-device route precede the last confirmation/badge/hint polish. Final software R5 (54/54) and isolated PC confirmation (4/4) followed, but the last changes have not been repeated across all profiles or on the same phone. Batch-two figures below remain separate evidence.

## 原生界面第二批 · Native interface batch two (2026-11-28)

- 公开版追加复测 · Public follow-up: [PR #306](https://github.com/cnedwin/PortedGamesEgret/pull/306) 合并 `d726a21c220b9da308dffa247b5afca1e2bdbc88` 后，[Pages 运行 46160930591](https://github.com/cnedwin/PortedGamesEgret/actions/runs/46160930591) 成功。独立 Windows Edge 158.0.4370.45 访问实际公开英文版，**7/7** 通过：HTTP 200、实际英文标题及按钮、鼠标打开/关闭原生设置、index.html 和 main.mjs 绝对指纹吻合、零浏览器/HTTP 错误。单次公开标题就绪 9,138 ms，不能与下述本地启动值直接比较。 / The successful Pages deployment of merged batch two passed seven distinct assertions in an actual public English browsing session: HTTP, title/control, settings open/close, two served-file hashes and no errors. One public readiness measurement was 9,138 ms, not directly comparable to the local cold sample.

- 版本与范围 · Pin and scope: `7fb371acb8bab254cf1c49b9da0ac0eed0c06fb4`，与独立引擎升级后的旧 UI 对照，保留 3D 场景、资源、规则、数值、存档格式。原生化标题、开局与自建势力、武将登录、设置/存档/确认、天下图顶栏和小地图，复用同一个 Play/World3D 宿主。 / Same pin on both sides of the UI comparison; gameplay, saves and World3D assets are retained. The native shell includes the title, campaign/custom banner setup, officer registration, settings/saves/confirmation, realm HUD top bar and minimap on the shared Play/World3D host.
- 自动验收 · Automated acceptance: Node **217/217**；`test/accept.mjs` R6，SwiftShader 软件渲染 **53/53**（包括原路线、原生独立音量、存读档、中文武将姓名编辑与自建势力开局）；官方屏幕验收 **9/9** 配置各 6 个界面检查，共 **54/54**（中英标题、设置、剧本开局、自建势力、武将登录，含刘海/窄横屏/平板/折叠屏配置；无 findings 或 engine warnings）。屏幕配置不是物理设备。 / All 217 Node tests and 53 browser assertions passed, plus six official checkpoints on each of nine screen profiles. The 54 screen checks are browser layout configurations, not physical devices.
- PC 真机设置 R3 · Hardware-backed settings R3: Windows Edge / NVIDIA GeForce RTX 5090 Laptop GPU (ANGLE D3D11), **8/8**：原生设置可打开，Home/End 将配乐音量置 0/100%，真实鼠标拖动保存到 77%，独立关闭音效，Escape 返回打开者焦点，实际 GPU，零控制台/页面错误。 / The native settings sheet, Home/End, actual mouse drag, independent effects, Escape focus restoration and real hardware checks all passed with no console or page errors.

### 同机位 PC 性能 · Matched PC performance

两版均为本地 HTTP、同引擎、1280×720、高画质、固定机位，等待地形流式加载稳定后分别采集约 2.4 秒真实浏览器 RAF 间隔；这是受控场景短样本，不是完整战役或 GPU 执行/合成计时。 / Local HTTP and the same engine pin, high quality, 1280×720, fixed cameras, streamed terrain settled; approximately 2.4 seconds of browser RAF intervals per sample. These are controlled short samples, not a full playthrough or GPU/compositor timings.

| 场景 · Scene | 改前 p95 / n | 改后 p95 / n | 最大间隔 ms · Max before → after | World3D draws / triangles（两侧相同 · unchanged） |
|---|---:|---:|---:|---:|
| 标题 · Title | 4.3 / 568 | 4.3 / 568 | 8.5 → 8.4 | 96 / 565,500 |
| 平原 · Pingyuan | 4.3 / 566 | 4.3 / 565 | 8.4 → 8.5 | 63 / 317,080 |
| 南皮演武 · Nanpi deployment | 4.3 / 544 | 4.3 / 547 | 16.8 → 16.7 | 140 / 1,059,477 |

各样本 p50 为 4.2 ms，>50 ms 的间隔均为 0，零浏览器错误。**冷启动仍需优化**：旧标题 ready 1,667.2 ms → 新版 title ready 且原生按钮可用 3,003.4 ms；进入天下图 ready 847.8 → 997.5 ms。各一次；新标题多一道实际原生控件就绪检查，未归因网络、资源、UI 或 GPU，不以此判断稳态改善或引擎回退。 / Both versions have 4.2 ms p50, zero >50 ms intervals and zero browser errors in the settled samples. Single cold runs show the additional title readiness wait (1,667.2 → 3,003.4 ms) and realm readiness (847.8 → 997.5 ms); the native title additionally awaits its real button. Further phase attribution is needed.

标题、平原和南皮演武均复核了两版的 PC 实拍画面。 · PC captures of the title, Pingyuan and Nanpi deployment were reviewed for both revisions.

### 三星实机 · Physical Galaxy Z Fold7

- 外屏 Galaxy SM-F966U1，Android 17 / Chrome 158.0.8127.44 / Adreno 830 WebGL2，中画质、中文，实际横屏 873×325、竖屏 411×813、DPR 2.625；新版本局域 HTTP/USB reverse，20/20 选定服务源与运行时文件指纹匹配，零页面/HTTP 错误，测试租约和环境恢复。 / Physical cover display in the two listed orientations, local candidate; all 20 sampled served-file fingerprints match, with no runtime/HTTP failures and device state restored.
- 原生触控滑条实测接触 0→1→0：配乐 55%→29%，音效 80%→66%，独立预览、释放后应用状态/存储/音量一致，返回设置开启者焦点；竖屏触点约 363.9×44 CSS px。 / Actual touches changed the music and effects ranges independently, previewed sound, committed the final values after release to the game, storage and mixer, and restored opener focus.
- 旧版短横屏首月提示底部超出屏幕至 y373.60；新版底部 y313.33（325px 屏幕），实际滚动 0→56.38 px，主操作按钮全部可见，小地图未被覆盖。单指拖动地图、双指张合、点击城池、原生小地图/归城、继续至 day34 后暂停及横竖旋转保留同一宿主/地图/战役对象均通过。 / Actual scrolling reveals the clipped first-month action; map drag/pinch, city selection, minimap/home-city, continuation then pause and rotation retain the same live campaign.

| 外屏场景 · Cover-screen sample (~5 s) | RAF 次数 · Intervals | 原生 p50/p95/max (ms) | >50 ms |
|---|---:|---:|---:|
| 标题横屏 · Title landscape | 302 | 16.6 / 16.7 / 16.7 | 0 |
| 标题竖屏 · Title portrait | 302 | 16.6 / 16.7 / 24.9 | 0 |
| 暂停地图横屏 · Paused map landscape | 302 | 16.6 / 16.7 / 16.7 | 0 |
| 暂停地图竖屏 · Paused map portrait | 302 | 16.6 / 16.7 / 41.6 | 0 |

上述均为浏览器帧间隔，约 60 Hz，并非 GPU 耗时或高负载战斗。B2 本地冷启动 2,252 ms（另两次 2,083/3,468），B1 公开 CDN 6,348/7,126 ms；网络和传输不同，不作为提速证据。 / These are browser frame intervals, not GPU times or high-load fights. B2 local cold starts and B1 public CDN cold starts are different transports and not evidence of speedup.

实体机复核了竖屏设置、开局、首月引导滚动与地图。浏览器另复核了武将登录和自建势力。 · Physical-device checks covered portrait settings, setup, coach scrolling and the map. Browser checks separately covered officer registration and custom-banner setup.

**限制 · Limits:** 原生文字边缘在外屏仍略有阶梯，短横屏首月提示与旧城池面板边缘仍小幅重叠（可关闭提示）；其余城池/剧情/战斗等业务 UI 暂留旧版。未测试物理 Fold7 内屏、手机英文切换、完整手机战役、长时间密集战斗、人的扬声器主观听感或实体 iPhone。本节是候选的本地验收，不代替 GitHub Pages 发布后验证。 / Mild native text stair-stepping and a small guide/legacy-city overlap remain. The inner display, physical iPhone, mobile English switch, full mobile campaign, sustained battle load and human speaker listening were not covered. This is local candidate acceptance, not post-deployment verification.

## 引擎独立升级 · Engine-only refresh (2026-11-28)

- 对照版本 · Comparison: `82561d6338a805f0e0459a2d5d42a284f9385b30` → `7fb371acb8bab254cf1c49b9da0ac0eed0c06fb4`；同一游戏提交的规则、资源、界面和存档。 / Identical gameplay source, assets, UI and save format. The pinned engine was built with Node 26.7.0 and copied with the official vendor tool.
- Node: 196/196 → 196/196. `node tools/balance.mjs` 种子 7 的最终统计及逐年代数据一致，仅程序报告的运行时间不同。 / Seed 7 yields identical era tables and final tallies; the reported running times differ.
- 软件渲染 · Software browser acceptance: 50/50 → 50/50. 原测试把两个含「寻访」的按钮都匹配到了；仅为该定位器增加 exact:true，未删断言、未重拍旧截图基线。旧版严格原脚本止于该歧义，修正后完整路线通过。新版标题和设置对固定软件参考图差异均 0.00%。 / The sole selector correction is exact matching for the ordinary Search button; the old script otherwise stops on two matching controls. All original assertions remain and the reference images are unchanged; candidate title/settings differ by 0.00% from them.
- 真显卡 · Hardware-backed browser: same Windows Edge / ANGLE D3D11 / NVIDIA RTX 5090 Laptop GPU, 1280×720, high quality. 两个硬件样本均为自动浏览器交互、非真人通关；旧软件基线和硬件画面不能混比（标题、设置固定跨渲染器差异约 9.30%、2.40%），48 项功能断言全部通过。 / Both are automated real-PC browser routes, not human campaign completion. The two software-reference image comparisons on hardware have the same pre-existing renderer differences; all 48 functional assertions pass. Portrait below is PC emulation, not a handset.
- 官方验收器 · Official generic verifier: pass 8/8、无错误、无警告、无失败请求，已声明 ready 3,616 ms。默认 Playwright 的固定 Chromium 缓存缺失；通过官方 --playwright 参数只选择已安装 Edge 可执行文件并保留软件渲染标志、原判定。 / Missing the pinned Chromium executable locally, the supported --playwright transport selects installed Edge; the verifier retains all checks and software-renderer flags. Strict source check: 0 errors, 0 warnings (135 files, 21 engine imports).

| 实际 PC 浏览器采样 · PC frame-interval sample | 改前 p95 / n | 改后 p95 / n | 改前/后最大间隔 · Max ms |
|---|---:|---:|---:|
| 城池 · City, high | 8.4 ms / 276 | 8.4 ms / 269 | 312.5 / 325.0 |
| 战场 · Battle, high | 4.3 ms / 469 | 4.3 ms / 455 | 29.2 / 33.3 |
| 390×844 PC 模拟 · Emulation, low | 8.4 ms / 279 | 8.3 ms / 289 | 1674.9 / 1758.3 |

标题冷启动初次间隔约 3.55 → 3.29 秒（4/5 个样本）；不是稳态帧率。上述为浏览器帧间隔，非 GPU 执行或呈现耗时。软件渲染 F1、地形和首次城池构建优化仍待专项验证。 / First title intervals about 3.55 → 3.29 s (four/five samples) are not a steady-state rate. These are browser callback intervals, not GPU execution or presentation latency. Software F1, terrain and first city construction remain separate work.

| 同显卡旧版/新版截图 · Hardware before/after | 任一 RGB 通道差 >40 的像素比例 · Changed pixels |
|---|---:|
| 标题 · Title | 0.00857% |
| 设置 · Settings | 0.00011% |
| 城池 · City | 0.00553% |
| 战场 · Battle | 0.05024% |
| 竖屏 PC 模拟 · Portrait emulation | 0.0000% |

对比使用当时未压缩的原始 PNG。 / Pixel checks used the original uncompressed PNG captures.
未运行：实体手机/平板（本批）、Safari/Firefox/读屏/真手柄、多屏 UI 用例、完整真人战役。 / Not run for this batch: physical phone/tablet, Safari/Firefox, screen reader, physical controller, full multi-screen UI cases, complete human campaign.

## iPhone 配置的 World3D 首场景追加验收 · WebKit first-world-scene check

- Windows Playwright WebKit 26.6, iPhone 15 Pro 竖屏配置，393 × 659 CSS px；公开 Pages d1bcff69 与候选本地 HTTP，均全新上下文、真实浏览器触摸。 / Windows WebKit with an iPhone 15 Pro portrait profile; clean browser contexts, actual browser touch events, public baseline at d1bcff69 and local candidate. Not a physical iPhone.
- 路线 / Route: 新的征程→开局→城池大地图 / New campaign → start → city map.
- 改前：地图全黑、只剩城市名称及 DOM 控件；frame 197，37 draw calls / 101,290 triangles，3D backing buffer 235 × 395，截图没有场景。 / Before: missing visible 3D scene at a 235 × 395 backing buffer despite renderer submissions.
- 改后：标题与开局地图均恢复；关闭首月建议/城池详情后可见完整城墙、道路、地形及树木；frame 354，36 draw calls / 101,146 triangles，backing buffer 393 × 659，前后仍为 low 画质。 / After: title and map restore; after dismissing the first-month guide and city detail, the walls, roads, land and trees are visible; frame 354, 36 draw calls / 101,146 triangles, 393 × 659 backing buffer, still using the low quality tier.
- src/view3d/stage.mjs 只在移动 Apple WebKit 主机指定官方 `dynamicResolution:false`；保留其他平台、画质档、资源及玩法不变。 / Only mobile Apple WebKit passes the official dynamicResolution:false option, preserving the quality tiers, assets and other hosts.
- Node 196/196 通过；复测页面异常、控制台错误、HTTP 错误、失败请求均为 0。 / 196/196 Node checks pass and there are zero page exceptions, console errors, HTTP errors and failed requests.
- 分辨率锁定由 92,825 像素提升至 258,987（约 2.79 倍），是修复画面缺失的代价；没有在真实 iPhone GPU 上测到开销，不能将无头 WebKit 的 frame 计数当帧率，也不能断言故障根因完全在浏览器或引擎。 / Fixed resolution raises pixel area from 92,825 to 258,987 (about 2.79×). Physical iPhone GPU cost is unmeasured; frame counter values are receipts, not FPS, and ultimate engine/browser root cause has not been established.

## iPhone 配置 WebKit 启动回归（2026-11-28） · WebKit startup compatibility

Windows 上的 Playwright WebKit 26.6，iPhone 15 Pro 设备配置，竖屏 393 × 659 CSS px，独立的新浏览器上下文；不是 iPhone 真机或 iOS Safari 本体。改造前测试公开 Pages，改造后测试候选工作树的本地 HTTP 服务。

Windows Playwright WebKit 26.6 with an iPhone 15 Pro profile (portrait, 393 × 659 CSS px, isolated fresh browser context); not a physical iPhone or iOS Safari itself. Baseline: public Pages; retest: candidate worktree over local HTTP.

- 引擎副本 · Engine: `82561d6338a805f0e0459a2d5d42a284f9385b30`.
- 改造前：加载页停滞并报告 AUDIO_HOST_UNAVAILABLE；本环境缺少两个 AudioContext 构造器。src/audio/sound.mjs 仅在该错误时提供无声可选服务，正常音频路径不变，其他错误照常抛出。 / Before: loading stalled with AUDIO_HOST_UNAVAILABLE; both audio context constructors are absent. src/audio/sound.mjs treats only that error as unavailable optional audio; the usual audio path is unchanged, and other errors propagate.
- 改造后 / After：标题正常，实际触摸设置打开设置，即使这个测试环境没有 Web Audio 也不阻止进入标题。 / The title displays correctly, touching Settings opens its panel, and the tested no-Web-Audio host no longer blocks startup.
- 复测无页面异常、控制台错误、HTTP 4xx/5xx 或失败请求（四项均 0）；`node --test test/*.test.mjs`：195/195 通过。 / No page exceptions, console errors, HTTP 4xx/5xx or failed requests on the local retest (zero in each category); 195/195 Node tests pass.
- 仅验收启动、首屏截图及一次浏览器触摸操作；未覆盖整局、设备横竖屏切换、物理 iPhone、真实 iOS 音频、Safari 版本差异或性能。 / Startup, title screenshot and one browser touch event only; full playthrough, rotation, physical iPhone, real iOS audio, Safari version variation and performance were not covered.

**历史基线 · Historical baseline**

本页记录 3D 天下图初版的软件渲染数据。新版立绘、场景配乐和地图远近景的实测记录见 [README](README.md#已验证--verified)。

This page records the first 3D realm build in software rendering. See the README for the later artwork, soundtrack, and map verification.

按 [QUALITY-CHECKLIST.md](../docs/QUALITY-CHECKLIST.md) 验收。自动项由 `node tools/quality.mjs NineProvinces` 测量并写入本文件；人工和真机项没有跑过的写「未运行」。

Checked against QUALITY-CHECKLIST.md. The automatic items were measured by `node tools/quality.mjs NineProvinces`, which writes
this file; items by hand or on a device are marked not run until someone runs them.

## 测量环境 · Where it was measured

- 日期 · Date: 2026-11-23
- 浏览器 · Browser: 无头 Chromium 153.0.8010.12，SwiftShader 软件渲染（没有显卡） · headless, software rendering, no GPU
- 机器 · Machine: Linux 容器 · a Linux container, linux x64, Node v22.23.4
- 首屏一项的限速 · Start-up throttling: 下行 10 Mbps、上行 5 Mbps、往返 40 ms，CPU 降速 ×4 · down 10 Mbps, up 5 Mbps, 40 ms round trip, CPU slowed ×4
- 帧时间是软件渲染下的数字，只说明无头环境里的情况，不代表真机 · Frame times are from software rendering and say nothing of real devices.

## 结果 · Results

| 编号 · Item | 标准 · Standard | 方式 · How | 结果 · Result | 测量 · Measured |
|---|---|---|---|---|
| T1 | 触屏走完主流程 · The whole game by touch | 真机 · device | 未运行 · not run |  |
| T2 | 触控区 ≥ 44×44 CSS px · Touch targets ≥ 44 × 44 CSS px | 自动 · automatic | 达标 · pass | 4 controls, all at least 44×44 |
| T3 | 不误触下拉刷新和双击缩放 · No pull-to-refresh or double-tap zoom | 自动 · automatic | 达标 · pass | overscroll held, touch-action none, double-tap zoom off |
| F1 | 桌面帧时间 p95 ≤ 16.7 ms · Desktop frame time p95 ≤ 16.7 ms | 自动 · automatic | 不达标 · fail | p95 233.3 ms over 25 frames |
| F2 | 中端手机帧时间 p95 ≤ 33 ms · Mid-range phone frame time p95 ≤ 33 ms | 真机 · device | 未运行 · not run |  |
| L1 | 首屏 ≤ 3 s（10/5 Mbps、40 ms、CPU ×4） · Start-up ≤ 3 s (10/5 Mbps, 40 ms, CPU ×4) | 自动 · automatic | 达标 · pass | 2.8 s to the first playable screen, 3.1 MB |
| O1 | 横竖屏与窗口尺寸 · Orientation and window sizes | 自动 · automatic | 达标 · pass | 1280×800, 390×844, 844×390, 768×1024 and live resizing: fits, no errors |
| I1 | 中英文全可切换，英文下无中文 · Both languages; no Chinese left in English | 自动 · automatic | 达标 · pass | html lang "en", no Chinese in page text or names |
| I2 | 画布上的字也随语言切换 · Words drawn on the canvas follow the language | 人工 · by hand | 未运行 · not run |  |
| I3 | 长英文不溢出 · Long English does not overflow | 自动 · automatic | 达标 · pass | no page text cut off at 390 px in English |
| A1 | 键盘可到达控件，焦点可见 · The keyboard reaches controls; focus shows | 自动 · automatic | 达标 · pass | Tab → "Load" (outline) |
| A1m | 只用键盘走完主流程 · The whole game by keyboard alone | 人工 · by hand | 未运行 · not run |  |
| A2 | 读屏读出主要按钮 · A screen reader names the main buttons | 自动 · automatic | 达标 · pass | 4 named controls, e.g. button "New campaign", button "Load", button "Settings" |
| A3 | 尊重 prefers-reduced-motion · prefers-reduced-motion is honoured | 自动 · automatic | 达标 · pass | the code reads prefers-reduced-motion or offers a setting |
| S1 | 存档损坏不崩溃 · A broken save does not crash | 自动 · automatic | 达标 · pass | unreadable text; started without an uncaught error (keys: nine-provinces) |
| S2 | 存档版本不匹配不崩溃 · A save of another version does not crash | 自动 · automatic | 达标 · pass | a save from a newer version; started without an uncaught error (keys: nine-provinces) |
| S3 | 存储不可用不崩溃 · Refused storage does not crash | 自动 · automatic | 达标 · pass | storage refused: started without an uncaught error |
| S4 | 存档出问题时提示并可重开 · A save problem is told and a fresh start offered | 人工 · by hand | 未运行 · not run |  |
| E1 | 无控制台错误 · No console errors | 自动 · automatic | 达标 · pass | 0 errors |
| E2 | 资源失败有错误界面和重试 · A failed file shows an error and a retry | 自动 · automatic | 不适用 · n/a | the game loads no image, sound, font or data file |
| E3 | 切到后台再回来不出错 · Hidden and shown again without errors | 自动 · automatic | 达标 · pass | no errors; the game or the engine loop watches visibility |
| E4 | 切回后声音和计时正常 · Sound and timers right after coming back | 真机 · device | 未运行 · not run |  |

自动项不达标 · Automatic items failing: F1。真机项（T1、F2、E4）和人工项（I2、A1m、S4）未运行，除非上表另有记录 · Device and by-hand items were not run unless the table says otherwise.

## 人工与真机结果 · By hand and on devices

- A1m、S4：由本目录的 `test/accept.mjs` 在无头 Chromium 里覆盖——只用键盘走完标题、设置、一局和结算，存档改坏后标题显示提示并重新开始。没有由人另做，也没有用真读屏。 · Covered by this folder's acceptance script in headless Chromium: the whole path by keyboard, and the notice after a broken save. Not done again by a person, nor with a real screen reader.
- T1、F2、E4、I2：未运行 · not run.

- 54 张多屏检查点截图逐张复核：菜单边框和固定按钮不进入模拟刘海；873×325 短横屏在语言切换后可保留滚动位置，首个入口可能部分裁在滚动区域外，向上滚动可完整看到。其他滚动列表截断在自身视口，固定返回、保存、开始按钮可见。正式场内界面和内屏实机仍待后续批次。 / All 54 screen checkpoint pictures inspected: menu frames and fixed controls avoid simulated notches. After changing language at 873×325, retained scroll position can partly clip the first title action inside its own scroll body; scrolling up reveals it. Other scrolling lists clip within their own viewport, with fixed Back, Save and Start controls visible. Full in-game native UI and physical inner-screen checks belong to later batches.

### 2026-12-21 · 南皮候援

macOS 27.2.1、Edge 159.0.4402.55 无头 Metal。Node 覆盖胜负战果、横竖屏按钮、试算候援 2 日耗粮 35 和取消/确认分支。check 零错误零警告，accept 全部通过。发布包演武经撞城门预览、战果、军议、取消和确认，取消前后浏览器存储一致，开局刘备平原 7,800 人。未测试手机真机。
