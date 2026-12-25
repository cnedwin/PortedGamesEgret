# 品质验收 · Quality — Wulin · 武林天下

## 7.5.0 · 独显复查 / Hardware follow-up

标题焦点落在开创新局，回到已有页面优先保留原焦点。键盘、读屏投影和旧档回归通过。

Initial focus goes to the new game action. The keyboard, semantics and legacy save route passed.

Windows · Chrome 159 · RTX 5090 Laptop · D3D11 · 2026-12-25. [复跑条件 / Conditions](../docs/EGRET-7.5.md).

- 首屏帧时间 / F1 — p95 4.4 ms over 961 frames
- 限速首屏 / L1 — 4.4 s to the first playable screen, 2.2 MB
- 本次未达标的自动项 / Failed automated checks — L1

## 7.5.0 · 2026-12-25 本地回归 / Local regression

引擎副本检查通过，Node 233/233，Windows Chrome 159 独显打开本地发布包首屏。场景验收 **PASS**，通用 verify **INPUT**，自动品质 **L1**。本轮真机未运行。下方保留历史记录。

Engine copy checked. Local Pages startup passed on Chrome with an RTX 5090 Laptop GPU. No phone run in this pass. Earlier results follow. [结果说明 / Test key](../docs/EGRET-7.5.md).

本轮未达标的自动项，含并行软件渲染采样 / Failed automatic checks, including concurrent software-rendered samples.

- L1 首屏 ≤ 3 s（10/5 Mbps、40 ms、CPU ×4） · Start-up ≤ 3 s (10/5 Mbps, 40 ms, CPU ×4) — 3.4 s to the first playable screen, 2.2 MB


按 [QUALITY-CHECKLIST.md](../docs/QUALITY-CHECKLIST.md) 验收。自动项由 `node tools/quality.mjs Wulin` 测量并写入本文件；人工和真机项没有跑过的写「未运行」。

Checked against QUALITY-CHECKLIST.md. The automatic items were measured by `node tools/quality.mjs Wulin`, which writes
this file; items by hand or on a device are marked not run until someone runs them.

## 四时山门与同门会课 · Courtyard life and seasonal trials

基线 `105963ff`，白鹭 7.2.6（`ae9cdef4`）。保留经营地块和旧存档。十二派有不同的地形、地标、服饰、乐句和会课内容，三步会课共用四种规则。崖壁和栈道主要用于构图，水面根据邻景颜色与波纹近似倒影。没有逐派打通长期战役。

### 自动与桌面 · Desktop

- Mac mini M4 Pro，macOS 27.2.1，Node 26.7.0，Edge 159。231 项单测通过，另通过 `accept`、`keyboard`、`asset-retry` 和仓库自动品质检查。旧档、会课中途存读、缺席一季、重复操作、总舵易主、威望封顶和异常收据均有覆盖。加入少林种子 1 的回归用例，九人巡逻 45 天后胜课探秘，读档不再因浮点尾差失效。
- 正式包十二派各建一局，六派中文、六派英文，分布在 1400 × 900、932 × 320、932 × 430 和 393 × 852。换人、三步会课、回帖、秘境、天气轮换与观景均检查。弹窗稳定后，后台场景在采样期内均为 0 次提交。模拟 22 项植被资源延迟和失败，各四轮反复退出和恢复。场景页另检查高低档 72 个画面、正殿一级与五级横竖屏共 48 个画面。
- Edge 390 × 844，模拟下行 10 Mbps、上行 5 Mbps、40 ms、CPU 降速四倍。新旧交错各冷启动三次，可操作标题耗时中位数 2618.8 → 2667.8 ms。就绪后再等 420 ms 统计资源，响应正文合计 1,983,833 → 2,006,238 B（增加 22,405 B），请求数 29 → 30。单独运行仓库质量检查测得 2.5 秒。
- 本轮在少林、武当、峨嵋、唐门各固定四个镜头。保留 FXAA 与投影，对照植被可见性和默认画布抗锯齿调整，16 组 PNG 字节相同，提交三角形总数 5,265,550 → 4,483,072。该对照不代表新旧版本的帧率差。重复进出武当六次，高档几何缓冲从逐次增长改为每次 11,898,884 B，详见 [引擎笔记第 14 项](ENGINE-NOTES.md)。只统计顶点与索引缓冲。
- 开发中使用 Edge Metal、1440 × 900、武当高档、种子 7、开发入口连续切换时辰、天气和观景镜头，记录 1802.9 秒，场景平均每秒提交 60.00 帧，最低十秒窗口 60.00。未出现页面错误。此轮早于最后的可见性优化、商队与收据调整，不能替代最终发布包长测。

### 真机 · iPhone 15 Pro Max · iOS 27.2.1 · Safari 27.2

局域网场景查看器横屏 814 × 320，指定低档。十二派各检查正殿夕照、掌门晨景、夜色与后院地标，48 个状态均有出图，保存 24 张正殿及地标原图。另用横屏 932 × 320 的正式构建操作会课、回帖、名册、江湖、行帖三驿和结算（银两 60）。候选包之后又修正了回帖收据数值和存档校验，未改渲染路径。

下表是同一路线短采样的场景提交频率，单位为次/秒。各次测试的起始温度和已运行时间不同，尤其候选包在进入江湖前还跑过持续观景。不能用短采样推算连续游玩表现。

| 版本 | 山门 | 观景 | 夜景 | 细雨 | 江湖 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 基线自动 | 50.91 | 59.99 | 59.99 | — | 51.57 |
| 基线高档 | 39.81 | 60.00 | 59.99 | — | 30.50 |
| 候选高档 | 40.47 | 60.00 | 59.99 | 52.51 | 27.78 |

持续观景每约十秒一窗，按总帧数除以采样时长。调优中的自动档 290.27 秒平均 52.64，最低窗口 46.74。早期高档约 110 秒平均 24.00，这两次采样为了控制手机发热均提前停止。候选高档完成另一次 110.21 秒测试，平均 27.42，最后约三十秒平均 21.17。**高档未达到持续 30，手机没有完成三十分钟长测。** 记录的是场景帧计数，无法判定屏幕实际呈现频率或热降频原因。所有手机测试含中断轮次都已存证，关闭本次标签并恢复方向，没有安装测试包。

## 十二派山门 · Twelve distinctive seats

基线为 `effb45c8`。本轮改动集中在山门的美术与镜头，沿用原有存档、地块、经营规则和引擎。山势与后院道具是静态网格，漕帮港池水纹、昆仑飘雪、明教飞烬等由场景时钟驱动。

