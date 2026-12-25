# 品质验收 · Quality — 心动选修课 · Love Elective

## 7.5.0 · 2026-12-25 本地回归 / Local regression

引擎 `cb6e72e1`。副本校验、通用 verify、178/178 项 Node 测试和 `node test/accept.mjs` 通过。Windows Chrome 159 独显实测范围为早先的本地首屏。以下复验使用本机无头 Chromium 和模拟触控，未覆盖真机、Safari 或读屏软件。 [检查说明 / Test key](../docs/EGRET-7.5.md)

Engine `cb6e72e1`. Engine copy, verify, 178/178 Node tests and browser acceptance passed. The earlier Chrome 159 hardware check covered startup only. These retests used headless Chromium and emulated touch. No physical phone, Safari or screen reader run.

- T3 和 I1：关闭游戏区域的浏览器缩放和下拉，语言切换同步网页、画布和读屏名称。E2：拒绝 33 个资源时有重试入口。另拦截封面两个来源后恢复网络，实际触控重载封面，无需离开标题。
- T3, I1 and E2: game gestures stay in the game. Page, canvas and accessible names follow the language. Blocking 33 files exposed retry. A separate touch run restored the failed cover in place after both image sources were blocked.
- 标题按需绘制，暂停被遮住的场景。初次并行采样 F1 p95 266.6 ms，复验 241 帧 p95 16.8 ms，工具判通过。L1 限速首屏 1.7 s，3.6 MB。两次负载不同，不能据此单独推算性能增幅。
- The title renders on demand and hidden scenery stops ticking. The first concurrent sample was 266.6 ms p95. A separate 241-frame run measured 16.8 ms p95 and passed F1. Throttled startup was 1.7 s and 3.6 MB. Different host loads preclude attributing the entire difference to the change.

### 基准图复核 / Visual references

- 旧基准仍为早期人物和粉色面板。同机用真实输入依次走 7.3.1（`bf18c6c9`）和 7.5.0，逐张并排核对后，从前者的实拍恢复标题和手机基准，并为校园补上此前缺失的图像断言。三图复验均为 0.00%。
- The previous images still showed the earlier cast and pink panels. A same-machine comparison of 7.3.1 (`bf18c6c9`) and 7.5.0 with real input confirmed the new title and phone layout and added a missing campus assertion. These three references use 7.3.1 captures. All three retested at 0.00% difference.
- 减少动效时，试衣间和商店背景不再自行漂移，人物、商品、价格和操作区保留。两图按稳定后的画面逐张复核，最终差异分别为 0.01% 和 0.00%。全程保持原 3% 上限。
- Reduced motion now stops wardrobe and shop background drift. Character, item, price and control placement were reviewed before taking the two stable references. Final differences were 0.01% and 0.00% respectively. The 3% limit is unchanged.

自动检查未覆盖 / Not run: T1, F2, I2, A1m, S4, E4.


按 [QUALITY-CHECKLIST.md](../docs/QUALITY-CHECKLIST.md) 验收。自动项来自 `node tools/quality.mjs LoveElective --no-write --json`；实机和浏览器验收另列，模拟触屏不计为实机。· Automated, emulated-touch and physical device results are distinct.

## 2026-12-19　白鷺引擎 7.3.0 · Egret engine 7.3.0

