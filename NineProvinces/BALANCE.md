# 五年代开局平衡 · Opening balance

本轮检查的是开局是否存在必然的钱粮陷阱，以及弱势力是否有合理的准备空间。保留各年代的强弱差异，不把每家势力调成同一种局面。战斗伤害公式、普通历史局的城属、起始钱粮和存档版本均未因此改动。

This pass checks opening fiscal traps and preparation opportunities while keeping each era's identity. It does not make every faction equally strong. Combat damage formulas, ordinary historical ownership, starting treasuries and the save version are unchanged.

## 方法 · Method

- 正常难度，种子 `7, 19, 43`，每局推进720个游戏日（两年）。检查32种开局：184五位主公各自的演义及孔融自由局，后续各年代的强弱势力，以及五年代的1人／4人自建队伍。改前和改后各192条。
- `idle` 不作玩家军令；`basic` 每月最多一项首府建设，保留800钱；两者都不主动征兵、扩张或赠礼。剧情选择首个可用选项，其余阻塞通知略过，战斗用原有自动结算。
- 另用 `prepared` 检查自建势力：每月最多募2000人，将首府守军补至12000；粮秣须有八个月余量，建设保留2000钱。仍不主动出征。各年代各两种队伍、三种子，合计30条；另外逐一比较200的八个候选城和208的三个空城。
- 记录首月收入／军俸、年化粮秣收支、初始军力、任职／在野人才、盟约、钱归零月份、饥荒、失城和覆灭。年化粮秣只是当前田地与守军的预算，不包含后续人口、营建和战争变化。

The deterministic study uses normal difficulty and three seeds over two in-game years. Its idle/basic policies make no offensive orders. A separate prepared policy recruits conservatively and builds defences. It records income, wages, food, officers, pacts and actual simulation outcomes. These are rule simulations, not renderer benchmarks or claims of human completion.

## 实施及结果 · Changes and results

| 项目 / Item | 改前 / Before | 改后 / After |
| --- | --- | --- |
| 208刘备，夏口一城 / Liu Bei at Xiakou | 39名在仕人物，月净钱−379 / 39 serving officers, −379 coin per month | 17名当前随从与家属，月净钱−49 / 17 opening followers/family, −49 per month |
| 同起点720日的钱 / Same opening after 720 days | 三种子闲置、建设两组均归零 / All six runs ended at zero coin | 闲置4313、建设1145；无归零月 / Idle 4,313, basic 1,145; no zero-coin months |
| 200自建默认，准备政策 / 200 custom default, prepared | 安定仅1/6存活；实际主要来犯为曹操 / Anding survived 1/6, chiefly threatened by Cao | 推荐巴西，6/6存活 / Recommended Baxi survived 6/6 |
| 208自建，修正人才后 / 208 custom starts after roster correction | 长沙准备组4/6；武陵未备兵组压力更高 / Changsha prepared 4/6; Wuling proved less forgiving without recruitment | 推荐零陵，准备组6/6；长沙与武陵仍可选 / Recommended Lingling prepared 6/6; all three remain selectable |
| 219架空苍梧，准备政策 / 219 alternate Cangwu, prepared | 2/6存活 / 2/6 survived | 与原领主撤离停战540日，6/6存活 / A 540-day withdrawal truce raised this to 6/6 |

