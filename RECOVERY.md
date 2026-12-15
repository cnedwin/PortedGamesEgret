# 按游戏还原的历史版本 · Per-game recovery snapshot

这一层按各款游戏的有效变更顺序组合。每个游戏目录与原提交逐字节一致，公共开发工具取自 #363。

This recovery layer combines game directories from different dates. Global tooling comes from #363. Each game tree matches its source commit.

在独立的干净检出中运行 `node tools/engine-files.mjs hydrate`，再从仓库根目录启动静态服务器并打开游戏目录。请按各游戏 README 配置专用服务。

In a fresh checkout, run `node tools/engine-files.mjs hydrate` and serve the repository root. See each game README for dedicated services.

| 游戏 · Game | 原提交 · Source | PR | 入选原因 · Change |
|---|---|---|---|
| CanalWatch | `f77e34b3c6a960923ca11532cf5ace8df01d2714` | #326 | Safari 负触点编号输入修复（PointerRouter.js） |
| FPS | `e970a0595230a23e0af9b2b68c0b6a7f4d97775b` | #352 | 刷新内存峰值及资源请求重试 |
| FengshenChronicle | `ea5adf58e0b131bb95a2f6d250ae21ba9c35d750` | #269 | 装备、背包及原生 RPG 界面布局 |
| FivePhases | `ea5adf58e0b131bb95a2f6d250ae21ba9c35d750` | #269 | 卡牌 HUD 和原生游戏界面 |
| FiveRegiments | `f77e34b3c6a960923ca11532cf5ace8df01d2714` | #326 | Safari 负触点编号输入修复（PointerRouter.js） |
| InquestScrolls | `d1bcff6913dd62eaf46d4d8158f11bd6a6645e50` | #303 | WebKit 静态画面补帧 |
| JY | `f35ed3d0a020043eade3468389523bcc8cb8e002` | #356 | 山水界面、探索、行囊和战斗触控 |
| LanternShadows | `d1bcff6913dd62eaf46d4d8158f11bd6a6645e50` | #303 | WebKit 启动、渲染或触控兼容修复 |
| LoveElective | `ea5adf58e0b131bb95a2f6d250ae21ba9c35d750` | #269 | 原生舞台和界面控件 |
| LubanBridge | `2b47765f42e204f9fb2a47bf76a0fd261e2e1e9d` | #304 | WebKit 异步场景绘制完成后补帧 |
| MechanismCity | `98bdbb0710fa25439aa69dcc31ac48968be43292` | #250 | 游戏主流程与场景界面适配 |
| NezhaSea | `d1bcff6913dd62eaf46d4d8158f11bd6a6645e50` | #303 | 音频和启动兼容 |
| NightWardens | `d1bcff6913dd62eaf46d4d8158f11bd6a6645e50` | #303 | 音频和启动兼容 |
| NineProvinces | `0bc708db8e0f2a375d9f8ef44c505eb47d847306` | #323 | 软件渲染下的场景与植被优化 |
| OneScroll | `eba554c77f73f741c8cc3f0e76d0bb75df704b03` | #333 | 首发可玩版 |
| OperaDrums | `f77e34b3c6a960923ca11532cf5ace8df01d2714` | #326 | Safari 负触点编号输入修复（PointerRouter.js） |
| PeachCreek | `d1bcff6913dd62eaf46d4d8158f11bd6a6645e50` | #303 | 启动和静态界面显示兼容 |
| Rally | `d1bcff6913dd62eaf46d4d8158f11bd6a6645e50` | #303 | 游戏界面 WebKit 兼容 |
| SandScroll | `d1bcff6913dd62eaf46d4d8158f11bd6a6645e50` | #303 | 音频和启动兼容 |
| Shanhai | `596ac379b9aba64d3e2b38c763fbc46c440f327c` | #343 | 十章首发版 |
| SnowTemple | `2cfeedff1b61e67db2dc22f1915c44d5a7f3a969` | #348 | 动作、战斗可读性和启动优化 |
| StarBanner | `2b47765f42e204f9fb2a47bf76a0fd261e2e1e9d` | #304 | WebKit 异步场景绘制完成后补帧 |
| TaiwanMahjong | `f77e34b3c6a960923ca11532cf5ace8df01d2714` | #326 | Safari 负触点编号输入修复（PointerRouter.js） |
| TeaHorseRoad | `d1bcff6913dd62eaf46d4d8158f11bd6a6645e50` | #303 | 音景、驾驶输入和场景展示兼容 |
| Wulin | `d1bcff6913dd62eaf46d4d8158f11bd6a6645e50` | #303 | 原生界面 WebKit 兼容 |
| jelly-pandas | `f77e34b3c6a960923ca11532cf5ace8df01d2714` | #326 | Safari 负触点编号输入修复（PointerRouter.js） |
