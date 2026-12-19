// The pilots' call and the furnace dragon's answer. Both pieces are in
// compound time. Each row of the melody spans two bars of six eighths.
// A dash is a rest, dots sustain the last note. Pitches are MIDI keys.
import { hz, stereo } from './instruments.mjs';

const chords = {
  D: [38, 57, 62, 66], G: [43, 55, 59, 62], Bm: [35, 54, 59, 62], A: [33, 57, 61, 64],
  Em: [40, 55, 59, 64], Fsm: [42, 54, 57, 61], C: [36, 55, 60, 64],
  Bf: [34, 53, 58, 62], Dm: [38, 57, 62, 65], Gm: [43, 55, 58, 62],
  F: [41, 57, 60, 65], Ef: [39, 55, 58, 63]
};
const sky = [
  ['D',  'G',  '62 . 64 66 . 69   71 . . 67 . 64'],
  ['Bm', 'A',  '66 . 69 74 . .    73 . . 69 . -'],
  ['G',  'D',  '67 . 69 71 . 74   78 . . 76 . 74'],
  ['Em', 'A',  '71 . 69 67 . 64   69 . . - 57 61'],

  ['D',  'A',  '62 . . 69 . 74   73 . 71 69 . 64'],
  ['Bm', 'Fsm', '66 . 69 71 . 74  73 . . 69 . .'],
  ['G',  'Em', '71 . . 74 . 71   67 . 69 71 . 76'],
  ['A',  'A',  '73 . . 71 . .    69 . . . - -'],

  ['Bm', 'G',  '- . . 66 . 69    71 . . . - -'],
  ['D',  'A',  '69 . . 66 . 64   61 . . . - -'],
  ['Em', 'G',  '64 . . 67 . .    71 . . 69 . 67'],
  ['Bm', 'A',  '66 . . 62 . 66   64 . 69 73 . -'],

  ['D',  'G',  '74 . 76 78 . 76   74 . . 71 . 67'],
  ['Bm', 'Fsm', '66 . 69 71 . 74   73 . . 69 . -'],
  ['G',  'D',  '67 . . 71 . 74    78 . 76 74 . 69'],
  ['Em', 'A',  '71 . 69 67 . 64   61 . . 57 59 61']
];
const furnace = [
  ['Dm', 'Dm', '50 . . - 57 62   65 . . 64 . 62'],
  ['Bf', 'A',  '58 . . - 53 58   61 . . 57 - -'],
  ['Dm', 'F',  '62 . . 57 . 62   65 . 67 69 . .'],
  ['Ef', 'A',  '70 . . 67 . 63   64 . . 61 . -'],

  ['Dm', 'Bf', '62 . 65 69 . .   70 . . 65 . 62'],
  ['C',  'Gm', '67 . 64 60 . 64  62 . . 58 . -'],
  ['Bf', 'C',  '65 . . 62 . 65   67 . . 72 . .'],
  ['A',  'A',  '73 . . 69 . .    64 . . - 61 64'],

  ['Dm', 'F',  '65 . . . - -   69 . . . - -'],
  ['Gm', 'Ef', '70 . . 69 . 67 63 . . . . -'],
  ['Bf', 'Gm', '62 . . . . -   67 . . 65 . 62'],
  ['A',  'A',  '61 . . 64 . 67 69 . 73 76 . -'],

  ['Dm', 'C',  '74 . . 69 . 65   67 . 64 60 . -'],
  ['Bf', 'A',  '62 . 65 70 . .   69 . 64 61 . -'],
  ['Gm', 'Dm', '67 . . 70 . 67   65 . . 62 . .'],
  ['Ef', 'A',  '63 . 67 70 . .   69 . . 64 . 61']
];

