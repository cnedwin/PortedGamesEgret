export const ROOMS=[
  ['shore','残照关','Last Light',0,56,9],
  ['ruin','霜火台','Frostfire',0,38,8],
  ['hub','两仪庭','Twin Court',0,20,10],
  ['altar','日月坛','Eclipse Altar',0,-2,9],
  ['bridge','寒暑冰桥','Solstice Bridge',0,-18,5],
  ['kui','烛阴龙阙','Eternal Dragon',0,-38,14],
  ['drum','玄冰窟','Blue Ice',19,35,7],
  ['dyke','冰裂谷','Ice Rift',41,45,7],
  ['turtle','日晷台','Sundial',47,23,10],
  ['mill','凝霜廊','Hoarfrost',24,16,6],
  ['well','不冻泉','Warm Spring',21,56,6],
  ['river','熔雪川','Snowmelt',-19,35,7],
  ['cave','白焰岭','White Flame',-41,45,7],
  ['fish','炎阳殿','Sun Court',-47,23,10],
  ['pool','余烬廊','Ember Hall',-24,16,6],
  ['treasury','赤霞泉','Ruby Spring',-21,56,6],
  ['stairs','长夜阶','Night Stair',21,-2,6],
  ['pines','极光门','Aurora Gate',41,2,6],
  ['wing','极夜天台','Polar Night',45,-22,10],
  ['bell','星辰钟','Astral Bell',25,-19,6],
  ['nest','夜明崖','Lucent Cliff',34,-40,6],
].map(([id,name,en,x,z,r])=>({id,name,en,x,z,r}));

export const LINKS=[
  [0,1],[1,2],[2,3],[3,4],[4,5],
  [0,10],[10,7],[7,8],[8,9],[9,2],[9,6],[6,1],[6,7],
  [0,15],[15,12],[12,13],[13,14],[14,2],[14,11],[11,1],[11,12],
  [3,16],[9,16],[8,17],[16,17],[17,18],[18,19],[19,16],[19,20],[18,20],
];

// Only this diagonal span thaws. The outer two legs always remain intact.
export const ICE_SPAN=[8,16];