- Mac mini M4 Pro，macOS 27.2.1，Node 26.7.0。181 项单测通过。检查各派正殿几何轮廓、景物占地与拆建恢复、灯数、手动接管和相机复位。`accept`、`keyboard`、`asset-retry` 分别通过，包含旧存档和资源失败恢复。
- Edge 159，Metal，种子 7。十二派各在高、低档检查正殿、掌门及夜景或地标，共 72 张。另在 1280 × 720 与 390 × 844 检查一级、五级正殿的 48 个视图，投影最小横屏上边距 24.4 px，竖屏侧边距 14.0 px。修复飞鸟遮挡竖屏近景后复查。正式包再走武当宽屏、峨嵋竖屏和少林三驿。
- Edge 390 × 844 模拟触屏，10/5 Mbps、40 ms、CPU 降速四倍。新旧交错各冷启三次，标题可用中位数 2583.6 → 2565.6 ms。就绪后 420 ms 内资源计时共 29 项，响应体总量 1,983,195 → 1,983,833 字节。单独运行 `node tools/quality.mjs Wulin --no-write` 测得首屏 2.5 秒，桌面帧时间 p95 为 16.7 ms。

### 真机 · iPhone 15 Pro Max · iOS 27.2.1 · Safari 27.2

局域网场景查看器横屏 814 × 320，低档。十二派各验证正殿夕照、人物晨曦、正殿夜景、后院地标，共 48 个状态，保存 24 张正殿与地标原图。正殿夕照 47–65 次绘制，后院地标 25–34 次。另以少林开局，在正式构建用真实触控操作观景、返回经营、名册、地图和三驿，核对银两奖励 60。首次正式包验证在新建 Safari 会话前连接失败，无遗留测试页，重连后完整通过。各轮均留证、关闭测试页并恢复原屏幕方向。

以下是相同种子 7、局域网正式构建、横屏 932 × 320 和 1398 × 480 画布的短采样。每段约 4 秒，分别记录场景帧计数和浏览器回调间隔。数字无法代表屏幕实际呈现帧率或长时间温控表现。

| 场景 · Scene | 旧 → 新 3D 更新次数/秒 | 旧 → 新 回调间隔 p95 (ms) |
|---|---:|---:|
| 山门经营 · Commands | 51.53 → 49.85 | 23 → 23 |
| 自动观景 · Orbit | 59.99 → 59.99 | 17 → 17 |
| 正殿夜灯 · Night | 59.99 → 59.99 | 17 → 17 |
| 弟子名册 · Roster | 0 → 0 | 17 → 17 |
| 江湖地图 · Realm | 51.37 → 51.00 | 23 → 23 |

All twelve schools were checked in the scene viewer on desktop and on a physical iPhone. The production touch route used Shaolin, from the opening through the three courier stops. Samples measure scene updates and browser callbacks over four seconds. The roster suspends 3D updates. A full campaign, Android hardware and sustained thermal performance were outside this pass.

## 山门晨昏、人物与材质 · The courtyard at different hours

与 `31bdc705` 比较，种子 7，少林。引擎副本、存档与经营规则不变。桌面与手机各走一次开局、入主山门、观景、返回经营、江湖三驿及结算。切换夕照、夜灯、晨曦和随时辰时，暂停状态下的日期始终为第 0 天。此轮只检查了三驿路线，未重新通关整个经营战役。

- Mac mini M4 Pro，macOS 27.2.1，Node 26.7.0。173 项单测，包括十二派人物与殿宇、朝夕投影、人物遮挡、灯数、运镜打断和竖屏取景。浏览器覆盖新旧存档、经营、战阵、键盘、故障恢复。Edge 159.0.4402.55，Metal，1440 × 900 和 393 × 852 触屏模拟，检查正殿、人物、全景与退出后的原机位。
- 少林查看工具，1120 × 670，9:30，原机位。低档绘制调用 91 → 93，三角形 233,270 → 243,326。高档调用 105 → 106。人物保留单蒙皮和 14 骨骼。低档在平面庭院上投影，无法逐级贴合台阶。极近处可见多边形轮廓。
- 移除六个树模共 1,175,532 字节。局域网 iPhone 从加载到首次山门采样时，资源计时条目 126 → 120，累计响应体 8,862,070 → 7,713,740 字节。首屏单独测量结果见下。
- Edge 159，模拟 390 × 844，下载 10 Mbps、上传 5 Mbps、延迟 40 ms、CPU 降速四倍。旧新交错各三次冷启动，标题就绪中位数 2641.8 → 2649.3 毫秒，响应体 1,981,965 → 1,983,195 字节。独立运行 `node tools/quality.mjs Wulin --no-write`，首个可玩界面 2.5 秒。 同一自动化脚本的桌面 p95 为 16.8 毫秒，脚本对 16.7 毫秒目标保留 0.5 毫秒容差。

### iPhone 15 Pro Max · Safari 27.2 · iOS 27.2.1

局域网，横屏视口 932 × 320，自动低档 1398 × 480，使用 SafariDriver 真机触控。每段约 4 秒，3D 场景更新次数与浏览器回调间隔独立采样。不能据此推断屏幕实际显示帧率或长时间温控表现。

| 场景 · Scene | 旧版 · updates/s | 新版 · updates/s | 旧 → 新 p95 (ms) |
| --- | ---: | ---: | ---: |
| 山门经营 · Seat | 52.29 | 51.11 | 23 → 23 |
| 观景全景 · Overview | 59.99 | 59.99 | 17 → 17 |
| 夜灯正殿 · Hall at night | — | 59.99 | — → 18 |
| 弟子 · Roster | 0 | 0 | 17 → 17 |
| 江湖 · Realm | 51.26 | 51.00 | 24 → 24 |

保存原图和采样后关闭本次标签，独立复核匹配数为零，恢复竖屏。本次没有安装应用或 Runner。

Seed 7 at Shaolin, against `31bdc705`. The same camera was used for the rendering comparison. Tests include an actual phone, desktop Edge and a separate emulated portrait viewport. Three courier stops paid out once. Previewing light did not advance the paused calendar. The table reports stage updates and browser callback timing for short windows. Lower settings use flat projected shadows. All test tabs were closed and the original orientation restored. No app was installed.

## 山门和行帖改版 · Seat and courier release

基线为 `cc1ae236`。后续展示站改动到 `d63e241a` 未改动 Wulin。浏览器从默认入口加载，未改动引擎副本。下方旧记录按原环境保留。

- Mac mini M4 Pro，macOS 27.2.1，Node 26.7.0。160 项游戏单测通过。浏览器验收覆盖标题、传承、山门、招贤、弟子、指派、江湖、战阵指令、纪事、设置与存读档。更新的标题和传承图已人工查看。独立验证键盘、V 键观景、资源失败重试、导入导出、自定义门派和修改器。行帖覆盖两条候选路线、三驿决策、旧档、畸形档、中途读取、跨季、重复输入、封顶与 12 派集齐 20 印。
- Edge 159.0.4402.55，Metal，390 × 844 模拟触屏，减少动态效果，种子 7。本机静态服务器，下载 10 Mbps、上传 5 Mbps、延迟 40 ms、CPU 降速 4 倍。每次新建上下文，按旧、新、新、旧、旧、新运行。标题可用取首次观察到 `egretGame.ready` 的动画帧。三次中位数为 4933.6 → 2553.2 ms。再等 420 ms 读取资源计时，313 → 29 项，响应体合计 3,942,469 → 1,981,965 字节。数字只覆盖首屏。另跑 `node tools/quality.mjs Wulin --no-write`，启动 2.5 秒，横竖屏尺寸、存档故障、离开恢复、失败重试通过。

