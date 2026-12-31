// SPDX-License-Identifier: Apache-2.0
// A World3D game in a page from one call: the backend chosen from the address or the device, an Engine on a
// World3D host, a renderer set up for a picture quality, a frame loop, and a drawing resolution that follows the
// frame rate. Each piece is made the way its own module makes it, and one dispose ends them all.
import { createEngine } from '@egret/engine';
import { World3DError } from '../../rendering/world3d/core3D.js';
import { createWorld3DHost, startWorld3DLoop } from './host3D.js';
import { AdaptiveFrame3D, adaptiveViews3D } from './adaptiveFrame3D.js';
import { PostDemand3D, setDynamicScale3D } from './postPlan3D.js';
import { World3DView } from './World3DView.js';
import { suspendProbePost3D } from './probe3D.js';
import { setDetailTier3D } from '../../rendering/world3d/detail3D.js';
import { createAdaptiveQuality3D } from './adaptiveQuality3D.js';
import { readDeviceMemory } from '../shared/memoryPressure.js';
// Reuse the same timing policy from the existing native host helper. The browser entry exports stay unchanged.
export { createAdaptiveQuality3D, setDetailTier3D };
export { detailMaterial3D, detailMip3D, detailTexture3D, detailShadowTier3D } from '../../rendering/world3d/detail3D.js';
export { reflectionInterval3D, reflectionRevision3D, reflectionGuard3D } from '../../rendering/world3d/Water3D.js';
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
 * rendering or touch input, `medium` for 4 GB of memory or less, and `high` otherwise.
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
    if (coarse)
        return 'low';
    const memory = hints.deviceMemory ?? readDeviceMemory();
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
    return resolutionTiming(options).controller;
}
function resolutionTiming(options = {}) {
    const min = options.min ?? 0.6, max = options.max ?? 1, step = options.step ?? 0.15, lowFps = options.lowFps ?? 45, highFps = options.highFps ?? 57, downAfter = options.downAfter ?? 1.5, upAfter = options.upAfter ?? 6;
    const numbers = [min, max, step, lowFps, highFps, downAfter, upAfter];
    if (!numbers.every(n => typeof n === 'number' && Number.isFinite(n) && n > 0) || min > max || lowFps >= highFps)
        throw new World3DError('WORLD3D_INPUT_INVALID', 'dynamic resolution');
    let scale = max, fps = 60, slow = 0, fast = 0;
    const interrupt = () => {
        fps = 60;
        slow = fast = 0;
    };
    const controller = {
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
            interrupt();
        }
    };
    return { controller, interrupt };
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
/**
 * Draw one static loading picture before starting the game loop. Size the renderer, set the camera aspect
 * and populate the scene first. Keep them exclusive until this promise settles. This uploads real resources
 * and can change the canvas, render history and counters. It does not call game updates or advance a clock.
 * WebGPU also waits for submitted queue work. WebGL2 only confirms submission. Neither confirms scan-out.
 * Returns false on cancellation, device replacement or a failed draw. Cancellation cannot undo submitted work.
 * Errors from compilation, drawing or the queue propagate to the caller.
 */
