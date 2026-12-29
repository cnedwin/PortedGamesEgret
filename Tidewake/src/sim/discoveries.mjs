// The places are drawn from real sea routes. The objects and the sailors'
// accounts in the logbook are original fiction, not historical artefacts.
import { culture } from './cultures.mjs';
import { route, locate, ports } from './routes.mjs';
import { nearestOnRoute } from './world.mjs';

const entries = [
  [
    ['台湾海峡', 'Taiwan Strait'],
    ['银潮倒悬', 'Silver tide'],
    ['云隙间的日光照进鱼群，银潮沿船底向天上游去。', 'A shoal in a shaft of sunlight seemed to swim up into the sky.'],
    ['银鳞拓片', 'Scale print'],
  ],
  [
    ['东海', 'East China Sea'],
    ['鲸歌回廊', 'Whale choir'],
    ['鲸群轮流浮出水面，领鲸背上留着月牙形的白斑。', 'One whale after another surfaced. The leader wore a white crescent.'],
    ['鲸歌手谱', 'Songbook'],
  ],
  [
    ['九州西岸', 'Western Kyushu'],
    ['五色海雾', 'Prism mist'],
    ['回港的帆影穿过虹霓，白帆上依次掠过五道颜色。', 'Homebound sails picked up five colours in a bow of mist.'],
    ['虹帆绘卷', 'Iris scroll'],
  ],
  [
    ['南海北部', 'Northern South China Sea'],
    ['风眼双虹', 'Twin bows'],
    ['骤雨将尽，两道虹的尽头都落在同一只白鸟背上。', 'The shower cleared. Two rainbows met on the back of one white bird.'],
    ['双虹绢画', 'Silk miniature'],
  ],
  [
    ['会安外海', 'Off Hội An'],
    ['夜潮星瀑', 'Falling stars'],
    [
      '浪头在暗处碎成蓝光，掌舵人把航迹拓成一幅星图。',
      'Blue light broke in the wake. The pilot drew its trail as a star chart.',
    ],
    ['星潮图', 'Luminous chart'],
  ],
  [
    ['南海南部', 'Southern South China Sea'],
    ['金翼浮岛', 'Golden wings'],
    [
      '海面升起一片金色小岛，直到群鳐转向才露出水道。',
      'A golden island rose. A school of rays turned and the sea opened up.',
    ],
    ['鳐影画册', 'Ray sketches'],
  ],
  [
    ['新加坡海峡', 'Singapore Strait'],
    ['千帆蝶阵', 'Sails of silk'],
    ['一群迁飞的彩蝶在帆索间歇脚，退潮后又向南飞去。', 'Butterflies rested among the stays, then flew south on the ebb.'],
    ['蝶翼样绣', 'Wing embroidery'],
  ],
  [
    ['马六甲海峡', 'Malacca Strait'],
    ['红日浮桥', 'Bridge of fire'],
    ['落日将粼粼水面连成一条赤金的路，直通远处的船灯。', 'The sunset laid a copper path from the bow to a faraway lantern.'],
    ['赤金漆片', 'Lacquer panel'],
  ],
  [
    ['福建外海', 'Off Fujian'],
    ['沉瓷船', 'The porcelain wreck'],
    [
      '一摞青瓷还叠在舱底，碗底的窑印被鱼卵封住。',
      'Celadon bowls still stood in a stack. Fish eggs covered the kiln marks.',
    ],
    ['窑印盖碗', 'Kiln-marked bowl'],
  ],
  [
    ['东海北部', 'Northern East China Sea'],
    ['覆舟丸', 'The broken keel'],
    ['打捞的舵叶里夹着一封没寄出的家书和一枚铜钱。', 'A rudder blade held an unsent letter and a single copper coin.'],
    ['海纹铜钱', 'Wave coin'],
  ],
  [
    ['越南中部外海', 'Central Vietnam'],
    ['靛帆遗舱', 'The indigo hold'],
    ['朽烂的木箱里只剩下一团靛蓝和防潮封蜡。', 'The rotten chest held a lump of indigo and a wax seal.'],
    ['靛商封蜡', 'Indigo seal'],
  ],
  [
    ['马来半岛东岸', 'Eastern Malay Peninsula'],
    ['沉香货舱', 'The scented wreck'],
    [
      '船底压舱的旧香木沾水仍有幽香，切口留着船主的商记。',
      'Sunken timber still carried the fragrance and mark of its trader.',
    ],
    ['沉香木牌', 'Agarwood tally'],
  ],
  [
    ['泉州', 'Quanzhou'],
    ['废灯窑', 'Beacon kiln'],
    ['旧窑壁上有两道试火痕，正好对着海上的两座灯塔。', 'Twin scorch marks in a kiln lined up with the beacons.'],
    ['青釉灯盏', 'Celadon lamp'],
  ],
  [
    ['马六甲', 'Melaka'],
    ['珊瑚旧仓', 'Coral storehouse'],
    ['退潮露出旧仓石阶。石缝里躺着一枚称香料的铜砝码。', 'The ebb uncovered a staircase and a bronze weight for spices.'],
    ['花纹铜衡', 'Spice weight'],
  ],
  [
    ['长崎', 'Nagasaki'],
    ['玄岩旧坞', 'Basalt drydock'],
    ['临海石壁留下修船的槽线，工匠据此描回一副旧船骨。', 'A shipwright traced an old hull from grooves in the rock face.'],
    ['船骨墨样', 'Hull drawing'],
  ],
  [
    ['会安', 'Hội An'],
    ['河口染坊', 'Estuary dyeworks'],
    ['一排废弃的染缸里长出了红树，根须下藏着半块印花版。', 'Mangroves rooted in the vats. Half a printing block lay below.'],
    ['木刻花版', 'Cloth stamp'],
  ],
];
// Saved IDs 12..39 always point to the port with index id-12. Keep the
// discoveries separate from the harbour quest so neither reveals its answer.
// Titles, personal notes (following the speaker's name), keepsakes.
const shore = [
  [
    ['旧绳道', '潮水把搓绳石磨出了三道槽。', '三股绳结'],
    ['Old ropewalk', 'Three grooves in the braiding stone.', 'Triple knot'],
  ],
  [
    ['柚木船台', '斜坡上的孔距，刚好合一把旧钻。', '造船弓钻'],
    ['Teak slipway', 'An old drill fits the holes on the ramp.', 'Bow drill'],
  ],
  [
    ['胡椒税亭', '秤梁底下刻着末班船离岸的时刻。', '胡椒秤梁'],
    ['Pepper toll', 'Last sailing, notched under the scales.', 'Balance beam'],
  ],
  [
    ['海堡灯室', '镜背留着前任守灯人的指印。', '烟熏灯镜'],
    ['Lamp room', 'The last keeper left a print on the lens.', 'Smoked lens'],
  ],
  [
    ['熏香台', '最旧的灰里混着一粒金色树脂。', '金脂香泪'],
    ['Incense court', 'One golden tear of resin amid the ash.', 'Amber resin'],
  ],
  [
    ['旧引水渠', '第一场雨替石匠描出了水路。', '引水渠图'],
    ['Rain channel', 'The first rain traced a mason’s plan.', 'Cistern sketch'],
  ],
  [
    ['拱门作坊', '半只灰泥模里，压着一串珠痕。', '珠纹灰模'],
    ['Arch workshop', 'A bead string left its mark in plaster.', 'Plaster cast'],
  ],
  [
    ['礁标望楼', '两孔相叠，礁外的水路就清楚了。', '双孔望板'],
    ['Reef lookout', 'Align both holes to see the reef pass.', 'Sighting board'],
  ],
  [
    ['坡地果窖', '架底一枚木签，还记着那年的风向。', '风向木签'],
    ['Hill cellar', 'A vine tag bears last season’s winds.', 'Wind tally'],
  ],
  [
    ['旧晒网场', '网坠一字排开，大小正好排成音阶。', '七音网坠'],
    ['Net yard', 'The old sinkers ring out a scale.', 'Singing sinkers'],
  ],
  [
    ['花砖画室', '破砖拼出一截从未画完的海岸。', '海湾砖稿'],
    ['Tile studio', 'Broken tiles trace an unfinished coast.', 'Bay tile study'],
  ],
  [
    ['桥下木行', '涨潮刚好没过木排上的旧水线。', '木排量尺'],
    ['Canal depot', 'High tide reaches an old raft mark.', 'Raft measure'],
  ],
  [
    ['皂坊冷池', '池底的橄榄枝，是旧皂模的印子。', '橄榄枝模'],
    ['Soap cistern', 'An olive sprig stamped by a soap mould.', 'Olive stamp'],
  ],
  [
    ['石锚棚', '锚眼里系的亚麻绳，还留着绳结。', '亚麻锚结'],
    ['Anchor shed', 'A linen knot in the old anchor eye.', 'Anchor knot'],
  ],
  [
    ['雪松肋棚', '顺着满墙钉孔，认出一艘旧炮舰。', '肋骨样板'],
    ['Cedar loft', 'Nail holes trace an old gunship.', 'Rib pattern'],
  ],
  [
    ['砌石坡道', '石头上两只小手印，一只是学徒的。', '双掌拓印'],
    ['Mason’s ramp', 'Two handprints. One was a pupil’s.', 'Palm rubbing'],
  ],
  [
    ['上城鼓坊', '轻轻碰一下，旧地板就替你打拍子。', '鼓点谱页'],
    ['Drum loft', 'Tap a board and the floor keeps time.', 'Rhythm sheet'],
  ],
  [
    ['山麓皮坊', '浸槽背后还藏着皮匠的第一个印记。', '初制烙铁'],
    ['Hide yard', 'A first maker’s mark behind the vat.', 'First brand'],
  ],
  [
    ['山腰机房', '铃绳磨出的小沟，顺坡直指海港。', '铜铃舌'],
    ['Lift house', 'A groove from the bell rope points to sea.', 'Bell clapper'],
  ],
  [
    ['旧观鸟台', '在最早的潮线边，找到一枚鸟足印。', '鸟足泥印'],
    ['Bird hide', 'A webbed print by the first tide mark.', 'Clay footprint'],
  ],
  [
    ['绯红染池', '最深一层红色，藏在垫缸的石头下。', '染匠色石'],
    ['Scarlet vat', 'The deepest red was under the vat.', 'Crimson stone'],
  ],
  [
    ['回浪观台', '缺口对准了两道涌浪相遇的地方。', '刻浪木板'],
    ['Swell notch', 'The gap frames two swells meeting.', 'Swell carving'],
  ],
  [
    ['起重滑台', '滚轮内圈刻了一串码头工的名字。', '绳轮名录'],
    ['Hoist ramp', 'A list of dockhands inside the wheel.', 'Riggers’ roll'],
  ],
  [
    ['观星石圈', '石缝间，最后一颗星刚好落进海里。', '落星贝绘'],
    ['Star court', 'The last star sets between two stones.', 'Star shell'],
  ],
];

