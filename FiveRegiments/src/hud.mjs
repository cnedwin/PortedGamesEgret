// Native 2D battle layer. It reads the existing deterministic fight without changing any combat rules.
import { OCTANTS, ARROWS, startAim, updateAim } from './precision-input.mjs';
import { Sprite } from '@egret/engine';
import { createActionControl, createMovementControl } from '@egret/engine/ui';
import { ARTS, REGIMENTS, SKILLS } from './sim/regiments.mjs';
import { atExpeditionGate, missionTarget } from './sim/expedition.mjs';
import { recoveryGuardWindow } from './sim/fight.mjs';
import { t, say } from './i18n.mjs';
import { noticeOpacity } from './view/presentation-envelope.mjs';
import { FEEDBACK_LIFETIME, floatingFeedback, feedbackLook } from './view/hud-feedback.mjs';
import { feedbackVisibleAt, placeFloatingFeedback, placedFeedbackFrame } from './view/feedback-layout.mjs';
import { sceneBannerOpacity, sceneBannerOutline } from './view/scene-presentation.mjs';

const C={ink:0x1e1812,edge:0xa98b51,gold:0xf4dca3,paper:0xf7eddb,muted:0xd5c5ae,hp:0xad3b31,st:0xceac59,horse:0x79a882,danger:0xff604a,good:0x87dfa5};
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const add=(parent,name)=>{const n=new Sprite();n.name=name;parent.addChild(n);return n;};
const put=(n,x,y)=>{n.x=x;n.y=y;};
const visible=(n,on)=>{n.visible=!!on;};
function box(n,w,h,fill=C.ink,edge=C.edge,alpha=.84){
  const key=[w,h,fill,edge,alpha].join(':');if(n._paint===key)return;n._paint=key;
  const g=n.graphics;g.clear();
  if(edge!==null){g.beginFill(edge,.95).drawRect(0,0,w,h).endFill();g.beginFill(fill,alpha).drawRect(1,1,w-2,h-2).endFill();}
  else g.beginFill(fill,alpha).drawRect(0,0,w,h).endFill();
}
function disk(n,r,fill,alpha=1,edge=null){
  const key=[r,fill,alpha,edge].join(':');if(n._paint===key)return;n._paint=key;
  const g=n.graphics;g.clear();if(edge!==null){g.beginFill(edge,.95).drawCircle(0,0,r).endFill();r-=2;}
  g.beginFill(fill,alpha).drawCircle(0,0,r).endFill();
}
// Play's text raster is prepared in its own stage units. A CSS-sized HUD layer
// expands on short screens, so compensate on the label rather than upscaling
// the texture. Only scale changes or actual text/style changes request a raster.
const labelLayout=new WeakMap();
const textFactor=scale=>clamp(1/scale,1,3);
function setFont(label,cssSize){
  const info=labelLayout.get(label);
  if(!info){label.size=cssSize;return;}
  info.cssSize=cssSize;
  const actual=cssSize*info.factor;
  if(label.size!==actual)label.size=actual;
  if(info.stroke && label.stroke!==info.stroke*info.factor)label.stroke=info.stroke*info.factor;
  const inverse=1/info.factor;
  if(label.scaleX!==inverse)label.scaleX=label.scaleY=inverse;
}
function word(game,parent,value='',opt={}){
  const cssSize=opt.size??15,factor=textFactor(game.browser.screen.scale);
  const label=game.text(value,{color:C.paper,layer:parent,fontFamily:'Arial',...opt,size:cssSize*factor});
  labelLayout.set(label,{cssSize,factor,stroke:opt.stroke});setFont(label,cssSize);return label;
}
function rescaleLabels(node,factor){
  const info=labelLayout.get(node);
  if(info){if(info.factor!==factor){info.factor=factor;setFont(node,info.cssSize);}return;}
  for(let i=0;i<(node.numChildren??0);i++)rescaleLabels(node.getChildAt(i),factor);
}
function txt(label,value){const next=String(value??'');if(label.text!==next)label.text=next;}
function fit(label,w,max,min=10){setFont(label,Math.min(max,Math.max(min,(w-8)/Math.max(4,[...label.text].length*.75))));}
function tag(game,parent,name,w,h,value='',options={}){
  const root=add(parent,name),bg=add(root,'frame'),label=word(game,root,value,{x:w/2,y:h/2,align:'center',baseline:'middle',bold:true,...options});
  box(bg,w,h);return {root,bg,label,w,h,resize(w,h){this.w=w;this.h=h;box(bg,w,h);put(label,w/2,h/2);}};
}
function gauge(game,parent,name,w,h,color,{number=false,trail=false}={}){
  const root=add(parent,name),base=add(root,'background'),lag=add(root,'trail'),fill=add(root,'fill');
  box(base,w,h,C.ink,C.edge,.9);box(lag,w-4,h-4,0x654b3e,null,.95);box(fill,w-4,h-4,color,null,1);fill.graphics.beginFill(0xffffff,.22).drawRect(0,0,w-4,Math.min(2,(h-4)/2)).endFill();put(lag,2,2);put(fill,2,2);visible(lag,trail);
  const label=number?word(game,root,'',{x:w/2,y:h/2,size:12,bold:true,align:'center',baseline:'middle'}):null;
  return {root,label,set(v,total,shown=v,low=false){const k=clamp(total?v/total:0,0,1);fill.scaleX=Math.max(.0001,k);visible(fill,k>0);if(trail)lag.scaleX=Math.max(.0001,clamp(total?shown/total:0,0,1));
    if(label){txt(label,Math.max(0,Math.round(v))+'/'+Math.round(total));label.color=low?C.danger:C.paper;}}};
}
// The native layer's unit is a CSS pixel. All sizing comes from the current engine plan.
export function hudMetrics(game){
  const s=game.screen,a=game.safe,scale=game.browser.screen.scale,L=(a.x-s.x)*scale,T=(a.y-s.y)*scale;
  const w=s.width*scale,h=s.height*scale,aw=a.width*scale,ah=a.height*scale;
  return {scale,screen:{left:0,top:0,right:w,bottom:h,width:w,height:h},safe:{left:L,top:T,right:L+aw,bottom:T+ah,width:aw,height:ah},
    project:(x,y)=>[s.x+x/scale,s.y+y/scale]};
}
function cssLayer(game,root){const m=hudMetrics(game);put(root,game.screen.x,game.screen.y);root.scaleX=root.scaleY=1/m.scale;const f=textFactor(m.scale);if(root._textFactor!==f){root._textFactor=f;rescaleLabels(root,f);}return m;}
const hitBox=(x,y,width,height)=>({x,y,width,height});
export function touchLayout(safe,ids,precision=false){
  const {left,top,right,bottom,width,height}=safe,short=height<470;
  const cols=width>=650?4:3,gap=5,size=short?48:clamp(Math.floor(width*.15),48,62);
  const rows=Math.ceil(ids.length/cols),bx=right-8-cols*size-(cols-1)*gap,by=bottom-8-rows*size-(rows-1)*gap;
  const stickSize=short?104:120,result={stick:hitBox(left+9,bottom-stickSize-9,stickSize,stickSize),pause:hitBox(right-56,top+6,48,48)};
  // Keep room to slide in every direction without leaving the page.
  const lookTop=top+60,lookX=left+width*.45;
  if (precision && ids.includes('attack') && ids.includes('guard')) {
    const rest = ids.filter(id=>id!=='attack' && id!=='guard');
    if ((rest.length===0 || rest.length===1 && rest[0]==='step') && width>=310 && height>=270) {
      const side = clamp(Math.floor(width*.20),60,84);
      result.attack = hitBox(right-side-18,bottom-side-26,side,side);
      result.guard = hitBox(right-side*2-32,bottom-side-56,side,side);
      if(rest.length)result.step=hitBox(right-side/2-38,result.attack.y-56,48,48);
      result.look = hitBox(lookX,lookTop,right-8-lookX,(result.step??result.guard).y-lookTop-6);
      return result;
    }
    if (width>=400 && height>=300 && rest.length<=9) {
      const cell=width<480?44:48;
      const x=right-116-3*cell-gap*2;
      result.attack=hitBox(right-96,bottom-98,80,80);
      result.guard=hitBox(right-92,bottom-180,72,72);
      rest.forEach((id,i)=>{
        result[id]=hitBox(x+i%3*(cell+gap),bottom-12-cell-(Math.ceil(rest.length/3)-1-Math.floor(i/3))*(cell+gap),cell,cell);
      });
      result.look=hitBox(lookX,lookTop,right-8-lookX,result.guard.y-lookTop-6);
      return result;
    }
  }result.look=hitBox(lookX,lookTop,right-8-lookX,Math.max(44,by-7-lookTop));
  ids.forEach((id,i)=>{result[id]=hitBox(bx+i%cols*(size+gap),by+Math.floor(i/cols)*(size+gap),size,size);});
  return result;
}
function targetBox(node,b){put(node,b.x,b.y);node.hitArea={x:0,y:0,width:b.width,height:b.height};}
function polygon(g,points,color,alpha=1){g.beginFill(color,alpha).moveTo(...points[0]);for(let i=1;i<points.length;i++)g.lineTo(...points[i]);g.lineTo(...points[0]).endFill();}
function line(g,points,color,width=2,alpha=1){g.lineStyle(width,color,alpha).moveTo(...points[0]);for(let i=1;i<points.length;i++)g.lineTo(...points[i]);g.lineStyle(0);}
// Read the same committed line as the pose. Free camera motion never paints a
// stale direction. A threat uses a short separate notch, even on the same side.
export function directionCue(hero,input,selected,prepared,guard) {
  if (hero.stun>0 || !hero.alive || hero.regiment==='archer' && !hero.knife) return null;
  const act=hero.act;
  if (guard) return (input.precise && hero.guardDirection) || hero.guardLine || selected;
  if (act?.kind==='swing' && (!act.struck || act.t-act.strikeAt<.08))
    return (input.precise && act.direction) || act.line;
  if (prepared || (!act && (input.attack || input.padLine || input.touch?.attack)))
    return (input.precise && input.direction) || prepared || selected;
  return null;
}

