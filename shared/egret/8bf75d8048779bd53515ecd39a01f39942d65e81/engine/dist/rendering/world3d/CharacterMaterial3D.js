// SPDX-License-Identifier: Apache-2.0
// Materials for people: skin, hair, eyes and silk. Each is a standard material with a shading of its own on WebGPU and
// a style from 0, lit as in life, to 1, painted. WebGL2 draws the standard material beneath, set up to come close.
import { World3DError } from './core3D.js';
import { Material3D, setColor3D } from './Material3D.js';
import { createMaterialExtension3D } from './MaterialExtension3D.js';
import { Texture3D } from './Texture3D.js';
import { CHARACTER_HEAD_AT_3D, CHARACTER_PARAMETERS_3D, CHARACTER_TEXTURES_3D, characterProgram3D } from './characterShader3D.js';
const invalid = (what) => new World3DError('WORLD3D_INPUT_INVALID', what);
const rgb = new Float32Array(3);
/** One of a kind's own maps, checked here because the renderer would draw a wrong one as white. */
function mapOf(kind, name, value) {
    if (value === undefined || value instanceof Texture3D)
        return value;
    throw invalid(kind + ' material ' + name + ' must be a Texture3D or undefined');
}
/**
 * A material of `createSkinMaterial3D`, `createHairMaterial3D`, `createEyeMaterial3D` or `createSilkMaterial3D`. The
 * fields of a standard material work as ever; `get`, `set` and `setMap` reach the parameters and maps of its kind.
 */
export class CharacterMaterial3D extends Material3D {
    kind;
    /** The maps of its kind, by name. `setMap` changes them. */
    maps;
    #own;
    constructor(kind, options = {}) {
        super('standard', options);
        this.kind = kind;
        this.metallic = options.metallic ?? 0;
        this.roughness = options.roughness ?? 0.5;
        this.metallicRoughnessMap = options.metallicRoughnessMap;
        this.environmentIntensity = options.environmentIntensity ?? 1;
        const all = CHARACTER_PARAMETERS_3D[kind], given = options, maps = CHARACTER_TEXTURES_3D[kind], textures = {};
        for (const name of maps) {
            const map = mapOf(kind, name, given[name]);
            if (map)
                textures[name] = map;
        }
        this.#own = {
            ...createMaterialExtension3D(characterProgram3D(kind, Object.keys(textures))),
            textures
        };
        this.maps = textures;
        this.extension = this.#own;
        for (const [name, parameter] of Object.entries(all)) {
            const value = given[name] ?? parameter.value;
            this.#write(name, typeof value === 'boolean' ? Number(value) : value);
        }
    }
    /**
     * Whether the shading of its kind is drawn. false draws the standard material beneath, as WebGL2 does; what was set
     * is kept. Both can be made ready by `preparePipelines`, called once with each.
     * `renderer.info.features` tells what was drawn: characterSkin, characterHair, characterEye or characterSilk is
     * `active` or, on WebGL2, `unavailable`.
     */
    get enabled() {
        return this.extension !== undefined;
    }
    set enabled(value) {
        if (value === this.enabled)
            return;
        this.extension = value ? this.#own : undefined;
        this.touch();
    }
    /** From 0, lit as in life, to 1, painted. */
    get stylization() {
        return this.#own.uniforms[CHARACTER_PARAMETERS_3D[this.kind].stylization.at];
    }
    set stylization(value) {
        this.#write('stylization', value);
    }
    #write(name, value) {
        const parameter = CHARACTER_PARAMETERS_3D[this.kind][name];
        if (!parameter)
            throw invalid(this.kind +
                ' material has no "' +
                name +
                '"; it has ' +
                Object.keys(CHARACTER_PARAMETERS_3D[this.kind]).join(', '));
        const uniforms = this.#own.uniforms, { at, min, max } = parameter;
        if (typeof parameter.value === 'number') {
            if (typeof value !== 'number' || !(value >= min && value <= max))
                throw invalid(this.kind + ' material ' + name + ' goes from ' + min + ' to ' + max + ', not ' + String(value));
            uniforms[at] = value;
            // The standard material beneath has a sheen as well, and follows this one.
            if (this.kind === 'silk' && (name === 'sheen' || name === 'sheenRoughness'))
                this[name] = value;
            return;
        }
        // The bits of a number that is no hex colour would make some other colour, black for NaN.
        if (typeof value === 'number' && !(Number.isInteger(value) && value >= 0 && value <= 0xffffff))
            throw invalid(this.kind + ' material ' + name + ' goes from 0x000000 to 0xffffff, not ' + String(value));
        setColor3D(rgb, value);
        for (let i = 0; i < 3; i++)
            if (!(rgb[i] >= min && rgb[i] <= max))
                throw invalid(this.kind + ' material ' + name + ' takes components from ' + min + ' to ' + max);
        uniforms.set(rgb, at);
        if (this.kind === 'silk' && name === 'sheenColor')
            this.sheenColor.set(rgb);
    }
    set(name, value) {
        this.#write(String(name), value);
        return this;
    }
    get(name, out) {
        const parameter = CHARACTER_PARAMETERS_3D[this.kind][String(name)];
        if (!parameter)
            throw invalid(this.kind + ' material has no "' + String(name) + '"');
        const uniforms = this.#own.uniforms;
        if (typeof parameter.value === 'number')
            return uniforms[parameter.at];
        const color = out ?? new Float32Array(3);
        for (let i = 0; i < 3; i++)
            color[i] = uniforms[parameter.at + i];
        return color;
    }
    /** Gives, swaps or takes away one of the kind's own maps. Adding or removing one changes the shader. */
    setMap(name, texture) {
        if (!CHARACTER_TEXTURES_3D[this.kind].includes(name))
            throw invalid(this.kind + ' material has no map "' + String(name) + '"');
        const { program, uniforms, textures } = this.#own;
        textures[name] = mapOf(this.kind, name, texture);
        const now = characterProgram3D(this.kind, Object.keys(textures).filter(key => textures[key] !== undefined));
        if (now === program)
            return this;
        const { enabled } = this;
        this.#own = { program: now, uniforms, textures };
        if (enabled)
            this.extension = this.#own;
        this.touch();
        return this;
    }
    clone() {
        const copy = new CharacterMaterial3D(this.kind), plain = super.clone(), { program, uniforms } = this.#own;
        for (const key of Object.keys(plain)) {
            const value = plain[key];
            // Its own number, shading and maps it has from the constructor.
            if (['id', 'shading', 'extension', 'maps'].includes(key))
                continue;
            // The constructor made the arrays of numbers; they are filled, not swapped.
            if (value instanceof Float32Array)
                copy[key].set(value);
            else
                copy[key] = value;
        }
        copy.#own = { program, uniforms: uniforms.slice(), textures: Object.assign(copy.maps, this.maps) };
        copy.extension = this.enabled ? copy.#own : undefined;
        return copy;
    }
    /** @internal Twelve floats of a CharacterHead3D. */
    setHead(place) {
        this.#own.uniforms.set(place, CHARACTER_HEAD_AT_3D);
    }
}
/** Skin that light goes into: a soft red border of the shade, and light through ears and fingers. */
export function createSkinMaterial3D(options = {}) {
    return new CharacterMaterial3D('skin', { roughness: 0.5, ...options });
}
/**
 * Hair of cards with strands on them: two highlights along the strands and light through them. Strands run along v, or
 * as `directionMap` says; give the geometry tangents, or every triangle shows in the highlights.
 */