- 引擎副本由 `78e6468c` 升級到 7.3.0（`78a87ea3`），15 個入口與頁面 import map 不變；複製工具新增的檔案紀錄 `vendor/egret-copy.json` 隨副本提交。白鷺龍骨執行檔依同一提交從 `Wing/public/runtime/` 重新同步：`bones-player.mjs`、`egret-bones.mjs`、`motionforge/pose.mjs` 有改動，`motionforge/atlas.mjs` 不變。 · The engine copy moved from `78e6468c` to 7.3.0 (`78a87ea3`) with the same 15 entries and page import map. The new `vendor/egret-copy.json` record of the copy tool is committed with it. The Egret Bones player was synced again from `Wing/public/runtime/` at the same revision: three modules changed and the atlas reader did not.
- 骨骼逐位比對：舊、新兩版執行檔在同一程序裡以相同步驟播放，逐幀比較骨骼、網格頂點、UV、三角形、顏色、GPU 蒙皮緩衝與狀態。涵蓋 32 套造型、主角可戴的 42 種配件與一組雙配件、160 套依衣櫥規則隨機換裝，以及 35 種對話立繪（含眼鏡版），每套分別用一般、GPU 蒙皮和掛載時的取樣方式播放閒置、走路、致意、擺姿勢與切換混合。305 組、385,215 幀全部逐位相同。 · Bit-for-bit check: the old and new players ran the same steps side by side and every frame's bones, vertices, UVs, triangles, colours, GPU skinning buffers and state were compared. The 32 looks, all 42 accessories the hero can wear and one pair, 160 random fittings under the wardrobe rules and the 35 dialogue portraits with and without glasses each played idle, walk, greeting, pose and blended switches through the plain, GPU and mounted sampling paths. All 385,215 frames of the 305 cases were identical.
- 7.3.0 的播放器會拒絕尺寸與圖集頁不符的貼圖。遊戲交給它的就是宣告頁面尺寸的那張畫布（角色 696×1368、立繪 780×1008），瀏覽器裡 32 套造型、配件組合與立繪都正常掛載。 · The 7.3.0 player refuses a texture whose size differs from its atlas page. The game hands it the canvas that declares the page size (696×1368 for figures, 780×1008 for portraits), and all looks, accessory sets and portraits mounted in the browser.
- 遊戲自建的懸停輸入在 WebGL 情境遺失時被暫停，引擎不替它恢復；現在改用 7.3.0 的 `onContextChange`，在恢復的情境畫出第一幀後重新開啟。新增 `test/context-loss-browser.mjs`，以 `WEBGL_lose_context` 實際遺失並恢復情境，檢查懸停、已掛載的龍骨角色重新繪製，以及恢復後點擊「開始新學期」，12/12 通過。同一測試在舊引擎上點擊失敗：Play 自帶的指標輸入在恢復後仍停著，7.3.0 修正了這一點。 · The game's own hover input is suspended when the WebGL context is lost and the engine leaves it so; it now resumes through 7.3.0's `onContextChange` once the first frame is drawn on the restored context. The new `test/context-loss-browser.mjs` loses and restores the context through `WEBGL_lose_context` and checks hover, the redrawn Egret Bones avatar and a click on New Term afterwards: 12/12 passed. On the previous engine the click failed because Play's own pointer input stayed suspended; 7.3.0 fixes that.
- Node 175/175。無頭 Chrome（SwiftShader WebGL2）`node test/accept.mjs` 82/86：失敗的 4 項是早已過時的美術基線（標題、手機、衣櫥、商店），差異比例與舊引擎相同，基線未更新。其餘 12 個瀏覽器腳本在升級前後都通過。升級前一次桌面流程被隨機出現的林夏訊息打斷，與引擎無關。新舊兩次執行的 168 張截圖中 81 張逐像素相同，其餘差異來自背景視差、天氣與閒置動作的時間點；一張地圖截圖拍下時主角仍在載入，單獨重拍時 0.78 秒內已出現。 · Node 175/175. Headless Chrome on SwiftShader WebGL2 passed 82 of 86 acceptance checks; the four failures are the long-outdated art baselines for title, phone, wardrobe and shop, which differ by the same share as on the previous engine and were not refreshed. The other twelve browser scripts passed before and after the upgrade. One earlier desktop walk was interrupted by a random message from Lin Xia, which is unrelated to the engine. Of the 168 screenshots of both runs, 81 match pixel for pixel and the rest differ by background parallax, weather and idle-animation timing; one map shot was taken while the walker was still loading, and a separate capture showed it within 0.78 s.
- 限制：只在本機無頭 Chrome 的軟體 WebGL2 測試。未測 WebGPU、實體 GPU、手機、Safari 與 Firefox。 · Limits: local headless Chrome with software WebGL2 only. WebGPU, hardware GPUs, phones, Safari and Firefox were not tested.

## 2026-12-16　守約到共同生活 · From a promise to life together

| 版本 · Version | 驗收範圍 · Coverage |
| --- | --- |
| V6 | 清歌的行程、提前抵達、遲到、爽約與隔日修復，擴至七條線。 · Qingge’s calendar, early and late arrival, missed dates and next-day repair expanded to seven routes. |
| V7 | 七階段關係、雙方先開口、暫緩答覆、重新談話、排他確認與舊結局。 · Seven stages, either person speaking first, deferral, reconnection, one partner per term and legacy endings. |
| V8 | 七門選修，三堂實作各有紀錄。七人首堂與清歌完整作品另測中英文窄螢幕。 · Seven courses with three logged workshops each. Browser checks included all opening lessons and Qingge’s project in both languages on small screens. |
| V9 | 造型、耳飾、妝容、收藏與合照，晝夜天氣與減少動態。八套角色圖集合計由 49.29 降至 36.34 MiB，修正八人同框時白露偶發缺席。 · Styling, earrings, makeup, favourites, photos, time, weather and reduced motion. The eight character atlases fell from 49.29 to 36.34 MiB combined, keeping Bai Lu visible in the full lineup. |
| V10 | 光影集 56 幕，兩語兩個選擇共 224 條腳本路徑。檢查解鎖、語音與字幕、回看不改寫學期。 · Films covers 56 scenes and 224 script paths across two languages and both choices. Checks cover unlocks, speech, subtitles and preserving the term during replay. |
| V11 | 七人各六頁日記，檢查 448 組回答與三種共同生活尾聲。首次可當天邀約，後續分散到學期中後段，亦保留期末六天的完成機會。 · Six diary entries per partner, 448 answer sequences and three home epilogues. The first date is immediate, later dates are spaced out, and six days suffice for a late start. |

