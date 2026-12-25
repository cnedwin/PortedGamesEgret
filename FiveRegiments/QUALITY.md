# 品质验收 · Quality — 帝国竞技场 · Imperial Arena

## 7.5.0 · 2026-12-25 本地回归 / Local regression

复测使用 Windows、Node 26.7、Chrome 159 和 RTX 5090 Laptop 上的 WebGL2。`node tools/quality.mjs FiveRegiments --native-gpu --no-write` 的 16 个自动项中，14 项通过，F1、L1 未达标。首屏 4 秒采样 p95 为 21.1 ms（477 帧），先前一次为 4.3 ms（942 帧）。同机有其他测试在运行，不能从这两次推断持续帧率。L1 在 10/5 Mbps、40 ms、CPU ×4 下测得 4.5 秒、5.8 MB，初次测得 6.6 秒。L1 从页面 load 后计时，非整个冷启动。首位角色在场景组装期间提前准备真实着色程序，标题只在场地和五个角色就绪、菜单文字已排好、首屏遮罩消失后报告可操作。

The Windows rerun used Node 26.7 and Chrome 159 with WebGL2 on an RTX 5090 Laptop. Fourteen of sixteen automatic checks passed. F1 remained open at 21.1 ms p95 across 477 frames, versus 4.3 ms across 942 frames earlier. Other tests shared the machine. L1 recorded 4.5 s and 5.8 MB versus 6.6 s earlier. This timer starts after page load. The lead fighter prepares real shader variants as scenery arrives. Readiness follows the live lineup, text layout and removal of the loading curtain.

**图像复核**　同机复跑 7.3.1，标题、选营、交手与原图相差 2.94%、2.52%、2.27%。选营原图和复跑图均可见招式被底栏截断。新版把招式拆为带页码和冷却时间的独立条目，新增前后翻页按钮，在核对三个版本后仅更新 `choose.png`。标题和交手保留原图与 2% 门槛。固定步重放固定光栅尺寸，实战仍按运行条件调节。浏览器回归增加正反翻页，再按方向键切人。

**Image review** — on the same machine 7.3.1 differed from the stored title, choice and duel by 2.94%, 2.52% and 2.27%. The old reference and rerun both cropped skills at the footer. Only `choose.png` changed after reviewing the new paging controls, descriptions and cooldowns beside those two captures. Title and duel retain their references and the 2% limit. Fixed-tick replay holds the raster size. Gameplay retains adaptive resolution.

**复测**　并发负载下音乐解码测试曾超时。保持原时限，单独执行 `node --test --test-concurrency=2 test/*.test.mjs`，525/525 通过。`node test/accept.mjs` 在 Chromium SwiftShader 下通过，标题、选营、交手的最终差异为 1.32%、0.00%、0.36%。本次未做手机实机回归。

**Rerun** — the music decoding test timed out under contention. Running the suite separately with two workers passed 525/525 without changing the timeout. Chromium with SwiftShader passed browser acceptance. Final differences were 1.32%, 0.00% and 0.36% for title, selection and duel. No physical phone retest.

### 初测记录 · Initial check

引擎副本检查通过，Node 525/525，Windows Chrome 159 独显打开本地发布包首屏。场景验收 **图差 / diff**，通用 verify **TIME**，自动品质 **F1**。本轮真机未运行。下方保留历史记录。

Engine copy checked. Local Pages startup passed on Chrome with an RTX 5090 Laptop GPU. No phone run in this pass. Earlier results follow. [结果说明 / Test key](../docs/EGRET-7.5.md).

本轮未达标的自动项，含并行软件渲染采样 / Failed automatic checks, including concurrent software-rendered samples.

- F1 桌面帧时间 p95 ≤ 16.7 ms · Desktop frame time p95 ≤ 16.7 ms — p95 849.9 ms over 13 frames

## PC 战役、续战与五营操作 · Desktop campaigns

本轮本地包 `ccfc9ad4e4f1`，Apple M4 Pro，Edge 159，WebGL 2 / Metal，高画质 1440×810。五营分别以默认配装在演武场自动实时交手约 21 秒。短采样不能推断长时间运行或手机性能。

| 营别 | FPS | 帧间隔 P95 (ms) | P99 (ms) | 最长 (ms) |
| --- | ---: | ---: | ---: | ---: |
| 羽林卫 | 60.0 | 17.9 | 19.2 | 21.3 |
| 虎步 | 60.1 | 18.4 | 19.4 | 21.8 |
| 陷阵营 | 60.0 | 18.0 | 19.2 | 22.4 |
| 银翎卫 | 60.0 | 18.7 | 19.7 | 23.5 |
| 武射史 | 60.1 | 18.6 | 20.1 | 24.4 |

- `node --test test/*.test.mjs`、`npm run check:bundle`、动作同步和接触缓存检查通过。卷首、选营与竹林基线经原图核对更新。独立再跑 `node test/accept.mjs` 差异为 0.72%、0%、0%，阈值仍为 2%。
- `node test/pc-tour-accept.mjs` 从卷首实点七组路线，虎步共 24 场。使用预先选定的可通关种子，交战通过自动玩家加速，核对续关、奖励不重复、军功、补给和佩号持久化。不能把这组结果当作胜率。另用 `pc-five-accept.mjs`、`pc-sparring-accept.mjs` 和 `pointer-accept.mjs` 检查五营键鼠输入、试招、暂停、恢复与指针捕获。
- `node test/pc-response.mjs 4` 共 20 次。浏览器收到操作至提交首个动作姿势中位数 7.55 ms、P95 16.4 ms，撤招中位数 13.7 ms、P95 15.6 ms。此前各 15 次的 P95 为 18.2 ms、14.1 ms。撤招尾延迟略高，非物理按键至屏幕的总延迟。
- 六条路线各营 64 个固定种子，共 1,920 次完整自动挑战。破关行行军通关 120→183/320，死战 5→57/320。死战陷阵营、银翎卫仍各仅 2/64。对局没有移动端或真人胜率结论。
- `node test/pc-endurance.mjs --seconds=21 --out=<dir>` sequential desktop samples only. Rerun longer for sustained performance. No device or production deployment was tested in this pass.

按 [QUALITY-CHECKLIST.md](../docs/QUALITY-CHECKLIST.md) 验收。自动项由 `node tools/quality.mjs FiveRegiments` 测量并写入本文件；人工和真机项没有跑过的写「未运行」。

Checked against QUALITY-CHECKLIST.md. The automatic items were measured by `node tools/quality.mjs FiveRegiments`, which writes
this file; items by hand or on a device are marked not run until someone runs them.

## 7.2.5 移动端高画质启动 · High-quality mobile startup (2026-12-13)

iPhone 15 Pro Max Safari 在强制高画质启动时曾于整备阶段失去自动化会话。仅限制解码并发后仍能复现。未取得系统内存终止记录，无法据此确定 Safari 的退出原因。

县城标题页使用 14 个场景 GLB 和 6 个角色或坐骑 GLB。共 60 张内嵌 JPEG，按原尺寸 RGBA8 换算约 456 MiB。高画质移动端 WebGL2 改为并行下载、逐个解码，使用白鹭离屏目标逐张上传原图。只有在 7.2.5 的 `renderer.info.textureResidency` 记录到完整尺寸及 mip 链的字节增量后才关闭解码位图。保留压缩原图以便 WebGL 上下文恢复。标题相机看不到的门楼、马厩和草车仍投射阴影，进场前补齐其原始贴图。转场时按引用释放不再使用的场景模型。未更改画质选择、像素比、阴影尺寸或模型细节。

桌面 Edge、Apple M4 Pro、ANGLE Metal，932 × 320 触屏模拟，DPR 2，高画质，种子 7。对照同一引擎下限流前的包 `12f88a292220` 与正式包 `c78ea1acafef`。表中统计的是应用可观测的并发量、位图和引擎材质纹理分配，不代表系统进程的物理内存峰值。

| 标题就绪 | 优化前 | 优化后 |
| --- | ---: | ---: |
| 同时解码的 GLB 峰值 | 20 | 1 |
| 同时等待的位图请求峰值 | 64 | 7 |
| 仍打开的解码位图 | 63 | 3 |
| 材质纹理驻留字节 | 522,911,668 | 499,143,952 |

固定菜单帧的 1864 × 640 截图中，1,192,960 个像素有 17 个 RGB 值不同，其中 3 个像素的通道差值超过 8。实测触发 WebGL 上下文丢失再恢复，51 张场景与角色贴图重新解码，恢复前后材质纹理驻留字节一致。两条路线分别进入征途、破关行，验证战斗 HUD、暂停和继续。303 项单测及正式包完整性校验通过。

iPhone 15 Pro Max Safari 在正式包 `?lang=zh&quality=high&seed=7` 下启动、选人、整备、出阵并进入战斗通过，单次启动记录 4.859 秒。此前默认画质路线也已通过。两次真机测试均确认测试页关闭并恢复原方向。单次记录不作为稳定帧率或重复启动结论。

## 7.2.5 场景几何复用 · Stage geometry reuse (2026-12-13)

白鹭 7.2.5 的 `RenderList3D` 在同一场景内可将几何和材质相同的物件自动合批。墙体、顶盖、坡道、台阶和出口标记现按长宽高及两轴 UV 倍数复用几何。每组 UV 只缩放一次。每个物件保留自己的位置、转角、阴影和出口状态。离场时与地面一同释放本场资源，跨场复用的扫描材质仍由原缓存管理。

