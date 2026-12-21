// Each order asks for actions already available to every profession. Only
// the corresponding boss can supply marks. The three inscriptions belong to
// the same seal and are unlocked in order on separate victories.
export const OATHS = [
  {
    id:'trial-union', mapId:'trial', name:'合锋', seal:'双芒印',
    goal:'法宝、职业技各命中镇将，再取胜。',
    hint:'选中镇将，等他靠近再连用两招。顺序不限。',
    marks:{relic:'法宝', skill:'职业技'},
    verses:[
      '青禾把两道刃痕拓在同一张纸上，一长一短，恰似燕尾。',
      '新卒照着燕尾练合击，落在沙地上的脚印渐渐排成了行。',
      '今夜换防，两队人马一进一出，营门的铜铃一声也没响。'
    ]
  },
  {
    id:'trial-steel', mapId:'trial', name:'藏锋', seal:'素心印',
    goal:'只用普攻击败镇将。',
    hint:'法宝、职业技和怒技可以清兵，别让余波碰到镇将。',
    marks:{basic:'普攻'}, basicOnly:true,
    verses:[
      '镇将在兵架上留下了一把没开刃的旧剑。',
      '捡剑的小卒看见剑柄磨得发亮，掌心恰好能扣住那处凹痕。',
      '旧剑又挂回了原处。兵架旁多了一排大小不一的木剑。'
    ]
  },
  {
    id:'trial-shadow', mapId:'trial', name:'踏影', seal:'飞燕印',
    goal:'避开镇将一招，全程无伤取胜。',
    hint:'镇将首次蓄力或受击后，小兵的刀也要躲。落刀时站在圈外。',
    marks:{dodge:'避招'}, noHit:true,
    verses:[
      '镇将大刀劈下，斩落了斜照在地上的半截旗影。',
      '青禾在旗影尽处钉下木桩，教新卒算准让步的时机。',
      '春燕来营衔泥，竟把那根木桩当作歇脚处。'
    ]
  },
  {
    id:'pass-banner', mapId:'pass', name:'借风', seal:'回澜印',
    goal:'回风幡累计三次命中阵主后取胜。',
    hint:'在行囊装备回风幡，贴近阵主起幡。可分次累计。',
    marks:{wind:'幡击'}, target:3,
    verses:[
      '关楼上那面残旗，第一次与回风幡朝同一边飘。',
      '守卒拆下残旗，才发现夹层里缝着一张归乡的路图。',
      '铁匠照图刻下路牌。旗子破得再厉害，驿卒也认得回家的路。'
    ]
  },
  {
    id:'pass-gust', mapId:'pass', name:'穿阵', seal:'流云印',
    goal:'避过突进与回风三叠，再击败阵主。',
    hint:'横移躲突进，纵移避开三处风眼。两招可跨轮完成。',
    marks:{dash:'突进', crosswind:'三叠'},
    verses:[
      '山道留下一列错开的马蹄印，险处总有两步横挪。',
      '新来的驿卒学会了那两步，说背上的急信再也不会打湿。',
      '最后一封急信送达后，铜关头一次收到了家书。'
    ]
  },
  {
    id:'pass-fury', mapId:'pass', name:'鸣雷', seal:'霆击印',
    goal:'以怒技最后一击斩落阵主。',
    hint:'满怒后留招。阵主残血时停下追击，看准前摇再出手。',
    marks:{finish:'怒技收尾'},
    verses:[
      '关内雷声渐歇，老更夫敲了第三下梆子。',
      '他拾到半面裂鼓，蒙上新皮后，竟也能敲出山雷的声响。',
      '守卒把鼓搬上城楼，每当车队平安过关，便敲三声。'
    ]
  },
  {
    id:'ford-eye', mapId:'ford', name:'定潮', seal:'澄心印',
    goal:'在潮环内圈避过一击，再胜断潮君。',
    hint:'第二招是回潮空心阵。贴近首领，整个人站进青圈。',
    marks:{eye:'入潮心'},
    verses:[
      '渡船的锚绳拖过河底，带上来一粒透明的石子。',
      '舟工把石子嵌在舵柄上，掌心定住，船头也就定住了。',
      '江面起雾那天，最小的学徒独自把船送到了对岸。'
    ]
  },
  {
    id:'ford-bank', mapId:'ford', name:'逐浪', seal:'远帆印',
    goal:'退到潮环外避击，职业技命中断潮君并取胜。',
    hint:'首招后先拉开距离。避开河岸障碍，越过最外缘。',
    marks:{bank:'出外环', skill:'职业技'},
    verses:[
      '丹霞渡最外一道浪头，冲上岸一截朱红的船桨。',
      '失散的兄弟都说认得这桨，一个认得漆色，一个认得刀痕。',
      '破桨挂在渡头，往后每有失物，便有人送到桨下。'
    ]
  },
  {
    id:'ford-break', mapId:'ford', name:'截流', seal:'断水印',
    goal:'打断潮祭引流，再击败断潮君。',
    hint:'潮环过后近身，留法宝和职业技，在潮祭蓄力时集中打断。',
    marks:{interrupt:'断潮祭'},
    verses:[
      '潮祭声断的一刻，河底传来一阵极细的铜铃声。',
      '潜水的舟工捞起一只铃，铃舌上系着早年渡船的木牌。',
      '老渡船重新下水。如今人们听铃声认船，雾里也不误渡。'
    ]
  },
  {
    id:'siege-post', mapId:'siege', name:'据隅', seal:'星垒印',
    goal:'在青色阵眼躲过十字火线，再胜镇门将。',
    hint:'三烽追爆后靠向左上或右下。十字落地时站进青圈。',
    marks:{post:'守阵眼'},
    verses:[
      '城角两座石墩隔火相望，各留下一道新凿的刻痕。',
      '守夜人沿刻痕牵起长绳，带着城里的人摸黑走过火线。',
      '从此城角常备两卷麻绳，年年更换，从无缺漏。'
    ]
  },
  {
    id:'siege-break', mapId:'siege', name:'夺令', seal:'止戈印',
    goal:'打断镇将军令，再击败镇门将。',
    hint:'躲过十字后回身。攒好怒气，在军令蓄力时一并打出。',
    marks:{interrupt:'断军令'},
    verses:[
      '镇将的号角只响了半声。城下的援军等到日落才散。',
      '第二天，城门口整整齐齐码着一捆解下的枪头。',
      '伯衡收了这批铁，赶在春耕前打出第一批新犁。'
    ]
  },
  {
    id:'siege-unity', mapId:'siege', name:'三才', seal:'定疆印',
    goal:'法宝、职业技、怒技各中镇门将，不用药取胜。',
    hint:'清兵时蓄怒。进入首领战后，回春散和回春丹都要留住。',
    marks:{relic:'法宝', skill:'职业技', rage:'怒技'}, noMedicine:true,
    verses:[
      '外城的城砖上，三种兵器留下的印痕交在一处。',
      '石匠把交点刻成一颗星，沿三道刻痕标出关、渡、城。',
      '新路碑立在西岐东门。青禾在碑背添了四个字，往来平安。'
    ]
  }
];
