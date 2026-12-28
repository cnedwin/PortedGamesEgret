// Native reading controls shared by live messages and review lists. The caller
// supplies every word and portrait; this module owns only presentation.
import { Bitmap, Sprite } from '@egret/engine';
import {silk,lozenge,lacquer,cloud} from './inkwork.mjs';
import { palette as C, skin, displayFont, finishView, fitDecoration, drawIcon } from './theme.mjs';

export const readingLabels = language => (language === 'en' ? {
  dialogue:'Dialogue', continue:'Continue', history:'Review dialogue', skipRead:'Skip read dialogue',
  historyShort:'Review',skipReadShort:'Skip read',scroll:'Scroll ↓', journal:'Dialogue journal', previous:'Previous page', next:'Next page', back:'Back', page:'Page'
} : {
  dialogue:'對話', continue:'繼續', history:'對話回看', skipRead:'跳過已讀',
  historyShort:'回看',skipReadShort:'跳過已讀',scroll:'滑動 ↓', journal:'對話回看', previous:'上一頁', next:'下一頁', back:'返回', page:'頁次'
});
const fill = 'fill';
export const panel = (children, options = {}) => ({type:'panel', width:fill, height:fill, children, ...options});
export const column = (children, options = {}) => panel(children, {layout:'column', gap:6, ...options});
export const row = (children, options = {}) => panel(children, {layout:'row', gap:7, ...options});
export const label = (name, text, options = {}) => ({type:'text', name, text, width:fill, height:28,
  align:'left', size:18, color:C.cream, ...options});
export const button = (name, text, options = {}) => panel([
  label(name+'-caption',text,{anchor:'center',align:'center',height:26,size:options.size??17,
    fontFamily:displayFont,color:C.ink,bold:true,semantic:false})
],{name,role:'button',label:text,width:options.width??fill,height:52});
export const scrollBody = name => column([], {name, scroll:'vertical', height:fill, gap:12, padding:0});

export function readingDescription(heading, build, options = {}) {
  const profiles={root:{portrait:false,tablet:false}, portrait:{portrait:true,tablet:false},
    tablet:{portrait:false,tablet:true}, tabletPortrait:{portrait:true,tablet:true}};
  return {label:heading,area:'safe',skin:options.modal?{...skin,dim:.83}:skin,...options,
    ...Object.fromEntries(Object.entries(profiles).map(([name,profile])=>[name,build(profile)]))};
}

// The old script uses U+FF0E for both stops and runs of dots. Egret treats
// that character as a normal wide glyph, so a pause can straddle two lines.
// Use measured soft wraps only. The original text stays in the semantic
// label and the journal, and a resize always starts from that same source.
function readingBreaks(text,metrics,tailOnly=false) {
  const lines=metrics?.lines;
  if(!lines || lines.length<2)return text;
  for(let i=tailOnly?lines.length-1:1;i<lines.length;i++){
    const prev=lines[i-1],line=lines[i];
    if(prev.end!==line.start)continue; // authored newline
    const splitDots=text[line.start]==='．';
    const shortTail=i===lines.length-1 && line.width<metrics.width*.25;
    if(tailOnly && !shortTail)continue;
    if(!splitDots && !shortTail)continue;
    const before=text.slice(prev.start,prev.end);
    const stops=Array.from(before.matchAll(/[，。！？；：、]+[」』）”’]*/gu));
    // Move a complete clause to a short last line. Pick the earliest
    // natural pause that leaves at least half of the previous line filled.
    const stop=shortTail
      ? stops.find(m=>m.index+m[0].length>=before.length*.5)
      : stops.at(-1);
    let cut=stop && stop.index+stop[0].length;
    if(!cut || cut===before.length || cut<before.length*.5){
      if(!splitDots)continue;
      // Carry the last word with the pause even without a nearby comma.
      cut=before.search(/\p{Script=Han}{1,2}．*$/u);
      if(cut<=0)continue;
    }
    // The rest will wrap differently after this change. Reusing further
    // break positions from the old layout can create a one-glyph line.
    const at=prev.start+cut;
    return text.slice(0,at)+'\n'+text.slice(at);
  }
  return text;
}

