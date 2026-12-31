# 锣鼓经 · Opera Drums

## 简介 · Introduction

《锣鼓经》是基于[新白鹭引擎 Egret Rebuild](https://github.com/cnedwin/Egret_rebuild)独立开发的京剧节奏游戏 Demo。选一出戏和难度，按板开锣。红方印敲鼓，金菱形敲锣，敲击时机看左侧金线。《起霸》《趟马》《急急风》各有三档难度、原创戏画和独立编配。

Opera Drums is a Peking opera rhythm game demo made independently with [Egret Rebuild](https://github.com/cnedwin/Egret_rebuild). Choose an act and a difficulty. Strike the drum for vermilion seals and the gongs for gold diamonds as they reach the timing line. The General Arms, Riding Through and Swift Wind each have three difficulties, original portraits and their own arrangements.

[在线试玩 · Play online](https://cnedwin.github.io/PortedGamesEgret/OperaDrums/)

## 玩法与操作 · How to play

**目标 · Goal**：跟着伴奏，在每个音符到达左侧金线时敲对的那一种。曲终时「彩」槽过了金线就算过关（易 60、中和难 70）；一个「失」也没有是「全连」，全部是「好」是「满堂彩」。每首曲子每个难度记最好的一次（先比名次，同名次比分数）。 · Strike the right kind as each note reaches the gold timing line. A song is cleared with the cheer gauge past the gold line at the end (60 on easy, 70 otherwise); no miss is a full combo, every stroke "Bravo" a full house. The best run of each song on each difficulty is kept (rank first, then score).

**音符 · Notes**

| 音符 · Note | 谱字 · Syllables | 怎么敲 · How |
|---|---|---|
| 红色方印 · Red square | 八、大 · ba, da（单皮鼓 · the drum） | 敲鼓 · the drum |
| 金色菱形 · Gold diamond | 才、台、令 · cai, tai, ling（铙钹、小锣 · cymbals, small gong） | 敲锣 · the gongs |
| 大金菱形 · Big gold diamond | 仓 · cang（大锣与铙钹齐响 · big gong with cymbals） | 左右锣各敲一下，间隔不超过 50 毫秒可得双倍分 · hit opposite gongs within 50 ms for double points |
| 金色长条 · Gold bar | 嘟 · du（滚奏 · a roll） | 条上一直敲，每下 100 分 · strike as often as you can, 100 points each |

**判定 · Judging**：差 45 毫秒以内是「好」，100 毫秒以内是「可」，再远、敲错种类、或者漏掉是「失」。「好」「可」接连击，连击每满 10 加 10 分（最多 100）。 · Within 45 ms is "Bravo", within 100 ms "Good"; further, the wrong kind, or let pass is a "Miss". Bravo and Good build the combo, which adds 10 points for every 10 (up to 100).

| | 键盘 · Keyboard | 触屏 / 鼠标 · Touch / mouse | 手柄 · Gamepad |
|---|---|---|---|
| 敲鼓 · Drum | F、J | 红色的「鼓」区 · the red pads | A、十字键下 · A, d-pad down |
| 敲锣 · Gongs | D、K | 金色的「锣」区 · the gold pads | B、十字键左 · B, d-pad left |
| 暂停 · Pause | P、Esc | 「暂停」· Pause | Start |
| 菜单与设置 · Menus | Tab、Shift+Tab、Enter、Space、Esc 关对话框 · Esc closes a dialog | 点 · tap | 标题和结算页上十字键选、A 确定 · d-pad and A on the title and the curtain call |

横屏时四块敲击区排在台口；竖着拿手机时戏台在上，敲击区占下半屏，上面两块是锣，下面两块是鼓，「暂停」在戏台下面那一行。切到别的标签页时，曲子停在暂停菜单上。 · Across the foot of the stage on a wide screen; on an upright phone the stage is at the top and the pads fill the rest, gongs above and drums below, with Pause in the line under the stage. Switching tabs pauses the song behind the menu.

**设置 · Settings**（标题和暂停菜单里 · on the title and in the pause menu）：声音开关、伴奏音量、音符流速（×1 到 ×3）、延迟校准（±10 毫秒一档，或者「跟着板敲来测」：跟着 16 下板声敲，须跟准至少 8 拍，每拍只计一次，取偏移的中位数）、减弱动画（系统设了「减少动态效果」时自动减弱）、中英文。英文下音符上写拼音（cang、tai…）。 · Sound, backing volume, note speed (×1 to ×3), delay (in steps of 10 ms, or measured with 16 clapper beats, accepting one strike per beat and taking the median of at least eight), reduced motion, and the language. In English the notes show the syllables in pinyin.

## 跟练、回板与压轴 · Lesson, phrase practice and encore

- 「先跟练」沿用正式谱面的判定和击打声。跟板声依次练习单皮鼓、打锣、双手合击和滚奏，击打时会提示早、晚、漏拍或敲错的乐器；结尾可直接点没练成的项目只练该步。练习不写入曲目成绩。 · The lesson uses the same timing and strike sounds, teaches four skills with explicit feedback, and lets you retry an unfinished skill separately. It leaves regular scores alone.
- 曲终如有失误，点「回板练习」重练最需要的一段。先选失误最多的连续八拍，再比较「可」的数量。滚奏不会被截断。四拍预备后照原速练，结尾可比较原曲和回板的「好、可、失」、重练或回到整曲。练习不写入整曲成绩。 · After a run, practise the eight beats with the most misses. Good grades break ties. The phrase keeps rolls intact and starts with a four-beat count-in at the original tempo. Compare all three timing grades before and after practice, repeat the phrase or return to the full song. Practice leaves the scorebook untouched.
- 《起霸》易通关后可从结算页直接接打「压轴挑战」。压轴是独立的短谱。精准敲击蓄鼓势，蓄满后用双手敲中「仓」开启七秒基础分翻倍。鼓势蓄满时两侧锣键亮起，爆发中显示倒数与加成，漏拍与倒数结束有独立提示。单独保存压轴最好成绩。 · After clearing The General Arms on Easy, start the short encore from the curtain call. Build power with accurate strikes, then hit a big gong with both hands for up to seven seconds of doubled base points. Both gong pads highlight at full power, and the countdown distinguishes a missed note from a completed rally. The encore has its own best score.

## 锣鼓经与曲目 · The score and the songs

曲子由这些点子拼成（`src/sim/songs.mjs`），写法按常见锣鼓经简化改编，不是逐字的传统谱：四击头、急急风、冲头、长锤、夺头、扫头、小锣抽头、撕边、鼓点子，以及京胡奏曲调、单皮鼓守板眼的过门。三首曲子各有固定的五声主旋律。京胡与弹拨声部交替应答，主旋律贯穿演奏并在过门变奏，板鼓用轻重与停顿给玩家击打留出空间。

The songs are made of these patterns (`src/sim/songs.mjs`), simplified from their usual written forms and not
copied stroke for stroke: four strikes, swift wind, rushing head, long hammer, seizing head, sweeping head, the small
gong pull, torn edge, a drum figure, and the bridge. Each piece has a written pentatonic hook, voiced by bowed and plucked parts with room for player hits. The hook returns in varied form through the performance.

| 曲目 · Song | 每分钟拍数 · BPM | 长度 · Length | 易 · Easy | 中 · Normal | 难 · Hard |
|---|---|---|---|---|---|
| 起霸 · The General Arms | 92 | 94 s | 95 音符，1.1/s | 113，1.3/s | 167，1.9/s |
| 趟马 · Riding Through | 120 | 81 s | 112，1.5/s | 169，2.3/s | 223，3.0/s |
| 急急风 · Swift Wind | 152 | 68 s | 126，2.0/s | 215，3.5/s | 250，4.0/s |

`node tools/balance.mjs 10` 让电脑玩家在每张谱上各打 10 局。2026-11-21 在 Node 22 里：每下的早晚标准差 20 毫秒和 40 毫秒的玩家九张谱全部 10/10 过关；60 毫秒的玩家易全部过关，中和难只过 0–2 局；每秒乱敲 8 下的一局也过不了。 · The computer player plays each chart 10 times. A player whose strokes spread 20 or 40 ms clears every chart every time; one spreading 60 ms clears every easy chart and 0–2 of 10 on normal and hard; striking at random 8 times a second clears none.

## 引擎能力对照表 · Engine capabilities

| 引擎入口 / API · Entry / API | 在本游戏中的用途 · Use in this game | 文件 · File |
|---|---|---|
| `observeDisplay` (7.6) | 鼓面离开舞台时松开对应按键，清除未完成的双击。 · Removing a pad from the stage clears the held hand and its pending double strike. | `src/ui/pad-contact.mjs` |
| `@egret/engine/play` · `game.browser.prepareTextures` | 开曲前把舞台、身段图集、乐器与触控鼓面送到绘图设备 · Prepare the stage, pose atlas, instruments and touch pads before the music clock starts | `src/main.mjs` |
| `@egret/engine/play` · `game.text` | 鼓、锣唱词各用对应的深色描边，判定字与连击数也有描边 · Drum and gong syllables use distinct dark outlines. Judgements and combo counts stay outlined too | `src/view.mjs` |
| `play`（`@egret/engine/play`）：`fit: 'expand'`、`portrait`、`transparent: false`、`renderMode: 'on-demand'`、`audio: false` | 引擎合成戏台、演员和界面，横屏按 960×680、竖屏按 540×960 排版；不变就不重画；不建引擎自己的声音输出 · a single canvas for theatre, actors and controls, laid out at 960 × 680 wide or 540 × 960 tall, drawn only when something changes, with no sound output of its own | `src/main.mjs` |
| `Bitmap.sourceRect`, `createSharedMaterial2D` | 一张图集分三行，各四个身段。按乐曲时钟、敲击和合击切换，减弱动画时保留判定及灯号。 · A single atlas drives three roles with four poses each, timed to the score and the strikes. Lamps and judgements remain visible with reduced motion. | [src/theatre.mjs](src/theatre.mjs) |
| `game.show` · `root`, `tablet`, `portrait` | 手机横屏在顶栏显示提示，竖屏上下分锣鼓，桌面保留中央戏台。 · On landscape phones the hint sits in the header. Upright phones use two rows of pads. The desktop stage stays centred. | [src/ui/stage-ui.mjs](src/ui/stage-ui.mjs), [src/ui/screens.mjs](src/ui/screens.mjs) |
| `game.show`（数据界面 · views described as data）：`panel`、`text`、`button`、`bar`、`toggle`、`image`，绑定 `text`、`color`、`visible`、`disabled`、`value`、`checked`、`tap`，皮肤 · bindings and skin | 标题、怎么敲、压轴说明、设置、延迟校准、暂停、结算、跟练结算、演出页的曲名、进度、得分、跟练提示和四块敲击区，横竖屏各一套部件 · the title, the guide, the encore notes, settings, delay, pause, the curtain calls and the performance page with its HUD, coach and four pads, in a wide and a tall set of parts | `src/ui/screens.mjs`, `src/ui/stage-ui.mjs`, `src/ui/skin.mjs` |
| `view.get`、`view.rect` | 敲击区的精灵听按下；戏台画在 `stage` 部件的位置上 · the pads' sprites hear the press; the stage is drawn where the `stage` part is | `src/main.mjs` |
| `createUiScreenStack`（`@egret/engine/ui`） | 页面和对话框的栈：对话框在页面上面打开、关掉后回到原页 · the stack of pages and dialogs | `src/ui/screens.mjs`, `src/main.mjs` |
| `createUiSemantics` + `createBrowserSemantics` | 语义树和页面投影：读屏读到每个控件的名字，Tab 走焦点，状态行播报判定和结果 · the semantic tree and its page projection, with a status line for results | `src/main.mjs` |
| `game.loading` | 开场两张一批载入戏画和乐器图，失败时可以再试一次 · loading the paintings two at a time, with a retry | `src/main.mjs` |
| `game.browser.pointer.events` | 敲击区按下那一刻的时间戳，和按住、松开 · the time stamp of a pad's press, and its hold and release | `src/main.mjs` |
| `game.sprite` + Graphics | 方印、菱形、滚奏条、判定线、鼓槌、锣面和「彩」槽 · note seals, rolls, timing line, moving mallets, gong and cheer gauge | `src/view.mjs` |
| `game.text` | 音符上的谱字（英文下是拼音）、判定字、连击数 · the syllables on the notes, the judgement and the combo | `src/view.mjs` |
| `game.burst`、`game.shake` | 击打火花、撞击光环和乐器反应，减弱动画时保留静态反馈 · hit sparks, impact rings and instrument reactions, with static cues in reduced motion | `src/view.mjs` |
| `game.pause`、`resume`、`keys.pressed('pad:…')` | 暂停；手柄的四个键 · the pause; the gamepad's buttons | `src/main.mjs` |
| `createBrowserAudio`（`@egret/engine/web/audio`）及其混音器 · and its mixer | 伴奏、击打和校准板声走三个总线，暂停时冻结演奏时钟 · separate backing, effects and calibration buses, with a pauseable backing clock | `src/audio/sound.mjs` |
| `voice.position` | 曲子的时钟：伴奏声部的位置，减去输出延迟后是「耳朵听到的那一秒」 · the song's clock, less the output's delay | `src/audio/sound.mjs` |
| `encodeWav`（`@egret/engine/kit`） | 算出的鼓、锣、钹、板、京胡采样编成 WAV 交给混音器解码 · the computed samples encoded for the mixer to decode | `src/audio/sound.mjs` |
| `createTextTable` + `pickLanguage` | 中英文文字表，`missing()` 检查两种语言齐全，按浏览器语言开局 · the word table, checked complete | `src/i18n.mjs` |
| `createSaveStore` + `browserSaveStorage` | 设置和每张谱的最好成绩；坏档另存后重新开始 · settings and best runs; a broken save set aside | `src/saves.mjs` |
| `browserLanguages`、`prefersReducedMotion` | 开局的语言；关掉「减弱动画」时回到系统设置 · the first language; the system's motion setting | `src/main.mjs` |

## 美术与声音 · Art and audio

- 主画、金字题签、木构戏台、三张戏画、角色身段和鼓锣按面为原创生成美术，采用 WebP。五连击点亮五盏台灯，双锣合击让角色亮相。 · The generated artwork includes the cover, brush lettering, painted theatre, three act portraits, character poses and instrument faces. Five consecutive hits light five lamps. A paired gong strike cues a flourish.
- 选戏可试听乐句。京胡、笛、拨弦与笙分曲编配，单皮鼓和锣钹保留清晰起音。伴奏与打击声在 Worker 合成，白鹭负责播放和混音。判定沿用原来的伴奏时钟。 · Each act previews a phrase. Fiddle, flute, plucked strings and reed colours leave room for the drum and gong attacks. A worker synthesizes the score and strokes for Egret's mixer. The backing clock still drives judgement.

## 验证 · Verification
- 2026-11-28: Windows WebKit iPhone 15 Pro 配置的本机候选首屏、触屏代表路径；非物理 iPhone；见 [QUALITY](QUALITY.md)。 · Candidate launch and representative touch route on Windows WebKit with the iPhone 15 Pro profile; not a physical iPhone. See [QUALITY](QUALITY.md).

- `node --test test/*.test.mjs` 覆盖谱面、判定、失误选段、戏台反馈、合成音频、存档和本地化。 · Tests cover charts, timing, phrase selection, stage feedback, sound synthesis, saves and localization.
- `node test/accept.mjs` 以真实浏览器输入和按时钟自动敲击检查《急急风》易、回板练习、整曲纪录、延迟校准、语言、触控与读屏名称。 · Browser input and an automated player cover Swift Wind on Easy, phrase practice, the scorebook, calibration, language, touch and accessible names.
- `node vendor/egret.mjs verify --screens --play test/screen-route.mjs --out <new-directory>` 检查选戏、设置、演出、暂停与继续。 · Inspect the programme, settings, stage, pause and resume across screen profiles.
- 2026-12-16 本地验收见 [QUALITY.md](QUALITY.md)，Windows PC 键盘和 Fold7 外屏触控分别完成三曲、压轴、暂停续奏及回板练习。 · Automated keyboard input on Windows and touch input on a physical Fold7 cover screen completed all three songs, the encore, pause and resume, and phrase practice.
- 仓库根目录执行 `node tools/quality.mjs OperaDrums` 做自动品质检查，结果写在 [QUALITY.md](QUALITY.md)：自动项全部达标。 · `node tools/quality.mjs OperaDrums` writes [QUALITY.md](QUALITY.md); every automatic item passes.

## 已知问题 · Known issues

- 无头环境检测到软件渲染时画布按 0.75 倍像素比画，字和线会略软；有显卡时不受影响。 · Under software rendering the canvas is drawn at a pixel ratio of 0.75 and looks a little soft; a GPU is not affected.
- 界面文字都是无衬线字，没法用衬线字排标题（ENGINE-NOTES 7）。 · Every interface word is sans-serif; the title cannot be set in a serif face (item 7).
- 用浏览器协议发出的按键时刻不是真人的时刻，所以验收只断言真按键「得到了判定」，准不准由页面里按时钟敲的那一段来量。 · Keys sent through the browser protocol do not carry a player's timing, so the acceptance only checks that real keys are judged.
- 手柄的键每帧读一次，时刻会晚到一帧（最多约 17 毫秒）；键盘和触屏用的是事件自己的时间戳。菜单里的手柄操作没有在真手柄上试过。 · Gamepad buttons are read once a frame and may be up to a frame late; keys and touch use their events' own time stamps. The gamepad in the menus was not tried on a real pad.
- 读屏只在无头 Chromium 的无障碍树里查过名字，没有用真的读屏软件听过。 · Screen-reader names were checked only in headless Chromium's accessibility tree, not heard through a real screen reader.

## 已解决 · Solved

- 双锣按左右位置和按下时间配对。暂停、离场时清掉待合击的第一手，离场还会收住上一曲的余音。Fold7 换曲时若音频输出延迟突然跳到十几秒，谱面沿用最近可信的延迟，直至读数稳定。 · Doubles use opposite pads and press timestamps. Pausing or leaving clears a pending pair. Leaving also cuts the previous act’s tails. If the Fold7 reports seconds of output latency on a song change, timing retains the last credible delay until the readings converge.

- 所有界面从网页按钮和 CSS 改成引擎的数据界面、屏幕栈和语义树（引擎 `aab331d`）。标题、对话框、结算和演出页横竖屏各一套部件；载入失败时有「再试一次」。 · Every screen moved from page buttons and CSS to the engine's views, screen stack and semantic tree (engine `aab331d`), with a wide and a tall set of parts and a retry when loading fails.
- 上线后发现英文下标题、开演按钮和戏名比部件宽、画到了旁边（ENGINE-NOTES 22、23）：量字改用引擎同样的字体，放不下的字缩小或在「 · 」处分两行；竖屏手机上三档难度和暂停菜单改成一行一个的大按钮，说明文字加大；戏台的音符在戏台边上截断。 · In English the title, the way in and the act names ran past their parts on the live page (items 22 and 23): words are measured in the engine's font and shrunk or broken at « · »; upright, the difficulties and the pause menu are full-width buttons and the words larger; notes are cut at the stage's edge.
- 上线后发现读屏会念出 `readout-box`、`chosen-qiba` 这样的内部名字（ENGINE-NOTES 21）：需要绑定的面板都给了读得懂的名字，戏画当作装饰不进语义树，验收里加了这一项。 · Internal names such as `readout-box` reached screen readers on the live page (item 21): bound panels now have words for a person, the portraits are decoration, and the acceptance checks it.
- 页面按钮上的 Tab 和 Space 失灵（ENGINE-NOTES 1）：引擎已修好；现在没有页面按钮，敲击键只读时间戳、不停止传播。 · Tab and Space on the page's buttons (item 1): fixed in the engine; no page buttons are left.
- 透明画布下面是黑的（ENGINE-NOTES 2）：引擎已修好。 · The black holder (item 2): fixed in the engine.
- 页面上两个音频输出（ENGINE-NOTES 5）：`play({ audio: false })`。 · Two sound outputs (item 5): `play({ audio: false })`.
- 通过白鹭的横屏手机、竖屏和大屏部件处理适配。Fold7 横屏暂停键原来只有 25.4 像素高，现在约 57 像素。 · Native layout variants increased Pause on the Fold7 cover in landscape from 25.4 to about 57 CSS pixels high.
- 最密的谱上帧时间 p95 33 毫秒（ENGINE-NOTES 3）：音符改成方印（鼓）和菱形（锣），只用矩形，回到 16.7 毫秒；形状不同也让分不清红和金的人能区分两种音符。 · 33 ms p95 on the densest chart (item 3): the notes are rectangles now, which also tells them apart without colour.
- 伴奏声部的位置比听到的早约 41 毫秒（ENGINE-NOTES 4）：用 `AudioContext.getOutputTimestamp()` 换算成「正在出声的那一秒」。 · The voice's position ahead of the sound (item 4), turned into what is heard.
- `play` 返回前帧就开始了，入口里还没定义的常量被帧函数读到而报错：帧函数在入口准备好之前什么也不做。 · Frames began before the entry had finished; the frame does nothing until the page is ready.
- 滚奏结束的那一刻正好是下一个音符时，最后几下会被判到下一个音符上：滚奏里的击打先归滚奏，结尾不含端点。 · Strokes at the end of a roll were judged on the next note; inside a roll strokes belong to the roll, and its end is not part of it.
- 京胡曲调原先是随机走出的五声音阶句子：现在每首曲子有固定的主旋律，在过门里变奏。 · The fiddle once walked the scale at random; each song now has a written hook, varied in the bridges.

## 未完成 · Unfinished

- 真机外放与蓝牙延迟、真手柄、读屏和新版在 iOS 上的验收。 · Speaker and Bluetooth latency, a physical gamepad, a screen reader and the new build on iOS still need checks.
- 更多曲目，以及按真实曲牌写的京胡旋律。 · More songs, and fiddle melodies from real tunes.
- 自选练习段和慢速播放。 · Manual loop selection and slower playback.

## 目录结构 · Layout

| 路径 · Path | 用途 · Purpose |
|---|---|
| `index.html`, `style.css` | 页面、导入表和载入提示 · page, import map and boot line |
| `src/main.mjs` | 入口：存档、语言、`play`、载入、声音、击打、画面切换、校准、语义树 · the entry |
| `src/ui/screens.mjs` | 标题、怎么敲、压轴、设置、校准、暂停、结算的数据界面和屏幕栈 · the views of the title, dialogs and curtain calls, and the screen stack |
| `src/ui/stage-ui.mjs` | 演出页：曲名、进度、得分、跟练提示、读数和四块敲击区 · the performance page and its pads |
| `src/ui/skin.mjs`, `src/ui/wrap.mjs` | 配色和皮肤；长句折行 · colours and skin; wrapping long sentences |
| `src/view.mjs` | 高对比音符、节拍标线、乐器动画和判定 · moving notes, beat guides, instruments and judgement |
| `src/encore-stage.mjs` | 压轴挑战的鼓势、爆发和倒数画面 · the encore's power, burst and countdown |
| `src/sim/reprise.mjs` | 按本局失误组成练习段 · build a practice phrase from the current run |
| `assets/`, `src/theatre.mjs`, `src/stage-drawing.mjs` | 戏台与原创戏画、引擎绘制的谱字印章和器乐 · theatre paintings, note seals and instrument artwork |
| `src/audio/synth.mjs`, `src/audio/render-audio.mjs` | 音乐与器乐合成、后台生成 · score and percussion synthesis and its worker |
| `src/audio/sound.mjs` | 交给引擎混音器；曲子的时钟 · the engine's mixer; the song's clock |
| `src/sim/songs.mjs` | 锣鼓经的点子和三首曲子 · the patterns and the songs |
| `src/sim/chart.mjs` | 按难度排谱面 · charts by difficulty |
| `src/sim/judge.mjs` | 判定、连击、得分、「彩」槽、名次 · the judging |
| `src/sim/lesson.mjs`, `src/sim/feedback.mjs` | 跟练的四步和早、晚、漏、敲错的提示 · the lesson's steps and its feedback |
| `src/sim/encore.mjs` | 压轴挑战的谱面与计分 · the encore's chart and scoring |
| `src/sim/bot.mjs`, `tools/balance.mjs` | 电脑玩家和谱面检查 · the computer player and the chart check |
| `src/i18n.mjs`, `src/saves.mjs` | 文字表、存档 · the words, the save |
| `test/` | Node 测试、浏览器验收和截图基线 · tests, acceptance and baselines |
| `vendor/` | 引擎副本 · the engine copy |

## 引擎副本 · Engine copy

在仓库根目录运行以下命令，从共享快照还原本地引擎。 · Run this at the repository root to restore the local engine from the shared snapshot.

```sh
node tools/engine-files.mjs hydrate --game OperaDrums
```

引擎副本取自 [Egret_rebuild](https://github.com/cnedwin/Egret_rebuild) 提交 `8bf75d8048779bd53515ecd39a01f39942d65e81`（v7.7.0），由引擎仓库的 `tools/vendor-game.mjs` 复制，见 [vendor/SOURCE.md](vendor/SOURCE.md)。用到的入口：`@egret/engine/play`、`@egret/engine/kit`、`@egret/engine/web/kit`、`@egret/engine/web/audio`（连同它的混音器 `@egret/engine/audio`）、`@egret/engine/ui`、`@egret/engine/ui/semantics`、`@egret/engine/web/semantics`、`@egret/engine/web/view`。

The engine copy is from [Egret_rebuild](https://github.com/cnedwin/Egret_rebuild) commit
`8bf75d8048779bd53515ecd39a01f39942d65e81` (v7.7.0), copied by the engine's `tools/vendor-game.mjs`; see
[vendor/SOURCE.md](vendor/SOURCE.md). Entries used: `@egret/engine/play`, `@egret/engine/kit`, `@egret/engine/web/kit`,
`@egret/engine/web/audio` with its mixer `@egret/engine/audio`, `@egret/engine/ui`, `@egret/engine/ui/semantics`,
`@egret/engine/web/semantics` and `@egret/engine/web/view`.

```sh
node tools/vendor-game.mjs ../PortedGamesEgret/OperaDrums @egret/engine @egret/engine/play @egret/engine/kit @egret/engine/web/kit @egret/engine/audio @egret/engine/web/audio @egret/engine/ui @egret/engine/ui/semantics @egret/engine/web/semantics @egret/engine/web/view @egret/engine/display
```
