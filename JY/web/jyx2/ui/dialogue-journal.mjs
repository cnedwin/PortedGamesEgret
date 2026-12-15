import { createUiScreenStack } from '@egret/engine/ui';
import { palette as C, displayFont } from './native/theme.mjs';
import { readingLabels, readingDescription, panel,column,row,label,button,scrollBody,createReadingRows,finishReadingView } from './native/reading-view.mjs';

const PAGE_SIZE=3;

// Journal records include hard wraps inserted for the original 40-unit text
// grid. Reflow just those breaks on the scroll, leaving authored newlines and
// the caller's actual records untouched.
export function reflowJournalText(text) {
  let units=0,body='';
  for(const character of text??''){
    if(units>=40){
      units=0;
      if(character==='\n')continue;
    }
    body+=character;
    units+=character.codePointAt(0)>128?2:1;
  }
  return body;
}

export function journalDescription(labels,pages,entries){
  return readingDescription(labels.journal,({portrait,tablet})=>{
    const ink=C.ink;
    const many=pages>1;
    const count=label('journal-page','',{color:C.redDim,height:23,size:15,align:'left'});
    const title=label('journal-heading',labels.journal,
      {color:ink,bold:true,fontFamily:displayFont,size:portrait||many?20:24,height:29});
    const head=column([title,count],{height:52,gap:0});
    const pager=row([
      button('journal-previous',labels.previous,{size:16}),
      button('journal-next',labels.next,{size:16})
    ],{width:portrait?'fill':232,height:48});
    const body=column([
      row([head,...(many&&!portrait?[pager]:[]),button('journal-back',labels.back,{color:C.red,width:portrait||many?78:104})],
        {height:52,align:'center'}),
      panel([],{semantic:false,height:1,color:C.line}),
      scrollBody('journal-body'),
      ...(many&&portrait?[pager]:[])
    ],{padding:portrait?23:27,gap:8});
    return panel([panel([],{name:'journal-paper',semantic:false}),body],
      {anchor:'center',width:portrait?'97%':tablet?'79%':'87%',
        height:entries===1?(portrait?378:tablet?310:257):portrait?'79%':'95%'});
  },{modal:true});
}

// The caller's existing entry array remains the sole record. No UI storage or
// extra dialogue entries are created by review, paging, rotation or reopening.
export function createDialogueJournal(entries,{game,signal,restoreFocus=()=>{},language=()=> 'zh',onError=console.error}={}){
  if(!game?.show||!Array.isArray(entries))throw new TypeError('Native game and journal entries required');
  const stack=createUiScreenStack({onError});
  const owner=game.scope.use(game.engine.createScope());
  let current,closed=false,sequence=0;
  const report=error=>{try{onError(error)}catch{/* Diagnostic only. */}};
  const dismiss=()=>{if(current)void stack.back().catch(report)};
  function close(){dismiss();}
  function show(){
    if(current||closed||!entries.length)return;
    const labels=readingLabels(language());
    const snapshot=entries.map(({speaker,text})=>({heading:speaker,body:reflowJournalText(text)}));
    const pages=Math.ceil(snapshot.length/PAGE_SIZE);
    const scope=owner.use(game.engine.createScope());
    let page=pages-1,view;
    const reading=createReadingRows({game,scope,body:'journal-body',
      rows:()=>snapshot.slice(page*PAGE_SIZE,(page+1)*PAGE_SIZE),language,onError,fontSize:19,lineHeight:24});
    const move=delta=>{
      const selected=Math.max(0,Math.min(pages-1,page+delta));
      if(selected===page||!view)return;
      page=selected;view.refresh();reading.render(view,{toEnd:delta>0});
    };
    let ended=false;
    const screen={id:'dialogue-journal-'+(++sequence),layer:'modal',back:'close',open(context){
      if(closed||signal?.aborted){context.close();return}
      const description=journalDescription(labels,pages,snapshot.length);
      view=game.show(description,{initialFocus:'journal-back',dismiss:()=>context.close(),bind:{
        'journal-page':{text:()=>`${labels.page} ${page+1} / ${pages}`},
        ...(pages>1?{
          'journal-previous':{disabled:()=>page===0,tap:()=>move(-1)},
          'journal-next':{disabled:()=>page===pages-1,tap:()=>move(1)}
        }:{}),
        'journal-back':{tap:()=>context.close()}
      },built(v){
        const reflow=()=>reading.render(v,{toEnd:page===pages-1});
        finishReadingView(v,description,'journal-paper',reflow);
        reflow();
      }});
      return view;
    }};
    current={screen};
    void stack.open(screen).catch(report).finally(()=>{
      if(ended)return;ended=true;
      reading.close();scope.dispose();
      if(current?.screen===screen)current=undefined;
      if(!closed){restoreFocus();game.invalidate();}
    });
  }
  function dispose(){
    if(closed)return;closed=true;
    signal?.removeEventListener('abort',dispose);
    void stack.dispose().catch(report).finally(()=>owner.dispose());
  }
  signal?.addEventListener('abort',dispose,{once:true});
  if(signal?.aborted)dispose();
  return {
    get open(){return Boolean(current)},get hasEntries(){return entries.length>0},
    record(speaker,text){entries.push({speaker,text});if(entries.length>60)entries.shift();},
    show,close,dispose,
    // Only legacy command bridges call this. Native modal Escape/pad-B uses
    // the engine dismiss binding and is consumed before gameplay input.
    handleKey(code,repeat){if(!current)return false;if(!repeat&&code==='Escape')dismiss();return true;}
  };
}
