// Origins share the input buffer, energy, contact, dodge and hit-stop clocks.
// The combat module owns damage, loot, healing and the single reward per cast.
import {distance,direction,emit} from './chapter.mjs';
import {canEnter} from './level.mjs';

const swing=(duration,contact,power,reach)=>({duration,contact,power,reach});
const ranger=range=>[
  swing(.41,.055,68,range+.8),swing(.25,.066,18,range),swing(.31,.09,22,range),swing(.39,.115,35,range),
];
const shortbow=ranger(7),longbow=ranger(9);
const bolts=[swing(.52,.075,74,8.2),swing(.34,.115,23,7.5),swing(.38,.14,31,7.5),swing(.56,.19,43,7.5)];
const rites=[swing(.48,.065,66,5.6),swing(.31,.085,19,5),swing(.39,.12,25,5),swing(.46,.15,38,5)];
const secondPath=job=>job===2||job>=5;
const firstPath=job=>job===1||job===3||job===4;

export function classSwing(s){
  const {origin,job}=s.profile,p=s.player;
  const table=origin===1?(secondPath(job)?longbow:shortbow):origin===2?bolts:rites;
  return table[p.riposte?0:p.combo];
}

function orbit(s,kind,from,to,r,beat=1){
  emit(s,'orbit',to,{kind,origin:s.profile.origin,job:s.profile.job??0,fromX:from.x,fromZ:from.z,
    r,combo:s.player.combo,beat});
}

// Respect the same terrain as movement. A long shot cannot reach enemies
// through a closed causeway, the arena barrier or the floor of a false bridge.
function clearPath(s,a,b){
  const steps=Math.ceil(distance(a,b));
  for(let i=1;i<steps;i++){
    const f=i/steps;
    if(!canEnter(s,a.x+f*(b.x-a.x),a.z+f*(b.z-a.z),0))return false;
  }
  return true;
}
export function inRange(s,from,e,r){
  return e.hp>0&&(e.kind!=='kui'||s.phase)&&distance(from,e)<=r+e.radius&&clearPath(s,from,e);
}
function nearby(s,from,r){
  return s.enemies.filter(e=>inRange(s,from,e,r)).sort((a,b)=>distance(a,from)-a.radius-distance(b,from)+b.radius);
}
function along(p,e,width){
  const dx=e.x-p.x,dz=e.z-p.z,cs=Math.cos(p.angle),sn=Math.sin(p.angle);
  return dx*sn+dz*cs>=-e.radius&&Math.abs(dx*cs-dz*sn)<=width+e.radius;
}
function lock(s,r){
  const p=s.player,targets=nearby(s,p,r);
  const target=targets.find(e=>e.id===p.lock)??targets[0];
  if(target)p.angle=direction(p,target);
  p.lock=target?.id??null;
  return target??p;
}
const weak=(e,job)=>job===6&&e.hp*3<=e.maxHp?1.24:1;

export function classStrike(s,swing,damage,relay,hit,heal){
  const p=s.player,{origin,job}=s.profile,third=p.combo===3;
  const near=nearby(s,p,swing.reach).filter(e=>relay!=='ranged'||e.id!=='kui');
  const counter=p.riposte&&near.find(e=>e.id===p.counterSource);
  const list=origin===3?near:near.filter(e=>e===counter||along(p,e,origin===1?.56:.83));
  const target=counter||list.find(e=>e.id===p.lock)||list[0];
  let hits=0,major=false;
  if(!target)return {hits,major};
  function connect(e,amount,from=p){
    if(!e.hp)return;
    if(hits<6)orbit(s,origin===1?'shot':origin===2?'arc':'spirit',from,e,.87,hits+1);
    hit(s,e,Math.round(amount)+(relay==='melee'&&e.id==='kui'?18:0),third?.26:.05);
    hits++;
    major=major||e.major;
  }
  if(origin===1){
    for(const e of third||job===5?list:[target]){
      const close=distance(e,p)-e.radius<=4;
      const boost=firstPath(job)&&close?1.15:secondPath(job)&&!close?1.12:1;
      connect(e,damage*boost+(job===3&&p.riposte?24:0));
    }
    if(job===6&&third&&target.hp){
      orbit(s,'spirit',p,target,1.45);
      hit(s,target,18,0,true);
    }
  }else if(origin===2){
    // Capture the path before knockback or a guardian's reinforcements
    // can change which bodies or positions this one cast can reach.
    const visited=[target];
    const jumps=third?2:firstPath(job)?1:0;
    for(let i=0;i<jumps;i++){
      const from=visited.at(-1);
      const next=nearby(s,from,4.65).find(e=>!visited.includes(e)&&!(relay==='ranged'&&e.id==='kui'));
      if(!next)break;
      visited.push(next);
    }
    let from=p;
    for(const [i,e] of visited.entries()){
      const end={x:e.x,z:e.z};
      connect(e,i?damage*(i===1?.66:.45):damage+(third&&job===3?18:0),from);
      from=end;
    }
    if(third&&job===6)p.skillCd=Math.max(0,p.skillCd-.5);
  }else{
    if(counter)connect(counter,damage*weak(counter,job));
    for(const e of list){
      if(job!==3&&hits>=3)break;
      if(e!==counter)connect(e,(damage+(third&&job===3?9:0))*weak(e,job));
    }
    if(third&&hits)heal(s,secondPath(job)?7:3);
  }
  return {hits,major};
}

