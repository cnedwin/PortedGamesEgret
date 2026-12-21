// Only an actual perfect dodge of a returnable strike opens a review.
// Record the feet before the attack auto-steps and wait for contact to credit a return.
export function reviewRelay(s,outcome,inside=true){
  if(!s.challenge||!s.trial)return;
  const result={outcome,inside,struck:outcome!=='late'};
  if(outcome!=='sent')s.lastMiss=result;
  s.lastRelay=result;
}
