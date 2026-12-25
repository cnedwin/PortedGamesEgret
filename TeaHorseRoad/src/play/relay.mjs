// Optional caravan calls during the opening stretch. Earlier calls are gone
// once their window is behind the lead truck, even if it then reverses.
export const CALLS = [
  { s: 101, min: 18, max: 45 },
  { s: 175, min: 35, max: 48 },
  { s: 243, min: 26, max: 33 }
];
const leadIn = 19, tail = 12, approach = 75;
export const zoneStart = (approach - leadIn) / (approach + tail);
export function relayCue(stage, s, kmh, distance) {
  if (stage.station !== 0 || stage.peak > CALLS.at(-1).s + tail) return null;
  const hits = stage.calls ?? 0;
  const index = CALLS.findIndex((call, i) => !(hits & (1 << i)) && stage.peak <= call.s + tail);
  const call = CALLS[index];
  if (!call || s < call.s - approach || s > call.s + tail) return null;
  const state = s < call.s - leadIn ? 'approach' : distance > 5 ? 'road' :
    kmh < call.min ? 'slow' : kmh > call.max ? 'fast' : 'honk';
  return { index, hits, state, progress: Math.max(0, (s - call.s + approach) / (approach + tail)) };
}

export function relayReward(stage) {
  if (stage.station !== 0) return 0;
  const count = CALLS.reduce((n, _, i) => n + ((stage.calls >> i) & 1), 0);
  return count === CALLS.length ? 10 : count * 2;
}

export function answerCall(stage, s, kmh, distance) {
  const cue = relayCue(stage, s, kmh, distance);
  if (cue?.state !== 'honk') return 0;
  const previous = relayReward(stage);
  stage.calls = cue.hits | (1 << cue.index);
  return relayReward(stage) - previous;
}

export function relayPrompt(cue, english, touch) {
  const { min, max } = CALLS[cue.index];
  const range = min + '–' + max;
  if (cue.state === 'road') return english ? 'Return to road' : '回到路面再鸣笛';
  if (cue.state === 'honk') return english ? (touch ? 'Tap Horn now!' : 'H or Y · Honk now!') :
    (touch ? '现在点喇叭！' : '现在鸣笛 H / Y');
  const label = english ? { approach: 'Horn', slow: 'Speed up', fast: 'Brake' }
    : { approach: '接力鸣笛', slow: '加速', fast: '减速' };
  return label[cue.state] + '  ' + range + ' km/h';
}
