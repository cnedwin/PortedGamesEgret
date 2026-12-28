# 品质验收 · Quality — 天穹轰炸：奥术铁砧 · Skyforge Blitz

## 7.6.0 · 中断蓄力 / Interrupted shots

macOS，Chromium 153，SwiftShader。35 项 Node 测试和浏览器验证通过。引擎检查 0 错误，12 条测试依赖未扫描提示。对打包入口的世界画布触发 WebGL 上下文丢失后松开空格，恢复时仍在瞄准，没有开火和新增弹坑。未测手机真机。

验收流程的交互通过，标题、战斗与仓库基线相差 3.58%、2.61%，超出 2% 限制。保留基线与阈值。同机对照 5c479e2b 的 7.5.0 启动包，按原像素容差计算，标题和设置均为 0%，战斗画面在 7.6.0 源码入口相差 0.89%，在启动包相差 1.42%。

On macOS with Chromium 153 and SwiftShader, all 35 Node tests and browser verification passed. Engine checks reported zero errors and 12 unscanned test dependencies. On the bundled entry we lost the world canvas WebGL context while charging and released Space. Recovery returned to aim with no shot or new crater. No physical phone run.

The interaction checks passed. Title and battle differed from the repository references by 3.58% and 2.61%, above the unchanged 2% limit. The references were kept. Against the 7.5.0 bundle from 5c479e2b on this machine, the same pixel tolerance gave 0% on title and settings. Battle differences were 0.89% for 7.6.0 source and 1.42% for its bundle.

## 7.5.0 · 单向蓄力 / Single-pass charge

macOS，33 项 Node 测试、引擎检查、浏览器验证、触控取消和精准接力通关均通过。键盘与触屏蓄满后再等 450 毫秒，松手只开火一次，力度 100。未测手机真机。Chromium 软件渲染的验收流程有两项截图超出 2% 阈值，标题 3.58%，战斗 2.32%。同机单独对照 d2070c09 与本次打包入口，标题图片哈希相同，战斗与基线偏差分别为 2.42% 和 2.30%。保留原基线和阈值。

All 33 Node tests, engine check, verify, touch controls and precision relay passed on macOS. Touch and keyboard both held at full for another 450 ms, firing once at 100 on release. No physical phone run. Chromium software rendering exceeded the 2% screenshot threshold on title (3.58%) and battle (2.32%). Comparing d2070c09 and the rebuilt entry on the same machine produced identical title hashes and battle differences of 2.42% and 2.30% against the reference. References and thresholds remain unchanged.

## 7.5.0 · 2026-12-25 本地回归 / Local regression

引擎副本检查通过。Node 31/31，`test/accept.mjs` 18/18，`vendor/egret.mjs verify` 通过。中文浏览器用 `?lang=en-GB` 检查英文启动、首包失败后点击重试、画布名称。I1 通过。Windows Chrome 159，RTX 5090 Laptop，F1 p95 4.3 ms / 961 帧，L1 8.3 s · 3.1 MB（并行采样，未达标 / concurrent sample, failed）。本次未测手机真机。

Engine copy, Node tests, browser acceptance and verify passed. I1 passed, including a separate English regional locale check on a Chinese browser with startup failure, retry and canvas names. F1 and L1 above used Chrome 159 with an RTX 5090 Laptop GPU. No phone run. [结果说明 / Test key](../docs/EGRET-7.5.md).

旧战场参考图沿用旧行动条和开火界面。用原版 7.3.1 同路线复拍，旧图差 4.224%。逐张审阅后仅以 7.3.1 实拍更新 `battle.png`，保留 2% 阈值及标题、设置原图。7.5.0 验收差异为 0.17% / 0.35% / 1.13%。另查首回合行动条和顺序。

The older reference used an earlier turn display and fire controls. The 7.3.1 replay differed by 4.224%. Only `battle.png` was replaced with the reviewed 7.3.1 capture. The threshold stayed at 2%. The 7.5.0 title, settings and battle differed by 0.17%, 0.35% and 1.13%. Separate checks cover the opening turn gauge and order.


