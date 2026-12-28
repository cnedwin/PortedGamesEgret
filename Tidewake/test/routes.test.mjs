import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { route, locate, ports, lanes, neighbors } from '../src/sim/routes.mjs';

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

test('town markers and the 28 common offshore moorings are separate and in port order', () => {
  assert.equal(ports.length, 28);
  assert.deepEqual(ports.slice(0, 4), [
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
  for (const id of [-1, 28, 0.5, null, NaN]) assert.throws(() => route(id, 1), RangeError);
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

test('all 48 global sea lanes and town markers match the world coastline audit', () => {
  assert.equal(lanes.length, 48);
  const data = JSON.stringify([ports, lanes.map(([a, b]) => route(a, b))]);
  assert.equal(
    createHash('sha256').update(data).digest('hex'),
    'fd5573aba4476494b0531d74f6e52a0a2a282d6a4313a13d578326c93b769e82',
  );
  for (const [a, b] of lanes) {
    assert.ok(neighbors(a).includes(b) && neighbors(b).includes(a));
    assert.deepEqual(route(a, b).via, [a, b]);
    assert.ok(route(a, b).nm > 0);
    assert.deepEqual(route(a, b).points, [...route(b, a).points].reverse());
  }
});

test('every journey uses the shortest connected chain of surveyed legs, with no discontinuity at intermediate ports', () => {
  // Independent all-pairs closure, including the reciprocal edge for each lane.
  const best = ports.map((_, i) => ports.map((_, j) => (i === j ? 0 : Infinity)));
  for (const [a, b] of lanes) best[a][b] = best[b][a] = route(a, b).nm;
  for (const k of ports.keys())
    for (const i of ports.keys())
      for (const j of ports.keys()) {
        best[i][j] = Math.min(best[i][j], best[i][k] + best[k][j]);
      }
  for (const a of ports.keys()) {
    assert.ok(neighbors(a).length >= 2);
    assert.equal(new Set(neighbors(a)).size, neighbors(a).length);
    assert.ok(!neighbors(a).includes(a));
    for (const b of ports.keys()) {
      const p = route(a, b);
      assert.equal(p.nm, best[a][b]);
      assert.deepEqual([...p.via].reverse(), route(b, a).via);
      assert.equal(new Set(p.via).size, p.via.length);
      const full = [...route(a, a).points];
      for (let i = 1; i < p.via.length; i++) {
        const s = p.via[i - 1],
          t = p.via[i];
        assert.ok(neighbors(s).includes(t));
        const leg = route(s, t);
        assert.deepEqual(leg.points[0], full.at(-1));
        full.push(...leg.points.slice(1));
      }
      assert.deepEqual(p.points, full);
    }
  }
  for (const id of [-1, 28, 3.5, '0', null]) assert.throws(() => neighbors(id), RangeError);
  assert.ok(route(19, 24).via.includes(21), 'Cartagena to Acapulco must round South America');
  assert.ok(route(17, 9).via.includes(12), 'Alexandria to Aden must round Africa');
  assert.ok(route(21, 22).points.some(([, lat]) => lat < -56));
});

test('both directions on every chart line stay in bounds and cross the Pacific by the short longitude arc', () => {
  let crossings = 0;
  for (const [a, b] of lanes) {
    const path = route(a, b);
    let prior = path.points[0],
      length = 0;
    for (const pt of path.points.slice(1)) {
      const dx = pt[0] - prior[0];
      const short = dx > 180 ? dx - 360 : dx < -180 ? dx + 360 : dx;
      const steps = Math.ceil(Math.max(Math.abs(short), Math.abs(pt[1] - prior[1])) * 20);
      let start = prior;
      for (let j = 1; j <= steps; j++) {
        const end = [prior[0] + (j * short) / steps, prior[1] + (j * (pt[1] - prior[1])) / steps];
        length += nm(start, end);
        start = end;
      }
      prior = pt;
    }
    assert.equal(Math.round(length), path.nm);
    prior = path.points[0];
    for (let j = 1; j <= 200; j++) {
      const p = locate(path, j / 200);
      assert.ok(Math.abs(p[0]) <= 180 && Math.abs(p[1]) <= 90);
      assert.ok(nm(prior, p) < (length / 200) * 1.003);
      assert.ok(nm(p, locate(route(b, a), 1 - j / 200)) < 1e-6);
      if (Math.abs(p[0] - prior[0]) > 180) crossings++;
      prior = p;
    }
  }
  assert.equal(crossings, 5);
});
