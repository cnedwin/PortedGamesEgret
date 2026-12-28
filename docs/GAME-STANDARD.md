# 游戏工程标准 · Game project standard

这个仓库里的每个游戏都是一个独立目录，使用同一份引擎快照，按清单还原后可独立运行和测试。本标准规定每个游戏目录必须有什么、每个文件怎么写，让任何人或 AI 都能按同一套骨架、同一张验收表做出品质一致的白鹭游戏，并且知道每项引擎能力去哪个游戏里找完整例子（见 [CAPABILITIES.md](../CAPABILITIES.md)）。

Every game in this repository is a standalone folder. All games use one shared engine snapshot and can be run and tested independently after hydration. This
standard says what each game folder must hold and how each file is written, so that anyone, person or AI, builds an
Egret game of even quality on the same skeleton and the same acceptance sheet, and knows which game shows each engine
capability in full (see [CAPABILITIES.md](../CAPABILITIES.md)).

- 新游戏从模板开始 · A new game starts from the template: `npm run create -- <目录名 · folder> --title "中文名 · English name"`（见下文 · see below）。
- 检查一个或全部游戏 · Check one game or all: `node tools/check-standard.mjs [目录名 · folder]`，`--strict` 时任何缺项都算失败 · with `--strict` any gap fails.
- 品质验收 · Quality: [QUALITY-CHECKLIST.md](QUALITY-CHECKLIST.md)，`node tools/quality.mjs <目录名 · folder>`。

## 1. 目录里必须有的东西 · What a game folder must hold

| 项 · Item | 要求 · Requirement |
|---|---|
| `README.md` | 固定的九节，见第 2 节 · the nine fixed sections of part 2 |
| `ENGINE-NOTES.md` | 引擎缺陷与建议，格式见第 3 节 · engine faults and suggestions, written as in part 3 |
| `QUALITY.md` | 按 [QUALITY-CHECKLIST.md](QUALITY-CHECKLIST.md) 填写的验收结果 · the acceptance results, filled in from the checklist |
| `test/*.test.mjs` | 能用 `node --test test/*.test.mjs` 跑的 Node 测试，至少覆盖规则和存档（文件名或内容里有 `rules`/`sim` 与 `save`） · Node tests run with `node --test`, covering at least the rules and the save |
| `test/accept.mjs` | 浏览器验收脚本：用 Playwright（`tools/lib/browser.mjs`）打开游戏、走完一段固定流程、断言没有控制台错误，失败时退出码非零 · browser acceptance: opens the game with Playwright, walks a fixed path, asserts a clean console, exits non-zero on failure |
| `test/baseline/*.png` | 截图基线：固定视口、固定随机种子（`?seed=`）、减弱动画下的关键画面；`test/accept.mjs` 用 `matchBaseline` 比对并把差异图写到 `test/baseline/diff/`（不提交） · screenshot baselines at a fixed viewport, a fixed seed and reduced motion, compared by `matchBaseline`, with the difference picture written to `test/baseline/diff/` (not committed) |
| `AGENTS.md`, `CLAUDE.md`, `.claude/skills/egret-game/` | 编程智能体怎样开发这款游戏：命令、做法、说「做完」之前要跑什么；`CLAUDE.md` 只有一行 `@AGENTS.md`，让 Claude Code 读同一份。模板自带，建议保留 · how a coding agent works on this game: the commands, the way through, what to run before saying it is done; `CLAUDE.md` is the one line `@AGENTS.md`, so Claude Code reads the same file. The template has them; keep them |
| `vendor/` | 引擎副本，由引擎仓库的 `tools/vendor-game.mjs` 生成；`vendor/SOURCE.md` 写着引擎提交号；页面的 import map 与 `vendor/importmap.json` 一致 · the engine copy made by the engine's `tools/vendor-game.mjs`; `vendor/SOURCE.md` names the engine commit; the page's import map matches `vendor/importmap.json` |

