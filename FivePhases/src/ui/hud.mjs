import { outOfActions } from '../core/auto-pass.mjs';
// 五行牌阵的原生界面。战斗规则只读；HUD 的状态和操作由入口提供。
// All visible controls and overlays share the Play game's own display list and semantic tree.
import { createParagraphCache } from '@egret/engine/paragraph';
import { createCanvasParagraphProvider } from '@egret/engine/web/paragraph';
import { ELEMENT_INFO, ELEMENT_ORDER } from '../core/cards.mjs';
import { ENERGY_CAP, STEPS_PER_TURN } from '../core/battle.mjs';
import { bosses, moves, bonds as bondNames, elements, englishCard, guide } from './english.mjs';
import { forecastWords } from './forecast.mjs';
import { ENERGY_SLOTS, STAGE } from '../view/layout.mjs';

const C = {
  ink: 0x0b1718, jade: 0x112623, dark: 0x0b1416, edge: 0x997546,
  gold: 0xf0c680, ivory: 0xffefd0, dim: 0xd4c7ae, red: 0xf1674b,
  green: 0x64d0a7, redDeep: 0xad3425, track: 0x403d34,
};
const SKIN = {
  text: C.ivory, panel: C.jade, panelAlpha: 1, button: 0x234740, buttonText: C.ivory,
  disabled: 0x36433f, accent: C.gold, track: C.track, radius: 4, size: 25, dim: 0.72,
};
const DISPLAY = {fontFamily:'KaiTi',bold:true};
const CENTER = {align:'center'};
const ELEMENT_LIGHT = {fire:0xff9781, earth:0xffca6e, metal:0xdbe9fd, water:0x87ceff, wood:0x91e9a8};
const ENCOUNTER = { shanjiao: '第一阵 · 守林', chijiao: '第二阵 · 断桥', hundun: '第三阵 · 阵眼' };
const BOND_LABELS = { swordShield: '剑盾同源', samadhi: '三昧', echo: '残响', chainBody: '连锁体质', starlane: '星轨' };
const FONTS = ['Microsoft YaHei', 'PingFang SC', 'Noto Sans CJK SC', 'sans-serif'];
const paragraph = (lineHeight, maxLines) => ({ fontFamilies: FONTS, locale: 'zh-CN', lineHeight, maxLines });
const clamp = n => Math.max(0, Math.min(1, Number(n) || 0));
const hex = s => Number.parseInt(s.slice(1), 16);
function tint(a, b, n) {
  return [16, 8, 0].reduce((sum, bit) => sum + (Math.round(((a >> bit) & 255) * (1 - n) + ((b >> bit) & 255) * n) << bit), 0);
}
const box = (x,y,width,height,children=[],style={}) => ({type:'panel',x,y,width,height,children,...style});
const word = (name,x,y,width,height,text,size=25,style={}) =>
  ({type:'text',...(name ? {name} : {}),x,y,width,height,text,size,...style});
const imageUrl = file => new URL('../../assets/art/ui/'+file,import.meta.url).href;
// The guide, sound toggle and all five emblems are usable on the cover.
const coverArt = ['action','filigree','lettering','lintel','seal','sill'];
const combatArt = ['choice','edict','meridian','slip','tablet','vital'];
const coverFiles = [...coverArt.map(name=>name+'.webp'), ...ELEMENT_ORDER.map(name=>name+'.png')];
const art = (file,x,y,width,height) => ({type:'image',x,y,width,height,src:imageUrl(file+'.webp'),
  ...(file==='lettering'?{name:'title-mark',label:'五行牌阵'}:{semantic:false})});
// The transparent fittings sit over standard controls. Their uncovered centres
// keep the native disabled state, animated colour and live label visible.
const button = (name,x,y,width,height,text,size=28,primary=false) => [
  {type:'button',name,x,y,width,height,text,size,color:primary?C.redDeep:SKIN.button,textColor:C.ivory},
  art(width<=96?'seal':width<300?'choice':'action',x,y,width,height),
];
const line = (x,y,width,color=C.edge) => box(x,y,width,2,[],{color});
const root = children => box(0,0,STAGE.width,STAGE.height,children);
const panelName = (name,x,y,w,h,style={}) => box(x,y,w,h,[],{name,...style});
const health = (shown, max) => `${Math.max(0,Math.ceil(shown?.hp ?? 0))} / ${max ?? 0}`;
const hpRatio = (shown,max) => clamp((shown?.hp ?? 0) / (max || 1));
const cardDetail = card => card.lines ? `${card.cost} ${elements[card.element]} · ${card.text}` : `${card.cost} · ${ELEMENT_INFO[card.element].name}能量\n${card.text}`;
const shownEnergy = (state, element) => (state.vitals ?? state.battle)?.energy?.[element] ?? 0;
const emblem = (element,x,y,size) => ({type:'image',x,y,width:size,height:size,semantic:false,
  src:imageUrl(element+'.png')});

function sheet(top,height) {
  const end=top+height;
  return [
    box(35,top+91,680,height-182,[],{color:C.jade}),
    ...[37,713,46,704].map(x=>box(x-1.5,top+100,3,height-200,[],{color:C.edge})),
    art('lintel',35,top,680,114),
    art('sill',35,end-114,680,114),
  ];
}
function spirits(y) {
  return [
    line(95,y+23,122),line(533,y+23,122),
    ...ELEMENT_ORDER.map((element,index)=>emblem(element,230+index*60,y,50)),
  ];
}

