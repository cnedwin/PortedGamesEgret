import { displayFont } from './jyx2/ui/native/theme.mjs';
import { readingLabels, readingDescription, panel, column, row, label,
  scrollBody, createReadingRows, placeReadingArt, finishReadingView } from './jyx2/ui/native/reading-view.mjs';

// Keep the game's existing logical page boundaries. Only the visual line wrap
// and scroll extent within a page now belong to the engine.
export function paginateDialogue(text, lineSeparator = '\n') {
  const lines = [];
  let line = '';
  let units = 0;
  for (const character of text) {
    line += character;
    units += character.codePointAt(0) > 128 ? 2 : 1;
    if (units >= 40) {
      lines.push(line);
      line = '';
      units = 0;
    }
  }
  if (line || !lines.length) lines.push(line);
  const pages = [];
  for (let index = 0; index < lines.length; index += 4) {
    pages.push(lines.slice(index, index + 4).join(lineSeparator));
  }
  return pages;
}

export function dialogueDescription(L,{portrait,heading,index,pages}) {
  return readingDescription(L.dialogue,({portrait:upright,tablet})=>{
    const size=upright?64:tablet?110:96;
    const image=panel([],{name:'dialogue-art',width:portrait?size:1,height:portrait?size:1,
      visible:portrait,semantic:false});
    const title=label('dialogue-speaker',heading||L.dialogue,
      {height:26,size:tablet?22:20,fontFamily:displayFont,bold:true,color:0xf3d7a6});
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
        size:15,color:0xf1d9ac,semantic:false})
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
  async function talk({text:content,head,style,voice,item,speakerName:overrideName}){
    checkOpen();
    if(active)throw new Error('Another dialogue is already active');
    active=true;
    try{
      const portrait=head>=0&&style!==2&&style!==3?await loadPortrait(head):undefined;
      checkOpen();
      const art=item??portrait;
      const heading=!item&&head>=0?overrideName??speakerName?.(head):undefined;
      const pages=paginateDialogue(content);
      // Preserve the original page boundaries for voices, skips and journal entries.
      // Only the visual paragraph flows to the available width without hard 20-glyph breaks.
      const flowing=paginateDialogue(content,'');
      for(let index=0;index<pages.length;index++){
        checkOpen();
        const pageText=pages[index], labels=readingLabels(language());
        const child=owned.use(engine.createScope());
        const reading=createReadingRows({game,scope:child,body:'dialogue-body',rows:()=>[{body:flowing[index]}],language,onError,
          fontSize:18,lineHeight:23});
        let view;
        let ended=false;
        const page={close(){if(ended)return;ended=true;reading.close();view?.close();child.dispose();}};
        current=page;
        try{
          const description=dialogueDescription(labels,{portrait:Boolean(art),heading,index,pages:pages.length});
          function syncTools(v){
            v.get('dialogue-history').alpha=onJournal&&canJournal()?1:.47;
            v.get('dialogue-skip-read').alpha=onSkipRead&&canSkipRead()?1:.47;
          }
          view=game.show(description,{
            bind:{
              'dialogue-page':{text:()=>`${index+1} / ${pages.length}`+(view?.scroll('dialogue-body').maximum>5?' · '+labels.scroll:'')},
              'dialogue-copy':{pointerOnly:true,tap(){
                if(!waiter)return;
                const body=view.scroll('dialogue-body');
                if(body.maximum-body.offset>5){body.page(1);return;}
                acknowledge(false);
              }},
              'dialogue-continue':{disabled:()=>!waiter,tap:()=>acknowledge(false)},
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
  return {talk,prepareSkin:()=>Promise.resolve(),confirm:()=>acknowledge(false),skip:()=>acknowledge(true),close,
    get waiting(){return waiter!==undefined},get presenting(){return active}};
}
