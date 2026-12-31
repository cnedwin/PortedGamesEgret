# 航海世家 · Quality

## 7.7.0 · 风浪、船体和海岸 / Wind, hulls and coast

白鹭 `8bf75d80`。Node 24 的 333 项测试通过，覆盖七型船、逆风跨角转向、船首浪、礁石和植被。Windows 无头 Edge 159（RTX 5090 Laptop，D3D11）运行 `node test/accept.mjs --gpu`，45 个检查点通过，覆盖出港、操帆、海战损伤、暂停、读档和海峡。未测手机实机、Safari 和 Firefox。

Egret `8bf75d80`. All 333 Node 24 tests passed, including seven hull classes, wind wraparound, bow waves, rocks and vegetation. Headless Windows Edge 159 with RTX 5090 Laptop / D3D11 passed 45 checks for sailing, trim, damage, pause, saves and the strait. No physical phone, Safari or Firefox run.

同一引擎、960×540、减弱动态效果，每个画面稳定后各取 60 个浏览器帧间隔。短样本用于发现明显回退，不代表长时间航行或移动端性能。

Same engine, 960×540, reduced motion, 60 browser frame intervals per settled view. Short samples flag obvious regressions only. They do not measure sustained or mobile performance.

| 场景 / View | 精修前 / Before p50 / p95 (ms) | 精修后 / After p50 / p95 (ms) |
| --- | --- | --- |
| 泊港 / Port | 4.2 / 4.3 | 4.2 / 4.3 |
| 自由航行 / Roam | 4.2 / 8.3 | 4.2 / 4.4 |
| 升帆 / Sail | 4.2 / 4.3 | 4.2 / 4.3 |

## 初航与重炮改装 · First sail and heavy guns (2026-12-29)

| 同条件复跑 · Paired runs | 改前 · Before | 改后 · After |
|---|---|---|
| PC 港口可操作 · Interactive harbour | 14.634 / 14.589 / 14.621 s | 12.930 / 12.964 / 13.253 s |
| PC 游戏启动脚本 · Game launch module, gzip level 6 | 541,654 B | 449,153 B |
| Fold7 松手到首次海战推进 · Release to first sea tick, median | 65.9 ms | 39.4 ms |
| Fold7 出航首帧长任务 · First tick with a long task | 2/3 | 0/3 |
| Fold7 首帧文字采样 · First-tick text samples, short / longer briefing | 13.5 / 32.5 ms | 10.9 / 15.0 ms |

- PC 用 Windows、Edge 159、RTX 5090 Laptop，1360×800。用发布工具在本机生成两版，空会话按 ABBAAB 交替跑 `30ec9765` 与 `5a452659`。响应先等 120 ms，所有请求共享每 20 ms 定时器最多 2,500 字节的队列。取港口就绪且载入层不再挡输入的时点，中位数减少 1.657 s。同场按海峡、驻位和出航，松手后首个完整帧间隔为 43/79/71 → 42/37/42 ms。引擎包同为 473,663 B。英文按钮与换弹文案定稿后游戏脚本为 449,132 B。官网旧版另测 5.81–11.60 s，不能拿公网不同批次的极值估收益。
- PC ran Edge 159 on a Windows laptop with RTX 5090 at 1360×800. Fresh contexts alternated local release builds in ABBAAB order, with a 120 ms response delay and a shared 2,500-byte budget per 20 ms timer tick. Median time to ready with input unblocked fell by 1.657 s. The first full frame interval after launch was 43/79/71 vs 42/37/42 ms. The compressed engine was unchanged at 473,663 B. Final caption edits put the game module at 449,132 B. Public network timings vary independently.
- Fold7 SM-F966U1、Android 17、Chrome 159，用同机发布副本对比 `ad877b4f` 与 `5a452659`，两者都已提前造船。各三次普通触控，另各两次 CPU 采样。文字准备未阻挡首页输入。仍有一次采样中简报出现 63 ms 长任务，普通测试有两轮在开航后约 0.3–0.4 秒出现长间隔。采到 WebGL2 纹理页分配、hasRoom 和 poll 中的 getError，未单独测得 GPU 时间。保留宿主检查。
- Fold7 SM-F966U1, Android 17 and Chrome 159. Compared local release builds before and after helm caption preparation with the same staged fleet. Three touch runs and two separate CPU profiles per build. One profiled briefing had a 63 ms task. Two ordinary runs had a gap 0.3–0.4 s into sailing. Samples included WebGL2 page allocation and error checks, not a GPU timer. All host checks remain enabled.
- 空档战胜焚潮号、击沉两舰、返港。预览不扣银，确认 410 → 385，刷新后继续用重炮。另测英文触屏布局 852×393 → 393×852 → 852×393，转帆与两侧炮键互不混淆。延迟完整曲 30 s、延迟 12 s 前奏 3.5 s，核对短曲到长曲的播放位置。未用外置麦克风测手机扬声器。
- From a fresh log, capture Ember Tide, sink two ships and return. Preview leaves the purse untouched, fitting costs 25 silver and persists after reload. Also checked English touch layout through rotation, and playback offsets with 30 s and 3.5 s delays on the full score and longer introduction. No acoustic phone recording.
- `node --test test/*.test.mjs` 322/322，`node --test ../tools/pages-tidewake.test.mjs` 4/4，`node test/accept.mjs --gpu` 44/44，`node ../tools/check-standard.mjs Tidewake --strict` 通过 / passed. `node vendor/egret.mjs verify` 通过 / passed on the helm build. `node vendor/egret.mjs check` 0 errors, 1 warning for the unscanned shared browser helper. 基准图未改 / baseline unchanged.

## 黄昏海峡 · Dusk Strait (2026-12-29)

### 操作与结算 · Input and settlement

主干 `6b3a28fc`，接入 `66b48f0a` 的手瞄、霰弹与打捞。以下都是隔离存档。PC 和手机通过浏览器输入操作角色，仅读取游戏状态。固定种子推演单独列出。

From main `6b3a28fc`, including manual aim, grapeshot and salvage from `66b48f0a`. Isolated browser sessions used controls without writing game state. Seeded rule simulations are listed separately.