// Each replacement installs only measured native paragraph displays, and every
// asynchronous result belongs to the current view generation. Keep the shared
// browser provider/cache inside Play; do not duplicate canvas text raster code.
export function createReadingRows({game,scope,body='reading-body',rows,language=()=> 'zh',onError=console.error,fontSize=22,lineHeight=29}) {
  let generation=0,closed=false,pending=Promise.resolve(false),revision=0;
  const scopes=new Set();
  function report(error){try{onError(error)}catch{/* Keep diagnostics out of UI control flow. */}}
  function render(view,{toEnd=false}={}){
    if(closed||scope.signal.aborted)return Promise.resolve(false);
    const token=++generation;

    const child=scope.use(game.engine.createScope());
    scopes.add(child);
    const alive=()=>!closed&&token===generation&&!child.signal.aborted;
    const bounds=view.rect(body);
    const width=Math.max(1,Math.floor(bounds.width-4));
    // Four short lines fit a narrow landscape page. Leave broad screens and
    // portrait at the full reading size. Keep one native raster per paragraph.
    const compact=body==='dialogue-body'&&bounds.height<95&&width<510;
    // 28 full-width glyphs per line leave room for punctuation over three
    // lines. At the smallest width the fourth line takes the remainder.
    const size=compact?Math.max(16,Math.min(18,Math.floor(width/26))):fontSize;
    const leading=compact?20:lineHeight;
    const journal=body==='journal-body';
    const ink=journal?C.ink:0xfff8ed;
    const source=rows().map(entry=>({heading:entry.heading??'',body:entry.body??''}));
    const currentPage=++revision;
    const job=(async()=>{
      const visuals=await Promise.all(source.map(async entry=>{
        const paragraph=await game.browser.createParagraphLabel({scope:child,text:entry.body,width,
          fontFamilies:displayFont.split(', '),fontSize:size,lineHeight:leading,
          // Leave ink around full-width punctuation when a CJK fallback has
          // a narrower measured edge. The native shadow also lifts pale text.
          shadow:{color:journal?0x96703c:0x100b05,alpha:journal ? .12 : .64,offsetX:1,offsetY:1,blur:3},
          locale:language()==='en'?'en':'zh-TW',color:ink});
        await paragraph.ready;
        if(journal || body==='dialogue-body'){
          // One break can push a lone stop onto the last line. Only
          // reconsider that tail, and only with the newly measured lines.
          let text=entry.body;
          for(let pass=0;pass<2 && alive();pass++){
            const measured=paragraph.metrics;
            const next=readingBreaks(text,measured,pass===1);
            if(next===text)break;
            text=next;
            paragraph.set({text});
            await paragraph.ready;
            if(paragraph.metrics===measured)break;
          }
        }
        return {entry,paragraph};
      }));
      if(!alive()){child.dispose();scopes.delete(child);return false;}
      const parts=visuals.map(({entry,paragraph},i)=>{
        const name='reading-paragraph-'+currentPage+'-'+i;
        const textHeight=Math.max(leading,Math.ceil(paragraph.bounds.height));
        const headingName='reading-heading-'+currentPage+'-'+i;
        return column([
          ...(entry.heading?[row([
            panel([],{width:4,height:16,color:C.red,semantic:false}),
            label(headingName,entry.heading,{height:24,color:journal?C.redDim:C.gold,bold:true,size:18,fontFamily:displayFont})
          ],{height:24,align:'center',gap:7})]:[]),
          panel([],{name,width:fill,height:textHeight,label:entry.body})
        ],{name:'reading-row-'+i,height:textHeight+(entry.heading?27:0),gap:3});
      });
      view.replaceChildren(body,parts);
      for(let i=0;i<visuals.length;i++){
        const holder=view.get('reading-paragraph-'+currentPage+'-'+i);
        holder.addChild(visuals[i].paragraph.display);
      }
      const scroll=view.scroll(body);
      scroll.scrollTo(toEnd?scroll.maximum:0);
      // A rotation can replace a short paragraph with one that actually
      // scrolls. Refresh its hint only after the new rows have been measured.
      if(body==='dialogue-body')view.refresh();
      // The previous rows are no longer in the view after collection replace.
      for(const old of scopes)if(old!==child){old.dispose();scopes.delete(old);}
      game.invalidate();
      return true;
    })().catch(error=>{
      if(!alive()){child.dispose();scopes.delete(child);return false;}
      for(const old of scopes)if(old!==child){old.dispose();scopes.delete(old);}
      child.dispose();scopes.delete(child);
      report(error);throw error;
    });
    pending=job;
    // The owner can explicitly await ready; relayout callbacks have no awaiter.
    void job.catch(()=>{});
    return job;
  }
  async function ready(){
    for(;;){
      const awaited=pending;
      try{await awaited}catch(error){if(awaited===pending)throw error;}
      if(awaited===pending||closed)return !closed;
    }
  }
  function close(){if(closed)return;closed=true;++generation;for(const child of scopes)child.dispose();scopes.clear();}
  scope.signal.addEventListener('abort',close,{once:true});
  return {render,ready,close};
}

