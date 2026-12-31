// SPDX-License-Identifier: Apache-2.0
// Reads and translates the source of a custom shader. Loaded by `shader2D.ts` when a source has no translation yet, so
// a game whose shaders were compiled when it was built, and a game without any, does not load it.
import { checkLegacyShader2D, checkShader2D } from '../../rendering/shader2d/shaderCompiler2D.js';
import { describeShader2D } from '../../rendering/shader2d/shaderDescription2D.js';
import { printShaderGlsl2D } from '../../rendering/shader2d/shaderGlsl2D.js';
import { printShaderWgsl2D } from '../../rendering/shader2d/shaderWgsl2D.js';
export const PRINTERS = {
    glsl: printShaderGlsl2D,
    wgsl: printShaderWgsl2D
};
function readOf(checked) {
    const { findings, layout, parameters, fragment, vertex } = checked;
    return {
        findings,
        layout,
        parameters,
        fragment,
        vertex,
        inputs: new Set([...(fragment?.inputs ?? []), ...(vertex?.inputs ?? [])])
    };
}
let passes;
/** A shader with a vertex function alone keeps the colours, so a Host always has a fragment function to call. */
function passing() {
    return (passes ??= checkShader2D(describeShader2D({ name: 'passing', fragment: 'vec4 customFragment(vec4 color, vec2 uv) { return color; }' })).fragment);
}
export function readShaderSource(shader) {
    const read = readOf(checkShader2D(shader));
    return read.vertex !== undefined && read.fragment === undefined ? { ...read, fragment: passing() } : read;
}
export function readLegacySource(vertex, fragment, upright) {
    return readOf(checkLegacyShader2D({ vertex, fragment, drawing: upright ? 'direct' : 'offscreen' }));
}
