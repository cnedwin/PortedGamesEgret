// Reuse a small licensed set of deliberately fantastical animation clips for the
// game's display cues. These aliases are art motifs, not weapon-dependent poses.
export const skillDisplayClip=Object.freeze({
  charge:'Spellcast_Raise',bull:'Spellcast_Long',counter:'Spellcasting',
  turning:'Spellcast_Shoot',moon:'Spellcast_Raise',swing:'Spellcast_Long',
  spin:'Spellcasting',mist:'Spellcast_Long',down:'Spellcast_Raise',
  wave:'Spellcast_Shoot',whirl:'Spellcasting',leap:'Spellcast_Raise',
  shout:'Cheer',returnSpear:'Spellcasting',stepCut:'Spellcast_Shoot',
  boar:'Spellcast_Raise',flowers:'Spellcast_Long',drop:'Spellcast_Raise',
  fan:'Spellcast_Shoot',gale:'Spellcasting',backStep:'Spellcast_Shoot',
  blast:'Spellcast_Raise',web:'Spellcast_Long'
});
export const reactionDisplayClip=id=>id==='defeat'?'Death_A':id==='defeatAlternate'?'Death_B':
  id==='block'||id==='deflect'?'Hit_B':id==='hit'?'Hit_A':null;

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
// Seated clips retain the existing lower-body pose; transitional rider states
// keep the original presentation without any imported layer.
export function selectStylizedCue(actor,state,enabled){
  const seated=actor.mounted&&state.ride===1;
  if(!enabled||((actor.mounted||state.ride>0)&&!seated)||state.thrown||state.dismountLand>.02)return null;
  if(!actor.alive)return !seated&&state.fall>0&&state.fall<1?
    {kind:'reaction',id:actor.regiment==='plume'||actor.regiment==='tiger'?'defeatAlternate':'defeat',age:state.fall,span:1}:null;
  if(state.impactAge>0&&state.impactAge<.50&&reactionDisplayClip(state.impactKind)){
    return {kind:'reaction',id:state.impactKind,age:state.impactAge,span:.50,seated};
  }
  const action=actor.act;
  if(action?.kind==='skill'&&skillDisplayClip[action.id]){
    // The clips are independent, exaggerated fantasy gestures, not contact data.
    const span=.72;
    if(action.t>0&&action.t<span)return {kind:'skill',id:action.id,age:action.t,span,seated};
  }
  return null;
}

const clamp01=v=>Math.max(0,Math.min(1,v));
const ease=v=>v*v*(3-2*v);

/** A visual-only cue sampler. It never supplies positions or event times to rules. */
export function createStylizedCuePlayer(motion,library){
  const compatible=library&&motion.bones.length===library.bones.length&&
    motion.bones.every((bone,i)=>bone===library.bones[i]);
  const sampled=compatible?library.pose():null;
  const hip=motion.bones.length*4;
  const seatedMask=Float32Array.from(motion.bones,bone=>/^(pelvis|thigh|calf|foot|ball)/.test(bone)?0:1);
  return {apply(base,{kind,id,age,span,enabled=true,seated=false}){
    if(!sampled||!enabled||!(span>0&&age>0&&age<span))return false;
    const name=kind==='skill'?skillDisplayClip[id]:kind==='reaction'?reactionDisplayClip(id):null;
    if(!name||!library.has(name))return false;
    const phase=clamp01(age/span);
    const weight=.70*ease(Math.min(1,phase*8,(1-phase)*8));
    library.sample(name,phase*library.duration(name),sampled);
    // The per-character logical location and existing ground height are authoritative.
    const x=base[hip],y=base[hip+1],z=base[hip+2];
    motion.blend(base,sampled,weight,seated?seatedMask:undefined);
    base[hip]=x;base[hip+1]=y;base[hip+2]=z;
    return true;
  }};
}
