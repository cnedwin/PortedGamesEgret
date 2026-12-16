// The expensive score render runs off the render thread. Transfer the samples instead of cloning them.
import { renderTracks } from './synth.mjs';

self.addEventListener('message', ({ data: { song } }) => {
  const tracks = renderTracks(song);
  self.postMessage(tracks, Object.values(tracks).flat().map((channel) => channel.buffer));
});
