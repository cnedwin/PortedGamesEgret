# 品质验收 · Quality — FivePhases · 五行牌阵

## 7.5.0 · 独显复查 / Hardware follow-up

新增英文牌面与提示。默认中文路线、英文触控、消除预判和结算回归通过。

Added English card and hint text. The Chinese route, English touch controls, forecasts and results were checked.

Windows · Chrome 159 · RTX 5090 Laptop · D3D11 · 2026-12-25. [复跑条件 / Conditions](../docs/EGRET-7.5.md).

- 首屏帧时间 / F1 — p95 4.3 ms over 851 frames
- 限速首屏 / L1 — 6.8 s to the first playable screen, 3.3 MB
- 本次未达标的自动项 / Failed automated checks — L1

## 7.5.0 · 2026-12-25 本地回归 / Local regression

引擎副本检查通过，Node 70/70，Windows Chrome 159 独显打开本地发布包首屏。场景验收 **PASS**，通用 verify **ABORT**，自动品质 **I1**。本轮真机未运行。下方保留历史记录。

Engine copy checked. Local Pages startup passed on Chrome with an RTX 5090 Laptop GPU. No phone run in this pass. Earlier results follow. [结果说明 / Test key](../docs/EGRET-7.5.md).

本轮未达标的自动项，含并行软件渲染采样 / Failed automatic checks, including concurrent software-rendered samples.

- I1 中英文全可切换，英文下无中文 · Both languages; no Chinese left in English — html lang "zh-CN", Chinese left: 消除聚灵 出牌破阵 五行牌阵 开阵 阵法说明

## 2026-12-25 · 分段启动和原地恢复 · Streaming and recovery

Windows Edge 159.0.4402.78，405×800，空缓存，下载 10 Mbps、上传 5 Mbps、延迟 40 ms，CPU 不降速。按旧、新、新、旧顺序各开新上下文，从导航开始计时，标题可操作就点「开阵」。旧版为 `7773fe0e`。每列两次，不能据此推算公网用时。

Windows Edge 159.0.4402.78, 405×800, fresh contexts in ABBA order, 10/5 Mbps, 40 ms latency, no CPU throttling. Start immediately from the interactive title. Times include navigation. The previous build is `7773fe0e`. Two local trials per build do not predict a public connection.

| 检查 · Check | 原版 · Before | 分段 · Staged |
| --- | --- | --- |
| 标题可操作 · Title usable | 11.182 / 9.137 s | 1.985 / 1.958 s |
| 首次可交换 · First playable board | 11.805 / 9.341 s | 3.644 / 3.572 s |
| 标题已完成请求数及传输量 · Completed title resources and transferSize | 345 / 8.37 MB | 40 / 1.63 MB |
| 首局累计请求数及传输量 · Cumulative first board | 347 / 8.37 MB | 55 / 3.50 MB |
| 完成立绘图集数（标题 → 首局） · Portrait atlases (title → board) | 4 → 4 | 0 → 2 |

原生界面 13 项和 Node 104 项通过。分段测试拦截画饰、首关和第二关立绘，重试保留说明页、731 点气血和一次奖励。修正了取消信号不兼容及装饰降级后缺少重试入口。既有截图基线未动。质量检查 E2 拦截 21 项后有重试，F1 标题 p95 4.3 ms（691 帧），L1 在 CPU 四倍减速下 1.6 秒。I1 仍缺完整英文。

All 13 browser checks and 104 Node tests passed. The streaming test interrupts cover art and two portrait loads. Retry preserves the guide, 731 HP and exactly one reward. A browser cancellation mismatch and missing decoration retry were corrected. Screenshot baselines are unchanged. E2 offered retry with 21 blocked requests. F1 measured title p95 at 4.3 ms over 691 frames. L1 measured 1.6 s at 4× CPU slowdown. Full English coverage (I1) remains open.

## 2026-12-25 · 白鹭 7.5.0 观阵 · Move previews

Windows 无头 Edge 159.0.4402.78，SwiftShader。统一检查中，静止标题的动画帧间隔 p95 为 4.2 ms（820 帧），限速启动 L1 为 1.5 秒（1.1 MB）。标题扫光结束后，在时钟继续运行的 4 秒抽样内，新增绘制提交为零。进入战斗后恢复绘制。以上不代表消除时的帧率或手机性能。

Windows headless Edge with SwiftShader. The idle-title p95 was 4.2 ms over 820 intervals. Throttled L1 measured 1.5 seconds and 1.1 MB. In a separate four-second sample after the light sweep, the clock continued with zero additional submissions. Drawing resumed on battle entry. Neither result measures cascades or mobile hardware.

