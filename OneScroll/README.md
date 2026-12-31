# 墨印徽州 · Huizhou in Ink

## 简介 · Introduction

《墨印徽州》是[白鹭 7.7.0](https://github.com/cnedwin/Egret_rebuild) 的竖屏 3D 彩墨冒险。胡伯洋从衢州水亭门入画，在徽州印坊亲手套印，沿新显出的廊道去南孔书屋补全游记。三幕各有一首原创配乐，六方风物印可以跨局收藏。研朱砂补印第三版、校勘残卷可解锁全彩合卷。[在线试玩](https://cnedwin.github.io/PortedGamesEgret/OneScroll/) · [实机画面](https://cnedwin.github.io/PortedGamesEgret/#/huizhou) · [设计与文化来源](DESIGN.md)

The first chapter is a portrait 3D ink-painting adventure built with Egret 7.7.0. Paint a bridge at Shuiting Gate, open a path with ink and indigo blocks in Huizhou, and restore a travel journal at Nankong Reading Hall. Collect six seals across runs, align an optional vermilion block, and restore a manuscript to unlock the full-colour ending. Each district has its own original score.

## 玩法与操作 · How to play

封面左下角切换中英文。默认中文，也可用 [English](https://cnedwin.github.io/PortedGamesEgret/OneScroll/?lang=en) 直接打开英文版。两种语言共用同一本游记和印谱。封面按 Tab 切换操作，Enter 确认，M 切换声音。

Choose English on the cover, or open `?lang=en`. Both editions share the same bookmark and album. Tab moves focus, Enter selects and M toggles audio. Click or tap the ground, drag to steer, or use WASD. Movement stops at obstacles. At the pier, swipe up over the water to paint. Tap the lower right or press E to interact. Pinch or use Q/R to zoom. Open the journal with J and switch pages with Tab.

在仓库根目录运行 `python3 -m http.server 8080`，打开 `http://localhost:8080/OneScroll/`。点击地面走到落点，遇障碍停下。鼠标、触屏都能拖动行走，松开即停。靠岸后留出水面划笔区，仍可拖动左下摇杆。右下互动、场景区双指捏合。键盘用方向键或 WASD 移动、E/Enter 互动、Q/R 缩放。套印时用左右键转版，Enter 压印。游记可用 J 打开，Esc 关掉。

抬头看水亭门，向前走到系船石附近，沿水面向上划一笔或点「落笔」，桥板会从近岸逐段铺到对面。过桥前也可先去左岸观倒影（得【水影】印并改变花青底稿小舟），或赴右岸覆纸传拓古渡诗碑（得【古渡】印）。

画桥、印成一版、收印或过坊后自动存页。标题页选「接着上回看」（Enter / 手柄 A）回到上次停留地，移动可立即略过停镜。「另起一卷」（N / 手柄 Y）仅重置本卷，仍保留总谱。

Resume a finished step from the cover with Enter or A. Start a new volume with N or Y to keep only the permanent album.

打开右上角的「游记」，既可切换「风物印谱」查阅六方朱印与跨局收藏，也可点「胡伯洋小像」，点「近看」观察眉眼、耳廓和鬓发，点「全身」看交领、玉簪和书匣。左右滑动可转身。按「回到旅途」回到原地。键盘用 J 打开游记，Tab 或左右键切印谱，Enter 打开小像，R 近看，Q 看全身，Esc 退出。

在徽州可去西巷毛豆腐摊，盯准琥珀金边火候翻面与起锅，双面皆中黄金区间可得【知味】印；去东巷丹青铺辨识辰砂并细研三次可得【丹青】印，解锁印坊第三块「朱砂点景版」；在许国石坊南畔辨明四面八柱与双鸟石狮可得【石坊】印。印桌先压墨版，再转正花青版开路；携辰砂时可继续旋转并微调水平游标套印朱砂版。最后在南孔书屋西案补齐三句残卷（得【校书】印），即可在堂前解锁「徽衢三家合卷」全彩珍藏落款与神品评定。

## 引擎能力对照表 · Engine capabilities

| 白鹭能力 | 用途 | 文件 |
|---|---|---|
| `createSurfaceMaterial3D` · `space: 'object'` (7.4) | 水亭门的乌篷船随水起伏，木纹贴着船板移动 · The grain follows the planks as the covered boat bobs at Shuiting Gate. | `src/world.mjs` |
| `game.text` · `shadow` (7.5) | 朱砂印章和主按钮上的浅色字加深色底影 · A fine shadow separates pale lettering from the vermilion seals and primary buttons. | `src/scroll-ui.mjs` |
| World3D、透视相机 | 竖屏跟随，过石坊时退镜，游记中切换人物近景 | `src/world.mjs`, `src/framing.mjs` |
| 蒙皮与骨骼、程序生成网格 | 角色动作、交领提花、徽派街巷、曲面瓦檐与石雕 | `src/figures.mjs`, `src/portrait-surface.mjs`, `src/traveler-motion.mjs`, `src/lanes.mjs`, `src/roof-tiles.mjs` |
| PlanarReflection3D、材质和后处理 | 水波、倒影、湿石、飘叶和纸纹 | `src/ink-light.mjs`, `src/grove.mjs` |
| `play3dAttached` | 一次 Play 时钟驱动 3D 和 2D 界面 | `src/main.mjs` |
| `arrange`, `createUiSemantics`, `createBrowserSemantics` | 封面按显示比例排布触控区，按同一边界发布读屏控件 · The cover scales its controls and exposes their actual hit areas to assistive technology. | [界面 / UI](src/scroll-ui.mjs), [启动 / Entry](src/main.mjs) |
| `Sprite`、Graphics、Play Text | 标题、情境按钮、游记与风物印谱、三色饾版与四处风物互动 | `src/scroll-ui.mjs`, `src/scroll-prints.mjs` |
| `touchStick`、`gestures` | 移动、双指缩放、画桥、滑动转版与查看人物 | `src/main.mjs` |
| glTF/GLB 载入与作用域 | 加载详细铁鏊模型并控制资源寿命 | `src/scroll-assets.mjs` |
| Egret 浏览器混音器 | 三幕立体声国风配乐、三地环境声与五声泛音拟音分轨混音 | `src/soundscape.mjs`, `src/music-score.mjs` |
| Play 与 World3D 计时回调 | 分区统计更新间隔、CPU 提交时间与实际绘制 | `src/scroll-profile.mjs` |

## 已验证 · Verified

在仓库根目录运行 `node OneScroll/test/accept.mjs`，加 `--english` 验收英文版。加 `--native-gpu` 可选用本机图形后端并打印实际渲染器。中文验收仍对照原有标题与人物近景，英文验收检查界面、控件名称和三幕进程。 / Run `node OneScroll/test/accept.mjs` from the repository root. Use `--english` for the translated route or `--native-gpu` to request the system GPU and report the renderer. The original title and portrait references remain on the Chinese route. The English walk checks the page language, control labels and all three districts.

规则、引擎导入和行人动画见 `test/*.test.mjs`。风物印谱、三色套印及全彩合卷已经浏览器复测。此前的 iPhone 真机路线和各轮环境见 [QUALITY.md](QUALITY.md)。 / Browser checks cover the seal album, three-colour print and full-colour ending. See the quality record for the earlier iPhone route and test conditions.

## 已知问题 · Known issues

- 7.5.0 本地复核仍需缩短首次加载时间。英文界面保留建筑上的历史题字。 / Startup still exceeds the [local target](QUALITY.md). Historical inscriptions remain on buildings in both editions.

地标根据公开资料做风格化建模。三幕背景配乐、环境声与操作拟音均采用物理建模与模态共振合成，尚无真人实录器乐与角色配音。模型与声音来源见 [素材说明](assets/README.md) 和 [声音说明](assets/audio/SOURCES.md)。真机录制期间有长帧，低端机和 iPhone 双指手势仍需单独验证。

## 已解决 · Solved

规则覆盖临水边界、桥梁开通前后的通行限制、古渡三段传拓、丹青辨矿研磨、三色套印旋转与水平精校、毛豆腐黄金火候、石坊考辨、残卷校勘与跨会话印谱存档。规则在 Node 中独立运行。

## 未完成 · Unfinished

未完成的操作在重进时重新开始，六方风物印谱、最高品第与落款图鉴通过浏览器本地存储跨会话保留。后续章节、配音与原生打包尚未完成。

## 目录结构 · Layout

`index.html` 是试玩入口。`src/expedition.mjs` 是探索与互动规则，`src/scroll-album.mjs` 管理六印总谱存档，`src/volume.mjs` 管理分卷续存，`src/world.mjs` 和 `src/scroll-ui.mjs` 是场景及界面，`src/main.mjs` 接入引擎。`src/soundscape.mjs` 与 `src/music-score.mjs` 管理三幕国风配乐及环境拟音混音，`src/scroll-profile.mjs` 管性能记录。`test/` 包含规则、印谱存档、配乐混音及竖屏验收。

## 引擎副本 · Engine copy

在仓库根目录运行以下命令，从共享快照还原本地引擎。 · Run this at the repository root to restore the local engine from the shared snapshot.

```sh
node tools/engine-files.mjs hydrate --game OneScroll
```

更新源码或引擎后，在仓库根目录运行 `node tools/field-bundle.mjs OneScroll`，再运行 `node --test tools/field-bundle.test.mjs`。启动包和源文件共用资源路径。用 `?modules=1` 单独复测源模块。

After editing sources or updating Egret, rebuild from the repository root with `node tools/field-bundle.mjs OneScroll` (esbuild 0.28.2), then run `node --test tools/field-bundle.test.mjs`. Use `?modules=1` for a direct source comparison.

来自 `v7.7.0` 提交 `8bf75d8048779bd53515ecd39a01f39942d65e81`，由该版 `tools/vendor-game.mjs` 从官方发行模块生成。使用入口、依赖与许可见 [vendor/SOURCE.md](vendor/SOURCE.md)。
