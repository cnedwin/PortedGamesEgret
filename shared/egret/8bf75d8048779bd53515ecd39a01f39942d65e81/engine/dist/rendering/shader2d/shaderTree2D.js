// SPDX-License-Identifier: Apache-2.0
// The checked form of a 2D shader between the reader and the printers. Every implicit rule of GLSL is already spelled
// out here: conversions are nodes, scalars are widened, compound assignments are written in full, every local has a
// value, every variable index is inside its bounds and every loop ends. A printer only chooses words.
/** Base, components and columns of each value type; arrays are written `vec2[4]`. */
export const SHADER_TYPES_2D = Object.freeze({
    void: ['v', 0, 0],
    float: ['f', 1, 1],
    vec2: ['f', 2, 1],
    vec3: ['f', 3, 1],
    vec4: ['f', 4, 1],
    int: ['i', 1, 1],
    ivec2: ['i', 2, 1],
    ivec3: ['i', 3, 1],
    ivec4: ['i', 4, 1],
    uint: ['u', 1, 1],
    uvec2: ['u', 2, 1],
    uvec3: ['u', 3, 1],
    uvec4: ['u', 4, 1],
    bool: ['b', 1, 1],
    bvec2: ['b', 2, 1],
    bvec3: ['b', 3, 1],
    bvec4: ['b', 4, 1],
    mat2: ['f', 2, 2],
    mat3: ['f', 3, 3],
    mat4: ['f', 4, 4],
    sampler2D: ['s', 0, 0]
});
const SCALARS = { f: 'float', i: 'int', u: 'uint', b: 'bool', v: 'void', s: 'sampler2D' };
const VECTORS = { f: 'vec', i: 'ivec', u: 'uvec', b: 'bvec', v: '', s: '' };
/** The scalar or vector type with this base and size. */
export function vectorType2D(base, size) {
    return size === 1 ? SCALARS[base] : VECTORS[base] + size;
}
/** The element type of an array type, or the type itself. */
export function elementType2D(type) {
    return type.split('[')[0];
}
/** The number of elements of an array type, or 0. */
export function arrayLength2D(type) {
    return Number(/\[(\d+)\]/.exec(type)?.[1] ?? 0);
}
/** The function names a template calls. */
export const SHADER_ENTRY_2D = Object.freeze({ fragment: 's2d_fragment', vertex: 's2d_vertex' });
/** The value with every component 0. */
export function zeroValue2D(type, line) {
    const count = arrayLength2D(type), element = elementType2D(type);
    if (count > 0)
        return { kind: 'construct', type, line, args: new Array(count).fill(zeroValue2D(element, line)) };
    const [, size, columns] = SHADER_TYPES_2D[element];
    return { kind: 'literal', type, line, value: new Array(size * columns).fill(0) };
}
