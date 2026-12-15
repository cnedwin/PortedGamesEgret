// Plays a story script (see src/story/chapters.mjs for the step format):
// backgrounds, a senior on screen, the dialogue box with text that writes
// itself out, choices, and the effects of those choices on the save.
import { W } from '../engine/stage.mjs';
import { THEME, FONT, SERIF, wrapText } from '../engine/ui.mjs';
import { rgba, rrect, poly } from '../art/draw.mjs';
import { HEROINES, STATS } from '../data/cast.mjs';
import { GIFTS, SUPPLIES, CLOTHES } from '../data/items.mjs';
import { SLOTS_OF_DAY } from '../data/places.mjs';
import * as sim from '../sim.mjs';
import { sceneSpec } from '../art/story-looks.mjs';
import { openWardrobe } from './wardrobe.mjs';

const BOX = { x: 0, y: 452, w: W, h: 268 };
const TEXT = { x: 100, y: 124, w: 982, size: 29, lineH: 42 };
const MILK = '#fff8e9', PEACH = '#ffc4bf', GOLD = '#f9dca8';

// Balance a short last line without changing the authored line breaks or
// the read-history key. A response should never end on a single orphan word.
function dialogueLines(g, text, width) {
  const lines = wrapText(g, text, width);
  if (lines.length < 2 || text.includes('\n')) return lines;
  const last = g.measureText(lines.at(-1)).width;
  if (last > width * .55 && !/^[，。！？、；：」』…]/u.test(lines.at(-1))) return lines;
  const average = Math.ceil(g.measureText(text).width / lines.length);
  for (let w = average; w < width; w += Math.ceil(width / 28)) {
    const candidate = wrapText(g, text, w);
    if (candidate.length === lines.length && !candidate.some(row => /^[，。！？、；：」』…]/u.test(row))) return candidate;
  }
  return lines;
}

function wash(g, x, y, w, h, stops) {
  const gradient = g.createLinearGradient(x, y, x + w, y + h);
  for (const [offset, color] of stops) gradient.addColorStop(offset, color);
  return gradient;
}

function strokePath(g, points, color, width = 1) {
  g.lineWidth = width;
  g.strokeStyle = color;
  g.stroke(poly(points, false));
}

function twinkle(g, x, y, r, color) {
  g.fillStyle = color;
  g.fill(poly([[x, y - r], [x + r * .2, y - r * .2], [x + r * .78, y],
    [x + r * .2, y + r * .2], [x, y + r], [x - r * .2, y + r * .2],
    [x - r * .78, y], [x - r * .2, y - r * .2]]));
}

// A small flower, drawn petal by petal so it remains sharp at either pixel ratio.
function blossom(g, x, y, r) {
  g.save();
  g.translate(x, y);
  for (let i = 0; i < 5; i++) {
    g.rotate(2 * Math.PI / 5);
    g.fillStyle = wash(g, 0, 0, 0, -r, [[0, '#df7e9a'], [1, '#ffded0']]);
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(-r * .5, -r * .28, -r * .52, -r * .84, -r * .11, -r);
    g.lineTo(0, -r * .82);
    g.lineTo(r * .11, -r);
    g.bezierCurveTo(r * .52, -r * .84, r * .5, -r * .28, 0, 0);
    g.fill();
  }
  twinkle(g, 0, 0, r * .52, MILK);
  g.restore();
}

function captionArt(g, tint) {
  if (!g.createLinearGradient) return;
  g.save();
  // A transparent upper edge lets bright daylight scenes run into the dusk
  // gradient. The text area always lands on the opaque end of the ramp.
  g.fillStyle = wash(g, 0, 0, 0, BOX.h, [[0, '#15183300'], [.15, '#19183069'],
    [.28, '#172141d7'], [.48, '#141e3ced'], [1, '#12182cfb']]);
  g.fillRect(0, 0, W, BOX.h);
  g.fillStyle = wash(g, 0, 0, W, 0, [[0, '#40346255'], [.58, '#2e2d4b00'], [1, '#793e6040']]);
  g.globalCompositeOperation = 'source-atop';
  g.fillRect(0, 0, W, BOX.h);
  g.globalCompositeOperation = 'source-over';
  const line = wash(g, 42, 0, W - 84, 0, [[0, '#ffd2b600'], [.045, GOLD],
    [.23, PEACH], [.57, '#d59d9966'], [.95, GOLD], [1, '#f9c09900']]);
  strokePath(g, [[42, 109], [W - 42, 109]], line, 1.15);
  strokePath(g, [[58, 244], [235, 244]], wash(g, 58, 0, 177, 0, [[0, '#ffd6c400'], [.33, '#f0b2b985'], [1, '#f0b2b900']]));
  strokePath(g, [[W - 312, 227], [W - 205, 227]], wash(g, W - 312, 0, 138, 0, [[0, '#f6ce9800'], [1, '#f6ce98aa']]));
  twinkle(g, 90, 109, 6.8, MILK);
  twinkle(g, 112, 244, 5, GOLD);
  twinkle(g, 125, 244, 3, PEACH);
  twinkle(g, W - 94, 109, 5, GOLD);
  g.shadowColor = tint;
  g.shadowBlur = 14;
  blossom(g, 88, 75, 15);
  twinkle(g, 67, 85, 5, PEACH);
  twinkle(g, 101, 58, 5.5, MILK);
  g.restore();
}