function riteDamage(s,amplified){
  const bonus=firstPath(s.profile.job)?5:0;
  return Math.round(((amplified?46:33)+bonus)*(s.profile.equipped===4?1.3:1));
}
export function classSkill(s,amplified){
  const {origin,job}=s.profile,p=s.player;
  if(origin===1){
    const r=(amplified?9.6:8)+(secondPath(job)?2:0);
    lock(s,r);
    return {center:p,r,fan:true};
  }
  if(origin===2){
    const {x,z}=lock(s,7.5),center={x,z};
    const r=(amplified?5.2:4.2)+(job===5?1.3:0);
    orbit(s,'pulse',p,center,r);
    return {center,r,stun:secondPath(job)?.8:0};
  }
  const r=amplified?6.4:5.2;
  if(job===4)p.invuln=Math.max(p.invuln,.8);
  orbit(s,'pulse',p,p,r);
  return {center:p,r,damage:riteDamage(s,amplified)};
}

export function skillContact(s,shape,e,index){
  const {center,r,fan}=shape;
  if(!inRange(s,center,e,r))return false;
  if(fan&&Math.cos(direction(center,e)-center.angle)<.52&&distance(center,e)>e.radius+.55)return false;
  if(index<6)orbit(s,fan?'shot':s.profile.origin===2?'arc':'spirit',center,e,1.28);
  return true;
}

export function followSkill(s,age,hit,heal){
  const p=s.player,{origin,job}=s.profile;
  const fire=origin===2&&job===4&&age===20;
  if(!fire&&!(origin===3&&(age===10||age===20)))return;
  const amplified=s.seal&&!s.suppressed;
  const {x,z}=fire?s.enemies.find(e=>e.id===p.lock)??p:p;
  const center={x,z};
  const r=fire?3.25:amplified?6.4:5.2;
  const damage=fire?36:riteDamage(s,amplified);
  orbit(s,'pulse',p,center,r,fire?2:age/10+1);
  let hits=0;
  for(const e of s.enemies){
    if(!inRange(s,center,e,r))continue;
    hit(s,e,damage,.13,true);
    hits++;
  }
  if(hits&&origin===3&&job===5)heal(s,3);
}

// Ages are action ticks since the original button press. No real-time
// callbacks or detached projectiles survive a pause, dodge or reload.
const final=(r,power,ages=[0],options)=>({r,power,ages,...options});
const ultimates=[
  null,
  {3:final(9,237,[0],{limit:3}),4:final(6.8,69,[0,10,20],{guard:.75}),
    5:final(16,260,[0],{pierce:true}),6:final(8.2,106,[0,17],{limit:5})},
  {3:final(9.5,54,[0,8,16,24]),4:final(5.6,268,[19],{targeted:true}),
    5:final(9,181,[0],{stun:2.5}),6:final(8,51,[0,9,18,27],{pull:true})},
  {3:final(7.6,55,[0,8,16,24]),4:final(7.8,178,[0],{force:2,guard:1.5}),
    5:final(7,149,[0],{force:1.5,heal:45}),6:final(8,176,[0],{execute:true})},
];

export function beginUltimate(s){
  const p=s.player,{origin,job}=s.profile,a=ultimates[origin][job];
  p.invuln=Math.max(p.invuln,a.guard??.3);
  if(a.targeted||a.pierce)lock(s,a.pierce?a.r:9);
  emit(s,'ultimate',p,{origin,job,r:a.r});
}

export function classFinal(s,age,hit,heal,shift){
  const p=s.player,{origin,job}=s.profile,a=ultimates[origin][job];
  const beat=a.ages.indexOf(age)+1;
  if(!beat)return;
  const center=a.targeted?s.enemies.find(e=>e.id===p.lock)??p:p;
  orbit(s,'pulse',p,center,a.r,beat);
  let hits=0;
  for(const e of nearby(s,center,a.r)){
    if(a.pierce&&!along(p,e,1.54))continue;
    if(hits<6)orbit(s,origin===2?'arc':origin===1&&job!==6?'shot':'spirit',center,e,1.9,beat);
    const amount=a.power+(a.execute&&e.hp*2<e.maxHp?96:0);
    hit(s,e,amount,a.force??0,true,job,a.stun??0);
    if(a.pull&&e.hp&&!e.major){
      const angle=direction(e,p),d=Math.min(.94,Math.max(0,distance(p,e)-1));
      shift(e,d*Math.sin(angle),d*Math.cos(angle));
    }
    hits++;
    if(hits===a.limit)break;
  }
  if(hits){
    if(a.heal)heal(s,a.heal);
    s.hitStop=Math.max(s.hitStop,(beat===1?3:1)/60);
  }
}
