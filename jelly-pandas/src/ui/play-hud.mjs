// Native battle HUD. Text is held by the engine atlas; counters share a fixed bitmap-font page.
import { Bitmap, DisplayObjectContainer, Sprite } from '@egret/engine';
import { createBitmapText } from '@egret/engine/bitmapfont';
import { semanticBoundsOf } from '@egret/engine/ui/semantics';
import { controlStrip } from './touch.mjs';
import { lesson } from './first-run.mjs';
import { FESTIVAL } from '../lantern-run.mjs';
import { CHARMS, RUN, SKINS, TOYS } from '../data.mjs';

import { addSticker, stickerFrame } from './stickers.mjs';

const C={ink:0x351c48,panel:0x432966,cream:0xfff6e4,muted:0xc4f5ed,green:0x8bf3b2,gold:0xffd878,red:0xff7a8f,blue:0x59d7ff};
const TRICKS=[['slam','trickSlam'],['bump','trickBump'],['roll','trickRoll']];
const FAMILY='Arial';
const clamp=(x)=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));
const clock=(s)=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
const assign=(obj,key,value)=>{if(obj[key]===value)return false;obj[key]=value;return true;};
const faceRect=i=>({x:i%4*256+2,y:Math.floor(i/4)*256+2,width:252,height:252});

