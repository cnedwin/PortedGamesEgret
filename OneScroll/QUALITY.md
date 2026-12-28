# 墨印徽州 · 样片验收

## 7.6.0 · 2026-12-28 · 落笔中断与续读 / Interrupted strokes and bookmarks

Mac 上 96 项 Node 测试通过。Edge 159、Apple M4 Pro Metal、400 × 860 模拟触控完成中文三幕，20 项验收通过。临时切离舞台或丢失焦点时，行走和未完成的笔画一起清空。双指取消、抬手落笔和跨页续读通过。封面和人物近景与原参考图相差 1.29% 和 0.67%。本轮未测手机。

All 96 Node tests and 20 Chinese browser checks passed on Mac with Edge 159, Apple M4 Pro Metal and a 400 × 860 emulated touch screen. Losing focus or leaving the stage clears queued movement and the unfinished stroke. The three districts, second-finger cancellation, ink on release and bookmark restoration passed. The cover differed by 1.29% and the portrait by 0.67% from the original references. No phone run.

## 7.5.0 · 2026-12-25 本地回归 / Local regression

白鹭 7.5.0 本地发布包，Node 89/89。Windows Chrome 159 无头模式，WebGL2、RTX 5090 Laptop，400×860 触控模拟。中文路线 18/18，原封面和人物近景差异 1.90% 与 1.61%，未替换基线。英文路线 16/16。两版走完三幕、传拓、煎豆腐、错印重试、朱砂版、石坊、校勘和合卷，跨页续读和另起一卷保留旧印谱。收卷时评定文字、落款图和按钮各有独立区域。

Local 7.5.0 bundle, 89/89 Node tests. Headless Chrome 159 on Windows, WebGL2 on an RTX 5090 Laptop GPU, simulated touch at 400×860. Chinese 18/18, unchanged cover and portrait references differed by 1.90% and 1.61%. English 16/16. Both routes covered the three districts, rubbing, frying, print realignment, vermilion, the arch, collation, the combined ending and bookmarks across pages. Starting over retained the album.

封面切换中英文后实点静音、恢复，切回中文用键盘开局。390×844 的静音控件从 81×35 修正到 81×47 CSS 像素，在 320×640 为 62×46。英文版翻译操作、印谱、提示与落款，场景建筑上的历史题字仍属原美术。未验收实体读屏、手柄、手机或 Safari。

Switched languages on the cover, muted and restored audio by touch, then started from the keyboard. Mute grew from 81×35 to 81×47 CSS pixels at 390×844 and measured 62×46 at 320×640. English covers controls, seals, prompts and endings. Historical inscriptions on buildings remain part of the artwork. Screen reader software, physical controllers, phones and Safari were not tested in this pass.

并行本地测试中，中文和英文首屏分别耗时 4.95 和 9.08 秒。三幕帧间隔 p95 中文为 8.3、4.4、8.4 ms，英文为 16.7、25.0、20.9 ms。采样含截图和跨窗口操作，受同期负载影响，不能据此推断语言开销或手机帧率。 / In concurrent runs the cover was ready in 4.95 s (Chinese) and 9.08 s (English). Frame interval p95 across the three districts was 8.3/4.4/8.4 ms and 16.7/25.0/20.9 ms respectively. These walks include captures and secondary pages under variable load. They do not isolate translation cost or predict phone performance.

[结果说明 / Test key](../docs/EGRET-7.5.md)

`node tools/quality.mjs OneScroll --native-gpu --no-write` 的 16 项自动检查通过 15 项，封面 T2 三个控件、I1、I3、A1、A2、E3 通过。F1 为 819 帧 p95 8.3 ms。唯一未达标项目 L1 为 6.7 秒 / 5.9 MB。 / 15 of 16 automated checks passed, including all three cover targets, English page text, keyboard focus, named controls and tab visibility. F1 measured 8.3 ms p95 over 819 frames. L1 was the sole failure at 6.7 seconds / 5.9 MB.

