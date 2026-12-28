// Native presentation-only turn HUD. The host supplies available commands,
// previews, resources, target/actor records and all actual gameplay operations.
import {Bitmap} from '@egret/engine';
import {createUiScreenStack} from '@egret/engine/ui';
import {skin,metrics,displayFont} from './theme.mjs';
import {battleInk as C,finishHud,finishBattlePaper} from './battle-ink.mjs';
export {finishBattlePaper};

const COPY={
  en:{
    nextTurn:'Next',emptyShort:'Empty · costs apply',zoomOut:'Out',zoomIn:'In',cinematic:'Motion',steady:'Steady',reduced:'Reduced',
    zoomInLabel:'Zoom in',zoomOutLabel:'Zoom out',motionOn:'Enable cinematic camera',motionOff:'Disable cinematic camera',
    healthShort:'HP',energyShort:'MP',stamina:'SP',poisoned:'Poison',ally:'Ally',enemy:'Enemy',selectTile:'Pick a lit tile',emptyHint:'No target. Costs still apply.',commitHint:'Choose {n} or Cancel.',firstHit:'1st',
    fullHealthHint:'Full HP. Costs still apply.',noPoisonHint:'No poison. Costs still apply.',
    commits:{magic:'Cast',move:'Go',medicine:'Heal',detox:'Cleanse',poison:'Poison',dart:'Use',status:'View'},
    preparing:'Preparing',round:'Round',otherSide:'Opponent turn',automatic:'Automatic turn',animating:'Action in progress',
    choose:'Choose a command',range:'Move up to {n} tiles',health:'Health',energy:'Energy',target:'Target',
    outOfReach:'Out of reach',approach:'Cancel, then move closer',afterMove:'Act or rest in More',waitTurn:'More → Rest',invalid:'Invalid selection',highlight:'Choose a highlighted location',empty:'No target here',resources:'Stamina',
    first:'First action',used:'Use 1',have:'In stock',repeat:'Repeat {n} times',unknown:'—',ready:'Ready',
    up:'Cursor up',left:'Cursor left',down:'Cursor down',right:'Cursor right',
    previous:'Previous skill',next:'Next skill',move:'Move',skill:'Skill',confirm:'Confirm',items:'Items',support:'Support',
    inspect:'Inspect',rest:'Rest',auto:'Auto',more:'More',less:'Back to commands',lessShort:'Less',restart:'Restart',retreat:'Retreat',
    cancel:'Cancel',selected:'Selected',confirmRestart:'Restart this encounter?',confirmRetreat:'Confirm retreat?',
    promptDetail:'Confirm or return to the current encounter.',continue:'Continue',victory:'Victory',defeat:'Defeat',
    commandNames:{KeyM:'Choose movement',KeyI:'Choose skill',Enter:'Confirm preview',KeyB:'Items and supplies',
      KeyT:'Support actions',KeyV:'Inspect participant',KeyL:'Rest',Tab:'Automatic play',KeyR:'Restart encounter'},
    selection:{move:'Choose destination',magic:'Aim your skill',poison:'Choose opponent',detox:'Choose ally',
      medicine:'Choose ally',dart:'Choose item target',status:'Choose participant'},
    preview:{move:'Move',magic:'Skill',poison:'Effect preview',detox:'Recovery preview',
      medicine:'Recovery preview',dart:'Item target',status:'Inspect participant'},
    action:{attack:'Acting',move:'Moving',dead:'Down'}
  },
  zh:{
    nextTurn:'接續',emptyShort:'此處無目標，仍有消耗',zoomOut:'拉遠',zoomIn:'拉近',cinematic:'動鏡開',steady:'動鏡關',reduced:'減少動態',
    zoomInLabel:'拉近鏡頭',zoomOutLabel:'拉遠鏡頭',motionOn:'開啟動鏡',motionOff:'關閉動鏡',
    healthShort:'生命',energyShort:'內力',stamina:'體',poisoned:'中毒',ally:'我方',enemy:'敵方',selectTile:'請選亮格',emptyHint:'此處無目標，仍會消耗資源。',commitHint:'點「{n}」執行，或取消後重新選擇。',firstHit:'首擊',
    fullHealthHint:'生命已滿，仍會消耗體力。',noPoisonHint:'未中毒，仍會消耗體力。',
    commits:{magic:'出招',move:'前往',medicine:'醫療',detox:'解毒',poison:'用毒',dart:'施放',status:'察看'},
    preparing:'準備中',round:'第 {n} 輪',otherSide:'對方行動',automatic:'自動行動',animating:'行動演出',
    choose:'選擇指令',range:'可移動 {n} 格',health:'生命',energy:'內力',target:'目標',
    outOfReach:'此招選不到這裡',approach:'取消後移動靠近',afterMove:'出招或「更多」休息',waitTurn:'更多 → 休息',invalid:'此處不可選',highlight:'請選擇高亮位置',empty:'此處無目標',resources:'體力',
    first:'首擊',used:'使用 1 件',have:'持有',repeat:'連續 {n} 次',unknown:'—',ready:'準備',
    up:'游標上移',left:'游標左移',down:'游標下移',right:'游標右移',
    previous:'上一項武學',next:'下一項武學',move:'移動',skill:'武學',confirm:'確定',items:'道具',support:'支援',
    inspect:'察看',rest:'休息',auto:'自動',more:'更多',less:'返回指令',lessShort:'收起',restart:'重開',retreat:'認輸',
    cancel:'取消',selected:'已選擇',confirmRestart:'重開這場戰鬥？',confirmRetreat:'確認認輸？',
    promptDetail:'確認操作，或返回目前戰鬥。',continue:'繼續',victory:'勝利',defeat:'戰敗',
    commandNames:{KeyM:'選擇移動',KeyI:'選擇武學',Enter:'確定落點',KeyB:'藥品及道具',
      KeyT:'支援行動',KeyV:'察看人物',KeyL:'休息',Tab:'自動戰鬥',KeyR:'重開戰鬥'},
    selection:{move:'選擇移動格',magic:'選擇武學落點',poison:'選擇效果對象',detox:'選擇解毒對象',
      medicine:'選擇醫療對象',dart:'選擇道具目標',status:'選擇查看對象'},
    preview:{move:'移動落點',magic:'武學落點',poison:'效果預覽',detox:'解毒預覽',
      medicine:'醫療預覽',dart:'道具目標',status:'察看對象'},
    action:{attack:'出招中',move:'移動中',dead:'倒下'}
  }
};
export function battleWords(language='zh',overrides={}){
  const base=COPY[language==='en'?'en':'zh'];
  return {...base,...overrides,selection:{...base.selection,...overrides.selection},
    preview:{...base.preview,...overrides.preview},action:{...base.action,...overrides.action},
    commits:{...base.commits,...overrides.commits},commandNames:{...base.commandNames,...overrides.commandNames},language:language==='en'?'en':'zh'};
}
const string=value=>value===undefined||value===null?'':String(value);
const insert=(template,n)=>template.replace('{n}',String(n));
const round=(n,W)=>W.language==='en'?W.round+' '+n:insert(W.round,n);
const ratio=(value,maximum)=>Number.isFinite(value)&&Number.isFinite(maximum)&&maximum>0?Math.min(1,Math.max(0,value/maximum)):0;
const meterText=(label,value,maximum)=>label+' '+string(value??0)+'/'+string(maximum??0);
const compass={KeyW:'up',KeyA:'left',KeyS:'down',KeyD:'right'};
const directions=Object.keys(compass);
const cameraKeys=['Minus','Equal','KeyC'];
const allCommands=[...directions,...cameraKeys,'KeyQ','KeyF','KeyM','KeyI','Enter','KeyB','KeyT','KeyV','KeyL','Tab','KeyR','Escape'];
const shorten=(value,max)=>{
  let width=0,out='';
  for(const ch of string(value)){
    const cost=/[\x20-\x7e]/u.test(ch)?0.54:1;
    if(width+cost>max)return out.trimEnd()+'…';
    width+=cost;out+=ch;
  }
  return out;
};
function readoutLines(value,max=18){
  const parts=string(value).split(' · ').filter(Boolean);
  if(!parts.length)return ['',''];
  let first='',second='';
  const fits=text=>shorten(text,max)===text;
  for(const part of parts){
    const next=first?first+' · '+part:part;
    if(!second&&fits(next))first=next;
    else second=second?second+' · '+part:part;
  }
  if(!first){first=shorten(second,max);second=''}
  // Preserve the final stamina figure when two costs share a narrow line.
  if(!fits(second))second=second.replaceAll(' · ',' ');
  if(max<=14)second=second.replaceAll(' −','−');
  return [first,shorten(second,max)];
}
function currentTurn(state,selection,W){
  if(!state.turn)return W.preparing;
  const title=round(state.round??0,W)+' · ';
  if(state.turn.side!==0)return title+W.otherSide;
  if(state.auto)return title+W.automatic;
  if(!state.canAct)return title+W.animating;
  return title+(W.selection[selection]??(state.turn.moved?W.afterMove:insert(W.range,state.moveRange??0)));
}
function condition(role,W){
  return [Number.isFinite(role.physicalPower)&&W.stamina+' '+role.physicalPower,
    role.poison>0&&W.poisoned+' '+role.poison].filter(Boolean).join(' · ');
}
function targetReadout(state,actor,selection,preview,invalid,W){
  const base={visible:false,showMeter:false,title:'',detail:'',vitals:'',full:'',vitalRatio:0,tone:'active'};
  const target=state.target!==actor&&!state.target?.dead?state.target:undefined;
  if(!selection&&!target&&!invalid&&!preview)return base;
  if(invalid&&selection==='magic')return {...base,visible:true,title:W.outOfReach,
    detail:actor.moved?W.waitTurn:state.moveRange>0?W.approach:W.selectTile,tone:'warning'};
  if(invalid)return {...base,visible:true,title:W.invalid,detail:W.selectTile,tone:'warning'};
  if(preview){
    const targets=Array.isArray(preview.targets)?preview.targets:[],names=targets.map(role=>string(role.name)).filter(Boolean);
    const n=targets.length,one=n===1?targets[0]:undefined,moving=Array.isArray(preview.path);
    const detail=moving?preview.path.length+' / '+string(state.moveRange??0)+(W.language==='en'?' tiles':' 格'):
      n>1?n+(W.language==='en'?' targets · ':' 人 · ')+names.slice(0,2).join(' · ')+(n>2?'…':''):names[0]||W.empty;
    const destination=moving?preview.path.at(-1):undefined;
    const tile=Number.isInteger(destination?.x)&&Number.isInteger(destination?.y)?
      ' · '+destination.x+', '+destination.y:'';
    const costs=[];
    if(one&&Number.isFinite(one.hp))costs.push(meterText(W.healthShort,one.hp,one.maxHp));
    if(preview.type==='status'&&one)costs.push(condition(one,W));
    if(['detox','poison'].includes(preview.type)&&Number.isFinite(one?.poison))costs.push(W.poisoned+' '+one.poison);
    // Preview only what the host already knows. A legal use can still
    // spend the turn or an item with nobody to hit or nothing to heal.
    const empty=!moving&&!n;
    const warning=empty?W.emptyHint:
      preview.type==='medicine'&&one?.maxHp>0&&one.hp>=one.maxHp?W.fullHealthHint:
      preview.type==='detox'&&one?.poison===0?W.noPoisonHint:'';
    // The second strike may level up the skill. Only quote the supplied opening cost.
    const repeated=preview.strikes>1;
    if(preview.mp>0)costs.push((repeated?W.firstHit+' ':'')+W.energyShort+' −'+preview.mp);
    if(preview.stamina!==undefined)costs.push(W.stamina+' −'+preview.stamina*(preview.strikes??1));
    if(preview.stock!==undefined)costs.push(W.used+' · '+W.have+' '+preview.stock);
    return {...base,visible:true,title:(string(preview.name)||W.preview[preview.type]||W.choose)+tile+(repeated?' ×'+preview.strikes:''),
      detail,vitals:costs.filter(Boolean).join(' · '),full:names.join(' · '),tone:warning?'warning':'ready',
      showMeter:Boolean(one?.maxHp),vitalRatio:ratio(one?.hp,one?.maxHp),empty,warning};
  }
  if(selection)return {...base,visible:true,title:W.preview[selection]??W.choose,detail:W.selectTile};
  if(target)return {...base,visible:true,showMeter:true,title:(target.side===0?W.ally:W.enemy)+' · '+string(target.name),
    detail:[W.action[target.action],condition(target,W)].filter(Boolean).join(' · '),
    vitals:[meterText(W.healthShort,target.hp,target.maxHp),Number.isFinite(target.mp)&&meterText(W.energyShort,target.mp,target.maxMp)].filter(Boolean).join(' · '),
    vitalRatio:ratio(target.hp,target.maxHp),tone:target.side!==0?'warning':'active'};
  return base;
}
export function projectBattleUi({state,actions=[],preview,context={}}={},W=battleWords()){
  if(!state||state.result!==null&&state.result!==undefined)return {phase:'hidden'};
  const prompt=context.prompt;
  if(prompt==='restart'||prompt==='surrender')return {phase:'confirm',prompt,
    title:prompt==='restart'?W.confirmRestart:W.confirmRetreat,detail:W.promptDetail,
    accept:prompt==='restart'?W.restart:W.retreat};
  if(prompt||state.pendingResult!==null&&state.pendingResult!==undefined)return {phase:'hidden'};
  const selection=state.selection?.type??(context.mode==='attack'?'magic':context.mode);
  const canAct=Boolean(state.canAct&&!state.auto);
  const actor=state.turn??state.controlled??state.player??{};
  const available=new Set(canAct&&Array.isArray(actions)?actions:[]);
  const target=targetReadout(state,actor,selection,preview,Boolean(context.invalid),W);
  const camera=Number.isFinite(context.cameraZoom)&&context.cameraZoom>0;
  const zoom=camera?Math.round(context.cameraZoom*100)+'%':'';
  const enabled={
    Minus:camera&&context.cameraZoom>.6,Equal:camera&&context.cameraZoom<1.6,KeyC:camera&&!context.reducedMotion,
    KeyM:available.has('move'),KeyI:available.has('magic'),Enter:canAct&&Boolean(preview)&&!context.invalid,
    KeyB:available.has('drug')||available.has('dart'),
    KeyT:['medicine','detox','poison'].some(key=>available.has(key)),
    KeyV:available.has('status'),KeyL:available.has('rest'),
    KeyQ:canAct&&(actor.learnedMagics?.length??0)>1,KeyF:canAct&&(actor.learnedMagics?.length??0)>1,
    Tab:true,KeyR:true,Escape:true
  };
  // The host previews a sole move destination immediately. The arrows
  // traverse *other* cells, so leave only confirmation and cancellation
  // for that choice. Other targeting modes keep their cursor behaviour.
  const singleMove=selection==='move'&&state.selection?.cells?.length===1;
  for(const code of directions)enabled[code]=canAct&&!singleMove&&Boolean(selection||available.has('move'));
  const action=W.commits[preview?.type]??W.confirm;
  const victim=preview?.type==='magic' && preview.targets?.length===1 ? string(preview.targets[0].name) : '';
  const aimed=W.language!=='en' && victim && victim.length<=3 ? '擊'+victim : action;
  const commit=target.warning?action+(W.language==='en'?'?':'？'):aimed;
  const captions={Minus:W.zoomOut,Equal:W.zoomIn,
    KeyC:context.reducedMotion?W.reduced:context.cinematic?W.cinematic:W.steady,KeyW:'↑',KeyA:'←',KeyS:'↓',KeyD:'→',KeyQ:'‹',KeyF:'›',
    KeyM:W.move,KeyI:W.skill,Enter:commit,KeyB:W.items,KeyT:W.support,
    KeyV:W.inspect,KeyL:W.rest,Tab:W.auto,KeyR:W.restart,Escape:selection?W.cancel:W.retreat};
  const names={...W.commandNames,Minus:W.zoomOutLabel,Equal:W.zoomInLabel,
    KeyC:context.reducedMotion?W.reduced:context.cinematic?W.motionOff:W.motionOn,KeyW:W.up,KeyA:W.left,KeyS:W.down,KeyD:W.right,KeyQ:W.previous,KeyF:W.next,
    Escape:selection?W.cancel:W.retreat};
  const commands=Object.fromEntries(allCommands.map(code=>{
    const pressed=code==='Tab'?Boolean(state.auto):code==='KeyM'?selection==='move':code==='KeyI'?selection==='magic':false;
    return [code,{enabled:Boolean(enabled[code]),pressed,text:captions[code],label:names[code]??captions[code]}];
  }));
  return {
    // The model exposes the unconsumed part of this round, current actor first.
    // Never extrapolate the next round from speed or estimate a damage roll.
    upcoming:(state.turnOrder??[]).filter(role=>role!==actor&&!role.dead&&role.hp!==0)
      .map(role=>({name:string(role.name)||W.unknown,side:role.side})),
    zoom,phase:'active',selection:selection??'',commands,auto:Boolean(state.auto),canAct,
    metadata:{title:string(context.title),status:string(context.status),hint:string(context.hint)},
    guidance:preview&&!context.invalid?(target.warning||insert(W.commitHint,captions.Enter)):string(context.hint),
    actor:{headId:actor.headId,name:string(actor.name)||W.unknown,turn:currentTurn(state,selection,W),condition:condition(actor,W),
      stamina:Number.isFinite(actor.physicalPower)?W.stamina+' '+actor.physicalPower:'',
      poison:actor.poison>0?W.poisoned+' '+actor.poison:'',
      tone:actor.side!==0?'warning':state.canAct?'ready':'active',
      hpText:meterText(W.health,actor.hp,actor.maxHp),mpText:meterText(W.energy,actor.mp,actor.maxMp),
      hpCompact:meterText(W.healthShort,actor.hp,actor.maxHp),mpCompact:meterText(W.energyShort,actor.mp,actor.maxMp),
      hpRatio:ratio(actor.hp,actor.maxHp),mpRatio:ratio(actor.mp,actor.maxMp)},
    target,
    skill:string(state.activeMagicName)||W.unknown
  };
}

