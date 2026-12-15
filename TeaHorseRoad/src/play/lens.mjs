import { clamp, lerp } from '../world/noise.mjs';

export const VIEWS = ['追车', '驾驶室', '越野', '远眺'];
export function createLens(camera, follow, convoy) {
  const truck = convoy.lead, pivot = new Float32Array(3);
  let view = 0, snap = true, lastCockpit = false, rate = 0, yaw = 0;
  const change = (cockpit) => {
    if (cockpit !== lastCockpit) {
      truck.model.setCockpit(cockpit);
      lastCockpit = cockpit;
      snap = true;
    }
    camera.near = cockpit ? 0.09 : 0.32;
  };
  return {
    get view() { return view; },
    next() { view = (view + 1) % VIEWS.length; snap = true; },
    reset() { snap = true; change(false); },
    drive(dt, driver) {
      const cabin = driver && view === 1;
      change(cabin);
      const body = truck.chassis, p = body.position;
      const speed = clamp(Math.abs(truck.vehicle.speed) / 17);
      const yawNow = convoy.heading();
      const bend = Math.atan2(Math.sin(yawNow - yaw), Math.cos(yawNow - yaw));
      const [x,y,z,w] = body.quaternion;
      const pitch = clamp(2 * (w*x-y*z),-0.28,0.28);
      yaw = snap ? yawNow : yaw + bend * (1 - Math.exp(-dt * (cabin ? 22 : 6.7)));
      rate = snap ? speed : lerp(rate, speed, 1 - Math.exp(-3*dt));
      if (cabin) {
        // Local eye rotates with the sprung cab. Keep the horizon level on a side slope.
        const [a,b,c] = truck.model.eye;
        const tx = 2*(y*c-z*b), ty = 2*(z*a-x*c), tz = 2*(x*b-y*a);
        const ex = p[0] + a + w*tx + y*tz - z*ty;
        const ey = p[1] + b + w*ty + z*tx - x*tz;
        const ez = p[2] + c + w*tz + x*ty - y*tx;
        camera.fov = 63 + 3*rate;
        camera.setPosition(ex,ey,ez);
        camera.lookAt(ex - Math.sin(yaw), ey + pitch*0.87 - 0.088, ez - Math.cos(yaw));
      } else {
        const far = view === 3, near = view === 2;
        const d = far ? 19 : near ? 9.6 : 12.2;
        const tilt = far ? 0.36 : near ? 0.098 : 0.143;
        camera.fov = (far ? 55 : near ? 61 : 52) + 5 * rate;
        const spring = snap ? 1 : 1 - Math.exp(-dt * 9);
        pivot[0] = p[0]; pivot[2] = p[2];
        pivot[1] = lerp(pivot[1], p[1], spring);
        follow.target = pivot;
        follow.yaw = yaw;
        follow.distance = d + rate * 1.05;
        follow.height = far ? 3.1 : near ? 2.15 : 2.14;
        follow.pitch = lerp(follow.pitch, tilt - pitch * 0.62, spring);
        follow.update(snap ? 0 : dt);
      }
      snap = false;
    }
  };
}
