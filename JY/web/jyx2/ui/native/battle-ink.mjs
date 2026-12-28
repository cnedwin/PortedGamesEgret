// Native vector art is retained with the view. The Play host keeps the full
// rectangular hit area, focus border, semantics and pointer handling.
import {fitDecoration,finishView,drawIcon} from './theme.mjs';
import {lozenge,fretwork,inkHills,cloud,wingedSun} from './inkwork.mjs';

export const battleInk=Object.freeze({
  night:0x09171c,deep:0x1b3739,track:0x42504e,cream:0xfffaed,muted:0xdadfd6,
  gold:0xf8dc9d,edge:0xd4ac67,hp:0xef835d,mp:0x87deca
});
const C=battleInk;
const fit=(view,name,paint)=>fitDecoration(view,name,paint,null);
const gradient=(g,h,top,base,alpha=1)=>g.beginLinearGradientFill(0,0,0,h,[
  {offset:0,color:top,alpha},{offset:1,color:base,alpha}
]);

// Feather the inside edge, leaving enough ink under long numbers on snow.
function wash(g,w,h,reverse=false,header=false){
  const x=reverse?w:0,dir=reverse?-1:1,y=header?-10:0;
  g.beginLinearGradientFill(x,0,x+dir*(w+26),0,[
    {offset:0,color:C.night,alpha:.95},{offset:.53,color:0x0b2024,alpha:.86},
    {offset:.83,color:0x0e2429,alpha:.74},{offset:1,color:0x182e34,alpha:0}
  ]).drawRect(reverse?-26:-10,y,w+36,h-y).endFill();
  if(header){
    inkHills(g,x,h,dir*w*.83,h*.45,0x76b1a6,.12);
    g.beginLinearGradientFill(x,0,x+dir*w,0,[
      {offset:0,color:C.edge,alpha:.87},{offset:1,color:C.edge,alpha:0}
    ]).drawRect(0,h-1,w,1).endFill();
    lozenge(g,x,h-1,2.8,C.gold);
  }
}

function avatar(g,w,h){
  gradient(g,h,0x436564,0x16272d).drawRect(0,0,w,h).endFill();
  wingedSun(g,w*.33,h*.47,w*.18,C.gold,0x295052,.81);
  inkHills(g,1,h-1,w-2,h*.41,C.mp,.48);
  fretwork(g,w,h,C.gold,{inset:1,arm:11,alpha:.82,rule:true});
}

// A blade with a fuller, grip, pommel and guard. The talisman pouch has a
// separate knotted collar. The two actions remain legible without colour.
function glyph(g,name,w,h,tone){
  const x=w/2,y=h*.314,r=Math.min(w,h)*.188;
  const p=(u,v)=>[x+u*r,y+v*r];
  if(name==='KeyI'){
    g.beginFill(tone).moveTo(...p(-.56,.28)).lineTo(...p(.53,-.83))
      .lineTo(...p(.98,-1)).lineTo(...p(.83,-.55)).lineTo(...p(-.29,.55)).endFill();
    g.lineStyle(1.1,C.night,.72).moveTo(...p(-.32,.3)).lineTo(...p(.69,-.73)).lineStyle();
    g.lineStyle(2.1,tone).moveTo(...p(-.84,.18)).lineTo(...p(-.18,.84))
      .moveTo(...p(-.48,.48)).lineTo(...p(-.9,.9)).lineStyle();
    lozenge(g,...p(-.94,.95),1.8,tone);
    g.lineStyle(1.2,tone,.87).moveTo(...p(-.95,-.01)).curveTo(...p(-.63,-.88),...p(.1,-1.02))
      .moveTo(...p(.16,.87)).curveTo(...p(.66,.7),...p(.85,.13)).lineStyle();
  }else if(name==='KeyB'){
    g.lineStyle(1.8,tone).moveTo(...p(-.4,-.55)).lineTo(...p(-.72,-.96))
      .lineTo(...p(.68,-.96)).lineTo(...p(.4,-.55))
      .curveTo(...p(1.62,1),...p(0,.92)).curveTo(...p(-1.62,1),...p(-.4,-.55))
      .lineTo(...p(.43,-.55)).lineStyle();
    lozenge(g,...p(0,.19),r*.33,tone);
  }else if(name==='KeyM'){
    // Tapered wind curls follow a single step.
    g.beginFill(tone).moveTo(...p(-.52,.18)).curveTo(...p(-.18,-1.48),...p(.51,-.93))
      .curveTo(...p(.94,-.52),...p(.14,.32)).lineTo(...p(-.52,.18)).endFill();
    g.beginFill(tone).moveTo(...p(-.56,.37)).lineTo(...p(.08,.51))
      .curveTo(...p(-.14,1.21),...p(-.67,.83)).endFill();
    g.lineStyle(1.5,tone).moveTo(...p(-1,-.52)).lineTo(...p(-.55,-.52))
      .moveTo(...p(.35,.55)).lineTo(...p(.96,.55)).lineStyle();
  }else drawIcon(g,'check',x,y,h*.41,tone,2.3);
}

