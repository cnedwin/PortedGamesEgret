// Native travel controls. The application remains the sole owner of movement,
// commands, interaction outcomes and the currently active gameplay state.
import { skin,displayFont,drawIcon,layerBehind,finishView } from './theme.mjs';

import {lozenge,lacquer} from './inkwork.mjs';

const ink=0x091115, ivory=0xfff6e4, gold=0xe3c797;

const DIRECTIONS=Object.freeze({up:'ArrowUp',left:'ArrowLeft',right:'ArrowRight',down:'ArrowDown'});
const COPY={en:{up:'Move up',down:'Move down',left:'Move left',right:'Move right',talk:'Talk',nearby:'Nearby',continue:'Continue',
  bag:'Bag',menu:'Menu',exit:'Go to exit',history:'Review dialogue',skip:'Skip read dialogue',
  historyShort:'Review',skipShort:'Skip read',title:'Travel controls'},
zh:{up:'向上移動',down:'向下移動',left:'向左移動',right:'向右移動',talk:'對話',nearby:'附近',continue:'繼續',
  bag:'行囊',menu:'選單',exit:'前往出口',history:'對話回看',skip:'跳過已讀',title:'探索操作'}};
const F='fill';
const panel=(children,extra={})=>({type:'panel',width:F,height:F,children,...extra});
// A touch must not move persistent keyboard focus away from the map. Keep
// one semantic button and let its visual surface handle direct touches.
const touchSurface=key=>panel([],{name:'touch-explore-'+key,semantic:false});
export function exploreControlDescription(L=COPY.zh){
  function layout(tablet){
    const target=tablet?56:52;
    const row=(children,extra={})=>panel(children,{layout:'row',height:target,gap:0,...extra});
    const spacer=()=>({type:'space',width:F,height:target});
    // Keep four named targets for discrete input. The smaller central catch
    // surface admits a thumb starting at rest without masking the map corners.
    const direction=word=>panel([touchSurface('move-'+word)],{name:'explore-move-'+word,role:'button',label:L[word]});
    const dpad=panel([
      panel([],{name:'explore-stick',anchor:'center',width:target*2,height:target*2,semantic:false}),
      panel([
        row([spacer(),direction('up'),spacer()]),
        row([direction('left'),spacer(),direction('right')]),
        row([spacer(),direction('down'),spacer()])
      ],{layout:'column',gap:0})
    ],{name:'explore-dpad',anchor:'bottom-left',x:10,y:10,width:3*target,height:3*target});
    const command=(key,d,extra={})=>panel([
      {type:'text',name:'explore-'+key+'-caption',text:L[key+'Short']??L[key],width:F,height:21,
       size:key==='talk'?16:14,anchor:'bottom',y:key==='talk'?9:1,align:'center',color:ivory,
       fontFamily:displayFont,semantic:false},
      touchSurface(key)
    ],{name:'explore-'+key,role:'button',label:L[key],width:d,height:d,...extra});
    const operations=panel([
      row([command('history',F,{height:target}),command('skip',F,{height:target})],
        {name:'explore-reading',anchor:'bottom',y:84,gap:4}),
      row([panel([
        {type:'text',name:'explore-exit-caption',text:L.exit,width:104,height:24,
         size:16,align:'center',anchor:'right',x:4,color:ivory,fontFamily:displayFont,semantic:false},
        touchSurface('exit')
      ],{name:'explore-exit',role:'button',label:L.exit})],
      {name:'explore-exit-row',anchor:'bottom',y:143}),
      command('talk',76,{anchor:'bottom-right'}),
      panel([command('bag',60,{anchor:'bottom-left',y:4}),
        command('menu',60,{anchor:'top-right',x:8})],{name:'explore-bag-menu',anchor:'bottom',height:140})
    ],{name:'explore-actions',anchor:'bottom-right',x:14,y:14,width:144,height:143+target});
    return panel([dpad,operations]);
  }
  return {label:L.title,area:'safe',skin,root:layout(false),portrait:layout(false),
    tablet:layout(true),tabletPortrait:layout(true)};
}

