import {Sprite} from '@egret/engine';
import {challenge,metals,sealName} from './challenge.mjs';
import {drawHunt,huntAction,huntCount,huntHud,huntPanel} from './hunt.mjs';
import {drawForge,drawRunes,shopPanel,drawPicks,grades} from './forge.mjs';
import {battleNumbers} from './numbers.mjs';
import {recentDamage} from './health.mjs';
import {guardianMarker} from './locator.mjs';
import {damageLabels} from './damage.mjs';
import {startText,words,altarPanel} from '../i18n.mjs';
import {drawOrigins,originColor,originIcon,originName,originRevision,originSkill,skillCopy} from './origins.mjs';
import {promotionLabel,crest,jobName,pathColor,paths} from './paths.mjs';
import {hasUltimate,levelOf,ultimateReady,jobsFor} from '../sim/progression.mjs';
import {chainSeconds,linkTicks,erosionTicks} from '../sim/combat.mjs';
import {depthLimit} from '../sim/depth.mjs';
import {drawBestiary} from './bestiary.mjs';
import {drawConquest,markSummary} from './conquest.mjs';
import {chart,drawPacts} from './realms.mjs';
import {realmTitle,realm,realms,pact,shards} from '../sim/realms.mjs';
import {caches,powersFor} from '../sim/chapter.mjs';
import {roomsFor,terrain,iceOpen} from '../sim/level.mjs';
import {objective,prompt,AMULETS,jadeInfo,dodgeCooldown,BLESSINGS} from '../sim/game.mjs';
import {circle,ring,rect,line,poly,diamond,plaque,rule,icon,gold,pale,ink,cyan,dim,red} from './ornament.mjs';

const serif='Songti SC, STSong, Noto Serif CJK SC, Georgia, serif';
const sans='PingFang SC, Microsoft YaHei, Helvetica, sans-serif';
const clip=(n,l=0,h=1)=>Math.max(l,Math.min(h,n));
const TAU=Math.PI*2;
// Keep the same quarter-unit contour accuracy as Egret circles. A native
// stroke also tessellates a pair of join triangles at every corner. Drawing
// the two concentric edges as a filled path removes those joins. Split full
// rings into two exact halves to avoid a gap at 12 o'clock.
export function battleBand(g,x,y,r,t,c,a=1,width=3){
  if(!(t>0))return;
  const outer=r+width/2,inner=r-width/2;
  const full=t>=1,span=full?Math.PI:TAU*t;
  const segments=Math.max(8,4*Math.ceil(Math.PI/Math.acos(1-.25/outer)/4));
  const n=Math.ceil(segments*span/TAU);
  for(let side=0;side<(full?2:1);side++){
    const start=side*Math.PI-Math.PI/2;
    g.beginFill(c,a).moveTo(x,y+(side?outer:-outer));
    for(let i=1;i<=n;i++){
      const theta=start+span*i/n;
      g.lineTo(x+Math.cos(theta)*outer,y+Math.sin(theta)*outer);
    }
    for(let i=n;i>=0;i--){
      const theta=start+span*i/n;
      g.lineTo(x+Math.cos(theta)*inner,y+Math.sin(theta)*inner);
    }
    g.endFill();
  }
}
const band=(g,x,y,r,c=gold,a=.9,width=1.2)=>battleBand(g,x,y,r,1,c,a,width);