规则（`src/sim/` 或同类目录）不碰页面也不碰引擎，能在 Node 里用固定种子跑；画面只读规则的状态。界面上的字一律从文字表取，中英文都有。

The rules (`src/sim/` or the like) touch neither the page nor the engine and run in Node from a fixed seed; the view
only reads their state. Every word on the screen comes from a word table, in Chinese and in English.

## 2. README 的九节 · The nine sections of the README

标题第一行是 `# 中文名 · English name`。各节标题中英并列（`## 中文 · English`），按下面的顺序。后四节的英文标题必须用 verified / known issues / solved / unfinished 这几个词：引擎仓库的 `tools/harvest-games.mjs` 按它们给 README 的说法归类，收成引擎的 guide 卡片。

The first line is `# 中文名 · English name`. Each section heading has both languages (`## 中文 · English`), in this
order. The English titles of the four status sections must use the words verified / known issues / solved / unfinished:
the engine's `tools/harvest-games.mjs` sorts a README's claims by them when it gathers guide cards.

| # | 标题 · Heading | 内容 · Content |
|---|---|---|
| 1 | `## 简介 · Introduction` | 一段中文、一段英文的简介，注明基于新白鹭引擎（链接引擎仓库），附 GitHub Pages 试玩链接 · a paragraph in each language, saying it is built on the new Egret engine (linked), with the GitHub Pages link to play |
| 2 | `## 玩法与操作 · How to play` | 目标、规则、键盘/鼠标/手柄/触屏的操作 · the goal, the rules, the controls for keyboard, mouse, gamepad and touch |
| 3 | `## 引擎能力对照表 · Engine capabilities` | 三列表格：`引擎入口 / API · Entry / API` · `在本游戏中的用途 · Use in this game` · `文件 · File`；每行一个引擎 API，用途写可见的效果，文件写相对路径 · a three-column table, one engine API a row, the visible use, the file |
| 4 | `## 已验证 · Verified` | 实际跑过的检查，写明环境（Node、无头 Chromium + SwiftShader、某型号真机）；没跑的不写 · checks that were actually run, with where (Node, headless Chromium with SwiftShader, a named device); nothing that was not run |
| 5 | `## 已知问题 · Known issues` | 现存的问题，包括 QUALITY.md 里不达标的项 · problems that remain, including what fails in QUALITY.md |
| 6 | `## 已解决 · Solved` | 解决过的问题和办法，引擎方面的写明 ENGINE-NOTES 条目 · problems solved and how, naming the ENGINE-NOTES item when it was the engine's |
| 7 | `## 未完成 · Unfinished` | 计划了但还没做的 · planned and not yet done |
| 8 | `## 目录结构 · Layout` | 目录和主要文件的用途 · what each folder and main file is for |
| 9 | `## 引擎副本 · Engine copy` | 引擎提交号（与 `vendor/SOURCE.md` 一致）、生成命令、用到的入口 · the engine commit (as in `vendor/SOURCE.md`), the command that made the copy, the entries used |

其他内容（美术来源、加载、许可、开发命令）放在第 2 与第 3 节之间，或第 9 节之后，用自己的标题。没写内容的节保留标题和一行 `（待补 · To be written）`。

Anything else (where the art comes from, loading, licences, commands) goes between sections 2 and 3, or after
section 9, under its own heading. A section with nothing yet keeps its heading and one line, `（待补 · To be written）`.

## 3. ENGINE-NOTES 的写法 · How ENGINE-NOTES is written

每条一个三级标题：`### <编号>. <中文标题> · <English title> — <状态>`，状态取 `未解决 / open`、`部分解决 / partly resolved`、`已写入文档 / documented`、`已在 <引擎提交> 解决 / resolved in <commit>`。正文至少四项，中英各一遍：