| 实测 · Run | 结果 · Result |
| --- | --- |
| PC · Windows / Edge 159 / ANGLE D3D11 / RTX 5090 Laptop · 1360 × 800 | 截击首发手瞄 26.23 米，飞行预览 1.04 秒，随后使用两舷。8 轮击沉三舰，剩余 9/92，打捞一箱，96.23 秒入港，165 → 364 银。刷新验证会安、第 1 天与整份存档。First shot manually aimed at 26.23 m, then both batteries. Three ships sunk in eight salvos, one chest, 9 HP left. Arrived in Hội An in 96.23 s. Reload matched the full save. |
| PC · Rescue / Breakout | 救援 46.85 秒，314 银。雨中突围 49.63 秒，306 银。两次均选择第一项结算并核对刷新。Rescue finished in 46.85 s with 314 silver, the storm run in 49.63 s with 306. Both first-choice settlements survived reload. |
| PC · Edge touch emulation | 873 × 269 中文、852 × 393 英文两次突围，结算按钮高 44.34 / 44.39 CSS px。另看 411 × 757 竖屏任务提示。Desktop touch emulation measured both outcome choices after two full storm runs and checked the portrait banner. |
| Fold7 · SM-F966U1 / Android 17 / Chrome 159 | USB 连接 Mac，通过 Chrome 派发触摸。横屏原装截击 8 发全中，击沉三舰，成功打捞 76 银，选择结算后 165 → 328 银，刷新存档完全一致。一次转舵追击清敌 23.88 秒，另一次领航 55.22 秒。横竖屏均手瞄命中，换链弹后帆况 88% → 36%。Real device via Mac USB and browser touch events. Eight salvos hit, three enemies sunk, 76 silver recovered. Reload matched at 328 silver. The steering pursuit took 23.88 s to clear the channel versus 55.22 s with the pilot in a separate run. Manual shots landed in both orientations. Chain shot reduced rig condition from 88% to 36%. |
| Fold7 · UI | 横屏结算从 22.94 提高到 44.39 CSS px。触屏提示随输入切换，实测在 10.90 米内打捞时也不再显示 G。竖屏任务进入顶栏，敌舰无遮挡。Landscape choices grew from 22.94 to 44.39 CSS px. Touch hints include the timed salvage button. Portrait orders no longer obscure the enemy. |

### 性能 · Performance

- PC 以相同设置在泉州护航起航后 1–11.9 秒不干预。迁移前后浏览器帧时间戳间隔 P95 均为 4.3 ms，最大值 4.9 / 6.8 ms。另一次有录像的完整截击采到 22,855 个间隔，P95 4.3 ms，最大 8.4 ms。帧回调不代表显示器实呈帧率。
- Matched PC escort runs, 1–11.9 s without input, had rAF timestamp P95 of 4.3 ms both before and after, maximum 4.9 / 6.8 ms. The recorded intercept sampled 22,855 intervals with 4.3 ms P95 and 8.4 ms maximum. Browser cadence does not measure display presentation.
- PC 独立诊断轮，海峡前 24 秒，保留全部演出。按实测调用分别统计，子项包含在父项内，不能相加。另一次并发验收 GPU P95 3.49 ms，故不把不同轮次差异当成提速比例。
- Separate 24 s PC diagnostic with effects enabled. These scopes overlap. Another run with concurrent checks measured GPU P95 of 3.49 ms. Do not interpret between-run variance as a speedup.

| PC · Scope | 样本 · n | 均值 · Mean ms | P95 ms |
| --- | ---: | ---: | ---: |
| 固定步进 · Simulation | 1,434 | 0.080 | 0.2 |
| 舵帆移动 · Motion | 1,434 | 0.016 | 0.1 |
| 船体与礁 · Separation | 1,434 | 0.003 | <0.1 |
| 弹丸运动与命中 · Projectiles | 1,434 | 0.003 | <0.1 |
| 炮火特效更新 · Battery FX | 5,738 | 0.004 | <0.1 |
| 界面排版 · HUD paint | 289 | 0.179 | 0.3 |
| World3D 更新 · Update | 5,739 | 0.449 | 0.8 |
| World3D 提交 · Submit | 5,739 | 0.167 | 0.3 |
| 主场景 GPU · WebGL2 elapsed queries | 358 | 0.708 | 1.03 |

平均每回调 91.33 次绘制、0.062 次 WebGL 纹理上传调用。末次 JS 堆读数 104.6 MiB，单次读数不足以排除长时间泄漏。GPU 用 EXT_disjoint_timer_query_webgl2 每约 15 帧异步取样，剔除 disjoint，未包含浏览器合成。短函数低于浏览器计时精度时参考累计均值。

There were 91.33 draws and 0.062 GL texture upload calls per frame on average. One 104.6 MiB JS heap reading cannot establish long-term stability. Asynchronous GPU queries sampled the main 3D render about every 15 frames and excluded disjoint results and browser compositing. Short samples can round to zero.

### 固定种子 · Seeded balance

运行 `node tools/strait-drill.mjs`，加 `--json` 输出逐局数据。两种船型、两套配置下共 504 次推演。下表为新档单桅快艇，种子 1–12。每组同一位船长，战利品按首项结算，收益是含失败局的平均值。未模拟接舷决斗。近距离低速横移下，瞄原位也可能命中。另用 `test/salvo.test.mjs` 的高速横移案例检验提前量。

Run `node tools/strait-drill.mjs` with optional `--json` for individual runs. 504 simulations across two hulls and two suites. Fresh-career sloop results below use seeds 1–12, the same captain, first-choice settlement and mean proceeds across all runs. Boarding duels are excluded. Short-range targets may be hit without leading. The crossing-target test covers a faster pass.

| 策略 · Plan | 胜 · Wins | 命中 · Hits | 平均受损 · Damage taken | 胜局秒 · Win seconds | 银 · Silver |
| --- | ---: | ---: | ---: | ---: | ---: |
| 实心弹 · Solid | 11/12 | 95/95 | 52.08 | 52.80 | 82.75 |
| 开局链弹 · Chain opener | 9/12 | 105/105 | 53.17 | 45.38 | 71.25 |
| 手瞄提前量 · Manual lead | 10/12 | 94/94 | 57.08 | 53.00 | 102.50 |
| 装好就打 · Blind fire | 10/12 | 93/422 | 67.08 | 57.44 | 90.50 |
| 转向打捞 · Salvage | 11/12 | 95/95 | 52.08 | 90.44 | 146.08 |
| 不开炮 · Passive | 0/12 | — | 92.00 | — | 0 |

### Fold7 横屏 2D 叠加层 · Fold7 landscape overlay

Chrome 159，外屏 873 × 269，DPR 2.625，同一路线前 20 秒。用 `aef3345a` 在临时服务仅切换 UI 倍率，保持 1440 × 443 的 3D 画布。计时从进入海面开始，截图另跑。首次独立定位记录了 12 次完整性检查。下表另取一组有、无探针的对照，不混用两组数据。

Chrome 159, cover display, DPR 2.625. In an isolated build of `aef3345a` only the overlay ratio varied. The 3D canvas remained 1440 × 443. Each run starts at sea and spans 20 seconds with no screenshots. The initial diagnostic found 12 checks. The table compares a separate series.

| 2D 倍率 · Ratio | 画布 · Pixels | FPS | 回调间隔 P95 / 最长 · Callback ms | >50 ms | 帧缓冲检查 · Checks |
| --- | --- | ---: | --- | ---: | ---: |
| 2.0 | 3500 × 1080 | 59.34 | 29.8 / 69.5 | 5 | 9 |
| 1.5 | 2625 × 810 | 60.22 | 27.1 / 44.3 | 0 | 0 |
| 1.5 无探针 · Uninstrumented | 2625 × 810 | 60.22 | 27.3 / 37.7 | 0 | — |

横屏实拍中汉字和帆角刻度仍可辨。此处回调用实际开始时间间隔。详见 [引擎记录 3](ENGINE-NOTES.md)。这组短测未覆盖手机一整天的功耗、发热或所有屏幕。未做手机扬声器收音、Safari、Firefox 和微信内核验收。PC 通过浏览器数字输出检查中英文混音，无削波。录像为独立无声画面。

