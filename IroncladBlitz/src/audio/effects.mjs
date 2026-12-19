// A dry breach crack, a low pressure wave and the delayed cycling of
// the breech are independent layers. The charge and barrel set their pitch.
import { hz, stereo } from './instruments.mjs';

function effect(seconds, write) {
  return () => {
    const { note, air, finish } = stereo(seconds);
    write(note, air);
    return finish();
  };
}

function cannon(heavy) {
  const span = heavy ? 0.77 : 0.51;
  return effect(span, (note, air) => {
    note(0, 0.156, heavy ? 122 : 177, 0.297, 0, 'drum');
    note(0.008, span * 0.84, heavy ? 46 : 68, heavy ? 0.612 : 0.531, 0, 'drum');
    air(0, 0.088, 0.571, 'silk');
    air(0.004, span * 0.78, 1.33, 'boom');
    air(0.047, span * 0.88, 0.389, 'sand', -0.27);
    note(0.049, 0.216, heavy ? 261 : 343, 0.122, 0.28, 'steel');
    const at = heavy ? 0.277 : 0.169;
    note(at, 0.148, 551, 0.099, -0.36, 'steel');
    air(at, 0.148, 0.32, 'sand');
    note(at + 0.067, 0.18, 283, 0.14, -0.29, 'steel');
    if (heavy) {
      air(0.103, 0.336, 0.78, 'boom');
      note(0.094, 0.308, 107, 0.209, 0, 'drum');
    }
  });
}

function steel(pitch, span, body) {
  return effect(span, (note, air) => {
    note(0, span, pitch, 0.175, -0.08, 'steel');
    note(0.009, span * 0.74, pitch * 0.64, 0.122, 0.21, 'steel');
    note(0, span * 0.73, 126, body, 0, 'drum');
    air(0, 0.086, 0.312, 'silk');
  });
}

function signal(keys, gap, level, tail = 0.25) {
  return effect((keys.length - 1) * gap + tail, note => {
    keys.forEach((key, n) => {
      note(gap * n, tail, hz(key), level, n % 2 ? 0.17 : -0.16);
      note(gap * n, tail * 0.59, hz(key - 12), level * 0.73, 0, 'bass');
    });
  });
}

function cadence(keys) {
  return effect(1.89, (note, air) => {
    keys.forEach((key, i) => {
      const at = [0, 0.152, 0.305, 0.533, 0.773][i], len = i === 4 ? 1.052 : 0.232;
      note(at, len, hz(key), 0.164, 0.16, 'horn');
      note(at + 0.008, len, hz(key - 12), 0.162, -0.12, 'horn');
      note(at, 0.325, 62, 0.168, 0, 'drum');
      air(at, 0.18, 0.211, 'sand');
    });
    note(0.784, 1.06, hz(keys[4] - 17), 0.112, 0.36, 'pad');
    air(0.78, 0.991, 0.128, 'silk', -0.27);
  });
}

