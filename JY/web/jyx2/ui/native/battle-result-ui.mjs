// Generic native encounter result. The game computes settlement, rewards,
// progression and persistence; this adapter displays its supplied copy only.
import {createUiScreenStack} from '@egret/engine/ui';
import {skin,metrics,displayFont} from './theme.mjs';
import {battleInk as C} from './battle-ink.mjs';
import {battleWords,finishBattlePaper} from './battle-ui.mjs';

const string=value=>value===undefined||value===null?'':String(value);
function linesOf(text,width=16.5){
  const lines=[];
  for(const source of string(text).split(/\r?\n/u)){
    const first=lines.length;
    let line='',units=0;
    const tokens=source.match(/[a-z0-9][a-z0-9'_-]*|\p{Script=Han}{2,8}(?=[;:,.!?])|\s+|./giu)??[];
    const count=token=>Array.from(token).reduce((sum,char)=>sum+(/[\x20-\x7e]/u.test(char)?0.55:1),0);
    for(const token of tokens){
      const chunks=count(token)>width?Array.from(token):[token];
      for(const chunk of chunks){
        const cost=count(chunk);
        if(units+cost>width&&line.trim()&&!/^[，。；：、！？,.;:!?]/u.test(chunk)){lines.push(line.trim());line='';units=0}
        if(!line&&chunk.trim()==='')continue;
        line+=chunk;units+=cost;
      }
    }
    // Give a short Chinese sentence ending its full clause when it fits.
    if(lines.length>first&&/^[\p{Script=Han}]{1,3}[。！？]$/u.test(line.trim())){
      const previous=lines.at(-1),pause=previous.lastIndexOf('，')+1;
      if(pause>1&&count(previous.slice(pause)+line)<=width){
        lines[lines.length-1]=previous.slice(0,pause);
        line=previous.slice(pause)+line;
      }
    }
    if(line.trim())lines.push(line.trim());
  }
  return lines;
}
export function normalizeResultCopy(value={},W=battleWords()){
  const rawEntries=Array.isArray(value.entries)?value.entries:
    string(value.summary).split(/\s*·\s*/u).filter(Boolean);
  const entries=rawEntries.flatMap(entry=>typeof entry==='string'?[entry]:
    entry&&typeof entry==='object'?[entry.title,entry.detail].filter(text=>text!==undefined&&text!==null).map(string):[string(entry)]);
  const title=string(value.title)||(value.won===true?W.victory:value.won===false?W.defeat:W.confirm);
  const detail=string(value.detail);
  return {won:value.won,title,detail,entries,
    lines:entries.flatMap(text=>linesOf(text)),detailLines:linesOf(detail)};
}
const F='fill',B=metrics.target;
const panel=(children,opts={})=>({type:'panel',width:F,height:F,children,...opts});
const col=(children,opts={})=>panel(children,{layout:'column',gap:7,align:'stretch',...opts});
const text=(name,value,opts={})=>({type:'text',name,text:value,width:F,height:29,color:C.cream,size:18,...opts});
function resultRows(result,upright){
  // Keep rewards distinct from the return/save note and use the width of the
  // current variant. The same translated strings may contain original names.
  // Wrapped rows are decorative, unbound leaves. Their count changes on rotation,
  // so keep only the parent named in the shared view contract.
  const lines=result.entries.flatMap(entry=>linesOf(entry,upright?15:26));
  return [
    ...lines.map(line=>text(undefined,line,{height:29,align:'center',size:18,color:C.cream})),
    ...(lines.length&&result.detail?[panel([],{semantic:false,height:1,color:C.edge,alpha:.28})]:[]),
    ...linesOf(result.detail,upright?16:27).map(line=>text(undefined,line,
      {height:22,color:C.muted,size:15,align:'center'}))
  ];
}
export function buildBattleResult(W=battleWords(),result=normalizeResultCopy({},W)){
  // A short receipt should leave the battlefield visible in portrait. Large
  // parties and crafting lists can still scroll without hiding Continue.
  const receiptHeight=Math.min(430,Math.max(300,205+27*(result.lines.length+result.detailLines.length)));
  const build=profile=>col([
    text('result-title',result.title,{height:51,size:profile.upright?31:35,fontFamily:displayFont,align:'center',
      color:result.won===false?C.hp:C.gold}),
    panel([],{semantic:false,width:'40%',height:1,color:C.edge,alpha:.43}),
    col(resultRows(result,profile.upright),{name:'result-scroll',scroll:'vertical',height:F,padding:6,gap:3}),
    {type:'button',name:'continue',text:W.continue,width:194,height:B,color:C.gold,textColor:C.night,size:18}
  ],{name:'battle-paper',anchor:'center',width:profile.width,height:profile.height,padding:20,gap:6,align:'center'});
  return {label:result.title,area:'safe',skin:{...skin,radius:7},modal:true,
    root:build({width:'74%',height:'86%'}),portrait:build({width:'94%',height:receiptHeight,upright:true}),
    tablet:build({width:560,height:receiptHeight}),tabletPortrait:build({width:'86%',height:receiptHeight,upright:true})};
}

export function createBattleResultUi(game,{
  signal,language=()=> 'zh',labels,onContinue,restoreFocus=()=>{},stack:injectedStack,onError=()=>{}
}={}){
  if(typeof onContinue!=='function')throw new TypeError('result continuation callback required');
  const words=()=>battleWords(typeof language==='function'?language():language,typeof labels==='function'?labels():labels);
  const stack=injectedStack??createUiScreenStack({onError});
  let current,sequence=0,disposed=false;
  const report=error=>{try{onError(error)}catch{/* Optional diagnostics never control result settlement. */}};
  function settle(op,continued){
    if(op.closing)return false;
    op.closing=true;
    if(op.context)op.context.close(Boolean(continued));
    else void stack.close(op.screen,Boolean(continued)).catch(report);
    return true;
  }
  function present(op){
    const description=buildBattleResult(words(),op.copy);
    return game.show(description,{built:panel=>finishBattlePaper(panel,description),
      state:()=>op.copy,gamepad:true,initialFocus:'continue',dismiss:()=>{},bind:{
        'result-title':{text:()=>op.copy.title,color:()=>op.copy.won===false?C.hp:C.gold},
        continue:{text:()=>words().continue,tap:()=>settle(op,true)}
      }
    });
  }
  function show(copy){
    if(disposed)return false;
    const W=words(),result=normalizeResultCopy(copy,W);
    if(current&&!current.closing){
      const old=current.copy;
      current.raw=copy;
      const sameRows=old.detail===result.detail&&old.entries.length===result.entries.length&&
        result.entries.every((entry,index)=>entry===old.entries[index]);
      if(sameRows&&old.won===result.won&&old.title===result.title&&current.language===W.language)return true;
      current.copy=result;
      current.language=W.language;
      if(current.view){
        // Wrapped rows differ across variants. Replace the rendered sheet,
        // retaining the modal's single completion and current stack entry.
        const previous=current.view;
        current.view=present(current);
        previous.close();
        game.invalidate?.();
      }
      return true;
    }
    const op={raw:copy,copy:result,language:W.language,closing:false};
    current=op;
    op.screen={
      id:'native-result-'+(++sequence),layer:'modal',back:'none',
      open(context){
        op.context=context;
        if(op.closing||disposed){context.close(false);return}
        op.view=present(op);
        return {
          show(){op.view.show()},hide(){op.view.hide()},
          activate(){op.view.activate()},deactivate(){op.view.deactivate()},
          close(){op.view.close()}
        };
      }
    };
    void stack.open(op.screen).then(continued=>{
      if(current!==op)return;
      current=undefined;game.invalidate?.();
      if(continued===true&&!disposed){
        try{restoreFocus()}catch(error){report(error)}
        try{void Promise.resolve(onContinue(op.raw)).catch(report)}catch(error){report(error)}
      }
    },error=>{
      if(current===op)current=undefined;
      report(error);
    });
    return true;
  }
  function hide(){
    if(!current)return false;
    return settle(current,false);
  }
  function continueResult(){
    if(!current||disposed)return false;
    return settle(current,true);
  }
  async function dispose(){
    if(disposed)return;disposed=true;
    signal?.removeEventListener('abort',abort);
    const op=current;
    if(op)settle(op,false);
    if(!injectedStack)await stack.dispose();
    else if(op)await stack.close(op.screen,false);
    current=undefined;
  }
  const abort=()=>{void dispose().catch(report)};
  if(signal?.aborted)abort();
  else signal?.addEventListener('abort',abort,{once:true});
  return {show,hide,continue:continueResult,dispose,stack,get active(){return !!current&&!disposed},getView:()=>current?.view};
}
