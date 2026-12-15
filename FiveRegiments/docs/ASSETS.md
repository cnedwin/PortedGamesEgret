# 帝国竞技场 · 素材来源 · Imperial Arena · Where the assets come from

人物、战马、场景物件由项目内的脚本建模，制作时无需调用在线生成服务。保留的绑定数据、动作库、天空和材质来源列在下方。

Project scripts build the character, horse and prop models locally. The following sections credit the retained skeletons, motion libraries and environmental source maps.

## 人物、战马与场景物件 · Fighters, horse and scenery

- [人物和战马生成器](../tools/assets/imperial/README.md)重建网格、法线、UV、蒙皮权重、逆绑定矩阵和材质。羽林卫、陷阵营、银翎卫为成年男性，虎步、武射史为成年女性。每个角色有独立的脸型、发式或头盔和甲衣。 · The character generator builds new meshes, normals, UVs, skin weights, inverse bind matrices and materials for three men, two women and the horse.
- 骨架沿用早期 [Tripo](https://www.tripo3d.ai/terms) 绑定的人形（`rig-v3.0`，`spec=unreal`）与四足（`rig-v2.5`，`rig_type=quadruped`）骨架。重建时，从已提交的 `*-high.glb` 读取节点层级、绑定姿态和关节顺序，保留这些文件作为输入。 · The high-tier GLBs contain the hierarchy, bind pose and joint order from the original Tripo humanoid and quadruped rigs. Keep those files as skeleton inputs.
- [场景生成器](../tools/assets/courtyard/README.md)离线生成 32 类物件和县城校场的晨光、水洼与泥地贴图。高、中、低三档分别建模，八个场景沿用原有文件名。 · The scenery generator builds 32 props in three tiers plus the county dawn and wet clay maps. All eight locations keep their asset filenames.

| 文件 · Files | 内容 · What |
|---|---|
| `assets/characters/{yulin,tiger,vanguard,plume,archer}-{high,mid,low}.glb` | 五营的人物，带骨骼 · the five fighters, rigged |
| `assets/characters/horse-{high,mid,low}.glb` | 披甲战马（马铠、马鞍、辔头），四足骨骼 · the armoured horse, rigged |
| `assets/props/*-{high,mid,low}.glb` | 门阙、城墙、亭台、军帐、车马、石桥、花木等。旧文件名 `ballista`、`trebuchet`、`juma`、`rack` 依次对应仪灯、高台、木屏和挂架 · gates, ramparts, pavilions, tents, carts, bridges and trees. Legacy filenames now map to ceremonial lamps, a raised platform, timber screens and fabric stands respectively. |

## 动作 · Motion

- 来源：卡内基梅隆大学图形实验室动作捕捉库 [CMU Graphics Lab Motion Capture Database](http://mocap.cs.cmu.edu/)。使用的是转成 GLB 的版本 [codepawl/cmu-mocap-glb](https://huggingface.co/datasets/codepawl/cmu-mocap-glb)。按该库的[说明](http://mocap.cs.cmu.edu/faqs.php)，数据可以自由使用（包括商业用途），不可原样转售数据本身。 · From the CMU Graphics Lab Motion Capture Database, in the GLB conversion codepawl/cmu-mocap-glb. Per the database's FAQ the data may be used freely, commercially included, but not resold as raw data.
- 致谢原文 · Credit, as the database asks: *The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.*
- 用到的片段（[`tools/assets/clips.json`](../tools/assets/clips.json)）：站立 140_06（第 536–666 帧）、走 02_01（60–124）、跑 16_35（18–66）、后退 111_01（52–130）、侧移 113_18（252–328，另一侧为镜像）。 · Clips used: idle 140_06, walk 02_01, run 16_35, back 111_01, side step 113_18 (mirrored for the other side).
- 处理：[`tools/retarget.mjs`](../tools/retarget.mjs) 离线重定向到每个人物的骨架，输出 `assets/motion/<营>.json` 和 `.bin`。 · Retargeted offline by `tools/retarget.mjs` into `assets/motion/<regiment>.json` and `.bin`.
- 幻想演出与卡通受击剪辑：Kay Lousberg 的 [KayKit Adventurers Character Pack 1.0](https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0)，源为作者分发的 `Mage.glb`；[CC0 原授权](../assets/motion/stylized/LICENSE.txt)、来源与 SHA256 记录见 [SOURCE.json](../assets/motion/stylized/SOURCE.json)。 · Stylized fantasy display and cartoon reaction clips from KayKit Adventurers 1.0 by Kay Lousberg, used under CC0. The original license and source fingerprints are retained.
- 使用 [import-stylized-motion.mjs](../tools/import-stylized-motion.mjs) 只转换经过选用的 9 个已制作剪辑，不分发源模型；保留 22 骨的目标索引，18 骨直接对应，未对应的保持原始姿态。位置与缩放通道不作为玩法数据。 · Only the selected authored animation tracks are converted into the compact per-role library; independent of game positions and rules.
- 独立补充：作者发布的 [Motifect Fantasy & Magic Motion Pack v1.0](https://motifect.itch.io/motifect-fantasy-magic-motion-pack)，21 条经过选用的幻想及非战斗骑乘展示片段，源动作由 Motifect AI 生成并由作者发布。原许可允许个人和商业项目使用，不允许把原始文件作为独立产品再分发或转售；仅分发本游戏重定向、采样后的骨骼数据。许可证原文及来源哈希见 [LICENSE.txt](../assets/motion/independent/LICENSE.txt) / [SOURCE.json](../assets/motion/independent/SOURCE.json)，转换工具为 [import-independent-motion.mjs](../tools/import-independent-motion.mjs)。 · Derived project-local motion data, not the original standalone pack or raw animation files.
- 独立卡通情绪反应来自 [Mesh2Motion 固定版本](https://github.com/Mesh2Motion/mesh2motion-app/tree/2d3d1ff03247d9e7e830d1ae375653da4e2146e2)，作者项目的 CC0 许可见 [LICENSE-CC0.MD](../assets/motion/reaction-art/LICENSE-CC0.MD)，精确来源见 [SOURCE.json](../assets/motion/reaction-art/SOURCE.json)。 · A selected CC0 cartoon expression, retargeted using [import-reaction-art.mjs](../tools/import-reaction-art.mjs).
- 每套座姿库 31 个独立数据片段由 [compose-seated-motion.mjs](../tools/compose-seated-motion.mjs) 离线生成，保留源座姿的实际下肢变化、原有鞍座锚点与无根位移；[SOURCE.json](../assets/motion/seated/SOURCE.json) 明确混合源许可，不将整体误标 CC0。 · Independently encoded seated composites with explicit source provenance and mixed license terms; no raw source package distributed.
- 出手、格挡、踢、拉弓、技能、受击、倒地不是动作捕捉，由 `src/view/figure.mjs` 和 `src/view/duel-motion.mjs` 组合姿态。 · These modules compose the gameplay poses for attacks, guards, skills and reactions.

## 天空与材质 · Skies and materials

环境基础图来自 [Poly Haven](https://polyhaven.com/)，[CC0](https://polyhaven.com/license) 许可（公有领域，无需署名，这里仍列出）。[`tools/assets/textures.mjs`](../tools/assets/textures.mjs) 把 HDRI 色调映射成 2048×1024 的 JPEG 全景图，材质的颜色和法线缩到 1024、AO/粗糙度/金属度缩到 512。

The base environment maps come from Poly Haven under CC0. `tools/assets/textures.mjs` tone-maps the HDRIs to
2048 × 1024 JPEG panoramas and resizes the material maps (colour and normal 1024, AO/roughness/metal 512).

| 场景 · Place | 天空 · Sky |
|---|---|
| 县城校场 · County drill ground | `county_dawn`，基于 · adapted from [Kloofendal 48d Partly Cloudy (Pure Sky)](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) |
| 桃林溪畔 · Peach grove | [Kloppenheim 06 (Pure Sky)](https://polyhaven.com/a/kloppenheim_06_puresky) |
| 竹林古道 · Bamboo path | [Kloofendal Misty Morning (Pure Sky)](https://polyhaven.com/a/kloofendal_misty_morning_puresky) |
| 雪原关隘 · Snowy pass | [Snow Field 2 (Pure Sky)](https://polyhaven.com/a/snow_field_2_puresky) |
| 王城宫前 · Before the palace | [Qwantani Dusk 2 (Pure Sky)](https://polyhaven.com/a/qwantani_dusk_2_puresky) |

材质 · Materials: [Raked Dirt](https://polyhaven.com/a/raked_dirt)、[Clay Plaster](https://polyhaven.com/a/clay_plaster)、[Weathered Planks](https://polyhaven.com/a/weathered_planks)、[Grey Roof Tiles](https://polyhaven.com/a/grey_roof_tiles)、[Leafy Grass](https://polyhaven.com/a/leafy_grass)、[Forest Floor](https://polyhaven.com/a/forest_floor)、[Snow 02](https://polyhaven.com/a/snow_02)、[Rock Wall 02](https://polyhaven.com/a/rock_wall_02)、[Monastery Stone Floor](https://polyhaven.com/a/monastery_stone_floor)、[Red Plaster Weathered](https://polyhaven.com/a/red_plaster_weathered)、[Stone Pathway 02](https://polyhaven.com/a/stone_pathway_02)。

早期素材记录保留了两种经转换的 CC0 材质来源。 · Historical sources for two converted CC0 materials. [Sakura Bark](https://polyhaven.com/a/sakura_bark) · [Bamboo Wall](https://polyhaven.com/a/bamboo_wall)

## 代码生成的部分 · Made in code

兵器（`src/view/weapons.mjs`，包括银翎卫的方天戟和陷阵营的双手长斧）、战马的步态（`src/view/horse.mjs`）、界面图标（`src/hud.mjs`）、刀光与粒子贴图（`src/view/effects.mjs`）、界面（`style.css`、`src/hud.mjs`、`src/screens.mjs`）、全部音效与音乐（`src/audio.mjs`）。 · The weapons (the fangtian ji and the long axe among them), the horse's gaits, the interface and its icons, the trails and particle sprites, and every sound.