// The short face uses at most two lines. Keep the complete card rules on its
// semantic button, the inspection sheet, and each reward candidate.
function brief(effect) {
  switch(effect.do) {
    case 'damage':
      if(effect.scaleShield)return `盾×${Math.round(effect.scaleShield*100)}%`;
      return '伤害 '+effect.amount+(effect.hits?'×'+effect.hits:effect.pierce?' 穿盾':'');
    case 'shield': return '护盾 '+effect.amount;
    case 'heal': return '回复 '+effect.amount;
    case 'regrow': return '回春 '+effect.amount;
    case 'poison': return '毒 '+effect.amount+'×'+effect.turns;
    case 'buff': return '攻击×'+effect.nextAttack;
    case 'draw': return '抽 '+effect.n+' 张';
    case 'flood': return '落水块';
    case 'delay': return '推迟 '+effect.n+' 步';
    case 'clear': return {row:'清底行',col:effect.where.count===2?'清两列':'清整列',
      cross:'十字消',rows:'清两行'}[effect.where.type];
    case 'paint': return ({all:'全盘',row:'底行',col:'左列'}[effect.where.type]??effect.where.count+'格')
      +'染'+ELEMENT_INFO[effect.kind].name;
  }
}
function compactEffects(card) {
  const effectLines=card.effects.map(brief);
  const [primary,secondary]=card.effects;
  if(effectLines.length===3 && secondary.do==='shield'){
    const opening=primary.do==='heal'?'回':'伤';
    effectLines.splice(0,2,`${opening}${primary.amount} 盾${secondary.amount}`);
  }
  if(effectLines.length===1) {
    if(primary.perChain)effectLines.push('连锁 +'+primary.perChain);
    if(primary.pierce)effectLines.splice(0,1,'伤害 '+primary.amount,'无视护盾');
    if(primary.scaleShield)effectLines.push('造成伤害');
  }
  return effectLines;
}
function makeCard(card,name,x,y,bindings,paired,words,english) {
  const w=134,h=172,info=ELEMENT_INFO[card.element],light=ELEMENT_LIGHT[card.element];
  const ready=s=>shownEnergy(s,card.element)>=card.cost;
  const effectLines=english?card.lines:compactEffects(card);
  const status=name+'-status',ribbon=name+'-ribbon';
  bindings[ribbon]={visible:s=>ready(s)||s.unlocks.includes(card.uid),
    color:s=>ready(s)?0xffce72:0x91f3da};
  bindings[status]={
    text:s=>ready(s)?(english?'Ready':'可出牌'):s.unlocks.includes(card.uid)?words.playable:(english?'Need ':'还差 ')+(card.cost-shownEnergy(s,card.element)),
    color:s=>ready(s)||s.unlocks.includes(card.uid)?0x401f12:C.ivory,
  };
  const first=tint(C.ink,hex(info.deep),.52),charged=tint(C.ink,hex(info.deep),.97);
  const pulse=tint(C.ink,light,.55);
  bindings[name]={
    color:s=>s.unlocks.includes(card.uid)?pulse:ready(s)?(s.pulse.has(card.element)?pulse:charged):first,
  };
  return box(x,y,w,h,[
    art('slip',0,0,w,h),
    emblem(card.element,19,8,42),
    word(null,61,9,57,39,english?String(card.cost):card.cost+' '+info.name,23,{...CENTER,bold:true,color:light}),
    word(null,4,45,w-8,34,card.name,english?23:29,{...DISPLAY,...CENTER,color:card.ult?C.gold:C.ivory}),
    ...effectLines.map((text,i)=>word(null,5,80+(effectLines.length===1?15:27*i),w-10,29,
      text,english?18:text.length>7?18:22,{...CENTER,color:C.ivory})),
    panelName(ribbon,10,134,w-20,28,{color:0xffce72}),
    emblem(card.element,10,136,24),
    word(status,35,133,w-43,30,'',20,{...CENTER,bold:true}),
    ...(paired?[box(paired==='left'?w-27:3,4,24,26,[
      word(null,0,0,24,26,paired==='left'?'◣':'◢',18,{...CENTER,color:C.ivory})
    ],{color:C.redDeep})]:[]),
  ],{name,role:'button',label:card.name+' · '+cardDetail(card).replaceAll('\n',' · '),color:first});
}

function rewardCard(card,name,x,y,english) {
  const route=english?(card.mastery?`${bondNames[card.mastery]} ↑`:'Free pick'):card.mastery==='swordShield'?'剑盾同源 · 进阶':card.mastery==='chainBody'?'连锁体质 · 进阶':'自由搭配';
  const trigger=english?(card.mastery==='swordShield'?'Guard then strike for +100% of shield.':card.mastery==='chainBody'?'+30% damage after a chain of 2.':'No mastery. Keep base bonds.'):card.mastery==='swordShield'?'先盾后攻，追加盾值 100% 伤害':card.mastery==='chainBody'?'本回合连锁 2 层起，伤害 +30%':'仅加此牌，保留基础羁绊';
  const w=202,h=410,info=ELEMENT_INFO[card.element],light=ELEMENT_LIGHT[card.element];
  return box(x,y,w,h,[
    art('edict',0,0,w,h),
    box(11,12,w-22,186,[],{color:hex(info.deep),alpha:.48}),
    emblem(card.element,59,22,84),
    word(null,7,110,w-14,46,card.name,english?31:36,{...DISPLAY,...CENTER,color:card.ult?C.gold:C.ivory}),
    word(null,8,157,w-16,36,english?`${card.cost} ${elements[card.element]}`:`${card.cost} ${info.name}能量`,23,{bold:true,...CENTER,color:light}),
    line(19,197,w-38),
    word(null,12,202,w-24,106,card.text,english?17:18,{paragraph:paragraph(20,5),...CENTER}),
    box(9,308,w-18,88,[],{color:card.mastery?C.redDeep:C.jade}),
    word(null,10,310,w-20,27,route,20,{...CENTER,bold:true,color:C.gold}),
    word(null,12,336,w-24,60,trigger,17,{paragraph:paragraph(20,3),...CENTER}),
  ],{name,role:'button',label:card.name+' · '+cardDetail(card).replaceAll('\n',' · ')+' · '+route+' · '+trigger,color:C.ink});
}
const guideLines = [
  ['消除','拖动或点选相邻两格。三个同色即可消除，四连出消行块，五连出彩虹块，L 形出炸弹。'],
  ['出牌','消除积攒对应元素的能量。能量足够时，点牌施放。'],
  ['步数','交换耗一步，敌方倒计时归零时出手。步数用完且无牌可出时自动过回合。点左下角切换。'],
  ['相生','连续打出相生元素的牌，后一张牌的伤害增加 50%。'],
];

