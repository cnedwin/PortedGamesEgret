import { createLifeBatches } from './river-life-batch.mjs';
import { createHabitat } from './river-life-habitat.mjs';

const sin = Math.sin, cos = Math.cos;
const clamp = v => Math.min(1,Math.max(0,v));
function smooth(v) {
  const t = clamp(v);
  return t*t*(3-2*t);
}
const wrap = (v,span) => v - span*Math.floor(v/span+.5);
const colors = [0,1,2,0,1,2,0];
const scales = [.343,.315,.282,.306,.244,.262,.244];
const stops = [.14,.44,.68,.28,.47,.12,.38];

// Two swallows hunt together. The third crosses their path against the
// wind. Offsets are in tiles along and across the flight lane.
const lanes = [
  [-4.85,-1.45,.64,4.96,.95,1.04],
  [-7.45,-2.81,.64,4.96,2.76,.86],
  [3.46,.78,2.46,4.18,5.36,.92],
];
const bearing = Math.hypot(16.3,11.2);
const right = 16.3/bearing, front = 11.2/bearing;

export function createRiverLife(scene,data,world) {
  const habitat = createHabitat(data,world);
  const batches = createLifeBatches(scene,data);
  const p = { x:0,y:0,z:0, size:1,yaw:0,bank:0,pitch:0, beat:0,effort:0,fold:0,
    bird:false,egret:false,palette:0,alpha:1 };
  let originX, originZ, lastX, lastZ, lastTime, lastRange, lastBoat, lastStill;
  let disposed = false;

  function update(x,z,range,time,sailing,reduced) {
    if (disposed) return;
    const t = reduced ? 0 : time;
    if (lastX === x && lastZ === z && lastRange === range && lastTime === t &&
      lastBoat === sailing && lastStill === reduced) return;
    lastX = x;
    lastZ = z;
    lastRange = range;
    lastTime = t;
    lastBoat = sailing;
    lastStill = reduced;
    originX ??= x;
    originZ ??= z;
    habitat.survey(x,z);
    const floor = data.heightAt(x,z);
    const slope = (9.9+(range-.67)*4.9-1/range)/19.78;

    // A projection of the actor's vertical capsule onto the flight
    // plane. Yield well before a wing crosses the head or the sail.
    function show(alpha, distance) {
      const dx = p.x-x, dz = p.z-z;
      const u = Math.abs(right*dx-front*dz), v = front*dx+right*dz;
      const h = p.y-floor-v*slope;
      const gap = Math.hypot(Math.max(0,u-(sailing ? 1.5 : .59)),
        Math.max(0,-.22-h,h-(sailing ? 3.25 : 2.54)));
      const edge = Math.min(p.x,p.z,data.width-1-p.x,data.height-1-p.z);
      // Let a passing flock dissolve before a steep foreground upstroke
      // can fill the lens, especially at the closest camera stop.
      const foreground = p.bird ? smooth((10.5-v/range)/4) : 1;
      p.alpha = alpha*foreground*smooth((gap-p.size*1.22)/.77)*smooth((edge-p.size*1.25)/.84);
      if (p.alpha <= .018) return;
      const fine = distance < 8.5-6*(range-.67) && range < 1.3;
      const shade = p.bird ? smooth((15-distance)/4) : smooth((10-distance)/3)*smooth((1.36-range)/.27);
      batches.emit(p,fine,shade);
    }

    p.bird = p.egret = false;
    for (let j = 0; j < habitat.sites.length; j++) {
      const s = habitat.sites[j];
      if (!s.live) continue;
      const d = Math.hypot(s.x-x,s.z-z);
      const fade = smooth((11-d)/2.6) * (j < 5 ? 1 : smooth((1.37-range)/.24));
      if (fade <= .018) continue;
      const phase = 2.31*j+.31;
      const leg = t*(.94+.088*j)+phase+.38*sin(t*.97+phase);
      const a = reduced ? stops[j] : smooth(.5-.59*cos(leg));
      const lift = sin(a*Math.PI);
      const drift = .104*lift*sin(2.17*t+phase);
      p.x = s.x+a*s.dx-drift*s.dz;
      p.z = s.z+a*s.dz+drift*s.dx;
      if (!habitat.meadow(p.x,p.z)) continue;
      const flutter = .5+.5*sin(4.1*t+phase);
      p.y = data.heightAt(p.x,p.z)+s.h+a*s.dh+.102 + lift*(.245+.195*flutter);
      p.size = scales[j];
      p.palette = colors[j];
      p.beat = phase + t*(24.8+j*1.79)+.59*sin(t*7.3+phase);
      p.fold = reduced ? .42+.22*sin(phase) : .50+.21*(1-lift);
      p.effort = reduced ? 0 : .126+.582*lift;
      const heading = Math.atan2(s.dx,s.dz);
      p.yaw = reduced ? .54+sin(phase)*.79+j%2*Math.PI :
        heading + Math.PI*smooth(.5-1.75*sin(leg))+.29*sin(3.21*t+phase);
      p.pitch = -.16+.14*cos(phase+2*leg);
      p.bank = .29*sin(phase+leg)+.085*sin(p.beat);
      show(fade,d);
    }

    p.bird = true;
    p.palette = 0;
    for (let i = 0; i < 5; i++) {
      const egret = p.egret = i >= 3;
      const river = habitat.water;
      if (egret && !river.live) continue;
      let phase, dx, dz, fade, low, turn;
      if (egret) {
        const follow = i-3;
        phase = 1.82+2.44*follow;
        const run = wrap(2.93*t-2.61*follow,34);
        const bend = .77*sin(run*.32)+1.73*follow*river.side;
        turn = .246*cos(run*.32);
        p.x = river.x+river.dx*run-river.dz*bend;
        p.z = river.z+river.dz*run+river.dx*bend;
        dx = river.dx-river.dz*turn;
        dz = river.dz+river.dx*turn;
        low = 1.99+.52*follow+.48*sin(.89*t+phase);
        p.size = 1.27-.19*follow;
        fade = smooth((16-Math.abs(run))/4);
      } else {
        const lane = lanes[i];
        phase = lane[4];
        const c = cos(lane[2]), s = sin(lane[2]);
        const ax = right*c+front*s, az = -front*c+right*s;
        const ox = originX-x+right*lane[0]+front*lane[1];
        const oz = originZ-z-front*lane[0]+right*lane[1];
        // Only wrap between distant copies of a lane. Inside the visible
        // interval, walking the hero never drags the flock along.
        const run = wrap(ox*ax+oz*az+lane[3]*t,38);
        const arc = t*1.16+phase*.42;
        const cross = wrap(oz*ax-ox*az+1.86*(sin(arc)-sin(phase*.42)),26);
        p.x = x+ax*run-az*cross;
        p.z = z+az*run+ax*cross;
        turn = .48*cos(arc);
        dx = ax-az*turn;
        dz = az+ax*turn;
        low = 3.31+.57*sin(arc)+.24*sin(2.27*t+phase);
        p.size = lane[5];
        fade = smooth((18-Math.abs(run))/4)*smooth((13-Math.abs(cross))/5);
        if (sailing) fade *= i === 0 ? .8 : 0;
      }
      if (fade <= .018 || p.x < 0 || p.z < 0 || p.x > data.width-1 || p.z > data.height-1) continue;
      p.beat = phase+t*(egret ? 7.3+.49*i : 19.6+1.66*i);
      p.effort = reduced ? 0 : smooth(.44+.81*cos(t*(egret ? 1.14 : 1.91)+phase));
      p.y = habitat.altitude(p.x,p.z,low) - .059*p.effort*sin(p.beat);
      p.yaw = Math.atan2(dx,dz);
      p.pitch = .098*cos(1.16*t+phase)+.053*p.effort*cos(p.beat);
      p.bank = (egret ? -.18 : -.39)*sin(1.16*t+.42*phase)+.23*turn;
      show(fade,Math.hypot(p.x-x,p.z-z));
    }
    batches.finish();
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    batches.dispose();
  }
  return { update, dispose };
}
