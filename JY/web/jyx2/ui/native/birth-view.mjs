import {Bitmap,Sprite} from '@egret/engine';
import {createRenderTexture2D,cacheAsBitmap,enablePixelHit,observeDisplay,setSortableChildren,setZIndex} from '@egret/engine/display';
import {silk,lozenge,cloud,inkHills,lacquer} from './inkwork.mjs';
import {palette as C,skin,displayFont,fitDecoration,drawIcon} from './theme.mjs';

// Only visible traits appear in this view. The omitted fields travel with
// the same roll into the save and the battle progression code.
const sections=[[0,1,2,3,4],[6,7,8,9,10],[11,12,13]];
const copy={
  zh:['生命','內力','攻擊','防禦','輕功',null,'拳掌','御劍','耍刀','特殊','暗器','醫療','用毒','解毒'],
  en:['Health','Energy','Attack','Defence','Agility',null,'Fist','Sword','Blade','Exotic','Throwing','Healing','Poison','Antidote']
};
const fill='fill';
const panel=(children,style={})=>({type:'panel',width:fill,height:fill,children,...style});
const row=(children,height,style={})=>panel(children,{layout:'row',height,gap:6,align:'center',...style});
const column=(children,style={})=>panel(children,{layout:'column',gap:6,...style});
const text=(name,value,size,style={})=>({type:'text',name,text:value,size,height:fill,width:fill,align:'center',color:C.cream,...style});
const button=(name,label,style={})=>({type:'button',name,text:label,size:19,height:fill,width:fill,
  color:C.card,textColor:C.cream,...style});

export function birthDescription(en){
  const say=(zh,english)=>en?english:zh;
  const title=say('初入江湖','Create your hero');
  const names=copy[en?'en':'zh'];
  const captions=[say('根骨','Vitals'),say('武學','Martial arts'),say('醫毒','Medicine')];
  function layout(tall,tablet){
    const h=tablet?68:60;
    const heading=text('birth-title',title,en?23:28,{height:43,fontFamily:displayFont,color:C.gold,bold:true});
    const name=button('hero-name',say('姓名','Name'),{fontFamily:displayFont,textColor:C.cream,size:23,height:h});
    const face=panel([],{name:'face',width:tall?108:fill,semantic:false});
    const identity=tall?row([face,column([heading,name],{gap:4,justify:'center'})],h+48,{gap:10}):
      column([heading,face,name],{width:'25%',gap:7});
    const hint=text('hint',say('重擲會更換整組天賦，保留姓名。','Reroll all traits and keep your name.'),16,
      {color:C.cream,height:23});
    const lineHeight=tall?(tablet?43:37):(tablet?42:36);
    const stat=i=>row([
      text('key-'+i,names[i],en?17:19,{align:'left',color:C.ink}),
      text('delta-'+i,'',15,{width:32,align:'center',bold:true,color:C.redDim}),
      text('value-'+i,'',23,{width:36,bold:true,color:C.paleInk,fontFamily:displayFont})
    ],lineHeight,{name:'stat-'+i,gap:0});
    function section(indices,group){
      const label=text('caption-'+group,captions[group],en?20:21,{height:34,
        fontFamily:displayFont,color:C.redDim,bold:true});
      const lines=[];
      for(let i=0;i<indices.length;i+=tall?2:1){
        lines.push(tall?row([stat(indices[i]),i+1<indices.length?stat(indices[i+1]):panel([])],lineHeight,{gap:20}):stat(indices[i]));
      }
      return column([label,...lines],{gap:0,height:tall?34+lines.length*lineHeight:fill});
    }
    const paper={name:'traits-paper',padding:tall?15:17,gap:tall?5:24};
    const traits=tall?column(sections.map(section),paper):row(sections.map(section),fill,{...paper,align:'start'});
    const body=tall?[identity,traits]:[row([identity,traits],fill,{gap:16})];
    const foot=row([
      button('back',say('返回','Back'),{width:tall?63:'16%'}),
      button('undo',say('還原','Undo'),{width:tall?63:'16%'}),
      button('reroll',say('重擲天賦','Reroll'),{color:C.jadeActive,width:tall?103:'28%'}),
      button('depart',say('踏入江湖','Set out'),{color:C.red,fontFamily:displayFont,size:22,fontWeight:600})
    ],h,{gap:tall?5:10});
    return column([...body,hint,foot],{
      name:'front-page',anchor:'center',height:tablet?(tall?752:448):tall?690:386,
      width:tall?(tablet?'80%':'96%'):tablet?'86%':'92%',padding:16,
      gap:tall?8:7,card:true,color:C.deep,justify:'center'
    });
  }
  return {label:title,skin,area:'safe',modal:true,root:layout(false,false),portrait:layout(true,false),
    tablet:layout(false,true),tabletPortrait:layout(true,true)};
}

