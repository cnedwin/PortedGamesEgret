# 云上活字局 · 质量记录

## 7.6.0 · 暂停和恢复 / Pause and recovery

macOS 27.2.1，96 项 Node 测试通过，白鹭检查 0 错误，14 条测试依赖未扫描提示。使用打包入口开跑，触发真实 WebGL 上下文丢失和恢复。丢失期间场景帧数停在第 8 帧，恢复后保留暂停菜单和 0.10 秒的关卡时间，按 Escape 继续。未测手机真机。

Edge 159、Apple M4 Pro Metal 下的 42 项验收通过。7.6.0 源码与 5c479e2b 的 7.5.0 启动包各跑一次，两次卷首、首跳与基线的差异均为 0.324%、1.217%。Chromium 153 SwiftShader 的卷首差异为 0.154%，首跳时计时和提示层与基准不一致，差异 11.129%，该流程停在这一步。基线和 2% 上限均保留。两种渲染环境下白鹭 verify 均通过，没有引擎或控制台警告。

On macOS 27.2.1, all 96 Node tests passed. Engine checks reported zero errors and 14 unscanned test dependencies. A WebGL context loss on the bundled entry stopped the world at frame 8. Restoration kept the pause menu open and the run clock at 0.10 seconds until Escape resumed the run. No physical phone run.

All 42 checks passed in Edge 159 on Apple M4 Pro Metal. The 7.6.0 source entry and the 7.5.0 bundle from 5c479e2b both differed from the title and first jump references by 0.324% and 1.217%. With Chromium 153 SwiftShader, the title differed by 0.154%. The timer and help layer differed at the first jump, where the 11.129% difference stopped that run. The references and 2% threshold are unchanged. Egret verify passed in both environments with no engine or console warnings.

## 7.5.0 · 独显复查 / Hardware follow-up

提供原生菜单的读屏名称与焦点，转屏清理旧语义节点。题签失败时可用备用画面继续，也可重载。

Published accessible menu controls and removed stale nodes on rotation. Missing signs have a playable fallback and retry.

Windows · Chrome 159 · RTX 5090 Laptop · D3D11 · 2026-12-25. [复跑条件 / Conditions](../docs/EGRET-7.5.md).

- 首屏帧时间 / F1 — p95 4.3 ms over 958 frames
- 限速首屏 / L1 — 10.4 s to the first playable screen, 3.2 MB
- 本次未达标的自动项 / Failed automated checks — L1

## 7.5.0 · 2026-12-25 本地回归 / Local regression

引擎副本检查通过，Node 92/92，Windows Chrome 159 独显打开本地发布包首屏。场景验收 **GPU**，通用 verify **TIME**，自动品质 **F1,I1,A2**。本轮真机未运行。下方保留历史记录。

Engine copy checked. Local Pages startup passed on Chrome with an RTX 5090 Laptop GPU. No phone run in this pass. Earlier results follow. [结果说明 / Test key](../docs/EGRET-7.5.md).

本轮未达标的自动项，含并行软件渲染采样 / Failed automatic checks, including concurrent software-rendered samples.

- F1 桌面帧时间 p95 ≤ 16.7 ms · Desktop frame time p95 ≤ 16.7 ms — p95 33.4 ms over 206 frames
- I1 中英文全可切换，英文下无中文 · Both languages; no Chinese left in English — html lang "zh", Chinese left: 研墨开版 云上活字局
- A2 读屏读出主要按钮 · A screen reader names the main buttons — no named control in the accessibility tree

## 启动恢复 · Startup recovery (2026-12-21)

Windows Chrome 159.0.8154.108，无头模式。用本地 Pages 副本注入故障，未在反馈玩家的电脑和网络上验证。 · Headless Windows Chrome 159.0.8154.108. Faults were injected into a local Pages export. The reporting PCs and networks were not tested.

本地 Pages 副本以全新浏览器上下文冷启动，1366×768，统计至启动遮罩退出后约 700 毫秒。一次对照中 HTTP 请求从 400 降至 5，脚本从 395 降至 1（不计两次本地 blob 读取）。首次断流或断网后恢复均进入卷首。主动选择继续等待时，主包延迟约 33 秒后正常进入，只发起一次请求。两张图片持续失败仍可进入卷首。禁止创建 WebGL2 时显示图形加速提示。

