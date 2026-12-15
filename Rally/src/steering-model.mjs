// The wheel, rear tyres and suspension share the simulation clock. Positive
// steering and yaw turn right, which decreases the track's heading angle.
import { DRIVE } from './data.mjs';
import { wrapAngle } from './track.mjs';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const ease = (a, b, rate, dt) => b + (a - b) * Math.exp(-rate * dt);

// A light return towards the local road tangent after a deliberate turn.
// Aim along the current lane, biasing inwards only near the verge. Decay
// after the driver's last input so this cannot steer an unattended lap.
function releaseAssist(kart, track, controls, steer, dt) {
  kart.assisting = false;
  if (!controls.assist || controls.brake || !controls.throttle || controls.drift || kart.drifting ||
      kart.airborne || kart.spin || kart.cloud || kart.stall || kart.speed < 8) {
    kart.assistTime = 0;
    return steer;
  }
  if (steer !== 0) {
    kart.assistTime = 1;
    return steer;
  }
  kart.assistTime = Math.max(0, kart.assistTime - dt);
  if (!kart.assistTime) return 0;
  const station = kart.station;
  const target = (station + Math.round(kart.speed * 0.26 / track.step)) % track.count;
  const error = wrapAngle(kart.heading - track.heading[target]);
  if (Math.abs(error) > 0.9) return 0;
  const margin = track.halfWidth[station] - 3;
  const edge = kart.lateral - clamp(kart.lateral, -margin, margin);
  const correction = clamp(1.85 * error - 0.07 * edge, -0.30, 0.30) * Math.min(1, 2 * kart.assistTime);
  kart.assisting = Math.abs(correction) > 0.025;
  return kart.assisting ? correction : 0;
}

// At full counter-lock the kart can run a very wide arc while keeping the
// rear tyres sliding. The inverse lets rivals use the same wheel travel.
const neutral = 0.36, open = 0.33, tighten = 0.72;
export function driftWheel(wheel, direction) {
  const diff = wheel * direction * 0.86 - neutral;
  return direction * clamp(diff / (diff < 0 ? open : tighten), -1, 1);
}

export function steerKart(kart, track, controls, speed, free, dt) {
  const { tuning, drifting, driftDir } = kart;
  const pace = clamp(Math.abs(speed) / tuning.topSpeed, 0, 1.3);
  let command = free ? controls.steer : 0;
  if (kart.human) command = releaseAssist(kart, track, controls, command, dt);

  // Fast steering reversal, lighter initial turn-in at speed, and prompt
  // self-centring. The wheel itself drives the yaw as well as the animation.
  const reversing = command * kart.steer < 0;
  const returning = Math.abs(command) < Math.abs(kart.steer);
  const rate = reversing ? 39 : returning ? 26 + 8 * pace : 16 - 5 * pace;
  kart.steer = ease(kart.steer, command, rate, dt);
  if (!command && Math.abs(kart.steer) < 0.001) kart.steer = 0;

  const rolling = Math.max(clamp(Math.abs(speed) / 9, 0, 1), free && (controls.throttle || controls.brake) ? 0.4 : 0);
  const normal = kart.steer * rolling * (1 - 0.17 * pace) * (speed < -0.5 ? -1 : 1);
  kart.driftBlend = ease(kart.driftBlend, drifting ? 1 : 0, drifting ? 13 : 23, dt);
  const lock = kart.steer * driftDir;
  kart.counterSteer = drifting ? Math.max(0, -lock) : 0;
  let yaw = normal * tuning.turnRate;
  if (drifting) {
    const arc = driftDir * (neutral + lock * (lock < 0 ? open : tighten));
    yaw += (arc * tuning.turnRate - yaw) * kart.driftBlend;
  } else if (free && kart.driftBlend > 0.001 && speed > 0) {
    // As the rear tyres hook up, unwind part of the slip angle towards
    // the true direction of travel. Leave a held turn under driver control.
    yaw += clamp(Math.atan2(kart.slip, speed) * 10, -2, 2) * kart.driftBlend * (1 - Math.abs(command));
  }
  return kart.airborne ? yaw * 0.45 : yaw;
}

export function tyreGrip(kart, riding) {
  const road = DRIVE.grip + (DRIVE.driftGrip - DRIVE.grip) * kart.driftBlend;
  const surface = riding ? 1 : kart.mud ? DRIVE.mudGrip : kart.grass ? 0.72 : 1;
  return (kart.airborne ? DRIVE.airGrip : road) * surface;
}

// Project measured acceleration onto the chassis. A bump or a real slide
// transfers weight differently from simply turning the steering wheel.
export function suspension(kart, prevX, prevZ, fx, fz, dt) {
  const ax = (kart.vx - prevX) / dt, az = (kart.vz - prevZ) / dt;
  const load = kart.airborne ? 0 : clamp((az * fx - ax * fz) / 50, -1, 1);
  const pitch = kart.airborne ? 0 : clamp((ax * fx + az * fz) / 36, -1, 1);
  kart.roll = ease(kart.roll, load, 10, dt);
  kart.pitch = ease(kart.pitch, pitch, 11, dt);
}
