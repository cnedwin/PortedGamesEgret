# 墨印徽州开发说明

本作是白鹭 7.7.0 的竖屏 3D 游戏，设计在 [DESIGN.md](DESIGN.md)，目录遵循 [仓库标准](../docs/GAME-STANDARD.md)。先在仓库根目录运行 `node tools/engine-files.mjs hydrate --game OneScroll`，从共享快照还原 `vendor/`。改动规则、画面或触控后分别运行 Node 测试和竖屏浏览器用例。

- `node --test test/*.test.mjs` 验证规则和引擎导入映射。
- `node vendor/egret.mjs check` 检查引擎入口与代码。
- `node test/accept.mjs` 从实际 HTTP 入口验收并收集截图。

按设备分别记录帧时间和输入。真机测试结束后先存证据，再关闭本次标签页或测试 App，并核对关闭。iPhone 的本次临时包和 Runner 按 Bundle ID 清理。恢复测试前方向。
