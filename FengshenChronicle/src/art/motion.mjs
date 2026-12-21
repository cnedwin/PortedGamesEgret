// Presentation only. A cycle is two steps; the support leg travels exactly
// the distance the root advances until toe-off. A run has a flight interval.
import { PROFESSIONS } from '../sim/arsenal.mjs';

const TAU = 2 * Math.PI;
export const unit = x => Math.max(0, Math.min(1,x));
export const ease = x => { const q=unit(x); return q*q*(3-2*q); };
const mix = (a,b,q) => a + (b-a)*q;
const CYCLES = {
  guard: [84,121,13], ranger: [91,138,17], ritualist: [75,106,9],
  wolf: [70,94,9], heavy: [66,96,8], foot: [58,82,8]
};

export function advanceStride(motion, { dx, dy, time, facing, walking, speed, profile, combat, dt }) {
  const d = Math.hypot(dx,dy), moving = walking && d > .06 && d < 80;
  const hero = Object.hasOwn(PROFESSIONS,profile);
  motion.mirror ??= Math.cos(facing) < -.22 ? -1 : 1;
  motion.back ??= Math.sin(facing) < -.36;
  motion.step ??= 0;
  motion.run ??= 0;
  motion.lastMovedAt ??= -Infinity;
  motion.gaitFacing ??= facing;
  const cycle = CYCLES[profile] ?? CYCLES.foot;
  const before = motion.step;
  if (moving) {
    const seconds = Math.max(.001,Math.min(time-motion.lastMovedAt,dt+.034));
    const velocity = d / (time-motion.lastMovedAt > .06 ? Math.max(.001,dt) : seconds);
    const run = hero ? ease((velocity / Math.max(1,speed) - .55)/.34) : ease((velocity-70)/55);
    motion.run = !motion.walking || time-motion.lastMovedAt > .08 ? run : mix(motion.run,run,1-Math.exp(-19*seconds));
    motion.gaitFacing = Math.atan2(dy,dx);
    motion.lastMovedAt = time;
    motion.step += TAU*d/mix(cycle[0],cycle[1],motion.run);
  }
  motion.walking = walking && (moving || time-motion.lastMovedAt < .05);
  motion.contact = moving && (before === 0 || Math.floor(before/Math.PI) !== Math.floor(motion.step/Math.PI));
  if (!motion.walking) motion.step = 0;
  const angle = combat || !motion.walking ? facing : motion.gaitFacing;
  const h = Math.cos(angle), v = Math.sin(angle);
  if (combat) {
    motion.back = v < -.36;
    motion.mirror = h < -.22 ? -1 : 1;
  } else {
    if (v < -.48) motion.back=true;
    else if (v > -.15) motion.back=false;
    if (Math.abs(h) > .32) motion.mirror=h<0 ? -1 : 1;
  }
  motion.stride = mix(cycle[0],cycle[1],motion.run);
  motion.lift = mix(5,cycle[2],motion.run);
  return motion;
}

export function footTrack(motion, index, reduced=false) {
  const phase = (motion.step/TAU + index*.5)%1;
  const stance = .54 - motion.run*.16;
  const q = unit((phase-stance)/(1-stance));
  // Continuous velocity at contact and release, with the ankle trailing the
  // rising knee and a heel-first touchdown. Travel is evaluated in world units.
  const travel = motion.stride*(stance*.5 - phase + ease(q));
  const lift = Math.sin(Math.PI*q)**2;
  const x = travel*Math.abs(Math.cos(motion.gaitFacing));
  const y = travel*Math.sin(motion.gaitFacing);
  return {
    x, y, grounded: phase < stance,
    height: lift*motion.lift*(reduced ? .45 : 1),
    toe: Math.sin(TAU*q) * (.29+.23*motion.run)*(reduced ? .35 : 1),
    knee: Math.sin(Math.PI*q)*(.6+motion.run*.4)
  };
}

