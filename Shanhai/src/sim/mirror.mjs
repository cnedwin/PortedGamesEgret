export const mirrorBeasts={
  grunt:['纸傀','Paper Thrall',82,.48,3.54],
  archer:['引梦师','Dreamweaver',74,.47,2.76],
  brute:['镇镜将','Mirror Warden',172,.76,2.47],
  turtle:['镜甲兽','Glassback',1340,1.38,2.72],
  fish:['幻鳞姬','Siren',1185,1.24,3.82],
  wing:['丹霞鸾','Crimson Luan',1260,1.30,3.58],
  kui:['九尾狐','Nine-Tailed Fox',4950,2.3,2.92],
};
export const mirrorPowers=[
  {name:'破镜',en:'Shatter',desc:'削弱幻影，放慢连击',detail:'Fewer illusions and slower combos'},
  {name:'驭幻',en:'Unveil',desc:'保留心镜印 · 雷震震碎幻象',detail:'Shatter illusions with Surge'},
  {name:'归月',en:'Moonfall',desc:'第四幕 · 月蚀幻境',detail:'Phase four · Lunar eclipse'},
];
export const mirrorSites={
  prayer:['向月祈愿','Pray to the moon'],altar:['决定心镜印归属','Choose a reflection'],
  sluice:['点亮照妖灯','Light the mirror lamp'],vault:['取幻镜秘藏','Open the mirror cache'],
  well:['取镜砂','Gather glass'],nest:['取镜砂','Gather glass'],return:['照镜直达祭坛','Enter the mirror gate'],
};
export function mirrorObjective(s,en){
  const pair=s.victory?['打开九尾狐宝箱','Claim the Fox’s chest']:
    s.phase?['看倒影 · 精闪破幻','Dodge the reflected strike']:
    s.power>=0?['渡桥 · 深入幻宫','Enter the mirror palace']:
    s.seal?['持心镜印 · 返回祭坛','Take the mirror to the altar']:
    s.room<2?['循有倒影的桥前行','Take the reflected bridge']:
    s.room===2?['寻找守卫 · 夺心镜印','Claim a guardian’s mirror']:
    s.target===18?['寻丹霞鸾 · 辨真身','Find the Crimson Luan']:
    s.target===13?['寻幻鳞姬 · 开秘藏','Find the Siren']:
    ['寻镜甲兽 · 点灯','Find Glassback'];
  return pair[en?1:0];
}