export const SOUNDS = {
  tap: effect(0.087, (note, air) => {
    note(0, 0.061, 306, 0.139, 0, 'steel');
    note(0.016, 0.068, 930, 0.114);
    air(0, 0.06, 0.146, 'sand');
  }),
  cannon: cannon(false),
  heavyCannon: cannon(true),
  railgun: effect(0.526, (note, air) => {
    note(0, 0.333, 78, 0.491, 0, 'drum');
    note(0, 0.235, 1318, 0.208, 0.04, 'bell', -1189);
    note(0.007, 0.319, 1111, 0.103, 0.33, 'steel', -994);
    air(0, 0.129, 0.354, 'silk');
    air(0.043, 0.471, 0.581, 'sand');
  }),
  flame: effect(0.553, (note, air) => {
    note(0, 0.294, 83, 0.426, 0, 'drum');
    air(0, 0.136, 0.373, 'silk');
    air(0, 0.541, 1.018, 'sand', 0, 0.039);
    air(0.02, 0.423, 0.919, 'boom');
    note(0.043, 0.207, 288, 0.152, 0.32, 'bass', -114);
  }),
  ricochet: effect(0.374, (note, air) => {
    note(0, 0.142, 1251, 0.148, -0.08, 'steel');
    note(0.008, 0.302, 1679, 0.166, 0, 'bell', -1159);
    note(0.06, 0.284, 1193, 0.068, 0.38, 'bell', -766);
    air(0, 0.086, 0.322, 'silk');
  }),
  brickBreak: effect(0.318, (note, air) => {
    air(0, 0.203, 0.569, 'sand');
    [0.009, 0.022, 0.047, 0.107, 0.128, 0.184].forEach((at, n) => {
      const pan = n % 2 ? 0.46 : -0.47;
      air(at, 0.093, 0.297, 'sand', pan);
      note(at, 0.122, 313 - 31 * n, 0.107 - 0.012 * n, pan, 'pluck', -66);
    });
  }),
  explode: effect(1.024, (note, air) => {
    note(0, 0.694, 46, 0.563, 0, 'drum');
    note(0.012, 0.356, 118, 0.274, 0, 'bass', -61);
    air(0, 0.126, 0.479, 'silk');
    air(0, 0.86, 1.736, 'boom', 0, 0.008);
    air(0.083, 0.913, 0.66, 'sand', 0.09, 0.044);
    for (const n of [0, 1, 2, 3, 4]) {
      const at = 0.052 + n * n * 0.023;
      note(at, 0.241, 185 + n * 111, 0.126 - 0.019 * n, n % 2 ? -0.72 : 0.59, 'steel');
      air(at, 0.142, 0.325 - 0.047 * n, 'sand');
    }
  }),
  tankHit: steel(436, 0.217, 0.14),
  armorPop: steel(265, 0.404, 0.245),
  steelBreak: steel(179, 0.487, 0.196),
  shieldBlock: steel(807, 0.312, 0.109),
  bossPartBreak: steel(149, 0.76, 0.295),
  mineDrop: steel(561, 0.275, 0.13),
  barrelDeploy: steel(228, 0.311, 0.136),
  ramBoost: effect(0.642, (note, air) => {
    air(0, 0.64, 0.979, 'boom', 0, 0.269);
    note(0, 0.575, 62, 0.313, 0, 'bass', 143);
    note(0.021, 0.429, 136, 0.12, 0.29, 'horn', 244);
  }),
  phaseDash: effect(0.371, (note, air) => {
    note(0, 0.269, 228, 0.193, 0, 'bell', 1373);
    note(0.023, 0.308, 1410, 0.098, 0.27, 'bell', -1180);
    air(0, 0.35, 0.385, 'sand', 0, 0.076);
  }),
  bossSpawn: effect(1.146, (note, air) => {
    note(0, 1.09, 82, 0.245, 0, 'horn', -18);
    note(0.053, 0.96, 123, 0.166, 0.21, 'horn', -28);
    air(0, 1.01, 0.832, 'boom');
  }),
  ult: effect(0.876, (note, air) => {
    note(0, 0.516, 118, 0.166, 0.12, 'horn', 597);
    note(0.022, 0.586, 177, 0.125, -0.24, 'horn', 882);
    air(0, 0.748, 0.436, 'sand', 0, 0.298);
    note(0.338, 0.534, 57, 0.42, 0, 'drum');
  }),
  hqHit: signal([74, 67, 74, 67], 0.148, 0.161),
  bossVentOpen: signal([60, 67, 72, 60, 67, 72], 0.123, 0.16),
  targetLock: signal([76, 83], 0.046, 0.089, 0.135),
  reload: steel(349, 0.128, 0.05),
  ready: signal([71, 76], 0.073, 0.112),
  powerup: signal([64, 71, 76, 79], 0.07, 0.153, 0.34),
  allyRespawn: signal([55, 59, 64], 0.12, 0.161, 0.38),
  waveAdvance: signal([59, 64, 59], 0.093, 0.146, 0.292),
  medal: signal([71, 76, 80, 83], 0.083, 0.134, 0.56),
  victory: cadence([52, 56, 59, 64, 71]),
  defeat: cadence([59, 55, 54, 52, 47])
};
