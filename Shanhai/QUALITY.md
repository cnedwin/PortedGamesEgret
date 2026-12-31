# 品质验收 · Quality — 山海·夺天 · Shanhai — The Stolen Heavens

## 7.7.0 · 公网加载与初见祭坛 / Delivery and first shrine

**线上基线 / Live baseline.** GitHub Pages `d48698bb`，引擎 `8bf75d80`，Windows 无头 Edge 159.0.4402.78、RTX 5090 Laptop / D3D11、1280×720。每次重启浏览器，直接访问 `/PortedGamesEgret/Shanhai/`，从导航到加载页隐藏。用资源时序、WebGL2 调用和页面变化对齐。三次没有刚好复现之前的 6.34 秒，旧记录缺少同帧追踪，不能归于单一原因。

Fresh browser per navigation to the unmodified GitHub Pages URL. Timings align Resource Timing, WebGL2 and loader removal. None of these runs exactly reproduced the earlier 6.34 s observation. Its breakdown is unknown.

| 导航后 ms / ms from navigation | A | B | C |
| --- | ---: | ---: | ---: |
| 页面下载完 / HTML end | 369 | 413 | 161 |
| 章节压缩包 / Chapter end | 1341 | 569 | 280 |
| 主角 / Hero end | 3179 | 1341 | 505 |
| 3D 上下文 / World context | 3209 | 1293 | 786 |
| 首个 3D 绘制调用 / First world draw call | 4762 | 3969 | 2340 |
| 最后一个共享模块 / Last shared module | 5611 | 4291 | 2662 |
| 标题可用 / Title usable | 5680 | 4380 | 2726 |

A 的章节与主角在 381 / 382 ms 发出，首字节在 1017 / 1095 ms，章节解压后生成模块地址在 1345 ms。111 个共享脚本共 1,000,843 字节（HTTP 压缩后）。字形与文字入口分别到 4720、5036 ms 才发起。发布打包现在校验章节散列并分析静态导入，内联小型启动样式。恢复逻辑就绪后，先预取 36 项入口或大文件，再低优先级预取 75 项小依赖及必需的 WebGL2 与文字模块。共享地址、章节双入口、选中角色和远处敌人流式加载不变。

Run A started chapter and hero at 381 / 382 ms, with first bytes at 1017 / 1095 ms. The inflated module URL was ready by 1345 ms. The 111 shared scripts totalled 1,000,843 encoded bytes. Glyph and text requests started only at 4720 and 5036 ms. The Pages build verifies the chapter hash, reads its static imports and inlines the small startup stylesheet. After the recovery barrier it hints 36 primary modules and 75 lower-priority dependencies including required WebGL2 and text support. Shared URLs, both chapter transports, hero selection and distance-based streaming remain intact.

**同机对照 / Paired local comparison.** 使用新旧发布目录，同一版本 Edge，每次冷开。逐请求回放把 A 中每个资源从发起至下载结束的时长作为对应本地响应的延迟，沿用旧章节的延迟。各响应独立，不模拟带宽竞争与传输压缩。固定延迟组在每个请求前等 180 ms。两组均为本地对照，不能当作部署后的公网数据。

Fresh Edge processes served old and new Pages builds. Replay delays each local response by that resource’s observed start-to-end duration in A, matching the two chapter revisions. Independent delays omit contention and wire compression. The fixed-delay series holds each request for 180 ms. Neither series measures the deployed candidate.

| ms，按版本列样本 / samples per version | 改前 / Before | 改后 / After |
| --- | --- | --- |
| 回放 · 最后共享脚本 / Replay, last shared script | 7325, 5800, 6374 | 1956, 1936, 1938 |
| 回放 · 标题 / Replay, title | 7407, 5873, 6451 | 4933, 4489, 4595 |
| 固定延迟 · 标题 / Fixed, title | 3244, 3496, 3383, 3006 | 2929, 3333, 3256, 2674 |
| 固定延迟 · 按下到第 2 步 / Fixed, pointer down to tick 2 | 68, 67, 64, 86 | 76, 77, 74, 63 |

第三次新版回放，章节解压 4 ms，入口在 1961 ms 执行，3D 场景构建 54 ms，海岸程序准备 1791 ms，Play 到 setup 460 ms，主角在 3365 ms 绑定。场景完成到首个可见标题 487 ms。海岸、Play、角色并行，程序准备包含异步等待，不能直接相加或等同于 GPU 耗时。固定延迟组按下后中位数多 8 ms，四次主角和最近守卫都在标题前到齐，未增加首战请求。

In candidate replay 3, inflation took 4 ms, entry ran at 1961 ms, world construction took 54 ms, coast program preparation 1791 ms and Play setup 460 ms. The hero bound at 3365 ms. The final title followed scene readiness by 487 ms. These overlapping intervals include asynchronous waits and cannot be summed or read as GPU time. Median input latency increased by 8 ms under fixed delay. The hero and nearby guard arrived before the title in all four cases. No new first-fight fetch was added.

**首战 / First encounter.** 本地高档、种子 722、每次驱动回调推进一步，使用正常移动和战斗指令。第 60–120 步的最长间隔原为 266.6、255.6、291.4 ms。两次追踪分别测到 235.9、270 ms 的 World3D 链接状态同步读取，后一次定位到祭坛及宝箱的双面受影 Phong 材质。将一件现有物件交给首屏程序准备，出图前隐藏，入战后复用。复跑最长 20.6、24.2 ms。周围 10 个世界单位内至少 3 名存活敌人时，两次各采 237 个间隔，最高 5 名，p95 为 10.0 / 9.9 ms，均无 50 ms 以上间隔。第 8 区仍有单次 59.9 / 51.3 ms，发生时附近没有敌人。以上为无头浏览器回调间隔，不代表屏幕实际刷新率。

High preset, seed 722, one simulation step per automated input callback. Worst intervals on ticks 60–120 fell from 266.6, 255.6 and 291.4 ms to 20.6 and 24.2 ms. Two traces showed synchronous link status reads of 235.9 and 270 ms. The latter identified the shadow-receiving, two-sided Phong prop. Opening preparation now uses one actual cached prop, hidden before the title draw. With at least three live enemies within ten world units, both runs sampled 237 intervals, peaking at five enemies. The p95 was 10.0 / 9.9 ms with none over 50 ms. Room 8 still saw 59.9 / 51.3 ms without nearby enemies. These are headless callback intervals, not display refresh rates.

**读取回归 / Transport check.** 两次 Chromium 153 软件渲染检查分别报 brute、turtle 和 wing 模型中止。以同一台本地静态服务器分别读取 brute、wing 各 30 次，三种方式共 180 份文件的长度和 SHA-256 均匹配，逐块读取有 6/60 次 `ERR_ABORTED`，原生 ArrayBuffer 与 Blob 各 0/60。保留发布站的资源包校验和原有取消信号，改由浏览器读完 Blob，交给白鹭的 `bytes` 入口解码。仍检查声明长度和解码后大小，未声明长度的响应在 Blob 完成时检查，超过 3 MiB 不进入解码。上表记录于这次调整前。

Two SwiftShader checks on Chromium 153 reported aborted creature requests (brute, turtle and wing). For each method, the local server supplied brute and wing 30 times each. All 180 sizes and SHA-256 digests matched. Stream readers logged 6/60 aborts, native ArrayBuffer and Blob each logged 0/60. The browser now completes a Blob before passing checked bytes to Egret. Pack verification and cancellation remain enabled. Declared length is checked early and actual size before decoding. With no length header, the 3 MiB check takes effect after the Blob finishes. The tables above precede this change.

最终章节 `8391cfb825c4` 复跑一次 A 的延迟，旧版 / 新版为 6383 / 4671 ms。新包章节与主角分别在 1394 / 3291 ms 传完，解压 5 ms，3D 构建 62 ms，海岸准备 2111 ms，Play 到 setup 581 ms，最后场景就绪到标题 495 ms。高档交战探针击败 29 名敌人，初见物件最长 22.2 ms，三敌以上 236 帧的 p95 为 9.6 ms，最大 22.2 ms。单次共享模块中断自动恢复，持续中断时点击重试恢复，均进入战斗。Node 383/383。默认 SwiftShader 验收 8/8，启动就绪 9510 ms，失败请求和引擎警告均为零，空闲 / 操作回调频率 7.9 / 9.2 Hz，仍慢。

One additional replay of A with final chapter `8391cfb825c4` measured 6383 / 4671 ms before and after. Chapter and hero transfers ended at 1394 / 3291 ms. Inflation took 5 ms, world construction 62 ms, coast preparation 2111 ms, Play to setup 581 ms and final scene to title 495 ms. The high-preset probe defeated 29 enemies. Approach peaked at 22.2 ms. With three or more enemies, 236 intervals had p95 9.6 ms and max 22.2 ms. A single shared-module failure recovered automatically. A persistent outage recovered via retry. Both entered combat. Node passed 383/383. Default SwiftShader passed 8/8 with startup at 9510 ms, zero failed requests and no engine warnings. Idle / input callbacks remained slow at 7.9 / 9.2 Hz.