/** All UI art is drawn by the native stage. Positions and widths are stage units, kept inside the current safe part. */
export async function createPlayHud(game,{root,atlas,stickers,follow,locale,semantics,onChanged,onError,input}) {
  const scope=game.scope,hold=node=>scope.use(node),{t,name}=locale;
  const keepSemantic=handle=>scope.use({dispose:()=>handle.remove()});
  const numbers=await game.createGlyphFont({scope,characters:'0123456789:/+-…?★',fontFamilies:['Arial','sans-serif'],
    fontSize:38,fontWeight:900,strokeWidth:1.3,strokeColor:C.ink});
  let dirty=false,visible=false,touch=false,screen=game.screen,current=null,now=0,layoutChanged=true;
  let partyDirty=true,buildDirty=true,buildName='',mask=-1,challengeUntil=Infinity,announceUntil=0,announceText='',hurtUntil=0;
  const mark=()=>{dirty=true;};
  const flush=()=>{if(dirty){dirty=false;game.invalidate();onChanged?.();}};
  const group=(parent=root)=>parent.addChild(hold(new DisplayObjectContainer()));
  const sprite=(parent=root)=>parent.addChild(hold(new Sprite()));
  const draw=(node,w,h,{fill=C.panel,alpha=.82,border=C.ink,stroke=1.2,radius=10}={})=>{
    const g=node.graphics;g.clear();
    if(stroke)g.lineStyle(stroke,border,1);
    g.beginFill(fill,alpha).drawRoundRect(0,0,Math.max(1,w),Math.max(1,h),radius,radius).endFill();
  };
  const setVisible=(node,on)=>{if(assign(node,'visible',!!on))mark();};
  const place=(node,x,y)=>{if(assign(node,'x',x)|assign(node,'y',y))mark();};
  const label=async(parent,words='',size=13,color=C.cream,weight=700)=>{
    const native=await game.createAtlasLabel({scope,text:words,fontFamily:FAMILY,fontSize:size*2,fontWeight:weight,color,locale:locale.lang,strokeWidth:size>=20?3:1.5,strokeColor:C.ink});
    parent.addChild(native.display);
    let text=words,tint=color,lang=locale.lang,anchor=[0,0,'left',Infinity],generation=0;
    const position=()=>{
      if(native.display.isDisposed)return;
      const b=native.bounds,scale=Math.min(.5,anchor[3]/Math.max(1,b.width));
      assign(native.display,'scaleX',scale);assign(native.display,'scaleY',scale);
      const x=anchor[0]-(anchor[2]==='center'?b.width*scale/2:anchor[2]==='right'?b.width*scale:0)-b.x*scale;
      const y=anchor[1]-b.y*scale;
      place(native.display,x,y);mark();
    };
    const ready=()=>{const g=++generation;void native.ready.then(()=>{if(g===generation){position();flush();}}).catch(onError);};
    ready();
    return {native,display:native.display,
      set(value,colour=tint){value=String(value);if(value===text&&colour===tint&&lang===locale.lang)return;
        text=value;tint=colour;lang=locale.lang;native.set({text:value,color:colour,locale:lang});ready();mark();},
      at(x,y,align='left',maxWidth=Infinity){anchor=[x,y,align,maxWidth];position();}
    };
  };
  // These two slots alternate short phrases several times a second. Keep only
  // four native labels per slot, populated on demand, with the same atlas and
  // scope as other HUD text. No glyphs are pre-rasterized for future messages.
  async function phrases(parent,words,size,color,weight){
    const pool=[];
    for(let i=0;i<4;i++){
      const item=await label(parent,i?'':words,size,color,weight);
      item.display.visible=i===0;
      pool.push({item,text:i?'':words,tint:color,lang:locale.lang});
    }
    let active=pool[0],generation=0;
    return {
      set(text,tint=color){
        const lang=locale.lang;
        if(active.text===text&&active.tint===tint&&active.lang===lang)return;
        let index=pool.findIndex(x=>x.text===text&&x.tint===tint&&x.lang===lang);
        let slot=pool[index];
        if(!slot){
          // Several messages may arrive while the atlas is updating. Keep
          // the last visible label intact until its replacement is ready.
          index=pool.length-1;
          if(pool[index].item.display.visible)index--;
          slot=pool[index];
          slot.text=text;slot.tint=tint;slot.lang=lang;
          slot.item.set(text,tint);
        }
        for(let i=index;i>0;i--)pool[i]=pool[i-1];
        pool[0]=slot;
        active=slot;
        const token=++generation;
        void slot.item.native.ready.then(()=>{
          if(token!==generation||slot.item.display.isDisposed)return;
          for(const entry of pool)setVisible(entry.item.display,entry===slot);
          flush();
        }).catch(onError);
      },
      at(...anchor){for(const entry of pool)entry.item.at(...anchor);}
    };
  }
  const number=(parent,value,size,color=C.cream)=>{
    const text=scope.use(createBitmapText({...numbers,text:String(value),color,
      // Keep the original compact counter advance with the engine's padded glyph page.
      letterSpacing:Math.min(0,32-numbers.font.glyph(48).xAdvance)}));
    parent.addChild(text.display);const scale=size/numbers.font.lineHeight;
    text.display.scaleX=text.display.scaleY=scale;
    let anchor=[0,0,'left'];
    const align=()=>place(text.display,anchor[0]-(anchor[2]==='center'?text.width*scale/2:anchor[2]==='right'?text.width*scale:0),anchor[1]);
    return {display:text.display,set(value,tint=text.color){value=String(value);let changed=false;
      if(text.text!==value){text.text=value;changed=true;}
      if(text.color!==tint){text.color=tint;changed=true;}
      if(changed){align();mark();}},
      at(x,y,alignment='left'){anchor=[x,y,alignment];align();}
    };
  };
  const bar=(parent,colour,decorative=false)=>{
    const holder=group(parent),track=sprite(holder),fill=sprite(holder);
    let width=1,height=1,value=0,tint=colour;
    const paint=()=>{draw(track,width,height,{fill:0x281441,alpha:.88,stroke:1,radius:height/2});
      fill.graphics.clear();fill.graphics.beginFill(tint).drawRoundRect(0,0,Math.max(1,width-2),Math.max(1,height-2),Math.max(1,height/2-1)).endFill();
      fill.x=1;fill.y=1;fill.scaleX=value;mark();};
    return {holder,track,fill,layout(x,y,w,h){place(holder,x,y);if(w!==width||h!==height){width=w;height=h;paint();}},set(v,c=tint){
      v=clamp(v);if(c!==tint){tint=c;paint();}if(v!==value){value=v;fill.scaleX=value;if(decorative)game.invalidate();else mark();}}};
  };

  const vignette=sprite(),top=group(),xp=bar(top,C.green),levelWord=await label(top,t('level'),12,C.cream),
    levelNumber=number(top,1,18),clockPlate=sprite(top),scorePlate=sprite(top),timer=number(top,'0:00',32),killIcon=addSticker(scope,top,stickers,{key:'candy',x:0,y:0,size:27}),killNumber=number(top,0,26);
  const boss=group(),bossName=await label(boss,'',16,C.red,800),bossHP=bar(boss,C.red);
  const announcement=group(),announcementText=await phrases(announcement,'',23,C.cream,900);
  const challenge=group(),challengePlate=sprite(challenge),challengeTitle=await label(challenge,t('trickTitle'),15,C.gold,800),
    challengeCount=number(challenge,'0/3',19,C.gold),challengeGoal=await phrases(challenge,t('trickGoal'),11,C.muted,600);
  const lanterns = group(challenge), tally=number(lanterns,0,17,C.gold);
  lanterns.name='lantern-progress';
  const beads = Array.from({length:FESTIVAL.length},()=>{
    const node=group(lanterns), glow=sprite(node);
    // A collected lantern lights the space behind it. The halo remains
    // on during a full chain's burst and costs no new image or filter.
    glow.graphics.beginRadialGradientFill(0,0,12,[
      {offset:0,color:0xffefa5,alpha:.96},{offset:.68,color:0xffb227,alpha:.62},
      {offset:1,color:0xff7220,alpha:0}
    ]).drawRect(-13,-13,26,26).endFill();
    glow.visible=false;
    if(stickers){
      addSticker(scope,node,stickers,{key:'lamp',x:-12,y:-12,size:24});
      return {node,glow};
    }
    const lamp=sprite(node),g=lamp.graphics;
    g.smoothing=.5;
    g.beginFill(0xffcd52).drawRoundRect(-5,-9,10,17,2).drawRect(-1,7,2,4).endFill();
    g.beginFill(0xff562d).drawCircle(0,0,8).endFill();
    g.beginFill(0xffea8c).drawCircle(-2,-2,3).endFill();
    return {node,glow};
  });
  // A compact compass remains readable when the next light is behind the
  // character. Quantize its direction so a static HUD can still be retained.
  const pointer=sprite();
  pointer.graphics.lineStyle(2.4,C.ink).beginFill(0xffda48)
    .moveTo(0,-14).lineTo(12,10).lineTo(0,5).lineTo(-12,10).lineTo(0,-14).endFill()
    .lineStyle().beginFill(0xfffdea).moveTo(0,-10).lineTo(0,2).lineTo(-8,6).lineTo(0,-10).endFill();
  pointer.visible=false;
  function trackLight(human,gameState){
    const a=gameState.lantern?.trail[0];
    // The arrow has no interactive bounds or accessible text. Repaint
    // its motion without re-publishing the entire native HUD tree.
    const show=on=>{if(assign(pointer,'visible',on))game.invalidate();};
    if(!a||human.down||gameState.state!=='play'){show(false);return;}
    const dx=a.x-human.x,dz=a.z-human.z;
    const angle=Math.round((Math.atan2(dx,-dz)+(follow?.yaw??0))*90/Math.PI)*2;
    const s=screen.safe,k=Math.min(124,s.height*.24,s.width*.36);
    const theta=angle*Math.PI/180;
    // When heading straight for a light, let the lamps themselves lead.
    if(Math.cos(theta)>.83){show(false);return;}
    show(true);
    if(pointer.rotation!==angle){
      pointer.rotation=angle;
      game.invalidate();
    }
    const u=Math.round(s.x+s.width/2+k*Math.sin(theta)),v=Math.round(s.y+s.height*.59-k*.78*Math.cos(theta));
    if(pointer.x!==u||pointer.y!==v){pointer.x=u;pointer.y=v;game.invalidate();}
  }
  const challengeSteps=[];
  for(const [key,word] of TRICKS) {const bg=sprite(challenge),text=await label(challenge,t(word),11,C.cream);challengeSteps.push({key,word,bg,text});}
  const party=group(),rows=[];
  for(let i=0;i<4;i++){
    const node=group(party),background=sprite(node);
    const head=atlas?node.addChild(hold(new Bitmap(atlas))):sprite(node);
    if(atlas)head.sourceRect=faceRect(0);
    // The party row exposes rounded HP (or down status) through hpNumber.
    // Keep animating the fill every frame without publishing fractional regen.
    const title=await label(node,'',12,C.cream),hp=bar(node,C.green,true),hpNumber=number(node,0,14),stamina=bar(node,C.blue,true);
    rows.push({node,background,head,title,hp,hpNumber,stamina,skin:-1});
  }
  // Slots do not overlap. Draw their frames, stickers and digits in three
  // runs so a full inventory does not constantly switch GPU textures.
  const build=group(),frames=group(build),icons=group(build),levels=group(build),chips=[];
  for(let i=0;i<RUN.toySlots+RUN.charmSlots;i++){
    const background=sprite(frames),icon=addSticker(scope,icons,stickers,{key:'bonus',x:1,y:0,size:23}),level=number(levels,1,13,C.gold);
    chips.push({background,icon,level,slot:-1,rank:-1});
    background.visible=level.display.visible=false;
    if(icon)icon.visible=false;
  }
  const coach=group(), ribbon=sprite(coach);
  let cue='',compactCue=false;
  const hint=await label(coach,'',15,C.cream);
  keepSemantic(semantics.add({id:'play-hud',role:'group',describe:()=>({name:locale.zh()?'比赛状态':'Match status',bounds:semanticBoundsOf(top),hidden:!visible})}));
  keepSemantic(semantics.add({id:'jelly-lesson',parent:'play-hud',role:'status',describe:()=>({
    name:cue,bounds:semanticBoundsOf(coach),hidden:!visible||!coach.visible
  })}));
  keepSemantic(semantics.add({id:'jelly-xp',parent:'play-hud',role:'progressbar',describe:()=>({name:t('level')+' '+(current?.level??1),bounds:semanticBoundsOf(xp.track),range:{min:0,max:Math.max(1,current?.xpNeed??1),now:Math.max(0,Math.min(current?.xp??0,Math.max(1,current?.xpNeed??1)))}})}));
  keepSemantic(semantics.add({id:'jelly-time',parent:'play-hud',role:'group',describe:()=>({name:(locale.zh()?'计时 ':'Time ')+clock(current?.lantern?Math.ceil(FESTIVAL.seconds-current.t):current?.t??0),bounds:semanticBoundsOf(timer.display)})}));
  keepSemantic(semantics.add({id:'jelly-kills',parent:'play-hud',role:'group',describe:()=>({name:t('kills')+' '+(current?.kills??0),bounds:semanticBoundsOf(killNumber.display)})}));
  keepSemantic(semantics.add({id:'jelly-boss',parent:'play-hud',role:'progressbar',describe:()=>!boss.visible?{hidden:true}:({name:current?.boss?name(current.boss.def):(locale.zh()?'首领':'Boss'),bounds:semanticBoundsOf(boss),range:{min:0,max:Math.max(1,current?.boss?.maxHp??1),now:Math.max(0,Math.min(current?.boss?.hp??0,Math.max(1,current?.boss?.maxHp??1)))}})}));
  keepSemantic(semantics.add({id:'jelly-announcement',parent:'play-hud',role:'status',describe:()=>({name:announcement.visible?announceText:'',bounds:semanticBoundsOf(announcement),hidden:!visible})}));
  keepSemantic(semantics.add({id:'jelly-tricks',parent:'play-hud',role:'group',describe:()=>!challenge.visible?{hidden:true}:({name:current?.lantern?(locale.zh()?'追灯赛 ':'Lantern Run ')+current.lantern.chains+'/'+current.lantern.goal+' ★ '+current.lantern.score:t('trickTitle')+' '+TRICKS.filter(([key])=>current?.pandas.find(p=>p.human)?.tricks?.[key]).length+'/3',bounds:semanticBoundsOf(challenge)})}));
  for(let i=0;i<rows.length;i++)keepSemantic(semantics.add({id:'jelly-party-'+i,parent:'play-hud',role:'group',describe:()=>{
    const panda=current?.pandas[i];
    if(!panda||!rows[i].node.visible)return {hidden:true};
    return {name:name(SKINS[panda.skin])+' '+(panda.down?t('down'):Math.ceil(panda.hp)),bounds:semanticBoundsOf(rows[i].node)};
  }}));
  keepSemantic(semantics.add({id:'jelly-build',parent:'play-hud',role:'group',describe:()=>{
    // The slot geometry is stable between upgrades and screen layouts.
    if(!current?.pandas.length)return {hidden:true};
    return {name:buildName,bounds:buildBounds??=semanticBoundsOf(build)};
  }}));
  let itemCount=0,partyCount=0,short=false,buildBounds;
  function placeBuild(){
    const {x,y,width:w,height:h}=screen.safe;
    const chipSize=w<560?25:28,cols=Math.max(1,Math.floor((w-16)/chipSize));
    const nrows=Math.max(1,Math.ceil(itemCount/cols)),maxCols=Math.min(itemCount,cols);
    const scale=build.scaleX;
    place(build,x+w/2-maxCols*chipSize*(scale/2),y+h-nrows*chipSize*scale-(scale===1?8:3));
    return {chipSize,cols};
  }
  function layout(next=game.screen){
    screen=next;buildBounds=undefined;
    const s=screen.safe,x=s.x,y=s.y,w=s.width,h=s.height,b=y+h,r=x+w,mid=x+w/2;
    const narrow=w<560;short=!narrow&&h<430;
    const pocket=w>h&&(h<287||w<560);
    // A narrow embedded landscape has room for a single band of panels,
    // plus one horizontal line of friends above the two thumb zones.
    const fit=(node,k)=>{node.scaleX=node.scaleY=pocket?k:1;};
    fit(top,.62);fit(challenge,.68);fit(party,.66);fit(build,.62);fit(boss,.69);fit(announcement,.65);
    if(!pocket){place(top,0,0);place(announcement,0,0);}
    const pad=8,headH=17;
    xp.layout(x+pad,y+pad,w-pad*2,headH);
    levelWord.at(mid-14,y+pad+1,'right',52);levelNumber.at(mid-8,y+pad-1);
    place(clockPlate,mid-55,y+27);draw(clockPlate,110,33,{radius:22,stroke:0,alpha:.8});
    place(scorePlate,r-pad-95,y+28);draw(scorePlate,95,29,{radius:22,stroke:0,alpha:.76});
    timer.at(mid,y+29,'center');
    if(killIcon)place(killIcon,r-pad-94,y+29);
    killNumber.at(r-pad-4,y+29,'right');
    const bossW=Math.min(w-2*pad,Math.max(130,w*(narrow?.75:.46)));
    place(boss,mid-bossW/2,y+65);bossName.at(bossW/2,0,'center',bossW);bossHP.layout(0,21,bossW,13);
    const chW=pocket?172:Math.min(narrow?Math.max(140,w*.56):short?Math.min(225,w*.34):254,w-2*pad),chH=66;
    const chX=short?x+pad:r-pad-chW,chY=y+(short?99:108);
    place(challenge,chX,chY);draw(challengePlate,chW,chH,{fill:C.panel,alpha:.9,border:0xffdb81,stroke:1,radius:12});
    challengeTitle.at(8,4,'left',chW-63);challengeCount.at(chW-8,0,'right');
    const cell=(chW-20)/3;challengeSteps.forEach((a,i)=>{
      place(a.bg,6+i*(cell+3),25);draw(a.bg,cell,21,{fill:0x8856bf,alpha:.75,stroke:0,radius:7});
      a.text.at(6+i*(cell+3)+cell/2,28,'center',cell-5);
    });
    beads.forEach(({node},i)=>place(node,14+i*Math.min(29,(chW-98)/4),34));
    tally.at(chW-8,23,'right');
    challengeGoal.at(chW/2,49,'center',chW-14);
    // The compact landscape moves the party to the upper-right, keeping the two thumbs free.
    const rowW=pocket?108:narrow?Math.min(140,w*.38):short?153:180,rowH=pocket?30:short?31:38, gap=4;
    const partyY=touch?(short?y+62:y+(screen.orientation==='portrait'?108:90)):Math.max(y+95,b-pad-partyCount*(rowH+gap)-25);
    place(party,touch&&short?r-pad-rowW:x+pad,partyY);
    rows.forEach((row,i)=>{
      if(pocket)place(row.node,i*(rowW+6),0);else place(row.node,0,i*(rowH+gap));draw(row.background,rowW,rowH,{fill:0x342451,alpha:.82,radius:10});
      place(row.head,4,4);
      if(atlas)row.head.scaleX=row.head.scaleY=(rowH-8)/252;
      else draw(row.head,rowH-8,rowH-8,{fill:0x6ad5a6,radius:10});
      const textX=rowH+1;
      row.title.at(textX,2,'left',rowW-textX-4);
      row.hp.layout(textX,rowH-14,rowW-textX-4,10);
      row.hpNumber.at(rowW-5,rowH-17,'right');
      row.stamina.layout(textX,rowH-3,rowW-textX-4,3);
    });
    const {chipSize,cols}=placeBuild();
    chips.forEach((chip,i)=>{
      const u=(i%cols)*chipSize,v=Math.floor(i/cols)*chipSize;
      place(chip.background,u,v);
      if(chip.icon)place(chip.icon,u+1,v);
      draw(chip.background,chipSize-2,chipSize-2,{fill:0x3c255b,alpha:.94,border:0xffdf88,stroke:1,radius:7});
      if(chip.icon)chip.icon.scaleX=chip.icon.scaleY=(chipSize-5)/70;chip.level.at(u+chipSize-4,v+chipSize-15,'right');
    });
    // Native radial gradient covers the whole stage, including under safe-area bars.
    const vg=vignette.graphics;vg.clear();
    vg.beginRadialGradientFill(screen.width/2,screen.height/2,Math.max(1,screen.width/2),[
      {offset:0,color:0xa61937,alpha:0},{offset:.56,color:0xa61937,alpha:0},{offset:1,color:0xd72858,alpha:.74}
    ],Math.max(1,screen.height/2)).drawRect(0,0,screen.width,screen.height).endFill();
    // Keep the world-space feedback clear of the quest and party panels.
    // Leave the panda's face clear at the crest of a three-jump closeup.
    const textRoom=w>=900&&h>500;
    // On landscape phones the panda passes right through the centre at
    // jump apex. Use the gap between the pause button and the clock.
    if(short)announcementText.at((x+76+mid-64)/2,y+32,'center',mid-x-140);
    else announcementText.at(textRoom?x+w*.24:mid,y+(narrow?Math.max(182,h*.23):Math.max(105,h*.16)),
      'center',narrow?w*.78:textRoom?w*.35:w*.42);
    let band=Math.min(330,w*.8), centre=mid, lift=pocket?54:short?74:100;
    compactCue=false;
    if(touch){
      const {left,right,bottom,pad,size,scale}=controlStrip(screen);
      const gap=right-left-16;
      if(gap>=66 && w>h){
        compactCue=gap<196;
        // The stick and three buttons have different widths. Centre the cue
        // in the gap, not the viewport, and leave both thumbs clear.
        band=Math.min(band,gap/scale);
        centre=x+(left+right)/(2*scale);
        lift=(bottom+size/2)/scale+15;
      } else lift=(bottom+pad+6)/scale+30;
    }
    place(coach,centre-band/2,b-lift);
    draw(ribbon,band,30,{border:C.gold,radius:15,alpha:.94});
    hint.at(band/2,5,'center',band-14);
    if(pocket){
      const statusWidth=Math.min(258,(w-184)/.62);
      place(top,x+56,y+4);
      xp.layout(0,0,statusWidth,19);
      levelWord.at(statusWidth/2-14,2,'right',52);levelNumber.at(statusWidth/2-8,0);
      place(clockPlate,0,25);timer.at(55,27,'center');
      place(scorePlate,statusWidth-95,26);killNumber.at(statusWidth-4,27,'right');
      if(killIcon)place(killIcon,statusWidth-94,27);
      place(challenge,r-122,y+4);
      place(party,x+6,y+53);
      place(boss,mid-bossW*.345,y+76);
      place(announcement,mid,y+Math.min(h*.46,104));
      announcementText.at(0,0,'center',w*.65);

    }
    layoutChanged=false;mark();flush();
  }
  function localize(){
    levelWord.set(t('level'));challengeTitle.set(t('trickTitle'));challengeGoal.set(t('trickGoal'));
    cue='';challengeSteps.forEach(a=>a.text.set(t(a.word)));partyDirty=buildDirty=true;mask=-1;mark();
  }
  function setPlayers(gameState){
    if(partyDirty||partyCount!==gameState.pandas.length||gameState.pandas.some((p,i)=>rows[i].skin!==p.skin||rows[i].human!==p.human)){
      partyDirty=false;partyCount=gameState.pandas.length;layoutChanged=true;
      rows.forEach((row,i)=>{
        const p=gameState.pandas[i];setVisible(row.node,!!p);if(!p)return;
        if(atlas&&row.skin!==p.skin){row.head.sourceRect=faceRect(p.skin);mark();}
        row.skin=p.skin;row.human=p.human;
        row.title.set(name(SKINS[p.skin])+(p.human?' ★':''));setVisible(row.stamina.holder,!!p.human);
      });
    }
    gameState.pandas.forEach((p,i)=>{
      const row=rows[i];if(!row)return;
      row.hp.set(p.down?p.revive/3.5:p.hp/p.maxHp,p.down?C.green:p.hp/p.maxHp<.3?C.red:C.green);
      row.hpNumber.set(p.down?'…':Math.max(0,Math.ceil(p.hp)));
      row.stamina.set(p.stamina/2.5);
      if(assign(row.head,'alpha',p.down?.45:1))mark();
    });
  }
  function setBuild(human){
    // Compare the small ordered slot list without creating strings on
    // moving frames. Reflow and accessible descriptions change on upgrades.
    let i=0;
    if(!buildDirty && itemCount===human.toys.length+human.charms.size){
      for(const a of human.toys){
        const chip=chips[i++];
        if(chip.slot!==a.id||chip.rank!==(a.evo?-1:a.level)){buildDirty=true;break;}
      }
      if(!buildDirty)for(const [id,level] of human.charms){
        const chip=chips[i++];
        if(chip.slot!==TOYS.length+id||chip.rank!==level){buildDirty=true;break;}
      }
      if(!buildDirty)return;
    }
    buildDirty=false;
    buildName=(locale.zh()?'本局构筑：':'Build: ')+human.toys.map(a=>name(TOYS[a.id])+' '+a.level)
      .concat([...human.charms].map(([id,l])=>name(CHARMS[id])+' '+l)).join(', ');
    const list=human.toys.map(a=>({slot:a.id,icon:TOYS[a.id].key,level:a.evo?'★':a.level,evo:a.evo})).concat([...human.charms].map(([id,l])=>({slot:TOYS.length+id,icon:CHARMS[id].key,level:l,charm:true})));
    // Slot positions are already laid out for the entire inventory. An upgrade
    // changes the contents and possibly the row origin, never the whole HUD.
    if(itemCount!==list.length){
      itemCount=list.length;
      if(!layoutChanged)placeBuild();
    }
    buildBounds=undefined;mark();
    chips.forEach((chip,i)=>{
      const def=list[i];
      setVisible(chip.background,!!def);setVisible(chip.level.display,!!def);
      if(chip.icon)setVisible(chip.icon,!!def);
      if(!def)return;
      if(chip.icon&&chip.slot!==def.slot)chip.icon.sourceRect=stickerFrame(def.icon);
      chip.slot=def.slot;chip.rank=def.evo?-1:def.level;
      chip.level.set(def.level,def.evo?C.green:def.charm?C.blue:C.gold);
    });
  }
  function setChallenge(human,gameState){
    const run=gameState.lantern;
    if(mask===-1){
      setVisible(lanterns,run);
      for(const step of challengeSteps){setVisible(step.bg,!run);setVisible(step.text.display,!run);}
    }
    if(run){
      const burst=run.until>gameState.t,done=run.chains>=run.goal,zh=locale.zh();
      const next=run.trail.length?run.count:burst?FESTIVAL.length:0;
      if(mask!==next){
        mask=next;
        beads.forEach(({node,glow},i)=>{
          node.alpha=i<next?1:.29;
          glow.visible=i<next;
        });
        mark();
      }
      const target = !done ? run.goal : run.chains < 12 ? 12 : run.chains < 25 ? 25 : 0;
      const title = !done ? (zh?'点亮灯串':'Light sets') :
        target === 12 ? (zh?'已达标 · 冲银星':'Safe · Silver') :
        target === 25 ? (zh?'已达标 · 冲金星':'Safe · Gold') :
        (zh?'金星 · 守到最后':'Gold · Survive');
      challengeTitle.set(title,done?C.green:C.gold);
      challengeCount.set(target ? run.chains+'/'+target : '★ '+run.chains);
      const tip=human.lampReady&&human.jumpHeld?(zh?'选方向 · 松开跳跃':'Aim + release Jump'):
        human.lampReady?(zh?'选方向 · 轻点跳跃':'Aim + tap Jump now'):
        human.linkUntil>gameState.t?(zh?'空中接灯 +120':'Catch a light for +120'):
        human.lampAnchor&&human.springFlight&&human.combo>0&&!human.slamming?(zh?'砸中灯心 · 再跳接力':'Slam the light, jump again'):
        human.releaseTip==='early'?(zh?'松早了 · 再等一下':'Too early · wait a beat'):
        human.releaseTip==='late'?(zh?'松晚了 · 早一点松':'Too late · release sooner'):
        human.coach&&human.misses>=2?(zh?'鼓圈收紧时松开跳跃':'Release as the ring closes'):
        human.rainbow>0?(zh?'彩虹连弹 · 拾取加分':'Rainbow · more points'):
        human.combo>0?(zh?'落地松开跳跃 · 再弹！':'Release Jump on landing'):
        run.drum?(zh?'踩金鼓起跳 · 落地松手':'Hit the drum to bounce'):
        run.styleBonus===270?(zh?'三招齐亮 · 额外 +270':'All 3 moves · +270'):
        run.styleBonus===90?(zh?'再换一招点灯 +180':'Third move earns +180'):
        run.styles?(zh?'换招点下一盏 +90':'Switch moves for +90'):
        burst?(zh?'狂欢 · 自动吸取玩具加速':'Burst · magnet + rapid fire'):
        done?(zh?'继续集灯刷新纪录':'Light more for a high score'):(zh?'每五盏一串 · 坚持到底':'5 lights per set · survive');
      challengeGoal.set(tip);
      tally.set(run.score);
      setVisible(challenge,gameState.state==='play'&&(!gameState.boss||!done));
      return;
    }
    const next=TRICKS.reduce((m,[key],i)=>m|(human.tricks?.[key]?1<<i:0),0);
    if(next!==mask){
      mask=next;const count=TRICKS.filter(([key])=>human.tricks?.[key]).length;
      if(count===3&&challengeUntil===Infinity)challengeUntil=gameState.t+4;
      challengeCount.set(count+'/3');
      challengeSteps.forEach((step,i)=>{
        step.text.set((next&(1<<i)?'✓ ':'')+t(step.word),next&(1<<i)?C.green:C.cream);
        step.bg.alpha=next&(1<<i)?1:.7;
      });
      mark();
    }
    setVisible(challenge,!!human.tricks&&gameState.state==='play'&&gameState.t<challengeUntil&&!gameState.boss);
  }
  function start(){
    visible=true;setVisible(root,true);partyDirty=buildDirty=true;mask=-1;challengeUntil=Infinity;
    setVisible(pointer,false);announceUntil=0;announceText='';hurtUntil=0;vignette.alpha=0;setVisible(announcement,false);setVisible(boss,false);
    localize();layout();flush();
  }
  function hide(){visible=false;setVisible(root,false);flush();}
  function setTouch(on){if(touch!==on){touch=on;layout();}}
  function say(text,when,seconds=2.6,kind=''){
    announceText=text;announceUntil=when+seconds;announcementText.set(text,kind==='danger'?C.red:kind==='good'?C.green:C.cream);
    setVisible(announcement,true);mark();flush();
  }
  function consume(events,gameState,when){
    for(const ev of events)switch(ev.type){
      case 'rebound':
        if(!gameState.pandas[ev.panda]?.human)break;
        say(locale.zh()?(ev.combo>=3?'彩虹连弹 ×'+ev.combo:ev.drum?'金鼓起跳！':'完美连弹 ×'+ev.combo):
          (ev.combo>=3?'Rainbow ×'+ev.combo:ev.drum?'Drum jump!':'Rebound ×'+ev.combo),when,.86,'good');
        break;
      case 'lampLeap':
        say(locale.zh()?'踏灯飞跃 +'+ev.points:'Lantern leap +'+ev.points,when,1.1,'good');
        break;
      case 'lampLink':
        say(locale.zh()?'空中接灯 +'+ev.points:'Air link +'+ev.points,when,1.3,'good');
        break;
      case 'lightStyle':
        say(locale.zh()?'花式点灯 +'+ev.points:'Style +'+ev.points,when,1.25,'good');
        break;
      case 'festival':
        if(ev.styleBonus && !ev.goal && !ev.tier) {
          say((locale.zh()?'花式连灯 +':'Style chain +')+((ev.perfect?300:125)+ev.styleBonus),when,1.6,'good');
          break;
        }
        if(ev.tier){
          say(locale.zh()?(ev.tier===2?'金星达成！守到最后':'银星达成！再追金星'):
            (ev.tier===2?'Gold! Survive to the bell':'Silver! Go for gold'),when,1.5,'good');
          break;
        }
        if(ev.goal){
          say(locale.zh()?'五串齐亮，守到最后！':'5 sets lit! Survive!',when,1.8,'good');
          break;
        }
        say(locale.zh()?(ev.perfect?'完美连灯！ +300':'五灯齐亮！ +125'):(ev.perfect?'Perfect chain! +300':'Lantern burst! +125'),when,1.6,'good');
        break;
      case 'announce':
        if(ev.key==='bossIncoming')say(name(ev.name)+' '+t('bossIncoming'),when,3.5,'danger');
        else if(ev.key==='bossDown')say(name(ev.name)+' ✔',when,3,'good');
        else if(ev.key==='trickReward')say(t('trickReward')+' +'+ev.xp+' XP',when,3,'good');
        else say(t(ev.key),when,2.6,ev.key==='surge'?'danger':'');
        break;
      case 'hurt':if(gameState.pandas[ev.panda]?.human){hurtUntil=when+.4;mark();}break;
      case 'down':
        // There is nobody to perform a rescue on the last knockout.
        if(gameState.state==='play' && gameState.pandas.some(p=>!p.down))
          say(name(SKINS[gameState.pandas[ev.panda].skin])+' '+t('down'),when,3,'danger');
        break;
      case 'revived':say(name(SKINS[gameState.pandas[ev.panda].skin])+' '+t('revived'),when,2,'good');break;
      case 'chest':say(t(ev.upgrades===0?'chestXp':'chest'),when,2,'good');break;
      case 'evolve':{const toy=TOYS[ev.toy];say(name(toy.evo)+'!',when,2.6,'good');break;}
    }
  }
  function update(gameState,when,captured){
    if(!visible)return;current=gameState;now=when;
    const human=gameState.pandas.find(p=>p.human)??gameState.pandas[0];
    if(!human)return;
    const remaining = gameState.lantern?Math.ceil(FESTIVAL.seconds-gameState.t):gameState.t;
    const due = gameState.bossTimes[gameState.bossIndex]-gameState.t;
    timer.set(clock(remaining),(due>0&&due<10)||(gameState.lantern&&remaining<=10)?C.red:C.cream);
    killNumber.set(gameState.kills);levelNumber.set(gameState.level);xp.set(gameState.xp/gameState.xpNeed);
    trackLight(human,gameState);setPlayers(gameState);setBuild(human);setChallenge(human,gameState);
    setVisible(boss,!!gameState.boss);
    if(gameState.boss){bossName.set(name(gameState.boss.def));bossHP.set(gameState.boss.hp/gameState.boss.maxHp);}
    const pad=!!input?.gamepadMode;
    const next = lesson(gameState,human,touch,pad,locale.zh(),compactCue) ||
      (!captured && !pad && !touch && gameState.t<=6 ? t('clickToPlay') : '');
    if(next!==cue){cue=next;if(cue)hint.set(cue);mark();}
    setVisible(coach,!!cue);
    if(gameState.state==='lost'||now>announceUntil)setVisible(announcement,false);
    const low=!human.down&&human.hp<human.maxHp*.3;
    const fade=Math.max(0,(hurtUntil-now)/.4);
    if(assign(vignette,'alpha',Math.min(1,(low?.3+.13*Math.sin(now*4):0)+fade*.65)))game.invalidate();
    if(layoutChanged){layout();if(human.tricks){mask=-1;setChallenge(human,gameState);}}
    flush();
  }
  hide();layout();
  return {start,hide,setTouch,localize,consume,update,layout,say,get visible(){return visible;},get buildRows(){const s=screen.safe;return Math.ceil(itemCount/Math.max(1,Math.floor((s.width-16)/(s.width<560?25:28))));},get numberAtlasPages(){return numbers.pages.length;}};
}
