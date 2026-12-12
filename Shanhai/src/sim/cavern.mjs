// The cave borrows the coast's stable encounter IDs so a checkpoint or
// replay can use the same core protocol. Its places, enemies and rewards
// belong to this chapter alone.
export const caveBeasts={
  grunt:['溺影','Drowned Shade',64,.48,3.34],
  archer:['听潮巫','Tide Listener',55,.47,2.57],
  brute:['岩甲傀','Calcite Golem',139,.76,2.23],
  turtle:['玄甲鼍','Ironhide',955,1.38,2.4],
  fish:['吞珠鲵','Pearl Eater',872,1.24,3.6],
  wing:['哭潮鸮','Weeping Owl',927,1.30,3.3],
  kui:['蛊雕','Gudiao',4010,2.3,2.7],
};
export const cavePowers=[
  {name:'镇潭',en:'Still',desc:'压住暗潮，延长喘息时间',detail:'Quiet the deep and slow attacks'},
  {name:'驭响',en:'Echo',desc:'保留回声印 · 雷震截断余响',detail:'Use Surge to interrupt echoes'},
  {name:'唤潮',en:'Flood',desc:'激起第四潮，争取高阶武备',detail:'Risk a fourth tide for better gear'},
];
export const caveSites={
  prayer:['听泉赐福','Listen to the spring'],
  altar:['决定回声印归属','Choose the fate of the echo'],
  sluice:['落闸镇伏副声','Dampen the undertow'],
  vault:['取灵珠 · 鸣泉','Claim the Chime Pearl'],
  well:['取灵珠 · 甘霖','Claim the Rain Pearl'],
  nest:['取灵珠 · 骁心','Claim the Valor Pearl'],
  return:['循声直达祭坛','Follow the echo to the altar'],
};
export const pearls=[
  {id:'well',room:10,zh:'甘霖 · 出发时多一瓶药',en:'Rain · Start with an extra potion'},
  {id:'vault',room:15,zh:'鸣泉 · 初始神力 +20',en:'Chime · Start with 20 more energy'},
  {id:'nest',room:20,zh:'骁心 · 解锁绝技后初始战意 +25',en:'Valor · Start with 25 more valor after Lv.45'},
];
export function caveObjective(s,en){
  const pair=s.victory?['开启蛊雕宝箱','Claim Gudiao’s chest']:
    s.phase?['看涟漪 · 闪避伏击','Watch the ripples · Dodge']:
    s.power>=0?['渡悬骨桥 · 进入巢宫','Cross Bone Bridge']:
    s.seal?['持回声印 · 返回金羽祭坛','Take the echo to the altar']:
    s.room<2?['沿百窍廊到灵泉台','Head to Spirit Spring']:
    s.room===2?['寻一守卫 · 夺回声印','Claim a guardian’s echo']:
    s.target===18?['折翼庭 · 寻哭潮鸮','Track the Weeping Owl']:
    s.target===13?['寒魄潭 · 寻吞珠鲵','Track the Pearl Eater']:
    ['伏鳞涧 · 寻玄甲鼍','Track Ironhide'];
  return pair[en?1:0];
}
export function collectPearl(s,site,notice){
  const i=pearls.findIndex(p=>p.id===site);
  if(i<0)return;
  const p=pearls[i],flag=1<<i;
  if(s.profile.pearls&flag)return;
  s.profile.pearls=(s.profile.pearls??0)|flag;
  notice(s,'灵珠入藏 · '+p.zh,'Pearl kept · '+p.en);
}
