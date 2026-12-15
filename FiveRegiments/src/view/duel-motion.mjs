// Keyed poses for each regiment on foot. Shoulder-space positions are in metres, in
// the same frame as ordinary-poses. They never translate the simulated root.
import { axisAngle, qrot } from './rig.mjs';

const clamp = t => Math.max(0, Math.min(1, t));
const ease = t => clamp(t) ** 2 * (3 - 2 * clamp(t));

function key(hand, axis, t, n, d, f) {
  const local = axisAngle([0, 1, 0], -t);
  return { r: qrot(local, hand), b: qrot(local, axis), t, n, d, f };
}

// Keep the eight silhouettes separate at both ends of the motion. The sagittal
// movements have no lateral component. High and low diagonals share neither
// the contact height nor the travel of the horizontal motion.
const cuts = {
  R:  { side: -1, high: 0, edge: [1, 0, 0], elbow: [-.85, -.53, -.18] },
  L:  { side:  1, high: 0, edge: [-1, 0, 0], elbow: [.56, -.58, -.23] },
  UR: { side: -1, high: 1, edge: [.72, -.70, 0], elbow: [-.92, -.28, -.25] },
  UL: { side:  1, high: 1, edge: [-.72, -.70, 0], elbow: [.57, -.31, -.20] },
  DR: { side: -1, high: -1, edge: [.72, .70, 0], elbow: [-.64, -.88, -.13] },
  DL: { side:  1, high: -1, edge: [-.72, .70, 0], elbow: [.26, -.85, -.13] },
  O:  { side: 0, high: 1, edge: [0, -1, 0], elbow: [-.46, .74, -.26] },
  T:  { side: 0, high: 0 }
};

function sequence(direction, light) {
  const { side, high } = cuts[direction];
  const mass = light ? .72 : 1;
  if (direction === 'T') return [
    key([-.34, light ? -.13 : -.23, .26], [.14, .12, 1], -.34, -.045, .041 * mass, -.082),
    key([-.20, -.135, .55], [.077, .02, 1], .10, .165, .027, .135),
    key([-.16, -.195, .41], [.16, -.11, 1], .17, .14, .054 * mass, .085)
  ];
  if (direction === 'O') return [
    key([-.23, light ? .345 : .39, .24], [-.11, .95, -.29], -.19, -.11, .015, -.063),
    key([-.175, .02, .475], [.065, -.325, 1], .045, .205, .044, .080),
    key([-.195, light ? -.20 : -.33, .32], [.08, -.69, .73], .14, .225, .082 * mass, .05)
  ];
  const diagonal = high !== 0;
  const lift = diagonal ? high * (light ? .251 : .281) : light ? .07 : .025;
  const travel = diagonal ? .69 : .97;
  const coil = light ? .41 : .48;
  return [
    key([side > 0 ? .11 : -.46, lift, side > 0 ? .37 : .265],
      [side * travel, diagonal ? high * .73 : .09, light ? .21 : .16],
      side * coil, -.025 - high * .066, (.048 - high * .021) * mass, -.085 * mass),
    key([-.19, -.065 + .045 * high, .49], [.164 + .126 * side, -.19 * high - .02, 1],
      -side * .14, .14, (.027 + high * .006) * mass, .091),
    key([side > 0 ? -.43 : .11, -.10 - high * .23, side > 0 ? .295 : .375],
      [-side * travel, diagonal ? -high * .71 : -.13, light ? .40 : .305],
      -side * (coil + .02), .115 + high * .075, (.055 + high * .022) * mass, .06)
  ];
}

function guard(direction, light) {
  const { side, high } = cuts[direction];
  const straight = !side;
  const wrist = straight ? high ? [-.23, .345, .35] : [-.12, -.255, .43]
    : [side < 0 ? -.35 : .145, high * .225 - .026, .38];
  const axis = straight ? high ? [1, .12, .12] : [.82, .20, .4]
    : [-side * (high ? .77 : .15), high ? .61 : 1, .19];
  const t = side * .19;
  // A shield and the right wrist should occupy different lanes in a guard.
  const pose = light ? key(wrist, axis, t, -.055 * high, .046 - .02 * high, -.037)
    : key([-.33, -.11 + high * .085, .205], [-.36, .75, .48], t * .72, -.036 * high, .046 - .016 * high, -.052);
  const shield = [[.067 + side * .18, straight && !high ? -.18 : .215 * high - .012, .42],
    [side * .39, straight && !high ? -.27 : high * .47, 1]];
  return { pose, shield };
}

