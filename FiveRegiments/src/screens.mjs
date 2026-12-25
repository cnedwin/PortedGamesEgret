// Imperial Arena' native Play menus. The simulator and the game's public screen
// callbacks do not depend on the presentation or the window's orientation.
import {createUiScreenStack} from '@egret/engine/ui';
import {createParagraphCache} from '@egret/engine/paragraph';
import {createCanvasParagraphProvider} from '@egret/engine/web/paragraph';
import { ARTS, ORDER, REGIMENTS, SKILLS, TALENTS, playerLoadout } from './sim/regiments.mjs';
import { createMenuArt } from './view/menu-art.mjs';
import { badge, MEDALS, progress, RANKS, totalMerit } from './career.mjs';
import { ringRecord } from './saves.mjs';
import { RING_PERKS } from './sim/ring.mjs';
import { SUPPLIES } from './sim/expedition.mjs';
import { PACES } from './sim/school.mjs';
import { PLACES } from './sim/road.mjs';
import { t, say, getLanguage } from './i18n.mjs';

const PLACE_WORD = {
  county: 'placeCounty', peach: 'placePeach', bamboo: 'placeBamboo', snow: 'placeSnow', palace: 'placePalace',
  pass: 'placePass', depot: 'placeDepot', citadel: 'placeCitadel'
};
export const placeName = (p) => t(PLACE_WORD[p]);

const ink=0x131919, paper=0xffecd1, muted=0xd5c4a8, gold=0xe0ba78, bronze=0x806744,
  lacquer=0x32271e, selected=0x735130, vermilion=0x90251c, edge=0xb28d54;
const skin={text:paper,panel:ink,panelAlpha:.9,button:lacquer,buttonText:paper,disabled:0x62544a,accent:gold,track:0x483327,radius:3,size:16,dim:.52};
// Prefer an outline face over the legacy small-size bitmap strikes. The
// platform chooses its CJK fallback when this family is unavailable.
const bodyFont=()=>getLanguage()==='zh'?'Noto Sans SC':'Arial';
const titleFont=()=>getLanguage()==='zh'?'Noto Serif SC':'Georgia';
const col=(children,props={})=>({type:'panel',name:props.name,layout:'column',width:'100%',height:'fill',gap:8,children,...props});
const row=(children,props={})=>({type:'panel',layout:'row',width:'100%',height:48,gap:6,children,...props});
const rule=()=>({type:'panel',color:bronze,width:'100%',height:1,semantic:false});
const text=(name,words,props={})=>({type:'text',name,text:words,width:'100%',height:25,size:16,color:paper,fontFamily:bodyFont(),...props});
const headline=(name,words,props={})=>text(name,words,{fontFamily:titleFont(),fontWeight:700,color:gold,size:26,height:38,...props});
const scroll=(children)=>col(children,{name:'page-scroll',scroll:'vertical',height:'fill',gap:8});
const labelFor=(label,words)=>label+' · '+words;
const roughUnits=(value)=>[...String(value)].reduce((n,c)=>n+(c.codePointAt(0)>255?1:.62),0);
function paragraphBoxHeight(words,width,size,lineHeight=Math.ceil(size*1.5)){
  const lines=String(words).split('\n').reduce((sum,line)=>sum+Math.max(1,Math.ceil(roughUnits(line)*size/Math.max(50,width-18))),0);
  return Math.max(lineHeight+3,Math.ceil(lines*lineHeight+7));
}
const split=(arr,count)=>Array.from({length:Math.ceil(arr.length/count)},(_,i)=>arr.slice(i*count,(i+1)*count));
const ornament=(width,height,anchor,x=0,y=0,color=gold)=>({type:'panel',width,height,anchor,x,y,color,semantic:false});
function seal(){
  return {type:'panel',layout:'free',width:26,height:26,color:vermilion,border:{color:edge,width:1},semantic:false,children:[
    ornament(14,2,'top',0,6),ornament(2,12,'center'),ornament(14,2,'bottom',0,6),
    ornament(2,8,'left',6),ornament(2,8,'right',6)
  ]};
}
function frameMotif(){
  const corners=['top-left','top-right','bottom-left','bottom-right'];
  return {type:'panel',layout:'free',width:'100%',height:'100%',semantic:false,children:corners.flatMap(anchor=>[
    ornament(20,2,anchor,3,3,edge),ornament(2,20,anchor,3,3,edge),
    ornament(10,1,anchor,7,7,bronze),ornament(1,10,anchor,7,7,bronze)
  ])};
}

