# 引擎能力矩阵 · Engine capability matrix

由 `node tools/capability-matrix.mjs` 生成，不要手改；`--check` 检查它是否过期。行是引擎能力，列是游戏，✔ 链接到检测到导入或调用的源码（README 能力对照表所列文件也包含对应证据时优先）。入口的全列表取自引擎 `packages/engine/package.json` 的 `exports`（引擎提交 `ae9cdef`），没有游戏用到的也列出；只统计游戏自己的源码，不含 `vendor/`、测试、工具和生成的构建包。统计是静态源码证据，不等同于运行时或真机验收。

Made by `node tools/capability-matrix.mjs`; do not edit by hand, and `--check` says whether it is out of date. Rows are
engine capabilities and columns games; each ✔ links source with a detected import or call (the README capability
table takes priority when that file contains the evidence). The entries are the `exports` of the engine's `packages/engine/package.json` (engine commit `ae9cdef`),
used or not. Only game source is counted, not `vendor/`, tests, tools or generated bundles. Static source evidence is
not runtime or device acceptance. The same table is on the showcase site
(`capabilities.html`).

## 入口 · Entries

| 能力 · Capability | 游戏数 · Games | CanalWatch | FengshenChronicle | FivePhases | FiveRegiments | FPS | InquestScrolls | jelly-pandas | JY | LanternShadows | LoveElective | LubanBridge | MechanismCity | NezhaSea | NightWardens | NineProvinces | OneScroll | OperaDrums | PeachCreek | Rally | SandScroll | Shanhai | SkyboundPress | SnowTemple | StarBanner | TaiwanMahjong | TeaHorseRoad | Wulin |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| `@egret/engine` | 26 | [✔](CanalWatch/src/chart.mjs) | [✔](FengshenChronicle/src/view.mjs) | [✔](FivePhases/src/main.mjs) | [✔](FiveRegiments/src/hud.mjs) | [✔](FPS/src/ui/hud-map.mjs) | [✔](InquestScrolls/src/view/pictures.mjs) | [✔](jelly-pandas/src/hud.mjs) | [✔](JY/web/battle-view.mjs) | [✔](LanternShadows/src/main.mjs) | [✔](LoveElective/src/art/avatar-bones.mjs) | [✔](LubanBridge/src/view/paint.mjs) | [✔](MechanismCity/src/art/illustrations.mjs) | [✔](NezhaSea/src/actor-art.mjs) | [✔](NightWardens/src/screens.mjs) | [✔](NineProvinces/src/ui/native-minimap.mjs) | [✔](OneScroll/src/main.mjs) |  | [✔](PeachCreek/src/inspector.mjs) | [✔](Rally/src/main.mjs) | [✔](SandScroll/src/screens.mjs) | [✔](Shanhai/src/ui/accessibility.mjs) | [✔](SkyboundPress/src/main.mjs) | [✔](SnowTemple/src/main.mjs) | [✔](StarBanner/src/hud.mjs) | [✔](TaiwanMahjong/src/hud.mjs) | [✔](TeaHorseRoad/src/ui/card.mjs) | [✔](Wulin/src/view/stage.mjs) |
| `@egret/engine/webgpu` | 0 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `@egret/engine/text` | 0 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `@egret/engine/layout` | 2 |  |  |  |  |  | [✔](InquestScrolls/src/view/dossier.mjs) |  |  |  |  |  |  |  | [✔](NightWardens/src/screens.mjs) |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `@egret/engine/web/input` | 0 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `@egret/engine/web/image` | 0 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `@egret/engine/web/text` | 0 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `@egret/engine/webgl2` | 0 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `@egret/engine/world3d` | 14 | [✔](CanalWatch/src/river/scene.mjs) |  |  | [✔](FiveRegiments/src/main.mjs) | [✔](FPS/src/asset-models.mjs) |  | [✔](jelly-pandas/src/island.mjs) | [✔](JY/web/dream-gallery.mjs) |  |  |  |  |  |  | [✔](NineProvinces/src/view3d/ambient.mjs) | [✔](OneScroll/src/figures.mjs) |  |  | [✔](Rally/src/apex-marks.mjs) |  | [✔](Shanhai/src/actors.mjs) | [✔](SkyboundPress/src/fox.mjs) | [✔](SnowTemple/src/main.mjs) | [✔](StarBanner/src/view/stage.mjs) |  | [✔](TeaHorseRoad/src/art/font.mjs) | [✔](Wulin/src/view/arena-effects.mjs) |
| `@egret/engine/webgl2/world3d` | 13 | [✔](CanalWatch/src/river/scene.mjs) |  |  |  | [✔](FPS/src/main.mjs) |  | [✔](jelly-pandas/src/main.mjs) | [✔](JY/web/jyx2/scene/world-terrain-stream.mjs) |  |  |  |  |  |  | [✔](NineProvinces/src/view3d/native-battle-markers.mjs) | [✔](OneScroll/src/main.mjs) |  |  | [✔](Rally/src/main.mjs) |  | [✔](Shanhai/src/actors/wuzu.mjs) | [✔](SkyboundPress/src/main.mjs) | [✔](SnowTemple/src/main.mjs) | [✔](StarBanner/src/ui/host.mjs) |  | [✔](TeaHorseRoad/src/audio/soundscape.mjs) | [✔](Wulin/src/view/stage.mjs) |
| `@egret/engine/webgpu/world3d` | 6 |  |  |  | [✔](FiveRegiments/src/main.mjs) | [✔](FPS/src/main.mjs) |  | [✔](jelly-pandas/src/main.mjs) |  |  |  |  |  |  |  | [✔](NineProvinces/src/view3d/native-renderer.mjs) |  |  |  | [✔](Rally/src/main.mjs) |  |  |  |  |  |  |  | [✔](Wulin/src/view/stage.mjs) |
| `@egret/engine/resources` | 0 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `@egret/engine/web/resources` | 1 |  |  |  |  |  | [✔](InquestScrolls/src/view/type.mjs) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `@egret/engine/input` | 0 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `@egret/engine/web/gestures` | 3 |  |  |  |  |  |  |  |  |  |  | [✔](LubanBridge/src/view/build.mjs) |  |  |  | [✔](NineProvinces/src/view3d/realm.mjs) | [✔](OneScroll/src/scroll-ui.mjs) |  |  |  |  |  |  |  |  |  |  |  |
| `@egret/engine/ui/view-session` | 0 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `@egret/engine/ui/view` | 0 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `@egret/engine/web/view` | 2 |  |  |  |  |  |  |  |  |  |  | [✔](LubanBridge/src/view/screens.mjs) |  |  |  |  |  |  |  |  |  |  |  |  |  | [✔](TaiwanMahjong/src/main.mjs) |  |  |
| `@egret/engine/web/pointer` | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | [✔](SnowTemple/src/web-input.mjs) |  |  |  |  |
| `@egret/engine/ui` | 19 |  | [✔](FengshenChronicle/src/native-combat-hud.mjs) |  | [✔](FiveRegiments/src/hud.mjs) | [✔](FPS/src/ui/hud.mjs) |  | [✔](jelly-pandas/src/ui/menus.mjs) | [✔](JY/web/jyx2/ui/dialogue-journal.mjs) |  | [✔](LoveElective/src/engine/ui.mjs) |  | [✔](MechanismCity/src/screens.mjs) | [✔](NezhaSea/src/main.mjs) | [✔](NightWardens/src/screens.mjs) | [✔](NineProvinces/src/ui/native-battle-replay.mjs) |  | [✔](OperaDrums/src/ui/screens.mjs) | [✔](PeachCreek/src/main.mjs) | [✔](Rally/src/ui/kit.mjs) | [✔](SandScroll/src/ui/kit.mjs) |  | [✔](SkyboundPress/src/ui/press-ui.mjs) | [✔](SnowTemple/src/ui/combat-hud.mjs) | [✔](StarBanner/src/ui/kit.mjs) |  | [✔](TeaHorseRoad/src/ui/card.mjs) | [✔](Wulin/src/ui/native-shell.mjs) |
| `@egret/engine/animation` | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  | [✔](NightWardens/src/view/field.mjs) |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `@egret/engine/paragraph` | 7 |  | [✔](FengshenChronicle/src/main.mjs) | [✔](FivePhases/src/ui/hud.mjs) | [✔](FiveRegiments/src/screens.mjs) |  | [✔](InquestScrolls/src/view/type.mjs) |  |  | [✔](LanternShadows/src/native-ui.mjs) |  |  |  |  |  | [✔](NineProvinces/src/view3d/native-host.mjs) |  |  |  |  |  |  |  |  |  |  |  | [✔](Wulin/src/ui/native-shell.mjs) |
| `@egret/engine/web/paragraph` | 7 |  | [✔](FengshenChronicle/src/main.mjs) | [✔](FivePhases/src/ui/hud.mjs) | [✔](FiveRegiments/src/screens.mjs) |  | [✔](InquestScrolls/src/view/type.mjs) |  |  | [✔](LanternShadows/src/native-ui.mjs) |  |  |  |  |  | [✔](NineProvinces/src/view3d/native-host.mjs) |  |  |  |  |  |  |  |  |  |  |  | [✔](Wulin/src/ui/native-shell.mjs) |
| `@egret/engine/web/keyboard` | 0 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `@egret/engine/web/text-input` | 1 |  |  |  |  |  | [✔](InquestScrolls/src/view/verdict.mjs) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `@egret/engine/web/wechat-text-input` | 0 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `@egret/engine/ui/editing` | 0 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `@egret/engine/web/editing` | 1 |  |  |  |  |  | [✔](InquestScrolls/src/view/type.mjs) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `@egret/engine/input/hover` | 0 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `@egret/engine/web/hover` | 6 |  |  |  |  |  | [✔](InquestScrolls/src/view/casebook.mjs) |  |  |  | [✔](LoveElective/src/engine/ui.mjs) | [✔](LubanBridge/src/view/build.mjs) |  |  |  |  |  |  |  | [✔](Rally/src/ui/host.mjs) |  |  |  | [✔](SnowTemple/src/ui/host.mjs) | [✔](StarBanner/src/ui/host.mjs) |  |  |  |
| `@egret/engine/input/gamepad` | 5 |  |  |  | [✔](FiveRegiments/src/input.mjs) |  |  |  |  |  |  |  |  |  | [✔](NightWardens/src/main.mjs) |  |  |  |  | [✔](Rally/src/input.mjs) |  |  | [✔](SkyboundPress/src/input.mjs) |  | [✔](StarBanner/src/input.mjs) |  |  |  |
| `@egret/engine/web/gamepad` | 4 |  |  |  |  |  |  |  | [✔](JY/web/main.mjs) | [✔](LanternShadows/src/input.mjs) |  |  |  |  | [✔](NightWardens/src/main.mjs) |  |  |  |  |  |  |  |  |  |  |  | [✔](TeaHorseRoad/src/play/input.mjs) |  |
| `@egret/engine/camera` | 2 |  |  |  |  |  |  |  |  | [✔](LanternShadows/src/main.mjs) |  |  | [✔](MechanismCity/src/play/level.mjs) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `@egret/engine/tilemap` | 2 |  |  |  |  |  |  |  |  | [✔](LanternShadows/src/main.mjs) |  |  | [✔](MechanismCity/src/play/level.mjs) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `@egret/engine/particles` | 4 |  |  |  |  |  |  |  |  | [✔](LanternShadows/src/main.mjs) |  |  | [✔](MechanismCity/src/play/level.mjs) |  | [✔](NightWardens/src/view/field.mjs) |  |  |  |  |  | [✔](SandScroll/src/view/play.mjs) |  |  |  |  |  |  |  |
| `@egret/engine/physics2d` | 2 |  |  |  |  |  |  |  |  |  |  | [✔](LubanBridge/src/sim/run.mjs) | [✔](MechanismCity/src/sim/sim.mjs) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `@egret/engine/bitmapfont` | 10 |  |  |  |  | [✔](FPS/src/ui/hud-counters.mjs) |  | [✔](jelly-pandas/src/ui/markers.mjs) | [✔](JY/web/jyx2/ui/native/fixed-labels.mjs) |  |  |  | [✔](MechanismCity/src/main.mjs) |  |  |  |  |  |  | [✔](Rally/src/ui/race-font.mjs) |  | [✔](Shanhai/src/ui/numbers.mjs) | [✔](SkyboundPress/src/ui/press-ui.mjs) | [✔](SnowTemple/src/ui/combat-font.mjs) |  |  | [✔](TeaHorseRoad/src/main.mjs) | [✔](Wulin/src/view/scene-markers.mjs) |
| `@egret/engine/video` | 0 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `@egret/engine/web/video` | 2 |  |  |  |  |  |  |  |  |  |  |  | [✔](MechanismCity/src/screens.mjs) |  |  |  |  |  |  |  |  |  |  |  |  |  | [✔](TeaHorseRoad/src/ui/screens.mjs) |  |
| `@egret/engine/web/loop` | 0 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `@egret/engine/web/screen` | 2 |  |  |  |  |  |  |  |  |  |  | [✔](LubanBridge/src/main.mjs) |  |  |  |  |  |  |  |  |  |  |  |  |  | [✔](TaiwanMahjong/src/main.mjs) |  |  |
| `@egret/engine/kit` | 21 | [✔](CanalWatch/src/i18n.mjs) |  |  | [✔](FiveRegiments/src/audio.mjs) | [✔](FPS/src/native-settings.mjs) | [✔](InquestScrolls/src/saves.mjs) | [✔](jelly-pandas/src/hud.mjs) | [✔](JY/web/jyx2/ui/native/preferences.mjs) |  |  | [✔](LubanBridge/src/saves.mjs) | [✔](MechanismCity/src/audio/sound.mjs) | [✔](NezhaSea/src/i18n.mjs) | [✔](NightWardens/src/audio/sound.mjs) | [✔](NineProvinces/src/saves.mjs) |  | [✔](OperaDrums/src/audio/sound.mjs) | [✔](PeachCreek/src/i18n.mjs) | [✔](Rally/src/settings.mjs) | [✔](SandScroll/src/main.mjs) |  | [✔](SkyboundPress/src/audio/sound.mjs) | [✔](SnowTemple/src/saves.mjs) | [✔](StarBanner/src/audio/sound.mjs) | [✔](TaiwanMahjong/src/i18n.mjs) | [✔](TeaHorseRoad/src/play/input.mjs) | [✔](Wulin/src/ui/locale.mjs) |
| `@egret/engine/web/kit` | 21 | [✔](CanalWatch/src/main.mjs) |  |  | [✔](FiveRegiments/src/main.mjs) | [✔](FPS/src/main.mjs) | [✔](InquestScrolls/src/view/pictures.mjs) |  | [✔](JY/web/jyx2/ui/native/preferences.mjs) |  |  | [✔](LubanBridge/src/saves.mjs) | [✔](MechanismCity/src/main.mjs) | [✔](NezhaSea/src/main.mjs) | [✔](NightWardens/src/main.mjs) | [✔](NineProvinces/src/main.mjs) |  | [✔](OperaDrums/src/main.mjs) | [✔](PeachCreek/src/main.mjs) | [✔](Rally/src/main.mjs) | [✔](SandScroll/src/main.mjs) | [✔](Shanhai/src/main.mjs) | [✔](SkyboundPress/src/main.mjs) | [✔](SnowTemple/src/web-input.mjs) | [✔](StarBanner/src/main.mjs) | [✔](TaiwanMahjong/src/main.mjs) | [✔](TeaHorseRoad/src/main.mjs) | [✔](Wulin/src/main.mjs) |
| `@egret/engine/web/game` | 3 |  |  |  |  |  |  |  |  |  |  |  | [✔](MechanismCity/src/main.mjs) |  | [✔](NightWardens/src/main.mjs) |  |  |  |  |  | [✔](SandScroll/src/main.mjs) |  |  |  |  |  |  |  |
| `@egret/engine/play` | 13 | [✔](CanalWatch/src/main.mjs) | [✔](FengshenChronicle/src/native-rpg-ui.mjs) | [✔](FivePhases/src/main.mjs) |  |  | [✔](InquestScrolls/src/main.mjs) |  | [✔](JY/browser/import-ui.mjs) | [✔](LanternShadows/src/main.mjs) | [✔](LoveElective/src/engine/stage.mjs) | [✔](LubanBridge/src/main.mjs) |  | [✔](NezhaSea/src/main.mjs) |  |  |  | [✔](OperaDrums/src/main.mjs) | [✔](PeachCreek/src/main.mjs) |  |  |  |  |  |  | [✔](TaiwanMahjong/src/main.mjs) |  | [✔](Wulin/src/main.mjs) |
| `@egret/engine/audio` | 2 |  |  |  |  |  |  |  |  |  |  | [✔](LubanBridge/src/audio/sound.mjs) |  |  | [✔](NightWardens/src/audio/sound.mjs) |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `@egret/engine/web/audio` | 21 | [✔](CanalWatch/src/sound.mjs) |  |  | [✔](FiveRegiments/src/audio.mjs) | [✔](FPS/src/audio.mjs) | [✔](InquestScrolls/src/audio/sound.mjs) |  | [✔](JY/web/main.mjs) | [✔](LanternShadows/src/sound.mjs) | [✔](LoveElective/src/audio.mjs) | [✔](LubanBridge/src/audio/sound.mjs) | [✔](MechanismCity/src/audio/sound.mjs) | [✔](NezhaSea/src/sound.mjs) | [✔](NightWardens/src/audio/sound.mjs) | [✔](NineProvinces/src/audio/sound.mjs) | [✔](OneScroll/src/soundscape.mjs) | [✔](OperaDrums/src/audio/sound.mjs) | [✔](PeachCreek/src/sound.mjs) |  | [✔](SandScroll/src/audio/sound.mjs) | [✔](Shanhai/src/audio/sound.mjs) | [✔](SkyboundPress/src/audio/sound.mjs) | [✔](SnowTemple/src/web-audio.mjs) | [✔](StarBanner/src/audio/sound.mjs) |  |  | [✔](Wulin/src/main.mjs) |
| `@egret/engine/ui/semantics` | 25 | [✔](CanalWatch/src/main.mjs) | [✔](FengshenChronicle/src/main.mjs) | [✔](FivePhases/src/main.mjs) | [✔](FiveRegiments/src/main.mjs) | [✔](FPS/src/main.mjs) | [✔](InquestScrolls/src/main.mjs) | [✔](jelly-pandas/src/hud.mjs) | [✔](JY/browser/import-ui.mjs) | [✔](LanternShadows/src/main.mjs) | [✔](LoveElective/src/engine/stage.mjs) | [✔](LubanBridge/src/view/kit.mjs) | [✔](MechanismCity/src/main.mjs) | [✔](NezhaSea/src/ui-input.mjs) | [✔](NightWardens/src/main.mjs) | [✔](NineProvinces/src/view3d/native-host.mjs) |  | [✔](OperaDrums/src/main.mjs) | [✔](PeachCreek/src/main.mjs) | [✔](Rally/src/ui/host.mjs) | [✔](SandScroll/src/main.mjs) | [✔](Shanhai/src/ui/accessibility.mjs) |  | [✔](SnowTemple/src/ui/combat-hud.mjs) | [✔](StarBanner/src/hud.mjs) | [✔](TaiwanMahjong/src/main.mjs) | [✔](TeaHorseRoad/src/main.mjs) | [✔](Wulin/src/main.mjs) |
| `@egret/engine/ui/testing` | 12 |  |  | [✔](FivePhases/src/main.mjs) | [✔](FiveRegiments/src/main.mjs) | [✔](FPS/src/main.mjs) |  | [✔](jelly-pandas/src/hud.mjs) |  | [✔](LanternShadows/src/main.mjs) |  | [✔](LubanBridge/src/check.mjs) |  | [✔](NezhaSea/src/main.mjs) |  | [✔](NineProvinces/src/view3d/native-host.mjs) |  |  |  | [✔](Rally/src/ui/host.mjs) |  |  |  | [✔](SnowTemple/src/ui/host.mjs) | [✔](StarBanner/src/ui/host.mjs) |  |  | [✔](Wulin/src/main.mjs) |
| `@egret/engine/web/semantics` | 25 | [✔](CanalWatch/src/main.mjs) | [✔](FengshenChronicle/src/main.mjs) | [✔](FivePhases/src/main.mjs) | [✔](FiveRegiments/src/main.mjs) | [✔](FPS/src/main.mjs) | [✔](InquestScrolls/src/main.mjs) | [✔](jelly-pandas/src/hud.mjs) | [✔](JY/browser/import-ui.mjs) | [✔](LanternShadows/src/main.mjs) | [✔](LoveElective/src/engine/ui.mjs) | [✔](LubanBridge/src/main.mjs) | [✔](MechanismCity/src/main.mjs) | [✔](NezhaSea/src/ui-input.mjs) | [✔](NightWardens/src/main.mjs) | [✔](NineProvinces/src/view3d/native-host.mjs) |  | [✔](OperaDrums/src/main.mjs) | [✔](PeachCreek/src/main.mjs) | [✔](Rally/src/ui/host.mjs) | [✔](SandScroll/src/main.mjs) | [✔](Shanhai/src/ui/accessibility.mjs) |  | [✔](SnowTemple/src/ui/host.mjs) | [✔](StarBanner/src/ui/host.mjs) | [✔](TaiwanMahjong/src/main.mjs) | [✔](TeaHorseRoad/src/main.mjs) | [✔](Wulin/src/main.mjs) |
| `@egret/spine` | 1 |  |  |  |  |  |  |  |  | [✔](LanternShadows/src/puppets.mjs) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `@egret/spine/web` | 0 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `@egret/contracts` | 1 |  |  |  |  | [✔](FPS/src/ui/hud-map.mjs) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `@egret/contracts/resources` | 2 |  |  |  |  |  | [✔](InquestScrolls/src/view/type.mjs) |  |  | [✔](LanternShadows/src/puppets.mjs) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| `@egret/runtime` | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  | [✔](NineProvinces/src/ui/native-board-art.mjs) |  |  |  |  |  |  |  |  |  |  |  |  |

