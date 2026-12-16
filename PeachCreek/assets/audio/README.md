# Peach Creek audio · 桃溪声景

## Ferry at Dawn · 桃溪晓渡

[Ferry at Dawn](ferry-at-dawn.mp3) opens with four bars of plucked strings. A breathy flute answers the theme over the creek. The second passage places a quiet reed tone under the melody before the flute returns one last time. The 24 bars in D pentatonic include a few distant birds and the sound of moving water.

[《桃溪晓渡》](ferry-at-dawn.mp3)以四小节拨弦起句，箫声隔溪相和。中段加入轻柔的簧音，再由箫声引回主旋律。全曲以 D 宫五声音阶写成，共 24 小节，其间穿插远处的鸟鸣与溪水声。

The [score and synthesis code](../../tools/creek-score.py) were authored for this game with AI assistance. Every instrument, bird call, ripple and reflection was synthesized from equations and seeded noise. The piece contains no third-party recordings, sample libraries or melodies. The game also retains its earlier original recording [Peach Creek](peach-creek.mp3). The [fourteen interaction cues](../../src/sound.mjs) use the game's own synthesis code.

[曲谱及合成程序](../../tools/creek-score.py)由 AI 辅助为本游戏原创。乐器、鸟鸣、溪水和回声均通过数学函数及固定种子的噪声合成，未使用第三方录音、采样库或曲调。游戏保留原有配乐[《桃溪》](peach-creek.mp3)。[十四种操作音](../../src/sound.mjs)由游戏代码合成。

## Playback and rendering · 播放与导出

The tracks alternate after a player action. Only one score at a time is held as decoded audio. Music and effects can be muted independently. The two recordings measured −17.0 and −16.8 LUFS respectively using FFmpeg's EBU R128 analysis of the MP3 files.

玩家操作后，两曲轮播。混音器每次只保留一首解码后的配乐，配乐与音效可以分别关闭。用 FFmpeg 对 MP3 文件做 EBU R128 分析，两曲综合响度分别为 −17.0 和 −16.8 LUFS。

To render only the new track again, run the following command from the game directory. It replaces `assets/audio/ferry-at-dawn.mp3`. This export used Python 3.12, NumPy 2.3.5 and FFmpeg 7.1 with libmp3lame. The game plays the packaged MP3 directly.

如需重新导出新曲，在游戏目录运行下列命令。该命令将覆盖 `assets/audio/ferry-at-dawn.mp3`。本次导出使用 Python 3.12、NumPy 2.3.5 和带 libmp3lame 的 FFmpeg 7.1。游戏直接读取随附的 MP3 文件。

```sh
python tools/creek-score.py
```
