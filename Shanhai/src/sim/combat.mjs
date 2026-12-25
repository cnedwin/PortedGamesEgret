import {reviewRelay} from './relay-review.mjs';
// All countdowns use simulation seconds. Effects consume events, never feed back into combat.
import {stormRule} from './depth.mjs';
import {dropGear,runeValue,stats} from './forge.mjs';
import {roomsFor,canEnter,walkable,coldCycle} from './level.mjs';
import {cavernAttack,cavernPhase,silenceEchoes} from './cavern-combat.mjs';
import {mirrorAttack,mirrorPhase,revealShadow} from './mirror-combat.mjs';
import {encounters,advanceRush,beforeBeat,breakCast,enterPhase,planRealm,realmImpact} from './realm-combat.mjs';
import {classSwing,classStrike,classSkill,skillContact,followSkill,beginUltimate,classFinal,inRange} from './class-combat.mjs';
import {emit,direction,distance,reveal,notice,random} from './chapter.mjs';
import {dodgeCooldown,thirdHeal} from './jade.mjs';
import {earnXp,hasUltimate,levelOf,ULT_DURATION,ultimateReady} from './progression.mjs';
export const DT=1/60;
export const price=50;
export const swings=[null,
  {duration:.32,contact:.08,power:22,arc:.95,reach:2.85},
  {duration:.38,contact:.10,power:27,arc:1.25,reach:3.1},
  {duration:.50,contact:.15,power:46,arc:Math.PI,reach:3.55}
];
export const bigSwing={duration:.50,contact:.06,power:72,arc:Math.PI,reach:4.15};
export const chainSeconds=5;
export const linkTicks=180;
// The optional fourth-phase route punishes repeated unguarded hits.
// An action-clock timeout pauses with hit stop and the equipment screen.
export const erosionTicks=240;
function clearErosion(p){
  delete p.erosion;
  delete p.erosionTicks;
}
// One three-second window in action ticks. Never pay per target, on a
// missed hit, during hit-stop, or from an echo of the original Surge.
function completeLink(s){
  const p=s.player,job=s.profile.job;
  p.link=0;
  if(job===4)p.invuln=Math.max(p.invuln,1.1);
  if(job===5)heal(s,10);
  emit(s,'link',p,{job});
}
const surfaces={grunt:'bronze',archer:'spirit',brute:'stone',turtle:'bronze',fish:'scale',wing:'feather',kui:'hide'};
// The edge of the ground tell is the actual collision boundary, including the hero's feet.
export const margins={ring:.76,circle:.18,side:.25,back:.45,front:.35};
const safeTick=n=>n<=DT+1e-8?0:n-DT;
const dec=(obj,keys)=>{for(const k of keys)if(obj[k]>0)obj[k]=safeTick(obj[k]);};
export const norm=(a)=>Math.atan2(Math.sin(a),Math.cos(a));

export function advancePlayer(s,dx,dz){
  const p=s.player;
  if(canEnter(s,p.x+dx,p.z+dz)){
    p.x+=dx;
    p.z+=dz;
  }else if(canEnter(s,p.x+dx,p.z)){
    p.x+=dx;
  }else if(canEnter(s,p.x,p.z+dz)){
    p.z+=dz;
  }
}
function shiftEnemy(e,dx,dz){
  if(!walkable(e.x+dx,e.z+dz,Math.min(e.radius,.9),e))return;
  if(e.major&&Math.hypot(e.x+dx-e.homeX,e.z+dz-e.homeZ)>roomsFor(e)[e.room].r-e.radius)return;
  e.x+=dx;
  e.z+=dz;
}

function gain(p,energy){
  p.energy=Math.min(p.maxEnergy,p.energy+energy);
}
function charge(s,n){
  const p=s.player;
  if(!p.ultimate&&hasUltimate(s.profile))p.valor=Math.min(100,(p.valor??0)+n);
}
function heal(s,hp){
  const p=s.player;
  if(p.erosion&&hp>0)hp=Math.max(1,Math.round(hp*(1-stormRule(s).loss*p.erosion)));
  const amount=Math.min(p.maxHp-p.hp,hp);
  if(amount<=0)return;
  p.hp+=amount;
  emit(s,'heal',p,{amount});
}
function hit(s,e,amount,force=0,lightning=false,ultimate=0,stun=0){
  if(e.hp<=0)return;
  const p=s.player;
  e.hit=.17;
  e.hp=Math.max(0,e.hp-amount);
  const angle=direction(p,e);
  emit(s,'hit',e,{amount,lightning,...(ultimate?{ultimate}:{}),combo:lightning?0:p.combo,angle,
    ...(s.profile.origin?{origin:s.profile.origin}:null),
    kind:e.kind,surface:surfaces[e.kind],radius:e.radius,
    lethal:!e.hp,major:e.major,riposte:!lightning&&p.riposte});
  // A soldier has at most one pending move. Contact resolves before windup
  // and hazard expiry, so even the last telegraphed frame is interruptible.
  const interrupt=e.windup>0&&!e.major&&
    (stun>0||!lightning&&p.combo===3&&(e.kind==='grunt'||e.kind==='archer'));
  if(interrupt){
    e.windup=0;
    emit(s,'interrupt',e,{kind:e.kind,angle,riposte:!lightning&&p.riposte});
  }
  if(interrupt||!e.hp)s.hazards=s.hazards.filter(h=>h.source!==e.id);
  if(stun&&!e.major)e.stun=Math.max(e.stun,stun);
  if(!e.major&&(e.kind!=='brute'||ultimate===4)&&force>0){
    e.stun=Math.max(e.stun,interrupt?.28:.16);
    shiftEnemy(e,force*Math.sin(angle),force*Math.cos(angle));
  }
  if(e.hp>0)return;
  if(e.rush)delete e.rush;
  e.death=.5;
  e.moving=false;
  e.windup=0;
  s.kills++;
  if(s.kills===3||s.kills===6)dropGear(s,s.kills===3?0:1);
  // A first guardian advances the main route. Additional guardians reward
  // exploration without making the final coffer redundant on repeat runs.
  earnXp(s,e.kind==='kui'?500:e.major?(s.keys?340:830):e.elite?26:14);
  const amountGold=e.major?24:e.elite?9:3;
  s.profile.gold+=amountGold;
  emit(s,'kill',e,{amount:amountGold});
  if(s.blessing===0)heal(s,6);
  reveal(s,e);
}

