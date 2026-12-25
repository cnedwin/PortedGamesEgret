import {realm,realms} from './sim/realms.mjs';
import {powersFor} from './sim/chapter.mjs';
import {depthLimit,depths} from './sim/depth.mjs';
export const copy={
  vista:['观景','Scenic view'],finale:['归印','Seal'],skipScene:['跳过归印镜头','Skip seal scene'],
  closer:['拉近镜头','Zoom in'],farther:['拉远镜头','Zoom out'],reframe:['复位镜头','Reset view'],
  vistaHint:['拖动环视  ·  双指缩放  ·  轻点隐藏或显示界面','Drag to orbit  ·  Pinch to zoom  ·  Tap to hide or show controls'],
  vistaKeys:['拖动或 WASD 环视  ·  Q / R 缩放  ·  空格隐藏界面  ·  F 复位','Drag or WASD to orbit  ·  Q / R to zoom  ·  Space for a clean view  ·  F to reset'],
  bookPrev:['上卷','Prev'],bookNext:['下卷','Next'],resumeShort:['续行','Resume'],
  pacts:['山海契','Pacts'],bind:['缔结','Bind'],bound:['已缔结','Bound'],fragments:['残片收集','Shards found'],
  pactTip:['开首领宝箱得契，三处秘藏各提一阶。一次缔结一契，再点可卸下。','Boss chests grant pacts. Each cache adds a rank. Tap again to unbind.'],
  conquest:['十域征印','Realm Marks'],pursue:['前往征印','Enter realm'],unlockMarks:['已解锁十域征印  ·  前往神域图','Realm Marks unlocked · Open Realms'],
  mark0:['伏兽','Hunt'],mark1:['破境','Ascent'],mark2:['无殇','Unbroken'],
  markGoal0:['同一局击败三位守卫','Defeat all three guardians in one run'],
  markGoal1:['祭坛选第三条路线，以三重通关','Pick the third altar path and clear Depth III'],
  markGoal2:['三重通关，全局零阵亡且精准反击至少三次','Clear Depth III with no deaths and 3+ counters'],
  markHint:['可分次完成  ·  开启终箱结算，镜砂只在首次得印时发放','Open the final chest to bank marks. Each pays glass once.'],
  markReady:['待开终箱','Open final chest'],markSaved:['已得印','Earned'],markMissed:['下局再战','Next run'],
  markGold:['新得征印','New marks'],markAll:['三十印圆满','All 30 marks earned'],
  journeyComplete:['十域已定  ·  可重游各章，补齐兽印与契片','All realms cleared. Return for missing seals and shards.'],
  ending:['天光重临','DAYBREAK'],fragment:['契片','Shard'],bossPact:['山海契','Pact'],
  bestiary:['山海录','Bestiary'],travel:['确认启程','Travel'],chapterWord:['第','Chapter'],
  realms:['神域图','Realms'],realmNext:['进入下一章','Next chapter'],realmSelect:['选择神域','Choose a realm'],
  switchRealm:['改道前往新神域？','Change realm?'],reroute:['结束本局，保留成长与已领取的物品','End this run and keep your gear and progress'],
  routeReady:['已开启','Open'],routeLocked:['通关前章开启','Clear the previous realm'],
  routeCarry:['等级、转职、武备和珍藏随行  ·  赐福与铭纹重新选择','Keep gear and relics. Pick new blessings and inscriptions.'],
  atlas:['山海珍藏','Treasures'],etch:['洗炼 · 镜砂 1','Reroll · 1 glass'],glass:['镜砂','Glass'],
  glassHint:['青丘宝箱产出镜砂','Find glass in the Palace'],
  caveMark:['回声印','Echo'],foxMark:['心镜印','Mirror'],lamp:['照妖灯','Lamp'],quietGate:['镇潭闸','Still waters'],
  caveMap:['灵泉、玉龛、悬棺崖藏有灵珠  ·  精闪破余响','Visit the spring, reliquary and tombs for pearls. Dodge the echo.'],
  foxMap:['无倒影的桥是幻象  ·  舆图只记录真路','Bridges without reflections are illusions. Only true paths appear here.'],
  caveHint:['涟漪收拢时精闪，截断余响','Dodge as the ripple closes to silence echoes'],
  foxHint:['看水中倒影，精闪真身破幻','Follow the reflection. Dodge the real attack.'],
  caveEnd:['深潭归寂','THE DEEP FALLS SILENT'],foxEnd:['明月照青丘','MOON OVER QINGQIU'],
  title:['山海·夺天','Shanhai · The Stolen Heavens'],
  chapter:['第一章  ·  流波雷渊','CHAPTER  I    ·    TIDAL THUNDER'],
  start2:['探 入 沉 窟','ENTER THE CAVES'],start3:['踏 入 幻 宫','ENTER THE PALACE'],
  resume2:['续 行 沉 窟','RESUME THE CAVES'],resume3:['续 行 幻 宫','RESUME THE PALACE'],
  trackCache:['秘藏追踪','Track a cache'],keptCache:['已开启','Claimed'],cancelTrack:['取消追踪','Stop tracking'],
  begin:['踏 入 雷 渊','ENTER THE ABYSS'],resume:['续 行 雷 渊','CONTINUE'],
  subtitle:['凡人入渊，夺神之力','Enter the depths. Take the power of a god.'],
  guide:['行路指南','Field guide'],back:['返回','Back'],language:['EN','中文'],
  erosion:['雷蚀','Scorch'],cleanse:['精闪或避伤 4 秒','Perfect dodge or avoid hits for 4s'],
  cleansed:['精闪 · 雷蚀已解','Perfect dodge · Scorch cleared'],
  relayDodge:['精闪','Dodge'],relayFeet:['站位','Position'],relayStrike:['出手','Strike'],
  reviewoutside:['最近失手 · 出手时已离开青圈','Last miss · You struck outside the pool'],
  reviewlate:['最近失手 · 0.75 秒已过，未能出手','Last miss · The 0.75 s window expired'],
  reviewsent:['青圈内及时出手，还雷成功','On time and inside the pool · Bolt returned'],
  coachoutside:['松开方向，留在青圈内','Release movement and stay inside the pool'],
  coachlate:['精闪后 0.75 秒内出手','Strike within 0.75 s of a perfect dodge'],
  returnNow:['青圈内反击 · 还雷','Counter in the pool to return the bolt'],returnBolt:['还雷','Return'],
  boltLanded:['还雷命中','Bolt returned'],riposteLanded:['反击命中','Counter landed'],
  move:['移动','Move'],dodge:['闪避','Dodge'],attack:['连击','Strike'],riposte:['反击','Counter'],skill:['雷震','Surge'],potion:['药','Heal'],
  pause:['暂歇','Rest'],again:['再次挑战','New journey'],quit:['保存并返回','Save & exit'],continue:['继续探险','Resume'],
  dead:['魂归潮岸','THE TIDE RECEDES'],retry:['于休整点重生','Revive at camp'],
  reviveHint:['保留已得珍宝与探索进度','Your loot and exploration are safe'],
  won:['风雨初霁','STORMBROKEN'],end:['雷息于渊，云开见日。','The abyss falls still. Light returns.'],
  map:['山海舆图','Expedition map'],bag:['行囊','Satchel'],gold:['金','Gold'],wear:['佩戴','Equip'],worn:['已佩戴','Equipped'],
  refine:['琢玉','Refine jade'],polish:['琢玉','Refine'],capped:['已圆满','Max rank'],
  purchase:['确认琢玉','Refine'],price:['所需','Cost'],balance:['持有','Owned'],
  short:['金币不足','Not enough gold'],refineError:['未能保存，金币未扣除','Save failed. No gold spent.'],
  permanent:['永久生效  ·  跨局保留','Permanent across journeys'],rank:['阶','Rank'],
  path:['武道','Paths'],origin:['初始职业','Origin'],training:['武道传承','Warrior paths'],
  ascended:['转职成功','New path'],awaken:['惊雷印已觉醒','Thunder sigil awakened'],
  advance1:['免费一转','First path'],advance2:['免费二转','Final path'],
  pathTap:['点左上角转职','Tap portrait'],pathKey:['按 C 转职','C to advance'],
  freeBranch:['免费转职 · 两条分支任选其一','Choose one of two paths for free'],
  ultimateHint:['二转后可用绝技','Ultimates for advanced paths'],
  maxLevel:['已达满级','Max level'],available:['可转职','Advance'],ultimate:['绝技','Ultimate'],
  learn:['选择此道','Take path'],retrain:['重选此道','Retrain'],essence:['洗髓玉','Rebirth jade'],
  changePath:['重选武道','Change path'],trade:['消耗 1 枚洗髓玉','Spend 1 rebirth jade'],
  losePath:['将卸去当前二转，可免费选择新分支下的二转。','This replaces both paths. Your next second path is free.'],
  keepPath:['等级、玉佩和探索进度保留，战意归零。','Keep level, charms and progress. Valor resets.'],
  noJade:['开夔宝箱可得洗髓玉','Open Kui’s chest for rebirth jade'],
  pathError:['未能保存，转职未生效','Could not save. Path unchanged.'],
  pathLocked:['解锁','Unlock'],chooseParent:['先修','Requires'],pathBusy:['绝技施展中','Ultimate in progress'],
  confirmPath:['确认重选','Confirm'],firstPath:['一转','First path'],lastPath:['二转','Second path'],
  currentPath:['当前职业','Current path'],inherited:['已继承','Inherited'],newPath:['新职业','New path'],
  pathSigil:['惊雷印','Thunder sigil'],sigilEffect:['第三击额外回复 3 神力','Third strike grants 3 extra energy'],
  charge:['战意满 100 时施放','Cast at 100 valor'],valor:['战意','Valor'],nextPath:['继续选择二转','View final paths'],
  xp:['历练','XP'],pathSeek:['击败异兽、开夔宝箱，积累历练','Defeat foes and open Kui’s chest for XP'],
  hint8:['武道  C / LT / 点头像     ·     45 级二转后，战意满按 L / RT 施放绝技',
    'Paths  C / LT / tap portrait   ·   At Lv.45 on a final path, spend 100 valor with L / RT'],
  challenge:['还雷试炼','Storm Trial'],duel:['迎战夔','Face Kui'],backTrial:['返回试炼','Trials'],
  trialRules:['临时 Lv.45  ·  演武三阶段，夺印四阶段  ·  不影响主线','Temporary Lv.45 · 3 practice phases or 4 for medals · Story unchanged'],
  spar:['演武  ·  可用药','Practice · Potions'],
  stormDuel:['夺印  ·  禁用药水','Medal · No potions'],
  trialSelect:['转职试玩','Try paths'],temporaryLevel:['临时 Lv.','Temp. Lv.'],
  trialLesson:['落雷将至时闪避，在青圈内按反击，把雷送回夔身上。','Dodge just before lightning strikes. Counter inside the blue pool to return it.'],
  trialGrades:['铜印   击败夔      /      银印   反击 2 次      /      金印   反击 4 次且还雷 1 次','Bronze   Win      /      Silver   2 counters      /      Gold   4 counters + 1 return'],
  medal0:['尚未取得','Unclaimed'],medal1:['铜印','Bronze'],medal2:['银印','Silver'],medal3:['金印','Gold'],
  relic3:['镇山印','Mountain'],relic4:['明王印','Diamond'],relic5:['赤魄印','Soul'],relic6:['追电印','Flash'],
  earned:['已刷新个人纪录','Personal best'],kept:['保留最佳纪录','Best retained'],temporary:['仅本次有效','Session only'],
  challengeGoal:['反击 4 次  ·  还雷 1 次可获金印','Gold · 4 counters + 1 return'],
  link3:['第三击 → 雷震增伤 24','Third hit → Surge deals +24'],
  link4:['反击 → 雷震护身 1.1 秒','Counter → Surge guards for 1.1 s'],
  link5:['雷震 → 第三击回复 10 气血','Surge → Third hit heals 10 HP'],
  link6:['反击 → 首击追电增伤 26','Counter → Next jab deals +26'],
  linked:['连招得势','Combo landed'],linked3:['震山','Quake'],linked4:['护体','Ward'],linked5:['夺魄','Reap'],linked6:['追电','Flash'],
  tryLevel:['临时 Lv.45 试战','Try at Lv.45'],trial:['试战夔','Try vs Kui'],trialWin:['试炼告捷','Trial cleared'],trialLoss:['再整旗鼓','Trial ended'],
  trialAgain:['再次试炼','Retry trial'],trialExit:['返回武道','Back to paths'],trialTag:['演武 · 夔神殿','Trial · Kui'],
  trialNote:['仅供演武，存档与奖励不受影响','Practice only. Saves and loot are unchanged.'],
  trialGuide:['选择任一二转职业即可试战夔','Select a final path to challenge Kui'],
  trialAbility:['演武  ·  战意已满，可用绝技','Trial  ·  Ultimate ready'],
  trialUse:['反击与连击积累战意','Build valor with combos and counters'],
  trialTime:['历时','Time'],trialHp:['剩余气血','Health'],
  forge:['玄锻坊','Forge'],gear:['武备','Gear'],raise:['强化','Temper'],fuse:['合成','Fuse'],scrap:['拆解','Salvage'],
  confirmForge:['确认锻造','Confirm'],material:['选择消耗的同品质武备','Choose a spare of the same grade'],
  cancelForge:['取消','Cancel'],fromGear:['主件','Base'],eatGear:['消耗','Consume'],giveGold:['回收金币','Gold returned'],
  forgeLocked:['已穿戴的武备不可拆解','Equipped gear is protected'],
  forgeError:['存档未写入，武备与金币均未变动','Could not save. Gear and gold are unchanged.'],
  keepPlus:['保留主词条和强化等级','Keep the primary trait and temper level'],
  rollExtra:['进阶后随机获得一个副词条','Roll a secondary trait on fusion'],
  replaceExtra:['进阶后重新随机副词条','Reroll the secondary trait'],
  forgeHint:['两件同品质武备可合成更高一品','Fuse two of one grade to advance'],
  recycle:['批量拆解','Salvage all'],recycleRule:['只拆解未穿戴、未强化的白色和绿色武备','Only unequipped, untempered white and green gear'],
  forgeFull:['武备已满，新掉落自动折金','Rack full. New drops convert to gold.'],
  forgeEmpty:['击败三名敌人获得第一件武备','Defeat three enemies for your first piece'],
  forgeSpare:['还没有同品质的闲置武备','No matching unequipped spare'],
  forgeCap:['已至最高品质','Top grade reached'],forgeMax:['已强化至满级','Fully tempered'],
  noMore:['此操作不可撤销','This cannot be undone'],gearNew:['新获','Found'],gearWear:['已穿戴','Equipped'],
  gearConvert:['武备已满 · 折金','Rack full · Sold'],gearFrom:['开启宝箱可获得更多武备','Open chests to collect more gear'],
  pageBack:['上一页','Prev'],pageNext:['下一页','Next'],traits:['词条','Traits'],match:['共鸣','Resonance'],
  grade0:['白','White'],grade1:['绿','Green'],grade2:['蓝','Blue'],grade3:['紫','Violet'],grade4:['金','Gold'],grade5:['赤','Red'],
  slot0:['护腕','Bracers'],slot1:['甲衣','Cuirass'],slot2:['战靴','Boots'],
  gear0:['素革腕','Rawhide'],gear1:['青竹韦鞲','Bamboo'],gear2:['玄铁臂缚','Dark Iron'],gear3:['云雷腕甲','Thunder'],gear4:['虎贲金鞲','Tiger Guard'],gear5:['烛龙吞日','Sun Eater'],
  gear6:['缀片衣','Lamellar'],gear7:['青鳞甲','Green Scale'],gear8:['秦风札甲','Qin Guard'],gear9:['明光铠','Bright Mirror'],gear10:['山文金甲','Golden Peaks'],gear11:['玄武镇海','Black Tortoise'],
  gear12:['行滕履','Gaiters'],gear13:['鹿皮履','Deerskin'],gear14:['踏潮靴','Tidewalker'],gear15:['逐月战靴','Moonchaser'],gear16:['金翎云履','Goldwing'],gear17:['乘黄追风','Windrider'],
  base0:['第三击伤害','Third hit'],base1:['承伤减免','Damage reduction'],base2:['精闪回神力','Energy on dodge'],
  affix0:['碎岩 · 第三击伤害','Rift · Third hit'],affix1:['逐电 · 反击伤害','Arc · Counter'],affix2:['回澜 · 雷震伤害','Tide · Surge'],
  affix3:['沐血 · 药水回复','Blood · Potion'],affix4:['听雷 · 精闪回神力','Echo · Dodge energy'],affix5:['掠风 · 首击回神力','Gale · Jab energy'],
  inscribe:['择铭','Inscribe'],inscribed:['铭纹已刻','Inscribed'],inscribeTip:['三选一 · 本局生效 · 穿戴同名词条可增强效果','Pick one for this run. Equip a matching trait to boost it.'],
  rune0:['碎岩','Rift'],rune1:['逐电','Arc'],rune2:['回澜','Tide'],rune3:['沐血','Blood'],rune4:['听雷','Echo'],rune5:['掠风','Gale'],
  style0:['震波清群','Crowd clear'],style1:['反击追伤','Counters'],style2:['频放技能','More casts'],
  style3:['连击回血','Sustain'],style4:['闪避接技能','Dodge to cast'],style5:['技能接闪避','Cast to dodge'],
  boosted:['已共鸣','Boosted'],wouldBoost:['共鸣后','With gear'],
  on0:['第三击或反击命中','Third hit or counter'],on1:['反击命中','On counter'],on2:['雷震命中','On Surge'],
  on3:['第三击或反击命中','Third hit or counter'],on4:['精准闪避','On perfect dodge'],on5:['雷震命中','On Surge'],
  proc0:['震波伤害','Wave damage'],proc1:['落雷伤害','Bolt damage'],proc2:['回复神力','Energy gained'],
  proc3:['回复气血','Health gained'],proc4:['雷震冷却','Surge CD'],proc5:['闪避冷却','Dodge CD'],
  none:['击败异兽，开启宝箱以收集玉佩','Defeat a guardian and open its chest for jade'],
  blessing:['神木赐福','A blessing'],altar:['选择决战方式','Choose a strategy'],
  returnDepth:['选择挑战难度','Choose difficulty'],
  depthTip:['首领击中你会叠加雷蚀。精闪或 4 秒不受伤可清空。','Boss hits add Scorch. Perfect dodge or avoid hits for 4s to clear.'],
  depth1:['一重','Depth I'],depth2:['二重','Depth II'],depth3:['三重','Depth III'],
  depthBack:['返回祭坛，重新选择','Back to the altar'],
  approach0:['初战求稳','Safer start'],approach1:['反制','Counter'],approach2:['挑战','High risk'],
  depthMore:['选难度','See levels'],
  phaseFour:['首领多一阶段，受击后承伤提高、治疗减弱','Extra phase. Take more damage and heal less on hit.'],
  chestRule:['宝箱必出 1 件随机装备。武备满时，装备自动折为金币。','One random item per chest. Full racks turn loot into gold.'],
  choose:['选择一项，本次探险生效','Choose one for this expedition'],
  lock:['选定后支路关闭。击败首领，开宝箱领取下列奖励。','Beat the boss for chest loot. Choosing closes side paths.'],
  chain:['连雷','CHAIN'],ripostes:['精准反击','Counters'],best:['最佳连雷','Best chain'],record:['新纪录','New record'],
  hint7:['5 秒内连续反击可触发连雷。神力回满后，额外神力缩短雷震冷却。',
    'Counter again within 5s. At full energy, each bonus shortens Surge cooldown.'],
  perfect:['破 绽  ·  反 击','PERFECT  ·  COUNTER'],noSave:['存储不可用  ·  本次进度仅保留在内存中','Storage unavailable · session only'],
  titleBtn:['返回海岸','Title'],tips:['进入神殿前，击败任一异兽以取得雷印','Claim a thunder mark from any guardian before entering the temple'],
  confirm:['保留已得物品，放弃当前探索进度？','Keep loot and leave this run?'],
  yes:['离开雷渊','End run'],no:['继续探险','Keep playing'],touch:['双指缩放','Pinch to zoom'],
  battle:['长按连击，拖动瞄准  ·  滑动闪避','Hold Strike and drag to aim  ·  Flick Dodge'],
  hint1:['移动  WASD / 左摇杆     ·     连击  J / 长按攻击','Move  WASD / left stick     ·     Strike  J / hold attack'],
  hint2:['闪避  空格     ·     雷震  K 消耗 50 神力     ·     饮药  H','Dodge  Space    ·    Surge  K costs 50 energy    ·    Heal  H'],
  hint3:['互动与择铭  E    ·    舆图  Tab    ·    行囊  B    ·    武备  G    ·    暂停  Esc','Interact / Inscribe  E    ·    Map  Tab    ·    Satchel  B    ·    Gear  G    ·    Pause  Esc'],
  hint4:['拖动连击键瞄准，滑动闪避键定向躲招，精准闪避后按连击反击。','Drag Strike to aim. Flick Dodge at impact and strike to counter.'],
  hint5:['雷蚀增加承伤、减少回复。精闪或避伤 4 秒清除。','Scorch raises damage and cuts healing. Dodge perfectly or avoid hits for 4s.'],
  hint6:['手柄  A 连击  B 闪避  X 雷震  Y 互动  LB 行囊   ·   双指或右侧上下滑动缩放','Pad  A Strike  B Dodge  X Surge  Y Use  LB Satchel   ·   Drag at right to zoom'],
  drained:['闸开','Drained'],foresight:['观雷','Sight'],seal:['雷印','Mark'],phase:['阶','Phase'],
  notes:['舆图中的金菱标记指引下一段路','Follow gold diamonds to your next destination'],
  stream:['异兽现身','Approaching encounter'],waitForModels:['正在载入附近的异兽，战斗已暂停','Loading nearby creatures. Combat is paused.'],
  retryModels:['模型载入失败 · 重试','Models unavailable · Retry'],
  guideKey:['操作','Controls'],abandon:['重新出发','Start anew']
};
export const words=(key,en=false)=>copy[key]?.[+en]??key;
export const startText=(s,hasSave,en)=>s.chapter>=4?(en?(hasSave?'RESUME':'EMBARK'):(hasSave?'续行':'启程')+' · '+realms[s.chapter-1].name):words(s.chapter?(hasSave?'resume':'start')+s.chapter:hasSave?'resume':'begin',en);
// The final chest already has a minimum roll in every route. By chapter
// three all depths have the same item floor. Only the gold multiplier rises.
export function chestReward(s,en,n=0){
  const {gold=1,tier=2}=depths[n]??{};
  const floor=Math.max(Math.min(4,(s.chapter??1)+1),tier);
  const grade=words('grade'+floor,en);
  const coins=gold===1?(en?'Base gold':'常规金币'):(en?gold+'× gold':gold+' 倍金币');
  return {floor,reward:coins+'  ·  '+grade+(en?' gear or better':'色或更高品质装备')};
}