在 2D 宿主启动期间拒绝 3D 纹理，重试按钮不再被准备完的标题盖住。 / An early texture failure during 2D startup keeps Retry visible after title preparation.

首轮记录，含并行软件渲染。通用 verify 当时中止。 / Initial findings before fixes, including concurrent software rendering. The general verify run was aborted.

- F1 桌面帧时间 p95 ≤ 16.7 ms · Desktop frame time p95 ≤ 16.7 ms — p95 99.9 ms over 127 frames
- I1 中英文全可切换，英文下无中文 · Both languages; no Chinese left in English — no way to choose English found
- A1 键盘可到达控件，焦点可见 · The keyboard reaches controls; focus shows — Tab reached no named control
- A2 读屏读出主要按钮 · A screen reader names the main buttons — no named control in the accessibility tree
- E3 切到后台再回来不出错 · Hidden and shown again without errors — nothing in the game watches visibility

## 样片验收入口

- `node --test test/*.test.mjs` 覆盖移动、边界、路线显现、错印重试、收卷和引擎版本。
- `node test/accept.mjs --native-gpu`、`node test/accept.mjs --native-gpu --english` 复跑两种语言，输出实际渲染器与各幕数据。 / Repeat the two language routes, print the renderer and collect per-district timings.
- `node test/accept.mjs` 从实际 HTTP 入口跑竖屏完整路线，在减少动态效果下对照[封面](test/baseline/01-title.png)与[人物近景](test/baseline/01ca-face.png)。画面确认变更后可用 `node test/accept.mjs --update` 更新基线。浏览器采样和真机测量分开记录。

## 白鹭 7.2.6 · Egret 7.2.6

- 84 项 Node 测试通过。竖屏浏览器走完三色套印与结局。题字的预加载方式与引擎的 `fetch` 请求对齐后，Edge Metal 验收不再报告未使用的预加载。iPhone 15 Pro Max Safari 实测展开游记、进入码头并打开游记，题字只请求一次。
- All 84 Node tests passed. The portrait browser test covered the three-colour print and the ending. Matching the title preload to the engine’s `fetch` request removed the unused-preload warning in Edge with Metal. On iPhone 15 Pro Max, Safari loaded the lettering once while opening the scroll, entering the quay and reading the journal.

## 2026-12-12 · 风物印谱与三色套印 · Seal album and three-colour print

游戏版本 `0dffc0b`（#338），白鹭 7.2.1 / WebGL2。Node 84 项通过。Windows 上以 Edge Chromium 无头模式和 SwiftShader、400 × 860 CSS 像素的触屏视口跑过 16 项浏览器检查。覆盖古碑传拓、煎豆腐、三色套印、石坊考辨、残卷校勘、全彩合卷、重开后保留印谱和配乐场景切换。封面和人物近景原有截图基线均通过，HTTP 与控制台错误为 0。

