# 悟空骨骼求值对照

在 `LanternShadows` 目录运行。使用同一份引擎工作树中的 Wing 龙骨和官方 Spine Core 4.3.13。诊断页仅供本地测试，保留输出目录中的许可文件，勿并入游戏或公开站点。

```sh
export ESBUILD=/path/to/esbuild/lib/main.js
ENGINE=/path/to/EgretEngine
OUT=$(mktemp -d)
node test/perf/solver-bench.mjs --engine "$ENGINE" --out "$OUT" --run
node test/perf/solver-replay.mjs "$ENGINE" > "$OUT/replay.json"
```

`--run` 生成单页并在 Node 下运行，`--build-only` 只构建。用本地静态服务打开输出目录的 `index.html`，在空闲的前台页面执行以下代码。每组刷新页面，保存完整结果及 `solver-build.json`，核对引擎提交、实际文件 SHA-256、设备、浏览器和测试次序。

```js
await runLanternSolver({actors:100, rounds:6, warmup:2})
```

## 两个输出口径

- **同槽输出**是默认组。两端读取同一份 `assets/files/wukong.json` 和图集。Spine 输入只移除根字段 `format` 并加入 `skeleton.spine`。龙骨调用 `update` 和 `pose`。Spine 通过官方 `AnimationState`、`Skeleton.updateWorldTransform` 与 `RegionAttachment.computeWorldVertices` 生成相同的 24 槽、96 顶点和 144 索引，返回每槽独立的坐标、UV、颜色和索引。龙骨会返回独立的骨骼记录，Spine 沿用实例上的骨骼。适配器读取固定版本 JS 的 `renderer.quadIndices`，其类型声明标为私有。更换运行时须复核。每次预检都逐帧与官方绘制命令核对。
- **Wing 命令参考组**用 `{slotOutput:false}` 或 `--wing`。Spine 计到 `SkeletonRendererCore.render`，包含绘制命令组织与合批。独立基准不再拆包。游戏内 `build-ab.mjs` 的 `spine-batch` 为接入同一套 Mesh2D，还会把命令拆回槽位。三者成本不同，分开报告。

## 判读

1. 每人 168 步，固定 1/60 秒，依次跑动、三连击、短翻滚、跑动、待机。默认单轨同步起步，独立时钟，禁用姿势共享和预烘帧。可用 `layers:true` 或 `--layers` 加入持棍与空手切换。每种场景先暖机两对，再交替先后顺序测六对。每边每对 16,800 个姿势，300 个命中事件。计入动作切换、事件交付和输出抽查，排除加载、实例创建、图片解码、Mesh2D 和 GPU。PNG 仅核对哈希。
2. `cut` 混合为零。`mix` 使用 0.05 秒混合，将 Spine 上一动作的 `mixingFrom.timeScale` 设为 0，与龙骨冻结旧姿势的行为对齐。`nativeMix` 单列默认推进的差异。预检比较动作时钟、事件帧与负载、世界矩阵、顶点和槽位信息，世界与 XY 最大绝对误差限 0.001，UV 限 0.000001。计时轮核对事件数和抽样坐标校验和。
3. `summary` 给出整批摊到单姿势的微秒中位数。`pairedBonesOverSpine` 为逐对耗时比的中位数，小于 1 表示龙骨更快。`stageMedianUs` 另开两轮插入计时点，区分动画与事件、世界变换、顶点输出。浏览器时钟精度与插桩会引入噪声，分段数值只作定位。可用 `stages:0` 关闭。整批耗时不能换算成游戏帧率。
4. `solver-replay.mjs` 单独以第一幕规则每秒 120 步、每秒 60 次采样回放百身术，不执行相机裁剪或渲染。对无事件循环片段，适配器的 `alignLoops:true` 在接近 float32 时间边界时对齐 Spine 的 `trackTime`。比较 `cut` 与 `strictCut` 可见此控制的影响。短翻滚微基准没有覆盖完整翻滚循环和连续中断。回放中的 `strictMix` 只对齐时钟与旧轨速度，连续打断混合的姿势仍可能不同，须查看 `mismatches`、`maxXY` 和 `markersExact`。

## 第一幕同场对照

在干净的本地目录构建。GAME 指向已还原引擎副本的灯影目录。两种播放器用同一份生成物，只有诊断页面引入固定版本的 Spine Core。脚本使用该版渲染器的四边形索引，升级时需复核逐槽结果与官方命令。

```sh
node test/perf/build-ab.mjs "$GAME" "$ENGINE" "$OUT/act1"
```

用本地静态服务打开 `act1/?clones=100&lang=en&seed=734&solver=bones&liveClones`，每次切换都重新导航。等到 `__lantern.ready` 后调用 `__lanternDenseProfile.start({fixedDt:1/60})`。状态为 done 后保存 `JSON.stringify(__lanternDenseProfile.result())`。记录测试顺序，实际后端、DPR 和画布尺寸须一致。诊断包将帧率文字固定为 60，以排除字形变化，读数仅从计时记录计算。

| solver | 用途 |
|---|---|
| bones / spine | 分身不共享，零混合，对齐无事件循环边界。只替换分身播放器，玩家和敌兵保持原样。 |
| bones-mix / spine-mix | 保留动作混合，检查中断时的语义差异，不能用作严格性能组。 |
| spine-batch | 官方渲染指令合批后再拆回单个槽位，单列适配成本。 |
| shared / auto | 正常混合和游戏逐帧共享，或使用新引擎的精确几何缓存。只在提供缓存的引擎版本运行 auto。 |
| cache | 去掉 liveClones，等到 __lantern.crowd().cache 为真后开始，单独比较正式图集配置。 |

```sh
node test/perf/compare-ab.mjs a1.json b1.json b2.json a2.json
```

同一高负载窗口 330 步。对照程序核对战斗状态摘要、画布、出场数、统计口径与采样连续性。仅在各组均已提交的逻辑步比较 CPU 分段。严格组还要求 identicalWork 为真，即命令、绘制次数与上传字节逐步相同。submitHz 是提交次数除以窗口累计帧间隔，CPU 分段彼此嵌套。像素是否一致另测。

## 单骨绑定与实例化

```sh
node test/perf/gpu-bench.mjs --engine "$ENGINE" --out "$OUT/gpu"
```

在本地打开该页并保存 `await runGpu()`。预先生成 12 组矩阵，100 个角色各处于不同相位。CPU 逐个绘制、CPU 合批、GPU 逐个绘制、GPU 实例化四种模式，均使用 960 × 540 离屏目标和同一张图集。检查 ok、glError、comparison 和 instancingMismatches。每组预热后 12 轮，每轮连续提交 48 帧，末尾读取一个像素等待完成。wallMs 包括展开、提交与同步等待，不能当作独立 GPU 时间。此实验排除了游戏 UI、裁剪、事件处理和骨矩阵求值。

## Interpretation

Keep the isolated solver, the controlled gameplay replay, the shipping atlas path and the standalone WebGL2 probe separate. Compare the same build in reverse order, with independent clocks and unchanged animation events. Reject runs with changed backing geometry, divergent state or unequal submitted work. Report frame submission rates separately from device presentation. The instancing probe is local only. The game does not package Spine Core or its diagnostic shaders.
