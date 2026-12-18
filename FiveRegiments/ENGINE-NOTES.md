# 引擎笔记 · Engine notes

开发《帝国竞技场》时发现的新白鹭引擎（当前正式副本 `78a87ea3`，即 7.3.0；历史笔记保留原测版本）的缺陷与建议，格式见 [docs/GAME-STANDARD.md](../docs/GAME-STANDARD.md) 第 3 节。

The faults found in the new Egret engine (current official pin `78a87ea3`, release 7.3.0; earlier notes retain their measured revisions) while making Imperial Arena, and suggestions, written as in
part 3 of [docs/GAME-STANDARD.md](../docs/GAME-STANDARD.md).

以下历史记录包含在引擎副本 `212972678e633b1f3667f345d0646b0fba907ee1` 上取得的证据。 The historical entries below include evidence collected with engine copy `212972678e633b1f3667f345d0646b0fba907ee1`.

### 1. `loadGltf3D` 不认 `EXT_texture_webp` · `loadGltf3D` does not take `EXT_texture_webp` — 未解决 / open
<!-- engine-note: {"id": "FiveRegiments#1", "status": "open", "topic": "gltf-webp-texture"} -->

- 现象：贴图压成 WebP 的模型会在 `extensionsRequired` 里写 `EXT_texture_webp`；`Gltf3D.js` 的 `SUPPORTED_EXTENSIONS` 里没有这一项，加载时报 `WORLD3D_GLTF_UNSUPPORTED: required extension EXT_texture_webp`，贴图也只从 `source` 或 `KHR_texture_basisu` 取。浏览器本身都能解 WebP，WebP 通常比同画质的 JPEG 小。 · What happens: a model with WebP textures lists `EXT_texture_webp` as required; the loader does not know it and refuses the file, and takes images only from `source` or `KHR_texture_basisu`, although every browser decodes WebP, usually smaller than JPEG at the same quality.
- 绕过办法：打包人物和物件时把贴图重新压成 JPEG（法线贴图质量 90 上下，其余 84–86），法线和颜色贴图按档位缩到 2048 / 1024 / 512。 · Workaround: the packing step re-encodes every texture as JPEG and resizes it per set.
- 建议：把 `EXT_texture_webp` 加进支持列表，取 `extensions.EXT_texture_webp.source` 作图源，交给已有的 `decodeImage`。 · Suggestion: accept it and take the image from `extensions.EXT_texture_webp.source`, decoded by the existing `decodeImage`.
- 状态：未解决。 · Status: open.

### 2. 粒子不给贴图时是方块 · Particles without a map are squares — 未解决 / open
<!-- engine-note: {"id": "FiveRegiments#2", "status": "open", "topic": "particles-without-map", "workaround": ["src/view/effects.mjs"]} -->

- 现象：`createParticleEmitter3D` 和 `createGpuParticles3D` 不传 `map` 时，每个粒子画成实心方块，火花、尘土、雪都像像素块。文档里没有提到要自备贴图。 · What happens: without a `map` every particle is a solid square, and nothing in the docs says a sprite is needed.
- 绕过办法：在小画布上画一张柔边圆点和一张花瓣，作为 `map` 传进去（`src/view/effects.mjs` 的 `spriteTexture`）。 · Workaround: a soft dot and a petal drawn on a small canvas, passed as `map`.
- 建议：没有 `map` 时默认用一张柔边圆点，或者在材质里按到中心的距离算出圆形衰减。 · Suggestion: default to a soft round sprite, or fade by distance from the centre in the material.
- 状态：未解决。 · Status: open.

### 3. 无头 Chromium 里 WebGPU 后端画不出 3D 画面 · The WebGPU backend draws no 3D scene in headless Chromium — 未解决 / open
<!-- engine-note: {"id": "FiveRegiments#3", "status": "open", "topic": "webgpu-headless-3d", "workaround": ["src/main.mjs"]} -->

