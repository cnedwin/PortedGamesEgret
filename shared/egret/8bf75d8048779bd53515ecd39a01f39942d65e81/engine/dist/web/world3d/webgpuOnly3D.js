import { usesIndirectLight3D } from '../../rendering/world3d/IndirectLight3D.js';
/** One line for each capability. Materials with an extension need none: the renderer sees them as it draws them. */
export const WEBGPU_ONLY_3D = [{ key: 'indirectLight', asked: usesIndirectLight3D }];
