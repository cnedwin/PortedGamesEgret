# 品质验收 · Quality — 锣鼓经 · Opera Drums

## 7.5.0 · 2026-12-25 本地回归 / Local regression

引擎副本检查通过，Node 59/59，Windows Chrome 159 独显打开本地发布包首屏。场景验收 **PASS**，通用 verify **PASS**，自动品质 **OK**。本轮真机未运行。下方保留历史记录。

Engine copy checked. Local Pages startup passed on Chrome with an RTX 5090 Laptop GPU. No phone run in this pass. Earlier results follow. [结果说明 / Test key](../docs/EGRET-7.5.md).

按 [QUALITY-CHECKLIST.md](../docs/QUALITY-CHECKLIST.md) 验收。自动项由 `node tools/quality.mjs OperaDrums` 测量并写入本文件；人工和真机项没有跑过的写「未运行」。

Checked against QUALITY-CHECKLIST.md. The automatic items were measured by `node tools/quality.mjs OperaDrums`, which writes
this file; items by hand or on a device are marked not run until someone runs them.

## 测量环境 · Where it was measured

- 日期 · Date: 2026-12-16
- 浏览器 · Browser: 无头 Chrome 159.0.8154.59，SwiftShader 软件渲染（没有显卡） · headless, software rendering, no GPU
- 机器 · Machine: Windows x64, Node v24.24.0
- 首屏一项的限速 · Start-up throttling: 下行 10 Mbps、上行 5 Mbps、往返 40 ms，CPU 降速 ×4 · down 10 Mbps, up 5 Mbps, 40 ms round trip, CPU slowed ×4
- 帧时间是软件渲染下的数字，只说明无头环境里的情况，不代表真机 · Frame times are from software rendering and say nothing of real devices.

## 结果 · Results

| 编号 · Item | 标准 · Standard | 方式 · How | 结果 · Result | 测量 · Measured |
|---|---|---|---|---|
| T1 | 触屏走完主流程 · The whole game by touch | 真机 · device | 达标 · pass | Fold7 · 自动触控 · automated touch |
| T2 | 触控区 ≥ 44×44 CSS px · Touch targets ≥ 44 × 44 CSS px | 自动 · automatic | 达标 · pass | 8 controls, all at least 44×44 |
| T3 | 不误触下拉刷新和双击缩放 · No pull-to-refresh or double-tap zoom | 自动 · automatic | 达标 · pass | overscroll held, touch-action none, double-tap zoom off |
| F1 | 桌面帧时间 p95 ≤ 16.7 ms · Desktop frame time p95 ≤ 16.7 ms | 自动 · automatic | 达标 · pass | p95 4.3 ms over 962 frames |
| F2 | 中端手机帧时间 p95 ≤ 33 ms · Mid-range phone frame time p95 ≤ 33 ms | 真机 · device | 未运行 · not run |  |
| L1 | 首屏 ≤ 3 s（10/5 Mbps、40 ms、CPU ×4） · Start-up ≤ 3 s (10/5 Mbps, 40 ms, CPU ×4) | 自动 · automatic | 达标 · pass | 1.5 s to the first playable screen, 2.5 MB |
| O1 | 横竖屏与窗口尺寸 · Orientation and window sizes | 自动 · automatic | 达标 · pass | 1280×800, 390×844, 844×390, 768×1024 and live resizing: fits, no errors |
| I1 | 中英文全可切换，英文下无中文 · Both languages; no Chinese left in English | 自动 · automatic | 达标 · pass | html lang "en", no Chinese in page text or names |
| I2 | 画布上的字也随语言切换 · Words drawn on the canvas follow the language | 人工 · by hand | 未运行 · not run |  |
| I3 | 长英文不溢出 · Long English does not overflow | 自动 · automatic | 达标 · pass | no page text cut off at 390 px in English |
| A1 | 键盘可到达控件，焦点可见 · The keyboard reaches controls; focus shows | 自动 · automatic | 达标 · pass | Tab → "起霸" (owned active descendant) |
| A1m | 只用键盘走完主流程 · The whole game by keyboard alone | 人工 · by hand | 未运行 · not run |  |
| A2 | 读屏读出主要按钮 · A screen reader names the main buttons | 自动 · automatic | 达标 · pass | 8 named controls, e.g. button "怎么敲", button "设置", button "压轴挑战" |
| A3 | 尊重 prefers-reduced-motion · prefers-reduced-motion is honoured | 自动 · automatic | 达标 · pass | the code reads prefers-reduced-motion or offers a setting |
| S1 | 存档损坏不崩溃 · A broken save does not crash | 自动 · automatic | 达标 · pass | unreadable text; started without an uncaught error (keys: opera-drums) |
| S2 | 存档版本不匹配不崩溃 · A save of another version does not crash | 自动 · automatic | 达标 · pass | a save from a newer version; started without an uncaught error (keys: opera-drums) |
| S3 | 存储不可用不崩溃 · Refused storage does not crash | 自动 · automatic | 达标 · pass | storage refused: started without an uncaught error |
| S4 | 存档出问题时提示并可重开 · A save problem is told and a fresh start offered | 人工 · by hand | 未运行 · not run |  |
| E1 | 无控制台错误 · No console errors | 自动 · automatic | 达标 · pass | 0 errors |
| E2 | 资源失败有错误界面和重试 · A failed file shows an error and a retry | 自动 · automatic | 达标 · pass | 2 files refused; no uncaught error; offers to try again |
| E3 | 切到后台再回来不出错 · Hidden and shown again without errors | 自动 · automatic | 达标 · pass | no errors; the game or the engine loop watches visibility |
| E4 | 切回后声音和计时正常 · Sound and timers right after coming back | 真机 · device | 未运行 · not run |  |