function halo(g,x,y,r,alpha){
  g.beginRadialGradientFill(x,y,r,[
    {offset:0,color:ink,alpha},{offset:.54,color:ink,alpha:alpha*.75},{offset:1,color:ink,alpha:0}
  ]).drawCircle(x,y,r).endFill();
}
// A folded cloth purse tied with two loose cords.
function drawPouch(g,x,y){
  g.lineStyle(1.6,gold).moveTo(x-4,y-5).lineTo(x-7,y-10).curveTo(x-4,y-11,x,y-9)
    .curveTo(x+4,y-11,x+7,y-10).lineTo(x+4,y-5)
    .cubicCurveTo(x+15,y+5,x+10,y+10,x,y+10).cubicCurveTo(x-10,y+10,x-15,y+5,x-4,y-5)
    .lineTo(x+4,y-5).curveTo(x+10,y-5,x+12,y-2).lineStyle();
  g.lineStyle(1.2,ivory,.86).moveTo(x-2,y-3).lineTo(x-5,y+2)
    .moveTo(x+1,y-3).lineTo(x+2,y).lineStyle();
}
function travelArt(view,world) {
  const dpad=view.get('explore-dpad'),c=view.rect('explore-dpad').width/2;
  const base=layerBehind(dpad).graphics;
  halo(base,c,c,c*.98,.66);
  base.beginFill(ink,.2).drawCircle(c,c,c*.8).endFill();
  base.lineStyle(1,gold,.59).drawCircle(c,c,c*.74).lineStyle()
    .lineStyle(1,ivory,.34).drawCircle(c,c,c*.58).lineStyle();
  for(const dx of [-1,1])for(const dy of [-1,1])lozenge(base,c+dx*c*.52,c+dy*c*.52,3.2,gold,.87);
  const thumb=layerBehind(view.get('explore-stick'));
  const center=view.rect('explore-stick').width/2;
  const g=thumb.graphics;
  halo(g,center,center,29,.5);
  g.beginLinearGradientFill(0,center-20,0,center+20,[
    {offset:0,color:ivory,alpha:.78},{offset:1,color:gold,alpha:.32}
  ]).drawCircle(center,center,18).endFill()
    .lineStyle(1,ivory,.8).drawCircle(center,center,18).lineStyle();
  const marks=new Map();
  for(const [key,code] of Object.entries(DIRECTIONS)){
    const node=layerBehind(view.get('explore-move-'+key));
    const mid=c/3;
    drawIcon(node.graphics,'chevron-'+key,mid,mid,21,ivory,2.2);
    marks.set(code,node);
  }
  for(const [key,icon] of [['talk',world?'compass':'message-circle-more'],['bag','backpack'],['menu','scroll-text'],
    ['history','history'],['skip','skip-forward']]){
    const name='explore-'+key, main=key==='talk', g=layerBehind(view.get(name)).graphics;
    const {width,height}=view.rect(name),x=width/2,y=height/2;
    halo(g,x,y+2,y+12,.83);
    if(main){
      g.beginLinearGradientFill(0,1,0,height,[
        {offset:0,color:0xab5031,alpha:.93},{offset:1,color:0x501812,alpha:.94}
      ]).drawCircle(x,y,y-4).endFill()
        .lineStyle(1.15,gold,.8).drawCircle(x,y,y-4).lineStyle()
        .lineStyle(.8,gold,.66).drawCircle(x,y,y-7).lineStyle();
      lozenge(g,x,6,3,gold);
    }else if(key==='bag'||key==='menu'){
      g.beginLinearGradientFill(0,0,0,height,[
        {offset:0,color:0x344747,alpha:.86},{offset:1,color:ink,alpha:.93}
      ]).drawCircle(x,y,y-1).endFill().lineStyle(.95,gold,.66).drawCircle(x,y,y-2).lineStyle();
    }
    if(key==='bag')drawPouch(g,x,y-8);
    else drawIcon(g,icon,x,y-8,main?27:24,main?ivory:gold,1.65);
  }
  const exit=layerBehind(view.get('explore-exit')).graphics;
  const {width:w,height:h}=view.rect('explore-exit');
  exit.beginRadialGradientFill(w/2,h/2,w*.61,[
    {offset:0,color:ink,alpha:.91},{offset:.61,color:ink,alpha:.72},{offset:1,color:ink,alpha:0}
  ],h*.56).drawEllipse(-w*.11,-h*.06,w*1.22,h*1.12).endFill();
  lacquer(exit,w,h,{alpha:.56});
  drawIcon(exit,'door-open',24,h/2,22,gold,1.7);
  return (x,y,code)=>{
    thumb.x=x;thumb.y=y;
    for(const [direction,node] of marks)node.alpha=direction===code?1:code ? .32 : .73;
  };
}
// A directional contact owns exactly one legacy cardinal movement until its
// terminal event. Other independent fingers still reach actions, but a second
// direction cannot steal or prematurely release the first one.
export function createMoveOwnership({onDown,onUp}={}){
  if(typeof onDown!=='function'||typeof onUp!=='function')throw new TypeError('Movement callbacks required');
  let held;
  function press(code,source='pointer'){
    if(held!==undefined)return false;
    held=code;onDown(code,source);return true;
  }
  function release(code,reason='release'){
    if(held!==code)return false;
    held=undefined;onUp(code,reason);return true;
  }
  return {press,release,pulse(code,source){if(!press(code,source))return false;release(code);return true;},
    clear(reason='cancel'){return held!==undefined&&release(held,reason)},get held(){return held;}};
}

