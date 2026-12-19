# 参与维护 · Contributing

欢迎提交问题、讨论和代码贡献。报告问题时请注明游戏目录、浏览器、触发步骤和预期结果。涉及画面或性能的问题可附截图及设备信息。

Bug reports, discussions, and pull requests are welcome. For a bug, include the game folder, browser, steps to reproduce, and expected result. Screenshots and device details can help with rendering or performance issues.

提交改动时，把游戏代码、资源、文档和测试放在对应游戏目录。改动玩法或渲染时，请在 PR 中写明如何复跑。新增素材请附来源和适用的版权声明。

Keep game code, assets, documentation, and tests in the relevant game folder. For gameplay or rendering changes, include verification steps in your pull request. Include the source and applicable copyright notices for any new assets.

展示站从 `showcase/games.js` 读取案例。新增游戏时，在文件里加一条记录，填写中英文标题、简介、2D 或 3D 分类，以及至少三项能从游戏源码核实的引擎能力。把一张实机封面和两张场景截图放进 `showcase/media/<游戏 id>/`，文件名为 `cover.webp`、`detail-1.webp`、`detail-2.webp`（宽度不超过 1600 像素），再给每张图写中英文说明。展示站会自动纳入该案例。运行 `npm run showcase:readme`，把自动生成的 GitHub 首页清单随游戏一并提交。

The showcase reads its catalog from `showcase/games.js`. Add an entry with Chinese and English titles and summaries, a 2D or 3D category, and at least three engine capabilities with links to their implementation files. Put the gameplay cover and two scene captures in `showcase/media/<game id>/` as `cover.webp`, `detail-1.webp` and `detail-2.webp` (at most 1600 pixels wide), and write a caption in both languages for each. The showcase uses this entry automatically. Run `npm run showcase:readme` and commit the generated GitHub homepage along with the game.

提交前运行 `npm run check:showcase` 检查案例、源码路径、能力矩阵和图片。 Run `npm run check:showcase` to verify the catalog, source paths, matrix and images.

更新正式版时，将引擎检出到对应的 `vX.Y.Z` 标签，运行 `node tools/capability-matrix.mjs --engine <引擎检出路径>`。命令会同步入口清单、版本映射、README 和矩阵。平时新增案例或更新游戏副本后，运行 `node tools/capability-matrix.mjs` 即可。版本取自各游戏的 `vendor/SOURCE.md`，未匹配正式标签时显示短提交号。提交前运行 `node tools/capability-matrix.mjs --check`。

For a new release, check out its `vX.Y.Z` tag in the engine repository and run `node tools/capability-matrix.mjs --engine <engine-checkout>` to refresh the export list, version mapping, README and matrix. After adding a game or updating a copy, run `node tools/capability-matrix.mjs` to reuse the pinned list. Each game's `vendor/SOURCE.md` determines its version. Unmatched revisions show a short commit ID. Run `node tools/capability-matrix.mjs --check` before committing.


## 公开站发布 · Public Pages releases

