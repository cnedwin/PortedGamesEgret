// In the stance interval the sole travels back at the ground speed. During
// recovery it rolls off the toe, swings through and lands heel first.
const tau=Math.PI*2;
const clamp=value=>Math.max(0, Math.min(1,value));
const ease=t=>t*t*(3-2*t);
const response=(dt,rate)=>1-Math.exp(-dt*rate);

export function followStep(f, state, dt, cut, turn) {
  const pace=state.moving ? clamp(state.pace ?? 1) : 0;
  if(cut) {
    f.stride=f.phase=f.curl=f.lead=f.cadence=f.sway=0;
  }
  // Shoulders turn first, then luggage and the loose ends of the silk.
  f.lead+=(Math.tanh(turn*1.2)-f.lead)*response(dt,17);
  f.curl+=(f.lead-f.curl)*response(dt,6.8);
  f.stride+=(Math.sqrt(pace)-f.stride)*response(dt,pace ? 15 : 12);
  f.cadence+=(pace-f.cadence)*response(dt,17);
  const rate=7+8.35*Math.sqrt(f.cadence);
  const lastHeel=Math.floor(f.phase/Math.PI+(f.contact ?? 0));
  if(pace || f.stride>.02) f.phase+=dt*rate*(pace ? 1 : f.stride);
  f.sway+=(f.stride*Math.sin(f.phase)-f.sway)*response(dt,10);
  f.contact=.58-.25*f.cadence;
  // The two feet enter stance half a cycle apart. Crossing a boundary
  // produces one sound cue, even if the render skips the contact instant.
  const heel=Math.floor(f.phase/Math.PI+f.contact);
  f.landing=!cut && pace && heel>lastHeel ? (heel%2 ? 1 : -1) : 0;
  // Normalize by the costume's longitudinal scale. Ease stride amplitude
  // separately so a short flick on the stick does not kick a leg forward.
  f.reach=4.5*tau*f.contact*Math.sqrt(f.cadence)/(2*.846*rate);
}

export function setFoot(f, i, stroke) {
  const side=i ? 1 : -1;
  const phase=(f.phase/tau+.5*f.contact+i*.5)%1;
  const air=clamp((phase-f.contact)/(1-f.contact));
  const weight=f.stride*(1-stroke);
  const pass=Math.sin(Math.PI*air);
  const travel=phase<f.contact ? 1-2*phase/f.contact : 2*ease(air)-1;
  const lift=pass*pass*(.115+.037*f.cadence)*weight;
  const pitch=pass*Math.cos(Math.PI*air)*.47*weight;
  f.feet[i].setPosition(side*(.127+stroke*.026-.014*pass*weight), .128+lift,
      travel*Math.min(.36,f.reach*weight)-side*stroke*.096);
  f.feet[i].setRotation(pitch,side*(.107-.047*weight),side*pass*.032*weight);
}

// Raising, pressing and drawing away are separate beats. The nib traces a
// turn after the wrist rather than oscillating at the same speed throughout.
const restingStroke=[0,0,0];
export function writeGesture(progress) {
  if(!progress) return restingStroke;
  const t=clamp(progress);
  const lift=ease(clamp(t/.32))*(1-ease(clamp((t-.60)/.40)));
  const draw=ease(clamp((t-.19)/.59));
  return [lift,lift*(.62-1.37*draw),lift*Math.sin(draw*Math.PI)];
}
