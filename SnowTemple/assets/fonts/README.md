# 战斗字图集 · Combat glyph atlas

游戏通过白鹭 `loadTexture` 和 `createBitmapText` 加载无损图集 `snow-combat.webp`，字形度量保存在
`src/ui/combat-glyphs.mjs`。图集由 600 字重的 Noto Serif SC 渲染。该字体来自 Google Fonts 的
固定版本，按 SIL Open Font License 1.1 授权。

当前页面大小为 2048 × 960，共 559 个字形。预载与白鹭读取共用 [glyph-page.mjs](../../src/ui/glyph-page.mjs) 的地址。切换图集尺寸或字形顺序时应同时更新页面版本和 HTML 预载。

The 2048 × 960 page contains 559 glyphs. Preload and runtime use one URL. When changing the grid or glyph order, update its revision and the HTML preload together.

The atlas was rendered from Noto Serif SC at weight 600. Egret loads the texture
and draws it with the checked-in bitmap font metrics. [Font source](https://github.com/google/fonts/tree/2e61f4355afd22b801791b0df176065082423b87/ofl/notoserifsc) · [License](NotoSerifSC-OFL.txt)

After changing the combat vocabulary, download the pinned variable font and
regenerate both files from the game directory with Python, Pillow 11.3 and Node.

```sh
curl --fail --location --output /tmp/NotoSerifSC.ttf 'https://raw.githubusercontent.com/google/fonts/2e61f4355afd22b801791b0df176065082423b87/ofl/notoserifsc/NotoSerifSC%5Bwght%5D.ttf'
python3 tools/generate-combat-font.py /tmp/NotoSerifSC.ttf
```
