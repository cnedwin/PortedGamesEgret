import {load} from './saves.mjs';
import {levelOf} from './sim/progression.mjs';

export const HERO_FILES=['assets/wuzu.glb','assets/heroes/youxia.glb','assets/heroes/fangshi.glb','assets/heroes/wuzhu.glb'];
export const ACTIVE_ORIGIN='shanhai.active-origin.v1';

// Stable identities preserve the optimistic save check in saves.mjs. The
// original campaign keeps its exact pre-selection storage key and format.
export function campaigns(raw){
  const slots=HERO_FILES.map((_,i)=>i===0?raw:{
    get persistent(){return raw.persistent},
    getItem:key=>raw.getItem(key+'.origin'+i),
    setItem:(key,data)=>raw.setItem(key+'.origin'+i,data)
  });
  function current(){
    try{
      const id=raw.getItem(ACTIVE_ORIGIN);
      if(/^[0-3]$/.test(id))return Number(id);
    }catch{}
    return 0;
  }
  function select(id){
    if(!Number.isInteger(id)||!slots[id])return false;
    try{raw.setItem(ACTIVE_ORIGIN,String(id));return true}catch{return false}
  }
  function read(id){
    const saved=load(slots[id]);
    if(!saved.profile&&id)saved.profile={origin:id,job:0,xp:0,essence:0};
    return saved;
  }
  function summaries(id,game,hasSave){
    return slots.map((store,i)=>{
      // Never update the stale-write token of the active campaign on preview.
      const {profile,state}=i===id?{profile:game.profile,state:hasSave?game:null}:load(store);
      if(!state&&!profile?.xp&&!profile?.clears)return null;
      return {level:levelOf(profile),chapter:state?.chapter??1,clears:profile.clears??0};
    });
  }
  return {current,select,read,slots,summaries};
}

// Only two skins can remain in the scene. Cancelled loads cannot replace a
// later selection and never retire the active skin before confirmation.
export function fittingRoom(initial,id,fetchModel,show){
  let active=initial,preview=null,epoch=0,closed=false,request;
  const status={originPreview:id,originLoading:false,originError:false};
  function cancel(){
    ++epoch;
    request?.abort();request=null;
    if(preview){show(active);preview=null}
    status.originPreview=id;
    status.originLoading=status.originError=false;
  }
  async function tryOn(next){
    if(closed||!Number.isInteger(next)||!HERO_FILES[next])return;
    if(status.originPreview===next&&!status.originError)return;
    cancel();
    if(next===id)return;
    const token=epoch;
    request=new AbortController();
    status.originPreview=next;
    status.originLoading=true;
    try{
      const model=await fetchModel(next,request.signal);
      if(token!==epoch){model.dispose();return}
      preview=model;
      show(preview,true);
    }catch{if(token===epoch)status.originError=true}
    finally{if(token===epoch){status.originLoading=false;request=null}}
  }
  function accept(next){
    if(closed||next!==status.originPreview||status.originLoading||status.originError)return false;
    if(next===id)return true;
    if(!preview)return false;
    active.dispose();
    active=preview;preview=null;id=next;
    return true;
  }
  function dispose(){
    if(closed)return;
    closed=true;++epoch;
    request?.abort();request=null;
    // The visible skin belongs to actors. Release only the hidden one.
    if(preview)active.dispose();
  }
  return {status,cancel,tryOn,accept,dispose};
}