const F='fill',B=metrics.target,COMPACT=56;
const panel=(children,opts={})=>({type:'panel',width:F,height:F,children,...opts});
const row=(children,opts={})=>panel(children,{layout:'row',height:B,gap:4,align:'stretch',...opts});
const col=(children,opts={})=>panel(children,{layout:'column',gap:2,align:'stretch',...opts});
const text=(name,value,opts={})=>({type:'text',name,text:value,width:F,height:21,size:15,color:C.cream,align:'left',...opts});
const caption=(name,value,opts={})=>text(name,value,{color:C.gold,fontFamily:displayFont,size:19,...opts});
const at=(anchor,x,y,width,height)=>({anchor,x,y,width,height});

function actorCard(W,upright,small,margin){
  const meter=(key,label)=>row([
    text(key+'-text',label,{width:upright?81:91,height:16,size:small?12:13}),
    {type:'bar',name:key+'-bar',value:0,label,width:F,height:5,color:C[key]}
  ],{height:16,align:'center',gap:3});
  const side=upright?34:small?54:62;
  const portrait=panel([],{name:'actor-portrait',width:side,height:side,semantic:false});
  const name=caption('actor-name',W.unknown,{height:21,size:upright?16:small?18:20});
  const condition=text('actor-condition','',{width:upright?43:small?49:59,height:17,size:small?12:13,
    align:upright?'left':'right',color:C.muted});
  const title=upright?row([portrait,col([name,condition],{height:38,gap:0})],{height:38,align:'center',gap:7})
    :row([name,condition],{height:22,align:'center'});
  const stats=col([title,text('turn-state',W.preparing,{height:17,size:small?12:14,color:C.muted}),
    meter('hp',W.health),meter('mp',W.energy)],{gap:0});
  return row(upright?[stats]:[portrait,stats],{name:'actor-card',
    ...at('top-left',margin,margin,upright?'48%':small?232:275,upright?99:82),padding:6,gap:8,align:'center'});
}

