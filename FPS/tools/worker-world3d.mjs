// Module workers cannot see the document's import map. Share just these
// exports locally. The Pages export forwards this module to the shared entry.
export { Attribute3D, Geometry3D, createGeometry3D, mat4Identity, vec3TransformMat4, CubeTexture3D, Texture3D } from '@egret/engine/world3d';