export function createHud(game){
  const node=parent=>parent.addChild(game.scope.use(new Sprite()));
  const root=node(game.ui),bg=node(root),canvas=node(root),minimap=node(root),moving=node(root),labels=node(root);
  const g=canvas.graphics;
  const shapes=new Map(),drops=[];
  const playerEdge=recentDamage(),bossEdge=recentDamage();
  let drawingMotion=false,locator=null;
  // Retain geometry for moving sprites. Changing a position or opacity needs no new paths.
  function sprite(id,x,y,paint,revision=0){
    let v=shapes.get(id);
    if(!v){v=node(moving);v.touchEnabled=false;shapes.set(id,v)}
    if(v.drawRevision!==revision){
      v.graphics.clear();paint(v.graphics);v.drawRevision=revision;
    }
    v.x=x;v.y=y;v.visible=true;v.stamp=count;
    return v;
  }
  // All counters share a glyph texture. Keep them adjacent even when
  // notices and action names appear between the first uses of two slots.
  const numbers=battleNumbers(game,node(root),sans);
  const pool=new Map(),buttons=[];
  let scale=1,w=1100,h=620,en=false,clock=0,prior='',count=0;
  let origin=0,copyOrigin=0;
  const tr=k=>words(k,en);
  const underprint={color:0x040c11,alpha:.94,offsetX:1,offsetY:1.65,blur:.6};
  function label(key,text,x,y,size,color=pale,opt={},softInk=false){
    text=skillCopy(text,copyOrigin,en);
    const {align='center',font=serif,weight=600,alpha=1}=opt;
    let l=pool.get(key);
    if(!l){
      l=game.text(String(text),{layer:labels,x,y,size,align,color,baseline:'middle',locale:'zh',fontFamily:font,fontWeight:weight,
        shadow:softInk?underprint:undefined});
      l.touchEnabled=false;pool.set(key,l);
    }
    l.visible=true;l.x=x;l.y=y;l.alpha=alpha;
    if(l.size!==size)l.size=size;
    if(l.color!==color)l.color=color;
    if(l.text!==String(text))l.text=String(text);
    l.motion=drawingMotion;l.stamp=count;return l;
  }
  const soft=(k,t,x,y,size,c=pale,opt={})=>{
    if(drawingMotion&&opt.font===sans&&numbers.draw(k,t,x,y,size,c,opt))return;
    return label('ink-'+k,t,x,y,size,c,opt,true);
  };
  const area=(id,x,y,width,height)=>buttons.push({id,x,y,width,height});
  function button(id,t,x,y,width=224,primary=false,height=57){
    plaque(g,x,y,width,height,primary);area(id,x,y,width,Math.max(88,height));
    label('btn-'+id,t,x,y-1,primary?23:19,primary?pale:gold);
  }
  function orb(id,type,x,y,r=25){
    circle(g,x,y,r,ink,.83);ring(g,x,y,r,gold,.64);ring(g,x,y,r-3,gold,.27);
    if(type==='lang')label('lang',tr('language'),x,y,17,gold);
    else icon(g,type,x,y,r*.71,gold);
    area(id,x,y,Math.max(88,r*2),Math.max(88,r*2));
  }
  function title(vm){
    const x=w<850?w*.5:w*.254,r=Math.min(121,w*.1);
    // The chapter heading stays below the roster and map controls at 16:9.
    const y=Math.max(w<850?h*.25:h*.39,96+r*1.48);
    const wide=w>850;
    const stops=[0,.22,.47,.72,1].map(offset=>({
      offset,color:wide?0x010c15:ink,alpha:wide?.93*(1-offset**2)**2:.78*(1-offset**2)
    }));
    g.beginLinearGradientFill(-180,-120,wide?w*.735:-180,wide?-120:h*.55,stops)
      .drawRect(-320,-480,w+640,h+960).endFill();
    g.beginLinearGradientFill(0,h-165,0,h+10,[{offset:0,color:0x030c11,alpha:0},{offset:1,color:0x030c11,alpha:.71}])
      .drawRect(-320,h-165,w+640,560).endFill();
    // The vermilion seal, weathered gilt circle and lettering are independent of the camera.
    for(let j=0;j<65;j++){
      const a=.085+j*.095;
      const rr=r*(.92+Math.sin(j*11)*.015);
      g.lineStyle(.8+j%3,gold,.18+j%4*.055).drawArc(x,y,rr,a,a+.099).lineStyle(0);
      diamond(g,x+Math.cos(a)*r*1.027,y+Math.sin(a)*r*1.027,j%5===0?1.9:.75,gold,.48);
    }
    ring(g,x,y,r*1.08,gold,.33,.7);
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8;
      if(Math.abs(Math.sin(a))<.39)continue;
      const at=(dx,dy)=>[x+r*(Math.cos(a)*dy-Math.sin(a)*dx),y+r*(Math.sin(a)*dy+Math.cos(a)*dx)];
      for(const d of [-1,1])line(g,gold,1.22,.41,...at(0,.98),...at(.107*d,.98),
        ...at(.107*d,1.042),...at(.038*d,1.042),...at(.038*d,1.01));
    }
    if(!en){
      for(const [j,c] of [...'山海夺天'].entries()){
        const px=x+(j-1.5)*r*.851,py=y+[1,-9,0,4][j];
        const opt={font:'LiuboTitle, '+serif,weight:400};
        label('ink'+j,c,px+1.4,py+4,r*1.16,0x170f0b,opt).rotation=[-7,2,-4,4][j];
        label('brush'+j,c,px,py,r*1.16,j===2?0xffcf82:0xffedc8,opt).rotation=[-7,2,-4,4][j];
      }
      const sx=x+1.83*r;
      rect(g,sx-10,y+24,24,46,0x9e2418,.97);
      label('seal1','山',sx+2,y+36,17,pale);label('seal2','海',sx+2,y+56,17,pale);
    }else{
      soft('latin','SHANHAI',x,y-10,Math.min(78,w*.078),pale);
    }
    soft('slug','T H E   S T O L E N   H E A V E N S',x,y+r*.72,14,gold,{font:'Georgia, serif'});
    rule(g,x,y-r*1.24,96);
    soft('chapter',vm.s.chapter?realmTitle(vm.s.chapter,en):tr('chapter'),x,y-r*1.48,20,gold);
    const by=w<850?h*.75:y+189;
    button('begin',startText(vm.s,vm.hasSave,en),x,by,278,true,65);
    if(vm.hasSave)button('abandon',tr('abandon'),x,by+91,200,false,45);
    if(vm.s.profile.bestChain>0&&!vm.degraded){
      const score=tr('best')+'   '+vm.s.profile.bestChain+'   ·   '+tr('ripostes')+'   '+(vm.s.profile.bestRipostes??0);
      soft('record',score,w-37,w<850?h-217:h-116,17,gold,{align:'right'});
    }
    orb('sound',vm.muted?'mute':'sound',w-52,52);
    orb('language','lang',w-144,52);
    orb('guide','guide',w-236,52);
    button('realms',tr('realms'),w-372,52,159,false,55);
    const switchX=w-565;
    plaque(g,switchX,52,204,55);
    originIcon(g,origin,switchX-74,52,17,originColor(origin));
    const who=(en?'Heroes · ':'选角  ·  ')+originName(origin,en);
    label('choose-hero',who,switchX+17,52,en?(who.length>19?14:15):19,pale);
    area('origins',switchX,52,204,88);
    if(vm.degraded)button('retryModels',tr('retryModels'),w-200,h-110,345,false,55);
    soft('edition',(['壹    /    LIUBO','贰    /    LUWU','叁    /    QINGQIU','肆    /    ZHANGE','伍    /    FENTIAN','陆    /    CHONGWU','柒    /    GUISHAN','捌    /    KUNLUN','玖    /    GONGGONG','拾    /    ZHONGSHAN'][(vm.s.chapter??1)-1])+'      ·      EGRET  7.5.0',38,h-31,14,dim,{font:sans,align:'left',weight:500});
    if(!vm.degraded){
      const p=vm.s.profile,c=pathColor(p.job??0,origin),go=promotionLabel(vm.s,en);
      const ax=w-143,ay=h-54;
      plaque(g,ax,ay,222,60,!!go);
      crest(g,p.job??0,ax-75,ay,20,c,origin);
      line(g,c,1,.49,ax-46,ay-16,ax-46,ay+16);
      if(go){
        label('path',go+'  ›',ax+26,ay-10,21,pale);
        label('path-key','Lv.'+levelOf(p)+(vm.touch?'':'  ·  C / LT'),ax+26,ay+13,14,gold,{font:sans});
      }else{
        const txt=origin&&!en?'传承':tr('path');
        label('path',txt+'  ·  Lv.'+levelOf(p),ax+26,ay-1,19,pale);
      }
      area('path',ax,ay,222,88);
      const bx=w<850?w-124:ax-228,ty=w<850?ay-99:ay;
      plaque(g,bx,ty,199,60);
      for(let j=0;j<4;j++)diamond(g,bx-45+j*30,ty+16,3.8,metals[vm.trophies[j]?.rank??0]);
      label('duel-door',tr('challenge'),bx,ty-5,21,cyan);
      area('challenge',bx,ty,199,88);
    }
  }

  // Keep fog changes out of the large static HUD mesh. A room marker
  // uses the same local geometry at every location in all ten realms.
  // Only the discovered links and small cache diamonds vary with travel.
  const routes=node(minimap),places=node(minimap),loot=node(minimap),dots=[];
  const rim=minimap.graphics;
  circle(rim,0,0,73,ink,.84);band(rim,0,0,73,gold,.74);
  band(rim,0,0,69,gold,.25);diamond(rim,0,-72,4.5);
  function map(s,cx,cy,large){
    const g=large?canvas.graphics:routes.graphics;
    const {rooms:ROOMS,links:LINKS,blocked}=terrain(s);
    const u=large?Math.min(s.power<0?2.95:3.38,(h-218)/119,(w-245)/128):.94;
    const X=x=>(large?cx:0)+(x+3)*u,Z=z=>(large?cy:0)+(z-6)*u;
    if(!large){
      area('map',cx,cy,145,145);
      minimap.x=cx;minimap.y=cy;
      g.clear();loot.graphics.clear();
    }
    const pts=ROOMS.map(p=>[X(p.x),Z(p.z)]);
    const known=i=>s.seen[i]||s.nextRoom===i;
    for(const [a,b] of LINKS){
      if(!(s.seen[a]||s.seen[b]))continue;
      line(g,known(a)&&known(b)?0xb4d6d6:dim,large?6:2,known(a)&&known(b)?.72:.22,...pts[a],...pts[b]);
    }
    if(large&&blocked&&blocked.some(n=>s.seen[n])){
      const [[a,b],[d,e]]=blocked.map(i=>pts[i]),u=(a+d)/2,v=(b+e)/2;
      line(g,red,3,.65,a,b,d,e);
      for(const side of [-1,1])line(g,red,3,.92,u-6,v+side*6,u+6,v-side*6);
    }
    ROOMS.forEach((p,i)=>{
      const [x,y]=pts[i],major=[5,8,13,18].includes(i);
      if(large&&!known(i)&&(major||i===3)){
        band(g,x,y,13,gold,.35);diamond(g,x,y,6,gold,.56);
      }
      if(!large&&dots[i])dots[i].visible=known(i);
      if(known(i)){
        const goal=i===s.nextRoom,marker=goal&&i!==s.room;
        let path=g,px=x,py=y;
        if(!large){
          const dot=dots[i]??=node(places);
          dot.x=x;dot.y=y;dot.visible=true;
          const revision=[p.r,major,goal,marker].join('/');
          if(dot.drawRevision===revision)return;
          dot.drawRevision=revision;
          path=dot.graphics;path.clear();px=py=0;
        }
        circle(path,px,py,u*p.r*.64,major?0x84362e:0x294853);
        band(path,px,py,u*p.r*.64,goal?gold:dim,.82,large?1.6:1);
        if(marker)diamond(path,px,py,large?7:4,gold);
      }
      if(large&&(s.seen[i]||[5,8,13,18,3].includes(i))){
        const sign=p.x>12?1:p.x<0?-1:0;
        const offset=sign*(p.r*.65*u+8);
        if(major||i===s.room||i===2||i===3)soft('place'+i,en?p.en:p.name,x+offset,y+(sign?0:-p.r*.68*u-11),15,known(i)?pale:dim,{align:sign===1?'left':sign===-1?'right':'center'});
      }
    });
    const x=X(s.player.x),y=Z(s.player.z);
    if(large){circle(g,x,y,7,cyan);band(g,x,y,10,cyan,.68)}
    for(const q of s.objects)if(q.active&&!q.used&&s.seen[q.room])diamond(large?g:loot.graphics,X(q.x),Z(q.z),large?4.5:2.1,gold);
  }

  function hud(vm){
    const {s}=vm,p=s.player;
    const wide=w>890;
    const x=wide?52:42,y=47;
    for(let j=0;j<15;j++)rect(g,-350,-40+j*13,w+700,13,0x000d15,.52*(1-j/15)**2);
    const frame=(x,y,len,ht)=>{
      poly(g,ink,.9,x,y,x+len,y,x+len-ht,y+ht,x,y+ht);
      line(g,gold,.85,.7,x,y,x+len,y,x+len-ht,y+ht,x,y+ht);
    };
    frame(x+17,y-16,231,18);frame(x+17,y+7,194,11);
    circle(g,x,y,35,ink,.96);band(g,x,y,34,gold,.87);band(g,x,y,28,gold,.45);
    for(let j=0;j<4;j++)diamond(g,x+Math.cos(j*Math.PI/2)*34,y+Math.sin(j*Math.PI/2)*34,3,gold);
    const prof=s.profile,job=prof.job??0,hue=pathColor(job,origin);
    crest(g,job,x,y,19,hue,origin);
    const rank=vm.trophies[job-3]?.rank;
    if(rank)for(let j=0;j<rank;j++)diamond(g,x+(j-(rank-1)/2)*12,y+33,4.6,metals[rank]);
    const lv=levelOf(prof);
    const available=promotionLabel(s,en);
    const rankText=(s.trial?tr('temporaryLevel'):'Lv.')+lv;
    label('hero',jobName(job,en,origin)+'   '+rankText,x+39,16,en?14:16,hue,{align:'left'});
    if(available){
      // Stay inside the portrait's existing hit area, clear of health,
      // inscriptions and the objective. Never interrupt a dodge or attack.
      band(g,x,y,38,cyan,.86,1.8);diamond(g,x+24,y-26,6,cyan);
      poly(g,cyan,.97,x+39,y+21,x+216,y+21,x+204,y+44,x+27,y+44);
      label('advance',available+(vm.touch?'  ›':'  ·  C/LT  ›'),x+121,y+32,16,ink,{font:sans});
    }
    if(!s.trial)area('path',x+100,y,280,88);
    if(s.hunt)huntHud(s,en,g,soft,w);
    else{
      soft('goal',s.challenge?tr('challenge'):s.trial?tr('trialTag'):objective(s,en),22,106,19,pale,{align:'left'});
      const boons=[s.blessing>=0&&BLESSINGS[s.blessing],s.power>=0&&powersFor(s)[s.power]].filter(Boolean);
      const text=boons.map(b=>en?b.en:b.name);
      if(s.seal&&s.power<0)text.push(s.chapter>=4?realm(s).mark[en?'en':'name']:tr(s.chapter===3?'foxMark':s.chapter===2?'caveMark':'seal'));
      if(s.drained)text.push(s.chapter>=4?(en?'Gate open':'机关已启'):tr(s.chapter===3?'lamp':s.chapter===2?'quietGate':'drained'));
      if(s.foresight)text.push(tr('foresight'));
      soft('boon',s.challenge?tr('challengeGoal'):s.trial?tr('trialUse'):text.join('  ·  '),23,135,16,cyan,{align:'left'});
    }
    if(!s.trial&&s.runes?.picks.length)drawPicks(s,g,295,70);
    if(!s.trial){
      if(wide)map(s,w-95,96,false);
      else orb('map','compass',w-51,51);
      const start=wide?w-226:w-143;
      orb('pause','pause',start,51);orb('bag','bag',start-92,51);
    }else orb('pause','pause',w-52,51);
    const room=roomsFor(s)[s.room];
    if(wide&&!s.trial)soft('room',en?room.en:room.name,w-95,190,17,pale);
    const boss=s.enemies.find(e=>e.major&&e.hp>0&&e.room===s.room&&(!s.victory||e.kind!=='kui'));
    if(boss){
      const cy=wide?41:170,bw=wide?Math.min(314,w*.26):320;
      soft('boss',(en?boss.en:boss.name)+(boss.kind==='kui'?'   ·   '+tr('phase')+' '+Math.max(1,s.phase):''),w/2,cy,23,gold);
      frame(w/2-bw/2,cy+22,bw,12);
      diamond(g,w/2-bw/2-3,cy+28,6);
    }
    const action=(id,x,y,r,color,hotkey)=>{
      circle(g,x,y,r+3,ink,.78);circle(g,x,y,r-2,ink,.78);
      band(g,x,y,r-5,color,.49,1);
      if(id==='attack'||id==='potion'&&p.potions)battleBand(g,x,y,r,1,color,1,2.6);
      if(id==='skill'&&origin)originIcon(g,origin,x,y-7,r*.46,color);
      else icon(g,id,x,y-5,r*.51,id==='potion'&&!p.potions?dim:color);
      if(id!=='attack'){
        const name=id==='skill'?originSkill(origin,en):tr(id)+(id==='potion'?' '+p.potions:'');
        label(id,name,x,y+r*.57,name.length>=8?14:r>48?18:16,pale);
      }
      if(hotkey&&!vm.touch)soft(id+'key',hotkey,x,y+r+13,13,dim,{font:sans});
      area(id,x,y,r*2+12,r*2+12);
    };
    action('attack',w-102,h-114,66,gold,'J');
    action('dodge',w-232,h-84,45,0xf5ce9b,'SPACE');
    action('skill',w-156,h-242,49,origin?originColor(origin):cyan,'K');
    if(!s.challenge)action('potion',231,h-77,40,0xf69b81,'H');
    if(hasUltimate(prof)){
      const tx=w-277,ty=h-209;
      circle(g,tx,ty,51,ink,.93);band(g,tx,ty,50,hue,.73);band(g,tx,ty,43,hue,.33);
      crest(g,job,tx,ty-9,19,hue,origin);
      label('ult',tr('ultimate'),tx,ty+20,16,pale);
      if(!vm.touch)soft('ultKey','L',tx,ty+66,14,dim,{font:sans});
      area('ultimate',tx,ty,108,108);
    }
    const now=s.hunt?'':prompt(s,en);
    if(now){
      // In portrait the old centre position straddled both dodge and potion.
      const cx=wide?w*.5:w*.38,cy=wide?h-112:h-259;
      const width=Math.max(222,now.length*(en?13:24)+52);
      button('interact',(vm.touch?'':'E  ·  ')+now,cx,cy,wide?width:Math.min(width,2*(w-343-cx)),true);
    }
  }

  function motion(vm){
    const {s,project,inputs}=vm,p=s.player;
    // Keep the frames, ornament and map intact when damage lands. Scale the fill only.
    const wide=w>890,x=wide?52:42;
    const fill=(id,c,x,y,len,ht,value)=>{
      if(value<=0)return;
      sprite(id,x,y,g=>{
        poly(g,c,1,0,2,len,2,len-ht+4,ht-2,0,ht-2);
        line(g,pale,1,.47,0,3,len-3,3);
      },len).scaleX=clip(value);
    };
    const experience=levelOf(s.profile)>=60?1:(s.profile.xp??0)%100/100;
    fill('xp',gold,x+34,69,162,6,experience);
    if(hasUltimate(s.profile)){
      const cx=w-277,cy=h-209,c=pathColor(s.profile.job,origin),q=Math.floor(p.valor??0);
      if(q>0)sprite('valor',cx,cy,t=>battleBand(t,0,0,48,q/100,c,1,4.4),q*100+10*origin+s.profile.job);
      if(ultimateReady(s)){
        const halo=sprite('ult-halo',cx,cy,t=>{
          band(t,0,0,55,c,.92,2);
          for(const d of [-1,1]){diamond(t,d*55,0,6,c);diamond(t,0,d*55,6,c)}
        },c);
        halo.alpha=vm.reduced?.88:.7+Math.cos(clock*6)*.28;
        const job=jobsFor(origin)[s.profile.job];
        soft('ult-ready',en?job.ultimateEn:job.ultimate,cx,cy-72,en&&job.ultimateEn.length>12?16:19,c);
      }else soft('ult-points',q+' / 100',cx,cy-64,15,dim,{font:sans});
    }
    // Create the trailing fill before its live counterpart on the first
    // frame so a later hit never puts amber on top of the whole red bar.
    fill('wound',0xffcd80,x+34,31,208,18,playerEdge(p,s.time,vm.reduced));
    fill('health',0xc54030,x+34,31,208,18,p.hp/p.maxHp);
    fill('energy',0x23baba,x+34,54,171,11,p.energy/p.maxEnergy);
    soft('hp',Math.ceil(p.hp)+' / '+p.maxHp,x+132,39,14,pale,{font:sans});
    const boss=s.enemies.find(e=>e.major&&e.hp>0&&e.room===s.room&&(!s.victory||e.kind!=='kui'));
    if(boss){
      const bw=wide?Math.min(314,w*.26):320;
      fill('boss-wound',0xffda94,w/2-bw/2+2,wide?63:192,bw-7,12,bossEdge(boss,s.time,vm.reduced));
      fill('boss-life',0xc63624,w/2-bw/2+2,wide?63:192,bw-7,12,boss.hp/boss.maxHp);
    }
    if(p.erosion){
      const y=wide?98:228,span=en?346:268;
      const cap=s.depth??1,tint=p.erosion>=cap?0xff9175:0xf3c17a;
      const revision=p.erosion+10*cap+100*Number(en);
      sprite('scorch',w/2,y,t=>{
        poly(t,ink,.83,-span/2,-15,span/2,-15,span/2-9,15,9-span/2,15);
        for(let i=0;i<cap;i++)
          diamond(t,18-span/2+i*14,0,5,i<p.erosion?tint:dim);
      },revision);
      soft('scorch-text',tr('erosion')+' ×'+p.erosion+'   '+tr('cleanse'),w/2+22,y,16,tint);
      sprite('scorch-clock',w/2-span/2+9,y+14,t=>rect(t,0,0,span-18,2,tint),revision).scaleX=p.erosionTicks/erosionTicks;
    }
    locator=guardianMarker(project,p,boss,vm.cover);
    if(locator){
      const {x,y,alpha,heading}=locator;
      const guide=sprite('locate',x,y,t=>{
        for(const sign of [-1,1]){
          line(t,ink,6,.93,-7,sign*12,4,sign*12,10,sign*8);
          line(t,cyan,2.5,1,-7,sign*12,4,sign*12,10,sign*8);
        }
        poly(t,ink,.96,28,0,9,-10,12,0,9,10);
        poly(t,pale,1,24,0,13,-5,15,0,13,5);
        diamond(t,0,0,5,ink);diamond(t,0,0,3,cyan);
      });
      guide.rotation=heading;guide.alpha=alpha;
    }
    if(s.trial){
      if(s.challenge)soft('duel-tally',tr('ripostes')+'  '+s.ripostes+'   /   '+tr('returnBolt')+'  '+s.returns,24,163,18,gold,{align:'left'});
      if(s.hunt)soft('hunt-counter',huntCount(s,en),w-30,132,17,gold,{align:'right'});
      const n=Math.floor(s.hunt?s.hunt.ticks/60:s.time);
      soft('stopwatch',Math.floor(n/60)+' : '+String(n%60).padStart(2,'0'),w-158,50,22,gold,{font:sans});
    }
    if(wide&&!s.trial)sprite('pin',w-95+(p.x+3)*.94,96+(p.z-6)*.94,t=>{
      circle(t,0,0,4,cyan);band(t,0,0,6,cyan,.68)
    });
    let i=0;
    for(const e of s.enemies){
      if(e.hp<=0||e.major||Math.hypot(p.x-e.x,p.z-e.z)>14)continue;
      const loc=project(e.x,e.z,e.radius*2.6+.6);if(!loc)continue;
      const n=i++;
      sprite('base'+n,loc.x-22,loc.y,t=>rect(t,0,0,44,5,ink,.89));
      const c=e.elite?gold:0xea6a45;
      sprite('life'+n,loc.x-21,loc.y+1,t=>rect(t,0,0,42,3,c),c).scaleX=e.hp/e.maxHp;
      if(e.windup>0)sprite('warn'+n,loc.x,loc.y-9,t=>diamond(t,0,0,4,0xffd485));
    }
    i=0;
    for(const obj of s.objects){
      if(!obj.active||obj.used||Math.hypot(obj.x-p.x,obj.z-p.z)>13)continue;
      const loc=project(obj.x,obj.z,2.05);if(!loc)continue;
      sprite('chest'+i++,loc.x,loc.y+4*Math.sin(clock*2),t=>{
        diamond(t,0,0,8,gold);diamond(t,0,0,5,ink);
      });
    }
    const target=roomsFor(s)[s.nextRoom];
    if(target&&!s.victory&&s.nextRoom!==s.room&&!boss){
      const theta=Math.atan2((target.z-p.z)*.71,target.x-p.x);
      const px=w*.5+Math.cos(theta)*Math.min(w*.31,304),py=h*.49+Math.sin(theta)*h*.294;
      sprite('arrow',px,py,t=>{
        poly(t,ink,.8,19,0,-9,12,-9,-12);
        poly(t,gold,.97,16,0,-7,9,-4,0,-7,-9);
      }).rotation=theta*180/Math.PI;
    }
    const stick=inputs.find(i=>i.key==='walk'),sx=stick?.sx??117,sy=stick?.sy??h-121;
    sprite('stick',sx,sy,t=>{
      circle(t,0,0,71,ink,.27);band(t,0,0,70,dim,.67);band(t,0,0,60,dim,.3);
      for(let i=0;i<4;i++)diamond(t,Math.cos(i*TAU/4)*64,Math.sin(i*TAU/4)*64,4,gold,.8);
    });
    const dx=stick?stick.x-sx:0,dy=stick?stick.y-sy:0,l=Math.max(1,Math.hypot(dx,dy)/56);
    sprite('thumb',sx+dx/l,sy+dy/l,t=>{
      circle(t,0,0,26,ink,.65);band(t,0,0,26,gold,.85);diamond(t,0,0,7,gold,.87);
    });
    // Only the live counter window changes the strike key. The input target
    // and button position stay fixed so the thumb need not travel.
    const ax=w-102,ay=h-114,open=p.counter>0;
    if(open){
      const q=Math.ceil(clip(p.counter/.75)*16);
      sprite('counter-bezel',ax,ay,t=>{
        circle(t,0,0,61,0xad4319,.51);
        band(t,0,0,63,pale,.92,2);
        for(let k=0;k<4;k++){
          const a=k*Math.PI*.5;
          diamond(t,Math.cos(a)*71,Math.sin(a)*71,6,gold);
        }
      });
      sprite('counter-window',ax,ay,t=>battleBand(t,0,0,71,q/16,pale,1,3.2),q);
    }
    // Each action owns a tiny retained label. Swapping which one is
    // visible avoids revising the shared font page on every perfect dodge.
    const cue=open?p.relay&&Math.hypot(p.x-p.relay.x,p.z-p.relay.z)<=p.relay.r?'returnBolt':'riposte':'attack';
    label('strike-'+cue,tr(cue),ax,ay+37,18,open?0xffecb7:pale);
    for(const {id,x,y,width} of buttons){
      if(!['attack','skill','dodge','potion'].includes(id))continue;
      const r=(width-12)/2;
      if(inputs.some(t=>t.key===id))sprite('press'+id,x,y,t=>circle(t,0,0,r-3,0xff9c49,.27));
      if(id!=='skill'&&id!=='dodge')continue;
      const pct=id==='dodge'?1-p.dodgeCd/dodgeCooldown(s.profile):
        id==='skill'?Math.min(p.energy/50,1-p.skillCd/3.5):1;
      const n=Math.floor(clip(pct)*32);
      const rim=id==='skill'?(origin?originColor(origin):cyan):gold;
      if(n>0)sprite('cd'+id,x,y,t=>battleBand(t,0,0,r,n/32,rim,1,2.6),n+origin*33);
    }
    if(!origin&&p.link>0){
      const job=s.profile.job,c=pathColor(job),skill=job<5;
      const x=skill?w-156:w-102,y=skill?h-242:h-114,r=skill?55:74;
      const q=Math.ceil(p.link/linkTicks*24);
      if((!skill||!p.skillCd&&p.energy>=50)&&(skill||!open))sprite('link-'+job,x,y,t=>{
        battleBand(t,0,0,r,q/24,c,1,3);
        diamond(t,0,-r,5,c);
      },q);
      soft('link-hint',tr('link'+job),24,s.challenge?242:209,17,c,{align:'left'});
    }
    if(p.chain>0&&p.chainWindow>0){
      const cx=26,cy=s.challenge?203:171;
      const tint=p.chain>=3?gold:cyan;
      const base=sprite('chain-base',cx,cy,t=>{
        poly(t,ink,.81,-6,-16,186,-16,172,19,-6,19);
        diamond(t,9,0,9,tint);diamond(t,9,0,4,ink);
        line(t,tint,1,.5,-6,20,174,20);
      },tint);
      base.alpha=.83+.14*Math.sin(clock*7);
      soft('chain',tr('chain')+'  × '+p.chain,cx+34,cy,20,tint,{align:'left'});
      const left=clip(p.chainWindow/chainSeconds);
      sprite('chain-time',cx-6,cy+18,t=>rect(t,0,0,180,3,tint),tint).scaleX=left;
    }
    if(vm.banner)soft('notice',vm.banner,w*.5,boss&&!s.prompt?h-65:h*.23,22,0xffe3a0);
    if(vm.gearNotice)soft('gearNotice',vm.gearNotice,23,wide?190:224,17,cyan,{align:'left'});
    if(!vm.banner&&s.challenge&&s.time<4&&(w>890||s.coach))soft('lesson',tr(s.coach?'coach'+s.coach:'returnNow'),w*.5,h-65,18,cyan);
    else if(!s.hunt&&!vm.banner&&!vm.gearNotice&&!s.prompt&&s.time<6&&w>890&&(!s.trial||ultimateReady(s)))soft('tip',s.chapter>=4?realm(s)[en?'hint':'tip']:tr(s.trial?'trialAbility':s.chapter===2?'caveHint':s.chapter===3?'foxHint':'battle'),w*.5,h-43,17,pale);
    let number=0;
    if(vm.float.length)for(const f of damageLabels(vm,w,h,boss)){
      soft('dmg'+number++,f.text,f.x,f.y,f.size,f.c,{alpha:f.alpha,font:sans});
    }
  }

  function modal(mode,vm){
    const {s}=vm, x=w/2,y=h/2;
    if(mode==='finale'){area('skipScene',x,y,w,h);return}
    if(mode==='vista'){
      if(vm.lens.clean)return;
      orb('back','close',w-61,58,24);
      if(vm.touch){
        const edge=w-61;
        for(const [id,dy] of [['closer',-91],['reframe',0],['farther',91]]){
          const cy=y+dy;
          circle(g,edge,cy,29,ink,.72);
          ring(g,edge,cy,29,gold,.72);
          if(id==='reframe'){
            ring(g,edge,cy,12,gold,.88);
            diamond(g,edge,cy,5,gold);
          }else{
            line(g,pale,2.8,.94,edge-12,cy,edge+12,cy);
            if(id==='closer')line(g,pale,2.8,.94,edge,cy-12,edge,cy+12);
          }
          area(id,edge,cy,88,88);
        }
      }
      soft('vista-caption',realmTitle(s.chapter??1,en),36,53,21,pale,{align:'left'});
      const tip=tr(vm.touch?'vistaHint':'vistaKeys');
      rect(g,x-314,h-76,628,45,ink,.67);
      soft('vista-guide',tip,x,h-53,18,pale);
      return;
    }
    if(mode==='origins')return drawOrigins(vm,{w,h,en,g,label,button,orb,area});
    if(mode==='conquest')return drawConquest(vm,{g,w,h,en,label,button,orb,area});
    if(mode==='pacts')return drawPacts(vm,{g,w,h,en,label,orb,area});
    if(mode==='bestiary')return drawBestiary(vm,{g,w,h,en,label,button,orb,area});
    if(mode==='realms'||mode==='switchRealm')return chart(vm,{g,w,h,en,label,button,orb,area});
    if(shopPanel(mode))return drawForge(vm,{w,h,en,g,area,orb,button,label});
    if(mode==='inscribe')return drawRunes(vm,{w,h,en,g,area,orb,label});
    if(mode==='challenge')return challenge(vm,{w,h,en,g,area,orb,button,label});
    if(huntPanel(mode))return drawHunt(vm,{w,h,en,g,area,orb,button,label});
    if(mode==='path'||mode==='changePath')return paths(vm,{w,h,en,g,area,orb,button,label});
    const tall=mode==='map'||mode==='bag'||mode==='guide';
    const altar=mode==='returnDepth'||mode==='altar'?altarPanel(s,en,mode==='returnDepth'):null;
    const stacked=altar&&w<950&&h>=920;
    const height=tall?Math.min(788,h-44):altar?(stacked?864:552):mode==='won'?466:450;
    const width=Math.min(w-50,mode==='map'?810:mode==='bag'?796:mode==='guide'?814:altar||mode==='blessing'?844:680);
    const top=y-height*.5;
    const simple=mode==='trialWin'||mode==='trialLoss'||mode==='stream'||mode==='won'||mode==='dead'||mode==='abandon';
    rect(g,-450,-950,w+900,h+1900,0x020c12,.57);
    plaque(g,x,y,width,height);
    if(!simple)orb('back','close',x+width/2-40,top+42,23);
    const head=mode==='won'&&s.chapter?(s.chapter===2?'caveEnd':'foxEnd'):mode==='abandon'?'confirm':mode;
    const accent=s.chapter>=4&&realm(s);
    const heading=accent&&mode==='won'?(s.chapter===realms.length?tr('ending'):realmTitle(s.chapter,en)):
      altar?altar.heading:tr(head);
    label('dialog',heading,x,top+54,mode==='abandon'?23:(accent||altar)&&en?28:33,gold);
    rule(g,x,top+90,width*.295);
    if(mode==='stream'){
      label('wait',tr('waitForModels'),x,y-49,21,pale);
      if(vm.degraded)button('retryModels',tr('retryModels'),x,y+26,358,true);
      else rule(g,x,y+26,130);
      button('quit',s.hunt?huntAction('quit',vm):tr(vm.trialFromBoard?'backTrial':s.trial?'trialExit':'quit'),x,y+121,236);
    }else if(mode==='guide'){
      for(let i=1;i<=8;i++)label('guide'+i,tr('hint'+i),x,y-142+38*(i-1),en?16:18,i>=4?gold:pale,{font:sans,weight:500});
      button('back',tr('back'),x,y+height/2-63,186,true);
    }else if(mode==='map'){
      button('bestiary',tr('bestiary'),x-width/2+110,top+49,166,false,52);
      if(s.profile.nightClears)button('conquest',tr('conquest'),x+width/2-175,top+49,158,false,52);
      if(s.power<0){
        const edge=x-width/2+109;
        label('trail-head',tr('trackCache'),edge,y-149,19,gold);
        caches.forEach((id,i)=>{
          const o=s.objects.find(o=>o.id===id),room=roomsFor(s)[o.room];
          const active=id===s.trail,ty=y-80+100*i;
          const name=(vm.touch?'':(i+1)+' · ')+(en?room.en:room.name);
          plaque(g,edge,ty,175,81,active);
          label('trail-name'+i,name,edge,ty-13,en?16:19,o.used?dim:pale);
          const hint=s.chapter===2?[['甘霖','鸣泉','骁心'],['Rain','Chime','Valor']][+en][i]+
            ((s.profile.pearls&(1<<i))?' ◆':''):s.chapter===3?tr('glass')+' +2':s.chapter>=4?
              (shards(s.profile,s.chapter)&(1<<i)?tr('glass')+' +1':tr('fragment')+' +1'):tr('gear');
          label('trail-hint'+i,o.used?tr('keptCache'):active?tr('cancelTrack'):hint,edge,ty+15,16,o.used?dim:active?pale:cyan);
          if(!o.used)area('trail'+i,edge,ty,175,90);
        });
        line(g,gold,1,.32,edge+104,top+115,edge+104,top+height-65);
      }
      map(s,x+(s.power<0?94:0),y+24,true);
      label('maphelp',accent?accent[en?'hint':'tip']:tr(s.chapter===3?'foxMap':s.chapter===2?'caveMap':'notes'),x,y+height/2-32,17,dim);
    }else if(mode==='bag'){
      button('forge',(vm.touch?'':'G  ·  ')+tr('forge')+'  '+(s.profile.forge?.items.length??0),x-width/2+121,top+49,188,true,51);
      if(s.profile.mirrorClears)button('pacts',(vm.touch?'':'P  ·  ')+tr('pacts'),x+width/2-182,top+49,158,false,51);
      label('inventory',tr('gold')+'  '+s.profile.gold+'       ◆       '+tr('potion')+'  '+s.player.potions,x,top+124,19,gold);
      if(!s.profile.items.length)label('empty',tr('none'),x,y,19,dim);
      s.profile.items.forEach((id,n)=>{
        const item=AMULETS[id],worn=s.profile.equipped===id;
        const info=jadeInfo(s.profile,id);
        const pitch=Math.min(89,(height-184)/Math.max(1,s.profile.items.length-.5));
        const sy=top+178+n*pitch,left=x-width/2+53,right=x+width/2;
        const shade=[0x7be8d5,0xff9f81,0x99cdff,0xffca67,0xe1b0ff,0x88c2ff,0xff96bc][id];
        if(n)line(g,gold,.8,.23,left-22,sy-pitch/2,right-32,sy-pitch/2);
        ring(g,left,sy,23,shade,worn?.94:.43);diamond(g,left,sy,17,shade);
        diamond(g,left,sy,12,ink);diamond(g,left,sy,7,shade);
        label('item'+n,en?item.en:item.name,left+40,sy-13,22,worn?cyan:pale,{align:'left'});
        if(id<3)for(let j=0;j<2;j++)diamond(g,left+(en?188:135)+j*18,sy-13,6,shade,j<info.level?1:.22);
        label('desc'+n,en?info.detail:info.desc,left+40,sy+14,16,dim,{align:'left',font:sans});
        if(id<3){
          if(info.capped)label('max'+id,tr('capped'),right-243,sy,18,cyan);
          else button('polish'+id,tr('polish')+'  '+info.cost,right-243,sy,136,false,49);
        }
        button('equip'+id,tr(worn?'worn':'wear'),right-98,sy,126,false,49);
        // Closely spaced rows must not claim each other's taps.
        for(let i=buttons.length-1;i>=0&&buttons[i].y===sy;i--)buttons[i].height=Math.min(88,pitch-1);
      });
    }else if(mode==='refine'){
      const id=vm.selected,item=AMULETS[id],info=jadeInfo(s.profile,id);
      label('selected',en?item.en:item.name,x,y-101,25,pale);
      const rank=n=>en?tr('rank')+' '+n:n+' '+tr('rank');
      label('from',rank(info.level)+'   ·   '+(en?info.detail:info.desc),x,y-59,19,dim);
      diamond(g,x,y-32,5,gold);
      label('to',rank(info.level+1)+'   ·   '+(en?info.nextDetail:info.nextDesc),x,y-4,22,cyan);
      rule(g,x,y+31,180);
      const amount=n=>n+(en?' ':'')+tr('gold');
      label('cost',tr('price')+'  '+amount(info.cost)+'      ·      '+tr('balance')+'  '+amount(s.profile.gold),x,y+65,19,gold);
      const note=vm.refineError?'refineError':info.affordable?'permanent':'short';
      label('condition',tr(note),x,y+103,17,note==='permanent'?dim:0xff9c7b);
      button('back',tr('back'),info.affordable?x-127:x,y+161,207);
      if(info.affordable)button('commit'+id+'-'+info.level,tr('purchase'),x+127,y+161,222,true);
    }else if(mode==='pause'){
      button('back',tr('continue'),x-132,y-81,239,true);
      button('vista',tr('vista'),x+132,y-81,239);
      button('guide',tr('guide'),vm.degraded?x-181:x,y+7,vm.degraded?203:249);
      if(vm.degraded)button('retryModels',tr('retryModels'),x+106,y+7,345);
      button('quit',s.hunt?huntAction('quit',vm):tr(vm.trialFromBoard?'backTrial':s.trial?'trialExit':'quit'),x,y+95,249);
      orb('sound',vm.muted?'mute':'sound',x-52,y+166);orb('language','lang',x+52,y+166);
    }else if(altar){
      const left=x-width/2+78,right=x+width/2-68;
      const detailSize=(en?17:19)+(stacked?4:0);
      label('altarTip',altar.tip,x,top+(stacked?142:120),detailSize,pale,{font:sans});
      for(const [i,row] of altar.rows.entries()){
        const cy=top+(stacked?286+i*201:201+i*117);
        const tint=row.locked?dim:[cyan,gold,0xff9e76][i];
        plaque(g,x,cy,width-78,stacked?179:104);
        diamond(g,left,cy,19,tint);
        label('routeNum'+i,i+1,left,cy,18,ink);
        label('routeName'+i,row.name,left+35,cy-(stacked?50:20),stacked?28:en||row.locked?20:23,tint,{align:'left'});
        const color=row.locked?dim:row.floor?grades[row.floor]:tint;
        label((stacked?'routeStack':'routeReward')+i,row.reward,stacked?left+35:right,stacked?cy:cy-20,
          stacked?26:en?18:21,color,{align:stacked?'left':'right',font:sans});
        label('routeDetail'+i,row.detail,left+35,cy+(stacked?50:19),detailSize,
          row.locked?dim:pale,{align:'left',font:sans,weight:500});
        if(!row.locked)area(row.id,x,cy,width-78,stacked?180:106);
      }
      label('altarFoot',altar.foot,x,top+height-(stacked?48:38),detailSize-1,dim,{font:sans,weight:500});
    }else if(mode==='blessing'){
      label('pick',tr('choose'),x,top+121,17,dim);
      BLESSINGS.forEach((o,i)=>{
        const cy=top+189+90*i;
        plaque(g,x,cy,width-84,75,false);
        const left=x-width*.5+88;
        diamond(g,left,cy,16,[gold,cyan,0xe97556][i]);
        label('num'+i,i+1,left,cy,14,ink);
        label('pick'+i,en?o.en:o.name,left+43,cy,23,gold,{align:'left'});
        const detail=en?o.detail:o.desc;
        label('pickDesc'+i,detail,x+width/2-80,cy,17,pale,{align:'right',font:sans,weight:500});
        area('choice'+i,x,cy,width-80,79);
      });
    }else if(mode==='trialWin'||mode==='trialLoss'){
      const review=s.challenge&&(s.lastMiss??s.lastRelay);
      label('trial-class',jobName(s.profile.job,en,origin)+'   ·   '+tr('temporaryLevel')+levelOf(s.profile),x,y-(review?110:88),26,pathColor(s.profile.job,origin));
      label('trial-score',tr('trialTime')+'  '+s.time.toFixed(2)+' s      /      '+tr('trialHp')+'  '+s.player.hp,x,y-(review?78:32),20,pale);
      label('trial-counter',tr('ripostes')+'  '+s.ripostes+'     /     '+tr('best')+'  × '+s.maxChain+(review?'   /   '+tr('returnBolt')+'  '+s.returns:''),x,y+(review?-47:7),20,gold);
      if(s.challenge){
        if(review){
          const nodes=[['relayDodge',true],['relayFeet',review.inside],['relayStrike',review.struck]];
          nodes.forEach(([key,ok],i)=>{
            const at=x+(i-1)*165;
            if(i)line(g,dim,1.3,.8,at-112,y-4,at-55,y-4);
            label('relay-stage'+i,(ok?'✓  ':'×  ')+tr(key),at,y-4,19,ok?cyan:0xff9667);
          });
          label('relay-note',tr('review'+review.outcome),x,y+34,19,review.outcome==='sent'?cyan:gold);
        }else label('duel-return',tr('returnBolt')+'  '+s.returns,x,y+42,19,cyan);
        const text=s.rank?sealName(origin,s.profile.job,en)+'  ·  '+tr('medal'+s.rank)+'     '+tr(vm.awardState):review?tr('returnBolt')+'  × '+s.returns:tr('trialLesson');
        label('duel-award',text,x,y+80,s.rank?22:16,metals[s.rank??0]);
      }else label('trial-note',tr('trialNote'),x,y+65,17,dim);
      button('quit',tr(vm.trialFromBoard?'backTrial':'trialExit'),x-134,y+145,228);
      button('again',tr('trialAgain'),x+134,y+145,228,true);
    }else if(mode==='won'){
      // Final chest XP can unlock a path on the same tick the HUD vanishes.
      const go=promotionLabel(s,en);
      label('epilogue',jobName(s.profile.job??0,en,origin)+'   Lv.'+levelOf(s.profile)+'    ·    '+tr('essence')+'  +'+(s.lastReward?.essence??0),go?x-105:x,y-91,go?18:22,pale);
      if(go)button('path',go+'  ›',x+194,y-91,192,true,49);
      const loot=s.lastReward?.pact?pact(s.profile,s.lastReward.pact):AMULETS[s.lastReward?.item??3];
      label('loot','◆  '+(en?loot.en:loot.name)+(s.lastReward?.dust?'   ·   '+tr('glass')+' +'+s.lastReward.dust:'')+'     ·     '+tr('gold')+'  +'+(s.lastReward?.amount??0),x,y-45,20,gold);
      if(vm.gearNotice)label('won-gear',vm.gearNotice,x,y-16,19,cyan);
      label('summary',(en?'Defeated  ':'斩灭  ')+s.kills+'   /   '+(en?'Time  ':'历时  ')+Math.floor(s.time/60)+'′ '+Math.floor(s.time%60)+'″',x,y+(vm.gearNotice?10:-4),18,dim);
      label('performance',tr('ripostes')+'  '+(s.ripostes??0)+'     /     '+tr('best')+'  × '+(s.maxChain??0),x,y+41,23,cyan);
      if(s.profile.nightClears){
        label('marks-end',markSummary(s,en),x,y+86,20,gold);
      }else if(s.chapter>=4){
        label('pact-line',tr('pacts')+'   ·   '+(en?loot.detail:loot.desc)+' +'+loot.bonus+'    '+loot.count+'/3',x,y+86,18,gold);
      }else if(s.newBest){
        rule(g,x,y+82,107);
        rect(g,x-66,y+69,132,26,0x91351e);
        label('personal',tr('record'),x,y+82,17,pale);
      }
      const advance=(s.chapter??1)<realms.length;
      if(advance)button('realmNext',tr('realmNext'),x+204,y+155,187,true);
      button('again',tr('again'),advance?x:x+130,y+155,advance?187:225,!advance);
      button('quit',tr('titleBtn'),advance?x-204:x-130,y+155,advance?187:225);
    }else if(mode==='abandon'){
      label('warn',tr('tips'),x,y-34,17,dim);
      button('back',tr('no'),x,y+32,259,true);button('confirm',tr('yes'),x,y+126);
    }else if(mode==='dead'){
      label('keep',tr('reviveHint'),x,y-48,20,pale);
      button('retry',tr('retry'),x,y+32,276,true);button('quit',tr('quit'),x,y+125);
    }
  }

  function draw(vm){
    count++;numbers.begin();
    const {screen,safe}=game;
    const aspect=safe.width/safe.height;
    scale=aspect<1?Math.min(safe.width/760,safe.height/800):Math.min(safe.width/1040,safe.height/630);
    w=safe.width/scale;h=safe.height/scale;
    root.setScale?.(scale,scale);root.scaleX=root.scaleY=scale;root.x=safe.x;root.y=safe.y;
    clock=vm.clock;en=vm.en;
    const playing=!vm.title&&!vm.panel;
    const {s}=vm,p=s.player;
    origin=s.profile.origin??0;
    // The roster can try a different hero without activating their save.
    copyOrigin=!vm.panel||vm.panel==='origins'||vm.panel==='challenge'||vm.panel==='hunt'||vm.panel==='blessing'?0:origin;
    const state=[w,h,en,vm.panel,vm.title,vm.s.profile.bestChain,vm.s.profile.bestRipostes,vm.muted,vm.hasSave,vm.degraded,vm.warn,s.profile.equipped];
    state.push(s.trail,s.profile.pact,s.profile.fragments,vm.entry,s.profile.codex,s.chapter,s.profile.clears,s.profile.pearls,s.profile.dust,vm.destination);
    state.push(origin,s.profile.job,levelOf(s.profile),s.trial,s.challenge,s.rank);
    if(vm.panel==='vista')state.push(vm.lens.clean);
    if(vm.panel==='origins')state.push(originRevision(vm));
    if(vm.panel==='challenge')state.push(vm.preview,vm.originPreview);
    if(vm.panel==='hunt')state.push(vm.preview,vm.originPreview,vm.route,vm.records?.map(v=>v&&v.rank+'-'+v.ticks));
    if(s.hunt)state.push(s.hunt.route,s.hunt.leg,s.hunt.gifts,s.hunt.offers,vm.awardState);
    if(vm.panel==='conquest')state.push(vm.volume);
    if(vm.panel)state.push(s.profile.conquest);
    if(vm.panel==='altar'||vm.panel==='returnDepth')state.push(depthLimit(s));
    if(vm.panel==='path'||vm.panel==='changePath')state.push(vm.preview,vm.pathError,s.profile.essence,s.profile.xp);
    if(vm.panel==='bag'||vm.panel==='refine')state.push(s.profile.gold,s.profile.items,s.profile.jade,vm.selected,vm.refineError,p.potions);
    if(shopPanel(vm.panel))state.push(vm.shop.id,vm.shop.page,vm.shop.error,vm.shop.quote?.op,vm.shop.quote?.feed,s.profile.gold);
    state.push(s.profile.forge?.rev,s.runes?.total,s.runes?.picks);
    if(s.chapter===10)state.push(iceOpen(s));
    if(playing)state.push(p.potions,s.room,s.nextRoom,s.phase,
      s.blessing,s.power,s.seal,s.drained,s.foresight,s.keys,s.victory,!s.hunt&&prompt(s,en),!s.hunt&&objective(s,en),
      s.enemies.some(e=>e.major&&e.hp>0&&e.room===s.room),s.objects.map(o=>o.active&&!o.used?1:0).join(''));
    const key=state.join('|'),dirty=prior!==key;
    if(dirty){
      prior=key;buttons.length=0;g.clear();
      if(vm.panel)modal(vm.panel,vm);
      else if(vm.title)title(vm);
      else hud(vm);
      if(vm.warn)soft('warning',tr('noSave'),w*.5,h-26,16,0xffc063);
    }
    minimap.visible=playing&&w>890&&!s.trial;
    moving.visible=playing;
    if(playing){
      drawingMotion=true;
      motion(vm);
      drawingMotion=false;
      for(const v of shapes.values())if(v.visible&&v.stamp!==count)v.visible=false;
    }
    numbers.end();
    for(const l of pool.values())if(l.visible&&(dirty||l.motion)&&l.stamp!==count)l.visible=false;
    // Rain belongs to Liubo. Other realms already simulate their own
    // petals, sparks, spray or ice inside World3D.
    bg.visible=!vm.reduced&&!vm.panel&&(vm.title||(s.chapter??1)===1);
    if(bg.visible){
      const n=vm.low?38:82;
      for(let i=0;i<n;i++){
        const len=9+(i*31)%17;
        let drop=drops[i];
        if(!drop){
          drop=drops[i]=node(bg);drop.touchEnabled=false;
          const width=.7+(i%3)*.24,opacity=.085+(i%5)*.024;
          if(vm.low){
            // A narrow, tapered tail and a heavier leading edge. Four
            // vertices suffice at phone scale and need no rounded caps.
            const tip=.71*width,tail=.29*width;
            poly(drop.graphics,0xc8edfc,opacity,-tail,0,tail,0,-3+tip,len,-3-tip,len);
          }else line(drop.graphics,0xc8edfc,width,opacity,0,0,-3,len);
        }
        drop.visible=!s.victory;
        if(!drop.visible)continue;
        drop.y=((i*271+clock*(670+len*20))%(h+175))-80;
        drop.x=((i*523.4+clock*38)%(w+255))-120-drop.y*.062;
      }
    }
  }
  // The title is drawn with retained PlayText labels. Capture only the
  // revisions in this frame, without waiting for later combat resources.
  function textReady(){
    return Promise.all([...pool.values()].filter(label=>label.visible).map(label=>label.ready));
  }
  return {draw,textReady,get locator(){return moving.visible?locator:null},get w(){return w},get h(){return h},get buttons(){return buttons},
    point(x,y){const safe=game.browser.screen.safe;return {x:(x-safe.x)/scale,y:(y-safe.y)/scale}},
    project(x,y){const {screen,safe}=game;return{x:(screen.x+x*screen.width-safe.x)/scale,y:(screen.y+y*screen.height-safe.y)/scale}},
    pick(x,y){return buttons.findLast(b=>Math.abs(x-b.x)<=b.width*.5&&Math.abs(y-b.y)<=b.height*.5)?.id},
    page(b){const s=game.browser.screen;return{x:(s.safe.x+b.x*scale)/s.width,y:(s.safe.y+b.y*scale)/s.height}}
  };
}
