// Solve a two-link leg once at each authored beat. Read joint positions from the actual rig,
// in stage coordinates (up is positive). The game only receives ordinary rotation keys.
export function plant(bones, side, [x, y], tilt, mark, rise = 0, pitch = 0) {
  const joint = name => {
    const [, , [px, py]] = bones.find(([id]) => id === name);
    const [, , [ox, oy]] = bones[0];
    return [px - ox, oy - py];
  };
  const [hx, hy] = joint('hip'), [tx, ty] = joint('leg' + side + '1');
  const [kx, ky] = joint('leg' + side + '2'), [ax, ay] = joint('foot' + side);
  if (!rise && !pitch && !x && !y && !tilt && mark === ax) return [0, 0, 0];
  const rad = Math.PI / 180, a = tilt * rad;
  const dx = mark - (hx + x + (tx - hx) * Math.cos(a) - (ty - hy) * Math.sin(a));
  const dy = ay + rise - (hy + y + (tx - hx) * Math.sin(a) + (ty - hy) * Math.cos(a));
  const u = Math.hypot(kx - tx, ky - ty), v = Math.hypot(ax - kx, ay - ky), d = Math.hypot(dx, dy);
  if (d > u + v || d <= Math.abs(u - v)) throw Error('Unreachable ankle mark: ' + side + ' at ' + mark);
  // Keep the knee forward. Counter-rotate the shoe so the sole stays level through the lean.
  const thigh = Math.atan2(dy, dx) + Math.acos((u * u + d * d - v * v) / (2 * u * d));
  const shin = Math.atan2(dy - u * Math.sin(thigh), dx - u * Math.cos(thigh));
  const high = (thigh - Math.atan2(ky - ty, kx - tx)) / rad;
  const low = (shin - Math.atan2(ay - ky, ax - kx)) / rad;
  return [high - tilt, low - high, pitch - low].map(n => Number(n.toFixed(2)));
}

// Marks are ankle x positions relative to the root. A lifted shoe also carries a height and a toe angle.
// The same easing on the hips and both knees makes planted feet stay put through a change of weight.
export function steps(bones, keys) {
  const hip = { pos: [], rot: [] }, tracks = { hip };
  for (const [t, x, y, tilt, front, back, ...ease] of keys) {
    hip.pos.push([t, x, y, ...ease]);
    hip.rot.push([t, tilt, ...ease]);
    for (const [side, mark] of [['F', front], ['B', back]]) {
      const angles = plant(bones, side, [x, y], tilt, ...[mark].flat());
      const joints = ['leg' + side + '1', 'leg' + side + '2', 'foot' + side];
      joints.forEach((name, i) => (tracks[name] ??= { rot: [] }).rot.push([t, angles[i], ...ease]));
    }
  }
  return tracks;
}
