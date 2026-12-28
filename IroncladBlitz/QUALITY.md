# 品质验收 · Quality — 钢铁狂潮：重装战区 · Ironclad Blitz

## 7.6.0 · 2026-12-28 · 按钮离台与画面对照 / Button release and visual comparison

Mac 上 35 项 Node 测试通过。屏幕切换时，离台按钮会解除按下状态，旧触点抬起时不再触发操作。Chromium 153 SwiftShader 浏览器验收通过 15 项，机库标题与原参考图相差 4.08%，超过 2% 阈值。用同一台 Mac 复跑提交 `5c479e2b` 的 7.5.0，两个版本的机库截图逐字节一致。原参考图没有当前关卡的星级任务说明。保留该图和阈值。7.6.0 的设置和战场差异分别为 1.55% 和 0.44%。本轮未测手机。

All 35 Node tests passed on Mac. Leaving the stage now disarms a held button before the old contact lifts. Chromium 153 SwiftShader passed 15 browser checks. The hangar differed by 4.08% from its reference against a 2% limit. Replaying 7.5.0 at `5c479e2b` on the same Mac yielded a byte-identical hangar screenshot. The reference predates the stage objectives. We kept the reference and limit unchanged. On 7.6.0 the settings and combat captures differed by 1.55% and 0.44%. No phone run.

## 玩家反馈 · 装甲、弹道与火力星 / Armor, sights and stars

Mac 上 34 项 Node 测试和引擎检查通过，通用核验零引擎警告。Edge Metal 下核对了低装甲、双发轨迹、伤害、装填和破钢说明。战场新增车顶装甲条，审阅新旧截图后更新战场参考图，复测差异 0.44%。SwiftShader 验收 15/16，机库旧图未显示勋章目标，差异 4.08%。修改前后同机拍摄的机库图逐字节相同，保留原参考图和 2% 阈值。本轮没有手机实测。

All 34 Node tests, the engine check and generic verification passed on Mac. Edge Metal covered low armor, twin sights and the actual star bonuses. We reviewed and refreshed the combat reference for the new armor bar. The rerun differed by 0.44%. SwiftShader acceptance passed 15 of 16 checks. The hangar differed by 4.08% from the older reference without the medal objectives. Before and after captures matched byte for byte on this Mac. We kept the hangar reference and 2% threshold. No phone run in this pass.

## 7.5.0 · 2026-12-25 本地回归 / Local regression

引擎副本检查通过。Node 31/31，`test/accept.mjs` 16/16，`vendor/egret.mjs verify` 通过。中文浏览器用 `?lang=en-GB` 检查英文启动、首包失败后点击重试、画布名称。I1 通过。Windows Chrome 159，RTX 5090 Laptop，F1 p95 4.3 ms / 961 帧，L1 1.5 s · 1.4 MB。本次未测手机真机。

Engine copy, Node tests, browser acceptance and verify passed. I1 passed, including a separate English regional locale check on a Chinese browser with startup failure, retry and canvas names. F1 and L1 above used Chrome 159 with an RTX 5090 Laptop GPU. No phone run. [结果说明 / Test key](../docs/EGRET-7.5.md).

旧战场参考图缺少左下钢板并沿用旧油桶图案。用原版 7.3.1 同路线复拍，旧图差 2.062%。逐张审阅后仅以 7.3.1 实拍更新 `combat.png`，保留 2% 阈值及标题、设置原图。7.5.0 验收差异为 0.75% / 0.00% / 0.49%。另查钢板和油桶确实存在。

The older reference missed a steel plate and showed previous barrel art. The 7.3.1 replay differed by 2.062%. Only `combat.png` was replaced with the reviewed 7.3.1 capture. The threshold stayed at 2%. The 7.5.0 title, settings and combat differed by 0.75%, 0.00% and 0.49%. Separate checks cover steel and barrels.

## 启动恢复 · Startup recovery (2026-12-21)

