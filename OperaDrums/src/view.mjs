// The Egret overlay follows the audio clock. It paints the notes, instruments and strike feedback without touching the score.
import { LEAD } from './sim/chart.mjs';
import { CLEAR, SCORE } from './sim/judge.mjs';
import { ROMAN } from './sim/songs.mjs';
import { createEncoreStage } from './encore-stage.mjs';
import {
  ASH, BRONZE, CORAL, GOLD, INK, IVORY, JADE, NOTE_HALF,
  drawFlecks, drawImpact, drawLane, drawMount, drawReceiver, drawResonance, drawSeal, drawStick, drawStrip, rect, sealScale
} from './stage-drawing.mjs';

/** The instruments' picture, by the address the page loads it at. */
export const INSTRUMENTS = 'assets/instruments.png';
export const LAYOUT = Object.freeze({
  laneY: 203, laneTop: 146, laneBottom: 262, hitX: 168, gaugeY: 298, gaugeLeft: 395, gaugeRight: 755, spawnX: 1008
});
const JUDGEMENT_Y = 296;
const KINDS = ['drum', 'gong'];
const SLOWEST = 260;
const AFTERGLOW = 0.25;
const clamp = (value) => Math.max(0, Math.min(1, value));

export function createView(game, { words, roman, parent, place }) {
  // Keep the moving rectangles and their glyphs in separate passes so the engine can batch each together.
  // All of it is drawn in the stage's own 960 × 540 units, under `parent`, which the page places and scales.
  const layer = () => game.sprite(undefined, parent);
  const layers = {
    lane: layer(), guides: layer(), receiver: layer(), flares: layer(), rolls: layer(),
    notes: layer(), labels: layer(), furnishings: layer(), stage: layer(),
    effects: layer(), words: layer()
  };
  function sprite(draw, layer, x = 0, y = 0) {
    const node = game.sprite(draw, layer);
    node.x = x;
    node.y = y;
    return node;
  }
  function label(text, x, y, size, color = IVORY, alignment = 'center') {
    return game.text(text, { x, y, size, color, align: alignment, baseline: 'middle', bold: true,
      stroke: size >= 29 ? 2 : 1.25, strokeColor: INK, layer: layers.words });
  }
  const { hitX, laneY, laneTop, laneBottom, gaugeY, gaugeLeft, gaugeRight, spawnX } = LAYOUT;
  sprite((g) => drawLane(g, LAYOUT), layers.lane);
  sprite(drawReceiver, layers.receiver, hitX, laneY);
  const encoreStage = createEncoreStage(game, layers.receiver, LAYOUT);

  const guides = Array.from({ length: 12 }, () =>
    sprite((g) => {
      rect(g, GOLD, -1, laneTop + 12, 2, laneBottom - laneTop - 24);
      for (const y of [laneTop + 9, laneBottom - 13]) rect(g, IVORY, -5, y, 10, 4);
    }, layers.guides)
  );
  const beats = Array.from({ length: LEAD.beats }, (_, index) => {
    const lamp = sprite((g) => {
      rect(g, BRONZE, -7, -7, 14, 14);
      rect(g, GOLD, -5, -5, 10, 10);
      rect(g, IVORY, -3, -3, 6, 6);
    }, layers.lane, 840 + index * 23, gaugeY);
    lamp.rotation = 45;
    return lamp;
  });

  const gaugeWidth = gaugeRight - gaugeLeft;
  sprite((g) => {
    rect(g, 0x090e0e, -5, -12, gaugeWidth + 10, 24, 0.8);
    rect(g, BRONZE, -3, -8, gaugeWidth + 6, 16);
    rect(g, INK, -2, -7, gaugeWidth + 4, 14);
    for (let x = 12; x < gaugeWidth; x += 12) rect(g, BRONZE, x, -3, 2, 6, 0.67);
  }, layers.lane, gaugeLeft, gaugeY);
  const gaugeFill = [CORAL, JADE].map((color) => sprite((g) => {
    // A hard silk highlight stays two units high as the bar fills.
    g.beginLinearGradientFill(0, -5, 0, 5, [
      { offset: 0, color: IVORY }, { offset: .2, color: GOLD },
      { offset: .2, color }, { offset: .8, color }, { offset: 1, color: INK }
    ]).drawRect(0, -5, gaugeWidth, 10).endFill();
  }, layers.lane, gaugeLeft, gaugeY));
  const threshold = sprite((g) => {
    rect(g, IVORY, -1, -11, 2, 22);
    rect(g, GOLD, -4, -12, 8, 3);
  }, layers.lane, gaugeLeft, gaugeY);
  const gaugeLabel = label('', gaugeLeft - 14, gaugeY, 24, IVORY, 'right');

  // The painted instruments sit behind fixed vector fittings and moving mallets.
  game.image(INSTRUMENTS, { x: 177, y: 399, width: 218, height: 112, layer: layers.furnishings })
    .catch((cause) => console.warn('Instrument artwork was unavailable.', cause));
  sprite(drawMount, layers.stage);
  // The painted centres are (119, 384) and (225, 392). At contact both pivots point
  // there; between strikes the handles spring back past their resting angles.
  function mallet(gong, x, y, cx, cy, rest) {
    const stick = sprite(g => drawStick(g, gong), layers.stage, x, y);
    const light = sprite(g => drawResonance(g, gong), layers.stage, cx, cy);
    const contact = Math.atan2(cy - y, cx - x) * 180 / Math.PI;
    light.visible = false;
    return { stick, light, rest, contact, age: 1, strength: 0 };
  }
  const mallets = {
    drum: mallet(false, 87, 358, 119, 384, 9),
    gong: mallet(true, 191, 359, 225, 392, -10)
  };

  // Fixed pools under the note faces. One gong can still be ringing when the next
  // drum lands. A second hand accents the same stroke without covering its successor.
  function flare(kind, big = false) {
    const ring = sprite(g => drawImpact(g, kind, big), layers.flares, hitX, laneY);
    const flecks = sprite(g => drawFlecks(g, kind, big), layers.flares, hitX, laneY);
    ring.visible = flecks.visible = false;
    return { ring, flecks, age: 1, span: 0, strength: 0 };
  }
  const impacts = { drum: flare('drum'), gong: flare('gong'), accent: flare('gong', true) };
  const plumes = Object.values(impacts);
  const reprise = sprite(g => {
    for (const side of [-1, 1]) {
      const x = side * 36;
      rect(g, GOLD, x - 1, -16, 2, 32);
      rect(g, IVORY, x - 2, -4, 4, 8);
      rect(g, GOLD, x - 1 + side * 5, -7, 2, 14, 0.72);
    }
  }, layers.effects, 279, 310);
  reprise.visible = false;

  const judgement = label('', hitX, JUDGEMENT_Y, 33);
  const timing = label('', hitX, JUDGEMENT_Y + 33, 22);
  const combo = label('', 279, JUDGEMENT_Y, 29, GOLD);
  const comboLabel = label('', 279, JUDGEMENT_Y + 28, 18, IVORY);
  const live = new Map();
  const spare = new Map();
  let looks = [];
  let shownChart = null;
  let english = roman();
  let warm = 0;
  let gaugeShown = -1;
  let judgementAge = 99;
  let rollFlash = 0;
  let lastCombo = 0;
  let streakAge = 1;
  let noteScale = new Float32Array();
  let shownSpeed = -1;

  function setScene(open) {
    for (const layer of Object.values(layers)) layer.visible = open;
  }
  setScene(false);

  function showGauge(level, value) {
    const fraction = clamp(value / 100);
    const clear = CLEAR[level];
    threshold.x = gaugeLeft + gaugeWidth * clear / 100;
    for (let index = 0; index < gaugeFill.length; index++) {
      const bar = gaugeFill[index];
      bar.visible = fraction > 0 && (value >= clear) === (index === 1);
      bar.scaleX = fraction;
    }
  }

  function showGuides(time, speed) {
    const beatLength = 60 / shownChart.bpm;
    const beatAtHit = (time - LEAD.seconds) / beatLength;
    const firstBeat = Math.max(0, Math.ceil(beatAtHit));
    for (let index = 0; index < guides.length; index++) {
      const guide = guides[index];
      const beat = firstBeat + index;
      const x = hitX + (beat - beatAtHit) * beatLength * speed;
      guide.visible = x < 960 && beat < shownChart.beats;
      if (!guide.visible) continue;
      guide.alpha = beat % 4 === 0 ? 0.32 : 0.14;
      guide.x = x;
    }
    const beatIndex = Math.floor(beatAtHit);
    for (let index = 0; index < beats.length; index++) {
      beats[index].alpha = beatIndex >= 0 && beatIndex % LEAD.beats === index ? 1 : 0.29;
    }
  }

  const lookOf = (note) => note.roll ? 'roll' : [note.kind, note.big, note.syllable].join(':');
  function writeGlyph(entry) {
    const { label: glyph, note } = entry;
    glyph.text = english ? ROMAN[note.syllable] : note.syllable;
    glyph.size = english ? (note.big ? 13 : note.kind === 'gong' ? 14 : 18) : (note.big ? 18 : 24);
  }
  function localize() {
    english = roman();
    for (const entry of live.values()) writeGlyph(entry);
    for (const list of spare.values()) for (const entry of list) writeGlyph(entry);
    gaugeLabel.text = words('gaugeName');
    gaugeLabel.size = english ? 19 : 24;
    judgement.size = english ? 24 : 33;
    timing.size = english ? 18 : 22;
    comboLabel.text = lastCombo >= 2 ? words('comboName') : '';
  }
  function makeNote(note) {
    const seal = sprite((g) => drawSeal(g, note), layers.notes);
    if (!note.roll && !note.big && note.kind === 'gong') seal.rotation = 45;
    const entry = { seal, note, scale: 0, look: lookOf(note), label: game.text('', {
      bold: true, size: 24, color: IVORY, align: 'center', baseline: 'middle',
      stroke: note.big ? 1.1 : .85, strokeColor: note.kind === 'gong' ? 0x482112 : 0x400e1a, layer: layers.labels
    }) };
    if (note.roll) {
      entry.strip = sprite(drawStrip, layers.rolls);
      entry.cap = sprite((g) => {
        rect(g, GOLD, -3, -17, 6, 34);
        rect(g, IVORY, -2, -13, 2, 26);
      }, layers.rolls);
    }
    writeGlyph(entry);
    return entry;
  }
  function showNote(entry, value) {
    entry.seal.visible = entry.label.visible = value;
    if (entry.strip) entry.strip.visible = entry.cap.visible = value;
  }
  function takeNote(note) {
    if (live.has(note.index)) return live.get(note.index);
    const entry = spare.get(looks[note.index])?.pop() ?? makeNote(note);
    showNote(entry, true);
    live.set(note.index, entry);
    return entry;
  }
  function parkNote(entry) {
    showNote(entry, false);
    if (!spare.has(entry.look)) spare.set(entry.look, []);
    spare.get(entry.look).push(entry);
  }
  function removeNotes() {
    const remove = (entry) => {
      game.remove(entry.seal);
      game.remove(entry.label);
      if (entry.strip) {
        game.remove(entry.strip);
        game.remove(entry.cap);
      }
    };
    for (const entry of live.values()) remove(entry);
    for (const list of spare.values()) for (const entry of list) remove(entry);
    live.clear();
    spare.clear();
  }
  function offscreen(note, run, time, lookahead) {
    return note.t - time > lookahead || (note.roll ? time >= note.t + note.roll
      : time > note.t + AFTERGLOW || run.judged.has(note.index));
  }

  function showNotes(run, time, speed) {
    if (english !== roman()) localize();
    if (warm > 0 && --warm === 0) for (const list of spare.values()) for (const entry of list) showNote(entry, false);
    const notes = shownChart.notes;
    // Speed is a player setting, not an animation. Recompute clearances once when
    // it changes; never move a note's centre to make the art fit.
    if (shownSpeed !== speed) {
      shownSpeed = speed;
      noteScale = Float32Array.from(notes, (_, i) => sealScale(notes, i, speed));
    }
    const lookahead = (spawnX - hitX) / speed;
    // Return outgoing notes before borrowing the incoming ones, even across a skip.
    for (const [index, entry] of live) if (offscreen(notes[index], run, time, lookahead)) {
      parkNote(entry);
      live.delete(index);
    }
    for (let index = Math.max(0, run.next - 12); index < notes.length; index++) {
      const note = notes[index];
      const end = note.t + note.roll;
      if (note.t - time > lookahead) break;
      if (offscreen(note, run, time, lookahead)) continue;
      const entry = takeNote(note);
      const position = hitX + (note.t - time) * speed;
      const scale = noteScale[index];
      if (scale !== entry.scale) {
        entry.seal.scaleX = entry.label.scaleX = entry.scale = scale;
        entry.seal.scaleY = entry.label.scaleY = note.kind === 'drum' ? Math.max(0.73, scale) : scale;
      }
      entry.seal.x = entry.label.x = note.roll ? Math.max(hitX, position) : position;
      entry.seal.y = entry.label.y = laneY;
      entry.seal.alpha = entry.label.alpha = note.roll ? clamp((end - time) / 0.10)
        : clamp(1 - Math.max(0, time - end - 0.05) * 5);
      if (entry.strip) {
        const endX = hitX + (end - time) * speed;
        const left = entry.seal.x + NOTE_HALF - 2;
        entry.strip.visible = entry.cap.visible = endX > left;
        entry.strip.x = left;
        entry.cap.x = Math.max(left, endX);
        entry.strip.y = entry.cap.y = laneY;
        entry.strip.scaleX = Math.max(0, endX - left) / 100;
      }
    }
  }

  function mark(key, detail = '') {
    judgement.text = words(key);
    judgement.color = key === 'great' ? GOLD : key === 'ok' ? IVORY : ASH;
    timing.text = detail;
    judgementAge = 0;
  }
  function animateFeedback(seconds) {
    judgementAge += seconds;
    const alpha = clamp(1 - Math.max(0, judgementAge - 0.30) * 3.8);
    judgement.alpha = timing.alpha = alpha;
    judgement.y = JUDGEMENT_Y - (game.reducedMotion ? 0 : Math.min(judgementAge, 0.13) * 55);
    timing.y = judgement.y + 33;
    rollFlash = Math.max(0, rollFlash - seconds);
    const reduced = game.reducedMotion;
    for (const kind of KINDS) {
      const m = mallets[kind];
      if (m.age >= 0.25) continue;
      m.age += seconds;
      const t = Math.min(1, m.age / 0.25);
      const swing = t < 0.18 ? 1 : Math.cos((t - 0.18) * 5.1) * Math.pow((1 - t) / 0.82, 2);
      m.stick.rotation = reduced ? m.rest : m.rest + (m.contact - m.rest) * swing;
      m.light.visible = t < 1;
      m.light.alpha = m.strength * (1 - t);
      m.light.scaleX = m.light.scaleY = reduced ? 1 : 0.80 + 0.46 * t;
    }
    for (const plume of plumes) {
      if (plume.age >= plume.span) continue;
      plume.age += seconds;
      const t = Math.min(1, plume.age / plume.span);
      const remaining = 1 - t;
      const { ring, flecks, strength } = plume;
      ring.visible = t < 1;
      ring.alpha = strength * remaining * (reduced ? 0.52 : 1);
      ring.scaleX = ring.scaleY = reduced ? 1 : 0.84 + 0.34 * (1 - remaining * remaining);
      flecks.visible = !reduced && strength > 0.5 && t < 1;
      if (flecks.visible) {
        flecks.alpha = Math.min(1, strength * remaining * 1.44);
        flecks.scaleX = 0.48 + 0.35 * (1 - remaining * remaining);
        flecks.scaleY = 0.51 + 0.28 * t;
      }
    }
    if (streakAge < 0.5) {
      streakAge += seconds;
      const k = clamp(1 - streakAge / 0.5);
      reprise.visible = k > 0;
      reprise.alpha = k;
      reprise.scaleX = reduced ? 1 : 1.10 - k * 0.1;
      combo.scaleX = combo.scaleY = reduced ? 1 : 1 + 0.23 * k * k;
    }
  }

  function hit(kind, strength, accent = false) {
    const m = mallets[kind];
    m.age = 0;
    m.strength = strength;
    const plume = impacts[accent ? 'accent' : kind];
    plume.age = 0;
    plume.strength = strength;
    plume.span = accent ? 0.34 : kind === 'drum' ? 0.20 : 0.26;
  }

  function showCombo(count) {
    if (count === lastCombo) return;
    const milestone = count >= SCORE.comboEvery && Math.floor(count / SCORE.comboEvery) > Math.floor(lastCombo / SCORE.comboEvery);
    lastCombo = count;
    combo.text = count >= 2 ? String(count) : '';
    comboLabel.text = count >= 2 ? words('comboName') : '';
    combo.color = count >= SCORE.comboEvery ? GOLD : IVORY;
    if (count < 2) {
      reprise.visible = false;
      streakAge = 1;
      combo.scaleX = combo.scaleY = 1;
    }
    if (!milestone) return;
    streakAge = 0;
    if (game.reducedMotion) return;
    const at = place(274, 307);
    game.burst(at.x, at.y, { color: GOLD, count: 8, speed: 111 * at.scale,
      life: 0.27, size: 2 * at.scale, gravity: 104 * at.scale });
  }

  return {
    setEncorePhase: encoreStage.setEncorePhase,
    encoreCue: encoreStage.encoreCue,

    reset(chart, speed = SLOWEST) {
      removeNotes();
      setScene(true);
      shownChart = chart;
      shownSpeed = -1;
      lastCombo = 0;
      streakAge = 1;
      reprise.visible = false;
      combo.scaleX = combo.scaleY = 1;
      judgement.text = timing.text = combo.text = comboLabel.text = '';
      localize();
      gaugeShown = -1;
      judgementAge = 99;
      rollFlash = 0;
      encoreStage.reset();
      for (const plume of plumes) {
        plume.age = 1;
        plume.ring.visible = plume.flecks.visible = false;
      }
      for (const m of Object.values(mallets)) {
        m.age = 1;
        m.stick.rotation = m.rest;
        m.light.visible = false;
      }
      animateFeedback(0);
      showGauge(chart.difficulty, 0);

      // Prime each glyph and batch shape during the count-in so the first dense bar has no first-use setup.
      // Size each pool to the busiest visible interval, including missed notes fading out.
      // This keeps the slow setting of Swift Wind from creating glyphs mid-phrase.
      looks = chart.notes.map(lookOf);
      const pools = new Map();
      const span = (spawnX - hitX) / Math.min(speed,SLOWEST);
      let first = 0;
      for (const note of chart.notes) {
        while (chart.notes[first].t + chart.notes[first].roll + AFTERGLOW < note.t - span) {
          pools.get(looks[first++]).active--;
        }
        const look = looks[note.index];
        if (!pools.has(look)) pools.set(look, { sample: note, active: 0, count: 0 });
        const pool = pools.get(look);
        pool.count = Math.max(pool.count, ++pool.active);
      }
      for (const [look, { sample, count }] of pools) {
        const list = [];
        for (let index = 0; index < count; index++) {
          const entry = makeNote(sample);
          entry.seal.x = entry.label.x = -220 - index * 10;
          entry.seal.y = entry.label.y = laneY;
          if (entry.strip) entry.strip.x = entry.cap.x = -300;
          list.push(entry);
        }
        spare.set(look, list);
      }
      warm = 2;
    },

    show(run, time, speed, seconds) {
      if (!shownChart) return;
      showGuides(time, speed);
      showNotes(run, time, speed);
      if (Math.abs(run.gauge - gaugeShown) > 0.16) {
        gaugeShown = run.gauge;
        showGauge(shownChart.difficulty, run.gauge);
      }
      showCombo(run.combo);
      animateFeedback(seconds);
      encoreStage.step(seconds);
    },

    struck(kind, result, detail) {
      const { type, note, judgement: rating } = result;
      if (type === 'judged') {
        mark(note.kind === kind ? rating : 'timingWrong', detail);
        hit(kind, rating === 'great' ? 0.92 : rating === 'ok' ? 0.68 : 0.31, Boolean(note.big && rating !== 'miss'));
      } else if (type === 'double') {
        judgement.text = '×2';
        judgement.color = GOLD;
        timing.text = '';
        judgementAge = 0;
        hit(kind, 1, true);
      } else if (type === 'roll') {
        judgement.text = '+' + SCORE.roll;
        judgement.color = GOLD;
        timing.text = '';
        judgementAge = 0;
        hit(kind, rollFlash > 0 ? 0.48 : 0.66);
        if (rollFlash === 0) rollFlash = 0.09;
      } else {
        if (detail) mark('timingOffbeat', detail);
        hit(kind, 0.25);
      }
    },

    missed() {
      mark('timingMissed');
    },

    clear() {
      removeNotes();
      encoreStage.reset();
      shownChart = null;
      looks = [];
      setScene(false);
    }
  };
}
