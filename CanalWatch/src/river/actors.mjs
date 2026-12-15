import { InstancedMesh3D } from '@egret/engine/world3d';
import { buildModel } from './models.mjs';
import { createEffects } from './effects.mjs';

export function createActors(scene,lighting,district,low) {
  const fx=createEffects(scene,district,low);
  const groups=new Map();
  function groupFor(kind,level,reflected) {
    const key=level?kind+level:kind;
    let group=groups.get(key);
    if(group) return group;
    const g=buildModel(kind,level);
    const actor=new InstancedMesh3D(g,lighting.solid,64,reflected?4:3);
    if(reflected) {
      actor.setColorAt(0,1,1,1,1);
    }
    actor.name='People and traffic · '+key;
    actor.frustumCulled=false;
    scene.addChild(actor);
    const mirror=reflected?new InstancedMesh3D(g,lighting.mirror,64,4):null;
    if(mirror) {
      // The vertex hook does the reflection. Both meshes consume the same
      // transforms and rig heights, so keep just one CPU copy.
      mirror.instanceMatrices=actor.instanceMatrices;
      mirror.instanceColors=actor.instanceColors;
      mirror.castShadow=false;
      mirror.name='Boat reflection · '+key;
      mirror.frustumCulled=false;
      scene.addChild(mirror);
    }
    group={actor,mirror,count:0,dirty:false};
    groups.set(key,group);
    return group;
  }
  function place(kind,x,y,z,angle,size=1,level=0,reflected=false,raised=1) {
    const group=groupFor(kind,level,reflected);
    if(group.count===group.actor.capacity)return;
    const i=group.count++*16, m=group.actor.instanceMatrices;
    const cs=Math.fround(Math.cos(angle)*size),sn=Math.fround(Math.sin(angle)*size);
    // Compare the exact values uploaded to WebGL. Fixed buildings and idle
    // turrets retain their GPU buffers until a transform or population changes.
    if(!group.dirty && m[i]===cs && m[i+2]===sn && m[i+5]===Math.fround(size) &&
       m[i+12]===Math.fround(x) && m[i+13]===Math.fround(y) && m[i+14]===Math.fround(z) &&
       (!reflected || group.actor.instanceColors[i/4+3]===Math.fround(raised)))return;
    group.dirty=true;
    m[i]=cs; m[i+2]=sn; m[i+5]=size; m[i+8]=-sn; m[i+10]=cs;
    m[i+12]=x; m[i+13]=y; m[i+14]=z;
    if(reflected) {
      const c=group.actor.instanceColors,j=i/4;
      c[j+3]=raised;
    }
  }
  function finish() {
    for(const g of groups.values()){
      const {actor,mirror,count}=g;
      if(g.dirty || actor.count!==count) {
        actor.visible=count>0; actor.count=count; actor.instanceVersion++;
        if(mirror){
          mirror.visible=count>0; mirror.count=count; mirror.instanceVersion++;
        }
        g.dirty=false;
      }
      g.count=0;
    }
  }

  // Local traffic follows a bank line, leaving the centre free for the patrol.
  function track(path) {
    const legs=[];
    let length=0;
    for(let i=1;i<path.points.length;i++) {
      const [ax,ay]=path.points[i-1], [bx,by]=path.points[i];
      const size=Math.hypot(bx-ax,by-ay);
      legs.push({ax,ay,bx,by,size,from:length,angle:Math.atan2(by-ay,bx-ax)});
      length+=size;
    }
    return {legs,length};
  }
  const road=track(district.ways.road), water=track(district.ways.water);
  const p={};
  function sample(path,s) {
    const legs=path.legs;
    let i=0;
    while(i+1<legs.length && s>legs[i+1].from)i++;
    const l=legs[i], dx=l.bx-l.ax,dz=l.by-l.ay,f=(s-l.from)/l.size;
    p.x=l.ax+f*dx; p.z=l.ay+f*dz;
    const turn=path===water?29:12;
    p.angle=l.angle;
    const before=s-l.from,after=l.size-before;
    if(i && before<turn)p.angle+=(legs[i-1].angle-l.angle)*.5*(1-before/turn);
    if(i+1<legs.length&&after<turn)p.angle+=(legs[i+1].angle-l.angle)*.5*(1-after/turn);
  }
  const spans=[district.center,...district.gates,{x:960,y:district.ways.water.points.at(-1)[1]}];
  function boat(kind,x,z,angle,height,t,id,blocked,size=1){
    // Lower the rig in advance of narrow spans. The hull keeps its full height.
    let clearance=100;
    for (const span of spans) clearance=Math.min(clearance,Math.hypot(x-span.x,z-span.y));
    const raised=Math.max(.065,Math.min(1,(clearance-39)/23));
    place(kind,x,height+Math.sin(t*2.7+id)*.29,z,angle,size,0,true,raised);
    const w=kind==='flagship'?11:kind==='barge'||kind==='junk'?8:5;
    fx.wake(x,height,z,angle,w*size,3*w*size,id,blocked);
    if(kind!=='skiff') fx.navigation(x,height,z,angle,kind==='merchant'?7:kind==='flagship'?23:17);
    if(kind==='barge') fx.glow(x,height+10,z,19,.13,.72,.58,.52);
  }
  const ferries=[95,456,822];
  const bridgeCos=Math.cos(district.center.angle), bridgeSin=Math.sin(district.center.angle);
  let previousTime=0;
  function crowd(t,world,height) {
    const elapsed=t-previousTime;
    previousTime=t;
    const {center}=district, data=world?.campaign;
    const cs=bridgeCos, sn=bridgeSin;
    for(let i=0;i<9;i++) {
      const dir=i%2===0?1:-1;
      const z=((t*(7+i%3)+i*36)%146-73)*dir;
      const y=26.5*(1-(z/74)**2)+1.25;
      place(i%4,center.x-z*sn+dir*cs*4,y,center.y+z*cs+dir*sn*4,center.angle+dir*Math.PI/2,.9);
    }
    const people=low?28:44;
    for(let i=0;i<people;i++) {
      const dir=i%2===0?1:-1;
      const s=(i*76+t*(8+i%3))%road.length;
      const d=dir===1?s:road.length-s;
      if(data?.floodLeft>0 && d>data.flood[0]-5 && d<data.flood[1]+5)continue;
      sample(road,d);
      const side=dir*(17+i%3);
      place(i%4,p.x-Math.sin(p.angle)*side,.35,p.z+Math.cos(p.angle)*side,p.angle+(dir<0?Math.PI:0),.84);
    }
    for(let i=0;i<ferries.length;i++) {
      let s=ferries[i], stopped=false;
      if(world) for(const gate of world.gates) {
        if(gate.shutLeft>0 && s<=gate.at && s+22>gate.at) stopped=true;
      }
      if(!stopped)s+=elapsed*9;
      if(s>water.length+340)s=-340;
      ferries[i]=s;
      sample(water,s);
      boat('merchant',p.x+Math.sin(p.angle)*21,p.z-Math.cos(p.angle)*21,p.angle,height,t,i,stopped,.86);
    }
    for(const a of district.berths) boat('merchant',a.x,a.z,a.angle,height,t,a.x,true,.81);
  }
  return function update(world,t,angle,height,dt,events,reduced,onGong) {
    fx.begin(t,angle,world,height,dt,events,reduced,onGong);
    crowd(t,world,height);
    if(world) {
      for (const tower of world.towers) if(tower) {
        const {kind,x,y,level}=tower;
        if(kind==='crossbow'||kind==='trebuchet') {
          const bow=kind==='crossbow',a=tower.angle;
          place(bow?'hall':'fort',x,0,y,0,1,level);
          // Share the flash clock so pausing, speeding up and selling the
          // tower also pause, advance and retire the brief movement.
          const at=fx.launchTime(tower);
          const f=at===undefined||reduced?1:((world.time??t)-at)/(bow?.19:.32);
          if(f>0 && f<1) {
            const kick=f*(1-f)*(1-f)*(bow?15:9);
            place(kind,x-Math.cos(a)*kick,bow?0:kick*1.6,y-Math.sin(a)*kick,a,1,level);
          } else place(kind,x,0,y,a,1,level);
        } else {
          // The disc must be legible from both the long and short river views.
          place(kind,x,0,y,kind==='gong'?.2-angle:0,1,level);
        }
        fx.tower(tower);
      }
      for(const r of world.raiders){
        const wet=r.way==='water';
        if(wet) boat(r.kind,r.x,r.y,r.angle,height,t,r.id,!!r.pinned);
        else place(r.kind,r.x,.57+Math.abs(Math.sin(t*8+r.id)),r.y,r.angle,r.kind==='shield'?2.13:1.84);
        if(r.burnLeft>0)fx.blaze(r.x,wet?height+6:12,r.y,r.id);
      }
      if(world.campaign) for(const r of world.campaign.barges)boat('barge',r.x,r.y,r.angle,height,t,r.id,r.blocked);
    }
    fx.finish(); finish();
  };
}