// The authored upper-body keys supply foreshortening and occlusion changes.
// Bone channels interpolate anticipation, release and recovery between keys.
export function actionSample(motion, time, profile, telegraph=0) {
  const age = time-motion.attackAt;
  const hero = Object.hasOwn(PROFESSIONS,profile);
  const duration = motion.windup ?? PROFESSIONS[profile]?.attackWindup ?? 0;
  const after = motion.releasedAt>=motion.attackAt && Number.isFinite(motion.releasedAt)
    ? time-motion.releasedAt : age-duration;
  const active = age>=0 && after < .265;
  const charge = active && duration>0 ? ease(age/duration)*(1-ease((after+.044)/.054)) : telegraph;
  const release = active ? ease((after+.044)/.044)*(1-ease((after-.035)/.23)) : 0;
  const settle = active ? Math.sin(Math.PI*unit(after/.265)) : 0;
  const recoil = ease((time-motion.hurtAt)/.055)*(1-ease((time-motion.hurtAt-.058)/.2));
  const hold = profile==='ranger' ? .72 : profile==='ritualist' ? .42 : .37;
  const attack = active && after >= -duration*hold && after < (hero ? .16 : .19);
  const hurt = time-motion.hurtAt < .155;
  return { charge, release, settle, recoil, active,
    key: hurt ? 'hurt' : attack || telegraph > .78 ? 'attack' : '0',
    phase: hurt ? 'hurt' : after<0 || telegraph>0 ? 'windup'
      : active ? after<.065 ? 'release' : 'recover' : 'idle' };
}

// Rotation around an authored joint, composed with its parent's affine map.
export function joint(parent,x,y,angle,dx=0,dy=0) {
  const s=Math.sin(angle), c=Math.cos(angle);
  const a=parent.a*c-parent.b*s, b=parent.a*s+parent.b*c;
  return {a,b,x:parent.x+(parent.a-a)*x+(b-parent.b)*y+dx,
    y:parent.y+(parent.b-b)*x+(parent.a-a)*y+dy};
}
export const point = (bone,x,y) => ({x:bone.a*x-bone.b*y+bone.x, y:bone.b*x+bone.a*y+bone.y});

