# 引擎记录 · Tidewake

前两项问题在共享引擎提交 `ebe0a1984fa517f1a98365ffd75a57297c5d5c45` 的 CPU 几何路径上复现。游戏保留网格生成及回归检查，未改写引擎副本。

### 1. Geometry3D accepts non-finite attributes · 属性非有限值 — 未解决 / open
<!-- engine-note: {"id":"Tidewake#1","status":"open","topic":"world3d-finite-attributes","workaround":["test/figures.test.mjs"]} -->

**现象**　用四顶点平面和索引 `[0,1,2,0,2,3]`，把顶点 1 的 x 设为 NaN。引擎接受几何体，0、1、2 的法线出现 NaN，局部包围盒仍可能全部有限。单独把顶点 1 的 u 设为 NaN 时，显式计算切线也会传播 NaN。

**建议**　在开发期报告属性名和顶点编号。

**本作处理**　避免无效发梢计算，并在测试中遍历成品网格。

### 2. computeNormals accepts a partial triangle · 三角形索引不完整 — 未解决 / open
<!-- engine-note: {"id":"Tidewake#2","status":"open","topic":"world3d-incomplete-triangles","workaround":["test/figures.test.mjs"]} -->

**现象**　在完整平面顶点上使用 `[0,1,2,0]` 作为索引，自动计算法线会处理末尾的孤立索引，使顶点 0 的法线变为 NaN。

**建议**　在按三角形求法线前验证索引个数。

**本作处理**　角色网格已检测索引完整性，当前未在角色数据里触发此项。

### 3. Oversampled overlay reallocates full targets on a short screen · 矮屏叠加层重复分配整屏目标 — 待定位 / open
<!-- engine-note: {"id":"Tidewake#3","status":"open","topic":"world3d-overlay-target-reuse","workaround":["src/main.mjs"]} -->

**现象 · Observation**　Fold7 外屏横向 873 × 269，2D 目标为 3500 × 1080。海峡前 20 秒的对照中，2D 完整性检查 9 次，最长 56.9 ms。5 次超过 50 ms 的实际回调间隔都与检查重叠。独立定位轮记录 12 次，3D 为 0。调用链为 `SharedGLHost.drawRecord → workingAttachment → attachment → checkFramebufferStatus`。

At 2×, the overlay checked framebuffer completeness nine times in a 20 s run, up to 56.9 ms. All five long callback intervals overlapped checks. The independent discovery run saw twelve checks on the overlay and none in 3D.

**复现 · Reproduce**　透明 World3DOverlay，960 × 540，expand、on-demand、hardware 采样。设置 pixelRatio 为 2。选择黄昏海峡截击，交替触控两舷，按画布分别记录整屏分配和检查。用相同路线和 1.5 倍重试。On the same device start the standard intercept and alternate batteries. Record target allocation and checks by canvas at 2× and 1.5×. See [results](QUALITY.md).

**本作处理 · Mitigation**　手机主指针为粗指针且屏幕短边小于 600 CSS px 时，将 2D 倍率上限设为 1.5。[启动](src/main.mjs)保持 3D 画质、物理与输入不变。Cap the overlay at 1.5 on narrow coarse-pointer phones. The 3D pass, simulation and input are unchanged.

**建议 · Request**　公开目标池的逐出原因和复用次数。两个原尺寸 RGBA8 目标约 28.84 MiB，接近共享空闲池 32 MiB 上限。尚未证明发生了逐出。建议支持按视口变化限制叠加层的像素预算。Expose reuse counts and eviction reasons. Two original RGBA8 surfaces total about 28.84 MiB against a 32 MiB idle budget. Eviction remains a hypothesis. A viewport-aware pixel budget would help.