### iPhone Safari · Physical device

iPhone 15 Pro Max，iOS 27.2.1，Safari 27.2，横屏视口 932 × 320，自动画质，种子 7，局域网同一路线。每个状态采样约四秒。下表为 3D 场景计数器每秒增量和浏览器帧回调间隔 p95。两项独立计算，不能作为屏幕实际呈现帧率或长时间温控表现。

| 场景 · Scene | 旧版 932 × 320 | 新版 1398 × 480 | 旧 → 新 p95 (ms) |
| --- | ---: | ---: | ---: |
| 山门经营 · Seat | 20.32 | 50.92 | 52 → 23 |
| 收起面板观景 · Scenic | — | 59.99 | — → 17 |
| 弟子页背后的 3D · Behind roster | 24.14 | 0 | 44 → 18 |
| 江湖沙盘 · Realm | 50.69 | 44.23 | 35 → 27 |

单独在旧渲染密度开关镜头缓移并恢复，山门依次为 20.40、54.20、19.95 次更新/秒。经营时停住镜头，观景时收起指令和建筑名，名册遮挡时停止后台 3D。保留 1 倍密度的两轮中间版本测得山门 55.61–55.86、沙盘 52.95–52.96。小屏自动档最终采用 1.5 倍边长，改善檐口和石阶清晰度，代价是沙盘更新频率有下降。手动低档仍可选 1 倍。

真机从新局到少林山门，进入和退出观景，查看弟子与江湖，走完恒山、顺天府、长白山，确认入账银 60、粮 6、威望 2、铁矿和木材各 2。一次 SafariDriver 未建立会话，一次观景触控等待超时，保留失败样本并另开会话重测。另一次完整跑通包含额外六轮观景往返，未再超时。该轮山门 43.47、观景 59.99、名册后台 0、沙盘 43.84 次更新/秒，保留轮间波动。验证只关闭本次自动化页面，恢复原方向。未覆盖完整长期战役、持续热负载、实机 WebGPU 或原生打包。

The table reports scene updates per second and p95 browser callback intervals in separate four-second windows. The roster stops hidden 3D work. Automatic density increases pixel count 2.25× on this phone at some cost to realm throughput. The desktop cold-start comparison covers the title only. Three cold runs per version on Edge used a fresh context, 10/5 Mbps, 40 ms latency and 4× CPU throttling. Browser and device tests included a complete three-stop delivery. A session startup failure and one scenic-view timeout were followed by a successful repeat. No sustained thermal, full campaign, device WebGPU or native package claim is made.

## 既往测量环境 · Previous measurements

- 日期 · Date: 2026-11-28
- 浏览器 · Browser: 无头 Chromium 157.0.8103.6，SwiftShader 软件渲染（没有显卡） · headless, software rendering, no GPU
- 机器 · Machine: Windows 工作站 · Windows workstation, win32 x64, Node v26.7.0
- 首屏一项的限速 · Start-up throttling: 下行 10 Mbps、上行 5 Mbps、往返 40 ms，CPU 降速 ×4 · down 10 Mbps, up 5 Mbps, 40 ms round trip, CPU slowed ×4
- 帧时间是软件渲染下的数字，只说明无头环境里的情况，不代表真机 · Frame times are from software rendering and say nothing of real devices.

## 结果 · Results

| 编号 · Item | 标准 · Standard | 方式 · How | 结果 · Result | 测量 · Measured |
|---|---|---|---|---|
| T1 | 触屏走完主流程 · The whole game by touch | 真机 · device | 未运行 · not run |  |
| T2 | 触控区 ≥ 44×44 CSS px · Touch targets ≥ 44 × 44 CSS px | 自动 · automatic | 达标 · pass | 5 controls, all at least 44×44 |
| T3 | 不误触下拉刷新和双击缩放 · No pull-to-refresh or double-tap zoom | 自动 · automatic | 达标 · pass | overscroll held, touch-action none, double-tap zoom off |
| F1 | 桌面帧时间 p95 ≤ 16.7 ms · Desktop frame time p95 ≤ 16.7 ms | 自动 · automatic | 达标 · pass | p95 4.3 ms over 961 frames |
| F2 | 中端手机帧时间 p95 ≤ 33 ms · Mid-range phone frame time p95 ≤ 33 ms | 真机 · device | 未运行 · not run |  |
| L1 | 首屏 ≤ 3 s（10/5 Mbps、40 ms、CPU ×4） · Start-up ≤ 3 s (10/5 Mbps, 40 ms, CPU ×4) | 自动 · automatic | 达标 · pass | 2.1 s to the first playable screen, 2.9 MB |
| O1 | 横竖屏与窗口尺寸 · Orientation and window sizes | 自动 · automatic | 达标 · pass | 1280×800, 390×844, 844×390, 768×1024 and live resizing: fits, no errors |
| I1 | 中英文全可切换，英文下无中文 · Both languages; no Chinese left in English | 自动 · automatic | 达标 · pass | html lang "en", no Chinese in page text or names |
| I2 | 画布上的字也随语言切换 · Words drawn on the canvas follow the language | 人工 · by hand | 未运行 · not run |  |
| I3 | 长英文不溢出 · Long English does not overflow | 自动 · automatic | 达标 · pass | no page text cut off at 390 px in English |
| A1 | 键盘可到达控件，焦点可见 · The keyboard reaches controls; focus shows | 自动 · automatic | 达标 · pass | Tab → "开创新局" (owned active descendant) |
| A1m | 只用键盘走完主流程 · The whole game by keyboard alone | 人工 · by hand | 未运行 · not run |  |
| A2 | 读屏读出主要按钮 · A screen reader names the main buttons | 自动 · automatic | 达标 · pass | 5 named controls, e.g. button "开创新局", button "载入存档", button "开启背景音乐" |
| A3 | 尊重 prefers-reduced-motion · prefers-reduced-motion is honoured | 自动 · automatic | 达标 · pass | the code reads prefers-reduced-motion or offers a setting |
| S1 | 存档损坏不崩溃 · A broken save does not crash | 自动 · automatic | 达标 · pass | unreadable text; started without an uncaught error (keys: wulin-language, wulin-slot-auto) |
| S2 | 存档版本不匹配不崩溃 · A save of another version does not crash | 自动 · automatic | 达标 · pass | a save from a newer version; started without an uncaught error (keys: wulin-language, wulin-slot-auto) |
| S3 | 存储不可用不崩溃 · Refused storage does not crash | 自动 · automatic | 达标 · pass | storage refused: started without an uncaught error |
| S4 | 存档出问题时提示并可重开 · A save problem is told and a fresh start offered | 人工 · by hand | 未运行 · not run |  |
| E1 | 无控制台错误 · No console errors | 自动 · automatic | 达标 · pass | 0 errors |
| E2 | 资源失败有错误界面和重试 · A failed file shows an error and a retry | 自动 · automatic | 达标 · pass | 1 files refused; no uncaught error; offers to try again |
| E3 | 切到后台再回来不出错 · Hidden and shown again without errors | 自动 · automatic | 达标 · pass | no errors; the game or the engine loop watches visibility |
| E4 | 切回后声音和计时正常 · Sound and timers right after coming back | 真机 · device | 未运行 · not run |  |

