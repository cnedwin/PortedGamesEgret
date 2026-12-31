import { isAssetLease, readAssetLeaseValue } from './AssetLease.js';
import { isTexture, readTextureSnapshot } from './Texture.js';
import { assertVisualMutable, invalidDisplayValue, recordVisualChange, visualOf, VISUAL_APPEARANCE } from './displayVisualState.js';
import { parentOf } from './displayTreeState.js';
import { engineOf } from './engineAffinity.js';
import { EgretError } from './EgretError.js';
const ports = new WeakMap();
export function shaderPortOf(owner) {
    return ports.get(owner);
}
/**
 * The image of a texture, or of a lease of one, that a shader reads beside the picture it draws: undefined for a
 * value that is no texture and for a part of an atlas, which a shader cannot tell from its neighbours.
 */
export function readShaderPicture2D(value) {
    const texture = isAssetLease(value) ? readAssetLeaseValue(value) : value;
    if (!isTexture(texture))
        return undefined;
    const { image, sourceRect: r, viewRegion } = readTextureSnapshot(texture);
    return viewRegion === null && r.x === 0 && r.y === 0 && r.width === image.width && r.height === image.height
        ? image
        : undefined;
}
/** Enrols a material or a filter that `@egret/engine/shader2d` made. */
export function registerShaderPort2D(owner, port) {
    ports.set(owner, port);
}
const NONE = Object.freeze({ material: null, filters: null, values: undefined });
/** At most this many filters run on one object. */
const FILTERS = 4;
export function readShading(node) {
    return visualOf(node).shading ?? NONE;
}
function write(node, next) {
    visualOf(node).shading =
        next.material === null && next.filters === null && next.values === undefined ? undefined : next;
    recordVisualChange(node, VISUAL_APPEARANCE);
}
function admit(node, owner) {
    const engine = engineOf(owner), own = engineOf(node);
    if (engine !== undefined && own !== undefined && engine !== own)
        throw new EgretError('ENGINE_MISMATCH');
}
export function writeShaderMaterial(node, value) {
    assertVisualMutable(node);
    if (value !== null) {
        if (typeof value !== 'object' || shaderPortOf(value)?.kind !== 'material')
            throw invalidDisplayValue('material', value);
        admit(node, value);
    }
    const state = readShading(node);
    if (state.material !== value)
        write(node, { ...state, material: value });
}
export function writeShaderFilters(node, value) {
    assertVisualMutable(node);
    let next = null;
    if (value !== null && value !== undefined) {
        if (!Array.isArray(value) || value.length > FILTERS)
            throw invalidDisplayValue('filters', value);
        next = [];
        for (let i = 0; i < value.length; i++) {
            const filter = value[i];
            if (typeof filter !== 'object' || filter === null || shaderPortOf(filter)?.kind !== 'filter')
                throw invalidDisplayValue('filters', filter);
            admit(node, filter);
            next.push(filter);
        }
    }
    assertVisualMutable(node);
    const state = readShading(node), filters = next === null || next.length === 0 ? null : Object.freeze(next);
    if (state.filters !== filters)
        write(node, { ...state, filters });
}
/** The material a node draws with: its own, or that of the nearest node above it that has one. */
function materialAbove(node) {
    for (let at = node; at !== undefined; at = parentOf(at)) {
        const material = readShading(at).material;
        if (material !== null)
            return material;
    }
    return null;
}
const plain = (value) => {
    const number = (one) => typeof one === 'number' && Number.isFinite(Math.fround(one));
    return number(value) || (Array.isArray(value) && value.length >= 2 && value.length <= 4 && value.every(number));
};
export function writeShaderParameter(node, name, value) {
    assertVisualMutable(node);
    if (typeof name !== 'string')
        throw new EgretError('SHADER2D_PARAMETER_INVALID');
    const state = readShading(node);
    if (value === undefined) {
        if (state.values?.has(name) !== true)
            return;
        const values = new Map(state.values);
        values.delete(name);
        write(node, { ...state, values: values.size === 0 ? undefined : values });
        return;
    }
    // A material met now knows its parameters. One that is set later leaves out what it does not declare.
    const material = materialAbove(node), port = material === null ? undefined : shaderPortOf(material);
    if (port !== undefined)
        port.check(name, value);
    if (!plain(value))
        throw new EgretError('SHADER2D_PARAMETER_INVALID', {
            cause: new TypeError(`${name}: must be a finite number or a list of 2 to 4 finite numbers`)
        });
    const kept = state.values?.get(name);
    if (typeof value === 'number'
        ? Object.is(kept, value)
        : Array.isArray(kept) && kept.length === value.length && kept.every((one, i) => Object.is(one, value[i])))
        return;
    const copy = typeof value === 'number' ? value : Object.freeze([...value]);
    if (state.values === undefined)
        write(node, { ...state, values: new Map([[name, copy]]) });
    else {
        state.values.set(name, copy);
        recordVisualChange(node, VISUAL_APPEARANCE);
    }
}
