// World +Y is up. Forward is -Z. This module has no graphics or platform dependencies.
import {causeways,inlay,inkContact} from './ink.mjs';
import {TYPE, POEMS} from '../i18n.mjs';
export const DT=1/60;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const toward=(v,to,amount)=>v+clamp(to-v,-amount,amount);
const count=(n,cap)=>Number.isSafeInteger(n)&&n>=0&&n<=cap;
const codes={mountain:2,wind:4,checkpoint:0,finish:20,start:0,bridge:6};
export function buildCourse(index=0){
 if(!count(index,11))throw new RangeError('Unknown press');
 const chapter=Math.floor(index/4), tier=index%4, tiles=[],rows=[];
 const countRows=64+tier*4+chapter*2;
 const seals=[10,Math.floor(countRows*.46),countRows-8].map(n=>n%12===0?n-1:n);
 const forks=[17,Math.floor(countRows*.61)];
 const checks=new Set();
 for(let n=12;n<countRows-3;n+=12){
  const fork=forks.find(f=>n>=f&&n<f+5);
  checks.add(fork==null?n:fork+5);
 }
 const seams=causeways(chapter,tier,countRows,forks);
 let z=0,previous=0;
 for(let row=0;row<=countRows;row++){
   const first=!row, finish=row===countRows, check=checks.has(row);
   const split=forks.find(f=>row>=f&&row<f+5);
   const beforeFork=forks.includes(row+1),afterFork=forks.includes(row-5);
   const phase=index*.76+row*(.33+chapter*.036);
   // Straighten the last step before the two routes rejoin. At full speed
   // the runner can begin centring early without sliding off a narrow lane.
   const bend=row<5?0:Math.sin(phase+(row===split+4?.26:0))*Math.min(2.2,(row-4)*.48);
   const seam=seams.has(row),flat=seam||seams.has(row+1);
   const h=seam?tiles[rows[row-1][0]].y:row<4?0:.65*Math.sin(phase*.8)+.38;
   const d=split?7.75:first||finish?9:row===1?7.2:flat?8.46+.46*Math.cos(phase):check||beforeFork||afterFork?8.1:7.23+.79*Math.cos(phase*1.51);
   const gap=split?1.55:seam?.037:row<6?1.15:1.38+tier*.12+chapter*.15+.34*Math.sin(row*.87);
   if(!first)z-=(d+previous)*.5+gap;
   previous=d;
   const group=[];
   for(const lane of (split?[-1,1]:[0])){
     const k=seals.indexOf(row);
     const kind=first?'start':finish?'finish':check?'checkpoint':k>=0?'gift':
       split?row===split?(lane===-1?'mountain':'wind'):lane===1?'bridge':'type':
       flat?'type':row>=countRows-6&&row<countRows-1?'bridge':row%8===5?'bridge':row>6&&row%7===3?'lift':row>5&&row%5===2?'turn':'type';
     const w=first?8.3:finish||check||beforeFork||afterFork?8.55:split?(lane<0?4.39:row===split+4?4.32:3.56):
       flat?8.28+.23*Math.cos(phase):7.73-.12*tier-.17*chapter+.32*Math.cos(phase);
     const motion=flat||split||first||finish||check||k>=0||row<6||kind==='bridge'?'fixed':
       chapter===1&&row%4===2?'ferry':chapter===2&&row%4===0?'orbit':
       chapter===2&&row%3===1?'tide':kind==='turn'?'turn':kind==='lift'?'lift':'fixed';
     const glyph=TYPE[codes[kind]??((row*7+index*5)%TYPE.length)];
     const tile={id:tiles.length,row,seam,fork:beforeFork,x:bend+lane*2.31,y:h+(lane<0?.46*Math.sin((row-split)*Math.PI/4):0),
       z,w,d,kind,lane,glyph,motion,stamp:k<0?null:POEMS[index][k],seal:k};
     tiles.push(tile);group.push(tile.id);
   }
   rows.push(group);
 }
 return inlay({index,chapter,tiles,rows,length:-z});
}
function place(s,id){
 const t=s.tiles[id];
 Object.assign(s,{x:t.x,y:t.y,z:t.z,vx:0,vz:0,vy:0,grounded:true,standing:t.id,row:t.row,
  px:t.x,py:t.y,pz:t.z,safeY:t.y,coyote:0,buffer:0,soaring:false,cut:false,speed:0,strafe:0,combo:0,glide:false,
  draft:0,sticky:0,bumpAge:1,beadPulse:0,wind:0,land:0,resetTime:.12,mode:'play',landedAt:s.time});
}
export function createRun(course=buildCourse()){
 const s={course,mode:'play',tiles:course.tiles.map(t=>({...t,ink:false,taken:false,press:0,open:1,visible:true,active:true,dx:0})),
  time:0,clock:0,carry:0,falls:0,jumps:0,stamps:[],choices:[],choice:0,peak:0,perfect:0,visited:0,lastSeal:0,
  glyphs:0,verses:0,wings:0,collected:new Set(),spent:new Set(),beads:0,lastDrop:-1,bump:-1,events:[],started:false,notice:0,noticeKey:'',pending:false};
 place(s,0);s.tiles[0].ink=true;s.resetTime=0;
 movePlates(s);
 return s;
}
export function checkpoint(s){
 return {glyphs:s.glyphs,wings:s.wings,index:s.course.index,revision:s.course.revision,spent:[...s.spent],collected:[...s.collected],id:s.lastSeal,clock:s.clock,falls:s.falls,stamps:[...s.stamps],choices:[...s.choices],peak:s.peak};
}
export function resume(course,q){
 // The first layout could place a checkpoint on a fork. Move that
 // particular old save to the common landing, preserving the run.
 if(q&&!q.revision&&course.tiles[q.id]?.lane&&course.tiles[q.id].row%12===0){
  const target=course.tiles.find(t=>t.id>q.id&&t.kind==='checkpoint');
  if(target)q={...q,id:target.id};
 }
 if(!q||q.index!==course.index||!count(q.id,course.tiles.length-1)||course.tiles[q.id].kind!=='checkpoint'||
  !Number.isFinite(q.clock)||q.clock<0||!count(q.falls,1e6)||!count(q.peak,1e6)||!Array.isArray(q.stamps)||
  q.stamps.length>3||new Set(q.stamps).size!==q.stamps.length||!q.stamps.every(i=>count(i,2))||
  !Array.isArray(q.choices)||q.choices.length>2||!q.choices.every(n=>n===1||n===-1))return null;
 if(q.revision!==undefined&&q.revision!==course.revision)return null;
 const spent=q.spent??[];
 if(!Array.isArray(spent)||spent.length>course.wells.length||new Set(spent).size!==spent.length||
   !spent.every(i=>count(i,course.wells.length-1)))return null;
 const found=q.collected??[];
 if(!Array.isArray(found)||found.length>course.beads.length||new Set(found).size!==found.length||
  !found.every(n=>count(n,course.beads.length-1)))return null;
 const {glyphs=0,wings=0}=q;
 if(!count(glyphs,511))return null;
 const verses=[7,56,448].filter(line=>(glyphs&line)===line).length;
 if(!count(wings,verses))return null;
 const s=createRun(course);
 Object.assign(s,{glyphs,verses,wings});
 s.lastSeal=q.id;s.spent=new Set(spent);s.collected=new Set(found);s.beads=found.length;s.clock=q.clock;s.falls=q.falls;s.peak=q.peak;
 s.stamps=[...q.stamps];s.choices=[...q.choices];s.choice=s.choices.at(-1)??0;
 for(const t of s.tiles){t.taken=s.stamps.includes(t.seal);t.ink=t.id<=q.id;}
 place(s,q.id);s.visited=s.row;s.started=true;movePlates(s);
 return s;
}
export function resetAtSeal(s){
 place(s,s.lastSeal);s.pending=false;movePlates(s);s.events.push('respawn');s.notice=0;
}
function movePlates(s){
 for(const t of s.tiles){
  const dz=s.z-t.z;
  t.visible=dz>-20&&dz<92;
  if(!t.visible)continue;
  const b=s.course.tiles[t.id];
  const x=t.x,z=t.z;
  const u=s.time*1.65+t.id*.87;
  const m=t.motion;
  t.x=b.x+(m==='turn'?.85*Math.sin(u):m==='ferry'?1.35*Math.sin(u*.77):m==='orbit'?1.1*Math.cos(u*.8):0);
  t.z=b.z+(m==='orbit'?.55*Math.sin(u*.8):0);
  t.dx=t.x-x;t.dz=t.z-z;
  t.press=Math.max(0,t.press-3.62*DT);
  t.open=t.kind==='bridge'?clamp((22-dz)/11,0,1):1;
  t.active=t.open>=.995;
  t.y=b.y+(m==='lift'?.35*Math.sin(u):m==='tide'?.66*Math.sin(u*.85):0)-Math.sin(t.press*Math.PI)*.10-2.5*(1-t.open);
 }
}
const inside=(s,t)=>Math.abs(s.x-t.x)<=t.w*.5+.085&&Math.abs(s.z-t.z)<=t.d*.5+.085;
function note(s,key,duration=1){s.noticeKey=key;s.notice=duration;s.events.push(key);}
function land(s,t){
 const first=!t.ink;
 if(t.kind==='mountain'||t.kind==='wind'){
  const fork=t.row===17?0:1;
  s.choice=t.lane;s.choices[fork]=t.lane;s.wind=t.lane===1?3.1:0;note(s,t.kind);
 }else if(t.lane){
  // A runner who soared over the first row of a fork still took one of its routes.
  // Record it here, or a later checkpoint stores an empty slot that resume refuses.
  const fork=t.row<22?0:1;
  if(s.choices[fork]===undefined){s.choice=t.lane;s.choices[fork]=t.lane;}
 }
 s.standing=t.id;s.row=t.row;s.grounded=true;s.safeY=s.y=t.y;s.vy=0;s.land=1;s.landedAt=s.time;
 s.coyote=0;s.glide=false;s.soaring=false;t.press=1;t.ink=true;
 s.visited=Math.max(s.visited,t.row);s.events.push('land');
 if(!first)return;
 if(t.fork)note(s,'fork',1.25);
 const centre=Math.abs(s.x-t.x)<t.w*.32&&(t.seam||Math.abs(s.z-t.z)<t.d*.34);
 if(centre){s.combo++;s.peak=Math.max(s.peak,s.combo);s.perfect++;s.events.push('perfect');}
 else s.combo=Math.max(0,s.combo-1);

 if(t.kind==='checkpoint'&&t.id>s.lastSeal){s.lastSeal=t.id;note(s,'checkpoint');}
 if(t.kind==='finish'){s.mode='result';s.speed=s.vx=s.vz=0;note(s,'finish');}
}
function collect(s){
 const t=s.tiles[s.standing];if(!t?.stamp||t.taken||Math.abs(s.x-t.x)>1.27||Math.abs(s.z-t.z)>1.95)return;
 t.taken=true;s.stamps.push(t.seal);note(s,'seal');
}
function jump(s){
 const from=s.tiles[s.standing];
 if(from){s.vx+=clamp(from.dx/DT,-1.3,1.3);s.vz+=clamp(from.dz/DT,-.5,.5);}
 s.events.push('jump');s.jumps++;s.grounded=false;s.standing=-1;s.coyote=0;s.buffer=0;s.vy=10.4;s.cut=false;
 s.glide=s.wind>0;
}
// An early press above a reachable deck is a buffered takeoff. Only a
// fresh press in open air can spend a wing, never a held or queued button.
function landingSoon(s){
 if(s.vy>=0)return false;
 const dt=.11,foot=s.y+s.vy*dt-15.8*dt*dt;
 return s.tiles.some(t=>t.visible&&t.active&&s.y>=t.y-.015&&foot<=t.y&&
  Math.abs(s.x+s.vx*dt-t.x)<t.w*.5+.085&&Math.abs(s.z+s.vz*dt-t.z)<t.d*.5+.085);
}
export function tick(s,input={}){
 if(!['play','fall'].includes(s.mode))return;
 s.px=s.x;s.py=s.y;s.pz=s.z;
 s.time+=DT;
 if(s.started)s.clock+=DT;
 if(s.mode==='fall'){
  s.y-=DT*10;
  if((s.recover-=DT)<=0)resetAtSeal(s);
  return;
 }
 s.land=Math.max(0,s.land-DT*5.5);s.notice=Math.max(0,s.notice-DT);s.wind=Math.max(0,s.wind-DT);
 s.resetTime=Math.max(0,s.resetTime-DT);
 s.sticky=Math.max(0,s.sticky-DT);s.draft=Math.max(0,s.draft-DT);
 s.bumpAge=Math.min(1,s.bumpAge+DT);s.beadPulse=Math.max(0,s.beadPulse-3.3*DT);
 const f=clamp(input.forward||0,-1,1),x=clamp(input.side||0,-1,1);
 if(input.jump||f||x)s.started=true;
 if(input.jump)s.buffer=.11;
 movePlates(s);
 if(s.grounded){const t=s.tiles[s.standing];s.x+=t.dx;s.z+=t.dz;s.y=t.y;s.safeY=t.y;}
 if(s.buffer>0&&(s.grounded||s.coyote>0))jump(s);
 else if(input.jump&&s.wings&&!s.soaring&&!landingSoon(s)){
  s.wings--;s.soaring=true;s.vy=9.2;s.cut=false;s.buffer=0;s.jumps++;
  note(s,'soar',.7);
 }
 const boost=s.wind>0?1.24:s.draft>0?.94*Math.min(1,s.draft*3):0;
 const top=input.brake?4.85:s.sticky>0?5.35:7.65+.11*s.course.chapter+Math.min(1.12,s.combo*.17)+boost;
 const rate=s.grounded?42:21;
 const turn=s.grounded?43:x*s.vx<0?39:28;
 s.vx=toward(s.vx,5.25*x,(x?turn:s.grounded?54:38)*DT);
 s.vz=toward(s.vz,-top*f,(f?rate:s.grounded?43:12)*DT);
 s.speed=Math.hypot(s.vx,s.vz);s.strafe=s.vx/5.25;
 s.x+=s.vx*DT;s.z+=s.vz*DT;
 if(s.grounded&&!inside(s,s.tiles[s.standing])){
  const adjacent=s.tiles.find(t=>t.visible&&t.active&&inside(s,t)&&Math.abs(t.y-s.y)<.13);
  if(adjacent)land(s,adjacent);
  else{s.coyote=.09;s.grounded=false;s.standing=-1;}
 }
 if(!s.grounded){
  const prev=s.y;
  if(!input.held&&!s.cut&&s.vy>0){s.vy*=.70;s.cut=true;}
  s.vy-=DT*(s.glide&&s.vy<0?22.5:31.6);s.y+=s.vy*DT;
  if(s.vy<=0){
   const tile=s.tiles.find(t=>t.visible&&t.active&&inside(s,t)&&prev>=t.y-.015&&s.y<=t.y);
   if(tile){land(s,tile);if(s.buffer>0&&s.mode==='play')jump(s);}
  }
  if(s.y<s.safeY-2.65){s.mode='fall';s.falls++;s.recover=.26;s.combo=0;note(s,'fall');}
 }
 inkContact(s,note);
 if(s.grounded)collect(s);
 s.coyote=Math.max(0,s.coyote-DT);s.buffer=Math.max(0,s.buffer-DT);
}
export function advance(s,dt,input={}){
 s.events.length=0;s.carry+=Math.max(0,Math.min(dt,.12));s.pending||=!!input.jump;
 while(s.carry+1e-9>=DT){tick(s,{...input,jump:s.pending});s.pending=false;s.carry-=DT;}
 return s.events;
}
