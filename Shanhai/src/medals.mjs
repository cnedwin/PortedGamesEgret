import {rankFor,validTrialPath} from './sim/trial.mjs';

// Job IDs repeat across heroes. Keep the original Vanguard keys and use
// the same suffix as the campaign slots, starting from the shared store.
export function medalKey(job,origin=0){
  if(!validTrialPath(job,origin))throw new RangeError('Select a final path');
  return 'shanhai.medal.v1.'+job+(origin?'.origin'+origin:'');
}
export function medals(storage,origin=0){
  return [3,4,5,6].map(job=>{
    try{
      const m=JSON.parse(storage.getItem(medalKey(job,origin)));
      if(Number.isInteger(m?.rank)&&m.rank>=1&&m.rank<=3&&
          Number.isSafeInteger(m.tick)&&m.tick>0)return {rank:m.rank,tick:m.tick};
    }catch{}
    return null;
  });
}
export function award(storage,s){
  const rank=rankFor(s),{job,origin}=s.profile,tick=s.tick;
  if(!rank||!validTrialPath(job,origin)||!Number.isSafeInteger(tick)||tick<=0)return 'none';
  const old=medals(storage,origin)[job-3];
  if(old&&(old.rank>rank||old.rank===rank&&old.tick<=tick))return 'kept';
  try{
    storage.setItem(medalKey(job,origin),JSON.stringify({rank,tick}));
    return storage.persistent===false?'temporary':'earned';
  }catch{return 'temporary'}
}
