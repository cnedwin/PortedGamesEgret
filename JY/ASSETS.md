# 素材来源与许可 · Asset sources and licenses

本项目向《金庸群侠传》、智冠公司和金庸先生致敬。原作、美术和第三方组件的权利归各自权利人所有。原版运行数据，包括地图、剧情、原始图像、音乐和音效，经授权随本非商业网页 Demo 提供。单独发行和商业使用须另行获得权利人授权。游戏数据和存档保存在浏览器中。

This project pays tribute to *Heroes of Jin Yong*, Soft-World, and Jin Yong. The original works, artwork, and third-party components remain the property of their respective rights holders. The original runtime data, including maps, story content, artwork, music, and sound effects, is provided by permission with this noncommercial browser demo. Separate distribution and commercial use require separate permission from the rights holders. Game data and saves stay in the browser.

- 原版数据包音色库 · Original data pack soundfont `mid.sf2` · GS sound set (16 bit), © 1996 Roland Corporation U.S.
- [美术社区许可 · Artwork community license](web/jyx2/COMMUNITY_LICENSE_FOR_JYX2.md)
- [角色动画 · Character animation](web/jyx2/actors/SOURCE.md) · [剧情角色 · Story models](web/jyx2/actors/story-models.json) · [战斗角色 · Battle models](web/jyx2/actors/battle-model-sources.json)
- [江湖俠客夢 · Title lettering](web/title-art/jianghu-script.webp) · 以 ImageGen 为本 Demo 新作的透明金色题字，2172 × 724。Wing 在显示副本中省略 `caBX`，源文件与显示图的解码像素逐一相同。来源凭证只适用于原件。 · New ImageGen lettering for this demo. Wing omits `caBX` from the display copy. The full decoded pixel buffers match. The original's credentials do not transfer to this copy.
  - Original SHA-256 `c783ddd7526d4a6a2319ebd1c8ca6fd9ec3a1a3cc8adca6971a8a644f0c4c3b1`
  - Lossless WebP SHA-256 `3253984d11b7ab143360a8f379b57d56a9a30df2fccfa97f4dd4fccaddcf7719`
  - Earlier PNG SHA-256 `5aa405b41f9db549c3ec2f286c7c3b585da9a87cabb35a315000b4ae39303db7`