自动项不达标 · Automatic items failing: 无 · none。真机项（T1、F2、E4）和人工项（I2、A1m、S4）未运行，除非上表另有记录 · Device and by-hand items were not run unless the table says otherwise.

## 人工与真机结果 · Manual and device results

- 引擎 · Engine: `8424ff2afb0afdc103b06d51e3fd749f7a8fc379`，官方副本，无本地补丁。 · Official copy, no local patches.
- Node v26.7.0: 旧版 80/80；升级迁移后 98/98（规则、场景、图形、动作、音频以及新增数据视图/存档/文字/手势）。10 年无界面推演、200 场各组平衡系列正常，规则与数据文件未改。 · 80/80 before, 98/98 after; ten-year simulation and 200-bout balance series run.
- PC 浏览器流程：标题 → 序章 → 自选门派 → 传承 → 确认 → 手札 → 招募 → 建造单 → 弟子/差事 → 设置全开 → 江湖 → 战阵命令 → 纪事 → 存档及续读；已审核的标题、传承截图基线差异均为 0。 · PC browser acceptance covers the opening, guide, recruitment, construction, roster and job, unlocks, map, battle orders, annals and save/reload; both reviewed baselines have zero changed-pixel share.
- 初次迁移时通用 A1 报告失败：它只看 DOM activeElement，而原生 Tab 焦点在画布内。单独实际 Tab/Enter 无程序设置焦点的路线从标题走至弟子页，成功且无页面错误。A2 读取五个具名标题控件。 · At the initial migration generic A1 failed because it measures DOM focus rather than native focus. A separate actual Tab/Enter-only route reached the disciples page without scripted focus or errors; A2 reports five named title controls.
- 官方 `verify` 启动检查通过；资源失败提供重试，英文 URL 和原生标题选择可切换。S1/S2/S3 自动通过，原始文件格式留字节验证、损坏文件另存与拒绝写入单测。 · Official startup verification passes; retry on resource failure; the English URL and title choice work. S1–S3 pass and the native save adapter tests exact legacy bytes and corruption handling.

### 实际 GPU/手机 · Physical GPU and phone

PC: Windows, Chrome for Testing 157.0.8103.6, NVIDIA GeForce RTX 5090 Laptop GPU / D3D11. 1280×800, DPR 1, high quality. Fold7: SM-F966U1, Android 17, Chrome 157, Adreno 830, low quality. The isolated phone scene fixture reports 980×365 CSS px / DPR 2.625 (no viewport metadata in the isolated fixture); the full app reports its actual 411×813 / 873×325 CSS px. Protocol inputs on real devices, not human fingers or a viewport simulation.

同种子 7，同场景 101 个 RAF 间隔（稳定态，毫秒 P95 / 最大）。行为、粒子与物理未改。 · Seed 7, same scene, 101 stable RAF intervals (milliseconds P95 / max). The isolated comparison has one native UI test control; it is not a claim about the full management screen.

| 场景 · Scene | PC 旧 · before | PC 新 · after | Fold7 旧 · before | Fold7 新 · after |
|---|---:|---:|---:|---:|
| 山门 · Seat | 4.3 / 4.4 | 4.3 / 4.3 | 16.7 / 16.7 | 16.7 / 16.7 |
| 江湖 · Realm | 4.3 / 4.3 | 4.3 / 8.4 | 16.7 / 16.7 | 16.7 / 16.7 |
| 战阵 · Arena | 4.3 / 4.5 | 4.2 / 4.3 | 16.7 / 16.7 | 16.7 / 66.3 |

渲染调用/三角形相同（PC 112/463786、293/2548788、81/108550；手机 106/466470、145/599734、73/98318）。手机隔离战斗残留单次 66.3 ms，本轮未能归因于具体 GPU/主线程阶段；不能断言长帧已消除。 · Same 3D draw and triangle counts. The isolated phone battle retained a 66.3 ms tail that was not decomposed into CPU/GPU stages.

Fold7 真机路线：实际触控招募 10→11；建筑单、保存/续读 11 人、真实横竖转屏，经营场景单指平移和双指缩放，地图平移/缩放；出征少林攻华山 10 对 10，战术暂停、继续及 4× 到自然结果。修正战斗独立 HUD 后同一存档测试 14/14，P95/max 33.2/49.8 → 16.7/33.2 ms，战斗画面可用高度明显增加。手机此前的 58 ms 转屏样本和 66.3 ms 隔离场景仍保留。 · Actual phone interaction recruited the 11th disciple, opened construction, saved and loaded, rotated, dragged / pinched the seat and realm, and completed a 10v10 Shaolin–Huashan fight after tactical pause/resume and 4× speed. Compact HUD/marker follow-up passed 14/14, RAF P95/max 33.2/49.8 → 16.7/33.2 ms.

PC 实际鼠标点击建筑、空地、拖视角、滚轮缩放、右拖平移 5/5；战场直接点敌人集火与取消 2/2。 · Real mouse scene picks/orbit/zoom passed 5/5; real battlefield focus and cancel passed 2/2.

### 九屏检查 · Nine-screen check

`node vendor/egret.mjs verify --screens --play test/screen-verify.mjs`：9 种规格 × 7 个真实路线检查点，63 张截图。路线完成；初次迁移的原始工具报告 36 errors / 25 warnings，作为历史基线保留。红色安全区截图逐组检查，原始报告的滚动面板裁切行（指南分页、门派列表、传承选项）及底层滚动内容分类见 ENGINE-NOTES #2。两种矮横屏的内容可以滚动，底部按钮固定，并在真实设备复测。 · All nine scripted routes complete, 63 screenshots. The initial migration verifier reported raw bounds (36 errors/25 warnings) for clipped rows; retained as the historical baseline. All nine screenshot groups were reviewed; short landscape controls and fixed footers were also exercised on the actual phone.

| 规格 · Profile | 原始错误 · Errors | 原始警告 · Warnings |
|---|---:|---:|
| phone-small (375×667) | 2 | 0 |
| phone-notch (393×852) | 2 | 0 |
| phone-notch-wide (852×393) | 10 | 7 |
| phone-tall (360×800) | 2 | 0 |
| tablet (768×1024) | 2 | 0 |
| tablet-wide (1024×768) | 2 | 0 |
| foldable-cover-wide (873×325) | 12 | 18 |
| foldable (884×1104) | 2 | 0 |
| desktop (1920×1080) | 2 | 0 |

### 未覆盖 · Not covered

物理手柄、辅助技术真实读屏、手机中文输入法选词、Safari/Firefox/微信、全 WebGPU 实战、扬声器独立实听、完整多年战役以及其他硬件的长尾。Fold7 不是中端性能目标机。 · Physical pad, assistive speech, native IME candidate selection, Safari/Firefox/WeChat, full WebGPU play, speaker listening, complete multi-year play and other hardware tails. Fold7 is not a mid-range target device.

