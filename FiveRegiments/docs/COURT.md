# 五营演武 · Custom training

## 行军与续战 · Campaigns and checkpoints

「破关行」有两条路线，各分行军和死战。烽火令与原路线共用三处场地，有独立的守将、敌阵和目标。倒计时结束前完成军令并出关，暂停时不扣时间。

| 军令 | 目标 | 行军 / 死战 |
| --- | --- | --- |
| 石门传烽 · 芮青 | 依次点亮三个光圈 | 38 / 23 秒 |
| 赤旗护粮 · 韩烈 | 在圈内累计 14 / 18 秒，受击后短暂停止积累，离圈保留进度 | 60 / 44 秒 |
| 夜袭擒将 · 卫衡 | 击败守将，注意换阵援军 | 110 / 80 秒 |

征途、五营擂台、两条战役和三局两胜分营别保存。战役另按难度区分。阵中离开会回到本阵开局，仍待选择的补给可以在刷新后领取。多人共用同一浏览器存储时，以最新写入的本阵为准。支持 Web Locks 的浏览器会串行处理同槽结算与领赏。存储受限时，关闭或刷新页面会丢失仅保存在内存中的进度。

每次胜利获 10 战功。本营挑战与死战各加 5，通关加 20，首次获得每枚印记加 10。五级军阶门槛为 0、40、120、260、500。每营可收集九枚印记，佩号和军阶只改变展示。演武和自由对决不发战功。

Beacon Orders uses the three Expedition fields with its own objectives and commanders. Finish each timed order and reach the exit. Pause stops the clock. Road, Ring, both campaigns and best-of-three keep separate local checkpoints by regiment and, for campaigns, difficulty. Resume at the start of a bout or at its pending supply decision. The five ranks and nine seals per regiment are cosmetic. Training and free duels award no merit.

## 演武场 · Training

卷首「校场试招」直接让羽林卫与虎步交手。「五营演武」可自选双方，包括同营对练。选择五处场地之一、三档陪练强度和基础或全技能规则。「全技能配招」可先调整玩家技能。基础试招保留骑乘和远程，禁用踢、技能、战技和绷带。演武不影响征途评等。

Training opens with Imperial Guard and Tiger Step. Custom training supports all 25 pairings, five venues, three difficulty levels and two rulesets. Fundamentals keeps mounted and ranged play and disables kicks, skills, arts and bandages. Choose full kit opens the loadout. Training never changes campaign ratings.

| 营别 · Regiment | practice / vs |
| --- | --- |
| 羽林卫 · Imperial Guard | yulin |
| 虎步 · Tiger Step | tiger |
| 陷阵营 · Berserker Battalion | vanguard |
| 银翎卫 · Silver Wing Guard | plume |
| 武射史 · Archer | archer |

`?practice=archer&vs=tiger&kit=full&level=0.55&place=palace&seed=42`

## PC 键鼠 · Desktop controls

PC 设置可独立调节换向距离（6、9、14 px）和收招预输入窗口（80、100、120 ms）。初始为 9 px 和 100 ms。鼠标灵敏度控制镜头，长划转镜的阈值保持原值。调试地址中的有效 `buffer` 参数优先。

PC settings keep the directional stroke length separate from camera sensitivity and the recovery input window. The defaults are 9 px and 100 ms. A valid URL override takes precedence.

点击校场画面捕获鼠标，计时从捕获成功开始。校场默认跟随对手，中键切到自由视角。WASD 走位，Shift 冲刺，空格跳跃。V 切换视角，第三人称下滚轮缩放。按住左键短划选向，松开出招，Q 撤招。按住右键短划可覆盖辅助格挡，松开后恢复。辅助换向不会重置精准格挡时机。收招末段仍按住的第二次输入可以接招，提前松开的短按会过期。Esc 暂停后可回看、再来或换营。

Click the court to capture the pointer and start the clock. Middle click switches between tracking and free look. Use WASD to move, Shift to sprint, Space to jump, V to change view and the wheel to zoom in third person. Hold the left button and flick to select a direction. Release to commit or press Q to withdraw. Flick with the right button held to override automatic guard for that press. Tracking cannot renew a timed defence. Keep a second press held into the recovery window to queue it. An early tap expires. Esc pauses for replay, retry or swapping sides.

- 只有银翎卫可以骑乘。E 上下马，U 召马，空格骑乘跳跃，职业技能在下马后开放。武射史全程步战，1 和 2 切换远近两种模式，Q 可取消蓄力。 · Only Silver Wing Guard can ride. Use E to mount or dismount, U to call the horse and Space to jump. Dismount to use profession skills. The Archer stays on foot. Use 1 and 2 to change range and Q to cancel a draw.
- C 切换锁定目标，B 切换单击与连击。 · Press C for the next target and B for single or continuous mode.

## 陪练的判断 · Rival behaviour

八向校场里，陪练根据可见动作和已经结算的交锋做决定。相同方向连续出现两次，或两个方向持续交替四次，都可能让它提前选定下一个防守方向。临时变向可以让它猜错，长时间保持新姿势又会给它调整的机会。一次蓄力最多引出一次闪避。最近一次接触超过 3.2 秒后，方向规律清空。对手落空时陪练会尝试靠近，连续被挡后会尝试改变节奏。所有动作都走正常体力与收招规则。重新开局会清空记忆。

