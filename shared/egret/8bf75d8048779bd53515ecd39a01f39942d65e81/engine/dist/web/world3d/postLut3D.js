// SPDX-License-Identifier: Apache-2.0
// Color tables: the last look of the picture, worked out in a grading program and saved as a .cube file, or written
// as a function. A table is looked up with the finished color, tone mapped and encoded for the screen, and two of
// them can be faded into each other. The file format is Adobe's Cube LUT Specification 1.0 (2013).
import { Resource3D, World3DError, requireFinite3D } from '../../rendering/world3d/core3D.js';
import { offerPostEffect3D } from './postEffects3D.js';
/** The least and most steps along an edge of a table; most grading programs write 17, 33 or 65. */
export const COLOR_LUT_LIMITS_3D = Object.freeze({ minSize: 2, maxSize: 65 });
function checkSize(size) {
    if (typeof size !== 'number' || !Number.isSafeInteger(size) || size < COLOR_LUT_LIMITS_3D.minSize)
        throw new World3DError('WORLD3D_INPUT_INVALID', 'color table size is a whole number from 2 to 65');
    if (size > COLOR_LUT_LIMITS_3D.maxSize)
        throw new World3DError('WORLD3D_BUDGET', `color table size ${size}: at most 65 steps along an edge`);
    return size;
}
function checkDomain(value, fallback, field) {
    const out = new Float32Array(3).fill(fallback);
    if (value === undefined)
        return out;
    if (value.length !== 3)
        throw new World3DError('WORLD3D_INPUT_INVALID', field + ' has three numbers');
    for (let c = 0; c < 3; c++)
        out[c] = requireFinite3D(value[c], field);
    return out;
}
/** A color for every color. Colors in between are read as a straight mix of the steps around them. */
export class ColorLut3D extends Resource3D {
    size;
    data;
    domainMin;
    domainMax;
    constructor(options) {
        super();
        // Here and not in ColorGrade3D, which cannot be without a table: a bare table in `postProcess.lut` is then told apart.
        offerPostEffect3D('lut', makeColorGrade3D);
        const size = (this.size = checkSize(options?.size)), count = size * size * size * 3;
        if (options.data?.length !== count)
            throw new World3DError('WORLD3D_INPUT_INVALID', `color table data has ${options.data?.length ?? 'no'} numbers; size ${size} needs ${count}`);
        this.domainMin = checkDomain(options.domainMin, 0, 'domainMin');
        this.domainMax = checkDomain(options.domainMax, 1, 'domainMax');
        for (let c = 0; c < 3; c++)
            if (!(this.domainMax[c] > this.domainMin[c]))
                throw new World3DError('WORLD3D_INPUT_INVALID', 'color table domainMax is more than domainMin');
        this.data = Float32Array.from(options.data);
        for (let i = 0; i < count; i++)
            // The table is stored in half floats, which end at 65504.
            if (!(Math.abs(this.data[i]) <= 65504))
                throw new World3DError('WORLD3D_INPUT_INVALID', `color table number ${i} is not finite or too large`);
        this.name = options.name ?? '';
    }
    /** Writes the color this table gives `r`, `g`, `b` to `out`, as the picture is graded. */
    sample(out, r, g, b) {
        const n = this.size, at = (value, c) => Math.min(Math.max((value - this.domainMin[c]) / (this.domainMax[c] - this.domainMin[c]), 0), 1) * (n - 1);
        const x = at(r, 0), y = at(g, 1), z = at(b, 2);
        const x0 = Math.min(Math.floor(x), n - 2), y0 = Math.min(Math.floor(y), n - 2), z0 = Math.min(Math.floor(z), n - 2);
        for (let c = 0; c < 3; c++) {
            let sum = 0;
            for (let corner = 0; corner < 8; corner++) {
                const i = corner & 1, j = (corner >> 1) & 1, k = corner >> 2;
                sum +=
                    this.data[((z0 + k) * n * n + (y0 + j) * n + x0 + i) * 3 + c] *
                        (i ? x - x0 : 1 - x + x0) *
                        (j ? y - y0 : 1 - y + y0) *
                        (k ? z - z0 : 1 - z + z0);
            }
            out[c] = sum;
        }
    }
}
/** Makes a color table of its numbers. */
export function createColorLut3D(options) {
    return new ColorLut3D(options);
}
/**
 * Makes a color table of a function: `grade` is given each color as the screen holds it, 0 to 1, and writes the one
 * to show in its place to `out`.
 */
