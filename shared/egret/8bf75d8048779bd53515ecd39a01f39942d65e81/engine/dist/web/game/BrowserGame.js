// SPDX-License-Identifier: Apache-2.0
// A game in a page from one call: a Host chosen for the browser, an Engine, a scope, pointer and keyboard input and
// a frame loop, each made the way its own entry makes it, and all of them ended by one dispose.
import { EgretError, requestDisplayFrame } from '@egret/runtime';
import { createEngineForProfile, SHARED_FRAME_PROFILE_2D } from '@egret/engine';
import { insufficientWebGPULimit, readWebGPULimits } from '../shared/webgpuLimits.js';
import { createBrowserTextWork } from '../text/browserTextWork.js';
import { createBrowserStaticLayers } from '../shared/browserStaticLayers.js';
import { createGameTextures } from './BrowserGameTextures.js';
import { readBrowserKtx2Options } from '../ktx2/ktx2Textures.js';
import { createGameFrameUsage, heldTooMuch, waitsForRoom } from './browserGameFrameUsage.js';
import { boundsOf } from '../internal/stageQueries.js';
import { createTextRasterCache } from '@egret/engine/text';
import { createGameLabels } from './browserGameLabels.js';
import { createBrowserFrameLoop } from '../loop.js';
import { createBrowserPointerInput } from '../pointer.js';
import { releaseBrowserPointerHost } from '../input/BrowserPointerInput.js';
import { createBrowserKeyboardInput } from '../keyboard.js';
import { createBrowserStatsPanel } from './BrowserStatsPanel.js';
import { planScreen } from '../screen.js';
import { canvasTurn, stagePoint, uprightSize } from '../shared/canvasTurn.js';
import { fitGameCanvas } from './browserGameScreen.js';
import { framePixels } from './browserGameDensity.js';
const GAME_FITS = [
    'none',
    'contain',
    'cover',
    'stretch',
    'expand',
    'fixedWidth',
    'fixedHeight',
    'fixedNarrow',
    'fixedWide'
];
/** The fits of which the stage follows the plan of the screen, its size included. */
const plannedFit = (fit) => fit === 'none' || fit === 'cover' || fit === 'stretch' ? undefined : fit;
const invalid = () => new EgretError('BROWSER_GAME_OPTIONS_INVALID');
const whole = (value) => typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
const finite = (value) => typeof value === 'number' && Number.isFinite(value);
/** The most frames a second, as given; what the loop would refuse is refused here, with the game's own code. */
function readFrameRate(value) {
    if (value === undefined || (finite(value) && value >= 10 && value <= 1000))
        return value;
    throw new EgretError('BROWSER_GAME_OPTIONS_INVALID', {
        cause: new Error('frameRate is a number from 10 to 1000 frames a second, or undefined for no limit')
    });
}
// WebKit may discard a one-off frame or stop presenting after a backing resize. Chromium also advertises
// AppleWebKit in its compatibility UA; these presentation policies apply only to WebKit.
function isWebKitBrowser() {
    const userAgent = globalThis.navigator?.userAgent ?? '';
    return /AppleWebKit\//.test(userAgent) && !/(?:Chrome|Chromium|Edg|OPR|SamsungBrowser)\//.test(userAgent);
}
/** How long the picture before a scene of many new images may stay while they are uploaded. */
const LARGE_FRAME_WAIT_MS = 250;
/** How long `'auto'` waits for the browser to give a WebGPU adapter and a device of it before it draws with WebGL2. */
const WEBGPU_WAIT_MS = 3000;
/**
 * Whether WebGPU works here, asked without touching the canvas, which can hold one kind of context only: the page's
 * `navigator.gpu` is read, an adapter is asked for, and a device of it is made, with the features the Host asks for,
 * and destroyed again, all within `WEBGPU_WAIT_MS`. A page without WebGPU or without an adapter has none to use; a read
 * that throws, a request that is refused and a wait that runs out are troubles a game is warned of.
 */