The landscape HUD labels and trim scale were legible. Callback intervals use actual start times. See [engine note 3](ENGINE-NOTES.md). These samples do not establish sustained thermal behaviour or results on other displays. No phone-speaker capture, Safari, Firefox or WeChat test. PC digital mix checks covered both languages without clipping. Video was captured separately without audio.

### 复跑 · Reproduction

- `node --test test/*.test.mjs` 302/302。 `node test/accept.mjs --gpu` 41/41，包含原港口存档、海峡临时配置、取消手瞄和暂停后弹药。Tests cover saved progress, temporary fittings, cancelling aim and ammo after resume.
- `node vendor/egret.mjs verify` 8/8，无引擎警告。 `node vendor/egret.mjs check` 无错误，仓库共用浏览器辅助脚本位于游戏扫描范围外，已通过 accept 实跑。Eight checks and no engine warnings. The shared browser helper is outside the local scanner and was exercised by the browser run.
- 从新档进入黄昏海峡，选截击及原装。打开领航，以右舷打第一艘，交替两舷，入射界再开炮。清敌后等沉船四秒，驶近至 11 米内，捞一箱，入港选第一项后刷新。用浏览器计时代码只读采集时间戳及实际回调。Start fresh, choose Intercept and standard gear, engage the pilot, fire starboard at the first ship and alternate loaded guns in arc. Wait four seconds after a sinking, close to 11 m, salvage a chest, dock and take the first choice. Reload and compare the log.

## 鼠标炮线与海上打捞 · Manual gunnery and salvage (2026-12-29)

- 基于 `6b3a28fc`。本地 macOS、Edge、WebGL2 ANGLE Metal Apple M4 Pro，以独立浏览器上下文操作。默认无头 Chromium 只提供 SwiftShader，因此硬件验收用本机 Edge。未改线上存档。
- 1280×720 长崎护航，鼠标拖动后按 Esc 取消未发炮。换霰弹后预览 25.7 m、0.87 s，松开射出五颗，敌帆 100% → 52%，船体仍为 66。切火炮弹瞄向前方，敌船体 66 → 43。另用横移速度 4.25 m/s 的模拟目标验证 32 m 外瞄原位落空、提前 5 m 命中。
- 另一航次右舷连射至 9.38 s 击沉。暂停冻结、恢复后出箱，点击驶近，逆风领航从约 25 m 进入 11 m 范围，手动打捞 76 银并移除箱子。未修改游戏状态。36,000 步过期边界、抵港差额、重复领取、夺船、换船和战败动画由 Node 验证。
- 全部 248 项 Node 测试通过，Edge `node test/accept.mjs --gpu` 37 项通过，港口与既有基线差异 1.20%。引擎 verify 8 项通过，无 engineWarnings。check 仅提示未扫描项目外的浏览器辅助脚本，已通过 accept 实跑。未在 Windows、手机真机或公开站测试本次新增玩法。

## 竖屏交战视野 · Portrait combat framing (2026-12-29)

- 公开版 `10bb2f0b`，Fold7 外屏、Android 17、Chrome 159。873×269 横屏实测马六甲护航四次受击，暂停、换舷、切船和恢复通过。411×757 竖屏实测长崎两发链弹，敌帆降至 0%。两段帧间隔 P95 均为 16.7 ms，横屏有 3 次回调间隔超过 50 ms，竖屏为 0 次。仅为短测。
- 同版 Windows Edge 实测，护航第 1–17 秒无截图采样，更新前后帧间隔 P95 均为 9.7 ms。公网冷启动有一次超过 60 秒的等待，重试至可操作约 39 秒，入口文件请求占约 28.4 秒。加载耗时与游戏内帧率分别记录。
- 真机竖屏发现船尾与帆角尺相切。后续构图调整按航向旗与帆角尺的实际间距取景，高机位复用海雾高度修正。在本地 411×757 雨战窗口重拍，并为 411×757、393×852 增加水线投影和横屏回归测试。

On release `10bb2f0b`, Galaxy Z Fold7 (Android 17, Chrome 159) verified four hits, side and ship changes and resume in landscape, plus two chain hits in portrait. Both short runs recorded 16.7 ms p95 frame intervals, with three callbacks over 50 ms in landscape and none in portrait. Edge on Windows recorded 9.7 ms p95 before and after damage effects, without screenshots during seconds 1–17. One public start exceeded 60 s. Retry took 39 s including a 28.4 s entry request. A subsequent framing adjustment clears the trim scale and corrects high-camera fog. Desktop portrait replay and waterline tests cover the new framing.

## 炮击与帆损 · Battle damage (2026-12-29)

- Windows、Edge 159、RTX 5090 Laptop。229 项单测、37 项实机浏览器检查、引擎 GPU 启动验证通过。静态检查 0 错误，1 条仓库浏览器测试辅助文件未扫描的提示。原港口基线未改。
- 新档泉州至马六甲护航，不操舵、不还击。连续五发命中后船体从 92 依次变为 74、56、38、26、8，帆况从 100% 降至 88%、76%、64%、56%、44%。正常战斗与暂停近景均实拍。另一次连续航行对照中，第 16 秒同为 26 耐久、73% 帆量，旧版 3.12 m/s，新版 2.15 m/s。实战有风与惯性，仅代表这条航线。
- 泉州至长崎护航，右舷两发链弹使敌帆从 100% 经 48% 降至 0%。保持相同风向、满帆直航 20 秒的独立规则测试，单桅快艇稳定速度约为完整时的 58.4%、20%，龟船桨力下限 48%。实心弹和重弹按实际船体伤害附带割帆，黑帆号受保护的船体不生成无效破口。
- 1360×800、393×852、873×325 三个桌面浏览器窗口以触控输入核对两舷、敌我切换、暂停和续航。未把窗口模拟计作真机。七种基础船、十二种改装分别检查帆面撕裂、修复和转帆。近处每艘受损船复用一个伤痕网格，至多 12 处。重损增加一个 32 三角形的烟火网格，24 Hz 更新。

On Windows with Edge 159 and an RTX 5090 Laptop, 229 unit tests, 37 browser checks and GPU startup verification passed. Static checks reported one unscanned external test helper and no errors. Harbour baseline unchanged. In an unsteered Malacca escort, five hits took hull from 92 to 8 and rig from 100% to 44%. A separate uninterrupted run at 16 s gave 3.12 m/s before and 2.15 m/s after at 26 hull and 73% sail set. These speeds include wind and inertia. Two chain hits on the Nagasaki escort cut enemy rig to 48% then 0%. Fixed-wind tests give 58.4% then 20% drive after settling, with a 48% oar floor for turtle ships. Desktop touch emulation at three sizes verified switching sides, nearby ships, pause and resume. Canvas tests cover seven hulls and twelve refits. Each damaged ship in range uses one mesh for up to twelve scars and one additional 32-triangle plume at 24 Hz for severe damage.

## 旋帆与海图 · Sail trim and charts (2026-12-29)

