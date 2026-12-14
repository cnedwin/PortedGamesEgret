import {
  AnimationClip3D, Bone3D, Object3D, quatFromEuler, quatMultiply, quatNormalize, vec3TransformQuat,
} from '@egret/engine/world3d';

export const TAU = 2 * Math.PI;
export const sides = [-1, 1];
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const mix = (a, b, k) => add(a, mul(sub(b, a), k));
export const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0],
];
export const rotate = (a, q) => vec3TransformQuat([], a, q);
export const turn = (x = 0, y = 0, z = 0) => quatFromEuler([], x, y, z);
const product = (a, b) => quatMultiply([], a, b);
const inverse = q => [-q[0], -q[1], -q[2], q[3]];
const zero = [0, 0, 0], one = [1, 1, 1], identity = [0, 0, 0, 1];

export function smooth(x) {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
}

// The battle view seeks the attack clip directly. Keep contact as an explicit
// key even for the long spider attack, with a later peak for trailing parts.
function motion(name, t) {
  const phase = t * TAU, wave = Math.sin(phase);
  const ramp = (a, b) => smooth((t - a) / (b - a));
  const pulse = (a, b, c, d) => ramp(a, b) * (1 - ramp(c, d));
  const attack = name.startsWith('attack');
  return {
    name, t, phase, wave,
    breathe: name === 'idle' ? wave : 0,
    walk: +(name === 'walk'),
    prep: attack ? pulse(0, .18, .22, .43) : 0,
    strike: attack ? pulse(.22, .46, .46, .92) : 0,
    follow: attack ? pulse(.38, .57, .57, 1) : 0,
    hit: name === 'hit' ? pulse(0, .24, .24, .87) : 0,
    jolt: name === 'hit' ? pulse(.09, .33, .33, 1) : 0,
    dodge: name === 'dodge' ? pulse(0, .4, .49, 1) : 0,
    guard: name === 'guard' ? pulse(0, .32, .72, 1) : 0,
    fall: name === 'defeat' ? ramp(.08, .78) : 0,
    drop: name === 'defeat' ? pulse(.45, .78, .78, 1) : 0,
  };
}

// Solve the two moving segments in the plane of the foot and knee. Derive
// the bend direction from the actual sculpt, including splayed and reversed
// knees. Only run during key baking. No IK or actor callback at render time.
function aim(a, b) {
  const u = unit(a), v = unit(b);
  return quatNormalize([], [...cross(u, v), 1 + dot(u, v)]);
}

function frame(bones) {
  const poses = bones.map(b => ({ position: b.local, quaternion: identity, scale: one }));
  const origin = { world: zero, rotation: identity };
  function world(b) {
    if (!b) return origin;
    const pose = poses[b.i];
    if (!pose.world) {
      const parent = world(b.parent);
      pose.world = add(parent.world, rotate(pose.position, parent.rotation));
      pose.rotation = product(parent.rotation, pose.quaternion);
    }
    return pose;
  }
  function pose(b, angles, offset, scale) {
    const state = poses[b.i];
    if (angles) state.quaternion = turn(...angles);
    if (offset) state.position = add(b.local, offset);
    if (scale) state.scale = scale;
  }
  function plant(foot, offset, angles) {
    const knee = foot.parent, hip = knee.parent;
    const parent = world(hip.parent);
    const start = add(parent.world, rotate(hip.local, parent.rotation));
    const reach = sub(add(foot.p, offset), start), axis = unit(reach);
    const a = Math.hypot(...knee.local), b = Math.hypot(...foot.local);
    const length = Math.min(a + b - .00001, Math.max(Math.abs(a - b) + .00001, Math.hypot(...reach)));
    const along = (length * length + a * a - b * b) / (2 * length);
    const rest = unit(sub(foot.p, hip.p));
    const pole = sub(knee.local, mul(rest, dot(rest, knee.local)));
    const bend = unit(sub(pole, mul(axis, dot(axis, pole))));
    const upper = add(mul(axis, along), mul(bend, Math.sqrt(Math.max(0, a * a - along * along))));
    const lower = sub(mul(axis, length), upper);
    const hipQ = aim(knee.local, rotate(upper, inverse(parent.rotation)));
    const thigh = product(parent.rotation, hipQ);
    const kneeQ = aim(foot.local, rotate(lower, inverse(thigh)));
    poses[hip.i].quaternion = hipQ;
    poses[knee.i].quaternion = kneeQ;
    poses[foot.i].quaternion = product(inverse(product(thigh, kneeQ)), turn(...angles));
  }
  return { poses, pose, plant };
}

const beats = [0, .06, .12, .18, .22, .26, .3, .34, .38, .42, .46, .5, .54, .57, .64, .72, .78, .84, .92, 1];
const loop = Array.from({ length: 17 }, (_, i) => i / 16);

function clips(bones, lengths, animate) {
  const takes = Object.entries(lengths).map(([name, duration]) => {
    const times = name === 'idle' || name === 'walk' ? loop : beats;
    const keys = times.map(t => {
      const { poses, pose, plant } = frame(bones);
      animate(motion(name, t), pose, plant);
      return poses;
    });
    return { name, duration, times: times.map(t => t * duration), keys, tracks: [] };
  });
  // stopAll() leaves the last sampled pose on the bones. Even a still
  // channel needs one reset key if another action ever changes it.
  for (const { i, node } of bones) {
    for (const path of ['quaternion', 'position', 'scale']) {
      const different = (a, b) => a.some((x, j) => Math.abs(x - b[j]) > 1e-6);
      if (!takes.some(take => take.keys.some(key => different(key[i][path], node[path])))) continue;
      for (const { tracks, keys, times } of takes) {
        const values = keys.map(key => key[i][path]);
        const moving = values.some(value => different(value, values[0]));
        tracks.push({ targetName: node.name, path, times: moving ? times : [0],
          values: moving ? values.flat() : values[0] });
      }
    }
  }
  return takes.map(({ name, tracks, duration }) => new AnimationClip3D(name, tracks, duration));
}

export function rig(name) {
  const scene = new Object3D(), bones = [];
  scene.name = name;
  function bone(label, p, parent) {
    const node = (parent?.node ?? scene).addChild(new Bone3D());
    node.name = label;
    const local = sub(p, parent?.p ?? zero);
    node.setPosition(...local);
    const b = { node, i: bones.length, p, local, parent };
    bones.push(b);
    return b;
  }
  return { scene, bones, bone, bake: (lengths, animate) => clips(bones, lengths, animate) };
}
