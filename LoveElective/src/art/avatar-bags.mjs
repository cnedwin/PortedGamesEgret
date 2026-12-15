// Strap and bag share bind-space endpoints. The artist's forearm and props
// take precedence over both. Side is a property of the painting, not the dye.
import { mix, shade, rgba, rrect } from './draw.mjs';

// Shoulder, bag centre and optional foreground in the full figure. Some
// paintings already include the strap. In that case keep the original.
const straps = {
  hero: [null, 0, 114, 315, 'M79 245Q77 293 80 324L80 354L91 373L110 382L109 351L96 321Q94 303 111 245Z'],
  'hero-tailored': [null, 0, 111, 311, 'M75 245Q79 308 79 356L97 378L109 380L106 348L96 322Q94 296 109 245Z'],
  qingge: [201, 176, 133, 312, 'M146 235L198 226L207 241L236 238L233 278L180 271L149 286L138 264Z'],
  'qingge-festival': [201, 176, 134, 306, 'M144 235L195 226L214 241L236 238L233 278L180 271L149 286L138 264Z'],
  linxia: [203, 189, 154, 329, 'M83 237L111 233L131 265L156 278L161 288L149 308L125 295L99 278Z'],
  'linxia-pool': [201, 188, 154, 329, 'M87 237L110 236L146 278L153 294L140 305L118 294L86 265Z'],
  xinglan: [208, 175, 127, 330, 'M171 277L203 255L233 250L235 300L190 333L178 320Z'],
  zhiwei: [194, 184, 137, 323, 'M106 200L130 192L159 244L151 295L106 291Z'],
  wanqing: [149, 180, 203, 318, 'M223 246L242 257L274 301L243 322L212 284Z'],
  tangmi: [202, 174, 132, 314],
  'tangmi-casual': [202, 134, 147, 295],
  bailu: [212, 128, 148, 310, 'M130 195L165 173L194 166L193 194L144 214L102 219Z'],
};

// Close-up bag centres. Resolve a single attachment for a plate with a
// painted-in bag instead of drawing a second strap through the artwork.
export const closeBags = {
  hero: [null,0,150,522,'M109 375L163 377L155 463L179 522L164 580L127 565L107 485Z'],
  qingge: [328,266,178,528],
  linxia: [202,242,336,542,'M262 473L282 471L312 485L333 470L353 483L333 510L302 516L262 516Z'],
  wanqing: [null,0,346,541],
  xinglan: [338,268,194,526],
  zhiwei: [312,269,176,534],
  tangmi: [324,266,183,531],
  bailu: [314,255,177,527],
  'bailu-casual': [346,291,179,529],
  'bailu-date': [341,294,180,536],
  'bailu-lounge': [324,319,190,551],
  'bailu-stargazing': [316,303,174,536],
  'linxia-casual': [null,0,130,543],
  'linxia-date': [235,273,362,539],
  'linxia-pool': [237,303,364,532],
  'qingge-casual': [312,269,211,518],
  'qingge-date': [308,275,196,531],
  'tangmi-casual': [null,0,172,536],
  'tangmi-date': [307,306,189,535],
  'tangmi-pajama': [307,308,185,535],
  'wanqing-casual': [235,269,330,535],
  'wanqing-date': [311,284,211,531],
  'xinglan-casual': [315,259,175,543],
  'xinglan-date': [336,248,194,540],
  'zhiwei-casual': [205,276,339,542],
  'zhiwei-date': [205,274,338,544],
};

export function bagFit(name, rig) {
  if (straps[name]) return straps[name];
  const [[sx], [dx]] = rig.arms;
  const [nx, ny] = rig.neck, [wx, wy] = rig.waist;
  const side = name === 'xinglan-casual' || name === 'wanqing-date' ? -1 : 1;
  const shoulder = side < 0 ? sx : dx;
  return [nx + .71 * (shoulder - nx), ny + (rig.arms[side < 0 ? 0 : 1][1] - ny) * .54,
    wx - side * Math.min(44, .4 * (dx - sx)), wy + 56];
}

// Only allocate texels between the strap and the bag on the packed page.
// A spare ten units around the shoulder leave room for the piping and buckle.
export function bagBounds([sx, sy, x, y], k) {
  const r = Math.ceil(48*k) + 3;
  if (sx == null) return [x-r, y-r, x+r, y+r];
  return [Math.min(x-r,sx-10), Math.min(y-r,sy-10), Math.max(x+r,sx+10), y+r];
}

// Thread follows the webbing. A narrow glint and a brass slider remain
// visible on dark jackets without a bright outline floating above the cloth.
export function paintBag(g, [sx, sy, x, y, mask], k, a, b, paint) {
  g.save();
  if (mask) {
    const gap = new Path2D(mask);
    gap.rect(0,0,520,684);
    g.clip(gap,'evenodd');
  }
  if (sx != null) {
    const dx = x + Math.sign(sx-x) * 10*k - sx, dy = y - sy - 15*k;
    const length = Math.hypot(dx,dy)/k;
    g.save();
    g.translate(sx,sy);
    g.rotate(-Math.atan2(dx,dy));
    g.scale(k,k);
    const arc = new Path2D();
    arc.moveTo(0,0);
    arc.quadraticCurveTo(Math.sign(dx)*4,length*.57,0,length);
    const tape = mix(a, '#4f363a', .23);
    for (const [colour, width] of [['#2618286b',10],[shade(tape,-.33),8.4],[shade(tape,.14),6.4],[tape,5]]) {
      g.strokeStyle = colour;
      g.lineWidth = width;
      g.stroke(arc);
    }
    g.setLineDash([1.35,1.45]);
    g.strokeStyle = rgba(b,.67);
    g.lineWidth = .84;
    g.stroke(arc);
    g.setLineDash([]);
    g.translate(Math.sign(dx)*1.54, length*.26);
    const buckle = rrect(-5.5,-3.2,11,7.6,1.6);
    g.strokeStyle = '#452837';
    g.lineWidth = 2.8;
    g.stroke(buckle);
    g.strokeStyle = mix(b,'#f5d89a',.67);
    g.lineWidth = 1.4;
    g.stroke(buckle);
    g.restore();
  }
  g.translate(x,y);
  g.scale(k,k);
  paint(g,a,b,true);
  g.restore();
}