Fresh 1366×768 contexts on local Pages exports were observed through roughly 700 ms after the cover closed. One paired run reduced HTTP requests from 400 to 5 and scripts from 395 to 1, excluding two local blob reads. The title appeared after a connection reset and after reconnecting. Choosing Keep waiting let a 33-second response finish with one request. Both images could fail without blocking entry. Denying WebGL2 showed a graphics diagnostic.

SwiftShader 浏览器流程 41 项通过，覆盖卷首、起跳、暂停恢复与语言切换。

The SwiftShader browser suite passed 41 checks including title, jump, pause, resume and language changes.

在仓库根目录运行 `node tools/verify-launch-recovery.mjs <site>`，参数为已准备好的本地 Pages 站点目录。可用 `CHROMIUM_PATH` 指定浏览器。 · From the repository root run `node tools/verify-launch-recovery.mjs <site>` against a prepared local Pages directory. Set `CHROMIUM_PATH` to select a browser.

## 测量环境 · Where it was measured

白鹭 `bbcaff3adf4e67ea956a3d88617ef3bff73ee1ef`，Apple M4 Pro，Microsoft Edge 159.0.4402.55，WebGL2，ANGLE Metal。无头浏览器由 Playwright 控制，读取 `?profile=1` 诊断数据。正式版默认不收集帧列表。路线脚本按每一帧看到的落点分派键盘事件，不写玩家的坐标、状态、关卡或存档。交互验收另用 Playwright 的键盘接口和可控时钟。

The desktop route harness used synthetic key events. Frame time is measured at the start of each game update. Jump latency ends when the first jumping pose is submitted for rendering. It excludes keyboard hardware, display scanout and compositor delay. Software rendering is used separately for functional checks.

## 结果 · Results

### iPhone 持续性能 · 雨霁开版

白鹭副本 `bbcaff3a` 未变。高密度触屏复用不透明建筑和树木本身的几何与顶点动画，先填充深度，再做木纹、纸面和光照运算。遮挡处能提前结束着色。这个选择增加了几何提交量，测量依据是整帧耗时。云幕不投影，建筑按方向光的范围和接收阴影的区域筛选，保留角色、回放和跑道所需的投影。活字分远近批次并复用未变的实例数据。

横屏动态仪表独立使用 2 倍采样的窄幅白鹭图层。实测更新区域为 3666 × 320，约为 4194 × 1440 原图层面积的 19.4%。触控和菜单仍在原图层。增加一个 WebGL2 上下文，申请失败、竖屏或尺寸不适配时沿用单层。未限帧，未改变分辨率、FXAA、景深、四级泛光、阴影图规格、模型或材质。

iPhone 15 Pro Max 真机，iOS 27.2.1，Safari 27.2，横屏 932 × 320，场景 1631 × 560。对照 `a820f2bc` 和 `2aa59ea2` 的本地文件。SafariDriver 点击开版，脚本发送两路触控指针事件走首关，读取游戏状态，不写位置或存档。每次从新会话开始，不在途中截屏。以开跑至结算的游戏帧间隔求平均，后半从第 32 排开始，终点在第 64 排。慢帧指间隔超过 50 ms。起跳是按下到游戏处理跳跃的时间，不包括屏幕显示延迟。

| 版本与路线 | 全程 FPS | 后半 FPS | 末 8 排 FPS | 后半帧间隔 P95 | 后半慢帧 | 起跳 P95 |
|---|---:|---:|---:|---:|---:|---:|
| 原版山路初测 | 36.68 | 26.41 | 22.74 | 52 ms | 59 / 834 | 50 ms |
| 新版山路 | 35.30 | 32.33 | 33.87 | 42 ms | 2 / 1023 | 39 ms |
| 原版山路复跑 | 24.89 | 22.48 | 22.67 | 55 ms | 99 / 710 | 53 ms |
| 新版风路 | 35.49 | 32.61 | 34.32 | 41 ms | 2 / 1018 | 38 ms |

新版山路后半四段平均为 32.26、30.95、32.02、33.87 FPS。与原版初测相比，后半提升 22.4%，最后一段提升 48.9%。从后半起每累计满一秒切分，31 个完整窗口仍有 5 个低于 30 FPS，最低 27.08 FPS。风路后半有 4 / 30 个窗口低于 30 FPS，最低 26.14 FPS。原版两次前段表现浮动较大，初测的全程平均反而高于新版。未采集芯片温度，不能断言掉帧的具体硬件原因。