// Static vector art belongs to the native view. Use a child sprite, because
// replacing a scroll collection repaints the graphics of the host panels.
const stop=(offset,color,alpha=1)=>({offset,color,alpha});
const shade=0x0a1214;
function drawBand(g,w,h){
  // Leave most of the scene open above the words. Gold thread delineates
  // the reading area against a busy roof or a bright tiled floor.
  g.beginLinearGradientFill(0,-24,0,h,[
    stop(0,shade,0),stop(.18,0x19292a,.87),stop(.36,shade,.90),stop(1,shade,.97)
  ]).drawRect(-100,-24,w+200,h+104).endFill();
  g.beginLinearGradientFill(0,0,w,0,[
    stop(0,C.gold,.12),stop(.18,C.gold,.88),stop(.83,C.gold,.4),stop(1,C.gold,.1)
  ]).drawRect(0,1,w,1).endFill();
  lozenge(g,w*.18,1,3.5,C.gold);
}
function tools(view){
  fitDecoration(view,'dialogue-tools',(g,w,h)=>{
    g.beginRadialGradientFill(w*.64,0,w*.74,[
      stop(0,shade,.83),stop(.6,shade,.53),stop(1,shade,0)
    ],h*1.4).drawEllipse(-w*.1,-h*1.4,w*1.48,h*2.8).endFill();
  });
  for(const [name,icon] of [['dialogue-history','history'],['dialogue-skip-read','skip-forward']]){
    fitDecoration(view,name,(g,w,h)=>{
      g.beginFill(shade,.68).drawRoundRect(0,6,w,h-12,5).endFill();
      g.lineStyle(1,C.gold,.4).drawRoundRect(1,7,w-2,h-14,5).lineStyle();
      drawIcon(g,icon,18,h/2,19,0xf1d9ac,1.7);
    });
  }
  fitDecoration(view,'dialogue-continue',(g,w,h)=>{
    g.beginLinearGradientFill(0,0,0,h,[stop(0,0xa64428,.92),stop(1,0x672115,.94)])
     .drawRect(0,0,w,h).endFill();
    lacquer(g,w,h,{alpha:.76});
    const x=w*.5;
    for(const [y,a] of [[12,.46],[18,.96]]){
      g.beginFill(0xf1d9ac,a).moveTo(x-10,y-2).lineTo(x,y+3).lineTo(x+10,y-2)
        .lineTo(x,y+7).endFill();
    }
  });
}
// A profile change rebuilds the whole view. A same-profile resize reuses
// its children, so the custom paragraphs need reflow when the sheet changes.
export function finishReadingView(view,description,background,reflow){
  if(!view.get(background).graphics)return;
  const journal=background==='journal-paper';
  let first=true;
  fitDecoration(view,background,(g,width,height)=>{
    g.smoothing=1;
    if(journal)silk(g,width,height);else drawBand(g,width,height);
    if(!first)reflow();
    first=false;
  },null);
  if(!journal)tools(view);
  else fitDecoration(view,'journal-back',(g,w,h)=>lacquer(g,w,h,{edge:C.redDim,light:true,alpha:.68}));
  finishView(view,description);
}

// Keep story portraits and shown items on the same moonlit ground.
export function placeReadingArt(view,name,lease){
  if(!lease)return;
  const holder=view.get(name);
  const rect=view.rect(name);
  const size=Math.min(rect.width,rect.height);
  const halo=holder.addChild(new Sprite());
  const cx=rect.width/2,cy=rect.height/2;
  halo.touchEnabled=halo.touchChildren=false;
  halo.graphics.beginRadialGradientFill(cx,cy,size*.49,[
    stop(0,0xe2b577,.84),stop(1,0x805735,.49)
  ]).drawCircle(cx,cy,size*.47).endFill()
    .lineStyle(1,C.gold,.63).drawCircle(cx,cy,size*.49).lineStyle();
  cloud(halo.graphics,0,cy*.8,.5,C.gold,.8);
  halo.graphics.beginFill(C.gold,.7).drawRect(1,rect.height-1,rect.width-2,1).endFill();
  const picture=new Bitmap(lease);
  const scale=size/Math.max(picture.naturalWidth,picture.naturalHeight);
  picture.scaleX=picture.scaleY=scale;
  picture.x=(rect.width-picture.naturalWidth*scale)/2;
  picture.y=(rect.height-picture.naturalHeight*scale)/2;
  picture.touchEnabled=false;
  holder.addChild(picture);
}