function ray(dir) {
  const a=OCTANTS.indexOf(dir)*Math.PI/4, x=Math.cos(a), y=Math.sin(a);
  return (r,w=0)=>[x*r-y*w,y*r+x*w];
}
function paintDirection(node,side,threat,guard,locked,bow,draw,window,withdraw,held,queued) {
  const fill=Math.round(clamp(bow ? draw : (held||0)/.85,0,1)*(bow?24:8));
  const key=[side,threat,guard,locked,bow,fill,window,withdraw,queued].join(':');
  if(node._paint===key)return;
  node._paint=key;
  const g=node.graphics;
  g.clear();
  const ink=0x130f0d, ivory=0xfff6dc, jade=0x91f2e4;
  const tone=guard ? jade : fill||window ? C.gold : ivory;
  const stroke=(points,color,w,alpha=1)=>{
    line(g,points,ink,w+1.9,alpha*.73);
    line(g,points,color,w,alpha);
  };
  if(withdraw){
    for(const d of [-1,1]) stroke([[-6,-6*d],[6,6*d]],C.danger,2);
    return;
  }
  g.beginFill(ink,.85).drawCircle(0,0,2.9).endFill();
  g.beginFill(locked?C.danger:tone).drawCircle(0,0,1.6).endFill();
  if(bow){
    if(fill){
      const arc=Array.from({length:25},(_,i)=>[Math.sin(i*Math.PI/12)*17,-Math.cos(i*Math.PI/12)*17]);
      line(g,arc,ink,3.5,.68);
      stroke(arc.slice(0,fill+1),C.gold,1.8);
    }
    return;
  }
  if(side){
    // One inward stroke. Leave the centre open for a short contact flash.
    const p=ray(side), root=guard?64:96+fill*2;
    for(let n=0;n<3;n++)stroke([p(25+(root-25)*n/3),p(25+(root-25)*(n+1)/3)],tone,2.05-n*.32,1-n*.20);
    if(guard){
      stroke([p(26,-8),p(20,-6),p(17),p(20,6),p(26,8)],jade,2.6);
    }else{
      polygon(g,[p(13),p(30,-6),p(27),p(30,6)],ink,.92);
      polygon(g,[p(15),p(28,-4),p(25),p(28,4)],tone);
    }
  }
  if(threat){
    const p=ray(threat);
    stroke([p(43,-9),p(39),p(43,9)],C.danger,2.7);
  }
  if(queued){
    const p=ray(queued);
    stroke([p(11,-3),p(9),p(11,3)],C.gold,1.8);
  }
}

// Brief marks around the aim point keep the two combatants in view.
// A clean contact closes inward, a block forms brackets, a miss opens out.
function exchangeMark(node, cue) {
  if (node._cue === cue) return;
  node._cue = cue;
  const g=node.graphics;
  g.clear();
  const color = cue==='parry' ? 0x8cfaed : cue==='guard' ? 0xb1daf4 : cue==='miss' ? 0xb7aba2 :
    cue==='taken' ? 0xff7762 : cue==='blocked' ? 0xe8c184 : 0xffedc2;
  const stroke=points=>{
    line(g,points,C.ink,4.5,.88);
    line(g,points,color,2.2);
  };
  for(const x of [-1,1]) {
    if(cue==='guard'||cue==='blocked'||cue==='parry'){
      stroke([[8*x,-9],[13*x,-6],[13*x,6],[8*x,9]]);
      if(cue==='parry')stroke([[13*x,-12],[18*x,-8],[18*x,8],[13*x,12]]);
    } else if(cue==='miss')stroke([[9*x,-4],[14*x,0],[9*x,4]]);
    else for(const y of [-1,1])stroke([[6*x,6*y],[12*x,12*y]]);
  }
}

const contactCues={
  drill_landed:'landed',drill_hitTaken:'taken',drill_theyGuarded:'blocked',
  drill_theyDeflected:'blocked',drill_guarded:'guard',drill_perfectGuard:'parry',
  drill_missed:'miss',drill_lostBalance:'taken',drill_theyLostBalance:'landed'
};

// Two thumb-sized seals share the same palette as the dial. Their routed hit areas
// remain rectangular, including the corners, so contact ownership never changes.
function paintSeal(d, guarding, active, highlight, direction, withdrawing) {
  const node = d.bg, key = ['seal', d.w, guarding, active, highlight, direction, withdrawing].join(':');
  if (node._paint === key) return;
  node._paint = key;
  const g = node.graphics, r = d.w / 2;
  const gold = highlight ? 0xffea97 : guarding ? 0x9edacb : 0xefc485;
  const tint = withdrawing ? C.danger : active ? 0xfff2bd : gold;
  const face = guarding ? active ? 0x286559 : 0x142d2a : active ? 0x914128 : 0x53251d;
  g.clear();
  g.beginFill(0x110e0b, .79).drawCircle(r, r, r - 1).endFill();
  g.beginFill(face, .9).drawCircle(r, r, r - 5).endFill();
  g.lineStyle(active ? 2 : 1.5, tint, .93).drawCircle(r, r, r - 3).lineStyle(0);
  g.lineStyle(1, gold, .50).drawCircle(r, r, r - 8).lineStyle(0);
  for (let i = 0; i < OCTANTS.length; i++) {
    const dx = Math.cos(i * Math.PI / 4), dy = Math.sin(i * Math.PI / 4);
    const point = (k, w = 0) => [r + dx * k - dy * w, r + dy * k + dx * w];
    if (direction === OCTANTS[i])
      polygon(g, [point(r), point(r - 7, 4.5), point(r - 6), point(r - 7, -4.5)], tint);
    else polygon(g, [point(r - 1), point(r - 3, 1.8), point(r - 5), point(r - 3, -1.8)], gold, .85);
  }
}

