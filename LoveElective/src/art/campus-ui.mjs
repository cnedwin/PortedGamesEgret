// The map, timetable and interaction panels share the same illustrated seals.
// All coordinates are local to a painter. Native views supply text and input.
import { ellipse, poly, rgba, rrect, star } from './draw.mjs';

export const NAVY = '#1b2940', IVORY = '#fffaf0', GOLD = '#eed3a6', PEACH = '#ffa89d';

// Single-stroke illustrations on a 24-unit grid. Carried from the map into the location menu.
const marks = {
  gate: 'M2 21h20 M4 20V8L12 3l8 5v12 M2 9l10-6 10 6 M8 20v-6a4 4 0 0 1 8 0v6 M12 12v8',
  classroom: 'M1 9l11-5 11 5-11 5Z M6 12v5q6 5 12 0v-5 M22 10v6m0 0-1 3h2z',
  library: 'M12 7Q7 4 2 5v13q5-1 10 2 5-3 10-2V5q-5-1-10 2v13 M5 9l4 1 M15 10l4-1 M5 13l4 1 M15 14l4-1',
  field: 'M2 18l2-8 5 2 2-3 5 5 4 1q2 0 2 4H2Z M12 11l-2 3m5-1-2 2 M2 6h6 M4 3h7',
  artroom: 'M15 20q-7 3-11-3C-2 7 12-2 20 6q5 7-2 8c-5 0-1 5-3 6Z M6 12h1 M9 7h1 M14 6h1 M17 9h1 M8 16h1',
  musicroom: 'M8 17V6l12-3v12 M8 10l12-3 M8 17a3.2 2.6 0 1 1 0-.1 M20 15a3.2 2.6 0 1 1 0-.1',
  lab: 'M3 5h18v12H3Z M10 9l-2 2 2 2 M14 9l2 2-2 2 M12 17v3 M7 20h10',
  cafe: 'M3 10h14v2q0 6-5 6H8q-5 0-5-6Z M17 10h3q4 4-4 5 M2 21h18 M8 7q2-1 0-3 M12 6q2-1 0-4',
  rooftop: 'M4 11l13-7 4 7-14 5Z M2 13l2 4 M11 15l-5 6 M13 14l4 7 M16 3l6 10',
  street: 'M5 8h14l2 13H3Z M9 11V6a3 3 0 0 1 6 0v5 M10 15q2 3 4 0',
  dorm: 'M2 11l10-8 10 8 M5 10v11h14V10 M10 21v-7h4v7 M16 5V3h2v4',
  phone: 'M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2Z M10 5h4 M11 19h2',
  letter: 'M2 5h20v14H2Z M2 6l10 8 10-8 M3 18l6-6 M21 18l-6-6',
  gift: 'M2 9h20v4H2Z M4 13v8h16v-8 M12 9v12 M12 9C-4-1 11-1 12 9c1-10 16-10 0 0Z',
  date: 'M12 21C-10 6 9-2 12 8c3-10 22-2 0 13Z',
  dress: 'M9 6a3 3 0 0 1 6 0q0 2-3 3v2L2 17v2h20v-2l-10-6',
  moon: 'M19 16A9 9 0 0 1 9 4a9 9 0 1 0 10 12Z M16 3v6 M13 6h6',
  nap: 'M3 8v12 M3 16h18v4 M5 16V12q0-3 4-2v6 M10 12h8q3 0 3 4 M14 4h5l-5 5h5',
  lock: 'M5 10h14v11H5Z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3',
  arrow: 'M5 12h14 M12 5l7 7-7 7',
};
const aliases = { wardrobe: 'dress', sleep: 'moon', boutique: 'dress', giftshop: 'gift', mart: 'street',
  salon: 'artroom', board: 'letter', flyers: 'letter', electives: 'classroom', lecture: 'classroom', study: 'library',
  train: 'field', sketch: 'artroom', sing: 'musicroom', code: 'lab', barista: 'cafe', coffee: 'cafe', gaze: 'rooftop' };

export function mark(g, id, x, y, size, color) {
  g.save();
  g.translate(x - size / 2, y - size / 2);
  g.scale(size / 24, size / 24);
  g.strokeStyle = color;
  g.lineCap = g.lineJoin = 'round';
  g.lineWidth = 1.8;
  g.stroke(new Path2D(marks[aliases[id] ?? id]));
  g.restore();
}

export function glint(g, x, y, size, color = GOLD) {
  g.fillStyle = color;
  g.fill(star(x, y, size, size * .33, 4));
}

