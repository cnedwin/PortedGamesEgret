// One skinned draw per creature, sharing the geometry for each species.
// All game logic lives in sim. Motion here can be reset from a snapshot.
import {
  Object3D, Mesh3D, InstancedMesh3D, createGeometry3D, createUnlitMaterial3D, disposeSubtree3D
} from '@egret/engine/world3d';
import {species} from './creature-library.mjs';
import {creatureSkin} from './actors/creatures.mjs';
import {collection,collectibles} from './actors/collection.mjs';
import {groundRig} from './actors/projection.mjs';
import {bigSwing, swings} from './sim/combat.mjs';

const PI=Math.PI,TAU=2*PI,clamp=t=>Math.max(0,Math.min(1,t));
const ribbons=[0xffd395,0x8ce5ff,0xff9447,0x83ffe0,0xd3a6ff,0xff4649,0xffefaf];
const shadowScale={grunt:.795,archer:.734,brute:1.063,fish:1.49,wing:1.58,kui:2.409,turtle:1.677};
function footWash(){
  const positions=[],colors=[],indices=[];
  for(let j=0;j<4;j++)for(let k=0;k<20;k++){
    const a=k*TAU/20, r=[.001,.363,.675,1][j];
    positions.push(r*Math.sin(a),0,r*Math.cos(a)*.811);
    colors.push(.001,.002,.005,[.89,.63,.29,0][j]);
    const p=j*20+k,n=j*20+(k+1)%20;
    if(j)indices.push(p-20,p,n,n,n-20,p-20);
  }
  return createGeometry3D({positions,colors,indices});
}

// The width, direction and time of the flare follow the current swing.
// Three light ribbons and a pair of sparks that fan out from the wrist.
// Leave open air behind the fist so a riposte cannot hide a danger ring.
function sweep(full) {
  const positions=[],colors=[],indices=[];
  for(let strand=0;strand<5;strand++)for(let i=0;i<=52;i++){
    const f=i/52, flare=strand>2;
    const a=flare?(.38*(strand-3)-.39+f*.56):
      full?strand===0?(f-.5)*3.14:strand===1?f*1.39-2.18:f*1.47+.46:
      (f-.5)*2.24-.21*strand;
    const taper=Math.sin(f*PI)**.535;
    const end=positions.length/3;
    for(let j=0;j<5;j++){
      const radius=flare?.177+.791*f:1-.109*strand+[0,-.015,-.035,-.078,-.31][j]*taper/(1+1.7*strand);
      const angle=flare?a+[-.082,-.009,0,.018,.149][j]*taper:a;
      const y=flare?.52*(1-f)+.146*Math.sin(f*TAU+strand):.117*strand-.165*Math.sin(a*2)+.185*(j/4);
      positions.push(Math.sin(angle)*radius,y,Math.cos(angle)*radius);
      colors.push(1.65,j===1?1.92:j===3?.39:.75,j===1?1.41:.251,
        taper*[0,.93,.81,.53,0][j]/(flare?1.95:strand+1));
      const k=end+j;
      if(j&&i)indices.push(k-6,k-1,k,k-6,k,k-5);
    }
  }
  return createGeometry3D({positions,colors,indices});
}

function slash(group){
  const material=createUnlitMaterial3D({vertexColors:true,side:'double',blending:'additive',
    alphaMode:'blend',depthWrite:false,fog:false});
  const narrow=group.addChild(new Mesh3D(sweep(false),material));
  const broad=group.addChild(new Mesh3D(sweep(true),material));
  narrow.pickable=broad.pickable=false;
  return (s,title)=>{
    narrow.visible=broad.visible=false;
    const p=s.player;
    // The other origins already emit arrows, chained arcs and spirits at
    // their own contact ticks. A second Wu Zu arc implies melee range.
    if(title||!p.attack||p.hp<=0||s.profile?.origin)return;
    const i=p.combo||1;
    const strike=p.riposte?bigSwing:swings[i];
    const t=strike.duration-p.attack;
    const impact=strike.contact;
    const age=(t-impact)/impact;
    if(age<-.53||t-impact>.131)return;
    const radius=strike.reach*(.692+.224*clamp(age+1.05));
    const swarm=i===3?broad:narrow;
    const sign=i===2?-1:1;
    swarm.visible=true;
    swarm.setScale(radius*sign,1,radius);
    swarm.setRotation(.025,p.angle+Math.tanh(age)*(i===3?1.76:1.19)*sign,.104*sign);
    swarm.setPosition(p.x,.76+.157*sign*clamp(age+.49),p.z);
    material.setColor(s.seal||p.riposte?0x88ffff:ribbons[s.profile?.job]??ribbons[0]);
    const lift=clamp((age+.53)*2);
    material.opacity=(i===3?.65:.72)*lift*lift*clamp(1-(t-impact)*7.62);
  };
}