// A glyph is evaluated once at the point of contact. Secondary impacts
// pass through normal defeat/XP rules without recursing into strike().
function inscribedStrike(s,kit){
  if(!s.runes?.picks.length)return;
  const p=s.player,shock=runeValue(s,0,kit),bolt=p.riposte?runeValue(s,1,kit):0;
  heal(s,runeValue(s,3,kit));
  if(!shock&&!bolt)return;
  let nearest,range=8;
  if(shock)emit(s,'skill',p,{r:4.6,lightning:true,echo:true});
  for(const e of s.enemies){
    if(!e.hp||e.kind==='kui'&&!s.phase)continue;
    const d=distance(e,p)-e.radius;
    if(shock&&d<=4.6)hit(s,e,shock,0,true);
    if(bolt&&e.hp&&d<range){nearest=e;range=d}
  }
  if(nearest){
    emit(s,'thunder',nearest,{fromX:p.x,fromZ:p.z});
    hit(s,nearest,bolt,0,true);
  }
}

function activeSwing(s){
  const p=s.player;
  return s.profile.origin?classSwing(s):p.riposte?bigSwing:swings[p.combo];
}

function strike(s){
  const p=s.player;
  const {origin,job}=s.profile,seal=levelOf(s.profile)>=10;
  const a=activeSwing(s);
  const finisher=p.combo===3;
  const linked=!origin&&p.link>0&&(job===5&&finisher||job===6&&p.combo===1);
  const kit=stats(s),edge=(finisher?kit.third:0)+(p.riposte?kit.counter:0);
  const dmg=edge+(linked&&job===6?26:0)+Math.round(a.power*(finisher&&s.blessing===2?1.6:1)*(!origin&&finisher&&(job===2||job>=5)?1.18:1));
  let hits=0,major=false;
  const relay=p.riposte&&returnBolt(s,a.reach);
  if(origin){
    const result=classStrike(s,a,dmg,relay,hit,heal);
    hits=result.hits;
    major=result.major;
  }else for(const e of s.enemies){
    if(e.hp<=0||distance(e,p)>a.reach+e.radius)continue;
    if(Math.abs(norm(direction(p,e)-p.angle))>a.arc&&distance(e,p)>e.radius+.7)continue;
    hit(s,e,dmg+(relay==='melee'&&e.id==='kui'?18:0),p.combo===3?.78:.12);
    major=major||e.major;
    hits++;
  }
  if(relay==='ranged'){hits++;major=true}
  if(!hits&&p.riposte)p.chain=p.chainWindow=0;
  if(hits){
    // A cleave may connect with several bodies. Pay the pendant once,
    // on a real opening hit only, never on a miss or a ranged return.
    if(s.profile.equipped===6&&p.combo===1&&!p.riposte)p.dodgeCd=Math.max(0,p.dodgeCd-.12);
    gain(p,(p.combo===1?kit.jab:0)+(p.riposte?27:12)+Math.min(hits-1,3)*2+(s.blessing===1?6:0)+(finisher&&seal?3:0));
    charge(s,p.riposte?8:finisher?5:3);
    // One successful dodge + reply counts once, however many targets it hits.
    // Streaks may grow indefinitely but never raise damage or pay over six.
    let chain=0,bonus=0,refund=0;
    if(p.riposte){
      if(!origin&&job===4)p.invuln=Math.max(p.invuln,.48);
      if(!origin&&job===6)p.dodgeCd=Math.max(0,p.dodgeCd-.25);
      chain=++p.chain;
      p.chainWindow=chainSeconds;
      s.maxChain=Math.max(s.maxChain,chain);
      s.ripostes++;
      const reward=Math.min(6,(chain-1)*3);
      bonus=Math.min(reward,p.maxEnergy-p.energy);
      gain(p,bonus);
      // Only the chain reward overflows, never the base counter energy.
      // With a full gauge, shorten the active Surge cooldown by up to .12 s.
      const cd=p.skillCd;
      const remaining=cd-(reward-bonus)*.02-(s.profile.equipped===5?1.2:0);
      p.skillCd=remaining>1e-8?remaining:0;
      refund=cd-p.skillCd;
    }
    if(linked)completeLink(s);
    if(!origin&&(job===3&&finisher||(job===4||job===6)&&p.riposte))p.link=linkTicks;
    if(finisher){
      heal(s,thirdHeal(s.profile));
      inscribedStrike(s,kit);
    }
    // Exact tick counts. A light jab releases the stick quickly. A sweep
    // gives only one accent, regardless of how many enemies it catches.
    s.hitStop=DT*(p.riposte?5:p.combo===3?4:p.combo===2||major?2:1);
    p.shake=p.combo===3?.16:.065;
    emit(s,'impact',p,{combo:p.combo,riposte:p.riposte,hits,major,stop:s.hitStop,chain,bonus,refund,...(origin?{origin}:null)});
  }
}

