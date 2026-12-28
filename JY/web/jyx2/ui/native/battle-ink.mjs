// Fixed, native vector art for battle. Input and focus remain with Play.
import {fitDecoration,finishView,drawIcon} from './theme.mjs';
import {lozenge,fretwork,inkHills} from './inkwork.mjs';

export const battleInk=Object.freeze({
  night:0x090f11,deep:0x1c3031,track:0x3b4643,cream:0xfff8e9,muted:0xdedcd2,
  gold:0xf8d99c,edge:0xd2af6c,hp:0xec815c,mp:0x87d7ca
});
const C=battleInk;
const fit=(view,name,paint)=>fitDecoration(view,name,paint,null);

// A wash with an open inner edge. Keep the opaque part under the digits.
function wash(g,w,h,reverse=false,extendTop=false){
  const x=reverse?w:0,dir=reverse?-1:1;
  const top=extendTop?-10:0;
  const edge=x+dir*(w+32);
  g.beginLinearGradientFill(x,0,edge,0,[
    {offset:0,color:C.night,alpha:.96},{offset:.54,color:C.night,alpha:.83},
    {offset:.83,color:C.deep,alpha:.71},{offset:1,color:C.deep,alpha:0}
  ]).drawRect(-1*(reverse?32:10),top,w+42,h-top).endFill();
}
function titleMark(g,w,reverse=false){
  const x=reverse?w+1:0,dir=reverse?-1:1;
  g.beginFill(0x913320).drawRect(x-2,6,5,25).endFill();
  lozenge(g,x+.5,18,2.9,C.gold);
  g.beginLinearGradientFill(x,0,x+dir*w,0,[
    {offset:0,color:C.edge,alpha:.7},{offset:1,color:C.edge,alpha:0}
  ]).drawRect(0,0,w,1).endFill();
}
function disc(g,w,h,main,light){
  const x=w/2,y=h/2,r=Math.min(x,y)-1;
  const top=light?0xfff5d5:main?0x46503e:0x335153;
  const base=light?0xe5bb79:main?0x192524:0x0b151b;
  g.beginLinearGradientFill(0,0,0,h,[
    {offset:0,color:top,alpha:.98},{offset:1,color:base,alpha:.96}
  ]).drawCircle(x,y,r).endFill();
  g.lineStyle(1,light?0x865c30:C.gold,main ? .88 : .51).drawCircle(x,y,r-3).lineStyle();
  if(main){
    g.lineStyle(1.2,C.gold,.86).drawCircle(x,y,r-1).lineStyle();
    lozenge(g,x,y-r+3,2.8,light?C.night:C.gold);
  }
}

// The marks are smaller than the touch areas. Build the two axes only once.
function arrow(g,w,h,direction,inStrip){
  const x=w/2,y=h/2;
  if(!inStrip){
    const r=Math.min(x,y)*.84;
    g.beginLinearGradientFill(0,0,0,h,[{offset:0,color:C.deep,alpha:.89},{offset:1,color:C.night,alpha:.96}])
      .drawCircle(x,y,r).endFill().lineStyle(1,C.edge,.56).drawCircle(x,y,r-1.8).lineStyle();
  }
  drawIcon(g,'chevron-'+direction,x,y,inStrip?21:27,inStrip?C.gold:C.cream,2.3);
}

function primary(view,name,icon){
  fit(view,name,(g,w,h)=>{
    const main=name==='KeyI',confirm=name==='Enter';
    disc(g,w,h,main||confirm,confirm);
    drawIcon(g,icon,w/2,h*.34,h*(main||confirm ? .36 : .34),confirm?C.night:main?C.gold:C.cream,1.8);
  });
}