export function createHud({
  game, audio, autoPass, onHint, onConfirm, onDetails, english = false, onCard, onEndTurn, onStart, onReward, onSkip, onRestart, onToggleMute, onGuide,
}) {
  const words = forecastWords(english);
  const t = (zh, en) => english ? en : zh;
  const localCard = card => english ? englishCard(card) : card;
  const provider = game.scope.use(createCanvasParagraphProvider({buildIdentity:'fivephases-system-cjk'}));
  const paragraphCache = game.scope.use(createParagraphCache(game.engine.assets,{
    provider,maxEntries:32,maxImageBytes:16*1024*1024,maxPendingJobs:24,
  }));
  const state = {
    battle:null,vitals:null,enemyStrike:null,resolving:false,hand:[],
    move:null,moveText:null,inspecting:false,unlocks:[],ready:false,progress:0,loadingLabel:t('正在备阵…','Preparing…'),
    bannerText:'',bannerLeft:0,chainText:'',chainLeft:0,
    cue:'',cueBoss:'',pulse:new Map(),
  };
  let active = 'loading', handSignature = '', handView = null, overlay = null, sub = null, subKind = null;
  let handActive = null;
  const floats = [], specs = new Map();
  let combat = null;
  const missing = new Set();
  let restoreTitle = false;

  // Share exact URLs with game.image. BrowserGame retains these leases in the
  // game scope and limits concurrent decodes across scene art and HUD images.
  async function prepareArt(screen, onlyMissing = false) {
    const cover=screen==='title';
    const files=cover?coverFiles.filter(file=>!english||file!=='lettering.webp'):combatArt.map(name=>name+'.webp');
    await Promise.all(files.map(async file=>{
      const url=imageUrl(file);
      if(onlyMissing&&!missing.has(url))return;
      try {
        await game.browser.loadTexture(url);
        missing.delete(url);
      } catch {
        missing.add(url);
        console.warn('界面图片无法加载，使用简版界面',file);
      }
    }));
  }
  // Resolve unavailable decoration before mounting. All controls retain their
  // positions, actions and labels. The wordmark always has a native text form.
  function available(part) {
    if(!missing.size)return part;
    if(part.children)return {...part,children:part.children.map(available)};
    if(part.type!=='image'||!missing.has(part.src))return part;
    const {x,y,width,height}=part;
    if(part.name==='title-mark'){
      return word(part.name,x,y,width,height,part.label,91,{...DISPLAY,...CENTER,color:C.gold});
    }
    if(['tablet','vital','meridian','lintel','sill'].some(file=>part.src===imageUrl(file+'.webp'))){
      return box(x,y,width,height,[],{color:C.jade,border:{color:C.edge,width:2}});
    }
    return {type:'space',x,y,width,height};
  }

  function show(label, children, bindings={}, { modal=false, dim=SKIN.dim, initialFocus, dismiss, meta={}, gamepad=true }={}) {
    const description = {label,area:'screen',modal,skin:{...SKIN,dim},root:available(root(children))};
    const parts=[];
    function visit(part) {
      if(part.type==='button'||part.type==='toggle'||(part.type==='panel'&&bindings[part.name]?.tap))parts.push(part);
      (part.children??[]).forEach(visit);
    }
    visit(description.root);
    const options={state,bind:bindings,paragraphCache,gamepad,
      ...(initialFocus?{initialFocus}:{}),...(dismiss?{dismiss}:{})};
    const view=game.show(description,options);
    specs.set(view,{parts,bindings,meta});
    return view;
  }
  function close(view) {
    if (!view) return;
    specs.delete(view);
    view.close();
  }
  function releaseFloats() {
    for (const item of floats) game.remove(item.node);
    floats.length = 0;
  }
  function closeDetails() {
    const previous = sub;
    sub = null;
    subKind = null;
    close(previous);
    if(restoreTitle && previous && active==='title'){
      restoreTitle=false;
      void showTitle();
    }
  }
  function clearFeedback() {
    state.bannerLeft = state.chainLeft = 0;
    state.cue = '';
    state.pulse.clear();
    releaseFloats();
  }
  function hideCombat() {
    combat?.hide();
    handView?.hide();
    syncHandAction();
    clearFeedback();
  }
  function opening(kind) {
    restoreTitle=false;
    closeDetails();
    close(overlay);
    overlay = null;
    active = kind;
    hideCombat();
  }
  function muteControl() {
    return button('mute',637,19,90,90,t('声音','Sound'),english?20:24);
  }
  const muteBind = {text:() => audio?.muted ? t('静音','Muted') : t('声音','Sound'),tap:() => onToggleMute?.()};
  const actionLocked = s => !s.battle || s.resolving || s.battle.phase !== 'player' || s.battle.over !== null;
  const currentEnemy = s => s.battle?.enemy;
  const shownEnemy = s => s.vitals?.enemy ?? s.battle?.enemy;
  const shownHero = s => s.vitals?.hero ?? s.battle?.hero;
  const stepCount = s => (s.enemyStrike ? s.vitals : s.battle)?.steps ?? 0;
  const turn = s => (s.enemyStrike ? s.vitals : s.battle)?.turn ?? 1;
  function intentOf(s) {
    const enemy = currentEnemy(s);
    if (!enemy || s.battle.over) return '';
    if (s.enemyStrike) return english ? `${moves[s.enemyStrike.name]} ${s.enemyStrike.damage} · now` : `${s.enemyStrike.name} ${s.enemyStrike.damage} · 出手中`;
    const next = enemy.moves[enemy.moveIndex % enemy.moves.length];
    if (english) return `${moves[next.name]} ${next.damage}` + (enemy.countdown>0?` in ${enemy.countdown}`:'');
    return enemy.countdown <= 0 ? `${next.name} ${next.damage}` : `${enemy.countdown} 步后 ${next.name} ${next.damage}`;
  }
  function bonds(s, start, end) {return (s.battle?.bonds ?? []).slice(start,end).map(x => ((english?bondNames:BOND_LABELS)[x] ?? x)+(s.battle.mastery===x?'↑':'')).join(' · ');}

  const passLabel = () => autoPass.enabled ? t('自动过回合 · 开', 'Auto-pass · On') : t('自动过回合 · 关', 'Auto-pass · Off');
  const combatParts = [
    // Enemy, next action and round share a single tablet clear of the boss's face.
    art('tablet',18,16,346,204),
    word('encounter',43,34,182,32,'',23,{color:C.gold}),
    word('turn',217,34,123,32,'',22,{align:'right',color:C.dim}),
    word('enemy-name',39,65,97,58,'',english?28:45,DISPLAY),
    word('enemy-hp-text',197,74,139,42,'',24,{align:'right',bold:true}),
    {type:'bar',name:'enemy-hp',label:t('首领气血','Enemy HP'),x:44,y:126,width:293,height:14,value:1,color:C.red},
    word('enemy-shield',134,76,62,38,'',19,{color:C.gold}),
    box(41,152,298,43,[],{color:0x472823}),
    word('enemy-intent',43,152,294,43,'',26,{...CENTER,color:C.gold,bold:true}),
    ...muteControl(),
    art('vital',18,355,328,86),
    word('hero-hp-text',48,366,184,37,'',23,{bold:true,color:0xcaf8dc}),
    word('hero-shield',232,366,85,37,'',21,{color:C.gold,align:'right'}),
    {type:'bar',name:'hero-hp',label:t('主角气血','Your HP'),x:47,y:405,width:270,height:13,value:1,color:C.green},
    art('meridian',415,287,300,286),
    word('energy-label',441,301,248,38,t('五行能量','Energy'),26,{...DISPLAY,...CENTER,color:C.gold}),
    word('bond-a',346,568,380,34,'',21,{color:C.gold,align:'right'}),
    word('bond-b',346,602,380,32,'',21,{color:C.gold,align:'right'}),
    // Keep the hand inspection action reachable without covering the hero.
    box(18,1529,714,94,[],{color:C.ink}),
    box(21,1530,232,90,[
      word('steps',0,3,232,41,'',24,{...CENTER,bold:true,color:C.gold}),
      word('pass-label',0,42,232,42,'',23,{...CENTER}),
    ],{name:'auto-pass',role:'button',layout:'free',color:C.jade,border:{color:C.edge,width:2}}),
    ...button('hand-details',262,1530,228,90,t('查看手牌','Inspect'),27),
    ...button('end-turn',501,1530,228,90,t('结束回合','End turn'),28,true),
    // Forecast, chain, encounter and attack occupy the same free strip in
    // turn. No board cell, hand control or portrait is a hit target for it.
    art('vital',18,226,381,112),
    ...button('hint',26,236,94,92,words.hint,25),
    word('forecast-origin',123,241,162,40,'',24,{...CENTER,color:C.ivory,bold:true}),
    word('forecast-result',123,279,162,40,'',24,{...CENTER,color:C.gold,bold:true}),
    {type:'button',name:'confirm',x:289,y:236,width:94,height:92,text:words.confirm,size:25,color:C.redDeep,textColor:C.ivory},
    {...art('seal',289,236,94,92),name:'confirm-rim'},
    word('banner',123,237,250,90,'',23,{...CENTER,color:C.gold,bold:true}),
    panelName('attack-cue-panel',121,240,252,84,{color:0x59261e,alpha:.94,border:{color:C.gold,width:2}}),
    word('attack-cue',121,240,252,84,'',23,{...CENTER,color:0xffde9d,bold:true}),
    word('chain',121,237,253,90,'',30,{...DISPLAY,...CENTER,color:0xffdc8a}),
  ];
  const combatBindings = {
    'encounter':{text:s=>english?(bosses[currentEnemy(s)?.id]?.encounter??''):ENCOUNTER[currentEnemy(s)?.id] ?? currentEnemy(s)?.title ?? ''},
    'enemy-name':{text:s=>english?(bosses[currentEnemy(s)?.id]?.name??''):currentEnemy(s)?.name ?? ''},
    'enemy-hp':{value:s=>hpRatio(shownEnemy(s),currentEnemy(s)?.maxHp)},
    'enemy-hp-text':{text:s=>health(shownEnemy(s),currentEnemy(s)?.maxHp)},
    'enemy-shield':{text:s=>shownEnemy(s)?.shield>0?t('盾 ','◇ ')+`${Math.ceil(shownEnemy(s).shield)}`:'',visible:s=>shownEnemy(s)?.shield>0},
    'enemy-intent':{text:intentOf,color:s=>s.enemyStrike||currentEnemy(s)?.countdown<=0?0xffa274:C.gold},
    turn:{text:s=>english?`Turn ${turn(s)}`:`第 ${turn(s)} 回合`}, mute:muteBind,
    'hero-hp':{value:s=>hpRatio(shownHero(s),s.battle?.hero.maxHp)},
    'hero-hp-text':{text:s=>t('气血 ','HP ')+`${health(shownHero(s),s.battle?.hero.maxHp)}`},
    'hero-shield':{text:s=>shownHero(s)?.shield>0?t('盾 ','◇ ')+`${Math.ceil(shownHero(s).shield)}`:'',visible:s=>shownHero(s)?.shield>0},
    'bond-a':{text:s=>bonds(s,0,3),visible:s=>Boolean(bonds(s,0,3))},
    'bond-b':{text:s=>bonds(s,3,6),visible:s=>Boolean(bonds(s,3,6))},
    'hand-details':{disabled:s=>!s.hand.length,tap:()=>openDetails()},
    steps:{text:s=>t('剩余步数 ','Moves ')+`${'◆'.repeat(Math.max(0,Math.min(STEPS_PER_TURN,stepCount(s))))}${'◇'.repeat(Math.max(0,STEPS_PER_TURN-stepCount(s)))}`},
    'pass-label':{text:passLabel,color:()=>autoPass.enabled?C.green:C.dim},
    'auto-pass':{label:passLabel,tap:()=>{
      const active=autoPass.toggle();
      state.bannerText=active?t('无步无牌时自动过','Auto if stuck'):t('手动结束回合','End manually');
      state.bannerLeft=1.6;
    }},
    'end-turn':{disabled:actionLocked,tap:()=>onEndTurn?.()},
    hint:{text:s=>s.move?words.next:words.hint,disabled:s=>actionLocked(s)||stepCount(s)<=0,tap:()=>onHint?.()},
    confirm:{visible:s=>Boolean(s.move),disabled:actionLocked,label:s=>s.moveText?.label??words.confirm,tap:()=>onConfirm?.()},
    'confirm-rim':{visible:s=>Boolean(s.move)},
    'forecast-origin':{visible:s=>s.inspecting,text:s=>s.moveText?.origin??words.unavailable},
    'forecast-result':{visible:s=>s.inspecting,text:s=>s.moveText?.result??words.again},
    'energy-label':{text:s=>s.move?words.energy:english?'Energy':'五行能量'},
    banner:{text:s=>!s.resolving&&outOfActions(s.battle)?(autoPass.enabled?t('无牌可出 · 自动过','Auto-passing'):t('请结束回合','End turn')):s.bannerLeft>0?s.bannerText:stepCount(s)<=0?words.play:words.note,
      visible:s=>!s.inspecting&&!s.cue&&s.chainLeft<=0},
    'attack-cue-panel':{visible:s=>Boolean(s.cue),color:s=>({shanjiao:0x593b26,chijiao:0x21456b,hundun:0x5c3e23})[s.cueBoss]??0x59261e},
    'attack-cue':{text:s=>s.cue,visible:s=>Boolean(s.cue)},
    chain:{text:s=>s.chainText,visible:s=>!s.inspecting&&!s.cue&&s.chainLeft>0},
  };
  for (const [i, element] of ELEMENT_ORDER.entries()) {
    const info=ELEMENT_INFO[element],pos=ENERGY_SLOTS[i],light=ELEMENT_LIGHT[element];
    const x=pos.x-60,y=pos.y-28,bg='energy-bg-'+element,name='energy-'+element;
    const base=tint(C.dark,hex(info.deep),.18),full=tint(C.dark,hex(info.deep),.95),flash=tint(C.dark,light,.6);
    combatParts.push(
      panelName(bg,x,y,120,56,{color:base,alpha:.65}),
      emblem(element,x+3,y+6,44),
      word(name,x+48,y,72,56,'',25,{...CENTER,bold:true,color:light}),
    );
    combatBindings[bg]={color:s=>s.pulse.has(element)||s.move?.gains[element]?flash:shownEnergy(s,element)>=ENERGY_CAP?full:base};
    // In English the icon identifies the element and the accessible move
    // description includes its full name. Keep the narrow counter numeric.
    const prefix=english?'':info.name+' ';
    combatBindings[name]={text:s=>prefix+(s.move?'+'+s.move.gains[element]:shownEnergy(s,element)),
      color:s=>shownEnergy(s,element)>=ENERGY_CAP?C.ivory:light};
  }

  function syncHandAction() {
    if (!handView) return;
    const next = active==='battle' && !actionLocked(state);
    if (next===handActive) return;
    handActive=next;
    if (next) handView.activate(); else handView.deactivate();
  }

  function rebuildHand() {
    if (!state.hand.length) {
      close(handView);handView=null;handActive=null;return;
    }
    const width=134,gap=6,left=(STAGE.width-(state.hand.length*width+(state.hand.length-1)*gap))/2;
    const parts=[], bindings={}, meta={};
    const mastery=state.battle.mastery;
    const links=mastery==='swordShield'?[state.hand.find(c=>c.kind==='guard'),state.hand.find(c=>c.kind==='attack')].filter(Boolean)
      :mastery==='chainBody'?state.hand.filter(c=>c.chain).slice(0,2):[];
    state.hand.forEach((card,index)=>{
      const name='hand-'+card.uid;
      const lifted=state.unlocks.includes(card.uid);
      const paired=links.length===2 && links.includes(card)?(links[0]===card?'left':'right'):null;
      parts.push(makeCard(localCard(card),name,left+index*(width+gap),lifted?636:650,bindings,paired,words,english));
      bindings[name].tap=()=>{if(active==='battle' && !sub && !actionLocked(state))onCard?.(card.uid);};
      meta[name]={uid:card.uid,card:{...card}};
    });
    if(handView){
      // The engine retains rows whose key and authored geometry remain unchanged.
      handView.replaceChildren('hand-collection',parts.map(available),bindings);
      specs.set(handView,{parts,bindings,meta});
    }else{
      handView=show(t('手牌','Hand'),[box(0,0,STAGE.width,STAGE.height,parts,{name:'hand-collection',label:t('当前手牌','Your hand')})],bindings,{meta});
      handActive=null;
      if(active!=='battle')handView.hide();
    }
    syncHandAction();
  }

  function openDetails() {
    if (!state.hand.length || sub || active!=='battle') return;
    onDetails?.();
    const height=251+state.hand.length*132;
    const top=Math.round((STAGE.height-height)/2);
    const pieces=[
      ...sheet(top,height),
      word(null,183,top+35,384,69,t('当前手牌','Your hand'),47,{...DISPLAY,...CENTER}),
      ...button('close',593,top+32,90,90,'×',42),
      art('filigree',150,top+99,450,35),
    ];
    const mastery=state.battle.mastery;
    const links=mastery==='swordShield'?[state.hand.find(c=>c.kind==='guard'),state.hand.find(c=>c.kind==='attack')].filter(Boolean)
      :mastery==='chainBody'?state.hand.filter(c=>c.chain).slice(0,2):[];
    state.hand.forEach((card,index)=>{
      card=localCard(card);
      const info=ELEMENT_INFO[card.element], y=top+141+index*132;
      const ready=shownEnergy(state,card.element)>=card.cost;
      pieces.push(
        box(63,y,624,120,[],{color:hex(info.deep),alpha:ready?.42:.14}),
        emblem(card.element,77,y+23,72),
        word('detail-name-'+index,165,y+3,230,45,card.name,34,DISPLAY),
        word('detail-cost-'+index,393,y+5,272,41,english?`${card.cost} ${elements[card.element]}`:`${card.cost} ${info.name}能量`,25,
          {bold:true,color:ELEMENT_LIGHT[card.element],align:'right'}),
        word('detail-'+index,165,y+51,507,65,card.text,english?21:24,{paragraph:paragraph(30,2)}));
      if(index<state.hand.length-1) pieces.push(line(73,y+125,605));
    });
    subKind='details';
    sub = show(t('当前手牌','Your hand'),pieces,{close:{tap:closeDetails}},{modal:true,initialFocus:'close',dismiss:closeDetails});
  }
  function openGuide() {
    if (sub || active!=='title') return;
    onGuide?.();
    const pieces=[
      ...sheet(292,1040),
      word(null,150,327,450,78,t('阵法说明','How to play'),54,{...DISPLAY,...CENTER}),
      art('filigree',105,410,540,42),
    ];
    (english?guide:guideLines).forEach(([heading,body],i)=>{
      if(i===1)body=words.guide;
      const y=463+i*176;
      pieces.push(
        word(null,81,y+1,56,48,(english?['I','II','III','IV']:['壹','贰','叁','肆'])[i],30,{...DISPLAY,...CENTER,color:0xc38b54}),
        word('guide-heading-'+i,151,y,440,48,heading,35,{...DISPLAY,color:C.gold}),
        word('guide-body-'+i,96,y+56,558,114,body,english?22:28,{paragraph:paragraph(36,3)}));
      if(i<guideLines.length-1)pieces.push(line(95,y+167,560));
    });
    pieces.push(...button('lang',84,1172,258,96,t('English','Chinese'),30),
      ...button('close',350,1172,312,96,t('返回','Back'),34,true));
    subKind='guide';
    sub = show(t('阵法说明','How to play'),pieces,{close:{tap:closeDetails},lang:{tap:()=>{
      const target = new URL(location.href);
      target.searchParams.set('lang', english ? 'zh' : 'en');
      location.assign(target);
    }}},{modal:true,initialFocus:'close',dismiss:closeDetails});
  }
  function render(battle,{vitals=battle,resolving=false,enemyStrike=null}={}) {
    state.battle=battle;state.vitals=vitals;state.resolving=resolving;state.enemyStrike=enemyStrike;state.hand=battle.hand;
    if(!combat){
      combat=show(t('战斗界面','Battle'),combatParts,combatBindings);
      if(active!=='battle')combat.hide();
    }
    const next=battle.hand.map(card=>card.uid+':'+card.cost).join('|');
    if(next!==handSignature){
      const reopen=subKind==='details';
      if(reopen)closeDetails();
      handSignature=next;rebuildHand();
      if(reopen)openDetails();
    }
    syncHandAction();
  }

  function hideOverlays() {
    closeDetails();close(overlay);overlay=null;active='battle';
    combat?.show();handView?.show();syncHandAction();clearFeedback();
  }
  function showLoading(progress=0,label=t('正在备阵…','Preparing…')) {
    state.ready=false;state.progress=clamp(progress>1?progress/100:progress);state.loadingLabel=String(label);
    if(active==='loading'&&overlay){overlay.refresh();return;}
    opening('loading');
    overlay=show(t('正在加载','Loading'),[
      box(47,563,656,503,[],{color:C.jade,border:{color:C.gold,width:2}}),
      box(59,575,632,479,[],{border:{color:C.edge,width:1.5}}),
      line(209,635,332),
      word(null,68,652,614,125,t('五行牌阵','Five Phases'),80,{...DISPLAY,...CENTER}),
      word('loading-label',85,794,580,66,'',30,{...CENTER,color:C.gold}),
      {type:'bar',name:'loading-progress',label:t('加载进度','Loading progress'),x:125,y:881,width:500,height:13,value:0,color:C.gold},
      word('loading-percent',85,915,580,60,'0%',29,{...CENTER}),
    ],{'loading-label':{text:s=>s.loadingLabel},'loading-progress':{value:s=>s.progress},
      'loading-percent':{text:s=>Math.floor(s.progress*100)+'%'}},{modal:true,dim:0});
  }
  // Losing the trim must not block play. Reload just those files without
  // dismissing a guide or replacing a battle that opened in the meantime.
  async function retryArt() {
    if(state.restoring || active!=='title')return;
    const view=overlay;
    state.restoring=true;
    view.refresh();
    await prepareArt('title',true);
    state.restoring=false;
    if(active!=='title'||overlay!==view)return;
    if(sub)restoreTitle=true;
    else await showTitle();
  }
  function showTitle() {
    opening('title');
    const repair=coverFiles.some(file=>missing.has(imageUrl(file)));
    overlay=show(t('五行牌阵','Five Phases'),[
      // Let the existing cover fade through the lettering instead of cutting
      // across the mountains with an opaque lower sheet.
      ...spirits(940),
      english?word('title-mark',55,1006,640,180,'Five Phases',103,{...DISPLAY,...CENTER,fontFamily:'Georgia',color:C.gold}):art('lettering',75,1006,600,180),
      word('title-english',40,1184,670,48,t('F I V E   P H A S E S','T H E   C A R D   R I T U A L'),26,{...CENTER,bold:true,color:C.gold}),
      word('title-caption',40,1232,670,65,t('消除聚灵，出牌破阵。','Match tiles. Charge cards. Strike.'),32,{...(english?{fontFamily:'Georgia'}:DISPLAY),...CENTER}),
      ...button('start',199,1321,352,96,t('开阵','Begin'),42,true),
      ...button('guide',199,1438,352,96,t('阵法说明','How to play'),31),
      art('filigree',141,1552,468,37),
      ...muteControl(),
      ...(repair?[{type:'button',name:'retry-art',x:24,y:19,width:338,height:90,
        text:english?'Retry artwork':'画饰缺失 · 重试',size:28,color:C.jade,border:{color:C.gold,width:2}}]:[]),
    ],{start:{disabled:s=>!s.ready,text:s=>s.ready?t('开阵','Begin'):t('正在备阵…','Preparing…'),tap:()=>onStart?.()},
      ...(repair?{'retry-art':{tap:retryArt,disabled:s=>!!s.restoring,
        text:s=>english?(s.restoring?'Restoring…':'Retry artwork'):(s.restoring?'正在重试…':'画饰缺失 · 重试')}}:{}),
      guide:{tap:openGuide},mute:muteBind},{modal:true,dim:0,...(state.ready?{initialFocus:'start'}:{})});
    const names = ['title-mark', 'title-english', 'title-caption', 'start', 'guide', 'mute'];
    return Promise.allSettled(names.map(name => overlay.textReady(name)));
  }
  function showReward({enemyName,heroHp,cards}) {
    opening('reward');
    const pieces=[
      ...sheet(320,984),
      word(null,133,353,484,84,t('择一张牌','Pick a card'),59,{...DISPLAY,...CENTER}),
      word('reward-status',61,445,628,52,english?`${enemyName} defeated · HP ${heroHp}`:`${enemyName}已破　气血 ${heroHp}`,29,{...CENTER,color:C.gold}),
      art('filigree',105,504,540,42),
      word('reward-explanation',60,997,630,64,t('加入牌组 · 进阶限选一条，仅下阵有效。','Mastery lasts for the next stage only.'),28,CENTER),
      ...button('skip-reward',199,1114,352,96,t('不拿了，继续','Skip reward'),31),
      ...muteControl(),
    ];
    const bindings={'skip-reward':{tap:()=>onSkip?.()},mute:muteBind},meta={};
    const width=202,gap=11,left=(STAGE.width-(cards.length*width+(cards.length-1)*gap))/2;
    cards.forEach((card,index)=>{
      const name='reward-'+index;
      pieces.push(rewardCard(localCard(card),name,left+index*(width+gap),574,english));
      bindings[name]={tap:()=>onReward?.(card.id,card)};
      meta[name]={card:{...card}};
    });
    overlay=show(t('择一张牌','Pick a card'),pieces,bindings,{modal:true,meta,initialFocus:cards.length?'reward-0':'skip-reward'});
  }
  function showOver({result,index,enemyName,heroHp,bestChain}) {
    opening('over');
    const won=result==='win';
    const progress=english?(won?`All three cleared · HP ${Math.round(heroHp)}`:`Stage ${index+1} · ${enemyName}`):won?`三关全破，剩余气血 ${Math.round(heroHp)}`:`倒在第 ${index+1} 关 · ${enemyName}`;
    const detail=english?`${progress}\nBest chain ×${bestChain}`:`${progress}\n最高连锁 ${bestChain} 层`;
    overlay=show(won?t('三关皆破','Victory'):t('倒下了','Defeat'),[
      ...sheet(455,714),
      word(null,137,498,476,68,won?t('阵成','Ritual complete'):t('阵破','Ritual broken'),38,{...DISPLAY,...CENTER,color:won?C.gold:0xf79875}),
      ...spirits(598),
      word(null,72,668,606,119,won?t('三关皆破','Victory'):t('倒下了','Defeat'),79,{...DISPLAY,...CENTER}),
      art('filigree',105,796,540,42),
      word('result-detail',94,852,562,123,detail,31,{...CENTER,paragraph:paragraph(41,3)}),
      ...button('restart',199,1001,352,96,t('再来一局','Play again'),36,true),
      ...muteControl(),
    ],{restart:{tap:()=>onRestart?.()},mute:muteBind},{modal:true,initialFocus:'restart'});
  }
  function setReady(ready=true) {
    state.ready=Boolean(ready);
    if(state.ready)state.progress=1;
    overlay?.refresh();
  }
  function showError(reason,retry) {
    opening('error');
    const error=String(reason?.message??reason??t('资源加载失败','Asset unavailable')).slice(0,140);
    overlay=show(t('加载失败','Loading failed'),[
      // A load failure must keep a working retry path without any textures.
      box(47,476,656,632,[],{color:C.jade,border:{color:C.gold,width:2}}),
      box(58,487,634,610,[],{border:{color:C.edge,width:1.5}}),
      word(null,72,520,606,90,t('备阵失败','Could not load'),53,{...DISPLAY,...CENTER,color:C.gold}),
      line(112,626,526),
      word('error-detail',89,659,572,235,error,26,{paragraph:paragraph(33,7)}),
      {type:'button',name:'retry',x:199,y:920,width:352,height:96,text:t('重新加载','Retry'),size:32,
        color:C.redDeep,border:{color:C.gold,width:2}},
    ],{retry:{tap:()=>retry?.()}},{modal:true,initialFocus:'retry',dim:0});
  }
  function floater(value,{x=STAGE.width/2,y=780,kind='damage',element=null}={}) {
    if(active!=='battle')return;
    const color=element?hex(ELEMENT_INFO[element].color):({damage:0xffc99a,heal:0x9de4a2,shield:0xf5d59d,info:C.ivory})[kind]??C.ivory;
    while(floats.length>=18)game.remove(floats.shift().node);
    const node=game.text(String(value),{x,y,size:kind==='info'?27:37,color,align:'center',bold:true,
      stroke:3,strokeColor:0x1c110a,shadow:{color:0x140b04,alpha:.9,offsetX:1,offsetY:4,blur:5}});
    floats.push({node,y,left:1.05});
  }
  function tick(dt) {
    if(!Number.isFinite(dt)||dt<=0)return;
    state.bannerLeft=Math.max(0,state.bannerLeft-dt);
    state.chainLeft=Math.max(0,state.chainLeft-dt);
    for(const [key,time] of state.pulse)if(time<=dt)state.pulse.delete(key);else state.pulse.set(key,time-dt);
    for(let i=floats.length-1;i>=0;i--){
      const item=floats[i];item.left-=dt;
      if(item.left<=0){game.remove(item.node);floats.splice(i,1);continue;}
      item.node.y=item.y-(1.05-item.left)*67;
      item.node.alpha=clamp(item.left/.4);
    }
  }
  function visibleViews() {
    if(sub)return [sub];
    if(overlay)return [overlay];
    return [handView,combat].filter(Boolean);
  }
  function rect(name) {
    for(const view of visibleViews()){
      try {
        if(!view.shows(name))continue;
        const bounds=view.rect(name);
        const at=game.toStage(bounds.x,bounds.y);
        return {...bounds,x:at.x,y:at.y};
      }catch{ /* another active view may own the name */ }
    }
    return null;
  }
  function buttons() {
    return visibleViews().flatMap(view=>{
      const info=specs.get(view);
      return (info?.parts??[]).filter(part=>view.shows(part.name)).map(part=>{
        const binding=info.bindings[part.name],bounds=rect(part.name);
        return {name:part.name,rect:bounds,text:String(binding?.text?.(state)??part.text??part.label??part.name),
          disabled:part.type==='panel'&&part.name.startsWith('hand-')?actionLocked(state):Boolean(binding?.disabled?.(state)),...(info.meta[part.name]??{})};
      });
    });
  }

  return {
    preview(move, inspecting=false) {
      if(inspecting&&!state.inspecting)releaseFloats();
      state.move=move;
      state.moveText=move?words.detail(move,state.battle.board):null;
      state.inspecting=inspecting;
      const ids=move?.unlocks??[];
      if(ids.join()===state.unlocks.join())return;
      state.unlocks=ids;
      if(handView && active==='battle') rebuildHand();
    },
    render,resetHand:()=>{handSignature='';},closeDetails,
    floater,
    combo(count) {state.chainText=english?`${count} tiles`:`五行合阵 · ${count} 格`;state.chainLeft=.75;},
    chain(count){if(count>=2){state.chainText=english?`Chain ×${count}`:`连锁 ×${count}`;state.chainLeft=.9;}},
    banner(text,ms=1400){state.bannerText=String(text);state.bannerLeft=ms/1000;},
    pulse(element){state.pulse.set(element,.42);},
    attackCue(text,boss){state.cue=String(text);state.cueBoss=boss;},
    clearAttackCue(){state.cue='';},
    prepareArt,showLoading,showTitle,showReward,showOver,hideOverlays,setReady,showError,tick,rect,buttons,
    get active(){return active;},get modalOpen(){return sub!==null;},
    get views(){return {combat,hand:handView,overlay,sub};},
  };
}
