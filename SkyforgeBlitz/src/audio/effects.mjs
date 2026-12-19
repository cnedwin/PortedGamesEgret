// The gunner's powder charge, crystal magic and brass signals. All one-shots
// have a short onset and a release. A rising cue only plays at a power notch.
import { hz, stereo } from './instruments.mjs';

function effect(seconds, write) {
  return () => {
    const { note, air, finish } = stereo(seconds);
    write(note, air);
    return finish();
  };
}

function chime(notes, gap, tail, level) {
  return effect(gap * (notes.length - 1) + tail, note => {
    notes.forEach((key, i) => {
      note(i * gap, tail, hz(key), level, i % 2 ? 0.23 : -0.18);
      note(i * gap + 0.011, tail * 0.86, hz(key - 12), level * 0.54, 0, 'pluck');
    });
  });
}

function blast(heavy) {
  const span = heavy ? 1.33 : 0.87;
  return effect(span, (note, air) => {
    note(0, span * 0.73, heavy ? 45 : 62, 0.51, 0, 'drum');
    note(0.014, 0.34, heavy ? 117 : 143, 0.24, 0, 'bass', -59);
    air(0, 0.128, 0.55, 'silk');
    air(0, span * 0.76, 1.61, 'boom', 0, 0.008);
    air(0.071, span - 0.073, 0.82, 'sand', 0.13, 0.045);
    for (let n = 0; n < 7; n++) {
      const at = 0.077 + 0.01 * n * n, pan = n % 2 ? 0.61 : -0.6;
      air(at, 0.094, 0.28 - n * 0.029, 'sand', pan);
      note(at, 0.148, 545 - 57 * n, 0.061 - 0.007 * n, pan, 'steel');
    }
    if (heavy) {
      note(0.104, 0.84, 62, 0.28, 0, 'drum');
      note(0.135, 0.76, 147, 0.119, -0.19, 'horn', -55);
      air(0.156, 0.72, 1.09, 'boom');
    }
  });
}

function resolve(keys) {
  return effect(2.08, (note, air) => {
    keys.forEach((key, n) => {
      const at = [0, 0.159, 0.318, 0.637][n], len = n === 3 ? 1.19 : 0.28;
      note(at, len, hz(key), 0.163, -0.22, 'horn');
      note(at + 0.015, len, hz(key - 12), 0.138, 0.27, 'horn');
      note(at, 0.76, hz(key + 12), 0.094, 0.22);
    });
    note(0.64, 1.32, hz(keys[3] - 17), 0.102, 0.13, 'pad');
    note(0.64, 0.89, 73, 0.207, 0, 'drum');
    air(0.64, 1.24, 0.151, 'silk');
  });
}

export const SOUNDS = {
  tap: effect(0.11, (note, air) => {
    note(0, 0.079, 737, 0.16, 0, 'pluck');
    note(0.017, 0.082, 1108, 0.102, 0.13);
    air(0, 0.043, 0.18, 'sand');
  }),
  tick_angle: effect(0.052, (note, air) => {
    air(0, 0.029, 0.155, 'sand');
    note(0.003, 0.04, 838, 0.108, 0, 'steel');
  }),
  mod_toggle: chime([69, 76], 0.059, 0.21, 0.138),
  charge: effect(0.182, note => {
    note(0, 0.172, hz(74), 0.11, 0, 'bell');
    note(0, 0.081, 225, 0.089, 0, 'pluck', 69);
  }),
  cannon_fire: effect(0.63, (note, air) => {
    note(0, 0.423, 72, 0.624, 0, 'drum');
    note(0, 0.258, 167, 0.229, 0, 'bass', -88);
    air(0, 0.104, 0.54, 'silk');
    air(0.004, 0.51, 1.21, 'boom');
    air(0.038, 0.39, 0.44, 'sand', 0.31);
    note(0.042, 0.34, 536, 0.107, -0.17, 'steel');
    note(0.051, 0.568, 364, 0.139, 0.19, 'bell', 340);
  }),
  pow_launch: effect(0.99, (note, air) => {
    air(0, 0.43, 0.75, 'sand');
    note(0, 0.496, 56, 0.597, 0, 'drum');
    note(0.045, 0.363, 221, 0.186, -0.25, 'horn', 366);
    note(0.064, 0.483, 325, 0.151, 0.25, 'horn', 502);
    note(0.227, 0.735, 1110, 0.098, 0.35);
    air(0.18, 0.77, 0.412, 'boom');
  }),
  blink_launch: effect(0.425, note => {
    note(0, 0.314, 285, 0.166, -0.35, 'bell', 927);
    note(0.029, 0.386, 344, 0.13, 0.35, 'bell', 1380);
  }),
  blink_arrive: chime([86, 81, 74], 0.039, 0.43, 0.127),
  cluster_split: effect(0.416, (note, air) => {
    for (const n of [0, 1, 2]) {
      air(n * 0.038, 0.12, 0.391, 'sand', (n - 1) * 0.51);
      note(n * 0.038, 0.33, 734 + 102 * n, 0.135, (n - 1) * 0.51, 'steel', -491);
    }
  }),
  explosion: blast(false),
  mega_explosion: blast(true),
  cryo_blast: effect(0.85, (note, air) => {
    air(0, 0.37, 0.69, 'sand');
    note(0, 0.41, 74, 0.38, 0, 'drum');
    [74, 81, 90, 86, 93].forEach((key, n) => {
      note(0.029 * n, 0.65, hz(key), 0.109, n % 2 ? 0.49 : -0.46, 'steel');
    });
  }),
  orbital_lance: effect(0.91, (note, air) => {
    note(0, 0.305, 1011, 0.21, 0, 'horn', -881);
    note(0.136, 0.71, 58, 0.506, 0, 'drum');
    air(0.12, 0.65, 0.87, 'sand');
    air(0, 0.5, 0.42, 'silk', 0, 0.147);
  }),
  singularity: effect(1.31, (note, air) => {
    note(0, 1.195, 123, 0.197, 0, 'pad', -79);
    note(0, 0.968, 370, 0.12, -0.35, 'horn', -309);
    note(0, 1.042, 368, 0.12, 0.35, 'horn', -288);
    air(0, 1.28, 0.71, 'boom', 0, 0.708);
    note(0.799, 0.49, 58, 0.484, 0, 'drum');
  }),
  pitfall_ko: effect(0.929, (note, air) => {
    note(0, 0.514, 772, 0.157, 0, 'horn', -676);
    air(0.43, 0.49, 0.793, 'sand', 0, 0.039);
    note(0.447, 0.351, 95, 0.28, 0, 'drum');
  }),
  target_ding: chime([81, 86], 0.068, 0.461, 0.143),
  hit: effect(0.401, note => {
    note(0, 0.202, 421, 0.174, -0.21, 'steel');
    note(0.036, 0.35, 880, 0.148, 0.23);
  }),
  shield: chime([62, 69, 74], 0.072, 0.421, 0.141),
  heal: chime([67, 71, 74, 79], 0.061, 0.49, 0.132),
  warning: effect(0.913, (note, air) => {
    for (const t of [0, 0.331]) {
      note(t, 0.453, 146, 0.222, 0, 'horn', -28);
      note(t + 0.027, 0.341, 220, 0.148, 0.16, 'horn', -44);
      air(t, 0.44, 0.69, 'boom');
    }
  }),
  stagger: chime([62, 69, 74, 81], 0.093, 0.536, 0.175),
  victory: resolve([62, 66, 69, 74]),
  defeat: resolve([65, 64, 60, 57]),
  draw: chime([62, 69, 64], 0.184, 0.77, 0.179)
};