两条路线均集齐九字、三印、三句，零跌落。测试完成后保存日志与结算截图、关闭测试页并恢复竖屏，检查器未发现遗留游戏页。开发中有一次驱动会话中断及两次仅诊断用例中断，已核对清理并重跑，未计入正式对照。

Apple M4 Pro 的 Edge 159.0.4402.55 以 ANGLE Metal 在 1440 × 810 跑完两路，分别为 59.97、59.98 FPS。另在 Edge 按触屏画幅比较三卷首关 394 组同镜头 3D 画面，392 组逐像素相同，两路同一时刻各 20 个像素变化，最大单通道差 4/255。该对照不含独立 HUD。单独核对触控 HUD、转屏、暂停与恢复、图层回退和释放。Node 24.22.3 的 78 项测试通过，严格检查无错误或警告。Chromium 153 SwiftShader 两张正式图像基准差异均为 0.000%。白鹭 verify 的 8 项检查均通过，无引擎警告。

On iPhone 15 Pro Max the second half of the hill route rose from 26.41 to 32.33 FPS at the same resolution and effects settings. Five of 31 one-second windows still fell below 30 FPS. Full-run averages varied with the first half. These are local Safari runs using scripted touch events.

### 跃砚集字与墨翼 · Ink wings

Node 26.7.0 的 71 项测试通过。12 关分别走山、风两路，固定步长模拟用普通输入在每条路线拾齐九个金字和三个朱印，无碰砚和落空。旧存档不会凭空获得墨翼，消耗后回到印台也不会重复获得。在白鹭的严格检查中没有错误或警告。更新卷首与第一跳基线前人工检查了画面，更新后两张在相同软件渲染环境下的差异均为 0.000%。

Edge 159.0.4402.55，1440 × 810，Apple M4 Pro，ANGLE Metal。旧版和新版沿同一条绕砚路线各跑一遍，均为 29 跳、88 颗墨珠、三枚字印。集字路线用 39 次跳跃，包括九次跃砚和一次展翼。两次均无落空、无碰砚，剩两枚墨翼，重载后下一关可选。

| 首关路线 | 平均 FPS | 帧间隔 P95 | 按跳至更新 P95 | 超过 50 ms |
|---|---:|---:|---:|---:|
| 旧版山路，绕砚 | 59.99 | 18.5 ms | 18.3 ms | 0 |
| 新版山路，绕砚 | 59.99 | 18.2 ms | 18.3 ms | 0 |
| 新版山路，集句 | 59.97 | 18.2 ms | 18.3 ms | 0 |
| 新版风路，集句 | 59.98 | 18.4 ms | 17.8 ms | 0 |

三卷配乐各长约 74、76、82 秒，按页变换起句。15 个程序合成音源在 Chromium 解码测试中约占 3 MiB。分别核对了音乐、动作音效、展翼、暂停、双静音、恢复和回卷首。Edge 实测主输出有信号，暂停和双静音时归零。未测手机外放和实体耳机。

### 触控和持续渲染 · iPhone Safari

iPhone 15 Pro Max，iOS 27.2.1，Safari 27.2，横屏 932 × 320，三维画布 1631 × 560。SafariDriver 触摸开版、左手前进和右手单跳。首轮双指操作未送达两个独立触点，复测分开执行。首次转屏时画布在视口内偏移 59 CSS 像素，现按白鹭界面画布的实际矩形和安全区映射摇杆。直推位移 4.19，横向位移 0。全程关卡用页面分派的触控指针事件，未写入游戏状态。风路和山路均跑到第 64 排结算，集齐三句、三印、展翼一次。风路在抗锯齿调整前完成。

| 山路首关，无途中截图 | 平均 FPS | 帧间隔 P95 | 帧间隔 P99 | 超过 50 ms |
|---|---:|---:|---:|---:|
| 同版玩法，4× MSAA | 23.4 | 65 ms | 71 ms | 657 / 1462 |
| FXAA 单独对照 | 35.9 | 47 ms | 54 ms | 46 / 2248 |
| 合入设备判断后，FXAA 复跑 | 26.1 | 53 ms | 59 ms | 141 / 1629 |

