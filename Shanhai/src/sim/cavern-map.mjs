// The central procession and the ordinal positions of the three guardians
// match Liubo's save slots. The two outer galleries have their own routes.
export const ROOMS=[
  ['shore','落玉潭','Jadefall',0,56,9],
  ['ruin','百窍廊','Whisper Gallery',0,38,8],
  ['hub','灵泉台','Spirit Spring',0,20,10],
  ['altar','金羽祭坛','Gilded Altar',0,-2,9],
  ['bridge','悬骨桥','Bone Bridge',0,-18,5],
  ['kui','蛊雕巢宫','Gudiao’s Eyrie',0,-38,14],
  ['drum','蛹石林','Cocoon Grove',19,42,7],
  ['dyke','断碑峡','Broken Stele',41,44,7],
  ['turtle','伏鳞涧','Scale Ravine',48,23,10],
  ['mill','青萤径','Glowworm Path',25,23,6],
  ['well','泣珠泉','Pearl Spring',27,59,6],
  ['river','听水滩','Murmur Strand',-21,33,7],
  ['cave','沉舟湾','Sunken Bay',-40,42,7],
  ['fish','寒魄潭','Frostmere',-46,19,10],
  ['pool','影灯窟','Shade Lanterns',-24,12,6],
  ['treasury','封玉龛','Jade Reliquary',-22,55,6],
  ['stairs','穿云隙','Cloud Rift',22,-2,6],
  ['pines','石笋林','Stone Needles',43,3,6],
  ['wing','折翼庭','Fallen Wings',46,-19,10],
  ['bell','鸣珮台','Chiming Jade',25,-23,6],
  ['nest','悬棺崖','Hanging Tombs',35,-38,6],
].map(([id,name,en,x,z,r])=>({id,name,en,x,z,r}));

export const LINKS=[
  [0,1],[1,2],[2,3],[3,4],[4,5],
  [0,10],[10,6],[1,6],[6,7],[7,8],[8,9],[9,2],[6,9],
  [1,11],[11,15],[15,12],[12,13],[13,14],[14,2],[11,14],
  [9,16],[16,3],[16,17],[8,17],[17,18],[18,19],[19,16],[18,20],[20,19],
];