自动项不达标 · Automatic items failing: 无 · none。真机项（T1、F2、E4）和人工项（I2、A1m、S4）未运行，除非上表另有记录 · Device and by-hand items were not run unless the table says otherwise.

## 人工与真机结果 · By hand and on devices

### 2026-12-16 · 整曲、合击与换曲 · Full performances, paired hits and song changes

- 本地成曲由浏览器发送键盘或触屏输入，照实际声部位置敲，不改时钟、谱面、成绩和判定窗。Windows 实机 Chromium 156，RTX 5090 Laptop，1366×768。三星 Galaxy Z Fold7 外屏，SM-F966U1，Android 17，Chrome，横屏演奏，竖屏复查。下表是首轮完整通关，分数仅验证玩法，不代表人手水平。
- Local play used automated browser key and touch events on the real audio timeline. No overrides to the clock, charts, scores or timing windows. Windows Chromium 156 with an RTX 5090 Laptop at 1366×768 and Chrome on a physical Galaxy Z Fold7 cover screen (SM-F966U1, Android 17). Landscape runs and portrait retests. These first complete clears are functional checks, not human scores.

| 曲目 · Piece | PC 难度 / 分 / 合击 · Level / score / doubles | Fold7 难度 / 分 / 合击 · Level / score / doubles | Fold7 帧间隔 p95 / 最大 · Frame interval p95 / max (ms) |
|---|---|---|---|
| 起霸 · The General Arms | 易 Easy / 43250 / 32 | 易 Easy / 40900 / 31 | 16.7 / 28.0 |
| 趟马 · Riding Through | 中 Normal / 73630 / 46 | 中 Normal / 76750 / 46 | 16.7 / 16.7 |
| 急急风 · Swift Wind | 难 Hard / 123470 / 100 | 中 Normal / 111200 / 101 | 16.7 / 16.7 |
| 压轴 · Encore | 中 Normal / 93200 / 45 | 中 Normal / 92430 / 45 | 16.7 / 16.7 |

