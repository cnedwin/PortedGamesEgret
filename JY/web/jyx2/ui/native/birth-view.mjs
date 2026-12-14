import {Bitmap} from '@egret/engine';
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
    const h=tablet?72:tall?68:60;
    const name=row([
      panel([],{name:'face',width:h,semantic:false}),
      button('hero-name',say('姓名','Name'),{fontFamily:displayFont,textColor:C.gold,size:23})
    ],h,{width:tall?fill:'51%'});
    const hint=text('hint',say('重擲會更換整組天賦，保留姓名。','Reroll all traits and keep your name.'),17,
      {color:C.muted,align:tall?'center':'right',height:tall?28:fill});
    const heading=tall?column([name,hint],{height:h+34}):row([name,hint],h);
    const stat=i=>row([
      text('key-'+i,names[i],19,{align:'left',x:6,color:C.muted}),
      text('value-'+i,'',23,{width:47,fontWeight:600,color:C.cream})
    ],tall?43:35,{gap:1});
    function section(indices,group){
      const label=text('caption-'+group,captions[group],19,{height:32,align:'left',x:6,
        fontFamily:displayFont,color:C.gold,fontWeight:600});
      const lines=[];
      for(let i=0;i<indices.length;i+=tall?2:1){
        lines.push(tall?row([stat(indices[i]),i+1<indices.length?stat(indices[i+1]):panel([])],43,{gap:18}):stat(indices[i]));
      }
      return column([label,...lines],{gap:0,height:tall?32+lines.length*43:fill});
    }
    const body=tall?column(sections.map(section),{gap:7}):row(sections.map(section),210,{gap:24,align:'start'});
    const foot=row([
      button('back',say('返回','Back'),{width:tall?65:100}),
      button('undo',say('還原','Undo'),{width:tall?65:100}),
      button('reroll',say('重擲天賦','Reroll'),{color:C.jadeActive,width:tall?102:'28%'}),
      button('depart',say('踏入江湖','Set out'),{color:C.paper,textColor:C.ink,fontFamily:displayFont,size:21})
    ],h);
    return column([heading,body,foot],{
      name:'front-page',anchor:'center',height:tablet?(tall?730:432):tall?676:384,
      width:tall?(tablet?'78%':'96%'):tablet?'81%':'91%',padding:tall?14:15,
      gap:tall?12:10,card:true,color:C.deep,justify:'center'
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
  const bind={
    'hero-name':{text:()=>draft.name||say('輸入姓名','Enter a name'),label:()=>say('姓名','Hero name'),tap:edit},
    hint:{text:()=>retry?say('存檔失敗，請重試或返回。','Save failed. Retry or go back.'):draft.name?
      say('重擲會更換整組天賦，保留姓名。','Reroll all traits and keep your name.'):
      say('請輸入姓名（1–12 字）','Enter a name (1–12 letters or digits)')},
    reroll:{tap:act(()=>draft.roll())},undo:{tap:act(()=>draft.undo()),disabled:()=>!draft.canUndo},
    back:{tap:()=>context.close()},
    depart:{disabled:()=>!draft.name,tap:()=>{const result=draft.finish();if(result)context.close(result);}}
  };
  for(const i of sections.flat())bind['value-'+i]={text:()=>String(draft.value(i))};
  const made=viewFor('birth',birthDescription(en),bind,'hero-name');
  view=made.view;
  return made.handle;
}

export function paintBirth(game,view,portrait){
  for(let i=0;i<sections.length;i++){
    fitDecoration(view,'caption-'+i,(g,w,h)=>g.beginFill(C.gold,.16).drawRect(6,h-1,w-10,1).endFill());
  }
  fitDecoration(view,'hero-name',(g,w,h)=>drawIcon(g,'feather',w-19,h/2,18,C.gold));
  const face=view.get('face');
  if(!portrait)return;
  void portrait().then(lease=>{
    if (face.isDisposed||game.scope.signal.aborted)return;
    const image=new Bitmap(lease);
    const {width,height}=view.rect('face');
    image.scaleX=image.scaleY=Math.min(width/image.naturalWidth,height/image.naturalHeight);
    image.x=(width-image.naturalWidth*image.scaleX)/2;
    image.touchEnabled=false;face.addChild(image);game.invalidate();
  }).catch(error=>{if(!game.scope.signal.aborted)console.warn('Optional portrait unavailable',error);});
}