- [程序化角色与动作 · Procedural cast](web/jyx2/actors/dream-loader.mjs) 和 [招式表现 · Skill cues](web/jyx2/effects/dream-cues.mjs) 由 Wing 调用 Astra 6.3 Ultra，依据本项目既有角色映射、剧情数据和动作时序编写，经 Codex 集成和测试。场景、界面与拨弦音型亦有 Codex 辅助。原版图集、音乐和历史模型保留各自的来源与使用限制。 · Wing ran Astra 6.3 Ultra to author the rigs, clips and effects against the existing cast, story data and timing. Codex assisted integration, tests, scenery, interface and the new plucked opening phrase. Existing atlases, music and historical assets retain their original credits and restrictions.
- [声景与动作声 · Sound layers](web/jyx2/sound/) 使用 Sound 为本项目生成原创素材，按环境、动作、接触时机剪辑为 11 个片段。旧配乐及素材许可不变。 · Original Sound generations edited into eleven cues for ambience, movement and contact. Existing music credits still apply.
- [建角界面 · Character creation](web/jyx2/ui/native/birth-view.mjs) 复用各画面模式已有的主角头像和图集解码流程。The selected art mode supplies its existing hero portrait through the map atlas loader.
- [起始数值 · Starting values](web/jyx2/ui/native/origins.mjs) 独立实现。数值区间依据本项目数据来源对应的 [kys-cpp 建角流程](https://github.com/scarsty/kys-cpp/blob/fe4ad958243b495c4144695f4a9c9fa1f82eddde/src/RandomRole.cpp#L32-L80)。整组重掷与隐藏资质、内力性质的交互参考 [DOS 版选人记录](https://www.cnblogs.com/dark-f/p/18900875)。保留上一组供撤销是本版新增的便捷操作。The implementation uses the ranges in the linked data port. The DOS play record informs the hidden-trait presentation. Undo belongs to this edition. No historical random sequence or exact DOS probabilities are asserted.
- [旧版主菜单题字 · Earlier title lettering](https://github.com/cnedwin/PortedGamesEgret/blob/5131afd642f922950ca045824128bab36058a1c8/JY/web/title-art/hero-script.png) · 旧版生成的 768 × 256 金色题字保存在项目历史中。现版使用上列「江湖俠客夢」题字，加载失败时显示文字。The earlier 768 × 256 gold lettering remains in the project history. The current title uses the new lettering above, with live text as a fallback.
- [主選單山水插畫 · Title-screen landscape](web/title-art/wuxia-dawn.webp) · 为本 Demo 生成的原创武侠场景 · Original generated wuxia landscape for this demo.
- [青绿山水 · Jade peaks](web/title-art/jade-peaks.webp) 与 [朱漆云纹 · Cinnabar lacquer](web/title-art/cinnabar.webp) 为本项目用 ImageGen 生成的原创界面纹理。白鹭单独绘制文字和边框。 · Original generated interface artwork. Egret draws text and borders separately.
- [操作图标 · Control icons](web/jyx2/ui/native/control-icons.mjs) 由 Lucide 0.468.0 的矢量路径转换，保留 [许可和署名 · License and credits](licenses/LUCIDE.txt)。 · Adapted from the vector paths in Lucide 0.468.0.
- [界面 · UI artwork](web/jyx2/ui/SOURCE.md) · [立绘 · Portraits](web/portraits/SOURCE.md)
- [大地图 · World assets](web/jyx2/scene/WORLD-SOURCE.md) · [战场 · Battle assets](web/jyx2/scene/BATTLE-SOURCE.md) · [剧情道具 · Story props](web/jyx2/scene/STORY-PROPS-SOURCE.md)
- [白鹭运行库 · Egret runtime license](vendor/LICENSE) · [运行库声明 · Runtime notices](vendor/NOTICE)
- [第三方组件 · Third-party components](third-party/)
- [随附原作代码许可 · Upstream code license](licenses/KYS-CODE-LICENSE.txt) · [原作补充条款 · Upstream additional terms](https://github.com/scarsty/kys-cpp/blob/fe4ad958243b495c4144695f4a9c9fa1f82eddde/readme.md#授权)

## 江湖侠客梦的画面与声音 · A Wuxia Dream art and audio

当前 3D 演示按原项目 100 个模型键分发。95 个角色和道具键、5 个异兽键分别构建蒙皮与动画，部分角色共用造型。生成模块失败时可调用本地轻量造型，现版不再携带历史角色 GLB。张三丰在探索时可见原版图像，战斗造型按项目角色映射选择。下方保留早期 GLB 处理记录。

The current 3D build uses 100 existing model keys. Ninety-five cast and prop keys and five creature keys build skinned models and clips. Some keys share an appearance. A lightweight local rig handles module failure. Legacy cast GLBs are no longer shipped. Zhang Sanfeng can appear in the original exploration art. Battles follow the game's role mapping. The earlier GLB records are retained below.

Wing 的十份成功执行回执均记录 `gpt-6.3-astra` 与 `ultra`。同一项目的数据、模型边界和动作时序为实现依据。Codex 负责接线、修改、补充场景与界面、测试和整理来源。表中标识用于区分工作范围。运行回执与画面验收分别记录。

Ten successful Wing runs reported Astra 6.3 Ultra (`gpt-6.3-astra`, `ultra`). The work used this project's game data, model bounds and motion timing. Codex integrated and revised the contributions, added scenes and UI, ran tests and compiled the credits. Run labels identify the contributions. See [QUALITY.md](QUALITY.md) for separate acceptance results.

| 回执 · Run | 内容与入口 · Contribution and entry |
|---|---|
| `artisan` | [人物、木偶与骨骼动作 · Cast, training doll and clips](web/jyx2/actors/dream-cast.mjs) |
| `fauna` | [五种异兽 · Five creatures](web/jyx2/actors/dream-beasts.mjs) |
| `silk` | [招式与命中表现 · Technique and impact effects](web/jyx2/effects/dream-cues.mjs) |
| `pagoda` | [楼阁、院墙、桥梁 · Architecture and bridges](web/jyx2/scene/river-towns.mjs) |
| `hills` | [石峰与草木 · Rocks and vegetation](web/jyx2/scene/river-wilds.mjs) |
| `clouds` | [远山、云气与鸟群 · Ridges, weather and flocks](web/jyx2/scene/river-skies.mjs) |
| `junk` | [帆船、停泊小舟和尾流 · Sailing vessel, moored boats and wake](web/jyx2/scene/native-world-ship.mjs) |
| `wings` | [近地生物 · Wildlife](web/jyx2/scene/river-life.mjs) |
| `garden` | [岸边花石与落叶 · Shore plants, stones and leaves](web/jyx2/scene/river-garden.mjs) |
| `courts` | [门派内景和陈设 · Hall interiors and furnishings](web/jyx2/scene/court-identity.mjs) |

- [白鹭 7 帆标 · Egret 7 sail mark](web/jyx2/scene/river-sail-mark.mjs) 取自 `Wing/public/brand/svg/egret7-favicon.svg`，版本 `cc5d1a073e380d7bd5e4e28bdbf7d7f19b6b30c1`。复用鸟形、翼线和圆点，帆布提供底色。The bird, wing stroke and circles follow the cited Wing artwork. The sail supplies the ground colour.
- [书房与客栈 · Study and inn](web/jyx2/scene/dream-interior.mjs) 的画卷、墨具、酒旗、酒坛与食物为项目内的程序化几何。[窗光 · Window light](web/jyx2/scene/dream-window-light.mjs) 和 [厅堂光影 · Hall lighting](web/jyx2/scene/hall-light.mjs) 使用运行时着色。The scroll, brushes, wine sign, jars and dishes are project-authored geometry. Custom shaders light the rooms.
- [声音 · Sound](web/dream-sound.mjs) 用 Web Audio 合成短拨弦和交互反馈。[场景配乐 · Music](web/battle-music.mjs) 和 [音效 · Effects](web/wav-effects.mjs) 保留原包音源与开关。Web Audio synthesizes the short plucked motif and interface feedback. Scene music and effects retain the original pack sources and sound toggle.

### 早期角色记录 · Earlier character mapping

探索场景中的張三丰使用原版运行数据中的图像，战斗使用 JYX2 的張真人模型。

Zhang Sanfeng uses the original runtime artwork during exploration and the JYX2 Zhang Zhenren model in battle.

- [浏览器 SQLite · sql.js](third-party/sql.js/LICENSE)
- [浏览器解压 · 7-Zip WebAssembly](browser/vendor/sevenzip-wasm/)

## GLB 贴图去重 · GLB texture deduplication

使用 [同一 GLB 内的无损去重工具](tools/optimize-home-glb.mjs) 处理 `web/jyx2/` 中的 `inn3d/scene.glb`、`scene/heluo-scene.glb`、`scene/submap-kit.glb` 和 `scene/world-scenery-detail.glb`。逻辑缓冲视图的字节和材质外观均保持一致。早期处理的[旧版大地图模型](https://github.com/cnedwin/PortedGamesEgret/blob/5131afd642f922950ca045824128bab36058a1c8/JY/web/jyx2/scene/world-scenery.glb)保存在项目历史中。子地图仍加载 `world-scenery-detail.glb`。

The [lossless GLB optimizer](tools/optimize-home-glb.mjs) shares identical embedded texture bytes within each scene while preserving logical buffer-view bytes and material appearance. The earlier world model is archived at the link above. Submaps still load `world-scenery-detail.glb`. Run the following from the repository root, substituting any of the four current paths above.

```sh
model=JY/web/jyx2/inn3d/scene.glb
original=$(mktemp)
git show "2e2088f5:$model" > "$original"
node JY/tools/optimize-home-glb.mjs "$original" "$model" --check
unlink "$original"
```