- 新建自定义门派、原生文本输入框中插入并提交中文（浏览器键盘文本插入，不是物理输入法选词）、F8 连按、修改器数字编辑及原生确认还原、旧格式存档：浏览器 5/5 通过（含损坏槽位另存）。 · Custom founding, engine-managed text-field commit by browser text insertion (not native IME composition), F8 double press, number edit / confirmed revert and original save bytes: 5/5 browser checks pass, including preservation of a corrupt slot. Reproduce: `node test/custom-editor.mjs` and `node test/keyboard.mjs`.

### #552 正式合入后的回归 · Regression after engine #552

- 引擎 · Engine: `39560b3ef608e4dda68c8461f435c279d1eba3d2`（#552 已通过 M0 / merge-ready 后合入 main，含 #549、#551、#553），由官方复制工具生成 337 个文件。 · Official main after #552 passed M0 / merge-ready, 337 files generated, no vendor patch.
- 自动验证 · Automated: Node 101/101；浏览器主流程及已核对截图基线全部通过（title/legacy 差异 0）；两次独立纯键盘七步均通过，零错误；自建门派/修改器/损坏档 5/5；十年推演和 200 场各组平衡均正常。 · All 101 Node cases, full browser acceptance with unchanged reviewed goldens, two independent seven-step keyboard routes, 5/5 editor/save cases, ten-year simulation and balance series pass.
- 原始固定等待的键盘测试偶发在慢速软件渲染场景初始化时采样不到手札焦点；诊断确认实际原生焦点有效。测试改为等待真实 ARIA/语义回执及路线状态，仍只发送真实 Tab/Enter。 · The initial fixed-delay keyboard test missed the guide focus during slower software rendering; diagnostics confirmed valid native focus. The test now waits for actual ARIA/semantic receipts and route state, using real keyboard input only.
- 正式九屏 · Official nine screens: 9/9, 63/63 fresh checkpoints, 0 errors, 0 warnings. 原报告为 36 errors / 25 warnings，作为历史比较保留。逐组目视复核刘海区、窄横屏滚动、固定操作区及通知。 · The previous raw findings are retained above as history; all final screenshot groups were reviewed.
- 通用质量 · Common quality: all automated items pass, A1 valid owned active descendant, F1 4.2 ms p95 (960 software frames), L1 1.1 s / 2.9 MB. This is headless software, not GPU performance.
- PC 真机 · PC device: Windows Chrome 157.0.8103.6, NVIDIA RTX 5090 Laptop GPU / D3D11, 1280×800 high. 13/13 checks, 0 console errors/warnings. Actual Tab/Shift+Tab/Enter, hall and free plot, scene gestures, realm pan/zoom, 10v10 pause, focus/cancel/resume; notice readability verified.
- Fold7 真机 · Fold7 device: SM-F966U1 Android 17 Chrome 157, Adreno 830, low quality, 411×813 → 873×325 CSS, DPR2.625. 43/43 checks, 0 runtime exceptions. Fresh private test origin: opening, recruitment 10→11, manual save/reload, actual rotation keeps the same world and native game; drag/pinch; Shaolin vs Huashan 10v10 tactical pause and resume, natural defeat using available 4× time, not fast resolve. Device/lease restored.

| 场景 · Scene | PC RAF p95 / max (ms) | Fold7 RAF p95 / max (ms) |
|---|---:|---:|
| 山门 · Seat | 4.3 / 4.3 (120) | 16.7 / 16.7 (101) |
| 江湖 · Realm | 8.5 / 12.5 (120) | 16.7 / 16.7 (101) |
| 战阵 · Arena | 4.3 / 4.3 (120) | 16.7 / 33.1 (101) |
| 手机转屏山门 · Rotated phone seat | — | 16.7 / 41.5 (101) |

数字是短时稳态、实际浏览器 RAF 间隔，不是 GPU 执行时长、整场最大帧或每台硬件都达标的证明；保留之前的 66.3 ms 隔离战斗样本。 · Short steady-state RAF intervals on physical hardware, not GPU execution timing, full-fight maxima, or proof for other devices; the earlier 66.3 ms isolated sample remains in the record.

另外：桌面单次截图里有飞鸟短暂过近镜头的视觉现象，其他规格与真机未复现；不能确认引擎回归，作为后续美术品质观察。 · A single desktop checkpoint caught a bird near the camera; other screenshots/device runs did not reproduce it. Not attributed to an engine regression.

仍未覆盖完整人手触屏长期战役、实体手柄、读屏软件、原生输入法选词、Safari/Firefox/微信、手机高画质及音箱实听。 · Full human-touch campaign, physical pad, assistive reader, native IME candidate selection, Safari/Firefox/WeChat, high phone quality and speaker listening remain untested.

### #557 正式合入及体验改进 · Engine #557 and experience follow-up