- 两端压轴均触发五次爆发。全曲暂停再继续，重载保留成绩。电脑《趟马》第 25–32 拍、手机《起霸》第 5–12 拍回板均补到零失误，前后整曲存档相同。另测「可」改「好」的回板，对比三项判定。退出时清掉余音，普通暂停保留。录下并回听两端三首与压轴的游戏输出片段，鼓点、双锣、滚奏和旋律可区分。手机媒体音量保持 0，录音取自混音输出，未验证实体扬声器。
- Both encores triggered five rallies. Pause and resume worked, and scores survived reload. Practice cleared the missed notes on beats 25–32 of Riding Through on PC and 5–12 of The General Arms on Fold7 without changing full-song saves. The report compares all three grades, including a Good improved to Bravo. Leaving cuts the tails while pause retains them. Listening to captured mix excerpts of all three songs and the encore on both devices distinguished the drum, paired gongs, rolls and melody. Phone media volume stayed at zero. The recordings do not test physical speakers.
- 竖屏同侧双指不再算合击。首轮修正仍漏掉 9/50 次左右同按。改用按下事件时刻量间隔后，同谱 50/50 次左右合击、0/51 次同侧误判。另一次压轴，首击有效的 38 组中，0–46.3 ms 的 12 组全部命中，53.4–142.8 ms 的 26 组全部排除。恰好 50 ms 由单测覆盖。
- In portrait the first correction still missed 9 of 50 simultaneous opposite-pad pairs. Using press timestamps for separation caught 50/50 on the same chart with 0/51 same-pad false positives. Of 38 valid first hits in another encore, all 12 pairs at 0–46.3 ms counted and all 26 at 53.4–142.8 ms were excluded. The exact 50 ms boundary is a unit test.
- 《起霸》约 18 秒暂停退出接《趟马》，手机谱面首帧曾为 −18.542 秒。修复后有录音 / 无录音首帧分别约 −14 / −17 毫秒。无录音时浏览器仍报 17.448 秒输出延迟，1,484 帧谱面未倒退，第 16–22 秒未停拍。详见引擎记录第 4 条。
- After leaving The General Arms at about 18 s and starting Riding Through, the phone chart started at −18.542 s. After the fix it started at about −14 ms with capture and −17 ms without. Despite reported latency of 17.448 s without capture, the score never reversed in 1,484 frames or stalled during seconds 16–22. See engine note 4.
- PC 首轮三曲和压轴的帧间隔 p95 为 4.3–8.4 ms。《急急风》首轮有一次 150.9 ms，后两次最大值 42.8 和 18.0 ms。压轴在含诊断的运行中有一次 395.9 ms 帧间隔，没有同长的脚本归因。最终换曲接压轴复测 p95 / 最大为 7.8 / 29.1 ms。偶发长帧未定位到稳定谱段，不能认定已消除。
- PC frame intervals had p95 of 4.3–8.4 ms in the first clears. Swift Wind peaked at 150.9 ms once, then at 42.8 and 18.0 ms on two later runs. An instrumented encore had one 395.9 ms interval without a matching script attribution. The final song-switch and encore run measured 7.8 / 29.1 ms p95 / maximum during the encore. Intermittent stalls did not repeat at a fixed passage and remain unresolved.
- 自动验收使用 Chromium 156。限速质量检查在该版本的首屏测试中曾两次出现页面进程崩溃，换用本机 Chrome 159 同样参数复测通过 16 个自动项。 · Browser acceptance used Chromium 156. Two throttled startup checks on that build reported a page crash. Chrome 159 passed all 16 automatic checks with the same settings.

### 2026-12-16 · 金漆戏台 · Painted stage