function commandIcon(g, kind, x, y, color) {
  if (!g.save) return;
  g.save();
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.fillStyle = color;
  if (kind === 'voice') {
    for (const [i, half] of [3, 7, 10, 5, 2].entries()) g.fill(rrect(x + (i - 2) * 4 - 1, y - half, 2.2, half * 2, 1));
  } else if (kind === 'skip') {
    for (const dx of [-8, 1]) g.fill(poly([[x + dx, y - 6], [x + dx + 8, y], [x + dx, y + 6]]));
  } else if (kind === 'return') {
    strokePath(g, [[x - 8, y - 3], [x + 8, y - 3], [x + 8, y + 6], [x - 1, y + 6]], color, 2);
    strokePath(g, [[x - 3, y - 8], [x - 8, y - 3], [x - 3, y + 2]], color, 2);
  } else {
    g.strokeStyle = color;
    g.lineWidth = 1.7;
    g.stroke(poly([[x - 7, y - 9], [x + 7, y], [x - 7, y + 9]]));
  }
  g.restore();
}

// Fusing the glyph and its caption into one native hit target keeps keyboard
// and screen reader navigation in the same order as the illustrated controls.
function command(p, end, y, icon, label, tap, disabled = false, smallScreen = false) {
  const size = smallScreen ? 29 : 20;
  const width = Math.max(smallScreen ? 143 : 102, Math.ceil(p.measure(label, size, 500)) + 65);
  const x = end - width;
  commandIcon(p.g, icon, x + 26, y + 27, disabled ? '#b6a6ae' : icon === 'voice' ? PEACH : GOLD);
  p.text(label, x + 44, y + 26 - size * .7, { color: disabled ? '#cbc7d4' : MILK, weight: 500, size });
  const screenWidth = p.panel?.ui?.stage.canvasElement?.clientWidth || W;
  const pad = Math.min(14, Math.max(0, Math.ceil(22 * W / screenWidth) - 27));
  p.hit(x, y - pad, width, 54 + 2 * pad, tap, { r: 8, label, disabled });
  return x;
}

function answerArt(g, width, y, height, narrow = false) {
  if (!g.createLinearGradient) return;
  g.save();
  const center = y + height / 2;
  const cut = [[5, y + 13], [18, y], [width - 18, y], [width - 5, y + 13],
    [width - 5, y + height - 13], [width - 18, y + height], [18, y + height], [5, y + height - 13]];
  g.fillStyle = wash(g, 0, 0, width, 0, [[0, '#513150f9'], [.21, '#29284bf7'],
    [.68, '#19243ef5'], [1, '#392c4bec']]);
  g.shadowColor = '#15122d8c';
  g.shadowBlur = 11;
  g.shadowOffsetY = 4;
  g.fill(poly(cut));
  g.shadowColor = 'transparent';
  g.strokeStyle = wash(g, 0, 0, width, 0, [[0, PEACH], [.32, '#f5caaaaf'], [.72, '#ffdbb477'], [1, GOLD]]);
  g.lineWidth = 1.4;
  g.stroke(poly(cut));
  strokePath(g, [[8, center - 10], [8, y + 15], [20, y + 3], [90, y + 3]], '#fbc5b6a3');
  strokePath(g, [[width - 8, center + 10], [width - 8, y + height - 15], [width - 20, y + height - 3], [width - 62, y + height - 3]], '#ffdfb1b8');
  if (narrow) {
    const x = 33;
    g.lineWidth = 1;
    g.stroke(poly([[x - 18, center], [x, center - 18], [x + 18, center], [x, center + 18]]));
    twinkle(g, x + 18, center, 4, GOLD);
    twinkle(g, width - 17, center, 5, PEACH);
    g.restore();
    return;
  }
  const x = 50;
  g.lineWidth = 1;
  g.stroke(poly([[x - 26, center], [x, center - 26], [x + 26, center], [x, center + 26]]));
  twinkle(g, x + 26, center, 5, GOLD);
  twinkle(g, width - 38, center, 10, GOLD);
  twinkle(g, width - 25, center - 9, 4, PEACH);
  g.restore();
}

// The phone reserves the foot of the frame for the speaker, the current
// sentence and a thumb rail. The question stays on screen under its answers.
function captionFrame({ portrait, w, h }) {
  if (!portrait) return BOX;
  const height = Math.min(370, Math.max(324, Math.round(h * .4)));
  return { x: 0, y: h - height, w, h: height };
}