- 引擎 · Engine: `dfd8cc6205ed61f368f4c7408cee6473e042d973`，#557 在全部 Windows/Linux/macOS 和 M0 门禁通过后合入 main；337 个文件由官方工具生成。游戏规则与数值目录未改，保留原存档格式。 · Main after engine #557 passed all required checks; 337 files generated by the official tool. Rules, balance data and save format unchanged.
- 原生能力 · Native capabilities: 96-entry / 96-pending paragraph cache with bounded bytes; one browser mixer (music/effects/voice/ambience), native form edits and selection, browser file exchange, styled safe-area foreground notices. 系统语音由平台直接播放，不声称进入 WebAudio。 · System speech remains outside WebAudio; see ENGINE-NOTES.
- 界面 · UI: 深墨、暖纸、金边、朱印统一标题、案卷、弹出单与底部命令栏；浅底深字、正文富文本二倍密度，按钮和重点字号/字重区别。首档固定显示七项导航；山门待办数字进入招贤，江湖可观览而不解锁事务，战阵说明开战条件。 · Cohesive ink, paper, gold and seal treatment; high-contrast body text and 2× paragraph density. All seven tabs visible; the seat's count opens recruitment, realm browse is read-only, battle shows the existing gate.
- 载入 · Loading: 3D 可用时先显示非交互原生准备层，首个 `outcome: rendered` 后撤掉；只有真正失败才显示画卷后备。实际 PC 人为延迟模块 900ms 时手札仍可读，返回山门取消未挂接江湖，请求重入复用同一世界；读档重建新世界，7/7 检查通过，零错误（引擎候选历史证据）。 · Native preparation remains until the first accepted 3D frame. Controlled 900ms module delay, modal retention, cancellation, re-entry and new-world load: seven browser checks, zero errors on the candidate.
- 性能 · Performance: 同一台 RTX 5090 / Chrome 157，高画质 1280×800，同种子首次进入江湖，实际浏览器最大 RAF 间隔 1295.8 ms → 95.8 ms（下降 92.6%），P95 8.4 ms 不变。三档地形 position/normal/color/index SHA-256 完全一致；独立 Node 高档同步构造 1230.3 → 267.8 ms；实际异步装配 wall 546.4 ms，不再单次阻塞输入。着色预热约 325 ms，首次提交仍有约 96–101 ms 峰值；不能把全部耗时归因引擎。4× 普通经营最后采样 P95/max 8.4/37.5 ms，16× 8.4/41.6 ms；首次打开弟子和人物单仍分别有约 62.5/50.1 ms 峰值。 · Same physical GPU before/after candidate profiling. Geometry buffers byte-identical across all three qualities. Remaining first submission and first-open UI tails are documented, not claimed eliminated.
- PC 最终版 · Final PC: Chrome 157.0.8103.6, Windows RTX 5090 Laptop GPU / D3D11, high quality, 1280×800. 15/15 checks, 0 errors. Actual Tab/Shift+Tab/Enter; hall/free plot ray picks; drag, wheel; new red count, early realm and battle-lock entry; 10v10 actual enemy pick, focus/cancel, pause/resume. 首两轮右拖不平移；改用引擎 native routed contact observer 后，镜头目标 [0,1,-2] → [-4.0012,1,-5.7143]，保留主要手势。PC 本轮未自然打到结算；Fold7 结算已验证。 · Both initial right-drag attempts failed; the native contact observer restored it. PC route ended after battle resume, not natural settlement.
- Fold7 最终版 · Final Fold7: SM-F966U1, Android Chrome, 411×813 → 873×325 CSS at DPR2.625, low quality. Two runs of 48/48 checks, 0 runtime errors (including after the right-drag fix). Actual native touches: first-day badge/recruit (10 → 11), read-only world, locked battle explanation, build, camera drag/pinch, manual save/load, actual rotation retaining the same world/overlay, 10v10 paused/resumed and natural settlement at player-selectable 4×. Device lease, orientation, stay-awake and connections restored. · 两次真机路线均正常结算；没有改血量、门派数值或使用速决；为覆盖战斗使用游戏内正常“开放全部功能”设置。实际设备自动化触点，不是人手或模拟手机尺寸。

| 场景 · Scene | PC RTX 5090 RAF p95 / max (ms) | Fold7 RAF p95 / max (ms) |
|---|---:|---:|
| 山门 · Seat | 4.3 / 4.3 (120) | 16.7 / 16.7 (101) |
| 江湖 · Realm | 8.5 / 12.6 (120) | 16.7 / 33.2 (101) |
| 战阵 · Arena | 9.7 / 9.8 (120) | 16.7 / 33.2 (101) |
| 手机转屏山门 · Rotated seat | — | 16.7 / 24.7 (101) |

短时稳态 RAF 间隔并非 GPU 执行时长或整场最大值；Fold7 是高端机而非中端性能目标。 · These are short stable browser intervals, not GPU execution time or full-game maxima. Fold7 is not a mid-range target device.
- 规则 · Rules: Node 119/119, ten-year seed-7 simulation and 200-fight-per-line balance report actually run. `src/core` and `src/data` unchanged.
- 未覆盖 · Not covered: human touch or multi-year play, physical gamepad, independent speaker listening, real screen reader and native IME candidate selection, Safari/Firefox/WeChat, full WebGPU battle, other GPUs and phone high-quality thermal performance.

- 正式浏览器 · Browser checks: startup verify passed (earlier formal UI candidate, 0 console/engine warnings); nine profiles × 7 route checkpoints, 63/63, 0 errors/warnings; 72 screenshots including final views reviewed, no important elements in the notch/gesture band. Title and legacy goldens were reviewed against the previous images before intentional update (channel delta shares 2.8918% and 9.6253%). Regular acceptance after the reviewed update had zero changed-pixel share on both. Keyboard-only 10/10, custom editor/save 5/5, native selection/file exchange 4/4.
- 资源失败修复 · Asset recovery: quality initially failed E2 with a refused seal plus manifest and an obscured retry. Essential manifest/title textures now finish through the native loading API before mounting the title. Four separate startup refusals recover via native retry; a later refused scene image that actually stops the engine recovers via an emergency reload link. Five real browser fault/retry cases pass, including a touch retry. See ENGINE-NOTES #8 and test/asset-retry.mjs.
- 最终通用质量 · Final common quality: all automatic items pass, F1 software p95 4.3 ms / 961 frames, L1 2.1 s / 2.9 MB under specified throttling, E2 actual retry available. L1 before controlled title preloading was 1.0 s; now measured readiness includes essential displayed assets. No delay was moved to the new-game button, and the 3-second threshold is maintained. 不将软件渲染和多屏模拟当成真机。 · No software viewport is counted as a device.

- 故障修复后的最终正常截图回归仍沿用已审阅基准：标题差异 0.1383%（低于 2% 容限），传承 0；主流程全部通过，未再次替换基准。 · Final normal acceptance after recovery changes kept both reviewed goldens; title 0.1383% changed-pixel share, legacy zero, both below the threshold. No subsequent baseline rewrite.

## 江湖首次进入专项 · Cold realm entry follow-up