export function blossom(g, x, y, size, color) {
  g.save();
  g.translate(x, y);
  g.scale(size, size);
  g.fillStyle = color;
  const petal = new Path2D('M0 0Q-.55-.5-.18-1L0-.82 .18-1Q.55-.5 0 0');
  for (let i = 0; i < 5; i++) {
    g.fill(petal);
    g.rotate(Math.PI * .4);
  }
  g.restore();
}

export function seal(g, id, x, y, radius, fill, ink) {
  g.save();
  g.fillStyle = fill;
  g.fill(ellipse(x, y, radius, radius));
  g.strokeStyle = rgba(ink, .6);
  g.lineWidth = 1;
  g.stroke(ellipse(x, y, radius - 2.5, radius - 2.5));
  mark(g, id, x, y, radius * 1.18, ink);
  g.restore();
}

/** A compact label with a downward tip and room for portraits. */
export function mapLabel(p, id, x, y, width, { open, story, current }) {
  const g = p.g, ink = open ? NAVY : '#5a5669';
  const paper = story ? '#a13959' : current ? NAVY : open ? IVORY : '#f0e7e3';
  const edge = story || current ? GOLD : open ? '#cbab89' : '#998999';
  g.save();
  g.fillStyle = paper;
  g.strokeStyle = edge;
  g.lineWidth = 1.4;
  const shell = rrect(x - width / 2, y + 3, width, 37, 19);
  g.shadowColor = rgba(NAVY, .42);
  g.shadowBlur = 9;
  g.shadowOffsetY = 4;
  g.fill(shell);
  g.shadowColor = 'transparent';
  g.stroke(shell);
  g.fill(poly([[x - 7, y + 38], [x + 7, y + 38], [x, y + 47]]));
  g.stroke(poly([[x - 6, y + 40], [x, y + 47], [x + 6, y + 40]], false));
  seal(g, id, x - width / 2 + 17, y + 21, 20, story ? '#ffedd5' : ink, story ? '#a13959' : GOLD);
  if (story) glint(g, x - width / 2 + 3, y + 5, 6, '#fff7b2');
  g.restore();
  return story || current ? IVORY : ink;
}

/** An indigo letterhead with a fine foil rule and cherry-blossom print. */
export function letterhead(p, width, height, accent = PEACH) {
  const g = p.g;
  g.save();
  g.clip(rrect(0, 0, width, height + 22, 16));
  g.fillStyle = p.gradient(0, width, NAVY, '#34435b');
  g.fillRect(0, 0, width, height);
  g.fillStyle = p.gradient(0, width, accent, GOLD);
  g.fillRect(0, height - 2, width, 2);
  g.strokeStyle = rgba(GOLD, .42);
  g.stroke(rrect(5, 5, width - 10, height + 18, 12));
  blossom(g, width - 48, height - 8, 54, rgba(accent, .14));
  blossom(g, width - 110, 15, 22, rgba(GOLD, .09));
  glint(g, width - 32, 21, 8);
  glint(g, width - 49, 31, 4, IVORY);
  g.restore();
}

/** Illustrated action strips retain native focus, labels and disabled state. */
export function actionRow(p, x, y, width, height, icon, label, tap, { sub, disabled = false, featured = false } = {}) {
  const fill = disabled ? '#ede8e6' : featured ? '#fff0eb' : '#fffcf5';
  const tone = disabled ? '#625d68' : featured ? '#913153' : NAVY;
  const edge = disabled ? '#d8cfd1' : featured ? '#dfa294' : '#e2cab1';
  const centreY = y + height / 2;
  p.card(x, y, width, height, { fill, stroke: edge, r: 14, shadow: 0 });
  seal(p.g, icon, x + 29, centreY, 19, disabled ? '#dcd6d7' : featured ? '#ffe0d5' : '#f7ecdd', tone);
  p.text(label, x + 60, centreY - (sub ? 23 : 13), { size: 18, weight: 600, color: tone });
  if (sub) {
    const room = width - 98;
    const size = Math.min(14, Math.floor(14 * room / Math.max(1, p.measure(sub, 14))));
    p.text(sub, x + 60, centreY + 2, { size: Math.max(size, 12), color: disabled ? tone : '#635267' });
  }
  mark(p.g, disabled ? 'lock' : 'arrow', x + width - 22, centreY, 18, disabled ? '#756b75' : tone);
  p.hit(x, y, width, height, tap, { disabled, label: sub ? label + ' · ' + sub : label });
}
