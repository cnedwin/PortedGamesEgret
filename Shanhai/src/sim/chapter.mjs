import {roomsFor,terrain,nextHop} from './level.mjs';
import {mirrorBeasts,mirrorSites,mirrorPowers,mirrorObjective} from './mirror.mjs';
import {realm,cleared,clearKeys,recorded,pact} from './realms.mjs';
import {claimMarks,bonus} from './conquest.mjs';
import {caveBeasts,caveSites,cavePowers,caveObjective,collectPearl} from './cavern.mjs';
import {AMULETS,equip} from './jade.mjs';
import {depthLimit,stormRule} from './depth.mjs';
import {dropGear,pending,choices} from './forge.mjs';
import {earnXp} from './progression.mjs';
export {AMULETS,equip};

export const BLESSINGS=[
  {name:'回春',en:'Vitality',desc:'消灭敌人回复 6 气血',detail:'Heal 6 on each kill'},
  {name:'奔雷',en:'Surge',desc:'连击或反击命中多得 6 神力',detail:'Strike or counter for +6 energy'},
  {name:'破军',en:'Ravage',desc:'第三击威力提高六成',detail:'Third strike deals 60% more'},
];
export const POWERS=[
  {name:'镇雷',en:'Seal',desc:'封存雷印，平息雷暴，消除雷环',detail:'Seal your mark to quell storm rings'},
  {name:'驭雷',en:'Wield',desc:'保留雷印，雷震连锁并反制夔',detail:'Keep the mark and counter Kui'},
  {name:'还雷',en:'Return',desc:'四阶段 · 受击叠雷蚀 · 双倍金币',detail:'4 phases · Hits stack Scorch · 2× gold'},
];

export const powersFor=s=>s.chapter>=4?realm(s).powers:s.chapter===3?mirrorPowers:s.chapter===2?cavePowers:POWERS;

const beastTable={
  grunt:['潮卒','Tideborn',47,.48,3.2],
  archer:['唤雷者','Stormcaller',39,.47,2.45],
  brute:['石卫','Stone Guard',106,.76,2.15],
  turtle:['旋龟','Whorl Shell',690,1.38,2.35],
  fish:['赤鱬','Crimson Ru',620,1.24,3.55],
  wing:['蠃鱼','Wingfin',650,1.30,3.25],
  kui:['夔','Kui',3050,2.3,2.50],
};

export function random(s){
  s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;
  return s.rng/4294967296;
}

export function enemy(s,room,kind,dx=0,dz=0,elite=false){
  const [zh,en,hp,radius,speed]=(s.chapter>=4?realm(s).beasts:s.chapter===3?mirrorBeasts:s.chapter===2?caveBeasts:beastTable)[kind];
  const site=roomsFor(s)[room];
  const major=radius>1;
  const maxHp=elite?Math.round(hp*1.5):hp;
  const e={id:major?kind:'mob'+s.next++,kind,room,major,elite,radius,speed,
    name:elite?'蚀雷·'+zh:zh,en:elite?'Charged '+en:en,
    x:site.x+dx,z:site.z+dz,hp:maxHp,maxHp,
    angle:0,moving:false,hit:0,attack:0,dodge:0,skill:0,
    windup:0,windupMax:0,cooldown:.35+random(s)*.85,stun:0,moveNo:0,death:0,phase:1};
  e.homeX=e.x;
  e.homeZ=e.z;
  if(s.chapter)e.chapter=s.chapter;
  s.enemies.push(e);
  return e;
}

function prop(s,id,kind,room,dx,dz,name,en,boss=null){
  const r=roomsFor(s)[room];
  if(s.chapter>=4){
    const {gate,mark,sign}=realm(s);
    if(id==='prayer')[name,en]=['祭拜 · '+r.name,'Pray at '+r.en];
    if(id==='altar')[name,en]=['决定'+mark.name+'归属','Decide the '+mark.en+' mark'];
    if(id==='sluice')[name,en]=[gate.name,gate.en];
    if(id==='return')[name,en]=['乘印直达祭坛','Travel to the altar'];
    if(kind==='vault')[name,en]=['取'+sign[0]+'残片','Claim '+sign[1]+' shard'];
  }
  if(s.chapter===3&&mirrorSites[id])[name,en]=mirrorSites[id];
  if(s.chapter===2&&caveSites[id])[name,en]=caveSites[id];
  s.objects.push({id,kind,room,x:r.x+dx,z:r.z+dz,name,en,boss,used:false,active:!boss});
}