// A small chamfered plate keeps floating feedback readable against light terrain.
// Its Graphics are rebuilt only when a pooled notice is reused with a new style.
function feedbackPlate(node,look){
  const {width:w,height:h,edge,fill}=look,key=[w,h,edge,fill].join(':');
  if(node._paint===key)return;node._paint=key;
  const g=node.graphics;g.clear();
  polygon(g,[[-w/2+6,0],[w/2-6,0],[w/2,6],[w/2,h-6],[w/2-6,h],[-w/2+6,h],[-w/2,h-6],[-w/2,6]],edge,.94);
  polygon(g,[[-w/2+7,1],[w/2-7,1],[w/2-1,7],[w/2-1,h-7],[w/2-7,h-1],[-w/2+7,h-1],[-w/2+1,h-7],[-w/2+1,7]],fill,.88);
  line(g,[[-w/2+9,2],[w/2-9,2]],0xffffff,1,.16);
}
function bannerPlaque(node,w,h){
  const key='scene-banner:'+w+':'+h;
  if(node._paint===key)return;node._paint=key;
  const g=node.graphics;g.clear();
  polygon(g,sceneBannerOutline(w,h),0x8e7045,.82);
  polygon(g,sceneBannerOutline(w-2,h-2).map(([x,y])=>[x+1,y+1]),0x201914,.84);
  const ornament=Math.min(w*.17,80);
  if(w>=290){
    for(const z of [1,-1]){
      const v=(u,q)=>[(z===1?0:w)+u*z,h/2+q];
      line(g,[v(4,-13),v(13,-22),v(25,-22)],C.gold,1,.7);
      line(g,[v(4,13),v(13,22),v(25,22)],C.gold,1,.7);
      polygon(g,[v(11,0),v(18,-8),v(25,0),v(18,8)],C.gold,.9);
      polygon(g,[v(14,0),v(18,-5),v(22,0),v(18,5)],0x9d301c);
    }
  }
  line(g,[[12,5],[12+ornament,5]],C.gold,1,.62);
  line(g,[[w-12-ornament,5],[w-12,5]],C.gold,1,.62);
  line(g,[[12,h-5],[12+ornament,h-5]],0x8e7045,1,.68);
  line(g,[[w-12-ornament,h-5],[w-12,h-5]],0x8e7045,1,.68);
}
function itemIcon(node,name){
  if(!name)return;const g=node.graphics,c=C.gold;
  if(name==='shield'){g.lineStyle(2,c,.9).drawCircle(0,0,11).drawCircle(0,0,3).lineStyle(0);return;}
  if(name==='dressing'){line(g,[[-5,-9],[5,-9],[5,-6],[7,-6],[7,10],[-7,10],[-7,-6],[-5,-6],[-5,-9]],c);line(g,[[-4,3],[4,3]],c);line(g,[[0,-1],[0,7]],c);return;}
  if(name==='bow'){line(g,[[-6,-12],[3,-8],[7,0],[3,8],[-6,12],[-6,-12]],c,1.5);line(g,[[-9,0],[11,0]],c);return;}
  line(g,[[-10,12],[8,-8]],c,2);polygon(g,[[4,-5],[13,-14],[11,-3]],c);
  if(name==='axe')polygon(g,[[4,-7],[12,-8],[14,0],[6,3]],c);
  else if(name==='ji')line(g,[[4,-7],[0,-2],[3,4],[10,2]],c);
  else line(g,[[-7,5],[0,12]],c);
}
function nativeBounds(node){
  const b=node.hitArea??node.getBounds(),ps=[[b.x,b.y],[b.x+b.width,b.y],[b.x,b.y+b.height],[b.x+b.width,b.y+b.height]].map(([x,y])=>node.localToGlobal(x,y));
  const x=Math.min(...ps.map(p=>p.x)),y=Math.min(...ps.map(p=>p.y));
  return {x,y,width:Math.max(...ps.map(p=>p.x))-x,height:Math.max(...ps.map(p=>p.y))-y};
}


// Mirror the same slim, lacquered status rail for both partners. Keep it off the silhouettes.
function duelRail(game,parent,reverse) {
  const root=add(parent,reverse?'rival':'self'),strip=add(root,'ink'),g=strip.graphics;
  polygon(g,[[0,0],[184,0],[167,36],[0,36]],0x120e0c,.75);
  polygon(g,[[0,0],[3,0],[3,36],[0,36]],0xa88146);
  polygon(g,[[5,0],[6,0],[6,36],[5,36]],0xe5c381,.75);
  line(g,[[8,1],[181,1],[175,13]],0xf1ca87,1,.67);
  line(g,[[8,34],[166,34],[168,30]],0xe5c381,1,.5);
  const crest=reverse?0xcb5341:0x50b3a1;
  polygon(g,[[12,10],[16,5],[20,10],[16,15]],crest);
  line(g,[[16,3],[22,10],[16,17],[10,10],[16,3]],0xe5c381,1,.84);
  const bar=(id,y,h,w,c)=>{
    const node=add(strip,id);
    polygon(g,[[12,y],[12+w,y],[12+w-3,y+h],[12,y+h]],0x060606,.92);
    polygon(node.graphics,[[0,0],[w,0],[w-3,h],[0,h]],c);
    node.graphics.beginFill(0xfff0ce,.36).drawRect(0,0,w-1,1).endFill();
    put(node,12,y);return node;
  };
  const lag=bar('loss',19,6,157,0xe3c092),life=bar('health',19,6,157,crest),energy=bar('stamina',27,3,154,0xe5be72);
  const label=word(game,root,'',{x:reverse?157:27,y:10,size:13,bold:true,align:reverse?'right':'left',baseline:'middle'});
  const value=word(game,root,'',{x:reverse?17:167,y:10,size:11,bold:true,color:C.gold,align:reverse?'left':'right',baseline:'middle'});
  const mountHp=bar('mount-health',37,3,152,0xb08e62),mountEnergy=bar('mount-energy',41,2,150,0xe5be72);
  if(reverse){strip.x=184;strip.scaleX=-1;}
  function set(n,x){visible(n,x>0);n.scaleX=clamp(x,.0001,1);}
  return {root,life,energy,update(man,trail){
    txt(label,say(REGIMENTS[man.regiment].name));txt(value,String(Math.max(0,Math.round(man.hp))));
    set(mountHp,man.horse?.alive?man.horse.hp/man.horse.maxHp:0);
    set(mountEnergy,man.horse?.alive?man.horse.st/100:0);
    set(life,man.hp/man.maxHp);set(lag,trail/man.maxHp);set(energy,man.st/man.maxSt);
  }};
}

// Use the exact same destination as the 3D ground marker. When the next
// ring leaves the camera, the compass keeps an arrow on the near edge.
function orderMarker(node,color,edge,large=false){
  const key=color+':'+edge;
  if(node._paint===key)return;
  node._paint=key;
  const g=node.graphics;
  g.clear();
  const r=large?10:5;
  if(edge){
    polygon(g,[[-6,-7],[6,0],[-6,7]],C.ink,.96);
    polygon(g,[[-4,-5],[4,0],[-4,5]],color);
    return;
  }
  const diamond=k=>[[0,-k],[k,0],[0,k],[-k,0]];
  polygon(g,diamond(r+2),C.ink,.9);
  polygon(g,diamond(r),color);
  polygon(g,diamond(r*.64),C.ink);
  polygon(g,diamond(r*.34),color);
  if(large){
    line(g,[[-6,12],[0,17],[6,12]],C.ink,4);
    line(g,[[-6,12],[0,17],[6,12]],color,2);
  }
}

