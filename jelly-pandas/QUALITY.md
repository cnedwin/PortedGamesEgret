# 品质验收 · Quality — Jelly Pandas · 果冻熊猫

## 7.5.0 · 果冻造型与踏灯飞跃 / Lantern leap

本机 Mac，120 项 Node 测试通过。逐套检查八款造型和压扁、回弹表现，保留单只 12,000 面上限。新造型改变镜头与抬爪姿势，核看选角候选图后仅更新该张参考图。Edge 159 Metal 重新验收，选角差异 0.37%，结算 0.44%。启动脚本 gzip 比 9535e467 增加 2,490 字节，无新增贴图下载。

[定向踏灯](test/lantern-leap-browser.mjs)在键盘、触控模拟和手柄模拟下均完成一次下砸、定向飞跃和空中接灯。加速规则模拟的[追灯赛](test/lantern-browser.mjs)完成 180 秒、胜利结算并重新开始。WebGL2 和 WebGPU 入口均完成选角和移动。未测手机真机、实体手柄或持续帧率。

All 120 Node tests passed. The new pose and framing were reviewed before replacing only the character selection baseline. Edge Metal passed selection, play and results. The browser checks cover a keyboard, simulated touch and gamepad, an accelerated 180-second victory and a clean restart. No physical phone, hardware controller or sustained frame-rate measurement in this pass.

## 7.5.0 · 独显复查 / Hardware follow-up

合并启动模块。异步排版提交时复核同伴人数与角色选择。角色选择修复后的功能验证和下方修复前的性能采样分开。

Bundled startup modules and synchronized squad choices at menu commit. The timing sample predates the selection fix.

Windows · Chrome 159 · RTX 5090 Laptop · D3D11 · 2026-12-25. [复跑条件 / Conditions](../docs/EGRET-7.5.md).

- 首屏帧时间 / F1 — p95 4.3 ms over 960 frames
- 限速首屏 / L1 — 6.5 s to the first playable screen, 2.8 MB
- 本次未达标的自动项 / Failed automated checks — L1

## 7.5.0 · 2026-12-25 本地回归 / Local regression

引擎副本检查通过，Node 104/104，Windows Chrome 159 独显打开本地发布包首屏。场景验收 **PASS**，通用 verify **TIME**，自动品质 **F1,L1**。本轮真机未运行。下方保留历史记录。

Engine copy checked. Local Pages startup passed on Chrome with an RTX 5090 Laptop GPU. No phone run in this pass. Earlier results follow. [结果说明 / Test key](../docs/EGRET-7.5.md).

全队倒下时不再提示救援。结算检查等到界面恢复原视口并有实际渲染帧后才读图。 / A defeated team no longer sees a rescue prompt. Result capture waits for the restored viewport and overlay frame.

本轮未达标的自动项，含并行软件渲染采样 / Failed automatic checks, including concurrent software-rendered samples.

- F1 桌面帧时间 p95 ≤ 16.7 ms · Desktop frame time p95 ≤ 16.7 ms — p95 66.8 ms over 70 frames
- L1 首屏 ≤ 3 s（10/5 Mbps、40 ms、CPU ×4） · Start-up ≤ 3 s (10/5 Mbps, 40 ms, CPU ×4) — 10.6 s to the first playable screen, 4.1 MB

## 追灯赛第三波实测 · Lantern Run on iPhone

设备为 iPhone 15 Pro Max，iOS 27.2.1，Safari 27.2 横屏。合并前的本地候选版完成 180 秒触控对局，平均每秒更新 34.71 次，最后一分钟为 28.99 次。前一版在另一次触控对局中分别为 39.53 和 32.92 次。两局操作不同。固定路线回放第 154 至 166 秒时，候选版为 30.42 次，两次对照为 31.89 和 28.39 次。本轮无法确认真机提速或全程稳定 30 FPS。

