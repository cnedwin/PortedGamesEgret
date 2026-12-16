// Local z is measured outwards from the south gate. The lane meets the
// threshold at one end. Its slope is shared by traffic, shadows and kerbs.
import { sculpt } from './figure-sculpt.mjs';
import { landAt } from '../sim/land.mjs';
import { tint } from './city-architecture.mjs';

const start = 1.67,
  end = 3.32;
export function marketStreet(x, y, z, width, style) {
  const sample = {};
  const ground = (u, v) => landAt(x + u, z + v, sample).height - y;
  const half = width / 2;
  let grade = 0;
  for (let i = -5; i <= 5; i++) {
    // Leave clearance above the rendered road where the routes fan out.
    const h = ground((half * i) / 5, end);
    grade = Math.max(grade, (h + 0.093 - 0.101) / (end - start));
  }
  const pitch = -Math.atan(grade);
  const top = (v) => 0.101 + grade * (v - start);
  const lane = sculpt().plain;
  const ring = [
    [-half, start],
    [-half, end],
    [half, end],
    [half, start]
  ];
  const bed = ring.map(([u, v]) => [x + u, y - 2.54, z + v]);
  const lip = ring.map(([u, v]) => [x + u, y + top(v) - 0.038, z + v]);
  const road = ring.map(([u, v]) => [x + u, y + top(v), z + v]);
  lane.band(style.wall, bed, lip);
  if (top(end) - ground(0, end) > 0.55) {
    // A retaining wall, capped stone piers and a timber guard rail at
    // steep banks. Leave the level market open to its connecting roads.
    const posts = 8;
    for (let i = 0; i <= posts; i++) {
      const u = x + width * 0.98 * (i / posts - 0.5);
      const front = z + end - 0.023;
      const cap = y + top(end);
      lane.profile(
        tint(style.wall, 1.07),
        [
          [y - 2.52, 0.148, 0.144, front, u],
          [cap - 0.061, 0.091, 0.08, front, u],
          [cap - 0.042, 0.074, 0.074, front, u],
          [cap + 0.125, 0.061, 0.061, front, u],
          [cap + 0.157, 0.027, 0.027, front, u]
        ],
        4
      );
    }
    for (const h of [0.039, 0.108]) {
      lane.limb(
        0x77452c,
        [x - 0.49 * width, y + top(end) + h, z + end - 0.024],
        [x + 0.49 * width, y + top(end) + h, z + end - 0.024],
        0.024
      );
    }
  }
  lane.band(tint(style.wall, 0.74), lip, road);
  lane.face(style.wall, ...road);
  // A short battered apron returns to the sampled shoulder. Stop before
  // water or a cliff rather than spanning either with a new map road.
  function apron(s) {
    const cols = 12;
    let previous = [];
    for (const v of [end - 0.018, 3.59, 4.02, 4.6, 5.23, 5.94]) {
      const row = [];
      for (let i = 0; i <= cols; i++) {
        const u = ((i * 2) / cols - 1) * half;
        const floor = ground(u, v);
        if (sample.water || (previous.length && (!previous[i] || Math.abs(floor - previous[i][1]) > 0.55))) continue;
        const edge = i === 0 || i === cols;
        const h = previous.length ? floor + (edge || v > 5.9 ? -0.052 : 0.114) : top(v) - 0.018;
        row[i] = [u, h, v];
        if (row[i - 1] && previous[i - 1] && previous[i]) {
          s.face(tint(style.wall, 0.94), previous[i - 1], row[i - 1], row[i], previous[i]);
        }
      }
      // Close the exposed edge on riverbanks where a course is cut short.
      if (previous.length) {
        for (let i = 1; i <= cols; i++)
          if (previous[i - 1] && previous[i] && !(row[i - 1] && row[i])) {
            const a = previous[i - 1],
              b = previous[i];
            s.face(style.edging, a, [a[0], a[1] - 0.25, a[2]], [b[0], b[1] - 0.25, b[2]], b);
          }
      }
      if (!row.length) break;
      previous = row;
    }
  }
  return { geometry: lane.build(), top, pitch, apron };
}