从本目录运行 `node test/delivery.mjs`。设置 `EDGE=1`、`QUALITY=high`，本地发布版用 `SITE_DIR` 和 `DELAY_MS=180`，本地开发版加 `--melee` 跑交战。浏览器性能记录中按 `shanhai:` 过滤启动标记。Edge 高低档均取得三印、击败夔、结算并重载记录。默认触控模拟标题基线差异 3.65%，未刷新基线。十章观景、拖动缩放及远景失败回退通过。未运行 Fold7、其他手机、Safari、Firefox 和微信。本轮未做新版上线后验收。

Run `node test/delivery.mjs` here with `EDGE=1` and `QUALITY=high`. Set `SITE_DIR` and `DELAY_MS=180` for staged pages or use `--melee` on the local development checkout. Filter performance marks by `shanhai:`. Both Edge presets acquired three seals, defeated Kui, settled and reloaded. Default touch emulation differed by 3.65% from the unchanged title reference. All ten vistas, orbit, zoom and missing-sky fallback passed. Fold7, other phones, Safari, Firefox, WeChat and post-deployment candidate checks are pending.

## 7.7.0 · 海岸首绘与首战 / First light and first encounter

白鹭 `8bf75d80`。Windows 无头 Edge 159、RTX 5090 Laptop / D3D11、1280×720、触控模拟。每次重开浏览器，在同一本地服务分别提供 `8c2f3b2e` 和本次的 HTML 与章节包。高档按旧、新、新、旧顺序，低档各一次。用 `?verify=1&still=1&quality=high` 或 `low`，从导航量到加载页隐藏，截图后再等 350 ms，点「踏入雷渊」量到模拟时钟超过第 1 步。包含自动化轮询，排除两段间停留。不代表公网下载时间。

Egret `8bf75d80`, headless Windows Edge 159, RTX 5090 Laptop / D3D11, 1280×720 with touch emulation. Each run used a fresh browser and the same local server with either the HTML and chapter bundle from `8c2f3b2e` or the candidate. High ran old/new/new/old, low once each. With the fixed view above, measure navigation to loader removal, then capture and wait 350 ms before timing the tap through simulation tick 2. Polling is included and the dwell is excluded. These are local measurements.

| 项目 / Metric (ms) | 改前 / Before | 改后 / After |
| --- | --- | --- |
| 高 · 标题 / High, title | 5701, 5507 | 2748, 3142 |
| 高 · 进入战斗 / High, tap to play | 1145, 684 | 130, 164 |
| 高 · 最长 3D 链接状态读取 / High, longest World3D link status read | 1294.5, 1382.1 | 19.4, 15.2 |
| 低 · 标题 / Low, title | 5148 | 2796 |
| 低 · 进入战斗 / Low, tap to play | 423 | 158 |

此前约 11 s 的独立取景耗时未在本轮复现。以本次代码运行 `EDGE=1 CHAPTERS=1 MEASURE=42 node tools/realm-lens.mjs <dir>`，再加 `PREPARE=1` 换目录复测。模型已加载，含环境构建及程序准备，截止到首次提交，不含网络、界面或 GPU 完成等待。同步 3898.5 ms，预备后 1377.0 ms（程序准备 1178.1，首次提交 151.1）。图像文件相同，均 22 次绘制、83,643 三角面，稳定段 p95 为 4.3 / 4.2 ms。重检十章首领机位，第 2–10 章未逐章通关。

The prior isolated 11 s result did not recur. Run the command above twice on this build, adding `PREPARE=1` for the second directory. With models resident, environment construction through first submission took 3898.5 ms synchronously and 1377.0 ms with preparation (1178.1 ms linking, 151.1 ms submission). This excludes network, HUD and GPU completion. PNGs matched byte for byte, both with 22 draws and 83,643 triangles. Steady p95 was 4.3 / 4.2 ms. All ten boss views were inspected. Chapters 2–10 were not played through.

- `EDGE=1 node test/cold-start.mjs` 另测标题后立即点入，分别加 `--low`、`--delay-hero`、`--delay-guard`。延迟主角 4.5 s 时加载页仍在。按下后扣住守卫 2 s，模拟停在第 0 步，气血 140，放行后继续。守卫等待期间另一敌人到达时原有的 584 ms 停顿未重现，最终延迟测试仍有一次 66 ms 长任务。
- Node 24 通过 381/381。Edge 的 `test/accept.mjs` 以默认触控档、英文低档和指定高档三次通过，覆盖缩放、行囊、地图、七种敌人、自动输入取得三印并击败夔、重载档案。默认标题基线差异 3.65%，上限 4.5%，未更新基线。白鹭 `check` 为 0 错误、68 项 `incomplete-check` 路径提示。
- SwiftShader 未指定画质时原有 60 s 超时，诊断截图缺字。桌面软件渲染改用轻量档，3D 像素比上限 0.68，文字独立分辨率，界面成功提交后才撤下加载页。默认 `verify` 在 18.46 s 通过启动检查，8 项通过，无引擎警告。空闲 / 操作回调频率 4.4 / 7.9 Hz，软件渲染仍慢。本轮未测 Fold7、其他手机、Safari、Firefox。

- Run the cold-start script with each option separately. A 4.5 s hero hold kept the loader visible. A guard held for 2 s after tapping kept tick 0 and 140 HP, then play resumed. The previous 584 ms stall on another enemy's arrival did not recur. One 66 ms task remained.
- Node 24 passed 381/381. Edge acceptance passed on touch defaults, English low and explicit high, covering zoom, satchel, map, seven enemy types, automated combat through three marks and Kui, and a save reload. The default title differed by 3.65% (4.5% limit, unchanged reference). Engine check reported zero errors and 68 incomplete path checks.
- SwiftShader previously timed out at 60 s with missing title text in the diagnostic capture. The desktop software default now caps 3D pixel ratio at 0.68 on low, keeps separate text resolution and waits for HUD submission. Default verify passed all eight checks with startup confirmed in 18.46 s and zero engine warnings. Software rendering remains slow at 4.4 / 7.9 Hz idle / active callback rates. Fold7, other phones, Safari and Firefox were not tested this round.

## 7.7.0 · 海岸与建筑 / Coast and architecture

白鹭 `8bf75d80`。Node 24 的 375 项测试通过。Windows 无头 Edge 159（RTX 5090 Laptop，D3D11）模拟触控，验证语言、缩放、背包、地图、首章三枚印记、击败夔和刷新读档。标题与原基线差异 3.63%，限值 4.5%。没有改基线。手机实机、Safari、Firefox 未运行。

At Egret `8bf75d80`, 375 Node 24 tests passed. Headless Windows Edge 159 on RTX 5090 Laptop / D3D11 with touch emulation covered language, zoom, inventory, map, three marks, the first boss and reloading. Title difference was 3.63% against the original 4.5% limit. No phone, Safari or Firefox run.

用同一版引擎在精修前后各取十章首领镜头。1280×720，跳过 12 帧后采 42 帧，不含 HUD 和输入。流波雷渊的绘制仍为 22 次，三角面从 79,767 增至 83,643，帧间隔中位数 / p95 均为 4.2 / 4.3 ms。独立取景的首次绘制从 10,975 到 11,072 ms，冷启动仍值得单独排查。其余九章仅取景，未逐章通关。

Run `EDGE=1 MEASURE=42 node tools/realm-lens.mjs <output>` from this folder. The ten boss views use 1280×720 with 12 warm-up frames, excluding HUD and input. Liubo held at 22 draws and 4.2 / 4.3 ms median / p95 while triangles rose from 79,767 to 83,643. The first isolated draw took 10,975 / 11,072 ms before / after. Cold rendering remains a separate concern. Chapters 2–10 received visual checks only.

## 7.6.0 · 2026-12-28 · 技能取消与读档 / Cancelling skills and restoring progress

Mac 上 367 项 Node 测试通过。技能触点被系统取消后，下一帧不再补放，左手仍可持续移动。Edge 159 Metal 模拟触屏完成首章，从海岸进入实战、缩放、地图、背包，到击败夔和重新读档。标题与原参考图差异 2.42%，低于 4.5% 阈值。首次隔离测试目录遗漏自动战斗脚本，补齐原脚本后整条流程通过。本轮未测手机。

All 367 Node tests passed on Mac. A cancelled skill contact no longer casts on the next tick while the left thumb keeps moving. Edge 159 Metal with emulated touch covered combat, zoom, map, inventory, the first boss and reloading. The title differed by 2.42% against a 4.5% limit. The isolated test directory initially lacked the battle helper. With the original helper in place the whole chapter passed. No phone run.

首章验收后，通用检查在 Chromium 上报告一次 chapter.gz 中止。使用同一份文件对比两种读取方式，Chromium 153 各下载 50 次，文件大小与 SHA-256 全部相同。流式读取仍报告 11 次中止，改用原生 XHR Blob 后为 0 次。Edge 159 上复测正常启动和模拟 HTTP 503，两次均进入标题，后者回退到 chapter.mjs。本轮修复后只复测了下载与启动流程。

After the chapter run, generic verification reported an aborted chapter.gz request. Chromium 153 read the same file 50 times per method. All sizes and SHA-256 digests matched. The stream reader logged 11 aborts and the native XHR Blob reader logged none. Edge 159 reached the title both normally and with an injected HTTP 503 that triggered fallback to chapter.mjs. The follow-up covered transport and startup only.

