import { paintSky } from './clouds.mjs';

self.onmessage = ({ data: { size, sun, late } }) => {
  const faces = paintSky(size, sun, late);
  self.postMessage({ faces, late }, faces.map(face => face.data.buffer));
};
