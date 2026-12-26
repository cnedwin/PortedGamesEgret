// The skeleton every figure shares: each joint's parent and where it sits on that parent, and the pose
// the figures were sculpted in (arms held a little out, legs a little apart) so that cloth and limbs
// come apart cleanly when they move.

export const JOINTS = {
  hips: ['root', 0, 0.94, 0],
  spine: ['hips', 0, 0.06, 0],
  head: ['spine', 0, 0.56, 0],
  armL: ['spine', 0.21, 0.46, 0],
  foreL: ['armL', 0, -0.29, 0],
  off: ['foreL', 0, -0.26, 0],
  armR: ['spine', -0.21, 0.46, 0],
  foreR: ['armR', 0, -0.29, 0],
  hand: ['foreR', 0, -0.26, 0],
  legL: ['hips', 0.1, 0, 0],
  shinL: ['legL', 0, -0.45, 0],
  legR: ['hips', -0.1, 0, 0],
  shinR: ['legR', 0, -0.45, 0],
  cloak: ['spine', 0, 0.47, -0.13],
  weapon: ['spine', 0, 0, 0]
};
// Keep these indices stable for the unmodified characters and older model packs.
export const BASE_BONES = Object.keys(JOINTS);

const offset = (point, origin) => point.map((value, axis) => value - origin[axis]);
export const ANKLE_DEPTH = -0.404;
export const HANDS = {};
for (const [suffix, side] of [['L', 1], ['R', -1]]) {
  JOINTS['foot' + suffix] = ['shin' + suffix, 0, ANKLE_DEPTH, 0];
  const wrist = [0, -0.258, 0],
    palm = 'palm' + suffix,
    fingers = [];
  JOINTS[palm] = ['fore' + suffix, ...wrist];
  for (let i = 0; i < 4; i++) {
    const z = 0.03 - i * 0.0195,
      length = [1, 1.08, 1, 0.82][i],
      radius = [0.0088, 0.009, 0.0086, 0.0076][i],
      points = [
        [side * 0.006, -0.326, z],
        [-side * 0.012 * length, -0.326 - 0.034 * length, z],
        [-side * 0.034 * length, -0.326 - 0.036 * length, z],
        [-side * 0.04 * length, -0.326 - 0.014 * length, z]
      ];
    fingers.push({ radius, points, joints: addDigit(palm, 'finger' + suffix + i, wrist, points) });
  }
  const thumbPoints = [[-side * 0.012, -0.276, 0.034], [-side * 0.03, -0.304, 0.046], [-side * 0.044, -0.33, 0.036]];
  const thumb = { points: thumbPoints, joints: addDigit(palm, 'thumb' + suffix, wrist, thumbPoints) };
  HANDS[suffix] = { palm, wrist, side, fingers, thumb, grip: offset([-side * 0.027, -0.327, 0.002], wrist) };
}

function addDigit(palm, prefix, wrist, points) {
  const names = [];
  for (let i = 0; i < points.length - 1; i++) {
    const name = prefix + '_' + i;
    JOINTS[name] = [names.at(-1) ?? palm, ...offset(points[i], i ? points[i - 1] : wrist)];
    names.push(name);
  }
  return names;
}

/** The order bones are numbered in for skinning. */
export const BONES = Object.keys(JOINTS);
// The yard's weapons need palm and ankle motion, with a smaller palette than Lin Chong's fingers.
export const YARD_BONES = [...BASE_BONES, 'footL', 'footR', 'palmL', 'palmR'];
export const YARD_GRIPS = {
  shield: [-0.018, 0.015, -0.045],
  bow: [0, 0, 0.22],
  bowTipZ: -0.04,
  bowHalfHeight: 0.64
};
/** Rotation about z of the joints that are not straight in the sculpted pose. */
export const BIND = { armL: 0.6, armR: -0.6, legL: 0.09, legR: -0.09 };

// A fitted robe is sewn around the hips. In the reduced character exports
// many of its back panels were bound to the separate cloak joint, stretching
// triangles from waist to shoulder on a downward blow. Refit the shared skin
// once per decoded body. All levels use the same metre-space bind pose.
const easeBand = (x, lo, hi) => {
  const t = Math.min(1, Math.max(0, (x - lo) / (hi - lo)));
  return t*t*(3-2*t);
};
const index = Object.fromEntries(BONES.map((name, i) => [name, i]));
export function fitGarment(geometry, kind) {
  const skin = geometry.getAttribute('joints'), influence = geometry.getAttribute('weights');
  const points = geometry.getAttribute('position').data, joints = skin.data, weights = influence.data;
  const sin = Math.sin(BIND.armL), cos = Math.cos(BIND.armL);
  const long = kind === 'hero' || kind === 'lu';
  const palette = long ? BONES : YARD_BONES;
  const bootL = palette.indexOf('footL'), bootR = palette.indexOf('footR');
  // A cuff follows the lower arm, never the much faster-moving palm.
  for (let v = 0, i = 0; v < points.length; v += 3, i += 4) {
    const x = points[v], y = points[v+1], width = Math.abs(x);
    const left = x > 0;
    joints[i+3] = 0;
    weights[i+3] = 0;
    if (y > 1.51) {
      const neck = easeBand(y, 1.54, 1.65) * (1-easeBand(width,.08,.17));
      const head = Math.max(neck, easeBand(y,1.63,1.71));
      joints[i] = index.spine; joints[i+1] = index.head; joints[i+2] = 0;
      weights[i] = 1-head; weights[i+1] = head; weights[i+2] = 0;
    } else if (y > .93) {
      // Resolve the sleeve along its splayed bind axis. The elbow must
      // bend across continuous rings, including duplicated vertices at UV seams.
      const along = (width - .21)*sin + (1.46-y)*cos;
      const deltoid = easeBand(width, .175, .307) * (1-easeBand(y,1.43,1.51)) * easeBand(y,1.12,1.39);
      const arm = Math.max(deltoid, easeBand(width,.243,.307) * (1-easeBand(y,1.36,1.51)));
      const fore = arm * easeBand(along,.203,.374);
      const spine = easeBand(y,.93,1.13) * (1-arm);
      joints[i] = index.hips; joints[i+1] = index.spine;
      joints[i+2] = left ? index.armL : index.armR;
      joints[i+3] = left ? index.foreL : index.foreR;
      weights[i] = Math.max(0, 1-spine-arm); weights[i+1] = spine; weights[i+2] = arm-fore; weights[i+3] = fore;
    } else if (y < .24) {
      // Share a continuous roll across boot seams, including the captain's greaves.
      const shin = easeBand(y, .065, .189);
      joints[i] = left ? index.shinL : index.shinR; joints[i+1] = left ? bootL : bootR;
      joints[i+2] = 0;
      weights[i] = shin; weights[i+1] = 1-shin; weights[i+2] = 0;
    } else {
      // The wide hem follows the two thighs together across the split.
      const leg = 1-easeBand(y, long ? .49 : .65, .93);
      const spread = long ? .15 : .064;
      const across = easeBand(x, -spread, spread);
      const knee = 1-easeBand(y,.37,.575);
      const shin = leg*knee;
      joints[i] = index.hips; joints[i+1] = index.legL; joints[i+2] = index.legR;
      joints[i+3] = left ? index.shinL : index.shinR;
      weights[i] = 1-leg; weights[i+1] = (leg-shin)*across; weights[i+2] = (leg-shin)*(1-across); weights[i+3] = shin;
    }
  }
  skin.touch();
  influence.touch();
}
