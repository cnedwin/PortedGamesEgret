import { Attribute3D, Geometry3D, colorFromHex } from '@egret/engine/world3d';

// Local +Z points to the bill. Wing stations share the shoulder, wrist and
// outer primaries, so the trailing edge folds without detaching from the body.
function swift() {
  const vertices = [], indices = [];
  function point(x, y, z, tone, station = 0) {
    return vertices.push({ x, y, z, tone, station }) - 1;
  }
  const tip = point(0, .028, .434, 0x9b673f);
  for (const [z, r, h] of [[.344,.055,.044],[.249,.085,.049],[.085,.121,.009],
    [-.09,.098,-.012],[-.266,.049,-.006]]) {
    const base = vertices.length;
    for (let i = 0; i < 6; i++) {
      const angle = Math.PI * i / 3;
      const throat = i === 3 && z > 0;
      point(Math.sin(angle) * r, h + Math.cos(angle) * r, z,
        throat ? 0xeac899 : i === 0 ? 0x40515a : 0x172a35);
      const a = base + i, b = base + (i + 1) % 6;
      if (base === 1) indices.push(tip, a, b);
      else indices.push(a - 6, a, b, a - 6, b, b - 6);
    }
  }
  const tail = point(0, -.012, -.42, 0x18282b);
  for (let i = 0; i < 6; i++) indices.push(tail - 6 + i, tail, tail - 6 + (i + 1) % 6);
  for (const side of [-1, 1]) {
    const fork = point(.182 * side, .071, -.664, 0x192833);
    const root = point(.048 * side, 0, -.218, 0x263641);
    const vane = point(.144 * side, .02, -.49, 0x334448);
    indices.push(root, vane, tail, vane, fork, tail);
    for (const [s, x, lead, trail] of [[0,.064,.191,-.139],[1,.305,.173,-.151],
      [2,.546,.226,-.066],[3,.818,.04,-.142]]) {
      const k = point(side * x, .021, lead, side < 0 ? 0x856b4e : 0x344653, s);
      point(side * x, .058, lead * .55 + trail * .45, 0x293a44, s);
      point(side * x, -.019, trail, 0x172833, s);
      if (s) for (let a = k; a < k + 2; a++) indices.push(a - 3, a, a + 1, a - 3, a + 1, a - 2);
    }
    const end = point(side, -.015, -.268, 0x202d39, 4);
    indices.push(end - 3, end, end - 2, end - 2, end, end - 1);
  }
  return { vertices, indices };
}

// Two loose skeins ride different sides of the updraft. The fourth value
// gives the individual beat a phase independent of its place in formation.
const flights = [
  [-.074,-.012,.56,1.8],[-.025,.003,.49,3.1],[.026,-.003,.61,5.3],
  [-.128,-.016,.73,3.8],[-.066,.007,.83,1.6],[.054,-.019,.85,5.1],[0,0,1,0],
];

export function createFlock() {
  const bird = swift(), count = bird.vertices.length;
  const points = new Attribute3D(new Float32Array(count * flights.length * 3), 3);
  points.dynamic = true;
  const indices = [], colors = [];
  const tint = new Float32Array(3);
  for (let i = 0; i < flights.length; i++) {
    for (const index of bird.indices) indices.push(index + i * count);
    for (const { tone } of bird.vertices) {
      colorFromHex(tint, tone);
      const haze = i < 3 ? .29 : .035;
      colors.push(tint[0] + .24 * haze, tint[1] + .34 * haze, tint[2] + .39 * haze, 1);
    }
  }
  const geometry = new Geometry3D().setAttribute('position', points)
    .setAttribute('color', new Attribute3D(new Float32Array(colors), 4)).setIndex(new Uint16Array(indices));
  const reach = new Float32Array(5), lift = new Float32Array(5), sweep = new Float32Array(5);
  const lengths = [0, .241, .241, .272, .182];
  let last;
  function fly(time) {
    if (last === time) return;
    last = time;
    let k = 0;
    for (let i = 0; i < flights.length; i++) {
      const [dx, dy, size, phase] = flights[i], far = i < 3;
      const turn = (far ? .161 * time + 3.51 : .239 * time) - phase * .018;
      const dive = 2 * turn + .29;
      const d = (far ? 41.7 : 37.8) - 2.7 * Math.sin(dive) + phase * .13;
      const x = d * ((far ? -.261 : .11) + (far ? .175 : .226) * Math.sin(turn) + dx);
      const rise = (far ? .013 : .019) * Math.cos(turn + .83) + .005 * Math.sin(phase + time);
      const y = d * ((far ? .428 : .421) + rise - dy);
      const yaw = Math.atan2(5.9 * Math.cos(turn), 5.4 * Math.cos(dive));
      const bank = .39 * Math.sin(turn) + .13 * Math.sin(.85 * time + phase);
      const c = Math.cos(yaw), s = Math.sin(yaw), cb = Math.cos(bank), sb = Math.sin(bank);
      const effort = Math.max(0, Math.min(1, .48 + .92 * Math.cos(1.57 * time + phase)));
      const beat = time * (14.8 + .48 * phase) + phase;
      const tuck = effort * (.5 - .5 * Math.sin(beat));
      for (let j = 1; j <= 4; j++) {
        const theta = .37 - j * .133 + effort * (.6 + .093 * j) * Math.sin(beat + .69 - j * .46);
        const fold = tuck * (j - 1) * .238;
        const span = lengths[j] * Math.cos(theta);
        reach[j] = reach[j - 1] + span * Math.cos(fold) - lengths[j];
        lift[j] = lift[j - 1] + lengths[j] * Math.sin(theta);
        sweep[j] = sweep[j - 1] - span * Math.sin(fold);
      }
      const scale = 1.14 * size;
      for (const p of bird.vertices) {
        const u = p.x + Math.sign(p.x) * reach[p.station];
        const v = p.y + lift[p.station], w = p.z + sweep[p.station];
        const cross = cb * u - sb * v, up = sb * u + cb * v;
        const forward = c * w - s * cross;
        points.data[k++] = x + scale * (c * cross + s * w);
        points.data[k++] = y + scale * (.85 * up - .52 * forward);
        points.data[k++] = -d + scale * (.52 * up + .85 * forward) * .708;
      }
    }
    points.touch();
    geometry.invalidateBounds();
  }
  fly(0);
  return { geometry, fly };
}
