// Per-wheel grip and rolling resistance for the six-wheel Vehicle3D. No position
// correction or scripted yaw: the engine owns suspension, contact and momentum.
import { FORD, ROAD_HALF_WIDTH, legAt } from '../world/route.mjs';

const surfaces = {
  dirt: { grip: 1.19, drive: 1, speed: 17.5 },
  gravel: { grip: 0.95, drive: 0.94, speed: 16.6 },
  bridge: { grip: 0.92, drive: 0.91, speed: 16 },
  verge: { grip: 0.67, drive: 0.68, speed: 11 },
  snow: { grip: 0.62, drive: 0.78, speed: 13.9 }
};
const gears = ['1', '2', '3', '4', '5'];
const clamp = x => Math.min(1, Math.max(0, x));

export function createDriveState(tyres = 'trail') {
  return {
    tyres, surface: 'dirt', depth: 0, slip: 0, kmh: 0, gear: 'N', braking: false,
    reverseWait: 0, pedal: 0, rack: 0
  };
}

// Static fallback for the small, renderer-free simulation. In game the water
// mesh samples its actual moving surface at each grounded tyre.
export function fordDepth(x, y, z) {
  return Math.abs(z - FORD.z(x)) < FORD.halfWidth && Math.abs(x - 71) < 180 ? Math.max(0, FORD.y - y) : 0;
}

function contact(truck, depthAt) {
  const { vehicle, driveState: state } = truck;
  const mud = state.tyres === 'mud', winter = state.tyres === 'snow';
  const leg = legAt(truck.s), snow = leg === 2;
  const softSide = truck.shoulder > ROAD_HALF_WIDTH;
  const road = snow ? 'snow' : softSide ? 'verge' : leg === 1 ? 'gravel' : 'dirt';
  const base = surfaces[road];
  const suited = (snow && winter) || (softSide && mud && !snow);
  const rolling = suited ? 1.17 : mud ? 0.92 : winter ? 0.95 : 1;
  const grip = base.grip * (suited ? 1.45 : 1);
  let depth = 0, submerged = 0, planks = 0;
  for (const wheel of vehicle.wheels) {
    const c = wheel.contact;
    const bridge = wheel.grounded && wheel.ground?.userData?.kind === 'bridge';
    const wet = wheel.grounded ? depthAt(c[0], c[1], c[2]) : 0;
    depth = Math.max(depth, wet);
    submerged += Math.min(1, wet / 0.8);
    if (bridge) planks++;
    const local = bridge ? surfaces.bridge.grip : wet > 0.04 ? (mud ? 0.96 : 0.66) : grip;
    wheel.grip = local * (wheel.steered ? 1 : 1.12);
  }
  state.surface = depth > 0.04 ? 'ford' : planks ? 'bridge' : road;
  state.depth = depth;
  // Drag builds while axles enter the water and fades as each leaves. Preserve
  // crawling torque; a truck stopped midstream must be able to drive back out.
  const wet = submerged / vehicle.wheels.length;
  const immersed = wet * (mud ? 0.27 : 0.47);
  const drag = wet * clamp(Math.abs(vehicle.speed) / 13) ** 2 * (mud ? 0.59 : 0.8);
  const scale = planks ? surfaces.bridge.drive : base.drive * rolling;
  // The two followers need a small reserve to close the gap after a bend.
  const limit = planks ? surfaces.bridge.speed : base.speed * Math.sqrt(rolling);
  vehicle.topSpeed = limit + (truck.index ? 1.35 : 0);
  return { torque: scale * (1 - immersed), drag };
}

/** Pedals interpolate only on application, never on emergency release. */
export function applyDrive(truck, dt, depthAt, capacity) {
  const { vehicle: v, driveState: state } = truck;
  const { torque, drag } = contact(truck, depthAt);
  const speed = Math.abs(v.speed);
  let power = v.throttle, braking = v.brake;
  if (power < 0 && braking === 0) {
    state.reverseWait = speed < 0.45 || v.speed < 0 ? state.reverseWait + dt : 0;
    if (state.reverseWait < 0.24) braking = 1;
  } else {
    state.reverseWait = 0;
    if (power > 0 && v.speed < -0.4) braking = 1;
  }
  if (braking > 0) power = 0;
  const holding = !power && speed < 0.6;
  if (holding) braking = 1;
  if (Math.sign(power) !== Math.sign(state.pedal)) state.pedal = 0;
  if (Math.abs(power) > Math.abs(state.pedal)) state.pedal += (power - state.pedal) * (1 - Math.exp(-dt * 15));
  else state.pedal = power;

  // A short rack on hairpins, progressively smaller steering lock at speed.
  // Shape the centre of the touch slider gently but preserve its full travel.
  const fast = clamp((speed - 4) / 13);
  v.maxSteer = 0.56 - 0.32 * fast;
  const target = v.steering * (1 - (1 - Math.abs(v.steering)) * (0.14 + fast * 0.12));
  const rate = Math.abs(target) < Math.abs(state.rack) || state.rack * target < 0 ? 22 : 14;
  state.rack += (target - state.rack) * (1 - Math.exp(-dt * rate));
  v.steering = Math.abs(state.rack) < 0.003 ? 0 : state.rack;
  const empty = 1 - truck.cargo / capacity;
  v.engineForce = truck.chassis.mass * (6.6 + empty * 1.2) * torque * (1 - 0.5 * fast);
  v.brakeForce = truck.chassis.mass * (10.8 + empty * 1.4);
  if (state.pedal < 0) v.topSpeed = 5;
  v.rollInfluence = 0.39 - empty * 0.1;
  v.throttle = state.pedal * (1 - (truck.drag ?? 0));
  v.brake = Math.max(braking, drag, !power && speed > 0.1 ? 0.022 : 0);
  v.update(dt);

  const r = truck.chassis.rotation, vel = truck.chassis.linearVelocity;
  // The wheel solver brakes existing motion. On a slope it still creeps
  // during the next gravity step. Supply the remaining static friction only
  // with all axles grounded, so no throttle or airborne grip is faked.
  if (holding && r[4] > 0.8 && Math.abs(r[5]) > 0.01 && v.groundedWheels === v.wheels.length) {
    const impulse = truck.chassis.mass * 9.81 * dt * r[5] * 0.6;
    truck.chassis.applyImpulse(r[2] * impulse, r[5] * impulse, r[8] * impulse);
  }
  const lateral = vel[0] * r[0] + vel[1] * r[3] + vel[2] * r[6];
  state.slip = clamp(Math.abs(lateral) / Math.max(1.5, speed * 0.3));
  state.kmh = v.speed * 3.6;
  state.gear = state.pedal < 0 || v.speed < -0.45 ? 'R' : !power && speed < 0.2 ? 'N' : gears[Math.min(4, Math.floor(speed / 3.8))];
  state.braking = braking > 0.05;
  truck.model.poseWheels(v);
  truck.model.instruments(state, v.steering);
}