- 现象：无头 Chromium 开着 WebGPU 的命令行开关时，`about:blank` 上 `requestAdapter()` 返回空，但 `createWorld3DApp({ backend: 'webgpu' })` 仍然成功、报告后端是 `webgpu`、帧数在涨，控制台没有错误，画布却是一片白，只有页面上的界面。原因没有查明，也没有在有显卡的机器上试过。 · What happens: with WebGPU switched on in headless Chromium, `requestAdapter()` gives nothing on a blank page, yet the app is created as `webgpu`, frames count up, no error is logged, and the canvas stays white.
- 绕过办法：默认用 WebGL2，地址加 `?backend=webgpu` 才用 WebGPU（`src/main.mjs`）。 · Workaround: WebGL2 by default, WebGPU only on request.
- 建议：`createWorld3DApp` 拿不到适配器或设备时明确失败（或回落到 WebGL2 并在 `app.backend` 里如实报告）；给一个"第一帧是否真的画出东西"的自检。 · Suggestion: fail plainly (or fall back and say so in `app.backend`) when no adapter or device is had, and offer a check that the first frame drew something.
- 状态：未解决。 · Status: open.

### 4. `retargetAnimationClip3D` 不处理朝向不同的骨架，也不能截段、去根转、镜像 · `retargetAnimationClip3D` takes no account of rigs facing different ways, and cannot cut, still the root or mirror — 未解决 / open
<!-- engine-note: {"id": "FiveRegiments#4", "status": "open", "topic": "animation-retarget-rigs", "workaround": ["tools/retarget.mjs", "src/view/motion.mjs"]} -->

- 现象：按代码，它把源骨骼相对静止姿势的世界空间旋转直接叠到目标骨骼的静止姿势上。动作捕捉的骨架面朝 +Z，生成的人物面朝 +X，这样腿往前迈会被套成往侧面迈。另外做循环动作还要截出一段帧、去掉根骨骼的转向和位移、做左右镜像，这些它都没有。 · What happens: it lays the source bone's world-space turn from rest onto the target's rest; with the capture facing +Z and the generated men facing +X, a step forward becomes a step sideways. Loops also need a frame range, a still root and mirroring, which it lacks.
- 绕过办法：离线写了 `tools/retarget.mjs`：先把两套骨架转到同一朝向，按每根骨骼静止时的指向对齐摆动，截段、去根转、可镜像，输出成每营一份紧凑的姿态数据，运行时由 `src/view/motion.mjs` 播放混合。 · Workaround: `tools/retarget.mjs` turns both rigs to one facing, aligns each bone by its rest direction, cuts, stills the root and mirrors, and writes compact pose data that `src/view/motion.mjs` plays.
- 建议：加一个 `facing`（或源、目标各自的前方向）选项，以及 `from` / `to`、`inPlace`、`mirror`（带左右骨骼名映射）。 · Suggestion: options for facing, a frame range, in-place and mirroring with a left/right name map.
- 状态：未解决。 · Status: open.

### 5. 引擎没有现成的两骨反向动力学 · No two-bone IK in the engine — 未解决 / open
<!-- engine-note: {"id": "FiveRegiments#5", "status": "open", "topic": "two-bone-ik", "workaround": ["src/view/rig.mjs", "src/view/figure.mjs"]} -->

- 现象：冷兵器游戏的出手、格挡、双手握持都要把手放到兵器上，引擎的动画只有按轨道播放和混合，没有反向动力学。 · What happens: every blow, guard and two-handed grip needs the hands placed on the weapon, and the engine plays and mixes clips but has no IK.
- 绕过办法：自己写了两骨 IK、肘部朝向和手腕扭转，算在模型根节点的空间里（`src/view/rig.mjs` 的 `reachArm`），姿态表在 `src/view/figure.mjs`。 · Workaround: our own two-bone IK with a pole and wrist roll (`reachArm` in `src/view/rig.mjs`).
- 建议：提供 `solveTwoBoneIK3D(root, mid, tip, target, pole)` 和"看向"约束，能在动画混合之后、蒙皮之前运行。 · Suggestion: a two-bone IK and a look-at constraint that run after mixing and before skinning.
- 状态：未解决。 · Status: open.