// Append only. Each row pins one original tale to a measured position on
// an audited passage: [from, to, fraction, visual, Chinese, English].
// The names of basins and coasts correspond to those positions in ROUTES.md.
const offshore = [
  [
    0,
    4,
    0.8,
    0,
    ['吕宋西岸', '飞银过弦', '鱼群越过船弦，给蕉麻缆缀了一圈亮鳞。', '银鳞缆环'],
    ['West of Luzon', 'Silver leap', 'The shoal left bright scales on the abacá line.', 'Silver rope ring'],
  ],
  [
    3,
    4,
    0.5,
    10,
    ['南海', '压舱染箱', '一只漂起的染箱，夹层还压着会安的布样。', '双城布样'],
    ['South China Sea', 'Dyer’s chest', 'A Hội An swatch in the false bottom of a chest.', 'Two-port swatch'],
  ],
  [
    1,
    5,
    0.8,
    2,
    ['爪哇海', '雨弓张帆', '远处的皮尼西正从一弧彩雾底下穿过。', '虹下帆影'],
    ['Java Sea', 'Pinisi arch', 'A pinisi crossed beneath a bow of coloured mist.', 'Pinisi sketch'],
  ],
  [
    4,
    5,
    0.8,
    11,
    ['望加锡海峡', '失散的龙骨', '断龙骨两头都刻着一样的木匠记号。', '柚木匠记'],
    ['Makassar Strait', 'Parted keel', 'Both ends of the broken keel bore one mark.', 'Teak signature'],
  ],
  [
    1,
    7,
    0.5,
    5,
    ['孟加拉湾南部', '季风黑翼', '第一阵季风吹过，群鳐在横浪间一齐转身。', '风翼笔记'],
    ['Bay of Bengal', 'Monsoon wings', 'The first gust turned a school of rays as one.', 'Ray field notes'],
  ],
  [
    1,
    6,
    0.8,
    8,
    ['斯里兰卡西南', '失秤椒船', '翻船的陶罐里，装着一套防锈石砝码。', '胡椒石衡'],
    ['Off Sri Lanka', 'Pepper jars', 'A set of stone weights inside a wrecked jar.', 'Stone weights'],
  ],
  [
    6,
    7,
    0.5,
    7,
    ['印度半岛南端', '暮水金针', '金光穿过缆圈，像有根针在给海面缝边。', '金线绣边'],
    ['Cape Comorin', 'Sun needle', 'Sunlight threaded a loop and sewed up the sea.', 'Gilt edging'],
  ],
  [
    6,
    8,
    0.5,
    4,
    ['阿拉伯海', '夜航星沙', '船桨带出一把蓝光，在掌心熄灭。', '夜桨速写'],
    ['Arabian Sea', 'Oar of light', 'Blue sparks from an oar died in my palm.', 'Blue oar study'],
  ],
  [
    6,
    9,
    0.8,
    10,
    ['亚丁湾东口', '湿咖啡舱', '舱盖上几行歪斜的字，记着咖啡的去处。', '摩卡货票'],
    ['Gulf of Aden', 'Coffee hold', 'A damp hatch listed every buyer of the coffee.', 'Mocha bill'],
  ],
  [
    7,
    10,
    0.8,
    0,
    ['西印度洋', '珠链洄游', '舷侧的鱼影首尾相连，仿佛基尔瓦的珠串。', '银鱼珠链'],
    ['Indian Ocean', 'Bead shoal', 'The fish drew a Kilwa necklace round the hull.', 'Fish beadwork'],
  ],
  [
    8,
    9,
    0.2,
    9,
    ['阿曼外海', '熏香舵', '舵柄挂着小小香盒，盒盖内画了两座堡。', '双堡香盒'],
    ['Off Oman', 'Resin helm', 'A tiller bore a scent box painted with two forts.', 'Fort perfume box'],
  ],
  [
    9,
    10,
    0.2,
    2,
    ['非洲之角', '岬角雨门', '薄雾抬起时，一道虹正好横在岬角上。', '雨门水彩'],
    ['Horn of Africa', 'Mist gate', 'The mist lifted a rainbow over the cape.', 'Cape watercolour'],
  ],
  [
    10,
    11,
    0.5,
    8,
    ['莫桑比克海峡', '散珠沉舟', '沉船小罐里只剩一枚穿了双孔的蓝珠。', '双孔蓝珠'],
    ['Mozambique Channel', 'Bead jar', 'One blue bead with twin holes in a sunken jar.', 'Twin-eyed bead'],
  ],
  [
    11,
    12,
    0.8,
    1,
    ['非洲南端外海', '岬南鲸息', '一排鲸息接连升起，远看像山巅的云瀑。', '鲸息云图'],
    ['South of Africa', 'Whale clouds', 'Whale spouts rose like cloud over a mountain.', 'Spout chart'],
  ],
  [
    12,
    13,
    0.2,
    10,
    ['非洲西南岸', '藤箱归潮', '空葡萄筐漂回沉船，藤条间卡着一封信。', '藤间情书'],
    ['Southwest Africa', 'Vine baskets', 'A drifting fruit basket held a love letter.', 'Basket letter'],
  ],
  [
    12,
    20,
    0.5,
    4,
    ['南大西洋', '碎星鼓点', '浪尖的光忽明忽灭，船员跟着敲起手鼓。', '浪光鼓谱'],
    ['South Atlantic', 'Starlit beat', 'A drummer matched the sparks on the waves.', 'Wake rhythm'],
  ],
  [
    13,
    14,
    0.5,
    3,
    ['塞内加尔外海', '双弧渔网', '两道长虹弯成网，似要捞起天边的渔船。', '双弧网结'],
    ['Off Senegal', 'Sky seine', 'Twin bows seemed to net the fishing fleet.', 'Seine knot'],
  ],
  [
    13,
    20,
    0.5,
    8,
    ['赤道大西洋', '陶埙沉舱', '风吹过打捞上来的陶罐，舵手跟着哼唱。', '风鸣陶埙'],
    ['Equatorial Atlantic', 'Singing jar', 'The pilot hummed along with a salvaged jar.', 'Clay whistle'],
  ],
  [
    14,
    15,
    0.8,
    11,
    ['英吉利海峡', '沉排木签', '每根浮起的船木上都有一座不同的桥。', '桥纹木签'],
    ['English Channel', 'Lost raft', 'A different bridge on every floating timber.', 'Bridge tally'],
  ],
  [
    14,
    16,
    0.5,
    7,
    ['西地中海', '铜海落日', '水面映着整片铜光，白帆像一把刻刀。', '铜海刻版'],
    ['West Mediterranean', 'Copper sea', 'A white sail cut a line through copper light.', 'Sea engraving'],
  ],
  [
    16,
    17,
    0.5,
    8,
    ['西西里海峡', '沉瓮之印', '破瓮把手内侧，藏着一枝细细的橄榄叶。', '橄榄叶陶印'],
    ['Strait of Sicily', 'Oil amphora', 'An olive leaf stamp under a broken handle.', 'Olive clay seal'],
  ],
  [
    14,
    17,
    0.8,
    4,
    ['东地中海', '浮灯星路', '船尾蓝光和亚历山大的灯火在梦中相接。', '浮灯海图'],
    ['East Mediterranean', 'Drifting lamps', 'I dreamt our wake joined the lights of Alexandria.', 'Lamp chart'],
  ],
  [
    14,
    18,
    0.5,
    10,
    ['北大西洋', '蓝砖残箱', '漂箱里蓝白两块花砖，拼成一头海兽。', '海兽花砖'],
    ['North Atlantic', 'Tile wreck', 'Two rescued tiles made a sea monster.', 'Serpent tile'],
  ],
  [
    15,
    18,
    0.5,
    2,
    ['北大西洋', '西行彩雾', '一条船影没入水雾，又从彩虹的另一端驶出。', '雾中船影'],
    ['North Atlantic', 'Westward mist', 'A sail vanished in mist and came out in colour.', 'Sail in mist'],
  ],
  [
    14,
    20,
    0.5,
    0,
    ['佛得角西面', '鳞光星盘', '银鳞追着船首打转，活像一面飞旋的星盘。', '鱼纹星盘'],
    ['West of Cabo Verde', 'Silver astrolabe', 'The shoal spun like an astrolabe at the bow.', 'Fish astrolabe'],
  ],
  [
    18,
    19,
    0.2,
    11,
    ['尤卡坦海峡', '雪松旧炮座', '木座上留下两圈深浅不同的铜钉眼。', '炮座铜钉'],
    ['Yucatán Channel', 'Cedar mount', 'Two rings of nail holes in an old gun mount.', 'Mount nail'],
  ],
  [
    19,
    20,
    0.2,
    3,
    ['加勒比海', '云上城墙', '双虹立在雨后，海员说那是卡塔赫纳的墙。', '虹墙速写'],
    ['Caribbean Sea', 'Rainbow walls', 'The crew saw Cartagena’s walls in twin rainbows.', 'Rampart sketch'],
  ],
  [
    18,
    20,
    0.8,
    8,
    ['巴西东北外海', '盐船陶封', '舱中海盐早已化去，陶封上仍有盐商的指纹。', '盐商陶封'],
    ['Off Brazil', 'Salt seals', 'The salt was gone. A thumbprint sealed the jar.', 'Merchant seal'],
  ],
  [
    20,
    21,
    0.2,
    1,
    ['巴西东岸', '鼓边鲸舞', '一声鼓响，鲸尾出水。鼓手再敲，它却不理了。', '鲸尾鼓面'],
    ['East of Brazil', 'Drummer’s whale', 'One beat. A tail rose. At the next beat, nothing.', 'Fluke drumskin'],
  ],
  [
    21,
    22,
    0.5,
    9,
    ['合恩角以南', '风暴舵轮', '断舵上绑着一圈皮带，满是掌心磨出的光。', '舵手皮环'],
    ['South of Cape Horn', 'Storm helm', 'A leather grip worn bright by a helmsman’s hands.', 'Helm leather'],
  ],
  [
    22,
    23,
    0.8,
    0,
    ['秘鲁外海', '寒流银带', '海鸟扎进寒流，整群银鱼从另一侧跃出。', '群鱼鸟图'],
    ['Off Peru', 'Cold silver', 'Birds dived into the current. Silver leapt out.', 'Diving birds'],
  ],
  [
    22,
    27,
    0.2,
    10,
    ['智利外海', '空箱里的铃', '硝石箱裂了，夹层里却响起山城缆车的铃声。', '远航铜铃'],
    ['Off Chile', 'The empty crate', 'A lift bell rang inside a ruined nitrate crate.', 'Travelling bell'],
  ],
  [
    23,
    24,
    0.5,
    5,
    ['东太平洋', '赤道鳐阵', '一群鳐贴着海面，排成几道平行的黑线。', '赤道鳐拓'],
    ['East Pacific', 'Equator rays', 'Rays ruled dark parallel lines across the water.', 'Ray silhouette'],
  ],
  [
    23,
    27,
    0.8,
    4,
    ['南太平洋', '倒悬星岛', '船底划亮一片星光，恰好补上云遮住的天。', '海底星图'],
    ['South Pacific', 'Stars beneath', 'The wake filled in the stars the clouds had hidden.', 'Undersea stars'],
  ],
  [
    24,
    25,
    0.2,
    10,
    ['墨西哥外海', '胭脂红舱', '漂来的箱盖下，一缕红色正顺着绳子往外跑。', '绯红绳穗'],
    ['Off Mexico', 'Scarlet hold', 'A red trail escaped by the cord of a drifting box.', 'Scarlet tassel'],
  ],
  [
    25,
    27,
    0.2,
    1,
    ['中太平洋', '南行鲸影', '小鲸游在大鲸的背风侧，正像我们的两艘船。', '双鲸木刻'],
    ['Central Pacific', 'In the lee', 'A calf kept to its mother’s lee, like our ships.', 'Whale woodcut'],
  ],
  [
    2,
    25,
    0.5,
    3,
    ['北太平洋', '双虹东渡', '两重虹之间夹着一小片晴天，刚够装进镜筒。', '双虹镜片'],
    ['North Pacific', 'Bows eastward', 'A spyglass of clear sky between two rainbows.', 'Iris lens'],
  ],
  [
    4,
    25,
    0.2,
    9,
    ['西太平洋', '缆结断舵', '旧蕉麻缆在舵柄上打了三种不同的结。', '舵柄结样'],
    ['West Pacific', 'Knotted tiller', 'Three knots in an abacá line on a broken tiller.', 'Tiller knots'],
  ],
  [
    4,
    24,
    0.5,
    8,
    ['北太平洋', '大帆船的碗', '捞起的碗底画着两只船，一只向东，一只向西。', '东西双帆碗'],
    ['North Pacific', 'Galleon bowl', 'Two ships on one bowl, one east and one west.', 'Twin sail bowl'],
  ],
  [
    26,
    27,
    0.2,
    2,
    ['塔斯曼海', '缆上虹霓', '雨后每一根湿缆，都从彩虹上取了一点颜色。', '七彩缆编'],
    ['Tasman Sea', 'Painted stays', 'After rain each wet rope took a colour of the bow.', 'Rainbow braid'],
  ],
  [
    25,
    26,
    0.5,
    11,
    ['南太平洋', '成对的船木', '两根船木内侧的绑痕，拼回一艘双体舟。', '双舟绑索'],
    ['South Pacific', 'Paired hulls', 'Lashing marks linked the timbers of a double canoe.', 'Canoe lashing'],
  ],
  [
    5,
    26,
    0.8,
    10,
    ['澳大利亚南岸', '南风羊毛箱', '破箱内一只羊毛包，层层包着水手的木马。', '羊毛木马'],
    ['South of Australia', 'Wool chest', 'A toy horse in wool from a broken sea chest.', 'Wooden pony'],
  ],
];
// Keep sea IDs fixed if more ports are added later.
const seaStart = 40;
const count = seaStart + offshore.length;
export function findModel(id) {
  if (!Number.isInteger(id) || id < 0 || id >= count) return -1;
  if (id < entries.length) return id;
  return id < seaStart ? 12 + (id % 4) : offshore[id - seaStart][3];
}

