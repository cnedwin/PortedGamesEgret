# 品质验收 · Quality — 哪吒闹海 · Nezha Stirs the Sea

## 7.5.0 · 2026-12-25 本地回归 / Local regression

引擎副本检查通过，Node 51/51，Windows Chrome 159 独显打开本地发布包首屏。场景验收 **PASS**，通用 verify **PASS**，自动品质 **OK**。本轮真机未运行。下方保留历史记录。

Engine copy checked. Local Pages startup passed on Chrome with an RTX 5090 Laptop GPU. No phone run in this pass. Earlier results follow. [结果说明 / Test key](../docs/EGRET-7.5.md).

## 2026-12-25 · 白鹭 7.5.0 海面预警 · Sea lane cues

启动复测 · Startup. 10/5 Mbps、40 ms、四倍 CPU 限速。统一检查 L1 从 3.1 秒到 2.0 秒，首屏传输从 2.0 MB 减至 1.7 MB。只预加载共享大模块时测到过 3.8 秒。最终版本还让图集与后端并行准备，加载与标题共用背景，禁用缓存时标题图从两次请求减到一次。L1 从页面加载后计时。另从导航开始计时，两轮到可操作分别为 4.50、4.31 秒，静止标题 F1 为 4.3 ms p95。失败重试及原有两张基线继续通过。

With 10/5 Mbps, 40 ms latency and fourfold CPU throttling, the repository L1 interval went from 3.1 s to 2.0 s. Preloading common chunks alone had measured 3.8 s. The final build prepares the atlas alongside the backend and shares the title backdrop with the loading screen, reducing title requests from two to one without caching. Transfer fell from 2.0 MB to 1.7 MB. L1 starts after page load. Separate navigation-to-ready samples took 4.50 and 4.31 s. Idle-title F1 was 4.3 ms p95. Retry and both existing visual baselines passed.

Windows Edge 159.0.4402.78，405 × 800，测试场景从固定种子 11、敖丙和共 140 个敌人开始。保持敌人与主角存活以维持压力，战斗继续推进。前后版本交替运行两次，跳过 10 个引擎帧，对随后每次 `loop.snapshot().frames` 增长时的 150 个浏览器动画帧间隔取样。未在采样窗口截图。结果描述浏览器观察到的帧间隔，不能推断 GPU 独占时间、实际屏幕呈现或手机帧率。

Headless Edge on Windows, 405 × 800. The seeded stress fixture starts with 140 enemies including Ao Bing and keeps the combatants alive. Two runs per build in ABBA order. After ten warm-up frames, sample 150 animation intervals when the engine frame counter advances, without screenshots. These are browser observations, not GPU durations or display timings.

| 模式 · Backend | 7.3.1 p95 (ms) | 7.5.0 p95 (ms) |
|---|---|---|
| RTX 5090 Laptop · WebGPU | 4.3 / 4.3 | 4.3 / 4.3 |
| SwiftShader · WebGL2 | 37.5 / 33.4 | 37.5 / 33.4 |

两版共 1,200 个间隔均未超过 50 ms。软件渲染下尝试全图集的中间方案曾明显变慢，最终改用矢量小兵。两种后端的 7.5.0 材质均已就绪，本次抽查没有拒绝、缩小或缺失纹理。6 个新增单测核对冲锋距离、半血阈值、爆炸半径及危险区域边界。浏览器回归包含英文提示出现和离开危险区后消失。未跑实体手机、物理手柄或 Safari。

None of the 1,200 sampled intervals exceeded 50 ms. Full-atlas crowds proved slower on software WebGL during development, so that path uses vector soldiers. Both backends accepted the material. No missing or halved textures were reported at inspection. Six tests compare wind-ups, distances and radius boundaries to the rules. Browser checks cover localized warning and clearance. No physical phone, controller or Safari coverage.

## 2026-11-27 PC 两场 Boss 长帧归因 · PC boss-frame attribution

- **结论 · Conclusion:** 上轮 PC 的夜叉 158.1 ms、敖丙 125.0 ms 两次异常与活跃战斗截图有关。本轮复现了 Playwright 截图路径的长帧，并在夜叉追踪中定位到浏览器主线程截图结果返回任务；没有证据需要改游戏规则、渲染代码或引擎。历史两次的归因仍是由复测与时间相关性支持的推断，尤其敖丙没有新的开启截图追踪。 · The follow-up strongly implicates measurement interference from the Playwright screenshot route. A new Yaksha trace locates a screenshot-result callback on the browser main thread. Neither a product nor an engine defect is confirmed; historical attribution remains inferential, especially for Ao Bing.
- **版本/环境 · Version/environment:** 公开版 main `24c6d6e8691054b8338119ebc734db879d998e30`（#275）、Egret `c54c16c946f777970ed1ac838cc663d349246982`，核对全部 14 个 bundle 文件，入口 SHA-256 与上轮相同（`baf2844a836b107a7380df141c11080f1135ebd85a230a98976aa2502a54d449`）。同一台 Windows、Edge 158、RTX 5090 Laptop、WebGPU，1440×850，Playwright 1.64.0。实际输入、每局隔离存档、少年哪吒/风平/query seed 2（首局 seed 27）、同一走位和交易策略；不跳关、不更改游戏时间或数值。 · Physical PC, actual public bundle, equal seed, form, danger and input policy, no state injection. Natural input timing, loadouts and host contention differ, so these are matched-policy comparisons, not deterministic replay.
- **自然对照 · Natural comparison:** 关闭战斗截图完整通关，击败双 Boss 并保存解锁；开启截图的两次独立路线分别在第 12、8 波正常战败，未确认新截图开启条件下的敖丙结果。A、B 路线不同装备和背景负载（邻近夜叉的系统 CPU 抽样 A 约 67%、B 约 5.3%；敖丙前 A 约 63.7%），不能由整局耗时推导截图或游戏的因果效果。三次均无页面错误。 · Screenshot-off completed all 20 waves; screenshot-on runs naturally lost on waves 12 and 8, with no new on-trace for Ao Bing. A/B system load and loadout differ; whole-run timings are not a causal comparison.

| 首领 · Boss | 上轮截图开启 max · Historical on | 本轮关闭 max / p95 · Off | 本轮开启 max / p95 · On |
|---|---:|---:|---:|
| 10 夜叉 · Yaksha (765 HP) | 158.1 ms | 16.7 / 4.3 ms | 137.6 / 4.3 ms |
| 20 敖丙 · Ao Bing (2,720 HP) | 125.0 ms | 29.2 / 4.3 ms | 未到达 · not reached |

- **时间对齐 · Trace alignment:** 夜叉复现的 137.6 ms rAF 间隔与实际 207.348 ms 截图命令至少重合 135.043 ms（对齐不确定度 ±0.303 ms）。追踪无缓冲溢出丢失。该间隔内的浏览器线程任务覆盖如下；线程并行，不能相加。 · Trace and host clock bounds establish the overlap; these are task scope unions, not exact stage or GPU execution durations.

| 追踪范围 · Scope within 137.6 ms | 时间覆盖 · Task scope union (ms) |
|---|---:|
| 游戏 RendererMain · Game renderer main | 2.108 |
| 其中渲染追踪范围 · Renderer render scopes | 0.047 |
| 浏览器主线程 · BrowserMain | 134.025 |
| GPU 主线程 · GPU main | 1.094 |
| Viz 合成线程 · Viz compositor | 1.164 |
| 普通合成线程 · Compositor | 0.397 |