export function createActors(scene,{low=false}={}) {
  const group=scene.addChild(new Object3D());
  group.name='Mountain and sea spirits';
  const skins=new Map(), pool=new Map(), active=new Map();
  // Screen-cull the actors once, then stream all their contacts in one
  // transparent draw. Shoe-sized marks follow the bones under a moving heel.
  const ink=createUnlitMaterial3D({side:'double',vertexColors:true,alphaMode:'blend',depthWrite:false});
  const shadows=group.addChild(new InstancedMesh3D(footWash(),ink,96,4));
  shadows.name='Foot contacts';
  shadows.count=0;
  shadows.frustumCulled=shadows.pickable=shadows.castShadow=false;
  const position=[0,0,0],orientation=[0,0,0,1],extent=[1,1,1];
  function mark(x,y,z,angle,sx,sz,alpha=1){
    if(shadows.count>=shadows.capacity||sx<=0||sz<=0)return;
    const i=shadows.count++;
    position[0]=x;position[1]=y;position[2]=z;
    orientation[1]=Math.sin(angle*.5);orientation[3]=Math.cos(angle*.5);
    extent[0]=sx;extent[2]=sz;
    shadows.setTransformAt(i,position,orientation,extent);
    shadows.setColorAt(i,1,1,1,alpha);
  }
  const trail=slash(group);
  const boots=[new Float32Array(3),new Float32Array(3)];
  function ground(s,title){
    if(!external)return;
    const p=s.player,x=title?0:p.x,z=title?56:p.z;
    mark(x,.064,z,0,.68,.63);
    if(low&&title)mark(x-.32,.057,z+.53,-.51,.52,1.17,.54);
    if(!title)castHero?.(mark,poseState.coast,p.hp<=0?.32:1);
    if(!external.boots)return;
    external.boots(...boots);
    const angle=title?-.149:p.angle;
    for(const point of boots){
      const k=clamp(1.4-3.9*point[1]);
      mark(point[0]+Math.sin(angle)*.056,.069,point[2]+Math.cos(angle)*.056,angle,.174*k,.327*k,k);
    }
  }
  let external=null,closed=false,castHero;
  function create(kind) {
    const a=skins.get(kind).create();
    if(!a.root.parent)group.addChild(a.root);
    a.kind=kind;
    return a;
  }
  function release(id,a){
    active.delete(id);
    a.root.visible=false;
    pool.get(a.kind).push(a);
  }
  function retire(kind){
    for(const [id,a] of active)if(a.kind===kind)release(id,a);
    for(const a of pool.get(kind)??[]){
      a.root.removeFromParent();
      a.dispose();
    }
    pool.delete(kind);
    skins.get(kind)?.asset.dispose();
    skins.delete(kind);
  }
  function setCreature(kind,asset){
    if(closed){asset?.dispose();return;}
    const variant=collection[kind];
    if(!species.includes(kind)&&!variant){
      asset?.dispose();
      throw new Error('Unknown creature '+kind);
    }
    // Keep the unique skin pool distinct from the shared species pool.
    const slot=variant?'@'+kind:kind;
    if(skins.get(slot)?.asset===asset)return;
    let skin;
    if(asset){
      try{skin=creatureSkin(variant?.kind??kind,asset,low,variant);}
      catch(error){asset.dispose();throw error;}
    }
    retire(slot);
    if(skin)skins.set(slot,skin);
  }
  function place(p,dt,s) {
    const kind=p.kind;
    const id=s.variants?.[kind];
    const form=id?'@'+id:kind;
    if(!skins.has(form))return;
    let a=active.get(p.id);
    if(a&&a.kind!==form){release(p.id,a);a=null;}
    if(!a){
      if(!pool.has(form))pool.set(form,[]);
      a=pool.get(form).pop()??create(form);
      active.set(p.id,a);
      a.root.visible=true;
      a.x=p.x;a.z=p.z;a.impact=null;
      a.travel??={};
      a.travel.ahead=1;a.travel.across=0;
      a.heading=p.angle||0;
      a.walk=a.stride=0;
      a.reset?.(p);
    }
    a.seen=true;
    const impact=clamp((p.hit||0)/.17);
    const charge=p.windup?clamp(1-p.windup/p.windupMax):0;
    const attack=p.attack?clamp(p.attack/.4):0;
    const size=p.elite?1.11:1;
    const alive=p.hp>0?1:clamp((p.death||0)/.5);
    const aerial=kind==='wing'||form==='fish';
    const shadow=shadowScale[kind]*size*alive*(aerial?.86:1);
    const {x,z}=p;
    const length=form==='fish'?1.53:kind==='turtle'?1.36:kind==='wing'?.73:1;
    const heading=p.angle||0;
    const diff=heading-a.heading;
    a.heading+=Math.atan2(Math.sin(diff),Math.cos(diff))*(attack||charge?1:1-Math.exp(-28*dt));
    // Split displacement along the fighter's facing. A sidestepping
    // soldier or retreating caller still watches the player's hands.
    if(dt>0){
      const dx=x-a.x,dz=z-a.z,travel=p.moving?Math.hypot(dx,dz):0;
      const speed=travel>0&&p.speed>0?clamp(travel/(p.speed*dt)):0;
      const factor=1-Math.exp(-17*dt);
      a.stride+=(Math.sqrt(speed)-a.stride)*factor;
      if(speed>0){
        const sx=Math.sin(a.heading),sz=Math.cos(a.heading);
        const dir=a.travel;
        dir.ahead+=((dx*sx+dz*sz)/travel-dir.ahead)*factor;
        dir.across+=((dx*sz-dz*sx)/travel-dir.across)*factor;
        a.walk+=a.cadence*dt*Math.sqrt(speed);
      }
    }
    a.x=x;a.z=z;
    a.root.setPosition(x,0,z);
    a.root.setRotation(0,a.heading,0);
    const death=1-alive;
    a.root.setScale(size*Math.max(.001,1-death**2));
    if(form==='@manman'){
      const distance=s.drained||s.power===0||p.stun>0?2.05:.64;
      for(let d=-distance;d<=distance;d+=2*distance)
        mark(x+d*Math.cos(a.heading),.069,z-d*Math.sin(a.heading),a.heading,shadow*.78,shadow*.88,.72);
    }else{
      mark(x,.068,z,a.heading,shadow*(kind==='wing'?1.46:form==='fish'?.76:1),shadow*length);
      if(form==='@gudiao'||form==='@bifang')mark(x,.069,z,a.heading,shadow*1.89,shadow*.66,.51-.19*charge);
      else if(kind==='kui')mark(x,.069,z,a.heading,.32*shadow,.39*shadow,.9-.37*charge);
    }
    if(!impact)a.impact=null;
    else if(contacts.has(p.id))a.impact=contacts.get(p.id);
    a.pose(p,s,a.walk,a.stride,impact,death,a.impact,a.heading,a.travel);
    if(low&&p.major&&alive>0){
      a.cast??=groundRig(a.root);
      a.cast(mark,s.coast,alive*alive*(s.hazards.length?.69:1));
    }
    if(a.sight&&s.eye&&p.hp>0&&s.hero?.hp>0&&
       Math.abs(x-s.hero.x)<3.5&&z>s.hero.z-2&&z<s.hero.z+7){
      external?.trace?.(a.sight,s.eye,s.hero,cover);
    }
  }
  const contacts=new Map();
  let hurt;
  function emit(e){
    if(!closed&&e.type==='hit')contacts.set(e.id,e);
    if(!closed&&e.type==='hurt')hurt=e.angle;
  }
  const cover={feet:0,body:0,head:0,alpha:0};
  const poseState={time:0,hazards:[],hero:null,eye:null};
  let lastTime,lastState;
  function update(s,dt,{title=false,inView,eye}={}){
    if(closed)return;
    shadows.count=0;
    cover.feet=cover.body=cover.head=cover.alpha=0;
    poseState.eye=eye?.position;
    // The library alone retires a realm's assets. A prefetched skin may
    // already belong to the new realm when the first frame is drawn.
    poseState.chapter=s.trial&&!s.hunt?1:s.chapter;
    poseState.coast=(poseState.chapter??1)===1;
    poseState.variants=collectibles(s);
    poseState.drained=s.drained;
    poseState.power=s.power;
    if(s!==lastState)for(const [id,a] of active)release(id,a);
    for(const a of active.values())a.seen=false;
    // The stop counter advances the simulation tick for input buffering,
    // but planted boots, heads and attack echoes all share the action clock.
    const time=s.actionTick==null?s.time:s.actionTick/60;
    const elapsed=time-lastTime;
    const step=s===lastState&&elapsed>=0?Math.min(elapsed,.15):dt;
    lastTime=time;lastState=s;
    poseState.time=time;poseState.hazards=s.hazards;poseState.hero=external?s.player:null;
    if(external)external.update(s.player,title?dt:step,{title,profile:s.profile,hurt});
    hurt=undefined;
    ground(s,title);
    trail(s,title);
    if(!title)for(const e of s.enemies){
      if((e.hp<=0&&!e.death)||Math.abs(e.x-s.player.x)>32||Math.abs(e.z-s.player.z)>21)continue;
      if(inView&&!inView(e.x,e.z,e.kind==='kui'&&s.chapter>=4?6:e.major?4.5:1.8))continue;
      place(e,step,poseState);
    }
    for(const [id,a] of active)if(!a.seen)release(id,a);
    external?.reveal?.(cover);
    contacts.clear();
  }
  function setHero(model,keep=false) {
    if(model===external)return;
    if(keep)external?.setVisible?.(false);
    else external?.dispose?.();
    if(closed){model?.dispose?.();return;}
    external=model;
    castHero=low&&model?.root?groundRig(model.root,true):null;
    external?.setVisible?.(true);
  }
  function dispose(){
    if(closed)return;
    closed=true;
    external?.dispose?.();
    external=null;castHero=null;
    contacts.clear();
    for(const kind of species)retire(kind);
    for(const kind of pool.keys())retire(kind);
    for(const kind of skins.keys())retire(kind);
    disposeSubtree3D(group);
  }
  return {update,emit,setHero,setCreature,dispose,get cover(){return cover.alpha}};
}