async function probeWebGPU() {
    const trouble = (reason, cause) => ({
        usable: false,
        trouble: cause === undefined ? { reason } : { reason, cause }
    });
    const asked = (async () => {
        let gpu;
        try {
            gpu = globalThis.navigator?.gpu;
        }
        catch (cause) {
            return trouble('reading navigator.gpu threw', cause);
        }
        if (gpu === undefined || gpu === null)
            return { usable: false };
        let adapter;
        try {
            adapter = await gpu.requestAdapter();
        }
        catch (cause) {
            return trouble('the browser refused an adapter', cause);
        }
        if (adapter === undefined || adapter === null)
            return { usable: false };
        let device;
        try {
            // Made as the WebGPU Host makes its own, with each block-compression family the adapter offers, so a device the
            // Host could not make is found here, before the canvas is given to WebGPU.
            const offered = adapter.features;
            const has = typeof offered === 'object' && offered !== null ? offered.has : undefined;
            const requiredFeatures = [
                'texture-compression-astc',
                'texture-compression-bc',
                'texture-compression-etc2'
            ].filter(feature => typeof has === 'function' && has.call(offered, feature) === true);
            device = await adapter.requestDevice({ requiredFeatures });
        }
        catch (cause) {
            return trouble('the browser refused a device', cause);
        }
        if (device === undefined || device === null)
            return trouble('the browser gave no device');
        // A successful request alone does not guarantee the 2D pipeline fits. The canvas is still free here.
        try {
            const insufficient = insufficientWebGPULimit(readWebGPULimits(device.limits));
            if (insufficient)
                throw insufficient;
            return { usable: true };
        }
        catch (cause) {
            return trouble('the WebGPU device did not meet the 2D limits', cause);
        }
        finally {
            // A late device is ours too, even when the wait has already selected WebGL2.
            try {
                device.destroy?.();
            }
            catch {
                /* A device that cannot be destroyed is the browser's to end. */
            }
        }
    })();
    let timer;
    const waited = new Promise(resolve => {
        const late = () => resolve(trouble('the browser gave no adapter and device within ' + WEBGPU_WAIT_MS + ' ms'));
        // The one timer a game starts: this bounded wait, cleared as soon as the browser answers.
        timer = setTimeout(late, WEBGPU_WAIT_MS);
    });
    try {
        return await Promise.race([asked, waited]);
    }
    finally {
        clearTimeout(timer);
    }
}
/**
 * Whether the page has the GPUDevice interface a WebGPU Host reads to watch the device it makes, and to make another
 * when that one is lost. Browsers with WebGPU have it; where it is missing the Host is made without recovery, as before.
 */
function nativeDeviceInterface() {
    try {
        const device = globalThis.GPUDevice;
        if (typeof device !== 'function')
            return false;
        const prototype = device.prototype;
        if (prototype === null || typeof prototype !== 'object')
            return false;
        return (typeof Object.getOwnPropertyDescriptor(prototype, 'lost')?.get === 'function' &&
            typeof Object.getOwnPropertyDescriptor(prototype, 'limits')?.get === 'function');
    }
    catch {
        return false;
    }
}
/**
 * The WebGPU Host's failures that come before it asks the canvas for a context: WebGPU missing, a canvas format it
 * cannot draw to, or no context given. They leave the canvas free for WebGL2. Any later failure, of the adapter, the
 * device, its limits or the pipelines, comes after the canvas holds a WebGPU context for good.
 */
const BEFORE_CANVAS = new Set([
    'WEBGPU_UNAVAILABLE',
    'WEBGPU_FORMAT_UNSUPPORTED',
    'WEBGPU_CONTEXT_UNAVAILABLE'
]);
function failedBeforeCanvas(error) {
    try {
        let cause = error;
        for (let depth = 0; depth < 4 && cause !== null && typeof cause === 'object'; depth++) {
            const code = cause.code;
            if (typeof code === 'string' && code.startsWith('WEBGPU_'))
                return BEFORE_CANVAS.has(code);
            cause = cause.cause;
        }
    }
    catch {
        /* An error that cannot be read is not one the game can fall back from. */
    }
    return false;
}
/** What a game with `backend: 'auto'` is told when WebGPU is present but cannot be used, and WebGL2 draws instead. */
function fellBack(reason, cause) {
    return {
        code: 'BACKEND_FALLBACK',
        message: 'WebGPU could not be used here, so the game draws with WebGL2: ' + reason + '.',
        ...(cause === undefined ? {} : { cause })
    };
}
/** Tells a tool's `globalThis.__egretAgent.warning`, where a page has one, of a warning; what it throws is the tool's. */
function tellAgent(warning) {
    const agent = globalThis.__egretAgent;
    if (typeof agent?.warning !== 'function')
        return;
    try {
        agent.warning(warning);
    }
    catch {
        /* The tool's own failure, not the game's. */
    }
}
/**
 * What a game does with the diagnostics of its Engine. An error the Engine can only report, such as a listener of
 * pointer input that threw, which ends that input, is told as a failure of the loop is: to `onError`, or to the page,
 * where the console shows it. Without this it was told to no one, and the game went on without its input.
 */
export function gameDiagnostics(onError, passing) {
    return diagnostic => {
        // A failure the game recovers from by itself, such as a frame refused while the Host restores its device, is not told.
        if (diagnostic.severity !== 'error' || passing?.(diagnostic) === true)
            return;
        tellError(onError, diagnostic.cause ?? new EgretError(diagnostic.code));
    };
}
/** Tells an error the game can only report: to `onError`, or to the page, where the console shows it. */
function tellError(onError, error) {
    if (onError !== undefined) {
        onError(error);
        return;
    }
    const tell = globalThis.reportError;
    if (typeof tell === 'function')
        tell(error);
    // A page without reportError still shows a promise that nothing handled.
    else
        void Promise.reject(error);
}
/**
 * Tells what a listener of the game threw, as `tellError` does, and never throws itself, so that the other listeners
 * and the game go on: when `onError` throws as well, the page is told of both, as the screen stack tells them.
 */