以升级引擎后、游戏侧修改前的代码为基线。使用真实引擎、相同的标准材质占位和高度 90 的正交相机，从 (0, 60, 60) 看向原点。所有建筑均在视锥内。统计只包含建筑、出口及道路，不含地形、人物、GLB 装饰和纹理。字节数是去重后各几何属性与索引数组的总长度。

| 场景 | 物件数 | 独立几何数 | 几何字节 | 不透明列表项 | 投影列表项 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 王城宫前 | 26 | 26 → 2 | 21,840 → 1,680 | 26 → 2 | 26 → 2 |
| 照夜内城 | 31 | 31 → 15 | 29,708 → 16,268 | 31 → 31 | 11 → 11 |
| 石门关 | 27 | 27 → 13 | 26,348 → 14,588 | 27 → 27 | 7 → 7 |
| 赤旗粮仓 | 27 | 27 → 13 | 26,348 → 14,588 | 27 → 27 | 7 → 7 |

王城宫前 13 段墙和 13 段顶盖合为两批。三个远征场景的重复物件数未达到默认合批阈值，收益来自减少独立几何分配。实际对战的可见物件数随相机变化，以上是渲染列表对照，不能据此推算真机帧率。

四个场景逐物件核对顶点属性、索引、世界变换、阴影标志、材质参数、出口开关和碰撞布局，前后摘要一致。新增 `test/stage-structures.test.mjs` 覆盖真实渲染列表、UV、出口切换和场景独立释放。

## 测量环境 · Where it was measured

- 日期 · Date: 2026-11-29
- 浏览器 · Browser: 无头 Chromium 157.0.8103.6，SwiftShader 软件渲染（没有显卡） · headless, software rendering, no GPU
- 机器 · Machine: Linux 容器 · a Linux container, win32 x64, Node v26.7.0
- 首屏一项的限速 · Start-up throttling: 下行 10 Mbps、上行 5 Mbps、往返 40 ms，CPU 降速 ×4 · down 10 Mbps, up 5 Mbps, 40 ms round trip, CPU slowed ×4
- 帧时间是软件渲染下的数字，只说明无头环境里的情况，不代表真机 · Frame times are from software rendering and say nothing of real devices.

## 结果 · Results

| 编号 · Item | 标准 · Standard | 方式 · How | 结果 · Result | 测量 · Measured |
|---|---|---|---|---|
| T1 | 触屏走完主流程 · The whole game by touch | 真机 · device | 未运行 · not run |  |
| T2 | 触控区 ≥ 44×44 CSS px · Touch targets ≥ 44 × 44 CSS px | 自动 · automatic | 达标 · pass | 7 controls, all at least 44×44 |
| T3 | 不误触下拉刷新和双击缩放 · No pull-to-refresh or double-tap zoom | 自动 · automatic | 达标 · pass | overscroll held, touch-action none, double-tap zoom off |
| F1 | 桌面帧时间 p95 ≤ 16.7 ms · Desktop frame time p95 ≤ 16.7 ms | 自动 · automatic | 不达标 · fail | p95 83.4 ms over 62 frames |
| F2 | 中端手机帧时间 p95 ≤ 33 ms · Mid-range phone frame time p95 ≤ 33 ms | 真机 · device | 未运行 · not run |  |
| L1 | 首屏 ≤ 3 s（10/5 Mbps、40 ms、CPU ×4） · Start-up ≤ 3 s (10/5 Mbps, 40 ms, CPU ×4) | 自动 · automatic | 达标 · pass | 1.6 s to the first playable screen, 2.7 MB |
| O1 | 横竖屏与窗口尺寸 · Orientation and window sizes | 自动 · automatic | 达标 · pass | 1280×800, 390×844, 844×390, 768×1024 and live resizing: fits, no errors |
| I1 | 中英文全可切换，英文下无中文 · Both languages; no Chinese left in English | 自动 · automatic | 达标 · pass | html lang "en", no Chinese in page text or names |
| I2 | 画布上的字也随语言切换 · Words drawn on the canvas follow the language | 人工 · by hand | 未运行 · not run |  |
| I3 | 长英文不溢出 · Long English does not overflow | 自动 · automatic | 达标 · pass | no page text cut off at 390 px in English |
| A1 | 键盘可到达控件，焦点可见 · The keyboard reaches controls; focus shows | 自动 · automatic | 达标 · pass | Tab → "破关行" (owned active descendant) |
| A1m | 只用键盘走完主流程 · The whole game by keyboard alone | 人工 · by hand | 未运行 · not run |  |
| A2 | 读屏读出主要按钮 · A screen reader names the main buttons | 自动 · automatic | 达标 · pass | 7 named controls, e.g. button "征途", button "破关行", button "自由对决" |
| A3 | 尊重 prefers-reduced-motion · prefers-reduced-motion is honoured | 自动 · automatic | 达标 · pass | the code reads prefers-reduced-motion or offers a setting |
| S1 | 存档损坏不崩溃 · A broken save does not crash | 自动 · automatic | 达标 · pass | unreadable text; started without an uncaught error (keys: five-regiments) |
| S2 | 存档版本不匹配不崩溃 · A save of another version does not crash | 自动 · automatic | 达标 · pass | a save from a newer version; started without an uncaught error (keys: five-regiments) |
| S3 | 存储不可用不崩溃 · Refused storage does not crash | 自动 · automatic | 达标 · pass | storage refused: started without an uncaught error |
| S4 | 存档出问题时提示并可重开 · A save problem is told and a fresh start offered | 人工 · by hand | 未运行 · not run |  |
| E1 | 无控制台错误 · No console errors | 自动 · automatic | 达标 · pass | 0 errors |
| E2 | 资源失败有错误界面和重试 · A failed file shows an error and a retry | 自动 · automatic | 达标 · pass | 68 files refused; no uncaught error; offers to try again |
| E3 | 切到后台再回来不出错 · Hidden and shown again without errors | 自动 · automatic | 达标 · pass | no errors; the game or the engine loop watches visibility |
| E4 | 切回后声音和计时正常 · Sound and timers right after coming back | 真机 · device | 未运行 · not run |  |

自动项不达标 · Automatic items failing: F1。真机项（T1、F2、E4）和人工项（I2、A1m、S4）未运行，除非上表另有记录 · Device and by-hand items were not run unless the table says otherwise.

## 人工与真机结果 · By hand and on devices

- A1m、S4：由本目录的 `test/accept.mjs` 在无头 Chromium 里覆盖——只用键盘走完标题、设置、一局和结算，存档改坏后标题显示提示并重新开始。没有由人另做，也没有用真读屏。 · Covered by this folder's acceptance script in headless Chromium: the whole path by keyboard, and the notice after a broken save. Not done again by a person, nor with a real screen reader.
- T1、F2、E4、I2：未运行 · not run.

## Stonegate WebGL2 on Windows · 石门关 Windows 真机复验

2026-11-25 · Edge 158.0.4370.33 · RTX 5090 Laptop · ANGLE D3D11 · 1280 × 720 · KHR_parallel_shader_compile

Each version ran in a fresh Edge session. Start the expedition as Vanguard, seed 31, medium quality. Clear Stonegate, turn toward the exit and ride through the gate. Both runs ended in victory. The first color draws batching eight pines and eight rocks used the prepared geometry, material and shader variants, including shadow reception.

两个版本分别使用全新 Edge 会话。选先锋、中画质、种子 31 进入行军，清敌后转向出口，穿过石门关。两次均获胜。松树和岩石分别首次达到 8 个可见实例时，实际颜色绘制使用的几何、材质和着色变体均与预热匹配，并保留了接收阴影的变体。

