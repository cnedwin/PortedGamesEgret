// The later realms retain the encounter slots in the replay protocol.
// Each row pairs a guardian line-up with a traversal puzzle and its own altar.
const pair=(name,en)=>({name,en});
const domain=(name,en,boss,foe,tip,hint,mark,gate,powers,sign,beasts,echo)=>({
  name,en,boss,foe,tip,hint,mark,gate,powers:powers.map(([name,en,desc,detail])=>({name,en,desc,detail})),
  sign,echo,beasts:Object.fromEntries(['grunt','archer','brute','turtle','fish','wing','kui'].map((k,i)=>[k,beasts[i]]))
});
export const expanse=[
  domain('章莪赤峡','Vermilion Gorge','狰','Zheng','听击石声，横切避开五尾扑击','Dodge across the stone call before each pounce',
    pair('鸣石印','Stone'),pair('震碎回音石','Shatter the echo stone'),[
      ['止鸣','Hush','放慢狰的追扑','Slow the chained pounces'],
      ['驭石','Resonate','雷震破除下一轮追击','Use Surge to break the chain'],
      ['惊弦','Fivefold','五尾齐鸣，追加第四幕','Face a fourth volley of pounces']],
    ['震岳契','Quake','counter','反击伤害','Counter damage',8,3],[
      ['砂卒','Ravager',92,.52,3.63],['投石客','Stone Singer',80,.48,2.96],['裂谷卫','Gorge Guard',189,.82,2.58],
      ['石甲犀','Stone Rhino',1440,1.5,2.78],['裂石猿','Cliff Ape',1370,1.31,3.54],['赤隼','Red Falcon',1340,1.2,3.86],['狰','Zheng',5200,2.4,3.1]],
    ['击石后避开扑击线','Cross the pounce line']),
  domain('焚天古城','City of Embers','毕方','Bifang','引火开密道，绕过蔓延火墙','Divert the flames and cross the fire line',
    pair('丹火印','Ember'),pair('引火烧开地宫','Burn open the hidden passage'),[
      ['镇焰','Quench','压低火势，缩小蔓延范围','Suppress spreading flames'],
      ['驭炎','Kindle','雷震截断余焰','Quell lingering fires with Surge'],
      ['焚城','Inferno','祭火焚城，第四幕再燃','Ignite a fourth conflagration']],
    ['流火契','Ember','surge','雷震伤害','Surge damage',8,4],[
      ['炭衣卫','Char Guard',97,.53,3.61],['灯使','Lamplighter',88,.46,2.96],['炉甲俑','Furnace Guard',201,.87,2.53],
      ['铜炉兽','Kiln Beast',1540,1.49,2.78],['焰尾蛇','Flame Asp',1420,1.26,3.74],['灰羽鸦','Ash Crow',1390,1.2,3.96],['毕方','Bifang',5450,2.4,3.08]],
    ['迎火穿过火线','Cross the spreading flames']),
  domain('崇吾天瀑','Skyfall Rapids','蛮蛮','Manman','分洪闸拆开双鸟，错开双翼水线','Open the floodgate to separate the birds',
    pair('双羽印','Wings'),pair('拉开分洪闸','Separate the streams'),[
      ['缓流','Ebb','延长双翼齐击的间隔','Slow the crossing waves'],
      ['驭流','Divide','雷震打断双翼合流','Use Surge to split the waves'],
      ['天倾','Deluge','双羽引落天河，开启第四幕','Meet the fourth deluge']],
    ['清泉契','Spring','potion','饮药回复','Potion healing',10,4],[
      ['雾行者','Mist Walker',103,.51,3.72],['驭水人','Wave Caller',90,.49,3.05],['镇河将','River Ward',218,.79,2.71],
      ['镇水鼋','River Shell',1620,1.52,2.73],['白浪鲛','Sea Fang',1510,1.28,3.75],['唤雨鹭','Rain Heron',1480,1.24,3.94],['蛮蛮','Manman',5750,2.4,3.16]],
    ['错开水线，防止合流','Slip between the crossed streams']),
  domain('邽山骨狱','Bone Prison','穷奇','Qiongqi','借骨桩挡住冲锋，在破绽时反攻','Bait the charge toward a bone pillar',
    pair('裂骨印','Fang'),pair('绞断骨锁','Sever the bone chains'),[
      ['镇狱','Shackle','约束穷奇的连续冲撞','Limit the charging beast'],
      ['驭骨','Fracture','雷震截断追撞','Use Surge to stop the pursuit'],
      ['破牢','Rampage','兽王挣脱锁链进入第四幕','Survive the final rampage']],
    ['磐骨契','Bastion','guard','减伤 %','Damage reduction %',3,1],[
      ['骨仆','Bone Thrall',110,.52,3.77],['缚魂客','Soul Binder',97,.49,3.1],['狱卒','Warden',223,.83,2.79],
      ['棘背獒','Spine Hound',1690,1.48,2.97],['食骨狼','Bone Wolf',1600,1.26,3.94],['骨鸢','Bone Kite',1520,1.16,4.02],['穷奇','Qiongqi',5900,2.4,3.16]],
    ['引它撞向骨桩','Bait it into a pillar']),
  domain('昆仑九阙','Nine Gates','陆吾','Luwu','辨九尾的次序，提前找出九宫生门','Read the tails and seek a safe square',
    pair('九宫印','Gates'),pair('拨正九宫枢','Align the nine gates'),[
      ['定星','Anchor','放慢九宫轮转','Slow the nine-square sequence'],
      ['驭星','Transit','雷震截断追落','Use Surge to stop the sequence'],
      ['天门','Zenith','九阙齐开，第四幕落星','Open the fourth star gate']],
    ['天枢契','Polaris','perfect','精闪神力','Perfect dodge energy',5,3],[
      ['羽卫','Feather Guard',115,.53,3.79],['星使','Star Walker',100,.49,3.16],['玉台将','Jade Ward',231,.8,2.85],
      ['石狮','Stone Lion',1760,1.48,3.1],['金猊','Gold Mane',1630,1.32,3.88],['玄鹤','Dark Crane',1580,1.18,4.04],['陆吾','Luwu',6100,2.4,3.09]],
    ['按九宫次序找生门','Seek a safe square']),
  domain('共工泽国','Venom Marsh','相柳','Xiangliu','击败守卫的先后决定毒首次序','The order of fallen guards changes the venom',
    pair('九首印','Venom'),pair('开渠排瘴','Drain the miasma'),[
      ['净泽','Purify','抑制毒泽蔓延','Limit spreading venom'],
      ['驭泽','Disperse','雷震截断毒首追袭','Use Surge to break the barrage'],
      ['洪荒','Cataclysm','九首并起，唤来第四幕','Face the nine heads together']],
    ['沧泽契','Undertow','third','第三击伤害','Third strike damage',7,3],[
      ['沼鬼','Bog Wraith',118,.51,3.83],['驭瘴师','Mist Shaman',104,.48,3.18],['腐甲卫','Mire Guard',244,.84,2.86],
      ['毒沼鼍','Bog Croc',1820,1.5,3.06],['青鳞虺','Green Asp',1700,1.32,4],['瘴翼蝠','Mist Bat',1620,1.16,4.07],['相柳','Xiangliu',6350,2.4,3.14]],
    ['避开接续毒泽','Move clear of the venom']),
  domain('钟山永夜','Endless Night','烛阴','Zhuyin','循寒暑过冰桥，读昼夜破龙息','Cross the ice and read the cycle of the sun',
    pair('日月印','Eon'),pair('校准日晷','Align the sundial'),[
      ['定晷','Meridian','缓和寒暑流转','Calm the shifting seasons'],
      ['驭时','Solstice','雷震截断交替龙息','Use Surge to interrupt the breath'],
      ['开天','Dawn','直面第四幕，重开天地','Challenge the final eclipse']],
    ['烛照契','Daybreak','jab','首击神力','Opener energy',3,1],[
      ['夜行者','Nightwalker',124,.52,3.85],['司辰使','Hour Keeper',111,.47,3.21],['寒暑将','Solstice Ward',255,.86,2.97],
      ['玄冰罴','Ice Bear',1900,1.52,3.12],['炎鬃兽','Sun Mane',1780,1.3,3.97],['极夜鸮','Night Owl',1690,1.24,4.18],['烛阴','Zhuyin',6700,2.4,3.11]],
    ['昼夜交替，留意龙息','Watch the shifting breath'])
];
