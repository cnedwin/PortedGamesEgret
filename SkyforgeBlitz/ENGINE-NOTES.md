# 引擎笔记 · Engine notes

开发《天穹轰炸：奥术铁砧》（基于白鹭引擎提交 `bf18c6c9b9b22cc5eebf40cf86c96a97e4b4b9d8`）过程中记录的引擎接口注意点与建议，格式遵循 [docs/GAME-STANDARD.md](../docs/GAME-STANDARD.md) 第 3 节。

The engine interface notes and suggestions recorded while building *Skyforge Blitz* on Egret commit `bf18c6c9b9b22cc5eebf40cf86c96a97e4b4b9d8`, written as in part 3 of [docs/GAME-STANDARD.md](../docs/GAME-STANDARD.md).

### 1. `Light3D` 颜色属性为线性浮点数组而非十六进制 setter · `Light3D` color fields are `Float32Array` buffers rather than hex setters — 已写入文档 / documented
<!-- engine-note: {"id": "SkyforgeBlitz#1", "status": "documented", "topic": "world3d-light-color-buffer", "workaround": ["src/view/world-view.mjs", "src/view/vfx-particles.mjs"]} -->

- 现象：`Light3D.color` 与 `Light3D.groundColor` 是 `Float32Array(3)` 线性 RGB 缓冲；在运行时切换关卡主题或复用动态点光源池时，若直接写 `light.color = 0xfff1d2`，会把浮点数组覆盖成普通数字而不会报错，导致着色器读取 `color[0..2]` 为空、整座 3D 场景变成纯黑剪影。此外 `createHemisphereLight3D` 的天空色选项名为 `color` 而非 `skyColor`，平行光需调用 `lookAt(x, y, z)` 传入三个独立标量坐标以指向受光中心。 · What happens: `Light3D.color` and `Light3D.groundColor` are `Float32Array(3)` linear RGB buffers; assigning a hex number such as `light.color = 0xfff1d2` at runtime silently replaces the typed array with a number, leaving `color[0..2]` undefined and turning lit 3D meshes black. Likewise `createHemisphereLight3D` takes `color` (not `skyColor`), and `Object3D.lookAt(x, y, z)` expects three scalar numbers rather than a 3-tuple array.
- 绕过办法：所有光源与材质动态改色统一调用 `@egret/engine/world3d` 导出的 `setColor3D(light.color, hex)`，平行光定位后显式执行 `sunLight.lookAt(0, 1, 0)`（见 `src/view/world-view.mjs` 与 `src/view/vfx-particles.mjs`）。 · Workaround: mutate light and material colors in place through `setColor3D(light.color, hex)` from `@egret/engine/world3d`, and orient directional lights with three scalar coordinates via `sunLight.lookAt(0, 1, 0)`.
- 建议：在 `Light3D` 上为 `color` 和 `groundColor` 增加 setter（内部委托 `setColor3D`）或在传入非数组赋值时抛出 `WORLD3D_INPUT_INVALID`，并在 `createHemisphereLight3D` 的指南卡片中注明 `color` / `groundColor` 字段名。 · Suggestion: guard `Light3D.color` / `groundColor` with a setter delegating to `setColor3D` (or throw `WORLD3D_INPUT_INVALID`), and highlight `color` + `groundColor` in the `world3d` lighting guide card.
- 状态：已写入文档（`Light3D.d.ts` 与 `Material3D.d.ts` 注明 `setColor3D`）。 · Status: documented in `Light3D.d.ts` and `Material3D.d.ts`.

### 2. `isSoftwareRendered3D` 接收 `Document` 而非渲染器实例 · `isSoftwareRendered3D` takes a `Document` rather than a renderer — 已写入文档 / documented
<!-- engine-note: {"id": "SkyforgeBlitz#2", "status": "documented", "topic": "is-software-rendered-arg", "workaround": ["src/main.mjs"]} -->

- 现象：`@egret/engine/webgl2/world3d` 的 `isSoftwareRendered3D(document = globalThis.document)` 通过新建临时画布探测驱动名称，内部用 `try / catch` 兜底返回 `false`。若调用方误传入已建好的 `renderer`（如 `isSoftwareRendered3D(renderer)`），`renderer.createElement` 抛出的异常会被吞掉并静默返回 `false`，导致无头 SwiftShader 环境仍按真显卡高倍率与全帧 3D 重绘运行。 · What happens: `isSoftwareRendered3D(document = globalThis.document)` probes a temporary canvas on `document` and catches any error as `false`. Passing a `WebGL2Renderer3D` instance by mistake throws inside `renderer.createElement`, is caught silently, and returns `false` under SwiftShader.
- 绕过办法：无参调用 `backend.isSoftwareRendered3D()`，检测到软件渲染时将 3D 画布像素比降至 `0.75`、关闭阴影贴图并在静态菜单界面缓存已绘制的 3D 微缩场景帧（`src/main.mjs`）。 · Workaround: call `backend.isSoftwareRendered3D()` with no arguments, lowering pixel ratio and caching static menu 3D frames when software rendering is detected.
- 建议：`isSoftwareRendered3D` 可兼容传入 `Renderer3D`（直接读取 `renderer.context` 的 `UNMASKED_RENDERER_WEBGL`，还省去新建并销毁临时 WebGL 上下文），对未知非 `Document` 参数抛出类型错误。 · Suggestion: let `isSoftwareRendered3D` also accept a `Renderer3D` (reading its existing GL context directly without creating a throwaway context) and reject unrelated objects.
- 状态：已写入文档（`shared3D.d.ts` 签名写明 `document?: Document`）。 · Status: documented in `shared3D.d.ts`.

### 3. `save.update` 返回布尔值 · `save.update` returns a boolean — 已写入文档 / documented
<!-- engine-note: {"id": "SkyforgeBlitz#3", "status": "documented", "topic": "save-update-return", "workaround": ["src/main.mjs", "src/screens.mjs"]} -->

- 现象：`createSaveStore` 的 `update(change)` 在浏览器拒绝写入或校验失败时返回 `false`，成功返回 `true`，而非结果对象。 · What happens: `update(change)` of `createSaveStore` returns `false` when storage refuses or validation fails, and `true` otherwise, rather than a result object.
- 绕过办法：直接检查布尔返回值，为 `false` 时在界面展示隐私模式未保存提示（`src/main.mjs` 与 `src/screens.mjs`）。 · Workaround: check the returned boolean directly and display a non-persistent session notice when it is `false`.
- 建议：保持现有布尔契约并在存档指南卡片示例中延续该写法。 · Suggestion: keep the boolean contract highlighted in the save-store guide examples.
- 状态：已写入文档。 · Status: documented.