One third-level heading an item: `### <number>. <中文> · <English> — <status>`, the status one of `未解决 / open`,
`部分解决 / partly resolved`, `已写入文档 / documented`, `已在 <commit> 解决 / resolved in <commit>`. The body has at
least these four, in each language:

- **现象 · What happens**：怎么复现、看到了什么、错误码 · how to see it, what is seen, the error code.
- **绕过办法 · Workaround**（或「游戏里 · In the game」）：游戏现在怎么做，用的都是引擎已有的部件 · what the game does now, with the engine's own parts.
- **建议 · Suggestion**：引擎应该怎么改，或文档该怎么写 · what the engine or its documents should change.
- **状态 · Status**：与标题一致；解决时写提交号 · as in the heading; the commit when resolved.

开发中确实没有遇到引擎问题的游戏，不要编条目，写一行 `**没有记录到引擎问题 · No engine issues recorded**`，后面说明查过哪些来源（修复提交、代码注释、README）。

A game that truly met no engine fault invents no item: it writes one line, `**没有记录到引擎问题 · No engine issues recorded**`, followed by what was looked through (fix commits, code comments, the README).

已解决或已写入文档的条目可以不再写建议；也可以按「原来 / 引擎提交 / 本作现在」三段写（见 MechanismCity）。`tools/check-standard.mjs` 按这些字样检查每一条。

每条标题的下一行是一行给程序读的头，网页上看不见：

```html
### 3. 小游戏里没有 CanvasKit，段落用不了 · No CanvasKit in a mini game, so no paragraphs — 未解决 / open
<!-- engine-note: {"id": "InquestScrolls#3", "status": "open", "topic": "paragraph-without-webassembly", "workaround": ["src/view/plainText.mjs"]} -->
```

- `id`：游戏目录名、`#` 和条目编号；编号不重复使用。
- `status`：`open`、`partly`、`worked-around`、`documented` 或 `resolved`，与标题末尾的状态一致。
- `topic`：用连字符连起来的小写英文词说明是什么缺陷。别的游戏遇到同一个缺陷时写同一个 topic，先在 [ENGINE-GAPS.md](ENGINE-GAPS.md) 里找有没有现成的。
- `workaround`：存放绕过代码的游戏文件，相对游戏目录。

修好一条之后，在那条笔记里加一行，写明改了什么、在哪个提交；修复本身单独一个提交（见第 6 节）。

After a fix, add a line to the note saying what changed and in which commit; the fix itself is a commit of its own (part 6).

`node tools/engine-notes.mjs --write` 把所有游戏的笔记汇总成 [ENGINE-GAPS.md](ENGINE-GAPS.md)。两个以上游戏遇到同一个 topic，就是引擎接口的问题，在引擎里修；只有一个游戏遇到的，先写成引擎指南的卡片。引擎修好或写进文档时，会在引擎仓库的 `guide/resolved.json` 里按 topic 记一条；刷新引擎副本后在游戏目录里运行 `node vendor/egret.mjs notes`，它列出副本已经修好、而笔记还标着未解决的条目，以及要去掉的绕过代码。去掉后验一遍游戏，再改笔记的状态和标题。

An item the engine has resolved or documented may drop its suggestion, and an item may be written as "before / the engine commit / this game now" (as in MechanismCity). `tools/check-standard.mjs` looks for these words in every item.

The line under each heading is one header for programs, which a rendered page does not show:

- `id`: the game's folder, `#` and the item's number; a number is never used again.
- `status`: `open`, `partly`, `worked-around`, `documented` or `resolved`, as the end of the heading says.
- `topic`: the fault in lower-case English words joined by dashes. Another game that meets the same fault writes the same topic: look for one in [ENGINE-GAPS.md](ENGINE-GAPS.md) first.
- `workaround`: the game's files that hold the workaround, relative to its folder.