function portraitCaption(p, { speaker, accent, hero, leadY, avatar, commands }) {
  const { g, panel: { w, h } } = p;
  const top = leadY - 104;
  g.save();
  g.fillStyle = wash(g, 0, top, 0, h - top, [[0, '#16142b00'], [.095, '#13132e87'],
    [.15, '#19203bdb'], [.50, '#181e39f2'], [1, '#141930ff']]);
  g.fillRect(0, top, w, h - top);
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = wash(g, 0, 0, w, 0, [[0, '#80446752'], [.58, '#49365800'], [1, '#69365a42']]);
  g.fillRect(0, top, w, h - top);
  g.globalCompositeOperation = 'source-over';
  const baseline = leadY - 16;
  const nameX = hero ? 73 : 54;
  const end = Math.min(w - 48, nameX + p.measure(speaker, 23, 700, SERIF) + 20);
  g.fillStyle = wash(g, 12, 0, end, 0, [[0, rgba(accent, 0)], [.52, rgba(accent, .3)], [1, rgba(accent, 0)]]);
  g.fillRect(12, baseline - 38, end, 38);
  strokePath(g, [[14, baseline], [w - 14, baseline]], wash(g, 14, baseline, w - 28, 0,
    [[0, '#ffcfb300'], [.14, PEACH], [.66, '#f6c6b677'], [1, '#ffcd9500']]));
  strokePath(g, [[30, baseline], [end, baseline]], PEACH, 1.45);
  twinkle(g, end, baseline, 4, MILK);
  twinkle(g, w - 45, baseline, 5, GOLD);
  twinkle(g, w - 35, baseline - 5, 3, PEACH);
  if (hero) avatar(26, baseline - 42, 36);
  else {
    g.shadowBlur = 11;
    g.shadowColor = accent;
    blossom(g, 33, baseline - 22, 12);
    twinkle(g, 19, baseline - 13, 3, MILK);
  }
  g.restore();
  p.text(speaker, nameX, baseline - 39, { size: 23, family: SERIF, weight: 700, color: MILK });
  if (!commands.length) return;
  const y = h - 75;
  const slot = (w - 24) / commands.length;
  const button = Math.min(156, slot - 4);
  // The safe first action in focus order is the highlighted Next key at right.
  commands.forEach(({ icon, label, short, tap, disabled }, index) => {
    const x = w - 12 - slot * (index + .5);
    const color = disabled ? '#b4b3c8' : index === 0 ? '#56263e' : MILK;
    if (!index) {
      g.fillStyle = wash(g, x - button / 2, 0, button, 0, [[0, '#ffcbcc'], [1, '#ffe4c9']]);
      g.fill(rrect(x - button / 2, y, button, 60, 14));
    } else if (index > 1) {
      strokePath(g, [[x + slot / 2, y + 16], [x + slot / 2, y + 44]], '#ffd6c04d');
    }
    commandIcon(g, icon, x, y + 17, disabled || !index ? color : icon === 'voice' ? PEACH : GOLD);
    const display = short ?? label;
    const size = Math.min(16, Math.floor(16 * (button - 3) / p.measure(display, 16, 600)));
    p.text(display, x, y + 31, { size, color, align: 'center', weight: 600 });
    p.hit(x - button / 2, y, button, 60, tap, { label, disabled, r: 14 });
  });
}

function portraitAnswers(p, options, bottom, choose, exit, L) {
  const { g, panel: { w, h } } = p;
  const boxW = w - 24;
  const available = boxW - 87;
  const head = exit ? 64 : 40;
  const gap = 8;
  let rows, height;
  // Fit the whole set as a group so short and long answers have the same
  // lettering. A longer answer gets a taller ribbon, never truncated text.
  for (let size = 18; size >= 16; size--) {
    const lineH = size + 6;
    g.font = `500 ${size}px ${FONT}`;
    rows = options.map(option => {
      const label = L(option.t);
      const lines = dialogueLines(g, label, available);
      return { option, label, lines, size, lineH, height: Math.max(58, lines.length * lineH + 18) };
    });
    height = head + rows.reduce((sum, row) => sum + row.height + gap, 0);
    if (bottom - height >= h * .30) break;
  }
  let y = Math.max(0, bottom - height);
  const title = L(['此刻的選擇', 'Your choice']);
  g.save();
  g.translate(12, 0);
  const center = boxW / 2;
  const cx = exit ? 84 : center;
  const cy = y + (head - gap) / 2;
  const titleWidth = p.measure(title, 18, 700, SERIF);
  g.fillStyle = wash(g, cx - 104, 0, 208, 0, [[0, '#151a3600'], [.22, '#151a36dd'], [.78, '#151a36dd'], [1, '#151a3600']]);
  g.fillRect(Math.max(0, cx - 104), y, 208, head - gap);
  for (const side of [-1, 1]) twinkle(g, cx + side * (titleWidth / 2 + 13), cy, 6, GOLD);
  p.text(title, cx + 12, cy - 13, { size: 18, family: SERIF, color: MILK, weight: 700, align: 'center' });
  y += head;
  rows.forEach(({ option, label, lines, size, lineH, height: rowH }, i) => {
    answerArt(g, boxW, y, rowH, true);
    p.text(String(i + 1), 45, y + rowH / 2 - 13, { size: 18, weight: 700, color: GOLD, family: SERIF, align: 'center' });
    p.text(lines.join('\n'), 71, y + (rowH - lineH * lines.length) / 2 - 1, { size, color: MILK, lineH });
    p.hit(17, y, boxW - 10, rowH, () => choose(option), { label, r: 12 });
    y += rowH + gap;
  });
  g.restore();
  if (exit) {
    const button = Math.max(135, Math.ceil(p.measure(exit.label, 16, 500)) + 44);
    const x = w - button - 16;
    p.card(x, cy - 24, button, 48, { fill: '#1b203ded', stroke: '#ffd5b89a', shadow: 0, r: 14 });
    commandIcon(g, 'return', x + 19, cy, GOLD);
    p.text(exit.label, x + 35, cy - 12, { size: 16, color: MILK });
    p.hit(x, cy - 28, button, 56, exit.tap, { label: exit.label });
  }
}

