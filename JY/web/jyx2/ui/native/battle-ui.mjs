// Native presentation-only turn HUD. The host supplies available commands,
// previews, resources, target/actor records and all actual gameplay operations.
import {createUiScreenStack} from '@egret/engine/ui';
import {palette as C,skin,metrics,displayFont,finishView,fitDecoration} from './theme.mjs';

const COPY={
  en:{
    healthShort:'HP',energyShort:'MP',stamina:'SP',poisoned:'Poison',ally:'Ally',enemy:'Enemy',selectTile:'Pick a lit tile',emptyHint:'No target. This action still costs resources.',commitHint:'Select {n} to confirm or cancel to choose again.',firstHit:'1st',
    commits:{magic:'Cast',move:'Go',medicine:'Heal',detox:'Cleanse',poison:'Poison',dart:'Use',status:'View'},
    preparing:'Preparing',round:'Round',otherSide:'Opponent turn',automatic:'Automatic turn',animating:'Action in progress',
    choose:'Choose a command',range:'Move up to {n} tiles',health:'Health',energy:'Energy',target:'Target',
    invalid:'Invalid selection',highlight:'Choose a highlighted location',empty:'No target in range',resources:'Stamina',
    first:'First action',used:'Use 1',have:'In stock',repeat:'Repeat {n} times',unknown:'—',ready:'Ready',
    up:'Cursor up',left:'Cursor left',down:'Cursor down',right:'Cursor right',
    previous:'Previous skill',next:'Next skill',move:'Move',skill:'Skill',confirm:'Confirm',items:'Items',support:'Support',
    inspect:'Inspect',rest:'Rest',auto:'Auto',more:'More',less:'Back to commands',lessShort:'Less',restart:'Restart',retreat:'Retreat',
    cancel:'Cancel',selected:'Selected',confirmRestart:'Restart this encounter?',confirmRetreat:'Confirm retreat?',
    promptDetail:'Confirm or return to the current encounter.',continue:'Continue',victory:'Victory',defeat:'Defeat',
    commandNames:{KeyM:'Choose movement',KeyI:'Choose skill',Enter:'Confirm preview',KeyB:'Items and supplies',
      KeyT:'Support actions',KeyV:'Inspect participant',KeyL:'Rest',Tab:'Automatic play',KeyR:'Restart encounter'},
    selection:{move:'Choose destination',magic:'Choose skill location',poison:'Choose effect target',detox:'Choose recovery target',
      medicine:'Choose recovery target',dart:'Choose item target',status:'Choose participant'},
    preview:{move:'Move',magic:'Skill',poison:'Effect preview',detox:'Recovery preview',
      medicine:'Recovery preview',dart:'Item target',status:'Inspect participant'},
    action:{attack:'Acting',move:'Moving',dead:'Down'}
  },
  zh:{
    healthShort:'生命',energyShort:'內力',stamina:'體',poisoned:'中毒',ally:'我方',enemy:'敵方',selectTile:'請選亮格',emptyHint:'此處無目標，仍會消耗資源。',commitHint:'點「{n}」執行，或取消後重新選擇。',firstHit:'首擊',
    commits:{magic:'出招',move:'前往',medicine:'醫療',detox:'解毒',poison:'用毒',dart:'施放',status:'察看'},
    preparing:'準備中',round:'第 {n} 輪',otherSide:'對方行動',automatic:'自動行動',animating:'行動演出',
    choose:'選擇指令',range:'可移動 {n} 格',health:'生命',energy:'內力',target:'目標',
    invalid:'此處不可選',highlight:'請選擇高亮位置',empty:'範圍內無目標',resources:'體力',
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
const directions=['KeyW','KeyA','KeyS','KeyD'];
const allCommands=[...directions,'KeyQ','KeyF','KeyM','KeyI','Enter','KeyB','KeyT','KeyV','KeyL','Tab','KeyR','Escape'];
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
  if(!fits(second))second=second.replaceAll(' · ',' ').replaceAll(' −','−');
  return [first,shorten(second,max)];
}
function currentTurn(state,selection,W){
  if(!state.turn)return W.preparing;
  const title=round(state.round??0,W)+' · ';
  if(state.turn.side!==0)return title+W.otherSide;
  if(state.auto)return title+W.automatic;
  if(!state.canAct)return title+W.animating;
  return title+(W.selection[selection]??(state.turn.moved?W.choose:insert(W.range,state.moveRange??0)));
}
function condition(role,W){
  return [Number.isFinite(role.physicalPower)&&W.stamina+' '+role.physicalPower,
    role.poison>0&&W.poisoned+' '+role.poison].filter(Boolean).join(' · ');
}
function targetReadout(state,actor,selection,preview,invalid,W){
  const base={visible:false,showMeter:false,title:'',detail:'',vitals:'',full:'',vitalRatio:0,tone:'active'};
  const target=state.target!==actor&&!state.target?.dead?state.target:undefined;
  if(!selection&&!target&&!invalid&&!preview)return base;
  if(invalid)return {...base,visible:true,title:W.invalid,detail:W.selectTile,tone:'warning'};
  if(preview){
    const targets=Array.isArray(preview.targets)?preview.targets:[],names=targets.map(role=>string(role.name)).filter(Boolean);
    const n=targets.length,one=n===1?targets[0]:undefined,moving=Array.isArray(preview.path);
    const detail=moving?preview.path.length+' / '+string(state.moveRange??0)+(W.language==='en'?' tiles':' 格'):
      n>1?n+(W.language==='en'?' targets · ':' 人 · ')+names.slice(0,2).join(' · ')+(n>2?'…':''):names[0]||W.empty;
    const costs=[];
    if(one&&Number.isFinite(one.hp))costs.push(meterText(W.healthShort,one.hp,one.maxHp));
    if(preview.type==='status'&&one)costs.push(condition(one,W));
    // The second strike may level up the skill. Only quote the supplied opening cost.
    const repeated=preview.strikes>1;
    if(preview.mp>0)costs.push((repeated?W.firstHit+' ':'')+W.energyShort+' −'+preview.mp);
    if(preview.stamina!==undefined)costs.push(W.stamina+' −'+preview.stamina*(preview.strikes??1));
    if(preview.stock!==undefined)costs.push(W.used+' · '+W.have+' '+preview.stock);
    return {...base,visible:true,title:(string(preview.name)||W.preview[preview.type]||W.choose)+(repeated?' ×'+preview.strikes:''),
      detail,vitals:costs.filter(Boolean).join(' · '),full:names.join(' · '),tone:moving||n?'ready':'warning',
      showMeter:Boolean(one?.maxHp),vitalRatio:ratio(one?.hp,one?.maxHp),empty:!moving&&!n};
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
  const enabled={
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
  const commit=target.empty?action+(W.language==='en'?'?':'？'):action;
  const captions={KeyW:'↑',KeyA:'←',KeyS:'↓',KeyD:'→',KeyQ:'‹',KeyF:'›',
    KeyM:W.move,KeyI:W.skill,Enter:commit,KeyB:W.items,KeyT:W.support,
    KeyV:W.inspect,KeyL:W.rest,Tab:W.auto,KeyR:W.restart,Escape:selection?W.cancel:W.retreat};
  const names={...W.commandNames,KeyW:W.up,KeyA:W.left,KeyS:W.down,KeyD:W.right,KeyQ:W.previous,KeyF:W.next,
    Escape:selection?W.cancel:W.retreat};
  const commands=Object.fromEntries(allCommands.map(code=>{
    const pressed=code==='Tab'?Boolean(state.auto):code==='KeyM'?selection==='move':code==='KeyI'?selection==='magic':false;
    return [code,{enabled:Boolean(enabled[code]),pressed,text:captions[code],label:names[code]??captions[code]}];
  }));
  return {
    phase:'active',selection:selection??'',commands,auto:Boolean(state.auto),canAct,
    metadata:{title:string(context.title),status:string(context.status),hint:string(context.hint)},
    guidance:preview&&!context.invalid?(target.empty?W.emptyHint:insert(W.commitHint,captions.Enter)):string(context.hint),
    actor:{name:string(actor.name)||W.unknown,turn:currentTurn(state,selection,W),condition:condition(actor,W),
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

const F='fill',B=metrics.target,COMPACT=56,SPACE=4;
const panel=(children,opts={})=>({type:'panel',width:F,height:F,children,...opts});
const row=(children,opts={})=>panel(children,{layout:'row',height:B,gap:SPACE,align:'stretch',...opts});
const col=(children,opts={})=>panel(children,{layout:'column',gap:SPACE,align:'stretch',...opts});
const text=(name,value,opts={})=>({type:'text',name,text:value,width:F,height:24,size:16,color:C.cream,align:'left',...opts});
const button=(name,value,opts={})=>({type:'button',name,text:value,width:F,height:B,color:C.jade,textColor:C.cream,fontFamily:displayFont,size:18,...opts});
const spacer=width=>({type:'space',width,height:1});
const caption=(name,value,opts={})=>text(name,value,{color:C.gold,fontFamily:displayFont,bold:true,size:19,...opts});
const card=(children,opts={})=>col(children,{color:C.night,alpha:.92,padding:9,gap:2,...opts});
const statColor={hp:0xd25b44,mp:0x63c2bb};
const margin=7,turnHeight=102;

function commandButton(code,W,opts={}){
  const buttons={KeyW:'↑',KeyA:'←',KeyS:'↓',KeyD:'→',KeyQ:'‹',KeyF:'›',KeyM:W.move,KeyI:W.skill,
    Enter:W.confirm,KeyB:W.items,KeyT:W.support,KeyV:W.inspect,KeyL:W.rest,KeyR:W.restart,Escape:W.retreat};
  return button(code,buttons[code],opts);
}
function actorCard(W,width,small){
  const meter=(key,label)=>row([
    text(key+'-text',label,{width:small?88:102,height:20,size:small?13:15,color:C.cream}),
    {type:'bar',name:key+'-bar',value:0,label,width:F,height:6,color:statColor[key]}
  ],{height:20,align:'center'});
  return card([
    row([caption('actor-name',W.unknown,{size:small?18:21}),
      text('actor-condition','',{width:small?56:74,height:22,size:14,align:'right',color:C.muted})],{height:24,align:'center'}),
    text('turn-state',W.preparing,{height:18,size:small?13:15,color:C.muted}),
    meter('hp',W.health),meter('mp',W.energy)
  ],{name:'actor-card',anchor:'top-left',x:margin,y:margin,width,height:turnHeight,padding:7});
}
function targetCard(W,width,small){
  return card([
    caption('target-name',W.target,{size:small?17:20}),
    text('target-detail','',{height:18,size:small?14:15}),
    text('target-vitals','',{height:16,size:small?13:14,color:C.cream}),
    text('target-vitals-secondary','',{height:16,size:small?13:14,color:C.muted}),
    {type:'bar',name:'target-bar',label:W.health,value:0,color:statColor.hp,width:F,height:6}
  ],{name:'target-card',label:W.target,anchor:'top-right',x:margin,y:margin,width,height:turnHeight,padding:7,visible:false});
}
function directionPad(W,upright,compact,narrow){
  const size=compact?COMPACT:B;
  const arrow=code=>commandButton(code,W,{width:compact&&upright?F:size,height:size,size:25,color:C.card});
  const controls=compact&&upright?[row(['KeyA','KeyW','KeyS','KeyD'].map(arrow),{height:size})]:
    narrow?[row([arrow('KeyW'),arrow('KeyD')]),row([arrow('KeyA'),arrow('KeyS')])]:[
      row([spacer(size),arrow('KeyW'),spacer(size)],{height:size}),
      row([arrow('KeyA'),arrow('KeyS'),arrow('KeyD')],{height:size})];
  return col(controls,{name:'battle-dpad',label:W.move,
    width:compact&&upright?'96%':narrow?2*size+SPACE:3*size+2*SPACE,height:controls.length*size+(controls.length-1)*SPACE,
    anchor:compact&&upright?'bottom':'bottom-left',x:compact&&upright?0:margin,
    y:upright?2*(size+SPACE)+margin:compact?size+SPACE+margin:margin});
}
function skillControls(W,upright,compact){
  const size=compact?COMPACT:B;
  const arrow=code=>commandButton(code,W,{size:26,width:size,height:size});
  const name=caption('skill-name',W.unknown,{align:'center',size:16});
  if(compact)return row([arrow('KeyQ'),name,arrow('KeyF')],{
    name:'skill-strip',label:W.skill,width:upright?'96%':'37%',height:size,align:'center',color:C.night,
    anchor:upright?'bottom':'bottom-left',x:upright?0:margin,y:(upright?3:1)*(COMPACT+SPACE)+margin,visible:false});
  return card([name,row([arrow('KeyQ'),arrow('KeyF')],{justify:'center'})],{
    name:'skill-strip',label:W.skill,width:upright?'46%':196,height:116,padding:5,gap:4,
    anchor:upright?'bottom-right':'bottom-left',x:upright?margin:3*B+2*SPACE+16,y:upright?2*(B+SPACE)+margin:margin});
}
function commandRails(W,upright,compact){
  const h=compact?COMPACT:B;
  const command=code=>commandButton(code,W,{size:compact?16:17,height:h,...(code==='Enter'?{color:C.red}:{})});
  const auto=panel([{type:'toggle',name:'Tab',text:W.auto,width:96,x:6,height:F,checked:false,size:15}],{
    name:'auto-background',label:W.auto,width:108,height:h,padding:0,color:C.deep,alpha:.96});
  const more=button('more',W.more,{color:C.card,size:16,height:h});
  if(compact){
    // Split the thumbs on wide screens. The gap between them must remain
    // transparent to tile picking, including during a movement preview.
    const controls=['KeyM','KeyI','KeyB'].map(command);
    const settings=[auto,more];
    if(upright)controls.push(command('Enter'));else settings.push(command('Enter'));
    return [
      row(controls,{name:'command-rail',label:W.choose,anchor:upright?'bottom':'bottom-left',
        x:upright?0:margin,y:margin,width:upright?'96%':'41%',height:h}),
      row(settings,{name:'settings-rail',anchor:upright?'bottom-left':'bottom-right',
        x:margin,y:upright?h+SPACE+margin:margin,width:upright?'61%':'43%',height:h})
    ];
  }
  return [col([
    row(['KeyM','KeyI','KeyB','KeyT','Enter'].map(command)),
    row([command('KeyV'),command('KeyL'),auto,more],{name:'settings-rail'})
  ],{name:'command-rail',label:W.choose,anchor:upright?'bottom':'bottom-right',x:upright?0:margin,y:margin,
    width:upright?'96%':464,height:B*2+SPACE})];
}
function extraRail(W,upright,compact){
  const h=compact?COMPACT:B;
  const controls=compact?['KeyT','KeyV','KeyL','KeyR','Escape']:['KeyR','Escape'];
  return row(controls.map(code=>commandButton(code,W,{size:compact?14:17,height:h,color:code==='Escape'?C.redDim:C.card})),
    {name:'extra-rail',label:W.more,visible:false,anchor:upright?'bottom':'bottom-right',x:upright?0:margin,
      y:compact&&!upright?COMPACT+SPACE+margin:2*(h+SPACE)+margin,width:upright?'96%':compact?'59%':464,height:h});
}
function contextCard(upright,compact){
  return card([
    caption('encounter-title','',{height:18,size:16,align:'center'}),
    text('encounter-status','',{height:15,size:13,align:'center'}),
    text('encounter-hint','',{height:15,size:13,color:C.muted,align:'center'}),
    text('encounter-hint-end','',{height:15,size:13,color:C.muted,align:'center'})
  ],{name:'encounter-context',anchor:upright?'top':compact?'top-right':'top',
    x:upright||!compact?0:margin,y:upright||compact?turnHeight+margin+4:margin,
    width:upright?'96%':compact?238:'31%',height:67,padding:2,gap:0,visible:false});
}
export function buildBattleHud(W=battleWords(),{compact=false}={}){
  const build=(upright,narrow=false)=>panel([
    actorCard(W,upright?'46%':compact?200:274,upright||compact),
    targetCard(W,upright?'46%':compact?238:274,upright||compact),contextCard(upright,compact),
    button('cancel-preview',W.cancel,{anchor:'bottom-right',x:margin,y:COMPACT+SPACE+margin,
      width:upright?'33%':106,height:COMPACT,color:C.card,size:16,visible:false}),
    directionPad(W,upright,compact,narrow&&!compact),skillControls(W,upright,compact),
    ...commandRails(W,upright,compact),extraRail(W,upright,compact),
    card([caption('compact-skill-name',W.unknown,{height:F,size:16,align:'center'})],
      {name:'compact-skill',anchor:upright?'bottom':'bottom-right',
        x:upright?0:117,y:upright?3*(COMPACT+SPACE)+margin:COMPACT+SPACE+margin,
        width:upright?'63%':128,height:upright?33:COMPACT,padding:3,visible:compact})
  ]);
  return {label:W.choose,area:'safe',skin,root:build(false),portrait:build(true,true),
    tablet:build(false),tabletPortrait:build(true)};
}
export function buildBattlePrompt(W=battleWords()){
  const build=(width,narrow=false)=>col([
    caption('prompt-title',W.confirmRestart,{height:44,size:narrow?20:24,color:C.ink,align:'center'}),
    text('prompt-detail',W.promptDetail,{height:34,size:narrow?13:15,color:C.ink,align:'center'}),
    row([button('confirm-back',W.cancel,{color:C.card}),button('confirm-accept',W.confirm,{color:C.red})],{gap:10})
  ],{name:'battle-paper',anchor:'center',width,height:212,padding:17,gap:9,color:C.paper,alpha:1});
  return {label:W.confirm,area:'safe',skin,modal:true,root:build(460),portrait:build('94%',true),tablet:build(490),tabletPortrait:build('88%')};
}

// Paint only at construction, including a size/variant rebuild. Each graphic
// belongs to its view, below the engine's native text, focus and touch parts.
function finishHud(view,description){
  finishView(view,description);
  for(const [name,edge] of [['actor-card',C.gold],['target-card',C.red],['encounter-context',C.line],['compact-skill',C.gold]]){
    fitDecoration(view,name,(g,w,h)=>{
      g.beginLinearGradientFill(0,0,w,h,[
        {offset:0,color:C.jadeActive,alpha:.22},{offset:1,color:C.deep,alpha:.22}
      ]).drawRoundRect(0,0,w,h,skin.radius*2).endFill();
      if(name==='actor-card'||name==='target-card'){
        g.beginFill(edge).drawRoundRect(0,9,3,21,2).endFill();
        for(const x of [w-25,w-18,w-11]){
          g.beginFill(edge,.84).moveTo(x-3,33).lineTo(x,30).lineTo(x+3,33).lineTo(x,36).endFill();
        }
        g.beginFill(C.line,.54).drawRect(9,33,w-18,1).endFill();
      }else{
        g.beginFill(edge,.66).drawRect(w*.32,0,w*.36,1).endFill();
      }
    });
  }
}
export function finishBattlePaper(view,description){
  finishView(view,description);
  fitDecoration(view,'battle-paper',paintPaper);
}
function paintPaper(g,w,h){
  g.beginLinearGradientFill(0,0,0,h,[
    {offset:0,color:0xfff7da,alpha:.6},{offset:1,color:0xd1ad71,alpha:.6}
  ]).drawRoundRect(0,0,w,h,skin.radius*2).endFill();
  const edge=8;
  g.lineStyle(1,C.line,.88).drawRect(edge,edge,w-2*edge,h-2*edge).lineStyle();
  for(const x of [0,w]){
    const side=x===0?1:-1;
    for(const y of [0,h]){
      const up=y===0?1:-1;
      g.lineStyle(1.2,C.ink,.74).moveTo(x+side*31,y+up*11).lineTo(x+side*16,y+up*11)
        .lineTo(x+side*16,y+up*16).lineTo(x+side*11,y+up*16).lineTo(x+side*11,y+up*31).lineStyle();
    }
    // Layered dry-brush ridgelines stay outside the high-contrast text column.
    const ridge=[0,.18,.31,.37,.42,.58,.72,.85,1];
    for(const [i,heights] of [[0,[.27,.35,.31,.33,.27,.3,.22,.18,.13]],
      [1,[.31,.22,.24,.2,.19,.12,.13,.08,.04]],[2,[.17,.21,.19,.14,.13,.13,.08,.06,.02]]]){
      g.beginFill(C.paleInk,.07+i*.035).moveTo(x+side*edge,h-edge);
      ridge.forEach((t,j)=>g.lineTo(x+side*(edge+w*.31*t),h-edge-h*heights[j]));
      g.lineTo(x+side*(edge+w*.31),h-edge).endFill();
    }
  }
  if(h<230&&w<420)return;
  g.beginFill(C.red,.77).drawCircle(w*.14,42,12).endFill();
  g.beginFill(C.paper,.8).drawRect(w*.14-18,45,23,1.5).drawRect(w*.14-8,49,29,1.5).endFill();
  for(const [x,y,r] of [[w*.78,49,9],[w*.84,38,6],[w*.87,46,4]]){
    g.lineStyle(1.2,C.ink,.74).moveTo(x-r,y-2).lineTo(x,y+2).lineTo(x+r,y-4).lineStyle();
  }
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

const toneColor=tone=>tone==='warning'?0xef9d83:tone==='ready'?C.gold:C.muted;
export function createBattleControls(game,{
  signal,getState=()=>undefined,getModel=()=>undefined,getPreview=()=>undefined,getContext=()=>({}),press,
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
  // Dim the complete native button, including the texture, key cap and
  // ornament. A disabled fill alone is hard to distinguish on the snow map.
  function showAvailability(view){
    if(!view?.get||model.phase!=='active')return;
    const live=uiEligible();
    for(const code of allCommands)view.get(code).alpha=live&&model.commands[code].enabled?1:.52;
  }
  const refresh=()=>{hud?.refresh();showAvailability(hud);confirm?.refresh();game.invalidate?.()};
  function emit(code){
    if(disposed||isMenuActive())return false;
    if(model.phase==='active'){
      if(!model.commands[code]?.enabled)return false;
      if(moreOpen){moreOpen=false;lastInputs=null}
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
    function targetTitle(){
      const raw=target().title??'',limit=upright()?8:12;
      const repeat=raw.match(/ ×[0-9]+$/u)?.[0];
      if(!repeat||shorten(raw,limit)===raw)return shorten(raw,limit);
      return shorten(raw.slice(0,-repeat.length),limit-3)+repeat;
    }
    const guide=()=>splitGuidance(model.guidance,upright()?20:compact?16.5:18);
    const bind={
      'actor-name':{text:()=>shorten(actor().name,upright()?4:compact?6:8),label:()=>actor().name??''},
      'actor-condition':{text:()=>actor().stamina??'',label:()=>actor().condition??''},
      'cancel-preview':{visible:()=>compact&&Boolean(model.selection)&&!moreOpen,
        disabled:()=>!uiEligible(),tap:()=>emit('Escape'),text:()=>words().cancel},
      'actor-card':{label:()=>[actor().name,actor().turn,actor().hpText,actor().mpText,actor().condition,model.metadata?.title,model.metadata?.status,model.guidance].filter(Boolean).join(' · ')},
      'encounter-context':{visible:()=>Boolean(model.metadata?.title||model.metadata?.status||model.metadata?.hint)&&!(compact&&moreOpen)},
      'encounter-title':{text:()=>shorten(model.metadata?.title,upright()?17:14),label:()=>model.metadata?.title??''},
      'encounter-status':{text:()=>shorten(model.metadata?.status?.replace('Remaining enemies','Enemies'),upright()?21:17),label:()=>model.metadata?.status??''},
      'encounter-hint':{text:()=>guide()[0],label:()=>model.guidance??''},
      'encounter-hint-end':{text:()=>guide()[1]},
      'turn-state':{text:turnLabel,
        label:()=>actor().turn??'',color:()=>toneColor(actor().poison?'warning':actor().tone)},
      'hp-text':{text:()=>actor().hpCompact??''},'mp-text':{text:()=>actor().mpCompact??''},
      'hp-bar':{value:()=>actor().hpRatio??0,label:()=>actor().hpText??W.health},
      'mp-bar':{value:()=>actor().mpRatio??0,label:()=>actor().mpText??W.energy},
      'target-card':{visible:()=>Boolean(target().visible),label:()=>[target().title,target().detail,target().vitals,target().full].filter(Boolean).join(' · ')},
      'target-name':{text:targetTitle,label:()=>target().title??''},
      'target-detail':{text:()=>shorten(target().detail,upright()?10:compact?16:17),label:()=>target().detail??'',color:()=>toneColor(target().tone)},
      'target-vitals':{text:()=>readoutLines(target().vitals,upright()?10:compact?14:17)[0],label:()=>target().vitals??''},
      'target-vitals-secondary':{text:()=>readoutLines(target().vitals,upright()?10:compact?14:17)[1]},
      'target-bar':{visible:()=>Boolean(target().showMeter),value:()=>target().vitalRatio??0,label:()=>target().vitals??W.health},
      'skill-name':{text:()=>shorten(model.skill,upright()?9:compact?6:11),label:()=>model.skill??''},
      'compact-skill':{visible:()=>compact&&!moreOpen},
      'compact-skill-name':{text:()=>shorten(model.skill,upright()?11:7),label:()=>model.skill??''},
      'extra-rail':{visible:()=>moreOpen},'battle-dpad':{visible:()=>!moreOpen||(!upright()&&!compact)},
      'skill-strip':{visible:()=>compact?moreOpen:!moreOpen||!upright()},
      more:{text:()=>moreOpen?words().lessShort:words().more,label:()=>moreOpen?words().less:words().more,
        disabled:()=>!uiEligible(),tap:()=>{moreOpen=!moreOpen;refresh()}}
    };
    for(const code of allCommands){
      bind[code]={
        text:()=>select(code)?.text??'',label:()=>[select(code)?.label,select(code)?.pressed&&code!=='Tab'?words().selected:''].filter(Boolean).join(' · '),
        disabled:()=>!uiEligible()||!select(code)?.enabled,tap:()=>emit(code)
      };
      if(code==='Tab')bind[code].checked=()=>Boolean(model.auto);
      else bind[code].color=()=>!uiEligible()||!select(code)?.enabled?C.disabled:
        select(code)?.pressed?C.jadeActive:code==='Enter'?(target().empty?C.redDim:C.red):code==='Escape'?C.redDim:code==='KeyR'?C.card:C.jade;
    }
    const description=buildBattleHud(W,{compact});
    hud=game.show(description,{state:()=>model,bind,gamepad:false,built:view=>{finishHud(view,description);showAvailability(view)}});
  }
  function update(){
    if(disposed)return;
    const state=getState();
    if(!state&&model.phase==='hidden')return;
    const context=getContext()??{},W=words();
    const available=state?.canAct&&!state?.auto?getModel()?.listActions?.()??[]:[];
    const preview=getPreview(),actor=state?.turn??state?.controlled??state?.player,target=state?.target;
    // Observe public values, including in-place HP changes, without rebuilding and
    // serializing every command for a tick that only changed animation time.
    const fields=[W,Boolean(state),Boolean(preview),isMenuActive(),context.prompt,context.invalid,context.mode,context.title,context.status,context.hint,
      state?.result,state?.pendingResult,state?.round,state?.canAct,state?.auto,state?.moveRange,state?.selection?.type,state?.selection?.cells?.length,
      state?.activeMagicName,state?.turn,actor?.side,actor?.name,actor?.hp,actor?.maxHp,actor?.mp,actor?.maxMp,
      actor?.physicalPower,actor?.poison,actor?.moved,actor?.learnedMagics?.length,target,target?.name,target?.side,target?.dead,
      target?.action,target?.hp,target?.maxHp,target?.mp,target?.maxMp,target?.poison,target?.physicalPower,
      preview?.type,preview?.name,preview?.path?.length,preview?.mp,preview?.stamina,preview?.stock,preview?.strikes,
      available.length,...available];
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
    return Boolean(hud&&['actor-card','target-card','encounter-context','battle-dpad','skill-strip',
      'command-rail','settings-rail','extra-rail','compact-skill','cancel-preview'].some(name=>{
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