function burst(s,echo=false){
  const p=s.player;
  const {origin,job}=s.profile;
  const amplified=s.seal&&!s.suppressed;
  const shape=origin&&!echo?classSkill(s,amplified):null;
  const radius=shape?shape.r:echo?4.6:(amplified?7:5.8)*(job===3?1.25:1);
  const linked=!origin&&!echo&&p.link>0&&(job===3||job===4);
  const kit=stats(s);
  const dmg=echo?35:kit.surge+(linked&&job===3?24:0)+(shape?.damage??Math.round((amplified?138:98)*(s.profile.equipped===4?1.3:1)));
  emit(s,'skill',p,{r:radius,lightning:amplified,echo,...(shape?{origin,x:shape.center.x,z:shape.center.z}:null)});
  const struck=[];
  for(const e of s.enemies){
    if(shape){
      if(!skillContact(s,shape,e,struck.length))continue;
    }else if(e.hp<=0||e.kind==='kui'&&!s.phase||distance(p,e)>radius+e.radius)continue;
    const stun=shape?(shape.stun??0):job===3&&!echo?.7:0;
    hit(s,e,dmg,shape?.3:1.1,true,0,stun);
    struck.push(e);
  }
  if(struck.length&&!echo){
    s.hitStop=Math.max(s.hitStop,2*DT);
    charge(s,5);
    if(linked)completeLink(s);
    if(!origin&&job===5){heal(s,8);p.link=linkTicks}
    if(origin===3&&job===5)heal(s,3);
    gain(p,runeValue(s,2,kit));
    p.dodgeCd=Math.max(0,p.dodgeCd-runeValue(s,5,kit));
  }
  if(!amplified||echo)return;
  // One extra jump per cast across the same flooded court. Each target is hit once.
  for(const e of s.enemies){
    if(e.hp<=0||struck.includes(e))continue;
    const from=struck.find(other=>other.room===e.room && distance(other,e)<=5.6);
    if(!from)continue;
    emit(s,'thunder',e,{fromX:from.x,fromZ:from.z});
    hit(s,e,Math.round(dmg*.7),.65,true);
  }
  const kui=s.power===1&&struck.find(e=>e.kind==='kui'&&e.hp>0);
  if(encounters[s.chapter]){
    if(kui&&breakCast(s,kui,false))gain(p,12);
    return;
  }
  if(s.chapter===3){
    if(kui&&revealShadow(s,kui,false))gain(p,12);
    return;
  }
  if(s.chapter===2){
    // Wielding the mark removes only echoes. The first impact stays live.
    const silenced=kui&&silenceEchoes(s);
    if(silenced){
      gain(p,12);
      emit(s,'thunder',kui,{fromX:p.x,fromZ:p.z,silenced});
    }
    return;
  }
  if(kui&&s.hazards.some(h=>h.source==='kui'&&h.kind==='ring')){
    s.hazards=s.hazards.filter(h=>h.source!=='kui'||h.kind!=='ring');
    // Interrupt the shock wave without erasing a separate pending tide or bolt.
    kui.windup=0;
    kui.stun=.38;
    kui.hit=.17;
    gain(p,12);
    emit(s,'thunder',kui,{fromX:p.x,fromZ:p.z});
    notice(s,'驭雷 · 雷环已破','Counter · Ring shattered');
  }
}

export const finals={
  3:{r:8.6,damage:185,force:0,stun:2},
  4:{r:6.6,damage:145,force:2,stun:0},
  5:{r:6.2,damage:170,force:0,stun:0},
  6:{r:5.2,damage:54,force:0,stun:0},
};
function ultimatePulse(s,job){
  const p=s.player,{r,damage,force,stun}=finals[job];
  let hits=0;
  for(const e of s.enemies){
    if(!e.hp||e.kind==='kui'&&!s.phase||distance(p,e)>r+e.radius)continue;
    hit(s,e,damage,force,true,job,stun);
    hits++;
  }
  if(!hits)return;
  if(job===5)heal(s,Math.min(36,hits*12));
  s.hitStop=Math.max(s.hitStop,DT*(p.ultimate===ULT_DURATION?3:1));
}

function pickTarget(s,x,z,swing){
  const p=s.player;
  const manual=Number.isFinite(p.attackAim),moving=Math.hypot(x,z)>.18;
  const heading=manual?p.attackAim:moving?Math.atan2(x,z):p.angle;
  let best=Infinity,target=null;
  for(const e of s.enemies){
    if(e.hp<=0||e.kind==='kui'&&!s.phase)continue;
    const gap=distance(p,e)-e.radius;
    if(s.profile.origin){
      if(!inRange(s,p,e,swing.reach))continue;
    }else if(gap>swing.reach+(p.riposte?1.6:1))continue;
    const alignment=Math.cos(direction(p,e)-heading);
    // Free aim has a narrow assist cone. With just the stick, prefer a
    // reachable opponent ahead and keep that lock through marginal ties.
    if(manual&&alignment<.93)continue;
    if(!manual&&moving&&!p.riposte&&alignment<-.38&&gap>swing.reach)continue;
    const score=gap+Math.max(0,gap-swing.reach)-alignment*(moving||manual?1.55:.42)
      -(p.lock===e.id&&p.comboWindow ? .52 : 0)-(p.riposte&&p.counterSource===e.id?3:0);
    if(score<best){best=score;target=e}
  }
  p.angle=target?direction(p,target):heading;
  p.lock=target?.id??null;
  // Close only the last step. Passing through a crowd or pulling back on
  // the stick should never drag the player backwards into the pack.
  p.lunge=0;
  if(s.profile.origin)return;
  if(target&&(!moving||Math.cos(p.angle-Math.atan2(x,z))>-.25)){
    const gap=distance(p,target)-target.radius;
    p.lunge=Math.min(p.riposte?1.6:1,Math.max(0,gap-swing.reach*.79));
  }
}