- 正式引擎 · Official engine: `8a88cf84e171bc753e0b9491aaf8216834f57ba9` ([engine #563](https://github.com/cnedwin/Egret_rebuild/pull/563)); generated by vendor-game; no local patch. Engine CI complete (M0 merge-ready and four Windows test shards), local full boundary/docs 309/309. Game Node 127/127. Rules, data and save schema unchanged.
- PC 设备 · Physical GPU desktop: Windows Chrome 157, RTX 5090 Laptop, D3D11, high quality, 1280×800. Fold7 真机 · Physical Fold7: Android Chrome, Adreno 830, low, 873×325 CSS/DPR 2.625 (starts at 411×813 portrait for full route). Timing from real browser input to accepted 3D image, no screenshots during measurement. Device/controller accesses authorized loopback; not a public-origin phone measurement.

| 同路线 · Matched route | Old official dfd8cc6 | New official 8a88cf84 |
|---|---:|---:|
| PC high cold RAF max (ms) | 116.7 / 104.0 / 112.6 | 41.6 / 45.8 |
| PC high click → accepted 3D (ms) | 1110.7 / 1043.4 / 1080.1 | 903.5 / 952.9 |
| PC high warm realm max (ms) | 41.6 / 33.2 / 41.7 | 16.7 / 20.7 |
| Fold7 low cold full-window max RAF (ms) | 66.3 / 66.4 | 35.0 |
| Fold7 low tap → accepted 3D (ms) | 714.4 / 795.2 | 640.5 |
| Fold7 low steady p95 / max (ms) | 16.7 / 16.7 | 16.7 / 16.7 |
| Fold7 low geometry upload calls / MB | 765 / 12.351 | 615 / 10.037 |

- PC 正式玩法15/15、零错误/警告：真实 Tab/Enter、建筑和空地射线选择、左右拖动/滚轮、招贤、地图只读及锁定说明、10v10 点选集火/清除/暂停/恢复；并未在本轮 PC 路线打至自然结算。原脚本误把第一次 Tab 进入画布当作应已具有子焦点，实际第二次 Tab 选择原生按钮；按真实按键路径通过，无产品改动。 · Desktop actual input passed; battle sampled through resume, not settlement or save in this route.
- Fold7 正式冷地图12/12及完整48/48，零运行错误。实际触屏、招募10→11、存档实际读取、411×813→873×325转屏同一游戏对象、地图拖/捏、10v10暂停恢复并用游戏内4×自然结算（失利、4名战殁）；未改数值或速决。五组101帧稳态样本p95均16.7ms，战斗max33.2ms。引导/结算截图亲看，设备租约、旋转、连接与原标签完整恢复。 · Actual device controller sends real browser touches, not human hands or a simulated phone; full normal battle settlement and saved roster verified.
- 冷进入根因及同引擎 A/B：见 [realm-entry-performance.md](docs/realm-entry-performance.md)。PC 首绘不再集中上传数十 MB，已有 shader 预备，不去掉必要渲染验证；Fold7 不强开负收益几何预备，静态建筑池及江湖专属4ms文字预算共同改善入场。此前全局文字预算在手札短暂缺字，范围化恢复110.3/112.5ms关键字就绪，无改黄金。 · Keep scoped text planning and conservative high-only geometry prep; no hidden draw or disabled validation.
- 限制 · Limits: PC second official run still recorded one 55.2ms LoAF (tick 48.4ms, blocking 0) although no ≥50ms sampled RAF; scoped Fold7 candidate recorded LoAF 54.4/58.1ms, official cold sample none. The first desktop shared 2D WebGL2 error query can still wait for outstanding GPU work. Short samples do not prove universal performance. No new physical tests of controller, independent audio/listening, native IME or screen reader, WebGPU, other phones, Safari/Firefox/WeChat. Existing short English headers can clip on the narrowest landscape.

- 正式浏览器 · Official browser: normal acceptance 17/17 (original title golden diff 0.13828125%, legacy 0), real asset refusal/retry 5/5. Nine profiles × seven checkpoints 63/63, 0 findings and engine warnings; 72 screenshots including the shortest landscape (873×325), guide and menus readable. No goldens modified. Default blind-input verify passed startup/render/audio/network/error checks (7/8) but did not happen to activate the static title; the explicit single-screen --play route itself passed 7/7 checkpoints (startup 2.024s, no warnings/errors), but the CLI still separately includes the blind probe and exits 1. Nine-screen explicit route exited 0 and actual keyboard/touch passed. 不为盲探修改游戏。

- 通用质量 · Common quality: all 16/16 automatic criteria passed using the final official pin; F1 software Chromium p95 4.3 ms/962 frames, L1 2.1 s/2.9 MB (simulated 10/5 Mbps, 40ms RTT, CPU×4), E2 actual retry, A1 actual Tab finds native title control. The tool did not run T1/F2/I2/A1m/S4/E4; physical route results above remain distinct. Wulin strict standard, generated capability/duplication and showcase checks pass (24 cases, 72 images); legacy missing acceptance/baseline entries in JY, MechanismCity, TeaHorseRoad untouched.

## 江湖同帧提交顺序专项 · Same-frame realm submission follow-up

- 方法及根因 · Method and cause: [realm-frame-pacing.md](docs/realm-frame-pacing.md). Physical RTX 5090 Laptop Chrome 157 D3D11 seed7/day0/high/1280×800; actual Fold7 Chrome/Adreno 830 low and explicit high. Cold fresh process, input to first accepted 3D, further ~2 seconds of RAF; traces separate from light throughput. 35–38ms actual synchronous 2D error query GPU wait after independent 3D submission, not shader linking, geometry CPU or independent compositor.

| PC high actual | Full-window RAF max (ms) | Click→accepted (ms) | entry LoAF |
|---|---|---|---|
| Previous 8a88cf84 | 41.7/58.5/50.0/62.5 | 934.5–1013.2 | 3/4 |
| Latest 4eeb7bcd | 54.1/50.0/50.0/58.3 | 914.9–1020.8 | 4/4 |
| Formal c478157a | 33.1/33.3/33.3 | 725.4/709.5/732.7 | 0/3 |
| Final scoped candidate c478157a | 29.1/33.5 | 726.4/708.0 | 0/2 |

- 桌面策略 · Desktop policy: require primary fine+hover pointer and maxTouchPoints=0, Play high WebGL2 realm; no change to simulation clock, assets, rules or quality. Native same-frame afterFrame and deferRender/drawPending; no removed checks. Actual RTX scope true; 15/15 full actual keyboard/mouse incl battle through resume, 4/4 actual deferred draw, no direct or refused; no PC natural settlement in this route. Actual browser cancel/return/context restoration4/4 for formal candidate.
- 手机反例 · Mobile counterexample: high 2×2 original/reordered both 12/12, 500ms tails66.6/66.5→83.1/116.1ms despite lower entry peak; prohibit reorder on touch hardware (not reduce chosen quality). Actual final scoped high media=false, maxTouchPoints5, 201 calls to stage.drawPending but 0 accepted, original immediate draw remains; one scoped high tail52.1ms, full max132.5ms. High-preset cold shader inquiry/jitter remain. Default low full48/48 including actual rotate, gestures, save/reload, recruit and 10v10 natural settlement at built-in4×, all static-preset P95 16.6–16.7ms, sample battle max16.7, rotated max49.7, zero errors.
- 自动检查 · Candidate automatic checks: Node128/128, original 17-step acceptance, golden title0.13828125%/legacy0 (never changed), nine-screen63/63,72 images reviewed, auto quality16/16 (software F1 p95 4.2ms/962, throttled L1 2.2s/2.8MB). These software measurements are not physical game performance. Wulin strict standard passed; current shared report issues from other games untouched.
- 限制 · Limits: next-frame waits still ~25–33ms on measured desktop; completion poll's required getError still ~12.7ms. This is not removal of GPU work or proof of no future long frame. No independent gamepad/audio/IME/screen reader/other browser or GPU coverage in this batch. Fold7 hardware controller uses authorized loopback; public origin is verified separately by PC.

- 正式引擎 · Official merged pin: `a0fb4e6c40a93156acd49f78ebf622375193a92c` ([#567](https://github.com/cnedwin/Egret_rebuild/pull/567)), complete protected CI passed. Exact tested candidate code/critical runtime hashes match. Final desktop 2/2 cold full max29.2/33.3ms, ready690.5/741.6ms, p95 8.4, warm max12.5/16.6, no LoAF/≥50ms or errors. Final physical Fold7 low cold12/12, max33.3ms, ready508.4ms, stable p95/max16.7, no LoAF; 233 realm pending checks accepted0, original immediate rendering retained. Device restored, actual screenshots and gestures passed. Full gameplay acceptance is from the identical scoped candidate above.

- 正式自动回归 · Final official: Node128/128; original browser accept17/17 (title golden0.13828125%, legacy0 unchanged), asset refusal/retry5/5 incl native and existing documented late-image recovery. Candidate nine-screen/quality data above come from the same official engine source tree; exact runtime hashes and scope-specific actual device checks cover the final pin. No screenshot baseline updated.

## Fold7 高画质着色程序诊断与正文清晰度 · High-preset program diagnosis and paragraph clarity

- 正式引擎不变 · Official pin unchanged: `a0fb4e6c40a93156acd49f78ebf622375193a92c`. No vendor patch or new engine PR. Actual matched high Fold7 cold/warm4 pairs (72/72); no KHR parallel extension, eight links and 16 query calls in each detail cold, max LINK_STATUS8.1/9.0ms, query sums9.1/9.8ms; historical84.2ms not reproduced. Actual first 3D CPU14.0ms, then necessary UI2D getError53.3/67.3ms after enqueue. Warm no program link/query or LoAF. Full report [fold7-high-program-preparation.md](docs/fold7-high-program-preparation.md).
- 两项实际资源对照 · Two isolated actual device experiments: no-prewarm18/18 concentrates uploads into first CPU36.7ms, sync53.4ms, full max116; nonblocking fence18/18 completes9.9ms before first draw, still sync51.4ms and warm LoAF51.2ms. Neither proved stable benefit; not shipped. 108/108 diagnostic checks total, actual photos/quality same. Keep game shader/geometry/order/existing validation and high-preset settings. Do not claim recurring mobile high first-frame sync fixed.
- 正文清晰度 · Paragraph clarity: real desktop modal four-way screenshot A/B confirmed matching backing density with original nearest sharpest; fixed density2→actual1.5, ratio1.333→1.000 and three bitmaps541424→315484B (~42% reduction). Stable observed backing/frame × uiScale, cap2 unchanged; actual window switches1280×800→1100×700→390×844→1280×800 maintain same modal and layout. [Before/after / comparison](docs/paragraph-clarity.md). No global filter or fake bold. Paragraph weight remains documented engine limit #12.
- 真机 UI 与玩法 · Physical device: Fold7 low48/48: actual rotation, map/seat gesture, recruitment, save/read, normal 10v10 4× natural settlement, 5×101-frame samples p95 all16.7ms; battle max33.1. Locked modal same DPR/size pixel exact with previous version (both cap2). High after fix18/18 cold max116.0ms, tail66.5ms, warm max33.1 no≥50/LoAF. Actual phone lease/device settings restored.
- 当前同环境 A/B · Same-environment typography control (old two UI source files from published Git, same runtime/assets): actual Fold7 high old→new cold ready2377.2→2455.8ms, scene assembly2048.5→2123.1, whole max131.9→116.0, tail500ms66.5→66.5, steady16.7 both; UI image pages/regions/bytes exact same, draw/tri equal. Warm60→70.2ms, max16.7→33.1, no≥50 or LoAF. Actual RTX old→new cold ready1076.9→1034.3, assembly543.6→526.8, prepare442.6→422.6, p95 12.6→12.5, max50→54, LoAF51.3→51.2 same source; two additional new PC runs max37.5/41.6, p95 12.5, no LoAF. Actual pointer drag passed; no error. Small samples cannot prove equivalence or statistical speedup, but no new or shifted long task demonstrated. Current machine slower than earlier batches; use paired evidence not cross-time attribution.
- 自动回归 · Automated: Node130/130, original accept17/17; unchanged title golden delta0.13828125%, legacy0.3400390625% after intended paragraph improvement within original threshold. No golden update. Do not equate software quality with physical GPU timing. No new independent controller, speaker/audio, IME, screen reader, Safari/Firefox/WeChat, full WebGPU or unrelated device coverage; phone uses authorized local bytes, public PC separately.

- 最终九屏及质量 · Final native UI regression: explicit nine profiles × seven checkpoints63/63, zero findings/engine warnings, 72 screenshots; common automatic16/16, software F1 p95 4.2ms/961, throttled L1 2.3s/2.8MB, E2 actual retry and A1 Tab. Wulin strict standard, generated ledger/duplication/capability matrix and 24-case/72-WebP showcase pass. Global JY/MechanismCity/TeaHorseRoad preexisting missing acceptance/baselines untouched.

## WebKit 手机兼容回归 · Mobile WebKit compatibility (2026-11-28)

- Windows Playwright WebKit 26.6、iPhone 15 Pro 配置（393×659 CSS px）。公开旧版标题/序章部分绘制文字缺失；更新正式引擎副本后标题逻辑已经就绪，但可见画面仍停留在加载 0/1。实测引擎帧已接收（4 页、11 区域、6,887,856 B、拒绝帧 0；文字任务待处理 0）。独立调用一次 `game.invalidate()` 后完整标题立即出现。 · The accepted scene update did not reach the visible initial frame; no texture-budget refusal or pending text job was present.
- 新打开的页面/弹层挂载后 250 ms 仅安排一次原生重绘。候选首屏和点击「开创新局」后的完整序章画面均实拍正确，JS、控制台、HTTP 错误均 0；Node 128/128 通过；无持续强制绘制。 · One bounded presentation retry fixes both static screens without a continuous render loop.
- 未测试实体 iPhone、完整经营流程或真实手机 GPU 性能。 · This is a Windows WebKit compatibility sample, not physical iOS acceptance.

### 公网慢资源后的静态画面 · Static presentation with a delayed public asset

公开已部署版本实际点「开创新局」10 秒后，序章正文、人物和按钮已正确，背景却仍为空；引擎帧 5 页/10 区域/7,233,232 B，拒绝帧为 0。仅调用一次原生 `game.invalidate()`（不改变游戏状态），背景立即完整出现，帧使用量不变且零 JS/HTTP 错误。 · The public prologue backdrop stayed absent despite an accepted frame. A single native invalidation reveals the art at unchanged frame usage.

修复在新背景 URL 的真实共享资源承诺完成后安排一次 250 ms 原生重绘；临时纹理租约释放，切页/换 URL 丢弃旧请求及计时，不增加常驻帧或重复读资源。Windows Playwright WebKit 26.6、iPhone 15 Pro 配置，本地实际 HTTP 路线独立延迟序章 `decree.webp` 5 s，只收到 1 个该图片请求，最终实拍完整背景、立绘、对白与按钮，零 JS/控制台/HTTP 错误。包括新资源生命周期回归的 Node 133/133 通过；保留最新段落密度实现。 · The fix is tied to a genuinely settled shared texture and not a polling loop. A five-second image-delay sample requests the image once and presents it without another user input. No physical iPhone or full campaign claim.

## 2026-12-21 · 浏览器回归

Mac16,11 · macOS 27.2.1 · Node 24.22.3 · Edge 159.0.4402.55 无头模式（ANGLE Metal）。本轮未测物理手机。白鹭 check 无错误和警告。232 项测试通过，已重建浏览器包。原生界面及旧档浏览器验收通过。test/bonds-accept.mjs 只跳过季间等待，走名册、练武场、工坊、三次会课和回山门流程，实测失手、立约让经验与知己改招。另测换搭档、重载与重复结算。
