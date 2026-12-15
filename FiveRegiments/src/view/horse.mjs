// The war horse as the picture shows it: a rigged, generated model (barding, saddle and bridle are part of it) whose
// legs are moved here by gait — a four-beat walk, a two-beat trot and a gallop, each with its own footfalls, stride
// and swing — with the body pitching and rising over them, the head nodding, rearing when struck hard, and falling
// when killed. It reads the fight's horse each frame and never changes it. `seat()` tells the rider where the saddle is.
import { Mesh3D, Object3D } from '@egret/engine/world3d';
import { axisAngle, qinv, qmul, qrot } from './rig.mjs';
import { createHorseIdlePitch } from './locomotion-blend.mjs';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/** Model units: the horse stands 0.84 tall to the top of its plume and faces −Z. */
const MODEL = { height: 0.84, seat: [0, 0.6, 0.1] };
/** Metres from the ground to the top of the plume. */
export const HORSE_HEIGHT = 1.9;

// Each leg from the hip down: the bones that swing it, and where in the stride cycle it is (0..1) for each gait.
const LEGS = [
  { name: 'foreL', bones: ['tripo::Spine_4', 'tripo::0_Left_Limb_0', 'tripo::0_Left_Limb_1', 'tripo::0_Left_Limb_2'], fore: true },
  { name: 'foreR', bones: ['bone_12', 'tripo::0_Right_Limb_0', 'tripo::0_Right_Limb_1', 'tripo::0_Right_Limb_2'], fore: true },
  { name: 'hindL', bones: ['bone_17', 'tripo::1_Left_Limb_0', 'tripo::1_Left_Limb_1'], fore: false },
  { name: 'hindR', bones: ['bone_20', 'tripo::1_Right_Limb_0'], fore: false }
];
// Footfalls: when in the cycle each leg leaves the ground. Walk: four beats. Trot: diagonal pairs. Gallop: rotary.
const GAITS = {
  walk: { foreL: 0.25, foreR: 0.75, hindL: 0.0, hindR: 0.5, stride: 1.5, support: 0.53, lift: 0.105, pitch: 0.012, bob: 0.018 },
  trot: { foreL: 0.0, foreR: 0.5, hindL: 0.5, hindR: 0.0, stride: 2.55, support: 0.34, lift: 0.18, pitch: 0.02, bob: 0.032 },
  gallop: { foreL: 0.58, foreR: 0.68, hindL: 0.0, hindR: 0.1, stride: 4.4, support: 0.204, lift: 0.25, pitch: 0.066, bob: 0.055 }
};

/**
 * A horse in `world`: `body` is the loaded model (its scene). `update(horse, dt, stun)` follows the fight's horse;
 * `seat()` gives the saddle's place and heading in the world for the rider.
 */