export function createHud(game,{touch=false,semantics}={}){
  const reducedMotion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const root=add(game.ui,'battle-hud'),panels=add(root,'battle-panels'),plates=add(panels,'foes'),
    compass=add(panels,'compass'),me=add(panels,'fighter-status'),equipment=add(panels,'equipment'),
    keys=add(panels,'key-hints'),cross=add(root,'direction-cue'),shape=add(cross,'cross'),numbers=add(panels,'floating-values');
  visible(root,false);
  let duel=false;
  const pair=add(panels,'duel'),home=duelRail(game,pair,false),away=duelRail(game,pair,true);
  visible(pair,false);
  const compassBg=add(compass,'frame'),needle=add(compass,'needle');box(needle,2,24,C.gold,null,1);
  let cw=300;
  const ticks=Array.from({length:25},(_,i)=>({mark:add(compass,'tick-'+i),label:word(game,compass,'',{size:11,align:'center',color:C.muted})}));
  const exit=add(compass,'route-gate');disk(exit,4,C.good,.95);visible(exit,false);
  const meBg=add(me,'frame'),name=word(game,me,'',{x:8,y:4,bold:true,size:16}),arms=word(game,me,'',{x:8,y:23,size:11,color:C.muted});
  const hp=gauge(game,me,'health',194,17,C.hp,{number:true,trail:true}),st=gauge(game,me,'stamina',194,13,C.st,{number:true});
  put(hp.root,8,40);put(st.root,8,61);
  const horse=add(me,'horse'),horseTitle=word(game,horse,'',{x:8,y:0,size:12,color:C.muted}),pace=word(game,horse,'',{x:200,y:0,size:12,align:'right',color:C.gold});
  const horseHp=gauge(game,horse,'horse-hp',194,12,C.horse,{number:true}),horseSt=gauge(game,horse,'horse-st',194,6,C.st);
  put(horse,0,79);put(horseHp.root,8,16);put(horseSt.root,8,31);
  const skills=add(equipment,'skills'),slots=add(equipment,'slots');
  const keyFrame=add(keys,'hint-frame'),mode=add(panels,'modes'),modeFrame=add(mode,'mode-frame'),modeLine=word(game,mode,'',{size:12,bold:true,align:'right',baseline:'middle',color:C.gold});
  let keyWidth=220,modeWidth=220,keySignature='',modeSignature='';
  const keyLabels=Array.from({length:1},(_,i)=>word(game,keys,'',{x:-8,y:6+i*17,size:12,align:'right'}));
  const tell=tag(game,cross,'incoming',280,28,'',{size:14}),cover=tag(game,cross,'recovery',300,26,'',{size:13,color:C.gold});
  const banner=add(root,'banner'),bannerBg=add(banner,'frame'),bannerTitle=word(game,banner,'',{size:42,bold:true,align:'center'}),bannerSub=word(game,banner,'',{size:16,align:'center',color:C.muted});
  const toast=tag(game,root,'feedback',300,26,'',{size:14}),hint=tag(game,root,'click-hint',300,35,'',{size:15}),objective=tag(game,panels,'objective',320,28,'',{size:13,color:C.gold});
  const orderMark=add(panels,'mission-target'),orderBearing=add(compass,'mission-bearing');
  const orderFill=add(objective.root,'mission-progress');
  put(orderFill,2,25);
  const pool=Array.from({length:24},()=>{
    const root=add(numbers,'floating-number'),back=add(root,'backdrop'),label=word(game,root,'',{size:19,bold:true,align:'center',baseline:'middle',color:C.gold,stroke:1,strokeColor:C.ink});
    visible(root,false);return {root,back,label,life:0,anchor:null,look:null,layout:null,serial:0,frame:{}};
  });
  for(const n of [tell.root,cover.root,banner,toast.root,hint.root,objective.root])visible(n,false);
  const mark=add(cross,'exchange-mark');
  let cueLife=0;
  let currentHero=null,meShown=0,plateViews=[],slotViews=[],skillViews=[],bannerTimer=0,bannerDuration=0,toastTimer=0,kind='',layoutKey='';
  let feedbackSafeKey='',feedbackSerial=0;
  const sampleFeedback=n=>floatingFeedback(FEEDBACK_LIFETIME-n.life,!!reducedMotion?.matches);
  function positionFeedback(n,shown){
    visible(n.root,n.life>0&&!!n.layout);if(!n.root.visible)return;
    const frame=placedFeedbackFrame(n.layout,shown,n.frame);
    put(n.root,frame.x,frame.y);n.root.alpha=frame.alpha;n.root.scaleX=n.root.scaleY=frame.scale;
  }
  function feedbackPeers(n){return pool.filter(x=>x!==n&&x.life>0&&x.layout).map(x=>x.layout);}
  function admitFeedback(n,m,shown){
    if(!n.layout&&n.life>0&&feedbackVisibleAt(n.anchor,n.look,m.screen,shown))
      n.layout=placeFloatingFeedback(n.anchor,n.look,m.safe,feedbackPeers(n));
    positionFeedback(n,shown);
  }
  function reflowFeedback(m){
    const a=m.safe,key=[a.left,a.top,a.width,a.height].join(':');
    if(feedbackSafeKey===key)return;feedbackSafeKey=key;
    const peers=[];
    for(const n of pool.filter(item=>item.life>0).sort((x,y)=>x.serial-y.serial)){
      const shown=sampleFeedback(n);
      n.layout=n.layout||feedbackVisibleAt(n.anchor,n.look,m.screen,shown)
        ?placeFloatingFeedback(n.anchor,n.look,a,peers):null;
      if(n.layout)peers.push(n.layout);
      positionFeedback(n,shown);
    }
  }
  function place(force=false){
    const m=cssLayer(game,root),a=m.safe,mid=a.left+a.width/2,k=[a.left,a.top,a.width,a.height,touch,currentHero?.horse?1:0].join(':');
    reflowFeedback(m);
    if(!force&&layoutKey===k)return m;layoutKey=k;
    const short=a.height<440,portrait=a.height>a.width;
    const meHeight=currentHero?.horse?122:79;
    // The compass occupies only the safe lane left of Pause; in landscape its
    // lane also excludes the status card, so neither can hide the health or bearing.
    const compassLeft=touch?(portrait?a.left+8:a.left+226):a.left+8;
    const compassRight=a.right-(touch?64:8),laneWidth=Math.max(90,compassRight-compassLeft);
    cw=Math.min(portrait&&touch?420:300,laneWidth);
    const compassX=clamp(mid-cw/2,compassLeft,Math.max(compassLeft,compassRight-cw));
    box(compassBg,cw,34,C.ink,C.edge,.70);put(compass,compassX,a.top+5);put(needle,cw/2-1,1);
    box(meBg,210,meHeight,C.ink,C.edge,.86);
    put(me,a.left+8,touch?(portrait?a.top+46:a.top+7):a.bottom-(meHeight+12));
    const sw=Math.max(1,slotViews.length*38-4),aw=Math.max(1,skillViews.length*92-4),w=Math.max(sw,aw);
    visible(equipment,!touch);const scale=touch?1:clamp((a.width-260)/w,.6,1);equipment.scaleX=equipment.scaleY=scale;
    put(equipment,mid-w*scale/2,a.bottom-90*scale);put(slots,(w-sw)/2,42);put(skills,(w-aw)/2,0);
    keyWidth=Math.min(248,Math.max(170,a.width*.24));modeWidth=Math.min(275,Math.max(170,a.width*.27));
    put(keys,a.right-14,a.top+Math.max(39,(a.height-245)/2));
    put(mode,a.right-12,a.bottom-34);put(modeLine,-8,14);
    visible(mode,!touch);
    const cx=m.screen.width/2,cy=m.screen.height/2;put(cross,cx,cy);cross.scaleX=cross.scaleY=short?.78:1;
    const msgW=Math.min(310,a.width-20);tell.resize(msgW,28);cover.resize(msgW,26);
    put(cover.root,-msgW/2,62);toast.resize(msgW,26);hint.resize(msgW,35);
    put(toast.root,mid-msgW/2,Math.min(a.bottom-40,cy+82));put(hint.root,mid-msgW/2,cy+46);
    const bannerLaneLeft=touch&&!portrait?a.left+226:a.left+8;
    const bannerLaneRight=touch&&!portrait?a.right-64:a.right-8;
    const bannerLaneWidth=Math.max(90,bannerLaneRight-bannerLaneLeft);
    const objW=Math.min(320,bannerLaneWidth);
    const objMid=clamp(mid,bannerLaneLeft+objW/2,Math.max(bannerLaneLeft+objW/2,bannerLaneRight-objW/2));
    const objY=touch&&portrait?me.y+meHeight+8:a.top+43;
    objective.resize(objW,28);put(objective.root,objMid-objW/2,objY);
    // Reserve the area over the opponent for the pose and nameplate.
    // On the road the text shares the compass lane, leaving the line visible.
    put(tell.root,(objMid-cx)/cross.scaleX-msgW/2,(objY+(objective.root.visible?32:0)-cy)/cross.scaleY);
    if(duel) {
      const end=a.right-(touch?60:10),left=a.left+10;
      const scale=clamp((end-left-10)/368,.55,1.18);
      pair.scaleX=pair.scaleY=scale;put(pair,left,a.top+8);
      put(away.root,(end-left)/scale-184,0);
      const w=Math.min(190,a.width-20),top=a.top+9+(end-left<184*scale*2+w+18?Math.ceil(36*scale)+5:3);
      const x=(left+end)/2-w/2;
      for(const tag of [toast,hint]){tag.resize(w,24);put(tag.root,x,top);box(tag.bg,w,24,0x120e0c,null,.74);}
      tell.resize(w,24);cover.resize(w,24);
      for(const tag of [tell,cover]) put(tag.root,(x-cx)/cross.scaleX,(top-cy)/cross.scaleY);
    }
    const start=kind==='start';
    // Opening banners are deliberately short-lived but never dim the persistent
    // self status. Portrait stacks beneath it; landscape uses the free center lane.
    const span=text=>[...text].reduce((n,c)=>n+(c.codePointAt(0)>255?1:.6),0);
    const px=Math.min(start?34:58,Math.max(24,a.width*.075));
    const desktopWidth=Math.max(320,span(bannerTitle.text)*px+100,span(bannerSub.text)*16+90);
    const bw=!touch?Math.min(a.width-16,desktopWidth):start?Math.min(bannerLaneWidth,Math.max(220,a.width*.36)):Math.min(a.width-16,Math.max(270,a.width*.52));
    const bx=start&&touch?clamp(mid,bannerLaneLeft+bw/2,Math.max(bannerLaneLeft+bw/2,bannerLaneRight-bw/2)):mid;
    const by=start?(touch&&portrait?objY+(objective.root.visible?34:0)+5:a.top+(objective.root.visible?77:43)):a.top+a.height*.25;
    put(banner,bx,by);
    const inset=bw>=290?66:18;
    const size=Math.min(px,Math.max(16,(bw-inset)/Math.max(1,span(bannerTitle.text))));
    setFont(bannerTitle,size);put(bannerTitle,0,1);put(bannerSub,0,size+7);
    fit(bannerSub,bw-inset,16,11);bannerPlaque(bannerBg,bw,size+(bannerSub.text?34:14));put(bannerBg,-bw/2,-4);
    return m;
  }
  const stopResize=game.browser.onScreenChange(()=>place(true));
  function setup(fight){
    duel=!!fight.sparring;
    visible(me,!duel);visible(plates,!duel);visible(pair,duel);visible(cross,true);visible(numbers,true);
    cueLife=0;visible(mark,false);
    toastTimer=0;visible(toast.root,false);visible(hint.root,false);
    currentHero=fight.hero;meShown=currentHero.hp;
    for(const p of plateViews){p.root.dispose();p.mark.dispose();}
    for(const p of [...slotViews,...skillViews])p.root.dispose();
    const h=fight.hero,r=REGIMENTS[h.regiment];txt(name,say(r.name));txt(arms,say(r.arms));fit(arms,194,11,9);txt(horseTitle,t('horse'));visible(horse,!!h.horse);
    plateViews=fight.men.filter(m=>m.side==='foe').map((man,i)=>{
      const node=add(plates,'foe-'+i),bg=add(node,'frame'),label=word(game,node,'',{x:66,y:3,align:'center',size:12,bold:man.rank==='boss'});
      box(bg,132,man.horse?37:29,C.ink,man.rank==='boss'?C.gold:C.edge,.72);
      const n=man.titleKey?t(man.titleKey):say(REGIMENTS[man.regiment].name);txt(label,man.rank==='troop'?t('expeditionTroop',{name:n}):n);fit(label,130,12,9);
      const hp=gauge(game,node,'hp',126,7,C.hp,{trail:true});put(hp.root,3,19);
      const hhp=man.horse?gauge(game,node,'horse-hp',126,5,C.horse):null;if(hhp)put(hhp.root,3,29);
      const mark=add(compass,'mark-'+i);disk(mark,man.rank==='boss'?4:3,C.danger,.9);
      const focus=add(node,'focus');
      polygon(focus.graphics,[[60,-11],[72,-11],[66,-4]],C.gold);
      visible(node,false);return {root:node,man,mark,hp,hhp,focus,shown:man.hp};
    });
    const itemNames={yulin:['sabre','shield'],tiger:['jian',null],vanguard:['axe',null],plume:['ji',null],archer:['bow','knife']}[h.regiment];
    slotViews=Array.from({length:10},(_,i)=>{
      const node=add(slots,'slot-'+i),bg=add(node,'frame'),symbol=add(node,'icon'),item=i===0?itemNames[0]:i===1?itemNames[1]:i===2?'dressing':null;
      itemIcon(symbol,item);put(symbol,17,18);word(game,node,String((i+1)%10),{x:3,y:1,size:10,color:C.muted});
      const count=word(game,node,'',{x:31,y:24,size:11,bold:true,align:'right'});
      put(node,i*38,0);box(bg,34,36,C.ink,item?C.edge:0x554837,item ? .85 : .42);
      return {root:node,bg,item,count};
    });
    skillViews=[0,1,'art',...(ARTS[h.r.offArt]?['off']:[])].map((slot,i)=>{
      const node=add(skills,'ability-'+slot),bg=add(node,'frame'),isArt=slot==='art'||slot==='off';
      word(game,node,slot==='art'?'X':slot==='off'?'Z':slot===0?'R':'T',{x:4,y:2,size:11,bold:true,color:C.gold});
      const title=word(game,node,'',{x:44,y:4,size:12,align:'center',bold:true}),note=word(game,node,'',{x:44,y:18,size:10,align:'center',color:C.muted});
      const meter=gauge(game,node,'progress',80,6,C.st);put(meter.root,4,32);put(node,i*92,0);box(bg,88,40);
      return {root:node,bg,title,note,meter,slot,art:isArt};
    });
    visible(orderMark,false);visible(orderBearing,false);visible(orderFill,false);objective.label.color=C.gold;
    visible(objective.root,false);visible(exit,false);for(const n of pool){n.life=0;visible(n.root,false);}place(true);
  }
  // Use the measured native label width once glyph preparation completes. An initial
  // estimate avoids a backdrop flashing too wide while the atlas is still preparing.
  function compactFrame(frame,labels,cap,height,minimum,measured=false){
    const widthOf=label=>{
      if(measured&&Number.isFinite(label.width)&&label.width>0)return label.width;
      const size=labelLayout.get(label)?.cssSize??12;
      return [...label.text].reduce((n,c)=>n+size*(c.codePointAt(0)>255?1:.58),0);
    };
    const w=Math.ceil(clamp(Math.max(0,...labels.map(widthOf))+20,minimum,cap));
    box(frame,w,height,C.ink,C.edge,.76);put(frame,-w,0);
  }
  function refreshHintFrame(frame,labels,cap,height,min,signature,isCurrent){
    compactFrame(frame,labels,cap,height,min);
    // The promise is tied to this text revision, not refreshed every battle tick.
    Promise.allSettled(labels.map(label=>label.ready)).then(()=>{
      if(!root.isDisposed&&isCurrent(signature))compactFrame(frame,labels,cap,height,min,true);
    });
  }
  function showOrder(fight,project,yaw,a) {
    const {hero:h,mission:m}=fight,goal=missionTarget(fight);
    const tint=m.complete?C.good:C.gold;
    const inside=m.kind==='hold'&&!m.complete&&atExpeditionGate(h,goal);
    const progress=m.complete?1:m.kind==='hold'?m.held/m.duration:
      m.kind==='relay'?m.lit/m.points.length:1-goal.hp/goal.maxHp;
    box(orderFill,objective.w-4,2,tint,null,.98);
    visible(orderFill,progress>0);
    orderFill.scaleX=clamp(progress,.0001,1);
    objective.label.color=m.limit-fight.time<=10||inside&&m.interruptedUntil>fight.time?C.danger:inside?C.good:tint;
    visible(orderBearing,!inside&&!fight.over);
    visible(orderMark,false);
    if(!orderBearing.visible)return;
    const angle=wrap(Math.atan2(goal.x-h.x,goal.z-h.z)-yaw);
    const x=cw/2-angle*180/Math.PI*2,edge=x<9||x>cw-9;
    orderMarker(orderBearing,tint,edge);
    orderBearing.scaleX=edge&&x<9?-1:1;
    put(orderBearing,clamp(x,9,cw-9),26);
    const hunt=!m.complete&&m.kind==='hunt';
    const at=project?.([goal.x,hunt?(goal.floor??0)+2.15:1.1,goal.z]);
    if(!at)return;
    const y=at[1]-(hunt?55:0);
    if(at[0]<a.left+14||at[0]>a.right-14||y<a.top+88||y>a.bottom-23)return;
    orderMarker(orderMark,tint,false,true);
    visible(orderMark,true);
    put(orderMark,at[0],y);
  }
  function update(dt,fight,{line:selected,preparedLine,incoming,guard,locked,project,yaw=0,input={}}){
    const h=fight.hero,m=place(),a=m.safe;
    if(cueLife>0) {
      cueLife=Math.max(0,cueLife-dt);
      mark.alpha=Math.min(1,cueLife/.105);
      visible(mark,cueLife>0);
    }
    visible(panels,!input.hidePanels);
    visible(compass,!fight.sparring);
    visible(equipment,!touch&&(!fight.sparring||fight.fullKit));
    meShown=meShown?meShown+(h.hp-meShown)*(1-Math.exp(-dt*3)):h.hp;
    if(duel)home.update(h,meShown);
    hp.set(h.hp,h.maxHp,meShown);st.set(h.st,h.maxSt,h.st,h.st<25);
    if(h.horse){
      horseHp.set(h.horse.hp,h.horse.maxHp);horseSt.set(h.horse.st,100);horse.alpha=h.horse.alive?(h.mounted?1:.68):.35;
      const key=!h.mounted||!h.horse.alive?'':h.horse.speed<-.12?'horseReverse':h.horse.galloping?'horseGallop':'';
      txt(pace,key?t(key):'');
    }
    const heading=(((-yaw*180/Math.PI)%360)+360)%360,quarters=t('compass').split(','),center=cw/2;
    if(!duel)ticks.forEach((tick,i)=>{
      const deg=(Math.floor(heading/15)-12+i)*15,x=center+(deg-heading)*2,q=((deg%360)+360)%360,major=q%90===0;
      visible(tick.mark,x>=5&&x<=cw-5);visible(tick.label,major&&x>=12&&x<=cw-12);
      box(tick.mark,major?2:1,major?9:q%45===0?6:4,C.muted,null,.85);put(tick.mark,x,20);
      if(major){txt(tick.label,quarters[q/90]??'');put(tick.label,x,5);}
    });
    function bearing(node,x,z,on){
      const off=wrap(Math.atan2(x-h.x,z-h.z)-yaw),p=center-off*180/Math.PI*2;
      visible(node,on&&p>6&&p<cw-6);put(node,p,30);node.alpha=Math.abs(off)>Math.PI/2 ? .5 : 1;
    }
    visible(exit,false);
    if(fight.mission){
      showOrder(fight,project,yaw,a);
      if(fight.over)incoming=null;
    }
    else if(fight.exit)bearing(exit,fight.exit.x,fight.exit.z,!plateViews.some(p=>p.man.alive));
    for(const p of plateViews){
      const man=p.man;p.shown+=(man.hp-p.shown)*(1-Math.exp(-dt*3));p.hp.set(man.hp,man.maxHp,p.shown);
      if(duel){away.update(man,p.shown);continue;}
      visible(p.focus,locked && man.id===h.focusId);
      if(p.hhp){p.hhp.set(man.horse.hp,man.horse.maxHp);visible(p.hhp.root,man.mounted);}
      const at=project?.([man.x,(man.floor??0)+(man.mounted?3.05:2.15),man.z]);
      const on=!!at&&man.alive&&!man.waiting&&at[0]>=a.left+66&&at[0]<=a.right-66&&at[1]>=a.top+39&&at[1]<=a.bottom;
      visible(p.root,on);if(on)put(p.root,at[0]-66,at[1]-(man.horse?37:29));
      bearing(p.mark,man.x,man.z,man.alive&&!man.waiting);
    }
    const inHand=h.regiment==='archer'?(h.knife?1:0):0;
    slotViews.forEach((s,i)=>{box(s.bg,34,36,i===inHand?0x65513a:C.ink,i===inHand?C.gold:s.item?C.edge:0x554837,s.item?.length ? .85 : .42);if(i===2){txt(s.count,h.dressings);s.root.alpha=h.dressings>0?1:.42;}});
    for(const s of skillViews){
      const id=s.slot==='art'?(h.mounted?h.r.mountedArt:h.r.art):s.slot==='off'?h.r.offArt:h.skills[s.slot],item=(s.art?ARTS:SKILLS)[id];
      txt(s.title,item?say(item.name):t('noArt'));fit(s.title,80,12,8);
      if(!item){s.root.alpha=.42;txt(s.note,'');s.meter.set(0,1);continue;}
      const wait=(s.art?h.artCool[id]:h.cool[s.slot])??0,note=s.art&&item.mounted&&(h.horse?.speed??0)<item.run?t('needRun'):!s.art&&h.mounted?t('needFoot'):'';
      txt(s.note,note||(wait>0?String(Math.ceil(wait)):''));fit(s.note,80,10,8);
      const value=s.art?(item.rage?Math.min(1,h.rage/item.rage):1):1-clamp(wait/item.cool,0,1);
      s.meter.set(value,1);const ready=s.art&&value>=1&&wait<=0;
      box(s.bg,88,40,note?0x302923:ready?0x735132:C.ink,ready?C.gold:C.edge,.86);s.root.alpha=note ? .75 : 1;
    }
    visible(keys,!touch&&!!input.keyHints&&(!fight.sparring||fight.fullKit));visible(mode,!touch);
    if(!touch){
      const modeText=(input.precise?'Q '+t('precisionCancel')+'  ':'')+'B '+(input.combo?t('combo'):t('single'))+'  V '+(input.view==='first'?t('viewFirst'):t('viewThird'))+(duel?'  '+t(locked?'freeToggle':'followToggle'):locked?'  '+t('lock'):'');
      const nextMode=[m.scale,modeWidth,modeText].join(':');
      if(nextMode!==modeSignature){
        modeSignature=nextMode;txt(modeLine,modeText);fit(modeLine,modeWidth-6,12,10);
        refreshHintFrame(modeFrame,[modeLine],modeWidth,28,92,nextMode,s=>s===modeSignature);
      }
      const tip = incoming ? incoming.line ? t('guardMouse') : 'WASD  '+t('evade')
        : h.mounted ? 'A D  '+t('horseSteer')
        : h.draw ? '2  '+t('swap')
        : h.hp<h.maxHp*.45 && h.dressings ? '3  '+t('dressing')
        : h.st < 15 ? t('guardMouse') : 'Space  '+t('jump');
      const labels=[tip],nextKeys=[m.scale,keyWidth,input.keyHints,tip].join(':');
      if(nextKeys!==keySignature){
        keySignature=nextKeys;keyLabels[0].color=C.gold;
        keyLabels.forEach((l,i)=>{txt(l,labels[i]??'');fit(l,keyWidth-8,12,10);visible(l,i<labels.length);});
        refreshHintFrame(keyFrame,keyLabels.slice(0,labels.length),keyWidth,labels.length*17+12,110,nextKeys,s=>s===keySignature);
      }
    }
    const bow=h.regiment==='archer'&&!h.knife,window=recoveryGuardWindow(h);
    const guardLine=bow?null:input.precise?(incoming?.direction??incoming?.line):incoming?.line;
    const direction=directionCue(h,input,selected,preparedLine,guard);
    // Keep the threat label above the bout. Lower only the reticle, never the bow sight.
    shape.y = !bow && fight.men.some(m=>m.side==='foe' && m.alive && Math.hypot(m.x-h.x,m.z-h.z)<3.6)
      ? Math.min(108,a.height*.18) : 0;
    paintDirection(shape,direction,guardLine,guard,locked,bow,h.draw?h.draw.t/h.r.bow.draw:0,
      window,input.touch?.withdraw,h.act?.held,h.queuedSwing?.direction);
    visible(tell.root,!!incoming);
    if(incoming){
      if(bannerTimer>0&&kind==='start'){visible(banner,false);bannerTimer=0;}
      const skill=SKILLS[incoming.id]??ARTS[incoming.id],action=guardLine?t('guard')+' '+ARROWS[guardLine]:t('evade'),label=skill?say(skill.name):incoming.kind==='kick'?t('kick'):'';
      txt(tell.label,label?action+' · '+label:action);fit(tell.label,tell.w,14,10);
      const width=clamp(24+Array.from(tell.label.text).reduce((w,c)=>w+(c.codePointAt(0)>255?15:9),0),74,tell.w);
      put(tell.bg,(tell.w-width)/2,0);
      box(tell.bg,width,tell.h,incoming.progress>=.68?0x6c241b:0x3d1713,C.danger,.90);
    }
    visible(cover.root,window&&(!duel||!incoming)&&!(fight.mission&&fight.over));
    if(window){txt(cover.label,t(h.prev?.guard?'guardRecoveryRetry':'guardRecovery'));fit(cover.label,cover.w,13,10);}
    if(bannerTimer>0){bannerTimer=Math.max(0,bannerTimer-dt);banner.alpha=sceneBannerOpacity(bannerTimer,bannerDuration,!!reducedMotion?.matches);visible(banner,bannerTimer>0);}
    if(toastTimer>0){toastTimer=Math.max(0,toastTimer-dt);const alpha=noticeOpacity(toastTimer);if(toast.root.alpha!==alpha)toast.root.alpha=alpha;visible(toast.root,toastTimer>0&&(!duel||(!window&&!incoming)));}
    for(const n of pool)if(n.life>0){n.life=Math.max(0,n.life-dt);admitFeedback(n,m,sampleFeedback(n));}
  }
  const handles=[];
  if(semantics)handles.push(semantics.add({id:'battle-objective',role:'text',describe:()=>({
    name:objective.label.text,hidden:!root.visible||!panels.visible||!objective.root.visible,bounds:nativeBounds(objective.root)
  })}));
  if(semantics)for(const [id,node,label,value] of [['hp',hp.root,()=>t('health'),()=>currentHero?.hp],['st',st.root,()=>t('stamina'),()=>currentHero?.st]]){
    handles.push(semantics.add({id:'battle-'+id,role:'text',describe:()=>({name:label()+' '+Math.round(value()??0),hidden:!root.visible||!panels.visible,bounds:nativeBounds(duel?(id==='hp'?home.life:home.energy):node)})}));
  }
  return {
    root,setup,update,
    exchange(note){
      const cue=contactCues[note];
      if(cue){
        exchangeMark(mark,cue);
        cueLife=.20;
        mark.alpha=1;
        visible(mark,true);
      }
      const tone=['taken','blocked'].includes(cue)?'bad':['parry','guard','landed'].includes(cue)?'good':'';
      this.toast(t(note),tone);
    },
    review(){
      visible(pair,false);visible(cross,false);visible(numbers,false);visible(panels,false);
    },show(on){visible(root,on);if(on)place(true);},
    objective(value){txt(objective.label,value);fit(objective.label,objective.w,13,10);const shown=objective.root.visible;visible(objective.root,!!value);if(shown!==!!value)place(true);},
    banner(value,sub='',seconds=2.2,type=''){kind=type;bannerTimer=bannerDuration=seconds;txt(bannerTitle,value);txt(bannerSub,sub);bannerTitle.color=kind==='lose'?C.danger:C.gold;banner.alpha=sceneBannerOpacity(seconds,seconds,!!reducedMotion?.matches);visible(banner,seconds>0);place(true);},
    hideBanner(){visible(banner,false);bannerTimer=bannerDuration=0;},
    toast(value,type=''){txt(toast.label,value);fit(toast.label,toast.w,14,10);toast.label.color=type==='bad'?C.danger:type==='good'?C.good:C.paper;toastTimer=.9;toast.root.alpha=1;visible(toast.root,true);},
    number(at,value,type=''){
      if(!at||duel)return;
      const m=hudMetrics(game),look=feedbackLook(type,value);
      reflowFeedback(m);
      const n=pool.find(x=>x.life<=0)??pool.reduce((a,b)=>a.life<b.life?a:b);
      n.anchor=[at[0],at[1]];n.look=look;n.life=FEEDBACK_LIFETIME;n.serial=++feedbackSerial;n.layout=null;
      txt(n.label,value);n.label.color=look.text;
      setFont(n.label,Math.max(10,Math.min(look.size,(look.width-14)/Math.max(1,[...String(value)].length*.66))));feedbackPlate(n.back,look);put(n.label,0,look.height/2);
      admitFeedback(n,m,sampleFeedback(n));
    },
    hint(value){txt(hint.label,value);fit(hint.label,hint.w,15,10);visible(hint.root,!!value);},
    snapshot(){return {visible:root.visible,skillCount:skillViews.length,slotCount:slotViews.length,compass:compass.visible,plates:plateViews.length};},
    touch,dispose(){stopResize();for(const h of handles)h.remove();root.dispose();}
  };
}