export function bakeColorLut3D(grade, options = {}) {
    if (typeof grade !== 'function')
        throw new World3DError('WORLD3D_INPUT_INVALID', 'grade is a function');
    const size = checkSize(options.size ?? 32), data = new Float32Array(size * size * size * 3), last = size - 1, out = [0, 0, 0];
    let at = 0;
    for (let b = 0; b < size; b++)
        for (let g = 0; g < size; g++)
            for (let r = 0; r < size; r++) {
                out[0] = r / last;
                out[1] = g / last;
                out[2] = b / last;
                grade(out, r / last, g / last, b / last);
                data[at++] = out[0];
                data[at++] = out[1];
                data[at++] = out[2];
            }
    return new ColorLut3D({ size, data, name: options.name ?? '' });
}
const cubeFault = (line, text) => new World3DError('WORLD3D_INPUT_INVALID', `.cube file, line ${line}: ${text}`);
/** Reads the text of a .cube file with a 3D table. A file of 1D curves is refused: bake it into a 3D table first. */
export function parseCubeLut3D(text, options = {}) {
    if (typeof text !== 'string')
        throw new World3DError('WORLD3D_INPUT_INVALID', '.cube file is text');
    let size = 0, data, count = 0, title = '';
    let domainMin = [0, 0, 0], domainMax = [1, 1, 1];
    // Lines are cut one by one: a table of 65 steps has 274,625 of them. trim() also takes a byte order mark off.
    for (let start = 0, number = 1; start < text.length; number++) {
        let end = text.indexOf('\n', start);
        if (end < 0)
            end = text.length;
        const line = text.slice(start, end).trim();
        start = end + 1;
        if (line === '' || line[0] === '#')
            continue;
        const parts = line.split(/\s+/), word = parts[0];
        if (/^[-+.\d]/.test(word)) {
            if (!data)
                throw cubeFault(number, 'a color comes before LUT_3D_SIZE');
            if (parts.length !== 3)
                throw cubeFault(number, `a color has three numbers, not ${parts.length}`);
            if (count === data.length)
                throw cubeFault(number, `more colors than the ${data.length / 3} of size ${size}`);
            for (const part of parts) {
                const value = Number(part);
                if (!Number.isFinite(value))
                    throw cubeFault(number, `"${part.slice(0, 40)}" is not a number`);
                data[count++] = value;
            }
            continue;
        }
        const values = parts.slice(1).map(Number);
        const three = () => {
            if (values.length !== 3 || !values.every(Number.isFinite))
                throw cubeFault(number, `${word} has three numbers`);
            return values;
        };
        if (word === 'TITLE')
            title = line.slice(5).trim().replace(/^"|"$/g, '');
        else if (word === 'LUT_3D_SIZE') {
            if (data)
                throw cubeFault(number, 'LUT_3D_SIZE is given twice');
            if (values.length !== 1)
                throw cubeFault(number, 'LUT_3D_SIZE has one number');
            size = checkSize(values[0]);
            data = new Float32Array(size * size * size * 3);
        }
        else if (word === 'LUT_1D_SIZE')
            throw cubeFault(number, 'LUT_1D_SIZE: this is a table of 1D curves; export a 3D table instead');
        else if (word === 'DOMAIN_MIN')
            domainMin = three();
        else if (word === 'DOMAIN_MAX')
            domainMax = three();
        else if (word === 'LUT_3D_INPUT_RANGE') {
            if (values.length !== 2 || !values.every(Number.isFinite))
                throw cubeFault(number, `${word} has two numbers`);
            domainMin = [values[0], values[0], values[0]];
            domainMax = [values[1], values[1], values[1]];
        }
        else
            throw cubeFault(number, `"${word.slice(0, 40)}" is not understood`);
    }
    if (!data)
        throw new World3DError('WORLD3D_INPUT_INVALID', '.cube file has no LUT_3D_SIZE');
    if (count !== data.length)
        throw new World3DError('WORLD3D_INPUT_INVALID', `.cube file ends after ${count / 3} of the ${data.length / 3} colors of size ${size}`);
    return new ColorLut3D({ size, data, domainMin, domainMax, name: options.name ?? title });
}
function mixture(value, field) {
    if (requireFinite3D(value, field) < 0 || value > 1)
        throw new World3DError('WORLD3D_INPUT_INVALID', field + ' is between 0 and 1');
    return value;
}
function table(value, field) {
    if (!(value instanceof ColorLut3D))
        throw new World3DError('WORLD3D_INPUT_INVALID', field + ' is a ColorLut3D');
    if (value.isDisposed)
        throw new World3DError('WORLD3D_DISPOSED', field);
    return value;
}
/** Which color table the picture goes through, for `renderer.postProcess.lut`. It may change at any time. */
export class ColorGrade3D {
    enabled = true;
    #lut;
    #next;
    #blend = 0;
    #intensity = 1;
    constructor(options) {
        this.#lut = table(options?.lut, 'grade.lut');
        this.next = options.next;
        if (options.blend !== undefined)
            this.blend = options.blend;
        if (options.intensity !== undefined)
            this.intensity = options.intensity;
    }
    get lut() {
        return this.#lut;
    }
    set lut(value) {
        this.#lut = table(value, 'grade.lut');
    }
    get next() {
        return this.#next;
    }
    set next(value) {
        this.#next = value === undefined ? undefined : table(value, 'grade.next');
    }
    get blend() {
        return this.#blend;
    }
    set blend(value) {
        this.#blend = mixture(value, 'grade.blend');
    }
    get intensity() {
        return this.#intensity;
    }
    set intensity(value) {
        this.#intensity = mixture(value, 'grade.intensity');
    }
}
/** Makes the choice of color tables of a picture. */
export function createColorGrade3D(options) {
    return new ColorGrade3D(options);
}
/**
 * For a shader that ends the picture: declares `lutParams`, the two tables and their sampler at `binding` and the
 * three after it. `gradeOf(c)` takes a color as the screen holds it, sRGB encoded and 0 to 1.
 */
