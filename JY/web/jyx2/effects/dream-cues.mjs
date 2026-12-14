import { technique } from './dream-techniques.mjs';
import { ease, sat } from './dream-brush.mjs';
import { impactArtId } from './combat-art.mjs';

const forward = [[0, -1], [1, 0], [-1, 0], [0, 1]];
const along = new Set(['ray', 'rain', 'staff', 'dragon', 'coil', 'palm', 'claw', 'fire', 'voice']);
const level = new Set(['frost', 'wind', 'vortex', 'wheel', 'bloom', 'stars', 'sun', 'thunder']);
const mix = (a, b, t) => a + (b - a) * t;

function bearing(dx, dy) {
  const x = (dx - dy) * 18, y = (dx + dy) * 9;
  return { angle: Math.atan2(y, x) * 180 / Math.PI, length: Math.sqrt(x * x + y * y) };
}

const axis = bearing(1, 0);

// Each arm shares one coordinate. Read the intersection from the retained
// cells because the turn may already belong to the next actor on first draw.
function sharedCoordinate(cells, key) {
  const seen = new Set();
  for (const cell of cells) {
    if (seen.has(cell[key])) return cell[key];
    seen.add(cell[key]);
  }
  return cells[0][key];
}

// Classic replaces the array each step but retains its cell records. Keep
// only the last cast's coordinates as the final four frames cross a turn.
function castShape(cells, actor, area, lastEvent) {
  const first = cells[0];
  const from = area === 2 ? { x: sharedCoordinate(cells, 'x'), y: sharedCoordinate(cells, 'y') }
    : actor?.side === first.side ? actor : first;
  let x0 = first.x, y0 = first.y, x1 = x0, y1 = y0;
  for (const cell of cells) {
    x0 = Math.min(x0, cell.x);
    y0 = Math.min(y0, cell.y);
    x1 = Math.max(x1, cell.x);
    y1 = Math.max(y1, cell.y);
  }
  const midX = (x0 + x1) / 2, midY = (y0 + y1) / 2;
  const span = Math.max(x1 - x0, y1 - y0);
  const arms = area === 2 && span ? { midX, midY, ratioX: (x1 - x0) / span, ratioY: (y1 - y0) / span } : undefined;
  const x = arms ? from.x : midX, y = arms ? from.y : midY;
  const [fx, fy] = forward[from.facing] ?? forward[0];
  const direction = x === from.x && y === from.y ? bearing(fx, fy) : bearing(x - from.x, y - from.y);
  return { first, fromX: from.x, fromY: from.y, x, y, ...direction,
    angle: first.angle ?? direction.angle, area, arms, radius: span / 2,
    mpHit: lastEvent?.type === 'hit' && lastEvent.magicId === first.magicId && lastEvent.mpHurt !== undefined };
}

function windup(state, art, emit) {
  const attack = state.presentation.attackMotion, event = state.lastEvent;
  // Support and item actions also expose attackMotion. Only a real cast
  // provides a trustworthy technique, and the selected cursor may be stale.
  if (!attack || attack.progress >= attack.impactAt || event?.type !== 'cast' || attack.key !== event.key
    || state.turn?.key !== attack.key || !art.has(event.magicId)) return;
  const actor = state.turn;
  const t = sat(attack.progress / attack.impactAt);
  const [dx, dy] = forward[actor.facing] ?? forward[0];
  const stride = -.08 * ease(t / .58) + .25 * ease((t - .58) / .42);
  const size = 1 - t * .27;
  emit({ key: 'charge', magicId: event.magicId, phase: 'gather', t, x: actor.x + dx * stride,
    y: actor.y + dy * stride, z: actor.z ?? 0, angle: bearing(dx, dy).angle,
    sx: size, sy: size, alpha: .87 * ease(t * 2.7) });
}

