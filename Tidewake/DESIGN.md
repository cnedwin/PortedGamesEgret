# 航海世家 · House of Sails

**风把谁带回家 · Who comes home on the wind?**

### 读风与旋帆 · Reading the wind

舵改变航向，升降帆改变受风面积，旋帆调整帆面迎风的角度。默认由水手照管帆角，沿用原航速。手动时每秒转 60°，两侧止于 60°。风从正侧面吹来时，帆角对准同侧 45°，完好的帆最多多得 8% 风力推进。调得过偏最多损失 48%。读数表示风帆推力的变化，实际航速还要看载重、帆损、水流和惯性。迎头逆风时调帆无效，要先转舵斜航。

The helm changes the heading, hoisting changes exposed canvas and bracing changes the angle of the working sails. The crew preserves the original sailing speeds in Auto. Manual trim turns at 60°/s up to 60° either side. With a beam wind, match the suggested 45° for up to 8% extra wind drive on intact sails. Poor trim can cost up to 48%. The gauge shows the change in sail drive. Cargo, damage, currents and inertia still affect speed. In a headwind, change tack first.

《航海世家》是基于白鹭引擎 7.6.0 的原创单人航海 RPG，工程名 Tidewake。沈砚要证明父亲没有刻错灯线。阿玛妮想找回从账簿上消失的救船人。两人同去马六甲，想从一张旧渔网里找到的答案却不同。

House of Sails is an original single-player sailing RPG built with Egret 7.6.0. Shen Yan wants to clear his father’s name. Amani wants credit for the rescuers the ledger left out. The same fishing net in Melaka might give both of them an answer.

[上手指南 · Controls](README.md) · [剧情与委托，含剧透 · Story spoilers](STORY.md) · [地理资料 · Geography](ROUTES.md) · [设计研究 · Research](RESEARCH.md)

## 一趟航行的三种打算 · Three ways to make a passage count

以泉州到马六甲为例。商人看青瓷差价，按载重选帆，找沿线盟友多赚运费。测绘者带领港人，接近浅台时收帆，登岛查旧仓。护航者看海盗旗的位置，决定带重炮击沉敌舰，还是以链弹断帆、接舷取胜。三条路都能推进双灯案。收船、招人、修习和改装的价值，要在下一次出海时让玩家感到。

On a Quanzhou–Melaka run a trader prices celadon, checks the load line and seeks an ally. An explorer brings a pilot and reefs near the shelf. An escort captain weighs the quicker kill against a chance to board. Any of these passages can advance the investigation. New ships, crew, skills and refits should change the next decision at sea.

## 一座港口可以驶过 · Sailing past the harbour

快捷航线保留短时跑商、自动入港和计时榜。自由远航沿用龙骨、帆装、载重、风向和洋流。从泉州直航马六甲的局部海面由 165 米展开到 973 米。港外抛锚后，继续追船或返身打捞都无倒计时。目标标记、领航、入港是三个独立操作。

海面小图以船头为上，显示 160 米内的岛礁与船影。商船与海盗沿各自的巡航圈行驶，敌对后加入原有战斗模拟。远船复用简化网格，65 米内换用完整船模。水面跟随玩家沿世界格点移动。陆地保留碰撞，取消快捷航道的侧向强制回舵。

改港不会重开海面。海图显示沿所选真实航路推算的进度，局部海战、岛礁和改港方位采用游戏尺度。每港保存独立勘察记录，到港统一校验，同一发现只付一次。目的港的信件和任务在该港结算。

Quick sail retains race records. Open sea keeps the same hull and wind physics and separates marking a bearing, following it and docking. The ship can cross the arrival radius without ending the voyage. A diversion changes the destination on the route map, preserving the local sailing space and each port’s survey progress. Physical encounter positions are local gameplay coordinates. On docking, claims are checked against the departure log before any discoveries are recorded.

## 抵港构图 · At anchor

航线、交易和剧情继续使用同一组港口编号。停泊后，港口的独立布局决定岸线的进退、建筑高差、地标和泊船。主线四港见 `src/view/port-towns.mjs`，其余三组各八港见 `east-quays.mjs`、`atlantic-quays.mjs`、`pacific-quays.mjs`。地标参考 [各航区的资料](CULTURES.md)。各地取材年代不同，城镇比例和街巷位置服务于游戏取景。