- Windows / Edge 159 / RTX 5090 Laptop。216 项单测、33 项浏览器操作和 GPU 启动检查通过。7 种船 × 5 种天气，自动旋帆与改造前的 42,000 帧航行结果一致。7 种基础船和 12 种改装进港时保持原姿态。
- 按住 J、松手锁角、K 恢复自动，三指同时转舵、收帆、旋帆，暂停后继续。1360×800、393×852、873×269、768×1024、852×393、390×750 六个浏览器窗口通过。阻塞海岸图请求时，海图先显示航线和可选港口，底图到达后保留选择。
- 仅在已核对的共享快照和导入项上缩减首屏模块。压缩包 738,101 → 473,654 字节。正常、截断、无合包三种本地发布路径均能进港、出航。上轮公开页手机测试中，3 次启动包传输耗时为 11.68、13.29、20.77 秒。体积降幅不能直接换算成首屏提速。

Windows / Edge 159 on an RTX 5090 Laptop passed 216 unit tests, 33 browser checks and the GPU smoke test. Automatic trim matched the previous sailing simulation across 42,000 frames, seven hulls and five weather patterns. Dock poses were unchanged for seven hulls and twelve refits. Six browser sizes covered keyboard trim, locking, three concurrent touch inputs and pause. Ports and routes remain available while the chart image loads. The pinned startup archive shrank from 738,101 to 473,654 bytes. Local production builds passed with a complete archive, truncation and individual modules. These desktop checks do not predict phone network timings.

- 浏览器模拟标准手柄。右摇杆轻推可微调，从右侧扫过正上方仍保持手动，回中再上推只切换一次。未测物理手柄。
- A simulated standard gamepad verified partial throw, diagonal travel and one toggle per centred upstroke. Physical controllers were not tested.

## 测量环境 · Environment

2026-12-29，macOS arm64，Apple M4 Pro，Node v26.7.0。Edge 使用 ANGLE Metal，白鹭自动核验另用无头 Chromium。浏览器在隔离上下文运行，不使用玩家存档。测试结束关闭上下文和临时服务器。

## 首航加载 · First departure

2026-12-29，官网旧版 `ac621122`，每轮采用独立浏览器上下文。以导航开始至启动遮罩放行、主菜单能点「自由远航」为准。Fold7 外屏 873×269，Android 17 / Chrome 159，三轮为 36.83、13.67、16.36 秒。PC 1600×900，Edge 159 / RTX 5090 Laptop，三轮为 7.91、7.68、5.89 秒。每轮 157 个脚本，Fold7 最后一个启动脚本与可操作相隔 0.12–0.24 秒。网络有波动，不能拿最慢一次代表平均值。

- 发布目录将游戏源码打成一个入口，引擎仍由导入表加载。官网支持完整性校验与解压的浏览器可以一次取回启动所需的共享模块，仍以原地址逐个解析。传输包失败时回到本站逐文件加载。独立源码、GitHub Pages 和节省流量模式不依赖传输包。
- 复查用 `performance.getEntriesByType('measure')` 的 `Tidewake/` 记录。水面着色程序、界面与天空准备有重叠，港口组装、场景程序准备、首帧提交另列。它们是墙钟时间，不能相加当作 GPU 执行时间。出航后继续转向至少五秒，另查逐帧间隔及新程序链接。
- 在本机暂存站（每请求额外延时 95 毫秒）用同一台 PC 对照，单独优化传输时首次出航仍需 511 毫秒，加上程序预热与分批天空后为 101 毫秒。故意截断包、禁用并行编译扩展和加载中恢复图形上下文均单独验证。无并行扩展时仍可能有较长的同步等待。

Cold navigation to the first actionable Free Sail button on production `ac621122` took 36.83/13.67/16.36 s on Fold7 and 7.91/7.68/5.89 s on PC. The game entry stays separate from the shared engine. The official mirror can deliver its verified modules together, with same-origin individual requests on failure. The browser still resolves each native module at its original URL. On a local PC stage with 95 ms added per request, the first departure took 511 ms with transport changes alone and 101 ms after prewarming. These local checks do not measure public network speed. Inspect overlapping `Tidewake/` User Timing spans separately, then steer for five seconds. They include CPU and scheduling time. Browsers without parallel shader compilation can still block during preparation.

## 首航与海图台 · Harbour and chart room

- 官网 `56a75324` 在 Fold7 三轮分别用 31.36、25.35、59.29 秒放行。三次均在 5 秒处取消仍有进度的 738,101 字节传输，接着重取 92 个模块。现在每次收到数据重置 12 秒停滞计时，总时限 60 秒。先检查压缩长度和 SHA-256，再解压。PC 本地模拟持续 9 秒的传输只取两份脚本载荷，截断包则安全切回逐文件加载。该路径只用于官网。
- PC 在 960×540、393×852、873×269 下测中文，768×1024、852×393、390×750 下测英文。靠港、贸易行、航海图、自由远航和暂停共 30 个画面，操作区均不小于 44 CSS 像素，无重叠或越界。对照旧图后重录泉州首页，保留港城视角，改用题字、海印、事务栏和两枚出发按钮。正常验收重跑 27 项通过。游戏测试 204 项和发布工具测试 117 项通过。
- All three Fold7 cold starts on `56a75324` discarded the ongoing engine transfer after five seconds. A rolling 12 s stall timer and a 60 s deadline now bound the compressed download. Its length and SHA-256 are checked before inflation. A nine-second local transfer stayed on the packed path. A truncated payload fell back to verified modules.
- On the PC, 30 views across six sizes passed the 44 CSS px, bounds and overlap checks. The reviewed Quanzhou baseline reflects the new brush title, seal, actions and lower rail over the same harbour. The regular GPU run passed 27 checks, alongside 204 game tests and 117 publishing tests. These viewport checks are independent of phone measurements.

## 泉州街市与 28 港复测 · Market streets and 28 ports

2026-12-29 · 美术对照 a3e5d60b → 90c48d29，港口触控另行复测。以上一轮港城为对照，早期记录保留在下方。 / Compared with the preceding city build. The subsequent touch pass is recorded separately.

- PC · Windows、Edge 159、ANGLE D3D11、RTX 5090 Laptop、1600×900、DPR 1。28 港定点检查码头近景和全景。泉州、会安、哈瓦那、里斯本、檀香山各测船边、全景、码头，每处 480 帧，每版 7,200 帧。下表的帧间隔是浏览器回调，切港计时为直接切换时的首帧引擎更新，包含建模，不代表 GPU 呈现时间或逐港驾船。
- Inspected both camera heights at 28 ports. Measured berth, panorama and quayside at five ports, 480 samples per view per build. Timings describe browser callbacks and the engine update on a forced port change. Neither measures GPU presentation.

| 指标 · Metric | 旧版 · Before | 新版 · After |
| --- | ---: | ---: |
| 稳态帧间隔 P95 · Steady rAF P95 | 4.3 ms | 4.3 ms |
| 3D 平均绘制次数 · Mean draws per frame | 38.11 | 41.44 |
| 25 次切港首帧更新中位数 · Median first update | 33.7 ms | 22.0 ms |
| 切港首帧更新 P95 · First update P95 | 40.6 ms | 32.1 ms |
| 切港首帧更新最长 · Longest first update | 42.3 ms | 37.1 ms |