export function bufferActions(p,input,frozen=false){
  const b=p.buffer;
  // Only a new press earns a buffered strike. A sustained hold is sampled
  // live at recovery. Legacy and network intents may only carry 'attack'.
  const pressed=input.attackPressed??(input.attack&&!p.attackHeld);
  p.attackHeld=!!input.attack;
  if(pressed)b.attack=8;
  else if(!frozen&&b.attack)b.attack--;
  for(const key of ['dodge','skill','ultimate']){
    if(input[key])b[key]=8;
    else if(!frozen&&b[key])b[key]--;
  }
  if(input.attack||pressed){
    const x=input.aimX||0,z=input.aimZ||0;
    p.attackAim=Math.hypot(x,z)>.15?Math.atan2(x,z):null;
  }
  const dx=input.dodgeX||0,dz=input.dodgeZ||0;
  if(Math.hypot(dx,dz)>.12){
    const angle=Math.atan2(dx,dz);
    if(b.dodge)p.dodgeAim=angle;
    // Touch down launches immediately. Give the thumb six frames to
    // indicate a direction without requiring a second press or late turns.
    else if(p.dodge>.18)p.angle=angle;
  }else if(input.dodge){
    const x=input.x||0,z=input.z||0;
    p.dodgeAim=Math.hypot(x,z)>.12?Math.atan2(x,z):p.angle;
  }
}

export function control(s,input){
  const p=s.player;
  if(p.erosion&&--p.erosionTicks===0)clearErosion(p);
  const x=input.x||0,z=input.z||0,magnitude=Math.hypot(x,z);
  const b=p.buffer;
  bufferActions(p,input);
  const strikeWanted=p.attackHeld||b.attack>0;
  if(input.potion&&p.potions>0&&p.hp<p.maxHp){
    p.potions--;
    heal(s,72+stats(s).potion);
  }
  dec(p,['attack','hit','counter','dodge','invuln','skill','skillCd','dodgeCd','comboWindow','shake','chainWindow','ultimate']);
  // Four contacts, on cast and on action frames 9, 18 and 27. The action
  // timer is saved and frozen by hit-stop, so no extra pulse state is needed.
  if(p.skill&&s.profile.origin)followSkill(s,Math.round((.55-p.skill)/DT),hit,heal);
  if(p.ultimate&&s.profile.origin){
    classFinal(s,Math.round((ULT_DURATION-p.ultimate)/DT),hit,heal,shiftEnemy);
  }else if(p.ultimate&&s.profile.job===6){
    const age=Math.round((ULT_DURATION-p.ultimate)/DT);
    if(age===9||age===18||age===27)ultimatePulse(s,6);
  }
  if(p.link>0)p.link--;
  if(!p.chainWindow)p.chain=0;
  s.suppressed=safeTick(s.suppressed);
  if(p.contact>0){
    // One small, deliberate correction during the first half of wind-up.
    // The same facing drives the step-in, contact and recovery. Ripostes
    // are committed to their attacker and do not auto-turn.
    if(!p.riposte&&!p.aimAdjusted&&input.attack&&Number.isFinite(p.attackAim)&&
       p.contact>activeSwing(s).contact*.5){
      const turn=norm(p.attackAim-(p.launchAim??p.angle));
      if(Math.abs(turn)>.14){
        p.angle=norm(p.angle+Math.max(-Math.PI/5,Math.min(Math.PI/5,turn)));
        p.aimAdjusted=true;
      }
    }
    p.contact=safeTick(p.contact);
    if(!p.contact)strike(s);
  }
  if(b.dodge&&!p.dodgeCd&&p.ultimate<.2){
    b.dodge=0;
    p.departure={x:p.x,z:p.z};
    p.attack=p.contact=p.skill=p.counter=p.ultimate=0;
    p.dodge=.28;
    p.dodgeCd=dodgeCooldown(s.profile);
    p.angle=Number.isFinite(p.dodgeAim)?p.dodgeAim:p.angle;
    emit(s,'dodge',p);
  }
  if(p.dodge&&!(p.counter&&strikeWanted)){
    const d=DT*(10+12*p.dodge/.28);
    advancePlayer(s,d*Math.sin(p.angle),d*Math.cos(p.angle));
    p.moving=true;
    return;
  }
  if(b.ultimate&&ultimateReady(s)&&!p.skill&&p.attack<.21&&!(p.counter&&strikeWanted)){
    const job=s.profile.job;
    b.ultimate=0;
    p.attack=p.contact=p.valor=0;
    p.ultimate=ULT_DURATION;
    if(magnitude>.09)p.angle=Math.atan2(x,z);
    if(s.profile.origin){
      beginUltimate(s);
      classFinal(s,0,hit,heal,shiftEnemy);
    }else{
      p.invuln=Math.max(p.invuln,job===4?2:.30);
      emit(s,'ultimate',p,{job,r:finals[job].r});
      ultimatePulse(s,job);
    }
  }
  if(!p.ultimate&&b.skill&&!(p.counter&&strikeWanted)&&p.energy>=price&&!p.skillCd&&!p.skill&&p.attack<.21){
    b.skill=0;
    p.energy-=price;
    p.attack=p.contact=0;
    p.skill=.55;
    p.skillCd=3.5;
    p.invuln=Math.max(p.invuln,.22);
    burst(s);
  }
  if(!p.ultimate&&strikeWanted&&!p.attack&&p.skill<.18){
    b.attack=0;
    p.riposte=p.counter>0;
    // Test the player's feet before the automatic counter step, not after it.
    if(p.relay&&distance(p,p.relay)>p.relay.r){
      reviewRelay(s,'outside',false);
      delete p.relay;
    }
    p.counter=p.dodge=0;
    p.combo=p.riposte?3:p.comboWindow?p.combo%3+1:1;
    const swing=activeSwing(s);
    pickTarget(s,x,z,swing);
    p.launchAim=p.attackAim??p.angle;
    p.aimAdjusted=false;
    p.comboWindow=swing.duration+.56;
    p.attack=swing.duration;
    p.contact=swing.contact;
    emit(s,'attack',p,{combo:p.combo,riposte:p.riposte,target:p.lock,
      ...(s.profile.origin?{origin:s.profile.origin,duration:swing.duration,contact:swing.contact}:null)});
  }
  p.moving=magnitude>.09;
  if(p.moving){
    const mobility=s.profile.origin===1?.95:s.profile.origin===2?.62:.76;
    const speed=DT*7.5/Math.max(1,magnitude)*(p.ultimate?.38:p.skill?.43:p.attack?mobility:1);
    if(!p.skill&&!p.attack&&!p.ultimate)p.angle=Math.atan2(x,z);
    advancePlayer(s,x*speed,z*speed);
  }
  if(p.contact>0&&Number.isFinite(p.lunge)&&p.lunge>0){
    const d=p.lunge/Math.ceil(p.contact/DT-1e-8);
    p.lunge=Math.max(0,p.lunge-d);
    advancePlayer(s,Math.sin(p.angle)*d,Math.cos(p.angle)*d);
  }
  // Resolve the shoulder of a large creature tangentially. A dash may pass through
  // it but the next standing frame cannot leave the hero hidden inside the model.
  for(const e of s.enemies){
    if(!e.major||e.hp<=0||e.rush)continue;
    const d=distance(e,p),min=e.radius+.40;
    if(d>=min)continue;
    const angle=d>.001?direction(e,p):p.angle;
    const x=e.x+Math.sin(angle)*min,z=e.z+Math.cos(angle)*min;
    if(canEnter(s,x,z)){p.x=x;p.z=z;}
    else{
      const a=direction(e,roomsFor(e)[e.room]);
      advancePlayer(s,e.x+Math.sin(a)*min-p.x,e.z+Math.cos(a)*min-p.z);
    }
  }
}