function activated(g,w,h){
  const x=w/2,y=h/2,r=Math.min(x,y)-1;
  g.beginFill(0xa5361c,.82).drawCircle(x,y,r-2).endFill()
    .lineStyle(1.5,C.gold,.99).drawCircle(x,y,r-1).lineStyle();
  lozenge(g,x,y-r+1,3.6,C.gold);
}
function band(g,w,h){
  g.beginLinearGradientFill(0,0,0,h,[
    {offset:0,color:0x2a3e3a,alpha:.94},{offset:.46,color:C.deep,alpha:.92},{offset:1,color:C.night,alpha:.95}
  ]).drawRoundRect(0,0,w,h,9).endFill();
  g.lineStyle(1,C.edge,.57).drawRoundRect(2,2,w-4,h-4,6).lineStyle();
}
export function finishHud(view,description){
  fit(view,'actor-card',(g,w,h)=>{wash(g,w,h,false,true);titleMark(g,w)});
  fit(view,'encounter-meta',(g,w,h)=>{wash(g,w,h,true,true);titleMark(g,w,true)});
  fit(view,'encounter-guide',(g,w,h)=>wash(g,w,h+4,true));
  fit(view,'target-card',(g,w,h)=>{wash(g,w,h,true);titleMark(g,w,true)});
  for(const [name,icon] of [['KeyI','sparkles'],['KeyB','backpack'],['KeyM','footprints'],['Enter','check']]){
    primary(view,name,icon);
  }
  for(const name of ['KeyM','KeyI'])fit(view,name+'-active',(g,w,h)=>{
    activated(g,w,h);
    drawIcon(g,name==='KeyI'?'sparkles':'footprints',w/2,h*.34,h*.35,C.gold,1.8);
  });
  for(const [name,direction] of Object.entries({KeyW:'up',KeyS:'down',KeyA:'left',KeyD:'right',KeyQ:'left',KeyF:'right'})){
    fit(view,name,(g,w,h)=>arrow(g,w,h,direction,name==='KeyQ'||name==='KeyF'));
  }
  for(const name of ['compact-skill','skill-strip','command-rail','extra-rail'])fit(view,name,band);
  fit(view,'Tab-active',(g,w,h)=>{
    g.beginFill(C.gold,.13).drawRoundRect(1,1,w-2,h-2,22).endFill();
    g.beginFill(C.gold).drawCircle(w*.78,h*.32,2.7).endFill();
  });
  fit(view,'cancel-preview',(g,w,h)=>{
    band(g,w,h);
    drawIcon(g,'x',w/2,h*.33,21,C.hp);
  });
  for(const [name,icon] of Object.entries({Tab:'skip-forward',more:'ellipsis',KeyT:'hand-heart',KeyV:'eye',
    KeyL:'moon',KeyR:'rotate-ccw',Escape:'door-open'})){
    fit(view,name,(g,w,h)=>{
      const warn=name==='Escape';
      if(name==='more'||name==='KeyR')g.beginFill(C.muted,.32).drawRect(0,h*.25,1,h*.5).endFill();
      drawIcon(g,icon,w/2,h*.33,21,warn?C.hp:C.gold,1.75);
    });
  }
  finishView(view,description);
}

export function finishBattlePaper(view,description){
  fit(view,'battle-paper',(g,w,h)=>{
    g.beginLinearGradientFill(0,0,w,h,[
      {offset:0,color:0x222421,alpha:.98},{offset:.63,color:C.night,alpha:.97},
      {offset:1,color:0x161d20,alpha:.97}
    ]).drawRoundRect(0,0,w,h,16).endFill();
    inkHills(g,4,h-4,w*.62,h*.32,0x516c67,.27);
    fretwork(g,w,h,C.gold,{inset:7,alpha:.64,arm:24,rule:true});
    // A single broken rule catches the light directly over the title.
    const x=w/2;
    for(const sign of [1,-1]){
      g.beginLinearGradientFill(x,0,x+sign*w*.38,0,[{offset:0,color:C.gold,alpha:.9},{offset:1,color:C.gold,alpha:0}])
        .drawRect(sign===1?x+8:x-w*.38,1,w*.38-8,1).endFill();
    }
    lozenge(g,x,2,4,C.gold);
  });
  finishView(view,description);
}
