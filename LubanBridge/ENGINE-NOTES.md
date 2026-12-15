# 引擎笔记 · Engine notes

做这款游戏时发现的新白鹭引擎（提交 `a7be833`）的缺陷与建议，格式见 [docs/GAME-STANDARD.md](../docs/GAME-STANDARD.md) 第 3 节。

The faults found in the new Egret engine (commit `a7be833`) while making this game, and suggestions, written as in part 3 of [docs/GAME-STANDARD.md](../docs/GAME-STANDARD.md).

### 1. 距离关节连成桁架又软又偏，也读不到杆件受了多大的力 · Distance joints chained into a truss are soft and lopsided, and give no member force — 未解决 / open
<!-- engine-note: {"id": "LubanBridge#1", "status": "open", "topic": "physics2d-truss-joints", "workaround": ["src/sim/truss.mjs", "src/sim/run.mjs"]} -->

- **现象 · What happens**：用 `world.addJoint({ kind: 'distance' })` 把节点连成一座 6 格、12 米的桁架，两端固定，跨中挂 10 kN：`fixedStep` 1/60、8 轮迭代时跨中下垂 1.89 米，400 步之后还在晃（`vy` −2.3）；1/120、16 轮时仍下垂 0.2 米。对称的桁架在对称荷载下，各杆残余伸长却不对称（同一位置的左、右下弦一根受拉一根受压），是逐个求解的顺序造成的。关节只有 `distance()`，没有这一步出了多少力，没法按力判断拉断或压坏；`holdSpeed` 里算出的冲量没有交出来。 · A 12 m truss of six panels joined with distance joints, both ends fixed, 10 kN at mid-span: at a 1/60 step with 8 iterations it sags 1.89 m and still swings after 400 steps; at 1/120 with 16 it still sags 0.2 m. A symmetric truss under a symmetric load stretches unsymmetrically (the same chord member pulls on one side and pushes on the other), from the order joints are solved in. A joint gives only `distance()`, not the force it carried, so tearing or crushing cannot be judged; the impulse `holdSpeed` works out is not handed out.
- **绕过办法 · Workaround**：桥身由游戏自己的小步长位置约束求解（每帧 12 小步、每步一轮、正反顺序交替），每根杆件的力由约束的乘子直接算出（`src/sim/truss.mjs`）；在 Node 里与静定桁架的手算结果一致、左右对称。引擎的 2D 物理只用在刚体上：车轮、车与牲口之间的杆和绳（`addJoint`）、跟着桥身走的桥面运动刚体、断下来的碎木石（`src/sim/run.mjs`）。 · The frame is solved by the game's own small-step position constraints (twelve steps a frame, one round each, the order alternating), and each member's force comes straight from its constraint's multiplier (`src/sim/truss.mjs`); in Node it matches a hand-worked truss and is symmetric. The engine's 2D physics is used for bodies: the wheels, the rods and ropes between carts and beasts (`addJoint`), the kinematic deck bodies that follow the frame, and the broken timber and stone (`src/sim/run.mjs`).
- **建议 · Suggestion**：距离关节改用带柔度的位置约束（XPBD），每步交出 `joint.force`（拉为正、压为负）；加 `breakForce`（拉）与 `breakPush`（压），超过就断并发一个事件；`step` 支持小步（`substeps`）而不只是迭代次数。 · Make distance joints compliant position constraints (XPBD) that give `joint.force` each step (pull positive, push negative); add `breakForce` and `breakPush` with an event when one goes; let `step` take `substeps`, not only iterations.
- **状态 · Status**：未解决 · Open.

### 2. 刚体的 `angle` 是角度，文档和类型都没说 · A body's `angle` is in degrees, which neither the documents nor the types say — 未解决 / open
<!-- engine-note: {"id": "LubanBridge#2", "status": "open", "topic": "body-angle-degrees", "workaround": ["src/sim/run.mjs"]} -->