export function skeleton(motion, sample, profile, frame, time, reduced=false) {
  const { charge,release,settle,recoil }=sample;
  const scale = reduced ? .32 : 1;
  const wolf=profile==='wolf', heavy=profile==='heavy';
  const guard=profile==='guard', ranger=profile==='ranger', mage=profile==='ritualist';
  const walking=Boolean(frame.legs) || wolf && motion.walking && sample.key==='0';
  const run = walking ? motion.run : 0, step = walking ? motion.step : 0;
  const swing = walking ? Math.cos(step-.25) : 0;
  const breath = Math.sin(time*2.35 + (motion.offset??0));
  const h = frame.pivotY-8, size = h/120;
  const dip = walking ? Math.cos(2*step-1)*(1.2+run*1.6)-run*1.5 : 0;
  const load = walking ? Math.sin(step)*1.6 : 0;
  const root={a:1,b:0,x:0,y:0};
  const hip=joint(root,0,-.4*h,.019*swing*scale,
    size*scale*(load-1.8*charge+3*release-1.8*recoil),size*scale*(dip+2.6*charge+1.7*recoil));
  const lean = (ranger?.135:mage?.061:.092)*run + .023*swing;
  const chest=joint(hip,0,-.47*h,scale*(lean-.095*charge+.083*release-.137*recoil+.009*breath),
    0,-size*scale*breath*.83);
  const greeting=profile==='resident' && !reduced ? (motion.greeting??0) : 0;
  const head=joint(chest,0,-.8*h,scale*(-lean*.64-.024*breath+.12*recoil+.032*charge+.14*greeting));
  const cloth=joint(chest,-.13*h,-.71*h,scale*(.068*Math.sin(time*3.7+step+.7)+run*.14+.14*release-.1*recoil));
  const weapon=frame.weaponAnchor;
  const gripX=weapon ? 2*weapon.x-weapon.tipX : .21*h;
  const gripY=weapon ? 2*weapon.y-weapon.tipY : -.54*h;
  const side=gripX<0 ? -1 : 1;
  const attack=sample.key==='attack';
  const armTravel = (guard ? .16 : ranger ? .12 : mage ? .055 : .105)*swing;
  const wind = guard ? (attack ? -.24 : .22) : ranger ? .055 : mage ? -.14 : -.155;
  const cast = guard ? -.19 : ranger ? -.035 : mage ? .085 : .13;
  const shoulder=joint(chest,side*.123*h,-.73*h,scale*(armTravel+wind*charge+cast*release-.09*recoil));
  const forearm=joint(shoulder,side*.177*h,-.61*h,scale*(.048*swing-.06*charge+.052*release));
  const hand=joint(forearm,gripX,gripY,scale*((mage?.04:.093)*swing + (guard?(attack?-.34:.34):-.04)*charge
    + (guard?.56:mage?.14:.065)*settle + .065*recoil),scale*(ranger && attack ? 4*charge : 0));
  const other=joint(chest,-side*.12*h,-.72*h,scale*(-armTravel*.9+.04*charge-.1*release+.095*greeting));
  const elbow=joint(other,-side*.18*h,-.56*h,scale*(-.063*swing+.099*charge),
    scale*(ranger && attack ? -4*charge+5*release : 0));
  const bones={root,hip,chest,head,cloth,shoulder,forearm,hand,other,elbow};
  if (wolf) {
    bones.muzzle=joint(chest,.24*h,-.53*h,scale*(.06*breath-.12*charge+.09*swing));
    bones.tail=joint(hip,-.25*h,-.74*h,scale*(.15*Math.sin(time*4+step)+.16*run));
    for(let i=0;i<4;i++) {
      const phase=step+i*Math.PI+(i>=2 ? .58 : 0);
      bones['paw'+i]=joint(root,i<2 ? h*.14 : -h*.29,-.43*h,
        walking ? .33*Math.sin(phase) : 0,0,walking ? -7*Math.max(0,Math.cos(phase)) : 0);
    }
  }
  if (frame.legs) for (const [i,leg] of frame.legs.entries()) {
    const track=footTrack(motion,i,reduced);
    const reach=unit(-leg.knee/29);
    const lateral=(i ? 1 : -1)*(motion.back ? -1 : 1);
    const ground = leg.y+leg.h-1;
    const stance = (i ? 1 : -1)*(.057*h+.062*h*Math.abs(Math.sin(motion.gaitFacing)));
    const baseX = (frame.legs[0].heel+frame.legs[1].heel)*.5;
    const dx = baseX + stance + track.x*(.49+.51*reach) - leg.heel;
    const dy = -ground*.8 + lateral*2.25 + track.y*.19 - track.height*(.4+.6*reach);
    const kneeX = dx*.32 + track.knee*reach*(heavy?4:6);
    const kneeY = dy*.28 - track.knee*2*reach;
    bones['thigh'+i]=joint(root,leg.heel,leg.knee,0,kneeX,kneeY);
    bones['shin'+i]=joint(root,leg.heel,leg.knee,
      Math.atan2(kneeX-dx,Math.max(8,ground-leg.knee+dy-kneeY)),kneeX,kneeY);
    bones['foot'+i]=joint(root,leg.heel,ground,track.toe,dx,dy);
  }
  return bones;
}

export function weaponPose(anchor,bones) {
  const tip=point(bones.hand,anchor.tipX,anchor.tipY);
  const center=point(bones.hand,anchor.x,anchor.y);
  return {...center, tipX:tip.x,tipY:tip.y,length:anchor.length,
    rotation:anchor.rotation+Math.atan2(bones.hand.b,bones.hand.a)*180/Math.PI};
}