**規則與存檔 · Rules and saves**　`node --test test/*.test.mjs` 通過 175/175。[整學期測試](test/whole-term.test.mjs) 從新檔按規則推進、存讀檔，不跳日、不注入數值。七線都在第 4–6 天確認關係，第 23–25 天完成日記，第 30 天結算。檢查畢業後可回看、重複結算不重複計數。這是固定策略的可達性測試，並非一般玩家的平均進度。

All 175 Node checks passed. The whole-term test takes legal actions from a new save, with save and reload, no clock jumps and no injected stats. All seven runs became partners on days 4–6, finished the diary on days 23–25 and graduated on day 30. It also checks archived scenes and duplicate graduation receipts. These are scripted routes, not average player progression.

**瀏覽器 · Browser**　`node test/accept.mjs --capture-only` 通過 82/82 項，不覆寫或比對舊美術基線。另執行下列檢查，含 393×852 與 852×393 轉向、同舞台、舊檔、回看隔離、課表、衣櫥、減少動態，以及模組與立繪請求失敗時重試。

All 82 browser checks passed in capture-only mode without comparing or replacing legacy art baselines. The additional runs cover portrait to landscape on the same stage, save compatibility and independent replay, classes, styling, reduced motion and retries after interrupted module and portrait requests.

```sh
node test/relationship-browser.mjs
node test/electives-browser.mjs
node test/wardrobe-studio-browser.mjs
node test/ambient-browser.mjs
```

**實機 · Hardware**　Windows Chrome 159（RTX 5090 Laptop，WebGL2，1280×720）與 Samsung Galaxy Z Fold7（SM-F966U1，Chrome 158，Adreno 830，外螢幕 411×960 CSS px，DPR 2.625）使用本機測試版及隔離進度。以瀏覽器自動化操作清歌的赴約、主動表白、暫緩與隔日續談、選修、妝飾、光影集、第一次約會、最後一頁日記、畢業、番外及新學期。確認杏桃妝與珍珠耳飾依選擇保留，好感歸零。手機使用實體裝置上的觸控事件。

Windows Chrome 159 and Chrome 158 on a physical Fold7 cover display used automated browser input and isolated local checkpoints. Qingge’s route covered appointments, confession, a deferred reply and next-day conversation, electives, makeup, Films, first and last diary pages, graduation, encore and a new term. The new term retained peach makeup and pearl earrings when selected and reset affection.

**限制 · Limits**　未在兩台裝置上分別手動連玩七個完整學期。未測 iOS、Safari、微信、低階手機、系統讀屏或手機喇叭收音。語音僅覆蓋部分台詞。 · The devices did not each play all seven terms manually from start to finish. No iOS, Safari, WeChat, low-end hardware, system screen reader or phone loudspeaker recording checks. Only selected dialogue is voiced.

## 2026-12-15 動態立繪到畢業回憶 · Portraits through graduation

| 範圍 · Scope | 實際覆蓋 · Coverage |
| --- | --- |
| 1 · 立繪 · Portraits | PC 檢查七位學姊與雙人構圖，35 份近景定位、說話、視線、眨眼、語音包絡與配件另測。 · Desktop solo and duo views, with separate checks on 35 close-up layouts, speech, gaze, blinks, voice levels and accessories. |
| 2 · 試衣 · Fitting | 32 個骨架造型、10 組配件和 258 個染色通道。八人同屏按實際成像檢查。PC 與 Fold7 測主角近景、試穿對比、儲存與恢復，清歌三套衣服、禮服染色和致意。 · 32 rigged looks, ten accessory groups, 258 dye channels and a pixel check for all eight in frame. Both devices covered hero zoom, comparison and look recall plus three Qingge outfits, dye and greeting. |
| 3 · 心事 · Hearts | 以第十天進度檔開始，在兩部裝置回覆清歌、履約、接聽來電、約定暱稱並核對存檔。失約、吃醋、和解與最後一天另做規則測試。 · A day-ten fixture led into real post, outing, call, nickname and save controls on both devices. Rules separately cover missed plans, jealousy, reconciliation and the final day. |
| 4 · 校外 · Outings | 八處取景、騎樓和夜市，撈魚含失手與略過。手機外螢幕調整場景取景，兩部裝置復測三網、消耗一個時段和 12 點體力。 · Reviewed the eight locations, with arcade and market routes and a separate miss/skip check. Reframed portrait backgrounds and verified three nets, one time slot and 12 energy on both devices. |
| 5 · 回憶 · Album | 雙人致意、櫻粉近景、儲存和相簿回看。另用第 30 天存檔實際告白、看清歌畢業後故事、返回標題並回看，核對學期存檔。白露回看試衣另跑 PC 無頭瀏覽器。 · Two-person greeting, rose close-up, save and view. A separate day-30 fixture covered confession, Qingge’s epilogue and replay from the title. Headless desktop also verified Bai Lu’s invited wardrobe in replay. |