export function populate(s){
  for(const [room,kind] of [[8,'turtle'],[13,'fish'],[18,'wing'],[5,'kui']]){
    const boss=enemy(s,room,kind);
    prop(s,kind+'Chest','chest',room,0,1.7,boss.name+'宝箱',boss.en+' Chest',boss.id);
  }
  prop(s,'prayer','shrine',2,0,1,'选择赐福','Choose a blessing');
  prop(s,'altar','altar',3,0,0,'决定雷印归属','Decide the mark', 'seal');
  prop(s,'sluice','gate',8,4,-1,'开启水闸','Drain the water','turtle');
  prop(s,'vault','vault',15,0,0,'引雷开启秘藏','Open the secret vault','fish');
  prop(s,'well','vault',10,0,0,'打捞遗珍','Salvage jade');
  prop(s,'nest','vault',20,0,0,'拾取遗珍','Recover jade');
  prop(s,'return','gate',2,0,-5,'引雷直达祭坛','Warp to altar','seal');

  // Keep a clear landing and prayer area. Branch packs vary in position and elite role.
  for(const room of [0,1,6,7,9,10,11,12,14,15,16,17,19,20]){
    const count=room===0?3:room===1?5:3+Math.floor(random(s)*4);
    const start=random(s)*Math.PI*2;
    for(let i=0;i<count;i++){
      const angle=i/count*Math.PI*2+start;
      const d=2+random(s)*1.9;
      const kind=room===0?'grunt':i===1?'archer':i===3?'brute':'grunt';
      if(room===0)enemy(s,room,kind,(i-1)*2.35,-4-Math.abs(i-1));
      else enemy(s,room,kind,Math.cos(angle)*d,Math.sin(angle)*d,room>5&&i===0&&random(s)<.5);
    }
  }
}

export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const direction=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);

export function emit(s,type,actor,extra){
  s.events.push({type,id:actor.id,x:actor.x,z:actor.z,angle:actor.angle??0,...extra});
}
export function notice(s,text,en){
  emit(s,'notice',s.player,{text,en});
}

function award(s,o){
  const final=o.boss==='kui',vault=o.kind==='vault';
  // Derive each chest roll from its origin. Opening order, combat RNG and
  // save/reload cannot change a particular reward.
  const lootSeed={rng:(s.seed^Math.imul(o.room+1,0x9e3779b9))>>>0};
  const amount=(s.chapter>=4?(final?410+s.chapter*30:vault?135:200):s.chapter===3?(final?430:vault?120:175):s.chapter===2?(final?330:vault?90:140):(final?240:vault?68:100))+Math.floor(random(lootSeed)*32);
  const gold=final&&s.power===2?Math.floor(amount*stormRule(s).gold):amount;
  const p=s.profile;
  p.gold+=gold;
  const index=final?realm(s).loot:vault?4:['turtle','fish','wing'].indexOf(o.boss);
  const contract=s.chapter>=4&&final,fragment=s.chapter>=4&&vault;
  const bit=fragment?1<<((s.chapter-4)*3+caches.indexOf(o.id)):0;
  const duplicate=contract?cleared(p,s.chapter)>0:fragment?!!(p.fragments&bit):p.items.includes(index);
  if(fragment)p.fragments=(p.fragments??0)|bit;
  if(!contract&&!fragment){
    if(!duplicate)p.items.push(index);
    if(p.equipped===-1)equip(s,index);
  }
  const mark=contract||fragment?pact(p,s.chapter):null;
  const loot=mark?{name:mark.name+(fragment?'残片':''),en:mark.en+(fragment?' shard':' pact')}:AMULETS[index];
  const potion=s.player.potions<6?1:0;
  s.player.potions+=potion;
  if(duplicate)p.gold+=40;
  const amountGold=gold+(duplicate?40:0);
  if(final){
    p.essence=(p.essence??0)+1;
    earnXp(s,220);
  }
  const gear=dropGear(s,o.room);
  if(!final&&!vault){
    s.runes??={total:0,picks:[]};
    s.runes.total++;
  }
  // Evaluate before incrementing nightClears so the story finale only unlocks conquest.
  const conquest=final?claimMarks(s):0;
  const dust=(s.chapter===3?(final?3:vault?2:1):s.chapter>=4&&duplicate&&(fragment||contract)?1:0)+bonus(conquest);
  if(dust)p.dust=(p.dust??0)+dust;
  const prize=contract?{pact:s.chapter}:fragment?{fragment:bit}:{item:index};
  s.lastReward={...prize,...(dust?{dust}:{}),gearId:gear?.id,amount:amountGold,duplicate,potion,final,essence:final?1:0,x:o.x,z:o.z};
  if(conquest)s.lastReward.conquest=conquest;
  emit(s,'chest',o,s.lastReward);
  const zh=(dust?'镜砂 +'+dust+' · ':'')+loot.name+(duplicate?'折金':'')+'  ·  金 +'+amountGold;
  const en=(dust?'Glass +'+dust+' · ':'')+loot.en+(duplicate?' sold':'')+'  ·  +'+amountGold+' gold';
  notice(s,zh+(potion?'  ·  药 +1':'')+(final?'  ·  洗髓玉 +1':''),
    en+(potion?'  ·  +1 potion':'')+(final?'  ·  +1 rebirth jade':''));
  if(s.chapter===2&&vault)collectPearl(s,o.id,notice);
  if(final){
    if(s.chapter){
      const key=clearKeys[s.chapter-1];
      p[key]=(p[key]??0)+1;
      if(s.chapter===4&&!duplicate&&p.pact===undefined)p.pact=4;
    }
    p.clears++;
    s.newBest=s.maxChain>(p.bestChain??0)||s.ripostes>(p.bestRipostes??0);
    p.bestChain=Math.max(p.bestChain??0,s.maxChain);
    p.bestRipostes=Math.max(p.bestRipostes??0,s.ripostes);
    s.player.ultimate=0;
    s.mode='won';
    s.blessing=-1;
    s.seal=false;
    emit(s,'win',s.player);
  }
}

