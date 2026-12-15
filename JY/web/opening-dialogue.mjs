import { palette as C, displayFont } from './jyx2/ui/native/theme.mjs';
import { readingLabels, readingDescription, panel, column, row, label, button,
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

export function dialogueDescription(L,{portrait,right,heading,index,pages}) {
  return readingDescription(L.dialogue,({portrait:upright,tablet})=>{
    const size=upright?66:94;
    const image=panel([],{name:'dialogue-art',width:portrait?size:1,height:portrait?size:1,
      visible:portrait,semantic:false});
    const title=label('dialogue-speaker',heading||L.dialogue,
      {height:25,size:20,fontFamily:displayFont,bold:true,color:C.gold});
    const count=label('dialogue-page',`${index+1} / ${pages}`,
      {height:23,color:C.muted,size:14,align:'right',width:upright?'fill':122});
    const headingRow=row([panel([],{width:4,height:16,color:C.red,semantic:false}),title],
      {height:25,gap:8,align:'center'});
    const text=scrollBody('dialogue-body');
    const secondary=(name,caption)=>button(name,caption,{color:C.card,size:15});
    const review=secondary('dialogue-history',L.historyShort);
    const skip=secondary('dialogue-skip-read',L.skipReadShort);
    const proceed=button('dialogue-continue',L.continue,{color:C.red,size:19});
    const words=column([row([headingRow,count],{height:25,align:'center'}),text],{gap:2});
    const content=upright?
      column([
        row([image,column([headingRow,{...count,align:'left'}],{height:52,gap:3})],
          {height:portrait?size:52,gap:portrait?12:0,align:'center'}),
        text,row([review,skip,proceed],{height:48,gap:6})
      ],{padding:10,gap:7}):
      row([
        ...(right?[words,image]:[image,words]),
        column([row([review,skip],{height:48,gap:5}),proceed],{width:168,height:101,gap:5})
      ],{padding:7,gap:11,align:'center'});
    return panel([
      panel([],{name:'dialogue-band',semantic:false}),content
    ],{anchor:'bottom',y:upright?9:5,width:tablet?'90%':'97%',
      height:upright?(portrait?273:259):tablet?144:123});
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
          const description=dialogueDescription(labels,{portrait:Boolean(art),right:style===1||style===4,heading,index,pages:pages.length});
          view=game.show(description,{
            bind:{
              'dialogue-page':{text:()=>`${index+1} / ${pages.length}`+(view?.scroll('dialogue-body').maximum>5?' · '+labels.scroll:'')},
              'dialogue-continue':{disabled:()=>!waiter,tap:()=>acknowledge(false)},
              'dialogue-history':{label:()=>labels.history,disabled:()=>!waiter||!onJournal||!canJournal(),tap:()=>{if(waiter&&canJournal())onJournal?.();}},
              'dialogue-skip-read':{label:()=>labels.skipRead,disabled:()=>!waiter||!onSkipRead||!canSkipRead(),tap:()=>{if(waiter&&canSkipRead())onSkipRead?.();}}
            },
            built(v){
              finishReadingView(v,description,'dialogue-band',()=>reading.render(v));
              placeReadingArt(v,'dialogue-art',art);
              reading.render(v);
            }
          });
          // A turn during preparation supersedes the view's text revision.
          // Wait for the replacement instead of cancelling the caller's message.
          const textNames=['dialogue-speaker','dialogue-page','dialogue-continue','dialogue-history','dialogue-skip-read'];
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
            view.refresh();view.focus('dialogue-continue');requestFrame();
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