- Windows Chrome 158，RTX 5090 Laptop，1280×720。Fold7 SM-F966U1 外螢幕 Chrome 158，Adreno 830，411×960 CSS px，DPR 2.625。獨立本機測試站，瀏覽器自動輸入。 · Local preview with automated browser input on Windows and on the physical Fold7 cover screen.
- 清歌心事和夜市路線，立繪運作期間 PC 時鐘間隔中位數 / p95 約 4.2 / 4.3 ms，Fold7 約 16.6 / 16.7 ms。取樣來自 [舞台](src/engine/stage.mjs) 的更新回呼，單次上限 50 ms。 · Median/p95 game tick intervals on the Qingge route, capped at 50 ms. These do not measure GPU or compositor presentation and cannot exclude longer stalls.
- 失敗回復：回憶快照寫入失敗能重試，結算成功才換掉記憶體資料，清檔中斷時以學期編號防止重複入帳。 · Failed scene writes remain retryable. Album updates publish only after persistence and a term receipt prevents double counting after an interrupted clear. See [tests](test/term-receipt.test.mjs).
- 重跑 · Run from this directory: `node --test test/*.test.mjs`, `node test/accept.mjs --capture-only`, `node test/living-browser.mjs`, `node test/living-accessories-browser.mjs`, `node test/outfits-browser.mjs`, `node test/salon-browser.mjs`, `node test/scoop-browser.mjs`, `node test/replay-wardrobe-browser.mjs`. 140 個單元測試通過，擷取驗收 82 項。未替換黃金圖。 · 140 unit tests passed and the browser route covered 82 checks in capture mode. Existing goldens were neither compared nor replaced.
- 限制 · Limits: 手機沒有逐一打完七條完整三十天路線，沒有外部收音、其他手機或本次 Safari 驗收。男主兩套挎包保留原畫肩帶，配件卸除後近看可能有局部補繪痕跡。 · No full thirty-day run of all seven routes on mobile, external speaker recording, other phones or Safari in this pass. Two hero looks retain the painted bag strap. Small retouch seams may be visible when removing painted accessories.

## 2026-12-15 白鷺龍骨試衣間 · Egret Bones fitting room

- 引擎與 Wing 骨骼執行檔取自同一提交 `78e6468c`。Node 測試核對四個上游模組的原始 SHA-256、32 套全身圖與關節、蒙皮權重、眼瞼、腳底及四種動作。 · The engine and Wing player share revision `78e6468c`. Node checks pin the four upstream module hashes and exercise all 32 outfits, joint weights, eyelids, feet and four clips.
- Node 119/119；無頭 Chrome 驗收 82/82（`--capture-only`，未更改黃金圖，也未把擷取當成圖片比對）。另在瀏覽器測試 32 套全身造型、10 組配件搭配、258 個染色通道、5 種髮型各 2 種髮色，以及 26 組對話立繪染色。染色測試比較實際像素，不能排除所有局部串色。 · 119/119 Node tests and 82/82 browser checks in capture-only mode. Goldens were neither updated nor compared. Separate browser runs covered 32 looks, 10 accessory combinations, 258 dye channels, five hairstyles in two colours and 26 portrait dyes. Pixel differences alone cannot rule out all local colour bleed.
- Windows Chrome 158（RTX 5090 Laptop，滑鼠，1280×720）與 Samsung Galaxy Z Fold7 外螢幕（Chrome 158，Adreno 830，411×960 CSS px，DPR 2.625，透過瀏覽器派發觸控）從新學期進宿舍。換上白襯衫，將輔色染成 `#41d8d8`，穿回 T 恤再換回襯衫，逐次核對圖集與本機存檔。試走、致意、擺姿勢皆回到待機。 · On Windows Chrome 158 (RTX 5090 Laptop, mouse, 1280×720) and a physical Galaxy Z Fold7 cover screen (Chrome 158, Adreno 830, browser-dispatched touches, 411×960 CSS px at DPR 2.625), a fresh term led to the dorm. The shirt trim retained `#41d8d8` after switching to the tee and back. Atlas stamps and local saves were checked. Walk, greet and pose all returned to idle.
- 另一份獨立第十日測試檔已解鎖清歌衣櫥。從圖書館換常服、日常、約會、染禮服和回對話，檢查近景顏色及存檔。 · A separate day-ten fixture unlocked Qingge’s wardrobe at the library. The route covered her usual, casual and date looks, gown dye, return to an illustrated conversation and saved outfit.
- 發現並修正轉屏時字型未就緒、焦點由輔色移到完成、換裝圖層未更新及配件重繪。多角色測試改用實際掛載的網格逐步推進眨眼關鍵幀，避免軟體繪製漏看短動畫。 · Rotation checks exposed unloaded fonts and focus jumping from Trim to Done. Both were corrected along with stale clothing layers and duplicate accessories. The blink test now steps a mounted mesh through its short eyelid keys independently of presentation rate.
- 此輪只測本機預覽。沒有在手機逐一試穿全部搭配，未覆蓋 iOS、Safari、Firefox、微信、實體手把或長時間耗電。 · Local preview only. The hardware run did not exhaust all combinations or cover iOS, Safari, Firefox, WeChat, a physical gamepad or battery life.

