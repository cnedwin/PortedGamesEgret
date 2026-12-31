// SPDX-License-Identifier: Apache-2.0
// One static scene, one perspective view and one sun. A host without the optional accelerator stays on raster.
import { captureLiveGeometry3D } from './BakeGeometry3D.js';
import { requireFinite3D, requirePositive3D, World3DError } from './core3D.js';
import { Texture3D } from './Texture3D.js';
const owners = new WeakSet();
export class LiveRayTexture3D extends Texture3D {
    widthPx;
    heightPx;
    pixels;
    constructor(widthPx, heightPx, pixels) {
        super({ width: widthPx, height: heightPx, data: pixels }, { colorSpace: 'linear', flipY: false, mipmaps: false, wrapS: 'clamp', wrapT: 'clamp' });
        this.widthPx = widthPx;
        this.heightPx = heightPx;
        this.pixels = pixels;
    }
}
const bindings = new WeakMap();
let active = 0;
/** Internal renderer lookup. A second camera, an auxiliary view or a conventional mirror retains its own lighting. */
export function liveBinding3D(material, camera, sun) {
    if (!active || !camera || material.reflectionMap)
        return;
    const bound = bindings.get(material);
    return bound && bound.camera === camera && bound.sun === sun && !bound.texture.isDisposed ? bound : undefined;
}
const emptyView = {};
const invalid = (message) => new World3DError('WORLD3D_INPUT_INVALID', 'live rays: ' + message);
/** Enable opt-in desktop reflections and sun shadows. Unavailable devices never capture or upload the scene. */
export function createLiveRays3D(root, options) {
    const { host, sun, water, sunRadius = 0.012, distance = 100, now, maxTriangles = 524288 } = options;
    const receivers = [...new Set(options.receivers ?? [])];
    if (sun?.lightType !== 'directional' ||
        typeof now !== 'function' ||
        !Number.isFinite(sunRadius) ||
        sunRadius < 0 ||
        sunRadius > 0.25 ||
        !Number.isFinite(distance) ||
        distance <= 0 ||
        distance > 1000000 ||
        !Number.isInteger(maxTriangles) ||
        maxTriangles < 1 ||
        maxTriangles > 1048576)
        throw invalid('sun, clock or tracing range');
    if (water && (water.shading !== 'standard' || receivers.includes(water)))
        throw invalid('water material');
    let capability;
    try {
        if (host && options.maxTier !== 'raster' && (water || receivers.length > 0))
            capability = host.probe();
    }
    catch {
        /* An optional native capability must not prevent first paint. */
    }
    const policy = createRayBudget3D({
        available: capability?.available === true,
        dedicatedMiB: capability?.dedicatedMiB ?? 0,
        ...(options.maxTier === undefined ? {} : { maxTier: options.maxTier }),
        ...(options.budgetMs === undefined ? {} : { budgetMs: options.budgetMs })
    });
    const stats = {
        tier: policy.tier,
        reason: capability?.reason || policy.reason,
        width: 0,
        height: 0,
        samples: 0,
        triangles: 0,
        opens: 0,
        frames: 0,
        gpuMs: null,
        bridgeMs: 0,
        active: false,
        reflections: false,
        shadows: false
    };
    let buffer, image;
    let capacityWidth = 0, capacityHeight = 0;
    let disposed = false, owned = false, warming = false, previous;
    const params = new Float32Array(24);
    const attached = [];
    function detach() {
        for (const material of attached) {
            bindings.delete(material);
            active--;
            if (!material.isDisposed)
                material.touch();
        }
        attached.length = 0;
        stats.active = stats.reflections = stats.shadows = false;
        previous = undefined;
    }
    function release() {
        detach();
        if (owned && host) {
            owners.delete(host);
            owned = false;
            try {
                host.close();
            }
            catch {
                /* Device loss can also close the session. */
            }
        }
        image?.dispose();
        image = undefined;
        buffer = undefined;
        stats.width = stats.height = stats.samples = 0;
    }
    function attach(material, binding) {
        if (material.reflectionMap || material.isDisposed || bindings.has(material))
            throw invalid('occupied receiver');
        bindings.set(material, binding);
        active++;
        material.touch();
        attached.push(material);
    }
    function stop(reason) {
        policy.fail();
        release();
        stats.tier = 'raster';
        stats.reason = reason;
        return false;
    }
    function vector(index, matrix, offset, sign, w) {
        const x = matrix[offset], y = matrix[offset + 1], z = matrix[offset + 2];
        const mul = sign / Math.hypot(x, y, z);
        params[index] = x * mul;
        params[index + 1] = y * mul;
        params[index + 2] = z * mul;
        params[index + 3] = w;
    }
    function prepare(camera) {
        if (disposed)
            throw new World3DError('WORLD3D_DISPOSED', 'live rays');
        if (!host || policy.tier === 'raster')
            return false;
        if (camera.projectionKind !== 'perspective' ||
            camera.customProjection ||
            !Number.isFinite(camera.aspect) ||
            camera.aspect < 0.25 ||
            camera.aspect > 5) {
            detach();
            stats.reason = 'unsupported-view';
            return false;
        }
        const width = Math.min(policy.width, Math.round(400 * camera.aspect));
        const height = Math.min(400, Math.round(width / camera.aspect));
        try {
            if (!buffer) {
                if (owners.has(host))
                    return stop('busy');
                const geometry = captureLiveGeometry3D(root, options, maxTriangles);
                stats.triangles = geometry.positions.length / 9;
                if (!stats.triangles)
                    return stop('empty');
                capacityWidth = policy.width;
                capacityHeight = 400;
                host.open(geometry.positions, geometry.albedo, capacityWidth, capacityHeight);
                owners.add(host);
                owned = true;
                stats.opens++;
                buffer = new Uint8Array(capacityWidth * capacityHeight * 4);
            }
            if (!image || width !== stats.width || height !== stats.height) {
                detach();
                image?.dispose();
                image = new LiveRayTexture3D(width, height, buffer.subarray(0, width * height * 4));
                stats.width = width;
                stats.height = height;
            }
            return true;
        }
        catch (error) {
            return stop(error instanceof Error ? error.message : 'host-open');
        }
    }
    return {
        stats,
        prepare,
        warmup(camera, draw, view = emptyView) {
            if (warming || typeof draw !== 'function')
                throw invalid('warmup callback');
            if (!prepare(camera))
                return false;
            warming = true;
            try {
                // Compile the fallback before first play. A budget drop must not pay for its first pipeline.
                detach();
                draw();
                if (!this.update(camera, view))
                    return false;
                draw();
                return true;
            }
            finally {
                warming = false;
                detach();
            }
        },
        update(camera, view = emptyView) {
            if (disposed)
                throw new World3DError('WORLD3D_DISPOSED', 'live rays');
            stats.gpuMs = null;
            stats.bridgeMs = 0;
            if (!host || policy.tier === 'raster') {
                if (owned)
                    stop(policy.reason);
                return false;
            }
            const level = view.level ?? 0;
            if (!Number.isFinite(level))
                throw invalid('water level');
            if (camera.projectionKind !== 'perspective' ||
                camera.customProjection ||
                !Number.isFinite(camera.aspect) ||
                camera.aspect < 0.25 ||
                camera.aspect > 5 ||
                !sun.visible ||
                sun.intensity <= 0) {
                detach();
                stats.reason = 'unsupported-view';
                return false;
            }
            camera.updateWorldMatrix();
            const m = camera.matrixWorld;
            const reflect = !!water && !water.reflectionMap && view.reflections !== false && m[13] > level;
            const shadow = receivers.length > 0 && view.shadows !== false;
            if (!reflect && !shadow) {
                detach();
                stats.reason = 'inactive';
                return false;
            }
            if (!prepare(camera) || !image || !buffer)
                return false;
            try {
                sun.updateWorldMatrix();
                params[0] = m[12];
                params[1] = m[13];
                params[2] = m[14];
                params[3] = level;
                vector(4, m, 8, -1, Math.tan((camera.fov * Math.PI) / 360) / camera.zoom);
                vector(8, m, 0, 1, camera.aspect);
                vector(12, m, 4, 1, distance);
                vector(16, sun.matrixWorld, 8, 1, sunRadius);
                params[20] = reflect ? 1 : 0;
                stats.samples = shadow ? policy.samples : 0;
                params[21] = stats.samples;
                params[22] = options.skipBackfaces ? 1 : 0;
                params[23] = stats.width + stats.height * 1024;
                const start = now();
                const result = host.frame(params, buffer);
                stats.bridgeMs = now() - start;
                stats.gpuMs = result.gpuMs;
                if (!warming)
                    stats.frames++;
                stats.tier = policy.tier;
                stats.reason = policy.reason;
                image.touch();
                if (previous !== camera || reflect !== stats.reflections || shadow !== stats.shadows) {
                    detach();
                    if (reflect && water)
                        attach(water, { camera, sun, kind: 'water', texture: image });
                    if (shadow) {
                        const record = { camera, sun, kind: 'shadow', texture: image };
                        for (const material of receivers)
                            attach(material, record);
                    }
                    previous = camera;
                    stats.active = true;
                    stats.reflections = reflect;
                    stats.shadows = shadow;
                }
                // The native stopwatch includes the fence wait. Do not add dispatch time a second time.
                if (!warming)
                    policy.record(Math.max(stats.bridgeMs, stats.gpuMs ?? 0));
                return true;
            }
            catch (error) {
                return stop(error instanceof Error ? error.message : 'host-failed');
            }
        },
        invalidate() {
            release();
            stats.triangles = 0;
        },
        dispose() {
            if (!disposed) {
                release();
                disposed = true;
            }
        }
    };
}
const tiers = ['high', 'medium', 'low', 'raster'];
const samples = [16, 8, 4, 0];
const widths = [512, 384, 256, 0];
const windowSize = 60;
const tolerated = windowSize - Math.ceil(windowSize * 0.95);
const invalidBudget = (field) => new World3DError('WORLD3D_INPUT_INVALID', 'ray budget ' + field);
/**
 * Start at most at high for 12 GiB or more, medium for 8 GiB or more, otherwise low.
 * Two consecutive, non-overlapping windows of 60 measurements over budget at P95 lower one tier.
 * Each tier starts with a fresh window. A cheaper frame or a quiet scene never promotes the effect.
 */
