# 島夜雀室字型 · IslandTC

台數表、手牌提示與選單使用本地繁中子集，讓沒有安裝繁體中文字型的裝置也能讀清規則。內含 328 個字元，支援 400–700 字重，西文仍沿用原字體。若字型載入失敗或超過 1.2 秒，該局保留系統字型，避免排版中途變動。

The menus, rules and hand hints use a local 328-character Traditional Chinese subset, with weights from 400 to 700. Latin type stays unchanged. The game keeps system fonts for the session if loading fails or takes longer than 1.2 seconds, so existing paragraphs do not reflow.

- [上游原始碼 · Pinned Noto Sans TC](https://github.com/google/fonts/tree/3be1884c48c3e45b52ecc725676a08f87776373e/ofl/notosanstc)
- [字型授權 · SIL Open Font License 1.1](OFL.txt)
- 工具保留所需字元、縮小字重範圍、更名並輸出 WOFF2。用 fonttools 4.61.1 和 Brotli 1.2.0，於遊戲根目錄執行下列指令。· The tool subsets the glyphs, narrows the variable axis, renames the family and encodes WOFF2. With fonttools 4.61.1 and Brotli 1.2.0, run from the game folder.

```sh
python tools/table-font.py 'NotoSansTC[wght].ttf' OFL.txt
```
