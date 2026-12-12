# 参与维护 · Contributing

欢迎提交问题、讨论和代码贡献。报告问题时请注明游戏目录、浏览器、触发步骤和预期结果。涉及画面或性能的问题可附截图及设备信息。

Bug reports, discussions, and pull requests are welcome. For a bug, include the game folder, browser, steps to reproduce, and expected result. Screenshots and device details can help with rendering or performance issues.

提交改动时，把游戏代码、资源、文档和测试放在对应游戏目录。改动玩法或渲染时，请在 PR 中写明如何复跑。新增素材请附来源和适用的版权声明。

Keep game code, assets, documentation, and tests in the relevant game folder. For gameplay or rendering changes, include verification steps in your pull request. Include the source and applicable copyright notices for any new assets.

展示站从 `showcase/games.js` 读取案例。新增游戏时，在文件里加一条记录，填写中英文标题、简介、2D 或 3D 分类，以及至少三项能从游戏源码核实的引擎能力。把一张实机封面和两张场景截图放进 `showcase/media/<游戏 id>/`，文件名为 `cover.webp`、`detail-1.webp`、`detail-2.webp`（宽度不超过 1600 像素），再给每张图写中英文说明。首页和详情页会自动纳入该案例。

The showcase reads its catalog from `showcase/games.js`. Add an entry with Chinese and English titles and summaries, a 2D or 3D category, and at least three engine capabilities with links to their implementation files. Put the gameplay cover and two scene captures in `showcase/media/<game id>/` as `cover.webp`, `detail-1.webp` and `detail-2.webp` (at most 1600 pixels wide), and write a caption in both languages for each. The directory and case page use this entry automatically.

提交前运行 `npm run check:showcase` 检查案例、源码路径、能力矩阵和图片。 Run `npm run check:showcase` to verify the catalog, source paths, matrix and images.


## 公开站发布 · Public Pages releases

「Publish GitHub Pages」工作流在 `main` 更新时打包该次提交的文件。发布包内的 [pages-version.json](https://cnedwin.github.io/PortedGamesEgret/pages-version.json) 记录完整提交号及关键页面和数据的 SHA-256。工作流从公开网址核对这两项，核对结果见 Actions 运行摘要。

The **Publish GitHub Pages** workflow packages the committed tree when `main` changes. Its [public release record](https://cnedwin.github.io/PortedGamesEgret/pages-version.json) identifies the commit and gives SHA-256 hashes for the key pages and catalog data. The workflow verifies both against the public site and records the result in the run summary.

仓库保留当前验收截图和回归基线。新版验收取代旧记录后，清理过时截图和临时图表，保留仍有参考价值的测试结论。Pages 打包跳过 [发布脚本](tools/pages-release.mjs) 列出的截图目录中的 PNG、JPEG 和 WebP 图片。游戏和展示站使用的图片放在各自的素材目录。工作流在上传前检查打包后的试玩入口，并在运行摘要记录未压缩文件字节数和距 1 GB 上限的剩余空间。

Keep current test captures and regression baselines in Git. When new acceptance results supersede an old run, remove its outdated captures and temporary comparison sheets and keep any findings that still matter. Pages packaging omits PNG, JPEG and WebP files in the capture directories listed by the [release script](tools/pages-release.mjs). Keep game and showcase images in their asset directories. Before upload, the workflow checks the packaged showcase entries and reports the uncompressed size and remaining space under the 1 GB limit.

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