function author(light) {
  const result = {};
  for (const dir of Object.keys(cuts)) {
    result[dir] = { ...cuts[dir], keys: sequence(dir, light), guard: guard(dir, light) };
  }
  return result;
}

// The remaining three rigs have different grip offsets. Author their arcs
// in the actor's frame and let the two-arm solver fit the measured grips.
function heavySequence(direction, pole) {
  const { side, high } = cuts[direction];
  if (direction === 'T') return pole ? [
    key([-.32,-.31,.204], [.045,.03,1], -.29,-.042,.057,-.073),
    key([-.17,-.138,.49], [.065,.018,1], .145,.169,.032,.145),
    key([-.215,-.185,.375], [.086,-.066,1], .09,.13,.04,.081)
  ] : [
    key([-.274,-.106,.34], [-.04,.147,1], -.37,-.06,.066,-.085),
    key([-.143,-.109,.508], [.074,.006,1], .126,.162,.049,.114),
    key([-.157,-.192,.402], [.13,-.15,1], .128,.118,.067,.068)
  ];
  if (direction === 'O') return pole ? [
    key([-.286,.309,.369], [.221,.891,.234], -.196,-.083,.018,-.061),
    key([-.245,.154,.312], [-.071,-.272,1], .075,.186,.06,.081),
    key([-.217,-.211,.368], [.117,-.421,.876], .153,.229,.092,.039)
  ] : [
    key([-.169,.421,.245], [-.15,.971,-.24], -.29,-.125,.032,-.108),
    key([-.166,.047,.471], [.11,-.279,1], .11,.232,.074,.085),
    key([-.092,-.287,.395], [.13,-.685,.724], .227,.264,.104,.026)
  ];
  const reach = high ? .735 : .962;
  const left = side > 0;
  if (pole) return [
    key([left ? .02 : -.328, high * .196 - .04, left ? .362 : .307],
      [side * reach, high ? .54 * high : .142, .29],
      side * .34, -.035 - high * .063, .046 - .019 * high, -.063),
    key([-.121, .086 + .057 * high, .316], [-.052 + side * .038 - high * .014, -.112 * high - .076, 1],
      -side * .15,.141,.042,.082),
    key([left ? -.344 : .039, -.094 - .189 * high, .336],
      [-side * reach, high ? -.511 * high : -.137, .396],
      -side * .368,.137 + .048 * high,.059 + .017 * high,.052)
  ];
  return [
    key([left ? .162 : -.278, .124 + .224 * high, .344],
      [side * reach, high ? .653 * high : .201, .234],
      side * .517, -.067 - .047 * high, .069 - .017 * high, -.118),
    key([-.143,.006 + .05 * high,.488], [.054 + .083 * side,-.185 * high - .087,1],
      -side * .158,.191,.056,.1),
    key([left ? -.267 : .165,-.11 - .204 * high,.349],
      [-side * reach, high ? -.57 * high : -.187,.356],
      -side * .523,.173 + .052 * high,.08 + .026 * high,.044)
  ];
}

function compactSequence(direction) {
  const {side, high} = cuts[direction];
  if (direction === 'O') return [
    key([-.211,.281,.26], [-.138,.94,.198], -.085,-.054,.022,-.025),
    key([-.116,.019,.484], [.183,-.339,1], .089,.19,.026,.099),
    key([-.147,-.218,.336], [.208,-.599,.729], .113,.157,.046,.044)
  ];
  if (direction === 'T') return [
    key([-.274,-.131,.232], [.067,.136,.976], -.257,-.03,.036,-.047),
    key([-.137,-.086,.561], [.218,.024,.981], .135,.171,.028,.129),
    key([-.165,-.14,.373], [.169,-.092,.97], .092,.11,.03,.054)
  ];
  return [
    key([side > 0 ? .072 : -.377,.012 + .218 * high,.316],
      [side * (high ? .67 : .862), high ? .63 * high : .218,.344],
      side * .297,-.018 - high * .053,.03 - .013 * high,-.049),
    key([-.118,-.068 + .032 * high,.5],[.238 + .307 * side,-.316 * high - .058,1],
      -side * .119,.154,.023,.101),
    key([side > 0 ? -.357 : .051,-.094 - .152 * high,.338],
      [-side * (high ? .61 : .8), high ? -.566 * high : -.196,.498],
      -side * .296,.114 + .046 * high,.033 + .011 * high,.042)
  ];
}

