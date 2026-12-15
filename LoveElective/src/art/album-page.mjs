// Album decoration is painted once when a page is turned. All text, focus
// targets and actions stay on the native view above the book.
import { ellipse, poly, rgba, rrect, star } from './draw.mjs';
import { paintPortrait, paintProfile } from './character-art.mjs';
import { paintPhoneSky } from './campus-art.mjs';

export const IVORY = '#fff5dc', GOLD = '#f2d2a1', ROSE = '#ffc3c3', FADED = '#c4ccdf';

function wash(g, x, y, dx, dy, ...colors) {
  const gr = g.createLinearGradient(x, y, x + dx, y + dy);
  colors.forEach((c, i) => gr.addColorStop(i / (colors.length - 1), c));
  return gr;
}

function draw(g, shape, fill, edge, weight = 1) {
  if (fill) {
    g.fillStyle = fill;
    g.fill(shape);
  }
  if (edge) {
    g.lineWidth = weight;
    g.strokeStyle = edge;
    g.stroke(shape);
  }
}

const disc = (x, y, r) => ellipse(x, y, r, r);
const line = (g, points, color, weight) => draw(g, poly(points, false), null, color, weight);
export const glint = (g, x, y, r, color = GOLD) => draw(g, star(x, y, r, r * .24, 4), color);

export function rule(g, x, y, w, color = '#e6be836d') {
  line(g, [[x, y], [x + w, y]], wash(g, x, y, w, 0, '#ebcd8e00', color, color, '#ebcd8e00'));
}

export function albumCover(g) {
  paintPhoneSky(g);
  draw(g, rrect(0, 0, 1280, 720, 0), wash(g, 0, 0, 0, 720, '#0d153589', '#16183540', '#10142b85'));
  // Champagne edge gilding and a rose ribbon stand out against the night sky.
  draw(g, rrect(16, 15, 1248, 690, 16), null, '#f8d6a097');
  draw(g, rrect(20, 19, 1240, 682, 13), null, '#f7cd9563');
  for (const x of [37, 1243]) {
    for (const y of [36, 684]) glint(g, x, y, 6.5);
  }
  draw(g, poly([[57, 0], [101, 0], [101, 87], [79, 73], [57, 87]]),
    wash(g, 57, 0, 44, 0, '#733045', '#bf5776', '#8c3958'), GOLD);
  line(g, [[61, 0], [61, 79], [79, 68], [97, 79], [97, 0]], '#fdcfadba');
  glint(g, 79, 46, 14, IVORY);
  glint(g, 90, 35, 4, ROSE);
  glint(g, 68, 58, 3, ROSE);
  rule(g, 28, 107, 1224, '#e8c88ac0');
}

export function pageTab(g, x, w, selected) {
  draw(g, rrect(x, 32, w, 61, 5), selected
    ? wash(g, x, 32, 0, 60, '#482f5678', '#9f4466e0') : '#111b38ad');
  if (selected) {
    draw(g, rrect(x + 3, 34, w - 6, 56, 5), null, '#ffcead88');
    line(g, [[x + 3, 93], [x + w - 3, 93]], GOLD, 1.6);
    glint(g, x + w / 2, 93, 7, IVORY);
  }
}

export function spread(g, top = 123, bottom = 682) {
  const h = bottom - top;
  draw(g, rrect(50, top + 5, 1180, h + 1, 17), '#1a1d35', '#ab845f', 1.7);
  draw(g, rrect(48, top, 1184, h, 17), wash(g, 48, top, 1150, h, '#182746ed', '#1b213eed', '#382443e9'), '#d6ba8e');
  draw(g, rrect(54, top + 6, 1172, h - 12, 12), null, '#dbae842e');
  draw(g, rrect(602, top + 1, 76, h - 2, 0), wash(g, 602, 0, 76, 0, '#0b112300', '#0c0e2359', '#0d0e20bf', '#0c0e2359', '#0b112300'));
  line(g, [[640, top], [640, bottom]], '#b690676b');
  for (const y of [top + 38, top + 56, bottom - 56, bottom - 38]) {
    for (const x of [629, 651]) draw(g, disc(x, y, 4), '#11182f', '#dec299a0');
    draw(g, rrect(628, y - 2, 24, 4, 2), wash(g, 628, y, 24, 0, '#a57d58', '#fff7ce', '#ac795f'));
  }
}