export function createRayBudget3D(options) {
    if (!options || typeof options.available !== 'boolean')
        throw invalidBudget('availability');
    const { available, dedicatedMiB = 0, maxTier = 'high', budgetMs = 3 } = options;
    if (requireFinite3D(dedicatedMiB, 'dedicated MiB') < 0)
        throw invalidBudget('dedicated MiB');
    requirePositive3D(budgetMs, 'ray budget in milliseconds');
    const ceiling = tiers.indexOf(maxTier);
    if (ceiling < 0)
        throw invalidBudget('maximum tier');
    const hardware = dedicatedMiB >= 12288 ? 0 : dedicatedMiB >= 8192 ? 1 : 2;
    const raster = tiers.length - 1;
    let level = available ? Math.max(hardware, ceiling) : raster;
    let reason = !available
        ? 'unavailable'
        : ceiling > hardware
            ? 'max-tier'
            : dedicatedMiB
                ? 'memory'
                : 'unknown-memory';
    let count = 0, over = 0, slowWindows = 0;
    const budget = {
        get tier() {
            return tiers[level];
        },
        get samples() {
            return samples[level];
        },
        get width() {
            return widths[level];
        },
        get reason() {
            return reason;
        },
        record(costMs) {
            if (requireFinite3D(costMs, 'ray cost in milliseconds') < 0)
                throw invalidBudget('negative cost');
            if (level === raster)
                return false;
            // The nearest-rank P95 is the 57th smallest of 60 costs. It exceeds the limit exactly when
            // at least four measurements exceed it. Count those instead of allocating and sorting a sample array.
            if (costMs > budgetMs)
                over++;
            if (++count < windowSize)
                return false;
            slowWindows = over > tolerated ? slowWindows + 1 : 0;
            count = over = 0;
            if (slowWindows < 2)
                return false;
            slowWindows = 0;
            level++;
            reason = 'budget';
            return true;
        },
        fail() {
            if (level === raster)
                return;
            level = raster;
            reason = 'failed';
        }
    };
    return Object.freeze(budget);
}
