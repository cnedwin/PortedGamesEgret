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

**现象与复现 · What happens**　透明 World3DOverlay，960 × 540，expand、on-demand、hardware 采样。设置 pixelRatio 为 2。选择黄昏海峡截击，交替触控两舷，按画布分别记录整屏分配和检查。用相同路线和 1.5 倍重试。On the same device start the standard intercept and alternate batteries. Record target allocation and checks by canvas at 2× and 1.5×. See [results](QUALITY.md).

**本作处理 · Mitigation**　手机主指针为粗指针且屏幕短边小于 600 CSS px 时，将 2D 倍率上限设为 1.5。[启动](src/main.mjs)保持 3D 画质、物理与输入不变。Cap the overlay at 1.5 on narrow coarse-pointer phones. The 3D pass, simulation and input are unchanged.

**建议 · Request**　公开目标池的逐出原因和复用次数。两个原尺寸 RGBA8 目标约 28.84 MiB，接近共享空闲池 32 MiB 上限。尚未证明发生了逐出。建议支持按视口变化限制叠加层的像素预算。Expose reuse counts and eviction reasons. Two original RGBA8 surfaces total about 28.84 MiB against a 32 MiB idle budget. Eviction remains a hypothesis. A viewport-aware pixel budget would help.


### 4. Running counters compact static label pages · 动态读数牵动整页文字 — 未解决，游戏已规避 / open, mitigated
<!-- engine-note: {"id":"Tidewake#4","status":"open","topic":"burst-atlas-compaction","workaround":["src/helm-readings.mjs","src/ink.mjs","src/main.mjs"]} -->

**现象与复现 · What happens**　打开黄昏海峡，选第三个炮位方案，出航后切换领航。记录 `getLabelStatus()` 和叠加层每次纹理分配。旧版在 16 页时合并仍在使用的标签。Fold7 捕获一张 1002×1005 的图集，包含 54 个文字位图。Open the strait, select station 3, sail and toggle the pilot. At 16 pages the old path packed 54 label images onto one page. Large uploads and synchronous error checks can coincide.

**本作处理 · Mitigation**　[驾驶读数](src/helm-readings.mjs)用一张字形页复用网格，变化的长句另用普通文字，固定按钮分批准备，关闭面板时释放闲置文字页。Use BitmapText for changing numbers, individual labels for mixed telemetry and atlas labels for stable captions.

**建议 · Request**　公开重排原因、预计字节和排队耗时，允许跨帧压实活页，保留错误检查。Expose the compaction trigger, bytes and queue time. Schedule copying and upload across frames without dropping error checks.

### 5. Decoding for World3D warms a 2D texture · 读取三维贴图触发二维预上传 — 未解决，游戏已规避 / open, mitigated
<!-- engine-note: {"id":"Tidewake#5","status":"open","topic":"decode-without-overlay-upload","workaround":["src/portrait-pixels.mjs","src/portrait-worker.mjs","src/ink.mjs"]} -->

**现象与复现 · What happens**　从叠加层调用 `game.loadTexture` 读角色图，复制像素给 World3D 后立即释放。监测到二维画布仍在准备原图。Acquire a texture for CPU pixels only and release the lease. The overlay can already have queued an ahead upload.

**本作处理 · Mitigation**　[后台解码](src/portrait-worker.mjs)把像素交给三维材质，结算肖像保留原图边缘，按需交给 `textureFromPixels`。不支持后台解码时仍用原加载器。Transfer full RGBA to the character material. Lease only visible crew tiles with the original gutter. Fall back to the standard texture loader.

**建议 · Request**　支持只解码图片或按资源关闭提前上传，保留尺寸约束、取消与资源预算。Offer a decode-only image lease or per-resource opt-out from ahead uploads, retaining bounds, cancellation and budgeting.
