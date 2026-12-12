// Shared scheduling for regional enemies. A cast snapshots its geometry,
// and each beat uses the same shape for the floor tell and the collision.
import {emit,notice,random} from './chapter.mjs';
import {gorge} from './gorge-combat.mjs';
import {city} from './city-combat.mjs';
import {falls} from './falls-combat.mjs';
import {impactCover,prison} from './prison-combat.mjs';
import {palace} from './palace-combat.mjs';
import {marsh} from './marsh-combat.mjs';
import {night} from './night-combat.mjs';

export const encounters={4:gorge,5:city,6:falls,7:prison,8:palace,9:marsh,10:night};

export function enterPhase(s,e){
  e.moveNo=0;
  delete e.rush;
  const encounter=encounters[s.chapter];
  notice(s,...encounter.phases[s.phase-1]);
}

export function planRealm(s,e,d,tell){
  const encounter=encounters[s.chapter];
  if(e.major&&e.kind!=='kui'&&e.hp<=e.maxHp*.5)e.phase=2;
  const cast=(kind,origin,r,t,damage,beat=1,extra)=>{
    tell(s,e,kind,r,t,damage,origin.x,origin.z,
      {[encounter.cue]:true,beat,...(beat>1?{echo:true}:null),...extra});
  };
  encounter.attack(s,e,d,cast);
  const rest=e.kind==='kui'?(s.power===0?1.49:1.07)-s.phase*.09:
    (e.major?1:e.elite?1.31:1.79)+random(s)*.43;
  e.cooldown=e.windup+rest;
}

export function breakCast(s,e,perfect){
  const before=s.hazards.length;
  s.hazards=s.hazards.filter(h=>h.source!==e.id||!h.echo);
  const cancelled=before-s.hazards.length;
  if(!cancelled&&!perfect)return false;
  // A mark can remove future beats. Only an actual reply to a perfect
  // dodge earns the opening when there is nothing left to interrupt.
  // Never hide the pose for the live first strike behind a stun pose.
  if(!s.hazards.some(h=>h.source===e.id))e.stun=Math.max(e.stun,perfect?1.08:.62);
  e.hit=.17;
  emit(s,'breakCast',e,{chapter:s.chapter,perfect,cancelled});
  notice(s,...encounters[s.chapter].break);
  return true;
}

export function beforeBeat(s,h){
  if(h.source!=='kui')return;
  if(h.pounce&&h.kind==='line')emit(s,'stoneBeat',h,{beat:h.beat});
  if(h.palace&&h.lead)emit(s,'palaceBeat',h,{beat:h.beat,cell:h.cell,exit:h.exit});
  if(h.venom&&h.lead)emit(s,'venomSpit',h,{beat:h.beat,head:h.head});
}

export function realmImpact(s,h){
  const {kind,r,length,source,echo,beat,side,merge}=h;
  const data={[encounters[s.chapter].cue]:true,kind,r,length,source,beat,echo:!!echo};
  if(side)data.side=side;
  if(merge)data.merge=true;
  if(h.palace)Object.assign(data,{cell:h.cell,exit:h.exit});
  if(h.venom)Object.assign(data,{head:h.head,pool:!!h.pool});
  if(h.eclipse)data.day=h.day;
  emit(s,'surge',h,data);
  if(source!=='kui')return;
  if(h.ember&&beat===1)emit(s,'kindle',h,{r});
  if(merge)emit(s,'confluence',h,{r});
  if(h.travel&&(h.pounce||h.rush)&&kind==='line'){
    const e=s.enemies.find(o=>o.id===source&&o.hp);
    if(!e)return;
    e.angle=h.angle;
    e.attack=.32;
    e.rush={x:h.x,z:h.z,dx:Math.sin(h.angle)*length,dz:Math.cos(h.angle)*length,t:13};
    if(h.rush&&h.cover!==undefined)e.rush.cover=h.cover;
  }
}

// Follow the disclosed line after it strikes. During these 13 frames the
// moving beast cannot shove a dodging hero into the next lane.
export function advanceRush(s,e){
  const path=e.rush;
  const t=1-(--path.t)/13;
  const k=t*t*(3-2*t);
  e.x=path.x+path.dx*k;
  e.z=path.z+path.dz*k;
  if(!path.t){
    if(path.cover!==undefined)impactCover(s,e,path.cover);
    delete e.rush;
  }
}