## 玩家反馈 · 敌人出招与铭纹选择 / Attack timing and inscription choices

Mac 上 361 项 Node 测试及引擎静态检查通过。首章平衡模拟 1,248 场，十章战役模拟 5,760 场，其中 480 场常规反制路线按时闪避，均可过关。Edge Metal 触屏模拟完成首章、读档、铭纹选择、锻造、转职与武卒四条二转路线试战。另用四名角色的实际骨骼检查跑动落脚和翻滚。通用核验在 SwiftShader 报一次 chapter.gz 请求中止，Edge Metal 复跑通过，零请求失败、零引擎警告。本轮没有手机实测。

All 361 Node tests and the engine check passed on Mac. Simulations covered 1,248 first-chapter duels and 5,760 campaign branches. All 480 timed-dodge Counter runs cleared. Edge Metal with emulated touch covered the first clear, reload, inscriptions, forging and all four Vanguard specializations. Rig tests covered running and rolling for all four heroes. Generic verification reported an aborted chapter.gz request on SwiftShader and passed on Edge Metal without request failures or engine warnings. No phone run in this pass.

## 7.5.0 · 独显复查 / Hardware follow-up

在独显上复跑通用检查与首屏采样，L1 仍需优化。

Repeated generic checks and startup sampling on hardware. Slow-network startup still exceeds the target.

Windows · Chrome 159 · RTX 5090 Laptop · D3D11 · 2026-12-25. [复跑条件 / Conditions](../docs/EGRET-7.5.md).

- 首屏帧时间 / F1 — p95 4.3 ms over 957 frames
- 限速首屏 / L1 — 4.1 s to the first playable screen, 3.2 MB
- 本次未达标的自动项 / Failed automated checks — L1

## 7.5.0 · 2026-12-25 本地回归 / Local regression

引擎副本检查通过，Node 356/356，Windows Chrome 159 独显打开本地发布包首屏。场景验收 **PASS**，通用 verify **TIME**，自动品质 **F1,L1**。本轮真机未运行。下方保留历史记录。

Engine copy checked. Local Pages startup passed on Chrome with an RTX 5090 Laptop GPU. No phone run in this pass. Earlier results follow. [结果说明 / Test key](../docs/EGRET-7.5.md).

本轮未达标的自动项，含并行软件渲染采样 / Failed automatic checks, including concurrent software-rendered samples.

- F1 桌面帧时间 p95 ≤ 16.7 ms · Desktop frame time p95 ≤ 16.7 ms — p95 2500.0 ms over 5 frames
- L1 首屏 ≤ 3 s（10/5 Mbps、40 ms、CPU ×4） · Start-up ≤ 3 s (10/5 Mbps, 40 ms, CPU ×4) — 4.1 s to the first playable screen, 3.2 MB


按 [QUALITY-CHECKLIST.md](../docs/QUALITY-CHECKLIST.md) 验收。自动项由 `node tools/quality.mjs Shanhai` 测量并写入本文件；人工和真机项没有跑过的写「未运行」。

Checked against QUALITY-CHECKLIST.md. The automatic items were measured by `node tools/quality.mjs Shanhai`, which writes
this file; items by hand or on a device are marked not run until someone runs them.

## 跑步、翻滚与首领奖励 · Movement, paths and boss loot

白鹭主干 `e00df595`，启动包 `aa1b09424623`，压缩传输 666,214 字节。新增的 KTX2 模块包含按需创建的 Worker，Pages 保留本游戏独立的引擎路径。游戏资源、旧存档键和战斗判定时间未改。

- 355 项 Node 测试通过。跑姿检查覆盖四职业、撑地交替、腾空、撞墙停止和停帧，另以武卒逐两帧对比 30 Hz 与 60 Hz 下的脚踝位置。十章五种打法各抽取 96 个种子，比对展示的最低品质与真实掉落。
- Mac Edge 159 / Metal 通过首章通关与重载、加载失败重试、游侠多点触控、职业试战及十域征印回归。检查中英文祭坛和横竖屏切换。白鹭静态检查及浏览器验证无引擎警告。
- iPhone 15 Pro Max，iOS 27.2.1，Safari 27.2，横屏 932×320。局域网独立站点使用打包版。新档实触移动、翻滚、普攻和技能，再用两个测试存档验证 45 级未转职角色连续两次转职、重载保留职业，以及第三章九尾狐祭坛选路。已保存证据，关闭测试页并恢复竖屏。真机抽测未覆盖十章全流程。

Egret main `e00df595`, 666,214 bytes compressed. All 355 Node tests passed. Edge 159 on Mac covered the first clear, reload, resource recovery, multi-touch, trial paths and realm marks. On an iPhone 15 Pro Max with Safari 27.2, a fresh local slot covered movement, dodge and combat. Isolated test saves covered both promotions, persistence and chapter III altar choices. The test tab was closed and portrait orientation restored.

## 十域地表与海岸 · Ten realms and the coast

白鹭 7.2.6 main `8335e0d4`，生产包 `6c5cc59be10a`。与原包 `70195191aa41` 对比，压缩传输从 640,749 增至 645,596 字节。首章按岛岸和桥位在内存生成 288×288 水深图，地表无需下载新贴图。此次引擎更新中的 WebGL 运行时代码与上版相同。

- **桌面**　Apple M4 Pro 上的 Edge 159、ANGLE Metal、WebGL 2。342 项 Node 测试通过，白鹭静态检查和浏览器验证无引擎警告。首章验收到击败夔、结算和读档。按发布流程还原共享引擎，分别检查压缩包、损坏压缩包回退和源码入口。十章各对照一次普通地面、观景与首领场地，共 30 个固定机位，绘制次数和三角形数与原版一致。
- **真机**　iPhone 15 Pro Max、iOS 27.2.1、Safari 27.2。局域网加载生产包，横屏默认触屏档，视口 932×320，3D 画布 1025×352。实触进入十条猎线的首战，按章核对模型和天空。另进首章主线，切至观景检查月亮、山脊和云层。未在手机通关十章。
- **短时负载**　在首章起点按旧、新、新、旧的顺序各测 6 秒。旧版 709 帧，平均 58.64 FPS，新版 701 帧，平均 58.11 FPS。两组 p95 均为 20 ms，无超过 50 ms 的帧。未测长时发热或原生包。每轮保存证据后关闭测试页并恢复原屏幕方向。最后一次设备查询超时，重新连接后确认竖屏。

Egret 7.2.6 main `8335e0d4`, launch bundle `6c5cc59be10a`. Compressed size rose from 640,749 to 645,596 bytes. A 288×288 chart is generated in memory from island and bridge positions. The WebGL runtime matched the previous build byte for byte.

- **Desktop**　Edge 159 on macOS with ANGLE Metal and WebGL 2 passed chapter one through victory and reload. All 342 Node tests passed. Egret reported no engine warnings. The staged compressed launch, corrupt gzip fallback and source entry passed. Draw and triangle counts matched in 30 fixed views across ten realms.
- **Device**　Safari 27.2 on iOS 27.2.1, iPhone 15 Pro Max, 932×320 landscape viewport and 1025×352 world canvas. Touch controls opened the first fight of all ten hunt routes at default quality over LAN. We checked the moon, mountain silhouettes and clouds in the campaign photo mode. Full campaign completion on device remains untested.
- **Short sample**　Four six-second windows at the campaign spawn in old/new/new/old order yielded 58.64 FPS before and 58.11 FPS after, with p95 of 20 ms for both and no interval over 50 ms. Sustained heat and native performance remain unmeasured. We saved evidence, closed the test tabs and verified portrait orientation after retrying a device query.

## 白鹭 7.2.6 · Egret 7.2.6

- 333 项 Node 测试通过。Mac 上的 Edge 使用 Metal 验证了首章战斗、击败夔、结算和读档。iPhone 15 Pro Max 的 Safari 从局域网加载正式启动包，横屏入渊后以触控移动，核对了角色位置变化。手机沿用游戏自动选择的画质。
- All 333 Node tests passed. Edge on macOS with Metal covered the first chapter through Kui, victory and reload. Safari on an iPhone 15 Pro Max loaded the production bundle over LAN, entered chapter one in landscape and moved the hero using touch. The game selected its own device quality setting.

## 白鹭 7.2.5 场景专项 · Terrain comparison · 2026-12-13

Apple M4 Pro 上使用 Edge、ANGLE Metal 和 WebGL 2，对比 7.2.4 与本版。固定种子 722，画布 932 × 320，开启阴影、泛光和 FXAA。对照只绘制场景，另用完整游戏检查首章流程。

- 标题停留 45 次更新后，首章已建区域从 21 个减至 7 个，几何数组从 28,926,306 减至 15,227,364 字节。十章各自出生点停留 45 次更新后，几何数组合计从 84,476,322 减至 47,161,824 字节，减少 44.2%。按属性和索引对象去重，十章分开载入。
- 41 个机位的绘制次数和三角形数完全一致，40 帧 RGBA 逐字节相同，第四章第 8 号区域只有一个像素差一个色阶。WebGL 错误为零。渲染器 `geometryMemory.sharedVertexBytes` 最高为 322,576 字节。
- Node 333 项通过，白鹭静态检查零错误、零警告，Edge 的 `verify` 引擎警告为零。限速下正常 gzip 和故意损坏 gzip 后回退到模块两条加载路径均通过。Edge 首章实跑覆盖标题、入场、战斗、缩放、地图、行囊、击败夔和恢复存档。本轮未测手机。