`node tools/engine-notes.mjs --write` gathers the notes of every game into [ENGINE-GAPS.md](ENGINE-GAPS.md). A topic two or more games met is a fault of the engine's interface, to be fixed in the engine; one a single game met is first written as a card of the engine's guide. When the engine fixes or documents a fault it adds an entry by topic to its `guide/resolved.json`; after refreshing the engine copy, run `node vendor/egret.mjs notes` in the game's folder. It lists the items the copy has fixed that the notes still mark open, and the workarounds to take out. Take them out, check the game again, then change the item's status and heading.

## 4. 引擎副本 · The engine copy

```sh
# 在引擎仓库 · in the engine repository (cnedwin/Egret_rebuild), built at the commit you pin
node tools/vendor-game.mjs ../PortedGamesEgret/<目录 · folder> @egret/engine @egret/engine/ui ...
```

生成后把 `vendor/importmap.json` 贴进 `index.html` 的 import map。回到案例仓库根目录运行 `node tools/engine-files.mjs record <目录>`，登记该游戏需要的引擎文件。提交更新后的 `engine-files.json`、共享快照和游戏入口。所有游戏必须引用同一个已核验的引擎提交。游戏启动包通过 import map 引用引擎，禁止再次打入运行时。引擎的问题写进 ENGINE-NOTES。

Update the page's import map from `vendor/importmap.json`. Then run `node tools/engine-files.mjs record <folder>` at the gallery repository root to record the files the game uses. Commit the updated `engine-files.json`, shared snapshot and game entry. Pin every game to the same reviewed commit. Keep Egret external to game bundles and resolve it via the import map. Report engine issues in ENGINE-NOTES.

引擎副本带着 `vendor/egret.mjs`：在游戏目录里，`node vendor/egret.mjs guide <问题>` 查引擎指南，`list genre` 列出各类游戏的配方，`check` 查引擎名字和常见误用，`verify` 在无头浏览器里运行游戏并列出引擎告警，`notes` 说明引擎修好了哪些笔记。

The engine copy carries `vendor/egret.mjs`. In the game's folder, `node vendor/egret.mjs guide <question>` asks the engine's guide, `list genre` lists the recipes of each kind of game, `check` reads the game for engine names and common mistakes, `verify` runs it in a headless browser and lists the engine's warnings, and `notes` says which notes the engine fixed.

## 5. 从模板开始 · Starting from the template

经营游戏可从“落下第一栋房子”起步。默认模板仍提供通用标题、设置与游走样例。

For a management game, start with placing the first house. The default starter retains its general menu and movement example.

    npm run create -- MyVillage --template management --title "溪边小镇 · Riverside Town"