- **内部证据 · Internal evidence:** Chromium 的 `ThreadControllerImpl::RunTask` 来源 `services/viz/public/cpp/compositing/copy_output_request_mojom_traits.cc:60 / SendResult`，持续 145.090 ms，记录线程 CPU 145.248 ms，与长帧重合 131.958 ms。GPU CopyOutput 追踪范围 3.967 ms，结束在长间隔开始约 20.729 ms 之前。对应 V8 时间加权样本：约 134.180 ms (97.5%) 为 idle，2.019 ms 为 (program)，1.154 ms 未映射、0.247 ms 为视图描述；该间隔内未采到游戏规则、战斗绘制、引擎共享帧准备或 Host 编码/提交工作。私用外部源码映射只差固定等长 chunk 引用名，规范化引用后 14/14 文件字节等价，保留列位置与原始哈希差异。全窗和长帧采样权重见数据文件。 · The browser's screenshot CopyOutput result callback dominates the observed gap. The renderer profile does not sample the proposed simulation, view or Host submission stages inside it. Sample weights are not exact wall times; V8 idle does not mean the GPU was idle, and CPU trace scopes do not measure GPU execution. The exact costly browser/Playwright substep was not isolated.
- **独立短控制 · Independent short controls:** 相同公开包、正常首波、同一真实键盘 D/S/A/W 顺序（每 0.5 游戏秒），约 7.5 游戏秒、玩家 24 HP、3 敌、12 draw calls 时松键；在标记区间执行指定命令，继续至约 11.5 游戏秒。每次新存档；20 次交替控制，均无 JS 错误和截图标记外超过 50 ms 的帧，无额外 CPU/浏览器追踪负担。下表是标记内最大 rAF，非命令执行时间。 · Twenty interleaved fresh first-wave runs use equal starting conditions, live keyboard input and no tracing. Each screenshot is bracketed separately. Reported maxima are rAF intervals, not capture latency.

| 路径 · Capture path | 每次最大帧间隔 · Max rAF (ms) | >50 ms 试次 · Trials |
|---|---|---:|
| 不截图 · None | 4.2 / 4.2 / 4.2 | 0/3 |
| Playwright 文件 · `page.screenshot({path})` | 158.3 / 150.1 / 149.9 | 3/3 |
| Playwright 缓冲 · `page.screenshot()` | 141.6 / 116.7 / 150.1 | 3/3 |
| Playwright 不隐藏光标 · `caret:'initial', animations:'allow'` | 116.7 / 120.9 | 2/2 |
| 原始 CDP · direct capture | 4.3 / 4.6 / 4.4 / 4.4 / 4.3 | 0/5 |
| CDP 布局查询后截图 · metrics then raw capture | 4.5 / 4.4 | 0/2 |
| CDP 布局查询及相同裁切参数 · metrics + same clip | 4.4 / 4.4 | 0/2 |