At game revision `0dffc0b` (#338), 84 Node tests and 16 headless Edge Chromium checks passed. The run used Egret 7.2.1 / WebGL2 with SwiftShader in an emulated 400 × 860 touch viewport on Windows. It covered the new activities, the full-colour ending, album retention after restart, district audio switching and both existing image baselines, with no HTTP or console errors. This run did not measure hardware performance or listen to the mix on a phone.

本轮为软件渲染和模拟触屏，未重新测量手机性能或实听混音。400 × 860 视口的全彩合卷结局中，画卷顶边遮住了部分品第行文字。下方真机记录对应此前版本。 / In this viewport, the top of the final artwork partly covers the line that reports the ending grade. The hardware records below apply to earlier revisions.

## 2026-12-11 · 胡伯洋小像与地标精修

白鹭 7.2.1，WebGL2。75 项 Node 测试和 15 项 Chromium 检查通过，引擎检查零错误、零警告。浏览器以 400 × 860 的触屏窗口验证近看、全身切换、转身返回、双指缩放和双指取消画桥。SwiftShader 用于核对功能，性能另见[浏览器采样](test/evidence/ink-wash-browser/profile.json)。

首章以会话为单位，测试涵盖重新开卷和新会话中路线、印记与发现记录的隔离，没有跨会话存档。

胡伯洋的脸、耳廓、笔、衣摆与书匣共用一张蒙皮网格，含 9,990 个三角面和 16 根骨骼，脚下接触阴影单独绘制。步幅取自行走速度，常规模式下的脚步声由落脚触发。回归覆盖双脚交替前伸、贴地平移、转身、停步、执笔、递书和眨眼。地标保留实景特征，雕花和街巷布局作了艺术化处理。

### iPhone 15 Pro Max · Safari

用自动触摸走完 44 个检查点。游记入口、小像题名与南孔夜读落款前的文字均使用胡伯洋。录制期间观察正脸、斜侧与侧脸，返回渡口后观倒影、落笔、过桥、翻面分食、试错转版、套印开路。在许国石坊前和印坊屋檐右侧核对人物视线，再到书屋收卷。50 组触摸记录含可信的负数触点 ID，未发现资源请求错误。iPhone 以加减按钮验证缩放，真机同步双指手势仍待单独验证。

连续录制 102.377 秒，合成自手机 Safari 游戏画布、白鹭界面与环境及动作音效。保存证据后仅关闭测试页，已核对原有页面和设备方向。没有安装临时 App 或 Runner。

| 场景 | 帧间隔采样数 | 中位数 | P95 | 最大 | World3D CPU 提交 P95 |
|---|---:|---:|---:|---:|---:|
| 水亭门 | 1610 | 17 ms | 22 ms | 480 ms | 1 ms |
| 胡伯洋小像 | 919 | 17 ms | 20 ms | 487 ms | 1 ms |
| 徽州 | 1964 | 17 ms | 26 ms | 372 ms | 2 ms |
| 南孔书屋 | 797 | 19 ms | 29 ms | 553 ms | 2 ms |

帧间隔来自 Play 帧时钟，包含转场、截图和同步录制期间的长帧。CPU 提交时间只含 World3D 主渲染调用，独立镜面预绘和 GPU 完成时间未计入。

[小像](https://github.com/cnedwin/PortedGamesEgret/blob/eba554c77f73f741c8cc3f0e76d0bb75df704b03/OneScroll/test/evidence/ink-wash-iphone/01pa-face.jpg) · [侧面](https://github.com/cnedwin/PortedGamesEgret/blob/eba554c77f73f741c8cc3f0e76d0bb75df704b03/OneScroll/test/evidence/ink-wash-iphone/01pb-profile.jpg) · [水亭门](https://github.com/cnedwin/PortedGamesEgret/blob/eba554c77f73f741c8cc3f0e76d0bb75df704b03/OneScroll/test/evidence/ink-wash-iphone/01c-study.jpg) · [徽州印坊](https://github.com/cnedwin/PortedGamesEgret/blob/eba554c77f73f741c8cc3f0e76d0bb75df704b03/OneScroll/test/evidence/ink-wash-iphone/03b-workshop.jpg) · [许国石坊](https://github.com/cnedwin/PortedGamesEgret/blob/eba554c77f73f741c8cc3f0e76d0bb75df704b03/OneScroll/test/evidence/ink-wash-iphone/04cc-stone-arch.jpg) · [沿檐行走](https://github.com/cnedwin/PortedGamesEgret/blob/eba554c77f73f741c8cc3f0e76d0bb75df704b03/OneScroll/test/evidence/ink-wash-iphone/04ce-eaves.jpg) · [书屋](https://github.com/cnedwin/PortedGamesEgret/blob/eba554c77f73f741c8cc3f0e76d0bb75df704b03/OneScroll/test/evidence/ink-wash-iphone/04e-temple.jpg) · [南孔夜读](https://github.com/cnedwin/PortedGamesEgret/blob/eba554c77f73f741c8cc3f0e76d0bb75df704b03/OneScroll/test/evidence/ink-wash-iphone/04f-epilogue.jpg)

[真机性能](test/evidence/ink-wash-iphone/profile.json) · [流程和录屏校验值](test/evidence/ink-wash-iphone/receipt.json) · [清理凭据](test/evidence/ink-wash-iphone/cleanup.json)

## 2026-12-11 · 《墨印徽州》首轮画面基线

白鹭 7.2.1，WebGL2。35 项 Node 测试通过，引擎检查零错误、零警告。Chromium 触屏窗口 400 × 860，SwiftShader 软件渲染下通过 12 项流程检查。封面题签实际加载、封面下方的 World3D 暂停、人物小像转身与返回、双指缩放、双指取消画桥、错印重试、收卷重开均通过。软件渲染只作为功能回归，另存 [浏览器采样](test/evidence/huizhou-browser/profile.json)。

### iPhone 15 Pro Max

在 iOS 27.2.1 Safari 竖屏 430 × 775 下，以系统触摸自动化走完 31 个检查点，含小像旋转、拾倒影笺、手绘栈桥、过桥、毛豆腐翻面分享、错印、滑动转版、套印开路、穿过石坊和渡工落款。36 组操作记录均有可信的负数触点 ID。没有资源请求错误。真机用加减按钮缩放。双指由 Chromium 模拟触屏验证，真机双指仍待单独验证。

连续录制 76.735 秒，视频取自手机 Safari 内同一帧的 3D 画布、Play 界面与游戏混音，分辨率 600 × 1082。World3D 内部画布为 623 × 1123，Play 界面为 954 × 1720。保留三地环境声和操作拟音。每轮均在停止录制、保存证据后关闭新建标签页。原有页面和方向保持不变，没有安装临时 App 或 Runner。

| 场景 | 帧间隔采样数 | 中位数 | P95 | 最大 | World3D CPU 提交 P95 |
|---|---:|---:|---:|---:|---:|
| 水亭门 | 1467 | 17 ms | 21 ms | 456 ms | 1 ms |
| 人物小像 | 251 | 17 ms | 19 ms | 483 ms | 1 ms |
| 徽州 | 1533 | 18 ms | 27 ms | 405 ms | 4 ms |
| 南孔书屋 | 585 | 20 ms | 27 ms | 492 ms | 4 ms |

录制、截图和切换场景期间存在长帧。表中间隔来自 Play 帧时钟，不能据此声称全程稳定 60 帧。World3D 提交计时仅覆盖主渲染调用，不含独立镜面预绘和 GPU 完成时间。静态题签加载后暂停被遮挡的 3D 视图，开始页读数单列于原始数据。

[真机性能](test/evidence/huizhou-iphone/profile.json) · [流程与视频校验值](test/evidence/huizhou-iphone/receipt.json) · [手机清理凭据](test/evidence/huizhou-iphone/cleanup.json)

## 后续验证

补测真机双指、后台恢复、不同屏宽和不同负载下的帧时间。继续检查窄屏和低端机上的构图与长帧。正式视觉资产要核对实景比例、文化来源和作品许可。

## 历史样片记录

以下为本次重做前的测试记录，保留作前后对照。

### 2026-12-11 · 软件渲染浏览器

- Chromium / SwiftShader，400×860 CSS 像素，设备模拟触屏。标题启动、浮动摇杆移动与松手归零、双指缩放、落笔成桥、过桥进徽州、毛豆腐摊、错印并重试、南孔收卷重开均通过。HTTP 与控制台错误为 0。
- 847 个游戏更新间隔，中位数 16.7 ms，P95 16.8 ms。这组数字来自该次浏览器录制，可用于同环境回归对照。

### 2026-12-11 · iPhone Safari

- iPhone 15 Pro Max，iOS 27.2.1，Safari 27.2，竖屏 430×775 CSS 像素。真机自动点选「展开游记」，浮动摇杆走至岸边，再点「落笔」。三次操作都经系统产生可信触摸，记录到 Safari 的负数触点，桥完整展开。零 HTTP 资源错误。
- 落笔后的 109 个游戏更新间隔，中位数与 P95 均为 17 ms，最大 100 ms，记录 17 次 World3D 绘制调用。这是第一段场景的短采样。
- 真机验收覆盖开场、移动和开桥，双指缩放与其余章节由浏览器验收覆盖。测试页已关闭，经标签页清单复核。原有页面和原本竖屏方向保留。
- [验收与清理记录](test/evidence/iphone-safari.json)

### 2026-12-11 · 参赛首章浏览器复验

- Chromium / SwiftShader，400×860 CSS 像素，模拟触屏。10 项端到端检查通过，9 项 Node 测试通过。封绘、详细铁鏊模型、浮动摇杆、双指缩放、分区声音、煎豆腐、两色套印、南孔收卷与重新开始均覆盖，HTTP 与控制台错误为 0。
- [分区性能数据](test/evidence/contest-browser/profile.json) 同时记录 Play 帧间隔和 World3D CPU 提交时间。软件渲染结果可作为同环境回归基准。它们与 GPU 计时及真机结果分列。

### 2026-12-11 · 参赛首章 iPhone 录屏验收

iPhone 15 Pro Max，iOS 27.2.1，Safari 27.2。竖屏 430×775 CSS 像素，World3D 内部画布为 623×1123 像素。录像取自 iPhone Safari 的实际 3D 和白鹭 UI 画布及游戏音轨，使用 600×1082 H.264 与双声道 AAC。完整连续视频 51.028 秒。自动操作覆盖 23 处状态校验，包括点开场、缩放按钮、用摇杆过桥、煎豆腐并分享、正确印底版、先错印再对齐色版、走过新路和选择渡工结局。受信触摸记录到 Safari 分配的负数触点。双指缩放在 Chromium 的模拟触屏跑过，iPhone 本轮的缩放通过正负按钮核对。

| 场景 | 帧间隔采样数 | 中位数 | P95 | P99 | 最大 | World3D CPU 提交 P95 |
|---|---:|---:|---:|---:|---:|---:|
| 开始页 | 217 | 17 ms | 20 ms | 438 ms | 692 ms | 1 ms |
| 水亭门 | 854 | 17 ms | 17 ms | 26 ms | 324 ms | 1 ms |
| 徽州 | 1,428 | 17 ms | 17 ms | 25 ms | 289 ms | 1 ms |
| 南孔 | 541 | 17 ms | 17 ms | 23 ms | 268 ms | 1 ms |

以上来自同一轮真实手机录制。帧间隔依据 Play 的动画帧时间戳，World3D 统计 CPU 提交，未计 GPU 完成。资源请求错误为 0。录制正常结束，关闭本轮标签页；随后从 iPhone 的 Safari 页面清单复核本任务打开的测试页均已消失，竖屏保持原状态。

[性能原始汇总](test/evidence/contest-iphone/profile.json) · [真机流程](test/evidence/contest-iphone/receipt.json) · [测试页清理](test/evidence/contest-iphone/cleanup.json)

## 2026-12-21 分卷续存与风物印

Mac16,11 · macOS 27.2.1 · Node 24.22.3，86 项规则及回归通过，白鹭 check 无错误或警告。Edge 159.0.4402.55 无头模式通过 Metal 启动，400 × 860 触屏模拟。验收脚本在新页面打开画桥、补朱、过坊和校书后的卷页，确认可选择合卷、移动打断展示、另起一卷仅保留图册。截图包含封面书签、胡伯洋近景及三处续游地点。保留原图像基线。本轮未用手机。