[Play the opening](https://cnedwin.github.io/PortedGamesEgret/templates/management-game/) · [Authoring guide](en/management-first-playable.md) · [中文创作指引](Cns/management-first-playable.md)

```sh
npm run create -- MyGame --title "我的游戏 · My Game"
# 或 · or
node tools/create-game.mjs MyGame --title "我的游戏 · My Game" [--engine ../Egret_rebuild]
```

它复制 [`templates/egret-game/`](../templates/egret-game/)，换掉名字、存档键和标题，然后生成引擎副本：给了 `--engine`（或旁边有 `../Egret_rebuild`）时用那里的 `tools/vendor-game.mjs` 按模板的入口重新复制，否则从共享快照还原模板预览所用的引擎文件。之后在新目录里跑：

It copies [`templates/egret-game/`](../templates/egret-game/), renames the game, its save key and its title, then makes
the engine copy: with `--engine` (or `../Egret_rebuild` beside this repository) it copies again with that engine's
`tools/vendor-game.mjs` for the template's entries; otherwise it restores the preview's engine files from the shared snapshot. Then, in the new folder:

```sh
node --test test/*.test.mjs
node test/accept.mjs --update    # 第一次写下自己的截图基线 · the first run writes its own baselines
node test/accept.mjs
node ../tools/quality.mjs .
```

`npm create egret-game` 这个名字留给将来发布到 npm 的版本；现在不发布，只有仓库里的 `npm run create`。

The name `npm create egret-game` is kept for a version published to npm later; nothing is published now, there is
only `npm run create` in this repository.

## 6. 完成时的收尾 · Finishing a game

一款游戏算完成，要同时做到 · A game is finished when all of these hold:

1. `node tools/check-standard.mjs <目录> --strict` 通过 · passes.
2. `QUALITY.md` 填完，自动项都量过，真机项写明「未运行」或真机结果；不达标的写进 README 的「已知问题」· `QUALITY.md` is filled in, every automatic item measured, device items either run or marked not run; failures are in Known issues.
3. **产出 2–5 张引擎 guide 卡片草稿**，放进 [`guide-cards/`](../guide-cards/)，并在 `guide-cards/README.md` 登记来源游戏和 ENGINE-NOTES 条目；引擎已有卡片能覆盖的，改为建议给那张卡加证据 · **two to five draft guide cards** go into `guide-cards/`, registered in its README with the game and ENGINE-NOTES item; where an engine card already covers it, propose evidence for that card instead.
4. `node tools/capability-matrix.mjs` 重新生成能力矩阵 · the capability matrix is generated again.
5. 在 `showcase/games.js` 登记新游戏，放入三张截图，然后运行 `npm run showcase:readme` 同步 GitHub 首页 · register the new game in `showcase/games.js` and add its three screenshots, then run `npm run showcase:readme` to refresh the GitHub homepage.
6. **保留修复提交**：不要把一款游戏的历史压成一个提交。每个修复单独一个提交，说明里写清修了什么、怎么复现；引擎指南的卡片在证据里用 `fix:` 引用这些提交，压掉就找不回来了 · **keep the fix commits**: do not squash a game's history into one commit. Each fix is a commit of its own whose message says what it fixed and how to see it; the engine's guide cards cite these commits as `fix:` in their evidence, and a squash loses them.
7. `node tools/duplication.mjs --write` 重新生成 [DUPLICATION.md](DUPLICATION.md)：这款游戏和另外两个以上游戏写了几乎相同的代码时，它该进模板或引擎的 kit；表里写着引擎已有的替代 · `node tools/duplication.mjs --write` makes [DUPLICATION.md](DUPLICATION.md) again: code this game wrote nearly as two or more others did belongs in the template or the engine's kit, and the table names what the engine already has.

## 首帧与加载进度 · First paint

- 浏览器首屏在加载引擎之前即可显示。运行 `node tools/launch-cover.mjs` 将同一模板写入各游戏入口，独立导出无需访问展示站。修改入口后重建包含 HTML 指纹的启动包。专门显示模型下载进度的《山海·夺天》保留自己的首屏。
- 在真实资源、场景和界面准备阶段调用 `globalThis.egretLaunch?.stage('assets' | 'scene' | 'ui', fraction)`，可选的阶段进度为 0 到 1。仅当原生界面能够接收输入且关键纹理与文字已就绪时调用 `await globalThis.egretLaunch?.ready()`。网页封面使用的 CSS 图片可在对应预载链接上设置 `data-launch-backdrop`。启动失败时调用 `globalThis.egretLaunch?.fail()`，让玩家看到游戏的重试入口。
- 冷启动时延迟首图、字体或模型，并在加载时转屏。核对第一次可见的按钮、文字、背景与交互，确认失败后仍能重试。游戏内部界面和输入继续使用引擎公开 API。

Run `node tools/launch-cover.mjs` to regenerate the inline pre-engine shell, then rebuild any bundles that fingerprint the HTML. Shanhai keeps its own streaming loader. Report real asset, scene and UI stages with an optional fraction. Signal readiness once the native interface, textures and labels are ready. A CSS backdrop preload can opt into decoding with `data-launch-backdrop`. Call `fail()` to expose the game's retry path. Verify slow assets, rotation, the first usable frame and recovery.
