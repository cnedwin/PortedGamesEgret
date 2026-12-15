// A convoy belongs to the sandbox only. Old saves have no convoy field.
import { VEHICLE_ORDER } from './vehicles.mjs';
import { SANDBOX } from './levels.mjs';
import { GRID, inGround } from './design.mjs';

export function convoyOf(data) {
  const fleet = data.convoy;
  return Array.isArray(fleet) && fleet.length && fleet.length <= 3 && fleet.every((v) => VEHICLE_ORDER.includes(v))
    ? [...fleet]
    : [...SANDBOX.vehicles];
}

// A drag anywhere near a grid point used to start a beam, even underground or outside the build area.
export function canBegin(level, design, { gx, gy }) {
  const { x0, y0, x1, y1 } = level.area;
  return gx >= x0 && gx <= x1 && gy >= y0 && gy <= y1 && !inGround(level, design, gx, gy);
}

export function targetsOf(level, step) {
  if (!step) return [];
  if (step.kind === 'member') return [step.member.slice(0, 2), step.member.slice(2, 4)];
  if (step.kind === 'pontoon') return [step.point];
  const p = level.piers[step.index];
  return [[p.x, p.top]];
}

// Give touch users a small magnetic target at either end of the *requested* stroke.
// Precision returns as the player zooms in. A normal drawing never moves to fit a plan.
export function snapPoint(m, targets, zoom, radius) {
  let best = Math.min(radius / zoom, 0.65),
    to;
  for (const [x, y] of targets) {
    const d = Math.hypot(x * GRID - m.x, y * GRID - m.y);
    if (d < best) {
      best = d;
      to = { gx: x, gy: y };
    }
  }
  return to ?? { gx: Math.round(m.x / GRID), gy: Math.round(m.y / GRID) };
}

// Capture the first failure, rather than blaming the pieces that fall after it.
// Use the original member id so the marker returns to the intact drawing, not the moving debris.
export function crossingLog() {
  let first = null,
    peak = 0,
    arrived = 0,
    broken = 0;
  return {
    get first() {
      return first;
    },
    get peak() {
      return peak;
    },
    get arrived() {
      return arrived;
    },
    get broken() {
      return broken;
    },
    record(e) {
      if (e.type === 'arrive') arrived++;
      if (e.type === 'break') {
        first ??= { member: e.member, material: e.material, pull: e.pull };
        broken++;
        peak = Math.max(1, peak);
      }
    },
    sample(value) {
      peak = Math.max(peak, Math.abs(value));
    },
    diagnosis(reason, connected) {
      if (reason === 'boat') return 'fixChannel';
      if (first) return first.pull ? 'fixPull' : 'fixPush';
      if (!connected) return 'fixGap';
      return reason === 'stuck' ? 'fixSlope' : 'fixBrace';
    }
  };
}