- 海面以下的基础、铺石、木构、摊位、岸边小船和远景合入当前港口的静态网格。树叶和草使用另一张网格，材质跨港复用。换港时释放旧的码头与近岸几何体。
- `berths.mjs` 保存每港的停船朝向、俯角、画面半高、岸线偏角与观港仰角。横屏为左侧菜单留空，竖屏把地标移回画面内。观港时先越过船首，再沿岸平移。开启减少动态效果后直接切换机位。
- 回归检查在中央 34 米范围每两米取样一次，比较水线前沿与建筑高度。对照图固定为无改装的初始快艇，保留菜单。单独改变招牌、旗帜或涂色不能替代岸线与轮廓检查。

Only the active port owns waterfront geometry. Its opaque and foliage batches share materials across visits. The moored camera and three lookout stops use the same skyline, with separate framing for landscape and portrait. The harbour scenes interpret different historical periods at compressed scale.

## 主线四港 · Campaign ports

| 港口 · Port | 特产 · Cargo | 青标 · Survey | 潮印 · Relic | 可能发现的遗址 · Possible ruins |
| --- | --- | --- | --- | --- |
| 泉州 Quanzhou | 青瓷 · Celadon | 双影灯塔 · Twin Lights | 潮表铜版 · Tide plate | 废灯窑 · Beacon kiln |
| 马六甲 Melaka | 香料 · Spices | 玳瑁浅台 · Turtle Shelf | 珊瑚航针 · Coral compass | 珊瑚旧仓 · Coral storehouse |
| 长崎 Nagasaki | 铜锭 · Copper bars | 回声石拱 · Echo Arch | 铸炮样模 · Brass mould | 玄岩旧坞 · Basalt drydock |
| 会安 Hội An | 靛布 · Indigo cloth | 夜光水道 · Glow Channel | 夜航镜 · Star lens | 河口染坊 · Estuary dyeworks |

四港两两相通。泉州到长崎约 757 海里，马六甲到长崎约 2,556 海里。海图以 WGS 84 经纬度标出城市，航线则连接近海点。船位按沿线累计航程插值。航行日数以 5 节基准估算，局部 3D 场景将长途航行压缩成一段可以实时操舵的水域。换帆会影响操船过程，海图上的航道长度保持不变。

Each pair of ports has a two-way route. The chart marks cities in WGS 84 coordinates and places ship markers on offshore tracks. Estimated distance ranges from 757 to 2,556 nautical miles. A five-knot reference sets the travel calendar. The local 3D scene compresses those miles into a playable stretch of water. A different sail changes how the ship handles there.

四港取材于不同时代。岛屿、遗物、靛布货单、商团和案件均为虚构。海岸和航线经过简化，仅供游戏使用，切勿用于实际导航。

The ports draw on several historical periods. The islands, relics, indigo shipment, companies and mystery are fictional. The simplified chart is for play only. Never use it for navigation.

## 船队与货载 · Hulls, fittings and freight

[船体](src/sim/naval.mjs)各有取舍。下表为装配前的游戏参数，特殊船型另有船厂等级、当地信任和银币要求，详见[船厂规则](src/sim/career.mjs)。

The table gives bare hull figures. Local yard level, trust and silver also govern construction.

| 船型 · Hull | 基础航速 m/s · Speed | 基础货位 · Slots | 建造港 · Yard |
| --- | ---: | ---: | --- |
| 单桅快艇 · Sloop | 4.25 | 4 | 泉州起始船 · Start in Quanzhou |
| 双桅帆船 · Brig | 4.00 | 5 | 各港 · Any |
| 福禄特货船 · Fluyt | 3.30 | 11 | 各港 · Any |
| 加里恩帆船 · Galleon | 3.55 | 7 | 长崎 · Nagasaki |
| 西班牙重帆舰 · Spanish galleon | 3.25 | 6 | 马六甲 · Melaka |
| 龟船 · Turtle ship | 3.05 | 4 | 会安 · Hội An |
| 远洋宝船 · Treasure ship | 3.15 | 14 | 泉州 · Quanzhou |

每船一个甲板位，在裁风帆、重炮位、瞭望台和护甲带中四选一。舱内位可装货舱、海图室、泵舱或医务室。每种模块可扩建两次。驻舱、岗位匹配和航历都会提高效能。舰队最多三艘出航，停泊的船保留自己的改装和人手。