按 [QUALITY-CHECKLIST.md](../docs/QUALITY-CHECKLIST.md) 验收。自动项由 `node tools/quality.mjs SkyforgeBlitz` 测量并写入本文件；人工和真机项没有跑过的写「未运行」。

Checked against QUALITY-CHECKLIST.md. The automatic items were measured by `node tools/quality.mjs SkyforgeBlitz`, which writes
this file; items by hand or on a device are marked not run until someone runs them.

## 测量环境 · Where it was measured

- 日期 · Date: 2026-12-19
- 浏览器 · Browser: 无头 Chromium 159.0.4402.55，SwiftShader 软件渲染（没有显卡） · headless, software rendering, no GPU
- 机器 · Machine: Linux 容器 · a Linux container, win32 x64, Node v26.7.0
- 首屏一项的限速 · Start-up throttling: 下行 10 Mbps、上行 5 Mbps、往返 40 ms，CPU 降速 ×4 · down 10 Mbps, up 5 Mbps, 40 ms round trip, CPU slowed ×4
- 帧时间是软件渲染下的数字，只说明无头环境里的情况，不代表真机 · Frame times are from software rendering and say nothing of real devices.

## 结果 · Results

| 编号 · Item | 标准 · Standard | 方式 · How | 结果 · Result | 测量 · Measured |
|---|---|---|---|---|
| T1 | 触屏走完主流程 · The whole game by touch | 真机 · device | 未运行 · not run |  |
| T2 | 触控区 ≥ 44×44 CSS px · Touch targets ≥ 44 × 44 CSS px | 自动 · automatic | 达标 · pass | 7 controls, all at least 44×44 |
| T3 | 不误触下拉刷新和双击缩放 · No pull-to-refresh or double-tap zoom | 自动 · automatic | 达标 · pass | overscroll held, touch-action none, double-tap zoom off |
| F1 | 桌面帧时间 p95 ≤ 16.7 ms · Desktop frame time p95 ≤ 16.7 ms | 自动 · automatic | 达标 · pass | p95 4.2 ms over 962 frames |
| F2 | 中端手机帧时间 p95 ≤ 33 ms · Mid-range phone frame time p95 ≤ 33 ms | 真机 · device | 未运行 · not run |  |
| L1 | 首屏 ≤ 3 s（10/5 Mbps、40 ms、CPU ×4） · Start-up ≤ 3 s (10/5 Mbps, 40 ms, CPU ×4) | 自动 · automatic | 达标 · pass | 1.5 s to the first playable screen, 1.2 MB |
| O1 | 横竖屏与窗口尺寸 · Orientation and window sizes | 自动 · automatic | 达标 · pass | 1280×800, 390×844, 844×390, 768×1024 and live resizing: fits, no errors |
| I1 | 中英文全可切换，英文下无中文 · Both languages; no Chinese left in English | 自动 · automatic | 达标 · pass | html lang "en", no Chinese in page text or names |
| I2 | 画布上的字也随语言切换 · Words drawn on the canvas follow the language | 人工 · by hand | 未运行 · not run |  |
| I3 | 长英文不溢出 · Long English does not overflow | 自动 · automatic | 达标 · pass | no page text cut off at 390 px in English |
| A1 | 键盘可到达控件，焦点可见 · The keyboard reaches controls; focus shows | 自动 · automatic | 达标 · pass | Tab → "浮空远征战役" (owned active descendant) |
| A1m | 只用键盘走完主流程 · The whole game by keyboard alone | 人工 · by hand | 未运行 · not run |  |
| A2 | 读屏读出主要按钮 · A screen reader names the main buttons | 自动 · automatic | 达标 · pass | 7 named controls, e.g. button "浮空远征战役", button "巨兽首领突袭", button "战术对决" |
| A3 | 尊重 prefers-reduced-motion · prefers-reduced-motion is honoured | 自动 · automatic | 达标 · pass | the code reads prefers-reduced-motion or offers a setting |
| S1 | 存档损坏不崩溃 · A broken save does not crash | 自动 · automatic | 达标 · pass | unreadable text; started without an uncaught error (keys: skyforge-blitz) |
| S2 | 存档版本不匹配不崩溃 · A save of another version does not crash | 自动 · automatic | 达标 · pass | a save from a newer version; started without an uncaught error (keys: skyforge-blitz) |
| S3 | 存储不可用不崩溃 · Refused storage does not crash | 自动 · automatic | 达标 · pass | storage refused: started without an uncaught error |
| S4 | 存档出问题时提示并可重开 · A save problem is told and a fresh start offered | 人工 · by hand | 未运行 · not run |  |
| E1 | 无控制台错误 · No console errors | 自动 · automatic | 达标 · pass | 0 errors |
| E2 | 资源失败有错误界面和重试 · A failed file shows an error and a retry | 自动 · automatic | 不适用 · n/a | the game loads no image, sound, font or data file |
| E3 | 切到后台再回来不出错 · Hidden and shown again without errors | 自动 · automatic | 达标 · pass | no errors; the game or the engine loop watches visibility |
| E4 | 切回后声音和计时正常 · Sound and timers right after coming back | 真机 · device | 未运行 · not run |  |

