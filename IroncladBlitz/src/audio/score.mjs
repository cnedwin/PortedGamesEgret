// A tracked convoy in four. The eight-bar signal returns over a different
// bass line after the filtered breakdown. Steps are sixteenths, keys are MIDI.
import { hz, stereo } from './instruments.mjs';

const theatre = {
  Em: [40, 55, 59, 64], C: [36, 55, 60, 64], D: [38, 57, 62, 66],
  B: [35, 54, 59, 63], Am: [33, 52, 57, 60], G: [43, 55, 59, 62],
  F: [41, 53, 57, 60], Bf: [34, 53, 58, 62], Dm: [38, 53, 57, 62],
  Ef: [39, 55, 58, 63], A: [33, 52, 57, 61], Gm: [43, 55, 58, 62]
};
const convoy = [
  'Em','Em','C','D', 'Em','G','Am','B',
  'C','G','D','Em', 'C','Am','B','B',
  'Em','C','D','B', 'Am','C','D','B'
];
const cruiser = [
  'Dm','Ef','Dm','A', 'Bf','Gm','Ef','A',
  'Dm','C','Bf','Gm', 'F','Ef','A','A',
  'Dm','Bf','Gm','A', 'Ef','Dm','Bf','A'
];

// A three-note rising call. Each line spans a bar, leaving space for
// steel percussion and the short responses in the upper register.
const signal = [
  [[0,52,2],[3,55,2],[6,59,5],[14,54,2]], [[0,55,7],[10,52,3]],
  [[2,60,5],[8,59,3],[12,55,3]], [[0,57,8],[10,54,3],[14,50,2]],
  [[0,52,2],[3,55,2],[6,59,4],[12,64,4]], [[0,62,6],[8,59,4],[14,55,2]],
  [[0,57,4],[6,60,3],[10,64,5]], [[0,63,5],[6,59,4],[12,54,2],[14,51,2]],

  [[0,64,10],[12,60,3]], [[0,59,12]], [[4,57,5],[10,62,5]], [[0,64,11]],
  [[0,67,6],[8,64,5]], [[2,60,4],[8,57,5]], [[0,54,4],[6,59,7]], [[8,63,3],[12,59,2],[14,54,2]],

  [[0,52,2],[3,55,2],[6,59,6],[14,64,2]], [[0,67,6],[8,64,3],[12,60,3]],
  [[0,62,5],[6,57,4],[12,54,3]], [[0,59,5],[6,63,4],[12,66,3]],
  [[0,69,6],[8,64,4],[14,60,2]], [[0,67,6],[8,64,3],[12,60,3]],
  [[0,62,5],[6,57,4],[12,62,2],[14,66,2]], [[0,63,6],[8,59,4],[14,51,2]]
];
const dread = [
  [[0,50,4],[6,57,3],[10,62,5]], [[0,63,7],[12,58,3]],
  [[0,57,4],[6,53,3],[12,50,3]], [[0,49,8],[10,52,4]],
  [[0,50,2],[3,53,2],[6,58,5],[12,62,3]], [[0,67,6],[8,62,4],[14,58,2]],
  [[0,63,5],[6,58,4],[12,55,4]], [[0,57,4],[6,52,4],[12,49,3]],

  [[0,62,12]], [[0,60,8],[10,55,4]], [[0,58,7],[8,62,6]], [[0,55,12]],
  [[0,65,6],[8,60,6]], [[0,63,4],[6,58,5],[12,55,3]], [[0,57,10]], [[6,61,4],[12,64,3]],

  [[0,62,4],[6,57,4],[12,65,3]], [[0,70,7],[10,65,5]],
  [[0,67,4],[6,62,4],[12,58,3]], [[0,61,4],[6,64,3],[12,69,3]],
  [[0,70,5],[6,67,5],[12,63,4]], [[0,65,6],[8,62,4],[14,57,2]],
  [[0,58,2],[3,62,2],[6,65,6]], [[0,64,6],[8,61,3],[12,57,4]]
];