触控为主且设备像素比至少 1.75 时，场景改为单采样加 FXAA，细边缘可能略软。保留原像素比上限、模型、景深、四层泛光、1536 阴影贴图和独立 HUD。末次复测最后六分之一帧平均 22.7 FPS。多轮连续运行条件不同，没有采集芯片温度，不能由此断言降频原因或保证稳定 30 FPS。

Desktop results use keyboard events. On iPhone, individual WebDriver touches checked the controls and scripted touch pointers steered the full runs. The last no-capture hill run averaged 26.1 FPS. The separate FXAA comparison reached 35.9 FPS. Neither result guarantees a sustained 30 FPS.

### 活字阵精修版历史记录

本版首关有 64 次换台。35 处打通为平路，29 处留空隙。分别用两套脚本测试，一套保持原来的连续起跳节奏，另一套只跳真正断开的路。首关两侧各有一条使用方向键和跳跃就能拿满 94 颗墨珠、避过 15 个砚台的模拟路线。两条路线的三枚字印都可取。各分岔的左右墨珠共用同一个位置编号，重来和续印不会重复增加数量。

在 Edge 159.0.4402.55 的独立空存档下先走山线，再走风线。每局经过两处分岔，通关后在同一实例重开。脚本按可见平台的中心和砚台旁的开放位置行进，每局 29 跳、88 颗墨珠、三印、零跌落、零撞砚。末局后检查第二关，并故意跌落一次，回卷首重载确认保留解锁和字印。取样包含沿途截图，不含结算停留和浏览器启动。按浏览器资源计时记录，1080p 本地冷开页面至首屏有 251 个资源与文档请求，传输 3,045,861 字节，未计互联网往返延迟。两档分辨率的脚本均核对了实测时的源码摘要。提交时仅清理了两个源码文件的行尾空白。

| PC 视口 | 通关局数 | 游戏帧数 | 平均 FPS | P50 / P95 / P99 毫秒 | 最大帧毫秒 | 超 50 毫秒 | 导航至第二帧 |
|---|---:|---:|---:|---:|---:|---:|---:|
| 1440 × 810 | 2 | 7,297 | 59.94 | 16.6 / 18.5 / 19.0 | 119.5 | 1 | 657.9 ms |
| 1920 × 1080 | 5 | 18,282 | 60.00 | 16.7 / 18.4 / 18.9 | 37.4 | 0 | 651.1 ms |

1080p 连跑 304.7 秒。采样峰值为 95 个绘制批次、475,682 个三角面、10 张纹理、纹理峰值 20,299,724 字节、JavaScript 已用堆 76,296,284 字节。堆采样约每 220 毫秒一次，未强制回收，包含诊断数据和测试代码，不能推算总显存或常驻内存。145 个合成跳跃事件到姿态提交的 P50 为 16.3 毫秒，P95 为 18.0 毫秒。末两局同时有低优先级软件渲染检查。

1440 × 810 第二局第一次分岔附近出现一帧 119.5 毫秒。相邻的周期采样均为 43 个着色程序、71 份几何和 10 张纹理。1080p 相同路线第二局的最慢一帧为 19.8 毫秒。没有证据把这次异常归因于单一操作。

按相同次序在独立 1440 × 810 浏览器中复跑，关闭沿途截图。山线最大帧间隔 42 毫秒，风线 20 毫秒，两局未再出现超过 50 毫秒的帧。50 次回台保持 57 份几何、10 张纹理。窗口、文档和画布监听数在回台期间保持 37、8、2，另做 100 次 Playwright 等待后，窗口多出 13 个测试监听器。不能由此推断游戏长期没有内存增长。

在 Metal 的自动化首跳截图中，曾截到前一帧的原生教学提示。固定时钟推进过快，3D 场景和独立按需刷新的 HUD 未在同一时刻显示。让每次虚拟帧推进前留出 22 毫秒给显示循环，同一基准下连续两次硬件截图一致，软件渲染与硬件基准的卷首差异 0.164%，首跳差异 0.210%，图像容差沿用仓库默认值。白鹭 verify 的八项浏览器检查均通过，没有引擎警告。

本版通过 49 项 Node 测试。旧版 69 个存档位置全部可以恢复，其中 10 个落在岔路的存档迁移到合流台，保留计时与印记。首关 30、60、120 Hz 的比较按相同的 1/30 秒输入时间段检查全部事件和状态，逐次比对位置、墨珠、连印、计时、减速和疾行。12 关双线均在模拟中验证了存档点与跳跃。另在浏览器中单独加载三个卷的场景，返回首卷后六个固定机位的 1440 × 810 图片逐字节一致。后两卷的场景轮换检查没有通关操作。

