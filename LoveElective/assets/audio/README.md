# 《心動選修課》劇情與日常聲音素材

[語音清單](voice/manifest.json) 收錄 135 句繁體中文對白。白露特別篇有 22 句，林夏泳池夜練、唐蜜睡衣小聚和白露泡湯後的休息室各有 5 句。七條紀念物路線各有 5 句，共 35 句。七位學姊另有 28 句心事對白與 35 句光影集新配音。

[約會劇本](../../src/story/keepsake-dates.mjs) 的語音編號固定對應同一位學姊。01 是初次提問，02 和 03 是兩個回答各自觸發的回應，04 和 05 則是下次依約碰面的台詞。回看沿用當時的選擇。遊戲只在需要時下載單句，英文字幕也保留中文語音。

七位角色均使用原創合成聲線。沈清歌、林夏、葉知微、唐蜜與白露沿用原有試音，蘇晚晴與顧星瀾各有新的試音。新錄音依臺灣日常對話調整措辭與停頓，個別字音仍帶有合成腔。

| 角色 | 声音与表演 |
| --- | --- |
| 林夏 | 明亮爽快，邀约轻扬，说到安全和承诺时落得稳 |
| 唐蜜 | 轻亮带笑，调侃后留半拍，认真说话时收住笑意 |
| 白露 | 柔和偏低，犹豫、释然和道谢各有节奏 |
| 沈清歌 | 平稳清楚，答应帮忙与说明界线时轻重分明 |
| 葉知微 | 節拍俐落，推理先說重點，笑意藏在末句 |
| 蘇晚晴 | 輕柔明亮，先看畫再問話，靠近時放輕聲音 |
| 顧星瀾 | 略低的音色，惜字如金，在意的事留半拍再說 |

四首场景配乐为本项目原创编曲及代码合成，制作时使用自定义琴音、拨弦、柔和铺底和短空间反射。源码在 music/compose.py。文件为 44.1 kHz 双声道 MP3，128 kbps，分别约 80、69、74、83 秒。编码保留延迟与尾部补偿，制作时解码校验了帧数和循环接缝。音乐与语音分别按剧情需要加载。

| 场景编号 | 音乐与用途 |
| --- | --- |
| bailu-zero-night | 夜信与回忆，轻触琴音、低音与留白 |
| bailu-zero-mystery | 图书馆和终端查证，稀疏钟琴与拨弦应答 |
| bailu-zero-warm | 换装、观星和新的观测纪录，暖色钢琴和柔和拨弦 |
| campus-social-day | 日常校园与公共休息室小聚，轻快钢琴、拨弦和柔和刷奏 |

语音、音乐和音效由白鹭原生混音器的独立声道播放。配乐在对白开始时以 8 毫秒压低，待语音结束 120 毫秒后再用 360 毫秒恢复。下一句或重听会取消正在等待的恢复。声音面板中的音量和静音设置会保存在当前浏览器。

常规校园默认播放 campus-social-day。网络未能提供该文件时，原有短合成曲继续作为备用。已经解码的音乐保留当前曲目与淡入曲目，旧曲退出后释放，避免多场景游玩时积累长音轨。

## 制作来源

- 原创试音使用 [Qwen3-TTS 1.7B VoiceDesign](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign)，并以 [Qwen3-TTS 0.6B Base](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-0.6B-Base) 复用各角色的合成参考音色。两者模型页均声明 Apache-2.0。
- 制作时使用本机 Python、PyTorch 与 FFmpeg。对白成品为 24 kHz 单声道 MP3。游戏发布包含 MP3，不需要在玩家设备安装语音模型。

## Audio production

The [manifest](voice/manifest.json) lists 135 lines, including 28 relationship lines and 35 new recordings for Films. The original 37 include 22 for Bai Lu’s interlude and 15 for three optional social scenes. The [date scripts](../../src/story/keepsake-dates.mjs) add 35 lines across seven characters. Each has an opening question (01), two responses (02–03) and two invitations (04–05), selected according to the player’s answer. A replay uses the original branch. Chinese speech is available with English subtitles.

The five existing original synthetic voices return. Wanqing and Xinglan have two newly designed voices. The delivery aims for conversational Taiwanese Mandarin, with some variation in accent and synthetic intonation. Timing, emphasis and dynamics follow the dialogue. Qwen3-TTS VoiceDesign and Base are used for local audio production, and both model cards declare Apache-2.0. The game distributes 24 kHz mono MP3 dialogue, four original scene scores and the music composition source. The 35 keepsake date lines use 96 kbps and total about 143 seconds. From the game directory, run `node --test test/keepsake-dates.test.mjs` to check both branches, actor and subtitle pairs, and each new MP3’s SHA-256.
