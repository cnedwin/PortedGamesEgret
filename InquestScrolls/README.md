# 洗冤笔录 · The Inquest Scrolls

## 简介 · Introduction

洗冤笔录是基于[新白鹭引擎 Egret Rebuild](https://github.com/cnedwin/Egret_rebuild)独立开发的宋代刑侦推理游戏 Demo。南宋淳祐年间，新到任的提点刑狱官沈砚巡按虚构的蘅州，翻出白蘋县四份结论“太干净”的检验格目，叫仵作老秦备好酒醋、银钗和红油伞，一案一案地覆检。

- 每一案是一幅定格在案发瞬间的宋画长卷：拖动看全图，双指或滚轮缩放。点人、点物，翻文书和账簿，在白描正背人形图上看伤痕，把关键的人名、器物、痕迹、死因、处所和情由收进词囊。
- 卷宗逐页填空：把词拖进同色的空位，把名字放到肖像下。一页填满才能核验——全对盖朱印，错两处以内只说“尚有两处以内不实”，再多只说“不实”，从不说错在哪里。提示分三级：先指区域，再指证物，最后问一个问题，永远不给答案。
- 六案分三卷，第一案由老秦手把手教，之后一案难过一案，六案连成一桩伪造会子的大案；最后一卷由玩家亲手写判词。笔录随时可写可改，和每案的进度、词囊、已填的空一起自动存档。
- 人物、地名、案情全部原创；验尸手法、检验格目、正背人形图、州县检验制度依《洗冤集录》与《宋史·刑法志》写成，出处见 [docs/DESIGN.md](docs/DESIGN.md)。画面是文生图生成的工笔重彩分层大图，界面全部由引擎绘制；配乐和音效全部由代码合成。

The Inquest Scrolls is a Song-dynasty detective deduction game demo built independently on the [new Egret engine,
Egret Rebuild](https://github.com/cnedwin/Egret_rebuild). In the Chunyou years of the Southern Song, Shen Yan, a newly
arrived judicial intendant, tours the fictional prefecture of Hengzhou, finds four inquest forms from Baipin County whose
findings are "too clean", and with Old Qin, his coroner's aide, reopens them one by one.

- Each case is a Song-style handscroll frozen at the moment of the crime: drag to look around, pinch or scroll to zoom.
  Tap people and things, read letters and ledgers, see the wounds marked on the front and back body chart, and put the
  key names, objects, marks, causes, places and motives into your pouch.
- The dossier is filled in page by page: drag each word into a blank of its colour and each name under its portrait. A
  full page can be checked: all right and it is sealed in red; two or fewer wrong and it says only that; more and it
  says only "not true". It never says which. Hints come in three levels — where to look, which evidence, then a
  question — and never give the answer.
- Six cases in three scrolls: Old Qin teaches the first, each one after is harder, and the six join into one case of
  forged paper money; in the last scroll the player writes the verdict in their own words. Notes can be written and
  changed at any time and are saved with each case's progress, pouch and filled blanks.
- Every person, place and case is original; the inquest methods, the inquest form, the body chart and the county
  inquest procedure follow the *Collected Cases of Injustice Rectified* (洗冤集录) and the *History of Song* (see
  [docs/DESIGN.md](docs/DESIGN.md)). The art is generated in layers in the gongbi style; the interface is drawn by the
  engine; the music and sound are synthesized in code.

试玩 · Play: <https://cnedwin.github.io/PortedGamesEgret/InquestScrolls/>

## 玩法与操作 · How to play

**一案的流程 · A case**：读案情 → 在现场点人、点物、点文书，读它们写了什么，点带下划线的字收进词囊 → 打开卷宗，按颜色把词放进空位、把名字放到肖像下 → 一页填满就核验，全对盖印 → 所有页盖印即结案（最后一案还要写判词）。 · Read the report → tap people, things and documents in the scene and tap underlined words into the pouch → open the dossier and put words into blanks of their colour, names under portraits → check a full page; all right seals it → every page sealed closes the case (the last case also needs the verdict).

**对勘与摘录 · Compare and excerpt**

朱印标出未阅证物，青印表示尚有可收的词。点画面两侧的箭头可移到画外的证物。每案有一道可选的对勘题。挑两件已阅证物并读，找到矛盾后可从对勘页重看。它不会代填卷宗，也不消耗提示。摘录只把已收的词和查过的伤痕写入本案笔录，没有可收词的证言可以整段摘录。重复摘录不会重复写入。点空位可先筛同类词，核验盖印前可逐步撤销。

Red marks indicate unread exhibits. Jade marks indicate uncollected words. Use the edge arrows to find more evidence. Each case has an optional question. Compare any two inspected sources and revisit a discovered contradiction without spending a hint or filling any blank. Excerpts copy collected words and inspected marks, or a full statement if there are no words to collect. Identical excerpts are skipped. Select a blank to filter slips by category and undo edits before sealing the page.

**遇到疑点 · Stuck on a clue?** 点一下卷宗里拿不准的空位再要提示。回到现场后，后两次提示仍围绕这个空位。第二案起，在笔录或判词里点「前案」，可以翻看已结案件的结案文、自己发现的疑点和笔录。写判词时点「查卷」重读本案，点「写判词」回来接着写，已确认输入的内容自动保存。

Select an empty space before asking for a hint. The next two hints stay with it even after you return to the scene. From case two, open Past cases in your notes or verdict to revisit closed cases, discoveries and personal notes. In the final case, use Dossier to check the sealed pages and return to the verdict. The game saves committed text as you write.

| 输入 · Input | 操作 · Controls |
|---|---|
| 鼠标 · Mouse | 点人、点物、点词；拖动画面平移，滚轮缩放；把词签拖到空位，或先点词签再点空位；点已填的空清掉它；悬停时显示证物名 · click people, things and words; drag to pan, scroll to zoom; drag a slip onto a blank, or click the slip then the blank; click a filled blank to empty it; hover names the evidence |
| 键盘 · Keys | Tab / Shift+Tab 换焦点（证物、按钮、空位、词签），Enter / 空格 确认，Esc 返回，J 卷宗，E 对勘，N 笔录，H 提示，方向键 / WASD 平移，+ / − 缩放 · Tab / Shift+Tab move the focus (evidence, buttons, blanks, slips), Enter / Space confirm, Esc back, J dossier, E compare, N notes, H hint, arrows / WASD pan, + / − zoom |
| 手柄 · Gamepad | 十字键 / 肩键换焦点，A 确认，B 返回，Y 卷宗，X 提示，摇杆平移，LT / RT 缩放 · d-pad / bumpers move the focus, A confirm, B back, Y dossier, X hint, stick pans, triggers zoom |
| 触屏 · Touch | 点按、拖动平移、双指缩放；拖词签进空位或点了再点 · tap, drag to pan, pinch to zoom; drag slips into blanks or tap one and then the other |

判词写在引擎的画布文字输入里（输入法照常可用）；微信小游戏里没有文本框，判词和笔录改用字盘点选。设置里可以切换语言、关音效和音乐、减弱动画、重读全卷。 · The verdict is typed into the engine's canvas text input (input methods work); a WeChat mini game has no text field, so there the verdict and the notes are tapped out on a board. The settings switch the language, turn sound and music off, reduce motion and start the book again.

网址参数 · URL parameters：`?lang=zh|en`、`?quality=low|high`、`?case=c1`…`c6`（直接进案 · straight into a case）、`?board=1`（字盘 · the word board）、`?plain=1`（不用 CanvasKit，像小游戏一样用标签拼段落 · paragraphs from labels, as in the mini game）。

用局域网 HTTP 试玩时，若浏览器未提供 `crypto.subtle.digest`，游戏会自动用引擎文字标签排版，笔录和判词用字盘输入，画质设置保持不变。HTTPS 和 localhost 下提供该接口时，默认使用 CanvasKit，字体清单校验失败仍会停止加载。

On LAN HTTP, browsers without `crypto.subtle.digest` use engine labels for paragraphs and the word board for notes and verdicts. Art quality stays unchanged. HTTPS and localhost with that API default to CanvasKit and still reject a font manifest that fails verification.

## 案卷与史料 · The cases and the sources

| 卷 · Scroll | 案 · Case | 初检说 · The first inquest said | 覆检的关键 · What the second inquest turns on |
|---|---|---|---|
| 卷一 · 初检之疑 | 纸坊悬梁 · The Beam at the Paper Mill | 自缢 · hanged himself | 项下绳痕交过、指甲里的皮屑：勒死后吊起 · a mark crossing at the nape, skin under the nails: strangled, then hung |
| 卷一 · 初检之疑 | 渡口浮尸 · The Body at the Ferry | 醉酒落水 · drunk and drowned | 口鼻无水沫、指甲无沙泥、脑后他物伤：打死后推入水 · no froth, no sand under the nails, a blunt wound: killed, then put in the river |
| 卷二 · 城中之案 | 质库茶毒 · Tea at the Pawnshop | 急病暴卒 · a sudden illness | 银钗探喉青黑、皂角水洗不去：信石入盏 · the silver pin turns black and stays so: arsenic in the cup |
| 卷二 · 城中之案 | 刻坊夜火 · Fire at the Engraver's | 失火烧死 · burned in a fire | 口鼻无烟灰、刃伤在先：杀人后放火 · no ash in the mouth and nose, a blade wound first: killed, then burned |
| 卷三 · 合卷 | 镰刀聚蝇 · Flies on the Sickle | 沈砚亲临初检 · Shen Yan's own first inquest | 十几处镰刀斫伤而钱袋未失：寻仇不是劫财；全村镰刀摆在日头下，苍蝇只落一把，柄刻三道横 · a dozen sickle cuts and the purse untouched: revenge, not robbery; of the village's sickles laid in the sun the flies settle on one, marked with three bars |
| 卷三 · 合卷 | 县尉书房 · The Sheriff's Study | 畏罪自缢、留下认罪书 · hanged himself in guilt, with a confession | 真是自缢，可认罪书墨迹未干、砚台是干的：书是别人写的 · truly hanged, but the confession is wet and his inkstone dry: someone else wrote it |

规则、谜题的“线索 → 结论”数据、核验与提示，以及每一条史料的原文和出处见 [docs/DESIGN.md](docs/DESIGN.md)；图片的提示词和来源见 [docs/ASSETS.md](docs/ASSETS.md)。 · The rules, the clue → conclusion data, checking and hints, and the text and source of every historical detail are in docs/DESIGN.md; the prompt and origin of every picture are in docs/ASSETS.md.

## 平台 · Platforms

- 网页：电脑横屏 1280×720、手机竖屏 720×1280 两套布局，转屏后根据扩展舞台恢复观察位置、证物和当前页。 · The web edition uses 1280 × 720 wide and 720 × 1280 tall designs. Rotation restores the scene position and open sheet on the expanded stage.
- 微信小游戏：竖屏。`node InquestScrolls/tools/wechat.mjs --engine <Egret_rebuild> --esbuild <esbuild> --playwright <playwright/index.mjs> --out <新目录>` 先整理一份小游戏用的目录（不带 CanvasKit、字体构建和高清背景，图片按手机屏缩小），交给引擎的 `tools/wechat/export-wechat.mjs` 打包（WebP 转 JPEG/PNG），再把 `assets/art/` 设成分包，开局后下载。旧版实测主包 2.20 MB、图片分包 9.38 MB、合计 11.57 MB（上限 4 MB / 30 MB）。小游戏里段落用引擎的画布文字标签拼出来（`src/view/plainText.mjs`），判词和笔录用字盘。 · The WeChat mini game, upright: the script above puts together a copy fit for a mini game (no CanvasKit, no font build, no full-size backgrounds, pictures sized for a phone), packs it with the engine's exporter (WebP as JPEG or PNG) and makes `assets/art/` a subpackage downloaded after the start. Earlier build: main package 2.20 MB, picture subpackage 9.38 MB, 11.57 MB in all (limits 4 MB and 30 MB). In the mini game paragraphs are put together from the engine's canvas labels and the verdict and the notes use the board.

## 引擎能力对照表 · Engine capabilities

| 引擎入口 / API · Entry / API | 在本游戏中的用途 · Use in this game | 文件 · File |
|---|---|---|
| `observeDisplay`, `setZIndex` (7.6) | 关闭卷片时归还图片租约。关闭卷宗也会取消尚在加载的老秦指引。 · Closing a card releases its picture. Closing a dossier cancels any pending lesson from Old Qin. | `src/view/pictures.mjs`, `src/view/casebook.mjs` |
| `@egret/engine/play` · `game.browser.prepareTextures` | 开卷时优先准备底画和场上人物、物件，证物特写等打开卷片时再绘制 · Prepare the panorama and its figures and props when a case opens. Evidence close-ups can wait for their cards | `src/view/pictures.mjs`, `src/view/casebook.mjs` |
| `@egret/engine` · `beginRadialGradientFill` | 提示在证物落点留一道空心金圈，随长卷平移缩放，圈宽保持不变 · A hollow gold halo tracks the clue pin and stays the same screen size while zooming | `src/view/scene.mjs` |
| `@egret/engine/play` · `play` | 画布、舞台、帧循环；横屏 1280×720、竖屏 720×1280 两套布局，`fit: expand` 与 `arrange` 重排；键盘、指针、手柄、`onTap`、`tween`、`after` · canvas, stage and loop; the wide and tall layouts, reflowed on rotation; keys, pointer, pad, taps, tweens, timers | [src/main.mjs](src/main.mjs) |
| `play({ renderMode: 'on-demand' })` | 标题和静置的卷宗保留上一帧。全屏卷宗盖住现场时暂停底层环境动画 · still screens keep their last frame, and background scene animation pauses under the full-screen dossier | [src/main.mjs](src/main.mjs), [src/view/casebook.mjs](src/view/casebook.mjs) |
| `game.gestures`（drag、pinch） | 拖动平移现场、双指缩放 · drag to pan the scene and pinch to zoom | [src/view/casebook.mjs](src/view/casebook.mjs), [src/view/dossier.mjs](src/view/dossier.mjs) |
| `game.dragAndDrop`（source、target） | 把词签拖进卷宗空位：只接收同类的词，悬停变色，落下即填 · word slips dragged into blanks: a blank takes only its kind, shows the hover and fills on the drop | [src/view/dossier.mjs](src/view/dossier.mjs) |
| `@egret/engine/paragraph` · `createParagraphCache`、`createParagraph`（`textGeometry`、`runs`） | CanvasKit 就绪后为新开的卷宗、证物等长文排版；带颜色的词段；用文字几何（`getSelectionRects`、`clusters`、`hitTest`）定位空位、找点中的词、画下划线 · new paragraphs laid out by CanvasKit when ready, with coloured runs; the text geometry places the blanks, finds the word under a finger and draws the underlines | [src/view/type.mjs](src/view/type.mjs), [src/view/dossier.mjs](src/view/dossier.mjs), [src/view/card.mjs](src/view/card.mjs) |
| `@egret/engine/web/paragraph` · `createCanvasKitFontSetProvider` | CanvasKit 段落提供者，字体集合来自资源清单 · the CanvasKit paragraph provider over the manifest's font set | [src/view/type.mjs](src/view/type.mjs) |
| `admitResourceManifest` · `createManifestFontContentLoader` · `createFontContentLoader` | 按清单载入宋体与书法字体。官网的静态资源服务接管后，通过引擎字体加载器等待同站重试，并复核路径、长度和 SHA-256。独立运行沿用默认清单加载器。 · Both font subsets use the engine manifest. Under the site's recovery worker the font loader allows time for same-origin retries and checks the path, length and SHA-256. Standalone runs retain the default manifest loader. | [src/view/type.mjs](src/view/type.mjs), [src/view/hosted-font.mjs](src/view/hosted-font.mjs), [tools/assets/fonts.mjs](tools/assets/fonts.mjs) |
| `engine.createAssetGroup` + `createAssetType` + `@egret/engine/web/kit` · `createBrowserImageTextureProvider` | 每案的背景、人物、器物、人形图作为一组载入，案开时一并解码、案关时一并释放；WebP 走浏览器解码 · each case's pictures loaded as one group when it opens and let go when it closes; WebP decoded by the browser | [src/view/pictures.mjs](src/view/pictures.mjs), [src/view/scenes.mjs](src/view/scenes.mjs) |
| `@egret/engine/web/text-input` · `createBrowserTextInput` | 判词和笔录共用引擎的原生输入组件。笔录自动保存，收起输入框后由引擎段落绘制 · verdict and notes share Egret’s native input component. Notes autosave and return to canvas paragraphs when editing ends | [src/view/verdict.mjs](src/view/verdict.mjs), [src/view/notes.mjs](src/view/notes.mjs) |
| `@egret/engine/layout` · `planLinearLayout` | 卷宗页签、工具栏、词签行、菜单按钮的排列 · tabs, the tool bar, rows of slips and menu buttons | [src/view/dossier.mjs](src/view/dossier.mjs), [src/view/casebook.mjs](src/view/casebook.mjs), [src/view/screens.mjs](src/view/screens.mjs) |
| `@egret/engine/web/hover` · `createBrowserHoverInput` | 鼠标悬停证物时高亮并显示证物名，滚轮缩放 · hovering evidence lights it and names it; the wheel zooms | [src/view/casebook.mjs](src/view/casebook.mjs) |
| `@egret/engine/web/audio` · `createBrowserAudio` + `@egret/engine/kit` · `encodeWav` | 代码合成的古琴、洞箫、编钟、木鱼音色与音效，经引擎混音器播放；四段配乐预先合成为 MP3 · synthesized qin, xiao, bells and woodblock, played through the engine's mixer; four pieces pre-rendered to MP3 | [src/audio/sound.mjs](src/audio/sound.mjs), [src/audio/synth.mjs](src/audio/synth.mjs) |
| `@egret/engine/kit` · `createSaveStore` | 每案的进度、词囊、已填空位、提示和笔录，带版本；坏档另存后重开 · each case's progress, pouch, blanks, hints and notes, versioned; a broken save set aside | [src/saves.mjs](src/saves.mjs) |
| `browser.createLabel`（`game.browser`） | 标题、按钮、印文等短字；小游戏里段落也由它按行拼出 · titles, buttons and seal words; in the mini game paragraphs too, line by line | [src/view/type.mjs](src/view/type.mjs), [src/view/plainText.mjs](src/view/plainText.mjs) |

## 已验证 · Verified
- 2026-11-28: Windows WebKit iPhone 15 Pro 配置的本机候选首屏、触屏代表路径；非物理 iPhone；见 [QUALITY](QUALITY.md)。 · Candidate launch and representative touch route on Windows WebKit with the iPhone 15 Pro profile; not a physical iPhone. See [QUALITY](QUALITY.md).

- `node --test InquestScrolls/test/*.test.mjs`：48 项通过（Node 24）。案卷审计——六案在中英两套案卷里各自可解、每个空的答案唯一、词囊里没有能同时填进两个空的词，且审计能抓出改坏的案卷；规则（收词、填空、核验的三种结果、三级提示、判词按关键词判定）；存档（新档、坏档、版本）；文字表中英齐全；字体子集盖住全部用字；引擎副本与 import map 一致、规则不碰引擎和页面。 · 48 tests pass in Node 24: the case audit (each case solvable in both languages, every blank with one answer, no word fitting two blanks, a broken case caught), the rules, the save, the word table, the font subset and the engine copy.
- `node InquestScrolls/test/accept.mjs`：无头 Chromium（SwiftShader 软件渲染）里走完标题 → 序 → 案情 → 第一案：鼠标点掉老秦、点尸身、点词收进词囊，J 打开卷宗，用鼠标把词签拖进空位，先错一处得到“尚有两处以内不实”，改对盖印，人物页对上名字后结案；第二案连要三级提示；在原生文本框里写笔录并存档；设置里关音乐、切英文；最后一案用画布文字输入写判词、呈上、看到终卷；不用 CanvasKit、用字盘的小游戏模式下证物、笔录和判词都能完成；坏档重开；竖屏 720×1280 打开案件。标题与盖印的卷宗两张截图基线一致，没有控制台错误。 · The whole walk in headless Chromium with software rendering, as listed, with two matching baselines and a clean console.
- 历史验收 · Earlier build only · 微信小游戏：`tools/wechat.mjs` 导出（主包 2.20 MB，合计 11.57 MB），`node InquestScrolls/test/minigame.mjs` 在引擎的微信替身里（GameGlobal 只有 wx、控制台和计时器，390×844 竖屏，鼠标当手指）从标题一路点进第一案、点尸身收词、在卷宗里填空并点核验盖印、用字盘写笔录、在最后一案用字盘写判词并呈上结案；页面上没有多出元素，没有错误。 · Exported and played in the engine's WeChat stand-in, as listed, with no element leaked and no error.
- `node tools/check-standard.mjs InquestScrolls --strict`、`npm run check:showcase`、`node tools/capability-matrix.mjs --check` 通过。 · The standard, showcase and capability checks pass.

## 已知问题 · Known issues

- 7.5.0 独显复查 / Hardware follow-up — [**L1**](QUALITY.md)。

- 网页版已在 Windows Chrome 和三星 Galaxy Z Fold7 复测。设备、流程和帧时间见 [QUALITY.md](QUALITY.md)。微信开发者工具、实体手柄与扬声器听感尚未验收。 · The web game was tested on Windows Chrome and a Samsung Galaxy Z Fold7. See [QUALITY.md](QUALITY.md) for devices, scenarios and frame intervals. WeChat DevTools, physical controllers and speaker playback are unverified.
- 小游戏没有网页字体，标签用系统自带的中文字体，标题不是书法字；舞台按 720×1280 居中，长屏上下留边。 · The mini game has no page fonts: its labels use the system's Chinese face, so titles are not in the brush face; the 720 × 1280 stage is centred with bars on a tall screen.
- 小游戏的图片分包靠 `wx.loadSubpackage` 开局下载；替身没有这个接口，所以分包下载这一步只在代码里，没有被运行过。 · The picture subpackage is downloaded with `wx.loadSubpackage`; the stand-in has no such call, so that step has not been run.
- 小屏词签和工具栏按触控高度排版，正文中的紧邻空位只扩展到中线，个别行内点击区域仍可能小于 44 CSS px。可先点词签，或用键盘选择。 · Slips and toolbar buttons use touch sizing. Inline targets expand only to the midpoint between close neighbours and can be smaller than 44 CSS px. Select a slip first or use keyboard navigation.

## 已解决 · Solved

- 启动时只取一份校验过的字体，封面并行载入。约 8.6 MB 的 CanvasKit 在首屏可操作后准备，期间先用引擎文字标签，已展开的证物不替换命中几何。 · A single verified set of fonts loads alongside the cover. The 8.6 MB CanvasKit module starts in the background after the first screen becomes interactive. Egret labels handle early reading. An open exhibit retains its text geometry.

- 软件渲染下标题的帧时间 p95 原来约 67 ms（F1 不达标）：随引擎 `95897d7` 改用 `renderMode: 'on-demand'`，静止的画面保留上一帧；标题和过场的背景不再慢慢平移，焦点框只在移动时重画。当时记录的 p95 为 16.8 ms。现场里的灯焰、水纹等环境动态照常每帧画。 · The title's frame time was about 67 ms at p95 under software rendering: with the engine's on-demand drawing (`95897d7`) a still screen keeps its frame, the backdrops no longer drift and the focus ring is drawn only when it moves. That run recorded 16.8 ms. The scenes' flames and water still draw every frame.

- 按钮点不中：引擎只拿节点自己的绘制做命中区，按钮的底画在子节点上，所以点不到；按钮自己补一块透明命中区（ENGINE-NOTES 第 5 条）。 · Buttons could not be clicked: the engine hits only a node's own drawing; each button now draws a clear hit box of its own (ENGINE-NOTES 5).
- 标签在重排后消失或残留：移除精灵不会释放标签的光栅缓存，统一用 `type.discard` 先释放再移除（第 6 条）。 · Labels vanished or lingered after re-layout: removing a sprite does not free a label's raster, so `type.discard` lets it go first (item 6).
- 字盘五十个字签让一帧超过引擎的 64 张图上限（`FRAME_IMAGE_BUDGET`）：一行字签合成一个标签，打开卷宗时不画底下的现场（第 8 条）。 · A fifty-tile board went over the engine's 64 images a frame: each row of tiles is one label now, and the scene is not drawn under the dossier (item 8).
- `game.image` 只收 PNG：美术是 WebP，改用 `createBrowserImageTextureProvider` 注册成资源类型（第 2 条）。 · `game.image` takes PNG only: the WebP art goes through `createBrowserImageTextureProvider` as an asset type (item 2).
- 小游戏里舞台比游戏区大，指针坐标和 `localToGlobal` 差一个偏移：点词、悬停都先换算（第 9 条）。 · In the mini game the stage is larger than the game's area: pointer and `localToGlobal` points are converted before use (item 9).
- 宋体子集按游戏全部文字加 GB2312 一级字生成，CanvasKit 遇到缺字会整段拒排（`PARAGRAPH_GLYPH_UNRESOLVED`），所以 Node 测试检查每个字都在子集里；玩家笔录单独按行使用系统字体回退。 · The body font subset holds every character of the game plus GB2312 level 1, since CanvasKit refuses a paragraph with a missing glyph; a test checks the subset, and user notes use system fallback for additional characters.

## 未完成 · Unfinished

- 竖排文字：引擎段落不支持竖排，横屏标题逐字排列书法标签，卷宗正文仍是横排（第 1 条）。 · Vertical text: the engine's paragraphs do not set text vertically; the wide title stacks individual brush labels and the dossier stays horizontal (item 1).
- 判词按关键词和词组判断，支持部分繁体写法与英文词形。复杂否定、同义改写仍可能误判。 · Verdict checking uses keywords, some traditional character variants and English word forms. Unusual paraphrases or complex negation may be misread.
- 网页版将控件名称和前案正文投影到语义树，尚未用读屏软件跑完六案。 · The browser exposes control names and archive text through its accessibility tree. A full screen reader run is pending.

## 目录结构 · Layout

| 路径 · Path | 内容 · Contents |
|---|---|
| `index.html` | 页面、import map、CanvasKit 脚本 · the page, the import map, the CanvasKit script |
| `src/main.mjs` | 入口：游戏、存档、声音、焦点、键位、画面切换、小游戏识别 · the entry |
| `src/sim/` | 规则（不碰页面和引擎）：`kinds.mjs` 词的六类，`cases/c1…c6.mjs` 案卷数据，`text.mjs` 文本解析，`audit.mjs` 谜题审计，`rules.mjs` 收词、填空、核验、提示、判词 · the rules, free of the page and the engine |
| `src/view/` | 画面：`casebook.mjs` 案件画面，`scene.mjs` / `scenes.mjs` 分层现场与布置，`card.mjs` 证物，`review.mjs` 对勘，`dossier.mjs` 卷宗，`notes.mjs` 笔录，`verdict.mjs` 判词，`board.mjs` 字盘，`screens.mjs` 标题与过场，`type.mjs` / `plainText.mjs` 文字，`pictures.mjs` 图片，`ui.mjs` 界面零件 · the view |
| `src/audio/` | 合成音色、曲谱与音效 · synthesized voices, music and effects |
| `src/saves.mjs`, `src/words.mjs` | 存档、中英文字表 · the save, the words in both languages |
| `assets/art/` | 场景、人物、器物、人形图（WebP）与尺寸表 · scenes, figures, things, body charts and their sizes |
| `assets/fonts/` | 子集字体的内容构建产物、字表、OFL 许可 · the built subset fonts, their characters and OFL licences |
| `assets/music/` | 预先合成的四段配乐 · the four pre-rendered pieces |
| `runtime/canvaskit/` | CanvasKit 运行库及其许可 · the CanvasKit runtime and its licences |
| `tools/assets/` | 美术提示词表、打包、预览、字体与配乐生成 · art prompts, packing, preview, fonts and music |
| `tools/wechat.mjs` | 微信小游戏导出 · the WeChat export |
| `test/` | Node 测试、浏览器验收、小游戏验收、截图基线 · tests, acceptance walks, baselines |
| `docs/` | 设计与史料、美术来源 · design and sources, art |
| `vendor/` | 引擎副本 · the engine copy |

## 引擎副本 · Engine copy

引擎副本取自 [Egret_rebuild](https://github.com/cnedwin/Egret_rebuild) 提交 `8bf75d8048779bd53515ecd39a01f39942d65e81`（v7.7.0），由引擎仓库的 `tools/vendor-game.mjs` 复制，见 [vendor/SOURCE.md](vendor/SOURCE.md)。

The engine copy is from [Egret_rebuild](https://github.com/cnedwin/Egret_rebuild) commit
`8bf75d8048779bd53515ecd39a01f39942d65e81` (v7.7.0), copied by the engine's `tools/vendor-game.mjs`; see
[vendor/SOURCE.md](vendor/SOURCE.md).

```sh
node tools/vendor-game.mjs <this folder> @egret/engine @egret/engine/play @egret/engine/kit @egret/engine/web/kit @egret/engine/paragraph @egret/engine/web/paragraph @egret/engine/web/text-input @egret/engine/ui @egret/engine/ui/editing @egret/engine/web/editing @egret/engine/ui/semantics @egret/engine/web/semantics @egret/engine/layout @egret/engine/resources @egret/engine/web/resources @egret/engine/input/hover @egret/engine/web/hover @egret/engine/web/audio @egret/engine/animation @egret/engine/web/gestures @egret/engine/display
```

网页发布入口 · Web release entry

从仓库根目录恢复引擎，然后在游戏目录构建。引擎和源码有变动时需重新生成并测试。 · Restore the engine at repository root. Rebuild and test the browser entry after a source or engine change.

```sh
node tools/engine-files.mjs hydrate --game InquestScrolls
cd InquestScrolls
npm ci --prefix tools/launch-bundle --ignore-scripts
node tools/launch-bundle/build.mjs
node --test test/*.test.mjs
node test/accept.mjs
```

## 许可 · Licences

- 字体：思源宋体（Noto Serif SC）与马善政楷书（Ma Shan Zheng）的子集，均为 SIL OFL 1.1，许可在 `assets/fonts/`。 · Fonts: subsets of Noto Serif SC and Ma Shan Zheng, both SIL OFL 1.1, licences in `assets/fonts/`.
- CanvasKit（Skia）与其中的 ICU、FreeType、libpng 等，各自的许可在 `runtime/canvaskit/licenses/`。 · CanvasKit (Skia) with ICU, FreeType, libpng and the rest, each licence in `runtime/canvaskit/licenses/`.
- 引擎：Apache-2.0，见 `vendor/LICENSE`。 · The engine: Apache-2.0, see `vendor/LICENSE`.