function tellListenerError(onError, error) {
    const page = (what) => {
        try {
            tellError(undefined, what);
        }
        catch {
            // Nothing is left to tell.
        }
    };
    if (onError === undefined)
        return page(error);
    try {
        onError(error);
    }
    catch (again) {
        page(error);
        page(again);
    }
}
/**
 * The options of a game, read in the order they always were and refused together with `BROWSER_GAME_OPTIONS_INVALID`
 * before anything is made. The plan of the stage is refused here too, when the portrait size or the insets are not
 * valid; each plan reads the options it needs again.
 */
function readGameOptions(options) {
    if (options === null || typeof options !== 'object')
        throw invalid();
    const { canvas, width, height, update, onError, onWarning, onFrameTiming } = options;
    const asked = options.backend ?? 'auto', clearColor = options.clearColor ?? 0, clearAlpha = options.clearAlpha ?? 1, blendSpace = options.blendSpace ?? 'linear', enableEffects = options.effects ?? false, renderMode = options.renderMode ?? 'continuous', webgl2MaxPendingFrames = options.webgl2MaxPendingFrames;
    const deviceRatio = () => {
        const ratio = Number(globalThis.devicePixelRatio);
        return ratio > 0 && Number.isFinite(ratio) ? ratio : 1;
    };
    const wholeScale = options.wholeScale ?? false, pixelRatio = options.pixelRatio ?? (wholeScale ? 1 : Math.min(deviceRatio(), 2));
    if (canvas === null ||
        typeof canvas !== 'object' ||
        typeof canvas.getBoundingClientRect !== 'function' ||
        !whole(width) ||
        !whole(height) ||
        (asked !== 'auto' && asked !== 'webgpu' && asked !== 'webgl2') ||
        typeof pixelRatio !== 'number' ||
        !(pixelRatio > 0) ||
        !Number.isFinite(pixelRatio) ||
        !Number.isInteger(clearColor) ||
        clearColor < 0 ||
        clearColor > 0xffffff ||
        typeof clearAlpha !== 'number' ||
        !(clearAlpha >= 0 && clearAlpha <= 1) ||
        (blendSpace !== 'linear' && blendSpace !== 'srgb') ||
        typeof enableEffects !== 'boolean' ||
        (renderMode !== 'continuous' && renderMode !== 'on-demand') ||
        (webgl2MaxPendingFrames !== undefined && webgl2MaxPendingFrames !== 1 && webgl2MaxPendingFrames !== 2) ||
        (options.textWorkBudgetMs !== undefined &&
            (!Number.isFinite(options.textWorkBudgetMs) || options.textWorkBudgetMs <= 0 || options.textWorkBudgetMs > 16)) ||
        (options.textWorkBudgetWhen !== undefined &&
            (options.textWorkBudgetMs === undefined || typeof options.textWorkBudgetWhen !== 'function')) ||
        (options.webgl2PageBatching !== undefined &&
            options.webgl2PageBatching !== 'single-page' &&
            options.webgl2PageBatching !== 'multi-page') ||
        (options.webgl2Sampling !== undefined &&
            options.webgl2Sampling !== 'exact' &&
            options.webgl2Sampling !== 'hardware') ||
        (options.uiScale !== undefined && (plannedFit(options.fit ?? 'none') === undefined || wholeScale)) ||
        (update !== undefined && typeof update !== 'function') ||
        (onError !== undefined && typeof onError !== 'function') ||
        (options.beforeRender !== undefined && typeof options.beforeRender !== 'function') ||
        (options.afterFrame !== undefined && typeof options.afterFrame !== 'function') ||
        (onFrameTiming !== undefined && typeof onFrameTiming !== 'function') ||
        (options.measureSharedFrames !== undefined && typeof options.measureSharedFrames !== 'boolean') ||
        (options.renderRetry !== undefined &&
            (options.renderRetry === null ||
                typeof options.renderRetry !== 'object' ||
                !Number.isSafeInteger(options.renderRetry.maxConsecutive) ||
                options.renderRetry.maxConsecutive < 1 ||
                options.renderRetry.maxConsecutive > 8 ||
                typeof options.renderRetry.shouldRetry !== 'function')) ||
        (onWarning !== undefined && typeof onWarning !== 'function') ||
        [options.pointer, options.keyboard, options.hover, options.autoStart, options.stats, options.staticLayers].some(flag => flag !== undefined && typeof flag !== 'boolean') ||
        (options.inputMaxNodes !== undefined &&
            (!Number.isInteger(options.inputMaxNodes) || options.inputMaxNodes < 1 || options.inputMaxNodes > 65536)) ||
        !GAME_FITS.includes(options.fit ?? 'none') ||
        (options.orientation !== undefined && !['any', 'portrait', 'landscape'].includes(options.orientation)) ||
        typeof wholeScale !== 'boolean' ||
        (wholeScale && (plannedFit(options.fit ?? 'none') === undefined || pixelRatio !== 1)) ||
        (options.fitTo !== undefined && (options.fitTo === null || typeof options.fitTo !== 'object')))
        throw invalid();
    const frameRate = readFrameRate(options.frameRate);
    let ktx2;
    try {
        ktx2 = readBrowserKtx2Options(options.ktx2);
    }
    catch (cause) {
        throw new EgretError('BROWSER_GAME_OPTIONS_INVALID', { cause });
    }
    const planFor = (box, insets) => planScreen({
        box,
        design: { width, height },
        ...(options.portrait === undefined ? {} : { portrait: options.portrait }),
        fit: plannedFit(options.fit ?? 'none') ?? 'contain',
        ...(wholeScale ? { wholeScale, pixelRatio: deviceRatio() } : {}),
        ...(insets === undefined ? {} : { insets }),
        ...(options.uiScale === undefined ? {} : { uiScale: options.uiScale })
    });
    try {
        planFor({ width, height }, options.insets);
    }
    catch {
        throw invalid();
    }
    return {
        canvas,
        width,
        height,
        update,
        onError,
        onWarning,
        onFrameTiming,
        asked,
        clearColor,
        clearAlpha,
        blendSpace,
        enableEffects,
        renderMode,
        webgl2MaxPendingFrames,
        frameRate,
        wholeScale,
        pixelRatio,
        planFor,
        ktx2
    };
}
/**
 * Makes a game ready to draw: `await createBrowserGame({ canvas, width, height, update })`, then add display objects
 * to `game.stage`. Everything it makes is what the separate entries make; a game that outgrows it takes them apart.
 */