function contextCard(upright,small,margin){
  const w=upright?'47%':small?218:266;
  return [
    panel([col([
      caption('encounter-title','',{height:21,size:small?17:19,align:'right'}),
      text('encounter-status','',{height:18,size:small?12:14,align:'right'}),
      text('turn-order','',{height:19,size:small?12:13,align:'right',color:C.gold})
    ],{name:'encounter-meta',padding:5,gap:0})],
    {name:'encounter-context',...at('top-right',margin,margin,w,68)}),
    col([text('encounter-hint','',{height:15,size:12,color:C.muted,align:'right'}),
      text('encounter-hint-end','',{height:15,size:12,color:C.muted,align:'right'})],
      {name:'encounter-guide',...at('top-right',margin,margin+68,w,30),gap:0})
  ];
}
function targetCard(W,upright,small,margin){
  return col([
    caption('target-name',W.target,{size:small?17:19,align:'right',height:20}),
    text('target-detail','',{height:17,size:14,align:'right'}),
    text('target-vitals','',{height:15,size:13,align:'right'}),
    text('target-vitals-secondary','',{height:15,size:13,color:C.muted,align:'right'}),
    {type:'bar',name:'target-bar',label:W.health,value:0,color:C.hp,width:F,height:3}
  ],{name:'target-card',label:W.target,...at('top-right',margin,margin+(upright?103:73),upright?'68%':small?218:266,76),
    gap:0,padding:3,visible:false});
}