208的修正针对一个明确来源：把未来蜀汉阵营直接当作208年任职，会使夏口预支整批后期官员的薪俸。保留刘备、关张赵、诸葛亮、糜氏、孙乾、简雍、刘琦及当时随从；秦宓、杨洪、王平等未来人才留在原籍在野，仍能寻访登用。219的人才布局保持原样。伊籍随刘表去世后南渡的背景可参考[《三国志》卷三十八](https://zh.wikisource.org/wiki/三國志/卷38)；本作也保留既有演义人物，并非逐人逐月的史学复原。

The 208 repair removes premature hiring of the later Shu court rather than granting free money. Later talent remains discoverable; the 219 roster is unchanged. It retains the game's existing historical and romance-inspired cast.

撤离停战仅用于新建的架空边城势力，与退回守军的原领主双向生效。其他势力仍可敌对；540日后正常到期，也可按外交规则提前毁约。原本就无主的城没有这项停战。旧存档不会追补条约。推荐起点只调整新局候选顺序，不删除安定、长沙等挑战选项，也不改普通历史局的地图。

The withdrawal truce applies only to a newly founded alternate-history town and its former owner. It expires or can be broken through ordinary diplomacy; third powers remain unrestricted. Naturally vacant towns receive no such truce, and existing saves receive no retroactive treaty. Recommendations only reorder new-game choices.

184五条演义、190普通开局、200普通开局及219普通开局，在相同输入下的两年资源与存亡指标保持不变。官渡仍是袁绍动员兵力较大（235910对曹操189000）；赤壁曹军仍超过孙刘合计四倍，孙刘起始盟约仍为540日。三种子中没有新出现的开局饥荒。

## 复跑 · Reproduce

从本目录运行。默认只打印汇总；需要JSON时，以 `--out=` 指定仓库外的目标文件。

Run from this directory. The tool prints summaries by default; use `--out=` with a path outside the repository to keep JSON evidence.

```sh
node tools/opening-balance.mjs --days=720 --seeds=7,19,43 --policies=idle,basic
node tools/opening-balance.mjs --case=custom --policies=prepared
node tools/opening-balance.mjs --case=200-custom --towns=all --policies=prepared
node tools/opening-balance.mjs --case=208-custom --towns=all --policies=idle,basic,prepared
node --test test/opening-balance.test.mjs
```

## 边界 · Limits

这是三个种子的开局诊断，不是胜率统计或通关保证。闲置或只建设、不备兵的弱势开局仍可能被攻破：例如184孔融与219辽东在六条闲置／建设样本中各仅两条存活。零陵带四人却不备兵，也有被攻破的样本。停战结束后仍需经营、部署或外交；维持12000守军会使小城的钱变得紧张。新手应看月收支，不宜把测试政策当作固定攻略。

Three seeds do not establish a population win rate or guarantee survival. Weak factions can still fall without military or diplomatic preparation. Large garrisons can exhaust a small town's cash. This pass does not cover full campaigns, all event choices, difficulty extremes, manual-combat skill or real-device performance.

## 四时市集与治略 · Seasonal fairs and the council

每季只发一张市券，全境共用。正月、四月、七月和十月十六日换季，与地图季相同步。立券即时扣本，30 日后、当日月结前交割。跨季未交割仍占用名额。失城作废，交割日围城则收益减半。城池越多，可选的报价越多，单笔数量与季度名额均不随版图膨胀。

| 市券 / Charter | 当日成本 / Pay now | 基础回报 / Base delivery |
| --- | --- | --- |
| 出粟 / Sale | 粮 1,800，民心 3，至少余 30 民心 / 1,800 grain and 3 support, leaving at least 30 | 金 320 / 320 coin |
| 籴粮 / Purchase | 金 480 / 480 coin | 粮 1,350 / 1,350 grain |
| 赈济 / Relief | 金 120、粮 750 / 120 coin and 750 grain | 民心 12、治安 8，各封顶 100 / 12 support and 8 order, capped at 100 each |

时令、地利与乡愿各加 10%，连续两季同类减 25%，按加法计算。即使三项全中，出粟最多得 416 金，籴粮最多得 1,755 粮。最高卖价低于买入成本，最高买入量也低于出粟成本。比价、重开面板和读档均不会抽取战役随机数。

Each season allows one charter across the realm. The fee is paid immediately and delivery takes 30 days. A new season cannot bypass an outstanding order. Losing the town voids the contract. A siege at settlement halves delivery. Season, district and local request each add 10 percentage points, with a 25-point penalty for repeating last season's trade. Even the best possible sale and purchase combined lose both coin and grain.

足额满足乡愿后，下季可在原城沿真实相邻路线请匠。客匠另收现有营建价的八折，可与本地工程并行，双方共用等级上限。水岸商埠引入市场工匠，平原引入农田工匠，其余引入官署工匠。外邦路线成功时，对方获得工钱的一半，双方好感各增 3，仍受好感上限约束。邻地易主或交割当日任一端被围，货减半、工钱损失、工程取消。请匠当季不会再得引荐。

A full delivery matching the local request earns a neighbouring guild invitation for the next season at the same town. Guilds work in parallel for 80% of the current tariff, observing the regular upgrade cap. A foreign partner earns half the fee and mutual regard rises by three on success. A change of destination owner or siege at either end interrupts the route. The work and fee are lost and only half of the returns arrive. Hiring consumes the invitation.

### 两年对照 · Two-year comparison

正常难度、自由局，种子 7、19、43，六个起点共 18 组。每局最多 720 日，每月首日首府至多动工一次，余金至少 800。常月净金低于 100 时建市场，否则建农田。己方不主动出兵或募兵，战斗默认自动结算。按月检查是否立券，政策分别为不交易、只出粟、只籴粮、只赈济、依库存调整、优先乡愿与请匠。调整组在库存不足时买粮，缺金且粮足、民心至少 42 时卖粮，余力足且民情偏弱时赈济，其他时候跳过。请匠组只选交易后仍可余 800 金的有效商路。

原作规则留存于修改前快照。原作 18 局与新规则不交易 18 局，完整终局 JSON 的 SHA-256 全部相同。新规则共 108 局，实际立券 624 次，其中 36 次请匠均告完工。样本中有一次失城毁约，无交割日受围的折半事件，后者和邻地易主由定向测试覆盖。

| 起点 / Opening | 不交易 / No charter | 经营取舍 / Alternative |
| --- | --- | --- |
| 184 曹操 / Cao Cao | 11 次开工，末粮均值 30,073，末民心 62 | 只出粟 14 次开工，粮 16,868、民心 56。只赈济 11 次开工，粮 25,149、民心 82 |
| 184 韩遂 / Han Sui，种子 7 | 8 个零金月，粮 16,637 | 按库存调整后无零金月，余 136 金、5,509 粮。另两种子所有政策都失城覆灭 |
| 190 袁绍 / Yuan Shao | 6 次开工，末粮均值 33,401 | 只出粟 11 次开工，粮 17,179、民心从 51 降至 43 |
| 200 张鲁 / Zhang Lu，种子 7、19 | 第 338、368 天失汉中，只剩阳平关，8、7 个零金月 | 调整组仍失汉中，9、8 个零金月。只籴粮在种子 7 覆灭 |
| 208 刘备 / Liu Bei | 8 次开工，均值 954 金、32,107 粮、民心 62 | 只出粟 12 次开工，1,310 金、16,047 粮、民心 55。只籴粮 4 次开工，369 金、39,264 粮 |
| 219 曹操 / Cao Cao | 48 城开局，平均末金 124,867 | 只出粟平均末金 126,013，增幅约 0.92%。名额没有按 48 城成倍放大 |

The study used six openings and three seeds on normal difficulty. A monthly capital building policy held 800 coin in reserve. All 18 pre-change controls matched the final full-state hashes of the no-charter runs. The 108 new runs used six policies and signed 624 charters. All 36 guest works finished. One charter was lost with its town. Targeted tests cover the blocked-route outcomes absent from the sample. Across the 18 runs per policy, zero-coin months totalled 23 without trades, 17 with adaptive trading and 39 with purchase-only trading. Campaigns can end early. These figures describe particular opening policies and are not estimates of win probability.

治略的国计页按当前领地、产出、俸禄和税率做十二个月静态预算，计入八月秋收和招贤令到期前的扣款。可支月数止于第一次无法覆盖当月开支，不以秋收回填此前亏空。预算曲线的负数是缺口；实际结算仍按原规则处理。战事、人口、营建、调度与在途市券会改变实际结果。三议只打开复核页面或定位城池，全程不签约、不调任、不下令。

The council projects twelve monthly bills at current yields and wages, including the August harvest and any remaining monthly talent-order fees. Coverage stops at the first unfunded bill. Negative projections are shortfalls. Actual accounts change with population, transfers, works, conflicts and deliveries. Advice links open the relevant review screen or locate the town without issuing orders.

### 复测市集 · Reproduce the fair comparison

在当前目录运行。需要跨版本比对时，把同一份脚本复制到改动前的 NineProvinces/tools，先用其原始规则执行第一行，再回到当前目录执行第二行。脚本单进程、低优先级，在计算间歇主动休眠，原始明细由 --out 指定到仓库外。

For a cross-version comparison copy the script into the old game tree and run the first command there. Run the second command in the new tree. Without an old tree, omit the first command and the compare argument. The tool runs in one low-priority process with scheduled idle periods.

```sh
node tools/fair-balance.mjs --policies=skip --out=/tmp/nine-before.json
node tools/fair-balance.mjs --compare=/tmp/nine-before.json --out=/tmp/nine-after.json
node --test --test-concurrency=1 test/seasonal-fair.test.mjs test/council.test.mjs test/native-campaign-dialogs.test.mjs
```

### 适用范围 · Scope

市券是玩家的季度决策，电脑势力不会主动立券。交割先于月结，账面净增量还包含当月收支。追加检查覆盖五个年代各一个历史与自建势力的跨年、换城、失城重夺和读档。种子 7、208 年刘备单城一年的重税配赈济样本，比常税多 1,513 金、少 3,347 粮、民心少 1。184 年谯郡的同类农田工程里，先请彭城客匠再开工合计 1,033 金，反向操作为 1,044 金。报价在操作时锁定，顺序有小额差异。此处没有验证到 280 年的全局胜率。

Only the player initiates charters. Delivery precedes monthly accounts. A 208 Liu Bei sample with higher taxation and relief gained 1,513 coin at a cost of 3,347 grain and one support point relative to ordinary taxation. Quotes lock when accepted. Reversing a pair of farm orders in Qiao changed their combined price by 11 coin. The short runs do not establish campaign win rates through 280.
