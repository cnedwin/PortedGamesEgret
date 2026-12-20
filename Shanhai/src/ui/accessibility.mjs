import {Sprite} from '@egret/engine';
import {createUiSemantics} from '@egret/engine/ui/semantics';
import {createBrowserSemantics} from '@egret/engine/web/semantics';
import {startText,words,returnHint,depthText} from '../i18n.mjs';
import {depthLimit} from '../sim/depth.mjs';
import {AMULETS,jadeInfo,BLESSINGS,objective} from '../sim/game.mjs';
import {originsTitle,slotNote,originName,originSpeech,originAction,originRevision,skillCopy} from './origins.mjs';
import {sealName,trialFocus} from './challenge.mjs';
import {huntAction,huntColumns,huntPanel,huntSpeech} from './hunt.mjs';
import {jobName,pathHint,trainingName,changePathName,promotionLabel} from './paths.mjs';
import {jobsFor,levelOf,promotionInfo} from '../sim/progression.mjs';
import {conquestSpeech,markSummary} from './conquest.mjs';
import {marks,markCount} from '../sim/conquest.mjs';
import {bestiaryName} from './bestiary.mjs';
import {caches,powersFor} from '../sim/chapter.mjs';
import {realmTitle,pact,realm,realms,bits} from '../sim/realms.mjs';
import {roomsFor} from '../sim/level.mjs';
import {choices,stats,itemById,forgeOffer} from '../sim/forge.mjs';
import {gearInfo,gearName,runeInfo,shopPanel} from './forge.mjs';

