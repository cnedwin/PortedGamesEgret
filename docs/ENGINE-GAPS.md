# 引擎缺口总账 · Engine gaps ledger

由 `node tools/engine-notes.mjs --write` 从各游戏的 ENGINE-NOTES 生成，不要手改；`--check` 检查它是否过期。引擎已解决的清单抄自引擎仓库的 `guide/resolved.json`，见 [engine-resolved.json](engine-resolved.json)（25 条）。笔记格式见 [GAME-STANDARD.md](GAME-STANDARD.md) 第 3 节。

Made by `node tools/engine-notes.mjs --write` from the ENGINE-NOTES of the games; do not edit by hand, and `--check` says whether it is out of date. What the engine resolved is copied from the engine's `guide/resolved.json` into [engine-resolved.json](engine-resolved.json) (25 entries). The form of a note is in part 3 of [GAME-STANDARD.md](GAME-STANDARD.md).

28 个游戏、167 条笔记：未解决 48，部分解决 14，游戏侧绕过 14，已写入文档 20，已解决 71。

167 notes from 28 games: 48 open, 14 partly resolved, 14 worked around in the game, 20 documented, 71 resolved.

## 1. 引擎已经解决、游戏还标着未解决 · Resolved by the engine, still open in a game

刷新引擎副本（引擎仓库的 `tools/vendor-game.mjs`），去掉绕过代码，再验一遍游戏，然后改笔记的状态。「副本里有」表示游戏现在的副本已经带着这个修复；在游戏目录里运行 `node vendor/egret.mjs notes` 也会列出这些。

