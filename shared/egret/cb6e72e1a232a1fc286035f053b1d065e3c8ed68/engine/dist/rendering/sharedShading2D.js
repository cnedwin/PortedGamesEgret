/** Bytes a bound window spans, and the multiple its offset is of. */
export const SHARED_SHADER_WINDOW_BYTES_2D = 16384, SHARED_SHADER_WINDOW_ALIGNMENT_2D = 256;
/** One row further is this much more in the `slot` of a vertex. */
export const SHARED_SHADER_ROW_STEP_2D = 512;
/** Where the parameters of a filter begin in its window, in vectors. */
export const SHARED_FILTER_PARAMETERS_2D = 8;
const VECTORS = SHARED_SHADER_WINDOW_BYTES_2D / 16;
/** A picture of a group reaches at most this far over the edge of the frame, in backing pixels. */
const MARGIN = 1024;
/** Draws whose corners move are cut at this distance instead of at the edge of the frame. */
const FAR = 524288;
const nothing = () => ({ left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity });
/** Adds a rectangle placed by a matrix, grown by `pad` on each side. */
function include(box, m, left, top, right, bottom, pad = 0) {
    for (let corner = 0; corner < 4; corner++) {
        const x = corner & 1 ? right : left, y = corner & 2 ? bottom : top, px = m.a * x + m.c * y + m.tx, py = m.b * x + m.d * y + m.ty;
        box.left = Math.min(box.left, px - pad);
        box.right = Math.max(box.right, px + pad);
        box.top = Math.min(box.top, py - pad);
        box.bottom = Math.max(box.bottom, py + pad);
    }
}
/** First `inner`, then `outer`. */
function times(outer, inner) {
    return {
        a: outer.a * inner.a + outer.c * inner.b,
        b: outer.b * inner.a + outer.d * inner.b,
        c: outer.a * inner.c + outer.c * inner.d,
        d: outer.b * inner.c + outer.d * inner.d,
        tx: outer.a * inner.tx + outer.c * inner.ty + outer.tx,
        ty: outer.b * inner.tx + outer.d * inner.ty + outer.ty
    };
}
function inverse(m) {
    const det = m.a * m.d - m.b * m.c, a = m.d / det, b = -m.b / det, c = -m.c / det, d = m.a / det, tx = -a * m.tx - c * m.ty, ty = -b * m.tx - d * m.ty;
    return [a, b, c, d, tx, ty].every(Number.isFinite) ? { a, b, c, d, tx, ty } : undefined;
}
const scaled = (m) => Math.max(Math.hypot(m.a, m.b), Math.hypot(m.c, m.d));
const extents = new WeakMap();
function extentOf(geometry) {
    let extent = extents.get(geometry);
    if (extent === undefined) {
        const positions = geometry.positions, box = nothing();
        for (let i = 0; i + 1 < positions.length; i += 2) {
            box.left = Math.min(box.left, positions[i]);
            box.right = Math.max(box.right, positions[i]);
            box.top = Math.min(box.top, positions[i + 1]);
            box.bottom = Math.max(box.bottom, positions[i + 1]);
        }
        extent = { x: box.left, y: box.top, width: box.right - box.left, height: box.bottom - box.top };
        extents.set(geometry, extent);
    }
    return extent;
}
export class SharedShading2D {
    /** By the ordinal of a draw: its program, when it runs. */
    #calls = new Map();
    /** By the ordinal of a command, when it is not 0: how far over the edge of the frame its picture is needed. */
    #margins = new Map();
    /** By the ordinal of the barrier that opens a group. */
    #groups = new Map();
    #frame;
    #uses;
    #rows;
    #head;
    #ratio;
    #windows = [];
    #open = new Map();
    #last;
    /** The bytes of the table, and where in it each window begins. Set when the frame is packed. */
    table = new Uint8Array(0);
    offsets = [];
    /** No less than the bytes of the table will be. */
    bytes;
    /** Undefined when nothing of the frame's shaders runs. `fail` refuses a frame whose tables do not fit together. */
    static of(frame, width, height, ratio, admit, fail) {
        if (admit === undefined || frame.shaders === undefined)
            return undefined;
        const shading = new SharedShading2D(frame, width, height, ratio, admit, fail);
        return shading.#calls.size === 0 && shading.#groups.size === 0 ? undefined : shading;
    }
    constructor(frame, width, height, ratio, admit, fail) {
        if (frame.shaderUses === undefined || frame.shaderRows === undefined)
            fail();
        this.#frame = frame;
        this.#uses = frame.shaderUses;
        this.#rows = frame.shaderRows;
        this.#ratio = ratio;
        this.#head = [frame.time ?? 0, ratio, width, height];
        for (const use of this.#uses) {
            const shader = frame.shaders[use.shaderIndex];
            if (shader === undefined || use.pages.length !== shader.textures.length)
                fail();
            if (use.pages.some(page => frame.pages[page] === undefined))
                fail();
        }
        // A program and a kind of draw are asked about once a frame, so that all draws of a frame agree.
        const answers = new Map();
        const shaderOf = (call, draw) => {
            const use = this.#uses[call.use];
            if (use === undefined)
                fail();
            const shader = frame.shaders[use.shaderIndex];
            if (!Number.isInteger(call.row) || call.row < 0 || 4 * (call.row + shader.rowVectors) > this.#rows.length)
                fail();
            const key = `${use.shaderIndex}:${draw === undefined ? '' : `${draw.materialIndex}:${draw.kind === 'rect'}`}`;
            let answer = answers.get(key);
            if (answer === undefined) {
                const material = draw === undefined ? undefined : frame.materials[draw.materialIndex];
                if (draw !== undefined && material === undefined)
                    fail();
                answer = admit(shader, draw === undefined ? undefined : { material: material, solid: draw.kind === 'rect' });
                answers.set(key, answer);
            }
            return answer ? shader : undefined;
        };
        let bytes = 0;
        const stack = [];
        for (const command of frame.commands) {
            if (command.kind !== 'barrier') {
                this.#measure(command, stack);
                const shader = command.shader === undefined ? undefined : shaderOf(command.shader, command);
                const margin = stack[stack.length - 1]?.margin ?? 0;
                if (shader !== undefined) {
                    this.#calls.set(command.ordinal, { call: command.shader, shader });
                    bytes += 16 * strideOf(shader);
                }
                if (margin !== 0 || shader?.vertex === true)
                    this.#margins.set(command.ordinal, shader?.vertex ? FAR : margin);
            }
            else if (command.reason === 'effect-enter' && command.effect !== undefined) {
                const effect = command.effect, inward = effect.shaders === undefined ? undefined : inverse(effect.matrix);
                const filters = [];
                for (const call of effect.shaders ?? []) {
                    const shader = shaderOf(call);
                    if (shader !== undefined && inward !== undefined)
                        filters.push({ call, shader });
                }
                const padding = filters.length === 0 ? 0 : effect.shaders.reduce((sum, one) => sum + one.padding, 0), outer = stack[stack.length - 1]?.margin ?? 0, margin = Math.min(MARGIN, outer + Math.ceil(padding * scaled(effect.matrix) * ratio));
                stack.push({
                    ordinal: command.ordinal,
                    effect,
                    filters,
                    inward: filters.length === 0 ? undefined : inward,
                    box: nothing(),
                    padding,
                    margin
                });
                if (margin !== 0)
                    this.#margins.set(command.ordinal, margin);
                for (const { shader } of filters)
                    bytes += 16 * (SHARED_FILTER_PARAMETERS_2D + shader.rowVectors) + SHARED_SHADER_WINDOW_ALIGNMENT_2D;
            }
            else if (command.reason === 'effect-exit' && stack.length > 0) {
                this.#close(stack.pop(), stack);
            }
        }
        // Every window of rows wastes less than a row at its end, and the last is bound in full.
        this.bytes = bytes === 0 ? 0 : Math.ceil(bytes * 1.05) + 2 * SHARED_SHADER_WINDOW_BYTES_2D;
    }
    /** Adds what a draw covers to the picture of the innermost group with filters around it. */
    #measure(command, stack) {
        let at = stack.length - 1, spread = 0;
        for (; at >= 0 && stack[at].inward === undefined; at--)
            spread += spreadOf(stack[at].effect);
        if (at < 0)
            return;
        const group = stack[at], inward = group.inward, rect = command.kind === 'mesh' ? extentOf(this.#frame.geometries[command.geometryIndex]) : command.rect;
        const box = nothing();
        // A shader that moves corners is counted as far as it may move them.
        const shader = command.shader === undefined ? undefined : this.#frame.shaders[this.#uses[command.shader.use].shaderIndex];
        const reach = shader?.vertex === true && command.shader.local !== undefined ? shader.reach / scaled(command.shader.local) : 0;
        include(box, times(inward, command.matrix), rect.x, rect.y, rect.x + rect.width, rect.y + rect.height, (spread + reach) * scaled(inward));
        for (const clip of command.clips) {
            const own = nothing(), { x, y, width, height } = clip.rect;
            include(own, times(inward, clip.matrix), x, y, x + width, y + height);
            box.left = Math.max(box.left, own.left);
            box.top = Math.max(box.top, own.top);
            box.right = Math.min(box.right, own.right);
            box.bottom = Math.min(box.bottom, own.bottom);
        }
        if (box.left < box.right && box.top < box.bottom)
            merge(group.box, box);
    }
    /** The picture of a group is known: what its filters read it with, and what it adds to the group around it. */
    #close(group, stack) {
        const { box, padding, inward, effect, ordinal } = group;
        if (inward === undefined || box.left === Infinity)
            return;
        const left = box.left - padding, top = box.top - padding, right = box.right + padding, bottom = box.bottom + padding, ratio = this.#ratio;
        let at = stack.length - 1, spread = spreadOf(effect);
        for (; at >= 0 && stack[at].inward === undefined; at--)
            spread += spreadOf(stack[at].effect);
        if (at >= 0) {
            const outward = stack[at].inward;
            include(stack[at].box, times(outward, effect.matrix), left, top, right, bottom, spread * scaled(outward));
        }
        const backing = (m) => ({
            ...m,
            a: m.a / ratio,
            b: m.b / ratio,
            c: m.c / ratio,
            d: m.d / ratio
        });
        const picture = times({
            a: 1 / (right - left),
            b: 0,
            c: 0,
            d: 1 / (bottom - top),
            tx: -left / (right - left),
            ty: -top / (bottom - top)
        }, backing(inward));
        const extent = nothing(), m = effect.matrix;
        include(extent, { a: m.a * ratio, b: m.b * ratio, c: m.c * ratio, d: m.d * ratio, tx: m.tx * ratio, ty: m.ty * ratio }, left, top, right, bottom);
        this.#groups.set(ordinal, {
            extent,
            filters: group.filters.map(({ call, shader }) => ({
                shader,
                use: call.use,
                row: call.row,
                span: -1,
                picture,
                local: call.local === undefined ? undefined : backing(call.local)
            }))
        });
    }
    marginOf(ordinal) {
        return this.#margins.get(ordinal) ?? 0;
    }
    /** Columns and rows a rectangle is divided into. */
    gridOf(ordinal) {
        const shader = this.#calls.get(ordinal)?.shader;
        return shader?.vertex === true && shader.grid[0] * shader.grid[1] > 1 ? shader.grid : undefined;
    }
    /** Backing pixels by which the corners of a draw may move. */
    reachOf(ordinal) {
        const one = this.#calls.get(ordinal);
        return one?.shader.vertex === true ? (one.shader.reach * this.#ratio) / scaled(one.call.local) : 0;
    }
    groupOf(ordinal) {
        return this.#groups.get(ordinal);
    }
    /** Packing the draws of the frame begins. They are given in order, so a scene that did not change gets the same rows. */
    begin() {
        this.#windows = [];
        this.#open.clear();
        this.#last = undefined;
    }
    #span(stride, vectors) {
        const data = new Float32Array(4 * vectors);
        data.set(this.#head);
        return this.#windows.push({ data, stride, rows: 0, used: 4, row: -1, vectors: 0, local: undefined }) - 1;
    }
    /** Where the row of a draw is; undefined for a draw without a program that runs. */
    place(ordinal) {
        const one = this.#calls.get(ordinal);
        if (one === undefined)
            return undefined;
        const { call, shader } = one, vectors = shader.rowVectors, stride = strideOf(shader), local = stride === vectors ? undefined : call.local;
        let index = this.#open.get(stride), span = index === undefined ? undefined : this.#windows[index];
        if (span === undefined || span.row !== call.row || span.vectors !== vectors || span.local !== local) {
            if (span === undefined || (span.rows + 1) * stride > VECTORS - 1) {
                index = this.#span(stride, VECTORS);
                this.#open.set(stride, index);
                span = this.#windows[index];
            }
            const { data } = span;
            let at = span.used;
            if (local !== undefined) {
                const ratio = this.#ratio;
                const { a, b, c, d, tx, ty } = local, det = (a * d - b * c) / (ratio * ratio);
                data.set([a / ratio, c / ratio, tx, 1 / det, b / ratio, d / ratio, ty, shader.reach], at);
                at += 8;
            }
            data.set(this.#rows.subarray(4 * call.row, 4 * (call.row + vectors)), at);
            span.used = at + 4 * vectors;
            span.rows++;
            span.row = call.row;
            span.vectors = vectors;
            span.local = local;
        }
        let packed = this.#last;
        if (packed === undefined || packed.use !== call.use || packed.span !== index)
            this.#last = packed = Object.freeze({ use: call.use, span: index });
        return { shader: packed, step: SHARED_SHADER_ROW_STEP_2D * (span.rows - 1) };
    }
    /** The windows of the filters, and then the table. `rect` is the place of the group's target in the frame. */
    finish(groups) {
        for (const { rect, filters } of groups)
            for (const filter of filters ?? []) {
                const { picture: p, local: l } = filter, vectors = filter.shader.rowVectors, index = this.#span(0, SHARED_FILTER_PARAMETERS_2D + vectors), span = this.#windows[index];
                span.data.set([p.a, p.c, p.tx, Math.hypot(p.a, p.c), p.b, p.d, p.ty, Math.hypot(p.b, p.d)], 4);
                if (l !== undefined)
                    span.data.set([l.a, l.c, l.tx, 0, l.b, l.d, l.ty, 0], 12);
                const back = inverse(p);
                span.data.set([rect.x, rect.y, rect.width, rect.height, back.a, back.c, back.tx, 0, back.b, back.d, back.ty, 0], 20);
                span.data.set(this.#rows.subarray(4 * filter.row, 4 * (filter.row + vectors)), 4 * SHARED_FILTER_PARAMETERS_2D);
                span.used = span.data.length;
                filter.span = index;
            }
        let end = 0;
        const offsets = this.#windows.map(span => {
            const offset = Math.ceil(end / SHARED_SHADER_WINDOW_ALIGNMENT_2D) * SHARED_SHADER_WINDOW_ALIGNMENT_2D;
            end = offset + 4 * span.used;
            return offset;
        });
        const last = offsets[offsets.length - 1];
        const table = new Uint8Array(last === undefined ? 0 : last + SHARED_SHADER_WINDOW_BYTES_2D);
        this.#windows.forEach(({ data, used }, i) => table.set(new Uint8Array(data.buffer, 0, 4 * used), offsets[i]));
        this.table = table;
        this.offsets = offsets;
        this.#windows = [];
    }
}
/** Vectors of a direct row: the way to the node, for a program that asks for it, and the parameters. */
export function strideOf(shader) {
    return (shader.usesLocal || shader.vertex ? 2 : 0) + shader.rowVectors;
}
function merge(box, other) {
    box.left = Math.min(box.left, other.left);
    box.top = Math.min(box.top, other.top);
    box.right = Math.max(box.right, other.right);
    box.bottom = Math.max(box.bottom, other.bottom);
}
/** Logical pixels by which the other effects of a group draw over its content. */
function spreadOf(effect) {
    const glow = effect.glow;
    return (effect.blurRadius +
        (glow === undefined ? 0 : glow.spread + Math.max(Math.abs(glow.offsetX), Math.abs(glow.offsetY))));
}
