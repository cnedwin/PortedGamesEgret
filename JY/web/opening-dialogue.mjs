import { displayFont } from './jyx2/ui/native/theme.mjs';
import { readingLabels, readingDescription, panel, column, row, label,
  scrollBody, createReadingRows, placeReadingArt, finishReadingView } from './jyx2/ui/native/reading-view.mjs';

// Keep the script's command count, acknowledgement and voice boundaries.
// A legacy row is 40 units. Wrap the journal *after* choosing the page break
// so it can still distinguish synthetic wraps from authored line breaks.
function legacyRows(text) {
  const lines=[];
  let line='',units=0;
  for (const character of text) {
    line+=character;
    units+=character.codePointAt(0)>128?2:1;
    if (units>=40) {lines.push(line);line='';units=0;}
  }
  if (line||!lines.length) lines.push(line);
  return lines;
}

export function paginateDialogue(text, lineSeparator='\n') {
  let lines=legacyRows(text);
  const pages=[];
  // Keep the original four-row page budget. Try a sentence, a clause,
  // then a word boundary before cutting the line at its full length.
  while (lines.length>4) {
    const remaining=Math.ceil(lines.length/4)-1;
    const tail=lines.join(''),limit=lines.slice(0,4).join('').length;
    let next;
    for (const boundary of [
      /(?:[。！？．…]+[」』）”’]*|[.!?]+["'”’)]*(?=\s|$))[ \t]*/gu,
      /(?:[，、；：]|[,;:](?=\s))[ \t]*/gu,
      /\s+/gu
    ]) {
      for (const stop of Array.from(tail.slice(0,limit+1).matchAll(boundary)).reverse()) {
        const cut=stop.index+stop[0].length;
        if (cut>limit || cut<limit*.4 || tail.length-cut<10) continue;
        const last=legacyRows(tail.slice(cut));
        if (last.length>remaining*4) break;
        pages.push(legacyRows(tail.slice(0,cut)).join(lineSeparator));
        next=last;
        break;
      }
      if(next)break;
    }
    if(next){lines=next;continue;}
    const count=lines.length===5 && [...lines.at(-1)].length<=9 ? 3 : 4;
    pages.push(lines.splice(0,count).join(lineSeparator));
  }
  pages.push(lines.join(lineSeparator));
  return pages;
}

// Count only visible dialogue, excluding animation, sound and script commands.
// Read-through skips still use the original command indices.
export function openingProgress(commands) {
  const offsets=new Map();
  let total=0;
  for (const [index,{name,args}] of commands.entries()) {
    if (name!=='Talk') continue;
    offsets.set(index,total);
    total+=paginateDialogue(args[0]).length;
  }
  return index=>offsets.has(index)?{offset:offsets.get(index),total}:undefined;
}

export function dialogueDescription(L,{portrait,heading,index,pages}) {
  return readingDescription(L.dialogue,({portrait:upright,tablet})=>{
    const size=upright?64:tablet?110:96;
    const image=panel([],{name:'dialogue-art',width:portrait?size:1,height:portrait?size:1,
      visible:portrait,semantic:false});
    const title=label('dialogue-speaker',heading||L.dialogue,
      {height:26,size:tablet?23:21,fontFamily:displayFont,bold:true,color:0xf9d594});
    const count=label('dialogue-page',`${index+1} / ${pages}`,
      {height:22,color:0xd7d5cc,size:14,align:upright?'left':'right',width:upright?'fill':122});
    const text=scrollBody('dialogue-body');
    const tool=(name,caption,accessible,width)=>panel([
      label(name+'-caption',caption,{anchor:'right',x:4,width:width-34,align:'center',height:23,
        color:0xfff7e8,size:15,semantic:false})
    ],{name,role:'button',label:accessible,width,height:52});
    const controls=row([
      tool('dialogue-history',L.historyShort,L.history,90),
      tool('dialogue-skip-read',L.skipReadShort,L.skipRead,105)
    ],{name:'dialogue-tools',anchor:'top-right',x:9,y:5,width:199,height:52,gap:4});
    const proceed=panel([
      label('dialogue-next-caption',L.continue,{anchor:'bottom',y:2,align:'center',height:21,
        size:15,color:0xfff2d7,semantic:false})
    ],{name:'dialogue-continue',role:'button',label:L.continue,width:76,height:54,anchor:'bottom-right'});
    const headingRow=upright?column([title,count],{height:52,gap:1}):row([title,count],{height:26,align:'center'});
    // The transcript keeps its own semantics and the engine's vertical pan
    // capture. A tap anywhere in that area also acknowledges the current page.
    const copy=upright?
      column([row([image,headingRow,proceed],{height:size,gap:portrait?10:0,align:'center'}),text],
        {name:'dialogue-copy',padding:14,gap:7}):
      row([image,column([headingRow,text],{gap:2}),proceed],
        {name:'dialogue-copy',padding:8,gap:portrait?13:6,align:'center'});
    const lower=panel([panel([],{name:'dialogue-band',semantic:false}),copy],
      {anchor:'bottom',width:'fill',height:upright?234:tablet?153:126});
    return panel([controls,lower]);
  });
}

/** Presentation adapter. The event interpreter, choice outcomes, voice cues and
 * persistence still live with the caller. A page is acknowledged only after its
 * paragraph is prepared and the caller's accepted-frame barrier has completed.
 */
export function createOpeningDialogue({game,engine=game?.engine,scope=game?.scope,requestFrame=()=>game.invalidate(),
  presentFrame=async()=>{},loadPortrait=async()=>undefined,speakerName,onPage,language=()=> 'zh',
  onJournal,canJournal=()=>true,canSkipRead=()=>false,onSkipRead,onAcknowledge,onError=console.error}={}) {
  if(!game?.show||!engine||!scope)throw new TypeError('Native Play game and scope required');
  const owned=scope.use(engine.createScope());
  let waiter,active=false,closed=false,current;
  const closedError=new DOMException('Dialogue closed','AbortError');
  const checkOpen=()=>{if(closed||owned.signal.aborted)throw closedError;};
  function abortWait(){
    if(closed)return;
    closed=true;
    current?.close();current=undefined;
    const pending=waiter;waiter=undefined;
    pending?.reject(closedError);
  }
  function close(){if(closed)return;abortWait();owned.dispose();}
  owned.signal.addEventListener('abort',abortWait,{once:true});
  function acknowledge(skip){
    if(!waiter||closed)return false;
    const pending=waiter;waiter=undefined;
    pending.resolve(skip);
    onAcknowledge?.({skip});
    return true;
  }
  function closePage(){current?.close();current=undefined;}
  async function talk({text:content,head,style,voice,item,speakerName:overrideName,progress}){
    checkOpen();
    if(active)throw new Error('Another dialogue is already active');
    active=true;
    try{
      const portrait=head>=0&&style!==2&&style!==3?await loadPortrait(head):undefined;
      checkOpen();
      const art=item??portrait;
      const heading=!item&&head>=0?overrideName??speakerName?.(head):undefined;
      const pages=paginateDialogue(content);
      // Keep display and review in lockstep.
      // Only the visual paragraph flows to the available width without hard 20-glyph breaks.
      const flowing=paginateDialogue(content,'');
      for(let index=0;index<pages.length;index++){
        checkOpen();
        const pageText=pages[index], labels=readingLabels(language());
        const count=progress
          ? (language()==='en'?'Intro ':'序章 ')+(progress.offset+index+1)+'/'+progress.total
          : (index+1)+' / '+pages.length;
        const child=owned.use(engine.createScope());
        const reading=createReadingRows({game,scope:child,body:'dialogue-body',rows:()=>[{body:flowing[index]}],language,onError,
          fontSize:18,lineHeight:23});
        let view;
        let ended=false;
        const hasMore=()=>{
          const body=view?.scroll('dialogue-body');
          return body && body.maximum-body.offset>5;
        };
        const page={
          // Only return true for an actual acknowledgement. The caller
          // uses it to leave the script's waiting state.
          advance(){
            if(!waiter||ended)return false;
            if(!hasMore())return acknowledge(false);
            view.scroll('dialogue-body').page(1);
            view.refresh();
            requestFrame();
            return false;
          },
          focusContinue(){ if (waiter && !ended) view?.focus('dialogue-continue'); },
          close(){if(ended)return;ended=true;reading.close();view?.close();child.dispose();}};
        current=page;
        try{
          const description=dialogueDescription(labels,{portrait:Boolean(art),heading,index,pages:pages.length});
          function syncTools(v){
            v.get('dialogue-history').alpha=onJournal&&canJournal()?1:.47;
            v.get('dialogue-skip-read').alpha=onSkipRead&&canSkipRead()?1:.47;
          }
          view=game.show(description,{
            bind:{
              'dialogue-page':{text:()=>count+(hasMore()?(progress?' ↓':' · '+labels.scroll):'')},
              'dialogue-copy':{pointerOnly:true,tap:page.advance},
              'dialogue-continue':{disabled:()=>!waiter,tap:page.advance},
              'dialogue-history':{label:()=>labels.history,disabled:()=>!waiter||!onJournal||!canJournal(),tap:()=>{if(waiter&&canJournal())onJournal?.();}},
              'dialogue-skip-read':{label:()=>labels.skipRead,disabled:()=>!waiter||!onSkipRead||!canSkipRead(),tap:()=>{if(waiter&&canSkipRead())onSkipRead?.();}}
            },
            built(v){
              finishReadingView(v,description,'dialogue-band',()=>reading.render(v));
              syncTools(v);
              placeReadingArt(v,'dialogue-art',art);
              reading.render(v);
            }
          });
          // A turn during preparation supersedes the view's text revision.
          // Wait for the replacement instead of cancelling the caller's message.
          const textNames=['dialogue-speaker','dialogue-page','dialogue-next-caption','dialogue-history-caption','dialogue-skip-read-caption'];
          for(;;){
            await reading.ready();checkOpen();
            view.refresh();
            const layout=view.get('dialogue-body');
            const jobs=textNames.map(name=>view.textReady(name));
            try{await Promise.all(jobs.filter(Boolean));}
            catch(error){
              checkOpen();
              if(error?.name==='AbortError'&&(layout!==view.get('dialogue-body')||jobs.some((job,i)=>job!==view.textReady(textNames[i]))))continue;
              throw error;
            }
            if(layout===view.get('dialogue-body'))break;
          }
          requestFrame();await presentFrame();checkOpen();
          const skipped=await new Promise((resolve,reject)=>{
            waiter={resolve,reject};
            onPage?.({text:pageText,speaker:heading??overrideName??speakerName?.(head),head,style,voice,page:index+1,pages:pages.length});
            view.refresh();
            syncTools(view);
            if(game.device!=='touch'&&game.device!=='mouse')view.focus('dialogue-continue');
            requestFrame();
          });
          if(skipped)return false;
        }finally{
          waiter=undefined;
          if(current===page)closePage();else page.close();
        }
      }
      return true;
    }finally{
      active=false;
      if(!closed)requestFrame();
    }
  }
  return {talk,focusContinue:()=>current?.focusContinue(),prepareSkin:()=>Promise.resolve(),confirm:()=>current?.advance()??false,skip:()=>acknowledge(true),close,
    get waiting(){return waiter!==undefined},get presenting(){return active}};
}