/** How fast text writes itself out, in game units per second. */
const REVEAL_SPEED = 1150;

/**
 * Play `script`. `girl` is the senior the choices affect.
 * Resolves when the script has finished and the dialogue box is gone.
 */
export async function playScript(game, script, { girl = null, keepActor = false, light, checkpoint = null,
  outfit = null, occasion = null, onPick = null, prefetchOpeningVoice = false, exitLabel = null, reader = null } = {}) {
  const { stage, ui, world, L } = game;
  const lightNow = () => light ?? (game.state ? SLOTS_OF_DAY[game.state.slot].light : 'day');
  let skipping = false, cancelled = false, nextVoice = null;
  let activeReadLine = null, controlHeld = false, keyboardSkipping = false, buttonSkipping = false;
  const canExit = Boolean(checkpoint || exitLabel);
  const saveCheckpoint=()=>{if(checkpoint)game.save();};
  const pause=()=>{world.speaking=null;cancelled=true;game.audio.stopVoice?.();advance?.();};
  const stopReadSkip = () => { skipping = false; keyboardSkipping = false; buttonSkipping = false; };
  const skip = (source = 'button') => {
    if (reader) {
      // Marking a newly revealed line does not make this same visit skippable.
      if (!activeReadLine?.readAtEntry) { stopReadSkip(); return false; }
      if (source === 'keyboard') keyboardSkipping = true;
      else buttonSkipping = true;
    }
    skipping = true;
    game.audio.stopVoice?.();
    return true;
  };
  const pressControl = event => {
    if (!reader) { skip(); return; }
    if (controlHeld || event?.repeat) return;
    controlHeld = true;
    if (skip('keyboard')) advance?.();
  };
  function reading(key, pair) {
    if (!reader) return null;
    const line = { key: String(key), text: JSON.stringify(pair), readAtEntry: false, marked: false };
    try { line.readAtEntry = Boolean(reader.has?.(line.key, line.text)); } catch { /* Protect unread text if tracking is unavailable. */ }
    activeReadLine = line;
    if (!line.readAtEntry) stopReadSkip();
    return line;
  }
  const actorSpec = (who, expression) => {
    const spec = game.spec(who, expression);
    const night = who === 'bailu' && /^bailu-zero-[34]$/.test(checkpoint?.id);
    const snapshot = who === 'hero' ? outfit?.hero : who === girl ? outfit?.lead : null;
    return sceneSpec(spec, {
      snapshot: snapshot ?? (night ? game.state.bailuZero?.outfit : null),
      occasion: who === girl ? occasion : null,
      dyes: game.state?.girls?.[who]?.dyes,
    });
  };

  // The box itself, repainted when the speaker changes.
  const box = ui.panel({ ...BOX, layout: captionFrame, res: 1.25 });
  box.solid = true;
  // The engine's own text nodes retain the dialogue; clipping the active line reveals it smoothly
  // without making and uploading a new whole-line bitmap for every speaker.
  let textLines = null;
  let advance = null,
    shownActor = null;
  box.blank = () => advance?.();
  ui.background = () => advance?.();
  ui.keys = (key, event) => {
    if (key === ' ' || key === 'Enter') advance?.();
    if (key === 'Control') pressControl(event);
    if (key === 'Escape' && canExit) pause();
  };
  box.node.alpha = 0;
  stage.tween(box.node, { alpha: 1 }, 0.25);

  const smallScreen = () => (stage.canvasElement?.clientWidth || W) < 550;
  let caption = null;
  // A rotation rewraps the retained sentence. Keep its progress, read marker,
  // audio and user action in the original step rather than restarting say().
  function revealSentence() {
    if (caption.progress >= 1) { textLines.showAll(); return; }
    let x = caption.length * caption.progress, line = 0;
    while (line < caption.widths.length && x >= caption.widths[line]) {
      x -= caption.widths[line++];
    }
    textLines.reveal(line, x);
  }
  function reflowText(g, choosing, compact) {
    const { text, style } = caption;
    const vertical = stage.layout?.portrait;
    const width = vertical ? box.w - 48 : TEXT.w;
    const height = vertical ? box.h - 193 : 130;
    const weight = style.weight ?? 500;
    let size = vertical ? (box.w >= 500 ? 22 : 20) : compact ? 40 : TEXT.size;
    let lines, lineH;
    for (;; size--) {
      g.font = `${style.italic ? 'italic ' : ''}${weight} ${size}px ${FONT}`;
      lineH = Math.round(size * (vertical ? 1.44 : 1.36));
      lines = dialogueLines(g, text, width);
      if (lines.length * lineH <= height || size <= (vertical ? 16 : 19)) break;
    }
    const blockH = lines.length * lineH;
    const startY = vertical
      ? choosing ? box.h - blockH - 21 : Math.min(108, box.h - blockH - 84)
      : TEXT.y + (lines.length === 1 ? 16 : lines.length === 2 ? 8 : 0);
    caption.widths = lines.map(l => g.measureText(l).width + 8);
    caption.length = caption.widths.reduce((sum, v) => sum + v, 0);
    caption.speed = REVEAL_SPEED * (vertical ? size / TEXT.size : 1);
    caption.answersBottom = vertical ? stage.layout.h - blockH - 81 : null;
    textLines?.close();
    textLines = box.nativeLines(lines, { x: vertical ? 24 : TEXT.x, y: startY, width: width + (vertical ? 8 : 20),
      size, lineH, color: style.color ? '#e0e7fa' : MILK, weight, italic: Boolean(style.italic), family: FONT });
    revealSentence();
    return startY;
  }
  function paintBox(choosing = false) {
    const { name, color, voiced, hero } = caption;
    box.paint(p => {
      const compact = smallScreen();
      const g = p.g;
      const leadY = reflowText(g, choosing, compact);
      const accent = color ?? THEME.violet;
      const speaker = name || L(['旁白', 'Narration']);
      const skipLabel = L(reader ? ['快轉已讀', 'Skip read'] : ['略過', 'Skip']);
      const skipDisabled = Boolean(reader && !activeReadLine?.readAtEntry);
      const skipTap = () => { if (skip()) advance?.(); };
      if (stage.layout?.portrait) {
        const commands = [];
        if (!choosing) {
          commands.push({ icon: 'advance', label: L(['繼續', 'Next']), tap: () => advance?.() },
            { icon: 'skip', label: skipLabel, disabled: skipDisabled, tap: skipTap });
          if (canExit) commands.push({ icon: 'return', label: L(exitLabel ?? ['稍後繼續', 'Resume later']),
            short: L(exitLabel ?? ['稍後繼續', 'Later']), tap: pause });
          if (voiced) commands.push({ icon: 'voice', label: L(['重聽', 'Replay voice']),
            short: L(['重聽', 'Replay']), tap: () => game.audio.replayVoice?.() });
        }
        portraitCaption(p, { speaker, accent, hero, leadY, commands,
          avatar: (x, y, size) => game.avatar?.(p, 'hero', x, y, size, { spec: actorSpec('hero'), ring: GOLD }) });
        return;
      }
      captionArt(g, accent);
      const textX = hero ? 172 : 120;
      const size = compact ? 36 : name ? 31 : 24;
      const end = textX + p.measure(speaker, size, 700, SERIF) + 29;
      if (g.createLinearGradient) {
        g.fillStyle = wash(g, 100, 0, end - 60, 0, [[0, rgba(accent, .08)], [.52, rgba(accent, .32)], [1, rgba(accent, 0)]]);
        g.fillRect(100, 53, end - 60, 54);
        strokePath(g, [[108, 108], [end, 108]], PEACH, 2);
        twinkle(g, end, 109, 5, PEACH);
      }
      if (hero) game.avatar?.(p, 'hero', 114, 53, 46, { spec: actorSpec('hero'), ring: GOLD });
      p.text(speaker, textX, name ? 54 : 61, { size, weight: 700, family: SERIF, color: name ? MILK : GOLD });
      if (choosing) return;
      // When a modal closes the engine can restore focus to the first control.
      // Make that action safe for Enter / Space, even on the first unread line.
      command(p, W - 52, 200, 'advance', L(['繼續', 'Next']), () => advance?.(), false, compact);
      let left = command(p, W - 62, 50, 'skip', skipLabel, skipTap, skipDisabled, compact);
      const divider = x => strokePath(g, [[x, 69], [x, 86]], '#fcdac275');
      if (canExit) {
        divider(left);
        left = command(p, left, 50, 'return', L(exitLabel ?? ['稍後繼續', 'Resume later']), pause, false, compact);
      }
      if (voiced) {
        divider(left);
        command(p, left, 50, 'voice', L(['重聽', 'Replay voice']), () => game.audio.replayVoice?.(), false, compact);
      }
    });
  }

  /** Show one line of text and wait for a tap. */
  async function say(name, color, text, style = {}) {
    if (cancelled) return;
    game.audio.stopVoice?.();
    world.speaking = null;
    const readLine = style.reading;
    const markRead = () => {
      if (!reader || !readLine || readLine.marked || cancelled || document.hidden) return;
      readLine.marked = true;
      try { reader.mark?.(readLine.key, readLine.text); } catch { /* Reading still works without persistent tracking. */ }
    };
    game.storyStatus={id:checkpoint?.id??null,cursor:checkpoint?.cursor??null,speaker:name,text,choices:[],paused:false,
      ...(reader ? { readerKey: readLine?.key ?? null, readAtEntry: Boolean(readLine?.readAtEntry) } : {})};
    const voiced = Boolean(nextVoice && !skipping);
    if (voiced) Promise.resolve(game.audio.voice?.(nextVoice)).catch(()=>{});
    nextVoice=null;
    caption = { name, color, voiced, hero: style.hero, text, style, progress: 0 };
    // The voice track takes precedence over the character-by-character reading rhythm.
    if (name && !style.italic && !style.thought && !skipping) {
      const line = caption;
      world.speaking = { id: style.hero ? 'hero' : shownActor, energy() {
        if (voiced) return game.audio.speechEnergy?.() ?? 0;
        if (line.progress >= 1 || /[，,。…！？!?.\s]/.test(text[Math.floor(line.progress * text.length)])) return 0;
        return .18 + .6 * Math.abs(Math.sin(line.progress * text.length * .92));
      }};
    }
    paintBox();
    // A backend may defer native text preparation. A cancelled or hidden line must not count as read
    // merely because its text was already assigned to the presentation state.
    await textLines.ready;
    if (cancelled) return;
    let revealed = false;
    if (skipping) {
      caption.progress = 1;
      textLines.showAll();
      markRead();
      await stage.wait(0.03);
      if (!reader || skipping || cancelled) return;
      // Releasing Control during the short skip delay keeps this line visible.
      revealed = true;
    }
    if (style.upcomingVoice) game.audio.prefetchVoice?.(style.upcomingVoice);

    await new Promise(resolve => {
      let finished = revealed;
      const end = () => {
        stop();
        game.audio.stopVoice?.();
        world.speaking = null;
        advance = null;
        activeReadLine = null;
        resolve();
      };
      const stop = stage.onTick(dt => {
        if (reader && document.hidden) return;
        if (finished) {
          markRead();
          if (skipping) end();
          return;
        }
        caption.progress = Math.min(1, caption.progress + dt * caption.speed / caption.length);
        revealSentence();
        if (caption.progress >= 1) {
          finished = true;
          markRead();
        }
      });
      // The first tap finishes writing the line; the next one moves on.
      advance = () => {
        if(cancelled){end();return;}
        if (!finished) {
          caption.progress = 1;
          return;
        }
        game.audio.play('page');
        end();
      };
    });
  }

  /** Offer choices in the middle of the screen; resolves with the chosen option. */
  function pick(options) {
    if (reader) { stopReadSkip(); activeReadLine = null; }
    else skipping = false;
    return new Promise(resolve => {
      // The senior steps aside so the choices do not cover her face.
      const actorX = world.actor?.x,
        beside = actorX !== undefined && !world.actor.full;
      // Keep the question visible but retire its controls while the modal owns
      // the keyboard. The single exit here will resume the same checkpoint.
      if (caption) paintBox(true);
      const gap = 13;
      const exitHeight = canExit ? 84 : 0;
      const answerHeight = compact => Math.min(compact ? 112 : 82, Math.floor((470 - 61 - exitHeight) / options.length) - gap);
      function choiceFrame({ portrait, w, h }) {
        if (portrait) return { x: 0, y: 0, w, h };
        const compact = smallScreen();
        const width = beside ? (compact ? 820 : 724) : 910;
        const height = 61 + options.length * (answerHeight(compact) + gap) + exitHeight;
        const x = beside ? W - width - (compact ? 27 : 56) : (W - width) / 2;
        return { x, y: (514 - height) / 2, w: width, h: height };
      }
      const panel = ui.panel({ ...choiceFrame(stage.layout ?? BOX), layout: choiceFrame,
        res: 1.25, modal: true, title: L(['劇情選擇', 'Story choices']) });
      ui.keys = key => {
        if(key==='Escape'&&canExit){cancelled=true;choose(null);return;}
        if (reader && key === 'Control') { controlHeld = true; return; }
        const n = Number(key);
        if (n >= 1 && n <= options.length) choose(options[n - 1]);
      };
      function choose(option) {
        ui.keys = (k, event) => {
          if (k === ' ' || k === 'Enter') advance?.();
          if (k === 'Control') pressControl(event);
          if (k === 'Escape' && canExit) pause();
        };
        panel.close();
        if (beside) world.moveActor(actorX);
        resolve(option);
      }
      panel.paint(p => {
        const vertical = stage.layout?.portrait;
        if (beside) world.moveActor(vertical ? W / 2 : 300);
        if (vertical) {
          const exit = canExit ? {
            label: L(exitLabel ?? ['存檔並稍後繼續', 'Save and resume later']),
            tap: () => { cancelled = true; choose(null); },
          } : null;
          portraitAnswers(p, options, caption?.answersBottom ?? panel.h - 24, choose, exit, L);
          return;
        }
        const compact = smallScreen(), rowHeight = answerHeight(compact);
        const { w: pw, h } = choiceFrame(stage.layout ?? BOX);
        const g = p.g;
        const title = L(['此刻的選擇', 'Your choice']);
        const titleSize = compact ? 31 : 23;
        const titleWidth = p.measure(title, titleSize, 700, SERIF);
        const center = pw / 2;
        if (g.createLinearGradient) {
          g.fillStyle = wash(g, center - 222, 0, 444, 0, [[0, '#16193100'], [.25, '#161931dc'], [.75, '#161931dc'], [1, '#16193100']]);
          g.fillRect(center - 222, 0, 444, 53);
          for (const side of [-1, 1]) {
            const x = center + side * (titleWidth / 2 + 26);
            strokePath(g, [[x, 27], [x + side * 66, 27]], GOLD);
            twinkle(g, x, 27, 7, PEACH);
          }
        }
        p.text(title, center, compact ? 5 : 11, { size: titleSize, weight: 700, family: SERIF, color: MILK, align: 'center' });
        options.forEach((o, i) => {
          const y = 61 + i * (rowHeight + gap);
          const label = L(o.t), maxW = pw - 149;
          answerArt(g, pw, y, rowHeight);
          p.text(String(i + 1), 50, y + rowHeight / 2 - 16, { color: GOLD, size: 23, weight: 700, family: SERIF, align: 'center' });
          let size = compact ? 33 : 25, lines;
          do {
            g.font = `500 ${size}px ${FONT}`;
            lines = dialogueLines(g, label, maxW);
            if (lines.length * (size + 5) <= rowHeight - 10 || size === 16) break;
            size--;
          } while (true);
          const lineH = size + 5;
          p.text(lines.join('\n'), 91, y + (rowHeight - lineH * lines.length) / 2 - 1, {
            size, color: MILK, weight: 500, lineH,
          });
          p.hit(5, y, pw - 10, rowHeight, () => choose(o), { r: 13, label });
        });
        if (canExit) {
          const label = L(exitLabel ?? ['存檔並稍後繼續', 'Save and resume later']);
          const width = Math.max(compact ? 143 : 102, Math.ceil(p.measure(label, compact ? 29 : 20, 500)) + 65);
          const y = h - 69;
          g.fillStyle = '#18213cdd';
          g.fill(rrect(pw - width - 6, y, width, 54, 27));
          command(p, pw - 6, y, 'return', label, () => { cancelled = true; choose(null); }, false, compact);
        }
      });
      panel.node.alpha = 0;
      // The responsive frame owns y. A tween of that property could restore
      // the previous orientation's offset after a rotation mid-transition.
      stage.tween(panel.node, { alpha: 1 }, 0.3);
    });
  }

  async function run(steps,prefix='') {
    for (let index=0;index<steps.length;index++) {
      if(cancelled)return;
      const step=steps[index],key=prefix+index;
      const [op, a, b, c] = step;
      const completed=Boolean(checkpoint?.done[key]);
      if(checkpoint){checkpoint.cursor=key;saveCheckpoint();}
      // Visual setup is reconstructed on resume. Completed dialogue, effects
      // and wardrobe actions are not replayed; committed choices are retained.
      if(completed&&!['bg','in','out','music','voice','pick','branch'].includes(op)){nextVoice=null;continue;}
      if(op==='voice'){nextVoice=a;continue;}
      if(op==='music'){game.audio.setMusic?.(a);continue;}
      if(op==='branch'){
        const match=sim.bailuZeroMatches(game.state,a);await run(match?b:c,key+(match?'.yes.':'.no.'));
      }else if(op==='wardrobe'){
        game.audio.stopVoice?.();game.storyStatus={id:checkpoint?.id??null,cursor:key,wardrobe:a,choices:[]};
        box.node.visible = false;
        try {
          await openWardrobe(game,a,{tab:b?.tab??'outer',invited:true});
          if (shownActor && steps[index+1]?.[0] !== 'wardrobe') {
            await world.showActor(actorSpec(shownActor, 'smile'), { view:'bust', x: W / 2, enter: false });
          }
        } finally {
          box.node.visible = true;
        }
      }else if(op==='social-outfit-note'){
        const status=sim.socialStatus(game.state,a),lead=game.state.girls[status.lead];
        const names = (wear, language) => sim.pieces(wear).map(piece=>CLOTHES[piece.id]).filter(Boolean).map(item=>item.name[language]).join(' · ');
        const leadText = [`她選的穿搭：${names(lead.wear,0)}。`,`Her chosen outfit: ${names(lead.wear,1)}.`];
        const heroText = [`你選的穿搭：${names(game.state.hero.wear,0)}。`,`Your chosen outfit: ${names(game.state.hero.wear,1)}.`];
        await say(null,THEME.soft,L(leadText),{reading:reading(key+'.lead',leadText)});
        await say(null,THEME.soft,L(heroText),{reading:reading(key+'.hero',heroText)});
      }else if(op==='outfit-note'){
        const wear=game.state.girls.bailu.wear,outer=CLOTHES[wear.outer?.id];
        const text=outer?[`她把你們選的${outer.name[0]}披上，留住了剛才調好的配色。`,`She puts on the ${outer.name[1]}, keeping the colours you chose together.`]:['她保留了自己喜歡的造型，另外把一條備用圍巾放進袋子。','She keeps the look she likes and packs a spare scarf.'];
        await say(null,THEME.soft,L(text),{reading:reading(key,text)});
      }else if (op === 'bg') {
        if (shownActor === 'professor') {
          shownActor = null;
          await world.hideActor();
        }
        await world.setScene(a, b ?? lightNow());
      } else if (op === 'in') {
        shownActor = a;
        await world.showActor(actorSpec(a, b), { view: 'bust', x: W / 2, enter: !completed });
      } else if (op === 'out') {
        shownActor = null;
        await world.hideActor();
      } else if (op === 'fx') {
        if (!skipping) {
          world.effect(a);
          if (a === 'heart') game.audio.play('heart');
          await stage.wait(a === 'heart' ? 0.7 : 0.35);
        }
      } else if (op === 'n') {
        world.clearPair?.();
        const upcoming = steps[index + 1];
        const upcomingVoice = prefetchOpeningVoice && upcoming?.[0] === 'voice' ? upcoming[1] : undefined;
        await say(null, THEME.soft, L([a, b]), { color: THEME.soft, upcomingVoice, reading:reading(key,[a,b]) });
      } else if (op === 'me') {
        if (!skipping && occasion && girl && shownActor === girl) await world.pairWith?.(actorSpec('hero', 'smile'));
        await say(L(['我', 'Me']), THEME.sky, L([a, b]), {hero:true, reading:reading(key,[a,b])});
      } else if (op === 'th') {
        await say(L(['我', 'Me']), THEME.sky, `（${L([a, b])}）`, { hero: true, thought: true, color: THEME.soft, italic: game.lang !== 'zh', reading:reading(key,[a,b]) });
      } else if (op === 'pf') {
        const readLine = reading(key,[a,b]);
        if (!skipping && shownActor !== 'professor') {
          shownActor = 'professor';
          await world.showActor({ id: 'professor' }, { view: 'bust', x: W / 2 });
        }
        await say(L(['溫教授', 'Professor Wen']), '#8a6fd0', L([a, b]), {reading:readLine});
      } else if (op === 'pick') {
        game.audio.stopVoice?.();
        game.storyStatus={id:checkpoint?.id??null,cursor:key,choices:a.map(o=>L(o.t)),text:'',paused:false};
        const retained=checkpoint?.choices[key],previous=Number.isInteger(retained)&&retained>=0&&retained<a.length;
        const option = previous?a[retained]:await pick(a);
        if(!option)return;
        if (!previous) onPick?.(a.indexOf(option), key);
        if(checkpoint&&!previous)checkpoint.choices[key]=a.indexOf(option);
        if (!previous&&option.fx && game.state) {
          const gained = sim.applyEffect(game.state, girl, option.fx);
          if (gained > 0) {
            game.toast(`♥ ${L(['好感', 'Affection'])} +${gained}`, 'good', 'story');
            game.audio.play('good');
          } else if (gained < 0) game.toast(`${L(['好感', 'Affection'])} ${gained}`, 'bad', 'story');
          // Stats, money, energy and items a choice brings get a line of their own.
          const parts = [];
          for (const [k, n] of Object.entries(option.fx.stats ?? {})) parts.push(`${L(STATS[k])} ${n > 0 ? '+' : '−'}${Math.abs(n)}`);
          if (option.fx.money) parts.push(`¥ ${option.fx.money > 0 ? '+' : '−'}${Math.abs(option.fx.money)}`);
          if (option.fx.energy) parts.push(`${L(['體力', 'Energy'])} ${option.fx.energy > 0 ? '+' : '−'}${Math.abs(option.fx.energy)}`);
          const item = option.fx.item && (GIFTS[option.fx.item] ?? SUPPLIES[option.fx.item] ?? CLOTHES[option.fx.item]);
          if (item) parts.push(`${L(['獲得', 'Got'])} ${L(item.name)}`);
          if (parts.length) game.toast(parts.join('  ·  '), 'good', 'story');
        }
        saveCheckpoint();
        if (option.then) await run(option.then,key+'.choice'+a.indexOf(option)+'.');
      } else if (HEROINES[op]) {
        // A senior speaks: update her expression first.
        const readLine = reading(key,[b,c]);
        if (shownActor !== op || ['shy', 'blush', 'sad', 'surprise'].includes(a)) world.clearPair?.();
        shownActor = op;
        await world.showActor(actorSpec(op, a), { view: 'bust', x: world.actor?.x ?? W / 2 });
        await say(L(HEROINES[op].name), HEROINES[op].color, L([b, c]), {reading:readLine});
      }
      if(checkpoint&&!cancelled){checkpoint.done[key]=true;saveCheckpoint();}
    }
  }

  // Stage input intentionally filters repeated keydown. Reader mode listens
  // for release only during this script; legacy Skip keeps its original latch.
  const releaseControl = event => {
    if (event.key !== 'Control') return;
    controlHeld = false;
    keyboardSkipping = false;
    skipping = buttonSkipping;
  };
  const releaseReadSkip = () => { controlHeld = false; stopReadSkip(); };
  const hiddenReadSkip = () => { if (document.hidden) releaseReadSkip(); };
  if (reader) {
    globalThis.addEventListener?.('keyup', releaseControl);
    globalThis.addEventListener?.('blur', releaseReadSkip);
    document.addEventListener?.('visibilitychange', hiddenReadSkip);
  }
  try {
    await run(script);
  } finally {
    world.speaking = null;
    world.clearPair?.();
    if (reader) {
      globalThis.removeEventListener?.('keyup', releaseControl);
      globalThis.removeEventListener?.('blur', releaseReadSkip);
      document.removeEventListener?.('visibilitychange', hiddenReadSkip);
    }
  }
  game.audio.stopVoice?.();
  game.storyStatus={id:checkpoint?.id??null,paused:cancelled,choices:[]};
  advance = null;
  ui.background = null;
  ui.keys = null;
  await stage.tween(box.node, { alpha: 0 }, 0.2);
  textLines?.close();
  box.close();
  if (!keepActor) await world.hideActor();
  return {completed:!cancelled};
}