export function createScreens(game,{onLanguage,onError,onTitleReady,coarse=false,paragraphCache}={}) {
  function report(cause){
    if(!onError){console.error(cause);return;}
    try{void Promise.resolve(onError(cause)).catch(error=>console.error(error));}
    catch(error){console.error(error);}
  }
  // A native tap itself stays synchronous. App actions may start a load or
  // transition and return a promise; route late rejection to the same fault
  // surface as a thrown callback, without returning a promise to input.
  function invoke(action,...args){
    if(typeof action!=='function')return;
    try{void Promise.resolve(action(...args)).catch(report);}
    catch(cause){report(cause);}
  }
  // Keep one cache for menu lifetimes. All prepared borrows are owned by the views.
  if(paragraphCache===undefined){
    const provider=createCanvasParagraphProvider(game.browser.scheduleTextWork?{schedule:game.browser.scheduleTextWork}:{});
    const cache=createParagraphCache(game.engine.assets,{provider,maxEntries:64,maxPendingJobs:64,maxImageBytes:32*1024*1024});
    game.scope.use({dispose(){cache.dispose();provider.dispose();}});
    paragraphCache=cache;
  }
  const engraving=createMenuArt(game.ui);
  const stack=createUiScreenStack({onError:report});
  let current=null,view=null,mountedModel=null,slot=null,pending=Promise.resolve(),revision=0;
  let bind={},partWidth=480,paragraphDensity=1.5,backingDensity=1.5;
  function heading(name,words,props={}){
    const size=props.size??26, fitting=Math.floor((partWidth-6)/Math.max(1,roughUnits(words)));
    return headline(name,words,{...props,size:Math.max(14,Math.min(size,fitting))});
  }
  function dims(){
    const s=game.safe??game.screen,scale=game.uiScale||1;
    const width=s.width/scale,height=s.height/scale;
    const frame=game.browser?.frame??game.screen;
    const px=game.canvas?.width/frame.width,py=game.canvas?.height/frame.height;
    // While a resize is pending, retain the last consistent canvas density.
    if(px>=.5&&py>=.5&&Math.abs(px-py)<=1/frame.width+1/frame.height)backingDensity=Math.min(px,py);
    paragraphDensity=Math.max(.5,Math.min(2,Math.round(backingDensity*scale*1000)/1000));
    return {width,height,portrait:width<height,short:height<440};
  }
  function paragraph(name,words,width=partWidth,props={}){
    const size=props.size??15,lineHeight=props.lineHeight??Math.ceil(size*1.5);
    const height=paragraphBoxHeight(words,width,size,lineHeight);
    const style={fontFamilies:[bodyFont(),'Noto Sans CJK SC','sans-serif'],locale:getLanguage()==='zh'?'zh-CN':'en',lineHeight,density:paragraphDensity};
    const {lineHeight:_lineHeight,...rest}=props;
    return text(name,words,{size,height,color:muted,...(paragraphCache?{paragraph:style}:{}),...rest});
  }
  const read=value=>typeof value==='function'?value():value;
  function button(id,words,action,props={}){
    const {chosen=false,primary=false,label=words,...rest}=props;
    const shade=()=>primary?vermilion:read(chosen)?selected:lacquer;
    bind[id]={tap:()=>invoke(action),label:()=>read(label),...(typeof words==='function'?{text:words}:{}),
      ...(typeof chosen==='function'?{color:shade}:{})};
    return {type:'button',name:id,text:read(words),height:48,width:'fill',size:15,fontFamily:bodyFont(),fontWeight:primary?700:600,
      color:shade(),textColor:paper,
      border:{color:primary?0xd9875f:typeof chosen==='function'?bronze:read(chosen)?gold:bronze,width:read(chosen)&&typeof chosen!=='function'?2:1},...rest};
  }
  function ringState(ring,choice){
    const count = id => ring.perks.filter(p=>p===id).length + Number(choice===id);
    const hp = Math.min(100,Math.round(100*ring.hp)+(choice==='heal'?40:0));
    return t('ringState',{hp,spirit:25*count('spirit'),tempo:12*count('tempo')});
  }
  function recordLabel(best){
    return best ? t('ringBest',best) : t('ringNone');
  }
  function ringPath(ring){
    return row(ring.stages.map((stage,i)=>{
      const cleared=i<ring.wins, active=i===ring.wins && !ring.finished;
      const name=say(REGIMENTS[stage.foes[0]].name);
      const fit=Math.floor((partWidth/5-12)/roughUnits(name));
      const size=getLanguage()==='zh'?14:Math.max(9,Math.min(12,fit));
      return col([text('banner-'+i,name,{align:'center',size,height:22,color:cleared?gold:paper})],
        {width:'fill',height:34,padding:5,color:active?vermilion:cleared?0x214839:lacquer,
          border:{width:1,color:active?gold:bronze}});
    }),{height:34,gap:4});
  }
  function drillActions(review,restart,swap){
    if(!restart)return [];
    return buttons([...(review?[button('review',t('drillReview'),review,{color:0x23443e})]:[]),
      button('restart-drill',t('drillReset'),restart),button('swap-drill',t('drillSwap'),swap)],3);
  }
  function tab(id,words,action,chosen,props={}){
    const result=button(id,words,action,{chosen,...props,role:'tab',selected:read(chosen)});
    bind[id].selected=()=>read(chosen);
    return result;
  }
  function toggleControl(id,words,action,checked,props={}){
    const {label=words,...rest}=props;
    bind[id]={tap:()=>invoke(action),checked:()=>read(checked),label:()=>read(label),...(typeof words==='function'?{text:words}:{})};
    return {type:'toggle',name:id,text:read(words),checked:read(checked),height:48,width:'fill',size:15,fontFamily:bodyFont(),border:{color:bronze,width:1},...rest};
  }
  function buttons(items,count=2){
    return split(items,count).map(group=>{
      const cell=(partWidth-6*(group.length-1))/group.length;
      const parts=group.map(item=>({...item,size:Math.max(13,Math.min(item.size??15,Math.floor((cell-(item.type==='toggle'?62:12))/Math.max(1,roughUnits(item.text)))))}));
      return row(parts,{height:Math.max(...parts.map(x=>x.height))});
    });
  }
  function nativeTabs(name,label,items,count){
    const rows=buttons(items,count);
    return col(rows,{name,role:'tablist',label,height:rows.length*48+Math.max(0,rows.length-1)*6,gap:6});
  }
  function footer(back,go,backId='back',goId='go',backLabel=t('back'),goLabel=t('begin')){
    return row([...(back?[button(backId,backLabel,back)]:[]),...(go?[button(goId,goLabel,go,{primary:true})]:[])],{name:'page-footer',height:48});
  }
  const fit=(words,width,max)=>Math.max(11,Math.min(max,Math.floor(width/Math.max(1,roughUnits(words)))));
  const medalName=(id,key)=>t('title_'+(key==='signature'?id:key));
  function continueText(r){
    const name=t(r.type==='series'?'duelSeries':r.type);
    const role=say(REGIMENTS[r.regiment].name);
    const route=name+(r.veteran?' · '+t('expeditionVeteran'):'');
    return t('continueTour',{role,route,n:r.at+1,total:r.stages.length})+(r.pending?' · '+t('pendingReward'):'');
  }
  function earnings(receipt,data,id){
    if(!receipt)return [];
    const book=progress(data,id),title=t(badge(data,id));
    const note=[receipt.rankUp?t('meritRise',{rank:t('rank'+book.rank)}):'',receipt.trial?t('trialDone'):'',
      receipt.unlocked.length?t('newSeal',{seals:receipt.unlocked.map(k=>medalName(id,k)).join(' · ')}):''].filter(Boolean).join('    ');
    return [heading('merit-receipt',t('meritReceipt',{n:receipt.gain,title,sum:book.merit}),{size:20,align:'center',height:32}),
      ...(note?[paragraph('merit-news',note,partWidth,{size:15,align:'center',color:0xaadcc5})]:[])];
  }
  function panelMetrics(kind,d) {
    const lateral=kind==='title'||kind==='choose',titleSide=kind==='title';
    const cap=kind==='career'?920:kind==='title'?(d.portrait?400:d.width>1300?390:356):kind==='choose'?420:kind==='loadout'?960:kind==='free'?820:kind==='result'?680:kind==='settings'?896:640;
    const margin=d.short?5:12;
    const width=Math.max(200,Math.min(cap,d.width-2*margin,lateral&&!d.portrait?Math.max(286,d.width*.43):d.width-2*margin));
    let height=titleSide?(d.short?d.height-10:d.portrait?Math.min(d.height-10,Math.max(318,Math.min(416,d.height*.50))):Math.min(d.height-24,current?.ring?528:466))
      :kind==='choose'?(d.portrait?Math.min(d.height-10,Math.max(306,d.height*.68)):d.height-2*margin)
      :Math.min(d.height-2*margin,kind==='career'?820:kind==='loadout'?780:kind==='free'||kind==='settings'?700:kind==='result'?510:430);
    let padding=d.short?10:17,gap=d.short?6:9,compact=false;
    if(titleSide&&!d.short){
      // Preserve the composed title where there is room. Switch to a two-row
      // mode grid only if all original mode targets would be clipped.
      const standardBody=paragraphBoxHeight(t('tagline'),width-2*padding,15)+(current?.ring?4:3)*56;
      const standardRoom=height-2*padding-59-26-1-48-4*gap;
      compact=standardRoom<standardBody;
      if(compact){
        padding=12;gap=6;
        const rowCount=current?.ring ? 4 : current?.practice ? 3 : 2;
        const body=paragraphBoxHeight(t('tagline'),width-2*padding,14)+rowCount*56;
        const needed=2*padding+42+1+48+3*gap+body+4;
        height=Math.min(d.height-10,Math.max(height,needed));
      }
    }
    if(titleSide&&current?.book&&!d.portrait&&!d.short){
      compact=d.height<(current.saved?602:546);
      height=Math.min(d.height-24,(current.saved?624:568));
      if(compact){padding=12;gap=6;}
    }
    return {width,height,anchor:lateral?(d.portrait?'bottom':titleSide?'left':'right'):'center',
      x:lateral&&!d.portrait?margin:0,y:lateral&&d.portrait?margin:0,padding,gap,compact};
  }
  function pane(kind,d,body,actions,props={}){
    const {padding,gap,compact,...outer}=panelMetrics(kind,d);
    // Bronze corners are drawn as native decorative parts, never focus targets.
    // The camera can frame the actual menu-panel rect, including this rim.
    return {type:'panel',name:'menu-panel',layout:'free',...outer,color:ink,alpha:.91,
      border:{color:edge,width:1},...props,children:[
        frameMotif(),
        col([...body,...(actions?[rule(),actions]:[])],{name:'pane-content',width:'100%',height:'100%',padding,gap})
      ]};
  }
  function paneWidth(kind,d){const {width,padding}=panelMetrics(kind,d);return width-2*padding;}
  function sectionTitle(words){
    const size=Math.max(14,Math.min(24,Math.floor((partWidth-38)/Math.max(1,roughUnits(words)))));
    return row([seal(),heading('screen-title',words,{height:36,size,width:'fill'})],{height:38,gap:8,align:'center'});
  }
  function render(){
    if(!current||!slot)return;
    const d=dims(),model=current;
    const old=view,focus=old?.focused;
    let offset=0;
    if(old){try{offset=old.scroll('page-scroll').offset;}catch{} retireView();}
    bind={};partWidth=paneWidth(model.kind,d);
    const root=model.draw(d);
    const desc={label:model.label,root,skin,...(model.modal?{modal:true}:{})};
    const options={bind,state:model,gamepad:true,...(paragraphCache?{paragraphCache}:{}),
      ...(model.modal&&model.back?{dismiss:()=>invoke(model.back)}:{}),
      ...(model.kind==='pause'?{resume:()=>invoke(model.primary)}:{}),
      ...(model.modal&&model.initial?{initialFocus:model.initial}:{})};
    view=game.show(desc,options);mountedModel=model;
    if(onTitleReady&&model.kind==='title'){
      const title=view;
      const names=['banner-kicker','title-heading','campaign-path','new-campaign',...Object.keys(bind)];
      void Promise.all(names.map(name=>title.textReady(name))).then(()=>{
        if(view!==title||current!==model)return;
        engraving.update(title,model,getLanguage());
        game.invalidate();
        onTitleReady();
        onTitleReady=undefined;
      }).catch(error=>{
        if(view===title&&current===model&&onTitleReady)report(error);
      });
    }
    try{view.scroll('page-scroll').scrollTo(offset);}catch{}
    if(focus)try{view.focus(focus);}catch{}
    if(!view.focused&&model.initial)try{view.focus(model.initial);}catch{}
    // A genuine menu transition takes keyboard focus; on gameplay hide the
    // owner of the scene canvas takes it back and can request pointer lock.
    if(!old)game.canvas?.focus({preventScroll:true});
    game.invalidate?.();
  }
  function retireView(){
    engraving.clear();
    const owned=view;view=null;mountedModel=null;owned?.close();
  }
  function show(model){
    // Settings resend the same page when a choice changes; retain the scroll
    // viewport and keyboard focus rather than returning to Done each time.
    if(model&&current?.kind===model.kind&&slot?.id==='menu-'+model.kind&&view){
      if(model.kind==='settings'&&model.settings===current.settings&&model.language===current.language){invoke(updateView);return;}
      current=model;invoke(refresh);return;
    }
    current=model;
    const token=++revision;
    pending=pending.then(async()=>{
      if(token!==revision)return;
      if(slot){
        // closeAll settles its own stack even if a cleanup handle reports a
        // failure. Release the caller's slot, report, and permit later routes.
        slot=null;
        try{await stack.closeAll();}catch(cause){report(cause);}
      }
      if(token!==revision||!model)return;
      slot={id:'menu-'+model.kind,layer:'page',back:'none',open(){
        if(token!==revision)return {close(){}};
        render();
        return {show(){view?.show();},hide(){view?.hide();},cover(){view?.cover();},reveal(){view?.reveal();},
          activate(){view?.activate();},deactivate(){view?.deactivate();},
          close(){retireView();}};
      }};
      void stack.open(slot).catch(report);
    }).catch(report);
  }
  function refresh(){if(slot&&current)render();}
  function updateView(){view?.refresh();game.invalidate?.();}
  const onScreen=()=>{if(current&&slot)invoke(refresh);};
  const unlisten=game.browser?.onScreenChange?.(onScreen)??game.onScreenChange?.(onScreen);
  game.scope.use({dispose(){invoke(unlisten);invoke(()=>stack.dispose());}});
  function update(){
    const m=current;if(!m)return;
    engraving.update(mountedModel===current?view:null,m,getLanguage());
    if(m.kind==='choose'){
      if(game.keys.pressed('right','d'))invoke(m.cycle,1);
      else if(game.keys.pressed('left','a'))invoke(m.cycle,-1);
    }
    // Focused native buttons get Enter/Space themselves. This is the original
    // default action only when no actionable menu is focused.
    if(!m.modal&&game.keys.pressed('escape','pad:b')&&m.back)invoke(m.back);
    if(!view?.focused&&game.keys.pressed('enter')&&m.primary)invoke(m.primary);
  }
  const artRows=(r,d)=>{
    const rows=[];
    for(const [key,id,note] of [['X',r.art,''],['Z',r.offArt,''],['X',r.mountedArt,t('mountedArt')]]){
      if(!ARTS[id])continue;const art=ARTS[id];
      rows.push(paragraph('art-'+id,key+'  '+(note||t('art'))+' · '+say(art.name)+t('paren',{w:say(art.weapon)})+say(art.text)+' '+t('artCost',{s:art.cool,r:art.rage}),partWidth));
    }return rows;
  };
  const chooseCards=(m,r)=>{
    // Keep the weapon, health and one complete skill together. The shorter
    // viewport can still scroll, with the navigation footer fixed in place.
    const at=m.skillByRole.get(m.selected)??0;
    const skill=SKILLS[r.skills[at]];
    const step=direction=>{
      m.skillByRole.set(m.selected,(at+direction+r.skills.length)%r.skills.length);
      refresh();
    };
    const legend=say(skill.name)+'  ·  '+(at+1)+'/'+r.skills.length;
    const weapon=t('arms')+': '+say(r.arms);
    const health=t('health')+'  '+r.health;
    const healthWidth=Math.min(120,partWidth*.37);
    return [heading('regiment-name',say(r.name)),row([
      text('regiment-arms',weapon,{width:'fill',color:muted,size:fit(weapon,partWidth-healthWidth-8,15)}),
      text('regiment-health',health,{width:healthWidth,color:gold,size:fit(health,healthWidth,15),align:'right'})
    ],{height:25,align:'center'}),paragraph('regiment-way',say(r.way)),
      row([
        button('skill-prev','‹',()=>step(-1),{label:t('skillPrev'),width:48,size:24}),
        text('skill-preview',legend,{width:'fill',size:fit(legend,partWidth-110,16),color:gold,align:'center'}),
        button('skill-next','›',()=>step(1),{label:t('skillNext'),width:48,size:24})
      ],{align:'center'}),
      paragraph('regiment-skill-'+r.skills[at],say(skill.text)+'  ·  '+t('cool',{s:skill.cool}))];
  };
  return {
    hide:()=>show(null), get current(){return current?.kind??null;},get view(){return mountedModel===current?view:null;},update,
    snapshot(){
      if(!current)return {kind:null};
      const {kind,selected,veteran,pick,series,choice,progress,text:message,arts,help}=current;
      return {kind,...(typeof help==='boolean'?{help}:{}),...(selected?{selected}:{}),...(veteran!==undefined?{veteran}:{}),
        ...(pick?{skills:[...pick.skills],talents:[...pick.talents],arts}:{}),
        ...(choice?{me:choice.me,foes:[...choice.foes],place:choice.place,series:!!series}:{}),
        ...(progress!==undefined?{progress,text:message}:{})};
    },
    title({crowns=0,onPractice,onSchool,onRing,onRoad,onExpedition,onFree,onSeries,onSettings,
      best,note='',onCareer,onContinue,saved,merit=0}) {
      const m={kind:'title',practice:Boolean(onPractice),ring:Boolean(onRing),book:!!onCareer,saved:!!saved,hasNote:!!(best||note),
        label:t('title'),initial:saved?'continue':'road',primary:saved?onContinue:onRoad,help:false,
        back(){if(m.help){toggleHelp();}},
        draw(d){
          const {compact}=panelMetrics(m.kind,d),wide=!compact&&!d.short;
          const nav=row([button('settings',t('settings'),onSettings,{size:14}),button('help',t(m.help?'back':'howto'),toggleHelp,{size:14}),
            button('lang',t('language'),onLanguage,{size:14})],{height:48});
          const header=wide?[
            row([rule(),text('banner-kicker',t('bannerLine'),{align:'center',width:getLanguage()==='zh'?167:221,
              color:gold,size:12,height:22,fontFamily:titleFont()}),rule()].map((item,i)=>i===1?item:{...item,width:'fill'}),{height:22,align:'center'}),
            heading('title-heading',t('title'),{align:'center',size:51,height:70,color:0xffe6b7})]
            :[row([seal(),heading('title-heading',t('title'),{color:paper,width:'fill',size:Math.min(34,Math.floor((partWidth-38)/roughUnits(t('title')))),height:42})],{height:42,gap:8,align:'center'})];
          const routes=[];
          if(m.help) routes.push(paragraph('controls',t(coarse?'touchText':'controlsText'),partWidth,{size:15}));
          else {
            const link=(id,label,fn,options={})=>button(id,label,fn,{fontFamily:titleFont(),size:17,...options});
            const single=(id,label,fn,options={})=>row([link(id,label,fn,options)],{height:options.height??48});
            if(saved) routes.push(single('continue',continueText(saved),onContinue,{primary:true,size:fit(continueText(saved),partWidth-30,16)}));
            const road=link('road',t('road'),onRoad,{primary:!saved,size:18});
            const passes=link('expedition',t('expedition'),onExpedition,{color:0x264642,border:{color:0x91b6a1,width:1},size:18});
            if(wide&&onCareer){
              routes.push(row([road,passes]),row([text('campaign-path',t('titleCampaign'),{align:'center',size:14,width:'fill',color:muted}),
                text('new-campaign',t('startPass'),{align:'center',size:13,width:'fill',color:0x9adac7})],{height:23}));
            }else routes.push(row([road,passes]));
            if(onRing)routes.push(single('ring',crowns?t('ringCrowns',{n:crowns}):wide?t('ringPractice'):t('ring'),onRing,
              {label:t('ring'),color:0x563723,border:{width:1,color:0xbb8d52},size:18}));
            routes.push(row([link('free',t('free'),onFree,{size:15}),link('series',t('duelSeries'),onSeries,{size:15})]));
            if(onPractice){
              const drill=link('practice',t('practice'),onPractice,{size:14,color:0x203638});
              routes.push(row(onSchool?[drill,link('school',t('school'),onSchool,{size:15,color:0x203638})]:[drill]));
            }
            if(onCareer)routes.push(single('career',t('serviceEntry',{n:merit}),onCareer,
              {color:0x201e1b,textColor:gold,label:t('serviceBook'),size:16}));
            if(best)routes.push(paragraph('best',best,partWidth,{size:13,align:'center'}));
            if(note)routes.push(paragraph('title-note',note,partWidth,{size:13}));
          }
          return pane(m.kind,d,[...header,scroll(routes)],nav,{color:0x121a1b,alpha:.94});
        }};
      function toggleHelp(){
        m.help=!m.help;refresh();
        try{view.scroll('page-scroll').scrollTo(0);}catch{}
      }
      show(m);
    },
    replace({saved,onContinue,onRestart,onBack}){
      const m={kind:'replace',label:t('replaceHeading'),modal:true,initial:'continue',primary:onContinue,back:onBack,draw(d){
        return pane(m.kind,d,[sectionTitle(m.label),scroll([
          heading('resume-course',continueText(saved),{align:'center',color:paper}),
          paragraph('resume-notice',t('replaceHint')),
          row([button('continue',t('continueShort'),onContinue,{primary:true}),button('restart',t('restartTour'),onRestart)])
        ])],footer(onBack,null),{height:Math.min(d.height-10,334)});
      }};
      show(m);
    },
    career({selected,data,saved,onContinue,onWear,onBack}){
      const m={kind:'career',selected,label:t('serviceBook'),initial:'service-'+selected,back:onBack,
        draw(d){
          const id=m.selected, book=progress(data,id), top=book.next??RANKS.at(-1);
          const choose=role=>{
            m.selected=role;
            refresh();
            view.scroll('page-scroll').scrollTo(0);
          };
          const tabs=nativeTabs('service-tabs',t('chooseRegiment'),ORDER.map(role=>tab('service-'+role,say(REGIMENTS[role].name),
            ()=>choose(role),role===id)),partWidth>=595?5:3);
          const wearRank=book.worn!=='rank'?button('wear-rank',t('useRank'),()=>onWear(id,'rank'),{width:131,size:13}):null;
          const record=key=>Math.max(...[book.best[key],book.best[key+'Hard']].map(x=>Number.isSafeInteger(x)?x:0))||'—';
          const marks=['jia','yi','bing','ding'];
          const labels=t('serviceRating',{mark:t('marks')[marks.indexOf(data.marks?.[id])]??'—',
            n:ringRecord(data,id)?.wins??0,score:record('expedition'),front:record('frontier')});
          const account=[
            row([heading('badge',t('serviceWorn',{title:t(badge(data,id))}),{width:'fill',height:33,size:23}),
              ...(wearRank?[wearRank]:[])],{height:wearRank?48:35,align:'center'}),
            paragraph('career-score',t('servicePace',{rank:t('rank'+book.rank),n:book.merit,wins:book.wins,runs:book.runs}),partWidth,{size:16,color:paper}),
            {type:'bar',name:'mastery-progress',label:t('serviceBook'),value:Math.min(1,book.merit/top),color:gold,height:8,width:'100%'},
            paragraph('rank-target',book.next?t('serviceGrowth',{n:book.next-book.merit,rank:t('rank'+(book.rank+1))}):t('serviceTop'),partWidth,{color:gold,size:14}),
            paragraph('career-records',labels,partWidth,{size:14}),rule()
          ];
          const active=saved.filter(r=>r.regiment===id);
          const checkpoints=[heading('service-saved',t('serviceSaved'),{size:19,height:28}),
            ...(active.length?buttons(active.map((r,i)=>button('resume-'+i,continueText(r),()=>onContinue(r),{color:0x224841,size:15})),partWidth>735?2:1):
              [paragraph('empty',t('serviceEmpty'),partWidth,{size:14})]),rule()];
          const columns=partWidth>=735?3:partWidth>=460?2:1;
          const width=(partWidth-(columns-1)*6)/columns;
          m.insignia=[];
          const medals=split(MEDALS,columns).map(group=>{
            const entries=group.map(key=>{
              const held=book.medals.includes(key), name=medalName(id,key), worn=book.worn===key;
              const hint=key==='signature'?t('trialSeal',{goal:t('trial_'+id)}):t('seal_'+key);
              const nameplate='icon-'+key,withIcon=width>=248;
              if(withIcon)m.insignia.push({name:nameplate,key,held,worn});
              const available=width-18-(withIcon?49:0);
              const label=held?button('wear-'+key,name+' · '+t(worn?'equipped':'equip'),()=>onWear(id,key),
                  {width:'fill',size:fit(name+' · '+t(worn?'equipped':'equip'),available-14,15),chosen:worn,color:worn?0x854022:0x235044}):
                text('locked-'+key,name,{width:'fill',align:'center',size:fit(name,available-4,17),height:48,fontFamily:titleFont(),color:muted});
              const select=row([...(withIcon?[{type:'panel',name:nameplate,semantic:false,width:42,height:48}]:[]),label],{height:48,gap:7});
              const detail=paragraph('condition-'+key,hint,width-22,{size:13,align:'center',color:held?paper:muted});
              return {held,detail,select};
            });
            const height=70+Math.max(...entries.map(e=>e.detail.height));
            return row(entries.map(({held,detail,select})=>col([select,detail],
              {width,height,padding:8,gap:4,color:held?0x26332d:0x231f1c,border:{color:held?gold:0x514537,width:1}})),{height});
          });
          return pane(m.kind,d,[sectionTitle(t('serviceEntry',{n:totalMerit(data)})),tabs,scroll([
            ...account,...checkpoints,heading('medals',t('serviceMedals',{n:book.medals.length,all:MEDALS.length}),{size:19,height:30}),
            ...medals,paragraph('merit-rules',t('serviceRules'),partWidth,{size:14})])],footer(onBack,null));
        }};
      show(m);
    },
    choose({selected:regiment='yulin',ringBest,crowns=0,onPick,onLook,onBack,title=t('chooseRegiment'),veteran=null,onDifficulty,campaign='expedition',onCampaign,service}) {
      const m={kind:'choose',portrait:false,label:title,initial:'pick',selected:regiment,veteran,back:onBack,skillByRole:new Map(),
        primary:()=>onPick(m.selected),cycle(delta){m.selected=ORDER[(ORDER.indexOf(m.selected)+delta+ORDER.length)%ORDER.length];invoke(onLook,m.selected,m.portrait);refresh();},
        draw(d){
          const routes=onCampaign?[nativeTabs('route',t('routeChoice'),['expedition','frontier'].map(id=>
            tab('route-'+id,t(id),()=>{campaign=id;invoke(onCampaign,id);refresh();},()=>id===campaign)),2),
            paragraph('campaign-goal',t(campaign==='frontier'?'courseFrontier':'courseBase'),partWidth,{color:0xabdecc,size:14})]:[];
          const difficulty=m.veteran===null?[]:[nativeTabs('difficulty',t('expeditionDifficulty'),['march','veteran'].map(id=>tab('difficulty-'+id,t(id==='march'?'expeditionMarch':'expeditionVeteran'),()=>{
            m.veteran=id==='veteran';invoke(onDifficulty,m.veteran);updateView();
          },()=>m.veteran===(id==='veteran'))),2)];
          const tabs=ORDER.map(id=>tab('look-'+id,say(REGIMENTS[id].name),()=>{m.selected=id;invoke(onLook,id,m.portrait);refresh();},m.selected===id,{size:14}));
          const caption=heading('screen-title',title,{height:36,width:'fill',
            size:Math.min(24,Math.max(14,Math.floor((partWidth-105)/roughUnits(title))))});
          const zoom=button('portrait',t(m.portrait?'showFigure':'showFace'),()=>{
            m.portrait=!m.portrait;invoke(onLook,m.selected,m.portrait);refresh();
          },{width:94,size:14,color:0x23443e,border:{color:0xa9c1a2,width:1}});
          return pane(m.kind,d,[row([caption,zoom],{align:'center'}),scroll([...routes,...difficulty,nativeTabs('regiments',t('chooseRegiment'),tabs,getLanguage()==='zh'&&partWidth>=330||d.short&&partWidth>=420?3:2),rule(),
            ...(ringBest?[heading('banner-record',recordLabel(ringBest(m.selected)),{size:18,height:27}),
              ...(crowns?[text('ring-crowns',crowns===5?t('ringAll'):t('ringCollect',{n:crowns}),{color:paper})]:[]),
              paragraph('banner-rules',t('ringRules'))]:[]),
            ...chooseCards(m,REGIMENTS[m.selected]).flatMap((part,i)=>!service||i!==0?[part]:[
              row([{...part,width:'fill',size:fit(part.text,partWidth*.52,24)},text('trial-rank',t('serviceWorn',{title:t(badge(service,m.selected))}),{width:partWidth*.44,align:'right',size:14,color:gold})],{height:38,align:'center'}),
              paragraph('class-trial',t('trialText',{goal:t('trial_'+m.selected)}),partWidth,{color:0xabdecc,size:14})]),
            paragraph('choose-hint',t('chooseHint'))])],footer(onBack,m.primary,'back','pick',t('back'),t('next')));
        }};
      invoke(onLook,m.selected);show(m);
    },
    loadout({regiment,chosen,onDone,onBack}) {
      const r=REGIMENTS[regiment],pick=playerLoadout(regiment,chosen);
      const toggle=(list,id,max)=>{const n=list.indexOf(id);if(n>=0)list.splice(n,1);else{if(list.length>=max)list.shift();list.push(id);}updateView();};
      const m={kind:'loadout',label:t('loadout'),initial:'done',pick,arts:[r.art,r.offArt,r.mountedArt].filter(id=>ARTS[id]).length,back:onBack,
        primary:()=>onDone(playerLoadout(regiment,pick)),
        draw(d){
          const wide=partWidth>620,detailWidth=wide?(partWidth-12)/2:partWidth;
          const card=(type,id,item,chosen,action,detail)=>{
            const marker=()=>chosen()?(type==='skill'?'  ['+(pick.skills.indexOf(id)?'T':'R')+']':'  ✓'):'';
            const title=()=>say(item.name)+marker(), words=say(item.text)+(detail?' · '+detail:'');
            const p=paragraph('details-'+id,words,detailWidth-14,{size:13});
            bind['choice-card-'+id]={color:()=>chosen()?0x492c1b:0x281b17};
            return col([toggleControl(type+'-'+id,title,action,chosen,{label:say(item.name)}),p],{
              name:'choice-card-'+id,color:chosen()?0x492c1b:0x281b17,border:{color:bronze,width:1},
              height:48+p.height+20,padding:8,gap:4});
          };
          const skills=[heading('skills-label',t('skills')+' · '+t('picked',{n:pick.skills.length,max:2}),{size:18,height:30}),
            ...r.skills.map(id=>card('skill',id,SKILLS[id],()=>pick.skills.includes(id),()=>toggle(pick.skills,id,2),t('cool',{s:SKILLS[id].cool})))];
          const talents=[heading('talents-label',t('talents')+(r.talents.length?' · '+t('picked',{n:pick.talents.length,max:Math.min(4,r.talents.length)}):''),{size:18,height:30}),
            ...(r.talents.length?r.talents.map(id=>card('talent',id,TALENTS[id],()=>pick.talents.includes(id),()=>toggle(pick.talents,id,4)))
              :[paragraph('no-talents',t('noTalents'),detailWidth)])];
          bind['skills-label']={text:()=>t('skills')+' · '+t('picked',{n:pick.skills.length,max:2})};
          bind['talents-label']={text:()=>t('talents')+(r.talents.length?' · '+t('picked',{n:pick.talents.length,max:Math.min(4,r.talents.length)}):'')};
          const contentHeight=a=>a.reduce((n,x)=>n+x.height,0)+8*Math.max(0,a.length-1);
          const lists=wide?[row([col(skills,{height:contentHeight(skills),width:'fill'}),col(talents,{height:contentHeight(talents),width:'fill'})],
            {height:Math.max(contentHeight(skills),contentHeight(talents)),gap:12,align:'start'})]:[...skills,...talents];
          return pane(m.kind,d,[sectionTitle(partWidth<550?t('loadout'):say(r.name)+' · '+t('loadout')),scroll([...(partWidth<550?[heading('regiment-name',say(r.name),{size:20,height:28})]:[]),paragraph('loadout-hint',t('loadoutHint')),
            ...artRows(r,d),rule(),...lists])],footer(onBack,m.primary,'back','done',t('back'),t('begin')));
        }};
      show(m);
    },
    stageCard({stage,total,series,ring,onBack,onGo,challenge,honor,insignia,temporary}) {
      const foes=stage.foes.map(f=>say(REGIMENTS[f].name)).join(' '+t('and')+' ');
      const round=ring?t('ringRound',{n:stage.index+1}):series?t('seriesRound',{n:stage.index+1}):stage.expedition?t('expeditionStage',{n:stage.index+1}):stage.double?t('finale'):t('stage',{n:stage.index+1});
      const m={kind:'card',label:round,initial:'go',primary:onGo,back:onBack,modal:true,draw(d){
        m.journey=challenge&&!ring&&total>1&&!d.short?{total,at:stage.index,seal:insignia}:null;
        return pane(m.kind,d,[scroll([...(m.journey?[{type:'panel',name:'journey',height:50,width:'100%',semantic:false}]:[]),
          text('round',round+' / '+total+(stage.expedition?' · '+t(stage.veteran?'expeditionVeteran':'expeditionMarch'):''),{align:'center',color:gold}),
          heading('arena',placeName(stage.place),{size:d.short?32:40,height:d.short?44:58,align:'center',color:paper}),
          ...(stage.mission?[
            heading('order',t(stage.mission.titleKey)+'   ·   '+t(stage.mission.commanderKey),{size:21,align:'center'}),
            paragraph('order-brief',t(stage.mission.briefKey,stage.mission),partWidth,{align:'center',color:paper,size:17})
          ]:[paragraph('adversaries',t('versus')+' · '+foes,partWidth,{align:'center',color:gold,size:20})]),
          ...(ring?[ringPath(ring),paragraph('carry',ringState(ring),partWidth,{align:'center',color:gold}),
            text('ring-total',t('ringStanding',ring),{align:'center'})]:[]),
          ...(series?[text('standing',t('seriesStanding',series),{align:'center'})]:[]),
          ...(challenge?[rule(),paragraph('trial',honor+'   /   '+t('trialText',{goal:challenge}),partWidth,{align:'center',color:0xaadcc5,size:15}),
            paragraph('autosave',t(temporary?'memoryOnly':'checkpointNote'),partWidth,{align:'center',size:13})]:[]),
          paragraph('fight-tip',t(coarse?'touchFightTip':'clickToFight'),partWidth,{align:'center',size:13})])],
          footer(onBack,onGo,'back','go',t('toTitle'),t('fight')),{height:Math.min(d.height-10,(ring?410:stage.mission?402:320)+(challenge?92:0))});
      }};show(m);
    },
    result({onTrain,onReplay,onReset,onSwap,won,double,stats,last,onNext,onRetry,onTitle,runMark,expedition=false,series,ring,personalBest,ringBest,data,receipt,regiment,timeout}){
      const honours=earnings(receipt,data,regiment);
      if(ring){
        const advance=ring.choosing;
        const label=advance?t('ringAdvance'):won?t('ringWon'):t('ringLost',{n:ring.wins+1});
        let choice=ring.hp<.88?'heal':'spirit';
        const primary=advance?()=>onNext(choice):onRetry;
        const id=advance?'next':'retry';
        const next=ring.stages[ring.wins];
        const m={kind:'result',label,modal:true,initial:id,primary,back:onTitle,draw(d){
          const boons=advance?[
            rule(),heading('ring-next',t('ringPreview',{place:placeName(next.place),foe:say(REGIMENTS[next.foes[0]].name)}),
              {align:'center',color:paper,size:18,height:28}),
            nativeTabs('ring-perks',t('ringChoose'),RING_PERKS.map(p=>tab('perk-'+p,t('ring_'+p),
              ()=>{choice=p;refresh();},()=>choice===p)),partWidth<420?1:3),
            paragraph('ring-projection',ringState(ring,choice),partWidth,{align:'center',color:gold}),
            paragraph('ring-hint',t(choice==='heal' && ring.hp>=1?'ringFull':'ringHint'),partWidth,{align:'center',size:14})]:[];
          const record = personalBest ? t('ringPersonal') : recordLabel(ringBest);
          return pane('result',d,[
            heading('result-heading',label,{size:34,height:46,align:'center',color:won?gold:muted}),
            scroll([ringPath(ring),
              heading('ring-total',t('ringStanding',ring),{align:'center',size:24,color:paper}),
              paragraph('ring-stats',t('ringDetails',{score:stats.score,bonus:ring.bonus,s:stats.time.toFixed(1)}),partWidth,{align:'center'}),
              text('ring-record',record,{align:'center',size:15,color:gold}),...honours,...boons])],
            row([button(id,t(advance?'ringNext':'ringReset'),primary,{primary:true}),...(onTrain?[button('train',t('lastBlow'),onTrain)]:[]),button('title',t('toTitle'),onTitle)]),
            {height:Math.min(d.height-10,(advance?(partWidth<420?642:506):353)+(receipt?90:0))});
        }};
        show(m);return;
      }
      const mark=runMark?t('marks')[['jia','yi','bing','ding'].indexOf(runMark)]:null;
      const advance=series?!series.finished:won&&!last,retry=series?series.finished:!won;
      const supply = expedition && advance;
      let choice = SUPPLIES[0];
      const proceed = () => onNext(choice);
      const primary=advance?proceed:retry?onRetry:onTitle,title=won?(double?t('double'):t('won')):t(timeout?'frontierExpired':'lost');
      const primaryId=advance?'next':retry?'retry':'title';
      const seriesStatus=series?.finished?t(series.wins===2?'seriesWon':'seriesLost'):series?t('seriesRound',{n:series.wins+series.losses}):'';
      const m={kind:'result',label:title,modal:true,initial:primaryId,primary,back:onTitle,draw(d){
        const cache=supply?[text('next-cache',t('nextCache'),{align:'center',color:gold}),
          nativeTabs('supplies',t('nextCache'),SUPPLIES.map(id=>tab('cache-'+id,t('cache_'+id),
            ()=>{choice=id;updateView();},()=>choice===id,{size:14})),partWidth<480?1:3)]:[];
        const statsItems=[['time',t('seconds',{s:stats.time.toFixed(1)})],['deflects',stats.deflects],['breaks',stats.broken],['taken',stats.taken],
          ...(won&&!series?[['score',stats.score]]:[])];
        const tiles=statsItems.map(([id,val])=>col([text('stat-label-'+id,t(id),{color:muted,align:'center',size:13}),heading('stat-value-'+id,val,{color:paper,align:'center',size:20,height:26})],
          {name:'stat-'+id,height:62,color:lacquer,width:'fill',padding:4,gap:0,border:{color:bronze,width:1}}));
        const actions=row([...(advance?[button('next',t(series?'seriesNext':expedition?'expeditionNext':'goOn'),proceed,{primary:true})]:[]),
          ...(retry?[button('retry',t(series?'seriesRematch':'retry'),onRetry,{primary:true})]:[]),button('title',t('toTitle'),onTitle,{primary:!advance&&!retry})],{name:'page-footer'});
        return pane(m.kind,d,[heading('result-heading',title,{color:won?gold:muted,size:d.short?38:58,height:d.short?52:78,align:'center'}),
          scroll([...(timeout?[paragraph('timeout',t('frontierTimeout'),partWidth,{color:gold,align:'center'})]:[]),
          ...honours,...cache,...drillActions(onReplay,onReset,onSwap),...(series?[paragraph('series-status',seriesStatus+' · '+t('seriesStanding',series),partWidth,{align:'center'})]:
            (last&&won&&!onReset?[paragraph('run-won',t(expedition?'expeditionWon':'runDone'),partWidth,{align:'center'})]:[])),
          ...(mark?[heading('mark',t('mark')+'  '+mark,{align:'center',color:gold})]:[]),
          ...split(tiles,partWidth>520?5:2).map(items=>row(items,{height:62}))])],actions,{height:Math.min(d.height-10,196+(receipt?112:0)+(timeout?45:0)+(supply?110:0)+(onReset?70:0)+Math.ceil(tiles.length/(partWidth>520?5:2))*70+(series||last&&won?42:0)+(mark?42:0))});
      }};show(m);
    },
    pause({onReplay,onReset,onSwap,onResume,onSettings,onLeave,hasCheckpoint=false}) {
      const m={kind:'pause',label:t('paused'),modal:true,initial:'resume',back:onResume,primary:onResume,draw(d){
        return pane(m.kind,d,[sectionTitle(t('paused')),scroll([...drillActions(onReplay,onReset,onSwap),button('resume',t('resume'),onResume,{primary:true,width:'100%'}),
          button('settings',t('settings'),onSettings,{width:'100%'}),button('leave',t(hasCheckpoint?'savedLeave':'giveUp'),onLeave,{width:'100%'}),
          paragraph('controls',t(onReset?(coarse?'drillTouch':'drillKeys'):(coarse?'touchText':'controlsText')),partWidth,{size:13})])],null);
      }};show(m);
    },
    settings({settings,onChange,onDone}) {
      const m={kind:'settings',label:t('settings'),language:getLanguage(),settings,modal:true,initial:'done',back:onDone,primary:onDone,draw(d){
        const lines=[['quality','quality',[['low','qualityLow'],['medium','qualityMedium'],['high','qualityHigh']]],
          ['control','control',[['directional','directional'],['classic','classic']]],
          ...(!coarse?[
            ['stroke','strokeLength',[[6,'stroke6'],[9,'stroke9'],[14,'stroke14']]],
            ['buffer','inputWindow',[[80,'window80'],[100,'window100'],[120,'window120']]]
          ]:[]),
          ['assist','assist',[[true,'on'],[false,'off']]],['blood','blood',[[true,'on'],[false,'off']]],
          ['sound','sound',[[true,'on'],[false,'off']]],['invertY','invert',[[true,'on'],[false,'off']]],
          ['sensitivity','sensitivity',[[0.6,'qualityLow'],[1,'qualityMedium'],[1.6,'qualityHigh']]]];
        const wide=partWidth>=780;
        const groups=lines.map(([key,label,choices])=>{
          const labelPart=text('setting-label-'+key,t(label),{color:gold,height:22,fontWeight:700});
          const items=choices.map(([value,word])=>tab('set-'+key+'-'+String(value),t(word),()=>onChange(key,value),()=>String(settings[key])===String(value),{label:labelFor(t(label),t(word)),size:14}));
          const tabs=nativeTabs('setting-'+key,t(label),items,key==='control'&&partWidth<520?1:choices.length);
          return col([labelPart,tabs],{height:26+tabs.height,gap:4,width:wide?'fill':'100%'});
        });
        const children=wide?split(groups,2).map(pair=>row(pair,{height:74,gap:20})):groups;
        return pane(m.kind,d,[sectionTitle(t('settings')),scroll(children)],
          row([button('lang',t('language'),onLanguage),button('done',t('done'),onDone,{primary:true})],{name:'page-footer'}));
      }};show(m);
    },
    free({state,series,training=false,onFit,onGo,onBack,onLook}) {
      const single = training || series;
      const m={kind:'free',label:t(training?'school':series?'duelSeries':'free'),choice:state,series,initial:'go',back:onBack,primary:()=>onGo(state),modal:true,draw(d){
        const me=ORDER.map(r=>tab('me-'+r,say(REGIMENTS[r].name),()=>{
          state.me=r;if(!training)state.foes=state.foes.filter(f=>f!==r);if(!state.foes.length)state.foes=[ORDER.find(x=>x!==r)];
          invoke(onLook,r);refresh();
        },state.me===r,{label:labelFor(t('you'),say(REGIMENTS[r].name)),size:14}));
        const foes=ORDER.filter(r=>training||r!==state.me).map(r=>(single?tab:toggleControl)('foe-'+r,say(REGIMENTS[r].name),()=>{
          if(single)state.foes=[r];else{const at=state.foes.indexOf(r);if(at>=0){if(state.foes.length>1)state.foes.splice(at,1);}
            else{if(state.foes.length>=2)state.foes.shift();state.foes.push(r);}}
          updateView();
        },()=>state.foes.includes(r),{label:labelFor(t('foes'),say(REGIMENTS[r].name)),size:14}));
        const places=PLACES.map(p=>tab('place-'+p,placeName(p),()=>{state.place=p;updateView();},()=>state.place===p,{size:14}));
        const extra=[];
        if(training){
          const options = (id, label, pairs) => {
            const items = pairs.map(([value,word]) => tab('school-'+id+'-'+value,t(word),
              ()=>{state[id]=value;updateView();},()=>state[id]===value,{size:14}));
            extra.push(text(id+'-label',t(label),{color:gold}),nativeTabs('school-'+id,t(label),items,pairs.length));
          };
          options('fullKit','schoolRules',[[false,'schoolSimple'],[true,'schoolFull']]);
          options('level','schoolPace',PACES.map((pace,i)=>[pace,['schoolLow','schoolMid','schoolHigh'][i]]));
        }
        const count=training && partWidth>=500?5:partWidth>620?3:2,foeCount=!series&&partWidth<520?1:count,placeCount=getLanguage()==='en'&&partWidth<520?1:count;
        return pane(m.kind,d,[sectionTitle(m.label),scroll([paragraph('free-hint',t(training?'schoolHint':series?'seriesHint':'freeHint')),
          text('you-label',t('you'),{color:gold}),nativeTabs('your-regiment',t('you'),me,count),
          text('foes-label',t('foes'),{color:gold}),(single?nativeTabs('foe-regiment',t('foes'),foes,count):col(buttons(foes,foeCount),{name:'foe-regiment',label:t('foes'),height:Math.ceil(foes.length/foeCount)*54-6,gap:6})),
          ...extra,text('places-label',t(series?'seriesPlace':'place'),{color:gold}),nativeTabs('arenas',t(series?'seriesPlace':'place'),places,placeCount)])],
          training ? row([button('back',t('back'),onBack),button('choose-kit',t('schoolFit'),()=>onFit(state),{color:0x23443e}),
            button('go',t('begin'),m.primary,{primary:true})],{name:'page-footer'}) : footer(onBack,m.primary,'back','go'));
      }};invoke(onLook,state.me);show(m);
    },
    loading(words) {
      const m={kind:'loading',label:words,text:words,progress:.1,modal:true,draw(d){
        const title=text('loading-message',m.text,{size:20,fontFamily:titleFont(),align:'center',height:42});
        bind['loading-message']={text:()=>m.text};
        bind['loading-progress']={value:()=>m.progress};
        return pane(m.kind,d,[title,{type:'bar',name:'loading-progress',label:m.label,value:m.progress,color:gold,height:10,width:'100%'}],null,
          {width:Math.min(360,d.width-12),height:100});
      }};show(m);
    },
    progress(k,words) {
      if(current?.kind!=='loading')return;
      current.progress=Math.max(0,Math.min(1,k));if(words)current.text=words;view?.refresh();game.invalidate?.();
    },
    error(words,onRetry){
      const m={kind:'error',label:t('error'),modal:true,initial:'retry',primary:onRetry,draw(d){
        return pane(m.kind,d,[scroll([paragraph('error-message',words,partWidth,{color:paper,size:16})])],
          row([button('retry',t('reload'),onRetry,{primary:true})],{name:'page-footer'}));
      }};show(m);
    },
    lang:getLanguage
  };
}