// Rectangular seals sit flush with the native focus outline. Jade marks a
// chosen move or martial art; cinnabar is reserved for resources at risk.
function seal(g,w,h,name,selected=false,danger=false){
  const bright=name==='Enter'&&!danger,large=name==='KeyI'||name==='Enter';
  const top=danger?0xc24936:bright?0xffedbb:selected?0x468a77:large?0x3a6562:0x305052;
  const base=danger?0x731f1b:bright?0xe4af5e:selected?0x093f40:C.night;
  const edge=bright?0x834d22:C.gold,ink=bright?C.night:(large||selected)?C.gold:C.cream;
  gradient(g,h,top,base,selected||danger?1:.96).drawRoundRect(1,1,w-2,h-2,6).endFill();
  g.beginLinearGradientFill(0,2,w,h*.79,[
    {offset:0,color:0xffefbc,alpha:.18},{offset:.45,color:C.cream,alpha:0},
    {offset:.7,color:0xbce8d9,alpha:.06},{offset:1,color:0xffedc8,alpha:0}
  ]).drawRect(2,2,w-4,h-4).endFill();
  inkHills(g,3,h-3,w-6,h*.26,edge,.10);
  fretwork(g,w,h,edge,{inset:4,arm:large?13:9,alpha:(selected||large) ? .86 : .5,rule:true});
  if(selected){
    g.lineStyle(1.6,C.gold).drawRect(1,1,w-2,h-2).lineStyle();
    lozenge(g,w/2,4,3,C.gold);
  }
  if(danger){
    g.beginFill(C.cream).drawRoundRect(w/2-2,h*.32-9,4,12,2).drawCircle(w/2,h*.32+7,2).endFill();
  }else glyph(g,name,w,h,ink);
}

function band(g,w,h){
  gradient(g,h,0x213d3f,0x0b191f,.92).drawRoundRect(0,0,w,h,6).endFill();
  fretwork(g,w,h,C.edge,{inset:3,arm:11,alpha:.63,rule:true});
}

function compass(g,w,h){
  // One grip behind the four independent native buttons. Landscape has
  // an inverted T, portrait has the same four marks in a compact square.
  if(w>h){
    const t=h/2,s=7;
    // Notched shoulders and cut corners fit the inverted T. A thin jade
    // arc joins the direction glyphs without covering the clickable ground.
    const outline=(a)=>g.moveTo(a,t+s+a).lineTo(s+a,t+a).lineTo(t-s+a,t+a)
      .lineTo(t+a,t-s+a).lineTo(t+a,s+a).lineTo(t+s+a,a).lineTo(w-t-s-a,a)
      .lineTo(w-t-a,s+a).lineTo(w-t-a,t-s+a).lineTo(w-t+s-a,t+a)
      .lineTo(w-s-a,t+a).lineTo(w-a,t+s+a).lineTo(w-a,h-s-a)
      .lineTo(w-s-a,h-a).lineTo(s+a,h-a).lineTo(a,h-s-a).lineTo(a,t+s+a);
    gradient(g,h,0x2b4848,C.night,.78);outline(0).endFill();
    g.lineStyle(1,C.edge,.73);outline(3).lineStyle();
    for(const sign of [-1,1]){
      const x=w/2;
      g.lineStyle(.9,C.gold,.43).moveTo(x+sign*6,t+3)
        .curveTo(x+sign*21,t+8,x+sign*27,t+24).lineStyle();
    }
  }else{
    band(g,w,h);
    g.lineStyle(.9,C.edge,.54).moveTo(10,h/2).lineTo(w-10,h/2)
      .moveTo(w/2,10).lineTo(w/2,h-10).lineStyle();
  }
  lozenge(g,w*.5,h*.5,4.5,C.gold,.84);
}