103 项 Node 测试、浏览器流程和[观阵专项](docs/FORECAST.md)覆盖预览不消耗步数或随机数、预测对照结算、改选后取消触控、手牌详情、组合键与重开。标题与手牌详情沿用原基线。新增提示支持英文，原有卡牌、剧情和菜单仍为中文，I1 未通过。未复测实体手机、读屏或 Safari。

The 103 Node tests, browser route and [preview checks](docs/FORECAST.md) cover read-only prediction including the random stream, settled results, touch cancellation after reselection, hand details, modified keys and restart. The title and hand baselines are unchanged. I1 remains open for Chinese-only cards, narrative and menus. No new hardware phone, screen reader or Safari runs.

主角 Spine 4.3 的 Windows Edge / RTX 5090 与 Fold7 实测、损坏回退和发布范围见 [专项验收记录](docs/SPINE43-VERIFICATION.md)。

See the [Spine 4.3 verification](docs/SPINE43-VERIFICATION.md) for the Windows Edge / RTX 5090 and Fold7 results, asset fallback and release scope.

## 棋盘、聚气与界面 · Board, gathering and interface (2026-12-16)

固定牌盘种子 1，仅通过界面操作复跑普通三消、四连锁及双特殊合击。合击路线先后交换 `[2,9]`、`[39,46]`、`[24,31]`，第三步首轮消 49 格。新版在消除爆点开始播放 Spine 聚气，能量经过手心飞往对应印记。步数、牌盘、特殊块、能量和气血逐项与同种子的规则结算相同。

Seed 1 is played through visible controls. The route covers an ordinary match, a four-step cascade and a fusion that clears all 49 cells on its first beat. The fusion uses swaps `[2,9]`, `[39,46]` and `[24,31]`. Gathering begins at the clear impact. Energy passes near the palm before arriving at its seal. Moves, tile and special state, energy and health match the seeded rules result.

| 实测项目 · Measured | 原版 · Before | 新版 · After |
|---|---:|---:|
| PC Edge / RTX 5090 Laptop，八连锁到解锁 · Eight-step input to ready | 4.51 s | 3.92 s |
| Fold7 / Android 17 / Chrome 158，八连锁到解锁 · Eight-step input to ready | 5.00 s | 4.33 s |
| Fold7，49 格合击段 rAF p95 / 最大 · Fusion rAF p95 / max | 16.7 / 16.7 ms | 16.7 / 49.7 ms |
| Fold7，合击段可观察的 Spine 动作帧 · Observed Spine pose frames during fusion | — | 蓄势 25、聚气 55 · 25 burst, 55 gather |

PC 新版 3.92 秒样本来自无截帧的八连锁段，截图发生在同路线的普通消除和双特殊阶段。Fold7 使用真机自动触控，测量含到解锁的轮询时间。新版 Fold7 三段均无 ≥50 ms 的浏览器帧间隔，p95 为 16.7 ms。Chrome 实际调度全盘音效，静音与恢复通过。手机扬声器声学表现、Safari 实机及新的三关完整真机长跑未覆盖。

The 3.92 s PC sample is from the eight-step segment with no screenshots in that segment. The Fold7 used automated touch on a physical device, and completion time includes polling. No new Fold7 interval reached 50 ms on the three swaps. Chrome scheduled the distinct fusion cue and passed mute and resume. Acoustic speaker output, physical Safari and a full three-stage device soak with this build were outside the run.

冷启动将重绘的字标延迟 1.2 秒以及返回坏图做对照。前者在标题就绪时显示完整贴图，后者显示原生标题文字。标题和手牌详情截图基线逐张重拍。 · With a 1.2 s wordmark delay the first ready title has the illustrated mark. A rejected image uses native title text. The title and hand-detail baselines were reviewed and recaptured.

按 [QUALITY-CHECKLIST.md](../docs/QUALITY-CHECKLIST.md) 验收。自动项由 `node tools/quality.mjs FivePhases` 测量并写入本文件；人工和真机项没有跑过的写「未运行」。

Checked against QUALITY-CHECKLIST.md. The automatic items were measured by `node tools/quality.mjs FivePhases`, which writes
this file; items by hand or on a device are marked not run until someone runs them.

## 测量环境 · Where it was measured

