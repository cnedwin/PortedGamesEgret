import { shadowLattice } from './shadow-lattice.mjs';

self.onmessage = ({data}) => {
  const result = shadowLattice(data);
  self.postMessage(result, result ? [result.compact.buffer, result.faces.buffer, result.representatives.buffer] : []);
};
