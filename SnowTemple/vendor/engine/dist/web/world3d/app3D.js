// SPDX-License-Identifier: Apache-2.0
// A World3D game in a page from one call: the backend chosen from the address or the device, an Engine on a
// World3D host, a renderer set up for a picture quality, a frame loop, and a drawing resolution that follows the
// frame rate. Each piece is made the way its own module makes it, and one dispose ends them all.
import { createEngine } from '@egret/engine';
import { World3DError } from '../../rendering/world3d/core3D.js';
import { createWorld3DHost, startWorld3DLoop } from './host3D.js';
import { World3DView } from './World3DView.js';
/**
 * The three qualities. A phone gets `low`, a desktop `high`; `medium` sits between for weaker computers. `high`
 * smooths edges by multisampling the scene, `medium` by FXAA, which costs far less memory and blurs a little.
 */
export const WORLD3D_QUALITY_PRESETS = Object.freeze({
    low: Object.freeze({
        pixelRatio: 1,
        antialias: false,
        shadows: false,
        shadowAtlasSize: 1024,
        post: false,
        bloom: false,
        ssao: false,
        fxaa: false,
        msaa: false
    }),
    medium: Object.freeze({
        pixelRatio: 1.5,
        antialias: true,
        shadows: true,
        shadowAtlasSize: 2048,
        post: true,
        bloom: true,
        ssao: false,
        fxaa: true,
        msaa: false
    }),
    high: Object.freeze({
        pixelRatio: 2,
        antialias: true,
        shadows: true,
        shadowAtlasSize: 4096,
        post: true,
        bloom: true,
        ssao: true,
        fxaa: false,
        msaa: true
    })
});
const QUALITIES = ['low', 'medium', 'high'];
const isQuality = (value) => typeof value === 'string' && QUALITIES.includes(value);
const params = (query) => {
    if (query instanceof URLSearchParams)
        return query;
    if (typeof query === 'string')
        return new URLSearchParams(query);
    const search = globalThis.location?.search;
    return typeof search === 'string' ? new URLSearchParams(search) : undefined;
};
/**
 * The picture quality for this device: the address's `quality`, then a stored choice, then `low` for software
 * rendering, a finger or a window shorter than 600 pixels, `medium` for 4 GB of memory or less, and `high` otherwise.
 */
export function pickWorld3DQuality(hints = {}) {
    const asked = params(hints.query)?.get('quality');
    if (isQuality(asked))
        return asked;
    if (isQuality(hints.stored))
        return hints.stored;
    const g = globalThis;
    // Drawn by the processor, every effect is paid for many times over.
    if (hints.softwareRenderer === true)
        return 'low';
    const coarse = hints.coarsePointer ?? g.matchMedia?.('(pointer: coarse)').matches ?? false;
    const shortSide = hints.shortSide ?? Math.min(g.innerWidth ?? 1200, g.innerHeight ?? 800);
    if (coarse || shortSide < 600)
        return 'low';
    const memory = hints.deviceMemory ?? g.navigator?.deviceMemory;
    if (typeof memory === 'number' && memory <= 4)
        return 'medium';
    return 'high';
}
/**
 * Whether WebGL here is drawn by software (SwiftShader, llvmpipe and the like), as in a headless browser, a virtual
 * machine or a page whose graphics card is blocked. It asks a throwaway context for its renderer's name.
 */