In the eight-way drill the rival reads visible poses and recent exchanges. Two matching contacts or four alternating ones can prompt a prediction. A late change can fool it, while holding the new direction allows a correction. One held action can draw at most one evasion. Direction history expires after 3.2 seconds without a new player contact. The rival can follow a miss or vary its timing after repeated guards. Ordinary stamina and recovery rules apply. A new bout starts with no history.

## 先试一轮 · First exchange

1. 在设置里选「手动选向」。左侧拖动移动，右侧空白区拖动转镜头。按住「出手」起势，向任一方向滑动，松手出招。想撤回就先向外滑远，再回到按下的位置松手。
2. 按住「格挡」并拖动选向。辅助格挡默认开启，想练习自己判断方向时可在设置中关闭。键鼠使用 WASD 移动、空格跳跃、鼠标划向、左键按住后松开、右键格挡、Q 撤回。
3. 暂停或结算后点「回看三秒」。以半速查看最近最多 180 个模拟帧，留意落空、格挡和命中提示。看完回到原菜单。「再来」和「换营」沿用这一局的随机种子。

In Directional mode, move on the left and drag the open area on the right to look. Press Strike, swipe and release. To cancel, slide well away and release back where the touch began. Drag Guard to choose a direction. Turn off Guard assist to practise reading the opponent. On desktop use WASD, Space, mouse motion, left and right buttons and Q.

From Pause or Results, Replay shows up to three seconds at half speed with outcome cues, then returns to the same menu. Retry and Swap retain the round’s seed.

## 范围 · Scope

五营步战近身模式都支持手动八向，银翎卫需先下马，武射史按 2 切换。 · All five regiments have eight-way melee input on foot. Dismount as Silver Wing Guard or press 2 as the Archer.

五营各有八条离线采样轨迹。精确判定在普通对决、多人同场与破关行按模拟步进检测步战近身动作。骑乘和远程使用独立规则。回看读取人物、坐骑、飞行物和镜头快照，不推进战局。

Each regiment has eight sampled tracks for melee on foot. Precision checks run in duels, outnumbered encounters and expeditions. Riding and ranged attacks have separate rules. Replay reads snapshots of the fighters, mounts, projectiles and camera without advancing the fight.

破关行每次过关后选一种补给供下一关使用。绷带增加一份，怒气从 40% 起步，或两个职业技能各自首次冷却缩短 30%。重试沿用选择，效果不叠加。 · In the expedition choose one supply for the next pass. Take another bandage, start with 40% rage or reduce each skill’s first cooldown by 30%. Retrying preserves the choice without stacking it.

<a id="verification"></a>
## 五营擂台 · Five Banners

卷首选择「五营擂台」，选营、配招后开打。前四擂的异营对手与场地各自洗牌，不重复。第五擂在王城挑战本营高手。任何一败即止步。重开时重新抽取顺序，可用网址参数 `?seed=14` 固定顺序复测。

每胜恢复最大生命的 25%，至少回到半血，最多回满。看清下一场后再选一项犒赏。疗伤立即恢复 40%，怒气使后续每擂的初始怒气增加 25%，体力使本轮体力上限增加 12%。怒气和体力分别按基础值叠加，离开本轮即清空。

从第二胜起，每多连胜一场额外增加 100 分，五连胜共奖励 1,000 分。浏览器按营保存最佳战绩，先比较胜场，再比较总分。可在卷首查看已登顶的营数。刷新后可从当前阵前或未领取的补给继续。战败会结束这轮擂台。

Select Five Banners and choose a loadout. The first four rivals and fields shuffle independently. Face your own regiment at the palace. A loss ends the run. Use `?seed=14` to repeat the draw.

Each win restores 25% of maximum health with a 50% floor. Preview the next rival and take an immediate 40% heal or stack 25% starting rage or 12% maximum stamina for the rest of this run. Wins two through five add 100, 200, 300 and 400 bonus points respectively. Each regiment keeps its best win count, then its highest score at that count. Reloading preserves the next bout or pending reward. Losing ends the run.

## 验收与诊断 · Verification

从 FiveRegiments 目录运行。浏览器测试使用仓库的 Playwright，可通过 `CHROMIUM_PATH` 指定 Chromium 系浏览器。模拟触控用于验收操作流程，真机帧率与触屏延迟需要另测。

Run from FiveRegiments. Playwright accepts `CHROMIUM_PATH` for a local Chromium browser. Measure device frame times and physical touch latency separately.

```sh
node tools/sync-actor-motion.mjs --check
node tools/bake-contact.mjs --check
npm run check:bundle
node --test test/*.test.mjs
node test/pc-five-accept.mjs
node test/pc-response.mjs 8 /tmp/five-input.json
node test/pc-endurance.mjs --parallel=5 --seconds=600 --out=/tmp/five-endurance
node test/pc-sparring-accept.mjs
node test/sparring-accept.mjs
```

调试时用 `?practice=tiger&seed=42&timing`，在开发者工具中读取 `window.egretGame.duelTrace()`。记录包含输入、姿势提交和模拟事件。`rival` 记录陪练作决定时的选择，动作可能因硬直等原因未能执行。用 `&buffer=80`、`100` 或 `120` 对比收招末尾的预输入窗口，单位为毫秒，默认 100。`&legacy` 关闭精确判定和八向输入，便于同场地对照。

For a repeatable run, use the URL parameters above and inspect the trace in developer tools. The trace covers received events and simulation timestamps. Compare 80, 100 (default) and 120 ms input windows. Append `&legacy` to compare the earlier controls and contact rules on the same field.