- 每港静态建筑、植被仍各一个网格，最大 33,698 个三角形、主网格 62,658 顶点。另一个动态网格收纳当港行人，泉州 2,780 个三角形，最高每秒更新 30 次，离港即停。新增工艺图集 92,138 字节，不增加独立材质。 / The static quay and foliage retain two meshes. A single additional mesh animates the local street crew at up to 30 Hz and sleeps at sea. The 92,138-byte sheet reuses the quay material.
- Fold7 · Galaxy Z Fold7 SM-F966U1，Android 17、Chrome 159。Mac USB 连接，独立访客会话。官网旧版 5 段和本地候选版 14 段泉州短测，首次 ADB 导航超时后重连。新版英文竖屏和中文横屏分别实触，停泊、全景、近景、左移、返回全景、返船、自由远航各约 5.5 秒，60.32–60.69 FPS，P95 16.7 ms，无超过 50 ms 的采样。两张材质均到达，挑夫脚步、倒影与视角切换可见。 / After reconnecting, the device completed seven short segments per orientation at Quanzhou, with both textures present and moving porters. The old public build and candidate used different networks, so load times are not compared.
- 港口首页 · 在 852×393 下，自由远航点击高度由 33.48 增至 44.39 CSS px。短屏将海上势力移入底栏。Fold7 首次横屏复测发现观港宽度只有 42.41 CSS px，增加了随屏宽扩展的侧栏和工具栏下的超矮屏用例。Edge 在 320×568、393×852、640×360、852×393、873×325、873×269、768×1024、960×540、1600×900 上切换中英文，每种均检查首页点击区，最短边至少 44 CSS px，无相交或越界。 / The short layout puts Fleets in the footer, with a side rail when the browser toolbar leaves very little height. All home targets passed both languages across nine desktop viewport sizes. The desktop touch path reached Open sea after changing camera height and returning aboard.
- 最终触控版 414a3751 在同一台 Fold7 保留浏览器工具栏复测，873×269 横屏观港为 92.80×44.39，竖屏 84.88×44.86。两种方向首页各 14 个控件均达标，无交叠，均可切近景、返船和出航。该结论限于港口，航海 HUD 仍有小按钮。 / The final Fold7 pass covered both orientations with browser chrome visible. All 14 home controls met 44 px, with no overlap. Some sailing HUD targets remain smaller.
- 本轮 Node 200 项、Edge 硬件浏览器验收 27 项通过。截图差异 2.30% 来自街市、门窗和倒影，另一次 4.65% 来自首页按钮加高和重排。两次均先检查图像和差异图，再更新同一张港口基线。保持原 2% 阈值，最终独立复跑差异 0.00%。白鹭 check 零错误，保留一条未扫描仓库级验收辅助模块的提示。默认 SwiftShader 在输入截图处超过 30 秒，改用 Edge 的硬件渲染运行原 verifyGame 的 8 项检查。 / All 200 Node tests and 27 browser checks passed. The reviewed artwork and touch layout changes were recorded at the original tolerance. The software capture timed out. The same eight verification checks ran with hardware rendering.
- 未覆盖其余 27 港手机逐港航行、长时间热稳定、实体手柄、Safari、Firefox。 / No phone voyage through every port, sustained thermal test, physical gamepad, Safari or Firefox run.

## 港城纵深与近海细节 · Port districts and sea encounters

2026-12-29 · Windows，Node 24.24.0，Edge 159 无头，WebGL2 ANGLE D3D11，RTX 5090 Laptop。比较基准为 `91db1b5be`。使用独立浏览器数据，未连接手机。

- 28 港分别检查船边和全景，测试相机直接选港。全景和码头近景各有三个机位。货物、船员、航线及时间规则不变。场景模型测试覆盖横纵取景、90 米可见性范围，以及距港口原点 48 米以远的三段街区。每段至少十个五米宽的区块有建筑立面。这里统计的是立面覆盖范围，不能据此推算房屋数。
- 每港仍用一个建筑网格和一个植被网格。引擎材质共用一张新增的 93,128 字节立面图。28 港中单港最大三角形数从 27,426 到 33,618，主网格最大 62,498 顶点。只对换港构建计时，复用材质，每港预热一次后测七次，取各港中位数的中位数，7.61 → 11.40 毫秒。泊船时不会逐帧重建城市。
- `node --test test/*.test.mjs` 194 项通过。含鲸群、海豚、海上发现、岛上调查范围、港口、航线与存档。特写使用指定遭遇、时刻和镜头，不能推算自然遇见频率。
- `node test/accept.mjs --gpu` 27 项通过。首次旧图差异 6.23%，已并排检查泉州后排屋顶与灯笼、门楼和水面，以及跨系统字形差异。保留船位和菜单布局，更新一张港口基线，最后一轮差异 0.15%，阈值仍为 2%。在 1600×900 用鼠标、393×852 和 852×393 用浏览器模拟触摸打开观港、切换高度、左移、返船再出海。两种触屏尺寸下，观港入口及观港内的按钮均至少 44 CSS 像素。
- `node vendor/egret.mjs check` 0 错误，1 项提示为未扫描共用的浏览器辅助模块。默认 `verify` 的 SwiftShader 在输入后截屏等待超过 30 秒，未完成。使用同一工具导出的 `verifyGame`，通过浏览器启动参数改用 Edge 原生显卡，8 项通过，`engineWarnings` 为空。未测手机真机、实体手柄、Safari、Firefox 和长时航行。

On Windows, all 194 Node tests and 27 Edge GPU acceptance checks passed. The 28-port review uses fixed camera stops. The local geometry benchmark times construction on changing ports, not frames. Peak geometry rose from 27,426 to 33,618 triangles for one port with the same two mesh submissions. The median build time went from 7.61 to 11.40 ms. The reviewed harbour baseline differs by 0.15% on the last run. Mouse and emulated touch reached open sailing after a change of view. The default software renderer timed out capturing an input screenshot. All eight engine checks passed with the hardware Edge launcher. No phone, physical gamepad, Safari, Firefox or endurance run was included.

## 自由远航与交互 · Open sea and controls

2026-12-29，以 `3c6833cb` 为短航线基线。保留旧航道逻辑供快捷航线使用，以下时长以游戏内时间计。

| 核对内容 | 结果 |
| --- | --- |
| 固定步长 | 188 项规则、模型与界面测试通过。包括横向驶出旧边界、逆风绕岛、改港保留同一艘船和战利品、多港收据去重、误触保护与临时资源回收。 |
| 27 个泉州出发方向 | 初始快艇，探险委托，目的港领航，60 Hz。21 条在 168–357 秒抵达，另 6 条先遇海盗，统计在首次接敌处截止。泉州至马六甲快捷航线 35.05 秒，远航 212.2 秒。 |
| 桌面浏览器 | Edge 实际按键及点击验收 25 项通过。独立远航从泉州到马六甲未修改船位，213.2 秒时停在距金标 9.97 米处。等待后仍可掌舵，点击入港并回信才完成结算。其余三种岛礁、换港后靠岸、巡逻船迎战的近景另以定位夹具核对。 |
| 界面 | 中文竖屏 375 × 812 与英文横屏 1280 × 720 逐一打开 14 个界面，检查按钮交叠及越界。覆盖市场、选航、船坞、驻舱、伙伴、船长、航海志、势力、环球志、远征和远航操作。 |
| Fold7 | SM-F966U1，Android 17，Chrome 159，访客会话，本地打包资源，411 × 757 CSS 像素。抛锚、转舵、筛选船只、招呼、改港、二次确认劫掠、舷炮、领航石拱、调查、撤回通过。航行 3.405 秒 206 帧，交战 4.604 秒 278 帧，两段 rAF 间隔 P95 均为 16.7 ms。 |
| 收尾与限制 | 部分调试连接在导航前断开，重连后按临时页 ID 核对消失并复测。最后一次访客会话和端口映射已清除，3 个原页面和方向不变。真机为短测，未覆盖整段远洋热负载、iOS 或实体手柄。 |

