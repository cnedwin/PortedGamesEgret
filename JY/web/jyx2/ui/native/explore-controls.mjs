// Native travel controls. The application remains the sole owner of movement,
// commands, interaction outcomes and the currently active gameplay state.
import { createActionControl } from '@egret/engine/ui';
import { palette as C,skin,displayFont,drawIcon,layerBehind,finishView } from './theme.mjs';

const DIRECTIONS=Object.freeze({up:'ArrowUp',left:'ArrowLeft',right:'ArrowRight',down:'ArrowDown'});
const COPY={en:{up:'Move up',down:'Move down',left:'Move left',right:'Move right',talk:'Talk',continue:'Continue',
  bag:'Bag',menu:'Menu',exit:'Go to exit',history:'Review dialogue',skip:'Skip read dialogue',title:'Travel controls'},
zh:{up:'向上移動',down:'向下移動',left:'向左移動',right:'向右移動',talk:'對話',continue:'繼續',
  bag:'行囊',menu:'選單',exit:'前往出口',history:'對話回看',skip:'跳過已讀',title:'探索操作'}};
const F='fill';
const panel=(children,extra={})=>({type:'panel',width:F,height:F,children,...extra});
const col=(children,extra={})=>panel(children,{layout:'column',gap:5,...extra});

export function exploreControlDescription(L=COPY.zh){
  function layout(upright,tablet){
    const target=tablet?56:52;
    const row=(children,extra={})=>panel(children,{layout:'row',height:target,gap:0,...extra});
    const action=(name,text,extra={})=>({type:'button',name,text,width:F,height:target,color:C.deep,fontFamily:displayFont,textColor:C.cream,size:15,...extra});
    const spacer=()=>({type:'space',width:F,height:target});
    // Each direction keeps a full rectangular native hit target. Only the
    // compass rose and four chevrons are painted over the landscape.
    const direction=word=>panel([],{name:'explore-move-'+word,role:'button',label:L[word]});
    const dpad=col([
      row([spacer(),direction('up'),spacer()]),
      row([direction('left'),spacer(),direction('right')]),
      row([spacer(),direction('down'),spacer()])
    ],{name:'explore-dpad',anchor:'bottom-left',x:10,y:10,width:3*target,height:3*target,gap:0});
    const medallion=(key,d,extra={})=>panel([
      {type:'text',name:'explore-'+key+'-caption',text:L[key],width:F,height:key==='talk'?24:21,
       size:key==='talk'?16:14,anchor:'bottom',y:key==='talk'?12:7,align:'center',color:C.cream,
       fontFamily:displayFont,semantic:false}
    ],{name:'explore-'+key,role:'button',label:L[key],width:d,height:d,...extra});
    const operations=panel([
      row([action('explore-history',L.history,{size:12}),action('explore-skip',L.skip,{size:12})],{name:'explore-reading',anchor:'bottom',y:92,gap:4}),
      row([action('explore-exit',L.exit,{color:C.jade})],{name:'explore-exit-row',anchor:'bottom',y:158}),
      medallion('talk',86,{anchor:'bottom-right'}),
      panel([medallion('bag',66,{anchor:'bottom-left',y:3}),
        medallion('menu',66,{anchor:'top-right',x:9})],{name:'explore-bag-menu',anchor:'bottom',height:155})
    ],{name:'explore-actions',anchor:'bottom-right',x:11,y:11,width:158,height:158+target});
    return panel([dpad,operations]);
  }
  return {label:L.title,area:'safe',skin,root:layout(false,false),portrait:layout(true,false),
    tablet:layout(false,true),tabletPortrait:layout(true,true)};
}

