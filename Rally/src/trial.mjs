// Single-lap timing. The physics clock owns the crossings and trace, while
// storage and interpolation run once per display update. The previous run
// is only visual data; it never becomes a kart or consumes a pickup.
import { trackCorners, reviewTurn } from './trial-corners.mjs';
import { CLASSES } from './data.mjs';
import { wrapAngle } from './track.mjs';

const runs = new WeakMap();
const SECTORS = 3, WIDTH = 6, MAX_POSES = 1800;
const fields = ['x', 'y', 'z', 'speed', 'heading', 'slip', 's', 'total', 'boost', 'coins', 'apexes'];

// Centimetres and milliradians, sampled at 12 Hz. For a very long run
// halve the sample rate in place rather than dropping the start or finish.
function capture(run, kart, finish) {
  const poses = run.poses;
  if (run.tick % run.stride && !finish) return;
  if (poses.length >= MAX_POSES * WIDTH) {
    for (let i = 0; i < poses.length / 2; i += WIDTH) poses.copyWithin(i, i * 2, i * 2 + WIDTH);
    poses.length /= 2;
    run.stride *= 2;
  }
  const hop = 0.42 * Math.sin(Math.PI * kart.hop / 0.28);
  const turn = kart.heading - kart.driftDir * kart.driftBlend * 0.42;
  const pitch = -Math.atan(kart.slope) - kart.pitch * 0.04;
  poses.push(Math.round(kart.x * 100), Math.round((kart.y + hop) * 100), Math.round(kart.z * 100),
    Math.round(wrapAngle(turn) * 1000), Math.round(pitch * 1000), Math.round(kart.roll * 100));
}

/** Called only by createRace. Keep the proof of a driven lap private. */
export function beginTrial(race, bends, hz) {
  const k = race.human, length = race.track.length;
  const run = {
    tick: 0, hz, stride: hz / 12, poses: [], valid: true, apexTotal:bends.length, corners:trackCorners(bends),
    splits: [], previous: null, lastSplit: null, delta: null, end: null,
  };
  runs.set(race, run);
  const last = fields.map(name => k[name]);
  let lastTime = 0, lastApex = 0, started = false;
  return {
    nextTime() { return ++run.tick / hz; },
    check() {
      // Reject position/time jumps from outside the simulation. In-game
      // impacts, missed lines and driving back to recover are all legal.
      if (race.human !== k || race.time !== run.tick / hz || k.item || k.finished ||
          (race.state === 'race') !== started) run.valid = false;
      for (let i = 0; i < fields.length; i++) if (last[i] !== k[fields[i]]) run.valid = false;
    },
    sample(at, input, awarded) {
      if (!run.valid) return;
      started = true; // The first sample is taken on the GO tick.
      for (let i = 0; i < fields.length; i++) last[i] = k[fields[i]];
      const finish = k.total >= length;
      if (at) run.corners.sample(k, at, input, awarded);
      capture(run, k, finish);
      const sector = run.splits.length + 1;
      if (k.total < length * sector / SECTORS) return;
      const elapsed = race.time, time = elapsed - lastTime;
      const previous = run.previous;
      const delta = previous ? time - previous.splits[sector - 1] : null;
      run.splits.push(time);
      run.lastSplit = { sector, elapsed, time, delta, apexes: k.apexes - lastApex };
      if (previous) run.delta = elapsed - previous.splits.slice(0, sector).reduce((a, b) => a + b, 0);
      race.events.push({ type: 'split', kart: k.index, ...run.lastSplit });
      lastTime = elapsed;
      lastApex = k.apexes;
      if (finish && sector === SECTORS) run.end = elapsed;
    },
  };
}