- 日期 · Date: 2026-11-26
- 浏览器 · Browser: 无头 Chromium 157.0.8103.6，SwiftShader 软件渲染（没有显卡） · headless, software rendering, no GPU
- 机器 · Machine: Windows 11 x64, Node v26.7.0
- 首屏一项的限速 · Start-up throttling: 下行 10 Mbps、上行 5 Mbps、往返 40 ms，CPU 降速 ×4 · down 10 Mbps, up 5 Mbps, 40 ms round trip, CPU slowed ×4
- 帧时间是软件渲染下的数字，只说明无头环境里的情况，不代表真机 · Frame times are from software rendering and say nothing of real devices.

## 结果 · Results

| 编号 · Item | 标准 · Standard | 方式 · How | 结果 · Result | 测量 · Measured |
|---|---|---|---|---|
| T1 | 触屏走完主流程 · The whole game by touch | 真机 · device | 达标 · pass | Physical Fold7 completed all three stages; two rewards, settlement, restart |
| T2 | 触控区 ≥ 44×44 CSS px · Touch targets ≥ 44 × 44 CSS px | 自动 · automatic | 达标 · pass | 3 controls, all at least 44×44 |
| T3 | 不误触下拉刷新和双击缩放 · No pull-to-refresh or double-tap zoom | 自动 · automatic | 达标 · pass | overscroll held, touch-action none, double-tap zoom off |
| F1 | 桌面帧时间 p95 ≤ 16.7 ms · Desktop frame time p95 ≤ 16.7 ms | 自动 · automatic | 不达标 · fail | p95 112.5 ms over 48 frames |
| F2 | 中端手机帧时间 p95 ≤ 33 ms · Mid-range phone frame time p95 ≤ 33 ms | 真机 · device | 未运行 · not run | Fold7 flagship measured separately; no mid-range phone |
| L1 | 首屏 ≤ 3 s（10/5 Mbps、40 ms、CPU ×4） · Start-up ≤ 3 s (10/5 Mbps, 40 ms, CPU ×4) | 自动 · automatic | 达标 · pass | Tool: 1.5 s / 1.2 MB under its startup heuristic; distinct from full public cold-ready time |
| O1 | 横竖屏与窗口尺寸 · Orientation and window sizes | 自动 · automatic | 达标 · pass | 1280×800, 390×844, 844×390, 768×1024 and live resizing: fits, no errors |
| I1 | 中英文全可切换，英文下无中文 · Both languages; no Chinese left in English | 自动 · automatic | 不达标 · fail | no way to choose English found |
| I2 | 画布上的字也随语言切换 · Words drawn on the canvas follow the language | 人工 · manual | 未运行 · not run |  |
| I3 | 长英文不溢出 · Long English does not overflow | 自动 · automatic | 达标 · pass | Raw checker pass; English gameplay localization remains outside original scope |
| A1 | 键盘可到达控件，焦点可见 · The keyboard reaches controls; focus shows | 自动 · automatic | 达标 · pass | Tab → "五行牌阵" (focus drawn by the game) |
| A1m | 只用键盘走完主流程 · The whole game by keyboard alone | 人工 · manual | 未运行 · not run |  |
| A2 | 读屏读出主要按钮 · A screen reader names the main buttons | 自动 · automatic | 达标 · pass | 3 named controls, e.g. button "开阵", button "阵法说明", button "声音" |
| A3 | 尊重 prefers-reduced-motion · prefers-reduced-motion is honoured | 自动 · automatic | 达标 · pass | the code reads prefers-reduced-motion or offers a setting |
| S1 | 存档损坏不崩溃 · A broken save does not crash | 自动 · automatic | 不适用 · n/a | No campaign save; old mute preference tested separately in Node and browser |
| S2 | 存档版本不匹配不崩溃 · A save of another version does not crash | 自动 · automatic | 不适用 · n/a | No campaign save; old mute preference tested separately in Node and browser |
| S3 | 存储不可用不崩溃 · Refused storage does not crash | 自动 · automatic | 达标 · pass | storage refused: started without an uncaught error |
| S4 | 存档出问题时提示并可重开 · A save problem is told and a fresh start offered | 人工 · manual | 未运行 · not run |  |
| E1 | 无控制台错误 · No console errors | 自动 · automatic | 达标 · pass | 0 errors |
| E2 | 资源失败有错误界面和重试 · A failed file shows an error and a retry | 自动 · automatic | 达标 · pass | 3 files refused; no uncaught error; offers to try again |
| E3 | 切到后台再回来不出错 · Hidden and shown again without errors | 自动 · automatic | 达标 · pass | no errors; the game or the engine loop watches visibility |
| E4 | 切回后声音和计时正常 · Sound and timers right after coming back | 真机 · device | 未运行 · not run |  |

