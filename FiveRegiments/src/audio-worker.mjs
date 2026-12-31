// Transfer the loop's PCM without copying it. Only the page loads Egret.
import { TRACKS } from './audio-synthesis.mjs';

self.onmessage = ({ data: name }) => {
  if (!Object.hasOwn(TRACKS, name)) throw Error('Unknown score');
  const samples = TRACKS[name]();
  self.postMessage(samples, [samples.buffer]);
};
