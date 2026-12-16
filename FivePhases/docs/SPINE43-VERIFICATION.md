# 主角立绘 Spine 4.3 验收 · Protagonist Spine 4.3 verification

## 接入范围 · Integration scope

主角「焰」使用 12 根骨骼、11 个部件和七段动作，其中普通聚气和合阵聚气由棋盘消除触发。导出器从本作关节、贴图和动作数据生成 4.3 JSON。官方 Core 4.3.13 解析通过。图集重排为 1024×837，逐部件保留 RGBA、2 像素采样边和绘制层序。资源清单记录文件长度和 SHA-256。

The protagonist uses 12 bones, 11 parts and seven motions. The two gathering motions respond to board matches and double specials. The exporter builds 4.3 JSON from the game’s rig, atlas and motion data, validated with official Spine Core 4.3.13. Atlas repacking to 1024×837 preserves each region, its two-pixel gutter and drawing order. The manifest records asset lengths and SHA-256 digests.

| 项目 · Entry | 实测结果 · Result |
|---|---|
| @egret/spine | 创建原生实例与显示对象。11 个部件绘制为 1 条命令、44 个顶点、66 个索引。 · The native instance and display draw 11 regions in 1 command with 44 vertices and 66 indices. |
| @egret/spine/web | 浏览器从清单加载骨架、图集和纹理。HTTP 200 返回损坏骨架时检测到长度不符，画面回退到原立绘，仍可继续出牌。 · The web loader loads the skeleton, atlas and texture. A damaged HTTP 200 skeleton response fails length validation and the existing portrait takes over while combat remains playable. |
| Spine 运行时 · Runtime integration | 通过实际控件消除、打出「焚心」、结束回合并触发山魈反击。验证待机、出招、命中、受击和回到待机。 · Real controls drive matches, the fire card, turn end, the counterattack and return to idle. |

PC 和 Fold7 均用相同牌盘种子走原战斗流程。「焚心」在 0.18 秒打出 91 点实伤，山魈反击在 0.30 秒打出 85 点实伤，最终山魈 429、主角 915。Spine 原生事件各收到一次 windup 和 impact，命中事件时间为 0.180000007 秒。战斗数值由原规则和演出队列提供。PC 额外把清单响应延迟 1.6 秒，进入棋盘时先显示原立绘，资源到齐后在待机周期开头切入。

Both devices use the same board seed and normal battle inputs. The fire card deals 91 damage at 0.18 s and the boss counter deals 85 at 0.30 s, leaving 429 and 915 HP respectively. Spine delivers one windup and one impact at 0.180000007 s. The game rules and presentation queue provide the combat outcome. A 1.6 s PC manifest delay lets the board open with the existing portrait and switches at an idle cycle boundary once the assets are ready.

## 首轮私有评估 · Initial private evaluation

2026-12-16，固定白鹭提交 ae9cdef4c91847a6694d1d07277a66910f3e0c0b，Spine Core 4.3.13，两端 WebGL2。样本为前台浏览器 rAF 帧间隔，覆盖操作和采图，适用于本次短路线。

2026-12-16, pinned Egret revision ae9cdef4c91847a6694d1d07277a66910f3e0c0b, Spine Core 4.3.13 and WebGL2 on both devices. Samples are foreground browser rAF intervals on this short route, including interaction and capture.

| 设备 · Device | 情形 · Mode | 帧间隔样本 · Samples | p95 / 最大 · max |
|---|---|---:|---:|
| Windows Edge 159，RTX 5090 Laptop | Spine 正常 · ready | 1,160 | 4.3 / 83.4 ms |
| Windows Edge 159，RTX 5090 Laptop | 损坏资源回退 · fallback | 1,163 | 4.3 / 104.2 ms |
| Windows Edge 159，RTX 5090 Laptop | 清单延迟 · delayed | 1,148 | 4.3 / 75.0 ms |
| Fold7，Android 17 / Chrome 158 | Spine 正常 · ready | 607 | 16.7 / 17.8 ms |
| Fold7，Android 17 / Chrome 158 | 损坏资源回退 · fallback | 643 | 16.7 / 18.0 ms |

Fold7 竖屏实机 411×813 CSS 像素、DPR 2.625，由浏览器调试接口注入触屏操作。PC 使用带窗口的 Edge 和鼠标事件。另跑了当时不含 Spine 模块的公开配置，原播放器完成同一路线。首轮覆盖首关代表性战斗、正常加载、骨架长度拒绝和 PC 慢加载。Safari、其他机型和全三关的 Spine 长时间运行仍待验证。