In 41 terrain views, draw and triangle counts matched. One pixel differed by one level across all views. Unique geometry array bytes fell by 44.2% across ten separate spawn scenes. These measurements cover terrain storage only. Phone FPS and peak process memory remain unmeasured in this pass.

## 测量环境 · Where it was measured

- 日期 · Date: 2026-12-12
- 浏览器 · Browser: 无头 Chromium 153.0.8010.12，SwiftShader 软件渲染（没有显卡） · headless, software rendering, no GPU
- 机器 · Machine: Linux 容器 · a Linux container, darwin arm64, Node v26.7.0
- 首屏一项的限速 · Start-up throttling: 下行 10 Mbps、上行 5 Mbps、往返 40 ms，CPU 降速 ×4 · down 10 Mbps, up 5 Mbps, 40 ms round trip, CPU slowed ×4
- 帧时间是软件渲染下的数字，只说明无头环境里的情况，不代表真机 · Frame times are from software rendering and say nothing of real devices.

## 结果 · Results

| 编号 · Item | 标准 · Standard | 方式 · How | 结果 · Result | 测量 · Measured |
|---|---|---|---|---|
| T1 | 触屏走完主流程 · The whole game by touch | 真机 · device | 未运行 · not run |  |
| T2 | 触控区 ≥ 44×44 CSS px · Touch targets ≥ 44 × 44 CSS px | 自动 · automatic | 达标 · pass | 6 controls, all at least 44×44 |
| T3 | 不误触下拉刷新和双击缩放 · No pull-to-refresh or double-tap zoom | 自动 · automatic | 达标 · pass | overscroll held, touch-action none, double-tap zoom off |
| F1 | 桌面帧时间 p95 ≤ 16.7 ms · Desktop frame time p95 ≤ 16.7 ms | 自动 · automatic | 不达标 · fail | p95 1616.6 ms over 7 frames |
| F2 | 中端手机帧时间 p95 ≤ 33 ms · Mid-range phone frame time p95 ≤ 33 ms | 真机 · device | 未运行 · not run |  |
| L1 | 首屏 ≤ 3 s（10/5 Mbps、40 ms、CPU ×4） · Start-up ≤ 3 s (10/5 Mbps, 40 ms, CPU ×4) | 自动 · automatic | 不达标 · fail | 3.4 s to the first playable screen, 3.0 MB |
| O1 | 横竖屏与窗口尺寸 · Orientation and window sizes | 自动 · automatic | 达标 · pass | 1280×800, 390×844, 844×390, 768×1024 and live resizing: fits, no errors |
| I1 | 中英文全可切换，英文下无中文 · Both languages; no Chinese left in English | 自动 · automatic | 达标 · pass | html lang "en", no Chinese in page text or names |
| I2 | 画布上的字也随语言切换 · Words drawn on the canvas follow the language | 人工 · by hand | 未运行 · not run |  |
| I3 | 长英文不溢出 · Long English does not overflow | 自动 · automatic | 达标 · pass | no page text cut off at 390 px in English |
| A1 | 键盘可到达控件，焦点可见 · The keyboard reaches controls; focus shows | 自动 · automatic | 达标 · pass | Tab → "踏 入 雷 渊" (owned active descendant) |
| A1m | 只用键盘走完主流程 · The whole game by keyboard alone | 人工 · by hand | 未运行 · not run |  |
| A2 | 读屏读出主要按钮 · A screen reader names the main buttons | 自动 · automatic | 达标 · pass | 6 named controls, e.g. button "踏 入 雷 渊", button "静音", button "切换至英文" |
| A3 | 尊重 prefers-reduced-motion · prefers-reduced-motion is honoured | 自动 · automatic | 达标 · pass | the code reads prefers-reduced-motion or offers a setting |
| S1 | 存档损坏不崩溃 · A broken save does not crash | 自动 · automatic | 达标 · pass | unreadable text; started without an uncaught error (keys: shanhai.local.ch1.v1) |
| S2 | 存档版本不匹配不崩溃 · A save of another version does not crash | 自动 · automatic | 达标 · pass | a save from a newer version; started without an uncaught error (keys: shanhai.local.ch1.v1) |
| S3 | 存储不可用不崩溃 · Refused storage does not crash | 自动 · automatic | 达标 · pass | storage refused: started without an uncaught error |
| S4 | 存档出问题时提示并可重开 · A save problem is told and a fresh start offered | 人工 · by hand | 未运行 · not run |  |
| E1 | 无控制台错误 · No console errors | 自动 · automatic | 达标 · pass | 0 errors |
| E2 | 资源失败有错误界面和重试 · A failed file shows an error and a retry | 自动 · automatic | 达标 · pass | 3 files refused; no uncaught error; offers to try again |
| E3 | 切到后台再回来不出错 · Hidden and shown again without errors | 自动 · automatic | 达标 · pass | no errors; the game or the engine loop watches visibility |
| E4 | 切回后声音和计时正常 · Sound and timers right after coming back | 真机 · device | 未运行 · not run |  |

自动项不达标 · Automatic items failing: F1, L1。真机项（T1、F2、E4）和人工项（I2、A1m、S4）未运行，除非上表另有记录 · Device and by-hand items were not run unless the table says otherwise.

## 人工与真机结果 · By hand and on devices

### 主线等级与游侠触控 · Story levels and Ranger controls

2026-12-13，与 `596ac379` 的网页包对照。两个版本都用独立的本地站点和全新存档。没有读取或清除线上存档。

- iPhone 15 Pro Max，iOS 27.2.1，Edge 158，横屏视口 932 × 344。通过配对设备触控输入依次进入武卒与游侠的主线，两版各两次入场均为 1 级。未复现全新主线直接 45 级。选角页现显示各自主线等级，试玩单独标明临时 45 级。自动测试覆盖临时局资料误恢复、独立备份与合法 45 级进度。
- 使用同一组手势，旧版换手、双指缩放后接着拖动、按住摇杆等待弓手加载这三项的对应方向位移均为 0，技能仍能释放。新版三项位移分别为 +2.39、−2.63、−0.88 个世界单位。加载测试只延迟弓手模型响应，未修改角色状态。恢复后同时施放逐风，松手后角色停止。两个版本均保存触点、坐标和截图，关闭测试页，核对 Edge 标签页列表并恢复竖屏。
- 330 项 Node 测试通过。白鹭 `check` 无错误或警告。软件渲染环境第一次 `verify` 启动超时，改用 `--startup-timeout 150000` 后通过，未记录引擎警告或失败请求。桌面 Edge 通过 `origins`、`trial-roster`、`accept`、`loading` 和 `ranger-touch`。SafariDriver 未能发送独立双指输入，多指结果取自 Edge 真机。

On an iPhone 15 Pro Max in Edge, fresh Vanguard and Ranger campaigns started at level 1 in both builds. The previous build lost movement during stick handoff, after a pinch and across an enemy loading pause. The new build passed all three gestures, including casting while moving and stopping on release. The comparison used isolated local sites and paired touch input. Test tabs were closed and portrait orientation was restored. All 330 Node tests and the five desktop Edge checks passed. Egret verification passed with a longer startup timeout.

### 四境精修与加载 · Terrain, input and startup

2026-12-12，基线 `28cab1fd`。保留原有 47 个 GLB。四处材质修订涉及流波灯影、青丘殿楼倒影、昆仑玉板和云峰、钟山冰裂。逐章对照桌面 Edge Metal 的高低两档，20 组场景的绘制次数与三角形数量均未增加。针对首章同一存档的第 5070–5449 步，单独记录 HUD 三角形从 2,050,071 降至 1,487,967，绘制调用从 4,271 降至 3,952。此项未测 GPU 帧率。