// Rendering yields after each bar for hosts without module workers.
export function* score(boss) {
  const pulse = 60 / (boss ? 124 : 104) / 3;
  const sheet = boss ? furnace : sky;
  const { note, air, finish } = stereo(sheet.length * 12 * pulse, true);
  for (let row = 0; row < sheet.length; row++) {
    const [first, second, line] = sheet[row];
    const keys = line.split(/\s+/);
    const bridge = row >= 8 && row < 11, finale = row >= 12;
    for (let i = 0; i < 12; i++) {
      if (!(Number(keys[i]) > 0)) continue;
      const pitch = Number(keys[i]);
      let span = 1;
      while (keys[i + span] === '.') span++;
      const at = (12 * row + i) * pulse;
      const gain = bridge ? 0.094 : (span === 1 ? 0.092 : 0.118);
      note(at, pulse * span + 0.08, hz(pitch), gain, -0.13, bridge ? 'bell' : 'section');
      if (!bridge && span > 1) {
        note(at + 0.018, span * pulse + 0.12, hz(pitch - 12) * 1.002, finale || boss ? 0.093 : 0.062, 0.31, 'horn');
      }
      if (!boss && i % 3 === 0) {
        note(at + 0.028, 0.9, hz(pitch + 12), 0.028, 0.41);
      }
    }
    for (const [side, chord] of [first, second].entries()) {
      const [root, ...harmony] = chords[chord];
      const bar = row * 2 + side;
      const at = step => (bar * 6 + step) * pulse;
      const lift = bar % 8 === 7, turn = bar % 8 === 0;
      harmony.forEach((key, n) => {
        note(at(0) + n * 0.008, 6 * pulse + 0.31, hz(key), bridge ? 0.047 : 0.039, (n - 1) * 0.52, 'pad');
      });
      const harp = bar % 2 ? [2, 1, 0, 1, 2, 1] : [0, 1, 2, 1, 2, 1];
      for (let n = 0; n < 6; n++) {
        const accent = n % 3 === 0;
        const key = harmony[harp[n]];
        if (boss && !bridge) {
          note(at(n), pulse * (accent ? 1.6 : 1.05), hz(accent ? root + 12 : key), accent ? 0.099 : 0.053, n % 2 ? 0.36 : -0.32, 'pluck');
        } else {
          note(at(n), pulse * 4, hz(key + (n === 4 ? 12 : 0)), accent ? 0.075 : 0.049, n % 2 ? 0.42 : -0.38, 'pluck');
        }
      }
      note(at(0), pulse * (bridge ? 6 : 3.2), hz(root), 0.164, 0, 'bass');
      if (!bridge) {
        note(at(3), pulse * (lift ? 1.95 : 2.87), hz(root + (boss && !side ? 0 : 7)), 0.124, 0, 'bass');
        if (boss || finale) note(at(5), pulse, hz(root + 12), 0.088, 0, 'bass');
        note(at(0), 0.52, boss ? 56 : 70, turn ? 0.26 : 0.206, 0, 'drum');
        if (boss || bar % 4 === 2) note(at(2), 0.29, 90, 0.12, -0.16, 'drum');
        note(at(3), 0.36, boss ? 88 : 148, 0.121, 0.14, 'drum');
        air(at(3), 0.27, boss ? 0.29 : 0.243, 'sand');
        if (bar % 4 === 0) note(at(0), 0.62, 112, 0.121, -0.26, 'drum');
        if (boss && (side || turn)) note(at(3), 0.59, 435, 0.052, 0.42, 'steel');
        if (!boss && side) air(at(5), 0.18, 0.052, 'silk', -0.36);
        if (lift) {
          for (let n = 0; n < 4; n++) {
            note(at(4 + n / 2), 0.26, 144 - n * 19, 0.06 + n * 0.018, n * 0.17 - 0.28, 'drum');
            air(at(4 + n / 2), 0.116, 0.093 + 0.02 * n, 'sand');
          }
        }
      }
      if (turn) air(at(0), 1.26, 0.136, 'silk', 0.34);
      if (lift) air(at(2), pulse * 5.3, 0.121, 'sand', -0.35, pulse * 3.9);
      yield;
    }
  }
  return finish(0.19);
}
