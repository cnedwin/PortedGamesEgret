# 重复代码 · Duplicated code

由 `node tools/duplication.mjs --write` 从各游戏的 `src/` 生成，不要手改；`--check` 检查它是否过期。三个以上游戏各写了一遍的代码，该进引擎的 kit 或模板；「引擎已有」一栏写着可以换成什么。

Made by `node tools/duplication.mjs --write` from the `src/` of every game; do not edit by hand, and `--check` says whether it is out of date. Code three or more games each wrote belongs in the engine's kit or in the template; "Engine has" names what can replace it.

30 个游戏，8790 段至少 40 个词元的顶层代码。名字、数字和字符串都换成同一个记号后，连续 8 个词元的 Jaccard 指数不小于 0.6 就算相同。

30 games, 8790 top-level units of at least 40 tokens. With every name, number and string made one token, two units are alike when the Jaccard index of their runs of 8 tokens is 0.6 or more.

## 1. 3 个以上游戏写了几乎相同的代码 · Code that 3 or more games wrote nearly alike

| 名字 · Names | 游戏数 · Games | 相似度 · Alike | 词元 · Tokens | 引擎已有 · Engine has | 位置 · Where |
|---|:-:|:-:|:-:|---|---|
| `seeded`, `createRandom`, `rng`, `randomSource`, `random` | 11 | 0.77 | 109 | `createRandom`, `hashSeed` (@egret/engine/kit) | CanalWatch/src/sim/world.mjs:28<br>FiveRegiments/src/sim/fight.mjs:80<br>NezhaSea/src/sim/world.mjs:41<br>NineProvinces/src/sim/battle.mjs:85<br>NineProvinces/src/view/mapart.mjs:18<br>OperaDrums/src/sim/bot.mjs:7<br>PeachCreek/src/sim/world.mjs:48<br>Rally/src/sim.mjs:17<br>… +4 |
| `copy`, `FX_FALLBACKS`, `tracks`, `phrases`, `names` | 4 | 0.77 | 1019 | – | FengshenChronicle/src/english.mjs:2<br>FengshenChronicle/src/view.mjs:88<br>LoveElective/src/data/speech-tracks.mjs:2<br>OneScroll/src/language.mjs:10<br>TeaHorseRoad/src/ui/language.mjs:15 |
| `useFixedWorldResolution` | 4 | 0.75 | 57 | – | FiveRegiments/src/view/canvas-policy.mjs:2<br>NineProvinces/src/view3d/canvas-policy.mjs:2<br>SnowTemple/src/view/canvas-policy.mjs:2<br>StarBanner/src/view/canvas-policy.mjs:2 |
| `rgb` | 3 | 0.98 | 53 | – | FPS/src/build.mjs:9<br>Rally/src/shapes.mjs:19<br>jelly-pandas/src/panda.mjs:28<br>jelly-pandas/src/view.mjs:38 |

## 2. 5 个以上游戏用的同一个函数名 · Names that 5 or more games gave a function

同名不一定是同一段代码：`update`、`draw` 这类名字各游戏写法各异。和引擎已有的东西同名的，先看能不能换掉。

One name is not always one piece of code: games write an `update` or a `draw` of their own. A name that matches what the engine has is worth a look first.