// One touch owns the stick until its actual terminal event. A small rest
// zone lets the thumb stop without lifting. A diagonal keeps the previous
// cardinal until the next axis clearly wins, avoiding rapid corner flips.
export function createTravelStick({ownership,paint}){
  let owner;
  function clear(reason){
    if(owner===undefined)return;
    owner=undefined;
    ownership.clear(reason);
    paint(0,0);
  }
  function sample(kind,session,x,y){
    if(kind==='begin'&&owner===undefined)owner=session;
    if(owner===undefined||owner!==session)return;
    if(kind!=='begin'&&kind!=='move'){clear(kind==='end'?'release':kind);return;}
    const d=Math.hypot(x,y),held=ownership.held;
    let next;
    if(d>(held?11:15)){
      const horizontal=x<0?'ArrowLeft':'ArrowRight',vertical=y<0?'ArrowUp':'ArrowDown';
      const difference=Math.abs(x)-Math.abs(y);
      const stable=held===horizontal||held===vertical;
      next=stable&&Math.abs(difference)<d*.15 ? held : difference>0?horizontal:vertical;
    }
    if(next!==held){
      ownership.clear(next?'turn':'rest');
      if(next&&owner===session)ownership.press(next,'pointer');
    }
    const scale=next?Math.min(1,27/d):0;
    if(owner===session)paint(x*scale,y*scale,next);
  }
  return {sample,clear};
}

