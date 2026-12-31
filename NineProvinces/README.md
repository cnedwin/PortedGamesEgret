# 九州烽烟 · Nine Provinces Ablaze

## 简介 · Introduction

九州烽烟是基于[新白鹭引擎 Egret Rebuild](https://github.com/cnedwin/Egret_rebuild)独立开发的游戏 Demo：一款东汉末年到三国归晋的即时制大战略游戏。天下是一整片 3D 的六角格山河——起伏的地形、江河湖海、成片的树林、用代码搭起的城池关隘渡口——从中平元年（184 年）黄巾起事开始，你执掌三十四路诸侯之一，在七十六座城、十一处关隘、三十四个渡口之间经营城池、招揽武将、研究科技、合纵连横。军团是一队队小兵和主将的名牌，沿着道路一天天行军；两军相遇或攻城时，仗就在天下图的那片格子上打：镜头飞过去，城墙上站着守军，冲车撞门，箭雨、火攻、战法大字和伤害数字都在地图上。六条演义（曹操、刘备、孙氏、董卓、袁绍和自由书写）各有剧情事件与抉择，一直走到太康元年（280 年）。

Nine Provinces Ablaze is a game demo made on its own on [Egret Rebuild](https://github.com/cnedwin/Egret_rebuild), the
new Egret engine: a real-time grand strategy game from the last years of the Han to the Jin. The realm is one 3D land
of hexes — rising ground, rivers, lakes and the sea, woods, and cities, passes and ferries built in code. It opens in
184 with the Yellow Turbans; you lead one of thirty-four lords among seventy-six cities, eleven passes and thirty-four
ferries, running cities, winning officers, studying inventions and making and breaking alliances. Armies are columns of
small soldiers under their commander's plate, marching day by day along the roads; when two meet, or a city is
stormed, the battle is fought on those very hexes of the map: the camera flies there, defenders stand on the walls,
rams batter the gate, and volleys, fire, tactics written large and the losses all show on the map. Six tales (Cao Cao,
Liu Bei, the Suns, Dong Zhuo, Yuan Shao, and one of your own) each have events and choices of their own, and the age
runs on to 280.

[在线试玩 · Play online](https://cnedwin.github.io/PortedGamesEgret/NineProvinces/)

## 这一局从哪开始 · A first campaign on Egret 7.7.0

1. **只想打仗**　从标题进入「夕照南皮」。选择我军，点「阅阵」收起军令与格线。左右切换各队，点「临阵」依次切到「近观」「全军」。从关羽开始向右两次，可沿车队近看冲车。返回或按 Esc 恢复原镜头，俯视则回到战场全景。阅阵期间战局冻结，返回后沿用原先的暂停状态和待发军令。
2. **想经营一方**　新征程里从年代、势力、规则三个入口定位。试试 184 年刘备，在平原看「治略」的逐月收支。秋收前可能先断粮，即使年末预算有余。点建议可以查账、看城或复核政令，需自行决定是否执行。
3. **让一城的选择改变下一季**　点「四时市集」查本地乡愿，每季全势力只能立一券。签约立即付款，城门外会出现商队。交割要等 30 天，失城会毁约，被围可能只交一半。足额满足乡愿，下一季可从相邻城请匠，与本城工程并行。详见[数值、对照组与复跑说明](BALANCE.md)。
4. **沿途看城**　从天下图或城面板打开「巡城」，点编号直达任一城。在「城郭」「近景」「山河」「街巷」之间切换，搭配夕照、晴昼和暮蓝。市集会随围城与商约改变。返回会恢复原选中对象、位置和缩放，只有「入城」会切换至新地点。城景按地域与地标创作，不作考古复原。

Start with **Nanpi at sunset** for a standalone siege. Inspect suspends combat. Cycle through your companies and tap Ranks for Detail and Group views. From Guan Yu, advance twice to inspect the vehicle and its escort. Back or Esc restores the command camera, and Wide reframes the field. For a longer game, try Liu Bei in 184. Read the council's month-by-month accounts before spending the treasury. A single charter per season can cover grain sales, purchases or relief. Payment is immediate, delivery takes 30 days, and a siege or a lost city can spoil the bargain. Meet local demand to invite a neighboring guild next season. Open the city tour and use its number to visit any of 76 cities without advancing the campaign. Cycle from City through Close and Land to Street. A siege closes the market. Only Enter changes the map destination.

## 美术与声音 · Art and sound

- 巡城「街巷」会根据南门地形选取视线。石路从门槛顺坡铺开，临崖路段有石砌挡墙与护栏。推车在货摊前减速，车轮沿路面转动。砖墙、瓦垄、木梁按地域着色，当前城市近景才绘制摊位、行人、推车、灯火与炊烟。切换到山河或离开巡城会释放街市近景。
- 「夕照南皮」中，关羽和黄忠有独立面部、盔饰与衣甲。近观时，镜头附近的护卫按阵位换用三种面貌。四名随车护卫的步幅、重心与衣摆各有差别。冲车两侧悬挂绣有日轮和云纹的褶帘。冲车、井阑与投石车共用旧木、铁、皮革与织物纹理。冲车的轮子随行进转动，车队扬尘、门楼烟火与交战反馈跟随战场事件。阅阵、暂停与减少动态效果保留相应的静止画面。
- 远天和开篇使用插画。地形、军阵、车队与城楼均由实时三维场景绘制，阅阵不改变战局、指令或战果。

- 566 位预设武将的头像和档案立绘统一使用日韩二次元线稿与块面上色。63 位拥有专属绘制，包含 34 路初始势力的主公。其余武将按身份、阵营和个人特征，从 24 套角色原型制作差异化版本。头像与立绘分别按需要加载。
- 天下随游戏日历换季。林冠、芦苇、水面、城池木构、关隘和军队装备由原生 World3D 绘制。鸟群与沿河航行的帆船属于环境演出。「减少动态效果」会冻结环境运动。
- 标题、天下图、战斗分别使用原创配乐。设置中可以独立调整配乐和音效音量，也可以分别静音。
- 战场点选部队后可看部署位置、攻击范围和战法落点。兵刃、箭雨、冲击、火攻和辅助战法各有演出，并跟随实际战斗事件。
- 地图拉远时保留城郭轮廓和陆路骨架，降低林木、城池和水面的细节密度。拉近可以看见门楼、街巷、河岸和桥。148 条陆路依据行军拓扑铺设，水路和海路用各自的表现。
- 四川盆地、华北平原、青藏高原东缘和西北荒漠有各自的地表色谱、田纹和坡面细节，拉远时可见地貌名。长安与洛阳拥有各自的宫城轮廓，重要港城有江防、船坞、仓市或帆船。武威和敦煌路旁设有烽燧，成都河岸有木堰。
- 点顶栏「疆域」可显示或隐藏势力底色和边界，城池易手后同步更新。小地图与大地图使用同一份疆域分区。

- All 566 preset officers have matching avatars and dossier art with Japanese and Korean anime-inspired linework and cel shading. Dedicated illustrations cover 63 officers, including all 34 original starting rulers. The others draw on 24 archetypes, with treatments based on role, camp and traits. Avatars and larger figures load on demand.
- The calendar changes the seasons. Native World3D draws the tree canopy, reeds, water, city buildings, passes and military equipment. Flocks and river sailboats are ambient details and stop moving when reduced motion is enabled.
- The title, realm and battlefield have separate original scores. Music and effects have independent volume and mute controls.
- Select a unit to see deployment hexes, attack reach and tactic targets. Melee, volleys, charges, fire and support effects follow actual battle events.
- The distant view simplifies city walls, trees and water while retaining the route network. Zoom in for gatehouses, streets, banks and bridges. The 148 roads follow land links in the marching network, with distinct treatment for water routes.
- Basin farmland, the North China Plain, the plateau and the northwestern desert use distinct palettes and surface patterns. The two capitals and major ports have their own silhouettes. Use **Domains** on the top bar to reveal political colours and borders.

## 玩法与操作 · How to play

新局选中城池即可看到首月引导。依次查看营建报价、自己决定是否投资、继续推演，完工后再看政令。可跳过，在战役设置中点「重看城务引导」会暂停并回到本城。自动画质下，暂停且镜头停稳后会在像素预算内提高地图清晰度，可在设置关闭。手动画质和固定画布尺寸的移动 Apple WebKit 保持原设置。

The city panel guides new players through a works quote, time controls and orders. You choose whether to invest. Skip or revisit the guide via Settings. Automatic quality can sharpen a settled paused map within a pixel budget. Turn this off in Settings. Explicit presets and fixed-size Apple WebKit canvases are unchanged.

从「新的征程」选择年代、势力和规则。184 年可选原有六条演义。190 年关东讨董、200 年官渡风云、208 年赤壁前夜和 219 年汉中争雄使用各自的城属、君主、人才、盟约和开局属性，从该时点开始自由推演。年代背景参考《三国志》，城池边界和部分人才归属按游戏地图归纳。 [武帝纪](https://zh.wikisource.org/wiki/三國志/卷01) · [关羽传所在卷](https://zh.wikisource.org/wiki/三國志/卷36)

Choose a starting year, faction and rules under New campaign. The six tales begin in 184. The 190, 200, 208 and 219 starts supply their own territories, rulers, rosters, pacts and opening abilities. Each later start plays forward as a free campaign. The strategic snapshots adapt the historical record to the game map.

- **登录新武将**在首页登记姓名、出场年龄、形象、五项能力和初始身份。每局单独勾选本局的人物，已有存档保留当时的人物副本。 · **Register officers** on the title screen, then check whom to include in each new game. Each campaign keeps its own copies.
- **自建势力**在「新的征程」里选择起家城，请一位已登录或符合该年代条件的史实武将担任主公，最多带三位同伴。200 年和 219 年的史实开局没有空城，自建势力模式会标明可选的架空据点。 · **Found a faction** under New campaign. Choose a base, appoint a registered or eligible historical officer as ruler, and bring up to three companions. The 200 and 219 starts label alternate-history sites because their historical maps start fully occupied.
- **演武沙盘**在首页打开。可直接挑战鹤翼拒骑、林丘破阵、破关夺营、江上火攻，也可为双方各配置 1–4 支部队。战桌显示阵形、地形与进攻路线，指挥时可暂停、步进，并在确认前预览战法范围。 · Open **Battle sandbox** on the title screen for four ready-made encounters or a custom battle with up to four units per side. Read formations, terrain and orders on the battle board, pause or single-step the fight, and preview a tactic's area before committing.
- 亲自指挥或在战前主动委任后，可从结算进入战斗详报和回放。回放读取本场实际快照、军令和事件，支持拖动时间轴和变速。本场回放在结果页退出后结束。 · Commanded battles and explicit delegation offer a report and replay on the results screen. The current battle uses recorded states, orders, and events, with a seek bar and playback speeds.
- 战役顶栏提供暂停和五档速度。 · The campaign clock can be paused or set to one of five speeds.

- **天下**：3D 的六角格山河，格宽约三个地图单位，地形、江河、湖泊、海岸、山脉、高原、沙漠、草原和树林都由同一套地理数据算出。七十六城有城墙、角楼、城门楼、街巷民居和官署大殿，关隘是横在路上的关墙，渡口有码头和船；城头的旗帜和名牌按城主着色，被围的城名牌泛红。军团是一队小兵加主将的圆形头像牌，沿道路行军。右上角的小地图显示各家疆域和镜头所见，点一下飞过去。 · **The realm**: a 3D land of hexes about three map units across, its ground, rivers, lakes, coast, ranges, plateau, desert, steppe and woods all worked out from one set of geographic data. The seventy-six cities have walls, corner towers, gate towers, streets of houses and a hall of office; passes are walls across the road, and ferries have piers and boats; banners and name plates take the holder's colour, and a besieged city's plate glows red. Armies are columns of soldiers under a round plate with the commander's face, marching along the roads. The minimap at the top right shows each power's land and what the camera sees; tap it to fly there.
- **内政**：每城有人口、民心、治安、守军和训练，四项营建（农田、市场、城墙、官署）各有上限。每月一号结算钱粮，八月秋收；税率轻重影响民心。征兵每月以人口的二十分之一为限，会降低民心和训练。太守由政治和统率最高的武将担任，影响营建、产出与征兵。 · **Running the realm**: each city has people, support, order, a garrison and its training, and four works (fields, markets, walls, offices) up to their limits. Coin and grain come in on the first of each month, with the harvest in the eighth; taxes trade coin for support. Conscription is limited to a twentieth of the people each month and lowers support and training. The best administrator posted there governs, and raises works, income and recruits.
- **武将**：五百六十六位史实人物（统率、武力、智力、政治、魅力，以及由能力和特性算出的第六项"机动"和步、骑、弓、械、水五个兵种的适性 S 到 C；二百一十三种特性，一百三十二个专属战法，一百零八件宝物），按史实年份成年登场、按寿命谢世；每年还有新人出仕或在野。派武将寻访本城的在野人才和宝物，登用在野、俘虏或敌将，颁布招贤令吸引附近的人才。 · **Officers**: five hundred and sixty-six figures of history (command, war, intellect, politics and charm, with a sixth, mobility, and an aptitude from S to C for each of foot, horse, bows, engines and ships, both worked out from the abilities and traits; two hundred and thirteen traits; one hundred and thirty-two signature tactics; one hundred and eight treasures), coming of age in their own years and dying in theirs; each year new men take service or wait unattached. Send officers to search a city for talent and treasures, persuade the unattached, captives and enemy officers, and issue the order for talent to draw in those nearby.
- **出征**：选主将和最多两名副将、兵力、二十六种兵种（枪、戟、刀盾、弓、弩、骑、器械、水军，以及虎豹骑、白马义从、陷阵营、藤甲兵、象兵等专属兵种）和八种阵型，再在地图上点目的地。敌城会被围攻，守军断粮后每天减员；军粮随军，在己方城池补给。 · **War**: choose a commander and up to two deputies, the troops, one of twenty-six kinds (spears, halberds, shields, bows, crossbows, horse, engines, ships, and corps of their own such as the Tiger and Leopard Riders, the White Horse Volunteers, the Formation Breakers, rattan armour and war elephants) and one of eight formations, then tap the destination on the map. Enemy places are besieged, and a garrison cut off loses men each day; an army carries its grain and takes on more in friendly places.
- **战场**：就是天下图上那一片二十二乘十四的六角格，每格的地形取自地图——平原、草地、树林、山地、浅滩（道路过河处是渡口）、江面、沼泽，城的格子就是城墙、城门和城内，城门开在朝向来敌的一面。枪克骑、骑克弓、弓克戟、戟克枪；攻城要撞开城门或占据本营，守方坚持到日落即胜。怒气满时放战法——直线、周围一圈或两圈、自身或身边友军；火计会点燃树林和战船，顺风蔓延。乌巢夜袭与赤壁火攻是两场特别的战斗。 · **The field**: that stretch of twenty-two by fourteen hexes of the map itself, each hex the ground the map has there — plain, grass, woods, hills, shallows (a ford where a road meets a river), open water, marsh — and the city's hexes its walls, gate and town, the gate on the side facing the enemy. Spears beat horse, horse beats bows, bows beat halberds, halberds beat spears; a siege is won by breaking the gate or holding the keep, and the defenders win by lasting till sunset. With full rage a general unleashes a tactic — along a line, round the target in one ring or two, on himself or on allies near him; fire sets woods and ships alight and spreads with the wind. The night raid on Wuchao and the fire at the Red Cliffs are battles of their own.
- **科技**：三十三项，分根基、霸道、王道三路，五层，画成一棵树：圆章、名称、效果、进度条，连线从前置指向后续；第四、五层两条路线互相排斥。 · **Inventions**: thirty-three in three ways (foundations, dominance, benevolence) and five tiers, drawn as a tree — a medallion, the name, its effect and a bar of progress, lines from each to what it opens; the fourth and fifth tiers of the two ways shut each other out.
- **外交**：好感、赠礼、同盟（两年）、停战（一年）、毁约、劝降、请盟友出兵；电脑君主也会结盟、遣使，并联手对付独大的一方。 · **Diplomacy**: regard, gifts, alliances (two years), truces (a year), breaking them, demanding submission and asking an ally to march; the computer's lords make alliances, send envoys and turn together on any power grown too great.
- **演义**：四十一个事件，二十三个由你抉择（十常侍、董卓入京、讨董联军、迁都、连环计、桃园结义、三顾茅庐、官渡、赤壁、白衣渡江……）；记录里有本条演义的演义树，已发生的点亮，错过的划掉，未到的灰着；名士来投时（荀彧、三顾茅庐）大幅画像旁列出他的六维与适性。结局有一统天下、鼎足一方、存续至终和败亡。 · **The tale**: forty-one events, twenty-three of them yours to decide (the Ten Attendants, Dong Zhuo in the capital, the coalition, the move to Chang'an, the chain stratagem, the peach garden, the thrice-visited cottage, Guandu, the Red Cliffs, the crossing in white…); the chronicle holds the tree of your tale, what has happened lit, what was missed struck through, what is to come in grey; when a great man comes over (Xun Yu, the thrice-visited cottage) his portrait stands large beside his abilities and aptitudes. The endings are the realm united, one leg of the tripod, enduring to the end, and the fall.

| | 键盘 · Keyboard | 鼠标与触屏 · Mouse and touch |
|---|---|---|
| 平移镜头 · Pan the camera | 方向键 / WASD · arrows / WASD | 拖动，或点小地图 · drag, or tap the minimap |
| 缩放（拉近时镜头放低） · Zoom (the camera lowers as it nears) | + / - | 滚轮、双指 · wheel, two fingers |
| 暂停、速度 · Pause, speed | 空格，1–5（战场上 1–3） · Space, 1–5 (1–3 on the field) | 顶栏按钮 · the top bar |
| 选城、军团、部队 · Choose a place, army or unit | Tab，Enter | 点按 · tap |
| 回到上次选中的己方城镇或都城 · Return to your last selected city or capital | H | 顶栏「归城」 · Return in the top bar |
| 行军目的地、部队移动或进攻 · March, move or attack | — | 选中后点地图或格子 · tap the map or a hex after choosing |
| 关对话框、取消 · Close, cancel | Esc | 「关闭」· Close |

设置里可以关音效、关配乐、减弱动画（系统设置了「减少动态效果」时自动减弱，标题页的镜头也不再漂移）和切换语言；地址加 `?quality=low|medium|high` 可指定画质（默认按设备自动选：软件渲染和触屏为低，内存小的为中）。三个存档位加一个每月自动存档，也能导出成文件再导入。 · The settings turn off the sound or the music, reduce motion (reduced already when the system asks, and then the title's camera holds still) and switch the language; `?quality=low|medium|high` in the address sets the picture quality (chosen by the device otherwise: low for software rendering and touch, medium for little memory). There are three slots and a monthly autosave, and a game can be exported to a file and imported again.

## 数值与节奏 · Numbers and pace

五个年代的开局推演、推荐自建起点与复跑方法见 [BALANCE.md](BALANCE.md)。 · See [BALANCE.md](BALANCE.md) for opening simulations, suggested starting towns and how to reproduce them.

规则全在 `src/sim/`（不碰页面和引擎，可在 Node 里跑；天下的地形 `land.mjs` 和六角格 `hexgrid.mjs` 也在这里，所以战斗和画面看的是同一片地），数据在 `src/data/`。`node tools/balance.mjs [种子] [演义]` 让三十四路诸侯全由电脑执掌，从 184 年推到 280 年，每十年记一笔。玩家参与的战斗打在天下图的格子上；电脑之间、看不见的战斗用按地点山水生成的战场，采用本版战斗规则。下表是种子 7、曹魏演义的一次推演：

The rules live in `src/sim/` (free of the page and the engine, so they run in Node; the land of `land.mjs` and the hexes
of `hexgrid.mjs` are there too, so battles and the picture read the same ground), the data in `src/data/`.
`node tools/balance.mjs [seed] [tale]` puts all thirty-four lords in the computer's hands and runs from 184 to 280,
with a line every ten years. Battles of the player are fought on the hexes of the realm; the computer's among
themselves, unseen, on ground made from the place's lie of the land, with the current combat rules. One run, seed 7,
Cao Cao's tale:

| 年 · Year | 势力 · Powers | 最大的三家（城） · The three greatest (cities) | 史实事件 · Events |
| --- | --- | --- | --- |
| 184 | 34 | 汉室 3、刘焉 3、刘表 3 | — |
| 190 | 17 | 董卓 17、刘焉 9、黑山军 7 | turbansFall, eunuchs, dongEnters, lvbuTurns, c_chenliu, coalition |
| 200 | 11 | 吕布 19、袁绍 15、刘焉 11 | moveCapital, chain, c_qingzhou |
| 210 | 9 | 吕布 24、袁绍 10、士燮 10 | — |
| 220 | 9 | 吕布 23、曹操 12、刘虞 10 | — |
| 230 | 9 | 吕布 19、刘虞 12、袁绍 11 | — |
| 240 | 9 | 吕布 16、袁绍 14、刘虞 11 | — |
| 250 | 9 | 吕布 16、袁绍 14、刘虞 11 | — |
| 260 | 9 | 吕布 17、刘虞 15、曹操 11 | — |
| 270 | 9 | 吕布 19、刘虞 10、士燮 10 | — |
| 280 | 9 | 吕布 19、刘虞 14、士燮 10 | — |
tally {"siegeWon":580,"ratio":12790.834146808944,"taken":692,"takenNeutral":55,"fieldWon":394,"fieldLost":556,"siegeLost":1056}

开局各城钱粮按势力大小给，电脑在难度「难」时多三成。电脑在开局前三百天（易 540 天、难 120 天）不打玩家；在史实演义里，汉室、丁原、董卓等要在剧情里出场的势力在各自的事件之前不被电脑吞并。百年推演一天约 2 毫秒（Node）。 · Each power starts with coin and grain by its size, and the computer's with a third more on hard. The computer leaves the player be for the first three hundred days (540 on easy, 120 on hard); in the tales of history the powers the story needs — the court, Ding Yuan, Dong Zhuo and others — are not swallowed by the computer before their events. A century takes about 2 ms a day in Node.

## 引擎能力对照表 · Engine capabilities

| 引擎入口 / API · Entry / API | 在本游戏中的用途 · Use in this game | 文件 · File |
|---|---|---|
| `createSurfaceMaterial3D` · `space: 'object'` (7.4) | 旗面织纹跟随各城旗帜的朝向，低画质保留原来的彩绘褶皱 · Each city standard carries its own weave as it turns. Low quality keeps the painted folds. | `src/view3d/cities.mjs` |
| `game.text` · `stroke`, `shadow` (7.5) | 战斗飘字以同一标签绘制描边和投影，复用时同步换字 · A single pooled battle label draws its outline and shadow together. | `src/view3d/native-battle-markers.mjs` |
| `play3dAttached`, `createWebGL2Renderer3D`, `createDynamicResolution3D` | 原有 World3D 场景与原生 Play 界面共用一个引擎时钟；保留画质档、WebGL2 与可选 WebGPU、动态分辨率 · native Play and the configured World3D renderer share one engine clock; graphics quality, optional WebGPU and dynamic resolution remain available | `src/view3d/native-host.mjs`, `src/view3d/native-renderer.mjs`, `src/view3d/stage.mjs` |
| `play3dAttached({ webgl2PageBatching: 'single-page' })` | 附着式原生 UI 在启动时仅准备单页程序，保留同一图像/文字密度与语义、按需绘制、游戏时钟 · attached native UI prepares single-page WebGL2 programs without changing image/text density, semantics, on-demand rendering or the clock | `src/view3d/native-host.mjs` |
| `Geometry3D` / `Attribute3D` / `Mesh3D` | 相同道路、桥和河流原三角形按空间组织，使用引擎原生视锥裁剪而不简化网格 · spatial batches of the same road, bridge and river triangles use native frustum culling without simplifying the mesh | `src/view3d/static-triangle-batches.mjs`, `src/view3d/routes.mjs`, `src/view3d/water.mjs` |
| `createNativeScreenMarkers3D`, `update(resolve, { deferredPlacement: true })` | 跟随天下图的原生可点击名牌；先计算安全区和遮挡，最终位置只提交一次，静止名牌保留 UI，不改变真实命中 · native interactive realm markers resolve safe and overlapping placements before committing final transforms once; retained UI and real hit testing | `src/view3d/native-map-markers.mjs`, `test/realm-retention-accept.mjs` |
| `game.show`, `fit: 'expand'`, `portrait`, `tablet`, `tabletPortrait`, `uiScale` | 原生标题、开局、武将注册、设置、存档、顶栏、城池/军团详情和 18 类业务对话框；随安全区与设备形态重排 · native title, setup, officer registration, settings, saves, top bar, city/army sheets and 18 business-dialog types, rearranged with safe-area and device form | `src/ui/native-title.mjs`, `src/ui/native-dialogs.mjs`, `src/ui/native-topbar.mjs`, `src/ui/native-realm-hud.mjs` |
| `createUiScreenStack`, `createUiSemantics`, `createBrowserSemantics`, `createUiTester` | 页面和原生模态的统一顺序、具名焦点、读屏投影和验收 · named native screens, modal order, focus, accessibility projection and acceptance | `src/view3d/native-host.mjs`, `src/ui/native-title.mjs`, `src/ui/native-dialogs.mjs`, `test/accept.mjs` |
| `view.edit`, `game.select`, `createRangeControl`, `createCanvasParagraphProvider` | 中文及英文名称的原生编辑、武将检索、选项、音量/兵力/调拨数量拖动和长说明 · native Chinese/English editing, officer search, pickers, volume/troop/transfer range controls and wrapped labels | `src/ui/native-title.mjs`, `src/ui/native-dialogs.mjs`, `src/view3d/native-host.mjs` |
| `createTextTable`、`game.select` | 引擎正式文字表保留中英文、占位符、原语言优先级；原生可聚焦的列表选择目的地复用既有游戏地图输入 · native text table preserves authored translations, placeholders and existing language priority; focusable destination list reuses existing game map input | `src/i18n.mjs`, `src/ui/native-realm-destination.mjs` |
| `Graphics`, `game.sprite`, `createActionControl`, `registerScreenOccluder`, `game.browser.loadTexture` | 科技与演义关系线保留可聚焦节点；城关津与军团的原生可点选名牌、头像纹理复用及 HUD 遮挡登记 · connected and focusable invention/tale nodes, interactive native map plates and portrait reuse with HUD occlusion registration | `src/ui/native-campaign-builders.mjs`, `src/ui/native-map-plates.mjs`, `src/view3d/native-map-markers.mjs` |
| `game.confirm`, `game.badges`, `game.hints` | 不可逆操作的原生确认、收件及武将/治理通知计数、靠近安全区的操作指引；原有业务操作和确认结果保持不变 · native action confirmation, campaign notification counts and contextual hints without changing the existing business commands or outcomes | `src/main.mjs`, `src/ui/native-topbar.mjs` |
| `createGestures`, `game.gestures`, `game.browser.textureFromCanvas` | 原生地图拖动、双指缩放、射线点选，小地图纹理与 Graphics 标记 · native map panning, pinch and raycast picking; minimap texture and Graphics marks | `src/view3d/realm.mjs`, `src/ui/native-minimap.mjs` |
| `game.loading`, `pickBrowserTextFile`, `downloadBrowserTextFile` | 载入进度、原生重试、存档文件导入和导出 · native loading/retry and save file exchange | `src/main.mjs` |
| `createTerrainStream3D` + `createHeightField3D` | 64 单位地形块按镜头远近流式加载；Worker 接入每次请求的原生取消信号、逐瓦片地形选项工厂与确定性采样；远处地块降低细节 · streamed 64-unit terrain, native per-request cancellation and per-tile options, deterministic worker sampling and distance LOD | `src/view3d/terrain.mjs`, `src/view3d/terrain-sampler.mjs` |
| `createCustomShader3D`（片元钩子） | 地面：像素级的草土细纹、六角格细线（按像素大小淡出）、鼠标所指与选中的格子、战场以外变暗；屋顶：瓦垄与瓦行 · the ground: grass and earth grain per pixel, the thin hex lines (fading with the pixel size), the hex under the pointer and the chosen hex, the land outside a battlefield dimmed; roofs: rows and courses of tiles | `src/view3d/terrain.mjs`, `src/view3d/cities.mjs` |
| `createWater3D`、`createWaterMaterial3D` | 有浪、折射、岸边泡沫的海；江河是顺着河道铺的水带，水位从源头到入海逐段降低；湖面 · the sea with waves, refraction and foam at the shore; rivers as ribbons along their beds, falling from source to mouth; lakes | `src/view3d/water.mjs` |
| `createGeometryBuilder3D` + 基本体 | 七十六座城（城墙、垛口、角楼、城门楼、重檐大殿、街巷民居）、关隘、渡口、树木、九种兵模（步卒、刀盾、弓弩、骑兵、弓骑、冲车、器械、战船、帅旗）全用代码搭成 · seventy-six cities (walls, battlements, corner towers, gate towers, a double-eaved hall, streets of houses), passes, ferries, trees and nine kinds of soldier (foot, shield, bow, horse, mounted bow, ram, engine, ship, standard) all built in code | `src/view3d/cities.mjs`, `src/view3d/troops.mjs`, `src/view3d/flora.mjs` |
| `createSurfaceMaterial3D({ surface: 'brick' })` | 城墙与城楼的砖面，按世界坐标画在像素上，不用贴图 · the brick face of walls and towers, drawn per pixel from the world position with no texture | `src/view3d/cities.mjs` |
| `InstancedMesh3D` + 每实例颜色 | 每块地的树林（软件 WebGL2 原生空间分批及精确保留，硬件原批次）；所有兵模每帧重排（行军起伏、交战前冲、溃逃四散），战袍和旗按势力着色；城头旗帜易主换色；箭雨 · the woods of each tile (software WebGL2 spatial groups and exact native culling retention, original hardware batches); every soldier laid out each frame (bobbing on the march, lunging in melee, scattering in a rout), coats and flags dyed by power; banners on the walls change colour with the holder; arrows in flight | `src/view3d/flora.mjs`, `src/view3d/troops.mjs`, `src/view3d/cities.mjs`, `src/view3d/battle3d.mjs` |
| `createNativeScreenMarkers3D`, `projectFrame`, `hitTest` | 天下图与战场名牌使用同一附着式 Play 的原生 3D 投影、真实命中、语义动作和完整安全区；保留优先级、遮挡避让、资源池以及军令逻辑 · native projection, actual hit testing, semantics and safe placement in the attached Play host, with retained priorities, occlusion, pools and original orders | `src/view3d/native-map-markers.mjs`, `src/ui/native-map-plates.mjs`, `src/view3d/native-battle-markers.mjs` |
| `game.browser.textureFromStaticGraphics` | 演武、配置缩略图及回放将脱离舞台的原生静态 Graphics 组烘为纹理；绘制范围、取消、像素预算和租约生命周期明确，部队与事件仍动态绘制 · native detached-Graphics texture baking for the sandbox, previews and replay with bounded dimensions, cancellation and explicit leases; units and events remain dynamic | `src/ui/native-board-art.mjs`, `src/ui/native-lab-board.mjs` |
| `game.show`, `createRangeControl`, `Graphics`, `Bitmap` 与原生输入 · native input | 布阵与战斗指挥、独立演武、战果、战报和逐帧回放界面；静态棋盘纹理只离屏绘制，实际舞台由白鹭显示对象组成 · deployment/commands, independent sandbox, outcomes, reports and replay; static board art rasterizes offscreen, while visible board and controls are native Egret display objects | `src/ui/native-battle-hud.mjs`, `src/ui/native-sandbox-battle-view.mjs`, `src/ui/native-battle-replay.mjs`, `src/ui/native-board-art.mjs` |
| `Raycaster3D.setFromCamera` | 屏幕上的点换成地上的点：拖动平移、朝指针缩放、点城、点军团、点战场格子 · a point of the screen to a point of the ground: dragging, zooming toward the pointer, tapping places, armies and hexes | `src/view3d/stage.mjs`, `src/view3d/realm.mjs` |
| `createParticleEmitter3D` | 战场上着火的格子冒火冒烟，战法和城门被破时迸火星与尘土 · fire and smoke on burning hexes, sparks and dust when a tactic is unleashed or the gate breaks | `src/view3d/battle3d.mjs` |
| `createFatLine3D`、`createRingGeometry3D` | 选目的地时贴地的行军路线；选中的城、军团和部队脚下的光环 · the march line on the ground while choosing a destination; the ring under the chosen place, army or unit | `src/view3d/realm.mjs`, `src/view3d/battle3d.mjs` |
| 半球光、平行光（级联阴影）、渐变天空、线性雾、后期 · hemisphere and directional light (cascaded shadows), gradient sky, linear fog, post | 日光随镜头移动让阴影罩住所见；雾随拉远而推远 · the sun follows the view so its shadows cover what is seen; the haze moves out as the camera draws back | `src/view3d/stage.mjs` |
| `createBrowserAudio` + 混音器（`@egret/engine/web/audio`） | 音效和配乐两条总线，三首场景配乐按需解码并交叉淡入淡出 · separate effects and music buses, three on-demand scores with crossfades | `src/audio/sound.mjs` |
| `encodeWav`（`@egret/engine/kit`） | 19 类短音效由代码合成，多种命中声带变体 · 19 synthesized cue types, with variations for repeated impacts | `src/audio/synthesis.mjs` |
| `createSaveStore` + `browserSaveStorage`（`@egret/engine/kit`、`web/kit`） | 设置一处、三个存档位和自动存档各一处：有版本号，坏档另放一边，浏览器拒绝写入时提示 · settings in one place, three slots and the autosave each in their own: versioned, a broken save set aside, a refusing browser told | `src/saves.mjs`, `src/main.mjs` |

城市远近景用同一份城郭尺寸。巡城相机根据视场角、屏幕宽高比与雾面边界确定地形流范围。兵种、城郭与商队沿用白鹭 World3D 网格、静态合批与实例化。开篇插画、题字与阅阵远天是用内置图像生成工具制作的原创图稿，分别在 `assets/banner.webp`、`gold.webp` 和 `horizon.webp`。完整插画加载后暂停其后方的天下图绘制，离开时恢复。载图失败仍会显示洛阳。阅阵的远天由相机下的单张深度测试网格绘制，城楼、军阵、田垄和车辙为实时 3D，按钮、纹样和战斗面板均为原生 UI。使用 `node tools/launch-bundle/build.mjs` 构建，`--check` 检查发布图与源码是否匹配。试玩默认使用发布包，开发时用 `?raw=1`。

City vistas bound the terrain stream by their field of view, aspect and fog plane. Troops, buildings and caravans use World3D. The key art, calligraphy and distant Nanpi sky are original AI-generated illustrations in `assets`. The painted menu suspends the covered map after loading. It restores the scene on exit and falls back to Luoyang on a failed image request. The sky is a depth-tested backdrop behind real-time 3D troops and buildings. Ornaments and command panels use native Play UI. Build with `node tools/launch-bundle/build.mjs` and pass `--check` to verify the shipped chunks.

## 已验证 · Verified

- 冷启动与天下图提交专项：同候选独显 A/B，原生单页程序准备 1777/1910→356/362 ms，标题就绪 4551/4729→3088/3183 ms，实际首次点击未出现秒级等待。50 ms 固定响应延迟的本地对照，内容哈希 ESM 请求 455→25，标题 9.48/9.45→4.77/4.73 s；实体 Fold7 无人工节流同条件四轮标题平均 1629→1388 ms（-14.8%）。软件固定洛阳 435×272 同分辨率，实际提交三角形 85408→34534（-59.6%），颜色 pass GPU 中位耗时小幅减少，整帧 P95 未稳定提速，仍未达 F1。 / Matched candidate trials isolate native single-page preparation and content-addressed delivery. The local 50 ms per-response test is not an actual CDN measurement; real Fold7 local A/B reduces mean title readiness by 14.8%. Same-size software rendering submits 59.6% fewer triangles; the native color-pass median improves modestly, not the whole-frame P95. See [QUALITY.md](QUALITY.md) for exact measurements, baselines and limitations.
- 暂停天下图原生名牌延后定位专项：同候选原生即时/延后模式四轮，435×272、同一可见地名和精确相同最终矩形，4秒 UI 提交 62/61→0，backpressure 5/6→0，P95 91.7/91.7→37.6/37.5 ms，>50ms 61/60→0。实际鼠标点选、拖动继续工作；完整 `test/realm-retention-accept.mjs` 5/5。并非隐藏 UI 或冻结画面，移动中按需要重新提交；软件 F1 仍不达 16.7ms。 / Native deferred marker placement removes transient writes, retaining exactly the visible unchanged marker and its hit area. Four matched software trials reduce the steady campaign P95 from 91.7 to 37.5–37.6 ms. Active map movement still redraws as needed; the software quality threshold remains unmet.
- 正式主干原生接口专项（2026-11-29，`f990b1f7`）：引擎 #579、#582、#583 均已合并；正式 Node 294/294、完整流程 56/56、键盘/模拟手柄 13/13、棋盘缓存 8/8、通用验收 8/8、严格扫描 0 问题；同字节运行时代码 9 个屏幕配置共 180/180 个检查点零警告。真 RTX 固定洛阳 P95 4.3 ms；软件 41.7–45.8 ms，F1 仍未达标。演武隐藏 World3D 提交 100→0（每四秒），P95 50.1→4.2–4.3 ms，进入路线均值 1.38→1.08 s；首次独立烘焙非绝对提速、冷启动无稳定显著提升。完整实测、限制及三项引擎 PR 见 [QUALITY](QUALITY.md)。 · Final merged-engine native interface follow-up: all three engine PRs merged; actual production checks pass, and all 180 checkpoints on the same runtime pass without warnings. Hardware steady performance is unchanged; the software F1 remains below threshold. The measurable gain is eliminating fully covered World3D submissions in the independent trial; startup and first bake are not claimed universally faster. See QUALITY for the exact receipts.

- 原生接口专项（2026-11-29，候选 `17706693`）：原生地形加载取消、逐地块工厂、天下图与战场的交互式原生投影标记、演武/回放静态 Graphics 缓存。组合候选 Node 294/294、完整浏览器 56/56，新棋盘流程 8/8、实际 RTX 名牌路线 43/43、官方普通验收 8/8。演武覆盖 3D 时停止隐藏提交，SwiftShader 四秒对照 P95 58.4/62.5 → 4.2/4.2 ms，回到 3D 正常恢复；这不是可见天下图的提速。实际 RTX 4.3 ms P95 不变，冷标题未测到稳定提速；逐次指标与候选/正式版本边界见 [QUALITY.md](QUALITY.md)。规则、数值、资源和存档不变。 · Native interface follow-up: per-tile options and load cancellation, native interactive projected markers, and native static Graphics caching for trials/replay. Integrated candidate: 294 Node, 56 original browser, 8 board, 43 hardware marker and 8 ordinary-vendor assertions. Suppressing fully covered background 3D presentation reduces the sampled software sandbox p95 to 4.2 ms without changing the simulation; visible realm and RTX are not claimed faster. See QUALITY for matched startup and deployment evidence.

- 第五批适配（2026-11-29，`7fb371ac`，本地候选阶段）：原生文字表和可聚焦目的地列表、同一时钟提交、确定性异步地形流及正式城池几何准备。最终 Node **291/291**、原始浏览器验收 **56/56**、单独键盘/模拟手柄 **12/12**、官方普通验收 **8/8**、原生多屏天下图 **126/126** 和战场 **54/54**；实际 PC 键盘和模拟标准手柄 **14/14**、最短横屏定位 **6/6**。自动检测纯软件渲染时采用独立 3D 像素预算（原生 UI 仍为 2 倍密度），同标题四秒短样本 p95 120.9→41.6 ms，仍未达到 16.7 ms 品质标准；明确画质和实际硬件保留原范围。RTX 同引擎独立 `afterFrame/deferRender` 与文字调度对照 24 个短稳态窗口 p95 4.2–4.3 ms，尚无稳态提速证据；Worker 减少部分换城尖峰但没有所有地点加速，几何准备无额外因果收益证据。实体 Fold7 早期候选的最短横屏定位可见名牌 0→3，保持原距离及状态，最后地形版本后的另一次 Fold7 英文重点路线通过（39 实际文件指纹、8 项环境恢复、0 错误）。后续音乐错误恢复由软件浏览器独立证实，360 px 竖屏暂停工具栏 5 个小热区修好并复测；Windows WebKit iPhone 配置 6 个状态通过（非真机）。最终品质自动项 15/16 通过，只剩 F1 未达标。详见 [QUALITY.md](QUALITY.md) 与 [测量截图](test/native-performance-evidence/)。 · Batch-five candidate: native text/list access, same-clock submission, deterministic asynchronous terrain and public city geometry preparation. Final Node **291/291**, original browser acceptance **56/56**, portable native input **12/12**, ordinary vendor verification **8/8**, official realm **126/126** and battle **54/54**; actual PC keyboard/simulated-controller **14/14**, short Locate **6/6**. Automatic software-only 3D budgeting improves a four-second title p95 from 120.9 to 41.6 ms, still failing F1; UI density 2 and normal hardware/explicit quality ranges remain. Twenty-four controlled RTX host windows measured 4.2–4.3 ms p95, no demonstrated steady gain. Worker reduces some transition spikes, not every location; preparation has no additional proven causal gain. Physical Fold7 earlier candidate restores three marks after Locate, and a separate handset follow-up after the last terrain revision passes localized coach/home-marker picking with 39 served-file fingerprints, eight restoration checks and no errors. Final music recovery passes separately in a software browser, narrow portrait toolbar touch targets are corrected and retested, six Windows WebKit iPhone-profile states pass (not a real device); 15/16 automatic quality items pass, only F1 remains below standard.

- 第四批公开验收：[PR #310](https://github.com/cnedwin/PortedGamesEgret/pull/310)，合并 `0133b0b4`，[Pages 46166418090](https://github.com/cnedwin/PortedGamesEgret/actions/runs/46166418090)。实际 PC Edge/RTX 公开页 13/13；Fold7 公开页 25 个文件指纹，真实外屏旋转、暂停、演武部分流程与回放通过，无报错。公开页没有重跑先前本地完整南皮路径。 · Batch-four public follow-up: actual PC Edge/RTX public route 13/13; physical Fold7 outer display with 25 file fingerprints, actual rotation/pause and partial trial/replay, no errors. The previous full local Nanpi trial was not repeated on the public site.

- 原生界面第四批（2026-11-29，`7fb371ac`，本地候选）：完成战斗专用布阵、指挥栏、原生部队名牌与反馈、演武配置/棋盘、战果/战报和回放；业务界面均接入引擎原生宿主，网页只保留宿主、画布和必要的浏览器语义。本批 Node **258/258**，严格接口检查零错误；最终软件完整路线 **54/54**（旧战场基准因界面迁移差异 31.53%，已复核并更新战场固定参考）；实际 RTX 中文标牌 **23/23**、英文 **10/10**、旋转专项 **19/19**；实际 PC 键盘及浏览器模拟标准手柄 **11/11**，原生 HUD 软件交互 **12/12**、演武正常结算回放 **28/28**。Fold7 外屏实际触摸完成南皮演武正常计时至日落败北、结算及回放；另走野战演武开局与部分回放，三组短样本 p95 16.7 ms。最后实体旋转与回放专项复测亦通过；完整南皮未在最后微调后重跑。官方最终 9 种配置 ×6 原生检查点 **54/54**、零 findings/warnings，全部实际截图已复看。详见 [QUALITY.md](QUALITY.md)、[原生界面说明](UI-MIGRATION.md)。 · Native interface batch four (2026-11-29, `7fb371ac`, local candidate): native battle deployment/commands, unit plates/feedback, sandbox setup/board, outcomes/reports and replay. Gameplay UI uses the native engine host; the web layer retains only hosts, canvases and required browser semantics. Node **258/258**, zero strict API errors; final original software route **54/54** (31.53% intentional change from the old battle reference, separately reviewed and rebaselined); real RTX marker, English and rotation routes **23/23**, **10/10**, **19/19**; real PC keyboard plus browser-simulated standard controller **11/11**, software native HUD **12/12**, normal sandbox result/replay **28/28**. Physical Fold7 completed the naturally timed Nanpi trial to sunset defeat and result/replay, plus field-trial opening and partial replay; three short samples give 16.7 ms p95. Focused physical rotation/replay retest passed after polishing; the full Nanpi route was not repeated. The final nine-profile × six-checkpoint official screen matrix passed all **54/54**, with no findings/warnings and all captures visually reviewed.

- 第三批已公开发布：[PR #308](https://github.com/cnedwin/PortedGamesEgret/pull/308)，合并 `41ff086f`，[Pages 发布 46163054628](https://github.com/cnedwin/PortedGamesEgret/actions/runs/46163054628)。下列第三批验收是发布前各实际候选路线；不把最新第四批候选写成已上线。 · Batch three has been published from merged PR #308 (`41ff086f`, Pages run 46163054628); the detailed batch-three test results below are pre-release candidate measurements, not public verification of batch four.

- 原生界面第三批（2026-11-28—29，`7fb371ac`，本地候选）：城池/军团详情、提示与记录、城关津与军团原生名牌、天下图业务对话框均已接入现有 Play 宿主。Node R2 **236/236**、最终软件浏览器 R5 **54/54**；Windows Edge/RTX 对话框 R4 **15/15**、原生名牌 R1 **20/20**、新增原生确认 **4/4**，无浏览器错误；官方 9 种屏幕 × 14 个界面 **126/126**。实体 Fold7 外屏横竖屏实际触摸、城务标签页、滚动名单及地图手势通过，约 5 秒标题/地图三组 p95 16.7 ms，无 >50 ms 间隔。官方多屏和实体手机路线在最后原生确认/通知/提示微调前；其后进行了完整软件回归和独立实际 PC 确认路径，不把此前手机结果写成新接口验收或公开上线验收。本批未改变游戏规则、数值或存档格式，战场专用界面仍属第四批。见 [QUALITY.md](QUALITY.md)、[原生界面说明](UI-MIGRATION.md)。 · Native interface batch three (2026-11-28–29, `7fb371ac`, local candidate): city/army sheets, coach and journal, map plates and campaign dialogs share the existing Play host. Node R2 **236/236**, final software-browser R5 **54/54**; actual PC Edge/RTX dialog, marker and native confirmation routes **15/15**, **20/20** and **4/4** with no browser errors. Nine official screen profiles ×14 checks **126/126**. Actual Fold7 cover-screen interactions passed in both orientations, including city tabs, list scrolling and map gestures; three ~5 s title/map samples have 16.7 ms p95 and no >50 ms intervals. The screen/device routes precede the last confirmation/badge/hint polish; final software regression and a separate PC confirmation route followed. Earlier phone measurements do not verify those later interfaces or public deployment. Rules, balance and saves are unchanged; battle-specific UI remains batch four.

- 原生界面第二批公开复测：[PR #306](https://github.com/cnedwin/PortedGamesEgret/pull/306)，合并 `d726a21c`，[Pages 发布 46160930591](https://github.com/cnedwin/PortedGamesEgret/actions/runs/46160930591)。实际 Windows Edge 英文标题、原生设置打开/关闭及公开文件指纹 7/7，零浏览器/HTTP 错误。此为第二批公开版验证，非第三批上线证明。 · Batch-two public follow-up: official Pages deployment 46160930591 for PR #306 and merged d726a21c. Actual Windows Edge passed all seven English-title/settings and served-file fingerprint assertions with no browser/HTTP errors. This verifies the public batch-two build, not batch three.

- 原生界面第二批（2026-11-28，`7fb371ac`）：标题、开局/自建势力、登录新武将、设置/存读档、天下图顶栏与小地图已接入白鹭原生 UI；217/217 Node 测试、53/53 软件浏览器流程、官方 9 种屏幕 × 6 个界面检查通过。Windows Edge / RTX 5090 Laptop 同引擎同机位稳态 3 个场景 p95 均为 4.3 ms；Galaxy Z Fold7 外屏横竖屏实测原生滑条、滚动、双指地图缩放、返回主城及暂停/恢复通过。详细数据与限制见 [QUALITY.md](QUALITY.md)。 · Native interface batch two (2026-11-28, `7fb371ac`): title, campaign setup/custom banner, officer registration, settings/save/load, realm top bar and minimap use Egret native UI. All 217 Node tests, 53 software-browser assertions and 9 × 6 official screen checks passed. On the same engine and PC hardware (Edge/RTX 5090 Laptop), settled p95 was 4.3 ms in all three matched camera views. Physical Fold7 cover-screen tests in both orientations passed native sliders, scrolling, pinch, home-city navigation and pause/resume. See QUALITY for the measured limits.

- 引擎独立升级（2026-11-28）：`82561d6` → `7fb371ac`，未改变界面、规则、存档和游戏资源；196/196 Node 测试、50/50 软件渲染浏览器验收、官方通用验收 8/8。Windows Edge / RTX 5090 Laptop 同路线城池与战场 p95 分别维持 8.4 / 4.3 ms；截图及限制见 [QUALITY.md](QUALITY.md)。 · Engine-only refresh (2026-11-28): `82561d6` → `7fb371ac`, with no interface, rules, saves or game asset changes. All 196 Node tests, 50 software-rendered browser assertions and eight generic verifier checks pass. Windows Edge / RTX 5090 Laptop city and battle p95 remain 8.4 / 4.3 ms on the measured route; see QUALITY.md for images and limitations.

- WebKit 首场景追加检查：新的征程→开局→城池大地图后的真实 3D 场景可见；移动 Apple WebKit 固定背缓冲，保留画质档及玩法；196/196 Node。详见 QUALITY，未测 iPhone 真机性能。 / Actual first-world-scene screenshots pass after the mobile Apple WebKit fixed-back-buffer fallback, preserving quality and rules; 196/196 Node tests. See QUALITY; physical iPhone performance untested.

- 2026-11-28：Windows Playwright WebKit iPhone 15 Pro 配置下修复启动兼容问题，标题截图及触摸设置通过，195/195 Node 测试通过；不是 iPhone 真机验收。见 [QUALITY.md](QUALITY.md)。 · Startup, title screenshot and touch Settings pass on Windows Playwright WebKit in an iPhone 15 Pro profile; 195/195 Node tests pass. Not a physical iPhone test. See QUALITY.md.

- `node --test test/*.test.mjs` 共 77 项通过，覆盖剧本开局、沙盘、城港地标、疆域、存档、文字、引擎副本和武将图像。 · All 77 Node tests pass. They cover scenario starts, the sandbox, landmark cities and ports, domains, saves, text, the engine copy and officer art.
- `node test/accept.mjs` 在无头浏览器的 SwiftShader 模式通过 31 项。覆盖中英文标题、音量保留、刘备立绘、桃园结义、平原出军、南皮布阵交战、结算、存读档和竖屏布局。 · All 31 acceptance checks pass in headless SwiftShader, including the volume setting, Liu Bei's illustration, the Peach Garden Oath, the battle at Nanpi and the save/load walk.
- Windows Edge 跑到南皮攻城，实测布阵、四倍速和手动释放「武圣」。同机位中画质下，洛阳地图的 96 帧样本 p95 从 4.3 ms 到 8.3 ms。 · Windows Edge reached the siege at Nanpi and confirmed deployment, 4× speed and a manually targeted Wusheng hit. At Luoyang, the 96-frame same-camera medium-quality p95 rose from 4.3 ms to 8.3 ms.
- 三星 Galaxy Z Fold7 真机复测横竖屏、立绘、换城、出征、布阵和开战。中画质地图与战场短样本的 p95 为 16.6–16.7 ms，每个场景 72 个帧间隔。 · Galaxy Z Fold7 device testing covered both orientations, portraits, switching cities, marching, deployment and starting a battle. Medium-quality map and battle frame intervals measured 16.6–16.7 ms p95 over 72 intervals per scene.
- 上一轮软件渲染的验收见 [QUALITY.md](QUALITY.md)。 · The previous software-rendered quality pass is recorded in QUALITY.md.
- `node tools/balance.mjs`：上面「数值与节奏」的表就是它的输出。 · The table above is its output.
- 截图核对过：标题（中英）、开局、天下图与城池详情、小地图、出征、布阵、城下攻战（战法大字、伤害数字、箭雨）、三顾茅庐的来投画面、武将详情（六维与适性）、科技树、演义树、设置，以及手机竖屏的天下图和城池详情。 · Screenshots checked: the title in both languages, setup, the realm and a city's details, the minimap, mustering, deployment, an assault below the walls (tactics written large, losses, volleys), the newcomer of the thrice-visited cottage, an officer's sheet with six abilities and aptitudes, the trees of inventions and of the tale, the settings, and on a phone held upright the realm and a city's details.
- 地形在 Node 里算一个采样点约 1.3 微秒，一块地（65×65）约 6 毫秒。 · The land takes about 1.3 µs a sample in Node, about 6 ms a tile of 65 × 65.

## 已知问题 · Known issues

- 7.5.0 独显复查 / Hardware follow-up — [**L1**](QUALITY.md)。

- 第五批对照的纯软件自动画质短窗口 p95 改善至 41.6 ms，但仍未通过 F1 16.7 ms；此项降低的是自动软件 3D 绘制预算，原生 UI 与显卡/手动质量档保持原有范围。真实显卡稳态没有证实提速，公开网络冷启动仍需独立归因。 · The automatic software-renderer short-sample p95 improved to 41.6 ms but still fails F1 16.7 ms. Only the automatic software 3D budget is lowered; native UI, hardware and explicit quality behavior remain. No steady hardware speedup is established; public-network cold startup still needs separate attribution.

- 第四批发现 873×325 极短横屏「定位」时敌方卡片遮住所有名牌；第五批候选实际 Fold7 已保留 3 个可见名牌（含选中位）并保持原镜头距离。短横屏回放棋盘仍约 200 CSS px，缩放与选取位置需滚动，尚可提升。第四批官方多屏中名为暂停的截图实际为运行状态；实际设备暂停已单独验证。 · B4 Locate could hide all plates behind the compact opposing card; the B5 physical candidate restores three plates, including the selected one, at the same original camera distance. The short-landscape replay board remains about 200 CSS px wide, with lower controls reached by scrolling. The B4 paused-named fixture depicts running battle; genuine device pause timing is separate.

- 原生界面第二批 PC 单次本地冷启动，旧标题就绪约 1,667 ms，新标题按钮可操作约 3,003 ms；进入天下图约 848 → 997 ms。新标题就绪检查还等待原生按钮出现，尚未拆分加载、UI 字形准备和引擎初始化的耗时，不将其解释为引擎性能回退或改善。稳态同场景未观察到 >50 ms 的帧间隔。 · In the batch-two single local cold-start comparison, old title readiness was about 1,667 ms, versus 3,003 ms to the native title button; realm readiness was about 848 → 997 ms. Native title readiness additionally waits for the real button. Resource loading, UI text preparation and engine initialization have not been attributed separately. No >50 ms frame intervals were observed in the matched settled samples.
- Fold7 外屏第二批的原生字形边缘可见轻微阶梯，当时横屏首月提示与旧版城池面板少量重叠；第三批已替换两处界面，并通过相应候选真机操作，但尚无字形光栅清晰度的量化对照。未测物理内屏、手机完整战役、长时间高负载或扬声器主观听感。 · Slight stair-stepping was observed on the physical Fold7 cover display in batch two, along with minor overlap between the first-month guide and the old city sheet. Both views now use native UI and passed candidate interactions; no quantitative glyph-clarity comparison has been made. The inner display, full mobile campaign, sustained high-load performance and human speaker listening remain untested.

- 上一轮 SwiftShader 标题帧时间 p95 为 233.3 ms，主要开销在地面着色。它适用于软件渲染环境。 · The previous SwiftShader title run measured 233.3 ms p95, mostly ground shading. This measurement is specific to software rendering.
- 地块采样现默认用确定性 Worker，主线程原路径兜底；原生网格安装与几何上传仍可产生长帧，实测并非所有快速换城均提速。 · Terrain sampling now defaults to the deterministic Worker with the original synchronous fallback; native mesh installation and upload can still spike, and not every fast city transition is measurably faster.
- 城的详细模型仅在镜头接近时建立，原生几何准备期间旧代理保持可见，实测详细城池可稍晚安装，未证实额外稳态提速。 · Detailed cities are built on approach; the existing proxy stays visible during native preparation. Details may arrive slightly later; no extra steady-state speedup is established.
- 江河按史料粗略的经纬度画成，和城的相对位置与实际地理有出入；碰到城墙的河段会绕开城池。 · Rivers follow rough longitudes and latitudes, so where they run relative to the cities is not exact; a river that met the walls bows round the city.
- 电脑之间的战斗不在地图格子上打（见「数值与节奏」）；在地图上打时城小，守城弓手集中，强攻比以前难。 · The computer's own battles are not fought on the map's hexes (see Numbers and pace); on the map a town is small and its archers close together, so an assault is harder than it was.
- 新音频已测解码、换曲、独立音量和削波。扬声器听感待验。 · The new audio was checked for decoding, transitions, independent volume and clipping. Speaker listening is pending.
- 连环计等少数史实事件要求的人物若先在战斗中阵亡或被俘，事件就会错过。 · A few events of history, such as the chain stratagem, are missed when the men they need have already fallen or been taken in battle.
- 数值参考百年推演与五年代开局诊断。真人验收覆盖关键流程，完整战役仍待真人通关验证。 · Balance is informed by a century simulation and opening tests across five eras. Human tests cover key flows; full campaign completion remains unverified.
- 最新品质验收仍未达标 · Latest quality item failing（[QUALITY.md](QUALITY.md)，2026-11-29，无头 Chromium + SwiftShader · headless, software rendering）：F1 桌面帧时间 p95 ≤ 16.7 ms（正式 e632 p95 33.4 ms over 136 frames；上轮 41.7 ms）；L1 首屏 ≤ 3 s（仓库工具测 4.9 s、2.2 MB；此工具在 load 后计时，不代表完整导航）。原 2026-11-23 不同环境的 233.3 ms 仅为历史记录。 / Automatic quality targets F1 and L1 remain open; see the matched full-navigation measurements in QUALITY.md.

## 已解决 · Solved

- 天下图软件 WebGL2 路径采用原生空间实例分批（实际硬件 GPU 保留原批次），保留逐实例矩阵、颜色、原全局 LOD prefix 和阴影投射规则，避免提交离屏树。低档固定同机位原生颜色 GPU 时间约 21.3→17.3 ms，四张截图 SHA 一致；软件拖图 P95 75→62.6–66.7 ms，独显高档候选 P95 保持4.3 ms；Fold7 密集战场实测有 draw call 回退，因此硬件默认不启用。地形/植被/阴影/提交分别测量，未关闭效果；软件 F1 仍不达标，详见 [QUALITY.md](QUALITY.md)。 · Software-WebGL2-only native spatial instance grouping preserves authored matrices, colors, the original deterministic LOD prefix and shadow admission; matched software color execution and drag windows improve without reducing visual quality. Hardware frame intervals stay unchanged; F1 remains open.

- 原生接口专项：移除地形色彩对未文档化接收者的依赖，取消过期请求由地形流通知 Worker；可点击名牌交互改用原生屏幕标记，静态演武地形从原生 Graphics 烘焙为有界纹理租约；隐藏 3D 不必再提交。 · Terrain uses native per-tile options and cancellation; actionable plates use native projected markers; static trial terrain uses bounded native texture baking and leases. Hidden 3D no longer submits behind the covered independent trial.

- 第一版的天下图是一张平面手绘图加网页面板，像网页不像游戏：表现层改用引擎的 World3D 重做——3D 六角格地形、代码搭的城池与兵模、仗在地图上打、深色铜边的游戏界面、带光影的画像、科技树和演义树。 · The first version's realm was a flat painted map with web panels, more a page than a game: the presentation was rebuilt on the engine's World3D — a 3D land of hexes, cities and soldiers made in code, battles on the map, a dark interface edged in bronze, lit portraits, and trees of inventions and of the tale.
- 战场取自地图后，攻城部队会被河挡住：道路过河的格子是渡口（浅滩），可以涉水。 · Once the field came from the map, besiegers could be cut off by a river: where a road crosses a river the hex is a ford and can be waded.
- 城墙偶尔落在战场边外：战场的位置夹在让整座城都在格内、离边一格的范围里。 · The walls sometimes fell off the edge of the field: the field is placed so the whole city lies within it, a hex from its edges.
- 小城里守军见敌军到了城门就出城迎战，被围城部队包围歼灭：城门未破时守军只对付进了城的敌人。 · In a small town the garrison came out as soon as the enemy reached the gate: while the gate holds, it meets only those inside the walls.
- 河流穿过城池：河道在城附近平滑地绕开城墙。 · Rivers ran through cities: near a city the course bows smoothly round its walls.
- 地形块的颜色和高度要各算一遍：一次算出、按块记下，建网格时直接读。 · Each tile's colours and heights were worked out twice: once now, kept by tile and read as its meshes are built.
- 英文界面里势力印章仍是汉字：英文下印章写势力英文名的首字母。 · In English the powers' seals still showed Chinese: they show the initial of the English name.
- 同一种子两局结果不同、战斗太慢、守军只守城墙、新人留在名册里、玩家开局即被吞并、后期大国囤兵不出：见此前的修正（复制后排序、距离表、回防本营、清名册、开局宽限与史实保护、兵力上限与断粮）。 · Earlier fixes still stand: copying before sorting, the distance table, turning to the keep, clearing the roll, the grace at the start with protection for history, and caps on troops with starving sieges.
- 引擎方面见 [ENGINE-NOTES.md](ENGINE-NOTES.md)。 · On the engine side see ENGINE-NOTES.md.

## 未完成 · Unfinished

- 原生界面和主要业务已迁移；仍有声明式页签/范围控件、附着 Play 裸标记独立焦点及视距安全上限等接口建议。后续重点为可见软件 3D、冷启动着色程序、完整手柄/读屏和长战役实机验证；保留数值、存档、规则。 · Native game UI is migrated; declarative tabs/range controls, independent raw-marker focus and a safe terrain view range remain engine suggestions. Visible software 3D, cold program startup, full controller/reader and long physical campaign routes remain to verify without altering balance, saves or rules.
- 没有武将单挑和舌战，特性里的「单挑」效果暂时只影响战斗攻击。 · No duels or debates; the duel effect of traits counts only in battle for now.
- 没有官职、爵位和婚姻；武将忠诚只随赏赐、俘虏和君主更替变化。 · No offices, titles or marriages; loyalty moves only with gifts, captivity and a change of lord.
- 天下图有四季，天气和昼夜尚未接入。乌巢使用独立的夜战表现。 · The realm has four seasons. Weather and a day-night cycle are pending. Wuchao has a dedicated night battle presentation.
- 将士采用分段实例和程序步态。近距离仍能看见多边形轮廓，未使用全身蒙皮或动作捕捉。 · Troops use articulated instances with procedural footfalls. Close shots show faceted contours. The models have no full-body skinning or motion capture.

## 目录结构 · Layout

| 路径 · Path | 内容 · Contents |
|---|---|
| `index.html`, `style.css` | 页面、import map、3D 画布与名牌层、界面的全部样式 · the page, the import map, the 3D canvas and its layer of plates, and the styles of the interface |
| `src/main.mjs` | 入口：3D 天下、时间推进、收件箱、玩家的每个操作、存档、按键 · the entry: the 3D realm, time, the inbox, every action of the player, saves, keys |
| `src/data/` | 天下图与地理、势力、武将（五个分表）、特性、战法、宝物、兵种阵型地形、科技 · the map and its land, powers, officers (in five tables), traits, tactics, treasures, troops, formations and ground, inventions |
| `src/sim/` | 规则：世界与经济、军事与行军围城、六角战场、人物、外交、电脑君主、演义、新人；天下的地形 `land.mjs`、六角格 `hexgrid.mjs`、路线 `ways.mjs`、机动与适性 `aptitude.mjs` · the rules: the world and its economy, armies, marches and sieges, the hex field, people, diplomacy, the computer's lords, the tale, new officers; the land, the hexes, the ways and aptitude |
| `src/view3d/` | 3D 画面：舞台与镜头、地形、水、树、城池关隘渡口、道路、兵模、天下、地图上的战斗 · the 3D picture: the stage and camera, the land, water, trees, cities, passes and ferries, roads, soldiers, the realm, the battle on the map |
| `src/view/` | 平面画法（小地图底图）、武将画像、徽章、名字 · painting on the flat (the minimap's land), portraits, medallions, names |
| `src/ui/` | 顶栏与详情、名牌、小地图、对话框（含科技树和演义树）、战斗界面、标题与开局 · the top bar and details, plates, the minimap, dialogs (with the trees), the battle interface, the title and setup |
| `src/audio/sound.mjs`, `src/i18n.mjs`, `src/saves.mjs` | 合成的声音与配乐、中英文、存档 · sound and themes made in code, both languages, saves |
| `tools/balance.mjs` | 百年推演 · the century run |
| `test/*.test.mjs`, `test/accept.mjs`, `test/baseline/` | Node 测试、浏览器验收和截图基线 · Node tests, browser acceptance and baselines |
| `bundle/`, `tools/launch-bundle/`, `src/launch-paths.mjs` | 生产 ESM、内容哈希/输入来源清单、固定开发工具和游戏根资源路径 · content-addressed production ESM, provenance manifest, pinned builder and stable game-root resource URLs |
| `vendor/` | 引擎副本 · the engine copy |

## 引擎副本 · Engine copy

在仓库根目录运行以下命令，从共享快照还原本地引擎。 · Run this at the repository root to restore the local engine from the shared snapshot.

```sh
node tools/engine-files.mjs hydrate --game NineProvinces
```

引擎副本取自 [Egret_rebuild](https://github.com/cnedwin/Egret_rebuild) 提交 `8bf75d8048779bd53515ecd39a01f39942d65e81`（v7.7.0），由引擎仓库的 `tools/vendor-game.mjs` 复制，见 [vendor/SOURCE.md](vendor/SOURCE.md)。用到的入口：`@egret/engine`、`@egret/engine/web/kit`、`@egret/engine/kit`、`@egret/engine/audio`、`@egret/engine/web/audio`、`@egret/engine/world3d`、`@egret/engine/webgl2/world3d`、`@egret/engine/webgpu/world3d`、`@egret/engine/play`、`@egret/engine/ui`、`@egret/engine/ui/semantics`、`@egret/engine/ui/testing`、`@egret/engine/web/semantics`、`@egret/engine/web/gestures`、`@egret/engine/paragraph`、`@egret/engine/web/paragraph`、`@egret/engine/display`、`@egret/engine/web/view`（原生布局测试）。

The engine copy is from [Egret_rebuild](https://github.com/cnedwin/Egret_rebuild) commit
`8bf75d8048779bd53515ecd39a01f39942d65e81` (v7.7.0), copied by the engine's `tools/vendor-game.mjs`; see
[vendor/SOURCE.md](vendor/SOURCE.md). Entries used are listed above.

```sh
node tools/vendor-game.mjs <this folder> @egret/engine @egret/engine/web/kit @egret/engine/kit @egret/engine/audio @egret/engine/web/audio @egret/engine/world3d @egret/engine/webgl2/world3d @egret/engine/webgpu/world3d @egret/engine/play @egret/engine/ui @egret/engine/ui/semantics @egret/engine/ui/testing @egret/engine/web/semantics @egret/engine/web/gestures @egret/engine/paragraph @egret/engine/web/paragraph @egret/engine/web/view @egret/engine/display
```

生产入口 · Production entry：游戏源码和原生引擎副本均保留；使用固定开发期 esbuild 0.28.2 生成原生 ESM 交付文件（不是额外运行时）。从本游戏目录运行 `npm ci --prefix tools/launch-bundle --ignore-scripts`，然后 `node tools/launch-bundle/build.mjs`，再用 `node tools/launch-bundle/build.mjs --check` 校验生成结果。引擎或源码更新后须重新生成；`test/launch-manifest.test.mjs` 检查原始输入与交付文件的指纹。`?raw=1` 为同源码对照，`perfSinglePage=0`、`perfSpatial=0`、`perfSpatialNear=0`、`perfMarkerPlacement=0` 为诊断开关，正常玩家无需设置。静态站点、默认玩家无需 Node。 / The readable source and native engine copy remain in place. The pinned build-time esbuild creates content-addressed ESM, not a new runtime. Rebuild after engine/source changes and verify the manifest. Diagnostic query options isolate delivery, page preparation, culling and marker placement. Players need only a browser.

### 从演武到战役 · From trial to campaign

夕照南皮战果中选择「从平原筹备此战」，可预览刘备开局与一次真实推演的南皮军议。试算用独立战役派出关羽，再派张飞，按实际行军日和耗粮比较等援与立即破门。返回战果不写存档，确认开局才按标准规则从桃园结义开始。演武损失只用于建议。城门通往平原的路上，辎重、援旗和投石器为场景指引，预览军令会点亮对应部队和路径。

After either trial outcome, Prepare in Pingyuan opens a detached example of Liu Bei’s campaign council. It compares a direct attack with waiting for Zhang Fei, including food used while waiting. Back leaves saves untouched. Confirm starts the standard campaign with fresh forces. The supply column marks the approach, while order previews highlight the commanded unit and route.