export function contains(h,p){
  if(h.decoy)return false;
  const d=distance(p,h);
  if(h.kind==='ring')return Math.abs(d-h.r)<margins.ring;
  if(h.kind==='line'){
    const dx=p.x-h.x,dz=p.z-h.z;
    const cs=Math.cos(h.angle),sn=Math.sin(h.angle);
    const forward=dx*sn+dz*cs;
    return forward>=-margins.back&&forward<h.length+margins.front&&Math.abs(dx*cs-dz*sn)<h.r+margins.side;
  }
  return d<h.r+margins.circle;
}

// Kui's lightning leaves one grounded path for the current counter only.
// The ordinary counter clock handles freezes, buffered replies and expiry.
function primeRelay(s,h){
  const p=s.player;
  delete p.relay;
  if(h.source!=='kui'||!s.phase||s.victory)return false;
  if(encounters[s.chapter]){
    const point=p.departure??p;
    p.relay={x:point.x,z:point.z,r:5};
    return true;
  }
  // A ring and a bolt can share the same damage tick. Look only at
  // unprocessed tells; earlier ones have already spent their frame.
  if(!h.lightning){
    const first=s.hazards.indexOf(h);
    h=s.hazards.find((o,i)=>i>first&&o.source==='kui'&&o.lightning&&!safeTick(o.t)&&
      (contains(o,p)||p.departure&&contains(o,p.departure)));
    if(!h)return false;
  }
  // A centred sidestep travels 4.61 m. The opening pool must still
  // catch the end of that dash if the player lets go of the stick.
  // Reflection centres flank the player. Anchor the revealed path to the
  // dodge's start so a correct step into the hollow image can always reply.
  const origin=h.mirror&&p.departure?p.departure:h;
  p.relay={x:origin.x,z:origin.z,r:Math.min(5,h.r+2.1)};
  return true;
}

function returnBolt(s,reach){
  const p=s.player,path=p.relay;
  if(!path)return;
  delete p.relay;
  if(!s.phase||s.victory||p.counterSource!=='kui')return;
  const kui=s.enemies.find(e=>e.id==='kui'&&e.hp>0);
  if(!kui)return;
  if(encounters[s.chapter])breakCast(s,kui,true);
  reviewRelay(s,'sent');
  emit(s,'thunder',kui,{fromX:path.x,fromZ:path.z,relay:true,
    ...(s.chapter===2?{silenced:silenceEchoes(s)}:s.chapter===3?{mirror:true}:null)});
  // Never pay both hits. At close range the normal physical hit carries
  // the accent. At range route one weaker strike through normal kill/XP.
  if(distance(kui,p)<=reach+kui.radius)return 'melee';
  hit(s,kui,42,0,true);
  return 'ranged';
}