- 323 项 Node 测试通过，含摇杆反向、相机反投影、选角取消、命中位置和界面环带。Edge Metal 验收标题差异为零，覆盖十章、十条猎线、观景、四职业和网络恢复。强制回收后的 JS 堆从首章 19.2 MiB 增至第十章 30.5 MiB。网页入口故障、选角中断以及旧式离线解码路径另外通过 `test/transfer.mjs`。
- 无头 Chromium 手动分块读取首个 GLB 时，六次都已收齐 2,472,420 字节，但浏览器仍报告请求中止。改为 XHR Blob 并通过进度事件更新显示，复测六次未再报错。最终包通过白鹭 `check` 和 `verify`，无引擎警告、请求失败或外部请求。
- 单独以 Edge 触屏视口 932 × 390 冷启动三次，取中位数。网页使用 10 Mbps 下行、5 Mbps 上行、40 毫秒延迟和四倍 CPU 降速。离线文件在本地正常速度打开。启动时刻为标题可操作，JS 堆只反映浏览器脚本堆，不包含全部 DOM、图片、显存和其他进程。未重新测量上方 F1、L1 的软件渲染环境。
- iPhone 15 Pro Max，iOS 27.2.1，Safari 局域网。触摸进入和切章，自动输入加速赶路及收尾，十章均完成同一存档，图鉴 40 / 40。各首领战每渲染帧走一个模拟步，采样约 4.5 秒。逐猎第五条路线击败九尾狐后选福，进入第二场验证摇杆。拇指从屏宽 18% 到 36% 再回到 27%，角色向东移动 3.00，再向西移动 4.10 个世界单位。
- 连测标题用时 1.23 秒，2,680 帧均值 59.2 FPS，4 帧超过 33.34 毫秒。此后调整备用 WebGPU 模块的构建方式以恢复原导入表，单测首章标题 1.05 秒，225 帧平均 49.7 FPS，P95 24 毫秒，最长 74 毫秒。首个模型改用浏览器原生二进制接收后，最终包首章标题 1.03 秒，264 帧平均 58.3 FPS，P95 19 毫秒，最长 67 毫秒，2 帧超过 33.34 毫秒。三次都先存证，再确认测试页已关闭、其他标签保留并恢复竖屏，未安装测试包。首章仍有个别长帧，不能依据短测推断长时表现。本轮未测 Android。

| 启动对照 / Startup | 上一版 / Previous | 本次 / Current |
|---|---:|---:|
| 网页启动 / Throttled web | 2933 ms | 2912 ms |
| 离线启动 / Local file | 772 ms | 465 ms |
| 离线启动脚本堆 / File JS heap | 117.4 MiB | 13.9 MiB |
| 压缩入口 / Gzip bytes | 660,044 | 632,484 |

| iPhone 连测 / Campaign | I | II | III | IV | V | VI | VII | VIII | IX | X |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| FPS | 58.5 | 60.0 | 60.0 | 59.9 | 60.0 | 59.7 | 57.7 | 58.7 | 58.5 | 59.0 |
| P95 ms | 19 | 20 | 20 | 21 | 22 | 23 | 23 | 24 | 25 | 24 |
| 最长 / Max ms | 64 | 20 | 22 | 21 | 26 | 34 | 31 | 31 | 30 | 34 |

The 323 tests and desktop campaign passed. Egret check and verify passed. Throttled Edge startup stayed near 2.9 seconds. Offline startup improved with on-demand model decoding. Safari cleared ten chapters and a hunt encounter and verified a touch reversal. Two subsequent chapter-one runs peaked at 74 ms and 67 ms respectively. The final build averaged 58.3 FPS in this short sample. All three runs saved evidence and confirmed tab and orientation cleanup. Longer sessions and Android remain untested.

### 角色出手与十域交锋 · Hero timing and guardian encounters

2026-12-12，基线为 `993ae4b3`。四个职业使用各自的出手时序。校验四个角色的三连与反击、横移脚距、姿态冻结及十章首领的蓄势和回稳。地表反馈复用材质，移动端的投影与鞋底接触共用一个批次。十域逐猎开场、手动变焦、伤害预警、减弱动态效果以及胜利镜头衔接均有回归测试。

- 317 项 Node 测试通过，白鹭 check 为零错误、零警告，verify 通过，未记录引擎警告。核对了三张验证图。Edge Metal 验收的标题基线差异为零。离线 HTML 在断网时能进入战斗、暂停、观景和读档。
- Edge Metal 跑完十章、十条逐猎路线、天幕缺失回退、延迟加载和失败重试。逐帧检查发现青丘月门在升镜时扫过九尾狐，修复后重测观景、前五条猎线、验收主流程和离线版。跨章强制回收的 JS 堆从第 I 章 20.0 MiB 到第 X 章峰值 31.4 MiB。内存采样与帧率分开进行。
- 相同机位下对照十章 1120 × 630 低档无 HUD 场景。每章绘制次数与基线一致，软影增加 1,320–1,680 个三角形。高低档地表单项测试中，触发绝技地表反馈前后的绘制次数、三角形数均相同。启动脚本 gzip 从 656,248 增至 660,044 字节，保留 47 个 GLB。
- iPhone 15 Pro Max，iOS 27.2.1，局域网 Safari 横屏，默认触屏档。两次均触摸进场和切章，用测试输入加速赶路与收尾。每章首领战每渲染帧推进一个模拟步，采样约 4.5 秒。两次都完成 40 个图鉴条目并从逐猎第五条猎线进入青丘，击败九尾狐后到达选福。先保存截图和时间序列，随后核对本次标签页关闭、先前页面保留、方向恢复为竖屏。未安装 App 或 Runner。
- 首轮标题可操作用时 1.63 秒，5 / 2,651 帧超过 33.34 毫秒。修正月门后的最终包标题可操作用时 1.03 秒，章节切换 0.59–1.01 秒，合计 54.5 FPS，11 / 2,472 帧超过 33.34 毫秒。两轮表现有波动，仍有个别长帧。没有测试中端 Android 和长时发热，也没有重跑上方软件渲染的 F1、L1 限速基准。

| 约 4.5 秒 / sample | I | II | III | IV | V | VI | VII | VIII | IX | X |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 首轮 / First FPS | 58.6 | 60.0 | 58.6 | 60.0 | 59.4 | 59.6 | 56.4 | 57.3 | 57.7 | 57.6 |
| 最终 / Final FPS | 48.8 | 58.9 | 57.7 | 55.7 | 59.7 | 55.8 | 51.1 | 51.9 | 52.0 | 53.2 |
| 最终 / Final P95 ms | 24 | 21 | 22 | 23 | 22 | 23 | 26 | 25 | 26 | 26 |
| 最长 / Final max ms | 75 | 25 | 78 | 29 | 33 | 27 | 36 | 38 | 33 | 37 |

All 317 Node tests, engine checks, browser acceptance and offline restore passed. The ten matched low-preset views added no draw calls. Two iPhone runs cleared the campaign and the first fight on route V with scripted combat. The final run averaged 54.5 FPS across ten short samples, with 11 of 2,472 intervals over 33.34 ms. Both runs saved evidence, closed their test tabs and restored portrait orientation. Sustained thermal performance, mid-range Android and the throttled software-renderer benchmarks above were outside this round.

### 十域异境与三域逐猎 · Ten landscapes and Threefold Hunt

2026-12-12 · Egret 7.2.2 · `50429a74` · iPhone 15 Pro Max · iOS 27.2.1 · Safari 27.2 · 932 × 320

- 302 项 Node 测试通过，白鹭 check 0 错误、0 警告。Edge Metal 以两档画质依次进入十座战场，核对观景前后的角色状态和时钟。天幕只在需要时请求一次，模拟请求失败仍可战斗。天幕占 290,366 字节、24 个三角形。压缩启动脚本由地图改造前的 627,686 字节增至 656,192 字节。游戏仍使用 47 个 GLB。离线 HTML 在断网状态验证了逐猎、观景、演武与主线读档。
- 逐猎模拟用 4 位执印者 × 4 个二转职业 × 10 条猎线 × 3 个种子，每组 480 场。及时闪避组全部通关并获金印，跳过三分之二闪避时机组通关 424 场、获金印 26 次，不闪避组通关 99 场、无金印。模拟只比较策略。组队难度和领取规则见 [COOP.md](COOP.md)，未接入多人服务器。
- Edge Metal 在 932 × 320 触屏低档下，用同一条十章路线对照。每章结算后强制垃圾回收，取十次 JS 堆读数的最大值。原 HUD 169.5 MB，单独分离小地图 85.7 MB，再共用数字字形 34.0 MB。仅计脚本堆。重新运行 `node test/continuity.mjs` 可检查当前版本。该测试不用于计时。
- 同一 iPhone 在局域网连续跑完十章，首次到可操作标题用时 1.02 秒。以武卒从新档解锁 40 个图鉴条目、三颗灵珠和 12 份镜砂。触控开局和换章，行走与战斗用自动输入，赶路和收尾加速。每章首领处取约 4.5 秒，每渲染帧推进一个 1/60 秒模拟步。换章秒数包含 SafariDriver 操作与轮询。
- 表中前后两轮使用相同场景和相同触屏画质，区别是后者接入小地图分层与数字字形。超过 33.3 毫秒的帧从 149 / 2255 变为 7 / 2600。两轮各跑一次，设备温度与截图开销未控制。不同帧率会使采样覆盖的模拟帧数不同，不代表稳定 60 FPS。
- 另一次真机逐猎实测在界面内存优化前完成。猎线三通过并获得金印，反击命中 17 次。已核对单指拉近拉远、复位、拖动、隐藏界面、暂停冻结、重试与刷新。双指由 Edge 多点输入和负编号单测覆盖。SafariDriver 真机只交付单点，原生 Runner 签名未获设备信任，未验证 iPhone 同时双指。历次运行均核对本次测试页关闭、屏幕方向恢复，临时 Runner 已按 Bundle ID 核对卸载。未测试真人全程触屏、中端安卓和长时温升。