| Game version · 游戏版本 | Preparation elapsed · 预热总耗时 | First pine batch after clear · 清敌后松树首批 | First rock batch after clear · 清敌后岩石首批 | Draw-time links / LINK_STATUS from clear to victory · 清敌至胜利的绘制期链接／查询 |
| --- | ---: | ---: | ---: | ---: |
| [#235](https://github.com/cnedwin/PortedGamesEgret/pull/235) · temporary instance meshes / 临时实例网格 | 300.3 ms | 0.4 ms | 0.6 ms | 0 / 0 |
| [Engine #458](https://github.com/cnedwin/Egret_rebuild/pull/458) · ordinary meshes / 普通网格 | 322.3 ms | 0.8 ms | 0.4 ms | 0 / 0 |

Preparation elapsed includes asynchronous completion during loading. Each first-batch time measures the CPU submission for the entire World3D render containing that batch. These are single observations for each version. On #235, pines had already batched once during combat (0.6 ms CPU submission, zero links and zero status queries). On the updated copy both props first batched after the fight. Other programs linked earlier in both runs.

预热耗时包含加载期等待异步链接完成的时间。首批耗时取首次合批所在整次 World3D 绘制的 CPU 提交时间。每个版本各记录一次有效实跑。#235 在清敌前就曾首次合批松树，CPU 提交为 0.6 ms，链接和状态查询均为零；新版两种道具均在清敌后首次合批。两个版本的战斗早段另有其他程序发生链接。

For visual comparison, hold the game clock and camera at the wide-field and gate-turn views. Across versions all 921,600 RGBA pixels per view matched with directional shadows enabled and with them disabled. Disabling shadows changed 38,392 pixels in the wide view and 437,238 in the gate view on each version. Re-enabling shadows restored both original images exactly.

画面对照固定游戏时钟，分别拍摄全景和转向关门两个机位。每个机位的 921,600 个 RGBA 像素在新旧版本间完全相同，开、关定向光阴影均通过。两版关闭阴影后，全景均有 38,392 个像素变化，关门机位均有 437,238 个；重新开启阴影后逐像素复原。

## 2026-11-28 V1–V5 真机验收 · Physical-device validation

引擎快照 / Engine: 7fb371acb8bab254cf1c49b9da0ac0eed0c06fb4, official vendor. The newer #575 merge appeared during acceptance; this release retains the measured pin rather than changing the runtime after device qualification. / 验收期间主干新增 #575，发布保留已完成设备验收的固定版本，避免在最后更换未经复测的运行时。

| 环境 / Environment | 采样 / Intervals | p95 | Max | >50 ms | 实际流程 / Route |
| --- | ---: | ---: | ---: | ---: | ---: |
| Windows, RTX 5090 Laptop GPU, Edge, 1280×800, high | 860 | 4.3 ms | 8.3 ms | 0 | Natural duel, pause and relock, settlement 18.9 s |
| Samsung Galaxy Z Fold7 SM-F966U1, Android 17, Chrome 158, Adreno 830, 873×325, medium | 845 | 16.7 ms | 33.2 ms | 0 | Touch duel, outside-drag, 3-contact release, pause/resume, settlement 16.1 s |

两条实机路线使用正常游戏操作；均为自然战败，未修改生命值、能量或模拟器。计时段没有截图，设备控制恢复；浏览器注入输入不等同人工手指。 / Both routes use normal gameplay input and end in natural losses without gameplay-state edits; timing excludes screenshot capture. Browser-generated input on the actual devices is not human input. Device state restored.

九种浏览器屏幕规格（含 Fold7 外屏 873×325）63 个流程检查点、9 个最终状态无报告错误或警告；目检后修复窄屏 HUD 覆盖，额外实拍三种竖屏确认标题四模式与三个底部按钮均可见，实际高度 48 CSS px。 / Nine simulated screen profiles: 63 route checkpoints and nine final states, zero reported findings. Visual HUD overlap corrected; three additional portrait title checks confirm all seven controls with 48 CSS px height.

独立 error-accept.mjs 实际阻断进场资源，验证原生错误/重试及画质低、高往返。原生触控与鼠标锁定专项通过。 / The failure/retry and quality-tier round trip, native touch and pointer tests passed. The initial Edge capture exception was addressed via an explicit click-release lock request; engine internals remain unproven (ENGINE-NOTES #7).

自动质量工具的 SwiftShader F1 不达标（p95 129.2ms, 51 intervals），旧历史软件结果为 383.4ms。不要把软件与真实设备直接混为同一性能指标。本次其他自动项通过，包括 L1 1.5s、3.4MB。 / Automatic SwiftShader F1 remains below target; hardware results above are separate. Other automatic items pass, including L1 1.5s and 3.4MB. Hardware data are short route samples, not exhaustive campaign or GPU-completion measurements.

未测 / Not run: complete campaign on hardware, physical gamepad, screen reader output, Safari/Firefox/WeChat, physical phone portrait or all quality tiers. No unverified engine cause is claimed.

## 2026-11-29 完整首屏、名称与呈现 · Full title startup, name and presentation

引擎 / Engine: `212972678e633b1f3667f345d0646b0fba907ee1` (official generated vendor). The display title is now 帝国竞技场 / Imperial Arena; the existing folder, link and saved data key remain unchanged.

**受控冷启动对照 · Matched cold startup.** Windows RTX 5090 Laptop GPU (ANGLE D3D11), hardware Chrome 157, 1280×800/high/WebGL2, fresh browser contexts, same local no-store HTTP server and CDP 40 ms/100 Mbps profile. Full title means all five figures, complete high-quality scene and two rendered frames, not a loading placeholder. The former public cold samples were about 9.66–10.67 s; public network latency varies and these are not the controlled A/B numbers.

| 指标 / Metric | 旧版 / Previous, two runs | 单入口及预热候选 / Bundle + preparation, two runs |
| --- | ---: | ---: |
| 完整标题就绪 / Full title readiness | 7693.5 / 7728.4 ms | 2911.5 / 2680.2 ms |
| 首个美术请求 / First asset request | 4530.3 / 4534.1 ms | 504.2 / 292.6 ms |
| 点出阵至 HUD 后两帧 / Confirm to fight HUD + two frames | 529.7 / 518.8 ms | 546.8 / 528.9 ms |
| 首屏最长 RAF 间隔 / Longest startup RAF gap | 1095.8 / 1096.0 ms | 354.2 / 350.0 ms |
| 同步 LINK_STATUS 查询总耗时 / CPU link-status query total | 1640 / 1654 ms | 158.8 / 153.2 ms |
| 最大单次 LINK_STATUS / Largest synchronous query | 255.0 / 252.9 ms | 57.4 / 51.7 ms |
| UI 后端模块加载 / UI backend module import | — | 6.0 / 5.4 ms |

首屏耗时缩短约 62–65%；仍有约 350 ms 启动长帧。原图和高画质资源均保留：首屏 34 个美术请求约 18.21 MB；其中 14 个场景道具 GLB 13.09 MB、6 个角色/马 GLB 4.33 MB。将 384 个游戏与正式引擎模块合为约 1.66 MB 的静态 ESM，保留正式导入表和独立天空 worker。仅预取首屏真实依赖，下载和模型解码可以重叠。候选实际调用 268 次 bufferData（16.94 MB），与旧版相同；74 次 texImage2D 的 CPU 调用累计 200.4 / 209.4 ms。GLB 解码、资源上传和场景构建并发，不能相加成总耗时，亦不能把 WebGL API CPU 调用等同于 GPU 执行。未把等待转移到点出阵后。 / The measured bundle candidate shortens full readiness by roughly 62–65% without reducing title assets or resolution. Residual startup gaps remain. Resource/decoding spans overlap; WebGL CPU call times are not GPU-completion measurements.

呈现 / Presentation: decorative light uses a bounded smooth decay, transient notices retain their original display duration with a softer tail, and decorative camera shake is attenuated with a reduced-motion path. No changes to simulation rules, hit determination, numbers, animation data or the default game clock. / The changes concern visual comfort rather than actual combat timing. They are not a claim of matching a mature commercial action game.

复跑 / Reproduce: `npm ci && npm run bundle` in this game; `node --test test/bundle.test.mjs` validates the generated entry and its source hashes without installing build dependencies. Fresh contexts can open `?quality=high&seed=3&lang=zh&startup-profile=1` and inspect `window.egretGame.startupTrace`; measure full ready and the normal menu-to-game route independently. Engine preparation limitations are recorded in ENGINE-NOTES #8.

**最终名称及高画质设备路线 · Final named build, high quality hardware routes (local static server).**

| 设备 / Device | 完整标题 / Title wall time | 战斗间隔 / Intervals | p95 | Max | >50 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Windows RTX 5090 Laptop, Edge 1280×800/high | 5.30 s | 871 | 4.3 ms | 5.0 ms | 0 |
| Samsung Galaxy Z Fold7 SM-F966U1, Android 17, Chrome 158, Adreno 830, 873×325/high | 1.94 s | 874 | 16.7 ms | 33.3 ms | 0 |

PC: native menu, Chinese/English titles, selection/loadout, pointer lock and relock, pause/resume, natural settlement (loss, 14.27 s). Fold7: native title/settings, joystick outside capture and release, three-contact input and release, pause/resume, natural settlement (loss, 16.12 s), no reported exceptions. Fold7 did not expose `KHR_parallel_shader_compile`; startup trace: 34 downloads (917.9 ms first-start to last-end), 20 GLB decodes (652.0 ms span), stage construction (984.2 ms), overlapping. This is actual hardware driven via browser automation, not manual player ratings. Local phone route does not establish the public internet cold-cache download time or a matched old phone high-quality comparison. / 两台实机均完成自然结算，未改状态或数值，未测整条征途和物理手柄。没有在该采样段截屏；设备连接和先前状态已恢复。

最终回归 / Final regression: 216/216 Node tests, 21 browser acceptance checks, error retry and quality change, pointer and touch acceptance passed. Engine multi-screen verification reports all nine profiles and 63 route checkpoints passing. The title baseline alone was intentionally updated for the new title after review. Automatic SwiftShader p95 is 95.7 ms (60 intervals, F1 fails); the remaining measured automatic checks pass. / 软件渲染未达到桌面 F1，不能以真实硬件的数据替换其自动结果。

## 2026-11-29 节奏与视听呈现 · Virtual tempo and audiovisual presentation

正常交互模式的真实运行时钟调整为 0.90×，固定步长、规则、数值和存档完全保留；固定截图及自动测试路径仍按原速度。移动及其它局内进程亦按统一虚拟时间推进。界面与镜头时钟保持真实时间。模型验证中，稳定显示调度最多增加一显示帧的输入等待，不能称为零额外延迟。 / Normal interactive game time is uniformly 0.90×; the original fixed step, values, save format and rules remain. Deterministic captures and test routes retain the original time; UI/camera retain wall time. Stable scheduling can add one display frame of input wait; no claim of zero latency.

| 设备 / Device (actual local web route) | 旧版 4 s 时间比 / Previous virtual ÷ wall | 新版 / Final refined |
| --- | ---: | ---: |
| Windows / RTX 5090 Laptop / Edge, 1280×800 high | 0.9993 (3.99999/4.003 s) | 0.8994 (3.60/4.0026 s) |
| Galaxy Z Fold7 / Android 17 / Chrome 158 / Adreno 830, 873×325 high | 0.9989 (4.00/4.0044 s) | 0.8972 (3.60/4.0125 s) |

Normal browser inputs, no simulation-state change. PC final narrowed-ribbon route: 833 sampled intervals, p95 4.9 ms, max 19.5 ms, 0 over 50 ms; previous same PC route 864 intervals, p95 4.3 ms, max 8.2 ms. Native menu, pause freeze, pointer lock/relock and natural settlement passed. Fold7 touch ownership, multi-contact release, pause/continue and actual natural result screen passed; see the matched sampling below.

**独立呈现验证 · Independent presentation evidence.** Across five motion sets, neutral loop-end angular difference fell from 9.66° to ~0.001° (sampled pose, not physical foot motion). Adjacent-frame checks cover the seam on six neutral clips. Desktop Node microbench, 6 × 50,000 actor frames with warmup and identical captured data: normal phase 3.607→3.720 μs/actor-frame, artificial seam-concentrated phase 3.711→5.112 μs. These are not mobile CPU timings. PC normal visual route recorded 9 new decorations, peak 1; an independent skill-visual route emitted 6, peak 3, with visibly thinner halo in two third-person stills. First-person camera can occlude the ornament. Six high/three low slots share static motifs; reduced motion suppresses the added decorative motion. No new model, texture, dynamic mesh upload or shadow pass. Floating feedback reuses the existing pool. / 以上是具体呈现指标，并非商业游戏质量或真人手感的等价结论。

35 original synthesized one-shot samples (551,360 values): 31 values outside ±1 before mastering, 0 after; peak 1.1034→0.88, all terminal values zero. 20 samples require no change. Existing volume, music loops and event timing remain. No live loudspeaker listening test was made. / 音频数值回归不等同真人实听。

**Fold7 帧抖动排查 · Phone cadence investigation.** Same physical Fold7, high, WebGL2, identical local assets, old verified published bundle SHA vs final bundle, screenshot-free active-play samples after pause/resume. All final routes actually reached a natural result. An earlier automation attempt tapped during the result transition and returned to title; it was rejected, not counted as acceptance.

| 路线 / Route | Samples | p95 | Max | >50 ms |
| --- | ---: | ---: | ---: | ---: |
| Previous exact bundle, same matched route | 341 | 33.2 ms | 33.3 ms | 0 |
| Final, first matched run | 209 | 49.6 ms | 99.5 ms | 1 |
| Final, rested normal motion (1746×650 actual render) | 382 | 33.2 ms | 49.7 ms | 0 |
| Final, page-only reduced-motion emulation | 213 | 49.8 ms | 132.6 ms | 1 |

Normal rested sample: 31 intervals while the decorative pool was active, p95/max 33.2 ms; 351 inactive, p95 33.2 ms and max 49.7 ms. In first matched run, all 11 ≥40 ms frames occurred while decoration was inactive. Disabling the added decorative motion (verified 0 emissions) did not reliably remove the intermittent longer frames. The phone reports thermal status 0 at both ends of the rested normal route and 0→1 in the subsequent reduced-motion route. This is a confound, not proof of identical conditions or a thermal root cause. Early four-second route peaks were 82.8 ms (old), 99.5 ms (first new), 66.3 ms (rested normal), and 66.4 ms (reduced). The evidence does not establish a causal engine or demo subsystem defect. Keep quality and the bounded decoration pool; further browser/render-stage profiling needed if long frames recur. / 间歇抖动仍存在，不宣称性能完全无回退或根因已修复。所有租约已恢复并释放。

Final regression: 233/233 Node tests, 21 browser acceptance checks including all original goldens (no replacement or threshold changes), pointer/keyboard, routed touch and error/retry/quality switch passed. Reviewed candidate screenshot differences: title 0.01%, choose 0%, fight 1.43%. Automatic SwiftShader F1: 112.4 ms p95 over 55 intervals, remains failing (prior 95.7 ms), separate from hardware. Other measured automatic items pass including 4 viewport sizes, language, storage and recovery. Full campaign, physical gamepad, actual reader audio, real speaker listening, physical iPhone and other browsers not covered. / 此轮没有重跑九屏完整路线，使用现有截图与自动四屏/转屏检查。

## 2026-11-29 动作连续性与移动长帧 · Pose continuity and mobile frame investigation

五套现有真实 GLB 角色与动作数据：最终独立头部显示旋转在普通移动起停、转向的最大相邻帧角差 15.84°→8.20°；既有其它表现状态切换 5.52°→4.17°。其它被测骨骼位置、旋转及头部原点完全相同，原动作事件、虚拟 0.90 时间、数值与规则未改变；标题、骑乘及已有近脸锚定路径保留原样。测试不代表所有技能完整新动作或正面近景。菜单固定目标60Hz首帧位移 3.278%→0.192%，90%落位 1.167→1.033s，减少动效直接固定构图。非交互入场/结束提示牌维持原安全区、时长、文字和即时可读性。 / These scoped animation-presentation changes reduce measured orientation discontinuities without retiming the original authored events. They are not a new full motion-capture library or a commercial-quality equivalence claim.

| 实际设备与路线 / Actual device, local static game | 虚拟时间÷真实时间 / Clock ratio | Samples | p95 | Max | >50 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| RTX 5090 Laptop/Edge, 1280×800 high, final normal | 0.8999 | 876 | 4.3 ms | 8.4 ms | 0 |
| Fold7, old exact published bundle, Chrome trace | 0.8996 | 499 | 16.7 ms | 33.2 ms | 0 |
| Fold7, new, bounded trace + official timing | 0.9018 | 452 | 33.2 ms | 49.8 ms | 0 |
| Fold7, new, no engine timing or Chrome trace | 0.8986 | 392 | 33.2 ms | 49.6 ms | 0 |

Fold7 is the same actual SM-F966U1 (Android 17, Chrome 158, Adreno 830, 873×325/high); timings above are the uninterrupted later play intervals, separate from entry and early four-second samples. Both old and new reach natural settlement through actual browser-generated touch; normal joystick-outside capture, three contacts, pause/resume, PC pointer lock/relock pass. No simulation-state edit. Diagnostic and uninstrumented routes are distinct, variable phone scheduling prevents an assertion of full performance equivalence. / 真机不是尺寸模拟，也不是人工操作主观评分。

**Fold7 分项实测 · Separate performance evidence.**

- Same entry rAF interval 165.8 ms reproduced on the previous and candidate builds. New aligned LoAF 155.2 ms, blocking 0; Play callback 13.8 ms (update 6.7, 2D rendering 7.0); attached World3D update 3.2 ms, render submission 1.1 ms (overlaps Play update). Trace renderer main-task union 29.82 ms; graphics service CrGpuMain nested WebGL CPU work 43.37 ms (old 43.77). These lanes overlap; none is GPU completion or present latency.
- Early play: previous peak 99.4 ms, candidate traced peak 66.3 ms; the latter has LoAF 68.3 ms, Play callback 5.2 ms, World3D update 1.5 / render 0.8 ms; main-task union 5.87 ms, graphics service WebGL 28.87 ms. The separate uninstrumented final run still records 99.5 ms in the early window. Do not claim the occasional long frame is fixed or caused by the new animation. In later steady samples no >50 ms. / 偶发早期帧仍存在，未证实 GPU 硬件执行或合成呈现根因。
- Independent entry listener: 97.8 ms LoAF, pointerup 93.7 ms, 289/523 CPU samples in glTF `copyElements` with accessor/geometry stack, not elapsed-time attribution. This is separate from the rAF/graphics-service windows. A proposed validated fast copy remains open in ENGINE-NOTES #9.
- Opt-in only: `?frame-profile=1` exposes `egretGame.frameProfile()` with two bounded (2048 each) official CPU timing streams. Compare the callback timestamps, do not sum overlapping phases; never treat CPU submit as GPU completion. The short private Chrome trace (27,979,393 B, no loss reported) is scoped before entry through the early play window; no full trace committed. Old trace was truncated but recoverable complete prefix events and marks were aligned. Device leases restored.

Final regression: 243/243 Node, 21 strict browser acceptance checks; pointer, touch, resource error/retry and quality switching passed. Original screenshot references retained. Independent PC visual sequence confirms five actual sampled views of menu/selection/ordinary movement-to-stop; no newly observed head/body clipping at those views, not a complete skill-animation or front-face test. Automatic SwiftShader F1 is 158.3 ms p95 (41 intervals, fails; previous 112.4 ms); other measured automatic items pass, including the four viewport/live resize, language, storage and error checks. Physical hardware, software emulation and human judgments remain distinct. / 未测全征途、物理手柄、完整动作及正面近景、真实扬声器及其它手机浏览器。

## 2026-11-29 GLB 访问器与角色展示 · GLB accessor and character presentation

同一批 8 个实际游戏 GLB（13,722,732 B，216,380 顶点、995,886 索引、422 骨骼），7 轮/模型，固定图像替身：未修改引擎 `f5338c1c` A1 136.76 ms，候选 `f4fbe43e` B 91.79 ms，A2 142.11 ms（各模型解码时间中位数之和，减少 32.9%–35.4%）；源文件及全部被测输出指纹一致，独立缓冲区双向修改验证通过。只隔离加载器 CPU，不含实际图片解码、GPU 上传或总加载。 / Same real assets and controlled image stub, summed per-asset median CPU decode, not an end-to-end loading or device frame-rate claim.

| Samsung Fold7 real device, high / 873×325 CSS, WebGL2 | Main before | Packed-copy candidate |
| --- | ---: | ---: |
| First pointerup EventDispatch | 91.313 ms | 57.889 ms |
| Aligned LoAF / blocking | 94.4 / 44.3 ms | 62.3 / 11.4 ms |
| CPU samples with copyElements stack | 327/541 | 169/348 |
| Click-to-stage-ready | 1051.7 ms | 1054.1 ms |
| Early four-second peak frame interval | 116 ms | 116 ms |
| Later intervals, p95 / max / >50 ms count | 16.7 / 16.7 / 0 | 16.7 / 41.5 / 0 |
| Virtual time / elapsed time | 0.8925 | 0.8952 |

Same SM-F966U1 / Chrome 158 / Adreno 830, real routed touch, seed and path, high quality, thermal status 0, one paired trace. Both runs reach settlement normally without altering game state. The measured parser task is shorter; other GPU-service/browser scheduling intervals remain, notably the candidate 132.6 ms entry interval and 91.2/116 ms early intervals. Their aligned main tasks are not equivalent to the complete frame gap, and graphics-service CPU time is not GPU completion or display presentation. / 未证实总载入变快或所有长帧消除。

展示层采用五个真实既有角色的循环待机采样、独立错相与 0.35 s 淡入，仅在标题/选营运行，固定画面/减少动效保持精确原姿态。五个被测上身展示角差约 3.82–3.89°，相邻帧最大 0.33–0.40°；被测腿部、固定位置和游戏时钟不变，骑乘展示也保留位置。没有替换武学/受击动作库、技能事件或判定。 / The independent preview clock and masked captured-idle layer animate display poses only; no claim of newly authored combat clips or new contact animations.

Candidate game: 247/247 Node tests, 21/21 existing browser acceptance checks (original goldens retained), pointer, routed touch, load failure/retry and quality-switch checks passed. Real Windows / Edge / RTX 5090 Laptop, high 1280×800: normal interactive route to settlement, mouse pointer lock/relock, pause/resume; 882 later intervals p95 4.3 ms, max 4.7 ms, no >50 ms; clock ratio 0.8999. This run overlapped other host checks and is a functional check, not a definitive performance equivalence claim. / 仍未覆盖完整征途、物理手柄、所有技能的动作及真实扬声器、iOS/Safari。

补充实体 PC 展示检验：真实 Edge、1280×800 高画质标题，间隔约 650 ms 的两次采样中，五个模型头部展示旋转改变 1.29°、4.88°、3.00°、1.35°、3.22°；减少动效对照 0–0.005°，均无页面错误。两组画面已留底。此项只验证展示动画实际运行，不是实战动作库验收。 / Physical PC preview samples confirm visible independent idle in normal motion and effectively static reduced motion, without errors.

Latest-main integration candidate `b078372939362d0d7df98b976ea3f64fe05ae3b7` (engine PR #587, pending main merge at the time of measurement), official vendor and matching bundle: 247/247 Node, 21/21 browser acceptance, unchanged screenshot reference thresholds, pointer/touch/error/retry and quality-switch checks. Real PC/Edge/RTX 5090, high 1280×800: 871 later samples, p95 4.3 ms, max 8.3 ms, >50 ms zero, clock 0.9033; actual Fold7/Chrome 158/Adreno 830, high 873×325: 471 later samples, p95 16.7 ms, max 33.2 ms, >50 ms zero, clock 0.8973. Both reached natural settlement and pause/resume; Fold7 also passed capture outside the joystick and multi-contact release. Early mobile frames still reached 133.3 ms at entry and 115.9 ms after entry; the untraced run cannot attribute these to a subsystem. Hardware and concurrent host/software results are separate. / 新主干集成候选的真机与自动回归通过，实际首战仍有独立长帧，未宣称全部消除。

Latest candidate automatic quality re-run after the competing local engine gate: software SwiftShader F1 still fails (87.6 ms p95 over 61 intervals; previous concurrent sample 241.6 ms/31). All other measured automatic checks pass, L1 1.6 s / 2.7 MB. This remains software-rendered, not RTX 5090 or Fold7. / 分开记录本机软件渲染失败，不把真机结果或本次变化作为软件性能达标。

## 2026-11-29 首战解码任务切分 · First-stage decode task scheduling

The latest integrated candidate (`f4b5b54fd36f8b2b7b4ac8f78b34b01b929b4218`, after Play audio module integration) was used for both Fold7 traces. The game prefetches the same character bytes, but its entrance had launched multiple resolved GLBs in a single microtask burst. The per-stage FIFO now gives each character decode a browser task; asynchronous images and downloads overlap, the same loading UI and resources complete before the real fight starts. Title/selection and map prop loading do not use this queue. No simulation or event timing change.

| Same Fold7 route (real device, 873×325/high/WebGL2) | Before queue | With queue |
| --- | ---: | ---: |
| First pointerup dispatch | 70.352 ms | 6.796 ms |
| Largest outer renderer-main task with GLB decoder | 70.549 ms | 47.151 ms (second 26.096 ms) |
| Outer renderer-main tasks >50 ms before HUD | 1 | 0 |
| Actual pointerup start → HUD | 591.90 ms | 521.95 ms |
| Controller before-go mark → HUD | 1131.3 ms | 1046.7 ms |
| Later p95 / max / >50 ms | 33.2 / 49.7 / 0 | 16.7 / 33.2 / 0 |
| Four-second early peak interval | 66.3 ms | 116.1 ms |
| Virtual time / elapsed time | 0.9018 | 0.8968 |

Single matched pair; controller mark includes input delivery. The candidate entrance no longer places decoder samples in pointerup; two actual separate decode tasks have 161/277 and 91/149 copyElements stack samples. Maximum decoder-associated callback-arrival gap is 50.5 ms (previous 73.3), and an individual asset can still exceed budget on other hardware. This does not move a >50ms decoder task into a later fight frame, but it does not eliminate all frame gaps: 182.3 ms entry rAF aligns with LoAF 194.2 ms/blocking 0, multiple renderer-main tasks 52.17 ms total, CrGpuMain WebGL service spans 47.23/35.0 ms; another early 116.1 ms interval aligns with LoAF 121.7, Play 6.7 ms, World3D 1.8/1.0 ms, main 7.49 ms, service spans 43.64/24.03 ms. GPU service CPU spans overlap other lanes and are not hardware GPU completion. The initial resource upload/text stage also retains a separate LoAF; no new root cause established for that stage. / 仅确认同一批模型的同步任务切分有效，未把浏览器图形服务、合成和纹理上传停顿算成解析问题已解决。

Both actual-device runs reached natural settlement with touch capture beyond the stick, multi-contact release and pause/resume; handset lease restored. The queue unit tests prove independent launches, overlapping async image work and per-item failure/retry, independent stage ownership. / 不改变画质、存档、内容、虚拟0.90钟与判定。

Queue candidate: 250/250 Node, 21/21 unchanged browser acceptance, original screenshot thresholds retained (title 0.00%, choose 0.73%, fight 0.41% diff), pointer, native routed touch, error/retry and quality switching passed. Physical PC/Edge/RTX 5090 Laptop high 1280×800: 864 later intervals, p95 4.3 ms, max 4.3 ms, no >50 ms, clock 0.8992, natural settlement with lock/relock and pause. Fold7 profile above remains device-generated input, not human play or perception testing. / 完整征途、物理手柄、所有技能动作与真实扬声器、iOS/Safari仍未覆盖。

## 2026-11-29 正式主干独立发布验收 · Official-main-only release acceptance

Final release uses the official engine main `7643ea20735a7d4e314ee0d778e64a103c5a1e9c`. The game's queue and preview changes are included, **engine PR #587 remains a separate candidate and is not in this vendored revision**. The copied Gltf3D emission matches the official built file (excluding source-map trailer), and has no candidate bulk-copy path. / 正式版不带未合并引擎修复，单独验证游戏侧队列。此前候选引擎的 A/B 数据为引擎 PR 证据，不属于公开发布版指标。

Actual Fold7, same high 873×325 CSS, Chrome158/Adreno830, traced: pointerup 14.058 ms with zero decoder stack samples; two separate outer decoder tasks 52.195 and 34.025 ms; one pre-HUD >50 ms LongTask (52.2 ms, LoAF 53.1/blocking 3). Pointerup start→HUD 336.211 ms, controller mark→HUD 810.3 ms (single runs, not a claimed causal total-load reduction). Later 552 intervals p95/max 16.7/16.7 ms, no >50 ms; clock 0.9033, four-second peak 99.5 ms. Natural settlement, multi-contact, leaving the joystick, pause/resume and lease restoration succeeded. / 同批队列不再把多个GLB叠到输入任务，单个解析仍超过50ms，待引擎正式优化。

Separate entry/post-entry rAF intervals remain: 198.9 ms entry aligns with LoAF 203.9/blocking0, Play10.6 ms, World3D3.5+1 ms, main union29.59 ms and CrGpuMain WebGL56.61/35.82 ms; 99.5 ms early gap aligns with LoAF111.1/Play5 ms (backpressure), World1.8+2.2/main5.38 ms and service36.87/30.19 ms. Another independent upload/text LoAF101.2 includes Promise29+frame34.1 ms, World submit19.3 and 10.717 ms synchronous wait. These are different overlapping CPU/scheduling lanes, not GPU hardware durations or an established sole cause; keep #10 open. / 不宣称无长帧或所有性能缺口均修复。

Final local release: 250/250 Node, 21/21 original browser acceptance and unchanged golden thresholds (title/choose 0%, fight 1.42% diff); pointer, routed touch, resource error/retry and quality switch all pass. Physical PC RTX5090 Laptop/Edge high 1280×800 normal route, 868 later intervals p95 4.3 ms / max 8.3 ms, >50 count0, clock 0.8992. Automatic SwiftShader F1 remains failed, 225.0 ms p95 over 38 frames; L1 1.6s / 3.0 MB, other measured items pass. Software renderer is not hardware; report actual missed target. / 未覆盖完整征途、所有技能动作、物理手柄、真实扬声器或iOS/Safari。

## 2026-11-29 实战表现层 · In-match presentation refinement

Five owned, actual character GLBs use an independent restrained color animation driven by existing display states, and a small stylized expression on the decorative head-only channel (not on other body bones, props, contact, or camera origin). Existing action libraries, event order, rules, 0.90 clock, save data and shared troop materials are retained. Reduced motion, preview and fixed captures keep the original display. Tests pair the five actual rigs with the layer disabled and prove identical non-decorative orientations, positions, head origin, game state/time, geometry and texture references. The separate artistic orientation is bounded and settles to the original pose. No independently rigged facial morph/outfit data exists in the current assets; this does not constitute a full replacement of the authored in-match action/response clip library. / 非写实的角色独立表现层，不宣称重做实战动作库。

Existing abstract halo/star motifs now unfurl, rotate and settle in the original resource pool: same anchor, lifetime, opacity and radius budget, no new mesh, light, texture or particle count. Numeric plates retain 0.9s and 24 reused nodes but reserve nearby safe-area lanes and avoid covering the original center by default. Reflow is limited to new feedback and actual safe-area changes; motion-reduced layout remains static. Verified 873×325, 393×852 and 1280×800 test viewports, six simultaneous plates, reuse and bounded fallback. / 现有纹样、反馈卡的非交互演出改进。

Pre-integration actual-device observations on official engine 7643ea20 (not the final edition): Windows/Edge/RTX5090 Laptop physical route at 1280×800 high, 870 later frames p95 4.3/max 5.7 ms, no >50 ms, normal pointer lock/pause/settlement, 294 expressive and 1800 response display frames aggregated across actors. Fold7 SM-F966U1/Chrome158/Adreno830 physical route at 873×325 high, 530 later frames p95/max16.7 ms, no >50 ms, 158 expressive and 517 response display frames aggregated across actors, normal touch capture/multicontact/pause and settlement, lease restored. These browser/CDP input routes are physical device tests but not human subjective review. The final isolated decorative head expression was added after those local samples; final integrated runs are separate. / 先前本地真机确认角色材质和抽象纹样实际运行，头部细节的最终版将在正式引擎副本上复测。

Local candidate: 262/262 Node tests (latest head refinement); 21 original browser acceptance and unchanged goldens, pointer/touch/error/retry passed before that refinement. Standalone software F1 still fails (220.8ms p95/43 frames), L1 1.6s/2.7 MB; other measured automatic items passed. These are not hardware timings. / 记录未达标的模拟软件指标。

### 正式引擎集成最终验收 · Final official engine integration

Official main `13170e3a0ab1d5620103354950f216e5d777d596`, with #587 merged on 2026-11-29; official vendor 355 files, GLB emitted source equals the engine build and includes the validated bulk-copy path. Same Fold7 high-quality entry route with the existing per-stage queue: previous official 52.195/34.025 ms independent GLB decoder tasks → 39.737/26.760 ms; >50 ms pre-HUD outer renderer-main tasks 1→0. Dispatch 16.285 ms (zero decoder samples); actual pointerup→HUD 374.704 ms, before-go control mark→HUD 1016.7 ms. One comparison each; no claim overall loading time improved. The 165.8 ms first-four-second maximum and other graphics-service/compositor/texture intervals remain; no single engine cause asserted. / #9 specific accessor case resolved; #10 independent graphics gap open.

| Final physical device / 真机 | PC (Edge, RTX5090 Laptop) | Fold7 (Chrome158, Adreno830, official trace) |
|---|---:|---:|
| Resolution/quality | 1280×800 / high | 873×325 / high |
| Later interval samples | 884 | 433 |
| p95 / max ms | 4.3 / 4.4 | 16.7 / 16.7 |
| >50 ms later intervals | 0 | 0 |
| First-four-second virtual clock ratio | 0.8996 | 0.8826 (traced) |
| Aggregate actual surface animation frames (expressive / response) | 269 / 1806 | 149 / 512 |
| Normal route | pointer lock/recovery, pause, natural settlement | touches beyond stick, multi-contact, pause, natural settlement |

The actual device screenshots confirm the separate character/ornament/no-overlapping-content presentation operates in match; the PC observed face-covering plate sample is now offset above the original center. This is not a complete human visual or every-skill study. Fold7 trace causes extra overhead; real public untraced route is separately checked. PC/Fold7 use actual physical hardware and browser-generated inputs. Phone lease restored.

262/262 Node, 21/21 original headless acceptance including unchanged golden thresholds (title 0.00%, choose 0.73%, fight 0.44% diff), pointer/touch/error/retry/picture switching and strict project/check-showcase checks passed. No sim directory change. Current software SwiftShader quality F1 still fails, 241.6 ms p95/39 intervals; L1 1.6 s/2.7 MB, other measured automatic checks pass. Do not substitute simulated or CPU timings for hardware. Full campaign, all skill clips, physical gamepad, real speaker/auditory test and other browsers remain untested. / 原全身动作库未整体替换，未测范围如实保留。

### 实战基础全身动画衔接 · In-match full-body locomotion transitions

引擎仍为正式主干 `13170e3a`。本轮只改现有捕捉动作的普通移动至待机衔接，不调整技能、受击、判定、位置、数值或逻辑时钟。/ The official engine pin and simulation are unchanged. Only neutral captured locomotion-to-idle changes; the existing skill and reaction pose paths are not replaced.

| 捕捉素材离线最大相邻骨骼角差 · Sampled maximum adjacent joint angle | 改前 · Before | 改后 · After |
|---|---:|---:|
| 停止首帧上身 · Upper body at first stop frame | 28.45° | 11.48° |
| 停止首帧下身 · Lower body at first stop frame | 26.68° | 10.83° |
| 过渡整段上身 · Upper body across stop | 28.45° | 21.78° |
| 过渡整段下身 · Lower body across stop | 26.68° | 20.09° |

五套捕捉素材、22 个骨骼；按不同步态及相位采样，停止衔接约保持原有落位时间，不新增动作文件。这些是离线姿态数值，不是真机用户感知评分。/ Five captured sets, 22 bones, multiple gaits and phases; settling duration is approximately retained, with no extra animation assets. These are pose-sample measurements, not a player-rated visual score.

另一处次级步态权重渐入实验未纳入提交：完整候选附加指针回归连续三次超时，原发布包与停止衔接单独候选通过。未确定具体因果，不调整原测试或原有玩法来规避。/ A separate secondary gait weight experiment was withdrawn following three timeouts in the existing pointer acceptance of the combined candidate; the released bundle and isolated stop candidate passed. Causality is not established; the original acceptance is retained without weakening it.

| 早期双改动候选，高画质本地真机 · Initial combined candidate only | PC Edge/RTX 5090 Laptop, 1280×800 | Fold7 Chrome/Adreno 830, 873×325 |
|---|---:|---:|
| 稳定段样本 · Later intervals | 864 | 344 |
| p95 / max · ms | 4.3 / 6.1 | 16.7 / 16.7 |
| >50 ms | 0 | 0 |
| 开场四秒最大间隔 · First four seconds max | 12.5 ms | 82.8 ms |
| 观察到的中立 / 移动 / 停止混合帧 · Aggregate neutral/moving/stop blend frames | 4028 / 1416 / 80 | 1157 / 347 / 0 |

可选的 `presentation-profile=1` 计数器仅记录实际普通移动和停止混合的渲染帧；暂停期间计数不变。PC 键鼠与 Fold7 注入触点（有真实设备、非人工操作）均完成一局正常结算，0 控制台错误；手机越界及多点释放、暂停、继续正常，设备归还。Phone's original matched route did not exercise a stationary stop blend; do not interpret it as a complete animation acceptance. No full skill/reaction clip replacement is claimed. The browser's retained opening spike is not attributed to a particular engine subsystem by this sample.

带诊断的停止衔接候选 PC 真机：891 个稳定段样本，p95 4.3 ms，max 8.3 ms，>50 ms 为 0；普通中立/移动/停止混合 3733/1413/58 帧，暂停时计数不变，正常结算，零控制台错误。/ Instrumented stop-only candidate on the same physical PC: 891 later intervals, p95 4.3 ms, max 8.3 ms, no >50 ms; aggregate 3733/1413/58 neutral/moving/stop frames, held while paused, natural settlement and no console error.

带诊断候选单测 266/266；浏览器主验收 21/21、指针锁定、触屏多点、错误重试与画质切换通过；基准图未改（title 0.00%, choose 0.00%, fight 1.46% difference, original thresholds）。/ Instrumented candidate unit and original browser route tests passed with unchanged screenshot thresholds.

带诊断候选 Fold7 专项（不同角色、起步后提前松手）：停止过渡观察值从 0 到 17 帧，实际画面运行；越界和多点释放正常。后续等待暂停界面超时，本专项只能作为动画采样和部分触屏证据，不能算完整一局通过；设备已归还。/ The instrumented phone stop-specific route observed 17 stop-blend frames and passed the joystick release checks but timed out waiting for the later pause screen. This is partial animation/input evidence only, not a complete round pass. The phone lease was restored.

带诊断候选 Fold7 同路线完整复跑已通过：中立/移动/停止混合 938/303/28，越界、多点、暂停、恢复和结算通过，零控制台错误，设备归还。233 个后半段样本，p95 49.7 ms，max 82.9 ms，>50 ms 1；设备热状态 0→1，未证明因果。/ Instrumented phone matched route completes with 28 actual stop-blend frames and all functional checks, but the warmed device's later timing is worse (p95 49.7 ms, max 82.9 ms, one >50 ms). Thermal state increases 0→1. This result is not treated as a performance pass or a proven thermal cause.

再测带诊断候选仍为 p95 49.7 ms（332 样本，max 49.8，热状态 0→0）。随后原发布包公开页/同源本地对照分别为 p95 33.3/33.2 ms、max 66.2/66.3 ms，各有 1 帧超过 50 ms。对齐共同逻辑时间段后差距仍存在；不认定设备发热或诊断代码为已证原因。故撤回仅用于验收的新增计数及其接线，最小发行候选仅保留普通停止插值函数、捕捉姿态回归测试、生成包和文档。

| Fold7 同路线 · Matched Fold7 route | 已发布原包 / Original public | 原包本地 / Original local | 最小候选本地 / Minimal candidate local |
|---|---:|---:|---:|
| 后半段样本 / Later samples | 145 | 140 | 218 |
| p95 / max ms | 33.3 / 66.2 | 33.2 / 66.3 | 33.3 / 66.3 |
| >50 ms | 1 | 1 | 1 |
| 玩家功能 / Functional route | 通过 / pass | 通过 / pass | 通过 / pass |

最小候选 265/265 单测。手机真实画质 high、873×325，摇杆越界、多点释放、暂停恢复与正常结算通过；归还设备。对照未观察到明显新增降级，但绝对目标 33 ms 未严格达到，不以此前 16.7 ms 的不同样本为当前表现。/ The minimal candidate restores the measured matched-route cadence near its current controls, with one retained long interval. No statistical proof of cost attribution and no claim of an absolute 33 ms pass.

最小候选 PC：Edge / RTX 5090 Laptop，高画质 1280×800；867 个后半段样本，p95 4.3 ms，max 4.5 ms，无 >50 ms，正常结算、指针锁定/恢复通过。/ Final minimal candidate on the physical PC: 867 later intervals, p95 4.3 ms, max 4.5 ms, no >50 ms, natural settlement and pointer-lock recovery.

最小候选重新跑原浏览器主验收 21/21、指针锁定、触控、错误重试、画质切换，均通过；原基准图差异 0.00% / 0.00% / 1.46%，不修改基准。仓库严格检查、能力矩阵、重复段和展示站检查通过。/ All original browser and strict repository checks pass for the minimal candidate, with unchanged golden images.

质量脚本的 SwiftShader F1 仍失败（129.2 ms p95/55 frames）；L1 1.6 s/2.7 MB。硬件样本另列，不把软件失败记作通过。/ Software F1 still fails; real-device timings are separate.

### 授权风格化骨骼剪辑 · Licensed stylized skeletal clips

本批基于作者发布的 KayKit Adventurers 1.0 CC0 动画，保留原授权、转换工具和源文件 SHA256；5 套目标资源、9 种原剪辑、15 个画质目标模型的绑骨名和静止旋转验证；生成资源及来源记录共 394,758 B。18 个骨骼直接对应，4 个保留既有姿态；不使用源模型、根位移、源缩放或任何玩法数据。原许可字节不经 Git 换行转换，基准索引指纹统一使用紧凑 JSON。/ Five per-role converted libraries, nine authored clips, 15 LODs checked. Source license and fingerprints are preserved across checkout line endings; no source mesh or root motion is distributed as game data.

23 个技能展示槽显式绑定五种幻想演出原剪辑，反应槽四种卡通剪辑。在实战时采样并混合到角色的全身显示基底（坐姿保留原下肢），原有姿态约束继续处理。此实现不是 23 段独立逐招全身剪辑；事件提前结束、减少动效、骑乘转场及既有约束可中止或覆盖源姿态。未把这些动画用于判定或移动。/ All display slots have explicit mappings, but shared base-layer clips are not a complete per-skill full-body replacement. Existing constraints and gameplay are retained.

单测 278/278，通过真实导入资源的 115 个（23×5）槽采样，上下身均有变化、根偏移不变；五个实际低档模型反应的旋转变化覆盖上下身；游戏状态不写入。三档骨架一致性通过。V8 精确覆盖独立 PC 正常对局：0 次标题采样 / 544 次实战成功采样，4 个实际动画文件 HTTP 200，无异常；此探针结果只用来证明真实采样，不当作性能样本。/ Node fixture coverage and actual match sampler execution are reported separately.

第二次独立覆盖探针将同一次实际对局的 544 次采样区分为技能类 147、反应类 397；选择、采样和成功分支计数一致，不包含逐招实机全覆盖。/ A separate precise-coverage run confirmed 147 skill-category and 397 reaction-category samples, with one-to-one selection/application/success. It does not establish individual skill acceptance on hardware.

| 最终无覆盖探针候选 · Physical devices without coverage probe | PC Edge RTX 5090 Laptop | Fold7 Chrome Adreno 830 |
|---|---:|---:|
| 高画质视窗 · High-quality viewport | 1280×800 | 411×813 |
| 稳定段样本 · Later intervals | 837 | 571 |
| p95 / max ms | 4.3 / 8.4 | 16.7 / 16.7 |
| >50 ms | 0 | 0 |
| 开场四秒最大间隔 · First four seconds max | 12.5 ms | 33.4 ms |
| 操作和正常结算 · Functional route | pass | pass |

键鼠/手机注入均为真实设备的浏览器操作，并非人工打完整战役或每个技能逐项实机。手机本轮为竖屏，不直接与上轮 873×325 样本作同构性能比较。保持唤醒、释放设备占用；Android 系统限制无法自动恢复之前的内部设置子页。/ Browser-driven input on physical devices, not human play ratings or exhaustive per-skill device acceptance. The phone's awake state and lease were restored; Android denied the return to a non-exported settings subpage.

浏览器原主流程 21/21、指针锁定、触控、加载重试、画质切换均通过，新增 `node test/stylized-fallback-accept.mjs` 拦截所有可选动画资源为 HTTP 503 后可正常进入对局。未改截图基准（title 0.00%, choose 0.73%, fight 1.46% difference）。严格项目、能力矩阵、重复段、展示站检查通过。软件质量 F1 仍不通过：SwiftShader p95 91.6 ms /61 帧；L1 1.6 s /2.7 MB。/ All listed browser and repository checks pass; the software frame-time gate remains failing and is not treated as a hardware benchmark.

### 独立全身展示与骑乘剪辑 · Independent full-body display and seated clips

本批将 23 个技能展示槽的共享来源替换为 23 个不同的授权幻想演出剪辑，五种卡通反应各用不同来源；五套角色骨架、三档模型适配。骑乘角色的资源包含 31 个独立编码的完整身体展示组合（23 技能、5 反应、坐姿待机、上下马）；它们由独立上身来源和授权坐姿下肢变化合成，并非 31 次单独录制。取消旧的静态下肢屏蔽，仍保留原坐骑定位、附着约束、技能判定和节奏。仅为风格化幻想造型，不涉及实际武器动作数据。三套新增动画目录合计 2,464,994 字节；源文件授权、指纹和确定性转换工具见 docs/ASSETS.md。授权不允许单独转售或分发原始文件的素材不将原始文件纳入仓库。

All 23 skill display slots now have different authored fantasy sources; five cartoon response slots likewise have different sources. The 31 independently encoded seated compositions combine unique upper display art with animated seated lower-body art; they are not separately recorded seated takes. Original simulation, saddle constraints, timing, save format and engine pin 13170e3a are unchanged. The additional three asset folders total 2,464,994 bytes, including provenance and licensing. Motion is display-only.

| 验收 · Verification | 实测结果 · Observed result |
|---|---|
| Node 单测 · Unit / real imported rig fixtures | 296/296；所有 23 槽实际模型及普通规则输入、31 座姿资源、反应与约束 |
| PC 正常规则逐槽 · Physical PC natural inputs | 23/23，全部实际源进度从低于 0.15 到高于 0.90；23 张实拍，无控制台错误 |
| PC 骑乘 · Physical PC rider | 正常上下马、重新上马、暂停恢复通过；独立再次复跑坐姿播放到 0.917 |
| PC 反应资源 · Physical PC separate art review | Hit_A、Hit_B、Dizzy、Death_A、Death_B 5/5 有实际模型帧推进；零错误；独立预览而非对战胜负 |
| 原浏览器验收 · Original browser acceptance | 21/21；指针验收初次超时、独立原样复跑通过；触控、错误重试、可选动画资源失败回退通过 |
| 截图基准 · Unchanged screenshot baseline | title 0.00%, choose 0.00%, fight 0.44% |
| 手机实机 · Physical Fold7 | 后续真机完整复验通过；见下节（初次 ADB 列表为空） |

同一路线 PC Edge / RTX 5090 Laptop 1280×800 high，真实设备上自动键鼠操作、指针锁定/恢复、暂停与正常结算通过。873 个后半段样本 p95 4.3 ms、max 4.7 ms、>50 ms 0。23 项逐槽验收另外开启只统计展示来源与进度的 opt-in 诊断，不能当作性能数据；每槽一张截图不等于逐帧人工观感评价。完整待机循环及上下马复跑为独立功能检查。真实设备无授权连接时不把模拟触屏或前一版手机记录当作此候选通过。

Physical PC matched-route timing: 873 later samples, p95 4.3 ms, max 4.7 ms, zero >50 ms. Browser-driven real-device input, not human play ratings. The per-slot diagnostic is opt-in and not used for the matched-route timing. The independent animation art review fixes the development preview's import map; it is not evidence of every response in a normal match. The phone was unavailable during the initial PC run; the subsequent physical Fold7 verification is recorded below.

质量工具：软件 SwiftShader F1 仍未达标（p95 83.4 ms / 62 帧），L1 1.6 s / 2.7 MB；硬件结果单列。/ Software F1 remains failing while L1 passes; hardware measurements are reported separately. No graphics-quality reduction, altered rules, or updated golden images were used to pass checks.

#### Fold7 实机补充验收 · Physical Fold7 follow-up

同一候选游戏资源、无玩法、数值、判定或时钟改动。Samsung Galaxy Z Fold7 (SM-F966U1), Android Chrome, Adreno 830, WebGL2 high, 411×813 CSS px (DPR 2.625)。自动触控为真实设备的 CDP 注入，不是人工手感评分。原始本地证据含设备隐私，不收入仓库。

| 项目 · Check | 结果 · Result |
|---|---|
| 常规完整对局、自然结算 · Normal round | 通过；摇杆越界、松手、多点释放、暂停与恢复，零浏览器错误 |
| 23 个独立技能 · All 23 unique art sources | 23/23：首轮 21，余 2 保持同一阈值独立复跑通过；真实 UI 输入与独立来源早期 <0.15、晚期 >0.90；23 项均有实拍 |
| 五种反应 · Five cartoon responses | 5/5 实机独立模型预览帧索引推进并截图；非五种都从实际对局自然触发 |
| 骑乘 · Rider | 坐姿完整循环 1.000、下马 0.979、再上马 0.985；真实正常自由对决中上马状态确立、暂停恢复及自然结算，零运行/资源错误 |
| 正常对局内反应 · Natural response observations | Hit_A、Death_A、Death_B、seat:Hit_A；各观察到 >0.98 进度；其它未自然出现的来源由独立模型预览和原 Node 骨架测试覆盖 |
| 稳定段 · Later frame intervals | 524 samples, p95 16.7 ms, max 16.7 ms, >50 ms 0 |
| 标题就绪 · Title ready | 1781 ms |

首轮某些动作在其它常规事件期间提前停止。第 1、18 项分别补测到 0.995 和 0.995；第 18 项一次 ADB 调试命令超时，另一次自然状态中止。未改变游戏代码以通过；补测仅减少工具无关等待、保持原阈值和普通输入。一次测试端口占用后换新端口，不覆盖映射。初次骑乘路线因自然对局结束未证实重新上马；改用游戏现有自由对决后完整通过。坐姿、过渡和自然反应均来自真实模型展示，不能把独立预览当作完整逐类对战覆盖。设备已释放占用、撤销自己创建的映射并恢复原保持唤醒状态；首条路线未能恢复之前的内部活动页，随后各专项均归还。无正常操作导致的游戏代码缺陷需要修改。

The normal physical-device round passed. The first all-slot run recorded 21/23 at the original source-progress gate; a separate read-only diagnostic run of the two residual slots completed both without gameplay changes. One ADB timeout and a listener collision were test-transport issues. Initial remount coverage was incomplete where the round ended; an ordinary free duel then observed a full seated cycle, dismount, successful remount, pause/resume, and natural settlement. All five response clips ran on actual hardware in a detached preview; natural match evidence is limited to the sources listed above. Game data and renderer code are unchanged from the previously tested commit.

两条额外正常对局（开启来源诊断）分别观察到 Death_B 与 Death_A，均自然结算、无运行错误。不同角色、诊断开启，不与标准路线性能直接对照：后半段 p95 33.2 ms / 402 与 71 样本，均没有 >50 ms；另一角色开场四秒一次 82.9 ms，未归因。/ Two additional normal instrumented rounds observed both defeat variants and completed with no errors; later p95 33.2 ms, 402 and 71 samples, zero later >50 ms. One opening interval of 82.9 ms in the second role was not attributed; different role and instrumentation are not a matched timing comparison.

#### 实战反应补验与 Fold7 82.9 ms 开场追踪 · Live responses and opening pacing

运行代码与 PR #328 已发布的版本一致（main 5a6ac05b，正式引擎副本 13170e3a）。真实 Fold7 Chrome 竖屏 411×813、DPR 2.625、high、Adreno 830。通过原生触屏界面正常开始对局，以已存在的只读来源诊断观察呈现，不写人物、敌方、血量、游戏规则、动画状态或判定。

| 实战补验 · Normal match | 实际渲染采样 · Observed art samples |
|---|---|
| Dizzy | 45 样本，0.0297 → 0.997619 |
| Hit_B | 31 样本，0.02988 → 0.98442 |
| 结算 · Settlement | 正常，同一局完成，两类均有实际游戏视图和实体截屏；截屏为反应附近的画面，不保证具体瞬时相位 |
| 错误与恢复 · Errors and restoration | 0 运行错误、0 HTTP 错误，恢复原唤醒设置并释放设备租约 |

These are real handset normal-match observations with ordinary touch input and the existing opt-in display-source audit; they are not detached art previews. This completes the natural-match source coverage cumulatively with the previously observed Hit_A, Death_A, Death_B and seated Hit_A. Device input is automated, not human subjective animation ratings.

**82.9 ms 复现 · Reproduction:** same Fold7, seed 3, high quality, normal title/character/loadout/stage menu. A new opening trace captured again an 82.9 ms rAF timestamp interval when the logic clock was about 1.67 s. No independent gameplay state changes. The preceding Play callback at page time 9225.2–9227.8 ms updated 2.5 ms, rendered 0 ms, and reported backpressure (2 pending frames); the next one at 9308.8–9320.1 ms updated 7.1 ms and rendered 4.1 ms. The World3D callback at 9308.8–9314.5 ms overlaps Play, so do not sum these lanes. LoAF 96.8 ms, blocking 0, 80.7 ms before render start. 453/557 sampled CPU entries in the affected window were idle; no observed glTF decoder stack or named main-thread sync wait in that window.

精准关联同一游戏渲染进程和同一 Viz 显示帧的 swap request/ack：83.183 ms。收到 BeginFrame 后出现 DRAW_THROTTLED 未生产帧，下一 BeginFrame 紧随 ACK。页面所属 CrGpuMain 服务任务在 96.9 ms 实际回调间隙内合计约 80.397 ms（WebGL 74.049、WebGPU 6.348 ms）；连续 WebGL 服务段约 18.262/22.517/38.739 ms。实际后端通过另一次同配置读取确认为 World3D WebGL2、UI WebGPU；服务时间不等同 GPU 硬件时间。画布始终 822×1628，装饰计数为 0，已记录的资源准备阶段未与观察窗重叠。/ Identical-frame swap correlation and page-owned service slices establish compositor/swap pacing with a WebGL service backlog; not a specific slow shader, upload, hardware pass, or isolated engine defect. A reduced-motion trace again measured max 82.9 ms in the pace window and independently showed a nearby 91.186 ms swap ACK delay and DRAW_THROTTLED. Its later pause wait timed out; only the opening observation is used.

| 同页正常对局对照 · Two normal rounds per backend | 4 秒 pace p95 / max (ms) | 首个活跃帧起 4 秒 max (ms) | 热状态 · thermal status |
|---|---:|---:|---|
| WebGL2 首次 · first | 16.7 / 82.9 (236) | 99.4 | 0→1 |
| WebGL2 同页再入场 · second | 33.2 / 65.9 (162) | 232.2 | 1→1 |
| WebGPU 首次 · first | 16.7 / 33.2 (240) | 132.6 | 1→1 |
| WebGPU 同页再入场 · second | 16.7 / 16.7 (241) | 165.8 | 1→1 |

四局均正常结算，0 运行/资源错误，实测后端确认为对应请求，未重载同页。温控和两种帧统计窗口不同，不能做因果归因或把较低 pace 最大值当作整个开场长帧消失。标准 WebGL2 追踪复跑后半段 206 个样本 p95/max 16.7 ms，无 >50 ms。正式默认画质与 WebGL2、原规则、数值、动画、存档和资源保持不动；未证实任何安全的 Demo 运行代码修复，避免把长帧搬到入场或降质。引擎能力反馈更新见 ENGINE-NOTES #10。 / All four controlled normal rounds completed. Sample sizes and thermal conditions limit backend or warm-start conclusions. No runtime workaround is warranted by these measurements; the engine note contains the precise follow-up request.

### iPhone 竖屏触控回归 · Portrait touch regression

iPhone 15 Pro Max、iOS 27.2.1、Safari，视口 430 × 775。在真实触控进校场及拖动的过程中，测试脚本刻意延迟一条同指移动。旧公开包收到 5672 ms 后再收到 5446 ms，进入错误页。修复包经局域网在同一设备复测，保持战斗状态，后续按键和摇杆可用，结束时活动触点为零。先保存截图和事件记录，再关闭独立测试标签并核对方向。用户当次事件未采集，故障注入验证了其中一条可复现的触发路径。

PC checks cover the production entry with two simultaneous browser contacts plus one delayed move, a fresh follow-up press, normal three-contact input, mouse capture and 518 unit tests. SafariDriver produced one distinct finger at a time on this phone. The two-contact check ran in Chromium. No test runner was installed.


## 2026-12-21 · 浏览器回归

Mac16,11 · macOS 27.2.1 · Node 24.22.3 · Edge 159.0.4402.55 无头模式（ANGLE Metal）。本轮未测物理手机。白鹭 check 无错误和警告。522 项单测及打包完整性检查通过。核对卷首的擂台提示、竹林镜头和按键后更新这两张图，选营图未改。标准验收差异分别为卷首 0%、选营 1.61%、竹林 0%。戟刺、斧劈、弓箭在 Node 重现。test/last-blow-accept.mjs 用低血量触发对手真实攻击，核对慢放、接手、退出和存档不变。
