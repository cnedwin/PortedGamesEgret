# 素材来源与许可 · Asset sources and licenses

本项目向《金庸群侠传》、智冠公司和金庸先生致敬。原作、美术和第三方组件的权利归各自权利人所有。原版运行数据，包括地图、剧情、原始图像、音乐和音效，经授权随本非商业网页 Demo 提供。单独发行和商业使用须另行获得权利人授权。游戏数据和存档保存在浏览器中。

This project pays tribute to *Heroes of Jin Yong*, Soft-World, and Jin Yong. The original works, artwork, and third-party components remain the property of their respective rights holders. The original runtime data, including maps, story content, artwork, music, and sound effects, is provided by permission with this noncommercial browser demo. Separate distribution and commercial use require separate permission from the rights holders. Game data and saves stay in the browser.

- 原版数据包音色库 · Original data pack soundfont `mid.sf2` · GS sound set (16 bit), © 1996 Roland Corporation U.S.
- [美术社区许可 · Artwork community license](web/jyx2/COMMUNITY_LICENSE_FOR_JYX2.md)
- [角色动画 · Character animation](web/jyx2/actors/SOURCE.md) · [剧情角色 · Story models](web/jyx2/actors/story-models.json) · [战斗角色 · Battle models](web/jyx2/actors/battle-model-sources.json)
- [主選單書法題字 · Title lettering](web/title-art/hero-script.png) · 为本次原生标题界面生成的透明金色书法字样，768 × 256。字样无法载入时由白鹭文字组件显示片名。 · Original generated calligraphy for the native title, with live text as fallback.
- [主選單山水插畫 · Title-screen landscape](web/title-art/wuxia-dawn.webp) · 为本 Demo 生成的原创武侠场景 · Original generated wuxia landscape for this demo.
- [青绿山水 · Jade peaks](web/title-art/jade-peaks.webp) 与 [朱漆云纹 · Cinnabar lacquer](web/title-art/cinnabar.webp) 为本项目用 ImageGen 生成的原创界面纹理。白鹭单独绘制文字和边框。 · Original generated interface artwork. Egret draws text and borders separately.
- [操作图标 · Control icons](web/jyx2/ui/native/control-icons.mjs) 由 Lucide 0.468.0 的矢量路径转换，保留 [许可和署名 · License and credits](licenses/LUCIDE.txt)。 · Adapted from the vector paths in Lucide 0.468.0.
- [界面 · UI artwork](web/jyx2/ui/SOURCE.md) · [立绘 · Portraits](web/portraits/SOURCE.md)
- [大地图 · World assets](web/jyx2/scene/WORLD-SOURCE.md) · [战场 · Battle assets](web/jyx2/scene/BATTLE-SOURCE.md) · [剧情道具 · Story props](web/jyx2/scene/STORY-PROPS-SOURCE.md)
- [白鹭运行库 · Egret runtime license](vendor/LICENSE) · [运行库声明 · Runtime notices](vendor/NOTICE)
- [第三方组件 · Third-party components](third-party/)
- [随附原作代码许可 · Upstream code license](licenses/KYS-CODE-LICENSE.txt) · [原作补充条款 · Upstream additional terms](https://github.com/scarsty/kys-cpp/blob/fe4ad958243b495c4144695f4a9c9fa1f82eddde/readme.md#授权)

探索场景中的張三丰使用原版运行数据中的图像，战斗使用 JYX2 的張真人模型。

Zhang Sanfeng uses the original runtime artwork during exploration and the JYX2 Zhang Zhenren model in battle.

- [浏览器 SQLite · sql.js](third-party/sql.js/LICENSE)
- [浏览器解压 · 7-Zip WebAssembly](browser/vendor/sevenzip-wasm/)

## GLB 贴图去重 · GLB texture deduplication

使用 [同一 GLB 内的无损去重工具](tools/optimize-home-glb.mjs) 处理 `web/jyx2/` 中的 `inn3d/scene.glb`、`scene/heluo-scene.glb`、`scene/submap-kit.glb`、`scene/world-scenery-detail.glb` 和 `scene/world-scenery.glb`。文件路径、逻辑缓冲视图的字节和材质外观均保持一致。

The [lossless GLB optimizer](tools/optimize-home-glb.mjs) shares identical embedded texture bytes within each of the five scenes. File paths, logical buffer-view bytes and material appearance are preserved. Run the following from the repository root. Replace the path to check each of the other four models.

```sh
model=JY/web/jyx2/inn3d/scene.glb
original=$(mktemp)
git show "2e2088f5:$model" > "$original"
node JY/tools/optimize-home-glb.mjs "$original" "$model" --check
unlink "$original"
```
