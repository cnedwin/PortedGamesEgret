// Three bits per realm, from the low three bits for I to bits 27–29 for X.
// The first realm has no chapter field in v1 campaign snapshots.
export function marks(p,n=1){
  if(!Number.isInteger(n)||n<1||n>10)return 0;
  return ((p?.conquest??0) >>> (3*(n-1)))&7;
}

export function markCount(p){
  let count=0;
  for(let mask=p?.conquest??0;mask;mask&=mask-1)count++;
  return count;
}

// Preview the current expedition. Only opening the last chest banks its marks.
export function earned(s){
  if(s.trial||!s.profile.nightClears)return 0;
  if(s.mode==='won'&&s.chapter===10&&s.profile.nightClears===1)return 0;
  const deep=s.power===2&&s.depth===3;
  return (s.keys===3?1:0)|(deep?2:0)|(deep&&s.deaths===0&&s.ripostes>=3?4:0);
}

export const bonus=mask=>(mask&1)+(mask&2)+(mask&4?3:0);

export function claimMarks(s){
  const n=s.chapter??1,p=s.profile;
  const fresh=earned(s)&~marks(p,n);
  if(fresh)p.conquest=(p.conquest??0)|(fresh<<(3*(n-1)));
  return fresh;
}
