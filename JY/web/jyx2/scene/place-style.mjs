// Scene IDs are the original save ordinals. Locations that share a display
// name retain separate lighting, surface and furnishing decisions. The four
// colours refer to the local joinery, textile, embroidery and stone facing.
const cloths = {
  frost:[0x6c4838,0x28526b,0xe1e6c8,0xbdcdd3],
  elm:[0x895233,0x417069,0xf7d391,0xaca394],
  sandal:[0x914127,0xb56326,0xfbd284,0xbb976d],
  cinnabar:[0x712d28,0x971f21,0xecac56,0x9f8272],
  woad:[0x493637,0x364770,0xdbc181,0x8f9caa],
  jade:[0x694029,0x196457,0xcddaab,0x8ea9a2],
  plum:[0x6b343b,0x873d62,0xffd0bc,0xb49992],
  pitch:[0x46292b,0x56202a,0xd2954d,0x696a6d],
  bamboo:[0x706139,0x4e643a,0xefcb7c,0xa49768],
  limestone:[0x543c35,0x3a5c62,0xb9c9ba,0x83918e],
  ochre:[0x8b5033,0x9e5025,0xe4be73,0xc3a16d],
  violet:[0x554041,0x483767,0xaac189,0x8e858e],
};
// Diffuse sunlight, upper hemisphere, strength of each, horizontal
// bearing and elevation. Rotation is fixed across every camera cut.
const weather = {
  dawn:[0xffdfaa,0xbfcfe7,3.18,1.67,-.84,.84],
  clear:[0xffedd5,0xc3e0f4,2.91,1.79,-1.04,.92],
  snow:[0xfff3df,0x99bedb,2.58,1.84,-1.26,.71],
  noon:[0xffeca8,0xc3ddff,3.28,1.65,-.46,1.15],
  pine:[0xffefcc,0xb4d6cd,2.89,1.77,-.68,.73],
  rain:[0xdef0fe,0x9eb8d7,2.64,1.89,-1.49,.94],
  evening:[0xffba79,0xb0bcd9,2.65,1.62,-1.33,.57],
  blossom:[0xffded0,0xc4c8f5,3.13,1.82,-.98,.74],
  fire:[0xffb26a,0xa3adca,2.44,1.57,-.56,.78],
  grotto:[0xb7ddf4,0x8998c4,1.89,1.47,-1.02,.59],
};
// The motif on the standard and the object on the work surface describe
// the same house. A quiet grotto has neither textiles nor domestic props.
const places = [
  ['snow','frost','peak','ink'],           // 00 胡斐居
  ['clear','elm','wave','tea'],           // 01 河洛客棧
  ['clear','jade','cloud','qin'],         // 02 雲鶴崖
  ['dawn','ochre','wave','tea'],          // 03 有間客棧
  ['pine','jade','cloud'],                // 04 崑崙仙境
  ['grotto','limestone'],                 // 05 山洞
  ['snow','woad','peak','sutras'],        // 06 北丑居
  ['grotto','frost',null,'ink'],          // 07 山洞
  ['noon','sandal','wheel','censer'],     // 08 大輪寺
  ['evening','pitch','peak','ink'],       // 09 成崑居
  ['grotto','ochre'],                     // 10 山洞
  ['fire','cinnabar','flame','censer'],   // 11 光明頂
  ['evening','ochre','flame','sutras'],   // 12 明教分舵
  ['grotto','pitch'],                     // 13 明教地道
  ['grotto','ochre'],                     // 14 高昌迷宮
  ['noon','ochre','sun'],                 // 15 沙漠廢墟
  ['dawn','cinnabar','wheel','censer'],   // 16 金輪寺
  ['noon','jade','sun','tea'],            // 17 回族部落
  ['grotto','frost','moon','lotus'],      // 18 古墓
  ['clear','jade','cloud','sutras'],      // 19 重陽宮
  ['blossom','plum','flower','lotus'],    // 20 百花谷
  ['rain','bamboo','wave','herbs'],       // 21 黑龍潭
  ['dawn','pitch','flower','herbs'],      // 22 絕情谷
  ['clear','bamboo','leaf','tea'],        // 23 洪七公居
  ['snow','elm','blade','ink'],           // 24 苗人鳳居
  ['noon','cinnabar','blade','censer'],   // 25 武道大會
  ['fire','pitch','sun','censer'],        // 26 黑木崖
  ['dawn','cinnabar','peak','sutras'],    // 27 嵩山派
  ['dawn','sandal','lotus','censer'],     // 28 少林寺
  ['noon','elm','peak','ink'],            // 29 泰山派
  ['clear','limestone','leaf','herbs'],   // 30 平一指居
  ['rain','woad','lotus','sutras'],       // 31 恆山派
  ['dawn','jade','wave','tea'],           // 32 海邊小屋
  ['blossom','plum','lotus','qin'],       // 33 峨嵋派
  ['evening','limestone','peak','ink'],   // 34 崆峒派
  ['rain','violet','star','herbs'],       // 35 星宿海
  ['pine','jade','peak','sutras'],        // 36 青城派
  ['fire','violet','leaf','herbs'],       // 37 五毒教
  ['clear','woad','cloud','ink'],         // 38 摩天崖
  ['snow','frost','blade','sutras'],      // 39 凌霄城
  ['evening','elm','wave','tea'],         // 40 悅來客棧
  ['grotto','violet'],                    // 41 山洞
  ['grotto','jade',null,'lotus'],         // 42 無量山洞
  ['clear','woad','cloud','sutras'],      // 43 武當派
  ['pine','plum','leaf','herbs'],         // 44 蝴蝶谷
  ['blossom','jade','flower','qin'],      // 45 程瑛居
  ['grotto','sandal'],                    // 46 金蛇山洞
  ['dawn','sandal','sun','sutras'],       // 47 一燈居
  ['evening','pitch','peak','censer'],    // 48 鐵掌山
  ['pine','bamboo','leaf','herbs'],       // 49 藥王莊
  ['snow','ochre','blade','tea'],         // 50 閰基居
  ['clear','bamboo','leaf','tea'],        // 51 丐幫
  ['dawn','woad','wave','sutras'],        // 52 燕子塢
  ['pine','elm','star','qin'],            // 53 擂鼓山
  ['clear','jade','leaf','herbs'],        // 54 薛慕華居
  ['rain','plum','flower','qin'],         // 55 梅莊
  ['noon','cinnabar','blade','ink'],      // 56 福威鏢局
  ['dawn','woad','blade','ink'],          // 57 華山派
  ['pine','jade','wave','qin'],           // 58 衡山派
  ['evening','ochre','blade','tea'],      // 59 田伯光居
  ['noon','ochre','sun','tea'],           // 60 龍門客棧
  ['evening','cinnabar','cloud','tea'],   // 61 高昇客棧
  ['rain','ochre','lotus','censer'],      // 62 破廟
  ['dawn','sandal','wheel','sutras'],     // 63 天寧寺
  ['clear','elm','cloud','ink'],          // 64 南賢居
  ['grotto','bamboo'],                    // 65 山洞
  ['grotto','cinnabar'],                  // 66 山洞
  ['grotto','woad'],                      // 67 山洞
  ['snow','frost','cloud','qin'],         // 68 崑崙派
  ['noon','limestone','sun','herbs'],     // 69 白駝山
  ['dawn','jade','peak','ink'],           // 70 小蝦米居
  ['evening','cinnabar','wave','censer'], // 71 神龍教
  ['evening','frost','flame','ink'],      // 72 冰火島
  ['clear','violet','wave','herbs'],      // 73 靈蛇島
  ['noon','limestone','blade'],           // 74 俠客島
  ['blossom','plum','flower','qin'],      // 75 桃花島
  ['fire','woad','star','ink'],           // 76 霹靂堂
  ['rain','bamboo','wave','tea'],         // 77 萬鱷島
  ['noon','jade','sun','tea'],            // 78 浡泥島
  ['grotto','elm'],                       // 79 山洞
  ['rain','plum','flower','lotus'],       // 80 絕情谷底
  ['evening','woad','blade'],             // 81 思過崖
  ['grotto','pitch'],                     // 82 梅莊地牢
  ['grotto','sandal','star'],             // 83 聖堂
].map(([climate,palette,motif,object],id)=>{
  const [wood,silk,gold,stone] = cloths[palette];
  return Object.freeze({id,climate,palette,motif,object,wood,silk,gold,stone});
});
for (const row of Object.values(weather)) Object.freeze(row);

export function placeStyle(id) { return places[id]; }
export function sunlightAt(id,cave) {
  return weather[cave ? 'grotto' : places[id]?.climate ?? 'clear'];
}