- **现象 · What happens**：`PhysicsBody.angle` 和 `PhysicsBodyOptions.angle` 的注释只写「angle」。按惯例传了弧度后，桥面刚体只转了不到一度，车轮撞在没有转过来的盒子的端面上，停在原地（速度正好是 0），看起来像碰撞有缺陷；`place()`（`physics2dGeometry.ts`）里才看出是 `degrees * Math.PI / 180`。 · The notes on `PhysicsBody.angle` and `PhysicsBodyOptions.angle` say only "angle". Given radians, as is usual, a deck body turned by less than a degree, and a wheel ran into the end of a box that had not turned and stopped dead (its speed exactly 0), which looked like a fault in the contacts; only `place()` in `physics2dGeometry.ts` shows it is `degrees * Math.PI / 180`.
- **绕过办法 · Workaround**：传角度（`src/sim/run.mjs` 的 `placePlanks` 和碎块）。 · Degrees are given (`placePlanks` and the debris in `src/sim/run.mjs`).
- **建议 · Suggestion**：在类型注释和 2D 物理文档里写明单位是角度（与显示对象的 `rotation` 一致）；或者加 `angleRadians`。 · Say in the type notes and the 2D physics document that the unit is degrees (as with a display object's `rotation`), or add `angleRadians`.
- **状态 · Status**：未解决 · Open.

### 3. 刚体不会自己转，没有铰链和马达 · Bodies do not spin by themselves, and there is no hinge or motor — 未解决 / open
<!-- engine-note: {"id": "LubanBridge#3", "status": "open", "topic": "physics2d-hinge-motor", "workaround": ["src/sim/run.mjs"]} -->

- **现象 · What happens**：刚体只有 `angle`，没有角速度和力矩；关节只有 `distance` 和 `rope`。车轮不会滚，只能滑；车不能按扭矩爬坡；断下来的木头落水时也不会翻转。（MechanismCity 第 1 条也记过刚体不转动。） · Bodies have an `angle` and no angular speed or torque; joints are only `distance` and `rope`. Wheels cannot roll, only slide; a cart cannot climb by torque; broken timber does not tumble as it falls. (MechanismCity item 1 noted that bodies do not turn.)
- **绕过办法 · Workaround**：车轮无摩擦，游戏每小步沿车轮所站的桥面切向把速度拉向车速（相当于马达，`src/sim/run.mjs`）；碎块的转动由游戏每步改 `angle`。 · Wheels have no friction, and each small step the game pulls a wheel's speed along the deck it stands on toward the cart's speed (a motor in effect, `src/sim/run.mjs`); debris turns by the game changing `angle` each step.
- **建议 · Suggestion**：加角速度、转动惯量、`applyTorque`，以及 `revolute`（铰链，可带马达和限位）、`wheel` 关节。 · Add angular speed, inertia and `applyTorque`, and `revolute` (a hinge, with a motor and limits) and `wheel` joints.
- **状态 · Status**：未解决 · Open.

### 4. 软件渲染下每一帧都画全部静止的背景 · Under software rendering every frame draws the whole still background — 已写入文档 / documented
<!-- engine-note: {"id": "LubanBridge#4", "status": "documented", "topic": "still-layer-cache", "workaround": ["src/main.mjs", "src/view/paint.mjs"]} -->

- **现象 · What happens**：试通时画面每帧都要变，`renderMode: 'on-demand'` 帮不上；无头 Chromium + SwiftShader、1280×720 下，一关的帧时间 p50 66.7 ms。逐层隐藏量出：只提交、什么都不改时也是 66 ms；隐藏整个世界层后 33 ms，隐藏背景（山水、岸）后 50 ms。也就是静止的背景和界面每帧都完整重画。 · During a test crossing the picture changes each frame, so `renderMode: 'on-demand'` cannot help; in headless Chromium with SwiftShader at 1280 × 720 a level ran at a p50 of 66.7 ms. Hiding layers in turn: 66 ms with nothing changed but a submit; 33 ms with the world layer hidden; 50 ms with the background (hills, water, banks) hidden. The still background and interface are drawn whole every frame.
- **绕过办法 · Workaround**：检测到软件渲染时 `play({ pixelRatio: 0.75 })`；天空改成不透明的色带（半透明的整屏叠层最贵）；网格单独一层，试通时隐藏（`src/main.mjs`、`src/view/paint.mjs`）。之后 p50 33.4 ms（第 1-5 关）到 49.9 ms（第 5-5 关）。 · `play({ pixelRatio: 0.75 })` when software rendering is found; the sky painted as opaque bands (translucent full-screen layers cost most); the grid on a layer of its own, hidden while testing (`src/main.mjs`, `src/view/paint.mjs`). After that, p50 33.4 ms (level 1-5) to 49.9 ms (level 5-5).
- **建议 · Suggestion**：同 CanalWatch 第 3 条、SandScroll 第 7 条：一个「静止层」，子树烘成一张纹理，内容不变时只合成，变了再烘；或者在只有部分节点变化时只重画脏区域。 · As CanalWatch item 3 and SandScroll item 7: a still layer whose subtree is baked to a texture and only composited until it changes, or redrawing only the dirty part when a few nodes change.
- **状态 · Status**：已写入文档（引擎 #485，`8637ace`）：与 CanalWatch 第 3 条同一个问题，已写进 guide 卡片 still-background；静止层本身还没有。 · Documented (engine #485, `8637ace`): the same as CanalWatch item 3, in the still-background guide card; a still layer itself is not there yet.

### 5. `web/input` 的鼠标输入只认左键 · The mouse input of `web/input` knows only the left button — 已在 7.2.1 解决 / resolved in 7.2.1
<!-- engine-note: {"id": "LubanBridge#5", "status": "resolved", "topic": "mouse-right-button", "workaround": []} -->

- **现象 · What happens**：`createMouseInput` 的事件里 `button` 的类型就是 `0`；右键按下不派发。造桥游戏惯用右键拆杆件，只能自己在画布上听 `pointerdown`（`button === 2`）并挡掉 `contextmenu`。 · `button` in `createMouseInput`'s events is typed `0`, and a right press is not dispatched. A bridge builder takes members down with the right button, so the game listens for `pointerdown` with `button === 2` on the canvas itself and stops `contextmenu`.
- **接入 · Integration**。在搭建区用 `createGestures` 的 `onSecondaryTap` 拆杆件，移除直接处理 `pointerdown` 的坐标换算和屏蔽左键点按的 0.4 秒等待。画布只需阻止浏览器右键菜单。 · The build surface uses `onSecondaryTap` for removal. Only native context menu suppression remains on the canvas. Primary taps need no cooldown.
- **状态 · Status**。白鹭 7.2.1 的浏览器回归验证了右键拖动保留杆件，右键单击只拆一根，撤销后仍可通关。 · Browser checks cover secondary drag without removal, a single removal on click, undo and successful crossing.

### 6. 首屏只出现空面板 · First presentation shows empty panels — 已在游戏侧绕过 / worked around
<!-- engine-note: {"id":"LubanBridge#6","status":"worked-around","topic":"static-webkit-presentation","files":["src/main.mjs"]} -->

- 现象：Windows WebKit 里标题已经有语义按钮，但截图只显示未绘制文字的空面板。 · Windows WebKit exposed title buttons semantically but the canvas showed blank panels.
- 绕过办法：切屏时在原有立即 invalidate 外再合并一次 250 ms 延迟刷新，浏览器路线中标题正常可见。 · Add one coalesced deferred invalidation to the immediate redraw on transitions; the browser route shows the title.
- 建议：复现并解决按需模式中首帧呈现，避免游戏各自延时。 · Reproduce and fix first presentation in on-demand mode without per-game timers.
- 状态：候选版本 WebKit 触屏路线实测通过；未在物理 iPhone 上验证。 · Candidate WebKit touch route tested; no physical iPhone verification.

- 公网后续复现：初始标题文字已经出现，而异步封面仍停留程序景色；一次人工 invalidate 恢复完整美术。在 `src/view/art.mjs` 的原生纹理实际挂入节点后再安排一次刷新，移除对象时取消；真实公网资产候选正确显示原插画。 · Public repetition found stale decorative art despite visible title text. Invalidate once more only after the image has attached; cancel on disposal.

### 7. 微信导出时的临时目录别名 · Linked staging directory during WeChat export — 已在游戏侧绕过 / worked around
<!-- engine-note: {"id":"LubanBridge#7","status":"worked-around","topic":"wechat-frame-registry-path","files":["tools/wechat.mjs"]} -->

- 在 macOS 能复现这一现象。使用指向 `/private/var` 的 `/var` 临时目录打包。微信小游戏替身中标题按钮可以响应，但首帧抛出 `WEBGL2_FRAME_PROFILE_UNSUPPORTED`，画布保持 300×150，游戏时钟停在零。仅把同一临时目录换成物理路径，画布即为 3116×1440，时钟开始推进。
- 打包器按 import map 解析 `#egret-textured-frame-state`，引擎核心按相对路径加载同一模块。路径别名会让两边各持一个 WeakMap，渲染器无法确认帧的归属。
- 本作用 `realpathSync(tmpdir())` 建暂存目录，无论导出成功与否都在 `finally` 清理。
- 建议导出器统一入口与映射目标的物理路径，用带符号链接的临时目录测试首帧和时钟。
- On macOS a linked temporary path caused two copies of the engine’s frame registry to be bundled. A canonical staging directory restored frame ownership. The exporter can prevent this by canonicalizing both the entry and mapped module paths.

### 8. 微信静态画面被底色覆盖 · WeChat backdrop overwrites idle frames — 已在游戏侧绕过 / worked around
<!-- engine-note: {"id":"LubanBridge#8","status":"worked-around","topic":"wechat-idle-backdrop","files":["src/main.mjs"]} -->

- 在 844×390 微信小游戏替身中打开标题，等待 400 毫秒以上后截图可以观察到黑屏现象。即使试通能取到三枚印记，静止画面也可能全黑。持续刷新可显示原画，停止刷新后又黑屏。
- `tools/wechat/adapter.js` 的 `drawBackdrop` 调用了自身包装过的 `gl.drawArrays`，把背景合成再次计入 `screenDrawn`，下一帧又重绘背景。
- 本作舞台完全不透明，因此仅在微信端清掉虚拟容器底色，保留按需渲染。独立对照中，适配器在 `withBackdrop` 保存原始方法、在 `drawBackdrop` 使用 `native.drawArrays.call(gl, gl.TRIANGLE_STRIP, 0, 4)` 也能保留静止画面。
- 建议增加标题、选关和结算的静帧像素回归。
- The backdrop marked its own draw as new game content. Clearing the redundant background of the virtual holder keeps this opaque game on demand. Calling the original draw method in the adapter also worked in an isolated experiment. The checks used the WeChat stand-in, without a physical WeChat client.