以上记录的是游戏更新频率。Mac Edge 159 / Metal 下跟随和变焦镜头共比对 720 帧 3D 画面摘要和 20 对整屏截图，均一致。保留原分辨率、阴影、反射、粒子和物理步频。引擎改动见 [Egret #886](https://github.com/cnedwin/Egret_rebuild/pull/886)。

On iPhone 15 Pro Max with iOS 27.2.1 and Safari 27.2 in landscape, the local pre-merge build completed a 180-second touch run at 34.71 world updates/s and 28.99 in the final minute. A different touch run on the prior local build measured 39.53 and 32.92. In a fixed replay from 154 to 166 seconds the candidate measured 30.42 against two controls at 31.89 and 28.39. These results establish neither a device speedup nor sustained 30 FPS. On Mac Edge 159 with Metal all 720 scene frame hashes and 20 full-screen screenshot pairs matched across follow and zoom views.

## 持续负载与触控长帧复核

在已还原引擎的游戏目录运行 `node test/lantern-wave.mjs --sustained`。保持种子、路线、选卡和 1/30 秒的模拟步长不变，从第 88 秒恢复渲染，记录后半程 2,700 次更新，并分别汇总最后一分钟、最后 30 秒和第 154 至 166 秒。省略参数仍执行原来的 360 次更新短测。用 `JELLY_GAME_DIR` 指定另一套游戏目录。在同一浏览器上对照时，先核对长测双方的 `stateSHA256` 和短测与长测重合区间的 `surge.stateSHA256`。摘要包含场上敌数、分数、击破数和飞行道具数。模拟步长固定，报告的 Hz 来自实测更新时间间隔，不能据此推算 GPU 耗时。

在短测或持续回放命令中加入 `--hud` 可单独核查原生界面的绘制开销。持续回放使用 `node test/lantern-wave.mjs --sustained --hud`。诊断缓存只能保存 2,048 个样本，因此持续回放统计最后一分钟，短测统计第 154 至 166 秒。以窗口内首次游戏更新为起点，末次更新为截止点，统计其间界面回调的绘制用时、超过 20 毫秒的次数、重建顶点总数和单次重建至少 6,500 个顶点的次数。后者可帮助定位受击暗角等大型图形重新出现时的开销。界面按需刷新，回调次数可能与游戏更新数不同。采样本身也有开销，比较时须确保两组使用同一诊断设置。

加上 `--hud` 后，`thirdWave` 会按同一帧的编号匹配游戏更新与主场景绘制，单独列出第 154 至 166 秒共 360 次更新的平均用时。规则处理已包含物理求解，不能重复相加。模型同步、镜像更新和主场景提交分别统计。提交时间可能包括驱动等待，不能据此推算 GPU 耗时或屏幕帧率。

在支持 WebGL2 的桌面浏览器运行 `node test/lantern-wave.mjs --gpu` 可查看第三波的阴影、场景着色、后处理和水面镜像等分项。可以加 `--sustained --hud` 进行连续回放。只测游戏原有绘制，保留各项实际绘制次数和查询状态。镜像耗时按整个窗口的 360 帧分摊。设备不支持计时或某项查询不完整时，该项平均值为 `null`。计时会影响指令调度，应另跑一轮不带诊断的基准，不要把分项加总换算为手机帧率。

复核可见性时，固定输入分别检查正常跟随、旋转与拉远镜头。对照主画面、镜像和阴影，尤其检查屏幕边缘的糖果、投影和离岛。超宽屏、过大视场角或自定义投影保留原有糖果绘制范围。按相同模拟时刻比较画面，另行核对敌人数量、物理步数、得分与状态摘要。

画质回归应覆盖连续受击、暗角消失后再受击、选卡后回到战斗和提示快速轮换。切换语言与提示颜色后核查新内容，检查同一战况下的界面和三维画布。交替测试两个版本，保留单轮结果与超时分布。界面耗时下降时，仍需单独验证整局与高压时段的更新率。

iPhone SafariDriver 的连续拖动使用按下后立即移动的动作序列，保留移动时长和到达目的地后的按住时间。把等待放在按下与首次移动之间可能阻塞动画回调。在 iPhone 15 Pro Max、iOS 27.2.1 的空白页面上，仅启用指针捕获和动画计时，插入 80 毫秒等待的 24 次手势均出现超过 80 毫秒的间隔，取消等待的 16 次手势最长为 45 毫秒。上一版游戏在相同设备上调整脚本后，完整局超过 80 毫秒的间隔从 154 次降至 2 次。这个差值不能计作游戏提速。以前使用该动作序列的完整对局数据只作为历史记录。

复测时同时保存事件产生时间、回调时间和相邻世界更新间隔。计入游戏时段内的长帧，另行标明截屏和菜单时点。各版本全局实战的敌群规模与输入会发生变化，应另做同路线持续负载对照。保存证据后，关闭测试标签页并恢复设备方向。

## 第三波糖果潮性能复核

基线为 `75bace28`，候选为本轮地形碰撞、地标剔除和原生界面优化。两组都使用白鹭 7.2.6 的 `ae9cdef4`，保留原有高画质、镜像更新间隔、物理步长、糖果数量和连弹窗口。新增地形索引及静态地标索引副本共约 690 KiB。重开时复用静态岛屿，每一局仍有自己的刚体和事件队列。

### 固定战况

iPhone 15 Pro Max、iOS 27.2.1、Safari 27.2，竖屏转横屏，视口 932 × 320，3D 画布 1398 × 480。以种子 7 单人进入追灯赛，沿灯串移动，遇到首领优先追击，按固定优先级选牌。用游戏规则预演至 150 秒，然后每次画面更新推进 1/30 秒。记录第 154 至 166 秒的 360 次更新，采样期间不截屏。对照顺序为原版、候选、候选、原版，每次都有 720 个物理子步，平均 91.06 个敌人。逐步比对游戏时间、敌人数、物理子步数、得分、击败数和投射物数量，四次记录一致。

| 同机采集顺序 | 更新频率 | 间隔 P95 | 超过 50 ms | 每次更新内的物理时间均值 |
| --- | ---: | ---: | ---: | ---: |
| 原版 1 | 27.54 Hz | 43 ms | 4 / 360 | 8.82 ms |
| 候选 1 | 30.08 Hz | 41 ms | 2 / 360 | 7.27 ms |
| 候选 2 | 29.45 Hz | 40 ms | 2 / 360 | 7.11 ms |
| 原版 2 | 26.69 Hz | 45 ms | 4 / 360 | 8.81 ms |

两次合并按实际经过时间计算，27.11 → 29.76 Hz，提升约 9.8%。两次候选中的较低值为 29.45 Hz，尚未稳定达到 30 Hz。该指标描述游戏更新间隔，未测量屏幕实际呈现帧率。另用平均 53 个敌人的场景核查转屏，横屏直启为 32.82 Hz，旋转后为 32.24 Hz，保留 WebKit 的原生稳定输出策略。

### 桌面复查

从游戏目录运行 `node test/lantern-wave.mjs`，用 `JELLY_GAME_DIR` 指向还原了引擎的其他版本进行比较，必要时用 `CHROMIUM_PATH` 指定硬件加速浏览器。先核对相同浏览器与机器上的 `stateSHA256`，再比较时序。不同平台数值路径可能不同。Mac Edge 159 Metal 上原版和候选每次均采集 360 步，平均 92.49 个敌人，两次状态摘要一致，更新频率均约 60 Hz。独立对照地标剔除时，128 对主画面和 128 对水面镜像的像素一致。82 个敌人的横屏场景按原有隔帧反射频率统计，每帧各阶段提交三角形均值从 836,230 降到 758,211。

`node --test test/*.test.mjs` 通过 95 项，`test/accept.mjs` 通过 169 项，`test/visual-accept.mjs` 通过 40 项。持续摇杆、追灯和音乐音效浏览器验收也通过。

### iPhone 正常时钟与真实触控整局

SafariDriver 按系统触控操作，按日常游戏时钟从开始到 180 秒结算。排除选牌暂停，保留自动化和截图开销。平均更新频率 30.61 Hz，前三个一分钟区间依次为 36.99、29.07、25.86 Hz。全局间隔 P95 为 46 ms，最后一分钟 51 ms，超过 50 ms 的间隔全局 212 / 5916 次。第 154 至 166 秒平均有 91.04 个敌人，实测 21.43 Hz，P95 为 73 ms。与固定战况相比，这一局经历了前两分钟的持续运行，输入、装备、相机位置和物理子步数并未固定。后段仍有明显的优化空间。

高画质下点亮 34 串灯、踏鼓 33 次、击败 1431 个敌人并击败首领，等级 21、得分 42610，另在经典模式完成真实触摸三连弹。一次转屏对照在创建会话时连接失败，尚未打开测试页，重连后通过。已保存证据、关闭每次测试的专用页面、核对无残留并恢复设备原方向。本轮没有安装临时游戏或 Runner。

## 彩虹连弹与追灯赛 · Rebounds and Lantern Run

白鹭 7.2.6，引擎提交 `ae9cdef4`。本次保留经典生存，并将追灯赛通关条件调整为完成至少五串灯且存活 180 秒。12 串获银星，25 串获金星。以下数据均来自本地测试。
This local build uses Egret 7.2.6. Lantern Run requires five strings and 180 seconds of survival. Silver and gold require 12 and 25 strings respectively.

### 真机整局 · Full runs on iPhone

iPhone 15 Pro Max，iOS 27.2.1，Safari 27.2。单人青竹，种子 7，默认高画质。通过局域网加载，在竖屏打开后转为 932 × 320 横屏。Safari 自动化从实际摇杆、动作键和选牌控件输入，检查了触摸事件类型和可信标记。四局均使用正常游戏时钟，无加速或角色状态写入。

| 本轮阶段 | 整局更新频率 | 前 60 秒 | 中间 60 秒 | 最后 60 秒 | 整局间隔 P95 | 最后 60 秒 P95 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 修复选牌触控后 | 32.57 Hz | 42.11 Hz | 30.51 Hz | 25.34 Hz | 47 ms | 53 ms |
| 增加视锥剔除后 | 31.94 Hz | 42.93 Hz | 29.05 Hz | 24.29 Hz | 51 ms | 61 ms |
| 界面分层与拖尾修复后 | 27.15 Hz | 33.72 Hz | 26.28 Hz | 21.72 Hz | 56 ms | 81 ms |
| 最终版，硬件采样与界面刷新优化 | 26.42 Hz | 32.40 Hz | 25.76 Hz | 21.33 Hz | 58 ms | 78 ms |

统计战斗期间逐帧回调的增量与经过时间，排除选牌暂停，保留自动化和截屏开销。该指标反映游戏更新频率。显示器实际呈现帧率没有单独测量。路线、升级和敌人密度存在差异，每阶段只跑了一局，不能据此判定某一次改动的独立收益。末段仍有长帧。

- 最终版完成 35 串，踏鼓 34 次，击败 1657 颗糖果，等级 22，得分 45810。击败布丁男爵。触摸控制有效，结算后返回标题，确认手账更新。另用经典模式的真实触摸输入完成三连弹。留存证据后关闭测试标签并恢复原方向，独立复查无残留测试页面。
- 首轮曾因摇杆尚占用触点而打不开原生选牌页。修复后通过 `node test/held-stick-browser.mjs`，复核了按住摇杆、进入原生选牌、松手和重新移动。单独的加速诊断第一次超出驱动等待时间，已关闭页面并延长诊断等待后重测。
- 后程专项通过游戏规则加速到 145 秒，再在实际时间采样，独立于四次完整通关。对比装备栏分层前后的原生 2D 实际提交帧，各取 256 帧。批次数中位数 35 → 19，平均界面绘制时间 8.06 → 7.93 ms。再单独启用 `webgl2Sampling: hardware` 后，284 次实际提交的平均绘制耗时为 4.37 ms。包含跳帧在内，界面更新平均用时从 1.30 升到 4.08 ms。各次敌群和装备不同，不能把绘制耗时的下降视为整帧的节省。最终版将方向指针、体力条与受伤晕影的纯视觉更新和语义树发布分开，交互控件和数值保持原更新路径。

- Safari 旋转观察。竖屏 430 × 775 转为 932 × 320 后，3D 画布变为 1398 × 480，原生 2D 输出画布保持 842 × 1520。白鹭 7.2.6 的 BrowserGame 对 WebKit 选择稳定输出尺寸，WebGL2Host 会按新帧尺寸重置内部绘制目标。触控命中与布局均通过，横屏文字清晰度仍值得与直接横屏启动作对照。

### 回归与启动 · Regression and startup

- 单元测试 88 项。覆盖 20、30、60 Hz 形变、落地提前松手与连弹、印章结算、花草剔除和拖尾池。修复前顺序发射到第 41 发丢失拖尾，修复后连续 60 发复用同一条，并保留仍在淡出的拖尾。
- Edge 159 / Metal，`test/accept.mjs` 169 项，`test/visual-accept.mjs` 40 项。浏览器规则回放中薄荷在 914.65 秒获胜。追灯赛专项验证胜利、重开和分组纪录。320 × 180、480 × 270、568 × 320、375 × 667 的英文启动复查无报错。白鹭自带 `node vendor/egret.mjs verify` 通过。Chromium 音频专项通过，iOS 触觉反馈未验证。
- 桌面高画质 1920 × 1080，受控时钟按键触发，按实时顶点和着色器参数复算青竹姿势。首次蓄跳离地时为站立高度的 132.9%，第一次触地采样为 68.4%。连续三次反弹后出现彩虹。此实验只检查造型与输入。
- 真机局域网首次观察到标题可用约 4.03 秒，包含轮询延迟。另用桌面 Edge 模拟 844 × 390 触屏，DPR 2、下行 10 Mbps、上行 5 Mbps、延时 40 ms、CPU 四倍减速，禁缓存、本地无压缩，每版三次。与工作区基线 `902007b3` 比较，可用时间中位数 7.188 → 7.110 秒，Resource Timing 记录的子资源传输量 5,444,710 → 5,588,290 字节。未测试线上 CDN 冷加载。
- 手机整局仅覆盖追灯赛。经典生存的完整流程通过电脑端回放验证，手机仅测开局和连弹。中端安卓、物理手柄和长时间连续多局仍待专项评估。

## 2026-12-16 竹湾灯会 · Bamboo Bay

本轮使用白鹭 7.2.6（引擎提交 `ae9cdef4`）。原有经典生存保留，新增追灯赛、可按压的标题预览、分段回弹、岛屿和角色美术、动态音乐。下方旧版记录供追溯。
This edition keeps Survival and adds Lantern Run, a squeezable preview, delayed ear motion and a new island score. Earlier checks below refer to previous builds.

| 验证范围 | 方法与实测结果 |
| --- | --- |
| 游戏逻辑和模型 | `node --test test/*.test.mjs` 共 71 项通过。八只熊猫分别覆盖高低档和 20、30、60 Hz。检查横向扩张、离地、落地、耳朵延迟和复原。另对青竹复算顶点，防止角色动作和引擎速度变化重复施力。 |
| 形变复查 | Mac M4 Pro，Edge 159.0.4402.55，Metal，1920 × 1080。经典生存实景，每 16 ms 推进一帧，两档各 172 帧。按世界矩阵和白鹭 Jelly3D 着色器参数计算 6,759 个顶点的高度。高档蓄力、起跳、接地、回弹各为常态 55.9%、133.7%、55.2%、112.9%，低档对应 55.9%、133.6%、55.2%、112.9%。受控时钟只用于检查动作。 |
| 玩法 | `node test/lantern-browser.mjs` 用真实按键和点击测试首串、选牌、结算、纪录、重开和切回经典。中段用原规则加速推进，无血量或时间直写。不同输入时刻分别覆盖胜负，完整胜局 180 秒、13 次狂欢。 |
| 浏览器 | Edge 159 通过 CHROMIUM_PATH 选择 Metal 硬件模式，原版 `node test/accept.mjs` 169 项通过，含原生控件、键鼠、触摸模拟、旋转、升级与资源失败重试。`node test/visual-accept.mjs` 40 项通过。WebGPU 另查标题、换角和角色外观。 |
| 声音 | Chromium 153.0.8010.12，`node test/audio-browser.mjs`，48 kHz 实时压力测试，静音后活动声源归零，恢复播放通过。12 种音色缓存合计 1,112,640 字节 PCM。 |
| 真机 | iPhone 15 Pro Max，iOS 27.2.1，Safari 27.2。430 × 775 竖屏切换到 932 × 320 横屏。按压预览、首串五连、蓄跳和下砸、翻滚、选牌、暂停继续、薄荷经典开局与转回竖屏均通过。实战蓄跳和下砸高度约 56.5% 至 136.3%，最后回到 100.8%。选牌打断过一次自动翻滚，按实际弹层先选牌再翻滚后复测通过。保存证据后按窗口句柄关闭专用标签，检查器确认没有残留测试网址，方向已恢复。 |
| 性能 | Mac Edge Metal 高档 1280 × 720，种子 7，经典生存推进到第 285 秒，240 帧中游戏回调间隔 p50 为 16.7 ms、p95 为 18.4 ms。iPhone 两个约 5 秒的连续战斗片段，追灯和经典分别每秒更新 51.66、57.02 次。选牌暂停窗口单列，未用来估算战斗帧率。未作手机整局或中端机持续帧率承诺。 |
| 限制 | 通用软件渲染检查 16 项中 14 项通过，F1 的 p95 为 50.1 ms（81 帧），L1 在 10/5 Mbps、40 ms 延迟和 4 倍 CPU 降速下首次可玩耗时 21.3 秒（3.3 MB），均未达到目标。无头 Chromium 壳缺少鼠标锁定，Edge 软件渲染的连续验收末尾曾超时，独立运行段落渲染器故障用例约 2.8 秒出现重载提示。 |

Desktop and real-device tests are separate. The browser route advances the long middle section with the original simulation. Phone coverage is limited to the opening and mode changes. Recorded frame intervals measure callbacks rather than compositor output.

## 历史通用检查 · Earlier checks

按 [QUALITY-CHECKLIST.md](../docs/QUALITY-CHECKLIST.md) 验收。自动项由 `node tools/quality.mjs jelly-pandas` 测量并写入本文件；人工和真机项没有跑过的写「未运行」。

Checked against QUALITY-CHECKLIST.md. The automatic items were measured by `node tools/quality.mjs jelly-pandas`, which writes
this file; items by hand or on a device are marked not run until someone runs them.

## 测量环境 · Where it was measured

- 日期 · Date: 2026-11-28
- 浏览器 · Browser: 无头 Chromium 157.0.8103.6，SwiftShader 软件渲染（没有显卡） · headless, software rendering, no GPU
- 机器 · Machine: Linux 容器 · a Linux container, win32 x64, Node v26.7.0
- 首屏一项的限速 · Start-up throttling: 下行 10 Mbps、上行 5 Mbps、往返 40 ms，CPU 降速 ×4 · down 10 Mbps, up 5 Mbps, 40 ms round trip, CPU slowed ×4
- 帧时间是软件渲染下的数字，只说明无头环境里的情况，不代表真机 · Frame times are from software rendering and say nothing of real devices.

## 结果 · Results

| 编号 · Item | 标准 · Standard | 方式 · How | 结果 · Result | 测量 · Measured |
|---|---|---|---|---|
| T1 | 触屏走完主流程 · The whole game by touch | 真机 · device | 未运行 · not run |  |
| T2 | 触控区 ≥ 44×44 CSS px · Touch targets ≥ 44 × 44 CSS px | 自动 · automatic | 达标 · pass | 15 controls, all at least 44×44 |
| T3 | 不误触下拉刷新和双击缩放 · No pull-to-refresh or double-tap zoom | 自动 · automatic | 达标 · pass | overscroll held, touch-action none, double-tap zoom off |
| F1 | 桌面帧时间 p95 ≤ 16.7 ms · Desktop frame time p95 ≤ 16.7 ms | 自动 · automatic | 不达标 · fail | p95 320.8 ms over 27 frames |
| F2 | 中端手机帧时间 p95 ≤ 33 ms · Mid-range phone frame time p95 ≤ 33 ms | 真机 · device | 未运行 · not run |  |
| L1 | 首屏 ≤ 3 s（10/5 Mbps、40 ms、CPU ×4） · Start-up ≤ 3 s (10/5 Mbps, 40 ms, CPU ×4) | 自动 · automatic | 不达标 · fail | 10.4 s to the first playable screen, 3.2 MB |
| O1 | 横竖屏与窗口尺寸 · Orientation and window sizes | 自动 · automatic | 达标 · pass | 1280×800, 390×844, 844×390, 768×1024 and live resizing: fits, no errors |
| I1 | 中英文全可切换，英文下无中文 · Both languages; no Chinese left in English | 自动 · automatic | 达标 · pass | html lang "en", no Chinese in page text or names |
| I2 | 画布上的字也随语言切换 · Words drawn on the canvas follow the language | 人工 · by hand | 未运行 · not run |  |
| I3 | 长英文不溢出 · Long English does not overflow | 自动 · automatic | 达标 · pass | no page text cut off at 390 px in English |
| A1 | 键盘可到达控件，焦点可见 · The keyboard reaches controls; focus shows | 自动 · automatic | 达标 · pass | Tab → "果冻熊猫游戏界面" (outline) |
| A1m | 只用键盘走完主流程 · The whole game by keyboard alone | 人工 · by hand | 未运行 · not run |  |
| A2 | 读屏读出主要按钮 · A screen reader names the main buttons | 自动 · automatic | 达标 · pass | 15 named controls, e.g. radio "青竹 · 竹筒保龄", radio "蜜桃 · 泡泡棒", radio "海盐 · 果冻水枪" |
| A3 | 尊重 prefers-reduced-motion · prefers-reduced-motion is honoured | 自动 · automatic | 达标 · pass | the code reads prefers-reduced-motion or offers a setting |
| S1 | 存档损坏不崩溃 · A broken save does not crash | 自动 · automatic | 达标 · pass | unreadable text; started without an uncaught error (keys: jelly-pandas) |
| S2 | 存档版本不匹配不崩溃 · A save of another version does not crash | 自动 · automatic | 达标 · pass | a save from a newer version; started without an uncaught error (keys: jelly-pandas) |
| S3 | 存储不可用不崩溃 · Refused storage does not crash | 自动 · automatic | 达标 · pass | storage refused: started without an uncaught error |
| S4 | 存档出问题时提示并可重开 · A save problem is told and a fresh start offered | 人工 · by hand | 未运行 · not run |  |
| E1 | 无控制台错误 · No console errors | 自动 · automatic | 达标 · pass | 0 errors |
| E2 | 资源失败有错误界面和重试 · A failed file shows an error and a retry | 自动 · automatic | 达标 · pass | 1 files refused; no uncaught error; offers to try again |
| E3 | 切到后台再回来不出错 · Hidden and shown again without errors | 自动 · automatic | 达标 · pass | no errors; the game or the engine loop watches visibility |
| E4 | 切回后声音和计时正常 · Sound and timers right after coming back | 真机 · device | 未运行 · not run |  |

自动项不达标 · Automatic items failing: F1, L1。真机项（T1、F2、E4）和人工项（I2、A1m、S4）未运行，除非上表另有记录 · Device and by-hand items were not run unless the table says otherwise.

## 2026-11-27 原生界面迁移专项 · Native UI migration qualification

- 引擎 · Engine: `b5628eb` → `2fbe55630b1f67c6b1584d73290c19cb0aa0ae24`（官方工具生成）。先保留旧 DOM 单独升级（`e2f44515`）；24/24 原规则/输入 Node 测试和 7/7 引擎浏览器检查通过，种子 7 的首领实际生成及击败通过。 · Generated by the upstream tool; the engine-only commit kept DOM, passed all 24 original Node checks and seven official verify checks, and reached and defeated the first boss via a seeded rule-step route.
- 迁移前后玩法代码与资产不变：`sim.mjs`、`data.mjs`、`toys.mjs`、`island.mjs`、`view.mjs`、`panda.mjs`、`audio.mjs` 以及原角色图集均保持不变（本条针对本次 UI 迁移）。 · The migration preserves the simulation, toy tables, island, 3D models, renderer art, sound and existing portrait atlas.
- 当前环境 Windows、Node v26.7.0、Chrome 157.0.8103.6、ANGLE Vulkan SwiftShader；无真实 GPU 计时。 · Windows and software Chromium; no physical GPU timing.
- Node 34/34（原 24 项、输入扩展、三个旧设置存档测试）；独立的真实 Chromium 触点注入 24/24，桌面指针锁定及方向键焦点专项 14/14。浏览器主动注入不同 contact id，不是手机真机。 · 34 Node tests, 24 browser multitouch assertions and 14 pointer-lock/arrow-focus assertions. Browser input injection is not physical hardware.
- 正常中文/英文语义与显示、故障注入实际重试均已专项验证；通用质量检查 T2 15/15 达到 44 CSS px，T3、I1、E2、S1/S2/S3 通过；F1 仍失败（软件环境，见上表），不把它记成达标。 · T2, T3, I1, E2 and S1/S2/S3 pass; F1 remains a measured software-renderer failure.
- 标题全屏 3D 镜头在 375×667 预览曾裁掉熊猫身体；按预览区域计算镜头距离与目标，在 375×667、393×852、873×325 复查实际输出。 · The initial small-phone camera cropped the body; the final camera fits the live preview area and was rechecked at these profiles.

### 同机性能对照 · Controlled software-renderer comparison

按 `test/performance.mjs`，同机 844×390、ratio=1、中画质、Mint 单只、种子 7；利用现有游戏规则步进 17,100 次至 285 秒，固定场景初始为 80 个敌人、18 级、1701 击杀、120 HP，预热 12 帧再采 60 帧。未改血量、时钟或数值。 · Same machine, 844×390, ratio 1, medium, solo Mint, seed 7. Exact starting fixture at 285 s (17,100 simulation steps), 80 enemies, level 18, 1701 kills, 120 HP. Warm up 12 frames and sample 60. No altered HP/time/values.

| 版本 · Version | 帧 p50 / p95 / max (ms) · frame gap | 规则 p95 · rules | 视图 p95 · view | 绘制 CPU p95 · draw phase | 3D draw calls p95 | 3D triangles p95 | 2D GL draws / texture allocations+uploads |
|---|---:|---:|---:|---:|---:|---:|---:|
| 原 DOM，b5628eb · Old | 166.6 / 181.8 / 184.3 | 1.1 | 1.1 | 0.9 | 87 | 270458 | n/a |
| 仅引擎升级 · Engine-only | 172.0 / 191.2 / 195.0 | 1.2 | 1.2 | 0.9 | 86 | 270042 | n/a |
| 原生 UI · Native | 176.7 / 519.7 / 549.4 | 1.3 | 1.1 | 1.0 | 86 | 269076 | 1102 / 0 |
| 原生 UI 复测 · Native repeat | 167.3 / 511.5 / 545.1 | 1.2 | 0.9 | 1.0 | 87 | 269996 | 684 / 0 |

- 帧时间是相邻接受的帧间隔，不是 GPU 执行时间；规则、视图、绘制是 CPU 阶段。原生 UI 的绘制尾部曾有 501.3/480.2 ms 到微任务的等待；这两轮长尾稳定存在。有长帧的前一次 2D 提交可以为 0 或 38 次 GL draw。第二轮 60 帧，已计时的 3D/2D GL API CPU 总耗时约 5.3/1.6 ms，不足解释等待。 · CPU and accepted-frame intervals, not GPU timestamps. Long tails repeated, including draw-to-microtask waits; previous 2D submissions varied. No measured texture uploads or GL-call CPU sum accounts for them.
- 原生 2D 数字确实变化（复测计时 285→286 秒、17 个不同击杀数）；0 次纹理分配/上传。静止标题另采 30 个 3D 帧：2D draw、buffer、texture 调用全为 0，世界继续渲染，证明菜单 on-demand 保留帧而非每帧提交。 · Numeric contents change without new texture uploads. A separate 30-frame static-title sample shows zero 2D draw/buffer/texture calls while 3D continues.
- **性能门槛没有通过**：中位数与 3D 负载大致一致，但原生叠加层软件渲染 p95 明显退化，记录为 [ENGINE-NOTES #8](ENGINE-NOTES.md)。未查明是否为宿主等待、合成或软件渲染排队；不能以此推断真机，也不通过降画质或关闭 HUD 隐藏问题。 · **Performance gate not met**; similar median/load does not erase the repeatable tail. Keep the regression open and qualify on hardware rather than hide it.

### 原生多屏检查及验收 · Native multi-screen and functional acceptance

最终 `node vendor/egret.mjs verify --screens --play test/screen-route.mjs`（用 `--playwright` 连接已安装 Chrome）实际通过全部九种规格、108 个检查点。记录的是引擎实际命中边界和语义来源，不是通过 DOM 猜测 UI 大小。 · Final official nine-profile verifier passed all 108 checkpoints using actual engine hit rectangles and semantic receipts; installed Chrome was supplied via its Playwright adapter.

| 规格 · Profile | CSS viewport | 检查点 · Checkpoints | 错误 / 警告 · Errors / warnings |
|---|---:|---:|---:|
| phone-small | 375×667 | 12 | 0 / 0 |
| phone-notch | 393×852 | 12 | 0 / 0 |
| phone-notch-wide | 852×393 | 12 | 0 / 0 |
| phone-tall | 360×800 | 12 | 0 / 0 |
| tablet | 768×1024 | 12 | 0 / 0 |
| tablet-wide | 1024×768 | 12 | 0 / 0 |
| foldable-cover-wide | 873×325 | 12 | 0 / 0 |
| foldable | 884×1104 | 12 | 0 / 0 |
| desktop | 1920×1080 | 12 | 0 / 0 |

- `node vendor/egret.mjs verify --playwright <installed-Chrome-adapter>`：7/7，通过且无 engine warnings。 · All seven basic official browser checks passed; no warnings.
- `node test/accept.mjs`：161/161，0 未预期错误。已核对标题设置、八只角色和队伍、移动/暂停/恢复、3 次重抽至禁用焦点切换、第一首领、正常规则胜败、旧档和资源失败后重载。相同种子完整胜局结果为 923.7833 秒、62 级、22940 击杀、116.09 HP。 · Full browser acceptance passed, including all rerolls, normal-rule first boss and reproducible victory/defeat, saves, asset failure and reload.
- 四种状态（标题、战斗、选卡、暂停）横→竖→横，保留同一 overlay、game、projection、sim 身份及暂停/选卡状态；桌面暂停退出锁定，点空白场景再次锁定。 · Live resize retains identities, selection and paused progress; a blank-scene click restores pointer lock.
- 首次建立的标题与结算截图基线经过肉眼检查，再跑快照差异 0.69% / 0.06%（原阈值 2%），不覆盖未审查的快照。标题复跑偶有旧局拖尾形成的细三角形，已定位为 `view.attach` 的瞬态资源生命周期问题，将在独立画质升级中修复。 · Reviewed first goldens, then matched both; a stale visual trail on title re-entry was identified and is separate from hit geometry.
- 有一轮软件合成下 3D 底图截到未呈现帧，随后真实 3D 渲染及稳定截图正常；不归因为硬件绘制缺陷。 · Isolated software composite captures occasionally missed the presented world frame; no hardware cause established.
- 非交互 HUD 视觉核对另外发现 768×1024 与 884×1104 的首领条和队友卡片相碰；九屏的原生命中边界仍全部合格，视觉修复放在下一独立提交。 · A non-interactive Boss/party-bar overlap was seen on the portrait tablet and expanded foldable; the native hit checks still pass. The visual correction is tracked separately.

### 真实 PC GPU 复测 · Physical PC GPU recheck

使用已安装 Chrome 157.0.8103.6 的 Windows D3D11 独立无头会话；实际 WebGL2 debug renderer 为 `ANGLE (NVIDIA, NVIDIA GeForce RTX 5090 Laptop GPU, D3D11)`，不是软件 GPU。固定同一初始狂潮状态、同样 844×390/ratio=1，预热后每组采 120 帧。输入由浏览器自动化执行，不是人工操作或 GPU 硬件时间戳。 · Hardware renderer verified; same fixture and 120 sampled frames. Automated browser actions and CPU frame intervals, not human play or GPU timestamps.

| 版本 · Version | 画质 · Quality | p50 / p95 / max (ms) | 3D draws p95 | 3D triangles p95 | 2D draws / texture (alloc/upload) |
|---|---|---:|---:|---:|---:|
| 原 DOM · Old | Medium | 4.2 / 4.5 / 20.2 | 87 | 268186 | — |
| 仅引擎升级 · Engine-only | Medium | 4.2 / 4.7 / 18.6 | 87 | 268192 | — |
| 原生 UI · Native | Medium | 4.2 / 6.0 / 14.9 | 85 | 268140 | 190 / 1 alloc, 0 upload |
| 原生 UI · Native | High | 4.2 / 6.3 / 33.5 | 86 | 268122 | 190 / 1 alloc, 0 upload |

本机硬件中画质 p95 增加约 1.3 ms（相对仅升级引擎），仍低于 16.7 ms 门槛；没有复现软件渲染的 500 ms 级长尾。高画质另外见一次 33.5 ms 最大值。纹理调用仅有一次 `texStorage2D` 分配，没有 `texImage*/texSubImage*` 上传，不能把每帧 HUD 变化等同纹理上传。软件自动 F1 的失败仍保留。 · The measured hardware p95 increment is about 1.3 ms, below the target on this PC; the repeated 500 ms software tail was not reproduced. High quality had a 33.5 ms maximum. One texture allocation, zero upload calls; keep the software F1 failure recorded.

复跑 · Reproduce: set `JELLY_PERF_HARDWARE=1`, `JELLY_PERF_FRAMES=120`, `JELLY_PERF_DETAIL=1`, `CHROMIUM_PATH` to the installed Chrome; select `JELLY_PERF_QUALITY=medium|high` and run `node test/performance.mjs`. The harness rejects a reported software renderer in hardware mode.

### Samsung Fold7 实体机 · Physical Fold7 check

- 真实设备：Galaxy Z Fold7（SM-F966U1），Android 17、Chrome 157.0.8103.78，WebGL2 ANGLE Qualcomm Adreno 830，竖屏 411×813 与矮横 873×325，DPR 2.625。共 54/54 自动化实体机断言、46 个实际原生触控矩形，最小 44 CSS px，0 finding。 · Verified physical hardware and renderer; 54 automated device assertions, 46 hit rectangles, no findings.
- 本地明确版本快照。通过 CDP 向真实手机注入触点、转屏并观察；不是人工手动通关。选角、队伍、设置重载、实际双指（摇杆越界追踪 + 跳跃）和暂停清理、升级重抽、选卡通过。70 CSS px 摇杆越界拖动仍移动 4.556 m，释放后无页面滚动。 · Owned device target, loaded an exact version snapshot, real injected contacts (not human fingers); controls, rotation, save/reload and card flow passed.
- 真机同种子、相同设置、完全相同 285 秒 / 80 敌 / 120 HP / 18 级 / 1701 杀 / 17,100 规则步进。老 DOM（仅引擎升级）与原生 UI 各 60 render rows / 59 engine frame intervals / 58 actual RAF intervals。 · Matched dense fixture and physical samples.

| Fold7 measure | Engine-only DOM | Native UI |
|---|---:|---:|
| accepted frame p50 / p95 / max (ms) | 16.6 / 17.9 / 20.1 | 16.7 / 26.5 / 29.5 |
| actual RAF p95 / max (ms) | 16.7 / 16.7 | 16.7 / 16.7 |
| rules / view / draw handoff p95 (ms) | 2.0 / 1.5 / 2.9 | 2.4 / 2.2 / 2.9 |
| >50 ms intervals | 0 | 0 |

单次实体机样本的实际 RAF 稳定；接受帧 p95 增加 8.6 ms，仍低于 33 ms 移动目标。本机样本不能归因 GPU 或泛化为其他手机；电池温度均 31.2°C。 · RAF stayed stable while accepted-frame p95 increased by 8.6 ms, still below 33 ms in this bounded run. No causal GPU assertion. Same observed battery temperature.

[已脱敏的测量摘要](test/evidence/sanitized-summary.json)。测试后所有自有标签、转发、租约释放并恢复设备状态。 · Scoped evidence and successful device cleanup/restoration.

## 独立画质升级 · Separate quality upgrade

在原生 UI 迁移后单独进行的画质提交：保留原 `src/sim.mjs`、数值、玩具、敌人与 Boss 规则、音效音乐、存档与地形物理网格。 · Separate art pass after migration; rules, collision geometry, numeric data, audio and saves remain unchanged.

- **角色 · Character**：八只熊猫仍为每只 23 个网格、11 个投影网格、7,896 三角面。透射表面从 11 减为 3，只在身体、头与尾部；原生清漆高光、眼斑和四肢独立材质，加强表情可读性；腹纹抗锯齿且按角色复用纹理。蓄力、起跳、落地、受击、翻滚形变与肢体跟随有独立动作反馈。 · Same mesh, shadow and geometry budgets; focused transmission, opaque readable patches, clearcoat, cached antialiased stamps, more responsive visual poses.
- **岛屿 · Island**：原始顶点坐标与三角索引 SHA256 分别保持 `68c58647317472f1995a7843668ee7826477dc9fbddeb02c550474e920b80c5c` 与 `4f102ec6c7272067ec9c4f3a770a78a6c54fc8bff1a42c9eb221e05f91fea756`。新增环形浅色步道、渐层草地、重复原生地表纹理、弧形棕榈叶、竹节及玩具地标细节。海面浅滩、泡沫、光纹与保留式反射沿用 native Water3D，反射间隔 2。静态网格 11→11，三角面 209,118→217,636（+4.1%），其中投影网格三角面 42,338→50,856（+8,518）。 · Terrain positions/index hashes unchanged; richer palette, surface grain, landmarks, shoreline and retained native reflection; bounded geometry.
- **战斗 · Combat**：根据原规则实际状态显示薄荷炸弹半径 3.2、玉米冲锋方向、甜甜圈起手追踪方向及跳跃 Boss 落点警示，不能凭空预告未确定路径。用最多 18 个预警的两组实例化网格（不投影，不反射）和原粒子池，重用激活/清理。 · Exact rule-linked warning geometry, capped at 18 cues in two retained instanced draws; retained particle effects.
- **生命周期 · Lifecycle**：重开/返回标题立即清空拖尾、波纹、粒子池和命中停顿；仅标题隐藏前方遮挡角色的道具，渲染角色贴地而不改模拟状态。 · Clear transient effects on attach; preview-only prop visibility and ground placement, no physics mutation.
- 新增角色、地形与场景专项测试，最终 Node **44/44**。通用质量复测 T2/I1/E2、S1–S3 等通过；软件 F1 仍失败（本轮 370.8 ms p95，不以此作为硬件数据）。 · 44 Node checks, generic checks except software F1 pass.

RTX 5090 高画质实拍核对沿用同一初始种子、视角与画质。预警画面取自相近的真实起手，异步帧位置存在微小差别。 · Actual high-quality hardware screenshots of matching scene/seed, with small timing differences in natural warning animation.

### 画质升级性能 · Quality performance

同一真实 RTX 5090/D3D11、同样 844×390/ratio=1，种子 7 初始 t285 狂潮，120 帧/组；没有降低画质或改动规则。 · Same verified hardware and fixture.

| 版本/画质 · Version / quality | p50 / p95 / max (ms) | 3D draws p95 | Triangles p95 |
|---|---:|---:|---:|
| UI-only medium | 4.2 / 6.0 / 14.9 | 85 | 268140 |
| Art medium | 4.2 / 6.1 / 16.3 | 85 | 276632 |
| UI-only high | 4.2 / 6.3 / 33.5 | 86 | 268122 |
| Art high | 4.2 / 6.1 / 16.8 | 88 | 276720 |

PC 高、中两档 p95 6.1 ms。硬件计时是浏览器接受帧，不是 GPU 独立执行时间。 · Both hardware samples remained below the 16.7 ms target.

实体 Fold7（Adreno 830，真实 Chrome 157），同种子中画质 60 帧，两轮原生 UI 与画质版。实际流程 48/48，修正标题后独立 20/20；0 errors / warnings，原生 46 命中区合格，设备恢复。标题位置修正发生在 gameplay/performance 冻结快照后，只改变 `view.mjs` 的标题模型位置并单独真机复测。 · 48 functional and 20 final title-specific physical device assertions. Preview grounding affects only title render and was separately checked on the physical handset.

| Fold7 measure | UI-only | Art |
|---|---:|---:|
| accepted p50 / p95 / max ms | 16.7 / 26.5 / 29.5 | 16.6 / 28.0 / 31.0 |
| actual RAF p95 / max ms | 16.7 / 16.7 | 16.7 / 33.2 |
| mean accepted interval ms | 16.580 | 16.973 |
| >50 ms engine gaps | 0 | 0 |
| 3D draws p95 / triangles p50 | 88 / 268468 | 90 / 276976 |

设备上画质版 p95 增加 1.5 ms，另见一次 33.2 ms RAF 间隔，不能假定实际显示无抖动；本次实测无 >50 ms，引擎与浏览器时序需继续分开观测。 · The bounded visual sample adds a small accepted-frame tail increment and one RAF gap; no >50 ms, no unproven attribution.

[实体机新版画面](https://github.com/cnedwin/PortedGamesEgret/blob/b8c410b6ab7108d2852b83cb9261cff3f1d17c42/jelly-pandas/test/evidence/fold7-visual-stage.jpg) · [脱敏实测 JSON](test/evidence/sanitized-quality-summary.json)。

额外 WebGPU PC 启动回归：Chrome 157 硬件 adapter NVIDIA Blackwell，非 fallback；高画质标题→开始→W 移动 5.13 m→暂停，0 errors，221 帧观察点。未跑 WebGPU 整局或性能对照。 · Actual hardware WebGPU smoke on a non-fallback NVIDIA Blackwell adapter, title/play/movement/pause passed; no full run or WebGPU performance qualification.

### 画质版回归 · Visual-stage regression

- 完整浏览器候选流程 161/161，0 problems；基本官方 verify 七项通过，无运行时错误。 · Full candidate browser route and seven official checks pass.
- `node test/visual-accept.mjs`：40/40，0 problems。实际滚动拖尾→暂停重开/回标题，旧池清空；正常战斗道具仍可见，标题专用隐藏及贴地位置通过。375×667 标题、768×1024 和 884×1104 首领状态栏实际 Bounds 无面积相交，两种规格均有以原规则驱动、半径 7.5 的首领跳击原生预警网格。 · Real lifecycle, preview, portrait Boss/party separation and rule-driven warning geometry checks.
- [瞬态演出生命周期](https://github.com/cnedwin/PortedGamesEgret/blob/b8c410b6ab7108d2852b83cb9261cff3f1d17c42/jelly-pandas/test/evidence/quality-lifecycle.jpg)。九屏 UI 全路线基线保留在上一提交；画质提交只改变世界美术、角色/预览和非交互的竖屏 HUD 间距，对受影响的规格定向回归。 · Preserve all nine migration routes and recheck layouts affected by the separate visual pass.
- 新美术导致截图内容有意变化。视觉对照确认角色、岛屿及道具都正确后，单独更新 `test/baseline/title.png` 和 `end.png`（原 UI 阶段基线仍在 `9f7de9ed`）。最终默认 `node test/accept.mjs` 163/163，标题差异 0.09%、结算 0.13%，原 2% 门槛不变。 · Intentional art changes reviewed before adopting two new goldens; final unchanged-threshold repeat passed all 163 assertions.
- 最终硬件版静止标题、暂停、选卡、结算各采 30 个世界帧（`JELLY_PERF_STATIC=title|pause|cards|end`），四组均只有 3D stage GL 调用，原生 2D 的绘制、buffer 与纹理调用为 **0**。 · All four settled screens retain the UI frame for 30 world frames each on hardware, with zero overlay GL submissions.
## 2026-11-28 原生接口后续适配 · Native API follow-up (#545)

引擎 [#545](https://github.com/cnedwin/Egret_rebuild/pull/545) 通过最终 M0、Windows 四分片、Linux/macOS 检查后合入主干 `8424ff2afb0afdc103b06d51e3fd749f7a8fc379`，官方工具生成 325 文件副本。固定中心摇杆、Tap 暂停、Hover、相对位移、原生世界标记、段落标签和字体图页均改用引擎公开接口；游戏规则、敌人/武器/护符、角色模型、岛屿、音频、画质设置、存档字段不变。 · All replacements use the native API; no changes to the rules, original audio/visual assets, or saves.

### 真实硬件与同场景性能 · Physical hardware and controlled performance

统一既有规则步进至 t285：种子 7、Mint 单人、中档、17,100 次原规则更新、80 个敌人、18 级、1701 击杀、120 HP；12 帧预热。仅性能样本使用规则步进，正常功能用真实键盘/鼠标或 CDP 触点操作，无改血量、时钟、装备。 · Same seeded rules and warm-up for each pair; no fabricated battle state.

| 环境 · Environment | 设置和样本 · Sample | 接受帧 p95/max 旧→新 (ms) | 独立 RAF p95/max 旧→新 (ms) |
|---|---|---:|---:|
| RTX 5090 Laptop / ANGLE D3D11, Chrome 157 (正式主干) | 844×390, ratio=1, 120 accepted | 6.1/13.6 → 5.5/14.9 | 4.4/12.6 → 4.4/12.5 |
| Fold7 Adreno 830, Android 17 Chrome 157 (预验收) | 实际 873×325 DPR 2.625, ratio=1, 180 intervals | 28.6/33.8 → 20.9/26.0 | 16.7/33.2 → 16.7/16.7 |
| Same physical Fold7 (预验收，字距/描边精修后) | 873×325 DPR 2.625, 默认分辨率, 180 intervals | 28.4/31.1 → 19.7/34.9 | 16.7/33.1 → 16.7/16.7 |
| SwiftShader (软件，预验收) | 844×390, ratio=1, 60 accepted | 523.6/541.5 → 365.7/373.0 | 345.9/362.6 → 358.3/370.8 |

- 实体 Fold7 两轮新旧预验收均为真实前台 Chrome、实际设备分辨率、实际注入触点（不是人工手指或模拟 viewport）：64/64、63/63 检查，通过选角、摇杆越界、三指同用、取消、暂停恢复、选卡重抽。完成均恢复设备设置、租约和自身标签/映射。默认比例候选中一次接受间隔 34.9 ms，与前一 World 回调 24.9 ms（应用 view 22.4 ms）相邻，独立 RAF 仍无 >16.7 ms；不能归因到具体子函数或 GPU。 · The two phone comparisons are genuine physical-browser qualification of the engine candidate, not human input. The isolated accepted interval was not an observed long RAF.
- 正式 vendor 的 319 个运行时 JS SHA-256 与上述真实手机候选完全一致。最终源码相对默认比例候选只追加启动重试/就绪与可选应用阶段时序（`index.html`、`src/hud.mjs`、`src/main.mjs`），玩法、触控、字形、标记、模型均不改。正式主干再次计划真机运行时 ADB 中已无设备，故没有把最终公开版本说成手机验收。 · Exact runtime identity, but the final physical device was disconnected; no final-candidate phone claim.
- 正式 PC 120/120 timing 对齐；静止标题 30 帧全部 retained，0 次 2D Host submit 或 GL 调用。真实 PC 无 >20 ms RAF，实际手机两个候选运行无 >30 ms RAF。CPU/RAF 与 GPU/合成时间分开。 · The static overlay is retained; separate app/World/UI callbacks are observed, not GPU or presentation time.
- 软件长尾仍存在；373.0 ms 最长接受间隔中 2D WebGL2 Host 的实际区间并集覆盖 370.0 ms，50 个 >50ms 间隔的累计区间 98.1% 与 Host 重合，主要是提交、completion-error-query、sync-delete-error-query（retire 包含后者，不能重复相加）。该采样 0 纹理上传。独立 RAF 没有证明软件 FPS 提升；严格所有权/错误检查不跳过，见 ENGINE-NOTES #8。 · Software F1 remains genuinely failing; CPU call-wall attribution is not GPU execution or compositor presentation.
- 原生浮字使 HUD 画布的实际 GL 绘制增多（PC 预验收 120 接受帧 190→2926 drawArrays）；固定字形页复用，手机默认候选零额外纹理上传且实际 RAF 稳定。建议引擎跨标记批处理或独立保留 HUD 层与动态浮字合成，见 ENGINE-NOTES #9。 · Marker animation wakes the overlay; batching / retained layers are future optimization directions.

### 启动、布局与自动检查 · Startup, layout and automatic checks

- 官方多屏预验收 9 个规格、108 个检查点，0 findings / 0 warnings；标题、HUD、选卡的九屏截图均核对，正式运行时逐字节一致。实际原生控件用 `window.egretGame.ready` 宣告可操作标题/恢复界面，通用 T2 再测 15/15 满足 44 CSS px。
- 限速（10/5 Mbps、40 ms、CPU×4）时，通用工具过去仅看到已分配画布便固定等待 1.5 s，并非可操作首屏。纠正就绪契约后 L1 实测 10.4 s；独立同条件、从导航至真实 Play 语义可用：旧版 10.186 s/3.169 MB，新版 10.192 s/3.192 MB（均 250 个资源，最后资源约 3.8 s），没有发现本轮启动退化，3 s 目标仍未达到，不能把剩余时间全部归给某一 CPU/GPU 阶段。 · True readiness reveals the existing slow cold path; no measurable regression in this pair. Do not move the delay after Play.
- 通用质量 F1、L1 未通过；T2、T3、O1、I1、I3、A1、A2、A3、S1–S3、E1–E3 通过。通用工具使用 Windows 上的 SwiftShader（不是实体 GPU）；真实硬件数据见上表。 · Do not mark F1/L1 as pass. Static/native overlay geometry and physical A/B are distinct.
- 正式版 49/49 Node、168/168 browser acceptance、7/7 verify（无 console/engine warnings），原 title/end 基准 0.55%/0.40% 差异并通过原阈值。 · All scoped functional checks passed against the existing goldens.
- 实际阻断 roster 图像或新字形模块请求，均显示原生 Reload 并复原标题；原存档与截图基线保留。未测实体手柄、真实读屏、Safari/Firefox/微信以及完整人工手机整局。 · Recovery tested by isolated request refusal; no real controller/accessibility/other-browser qualification.

复跑 `node test/performance.mjs`，设置 JELLY_PERF_HARDWARE=1、JELLY_PERF_FRAMES=120、JELLY_PERF_DETAIL=1，需新增时序时加 JELLY_PERF_DIAGNOSTICS=1（生产正常 URL 不开启）。支持 CPU 阶段 rules/effects/models/camera/HUD/music/reflection，2D/3D 同 RAF 对齐；不叠加嵌套区间，不宣称 GPU 执行时间。 · Opt-in timestamps only, bounded diagnostics.

## WebKit 手机兼容回归 · Mobile WebKit compatibility (2026-11-28)

- Windows Playwright WebKit 26.6、iPhone 15 Pro 配置（393×659 CSS px）。公网旧版尝试启动超时；正式更新引擎副本后的本地标题已逻辑就绪，画面仍只显示空面板。原生菜单布局提交后 250 ms 只增加一次额外 `invalidate()`，页面关闭时取消，未引入持续重绘。 · A bounded repaint after a committed native menu restores the delayed static presentation.
- 候选在同配置标题就绪约 10.44 s，画面可读、八个果冻熊猫头像正确；真实触屏点击「开始」，进入完整 3D 玩具岛及移动、跳跃、下砸、翻滚、暂停 HUD。JS、控制台、HTTP 错误 0；Node 49/49 通过。 · Both title and first gameplay screenshots were inspected, with actual emulated touch activation.
- 未测试实体 iPhone、完整 15 分钟对局、各画质性能或手机声音。 · Physical iOS, full run, device performance and audio remain outside this sample.
