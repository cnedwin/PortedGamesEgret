// Player gestures name eight directions. Legacy rules and skills still use a four-line base.
import { CONTACT_TRACKS } from './contact-tracks.mjs';
import { swingPhase } from './swing-phase.mjs';

export const paired = id => Object.hasOwn(CONTACT_TRACKS, id);
export const directionOf = (candidate, line) =>
  typeof candidate === 'string' && /^(?:[UD]?[LR]|O|T)$/.test(candidate) && candidate.endsWith(line) ? candidate : line;
export { facing as mirror } from './combat-tells.mjs';
export const OPEN = 1.34, CLOSE = 2.7;
const mix = (a,b,k) => a + (b-a)*k;
const clamp = u => Math.max(0,Math.min(1,u));

export function markOrigin(man) {
  const old = man.origin ??= {};
  old.x = man.x;
  old.z = man.z;
  old.face = man.face;
}

export function advanceSweep(man, act) {
  const phase = swingPhase(act, man.knife ? man.r.offhand : man.r.weapon, man.prev.attack);
  const prev = act.lastPhase ?? 0;
  act.lastPhase = phase;
  if (phase < OPEN || prev >= CLOSE || phase <= prev) return null;
  const path = CONTACT_TRACKS[man.regiment][act.direction];
  const delta = Math.atan2(Math.sin(man.face-man.origin.face), Math.cos(man.face-man.origin.face));
  // Subdivide in pose space so even fast sweeps test the path between two logical frames.
  const lo = Math.max(OPEN,prev), hi = Math.min(CLOSE,phase);
  const count = Math.max(1, Math.ceil((hi-lo)/.033));
  const band = [];
  let j = 1;
  for(let s=0;s<=count;s++) {
    const p = mix(lo,hi,s/count);
    const u = (p-prev)/(phase-prev);
    while(j+1<path.length && path[j][0]<p*1000)j++;
    const a = path[j-1], b = path[j], k = clamp((p*1000-a[0])/(b[0]-a[0]||1));
    const local = i => mix(a[i],b[i],k)*.001;
    const yaw = man.origin.face + delta*u, c = Math.cos(yaw), f = Math.sin(yaw);
    const x = mix(man.origin.x,man.x,u), z = mix(man.origin.z,man.z,u);
    const baseX = x - local(1)*c + local(3)*f, baseZ = z + local(1)*f + local(3)*c;
    const tipX = x - local(4)*c + local(6)*f, tipZ = z + local(4)*f + local(6)*c;
    band.push({ u, baseX, baseZ, dx:tipX-baseX, dz:tipZ-baseZ, y0:local(2), y1:local(5) });
  }
  return band;
}

export function sweepContact(man, other, band) {
  // The avatar's collision radius plus 4 cm of animation retarget tolerance.
  const radius = other.body + .04;
  const y = (other.floor ?? 0) + (other.act?.air ?? 0);
  for (const {u,baseX,baseZ,dx,dz,y0,y1} of band) {
    const x = mix(other.origin.x, other.x, u), z = mix(other.origin.z, other.z, u);
    const t = clamp(((x-baseX)*dx+(z-baseZ)*dz)/(dx*dx+dz*dz || 1));
    const px = baseX+t*dx, pz = baseZ+t*dz;
    if ((px-x)**2+(pz-z)**2>radius**2) continue;
    const py = (man.floor ?? 0)+mix(y0,y1,t);
    if(py>=y+.08 && py<=y+1.84) return [px,py,pz];
  }
  return null;
}