export function resolveHazards(s){
  const p=s.player,pending=s.hazards;
  for(const h of pending){
    // Storm damage or a jade counter can kill the source mid-resolution.
    if(pending!==s.hazards&&!s.hazards.includes(h))continue;
    const before=h.t;
    h.t=safeTick(h.t);
    if(before>.45&&h.t<=.45&&encounters[s.chapter])beforeBeat(s,h);
    if(h.t||h.decoy)continue;
    if(encounters[s.chapter])realmImpact(s,h);
    else if(h.lightning){
      emit(s,'thunder',h,{r:h.r,...(h.ripple?{ripple:true,echo:!!h.echo}:h.mirror?{mirror:true}:null)});
    }else emit(s,'surge',h,{kind:h.kind,r:h.r,length:h.length,source:h.source,...(h.echo?{echo:true}:null)});
    // Environmental hazards can be steered onto packs before earning a mark.
    if(h.source==='storm')for(const e of s.enemies){
      if(!e.major&&e.hp>0&&contains(h,e))hit(s,e,54,.4,true);
    }
    // A perfect evasion is earned by leaving a danger zone just before impact,
    // even if a fast dash cleared a narrow bolt several ticks before it landed.
    const escaped=p.dodge>=.13-1e-8&&p.departure&&contains(h,p.departure);
    if(!contains(h,p)&&!escaped)continue;
    if(p.dodge>0){
      if(p.dodge>=.13-1e-8&&!p.counter){
        p.counter=.75;
        p.counterSource=h.source??null;
        p.invuln=Math.max(p.invuln,.24);
        const kit=stats(s);
        gain(p,24+kit.perfect);
        if(s.profile.origin===1&&s.profile.job===4)p.dodgeCd=Math.max(0,p.dodgeCd-.3);
        p.skillCd=Math.max(0,p.skillCd-runeValue(s,4,kit));
        charge(s,6);
        s.hitStop=Math.max(s.hitStop,DT*2);
        const relay=primeRelay(s,h);
        if(relay&&h.mirror&&s.chapter===3)revealShadow(s,s.enemies.find(e=>e.id===h.source),true);
        const cleansed=!!p.erosion;
        if(cleansed)clearErosion(p);
        emit(s,'perfect',p,{source:p.counterSource,...(relay?{relay}:null),...(cleansed?{cleansed}:null)});
        if(s.profile.equipped===3)burst(s,true);
      }
      continue;
    }
    if(p.invuln||p.hp<=0)continue;
    const job=s.profile.job;
    const armor=1-stats(s).guard/100;
    // Use the old count for this blow. The first hit stays unchanged,
    // and simultaneous echoes cannot add stacks through invulnerability.
    const erodes=!s.trial&&!s.challenge&&s.power===2&&s.phase>0&&!s.victory&&h.source==='kui';
    const penalty=erodes?1+(p.erosion||0)*stormRule(s).harm:1;
    const guarded=!s.profile.origin&&(job===1||job===3||job===4);
    const damage=Math.max(1,Math.round(h.damage*armor*(guarded?.82:1)*penalty));
    p.hp=Math.max(0,p.hp-damage);
    if(erodes&&p.hp){
      p.erosion=Math.min(s.depth??1,(p.erosion||0)+1);
      p.erosionTicks=erosionTicks;
    }
    p.hit=.17;
    p.invuln=.45;
    p.shake=.21;
    p.chain=p.chainWindow=0;
    const angle=h.kind==='line'||distance(h,p)<.001?h.angle:direction(h,p);
    emit(s,'hurt',p,{amount:damage,source:h.source,angle:angle??0,...(erodes&&p.hp?{erosion:p.erosion}:null)});
  }
  if(p.erosion&&(s.victory||p.hp<=0))clearErosion(p);
  if(p.relay&&(s.victory||p.hp<=0||!p.counter&&!(p.riposte&&p.contact>0))){
    if(!s.victory&&p.hp>0&&!p.counter)reviewRelay(s,'late',distance(p,p.relay)<=p.relay.r);
    delete p.relay;
  }
  s.hazards=s.hazards.filter(h=>h.t>0);
}

function tell(s,e,kind,r,t,damage,x=e.x,z=e.z,extra={}){
  // Delay both beats equally. Delaying only the ripple would shrink the
  // gap before its answering wave and make Foresight a penalty.
  const duration=t+(s.foresight&&(extra.lightning||s.chapter>=2&&e.major)?.3:0);
  s.hazards.push({source:e.id,id:'h'+s.next++,x,z,kind,r,angle:e.angle,length:0,damage,t:duration,duration,...extra});
  if(e.id!=='storm'&&duration>e.windup)e.windup=e.windupMax=duration;
}

function bolt(s,e,r,t,damage,x,z){
  tell(s,e,'circle',r,t,damage,x,z,{lightning:true});
}

function kuiAttack(s,e,d){
  const p=s.player,phase=s.phase;
  const n=e.moveNo;
  const wet=!s.drained&&phase>=2&&s.power!==0;
  if(s.power===1&&n%4===3){
    s.suppressed=2.1;
    notice(s,'夔引雷 · 雷印暂歇','Kui suppressed your mark');
  }
  if(s.challenge&&n===1){
    // Teach the return window with an isolated, centred bolt before overlapping tells.
    bolt(s,e,2.7,1,19,p.x,p.z);
  }else if(d>13){
    // A dash to the far rim provokes a delayed bolt rather than an empty
    // short-range charge. Its echo leaves the radial route to the boss open.
    bolt(s,e,2.55,.92,19,p.x,p.z);
    if(phase>=2){
      const x=Math.cos(e.angle)*4,z=-Math.sin(e.angle)*4;
      for(const sign of [-1,1])bolt(s,e,2.1,1.28,16,p.x+sign*x,p.z+sign*z);
    }
  }else if(s.power!==0&&n%3===2){
    // Successive shock fronts leave lanes near the centre and behind the last wave.
    for(let i=0;i<(phase>=3?3:2);i++)
      tell(s,e,'ring',3.5+i*2.7,.7+i*.30,19+phase);
  }else if(d<5&&(n%2===0||!p.moving&&n%3===0)){
    tell(s,e,'circle',4.7,.74,21);
    if(phase>=2)bolt(s,e,wet?2.7:1.9,1.22,16,p.x,p.z);
  }else if(d>8||n%3===1){
    tell(s,e,'line',1.4,.76,20,e.x,e.z,{length:16});
    if(phase>=2){
      for(const sign of [-1,1])
        tell(s,e,'line',1,1.08,17,e.x,e.z,{angle:e.angle+sign*.73,length:14});
    }
  }else{
    bolt(s,e,wet?3.4:2.45,.82,20,p.x,p.z);
    if(phase>=3)bolt(s,e,2.7,1.28,19,p.x+(p.x>0?-4.8:4.8),p.z);
  }
  if(wet&&n%2===0){
    // The sluice drains the eastern and western basins. With it closed, twin
    // discharges flank the middle path, leaving space to cross between them.
    for(const side of [-1,1]){
      tell(s,e,'circle',3.1,1.23,14,side*6.3,-38+Math.sin(n)*2.5,{lightning:true,tide:true});
    }
  }
  if(phase>=3){
    const a=random(s)*Math.PI*2;
    const count=phase===4?7:4;
    // The outer storm sweeps in two beats, leaving one wide gap at all times.
    for(let i=1;i<=count;i++){
      const phi=a+i*2*Math.PI/(count+1);
      bolt(s,e,2.15,1.08+(i%2)*.27,17,Math.sin(phi)*11,-38+Math.cos(phi)*11);
    }
  }
  if(phase===4)bolt(s,e,2.1,1.54,23,p.x,p.z);
  e.cooldown=e.windup+(s.power===0?1.82:1.18)-phase*.15-(s.challenge?.28:0);
}