## 关键 API · Key APIs

| 能力 · Capability | 游戏数 · Games | CanalWatch | FengshenChronicle | FivePhases | FiveRegiments | FPS | InquestScrolls | jelly-pandas | JY | LanternShadows | LoveElective | LubanBridge | MechanismCity | NezhaSea | NightWardens | NineProvinces | OneScroll | OperaDrums | PeachCreek | Rally | SandScroll | Shanhai | SkyboundPress | SnowTemple | StarBanner | TaiwanMahjong | TeaHorseRoad | Wulin |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| 粒子发射器 · Particle emitter (`createParticleEmitter`) | 4 |  |  |  |  |  |  |  |  | [✔](LanternShadows/src/main.mjs) |  |  | [✔](MechanismCity/src/play/level.mjs) |  | [✔](NightWardens/src/view/field.mjs) |  |  |  |  |  | [✔](SandScroll/src/view/play.mjs) |  |  |  |  |  |  |  |
| 2D 物理关节 · 2D physics joints (`addJoint`) | 2 |  |  |  |  |  |  |  |  |  |  | [✔](LubanBridge/src/sim/run.mjs) | [✔](MechanismCity/src/sim/sim.mjs) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 托管界面根节点 · Managed UI root (`createUiRoot`) | 6 |  |  |  |  |  |  | [✔](jelly-pandas/src/ui/menus.mjs) |  |  |  |  | [✔](MechanismCity/src/ui/settings.mjs) |  |  |  |  |  |  | [✔](Rally/src/ui/menus.mjs) |  |  |  | [✔](SnowTemple/src/ui/menus.mjs) | [✔](StarBanner/src/screens.mjs) |  | [✔](TeaHorseRoad/src/ui/card.mjs) |  |
| 网页视频 · Browser video (`createBrowserVideo`) | 2 |  |  |  |  |  |  |  |  |  |  |  | [✔](MechanismCity/src/screens.mjs) |  |  |  |  |  |  |  |  |  |  |  |  |  | [✔](TeaHorseRoad/src/ui/screens.mjs) |  |
| 文字输入框 · Text input (`createTextInput`) | 1 |  |  |  |  |  | [✔](InquestScrolls/src/view/notes.mjs) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| Spine 骨骼动画 · Spine skeletons (`Spine`) | 1 |  |  |  |  |  |  |  |  | [✔](LanternShadows/src/puppets.mjs) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 触控与指针输入工厂 · Touch and pointer input factories (`touch-input-factories`) | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | [✔](SnowTemple/src/web-input.mjs) |  |  |  |  |
| 数据描述式原生界面 · Declarative native UI (`game.show`) | 13 | [✔](CanalWatch/src/native-ui.mjs) | [✔](FengshenChronicle/src/native-rpg-ui.mjs) | [✔](FivePhases/src/ui/hud.mjs) | [✔](FiveRegiments/src/screens.mjs) | [✔](FPS/src/ui/hud.mjs) |  |  | [✔](JY/web/jyx2/ui/native/battle-ui.mjs) | [✔](LanternShadows/src/native-ui.mjs) |  |  |  | [✔](NezhaSea/src/ui-layout.mjs) |  | [✔](NineProvinces/src/ui/native-battle-hud.mjs) |  | [✔](OperaDrums/src/ui/screens.mjs) | [✔](PeachCreek/src/ui.mjs) |  |  |  |  |  |  | [✔](TaiwanMahjong/src/ui.mjs) |  | [✔](Wulin/src/ui/native-shell.mjs) |
| 界面栈与模态 · UI screen stack and modals (`createUiScreenStack`) | 12 |  |  |  | [✔](FiveRegiments/src/screens.mjs) | [✔](FPS/src/ui/menus.mjs) |  | [✔](jelly-pandas/src/ui/menus.mjs) | [✔](JY/web/jyx2/ui/native/battle-ui.mjs) |  |  |  |  | [✔](NezhaSea/src/main.mjs) |  | [✔](NineProvinces/src/view3d/native-host.mjs) |  | [✔](OperaDrums/src/ui/screens.mjs) | [✔](PeachCreek/src/screens.mjs) | [✔](Rally/src/ui/menus.mjs) |  |  |  | [✔](SnowTemple/src/ui/menus.mjs) | [✔](StarBanner/src/screens.mjs) |  |  | [✔](Wulin/src/ui/native-shell.mjs) |
| 原生 3D 界面叠加层 · Native World3D UI overlay (`createWorld3DOverlay`) | 6 |  |  |  |  |  |  | [✔](jelly-pandas/src/main.mjs) |  |  |  |  |  |  |  |  |  |  |  | [✔](Rally/src/ui/host.mjs) |  |  | [✔](SkyboundPress/src/ui/press-ui.mjs) | [✔](SnowTemple/src/ui/host.mjs) | [✔](StarBanner/src/ui/host.mjs) |  | [✔](TeaHorseRoad/src/main.mjs) |  |
| 3D 场景屏幕标记 · World3D screen markers (`createScreenMarkers3D`) | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | [✔](Wulin/src/view/scene-markers.mjs) |
| 原生移动控件 · Native movement controls (`createMovementControl`) | 4 |  | [✔](FengshenChronicle/src/native-combat-hud.mjs) |  | [✔](FiveRegiments/src/hud.mjs) |  |  | [✔](jelly-pandas/src/ui/touch.mjs) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | [✔](SnowTemple/src/ui/touch.mjs) |  |  |  |  |
| 控件键盘与手柄导航 · Control key navigation (`createControlKeys`) | 8 |  |  |  |  |  |  | [✔](jelly-pandas/src/ui/menus.mjs) |  |  |  |  | [✔](MechanismCity/src/ui/kit.mjs) |  | [✔](NightWardens/src/ui/kit.mjs) |  |  |  |  | [✔](Rally/src/ui/kit.mjs) | [✔](SandScroll/src/ui/kit.mjs) |  |  | [✔](SnowTemple/src/ui/kit.mjs) | [✔](StarBanner/src/ui/kit.mjs) |  | [✔](TeaHorseRoad/src/ui/kit.mjs) |  |
| 浏览器音频宿主 · Browser audio host (`createBrowserAudio`) | 17 |  |  |  | [✔](FiveRegiments/src/audio.mjs) | [✔](FPS/src/audio.mjs) | [✔](InquestScrolls/src/audio/sound.mjs) |  | [✔](JY/web/main.mjs) | [✔](LanternShadows/src/sound.mjs) | [✔](LoveElective/src/audio.mjs) |  | [✔](MechanismCity/src/audio/sound.mjs) | [✔](NezhaSea/src/sound.mjs) |  | [✔](NineProvinces/src/audio/sound.mjs) | [✔](OneScroll/src/soundscape.mjs) | [✔](OperaDrums/src/audio/sound.mjs) | [✔](PeachCreek/src/sound.mjs) |  | [✔](SandScroll/src/audio/sound.mjs) | [✔](Shanhai/src/audio/sound.mjs) | [✔](SkyboundPress/src/audio/sound.mjs) | [✔](SnowTemple/src/web-audio.mjs) | [✔](StarBanner/src/audio/sound.mjs) |  |  |  |
| 原生虚拟摇杆 · Native touch stick (`game.touchStick`) | 3 |  |  |  |  | [✔](FPS/src/ui/touch.mjs) |  |  |  |  |  |  |  | [✔](NezhaSea/src/sea-stick.mjs) |  |  | [✔](OneScroll/src/main.mjs) |  |  |  |  |  |  |  |  |  |  |  |
| 原生拖放 · Native drag and drop (`game.dragAndDrop`) | 2 |  |  |  |  |  | [✔](InquestScrolls/src/view/dossier.mjs) |  |  |  |  |  |  | [✔](NezhaSea/src/ui-market.mjs) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 原生手势 · Native gestures (`game.gestures`) | 4 |  |  |  |  |  | [✔](InquestScrolls/src/view/casebook.mjs) |  |  |  |  |  |  |  |  | [✔](NineProvinces/src/ui/native-lab-board.mjs) | [✔](OneScroll/src/main.mjs) |  |  |  |  |  |  |  |  |  |  | [✔](Wulin/src/main.mjs) |
| 原生双指缩放回调 · Native pinch callback (`pinch-gesture`) | 4 |  |  |  |  |  | [✔](InquestScrolls/src/view/casebook.mjs) |  |  |  |  |  |  |  |  | [✔](NineProvinces/src/ui/native-lab-board.mjs) | [✔](OneScroll/src/main.mjs) |  |  |  |  |  |  |  |  |  |  | [✔](Wulin/src/main.mjs) |
| 屏幕安全区锚定 · Screen-area pinning (`game.pin`) | 2 |  |  |  |  | [✔](FPS/src/main.mjs) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | [✔](TaiwanMahjong/src/hud.mjs) |  |  |
| 屏幕变化响应 · Screen change response (`onScreenChange`) | 10 |  | [✔](FengshenChronicle/src/native-combat-hud.mjs) |  | [✔](FiveRegiments/src/hud.mjs) | [✔](FPS/src/main.mjs) |  | [✔](jelly-pandas/src/hud.mjs) |  |  |  |  |  |  |  | [✔](NineProvinces/src/view3d/native-host.mjs) |  |  |  | [✔](Rally/src/ui/host.mjs) |  |  | [✔](SkyboundPress/src/ui/press-ui.mjs) | [✔](SnowTemple/src/ui/host.mjs) | [✔](StarBanner/src/ui/host.mjs) |  | [✔](TeaHorseRoad/src/main.mjs) |  |