自动项不达标 · Automatic items failing: 无 · none。真机项（T1、F2、E4）和人工项（I2、A1m、S4）未运行，除非上表另有记录 · Device and by-hand items were not run unless the table says otherwise.

## 人工与真机结果 · By hand and on devices

### 2026-12-19 · 战术与启动包 · Tactics and launch build

- 在本机运行打包版，PC 和 Fold7 均通过浏览器输入完成 6/6 关。脚本读取局面做决策，不修改敌人、血量、关卡或胜负。 · Local bundle. Browser automation cleared all 6 stages on each device using game state for decisions, without editing enemies, health, stages or outcomes.
- PC · Edge 159, RTX 5090 Laptop, WebGL2, 1280×720。单独复跑时各关的动画帧间隔 P95 为 4.3 ms，最大 16.7 ms。此前并发测试与截图时出现过逾 100 ms 的间隔，未将原因归于单一因素。 · The isolated run measured 4.3 ms p95 per stage and 16.7 ms worst. Concurrent tests with captures previously saw gaps over 100 ms. Their individual contributions have not been isolated.
- Fold7 · SM-F966U1, Android 17, Chrome 159, Adreno 830。真机脚本触控，各关 P95 均为 16.7 ms。最大 49.8 ms。重载后仍为 18 星。全战役后将标签改用共享字形图集，再测第一关，首发直击让搭档满怒，18°、78 力取消后再发射，第二轮胜利。 · Scripted device touch, 16.7 ms p95 per stage, maximum 49.8 ms. Reload retained 18 stars. After the campaign, the label atlas change was retested in stage one. A direct hit charged the partner. Cancelling the 18°/78 shot held fire until the next tap won the battle.
- PC 冷启动对照 · 同一份源码，Edge 1280×720，新浏览上下文，回环地址，gzip，无缓存，每请求延迟 40 ms。两种入口各 3 次取中位数。导航至标题可操作 3557 → 424 ms，点出击至战斗界面后两帧 194 → 209 ms。仅比较源码入口与打包入口。 · Three cold contexts per entry on loopback, identical source, gzip, no cache, 40 ms added per response. Median navigation to ready title 3557 → 424 ms, deploy click to two frames after play starts 194 → 209 ms. This compares source modules to the bundle, not public network timings.
- 28 项单测、严格检查、验收、操作、精准射击和浏览器音频测试通过。源码和打包入口各模拟一次 503，触屏重试保留原地址并到达标题。仅在对照观星台、云层与精准射击控件后更新 `test/baseline/battle.png`，标题、设置和判定阈值不变。 · 28 unit tests, strict checks, acceptance, controls, precision fire and browser audio passed. Each entry recovered from an injected 503 via touch retry. Only the combat reference changed after visual review of the new scenery and HUD. Menu references and thresholds stayed intact.
- 配乐与音效采用浏览器离线混音检查，未实听手机外放。未验证 iOS Safari、实体手柄、中端机或公网发布。 · Audio used offline browser mixes. Phone speakers, iOS Safari, physical controllers, mid-range hardware and public deployment remain unverified.