// Retain exact routed session ownership. A terminal that cannot reach its retired target cancels.
function own(pointer,target,{begin,move,end,cancel}){
  let owner=null,enabled=true;
  const stop=()=>{if(owner!==null){owner=null;cancel?.();}};
  const terminal=(contact,commit)=>{if(owner!==contact.session)return;owner=null;(commit?end:cancel)?.(contact);};
  const removers=[target.on(pointer.events.begin,({payload:p})=>{if(!enabled||owner!==null)return;owner=p.session;begin?.(p);}),
    target.on(pointer.events.move,({payload:p})=>{if(owner===p.session)move?.(p);}),
    target.on(pointer.events.end,({payload:p})=>terminal(p,true)),
    target.on(pointer.events.cancel,({payload:p})=>terminal(p,false)),
    pointer.observe(n=>{if(owner===n.contact.session&&(n.kind==='end'||n.kind==='cancel')){owner=null;cancel?.(n.contact);}})];
  return {cancel:stop,setEnabled(on){enabled=!!on;if(!on)stop();},dispose(){stop();for(const f of removers)f();}};
}


// Each control uses the native routed input. Bespoke move/hold behavior is game logic, not a second host input path.
export function createTouchControls(game,input,{onPause=()=>{},semantics}={}){
  const root=add(game.ui,'touch-controls'),pointer=game.browser.pointer,st=input.state,targets={},handles=[],owners=[],controls=[],display={};
  let shown=false,hero=null,layout='',mountAction='mount';
  const look=targets.look=add(root,'touch-look');look.touchEnabled=true;
  const stick=targets.stick=add(root,'touch-stick'),stickBase=add(stick,'base'),thumb=add(stick,'thumb');stick.touchEnabled=true;
  const spec=[['attack','attack'],['guard','guard'],['kick','kick'],['step','jump'],['skill0','skills'],['skill1','skills'],['art','art'],['offArt','artShield'],['swap','swap'],['mount','mountUp'],['heal','dressing'],['pause','paused']];
  for(const [id,key] of spec){
    const node=targets[id]=add(root,'touch-'+id),bg=add(node,'frame'),label=word(game,node,t(key),{align:'center',baseline:'middle',size:14,bold:true}),sub=word(game,node,'',{align:'center',baseline:'middle',size:10,color:C.gold});
    display[id]={node,bg,label,sub,key,enabled:true,w:48,h:48};node.touchEnabled=true;
  }
  function style(id,{active=false,ready=false,waiting=false,disabled=false,highlight=false}={}){
    const d=display[id],base=id==='attack'?0x61291e:id==='guard'?0x294e45:id==='pause'?0x4e4030:0x34281e;
    const color=disabled?0x393530:active?0xa47b42:ready?0x655137:waiting?0x3c342c:base;
    if(st.precise && (id==='attack'||id==='guard') && d.w>=60) {
      const dir=id==='guard'?st.touch.guardDirection??(hero?.guard&&hero.guardDirection):st.direction;
      paintSeal(d,id==='guard',active,highlight,dir,st.touch.withdraw);
    } else box(d.bg,d.w,d.h,color,highlight||active||ready?C.gold:C.edge,.9);
    d.node.alpha=disabled ? .48 : 1;
    d.enabled=!disabled;d.node.touchEnabled=!disabled;d.label.color=disabled?C.muted:C.paper;
  }
  const markDevice=()=>{st.lastDevice='touch';};
  let lastLook=null,attackAt=null,strikeLine=null,holding=false,holdTimer=0;
  const cssPoint=p=>[p.globalX*game.browser.screen.scale,p.globalY*game.browser.screen.scale];
  const movement=createMovementControl({input:pointer,target:stick,radius:50/game.browser.screen.scale,deadZone:0,onMovement:({x,y})=>{
    st.touch.move=[x,y];if(shown)markDevice();const half=(stick.hitArea?.width??104)/2;put(thumb,half+x*36,half+y*36);
  }});
  controls.push(movement);owners.push(own(pointer,stick,{begin:markDevice}));
  owners.push(own(pointer,look,{begin(p){lastLook=cssPoint(p);markDevice();},move(p){
    if(!lastLook)return;const at=cssPoint(p);st.yaw-=(at[0]-lastLook[0])*.006;st.pitch=clamp(st.pitch+(at[1]-lastLook[1])*.004,-.35,.75);lastLook=at;
  },end(){lastLook=null;},cancel(){lastLook=null;}}));
  let strikeAim=null, guardAim=null;
  function finishAttack(commit=false){
    clearTimeout(holdTimer);holdTimer=0;
    if (strikeAim) {
      const withdraw = commit && strikeAim.withdraw;
      input.endHeldTouchAttack(commit && !withdraw, withdraw);
      if (commit && st.combo && !withdraw) st.touch.tapAttack=true;
      st.touch.withdraw=false;
      strikeAim=null;
    } else {
      if(commit&&!holding){st.touch.tapAttack=true;st.touch.strikeLine=strikeLine;}
      input.endHeldTouchAttack(commit);
    }
    attackAt=null;strikeLine=null;holding=st.touch.attack=false;style('attack');
  }
  owners.push(own(pointer,targets.attack,{
    begin(p){
      attackAt=cssPoint(p);markDevice();style('attack',{active:true});
      if (st.precise) {
        strikeAim=startAim(...attackAt);
        // Prepare immediately. Charge is measured by the simulation from this press.
        holding=st.touch.attack=st.combo||input.beginHeldTouchAttack();
        return;
      }
      holdTimer=setTimeout(()=>{if(!shown||!attackAt)return;holding=st.touch.attack=true;input.beginHeldTouchAttack(strikeLine);},200);
    },
    move(p){
      if (!attackAt) return;
      const at=cssPoint(p);
      if (strikeAim) {
        updateAim(strikeAim,...at);
        if(strikeAim.direction)input.aimHeldTouchAttack(strikeAim.direction);
        st.touch.withdraw=!st.combo && strikeAim.withdraw;
        return;
      }
      if(holding&&strikeLine!==null)return;
      const dx=at[0]-attackAt[0],dy=at[1]-attackAt[1];
      if(Math.hypot(dx,dy)>22){if(st.touch.bow&&!holding)clearTimeout(holdTimer);strikeLine=Math.abs(dx)>Math.abs(dy)?dx>0?'R':'L':dy<0?'O':'T';if(holding)input.aimHeldTouchAttack(strikeLine);}
    },
    end(){finishAttack(true);},cancel(){finishAttack(false);}
  }));
  owners.push(own(pointer,targets.guard,{
    begin(p){
      markDevice();st.touch.guard=st.touch.tapGuard=true;
      guardAim=st.precise?startAim(...cssPoint(p)):null;
      st.touch.guardDirection=null;style('guard',{active:true});
    },
    move(p){
      if(!guardAim)return;
      updateAim(guardAim,...cssPoint(p));
      st.touch.guardDirection=guardAim.direction;
    },
    end(){guardAim=null;st.touch.guard=false;style('guard');},
    cancel(){guardAim=null;st.touch.guardDirection=null;st.touch.guard=st.touch.tapGuard=false;style('guard');}
  }));
  // Original action buttons fire on down; the engine owns pressed state and cancellation.
  for(const id of ['kick','step','skill0','skill1','art','offArt','swap','mount','heal','pause']){
    const control=createActionControl({input:pointer,target:targets[id],activation:id==='pause'?'releaseInside':'capturedRelease',
      onPressChange(down){if(!shown)return;if(!down){style(id);return;}markDevice();style(id,{active:true});if(id!=='pause')st.once[id==='mount'?mountAction:id]=true;},
      onActivate(){if(id==='pause'&&shown){markDevice();onPause('touch');}}});
    controls.push(control);display[id].control=control;
  }
  function shownIds(){
    if(st.sparring)return ['attack','guard','step',...(hero?.horse?['mount']:[]),...(hero?.r.bow?['swap']:[])];
    return spec.map(([id])=>id).filter(id=>id!=='pause'&&(!hero||id!=='swap'||hero.regiment==='archer')&&(!hero||id!=='mount'||hero.horse)
      &&(!hero||id!=='art'||ARTS[hero.r.art]||ARTS[hero.r.mountedArt])&&(!hero||id!=='offArt'||ARTS[hero.r.offArt]));
  }
  function place(force=false){
    const m=cssLayer(game,root),a=m.safe,ids=shownIds(),key=[a.left,a.top,a.width,a.height,m.scale,st.precise,...ids].join(':');
    if(!force&&key===layout)return;layout=key;
    const b=touchLayout(a,ids,st.precise||st.sparring);targetBox(look,b.look);targetBox(stick,b.stick);
    const r=b.stick.width/2;disk(stickBase,r-2,0x352b24,.54,C.edge);put(stickBase,r,r);disk(thumb,r*.39,0xa68c61,.8,C.gold);put(thumb,r+st.touch.move[0]*36,r+st.touch.move[1]*36);
    movement.setGeometry({radius:50/m.scale,deadZone:0});
    for(const [id] of spec){
      const d=display[id],v=b[id];visible(d.node,!!v);if(!v){d.control?.setEnabled(false);continue;}
      targetBox(d.node,v);d.w=v.width;d.h=v.height;put(d.label,v.width/2,v.height/2);put(d.sub,v.width/2,v.height-11);setFont(d.label,14);style(id);
      d.control?.setEnabled(shown);
    }
  }
  function reset(){
    for(const o of owners)o.cancel();
    movement.setEnabled(false);st.touch.move=[0,0];st.touch.tapAttack=st.touch.tapGuard=false;st.touch.strikeLine=null;
    if(shown)movement.setEnabled(true);
    for(const c of controls)if(c!==movement){c.setEnabled(false);if(shown)c.setEnabled(true);}
    const b=stick.hitArea;if(b)put(thumb,b.width/2,b.height/2);
  }
  const stopClear=input.onClear(reset),stopResize=game.browser.onScreenChange(()=>{reset();place(true);});
  if(semantics){
    for(const [id,key] of spec){
      const d=display[id];handles.push(semantics.add({id:'battle-touch-'+id,role:'button',describe:()=>({name:d.label.text||t(key),hidden:!shown||!d.node.visible,disabled:!d.enabled,bounds:nativeBounds(d.node)}),
        onActivate(){if(!shown||!d.enabled)return;markDevice();if(id==='pause')onPause('touch');else if(id==='attack')st.touch.tapAttack=true;else if(id==='guard')st.touch.tapGuard=true;else st.once[id==='mount'?mountAction:id]=true;}}));
    }
    for(const [id,label] of [['stick','moveStick'],['look','lookDrag']])handles.push(semantics.add({id:'battle-touch-'+id,role:'text',describe:()=>({name:t(label),hidden:!shown,bounds:nativeBounds(targets[id])})}));
  }
  function cool(h){
    if(!shown)return;hero=h;place();
    const {attack,guard}=display;
    style('guard',{active:st.touch.guard,highlight:recoveryGuardWindow(h)});
    style('attack',{active:!!attackAt});
    const precise=st.precise;
    const withdrawing=precise && st.touch.withdraw;
    txt(attack.label,t(withdrawing?'precisionCancel':'attack'));
    const ready=st.touch.attack&&!st.combo;
    const caption=ready?(strikeAim?.canWithdraw?'precisionReturn':'precisionRelease'):'precisionAim';
    txt(attack.sub,precise && attack.w>=60 && !withdrawing ? t(caption):'');
    txt(guard.sub,precise && guard.w>=60 ? st.touch.guardDirection ? ARROWS[st.touch.guardDirection] : t('precisionAim'):'');
    if(h.horse){
      const dead=!h.horse.alive,mounting=h.act?.kind==='mount',queued=h.mountOnRecovery,distant=!h.mounted&&Math.hypot(h.x-h.horse.x,h.z-h.horse.z)>h.r.horse.near,calling=distant&&h.horse.called;
      mountAction=distant&&!queued&&!mounting?'call':'mount';const key=dead?'mountLost':mounting?'mounting':queued?'mountQueued':h.mounted?'getDown':calling?'horseComing':distant?'callHorseTouch':'mountUp';
      txt(display.mount.label,t(key));const disabled=dead||mounting||queued||calling;display.mount.control.setEnabled(!disabled);style('mount',{disabled,highlight:queued});
    }
    style('heal',{active:display.heal.control.pressed,waiting:h.dressings<=0});txt(display.heal.sub,h.dressings);
    for(const [i,id] of [[0,'skill0'],[1,'skill1']]){
      const item=SKILLS[h.skills[i]],wait=h.cool[i]??0;txt(display[id].label,item?say(item.name):t('skills'));
      txt(display[id].sub,h.mounted?t('footOnly'):wait>0?String(Math.ceil(wait)):'');style(id,{active:display[id].control.pressed,waiting:wait>0||h.mounted});
    }
    for(const [id,artId] of [['art',h.mounted?h.r.mountedArt:h.r.art],['offArt',h.r.offArt]]){
      const item=ARTS[artId],wait=h.artCool[artId]??0;txt(display[id].label,item?say(item.name):t('noArt'));
      txt(display[id].sub,item?(wait>0?String(Math.ceil(wait)):Math.floor(h.rage)+'/'+item.rage):'');
      style(id,{active:display[id].control.pressed,waiting:!item||wait>0||h.rage<item.rage,ready:!!item&&wait<=0&&h.rage>=item.rage});
    }
    for(const d of Object.values(display)){
      const seal=precise && (d===attack||d===guard) && d.w>=60;
      fit(d.label,d.w,seal?16:14,9);
      d.label.y=d.sub.text?d.h*(seal?.40:.37):d.h/2;
      d.sub.y=seal?d.h*.65:d.h-11;
    }
  }
  visible(root,false);place(true);reset();
  return {root,targets,show(on,h){if(h)hero=h;shown=!!on;visible(root,shown);reset();for(const o of owners)o.setEnabled(shown);for(const c of controls)c.setEnabled(shown);place(true);if(hero&&shown)cool(hero);},
    cool,dispose(){shown=false;reset();stopClear();stopResize();for(const o of owners)o.dispose();for(const c of controls)c.dispose();for(const h of handles)h.remove();root.dispose();}};
}