function sweep(shape, style, reduced, emit) {
  const { first, area, radius, length, fromX, fromY } = shape;
  const { form, rake, id: magicId } = style;
  const age = sat(first.frame / first.totalFrames);
  const t = reduced ? .12 : age;
  const line = area === 1, field = area === 3 || area === 2;
  const returns = form === 'drain';
  const advance = ease(t * 1.82);
  let x = shape.x, y = shape.y;
  const angle = area === 2 ? axis.angle : line ? shape.angle : level.has(form) ? rake * .34 : shape.angle + rake * .46;
  const reach = line ? Math.max(.82, length * 2 / 70) :
    area === 2 ? Math.max(.85, radius * 2 * axis.length / 70) :
    field ? 1 + .15 * radius : along.has(form) ? Math.max(.76, (length + 17) / 73) : .91;
  if (!reduced && !field && !line) {
    const drift = returns ? .95 * advance : along.has(form) ? .36 - advance * .43 : .09 - advance * .13;
    x = mix(x, fromX, drift);
    y = mix(y, fromY, drift);
  }
  const width = .87 + .18 * ease(t * 5) - .14 * t;
  const size = field ? 1 + .1 * radius : 1;
  const alpha = reduced ? .46 * (1 - age) : (1 - age ** 1.36) ** 1.6 * (field ? .8 : .96);
  if (alpha < .015) return;
  const cue = { key: 'sweep', magicId, phase: 'trail', x, y, z: first.z ?? 0, t, alpha, angle,
    sx: reduced ? .69 : Math.min(2.35, reach) * width,
    sy: reduced ? .69 : size * (.78 + .28 * ease(t * 4) - .44 * t) };
  if (!reduced && age > .055 && age < .61 && form !== 'drain') {
    emit({ ...cue, key: 'wake', t: Math.max(0, age - .13), compact: true,
      x: mix(x, fromX, .11), y: mix(y, fromY, .11), angle: angle - Math.sign(rake) * (line ? 3 : 9),
      sy: cue.sy * .91, alpha: .23 * (1 - age / .61) });
  }
  const { arms } = shape;
  if (arms && !reduced) {
    // Clipping can shorten each arm differently. Offset only along its own
    // projected axis and preserve their relative lengths under the size cap.
    emit({ ...cue, x: arms.midX, sx: cue.sx * arms.ratioX });
    emit({ ...cue, key: 'cross', y: arms.midY, sx: cue.sx * arms.ratioY,
      angle: -axis.angle, alpha: alpha * .64, compact: true });
  } else emit(cue);
}

function contact(hit, index, shape, reduced, crowded, emit) {
  const style = technique(hit.magicId);
  const age = sat(1 - hit.alpha), t = reduced ? .085 : age;
  const size = reduced ? .52 : (crowded ? .64 : .89) * (.83 + .4 * ease(t * 5) + .22 * t);
  const angle = shape && !level.has(style.form)
    ? bearing(hit.x - shape.fromX, hit.y - shape.fromY).angle : 0;
  emit({ key: 'impact' + index, magicId: hit.magicId, phase: 'hit', x: hit.x, y: hit.y, z: hit.z ?? 0,
    compact: crowded || reduced, angle: angle + style.rake * .56, t, sx: size, sy: size,
    alpha: reduced ? hit.alpha * .54 : (1 - age ** 1.7) * (crowded ? .8 : 1) });
}

// No autonomous timer, hit inference from occupied cells, or combat RNG.
// emit and original feed both presentation backends and never retain state.
export function createCombatCues(art, magics) {
  let shape;
  return function cues(state, reduced, emit, original) {
    const cells = state.effects, hits = state.presentation.impacts;
    if (!reduced) windup(state, art, emit);
    const first = cells[0];
    const style = first && first.itemId === undefined && art.has(first.magicId) && technique(first.magicId);
    if (style) {
      if (first !== shape?.first) shape = castShape(cells, state.turn, magics[first.magicId]?.attackArea, state.lastEvent);
      if (!reduced) original({ ...first, x: shape.x, y: shape.y }, 0, .18 * (1 - first.frame / first.totalFrames));
      sweep(shape, style, reduced, emit);
      // MP steals only emit an event, never a presentation.impacts record.
      if (shape.mpHit && !hits.length && first.frame < 20) {
        contact({ ...first, alpha: 1 - first.frame / 20 }, 0, shape, reduced, false, emit);
      }
    } else {
      shape = undefined;
      for (const [i, cell] of cells.entries()) original(cell, i, .8);
    }
    for (const [i, hit] of hits.entries()) {
      if (hit.itemId !== undefined || !art.has(impactArtId(hit.magicId))) continue;
      contact(hit, i, shape?.first.magicId === hit.magicId ? shape : undefined, reduced, hits.length > 4, emit);
    }
  };
}
