// SPDX-License-Identifier: Apache-2.0
// Optional entry of custom 2D shaders: functions in a part of GLSL that colour objects, filter groups and move corners.
// Outside the default Engine graph; what reads and translates the source is loaded when the first shader is made.
export { compileShader2D, createShader2D } from './shader2d/shader2D.js';
export { createShaderFilter2D, createShaderMaterial2D, prepareShaders2D } from './shader2d/shaderMaterial2D.js';
export { CustomFilter } from './shader2d/customFilter.js';
