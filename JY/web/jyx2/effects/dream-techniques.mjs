// Original magic row, not eft sheet. The last three columns set the number
// of strokes, the signed rake of the gesture, and the brush pressure.
const jade = [0x132239, 0x167270, 0x87ead2, 0xffdc8b];
const gold = [0x431e24, 0xb35117, 0xffbb43, 0xffedaf];
const ice = [0x14203c, 0x2c69bd, 0x83e5ff, 0xcffffa];
const pearl = [0x172139, 0x536699, 0xc6ecff, 0xffe5ab];
const cinnabar = [0x320f22, 0xc42c22, 0xff723b, 0xffda74];
const wine = [0x251124, 0x982445, 0xff6681, 0xffcda4];
const lilac = [0x231937, 0x6550a4, 0xc3a0ff, 0xffdbbd];
const moss = [0x102731, 0x327745, 0xbeed61, 0xffd687];
const bronze = [0x1e1624, 0x935538, 0xe5a564, 0xffdb91];
const ink = [0x090e1c, 0x223e59, 0x86babe, 0xffc269];
const blossom = [0x3a1832, 0xb04572, 0xffabcd, 0xffedba];

const scores = [
  // 拳掌、指劲、内功
  ['palm', pearl, 1, 0, .72], ['palm', ice, 2, -9, 1.15], ['palm', jade, 2, 6, .84],
  ['palm', gold, 3, -6, .92], ['coil', moss, 2, 9, .86], ['claw', moss, 4, -15, 1],
  ['thunder', wine, 7, 8, 1.1], ['vortex', gold, 2, 17, .88], ['frost', pearl, 4, 11, .85],
  ['claw', bronze, 3, -22, 1.23], ['wind', jade, 3, 12, .84], ['palm', bronze, 1, 5, 1.5],
  ['ray', lilac, 2, -6, .8], ['frost', ice, 7, -12, 1.18], ['bloom', gold, 8, 11, 1],
  ['sun', gold, 6, -11, 1.1], ['vortex', ink, 3, -18, 1.16], ['frost', moss, 5, 5, 1],
  ['dragon', bronze, 3, 7, 1.14], ['ray', gold, 1, 0, 1.28], ['vortex', jade, 2, -24, 1.27],
  ['wind', pearl, 2, -8, .78], ['voice', moss, 3, -5, 1.2], ['stars', ice, 5, -9, 1.02],
  ['palm', lilac, 4, -12, 1], ['dragon', gold, 5, -6, 1.3], ['bloom', wine, 12, 21, .92],
  ['drain', moss, 3, 8, 1.06], ['drain', lilac, 5, -13, .92], ['drain', jade, 2, 18, 1.4],
  ['ray', ice, 6, 5, .91],
  // 剑势
  ['sword', ink, 1, 7, .86], ['sword', jade, 2, -14, .82], ['frost', ice, 3, -21, .9],
  ['sword', pearl, 2, 16, .9], ['sword', bronze, 1, 24, 1.21], ['wind', pearl, 3, -18, .8],
  ['sword', pearl, 1, -19, 1.05], ['sword', ice, 3, 19, .95], ['rain', gold, 4, 3, .9],
  ['sword', blossom, 2, -23, .9], ['vortex', pearl, 2, 23, .81], ['bloom', blossom, 7, -21, 1.1],
  ['sword', ink, 3, -7, 1.38], ['frost', pearl, 6, 23, .98], ['wind', bronze, 5, 8, 1.1],
  ['wind', cinnabar, 2, -22, 1], ['sword', pearl, 2, -5, 1.15], ['rain', jade, 3, -9, 1.15],
  ['sword', blossom, 2, 12, .78], ['wind', ice, 3, 16, 1.1], ['sword', wine, 4, 12, .9],
  ['thunder', ice, 4, -14, 1.34], ['stars', pearl, 7, 17, .89], ['coil', gold, 3, -7, .9],
  ['sword', jade, 3, 7, 1], ['voice', jade, 4, -11, .79], ['sword', ink, 1, 14, 1.82],
  ['vortex', pearl, 3, -14, .94], ['rain', bronze, 2, 8, 1.22], ['ray', wine, 4, -19, .79],
  ['rain', gold, 9, -13, 1.12],
  // 刀势、奇门
  ['saber', pearl, 1, 25, .9], ['saber', wine, 2, -18, 1.23], ['wind', ink, 4, 19, 1.12],
  ['saber', jade, 2, 16, 1.06], ['fire', cinnabar, 5, 18, 1.12], ['saber', gold, 3, 11, 1.26],
  ['thunder', gold, 5, 23, 1.38], ['claw', gold, 2, 16, 1.13], ['wheel', bronze, 1, 12, 1.22],
  ['thunder', lilac, 3, -7, .86], ['stars', cinnabar, 3, 7, 1.15], ['staff', bronze, 2, 19, .88],
  ['fire', cinnabar, 7, -8, 1.27], ['claw', ink, 2, -14, 1.38], ['claw', moss, 6, 12, .8],
  ['coil', moss, 4, -13, 1], ['coil', bronze, 3, 16, 1.1], ['frost', ice, 5, -5, 1.3],
  ['ray', ink, 1, 12, 1.12], ['stars', ink, 4, -15, 1.28], ['saber', pearl, 2, -21, 1.18],
  ['voice', lilac, 6, 9, .87], ['coil', jade, 2, -16, 1.42], ['staff', gold, 3, -18, 1.02],
  ['staff', lilac, 4, 13, 1.21], ['staff', moss, 5, -11, .89], ['wheel', gold, 5, -16, .92],
  ['wind', jade, 4, -12, .95], ['palm', bronze, 1, 4, .82], ['voice', gold, 5, -3, 1.32],
  ['sun', gold, 9, 8, 1.24],
];

const techniques = scores.map(([form, palette, count, rake, weight], id) =>
  Object.freeze({ id, form, palette, count, rake, weight }));
export const technique = id => Number.isInteger(id) ? techniques[id] : undefined;
