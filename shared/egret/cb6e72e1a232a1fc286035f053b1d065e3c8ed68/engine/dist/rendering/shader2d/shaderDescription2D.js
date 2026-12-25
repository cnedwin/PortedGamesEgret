// SPDX-License-Identifier: Apache-2.0
// The input of createShader2D, checked once and copied into a frozen description. It holds no GPU object and no
// Scope, so one description may serve many games, hosts and build tools.
import { SHADER_ALIASES_2D, SHADER_BUILTINS_2D } from './shaderBuiltins2D.js';
import { SHADER_LIMITS_2D } from './shaderDiagnostics2D.js';
import { acceptsShaderValue2D, fitsShaderSlots2D, layoutShaderParameters2D, writeShaderParameter2D } from './shaderParameters2D.js';
import { SHADER_TYPES_2D } from './shaderTree2D.js';
/**
 * A refused input. This module may not import the runtime, so the public entry turns it into an EgretError with the
 * same `code` and this error as its cause.
 */
export class Shader2DInputError extends Error {
    code;
    field;
    constructor(code, 
    /** The field, such as `uniforms.progress.value`. */
    field, rule) {
        super(`${field}: ${rule}`);
        this.code = code;
        this.field = field;
    }
}
const refuse = (field, rule) => {
    throw new Shader2DInputError('SHADER2D_INPUT_INVALID', field, rule);
};
/** Own data fields of a plain object. Getters, symbols and unknown names are refused, so nothing runs while reading. */
function fields(value, field, allowed) {
    // A Map would look like an object without fields, and its entries would be lost without a word.
    if (Object.prototype.toString.call(value) !== '[object Object]')
        return refuse(field, 'must be a plain object');
    const map = new Map();
    for (const key of Reflect.ownKeys(value)) {
        const own = Object.getOwnPropertyDescriptor(value, key);
        if (typeof key !== 'string' || !own || !('value' in own))
            return refuse(field, 'must hold plain values only');
        if (allowed && !allowed.includes(key))
            return refuse(`${field}.${key}`, `is not one of ${allowed.join(', ')}`);
        if (own.value !== undefined)
            map.set(key, own.value);
    }
    return map;
}
const TAKEN = new Set([
    ...'source screen time pixelSize localPosition screenUv color uv position'.split(' '),
    ...'if else for while do switch case default return break continue discard struct precision highp mediump lowp'.split(' '),
    ...'const uniform varying attribute in out inout invariant flat smooth centroid layout true false'.split(' '),
    ...'texture customFragment customVertex main'.split(' '),
    ...Object.keys(SHADER_TYPES_2D)
]);
/** Checks a name an author gives to a parameter or a picture. */
function checkName(name, field, taken) {
    if (!/^[A-Za-z]\w{0,47}$/.test(name) || name.startsWith('gl_'))
        refuse(field, 'must be a GLSL name of 1 to 48 letters, digits and underscores that starts with a letter');
    if (taken.has(name) || SHADER_BUILTINS_2D.has(name))
        refuse(field, 'is already a name of the shader language');
    const alias = SHADER_ALIASES_2D[name];
    if (alias === 'time')
        refuse(field, 'is not needed: the shader reads time');
    taken.add(name);
}
function choice(value, field, choices) {
    if (value === undefined)
        return choices[0];
    return choices.includes(value) ? value : refuse(field, `must be ${choices.join(' or ')}`);
}
function sourceOf(value, field) {
    if (value === undefined)
        return undefined;
    if (typeof value !== 'string' || !value.trim())
        return refuse(field, 'must be the text of a shader function');
    return value;
}
/** Control characters and everything a shading language takes for the end of a line, and so of a comment. */
const LINES = /[\x00-\x1f\x7f-\x9f\u2028\u2029]/;
const isName = (value, most) => typeof value === 'string' && value.trim() !== '' && value.length <= most && !LINES.test(value);
/** Checks and copies the input of createShader2D. The sources themselves are read by checkShader2D. */
export function describeShader2D(input) {
    const own = fields(input, 'shader', ['name', 'fragment', 'vertex', 'uniforms', 'textures', 'alpha', 'reach', 'grid']);
    const name = own.get('name');
    if (!isName(name, 64))
        return refuse('name', 'must be 1 to 64 visible characters');
    const fragment = sourceOf(own.get('fragment'), 'fragment'), vertex = sourceOf(own.get('vertex'), 'vertex');
    if (fragment === undefined && vertex === undefined)
        refuse('fragment', 'is missing');
    const taken = new Set(TAKEN);
    const uniforms = new Map();
    const types = new Map();
    for (const [key, value] of fields(own.get('uniforms') ?? {}, 'uniforms')) {
        const field = `uniforms.${key}`;
        checkName(key, field, taken);
        const one = fields(value, field, ['type', 'value', 'min', 'max', 'step', 'label']);
        const type = one.get('type');
        if (typeof type !== 'string' || !['float', 'vec2', 'vec3', 'vec4', 'color'].includes(type))
            refuse(`${field}.type`, 'must be float, vec2, vec3, vec4 or color');
        const start = one.get('value');
        if (typeof start === 'boolean' ||
            !acceptsShaderValue2D(type, start) ||
            (typeof start === 'object' && !Array.isArray(start)))
            return refuse(`${field}.value`, type === 'color'
                ? 'must be 0xRRGGBB'
                : type === 'float'
                    ? 'must be a finite number'
                    : `must be a list of ${type[3]} finite numbers`);
        const extra = {};
        for (const key of ['min', 'max', 'step']) {
            const number = one.get(key);
            if (number === undefined)
                continue;
            if (type === 'color' || typeof number !== 'number' || !Number.isFinite(number) || (key === 'step' && number <= 0))
                return refuse(`${field}.${key}`, type === 'color' ? 'does not belong to a color' : 'must be a finite number, and a step above 0');
            extra[key] = number;
        }
        if (extra.min !== undefined && extra.max !== undefined && extra.min >= extra.max)
            refuse(`${field}.max`, 'must be above min');
        const label = one.get('label');
        if (label !== undefined) {
            if (!isName(label, 64))
                return refuse(`${field}.label`, 'must be 1 to 64 visible characters');
            extra.label = label;
        }
        types.set(key, type);
        uniforms.set(key, Object.freeze({
            type,
            value: typeof start === 'number' ? start : Object.freeze([...start]),
            ...extra
        }));
    }
    if (!fitsShaderSlots2D(types))
        refuse('uniforms', `take more than ${SHADER_LIMITS_2D.slots} slots of four numbers`);
    const textures = new Map();
    for (const [key, value] of fields(own.get('textures') ?? {}, 'textures')) {
        const field = `textures.${key}`;
        checkName(key, field, taken);
        const one = fields(value, field, ['wrap', 'filter', 'kind']);
        textures.set(key, Object.freeze({
            wrap: choice(one.get('wrap'), `${field}.wrap`, ['clamp', 'repeat']),
            filter: choice(one.get('filter'), `${field}.filter`, ['linear', 'nearest']),
            kind: choice(one.get('kind'), `${field}.kind`, ['color', 'data'])
        }));
    }
    if (textures.size > SHADER_LIMITS_2D.textures)
        refuse('textures', `are more than ${SHADER_LIMITS_2D.textures}`);
    const reach = own.get('reach') ?? 0, grid = own.get('grid') ?? [1, 1];
    if (vertex === undefined && (own.has('reach') || own.has('grid')))
        refuse(own.has('reach') ? 'reach' : 'grid', 'belongs to a shader with a vertex function');
    if (typeof reach !== 'number' || !(reach >= 0 && reach <= 4096))
        return refuse('reach', 'must be 0 to 4096');
    if (!Array.isArray(grid) || grid.length !== 2 || !grid.every(n => Number.isInteger(n) && n >= 1 && n <= 64))
        return refuse('grid', 'must be [columns, rows], 1 to 64 each');
    const [columns, rows] = grid;
    return Object.freeze({
        name,
        uniforms,
        textures,
        reach,
        grid: Object.freeze([columns, rows]),
        alpha: choice(own.get('alpha'), 'alpha', ['straight', 'premultiplied']),
        ...(fragment === undefined ? {} : { fragment }),
        ...(vertex === undefined ? {} : { vertex })
    });
}
/** A row with every default, which a material copies before it writes its own values. */
export function defaultShaderRow2D(shader, layout) {
    const row = new Float32Array(layout.slots * 4);
    for (const [name, { value }] of shader.uniforms)
        writeShaderParameter2D(layout.places.get(name), value, row, 0);
    return row;
}
/** Checks a value for a parameter by name and gives its place, for materials and objects that write it later. */
export function requireShaderParameter2D(shader, layout, name, value) {
    const parameter = shader.uniforms.get(name);
    if (!parameter)
        throw new Shader2DInputError('SHADER2D_PARAMETER_INVALID', name, 'is not a parameter of this shader');
    if (!acceptsShaderValue2D(parameter.type, value))
        throw new Shader2DInputError('SHADER2D_PARAMETER_INVALID', name, `needs a value of type ${parameter.type}`);
    return layout.places.get(name);
}
/** The layout of a description before its source is read: every parameter takes room. */
export function declaredShaderLayout2D(shader) {
    const types = new Map([...shader.uniforms].map(([name, { type }]) => [name, type]));
    return layoutShaderParameters2D(types, new Set(types.keys()));
}
