# Tea Horse Road · 茶马古道

## 简介 · Introduction

《茶马古道》是一款基于[新白鹭引擎 7.7.0](https://github.com/cnedwin/Egret_rebuild)的 3D 越野运输游戏。三辆六轮货车、七十二捆普洱茶砖，从滇南茶山出发，过水车旁的浅滩、金沙峡谷的吊桥和梅里雪山的垭口，终点是高原驿站。你驾驶头车，另外两辆车自动跟随。赶时间送药材，稳住货箱运瓷器，或沿红旗拐进采茶小径，走法由你决定。

Tea Horse Road is a 3D off-road delivery game built with [Egret Rebuild 7.7.0](https://github.com/cnedwin/Egret_rebuild). Lead three six-wheel trucks carrying 72 bundles of Pu’er tea across a ford by a waterwheel, the suspension bridge over Jinsha Gorge and a snowy pass in the Meili Mountains. The other trucks follow your lead. Race the clock with a shipment of medicine, protect a crate of porcelain or follow the red flags into the tea gardens.

[在线试玩 · Play online](https://cnedwin.github.io/PortedGamesEgret/TeaHorseRoad/)

## 玩法 · How to play

| | 键盘 · Keyboard | 手柄 · Gamepad | 触屏 · Touch |
|---|---|---|---|
| 油门 · Throttle | W / ↑ | RT，或左摇杆向前 · RT or left stick forward | 右下「油门」按住 · hold Throttle |
| 定速 · Hold speed | W + Shift | — | 按住油门上滑并保持，松手取消 · slide up from Throttle and hold, release to cancel |
| 刹车、倒车 · Brake, reverse | S / ↓（停稳后继续按就倒车 · held at a standstill it reverses） | LT | 「刹车」按住 · hold Brake |
| 转向 · Steer | A / D，← / → | 左摇杆 · left stick | 左下方向滑条，松手回中 · the steering slider, centred on release |
| 喇叭 · Horn | H 或 E | Y | 「喇叭」 |
| 沿途捎货 · Pickups | 1 / 2 | LB / RB | 左上「稳送 / 快送」 · Steady / Express |
| 视角 · View | C | 右摇杆按下 · R3 | 「视角」 |
| 扶正 · Right the truck | R | Select | 翻车后出现「扶正」 · appears when rolled |
| 手刹 · Handbrake | 空格 · Space | X | |
| 暂停 · Pause | Esc / P | Start | 右上「Ⅱ」 |

手机请横屏游玩。支持的浏览器也可以在竖屏提示里点「横屏全屏」。· Play in landscape on phones. Supported browsers can also enter fullscreen landscape from the rotate prompt.

**驾驶与摄影 · Driving and photography**

- 按「视角」依次切换追车、驾驶室、越野和远眺。定速取当前时速为目标，范围为 16–60 km/h。松开油门或踩下刹车会取消定速，转向仍由你控制。遇到陡坡、浅滩或吊桥，按右上方的建议时速提前减速。
- 在「暂停」里选「摄影」，车队和货单计时一起暂停。拖动或用 WASD 环绕、升降，双指捏合或拉动「变焦」，用「光影」调整暮色。点「净屏」后用系统截图，轻点画面恢复界面，点「返回」继续开车。
- Cycle through Chase, Cab, Trail and Panorama with View. Speed hold targets your current speed, limited to 16–60 km/h. Release the throttle or apply the brake to cancel. Steer manually and slow down before a grade, ford or bridge using the speed guidance at the top right.
- Choose Photography from Pause to freeze the convoy and contract timer. Drag or use WASD to orbit and tilt, pinch or use Zoom to frame the truck, then adjust Dusk. Choose Hide and take a system screenshot. Tap the picture to bring back the controls and choose Back to resume driving.

**接单与换胎 · Contracts and tyres**

点右上角的「货单」，也可从「暂停」进入。每段出驿未满 80 米可以换单或换胎。中途两站的「整备与接单」也能调整。全路胎适合干路，泥地胎适合软路肩和涉水，雪地胎适合雪山。每段都有茶砖，搭运药材或瓷器仍需把茶送到。

Open the Manifest at the top right or from Pause. Change your contract or tyres before advancing 80 m into a leg, or visit the workshop at either intermediate post. Use all-terrain tyres on dry roads, mud tyres on soft shoulders and at the ford, and snow tyres in the mountains. Medicine and porcelain ride alongside the tea.

| 货单 · Contract | 到站条件 · Target at the next stop | 额外茶票 · Bonus vouchers |
|---|---|---|
| 普洱茶砖 · Tea | 至少 68 捆 · At least 68 bundles | 18 |
| 加急药材 · Express medicine | 三段分别限时 144、153、162 秒 · 144, 153 or 162 seconds by leg | 38 |
| 驿站瓷器 · Porcelain | 完好度至少 94% · At least 94% condition | 44 |

- **沿途捎货**　茶山、峡谷、雪岭各有一次顺路委托，货物、邀请位置和交货旗位置随旅程变化。茶青和山花蜜、陶罐和茶盐包、松茸和酥油各有运送要求。左上金条耗尽前可接单，驶过就略过。装货后开始考核，失手仍可继续送原单。
  - **稳送 +10 茶票**　按货单限速在路上平稳开完至少 75% 的捎货路段。采茶小径也算，打滑、超速和倒回重跑不计。青条满即达标，开到交货旗即可。
  - **快送 +16 茶票**　留意倒计时，在交货旗前最后 36 米内以 4–28 km/h 连续稳行 6 米。加急药材主单仍在计时。过吊桥先稳住车，出桥再减速。两种加赏都在下一驿带茶到站时入账。
- **鸣笛接力**　出驿后前三处鸣笛牌各有目标速度。控制车速，左上游标进入青色区且提示鸣笛后，按 H、手柄 Y 或点「喇叭」。每处到站加赏 2 茶票，三处全中共赏 10。错过仍能正常运货，倒车不能重领。
- **七枚路印**　初行、寻茶、听溪、穿峡、飞索、踏雪、云巅。按提示的速度区间沿指定路线前进，达标里程占该段至少 72% 就能取得路印，每枚到站加赏 12 茶票。「寻茶」走右侧双红旗指引的小径。倒车重跑不会重复计分，错过路印也能继续送货。
- **护货**　高速冲出路面、涉水过快、打滑和猛烈冲击都会损伤货物。到中途驿站，受损货箱可花 16 茶票加固，恢复最多 12 个百分点。遇到山匪注意路障，追上带走茶包的山匪可以夺回货物。遇到狼群按喇叭驱散。
- **存档与扎营**　溪畔驿和峡口驿可扎营。放置帐篷、篝火、驮马、茶箱、经幡杆或马灯，拖动手柄移动或旋转，拖空地环绕观察，再选「保存营地」。到站自动存档，继续旅程从最近驿站出发。终点按送达茶量结算。进度、茶票、路印、营地和设置保存在当前浏览器中。
- **Optional pickups.** Each journey offers a local load in the tea hills, gorge and snowfields. Choose a service before the gold bar runs out or drive past. The challenge starts at pickup. Missing it leaves the main contract in play.
  - **Steady +10 vouchers.** Drive at or below the posted speed on the road or tea trail for at least 75% of the section. Skidding, speeding and retracing a stretch earn no distance. Fill the green bar and reach the flag.
  - **Express +16 vouchers.** Beat the clock and hold 4–28 km/h for 6 continuous metres on the road within the last 36 m before the flag. A timed medicine order keeps counting down. Keep a steady speed across the bridge and brake after the exit. Both services pay at the next post when you deliver tea.
- **Caravan calls.** Match the speed at each of the first three horn signs. When the marker enters the green zone and the prompt appears, press H, gamepad Y or tap Horn. Each answer earns two vouchers at the next post, ten total for all three. Missing a call never blocks delivery.
- **Seven road seals** reward the opening run through tea country, the tea trail, ford, gorge bends, suspension bridge, snow climb and pass. Cover at least 72% of a marked section on its designated path within the indicated speed range. Each seal adds 12 vouchers at the next post. Follow the paired red flags to the right for the tea trail. Backtracking earns no extra distance. Missing a seal leaves the delivery open.
- **Protect the load.** Fast off-road driving, rushing through water, skidding and hard impacts damage the cargo. At an intermediate post spend 16 vouchers to restore up to 12 percentage points of condition. Watch for roadblocks, catch fleeing bandits to recover stolen tea and sound the horn to scatter wolves.
- **Checkpoints and camps.** At Creek Post and Gorge Post, place tents, fires, pack horses, chests, prayer flags and lanterns. Drag the handles to move or rotate pieces, drag empty ground to orbit, then save your camp. Arrivals save progress. Continue from the last post and see how much tea reaches the plateau. Progress, vouchers, seals, camps and settings stay in this browser.

## 引擎能力用在哪里 · Where each engine capability is used

下表列出主要引擎 API 和游戏中的使用位置。开发记录见 [ENGINE-NOTES.md](ENGINE-NOTES.md)。

The table links engine features to the code that uses them. See [ENGINE-NOTES.md](ENGINE-NOTES.md) for implementation notes.

| 能力 · Capability | 在游戏里 · In the game | 文件 · File |
|---|---|---|
| `@egret/engine/world3d` · `createSurfaceMaterial3D` (7.4) | 每车最多 24 捆茶。转弯和颠簸时，编织纹路跟随每一捆的朝向。 · Up to 24 tea bundles per truck keep their individual weave as the load turns and bounces. | `src/models/truck.mjs` |
| `@egret/engine` · `Graphics.beginRadialGradientFill` (7.5) | 寻茶支路的货单按实际车速亮灯。低于 12 公里/小时提示加速，高于 48 提示减速，范围内显示青灯。 · On the tea trail the order card signals acceleration below 12 km/h and braking above 48. It glows turquoise in range, using unrounded speed. | `src/ui/hud.mjs` |
| `createPhysicsWorld3D` + `createVehicle3D` | 三辆车：复合形状车身、六个射线车轮（悬挂、转向、六驱）；地块的三角网碰撞体、路边树干石头、吊桥桥面是静态刚体，山匪横在路上的木头是动态刚体 · three trucks, each a compound chassis on six ray wheels with suspension, steering and six-wheel drive; terrain tiles, trunks and boulders and the bridge deck are static bodies, the logs the bandits fell across the road dynamic ones | `src/play/convoy.mjs`, `src/world/land.mjs`, `src/world/flora.mjs`, `src/world/landmarks.mjs`, `src/play/threats.mjs` |
| `createHeightField3D` + `createTerrain3D` + `createTerrainStream3D` | 4.6 公里的路两侧，192 米一块的地形随车流式加载（高度和图层权重在 Worker 里算），分块按距离换 LOD；四层地面材质（草、土路、岩石、雪）；远处 12 公里的群山是一整块低精度地形 · terrain streamed in 192 m tiles along 4.6 km of road (heights and layer weights computed in workers), chunks switching LOD by distance; a four-layer ground (grass, earth road, rock, snow); the far mountains are one 12 km low-detail terrain | `src/world/land.mjs`, `src/world/geography.mjs`, `src/world/tileWorker.mjs` |
| `createNavMesh3D` + `createNavCrowd3D` | 每处埋伏把那一片地形铺成导航网格，陡坡、河面、树干石头下的三角形关掉；山匪和狼是一群导航体，追最近的车、绕开障碍、彼此让开 · each ambush lays its stretch of ground as a navigation mesh with steep, wet and blocked triangles switched off; bandits and wolves are crowds of agents that run for the nearest truck round the obstacles and out of each other's way | `src/play/threats.mjs` |
| `createRagdoll3D` | 被车撞到的山匪带着车速倒成布娃娃（十一个部件、锥形和铰链关节） · a bandit hit by a truck falls as a ragdoll carrying its speed (eleven parts, cone and hinge joints) | `src/play/threats.mjs`, `src/models/figures.mjs` |
| `Bone3D` + `Skeleton3D` + `createAnimationClip3D` + `AnimationMixer3D` | 山匪和狼是蒙皮网格，跑、站、扑抢的动作是代码写出的关键帧剪辑，交叉淡入淡出 · bandits and wolves are skinned meshes; running, standing and grabbing are key-framed clips written in code, cross-faded | `src/models/figures.mjs` |
| `createCloth3D` | 每辆车的篷布（钉在车上、搭在货堆上，被风和车速吹动，狼能扯开绑绳）；驿站、吊桥、垭口和白塔上的经幡 · each truck's tarp (tied to the truck, lying over the load, lifted by the wind of its going, its ties torn loose by wolves); the prayer flags at the stations, the bridge, the pass and the stupa | `src/play/effects.mjs`, `src/world/landmarks.mjs` |
| `createRope3D` | 车身捆绳、按吊杆位置成形的主悬索和两侧随绳柱分段固定的动态扶手索 · Truck lashings, shaped suspension cables and simulated handrails pinned to posts | `src/play/effects.mjs`, `src/world/landmarks.mjs` |
| `createDecal3D` | 车轮压过地面留下的车辙（地形的 `createDecal`）；蹚水和在土路上快跑时溅到车身上的泥点（直接对车身网格用 `createDecal3D`） · tyre tracks pressed into the ground (the terrain's `createDecal`); mud flung onto the trucks' bodies through water and at speed on earth (`createDecal3D` on the body mesh) | `src/play/effects.mjs` |
| `Font3D` + `createTextGeometry3D` | 驿站石碑、路牌、牌坊和垭口石碑上的立体字；字形由 `tools/make-glyphs.py` 按笔画画出 · the raised letters of the station steles, the road signs, the gate and the pass; the glyphs are drawn stroke by stroke by `tools/make-glyphs.py` | `src/art/font.mjs`, `src/models/buildings.mjs` |
| `createAudioListener3D` + `createPositionalAudio3D` | 听者挂在相机上；每辆车的发动机（音高随车速）和马铃、浅滩和河谷的水声都在场景里定位；喇叭、狼嚎、吆喝、撞击在发生处响起 · the listener rides on the camera; each truck's engine (pitched by its speed) and bells, and the water at the ford and in the gorge are placed in the scene; the horn, howls, shouts and knocks sound where they happen | `src/audio/soundscape.mjs` |
| `createScreenMarkers3D` | 下一个驿站和队友车的原生投影，离屏驿站在当前最大安全区内缩之外贴边 · native route/convoy markers; off-screen stations clamp using the largest safe-area inset | `src/ui/markers.mjs` |
| `createWorld3DOverlay` | 所有 2D 界面（标题、HUD、触屏控件、卡片）画在 3D 画面上的引擎 2D 舞台里；按在空白处的拖动交给 3D 画布（扎营时转相机、拖手柄） · the whole 2D interface (title, HUD, touch controls, cards) is drawn on the engine's 2D stage over the 3D picture; drags on empty parts go to the 3D canvas (turning the camp camera, dragging the handles) | `src/main.mjs`, `src/ui/*.mjs` |
| `fit: expand`, `game.screen.safe`, `game.onScreenChange` | 单一 1066×600 横版设计，随 3D 画布扩展舞台；以当前安全区摆放 HUD、触控键和卡片，保留转屏时的控件及营地状态，不重建叠加层。 · One expanding landscape overlay; safe-area anchors, persistent cards, controls and camp state through rotation | `src/main.mjs`, `src/ui/hud.mjs`, `src/ui/card.mjs`, `src/ui/screens.mjs` |
| `createBrowserSemantics().sync({width,height})` | 同一个语义投影跟随逻辑舞台尺寸变化及更新的节点边界 · update logical projection dimensions in place | `src/main.mjs` |
| `verify --screens --play` | 九种屏幕（含 873×325 折叠屏外屏）模拟实际 UI 路线；3D 叠加层的原生命中收据检查安全区、点击大小及间距，并独立核对真实语义与 CSS 边界 · nine device profiles, including the folded cover, with native overlay hit rectangles and independent semantic/CSS geometry checks | `test/play.mjs`, `test/rotation.mjs`, `QUALITY.md` |
| `createTransformControls3D`（其手柄即 `TransformGizmo3D` · whose handles are a `TransformGizmo3D`）+ `createOrbitControls3D` | 扎营：移动、旋转营地物件，带吸附；相机绕营地转 · the camp: moving and turning pieces with snapping; the camera circling the yard | `src/play/camp.mjs` |
| `serializeScene3D` + `deserializeScene3D` | 营地写成场景文档存进存档，下次路过时读回来摆好；物件的几何按名字存（`geometryKey` / `resolveGeometry`） · the camp is written as a scene document into the save and read back on later journeys, its pieces' geometries stored by name | `src/play/camp.mjs`, `src/main.mjs` |
| `createWater3D` | 沿水流扰动法线，浅滩显示卵石、光斑和轮下尾迹，深度控制阻力与抓地，精细档开启可见水面反射 · River, ford and lake with depth-dependent drag, grip and spray, plus reflections on visible water on High | `src/world/water.mjs`, `src/play/drivetrain.mjs`, `src/play/effects.mjs` |
| `createTrail3D` | 后轮扬起的车尘，颜色随地面（土黄、雪白），在水里和慢速时消失 · dust behind the rear wheels, coloured by the ground (earth, snow), gone in water and at low speed | `src/play/effects.mjs` |
| `createGpuParticles3D` | 雪山段的飘雪、涉水的水花、撞倒山匪扬起的尘土 · falling snow in the mountains, spray at the ford, dust when a bandit goes down | `src/play/effects.mjs` |
| `createAtmosphere3D` | 高度雾和光束作为后期，三段路各有雾色和浓度，最后一段渐入黄昏 · height fog and light shafts as a post pass, with each leg's colour and density, and dusk over the last stretch | `src/world/sky.mjs` |
| `createUiRoot` | 设置、暂停、驿站、扎营和结算卡片：一列行由托管界面准备、量高、一步提交 · the settings, pause, station, camp and ending cards: a column of rows prepared, measured and committed by the managed UI | `src/ui/card.mjs` |
| `createActionControl` | 货单、摄影净屏、按住操作的油门与刹车踏板 · Manifest, photo controls and press-and-hold pedals | `src/ui/kit.mjs`, `src/ui/hud.mjs` |
| `createRangeControl` | 松手回中的转向、音量、摄影变焦与光影滑条 · Spring-centred steering, volume, photo zoom and dusk sliders | `src/ui/hud.mjs`, `src/ui/kit.mjs`, `src/ui/postcard.mjs` |
| `createSelectionGroup` | 画质选择、触屏按键显示、营地物件和手柄模式的单选 · choosing the picture quality, the touch controls, the camp piece and the handle mode | `src/ui/kit.mjs`, `src/main.mjs` |
| `createToggleControl` + `createControlKeys` | 音乐开关及键盘操作 · Music toggle and keyboard interaction | `src/ui/kit.mjs` |
| `parseBitmapFont` + `createBitmapText` | 速度表、里程表和车上剩下的茶；字页在画布上画出 · the speedometer, the odometer and the tea aboard; the font page is painted on a canvas | `src/art/hudfont.mjs`, `src/ui/hud.mjs` |
| `createUiSemantics` + `createBrowserSemantics` | 一棵语义树投影到页面：按钮、滑条、开关、单选组、对话框（模态）、状态播报（地名、茶、时速、字幕） · one semantic tree projected into the page: buttons, sliders, switches, radio groups, modal dialogs, and a status with the place, the tea, the speed and the subtitles | `src/main.mjs`, `src/ui/*.mjs` |
| `createSaveStore` | 旅程检查点、货单、轮胎、货物完好度、茶票、路印、营地和设置 · Checkpoints, contract, tyres, cargo condition, vouchers, seals, camps and settings | `src/saves.mjs`, `src/main.mjs`, `src/play/dispatch.mjs` |
| `createBrowserVideo` | 结尾短片（21 秒，使用游戏内场景录制，按需加载 WebM 或 MP4）· the closing film (21 s, captured in-game and loaded on demand as WebM or MP4) | `src/ui/screens.mjs`, `media/` |
| `@egret/engine/web/gamepad` | 手柄的扳机、摇杆和按键；撞人时震动 · the pad's triggers, sticks and buttons; rumble on a knock | `src/play/input.mjs` |
| `createInputActions` + `bindBrowserInputActions` | 键盘命名动作与触屏、手柄输入合并，定速按车速误差调节油门和制动 · Named keys combine with touch and gamepad input. Hold speed regulates throttle and braking | `src/play/input.mjs`, `src/play/pace.mjs`, `src/ui/hud.mjs` |
| `createWorld3DApp` | 渲染后端、画质、色调映射和帧循环 · Graphics backend, quality settings, tone mapping and frame loop | `src/main.mjs`, `src/world/presentation.mjs` |
| `createFollowCamera3D` | 三种车外跟随镜头，驾驶室用车身局部视点。摄影单独控制环绕、变焦与光影 · Three exterior chase views and an eye point inside the cab. Photo mode has independent orbit, zoom and lighting controls | `src/play/lens.mjs`, `src/models/cockpit.mjs`, `src/ui/postcard.mjs`, `src/main.mjs` |
| `CatmullRomCurve3D` | 路的中线：38 个控制点的向心 Catmull-Rom 曲线，每 2 米取样 · the road's centre line, a centripetal Catmull-Rom curve through 38 points sampled every 2 m | `src/world/route.mjs` |
| `InstancedMesh3D` + `createGeometryBuilder3D` | 茶垄和树木按地块与距离切换模型，路肩草石按 48 米分段剔除。货车、驿市、溪畔水车和吊桥构件用合并网格或实例绘制 · Tile and distance LOD for tea and trees, 48 m culling sections for grass and gravel, merged meshes or instances for trucks, markets, the waterwheel and bridge fittings | `src/world/flora.mjs`, `src/world/verge.mjs`, `src/models/*.mjs` |

## 素材 · Assets

- **车队与驾驶室 · Trucks and cab**　三辆车的车体、驾驶室和货物由 `src/models/truck.mjs`、`cockpit.mjs` 使用白鹭几何体和实例生成。The trucks, cab interior and cargo use Egret geometry and instances.
- **植被 · Foliage**　`tools/grow-plants.mjs` 生成近景茶丛、阔叶树、云南松和雪山冷杉的四个 GLB。每种使用一张内嵌的 256×256 透明裁切图集。茶树用三圈枝叶围绕暗色树冠，茶垄沿局部坡度弯曲，远景合并成起伏的长垄。The offline generator produces four near-field GLBs for tea, broadleaf trees, pines and firs. Each uses one embedded 256×256 alpha-tested atlas. Distant plants use simpler geometry.
- **驿站与桥梁 · Posts and bridge**　`assets/models/` 里的三座驿站正厅、马棚、牌坊、桥塔、桥板和河岸岩石使用为本项目制作并拟合的 Tripo GLB。茶摊、竹篱、水车、吊杆和积雪标杆由游戏生成。The three halls, stable, gate, bridge towers, planks and riverbank rocks are fitted Tripo assets. The game builds the tea stall, bamboo fences, waterwheel, hangers and snow markers.
- **地形 · Terrain**　`tools/bake-road.mjs` 从地形和纹理函数烘焙 12 公里远山高度数据与六张地表贴图，保存在 `assets/terrain/`。The terrain baker writes a 12 km relief map and six ground textures to `assets/terrain/`.
- **字形与影音 · Lettering and media**　`tools/make-glyphs.py` 生成立体字形，`src/audio/synth.mjs` 合成音乐和音效。载入插画为 `assets/dawn-convoy.webp`，结尾短片为游戏内录制。The glyph tool draws the 3D lettering. Music and sounds are synthesized. The loading illustration is `assets/dawn-convoy.webp`. The ending was captured in-game.

## 开发 · Development

在仓库根目录启动静态服务器。Start a static server at the repository root.

```sh
python3 -m http.server 8000
```

[默认生产包 · Production](http://localhost:8000/TeaHorseRoad/) · [直接运行源码 · Source](http://localhost:8000/TeaHorseRoad/?source=1) · [茶山岔口 · Tea trail entrance](http://localhost:8000/TeaHorseRoad/?source=1&s=405&touch)

| 参数 · Query | 用途 · Purpose |
|---|---|
| `source=1` | 从 `src/main.mjs` 启动。Worker 共用打包入口，改动 Worker 或依赖后请重新构建 · Run the source entry. Both modes share bundled workers, so rebuild after editing their source or dependencies. |
| `quality=low`, `medium`, `high` | 本次指定画质 · Override the quality preset |
| `s=1500` | 从道路里程 1500 米直接进入驾驶 · Start driving at 1,500 m |
| `touch`, `quiet`, `film` | 分别显示触屏控件、跳过开场字卡、进入片尾录制模式 · Show touch controls, skip the opening cards or enter film capture mode, respectively |

在 `TeaHorseRoad/` 目录执行下列命令。改动源码、引擎、地形或模型后，先用 esbuild 0.28.2 重新打包，再跑测试。打包脚本更新 `index.html`、三个 Worker、游戏入口和 `bundle/manifest.json`。浏览器测试需要 Playwright 和 Chromium，输出目录由测试创建，请传入一个尚不存在的路径。

Run these commands in `TeaHorseRoad/`. After changing source, engine, terrain or models, rebuild with esbuild 0.28.2 before testing. The bundler updates the HTML entry, three workers, game modules and manifest. The browser test requires Playwright and Chromium. Give it a new output directory for screenshots and the JSON report.

```sh
node tools/bundle.mjs
node --test test/*.test.mjs
node test/caravan.mjs "../../tea-road-check-$(date +%Y%m%d-%H%M%S)"
node test/expedition.mjs "../../tea-road-expedition-$(date +%Y%m%d-%H%M%S)"
```

Mac 上装有 Edge 时，可在浏览器测试命令前加 `TEA_METAL=1`，使用 Edge 的 Metal 渲染路径。On a Mac with Edge installed, prefix the caravan or expedition command with `TEA_METAL=1` to use Metal.

仅在需要重制对应素材时运行。Run the relevant generator only when remaking its assets.

```sh
node tools/grow-plants.mjs   # Node 22+
node tools/bake-road.mjs     # Playwright + Chromium
python3 tools/make-glyphs.py # shapely
node tools/make-ending.mjs http://localhost:8000/TeaHorseRoad/  # Playwright + FFmpeg
```

## 已验证 · Verified

- 白鹭 7.5.0 · 在 Windows 的无头 Chromium 156（WebGL2、SwiftShader）中单独绘制并回读装满茶捆的货车。此项未覆盖真机性能。 · On Windows, headless Chromium 156 with WebGL2 and SwiftShader rendered the loaded truck in isolation and read back the pixels. Device performance was outside this check.

- **云巅之路 · Above the Clouds**　白鹭 7.2.6 本地生产包通过 77 项 Node 测试。Mac 上的 Edge 自动驾驶三车完成全程，送达 72/72 捆，集齐 7/7 路印，经过片尾与结算后可重新出发。iPhone Safari 分段驾驶，Edge 双指转向与定速、视角切换和摄影变焦通过。见 [测量方法及限制](QUALITY.md)。The Egret 7.2.6 local build passed 77 Node tests. The automated Mac Edge journey delivered 72 bundles with all seven seals and returned to a fresh journey. Physical iPhone tests covered individual stages in Safari and simultaneous touch input, camera switching and photo mode in Edge.

- `node --test test/*.test.mjs`：路（长度、坡度、驿站与埋伏的次序、路面高度）、存档、合成声音、引擎副本的 import map。 · The Node tests: the road, the save, the synthesized sound and the engine copy's import map.
- iPhone 15 Pro Max / iOS 27.2.1 / Safari 27.2 真机自动切横屏后，Safari 为「出发」「跳过开场」和油门分别分配了真实负数触点 ID。进入驾驶后长按油门 1.35 秒，车队沿路线推进 13.07 米。 · On a physical iPhone, Safari supplied a negative pointer ID for each of the three touches after automated rotation. The convoy advanced 13.07 m during a 1.35 s throttle press. [真机验收 · Device verification](QUALITY.md)
- 无头 Chromium（SwiftShader 软件渲染）：自动驾驶从出发跑到结局，没有控制台错误；手机横屏触屏模拟（844×390）下踏板、方向滑条、喇叭可用，能开到第一个驿站；营地存档后刷新能读回。这些在提交 `0899e4a` 上跑过。 · In headless Chromium with software rendering: an autopilot journey from the start to the ending with a clean console; touch on an emulated phone held sideways (844 × 390) driving to the first station; a saved camp read back after a reload — run at commit `0899e4a`.
- GitHub Pages 上的线上页面在 `0899e4a` 部署后打开、开始并能驾驶。 · The live page on GitHub Pages opened, started and drove after `0899e4a` was deployed.
- 升级到引擎 `8637ace` 后，在本地无头 Chromium（SwiftShader）里：自动驾驶从起点跑到结尾短片（经过两个驿站和沿路的埋伏），没有控制台错误；开出 370 米后车上篷布和捆绳的包围球仍在车上，跟车视角和升级前的截图一致；标题画面的「设置」、Esc 暂停都能直接打开卡片（宽屏和 844×390 触屏）；扎营时拖手柄移动物件、相机不动，拖空白处转相机；营地保存后刷新能读回。 · After the move to engine `8637ace`, in local headless Chromium with software rendering: an autopilot run from the start to the closing film, through two stations and the ambushes, with a clean console; tarps and lashings still bounded on their trucks after 370 m, the chase view matching the pictures from before; Settings and Esc opening their cards at once (wide and 844 × 390 touch); camp handles moving a piece with the camera still, and empty ground turning it; a saved camp read back after a reload.

- `72be497` 升级与原生屏幕适配：指定正式文件 3/3 字节一致，Node 36/36，官方浏览器 7/7，普通八屏 8/8、流程八屏 8/8（59 检查点和 291 项活动控件边界），四状态双向旋转 4/4。触屏最小实测边长 45.00 CSS px，首站与营地正常保存，未修改规则。软件渲染，使用隔离的驿站接近段测试定位；未进行真机 GPU 测试。详见 [QUALITY.md](QUALITY.md)。 · Official patch-free engine, eight device profiles, route/rotation and persistent control geometry checked with software rendering; no hardware claim.

- #278 实际公开版的 PC RTX 5090 / Edge 与三星 Fold7 / Chrome 确认四状态转屏、输入、营地保存及刷新；专项发现的矮横屏设置、续档标题及窄桌面字幕问题已在候选布局中修正。40/40 Node、8/8 短屏软件检查点通过，真机公开回归区别报告。 · Real public-device observations and the targeted short-screen repair, separate from software results; see [QUALITY.md](QUALITY.md).

- `2fbe556`（引擎 #535）正式副本：旧运行时 `0a8da42e` 搭配新增的 873×325 外屏规格时，驾驶 HUD 原生报告 5/6 项，遗漏「方向 Steering」。本次正式九屏路线 9/9、总检查点 66，63 个普通检查点独立核对 328 项原生命中矩形与语义/CSS 边界；3 个转屏提示检查点的 6 项底层标题收据另计。无安全区、目标大小或间距告警，触屏命中最小边长约 45.00 CSS px。无头 Chromium（SwiftShader）与定位到首站附近的路线测试，并非真机或全程自然驾驶。见 [QUALITY.md](QUALITY.md) 及 [原生收据摘要](test/evidence/native-control-receipts.json)。 · Official engine #535; the prior runtime with the new cover profile missed one steering target. All nine simulated routes passed, with 328 independently cross-checked controls and six underlying title receipts counted separately; no safe-area, size or spacing findings. The minimum touch hit is about 45.00 CSS px. Software rendering and a near-station route fixture, not a physical device or complete natural drive.

## 已知问题 · Known issues

- 受限网速下首次载入仍较慢，见 [L1](QUALITY.md)。重试会回到上次到站存档，本段未结算的路印和里程会丢失。 · First load is still slow on a throttled connection. See [L1](QUALITY.md). Retrying restores the last post, without unbanked progress or seals from this leg.
- [QUALITY.md](QUALITY.md) 按测试环境记录历史验收结果。软件渲染的帧时间只代表该测试环境，真机表现需看对应设备和版本的记录。[QUALITY.md](QUALITY.md) records earlier checks by environment. Check the results for the relevant device and build when assessing performance.

## 已解决 · Solved

- **语言与恢复**　从标题选择 English 或 Chinese，链接可携带 `?lang=en`。切换语言保留存档里的轮胎、货单和营地。场景模型整组失效时，可重试或选用简化场景。模块未能载入时，启动页也提供重试。 · **Language and recovery** — choose English or Chinese on the title, or share a link with `?lang=en`. Saves retain tyres, contracts and camp layout. If all roadside models fail, retry or drive with simpler scenery. The startup screen can also retry a missing game module.
- **并行准备**　先让界面和地形同时准备。支持并行链接时，每批最多四个程序，每批之间保留一次绘制机会。所有批次结束后才开放驾驶。 · **Preparation** starts the overlay alongside the terrain. On parallel drivers, groups of up to four programs can link concurrently, with a frame between submissions. Driving stays locked until all groups settle.

- 引擎 [#535](https://github.com/cnedwin/Egret_rebuild/pull/535) 已补齐折叠屏外屏规格和 World3DOverlay 原生控件检查（ENGINE-NOTES 第 30 条），没有再用独立语义收据代替原生报告；语义与 CSS 边界检查保留作回归。 · Engine #535 adds the folded-cover profile and completes the overlay control reporting used here; independent semantic checks remain as regression assertions, not a substitute for native receipts.

- 引擎 #524/#525 已正式支持 Worker 碰撞体交还与 2D 宿主启动/恢复的着色器批处理，旧两处本地补丁不再保留（ENGINE-NOTES 25、26）。 · Official #524/#525 replace both carried patches with engine implementations.

- 车上的篷布和捆绳开出几十米后消失：引擎布料与绳子的网格包围球不随顶点更新，被视锥剔除。先是关掉这几块网格的剔除；引擎 #425 修好后，升级到 `8637ace` 时恢复了默认剔除（ENGINE-NOTES 第 1 条）。 · Tarps and lashings vanished a few dozen metres on: the cloth and rope meshes kept stale bounds and were culled. At first those meshes were not culled; since engine #425 fixed the bounds, the move to `8637ace` put the usual culling back (ENGINE-NOTES item 1).
- 升级到 `8637ace` 时去掉的其他绕过办法：建卡片前等一次投递结束（第 20 条）、拖手柄时关掉轨道相机（第 21 条）、自己留着发动机声的节点改音高（第 15 条）、自己装 `AudioBuffer`（第 16 条）；营地几何按名字存（第 22 条）。 · Other workarounds dropped in the move to `8637ace`: waiting out the delivery before a card (item 20), switching the orbit camera off while a handle drags (item 21), keeping the engine sound's node to re-pitch it (item 15), filling an `AudioBuffer` by hand (item 16); and the camp's geometries are now saved by name (item 22).
- 吊桥主索在桥下打折、捆绳松垮：`slack` 是多出来的比例，不是长度倍数（ENGINE-NOTES「绳子的 `slack`」）。 · The bridge cables folded under the deck and the lashings hung loose: `slack` is the extra share, not a length factor.
- 篷布和经幡缩成一团：`Cloth3D` 的 `right` / `down` 是整条边。 · The tarps and flags collapsed: `right` and `down` of `Cloth3D` are whole edges.
- 低画质一帧 630 万个三角形：草木改成按地块、按距离切换远近两种精度。 · 6.3 million triangles a frame on Low: plants switch between a near and a far shape by tile and distance.
- 车在吊桥上翻下峡谷后扶正到谷底：桥两边加了路缘，扶正时取路面高度。 · A truck fallen off the bridge was righted at the bottom of the gorge: the deck has kerbs, and righting takes the road's height.

## 未完成 · Unfinished

- 仍需在中端安卓机上测长途驾驶和持续发热。iPhone 已进行分段测试，完整行程用 Mac 自动驾驶验证。Extended runs and thermal measurements on mid-range Android hardware remain open. The iPhone checks cover individual legs and the complete run used automated driving on a Mac.

## 目录结构 · Layout

| 目录 · Folder | 内容 · Contents |
|---|---|
| `src/world/` | 路线、地形与植被流送、云层、水面、驿站与吊桥 · Route, terrain and vegetation streaming, clouds, water, posts and bridge |
| `src/play/` | 车队、驱动与定速、镜头、货单、路印、险情、营地与剧情 · Convoy, drivetrain, speed hold, cameras, contracts, seals, hazards, camps and story |
| `src/models/` | 车身、驾驶室、人物、植被、建筑与沿途陈设 · Vehicles, cockpit, characters, plants, buildings and roadside props |
| `src/ui/` | HUD、仪表、控制、摄影和对话框 · HUD, gauges, controls, photo mode and dialogs |
| `src/audio/`, `src/art/` | 音频合成、贴图与字形 · Audio synthesis, textures and glyphs |
| `assets/`, `media/` | 模型、地形、载入插画和片尾视频 · Models, terrain, loading art and closing film |
| `test/`, `tools/` | 回归测试、素材制作和打包工具 · Regression tests, asset generators and bundler |
| `bundle/`, `vendor/` | 生产包和[引擎副本](vendor/SOURCE.md) · Production build and [vendored engine](vendor/SOURCE.md) |

## 引擎副本 · Engine copy

在仓库根目录运行以下命令，从共享快照还原本地引擎。 · Run this at the repository root to restore the local engine from the shared snapshot.

```sh
node tools/engine-files.mjs hydrate --game TeaHorseRoad
```

引擎副本取自 [Egret_rebuild](https://github.com/cnedwin/Egret_rebuild) 提交 `8bf75d8048779bd53515ecd39a01f39942d65e81`（v7.7.0），包含 Safari 负数触点修复。引擎仓库的 `tools/vendor-game.mjs` 生成副本，来源和入口见 [vendor/SOURCE.md](vendor/SOURCE.md)。

The copy includes the signed Safari pointer fix in [Egret_rebuild](https://github.com/cnedwin/Egret_rebuild) commit `8bf75d8048779bd53515ecd39a01f39942d65e81` (v7.7.0). The engine's `tools/vendor-game.mjs` generates the copy. [Engine source and entry points](vendor/SOURCE.md)

入口 · Entries: `@egret/engine`, `@egret/engine/world3d`, `@egret/engine/webgl2/world3d`, `@egret/engine/webgpu/world3d`, `@egret/engine/bitmapfont`, `@egret/engine/ui`, `@egret/engine/ui/semantics`, `@egret/engine/web/semantics`, `@egret/engine/kit`, `@egret/engine/web/kit`, `@egret/engine/web/game`, `@egret/engine/web/video`, `@egret/engine/web/gamepad`, `@egret/engine/input/gamepad`, `@egret/engine/text`, `@egret/engine/web/text`, `@egret/engine/web/screen`, `@egret/engine/web/pointer`, `@egret/engine/webgl2`, `@egret/engine/display`.
