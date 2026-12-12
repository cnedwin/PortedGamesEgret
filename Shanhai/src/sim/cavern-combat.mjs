// The cavern uses the same collision primitives and action clock as Liubo.
// Capture every point at cast time. Echoes never home in on an evasive step.
import {notice,random} from './chapter.mjs';

export function silenceEchoes(s){
  const count=s.hazards.length;
  s.hazards=s.hazards.filter(h=>h.source!=='kui'||!h.echo);
  const silenced=count-s.hazards.length;
  if(silenced)notice(s,'断响 · 余波已散','Silence · Echoes dispersed');
  return silenced;
}

export function cavernPhase(s,e){
  // Each phase opens with its own lesson, regardless of previous damage rate.
  e.moveNo=0;
  if(s.phase===1)notice(s,'蛊雕潜袭 · 精闪反击可断响','Ambush · Dodge perfectly and counter to silence echoes');
  if(s.phase===2)notice(s,'双翼回声 · 沿水纹前后避让','Wing echoes · Move forward or back');
  if(s.phase===3)notice(s,'潮环内收 · 离开原地','Closing tide · Leave your mark');
  if(s.phase===4)notice(s,'三叠绝响 · 当心第三拍','Threefold cry · Beware the last beat');
}

const ripple={ripple:true,lightning:true};
const echo={echo:true};
const deepEcho={...ripple,echo:true};
const sideEcho={...deepEcho,tide:true};

function gudiao(s,e,d,tell){
  const {x,z}=s.player;
  const phase=s.phase,n=e.moveNo;
  const calm=s.power===0;
  const tide=!calm&&!s.drained;
  const first=1.06-(phase-1)*.06,second=first+.62;
  const rightX=Math.cos(e.angle),rightZ=-Math.sin(e.angle);
  if(phase>=3&&n%3===1&&d<11){
    // The rim hits first. Step through it, then clear the pool at its foot.
    tell(s,e,'ring',Math.max(3.15,d),first,20,e.x,e.z);
    tell(s,e,'circle',2.65,second,19,x,z,deepEcho);
    if(tide)tell(s,e,'circle',1.87,second,14,x+4*rightX,z+4*rightZ,sideEcho);
  }else if(n%2||d>12){
    // A straight dash stops on the returning ring. Either turn back in,
    // keep moving through, or counter inside the original ripple.
    tell(s,e,'circle',2.7,first,20,x,z,ripple);
    if(phase===1){
      if(!calm)tell(s,e,'ring',4.5,second,15,x,z,echo);
    }else{
      const sign=n%4===1?1:-1;
      tell(s,e,'circle',2.05,second,16,x+sign*4.4*rightX,z+sign*4.4*rightZ,deepEcho);
      if(tide)tell(s,e,'circle',2.05,second,16,x-sign*4.4*rightX,z-sign*4.4*rightZ,sideEcho);
    }
  }else{
    // The beak strikes on the sightline. The cry returns across it,
    // leaving a diagonal exit through the four corners of the cross.
    tell(s,e,'line',1.24,first,21,e.x,e.z,{length:15});
    if(!calm||phase>=2)tell(s,e,'line',.97,second,16,x-6*rightX,z-6*rightZ,
      {length:12,angle:e.angle+Math.PI/2,echo:true});
    if(phase>=2&&tide)tell(s,e,'ring',4.65,second,14,e.x,e.z,{echo:true,tide:true});
  }
  // A distinct final beat, not a second hit hidden underneath the first.
  if(phase===4)tell(s,e,'ring',4.5,second+.58,21,x,z,echo);
  e.cooldown=e.windup+(calm?1.45:1.1)-phase*.12;
}

export function cavernAttack(s,e,d,tell){
  if(e.kind==='kui')return gudiao(s,e,d,tell);
  const {x,z}=s.player;
  const odd=e.moveNo%2===1;
  if(e.major&&e.hp<=e.maxHp*.5)e.phase=2;
  switch(e.kind){
    case 'turtle':
      // Jaw then tail. After the break, hug the shell to evade the wake.
      if(odd)tell(s,e,'line',1.42,.87,16,e.x,e.z,{length:12});
      else tell(s,e,'circle',3.85,.95,16);
      if(e.phase===2)tell(s,e,'ring',4.9,1.54,13,e.x,e.z,echo);
      break;
    case 'fish':
      // The pearl pulses where it fell. Hold the inner pocket on the
      // outward beat, leave it for the reverse pattern.
      if(odd){
        tell(s,e,'circle',2.14,.91,14,x,z,ripple);
        if(e.phase===2)tell(s,e,'ring',4.4,1.54,12,x,z,echo);
      }else{
        tell(s,e,'ring',Math.max(2.75,Math.min(d,7)),.93,14);
        if(e.phase===2)tell(s,e,'circle',2.14,1.56,12,x,z,deepEcho);
      }
      break;
    case 'wing':{
      // The owlet banks left, then right. Cross its track before the echo.
      const side=odd?1:-1;
      tell(s,e,'line',1.16,.77,15,e.x,e.z,{length:15});
      tell(s,e,'line',.93,1.34,12,e.x,e.z,{angle:e.angle+.76*side,length:14,echo:true});
      if(e.phase===2)tell(s,e,'line',.93,1.34,12,e.x,e.z,{angle:e.angle-.76*side,length:14,echo:true});
      break;
    }
    case 'archer':
      tell(s,e,'circle',1.64,.94,9,x,z,ripple);
      break;
    case 'brute':
      if(d>2.7)tell(s,e,'ring',3.65,.9,13);
      else tell(s,e,'line',1.14,.81,13,e.x,e.z,{length:5.6});
      break;
    default:
      if(e.elite&&!odd)tell(s,e,'circle',1.93,.69,10,x,z,ripple);
      else tell(s,e,'line',.81,.64,e.elite?10:7,e.x,e.z,{length:3.45});
  }
  e.cooldown=e.windup+(e.major?1:e.elite?1.3:1.8)+random(s)*.45;
}