function extended(regiment) {
  const pole = regiment === 'plume', compact = regiment === 'archer';
  const result = {};
  for (const dir of Object.keys(cuts)) {
    const {side, high} = cuts[dir];
    const low = regiment === 'vanguard' ? -.26 : -.196;
    const level = dir === 'T' ? low : dir === 'O' ? .332 : high * .207;
    const x = side ? (side < 0 ? -.323 : .122) : -.124;
    const axis = dir === 'T' ? [.821,.228,.443] : dir === 'O' ? [.98,.074,.169]
      : regiment === 'vanguard' ? [side < 0 ? -.35 : .615, high ? high * .81 : .948,.229]
      : [-side * (high ? .682 : .135),high ? .614 : 1,.256];
    const pose = key([x,level - (pole ? .052 : .012) - (pole && dir === 'L' ? .045 : 0),compact ? .357 : pole ? .272 : .333],
      axis, side * (compact ? .14 : .206),-.05 * high,.047 - .022 * high,-.038);
    result[dir] = { ...cuts[dir], keys: compact ? compactSequence(dir) : heavySequence(dir,pole),
      guard: {pose}, weight: compact ? .6 : pole ? .93 : 1.15 };
  }
  return result;
}

const library = {
  yulin: author(false), tiger: author(true),
  vanguard: extended('vanguard'), plume: extended('plume'), archer: extended('archer')
};
export function duelMotion(regiment, direction) {
  return library[regiment]?.[direction];
}

/**
 * The first half of preparation has a visible response even to a short press.
 * Follow-through and the moment of contact retain the original phase landmarks.
 * Hips lead the upper body on commitment, then settle before the wrists return.
 */
export function sampleDuelPose(move, phase, entry, ready, mix, light) {
  const [load, cross, finish] = move.keys;
  const response = phase < 1 ? .78 * Math.sqrt(phase) + .22 * phase : phase;
  const from = Math.min(3, Math.floor(response));
  const a = from === 0 ? entry : from === 1 ? load : from === 2 ? cross : finish;
  const b = from === 0 ? load : from === 1 ? cross : from === 2 ? finish : ready;
  const t = response - from;
  const pose = mix(a, b, t);
  const lead = ease((response - .93) / .85);
  const settle = ease((response - 2.13) / .93);
  const body = ease(response * 1.24) * (1 - ease((response - 3) / .76));
  const mass = move.weight ?? (light ? .74 : 1);
  const offset = move.side || -.3;
  const stance = [
    body * offset * (.058 - .103 * lead + .025 * settle) * mass,
    body * (-.027 + .085 * lead - .041 * settle) * mass,
    body * (.009 + .016 * settle) * mass
  ];
  const hipLead = offset * body * (.058 - .14 * ease((response - .76) / .72) + .104 * settle);
  return { pose, stance, hipLead, phase, blend: 60 };
}

// Body follows a change of travel with a short lag. The root continues to track
// its simulated position exactly. Limit the reaction to actual movement; a
// camera-only turn or a large frame gap must not launch the character sideways.
export function createDuelInertia() {
  let prevX = 0, prevZ = 0;
  const result = { pitch: 0, roll: 0 };
  return (vx, vz, yaw, dt, active) => {
    if (!active || !(dt > 0) || dt > .1) {
      prevX = vx;
      prevZ = vz;
      result.pitch = result.roll = 0;
      return result;
    }
    const dx = vx - prevX, dz = vz - prevZ;
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const bound = v => Math.max(-.103, Math.min(.103, v));
    result.pitch = bound((result.pitch + (dx * s + dz * c) * .038) * Math.exp(-dt * 11));
    result.roll = bound((result.roll - (dx * c - dz * s) * .031) * Math.exp(-dt * 12));
    prevX = vx;
    prevZ = vz;
    return result;
  };
}
