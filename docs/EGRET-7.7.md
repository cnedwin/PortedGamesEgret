# 白鹭 7.7.0 全库适配 · Egret 7.7.0 migration

30 款游戏统一使用 [白鹭 7.7.0 正式版](https://github.com/cnedwin/Egret_rebuild/releases/tag/v7.7.0)（[8bf75d8048779bd53515ecd39a01f39942d65e81](https://github.com/cnedwin/Egret_rebuild/commit/8bf75d8048779bd53515ecd39a01f39942d65e81)）。仓库仅保留一份[引擎快照](../shared/egret/README.md)，共 882 个文件，包含运行代码、许可、工具与文档。各游戏通过清单声明依赖，展示站共用带版本号的模块地址。独立开发或导出时才按清单还原本地文件。旧存档的键名和数据格式不变。

All 30 games use one pinned snapshot of the 7.7.0 release. The 882 files include licences, tools and documentation. Each game selects its own entries. The gallery shares versioned module URLs and standalone exports restore only their declared files. Save keys and schemas are unchanged.

## 本次调整 · Runtime changes

- [航海世家](../Tidewake/QUALITY.md)用 `turnWind` 和 `createWake3D` 分离长涌、风浪和船首白沫，七类船细化水线、木纹和金属件。与[山海·夺天](../Shanhai/QUALITY.md)分别用 `createRockGeometry3D` 和 `createGrovePlan3D` 构建礁石、矿脉与湿生植被。后者使用海岸、河流和湖泊预设，重做檐口、窗棂和门阙。两款游戏保留原有碰撞和存档。
  Tidewake separates long swell, wind waves and bow foam, with new finishes for seven hulls. Both games use rock geometry and grove plans in their own terrain batches. Shanhai uses coast, river and lake parameters and refines eaves, lattice windows and gateways. Collision and save data are unchanged.

- [航海世家](../tools/pages-modules.mjs) 的启动入口只引用所需的 UI 和工具函数。场景裁剪直接引用同一模块图中的原几何函数，保留原适配器地址。7.7.0 首次打包的 gzip 为 574,193 字节，调整后 513,611 字节。原预算 520,000 字节不变。[发布测试](../tools/pages-tidewake.test.mjs)还会校验四个几何函数的引用一致。
  Tidewake loads focused UI and kit exports. Resolving the clip helper to its original geometry module cuts the gzip payload from 574,193 to 513,611 bytes. With the new scenery APIs it is 519,860 bytes under the same 520,000-byte limit. Tests verify function identity through the compatibility path.
  增加海面和海岸能力后，最终启动模块包为 519,860 字节。
- [跨平台构建](../.gitattributes)统一按原始字节校验的清单和脚本的换行符，避免同一份源码在 Windows 检出后与 Linux 发布时计算出不同的哈希。
  Pin LF for byte-sensitive build inputs and outputs across Windows and Linux checkouts.
- [墨印徽州](../OneScroll/src/shuitingmen.mjs) 的宝塔檐口伸出屋面。此前把大于 1 的外伸参数代入屋面高度曲线，分数次幂算出了无效坐标。保留径向外伸，高度取到檐口为止。[回归测试](../OneScroll/test/roof-tiles.test.mjs)逐层验证所有顶点和八角檐尖。
  The pagoda trim still projects past the roof. Its height now samples the end of the profile, keeping every vertex finite under the stricter geometry checks.
- [风雪山神庙](../SnowTemple/src/web-page.mjs) 直接使用 `browserSaveStorage`。额度用尽但可读时仍能读取旧档。[武林天下](../Wulin/src/ui/native-save.mjs) 在季报设置无法写入时显示原有双语提示。
  Snow Temple relies on the engine's read probe for existing saves. Wulin reports failed season preference writes through the localized save error handler.
- [帝国竞技场](../FiveRegiments/src/audio.mjs) 的后台线程回传 PCM，页面分段调用共享的 `encodeWav`。构建时校验后台线程也没有内嵌引擎模块。保留原音轨和本地回退。
  The score worker returns PCM. Sliced encoding reuses the main page's engine entry. The build also rejects embedded engine modules in the worker.
- [果冻熊猫](../jelly-pandas/test/lantern-wave.mjs) 的 WebGPU 检查优先读取 `frame.allPasses`，兼容原有 `frame.passes`。核对[江湖侠客梦](../JY/src/browser-startup-modules.mjs)的启动和场景模块清单、[场景工作线程与共享发布](../tools/pages-modules.mjs)的导入路径，更新[心动选修课](../LoveElective/lib/egret-bones/source.json)的骨骼来源。
  Jelly Pandas includes compute passes when available. Startup hints, worker imports, offline dependencies and bone provenance track the same release.
- 标题和设置中显示的版本、两套模板、[能力矩阵](../CAPABILITIES.md)和[引擎问题索引](ENGINE-GAPS.md)同步更新。历史测量记录保留原测试版本。
  Version labels, template previews, the capability matrix and the engine notes index reflect the release. Historical measurements keep their original version.

## 复测方法 · Reproduction

在仓库根目录安装依赖并运行以下命令。各游戏的测试从对应游戏目录运行 `node --test --test-concurrency=1 test/*.test.mjs`。浏览器验收另见各游戏的说明。检查启动时等待加载遮罩退出，核对开发者工具中的共享引擎路径。

Install the repository dependencies first. Run these checks at the root and the Node tests from each game directory. For browser checks, wait for the cover to disappear and inspect the loaded engine paths.

```sh
node tools/engine-files.mjs hydrate
node tools/check-engine-copies.mjs --commit 8bf75d8048779bd53515ecd39a01f39942d65e81
node tools/check-standard.mjs
node tools/capability-matrix.mjs --check
node tools/engine-notes.mjs --check
node tools/duplication.mjs --check
npm run check:showcase
```

## 逐款迁移建议 · Per-game migration notes

下表依据各游戏的源码和导入映射，列出当前用法及建议复查的场景。新增能力参见 [7.7.0 升级指引](../shared/egret/8bf75d8048779bd53515ecd39a01f39942d65e81/egret/guide/cards/changes/changed-in-7-7.txt)。若要试用准备队列或帧停顿监测，需先将 `@egret/engine/preparation` 加入对应游戏的引擎入口和导入映射。

The table links current calls to suggested checks. The [7.7.0 guide](../shared/egret/8bf75d8048779bd53515ecd39a01f39942d65e81/egret/guide/cards/changes/changed-in-7-7.txt) describes the optional features. Before trying the preparation queue or stall monitor, add `@egret/engine/preparation` to the game's selected entries and import map.

| 游戏与源码 · Source | 现用接口 · Current API | 升级判断与建议 | Migration guidance |
| --- | --- | --- | --- |
| [航海世家](../Tidewake/src/view/duel.mjs#L1106) | `preparePrograms` | 保留按绘制项分批准备甲板材质的做法。评估准备队列时，测量第一次进入甲板战到能够操作的时间。 | Keep the deck warm-up in batches. Compare time to first input in a deck duel before adopting the preparation queue. |
| [钢铁狂潮](../IroncladBlitz/src/view/scene3d.mjs#L187) | `preparePipelines` | 保留 WebGL2 的程序预热和 WebGPU 的管线预热。两条路径分别检查首次选车进场，不自动启用桌面专用渲染。 | Keep separate WebGL2 program and WebGPU pipeline warm-ups. Check first deployment on each path with desktop-only rendering left opt-in. |
| [云上活字局](../SkyboundPress/src/fox.mjs#L72) | `preparePrograms` | 墨狸残影有独立的材质预热。用帧停顿监测对比开启和关闭残影时的第一次起跳。 | The fox ghost has its own shader warm-up. Compare first-jump stalls with ghost playback enabled and disabled. |
| [山海·夺天](../Shanhai/src/actors.mjs#L91) | `InstancedMesh3D` | 脚下阴影跟随骨骼移动，保留动态实例池。大规模静态实例方案优先用于固定景物。 | Keep the dynamic pool for foot shadows that follow moving bones. Reserve mass instancing for stationary scenery. |
| [断流行动](../FPS/src/sim.mjs#L84) | `createNavMesh3D` | 车站使用固定步行网格，保留单张导航网格。只有地图需要随玩家分区加载时，再评估分块寻路。 | Keep one navigation mesh for the fixed station. Consider tiled navigation only if walkable areas start streaming around the player. |
| [风雪山神庙](../SnowTemple/src/main.mjs#L222) | `prepareGeometries` | 保留角色几何上传每批 2 毫秒、最多两项的预算。对照测量首次移动和角色首次出场，检查等待是否只是推迟了。 | Retain the 2 ms, two-item geometry budget. Measure both first movement and first character appearance to catch stalls shifted past startup. |
| [帝国竞技场](../FiveRegiments/src/view/figure-body.mjs#L20) | `Skeleton3D` | 继续按角色复制骨骼并保留逆绑定矩阵。若以后在动作中换甲，再用角色装配接口验证姿势能否延续。 | Keep per-fighter skeletons and inverse bind matrices. If armour changes mid-animation, evaluate character assembly for pose continuity. |
| [星旗战记](../StarBanner/src/view/stage.mjs#L94) | `preparePrograms` | 保留自动实例化着色器的预热。首次进入棋盘时，分别测量准备耗时与第一次下令时的停顿。 | Retain warm-up for automatically instanced shader variants. Measure board preparation and the first command separately. |
| [九州烽烟](../NineProvinces/src/view3d/terrain.mjs#L271) | `createTerrainStream3D` | 现有地形按块加载并逐块着色。若引入分层地形，卸载时用 `disposeSubtreeWithArrays3D` 核对纹理数组释放情况。 | Keep streamed tile colours. If layered terrain is introduced, check texture-array disposal with `disposeSubtreeWithArrays3D` when tiles unload. |
| [江湖侠客梦](../JY/web/jyx2/scene/prepare-battle-resources.mjs#L15) | `prepareGeometries` | 切入战斗时只上传真实几何。若改用准备队列，仍需等程序和几何两项都结束，再释放预热用的临时材质。 | Upload only real battle geometry. If using the queue, wait for both program and geometry jobs to settle before releasing temporary materials. |
| [锦绣飞车](../Rally/src/scenery.mjs#L462) | `createWater3D` | 赛道旁是按湖泊长宽设置的水面，保留现有反射。只有弯曲河道需要采样水流时，才考虑 `createRiver3D`。 | Keep the reflective lake sized to the track. Consider `createRiver3D` for a winding channel that needs current sampling. |
| [封神 · 西岐战纪](../FengshenChronicle/src/art/danger-seal.mjs#L32) | `prepareShaders2D` | 保留预警印记编译失败时释放材质的逻辑。复查第一次敌袭，确认特效准备失败也能读出攻击范围。 | Keep material cleanup on failed shader preparation. Check that players can still read the first incoming strike without the effect. |
| [茶马古道](../TeaHorseRoad/src/play/threats.mjs#L98) | `createNavMesh3D` | 狼群寻路已排除涉水区和障碍。试用分块导航时，核对过河边界，并区分道路尚未载入和确实不可达。 | Preserve water and obstacle exclusions for wolves. With tiled navigation, distinguish unloaded ground from an unreachable route at crossings. |
| [武林天下](../Wulin/src/view/scene-preparation.mjs#L28) | `prepareGeometries` | 场景切换会取消旧的上传任务。试用准备队列时，连续切换地图，确认旧请求不会把新场景标成已就绪。 | Preserve upload cancellation on scene changes. When evaluating the queue, switch maps rapidly and check for stale completion signals. |
| [果冻熊猫](../jelly-pandas/src/view.mjs#L511) | `InstancedMesh3D` | 每种敌人各有 320 个实例槽。保留动态实例池，优先在敌群高峰检查首次生成和复用的停顿。 | Keep the 320-slot pool per enemy type. Compare first spawn and reuse under peak crowd load before changing the instancing strategy. |
| [灯影·闹天宫](../LanternShadows/src/vent-light.mjs#L26) | `prepareShaders2D` | 保留风口发光材质的失败回退。暂停和恢复时对照关卡时钟，确认亮起的时机与危险窗口一致。 | Keep the vent shader fallback. Pause and resume to check that the glow follows the hazard window on the act clock. |
| [墨印徽州](../OneScroll/src/figures.mjs#L970) | `Skeleton3D` | 人物服装已绑定骨架。若引入过场播放器，跳过交接镜头时检查持书姿势和相机控制权。 | Keep the existing character rig. If a cutscene player handles the handover, check the book pose and camera ownership after skipping. |
| [五行牌阵](../FivePhases/src/view/spine43-portrait.mjs#L106) | `@egret/spine` · `createSpineInstance` | 保留 Spine 立绘独立加载及关闭检查。立绘加载途中退出牌局，确认迟到的资源不会重新挂载。 | Keep the separate Spine portrait loader and scope checks. Leave a match during loading and check that a late portrait stays detached. |
| [心动选修课](../LoveElective/src/art/avatar-bones.mjs#L19) | `Wing` · `prepareBones` | 换装使用 Wing 的 2D 龙骨与图集，保留现有播放器。7.7 的 `createCharacterAssembly3D` 用于 3D 骨架。 | Keep the Wing 2D Bones player and outfit atlases. `createCharacterAssembly3D` targets 3D skeletons. |
| [千机巧匠](../MechanismCity/src/play/level.mjs#L62) | `createTileMap` | 机关关卡使用分块的 2D 瓦片。保留当前地图结构，换关时检查旧地形随关卡释放，不引入 3D 导航。 | Keep the chunked 2D tile map. Check that leaving a puzzle releases its terrain with the level scope. No 3D navigation is needed. |
| [汴京·漕运风云](../CanalWatch/src/river/groves.mjs#L75) | `InstancedMesh3D` | 岸树与倒影分批绘制。试用 `createGrovePlan3D` 时固定种子，确认两批实例沿用同一组树木落点。 | Keep separate tree and reflection batches. When evaluating `createGrovePlan3D`, fix the seed and verify that both batches use the same placements. |
| [哪吒闹海](../NezhaSea/src/view.mjs#L30) | `prepareShaders2D` | 保留潮汐着色器就绪检查。分别测量第一波开始和潮汐效果第一次出现，捕捉延迟编译造成的停顿。 | Keep the tide shader readiness check. Time wave one and the first tide effect separately to expose deferred compilation stalls. |
| [镇邪司](../NightWardens/src/view/crossbow.mjs#L27) | `prepareShaders2D` | 连弩第四发的蓄力提示依赖材质准备。检查着色器不可用时，弩箭瞄准和发射节奏是否保持一致。 | Check the fourth-shot charge cue with the shader unavailable. Crossbow aim and firing cadence should remain unchanged. |
| [島夜雀室](../TaiwanMahjong/src/view.mjs#L73) | `prepareShaders2D` | 牌面釉光准备失败会释放材质。复测第一次摸牌、打牌，确认无釉光时也能看清牌面和选择状态。 | Keep cleanup on glaze shader failure. Check tile faces and selection during the first draw and discard without the glaze. |
| [桃溪县令](../PeachCreek/src/view.mjs#L130) | `setZIndex` | 继续用 2D 深度顺序联动行人、携带物和标记。人群交错时检查三层是否跟随同一人。 | Retain linked 2D depth changes for walkers, carried items and badges. Check that all three stay together as walkers cross. |
| [沙画江山](../SandScroll/src/view/play.mjs#L551) | `observeDisplay` | 保留托盘离场时清除长按和键盘状态的回调。拖动中切页再松手，确认新方块不会旋转。 | Keep the tray removal handler that clears held input and keys. Leave during a drag and release to check that the next piece does not rotate. |
| [锣鼓经](../OperaDrums/src/audio/sound.mjs#L80) | `createBrowserAudio` | 伴奏已交给 Worker 计算，播放仍由白鹭管理。比较选曲到首次敲击的延迟，保留 Worker 不可用时的回退。 | The worker prepares the backing track and Egret handles playback. Compare time to first strike with and without worker support. |
| [洗冤笔录](../InquestScrolls/src/view/type.mjs#L156) | `createParagraph` | 卷宗使用 CanvasKit 字体和段落缓存。若调度字形准备，分别测量首次打开长卷和第二次翻阅。 | Keep the CanvasKit font provider and paragraph cache. If scheduling glyph preparation, compare opening a long dossier for the first time with revisiting it. |
| [鲁班造桥](../LubanBridge/src/view/build.mjs#L623) | `observeDisplay` | 保留工作台离场时中断手势的处理。双指缩放或架桥到一半切页，返回后确认没有残留的手势。 | Keep workbench gesture cancellation. Leave during a pinch or a partial span and verify that returning starts with no held gesture. |
| [天穹轰炸](../SkyforgeBlitz/src/view/world-view.mjs#L86) | `preparePrograms` | 当前用简化水面预热风暴海特效。保留这条轻量路径，分别记录首发炮弹和首次爆炸的帧停顿。 | Keep the single-quad warm-up for the storm sea. Record frame stalls at the first shot and the first explosion separately. |
