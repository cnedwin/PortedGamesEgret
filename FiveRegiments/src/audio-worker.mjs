// One job per uncached loop. Transfer the final WAV without a PCM copy.
import { encodeWav } from '@egret/engine/kit';
import { RATE, TRACKS } from './audio-synthesis.mjs';

self.onmessage = ({ data: name }) => {
  if (!Object.hasOwn(TRACKS, name)) throw Error('Unknown score');
  const bytes = encodeWav([TRACKS[name]()], RATE);
  self.postMessage(bytes, [bytes.buffer]);
};
