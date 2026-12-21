import { FEEDBACK_LIFETIME, floatingFeedback } from './hud-feedback.mjs';

const peakScale = floatingFeedback(0).scale;
const rise = floatingFeedback(FEEDBACK_LIFETIME).offset;
const gap = 4;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

// A number outside the original visible rectangle must not become a new
// off-screen indicator merely because the remaining layout is clamped.
// If its existing upward motion eventually brings it into view, it can
// receive a safe lane then, without restarting its lifetime.
export function feedbackVisibleAt(at, look, screen, shown) {
  if (!at || !Number.isFinite(at[0]) || !Number.isFinite(at[1])) return false;
  const half = look.width * shown.scale / 2, y = at[1] - shown.offset;
  return at[0] + half > screen.left && at[0] - half < screen.right &&
    y + look.height * shown.scale > screen.top && y < screen.bottom;
}

const areaOfIntersection = (a, b) =>
  Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) *
  Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));

/**
 * Reserve one card's full decorative movement envelope. Earlier active cards
 * keep their lanes. Search at most 25 nearby slots; if the screen is saturated,
 * keep the least overlap rather than increasing the pool or dropping content.
 */
export function placeFloatingFeedback(at, look, safe, peers = []) {
  if (!(safe.width > 0 && safe.height > 0)) return null;
  const padding = Math.min(gap, safe.width / 8, safe.height / 8);
  const width = look.width * peakScale, height = look.height * peakScale + rise;
  const fit = Math.min(1, (safe.width - 2 * padding) / width, (safe.height - 2 * padding) / height);
  const half = width * fit / 2, up = rise * fit, down = look.height * peakScale * fit;
  const minX = safe.left + padding + half, maxX = safe.right - padding - half;
  const minY = safe.top + padding + up, maxY = safe.bottom - padding - down;
  // Keep a single ornament clear of its original center: prefer the upper
  // right corner by approximately one card height and half its width. At a
  // right edge choose the opposite side; cap both offsets by screen size so
  // narrow displays still keep the notice close to where it appeared.
  const horizontal = Math.min(half * 1.3 + gap, safe.width * .12);
  const vertical = Math.min(down + gap * 2, safe.height * .12);
  const side = at[0] < safe.left + safe.width/2 && at[0] - horizontal >= minX || at[0] + horizontal > maxX ? -1 : 1;
  const preferredX = clamp(at[0] + side * horizontal, minX, maxX);
  const preferredY = clamp(at[1] - vertical, minY, maxY);
  const rectAt = (x, y) => ({ left: x - half, right: x + half, top: y - up, bottom: y + down });
  const overlapAt = rect => peers.reduce((sum, placement) => sum + areaOfIntersection(rect, placement.reserve), 0);
  let x = preferredX, y = preferredY, reserve = rectAt(x, y), overlap = overlapAt(reserve), distance = 0;

  if (overlap > 0) {
    const stepX = Math.max(width * fit, ...peers.map(p => p.reserve.right - p.reserve.left)) + gap;
    const stepY = Math.max(height * fit, ...peers.map(p => p.reserve.bottom - p.reserve.top)) + gap;
    for (let row = -2; row <= 2; row++) for (let col = -2; col <= 2; col++) {
      const cx = clamp(preferredX + col * stepX, minX, maxX);
      const cy = clamp(preferredY + row * stepY, minY, maxY);
      const rect = rectAt(cx, cy), score = overlapAt(rect);
      const shift = (cx - preferredX) ** 2 + (cy - preferredY) ** 2;
      if (score < overlap || (score === overlap && shift < distance)) {
        x = cx; y = cy; reserve = rect; overlap = score; distance = shift;
      }
    }
  }
  return { x, y, fit, reserve };
}

// The original eased rise/scale/opacity are retained. Only exceptionally small
// safe areas shrink a decorative card, and reduced motion uses the same lane.
export function placedFeedbackFrame(placement, shown, out = {}) {
  out.x = placement.x;
  out.y = placement.y - shown.offset * placement.fit;
  out.scale = shown.scale * placement.fit;
  out.alpha = shown.alpha;
  return out;
}
