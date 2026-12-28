// Module workers cannot see the document's import map. Share just these
// exports locally. The Pages export forwards this module to the shared entry.
export { createCubeTextureFromEquirect3D, mat4Compose, createHeightField3D } from '@egret/engine/world3d';