// The whole rectangular node is actionable. Its ink, captions and highlights
// are decorative children, with one stable localized name per command.
function command(name,label,opts={},size=14){
  const arrow=directions.includes(name)||name==='KeyQ'||name==='KeyF';
  const primary=name==='KeyI'||name==='Enter';
  const children=arrow?[]:[
    text(name+'-caption',label,{anchor:'bottom',y:primary?9:7,align:'center',height:18,size,
      color:name==='Enter'?C.night:C.cream,semantic:false})
  ];
  if(name==='Enter')children.unshift(panel([],{name:'commit-warning',semantic:false,visible:false}));
  if(['KeyM','KeyI','Tab'].includes(name))children.unshift(panel([],{name:name+'-active',semantic:false,visible:false}));
  return panel(children,{name,role:'button',label,...opts});
}

function directionPad(W,upright,h,margin){
  const arrow=code=>command(code,W[compass[code]],{width:h,height:h});
  const spacer=()=>({type:'space',width:h,height:1});
  const padRow=items=>row(items,{height:h,gap:0});
  return col(upright?[padRow([arrow('KeyW'),arrow('KeyD')]),padRow([arrow('KeyA'),arrow('KeyS')])]:[
    padRow([spacer(),arrow('KeyW'),spacer()]),padRow([arrow('KeyA'),arrow('KeyS'),arrow('KeyD')])
  ],{name:'battle-dpad',label:W.move,gap:0,...at('bottom-left',margin,margin+h+10,(upright?2:3)*h,h*2)});
}

