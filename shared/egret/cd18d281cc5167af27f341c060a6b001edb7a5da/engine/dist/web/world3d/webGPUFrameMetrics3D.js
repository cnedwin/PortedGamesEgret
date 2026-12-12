import { World3DError } from '../../rendering/world3d/core3D.js';
const MAX_FRAMES = 4, MAX_PASSES = 32, BYTES = MAX_PASSES * 16;
const QUERY_RESOLVE = 0x200, COPY_SRC = 4, COPY_DST = 8, MAP_READ = 1;
const missing = (status) => Object.freeze({ status });
function interval(start, end) {
    if (!start || !end)
        return missing('unavailable');
    if (end < start)
        return missing('inverted');
    if (end === start)
        return missing('equal');
    return Object.freeze({ status: 'ready', milliseconds: Number(end - start) / 1e6 });
}
function fail(batch, status) {
    batch.span.time = missing(status);
    for (const { cell } of batch.samples)
        cell.time = batch.span.time;
}
function publish(batch, words) {
    let first = 0n, last = 0n, bad;
    // A mip encoder can be submitted while another pass is being recorded. Follow submission
    // order for the span, looking up each sample by its original pair of query indices.
    for (const { index, cell } of batch.samples) {
        const begin = words[index] ?? 0n, end = words[index + 1] ?? 0n;
        cell.time = interval(begin, end);
        if (!begin || !end)
            bad = 'unavailable';
        else if (begin < last || end < begin)
            bad ??= 'inverted';
        if (!first)
            first = begin;
        last = end;
    }
    if (batch.span.time.status === 'pending')
        batch.span.time = bad ? missing(bad) : interval(first, last);
}
// The promise holds only its slot and batch. A late completion cannot settle a different device.
async function readSlot(slot, batch) {
    try {
        await slot.read.mapAsync(MAP_READ);
        if (slot.batch !== batch)
            return;
        try {
            batch.words = new BigUint64Array(slot.read.getMappedRange()).slice();
            if (batch.words.length < batch.samples.length * 2)
                batch.words = null;
        }
        finally {
            slot.read.unmap();
        }
    }
    catch {
        batch.words = null;
    }
}
function release(slot, memory) {
    delete slot.batch;
    slot.queries.destroy();
    memory.destroy(slot.resolve);
    memory.destroy(slot.read);
}
function summary(passes, span, cpuSubmissionMs, reflections) {
    let drawCalls = 0, triangles = 0;
    for (const pass of passes) {
        drawCalls += pass.drawCalls;
        triangles += pass.triangles;
    }
    return Object.freeze({
        drawCalls,
        triangles,
        cpuSubmissionMs,
        reflections: Object.freeze(reflections),
        passes: Object.freeze(passes),
        get gpuTime() {
            return span.time;
        },
        get gpuCoverage() {
            let total = 0, ready = 0, pending = 0;
            for (const { gpuTime } of passes) {
                if (gpuTime.status === 'disabled')
                    continue;
                total++;
                if (gpuTime.status === 'ready')
                    ready++;
                if (gpuTime.status === 'pending')
                    pending++;
            }
            return Object.freeze({ total, ready, pending, validRatio: total ? ready / total : null });
        }
    });
}
class Capture {
    slot;
    span;
    passes = [];
    samples = [];
    encoded = new Map();
    active = [];
    reflections = { rendered: 0, reused: 0 };
    view = 'main';
    viewIndex = -1;
    cpuMs = 0;
    count = 0;
    constructor(slot, status) {
        this.slot = slot;
        this.span = { time: missing(status) };
    }
}
/** One bounded pool per renderer. Only measureFrame creates a capture or requests timestamps. */
export class WebGPUFrameRecorder3D {
    memory;
    #slots = [];
    #capture;
    constructor(memory) {
        this.memory = memory;
    }
    get current() {
        return this.#capture;
    }
    acquire(device) {
        const free = this.#slots.find(slot => !slot.batch);
        if (free || this.#slots.length >= MAX_FRAMES)
            return free;
        const queries = device.createQuerySet({ type: 'timestamp', count: MAX_PASSES * 2 });
        let resolve;
        try {
            resolve = this.memory.buffer(device, 'readback', { size: BYTES, usage: QUERY_RESOLVE | COPY_SRC });
            const read = this.memory.buffer(device, 'readback', { size: BYTES, usage: COPY_DST | MAP_READ });
            const slot = { queries, resolve, read };
            this.#slots.push(slot);
            return slot;
        }
        catch (error) {
            queries.destroy();
            this.memory.destroy(resolve);
            throw error;
        }
    }
    capture(device, lost, draw, gpu) {
        if (this.#capture)
            throw new World3DError('WORLD3D_INPUT_INVALID', 'nested frame measurement');
        this.poll();
        let slot;
        let status = !gpu ? 'disabled' : lost ? 'context-lost' : 'unsupported';
        if (gpu && !lost && device.features?.has('timestamp-query')) {
            try {
                slot = this.acquire(device);
                status = slot ? 'pending' : 'busy';
            }
            catch {
                status = 'unavailable';
            }
        }
        const frame = new Capture(slot, status);
        this.#capture = frame;
        try {
            const result = draw();
            if (result && typeof result.then === 'function') {
                void Promise.resolve(result).catch(() => { });
                throw new World3DError('WORLD3D_INPUT_INVALID', 'frame measurement must be synchronous');
            }
            if (slot && this.#slots.includes(slot)) {
                if (frame.encoded.size || frame.active.length) {
                    fail(frame, 'unavailable');
                    this.discard(slot);
                }
                else if (frame.samples.length)
                    this.resolve(device, slot, frame);
                else
                    frame.span.time = missing('unavailable');
            }
            return summary(frame.passes, frame.span, frame.cpuMs, frame.reflections);
        }
        catch (error) {
            if (slot && this.#slots.includes(slot))
                this.discard(slot);
            throw error;
        }
        finally {
            this.#capture = undefined;
        }
    }
    discard(slot) {
        this.#slots.splice(this.#slots.indexOf(slot), 1);
        release(slot, this.memory);
    }
    resolve(device, slot, frame) {
        const batch = { span: frame.span, samples: frame.samples };
        slot.batch = batch;
        try {
            const encoder = device.createCommandEncoder();
            const count = batch.samples.length * 2;
            encoder.resolveQuerySet(slot.queries, 0, count, slot.resolve, 0);
            encoder.copyBufferToBuffer(slot.resolve, 0, slot.read, 0, count * 8);
            device.queue.submit([encoder.finish()]);
            void readSlot(slot, batch);
        }
        catch {
            fail(batch, 'unavailable');
            this.discard(slot);
        }
    }
    poll() {
        for (let i = this.#slots.length - 1; i >= 0; i--) {
            const slot = this.#slots[i];
            if (!slot)
                continue;
            const batch = slot.batch;
            if (!batch || batch.words === undefined)
                continue;
            if (batch.words === null) {
                fail(batch, 'unavailable');
                this.discard(slot);
            }
            else {
                publish(batch, batch.words);
                delete slot.batch;
            }
        }
    }
    reset(lost) {
        const status = lost ? 'context-lost' : 'unavailable';
        if (this.#capture)
            fail(this.#capture, status);
        for (const slot of this.#slots) {
            if (slot.batch)
                fail(slot.batch, status);
            release(slot, this.memory);
        }
        this.#slots.length = 0;
    }
    begin(encoder, descriptor, kind, width, height, stage, shadowMapSizes) {
        const frame = this.#capture;
        if (!frame)
            return encoder.beginRenderPass(descriptor);
        const cell = { time: frame.span.time };
        const pass = {
            view: frame.view,
            viewIndex: frame.viewIndex,
            kind,
            stage,
            width,
            height,
            ...(shadowMapSizes ? { shadowMapSizes: Object.freeze(shadowMapSizes) } : {}),
            drawCalls: 0,
            triangles: 0,
            cpuSubmissionMs: 0,
            get gpuTime() {
                return cell.time;
            }
        };
        // Keep the CPU records on saturation. A prefix of the passes cannot describe a complete frame.
        const index = frame.count++ * 2;
        if (frame.slot && cell.time.status === 'pending') {
            if (index < MAX_PASSES * 2) {
                descriptor.timestampWrites = {
                    querySet: frame.slot.queries,
                    beginningOfPassWriteIndex: index,
                    endOfPassWriteIndex: index + 1
                };
            }
            else {
                frame.span.time = missing('overflow');
                cell.time = frame.span.time;
            }
        }
        let rows = frame.encoded.get(encoder);
        if (!rows) {
            rows = [];
            frame.encoded.set(encoder, rows);
        }
        rows.push({ pass, index, cell });
        frame.active.push({ pass, start: performance.now() });
        return encoder.beginRenderPass(descriptor);
    }
    record(triangles) {
        const pass = this.#capture?.active.at(-1)?.pass;
        if (pass) {
            pass.drawCalls++;
            pass.triangles += triangles;
        }
    }
    end(pass, fullscreen = false) {
        pass.end();
        const active = this.#capture?.active.pop();
        if (!active)
            return;
        if (fullscreen)
            active.pass.drawCalls = active.pass.triangles = 1;
        active.pass.cpuSubmissionMs = performance.now() - active.start;
        Object.freeze(active.pass);
    }
    submitted(encoder) {
        const frame = this.#capture;
        if (!frame)
            return;
        const rows = frame.encoded.get(encoder);
        if (!rows)
            return;
        for (const row of rows) {
            frame.passes.push(row.pass);
            if (row.cell.time.status === 'pending')
                frame.samples.push(row);
        }
        frame.encoded.delete(encoder);
    }
}
