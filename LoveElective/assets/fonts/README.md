# Love Campus TC

The game's dialogue font is a variable weight 400–800 subset of Noto Sans TC, covering the Taiwanese Traditional Chinese text used by the game. The font ships with the game and can be used independently of system language or installed CJK fonts.

- Source from the pinned Noto Sans TC directory. [Google Fonts source](https://github.com/google/fonts/tree/3be1884c48c3e45b52ecc725676a08f87776373e/ofl/notosanstc)
- License [SIL Open Font License 1.1](OFL-NotoSansTC.txt). The font is subsetted, renamed and converted to WOFF2. The original license is included as distributed upstream.
- To regenerate after changing the story, use fonttools 4.61.1 with Brotli 1.2.0 and the pinned upstream `NotoSansTC[wght].ttf` and `OFL.txt`. Run `python tools/build-dialogue-font.py <ttf> <license>` from the game directory.

遊戲內建台灣繁體字型，保留 400 至 800 的字重變化，避免小字標籤使用瀏覽器模擬粗體。對話不依賴系統語言；未收錄的符號由瀏覽器使用系統字型補足。