## 2026-12-15 手機直向版 · Portrait play

- 本機預覽，Windows Chrome 158（RTX 5090 Laptop）與 Galaxy Z Fold7 外螢幕 Chrome 158（Adreno 830）。電腦用滑鼠，實機透過 Chrome 派發觸控。直向在測試頁以瀏覽器全螢幕轉至 411×960 CSS 像素，DPR 2.625。系統旋轉設定未改。 · Local preview on Windows Chrome 158 (RTX 5090 Laptop, mouse) and Fold7 cover display Chrome 158 (Adreno 830, browser-dispatched touch). The test tab requested portrait fullscreen at 411×960 CSS px, DPR 2.625, without changing system rotation.
- 兩端從新學期經序章、校園地圖到操場初遇林夏，選擇回應、回覆訊息、回宿舍、接受傍晚邀約，確認第一晚已完成並寫回存檔。另用獨立的第十日測試檔開啟夜間地圖和三張已解鎖邀約，實際接受「泳池晚風」，稍後繼續回到同一句。 · Both devices completed the first evening from a new term, including the track choices, reply, dorm reminder and saved completion. A separate day-ten fixture unlocked the three invitations. On both devices the night map, pool invitation and return to the same line after pausing were verified.
- Fold7 兩次直向路線記錄 27 個畫面，依原生語意範圍換算按鈕及頁籤的 CSS 尺寸，已記錄可用控制項的短邊最小約 53 px。手帳切換人物、任務翻頁、背包、設定、訊息及邀約皆可操作。 · Across 27 portrait checkpoints the smallest recorded short edge of enabled controls was about 53 CSS px. These are samples, not a whole-game touch audit. The journal, task paging, bag, settings, messages and invitations responded to touch.
- 同一電腦切換劇情、地圖和手帳的視窗大小，393×852 → 852×393 → 393×852，舞台實例保持相同。自動驗收可用 `node test/accept.mjs --portrait-only --capture-only` 檢查中途轉屏的邀約頁、可點範圍與讀檔。 · Desktop window resizing preserved the same stage during dialogue, on the map and in the journal. The portrait-only command checks touch geometry, rotating the open invitations tab and reloading.
- 另在 Fold7 873×325 橫向視窗走完第一晚，部分舊版橫向操作仍小於 44 px。未驗收內螢幕、手指實按、iOS 或全學期。下方較早的幀率及尺寸屬於當時的版本。 · The first evening also passed at 873×325 in landscape, with some small legacy targets. The inner display, manual finger use, iOS and a full semester were not tested. Measurements below are historical.

## 测量环境 · Where it was measured

- 日期 · Date: 2026-11-26；Egret Rebuild `f0dfde367431713578e23fb3931544177b443c3c`。
- 自动软件渲染 · Automated software: Windows / Node 26.7.0, headless Edge 158, SwiftShader, 1280×800; first screen throttled to 10/5 Mbps, 40 ms round trip, CPU ×4. Parallel browser QA was active during the initial quality run.
- PC 真机 · Device: Windows, headed Edge 158.0.4370.33, NVIDIA RTX 5090 Laptop GPU, WebGL2/ANGLE, 1280×800. Automated actual mouse/keyboard, no direct state changes.
- 手机真机 · Device: Samsung Fold7 (SM-F966U1), Android 17, Chrome 157.0.8103.78, Adreno 830 / WebGL2, 873×325 landscape and 411×813 portrait CSS pixels, DPR 2.625. Trusted device touch events.
- 实机 rAF 为三个约 3 秒的前景采样窗口，不能代表所有剧情、加载长帧或 GPU 执行时间。· Three approximately three-second foreground rAF windows, not whole-session or isolated GPU timings.

## 结果 · Results