The default sloop reached the Melaka anchorage in about 213 seconds in Edge, with a manual docking order still required. Mobile frame counts are short foreground samples on one Android device. Six of the 27 simulated departures encountered a pirate before arrival. These are encounter times, not completed passages.

## 28 港实景与观港 · Waterfronts

2026-12-29，以 `3664c2de` 为对照。下方环球志、首发版数据保留供查阅。

| 检查 | 本地结果 |
| --- | --- |
| 画面 | 同一艘未改装快艇，保留菜单，用 Edge 分别渲染 28 张 960 × 540 和 28 张 390 × 844 画面。测试画廊仅在临时会话中切换当前港口。另测宝船、英文窄屏和观港左右切换。 |
| 辨识 | 开发过程中遮去港名并打乱横屏截图。独立 AI 评审在给出候选名单后匹配 28/28，标出 8 张主要依赖排除法。由此再调整福船、灯塔岸墙、炮台、吊架、山脊和取景。该观察不能代表玩家的无提示辨识率。 |
| 网格 | 单港码头仍为一份建筑网格与一份植被网格。主网格最高 49,882 顶点。原四港的码头及植被合计从 120,339 降到 73,436 个三角形。没有新增运行时图片、模型文件或引擎副本。 |
| 传输 | 同一套 esbuild、ES2022、minify、单一 ESM 入口，含引擎的本地测量包 gzip 从 624,107 到 658,584 字节。线上 Pages 拆包、缓存和 HTTP 传输量另计。 |
| 回归 | Node 161 项通过，含 378 对港口的水线与天际线、横竖屏取景和资源释放。Edge Metal 完成基线、触发观港左右边界、按键返船、存档、海战等验收。白鹭 verify 通过，engineWarnings 为空。静态检查 0 错误，仍提示未扫描仓库级浏览器测试辅助文件。 |
| Galaxy Z Fold7 | Android 17、Chrome 159，独立访客会话，411 × 757 CSS，画布 678 × 1250。开发构建本地 USB 短测，泉州、阿姆斯特丹、瓦尔帕莱索观港和护航、航行、上岸各采样 2.8–5.4 秒，帧计数约 60 FPS，帧间隔 P95 为 16.7 ms。未覆盖持续发热或全部港口的真机性能。 |
| 复测与收尾 | 英文首页首次有按钮压标题，已移动按钮。一次 USB 调试中断，重连核对临时页已移除后，以 gzip 传输重测，泉州首页与观港通过。测试结束确认独立会话消失、原 3 个页面保留、方向不变、返回桌面，端口转发与本地服务关闭。未在 iPhone 上运行。 |

## 环球志 · World expansion

2026-12-29，基于四港版 `a3339c69`。下文保留首发版的历史基线，以下为本次扩展结果。

| 范围 | 验证与限制 |
| --- | --- |
| 规则与数据 | `node --test test/*.test.mjs` 159 项通过。含 12 航区、24 组双语回信、船厂与向导、全港货价、万日商团推演、旧剧情回归。用四港版的第 5 航次马六甲存档单独验证 v5 → v6，保留 1244 银、货物、帆装、成长与行情。 |
| 航路 | [地理核查](ROUTES.md)覆盖 48 条双向线的 469 个线段，跨日期变更线 5 条。初始空载船以通商自动领航从第 0 航次分别推演 756 组有向航程，全部进港，耗时为模拟时间 24.3–76.2 秒。未遍历每个天气种子或载重。 |
| 上岸和画面 | 24 个新港 × 8 位同行 × 8 个起潮状态，共 1536 组步行、调查和开箱。隔离 Edge 画廊隐藏 HUD，检查新港横屏和竖屏各 24 个视角。新码头与近岸顶点峰值分别为 56857、123897，旧港为 58820、137018。 |
| Edge 与白鹭 | `node test/accept.mjs --gpu` 18 项通过，更新入口基线后复查差异 0.00%。另跑泉州至檀香山、招募、购货、重载。引擎 verify 8 项通过，engineWarnings 为空。check 的 1 项提示是外部浏览器辅助脚本未被扫描，已独立运行。 |
| 资源 | 世界海图与人物卡分开请求，合计约 0.92 MiB，首次进入泉州港无需这两张图。细粒度航线搜索最多保留 8 条，三维港景按区域更换。 |
| Galaxy Z Fold7 | Android 17、Chrome 159，411 × 757 CSS，画布 678 × 1250。开发中本地分资源构建，USB 传输到就绪 1089 ms。港口、北太平洋护航、马尼拉探险航行与上岸分别采样 4.2、5.4、5.4、4.2 秒，游戏帧计数约 60.5、60.4、59.9、60.5 FPS。四段浏览器帧间隔 P95 均为 16.7 ms。首次单文件 USB 测试连接中断，复连核对 3 个原标签、无游戏页或转发。复测后关闭游客会话，核对 3 个原标签未变，转发移除并返回桌面。 |
| 未覆盖 | 未测 iPhone Safari（设备锁定）、长时发热或全航程真机帧率。上述采样不等同于线上冷启动、屏幕实际呈现帧率或长时间游戏表现。 |

## 四港首发基线 · Original four-port release

### 规则、剧情与浏览器 · Play checks

| 检查 | 范围 | 结果 |
| --- | --- | --- |
| 游戏测试 | `node --test test/*.test.mjs` | 136 项通过，含四港六条双向航道、八位船长成长、两卷剧情、四级旧档迁移、双结局、载重和帆装、贸易、交战及发现 |
| 世界推演 | 商团经济、外交、编队、战损、海盗、货仓、读档 | 一万日模拟通过。另以泉州、长崎、会安、马六甲、泉州的次序逐港存取，四次重载后时间累计 47 天，悬赏不重付 |
| 终战对照 | Node 使用实际航行、调查、结算和存档规则。八位船长各以六种顺序完成三外港再回泉州，增购双桅船与福禄特 | 调整前仅开领航 48/48 取胜。调整后仅开领航 0/48 取胜，主动开炮破甲再领航 48/48 取胜 |
| 单舰终战 | 八位船长各测试不操作、炮击、接舷 | 不操作均败且可重试，主动两种均通关并重载。另在 Edge 用终战前存档分别实操击沉、接舷 |
| 引擎 | `node vendor/egret.mjs check` 与 `notes --check` | 0 错误。静态检查有 1 条 incomplete-check，原因是浏览器验收脚本依赖仓库级工具，已独立执行。两项几何问题见 ENGINE-NOTES.md |
| Edge 960 × 540 | `node test/accept.mjs --gpu` | 14 项通过。港口基线差异 0.00%，涵盖选船长、帆装、采购、驻舱、海盗、键盘、暂停、重载等 |
| Edge 1280 × 720 | 泉州至马六甲贸易实操 | 签约、购轻燕帆、装一件青瓷。预估 5.03 m/s，实装上限 5.0254 m/s。三次借风成功，金帆与 30.52 秒纪录、商团交易及战报重载一致 |
| Edge 触摸模拟 390 × 844 | 选择阿玛妮，勘察后登岛调查三处，返航再收集两次随机发现 | 珊瑚旧仓和红日浮桥各记录一次，马六甲潮印、实践和图鉴重载一致 |
| Edge 单文件 | 直接打开独立离线 HTML | 无 HTTP 资源请求，进入船员志、个人修习、船坞、护航，在泉州往长崎途中击沉海盗后返回 |
| 白鹭 verify | 无头 Chromium 自动启动、输入和音频检查 | 8 项通过，引擎和控制台警告均为空。软件渲染空闲和输入帧回调分别 13.9、9.0 FPS。截图仍在港口，航行由上列独立浏览器流程覆盖 |