「Publish GitHub Pages」工作流在 `main` 更新时打包该次提交的文件。发布包内的 [pages-version.json](https://cnedwin.github.io/PortedGamesEgret/pages-version.json) 记录完整提交号及关键页面和数据的 SHA-256。工作流从公开网址核对这两项，核对结果见 Actions 运行摘要。

The **Publish GitHub Pages** workflow packages the committed tree when `main` changes. Its [public release record](https://cnedwin.github.io/PortedGamesEgret/pages-version.json) identifies the commit and gives SHA-256 hashes for the key pages and catalog data. The workflow verifies both against the public site and records the result in the run summary.

Pages 打包跳过[发布脚本](tools/pages-release.mjs)列出的测试截图、动图与视频。游戏、展示站和文档使用的媒体放在各自的素材目录。工作流在上传前检查打包后的试玩入口，并在运行摘要记录未压缩文件字节数和距 1 GB 上限的剩余空间。

Pages omits test images, animations and videos in the capture directories listed by the [release script](tools/pages-release.mjs). Keep playable media, showcase images and documentation assets in their own directories. Before upload, the workflow checks the packaged showcase entries and reports the uncompressed size and remaining space under the 1 GB limit.

每个 PR 都会试打包。发布包达到 850 MB 和 900 MB 时分别预警，超过 1,000,000,000 字节则停止发布。摘要另外列出预留 50 MiB 后可用的容量。请把新增游戏、截图和新增依赖一起计入。删除分支或清理 Actions 缓存不会缩小发布包。

Every PR builds a trial site. The workflow warns at 850 MB and 900 MB and blocks sites above 1,000,000,000 bytes. The summary also shows the budget after a 50 MiB planning reserve. Include screenshots and new dependencies when sizing games. Removing branches or Actions caches does not change the site size.

只在临时发布目录中运行 [资源打包](tools/pages-assets.mjs)，顺序为引擎合并之后、写入版本记录之前。已核对的游戏将 GLB、BIN 逐文件 gzip 压缩，解压比对原始字节后仅发布 `.pack`。源码和本机开发仍用原件。游戏入口在首段脚本之前接入[同源文件表](tools/pages-transport.mjs)，按需解压，旧浏览器按需读入已有的 fflate。JY 在服务工作线程中处理虚拟路径，《山海·夺天》保留角色预取进度，《风雪山神庙》沿用完整文件响应。更新前一直打开的旧页面若遇到旧资源路径失效，请刷新页面。

Run the [asset packer](tools/pages-assets.mjs) only in a temporary export after engine sharing and before stamping. For reviewed games it gzips each GLB and BIN, verifies the original bytes after inflation and publishes only the `.pack` file. Source and local development keep the originals. Entry pages install a [same-origin file table](tools/pages-transport.mjs) before game scripts, decoding on demand with a lazy fflate fallback. JY resolves virtual paths in its service worker, Shanhai keeps XHR progress and SnowTemple accepts full responses. If a tab left open across deployment requests an obsolete path, refresh the page.

新增游戏默认保留原文件。把目录加入 `reviewed` 前，先检查入口、预取、子线程、分段请求和缓存。用 `node --test tools/pages-*.test.mjs` 复测，再按 [Pages 工作流](.github/workflows/pages.yml) 生成独立目录，从 HTTP 打开各入口验证首个模型和延迟加载。

New games keep their original files by default. Check entry pages, preloads, workers, ranges and caching before adding a folder to `reviewed`. Run `node --test tools/pages-*.test.mjs`, build a separate export following the [Pages workflow](.github/workflows/pages.yml) and serve it over HTTP to check first and deferred loads.

### 测试媒体保留期 · Test media retention

每款游戏单独计数。截图或录屏最后一次合入后，该游戏又有至少 **3 个**更新内容的 PR 合入 `origin/main`，即可清理这批旧媒体。沿主分支第一父线识别 GitHub 合并及压缩合并，同一 PR 改多处只算一次。计算范围包括游戏的 `src/`、`assets/`、`web/`、`media/`、`data/`、`index.html` 和 `style.css`。其他游戏、文档、测试、引擎副本整理和开发分支上的提交不计入。

在含最新 `origin/main` 的完整检出中运行 `node tools/prune-evidence.mjs` 预览。核对候选文件、后续 PR 和文档后，运行 `node tools/prune-evidence.mjs --apply`。只清理发布脚本已列出的测试证据和对比目录。保留回归基线、测试夹具、JSON 结论、代码依赖和本地改动。Markdown 引用改指向对应合并时的 GitHub 快照。提交前检查 `git diff`，工具不会暂存、提交或重写历史。

Count releases per game. A test capture becomes eligible after **three later content PRs** for that game land on the first-parent history of `origin/main`. Each GitHub merge or squash merge counts once, starting after the last replacement of the file. The content paths are listed above. Documentation, tests, engine-copy housekeeping, development commits and other games do not advance the count.

Use a full checkout containing the current `origin/main`. Preview with `node tools/prune-evidence.mjs`, review the files and PRs, then run `node tools/prune-evidence.mjs --apply`. The tool limits removal to known evidence and comparison directories. It preserves regression baselines, fixtures, JSON findings, code dependencies and local edits. Markdown links point to the merged snapshots on GitHub. Check `git diff` before committing. The tool leaves the index and history alone.

各次部署串行。首次部署超时后，工作流先确认目标仍是 `main` 最新版本，以及上次部署已取消或失败，再最多重试一次。部署已经成功时，公开核对会等候缓存更新。若公开核对用尽十分钟，运行会显示失败。只需复查已经完成的部署时，在 Actions 运行界面开启 `verify_only`，或用 `gh workflow run pages.yml --ref main -f verify_only=true`。需要重新发布时关闭该选项。

Deployments run in sequence. After a timeout the workflow confirms that the commit is still at the tip of `main` and that the previous deployment has stopped before allowing one retry. On success, public verification waits for caches to catch up. The run fails if it cannot verify public content within ten minutes. Set `verify_only` in Actions or run `gh workflow run pages.yml --ref main -f verify_only=true` to recheck a completed deployment. Leave it off for a new deployment.

## 还原游戏引擎 · Restore game engines

从仓库根目录运行 `node tools/engine-files.mjs hydrate` 即可离线还原所有游戏使用的引擎文件。`npm install` 会自动执行这一步。用 `--game SnowTemple` 可只还原一个游戏。还原后可按原来的命令启动游戏或将整个游戏目录拷到独立的服务器。

Run `node tools/engine-files.mjs hydrate` from the repository root to restore the pinned engine files offline. `npm install` does this automatically. Pass `--game SnowTemple` to restore a single game. After restoring, use the game's regular commands or copy its directory to a separate server.

发布流程在上传前还原并检查游戏的实际引擎文件。更新引擎版本和记录每个游戏需要的文件见[工程标准](docs/GAME-STANDARD.md#4-引擎副本--the-engine-copy)。

The Pages workflow restores and checks the game-local engine files before uploading. The [game standard](docs/GAME-STANDARD.md#4-引擎副本--the-engine-copy) covers recording an engine update.

## 工程标准 · Game project standard

每个游戏目录按 [docs/GAME-STANDARD.md](docs/GAME-STANDARD.md) 组织：README 的九节、ENGINE-NOTES、QUALITY、Node 测试、浏览器验收和截图基线、引擎副本。新游戏用 `npm run create -- <目录名> --title "中文名 · English name"` 从模板开始；`node tools/check-standard.mjs` 检查全部游戏，现状见 [docs/STANDARD-STATUS.md](docs/STANDARD-STATUS.md)。

Every game folder follows [docs/GAME-STANDARD.md](docs/GAME-STANDARD.md): the nine README sections, ENGINE-NOTES,
QUALITY, Node tests, browser acceptance with screenshot baselines, and the engine copy. Start a new game from the
template with `npm run create -- <folder> --title "中文名 · English name"`; `node tools/check-standard.mjs` checks every
game, and [docs/STANDARD-STATUS.md](docs/STANDARD-STATUS.md) shows where each one stands.

用 Codex、Claude Code 等编程智能体开发时，新游戏自带的 `AGENTS.md`（Claude Code 通过 `CLAUDE.md` 读它）写明命令和做法；引擎副本里的 `node vendor/egret.mjs` 可以查引擎指南、检查引擎名字、在浏览器里验证游戏。

When a coding agent such as Codex or Claude Code works on a game, the new game's `AGENTS.md` (which Claude Code reads through `CLAUDE.md`) gives the commands and the way through; `node vendor/egret.mjs` in the engine copy asks the engine's guide, checks engine names and verifies the game in a browser.