| 编号 · Item | 标准 · Standard | 方式 · How | 结果 · Result | 测量 · Measured |
|---|---|---|---|---|
| T1 | 触屏走完主流程 · The whole game by touch | 真机 · device | 核心路线通过 · core route pass | Fold7 title, prologue, phone, wardrobe, continuous dye, purchase and reload; not complete 30-day term |
| T2 | 触控区 ≥ 44×44 CSS px · Touch targets ≥ 44 × 44 CSS px | 自动 · automatic | 未达标 · fail | 4 of 5 under 44×44: New Term 87×16; 中文 42×13; Sound on 42×13; Memories  ·  0 / 87×13 |
| T3 | 不误触下拉刷新和双击缩放 · No pull-to-refresh or double-tap zoom | 自动 · automatic | 达标 · pass | overscroll held, touch-action none, double-tap zoom off |
| F1 | 桌面帧时间 p95 ≤ 16.7 ms · Desktop frame time p95 ≤ 16.7 ms | 自动 · automatic | 未达标 · fail | p95 924.9 ms over 12 frames |
| F2 | 中端手机帧时间 p95 ≤ 33 ms · Mid-range phone frame time p95 ≤ 33 ms | 真机 · device | 未运行 · not run | Fold7 only (not a mid-range device), 16.7 ms p95 in 3 sampled windows |
| L1 | 首屏 ≤ 3 s（10/5 Mbps、40 ms、CPU ×4） · Start-up ≤ 3 s (10/5 Mbps, 40 ms, CPU ×4) | 自动 · automatic | 达标 · pass | 1.5 s to the first playable screen, 5.1 MB |
| O1 | 横竖屏与窗口尺寸 · Orientation and window sizes | 自动 · automatic | 达标 · pass | 1280×800, 390×844, 844×390, 768×1024 and live resizing: fits, no errors |
| I1 | 中英文全可切换，英文下无中文 · Both languages; no Chinese left in English | 自动 · automatic | 未达标 · fail | html lang "en", Chinese left: 心动选修课 校园恋爱养成游戏 点击或轻触进行操作 空格或回车继续对话 屏幕方向 |
| I2 | 画布上的字也随语言切换 · Words drawn on the canvas follow the language | 人工 · manual | 已检查 · checked | Native title, settings, story and other labels inspected; both game languages available |
| I3 | 长英文不溢出 · Long English does not overflow | 自动 · automatic | 达标 · pass | no page text cut off at 390 px in English |
| A1 | 键盘可到达控件，焦点可见 · The keyboard reaches controls; focus shows | 自动 · automatic | 达标 · pass | Tab → "心动选修课：校园恋爱养成游戏。点击或轻触进行操作，空格或回车" (outline) |
| A1m | 只用键盘走完主流程 · The whole game by keyboard alone | 人工 · manual | 未运行 · not run | Native keyboard focus/activation verified, whole term by keyboard not run |
| A2 | 读屏读出主要按钮 · A screen reader names the main buttons | 自动 · automatic | 达标 · pass | 4 named controls, e.g. button "开始新学期", button "English", button "声音开" |
| A3 | 尊重 prefers-reduced-motion · prefers-reduced-motion is honoured | 自动 · automatic | 未达标 · fail | prefers-reduced-motion is not read |
| S1 | 存档损坏不崩溃 · A broken save does not crash | 自动 · automatic | 达标 · pass | unreadable text; started without an uncaught error (keys: love-elective-prefs-v1, love-elective-save-v1) |
| S2 | 存档版本不匹配不崩溃 · A save of another version does not crash | 自动 · automatic | 达标 · pass | a save from a newer version; started without an uncaught error (keys: love-elective-prefs-v1, love-elective-save-v1) |
| S3 | 存储不可用不崩溃 · Refused storage does not crash | 自动 · automatic | 达标 · pass | storage refused: started without an uncaught error |
| S4 | 存档出问题时提示并可重开 · A save problem is told and a fresh start offered | 人工 · manual | 未运行 · not run | Invalid save recovery checked by automated rules/quality; no human recovery run |
| E1 | 无控制台错误 · No console errors | 自动 · automatic | 达标 · pass | 0 errors |
| E2 | 资源失败有错误界面和重试 · A failed file shows an error and a retry | 自动 · automatic | 未达标 · fail | 23 files refused; no uncaught error; no error screen with a retry |
| E3 | 切到后台再回来不出错 · Hidden and shown again without errors | 自动 · automatic | 达标 · pass | no errors; the game or the engine loop watches visibility |
| E4 | 切回后声音和计时正常 · Sound and timers right after coming back | 真机 · device | 未运行 · not run | Audio toggles and independent volume verified; no actual acoustic measurement or background audio listening |

## 人工与真机结果 · By hand and on devices