| 章节 / Realm | 进入 s | 帧数 | FPS | P50 ms | 原 P95 ms | 新 P95 ms | 最长 ms | >33.3 ms |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 流波雷渊 | 0.58 | 209 | 46.2 | 21 | 27 | 25 | 69 | 2 |
| 鹿吴沉窟 | 0.59 | 266 | 58.7 | 17 | 22 | 19 | 75 | 2 |
| 青丘幻宫 | 0.58 | 272 | 60.0 | 17 | 22 | 20 | 23 | 0 |
| 章莪赤峡 | 0.59 | 271 | 60.0 | 17 | 28 | 21 | 25 | 0 |
| 焚天古城 | 0.57 | 272 | 60.0 | 17 | 30 | 22 | 28 | 0 |
| 崇吾天瀑 | 0.59 | 269 | 59.4 | 17 | 37 | 23 | 38 | 2 |
| 邽山骨狱 | 0.59 | 258 | 56.9 | 17 | 45 | 24 | 32 | 0 |
| 昆仑九阙 | 0.59 | 260 | 57.2 | 17 | 49 | 25 | 30 | 0 |
| 共工泽国 | 0.59 | 261 | 57.4 | 17 | 56 | 25 | 37 | 1 |
| 钟山永夜 | 0.61 | 262 | 57.6 | 17 | 68 | 25 | 31 | 0 |

Node passed 302 tests. Edge exercised all ten landscapes, the optional skyline fallback, paused controls, ten hunt routes and offline restores. Peak post-GC JS heap for ten desktop chapter clears fell from 169.5 to 34.0 MB after isolating minimap geometry and sharing a bitmap font. These are desktop heap readings only. On an iPhone, the table compares two sequential campaign runs with automated combat, accelerated travel and 4.5-second boss samples at one simulation step per rendered frame. The third hunt route earned gold on a separate run. Single-touch camera controls passed. Simultaneous pinch was tested in Edge only. The device did not trust the temporary runner, which was removed. Test tabs were closed and orientation restored.

#### 雨幕与最终包复测 · Rain and final build

- 触屏低档保留全部 38 条前景雨丝，长度、速度和透明度沿用原值。四层合并会绘制屏幕外备用雨线，同一存档两次只有 26.5、30.5 FPS，已舍弃。改用带尖尾的四边形后，在流波雷渊第 5039 步的同一存档交替短测，两次为 59.1、49.3 FPS，原圆头描边为 37.5、36.9 FPS。首章之外的战场不画这层雨丝。
- 最终启动脚本压缩后为 656,248 字节。iPhone 同一流程再跑一遍，标题可操作用时 1.09 秒，切章 0.59–0.72 秒。全部 40 个图鉴条目通过，十场共 11 / 2448 帧超过 33.3 毫秒。该次测试同样先存证再关闭本次页面、恢复竖屏。三轮差异包含设备状态与运行时波动。

| 最终复测 / Final | I | II | III | IV | V | VI | VII | VIII | IX | X |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| FPS | 48.4 | 58.9 | 57.5 | 52.9 | 59.1 | 53.4 | 49.8 | 51.0 | 50.6 | 50.3 |
| P95 ms | 25 | 21 | 21 | 24 | 21 | 24 | 26 | 26 | 26 | 27 |
| 最长 / Max ms | 70 | 27 | 76 | 34 | 27 | 35 | 31 | 39 | 41 | 50 |

The final mobile preset draws all 38 strokes as tapered quads. A four-layer experiment was slower and was discarded. The same iPhone cleared the ten chapters again. The final samples above follow the same scripted protocol. Startup and transitions were measured over a local network. The test page was closed and portrait orientation restored.

### 十域与选角的验收范围 · Ten realms and hero selection

以下是本版需要核对的项目。早期版本的测量记录单独列出。

These checks apply to the ten-realm build. Earlier measurements are recorded separately.

| 范围 · Scope | 核对内容 · What to check | 对应脚本 · Scripts |
|---|---|---|
| 选角和旧档 · Heroes and legacy saves | 取消预览、切换四人并刷新，核对原武卒存档与另外三个角色互不覆盖 · Cancel a preview, switch through four heroes and reload. Check that the original Vanguard save and three new slots stay independent. | `test/origins.test.mjs`, `test/origins.mjs` |
| 职业与试炼 · Paths and trials | 检查四职业、两次转职、16 条路线的演武与还雷试炼 · Test practice and storm medals across all 16 paths. | `test/sim-origins.test.mjs`, `test/paths.mjs`, `test/challenge.mjs`, `test/trial-roster.mjs` |
| 十域征印 · Realm Marks | 首通、重访、开终箱、重复领取与存档回退保护 · Check first clear, revisits, rewards, duplicate claims and stale writes. | `test/conquest.test.mjs`, `test/conquest.mjs` |
| 十章进度 · Campaign | 逐章开终箱并读档，核对 40 枚兽印、21 枚契片、七份山海契与章节解锁 · Save and resume through ten chapters. Check the 40 seals, 21 shards, seven pacts and chapter unlocks. | `test/realm-progress.test.mjs`, `test/realms.mjs` |
| 模型与加载 · Models and streaming | 核对资源目录与角色清单，检查首屏角色、接近加载、失败重试及换章释放 · Match model files to the roster. Check initial hero loading, proximity streaming, retries and release on chapter changes. | `test/bundle.test.mjs`, `test/creatures.test.mjs`, `test/origins.mjs` |

### 十域征印与四职业试炼 · Realm Marks and four-hero trials

2026-12-12 · Egret 7.2.2 · `50429a74`

- Node 274 项通过，白鹭 check 与 verify 均通过。引擎警告为空。首章首领卸载测试验证离场后的几何、材质和纹理已释放，迟到的异步响应不会替换当前首领。旧档没有武备时，满契片震岳契仍增加 17 点反击伤害。
- `node test/sim-storm.mjs` 使用 6 组等待时间、3 个移动方向、3 组绝技和 2 组技能时机。16 个二转职业各 108 对，仅改变是否闪避。及时闪避组胜 1,728/1,728，金印 1,582 次。不闪避组胜 258/1,728，无金印。长生圣使可以靠近身回复取得 108/108 场普通胜利，操作收益主要体现在奖章。固定脚本用于比较策略，无法估计真人胜率。
- 规则测试从新档首通十章，再逐章三重重访，获得全部 30 枚征印。镜砂从 12 增至 112，其中征印奖励 60，剩余 40 来自重复终箱与秘藏。另测重复挑战、满架、断点续玩、失败写入与存档隔离。
- Edge Metal 通过三位新角色从选角试用、演武、夺印及取消，刷新后逐人核对金印和武卒原档。征印测试用模拟获得的十章首通档初始化独立上下文，再用触控选择神域、祭坛和三重。重访第一章后镜砂 12 → 18，刷新后检查 3 枚征印。英语竖屏覆盖切章提示、取消和原旅程续玩。

All 274 Node tests and Egret checks passed. Across 1,728 paired trial simulations, timely dodges earned gold 1,582 times. No run without dodging earned gold. The Life Envoy sustained all 108 no-dodge runs. The campaign simulation earned all 30 marks, including 60 bonus glass. Edge tested previews, medals, independent saves, the first three marks and chapter changes with a legitimate ten-clear fixture.

#### 真机帧耗时 · Device frame times

iPhone 15 Pro Max · iOS 27.2.1 · Safari · 932 × 320 · 局域网 · 触屏默认画质

同机另开试炼对比原顺序和延后提交 3D，每种各 3 个约 4 秒的样本。短时平均帧率分别为 50.4 和 51.7，p95 中位数都是 23 毫秒。未见稳定的长帧改善，发布包沿用原顺序。测试页已关闭，方向已恢复。

最终构建从导航到可操作用时 1.11 秒。先试用游侠，再用武卒一份新档连续通关十章，集齐 40 枚兽印。每章首领战采样约 4.5 秒，每帧一个逻辑步。触摸负责选角、选路和切章，脚本输入负责战斗，赶路和收尾加速。每次首领采样均只保留 7 种敌方模型。先前相同地点最多 11 种。没有测量系统内存或温度。

实机选角试用游侠「星移剑客」，触摸释放绝技，自动战斗完成夺印，10 次精准反击、4 次还雷得金印。返回原武卒后完整通关十章，重访第一章三重，终箱新增三枚征印，镜砂 12 → 18。刷新后核对武卒的进度及游侠的金印。先存证，再核对本次 Safari 标签已关闭、方向已恢复竖屏。未安装原生包或 Runner。

The Ranger preview used Star Step and earned gold with 10 counters and four returned bolts. Returning to the original Vanguard, the run completed ten chapters and earned all three marks on the first realm revisit. Reload preserved the Vanguard’s marks and glass as well as the Ranger’s medal. Both Safari tests closed their isolated tabs and restored orientation. No app or Runner was installed.

| 章 · Chapter | I | II | III | IV | V | VI | VII | VIII | IX | X |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 样本帧数 · Frames | 166 | 159 | 149 | 139 | 141 | 138 | 119 | 112 | 112 | 112 |
| 均值 · FPS | 36.6 | 35.1 | 32.6 | 30.7 | 31.0 | 30.3 | 26.1 | 24.7 | 24.6 | 24.6 |
| p95 · ms | 32 | 33 | 41 | 47 | 50 | 57 | 66 | 68 | 80 | 83 |
| 最慢一帧 · Max ms | 126 | 130 | 56 | 52 | 55 | 67 | 179 | 185 | 91 | 132 |