[帆装](src/sim/sailing.mjs)单独选择。平纹帆为起始配置，轻燕帆空载快 10%，丰载帆减少 55% 的货载减速，回旋帆提升 20% 舵效。整队按各船货位占比分货。每件香料、靛布、青瓷、铜锭依次重 0.25、0.35、0.50、0.80 游戏吨。六件香料和六件铜锭占据相同货位，后一船会吃水更深。船坞把龙骨、改舱、帆装、载货的贡献拆开显示，出海后再算风、船长指令与同行特长。

Each ship carries one deck and one cabin module. Two expansions, an assigned specialist and experience can improve a module. Up to three hulls sail together. Ships in port keep their own fittings and crew. Sail cloth is a separate choice. Swallow gains 10% empty speed, Freighter reduces load drag by 55%, and Tacking sail adds 20% helm response. Six spice crates weigh 1.5 game tonnes against 4.8 for six crates of copper. Cargo is shared in proportion to active capacity. The heavier shipment increases draft and slows the fleet.

### 通商时的取舍 · Racing with freight

每条航道的快船纪录要求带着出发港特产通商。轻装争时间，满载挣运费。途中三次借风都抓准时机，航海志里还能点亮金帆。这样重走同一条路，除了追逐差价，还可以试验不同的船型与帆装。

Taking a local specialty on a trade run qualifies it for a time record. A light hold favours speed. A full hold earns more freight. Catching the wind at all three gates earns a golden sail, giving players a reason to revisit a route with a different hull or sail plan.

## 谁在争这条航道 · Trade and diplomacy

[五家商团](src/sim/world.mjs)从泉州出发，各持单桅快艇和 165 银。素月商行、千帆社、金桐行、飞燕船团和墨鸢舰队完成首单后，按每日利润、船厂需求和当地关系选港。它们用自己的钱买货、修船、投资和扩编。集中采购会抬高当地报价，卸货会压低收购价，影响逐日消退。

船队在同一时段靠近，才有海上交易或交战的机会。商团关系达到 40 为盟友，低至 −40 为敌对，之后还可能解盟或停战。附近盟友能助战。玩家在港口另签[互助约](src/sim/traffic.mjs)，48 银实际转给商团。通商时，至少一家签约商团与玩家航程共用一端，每件出发港特产额外获得 4 银运费。

赤礁帮巡弋泉州至长崎一带，雾鳗众活动于会安往泉州方向，断桅盟出没在马六甲至会安航线上。护航时留心经过巡逻区的其他航道。玩家击退其中一股并抵港，那一股休整八天。世界随航行日推进，停在菜单里不会让商团继续赚钱。

Moonwake, Thousand Sails, Golden Paulownia, Swifts and Ink Kites each set out with a sloop and 165 silver. After their opening contracts they weigh profit per day, new hulls and local reputation. Their trade changes prices. Nearby houses can barter, fight, ally or agree to a truce. The player can fund a house independently for a freight bonus when their routes share a port. Red Reef, Mist Eels and Broken Masts patrol parts of the same network. The simulation advances with voyages and commits on arrival.

## 八位船长 · Eight captains

船长的指令作用于出航舰队，驻舱者提高所在船的模块效能。每航次另选一位同行者，个人特长每航最多触发一次。比如让阿玛妮掌舵可以改善全队转向，让她同行则能在更远处、更大帆量下完成勘察。两职可以兼任。

Captain’s orders benefit the whole sailing line. A posted specialist strengthens one fitting. One travelling companion can trigger a personal talent once per voyage. Amani can improve steering as captain and help survey from farther out as companion on the same trip.