Fold7 runs in portrait at 411×813 CSS pixels and DPR 2.625, using browser-injected touch on the physical phone. PC uses headed Edge and mouse input. The earlier public configuration completed the same route with the layered portrait. The initial run covers a representative first-battle route, normal loading, skeleton length rejection and delayed loading on PC. Safari, other phones and a full three-stage Spine session remain outside this run.

[设备实测记录 · Device evidence](../test/evidence/spine43-devices.json) · [浏览器验收路线 · Browser route](../test/spine-route.mjs) · [人物接入 · Portrait adapter](../src/view/spine43-portrait.mjs)

## Pages 发布候选实测 · Packaged Pages candidate

Windows Edge 159 / RTX 5090 Laptop 使用压缩后的 Pages 产物。普通入口成功读取运行时、骨架、图集和纹理。验收路线的正常、损坏骨架、清单延迟 1.6 秒三组分别采到 1,083、1,189、671 个 rAF 帧间隔，p95 分别为 8.3、4.3、9.7 ms。三组的命中时点和剩余气血一致。

Windows Edge 159 with an RTX 5090 Laptop tested the compacted Pages artifact. The regular entry fetched the runtime, skeleton, atlas and texture. The healthy, damaged-skeleton and 1.6 s manifest-delay runs collected 1,083, 1,189 and 671 rAF intervals with p95 values of 8.3, 4.3 and 9.7 ms. Hit timing and remaining health matched across all three runs.

## 公开版复测 · Public release follow-up

2026-12-16，[PR #392](https://github.com/cnedwin/PortedGamesEgret/pull/392) 合并后，PC 在 Pages 提交 `da0b3a0` 上复测。Fold7 使用下一次 Pages 部署 `6b1465f`，两次部署的 FivePhases 文件、固定引擎与矩阵相同。PC 普通入口不带诊断参数也加载四份 Spine 资源。两端均用正常和损坏骨架各复跑一次，主角 915、山魈 429，出招时点为 0.18 秒，反击时点为 0.30 秒。Fold7 通过调试接口向实机 Chrome 注入触屏操作。

On 2026-12-16, PC tested Pages revision `da0b3a0` after PR #392. Fold7 used the next deployment, `6b1465f`, with identical FivePhases files, engine pin and matrix. The regular PC entry fetched the four Spine resources without diagnostics enabled. Both devices completed the healthy and damaged-skeleton routes with 915 and 429 HP and impact times of 0.18 and 0.30 s. The physical Fold7 used browser-injected touch.

| 设备 · Device | 正常 · Healthy rAF p95 / max | 回退 · Fallback rAF p95 / max |
|---|---:|---:|
| Windows Edge 159 / RTX 5090 Laptop | 9.7 / 95.9 ms, 715 samples | 9.7 / 114.5 ms, 734 samples |
| Fold7 / Android 17 / Chrome 158 | 16.7 / 16.7 ms, 731 samples | 16.7 / 49.8 ms, 696 samples |

帧间隔包含验收点击和采图。 · Frame intervals include automated actions and captures.

## 复跑和发布范围 · Reproduction and release scope

普通试玩页首次备好阵地时会加载主角 Spine 立绘。原分层立绘可在加载中或资源异常时继续显示，Spine 资源到齐后在待机周期边界切换。开发诊断参数 `?spine-check` 仅显示播放状态和事件。

The public game begins loading the Spine portrait after its board is ready. The layered portrait stays available during loading and on asset failure. Spine takes over at an idle boundary when its assets are ready. The `?spine-check` parameter exposes playback state and events for verification.

在本地还原后可重建四个资源文件。浏览器复跑需要 Playwright，路线会测试正常加载和一次仅在测试浏览器中注入的损坏骨架响应。

Hydrate a local copy to rebuild the four assets. The Playwright route tests healthy loading and a damaged skeleton response injected in its own browser.

~~~sh
node tools/engine-files.mjs hydrate --game FivePhases
node FivePhases/tools/spine43-export.mjs
node FivePhases/test/spine-route.mjs --headed --delay-ms 1600 --url https://cnedwin.github.io/PortedGamesEgret/FivePhases/
~~~

GitHub Pages 公开试玩随附 [Spine Core 4.3.13 原始许可及版权](../vendor/@esotericsoftware__spine-core/LICENSE) 与 [运行时许可文本](SPINE-RUNTIMES-LICENSE.txt)。 · The public game includes the [original Spine Core 4.3.13 license and copyright](../vendor/@esotericsoftware__spine-core/LICENSE) and the [runtime license agreement](SPINE-RUNTIMES-LICENSE.txt).