export function seal(g, x, y, r, unlocked, tint = GOLD) {
  draw(g, disc(x, y, r), unlocked ? '#824567' : '#1a203b', unlocked ? GOLD : '#bdabc6');
  draw(g, disc(x, y, r - 3), null, unlocked ? '#ffe9c98a' : '#69718e');
  if (unlocked) {
    draw(g, star(x, y, r * .62, r * .28, 5), tint);
    glint(g, x + r * .5, y - r * .49, 4, IVORY);
  } else {
    const s = r / 18;
    draw(g, rrect(x - 4 * s, y - 7 * s, 8 * s, 12 * s, 4 * s), null, '#dfd9ed', 1.5);
    draw(g, rrect(x - 6 * s, y - s, 12 * s, 9 * s, 2 * s), '#c4c2d9');
    draw(g, disc(x, y + 3 * s, s * 1.4), '#414159');
  }
}

export function vignette(g, id, x, y, w, h, color, known, flip = false) {
  g.save();
  const clip = rrect(x, y, w, h, 9);
  g.clip(clip);
  draw(g, clip, wash(g, x, y, w, h, rgba(color, known ? .63 : .37), '#2b2e5299', '#222738dd'));
  draw(g, disc(x + w / 2, y + h * .58, h * .46), rgba(color, .3), '#f8d8b783');
  draw(g, disc(x + w / 2, y + h * .58, h * .46 + 5), null, '#f6cee75a');
  if (flip) {
    g.translate(2 * x + w, 0);
    g.scale(-1, 1);
  }
  g.globalAlpha = known ? 1 : .58;
  paintProfile(g, id, x + w / 2, y + 3, h * 2.02);
  g.globalAlpha = 1;
  draw(g, clip, wash(g, x, y + h * .55, 0, h * .46, '#1a163600', '#2c274640', '#171c3ccc'));
  glint(g, x + w * .17, y + 31, 7, GOLD);
  glint(g, x + w * .12, y + 20, 3, ROSE);
  g.restore();
  draw(g, clip, null, '#efc8a0aa');
  // Small corner mounts keep the pictures visually attached to the page.
  for (const [a, b, d] of [[x, y, 1], [x + w, y + h, -1]]) {
    draw(g, poly([[a - d, b - d], [a + 18 * d, b - d], [a - d, b + 18 * d]]), '#c39b71', '#ffe4bb');
  }
}

export function cameo(g, id, x, y, color, selected) {
  g.save();
  g.shadowColor = selected ? ROSE : '#121129';
  g.shadowBlur = selected ? 15 : 7;
  draw(g, disc(x, y, 43), '#20223b', selected ? GOLD : '#ceb089c9', selected ? 2.2 : 1);
  g.shadowBlur = 0;
  const frame = disc(x, y, 39);
  g.clip(frame);
  draw(g, frame, wash(g, x - 45, y - 45, 60, 80, '#f7d5bd', color));
  paintPortrait(g, id, x - 39, y - 39, 78, 78);
  if (!selected) draw(g, frame, '#1d234533');
  g.restore();
  if (selected) {
    glint(g, x - 34, y - 27, 9, IVORY);
    glint(g, x + 36, y + 22, 5, ROSE);
  }
}

export function letter(g, x, y) {
  g.save();
  g.translate(x, y);
  g.rotate(-.14);
  draw(g, rrect(-54, -33, 108, 69, 5), wash(g, 0, -33, 0, 69, '#edc3ad', '#fff5db'), '#fbd9b3', 1.5);
  line(g, [[-51, 33], [0, -7], [51, 33]], '#a363697a', 1.5);
  draw(g, poly([[-53, -31], [53, -31], [0, 9]]), '#fff1da', '#d59684');
  draw(g, disc(0, 6, 15), '#b75069', '#874455');
  draw(g, disc(0, 6, 12), null, '#f9bd96');
  glint(g, 0, 6, 9);
  glint(g, -53, -38, 9, ROSE);
  glint(g, 59, 24, 6, IVORY);
  g.restore();
}
