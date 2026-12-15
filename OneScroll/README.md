# 墨印徽州 · Huizhou in Ink

## 简介 · Introduction

《墨印徽州》是[白鹭 7.2.1](https://github.com/cnedwin/Egret_rebuild) 的竖屏 3D 彩墨冒险。胡伯洋从衢州水亭门入画，在徽州印坊亲手套印，沿新显出的廊道去南孔书屋补全游记。目前是包含三个场景的可玩首章。[在线试玩](https://cnedwin.github.io/PortedGamesEgret/OneScroll/) · [实机画面](https://cnedwin.github.io/PortedGamesEgret/#/huizhou) · [设计与文化来源](DESIGN.md)

A portrait 3D ink-painting adventure and first playable slice. Recover paths with ink and a two-block print, then follow them into the old town.

## 玩法与操作 · How to play

在仓库根目录运行 `python3 -m http.server 8080`，打开 `http://localhost:8080/OneScroll/`。触屏左下拖动、右下互动、场景区双指捏合。键盘用方向键或 WASD 移动、E/Enter 互动、Q/R 缩放。套印时用左右键转版，Enter 压印。游记可用 J 打开，Esc 关掉。

抬头看水亭门，向前走到系船石附近，沿水面向上划一笔或点「落笔」，桥板会从近岸逐段铺到对面。也可以先去左岸观倒影，把倒影笺收进游记，印坊的花青底稿会多一叶船，套版方向也随之改变。

打开右上角的「游记」，点「胡伯洋小像」，点「近看」观察眉眼、耳廓和鬓发，点「全身」看交领、玉簪和书匣。左右滑动可转身。按「回到旅途」回到原地。键盘用 J、Enter 打开小像，用左右键转身，R 近看，Q 看全身，Esc 退出。

在徽州可去毛豆腐摊，亲手下锅、看边缘煎黄、翻面，再分给同行人。印桌先压墨版，再照城楼和塔影转动花青版。左右滑动转版，轻点纸面压印。错印会保留原本的墨线和错位的重影。两版对齐后，亲手走过显出的廊道，从许国石坊去南孔收卷。

## 引擎能力对照表 · Engine capabilities

| 白鹭能力 | 用途 | 文件 |
|---|---|---|
| World3D、透视相机 | 竖屏跟随，过石坊时退镜，游记中切换人物近景 | `src/world.mjs`, `src/framing.mjs` |
| 蒙皮与骨骼、程序生成网格 | 角色动作、交领提花、徽派街巷、曲面瓦檐与石雕 | `src/figures.mjs`, `src/portrait-surface.mjs`, `src/traveler-motion.mjs`, `src/lanes.mjs`, `src/roof-tiles.mjs` |
| PlanarReflection3D、材质和后处理 | 水波、倒影、湿石、飘叶和纸纹 | `src/ink-light.mjs`, `src/grove.mjs` |
| `play3dAttached` | 一次 Play 时钟驱动 3D 和 2D 界面 | `src/main.mjs` |
| `Sprite`、Graphics、Play Text | 标题、情境按钮、游记、对印图案 | `src/scroll-ui.mjs` |
| `touchStick`、`gestures` | 移动、双指缩放、画桥、滑动转版与查看人物 | `src/main.mjs` |
| glTF/GLB 载入与作用域 | 加载详细铁鏊模型并控制资源寿命 | `src/scroll-assets.mjs` |
| Egret 浏览器混音器 | 三地环境声和动作拟音 | `src/soundscape.mjs` |
| Play 与 World3D 计时回调 | 分区统计更新间隔、CPU 提交时间与实际绘制 | `src/scroll-profile.mjs` |

## 已验证 · Verified

规则、引擎导入和行人动画见 `test/*.test.mjs`。浏览器实走完整首章，另录 iPhone 真机路线。两种环境及性能口径见 [QUALITY.md](QUALITY.md)。

## 已知问题 · Known issues

地标根据公开资料做风格化建模。当前使用三地环境声和操作拟音，背景配乐未启用。模型与声音来源见 [素材说明](assets/README.md) 和 [声音说明](assets/audio/SOURCES.md)。真机录制期间有长帧，低端机和 iPhone 双指手势仍需单独验证。

## 已解决 · Solved

规则覆盖临水边界、桥梁开通前后的通行限制、错印重试与重开状态。规则在 Node 中独立运行。

## 未完成 · Unfinished

首章进度只在本次游玩期间保留，刷新页面或重游会回到起点。后续章节、跨会话存档、配音与原生打包尚未完成。

## 目录结构 · Layout

`index.html` 是试玩入口。`src/expedition.mjs` 是规则，`src/world.mjs` 和 `src/scroll-ui.mjs` 是场景及界面，`src/main.mjs` 接入引擎。`src/soundscape.mjs` 管声音，`src/scroll-profile.mjs` 管性能记录。`test/` 包含规则及竖屏验收。

## 引擎副本 · Engine copy

来自 `v7.2.1` 提交 `34e9fa8378aec88e5e8ca83a875cad48564562c9`，由该版 `tools/vendor-game.mjs` 从官方发行模块生成。使用入口、依赖与许可见 [vendor/SOURCE.md](vendor/SOURCE.md)。