export const freshDiscoveries = () => ({ found: Array(count).fill(false), last: -1 });
export function validDiscoveries(d) {
  return (
    !!d &&
    Array.isArray(d.found) &&
    d.found.length === count &&
    Array.from(d.found).every((k) => typeof k === 'boolean') &&
    Number.isInteger(d.last) &&
    d.last >= -1 &&
    d.last <= 1e9
  );
}
export function describeFind(id, lang = 'zh') {
  const model = findModel(id);
  if (model < 0) return null;
  const i = lang === 'en' ? 1 : 0;
  const type = model < 8 ? 'wonder' : model < 12 ? 'wreck' : 'ruin';
  const kind = { wonder: ['海上奇迹', 'Wonder'], wreck: ['沉船宝藏', 'Shipwreck'], ruin: ['陆上遗址', 'Ruins'] }[type][i];

  if (id >= seaStart) {
    const [area, name, story, treasure] = offshore[id - seaStart][4 + i];
    return { name, area, story, treasure, kind, type };
  }
  if (id >= entries.length) {
    const { port, name: speaker } = culture(id - 12, lang);
    const [name, note, treasure] = shore[id - entries.length][i];
    return { name, area: port, story: speaker + (i ? ' · ' : '「') + note + (i ? '' : '」'), treasure, kind, type };
  }
  const row = entries[id];
  return { name: row[1][i], area: row[0][i], story: row[2][i], treasure: row[3][i], kind, type };
}

