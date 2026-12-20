# Shared Egret files

Each directory is named after the upstream Egret Rebuild commit and contains the merged set of vendored files requested by the games pinned to that commit. Each game's `vendor/SOURCE.md` records the upstream source and licenses. Its `engine-files.json` lists exactly which files to restore into `vendor/`.

Run `node tools/engine-files.mjs hydrate` from the repository root before serving the games locally or exporting a game directory. See the [game standard](../../docs/GAME-STANDARD.md#4-引擎副本--the-engine-copy) for engine updates.

## Pages 发布包 · Pages releases

工作流先在临时目录还原各游戏的完整副本，核对启动包、源码指纹和预加载清单，再运行 `node tools/pages-engine.mjs "$SITE_DIR"`。只有核验过的快照参与共享。工具只改发布包内游戏首页 import map 的引擎 URL，让浏览器直接加载 `shared/egret/<commit>/` 下的原始模块。旧的 `vendor/` 模块地址仍可用，转发到同一实例。JY 的预加载继续使用本地运行时。TeaHorseRoad 的主页面参与共享，地形、云层和音乐 Worker 通过构建生成的入口加载。发布包省去已核验的 Node 开发指南和命令工具，保留许可证。本地开发和独立导出仍用上面的还原命令。

The workflow checks the original bundle inputs, game copies and preloads before sharing reviewed engine modules in a temporary Pages directory. Only the inline import map URLs change in game HTML. Existing module URLs re-export the same bindings. JY preloads keep their local runtime. TeaHorseRoad shares the page runtime and uses generated entry points for its terrain, cloud and music workers. The package omits reviewed Node development tools and guides and retains the licenses. Use the local restore command above for standalone exports.

升级引擎后，以下命令以 CanalWatch 为例检查快照文件并生成版本与内容指纹。核对相对依赖、动态导入、默认导出、Worker 和模块相对资源后，将输出的条目加入 [发布工具](../../tools/pages-engine.mjs) 的 `reviewed`。在临时发布包中复测默认入口和适用的 `?source=1`、`?raw=1`、`?dev`。未核验的版本或内容变动会保留游戏本地副本，原因见 Actions 日志。

Run this check with the updated game folder in place of CanalWatch to generate the review entry. Review relative and dynamic imports, default exports, workers and module-relative assets before adding the entry to `reviewed`. Test the staged default and applicable source-mode URLs. An unknown revision or changed snapshot keeps its local files and reports the reason in Actions.

```sh
node tools/pages-engine.mjs review "$(node -p "require('./CanalWatch/engine-files.json').revision")"
```