第八章最慢一帧 185 毫秒，其中 2D 提交 131 毫秒、3D 提交 1 毫秒、存档计时为 0。提交时间可包含图形队列等待，不能据此把卡顿归因于界面绘制。第十章均值低于上一轮的 26.4 FPS。两轮试炼预热和起始状态不同，尚不能隔离具体原因。

On iPhone the final build reached the title in 1.11 seconds on the LAN. A Ranger preview preceded the ten-chapter Vanguard run. Each boss sample lasted about 4.5 seconds at one simulation step per frame. Travel and cleanup combat used accelerated input. Seven enemy models remained loaded at each boss. Frame times still rose late in the run. The separate submission-order comparison showed no p95 benefit. The build retains its original order.

### 上一版十域实测 · Previous ten-realm build

2026-12-12 · Egret 7.2.2 · `50429a74` · iPhone 15 Pro Max · Safari · 932 × 320

- 253 项 Node 测试通过。引擎 check 与 verify 通过。47 个 GLB 的路径和内容哈希均唯一。游侠、方士、巫祝各有一个图元、65 根骨骼，检查解码后的衣领最高点、下巴最低点、后脑接缝与截面。关闭纹理并绕头复核。
- Edge 实测四个职业的切换、取消、跑动、转向、普通攻击、独立存档和刷新。桌面与真机都通过十章并集齐 40 枚兽印。离线包验证新开旅程和读档。
- iPhone 局域网首次进入标题页可操作用时 1.67 秒。用触控预览三位新角色、取消后以武卒开局、换章、查阅烛阴。行走和战斗由脚本输入，赶路及收尾加速，每场首领取约 4.5 秒、每渲染帧推进 1 个模拟步的样本。此项未覆盖纯触控通关、中端机、全职业全章和持续温升。
- 后几章有明显长帧，尤其第十章 p95 为 80 毫秒。上方软件渲染 F1、L1 是早期记录，未用此次局域网结果替代。存证后核对 Safari 测试标签已关闭、竖屏已恢复，未安装临时包或 Runner。

| 章 · Chapter | I | II | III | IV | V | VI | VII | VIII | IX | X |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 样本帧数 · Frames | 192 | 199 | 203 | 161 | 160 | 144 | 136 | 138 | 131 | 120 |
| 均值 · FPS | 42.3 | 43.7 | 44.7 | 35.5 | 35.2 | 31.6 | 30.1 | 30.3 | 28.8 | 26.4 |
| p95 · ms | 27 | 29 | 28 | 39 | 44 | 51 | 61 | 66 | 74 | 80 |
| 最慢一帧 · Max ms | 85 | 95 | 30 | 95 | 47 | 127 | 72 | 123 | 81 | 86 |

All 253 Node tests and Egret checks passed. The 47 GLBs are distinct. The three rebuilt heads were reviewed with and without textures. Edge passed selection, movement, turning, attacks, reload and save isolation for all four heroes. Both desktop and iPhone finished all ten chapters and collected 40 seals. On iPhone, touch input previewed each new hero and started the Vanguard campaign. Scripted movement and combat used accelerated travel and short boss samples at one simulation step per frame. Later fights still show long frames. This run does not establish sustained performance, mid-range results or touch-only completion. The test tab was closed and portrait orientation restored.

### 早期三章版本 · Earlier three-chapter build

2026-12-12 · Egret 7.2.2 · iPhone 15 Pro Max · iOS 27.2.1 · Safari 27.2 · 932 × 320

- 本次覆盖流波雷渊、鹿吴沉窟与青丘幻宫。上方自动表格中的 SwiftShader 首屏与帧率来自首章构建，F1、L1 未通过，本次不复用为新构建成绩。
- Node 26.7.0 下 186 项通过。固定种子 722 每 90 个模拟步保存和恢复，走完三章，核对 12 枚兽印、3 颗灵珠、12 份镜砂、7 件玉佩和 25 件武备。覆盖越章存档、写盘失败、旧报价、批量拆解保护、追踪秘藏和三座幻桥。
- 白鹭 check 和 verify 通过，engineWarnings 为空。另用 12 个种子和 4 条路线从新档累积装备、升职，在同一祭坛存档分支得到 1,728 场对照。选最高可用难度、只喝药不闪避时，三章首胜分别为 48、20、6 场，各 48 场。及时闪避不用药时均为 48/48。常规驭技路线各策略均为 48/48。这些是脚本对照，不是玩家通关率。
- Edge Metal 通过启动基线和 `test/realms.mjs`。从新档经三次结算进入神域图，查看山海录，重开青丘，洗炼后剩 11 份镜砂。取消一次批量拆解，确认后重载，核对金币与装备，再取消和确认跨章。断网 HTML 从文件启动，进入图鉴、演武和主线，重载后恢复位置，网络请求为零。
- iPhone Safari 横屏实机在同一新档通过三章，打开九尾狐图鉴。SafariDriver 触摸开始、换章、返回、打开神域图及图鉴。战斗与行走用模拟输入，赶路每帧最多 24 步，首领采样每个渲染帧 1 步。下表每场约 4.5 秒，取帧间隔，不能推断长时帧率或真人操作难度。真机版本已含扩容，随后加入的舆图追踪和章节按钮文案由桌面验收覆盖。

| 首领 · Boss | 帧数 · Frames | 平均帧率 · fps | p95 · ms | 最慢一帧 · ms | 超过 33.34 ms · Frames |
|---|---:|---:|---:|---:|---:|
| 夔 · Kui | 204 | 45.0 | 26 | 74 | 2 |
| 蛊雕 · Gudiao | 212 | 46.9 | 26 | 80 | 1 |
| 九尾狐 · Nine-Tailed Fox | 211 | 46.4 | 27 | 29 | 0 |

夔与蛊雕两场最慢帧的 2D 渲染提交分别耗时 61 和 70 ms，存档耗时记录均为 0 ms。仍需区分 GPU 等待与界面绘制本身。当前保留玩家反馈的卡顿问题。证据保存在仓库外，先写入结果，再确认本次 Safari 标签页关闭，原有标签页集合未变，方向已恢复竖屏。测试未安装原生包或 Runner。

All 186 Node tests passed. Edge Metal verified the three-chapter route, optional cache tracking, inventory changes, cancellation, reload and travel. The offline build restored a local run with zero network requests. On iPhone, touch actions switched chapters and opened the Bestiary. Scripted combat advanced one simulation step per rendered frame in the sampled sections. The short measurements do not establish sustained performance. The longest frames included 61 and 70 ms in overlay submission. The underlying cause remains open. The test tab was closed and portrait orientation restored. The map tracking controls and chapter-specific title button labels were added afterward and verified on desktop. The SwiftShader table above is from an earlier build.

### 流波雷渊 · 武备与三重还雷 · Forge and Return depths

本节记录首章构建。后续章节不沿用此处的实测结论。

- Node.js 26.7.0 下 170 项通过，白鹭 7.2.2 检查无错误或警告，verify 的 engineWarnings 为空。Edge Metal 跑通源码和网页包首章、双语琢玉、三择一、锻造取消和确认、读档、武卒四条路线的演武与还雷试炼。
- 1,248 场祭坛对照中，三件赤装 +3 的 60 级角色在三重不闪避、无药时胜 0/32，及时喝药胜 20/32，精闪无药胜 32/32。新号一重不闪避、有药胜 8/8。胜场均经历完整阶段和出招。
- 另用 12 个种子和 3 套输入策略跑 1,152 条路线。新号 432/432 首次通关。70% 漏闪、低于 25 气血再延迟 0.45 秒用药的成型角色在三重首次通关 36/48。在祭坛复起时给空药角色补 1 瓶，三命内通关从 42/48 提到 45/48。旋龟驭雷路线中，45% 漏闪策略的首领战平均时长随角色成长由 33.25 秒降到 26.07 秒。各策略复用自动导航，数据不代表真人胜率。
- iPhone 15 Pro Max，Safari 横屏 932 × 320，局域网。实触连击、雷震、定向闪避、择铭、琢玉、合成和转职，自动输入完成三支线、还雷一重、演武及还雷试炼。试炼 9 次反击、3 次还雷获得金印，重载保留。SafariDriver 双指倍率为 1 → 1，单指为 1 → 1.59。存证后只关闭自建测试页，已核对标签集并恢复竖屏。此次真机未覆盖随后新增的空药补给和更高层数。
- 真机开场战斗 304 帧均值 46.4 fps、p95 25 ms，夔战 213 帧均值 38.4 fps、p95 31 ms，试炼后段峰值 84 ms。玩家仍反馈明显卡顿，需在后续内容集中验收时复核。桌面 SwiftShader 的 F1、L1 仍未通过。武卒网格无损压缩节省 411,304 字节。

The Chapter I build passed 170 Node tests, Egret checks and verification, plus Edge Metal runs for both entry points. The two deterministic studies cover 1,248 boss fights and 1,152 route simulations. They use scripted movement and fixed timing policies. On the iPhone, the first Return depth, crafting, reload and gold Storm Trial seal passed. Single-finger zoom worked. The two-contact attempt left the zoom unchanged. The test tab was closed and portrait restored. Measured combat averages ranged from 38.4 to 46.4 fps. Visible stutter remains open. The potion floor and higher depths were checked outside the phone.

