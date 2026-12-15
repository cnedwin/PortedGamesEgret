// Native reading controls shared by live messages and review lists. The caller
// supplies every word and portrait; this module owns only presentation.
import { Bitmap, Sprite } from '@egret/engine';
import { palette as C, skin, displayFont, finishView, fitDecoration } from './theme.mjs';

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
export const button = (name, text, options = {}) => ({type:'button', name, text, width:fill,
  height:48, size:17, fontFamily:displayFont, color:C.jade, textColor:C.cream, ...options});
export const scrollBody = name => column([], {name, scroll:'vertical', height:fill, gap:12, padding:0});

export function readingDescription(heading, build, options = {}) {
  const profiles={root:{portrait:false,tablet:false}, portrait:{portrait:true,tablet:false},
    tablet:{portrait:false,tablet:true}, tabletPortrait:{portrait:true,tablet:true}};
  return {label:heading,area:'safe',skin,...options,
    ...Object.fromEntries(Object.entries(profiles).map(([name,profile])=>[name,build(profile)]))};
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
    const size=compact?Math.max(15,Math.min(17,Math.floor(width/28))):fontSize;
    const leading=compact?18:lineHeight;
    const journal=body==='journal-body';
    const ink=journal?C.ink:C.cream;
    const source=rows().map(entry=>({heading:entry.heading??'',body:entry.body??''}));
    const currentPage=++revision;
    const job=(async()=>{
      const visuals=await Promise.all(source.map(async entry=>{
        const paragraph=await game.browser.createParagraphLabel({scope:child,text:entry.body,width,
          fontFamily:displayFont,fontSize:size,lineHeight:leading,locale:language()==='en'?'en':'zh-TW',color:ink});
        await paragraph.ready;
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
function drawPaper(g,w,h){
  const paper=C.paper,ink=C.ink;
  g.beginLinearGradientFill(0,0,w,0,[stop(0,0xb49767),stop(.055,paper),stop(.49,0xf9efd9),
    stop(.95,paper),stop(1,0xb49767)]).drawRect(6,8,w-12,h-16).endFill();
  // Distant peaks, a russet sun, and a near bank fade into the sheet.
  const edge=w-12,foot=h-9,span=Math.min(w*.72,390);
  g.beginFill(C.red,.14).drawCircle(edge-span*.34,foot-80,20).endFill();
  for(const [height,alpha,shift] of [[82,.06,0],[60,.075,39],[39,.10,13]]){
    g.beginFill(ink,alpha).moveTo(edge,foot);
    for(let k=0;k<=12;k++){
      const distance=span*k/12;
      const rise=height*(1-k/12)*(.88+.22*Math.sin((distance+shift)/18)+.065*Math.sin((distance-shift)/4));
      g.lineTo(edge-distance,foot-rise);
    }
    g.lineTo(edge,foot).endFill();
  }
  for(const x of [0,w-13]){
    g.beginLinearGradientFill(x,0,x+13,0,[stop(0,0x322019),stop(.27,0x88502e),
      stop(.48,0xb7834a),stop(.77,0x664027),stop(1,0x261811)]).drawRect(x,1,13,h-2).endFill();
    for(const y of [6,h-15]){
      g.beginFill(C.gold,.86).drawRect(x,y,13,3).drawRect(x,y+5,13,1).endFill();
    }
  }
}
function drawBand(g,w,h){
  g.beginLinearGradientFill(0,0,w,0,[stop(0,C.deep,.95),stop(1,C.night,.95)]).drawRect(0,0,w,h).endFill();
  g.beginLinearGradientFill(0,0,w,0,[stop(0,C.gold,.9),stop(1,C.line,.9)]).drawRect(0,0,w,1).endFill();
  g.beginFill(C.line,.7).drawRect(0,h-1,w,1).endFill();
}
// A profile change rebuilds the whole view. A same-profile resize reuses
// its children, so the custom paragraphs need reflow when the sheet changes.
export function finishReadingView(view,description,background,reflow){
  if(!view.get(background).graphics)return;
  const draw=background==='journal-paper'?drawPaper:drawBand;
  let first=true;
  fitDecoration(view,background,(g,width,height)=>{
    g.smoothing=1;
    draw(g,width,height);
    if(!first)reflow();
    first=false;
  });
  finishView(view,description);
}

// Borrow the caller's texture. The painted disc sits behind the transparent
// portrait, never across the face, and needs no mask or off-screen target.
export function placeReadingArt(view,name,lease){
  if(!lease)return;
  const holder=view.get(name);
  const rect=view.rect(name);
  const size=Math.min(rect.width,rect.height);
  const disc=holder.addChild(new Sprite());
  const cx=rect.width/2,cy=rect.height/2;
  disc.touchEnabled=disc.touchChildren=false;
  disc.graphics.smoothing=1;
  disc.graphics.beginFill(C.gold,.19).drawCircle(cx,cy,size*.47).endFill();
  const picture=new Bitmap(lease);
  const scale=size/Math.max(picture.naturalWidth,picture.naturalHeight);
  picture.scaleX=picture.scaleY=scale;
  picture.x=(rect.width-picture.naturalWidth*scale)/2;
  picture.y=(rect.height-picture.naturalHeight*scale)/2;
  holder.addChild(picture);
}
