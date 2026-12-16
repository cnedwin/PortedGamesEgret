// 竹湾灯会 · Lanterns on the Bay. A sixteenth per character. Lower case
// starts on D4, upper case on D5. A dash holds a note, a dot leaves air.
const pitch = { l: 57, m: 59, d: 62, e: 64, f: 66, a: 69, b: 71, D: 74, E: 76, F: 78, A: 81 };
const chords = {
  // bass, fifth, three strings (a 6th or a 9th colours each open voicing)
  D: [38, 45, 57, 64, 66],
  A: [33, 40, 57, 59, 64],
  B: [35, 42, 54, 62, 69],
  G: [31, 38, 55, 59, 69],
  E: [40, 47, 55, 59, 62],
  F: [42, 49, 54, 61, 69],
};
function phrase(harmony, ...lines) {
  return lines.map((line, bar) => {
    const grid = line.replaceAll(' ', '');
    const notes = Array(16);
    for (let i = 0; i < 16; i++) {
      if (!pitch[grid[i]]) continue;
      let len = 1;
      while (grid[i + len] === '-') len++;
      notes[i] = [pitch[grid[i]], len];
    }
    return { chord: chords[harmony[bar]], notes };
  });
}

// A short rising call, its falling answer and a deliberate breath before
// the pickup. The last bar of each eight leads into the next section.
const call = phrase('DABGDEAD',
  'd--f a--. b-a- f--.',
  'e--- --.d e-f- a---',
  'b--a f--. d-e- f--.',
  'a--- b--- D--- ..ba',
  'f--a b--. a-f- e--d',
  'e--- --.f e-d- m---',
  'l--d e--. f-a- e--.',
  'd--- ---- .... ..ef');
const answer = phrase('GADBGEAD',
  'a-b- D--- --.b a--.',
  'e--f a--- .... .efa',
  'D--E F--. E-D- a---',
  'b--- ---- .... .fab',
  'D--b a--- b-a- f---',
  'e--- ..dm e-f- e--.',
  'a--f e--. l-d- e---',
  'd--- ---- .... l-m-');
const crossing = phrase('BFGDBGEA',
  'm--- d-f- ..a- f--d',
  'l--- --.l a--- f---',
  'm-d- e--. ..ed m---',
  'f--- ---- a--f e-d-',
  'm--- d-f- ..a- b--a',
  'D--- --.b a-f- d---',
  'e--f e--d m--- ..dm',
  'l--- e--- a--- ..ef');
const returnHome = phrase('DABGDEAD',
  'd--f a--. b-a- f--.',
  'e--- ..fe a--- ..ab',
  'D--b a-f- b--- ..ba',
  'D--- ---- ..b- D-E-',
  'F--E D--- a--f a-b-',
  'e--- ..fe d--- m-d-',
  'e--f a--. E-D- a--b',
  'D--- ---- .... ..la');
const chase = phrase('BBGAFBGA',
  'm-m. d--m f--- ..dm',
  'm-m. d--m a--- f---',
  'b--a f-d- m--d e--.',
  'l--- ..la e-e. f-e-',
  'f-f. a--f e--- ..ef',
  'b--a b-D- f--- ..fa',
  'b-D- E--. D-b- a-f-',
  'e--- a--- .... fedl');

// A dancing answer in the same key, eight bars. A long streak moves
// between this melody and the island hook instead of looping the danger cue.
const parade = phrase('DGBADGAD',
  'd-fa b-.a f-d. e-f-',
  'a--b D--. b-a- f---',
  'b-d- f-a. D-b. a-f-',
  'e--- ..fe a--- .def',
  'a-b- D-E. F--E D--.',
  'b-a. f-a. b--- .a-b',
  'D--- E-D. a-f. e---',
  'd--- ---- .l-d e-f-');

const form = [call, answer, crossing, returnHome, answer, call, crossing, returnHome];
const tempo = [94, 119, 132, 143];
export const sixteenth = level => 15 / tempo[level];

