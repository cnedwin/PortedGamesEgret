import { FIELD } from './sim/data.mjs';

/** Reserve identical HUD margins for the live river and the 16:9 fallback chart. */
export function planCanalLayout(screen) {
  const { width, height } = screen;
  const raw = screen.safe ?? { x: 0, y: 0, width, height };
  const safe = { x: raw.x ?? 0, y: raw.y ?? 0, width: raw.width ?? width, height: raw.height ?? height };
  const { x, y, width: w, height: h } = safe;
  const mode = h > w ? 'portrait' : w / h >= 2.0 ? 'wide' : 'desktop';
  const tall = mode === 'portrait';
  // A 568 by 320 screen fits the desktop aspect but shrinks one stage
  // unit to under half a CSS pixel. Scale the commands, leaving the map clear.
  const short = !tall && screen.cssHeight > 0 && screen.cssHeight <= 430;
  const target = short ? Math.min(105, Math.ceil(44.5 * height / screen.cssHeight)) : 0;
  const top = tall ? 138 : Math.max(78, target + 15);
  const bottom = tall ? 210 : Math.max(mode === 'wide' ? 130 : 110, target + 61);
  const river = {x: x + 12, y: y + top, width: w - 24, height: Math.max(1, h - top - bottom)};
  const scale = Math.min(river.width / FIELD.width, river.height / FIELD.height);
  const fw = FIELD.width * scale, fh = FIELD.height * scale;
  const field = { x: river.x + (river.width - fw) / 2,
    y: river.y + (river.height - fh) / 2, width: fw, height: fh, scale };
  return { width, height, safe, mode, field, river, target };
}

/** Convert a native stage point back to the simulation map. */
export function stageToField(layout, x, y) {
  const f = layout.field;
  if (x < f.x || y < f.y || x > f.x + f.width || y > f.y + f.height) return null;
  return { x: (x - f.x) / f.scale, y: (y - f.y) / f.scale };
}
