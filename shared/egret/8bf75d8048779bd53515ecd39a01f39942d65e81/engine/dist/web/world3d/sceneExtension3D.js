import { IndirectLightPass3D } from './indirectLight3D.js';
/**
 * One line for each capability; a renderer makes its own of each and asks them in this order, at most thirty. A
 * constructor makes no GPU object: the first `prepare` does. WEBGPU_ONLY_3D takes a line for each as well.
 */
export const SCENE_EXTENSIONS_3D = [() => new IndirectLightPass3D()];
