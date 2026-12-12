// Keep the three shared troops across realms. All guardians, including the
// first four, belong to the current realm. Trials only borrow Kui.
import {collectibles} from './actors/collection.mjs';
const troops=['grunt','archer','brute'];
export const species=[...troops,'turtle','fish','wing','kui'];
export function creatureLibrary(load,install){
  const queue=[],pending=new Map(),ready=new Set(),failed=new Set(),retried=new Set();
  let closed=false,limit=1,required=species,realm,living,px=Infinity,pz=Infinity;
  const wanted=new Set();
  async function fetchKind(kind){
    const job={controller:new AbortController(),retired:false};
    pending.set(kind,job);
    const timeout=setTimeout(()=>job.controller.abort(),15000);
    try{
      const asset=await load(kind,{signal:job.controller.signal,maxBytes:3*1024*1024});
      if(closed||job.retired){asset.dispose();return}
      install(kind,asset);
      ready.add(kind);
    }catch{
      // Only the final rig may appear. Give its first missed fetch one retry.
      if(!closed&&!job.retired&&(required.includes(kind)||wanted.has(kind))){
        if(retried.has(kind))failed.add(kind);
        else{retried.add(kind);queue.push(kind)}
      }
    }finally{
      clearTimeout(timeout);
      pending.delete(kind);
      pump();
    }
  }
  function pump(){
    while(!closed&&pending.size<limit&&queue.length){
      // An aborted decoder can still resolve after the player returns. Keep
      // its slot occupied and let the replacement wait for its own turn.
      const i=queue.findIndex(k=>!pending.has(k));
      if(i<0)break;
      void fetchKind(queue.splice(i,1)[0]);
    }
  }
  function enqueue(k){
    const job=pending.get(k);
    if((!job||job.retired)&&!ready.has(k)&&!failed.has(k)&&!queue.includes(k))queue.push(k);
  }
  function retire(kind){
    const job=pending.get(kind);
    if(job){job.retired=true;job.controller.abort()}
    if(ready.delete(kind))install(kind,null);
    failed.delete(kind);retried.delete(kind);
  }
  // Retain only this chapter's unique texture sets. Revisit each 3 m, far
  // enough ahead of camera visibility to decode before the encounter.
  function approach(s,force=false){
    if(!realm||s!==living||closed)return;
    if(!force&&Math.abs(px-s.player.x)<3&&Math.abs(pz-s.player.z)<3)return;
    px=s.player.x;pz=s.player.z;
    for(const e of s.enemies){
      const k=realm[e.kind];
      if(!k||e.hp<=0||(e.x-px)**2+(e.z-pz)**2>36*36)continue;
      wanted.add(k);
      enqueue(k);
    }
    pump();
  }
  function request(s,enter=false){
    if(closed)return;
    const next=collectibles(s);
    const previous=required;
    required=species.filter(k=>!next?.[k]&&(!s.trial||k==='kui'));
    for(const kind of previous)if(!troops.includes(kind)&&!required.includes(kind))retire(kind);
    if(next!==realm){
      for(const id of wanted)retire(id);
      wanted.clear();
      realm=next;
    }
    living=enter?s:null;
    const score=new Map(species.map(k=>[k,Infinity]));
    for(const e of s.enemies)if(e.hp>0&&score.has(e.kind)){
      score.set(e.kind,Math.min(score.get(e.kind),(e.x-s.player.x)**2+(e.z-s.player.z)**2));
    }
    const order=required.sort((a,b)=>score.get(a)-score.get(b));
    limit=enter||s.trial?2:1;
    queue.length=0;
    // Give a saved close-range encounter the first decode slot.
    if(enter&&realm)for(const [slot,id] of Object.entries(realm)){
      if(score.get(slot)>17*17)continue;
      wanted.add(id);
      enqueue(id);
    }
    for(const k of enter?order:order.slice(0,1))enqueue(k);
    if(enter)approach(s,true);
    pump();
  }
  return {
    request,
    get degraded(){return required.some(kind=>failed.has(kind))||[...wanted].some(id=>failed.has(id))},
    // Keep a buffer wider than each enemy's attack range. Delayed far-away
    // models should neither block exploration nor allow invisible damage.
    blocking(s){
      approach(s);
      for(const e of s.enemies){
        const unique=realm?.[e.kind];
        if(e.hp<=0||ready.has(unique??e.kind)||(e.kind==='kui'&&s.power<0))continue;
        const radius=e.major?17:12;
        if((e.x-s.player.x)**2+(e.z-s.player.z)**2<=radius**2||
           e.windup>0||s.hazards.some(h=>h.source===e.id)){
          if(unique&&living===s&&!wanted.has(unique)){
            wanted.add(unique);enqueue(unique);pump();
          }
          return true;
        }
      }
      return false;
    },
    retry(){
      if(closed)return;
      for(const kind of required)if(failed.delete(kind)){
        retried.delete(kind);
        queue.push(kind);
      }
      for(const id of wanted)if(failed.delete(id)){
        retried.delete(id);enqueue(id);
      }
      pump();
    },
    info:()=>({ready:[...ready],failed:[...failed],retried:[...retried],loading:[...pending.keys()]}),
    dispose(){
      closed=true;queue.length=0;
      for(const job of pending.values())job.controller.abort();
    }
  };
}