自动项不达标 · Automatic items failing: F1（SwiftShader software title），I1（原版仅中文）。T1 另由实际 Fold7 完整三关通过；其它真机和人工项按上表记录。

## 实机回归 · Physical device regression (2026-11-26)

引擎 8e70dcb3。完整自然路线采用实际鼠标/触屏事件和只读场况选取合法动作，不跳关、不修改血量、能量、牌组与判定。rAF 帧间隔不是 GPU 执行时间。 · Input-driven full runs; no stage skipping or rule/state injection. rAF is browser frame timing, not GPU execution.

| 项目 · Item | PC Edge 158.0.4370.33 / RTX 5090 Laptop / WebGL2 | Galaxy Z Fold7 SM-F966U1 / Android 17 / Chrome 157 / Adreno 830 / WebGL2 |
|---|---|---|
| 三关 · Three stage times | 24.24 / 24.74 / 24.51 s | 18.54 / 52.13 / 54.63 s |
| 结算 · Final | 915 HP, chain 10 | 1000 HP, chain 13 |
| 操作 · Actions | 7 two-tap + 7 drag swaps, 22 cards, 7 end-turn | 8 two-tap + 8 drag swaps, 28 cards, 12 end-turn |
| 操作帧时间 · Action rAF p95 / max | 4.3 / 20.9 ms (17,573 samples) | 16.7 / 34.6 ms (7,504 samples) |
| 多连锁 · Chain rAF p95 / max | 4.3 / 12.5 ms (14,081) | 16.7 / 34.6 ms (5,286) |
| rAF intervals >50 ms | 0 | 0 |

- 两设备均验证两次自然三选一、牌组承接、结算、重开、规则说明、手牌详情与模态阻止背景交换、能量不足不消耗、原有静音偏好。真实路线无控制台错误或请求失败。 · Natural choices, deck transfer, result, restart, guide, details/modal input lock, insufficient energy and mute toggle passed.
- 旧版 PC 自然路线 p95 4.3 ms、最大 175 ms（14,579 samples），新版同设备自然路线最大 20.9 ms；随机牌局与动作不同，不能把差异直接归因于新版 UI。 · Same device, different natural rounds, not a controlled matched-seed performance experiment.
- 独立 Long Animation Frame 观察：PC 1 条 51 ms，Fold7 6 条、最大 55.3 ms；浏览器指针/帧循环回调均有所贡献，未做 GPU 归因。 · LoAF is measured separately from rAF, not GPU time.
- 首次新版 PC 与 Fold7 均在首领死亡时触发语义树空名称问题，已修复并实际复跑完整三关。奖励长文字裁切随后加高卡片，在 Fold7 自然打完第一关及真实选牌回归通过，最大 49.7 ms；最后增加只读语义文本，浏览器专项覆盖。 · The full route rerun fixed the semantic transition fault; a focused actual-phone replay verified the final taller reward cards. Final read-only semantic fields are covered by browser acceptance.
- 实测真实 Fold7 竖屏 411×813、DPR 2.625；实际牌阵 CSS 375.79×813.71，画布 1500×3248。奖励卡点击区约 96.20×194.41 CSS px。 · Real Fold7 portrait and card target dimensions.
- 构建、存储、自动语义以及真机触控均分开记录；未测试实体手柄、Safari、真实读屏语音、扬声器声学听感或中端手机。无英文玩法词条及跨局战斗存档仍是原版范围。 · No physical gamepad, Safari, spoken screen-reader or acoustic audio acceptance, or mid-range phone; English localization and campaign saves remain outside original scope.
- 最终统一品质测量：同一 Windows SwiftShader 环境下，隐藏战场的标题优化前后 F1 p95 325.1 → 112.5 ms（19 → 48 样本），仍不达 16.7 ms。E3 后台模拟由 fail 到 pass；T2、E1、E2 通过。不是物理设备性能。 · The software-title p95 fell from 325.1 to 112.5 ms after hiding the covered battlefield, still below the standard; visibility, touch targets and retry passed.
- 最终完整浏览器验收 12/12 通过，标题和手牌详情的基线差异均 0.00%。模拟单个资源失败并延迟另一个资源，原生重试不消失，真实点击后返回标题。最后冻结源文件在 Fold7 又进行确切哈希 9/9 的冷启动、说明、手牌模态、声音及两点消除验证，0 错误。 · Final 12/12 browser acceptance; baseline differences 0.00%. Actual retry after an injected failure and delayed sibling works. Final exact-source Fold7 smoke (9 hashes) passed.
- 发布前官方引擎副本更新至 f0dfde36（#497 仅迁移工具、文档与测试）；355 个文件仅 SOURCE.md 不同，原生运行时代码逐字节一致，本报告的 8e70dcb3 实测有效。 · Final official f0dfde36 pin has identical runtime bytes to 8e70dcb3, so previous measurements remain applicable.


