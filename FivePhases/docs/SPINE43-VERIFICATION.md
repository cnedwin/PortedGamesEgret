# 主角立绘 Spine 4.3 验收 · Protagonist Spine 4.3 verification

## 接入范围 · Integration scope

主角「焰」使用现有 12 根骨骼、11 个部件和五段动作。导出器从本作关节、贴图和动作数据生成 4.3 JSON。官方 Core 4.3.13 解析通过。图集重排为 1024×837，逐部件保留 RGBA、2 像素采样边和绘制层序。资源清单记录文件长度和 SHA-256。

The protagonist uses the original 12 bones, 11 parts and five motions. The exporter builds 4.3 JSON from the game’s rig, atlas and motion data, validated with official Spine Core 4.3.13. Atlas repacking to 1024×837 preserves each region, its two-pixel gutter and drawing order. The manifest records asset lengths and SHA-256 digests.

| 项目 · Entry | 实测结果 · Result |
|---|---|
| @egret/spine | 创建原生实例与显示对象。11 个部件绘制为 1 条命令、44 个顶点、66 个索引。 · The native instance and display draw 11 regions in 1 command with 44 vertices and 66 indices. |
| @egret/spine/web | 浏览器从清单加载骨架、图集和纹理。HTTP 200 返回损坏骨架时检测到长度不符，画面回退到原立绘，仍可继续出牌。 · The web loader loads the skeleton, atlas and texture. A damaged HTTP 200 skeleton response fails length validation and the existing portrait takes over while combat remains playable. |
| Spine 运行时 · Runtime integration | 通过实际控件消除、打出「焚心」、结束回合并触发山魈反击。验证待机、出招、命中、受击和回到待机。 · Real controls drive matches, the fire card, turn end, the counterattack and return to idle. |

PC 和 Fold7 均用相同牌盘种子走原战斗流程。「焚心」在 0.18 秒打出 91 点实伤，山魈反击在 0.30 秒打出 85 点实伤，最终山魈 429、主角 915。Spine 原生事件各收到一次 windup 和 impact，命中事件时间为 0.180000007 秒。战斗数值由原规则和演出队列提供。PC 额外把清单响应延迟 1.6 秒，进入棋盘时先显示原立绘，资源到齐后在待机周期开头切入。

Both devices use the same board seed and normal battle inputs. The fire card deals 91 damage at 0.18 s and the boss counter deals 85 at 0.30 s, leaving 429 and 915 HP respectively. Spine delivers one windup and one impact at 0.180000007 s. The game rules and presentation queue provide the combat outcome. A 1.6 s PC manifest delay lets the board open with the existing portrait and switches at an idle cycle boundary once the assets are ready.

## 实测环境 · Measured environments

2026-12-16，固定白鹭提交 ae9cdef4c91847a6694d1d07277a66910f3e0c0b，Spine Core 4.3.13，两端 WebGL2。样本为前台浏览器 rAF 帧间隔，覆盖操作和采图，适用于本次短路线。

2026-12-16, pinned Egret revision ae9cdef4c91847a6694d1d07277a66910f3e0c0b, Spine Core 4.3.13 and WebGL2 on both devices. Samples are foreground browser rAF intervals on this short route, including interaction and capture.

| 设备 · Device | 情形 · Mode | 帧间隔样本 · Samples | p95 / 最大 · max |
|---|---|---:|---:|
| Windows Edge 159，RTX 5090 Laptop | Spine 正常 · ready | 1,160 | 4.3 / 83.4 ms |
| Windows Edge 159，RTX 5090 Laptop | 损坏资源回退 · fallback | 1,163 | 4.3 / 104.2 ms |
| Windows Edge 159，RTX 5090 Laptop | 清单延迟 · delayed | 1,148 | 4.3 / 75.0 ms |
| Fold7，Android 17 / Chrome 158 | Spine 正常 · ready | 607 | 16.7 / 17.8 ms |
| Fold7，Android 17 / Chrome 158 | 损坏资源回退 · fallback | 643 | 16.7 / 18.0 ms |

Fold7 竖屏实机 411×813 CSS 像素、DPR 2.625，由浏览器调试接口注入触屏操作。PC 使用带窗口的 Edge 和鼠标事件。另跑了无 Spine 模块的公开配置，原播放器完成同一路线。此次覆盖首关代表性战斗、正常加载、骨架长度拒绝和 PC 慢加载。Safari、其他机型和全三关的 Spine 长时间运行仍待验证。

Fold7 runs in portrait at 411×813 CSS pixels and DPR 2.625, using browser-injected touch on the physical phone. PC uses headed Edge and mouse input. The standard public configuration without Spine modules completes the same route with the existing player. This round covers a representative first-battle route, normal loading, skeleton length rejection and delayed loading on PC. Safari, other phones and a full three-stage Spine session remain outside this run.

[设备实测记录 · Device evidence](../test/evidence/spine43-devices.json) · [浏览器验收路线 · Browser route](../test/spine-route.mjs) · [人物接入 · Portrait adapter](../src/view/spine43-portrait.mjs)

## 复跑和发布范围 · Reproduction and release scope

1. 用仓库的引擎还原工具恢复 FivePhases 的原副本，运行下方导出命令可重建四个资源文件。 · Hydrate the original FivePhases engine copy and regenerate the four assets with the export command below.
2. 在隔离的评估目录中，用对应引擎提交的 vendor-game 工具生成 README 列出的入口，加上 @egret/spine 和 @egret/spine/web。用生成的 import map 替换评估副本的 import map，并通过仅本机可达的 HTTP 服务启动游戏。 · In an isolated evaluation copy, vendor the README entries plus @egret/spine and @egret/spine/web from the pinned engine. Use the generated import map and serve the copy over loopback HTTP.
3. 用已安装 Playwright 的环境执行浏览器路线。真机可在同一局域回环服务上使用相同路线和触控驱动。 · Run the browser route with Playwright installed. A physical device can use the same route and touch driver with the loopback service forwarded to the phone.

~~~sh
node tools/engine-files.mjs hydrate --game FivePhases
node FivePhases/tools/spine43-export.mjs
node FivePhases/test/spine-route.mjs --headed --delay-ms 1600 --url http://127.0.0.1:8123/FivePhases/
~~~

GitHub Pages 发布项目自有的资产、接入源码和实测证据。普通试玩用原立绘播放器，白鹭 Spine 接入在安装相应模块的评估环境启用。面向社区玩家启用 Spine 前，需要核对该项目的 Spine Editor 授权和公开分发条件。 [Spine Runtimes 许可](https://en.esotericsoftware.com/spine-runtimes-license) · [Spine Editor 第 2 节](https://en.esotericsoftware.com/spine-editor-license#2-spine-runtimes)

GitHub Pages publishes the project-owned assets, integration source and evaluation evidence. Public play uses the existing portrait player. The Egret Spine path is active in an evaluation environment with the corresponding modules installed. Enabling it for community players requires confirmation of the project’s Spine Editor license and distribution terms. [Runtime license](https://en.esotericsoftware.com/spine-runtimes-license) · [Editor license, section 2](https://en.esotericsoftware.com/spine-editor-license#2-spine-runtimes)
