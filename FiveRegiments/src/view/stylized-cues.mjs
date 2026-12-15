// Each display slot binds a different authored fantasy art source. These are
// ornamental motifs, not weapon-dependent poses or gameplay trajectory data.
export const skillDisplayClip=Object.freeze({
  charge:'power_charge_buildup',bull:'absorb_energy',counter:'cast_shield_barrier',
  turning:'ritual_dance_summon',moon:'Spellcast_Raise',swing:'Spellcast_Long',
  spin:'Spellcasting',mist:'cast_dark_summon',down:'activate_rune_stomp',
  wave:'cast_wind_blast',whirl:'cast_levitate_rising',leap:'glide_forward',
  shout:'Cheer',returnSpear:'time_stop_pose',stepCut:'cast_teleport_vanish',
  boar:'cast_lightning_bolt',flowers:'cast_heal_self',drop:'cast_ice_spike',
  fan:'Spellcast_Shoot',gale:'float_idle',backStep:'raise_dead_gesture',
  blast:'cast_area_explosion',web:'cast_fireball'
});
export const reactionDisplayClip=id=>id==='defeat'?'Death_A':id==='defeatAlternate'?'Death_B':
  id==='block'?'Hit_B':id==='deflect'?'Dizzy':id==='hit'?'Hit_A':null;
export const riderDisplayClip=Object.freeze({mount:'seat:mount_horse_get_on',dismount:'seat:mount_horse_get_off',idle:'seat:idle'});
// Visual-only compact envelope for short display states. It is not written to
// the simulation and does not encode contact frames or attack choreography.
const compactDisplay=new Set(['turning','moon','spin','mist','backStep','web']);

/** The independently licensed sets share one target-bone index, not a shared pose buffer. */
export function combineMotionLibraries(...libraries){
  const first=libraries.find(Boolean);
  if(!first)return null;
  const clips=new Map();
  for(const lib of libraries){
    if(!lib||lib.bones.length!==first.bones.length||!lib.bones.every((b,i)=>b===first.bones[i]))continue;
    for(const clip of lib.clips??[])if(!clips.has(clip.name))clips.set(clip.name,lib);
  }
  return {bones:first.bones,pose:()=>first.pose(),has:name=>clips.has(name),
    duration:name=>clips.get(name).duration(name),sample:(name,time,out)=>clips.get(name).sample(name,time,out)};
}

/** An unavailable optional art library must never strand a loaded game scene. */
export function createOptionalMotionLoader(load,report){
  const pending=new Map();
  return id=>{
    if(pending.has(id))return pending.get(id);
    const request=Promise.resolve().then(()=>load(id)).catch(error=>{
      if(pending.get(id)===request)pending.delete(id);
      report?.(id,error);
      return null;
    });
    pending.set(id,request);
    return request;
  };
}

// Fixed artistic display envelopes, independent of the simulation's event timing.
// Seated assets are independent, offline full-body art compositions. World
// positions, the actual saddle constraints and all gameplay remain authoritative.
export function selectStylizedCue(actor,state,enabled,clock=0){
  if(!enabled)return null;
  const action=actor.act;
  const seated=actor.mounted&&state.ride===1;
  if(actor.alive&&!state.thrown){
    if(action?.kind==='mount'&&state.ride>0&&state.ride<1)return {kind:'ride',id:'mount',age:state.ride,span:1};
    if(action?.kind==='dismount'&&state.dismount>0&&state.dismount<1)return {kind:'ride',id:'dismount',age:state.dismount,span:1};
  }
  if(((actor.mounted||state.ride>0)&&!seated)||state.thrown||state.dismountLand>.02)return null;
  if(!actor.alive)return !seated&&state.fall>0&&state.fall<1?
    {kind:'reaction',id:actor.regiment==='plume'||actor.regiment==='tiger'?'defeatAlternate':'defeat',age:state.fall,span:1}:null;
  if(state.impactAge>0&&state.impactAge<.50&&reactionDisplayClip(state.impactKind)){
    return {kind:'reaction',id:state.impactKind,age:state.impactAge,span:.50,seated};
  }
  if(action?.kind==='skill'&&skillDisplayClip[action.id]){
    // The clips are independent, exaggerated fantasy gestures, not contact data.
    const span=compactDisplay.has(action.id) ? .45 : .72;
    if(action.t>0&&action.t<span)return {kind:'skill',id:action.id,age:action.t,span,seated};
  }
  if(seated&&!action&&!actor.guard&&!actor.draw){
    const span=2.4,age=Number.isFinite(clock)?((clock%span)+span)%span:0;
    return {kind:'ride',id:'idle',age,span};
  }
  return null;
}

const clamp01=v=>Math.max(0,Math.min(1,v));
const ease=v=>v*v*(3-2*v);

/** A visual-only cue sampler. It never supplies positions or event times to rules. */
export function createStylizedCuePlayer(motion,library,onSample=null){
  const compatible=library&&motion.bones.length===library.bones.length&&
    motion.bones.every((bone,i)=>bone===library.bones[i]);
  const sampled=compatible?library.pose():null;
  const hip=motion.bones.length*4;
  return {apply(base,{kind,id,age,span,enabled=true,seated=false}){
    if(!sampled||!enabled||!(span>0&&age>0&&age<span))return false;
    const source=kind==='skill'?skillDisplayClip[id]:kind==='reaction'?reactionDisplayClip(id):null;
    const name=kind==='ride'?riderDisplayClip[id]:source&&(seated?'seat:'+source:source);
    if(!name||!library.has(name))return false;
    const phase=clamp01(age/span);
    const weight=(seated||kind==='ride' ? .50 : .70)*ease(Math.min(1,phase*8,(1-phase)*8));
    library.sample(name,phase*library.duration(name),sampled);
    // The per-character logical location and existing ground height are authoritative.
    const x=base[hip],y=base[hip+1],z=base[hip+2];
    motion.blend(base,sampled,weight);
    base[hip]=x;base[hip+1]=y;base[hip+2]=z;
    if(onSample)onSample(name,phase);
    return true;
  }};
}