function planAttack(s,e,d){
  const p=s.player;
  e.moveNo++;
  e.angle=direction(e,p);
  if(s.chapter===2)return cavernAttack(s,e,d,tell);
  if(s.chapter===3)return mirrorAttack(s,e,d,tell);
  if(encounters[s.chapter])return planRealm(s,e,d,tell);
  switch(e.kind){
    case 'kui':kuiAttack(s,e,d);return;
    case 'turtle':
      if(e.moveNo%2)tell(s,e,'circle',4.35,.93,15);
      else for(const sign of [-1,0,1])tell(s,e,'line',.95,.82,14,e.x,e.z,{length:11,angle:e.angle+sign*.8});
      break;
    case 'fish':
      if(e.moveNo%2){
        for(const side of [-1,0,1])bolt(s,e,1.88,.86,14,p.x+side*3.7,p.z);
      }else tell(s,e,'ring',3,.83,16);
      break;
    case 'wing':
      if(e.moveNo%2)tell(s,e,'line',1.65,.7,15,e.x,e.z,{length:13});
      else for(let i=0;i<4;i++)bolt(s,e,2.1,.68+i*.18,15,p.x+i*1.9-2.85,p.z+i-1.5);
      break;
    case 'archer':tell(s,e,'line',.68,.86,9,e.x,e.z,{length:12});break;
    case 'brute':
      if(d>2.7)tell(s,e,'line',1.18,.83,13,e.x,e.z,{length:5.4});
      else tell(s,e,'circle',3.1,.86,13);
      break;
    default:
      if(e.elite&&e.moveNo%2===0)tell(s,e,'line',.86,.61,10,e.x,e.z,{length:3.7});
      else tell(s,e,'circle',1.65,.58,e.elite?10:7,p.x,p.z);
      break;
  }
  // The three wardens each gain one signature follow-up below half health.
  if(e.major&&e.hp<=e.maxHp*.5){
    e.phase=2;
    if(e.kind==='turtle')tell(s,e,'ring',5.1,1.32,12);
    if(e.kind==='fish')bolt(s,e,1.95,1.41,12,p.x,p.z-2.1);
    if(e.kind==='wing')tell(s,e,'line',.9,1.24,12,p.x-5,p.z,{angle:Math.PI/2,length:10});
  }
  e.cooldown=e.windup+(e.major?1.0:e.elite?1.30:1.80)+random(s)*.45;
}

function launch(s,e,d){
  const start=s.hazards.length;
  planAttack(s,e,d);
  // Cooldown accounts for the last echo, but the animation must release on
  // the FIRST damaging frame. resolveHazards spends one tick this frame.
  let first=s.hazards[start];
  for(let i=start+1;i<s.hazards.length;i++)if(s.hazards[i].duration<first.duration)first=s.hazards[i];
  // Past the opening room, alternate a measured cast with a quicker reply.
  // Shift the whole sequence together so echo spacing, Foresight and recovery
  // stay intact. Never shorten a tell that was already under 480 ms.
  if(!e.major&&e.room>0&&!s.trial&&!s.hunt){
    const advance=Math.min(e.elite||e.moveNo%2===0?.12:.07,Math.max(0,first.duration-.48));
    for(let i=start;i<s.hazards.length;i++){
      const cast=s.hazards[i];
      cast.duration-=advance;
      cast.t=cast.duration;
    }
    e.cooldown-=advance;
  }
  e.windupMax=first.duration;
  e.windup=safeTick(first.duration);
  const move=first.lightning?'bolt':first.kind==='circle'?'slam':first.kind;
  emit(s,'windup',e,{kind:e.kind,major:e.major,move,phase:e.phase,duration:first.duration,
    ...(encounters[s.chapter]?{[encounters[s.chapter].cue]:true}:null),
    ...(first.ripple?{ripple:true}:first.mirror?{mirror:true}:null)});
}

function hasOpening(s){
  let busy=0;
  for(const h of s.hazards){
    if(!h.source?.startsWith('mob'))continue;
    if(h.duration-h.t<.18||++busy>=3)return false;
  }
  return true;
}

function updateKui(s,e){
  const ratio=e.hp/e.maxHp;
  const phase=s.power===2&&ratio<.15?4:ratio<.30?3:ratio<.65?2:1;
  if(s.phase===phase)return;
  s.phase=e.phase=phase;
  e.cooldown=.6;
  e.windup=0;
  s.hazards.length=0;
  if(s.chapter===2)return cavernPhase(s,e);
  if(s.chapter===3)return mirrorPhase(s,e);
  if(encounters[s.chapter])return enterPhase(s,e);
  if(phase===1)notice(s,'夔 · 雷鸣','Kui · Thunder');
  if(phase===2)notice(s,s.drained?'水闸已开 · 雷池退去':'潮汐逆涌 · 小心积水',s.drained?'Waters drained':'High tide · Beware the pools');
  if(phase===3)notice(s,'神怒 · 提防崩塌','Wrath · Falling stone');
  if(phase===4)notice(s,'还雷 · 天劫','Reckoning · Final storm');
}

