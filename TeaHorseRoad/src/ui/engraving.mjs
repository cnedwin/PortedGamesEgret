// Shared Egret vector art for the convoy's printed waybill and dashboard. No icon font or raster atlas.
const round = { caps: 'round', joints: 'round' };

export function diamond(g, x, y, r, color, opacity = 1) {
  g.beginFill(color, opacity).moveTo(x, y - r).lineTo(x + r, y).lineTo(x, y + r).lineTo(x - r, y).endFill();
}

// The route climbs behind two ridges. Leave a gap around the rising sun.
export function ridge(g, x, y, color, scale = 1, alpha = 1) {
  const point = (dx, dy) => [x + dx * scale, y + dy * scale];
  const pen = (width) => g.lineStyle(width * scale, color, alpha, round);
  g.smoothing = 0.75;
  g.beginFill(color, alpha).drawCircle(...point(48, 7), 5 * scale).endFill();
  pen(1.8).moveTo(...point(0, 25)).lineTo(...point(18, 16)).lineTo(...point(23, 18))
    .lineTo(...point(33, 4)).lineTo(...point(46, 20)).lineTo(...point(57, 13)).lineTo(...point(75, 25));
  pen(1.1).moveTo(...point(16, 24)).lineTo(...point(30, 18)).lineTo(...point(33, 10)).lineTo(...point(35, 16))
    .lineTo(...point(38, 15)).lineTo(...point(42, 21)).lineTo(...point(58, 23))
    .moveTo(...point(24, 26)).lineTo(...point(43, 26)).moveTo(...point(35, 29)).lineTo(...point(54, 29));
  g.lineStyle(0);
}

/** Marks are centred on (x,y) in a 36-unit square. */
export function glyph(g, kind, x, y, color, size = 1) {
  const point = (dx, dy) => [x + dx * size, y + dy * size];
  const pen = (width = 2.6) => g.lineStyle(width * size, color, 1, round);
  g.smoothing = 0.8;
  switch (kind) {
    case 'pause':
      g.beginFill(color).drawRoundRect(...point(-10, -12), 6 * size, 24 * size, 3 * size)
        .drawRoundRect(...point(4, -12), 6 * size, 24 * size, 3 * size).endFill();
      break;
    case 'view':
      pen().moveTo(...point(-14, -8)).lineTo(...point(-7, -8)).lineTo(...point(-4, -13))
        .lineTo(...point(4, -13)).lineTo(...point(7, -8)).lineTo(...point(14, -8))
        .lineTo(...point(14, 11)).lineTo(...point(-14, 11)).lineTo(...point(-14, -8));
      pen().drawCircle(...point(0, 1), 6 * size);
      break;
    case 'horn':
      pen().moveTo(...point(-15, -4)).lineTo(...point(-8, -4)).lineTo(...point(3, -12))
        .lineTo(...point(3, 12)).lineTo(...point(-8, 4)).lineTo(...point(-15, 4)).lineTo(...point(-15, -4));
      for (const r of [8, 14]) pen().drawArc(...point(1, 0), r * size, -0.71, 0.71);
      break;
    case 'recover':
      pen(3).drawArc(x, y, 13 * size, -2.65, 2.55);
      pen(3).moveTo(...point(-12, -15)).lineTo(...point(-12, -5)).lineTo(...point(-2, -5));
      pen(2.5).moveTo(...point(-6, 6)).lineTo(...point(1, -2)).lineTo(...point(8, 6));
      break;
    case 'settings':
      for (const dy of [-10, 0, 10]) {
        const knob = dy === 0 ? 6 : -5;
        pen(2).moveTo(...point(-14, dy)).lineTo(...point(knob - 4, dy))
          .moveTo(...point(knob + 4, dy)).lineTo(...point(14, dy)).drawCircle(...point(knob, dy), 3.5 * size);
      }
      break;
    case 'arrow':
      pen(2.2).moveTo(...point(-17, 0)).lineTo(...point(15, 0))
        .moveTo(...point(6, -9)).lineTo(...point(15, 0)).lineTo(...point(6, 9));
      break;
    case 'wheel':
      pen(3).drawCircle(x, y, 16 * size).drawCircle(x, y, 5 * size);
      pen(2.5).moveTo(...point(-15, -4)).lineTo(...point(-5, -1))
        .moveTo(...point(15, -4)).lineTo(...point(5, -1))
        .moveTo(...point(0, 6)).lineTo(...point(0, 15));
      break;
    case 'tyre':
      pen(2.2).drawCircle(x, y, 16 * size).drawCircle(x, y, 10 * size).drawCircle(x, y, 2.6 * size);
      for (let i = 0; i < 8; i++) {
        const angle = i * Math.PI / 4;
        pen(1.5).moveTo(...point(Math.cos(angle) * 12, Math.sin(angle) * 12))
          .lineTo(...point(Math.cos(angle + 0.14) * 16, Math.sin(angle + 0.14) * 16));
      }
      break;
    case 'crate':
      pen(2).moveTo(...point(-14, -7)).lineTo(...point(0, -14)).lineTo(...point(14, -7))
        .lineTo(...point(14, 8)).lineTo(...point(0, 15)).lineTo(...point(-14, 8)).lineTo(...point(-14, -7))
        .lineTo(...point(0, 0)).lineTo(...point(14, -7))
        .moveTo(...point(0, 0)).lineTo(...point(0, 15))
        .moveTo(...point(-7, -10)).lineTo(...point(7, -3)).lineTo(...point(7, 3));
      break;
    case 'pass':
      pen(2.3).moveTo(...point(-16, 10)).lineTo(...point(-2, -12)).lineTo(...point(5, 0))
        .lineTo(...point(9, -6)).lineTo(...point(17, 10)).lineTo(...point(-16, 10));
      pen(1.6).moveTo(...point(-8, -2)).lineTo(...point(-3, -1)).lineTo(...point(0, -5)).lineTo(...point(4, -1));
      break;
  }
  g.lineStyle(0);
}
