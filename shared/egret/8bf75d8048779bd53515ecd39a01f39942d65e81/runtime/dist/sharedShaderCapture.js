import { shaderPortOf } from './displayShader.js';
import { EgretError } from './EgretError.js';
const USES = 1024;
const NO_VALUES = Object.freeze([]);
// The inverse of a matrix, by the matrix: a node at rest keeps its matrix, and so the inverse and the call with it.
const inverses = new WeakMap();
function inverseOf(m) {
    let value = inverses.get(m);
    if (value === undefined) {
        const det = m.a * m.d - m.b * m.c, a = m.d / det, b = -m.b / det, c = -m.c / det, d = m.a / det, tx = -a * m.tx - c * m.ty, ty = -b * m.tx - d * m.ty;
        // A node pressed flat covers nothing, whatever it is drawn with.
        value = [a, b, c, d, tx, ty].every(Number.isFinite) ? Object.freeze({ a, b, c, d, tx, ty }) : null;
        inverses.set(m, value);
    }
    return value;
}
export class ShaderCapture {
    engine;
    pageOf;
    charge;
    snapshot;
    shaders = [];
    uses = [];
    #indexes = new Map();
    #uses = new Map();
    /** By program: where its last row begins, to give the same values the same row. */
    #last = [];
    #rows = new Float32Array(256);
    #used = 0;
    #polled = [];
    /** Something was captured without its shader, whose source is still being read. */
    reading = false;
    constructor(engine, pageOf, charge, snapshot = false) {
        this.engine = engine;
        this.pageOf = pageOf;
        this.charge = charge;
        this.snapshot = snapshot;
    }
    #use(port, shader) {
        const images = port.images();
        if (images === undefined) {
            if (this.snapshot)
                throw new EgretError('RENDER_TARGET_DEPENDENCY');
            return undefined;
        }
        let shaderIndex = this.#indexes.get(shader.id);
        if (shaderIndex === undefined) {
            this.charge(256);
            shaderIndex = this.shaders.push(shader) - 1;
            this.#indexes.set(shader.id, shaderIndex);
        }
        const pages = images.map((image, i) => this.pageOf(image, shader.textures[i].kind === 'data')), key = shaderIndex + ':' + pages.join();
        let use = this.#uses.get(key);
        if (use === undefined) {
            if (this.uses.length >= USES)
                throw new EgretError('FRAME_SHADER_BUDGET');
            this.charge(64 + 8 * pages.length);
            use = this.uses.push(Object.freeze({ shaderIndex, pages: Object.freeze(pages) })) - 1;
            this.#uses.set(key, use);
        }
        return use;
    }
    #row(port, shader, values) {
        const length = 4 * shader.rowVectors;
        if (length === 0)
            return 0;
        const at = this.#used;
        if (at + length > this.#rows.length) {
            const grown = new Float32Array(2 * this.#rows.length);
            grown.set(this.#rows);
            this.#rows = grown;
        }
        const rows = this.#rows;
        port.writeRow(shader, rows, at);
        for (const map of values)
            for (const [name, value] of map)
                port.writeValue(shader, name, value, rows, at);
        const index = this.#indexes.get(shader.id), last = this.#last[index];
        if (last !== undefined) {
            let same = true;
            for (let i = 0; same && i < length; i++)
                same = Object.is(rows[last + i], rows[at + i]);
            if (same)
                return last / 4;
        }
        this.charge(4 * length);
        this.#last[index] = at;
        this.#used = at + length;
        return at / 4;
    }
    /** `before` is the call the node had in the last frame, given again while it says the same. */
    #shade(port, shader, use, local, values, before) {
        const row = this.#row(port, shader, values);
        const call = before !== undefined && before.use === use && before.row === row && before.local === local
            ? before
            : Object.freeze({ use, row, ...(local === undefined ? {} : { local }) });
        return { port, shader, use, local, values, call };
    }
    /** What a node with something of its own is drawn with, under what the node above it is drawn with. */
    node(shading, above, matrix, before) {
        const values = shading.values;
        if (shading.material !== null)
            return this.direct(shaderPortOf(shading.material), matrix, values === undefined ? NO_VALUES : [values], before);
        if (above === undefined || values === undefined)
            return above;
        return this.#shade(above.port, above.shader, above.use, above.local, [...above.values, values], before);
    }
    direct(port, matrix, values, before) {
        port.seen(this.engine);
        const shader = port.program('direct', true);
        if (shader === undefined) {
            this.reading ||= this.snapshot || port.reading;
            return undefined;
        }
        const local = shader.usesLocal || shader.vertex ? inverseOf(matrix) : undefined;
        if (local === null)
            return undefined;
        const use = this.#use(port, shader);
        if (use === undefined)
            return undefined;
        this.#poll(port);
        return this.#shade(port, shader, use, local, values, before);
    }
    /** The filters of a group that can run now, or undefined when none can. */
    filters(filters, matrix, upright) {
        const result = [];
        for (const filter of filters) {
            const port = shaderPortOf(filter);
            port.seen(this.engine);
            const shader = port.program('offscreen', upright), local = shader?.usesLocal === true ? inverseOf(matrix) : undefined;
            if (shader === undefined)
                this.reading ||= this.snapshot || port.reading;
            if (shader === undefined || local === null)
                continue;
            const use = this.#use(port, shader);
            if (use === undefined)
                continue;
            this.#poll(port);
            const row = this.#row(port, shader, NO_VALUES);
            result.push(Object.freeze({ use, row, padding: port.padding, ...(local === undefined ? {} : { local }) }));
        }
        return result.length === 0 ? undefined : Object.freeze(result);
    }
    #poll(port) {
        if (port.changed !== undefined && !this.#polled.includes(port))
            this.#polled.push(port);
    }
    rows() {
        return this.#rows.slice(0, this.#used);
    }
    /** What makes the frame look different later though nothing is written to its nodes, or undefined for a still one. */
    moving() {
        const timed = this.shaders.some(shader => shader.usesTime), polled = this.#polled;
        if (!timed && polled.length === 0)
            return undefined;
        return { timed, changed: () => polled.some(port => port.changed()) };
    }
}