Windows Chrome 159.0.8154.108，无头模式。用本地 Pages 副本注入故障，未在反馈玩家的电脑和网络上验证。 · Headless Windows Chrome 159.0.8154.108. Faults were injected into a local Pages export. The reporting PCs and networks were not tested.

本地 Pages 副本让主包请求一直挂起，原版 32 秒时仍显示「正在启动」且进度为 10%。新版本单次自动恢复至机库用时约 31.8 秒。连续 503 时只自动重试一次，带锚点的原地址手动重试和备用入口均可操作。另行阻止着色程序预热完成，点兼容启动后进入机库，保存的画质仍为自动。禁止创建 WebGL2 时显示图形加速提示。

Holding the entry open left the original local Pages build at the initial 10% stage after 32 seconds. A single automatic restart reached the hangar in about 31.8 seconds. Repeated 503s stopped after one automatic retry. Manual retry on a URL with a fragment and the alternate route worked. When shader preparation never finished, Compatibility mode reached the hangar with the saved preset still on Auto. Blocking WebGL2 showed a graphics diagnostic.

SwiftShader 浏览器流程 14 项通过，覆盖机库、设置、行驶、暂停、转屏和过关。

The SwiftShader browser suite passed 14 checks covering the hangar, settings, driving, pause, rotation and victory.

在仓库根目录运行 `node tools/verify-launch-recovery.mjs <site>`，参数为已准备好的本地 Pages 站点目录。可用 `CHROMIUM_PATH` 指定浏览器。 · From the repository root run `node tools/verify-launch-recovery.mjs <site>` against a prepared local Pages directory. Set `CHROMIUM_PATH` to select a browser.

按 [QUALITY-CHECKLIST.md](../docs/QUALITY-CHECKLIST.md) 验收。自动项由 `node tools/quality.mjs IroncladBlitz` 测量并写入本文件；人工和真机项没有跑过的写「未运行」。

Checked against QUALITY-CHECKLIST.md. The automatic items were measured by `node tools/quality.mjs IroncladBlitz`, which writes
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
| T2 | 触控区 ≥ 44×44 CSS px · Touch targets ≥ 44 × 44 CSS px | 自动 · automatic | 达标 · pass | 10 controls, all at least 44×44 |
| T3 | 不误触下拉刷新和双击缩放 · No pull-to-refresh or double-tap zoom | 自动 · automatic | 达标 · pass | overscroll held, touch-action none, double-tap zoom off |
| F1 | 桌面帧时间 p95 ≤ 16.7 ms · Desktop frame time p95 ≤ 16.7 ms | 自动 · automatic | 达标 · pass | p95 4.2 ms over 961 frames |
| F2 | 中端手机帧时间 p95 ≤ 33 ms · Mid-range phone frame time p95 ≤ 33 ms | 真机 · device | 未运行 · not run |  |
| L1 | 首屏 ≤ 3 s（10/5 Mbps、40 ms、CPU ×4） · Start-up ≤ 3 s (10/5 Mbps, 40 ms, CPU ×4) | 自动 · automatic | 达标 · pass | 1.5 s to the first playable screen, 1.2 MB |
| O1 | 横竖屏与窗口尺寸 · Orientation and window sizes | 自动 · automatic | 达标 · pass | 1280×800, 390×844, 844×390, 768×1024 and live resizing: fits, no errors |
| I1 | 中英文全可切换，英文下无中文 · Both languages; no Chinese left in English | 自动 · automatic | 达标 · pass | html lang "en", no Chinese in page text or names |
| I2 | 画布上的字也随语言切换 · Words drawn on the canvas follow the language | 人工 · by hand | 未运行 · not run |  |
| I3 | 长英文不溢出 · Long English does not overflow | 自动 · automatic | 达标 · pass | no page text cut off at 390 px in English |
| A1 | 键盘可到达控件，焦点可见 · The keyboard reaches controls; focus shows | 自动 · automatic | 达标 · pass | Tab → "出击战役" (owned active descendant) |
| A1m | 只用键盘走完主流程 · The whole game by keyboard alone | 人工 · by hand | 未运行 · not run |  |
| A2 | 读屏读出主要按钮 · A screen reader names the main buttons | 自动 · automatic | 达标 · pass | 10 named controls, e.g. button "出击战役", button "◀ 上一关", button "下一关 ▶" |
| A3 | 尊重 prefers-reduced-motion · prefers-reduced-motion is honoured | 自动 · automatic | 达标 · pass | the code reads prefers-reduced-motion or offers a setting |
| S1 | 存档损坏不崩溃 · A broken save does not crash | 自动 · automatic | 达标 · pass | unreadable text; started without an uncaught error (keys: ironclad-blitz) |
| S2 | 存档版本不匹配不崩溃 · A save of another version does not crash | 自动 · automatic | 达标 · pass | a save from a newer version; started without an uncaught error (keys: ironclad-blitz) |
| S3 | 存储不可用不崩溃 · Refused storage does not crash | 自动 · automatic | 达标 · pass | storage refused: started without an uncaught error |
| S4 | 存档出问题时提示并可重开 · A save problem is told and a fresh start offered | 人工 · by hand | 未运行 · not run |  |
| E1 | 无控制台错误 · No console errors | 自动 · automatic | 达标 · pass | 0 errors |
| E2 | 资源失败有错误界面和重试 · A failed file shows an error and a retry | 自动 · automatic | 不适用 · n/a | the game loads no image, sound, font or data file |
| E3 | 切到后台再回来不出错 · Hidden and shown again without errors | 自动 · automatic | 达标 · pass | no errors; the game or the engine loop watches visibility |
| E4 | 切回后声音和计时正常 · Sound and timers right after coming back | 真机 · device | 未运行 · not run |  |