- 白鹭 7.2.6，提交 `ae9cdef4`。58 项单测和浏览器验收的 53 个检查点通过。按键走完《急急风》易的开场，后半程由页面跟着乐曲时钟敲完，检查回板前后的整曲纪录。标题更新为刀马旦与三幅戏画，谢幕增加回板入口。对照旧图检查后保留新版两张截图。
- Egret 7.2.6 at `ae9cdef4`. All 58 unit tests and 53 browser checks passed. Keyboard input started Swift Wind on Easy and the in-page player finished the song on the audio clock. Practice left the full score intact. Reviewed and replaced the two baselines for the new portraits and the phrase-practice action.
- 运行 `test/screen-route.mjs`。本机缺默认 headless shell，使用引擎的 `verifyScreens` 接口指定本机 Chromium 156。第一轮发现 360 宽的控件只有 43 px、带安全区的横屏敲击区只有 36 px。统一各变体的提示部件名称后，九种规格的选戏、设置、演出和暂停共 36 处通过，最终无警告。Chromium 156 的多屏检查偶发图片请求取消。一次诊断中 90 次读图均完整，包括被标为取消的 54,070 字节器乐图。独立本地服务 20 次冷启动的 200 次图片请求均成功。最终用 Chrome 159 完整复跑，通过全部九屏，未排除浏览器报告异常再次出现。
- The default headless shell was absent. The engine’s `verifyScreens` ran the route with the installed Chromium 156. Early runs exposed 43 px buttons at width 360, 36 px pads above a landscape home indicator and inconsistent hint names across layouts. The final run passed 36 checkpoints on nine profiles without warnings. Chromium 156 intermittently reported cancelled image requests in the screen runner. All 90 reads were complete in a diagnostic run, including a flagged 54,070-byte instrument sheet. On a separate local server, 20 fresh launches completed 200 image requests. The final Chrome 159 run passed all nine profiles. The intermittent report may recur.
- Windows 实机，RTX 5090 Laptop，Chromium 156，1366×768。自动选戏，按曲子时钟发键，三首易谱分别从第 1 至 10 秒采样，暂停后均能继续。下表统计 `requestAnimationFrame` 回调间隔，不代表触控到出声的延迟。
- On Windows with an RTX 5090 Laptop at 1366×768, automated input selected each act on Easy and struck notes to the backing clock. Each resumed after pause. Samples cover seconds 1–10. Frame callbacks do not measure acoustic latency.

| 曲目 · Song | 间隔数 · Intervals | p95 ms | 最大 · Max ms | ≥50 ms |
|---|---:|---:|---:|---:|
| 起霸 · The General Arms | 2146 | 4.3 | 12.6 | 0 |
| 趟马 · Riding Through | 2145 | 4.3 | 8.4 | 0 |
| 急急风 · Swift Wind | 2135 | 4.3 | 8.5 | 0 |

- Fold7 外屏（SM-F966U1），Chrome 真机自动触控。《趟马》中级，411×960 选戏开锣，敲鼓、敲锣、双指同时敲击，暂停转至 960×411，续奏再敲，返回曲目。8 个触点全部释放。横屏暂停键高 25.4 → 56.8 CSS px，鼓锣键高 81.8 px，竖屏暂停键高 53.3 px。两个方向各 4 秒，共 484 个间隔，p95 和最大均为 16.7 ms。
- On a physical Fold7 cover screen, Chrome received automated touch input during Riding Through on Normal. Portrait start, drum, gong, paired touches, rotation while paused, resume in landscape and return to the programme passed. All eight contacts released. Landscape Pause grew from 25.4 to 56.8 CSS px. Pads were 81.8 px high and portrait Pause 53.3 px. Two four-second samples totalled 484 intervals with p95 and maximum both 16.7 ms.
- 未覆盖扬声器实听、声学延迟、折叠内屏真机、iOS、物理手柄和读屏软件。 · Speaker listening, acoustic delay, the physical inner panel, iOS, hardware gamepads and screen readers were outside this run.

## 白鹭 7.2.6 · 暂停后继续 · Resuming a song

- iPhone 15 Pro Max，Safari。原版暂停点为 1.928 秒，恢复的首帧读到 3.234 秒，第 64 毫秒回落至 1.936 秒。修复后两次分别从 2.160 秒、5.816 秒原位恢复，214 次采样无倒退。恢复约 1.75 秒后分别读到 3.856 秒、7.515 秒。测量对象为游戏中的音频时钟，未测扬声器声学延迟。
- On iPhone 15 Pro Max in Safari the clock jumped from 1.928 s to 3.234 s, then dropped to 1.936 s after 64 ms. Two runs resumed at 2.160 s and 5.816 s, reaching 3.856 s and 7.515 s after about 1.75 s. None of the 214 readings moved backwards. These readings measure the game’s audio clock. Speaker latency was not measured.
- 回归覆盖恢复前的过期采样、延迟输入、无输出时间戳时的回退和重新开曲。浏览器测试在滚奏结束后敲第一个普通音符，并从按下 Esc 前开始记录恢复过程。 · Regression cases cover stale samples, delayed input, latency fallback and starting another song. The browser test strikes the first regular note after the roll and starts monitoring before Escape.

### 早期验收记录 · Earlier checks