// Give each fighter a lane before committing a warning. Stay in local
// forward/right coordinates so crossing the ±PI seam cannot flip flanks.
// Never displace another body: a planted caster must stay on its own tell.
function maneuver(s,e,d,pack,ready){
  const ranged=e.kind==='archer',heavy=e.kind==='brute';
  const ax=Math.sin(e.angle),az=Math.cos(e.angle);
  const stop=ranged?6.5:e.radius+.85;
  const speed=e.speed*DT;
  let forward=Math.min(1,Math.max(0,(d-stop)/speed)),side=0,blocked=false;
  // Callers make room between casts. A stone guard holds the front.
  if(ranged&&d<4.4)forward=-Math.min(.67,(4.4-d)*.66);
  else if(d<e.radius+.46)forward=-.72;
  for(const other of pack){
    if(other===e||other.room!==e.room)continue;
    const x=other.x-e.x,z=other.z-e.z;
    const along=x*ax+z*az,lateral=x*az-z*ax;
    const span=e.radius+other.radius;
    const gap2=x*x+z*z;
    const sign=Math.abs(lateral)<.008?(e.id<other.id?-1:1):lateral>0?-1:1;
    // Separate even on exact overlap. Slow and move around the shoulder
    // of a planted ally instead of shoving it or walking through it.
    if(gap2<(span+.18)**2){
      const gap=Math.sqrt(gap2);
      const pressure=Math.min(1,(span+.18-gap)/.34);
      if(gap<span*.84)blocked=true;
      if(gap>.001){
        forward-=along/gap*pressure;
        side-=lateral/gap*pressure;
      }else side+=sign;
    }
    if(heavy||(!ranged&&d<=stop+.08)||along<.02||along>d-.25||Math.abs(lateral)>span+.34)continue;
    // The caller steps out from behind its escort. Infantry only steer
    // around nearby allies, keeping the back of the player open to escape.
    if(ranged||along<2.45){
      const weight=1-Math.abs(lateral)/(span+.34);
      side+=sign*weight*(ranged?.74:1.23);
      if(!ranged)forward*=1-.58*weight;
    }
  }
  if(ready&&!blocked){launch(s,e,d);return}
  const norm=Math.hypot(forward,side);
  if(norm<.04)return;
  const scale=speed/Math.max(1,norm);
  const dx=(ax*forward+az*side)*scale,dz=(az*forward-ax*side)*scale;
  const x=e.x,z=e.z;
  shiftEnemy(e,dx,dz);
  // Slide along the edge of a causeway if a diagonal step was blocked.
  if(e.x===x&&e.z===z){
    shiftEnemy(e,dx,0);
    if(e.x===x)shiftEnemy(e,0,dz);
  }
  e.moving=e.x!==x||e.z!==z;
}

export function advanceEnemies(s){
  const p=s.player;
  const near=[];
  for(const e of s.enemies){
    if(e.hp>0&&!e.major&&Math.abs(e.x-p.x)<15&&Math.abs(e.z-p.z)<15)near.push(e);
  }
  for(const e of s.enemies){
    e.moving=false;
    if(e.hp<=0){e.death=safeTick(e.death);continue;}
    const d=distance(e,p);
    if(d>=24&&!(s.phase&&e.kind==='kui'))continue;
    const wasWinding=e.windup;
    dec(e,['hit','attack','cooldown','windup','stun']);
    if(e.kind==='kui'){
      if(s.power<0||(!s.phase&&distance(roomsFor(e)[5],p)>12.5))continue;
      const phase=s.phase;
      updateKui(s,e);
      if(phase!==s.phase){e.attack=0;continue}
      if(e.rush){advanceRush(s,e);continue}
    }
    if(wasWinding&&!e.windup){
      e.attack=.4;
      emit(s,'release',e,{kind:e.kind,major:e.major});
    }
    if(e.windup||e.stun||e.attack)continue;
    if(e.kind==='kui'&&encounters[s.chapter]&&s.hazards.some(h=>h.source===e.id))continue;
    const site=roomsFor(e)[e.room];
    if(distance(site,p)>site.r+(e.major?2:4)||s.power>=0&&e.room!==5){
      const home=Math.hypot(e.x-e.homeX,e.z-e.homeZ);
      if(home>.12){
        e.angle=Math.atan2(e.homeX-e.x,e.homeZ-e.z);
        shiftEnemy(e,DT*e.speed*Math.sin(e.angle),DT*e.speed*Math.cos(e.angle));
        e.moving=true;
      }
      continue;
    }
    e.angle=direction(e,p);
    const ready=!e.cooldown&&d<({archer:10,brute:4.6,grunt:2.1,kui:28}[e.kind]??15);
    if(!e.major){
      maneuver(s,e,d,near,ready&&hasOpening(s));
      continue;
    }
    if(ready){
      launch(s,e,d);
      continue;
    }
    const stop=e.radius+.85;
    if(d>stop){
      const step=DT*Math.min(e.speed,(d-stop)/DT);
      shiftEnemy(e,Math.sin(e.angle)*step,Math.cos(e.angle)*step);
      e.moving=true;
    }
  }
  if(s.enemies.some(e=>!e.hp&&!e.death))s.enemies=s.enemies.filter(e=>e.hp||e.death);
  s.storm=safeTick(s.storm);
  if(!s.phase&&!s.storm&&s.power<0&&!s.victory&&!s.seal&&s.room!==2&&s.room!==3){
    s.storm=7.5+random(s)*3.5;
    tell(s,{id:'storm',angle:0},'circle',2.55,1.27,9,p.x,p.z,
      encounters[s.chapter]?{[encounters[s.chapter].cue]:true,beat:1,...(s.chapter===10?{day:!coldCycle(s)}:null)}:
        s.chapter===2?{lightning:true,ripple:true}:s.chapter===3?{lightning:true,mirror:true}:{lightning:true});
  }
}
