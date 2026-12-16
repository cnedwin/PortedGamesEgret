import { HALL_AT, PLOT } from '../core/seat-layout.mjs';

// Leave room for the steps and for the widest altar (including the lamps).
const north = HALL_AT.z + 8.85, turnZ = HALL_AT.z + 13.6;
const clamp=(a,lo,hi)=>Math.max(lo,Math.min(hi,a));

// The visual clock never writes to the campaign or consumes its random stream.
// Destinations are on the open lanes between the same plots used for building.
export function watchOf(hour){
  return hour<5.3?'night':hour<7.6?'bells':hour<11.5?'work':hour<13.35?'meal':
    hour<17?'work':hour<19.5?'dusk':'night';
}

const fixed=(x,z,actions,heading=0)=>({at:{x,z},spread:0,actions,heading});
export function assignment(person,slot,watch,job,sites){
  const side=slot%2===0?1:-1;
  const row=Math.max(0,Math.floor((slot-1)/2));
  // A branch seat need not have its leader present. A working disciple
  // must keep the assigned role even if they happen to sort first.
  if(slot===0 && person.rank!==5 && person.job && person.job.kind!=='rest'){
    if(person.job.kind==='patrol')return {at:{x:.67,z:11},actions:['walk'],spread:0,roam:true,patrol:true};
    return job;
  }
  if(slot===0)return fixed(-2.16,-14.3,watch==='bells'?['pray','bow','idle']:watch==='work'?['idle','talk','idle']:['idle']);
  if(person.job?.kind==='seclude')return job;
  const guard=person.job?.kind==='patrol';
  if(guard||watch==='night'&&slot<=2){
    return {at:{x:side*(1.32+row%3*.62),z:11},actions:['walk'],spread:0,roam:true,patrol:true};
  }
  if(watch==='bells'){
    if(slot===1||slot===6)return fixed(side*2.5,slot===1?-5:5,['sweeping','sweeping','idle'],side*.48);
    return fixed(side*(.97+row%2*.79),-9+2.09*row,['bow','pray','idle'],Math.PI);
  }
  if(watch==='meal'&&slot<9){
    const at=sites.mess;
    // Lunch lasts about 25 seconds. Crews on distant cross streets take a
    // break together on their side, instead of changing watch en route.
    if(at&&job.front&&Math.abs(job.at.fx)<.5){
      const inner=Math.abs(at.fx)>.5;
      const doorX=inner?Math.sign(at.x)*2.78:at.x;
      const doorZ=inner?Math.max(north,at.z):at.z+PLOT/2;
      const laneZ=job.at.z+PLOT/2;
      if(Math.abs(job.at.x-doorX)+Math.abs(laneZ-doorZ)>33){
        const bank=Math.sign(job.at.x);
        return fixed(bank*2.18,Math.max(-9.2,laneZ)+slot*1.06,['talk','idle'],-bank*Math.PI/2);
      }
    }
    if(at)return {at,spread:.42,front:true,actions:['talk','idle','talk'],queue:slot,heading:Math.abs(at.fx)>.5?Math.sign(at.x)*Math.PI/2:Math.PI};
    return fixed(side*1.1,6+2.1*row,['talk','idle'], -side*Math.PI/2);
  }
  if(watch==='dusk'){
    if(slot===1)return {at:{x:-1.84,z:13},actions:['walk'],spread:0,roam:true,patrol:true,carry:true};
    if(slot<=5)return fixed(side*1.46,1+row*2.4,['talk','idle'],-side*Math.PI/2);
  }
  if(watch==='night'){
    if(slot%4===0)return fixed(side*2.16,-7+row*1.76,['pray','sit'],Math.PI);
    if(!sites.dorm)return fixed(side*2,13+row*1.46,['sit'],Math.PI);
    return {at:sites.dorm,actions:['sit'],spread:.3,front:true,queue:slot,heading:Math.PI};
  }
  if(person.job?.kind==='rest'||!person.job){
    if(slot<3)return fixed(side*1.28,-5.3,['talk','idle'],-side*Math.PI/2);
    if(slot===3)return fixed(-2.28,9,['sweeping','idle'],.24);
  }
  // Give workers proper places along the same frontage. Picking an
  // independent random point for each could stack a whole drill group.
  if(job.front&&!job.roam)return {...job,queue:job.queue??slot,
    heading:Math.abs(job.at.fx)>.5?Math.sign(job.at.x)*Math.PI/2:Math.PI};
  return job;
}