| 伙伴 · Crew | 船长指令 · Command | 擅长岗位 · Station | 同行特长 · Talent |
| --- | --- | --- | --- |
| 沈砚 · Shen Yan | 射程 · Range | 海图室 · Chartroom | 绘图，熟路提速或勘察获银 · Chart known routes for speed or survey for silver |
| 阿玛妮 · Amani | 舵效 · Helm | 裁风帆 · Racing sail | 探索，放宽勘察距离与帆量 · Widen the survey window |
| 伊内丝 · Inés | 缩短装填 · Reload | 重炮位 · Heavy guns | 格斗，决斗开局可重斩 · Open a duel with a heavy slash |
| 拉维 · Ravi | 炮角 · Firing arc | 货舱 · Hold | 烹饪，带香料有收入，否则首战有机会重置闪避 · Earn silver with spices or refresh a dodge in the first duel |
| 韩素允 · Han Soyun | 堵漏 · Hull repair | 泵舱 · Bilge pump | 造船，船体降至七成时抢修 · Patch a damaged hull at 70% or below |
| 娜蕾 · Nale | 航速 · Speed | 瞭望台 · Crow’s nest | 绘画，勘察增加信任 · Paint a survey for trust |
| 萨米尔 · Samir | 耐久 · Hull strength | 医务室 · Infirmary | 医术，决斗生命降至 35 或以下时治疗 · Heal at 35 HP or less in a duel |
| 凛 · Rin | 减少帆损 · Rig protection | 护甲带 · Plating | 针线，补缀破帆 · Mend damaged sails |

港口的船员志将航历和实践分开。外派一名闲置船员能积累航历，挂名同行却没用上特长便得不到实践。结案后，按委托条件安排当事人在出航船上驻舱。选好答复，日后回港取信，用来信所附的信物突破至四阶。详见[个人委托](STORY.md)和[修习规则](src/sim/training.mjs)。

Dispatching a free sailor builds experience. Practice requires using the talent. After the hearing, match a crew member to a commission, choose a reply and return for their letter. Its keepsake unlocks the final rank when the sailor has enough experience and practice.

## 海上、甲板、岛屿 · At sea, on deck and ashore

- **操帆与炮战。** 留意[天气](src/sim/weather.mjs)和洋流。大雨、台风或水龙卷靠近时，收帆能减轻索具压力。转舵让船侧对敌，左右炮各自装填。实心弹射程较远，链弹断帆，重炮近射威力强，装填也久。切舰后，原船继续作战。Sea conditions affect steering and rig strain. Reef in storms. Each broadside reloads independently. Use solid shot for reach, chain for sails and heavy rounds up close. Switch ships without resetting the fight.
- **接舷。** 帆损或船体损伤达到条件后逼近、抛钩。用格挡争取反击时机，闪避躲开重击。取胜能获得俘获奖励。终战夺取黑帆号还能找回航图原版。Close and grapple a disabled enemy. Guard, counter or dodge in the [duel](src/sim/duel.mjs). Boarding the Black Sail recovers the original chart.
- **海上奇遇。** [发现录](src/sim/discoveries.mjs)有 30 处奇迹、24 艘沉船和 28 处遗址。海上地点沿航道分布，优先抽未发现的地点。探险、瞭望台和同行者影响发现机会。遇见时要点调查或打捞。遗址提示可能在取宝回船后出现。沉船和遗址还有机会给舱位或甲板模块图纸。Look for 30 wonders, 24 wrecks and 28 ruins. Tap to inspect or salvage. Watch for ruins on returning from a successful expedition. Wrecks and ruins may grant fitting plans.
- **四岛潮印。** 探险航线上先勘察青标，再进入[三维岛屿](src/sim/shore.mjs)步行。找到两处线索，在潮沟开箱。涨潮可以先抛钩等水退。抵港读信后记入潮印，首次得 86 银，重访得 24 银。每港固定的潮印与随机出现的遗址分别记录。Survey the teal beacon, land and trace two clues to a tidal chest. At high water, hook the chest and wait nearby. On delivery the first seal at a port pays 86 silver and a repeat pays 24. Random ruins and the four campaign seals have separate records.

## 两卷的选择 · Consequences across two books

**双灯疑云**。在马六甲、长崎、会安取证后回泉州。最早的临约可以在终审时改签。公开潮表会降低往后进货价，交给领港人则提高探险报酬。

**四海归帆**。查案时即可登岛。结案且四印齐全，才可迎战黑帆号。敌舰半血换重炮，先解决旗舰仍需清除僚舰。首胜公开航图可让以后卖价最多提高 2 银，办学舍则让探险多得 28 银。再战保留第一次的决定。

**The Twin Lights** lets the player revise the provisional agreement at the Quanzhou hearing. Publish the tables for cheaper purchases or entrust them to pilots for exploration income. **The Homecoming** opens the Black Sail battle once the hearing and four seals are complete. Clear all hostile ships and reach port. Publishing the chart improves sales. Founding a school improves exploration rewards. A rematch preserves that choice.

