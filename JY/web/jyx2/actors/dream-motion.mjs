import { weaponDesign } from './dream-weapons.mjs';
import { AnimationClip3D, quatFromEuler, quatMultiply } from '@egret/engine/world3d';
import { clamp, mix, side, sides, smooth, turn } from './dream-loom.mjs';

const rad = Math.PI/180;
const rot = (x=0,y=0,z=0) => quatFromEuler([],x*rad,y*rad,z*rad);
const mul = (a,b) => quatMultiply([],a,b);
const ease = (t,a,b) => smooth((t-a)/(b-a));
const swell = (t,a,b,c) => ease(t,a,b)*(1-ease(t,b,c));
const half = n=>Math.acos(Math.max(-1,Math.min(1,n)));
const special = new Map([
  [5,['attack-58',52/30]], [9,['attack-92',.48]], [13,['attack-92',68/30]],
  [26,['attack-13',50/30]], [46,['attack-27',70/30]], [54,['attack-54',40/30]],
]);

export function keyframes(name,seconds,times,sample) {
  const poses=times.map(sample), tracks=[];
  for (const targetName of Object.keys(poses[0])) {
    const [name,path='quaternion']=targetName.split('.');
    const values=[];
    for (const pose of poses) values.push(...pose[targetName]);
    tracks.push({targetName:name,path,times:times.map(t=>t*seconds),values});
  }
  return new AnimationClip3D(name,tracks,seconds);
}
export function rig(g,r) {
  const {joint}=g;
  joint('Hips',null,0,90,0);
  joint('Spine','Hips',0,100,0);
  joint('Chest','Spine',0,118,0);
  joint('Neck','Chest',0,140,0);
  joint('Head','Neck',0,147,1);
  joint('Gaze','Head',0,155.55,9);
  joint('Queue','Head',0,r.hair==='plume'?170:154,-9);
  joint('Train','Chest',0,135,-11);
  joint('Pendant','Hips',9,93,14);
  for (const s of sides) {
    const d=side(s), x=19.7*r.width*s, leg=9.35*r.width*s;
    joint(d+'Shoulder','Chest',s*8,136,0);
    joint(d+'Arm',d+'Shoulder',x,133,0);
    joint(d+'ForeArm',d+'Arm',x,108,0);
    joint(d+'Hand',d+'ForeArm',x,82,0);
    joint(d+'Fingers',d+'Hand',x,73.5,0);
    joint(d+'UpLeg','Hips',leg,90,0);
    joint(d+'Leg',d+'UpLeg',leg,49,0);
    joint(d+'Foot',d+'Leg',leg,9,0);
    joint(d+'Skirt','Hips',s*10,90,-7);
  }
}

// Solve the chain in a plane through the planted ankle. Removing the combined
// shin rotation at the ankle keeps the sole flat even during a deep transfer.
function legPose(pose,d,dx,dy,dz,toe,yaw) {
  const down=Math.hypot(dx,dy), reach=Math.min(81,Math.hypot(down,dz));
  const roll=Math.atan2(dx,dy);
  const a=-Math.atan2(dz,down)-half((reach*reach+81)/(82*reach));
  const b=half((reach*reach-3281)/3280);
  pose[d+'UpLeg']=mul(quatFromEuler([],0,0,roll),quatFromEuler([],a,0,0));
  pose[d+'Leg']=quatFromEuler([],b,0,0);
  pose[d+'Foot']=mul(quatFromEuler([],-a-b,0,0),mul(quatFromEuler([],0,0,-roll),rot(toe,yaw)));
  return a/rad;
}