export function station(plan,step,random){
  const {at}=plan;
  if(plan.patrol)return {x:at.x,z:step%2?27:-9.6};
  const angle=random()*Math.PI*2,range=Math.sqrt(random())*plan.spread;
  const offset=Math.cos(angle)*range;
  if(plan.front){
    // The inner doors face the avenue. The back row is beside the raised
    // terrace: use the apron in front, not the centre of the building.
    const seat=(plan.queue??1)-1, row=Math.floor(seat/8);
    // Fill from the door outwards, so a lone worker faces the actual door.
    const order=seat%2===0?-1:1;
    const across=plan.queue?order*(.54+Math.floor(seat%8/2)*1.08):clamp(offset,-3.55,3.55);
    if(Math.abs(at.fx)>.5){
      const rear=at.z<north;
      const z=(rear?north+3.85:at.z)+across;
      const depth=rear && row>=2?1:row;
      const x=Math.sign(at.x)*(2.78-depth*1.04);
      return {x,z:rear&&row>=2?z+8.64:z};
    }
    // Cross streets have room for a single file. Extend the queue along
    // the street, never put the seventh diner on top of the first.
    // Beyond the first eight, grow towards the avenue if the wall
    // blocks an outward extension. All 22 places fit on the paving.
    const tail=Math.abs(at.x)>24 ? -Math.sign(at.x)*(4.86+(seat-8)*1.08)
      : order*(.54+Math.floor(seat/2)*1.08);
    return {x:at.x+(row?tail:across),z:at.z+PLOT/2};
  }
  const z=clamp(at.z+Math.sin(angle)*range,north,29.5);
  let x=clamp(at.x+offset,-2.65,2.65);
  if(z<turnZ&&Math.abs(x)<1.85)x=x<0?-1.85:1.85;
  return {x,z};
}

// Always come back along the cross street before moving north/south. This
// matters on a reassignment while a disciple is still on the way to work.
export function courtRoute(start,end){
  if(Math.hypot(end.x-start.x,end.z-start.z)<.14)return [end];
  const path=[];
  let {x,z}=start;
  function push(u,v){
    if(Math.hypot(u-x,v-z)>.0001)path.push({x:u,z:v});
    x=u;z=v;
  }
  const outside=Math.abs(end.x)>3.28;
  // Reassignment along the same alley requires no walk back to the avenue.
  if(outside && Math.sign(x)===Math.sign(end.x) && Math.abs(z-end.z)<.15)return [end];
  if(Math.abs(x)>3.28)push(Math.sign(x)*2,z);
  const lane=outside?Math.sign(end.x)*2:end.x;
  // Cross the centreline only on the open side of the sacred object.
  // An actor returning to the same side can stay on that side.
  if(z<turnZ && end.z<turnZ && x*lane>0)push(lane,end.z);
  else {
    if(z<turnZ)push(x,turnZ);
    if(end.z<turnZ)push(lane,turnZ);
    push(lane,end.z);
  }
  if(outside)push(end.x,end.z);
  return path.length?path:[end];
}

export function walk(actor,actors,dt){
  const target=actor.path[actor.leg];
  const dx=target.x-actor.x,dz=target.z-actor.z,gap=Math.hypot(dx,dz);
  if(gap<.0001){
    if(actor.leg+1<actor.path.length){actor.leg++;return true;}
    return false;
  }
  const ux=dx/gap,uz=dz/gap;
  let shift=0,speed=1;
  // Steer to one's own right when two walkers meet; never push a stationary
  // person off their mark or steer a worker out of a narrow cross street.
  if(Math.abs(actor.x)<3&&Math.abs(target.x)<=3&&actor.z>turnZ+.5&&gap>.62){
    for(const other of actors.values()){
      if(actor===other)continue;
      const x=other.x-actor.x,z=other.z-actor.z;
      const ahead=ux*x+uz*z,side=x*uz-z*ux;
      if(ahead<=0||ahead>2.18||Math.abs(side)>1.02)continue;
      shift+=(side>.03?-1:1)*(1.09-Math.abs(side))*(2.21-ahead)*1.36;
      speed=Math.min(speed,.65+ahead*.24);
    }
  }
  const run=actor.routine.actions[0]==='run';
  const length=Math.min(gap,dt*(run?5:1.7)*speed);
  shift=Math.max(-1,Math.min(shift,1));
  const turn=Math.atan2(ux+uz*shift,uz-ux*shift);
  const delta=turn-actor.heading;
  actor.heading+=Math.atan2(Math.sin(delta),Math.cos(delta))*Math.min(1,dt*12);
  const scale=length/Math.sqrt(1+shift*shift);
  const next=actor.x+scale*(ux+uz*shift);
  actor.x=Math.abs(target.x)<=3&&Math.abs(actor.x)<=3 ? Math.max(-3,Math.min(3,next)):next;
  actor.z+=scale*(uz-ux*shift);
  const action=run?'run':actor.routine.carry?'carry':'walk';
  if(actor.figure.action!==action)actor.figure.play(action);
  return true;
}
