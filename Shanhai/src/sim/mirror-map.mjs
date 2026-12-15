// Qingqiu's eastern and western walks fold around the lake. Only LINKS
// enter the movement graph. A mirror span has neither a floor nor a shadow.
export const ROOMS=[
  ['shore','照花汀','Petal Shore',0,56,9],
  ['ruin','问月桥','Moonrise',0,38,8],
  ['hub','双影庭','Twin Shadows',0,20,10],
  ['altar','丹霞月门','Rosy Moon Gate',0,-2,9],
  ['bridge','逐月台','Moon Chase',0,-18,5],
  ['kui','灵狐神宫','Fox Sanctuary',0,-38,14],
  ['drum','桃花坞','Peach Hollow',20,37,7],
  ['dyke','赤砂洲','Red Shoal',40,34,7],
  ['turtle','绛云阁','Scarlet Clouds',47,14,10],
  ['mill','水镜台','Water Mirror',21,17,6],
  ['well','落英渡','Blossom Ferry',19,56,6],
  ['river','曲水亭','Ribbon Pavilion',-19,42,7],
  ['cave','离香径','Incense Road',-41,36,7],
  ['fish','月魄台','Lunar Court',-39,12,10],
  ['pool','隐月池','Hidden Moon',-20,22,6],
  ['treasury','藏春坞','Secret Spring',-42,55,6],
  ['stairs','踏霞廊','Sunset Arcade',19,-2,6],
  ['pines','灵犀苑','Spirit Garden',36,-4,6],
  ['wing','九尾坛','Nine Tails',45,-23,10],
  ['bell','幻香台','Dream Incense',22,-21,6],
  ['nest','望舒楼','Moon Tower',24,-42,6],
].map(([id,name,en,x,z,r])=>({id,name,en,x,z,r}));

export const LINKS=[
  [0,1],[1,2],[2,3],[3,4],[4,5],
  [0,10],[10,6],[6,7],[7,8],[8,9],[9,2],[6,9],
  [0,11],[1,11],[11,15],[15,12],[12,13],[13,14],[11,14],[12,14],
  [9,16],[16,3],[16,17],[8,17],[17,18],[18,19],[18,20],[20,19],[17,19],
];
export const PHANTOMS=[[1,6],[2,14],[16,19]];