// Each offshore site has a fixed position on one of the checked lanes.
// Other lanes may reach the same site if they pass through its search area.
const sites = [
  [0, 2, 0.18],
  [0, 2, 0.42],
  [0, 2, 0.825],
  [0, 3, 0.415],
  [0, 3, 0.86],
  [1, 3, 0.525],
  [1, 3, 0.112],
  [1, 3, 0.064],
  [0, 3, 0.184],
  [0, 2, 0.667],
  [1, 3, 0.84],
  [1, 3, 0.271],
].map(([a, b, t]) => locate(route(a, b), t));
// Separate search lists preserve the old four ports' encounter rolls.
// Every new direct leg has a site of its own. Routes that overlap can
// encounter each other's sites, including routes across the antimeridian.
const globalSites = offshore.map(([a, b, t]) => locate(route(a, b), t));
const lanes = new WeakMap();
function sitesOn(path) {
  if (lanes.has(path)) return lanes.get(path);
  const candidates = [];
  const local = path.via.every((port) => port < 4);
  for (const [index, point] of (local ? sites : globalSites).entries()) {
    const hit = nearestOnRoute(path, point, 48);
    if (hit && (local || (hit.fraction >= 0.09 && hit.fraction <= 0.91)))
      candidates.push({ id: local ? index : seaStart + index, at: hit.fraction });
  }
  lanes.set(path, candidates);
  return candidates;
}
// Salted independent rolls prevent retrying a voyage, saving or using a
// different rate of simulation from changing the result.
function roll(seed, salt) {
  let n = seed ^ Math.imul(salt + 1, 0x9e3779b9);
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
export function planFinds(c, dest, mode, companion) {
  const path = route(c.port, dest);
  if (!path.nm || ![0, 1, 2].includes(mode)) throw new RangeError('Unknown passage');
  const seed = (Math.imul(c.day + 1, 2654435761) ^ Math.imul(c.port + 1, 1597334677) ^ Math.imul(dest + 1, 109647)) >>> 0;
  const lookout = c.line.some((i) => c.fleet[i].deck === 2);
  if (!Number.isInteger(companion) || !(c.xp[companion] >= 0) || c.training.away === companion) companion = -1;
  const aid = companion === 1 ? 0.14 : companion === 0 || companion === 5 ? 0.07 : companion >= 0 ? 0.035 : 0;
  const bonus = (lookout ? 0.14 : 0) + aid;
  const chance = Math.min(0.94, 0.33 + (mode === 1 ? 0.29 : 0) + bonus);
  const sites = sitesOn(path);
  const fresh = sites.filter((s) => !c.discoveries.found[s.id]);
  const pool = fresh.length ? fresh : sites;
  const pick = pool[Math.floor(roll(seed, 2) * pool.length)];
  const sea = pick && roll(seed, 3) < chance ? pick.id : -1;
  const land = mode === 1 && roll(seed, 4) < 0.52 + bonus ? 12 + dest : -1;
  return {
    day: c.day,
    from: c.port,
    dest,
    mode,
    companion,
    seed,
    sea,
    land,
    seaAt: sea < 0 ? 0 : pick.at,
    ready: -1,
    landed: false,
    claimed: [],
    paid: false,
  };
}
export function updateFinds(f, fraction, landed = false) {
  if (!f || f.paid) return -1;
  if (!Number.isFinite(fraction) || fraction < 0 || fraction > 1) return (f.ready = -1);
  if (landed) f.landed = true;
  const sea = f.sea >= 0 && !f.claimed.includes(f.sea) && Math.abs(fraction - f.seaAt) <= 0.083;
  const land = f.landed && f.land >= 0 && !f.claimed.includes(f.land);
  return (f.ready = land ? f.land : sea ? f.sea : -1);
}
export function claimFind(f) {
  if (!f || f.paid || !Number.isInteger(f.ready) || f.ready < 0 || f.ready >= count || f.claimed.includes(f.ready))
    return -1;
  if (f.ready !== f.sea && (!f.landed || f.ready !== f.land)) return -1;
  const id = f.ready;
  f.claimed.push(id);
  f.ready = -1;
  return id;
}
export function settleFinds(c, f, earlier = []) {
  const result = { silver: 0, ids: [], blueprints: [] };
  if (c.discoveries.last >= c.day) return result;
  // Validate the whole voyage against one departure ledger. Logging a first
  // find can change the roll for another route sharing that landmark.
  const receipts = [...earlier, f].filter((visit) => validReceipt(c, visit));
  for (const visit of receipts) recordFinds(c, visit, result);
  return result;
}
function validReceipt(c, f) {
  if (!f || f.paid || f.day !== c.day || f.from !== c.port) return false;
  // A receipt belongs to this departure. Resolve the rolls again before
  // writing the log, even if the temporary offer was copied or restored.
  if (
    !Number.isInteger(f.dest) ||
    f.dest < 0 ||
    f.dest >= ports.length ||
    f.dest === f.from ||
    ![0, 1, 2].includes(f.mode) ||
    !Array.isArray(f.claimed) ||
    f.claimed.length > 2 ||
    new Set(f.claimed).size !== f.claimed.length
  )
    return false;
  const expected = planFinds(c, f.dest, f.mode, f.companion);
  if (f.seed !== expected.seed || f.sea !== expected.sea || f.land !== expected.land) return false;
  if (!Array.from(f.claimed).every((id) => id >= 0 && (id === f.sea || (f.landed === true && id === f.land)))) return false;
  return true;
}
function recordFinds(c, f, result) {
  f.paid = true;
  c.discoveries.last = f.day;
  for (const id of f.claimed) {
    if (result.ids.includes(id)) continue;
    const first = !c.discoveries.found[id];
    c.discoveries.found[id] = true;
    result.ids.push(id);
    if (findModel(id) < 8) {
      result.silver += first ? 26 : 8;
      continue;
    }
    const money = 25 + Math.floor(roll(f.seed, id + 12) * 51);
    if (roll(f.seed, id + 96) < 0.82) result.silver += first ? money : Math.floor(money * 0.4);
    if (roll(f.seed, id + 40) < (first ? 0.58 : 0.22)) {
      const options = [1, 2, 3, 5, 6, 7].filter((i) => !c.learned[i]);
      if (options.length) {
        const plan = options[Math.floor(roll(f.seed, id + 67) * options.length)];
        c.learned[plan] = true;
        result.blueprints.push(plan);
      }
    }
  }
  return result;
}