自动项不达标 · Automatic items failing: 无 · none。真机项（T1、F2、E4）和人工项（I2、A1m、S4）未运行，除非上表另有记录 · Device and by-hand items were not run unless the table says otherwise.

## 人工与真机结果 · By hand and on devices

### 2026-12-19 · 战术与启动包 · Tactics and launch build

- 在本机运行打包版，PC 和 Fold7 均通过浏览器输入完成 12/12 关。脚本读取局面做决策，不修改敌人、血量、关卡或胜负。 · Local bundle. Browser automation cleared all 12 stages on each device using game state for decisions, without editing enemies, health, stages or outcomes.
- PC · Edge 159, RTX 5090 Laptop, WebGL2, 960×540。单独复跑时各关的动画帧间隔 P95 为 4.3 ms，最大 25 ms。此前并发测试与截图时出现过逾 100 ms 的间隔，未将原因归于单一因素。 · The isolated run measured 4.3 ms p95 per stage and 25 ms worst. Concurrent tests with captures previously saw gaps over 100 ms. Their individual contributions have not been isolated.
- Fold7 · SM-F966U1, Android 17, Chrome 159, Adreno 830。真机脚本触控，各关 P95 均为 16.7 ms。第 9、12 关各一次 66.3 ms，原因未定位。另测点选移动目标和解除锁定、双指移动开火、抬手与取消、暂停恢复。两次自然战败后分别重试和回机库，重载保留第 12 关。 · Scripted device touch, 16.7 ms p95 per sector. Sectors 9 and 12 each saw one 66.3 ms gap of unknown origin. Additional checks covered locking and releasing a moving tank, two-finger steering and fire, release, cancel, pause and resume. Retry and return to hangar worked after separate defeats. Sector 12 persisted across reload.
- PC 冷启动对照 · 同一份源码，Edge 1280×720，新浏览上下文，回环地址，gzip，无缓存，每请求延迟 40 ms。两种入口各 3 次取中位数。导航至标题可操作 3527 → 492 ms，点出击至战斗界面后两帧 63 → 49 ms。仅比较源码入口与打包入口。 · Three cold contexts per entry on loopback, identical source, gzip, no cache, 40 ms added per response. Median navigation to ready title 3527 → 492 ms, deploy click to two frames after play starts 63 → 49 ms. This compares source modules to the bundle, not public network timings.
- 28 项单测、严格检查、验收、操作、锁定与战败和浏览器音频测试通过。源码和打包入口各模拟一次 503，触屏重试保留原地址并到达标题。仅在对照工业地面、任务状态条与装填提示后更新 `test/baseline/combat.png`，标题、设置和判定阈值不变。 · 28 unit tests, strict checks, acceptance, controls, targeting and defeat and browser audio passed. Each entry recovered from an injected 503 via touch retry. Only the combat reference changed after visual review of the new scenery and HUD. Menu references and thresholds stayed intact.
- 配乐与音效采用浏览器离线混音检查，未实听手机外放。未验证 iOS Safari、实体手柄、中端机或公网发布。 · Audio used offline browser mixes. Phone speakers, iOS Safari, physical controllers, mid-range hardware and public deployment remain unverified.