function commands(W,upright,compact,h,margin){
  const gap=upright?2:5;
  const large=upright?h:h+18,medium=upright?h:h+6;
  const primaryWidth=h+medium+large+gap*2;
  const sideWidth=upright?2*h+gap:2*h+32;
  const above=margin+large+6;
  const backWidth=upright?h+12:h+22;
  const switchWidth=upright?primaryWidth+12:3*h+36;
  const rowWidth=primaryWidth+(upright?0:large+gap);
  const sidePage=upright||!compact?margin+3*h+22:above;
  // A wide, short board uses the space vacated by the directional pad.
  const cameraPage=sidePage+(!upright&&!compact?-1:1)*(h+4);
  const pageWidth=upright?'96%':5*h+40;
  const page=(y)=>at(upright?'bottom':'bottom-left',upright?0:margin,y,pageWidth,h);
  const mode=code=>command(code,code==='Tab'?W.auto:W.more,{height:h,width:F});
  const extra=(name,label)=>command(name,label,{width:F,height:h},compact?13:15);
  return [
    panel([
      command('KeyI',W.skill,at('bottom-right',0,0,large,large),upright?14:16),
      command('KeyM',W.move,at('bottom-right',large+gap,0,medium,medium)),
      command('KeyB',W.items,at('bottom-right',large+medium+gap*2,0,h,h)),
      ...(!upright?[command('Enter',W.confirm,at('bottom-left',0,0,large,large),h<50?12:14)]:[])
    ],{name:'settings-rail',...at('bottom-right',margin,margin,rowWidth,large)}),
    ...(upright?[command('Enter',W.confirm,at('bottom-right',margin,above,primaryWidth-backWidth-gap,h))]:[]),
    row([mode('Tab'),mode('more')],{name:'command-rail',label:W.choose,gap,
      ...at('bottom-left',margin,margin,sideWidth,h)}),
    // On a short landscape phone the space above Confirm is often
    // the acting character's own tile. Keep Cancel off the board there.
    command('cancel-preview',W.cancel,upright
      ?at('bottom-right',margin+primaryWidth-backWidth,above,backWidth,h)
      :at('bottom-left',margin+sideWidth+gap,margin,backWidth,h)),
    panel([caption('compact-skill-name',W.unknown,{height:F,align:'center',size:16})],{
      name:'compact-skill',role:'button',...at('bottom-right',margin,above+(upright?h+9:4),primaryWidth-18,Math.max(44,h-6))}),
    row([command('KeyQ',W.previous,{width:h,height:h}),
      caption('skill-name',W.unknown,{height:F,align:'center',size:upright?13:14}),
      command('KeyF',W.next,{width:h,height:h})],{
      name:'skill-strip',label:W.skill,gap:0,...at('bottom-right',margin,above+(upright?h+4:0),switchWidth,h)}),
    row([extra('KeyT',W.support),extra('KeyV',W.inspect),extra('KeyL',W.rest),
      extra('KeyR',W.restart),extra('Escape',W.retreat)],{
      name:'extra-rail',label:W.more,visible:false,gap:2,
      ...page(sidePage)}),
    row([extra('Minus',W.zoomOut),text('zoom-readout','',{width:57,height:F,align:'center',color:C.gold,size:14}),
      extra('Equal',W.zoomIn),command('KeyC',W.cinematic,{width:h+34,height:h},13)],{
      name:'camera-rail',visible:false,gap:2,...page(cameraPage)})
  ];
}

export function buildBattleHud(W=battleWords(),{compact=false,short=false}={}){
  const h=compact?COMPACT:B;
  const build=upright=>{
    // An Android address bar can leave only 260–280 CSS pixels in landscape.
    // Keep both the d-pad and the camera page below the portrait and meters.
    const slim=short&&compact&&!upright;
    const margin=upright?6:slim?5:9,small=upright||compact,button=slim?46:h;
    return panel([
      actorCard(W,upright,small,margin),...contextCard(upright,small,margin),targetCard(W,upright,small,margin),
      directionPad(W,upright,button,margin),...commands(W,upright,compact,button,margin)
    ]);
  };
  return {label:W.choose,area:'safe',skin:{...skin,track:C.track},root:build(false),portrait:build(true),
    tablet:build(false),tabletPortrait:build(true)};
}

export function buildBattlePrompt(W=battleWords()){
  const build=(width,narrow=false)=>col([
    caption('prompt-title',W.confirmRestart,{height:40,size:narrow?21:25,align:'center'}),
    text('prompt-detail',W.promptDetail,{height:29,size:narrow?12:15,color:C.muted,align:'center'}),
    row([
      {type:'button',name:'confirm-back',text:W.cancel,width:F,height:B,color:C.track,textColor:C.cream,size:17},
      {type:'button',name:'confirm-accept',text:W.confirm,width:F,height:B,color:C.gold,textColor:C.night,size:18}
    ],{gap:12})
  ],{name:'battle-paper',anchor:'center',width,height:210,padding:21,gap:9});
  return {label:W.confirm,area:'safe',skin:{...skin,radius:7},modal:true,root:build(438),portrait:build('94%',true),
    tablet:build(484),tabletPortrait:build('84%')};
}

function splitGuidance(value,width){
  const message=string(value).trim();
  if(shorten(message,width)===message)return [message,''];
  let first=shorten(message,width).slice(0,-1);
  // Split Chinese confirmation instructions at their natural pause. A
  // single punctuation mark must never occupy the second line by itself.
  const comma=first.lastIndexOf('，');
  if(comma>0&&shorten(message.slice(comma+1),width)===message.slice(comma+1))first=first.slice(0,comma+1);
  else if(/^[，。！？；、]/u.test(message.slice(first.length)))first=first.slice(0,-1);
  if(/[a-z]$/iu.test(first)&&/[a-z]/iu.test(message[first.length])&&first.includes(' '))first=first.slice(0,first.lastIndexOf(' '));
  return [first,shorten(message.slice(first.length).trimStart(),width)];
}

