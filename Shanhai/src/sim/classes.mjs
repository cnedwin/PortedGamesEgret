// Job IDs are positions within an origin's tree. The original Vanguard
// saves omit origin and still use the exact same 0..6 protocol.
export const ORIGINS=[
  {name:'武卒',en:'Vanguard',hero:'陆铮',heroEn:'Lu Zheng',skill:'雷震',skillEn:'Surge',reach:3,
    desc:'近身三连，精闪反击',detail:'Melee combos and counters'},
  {name:'游侠',en:'Ranger',hero:'沈照微',heroEn:'Shen Zhaowei',skill:'逐风',skillEn:'Wind Fan',reach:7,
    desc:'移动迅射，第三击贯穿',detail:'Mobile shots · Third pierces'},
  {name:'方士',en:'Arcanist',hero:'许玄衡',heroEn:'Xu Xuanheng',skill:'星陨',skillEn:'Starfall',reach:7.5,
    desc:'三击传雷，落星轰击',detail:'Chain bolts and falling stars'},
  {name:'巫祝',en:'Spirit Caller',hero:'祝南枝',heroEn:'Zhu Nanzhi',skill:'祀灵',skillEn:'Spirit Rite',reach:5,
    desc:'群击汲血，随身三重祭',detail:'Siphon life · Moving rites'},
];
function job(name,en,desc,detail,ultimate='',ultimateEn='',ultDesc='',ultDetail=''){
  return {name,en,desc,detail,ultimate,ultimateEn,ultDesc,ultDetail};
}
const base=i=>{
  const o=ORIGINS[i];
  return job(o.name,o.en,o.desc,o.detail);
};
export const TREES=[null,[
  base(1),
  job('影行者','Shadow Walker','贴身四米内增伤 15%','+15% shot damage within 4 m'),
  job('天狩者','Sky Hunter','射程 +2 米，远击增伤 12%','+2 m range, +12% at distance'),
  job('幽冥刺客','Nightblade','精准反击追加 24 伤害','Counter damage +24',
    '幽影穿心','Heartseeker','追击最近三敌，各重创一次','Strike the nearest three foes'),
  job('星移剑客','Star Dancer','精闪减闪避冷却 0.3 秒','Perfect dodge · Dash −0.3 s',
    '星移三叠','Star Step','护身并回旋三次','Guard and spin three times'),
  job('逐日神射','Sun Piercer','每一击都能贯穿','Every shot pierces',
    '贯日长虹','Sunbeam','贯穿前方十六米','Pierce a 16 m lane'),
  job('万兽之主','Beast Sovereign','第三击唤兽追伤 18','Third hit · Beast deals 18',
    '百兽奔袭','Stampede','群兽踏击两轮','Two waves of charging beasts'),
],[
  base(2),
  job('太玄道师','Celestial Adept','前两击也能传雷一次','First two bolts also chain'),
  job('阴阳师','Yin Yang Sage','星陨定住小怪 0.8 秒','Starfall stuns mobs for 0.8 s'),
  job('九霄雷尊','Storm Ascendant','第三击引雷增伤 18','Third bolt damage +18',
    '九霄雷劫','Storm Choir','远处群敌连受四雷','Four long-range thunderclaps'),
  job('离火真君','Flame Adept','星陨余火二次引爆','Starfall ignites a second time',
    '离火焚星','Solar Flare','蓄势后在目标处爆燃','Delayed blast on the target'),
  job('玄冰天师','Frost Master','星陨半径扩大 1.3 米','Starfall radius +1.3 m',
    '冰封千里','Deep Freeze','大范围冰封小怪 2.5 秒','Freeze nearby mobs for 2.5 s'),
  job('太虚道人','Void Sage','第三击减星陨冷却 0.5 秒','Third hit · Starfall −0.5 s',
    '太虚归元','Eventide','四轮引力牵引群敌','Four pulses draw mobs inward'),
],[
  base(3),
  job('祭灵师','Soul Binder','祀灵每轮增伤 5','Each rite pulse deals +5'),
  job('司命师','Life Keeper','第三击额外回复 4 气血','Third hit restores 4 more HP'),
  job('百鬼夜行','Ghost Parade','群击不限数量，末击 +9','Uncapped spirits · Third +9',
    '百鬼巡夜','Night Procession','四轮群魂掠过身边','Four waves of roaming souls'),
  job('山海御灵','Wild Guardian','祀灵护身 0.8 秒','Rite guards for 0.8 s',
    '山海灵障','Mountain Ward','震退近敌，护身 1.5 秒','Repel and guard for 1.5 s'),
  job('长生圣使','Life Envoy','祀灵每轮命中回复 3','Rite restores 3 HP per pulse',
    '长生引','Rebirth','击退群敌，命中回复 45','Repel and restore 45 HP on hit'),
  job('灾厄之主','Doom Bringer','对残血目标普攻增伤 24%','+24% against low-health foes',
    '灾厄降临','Calamity','半血以下再受 96 伤害','+96 damage below half HP'),
]];