// 'play' receives a sample, MIDI key, length in seconds and velocity,
// optionally a start delay. Groove and harmonic changes share one clock.
export function scoreStep(step, level, lit, tick, play, rainbow = false) {
  const bar = Math.floor(step / 16), i = step % 16, row = bar % 8;
  const quiet = level === 0, urgent = level >= 2, boss = level === 3;
  const part = Math.floor(bar / 8);
  const tune = boss ? chase : lit && !quiet ? (part % 2 ? parade : answer)
    : urgent ? crossing : form[part % form.length];
  const { chord, notes } = tune[row];
  const flute = (Math.floor(bar / 4) + Math.floor(part / 8)) % 2 === 0;
  const note = notes[i];
  if (note) {
    const [key, beats] = note;
    const wind = flute && beats > 1;
    const length = tick * beats * (wind ? .97 : .87) + (wind ? 0 : .12);
    const velocity = (beats === 1 ? .092 : beats > 3 ? .166 : .145) * (key > 74 ? .83 : 1);
    play(wind ? 'dizi' : 'pipa', key, length, velocity);
    if ((lit || (part % 4 === 3 && row >= 4)) && (beats >= 3 || (lit && i === 0)))
      play('glass', key + 12, .42, .068, .022);
  }
  // A round pizzicato bass. Leave off the kick at the ends of phrases.
  if (i === 0 || i === 8 || (!quiet && i === 14 && row % 2) || (boss && i === 6)) {
    const pitch = i === 0 ? chord[0] : i === 8 ? chord[1] : chord[0] + 12;
    play('bass', pitch, tick * (i % 8 ? 1.55 : quiet ? 6 : 3.6), i % 8 ? .128 : .21);
  }
  // Stagger the two bowed voices behind the pluck. On the bridge,
  // leave space for the exposed arpeggio and its answer.
  if ((i === 0 || i === 8) && !(part % 4 === 2 && !urgent)) {
    play('strings', chord[2], tick * 9, .071, .031);
    play('strings', chord[i === 0 ? 4 : 3], tick * 9, .069, .047);
  }
  if (quiet || (part % 4 === 2 && !urgent)) {
    if (i === 2 || i === 6 || i === 10 || i === 14)
      play('pipa', chord[2 + [0, 1, 2, 1][(i - 2) / 4]], tick * 4.5, .075, .008);
  } else if (i === 2 || i === 10 || (i === 6 && (urgent || lit || row % 2))) {
    play('pipa', chord[2], .15, .077);
    play('pipa', chord[i === 10 ? 3 : 4], .18, .068, .014);
  }
  // The glock answers from the opposite side in the singer's rests.
  if (row % 2 && (i === 12 || i === 14) && !notes[i])
    play('glass', chord[i === 12 ? 3 : 4] + 12, .46, .054);
  if (quiet) return;
  if (rainbow && i % 4 === 1) {
    // Syncopated glints announce the short score-multiplier window.
    play('glass', chord[2 + ((i >> 2) % 3)] + 24, tick * 2.3, .089, .015);
  }
  if (i === 0 || (i === 8 && row % 4 !== 3) || (i === 6 && (urgent || row % 2)) || (boss && i === 11))
    play('drum', i === 0 ? 36 : 38, .28, i === 0 ? .221 : .165);
  if (i === 4 || i === 12) {
    play('block', i === 4 ? 62 : 66, .12, .088);
    play('brush', 55, .138, .078, .009);
  }
  if (i % 4 === 2 || (urgent && i % 4 === 3))
    play('sand', 60, .08, i % 2 ? .036 : .069);
  if (row % 4 === 3 && (i === 10 || i === 13 || i === 15))
    play('drum', i === 10 ? 48 : 43, .16, i === 15 ? .18 : .121);
  if (i === 0 && row === 0 && (urgent || lit || part % 4 === 3))
    play('gong', boss ? 48 : 55, 1.3, .118);
}