export function openBirth({game,draft,retry,words,viewFor,context}){
  const en=words.language==='en';
  const say=(zh,english)=>en?english:zh;
  let view;
  const update=()=>{ if(!context.signal.aborted){view.refresh();game.invalidate();} };
  const act=fn=>()=>{fn();update();};
  const edit=()=>view.edit('hero-name',{
    value:draft.name,label:say('姓名','Hero name'),maxLength:12,locale:en?'en':'zh-TW',
    fontSize:21,textAlign:'center',color:C.cream,backgroundColor:C.jade,select:'all',blur:'commit',
    enterKeyHint:'done',onCommit:value=>{draft.name=value;update();}
  });
  // The editor receives the complete name even when the nameplate has room
  // for only a few full-width characters beside its quill.
  const signature=()=>{
    const name=draft.name||say('輸入姓名','Enter a name');
    const limit=((view?.rect?.('hero-name')?.width??204)-56)/23;
    let shown='',units=0;
    for(const c of name){
      units+=/[a-z0-9]/iu.test(c) ? .67 : 1;
      if(units>limit)return Array.from(shown).slice(0,-1).join('')+'…';
      shown+=c;
    }
    return name;
  };
  // Compare only like-for-like, visible martial disciplines. A tied roll
  // is not a class choice, and hidden potential is never used for advice.
  function traitHint(){
    const arts=sections[1];
    const highest=Math.max(...arts.map(i=>draft.value(i)));
    const leads=arts.filter(i=>draft.value(i)===highest);
    if(leads.length===1){
      const name=copy[en?'en':'zh'][leads[0]];
      return draft.canUndo?say('擅長'+name+' · 正負數為增減，可還原上一組。','Best: '+name+' · Undo restores the last roll.'):
        say('擅長'+name+' · 重擲會更換天賦，保留姓名。','Best: '+name+' · Reroll keeps your name.');
    }
    return draft.canUndo?say('小字為本次增減，還原可取回上一組。','Changes since last roll · Undo restores it.'):
      say('重擲會更換整組天賦，保留姓名。','Reroll all traits and keep your name.');
  }
  const bind={
    'hero-name':{text:signature,label:()=>say('姓名','Hero name'),tap:edit},
    hint:{text:()=>retry?say('存檔失敗，請重試或返回。','Save failed. Retry or go back.'):draft.name?traitHint():
      say('請輸入姓名（1–12 字）','Enter a name (1–12 letters or digits)')},
    reroll:{tap:act(()=>draft.roll())},undo:{tap:act(()=>draft.undo()),disabled:()=>!draft.canUndo},
    back:{tap:()=>context.close()},
    depart:{disabled:()=>!draft.name,tap:()=>{const result=draft.finish();if(result)context.close(result);}}
  };
  for(const i of sections.flat()){
    bind['value-'+i]={text:()=>String(draft.value(i))};
    bind['delta-'+i]={color:()=>draft.change(i)>0?0x00614b:0x992f1b,text:()=>{
      const delta = draft.change(i);
      return delta > 0 ? '+'+delta : delta < 0 ? '−'+(-delta) : '';
    }};
  }
  const made=viewFor('birth',birthDescription(en),bind,'hero-name');
  view=made.view;
  return made.handle;
}

// The face stays live and independently pickable. The moon, mountains and
// clouds behind it form the static part of the calling card. Neither the
// editable name nor a reroll is ever captured.
function portraitPlate(g,size){
  const x=size/2,r=x*.89;
  g.beginLinearGradientFill(0,0,0,size,[
    {offset:0,color:0xffe1a9},{offset:.54,color:0xdcb67e},{offset:1,color:0x99623d}
  ]).drawCircle(x,x,r).endFill();
  g.lineStyle(1,0xe3b574,.86).drawCircle(x,x,r+3).lineStyle();
  for(const side of [-1,1]){
    cloud(g,x+side*r,x+side*r*.18,-side*.78,C.gold,.84);
    lozenge(g,x+side*(r+3),x,2.7,C.gold);
  }
  inkHills(g,1,size-3,size-2,size*.42,0x355455,.8);
  g.beginFill(C.gold,.7).drawRect(1,size-3,size-2,1).endFill();
}
function placePlate(game,face,size){
  const live=face.addChild(new Sprite());
  live.touchEnabled=live.touchChildren=false;
  setZIndex(live,-1);
  portraitPlate(live.graphics,size);
  const engine=game.engine;
  if(!engine?.createScope)return;
  const scope=engine.createScope();
  observeDisplay(face,{disposed:()=>scope.dispose()});
  let target;
  try{target=createRenderTexture2D(engine,scope);}
  catch(error){
    scope.dispose();
    if(error?.code!=='RENDER_TARGET_UNSUPPORTED')throw error;
    return;
  }
  // Keep the direct drawing until the actual host has accepted the texture.
  void target.draw(live,{rect:{x:0,y:0,width:size,height:size},scale:2}).then(()=>{
    if(face.isDisposed||game.scope.signal.aborted||target.state!=='ready')return;
    const image=target.display;
    image.scaleX=image.scaleY=.5;
    image.touchEnabled=false;
    setZIndex(image,-1);
    face.addChild(image);live.dispose();game.invalidate();
  }).catch(()=>scope.dispose());
}
const paperCaches=new WeakMap();
export function birthPaperStatus(view){
  const cache=paperCaches.get(view.get('traits-paper'));
  if(cache)return {state:cache.state,reason:cache.reason,hits:cache.hits,rebuilds:cache.rebuilds};
}