### 2026-12-19 · 战役操作与首次绘制 · Campaign input and first use

- Edge 159，WebGL2。新建浏览器配置，从机库选猛犸，经前四关开进运河。预热水面颜色和深度采样所需的程序后，第五关最长帧间隔从 492.1 ms 降至 12.5 ms。此组比较不含机库加载。 · In two fresh Edge profiles the Mammoth fought through the first four sectors. Warming the canal shader with scene colour and depth reduced the longest sector-five frame interval from 492.1 to 12.5 ms. Hangar loading is excluded.
- Fold7 真机脚本触控，选车、摇杆配合开火、前两关胜利、解锁第三关及重载存档。浏览器的独立控件测试会冻结敌军并限制弹药以核对开火次数，战役实测不作这些改动。 · Scripted touch on the Fold7 selected a chassis, steered and fired, cleared two sectors and preserved the sector-three unlock across reload. Only the isolated browser control test freezes enemies and limits ammunition to count shots.

### 2026-12-19 · 立体场景与操作复测 · Scene and control checks

- Node 26.7.0，20 项单测。验收脚本覆盖转向、主炮、暂停、转屏和继续、中英切换、退出、坏档提示及异步文字释放。结算由测试局面触发。标题、设置和首战的三组同尺寸截图均已对照。 · 20 Node tests. The browser walk covers steering, the cannon, pause, rotation and resume, language changes, exit, broken saves and pending label disposal. A test fixture triggers victory. Title, settings and battle images were reviewed side by side.
- PC Edge，WebGL2，1280×720。相同种子和战役入口，改版前后首战采样帧的 3D 绘制调用由 80 降到 59，帧间隔 p95 均为 4.3 ms。切到 393×852、873×269 再回到 1280×720，保持同一场战斗、界面舞台和渲染器。 · Edge on PC, WebGL2. At the same seed and campaign start, sampled 3D draw calls went from 80 to 59 with a p95 interval of 4.3 ms in both runs. The match, overlay and renderer survived all three resizes.
- Galaxy Z Fold7，Android 17，Chrome 159，873×269。在独立标签中从标题触控进入战役，主炮发射后进入装填。首领场景直接进入。首战与首领帧间隔 p95 分别为 16.7 / 16.7 ms。 · Scripted touch on a physical Fold7 entered the campaign and fired the cannon and started reloading. The boss scene was opened directly. Campaign and boss p95 intervals were 16.7 / 16.7 ms.
- 每段约 2.2 秒，记录浏览器动画回调间隔，最终 PC 和手机首领场景最长间隔分别为 4.4 和 33.2 ms。未覆盖整局手玩、中端手机续航、真手柄、读屏、后台声音和计时恢复。 · Each sample spans about 2.2 s of animation callbacks. The final boss samples peaked at 4.4 ms on PC and 33.2 ms on the phone. Full manual runs, sustained mid-range performance, physical gamepads, screen readers and background audio/timer recovery remain unverified.
- 首领战曾出现 54.2 ms 的间隔。另一次从入场前记录 WebGL2 调用，发现反应装甲与跳弹火花在战斗中首次链接，两次同步状态查询分别耗时 256 和 53 ms。`src/view/scene3d.mjs` 将这两种材质加入预热。相同路线再测两次，每次从首领入场到其后 4.6 秒，均无新程序链接。 · A separate trace around boss entry caught reactive armor and ricochet sparks linking on first use, with synchronous status checks of 256 and 53 ms. Both variants are now prewarmed. Two repeat traces recorded zero new links through the first 4.6 seconds of the raid.
- 可选 WebGPU，PC 从机库按 Enter 进入首战，旧版和换模后均观测到进入草地区域时临时创建半透明装甲管线。加入 `preparePipelines` 后，两轮各 5.2 秒的记录中，战斗就绪后未再创建渲染管线，帧间隔都未超过 25 ms。Fold7 以同一参数抽测首战和首领，帧间隔 p95 均为 16.7 ms。 · With `?backend=webgpu`, both builds created blended armor pipelines in combat before warmup. After adding `preparePipelines`, two 5.2 s PC runs recorded no pipeline creation after battle readiness and no frame interval above 25 ms. Fold7 samples had a p95 of 16.7 ms in the campaign and the raid.

