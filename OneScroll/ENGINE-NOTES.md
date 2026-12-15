# 引擎笔记 · Engine notes

《墨印徽州》使用[白鹭 7.2.1 的固定副本](vendor/SOURCE.md)。以下记录分别来自 iPhone 自动触摸和渲染回归测试。
Huizhou in Ink uses the [pinned Egret 7.2.1 build](vendor/SOURCE.md). The notes cover automated touch input on iPhone and rendering regression tests.

### 1. 抬手坐标回到按下点 · A drag ends at the press coordinates — 已在游戏侧绕过 / worked around
<!-- engine-note: {"id":"OneScroll#1","status":"worked-around","topic":"safari-drag-release-coordinates","workaround":["src/framing.mjs","src/main.mjs","src/scroll-ui.mjs"]} -->

- **现象 · What happens**　iPhone SafariDriver 上划画桥或横划转版时，部分 `pointerup` 回报按下点，最后的 `pointermove` 和 `touchend` 仍指向终点，抬手时的累计位移因而归零。 · Some SafariDriver swipes on iPhone report the press position on `pointerup` even though the last move and `touchend` agree on the destination. The bridge stroke or plate turn then ends with zero displacement.
- **绕过办法 · Workaround**　[拖动记录](src/framing.mjs#L45)只保留当前手势最近一次起始或移动事件。仅当结束时两个方向的累计位移都为零，且最近位移至少为 8 个游戏单位，才沿用最近的位移。取消时清空记录。第二指接管时撤销画桥预览。 · Keep the latest start or move for this drag. Reuse its displacement only if the final totals are both zero and the previous displacement spans at least eight game units. Clear the trace on cancellation and discard the ink preview when a pinch takes over.
- **建议 · Suggestion**　回放[抬手、回拖和取消序列](test/framing.test.mjs#L60)，同时比较系统触点与引擎手势的终点。 · Replay the [release, retrace and cancellation cases](test/framing.test.mjs#L60) and compare system and gesture end positions.
- **状态 · Status**　已在游戏侧绕过。仅在自动化序列中观察到回跳，原因尚未定位。 · Worked around in the game. The cause of the jumps observed during automation remains unconfirmed.

### 2. 水面与湿石共用倒影 · A shared reflection for water and wet stone — 已写入文档 / documented
<!-- engine-note: {"id":"OneScroll#2","status":"documented","topic":"world3d-reflection-cost","workaround":["src/ink-light.mjs","src/main.mjs"]} -->

- **现象 · What happens**　镜头停在渡口时，水纹和笔迹仍在变。逐帧为水面和湿石分别绘制倒影，会重复提交同一片岸景。 · Ripples and ink keep moving at the quay even with a still camera. Rendering a mirror for each surface every frame would redraw the same bank twice.
- **游戏里 · In the game**　两种材质[共用一张 320 × 448 的无阴影反射贴图](src/ink-light.mjs#L207)。水纹逐帧更新，静止时倒影每隔约 0.12 秒更新一次，转身、切区或镜头变化会提前刷新。封面就绪且首帧绘制完成后，[暂停被遮住的视图](src/main.mjs#L265)并跳过镜面预绘。 · Both materials sample one shadowless 320 × 448 mirror. Ripples update each frame. The mirror refreshes about every 0.12 seconds at rest and earlier on turns, district changes or camera movement. Once the cover and first frame are ready, pause the hidden 3D view and skip its mirror pass.
- **建议 · Suggestion**　统计镜面预绘次数，分别验证[静止与转身](test/ink-light.test.mjs#L36)和[封面遮挡](test/accept.mjs#L134)。 · Count reflection passes and test still views, turns and the opaque title cover separately.
- **状态 · Status**　[引擎指南](vendor/egret/guide/cards/perf/world3d-draw-cost.txt)已记录减少镜面开销的做法。 · The engine guide documents how to reduce reflection cost.