export function* score(boss) {
  const pulse = 60 / (boss ? 138 : 116) / 4;
  const progression = boss ? cruiser : convoy;
  const { note, air, finish } = stereo(progression.length * 16 * pulse, true);
  for (const [bar, symbol] of progression.entries()) {
    const [root, ...chord] = theatre[symbol];
    const bridge = bar >= 8 && bar < 12;
    const breakbeat = bar % 4 === 3, finale = bar >= 16;
    const at = step => (bar * 16 + step) * pulse;
    const riff = boss ? [0, 2, 5, 6, 8, 10, 13, 15] : bar % 2 ? [0, 3, 6, 9, 10, 14] : [0, 3, 6, 8, 11, 14];

    // Gated low strings and the engine pulse, moving against the backbeat.
    for (const n of (bridge ? [0, 8] : riff)) {
      const accent = n % 8 === 0;
      const pitch = n === 14 ? root + 7 : n === 6 || n === 13 ? root + 12 : root;
      const len = pulse * (bridge ? 7 : accent ? 2.8 : 1.68);
      note(at(n), len, hz(pitch), accent ? 0.196 : 0.14, 0, 'bass');
      if (!bridge) {
        note(at(n) + 0.009, len * 0.86, hz(pitch + 12) * 0.998, 0.069, -0.37, 'pluck');
        note(at(n) + 0.015, len, hz(pitch + 19), boss ? 0.073 : 0.057, 0.38, 'pluck');
      }
    }
    for (const [i, key] of chord.entries()) {
      note(at(0) + i * 0.01, 15 * pulse + 0.29, hz(key), bridge ? 0.044 : 0.026, (i - 1) * 0.47, 'pad');
    }
    for (const [step, key, span] of (boss ? dread : signal)[bar]) {
      const gain = bar < 4 ? 0.091 : 0.117;
      note(at(step), span * pulse + 0.043, hz(key), gain, 0.13, bridge ? 'pluck' : 'drive');
      if (bridge || finale || boss) {
        note(at(step) + 0.017, span * pulse + 0.08, hz(key + (bridge ? 12 : -12)) * 0.997, 0.069, -0.24, bridge ? 'bell' : 'horn');
      }
    }
    if (bar % 2 && !breakbeat) {
      const call = [0, 1, 2, 1];
      call.forEach((tone, n) => {
        note(at(8 + n * 2), 0.41, hz(chord[tone] + 12), 0.046, 0.42 - n * 0.25, 'steel');
      });
    }
    yield;

    // March cadence, staggered snare wires and steel rim accents. The
    // empty last beat of every fourth bar makes space for a roll or lift.
    const kicks = boss ? [0, 3, 6, 8, 10, 14] : bar % 2 ? [0, 6, 9, 10] : [0, 3, 8, 11];
    for (const n of (bridge ? [0] : kicks)) {
      note(at(n), 0.39, boss ? 48 : 56, n % 8 ? 0.164 : 0.249, 0, 'drum');
      air(at(n), 0.12, 0.154, 'sand');
    }
    for (const n of (bridge ? [8] : [4, 12])) {
      note(at(n), 0.24, 161, 0.14, -0.09, 'drum');
      air(at(n), 0.32, 0.36, 'sand');
      air(at(n) + 0.009, 0.24, 0.138, 'silk', 0.17);
    }
    if (!bridge) {
      for (let n = 0; n < 16; n += 2) {
        const open = n === 14 && !breakbeat;
        air(at(n) + (n % 4 ? 0.009 : 0), open ? 0.29 : 0.087, n % 4 ? 0.108 : 0.074, 'silk', 0.38);
      }
      for (const n of (boss ? [2, 10, 13] : [2, 11])) {
        note(at(n), 0.26, boss ? 466 : 695, 0.039, -0.45, 'steel');
      }
      if (breakbeat) {
        const fill = bar % 8 === 7 ? [0, 1, 2, 2.5, 3, 3.5] : [1, 2, 3];
        for (const n of fill) {
          air(at(12 + n), 0.143, 0.14 + 0.036 * n, 'sand', 0.3 - n * 0.18);
          note(at(12 + n), 0.26, 149 - 22 * n, 0.119, 0.18 - n * 0.13, 'drum');
        }
      } else {
        for (const n of [7, 15]) air(at(n), 0.11, 0.102, 'sand', -0.17);
      }
    }
    if (bar % 4 === 0) air(at(0), 0.94, 0.138, 'silk', -0.26);
    if (bar % 8 === 7) air(at(8), pulse * 10.6, 0.224, 'sand', 0.27, pulse * 7.96);
    yield;
  }
  return finish(0.113);
}
