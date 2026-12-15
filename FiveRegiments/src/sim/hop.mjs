// Fixed beats for the short evasive jump. Normalized distance is integrated
// over the frame, so changing the presentation rate cannot add drift.
export const PUSH=3/60, LAND=25/60, RELEASE=32/60;
const flight=LAND-PUSH;
const smooth=u=>u<=0?0:u>=1?1:u*u*(3-2*u);
export function hop(t) {
  const u=Math.min(1,Math.max(0,(t-PUSH)/flight));
  const tuck=4*u*(1-u);
  const load=smooth(t/PUSH)*(1-smooth((t-PUSH)/.08));
  const absorb=smooth((t-LAND+.025)/.076)*(1-smooth((t-LAND-.051)/(RELEASE-LAND-.051)));
  // A short push, a linear flight and an equal brake on touchdown.
  const travel=t<PUSH?Math.max(0,t)**2/(2*PUSH)
    : t<LAND ? PUSH/2+t-PUSH
    : flight+PUSH-Math.max(0,LAND+PUSH-t)**2/(2*PUSH);
  return {distance:travel/(flight+PUSH),height:.38*tuck,tuck,load,absorb,
    pose:smooth(t/.065)*(1-smooth((t-LAND-.02)/.085))};
}