export async function prepareFirstFrame3D(renderer, scene, camera, signal) {
    if (signal?.aborted)
        return false;
    const gpu = renderer;
    const device = gpu.device;
    const current = () => !signal?.aborted && gpu.device === device;
    // An unsupported async compiler still permits a normal draw during loading.
    await renderer.preparePipelines?.(scene, camera);
    if (!current() || !renderer.render(scene, camera))
        return false;
    if (device)
        await device.queue.onSubmittedWorkDone();
    return current();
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
    // An option of the 2D game that a 3D picture does not follow: refused, so that it is not taken for one that works.
    if (options.orientation !== undefined)
        throw new World3DError('WORLD3D_INPUT_INVALID', 'orientation');
    const asked = options.backend ?? pickWorld3DBackend(options.query);
    if (asked !== 'webgl2' && asked !== 'webgpu')
        throw new World3DError('WORLD3D_INPUT_INVALID', 'backend');
    const askedQuality = options.quality ?? 'auto';
    if (askedQuality !== 'auto' && !isQuality(askedQuality))
        throw new World3DError('WORLD3D_INPUT_INVALID', 'quality');
    const fromAddress = askedQuality === 'auto' ? params(options.query)?.get('quality') : undefined;
    const fixed = askedQuality !== 'auto'
        ? askedQuality
        : isQuality(fromAddress)
            ? fromAddress
            : isQuality(options.storedQuality)
                ? options.storedQuality
                : undefined;
    const page = 'ownerDocument' in canvas ? canvas.ownerDocument : undefined;
    const software = fixed === undefined && isSoftwareRendered3D(page);
    const coarse = fixed === undefined && globalThis.matchMedia?.('(pointer: coarse)').matches === true;
    const memory = readDeviceMemory();
    let quality = fixed ?? pickWorld3DQuality({ query: '', softwareRenderer: software, coarsePointer: coarse });
    // Explicit settings own their policy. A touch screen starts conservatively.
    // A small browser window says nothing about the speed of its graphics device.
    const useDisplayTime = options.dynamicResolution === undefined || options.dynamicResolution === true;
    const automatic = fixed === undefined && !software && useDisplayTime;
    const ceiling = memory !== undefined && memory <= 4 ? 'medium' : 'high';
    let adaptation = automatic
        ? createAdaptiveQuality3D(coarse || mobileAppleWebKit3D(canvas) ? 'mobile' : 'desktop', quality, ceiling)
        : undefined;
    const preset = WORLD3D_QUALITY_PRESETS[quality];
    const timing = options.dynamicResolution === false
        ? undefined
        : resolutionTiming(options.dynamicResolution === true ? {} : options.dynamicResolution);
    const resolution = timing?.controller;
    const costs = automatic ? new AdaptiveFrame3D() : undefined;
    const effectsTier = () => adaptation?.effects ?? quality;
    const scale = () => adaptation?.scale ?? resolution?.scale ?? 1;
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
    const postDemand = new PostDemand3D();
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
    // An explicit write, even of the current value, takes ownership of that switch. Only install
    // accessors on this app's own newly created settings, before exposing them to the game.
    if (adaptation) {
        setDetailTier3D(renderer, quality);
        const post = renderer.postProcess;
        const originalLevels = post.bloomLevels;
        let authoredLevels;
        Object.defineProperty(post, 'bloomLevels', {
            enumerable: true,
            configurable: true,
            get: () => authoredLevels ??
                (!adaptation || effectsTier() === 'high' ? originalLevels : effectsTier() === 'medium' ? 3 : 2),
            set: (value) => {
                authoredLevels = value;
            }
        });
        const follow = (owner, key, setting) => {
            let authored;
            Object.defineProperty(owner, key, {
                enumerable: true,
                configurable: true,
                get: () => authored ?? WORLD3D_QUALITY_PRESETS[setting === 'shadows' ? quality : effectsTier()][setting],
                set: (value) => {
                    authored = value;
                }
            });
            return () => authored === true;
        };
        follow(renderer, 'shadowsEnabled', 'shadows');
        const effects = ['bloom', 'ssao', 'fxaa', 'msaa'].map(key => follow(post, key, key));
        // Authored passes can keep the chain on. Strength values alone wait for the preset, as in Wing.
        let enabled;
        let captures = 0;
        suspendProbePost3D.set(renderer, () => {
            captures++;
            return () => {
                captures--;
            };
        });
        Object.defineProperty(post, 'enabled', {
            enumerable: true,
            configurable: true,
            get: () => captures === 0 &&
                (enabled ??
                    (WORLD3D_QUALITY_PRESETS[effectsTier()].post ||
                        post.custom !== undefined ||
                        post.dof ||
                        post.outlineLayers !== 0 ||
                        postDemand.needsChain(post) ||
                        effects.some(active => active()))),
            set: (value) => {
                enabled = value;
            }
        });
    }
    let view, loop, disposed = false;
    const fail = (cause) => {
        if (!options.onError)
            throw cause;
        options.onError(cause);
    };
    const resize = (camera) => {
        const dpr = typeof devicePixelRatio === 'number' ? devicePixelRatio : 1;
        // With the scene drawn smaller than the output anyway, its size gives way and the canvas keeps every pixel.
        const inside = postDemand.scalesInside(renderer.postProcess);
        setDynamicScale3D(renderer.postProcess, inside ? scale() : 1);
        const ratio = Math.min(dpr, WORLD3D_QUALITY_PRESETS[quality].pixelRatio) * (inside ? 1 : scale());
        renderer.resizeToDisplaySize(ratio);
        const drawn = renderer.renderSize ?? renderer.canvas;
        if (drawn.height > 0)
            camera.aspect = drawn.width / drawn.height;
    };
    // Sample the source clock once per drawn frame. Gameplay ticks can be stretched, skipped or
    // split by time scaling. Pauses, device loss and changes of view break the sample window.
    let previous;
    let lastScene;
    let lastCamera;
    let lastWidth = 0, lastHeight = 0, lastUpdate = 0, lastSubmit = 0;
    const interrupt = () => {
        previous = undefined;
        lastScene = undefined;
        lastCamera = undefined;
        costs?.reset();
        adaptation?.reset();
        timing?.interrupt();
    };
    const source = {
        clock: engine.clock,
        advanceTime(seconds) {
            const current = view;
            const frame = renderer.info.frame;
            costs?.begin();
            const tick = engine.advanceTime(seconds);
            if (!tick ||
                !current ||
                current !== view ||
                current.paused ||
                !loop ||
                page?.hidden ||
                (adaptation && !costs?.drawn) ||
                renderer.info.frame === frame) {
                interrupt();
                return;
            }
            // Use the CSS presentation size only to discard resize transients.
            // Reading the backing size here would also discard our own adjustments.
            const width = 'clientWidth' in canvas ? canvas.clientWidth : 0;
            const height = 'clientHeight' in canvas ? canvas.clientHeight : 0;
            const update = costs?.updateMs ?? 0, submit = costs?.submitMs ?? 0;
            if (lastScene !== current.scene || lastCamera !== current.camera || width !== lastWidth || height !== lastHeight)
                interrupt();
            if (previous !== undefined) {
                const delta = seconds - previous;
                if (!adaptation)
                    resolution?.update(delta);
                else {
                    // RAF spacing includes the work performed by the preceding frame.
                    const gpu = costs?.poll(renderer, seconds, adaptation.needsGpuSample);
                    const next = adaptation.update(delta, lastUpdate, lastSubmit, gpu, costs?.postBound);
                    if (next !== quality) {
                        quality = next;
                        setDetailTier3D(renderer, quality);
                    }
                }
            }
            previous = seconds;
            lastScene = current.scene;
            lastWidth = width;
            lastHeight = height;
            lastCamera = current.camera;
            lastUpdate = update;
            lastSubmit = submit;
        }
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
        get qualityStats() {
            return adaptation?.stats;
        },
        get resolutionScale() {
            return scale();
        },
        get view() {
            return view;
        },
        setQuality(next) {
            if (!isQuality(next))
                throw new World3DError('WORLD3D_INPUT_INVALID', 'quality');
            interrupt();
            if (view)
                adaptiveViews3D.delete(view);
            adaptation = undefined;
            setDetailTier3D(renderer, 'high');
            quality = next;
            apply(WORLD3D_QUALITY_PRESETS[next]);
            resolution?.reset();
        },
        show(scene, camera, show = {}) {
            if (disposed)
                throw new World3DError('WORLD3D_DISPOSED', 'app');
            if (view)
                adaptiveViews3D.delete(view);
            view?.dispose();
            interrupt();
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
                    // Custom resolution policies retain their old tick contract. In a manually driven
                    // view there is no display interval to infer from a scaled simulation step.
                    if (!useDisplayTime || (!loop && engine.clock.timeScale === 1))
                        resolution?.update(deltaSeconds);
                    resize(created.camera);
                    show.onUpdate?.(deltaSeconds, elapsedSeconds);
                }
            });
            if (adaptation && costs)
                adaptiveViews3D.set(created, costs);
            view = created;
            app.start();
            return created;
        },
        start() {
            if (disposed)
                throw new World3DError('WORLD3D_DISPOSED', 'app');
            loop ??= startWorld3DLoop(useDisplayTime ? source : engine, cause => {
                loop = undefined;
                interrupt();
                fail(cause);
            }, options.onLoopTiming === undefined ? {} : { onFrameTiming: options.onLoopTiming });
        },
        stop() {
            loop?.dispose();
            loop = undefined;
            interrupt();
        },
        dispose() {
            if (disposed)
                return;
            disposed = true;
            setDetailTier3D(renderer, 'high');
            app.stop();
            if (view)
                adaptiveViews3D.delete(view);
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