- **定位边界 · Diagnostic limits:** Playwright 8/8、原始 CDP/无截图合计 0/12。原始 CDP 命令约 255–307 ms（比若干 Playwright 命令长），期间正常提交几十帧；标记边界 Host pendingFrames 0–2，pendingReadbackBytes 0，不代表浏览器没有截图读回。文件写入、默认光标隐藏、布局查询及相同裁切参数均非必要触发条件；不能据此宣称特定 PNG 编码或某个 Playwright 准备步骤已定位。 · Disk writes, caret hiding and the metrics/clip combination are not necessary to reproduce the observed Playwright-associated stalls. Raw CDP can be slower as a command without blocking rAF; browser capture is independent of the engine's readback credit counter.
- **修正验收流程 · Corrected measurement procedure:** 按纯性能路线记录原始 rAF 间隔、引擎帧计数/提交状态和控制台，不在计时窗口调用 `page.screenshot()`；画面取证单独跑。若必须同场取证，可用 CDP `Page.captureScreenshot` 并单独记录命令开始、结束，按标记归类相交的帧，同时报告含截图的原始数据和纯性能数据。不能为了达标从原始数据中静默删长帧。无需改变运行时代码。 · Separate cadence from visual capture; if a screenshot is unavoidable, mark it, retain all samples and report intersecting intervals separately rather than silently deleting them. Keep runtime unchanged.
- **最小复跑 · Reproduction:** 用独立浏览上下文在[公开试玩](https://cnedwin.github.io/PortedGamesEgret/NezhaSea/?seed=2&lang=en)正常选少年/风平、出海；用 `requestAnimationFrame` 记录每个回调时间及相邻间隔，在约 7.5 游戏秒标记 `performance.now()` 前后，分别运行空操作、`await page.screenshot()`、`await cdp.send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false})`。每种在新上下文交替重复，保留跨标记边界的完整帧，比较 >50 ms 的数量。用 `Page.getLayoutMetrics` + `clip:{x:0,y:0,width:1440,height:850,scale:1}` 可对照同裁切。命令返回的图在计时结束后保存。需要归因时再单独记录 Chromium trace 和 V8 CPU profile；不要将一条 rAF 直接称为 GPU 时间。 · Use a fresh context per path, identical ordinary inputs, frame timestamps and capture brackets; raw CDP session from the same context. Full natural routes, unlike the short controls, need not end in the same wave.
- **证据/范围 · Evidence/scope:** [逐次精简数据与追踪摘要](test/evidence/boss-frame-attribution-24c6d6e8.json)，上轮[原始验收汇总](test/evidence/natural20-public-90084001.json) 保留。仅 PC 本轮专项；未重测 Fold7、未获得第 20 波新截图开启追踪、未测 GPU 时间戳/其他浏览器。没有确认引擎缺陷，因此不新增 ENGINE-NOTES 缺陷。 · Retain historical evidence and the new compact trace and trial data. No new physical handset, new screenshot-on wave-20 trace, GPU timestamps or cross-browser test; no fabricated engine issue.

## 2026-11-27 公开版自然二十波 · Natural twenty-wave public release acceptance

- **实际版本 · Tested release:** [公开试玩](https://cnedwin.github.io/PortedGamesEgret/NezhaSea/) 的 PortedGamesEgret main `900840011232aaf34591f53962eef8edbc875683`（[#274](https://github.com/cnedwin/PortedGamesEgret/pull/274)，Pages run `45933384870`），Egret main `c54c16c946f777970ed1ac838cc663d349246982`。实际 HTTPS 获取的入口 SHA-256 为 `baf2844a836b107a7380df141c11080f1135ebd85a230a98976aa2502a54d449`，与已提交资源一致。 · Both hardware runs used the actual public release and verified its runtime bytes, not a local mirror.
- **方法 · Method:** 两机使用全新的隔离浏览上下文，从少年哪吒、风平、query seed=2 正常开局（按代码推导首次 run seed=27）。程序只读局面以决定走位和交易，实际浏览器鼠标/键盘和物理 Fold7 上的 CDP 触控进行全部移动、升级、购买和合成。未跳关、未加速、未直接调用改状态的规则函数，也未写入 HP、珍珠、装备或存档；两机不同输入及自然出货导致战况不同。 · Algorithm-assisted actual input, not human play. No fixtures, skips, modified values, or save injection. The seed is a reproducibility aid, not proof of identical combat states.

| 实际胜利 · Natural victory | PC: Edge 158, RTX 5090 Laptop, WebGPU | Fold7: Chrome 157, Android 17, Adreno 830, WebGPU |
|---|---:|---:|
| 正常波次 · Waves | 20/20 | 20/20 |
| 游戏计时 · Simulated game seconds | 717.30 | 721.50 |
| 实际操作及战斗 · Wall-clock run | 740.07 s | 830.36 s |
| 击杀 · Defeated | 4,758 | 4,754 |
| 等级 · Level | 26 | 27 |
| 合成／神器 · Merges/divines | 13/2 | 21/2 |
| 结束血量 · HP at victory | 75 | 101 |
| 正常保存胜利、波次和解锁 · Save win, wave, unlocks | plays=1, wins=1, best=21, 3 forms | plays=1, wins=1, best=21, 3 forms |
| 刷新读档 · Reload save | 完全一致 · identical | 完全一致 · identical |

- **首领 · Bosses:** PC 实际看到第10波夜叉（765 HP）和第20波敖丙（2,720 HP）出现，分别正常转换至集市与胜利，首个观测至转换约 2.83 / 2.23 游戏秒。Fold7 逐帧监测夜叉初始765、最后可见70 HP，下一16.6 ms逻辑时间即进入集市；敖丙初始2,720、最后可见119 HP，下一16.5 ms逻辑时间即胜利。原规则只有首领被实际击败、boss 引用清除后才结束首领波。未把未采到的 HP=0 一帧伪称已观察。 · Both natural boss deaths are established by live Boss telemetry and their rule-driven transitions. Fold7 captures the last living sample and next state, not a sampled zero-HP frame.
- **整局性能 · Whole-run cadence:** PC 171,483 个间隔、p50/p95/p99 4.2/4.3/4.5 ms、最大 158.1 ms、>50 ms 两次；全场峰敌60。Fold7 43,477 个间隔、16.6/16.7/16.7 ms、最大33.2 ms、>50 ms 零次；全场峰敌55。PC 未记录 LongTask；Fold7 有一条 57 ms LongTask 按观察器交付时归于第1波，不能等同 rAF 长帧，未做原因归属。两台设备均无页面及控制台错误。 · Pooled raw browser rAF intervals (nearest-rank percentiles). A separate LongTask measure is not a displayed-frame interval or GPU execution time.
- **后期 · Late waves:** PC 16–20 共43,488间隔，p95/p99 4.3/4.5 ms、最大125.0 ms，>50 ms一次；Fold7 共10,943间隔，p95/p99 16.7/16.7 ms、最大33.2 ms，>50 ms零次。下表为每波实际峰值敌数及 P95/最大间隔（毫秒）。 · Actual per-wave enemy peaks, P95/max cadence; the natural routes did not reach the 140-enemy cap.

| 波次 · Wave | PC 峰敌 · Peak | PC P95 / max (ms) | Fold7 峰敌 · Peak | Fold7 P95 / max (ms) |
|---|---:|---:|---:|---:|
| 16 | 58 | 4.3 / 29.2 | 41 | 16.7 / 16.7 |
| 17 | 45 | 4.3 / 29.2 | 41 | 16.7 / 16.7 |
| 18 | 50 | 4.3 / 25.0 | 42 | 16.7 / 33.2 |
| 19 | 50 | 4.3 / 46.0 | 32 | 16.7 / 33.2 |
| 20 | 18 | 4.3 / 125.0 | 6 | 16.7 / 16.8 |

- **残留长帧 · Tail observations:** PC 158.1 和125.0 ms 两次都邻近 Boss 首次截图请求（按游戏时间分别约188和146 ms后）；均无 LongTask。未独立测量截图命令耗时，当时不能证实由截图、引擎或 GPU 引起，仍保留为真实测量异常；后续专项归因见本文顶部。没有反复出现的密集战场长帧或可复现游戏功能故障，因此未为此修改运行时、伤害或平衡。 · Keep both historical outliers; that run alone could not attribute them to screenshot, runtime or GPU. See the follow-up above. No repeated dense-wave defect justified a product change.
- **验收脚本与存档 · Harness and save:** PC 完整路线通过，重新加载后新角色控件均可用。Fold7 原始脚本142/143检查通过，唯一失败为 Boss 辅助截图数组未记录（将非零负数 rising 当作仍未出场）；真实20波、胜利结算、保存及刷新已先完成，独立逐帧数据也证明两 Boss 正常击败。原失败保留，独立审查通过真实证据，私用修正辅助检测的3项回归通过。未因证据错误篡改游戏或重跑整局；该断言之后的两个新角色实际点选未执行，但重载存档和标题均确认已解锁。 · The phone's original harness is not falsely marked green. Its auxiliary observation assertion failed after valid completion and reload. Independent telemetry/save review and corrected helper checks distinguish a test issue from a product bug.
- **证据 · Evidence:** [两机逐波精简数据](test/evidence/natural20-public-90084001.json)；[PC 双Boss、结算、解锁标题四图](https://github.com/cnedwin/PortedGamesEgret/blob/24c6d6e8691054b8338119ebc734db879d998e30/NezhaSea/test/visual-comparison/natural20-public-pc.png)（左上、右上、左下、右下）；[Fold7 结算及解锁标题](https://github.com/cnedwin/PortedGamesEgret/blob/24c6d6e8691054b8338119ebc734db879d998e30/NezhaSea/test/visual-comparison/natural20-public-fold7.png)（左、右）为实际手机浏览器 surface 捕获，隐私模式系统截图保护不用于游戏视觉证明。 · Evidence is from the actual physical browsers; the phone has no separate Boss screenshot.
- **范围与限制 · Scope and limits:** 这次仅验收及记录，未改变游戏源代码、规则、数值、素材、存档格式与入口包。真实设备的自动输入而非人工玩家；只覆盖风平、首角色的一次正常通关（并非全难度、全角色或140敌压力测试）；物理手柄、读屏、Safari/Firefox/微信、扬声器实听不在本次覆盖。 · Reproduce by starting a fresh independent browser save on the public page, selecting Young Nezha and Calm, playing every wave with ordinary input and buying/merging only through the market, then checking the two unlocks and reloading. Device and browser settings are restored; prior user saves are untouched.

## 2026-11-27 #519 原生确认、语义与多屏回归 · Native confirmation, semantics and screen regression

- **版本 · Version:** 正式 Egret main `c54c16c946f777970ed1ac838cc663d349246982`（[#519](https://github.com/cnedwin/Egret_rebuild/pull/519)，[M0](https://github.com/cnedwin/Egret_rebuild/actions/runs/45930055885) 全部通过）。官方 vendor 工具生成 229 个文件；正式启动包 14 个文件、921,475 字节（旧 915,943，+0.60%）。起始 JS 的 SHA-256 为 `baf2844a836b107a7380df141c11080f1135ebd85a230a98976aa2502a54d449`。规则、数值、存档、文字、图片和音频文件均未改。 · Official engine and reproducible launch bundle, with no changes to simulation, balance, saves, copy, art or audio.
- **原生 UI · Native UI:** 集市统一采用 game.confirm 的主题、长文案及响应式按钮，取消保留默认焦点。旧备用出售视图、测宽门槛及手工确认路径均删除；手机页签改为命名 tablist/tab 和 selected 绑定，平板及桌面仍双栏。八屏验收用官方 --prepare 打开正式 index.html 的运行中界面，不再建立临时 HTML 和资源目录。 · Themed/wrapped native confirmations and selected-tab semantics replace the local bridges. Phone paging and tablet/desktop panes retain the same operations; the verifier enters each running state from the production entry.
- **旋转修复 · Rotation:** 引擎 #519 修正下层视图切换变体时覆盖上层模态语义顺序的问题，与动态列表 built 回调一起完成实际浏览器回归。Fold7 首轮另外发现应用重建 HUD 盖到未决确认、底层旧尺寸集市裁切；游戏在确认未决且尺寸改变时暂收起过时布局，答复后以当前尺寸恢复 HUD、集市及焦点。没有自绘确认或改动交易判定。 · Root order remains correct with an active covered modal; the existing collection-build path remains supported. The game separately hides stale underlying layouts on a resize while a sale is pending, then restores the current layout and focus without altering sale rules.
- **源码和包 · Source and bundle:** Node **38/38**，含规则、存档、双语、导入映射与 bundle 重建；[核心浏览器](test/accept.mjs) **84/84**、[多尺寸流程](test/screen-playthrough.mjs) **26/26**、[HUD/摇杆](test/hud-stick-browser.mjs) **23/23**，独立生命周期回归 **17/17**。测试为 Chromium 157 SwiftShader；触屏、手柄及刘海在自动浏览器中为模拟。标题和结算原基线 **0.00%** 差异，未改图。 · All runtime and input regressions pass; approved screenshots remain unchanged. The software-browser tests do not count as hardware acceptance.
- **八屏 · Eight screens:** 中文 40/40、英文 40/40，合计 80/80；每个状态 16/16，0 错误、0 警告、0 引擎警告、0 缺失原生检查、0 场景准备不符。通过图版逐组检查 80 个安全区截图和 16 张选中法宝补图；所有 400 个测试输入的哈希保持不变。 · Chinese and English each pass 40/40; no errors, warnings, missing native checks or state mismatches. All 80 safe-area screens plus 16 selected-treasure pictures are visually reviewed; the 400-input manifest is unchanged。E/W 是错误/警告，各格分别包含中英文两次检查；上一轮 #272 的五个状态、两种语言同为 0/0。本次使用正式入口和新原生状态准备，不拿初版中文四十项充数。 · Counts include both language runs per cell; the preceding accepted #272 had the same zero-error/zero-warning baseline. The final candidate is tested independently.

| 屏幕 · Screen | 标题 · Title | 战斗 · Battle | 集市 · Shop | 确认 · Confirm | 暂停 · Pause |
|---|---:|---:|---:|---:|---:|
| phone-small 375×667 | 0/0 | 0/0 | 0/0 | 0/0 | 0/0 |
| phone-notch 393×852 | 0/0 | 0/0 | 0/0 | 0/0 | 0/0 |
| phone-notch-wide 852×393 | 0/0 | 0/0 | 0/0 | 0/0 | 0/0 |
| phone-tall 360×800 | 0/0 | 0/0 | 0/0 | 0/0 | 0/0 |
| tablet 768×1024 | 0/0 | 0/0 | 0/0 | 0/0 | 0/0 |
| tablet-wide 1024×768 | 0/0 | 0/0 | 0/0 | 0/0 | 0/0 |
| foldable 884×1104 | 0/0 | 0/0 | 0/0 | 0/0 | 0/0 |
| desktop 1920×1080 | 0/0 | 0/0 | 0/0 | 0/0 | 0/0 |

- **PC 真机 · PC hardware:** Windows / Edge 158 / NVIDIA RTX 5090 Laptop / WebGPU，1440×850；seed 11 均自然打完第一波，实际键鼠购买、暂停恢复、选中页签，定向法宝组合完成合成、双向窗口变化中的确认、取消及出售、第二波、隔离结算与结果读取。最终 **25/25**，零页面/控制台/资源错误。呈现就绪从 1,024→980 ms；首波 rAF 样本 1,200→1,189，p95 4.3→4.3 ms，最大 5.7→24.9 ms；第二波样本 720→721，p95 4.3→4.3 ms，最大 5.0→4.3 ms；均无 >50 ms 间隔。单次最大值和启动时间不能外推为性能改善。 · Physical PC with real browser keyboard/mouse; natural first wave and explicitly isolated market/defeat fixtures. The rAF cadence is not GPU execution time. Narrow desktop windows are not mobile hardware.
- **Fold7 真机 · Fold7 hardware:** Samsung SM-F966U1 / Android 17 / Chrome 157.0.8103.78 / Adreno 830 / WebGPU，实际横竖屏。首个官方构建 **26/26**，正常首波 19.01 s、13 击杀、33 珍珠、24 HP；真实购买两件 15 珍珠火尖枪并合成二阶。随后隔离市场局面测试点选及拖放神器、长英文出售、下一波。自然首波 1,148 个 rAF 样本 p95/p99 16.7 ms、最大 33.1 ms、>50 ms 为 0。 · Real Android browser and injected on-device touch, not a desktop simulation or human playthrough. Natural combat and directed market fixtures are reported separately.
- **Fold7 最终修复回归 · Final physical Fold7 regression:** 最终包定向 **6/6**，实际横竖双向旋转均无 HUD 盖层及陈旧市场裁切；长英文确认两行可读，按钮高 48 CSS px。取消后两件法宝及 1,003 珍珠不变；确认仅出售选中神器，增加 60 至 1,063。一次只读 ADB 状态查询超时未完成，隔离恢复全部设备设置并重试成功。两次成功物理验收零页面错误、警告和 HTTP 失败；没有重复自然二十波，也没有重写玩家存档。 · The final layer fix passes a targeted real-device rotation/cancel/confirm retry. The first attempt stopped on an ADB status timeout, not a confirmed game fault; the successful retry restored original device state and released the lease.
- **画面对照 · Visual review:** PC 与 Fold7 的售出确认框文案完整，绿色取消和红色出售沿用游戏主题。Fold7 实际转屏验证覆盖了确认框层级修复，中文和英文界面均完成八屏检查。 · PC and Fold7 sale confirmations showed the complete copy and themed actions. Physical Fold7 rotation exercised the modal layering fix. Both desktop browser locales completed the eight-screen check.
- **通用品质与工程检查 · Quality and repository checks:** 16 项自动通过、0 失败；6 项按通用脚本仍属设备/人工未运行。F1 静置标题 p95 4.2 ms（961 帧），L1 同限速标准 1.8 s / 1.4 MB（旧 2.0 s / 1.4 MB），E2 拒绝六个资源后初始界面可恢复且无未捕获错误。 · Sixteen automatic passes, zero failures, six manual/device items not run by the generic command. F1 4.2 ms and throttled L1 1.8 s / 1.4 MB; the six-file refusal retains retry and no uncaught error。仓库根目录 showcase 检查验证 24 案例、72 WebP；本游戏 strict 标准通过。能力矩阵的工具输出与主干内容一致，本次没有修改其他游戏或共享数据。 · Repository checks and unchanged capability-matrix content retain the original game boundaries.
- **复跑 · Reproduce:** 在本目录依次运行 `node --test test/*.test.mjs`、`node test/accept.mjs`、`node test/screen-playthrough.mjs`、`node test/hud-stick-browser.mjs`；使用新的独立输出目录分别运行 `node test/verify-screens.mjs --lang zh --out <new-dir>` 与 `node test/verify-screens.mjs --lang en --out <new-dir>`。正式游戏入口自动由官方工具及 bundle 生成。真机复跑时正常第一波后进入集市，选择至少两件法宝、合成、出售时停在确认框再双向旋转，取消验证库存不变、再次确认验证单件出售金额、开始下一波和续档。 · Both scripted and physical procedures leave existing player saves untouched.
- **限制 · Limits:** 本轮硬件测试重点为首波、集市及旋转，不是自然二十波真人通关或最终 140 敌压力证明；物理手柄、读屏软件真实用户、Safari、Firefox、微信以及扬声器听感未验收。八屏刘海为工具注入。浏览器帧间隔与 GPU 执行耗时分开，短时测量不能证明整体性能提升。 · No claim of full natural 20-wave play, 140-enemy hardware stress, physical pad, screen-reader user, Safari/Firefox/WeChat or speaker listening; simulated safe areas are identified separately.

## 2026-11-27 原生屏幕适配 · Native screen fitting

- **版本 · Version:** Egret main `13d70b73904266c11b23de4c09c239240a7162db`（包含 #507/#509/#510/#511/#513/#514/#515），由官方 vendor-game.mjs 生成。入口包 14 个文件、915,943 字节；规则、数值、存档、音频、美术资产未改。 · Official engine copy and reproducible 14-file bundle (915,943 bytes). Rules, balance, saves, audio and art assets are unchanged.
- **环境 · Environment:** Windows / Node 26.7.0；官方八屏工具使用 Playwright 1.64.0 Chromium 无头软件渲染。浏览器操作验收使用本机 Chrome 的无头 SwiftShader；刘海、主屏指示条和设备像素比均为引擎工具注入，并非物理设备。 · The official checker uses headless Chromium with Playwright 1.64.0. Interaction tests use the installed Chrome with SwiftShader. Notches, home bars and DPR are simulated.
- **改造前 · Before:** 保留 main `f838eef4` 的原始源码和素材。其旧副本 `94bd70fb` 的 CLI 首先遇到旧 guide 换行解析问题；旧 verify 参数校验还不识别 --screens，故不能给出可比较的原生控件检查。在原源码不变的独立副本刷新同一个官方 13d70b73 后，五个状态 × 八屏的基线才可比较。该基线包含 40/40 通过，0 个错误、7 个 fills 警告，0 个引擎警告。 · The old CLI could not run --screens (legacy guide parsing, and the option was absent). Frozen old game source was therefore measured with the same official new vendor for a like-for-like control count, bounds and warning comparison.
- **改造后 · After:** `uiScale: {min:1,max:1.15}` 统一控件尺寸；整个窗口为透明画布，`expand` 保持原 540×960 设计及海面比例。视图使用原生安全区锚点和 portrait/tablet/tabletPortrait；平板货架与法宝同时可见，手机双页，下一波始终固定。 · Native scaling, safe views and variants replace per-part CSS projection. The expanded canvas preserves the whole battlefield. Tablet stock and relic panes coexist; phones keep their two pages.

表内 E/W 为错误/警告数，箭头左侧是上述旧源码基线，右侧是最终中文版。 · Each cell is errors/warnings, old source → final Chinese. English is tested independently below.

| 屏幕 · Screen | 标题 · Title | 战斗 · Battle | 集市 · Shop | 确认 · Confirm | 暂停 · Pause |
|---|---:|---:|---:|---:|---:|
| phone-small 375×667 | 0/0 → 0/0 | 0/0 → 0/0 | 0/0 → 0/0 | 0/0 → 0/0 | 0/0 → 0/0 |
| phone-notch 393×852 | 0/0 → 0/0 | 0/0 → 0/0 | 0/0 → 0/0 | 0/0 → 0/0 | 0/0 → 0/0 |
| phone-notch-wide 852×393 | 0/1 → 0/0 | 0/1 → 0/0 | 0/0 → 0/0 | 0/0 → 0/0 | 0/0 → 0/0 |
| phone-tall 360×800 | 0/0 → 0/0 | 0/0 → 0/0 | 0/0 → 0/0 | 0/0 → 0/0 | 0/0 → 0/0 |
| tablet 768×1024 | 0/0 → 0/0 | 0/0 → 0/0 | 0/0 → 0/0 | 0/0 → 0/0 | 0/0 → 0/0 |
| tablet-wide 1024×768 | 0/1 → 0/0 | 0/1 → 0/0 | 0/0 → 0/0 | 0/0 → 0/0 | 0/0 → 0/0 |
| foldable 884×1104 | 0/0 → 0/0 | 0/1 → 0/0 | 0/0 → 0/0 | 0/0 → 0/0 | 0/0 → 0/0 |
| desktop 1920×1080 | 0/1 → 0/0 | 0/1 → 0/0 | 0/0 → 0/0 | 0/0 → 0/0 | 0/0 → 0/0 |

- **最终双语 · Final bilingual:** 最终中文、英文分别 40/40，合计 80/80，均为 0 个错误、0 个布局警告、0 个引擎警告、0 个缺失的原生检查；直接对正式 index.html 运行 verify --screens 另有 8/8（各 9 控件），同样无告警。 · Final Chinese and English both pass 40/40, 80/80 in total, with zero errors, warnings, engine warnings or omitted native checks. The direct production entry also passes 8/8 with nine controls per screen.
- **警告与画面 · Findings and visual review:** 旧的七条 fills 均源于标题或战斗的最大画布未覆盖窗口 75%；画面仍完整，但控件空间受限。改造后画布铺满，战场本身不被拉伸；非战斗区域只显示背景美术。最终无 touchTarget、apart、inSafeArea、滚动或 fills 警告。逐张检查工具标红刘海/指示条截图，重要文字、控件均在安全区内。 · The former seven fills warnings were from the constrained canvas, not truncated game rules. The full-window transparent canvas eliminates them without stretching/cropping the battlefield. Red-band screenshots were reviewed individually; controls and essential text are safe. No touch or separation warnings remain.
- **截图基线 · Screenshot baselines:** 540×960 标题差异 28.33%。标题、按钮和角色卡移至安全区下部，让主视觉露出，触控目标保持原尺寸。结算差异 6.87%。移动端采用 2×2 统计网格，保留原文、统计值与动作。最终 74 项验收中两张认定基线均为 0.00% 差异。 · The approved title repositioning and two-by-two results grid matched the current title and result baselines in the final 74-check run.
- **输入与完整界面流程 · Input and screen journeys:** 原有 74/74 浏览器验收（键盘焦点、Space、Esc、拖放合成、二十波解锁测试场景、旧档和坏档恢复）；专项 HUD/摇杆 23/23，873×325 和 390×844 暂停 65×44 CSS px，5 px 死区、越界、第二触点暂停/恢复、旋转取消持触点通过。三个指定尺寸的独立流程 26/26，覆盖选角、移动、暂停恢复、升级、集市买/合/卖/确认、第二波、结算与存档、返回标题。触摸使用 Chromium CDP，键盘使用浏览器按键，手柄为标准映射模拟输入；手柄的密集控件以命名焦点设置后验 A，另测真实方向键导航。流程为隔离测试场景，缩短首波、预置余额/配对装备与败退条件，不是完整二十波自然游玩。 · Actual browser input drives the complete UI route on the three requested sizes, with deterministic wave and equipment fixtures. Gamepad is a virtual standard-mapped pad, not a physical controller; named focus is used for some dense controls.
- **自动品质 · Quality:** Node 38/38（含 bundle、规则、存档、双语、原生布局和摇杆）。quality 命令 16 项自动通过、0 失败、6 项设备/人工未运行；F1 静置标题 p95 4.2 ms（961 样本），上一轮 4.3 ms；L1 同限速标准 2.0 s / 1.4 MB，E2 拒绝 6 个文件仍可重试。以上不是最大敌群或 GPU 执行时间测量。 · The automatic quality checks pass: idle-title cadence and limited startup retain the previous baseline; no dense-enemy or hardware GPU performance claim.
- **仓库标准 · Repository checks:** 根目录 npm run check:showcase 通过（24 个案例、72 张 WebP，所有引擎引用有效）；node tools/check-standard.mjs 退出 0，NezhaSea 及两模板达标。工具仍报告其他游戏既有缺项，未修改它们。 · Both repository commands return zero. Existing gaps in unrelated games remain out of scope.
- **限制 · Limits:** 未验证物理刘海、Fold7 真机、本机硬件 GPU 高密度战斗、Safari、Firefox、微信、物理手柄、读屏软件、真实扬声器或二十波自然通关。 · No physical device/notch, hardware GPU stress, Safari, Firefox, WeChat, physical controller, screen reader, speaker listening or natural full twenty-wave completion in this round.

**复跑 · Reproduction**（在 NezhaSea 目录 / from the game folder）：

```sh
node --test test/*.test.mjs
node --test test/bundle.test.mjs
node test/accept.mjs
node vendor/egret.mjs verify --screens --out ./qa-screens-direct
node test/verify-screens.mjs --out ./qa-screens-zh --lang zh
node test/verify-screens.mjs --out ./qa-screens-en --lang en
node test/screen-playthrough.mjs
node test/hud-stick-browser.mjs
```

工具需要预先安装根目录的 Playwright 与匹配的 Chromium；可用 --playwright <index.mjs> 指定已有浏览器工具。输出目录必须新建；fixture 仅创建独立测试页，不写入正式运行文件。[八屏验收记录](test/visual-comparison/native-screen-fit/README.md)。 · Install the root Playwright dependency and matching Chromium first; --playwright points to an installed module if necessary. Fixture pages live outside production files. See the linked eight-screen verification report.

## 2026-11-27 原生集市与屏幕通知 · Native market and screen notifications

- **版本 · Version:** Egret main `94bd70fb26b1f81794c9c6fbbb258c655fcd19df`。官方副本刷新、正式入口重建，265 项运行文件（含游戏源码、引擎 JS 和入口包）与完成验收的候选逐字节相同；仅 pin 和构建元数据改变。无规则、存档、音频及素材改动。 · Official vendor and entry rebuild; all 265 checked runtime paths match the tested candidate byte for byte.
- **适配 · Integration:** 删除画布 ResizeObserver、语义别名代理和法宝/强化卡片自绘文字；使用原生 arrange、标签绑定、叶子按钮面板。固定数量的货架与槽位继续使用普通绑定；拖放、出售确认、分页和下一波操作不变。 · Native screen notifications, labels and leaf-button panels replace the local bridges without changing market operations.
- **自动验收 · Automated:** 正式 Node 32/32；功能字节一致的 Chromium SwiftShader 74/74，包含实际视口缩放、两位数波次与 44 CSS px Pause、正常键盘、模拟手柄、触屏和合成。标题/结算截图差异 0.31% / 0.52%，旧基线未改。 · The approved baselines remain unchanged.
- **PC 硬件 · PC hardware:** Windows Edge 158、WebGPU，1440×850；同 seed 8 的隔离市场场景，改前/改后均 11/11，购买、锁定、点选与拖放神器合成、出售确认、安全进入下一波。短时 wave 1 的 rAF p95 4.3→4.3 ms、最大 16.7→20.8 ms（193→196 样本）；wave 2 p95 4.3→4.3、最大 8.3→8.3 ms（121→127），无 >50 ms、页面异常或失败 HTTP 请求；同构集市和强化卡片视觉一致。 · Hardware keyboard/mouse with a controlled market fixture; times are browser cadence, not GPU execution.
- **Fold7 硬件 · Fold7 hardware:** Chrome 157、WebGPU，实际横竖屏。同市场测试 12/12→12/12；各 121 个短时 rAF 间隔 p95/max 16.7→16.7 ms，零页面错误和失败请求。真实竖屏法宝格、分页、下一波入口前后实拍一致。 · Physical handset, injected actual browser gestures, not human touch or a desktop viewport simulation.
- **限制 · Limits:** 这是定向集市场景而非正常二十波通关；本轮未测物理手柄、Safari、读屏软件、音响听感或最终 140 敌压力。未将短时稳定性外推为整局性能提升。 · Targeted market checks do not certify a natural twenty-wave game, physical gamepads, Safari, screen readers, speaker audio or maximum-enemy performance.

## 2026-11-26 最新引擎、角色与首屏 · Latest engine, actors and startup

- **版本 · Version:** Egret main `0728eccc8ee5340f786fdeacd375927d3d8e315a`。原规则、数值、存档模块未改；引擎副本由官方工具生成。三种哪吒新增共六个待机/滑行姿势的 352×540 透明 WebP（63,916 字节）；复用同一战斗图集。 · The simulation and save sources are unchanged. Three forms share six new idle/glide poses on the existing battle atlas.
- **集中自动验收 · Automated:** Node 32/32，Chromium SwiftShader 74/74，原标题及结算截图差异 0.26% / 0.34%；未修改本轮基线。质量脚本 16 项自动检查通过，0 失败；其余 6 项属人工或设备检查。F1 静置标题 p95 **4.3 ms**（962 样本），L1 限速首屏 **2.0 s / 1.4 MB**（上一轮 3.7 s / 2.6 MB），E2 拒绝 6 个资源时有重试且无未捕获错误。 · All automatic checks pass, including cold loading and failure recovery; baseline files are retained.
- **实际 PC · PC hardware:** Windows、Edge 158、RTX 5090 Laptop、WebGPU，1440×850。新档普通难度以真实浏览器键鼠输入（只读策略）通过第 1–10 波，击败 765 HP 夜叉，进入第 11 波自然失败，678 击杀、5 次合成、解锁莲花，刷新核对存档一致。36/36 检查；未更改规则、生命、物品、珍珠、时间或存档。战场 77,745 个 rAF 间隔 p95 4.3 ms / p99 4.4 ms / 最大 20.8 ms，>50 ms 为 0，Long Tasks 为 0。首屏就绪 983.6 ms，出海到推进观察 133 ms。 · Hardware run used actual input driven by read-only strategy and ended naturally; cadence is browser rAF, not GPU execution.
- **实际 Fold7 · Fold7 hardware:** SM-F966U1、Android 17、Chrome 157、Adreno 830、WebGPU，873×325 横屏及实际竖屏。新档普通难度真实触控通过第 1–10 波，击败夜叉后进入第 11 波自然失败，804 击杀、8 次合成、解锁莲花，刷新核对存档一致。51/51 检查；20,099 个战场 rAF 间隔 p95/p99 16.7 ms、最大 33.2 ms、>50 ms 为 0。独立浏览器 Long Tasks 3 次（71/56/63 ms），不能视作不存在长任务；这些数据不等于 GPU 时间。首屏就绪 1540.3 ms，出海观察 380 ms。 · Real touch was used on the Android hardware. The run ended naturally and the saved unlock persisted; no game values were scripted.
- **最终增量回归 · Final targeted regression:** PC 与 Fold7 的三形态资源、待机、移动及退出；Fold7 集市 12/12（余额不足、购买、留货、换货、双页、点选与拖放合成、出售确认和下一波）；两机横屏 HUD 3/3；Fold7 实际旋转 6/6（411×813→873×325→411×813，Pause 65×44→52×44→65×44 CSS px，继续、移动、松手和页面零滚动）。美术/市场/两位数 HUD 定向验证使用隔离测试局面，不算正常解锁或胜利。 · The full natural route preceded the localized HUD/resize patches. Final builds got targeted checks for forms, market, narrow HUD and live rotation; fixtures are distinct from the natural run.
- **复现与限制 · Reproduction and limits:** 两台自然路线零页面错误和资源 HTTP 错误；最终检查修复 WebGPU 载入图集背压与仅 CSS 尺寸变化不触发 arrange 的问题。详见 ENGINE-NOTES 14/15。未跑动物理手柄、Safari、屏幕阅读软件、完整二十波真人通关、扬声器听感或第 16 波 140 敌人的最终硬件压力测试。旧版本测量保留在下方。 · No page or resource HTTP errors on either natural run. Physical gamepads, Safari, screen readers, human twenty-wave completion, speaker listening and the final 140-enemy hardware stress test remain unverified.


## 2026-11-26 原生浮动摇杆与恢复 · Native floating stick and recovery

- **版本 · Version:** Egret main `253bd197febfff80608fa4b313b4026e5694e23f`。玩法、数值及存档源码没有改动。 · The rules and save sources are unchanged.
- **浏览器自动验收 · Browser acceptance:** 31/31 Node 测试，73/73 Chromium 157 SwiftShader 验收。正常标题/结算与原基线分别相差 0.26% / 0.34%；未更新截图。新增鼠标拖动、原生触摸死区、比例方向、越界捕获及立绘网络拒绝后的重试。 · The rule, save, words and browser walks pass. The approved screenshots remain unchanged. The new cases cover desktop dragging, native touch, and retrying failed portrait downloads.
- **浮动摇杆 · Floating stick:** 390×844 触屏的 4 CSS px 位移为零、18 px 位移为 0.2622。首触点拖出视口到 x=430 时方向为 1，第二触点未接管；松开首触点后归零，页面位移为零。 · The browser's touch protocol verified the original dead zone, proportional motion, outside capture and contact ownership. This measurement uses injected Chromium input.
- **通用品质 · Automatic quality:** F1 静置标题 p95 4.2 ms（961 帧）。T2、T3、O1、I1、I3、A1–A3、S1–S3、E1–E3 均通过。E2 拒绝 5 个资源时没有未捕获错误，界面出现重试。L1 仍为 3.7 s / 2.6 MB，超过 3 秒门槛，是本轮唯一未通过的自动项。 · The generic quality command now passes E2. L1 remains the sole failing automatic check; the original target is retained.
- **恢复 · Recovery:** 定向拒绝三张角色立绘仍可出海；标题的重试按钮重新请求三张图片并返回普通标题。独立的图集生成失败/重载继续通过。 · The optional artwork failure remains playable and can be retried. A forced actor-atlas failure still has a working native reload dialog.

下面保留上一轮及初次迁移的历史环境和数据。 · The following sections retain the earlier engine and migration measurements.

## 2026-11-26 引擎复测 · Engine refresh

- **版本 · Version:** Egret main `95897d78095ae8fda9e34dbc13bbbd15db8eaa12`。规则和存档源码逐文件一致。 · Simulation and save source files are unchanged.
- **浏览器回归 · Browser regression:** Node **31/31**，浏览器 **66/66**，零控制台错误。保留原标题、结算基线，差异为 **0.26% / 0.34%**，均在原阈值内。覆盖 Tab 离开嵌入画布、Shift+Tab、Enter/Space、模拟标准手柄的 A、方向键、B 和按住 Start 恢复。 · All checks passed. Both previous baselines stayed within the unchanged threshold. Checks cover focus, modal navigation, idle first input and a held Start through resume.
- **集市 · Market:** 在 1280×800、390×844、844×390 和 768×1024 验证原生文字。1280×800 的八法宝场景最高 **60/60** 条可见文字就绪，连续七轮换货、选中与取消未出现空白。768×1024 注入式测量累计 **3 次缓存拒绝**，最终检查文字均可见。 · Tested native market text across all four sizes. The eight-relic desktop fixture reached 60 of 60 visible captions. Seven repeated restocks and selections stayed complete. The 768×1024 fixture reported three transient refusals, with all visible text prepared at inspection.
- **PC 硬件 · PC hardware:** 本机 Chrome 158.0.8127.37、NVIDIA Blackwell WebGPU。用浏览器键鼠输入验证可见焦点、开场、暂停恢复、集市换货、配对合成与第 2 波，无控制台错误。集市由固定局面驱动。 · The installed Chrome used a hardware WebGPU adapter. Browser keyboard and mouse input drove the game to wave 2 through the dense market fixture without console errors.
- **质量脚本 · Quality command:** 静置标题 F1 p95 **4.2 ms**。限速首屏 **3.7 s / 2.6 MB**，仍超 3 秒目标。通用 E2 阻断资源未触发致命加载，定向图集失败的错误页和重载通过。其他上一轮达标的自动项通过。 · The settled title F1 passes. L1 and generic E2 remain open, while the targeted atlas failure and retry pass.
- **设备限制 · Device limits:** 已授权的 Fold7 已连接。标准唤醒后仍锁屏，Android 限制输入，未完成真机游戏或帧率测量。浏览器触屏和标准手柄样本均为自动注入，物理手柄未测。 · The connected Fold7 remained locked after a normal wake. No real-device gameplay or timing was recorded. Browser touch and standard gamepad input were injected. A physical controller was not tested.

以下为第一次迁移的环境与历史结果。 · The environment and results below document the initial migration.

## 测量环境 · Where it was measured

- 2026-11-25，Windows，Node v26.7.0。Edge Chromium 无头浏览器，WebGL2 SwiftShader 软件渲染。 · Windows, Node v26.7.0, headless Edge Chromium, WebGL2 SwiftShader.
- 首屏限速为下行 10 Mbps、上行 5 Mbps、40 ms 往返和 CPU 降速 ×4。 · First playable screen measured with 10/5 Mbps, 40 ms RTT and ×4 CPU slowdown.
- 命令为 `node tools/quality.mjs NezhaSea --no-write --json`。真机限制另列。 · Automated output from that quality command. Device limits are listed separately.

## 结果 · Results

| 编号 · Item | 标准 · Standard | 方式 · How | 结果 · Result | 测量 · Measured |
|---|---|---|---|---|
| T1 | 触屏走完主流程 · The whole game by touch | 真机 · device | 未运行 · not run |  |
| T2 | 触控区 ≥ 44×44 CSS px · Touch targets ≥ 44 × 44 CSS px | 自动 · automatic | 达标 · pass | 9 controls, all at least 44×44 |
| T3 | 不误触下拉刷新和双击缩放 · No pull-to-refresh or double-tap zoom | 自动 · automatic | 达标 · pass | overscroll held, touch-action none, double-tap zoom off |
| F1 | 桌面帧时间 p95 ≤ 16.7 ms · Desktop frame time p95 ≤ 16.7 ms | 自动 · automatic | 达标 · pass | p95 4.3 ms over 962 frames |
| F2 | 中端手机帧时间 p95 ≤ 33 ms · Mid-range phone frame time p95 ≤ 33 ms | 真机 · device | 未运行 · not run |  |
| L1 | 首屏 ≤ 3 s（10/5 Mbps、40 ms、CPU ×4） · Start-up ≤ 3 s (10/5 Mbps, 40 ms, CPU ×4) | 自动 · automatic | 未达标 · fail | 3.6 s to the first playable screen, 2.8 MB |
| O1 | 横竖屏与窗口尺寸 · Orientation and window sizes | 自动 · automatic | 达标 · pass | 1280×800, 390×844, 844×390, 768×1024 and live resizing: fits, no errors |
| I1 | 中英文全可切换，英文下无中文 · Both languages; no Chinese left in English | 自动 · automatic | 达标 · pass | html lang "en", no Chinese in page text or names |
| I2 | 画布上的字也随语言切换 · Words drawn on the canvas follow the language | 人工 · by hand | 未运行 · not run |  |
| I3 | 长英文不溢出 · Long English does not overflow | 自动 · automatic | 达标 · pass | no page text cut off at 390 px in English |
| A1 | 键盘可到达控件，焦点可见 · The keyboard reaches controls; focus shows | 自动 · automatic | 达标 · pass | Tab → "东海" (focus drawn by the game) |
| A1m | 只用键盘走完主流程 · The whole game by keyboard alone | 人工 · by hand | 未运行 · not run |  |
| A2 | 读屏读出主要按钮 · A screen reader names the main buttons | 自动 · automatic | 达标 · pass | 9 named controls, e.g. button "出海", button "怎么玩", button "设置" |
| A3 | 尊重 prefers-reduced-motion · prefers-reduced-motion is honoured | 自动 · automatic | 达标 · pass | the code reads prefers-reduced-motion or offers a setting |
| S1 | 存档损坏不崩溃 · A broken save does not crash | 自动 · automatic | 达标 · pass | unreadable text; started without an uncaught error (keys: nezha-sea) |
| S2 | 存档版本不匹配不崩溃 · A save of another version does not crash | 自动 · automatic | 达标 · pass | a save from a newer version; started without an uncaught error (keys: nezha-sea) |
| S3 | 存储不可用不崩溃 · Refused storage does not crash | 自动 · automatic | 达标 · pass | storage refused: started without an uncaught error |
| S4 | 存档出问题时提示并可重开 · A save problem is told and a fresh start offered | 人工 · by hand | 未运行 · not run |  |
| E1 | 无控制台错误 · No console errors | 自动 · automatic | 达标 · pass | 0 errors |
| E2 | 资源失败有错误界面和重试 · A failed file shows an error and a retry | 自动 · automatic | 未达标 · fail | 5 files refused; no uncaught error; no error screen with a retry |
| E3 | 切到后台再回来不出错 · Hidden and shown again without errors | 自动 · automatic | 达标 · pass | no errors; the game or the engine loop watches visibility |
| E4 | 切回后声音和计时正常 · Sound and timers right after coming back | 真机 · device | 未运行 · not run |  |

F1 测量的是已静置的标题页。标题画面无变化时暂停绘制，菜单输入、窗口变化和立绘就绪会唤醒引擎。L1 的 3 秒门槛在同机旧 UI 基线也超出。E2 默认拒绝的五个文件没有触发致命错误。单独验收强制角色图集创建失败，白鹭错误界面和重载均通过。 · F1 is sampled at the settled title. The idle view stops drawing until input, layout or artwork changes. The same host also missed the 3-second L1 target on the legacy interface. E2's five generic file refusals did not cause a fatal load. A separate injected atlas failure verified the Egret error screen and a working reload.

## 同机性能对照 · Matched performance

| 场景 · Scenario | 旧界面 `b5628eb` | 旧界面 `51b6175d` | 引擎 UI `51b6175d` |
|---|---:|---:|---:|
| F1 静置标题 p95 · Idle title p95 | 16.7 ms | 16.7 ms | 4.3 ms |
| L1 限速首屏 · Throttled first playable | 3.5–3.6 s / 2.4 MB | 3.6 s / 2.5 MB | 3.6 s / 2.8 MB |
| 1280×800，不密集战斗 p95 · Sparse combat | 20.8 ms | — | 19.7 ms |
| 1280×800，第 16 波 139–140 敌人 p95 · Dense combat | 25.1 ms | — | 25.0 ms |
| 同一密集段 p99 · Same dense segment | 33.4 ms | — | 29.2 ms |

密集段采样 5.6 秒。旧版 286 帧，新版 322 帧。新版全宽画布实验为 30.2 ms p95，战斗画布恢复到战场大小后降至 29.1 ms，最终版包含 HUD 文案按变化刷新，整段复跑为 25.0 ms。最终样本无超过 50 ms 的帧。该对照属于同机软件渲染，包含浏览器排程、玩法与绘制。集市文字回退画布在 390×844 的 10 次交互读回中位数 0.95 ms，范围 0.5–3.0 ms，未包含 GPU 上传和合成。

Each dense sample covers 5.6 seconds, with 286 and 322 frames respectively. The initial expanded battle canvas was 30.2 ms p95. Limiting the canvas to the field improved it to 29.1 ms. The final build also updates formatted HUD labels only when visible values change. Its full run was 25.0 ms p95 with no interval above 50 ms. Results include game work, rendering and browser scheduling on one software-rendered host. The text fallback at 390 × 844 made ten canvas readbacks at a 0.95 ms median (0.5–3.0 ms), excluding GPU uploads or compositing.

## 人工与真机结果 · By hand and on devices

- 浏览器键盘、触屏多点、模拟标准手柄，以及四尺寸中英文截图已经复测。胜负、旧档和首领节点用固定测试局面覆盖。 · Tested browser keyboard, multitouch input, a simulated standard gamepad and both languages at four sizes. Fixed states exercised defeat, victory, old saves and the Boss.
- 三星 Fold7 连接到调试环境，进入输入步骤前休眠，唤醒后仍锁屏。本轮未完成手机真机游玩。物理手柄、屏幕阅读软件、Safari、完整二十波真人游玩及外放实听未验收。 · The connected Fold7 slept before input and woke to its lock screen. Physical mobile gameplay, a hardware gamepad, a screen reader, Safari, a full human twenty-wave run and speaker listening were not verified.
- 画布缩放用四个标准尺寸复跑。390×320 等更矮窗口的集市内容仍可能重叠。 · The four standard sizes and live resizing were checked. Very short windows such as 390 × 320 can still crowd the market.

## 「出海」输入与呈现追踪 · Set out input and presentation trace

从仓库根目录运行 `node NezhaSea/test/serve-input-trace.mjs 52790`。打开终端打印的两个地址。两条路线返回同一版游戏和相同的资源内容，仅慢速路线的 `vendor/robust-predicates/esm/util.js` 延迟 5 秒。均禁用 HTTP 缓存，游戏种子相同。 · Run the command from the repository root and use the two printed URLs. Both lanes serve identical assets with the same seed and no HTTP cache. Only the slow lane delays the named dependency by five seconds.

1. 每次使用新建测试页，在「出海」可点前开始采集。固定设备、方向、输入方式和渲染后端。分别保留正常和慢速的首帧及首波记录。 · Record from before the title becomes actionable. Use a fresh test tab and the same hardware, orientation, input method and backend.
2. 分开记录按下、松手和 `click` 的事件时间、派发或 `processingStart`、处理结束和首个推进帧。浏览器自动化触摸和 Android 系统输入应分别报告。 · Record the event, dispatch and handler timestamps for each input stage, then the first advancing frame. Label the input method.
3. 在 Chrome 追踪中用精确的输入延迟 ID 关联浏览器与渲染器。再核对同一输入的 surface frame ID、Viz 聚合后的 display frame ID 和呈现反馈。以无损字符串保留 64 位 ID。将缺少关联的阶段记为未知。相邻的 rAF 时间、LoAF 和提交时间不能代替同一帧的呈现。 · Join browser and renderer on the exact input latency ID, then match the surface frame through Viz aggregation to the display frame and its presentation feedback. Preserve 64-bit IDs losslessly and identify missing links explicitly.

真机对照固定在公开版 `b5600046`，Fold7 Chrome 的慢速复跑曾录到 **66.6 ms** 的 rAF 间隔，完整落在松手与点击派发的等待段。提前完成开场音效和标题曲的实验也出现过长帧，因此本次发布仅增加复跑入口和记录。 · The slow Fold7 route reproduced a 66.6 ms rAF interval while release and click dispatch were pending. The experiment that prepared opening sounds earlier still exhibited long frames. This release adds the diagnostic route and notes.

Fold7 Chrome 157 的无损追踪把松手关联到了对应的 surface frame。以 DOM 开始派发 `click` 为零点，单位为毫秒。第一条慢速样本记录到不同的一次 74.7 ms rAF 间隔，跨过点击。最后一列使用本节的复跑工具，点击后的采集窗口延长至 500 ms，该次未见超过 50 ms 的帧间隔。 · Lossless traces link the release to its surface frame. Times are relative to DOM click dispatch. The first slow sample had a separate 74.7 ms interval that crossed the click. The final column uses the documented runner and a 500 ms post-click trace window.

| 关联阶段 · Linked stage | 正常 · Normal | 慢速初测 · Slow | 慢速复跑 · Slow repeat |
| --- | ---: | ---: | ---: |
| Chrome 输入时钟的松手 · TouchEnd source | −63.73 | −49.80 | −42.76 |
| 浏览器 UI 发给渲染器 · Browser send | −8.14 | −7.20 | −4.14 |
| 渲染器主线程接收 · Renderer main handled | −3.21 | −5.26 | −2.24 |
| 同一输入关联的 surface 提交 · Surface submit | +14.87 | +67.34 | +19.85 |
| Viz 接收该 surface · Viz receive | +15.08 | +67.73 | +20.00 |
| 对应 display 帧聚合 · Display aggregation | +23.61 | 未关联 · unlinked | +27.80 |
| 对应 display 帧的交换确认 · Display swap ACK | +40.45 | 未关联 · unlinked | +44.26 |

交换确认是浏览器记录的事件。它与屏幕扫描输出分开，历史 66.6 ms 样本也缺少足够的帧编号来追到 Viz。 · Swap ACK is a browser event, separate from physical scan-out. The historical 66.6 ms sample has no verified frame-ID chain into Viz.

## 2026-11-28 WebKit 兼容回归 · WebKit compatibility regression

- 引擎副本 · Engine copy: `82561d6338a805f0e0459a2d5d42a284f9385b30` (official vendor tool).
- 环境 · Environment: Windows 上的 Playwright WebKit，iPhone 15 Pro 设备配置（393×659 页面视口、DPR 3），全新浏览器上下文及实际自动化触屏点击；改前 GitHub Pages，改后本地同一游戏目录。**不是 iPhone 或 iOS Safari 真机。** · Windows Playwright WebKit, iPhone 15 Pro device profile (393×659 page viewport, DPR 3), fresh context and actual browser touchscreen taps; public Pages baseline, local repaired build. **Not physical iPhone or iOS Safari.**
- 改前 · Before: 无 Web Audio 宿主时，自定义声音初始化报 AUDIO_HOST_UNAVAILABLE，标题未出现。 · Custom sound initialization failed with AUDIO_HOST_UNAVAILABLE before the title on a host without Web Audio.
- 改后 · After: 使用更新后的生产启动包，实际触屏点击「出海」，首波画面、操作区和文字均出现。无 Web Audio 仅静音，不改变战斗；有音频宿主时保留原混音。 · The regenerated launch bundle reached the first wave after a touchscreen Set Sail tap, with controls and text visible. An audio-less host plays silently; the normal mixer remains unchanged.
- 验证 · Evidence: title and post-tap screenshots visually reviewed; zero uncaught page errors, console errors and HTTP error responses on the repaired route. The directory's `node --test test/*.test.mjs` suite passed 40/40. 未改写旧的截图与帧率基线。 · Existing screenshot and timing baselines are unchanged.
- 范围 · Limits: 本轮为启动与代表性触屏路线，不是整局；没有测物理 iPhone、iOS Safari 音频、Safari GPU/帧时间、真机刘海区域或系统读屏。Windows WebKit 缺少 Web Audio 不代表实际 iPhone Safari 缺少 Web Audio。 · Startup and representative interaction, not a full session; no physical iPhone, iOS Safari audio, Safari GPU/frame time, physical notch or system screen reader was tested. Windows WebKit's absence of Web Audio does not imply the same limitation on an iPhone.

## 2026-11-28 线上二次回归：首屏呈现 · Public follow-up: first-screen presentation

- 基线 · Baseline: GitHub Pages d1bcff69, Windows Playwright WebKit / iPhone 15 Pro device profile. "ready=true / screen=title" without visible title: the ready/+1s/+6s/+18s PNG hashes were identical (84f16aaf...), showing the loading 0/1 overlay. Native label counters were drawing=0, queued=0, refusals=0, atlasPending=0; residentEntries=19, atlasLabels=18; refusedFrames=0. · 语义与文字资源均已就绪，但实际画面仍停在载入页。没有玩家输入时不会自然更新。
- 归因 · Cause evidence: 手动只执行一次公开的 game.invalidate()，180 ms 后画面变为完整标题，2 s 后保持。初次在标题构建与同一微任务文字就绪时立即 invalidate 仍无法通过。 · One explicit public API invalidation restored the title; the first attempt at synchronous invalidation still failed.
- 修复 · Change: 标题进入时补绘一次，指定原生文字的 textReady 完成（或两秒失败保护）后在 350 ms 后补绘一次；离开标题不再执行延迟补绘。肖像贴图真实挂入后于下一宿主动画帧触发。静止标题没有永久循环，战斗按需渲染及资源不变。 · Invalidate once on entering the title, once after native text readiness (or bounded two-second deadline) and a 350 ms presentation interval, plus the next host frame for actually attached portrait media. Stop delayed draws after leaving the title; do not turn on continuous rendering.
- 候选 · Candidate: 本地生产启动包 18 files / 1,013,500 B，Node 43/43。无输入完整标题截图 SHA-256 = 7b2fc6430d6d9cd8812ba25b36d3c3ffb781da028cd7ef219a7d5dd4515ec349，与手动补绘得到的正确线上参考逐字节相同；真实触屏点击出海进入首波。零 pageerror、console error、HTTP error。 · No-input local title PNG was byte-identical to the manually invalidated public reference, then an actual touchscreen tap entered wave one.
- 范围 · Limits: Windows WebKit 兼容测试，不是物理 iPhone，也不含真机声音或完整战局；候选尚待该轮 Pages 部署后从公开地址再验。 · Not a physical iPhone, audio or complete-playthrough test. The follow-up candidate remains to be checked after deployment.