- 原版：64/64 Node；桌面 1280×800 与竖屏 390×844 浏览器分别完成标题、序章、校园、手机、设置、宿舍换装，12 张对照截图。仅升级到 f0dfde36 后仍 64/64，两个 UI 路线无报错。· Old and engine-only Node and browser transitions passed.
- 原生迁移：65/65 Node；原有剧情、数值、服饰规则、美术与存档结构未改。角色和服饰插画依然使用原图纹理，全部游戏控制、文本、进度条、原生焦点和对话逐字显示改用白鹭。· Native migration keeps rules and art, with native interactive views and text.
- 真实 PC：18/18，60/60 关键文件指纹，原生键盘焦点、序章、七手机页、音量、存档、换装、购买和真实刷新均通过，0 错误。· Physical GPU and actual mouse/keyboard.
- Fold7 横屏：17/17；32 次可信 touch start、128 个可信指针事件。竖屏：11/11；21 次 touch start、84 个可信指针事件。两个方向 60/60 文件指纹，0 错误，设备原有设置已恢复。· Trusted physical-device touch, both orientations.
- 真实任意色带两处点选分别得到 #e6d477 与 #9126a3；重新装备白衬衣保留染色，单色裤装无辅助色通道；购买卫衣 ¥160，从 ¥300 变为 ¥140，实际刷新继续恢复衣装、染色、库存及金额。· Exact dye, item, price and saved-state matches.

| 设备 · Device | 校园 · Campus | 衣橱 · Wardrobe | 染色后 · Dyed wardrobe | > 50 ms |
|---|---|---|---|---|
| PC RTX 5090 | p95 4.3 ms / ~240 FPS | p95 4.3 ms / ~240 FPS | p95 4.3 ms / ~240 FPS | 0 in sampled windows |
| Fold7 landscape | p95 16.7 ms / ~60.33 FPS | p95 16.7 ms / ~60.33 FPS | p95 16.7 ms / ~60.33 FPS | 0 in 3×181 samples |
| Fold7 portrait | p95 16.7 ms / ~60.33 FPS | p95 16.7 ms / ~60.33 FPS | p95 16.7 ms / ~60.33 FPS | 0 in 3×181 samples |

- 旧横向舞台 1280×720 保留：Fold7 竖屏画布仅 411×231 CSS，辅色/音量按钮高度约 9.62 px，横屏约 13.54 px。精准自动触屏可通过，但不等于普通玩家触控面积达标。页面已有横屏提示及全屏入口，尚未独立验证全屏锁定。· Original landscape-first geometry preserved; touch target accessibility remains a limitation.
- 无头 SwiftShader、ratio=1 在英文 16px 两行正文上存在稳定碎片；同一路线 ratio=2（2560×1440 backing at 1280×720 CSS）清晰，真实 PC/Fold7 默认参数也清晰。因此截图基线明确使用 ratio=2（软件诊断条件），不宣称默认软件缺陷已修。· Software-only low-density label artifact, high-density and physical GPU shots are clear.
- 品质工具仍报告 T2、F1、I1、A3、E2 未达标；实际平台流畅度与软件压力测试不混用。英文保留中英文品牌及旧页面辅助提示，资源拒绝时没有专用重试界面。· Automated failures are not hidden, and real GPU smoothness is reported separately.
- 未覆盖：三十天及全部七条完整剧情的真机流程、全部女主衣橱、低/中端设备、扬声器实听、系统读屏、默认软件渲染文字碎片归因。· Full term/all branches and senior wardrobes, low/mid-range devices, speaker listening, system screen reader and default software artifact attribution remain unverified.
- 最后补齐原生悬停反馈后，物理 PC enter/leave 高亮计数 1→0，cursor pointer→default，实际点击一次进入序章；随后完整 18/18、60/60 最终候选文件通过，三段 p95 仍 4.3 ms。· Final candidate retains native hover, cursor, action and 18/18 physical PC route.
- 增补独立浏览器路线：正常新学期→操场→林夏初遇→剧情选择→关系卡→空礼物包→聊天→跑步集中小游戏；低好感下约会和换装按钮原生禁用，零错误。没有注入规则状态，尚未达成完整关系支线。· Independent real browser input verified a senior introduction, choice, relationship card, gift bag, chat, timing activity and disabled affection-gated actions; not a whole relationship route.
- 软件文字缺笔已在独立原生 game.show（不依赖本游戏）复现：size16、height23、ratio1 断笔；同文字 height24 及 ratio2 清晰，atlasPending/refusals 均 0。详细复现和验收建议见 ENGINE-NOTES 第 7 条。· Independently reproduced without game code; odd/even height and raster density A/B.
- 增加悬停后的最终版本也在 Fold7 横屏完整复跑：17/17、60/60 文件指纹；32 次可信触点、128 个事件、三段各 181 帧 p95/max 16.7 ms、0 错误。竖屏为仅差桌面原生悬停与行尾整理的前一候选版（11/11）。· Final exact landscape physical rerun with native hover passes; portrait was tested before the desktop hover-only adaptation.
- 浏览器最终冻结运行时：桌面 25/25、模拟竖屏 18/18、模拟横屏 18/18，合计 61/61 实际输入/语义/玩法断言；ratio2 独立视觉路径完成，四张静态对照均通过（标题 0.00%、手机 0.36%、衣橱 0.34%、商店 0.84%）。校园全景差异 17.21% 来自不同时刻动态视差，截图逐张审查后保留为参考，测试改为行为与布局验收；未调宽其他像素容差。最终变更仅移除此不稳定全景像素门槛，语法检查通过，未重复整个浏览器流程。· 61/61 input checks; four reproducible pixel gates passed and animated map kept as reviewed reference. The in-flight run included the removed nondeterministic map pixel assertion; no second whole-suite run was performed.

