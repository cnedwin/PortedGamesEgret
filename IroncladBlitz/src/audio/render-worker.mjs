// Only PCM leaves this worker. Decoding, ownership, gesture unlock, buses
// and all voice control remain with the game's Egret audio host.
import { SOUNDS } from './effects.mjs';
import { score } from './score.mjs';

self.onmessage = ({ data: { kind, names, boss } }) => {
  if (kind === 'effects') {
    for (const name of names) {
      const pcm = SOUNDS[name]();
      self.postMessage({ name, pcm }, pcm.map(channel => channel.buffer));
    }
  } else {
    const bars = score(boss);
    let result;
    do result = bars.next(); while (!result.done);
    const pcm = result.value;
    self.postMessage({ pcm }, pcm.map(channel => channel.buffer));
  }
  self.postMessage({ done: true });
};
