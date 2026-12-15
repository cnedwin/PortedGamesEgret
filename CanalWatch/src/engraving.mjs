// Small pieces of original linework in the native view nodes. No extra tap
// surfaces: each drawing shares the transform and lifetime of its control.
import { Sprite } from '@egret/engine';
import { bake } from './art-cache.mjs';
import { crestWidth, drawCrest, TOWER_INK } from './tower-insignia.mjs';

const BRASS = 0xe2b86e, PALE = 0xffdfa4, DARK = 0x102324, RED = 0x923d2a;
function line(g, points, colour=BRASS, width=1, alpha=.82) {
  g.lineStyle(width,colour,alpha,{joints:'round',caps:'round'}).moveTo(...points[0]);
  for (let i=1;i<points.length;i++) g.lineTo(...points[i]);
  g.lineStyle(0);
}
function paper(g,w,h,fill,edge=BRASS,n=7,opacity=.96) {
  const rim = (i) => [[i,n],[n,i],[w-n,i],[w-i,n],[w-i,h-n],[w-n,h-i],[n,h-i],[i,h-n],[i,n]];
  const points=rim(1);
  g.beginFill(fill,opacity).moveTo(...points[0]);
  for(const p of points.slice(1))g.lineTo(...p);
  g.endFill();
  line(g,points,edge,1.3,.85);
  line(g,rim(4),edge,.8,.4);
  for(let i=9;i<Math.min(44,w*.18);i+=4){
    line(g,[[i,5],[i-3,h-5]],PALE,.45,.04);
    line(g,[[w-i,5],[w-i+3,h-5]],PALE,.45,.04);
  }
}
function knot(g,x,y,d=1) {
  const shape=path=>path.map(([a,b])=>[x+a*d,y+b]);
  line(g,shape([[0,0],[7,-7],[14,0],[7,7],[0,0],[-4,0]]),PALE,1.4);
  line(g,shape([[4,0],[13,-10],[26,-10],[26,-5],[20,-5],[20,-1],[44,-1]]));
  line(g,shape([[4,0],[13,10],[26,10],[26,5],[20,5],[20,1],[44,1]]));
}
function emblem(g,x,y,key,k=1) {
  const outline=(pts,width=1.6,color=PALE)=>line(g,pts.map(([a,b])=>[x+a*k,y+b*k]),color,width,.94);
  const waves=()=>{for(const d of [-9,0,9])outline([[d-4,10],[d,8],[d+4,10]],1.4);};
  if (key==='chapter-0' || key==='start-normal') {
    outline([[-18,5],[-14,4],[-8,-2],[0,-5],[8,-2],[14,4],[18,5]],2);
    outline([[-18,0],[-14,-1],[-8,-8],[0,-11],[8,-8],[14,-1],[18,0]]);
    for(const dx of [-14,-8,0,8,14]){
      const h=Math.abs(dx)*.7-11;
      outline([[dx,h-2],[dx,h+6]],1);
    }
    waves();
  } else if (key==='chapter-1'||key==='bypass') {
    for(let d=0;d<3;d++)outline([[-14,d*6-6],[-7,d*6-9],[0,d*6-6],[7,d*6-3],[14,d*6-6]],1.8);
  } else if (key==='dispatch'||key==='intercept') {
    outline([[-14,2],[-9,7],[10,7],[15,1],[-14,2]]);
    outline([[0,1],[0,-14],[11,-3],[0,-3]]);
    outline([[-4,-10],[-11,-3],[-4,-3],[-4,-10]]);
    outline([[-7,11],[5,11]],1);
  } else if (key==='skill') {
    g.lineStyle(1.5,PALE,.95).drawCircle(x,y,10*k).drawCircle(x,y,6.7*k).lineStyle(0);
    outline([[-9,12],[11,-12]],2.2);
    outline([[8,12],[-10,-12]],2.2);
  } else if (key==='call') {
    outline([[-8,12],[-8,-13]],2);
    outline([[-8,-10],[11,-8],[6,-2],[12,4],[-8,2]],1.7);
    outline([[-4,-5],[3,-4]],2);
  } else {
    outline([[-14,-5],[-7,-7],[0,-12],[8,-7],[14,-5],[-14,-5]],1.8);
    for(const dx of [-10,10])outline([[dx,-5],[dx,8]],2.2);
    outline([[-14,9],[14,9]],2);
    if(key==='chapter-2'||key==='dock'||key==='start-hard')outline([[-5,9],[-5,1],[0,-2],[5,1],[5,9]]);
    else {
      for(const dy of [0,4])outline([[-7,dy],[7,dy]],1.1);
      const dir=key==='gate-0'?-1:1;
      outline([[-4,dir*15],[0,dir*18],[4,dir*15]],1.6);
    }
  }
}
function sheet(g,w,h) {
  paper(g,w,h,0x102525,BRASS,10,.992);
  for(const dx of [1,-1])for(const dy of [1,-1]){
    const motif=[[0,28],[0,12],[12,12],[12,0],[36,0]];
    const pts=motif.map(([a,b])=>[(dx<0?w:0)+dx*(a+7),(dy<0?h:0)+dy*(b+7)]);
    line(g,pts,BRASS,1.3,.8);
  }
  for(let i=0;i<12;i++){
    const x=w-204+i*12, y=42+Math.sin(i*.91)*6;
    g.lineStyle(.8,BRASS,.18).moveTo(x,y).curveTo(x+38,y-18,x+72,y-5).lineStyle(0);
  }
}
function decorate(g,name,id,w,h,fill,app) {
  g.clear();
  if(name==='sheet'||name==='picker-paper')return sheet(g,w,h);
  if(id==='picker' && app.three && name.startsWith('kind-')) {
    const kind=name.slice(5), ink=TOWER_INK[kind], size=crestWidth(w,h);
    const selected=fill===ink.selected;
    paper(g,w,h,fill,selected?ink.light:BRASS);
    drawCrest(g,kind,10+size*.5,h*.5,size);
    if (selected) line(g,[[8,h-5],[w-8,h-5]],ink.light,2,.95);
  }else if(id==='title'){
    if(name==='campaign'){
      paper(g,w,h,RED,PALE,12);
      knot(g,18,h/2); knot(g,w-18,h/2,-1);
    }else if(name==='campaignBook'||name==='training'){
      line(g,[[15,h-6],[w-15,h-6]],BRASS,1,.76);
      if(name==='training')line(g,[[-5,8],[-5,h-13]],BRASS);
    }else if(name==='red-seal'){
      g.beginFill(0xa83421).drawRoundRect(1,0,w-2,h,6).endFill();
      line(g,[[3,4],[w-4,3],[w-4,h-4],[4,h-3],[3,4]],PALE,1,.85);
    }
  }else if(id==='field'){
    const emblemControl=/^(gate-\d|bypass|dispatch|dock|skill|call)$/.test(name);
    paper(g,w,h,fill??DARK,name==='call'?PALE:0xb49966,6,.95);
    if(emblemControl && w>=127)emblem(g,23,h/2,name,.78);
  }else if(/^chapter-|^start-|^intercept$/.test(name)){
    const picked=name==='chapter-'+app.chapter, locked=Number(name.slice(8))>=app.save.data.campaign.unlocked;
    if(picked)paper(g,w,h,0x25413b,BRASS,8);
    else line(g,[[14,h-2],[w-14,h-2]],BRASS,1,.45);
    if(!locked&&picked)g.beginFill(RED).drawRoundRect(12,h/2-20,45,40,5).endFill();
    emblem(g,35,h/2,name,1.04);
  }else if(['begin','resume','next','build-confirm','close-help','upgrade'].includes(name)){
    paper(g,w,h,fill??RED);
  }else if(name==='back'||name==='quit'||name==='cancel'||name==='sell'){
    line(g,[[15,1],[w-15,1]],BRASS,1,.48);
  }else{
    const chosen=name==='officer-'+app.officer;
    if(chosen||name.startsWith('kind-'))paper(g,w,h,chosen?0x5e392d:fill);
    else {
      line(g,[[7,h-2],[w-7,h-2]],BRASS,1,.56);
      if(name.startsWith('choice-'))knot(g,12,h/2);
    }
  }
}
// One small sheet per field layout. Keep the same subpixel origin as the
// live vectors, even for fractional slots. Text and hit areas stay live.
async function fieldSheet(game, parts, app, density, signal) {
  const width = Math.max(...parts.map(p => Math.ceil(p.rect.width*density)+3));
  let x=0, y=0, row=0;
  for(const p of parts){
    const r=p.rect, w=Math.ceil(r.width*density)+3, h=Math.ceil(r.height*density)+3;
    if(x+w>width){x=0;y+=row;row=0;}
    const left=(r.x+game.ui.x)*density, top=(r.y+game.ui.y)*density;
    p.u=(x+1+left-Math.floor(left))/density;
    p.v=(y+1+top-Math.floor(top))/density;
    x+=w;row=Math.max(row,h);
  }
  const height=y+row;
  if(width>2048||height>2048||width*height>786432)return;
  const scope=game.engine.createScope();
  try {
    const source=scope.use(new Sprite());
    for(const p of parts){
      const item=source.addChild(scope.use(new Sprite()));
      item.x=p.u; item.y=p.v;
      decorate(item.graphics,p.name,'field',p.rect.width,p.rect.height,p.original,app);
    }
    const lease=await bake(game,source,{width:width/density,height:height/density,density,signal});
    for(const p of parts)p.matrix={a:1/density,b:0,c:0,d:1/density,tx:-p.u,ty:-p.v};
    return lease;
  } finally { scope.dispose(); }
}
export function engrave(id,view,description,bind,app,game) {
  const parts=[];
  let sheetLease, prepare, screen=game?.browser.screen;
  function paint(p){
    const {width,height}=p.rect, g=view.get(p.name).graphics;
    if(p.name==='picker-crest'){
      g.clear();
      if(p.key)drawCrest(g,p.key,width*.5,height*.5,Math.min(width,height));
    }else if(sheetLease && p.key===p.original){
      g.clear().beginBitmapFill(sheetLease,p.matrix,false).drawRect(0,0,width,height).endFill();
    }else decorate(g,p.name,id,width,height,p.key,app);
  }
  function visit(part){
    const name=part.name;
    const crest=name==='picker-crest';
    if(crest || name && ['sheet','picker-paper','red-seal','status-strip'].includes(name) ||
        (name && bind?.[name]?.tap && !name.startsWith('plot-') && !bind[name].pointerOnly)) {
      const dynamic=crest ? ()=>app.world?.towers[app.selected]?.kind : bind?.[name]?.color;
      const visible=bind?.[name]?.visible, key=dynamic?.()??part.color;
      const text=id==='picker' && part.type==='button' ? bind[name].text : undefined;
      const p={name,rect:view.rect(name),dynamic,visible,shown:visible?.(),key,original:key,text,words:text?.()};
      paint(p);
      if(dynamic||id==='field')parts.push(p);
    }
    for(const child of part.children??[])visit(child);
  }
  visit(description.root);
  const refresh=() => {
    const arranged=screen!==game?.browser.screen;
    if(arranged)screen=game?.browser.screen;
    for(const p of parts){
      const key=p.dynamic?.()??p.original, shown=p.visible?.(), words=p.text?.();
      if(arranged||key!==p.key||shown!==p.shown||words!==p.words){p.key=key;p.shown=shown;p.words=words;paint(p);}
    }
    prepare?.();
  };
  if(id==='field' && game?.browser.textureFromStaticGraphics && parts.length){
    const cancel=new AbortController();
    // Wait for the first draw to resize the backing canvas. Use the sheet
    // only when one stage unit maps to whole pixels in both dimensions.
    prepare=()=>{
      prepare=undefined;
      queueMicrotask(()=>{
        if(cancel.signal.aborted)return;
        const {width,height}=game.browser.frame, density=game.canvas.width/width;
        if(!Number.isInteger(density)||density<1||density>2||game.canvas.height!==height*density)return;
        fieldSheet(game,parts,app,density,cancel.signal).then(lease=>{
          if(!lease)return;
          if(cancel.signal.aborted){lease.release();return;}
          sheetLease=lease;
          for(const p of parts)if(p.key===p.original)paint(p);
        },()=>{ /* The live vectors are already in place if preparation fails. */ });
      });
    };
    refresh.dispose=()=>{cancel.abort();sheetLease?.release();sheetLease=undefined;};
  }
  return refresh;
}
