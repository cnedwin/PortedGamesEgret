export const ROOMS=[
  ['shore','焦土驿','Ash Post',0,56,9],
  ['ruin','南市','South Market',0,38,8],
  ['hub','朱雀街','Vermilion Way',0,20,10],
  ['altar','祀火坛','Fire Altar',0,-2,9],
  ['bridge','断龙门','Dragon Gate',0,-18,5],
  ['kui','毕方焚宫','Palace of Bifang',0,-38,14],
  ['drum','铜鼓坊','Drum Ward',20,38,7],
  ['dyke','冶炉巷','Foundry Lane',41,38,7],
  ['turtle','引火台','Fire Beacon',41,20,10],
  ['mill','藏兵阁','Armory',20,18,6],
  ['well','炭井','Coal Well',41,57,6],
  ['river','西仓','West Granary',-21,38,7],
  ['cave','灰烬里','Cinder Row',-43,38,7],
  ['fish','金乌楼','Sun Crow Tower',-43,17,10],
  ['pool','长明殿','Eternal Flame',-21,17,6],
  ['treasury','封泥库','Sealed Vault',-21,57,6],
  ['stairs','北堞','North Wall',20,-2,6],
  ['pines','地宫暗门','Crypt Door',41,-2,6],
  ['wing','烽燧台','Signal Tower',41,-22,10],
  ['bell','禁苑','Inner Garden',20,-22,6],
  ['nest','离火阙','Flame Gate',41,-42,6],
].map(([id,name,en,x,z,r])=>({id,name,en,x,z,r}));

// Only the optional lanes change. The beacon is well inside room 8 and
// all rooms are reachable on the permanent network at any time.
export const STREETS=[
  [0,1],[1,2],[2,3],[3,4],[4,5],
  [1,6],[6,7],[7,8],[8,9],[9,2],[6,10],[7,10],
  [0,15],[15,11],[1,11],[11,12],[12,13],[13,14],[14,2],[11,14],
  [3,16],[9,16],[16,17],[17,18],[18,19],[19,16],[18,20],
];
export const OLD_LANE=[6,9], PASSAGE=[8,17];
export const LINKS=[...STREETS,OLD_LANE], DIVERTED=[...STREETS,PASSAGE];
