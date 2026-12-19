# 引擎笔记 · Engine notes

开发《钢铁狂潮：重装战区 · Ironclad Blitz》时记录的新白鹭引擎（提交 `bf18c6c9b9b22cc5eebf40cf86c96a97e4b4b9d8`）接口细节与建议，格式遵循 [docs/GAME-STANDARD.md](../docs/GAME-STANDARD.md) 第 3 节。

Interface notes and suggestions recorded while building Ironclad Blitz on Egret Rebuild (commit `bf18c6c9b9b22cc5eebf40cf86c96a97e4b4b9d8`), formatted per part 3 of [docs/GAME-STANDARD.md](../docs/GAME-STANDARD.md).

### 1. `save.update` 返回布尔值 · `save.update` returns a boolean — 已写入文档 / documented
<!-- engine-note: {"id": "IroncladBlitz#1", "status": "documented", "topic": "save-update-return", "workaround": ["src/main.mjs", "src/screens.mjs"]} -->

- **现象 · What happens**：`createSaveStore` 的 `update(change)` 在浏览器存储拒绝写入或数据未通过 `validate` 时返回布尔值 `false`，成功返回 `true`，不返回结果对象；若误写为 `result.ok === false` 将无法察觉写入失败。`createSaveStore().update(change)` returns `false` when storage refuses writes or validation fails, and `true` otherwise — never an object; checking `result.ok === false` misses refused writes.
- **绕过办法 · Workaround**：直接判断布尔返回值，返回 `false` 时在标题或结算界面提示「当前浏览器限制本地存储，进度仅在本次会话保留」（`src/main.mjs` 与 `src/screens.mjs`）。Check the boolean directly and surface a non-blocking session-only storage notice when it returns `false` (`src/main.mjs`, `src/screens.mjs`).
- **建议 · Suggestion**：引擎注释与类型声明已标明布尔返回值；后续可在 `SaveStore` 类型上提供语义化类型别名 `SaveWriteSucceeded = boolean`。The comments already state this; a named type alias such as `SaveWriteSucceeded = boolean` would make it immediately clear in IDE hovers.
- **状态 · Status**：已写入文档 / documented。

### 2. 多格水渠逐块调用默认 `createWater3D` 会重复分配高密网格与平面反射目标 · Per-tile `createWater3D` defaults allocate 96×96 grids and 512px reflection targets per tile — 已写入文档 / documented
<!-- engine-note: {"id": "IroncladBlitz#2", "status": "documented", "topic": "water3d-tile-defaults", "workaround": ["src/view/arena3d.mjs"]} -->

- **现象 · What happens**：`createWater3D(options)` 默认针对整片大湖泊配置 `segments: 96`（每块约 18,432 个三角形）以及 `reflectionSize: 512`（每块独立创建一个 `PlanarReflection3D` 渲染目标）。在网格化战术战场中若按 2m×2m 水渠格子逐格直接调用默认参数，10 格水渠就会生成 18 万水面三角形与 10 份反射纹理，拖慢软件渲染帧率。`createWater3D` defaults to `segments: 96` (~18k triangles) and `reflectionSize: 512` (an owned `PlanarReflection3D` render target) for large open lakes; calling it with defaults once per 2m × 2m canal tile multiplies meshes and render targets across every water cell.
- **绕过办法 · Workaround**：在 `src/view/arena3d.mjs` 中为每个 2m×2m 水渠地块显式传入 `{ width: 2, depth: 2, segments: 10, reflectionSize: 0, amplitude: 0.025, wavelength: 1.8 }`，既保留了实时顶点波浪法线与高光反射，又将单格水面控制在 200 个三角形且零额外反射渲染目标。Pass `segments: 10, reflectionSize: 0` on 2m × 2m canal tiles in `src/view/arena3d.mjs`, keeping animated wave normals and specular highlights at 200 triangles and zero extra render targets per cell.
- **建议 · Suggestion**：在 `Water3D` 指南卡片中补充小尺寸地块或棋盘河网的推荐参数（或让默认 `segments` 按 `width`/`depth` 自动缩放上限）。Document small-tile canal settings in the `Water3D` guide card, or scale the default `segments` ceiling down when `width` and `depth` are small.
- **状态 · Status**：已写入文档 / documented。