### 上一版还雷试炼 · Previous Storm Trial build

2026-12-12 · Egret 7.2.2 · `50429a74` · iPhone 15 Pro Max · iOS 27.2.1 · Safari

- 首轮横屏实测长按连击、雷震、定向闪避、单指缩放和舆图。花 120 金琢玉并转职玄甲卫。自动输入走完三条支路、击败夔、开箱后重载，保留 31 级、845 金和 1 枚洗髓玉。主线 1.59 倍和演武 1 倍均观察到遮挡提示。无双武圣在四阶段无药试炼打出 9 次精准反击、3 次还雷，获得金印。刷新后印记保留，主存档内容逐字节一致。
- 初版试炼入口在 390 像素宽的自动检查中高度仅 43 像素。将逻辑热区高度从 84 调至 88 后重建。第二轮真机从 430 × 775 竖屏触控进入试炼，热区约 113 × 50 CSS 像素，选镇岳神将、转至横屏、击败夔，11 次精准反击、2 次还雷获得金印。两次均先留证再关闭本次页，核对会话标签集合和初始方向，均恢复竖屏，无临时包或 Runner。SafariDriver 双指手势未改变倍率，真机并发双指仍待验证。

The first session covered touch controls, single-finger zoom, a jade purchase, promotion and a scripted three-branch clear. The hero remained visible behind Kui at 1× and 1.59×. Peerless Sage earned gold with nine counters and three returned bolts. A reload retained the medal and the campaign record was byte-identical. After enlarging the trial entrance, the second session entered in portrait, rotated to landscape and earned gold with Stone Marshal. Both sessions preserved evidence, verified closure of the isolated tab and restored portrait. Concurrent pinch remains unverified on hardware.

| 首轮白鹭更新间隔 · First session, Egret updates | 帧数 · Samples | 平均 FPS · Mean FPS | P50 | P95 | 最大 · Max | > 33.34 ms |
|---|---:|---:|---:|---:|---:|---:|
| 登潮古岸触控 · Opening controls | 320 | 48.75 | 20 ms | 24 ms | 37 ms | 2 |
| 夔主线 · Campaign Kui | 238 | 43.08 | 23 ms | 27 ms | 33 ms | 0 |
| 无药试炼前段 · Storm Trial, early | 446 | 44.46 | 22 ms | 28 ms | 44 ms | 3 |
| 无药试炼后段 · Storm Trial, late | 619 | 41.46 | 23 ms | 30 ms | 83 ms | 14 |

主线赶路加速，首轮夔战和试炼采样每帧推进一个模拟步，未修改角色状态。第二次试炼为加速回归。白鹭混音器在战斗中运行，Worker 准备 37 段声音。两轮局域网首次导航到可操作分别用时 2.76 秒和 0.69 秒，均只请求一次武卒。没有测量中端机或长时间温升。

Travel was accelerated. The first session sampled boss fights at one simulation tick per frame. The second used accelerated input for regression. The mixer ran with 37 worker-prepared sounds. Initial LAN navigations took 2.76 s and 0.69 s, each with a single warrior request. Mid-range devices and thermal endurance remain unmeasured.

- 148 项 Node 测试通过。432 局基础路线、36 局连续成长和 432 局职业模拟全部过关，验证 33,739 次存档。另用 `node test/sim-storm.mjs` 对照 432 组相同操作参数。主动精准闪避通关 432 局，取得 413 枚金印。不闪避通关 72 局、无金印，其中 60 局使用血煞战神。结果仅适用于这组确定性输入。
- Edge Metal 在同一开场第 90 步的低档绘制从 67 次降至 48 次，高档从 75 次降至 57 次。M4 Pro 以 932 × 320、DPR 3、低档连续 153 秒跑完六场试炼，夔只请求一次。每场平均更新率约 60 Hz，P95 18.3–18.4 ms。限速启动三次对照中位数从 4.488 s 降至 3.816 s。最终自动检查见上表，F1、L1 仍未达标。

All 148 Node tests passed. The campaign suite cleared 900 runs with 33,739 checkpoint checks. In 432 paired scripted Storm Trials, precise dodges yielded 432 clears and 413 gold seals. Without dodging, 72 runs cleared, including 60 with Bloodlord. These are scripted comparisons. A 153-second Edge Metal run completed six trials with one Kui download. The median of three throttled starts fell from 4.488 to 3.816 s. The final automated F1 and L1 checks above remain open.

### 上一版武道传承 · Previous Warrior Paths build

2026-12-12 · Egret 7.2.2 · `50429a74` · iPhone 15 Pro Max · iOS 27.2.1 · Safari 27.2 · 932 × 320 CSS px

本轮使用独立 Safari 会话访问局域网中的打包版。两轮从导航到标题页可操作分别用时 1.20 秒和 0.73 秒。两次首次进入各请求一次武卒模型。游戏只保留 8 个 GLB，武道外观复用同一骨架。白鹭混音器在战斗中运行，Worker 准备了 34 段声音。

Two isolated Safari sessions reached an interactive title over the LAN in 1.20 s and 0.73 s. Each initial navigation fetched the hero once. All paths share one hero rig among the eight GLBs. The Egret mixer ran with 34 clips prepared in a worker.

- 第一轮用触控长按攻击、雷震、定向闪避、单指缩放和打开舆图。花 120 金琢玉，气血上限从 170 升至 180。第二枚雷印后转玄甲卫，通关升到 31 级，保留 845 金和 1 枚洗髓玉。试战无双武圣，施放无双乱舞并胜出，退出重载后主档一致。
- 第二轮从新档连通两次。首轮结束转玄甲卫，次轮在 41 级转不动明王。取消重选后洗髓玉仍为 1 枚，确认后扣 1 枚，换至破军侯并免费选无双武圣。53 级时按绝技，战意从 100 降至 0。通关重载保留 60 级、2,130 金和 1 枚洗髓玉。另试战镇岳神将，施放镇岳天崩后暂停退出，原档一致。

The first session covered touch controls, a 120-gold upgrade, Iron Guard and a level 31 clear. A Peerless Sage trial ended in victory and left the save unchanged after reload. A fresh second session cleared the campaign twice, chose Immovable King at level 41, cancelled and then confirmed a one-jade switch to Vanquisher and specialized in Peerless Sage for free. Whirlwind spent 100 valor at level 53. The save retained level 60, 2,130 gold and one jade on reload and after leaving a Stone Marshal trial.

| 第一轮实测 · First session | 样本帧数 · Frames | 平均 FPS · Mean FPS | P50 | P95 | 最长帧 · Max | > 33.34 ms |
|---|---:|---:|---:|---:|---:|---:|
| 登潮古岸战斗 · Opening fight | 319 | 48.45 | 20 ms | 24 ms | 41 ms | 2 |
| 夔神殿 · Kui | 246 | 43.68 | 23 ms | 27 ms | 83 ms | 1 |

战斗表记录白鹭更新间隔。路线与首领战使用自动输入，不修改角色数据。赶路时模拟加速，夔战采样时每帧推进一个模拟步。第一轮采样后调整了宽屏武道字号、重选确认和手柄退出，第二轮使用调整版。短时采样未覆盖中端机或持续发热。

Frame times measure update intervals. An input driver handled travel and encounters without editing character stats. Travel was accelerated. Kui’s sample used one simulation step per frame. The second session used the updated wide-screen typography, confirmation handling and gamepad exit. These short samples do not cover mid-range phones or sustained thermal load.

SafariDriver 只投递单一并发触点。真机单指缩放约 1.59 倍，双指缩放和重选按钮的双指同帧测试在桌面浏览器触控模拟中通过。两轮均先保存证据，再关闭游戏标签，核对标签集合与初始一致并恢复竖屏。未安装临时 App 或 Runner。

SafariDriver delivered one simultaneous contact. One-finger zoom reached 1.59×. Pinch and simultaneous retraining touches passed desktop emulation. Both sessions saved evidence, closed the game tab, verified the initial tab set and restored portrait orientation. No app or runner was installed.

四条路线的 432 局基础模拟、36 局连续成长和武卒四条转职路线的 432 局职业模拟全部通关，共验证 33,962 次读档。武卒四条转职路线的平均通关用时为 71.85 至 75.83 模拟秒。自动输入结果无法推断新玩家通关率。

The 432 baseline runs, 36 progression runs and 432 specialization runs cleared the chapter with 33,962 save checks. The four Vanguard specializations averaged 71.85–75.83 simulated seconds per clear. Scripted results cannot predict first-time player success.

## 2026-12-21 · 浏览器回归

Mac16,11 · macOS 27.2.1 · Node 24.22.3 · Edge 159.0.4402.55 无头模式（ANGLE Metal）。本轮未测物理手机。白鹭 check 无错误和警告。355 项单测和首章浏览器验收通过，verify 无引擎警告。test/relay-review.mjs 以真实模拟输入分别复现圈外出手、错过窗口和成功还雷，检查下一局提示，并留取抬手、落雷和反击三个灰阶画面。网页脚本和压缩包同步重建。
