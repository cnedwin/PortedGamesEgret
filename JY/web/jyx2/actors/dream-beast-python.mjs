import { sculpt, blend, row, ink, gold, ivory, wine } from './dream-beast-sculpt.mjs';
import { TAU, cross, sides, smooth } from './dream-beast-rig.mjs';

const jade = 0x367667, moss = 0x7b995e, pine = 0x1b4443, cream = 0xecd596;

export function python() {
  const { bone, tube, loft, oval, scales, eye, finish } = sculpt('Python');
  // One continuous taper from the thin outer coil to the back of the skull.
  const path = [
    [-.59,.018,.42,0], [-.722,.05,.21,.049], [-.69,.079,-.14,.078],
    [-.43,.113,-.445,.113], [.025,.135,-.575,.135], [.454,.14,-.397,.14],
    [.563,.145,.006,.145], [.33,.15,.363,.15], [-.074,.149,.5,.149],
    [-.376,.147,.326,.147], [-.408,.175,.018,.148], [-.234,.251,-.184,.143],
    [.04,.365,-.189,.139], [.162,.546,-.074,.131], [.096,.698,.059,.12],
    [0,.75,.206,.115], [0,.749,.31,0],
  ];
  const joints = [];
  const base = joints[10] = bone('coil', path[10].slice(0, 3));
  for (let i = 9; i >= 0; i--) joints[i] = bone('tail.' + i, path[i + 1].slice(0, 3), joints[i + 1]);
  for (let i = 11; i <= 15; i++) joints[i] = bone('neck.' + i, path[i - 1].slice(0, 3), joints[i - 1]);
  const head = joints[16] = bone('skull', [0,.75,.21], joints[15]);
  const jaw = bone('mandible', [0,.697,.273], head);
  const tongue = bone('tongue', [0,.683,.5], head);
  const fork = bone('fork', [0,.672,.66], tongue);

  const rings = [], skin = [];
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[Math.max(0, i - 1)], b = path[i], c = path[i + 1], d = path[Math.min(i + 2, path.length - 1)];
    const count = i < 11 ? 5 : 3;
    for (let k = 0; k < count; k++) {
      const t = k / count;
      // Catmull-Rom also interpolates the radius so the belly lies flush.
      rings.push(b.map((v, j) => v + .5 * t * (c[j] - a[j] + t *
        (2 * a[j] - 5 * v + 4 * c[j] - d[j] + t * (3 * (v - c[j]) + d[j] - a[j])))));
      if (i < 10) rings.at(-1)[1] = Math.max(rings.at(-1)[1], rings.at(-1)[3]);
      // Joints on opposite sides of the anchor run in opposite directions.
      const weight = i < 10 ? i + t - .5 : i + t + .5;
      const k0 = Math.max(0, Math.min(15, Math.floor(weight)));
      skin.push(blend(joints[k0], joints[k0 + 1], smooth(weight-k0)));
    }
  }
  rings.push(path.at(-1));
  skin.push(head);
  const body = tube(i => skin[i], (i, x, y) => y < -.56 ? (i % 2 ? cream : 0xcfad72)
    : y < -.28 ? moss : i % 8 < 4 ? jade : pine, rings, 16,
    (i, t) => cross([0, 1, -1.6 * smooth((i - 51) / 7)], t));
  // Staggered relief scales form gold-edged lozenges along the spine.
  for (let i = 2; i < body.length - 3; i++) {
    const frame = body[i];
    const length = Math.min(.067, .72 * Math.hypot(...frame.p.map((x, j) => x - body[i - 1].p[j])));
    for (let j = -4; j <= 4; j++) {
      const band = Math.abs((i % 10) - 5) + Math.abs(j);
      const color = band === 4 ? 0xcdae5e : band === 3 ? pine : band < 3 ? moss : (i + j) % 2 ? jade : 0x529275;
      scales(frame, TAU * (.25 + (j + .46 * (i % 2)) / 14), frame.a * .25, length, .011, color);
    }
    if (i >= 52) scales(frame, -Math.PI / 2, frame.a * .48, length * .94, .006, cream);
  }

  const skull = loft(head, (i, x, y) => y < -.45 ? cream : y < .06 ? moss : jade, [
    [0,.751,.128,0], [0,.76,.204,.13,.1], [0,.76,.303,.183,.12],
    [0,.756,.396,.168,.107], [0,.744,.485,.14,.078],
    [0,.737,.562,.107,.059], [0,.73,.594,.066,.043], [0,.728,.608,0],
  ], 16, .78);
  for (let i = 2; i <= 5; i++) {
    for (let j = -2; j <= 2; j++) scales(skull[i], Math.PI / 2 + j * .36, .035, .05, .013,
      j === 0 && i === 3 ? gold : (j + i) % 2 ? 0x65976d : moss);
  }
  loft(jaw, (i, x, y) => y > .45 ? wine : cream, [
    [0,.69,.208,0], [0,.669,.299,.161,.048], [0,.654,.412,.15,.043],
    [0,.65,.53,.108,.034], [0,.656,.575,.072,.026], [0,.657,.594,0],
  ], 14, .69);
  oval(head, wine, [0,.692,.439], [.135,.023,.15]);
  oval(jaw, 0xb54342, [0,.686,.437], [.113,.017,.136]);
  for (const s of sides) {
    const x = a => s * a;
    tube(head, row(pine, ink, pine, moss), [
      [x(.096),.763,.164,0], [x(.173),.761,.29,.024],
      [x(.161),.767,.388,.029], [x(.114),.747,.522,0],
    ]);
    eye(head, [x(.146),.785,.441], .039, s * .93, -.31, 0xffba3d, .19);
    tube(head, row(pine, jade, moss, 0xaeaf6d, moss), [
      [x(.08),.79,.22,0], [x(.128),.843,.329,.03],
      [x(.139),.829,.406,.026], [x(.117),.8,.473,.018], [x(.086),.765,.525,0],
    ]);
    oval(head, pine, [x(.067),.775,.559], [.021,.011,.025], 8, [.37,0,-s*.4]);
    oval(head, ink, [x(.069),.78,.565], [.012,.008,.014], 8);
    tube(head, row(cream, ivory, ivory), [
      [x(.108),.709,.506,.018], [x(.106),.661,.5,.012], [x(.099),.632,.482,0],
    ]);
    for (let j = 0; j < 4; j++) {
      const z = .363 + j * .034, w = x(.137 - j * .006);
      tube(head, ivory, [[w,.697,z,.01], [w,.661,z - .009,0]], 6);
    }
    tube(fork, row(0xd34342, 0xf96451, 0x9e1e30), [
      [0,.667,.677,.011], [x(.022),.651,.739,.007], [x(.052),.626,.804,0],
    ], 6);
  }
  tube(i => i < 2 ? tongue : blend(tongue, fork, .73), row(wine, 0xc6323c, 0xdf4844),
    [[0,.685,.477,.018,.01], [0,.68,.586,.021,.011], [0,.667,.687,.015,.008]]);

  return finish({ idle: 1.8, walk: .78, attack: .48, hit: .64, dodge: .57, guard: .82, defeat: 1.05 },
    ({ phase, wave, walk, breathe, prep, strike, follow, hit, jolt, dodge, guard, fall, drop }, pose) => {
      const sway = .05 * breathe + .11 * walk * wave;
      pose(base, [0, sway * .43 + .08 * dodge, 0], [.028 * walk * wave, 0, 0]);
      for (let i = 0; i < 10; i++) {
        const ripple = Math.sin(phase - i * .83);
        pose(joints[i], [0, (.009 * breathe + .069 * walk * ripple + .044 * hit - .021 * follow) *
          (1.12 - i * .07) + (i < 3 ? .07 * breathe - .06 * drop : 0), 0]);
      }
      const bow = .48 * strike - .2 * prep - .23 * hit - .03 * follow + .16 * guard + .49 * fall;
      pose(joints[11], [.08 * bow, -.24 * dodge + sway, -.08 * fall]);
      pose(joints[12], [.42 * bow, -.44 * dodge + .16 * hit, .12 * guard + .05 * drop]);
      pose(joints[13], [.73 * bow + .027 * breathe, sway - .2 * dodge, .33 * dodge + .19 * jolt]);
      pose(joints[14], [.57 * bow, .3 * dodge - .14 * hit, -sway]);
      pose(joints[15], [-.46 * bow, .38 * dodge + sway, .13 * prep - .08 * follow]);
      pose(head, [-1.22 * bow - .34 * prep + .27 * fall - .045 * breathe, .13 * breathe - .34 * guard, -.32 * jolt]);
      pose(jaw, [.04 + .034 * breathe + .8 * prep + .12 * strike + .25 * hit + .14 * guard, 0, 0]);
      const taste = smooth((Math.sin(phase * 2) + 1) * .5) * (1-strike) + strike;
      pose(tongue, [.055 * wave + .34 * prep, .17 * wave, 0], [0,0,-.05 + .05 * taste - .1 * (prep + fall) - .027 * follow]);
      pose(fork, [.21 * wave, .22 * Math.sin(phase * 2), 0]);
    }, .43);
}
