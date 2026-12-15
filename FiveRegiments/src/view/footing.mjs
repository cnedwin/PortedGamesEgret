import { add, axisAngle, dot, fromTo, len, lerp3, mul, qinv, qmul, qrot, slerp, sub, unit } from './rig.mjs';

const UP = [0, 1, 0];
const wrap = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));

/** A short-lived world-space contact for a foot supporting a planted attack or guard. */
export function createFooting(rig) {
  const legs = ['l', 'r'].map((side) => {
    const hip = 'thigh_' + side, knee = 'calf_' + side, ankle = 'foot_' + side, ball = 'ball_' + side;
    return {
      hip, knee, ankle, ball,
      // Bind rotation aligns the generated shoe sole with the ground.
      flat: rig.world(ankle).r,
      floor: .022 + rig.toBody(sub(rig.world(ankle).t, rig.world(ball).t))[1],
      stride: null, last: null,
      lead: rig.dirToRig([side === 'l' ? .34 : -.34, 0, 1]),
      thigh: len(sub(rig.world(knee).t, rig.world(hip).t)),
      shin: len(sub(rig.world(ankle).t, rig.world(knee).t))
    };
  });
  const up = rig.dirToRig(UP);
  const forward = rig.dirToRig([0, 0, 1]);
  const footprints = [[.191,.022,.152], [-.205,.022,-.026]];
  let pivot = null;
  let stance = null;
  let previousYaw = null;
  let weight = 0;

  function solve(leg, ballTarget, ankleRotation, influence, supported) {
    const hip = rig.world(leg.hip);
    const knee = rig.world(leg.knee);
    const ankle = rig.world(leg.ankle);
    const ball = rig.world(leg.ball);
    const ballOffset = qrot(qinv(ankle.r), sub(ball.t, ankle.t));
    const rotation = slerp(ankle.r, ankleRotation, influence);
    const desired = sub(lerp3(ball.t, ballTarget, influence), qrot(rotation, ballOffset));
    const reach = sub(desired, hip.t);
    const distance = len(reach);
    if (distance < 1e-5) return;
    const dir = mul(reach, 1 / distance);
    const d = Math.max(Math.abs(leg.thigh - leg.shin) + 1e-4, Math.min(leg.thigh + leg.shin - 1e-4, distance));
    const kneeAlong = (leg.thigh ** 2 - leg.shin ** 2 + d * d) / (2 * d);
    const kneeOut = Math.sqrt(Math.max(0, leg.thigh ** 2 - kneeAlong ** 2));
    const original = sub(knee.t, hip.t);
    const bend = sub(original, mul(dir, dot(original, dir)));
    const fallback = sub(forward, mul(dir, dot(forward, dir)));
    // For a planted foot the original knee may be behind the new hip-to-ankle
    // line. Use a consistent forward, slightly splayed bend as the load comes on.
    let pole = unit(len(bend) > 1e-5 ? bend : fallback);
    if (supported) {
      const lead = unit(sub(leg.lead, mul(dir, dot(leg.lead, dir))));
      pole = unit(lerp3(pole, lead, influence));
    }
    const kneeGoal = add(mul(dir, kneeAlong), mul(pole, kneeOut));
    rig.setWorld(leg.hip, qmul(fromTo(original, kneeGoal), hip.r));
    const nextKnee = rig.world(leg.knee);
    const nextAnkle = rig.world(leg.ankle);
    const ankleGoal = add(hip.t, mul(dir, d));
    rig.setWorld(leg.knee, qmul(fromTo(sub(nextAnkle.t, nextKnee.t), sub(ankleGoal, nextKnee.t)), nextKnee.r));
    rig.setWorld(leg.ankle, rotation);
  }

  // Bring a stride home with a short transfer of weight. Limit the travel
  // in world space, so changing a clip or dropping a support lock cannot
  // pull a toe across the ground in a single display frame.
  function transfer(leg, origin, inverse, at, rotation, dt, pace, support) {
    const last = leg.last;
    if (last && dt < .1) {
      const delta = sub(at, last);
      const dist = len(delta);
      if (dist < .55 && dist > pace * dt) at = add(last, mul(delta, pace * dt / dist));
    }
    leg.last = at;
    const goal = rig.toRig(qrot(inverse, sub(at, origin)));
    solve(leg, goal, rotation, 1, support);
  }

  // A fast change of facing used to remove both support feet, then plant
  // them again as soon as the camera stopped. Turn about one grounded toe
  // and move only its partner, alternating as the body turns farther.
  function pivotInPlace(origin, facing, dt, yaw, rate) {
    const inverse = qinv(facing);
    const resting = i => add(origin, qrot(facing, footprints[i]));
    if (!pivot || dt > .1) {
      const feet = legs.map((leg, i) => {
        const home = resting(i);
        const fromStride = leg.last && len(sub(leg.last, home)) < .44 && dt < .1;
        return { yaw, at: fromStride ? leg.last : home, settle: fromStride };
      });
      pivot = { feet, swing: null };
    }
    const { feet } = pivot;
    if (!pivot.swing) {
      // As the hips slow, finish the airborne step first. Keep the other
      // foot on its original footprint until it can lift into position.
      let next = -1, priority = 0;
      for (let i = 0; i < 2; i++) {
        const foot = feet[i];
        const lag = Math.abs(wrap(foot.yaw - yaw));
        const error = len(sub(foot.at, resting(i)));
        if (!foot.settle && lag < .18 && error < .06) continue;
        const score = foot.settle ? 1 + foot.at[1] : lag + error;
        if (score > priority) {
          next = i;
          priority = score;
        }
      }
      if (next >= 0) {
        const foot = feet[next];
        pivot.swing = { i: next, yaw: foot.yaw, start: foot.at, phase: 0 };
      }
    }
    const step = pivot.swing;
    if (step) {
      const foot = feet[step.i];
      const frequency = foot.settle ? 10 : Math.min(14, 7 + Math.abs(rate));
      const t = step.phase = Math.min(1, step.phase + dt * frequency);
      const k = t*t*(3 - 2*t);
      foot.yaw = step.yaw + wrap(yaw - step.yaw)*k;
      foot.at = lerp3(step.start, resting(step.i), k);
      foot.at[1] += .032 * Math.sin(Math.PI*t);
      if (t === 1) {
        pivot.swing = null;
        foot.settle = false;
      }
    }
    for (let i = 0; i < 2; i++) {
      const foot = feet[i], leg = legs[i];
      const twist = wrap(foot.yaw - yaw);
      if (Math.abs(twist) > .72 || Math.hypot(foot.at[0]-origin[0], foot.at[2]-origin[2]) > .48) {
        // An abrupt reversal can outrun a step. Keep each knee on its
        // own side and allow the sole to roll instead of crossing legs.
        foot.yaw = yaw + Math.min(.72, Math.abs(twist))*Math.sign(twist);
        foot.at = add(origin, qrot(axisAngle(UP, foot.yaw), footprints[i]));
      }
      if (step?.i !== i) foot.at[1] = .022;
      const rotation = qmul(axisAngle(up, wrap(foot.yaw - yaw)), leg.flat);
      transfer(leg, origin, inverse, foot.at, rotation, dt, 3, true);
    }
  }

  // Lock only during the support phase. A low toe on a swinging leg is
  // insufficient: the heel must also be down and the foot decelerating.
  function stride(origin, facing, dt, vx, vz) {
    const inverse = qinv(facing);
    const speed = Math.hypot(vx, vz);
    for (const leg of legs) {
      const ankle = rig.toBody(rig.world(leg.ankle).t);
      const ball = rig.toBody(rig.world(leg.ball).t);
      const now = add(origin, qrot(facing, ball));
      const last = leg.stride;
      const drift = last ? Math.hypot(now[0] - last.x, now[2] - last.z) : Infinity;
      const ground = ankle[1] + origin[1] - leg.floor;
      const down = ground < .076 && now[1] < .18 && drift < .001 + dt * (last?.pivot ? 1.8 : .84);
      // The first measured contact is often the heel. Project a small
      // fraction of the stride into its foot-flat point.
      const lead = Math.min(.067, .105 / speed);
      const anchor = last?.pivot ?? [now[0] + lead * vx, now[1], now[2] + lead * vz];
      const slip = Math.hypot(now[0] - anchor[0], now[2] - anchor[2]);
      // Release a large stride gradually. Avoid taking a second footprint in
      // the same roll from heel to toe.
      const hold = down && slip < .21;
      const k = 1 - Math.exp(-dt * (hold ? 32 : 55));
      const old = last?.weight ?? 0;
      const amount = old + ((hold ? 1 : 0) - old) * k;
      const at = hold || amount > .1 ? anchor : null;
      leg.stride = { x: now[0], z: now[2], pivot: at, weight: amount };
      const contact = at && amount > .04;
      const goal = contact ? lerp3(now, [at[0], .022, at[2]], amount) : now;
      const pace = 2.5 + 1.58 * speed;
      if (!contact && (!leg.last || len(sub(goal,leg.last)) <= pace*dt)) leg.last = goal;
      else {
        const raw = rig.world(leg.ankle).r;
        const rot = contact ? slerp(raw, leg.flat, amount) : raw;
        transfer(leg, origin, inverse, goal, rot, dt, pace, contact && amount > .5);
      }
    }
  }

  return function plant({ x, z, yaw, lift, dt, speed, active, grounded, duel = false, vx = 0, vz = 0 }) {
    const rate = previousYaw === null || dt <= 0 ? 0 : wrap(yaw - previousYaw) / dt;
    const turn = Math.abs(rate);
    previousYaw = yaw;
    if (!duel || !grounded || speed < .23 || turn > 2.5) {
      for (const leg of legs) leg.stride = null;
    }
    if (!duel || !grounded || speed >= .23) pivot = null;
    if (!duel || !grounded) for (const leg of legs) leg.last = null;
    if (!grounded) {
      stance = null;
      weight = 0;
      return;
    }
    const origin = [x, lift, z];
    const facing = axisAngle(UP, yaw);
    if (duel) {
      stance = null;
      weight = 0;
      if (speed < .23) pivotInPlace(origin, facing, dt, yaw, rate);
      else stride(origin, facing, dt, vx, vz);
      return;
    }
    const canPlant = active && speed < .23 && turn < 1.25;
    if (!stance && canPlant) {
      const samples = legs.map((leg) => rig.toBody(rig.world(leg.ball).t));
      const base = Math.min(samples[0][1], samples[1][1]);
      const contacts = legs.flatMap((leg, i) => {
        const p = samples[i];
        if (p[1] - base > 0.045) return [];
        const at = add(origin, qrot(facing, p));
        at[1] = Math.max(0, at[1]);
        return [{ leg, at, rotation: rig.world(leg.ankle).r }];
      });
      stance = { x, z, yaw, contacts };
    }
    if (!stance) return;
    const angle = wrap(stance.yaw - yaw);
    const hold = canPlant && Math.abs(angle) < 0.24 && Math.hypot(x - stance.x, z - stance.z) < 0.075;
    weight += ((hold ? 1 : 0) - weight) * (1 - Math.exp(-dt * (hold ? 32 : 40)));
    if (weight < 0.015 && !hold) {
      stance = null;
      return;
    }
    const inverse = qinv(facing);
    const ankleTurn = axisAngle(up, angle);
    for (const { leg, at, rotation } of stance.contacts) {
      const goal = rig.toRig(qrot(inverse, sub(at, origin)));
      solve(leg, goal, qmul(ankleTurn, rotation), weight, false);
    }
  };
}