export function finishHud(view,description){
  fit(view,'actor-card',(g,w,h)=>wash(g,w,h,false,true));
  fit(view,'actor-portrait',avatar);
  fit(view,'encounter-meta',(g,w,h)=>wash(g,w,h,true,true));
  fit(view,'encounter-guide',(g,w,h)=>wash(g,w,h+3,true));
  fit(view,'target-card',(g,w,h)=>{
    wash(g,w,h,true);
    g.beginLinearGradientFill(w,0,w*.48,0,[
      {offset:0,color:C.edge,alpha:.67},{offset:1,color:C.edge,alpha:0}
    ]).drawRect(w*.48,h-1,w*.52,1).endFill();
  });
  for(const name of ['KeyI','KeyB','KeyM','Enter'])fit(view,name,(g,w,h)=>seal(g,w,h,name));
  fit(view,'commit-warning',(g,w,h)=>seal(g,w,h,'Enter',false,true));
  for(const name of ['KeyM','KeyI'])fit(view,name+'-active',(g,w,h)=>seal(g,w,h,name,true));
  fit(view,'battle-dpad',compass);
  for(const [name,direction] of Object.entries({KeyW:'up',KeyS:'down',KeyA:'left',KeyD:'right',KeyQ:'left',KeyF:'right'})){
    fit(view,name,(g,w,h)=>{
      const strip=name==='KeyQ'||name==='KeyF';
      drawIcon(g,'chevron-'+direction,w/2,h/2,strip?24:30,strip?C.gold:C.cream,2.3);
    });
  }
  for(const name of ['compact-skill','skill-strip','command-rail','extra-rail','camera-rail'])fit(view,name,band);
  fit(view,'Tab-active',(g,w,h)=>{
    g.beginFill(C.gold,.13).drawRoundRect(1,1,w-2,h-2,6).endFill();
    g.beginFill(C.gold).drawCircle(w*.78,h*.32,2.7).endFill();
  });
  fit(view,'cancel-preview',(g,w,h)=>{
    band(g,w,h);
    drawIcon(g,'x',w/2,h*.33,21,C.cream);
  });
  for(const [name,icon] of Object.entries({Tab:'skip-forward',more:'ellipsis',KeyT:'hand-heart',KeyV:'eye',
    KeyL:'moon',KeyR:'rotate-ccw',Escape:'door-open',KeyC:'eye'})){
    fit(view,name,(g,w,h)=>{
      if(['more','KeyR','KeyC'].includes(name))g.beginFill(C.muted,.32).drawRect(0,h*.25,1,h*.5).endFill();
      drawIcon(g,icon,w/2,h*.33,21,name==='Escape'?C.hp:C.gold,1.75);
    });
  }
  for(const key of ['Minus','Equal'])fit(view,key,(g,w,h)=>{
    const x=w/2,y=h*.3;
    g.lineStyle(1.6,C.gold).drawCircle(x-1,y-1,7.5)
      .moveTo(x+4,y+4).lineTo(x+10,y+10)
      .moveTo(x-5,y-1).lineTo(x+3,y-1);
    if(key==='Equal')g.moveTo(x-1,y-5).lineTo(x-1,y+3);
    g.lineStyle();
  });
  finishView(view,description);
}

// Two atmospheric landscapes share the native modal. The horizon and
// sun sit outside the centre column so text stays crisp over the gradient.
export function finishBattlePaper(view,description,victory){
  fitDecoration(view,'battle-paper',(g,w,h)=>{
    const won=victory===true,settled=victory!==undefined;
    const sky=won?0x553d2c:0x283940,far=won?0xe3aa64:0x80acb8;
    g.beginLinearGradientFill(0,0,w*.66,h*.55,[
      {offset:0,color:sky,alpha:.97},{offset:.62,color:0x101e21,alpha:.97},
      {offset:1,color:C.night,alpha:.98}
    ]).drawRoundRect(0,0,w,h,10).endFill();
    if(settled){
      wingedSun(g,w*.12,54,Math.min(19,w*.036),far,sky,.83);
      cloud(g,w*.055,65,.9,far,.62);
      cloud(g,w*.9,43,-.88,far,.49);
    }
    inkHills(g,4,h-4,w*.71,h*.53,far,.26);
    inkHills(g,w-4,h-4,-w*.55,h*.35,far,.18);
    fretwork(g,w,h,C.gold,{inset:7,alpha:.7,arm:25,rule:true});
    const x=w/2;
    for(const sign of [1,-1]){
      g.beginLinearGradientFill(x,0,x+sign*w*.38,0,[{offset:0,color:C.gold,alpha:.9},{offset:1,color:C.gold,alpha:0}])
        .drawRect(sign===1?x+8:x-w*.38,1,w*.38-8,1).endFill();
    }
    lozenge(g,x,2,4,C.gold);
  },victory!==undefined?['jade',.25]:null);
  if(victory!==undefined)fit(view,'continue',(g,w,h)=>{
    // Retain the native rectangular focus and text. The engraved lozenges
    // and rule contrast with both the warm and the cool lacquer.
    gradient(g,h,0xfff3d4,0x79572f,.14).drawRect(2,2,w-4,h-4).endFill();
    fretwork(g,w,h,C.deep,{inset:5,arm:14,alpha:.7,rule:true});
    for(const x of [25,w-25])lozenge(g,x,h*.5,3.1,C.deep,.78);
  });
  finishView(view,description);
}