function buttonName(id,menu,vm){
  const {en,muted,hasSave,s,trophies,shop}=vm;
  const tr=k=>words(k,en),origin=s.profile.origin??0;
  if(id==='hunt'||huntPanel(menu)||id==='quit'&&s.hunt)return huntAction(id,vm);
  if(id==='origins')return originsTitle(en)+' · '+originName(origin,en);
  if(/^origin[0-3]$/.test(id))return originSpeech(vm,Number(id.at(-1)),en);
  if(/^tryOrigin[0-3]$/.test(id))return [tr('trialSelect'),originName(vm.originPreview,en),tr('trialRules')].join(' · ');
  if(id==='duel')return [tr('stormDuel'),tr('duel'),tr('trialGrades')].join(' · ');
  if(id==='spar')return [tr('spar'),tr('trialNote')].join(' · ');
  if(/^selectOrigin[0-3]$/.test(id)||id==='retryOrigin')
    return originAction(vm,en)+' · '+originName(vm.originPreview??0,en);
  if(/^trail[0-2]$/.test(id)){
    const key=caches[Number(id.at(-1))],room=roomsFor(s)[s.objects.find(o=>o.id===key).room];
    return tr(s.trail===key?'cancelTrack':'trackCache')+' · '+(en?room.en:room.name);
  }
  if(id==='conquest')return tr('conquest')+' · '+markCount(s.profile)+'/30';
  if(id==='pursue')return tr(vm.hasSave&&vm.volume===(s.chapter??1)?'resumeShort':'pursue')+' · '+realmTitle(vm.volume,en);
  if(/^volume([1-9]|10)$/.test(id)){
    const n=Number(id.slice(6));
    return realmTitle(n,en)+' · '+bits(marks(s.profile,n))+'/3';
  }
  if(/^entry\d+$/.test(id))return bestiaryName(s,Number(id.slice(5)),en);
  if(/^realm([1-9]|10)$/.test(id))return realmTitle(Number(id.slice(5)),en);
  if(/^pact\d+$/.test(id)){
    const m=pact(s.profile,Number(id.slice(4)));
    return [en?m.en:m.name,en?m.detail:m.desc,m.bonus,tr(m.active?'bound':'bind')].join(' · ');
  }
  if(id==='forge')return tr('forge')+' · '+tr('gear')+' '+(s.profile.forge?.items.length??0);
  if(shopPanel(menu)){
    const f=s.profile.forge;
    if(id.startsWith('piece-')){
      const g=itemById(f,Number(id.slice(6)));
      return [menu==='material'?tr('eatGear'):tr('slot'+g.slot),gearInfo(g,en),
        f.wear.includes(g.id)&&tr('worn')].filter(Boolean).join(' · ');
    }
    if(id==='back'&&menu!=='forge')return tr('cancelForge');
    if(id==='raise')return tr(id)+' · '+tr('price')+' '+forgeOffer(s,id,shop.id).cost;
    if(id==='acceptForge')return tr('confirmForge')+' · '+tr(shop.quote.op);
  }
  if(menu==='inscribe'&&id.startsWith('choice')){
    const i=Number(id.at(-1)),rune=choices(s)[i];
    return (i+1)+' · '+runeInfo(rune,stats(s).mask,en).summary;
  }
  if(menu==='returnDepth'){
    if(id==='back')return tr('depthBack');
    const {name,reward,risk}=depthText(Number(id.at(-1)),en,s);
    return [name,risk,reward].join(' · ');
  }
  if(id==='path')return [promotionLabel(s,en),trainingName(origin,en),jobName(s.profile.job??0,en,origin),'Lv.'+levelOf(s.profile)].filter(Boolean).join(' · ');
  if(id.startsWith('job')){
    const i=Number(id[3]),j=jobsFor(origin)[i];
    if(menu==='challenge'){
      const hero=vm.originPreview;
      return [jobName(i,en,hero),trialFocus(hero,i,en),sealName(hero,i,en),tr('medal'+(trophies[i-3]?.rank??0))].join(' · ');
    }
    return [jobName(i,en,origin),en?j.detail:j.desc,pathHint(s,i,en),en?j.ultimateEn:j.ultimate].filter(Boolean).join(' · ');
  }
  if(id.startsWith('adopt')||id.startsWith('confirmPath')){
    const i=Number(id.at(-3));
    return [tr(menu==='changePath'?'confirmPath':'learn'),jobName(i,en,origin),pathHint(s,i,en)].join(' · ');
  }
  if(id==='begin')return startText(s,hasSave,en);
  if(id==='quit'&&s.trial)return tr(vm.trialFromBoard?'backTrial':'trialExit');
  if(id==='again'&&s.trial)return tr('trialAgain');
  if(id==='trial')return tr('tryLevel')+' · '+tr('trialNote');
  if(id==='back')return tr(menu==='pause'?'continue':menu==='abandon'?'no':'back');
  if(id==='quit'&&menu==='won')return tr('titleBtn');
  if(id==='confirm')return tr('yes');
  if(id==='language')return en?'Switch to Chinese':'切换至英文';
  if(id==='sound')return en?(muted?'Unmute':'Mute'):(muted?'开启声音':'静音');
  if(id.startsWith('polish')||id.startsWith('commit')){
    const index=Number(id[6]),item=AMULETS[index],info=jadeInfo(s.profile,index);
    return [tr(id.startsWith('polish')?'polish':'purchase'),en?item.en:item.name,
      info.cost+' '+tr('gold'),en?info.nextDetail:info.nextDesc].join(' · ');
  }
  if(id.startsWith('choice')||id.startsWith('equip')){
    const index=Number(id.at(-1)),equip=id.startsWith('equip');
    const item=(equip?AMULETS:menu==='altar'?powersFor(s):BLESSINGS)[index];
    const action=equip?tr(s.profile.equipped===index?'worn':'wear'):index+1;
    const effect=equip?jadeInfo(s.profile,index):item;
    if(menu==='altar'&&index===2)return [action,en?item.en:item.name,returnHint(s,en)].join(' · ');
    return [action,en?item.en:item.name,en?effect.detail:effect.desc].join(' · ');
  }
  return tr(id);
}

