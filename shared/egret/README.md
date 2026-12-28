# 共用白鹭引擎 · Shared Egret runtime

29 款游戏共用一份 [Egret 7.6.0](https://github.com/cnedwin/Egret_rebuild/releases/tag/v7.6.0) 快照。目录名为完整上游提交号。各游戏的 `vendor/SOURCE.md` 记录来源和许可，`engine-files.json` 列出所需文件。游戏包以外部导入引用白鹭，由页面 import map 解析。

All 29 games use the snapshot named after the upstream commit. Each game records its inputs and licences separately. Published game bundles import Egret through the page import map.

## 在本地使用 · Local development

开发单款时只需还原所需游戏，例如 `node tools/engine-files.mjs hydrate --game CanalWatch`。全库测试前运行 `node tools/engine-files.mjs hydrate`。生成的各游戏 `vendor/` 引擎文件供独立导出、离线开发和测试，Git 不保存这些临时副本。两套项目模板的预览也使用相同快照。

Use the per-game hydrate command for standalone development, or hydrate the whole gallery before testing. Restored files stay outside Git. Never hand-edit a game’s restored engine files or add them to a game bundle. See the [game standard](../../docs/GAME-STANDARD.md#4-引擎副本--the-engine-copy).

## Pages 发布包 · Pages releases

1. [发布流程](../../.github/workflows/pages.yml) 在隔离目录核对清单、依赖、启动包和预加载文件。`pages-engine.mjs` 校验快照，生成共享路径，已有的游戏内模块 URL 仅保留转发代码。
2. `pages-modules.mjs` 在 `shared/egret/<commit>/` 内原位构建共享 ESM 模块，保留可延迟加载的渲染后端。模板直接引用共享入口。完整展示库有任一游戏未共享，构建失败。
3. 《断流行动》和《茶马古道》的 Worker 无法读取页面 import map，使用同一 World3D 入口的相对路径。页面和 Worker 按各自执行环境实例化模块。独立导出所需的 Worker 辅助脚本在发布包中改为转发，并同步校验值。
4. 《江湖侠客梦》的标题和内景预加载、渲染器指纹、离线文件清单均从最终模块依赖生成。玩家主动下载的离线缓存独立保留。引擎以外的 Spine、龙骨等游戏专用资源仍按需加载。

The Pages workflow verifies the restored inputs, forwards legacy paths and builds a single shared ESM graph. Workers load that same code by relative URL in their own realm. The Wuxia client derives its preloads and offline manifest from the published graph. Game-specific libraries and opt-in offline storage remain independent.

## 更新与复查 · Updating the snapshot

升级时用正式版构建产物更新各游戏，逐款登记所用文件，再生成候选快照的指纹。核对入口、相对路径、动态导入、默认导出、Worker 和资源 URL。更新 [pagesEngine](../../tools/pages-engine.mjs) 和相应测试后，复测正式入口、适用的源码入口及离线加载。确认所有清单已切换后再移除不再使用的快照。

Review the snapshot and its dependencies before changing the allowlist. Test the staged default and supported source entries, workers and offline reload. Remove the prior snapshot only after all inventories have moved.

```sh
node tools/pages-engine.mjs review "$(node -p "require('./CanalWatch/engine-files.json').revision")"
```