## 缺口 · Gaps

少于两款游戏用到的能力：只有一款游戏是例子，或者还没有例子。新游戏优先选这些能力来做。

Capabilities fewer than two games use: one example at most. A new game is a good place to show them.

| 能力 · Capability | 用到的游戏 · Used by |
|---|---|
| `@egret/engine/webgpu` | 无 · none |
| `@egret/engine/text` | 无 · none |
| `@egret/engine/web/input` | 无 · none |
| `@egret/engine/web/image` | 无 · none |
| `@egret/engine/web/text` | 无 · none |
| `@egret/engine/webgl2` | 无 · none |
| `@egret/engine/resources` | 无 · none |
| `@egret/engine/web/resources` | [InquestScrolls](InquestScrolls/src/view/type.mjs) |
| `@egret/engine/input` | 无 · none |
| `@egret/engine/ui/view-session` | 无 · none |
| `@egret/engine/ui/view` | 无 · none |
| `@egret/engine/web/pointer` | [SnowTemple](SnowTemple/src/web-input.mjs) |
| `@egret/engine/animation` | [NightWardens](NightWardens/src/view/field.mjs) |
| `@egret/engine/web/keyboard` | 无 · none |
| `@egret/engine/web/text-input` | [InquestScrolls](InquestScrolls/src/view/verdict.mjs) |
| `@egret/engine/web/wechat-text-input` | 无 · none |
| `@egret/engine/ui/editing` | 无 · none |
| `@egret/engine/web/editing` | [InquestScrolls](InquestScrolls/src/view/type.mjs) |
| `@egret/engine/input/hover` | 无 · none |
| `@egret/engine/video` | 无 · none |
| `@egret/engine/web/loop` | 无 · none |
| `@egret/spine` | [LanternShadows](LanternShadows/src/puppets.mjs) |
| `@egret/spine/web` | 无 · none |
| 文字输入框 · Text input (`createTextInput`) | [InquestScrolls](InquestScrolls/src/view/notes.mjs) |
| Spine 骨骼动画 · Spine skeletons (`Spine`) | [LanternShadows](LanternShadows/src/puppets.mjs) |
| 触控与指针输入工厂 · Touch and pointer input factories (`touch-input-factories`) | [SnowTemple](SnowTemple/src/web-input.mjs) |
| 3D 场景屏幕标记 · World3D screen markers (`createScreenMarkers3D`) | [Wulin](Wulin/src/view/scene-markers.mjs) |
