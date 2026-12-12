export const ROOMS=[
  ['shore','锁山关','Chain Pass',0,56,9],
  ['ruin','碎骨坡','Shattered Bones',0,38,8],
  ['hub','囚庭','Gaol Yard',0,20,10],
  ['altar','裂骨坛','Fang Altar',0,-2,9],
  ['bridge','悬棺道','Hanging Tombs',0,-18,5],
  ['kui','穷奇兽牢','Beast Pit',0,-38,14],
  ['drum','束魂台','Soul Binding',18,43,7],
  ['dyke','长钉壁','Spiked Wall',42,35,7],
  ['turtle','绞盘狱','Chain Winch',45,13,10],
  ['mill','葬火台','Funeral Pyre',22,21,6],
  ['well','饮血井','Blood Well',35,56,6],
  ['river','枯骨径','Bone Walk',-21,44,7],
  ['cave','狱卒营','Wardens',-44,34,7],
  ['fish','弃骨坑','Ossuary',-42,9,10],
  ['pool','鬼哭廊','Wailing Hall',-23,18,6],
  ['treasury','囚金室','Bound Treasure',-49,54,6],
  ['stairs','折脊梯','Spine Stair',19,-2,6],
  ['pines','骨锁门','Chain Gate',41,-8,6],
  ['wing','葬羽台','Wing Grave',43,-29,10],
  ['bell','禁声谷','Silent Valley',20,-21,6],
  ['nest','枯羽冢','Feather Tomb',25,-41,6],
].map(([id,name,en,x,z,r])=>({id,name,en,x,z,r}));

export const LINKS=[
  [0,1],[1,2],[2,3],[3,4],[4,5],
  [0,6],[6,10],[10,7],[7,8],[8,9],[9,2],[6,9],[6,7],
  [1,11],[11,15],[15,12],[11,12],[12,13],[13,14],[14,2],[11,14],
  [3,16],[9,16],[16,17],[17,18],[18,19],[19,16],[18,20],[20,19],
];
export const CHAIN=[8,17];

// Stable bit positions in the encounter state and shattered-pillar meshes.
export const pillars=[{x:-6.4,z:-34},{x:6.4,z:-34},{x:0,z:-45.2}];
