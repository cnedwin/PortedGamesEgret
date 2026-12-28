import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { route, locate, ports } from '../src/sim/routes.mjs';

const pairs = [
  [0, 1, 1823],
  [0, 2, 757],
  [0, 3, 842],
  [1, 2, 2556],
  [1, 3, 1140],
  [2, 3, 1574],
];
const rad = Math.PI / 180;

// Independent great-circle check on each short piece of chart line.
function nm(a, b) {
  const h =
    Math.sin(((b[1] - a[1]) * rad) / 2) ** 2 +
    Math.cos(a[1] * rad) * Math.cos(b[1] * rad) * Math.sin(((b[0] - a[0]) * rad) / 2) ** 2;
  return 2 * 3440.0695 * Math.asin(Math.sqrt(h));
}
function onLeg(p, a, b) {
  const x = b[0] - a[0],
    y = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y)));
  return Math.hypot(a[0] + t * x - p[0], a[1] + t * y - p[1]) < 1e-9;
}
test('six entire chart polylines match the geometry checked against land, minor islands and reefs', () => {
  const checksum = createHash('sha256');
  for (const [a, b] of pairs) {
    const path = route(a, b);
    checksum.update(JSON.stringify(path.points));
    assert.deepEqual(route(b, a).points, [...path.points].reverse());
  }
  // Change only after repeating the polygon intersections documented in ROUTES.md.
  assert.equal(checksum.digest('hex'), 'f5b70e06aea9c6d50170fe8b99d65979371aae153c1ddc03d7412bc5680c1fb5');
});

test('town markers and the four common offshore moorings are separate and in port order', () => {
  assert.deepEqual(ports, [
    [118.59, 24.905667],
    [102.2625, 2.191667],
    [129.87, 32.75],
    [108.333333, 15.883333],
  ]);
  for (let i = 0; i < ports.length; i++) {
    const origin = route(i, i);
    assert.equal(origin.nm, 0);
    const anchor = locate(origin, 0.5);
    assert.ok(nm(anchor, ports[i]) > 1 && nm(anchor, ports[i]) < 23);
    for (let j = 0; j < ports.length; j++) {
      assert.deepEqual(locate(route(i, j), -0.1), anchor);
      assert.deepEqual(locate(route(j, i), 1.1), anchor);
    }
  }
  for (const id of [-1, 4, 0.5, null, NaN]) assert.throws(() => route(id, 1), RangeError);
  assert.throws(() => locate(route(2, 0), NaN), RangeError);
});

test('voyages pass through the straits, not over the Malay peninsula or Taiwan', () => {
  for (const other of [0, 2, 3]) {
    const east = route(1, other).points;
    const channel = east.findIndex(([x, y]) => 103.7 < x && x < 103.99 && 1.13 < y && y < 1.23);
    assert.ok(channel > 0);
    assert.ok(east.slice(channel).some(([x, y]) => 104.39 < x && x < 104.6 && 1.21 < y && y < 1.47));
  }
  for (const other of [0, 1, 3]) {
    const north = route(other, 2).points;
    const strait = north.findIndex(([x, y]) => 119.2 < x && x < 120.2 && 24.55 < y && y < 25.4);
    assert.ok(strait > 0);
    assert.ok(north.slice(strait).some(([x, y]) => 125 < x && x < 128 && 28 < y && y < 31));
  }
});

test('distance-based progress follows the drawn line in both directions at every port', () => {
  for (const [i, j, length] of pairs) {
    const path = route(i, j);
    assert.equal(path.nm, length);
    assert.equal(route(j, i).nm, length);
    let sum = 0;
    for (let k = 1; k < path.points.length; k++) {
      const a = path.points[k - 1],
        b = path.points[k];
      let p = a;
      for (let step = 1; step <= 40; step++) {
        const q = a.map((v, axis) => v + ((b[axis] - v) * step) / 40);
        sum += nm(p, q);
        p = q;
      }
    }
    assert.equal(Math.round(sum), length);
    const points = path.points;
    for (let k = 0; k <= 256; k++) {
      const f = k / 256,
        p = locate(path, f),
        q = locate(route(j, i), 1 - f);
      assert.ok(points.some((a, j) => j > 0 && onLeg(p, points[j - 1], a)));
      assert.ok(nm(p, q) < 1e-7);
      const before = locate(path, Math.max(0, f - 0.0001));
      const after = locate(path, Math.min(1, f + 0.0001));
      const leg = points.findIndex((b, j) => j > 0 && onLeg(before, points[j - 1], b) && onLeg(after, points[j - 1], b));
      if (leg > 0) assert.ok(Math.abs(nm(before, after) / (k === 0 || k === 256 ? 0.0001 : 0.0002) - sum) < 2);
    }
    assert.deepEqual(locate(JSON.parse(JSON.stringify(path)), 0.375), locate(path, 0.375));
  }
});