| 名字 · Name | 游戏数 · Games | 引擎已有 · Engine has | 游戏 · Games |
|---|:-:|---|---|
| `createSound` | 19 | `createAudioCues`, `encodeWav` (@egret/engine/kit) | CanalWatch, FengshenChronicle, FiveRegiments, InquestScrolls, IroncladBlitz, LanternShadows, LubanBridge, MechanismCity, NezhaSea, NightWardens, NineProvinces, OperaDrums, PeachCreek, SandScroll, SkyboundPress, SkyforgeBlitz, StarBanner, TaiwanMahjong, Tidewake |
| `openSave` | 17 | `createSaveStore` + `shapeOf` (@egret/engine/kit) | CanalWatch, FiveRegiments, InquestScrolls, IroncladBlitz, LubanBridge, MechanismCity, NezhaSea, NightWardens, OperaDrums, SandScroll, SkyboundPress, SkyforgeBlitz, SnowTemple, StarBanner, TaiwanMahjong, TeaHorseRoad, Tidewake |
| `WORDS` | 17 | `createTextTable`, `pickLanguage` (@egret/engine/kit) | CanalWatch, FiveRegiments, InquestScrolls, IroncladBlitz, LanternShadows, LubanBridge, NezhaSea, NightWardens, NineProvinces, OperaDrums, PeachCreek, SandScroll, SkyforgeBlitz, SnowTemple, StarBanner, TaiwanMahjong, Wulin |
| `app` | 15 | – | CanalWatch, InquestScrolls, IroncladBlitz, LubanBridge, MechanismCity, NezhaSea, NightWardens, NineProvinces, OperaDrums, PeachCreek, SandScroll, SkyforgeBlitz, StarBanner, TaiwanMahjong, TeaHorseRoad |
| `seal` | 14 | – | CanalWatch, FengshenChronicle, FiveRegiments, InquestScrolls, LoveElective, OperaDrums, PeachCreek, SandScroll, Shanhai, SkyboundPress, SkyforgeBlitz, SnowTemple, StarBanner, Tidewake |
| `frame` | 13 | – | CanalWatch, FengshenChronicle, IroncladBlitz, MechanismCity, NezhaSea, NightWardens, NineProvinces, OperaDrums, PeachCreek, Rally, SandScroll, SkyforgeBlitz, SnowTemple |
| `finish` | 12 | – | CanalWatch, FivePhases, InquestScrolls, LoveElective, NezhaSea, NineProvinces, OperaDrums, SkyboundPress, SnowTemple, StarBanner, TeaHorseRoad, Wulin |
| `freshSave` | 12 | `createSaveStore` + `shapeOf` (@egret/engine/kit) | CanalWatch, IroncladBlitz, LubanBridge, NezhaSea, NightWardens, OperaDrums, PeachCreek, SandScroll, SkyboundPress, SkyforgeBlitz, StarBanner, TaiwanMahjong |
| `mix` | 12 | – | FiveRegiments, LanternShadows, LoveElective, LubanBridge, NightWardens, NineProvinces, OperaDrums, SandScroll, Shanhai, SkyboundPress, Tidewake, Wulin |
| `noise` | 12 | – | FPS, FiveRegiments, LanternShadows, LubanBridge, MechanismCity, NightWardens, NineProvinces, SandScroll, SnowTemple, StarBanner, TeaHorseRoad, Wulin |
| `boot` | 11 | – | FengshenChronicle, FivePhases, IroncladBlitz, NightWardens, NineProvinces, OneScroll, PeachCreek, SandScroll, SkyboundPress, SkyforgeBlitz, TaiwanMahjong |
| `createHud` | 11 | – | FivePhases, FiveRegiments, MechanismCity, NezhaSea, Rally, Shanhai, SnowTemple, StarBanner, TaiwanMahjong, TeaHorseRoad, jelly-pandas |
| `fail` | 11 | – | FPS, FengshenChronicle, FiveRegiments, LanternShadows, OneScroll, Rally, SkyboundPress, SnowTemple, Tidewake, Wulin, jelly-pandas |
| `createView` | 10 | – | CanalWatch, FPS, FengshenChronicle, NezhaSea, OperaDrums, PeachCreek, Rally, SnowTemple, TaiwanMahjong, jelly-pandas |
| `line` | 10 | – | CanalWatch, FPS, FiveRegiments, LoveElective, NineProvinces, OneScroll, PeachCreek, Rally, Shanhai, Wulin |
| `settle` | 10 | – | FivePhases, FiveRegiments, MechanismCity, PeachCreek, SandScroll, SnowTemple, StarBanner, TeaHorseRoad, Tidewake, Wulin |
| `box` | 9 | – | CanalWatch, FPS, FivePhases, FiveRegiments, LanternShadows, OneScroll, OperaDrums, SkyboundPress, TeaHorseRoad |
| `button` | 9 | – | CanalWatch, FPS, FengshenChronicle, FivePhases, LanternShadows, NezhaSea, PeachCreek, TaiwanMahjong, Wulin |
| `C` | 9 | – | FPS, FivePhases, FiveRegiments, LanternShadows, LubanBridge, NineProvinces, OperaDrums, StarBanner, jelly-pandas |
| `EFFECTS` | 9 | – | CanalWatch, InquestScrolls, LoveElective, LubanBridge, MechanismCity, NineProvinces, OneScroll, StarBanner, TaiwanMahjong |
| `lantern` | 9 | – | CanalWatch, LubanBridge, NineProvinces, OneScroll, Rally, Shanhai, TeaHorseRoad, Tidewake, jelly-pandas |
| `panel` | 9 | – | CanalWatch, LubanBridge, NezhaSea, NineProvinces, PeachCreek, TaiwanMahjong, TeaHorseRoad, Tidewake, Wulin |
| `ring` | 9 | – | CanalWatch, FiveRegiments, NezhaSea, NineProvinces, Shanhai, SkyboundPress, TaiwanMahjong, Tidewake, Wulin |
| `seeded` | 9 | `createRandom`, `hashSeed` (@egret/engine/kit) | CanalWatch, LoveElective, LubanBridge, MechanismCity, NezhaSea, OperaDrums, PeachCreek, TaiwanMahjong, TeaHorseRoad |
| `SKIN` | 9 | – | CanalWatch, FPS, FivePhases, LanternShadows, LoveElective, NezhaSea, NineProvinces, OperaDrums, Wulin |
| `SOUNDS` | 9 | `createAudioCues`, `encodeWav` (@egret/engine/kit) | FiveRegiments, IroncladBlitz, LanternShadows, NightWardens, NineProvinces, SandScroll, SkyboundPress, SkyforgeBlitz, TeaHorseRoad |
| `text` | 9 | – | CanalWatch, FPS, FiveRegiments, LanternShadows, NineProvinces, OperaDrums, PeachCreek, TaiwanMahjong, Wulin |
| `titleScreen` | 9 | – | InquestScrolls, IroncladBlitz, LoveElective, LubanBridge, MechanismCity, NightWardens, SandScroll, SkyforgeBlitz, TeaHorseRoad |
| `createGame` | 8 | – | FPS, LoveElective, NineProvinces, SandScroll, Shanhai, SnowTemple, StarBanner, jelly-pandas |
| `mark` | 8 | – | FengshenChronicle, FiveRegiments, LoveElective, LubanBridge, OneScroll, SandScroll, SnowTemple, Wulin |
| `polygon` | 8 | – | CanalWatch, FengshenChronicle, FiveRegiments, LubanBridge, NineProvinces, PeachCreek, Rally, SkyboundPress |
| `rgb` | 8 | – | FPS, LoveElective, Rally, Shanhai, SkyboundPress, SnowTemple, Wulin, jelly-pandas |
| `roof` | 8 | – | CanalWatch, OneScroll, PeachCreek, Shanhai, TeaHorseRoad, Tidewake, Wulin, jelly-pandas |
| `route` | 8 | – | LoveElective, NineProvinces, OneScroll, Shanhai, SkyboundPress, SnowTemple, Tidewake, jelly-pandas |
| `sheet` | 8 | – | CanalWatch, FengshenChronicle, FivePhases, LubanBridge, NineProvinces, Shanhai, SkyboundPress, Tidewake |
| `strike` | 8 | – | FiveRegiments, NezhaSea, NightWardens, OperaDrums, Shanhai, SkyboundPress, Tidewake, Wulin |
| `stroke` | 8 | – | CanalWatch, FPS, FengshenChronicle, LoveElective, Shanhai, SkyboundPress, SnowTemple, Wulin |
| `tone` | 8 | `createAudioCues`, `encodeWav` (@egret/engine/kit) | FiveRegiments, MechanismCity, NightWardens, NineProvinces, PeachCreek, SandScroll, TeaHorseRoad, Wulin |
| `act` | 7 | – | CanalWatch, LoveElective, NineProvinces, OperaDrums, StarBanner, TaiwanMahjong, Wulin |
| `actions` | 7 | `createInputActions` (@egret/engine/kit) | IroncladBlitz, MechanismCity, NightWardens, SandScroll, SkyforgeBlitz, SnowTemple, Wulin |
| `along` | 7 | – | CanalWatch, FivePhases, LoveElective, LubanBridge, NineProvinces, Shanhai, Wulin |
| `createInput` | 7 | – | FPS, FiveRegiments, LanternShadows, Rally, SnowTemple, StarBanner, jelly-pandas |
| `LEVELS` | 7 | – | LoveElective, LubanBridge, MechanismCity, SandScroll, SnowTemple, StarBanner, TaiwanMahjong |
| `step` | 7 | – | CanalWatch, FiveRegiments, NezhaSea, NightWardens, SandScroll, Shanhai, SnowTemple |
| `t` | 7 | `createTextTable`, `pickLanguage` (@egret/engine/kit) | FiveRegiments, IroncladBlitz, NightWardens, NineProvinces, SandScroll, SkyforgeBlitz, StarBanner |
| `backdrop` | 6 | – | CanalWatch, InquestScrolls, MechanismCity, NightWardens, SandScroll, Wulin |
| `brush` | 6 | – | FengshenChronicle, LoveElective, LubanBridge, OneScroll, Shanhai, SkyboundPress |
| `createAudio` | 6 | – | FPS, FivePhases, LoveElective, Rally, SnowTemple, jelly-pandas |
| `createEffects` | 6 | – | CanalWatch, FiveRegiments, Shanhai, SnowTemple, StarBanner, TeaHorseRoad |
| `createScreenKit` | 6 | – | IroncladBlitz, MechanismCity, NightWardens, SandScroll, SkyforgeBlitz, TeaHorseRoad |
| `createScreens` | 6 | – | FiveRegiments, NezhaSea, OperaDrums, PeachCreek, StarBanner, TaiwanMahjong |
| `createWorld` | 6 | – | CanalWatch, IroncladBlitz, LoveElective, NightWardens, SkyboundPress, Wulin |
| `cross` | 6 | – | FPS, FiveRegiments, Shanhai, SkyboundPress, SkyforgeBlitz, Wulin |
| `CUES` | 6 | `createAudioCues`, `encodeWav` (@egret/engine/kit) | FengshenChronicle, FivePhases, NightWardens, OperaDrums, PeachCreek, Wulin |
| `draw` | 6 | – | LoveElective, NezhaSea, SandScroll, SnowTemple, TaiwanMahjong, Tidewake |
| `emblem` | 6 | – | CanalWatch, FivePhases, NineProvinces, Shanhai, SkyboundPress, Tidewake |
| `inlay` | 6 | – | FiveRegiments, MechanismCity, NineProvinces, Shanhai, SkyboundPress, jelly-pandas |
| `inside` | 6 | – | FiveRegiments, NineProvinces, PeachCreek, Shanhai, SkyboundPress, SnowTemple |
| `leaf` | 6 | – | CanalWatch, FPS, SkyboundPress, SnowTemple, Wulin, jelly-pandas |
| `paint` | 6 | – | FPS, LoveElective, PeachCreek, SkyboundPress, TeaHorseRoad, Tidewake |
| `pause` | 6 | – | LanternShadows, NezhaSea, Rally, SkyboundPress, TaiwanMahjong, TeaHorseRoad |
| `pavilion` | 6 | – | NineProvinces, Rally, SandScroll, Shanhai, Tidewake, jelly-pandas |
| `pluck` | 6 | – | FiveRegiments, LubanBridge, MechanismCity, OperaDrums, SandScroll, TeaHorseRoad |
| `poly` | 6 | – | FPS, LoveElective, LubanBridge, NightWardens, Shanhai, SnowTemple |
| `post` | 6 | – | PeachCreek, Shanhai, SkyboundPress, SnowTemple, Tidewake, Wulin |
| `rect` | 6 | – | LoveElective, LubanBridge, NineProvinces, OperaDrums, Shanhai, jelly-pandas |
| `reeds` | 6 | – | CanalWatch, LubanBridge, NineProvinces, OneScroll, Shanhai, SnowTemple |
| `render` | 6 | – | FiveRegiments, IroncladBlitz, LoveElective, PeachCreek, SkyforgeBlitz, Wulin |
| `row` | 6 | – | CanalWatch, FPS, FiveRegiments, LoveElective, NineProvinces, jelly-pandas |
| `show` | 6 | – | IroncladBlitz, MechanismCity, NightWardens, SandScroll, SkyforgeBlitz, TaiwanMahjong |
| `silk` | 6 | – | LoveElective, NineProvinces, Rally, SandScroll, SkyboundPress, jelly-pandas |
| `smooth` | 6 | – | FPS, LoveElective, NineProvinces, SkyboundPress, SnowTemple, jelly-pandas |
| `spawn` | 6 | – | CanalWatch, NezhaSea, NightWardens, NineProvinces, SnowTemple, StarBanner |
| `stamp` | 6 | – | FiveRegiments, LanternShadows, LoveElective, PeachCreek, SnowTemple, Tidewake |
| `surface` | 6 | – | FPS, MechanismCity, NineProvinces, Shanhai, Tidewake, Wulin |
| `texture` | 6 | – | FengshenChronicle, LubanBridge, OperaDrums, SkyboundPress, TeaHorseRoad, Wulin |
| `tick` | 6 | – | FengshenChronicle, NineProvinces, PeachCreek, SkyboundPress, TeaHorseRoad, Tidewake |
| `wash` | 6 | – | InquestScrolls, LoveElective, LubanBridge, PeachCreek, Rally, SkyboundPress |
| `build` | 5 | – | CanalWatch, FivePhases, Rally, Tidewake, Wulin |
| `clock` | 5 | – | FPS, LoveElective, NightWardens, Rally, SkyboundPress |
| `court` | 5 | – | CanalWatch, FengshenChronicle, PeachCreek, Shanhai, SnowTemple |
| `diamond` | 5 | – | FivePhases, LanternShadows, Shanhai, TeaHorseRoad, Tidewake |
| `ENEMIES` | 5 | – | FPS, FengshenChronicle, FivePhases, NezhaSea, jelly-pandas |
| `glow` | 5 | – | FengshenChronicle, LoveElective, PeachCreek, Shanhai, Wulin |
| `hall` | 5 | – | CanalWatch, LubanBridge, PeachCreek, TeaHorseRoad, Wulin |
| `heading` | 5 | – | NineProvinces, Rally, SnowTemple, Tidewake, Wulin |
| `land` | 5 | – | FiveRegiments, LanternShadows, SandScroll, SkyboundPress, SnowTemple |
| `lattice` | 5 | – | FPS, OneScroll, PeachCreek, Rally, Wulin |
| `main` | 5 | – | FiveRegiments, Rally, SnowTemple, Tidewake, jelly-pandas |
| `openUi` | 5 | – | CanalWatch, InquestScrolls, LubanBridge, NezhaSea, OperaDrums |
| `pagoda` | 5 | – | CanalWatch, OneScroll, PeachCreek, Tidewake, Wulin |
| `paragraph` | 5 | – | CanalWatch, LubanBridge, NineProvinces, TaiwanMahjong, jelly-pandas |
| `path` | 5 | – | FengshenChronicle, MechanismCity, PeachCreek, SnowTemple, Tidewake |
| `random` | 5 | `createRandom`, `hashSeed` (@egret/engine/kit) | NezhaSea, NineProvinces, Shanhai, SnowTemple, StarBanner |
| `split` | 5 | – | FiveRegiments, NineProvinces, Rally, Shanhai, SnowTemple |
| `tree` | 5 | – | CanalWatch, LoveElective, NineProvinces, Tidewake, Wulin |
| `unlocked` | 5 | – | FengshenChronicle, InquestScrolls, LubanBridge, Shanhai, Tidewake |
| `workshop` | 5 | – | CanalWatch, NineProvinces, OneScroll, Shanhai, Wulin |
| `wrap` | 5 | – | CanalWatch, LubanBridge, NezhaSea, Rally, SandScroll |