function travelArt(view) {
  const dpad=view.get('explore-dpad'),r=view.rect('explore-dpad').width/2;
  const rose=layerBehind(dpad).graphics;
  rose.beginFill(C.night,.63).drawCircle(r,r,r-2).endFill()
    .lineStyle(1,C.gold,.75).drawCircle(r,r,r-2).lineStyle()
    .lineStyle(.8,C.gold,.42).drawCircle(r,r,r-7).drawCircle(r,r,r*.42).lineStyle();
  for(let i=0;i<24;i++) {
    if(i%6===0)continue;
    const a=i*Math.PI/12,at=d=>[r+d*Math.cos(a),r+d*Math.sin(a)];
    rose.lineStyle(i%3===0?1.6:.9,C.gold,.74).moveTo(...at(r-7))
      .lineTo(...at(r-(i%3===0?15:10))).lineStyle();
  }
  drawIcon(rose,'compass',r,r,32,C.gold,1.35);
  for (const [key,icon] of [['talk','message-circle-more'],['bag','backpack'],['menu','scroll-text']]){
    const name='explore-'+key, main=key==='talk', g=layerBehind(view.get(name)).graphics;
    const c=view.rect(name).width/2;
    g.beginFill(C.night,.45).drawCircle(c,c+2,c).endFill()
      .beginLinearGradientFill(0,0,0,2*c,[
        {offset:0,color:main?0xc65a37:0x345255,alpha:.96},
        {offset:1,color:main?0x7b241b:0x101c21,alpha:.96}
      ]).drawCircle(c,c,c-1).endFill()
      .lineStyle(1.4,C.gold,.93).drawCircle(c,c,c-1.2).lineStyle()
      .lineStyle(.8,C.gold,.55).drawCircle(c,c,c-4.6).lineStyle();
    drawIcon(g,icon,c,c-(main?11:9),main?29:23,main?C.cream:C.gold,1.65);
  }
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

export function createExploreControls({game,signal=game?.scope.signal,language=()=> 'zh',readState,
  onMoveDown,onMoveUp,onCommand,onExit,onHistory,onSkipRead}={}){
  if(!game?.show||typeof readState!=='function'||typeof onCommand!=='function')throw new TypeError('Explore controls need native game and callbacks');
  const ownership=createMoveOwnership({onDown:onMoveDown,onUp:onMoveUp});
  let disposed=false,view,controls=[],lastEnabled,activeLanguage=language();
  const L=()=>COPY[language()==='en'?'en':'zh'];
  const state=()=>readState()??{};
  const shown=()=>!disposed&&state().visible!==false;
  const moving=()=>shown()&&Boolean(state().canMove)&&state().showMovement!==false;
  const actions=()=>shown()&&state().showActions!==false;
  const commandsAllowed=()=>actions()&&state().commandsEnabled!==false;
  const optional=key=>()=>actions()&&Boolean(state()[key]);
  const readingTools=()=>optional('showHistory')()||optional('showSkipRead')();
  function clearHeld(reason='cancel'){
    ownership.clear(reason);
    for(const c of controls)c.setEnabled(false);
    lastEnabled=false;
  }
  function retireControls(){
    clearHeld('layout');
    for(const c of controls)c.dispose();
    controls=[];
  }
  function sync(){
    if(disposed)return;
    const enabled=moving();
    if(enabled!==lastEnabled){
      if(!enabled)ownership.clear('covered');
      for(const c of controls)c.setEnabled(enabled);
      lastEnabled=enabled;
    }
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
    travelArt(v);
    const input=game.browser.pointer;
    if(input){
      for(const [word,code] of Object.entries(DIRECTIONS)){
        const name='explore-move-'+word,target=v.get(name),c=v.rect(name).width/2;
        const glow=layerBehind(target);
        glow.graphics.beginFill(C.gold,.4).drawCircle(c,c,c-5).endFill();
        glow.visible=false;
        drawIcon(layerBehind(target).graphics,'chevron-'+word,c,c,31,C.cream,2.25);
        const control=createActionControl({input,target,
          onPressChange(pressed){
            if(pressed){if(moving())ownership.press(code,'pointer');}
            else ownership.release(code);
            glow.visible=ownership.held===code;
            if(!disposed)game.invalidate();
          }});
        controls.push(control);
      }
    }
    lastEnabled=undefined;sync();
  }
  const directionBindings=Object.fromEntries(Object.entries(DIRECTIONS).map(([word,code])=>['explore-move-'+word,{
    label:()=>L()[word],disabled:()=>!moving(),
    tap:(_,activation)=>{
      if(!moving())return;
      // Pointer ownership is the action control's press/release above. Named
      // semantic and keyboard activation executes the same one-step command.
      if(activation?.source==='semantic'||activation?.source==='keyboard'||activation?.source==='gamepad'||!game.browser.pointer)
        ownership.pulse(code,activation?.source??'semantic');
      refresh();
    }}]));
  function buildView(){
    const description=exploreControlDescription(L());
    return game.show(description,{built:v=>built(v,description),bind:{...directionBindings,
    'explore-dpad':{visible:moving},'explore-actions':{visible:actions},
    'explore-reading':{visible:readingTools},'explore-bag-menu':{visible:()=>!readingTools()},
    'explore-history':{visible:optional('showHistory'),text:()=>L().history,label:()=>L().history,
      disabled:()=>!onHistory||!optional('showHistory')(),tap:()=>run(onHistory)},
    'explore-skip':{visible:optional('showSkipRead'),text:()=>L().skip,label:()=>L().skip,
      disabled:()=>!onSkipRead||!optional('showSkipRead')(),tap:()=>run(onSkipRead)},
    'explore-exit-row':{visible:optional('showExit')},'explore-exit':{text:()=>L().exit,label:()=>L().exit,
      disabled:()=>!onExit||!optional('showExit')(),tap:()=>run(onExit)},
    'explore-talk-caption':{text:()=>state().reading?L().continue:L().talk},
    'explore-talk':{label:()=>state().reading?L().continue:L().talk,
      disabled:()=>!commandsAllowed()||state().canInteract===false,tap:()=>run(onCommand,'Enter')},
    'explore-bag-caption':{text:()=>L().bag},
    'explore-bag':{label:()=>L().bag,disabled:()=>!commandsAllowed()||state().reading,
      tap:()=>run(onCommand,'KeyB')},
    'explore-menu-caption':{text:()=>L().menu},
    'explore-menu':{label:()=>L().menu,disabled:()=>!commandsAllowed()||state().reading,
      tap:()=>run(onCommand,'Escape')}
  }});}
  view=buildView();
  function dispose(){
    if(disposed)return;disposed=true;signal?.removeEventListener('abort',dispose);
    retireControls();view.close();
  }
  signal?.addEventListener('abort',dispose,{once:true});
  if(signal?.aborted)dispose();
  return {refresh,sync,clearHeld,dispose,get held(){return ownership.held},get view(){return view}};
}