export function createHorse({ body, world }) {
  const holder = new Object3D();
  holder.name = 'horse';
  const inner = new Object3D();
  holder.addChild(inner);
  inner.addChild(body.scene);
  world.addChild(holder);
  const scale = HORSE_HEIGHT / MODEL.height;
  inner.setScale(scale, scale, scale);
  // The model faces −Z; the fight's heading 0 is +Z.
  inner.setRotation(0, Math.PI, 0);
  body.scene.traverse((n) => {
    if (n instanceof Mesh3D) {
      n.castShadow = true;
      n.receiveShadow = true;
      n.frustumCulled = false;
    }
  });
  const nodes = new Map();
  body.scene.traverse((n) => n.name && nodes.set(n.name, n));
  // Rest turns, and each bone's parent turn in the model's own space, so a swing about the model's side-to-side axis
  // can be written into each bone's local turn.
  const rest = new Map(),
    axisIn = new Map();
  const worldTurn = (node) => {
    let q = [0, 0, 0, 1];
    const chain = [];
    for (let n = node; n && n !== body.scene; n = n.parent) chain.unshift(n);
    for (const n of chain) q = qmul(q, Array.from(n.quaternion));
    return q;
  };
  const side = [1, 0, 0];
  for (const leg of LEGS)
    for (const name of leg.bones) {
      const node = nodes.get(name);
      if (!node) continue;
      rest.set(name, Array.from(node.quaternion));
      axisIn.set(name, qrot(qinv(worldTurn(node.parent)), side));
    }
  const spine = ['tripo::Spine_0', 'tripo::Spine_1', 'tripo::Spine_2', 'tripo::Spine_3'].map((n) => nodes.get(n)).filter(Boolean);
  const neck = nodes.get('tripo::Head_0'),
    poll = nodes.get('tripo::Head_2'),
    root = nodes.get('tripo::Root');
  for (const n of [...spine, neck, poll, root].filter(Boolean)) {
    rest.set(n.name, Array.from(n.quaternion));
    axisIn.set(n.name, qrot(qinv(worldTurn(n.parent)), side));
  }
  const rootRest = root ? Array.from(root.position) : [0, 0, 0];

  const turnBone = (name, angle) => {
    const node = nodes.get(name),
      q0 = rest.get(name),
      axis = axisIn.get(name);
    if (!node || !q0) return;
    const q = qmul(axisAngle(axis, angle), q0);
    node.setQuaternion(q[0], q[1], q[2], q[3]);
  };

  const idleHead = createHorseIdlePitch();
  const state = { phase: 0, mix: { walk: 1, trot: 0, gallop: 0 }, rein: 0, rear: 0, fall: 0, fallSide: 1, lean: 0 };

  // Use the sole centres of the actual skin, not the ankle pivots. Both hind
  // soles are rigidly skinned to the shank. Only the left has an extra joint.
  // The shared virtual hinge keeps the two sides moving symmetrically.
  holder.updateWorldMatrices(true);
  const legs = LEGS.map((leg) => {
    const bones = leg.bones.map((name) => nodes.get(name));
    const [hip, , , ankle] = bones;
    const hinge = bones[leg.fore ? 2 : 1];
    const a = hip.getWorldPosition(),
      b = hinge.getWorldPosition();
    const sole = (leg.fore ? 0.179 : -0.345) * scale;
    const c = ankle ? ankle.getWorldPosition() : [0, 0, sole];
    const length = (a, b) => Math.hypot(b[2] - a[2], a[1] - b[1]);
    const angle = (a, b) => Math.atan2(b[2] - a[2], a[1] - b[1]);
    return {
      ...leg,
      hip,
      hinge,
      ankle,
      sole,
      rest: Array.from(hinge.position),
      hipRest: Array.from(hip.position),
      l1: length(a, b),
      l2: length(b, c),
      a1: angle(a, b),
      a2: angle(b, c),
      toeY: c[1],
      toeZ: sole - c[2],
      anchor: [0, 0],
      planted: false
    };
  });
  const point = [0, 0, 0],
    local = [0, 0, 0];

  function stepLeg(leg, h, dt, gait, moving, tuck, bodyPitch) {
    const { hip, hinge, ankle, sole, l1, l2, a1, a2 } = leg;
    if (!moving && !tuck && state.rear < 1e-4 && !state.fall) {
      hip.setPosition(...leg.hipRest);
      hinge.setPosition(...leg.rest);
      for (const name of leg.bones) turnBone(name, 0);
      leg.drawZ = sole;
      leg.drawY = 0;
      leg.planted = false;
      leg.gait = gait;
      return;
    }
    const run = GAITS[gait],
      phase = (state.phase - run[leg.name] + 1) % 1;
    const air = 1 - run.support,
      k = Math.min(1, phase / air);
    const travel = run.stride * run.support;
    // End each flight with the negative ground velocity. The tangent is
    // continuous at landing. A planted foot keeps its world-space target.
    const swing = phase < air;
    const edge = k * (1 - k);
    const float = 4 * edge * (1 - Math.exp(-16 * edge));
    const z = swing
      ? travel * (ease(k) - 0.5) - run.stride * air * edge * (1 - 2 * k) * Math.exp(-6 * edge)
      : 0.5 * travel - run.stride * (phase - air);
    const sin = Math.sin(h.face ?? 0),
      cos = Math.cos(h.face ?? 0);
    const grounded = 1 - ease(state.rear) - state.fall;
    const stride = moving * clamp(grounded, 0, 1);
    const mix = 1 - Math.exp(-dt * 20);
    let forward = sole + z * stride;
    const plant = !swing && stride > 0.98 && tuck < 0.001;
    if (plant && leg.planted) {
      const locked = (leg.anchor[0] - h.x) * sin + (leg.anchor[1] - h.z) * cos;
      if (Math.abs(locked - forward) < 0.14) forward = locked;
    }
    if (plant) {
      leg.anchor[0] = h.x + sin * forward;
      leg.anchor[1] = h.z + cos * forward;
    }
    leg.planted = plant;
    const lift = float * run.lift * stride;
    const blend = leg.gait !== gait;
    if (blend) leg.fade = 1;
    leg.gait = gait;
    leg.fade = (leg.fade ?? 0) * (1 - mix);
    if (leg.drawZ != null && leg.fade > 0.001) {
      forward += (leg.drawZ - forward) * leg.fade;
    }
    if (leg.drawZ != null && dt > 0) forward = clamp(forward, leg.drawZ - dt * 10, leg.drawZ + dt * 10);
    leg.drawZ = forward;
    leg.drawY = lift + ((leg.drawY ?? lift) - lift) * leg.fade;
    const height = leg.drawY + tuck * 0.22;
    const alpha = leg.fore ? (-0.5 * leg.drawY) / run.lift - 0.86 * tuck : 0;
    hip.setPosition(...leg.hipRest);
    const a = hip.getWorldPosition(point);
    // Local sagittal coordinates relative to the current shoulder or hip.
    const az = (a[0] - h.x) * sin + (a[2] - h.z) * cos;
    let dz = forward - az + (leg.fore ? 0.22 : -0.16) * tuck;
    let drop = a[1] - (h.air ?? 0) - height;
    if (leg.fore) {
      dz -= leg.toeY * Math.sin(alpha) + leg.toeZ * Math.cos(alpha);
      drop -= leg.toeY * Math.cos(alpha) - leg.toeZ * Math.sin(alpha) + 0.088 * Math.abs(Math.sin(alpha));
    }
    let upper, lower;
    // The hind hoof rolls with the shin. Account for the lowest point of
    // its sole on every solve, including the full extension of the stride.
    let contact = 0;
    for (let pass = 0; pass < (leg.fore ? 1 : 4); pass++) {
      const y = drop - contact;
      const d = Math.max(0.1, Math.hypot(dz, y));
      const angle = Math.atan2(dz, y);
      const extent = l1 + l2;
      // Avoid a hard angular corner as the nearly straight leg changes
      // from compression to extension.
      const reach = Math.min(extent, d) - 0.013 * Math.log1p(Math.exp(-Math.abs(extent - d) / 0.013));
      const bend = Math.acos(clamp((reach * reach + l1 * l1 - l2 * l2) / (2 * l1 * reach), -1, 1));
      upper = angle + bend;
      lower = angle - Math.asin(clamp((l1 / l2) * Math.sin(bend), -1, 1));
      if (!leg.fore) contact = 0.088 * Math.abs(Math.sin(lower - a2));
    }
    const u = upper - a1,
      v = lower - a2;
    const rear = ease(state.rear);
    const free = Math.max(state.fall, leg.fore ? rear : 0);
    turnBone(hip.name, (u - bodyPitch) * (1 - free) + (leg.fore ? 0.72 : 0) * free);
    turnBone(hinge.name, (v - u) * (1 - free) - (leg.fore ? 0.94 : 0) * free);
    if (ankle) turnBone(ankle.name, (alpha - v) * (1 - free) + 0.34 * free);
    // Reach is just short of the floor at full extension. The upper leg
    // absorbs that difference through its skinned joint, never a gap at
    // the hoof or a whole-body correction that would displace the rider.
    if (free >= 0.999) hinge.setPosition(...leg.rest);
    else {
      const along = dz - l2 * Math.sin(lower);
      const y = a[1] - drop + contact + l2 * Math.cos(lower);
      // Let the scapula/pelvis glide over the barrel as a leg reaches.
      // The saddle remains tied to the original spine.
      const dzShift = (along - l1 * Math.sin(upper)) * 0.63 * (1 - free);
      const dyShift = (y - a[1] + l1 * Math.cos(upper)) * 0.63 * (1 - free);
      hip.parent.worldToLocal(local, [a[0] + sin * dzShift, a[1] + dyShift, a[2] + cos * dzShift]);
      hip.setPosition(...local);
      hinge.parent.worldToLocal(local, [a[0] + sin * along, y, a[2] + cos * along]);
      const carry = free ? 1 - (1 - free) ** 4 : 0;
      hinge.setPosition(
        local[0] + carry * (leg.rest[0] - local[0]),
        local[1] + carry * (leg.rest[1] - local[1]),
        local[2] + carry * (leg.rest[2] - local[2])
      );
    }
  }

  return {
    holder,
    /** Follow the fight's horse for one frame. `stun` is its rider's stagger (a rear), if any. */
    update(h, dt, { rearing = false } = {}) {
      const pace = h.speed ?? 0;
      const tuck = (h.air ?? 0) / 0.59;
      const speed = Math.abs(pace);
      // Which gait, by pace: walk below 3 m/s, trot to 6.5, gallop above.
      const want = { walk: speed < 3 ? 1 : 0, trot: speed >= 3 && speed < 6.6 ? 1 : 0, gallop: speed >= 6.6 ? 1 : 0 };
      for (const k of Object.keys(state.mix)) state.mix[k] += (want[k] - state.mix[k]) * (1 - Math.exp(-dt * 6));
      const stride =
        GAITS.walk.stride * state.mix.walk + GAITS.trot.stride * state.mix.trot + GAITS.gallop.stride * state.mix.gallop;
      const moving = clamp(speed / 0.6, 0, 1);
      // Keep walking in reverse while the horse faces forward. Shorter steps and a tucked head show rein pressure.
      state.rein += (clamp(-pace / 0.48, 0, 1) - state.rein) * (1 - Math.exp(-dt * 8));
      const phase = state.phase + (dt * pace) / stride;
      state.phase = phase - Math.floor(phase);
      // The body over the legs: a gallop rocks it, every gait lifts it twice a stride.
      const g = state.mix;
      const pitchAmp = GAITS.walk.pitch * g.walk + GAITS.trot.pitch * g.trot + GAITS.gallop.pitch * g.gallop;
      const bobAmp = GAITS.walk.bob * g.walk + GAITS.trot.bob * g.trot + GAITS.gallop.bob * g.gallop;
      const rock = Math.sin(state.phase * Math.PI * 2) * pitchAmp * moving;
      const bob = (Math.abs(Math.sin(state.phase * Math.PI * 2)) - 1.35) * bobAmp * moving;
      // A hard blow makes it rear; a killed horse goes down on its side.
      state.rear += ((rearing ? 1 : 0) - state.rear) * (1 - Math.exp(-dt * (rearing ? 7 : 4)));
      if (!h.alive) state.fall = Math.min(1, state.fall + dt * 1.4);
      if (root) {
        const p = [rootRest[0], rootRest[1] + bob / scale, rootRest[2]];
        root.setPosition(p[0], p[1], p[2]);
      }
      turnBone('tripo::Spine_0', -rock * 0.5);
      // The neck and poll share the nod. The saddle stays on the spine.
      const breath = idleHead(speed, h.alive, rearing || state.rear > 0.02, dt);
      const nod =
        rock * 0.95 + Math.sin(state.phase * Math.PI * 4) * 0.025 * moving + state.rear * 0.2 - state.rein * 0.075 + breath;
      turnBone('tripo::Head_0', nod * 0.65);
      turnBone('tripo::Head_2', nod * 0.35);
      // The whole horse: heading, the rear (up about the hind feet), the fall (over onto its side).
      const yaw = h.face ?? 0;
      const rearAngle = ease(state.rear) * 0.55 + rock * 0.4 + (h.tilt ?? 0);
      const fallAngle = ease(state.fall) * 1.45;
      const q = qmul(
        qmul(axisAngle([0, 1, 0], yaw), axisAngle([1, 0, 0], -rearAngle)),
        axisAngle([0, 0, 1], fallAngle * state.fallSide)
      );
      holder.setQuaternion(q[0], q[1], q[2], q[3]);
      // Rearing lifts it about the hind feet, which stand about a metre behind the middle.
      const back = 1.0;
      // Down on its side its barrel lies about half its width off the ground.
      holder.setPosition(
        h.x - Math.sin(yaw) * back * (1 - Math.cos(rearAngle)),
        (h.air ?? 0) + Math.sin(rearAngle - (h.tilt ?? 0)) * back + Math.sin(fallAngle) * 0.42,
        h.z - Math.cos(yaw) * back * (1 - Math.cos(rearAngle))
      );
      const gait = want.walk ? 'walk' : want.trot ? 'trot' : 'gallop';
      for (const leg of legs) stepLeg(leg, h, dt, gait, moving, tuck, rearAngle + (leg.fore ? -0.5 * rock : 0));
      state.yaw = yaw;
      state.lean = rock;
    },
    /** The saddle's seat: its place in the world and the horse's heading, for the rider. */
    seat() {
      const spineNode = spine[2] ?? spine[0];
      const at = spineNode ? spineNode.localToWorld([0, 0, 0], [0, 0, 0]) : holder.position;
      // The bone runs along the back below the saddle; the seat is a little above it and a hand forward.
      const yaw = state.yaw ?? 0;
      return {
        at: [at[0] + Math.sin(yaw) * 0.08, at[1] + 0.06 * scale, at[2] + Math.cos(yaw) * 0.08],
        lean: state.lean,
        rear: state.rear,
        fall: state.fall
      };
    },
    dispose() {
      holder.removeFromParent();
    }
  };
}
