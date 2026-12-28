# 航海世家 · 航海游戏研究笔记

目的在于回答一艘船、一名伙伴和一次航行如何彼此改变。本篇记录公开可核验的事实和据此作出的取舍。原创设计见 [航程设计](DESIGN.md)。页码按 PDF 阅读器计。没有把原作代码、图像、音轨、角色或事件表打进工程。

## 先把《Ⅱ》的版本分开

[光荣特库摩历代年表](https://www.gamecity.ne.jp/uw35th/history.html) 将初代、1993 年《Ⅱ》、1996 年《Ⅲ》和 1997 年《外传》分列。[外传](https://www.gamecity.ne.jp/products/products/ee/Rldaigai.htm)有自己的两位主角。核对《Ⅱ》时以 [Steam 日文复刻说明书](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/628170/manuals/Daikoukai2.pdf)和[任天堂日版 SFC 说明](https://www.nintendo.co.jp/wii/vc/vc_dkj2/vc_dkj2_01.html)为主。[New Horizons](https://www.nintendo.com/en-gb/Games/Super-Nintendo/Uncharted-Waters-New-Horizons-836923.html)是海外名。不要把不同移植版的事件、时限、译名直接拼在一起。例如 PC 说明书第 10 页结束时限写 1551 年 1 月，[Wii U VC 手册第 7 页](https://www.nintendo.co.jp/data/software/manual/WUP-N-JBQJ-JPN.pdf#page=7)写 1554 年 1 月。这里只能确认两份文档有差异，未经两个程序分别跑到截止日。

| 校验问题 | 查到的设计 | 对新作的约束 |
| --- | --- | --- |
| 为什么要起航 | 1520 年开局。六人中有寻国、绘图、寻黄金乡、复仇、讨伐、寻亲等不同动机。冒险、海盗和交易名声各有门路。详见原手册第 2、9–12 页及[流程](https://www.nintendo.co.jp/wii/vc/vc_dkj2/vc_dkj2_04.html)。 | 一个海域容纳几种私人目标，主线进度不强迫玩家只会开炮。 |
| 怎样让同伴值得留下 | 有薪金和经历，测量、会计、炮术等专长有实际用途。普通水手需要在操船、瞭望、甲板之间分工。第 13、23 页和[航海士](https://www.nintendo.co.jp/wii/vc/vc_dkj2/vc_dkj2_07.html)。 | 把岗位影响显示在装船前，航后让同伴对选择有所回应。 |
| 怎么花第一桶金 | 贸易影响行情，商业和工业投资影响不同层面。船厂能改舱、炮、像和船名，新造还涉及时间材料。第 15–18、26 页及[投资](https://www.nintendo.co.jp/wii/vc/vc_dkj2/vc_dkj2_05.html)、[设施](https://www.nintendo.co.jp/wii/vc/vc_dkj2/vc_dkj2_08.html)。 | 拆开港口建设、信任、船体、图纸、实装成本。一次交易也应该改变下一次报价。 |
| 为什么还要去偏僻海岸 | 上陆、补给、村落交涉、报告发现物、测绘履约各有条件和回报。第 15–18 页及[上陆](https://www.nintendo.co.jp/wii/vc/vc_dkj2/vc_dkj2_09.html)。 | 人是海图知识的共同作者。只有交回线索、改变航路，探险才有第二段价值。 |
| 如何将战略带入战斗 | 编队最多十艘，要给分舰任命船长。海上接敌方位影响初始战位。战斗里操纵旗舰，僚舰听信号。六角格移动与舷炮、接舷、决斗分别处理，旗舰失守也能结束战斗。第 19–22 页及[交涉](https://www.nintendo.co.jp/wii/vc/vc_dkj2/vc_dkj2_10.html)、[指令](https://www.nintendo.co.jp/wii/vc/vc_dkj2/vc_dkj2_11.html)、[决斗](https://www.nintendo.co.jp/wii/vc/vc_dkj2/vc_dkj2_12.html)。 | 保留抢位、左右舷、帆损和战前准备的意义。玩家要求的实时自由切舰属于新设计。 |

实看了 [Steam 发行页](https://store.steampowered.com/app/628170/?l=japanese)约 48 秒的官方剪辑，仅看画面。约 12.5 秒为地图上的选人，17–21 秒为港口交谈、船和市场，25 秒见海上报告，约 30–37 秒依次可辨对话、船群、炮击和决斗。可借鉴的是视角变化时仍有清楚的信息重心。剪辑不能推断连续航行的手感、耗时和音效。辅查[玩家流程](https://gcgx.games/dkj2/chart/)和[攻略建议](https://gcgx.games/dkj2/advice)。[DOS](https://www.bilibili.com/video/BV1gr4y1b7jM/) 与 [SS](https://www.bilibili.com/video/BV1Zy4y1B7Ao/) 玩家视频只核到页面信息，未当作已看实机。资料范围不等于全平台全剧情穷举。

## 系列如何变，ATLAS 补什么

- [系列史](https://www.gamecity.com.tw/uw35th/tch/history.html)里初代把情报、经商、编队串起来。《Ⅳ》的[航行说明](https://www.gamecity.ne.jp/manual/dk4HeN38/jp/2940.html)同时表达船向与帆向，[地方舰队](https://www.gamecity.ne.jp/manual/dk4HeN38/jp/3700.html)让伙伴承担独立职责。新作应能在远景仅凭桅帆认船，切走后原船仍有事做。
- [Online 自定义造船更新](https://www.gamecity.ne.jp/dol/topics_cms/update/6292.html)合并多种新造入口并降低起步要求。启示是第一艘船即可改，深度留给搭配。《Ⅴ》的[航海士与列传](https://www.gamecity.ne.jp/d5/niconico/system1.html)把技能、编组、人物故事相连。[起源船舶指南](https://guide.floor.line.games/UWO/zh_TW/detail/1111111111111111114)可交叉看船型与零件。
- [ATLAS 官方介绍](https://store.steampowered.com/app/834910/ATLAS/)给出造船、雇员和大世界的关系。[开发者问答](https://store.steampowered.com/news/posts/?appids=834910&enddate=1663706327&feed=steam_community_announcements)明确传统船和模块船并存。前者强调船板、帆、炮门等自由摆放，后者强化专职舰队。[526.08](https://steamcommunity.com/games/834910/announcements/detail/3002194240305426824)显示船舷和中段模块，[530.05](https://steamcommunity.com/games/834910/announcements/detail/2904249826492547515)区分模块容量与帆点数。新作采用有形的安装位、拆装预览和职责差异，避开手机上逐块放板的繁琐。
- [早期更新记录](https://store.steampowered.com/news/posts/?appids=834910&enddate=1549502009&feed=steam_community_announcements)涉及手动调帆，[玩家讨论](https://steamcommunity.com/app/834910/discussions/0/1742229167208874037/)补充掌舵时如何调动 NPC。新作把船长有限的注意力留给转舵、帆量、换弹和开火时机，先让水手自动修帆角。没有实测 ATLAS 各历史补丁的数值。
- 《Ⅲ》在[玩家的入门记录](https://w.atwiki.jp/offlinedaikoukai/pages/20.html)和[交叉记录](https://w.atwiki.jp/gcmatome/pages/131.html)里突出查找线索、找资助人再远征。此处按二手材料处理。《Ⅳ》[船舶资料](https://www.gamecity.com.tw/manual/d4wpkHD/2900.html)还可见仓位影响补给。《Ⅵ》在[年表](https://www.gamecity.ne.jp/uw35th/history.html)中明确关联造城、雇佣、培养、组队。三者合起来给出一个值得验证的问题，玩家会不会为一个人或一件线索，主动改装已经够用的船？

## 史料和自然约束

- [西班牙商船圣迭戈改装为军舰](https://www.nationalmuseum.gov.ph/our-collections/maritime-and-underwater-cultural-heritage/treasures-of-san-diego/)和[加利恩船史](https://exploration.marinersmuseum.org/watercraft/galleon/)支持将西班牙重装型做成同船系特化。[荷兰海事馆](https://www.hetscheepvaartmuseum.nl/collectie/artikelen/701/het-fluitschip-vrachtschip-van-de-17e-eeuw)介绍了福禄特货船。[韩国资料](https://encykorea.aks.ac.kr/Article/E0001833)和[早期记载](https://sillok.history.go.kr/popup/print.do?gubun=kor&id=kca_11302005_001)应分年代看。[郑和航行](https://en.chinaculture.org/created/2005-09/16/content_73017.htm)早于这些晚期船型，[宝船尺度仍有争议](https://his.swu.edu.cn/info/1220/3474.htm)。因此选用架空世界，按识别度压缩尺度，不声称同年并存、按考古原样复建或龟船全覆铁。
- [RYA 帆航](https://www.rya.org.uk/training/do-you-know-your-points-of-sail/)解释迎风禁区和抢风转向。[瓦萨博物馆](https://www.vasamuseet.se/en/explore/history-of-the-ship-vasa/the-war-machine)可核炮与弹的用途。游戏保留实心弹伤船、链弹伤索帆。重炮需炮位与更长装填，独立于基础弹种。
- [东非海岸贸易遗址](https://whc.unesco.org/en/list/144)和[加罗林群岛的领航与造舟传统](https://ich.unesco.org/en/RL/carolinian-wayfinding-and-canoe-making-01735)提供交流与传承的视角。人物为虚构个体，身份和职业不绑定，不把当地人早已知道的地方说成无人发现。
- [NOAA 红树林](https://floridakeys.noaa.gov/plants/mangroves.html)、[海草床](https://sanctuaries.noaa.gov/visit/ecosystems/seagrass.html)、[浅水珊瑚礁](https://www.fisheries.noaa.gov/national/habitat-conservation/shallow-coral-reef-habitat)、[生物发光](https://oceanservice.noaa.gov/facts/biolum.html)、[USGS 玄武岩](https://volcanoes.usgs.gov/volcanic_ash/glossary/basalt.html)用于选择地貌和生境。游戏世界里的色带、鱼群和鸟群只提供线索，无现实导航用途。