### 6. 移动 Apple WebKit 动态分辨率后画面不可见 · Mobile Apple WebKit loses the composited World3D surface after dynamic resizing — 未解决 / open
<!-- engine-note: {"id": "FiveRegiments#6", "status": "open", "topic": "world3d-webkit-dynamic-resize-presentation", "workaround": ["src/view/canvas-policy.mjs", "src/main.mjs"]} -->

- **现象 · What happens**：Windows Playwright WebKit 26.6 iPhone 15 Pro 配置下，渲染帧持续递增、draw calls 非零，自适应缩至 235×395 后却只呈现界面，3D 像素全部缺失。 · Renderer frames and draws advance yet the composited 3D pixels are absent at 235×395.
- **最小复现 · Reproduce**：在 393×659 CSS px 竖屏进入游戏首个场景，比较实际页面截图和引擎帧回执。 · Open the first world scene at 393×659 CSS px and compare its actual screenshot against the renderer receipt.
- **绕过 · Workaround**：仅移动 Apple WebKit 使用官方 `dynamicResolution:false`，固定 393×659 的 backing 后恢复 3D 画面。 · Disable dynamic resolution with its official option only on mobile Apple WebKit; stable dimensions restore the scene.
- **建议 · Proposal**：验证 canvas 背缓冲变化后的实际 WebKit 浏览器呈现，提供无需禁用动态分辨率的解决方式。 · Verify actual compositor output across backing-buffer changes and provide a fix without requiring dynamic resolution to be disabled.
- **状态 · Status**：游戏级兼容处理通过关键截图；可能增大像素渲染开销，未做真实 iPhone 性能和不同 Safari 版本的覆盖。 · Game workaround passes key screenshot checks, with potential pixel-rendering cost; physical iPhone and other Safari versions remain untested.

### 7. 指针锁定过渡与原生捕获 · Native capture during pointer-lock transition — 待独立复现 / open
<!-- engine-note: {"id":"FiveRegiments#7","status":"open","topic":"pointer-lock-capture-transition","workaround":["src/input.mjs"]} -->

- 现象：Windows Edge 实机首次进场时有一次 `BrowserPointerInput` 的 `setPointerCapture` 抛出 `InvalidStateError`，随后未建立锁定。另一轮记录到从前一页面点击继承的异步锁定请求在约 104ms 后完成，DOM 锁定状态与输入状态的发布有短暂错位；该轮未独立复现异常，不能据此确定引擎根因。 / One physical Windows Edge run raised InvalidStateError in BrowserPointerInput.setPointerCapture and failed to lock. Another run observed an asynchronous lock request from the previous menu gesture completing after about 104 ms, but did not independently reproduce the exception; the engine cause is not established.
- 游戏里的处理：进入及继续只准备锁定，明确的战场鼠标点击释放后用 `game.pointer.lock()` 请求，保留原有提示、拒绝时回退与失焦清理。修复后真实 Edge 进入、退出、继续均通过，原生 Chromium touch/pointer 回归通过。 / Arm the lock on entry or resume, request it only after an explicit canvas click completes. The existing hint, refusal path and input cleanup are preserved. The subsequent physical Edge route and browser input checks pass.
- 建议：为正在申请与实际锁定的生命周期加原生捕获协调测试，避免在锁定状态切换期间争用捕获；不要仅吞掉异常。 / Consider native capture arbitration coverage for pending and actual pointer-lock state; do not merely swallow exceptions.
- 状态：游戏侧已处理；引擎侧仍需独立稳定复现。 / Demo addressed; an engine-level independent reproduction remains open.

### 8. World3D 预热入口尚不覆盖内置场景与后处理通道 · World3D preparation does not yet expose built-in scene and post passes — API 建议 / open
<!-- engine-note: {"id":"FiveRegiments#8","status":"open","topic":"world3d-prepare-internal-passes","workaround":["src/view/title-programs.mjs","src/main.mjs"]} -->

