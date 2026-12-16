# 百身术性能复现 · Profiling 100 clones

本地诊断使用第一幕、白鹭龙骨 `egret.bones/1`、100 个分身和 WebGL2。普通版测量当前游戏的图集与实时姿势路径，详细版核对实时姿势共享前后的动画、事件和游戏状态。固定时间步和测试保护时间仅用于复现实验，成绩不计入存档。

The diagnostic builds measure the current Egret Bones game. The [Fold7 captures](#history) belong to an earlier Spine implementation and have separate protocols. Keep these builds and their test hooks off the public game site.

同一份悟空的逐槽求值、实机换播放器和 GPU 实验见 [受控对照](SOLVER.md)。 · See the [controlled comparison](SOLVER.md) for per-slot evaluation, player substitution and the standalone GPU probe.

## 1. 构建 · Build

先从仓库根目录运行 `node tools/engine-files.mjs hydrate --game LanternShadows` 恢复引擎。进入 `LanternShadows`，使用 Node 和本地 esbuild，或将 `ESBUILD` 指向 esbuild 的模块入口文件。本次使用 Node 26.7.0、esbuild 0.28.2。

```sh
node test/perf/build-profile.mjs --serve --backpressure
```

The builder reads the page import map, game source and vendored engine. It instruments the modules in memory and serves an isolated bundle on loopback. The output includes the assets, notices and `build/profile.json` with the engine commit, input fingerprint, build options and bundle and fixture hashes. Record these together with the complete result JSON. Stop the server after the experiment.

- `--help` lists options. `--out` needs a fresh directory outside the game tree. `--root` selects a compatible Egret Bones checkout. An absent or ambiguous source anchor fails the build.
- `--compact` fixes the layout to 16:9 and the render scale to 1.58. Use the same settings and confirm the recorded viewport, CSS bounds, backing size and DPR for paired runs.
- 电脑和手机分开记录系统、设备、浏览器、图形后端和方向。手机可经已授权的调试连接访问本地端口。每轮固定窗口大小、前台焦点和刷新率，避免截图、触控、切换标签页和转屏。无头软件渲染结果单列。

## 2. 固定场景 · Run the fixture

打开脚本给出的地址，保留 `?clones=100&lang=en&seed=734`。等标题可用后在浏览器控制台启动。每一轮都用新页面或刷新。

```js
__lanternDenseProfile.start({mode:'native-on', fixedDt:1/60})
```

Use `__lanternDenseProfile.status()` to check progress. Once `phase` is `done` and `issues` is empty, save the entire result.

```js
JSON.stringify(__lanternDenseProfile.result())
```

The page installs the client before the game. `stop()` ends a partial smoke test. A stopped, timed-out or failed run cannot support a full comparison.

1. The fixture opens act one with the normal game hook. It waits for the 100-puppet pool, resets the act and seeds the random source with 734. The query selects a fixed crowd size and disables persistence.
2. The hero is protected for 12 simulated seconds. At 1.2 seconds the fixture supplies 30 hairs and taps Special. The normal rules drive the cast, movement, attacks, effects and seven-second lifetime.
3. Each update supplies the same 1/60-second interval to the rule accumulator and all actors. The interval between real browser animation callbacks is recorded independently. Virtual time cannot establish actual FPS.
4. Baseline samples span act time [0.35, 1.1) seconds. The dense window covers clone age [1, 6.5) seconds with all 100 logical, emerged and shown, pool and carry both 100. Expect 330 dense samples at the prescribed step.

## 3. 普通版 · Atlas and live sampling

普通协议为 `lantern-dense-bones/1`。默认使用游戏选择的分身路径。另开同样的页面并在地址末尾加 `&liveClones` 可以禁用分身图集。推荐分别测默认、全实时、再测默认以核对漂移。确认 `geometry.liveClones` 和实际计数，图集加载失败时可能回退到全实时。

| Field | Reading |
|---|---|
| `row.shown` | Clones visible according to the game. |
| `row.posedClones` | Distinct clones that sampled a live pose in this update, including shared pose results. |
| `row.cachedClones` | Distinct clones that used an atlas frame, including reuse of the same frame. |
| `row.moving`, `row.bones` | Actors selected for advancement, including non-clones, and the sum of their rig bone counts. |
| `summary.counts.denseAccountedRows` | Dense rows where live plus cached equals 100. Expect 330. |
| `summary.counts.denseFullPoseRows` | Dense rows with 100 live samples. Expect 330 in a full live run. |
| `row.render` | Host submission metadata, including draw calls, batch ranges and backing dimensions. |
| `row.backpressure` | Host pending count and limit when the frame loop explicitly skips for a full queue. Requires `--backpressure`. |

Optional controls isolate unrelated UI costs. `native-on` uses normal UI updates. `native-static` skips the engine view tick and semantics publication during recording while retaining drawn widgets, app refresh and label visibility synchronization. `native-off` also hides the views and changes the image. Adding `&profileBlend=linear` changes blending from sRGB for a separate diagnostic.

## 4. 全实时龙骨对照 · Live Egret Bones comparison

```sh
node test/perf/build-profile.mjs --serve --bones-detail
```

详细版启用背压记录，打印的链接已含 `&liveClones`。使用同一构建、同一视口和同一 URL，分三次刷新页面。按第 2 节运行，依次设为 `native-on`、`unshared`、`native-on`，保存为 A.json、B.json、A2.json。用以下命令核对这三次记录。

```sh
node test/perf/compare-bones.mjs A.json B.json A2.json
```

The `lantern-dense-bones/2` protocol requires live clones. `native-on` allows exact per-tick pose reuse. `unshared` bypasses the game's shared sampler and evaluates the rig separately, so render geometry derived from a shared pose also loses that reuse. Each player continues to advance its own clock and emit its own events. The experiment measures the combined effect of pose and mesh reuse.

- `row.bonesProfile` records samples, repeated pose references (`sharedPoses`), geometry cache hits (`sharedMeshes`), animation events and CPU timings. The client checks that each live sample has a mesh creation or commit in the same update.
- `bones.player.update` times the player clock and event window. `bones.player.pose` covers pose evaluation or retrieval. `bones.mesh.geometry`, `bones.mesh.create`, `bones.mesh.prepare` and `bones.mesh.commit` cover the conversion or cache lookup and the Mesh2D binding calls.
- Each frame includes exact and rounded digests of selected rule state and ordered player events. Checkpoints near clone ages 1, 3 and 5 hash the clip, player time, transformed bones and draw data. Absolute engine tick numbers can differ between independent page loads and are reported separately. The rounded channel uses 1e−6 precision.
- The comparator aligns by logical progress and clone age, checks the live workload, geometry, initial state, sharing mode, submissions, state, event stream and checkpoints, and exits nonzero on a failed strict comparison. A rounded-only match is reported separately. Retain raw results and compare timing distributions only after validating the workload.

## 5. 测量边界 · Timing scope

`row.spans` stores [call count, inclusive ms, exclusive ms]. `engine.frame.cpu` contains the frame loop. `engine.frame.update` covers game logic, `demo.bones.advance`, UI work and semantics. `engine.frame.render` covers capture, WebGL2 preparation and host submission. Nested inclusive spans overlap. Use exclusive values for additive accounting. The detailed probe includes separate `qa.stateDigest` and `bones.checkpoint.digest` costs.

全窗口统计保留未提交帧。计算提交间隔时累加两次提交之间实际经过的 rAF 间隔。只有显式背压记录才能归因于队列已满。所有计时均为 JS 和 CPU 侧耗时，GPU 执行及显示器呈现时间需单独测量。详细仪表有额外开销，普通版与详细版分开报告。

<a id="history"></a>
## 6. 历史资料 · Archived Spine measurements

下列历史采样保留原始文件与原协议。时间、事件和提交次数仅适用于表中版本。复跑历史脚本请从 [迁移前提交 04a60eb6](https://github.com/cnedwin/PortedGamesEgret/tree/04a60eb6c7302be7b692c19beea9ba5a79129d47/LanternShadows/test/perf) 读取对应脚本及说明，并按各组记录切换游戏和引擎版本。当前比较脚本只接受龙骨详细协议。

| Historical dataset | Version and scope |
|---|---|
| [Fold7 summaries](reference-fold7.json) · [2,970 dense rows](reference-fold7.csv) | `lantern-dense-fixed-step/1`. Historical DOM and native HUD comparison on Fold7. Reproduction pins include game `1b0ab834` and engine `f0dfde36`. |
| [Spine summaries](reference-spine-fold7.json) · [990 dense rows](reference-spine-fold7.csv) | `lantern-dense-fixed-step/2`. Historical deferred Spine display experiment on Fold7. Three blocks, 330 dense samples each. |
| [Tail latency and expiry](tail-20261127/README.md) | Historical snapshot with its own pinned scripts, exact game subtree, engine candidates and experiment notes. |

历史机型与实验限制另见 [QUALITY.md](../../QUALITY.md) 和 [ENGINE-NOTES.md](../../ENGINE-NOTES.md) 第 9、10 节。