- A1m、S4：由本目录的 `test/accept.mjs` 在无头 Chromium 里覆盖——只用键盘走完标题、设置、选曲、开演、敲击、暂停、继续、结算、回到曲目和延迟校准；存档改坏后标题显示提示并重新开始。没有由人另做，也没有用真读屏。 · Covered by this folder's acceptance script in headless Chromium: the whole game by keyboard, and the notice after a broken save. Not done again by a person, nor with a real screen reader.
- I2：画布上的字是音符上的谱字（中文下是汉字，英文下是拼音）、判定字（好 / 可 / 失 或 Bravo / Good / Miss）、连击和「彩」槽的名字，都取自文字表或谱字表；语言只在标题和暂停菜单里切换，下一首曲子开演时画布上的字按新语言重画。戏台门上的「出将」「入相」是画，不随语言变。没有另做人工检查。 · The canvas words — the syllables (pinyin in English), the judgement, the combo and the gauge — come from the word tables; the language is switched on the title and in the pause menu, and a song started after it draws its words in the new language. The plaques over the doors are part of the picture. Not checked by hand.
- 另量 · Also measured：最密的谱（《急急风》难）演奏中，帧时间 p95 16.7 ms（无头 SwiftShader，1280×800）。 · On the densest chart, 16.7 ms p95 while playing.
- T1、F2、E4：未运行 · not run.

## 2026-11-27 官方主干同步 · Official main integration

- 引擎 · Engine: 94bd70fb26b1f81794c9c6fbbb258c655fcd19df；预发布 CI 候选 b1f275d7 实测，正式副本的运行时代码逐文件哈希核对一致。 · Tested the complete CI candidate, then verified the official runtime payload byte for byte.
- 自动 · Automated: Node 38/38; existing Chromium browser acceptance passed, reviewed screenshot baselines were not overwritten.
- 实机 · Physical devices: Windows Edge 158 / RTX 5090 Laptop GPU; Samsung Fold7 Android 17 / Chrome 157 / Adreno 830, actual trusted mouse/keyboard and touch input through the respective browser control, isolated game saves.
- 代表路线 · Representative route: 选择曲目、校准、实际 F/D 与鼓锣触点、暂停恢复。 · song selection, calibration, real F/D and drum/gong contacts, pause and resume.
- PC: three 180 rAF windows: p95 4.3 → 4.3 ms.
- Fold7: 121/121 rAF: p95/max 16.7/16.7 → 16.7/16.7 ms.
- 手机短路线记录触点两次，不是完整曲目的人工命中成绩；自动验收保留结算和校准。 / Two actual handset contacts, not a human-played full-chart hit score; browser acceptance also covers settlement and calibration.
- 限制 · Limits: 短前台 rAF 不是独立 GPU 时间，也不是整局、所有设备或中端手机验收。未跑真实读屏、物理手柄、Safari 或整局声学测试。 · Short foreground rAF samples are not isolated GPU time or a whole-game/device matrix. No physical screen reader, controller, Safari or speaker/acoustic certification.

## 2026-11-28 WebKit 兼容性 · WebKit compatibility

- 旧公开版因 Web Audio 缺失中断；候选版标题和设置可正常操作；缺少真实音频时说明不可演奏，不伪造节奏时钟或结算。 · The public baseline stopped without Web Audio. Title and settings now work; unsupported hosts explain the limitation and never fabricate a rhythm clock or result.
- Node: 39/39. 候选引擎 · candidate engine: `82561d6338a805f0e0459a2d5d42a284f9385b30`.
- 本机 Windows Playwright WebKit 26.6，iPhone 15 Pro 设备配置（393×659 CSS px，DPR 3），真实浏览器触屏事件，无物理 iPhone；仅首屏和代表性操作，不是整局或实机性能、声学验收。 · Windows Playwright WebKit 26.6, iPhone 15 Pro device profile (393×659 CSS px, DPR 3), actual browser touchscreen events, not a physical iPhone; launch and representative interaction only, not full-session performance or acoustic certification.
- 本轮候选烟测页面异常、控制台错误、HTTP 4xx/5xx 均为 0。 · Candidate smoke: no page exceptions, console errors or HTTP 4xx/5xx.
- [全站记录 · Showcase compatibility record](../docs/SAFARI-WEBKIT-20261128.md)