function read(storage, key, length, hz) {
  try {
    const raw = storage?.getItem(key);
    if (!raw || raw.length > 120000) return null;
    const entry = JSON.parse(raw);
    const { time, splits, poses, stride } = entry;
    const ticks = Math.round(time * hz);
    if (entry.length !== length || !Number.isSafeInteger(ticks) || ticks / hz !== time || time < length / 100 ||
        !Array.isArray(splits) || splits.length !== SECTORS ||
        !splits.every(n => Number.isFinite(n) && n > 0) ||
        Math.abs(splits.reduce((a, b) => a + b) - time) > 1e-6 ||
        !Number.isSafeInteger(stride) || stride < hz / 12 || !Number.isInteger(Math.log2(stride / (hz / 12))) ||
        !Array.isArray(poses) || poses.length > MAX_POSES * WIDTH || poses.length !== (1 + Math.ceil(ticks / stride)) * WIDTH ||
        !poses.every(n => Number.isInteger(n) && Math.abs(n) < 1e6)) return null;
    return entry;
  } catch {
    return null; // Private browsing, or an older or damaged record.
  }
}

// Wrap across +/- PI and interpolate to the exact, possibly short last tick.
function replay(previous, tick, hz, out) {
  const { poses, stride, time } = previous;
  const i = Math.floor(tick / stride), a = i * WIDTH, b = a + WIDTH;
  const f = (tick - i * stride) / Math.min(stride, Math.round(time * hz) - i * stride);
  const mix = n => poses[a + n] + f * (poses[b + n] - poses[a + n]);
  out.x = mix(0) / 100;
  out.y = mix(1) / 100;
  out.z = mix(2) / 100;
  out.heading = poses[a + 3] / 1000 + f * wrapAngle((poses[b + 3] - poses[a + 3]) / 1000);
  out.pitch = mix(4) / 1000;
  out.roll = mix(5) / 1000;
  return out;
}

/** Times are seconds from GO. Positive gaps are slower than the prior best. */
export function setupTrial(race, storage, courseId, klassIndex, racerIndex) {
  const run = runs.get(race);
  if (!run || !race.trial || race.track.id !== courseId || CLASSES[klassIndex] !== race.klass ||
      racerIndex !== race.human.racer) throw new RangeError('Mismatched time trial');
  if (race.trialData) return race.trialData;
  const key = `jinxiu-rally:trial:v1:${courseId}:${klassIndex}:${racerIndex}`;
  const length = Math.round(race.track.length * 100) / 100;
  const previous = read(storage, key, length, run.hz);
  run.previous = previous;
  const pose = {};
  let best = previous, record = false, saved = false, settled = false, ghost = null;
  const data = {
    get review() { return run.review; },
    get valid() { return run.valid; },
    get bestTime() { return best?.time ?? null; },
    get previousBest() { return previous?.time ?? null; },
    get record() { return record; },
    get saved() { return saved; },
    get sector() { return Math.min(SECTORS, run.splits.length + 1); },
    get splits() { return run.splits; },
    get bestSplits() { return best?.splits ?? []; },
    get previousSplits() { return previous?.splits ?? []; },
    get lastSplit() { return run.lastSplit; },
    get delta() { return run.delta; },
    get apexCount() { return race.human.apexes; },
    get apexTotal() { return run.apexTotal; },
    get ghost() { return ghost; },
    update() {
      if (settled) return;
      ghost = previous && race.state === 'race' && race.time < previous.time
        ? replay(previous, run.tick, run.hz, pose) : null;
      if (race.state !== 'done') return;
      settled = true;
      const k = race.human;
      if (!run.end || race.finishedCount !== 1 || !k.finished || k.finishTime !== run.end ||
          race.time !== run.end || k.total < race.track.length || run.splits.length !== SECTORS) run.valid = false;
      if (!run.valid) return;
      run.review=reviewTurn(run.corners.turns, previous, race.track, run.hz);
      // Re-read before writing, in case another tab finished a faster run.
      const current = read(storage, key, length, run.hz);
      if (current && (!best || current.time < best.time)) best = current;
      if (best && best.time <= run.end) return;
      record = true;
      best = { length, time: run.end, splits: run.splits, poses: run.poses, stride: run.stride, turns:run.corners.turns };
      try {
        if (storage) {
          const value = JSON.stringify(best);
          storage.setItem(key, value);
          saved = storage.getItem(key) === value;
        }
      } catch {
        // The result remains available even if the device is out of space.
      }
    },
  };
  race.trialData = data;
  return data;
}
