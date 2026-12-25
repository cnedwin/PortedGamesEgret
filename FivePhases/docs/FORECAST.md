# Move previews and visual feedback · 观阵和视觉反馈

## Reading a move

Tap a piece or hold it without crossing the swap threshold. The gold arrow shows the current choice. White arrows show other legal neighbours. On a mouse, select a piece and hover a different marked neighbour. On touch, move slightly in that direction and release, or tap an adjacent tile to swap as usual. Tap the selected piece again to deselect.

Brackets mark the **first wave after the swap**. The header gives the starting row and column, direction, total cleared cells across all waves and wave count. The energy panel switches to gains after the cap. A mint ribbon marks a card that will become playable. A full board clear from two special pieces can show zero gain on its first wave under the existing rules.

**Hint** cycles legal moves in board order. It spends no steps and does not rank moves. **Swap** plays the displayed move. With game focus, use H to cycle, F to confirm and Escape to dismiss. The Swap button includes the coordinates, direction, clear count, waves, energy and newly playable card count in its accessible name. Use `?lang=en` for the forecast controls. The rest of the game retains its original Chinese interface.

## 如何读懂观阵

点一格，或按住棋子并保持在交换距离内。金色箭头是当前预览的走法，白色箭头指向其他可行邻格。鼠标可先选中再悬停另一方向。触屏可沿该方向轻拖后松开。按原来的方式点相邻一格或拖过交换距离，仍会立即交换。再点一次选中格即可取消。

角标标记**交换后首波消除的位置**。左上方先显示起点行列和方向，再显示这一手合计消除的格数与连锁层数。能量栏切换为考虑上限后的实际增量。青色飘带标记这一手之后新增的可用手牌。两块特殊棋子交换清全盘时，按原规则首波可能没有能量收益。

「观阵」按棋盘顺序循环展示合法的一手，不耗步数，也不会按收益排名。「交换」执行当前预览。画布获得焦点时可按 H 查看、F 确认、Esc 取消。「交换」的无障碍名称包含起点、方向、总消除格数、连锁层数、能量与新增可用手牌数。`?lang=en` 可切换观阵控件，原有游戏主体仍为中文。

## Implementation · 实现

- [Rules](../src/core/battle.mjs) run the ordinary settlement on a copy of the board, random state, enemy, energy and mutable cards. The preview includes cascades and wild discounts. Settlement on confirmation still runs against the live game. 预览在棋盘、随机状态、敌人、能量和手牌副本上执行原有结算，包含连锁和星轨减费。确认时仍在实际对局上结算。
- [One original material](../src/view/phase-shader.mjs) shades the existing cover dial, marks a choice, dissolves tiles and briefly lights the hit portrait. [The controller](../src/view/phase-light.mjs) drives one 1.4-second sweep over the dial and a 1.2-second sheen on the pieces. Play draws on demand, so the still title retains its last frame and input remains live. It reads no background copy and uses no shader clock or new texture. Reduced motion keeps the static guide. 同一份原创材质用于封面五行盘、预览扫光、消除和立绘受击。标题只扫光一周，耗时 1.4 秒，选中扫光持续 1.2 秒。Play 按需绘制，静止标题保留末帧，输入继续响应。无需复制屏幕、着色器时钟或新贴图。减弱动态效果下保留静态指引。
- [Board sprites](../src/view/board-view.mjs) return their materials and are reused across encounters, including an interrupted clear. [Combat text](../src/ui/hud.mjs) uses Play strokes and shadows. 棋子在关卡之间复用，清除中途重开也会解除材质。数字用 Play 的描边与阴影提高对比度。

## Local verification · 本地验证

After hydrating the engine copy, run in `FivePhases` with the repository's Playwright installation. 还原引擎副本并安装仓库的 Playwright 依赖后，在游戏目录运行以下命令。

```sh
node --test test/*.test.mjs src/portrait/*.test.mjs src/view/*.test.mjs
node --import ./vendor/node-register.mjs test/check-phase-shader.mjs
node test/forecast.mjs
node test/accept.mjs
```

To refresh the generated module after editing the shader, add `--emit` to the second command and save stdout as `src/view/phase-shader-built.mjs` in UTF-8 without a BOM and with LF. Run the command again without that flag. 修改着色器后，在第二条命令末尾加 `--emit`，将输出按 UTF-8 无 BOM、LF 写入生成模块，再去掉参数重新校验。

On 2026-12-25, Node 24.24.0 passed 103 tests, including cancellation after selecting a different tile. The generated module matched the vendored compiler's GLSL, WGSL and Metal outputs. Windows headless Edge 159.0.4402.78 with SwiftShader exercised WebGL2, including a deliberately prepared two-special clear, keyboard and touch emulation. The initial shader report showed two programs, none compiling or refused, and zero screen copies. This run did not establish physical-device performance, WebGPU or Metal rendering, screen-reader speech or publication.

2026-12-25，Node 24.24.0 通过 103 项测试，覆盖改选棋子后的触控取消。预编译模块与游戏自带编译器生成的 GLSL、WGSL、Metal 数据一致。Windows 无头 Edge 159.0.4402.78 使用 SwiftShader 验证 WebGL2，包含人为布置的双特殊全盘消除、键盘和模拟触控。首屏报告两个程序，编译中、拒绝及屏幕复制均为零。真机性能、WebGPU 和 Metal 实际绘制、读屏软件朗读及线上发布均未在本次验证范围内。