### 安卓真机 · Android device

Galaxy Z Fold7 (SM-F966U1)，Android 17、Chrome 159，竖屏外屏。通过 USB 本地服务加载同源代码打包的独立 HTML。CSS 视区 411 × 757，画布 678 × 1250。导航至游戏就绪 1048 ms，包含本地传输，不代表公网冷启动。测量的是游戏帧计数与浏览器回调间隔，显示屏实际呈现帧数没有独立测量。

| 采样场景 | 时长 | 约 FPS | 帧间隔 P95 |
| --- | ---: | ---: | ---: |
| 港口 | 4.20 s | 60.7 | 16.7 ms |
| 船员近景 | 2.51 s | 60.5 | 16.7 ms |
| 断桅盟海战 | 5.60 s | 60.5 | 16.7 ms |
| 探险航行 | 5.30 s | 60.4 | 16.7 ms |
| 登岛 | 4.20 s | 60.5 | 16.6 ms |

首次验证期间 ADB 重连导致页面导航超时。复连核对仅余原有三页、无本次游戏页或转发。重跑通过后已保存各场景截图和原始采样，关闭游客页、核对原三页未变，清除本次双向端口转发，回到桌面。未更改屏幕方向。

### 未覆盖 · Limits

本轮 iPhone 锁定，未运行 Safari 真机。未测原生安装包、实体手柄、长时发热、功耗、峰值内存或弱网。手机数据为短样本。完整剧情与多轮平衡结果来自规则模拟和浏览器分段实操，未在手机上从新档全程打到两种结局。

## 黄昏海峡实战复测 · Boarding and settlement

2026-12-29。新档选截击与接舷配置。先让飞鲨帆况降至 48%，在约 24.6 米下令追击，进 13 米抛钩，斩击键保持到夺船后约 320 毫秒。另一路先击沉飞鲨，夺焚潮号，再击沉护卫，返港选择公开潮表。两条路线均在刷新后核对账本。未改战斗状态或存档。
Fresh saves, Intercept and grapnels. Tear Kitefin's sails to 48%, pursue from about 24.6 m, grapple inside 13 m and hold the cut through the return to sea for about 320 ms. On the second route, sink Kitefin, board Ember Tide, sink the escort, dock and publish the tide table. Reload to check both balances. Gameplay inputs only.

| 实测项目 · Measured | 改前 · Before | 改后 · After |
| --- | ---: | ---: |
| PC 出击 · Departure | 137.4 ms | 82.7 ms |
| PC 首登飞鲨 · First boarding | 1384.0 ms | 14.8 ms |
| PC 夺船返海 · Back to sea | 11.4 ms | 11.3 ms |
| PC 接舷前后舷炮次数 · Salvos across boarding | 1 → 2 | 1 → 1 |
| Fold7 出击松手至海战 · Release to sea | 168.0 ms | 112.3 ms |
| Fold7 抛钩松手至甲板 · Release to deck | 92.2 ms | 27.1 ms |

- PC 为 Windows、Edge 159、RTX 5090 Laptop、1360×800，比较官网 f8f4367c 与本地 9590f1bd 的飞鲨实战。表内取跨场景相邻动画回调的实时时差，计时轮未截图、未开 CPU 采样。独立采样轮发现首次登船主要等待着色程序链接。两次追击都在约 4.6 秒登船，返港存档均为 342 银。
- Fold7 为 Android 17、Chrome 159、真机触摸事件。比较 99929a89 与 9590f1bd 的本地旗舰路线，按松手至新场景首个回调计，非屏幕实际呈现时间。该机没有并行编译扩展。新版甲板出现后仍测到一次 57.5 ms 间隔，返海间隔从 29.7 ms 变为 49.7 ms。另一次诊断中首次甲板后的 WebGL2 getError 调用耗时 34.8 ms，未观察到接舷或返海同步链接。数据为单次实测，不能代替长期帧率或跨设备比较。
- 旗舰路线新档 165 + 航费 55 + 拖航 90 + 委托 68 + 选项 32 = 410 银。未选的另一项预告 +213 银。PC 中英两段各 12 秒实战内录未削波。手机只检查游戏数字混音和输出路由，未进行独立麦克风外放收音。

PC measurements are consecutive callback wall times on the Kitefin route, without screenshots or profiling. A separate trace identified first-use program linking. The Fold7 comparison uses touch release to first callback on the flagship route, not display latency. No parallel shader extension was exposed. A 57.5 ms interval remained after deck entry. Return to sea measured 29.7 vs 49.7 ms. A separate trace recorded 34.8 ms inside getError after boarding, without links at either transition. This includes any driver waits. Single runs, not sustained benchmarks. Publishing the tide table credited 245 silver, leaving 410 after reload. Neither 12-second PC language recording clipped. Phone audio checks cover the game mix and output route only, without an external microphone.

### 海战配乐首响 · First battle music

Fold7 官网 bff6674a 的一次冷启动中，出航约 10.77 秒后才转入海战配乐。将 M4A 索引前置，581,245 字节音频负载不变，简报时用引擎打开流，打开失败时回到完整解码。港口仍然不请求此曲。PC Edge 159 仅对 strait.m4a 设置 120 ms 延迟和 65,000 B/s 下载上限。开始数字录音后立即进简报、出航、瞄准、交替开炮、暂停并继续。以录音起点为准，流式播放的 playing 事件在 0.72 秒，下载历时 9.22 秒。禁用媒体元素后走完整解码，声源在 9.32 秒启动。两段 12 秒录音均有口令、炮声、海浪和配乐，未削波。浏览器事件不等于扬声器实际出声时间。

One cold Fold7 run on bff6674a switched to the battle score 10.77 s after departure. The briefing opens an indexed M4A stream with full decode on open failure. All 581,245 bytes of audio payload are unchanged. On Edge 159, throttle only strait.m4a to 65,000 B/s with 120 ms latency. Start recording immediately before opening the briefing, sail, aim, alternate guns, pause and resume. The playing event arrived at 0.72 s despite a 9.22 s transfer. Disabling the media element forced full decode and buffer start at 9.32 s. Both 12 s digital mixes included crew, guns, sea and score with no clipped samples. Browser timings exclude speaker latency.

