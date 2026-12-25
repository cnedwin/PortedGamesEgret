// SPDX-License-Identifier: Apache-2.0
// Materials and filters: a shader with the values and the pictures of one use. The capture reads them through a port.
import { EgretError, readShaderPicture2D, recordShaderChange, registerShaderPort2D } from '@egret/runtime';
import { isImageData2D } from '@egret/contracts';
import { requireShaderParameter2D, declaredShaderLayout2D } from '../../rendering/shader2d/shaderDescription2D.js';
import { acceptsShaderValue2D, writeShaderParameter2D } from '../../rendering/shader2d/shaderParameters2D.js';
import { admitted, insideOf, refuseInput } from './shader2D.js';
function padding(value) {
    if (typeof value !== 'number' || !(value >= 0 && value <= 256))
        return refuseInput('padding', 'must be 0 to 256');
    return value;
}
/** Checks a picture now and gives what reads it for every frame: a lease may be released, a texture disposed. */
function pictureOf(field, value, data) {
    if (isImageData2D(value))
        return () => value;
    const image = readShaderPicture2D(value) ??
        refuseInput(field, 'must be a texture, a lease of one, or image data: a whole picture, not a part of an atlas');
    if (data && !isImageData2D(image))
        refuseInput(field, 'must be plain pixels for a texture of kind data, not compressed');
    return () => readShaderPicture2D(value);
}
/** A row of the values of a material, written anew when a value or the layout changed. */
class Values {
    description;
    #values = new Map();
    #row;
    #layout;
    #declared;
    uniforms;
    constructor(description) {
        this.description = description;
        this.#declared = declaredShaderLayout2D(description);
        const uniforms = {};
        for (const [name, { value }] of description.uniforms) {
            this.#values.set(name, value);
            Object.defineProperty(uniforms, name, {
                enumerable: true,
                get: () => this.#values.get(name),
                set: (value) => this.set(name, value)
            });
        }
        this.uniforms = Object.preventExtensions(uniforms);
    }
    check(name, value) {
        admitted(() => requireShaderParameter2D(this.description, this.#declared, name, value));
    }
    set(name, value) {
        this.check(name, value);
        const copy = typeof value === 'number' ? value : Object.freeze(Array.from(value));
        if (Object.is(this.#values.get(name), copy))
            return;
        this.#values.set(name, copy);
        this.#row = undefined;
        recordShaderChange(false);
    }
    write(layout, into, at) {
        if (this.#row === undefined || this.#layout !== layout) {
            const row = new Float32Array(4 * layout.slots);
            for (const [name, place] of layout.places) {
                const value = this.#values.get(name);
                if (value !== undefined)
                    writeShaderParameter2D(place, value, row, 0);
            }
            this.#row = row;
            this.#layout = layout;
        }
        into.set(this.#row, at);
    }
}
/** The part of a port that is the same for materials, filters and Egret 5 filters. */
export function portOf(source, kind) {
    return {
        kind,
        legacy: source.shape.legacy,
        program: (drawing, upright) => source.program(drawing, upright),
        get reading() {
            return source.state === 'compiling' && source.content(true) === undefined;
        },
        seen: engine => source.seen(engine),
        /** A colour function of the pixel alone, whatever picture the pixel is on. */
        get simple() {
            const inputs = source.content(true)?.inputs;
            return inputs !== undefined && !['$source', '$pixelSize', '$screen'].some(name => inputs.has(name));
        },
        writeValue(shader, name, value, into, at) {
            const place = shader.content.layout.places.get(name);
            if (place !== undefined && acceptsShaderValue2D(place.type, value))
                writeShaderParameter2D(place, value, into, at);
        }
    };
}
const sources = new WeakMap();
/** Lets `prepareShaders2D` find the programs of a material or a filter. */
export function registerSource(owner, source, drawings) {
    sources.set(owner, { source, drawings });
}
function make(scope, options, kind) {
    if (typeof options !== 'object' || options === null)
        refuseInput('options', 'must be { shader, uniforms, textures }');
    const { shader } = options, { description, source } = insideOf(shader);
    if (kind === 'filter' && description.vertex !== undefined)
        refuseInput('shader', 'moves corners, which a filter does not have: use it in a material');
    const values = new Values(description);
    for (const [name, value] of Object.entries(options.uniforms ?? {}))
        values.set(name, value);
    const given = options.textures ?? {};
    for (const name of Object.keys(given))
        if (!description.textures.has(name))
            refuseInput(`textures.${name}`, 'is not declared by the shader');
    const pictures = new Map();
    const setTexture = (name, picture) => {
        const declared = description.textures.get(name);
        if (declared === undefined)
            refuseInput(`textures.${name}`, 'is not declared by the shader');
        pictures.set(name, pictureOf(`textures.${name}`, picture, declared.kind === 'data'));
    };
    for (const name of description.textures.keys()) {
        if (!Object.hasOwn(given, name))
            refuseInput(`textures.${name}`, 'is missing');
        setTexture(name, given[name]);
    }
    let pad = padding(options.padding ?? 0), disposed = false;
    const owner = {
        shader,
        uniforms: values.uniforms,
        get ready() {
            return source.ready;
        },
        get padding() {
            return pad;
        },
        set padding(value) {
            pad = padding(value);
            recordShaderChange(false);
        },
        setTexture(name, picture) {
            setTexture(name, picture);
            recordShaderChange(false);
        },
        dispose() {
            if (disposed)
                return;
            disposed = true;
            pictures.clear();
            scope.forget(owner);
            recordShaderChange(true);
        }
    };
    if (kind === 'material')
        delete owner.padding;
    const base = portOf(source, kind);
    registerShaderPort2D(owner, {
        kind,
        legacy: false,
        get simple() {
            return base.simple;
        },
        get padding() {
            return pad;
        },
        get reading() {
            return !disposed && base.reading;
        },
        program: (drawing, upright) => (disposed ? undefined : base.program(drawing, upright)),
        seen: base.seen,
        writeValue: base.writeValue,
        writeRow: (program, into, at) => values.write(program.content.layout, into, at),
        check: (name, value) => values.check(name, value),
        images() {
            try {
                return [...description.textures.keys()].map(name => pictures.get(name)());
            }
            catch {
                return undefined;
            }
        }
    });
    registerSource(owner, source, () => (kind === 'material' ? ['direct'] : ['offscreen', 'direct'])
        .filter(drawing => kind === 'material' || drawing === 'offscreen' || base.simple)
        .map(drawing => source.program(drawing, true))
        .filter(program => program !== undefined));
    return scope.use(owner);
}
/** A shader with values and pictures for `DisplayObject.material`. It ends with the scope. */
export function createShaderMaterial2D(scope, options) {
    return make(scope, options, 'material');
}
/** A shader with values and pictures for `DisplayObject.filters`. It ends with the scope. */
export function createShaderFilter2D(scope, options) {
    return make(scope, options, 'filter');
}
/**
 * Has a Host compile the shaders of materials and filters before they are shown, as while a game loads. It settles
 * when each is compiled or refused, with a report for each in the order given. A Host without custom shaders is
 * refused with SHADER2D_UNSUPPORTED.
 */
export async function prepareShaders2D(host, uses) {
    const find = (value) => typeof value?.prepareShaders2D === 'function'
        ? value
        : undefined;
    // A game of `play` keeps the browser game with the Host in `browser`.
    const game = host, compiler = find(host) ?? find(game?.host) ?? find(game?.browser?.host);
    if (compiler === undefined)
        throw new EgretError('SHADER2D_UNSUPPORTED', {
            cause: new TypeError('host: a Host with custom shaders, or a game with one, is needed')
        });
    const known = uses.map((use, i) => sources.get(use) ?? refuseInput(`uses[${i}]`, 'must be a material or a filter'));
    await Promise.all(known.map(one => one.source.ready));
    const programs = new Map();
    for (const one of known)
        for (const program of one.drawings())
            programs.set(program.id, program);
    if (programs.size > 0)
        await compiler.prepareShaders2D([...programs.values()]);
    return Object.freeze(known.map(({ source }) => Object.freeze({
        name: source.shape.name,
        state: source.state === 'failed' ? 'failed' : 'ready',
        messages: source.messages
    })));
}