export function reveal(s,foe){
  if(!foe.major)return;
  const page=['turtle','fish','wing','kui'].indexOf(foe.kind);
  const seal=((s.chapter??1)-1)*4+page;
  if(!s.trial&&page>=0&&!recorded(s.profile,seal))s.profile.codex=(s.profile.codex??0)+2**seal;
  if(s.chapter===9&&page>=0&&page<3)s.slayerOrder=(s.slayerOrder??0)*10+page+1;
  const reward=s.objects.find(o=>o.boss===foe.id&&o.kind==='chest');
  reward.active=true;
  reward.x=foe.x;
  reward.z=foe.z;
  if(foe.kind==='kui'){
    s.victory=true;
    s.hazards.length=0;
    if(s.chapter>=4)notice(s,'战胜'+realm(s).boss+' · 开启首领宝箱',realm(s).foe+' defeated · Open the chest');
    else if(s.chapter===3)notice(s,'月出云散 · 开启九尾狐宝箱','Illusion broken · Open the Fox’s chest');
    else if(s.chapter===2)notice(s,'回声消散 · 开启蛊雕宝箱','Silence · Open Gudiao’s chest');
    else notice(s,'风停雨歇 · 开启夔宝箱','The storm abates · Open Kui’s chest');
    return;
  }
  s.keys++;
  s.seal=true;
  for(const o of s.objects)if(o.boss===foe.id||o.boss==='seal')o.active=!o.used;
  if(foe.kind==='wing')s.foresight=true;
  if(s.keys===1){
    // A repeat pass through the now electrified court teaches the newly won ability.
    for(let i=0;i<8;i++) enemy(s,2,'grunt',Math.sin(i*Math.PI/4)*5,Math.cos(i*Math.PI/4)*5);
  }
  if(s.chapter>=4){
    const {mark,gate}=realm(s);
    const zh=[gate.name,'秘藏封印已解','预警提前'][page];
    const en=[gate.en,'Cache unlocked','Earlier warnings'][page];
    notice(s,mark.name+' · '+zh,mark.en+' · '+en);
    return;
  }
  if(s.chapter===3){
    if(foe.kind==='turtle')notice(s,'心镜印 · 点亮照妖灯','Mirror claimed · Light the lamp');
    if(foe.kind==='fish')notice(s,'心镜印 · 秘藏已开','Mirror claimed · Cache open');
    if(foe.kind==='wing')notice(s,'心镜印 · 预知幻影','Mirror claimed · Earlier warnings');
    return;
  }
  if(s.chapter===2){
    if(foe.kind==='turtle')notice(s,'夺得回声印 · 可落闸镇伏副声','Echo claimed · Dampen the undertow');
    if(foe.kind==='fish')notice(s,'夺得回声印 · 封玉龛已开','Echo claimed · Reliquary open');
    if(foe.kind==='wing')notice(s,'夺得回声印 · 可提前察觉伏击','Echo claimed · Earlier ambush warnings');
    return;
  }
  if(foe.kind==='turtle')notice(s,'已夺雷印 · 开启东侧水闸','Mark claimed · Open the eastern sluice');
  if(foe.kind==='fish')notice(s,'已夺雷印 · 西南秘藏已解锁','Mark claimed · Southwest vault unlocked');
  if(foe.kind==='wing')notice(s,'已夺雷印 · 能提前感知落雷','Mark claimed · Earlier storm warnings');
}

