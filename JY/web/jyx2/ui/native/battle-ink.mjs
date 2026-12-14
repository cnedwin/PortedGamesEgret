// Fixed, native vector art for battle. Input and focus remain with Play.
import {fitDecoration,finishView,drawIcon} from './theme.mjs';
import {lozenge} from './inkwork.mjs';

export const battleInk=Object.freeze({
  night:0x0e1114,deep:0x181c20,track:0x394043,cream:0xfff8e9,muted:0xdedcd2,
  gold:0xf3d8a2,edge:0xc8a874,hp:0xdf8061,mp:0x91c7c3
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
  g.beginFill(C.edge,.92).drawRect(reverse?w+1:0,10,1.7,17).endFill();
}
function disc(g,w,h,main,light){
  const x=w/2,y=h/2,r=Math.min(x,y)-1;
  g.beginLinearGradientFill(0,0,0,h,[
    {offset:0,color:light?C.cream:main?0x3f4037:C.deep,alpha:.98},
    {offset:1,color:light?C.gold:C.night,alpha:light||main ? .98 : .86}
  ]).drawCircle(x,y,r).endFill();
  if(main){
    const tone=light?C.night:C.gold;
    g.lineStyle(.9,tone,.73).drawCircle(x,y,r-2.5).lineStyle();
    lozenge(g,x,y-r+2.5,2.1,tone);
  }
}

// The marks are smaller than the touch areas. Build the two axes only once.
function arrow(g,w,h,direction,inStrip){
  const x=w/2,y=h/2;
  if(!inStrip){
    g.beginFill(C.night,.78).drawCircle(x,y,Math.min(x,y)*.83).endFill();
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
  g.beginFill(C.gold,.13).drawCircle(x,y,r-1).endFill()
    .lineStyle(1.5,C.gold,.99).drawCircle(x,y,r-1).lineStyle();
  lozenge(g,x,y-r+1,3.6,C.gold);
}
function band(g,w,h){
  g.beginFill(C.night,.89).drawRoundRect(0,0,w,h,Math.min(24,h)).endFill();
}
export function finishHud(view,description){
  fit(view,'actor-card',(g,w,h)=>{wash(g,w,h,false,true);titleMark(g,w)});
  fit(view,'encounter-meta',(g,w,h)=>{wash(g,w,h,true,true);titleMark(g,w,true)});
  fit(view,'encounter-guide',(g,w,h)=>wash(g,w,h+4,true));
  fit(view,'target-card',(g,w,h)=>{wash(g,w,h,true);titleMark(g,w,true)});
  for(const [name,icon] of [['KeyI','sparkles'],['KeyB','backpack'],['KeyM','footprints'],['Enter','check']]){
    primary(view,name,icon);
  }
  for(const name of ['KeyM','KeyI'])fit(view,name+'-active',activated);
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
    drawIcon(g,'x',w/2,h*.33,21,C.cream);
  });
  for(const [name,icon] of Object.entries({Tab:'skip-forward',more:'ellipsis',KeyT:'hand-heart',KeyV:'eye',
    KeyL:'moon',KeyR:'rotate-ccw',Escape:'door-open'})){
    fit(view,name,(g,w,h)=>{
      const warn=name==='Escape';
      if(name==='more'||name==='KeyR')g.beginFill(C.muted,.32).drawRect(0,h*.25,1,h*.5).endFill();
      drawIcon(g,icon,w/2,h*.33,21,warn?C.hp:C.cream,1.75);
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
    // A single broken rule catches the light directly over the title.
    const x=w/2;
    for(const sign of [1,-1]){
      g.beginLinearGradientFill(x,0,x+sign*w*.38,0,[{offset:0,color:C.gold,alpha:.9},{offset:1,color:C.gold,alpha:0}])
        .drawRect(sign===1?x+8:x-w*.38,1,w*.38-8,1).endFill();
    }
    lozenge(g,x,2,4,C.gold);
  });
  // The native controls own the solid fill, label and focus ring.
  const result=description.root.children.some(part=>part.name==='continue');
  for(const name of result?['continue']:['confirm-accept','confirm-back'])fit(view,name,()=>{});
  finishView(view,description);
}