// Motions are sampled once into ordinary World3D clips. Angles below are
// degrees. Positive X pitches a standing torso forward, a hanging arm back.
function poseAt(r,scale,name,t) {
  const p={}, style=r.stance, advanced=name.startsWith('attack-');
  const attack=advanced || name==='attack', walk=name==='walk', guard=name==='guard';
  const hurt=name==='injured', seat=hurt || name==='sit', wake=name==='wake';
  const inspect=name==='inspect', look=name==='look';
  const cycle=t*turn, beat=Math.sin(cycle), breath=Math.sin(cycle+r.phase*turn);
  const gesture=name==='idle'?swell(t,.06,.47+.16*r.phase,.98):0;
  const still=style==='still', soft=style==='circle', hard=style==='force', swift=style==='rush';
  const fine=style==='needle', claw=style==='claw', cut=style==='sweep' || style==='draw';
  const weapon=weaponDesign(r), lead=r.id===58?1:-1, twist=-lead;
  const stride=walk?Math.cos(cycle):0, swing=walk?Math.sin(cycle):0;
  const coil=attack?swell(t,0,.23,.445):0, cast=attack?swell(t,.215,.46,.84):0;
  const strike=attack?swell(t,.28,.46,.77):0, catchUp=attack?swell(t,.46,.61,.98):0;
  const special=advanced?swell(t,.04,.27,.55):0;
  const impact=name==='hit'?swell(t,0,.205,.81):0, rebound=name==='hit'?swell(t,.28,.63,1):0;
  const evade=name==='dodge'?swell(t,0,.44,1):0, fall=name==='defeat'?ease(t,.14,.9):0;
  const brace=guard?1:0, sitting=seat?1:wake?1-ease(t,.34,.93):0;
  const supine=wake?1-ease(t,.01,.52):0;
  const inspectHands=inspect?swell(t,0,.42,1):0, turnHead=look?swell(t,0,.43,1):0;
  const rest=seat || walk ? 0:1, weight=walk?2.52*swing:1.36*r.bias+.38*breath;
  const hipsX=weight+twist*(-3.4*coil+4*cast+18*evade)+fall*3;
  const hipsZ=-sitting*17-6*coil+14*cast+3*strike-6*impact-9*evade-5*brace-4*fall;
  let hipsY=89.1+.22*breath-(walk?2.06+3.1*stride*stride:0)-2*rest*(claw||hard?1:0)
    -7.4*coil-10.7*cast-4.7*impact-14*evade-9.6*brace;
  hipsY=mix(mix(hipsY,49.4-supine*25.6,sitting),42,fall);
  const bend=(r.old?4:1.8)+breath*.88+3*(walk?1:0)+6*coil+12*cast-23*impact+
    8*rebound-11*evade+9*brace+7*sitting+25*(hurt?1:0)+57*fall-94*supine+5*inspectHands;
  const yaw=twist*(rest*(still?2:6)+2.13*breath-7*stride-(cut?46:32)*coil+
    (cut?34:24)*strike+9*catchUp-22*impact+26*evade-17*brace+12*turnHead-20*special*(1-strike));
  const lean=.86*r.bias+1.3*swing+twist*(5*coil-4*cast-18*evade+9*impact)+10*fall+7*(hurt?1:0);
  p.Spine=rot(.46*bend,.41*yaw,.47*lean);
  p.Chest=rot(.54*bend,.59*yaw,.53*lean);
  const glance=(still?3.7:7)*Math.sin(cycle+r.phase*turn+.53)+(r.bias*4.1);
  const gaze=glance-.73*yaw+32*turnHead-13*inspectHands+6*impact+gesture*(r.id===0?11:9*r.bias);
  const nod=-bend*.56+2.17*beat+1.1*breath+23*inspectHands-16*impact+42*fall+23*(hurt?1:0);
  p.Neck=rot(nod*.33,gaze*.34,-.28*lean);
  p.Head=rot(nod*.67,gaze*.66,-.39*lean+r.bias*2.4);
  const blink=name==='idle'?swell(t,.69,.705,.728):0;
  p['Gaze.scale']=[1,1-.93*Math.max(blink,impact,fall,clamp(1.6*supine-.71)),1];
  const lag=attack?(-14*swell(t,.18,.39,.57)+21*catchUp):walk?6*Math.sin(cycle-.83):2.6*Math.sin(cycle-.59);
  p.Queue=rot(6+lag+10*evade+12*impact-8*fall,-.37*yaw,2.5*breath-.42*lean-7*swing);
  p.Train=rot(3+lag+9*cast+5*sitting,-.32*yaw,2*beat-6*swing);
  p.Pendant=rot(-6-3*beat-12*Math.abs(stride)-lag*.38-18*cast-42*sitting-26*fall,4*swing,4*breath+8*evade);
  const goals=[];
  for (const s of sides) {
    const front=s!==lead, f=front?1:-1;
    const pass=walk?Math.max(0,-s*swing):0;
    const step=attack?swell(t,.13,.42,.98):0;
    let x=s*(1.6+(hard?2:0)+3*brace+4*step+3*evade)-hipsX;
    let z=walk?23*s*stride:f*(4.16+brace*9)+(front?24*step:-4*step);
    let y=9+pass*(12+1*s*stride)+(front?6*swell(t,.12,.26,.4)*(attack?1:0):0);
    if (seat || wake) {
      x=mix(x,s*(r.fine?1:4),sitting);
      z=mix(z,hipsZ+39+supine*28,sitting);
    }
    x=mix(x,s*3,fall);
    z=mix(z,-16+2*f,fall);
    y=mix(y,19.8,fall)+2.33*Math.sin(fall*Math.PI);
    hipsY=Math.min(hipsY,y+Math.sqrt(Math.max(0,81**2-x*x-(z-hipsZ)**2))-.04);
    goals.push({s,x,y,z});
  }
  p['Hips.position']=[hipsX*scale,hipsY*scale,hipsZ*scale];
  for (const {s,x,y,z} of goals) {
    const d=side(s), active=s===lead;
    const toe=walk?Math.max(0,-s*swing)*(11-17*s*stride):fall*64;
    const thigh=legPose(p,d,x,hipsY-y,z-hipsZ,toe,s*(7+4*brace+5*coil));
    p[d+'Skirt']=rot(mix(6+lag*.46+Math.max(0,thigh)*.72+5*s*stride+7*cast,14,sitting)+16*fall,
      -yaw*.17,s*(1+2*beat+5*evade+4*strike));
    // Gather excess cloth above the floor, with the back pooling more than
    // the split panels in front. Reduce the sweep under a seated figure.
    p[d+'Skirt.scale']=[1-.11*sitting,clamp((hipsY-7-9*fall)/84),1-.34*sitting];

    // The clavicle initiates the reach. The free arm counterbalances the turn.
    const lift=r.cut==='cloud'||r.cut==='lotus'?3:0;
    const intent=active?1:0;
    let upper=4+1.5*s*breath+23*s*stride;
    let fore=-20-3*s*breath-11*r.phase-6*Math.abs(stride);
    let out=11+lift+2.2*s*beat, inward=-8-lift, swivel=-s*8, wrist=4;
    let curl=hard?57:claw?38:fine?9:25;
    if (rest && !wake) {
      const ready=(active?claw||soft||fine:still||cut||hard||swift)?1:0;
      upper-=ready*(swift?6:12);
      fore-=ready*(fine?58:swift?20:33);
      swivel-=s*ready*(swift?11:19);
      out+=ready*6;
      inward-=ready*8;
    }
    if (seat || wake) {
      upper=mix(upper,-18+supine*21,sitting);
      fore=mix(fore,-53+supine*41,sitting);
      swivel=mix(swivel,-s*17,sitting);
      out=mix(out,4+18*supine,sitting);
      inward=mix(inward,-13,sitting);
      if (hurt && active) { fore-=39; swivel-=s*22; }
    }
    // Short character accents return to the neutral stance at the loop seam.
    // A scholar raises a sleeve, a monk salutes, and the two hands of a
    // cloud-style practitioner orbit in opposite directions.
    if (gesture) {
      const salute=r.cut==='monk' && active;
      const brush=(r.detail==='herb'||fine||r.id===56) && active;
      if (salute || brush) {
        upper=mix(upper,-26,gesture);
        fore=mix(fore,salute?-118:-93,gesture);
        swivel=mix(swivel,-s*(salute?31:23),gesture);
        inward=mix(inward,-22,gesture);
        wrist-=gesture*(salute?21:9);
        curl=mix(curl,6,gesture);
      } else if (soft) {
        upper-=gesture*(active?14:28);
        fore-=gesture*(active?18:43);
        out+=gesture*(active?8:19);
        swivel+=s*gesture*(active?18:-24);
        wrist+=gesture*s*18;
      } else if (hard || claw) {
        fore-=gesture*(active?37:9);
        out+=gesture*(claw?16:6);
        swivel-=s*gesture*(active?14:-6);
        curl+=gesture*(claw?28:18);
      } else if (swift || r.id===35) {
        fore-=gesture*(active?7:24);
        swivel+=gesture*s*(active?4:-12);
        upper+=gesture*(active?9:-4);
      } else if (cut && !active) {
        out+=gesture*9;
        fore-=gesture*22;
        swivel-=gesture*9*s;
      }
    }
    const ready=brace+inspectHands;
    upper-=ready*(active?37:29);
    fore-=ready*(active?51:64);
    out+=ready*(active?7:1);
    inward-=ready*(active?18:12);
    swivel-=s*(brace*13+inspectHands*4);
    wrist-=19*inspectHands;
    if (attack) {
      const both=advanced && (hard || soft || r.id===9);
      if (active || both) {
        upper=mix(upper,cut?-47:soft?-56:23,coil);
        out=mix(out,cut?63:soft?46:29,coil);
        fore=mix(fore,cut?-74:-87,coil);
        swivel+=s*(28*coil+39*special*(1-strike));
        upper=mix(upper,-96-(hard?3:0),strike);
        fore=mix(fore,-6,strike);
        out=mix(out,7,strike);
        inward=mix(inward,-6,strike);
        swivel=mix(swivel,-yaw+s*(active ? -5 : 7),strike);
        wrist+=strike*(cut?53:claw?-19:-24);
        curl=mix(curl,hard?74:cut?56:claw?45:3,strike);
        out+=catchUp*15;
        upper-=catchUp*14;
      } else {
        upper-=52*coil-19*cast;
        fore-=34*coil+33*cast;
        out+=13*coil+(soft?59:22)*cast;
        swivel+=s*(13*coil-12*cast);
      }
    }
    upper+=impact*24-evade*(active?54:-23)-fall*18;
    fore+=impact*8-evade*25+fall*8;
    out+=impact*31+evade*(active?6:38)+fall*6;
    const reach=(active?1:.37)*cast;
    if (weapon && active) {
      curl=75;
      swivel+=s*29*fall;
      out+=12*fall;
      // A draw extends in line with the forearm. A curved sabre continues
      // across the opponent after contact. Keep the joint against the grip.
      wrist=7+47*strike-26*coil+13*brace-68*fall-18*sitting-(walk?10:0);
      if (weapon.curve) swivel+=s*(8*coil-34*catchUp);
    }
    p[d+'Shoulder']=rot(-3*reach,-s*(9*reach+4*brace),s*(2*breath+7*reach+5*impact));
    p[d+'Arm']=mul(rot(0,swivel,s*out),rot(upper));
    p[d+'ForeArm']=rot(fore,0,s*inward);
    p[d+'Hand']=rot(wrist,-s*(6+10*inspectHands),s*(3+2*beat-7*brace+intent*strike*8));
    p[d+'Fingers']=rot(-4,0,-s*(curl+2*beat));
  }
  return p;
}

export function motions(g,r) {
  const clips=[['idle',3.32+.72*r.phase],['walk',.7],['hit',1],['attack',.48],
    ['guard',1.67],['dodge',.57],['defeat',1.21],['sit',r.id===53?1:r.id==='guest'||r.id===19?2.5:2.2]];
  if (special.has(r.id)) clips.push(special.get(r.id));
  if (r.id===3) clips.push(['injured',2.2]);
  if (r.id===0) clips.push(['wake',1],['inspect',1],['look',1]);
  return clips.map(([name,seconds])=>{
    const steps=name==='walk'?32:name==='wake'||name==='defeat'?24:16;
    const keys=Array.from({length:steps+1},(_,i)=>i/steps);
    if (name==='idle') keys.push(.69,.705,.728);
    if (name.startsWith('attack')) keys.push(.23,.36,.42,.46,.51,.61);
    keys.sort((a,b)=>a-b);
    return keyframes(name,seconds,keys,t=>poseAt(r,g.scale,name,t));
  });
}