function nearestObject(s){
  let result=null, best=3.05;
  for(const o of s.objects){
    if(!o.active||o.used)continue;
    const d=distance(s.player,o);
    if(d<=best){best=d;result=o;}
  }
  return result;
}

// Tracking is a compass preference. It never marks a room as seen, opens
// a sealed reliquary or creates a walkable link through a mirror.
export const caches=['well','vault','nest'];
export function trackCache(s,index){
  const site=s.objects.find(o=>o.id===caches[index]);
  if(!site||s.power>=0||s.trial||s.mode!=='play'||site.used)return false;
  if(s.trail===site.id)delete s.trail;
  else s.trail=site.id;
  updatePrompt(s);
  return true;
}

export function updatePrompt(s){
  const near=nearestObject(s);
  s.prompt=near?.id??null;
  s.target=s.victory||s.power>=0?5:s.seal?3:s.room>=16?18:s.room>=11?13:s.room>=6?8:s.room<2?2:8;
  if(s.trail){
    const site=s.objects.find(o=>o.id===s.trail);
    if(!site||site.used||s.power>=0)delete s.trail;
    else s.target=site.active?site.room:s.objects.find(o=>o.kind==='chest'&&o.boss===site.boss).room;
  }
  // Show the next connected room, not a straight line through an abyss.
  s.nextRoom=nextHop(s.room,s.target,s);
}

export function prompt(s,en=false){
  const o=s.objects.find(o=>o.id===s.prompt);
  if(o)return en?o.en:o.name;
  return pending(s)>0&&!s.victory?(en?'Inscribe':'择铭')+'  ·  '+pending(s):'';
}

export function objective(s,en=false){
  if(s.trail){
    const room=roomsFor(s)[s.target];
    const locked=s.target===13;
    return en?(locked?'Defeat guard · ':'Cache · ')+room.en:room.name+(locked?' · 击败守卫解封':' · 搜寻秘藏');
  }
  if(s.chapter>=4){
    const r=realm(s),goal=roomsFor(s)[s.target];
    const pair=s.victory?['开启'+r.boss+'宝箱','Claim the final chest']:
      s.phase?r.echo:s.power>=0?['前往'+goal.name+' · 迎战'+r.boss,'Face '+r.foe]:
      s.seal?['持'+r.mark.name+'回祭坛','Return to the altar']:
      s.room<2?['循金菱前往'+goal.name,'Reach '+goal.en]:s.room===2?['挑战守卫 · 夺'+r.mark.name,'Claim a guardian mark']:
      ['击败'+r.beasts[s.target===18?'wing':s.target===13?'fish':'turtle'][0],'Defeat the guard at '+goal.en];
    return pair[+en];
  }
  if(s.chapter===3)return mirrorObjective(s,en);
  if(s.chapter===2)return caveObjective(s,en);
  const pair=s.victory?['开启夔神宝箱','Claim Kui’s chest']:
    s.phase?['击败夔 · 避开雷击','Defeat Kui · Dodge lightning']:
    s.power>=0?['渡桥 · 前往夔神殿','Cross to the temple']:
    s.seal?['返回祭坛 · 决定雷印归属','Bring the mark to the altar']:
    s.room<2?['沿北路前往青铜中庭','Head north to Bronze Court']:
    s.room===2?['向东或向西 · 夺取雷印','East or west · Claim a mark']:
    s.target===18?['击败蠃鱼 · 夺雷印','Defeat Wingfin']:
    s.target===13?['击败赤鱬 · 夺雷印','Defeat Crimson Ru']:
    ['击败旋龟 · 夺雷印','Defeat Whorl Shell'];
  return pair[en?1:0];
}

