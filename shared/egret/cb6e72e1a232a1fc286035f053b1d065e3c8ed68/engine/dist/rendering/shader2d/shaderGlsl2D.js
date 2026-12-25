// SPDX-License-Identifier: Apache-2.0
// GLSL ES 3.00 words of the 2D shader printer, for WebGL2 and for native players on OpenGL ES.
import { printShader2D } from './shaderPrinter2D.js';
const words = {
    language: 'glsl',
    suffix: { f: '', i: '', u: 'u' },
    names: {
        // `round` may go either way at a half; both other languages have the even one.
        round: 'roundEven',
        atan2: 'atan',
        select: 'mix',
        // GL counts upwards on the screen, every coordinate of an author downwards.
        dFdy: '(-dFdy'
    },
    type: type => type,
    array: (type, parts) => `${type}(${parts})`,
    local: (name, type, value) => `${type} ${name} = ${value}`,
    global: (of, value) => (value === undefined ? `${of.type} ${of.name}` : `const ${of.type} ${of.name} = ${value}`),
    head: (of, params) => `${of.type} ${of.name}(${params
        .map(([name, one]) => `${one.mode === 'out' || one.mode === 'inout' ? `${one.mode} ` : ''}${one.type} ${name}`)
        .join(', ')})`,
    discard: 'discard'
};
/** Prints a stage as GLSL ES 3.00 functions, without version, precision or `main`. */
export function printShaderGlsl2D(module, layout) {
    return printShader2D(module, layout, words);
}
