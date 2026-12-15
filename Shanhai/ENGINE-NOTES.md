# 引擎笔记 · Engine notes

### 1. 雨幕前插入一层闪光会让后续静态界面连续重绘 · Inserting a flash before moving rain can invalidate static HUD draws — 未解决 / open
<!-- engine-note: {"id": "Shanhai#1", "status": "open", "topic": "shared-2d-retention-shift", "workaround": ["src/effects.mjs", "src/main.mjs"]} -->

- **现象 · What happens**　在白鹭 `50429a74` 上，先画一层短暂的受击闪光，再画 38 条移动雨线和一组位置固定的界面图形。闪光显隐会改变后续命令序号。iPhone 15 Pro Max 上，夔战长帧中 2D 提交耗时约 90 ms，3D 提交约 1 ms。替换为位图后仍能复现。独立测试在 38 条移动指令后加入 60 条固定指令，单帧闪光让这 60 条指令连续三帧未命中缓存。

  On Egret `50429a74`, draw a short damage flash followed by 38 moving raindrops and a stationary HUD. Toggling the flash shifts subsequent ordinals. Long frames in the iPhone 15 Pro Max temple fight spent about 90 ms in 2D submission and 1 ms in 3D submission. A bitmap flash also triggered it. In a separate retention test, a one-frame insertion before 38 moving draws caused all 60 stationary draws after them to miss for three frames.

- **游戏里 · In the game**　用白鹭 `createScreenLayer3D` 绘制闪光与濒危提示，给 2D 层保留稳定的绘制顺序。`?verify=1` 下用两套 `onFrameTiming` 记录提交耗时。见 [QUALITY.md](QUALITY.md)。

  The game uses `createScreenLayer3D` for impact and low-health tints, keeping the 2D drawing order stable. With `?verify=1`, both renderers report submission timings through `onFrameTiming`. See [QUALITY.md](QUALITY.md).

- **建议 · Suggestion**　为 `SharedPreparationRetention2D` 增加这组回归用例。连续失配后可在固定间隔有限地重试邻位匹配，评估命中率和全动态场景的成本。

  Add this insertion case to the `SharedPreparationRetention2D` regression suite. Consider a bounded periodic search for nearby matches after a run of misses and compare the cost on fully animated scenes.

- **状态 · Status**　游戏已绕过，引擎侧待评估。The game has a workaround. Engine review remains open.

### 2. Meshopt 顶点解码改写 Node Buffer 输入 · Meshopt vertex decoding mutates a Node Buffer — 未解决 / open
<!-- engine-note: {"id": "Shanhai#2", "status": "open", "topic": "meshopt-buffer-slice", "workaround": ["tools/compact-hero.mjs", "test/hero-compact.test.mjs"]} -->

- **现象 · What happens**　在白鹭 `50429a74` 上，从 Node 读取的 `Buffer` 交给 `decodeMeshopt3D` 后，第一次解码修改了末尾的预测值。以下单顶点示例第二次返回 `[2,0,0,0]`。使用浏览器原生 `Uint8Array` 时，两次均为 `[1,0,0,0]`。

  On Egret `50429a74`, the first decode overwrites the predictor in a Node `Buffer`. Decoding the same four-byte vertex a second time returns `[2,0,0,0]`. A plain `Uint8Array` yields `[1,0,0,0]` twice.

  ```js
  import './vendor/node-register.mjs';
  const {decodeMeshopt3D}=await import('@egret/engine/world3d');
  const source=Buffer.from([0xa0,1,0x80,0,0,0,0,0,0,...new Uint8Array(32)]);
  for(let i=0;i<2;i++)console.log([...decodeMeshopt3D(source,1,4,'ATTRIBUTES')]);
  ```

- **游戏里 · In the game**　武卒压缩工具用 `Uint8Array` 视图传入二进制数据。回归测试检查完整原件的 SHA-256，并确认解码后压缩数据未变。

  The packing tool passes a plain `Uint8Array` view. The regression test checks the restored GLB digest and verifies that decoding preserves the input.

- **建议 · Suggestion**　`decodeVertices` 中 `Buffer.slice` 共享底层数据。建议用 `Uint8Array.from(source.subarray(end-stride,end))` 单独复制预测值，并增加重复解码测试。

  In `decodeVertices`, `Buffer.slice` aliases the input. Copy the predictor with `Uint8Array.from(source.subarray(end-stride,end))` and test repeated decoding.

- **状态 · Status**　打包工具已绕过，引擎侧待修。The packaging workaround is in place. The engine issue remains open.

### 3. 长时间战斗中频繁换字会保留已释放的对象 · Atlas label churn retains released objects — 未解决 / open
<!-- engine-note: {"id": "Shanhai#3", "status": "open", "topic": "atlas-label-scope-retention", "workaround": ["src/ui/numbers.mjs", "src/ui/hud.mjs", "test/numbers.test.mjs", "test/continuity.mjs"]} -->

- **现象 · What happens**　在白鹭 `50429a74` 上，`createAtlasLabel` 换图和图页重排时将纹理租约与位图登记到传入的 Scope。替换旧内容会释放资源，但 Scope 仍持有已清理的包装对象。独立 Node 实验使用引擎真实的 Scope、租约和位图，模拟光栅器与时钟。80 个标签合计换字 1,500 次，标签全部移除后仍能访问 9,020 个已释放的租约和 1,580 个位图对象，释放 Scope 后归零。此实验不代表 GPU 纹理仍被占用。

  When an atlas label changes or its page is repacked, the owner scope retains the released leases and bitmaps. A Node fixture with a synthetic rasterizer and clock changed 80 labels 1,500 times in total. After disposing the labels, 9,020 released leases and 1,580 bitmap wrappers stayed reachable until scope disposal. This counts wrappers only.

- **游戏里 · In the game**　伤害、战意、气血和计时通过 `createGlyphFont` 与 `createBitmapText` 共用字形页。小地图房间图形也独立复用，避免每次揭开迷雾都缓存整套操作区的几何。单独拆分小地图后，十章结算回收后的脚本堆峰值为 85.7 MB，再复用数字字形后为 34.0 MB。详见 [QUALITY.md](QUALITY.md)。

  Reuse one digit page and fixed bitmap text slots. Cache room symbols separately from the rest of the HUD. Peak JS heap after per-chapter garbage collection dropped from 85.7 MB with the minimap change alone to 34.0 MB with both changes.

- **建议 · Suggestion**　引擎侧可试验每个标签使用固定的清理入口管理当前图页与位图，换页完成即释放旧引用。验证换页取消、过期异步结果及 Scope 提前关闭时的释放顺序。现有副本保持原样。

  Test an owner registration per label that only retains the current resources. Exercise cancelled repacks, stale completions and early disposal of the parent scope.