// Canvas rows, keyboard shortcuts and the screen reader share this order.
// Only the final difficulty choice commits the third altar route.
export function altarPanel(s,en,difficulty){
  const tr=k=>words(k,en),cap=depthLimit(s),paths=powersFor(s);
  const who=difficulty?paths[2]:realm(s);
  const title=difficulty?who[en?'en':'name']:who[en?'foe':'boss'];
  const heading=title+'  ·  '+tr(difficulty?'returnDepth':'altar');
  const tip=tr(difficulty?'depthTip':'lock'),foot=tr('chestRule');
  const rows=paths.map((o,i)=>{
    const n=i+1;
    if(!difficulty){
      const name=(en?o.en:o.name)+'  ·  '+tr('approach'+i);
      if(i!==2)return {id:'choice'+i,name,detail:en?o.detail:o.desc,...chestReward(s,en)};
      const range=depths[1].gold+(cap>1?'–'+depths[cap].gold:'');
      const reward=(en?range+'× gold':range+' 倍金币')+'  ·  '+tr('depthMore')+'  ›';
      return {id:'choice2',name,detail:tr('phaseFour'),reward};
    }
    const {harm,loss}=depths[n],hit=Math.round(harm*100),heal=Math.round(loss*100);
    const detail=en?n+' stack'+(n===1?'':'s')+' max  ·  +'+hit+'% harm, −'+heal+'% healing per stack':
      '雷蚀最多 '+n+' 层  ·  每层承伤 +'+hit+'%，治疗 −'+heal+'%';
    const locked=n>cap;
    const unlock=en?'Unlock at '+i+' clear'+(i===1?'':'s'):'累计通关 '+i+' 次解锁';
    const name=tr('depth'+n)+(locked?'  ·  '+unlock:'');
    return {id:'depth'+n,name,detail,locked,...chestReward(s,en,n)};
  });
  return {heading,tip,foot,rows};
}