export function paintBirth(game,view,portrait,edit){
  // Only the stable paper grain is cached, never the numbers layered above.
  const sheet=view.get('traits-paper');
  let weave;
  fitDecoration(view,'traits-paper',(g,w,h,layer)=>{
    silk(g,w,h);
    // Egret 7.6 draws gradients and paths directly. Keep only the fine
    // fibres and the ruled columns in the reusable, primitive-only layer.
    if(!weave){
      weave=layer.addChild(new Sprite());
      weave.touchEnabled=weave.touchChildren=false;
      if(game.engine?.createScope)
        paperCaches.set(sheet,cacheAsBitmap(game.engine,game.scope,weave,{stableFrames:3}));
    }
    const fibre=weave.graphics;
    fibre.clear().beginFill(0x7d4d24,.022);
    for(let y=8;y<h-8;y+=5)fibre.drawRect(7,y,w-14,1);
    fibre.endFill();
    const paper=view.rect('traits-paper');
    for(const index of sections.flat()){
      const row=view.rect('stat-'+index);
      fibre.beginFill(0x694623,.16).drawRect(row.x-paper.x,row.y+row.height-paper.y-1,row.width,1).endFill();
    }
    if(!view.variant.toLowerCase().includes('portrait')){
      for(const x of [5+(w-10)/3,w-5-(w-10)/3])
        fibre.beginFill(0x7c5b39,.26).drawRect(x,21,1,h-42).endFill();
      // A single medicinal sprig below the three shorter rows.
      const cx=w-(w+30)/6,cy=h-31;
      const green=0x4c6b55;
      g.lineStyle(1.4,green,.6).moveTo(cx-48,cy+1).curveTo(cx-10,cy+3,cx+44,cy-28).lineStyle();
      for(const [x,y,dx,dy] of [[-26,-1,5,-26],[-17,-4,32,8],[-7,-8,12,-30],
        [9,-13,28,3],[20,-18,5,-22],[28,-21,28,-4]]){
        g.beginFill(green,.48).moveTo(cx+x,cy+y)
          .curveTo(cx+x+dx*.26-2,cy+y+dy*.6-7,cx+x+dx,cy+y+dy)
          .curveTo(cx+x+dx*.34+6,cy+y+dy*.58+5,cx+x,cy+y).endFill();
      }
      g.beginFill(C.red,.65).drawCircle(cx-32,cy-7,3).drawCircle(cx-27,cy-11,2).endFill();
    }
  });
  for(let i=0;i<sections.length;i++){
    fitDecoration(view,'caption-'+i,(g,w,h)=>{
      g.beginFill(C.redDim,.45).drawRect(0,h-1,w,1).endFill();
      if(w>148)for(const x of [9,w-9])lozenge(g,x,h/2,3,C.red,.84);
    });
  }
  fitDecoration(view,'hero-name',(g,w,h)=>{
    lacquer(g,w,h,{alpha:.73});
    drawIcon(g,'feather',w-18,h/2,17,C.gold);
  });
  const holder=view.get('face');
  const {width,height}=view.rect('face');
  const size=Math.floor(Math.min(width,height));
  if(size<24)return;
  const face=holder.addChild(new Sprite());
  face.touchEnabled=false;
  setSortableChildren(face,true);
  fitDecoration(view,'face',(_g,w,h)=>{
    const side=Math.min(size,w,h);
    face.scaleX=face.scaleY=side/size;
    face.x=Math.round((w-side)/2);face.y=Math.round((h-side)/2);
  });
  placePlate(game,face,size);
  if(!portrait)return;
  void portrait().then(lease=>{
    if(face.isDisposed||game.scope.signal.aborted)return;
    const image=game.scope.use(new Bitmap(lease));
    image.scaleX=image.scaleY=(size-7)/Math.max(image.naturalWidth,image.naturalHeight);
    image.x=(size-image.naturalWidth*image.scaleX)/2;
    image.y=size-3-image.naturalHeight*image.scaleY;
    image.touchEnabled=false;
    face.addChildAt(image,0);setZIndex(image,1);
    if(edit&&game.browser.pointer){
      // An optional pointer shortcut. A transparent corner is a miss, while
      // the normal text button keeps its full rectangle and keyboard focus.
      try{
        enablePixelHit(image,{threshold:128});
        image.touchEnabled=true;
        image.on(game.browser.pointer.events.tap,edit);
      }catch(error){if(error?.code!=='HIT_TEST_PIXEL_UNAVAILABLE')throw error;}
    }
    game.invalidate();
  }).catch(error=>{if(!game.scope.signal.aborted)console.warn('Optional portrait unavailable',error);});
}
