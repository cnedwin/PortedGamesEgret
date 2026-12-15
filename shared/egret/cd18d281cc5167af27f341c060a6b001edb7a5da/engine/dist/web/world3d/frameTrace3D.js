// SPDX-License-Identifier: Apache-2.0
import { World3DError } from '../../rendering/world3d/core3D.js';
const fields = [
    'frameMs',
    'updateMs',
    'sceneMs',
    'overlayMs',
    'aiMs',
    'physicsMs',
    'loadMs',
    'decodeMs',
    'uploadMs',
    'heapBytes',
    'resources',
    'cacheHits',
    'cacheMisses',
    'batches',
    'cacheMissAbsent',
    'cacheMissTransform',
    'cacheMissClip',
    'cacheMissChanged',
    'cacheMissDynamic',
    'cacheMissBudget',
    'rebuiltVertices',
    'reusedBatches'
];
const checks = ['p95Ms', 'p99Ms', 'maxMs', 'consecutiveSlow'];
function valid(value) {
    if (!Number.isFinite(value) || value < 0)
        throw new World3DError('WORLD3D_INPUT_INVALID', 'frame trace sample');
    return value;
}
function resolveFrame(sequence, sample, metrics) {
    if (!metrics)
        return { ...sample, sequence, gpuMs: null, gpuStatus: 'not-measured' };
    const { drawCalls, triangles, cpuSubmissionMs, passes } = metrics;
    const common = { ...sample, sequence, drawCalls, triangles, cpuSubmissionMs };
    let ms = 0;
    for (const pass of passes) {
        const timing = pass.gpuTime;
        if (timing.status !== 'ready')
            return { ...common, gpuMs: null, gpuStatus: timing.status };
        ms += timing.milliseconds;
    }
    return passes.length
        ? { ...common, gpuMs: ms, gpuStatus: 'ready' }
        : { ...common, gpuMs: null, gpuStatus: 'no-passes' };
}
/** Keep a fixed-size window. Pass queries are read on demand, without blocking the frame loop. */
export function createFrameTrace3D(options = {}) {
    const capacity = options.capacity ?? 600;
    const slowMs = valid(options.slowMs ?? 1000 / 30);
    if (!Number.isSafeInteger(capacity) || capacity < 1 || capacity > 16384 || slowMs === 0)
        throw new World3DError('WORLD3D_INPUT_INVALID', 'frame trace settings');
    const ring = [];
    let count = 0;
    return {
        record(sample, metrics) {
            const copy = { frameMs: valid(sample.frameMs) };
            for (const key of fields) {
                const value = sample[key];
                if (value !== undefined)
                    copy[key] = valid(value);
            }
            ring[count % capacity] = { sample: copy, metrics };
            count++;
        },
        report(budget = {}) {
            if (!budget ||
                typeof budget !== 'object' ||
                Array.isArray(budget) ||
                Object.keys(budget).some(k => !checks.includes(k)))
                throw new World3DError('WORLD3D_INPUT_INVALID', 'unknown frame budget');
            const frames = [];
            const times = [];
            let slowFrames = 0, consecutiveSlow = 0, run = 0;
            const dropped = count - ring.length;
            for (let i = dropped; i < count; i++) {
                const { sample, metrics } = ring[i % capacity];
                frames.push(resolveFrame(i, sample, metrics));
                times.push(sample.frameMs);
                if (sample.frameMs > slowMs) {
                    slowFrames++;
                    run++;
                    consecutiveSlow = Math.max(consecutiveSlow, run);
                }
                else
                    run = 0;
            }
            times.sort((a, b) => a - b);
            const percentile = (p) => times[Math.ceil(times.length * p) - 1] ?? null;
            const stats = { p95Ms: percentile(0.95), p99Ms: percentile(0.99), maxMs: percentile(1), consecutiveSlow };
            const exceeded = checks.filter(k => {
                const limit = budget[k];
                if (limit === undefined)
                    return false;
                valid(limit);
                if (k === 'consecutiveSlow' && !Number.isSafeInteger(limit))
                    throw new World3DError('WORLD3D_INPUT_INVALID', 'frame count');
                const value = stats[k];
                return value === null || value > limit;
            });
            return { ...stats, frames, dropped, slowFrames, slowMs, exceeded, pass: frames.length > 0 && !exceeded.length };
        },
        reset() {
            ring.length = 0;
            count = 0;
        }
    };
}
