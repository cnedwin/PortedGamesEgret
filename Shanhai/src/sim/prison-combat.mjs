import {direction,distance,emit,notice} from './chapter.mjs';
import {roomsFor} from './level.mjs';
import {pillars} from './prison-map.mjs';

// Stable bit positions are shared with the stage and the saved encounter.
export {pillars};
const width=1.22;

function lane(s,e,start,angle,broken){
  const room=roomsFor(s)[e.room],limit=room.r-e.radius-.03;
  const dx=Math.sin(angle),dz=Math.cos(angle);
  const ox=start.x-room.x,oz=start.z-room.z;
  const dot=dx*ox+dz*oz;
  // Clip to the arena, then the nearest intact pillar. A target behind
  // that face is outside the actual hit lane, not just outside the art.
  let length=Math.min(distance(start,s.player)+4.3,
    Math.sqrt(Math.max(0,dot*dot+limit*limit-ox*ox-oz*oz))-dot);
  let cover;
  for(const [i,c] of pillars.entries()){
    if(broken&(1<<i))continue;
    const x=c.x-start.x,z=c.z-start.z;
    const forward=x*dx+z*dz,side=x*dz-z*dx;
    const overlap=(1.2+width)**2-side**2;
    if(forward<=0||overlap<0)continue;
    const contact=Math.max(.05,forward-Math.sqrt(overlap));
    if(contact<length){length=contact;cover=i}
  }
  return {angle,length,travel:true,...(cover===undefined?null:{cover})};
}

export function impactCover(s,e,index){
  if(index===undefined||!pillars[index]||(e.broken&(1<<index)))return;
  e.broken=(e.broken??0)|(1<<index);
  e.stun=s.drained?2.65:2.12;
  e.cooldown=Math.max(e.cooldown,e.stun+.28);
  emit(s,'boneBreak',pillars[index],{index,source:e.id});
  notice(s,'骨桩碎裂 · 穷奇失衡','Pillar shattered · Qiongqi staggered');
}

export const prison={
  cue:'rush',break:['追撞已断','Pursuit stopped'],
  phases:[
    ['引向骨桩 · 躲到桩后','Lure the charge behind a pillar'],
    ['穷奇折返 · 提防回撞','Reversal · Watch the return charge'],
    ['困兽冲笼 · 避开落点','Rampage · Leave the landing'],
    ['骨狱崩摧 · 撞碎余桩','Collapse · Break the remaining pillars'],
  ],
  attack(s,e,d,cast){
    const p=s.player,sign=e.moveNo%2?1:-1;
    switch(e.kind){
      case 'kui':{
        let start=e;
        const count=s.power===0||s.phase===1?1:s.phase===4&&!s.drained?3:2;
        const first=1.16-.05*s.phase;
        for(let i=0;i<count;i++){
          const angle=direction(start,p)+sign*i*.15;
          let path=lane(s,e,start,angle,e.broken??0);
          if(path.length<.6&&path.cover===undefined)path=lane(s,e,start,direction(start,roomsFor(e)[e.room]),e.broken??0);
          cast('line',start,width,first+i*.7,i?17:23,i+1,path);
          if(path.cover!==undefined)return;
          start={x:start.x+Math.sin(path.angle)*path.length,z:start.z+Math.cos(path.angle)*path.length};
        }
        if(s.phase>=3&&!s.drained)cast('ring',start,4,first+count*.7,17,count+1);
        break;
      }
      case 'turtle':
        cast('circle',e,3.65,.91,17);
        if(e.phase===2)for(const side of [-1,1])
          cast('line',e,.96,1.48,14,2,{length:12,angle:e.angle+side*.51});
        break;
      case 'fish':
        cast('line',e,1.12,.77,16,1,{length:15});
        if(e.phase===2)cast('circle',p,2.35,1.34,16,2);
        break;
      case 'wing':
        for(let i=0;i<=e.phase;i++){
          const a=e.angle+Math.PI/2,offset=sign*3*(i-1);
          cast('line',{x:p.x-Math.sin(a)*5+Math.sin(e.angle)*offset,
            z:p.z-Math.cos(a)*5+Math.cos(e.angle)*offset},.92,.84+i*.54,15,i+1,{angle:a,length:10});
        }
        break;
      case 'archer':cast('ring',e,Math.min(d,8.5),.91,11);break;
      case 'brute':cast('line',e,1.36,.89,15,1,{length:7});break;
      default:cast('line',e,.91,.64,e.elite?12:9,1,{length:e.elite?4.6:3.55});
    }
  },
};