## 素材与归属 · Sources and credits

- [白鹭引擎 · Egret 7.6.0](https://github.com/cnedwin/Egret_rebuild) 使用仓库共享副本，版本见 [inventory](engine-files.json)。引擎许可与第三方声明见 [LICENSE](vendor/LICENSE) 和 [NOTICE](vendor/NOTICE)。The gallery shares the engine snapshot listed in the inventory. Retain its licence and notices.
- [航海研究](RESEARCH.md)记录《大航海时代》系列、ATLAS、帆航与海事博物馆资料的出处和研究范围。本作的案件、船员、委托、商团及规则由本项目创作。The research notes distinguish reference material from original writing, characters, rules and world design.
- [港城立面](assets/harbour-walls.webp)为本作制作。16 格门窗、木构和灰泥墙面共用一张图，装入码头材质第 3–6 行。图像尚未到达时绘制简化窗格。The 16 original facade tiles occupy four rows of the quay atlas. Recessed panes remain visible while the artwork loads.
- [港口工艺图集](assets/harbour-craft.webp)为本作原创。16 格图案包含木雕、藻饰、铺面、瓦垄与石材，位于同一材质第 7–10 行。两张图分别加载，未到达时使用本地材质。栏杆、斗拱、绸缎和瓷罐另有立体结构。The original 16-tile craft sheet adds carved screens, shop interiors, roof courses and masonry to rows 7–10. Both sheets load independently over local surfaces. Balustrades, brackets, silk bolts and jars use solid geometry.
- [航海世家题字](assets/masthead.webp)为本作制作。靠港时先显示文字，题字异步替换。海印、货物插图、航行票据和罗经由引擎原生绘图部件绘制。The original title lettering loads independently of the controls. Native graphics draw the seal, merchandise, sailing orders and compass.
- 海图底图 `assets/straits.jpg` 与 `assets/earth.jpg` 使用 [Natural Earth 公有领域数据](https://www.naturalearthdata.com/about/terms-of-use/)离线绘制。坐标与港史来源见[航道](ROUTES.md)及[四港档案](STORY.md)。The chart uses public-domain Natural Earth geography. The route and story notes document port coordinates and historical sources.
- 船只、港镇、海面、岛屿和人物网格由[场景代码](src/view/)生成。角色绘像 `crew.jpg`、`harbour-folk.jpg` 与面部材质图集 `complexion.jpg`、`companions.jpg` 为本作生成。Ships, towns, sea, islands and character meshes are procedural. The portrait and face texture atlases were created for this project.
- [音乐与音效](src/audio.mjs)为本作使用 Sound 生成的航行主题 `sail.m4a`、炮响 `fire.m4a` 和兵刃声 `steel.m4a`。Sound generated the sailing theme, cannon fire and blade effects for this game.

## 环球志 · World atlas

[航道表](ROUTES.md)把 28 个港口连为 48 条双向直航线。海岸为现代 Natural Earth 数据，港位含 GeoNames 地名资料，归属及许可见表。海图按跨日期变更线的最短经差连续展开。近岸采用程序化地形和浓缩地标，海战用压缩距离。经过港口与实际靠港分开，长程贸易补助每件上限 18 银。游戏季节影响海外天气抽样。

12 个海外航区各有一对港口和一支虚构的海盗团。商团沿航线相遇，海盗在双港间巡航。海外护航优先迎击当地舰队。若其巡航点远离玩家时，玩家受托在局部战场迎击。失利或弃航不会结算出航收益。原四港查案保留独立的契约和潮印记录。

每份船图都按现有龙骨制作，帆饰、索具与上装随航区变化，速度、舵效、耐久、齐射及射程有不同取舍。向导和船图不会改变原有船员的成长记录。两套新图集仅在首次打开环球海图和海外人物卡时按需读取。游戏存档从 v5 升到 v6，价格矩阵逐港迁移，六项旧纪录位于快船榜开头的六个存档位置。

The [world routes](ROUTES.md) use modern coastlines, with landmarks, ships and trades drawn from several historical eras. See [port sources and fictional elements](CULTURES.md). The world clock advances at sea. Local 3D scenes use compressed distances. A regional escort can take the player to a bounty encounter outside the direct track. New sails and rigging use the existing hulls, with reversible handling changes. Maps and guide portraits load on demand.
