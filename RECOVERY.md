# 按游戏还原的历史版本 · Per-game recovery snapshot

这一层按各款游戏的有效变更顺序组合。每个游戏目录与原提交逐字节一致，公共开发工具取自 #363。

This recovery layer combines game directories from different dates. Global tooling comes from #363. Each game tree matches its source commit.

在独立的干净检出中运行 `node tools/engine-files.mjs hydrate`，再从仓库根目录启动静态服务器并打开游戏目录。请按各游戏 README 配置专用服务。

In a fresh checkout, run `node tools/engine-files.mjs hydrate` and serve the repository root. See each game README for dedicated services.

| 游戏 · Game | 原提交 · Source | PR | 入选原因 · Change |
|---|---|---|---|
| CanalWatch | `e5964772940bd90972a95337d0cb02acd879bda7` | #334 | 调整游戏内文字字体与回退 |
| FPS | `4051399ec7d334f20ca3324b6fffa0cdf5ba953c` | #353 | 原生 HUD、分步加载和移动端渲染 |
| FengshenChronicle | `f77e34b3c6a960923ca11532cf5ace8df01d2714` | #326 | Safari 负触点编号输入修复（PointerRouter.js） |
| FivePhases | `d1bcff6913dd62eaf46d4d8158f11bd6a6645e50` | #303 | WebKit 启动、渲染或触控兼容修复 |
| FiveRegiments | `5a6ac05bd0c550a64d272d2a3b7bafe57e10aa80` | #328 | 独立动作片段与角色播放 |
| InquestScrolls | `f77e34b3c6a960923ca11532cf5ace8df01d2714` | #326 | Safari 负触点编号输入修复（PointerRouter.js） |
| JY | `869c354409feaa24e13a274d81989ae3c22c7144` | #357 | 江湖侠客梦改版、开场和场景交互 |
| LanternShadows | `f77e34b3c6a960923ca11532cf5ace8df01d2714` | #326 | Safari 负触点编号输入修复（PointerRouter.js） |
| LoveElective | `d1bcff6913dd62eaf46d4d8158f11bd6a6645e50` | #303 | WebKit 启动、渲染或触控兼容修复 |
| LubanBridge | `f77e34b3c6a960923ca11532cf5ace8df01d2714` | #326 | Safari 负触点编号输入修复（PointerRouter.js） |
| MechanismCity | `d1bcff6913dd62eaf46d4d8158f11bd6a6645e50` | #303 | 开场视频、音频和界面兼容 |
| NezhaSea | `2b47765f42e204f9fb2a47bf76a0fd261e2e1e9d` | #304 | WebKit 异步场景绘制完成后补帧 |
| NightWardens | `f77e34b3c6a960923ca11532cf5ace8df01d2714` | #326 | Safari 负触点编号输入修复（PointerRouter.js） |
| NineProvinces | `f77e34b3c6a960923ca11532cf5ace8df01d2714` | #326 | Safari 负触点编号输入修复（PointerRouter.js） |
| OneScroll | `0dffc0bb9b07c417ffb2cc0cfde4a3154787beb2` | #338 | 玩法、音乐和启动改进 |
| OperaDrums | `b681539733f3d856e732cf7e54532669a2a20573` | #336 | 界面文字换行 |
| PeachCreek | `2b47765f42e204f9fb2a47bf76a0fd261e2e1e9d` | #304 | WebKit 异步场景绘制完成后补帧 |
| Rally | `f77e34b3c6a960923ca11532cf5ace8df01d2714` | #326 | Safari 负触点编号输入修复（PointerRouter.js） |
| SandScroll | `f77e34b3c6a960923ca11532cf5ace8df01d2714` | #326 | Safari 负触点编号输入修复（PointerRouter.js） |
| Shanhai | `9f1db3db63e483485a7e8adc39aa70556a707e4c` | #344 | 摇杆、主线与试炼等级修复 |
| SnowTemple | `7584ae92d4a80a9b9ba8dcd553166a8591591d23` | #351 | 缩短冷启动路径 |
| StarBanner | `f77e34b3c6a960923ca11532cf5ace8df01d2714` | #326 | Safari 负触点编号输入修复（PointerRouter.js） |
| TaiwanMahjong | `e5964772940bd90972a95337d0cb02acd879bda7` | #334 | 调整游戏内文字字体与回退 |
| TeaHorseRoad | `2369b11d6ce0ef3989bfdfb50de16dd6a2357014` | #325 | Safari 负触点编号输入修复（PointerRouter.js） |
| Wulin | `2b47765f42e204f9fb2a47bf76a0fd261e2e1e9d` | #304 | WebKit 异步场景绘制完成后补帧 |
| jelly-pandas | `e5964772940bd90972a95337d0cb02acd879bda7` | #334 | 粗体菜单文字回退 |