## 历史记录 · Earlier checks

以下记录使用较早的引擎，当前版结果见上表。 · These earlier engine checks are separate from this revision.

### 负数触点回归 · Signed touch regression (2026-11-29)

- Node v26.7.0 通过 14 项测试。更新到 `af03b682` 后，Edge 158 / SwiftShader 的浏览器验收通过 9 项，标题和设置截图相对既有基线的差异为 0.93% 和 0.31%，与更新前相同。引擎验收没有警告或失败请求。 · The engine refresh passed 14 Node tests and all nine browser checks, with the same title and settings baseline diffs as before.
- Edge 模拟触屏将 `-1900002345` 送到画布上的「设置」。旧副本留在标题页，新副本捕获并释放同一个 ID 后打开设置。此项使用桌面浏览器合成触点。 · Synthetic touch in desktop Edge reproduced the dropped tap before the upgrade and opened Settings after it, preserving the signed ID through capture and release.

- 白鹭 7.2.6 (`ae9cdef4`) 通过 14 项 Node 测试、9 项 Chromium 浏览器检查及引擎验收。原有标题和设置基线保持不变。 · Egret 7.2.6 passed 14 Node tests, nine Chromium checks and engine verification with unchanged title and settings baselines.

### 触屏战斗与战败重试 · Combat and defeat on touch (2026-12-19)

- Edge 下 `node test/defeat.mjs` 在 393×674 模拟触屏中覆盖双指行驶和开火、视口滚动、取消、重新开火、战败后的两个出口及返回机库后再出击。用最后一发敌弹构造战败，两次销毁事件均只播放一次。 · Edge passed 13 touch checks including a viewport scroll and an 89 px height change. A staged final projectile triggers normal result handling. Both destructions played exactly once.
- 三星 Fold7 真机，Android 17、Chrome 159、873×269，浏览器自动触控。第一关边移动边连射、取消、暂停恢复后两次自然战败，分别重试和返回机库，刷新后存档一致。视口滚动通知由测试触发。Windows WebKit 26.6 的两次战败退出也通过，未测 iPhone 真机。 · Physical Fold7 with automated browser touches and synthetic viewport notifications. Both exits and save reload passed after normal losses. Windows WebKit also passed two losses. No physical iPhone test.

### 2026-12-21 · 侧巷反弹

macOS 27.2.1、Edge 159.0.4402.55 无头 Metal。30 项 Node 测试通过，check 零错误零警告，verify 无引擎警告。种子 14 四辆车均拿满首关勋章。发布包经鼠标瞄准、空格开火，默认车在出生点向 −152° 开火引爆 (−10, 4) 油桶。accept 功能用例通过，标题、设置和战场截图差 6.60%、4.05%、8.85%，保留原基线。未测手机真机。