### 2026-12-19 · 战役操作与首次绘制 · Campaign input and first use

- Edge 159，WebGL2，六次新进程，固定首关战术。从第一炮到结算，首爆前声明碎片与烟雾的实例颜色后，三次最长帧间隔由 525 / 566.6 / 691.7 ms 降至 20.7 / 25 / 25 ms。不含出战加载。 · Six fresh Edge runs on the same opening route. Declaring the debris and smoke instance colours before program preparation reduced peak frame intervals between first fire and results from 525 / 566.6 / 691.7 ms to 20.7 / 25 / 25 ms. Deployment is excluded.
- Fold7 真机脚本触控，第一关选连发与三叉戟，反拉发射后三星通过，刷新保留星数和第二关。 · Scripted touch on the Fold7 combined a volley with Trident and released a reverse drag. Three stars and the next stage survived a reload.

### 2026-12-19 · 立体场景与操作复测 · Scene and control checks

- Node 26.7.0，15 项单测。验收脚本覆盖三叉戟开火、弹坑、转屏和首领、中英切换、退出、坏档提示及异步文字释放。结算由测试局面触发。标题、设置和首战的三组同尺寸截图均已对照。 · 15 Node tests. The browser walk covers Trident shots, craters, rotation and the raid, language changes, exit, broken saves and pending label disposal. A test fixture triggers victory. Title, settings and battle images were reviewed side by side.
- PC Edge，WebGL2，1280×720。相同种子和战役入口，改版前后首战采样帧的 3D 绘制调用由 82 降到 52，帧间隔 p95 从 4.3 到 4.2 ms。切到 393×852、873×269 再回到 1280×720，保持同一场战斗、界面舞台和渲染器。 · Edge on PC, WebGL2. At the same seed and campaign start, sampled 3D draw calls went from 82 to 52 and p95 frame intervals from 4.3 to 4.2 ms. The match, overlay and renderer survived all three resizes.
- Galaxy Z Fold7，Android 17，Chrome 159，873×269。在独立标签中从标题触控进入战役，蓄力后发射炮弹。首领场景直接进入。首战与首领帧间隔 p95 分别为 16.7 / 16.7 ms。 · Scripted touch on a physical Fold7 entered the campaign and launched a charged shot. The boss scene was opened directly. Campaign and boss p95 intervals were 16.7 / 16.7 ms.
- 每段约 2.2 秒，记录浏览器动画回调间隔，手机首领场景有一次 33.2 ms 的间隔。未覆盖整局手玩、中端手机续航、真手柄、读屏、后台声音和计时恢复。 · Each sample spans about 2.2 s of animation callbacks. The phone raid peaked at 33.2 ms. Full manual runs, sustained mid-range performance, physical gamepads, screen readers and background audio/timer recovery remain unverified.
- 使用 `?backend=webgpu` 在 PC 复测标题、蓄力射击与转屏。Fold7 由触屏进入战役并发射，另测首领场景，两个场景帧间隔 p95 均为 16.7 ms。 · The optional WebGPU route was checked for title, charging, firing and resizing on PC. Fold7 touch tests entered a campaign and fired. The campaign and direct raid samples both had a p95 of 16.7 ms.

### 2026-12-21 · 行动顺序回归

macOS 27.2.1、Edge 159.0.4402.55 无头 Metal。29 项 Node 测试通过，check 0 错误 0 警告，verify 无引擎警告。种子 88，巴克对雷克斯，普通跳过 75、开盾跳过 99、装连发跳过 75。按住道具及跳过后核对头像轨道。accept 的功能用例通过，标题、设置、战场与既有截图分别差 6.82%、2.34%、6.53%，未更改基线。未运行手机真机。
