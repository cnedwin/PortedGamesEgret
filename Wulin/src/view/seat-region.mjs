// Palettes are authored in display colour, then shaded by the same clock.
// The vegetation, masonry and air of a region stay related across shots.
const regions = {
  // earth, field, rock, summit, floor, edging, wall, crest, tree, tree, mist, relief
  shaolin:   [0x94754b,0x536035,0x4e5b53,0xb5ada0,0x99958c,0x7c5540,0xc8ae89,0xebbd65,'ginkgo','maple',0xc9aa82,.82],
  wudang:    [0x657d71,0x2d6558,0x34545b,0x83b6b8,0x758f91,0x28494d,0xd2d2bd,0xe0c782,'pine','pine',0x7cbfc9,1.08],
  emei:      [0x789272,0x39764f,0x498279,0xb5c4ae,0xb1aba0,0x9c6866,0xf0e4c7,0xf5c2ac,'blossom','whiteBloom',0xf3b8ac,.83],
  huashan:   [0x787b75,0x455a51,0x696f7b,0xc0bfba,0x84939d,0x444c61,0xaeaeb1,0xdce5e7,'maple','pine',0x849dc3,1.27],
  gaibang:   [0x9a6a3e,0x878046,0x726248,0xb49667,0x916d50,0x644427,0xb79465,0xd49a4a,'plain','ginkgo',0xe6a263,.27],
  mingjiao:  [0xb46837,0x91432a,0x7e3525,0xd49051,0xa5634b,0x6f332e,0xbe7747,0xffbe56,'copper','maple',0xeb7347,.84],
  kunlun:    [0xd0dce5,0xa1b9d0,0x60819c,0xeaf6ff,0xbecdda,0x786656,0xf4eee4,0x4a9ca6,'frost','frost',0x9dceff,1.21],
  caobang:   [0x7b8e7f,0x627f5f,0x427574,0xa4b5ab,0x766858,0x335757,0xd5d5c8,0x67c6bf,'willow','spring',0x69c6ca,.04],
  yaowang:   [0x768249,0x456531,0x385446,0xb5bb73,0x8d926c,0x495e34,0xb19c69,0xf7d57d,'whiteBloom','summer',0xacc267,.82],
  chongsheng:[0xc39965,0x637543,0x497b78,0xb6c0a6,0xb9a989,0x733849,0xf0e4bc,0xedbe64,'blossom','ginkgo',0xe2b592,.7],
  quanzhen:  [0x817d6a,0x415545,0x485161,0xb6a6a6,0x7b7886,0x434252,0x9a978c,0xb9c3dc,'ginkgo','pine',0xaca0c7,.97],
  tangmen:   [0x454b51,0x263e3b,0x313447,0x6d6877,0x565665,0x30273c,0x625665,0xcb9f60,'plum','pine',0x8c78bd,1.04],
};
export const REGIONS=Object.fromEntries(Object.entries(regions).map(([id,row])=>{
  const [earth,field,rock,summit,slate,border,wall,accent,near,far,mist,relief]=row;
  return [id,Object.freeze({id,earth,field,rock,summit,slate,border,wall,accent,near,far,mist,relief})];
}));
export const regionOf=id=>REGIONS[id]??REGIONS.shaolin;
export function ridgeHeight(z,h,region){
  if(z>=-42)return h;
  // Leave the saddle open behind the compound. The far ridge has its own
  // silhouette. River boats sit on the water, clear of the bank.
  const edge=Math.min(1,(-z-42)/5);
  const ceiling=region.id==='caobang' ? .13:Math.max(.25,(-z-42)*.23);
  return h+(Math.min(h,ceiling)-h)*edge;
}
