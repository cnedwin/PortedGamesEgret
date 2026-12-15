// The interactive presentation runs on a modestly slower virtual clock.
// Each admitted step is the original fixed interval; no input is sampled or
// consumed by this scheduler, and deterministic tools can retain rate 1.
export const INTERACTIVE_TEMPO = .90;

export function advanceVirtualFrame(carry,wallSeconds,tick,{scale=1,paced=false}={}) {
  if(!Number.isFinite(carry)||carry<0||!Number.isFinite(wallSeconds)||wallSeconds<0||
     !Number.isFinite(tick)||tick<=0||!Number.isFinite(scale)||scale<0)
    throw new RangeError('Invalid virtual clock frame');
  const rate=scale*(paced?INTERACTIVE_TEMPO:1);
  const virtualSeconds=wallSeconds*rate;
  let remainder=carry+virtualSeconds,steps=0;
  // Retain the same arithmetic and boundary as the legacy accumulator, rather
  // than changing fixed-mode rounding with an independently rounded quotient.
  while(remainder>=tick){remainder-=tick;steps++;}
  return {scale:rate,virtualSeconds,steps,remainder};
}

// A 60 Hz display may deliver 16.4 ms then 16.9 ms. Missing the first
// boundary by a fraction would leave a fresh press waiting a full frame.
// Allow at most 3 ms of phase lead, repaid before the next step. The same
// fixed tick, in order, still runs for both fighters and all projectiles.
export function advancePlayFrame(carry, dt, tick, options, pending) {
  const frame = advanceVirtualFrame(Math.max(0,carry),dt,tick,options);
  if (carry < 0) {
    frame.remainder += carry;
    if (frame.remainder < 0 && frame.steps) {
      frame.steps--;
      frame.remainder += tick;
    }
  }
  if (pending && dt > 0 && frame.scale === 1 && frame.steps === 0 &&
      tick - frame.remainder <= Math.min(.003,tick*.2)) {
    frame.steps = 1;
    frame.remainder -= tick;
  }
  return frame;
}