Refresh the engine copy (the engine's `tools/vendor-game.mjs`), take the workaround out, check the game again, then change the note's status. "In the copy" means the game's present copy already has the fix; `node vendor/egret.mjs notes` in the game's folder lists these too.

（没有 · None）

## 2. 两个以上游戏遇到的未解决缺口：在引擎里修 · Open faults that two or more games met: fix them in the engine

同一个绕过办法出现在两个以上游戏里，说明问题在引擎的接口上，应该改引擎，而不是再写一张卡片。

The same workaround in two or more games means the fault is in the engine's interface: change the engine rather than write another card.

| Topic | 游戏数 · Games | 笔记 · Notes |
|---|:-:|---|
| `static-webkit-presentation` | 3 | InquestScrolls#13 静止界面首绘仍保留旧帧 · Static screen retains prior presentation (worked-around)<br>LubanBridge#6 首屏只出现空面板 · First presentation shows empty panels (worked-around)<br>OperaDrums#24 静止模态框呈现延迟 · Static modal presentation delay (worked-around) |
| `first-draw-program-link` | 2 | FPS#4 材质变体第一次绘制时链接着色器造成停顿 · The first draw of a material variant stalls while its program links (partly)<br>jelly-pandas#2 倒影通道和第一次出现的特效在第一次绘制时编译 · The mirror pass and first-use effects compile on first draw (partly) |
| `stack-modal-focus-return` | 2 | JY#4 屏幕栈关闭模态后焦点恢复 · Screen-stack modal focus return (open)<br>OperaDrums#15 屏幕栈关掉对话框后焦点落空 · The focus is lost when a dialog of the screen stack closes (open) |
| `webkit-on-demand-first-presentation` | 2 | jelly-pandas#10 WebKit 按需绘制的首屏可见性 · WebKit on-demand first-frame presentation (open)<br>Wulin#13 WebKit 按需绘制的首屏可见性 · WebKit on-demand first-frame presentation (open) |

## 3. 只有一个游戏遇到的未解决缺口 · Open faults one game met

先把教训写成引擎指南的卡片（引擎仓库 `guide/cards`），引擎能顺手修的就修；第二个游戏遇到时移到第 2 节。

Write the lesson as a card of the engine's guide (`guide/cards` in the engine repository) first, and fix it in the engine where that is easy; when a second game meets it, it moves to part 2.

| Topic | 笔记 · Note | 状态 · Status |
|---|---|---|
| `animation-retarget-rigs` | FiveRegiments#4 `retargetAnimationClip3D` 不处理朝向不同的骨架，也不能截段、去根转、镜像 · `retargetAnimationClip3D` takes no account of rigs facing different ways, and cannot cut, still the root or mirror | 未解决 · open |
| `atlas-label-leaf-ownership` | jelly-pandas#11 菜单图集文字的位图缺少叶节点归属 · Missing leaf ownership for atlas text | 未解决 · open |
| `audio-custom-source-ducking-spatial-filter` | Wulin#3 声音混音与定位 · Audio mixing and localization | 部分解决 · partly |
| `body-angle-degrees` | LubanBridge#2 刚体的 `angle` 是角度，文档和类型都没说 · A body's `angle` is in degrees, which neither the documents nor the types say | 未解决 · open |
| `bones-rigid-region-instancing` | LanternShadows#14 单骨皮片的实例化仍需接入共享绘制 · Instancing rigid cutouts in shared drawing | 未解决 · open |
| `browser-pointer-delivery-order` | FiveRegiments#11 浏览器迟到触点会关闭整套输入 · A delayed browser sample retires the pointer surface | 已在游戏侧绕过 · worked around |
| `burst-layer` | OperaDrums#20 `game.burst` 没有图层 · `game.burst` has no layer | 未解决 · open |
| `decal-changes-material` | TeaHorseRoad#8 `createDecal3D` 改写传入的材质 · `createDecal3D` changes the material it is given | 未解决 · open |
| `expanded-stage-pixel-ratio` | LanternShadows#8 扩展舞台的画布像素密度 · Backing density on an expanded stage | 已在游戏侧绕过 · worked around |
| `gltf-webp-texture` | FiveRegiments#1 `loadGltf3D` 不认 `EXT_texture_webp` · `loadGltf3D` does not take `EXT_texture_webp` | 未解决 · open |
| `guide-card-crlf` | TeaHorseRoad#31 guide 卡片只接受 LF 行尾 · Guide cards reject CRLF line endings | 未解决 · open |
| `horizontal-touch-stick` | LanternShadows#4 原生触屏控件的横向模拟摇杆 · Horizontal analog touch control | 已在游戏侧绕过 · worked around |
| `image-job-limit` | OperaDrums#9 同时载入第五张图片时直接拒绝，不排队 · A fifth image loading at once is refused, not queued | 未解决 · open |
| `instanced-lod` | TeaHorseRoad#2 实例网格没有距离剔除和 LOD · No distance culling or LOD for instanced meshes | 部分解决 · partly |
| `managed-editor-focus` | InquestScrolls#12 笔录托管编辑器创建和失焦 · Managed editor creation and blur | 已在游戏侧绕过 · worked around |
| `mixed-world3d-2d-submit-order` | Wulin#11 独立 3D/2D 画布的同帧 GPU 同步等待 · Same-frame GPU synchronization between independent 3D and 2D canvases | 部分解决 · partly |
| `native-paragraph-density-font-weight` | Wulin#12 原生富文本的栅格密度与字重 · Native paragraph raster density and font weight | 部分解决 · partly |
| `native-ui-artwork-slot` | LoveElective#5 运行时生成插画的视图挂载点 · Native view mount slots for generated artwork | 未解决 · open |
| `native-ui-dense-spine-frame-time` | LanternShadows#9 百个 Spine 角色与原生 HUD 的手机密集帧 · Dense mobile frames with 100 Spine puppets and native HUD | 部分解决 · partly |
| `native-ui-font-style` | LoveElective#4 原生短文字的字体控制和就绪 · Native short-label typography and readiness | 部分解决 · partly |
| `native-ui-hover-style` | LoveElective#6 高阶原生 View 的悬停皮肤 · Declarative hover styling | 未解决 · open |
| `native-view-image-failure-recovery` | Wulin#8 数据视图图片失败后的恢复 · Recovery from native view image failures | 未解决 · open |
| `nav-agent-forward-axis` | TeaHorseRoad#27 导航体转身以 -Z 为前方 · A navigation agent turns with -Z as its front | 未解决 · open |
| `navmesh-heightfield-holes` | TeaHorseRoad#28 从高度场铺导航网格：只能是一块高度场，洞只按顶点挖 · A navigation mesh from a height field takes one field, and holes go by vertices | 未解决 · open |
| `notes-parser-crlf` | FPS#10 引擎笔记工具不能识别 CRLF 标题 · Engine notes CLI misses CRLF headings | 未解决 · open |
| `paragraph-image-size-limit` | InquestScrolls#11 段落图像超过尺寸上限 · Paragraph image exceeds the size limit | 已在游戏侧绕过 · worked around |
| `particles-without-map` | FiveRegiments#2 粒子不给贴图时是方块 · Particles without a map are squares | 未解决 · open |
| `physics2d-hinge-motor` | LubanBridge#3 刚体不会自己转，没有铰链和马达 · Bodies do not spin by themselves, and there is no hinge or motor | 未解决 · open |
| `physics2d-truss-joints` | LubanBridge#1 距离关节连成桁架又软又偏，也读不到杆件受了多大的力 · Distance joints chained into a truss are soft and lopsided, and give no member force | 未解决 · open |
| `play-gamepad-raw-channels` | JY#6 Play 手柄快照没有完整模拟通道 · Play controller snapshot lacks some raw channels | 部分解决 · partly |
| `play-owned-canvas-fit` | FPS#8 自有 canvas 的 Play fit 不能自动扩展 · Play fit does not expand a caller-owned canvas | 部分解决 · partly |
| `play-responsive-hold-controls` | FPS#9 Play 数据视图的连续设置与触控按钮 · Continuous settings and responsive touch buttons | 部分解决 · partly |
| `play-world3d-shared-context` | JY#5 动态切换 World3D 场景的原生 UI 附着 · Native UI attachment across changing World3D scenes | 未解决 · open |
| `pointer-lock-capture-transition` | FiveRegiments#7 指针锁定过渡与原生捕获 · Native capture during pointer-lock transition | 未解决 · open |
| `prepare-programs-meshes` | JY#2 预编译着色器要求给出已经存在的网格 · Preparing programs needs meshes that already exist | 未解决 · open |
| `safari-drag-release-coordinates` | OneScroll#1 抬手坐标回到按下点 · A drag ends at the press coordinates | 已在游戏侧绕过 · worked around |
| `secondary-pointer-drag` | Wulin#7 次要鼠标键的镜头拖动 · Secondary-button camera drag | 未解决 · open |
| `semantic-projection-resize` | LanternShadows#6 扩展画布的语义投影尺寸 · Semantic projection on an expanding canvas | 已在游戏侧绕过 · worked around |
| `semantics-projection-resize` | OperaDrums#16 页面投影的逻辑尺寸是固定的 · The page projection's logical size is fixed | 未解决 · open |
| `skybox-black-software` | TeaHorseRoad#4 软件渲染下天空盒是黑的 · The skybox is black under software rendering | 未解决 · open |
| `spine-deferred-display` | LanternShadows#10 背压时 Spine 语义推进与绘制网格不能独立调度 · Spine semantic advance and display mesh publication are coupled under backpressure | 未解决 · open |
| `spine-instance-limit` | LanternShadows#3 同一份骨骼数据最多 128 个 Spine 实例 · At most 128 Spine instances of one skeleton | 未解决 · open |
| `two-bone-ik` | FiveRegiments#5 引擎没有现成的两骨反向动力学 · No two-bone IK in the engine | 未解决 · open |
| `ui-typography-styling` | OperaDrums#7 界面文字不能选字体 · View text has no typeface | 未解决 · open |
| `vertex-layout-program` | jelly-pandas#1 顶点布局不同就要另编一条管线 · A different vertex layout needs a pipeline of its own | 未解决 · open |
| `vertical-text` | InquestScrolls#1 段落不支持竖排 · Paragraphs cannot set text vertically | 部分解决 · partly |
| `view-accessible-label` | OperaDrums#13 按钮的读屏名字只能是它的字 · A button's accessible name is only its words | 未解决 · open |
| `view-during-setup` | OperaDrums#10 `setup` 等着的界面不画 · A view that `setup` awaits is not drawn | 未解决 · open |
| `view-focus-call` | OperaDrums#14 没有把焦点放到某个部件上的调用 · No call to put the focus on a named part | 未解决 · open |
| `view-group-name-fallback` | OperaDrums#21 没有 `label` 的面板按部件名读出 · A panel without a `label` is read by its part's name | 未解决 · open |
| `view-label-binding` | OperaDrums#17 组的读屏名字不能绑定，隐藏的部件仍占位置 · Group names cannot be bound, and hidden parts keep their room | 未解决 · open |
| `view-press-down` | OperaDrums#11 界面的点按在抬起时才算 · A view's tap counts when the finger lifts | 部分解决 · partly |
| `view-selected-state` | OperaDrums#12 选中状态进不了语义树 · A chosen part cannot say it is chosen | 未解决 · open |
| `view-text-fit` | OperaDrums#23 放不下的字不缩小，多行字只能整块居中 · Words that do not fit are not shrunk, and lines are centred only as a block | 未解决 · open |
| `view-text-wrap` | OperaDrums#6 文字部件不按宽度折行 · A text part is not wrapped to its width | 未解决 · open |
| `webgpu-headless-3d` | FiveRegiments#3 无头 Chromium 里 WebGPU 后端画不出 3D 画面 · The WebGPU backend draws no 3D scene in headless Chromium | 未解决 · open |
| `webkit-retained-screen-presentation` | FPS#17 WebKit 按需画面晚一屏 · WebKit retains earlier on-demand frame | 未解决 · open |
| `webkit-world3d-canvas-presentation` | TeaHorseRoad#32 WebKit 世界画布未呈现 · WebKit World3D canvas presentation | 未解决 · open |
| `wechat-frame-registry-path` | LubanBridge#7 微信导出时的临时目录别名 · Linked staging directory during WeChat export | 已在游戏侧绕过 · worked around |
| `wechat-idle-backdrop` | LubanBridge#8 微信静态画面被底色覆盖 · WeChat backdrop overwrites idle frames | 已在游戏侧绕过 · worked around |
| `world3d-entry-graphics-service-gap` | FiveRegiments#10 首战独立图形服务与调度长间隔 · Independent entry graphics-service and scheduling gaps | 未解决 · open |
| `world3d-native-marker-overlay-batching` | jelly-pandas#9 原生浮字触发整层界面提交 · Animated native markers wake the full overlay | 未解决 · open |
| `world3d-overlay-frame-tail` | jelly-pandas#8 软件渲染下 3D 与原生叠加层的帧尾延迟 · Frame-tail latency with the native 3D overlay under software rendering | 部分解决 · partly |
| `world3d-prepare-internal-passes` | FiveRegiments#8 World3D 预热入口尚不覆盖内置场景与后处理通道 · World3D preparation does not yet expose built-in scene and post passes | 未解决 · open |
| `world3d-scene-geometry-ownership` | Wulin#14 场景离场与独有几何的归属 · Ownership of scene geometry | 已在游戏侧绕过 · worked around |
| `world3d-screen-markers-safe-insets` | TeaHorseRoad#29 3D DOM 标记不能分边避让安全区 · 3D DOM markers cannot respect per-edge safe areas | 已在游戏侧绕过 · worked around |
| `world3d-webkit-dynamic-resize-presentation` | FiveRegiments#6 移动 Apple WebKit 动态分辨率后画面不可见 · Mobile Apple WebKit loses the composited World3D surface after dynamic resizing | 未解决 · open |

## 4. 各游戏 · By game

| 游戏 · Game | 笔记 · Notes | 未解决 · Open | 部分 · Partly | 绕过 · Worked around | 文档 · Documented | 已解决 · Resolved | 引擎已解决待去掉 · To take out | 引擎副本 · Engine pin |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|---|
| [CanalWatch](../CanalWatch/ENGINE-NOTES.md) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | `78a87ea` |
| [FengshenChronicle](../FengshenChronicle/ENGINE-NOTES.md) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | `78a87ea` |
| [FivePhases](../FivePhases/ENGINE-NOTES.md) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | `78a87ea` |
| [FiveRegiments](../FiveRegiments/ENGINE-NOTES.md) | 11 | 9 | 0 | 1 | 0 | 1 | 0 | `78a87ea` |
| [FPS](../FPS/ENGINE-NOTES.md) | 17 | 2 | 3 | 0 | 2 | 10 | 0 | `78a87ea` |
| [InquestScrolls](../InquestScrolls/ENGINE-NOTES.md) | 13 | 0 | 1 | 3 | 1 | 8 | 0 | `78a87ea` |
| [jelly-pandas](../jelly-pandas/ENGINE-NOTES.md) | 11 | 4 | 2 | 0 | 0 | 5 | 0 | `78a87ea` |
| [JY](../JY/ENGINE-NOTES.md) | 6 | 3 | 1 | 0 | 0 | 2 | 0 | `78a87ea` |
| [LanternShadows](../LanternShadows/ENGINE-NOTES.md) | 14 | 3 | 1 | 3 | 2 | 5 | 0 | `78a87ea` |
| [LoveElective](../LoveElective/ENGINE-NOTES.md) | 8 | 2 | 1 | 0 | 0 | 5 | 0 | `78a87ea` |
| [LubanBridge](../LubanBridge/ENGINE-NOTES.md) | 8 | 3 | 0 | 3 | 1 | 1 | 0 | `78a87ea` |
| [MechanismCity](../MechanismCity/ENGINE-NOTES.md) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | `78a87ea` |
| [NezhaSea](../NezhaSea/ENGINE-NOTES.md) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | `78a87ea` |
| [NightWardens](../NightWardens/ENGINE-NOTES.md) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | `78a87ea` |
| [NineProvinces](../NineProvinces/ENGINE-NOTES.md) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | `78a87ea` |
| [OneScroll](../OneScroll/ENGINE-NOTES.md) | 2 | 0 | 0 | 1 | 1 | 0 | 0 | `78a87ea` |
| [OperaDrums](../OperaDrums/ENGINE-NOTES.md) | 24 | 13 | 1 | 1 | 3 | 6 | 0 | `78a87ea` |
| [PeachCreek](../PeachCreek/ENGINE-NOTES.md) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | `78a87ea` |
| [Rally](../Rally/ENGINE-NOTES.md) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | `78a87ea` |
| [SandScroll](../SandScroll/ENGINE-NOTES.md) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | `78a87ea` |
| [Shanhai](../Shanhai/ENGINE-NOTES.md) | 3 | 0 | 0 | 0 | 0 | 3 | 0 | `78a87ea` |
| [SkyboundPress](../SkyboundPress/ENGINE-NOTES.md) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | `78a87ea` |
| [SkyforgeBlitz](../SkyforgeBlitz/ENGINE-NOTES.md) | 3 | 0 | 0 | 0 | 3 | 0 | 0 | `bf18c6c` |
| [SnowTemple](../SnowTemple/ENGINE-NOTES.md) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | `78a87ea` |
| [StarBanner](../StarBanner/ENGINE-NOTES.md) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | `78a87ea` |
| [TaiwanMahjong](../TaiwanMahjong/ENGINE-NOTES.md) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | `78a87ea` |
| [TeaHorseRoad](../TeaHorseRoad/ENGINE-NOTES.md) | 33 | 6 | 1 | 1 | 7 | 18 | 0 | `78a87ea` |
| [Wulin](../Wulin/ENGINE-NOTES.md) | 14 | 3 | 3 | 1 | 0 | 7 | 0 | `78a87ea` |