const toneColor=tone=>tone==='warning'?0xffab86:tone==='ready'?0xacf1d5:C.muted;
export function createBattleControls(game,{
  signal,loadPortrait,getState=()=>undefined,getModel=()=>undefined,getPreview=()=>undefined,getContext=()=>({}),press,
  language=()=> 'zh',labels:overrides,isMenuActive=()=>false,restoreFocus=()=>{},claimGameplayKeys=true,
  stack:injectedStack,onError=()=>{},layout='auto'
}={}){
  if(typeof press!=='function')throw new TypeError('command callback required');
  let cachedWords,cachedLocale;
  function words(){
    const locale=typeof language==='function'?language():language;
    if(typeof overrides==='function')return battleWords(locale,overrides());
    if(cachedLocale!==locale||!cachedWords){cachedLocale=locale;cachedWords=battleWords(locale,overrides)}
    return cachedWords;
  }
  const stack=injectedStack??createUiScreenStack({onError});
  let model={phase:'hidden'},lastInputs,moreOpen=false,hud,confirm,disposed=false;
  const report=error=>{try{onError(error)}catch{/* Diagnostic callback is optional. */}};
  const uiEligible=()=>model.phase==='active'&&!isMenuActive()&&!disposed;
  const claims=claimGameplayKeys&&game.keys?.claim?['Tab','Enter','Space'].map(code=>game.keys.claim(code,uiEligible)):[];
  // Dim the whole control, including its caption and native vector mark.
  function showAvailability(view){
    if(!view?.get||model.phase!=='active')return;
    const live=uiEligible();
    for(const code of allCommands)view.get(code).alpha=live&&model.commands[code].enabled?1:.52;
  }
  // One portrait per turn, on the map's existing texture lease. A previous
  // request may resolve after a restart, turn change or orientation rebuild.
  let holder,portraitId,picture;
  function refreshPortrait(view){
    if(!loadPortrait||!view?.get||!view.rect||model.phase!=='active')return;
    const node=view.get('actor-portrait'),id=model.actor.headId;
    if(node===holder&&portraitId===id)return;
    if(picture&&!picture.isDisposed)picture.dispose();
    picture=undefined;holder=node;portraitId=id;
    if(!Number.isInteger(id)||id<0)return;
    const current=()=>!disposed&&node===holder&&!node.isDisposed&&id===portraitId;
    void Promise.resolve().then(()=>current()?loadPortrait(id):undefined).then(lease=>{
      if(!lease||!current()||picture)return;
      const {width,height}=view.rect('actor-portrait');
      picture=new Bitmap(lease);
      const scale=Math.min((width-4)/picture.naturalWidth,(height-4)/picture.naturalHeight);
      picture.scaleX=picture.scaleY=scale;
      picture.x=(width-picture.naturalWidth*scale)*.5;
      picture.y=(height-picture.naturalHeight*scale)*.5;
      picture.touchEnabled=false;
      node.addChild(picture);
      game.invalidate?.();
    }).catch(()=>{/* The engraved crest remains when a portrait is missing. */});
  }
  const refresh=()=>{hud?.refresh();showAvailability(hud);refreshPortrait(hud);confirm?.refresh();game.invalidate?.()};
  function emit(code){
    if(disposed||isMenuActive())return false;
    if(model.phase==='active'){
      if(!model.commands[code]?.enabled)return false;
      // A second tap on the selected command would recreate the host's
      // selection and discard the chosen tile, even if the skill is unchanged.
      if(!moreOpen&&(code==='KeyI'||code==='KeyM')&&model.commands[code].pressed&&model.commands.Enter.enabled)return false;
      if(moreOpen&&!cameraKeys.includes(code)){moreOpen=false;lastInputs=null}
    }else if(model.phase==='confirm'){
      if(code!=='Enter'&&code!=='Escape')return false;
    }else return false;
    try{restoreFocus()}catch(error){report(error)}
    try{press(code)}catch(error){report(error);return false}
    update();return true;
  }
  const promptScreen={
    id:'native-battle-confirm',layer:'modal',back:'none',
    open(){
      const W=words(),description=buildBattlePrompt(W);
      confirm=game.show(description,{built:view=>finishBattlePaper(view,description),
        // Preserve the host's existing Enter-to-confirm and Escape-to-cancel
        // contract; a native focused Confirm button answers the same action.
        state:()=>model,gamepad:true,initialFocus:'confirm-accept',
        dismiss:()=>emit('Escape'),bind:{
          'prompt-title':{text:()=>model.title??''},'prompt-detail':{text:()=>model.detail??''},
          'confirm-back':{text:()=>words().cancel,tap:()=>emit('Escape')},
          'confirm-accept':{text:()=>model.accept??W.confirm,tap:()=>emit('Enter')}
        }
      });
      const view=confirm;return {
        show(){view.show()},hide(){view.hide()},activate(){view.activate()},deactivate(){view.deactivate()},
        close(){if(confirm===view)confirm=undefined;view.close()}
      };
    }
  };
  let short=false;
  function buildHud(){
    const W=words(),select=code=>model.commands?.[code];
    const compact=layout==='compact'||(layout==='auto'&&game.screen?.width<850);
    const upright=()=>['portrait','tabletPortrait'].includes(hud?.variant ?? (game.orientation==='portrait'?'portrait':'landscape'));
    const actor=()=>model.actor??{},target=()=>model.target??{};
    function turnLabel(){
      const {turn='',poison}=actor();
      // The encounter strip already carries the round. Give the full action
      // name the room it needs on small screens and in translation.
      const phaseOnly=(upright()||compact)&&Boolean(model.metadata?.status);
      if(!poison)return shorten(phaseOnly?turn.split(' · ').at(-1):turn,upright()?11:compact?14:17);
      const phase=upright()&&model.canAct?(words().preview[model.selection]??words().choose):turn.split(' · ').at(-1);
      return shorten(poison+' · '+phase,upright()?10:compact?14:17);
    }
    function statusLine(){
      const status=string(model.metadata?.status).replace('Remaining enemies','Enemies');
      const limit=upright()?11:compact?14:17;
      if(shorten(status,limit)===status)return status;
      // Keep both counts on narrow devices. Automatic play already has
      // its own control and the semantic label retains the full status.
      const brief=status.replace(/^Round (\d+) · Enemies (\d+\/\d+)( · Auto)?$/u,'R$1 · Foes $2')
        .replace(/^第 (\d+) 回合 · 剩餘敵人 (\d+\/\d+)( · 自動戰鬥)?$/u,'$1 回合 · 敵 $2');
      return shorten(brief,limit);
    }
    function targetTitle(){
      const raw=target().title??'',limit=upright()?10.5:compact?11:12;
      const repeat=raw.match(/ ×[0-9]+$/u)?.[0];
      if(!repeat||shorten(raw,limit)===raw)return shorten(raw,limit);
      return shorten(raw.slice(0,-repeat.length),limit-3)+repeat;
    }
    function order(full=false){
      const queue=model.upcoming??[];
      if(!queue.length)return '';
      const width=upright()?10.5:compact?15:19;
      const names=[];
      for(const role of queue){
        const side=role.side===0?words().ally:words().enemy;
        const name=full?side+' '+role.name:words().language==='zh'?side[0]+'·'+role.name:role.name;
        const line=words().nextTurn+'  '+[...names,name].join(' › ');
        if(!full&&(names.length===3||shorten(line,width)!==line)){
          const remaining=line.slice(0,-name.length)+'…';
          if(!names.length)names.push(shorten(name,width-4));
          else if(shorten(remaining,width)===remaining)names.push('…');
          break;
        }
        names.push(name);
      }
      return words().nextTurn+'  '+names.join(' › ');
    }
    const guide=()=>splitGuidance(model.guidance,upright()?10:compact?16.5:18);
    // The portrait target uses 68% of the safe width. Reserve a whole
    // second line for stock or opening MP and SP instead of clipping it.
    const vitals=()=>readoutLines(target().vitals,upright()||compact?14:17);
    const caution=()=>Boolean(target().warning);
    const acting=()=>Boolean(model.canAct);
    const targeting=()=>acting()&&Boolean(model.selection);
    const switching=()=>acting()&&(moreOpen||model.selection==='magic')&&select('KeyQ')?.enabled;
    const skillVisible=()=>acting()&&(!model.selection||model.selection==='magic')&&select('KeyI')?.enabled;
    const previewing=()=>targeting()&&!moreOpen&&Boolean(target().visible)&&(target().showMeter||target().tone==='warning'||target().tone==='ready');
    const bind={
      'camera-rail':{visible:()=>moreOpen&&Boolean(model.zoom)},
      'zoom-readout':{text:()=>model.zoom??''},
      'turn-order':{text:()=>order(),label:()=>order(true),
        color:()=>model.upcoming?.[0]?.side===0?C.mp:0xffcca1},
      'actor-name':{text:()=>shorten(actor().name,upright()?4:compact?6:8),label:()=>actor().name??''},
      'actor-condition':{text:()=>actor().stamina??'',label:()=>actor().condition??''},
      'cancel-preview':{visible:()=>targeting()&&!moreOpen,label:()=>words().cancel,
        disabled:()=>!uiEligible(),tap:()=>emit('Escape')},
      'cancel-preview-caption':{text:()=>words().cancel},
      'actor-card':{label:()=>[actor().name,actor().turn,actor().hpText,actor().mpText,actor().condition,model.metadata?.title,model.metadata?.status,model.guidance].filter(Boolean).join(' · ')},
      'encounter-context':{visible:()=>Boolean(model.metadata?.title||model.metadata?.status||model.metadata?.hint||model.upcoming?.length)},
      'encounter-guide':{visible:()=>targeting()&&!moreOpen&&!previewing()&&Boolean(model.guidance)},
      'encounter-title':{text:()=>shorten(model.metadata?.title,upright()?7:12),label:()=>model.metadata?.title??''},
      'encounter-status':{text:statusLine,label:()=>model.metadata?.status??''},
      'commit-warning':{visible:caution},
      'Enter-caption':{text:()=>select('Enter')?.text??'',color:()=>caution()?C.cream:C.night},
      'encounter-hint':{text:()=>guide()[0],label:()=>model.guidance??'',color:()=>caution()?C.gold:C.muted},
      'encounter-hint-end':{text:()=>guide()[1],color:()=>caution()?C.gold:C.muted},
      'turn-state':{text:turnLabel,
        label:()=>actor().turn??'',color:()=>toneColor(actor().poison?'warning':actor().tone)},
      'hp-text':{text:()=>actor().hpCompact??''},'mp-text':{text:()=>actor().mpCompact??''},
      'hp-bar':{value:()=>actor().hpRatio??0,label:()=>actor().hpText??W.health},
      'mp-bar':{value:()=>actor().mpRatio??0,label:()=>actor().mpText??W.energy},
      'target-card':{visible:previewing,label:()=>[target().title,target().detail,target().vitals,target().full,target().warning].filter(Boolean).join(' · ')},
      'target-name':{text:targetTitle,label:()=>target().title??''},
      'target-detail':{text:()=>shorten(target().empty?words().emptyShort:target().warning?
        target().warning.split(/[.，]/u)[0]+' · '+target().detail:target().detail,upright()?13.5:compact?14:17),label:()=>target().detail??'',color:()=>toneColor(target().tone)},
      'target-vitals':{text:()=>vitals()[0],label:()=>target().vitals??''},
      'target-vitals-secondary':{text:()=>vitals()[1]},
      'target-bar':{visible:()=>Boolean(target().showMeter),value:()=>target().vitalRatio??0,label:()=>target().vitals??W.health},
      'skill-name':{text:()=>shorten(model.skill,upright()?5:compact?6:7),label:()=>model.skill??''},
      'compact-skill':{visible:()=>skillVisible()&&!switching()&&!previewing(),label:()=>model.skill,disabled:()=>!uiEligible(),tap:()=>emit('KeyI')},
      'compact-skill-name':{text:()=>shorten(model.skill,9),label:()=>model.skill??''},
      'extra-rail':{visible:()=>moreOpen},'battle-dpad':{visible:()=>targeting()&&!moreOpen&&select('KeyW')?.enabled},
      'settings-rail':{visible:acting},
      'skill-strip':{visible:switching},
      'more-caption':{text:()=>moreOpen?words().lessShort:words().more},
      more:{label:()=>moreOpen?words().less:words().more,
        disabled:()=>!uiEligible(),tap:()=>{moreOpen=!moreOpen;refresh()}}
    };
    for(const code of allCommands){
      bind[code]={
        label:()=>[select(code)?.label,select(code)?.pressed&&code!=='Tab'?words().selected:''].filter(Boolean).join(' · '),
        disabled:()=>!uiEligible()||!select(code)?.enabled,tap:()=>emit(code)
      };
      if(code==='Enter')bind[code].visible=()=>targeting()&&!moreOpen&&select(code)?.enabled;
      if(directions.includes(code)||code==='KeyQ'||code==='KeyF'||code==='Enter')continue;
      bind[code+'-caption']={text:()=>select(code)?.text??''};
      if(['KeyM','KeyI','Tab'].includes(code)){
        bind[code+'-active']={visible:()=>Boolean(select(code)?.pressed)};
        bind[code+'-caption'].color=()=>select(code)?.pressed?C.gold:C.cream;
      }
    }
    const description=buildBattleHud(W,{compact,short});
    hud=game.show(description,{state:()=>model,bind,gamepad:false,built:view=>{finishHud(view,description);showAvailability(view);refreshPortrait(view)}});
  }
  function update(){
    if(disposed)return;
    const state=getState();
    if(!state&&model.phase==='hidden')return;
    const area=game.safe ?? game.screen;
    // Play lays out each view in safe units divided by uiScale. On a
    // short phone a 360-unit stage can leave only 269 units for the HUD.
    const narrowHeight=Boolean(area && area.height/(game.uiScale ?? 1)<301 && area.width>area.height);
    if(short!==narrowHeight) {
      short=narrowHeight;
      hud?.close();hud=undefined;lastInputs=undefined;
    }
    const context=getContext()??{},W=words();
    const available=state?.canAct&&!state?.auto?getModel()?.listActions?.()??[]:[];
    const preview=getPreview(),actor=state?.turn??state?.controlled??state?.player,target=state?.target;
    // Observe public values, including in-place HP changes, without rebuilding and
    // serializing every command for a tick that only changed animation time.
    const fields=[W,Boolean(state),Boolean(preview),isMenuActive(),context.prompt,context.invalid,context.mode,context.title,context.status,context.hint,
      context.cameraZoom,context.cinematic,context.reducedMotion,actor?.headId,
      state?.result,state?.pendingResult,state?.round,state?.canAct,state?.auto,state?.moveRange,state?.selection?.type,state?.selection?.cells?.length,
      state?.activeMagicName,state?.turn,actor?.side,actor?.name,actor?.hp,actor?.maxHp,actor?.mp,actor?.maxMp,
      actor?.physicalPower,actor?.poison,actor?.moved,actor?.learnedMagics?.length,target,target?.name,target?.side,target?.dead,
      target?.action,target?.hp,target?.maxHp,target?.mp,target?.maxMp,target?.poison,target?.physicalPower,
      preview?.type,preview?.name,preview?.path?.length,preview?.path?.at(-1)?.x,preview?.path?.at(-1)?.y,preview?.mp,preview?.stamina,preview?.stock,preview?.strikes,
      available.length,...available];
    for(const role of state?.turnOrder??[])fields.push(role,role.name,role.side,role.dead,role.hp===0);
    for(const role of preview?.targets??[])fields.push(role.name,role.hp,role.maxHp,role.physicalPower,role.poison);
    if(lastInputs?.length===fields.length&&fields.every((item,index)=>item===lastInputs[index]))return;
    lastInputs=fields;
    const next=projectBattleUi({state,actions:available,preview,context},W);
    const oldPhase=model.phase,oldSelection=Boolean(model.selection);
    model=next;
    if(oldPhase!==model.phase||oldSelection!==Boolean(model.selection))moreOpen=false;
    if(model.phase==='active'){
      if(stack.isOpen(promptScreen))void stack.close(promptScreen).catch(report);
      if(!hud)buildHud();
      else if(oldPhase!=='active')hud.show();
    }else hud?.hide();
    if(model.phase==='confirm'&&!stack.isOpen(promptScreen))void stack.open(promptScreen).catch(report);
    else if(model.phase!=='confirm'&&stack.isOpen(promptScreen))void stack.close(promptScreen).catch(report);
    refresh();
  }
  async function dispose(){
    if(disposed)return;disposed=true;
    signal?.removeEventListener('abort',abort);
    for(const release of claims)release();
    hud?.close();hud=undefined;
    if(injectedStack)await stack.close(promptScreen);
    else await stack.dispose();
  }
  const abort=()=>{void dispose().catch(report)};
  if(signal?.aborted)abort();
  else signal?.addEventListener('abort',abort,{once:true});
  update();
  function ownsPoint({x,y}){
    if(disposed||model.phase==='hidden')return false;
    if(model.phase==='confirm')return true;
    // Readable but non-actionable painted panels must not select an unseen cell.
    return Boolean(hud&&['actor-card','target-card','encounter-meta','encounter-guide','skill-strip',
      'command-rail','extra-rail','camera-rail','compact-skill','cancel-preview','Enter','KeyI','KeyM','KeyB',...directions].some(name=>{
      const box=hud.visibleRect(name);
      return box&&x>=box.x&&x<=box.x+box.width&&y>=box.y&&y<=box.y+box.height;
    }));
  }
  return {update,emit,dispose,ownsPoint,get active(){return model.phase!=='hidden'&&!disposed},
    get phase(){return disposed?'hidden':model.phase},getView:()=>model.phase==='confirm'?confirm:hud,stack};
}

// Optional compatibility bridge for a host which still exposes state through
// its existing canvas metadata. The caller decides when to call update; no
// DOM panel, click handlers or MutationObserver are required.
export function attachNativeBattleControls(game,canvas,options){
  return createBattleControls(game,{...options,getContext:options.getContext??(()=>({
    prompt:canvas?.dataset?.battlePrompt,mode:canvas?.dataset?.battleCommandMode,
    invalid:canvas?.dataset?.battlePreview==='invalid'
  })),restoreFocus:options.restoreFocus??(()=>canvas?.focus?.({preventScroll:true}))});
}
