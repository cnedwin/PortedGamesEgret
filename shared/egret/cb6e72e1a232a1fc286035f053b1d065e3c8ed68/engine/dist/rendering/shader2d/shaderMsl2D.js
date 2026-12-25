// SPDX-License-Identifier: Apache-2.0
// Metal words of the 2D shader printer, for the iOS player. The text is the inside of a struct; see the bridge in
// shaderPrinter2D. It expects `using namespace metal`.
import { arrayParts2D, printShader2D } from './shaderPrinter2D.js';
const PREFIX = { '': 'float', i: 'int', u: 'uint', b: 'bool' };
const type = (of) => {
    if (of.includes('[')) {
        const [element, length] = arrayParts2D(of, { type });
        return `array<${element}, ${length}>`;
    }
    return of
        .replace(/^([iub]?)vec(\d)$/, (_, base, size) => PREFIX[base] + size)
        .replace(/^mat(\d)$/, 'float$1x$1');
};
const words = {
    language: 'msl',
    suffix: { f: 'f', i: '', u: 'u' },
    names: {
        inversesqrt: 'rsqrt',
        round: 'rint',
        roundEven: 'rint',
        dFdx: 'dfdx',
        dFdy: 'dfdy',
        radians: '(0.017453292519943295f * ',
        degrees: '(57.29577951308232f * ',
        floatBitsToInt: 'as_type<T>',
        floatBitsToUint: 'as_type<T>',
        intBitsToFloat: 'as_type<T>',
        uintBitsToFloat: 'as_type<T>'
    },
    type,
    array: (of, parts) => `${type(of)}{{${parts}}}`,
    local: (name, of, value) => `${type(of)} ${name} = ${value}`,
    global: (of, value) => `${value === undefined ? '' : 'const '}${type(of.type)} ${of.name}${value === undefined ? '' : ` = ${value}`}`,
    head: (of, params) => `${type(of.type)} ${of.name}(${params
        .map(([name, one]) => `${one.mode === 'out' || one.mode === 'inout' ? 'thread ' : ''}${type(one.type)}${one.mode === 'out' || one.mode === 'inout' ? '&' : ''} ${name}`)
        .join(', ')})`,
    discard: 'discard_fragment()',
    reference: { give: name => name, read: name => name }
};
/** Prints a stage as the members of a Metal struct. */
export function printShaderMsl2D(module, layout) {
    return printShader2D(module, layout, words);
}
