import {emit,notice,random} from './chapter.mjs';
import {roomsFor} from './level.mjs';

export function mirrorPhase(s,e){
  e.moveNo=0;
  if(s.phase===1)notice(s,'九尾分影 · 有倒影才是真身','Split image · Only the reflection strikes');
  if(s.phase===2)notice(s,'月华回旋 · 精闪破幻','Lunar ring · Dodge perfectly to expose the Fox');
  if(s.phase===3)notice(s,'霞尾交剪 · 穿过双尾之间','Crossing tails · Move between them');
  if(s.phase===4)notice(s,'归月 · 当心月蚀第三击','Moonfall · Beware the third strike');
}

// A Surge dispels the illusions but never erases the reflected strike.
// A perfect dodge also exposes the caster and cancels the remaining combo.
export function revealShadow(s,e,perfect){
  if(!e||e.hp<=0)return false;
  const before=s.hazards.length;
  s.hazards=s.hazards.filter(h=>h.source!==e.id||(!h.decoy&&!h.echo));
  if(!perfect&&s.hazards.length===before)return false;
  if(perfect){
    e.stun=Math.max(e.stun,1.35);
    e.cooldown=Math.max(e.cooldown,1.85);
    e.attack=0;
    e.hit=.17;
    notice(s,'真身显露 · 趁隙反击','Exposed · Counter now');
  }else notice(s,'驭幻 · 影碎','Unveil · Illusions shattered');
  emit(s,'revealShadow',e,{source:e.id,perfect});
  return true;
}

const reflection={mirror:true,lightning:true};
const phantom={decoy:true};

// Both feet are within the true image at cast time. A small step towards
// either hollow image is safe. Choose the real angle even when the lamp
// suppresses the phantoms, so route decisions never reroll the attack.
function split(s,e,tell,t,damage,count,illusions){
  const {x,z}=s.player,site=roomsFor(e)[e.room];
  const start=e.angle+Math.PI/2+(e.moveNo%4===3?.55:0);
  const real=Math.floor(random(s)*count);
  for(let i=0;i<(illusions?count:1);i++){
    const a=start+(real+i)*2*Math.PI/count;
    let u=x+2.2*Math.sin(a),v=z+2.2*Math.cos(a);
    // Keep the reflection visible when the player hugs the edge.
    const extent=Math.hypot(u-site.x,v-site.z);
    if(extent>site.r-.45){
      const k=(site.r-.45)/extent;
      u=site.x+k*(u-site.x);
      v=site.z+k*(v-site.z);
    }
    tell(s,e,'circle',2.65,t,i?0:damage,u,v,i?phantom:reflection);
  }
}

function fox(s,e,d,tell){
  const phase=s.phase,n=e.moveNo,calm=s.power===0;
  const {x,z}=s.player;
  const first=1.14-.06*phase,next=first+(calm?.86:.63);
  if(n%2||d>12){
    split(s,e,tell,first,22,phase===1?2:3,!calm&&!(s.drained&&n===1));
    if(phase===2)tell(s,e,'ring',4.45,next,16,x,z,{echo:true});
    if(phase>=3){
      for(const side of [-1,1])tell(s,e,'line',.84,next,17,e.x,e.z,
        {length:16,angle:e.angle+side*.69,echo:true});
    }
  }else{
    // A crossing cut from the flank, followed by a moon at the original
    // footprint. The second blow stays fixed even if the first misses.
    const sign=n%4===2?1:-1,a=e.angle+Math.PI/2*sign;
    tell(s,e,'line',1.12,first,20,x-6*Math.sin(a),z-6*Math.cos(a),{angle:a,length:12});
    if(!calm||phase>=2)tell(s,e,'circle',2.65,next,18,x,z,{...reflection,echo:true});
  }
  if(phase===4)tell(s,e,'ring',4.55,next+.62,20,x,z,{echo:true});
  e.cooldown=e.windup+(calm?1.53:1.16)-phase*.11;
}

export function mirrorAttack(s,e,d,tell){
  if(e.kind==='kui')return fox(s,e,d,tell);
  const {x,z}=s.player;
  if(e.major&&e.hp<=e.maxHp*.5)e.phase=2;
  switch(e.kind){
    case 'turtle':{
      // Twin walls leave a narrow middle lane. After the shell cracks
      // the returning reflection strikes that lane one beat later.
      if(e.moveNo%2===0){
        tell(s,e,'line',1.46,.89,17,e.x,e.z,{length:13});
        if(e.phase===2)tell(s,e,'ring',3.95,1.51,14,e.x,e.z,{echo:true});
        break;
      }
      for(const sign of [-1,1])tell(s,e,'line',1.12,.91,17,
        e.x+sign*2.24*Math.cos(e.angle),e.z-sign*2.24*Math.sin(e.angle),{length:13});
      if(e.phase===2)tell(s,e,'line',.86,1.56,14,e.x,e.z,{length:13,echo:true});
      break;
    }
    case 'fish':
      split(s,e,tell,1.02,16,e.phase===2?3:2,true);
      if(e.phase===2)tell(s,e,'ring',4.6,1.68,14,x,z,{echo:true});
      break;
    case 'wing':{
      // The bird alternates clockwise and counter-clockwise fans.
      const turn=e.moveNo%2?1:-1;
      for(let i=0;i<=e.phase;i++)tell(s,e,'line',1,.79+i*.55,15,e.x,e.z,
        {angle:e.angle+turn*i*.83,length:14,...(i?{echo:true}:null)});
      break;
    }
    case 'archer':
      tell(s,e,'circle',1.75,.87,11,x,z,reflection);
      break;
    case 'brute':
      if(d<3)tell(s,e,'circle',3.45,.92,14);
      else tell(s,e,'line',1.36,.84,14,e.x,e.z,{length:6.4});
      break;
    default:
      if(e.elite)tell(s,e,'line',.93,.68,11,e.x,e.z,{length:4.5});
      else tell(s,e,'circle',2.12,.64,8);
  }
  e.cooldown=e.windup+(e.major?.95:e.elite?1.25:1.72)+random(s)*.42;
}