export function createExploreControls({game,signal=game?.scope.signal,language=()=> 'zh',readState,
  onMoveDown,onMoveUp,onCommand,onExit,onHistory,onSkipRead}={}){
  if(!game?.show||typeof readState!=='function'||typeof onCommand!=='function')throw new TypeError('Explore controls need native game and callbacks');
  const ownership=createMoveOwnership({onDown:onMoveDown,onUp:onMoveUp});
  let disposed=false,view,stick,detach,activeLanguage=language();
  const L=()=>COPY[language()==='en'?'en':'zh'];
  const state=()=>readState()??{};
  const shown=()=>!disposed&&state().visible!==false;
  const moving=()=>shown()&&Boolean(state().canMove)&&state().showMovement!==false;
  const actions=()=>shown()&&state().showActions!==false;
  const commandsAllowed=()=>actions()&&state().commandsEnabled!==false;
  const optional=key=>()=>actions()&&Boolean(state()[key]);
  const readingTools=()=>optional('showHistory')()||optional('showSkipRead')();
  function clearHeld(reason='cancel'){
    stick?.clear(reason);
    ownership.clear(reason);
  }
  function retireControls(){
    detach?.();
    detach=undefined;
    clearHeld('layout');
    stick=undefined;
  }
  function sync(){
    if(!disposed&&!moving())clearHeld('covered');
  }
  function refresh(){
    if(disposed)return;
    if(activeLanguage!==language()){
      activeLanguage=language();retireControls();view?.close();view=buildView();
    }
    sync();view?.refresh();game.invalidate();
  }
  function run(callback,...args){
    if(disposed)return;
    callback?.(...args);
    // An action can synchronously enter a modal or change scenes. Clear held
    // motion before the next pointer callback, rather than leaving latent input.
    if(!disposed)refresh();
  }
  function built(v,description){
    retireControls();
    finishView(v,description);
    const paintStick=travelArt(v,state().world),pad=v.get('explore-dpad'),center=v.rect('explore-dpad').width/2;
    paintStick(0,0);
    stick=createTravelStick({ownership,paint(x,y,held){
      if(disposed||pad.isDisposed)return;
      paintStick(x,y,held);
      game.invalidate();
    }});
    detach=game.browser.pointer?.observe(({kind,contact,target})=>{
      if(!moving()){clearHeld('covered');return;}
      if(kind==='begin'){
        if(contact.session.pointerType==='mouse'&&!(contact.buttons&1))return;
        let node=target;
        while(node&&node!==pad)node=node.parent;
        if(!node)return;
      }
      const p=pad.globalToLocal(contact.globalX,contact.globalY);
      stick.sample(kind,contact.session,p.x-center,p.y-center);
    });
  }
  const directionBindings=Object.fromEntries(Object.entries(DIRECTIONS).map(([word,code])=>['explore-move-'+word,{
    label:()=>L()[word],disabled:()=>!moving(),
    tap:(_,activation)=>{
      if(!moving())return;
      // The stick already owns the pointer stream. Named
      // semantic and keyboard activation executes the same one-step command.
      if(activation?.source==='semantic'||activation?.source==='keyboard'||activation?.source==='gamepad'||!game.browser.pointer)
        ownership.pulse(code,activation?.source??'semantic');
      refresh();
    }}]));
  const actionName=()=>state().reading?L().continue:state().world?L().nearby:L().talk;
  function buildView(){
    const description=exploreControlDescription(L());
    const bind={...directionBindings,
    'explore-dpad':{visible:moving},'explore-stick':{pointerOnly:true,tap(){}},'explore-actions':{visible:actions},
    'explore-reading':{visible:readingTools},'explore-bag-menu':{visible:()=>!readingTools()},
    'explore-history':{visible:optional('showHistory'),label:()=>L().history,
      disabled:()=>!onHistory||!optional('showHistory')(),tap:()=>run(onHistory)},
    'explore-skip':{visible:optional('showSkipRead'),label:()=>L().skip,
      disabled:()=>!onSkipRead||!optional('showSkipRead')(),tap:()=>run(onSkipRead)},
    'explore-exit-row':{visible:optional('showExit')},'explore-exit':{label:()=>L().exit,
      disabled:()=>!onExit||!optional('showExit')(),tap:()=>run(onExit)},
    'explore-talk-caption':{text:actionName},
    'explore-talk':{label:actionName,
      disabled:()=>!commandsAllowed()||state().canInteract===false,tap:()=>run(onCommand,'Enter')},
    'explore-bag-caption':{text:()=>L().bag},
    'explore-bag':{label:()=>L().bag,disabled:()=>!commandsAllowed()||state().reading,
      tap:()=>run(onCommand,'KeyB')},
    'explore-menu-caption':{text:()=>L().menu},
    'explore-menu':{label:()=>L().menu,disabled:()=>!commandsAllowed()||state().reading,
      tap:()=>run(onCommand,'Escape')}
    };
    for(const [name,control] of Object.entries(bind)){
      if(!control.tap||control.pointerOnly)continue;
      bind['touch-'+name]={pointerOnly:true,disabled:control.disabled,tap:control.tap};
      bind[name]={...control,tapTargetOnly:true};
    }
    return game.show(description,{built:v=>built(v,description),bind});
  }
  view=buildView();
  function dispose(){
    if(disposed)return;disposed=true;signal?.removeEventListener('abort',dispose);
    retireControls();view.close();
  }
  signal?.addEventListener('abort',dispose,{once:true});
  if(signal?.aborted)dispose();
  return {refresh,sync,clearHeld,dispose,get held(){return ownership.held},get view(){return view}};
}