- **现象 · What happens**：冷启动高画质时，实测 World3D 的同步 `getProgramParameter(program, gl.LINK_STATUS)` 查询开销明显。Windows 实机 Chrome for Testing 157、RTX 5090 Laptop GPU（ANGLE D3D11）、WebGL2、高画质，使用同一台机器和同一校场卷首，两轮本地冷启动对照中，优化前累计 **1640.0 / 1654.2 ms**，现有正式预热 API 接入后累计 **181.8 / 142.8 ms**；单次最大值从 **255.0 / 252.9 ms** 降至 **69.0 / 49.0 ms**。这些是经过记录调用的主线程耗时而非 GPU 执行时长，不能把剩余时间全部归因于某一内置通道。 / On the same Windows hardware and title scene, two cold local runs using Chrome for Testing 157, RTX 5090 Laptop GPU (ANGLE D3D11), WebGL2 and high quality recorded aggregate synchronous LINK_STATUS query CPU time of 1640.0 and 1654.2 ms before preparation, versus 181.8 and 142.8 ms after it. Largest queries fell from 255.0 and 252.9 ms to 69.0 and 49.0 ms. These instrumented CPU call times are not GPU execution times; they do not establish that all residual costs come from a particular built-in pass.
- **最小复现 · Reproduce**：分别用优化前的版本与当前版本，从新浏览器配置、空缓存进入同一静态服务的 `FiveRegiments/?quality=high&seed=3&lang=zh&startup-profile=1`。对照时均使用约 40 ms 延迟、100 Mbps 下载规格；在首次导航前开启追踪，单独累计首屏就绪前 World3D WebGL2 的 `getProgramParameter`（只统计 LINK_STATUS），再记录标题首次可操作与点入对决的时间。当前版的 `window.egretGame.startupTrace` 另记录资源下载、场景构建与预热各段。 / Use fresh browser contexts and empty caches, serve both revisions, open the same URL at the matched network profile, instrument the World3D context's LINK_STATUS queries before navigation, and record title readiness plus entry into a duel. The opt-in startupTrace records the separate asset, stage-build and preparation phases in this version.
- **游戏里的处理 · Demo handling**：`src/view/title-programs.mjs` 枚举真实可见场景对象的 mesh/material 及实际通道，`src/main.mjs` 使用相同正式 `renderer.preparePrograms`（含自动实例化参数）异步预热，保留原有场景和画质。该入口当前以 mesh/material 为请求对象，skybox 和引擎内部后处理着色程序不由游戏的请求同样覆盖，可能仍在首次使用时准备。 / The game prepares actual visible mesh/material variants through the public renderer API, including automatic instancing, without changing the scene or quality. The current request interface is mesh/material based; the skybox and engine-internal post-processing programs are not addressed by the same requests and may still prepare on first use.
- **建议 · Proposal**：提供针对实际 scene、画质档位和启用通道的可选准备入口（尤其 skybox 与内置 post），沿用受控异步链接和完成诊断，便于游戏在已有依赖加载阶段预热，且不强制所有项目启用。 / Provide optional preparation for the actual scene, active quality preset and internal passes, particularly skybox and built-in post-processing, with the same asynchronous linking and completion diagnostics. Keep the feature opt-in.
- **状态 · Status**：公开预热入口已改善 PC 首屏同步等待，内置通道 API 建议仍未解决；本条的上述同条件性能对照尚未在 Fold7、Safari 或其他设备重做，不将桌面结果外推。 / The public preparation path improved PC synchronization costs. The built-in-pass API request remains open; these matched measurements have not yet been repeated on Fold7, Safari or other devices.

### 9. 移动端 glTF accessor 同步复制耗时 · Mobile synchronous glTF accessor copying — 已在 #587 解决（本路线验证） / resolved
<!-- engine-note: {"id":"FiveRegiments#9","status":"resolved","topic":"world3d-gltf-accessor-copy-cost"} -->