## 2026-11-27 官方主干同步 · Official main integration

- 引擎 · Engine: 94bd70fb26b1f81794c9c6fbbb258c655fcd19df；预发布 CI 候选 b1f275d7 实测，正式副本的运行时代码逐文件哈希核对一致。 · Tested the complete CI candidate, then verified the official runtime payload byte for byte.
- 自动 · Automated: Node 80/80; existing Chromium browser acceptance passed, reviewed screenshot baselines were not overwritten.
- 实机 · Physical devices: Windows Edge 158 / RTX 5090 Laptop GPU; Samsung Fold7 Android 17 / Chrome 157 / Adreno 830, actual trusted mouse/keyboard and touch input through the respective browser control, isolated game saves.
- 代表路线 · Representative route: 真机实际两点消除、不可用卡牌反馈、手牌详情；PC 实际出牌。奖励/结算在软件浏览器固定夹具验证。 · Device runs cover legal two-point swaps, insufficient-energy feedback and details; PC also casts a card. Reward and settlement run in the browser fixture.
- PC: 180 rAF: p95 4.3 → 4.2 ms; max 4.3 → 4.5 ms.
- Fold7: 120/121 rAF: p95 16.7 → 16.7 ms; max 33.1 → 16.7 ms.
- 原生角色由 group 升为 button；固定种子浏览器回归验证出牌后手牌列表容器身份保留。实机盘面因自然 RNG 不同，不做像素级比较。 / Native card roles become buttons; the keyed hand container is retained on a real card cast in the seeded browser test. Natural RNG differs across device runs.
- 限制 · Limits: 短前台 rAF 不是独立 GPU 时间，也不是整局、所有设备或中端手机验收。未跑真实读屏、物理手柄、Safari 或整局声学测试。 · Short foreground rAF samples are not isolated GPU time or a whole-game/device matrix. No physical screen reader, controller, Safari or speaker/acoustic certification.

## 2026-11-28 WebKit 兼容回归 · WebKit compatibility regression

- 引擎副本 · Engine copy: `82561d6338a805f0e0459a2d5d42a284f9385b30` (official vendor tool).
- 环境 · Environment: Windows 上的 Playwright WebKit，iPhone 15 Pro 设备配置（393×659 页面视口、DPR 3），全新浏览器上下文及实际自动化触屏点击；改前 GitHub Pages，改后本地同一游戏目录。**不是 iPhone 或 iOS Safari 真机。** · Windows Playwright WebKit, iPhone 15 Pro device profile (393×659 page viewport, DPR 3), fresh context and actual browser touchscreen taps; public Pages baseline, local repaired build. **Not physical iPhone or iOS Safari.**
- 改前 · Before: 最初仅有背景，延长等待后牌阵标题出现但文字缺失。 · The initial view showed only the backdrop; after an extended wait the title art appeared without text.
- 改后 · After: 实际触屏点击「开阵」，进入战斗棋盘；标题、牌阵和战斗文字恢复可见。 · A touchscreen tap on the start button entered the battle board; the title and battle labels are visible.
- 验证 · Evidence: title and post-tap screenshots visually reviewed; zero uncaught page errors, console errors and HTTP error responses on the repaired route. The directory's `node --test test/*.test.mjs` suite passed 53/53. 未改写旧的截图与帧率基线。 · Existing screenshot and timing baselines are unchanged.
- 范围 · Limits: 本轮为启动与代表性触屏路线，不是整局；没有测物理 iPhone、iOS Safari 音频、Safari GPU/帧时间、真机刘海区域或系统读屏。Windows WebKit 缺少 Web Audio 不代表实际 iPhone Safari 缺少 Web Audio。 · Startup and representative interaction, not a full session; no physical iPhone, iOS Safari audio, Safari GPU/frame time, physical notch or system screen reader was tested. Windows WebKit's absence of Web Audio does not imply the same limitation on an iPhone.
