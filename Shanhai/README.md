# 山海·夺天 · Shanhai — The Stolen Heavens

## 简介 · Introduction

《山海·夺天》是基于[新白鹭引擎 7.7.0](https://github.com/cnedwin/Egret_rebuild/commit/8bf75d8048779bd53515ecd39a01f39942d65e81)的单人 3D 动作角色扮演游戏。选一位执印者，从流波雷渊走到钟山永夜。十章各有 21 个区域、三名守卫和一位首领。你可以引雷反击夔，把穷奇引向骨桩，也可以从九宫落星中找出生门。

*Shanhai — The Stolen Heavens* is a single-player 3D action RPG built with [Egret Rebuild 7.7.0](https://github.com/cnedwin/Egret_rebuild/commit/8bf75d8048779bd53515ecd39a01f39942d65e81). Choose one of four heroes and travel from Tidal Thunder to Endless Night. Each of the ten chapters has 21 areas, three guardians and a boss. Turn Kui’s lightning against it, lure Qiongqi into a bone pillar and find a safe square as stars fall on the Nine Gates.

[GitHub Pages 试玩入口 · Play on GitHub Pages](https://cnedwin.github.io/PortedGamesEgret/Shanhai/)

## 玩法与操作 · How to play

还雷试炼结算会标出精闪、站位和出手。重试时按上回失误给一项提示。缺口外环是蓄雷，雷纹向内时在圈中出手。

In the Storm Trial, a broken ring warns of a strike. Attack inside the inward arrows to return it. The result reviews your dodge, footing and timing. Retry for a hint on the last miss.


### 选角与存档 · Heroes and saves

标题页点「选角」查看四位执印者的模型、技能、等级和当前章节。点「启程」或「继续旅程」进入所选角色的主线。只想看看外观时，预览后返回即可。游戏中想换人，先暂停并返回标题页。

Open **Heroes** on the title screen to preview a model and check skills, level and chapter. Choose **Begin journey** or **Continue** to enter that hero’s campaign. Back out to cancel a preview. To switch during a run, pause and return to the title first.

| 执印者 · Hero | 连击 · Strike | 主动技能 · Skill |
|---|---|---|
| 武卒 · 陆铮 / Vanguard · Lu Zheng | 近身三连，贴身反击 · Fight up close and counter | 雷震，震击周围敌人 · Surge hits nearby enemies |
| 游侠 · 沈照微 / Ranger · Shen Zhaowei | 移动迅射，第三击贯穿 · Fire on the move and pierce on the third shot | 逐风，向前扇射 · Wind Fan sweeps a forward arc |
| 方士 · 许玄衡 / Arcanist · Xu Xuanheng | 第三击向附近两敌传雷 · The third bolt can chain to two more targets | 星陨，在目标处引爆 · Starfall blasts the target area |
| 巫祝 · 祝南枝 / Spirit Caller · Zhu Nanzhi | 群击最多三敌，第三击命中回血 · Hit up to three foes and heal on the third strike | 祀灵，三轮祭阵随身移动 · Spirit Rite pulses three times as you move |

**每人一个本地存档。** 等级、转职、物品、图鉴、章节解锁和当前旅程各自保存。旧版存档归武卒，使用原来的 `shanhai.local.ch1.v1`。游侠、方士和巫祝分别使用同一键名加 `.origin1`、`.origin2`、`.origin3`。在同一浏览器和站点切回武卒即可继续旧旅程。刷新页面会读取上次确认的角色。

**Each hero has a local save.** Level, paths, inventory, bestiary, chapter unlocks and the active run belong to that hero. Older saves stay in the original Vanguard slot. The other heroes use separate keys with the suffixes above. Switch back to Vanguard on the same site and browser to resume an old run. Reloading opens the last confirmed hero.

### 十域行程 · The ten realms

击败任一守卫取得印记，就能在祭坛选择首领战的打法。**先取秘藏，再做祭坛决定**，选定后支路关闭。击败首领后打开宝箱才算通关，前九章可在结算页点「进入下一章」。标题页「神域图」可以重游已解锁的章节。确认改道会结束当前旅程，保留角色成长与已领取物品，重置赐福、铭纹和本局探索。

Defeat one guardian to earn a mark and unlock the altar. **Collect optional treasures before choosing a path at the altar**, as the choice closes the side routes. Open the boss chest to finish the chapter, then select **Next chapter** through chapter IX. Revisit unlocked areas from **Realms** on the title screen. Confirming a change ends your active run, keeps your progression and loot, and resets blessings, inscriptions and exploration.

| 神域 · Realm | 首领 · Boss | 破招与机关 · Tactics | 终箱奖励 · Boss loot |
|---|---|---|---|
| I 流波雷渊 · Tidal Thunder | 夔 · Kui | 打开水闸减少雷池，落雷前精闪，在青圈内反击 · Drain the pools, dodge the bolt just before impact and counter inside the blue pool. | 夔心 · Heart of Kui |
| II 鹿吴沉窟 · Sunken Caves | 蛊雕 · Gudiao | 水纹收紧时精闪，反击打断余响。选驭响后也可用职业技能断响 · Dodge as ripples close. Counter to silence the echoes or use your skill with the Echo path. | 沉音珏 · Echo Jade |
| III 青丘幻宫 · Palace of Mirrors | 九尾狐 · Nine-Tailed Fox | 避开三座没有倒影的桥。精闪带倒影的真身攻击，让它眩晕 1.35 秒 · Avoid the three bridges without reflections. A perfect dodge against the reflected strike stuns the Fox for 1.35 seconds. | 镜心佩 · Mirrorheart |
| IV 章莪赤峡 · Vermilion Gorge | 狰 · Zheng | 听击石声横切扑击线，震碎回音石可减少追扑 · Sidestep on the stone call. Break the echo stone to reduce pursuit. | 震岳契 · Quake |
| V 焚天古城 · City of Embers | 毕方 · Bifang | 引火烧开地宫，穿过火线后避开余焰 · Divert the fire to open a passage. Watch for flames after crossing. | 流火契 · Ember |
| VI 崇吾天瀑 · Skyfall Rapids | 蛮蛮 · Manman | 拉开分洪闸拆开双鸟，错开交汇的水线 · Separate the birds at the floodgate and slip between their crossing waves. | 清泉契 · Spring |
| VII 邽山骨狱 · Bone Prison | 穷奇 · Qiongqi | 让骨桩挡在自己和穷奇之间，趁它撞断骨桩反击 · Bait a charge into a bone pillar, then counter. | 磐骨契 · Bastion |
| VIII 昆仑九阙 · Nine Gates | 陆吾 · Luwu | 拨正九宫枢，循落星次序找生门 · Align the gates and read the falling stars to find the safe square. | 天枢契 · Polaris |
| IX 共工泽国 · Venom Marsh | 相柳 · Xiangliu | 守卫击杀顺序影响毒首出招，开渠排瘴可减弱毒泽 · Guardian kill order shapes the venom sequence. Drain the marsh to contain it. | 沧泽契 · Undertow |
| X 钟山永夜 · Endless Night | 烛阴 · Zhuyin | 昼避外扩热浪，夜躲脚下寒霜。校准日晷可减缓寒暑 · Dodge spreading heat by day and frost underfoot at night. Align the sundial to ease the cycle. | 烛照契 · Daybreak |

**寻路与收集**　舆图上选择秘藏，金菱会先指向守卫，再指向解封的宝箱。再选一次可取消追踪。取走秘藏或决定祭坛路线后，指引回到主线。从神域图或舆图打开「山海录」，可翻阅十章共 40 枚兽印，击败对应异兽后查看战法。

**Navigation and collection**　Track a cache on the map. The gold diamond leads to its guardian, then to the unlocked chest. Select it again to cancel. Claim the treasure or choose an altar path to restore story guidance. Open the Bestiary from Realms or the map to browse 40 seals. Defeat each creature to reveal its tactics.

**灵珠与镜砂**　鹿吴的三颗灵珠分别让以后每局多一瓶药、20 神力和 25 初始战意，战意加成需要解锁绝技。青丘的三个守卫宝箱各给一份镜砂，三处秘藏各给两份，终箱给三份，全收集共 12 份。沉音珏让精准反击命中时缩短 1.2 秒职业技能冷却，镜心佩让普攻首击命中时缩短 0.12 秒闪避冷却。

**Pearls and glass**　The three pearls in the Sunken Caves grant an extra potion, 20 energy and 25 valor on future runs. The valor bonus requires an unlocked ultimate. In the Palace of Mirrors, each guardian chest gives one glass, each cache gives two and the final chest gives three, for 12 total. Echo Jade cuts skill cooldown by 1.2 seconds on a connecting counter. Mirrorheart cuts dodge cooldown by 0.12 seconds on a connecting opener.

**山海契**　通关青丘后，行囊里可以查看七份契约。第四至十章各从首领宝箱获得一契，本章三处秘藏各给一枚契片，分别提升一阶。首次通关赤峡自动缔结震岳契。一次可用一契，点已缔结的契可卸下。重复获得同一契或契片时会额外获得一份镜砂。

**Pacts**　Clear the Palace of Mirrors to inspect seven pacts in your satchel. Chapters IV–X each grant a pact in the boss chest. Each of the three distinct caches in that chapter adds one rank. Your first gorge clear binds Quake automatically. Bind one pact at a time and select it again to unbind. Duplicate pacts or shards grant one extra glass.

### 战斗演出 · Combat presentation

四位执印者的跑步跟随实际位移。转身时重心随方向改变，顶住墙时双脚停下。按闪避可向前翻滚，落地时可接反击。闪避距离、无敌时间和精准反击窗口保持不变。

All four heroes run in step with the distance covered and stop striding against walls. Roll through a dodge and counter on landing. Dodge distance, invulnerability and counter timing stay the same.

长距离拖动左侧摇杆时，底座会跟随手指。略微回拉即可转身，无须滑回最初的落指位置。鼠标指向按当前镜头下的地面坐标计算，拉近、拉远和首领运镜时保持方向。游侠、方士和巫祝的远程轨迹在实际受击面收束。

The left stick follows long swipes, so you can reverse without crossing the initial touch point. Mouse aim projects onto the ground under the current camera, even while zooming or framing a boss. Ranged effects end at the visible impact surface.

武卒、游侠、方士和巫祝各用本职业的命中时刻。游侠侧移引弓，方士出掌，巫祝双手引灵。看首领的蓄势方向和地面预警判断闪避时机。相柳的蛇首、蛮蛮的两翼分别响应自己的攻势。水纹、花瓣和冰火裂隙随步伐或重击变化，触屏默认档根据实际骨骼投出软影。

逐猎开场会从低处升到战斗视角，首领受反击或第三击时镜头短暂靠近。手动缩放、竖屏、有效预警和系统的「减弱动态效果」优先。胜负确定后才环绕，可点按跳过。

Each hero now uses the timing of their own attack. Watch the heads of Xiangliu and Manman's wings for a wind-up, then use the ground markings to time a dodge. Footfalls and impacts disturb the terrain. The mobile preset projects soft silhouettes from the posed skeletons.

Hunts open at a low angle and rise to the combat view. A riposte or a third hit against a guardian briefly brings the camera closer. Manual zoom, portrait mode, live warnings and reduced motion take precedence. The skippable orbit begins only after victory.

### 三域逐猎 · Threefold Hunt

从标题页打开「还雷试炼」，挑选执印者和二转职业，再选「三域逐猎」。键盘依次按 T、H，用 1–9、0 选择十条猎线，回车开战。建议先试猎线三，连续挑战陆吾、相柳和烛阴。无需主线解锁。

三战共用两瓶药。前两次胜利各从三项赐福中挑一项，回复 24 气血，保留剩余药水。六种赐福在同一局不会重复出现。通关得铜印，累计命中 6 次反击得银印，12 次得金印。奖章优先，同档比用时。每个二转职业独立记录十条猎线的最佳成绩。原局再战保留随机种子，试炼不消耗主线物资，也不覆盖主线存档。

Open Storm Trial from the title, choose a hero and a final specialization, then select Threefold Hunt. Press T, H, then 1–9 or 0 and Enter to start. Route III pits you against Lu Wu, Xiangliu and Zhuyin. All ten routes are available immediately.

Two potions last the whole run. After each of the first two battles, recover 24 HP and choose one of three boons from a deck of six without repeats. Clear for bronze, land six counters for silver or twelve for gold. Each specialization records its best medal and fastest time at that rank for every route. A retry repeats the seed. Trials leave campaign items and checkpoints untouched.

**观景**　在暂停菜单点「观景」或按 F。拖动环视，双指缩放，轻点画面隐藏或恢复界面。单手可用右侧的加减键缩放，中间的菱形按钮复位。键盘用 WASD 环视、Q/R 缩放、空格切换界面、F 复位、Esc 返回暂停。时间和战斗状态保持冻结。逐猎归印镜头持续 0.7 秒，可轻点跳过，开启减少动态效果时自动略过。

**Scenic view**　Pause and select Scenic view or press F. Drag or use WASD to orbit. Pinch or press Q/R to zoom. For one-handed play use the plus and minus controls and the diamond to reset. Tap or press Space to toggle the interface. F resets the view and Esc returns to pause. Combat and the timer stay frozen. Tap to skip the 0.7-second seal shot at the end of each hunt battle. Reduced motion omits it.

### 十域征印 · Realm Marks

首次开启烛阴终箱后，在「神域图」点「十域征印」，挑选一章重访。每章三枚征印，可分次完成。战斗中打开「舆图 → 十域征印」查看条件和进度。**开终箱才会记入存档**，本局已达成但尚未入账的印会显示「待开终箱」。每枚印只奖励一次镜砂，可用于玄锻坊洗炼。十章共 30 枚，合计额外 60 份镜砂。

After opening Zhuyin’s chest for the first time, choose **Realms → Realm Marks** to revisit any chapter. Each chapter has three marks. Earn them together or across separate runs. Check progress in **Map → Realm Marks**. The final chest banks eligible marks. Each pays glass for rerolling gear once, for up to 60 extra glass across 30 marks.

| 征印 · Mark | 本局条件 · Requirement in a single run | 镜砂 · Glass |
|---|---|---:|
| 伏兽 · Hunt | 击败三位守卫 · Defeat all three guardians | 1 |
| 破境 · Ascent | 祭坛选第三条路线，选择三重并通关 · Choose the third altar path and clear Depth III | 2 |
| 无殇 · Unbroken | 三重通关，全局零阵亡，精准反击至少三次 · Clear Depth III with no deaths and at least three counters across the run | 3 |

### 首章路线与四职业试炼 · First chapter and hero trials

**主线和试玩分开。** 四位执印者各有一个存档。新角色点「主线启程 · Lv.1」，已有进度的角色会显示实际等级。点「转职试玩」可任选该角色的四条二转路线，用临时 45 级配置开战，开局战意已满。演武可用药，夺印禁用药水。退出试炼会回到刚才的选择，保留原主角和主线进度。

**Story and trials.** Each hero has a separate save. Story shows level 1 for a new hero and the saved level for a returning hero. Choose Try paths to test one of four final paths with a temporary level 45 loadout and full valor. Practice allows potions. Medal runs disable them. Leaving takes you back to your selection without switching campaigns.

**还雷试炼**　标题页选「还雷试炼」，挑选一条 45 级二转路线，无药挑战四阶段的夔。首招落雷前按闪避，脚下会出现青圈。留在圈内，在 0.75 秒内按变成「还雷」的连击键。近身把 18 点雷伤附在反击上，距离较远时通过雷池导回 42 点雷伤，每次只结算一种。

**Storm Trial**　Choose a level 45 path on the title screen to face all four phases of Kui without potions. Dodge just before the opening bolt lands. Inside the blue pool, press Strike within 0.75 seconds while it reads Return. A close counter adds 18 damage. A distant return sends 42 damage through the pool. Each bolt pays once.

击败夔可得铜印，精准反击命中至少两次升为银印，至少四次且其中有一次还雷可得金印。四位执印者的 16 条路线各自保留最高品级及同品级最快时间，印记显示在对应职业头像下。试炼不消耗主线物资，退出后可继续原进度。

A clear earns bronze, two counters earn silver, and four counters including one returned bolt earn gold. Each path keeps its best seal and fastest time at that grade. Your seal also appears under the matching portrait. The trial leaves the campaign and its supplies untouched.

**先试绝技。** 在标题页点「武道」或「传承」，选择最下排任一二转职业，再点「试战夔」。演武从 45 级、满战意开始，沿用神殿的三阶段战斗。结算显示时间、气血和精准反击。重试或返回都保留主线进度，演武不发放战利品。

**Try an ultimate.** Select Paths on your hero’s title screen, choose a final path in the bottom row and challenge Kui. Practice starts at level 45 with full valor and uses the three-phase temple encounter. Review your time, health and counters, then retry or return. Trials leave your campaign untouched and award no loot.

1. **沿北路到青铜中庭。** 长按攻击打出三连击，命中积攒神力。四种职业技能每次都消耗 50 神力。敌人落招前闪避，紧接普攻可反击。中庭可以选一次赐福，舆图上的金菱会指向下一站。

   **Head north to Bronze Court.** Hold Strike for a three-hit combo. Hits build energy. Each hero’s skill costs 50 energy. Dodge just before impact, then strike to counter. Choose a blessing at the court and follow the gold diamond on the map.
2. **击败任一守卫即可夺印。** 打败旋龟后还要操作水闸，才能排干神殿雷池。赤鱬守着西南秘藏的线索，蠃鱼能让你更早看到落雷预警。记得靠近并打开宝箱。行囊可佩戴一件玉佩，重复玉佩会折成金币。

   **Defeat any guardian to claim the mark.** After Whorl Shell falls, operate the sluice to drain the temple pools. Crimson Ru unlocks the southwest vault. Wingfin grants earlier lightning warnings. Approach each chest to open it. Equip one jade charm in the satchel. Duplicates convert to gold.
3. **在夺天祭坛作决定。** 选定后支路关闭。镇雷消除雷环，驭雷保留雷印的连锁能力，还雷会让夔进入第四阶段，最终宝箱金币至少翻倍。过桥击败夔后，**打开夔的宝箱才算通关**。

   **Decide the fate of the mark.** The altar closes all side paths. Seal removes storm rings, Wield retains chain lightning, and Return adds a fourth phase for double gold in the final chest. Cross the bridge, defeat Kui and **open the last chest to finish**.

**起手和收招**　按住连击会持续出招，松开后打完当前一击即停。攻击起手前半段可以短拖修正一次方向。敌人遮住角色时会显出局部金色轮廓，脚下箭头表示朝向。范围预警会使镜头略微拉远，手动缩放或开启减弱动态时会停用这次自动调距。

**Timing and sight lines**　Hold Strike to continue a combo and release to finish the current blow. Adjust aim once early in the wind-up. An outline and a foot marker reveal your position and facing behind a guardian. The camera eases back for wide attacks unless you have adjusted zoom or enabled reduced motion.

**看清下一击。** 主线离开每章入口后，普通敌人会快慢交替出招，精英使用快招。观察地面警示收拢的速度。首领、试炼和逐猎保留各自的节奏。

**Read the next attack.** Beyond each chapter’s entrance, regular enemies alternate measured and quick attacks. Elites favor the quick timing. Watch how fast the warning closes. Bosses, trials and hunts keep their own rhythms.

**连雷。** 在敌人出手前闪避，紧接连击打出精准反击。5 秒内再次反击获得 3 点额外神力，从第三次起每次额外获得 6 点。神力溢出的部分每点抵扣 0.02 秒职业技能冷却。第三击和反击能打断潮卒和唤雷者的蓄力，石卫和首领仍须躲招。

**Chain counters.** Dodge just before a blow and strike back. Counter again within five seconds for 3 extra energy. The third and subsequent counters grant 6. Each excess point cuts 0.02 s off the remaining skill cooldown. A combo finisher or counter can interrupt a charging grunt or archer. Keep dodging heavy guards and bosses.

### 武备、铭纹与还雷 · Equipment, inscriptions and Return

第三次和第六次击杀各给一件白色护腕。空槽会自动穿戴，已有装备保持原样。在「行囊」打开「玄锻坊」，选中主件后再挑一件同品质的闲置武备进行合成。确认后副件消耗，主件保留强化和主词条，品质按白、绿、蓝、紫、金、赤提升一档。升到蓝色开始随机生成副词条，此后每次合成都重掷。强化三次分别花费 60、120、180 金。第二章首领宝箱至少开出紫色装备，从第三章起至少开出金色装备。架上最多 96 件，满架时新掉落自动折金。武备超过一页后，可确认批量拆解未穿戴、未强化的白绿装。穿上蓝色以上武备，在玄锻坊选「洗炼」，确认预览后花一份镜砂更换副词条，保留主词条与强化。

Kills three and six each grant white bracers. Only empty slots auto-equip. Open the Forge in the satchel, select a base piece and choose an unequipped spare of the same grade. Confirm to consume the spare and advance through white, green, blue, violet, gold and red. The base keeps its temper and primary trait. Blue and higher grades roll a secondary trait at every fusion. Tempering costs 60, 120 and 180 gold. The final chest guarantees at least violet gear in chapter II and gold from chapter III onward. The rack holds 96 pieces. Further drops convert to gold. Once the rack spans two pages, bulk salvage lets you review and sell unequipped, untempered white and green gear. Wear a blue or better piece and preview Reroll to spend one glass on a different secondary trait, keeping its primary trait and temper.

每个守卫宝箱都给一次三选一。离开机关后点「择铭」，可选反击引雷、第三击回血等效果。卡片列出适用打法、触发条件和本局效果。穿上同名词条武备，卡片会标出共鸣前后的数值，换装立即生效。阵亡和读档保留选择，重新出发会清除铭纹并保留武备。演武与还雷试炼始终使用固定配置。

After each guardian chest, step clear of nearby objects and use Inscribe to pick one of three effects. Cards show a suggested play style, trigger and effect. Equip a matching trait to see the base and boosted values side by side. Retries and reloads keep your choices. A new run resets inscriptions and keeps your equipment. Practice and the Storm Trial use fixed kits.

**祭坛选的是首领战的打法。** 求稳、反制两条路线奖励相同。点挑战先看难度，可以返回。确认打法或难度后，未探索的支路关闭。击败首领再开箱，获得金币和一件随机装备。比如「2 倍金币 · 蓝色或更高品质装备」表示金币翻倍，装备可能是蓝、紫、金或赤色。第三章起各种难度的最低品质都是金色，提升难度能多拿金币。

**At the altar you choose how to fight the boss.** Safer and Counter pay the same. Preview the High risk levels and back out freely. Confirming a route or difficulty closes the side paths. Defeat the boss and open the chest for gold and one random item. “2× gold · Blue gear or better” doubles the gold and guarantees at least blue quality. From chapter III onward every option guarantees gold quality or better. Higher difficulties still pay more gold.

首章祭坛选「还雷」开启四阶段夔战。第一击按正常伤害结算，随后每层雷蚀增加承伤并减少回复。精闪一次或连续 4 秒不受伤即可清空。祭坛复起时若已无药，补一瓶。只要成功通关就会解锁下一档，仍可选择已解锁的较低难度。

In chapter I, Return adds a fourth phase to the Kui fight. The first hit deals normal damage. Further hits are amplified by existing Scorch stacks, which also reduce healing. A perfect dodge or four seconds without damage clears them. Reviving at the altar with no potions restores one. Clears unlock higher optional depths. Lower depths remain available.

| 还雷 · Depth | 通关次数 · Clears | 层数上限 · Cap | 每层承伤 / 治疗 · Damage taken / healing per stack | 终箱金币 · Gold | 首章最低品质 · Chapter I minimum |
|---|---:|---:|---|---:|---|
| 一重 · I | 0 | 1 | +15% / −10% | ×2 | 蓝 · Blue |
| 二重 · II | 1 | 2 | +22% / −18% | ×2.5 | 紫 · Violet |
| 三重 · III | 2 | 3 | +30% / −25% | ×3 | 金 · Gold |

### 两次转职与绝技 · Promotions and ultimates

When you qualify, use the free advancement prompt on the title, combat or victory screen, or press C. Returning heroes without a first path choose it before their final path, even at level 35 or above.

击败敌人和打开各章首领宝箱可得历练，每 100 点升一级，上限 60 级。10 级觉醒惊雷印，第三击或精准反击命中多回复 3 点神力。15 级可一转，一转后达到 35 级可二转，保留一转被动。首页、战斗头像旁和通关页会提示可用的免费转职。点击提示或按 C 开始选择。高等级旧档尚未一转时会先提示一转。45 级起，二转职业通过命中、精准闪避与反击积累战意。战意满 100 点时可施放绝技。

Gain a level per 100 XP from combat and final chests, up to level 60. The level 10 Thunder Sigil grants 3 extra energy on a third hit or counter. Tap the portrait at levels 15 and 35 to specialize twice. The first passive stays active. From level 45, hits, perfect dodges and counters build valor. Spend 100 valor to use the final path’s ultimate.

每位执印者有两条一转分支，每条分支可选两种二转职业。16 种二转职业各有绝技。

Each hero has two first paths. Each path leads to a choice of two final specializations, each with a distinct ultimate.

| 执印者 · Hero | 一转 · First path | 二转甲 · Final A | 二转乙 · Final B |
|---|---|---|---|
| 武卒 · Vanguard | 玄甲卫 · Iron Guard | 镇岳神将 · Stone Marshal | 不动明王 · Immovable King |
| 武卒 · Vanguard | 破军侯 · Vanquisher | 血煞战神 · Bloodlord | 无双武圣 · Peerless Sage |
| 游侠 · Ranger | 影行者 · Shadow Walker | 幽冥刺客 · Nightblade | 星移剑客 · Star Dancer |
| 游侠 · Ranger | 天狩者 · Sky Hunter | 逐日神射 · Sun Piercer | 万兽之主 · Beast Sovereign |
| 方士 · Arcanist | 太玄道师 · Celestial Adept | 九霄雷尊 · Storm Ascendant | 离火真君 · Flame Adept |
| 方士 · Arcanist | 阴阳师 · Yin Yang Sage | 玄冰天师 · Frost Master | 太虚道人 · Void Sage |
| 巫祝 · Spirit Caller | 祭灵师 · Soul Binder | 百鬼夜行 · Ghost Parade | 山海御灵 · Wild Guardian |
| 巫祝 · Spirit Caller | 司命师 · Life Keeper | 长生圣使 · Life Envoy | 灾厄之主 · Doom Bringer |

每章首领宝箱给 1 枚洗髓玉。初次转职免费，重选需确认并消耗 1 枚。重选一转后可免费选择新分支下的二转。等级、玉佩和探索进度保留，战意归零。重选只影响当前执印者。

Each final chest awards one rebirth jade. Initial choices are free. Retraining costs one jade after confirmation. Changing the first path clears the second and lets you specialize again for free. This affects only the current hero. Level, items and exploration persist. Valor resets.

#### 武卒连招 · Vanguard combinations

玄甲卫减伤 18%，破军侯第三击增伤 18%。武卒的四条二转路线还有以下被动和绝技。

Iron Guard takes 18% less damage. Vanquisher deals 18% more damage on the third hit. Each Vanguard specialization adds a passive and an ultimate.

| 一转 · First path | 二转 · Final path | 被动 · Passive | 绝技 · Ultimate |
|---|---|---|---|
| 玄甲卫 · Iron Guard | 镇岳神将 · Stone Marshal | 雷震范围扩大且可震晕群敌 · Wider Surge with stun | 镇岳天崩 · Earthfall |
| 玄甲卫 · Iron Guard | 不动明王 · Immovable King | 反击后短暂护身 · Guard after counters | 金刚不坏 · Diamond Ward |
| 破军侯 · Vanquisher | 血煞战神 · Bloodlord | 雷震命中时回血 · Heal on Surge hits | 血海夺魄 · Soul Harvest |
| 破军侯 · Vanquisher | 无双武圣 · Peerless Sage | 反击缩短闪避冷却 · Counters shorten dash cooldown | 无双乱舞 · Whirlwind |

武卒二转后，前一招命中会开启 3 秒连招窗口。对应的按钮亮起时出招，命中才消耗这次机会。命中停顿期间不计时。

After the Vanguard’s second promotion, land the opening move to start a three-second follow-up window. Watch for the highlighted button. Only a hit consumes the opportunity, and hit-stop pauses the countdown.

| 职业 · Path | 连招 · Sequence | 效果 · Effect |
|---|---|---|
| 镇岳神将 · Stone Marshal | 第三击 → 雷震 · Third hit → Surge | 雷震直接伤害 +24 · +24 direct damage |
| 不动明王 · Immovable King | 反击 → 雷震 · Counter → Surge | 护身 1.1 秒 · Guard for 1.1 s |
| 血煞战神 · Bloodlord | 雷震 → 第三击 · Surge → Third hit | 回复 10 气血 · Heal 10 HP |
| 无双武圣 · Peerless Sage | 反击 → 首击 · Counter → First hit | 首击伤害 +26 · +26 damage |

### 琢玉 · Jade refinement

在行囊点击下列三件玉佩的「琢玉」可查看下一阶效果。确认后第一阶花费 120 金，第二阶 260 金。强化在下次出发时保留。更换或升级玉佩不会立即回血，也不会重置闪避冷却。

In the satchel, select Refine on one of the three charms below to preview its next rank. Confirm to spend 120 gold for rank one or 260 for rank two. Upgrades persist across journeys. Equipping or refining jade grants no instant heal or cooldown reset.

| 玉佩 · Jade | 效果 · Effect | 初始 · Base | 一阶 · I | 二阶 · II |
|---|---|---:|---:|---:|
| 龟甲璧 · Carapace | 气血上限 · Max health bonus | +30 | +40 | +50 |
| 赤潮环 · Tide Band | 第三击回复 · Heal on third hit | 5 | 6 | 7 |
| 风羽佩 · Sky Plume | 闪避冷却 · Dodge cooldown | 0.60 s | 0.55 s | 0.50 s |

### 操作对照 · Controls

| 动作 · Action | 键盘与鼠标 · Keyboard and mouse | 手柄 · Gamepad | 触屏 · Touch |
|---|---|---|---|
| 开始或继续 · Start or continue | Enter / Space | A | 点开始或继续 · Tap the title button |
| 选角 · Heroes | O，方向键与 Enter · O, arrows and Enter | LB，方向键与 A · LB, D-pad and A | 标题页选角，预览后确认 · Heroes on title, preview then confirm |
| 试炼 · Trials | T | Y | 标题页或选角页 · Title or Heroes |
| 十域征印 · Realm Marks | U，数字键选章 · U, number keys to select | RB，方向键与 A · RB, D-pad and A | 通关后在神域图或舆图打开 · Realms or Map after the final clear |
| 神域图 / 下一章 · Realms / Next chapter | V，1–9、0 选章 / N · V then 1–9 or 0 for X / N | RB，方向键与 A / RB · RB, D-pad and A / RB | 标题页神域图 / 结算页下一章 · Realms on title / Next chapter on victory |
| 山海录 · Bestiary | I，Q / R 翻页 · I, Q / R to browse | LB，LB / RB 翻页 · LB, LB / RB to browse | 神域图或舆图内 · In Realms or the map |
| 山海契 · Pacts | 行囊内 P · P in satchel | 行囊内 RB · RB in satchel | 行囊 → 山海契 · Satchel → Pacts |
| 秘藏追踪 · Track a cache | 1 / 2 / 3 | 方向键与 A · D-pad and A | 舆图左侧 · Left side of the map |
| 移动 · Move | WASD / 方向键 · arrows | 左摇杆或十字键 · left stick or D-pad | 左下拖动 · Drag at lower left |
| 连击 · Strike | J，或按住鼠标朝指针攻击 · J or hold mouse to aim and strike | A，右摇杆瞄准 · A, aim with right stick | 按住连击键，拖动瞄准 · Hold Strike and drag to aim |
| 闪避 / 职业技能 / 饮药 · Dodge / Skill / Heal | Space 或 Shift / K / H | B / X / RB | 滑动闪避键可指定方向，其余点按 · Flick Dodge to steer, tap the other actions |
| 武道或传承 · Paths | C，方向键选择，Enter 确认 · C, arrows, Enter | LT，方向键选择，A 确认 · LT, D-pad, A | 标题页武道或传承，战斗中点头像 · Paths on title or portrait in combat |
| 绝技 · Ultimate | L | RT | 点绝技 · Tap Ultimate |
| 互动 · Interact | E / Enter | Y | 点互动提示 · Tap the prompt |
| 玄锻坊 · Forge | G | LB 打开行囊，再按 LB · Press LB twice | 行囊 → 玄锻坊 · Satchel → Forge |
| 赐福、铭纹、祭坛或还雷层数 · Blessing, inscription, mark or depth | 1 / 2 / 3 | X / A / Y | 点选项 · Tap a choice |
| 舆图 / 行囊 · Map / Satchel | Tab / B | Select 舆图，LB 行囊，方向键选项，A 确认 · Select map, LB satchel, D-pad and A to choose | 点舆图或行囊 · Tap the map or bag |
| 缩放 · Zoom | 滚轮或 Q / R · Wheel or Q / R | — | 场景空白处双指缩放，或在右侧空白处单指上下滑动 · Pinch or drag vertically on the empty right side |
| 暂停或返回 · Pause or back | Esc | Start | 点暂停或返回 · Tap pause or back |

左下方拖动时可以换手，第二根手指拖开后接管摇杆。双指缩放结束时，留在摇杆区域的手指可继续拖动。短暂等待附近敌人加载时，保持按住即可在加载后继续走，松开则停下。

Drag a second thumb in the lower left to take over movement. If your left thumb started a pinch in the stick area, keep it down and drag to walk again. Hold through a short enemy loading pause to keep moving, or lift to stop.

夔蓄力时，肩鼓的纹路会亮起。留意地面预警的边缘。闪避时从危险区撤出也能触发精准反击。选择驭雷后，可以在雷印生效时用职业技能命中夔，打断正在扩张的雷环。

Kui’s shoulder drums glow as it gathers power. Watch the edges of the ground warnings. Dodging out of danger just before impact also earns a counter. With Wield and an active mark, hit Kui with your skill to break its expanding rings.

点标题页的语言按钮切换中英文，按 M 切换声音。游戏自动将进度、玉佩、金币和设置保存在当前浏览器。阵亡可以从休整点重生。重新出发会保留已得物品并重置本局探索进度。

Use the language button on the title screen to switch between Chinese and English. M toggles sound. The browser saves progress, jade, gold and settings locally. Revive at a checkpoint after defeat. Starting a new journey keeps your loot and resets exploration.

### 本地运行与测试 · Local play and tests

从仓库根目录启动静态服务，在支持 WebGL 2 的浏览器打开 [本地试玩页](http://127.0.0.1:8000/Shanhai/)。

Serve the repository root over HTTP and open the [local game](http://127.0.0.1:8000/Shanhai/) in a WebGL 2 browser.

```sh
node tools/engine-files.mjs hydrate --game Shanhai
python3 -m http.server 8000 --bind 127.0.0.1
```

浏览器验收需要根目录的 Playwright 依赖和 Chromium。下列命令从仓库根目录的另一个终端运行。

Browser tests use the root Playwright dependency and Chromium. Run these in a second terminal at the repository root.

```sh
npm install
npx playwright install chromium
cd Shanhai
node --test test/*.test.mjs
node vendor/egret.mjs check
node test/accept.mjs
node test/delivery.mjs
node test/realms.mjs
node test/origins.mjs
node test/ranger-touch.mjs
node test/trial-roster.mjs
node test/sim-storm.mjs
node test/conquest.mjs
node test/threefold.mjs
node test/vista.mjs
node test/continuity.mjs
node test/hunt-balance.mjs
EDGE=1 node test/cold-start.mjs
EDGE=1 node test/cold-start.mjs --delay-guard
LANDSCAPE_REPORT=1 node --test test/landscape.test.mjs
PARTY_REPORT=1 node --test test/party*.test.mjs
node vendor/egret.mjs verify
```

`?quality=low` 使用简化光影，`?lang=en` 使用英文。使用独立浏览器配置打开 `?verify=1`，新局使用固定种子并开放 `window.liubo` 测试接口。完整浏览器验收会用模拟输入推进战斗。截图与结果默认写入 `test/result/`，可用 `QA_DIR` 指定其他位置。

Use `?quality=low` for lighter rendering or `?lang=en` for English. In a separate browser profile, `?verify=1` seeds new runs consistently and exposes `window.liubo` for testing. The full browser test drives combat with simulated input. Screenshots and results go to `test/result/` by default. Set `QA_DIR` to change the location.

### 启动包与离线版 · Launch bundle and offline build

标题页只预建入场或读档落点附近的地形。探索时，镜头范围外再预建八米，传送后立即建齐可见区域。十章都保留原来的场景密度、阴影和材质。

The title prepares terrain near the starting or saved position. Exploration adds eight metres of lookahead. Teleports build the visible area immediately. All ten chapters retain their original geometry, shadows and materials.

后九章共用可选的天幕图集，网页按需加载。战斗中的小地图单独绘制迷雾、道路和房间，复用相同标记。气血、战意、计时和伤害数字共用白鹭位图字体，未加载完成时使用普通文字。用 `node test/continuity.mjs` 检查连续过关时的脚本堆占用。此测试主动触发垃圾回收，不能用来评价帧率。

The web build streams one optional horizon atlas for the later chapters. The minimap reuses local room geometry and updates its paths separately from the static combat HUD. Health, valor, timers and damage share an Egret bitmap font with a text fallback. The continuity test collects garbage after each chapter and reports JS heap use. Measure frame times separately.

支持流式解压的浏览器优先加载 `bundle/chapter.gz`，遇到失败会尝试 `bundle/chapter.mjs`。两个入口解压后逐字节一致。改代码时打开 `?source=1`，提交前用 esbuild 0.28.2 重建并校验。可用 `ESBUILD_MODULE` 指向外部安装的 esbuild 模块目录。

Browsers with streaming decompression fetch `bundle/chapter.gz` first and can fall back to the byte-identical module in `bundle/chapter.mjs`. Develop with `?source=1`, then rebuild and test with esbuild 0.28.2. Set `ESBUILD_MODULE` to use an external esbuild installation.

```sh
node tools/bundle.mjs --standalone=/tmp/shanhai-preview.html
node test/transfer.mjs /tmp/shanhai-preview.html
node --test test/*.test.mjs
node test/loading.mjs
node test/refine.mjs
node test/paths.mjs
node test/challenge.mjs
node test/armory.mjs
node test/sim-balance.mjs
node test/sim-learning.mjs /tmp/shanhai-learning.json
node test/accept.mjs
node test/sim-sweep.mjs
node test/sim-training.mjs
node test/sim-storm.mjs
node tools/bestiary.mjs /tmp/shanhai-bestiary.html
```

启动时显示当前角色模型的下载进度。服务器未提供可用的总长度时显示已收到的 MiB。切换或取消选角会中止过期下载。网页按需加载备用图形后端，离线版把模型数据放在独立的数据块里，使用时才交给白鹭解析。

At startup the page reports model progress or received MiB when the total is unknown. Switching or closing a preview cancels its pending download. The web bundle keeps the alternate graphics backend lazy. In the file edition the 47 GLBs are stored as inert data blocks and decoded on demand.

去掉 `--standalone` 只生成网页启动包。离线预览文件内嵌模型、字体与许可证，放在仓库以外保存。
Omit `--standalone` for the normal web build. Store the optional self-contained HTML outside the repository. It includes the model, typeface and licence notices.

离线动作图鉴工具展示首章七种敌人的场景、材质和骨骼。游戏内「山海录」覆盖全部十章。用数字键或左右方向键切换异兽，拖动旋转，滚轮或双指缩放。可加 `--capture=/tmp/shanhai-poses` 导出七种异兽各四个动作瞬间。

The offline pose viewer covers the seven enemy types from chapter I. The in-game Bestiary covers all ten chapters. Switch creatures with number or arrow keys, drag to rotate, and scroll or pinch to zoom. Add `--capture=/tmp/shanhai-poses` to export four poses per creature.

### 美术、音乐与许可 · Art, music and licences

- 后九章的原创天幕由 ImageGen 绘制，九幅画共用 [一张 WebP 图集](assets/realms.webp)。白鹭 World3D 将它映射到地形背后的弧面，近景山体、云雾、建筑、地表与异兽仍由引擎实时绘制。网页版进入后九章才请求一次，失败保留程序生成的远景。离线版内嵌图集。

  Chapters II–X share an original ImageGen skyline atlas. Egret World3D maps it to a curved backdrop behind real-time terrain, clouds, buildings and creatures. The web build defers the request until a later chapter and retains a procedural horizon on failure. The offline build embeds the atlas.

- **每位执印者只保留一份最终模型。** [武卒](assets/wuzu.glb)、[游侠](assets/heroes/youxia.glb)、[方士](assets/heroes/fangshi.glb)和[巫祝](assets/heroes/wuzhu.glb)的身体与装备经授权使用 Tripo 生成。游侠、方士和巫祝的原始头发与头部网格已从颈部以上完整移除。三人分别使用本地重建的头部、发型和冠饰，面部使用 ImageGen 生成的原创肖像，五官仅映射在正面。每人使用一套骨架、一种材质和三张内嵌贴图。武卒的玉冠头部与铠甲共用 65 根骨骼，29,300 个三角面和六张内嵌贴图存于同一 GLB。转职沿用当前执印者的模型。

  **Each hero has one final GLB.** The four bodies and costumes were created with Tripo under the user’s authorization. The Ranger, Arcanist and Spirit Caller have locally rebuilt heads, hair and ornaments. The original head geometry was removed at the neck. Original portraits generated with ImageGen map to the front of the face only. Each of the three uses one skin, one material and three embedded maps. The Vanguard’s crowned head and armour share 65 joints. Its GLB holds 29,300 triangles and six embedded maps. Promotions reuse the current hero.
- [首章敌人](assets/creatures/)的潮卒、唤雷者和石卫使用 Tripo 人形绑定。旋龟、赤鱬、蠃鱼和独足夔使用 `tools/myth-rig.mjs` 绑定。后续九章的 36 位首领各使用一份经授权生成的 Tripo 模型，在本地绑定骨骼，由[章节模型表](src/actors/collection.mjs)映射到战斗位置。白鹭读取骨骼和材质，[动作模块](src/actors/flight.mjs)根据预警、攻击和受击状态驱动各自的关节。

  The three humanoid enemies use Tripo rigs. The four beasts in chapter I use custom rigs from `tools/myth-rig.mjs`. Each of the 36 bosses in chapters II–X uses an individually rigged Tripo model. The [chapter registry](src/actors/collection.mjs) maps them to their encounter slots. Egret loads their skeletons and materials. The [motion code](src/actors/flight.mjs) responds to attack warnings, strikes and hits.
- 网页版首屏先请求当前执印者的模型，主角就绪后趁材质准备时预取最近的一种守卫，不让守卫阻塞标题。预览其他人时才加载对应的 GLB。入场后异兽最多同时加载两种，靠近专属异兽时才请求它的模型。切换神域会释放旧章专属模型。构建清单从 `HERO_FILES`、`species` 和 `collectibleIds` 读取模型路径。制作稿、中间模型和备份不进游戏目录。

  The active hero loads first. While preparing that hero's materials the game streams the nearest guard type without blocking the title. Other heroes load on preview. In play, up to two enemy models load at once. Unique beasts stream on approach and their models are released when changing realms. The build draws its model list from `HERO_FILES`, `species` and `collectibleIds`. Drafts, intermediate models and backups stay outside the game.
- 海岛、楼阁、天气与战斗特效由本作代码生成。配乐《雨落青铜》和动作音效在本地合成，进入夔的战斗时鼓声加入。

  Game code generates the islands, pavilions, weather and combat effects. The original score *Rain on Bronze* and action cues are synthesized locally. Drums join the score during the Kui fight.
- 标题使用 [Ma Shan Zheng](https://github.com/googlefonts/mashanzheng) 的[字体子集](assets/title.ttf)，版权归 The Ma Shan Zheng Project Authors，按 [SIL Open Font License 1.1](assets/OFL.txt) 分发。

  The title uses a [subset](assets/title.ttf) of Ma Shan Zheng, copyright 2018 The Ma Shan Zheng Project Authors, distributed under the [SIL Open Font License 1.1](assets/OFL.txt).

### 角色资产复核 · Character asset review

1. 先查角色 ID、已接入的文件和任务回执。已有模型先在白鹭中隔离显示，再判断问题出在网格、贴图还是重复挂载。遇到任务超时，先用原任务 ID 核对结果。
2. 建模前逐张核对正、侧、背三视图。左右方向、头身比例和饰物位置应一致。背视图应明确显示发髻和后领，头发中不得出现正面五官。先预检参数，每个角色只提交一次。
3. 入库前单独查看前后灰模，再开贴图，复查跑动、转身与攻击。用 `node --test test/bundle.test.mjs test/origins.test.mjs test/creatures.test.mjs` 检查清单、头部几何、切换与卸载。新拓扑或图集布局须同步更新检测依据。

Check the character ID, existing models and task receipts before requesting new work. Inspect the model in isolation. Reconcile timeouts by task ID. Review the front, side and rear references for consistent anatomy, hair and accessories before submitting a single job. Inspect both untextured and textured views, then movement, turns and attacks. Keep the asset tests in sync with deliberate changes to topology and UV layout.

## 引擎能力对照表 · Engine capabilities

| 引擎入口 / API · Entry / API | 在本游戏中的用途 · Use in this game | 文件 · File |
|---|---|---|
| `waterPreset3D` · `createPlaneGeometry3D` | 流波海面按海岸预设细分，浅滩、浪尖和栈桥共用水深图。天瀑与泽国使用河流、湖泊参数。 · Coastal swell and wash share a depth chart. River and lake presets tune the floodplain and marsh. | [海面 / Sea](src/environment.mjs), [浪花 / Wash](src/land/weather.mjs), [水域 / Basins](src/land/frontier-light.mjs) |
| `createRockGeometry3D` · `createGrovePlan3D` | 拼合近岸岩柱，沿九章岩岸延续矿脉，按湿度分布芦苇和莎草。 · Batch split outcrops, carry mineral seams around the other nine coasts and place reeds by moisture. | [岩石 / Rock](src/land/volcanic-rock.mjs), [植被 / Plants](src/land/coastal-plants.mjs) |
| `sdfSweep` · `createSdfGeometry3D` (7.4) | 雷庭双列兽角沿弧线收尖，镜像面反转绕序后并入原有石雕，低画质沿用折线 · Tapered horns line the thunder court. Reversing the mirrored faces keeps the normals outward in the existing stone batch. Low quality keeps the angular silhouette. | `src/land/relics.mjs` |
| `game.text` · `shadow` (7.5) | 带投影的界面文字只排一次，计数器继续使用位图字 · Shadowed labels use one text object. Counters keep the bitmap font. | `src/ui/hud.mjs` |
| `play3dAttached` | 让 3D 世界与白鹭 2D 界面共用更新循环 · Run the world and 2D HUD together | `src/main.mjs` |
| `renderer.preparePrograms` | 按实际材质、蒙皮和阴影组合预备海岸、首战预警与流式角色 · Prepare the coast, combat warnings and streamed rigs with their actual material and shadow variants | [first-light](src/first-light.mjs), [creatures](src/actors/creatures.mjs) |
| `isSoftwareRendered3D` · `onFrameTiming` | 无硬件加速的桌面自动减轻 3D 负担，标题等待界面提交 · Lighten software-rendered desktops and reveal the title on a submitted HUD frame | [main](src/main.mjs) |
| `createWebGL2Renderer3D` | 高画质开启阴影、泛光和抗锯齿 · Render shadows, bloom and antialiasing at high quality | `src/main.mjs` |
| `createPerspectiveCamera3D` | 从海岸近景转入俯视追随镜头 · Move from the shore close-up to an elevated chase view | `src/main.mjs`, `src/camera.mjs` |
| `loadGltfFromUrl3D` | 按选角和接近距离加载模型 · Load rigs on hero selection and enemy approach | `src/main.mjs`, `src/actors/wuzu.mjs`, `src/actors/creatures.mjs` |
| `Geometry3D` | 按地块合并石阶、屋檐和岩壁 · Batch paving, roofs and cliffs by area | `src/land/batch.mjs` |
| `Attribute3D` | 同一材质下逐位相同的 UV、颜色或法线共享静态顶点缓冲 · Reuse static buffers for bit-identical UVs, colors and normals per material | `src/land/batch.mjs` |
| `createCustomShader3D` | 渲染月光、浪花、雨湿石板与封印 · Shade moonlight, surf, wet stone and seals | `src/land/weather.mjs` |
| `InstancedMesh3D` | 批量绘制预警、地面印记和电光 · Batch attack warnings, ground marks and lightning | `src/effects.mjs` |
| `Sprite` | 绘制选角、神域图、战斗界面和行囊 · Draw hero selection, realms, HUD and satchel | `src/ui/origins.mjs`, `src/ui/realms.mjs`, `src/ui/hud.mjs`, `src/ui/forge.mjs` |
| `game.browser.pointer.observe` | 独立追踪移动、攻击和双指缩放的触点 · Track simultaneous movement, combat and pinch contacts | `src/controls.mjs` |
| `browserSaveStorage` | 分角色保存本地进度 · Store each hero’s campaign separately | `src/main.mjs`, `src/origins.mjs`, `src/saves.mjs` |
| `createBrowserAudio` | 播放探索曲、神殿鼓声和命中音效 · Play exploration music, temple drums and hit cues | `src/audio/sound.mjs` |

## 已验证 · Verified

[启动分段测试](test/delivery.mjs)默认从本地进入首战。设 `SITE_DIR` 指向发布目录根，或设 `ENTRY_URL` 指向以 `/Shanhai/` 结尾的试玩网址。每次启动一个新浏览器，输出网站、章节、主角、共享引擎的资源计时和标题、首次操作的时点。`EDGE=1` 使用 Windows Edge，`DELAY_MS=180` 对每个请求附加相同延迟。丢包演练只在本地发布目录运行，分别用 `RETRY=once` 和 `RETRY=outage` 检查单次失败与点按重试。

[Startup probe](test/delivery.mjs) opens the local game by default. Set `SITE_DIR` to a staged site root or `ENTRY_URL` to a game URL ending in `/Shanhai/`. Each invocation starts a fresh browser and reports resource timing, title readiness and first input. Use `EDGE=1` for Windows Edge and `DELAY_MS=180` for a fixed per-request delay. On a local Pages build, `RETRY=once` drops one module request and `RETRY=outage` keeps it offline until the retry action.

7.7.0 首屏优化后，Windows Edge 在高、低画质下都完成首章并读回存档。延迟主角与守卫的测试分别覆盖标题与首战等待。[冷启动与画面对照](QUALITY.md)区分本地网页、独立取景和软件渲染。

After the startup changes, Windows Edge cleared and reloaded chapter one at both quality levels. Separate hero and guard delays exercised the title and combat gates. [Measurements](QUALITY.md) distinguish the local page, isolated scene and software rendering.

7.7.0 在 Windows Edge 验证首章战斗、通关读档及十章首领场景。塔檐、斗拱、门阙和灯笼继续使用[分区合批](src/land/pavilions.mjs)。[记录](QUALITY.md)单列首次绘制耗时与稳定帧间隔。

Windows Edge covered the first chapter, a save reload and ten boss views. [Pavilion details](src/land/pavilions.mjs) remain in the existing regional batches. [Measurements](QUALITY.md) separate first draw from steady frame intervals.

基于白鹭 7.2.6 的 main 提交 `8335e0d4`，342 项 Node 测试全部通过。Mac 版 Edge 使用 Metal 验证了首章战斗、击败夔、结算和重新读档。iPhone 15 Pro Max 的 Safari 已按默认触屏画质进入十条猎线的首战。

All 342 Node tests passed on Egret 7.2.6 main revision `8335e0d4`. Edge on macOS with Metal covered combat, defeating Kui, chapter completion and save reload. Safari on an iPhone 15 Pro Max entered the first fight of each of the ten hunt routes at default touch quality.

白鹭 7.2.5 版本的 333 项 Node 测试通过。Edge Metal 已验证首章流程、压缩包加载和故障回退。十章 41 个固定机位的绘制次数与三角形数均与前版一致，详见 [QUALITY.md](QUALITY.md)。本轮未测手机。

On Egret 7.2.5 all 333 Node tests passed. Edge Metal covered chapter one, compressed loading and fallback. Draw and triangle counts matched the previous build across 41 terrain views in ten chapters. This pass did not include a phone test.

### 前版真机记录 · Previous device tests

前版 330 项 Node 测试通过。iPhone 15 Pro Max 的 Edge 实测武卒、游侠新主线均为 1 级，游侠可换手、缩放后继续移动，加载后可边走边放技能。此前 Edge Metal 验证了十章主线、十条猎线、观景、加载失败后重试和离线读档。iPhone 15 Pro Max 在 Safari 跑通十章并完成青丘逐猎首战。手动操作与脚本输入的覆盖范围、帧时间和前版记录见 [QUALITY.md](QUALITY.md)。

The previous build passed all 330 Node tests. On an iPhone 15 Pro Max in Edge, both Vanguard and Ranger started at level 1. The Ranger could switch thumbs, move after zooming and cast while moving after an asset wait. Earlier Edge Metal tests covered ten chapters, ten hunt routes, scenic view, loading recovery and offline restores. Safari on an iPhone 15 Pro Max cleared all ten chapters and the first fight on the Qingqiu route. See [QUALITY.md](QUALITY.md) for scripted input, frame timings and earlier results.

### 早期版本记录 · Earlier builds

- 三章连续验收使用同一新档。Edge Metal 跑通三章全支路、改道、秘藏追踪、山海录、镜砂洗炼、取消拆解和确认后重载。iPhone 15 Pro Max 的 Safari 通过触摸换章与脚本战斗完成三章和图鉴，完成后关闭测试页、恢复屏幕方向。舆图追踪在该次真机测试后加入，已在桌面验证。

  Edge Metal cleared all three chapters in one profile, including cache tracking, realm changes, bestiary entries, rerolling, bulk salvage and reload. Safari on iPhone 15 Pro Max cleared all three with touch transitions and scripted combat, then opened the Bestiary. The test tab closed and orientation was restored. Cache tracking was added afterward and checked on desktop.
- Node.js 26.7.0 的测试全部通过，覆盖战斗、寻路、存档、四条通关路线以及模拟房间的会话处理。引擎副本的 `check` 检查通过。

  The Node.js 26.7.0 suite passed, covering combat, navigation, saves, four routes through the chapter and session handling with a mock room. The vendored engine's `check` passed.
- 无头 Edge 使用 Metal 完成 `node test/accept.mjs`。验收从标题进入战斗，检查舆图、窄屏和行囊，再由模拟输入走完三条支路、击败夔、开箱结算，并在重载后核对物品与通关记录。

  Headless Edge with Metal passed `node test/accept.mjs`. The run covered the title, combat, map, short viewport and satchel. Simulated inputs then cleared all three branches, defeated Kui and opened the final chest. A reload preserved the inventory and clear record.
- 打包版测试覆盖重选时双指同时按下、取消、确认、武卒四条路线的演武胜负和重试、退出与刷新后的主存档比对。标准手柄模拟覆盖加载失败退出、重试、绝技和暂停菜单。

  The bundled build passed simultaneous touch, cancel and confirm checks for retraining. All four Vanguard specializations cleared Kui. Tests also covered defeat, retry and save integrity on exit and reload. A simulated standard controller exercised failed loading, exit, retry, ultimate and pause.
- 还雷试炼已用触屏模拟验证闪避后的还雷键、遮挡轮廓、失败重试、武卒四条路线的金印、竖屏入口热区和主线存档隔离。iPhone 15 Pro Max 在横屏完成无双武圣试炼，又从竖屏进入试炼后转横屏，用镇岳神将取得金印。两次均关闭测试页并恢复竖屏。

  Emulated touch covered returning lightning, occlusion, retries, all four Vanguard seals, portrait sizing and save isolation. Safari on iPhone 15 Pro Max earned gold with Peerless Sage in landscape and Stone Marshal after rotating from portrait. Both sessions closed the test tab and restored portrait orientation.
- 在无头 Edge 中将主角、场景和特效合并渲染，检查横竖屏标题构图、中庭门楼遮挡及祭坛封印。

  Headless Edge rendered the hero, environment and effects together for visual checks of the wide and portrait title views, gate occlusion and altar seals.

- iPhone 15 Pro Max 的 Safari 已实测横屏、长按连击、雷震、闪避、舆图和单指缩放。触控开启行囊并花费 120 金升级龟甲璧。自动输入完成三条支路和决战，重载后通关次数、玉佩阶数、反击纪录和金币一致。另一轮自新档完成两次转职、洗髓重选和满级读档。演武已实测无双武圣与镇岳神将。真机并发双指尚未验证，详见 [QUALITY.md](QUALITY.md)。

  Safari on iPhone 15 Pro Max passed landscape controls and one-finger zoom. Scripted movement and action inputs cleared the three routes and Kui. A touch purchase refined Carapace for 120 gold. A second run exercised both promotions, retraining and a level 60 reload. The phone also ran trials as Peerless Sage and Stone Marshal. Reload preserved the clear count, jade rank, counter records and gold. Simultaneous two-finger input is pending on the device.

## 已知问题 · Known issues

- 7.5.0 独显复查 / Hardware follow-up — [**L1**](QUALITY.md)。

- 实机仍有可感知的卡顿。十章首领战短采样见 [QUALITY.md](QUALITY.md)，尚未确认长时间运行的稳定性。

  Mobile stutter remains under investigation. See [QUALITY.md](QUALITY.md) for short samples across all ten boss fights. Sustained performance is unverified.
- 需要支持 WebGL 2 的浏览器。低画质简化远景、关闭阴影贴图和后处理，保留角色骨骼软影。手机上的持续帧率、发热与内存占用需要单独实测。

  The game requires WebGL 2. Low quality simplifies distant scenery and disables shadow maps and post-processing while keeping joint-based soft shadows. Sustained mobile frame rate, heat and memory usage require device measurements.
- 浏览器拒绝持久存储时会提示进度只保留在本次会话。清除站点数据会丢失本地存档。

  If persistent storage is unavailable, a warning indicates session-only progress. Clearing site data removes the local save.

- 慢速网络下，预览角色可能需要等待。预览失败可以重新载入或返回原角色。若近身敌人的模型未就绪，战斗暂停，模型自动重试一次，仍失败可手动重试或退出。

  Hero previews may take time on slow connections. Retry a failed preview or return to your current hero. Combat pauses if a nearby enemy model is missing. After one automatic retry, retry manually or leave the encounter.

- 品质验收未达标 · Quality items failing（[QUALITY.md](QUALITY.md)，2026-12-12，无头 Chromium + SwiftShader · headless, software rendering）：F1 桌面帧时间 p95 ≤ 16.7 ms（p95 1616.6 ms over 7 frames）；L1 首屏 ≤ 3 s（10/5 Mbps、40 ms、CPU ×4）（3.4 s to the first playable screen, 3.0 MB）。

## 已解决 · Solved

- [网页打包](../tools/pages-modules.mjs)从已校验的章节入口找出首屏共用模块，在恢复机制就绪后分优先级加载。章节与主角仍优先下载。祭坛、宝箱的石座与发光印记沿用游戏内同一套材质，在[标题准备阶段](src/main.mjs)一起预热，避免首战靠近时同步链接。

  The [Pages build](../tools/pages-modules.mjs) discovers first-view imports from the verified chapter and prioritizes them after static recovery is ready. The chapter and selected hero retain their head start. The [opening scene](src/main.mjs) prepares the actual shrine and chest materials, avoiding a synchronous link on approach.

- 海岸浪花与海面共用连续坐标，桥侧和相邻岸段的接缝随潮起伏。远处石面削弱不足一像素的细碎反光。3D 场景前进但界面尚未提交时，加载页仍保持可见。桌面软件渲染自动使用轻量档并限制 3D 像素比，`?quality=high` 仍可指定完整效果。

  Foam and sea share continuous coordinates around bridges and adjoining shore sections. Distant stone filters subpixel grain. The loader stays visible until a HUD submission after text preparation. Software-rendered desktops default to lighter shading with a capped 3D pixel ratio. Use `?quality=high` to explicitly request full effects.

- 换章释放离场首领的模型、骨骼和纹理，仅保留通用小怪及当前章节所需的模型。取消后迟到的解码结果直接释放。旧档即使没有武备，已缔结的山海契也能生效。

  Changing chapters retires the previous guardians and disposes of late loads. Shared troops can stay in memory. Bound pacts also apply to older profiles without a gear rack.

- 新版神殿镜头按双方间距调整取景，放大时为夔的鬃毛和预警留出空间。多人同时受击只触发一次镜头冲击。

  The temple camera adapts to the gap between the combatants, keeping Kui’s mane and attacks visible. A single swing applies one camera impulse even when it hits a crowd.

- 快速点按可能落在两个逻辑步之间。会话层暂存单次动作，在下一个逻辑步消费一次，追帧时不会重复闪避。

  The session buffers taps between simulation steps and consumes them once, preventing duplicate dodges when catching up.
- 门楼曾挡住过门的主角。屋顶现在独立绘制，接近门槛时隐藏，门柱与灯笼仍保留。

  Gate roofs used to obscure the hero. A separate roof mesh hides near the threshold while pillars and lamps remain visible.

## 未完成 · Unfinished

- **联机预留接口与离线规则。** [一至四人难度、个人宝箱与重复领取保护](COOP.md)可独立测试。 正常游戏使用本地 `localSession`。可选 `bindEgs` 接受已加入的房间，按对局、代次和序号过滤旧快照，提供命令发送、重连和显式回执重试。尚未接入真实房间、战斗指令协议或服务端战斗结算。

  **Multiplayer interface and offline rules.** [Co-op scaling and personal rewards](COOP.md) can be tested offline. Normal play uses `localSession`. The optional `bindEgs` adapter takes a joined room, filters snapshots by match, epoch and sequence, and exposes command, reconnect and explicit receipt-retry methods. Live room integration, the combat command schema and server-authoritative combat are pending.

## 目录结构 · Layout

| 路径 · Path | 内容 · Contents |
|---|---|
| `index.html`, `style.css`, `src/main.mjs` | 页面、资源预载、启动与游戏循环 · Page, preloads, startup and game loop |
| `src/sim/` | 固定地图、战斗、奖励、琢玉与章节状态 · Fixed map, combat, rewards, jade upgrades and chapter state |
| `src/session.mjs`, `src/saves.mjs`, `src/origins.mjs` | 固定步长模拟、房间接口、旧档和分角色存档 · Fixed-step simulation, room adapter, legacy and per-hero saves |
| `src/controls.mjs`, `src/camera.mjs` | 键鼠、手柄、触点与镜头 · Keyboard, mouse, gamepad, touch and camera |
| `src/environment.mjs`, `src/land/` | 按镜头范围显示地块、栈道与灯光 · Camera-based visibility of terrain, paths and lights |
| `src/actors.mjs`, `src/actors/`, `src/effects.mjs` | 角色、异兽、骨骼动作与战斗特效 · Actors, creatures, skeletal animation and combat effects |
| `src/ui/`, `src/i18n.mjs`, `src/audio/` | 界面、双语文案与合成音频 · UI, bilingual text and synthesized audio |
| `bundle/`, `tools/` | 启动包、模型打包、转台与构建工具 · Launch bundle, GLB packing, turntable and build tools |
| `assets/`, `test/`, `vendor/` | 模型与字体、测试、引擎副本 · Model and font, tests and engine copy |

## 引擎副本 · Engine copy

本版采用白鹭引擎 7.7.0 正式版。This build uses the Egret 7.7.0 release.

副本来自 [Egret_rebuild 提交 · Egret_rebuild commit](https://github.com/cnedwin/Egret_rebuild/commit/8bf75d8048779bd53515ecd39a01f39942d65e81) `8bf75d8048779bd53515ecd39a01f39942d65e81`。引擎和第三方许可见 [vendor/SOURCE.md](vendor/SOURCE.md)。从引擎仓库执行下列命令，将目标路径换成本游戏目录。

See [vendor/SOURCE.md](vendor/SOURCE.md) for provenance and licences. Run the following in the engine checkout with the game directory as the destination.

```sh
node tools/vendor-game.mjs /path/to/PortedGamesEgret/Shanhai \
  @egret/engine @egret/engine/ui @egret/engine/ui/semantics @egret/engine/web/semantics \
  @egret/engine/kit @egret/engine/web/kit @egret/engine/web/game \
  @egret/engine/audio @egret/engine/web/audio @egret/engine/text @egret/engine/web/text \
  @egret/engine/world3d @egret/engine/webgl2/world3d @egret/engine/play \
  @egret/engine/web/gestures @egret/engine/input @egret/engine/input/gamepad @egret/engine/display
```

从案例仓库根目录运行 `node tools/engine-files.mjs record Shanhai` 登记共享快照。检查页面导入映射与 `vendor/importmap.json` 一致，再重建启动包。

From the gallery root, run `node tools/engine-files.mjs record Shanhai` to register the shared snapshot. Check the page against `vendor/importmap.json` and rebuild the launch bundle.

白鹭 7.2.6 源码中的 RSDK 示例适配器会逐文件验证 [指定版本的游戏源码和资源](https://github.com/cnedwin/PortedGamesEgret/tree/f35ed3d0a020043eade3468389523bcc8cb8e002/Shanhai)。复现该示例时请使用链接中的提交，详见[原生打包说明](https://github.com/cnedwin/Egret_rebuild/blob/v7.2.6/runtime-sdk/ios/README.zh-CN.md)。

The RSDK example in the Egret 7.2.6 source tree authenticates the game source and assets from the [pinned game revision](https://github.com/cnedwin/PortedGamesEgret/tree/f35ed3d0a020043eade3468389523bcc8cb8e002/Shanhai). Use that revision to reproduce the [native example](https://github.com/cnedwin/Egret_rebuild/blob/v7.2.6/runtime-sdk/ios/README.md).
