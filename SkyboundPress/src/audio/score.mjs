import { createSound } from './sound.mjs';
import { books, pitch, playStep } from './arrangement.mjs';

const beads = [4,5,6,8,7,9];
const feet = [.94,1.06,.98,1.1,1,.91];
const ahead = .11;

export async function createScore(scope) {
  return conduct(await createSound(scope));
}

// Keep the score clock separate from the simulation. The output can be locked,
// suspended by the browser, or continue ticking during a visit to Settings.
export function conduct(synth) {
  let step, due, lastNote, duckUntil, stride, foot, airborne, glyphs;
  let mode, music, sound, lastTap = -Infinity;
  function stopMusic() {
    synth.stop('music');
    if (lastNote > synth.now) step--; // The next note was queued but not yet heard.
    if (duckUntil) synth.duck(false);
    due = lastNote = undefined;
    duckUntil = 0;
  }
  function reset() {
    stopMusic();
    synth.stop('effects');
    step = stride = foot = glyphs = 0;
    airborne = false;
  }
  function sync(next, opt) {
    if (music !== opt.music) {
      music = opt.music;
      synth.mute('music', !music);
      if (!music) stopMusic();
    }
    if (sound !== opt.sound) {
      sound = opt.sound;
      synth.mute('effects', !sound);
      synth.mute('ui', !sound);
      if (!sound) synth.stop('effects');
    }
    if (mode !== next) {
      if (mode === 'play' || mode === 'fall') {
        if (next !== 'play') stopMusic();
        if (next !== 'play' && next !== 'fall') synth.stop('effects');
      }
      mode = next;
    }
  }
  function tap(opt) {
    if (opt.sound && synth.ready && synth.now - lastTap > .045) {
      lastTap = synth.now;
      synth.play('ui', 'paw', .35, 1.79);
    }
  }

  function effects(dt, s) {
    const events = s.events, book = books[s.course.chapter];
    const plate = s.tiles[s.standing] ?? s.tiles[s.course.rows[s.row][0]];
    const pan = Math.max(-.38, Math.min(.38, s.x * .082));
    const play = (id, level, rate = 1, side = pan, delay = 0) =>
      synth.play('effects', id, level, rate, side, delay);
    const mark = events.includes('verse') || events.includes('seal') ||
      events.includes('checkpoint') || events.includes('finish');
    if (mark && music && mode === 'play') {
      if (!duckUntil) synth.duck(true);
      duckUntil = synth.now + (events.includes('verse') ? .8 : .39);
    }

    // Subtle alternating contacts on causeways. Distance, not FPS, sets the cadence.
    if (s.grounded && s.speed > 1.8 && mode === 'play' && !events.includes('land')) {
      stride += dt * s.speed;
      if (stride >= 2.16) {
        stride %= 2.16;
        const rate = feet[foot++ % feet.length] * 1.32;
        play(plate.kind === 'bridge' ? 'jump' : 'paw', .115, rate, pan + (foot % 2 ? .1 : -.1));
      }
    } else stride = 0;

    let bead = s.beads;
    for (const event of events) if (event === 'bead') bead--;
    for (const event of events) {
      switch (event) {
        case 'jump':
          airborne = true;
          play('jump', .5, feet[foot++ % feet.length] * (s.glide ? .78 : 1.06));
          if (s.glide) play('wind', .36, 1.29, .35);
          break;
        case 'soar':
          airborne = true;
          play('page', .57, 1.32);
          play('wind', .44, 1.73, pan, .034);
          play('silk', .43, pitch(book, 8) / 440, pan, .072);
          break;
        case 'land': {
          const force = mark ? .25 : airborne ? .58 : .37;
          const rate = feet[foot++ % feet.length];
          if (plate.kind === 'bridge') play('page', force * 1.31, rate);
          else {
            play('paw', force, rate * (plate.kind === 'lift' ? .83 : 1));
            if (plate.kind === 'lift') play('bronze', .24, book.root / 660);
          }
          airborne = false;
          break;
        }
        case 'perfect':
          if (!mark && s.combo > 0) play('silk', .33, pitch(book, 3 + (s.combo - 1) % 4) / 440);
          break;
        case 'bead':
          play('drop', .42, pitch(book, beads[bead++ % 6]) / 660);
          break;
        case 'draft':
          play('wind', .49, 1.38);
          play('silk', .42, pitch(book, 6) / 440, -.27, .066);
          break;
        case 'snag':
          play('snag', .69);
          break;
        case 'fork':
          play('paw', .32, .82, -.58);
          play('paw', .32, 1.36, .58, .12);
          break;
        case 'mountain':
          play('drum', .55, .76, -.38);
          play('bass', .54, book.root / 293.664, -.26, .045);
          break;
        case 'wind':
          play('wind', .73, .8, .43);
          play('bamboo', .45, pitch(book, 6) / 440, .32, .055);
          break;
        case 'checkpoint':
          play('stamp', .56, .8);
          play('silk', .48, book.root / 440, 0, .07);
          break;
        case 'seal':
          play('stamp', .65);
          play('bronze', .6, pitch(book, 3 + s.stamps.length) / 660, 0, .068);
          break;
        case 'glyph': {
          const slot = Math.max(0, 31 - Math.clz32(s.glyphs & ~glyphs)) % 3;
          if (!mark) play('paw', .33, 1.48);
          play('bronze', mark ? .27 : .48, pitch(book, 4 + slot * 2) / 660, pan, .028);
          break;
        }
        case 'verse':
          play('stamp', .56, 1.1);
          play('verse', .7, book.root / 330, 0, .094);
          break;
        case 'fall':
          play('fall', .63);
          break;
        case 'respawn':
          airborne = false;
          play('page', .4, .85);
          break;
        case 'finish':
          play('stamp', .66, .91);
          play('finish', .77, book.root / (book.root > 330 ? 440 : 220), 0, .11);
          break;
      }
    }
  }

  function frame(dt, s, opt) {
    sync(s.mode, opt);
    if (!synth.ready) return;
    const now = synth.now;
    if (sound) effects(dt, s);
    glyphs = s.glyphs;
    if (!music || !s.started || mode !== 'play') return;
    if (duckUntil && now >= duckUntil) {
      synth.duck(false);
      duckUntil = 0;
    }
    // Never dump missed beats on the first frame after a stall.
    if (due === undefined || due < now - ahead) due = now;
    if (due <= now + ahead) {
      lastNote = due;
      const delay = Math.max(0, due - now), level = books[s.course.chapter].level;
      due += playStep((id, vol, rate, pan) => synth.play('music', id, vol * level, rate, pan, delay), step++, s);
    }
  }
  reset();
  return {reset, sync, tap, frame};
}