### 慢网登船 · Boarding with delayed textures

官网 e34cd676 的一次 PC 登船回调间隔为 1245.9 ms。Fold7 公网两次实战的配乐首段分别等了约 20 和 7 秒。用同一台 PC、同一路线仅将 complexion.jpg 延迟 21 秒，旧版登船回调间隔 1272.5 ms，其中三次同步程序检查共 1161.6 ms。用常驻小图提前准备甲板后，同一检查降至 13.5 ms，未出现超过 25 ms 的同步程序检查。数字为单次回调间隔，不代表持续帧率。大图仍通过原引擎加载并原位替换，近景鉴赏等待原图。首句中英口令、首炮与两张小图增加约 94.6 KB 源文件体积，开局只解码所选语言。更换音频或人脸图集后用 FFmpeg 与 node tools/boarding-levels.mjs 更新这批资源。

One public PC boarding interval reached 1245.9 ms. On two public Fold7 runs the score took about 20 and 7 seconds to start. Delaying only complexion.jpg by 21 seconds on PC reproduced a 1272.5 ms callback interval with 1161.6 ms in three synchronous program checks. Preparing the deck against resident textures brought the interval to 13.5 ms with no such check over 25 ms. Single runs on the same flagship route. The engine replaces texture pixels without changing materials. Character studies still require the full atlas. Resident first calls, the gun and two small atlas levels add about 94.6 KB of source. Only the current language is decoded. Regenerate via node tools/boarding-levels.mjs with FFmpeg.

### 网络断流复测 · Gaps in media delivery

301ec912 的 Fold7 公开页录音中，首炮之前已有口令，画面约 60 FPS，但流式配乐从 4.36 秒到 10.38 秒等待数据。54d52e35 把原曲前 12 秒单独缓存，开声音时在港口着色程序准备期间异步取 149,701 字节，不加入启动脚本、不等它开始游戏。完整乐曲仍在简报启动下载。沿用白鹭混音时钟，完整解码后按片段当前位置交接，重叠淡化 120 ms。首段先到就能循环，完整曲先到就直接播放。极端慢网两份资源都没到仍有首响延迟。原素材更新后用 node tools/boarding-levels.mjs 重新生成并复跑测试。

Fold7 recording on 301ec912 showed a 4.36–10.38 s stall while the game ran near 60 FPS. An optional 149,701-byte copy of the first twelve seconds was requested asynchronously in 54d52e35 during harbour shader preparation with audio enabled. The full score is requested in the briefing. The first available buffer can play without waiting for the other. The opening can loop until the complete track crossfades at the current playback position over 120 ms. Playback can still start late if neither file arrives. Throttling the full song to 65,000 B/s plus 120 ms in Edge delivered it in 9.24 s. Playback began at 0.58 s of the recording, switching at 9.23 s to the 8.65 s position in the full recording. No clipping or reset was heard.

### 破帆到登舰的首响 · First phrase and deck sounds

54d52e35 在 Fold7 公网冷启动的一局里，出航后 14.55 秒才听见战斗配乐，刀剑声素材比决斗结束迟了约 3.35 秒。现将同一段 12 秒原始音频和刀剑声随开场口令打包。开声音进入简报时按需解码，完整乐曲仍独立加载。相对上版，开场音频模块单独 gzip 增加 160,293 字节，静音访问也要传输。取消两次独立请求。Edge 将整曲延迟 30 秒，口令和配乐在同一音频时刻开始，甲板阶段采集到 7 次刀剑播放，首段和刀剑均无独立网络请求。另一次限速复测在 8.68 秒位置接入整曲。

On one public Fold7 run of 54d52e35 the score started 14.55 s after casting off. Blade audio arrived about 3.35 s after the duel ended. The original 12-second phrase and blade are now bundled with the first orders and decoded on demand with sound enabled. This adds 160,293 bytes to the individually gzipped cue module even when muted, removing two independent requests. With the full score delayed 30 s in Edge, the first order and music started together and seven blade playback events fired on deck. A separate throttled run joined the full score at 8.68 s.

### 黄昏海峡 · Cold start and combat frame probe

- **公网 · Public origin.** Fold7 SM-F966U1、Android 17、Chrome 159 外屏，官网新会话。曾记录的 11.179 s 约为文档连接和响应 4.831 s、脚本请求开始前 0.416 s、入口和引擎并行 4.868 s、余下初始化 1.064 s。旧版 101b473d 复跑 6.26 / 8.38 s。These are elapsed critical-path intervals. Response time includes DNS, TCP and TLS. Parallel fetches are counted once.
- **传输对照 · Controlled delivery.** PC Edge，1360×800，冷缓存，两版交错各 3 轮，入口与包延后 120 ms 后共享每 20 ms 补 2500 字节的限速器，系统调度会拉长间隔。旧版 13.410 / 12.875 / 12.853 s，压缩候选版 11.048 / 11.116 / 11.115 s。Two startup responses together went from 931,000 to 791,563 bytes in this sample. Compare medians only within this test. Static hosting without negotiated Brotli retains the gzip pack. Check both representations with `node --test tools/pages-tidewake.test.mjs` from the repository root.
- **帧归因 · Trace.** 原始 50.5 ms 只记录了帧间隔。相近进度复现 49.4 ms，叠加层 1002×1005 页分 16 次写入，随后 getError 耗时 26.5 ms，同窗口未见三维纹理上传。Fold7 did not expose GPU timer queries. CPU-side check time can include driver synchronization and scheduling. It does not establish pure GPU execution time.
- **同机对照 · Same PC.** Windows Edge / RTX 5090 Laptop，黄昏海峡选择第三炮位、立即出航、切领航，前 4.1 s 无截图。原版与修订版 HUD 的 texStorage2D 调用 58 → 20，文字页峰值 16 → 5，getError 计时累计约 93 → 42–48 ms，帧间隔 p95 4.4 → 4.3 ms。Separate non-blocking timer samples around rendering callbacks gave overlay p95 2.27 → 1.91 ms and 3D p95 3.45 → 3.92 ms. These ranges include gaps between commands. No claim of faster 3D rendering.
- **画面与航程 · Parity.** `node test/portraits.mjs --gpu` 核对两张 1774×887 原图和 8 名船员裁片像素。PC 实战接舷夺船、回港领 245 银、余额 410，整备后读档 385。The full voyage peaked at eight active atlas pages. `node test/accept.mjs --gpu` passed 45 checks. No changes to combat timing, save data, source images or reference screenshots.
- **手机复核 · Fold7.** 0cef9157 中文局夺船结算后 410 银，图集最多 9 页，未达到 16 页重排线。Settlement and port transitions still had 69.7 and 92.5 ms intervals, respectively. These transitions are outside the first-gun sample and remain under investigation.
- **码头复用 · Quay reuse.** 模拟同一会安港从黄昏恢复日光，PC Node 连测七次，单次 ocean.update 中位数 10.0 → 0.4 ms。测量只覆盖场景 CPU 更新。The regression in test/strait-fleet.test.mjs checks identity across lighting changes and replacement when travelling to a different port. No browser presentation or GPU timing is included in this microbenchmark.