export function isSoftwareRendered3D(document = globalThis.document) {
    try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl)
            return false;
        const info = gl.getExtension('WEBGL_debug_renderer_info');
        const name = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /swiftshader|llvmpipe|softpipe|software/i.test(name);
    }
    catch {
        return false;
    }
}
/** The backend asked for by the address (`backend=webgpu`), or `fallback`. */
export function pickWorld3DBackend(query, fallback = 'webgl2') {
    const asked = params(query)?.get('backend');
    return asked === 'webgpu' || asked === 'webgl2' ? asked : fallback;
}
/** Makes a resolution scale that drops when frames are slow and rises when they are fast. */
export function createDynamicResolution3D(options = {}) {
    const min = options.min ?? 0.6, max = options.max ?? 1, step = options.step ?? 0.15, lowFps = options.lowFps ?? 45, highFps = options.highFps ?? 57, downAfter = options.downAfter ?? 1.5, upAfter = options.upAfter ?? 6;
    const numbers = [min, max, step, lowFps, highFps, downAfter, upAfter];
    if (!numbers.every(n => typeof n === 'number' && Number.isFinite(n) && n > 0) || min > max || lowFps >= highFps)
        throw new World3DError('WORLD3D_INPUT_INVALID', 'dynamic resolution');
    let scale = max, fps = 60, slow = 0, fast = 0;
    return {
        get scale() {
            return scale;
        },
        get fps() {
            return fps;
        },
        update(deltaSeconds) {
            // A frame of zero or of a hidden tab says nothing about the device.
            if (!(deltaSeconds > 0) || deltaSeconds > 0.5)
                return scale;
            fps += (1 / deltaSeconds - fps) * 0.05;
            slow = fps < lowFps ? slow + deltaSeconds : 0;
            fast = fps > highFps ? fast + deltaSeconds : 0;
            if (slow >= downAfter && scale > min) {
                scale = Math.max(min, scale - step);
                slow = 0;
            }
            else if (fast >= upAfter && scale < max) {
                scale = Math.min(max, scale + step);
                fast = 0;
            }
            return scale;
        },
        reset() {
            scale = max;
            fps = 60;
            slow = fast = 0;
        }
    };
}
// Only an actual page canvas uses this browser compositor presentation policy.
function mobileAppleWebKit3D(canvas) {
    if (!('ownerDocument' in canvas))
        return false;
    const nav = globalThis.navigator;
    if (!nav?.userAgent?.includes('AppleWebKit/'))
        return false;
    if (/\b(?:iPhone|iPad|iPod)\b/.test(nav.userAgent))
        return true;
    return nav.userAgent.includes('Macintosh') && (nav.maxTouchPoints ?? 0) > 1;
}
/** How long a WebGPU request waits for the browser's adapter, and again for the renderer's device, before WebGL2 draws. */
const WEBGPU_WAIT_MS = 3000;
/**
 * How a lost WebGPU device is replaced: up to three requests for another, the later ones after these waits, and no
 * more than three losses within a minute before the app stops asking and tells `onError`.
 */
const WEBGPU_RESTORE = Object.freeze({ retryMs: [250, 1000], losses: 3, windowMs: 60000 });
/** The value of `work`, or `late` when it has not settled within `milliseconds`. */
async function within(work, milliseconds, late) {
    let timer;
    try {
        return await Promise.race([
            work,
            new Promise(resolve => (timer = setTimeout(() => resolve(late), milliseconds)))
        ]);
    }
    finally {
        clearTimeout(timer);
    }
}
/**
 * Whether the browser gives a WebGPU adapter within `WEBGPU_WAIT_MS`. Reading `navigator.gpu` is asked too, since a
 * page may have a getter there that throws; a page whose adapter never comes draws with WebGL2 rather than waiting.
 */
async function hasWebGPUAdapter(powerPreference) {
    try {
        const gpu = globalThis
            .navigator?.gpu;
        if (!gpu || typeof gpu.requestAdapter !== 'function')
            return false;
        const options = powerPreference && powerPreference !== 'default' ? { powerPreference } : undefined;
        const adapter = await within(gpu.requestAdapter(options), WEBGPU_WAIT_MS, null);
        return adapter !== null && adapter !== undefined;
    }
    catch {
        return false;
    }
}
/**
 * Failures of making a WebGPU renderer that come before it asks the canvas for a context, which leave the canvas free
 * for WebGL2: no WebGPU, no adapter, no device, or no context given. A device that is not given in time is one too.
 */
const WEBGPU_NOT_IN_TIME = Symbol('webgpu not in time');
const failedBeforeCanvas3D = (cause) => cause === WEBGPU_NOT_IN_TIME || (cause instanceof World3DError && cause.code === 'WORLD3D_CONTEXT_UNAVAILABLE');
/**
 * Starts a World3D game on `canvas`: an Engine, a renderer for the chosen backend and quality, and a frame loop.
 * Call `show(scene, camera)` to draw. `dispose()` ends the loop, the view, the renderer and the Engine.
 */
