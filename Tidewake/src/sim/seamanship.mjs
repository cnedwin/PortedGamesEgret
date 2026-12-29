// A segment test is shared by the sight and actual rounds. Sweeping the
// segment also stops grazing shots when both endpoints are clear of a rock.
export function obscured(v,x,z,endX,endZ) {
  const banks = v.reefs ?? v.roam?.blocks;
  if (!banks) return false;
  const dx = endX-x, dz = endZ-z;
  const d2 = dx*dx+dz*dz;
  for (const b of banks) {
    const u=b.x-x, w=b.z-z, r=b.r ?? b.radius;
    if (r) {
      if (Math.abs(u)>Math.abs(dx)+r || Math.abs(w)>Math.abs(dz)+r) continue;
      const t = Math.max(0,Math.min(1,(u*dx+w*dz)/(d2||1)));
      if ((u-t*dx)**2+(w-t*dz)**2 <= r*r) return true;
    } else {
      if ((!dx && Math.abs(u)>b.halfWidth) || (!dz && Math.abs(w)>b.halfDepth)) continue;
      const ax=dx?u/dx:0, az=dz?w/dz:0;
      const bx=dx?b.halfWidth/Math.abs(dx):Infinity, bz=dz?b.halfDepth/Math.abs(dz):Infinity;
      if(Math.max(0,ax-bx,az-bz) <= Math.min(1,ax+bx,az+bz)) return true;
    }
  }
  return false;
}

// Bias automatic headings around the closest shoulder. Never take the
// helm from a manual turn. The ship still has to sail the approach.
export function clearChannel(v,s,orders) {
  if(!v.reefs) return orders;
  let closest=Infinity, heading=null;
  const yaw=s.yaw+orders.steer*0.6, sn=Math.sin(yaw), cs=Math.cos(yaw);
  for(const b of v.reefs) {
    const x=b.x-s.x,z=b.z-s.z,along=x*sn-z*cs,across=x*cs+z*sn;
    const gap=b.r+s.length/2+2;
    if(along<0 || along>gap+13 || Math.abs(across)>=gap || along>=closest) continue;
    closest=along;
    const turn=Math.sign(across || b.x || 1);
    heading=Math.atan2(x,-z)-turn*Math.asin(Math.min(1,gap/Math.hypot(x,z)));
  }
  if(heading!=null) {
    const off=heading-s.yaw;
    orders.steer=Math.max(-1,Math.min(1,2.4*Math.atan2(Math.sin(off),Math.cos(off))-0.7*s.turnRate));
  }
  return orders;
}

// Entering the stern along the keel exposes the rudder and the gun deck.
// Side hits and rigging rounds cannot claim the rake bonus.
export function rake(shot, ship) {
  if(shot.ammo!=='solid' && shot.ammo!=='heavy') return false;
  const aft=(shot.z-ship.z)*Math.cos(ship.yaw)-(shot.x-ship.x)*Math.sin(ship.yaw);
  return aft>ship.length*0.32 && Math.cos(shot.yaw-ship.yaw)>0.91;
}