export async function createBrowserGame(options) {
    const started = performance.now();
    const { canvas, width, height, update, onError, onWarning, onFrameTiming, asked, clearColor, clearAlpha, blendSpace, enableEffects, renderMode, webgl2MaxPendingFrames, frameRate, wholeScale, pixelRatio, planFor, ktx2 } = readGameOptions(options);
    let screen = planFor({ width, height });
    let redrawAfterMemory;
    let memoryShort, copiesShort;
    let shaderFailed;
    // Measure the selected module and native host separately. Neither needs to load the other backend.
    const open = async (chosen) => {
        const opening = performance.now();
        let moduleReady = opening;
        const host = chosen === 'webgpu'
            ? await import('../webgpu.js').then(module => {
                moduleReady = performance.now();
                const shared = canvas
                    .egretOverlayDevice;
                return module.createSharedWebGPUHost({
                    canvas,
                    pixelRatio,
                    blendSpace,
                    enableEffects,
                    ...(options.staticLayers === true ? { enableLayers: true } : {}),
                    // WebGPU tells after a frame that there was no memory for it: it was not drawn, and is asked for again.
                    onDiagnostic: ({ code, phase, cause }) => {
                        if (code === 'FRAME_SHADER_BUDGET')
                            copiesShort?.(cause);
                        if (code !== 'WEBGPU_OUT_OF_MEMORY' || phase !== 'frame')
                            return;
                        redrawAfterMemory?.();
                        memoryShort?.(cause);
                    },
                    // Desktop overlays use the world's device. Only the owner can replace it.
                    ...(shared
                        ? { device: { kind: 'borrow', device: shared } }
                        : nativeDeviceInterface()
                            ? { recovery: { mode: 'automatic' } }
                            : {})
                });
            })
            : await import('../webgl2.js').then(module => {
                moduleReady = performance.now();
                return module.createSharedWebGL2Host({
                    onDiagnostic: ({ code, phase, cause }) => {
                        if (code === 'FRAME_SHADER_BUDGET')
                            copiesShort?.(cause);
                        if (code !== 'WEBGL2_OUT_OF_MEMORY' || phase !== 'frame')
                            return;
                        redrawAfterMemory?.();
                        memoryShort?.(cause);
                    },
                    canvas,
                    pixelRatio,
                    blendSpace,
                    enableEffects,
                    ...(isWebKitBrowser()
                        ? {
                            presentationResize: 'stable',
                            ...(renderMode === 'on-demand' ? { preserveDrawingBuffer: true } : {})
                        }
                        : {}),
                    ...(options.measureSharedFrames === undefined
                        ? {}
                        : { measureSharedFrames: options.measureSharedFrames }),
                    ...(options.webgl2PageBatching === undefined ? {} : { pageBatching: options.webgl2PageBatching }),
                    ...(options.webgl2Sampling === undefined ? {} : { sampling: options.webgl2Sampling }),
                    ...(options.staticLayers === true ? { prepareLayerPrograms: true } : {})
                });
            });
        const hostCreated = performance.now();
        const staticCache = options.staticLayers === true && 'createSharedLayer2D' in host ? createBrowserStaticLayers(host) : undefined;
        // Between a lost context or device and its restoration, which the Host makes itself, frames wait rather than fail.
        // A WebGPU Host whose one attempt to make a device again failed stays lost: that loss is final for the game.
        const restoring = () => {
            const session = host.getSessionStatus();
            return (session.state === 'restoring' ||
                (session.state === 'lost' && session.generationFailure?.code !== 'WEBGPU_RECOVERY_FAILED'));
        };
        const tellFailure = gameDiagnostics(onError, ({ code, cause }) => code === 'FRAME_RENDER_FAILED' && (restoring() || heldTooMuch(cause) !== undefined || waitsForRoom(cause)));
        let engine;
        try {
            engine = await createEngineForProfile({
                host: staticCache?.adapter ?? host,
                // A frame that held too much is told as a warning, where it is refused.
                onDiagnostic(diagnostic) {
                    // A custom 2D shader that is wrong stops nothing: its objects are drawn without it.
                    if (diagnostic.code === 'SHADER2D_COMPILE_FAILED')
                        shaderFailed?.(diagnostic.cause);
                    else
                        tellFailure(diagnostic);
                }
            }, SHARED_FRAME_PROFILE_2D);
        }
        catch (cause) {
            try {
                await host.close();
            }
            catch {
                /* The first failure is the one to tell. */
            }
            throw cause;
        }
        return { host, staticCache, restoring, engine, opening, moduleReady, hostCreated };
    };
    // "auto" asks for WebGPU without touching the canvas, and falls back to WebGL2, with a warning, from a WebGPU that is
    // present and fails before the canvas is given to it. A canvas that holds a WebGPU context cannot be given to WebGL2.
    let backend = asked === 'auto' ? 'webgl2' : asked, fallback;
    if (asked === 'auto') {
        const probe = await probeWebGPU();
        if (probe.usable)
            backend = 'webgpu';
        else if (probe.trouble !== undefined)
            fallback = fellBack(probe.trouble.reason, probe.trouble.cause);
    }
    let opened;
    try {
        opened = await open(backend);
    }
    catch (cause) {
        if (asked !== 'auto' || backend !== 'webgpu' || !failedBeforeCanvas(cause))
            throw cause;
        fallback = fellBack('the WebGPU Host could not start', cause);
        backend = 'webgl2';
        opened = await open(backend);
    }
    const { host, staticCache, restoring, engine, moduleReady, hostCreated } = opened, backendReady = opened.opening;
    const engineOpened = performance.now();
    const webgl2Startup = 'getStartupTiming' in host ? host.getStartupTiming() : undefined;
    let ready = engineOpened, firstSubmit;
    let loop, stats, disposal;
    let unfit = () => { };
    try {
        const scope = engine.createScope(), initialFrame = Object.freeze({ width, height, clearColor, clearAlpha });
        const textWork = options.textWorkBudgetMs === undefined
            ? undefined
            : scope.use(createBrowserTextWork(options.textWorkBudgetMs, options.textWorkBudgetWhen));
        const scheduleTextWork = textWork?.schedule;
        let frame = initialFrame;
        const revision = renderMode === 'on-demand' ? engine.watchDisplayRevision(scope) : undefined;
        let lastFrame, lastScreen, lastRevision = -1, lastLayerRevision = -1, lastGeneration = -1;
        // Play draws the game below it with a loop of its own, which looks at the same stage.
        const invalidate = () => requestDisplayFrame(engine.stage);
        redrawAfterMemory = invalidate;
        const frameNow = () => frame;
        const stageSize = () => frame;
        const inputBudget = options.inputMaxNodes === undefined ? {} : { maxNodes: options.inputMaxNodes };
        const pointer = options.pointer === false
            ? undefined
            : createBrowserPointerInput({ engine, scope, width, height, size: stageSize, ...inputBudget });
        const keyboard = options.keyboard === false ? undefined : createBrowserKeyboardInput({ engine, scope });
        // The entry makes the input; the adapter's own module, which the entry re-exports, lets the game take the adapter
        // over for its rendering host, so that a lost context holds the adapter and leaves the input as it is.
        const [hoverModule, hoverHost] = options.hover === true
            ? await Promise.all([import('../hover.js'), import('../input/BrowserHoverInput.js')])
            : [undefined, undefined];
        const hover = hoverModule === undefined
            ? undefined
            : scope.use(hoverModule.createBrowserHoverInput({
                engine,
                scope,
                canvas,
                width,
                height,
                size: stageSize,
                ...inputBudget,
                ...(onError === undefined ? {} : { onError })
            }));
        if (hover !== undefined)
            hoverHost?.takeBrowserHoverHost(hover);
        // A lost WebGL context suspends pointer input for the Host and holds the hover adapter. While the Host restores
        // its context or device, the game notes the loss and tells it; the first frame drawn on the restored one ends both
        // and is told. A suspension the application asked for itself stays.
        const contextListeners = new Set();
        const tellContext = (change) => {
            for (const listener of [...contextListeners])
                try {
                    listener(change);
                }
                catch (cause) {
                    tellListenerError(onError, cause);
                }
        };
        let lost = false, drawnGeneration;
        const noteLoss = () => {
            if (lost)
                return;
            lost = true;
            tellContext('lost');
        };
        /** After a frame drawn on `generation`: whether it is the first on a context or device made again since a loss. */
        const drewOn = (generation) => {
            const restored = lost || (drawnGeneration !== undefined && generation !== drawnGeneration);
            drawnGeneration = generation;
            if (restored) {
                if (pointer !== undefined)
                    releaseBrowserPointerHost(pointer);
                if (hover !== undefined)
                    hoverHost?.releaseBrowserHoverHost(hover);
            }
            return restored;
        };
        /** Told once the frame is kept; a loss the game did not see while it lasted is told first. */
        const tellRestored = () => {
            noteLoss();
            lost = false;
            tellContext('restored');
        };
        const panel = (stats = options.stats === true ? createBrowserStatsPanel({ canvas, label: backend }) : undefined);
        let drawn;
        const readPreparation = options.measureSharedFrames ? host.observeSharedPreparation?.() : undefined;
        let lastDrawAccepted = false;
        let lastPreparation;
        const warn = (warning) => {
            tellAgent(Object.freeze(warning));
            if (onWarning === undefined)
                return;
            try {
                onWarning(Object.freeze(warning));
            }
            catch (cause) {
                // A warning handler that throws stops the game, as an update that throws does.
                made.stop();
                if (onError === undefined)
                    throw cause;
                onError(cause);
            }
        };
        shaderFailed = cause => {
            const { cause: finding } = cause;
            warn({
                code: 'SHADER2D_COMPILE_FAILED',
                message: 'A custom shader is wrong, and what has it is drawn without it: ' + finding?.message,
                cause
            });
        };
        copiesShort = cause => warn({ code: 'FRAME_SHADER_BUDGET', message: cause.message, cause });
        let toldShortAt = -Infinity;
        memoryShort = cause => {
            // Told once while it lasts. A game that has gone on for a minute without is told of the next one.
            const now = performance.now(), since = now - toldShortAt;
            toldShortAt = now;
            if (since < 60000)
                return;
            const { bytes, halved, missing } = host.getTextureStatus(), MiB = (value) => Math.ceil(value / 1048576);
            warn({
                code: 'TEXTURE_MEMORY_SHORT',
                message: 'The graphics device had no room for the images of a frame: the frame uses ' +
                    MiB(bytes.drawn) +
                    ' MiB of images, with ' +
                    MiB(bytes.resident) +
                    ' MiB on the device: ' +
                    halved +
                    ' are drawn at half their size and ' +
                    missing +
                    ' are left out. Use smaller or compressed images, or fewer at a time.',
                cause
            });
        };
        // What the last frame drawn held of a frame's images, and the frames not drawn for holding too much.
        const frameUsage = createGameFrameUsage(warn);
        // Each frame is drawn through this, which ends the labels whose display is gone, keeps the frame for the usage and
        // the panel, and lets a frame that holds more images, effects or shapes than a frame may go undrawn, with a warning,
        // rather than stop the game.
        const drawFrame = (given) => {
            // Only the running on-demand loop prepares labels before deciding whether to draw. External draws
            // (including Play, whose own clock drives this game) must still perform that maintenance here.
            if (revision === undefined || loop?.state !== 'running') {
                labels.sweep();
                labels.waitAtlas();
            }
            // Nothing is drawn while the Host restores its context or device; the next frame after it is.
            if (restoring()) {
                noteLoss();
                return undefined;
            }
            const nextRevision = revision?.revision, nextLayer = staticCache?.api.revision ?? 0, nextScreen = screen, nextGeneration = revision === undefined ? -1 : host.getSessionStatus().generation;
            {
                let frame;
                try {
                    frame = engine.renderSharedFrame(framePixels(given, pixelRatio));
                }
                catch (cause) {
                    // A context or device lost while this frame was drawn: the Host restores it, and a later frame is drawn.
                    if (restoring()) {
                        noteLoss();
                        return undefined;
                    }
                    // The Host has no room for it yet: the next frame is asked for as this one was.
                    if (waitsForRoom(cause))
                        return undefined;
                    const code = heldTooMuch(cause);
                    if (code === undefined)
                        throw cause;
                    frameUsage.refuse(code, cause);
                    return undefined;
                }
                drawn = frame;
                if (firstSubmit === undefined)
                    firstSubmit = performance.now();
                const restored = drewOn(host.getSessionStatus().generation);
                // A refused frame leaves the dirty request pending; a late mutation after capture is not acknowledged.
                if (nextRevision !== undefined) {
                    lastFrame = given;
                    lastScreen = nextScreen;
                    lastRevision = nextRevision;
                    lastLayerRevision = nextLayer;
                    lastGeneration = nextGeneration;
                }
                frameUsage.measure(frame, readPreparation?.());
                if (restored)
                    tellRestored();
                return frame;
            }
        };
        const drawing = {
            clock: engine.clock,
            advanceTime: (seconds) => engine.advanceTime(seconds),
            renderSharedFrame: onFrameTiming === undefined
                ? drawFrame
                : (given) => {
                    const result = drawFrame(given);
                    lastDrawAccepted = result !== undefined;
                    if (readPreparation)
                        lastPreparation = frameUsage.current().preparation;
                    return result;
                }
        };
        // With a panel, each step tells it what the last one did.
        const made = (loop = createBrowserFrameLoop({
            engine: drawing,
            host,
            frame: frameNow,
            frameRate,
            // A press can dirty a retained HUD while its last submission still owns the full-size target.
            // Let that target retire instead of allocating and synchronously validating another one.
            // Updates still run and the revision stays dirty until a submission succeeds.
            ...(webgl2MaxPendingFrames === 1 && backend === 'webgl2' ? { maxPendingFrames: 1 } : {}),
            ...(revision === undefined
                ? // While the Host restores its context or device, nothing is drawn; time and input still advance.
                    {
                        shouldRender: () => {
                            if (!restoring())
                                return true;
                            noteLoss();
                            return false;
                        }
                    }
                : {
                    shouldRender: () => {
                        // Raster packing/disposal is work that must settle even when a static frame is retained.
                        labels.sweep();
                        labels.waitAtlas();
                        if (restoring()) {
                            noteLoss();
                            return false;
                        }
                        return (lastRevision !== revision.revision ||
                            lastLayerRevision !== (staticCache?.api.revision ?? 0) ||
                            lastGeneration !== host.getSessionStatus().generation ||
                            lastFrame !== frame ||
                            lastScreen !== screen);
                    }
                }),
            ...(onFrameTiming === undefined
                ? {}
                : {
                    onFrameTiming: (sample) => {
                        const outcome = sample.outcome === 'rendered' ? (lastDrawAccepted ? 'submitted' : 'refused') : sample.outcome;
                        onFrameTiming(Object.freeze({
                            ...sample,
                            outcome,
                            ...(outcome === 'submitted' && lastPreparation !== undefined ? { preparation: lastPreparation } : {})
                        }));
                    }
                }),
            ...(options.beforeRender === undefined ? {} : { beforeRender: options.beforeRender }),
            ...(options.afterFrame === undefined ? {} : { afterFrame: options.afterFrame }),
            ...(options.renderRetry === undefined ? {} : { renderRetry: options.renderRetry }),
            ...(onError === undefined ? {} : { onError }),
            update(seconds) {
                if (panel !== undefined) {
                    const now = made.snapshot();
                    panel.sample({
                        ...(drawn === undefined ? {} : { frame: drawn }),
                        pendingFrames: host.getStatus().pendingFrames,
                        drawCalls: host.getFrameDrawCalls(),
                        frames: now.frames,
                        skipped: now.skipped
                    });
                }
                drawn = undefined;
                update?.(seconds);
            }
        }));
        // A scene with more than 64 MiB of new pictures is sent over a few beats, a quarter of a second at most.
        host.holdLargeFrames?.(LARGE_FRAME_WAIT_MS);
        // Images the game loads, and pixels painted in code; each texture is leased for a scope.
        // A KTX2 picture is transcoded for the formats the game's Host samples when the picture is decoded.
        const textures = createGameTextures(engine, scope, ktx2 === undefined ? undefined : { option: ktx2, formats: () => host.compressedPageFormats ?? [] }, host), leasePixels = textures.leasePixels;
        // The canvas in its element: sized now and whenever the element changes size. With the planned fits the
        // stage follows the plan of the screen: its size, and, with a portrait size, its shape.
        const screenListeners = new Set();
        unfit = fitGameCanvas({
            canvas,
            holder: options.fitTo ?? canvas.parentElement,
            fit: options.fit ?? 'none',
            width,
            height,
            wholeScale,
            orientation: options.orientation ?? 'any',
            shape: options.orientation === 'portrait' && plannedFit(options.fit ?? 'none') !== undefined
                ? (options.portrait ?? { width, height })
                : { width, height },
            insets: options.insets,
            plan: planFor,
            current: () => screen,
            follow: next => {
                screen = next;
                if (next.width !== frame.width || next.height !== frame.height)
                    frame = Object.freeze({ width: next.width, height: next.height, clearColor, clearAlpha });
            },
            movedTo: next => {
                for (const listener of [...screenListeners])
                    listener(next);
            }
        });
        // Labels: one text cache for the Engine, made with the page's rasterizer when the first label is asked for.
        const labels = createGameLabels({
            engine,
            scope,
            pixelRatio,
            scheduleTextWork,
            page: () => canvas.ownerDocument,
            warn,
            leasePixels,
            openTextCache: adopt => import('../text.js').then(text => {
                const cache = createTextRasterCache(engine.assets, {
                    provider: text.createCanvasTextRasterProvider({
                        compatibility: 'game-labels',
                        ...(scheduleTextWork === undefined ? {} : { schedule: scheduleTextWork })
                    })
                });
                adopt(cache);
                return cache;
            }),
            // The two extra text paths load only on first use; ordinary labels keep the existing T1 provider and identity.
            loadParagraphs: () => import('./browserGameParagraph.js'),
            loadGlyphFont: () => import('./browserGameGlyphFont.js')
        });
        const game = Object.freeze({
            invalidate,
            getStartupTiming: () => Object.freeze({
                backendSelectMs: backendReady - started,
                backendModuleMs: moduleReady - backendReady,
                hostCreateMs: hostCreated - moduleReady,
                engineOpenMs: engineOpened - hostCreated,
                setupMs: ready - engineOpened,
                readyMs: ready - started,
                ...(firstSubmit === undefined ? {} : { firstSubmitMs: firstSubmit - started }),
                ...(webgl2Startup === undefined ? {} : { webgl2: webgl2Startup })
            }),
            backend,
            engine,
            host,
            ...(staticCache === undefined ? {} : { staticLayers: staticCache.api }),
            stage: engine.stage,
            scope,
            get frame() {
                return frame;
            },
            get screen() {
                return screen;
            },
            onScreenChange(listener) {
                if (typeof listener !== 'function')
                    throw invalid();
                screenListeners.add(listener);
                return () => {
                    screenListeners.delete(listener);
                };
            },
            onContextChange(listener) {
                if (typeof listener !== 'function')
                    throw invalid();
                if (disposal === undefined)
                    contextListeners.add(listener);
                return () => {
                    contextListeners.delete(listener);
                };
            },
            loop: made,
            get frameRate() {
                return made.frameRate;
            },
            set frameRate(value) {
                made.frameRate = readFrameRate(value);
            },
            pointer,
            keyboard,
            hover,
            stats: panel,
            createLabel: labels.createLabel,
            ...(scheduleTextWork === undefined ? {} : { scheduleTextWork }),
            getLabelStatus() {
                return labels.status();
            },
            createAtlasLabel: labels.createAtlasLabel,
            createParagraphLabel: labels.createParagraphLabel,
            createGlyphFont: labels.createGlyphFont,
            getFrameUsage: () => frameUsage.current(),
            drawFrame,
            loadTexture: textures.loadTexture,
            prepareTextures: textures.prepareTextures,
            createWritableTexture: textures.createWritableTexture,
            textureFromPixels: (width, height, pixels) => leasePixels(width, height, pixels),
            textureFromCanvas: textures.textureFromCanvas,
            textureFromStaticGraphics: textures.textureFromStaticGraphics,
            padHitArea(node, cssPixels = 44) {
                if (node === null ||
                    typeof node !== 'object' ||
                    typeof node.getBounds !== 'function' ||
                    !(typeof cssPixels === 'number' && cssPixels >= 0 && Number.isFinite(cssPixels)))
                    throw invalid();
                const drawn = boundsOf(node), box = uprightSize(canvas.getBoundingClientRect(), canvasTurn(canvas));
                const laidOut = box.width > 0 && box.height > 0;
                const halfX = (cssPixels / 2) * (laidOut ? frame.width / box.width : 1);
                const halfY = (cssPixels / 2) * (laidOut ? frame.height / box.height : 1);
                let wide = drawn.width, tall = drawn.height;
                if (cssPixels > 0) {
                    const cx = drawn.x + drawn.width / 2, cy = drawn.y + drawn.height / 2;
                    const center = node.localToGlobal(cx, cy);
                    try {
                        // Opposite corners are symmetric. Two adjacent corners give the local extents of the entire CSS square.
                        const top = node.globalToLocal(center.x + halfX, center.y - halfY);
                        const bottom = node.globalToLocal(center.x + halfX, center.y + halfY);
                        wide = Math.max(wide, 2 * Math.abs(top.x - cx), 2 * Math.abs(bottom.x - cx));
                        tall = Math.max(tall, 2 * Math.abs(top.y - cy), 2 * Math.abs(bottom.y - cy));
                    }
                    catch (cause) {
                        if (!(cause instanceof EgretError) || cause.code !== 'COORDINATE_TRANSFORM_SINGULAR')
                            throw cause;
                        // A collapsed node cannot receive a two-dimensional hit. Keep a finite area until it is laid out again.
                        const perCss = laidOut ? Math.max(frame.width / box.width, frame.height / box.height) : 1;
                        wide = Math.max(wide, (cssPixels * perCss) / (Math.abs(node.scaleX) || 1));
                        tall = Math.max(tall, (cssPixels * perCss) / (Math.abs(node.scaleY) || 1));
                    }
                }
                const area = Object.freeze({
                    x: drawn.x - (wide - drawn.width) / 2,
                    y: drawn.y - (tall - drawn.height) / 2,
                    width: wide,
                    height: tall
                });
                node.hitArea = area;
                return area;
            },
            get unitsPerCssPixel() {
                const box = uprightSize(canvas.getBoundingClientRect(), canvasTurn(canvas));
                // Before the page lays the canvas out, one unit is one pixel.
                return box.width > 0 && box.height > 0 ? Math.max(frame.width / box.width, frame.height / box.height) : 1;
            },
            toStage(clientX, clientY) {
                const box = canvas.getBoundingClientRect();
                return stagePoint(box, canvasTurn(canvas), frame.width, frame.height, clientX, clientY);
            },
            dispose() {
                // The scope ends the input it was given; the Engine ends its scopes and its Host.
                return (disposal ??= (async () => {
                    made.dispose();
                    panel?.dispose();
                    unfit();
                    screenListeners.clear();
                    contextListeners.clear();
                    // The scope ends the labels; then the cache they were drawn from can end, before the Engine does.
                    scope.dispose();
                    await labels.close();
                    await engine.dispose();
                    await textures.close();
                })());
            }
        });
        // Told once the game can be told, through the path every warning takes.
        if (fallback !== undefined)
            warn(fallback);
        ready = performance.now();
        if (options.autoStart !== false)
            made.start();
        return game;
    }
    catch (cause) {
        loop?.dispose();
        stats?.dispose();
        unfit();
        try {
            await engine.dispose();
        }
        catch {
            /* The first failure is the one to tell. */
        }
        throw cause;
    }
}