function menuName(menu,vm){
  const {en,s,entry,selected,refineError,preview,pathError,shop}=vm;
  const tr=k=>words(k,en);
  if(menu==='vista')return tr('vista')+' · '+tr(vm.touch?'vistaHint':'vistaKeys');
  if(huntPanel(menu))return huntSpeech(vm);
  if(menu==='origins'){
    const state=vm.originLoading?originAction(vm,en):vm.originError?
      (en?'Could not load this hero. Retry available.':'角色载入失败，可重新载入。'):'';
    return [originsTitle(en),slotNote(en),originSpeech(vm,vm.originPreview??0,en),state].filter(Boolean).join(' · ');
  }
  if(menu==='conquest')return conquestSpeech(vm);
  if(menu==='won'&&s.profile.nightClears)return [realmTitle(s.chapter??1,en),markSummary(s,en)].join(' · ');
  if(menu==='pacts')return [tr('pacts'),tr('pactTip')].join(' · ');
  if(menu==='won'&&s.chapter>=4)return [s.chapter===realms.length?tr('ending'):realmTitle(s.chapter,en),realm(s).sign[+en]].join(' · ');
  if(menu==='bestiary')return tr('bestiary')+' · '+bestiaryName(s,entry,en);
  if(menu==='inscribe')return tr('inscribe')+' · '+tr('inscribeTip');
  if(shopPanel(menu)){
    const f=s.profile.forge,g=itemById(f,shop.id),q=shop.quote;
    const action=menu==='confirmForge'?q.op:null;
    const details=[tr(menu),tr('gold')+' '+s.profile.gold,g?gearInfo(g,en):tr('forgeEmpty')];
    if(action==='recycle')return [tr(action),tr('recycleRule'),tr('grade0')+' '+q.white,
      tr('grade1')+' '+(q.ids.length-q.white),tr('giveGold')+' '+Math.abs(q.cost),tr(shop.error?'forgeError':'permanent')].join(' · ');
    if(action==='etch')details.push(tr('etch'),tr('rune'+g.extra),tr('rune'+q.next));
    else if(action){
      details.push(tr(action));
      if(action==='fuse')details.push(tr('eatGear')+' '+gearName(itemById(f,q.feed),en),
        tr('grade'+(g.tier+1)),tr('keepPlus'),g.tier>=1&&tr(g.tier===1?'rollExtra':'replaceExtra'));
      else details.push(tr(action==='raise'?'price':'giveGold')+' '+Math.abs(q.cost));
      details.push(tr('noMore'));
    }
    if(shop.error)details.push(tr('forgeError'));
    return details.filter(Boolean).join(' · ');
  }
  if(menu==='challenge')return [originName(vm.originPreview,en),tr(menu),tr('trialRules'),jobName(preview,en,vm.originPreview),trialFocus(vm.originPreview,preview,en),tr('trialLesson'),tr('trialGrades')].join(' · ');
  if(menu==='path'||menu==='changePath'){
    const origin=s.profile.origin??0;
    const j=jobsFor(origin)[preview],cost=promotionInfo(s.profile,preview).cost;
    return [menu==='path'?trainingName(origin,en):changePathName(origin,en),jobName(preview,en,origin),
      en?j.detail:j.desc,en?j.ultDetail:j.ultDesc,pathHint(s,preview,en),
      menu==='changePath'&&cost&&preview<3&&s.profile.job>=3?tr('losePath'):'',
      menu==='changePath'?tr('keepPath'):'',pathError?tr('pathError'):''].filter(Boolean).join(' · ');
  }
  if(s.challenge&&menu==='trialWin')return [tr(menu),sealName(s.profile.origin,s.profile.job,en),tr('medal'+s.rank),
    tr('ripostes')+' '+s.ripostes,tr('returnBolt')+' '+s.returns].join(' · ');
  if(menu==='abandon')return tr('confirm');
  if(menu==='altar')return tr('altar')+' · '+tr('lock');
  if(menu==='returnDepth'){
    const parts=[tr(menu),tr('depthTip')];
    if(depthLimit(s)<3){
      const {name,risk,reward}=depthText(3,en,s);
      parts.push(name,tr('depthLock'),risk,reward);
    }
    return parts.join(' · ');
  }
  if(menu==='guide')return [tr('guide'),...Array.from({length:8},(_,i)=>tr('hint'+(i+1)))].join(' · ');
  if(menu==='map')return [tr('map'),en?roomsFor(s)[s.room].en:roomsFor(s)[s.room].name,objective(s,en)].join(' · ');
  if(menu==='refine'){
    const info=jadeInfo(s.profile,selected),item=AMULETS[selected];
    return [tr('refine'),en?item.en:item.name,en?info.detail:info.desc,en?info.nextDetail:info.nextDesc,
      tr('price')+' '+info.cost,tr('balance')+' '+s.profile.gold,tr(refineError?'refineError':info.affordable?'permanent':'short')].join(' · ');
  }
  if(menu==='bag')return [tr('bag'),tr('gold')+' '+s.profile.gold,tr('potion')+' '+s.player.potions].join(' · ');
  return tr(menu);
}