## 2026-11-27 官方主干同步 · Official main integration

- 引擎 · Engine: 94bd70fb26b1f81794c9c6fbbb258c655fcd19df；预发布 CI 候选 b1f275d7 实测，正式副本的运行时代码逐文件哈希核对一致。 · Tested the complete CI candidate, then verified the official runtime payload byte for byte.
- 自动 · Automated: Node 65/65; existing Chromium browser acceptance passed, reviewed screenshot baselines were not overwritten.
- 实机 · Physical devices: Windows Edge 158 / RTX 5090 Laptop GPU; Samsung Fold7 Android 17 / Chrome 157 / Adreno 830, actual trusted mouse/keyboard and touch input through the respective browser control, isolated game saves.
- 代表路线 · Representative route: 序章、手机七页签、连续换装染色、换回和续档。 · prologue, seven phone pages, coordinate-based dye, re-equip and reload.
- PC: campus/wardrobe/dyed rAF p95 4.3/4.2/4.3 → 4.3/4.3/4.3 ms.
- Fold7: three 180/181 rAF windows: p95 all 16.7 ms; max 33.2 → 16.7 ms.
- 相同两点染色值 #e6d477→#9126a3，旧存档隔离续读；原先软件 ratio=1 奇数高度断笔的 14 标签最小复现已通过。 / Identical dye values and save reload. The 14-label software ratio-1 odd-height repro is clear now.
- 限制 · Limits: 短前台 rAF 不是独立 GPU 时间，也不是整局、所有设备或中端手机验收。未跑真实读屏、物理手柄、Safari 或整局声学测试。 · Short foreground rAF samples are not isolated GPU time or a whole-game/device matrix. No physical screen reader, controller, Safari or speaker/acoustic certification.

## 2026-11-28 WebKit 兼容回归 · WebKit compatibility regression

- 引擎副本 · Engine copy: `82561d6338a805f0e0459a2d5d42a284f9385b30` (official vendor tool).
- 环境 · Environment: Windows 上的 Playwright WebKit，iPhone 15 Pro 设备配置（393×659 页面视口、DPR 3），全新浏览器上下文及实际自动化触屏点击；改前 GitHub Pages，改后本地同一游戏目录。**不是 iPhone 或 iOS Safari 真机。** · Windows Playwright WebKit, iPhone 15 Pro device profile (393×659 page viewport, DPR 3), fresh context and actual browser touchscreen taps; public Pages baseline, local repaired build. **Not physical iPhone or iOS Safari.**
- 改前 · Before: 标题美术存在，但引擎绘制的按钮标题缺失。 · Title artwork appeared, but engine-drawn button captions were missing.
- 改后 · After: 实际触屏点击「开始新学期」，序章正常进入，标题按钮和剧情对白均可读。 · A touchscreen tap on New Term entered the prologue with readable title buttons and dialogue.
- 验证 · Evidence: title and post-tap screenshots visually reviewed; zero uncaught page errors, console errors and HTTP error responses on the repaired route. The directory's `node --test test/*.test.mjs` suite passed 65/65. 未改写旧的截图与帧率基线。 · Existing screenshot and timing baselines are unchanged.
- 范围 · Limits: 本轮为启动与代表性触屏路线，不是整局；没有测物理 iPhone、iOS Safari 音频、Safari GPU/帧时间、真机刘海区域或系统读屏。Windows WebKit 缺少 Web Audio 不代表实际 iPhone Safari 缺少 Web Audio。 · Startup and representative interaction, not a full session; no physical iPhone, iOS Safari audio, Safari GPU/frame time, physical notch or system screen reader was tested. Windows WebKit's absence of Web Audio does not imply the same limitation on an iPhone.