export function createHairMaterial3D(options = {}) {
    const material = new CharacterMaterial3D('hair', {
        roughness: 0.33,
        side: 'double',
        alphaMode: 'mask',
        alphaCutoff: 0.35,
        ...options
    });
    // For WebGL2, which has the standard lobes alone.
    material.sheen = 0.06;
    material.sheenRoughness = 0.28;
    return material;
}
/** An eyeball with the iris on `map`: a cornea that bends the view, a lit bowl under it, and highlights. */
export function createEyeMaterial3D(options = {}) {
    return new CharacterMaterial3D('eye', { roughness: 0.2, ...options });
}
/** Silk: highlights drawn out across the threads, a soft sheen, and cloth of two colours. */
export function createSilkMaterial3D(options = {}) {
    return new CharacterMaterial3D('silk', { roughness: 0.42, ...options });
}
/**
 * Where a head is and faces. Skin with a `faceShadowMap` and hair with `flatten` need it. Call `update` each frame
 * after the head has moved, before the scene is drawn. A material belongs to one head: clone it for another person.
 */
export class CharacterHead3D {
    object;
    /** The middle of the head in the object's own space, as [x, y, z]. */
    center;
    forward;
    up;
    materials;
    constructor(
    /** The head's bone or mesh. */
    object, options) {
        this.object = object;
        this.materials = [...options.materials];
        if (!this.materials.every(material => material instanceof CharacterMaterial3D))
            throw invalid('character head takes materials for skin, hair, eyes and silk only');
        this.center = new Float32Array(options.center ?? [0, 0, 0]);
        this.forward = new Float32Array(options.forward ?? [0, 0, 1]);
        this.up = new Float32Array(options.up ?? [0, 1, 0]);
        for (const list of [this.center, this.forward, this.up])
            if (list.length !== 3 || !list.every(Number.isFinite))
                throw invalid('character head takes [x, y, z] of finite numbers');
        const u = this.up, f = this.forward, across = Math.hypot(u[1] * f[2] - u[2] * f[1], u[2] * f[0] - u[0] * f[2], u[0] * f[1] - u[1] * f[0]);
        if (!(across > 1e-4 * Math.hypot(...u) * Math.hypot(...f)))
            throw invalid('character head takes a forward and an up that point different ways');
        this.update();
    }
    update() {
        this.object.updateWorldMatrix();
        const m = this.object.matrixWorld, c = this.center, f = this.forward, u = this.up, p = place;
        for (let i = 0; i < 3; i++) {
            p[4 + i] = m[i] * u[0] + m[4 + i] * u[1] + m[8 + i] * u[2];
            p[8 + i] = m[i] * f[0] + m[4 + i] * f[1] + m[8 + i] * f[2];
            p[3 + i * 4] = m[i] * c[0] + m[4 + i] * c[1] + m[8 + i] * c[2] + m[12 + i];
        }
        // Up stays; forward is made level with it, and right follows from both.
        unit(4);
        const lean = p[4] * p[8] + p[5] * p[9] + p[6] * p[10];
        for (let i = 0; i < 3; i++)
            p[8 + i] = p[8 + i] - p[4 + i] * lean;
        unit(8);
        p[0] = p[5] * p[10] - p[6] * p[9];
        p[1] = p[6] * p[8] - p[4] * p[10];
        p[2] = p[4] * p[9] - p[5] * p[8];
        for (let i = 0; i < this.materials.length; i++)
            this.materials[i].setHead(p);
        return this;
    }
}
export function createCharacterHead3D(object, options) {
    return new CharacterHead3D(object, options);
}
const place = new Float32Array(12);
function unit(at) {
    const x = place[at], y = place[at + 1], z = place[at + 2], size = Math.sqrt(x * x + y * y + z * z) || 1;
    for (let i = 0; i < 3; i++)
        place[at + i] = place[at + i] / size;
}
