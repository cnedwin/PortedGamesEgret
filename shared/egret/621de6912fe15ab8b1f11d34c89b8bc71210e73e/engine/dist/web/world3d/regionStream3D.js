// SPDX-License-Identifier: Apache-2.0
import { World3DError } from '../../rendering/world3d/core3D.js';
function limit(value, min, max, integer = false) {
    if (!Number.isFinite(value) || value < min || value > max || (integer && !Number.isInteger(value)))
        throw new World3DError('WORLD3D_INPUT_INVALID', 'region stream limits');
    return value;
}
/** Prioritize occupied regions, then prefetch along velocity. Only the current request may publish. */
export function createRegionStream3D(options) {
    if (typeof options?.load !== 'function' || typeof options.dispose !== 'function')
        throw new World3DError('WORLD3D_INPUT_INVALID', 'region callbacks');
    const radius = limit(options.radius ?? 32, 0, 1e9);
    const keepRadius = radius + limit(options.retainDistance ?? 0, 0, 1e9);
    const maxBytes = options.maxBytes === undefined ? undefined : limit(options.maxBytes, 1, Number.MAX_SAFE_INTEGER, true);
    const ahead = limit(options.aheadSeconds ?? 0.5, 0, 60);
    const maximum = limit(options.maxRegions ?? 32, 1, 4096, true);
    const concurrency = limit(options.concurrency ?? 3, 1, 64, true);
    const retries = limit(options.retries ?? 0, 0, 16, true);
    const delay = limit(options.retryDelayMs ?? 0, 0, 3600000);
    if (options.fallback !== undefined && typeof options.fallback !== 'function')
        throw new World3DError('WORLD3D_INPUT_INVALID', 'region fallback');
    const steps = limit(options.stepsPerFrame ?? 4, 1, 1024, true);
    const budget = limit(options.frameBudgetMs ?? 3, 0.001, 60000);
    const now = options.now ?? (() => performance.now());
    let current = new Map(), running = 0, residentBytes = 0, loadingBytes = 0, peakBytes = 0, frame = 0, closed = false, pumping = false;
    const open = () => {
        if (closed)
            throw new World3DError('WORLD3D_DISPOSED', 'region stream');
    };
    const report = (id, cause) => {
        try {
            options.onError?.(id, cause);
        }
        catch {
            /* Diagnostics must not change cleanup or retry. */
        }
    };
    const free = (id, value) => {
        try {
            options.dispose(value);
        }
        catch (error) {
            report(id, error);
        }
    };
    function clear(r) {
        r.controller?.abort();
        for (const step of r.steps.splice(0))
            step.cancel();
        if (r.state === 'ready') {
            free(r.id, r.result);
            // A dispose hook can reenter pump before the result has actually been released.
            residentBytes -= r.bytes;
        }
    }
    function focus(regions, p) {
        open();
        const vx = (p.vx ?? 0) * ahead, vz = (p.vz ?? 0) * ahead;
        if (![p.x, p.z, vx, vz].every(Number.isFinite))
            throw new World3DError('WORLD3D_INPUT_INVALID', 'stream focus');
        const length = vx * vx + vz * vz;
        const ids = new Set();
        const wanted = [];
        let required = 0;
        for (const region of regions) {
            const { id, radius: extent = 0 } = region, dx = region.x - p.x, dz = region.z - p.z;
            if (typeof id !== 'string' || !id || ids.has(id) || ![dx, dz, extent].every(Number.isFinite) || extent < 0)
                throw new World3DError('WORLD3D_INPUT_INVALID', 'stream region');
            ids.add(id);
            const existing = maxBytes !== undefined || keepRadius > radius ? current.get(id) : undefined;
            const bytes = maxBytes === undefined ? 0 : limit(region.bytes ?? 0, 1, Number.MAX_SAFE_INTEGER, true);
            const peakBytes = maxBytes === undefined || region.peakBytes === undefined
                ? bytes
                : limit(region.peakBytes, bytes, Number.MAX_SAFE_INTEGER, true);
            if (existing && (existing.bytes !== bytes || existing.peakBytes !== peakBytes))
                throw new World3DError('WORLD3D_INPUT_INVALID', 'region size changed');
            const along = length ? Math.max(0, Math.min(1, (dx * vx + dz * vz) / length)) : 0;
            const distance = Math.hypot(dx - vx * along, dz - vz * along) - extent;
            if (distance > radius &&
                (distance > keepRadius || (existing?.state !== 'ready' && existing?.state !== 'loading')))
                continue;
            const active = Math.hypot(dx, dz) <= extent;
            if (active && ++required > maximum)
                throw new World3DError('WORLD3D_BUDGET', 'occupied regions');
            wanted.push({ id, active, distance, along, bytes, peakBytes });
        }
        wanted.sort((a, b) => Number(b.active) - Number(a.active) || a.distance - b.distance || a.along - b.along);
        // Plan before mutating the previous focus. Leave enough headroom to finish even
        // the largest remaining load when every other selected result is already resident.
        let count = Math.min(maximum, wanted.length);
        if (maxBytes !== undefined) {
            count = 0;
            let planned = 0;
            let scratch = 0;
            for (const candidate of wanted) {
                if (count === maximum)
                    break;
                const { id, active, bytes, peakBytes } = candidate;
                const extra = current.get(id)?.state === 'ready' ? 0 : peakBytes - bytes;
                const margin = Math.max(scratch, extra);
                if (bytes > maxBytes - planned - margin) {
                    if (active)
                        throw new World3DError('WORLD3D_BUDGET', 'occupied region bytes');
                    continue;
                }
                planned += bytes;
                scratch = margin;
                wanted[count++] = candidate;
            }
        }
        const previous = current;
        current = new Map();
        for (let i = 0; i < count; i++) {
            const { id, active, bytes, peakBytes } = wanted[i];
            const r = previous.get(id) ?? { id, active, bytes, peakBytes, state: 'queued', attempts: 0, steps: [] };
            r.active = active;
            current.set(id, r);
        }
        // Cancellation and disposal may reenter focus with new owners of the same ids.
        const accepted = current;
        for (const [id, r] of previous)
            if (!accepted.has(id))
                clear(r);
    }
    async function load(r) {
        const controller = new AbortController();
        r.controller = controller;
        const { signal } = controller;
        const live = () => !closed && current.get(r.id) === r && !signal.aborted;
        r.state = 'loading';
        r.lastStart = frame;
        let failure;
        r.attempts++;
        running++;
        let reserved = r.peakBytes;
        loadingBytes += reserved;
        peakBytes = Math.max(peakBytes, residentBytes + loadingBytes);
        // Promise.all can reject while a sibling decode still owns temporary buffers.
        // Keep the slot and reservation through cancellation until started stages settle.
        let pending = 1;
        const finish = () => {
            if (--pending === 0) {
                running--;
                loadingBytes -= reserved;
            }
        };
        try {
            const context = {
                attempt: r.attempts,
                signal,
                schedule(stage, start) {
                    return new Promise((resolve, reject) => {
                        if (!live() || r.state !== 'loading' || r.controller !== controller)
                            return reject(new World3DError('WORLD3D_DISPOSED', 'stream stage'));
                        if (r.steps.length >= 1024)
                            return reject(new World3DError('WORLD3D_BUDGET', 'stream stages'));
                        r.steps.push({
                            stage,
                            start: () => {
                                try {
                                    const value = start();
                                    if (maxBytes === undefined)
                                        resolve(value);
                                    else {
                                        const task = Promise.resolve(value);
                                        pending++;
                                        task.then(finish, finish);
                                        resolve(task);
                                    }
                                }
                                catch (error) {
                                    reject(error);
                                }
                            },
                            cancel: () => reject(new World3DError('WORLD3D_DISPOSED', 'stream stage'))
                        });
                    });
                }
            };
            const value = await (r.fallback
                ? options.fallback(r.id, context, r.fallback.cause)
                : options.load(r.id, context));
            if (live()) {
                reserved -= r.bytes;
                loadingBytes -= r.bytes;
                residentBytes += r.bytes;
                r.result = value;
                r.state = 'ready';
            }
            else
                free(r.id, value);
        }
        catch (error) {
            if (live()) {
                if (r.attempts <= retries) {
                    r.state = 'queued';
                    if (delay)
                        r.retryAt = now() + delay;
                }
                else if (options.fallback && !r.fallback) {
                    r.state = 'queued';
                    r.fallback = { cause: error };
                }
                else
                    r.state = 'failed';
                failure = { cause: error };
            }
        }
        finally {
            finish();
            for (const step of r.steps.splice(0))
                step.cancel();
            delete r.controller;
            // A cache hit can win a race while a scheduled decode is waiting for cancellation.
            // Retain the reservation until that work settles, but never strand its abort signal.
            if (r.state === 'ready' && pending > 0)
                controller.abort();
        }
        // A retry from onError must see an empty old queue. Unsettled stages retain their slot.
        if (failure) {
            // One failed fetch can leave other parts of the same model in flight.
            // Detach the attempt first: an abort listener may start its replacement.
            controller.abort();
            report(r.id, failure.cause);
        }
    }
    function pump() {
        open();
        if (pumping)
            throw new World3DError('WORLD3D_INPUT_INVALID', 'nested pump');
        pumping = true;
        frame++;
        try {
            const since = now();
            let count = 0;
            while (!closed && count < steps && (count === 0 || now() - since < budget)) {
                let selected;
                for (const r of current.values()) {
                    if (r.steps.length ||
                        (r.state === 'queued' &&
                            running < concurrency &&
                            (maxBytes === undefined || r.peakBytes <= maxBytes - residentBytes - loadingBytes) &&
                            r.lastStart !== frame &&
                            (r.retryAt === undefined || since >= r.retryAt))) {
                        selected = r;
                        break;
                    }
                }
                if (!selected)
                    break;
                const step = selected.steps.shift();
                const before = now();
                if (step)
                    step.start();
                else
                    void load(selected);
                count++;
                try {
                    options.onStep?.({ id: selected.id, stage: step?.stage ?? 'load', launchMs: Math.max(0, now() - before) });
                }
                catch (error) {
                    report(selected.id, error);
                }
            }
            return count;
        }
        finally {
            pumping = false;
        }
    }
    return {
        focus,
        pump,
        get memory() {
            return { residentBytes, loadingBytes, peakBytes };
        },
        get size() {
            return current.size;
        },
        get blocked() {
            for (const r of current.values())
                if (r.active && r.state !== 'ready')
                    return true;
            return false;
        },
        get: id => current.get(id)?.result,
        status: id => current.get(id)?.state ?? 'absent',
        usingFallback(id) {
            const r = current.get(id);
            return r?.state === 'ready' && r.fallback !== undefined;
        },
        retry(id) {
            open();
            const r = current.get(id);
            if (r?.state === 'failed') {
                r.attempts = 0;
                delete r.fallback;
                delete r.retryAt;
                r.state = 'queued';
            }
        },
        dispose() {
            if (closed)
                return;
            closed = true;
            const retired = current;
            current = new Map();
            for (const r of retired.values())
                clear(r);
        }
    };
}
