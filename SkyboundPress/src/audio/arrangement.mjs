// One digit per eighth note in a pentatonic scale, 6 is the octave above 1.
// A bar begins with its bass degree. Dots leave space, dashes sustain the reed.
// The four phrases are rotated between pages, so the same volume has four openings.
export const books = [
  {
    // 雨后印坊 · Loose pairs of plucked notes, then a flute across the eaves.
    root: 293.665, level: 1, scale: [0,2,4,7,9], pulse: 30/104, swing: .076, meter: 8,
    phrases: [
      ['13.46-743','52-..3.21','42.45.423','11--..123',
       '53.46-789','48-.64-32','24.32-1.2','11---..12'],
      ['13-2.134.','54.65-43.','37-6.4.32','42--.4.56',
       '56.45.689','38--.764.','23.245.42','11---....'],
      ['56--.8.76','44-.32-34','36.47-658','57--.6.43',
       '42-4.5.67','58.9.864.','27-6.4.32','44--..234'],
      ['13.46-743','52-3.2.1.','42.45.467','16--..643',
       '56.78.964','43-2.4.32','23.24-2.1','11---....']
    ]
  },
  {
    // 夜市灯河 · The boat rocks in two groups of three. A low answer against the lanterns.
    root: 220, level: .85, scale: [0,3,5,7,10], pulse: 20/76, swing: 0, meter: 6,
    phrases: [
      ['14.56-4','23.21..','32.35.7','46--.54',
       '14.56-8','27.65.3','43-24.5','16--.34',
       '53.54.3','22-1.23','44.32.4','11--...'],
      ['16-4.67','37.8.76','54.56.7','49--.87',
       '28-76.5','37.54.3','52.35.4','46--..5',
       '34-32.3','24.3.21','43.24.2','11--.35'],
      ['56.78-9','39.87.6','27-54.5','46--.34',
       '36.45.6','58-7.56','24.32.4','43--.21',
       '12.35.4','23.54.3','54-5.76','44--...'],
      ['14.56-4','23.21.2','33.57.8','46--.54',
       '14.56-8','29.87.6','45.74.5','16--.45',
       '36.54.3','22.34.3','42-41.2','11--...']
    ]
  },
  {
    // 天河铜漏 · A bronze escapement divides the bar 3 + 3 + 2.
    root: 349.228, level: 1.09, scale: [0,2,4,7,9], pulse: 30/94, swing: 0, meter: 8,
    phrases: [
      ['11..4..67','56--.4..3','24..2.123','41---..45',
       '36..8..97','58--.6..4','47.64..32','11---....'],
      ['53..6..45','46-4.3..2','31..3..47','26--..478',
       '57..9..86','48-7.4..3','22..4.532','11---..34'],
      ['36--.7.86','49--.8..7','56..4..32','24-5.6..7',
       '38.76..45','56--.3.42','42..1.234','44---....'],
      ['11..4..67','56--.4..3','24..2.467','48-6.4..5',
       '36..8..97','58--.6.43','42.43..21','11---....']
    ]
  }
];

export function pitch(book, degree) {
  const i = degree - 1;
  return book.root * 2 ** (Math.floor(i / 5) + book.scale[(i % 5 + 5) % 5] / 12);
}

const loom = [[0,3,4,7],[0,2,3,5],[0,3,6,7]];
const reply = [[0,3,5,3],[0,2,4,2],[0,4,3,5]];
const pulse = [[0,4],[0,3],[0,3,6]];

// The higher voices leave room for the player's own notes. Wind answers from
// the right, hill from the left. Only the active layers cost mixer voices.
export function playStep(play, step, s) {
  const {chapter, index, rows} = s.course, book = books[chapter];
  const {meter, phrases} = book;
  const bar = Math.floor(step / meter), slot = step % meter, bars = phrases[0].length;
  const section = (Math.floor(bar / bars) + index % 4) % 4;
  const line = phrases[section][bar % bars], bass = Number(line[0]);
  const lead = Number(line[slot + 1]), strong = pulse[chapter].includes(slot);
  const moving = s.speed > 3 && !s.sticky;
  const surge = s.draft > 0 || s.wind > 0;
  const home = s.row >= rows.length - 7, chain = s.combo >= 4;
  const bassHz = pitch(book, bass) / (bass >= 4 ? 4 : 2);

  if (lead) {
    const hz = pitch(book, lead), hold = line[slot + 2] === '-';
    const bell = chapter === 2 ? section !== 2 : section === 2 && bar % 4 === 2;
    if (hold) play('bamboo', .49, hz / 440, .07);
    else if (bell) play('bronze', strong ? .51 : .4, hz / 660, .1);
    else play('silk', strong ? .61 : .49, hz / 440, -.09);
    if (hold && (home || section === 3)) play('silk', .27, hz / 440, -.3);
  }

  if (slot === 0) play('bass', moving ? .55 : .43, bassHz / 146.832, -.04);
  const pick = loom[chapter].indexOf(slot);
  if (pick > 0 && (moving || pick === 2) && (pick !== 3 || chain || section % 2)) {
    const hz = pitch(book, bass + reply[chapter][pick] - 5);
    // Low notes use the short bass string. Slowing a high string here would
    // muddy the triplets and leave up to fourteen string tails overlapping.
    if (hz < 275) play('bass', lead ? .19 : .34, hz / 146.832, -.34);
    else play('silk', lead ? .18 : .32, hz / 440, -.34);
  }
  if (moving && strong) {
    const rate = chapter === 1 ? 1.18 : chapter === 2 ? .88 : 1;
    play('drum', slot === 0 ? .38 : .25, rate, 0);
  }
  if (moving && (slot === meter - 2 || (chain && slot === 1))) {
    play('paw', slot === 1 ? .155 : .21, chapter === 1 ? 1.68 : 1.47, .28);
  }
  if ((surge || home) && slot % 2 === 1) {
    const n = bass + [5,3,2,3][slot >> 1];
    play('bronze', lead ? .12 : .22, pitch(book, n) / 660, .4);
  } else if (s.choice === -1 && slot === meter - 2 && bar % 2 === 0) {
    play('bass', .27, 1.5 * bassHz / 146.832, -.25);
  }
  if (moving && (home || chain || surge) && slot === meter - 1) play('jump', .18, 1.15, .19);

  return book.pulse * (1 + (slot % 2 ? -book.swing : book.swing));
}