集成证据在工作区 `outputs/skybound/polish`。查看 `index.html`、`summary.json`、`new-1440/report.json`、`new-1920/report.json` 和 `scene/cycle-check.json`。第一次本机 HTTP 测试因连接重置未进入游戏，失败记录在 `http-reset`。改用可处理多并发连接的本地静态服务后，重新从空档启动完成上述测试。

### 旧版测量记录

#### 首轮与复跑

| PC 视口 | 通关局数 | 游戏帧数 | 平均 FPS | P50 / P95 / P99 毫秒 | 超过 50 毫秒 | 导航至第二帧 |
|---|---:|---:|---:|---|---:|---:|
| 1440 × 810 | 2 | 7,166 | 59.86 | 16.7 / 18.4 / 18.8 | 1 | 647.8 ms |
| 1920 × 1080 | 6 | 21,526 | 59.99 | 16.7 / 18.4 / 18.7 | 1 | 658.9 ms |

1080p 连续游玩约 359 秒，山线和风线各三局，全部三印且无跌落。峰值采样 64 个绘制批次、319,328 个三角面、10 张纹理、纹理峰值 21,588,584 字节、JS 已用堆最高约 42.7 MB。约每隔 220 ms 采样，不能代表进程总占用。378 条合成跳跃事件到姿态提交的 P50 为 16.4 ms，P95 为 18.0 ms。

#### 残影改动后

首跑后首次换线，风线第 922 帧在两档分辨率分别耗时 306.5 和 85 ms。改为残影共享模型和毛色纹理、独立骨架并提前准备透明程序后，对应帧分别为 16.7 和 15.4 ms。每个视口单独从空档先走山线再走风线，四局全部通关，均收齐三枚字印。

| PC 视口 | 路线 | 用时 | 平均 FPS | P95 毫秒 | 最大帧毫秒 | 超过 50 毫秒 |
|---|---|---:|---:|---:|---:|---:|
| 1440 × 810 | 山 | 60.22 s | 60.00 | 18.4 | 21.6 | 0 |
| 1440 × 810 | 风 | 59.33 s | 60.00 | 18.3 | 20.3 | 0 |
| 1920 × 1080 | 山 | 60.22 s | 59.98 | 18.3 | 32.4 | 0 |
| 1920 × 1080 | 风 | 59.33 s | 60.00 | 18.3 | 19.3 | 0 |

首个分岔前后 61 份几何、9 张纹理、33 个程序，纹理字节 20,277,880。首次进入结算的界面切换仍分别测到 40.7 和 34.2 ms，单独记录。上述统计覆盖游玩帧，不计结算停留。

- 在同一页面重复 50 次重试，人物均回到初始印台。另在 768 × 432 隔离页复查，窗口、文档和画布监听器分别保持 37、8、2。全局计数回收后比最初多 7，仍需更长时间的堆分析。未观察到按 R 重载模型。
- `node --test test/*.test.mjs` 共 35 项通过。12 关两条路线的物理模拟通过。相同输入带在 30、60、120 Hz 下首关的落点、收集、分叉和完赛时间一致。另测试一次故意失足后的回台和通关。
- `node test/accept.mjs` 检查两个正式图像基准、第一跳、暂停、切换语言、保存、重试、选卷和退出。`node vendor/egret.mjs check --strict` 与 `node vendor/egret.mjs verify` 通过，后者未报告外部请求、引擎警告或浏览器错误。
- 调整结算镜头后，1440 × 810 从空档再次跑通山线 63 跳、3 印、零跌落。确认第二关可以进入，故意跌落后回到印台。回到卷首重载页面，首关三印与第二关解锁保留。
- 独立证据保存在工作区 `outputs/skybound`。首轮数据见 `world/PC.md`，重试见 `world/retry.json`，残影复跑见 `hero/ghost-comparison.json`。截图和中间模型不随运行时发布。

## 人工与真机结果 · By hand and on devices

手机证据在关闭前保存。一次 SafariDriver 会话中断，已通过设备网页检查器复核，六次测试的临时地址均无残留。末轮确认测试标签已关闭，方向恢复竖屏。未安装测试包或 Runner。未做实体手柄、真人盲玩、屏幕端到端时延和后十一关逐关真机验收。
