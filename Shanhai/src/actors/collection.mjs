// Only approved, locally packed assets belong in this table. The combat and
// save keys stay stable. Each row can ship independently of the other rows.
export const collection={
  xuantuo:{chapter:2,kind:'turtle',rig:'land',size:4.31,cadence:6.34,hue:[0.08,0.96,0.63]},
  tunzhuni:{chapter:2,kind:'fish',rig:'land',size:4.37,cadence:5.4,hue:[0.46,0.327,1.24]},
  kuchaoxiao:{chapter:2,kind:'wing',rig:'eagle',size:3.23,cadence:5.08,hue:[0.98,0.36,0.22],span:0.61},
  gudiao:{chapter:2,kind:'kui',rig:'eagle',size:5.39,cadence:5.41,hue:[0.09,1.04,1.22]},
  jingjiashou:{chapter:3,kind:'turtle',rig:'land',size:4.28,cadence:6.34,hue:[0.18,1.081,1.12]},
  huanlinji:{chapter:3,kind:'fish',rig:'siren',size:3.76,cadence:5.4,hue:[0.88,0.32,1.12]},
  danxialuan:{chapter:3,kind:'wing',rig:'eagle',size:3.46,cadence:5.35,hue:[1.55,0.28,0.09],span:0.54},
  jiuweihu:{chapter:3,kind:'kui',rig:'fox',size:7.14,cadence:6.15,hue:[1.18,0.251,0.386]},
  shijiaxi:{chapter:4,kind:'turtle',rig:'land',size:4.39,cadence:6.35,hue:[1.047,0.387,0.218]},
  lieshiyuan:{chapter:4,kind:'fish',rig:'ape',size:3.58,cadence:5.9,hue:[1.217,0.392,0.167]},
  chisun:{chapter:4,kind:'wing',rig:'eagle',size:3.641,cadence:5.81,hue:[1.28,0.243,0.066]},
  zheng:{chapter:4,kind:'kui',rig:'leopard',size:6.96,cadence:6.44,hue:[1.28,0.314,0.066]},
  tonglushou:{chapter:5,kind:'turtle',rig:'land',size:4.42,cadence:6.43,hue:[1.36,0.363,0.107]},
  yanweishe:{chapter:5,kind:'fish',rig:'dragon',size:3.69,cadence:5.41,hue:[1.52,0.22,0.068]},
  huiyuya:{chapter:5,kind:'wing',rig:'eagle',size:3.49,cadence:5.6,hue:[1.24,0.343,0.242]},
  bifang:{chapter:5,kind:'kui',rig:'crane',size:5.66,cadence:6.12,hue:[1.55,0.18,0.033]},
  zhenshuiyuan:{chapter:6,kind:'turtle',rig:'land',size:4.47,cadence:6.27,hue:[0.141,0.942,0.817]},
  bailangjiao:{chapter:6,kind:'fish',rig:'shark',size:3.98,cadence:5.71,hue:[0.21,0.65,1.1]},
  huanyulu:{chapter:6,kind:'wing',rig:'eagle',size:3.98,cadence:5.39,hue:[0.269,1.1,1.13]},
  manman:{chapter:6,kind:'kui',rig:'pair',size:5.42,cadence:5.41,hue:[0.102,0.87,0.96]},
  jibeiao:{chapter:7,kind:'turtle',rig:'land',size:4.16,cadence:6.47,hue:[0.935,0.713,0.427]},
  shigulang:{chapter:7,kind:'fish',rig:'land',size:4.28,cadence:6.55,hue:[0.371,0.667,1.11]},
  guyuan:{chapter:7,kind:'wing',rig:'eagle',size:4.45,cadence:5.28,hue:[1.031,0.618,0.328],span:0.394},
  qiongqi:{chapter:7,kind:'kui',rig:'tiger',size:6.29,cadence:6.77,hue:[1.27,0.458,0.158]},
  shishi:{chapter:8,kind:'turtle',rig:'land',size:4.15,cadence:5.81,hue:[1.14,0.875,0.471]},
  jinni:{chapter:8,kind:'fish',rig:'land',size:4.61,cadence:6.143,hue:[1.37,0.726,0.137]},
  xuanhe:{chapter:8,kind:'wing',rig:'eagle',size:3.99,cadence:5.29,hue:[0.115,0.866,0.947],span:0.244},
  luwu:{chapter:8,kind:'kui',rig:'fox',size:7.27,cadence:6.72,hue:[1.26,0.715,0.242]},
  duzhaotuo:{chapter:9,kind:'turtle',rig:'land',size:4.57,cadence:6.14,hue:[0.327,0.91,0.32]},
  qinglinhui:{chapter:9,kind:'fish',rig:'dragon',size:3.94,cadence:5.44,hue:[0.568,1.05,0.178]},
  zhangyifu:{chapter:9,kind:'wing',rig:'bat',size:3.71,cadence:5.17,hue:[0.721,0.283,1.17]},
  xiangliu:{chapter:9,kind:'kui',rig:'hydra',size:9.42,cadence:5.8,hue:[0.321,1.17,0.315]},
  xuanbingpi:{chapter:10,kind:'turtle',rig:'land',size:4.37,cadence:5.12,hue:[0.33,0.814,1.26]},
  yanzongshou:{chapter:10,kind:'fish',rig:'land',size:4.43,cadence:5.96,hue:[1.238,0.296,0.117]},
  jiyexiao:{chapter:10,kind:'wing',rig:'eagle',size:3.74,cadence:5.26,hue:[0.511,0.377,1.251],span:0.31},
  zhuyin:{chapter:10,kind:'kui',rig:'dragon',size:6.87,cadence:5.4,hue:[1.55,0.297,0.068]}
};
export const collectibleIds=Object.keys(collection);
const byRealm=[];
for(const id of collectibleIds){
  const {chapter,kind}=collection[id];
  (byRealm[chapter]??={})[kind]=id;
}
export function collectibles(s){return s.trial&&!s.hunt?undefined:byRealm[s.chapter]}