- **现象 · What happens**：实体 Galaxy Z Fold7 SM-F966U1、Android Chrome 158、Adreno 830、WebGL2 高画质，原生选营、出阵正常操作。完整 Chrome 短追踪中一次进入首场的 pointerup 长动画任务 97.8 ms，listener 93.7 ms；CPU 采样 523 次中 289 次在引擎 glTF `copyElements`，相关 accessor/bufferView/geometry 亦出现。实际调用链位于该版本 `Gltf3D.js` 的 accessor 读取；采样次数不等同精确独占耗时，未将该问题归因为所有长帧。 / An actual Fold7 trace records a 97.8 ms long-animation task at normal entry, with a 93.7 ms listener and 289 of 523 CPU samples in the engine's accessor copy routine. Sample counts are not exclusive CPU elapsed time and do not explain every long frame.
- **最小复现 · Reproduce**：使用正式副本 21297267，`FiveRegiments/?quality=high&seed=3&lang=zh&frame-profile=1`，从标题选择角色后进入首场，追踪点出阵前至早期游玩，记录原生 Play 与 World3D 帧诊断，并记录 Chrome 采样的 glTF accessor 栈。测试时不要截屏或修改游戏状态；另跑无探针路线。 / Open the actual game at that engine pin and follow normal character selection/entry, trace before the input through early play, inspect the loader stack, then run an uninstrumented control.
- **游戏里 · Demo handling**：`src/view/frame-profile.mjs` 与 `src/main.mjs` 使用官方 `play3dAttached` 两条 `onFrameTiming` 有界观察通道，仅诊断参数开启，不改变播放、资源解析及规则。保留诊断；已增加仅首战真实模型的逐任务解析启动队列，下载和异步图片仍可并行，不在标题提前阻塞或降画质。 / The optional bounded official Play and World3D timing lanes collect evidence only; the game separately schedules actual character decode starts in independent tasks without delaying the first interaction or lowering quality.
- **建议 · Proposal**：单独验证 tightly-packed、对齐且非 sparse 的 accessor 是否可以批量复制既有数据，继续保留范围、预算、独立缓冲与原通用读取路径。用同一 GLB 真机对照入口任务、解码结果和峰值内存；如仍超预算，考虑协作式分段解析。 / Evaluate a validated bulk-copy fast path for aligned tightly packed non-sparse accessors, retain independent buffers and the generic path, and compare actual-device decoder output, task duration and peak memory. Consider budgeted parsing only if still necessary.
- **历史验证 · Previous candidate results**：候选引擎 `f4fbe43e` 已通过真实资源 A/B/A 和 Fold7 对照：同 8 模型 CPU 解码中位数之和 136.76–142.11→91.79 ms；首次 pointerup 回调 91.313→57.889 ms、LoAF 阻塞 44.3→11.4 ms。所有被测输出指纹一致。完整入口耗时约 1.05 s 不变，独立图形服务和排程长帧仍存在。[引擎 PR #587](https://github.com/cnedwin/Egret_rebuild/pull/587) 已提交；正式 main 集成尚待完成；最新集成候选额外在游戏侧将 70.549 ms 的合并任务切分为 47.151 和 26.096 ms，输入回调 70.352→6.796 ms，HUD 前 >50 ms 主线程任务 1→0。正式游戏副本使用已合并的 main 7643ea20，不包含 #587；队列独立实测 pointerup 14.058 ms、两个解析 task 52.195/34.025 ms，仍有一个单模型超50ms，待引擎合入再同步。峰值内存未单独测量。 / Candidate f4fbe43e reduces measured packed-accessor CPU work with unchanged tested decoded output. The official release uses main 7643ea20 without the candidate. The independent game queue removes the combined loader task from input dispatch, but a single 52.195 ms decode remains; engine PR #587 is pending. This does not resolve the independent browser/GPU-service gaps or prove lower end-to-end latency or peak memory.


- **正式修复验证 · Official fix verification（2026-11-29）**：引擎 [#587](https://github.com/cnedwin/Egret_rebuild/pull/587) 已合入 main `13170e3a`，官方生成副本的 GLB 加载器与构建产物一致，包含经过范围/对齐/预算检查的批量复制路径。游戏保留独立的浏览器任务队列，避免多个模型挤在同一输入任务。实体 Fold7 高画质同路线新追踪：前一正式版单 GLB 外层任务 52.195/34.025 ms，新版 39.737/26.760 ms，HUD 前 >50 ms 主线程任务 1→0；pointerup 14.058→16.285 ms，均无 decoder 采样，单次设备样本不宣称总加载更快。引擎访问器复制优化在该复现路线验证完成；其它浏览器图形服务/合成、资源上传长帧仍按 #10 保留，不宣称所有资产/设备都低于 50 ms。 / Engine #587 merged into official main 13170e3a; official vendoring verified. One real matched Fold7 route measures the independent decoder tasks at 39.737 and 26.760 ms (prior official queue 52.195 and 34.025), no >50 ms outer main task before HUD. Input dispatch remains free of decoder samples. Separate renderer/browser service gaps remain open; the game keeps independent load scheduling.

### 10. 首战独立图形服务与调度长间隔 · Independent entry graphics-service and scheduling gaps — 未解决 / open
<!-- engine-note: {"id":"FiveRegiments#10","status":"open","topic":"world3d-entry-graphics-service-gap","workaround":["src/view/frame-profile.mjs","src/main.mjs"]} -->

- **现象 · What happens**：Fold7 实际高画质 WebGL2 同路线中，已确认 GLB 同步解析分成 47.151/26.096 ms 的任务，HUD 前不再出现 >50 ms 的 renderer-main 外层 task。但另一次入场 rAF 间隔 182.3 ms（LoAF 194.2 ms，blocking 0），由多个短任务组成的 renderer-main 总计 52.17 ms，CrGpuMain 内有 47.23/35.0 ms 的 WebGL 服务段。另一次早期 116.1 ms 间隔亦有短 Play/World3D CPU 阶段与较长服务段。 / Even after the decoder task separation, independent large frame intervals coincide with graphics-service and scheduling work; submission CPU timings are not GPU completion or presentation times.
- **最小复现 · Reproduce**：同一实体 Fold7、Chrome 158、Adreno 830，正常高画质 873×325 CSS，`?quality=high&seed=3&lang=zh&frame-profile=1` 标题选营、进首场，追踪点击至前四秒，按实际帧时间对齐 Play、World3D、浏览器主线程与图形服务各 lane；另跑无追踪路线。 / Trace the normal entry and first four seconds on the actual hardware with the bounded official timing lanes; compare matched uninstrumented runs.
- **游戏里 · Demo handling**：保留模型、画质、既有玩法及可选有界帧诊断，不用减质或推迟实战掩盖间隔；只单独优化已证实的加载器和模型解码批次（#9）。 / No quality or content reduction. The separate validated accessor and entry-decode fixes are tracked in #9.
- **建议 · Proposal**：引擎及浏览器诊断进一步关联提交/背压、资源上传与实际呈现，不将同步 CPU、GPU 服务和 GPU 硬件执行相加；在同一场景和稳定热状态多次复测。 / Correlate submission, backpressure, resource upload and observable presentation, and distinguish graphics-service CPU from GPU hardware completion; repeat matched physical runs.
- **状态 · Status**：有真实相关性证据，尚未证实引擎自身缺陷或单一根因。 / Observed association; no isolated engine defect or sole cause established.

- **后续实机证据 · Follow-up evidence**：PR #328 后真实 Fold7（411×813，high，WebGL2 3D、WebGPU UI）同一 seed=3 正常首战两次独立复现 82.9 ms rAF 间隔（游戏时间约 1.67s）。完整 trace 使用用户时间标记对齐浏览器与两条正式引擎 CPU 通道；相同显示帧的 Viz swap request→ACK 83.183 ms，明确出现 DRAW_THROTTLED，随后 BeginFrame 恢复。前一个 Play callback 为 backpressure（pending 2，update 2.5 ms，render 0）；下一个 callback 11.3 ms（update 7.1、render 4.1），重叠 World3D CPU 5.7 ms，不相加。该窗口 renderer CPU 453/557 idle 样本、无观察到 decoder 栈，LoAF blocking 0；同一 renderer PID 的 GPU 服务任务在 96.9 ms 实际回调间隔内约 80.397 ms（WebGL 74.049 ms / WebGPU 6.348 ms），其中同一个 WebGL handler 三段连续 flush 18.262 / 22.517 / 38.739 ms。不是 GPU 硬件执行时间，也没有识别具体慢的 GL 命令。另一个减动效开场仍为 82.9 ms，其独立 trace 有附近 91.186 ms swap ACK 延迟及 DRAW_THROTTLED；后续暂停超时，不作为完整通过。 / Exact display-frame and renderer ownership correlation strengthens the compositor pacing evidence; do not infer a particular draw, shader, driver or isolated engine defect. See QUALITY for raw measurement scope and limits.
- **对照 · Controls**：同一页面两次正常入场，WebGL2 观察四秒 max 82.9 / 65.9 ms，WebGPU 33.2 / 16.7 ms；如从首次活跃帧算起仍有 99.4 / 232.2 / 132.6 / 165.8 ms 的间隔，热状态 0→1/1→1，已记录资源准备不与 pace 窗口重叠。不能认定暖机、切后端或改资源可全面消除长帧。 / The backend comparison is diagnostic only, not a release backend switch. No rules or quality changes.
- **进一步建议 · Next capability request**：请在 play3dAttached 公开可选的统一帧观测 ID，把 World3D CPU pass/提交、2D host admission/backpressure、资源上传、可选非阻塞硬件 timer query（含 disjoint/不支持标志）与可获得的浏览器呈现时间戳关联；各 lane 独立报告，避免合计重叠时间。若没有浏览器 ACK/呈现 API，明确标记不可观测。验证 2D on-demand 保留/背压期间 3D 不被错误暂停，提供不会改变画质、规则或逻辑的共同队列观测和最小实测例。 / Request correlated identifiers across the attached World3D/UI submission and diagnostic lanes, asynchronously reported GPU timings where supported, plus explicit unavailable status for compositor data. Preserve native on-demand UI and 3D continuity; do not blindly suppress a world frame based on UI admission.

### 11. 浏览器迟到触点会关闭整套输入 · A delayed browser sample retires the pointer surface — 已在游戏侧绕过 / worked around
<!-- engine-note: {"id":"FiveRegiments#11","status":"worked-around","topic":"browser-pointer-delivery-order","workaround":["src/pointer-timeline.mjs","tools/bundle.mjs"]} -->

- 复现现象。在引擎 `2bc1c8a3` 的浏览器入口，按住摇杆并交付一个较新的移动采样，再投递一条同触点的旧移动。iPhone 15 Pro Max 的 Safari 与桌面 Chromium 均进入 `POINTER_INPUT_SAMPLE`，随即取消活动触点并关闭输入。测试主动延迟了一条采样，具体用户事件的字段未知。
- 绕过方法。只在本游戏打包时接入时间排序。每条手势各自判断过期移动，另一指的有效输入按原顺序到达，提交时间不回退。旧抬手仍释放手势并沿用最后有效位置。引擎副本、原生触点 ID、坐标缩放、捕获、取消和运行时校验保持不变。引擎浏览器适配文件哈希发生变化时，构建会要求复核并移除已无必要的兼容层。
- 上游建议 · Upstream recommendation. Handle out-of-order DOM delivery per session in BrowserPointerInput before calling the strict router. Keep the router contract for direct callers. Reproduce with `node test/late-touch-accept.mjs` and test reused signed IDs, independent fingers, equal times and delayed release in `test/pointer-timeline.test.mjs`.
- 7.3.0 状态 · 7.3.0 status. 白鹭 7.3.0 的浏览器适配器使用自己的单调事件时钟，被拒的采样不再关闭输入（更新日志 `pointer-input-refusals`）。`tools/bundle.mjs` 认出 7.3.0 的适配器后原样打包，不再接入时间排序。升级后复跑 `node test/late-touch-accept.mjs`，并在真机确认摇杆不回跳，再把本条改为已解决。Egret 7.3.0 keeps its own monotonic event clock and a refused sample no longer retires the surface (`pointer-input-refusals`). `tools/bundle.mjs` packs the 7.3.0 adapter unchanged. After the upgrade, rerun `node test/late-touch-accept.mjs` and confirm on a phone that the stick does not jump back before marking this item resolved.