export function lutWgsl3D(binding) {
    return /* wgsl */ `
@group(0) @binding(${binding}) var<uniform> lutParams: array<vec4f, 4>;
@group(0) @binding(${binding + 1}) var lutTexture: texture_3d<f32>;
@group(0) @binding(${binding + 2}) var lutNextTexture: texture_3d<f32>;
@group(0) @binding(${binding + 3}) var lutSampler: sampler;
fn gradeOf(c: vec3f) -> vec3f {
    var graded = textureSampleLevel(lutTexture, lutSampler, c * lutParams[0].xyz + lutParams[1].xyz, 0.0).rgb;
    if (lutParams[0].w > 0.0) {
        graded = mix(graded, textureSampleLevel(lutNextTexture, lutSampler, c * lutParams[2].xyz + lutParams[3].xyz, 0.0).rgb, lutParams[0].w);
    }
    return mix(c, graded, lutParams[1].w);
}
`;
}
/** The same for the other backend, as uniforms `lutParams`, `lutTexture` and `lutNextTexture`. */
export const LUT_GLSL_3D = /* glsl */ `
uniform vec4 lutParams[4];
uniform highp sampler3D lutTexture;
uniform highp sampler3D lutNextTexture;
vec3 gradeOf(vec3 c) {
    vec3 graded = textureLod(lutTexture, c * lutParams[0].xyz + lutParams[1].xyz, 0.0).rgb;
    if (lutParams[0].w > 0.0) graded = mix(graded, textureLod(lutNextTexture, c * lutParams[2].xyz + lutParams[3].xyz, 0.0).rgb, lutParams[0].w);
    return mix(c, graded, lutParams[1].w);
}
`;
export const LUT_PARAMS_FLOATS_3D = 16;
function writeTable(out, at, lut) {
    const n = lut.size;
    for (let c = 0; c < 3; c++) {
        // The first and the last step sit in the middle of their texels.
        const scale = (n - 1) / n / (lut.domainMax[c] - lut.domainMin[c]);
        out[at + c] = scale;
        out[at + 4 + c] = 0.5 / n - lut.domainMin[c] * scale;
    }
}
export function writeLutParams3D(out, grade, next) {
    writeTable(out, 0, grade.lut);
    writeTable(out, 8, next ?? grade.lut);
    out[3] = next ? grade.blend : 0;
    out[7] = grade.intensity;
    out[11] = out[15] = 0;
}
const float = new Float32Array(1), bits = new Uint32Array(float.buffer);
/** The half float nearest to a number, which is what a table's texture holds. */
export function halfFloat3D(value) {
    float[0] = value;
    const x = bits[0], sign = (x >>> 16) & 0x8000, size = Math.abs(float[0]);
    if (size >= 65520)
        return sign | 0x7c00;
    // Below 2^-14 halves are evenly spaced; Math.round of the count of those steps carries into the next exponent.
    if (size < 6.103515625e-5)
        return sign | Math.round(size * 16777216);
    return sign | (((x & 0x7fffffff) - 0x38000000 + 0x0fff + ((x >>> 13) & 1)) >>> 13);
}
/** The texels of a table: rgba half floats. */
export function lutTexels3D(lut) {
    const count = lut.size ** 3, out = new Uint16Array(count * 4);
    for (let i = 0; i < count; i++) {
        for (let c = 0; c < 3; c++)
            out[i * 4 + c] = halfFloat3D(lut.data[i * 3 + c]);
        out[i * 4 + 3] = 0x3c00;
    }
    return out;
}
/** The settings a frame has, or undefined without a color table. */
function asked(value) {
    if (value === undefined || value === null)
        return undefined;
    if (!(value instanceof ColorGrade3D))
        throw new World3DError('WORLD3D_INPUT_INVALID', value instanceof ColorLut3D
            ? 'postProcess.lut takes createColorGrade3D({ lut }), not the table itself'
            : 'postProcess.lut must come from createColorGrade3D, or be undefined');
    return value.enabled ? value : undefined;
}
/** Tables that stay on the device beside those in use, for a game that goes back and forth between a few. */
const KEPT_TABLES = 6;
/** The tables a device holds: one texture for each, filled again when the table has changed. */
class LutTextures3D {
    make;
    fill;
    free;
    #kept = new Map();
    constructor(make, fill, free) {
        this.make = make;
        this.fill = fill;
        this.free = free;
    }
    /** `other` is in use as well and stays. */
    get(lut, other) {
        let entry = this.#kept.get(lut);
        if (entry?.version === lut.version)
            return entry.texture;
        if (!entry) {
            if (this.#kept.size >= KEPT_TABLES)
                for (const old of this.#kept.keys())
                    if (old !== other) {
                        this.drop(old);
                        break;
                    }
            const texture = this.make(lut.size);
            this.#kept.set(lut, (entry = { texture, unsubscribe: lut.onDispose(() => this.drop(lut)), version: 0 }));
        }
        this.fill(entry.texture, lut.size, lutTexels3D(lut));
        entry.version = lut.version;
        return entry.texture;
    }
    drop(lut) {
        const entry = this.#kept.get(lut);
        if (!entry)
            return;
        entry.unsubscribe();
        this.#kept.delete(lut);
        this.free(entry.texture);
    }
    /** The device is gone and the textures with it. */
    forget() {
        for (const { unsubscribe } of this.#kept.values())
            unsubscribe();
        this.#kept.clear();
    }
    dispose() {
        for (const lut of [...this.#kept.keys()])
            this.drop(lut);
    }
}
/** What WebGL2 does for it. */
class LutWebGL23D {
    glsl = LUT_GLSL_3D;
    floats = false;
    #params = new Float32Array(LUT_PARAMS_FLOATS_3D);
    #gl;
    #table = null;
    #next = null;
    #tables = new LutTextures3D(size => {
        const gl = this.#gl, texture = gl.createTexture();
        if (!texture)
            throw new World3DError('WORLD3D_CONTEXT_LOST', 'color table');
        gl.activeTexture(gl.TEXTURE8);
        gl.bindTexture(gl.TEXTURE_3D, texture);
        gl.texStorage3D(gl.TEXTURE_3D, 1, gl.RGBA16F, size, size, size);
        for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R])
            gl.texParameteri(gl.TEXTURE_3D, side, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        return texture;
    }, (texture, size, texels) => {
        const gl = this.#gl;
        gl.activeTexture(gl.TEXTURE8);
        gl.bindTexture(gl.TEXTURE_3D, texture);
        // Neither is allowed for a 3D texture, and the last upload may have left them on.
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, 0, size, size, size, gl.RGBA, gl.HALF_FLOAT, texels);
    }, texture => this.#gl.deleteTexture(texture));
    record(c) {
        const grade = asked(c.settings.lut);
        if (!grade || grade.lut.isDisposed)
            return false;
        this.#gl = c.gl;
        const next = grade.next && !grade.next.isDisposed ? grade.next : undefined;
        writeLutParams3D(this.#params, grade, next);
        this.#table = this.#tables.get(grade.lut, next);
        this.#next = next ? this.#tables.get(next, grade.lut) : this.#table;
        return true;
    }
    bind(gl, { uniforms }) {
        gl.activeTexture(gl.TEXTURE8);
        gl.bindTexture(gl.TEXTURE_3D, this.#table);
        gl.activeTexture(gl.TEXTURE9);
        gl.bindTexture(gl.TEXTURE_3D, this.#next);
        if (uniforms['lutTexture'])
            gl.uniform1i(uniforms['lutTexture'], 8);
        if (uniforms['lutNextTexture'])
            gl.uniform1i(uniforms['lutNextTexture'], 9);
        if (uniforms['lutParams'])
            gl.uniform4fv(uniforms['lutParams'], this.#params);
    }
    forget() {
        this.#tables.forget();
        this.#table = this.#next = null;
    }
    dispose() {
        this.#tables.dispose();
        this.#table = this.#next = null;
    }
}
const TEXTURE_BINDING_COPY_DST = 0x06;
/** Color tables as a part of the pass that ends the chain. */
export function makeColorGrade3D() {
    const params = new Float32Array(LUT_PARAMS_FLOATS_3D), composed = [], webgl2 = new LutWebGL23D();
    let device, memory;
    const tables = new LutTextures3D(size => {
        const texture = memory.texture(device, 'post', {
            size: [size, size, size],
            dimension: '3d',
            format: 'rgba16float',
            usage: TEXTURE_BINDING_COPY_DST
        });
        return { texture, view: texture.createView() };
    }, ({ texture }, size, texels) => device.queue.writeTexture({ texture }, texels, { bytesPerRow: size * 8, rowsPerImage: size }, [size, size, size]), ({ texture }) => memory.destroy(texture));
    return {
        key: 'lut',
        stage: 'composite',
        order: 0,
        active: settings => asked(settings.lut) !== undefined,
        needs: () => 0,
        composite: {
            key: 'lut',
            place: 'grade',
            bindings: [
                { buffer: {} },
                { texture: { viewDimension: '3d' } },
                { texture: { viewDimension: '3d' } },
                { sampler: {} }
            ],
            wgsl: lutWgsl3D,
            webgl2
        },
        record(c) {
            const grade = asked(c.settings.lut);
            // Without its table the picture goes ungraded: a game may dispose one while it loads the next place.
            if (!grade || grade.lut.isDisposed)
                return;
            ({ device, memory } = c);
            const next = grade.next && !grade.next.isDisposed ? grade.next : undefined;
            writeLutParams3D(params, grade, next);
            composed[0] = c.uniform('params', params);
            composed[1] = tables.get(grade.lut, next).view;
            composed[2] = next ? tables.get(next, grade.lut).view : composed[1];
            composed[3] = c.linear;
            c.compose(composed);
        },
        forgetDevice() {
            tables.forget();
            webgl2.forget();
            composed.length = 0;
        },
        dispose() {
            tables.dispose();
            webgl2.dispose();
            composed.length = 0;
        }
    };
}