export async function createWorld3DApp(canvas, options = {}) {
    if (typeof canvas !== 'object' || canvas === null)
        throw new World3DError('WORLD3D_INPUT_INVALID', 'canvas');
    if (typeof options !== 'object' ||
        options === null ||
        (options.onLoopTiming !== undefined && typeof options.onLoopTiming !== 'function'))
        throw new World3DError('WORLD3D_INPUT_INVALID', 'options');
    if (options.presentationResize !== undefined &&
        options.presentationResize !== 'direct' &&
        options.presentationResize !== 'stable' &&
        options.presentationResize !== 'auto')
        throw new World3DError('WORLD3D_INPUT_INVALID', 'presentation resize');
    const asked = options.backend ?? pickWorld3DBackend(options.query);
    if (asked !== 'webgl2' && asked !== 'webgpu')
        throw new World3DError('WORLD3D_INPUT_INVALID', 'backend');
    const askedQuality = options.quality ?? 'auto';
    if (askedQuality !== 'auto' && !isQuality(askedQuality))
        throw new World3DError('WORLD3D_INPUT_INVALID', 'quality');
    let quality = askedQuality === 'auto'
        ? pickWorld3DQuality({
            ...(options.query === undefined ? {} : { query: options.query }),
            ...(options.storedQuality === undefined ? {} : { stored: options.storedQuality }),
            softwareRenderer: isSoftwareRendered3D('ownerDocument' in canvas ? canvas.ownerDocument : undefined)
        })
        : askedQuality;
    const preset = WORLD3D_QUALITY_PRESETS[quality];
    const resolution = options.dynamicResolution === false
        ? undefined
        : createDynamicResolution3D(options.dynamicResolution === true ? {} : options.dynamicResolution);
    let backend = asked === 'webgpu' && (await hasWebGPUAdapter(options.powerPreference)) ? 'webgpu' : 'webgl2';
    const common = {
        canvas,
        antialias: preset.antialias,
        shadows: preset.shadows,
        shadowAtlasSize: preset.shadowAtlasSize,
        ...(options.toneMapping === undefined ? {} : { toneMapping: options.toneMapping }),
        ...(options.exposure === undefined ? {} : { exposure: options.exposure })
    };
    const engine = await createEngine({ host: createWorld3DHost(canvas) });
    let renderer;
    // Set once the app is made: asks for another device after the WebGPU renderer's is lost.
    let restoreDevice;
    try {
        let made;
        // A WebGPU renderer that comes after the wait is used if WebGL2 has not taken the canvas yet, and ended if it has.
        const late = { abandoned: false };
        if (backend === 'webgpu') {
            const { createWebGPURenderer3D } = await import('./WebGPURenderer3D.js');
            const making = createWebGPURenderer3D({
                ...common,
                ...(options.powerPreference && options.powerPreference !== 'default'
                    ? { powerPreference: options.powerPreference }
                    : {}),
                onDeviceLost(message) {
                    options.onDeviceLost?.(message);
                    restoreDevice?.();
                }
            });
            making.then(renderer => {
                if (late.abandoned)
                    renderer.dispose();
                else
                    late.renderer = renderer;
            }, () => undefined);
            try {
                const result = await within(making, WEBGPU_WAIT_MS, WEBGPU_NOT_IN_TIME);
                // Once WebGL2 has the canvas, a device that comes later finds no WebGPU context and the renderer that asked for
                // it destroys it.
                if (result === WEBGPU_NOT_IN_TIME)
                    throw WEBGPU_NOT_IN_TIME;
                made = result;
            }
            catch (cause) {
                // A WebGPU request falls back to WebGL2 while the canvas is free for it; after that the failure is told.
                if (!failedBeforeCanvas3D(cause))
                    throw cause;
                backend = 'webgl2';
            }
        }
        if (made === undefined) {
            const { createWebGL2Renderer3D } = await import('./WebGL2Renderer3D.js');
            if (late.renderer !== undefined) {
                // The WebGPU renderer came while that module loaded: it has the canvas, and draws after all.
                made = late.renderer;
                backend = 'webgpu';
            }
            else {
                // WebGL2 takes the canvas now, with no wait between; a WebGPU renderer that still comes is ended.
                late.abandoned = true;
                made = createWebGL2Renderer3D({
                    ...common,
                    presentationResize: options.presentationResize === undefined || options.presentationResize === 'auto'
                        ? mobileAppleWebKit3D(canvas)
                            ? 'stable'
                            : 'direct'
                        : options.presentationResize,
                    ...(options.powerPreference ? { powerPreference: options.powerPreference } : {}),
                    ...(options.onDeviceLost ? { onContextLost: () => options.onDeviceLost('context lost') } : {})
                });
            }
        }
        renderer = made;
    }
    catch (cause) {
        await engine.dispose();
        throw cause;
    }
    const scope = engine.createScope();
    scope.use(renderer);
    const apply = (next) => {
        renderer.shadowsEnabled = next.shadows;
        const post = renderer.postProcess;
        post.enabled = next.post;
        post.bloom = next.bloom;
        post.ssao = next.ssao;
        post.fxaa = next.fxaa;
        post.msaa = next.msaa;
    };
    apply(preset);
    let view, loop, disposed = false;
    const fail = (cause) => {
        if (!options.onError)
            throw cause;
        options.onError(cause);
    };
    const resize = (camera) => {
        const dpr = typeof devicePixelRatio === 'number' ? devicePixelRatio : 1;
        const ratio = Math.min(dpr, WORLD3D_QUALITY_PRESETS[quality].pixelRatio) * (resolution?.scale ?? 1);
        renderer.resizeToDisplaySize(ratio);
        const drawn = renderer.renderSize ?? renderer.canvas;
        if (drawn.height > 0)
            camera.aspect = drawn.width / drawn.height;
    };
    const app = {
        engine,
        scope,
        renderer,
        backend,
        fellBack: asked === 'webgpu' && backend === 'webgl2',
        get quality() {
            return quality;
        },
        get resolutionScale() {
            return resolution?.scale ?? 1;
        },
        get view() {
            return view;
        },
        setQuality(next) {
            if (!isQuality(next))
                throw new World3DError('WORLD3D_INPUT_INVALID', 'quality');
            quality = next;
            apply(WORLD3D_QUALITY_PRESETS[next]);
            resolution?.reset();
        },
        show(scene, camera, show = {}) {
            if (disposed)
                throw new World3DError('WORLD3D_DISPOSED', 'app');
            view?.dispose();
            resolution?.reset();
            const created = new World3DView(engine, scope, {
                renderer,
                scene,
                camera,
                autoResize: false,
                ...(show.mixers ? { mixers: show.mixers } : {}),
                ...(show.controls ? { controls: show.controls } : {}),
                ...(show.onFrameTiming === undefined ? {} : { onFrameTiming: show.onFrameTiming }),
                ...(options.onError ? { onError: options.onError } : {}),
                onUpdate(deltaSeconds, elapsedSeconds) {
                    resolution?.update(deltaSeconds);
                    resize(created.camera);
                    show.onUpdate?.(deltaSeconds, elapsedSeconds);
                }
            });
            view = created;
            app.start();
            return created;
        },
        start() {
            if (disposed)
                throw new World3DError('WORLD3D_DISPOSED', 'app');
            loop ??= startWorld3DLoop(engine, cause => {
                loop = undefined;
                fail(cause);
            }, options.onLoopTiming === undefined ? {} : { onFrameTiming: options.onLoopTiming });
        },
        stop() {
            loop?.dispose();
            loop = undefined;
        },
        dispose() {
            if (disposed)
                return;
            disposed = true;
            app.stop();
            view?.dispose();
            view = undefined;
            // Closing the Engine closes its scopes, which dispose the renderer.
            void engine.dispose();
        }
    };
    if (backend === 'webgpu') {
        // The frame loop and the view go on through a loss: frames are refused until the renderer has another device.
        const gpu = renderer, losses = [];
        const tell = (cause) => {
            if (options.onError)
                options.onError(cause);
            else
                queueMicrotask(() => {
                    throw cause;
                });
        };
        const attempt = (tries) => {
            gpu.restoreDevice().catch((cause) => {
                // Ended, or given a device by another call meanwhile.
                if (disposed || !gpu.isDeviceLost)
                    return;
                const wait = WEBGPU_RESTORE.retryMs[tries];
                if (wait !== undefined)
                    setTimeout(() => !disposed && gpu.isDeviceLost && attempt(tries + 1), wait);
                else
                    tell(new World3DError('WORLD3D_CONTEXT_LOST', 'webgpu device could not be replaced', cause));
            });
        };
        restoreDevice = () => {
            if (disposed)
                return;
            const now = performance.now();
            while (losses.length > 0 && now - losses[0] > WEBGPU_RESTORE.windowMs)
                losses.shift();
            if (losses.length >= WEBGPU_RESTORE.losses) {
                tell(new World3DError('WORLD3D_CONTEXT_LOST', 'webgpu device lost too often to replace'));
                return;
            }
            losses.push(now);
            attempt(0);
        };
        // A device lost while the app was being made.
        if (gpu.isDeviceLost)
            restoreDevice();
    }
    return app;
}
