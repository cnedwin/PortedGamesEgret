// SPDX-License-Identifier: Apache-2.0
// WGSL words of the 2D shader printer, for WebGPU and for the desktop player.
import { arrayParts2D, printShader2D } from './shaderPrinter2D.js';
const TYPES = { float: 'f32', int: 'i32', uint: 'u32', bool: 'bool' };
const type = (of) => {
    if (of.includes('[')) {
        const [element, length] = arrayParts2D(of, { type });
        return `array<${element}, ${length}>`;
    }
    const [, base, size] = /^([iub]?)vec(\d)$/.exec(of) ?? [];
    if (size)
        return base === 'b' ? `vec${size}<bool>` : `vec${size}${base || 'f'}`;
    return TYPES[of] ?? of.replace(/^mat(\d)$/, 'mat$1x$1f');
};
const words = {
    language: 'wgsl',
    suffix: { f: 'f', i: 'i', u: 'u' },
    names: {
        inversesqrt: 'inverseSqrt',
        roundEven: 'round',
        faceforward: 'faceForward',
        dFdx: 'dpdx',
        dFdy: 'dpdy',
        floatBitsToInt: 'bitcast<T>',
        floatBitsToUint: 'bitcast<T>',
        intBitsToFloat: 'bitcast<T>',
        uintBitsToFloat: 'bitcast<T>'
    },
    type,
    array: (of, parts) => `${type(of)}(${parts})`,
    local: (name, of, value) => `var ${name}: ${type(of)} = ${value}`,
    global: (of, value) => value === undefined ? `var<private> ${of.name}: ${type(of.type)}` : `const ${of.name}: ${type(of.type)} = ${value}`,
    head: (of, params) => 
    // Derivatives in a branch are the author's risk in every language; WGSL alone would refuse the module.
    `${of.derivatives ? '@diagnostic(off, derivative_uniformity) ' : ''}fn ${of.name}(${params
        .map(([name, one]) => one.mode === 'out' || one.mode === 'inout'
        ? `${name}: ptr<function, ${type(one.type)}>`
        : `${name}: ${type(one.type)}`)
        .join(', ')})${of.type === 'void' ? '' : ` -> ${type(of.type)}`}`,
    discard: 'discard',
    reference: { give: name => `&${name}`, read: name => `(*${name})` }
};
/** Prints a stage as WGSL functions. Both stages of a shader may stand in one module. */
export function printShaderWgsl2D(module, layout) {
    return printShader2D(module, layout, words);
}