export function choose(s,index,depth=1){
  if(!Number.isInteger(index)||index<0||index>2)return;
  if(s.mode==='inscribe'){
    const id=choices(s)[index];
    if(id==null)return;
    s.runes.picks.push(id);
    emit(s,'inscribe',s.player,{rune:id});
  }else if(s.mode==='blessing'){
    s.blessing=index;
    const o=s.objects.find(o=>o.id==='prayer');
    o.used=true;
    o.active=false;
    notice(s,'赐福 · '+BLESSINGS[index].name,'Blessing · '+BLESSINGS[index].en);
  }else if(s.mode==='altar'){
    if(index===2){
      if(!Number.isInteger(depth)||depth<1||depth>depthLimit(s))return;
      s.depth=depth;
    }
    s.power=index;
    s.seal=index===1;
    s.checkpoint=3;
    s.player.hp=s.player.maxHp;
    s.player.energy=100;
    for(const o of s.objects)if(o.kind==='altar'||o.id==='return'){o.active=false;o.used=true;}
    if(s.chapter>=4)notice(s,realm(s).powers[index].name+' · '+roomsFor(s)[4].name+'已开',realm(s).powers[index].en+' · Passage opened');
    else if(s.chapter===3)notice(s,mirrorPowers[index].name+' · 幻宫已开启',mirrorPowers[index].en+' · The palace opens');
    else if(s.chapter===2)notice(s,cavePowers[index].name+' · 悬骨桥已开启',cavePowers[index].en+' · Bone Bridge opens');
    else notice(s,POWERS[index].name+' · 雷鸣长桥已开启',POWERS[index].en+' · Bridge open');
  }else return;
  s.mode='play';
  s.player.buffer={};
  updatePrompt(s);
}

export function interact(s){
  const o=nearestObject(s);
  if(!o){
    if(pending(s)>0&&!s.victory)s.mode='inscribe';
    return;
  }
  if(o.kind==='shrine'){s.mode='blessing';return;}
  if(o.kind==='altar'){s.mode='altar';return;}
  o.used=true;
  o.active=false;
  if(o.kind==='chest'||o.kind==='vault')award(s,o);
  if(o.id==='sluice'){
    s.drained=true;
    if(s.chapter>=4)notice(s,realm(s).gate.name+' · '+['追扑减弱','地宫密道已开','双鸟分流','近路已开','生门显露','毒泽消退','寒暑减缓'][s.chapter-4],realm(s).gate.en+' · Activated');
    else if(s.chapter===3)notice(s,'照妖灯亮 · 假影消退','Lamp lit · Fewer illusions');
    else if(s.chapter===2)notice(s,'镇潭闸已落 · 副声消散','Undertow silenced');
    else notice(s,'水闸开启 · 夔神殿水位下降','Sluice open · Temple drained');
  }
  if(o.id==='return'){
    s.player.x=0;
    s.player.z=.8;
    s.hazards.length=0;
    if(s.chapter>=4)notice(s,'已抵达'+roomsFor(s)[3].name,'Reached '+roomsFor(s)[3].en);
    else if(s.chapter===3)notice(s,'穿镜 · 抵达祭坛','Mirror gate · At the altar');
    else if(s.chapter===2)notice(s,'循声入殿 · 已达金羽祭坛','The echo leads to the Gilded Altar');
    else notice(s,'穿过雷门 · 已抵达祭坛','Gate crossed · At the altar');
  }
  updatePrompt(s);
}

export function discover(s){
  s.seen[s.room]=true;
  const {neighbors,rooms}=terrain(s);
  for(const i of neighbors[s.room]){
    if(distance(s.player,rooms[i])<rooms[i].r+4)s.seen[i]=true;
  }
  if(s.checkpoint===0&&s.room===2){
    s.checkpoint=2;
    s.player.hp=s.player.maxHp;
    if(s.chapter>=4)notice(s,roomsFor(s)[2].name+' · 已设休整点',roomsFor(s)[2].en+' · Checkpoint');
    else if(s.chapter===3)notice(s,roomsFor(s)[2].name+' · 已设休整点','Mirror court · Checkpoint');
    else if(s.chapter===2)notice(s,'灵泉台 · 已设休整点','Spirit Spring · Checkpoint');
    else notice(s,'青铜中庭 · 已设休整点','Bronze Court · Checkpoint');
  }
}