// The canvas owns keyboard focus. Egret projects the same menu targets to assistive technology.
export function accessibility(game,hud,dispatch){
  const {canvas,scope}=game;
  const tree=scope.use(createUiSemantics());
  const frame=game.ui.addChild(scope.use(new Sprite()));
  frame.touchEnabled=frame.visible=false;
  let projection,root,prior='',menu='',current,targets=[],pending=false;
  let route=0;
  try{
    const {width,height}=game.browser.screen;
    projection=scope.use(createBrowserSemantics({semantics:tree,canvas,width,height}));
  }catch(error){
    // A host without browser projection can still draw and operate its keyboard focus.
    console.warn('Menu projection unavailable',error);
  }
  function paint(){
    tree.publish();
    const target=targets.find(b=>b.id===current);
    frame.visible=!!target;
    if(!target)return;
    const {x,y,width,height}=target.bounds;
    frame.x=game.screen.x;frame.y=game.screen.y;
    const g=frame.graphics;
    g.clear();
    g.lineStyle(6,0x041622,.96).drawRect(x,y,width,height);
    g.lineStyle(3,0x84fff2,1).drawRect(x,y,width,height).lineStyle(0);
  }
  function clear(){
    if(current){current=undefined;paint()}
  }
  // D-pad and arrow keys follow the visible grid. Tab keeps reading
  // order and the same ten buttons as the assistive technology projection.
  function navigate(dir,vertical=false,tab=false){
    const index=targets.findIndex(b=>b.id===current),n=targets.length;
    let next=index<0?(dir>0?0:n-1):(index+dir+n)%n;
    if(menu==='pause'&&vertical&&index>=0){
      // Left/right and Tab visit every control. Up/down move by row,
      // so adding a second column never changes the route to Quit.
      const rows=[...new Set(targets.map(b=>b.bounds.y))];
      const row=rows.indexOf(targets[index].bounds.y);
      const y=rows[(row+dir+rows.length)%rows.length];
      const right=targets[index].bounds.x+targets[index].bounds.width/2>game.browser.screen.safe.x+game.browser.screen.safe.width/2+1;
      next=right?targets.findLastIndex(b=>b.bounds.y===y):targets.findIndex(b=>b.bounds.y===y);
    }
    if(menu==='hunt'&&!tab){
      const key=current?.slice(menu.length+1);
      let to;
      if(!key)to='route'+route;
      else if(key==='back'||key==='chase'){
        to=vertical&&(key==='chase'?dir>0:dir<0)?(dir>0?'back':'chase'):'route'+route;
      }else{
        const i=Number(key.at(-1)),cols=huntColumns(hud.w,hud.h),row=i-i%cols,v=i+cols*dir;
        to=vertical?(v<0?'back':v>=10?'chase':'route'+v):'route'+(row+(i+dir+cols)%cols);
      }
      next=targets.findIndex(b=>b.id==='hunt-'+to);
    }
    if(next>=0)tree.perform(targets[next].id,'focus');
  }
  // Consume only menu navigation before Play reads its generic Enter/Space shortcuts.
  // Combat retains movement, interact, dodge and both halves of Tab-to-map.
  function keydown(e){
    if(!menu||pending||!targets.length||e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return;
    const key=e.code;
    if(key==='Tab'&&menu==='map')return;
    // A numbered shortcut selects a route directly. The next Enter starts
    // that route even if the focus ring was on another final foe.
    if(menu==='hunt'&&/^Digit[0-9]$/.test(key)){clear();return}
    if(current&&(key==='Enter'||key==='Space')){
      e.preventDefault();
      if(!e.repeat)tree.perform(current,'activate');
      return;
    }
    const dir=key==='Tab'?(e.shiftKey?-1:1):
      key==='ArrowUp'||key==='ArrowLeft'?-1:key==='ArrowDown'||key==='ArrowRight'?1:0;
    if(!dir)return;
    const index=targets.findIndex(b=>b.id===current),n=targets.length;
    // On the title screen allow Tab to leave the canvas at either end.
    if(menu==='title'&&key==='Tab'&&current&&(index+dir<0||index+dir>=n))return;
    e.preventDefault();
    navigate(dir,key==='ArrowUp'||key==='ArrowDown',key==='Tab');
  }
  canvas.addEventListener('keydown',keydown,true);
  canvas.addEventListener('blur',clear);
  const stop=game.browser.pointer.observe(({kind})=>{if(kind==='begin'&&menu){pending=true;clear()}});
  scope.use({dispose(){
    stop();
    canvas.removeEventListener('keydown',keydown,true);
    canvas.removeEventListener('blur',clear);
  }});

  function update(vm){
    pending=false;
    const next=vm.panel||(vm.title?'title':'');
    if(!next&&!menu)return;
    const {width,height,safe}=game.browser.screen;
    const slots=next==='origins'?originRevision(vm):next==='challenge'?vm.originPreview:'';
    route=vm.route??0;
    const revision=[next,vm.lens?.clean,vm.s.profile.origin,slots,vm.s.profile.conquest,vm.volume,vm.s.trail,vm.s.profile.pact,vm.s.profile.fragments,vm.entry,vm.s.profile.codex,vm.s.chapter,vm.destination,vm.s.profile.dust,vm.en,vm.preview,vm.pathError,vm.s.profile.job,vm.s.profile.xp,vm.selected,vm.refineError,vm.s.profile.gold,vm.s.profile.jade,vm.degraded,vm.muted,vm.hasSave,vm.s.profile.equipped,
      route,vm.originPreview,vm.s.hunt?.leg,vm.s.hunt?.offers,vm.s.hunt?.gifts,vm.awardState,
      vm.s.profile.forge?.rev,vm.shop?.id,vm.shop?.page,vm.shop?.quote?.op,vm.shop?.quote?.feed,vm.shop?.error,
      vm.s.runes?.picks,vm.s.runes?.total,vm.s.profile.clears,width,height,safe.x,safe.y,safe.width,safe.height].join('|');
    if(prior===revision)return;
    prior=revision;
    root?.remove();
    targets=[];
    if(next!==menu)current=undefined;
    menu=next;
    if(!menu){paint();return}
    projection?.sync({width,height});
    const origin=['origins','challenge','hunt','blessing'].includes(menu)?0:vm.s.profile.origin;
    const name=skillCopy(menuName(menu,vm),origin,vm.en),modal=menu!=='title';
    root=tree.add({id:menu,role:modal?'dialog':'group',
      describe:()=>({name,bounds:safe,...(modal?{modal:true}:{})})});
    const scale=safe.width/hud.w;
    // The pause and guide panels show two ways back. Use their large labelled target once.
    for(const [key,b] of new Map(hud.buttons.map(b=>[b.id,b]))){
      const id=menu+'-'+key,label=skillCopy(buttonName(key,menu,vm),origin,vm.en);
      const bounds={x:safe.x+(b.x-b.width/2)*scale,y:safe.y+(b.y-b.height/2)*scale,
        width:b.width*scale,height:b.height*scale};
      targets.push({id,bounds});
      tree.add({id,parent:menu,role:'button',
        describe:()=>({name:label,bounds,focused:current===id}),
        onFocus(){current=id;paint()},
        onActivate(){
          if(pending)return;
          pending=true;
          if(menu==='hunt'&&current===id&&key.startsWith('route')){
            current='hunt-chase';
            paint();
          }
          dispatch(key);
        }
      });
    }
    if(current&&!targets.some(b=>b.id===current))current=undefined;
    paint();
  }
  // The same semantic targets and focus ring serve the controller in the satchel.
  update.pad=keys=>{
    const dir=keys.pressed('pad:left','pad:up')?-1:keys.pressed('pad:right','pad:down')?1:0;
    const activate=keys.pressed('pad:a');
    if(!dir&&!activate)return false;
    // Preserve A to resume or retry until the user explicitly moves focus.
    if(!dir&&!current&&['pause','stream','inscribe','altar','returnDepth','map','hunt'].includes(menu))return false;
    if(pending||!targets.length)return true;
    if(activate&&current)tree.perform(current,'activate');
    else navigate(dir||1,keys.pressed('pad:up','pad:down'));
    return true;
  };
  return update;
}
