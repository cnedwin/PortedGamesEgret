// SPDX-License-Identifier: Apache-2.0
// A whole small game from one call. `play` makes the canvas and fits it to the page, runs the game's setup before
// the first update, and gives the parts most games write for themselves: keys and a pointer to ask each frame,
// sound effects made in code, overlap tests, timers, text that can be centred, tweens, bursts of particles, a
// shake, a flash and a hit stop. Everything is built from the public entries, which stay there for a game that
// outgrows this one.
import { EgretError, requestDisplayFrame, watchDisplayBounds } from '@egret/runtime';
import { Bitmap, Sprite, animate, createSharedMaterial2D } from '@egret/engine';
import { createRandom } from '@egret/engine/kit';
import { createBrowserGamepadInput } from '../gamepad.js';
import { createBrowserGame } from '../game.js';
import { displayedDensity, screenDensity } from '../game/browserGameDensity.js';
import { isScreenPin, pinBox } from '../screen.js';
import { createBrowserFrameLoop } from '../loop.js';
import { createPlayWidgets } from './playWidgets.js';
import { createPlayTexts, PlayText, playFontFamily } from './playText.js';
import { prefersReducedMotion, watchReducedMotion } from '../platform/BrowserPreferences.js';
import { createBrowserWakeLock } from '../platform/BrowserWakeLock.js';
import { createPlayTouch } from './playTouch.js';
import { createPlayAudio } from './playAudio.js';
import { boxOf, createPlayTiles, hits, hitsAll, near, overlaps, pushOut, seen } from './playOverlap.js';
import { createDragAndDrop, createGestures } from '../gestures.js';
import { createPlayViews } from './playView.js';
import { createBadges, createRequest, formatCompact } from './viewParts.js';
import { pointerTapActivation, semanticTapActivation } from './playActivation.js';
import { collectNativeScreenControls } from '../screen/screenControlGeometry.js';
import { boundsOf, hitTestStage } from '../internal/stageQueries.js';
import { forwardOverlayPointers } from '../shared/overlayPointer.js';
import { canvasTurn, pageRect, stageMove, uprightSize } from '../shared/canvasTurn.js';
import { readBrowserKtx2Options } from '../ktx2/ktx2Textures.js';
export { PlayText } from './playText.js';
/**
 * The listener the Engine is given for a tap. A listener of the Engine runs to its end and returns nothing, and one
 * that returns a promise is refused, which ends pointer input; so what the game's function returns is not handed on.
 * When it is a promise, as an `async` function returns, its failure is told as the function's own would be.
 */
export function tapListener(callback, fail) {
    return () => {
        try {
            const result = callback();
            if (result !== null && result !== undefined && typeof result.then === 'function')
                result.then(undefined, fail);
        }
        catch (cause) {
            fail(cause);
        }
    };
}
/**
 * Saves of a game, as JSON, in `storage` under the name `name` gives each key. A value is also kept for the visit,
 * so that a full or blocked storage, or a page without one, loses nothing until the page closes.
 *
 * A save of the value storage already holds under its name, as this game last wrote or read it there, is not written
 * again. A WeChat mini game's storage writes synchronously, and a game that saves its state every frame would
 * otherwise write every frame. Knowing what storage holds takes no read of it.
 */
export function playSaves(storage, name) {
    const kept = new Map();
    // By the name in storage, not the game's key: the name changes with the page's path.
    const stored = new Map();
    return {
        save(key, value) {
            let written;
            try {
                written = JSON.stringify(value);
            }
            catch {
                return;
            }
            if (written === undefined)
                return;
            kept.set(key, written);
            if (storage === undefined)
                return;
            const at = name(key);
            if (stored.get(at) === written)
                return;
            try {
                storage.setItem(at, written);
                stored.set(at, written);
            }
            catch {
                // Full or blocked storage: the value is kept for this visit, and the next save tries again.
                stored.delete(at);
            }
        },
        load(key, fallback) {
            let written = kept.get(key);
            if (written === undefined && storage !== undefined) {
                const at = name(key);
                try {
                    written = storage.getItem(at) ?? undefined;
                }
                catch {
                    written = undefined;
                }
                if (typeof written === 'string')
                    stored.set(at, written);
            }
            if (written === undefined)
                return fallback;
            try {
                return JSON.parse(written);
            }
            catch {
                return fallback;
            }
        },
        changed(at) {
            if (at === null)
                stored.clear();
            else
                stored.delete(at);
        }
    };
}
/**
 * The mouse buttons on `surface`: those of a mouse that pressed on it, or of any while the pointer is locked to it.
 * The window's mouse events are read as well as the pointer events, as a second button pressed while the first is
 * held is told by `mousedown` and `mouseup` alone.
 *
 * A browser also sends mouse events for a finger's tap, after the touch's own pointer events, and for a pen, for
 * pages that know only the mouse. They are the same press again, which the pointer events have told as `pressed`,
 * and are left out. A mouse event is the mouse's own when the last pointer event seen was a mouse's: the mouse sends
 * one before each of its mouse events (a `pointerdown`, or a `pointermove` for a second button), and a browser sends
 * none of the mouse kind for the events it makes for a finger or a pen. Chromium also marks those it makes for a touch.
 */
export function playMouseButtons(surface, ownsLock) {
    let buttons = 0, pressed = 0, released = 0, owned = false, lastKind;
    const mouseOwn = (event) => lastKind === 'mouse' &&
        event.sourceCapabilities
            ?.firesTouchEvents !== true;
    const set = (value) => {
        if (!Number.isSafeInteger(value) || value < 0 || value > 0xffffffff)
            return;
        const next = value >>> 0;
        pressed = (pressed | (next & ~buttons)) >>> 0;
        released = (released | (buttons & ~next)) >>> 0;
        buttons = next;
    };
    const clear = () => {
        owned = false;
        buttons = pressed = released = 0;
    };
    const take = (event) => {
        if (event.type === 'mousedown' && (ownsLock() || event.target === surface))
            owned = true;
        if (!owned && !ownsLock())
            return;
        set(event.buttons);
        if (event.buttons === 0)
            owned = false;
    };
    return {
        get buttons() {
            return buttons;
        },
        get pressed() {
            return pressed;
        },
        get released() {
            return released;
        },
        down(event) {
            lastKind = event.pointerType;
            if (event.pointerType !== 'mouse')
                return;
            owned = true;
            set(event.buttons);
        },
        move(event) {
            lastKind = event.pointerType;
            if (event.pointerType === 'mouse' && (owned || ownsLock()))
                set(event.buttons);
        },
        up(event) {
            lastKind = event.pointerType;
            if (event.pointerType === 'mouse' && (owned || ownsLock()))
                take(event);
        },
        cancel(event) {
            lastKind = event.pointerType;
            if (event.pointerType === 'mouse')
                clear();
        },
        mouse(event) {
            if (mouseOwn(event))
                take(event);
        },
        clear,
        endStep() {
            pressed = released = 0;
        }
    };
}
const invalid = (why) => new EgretError('PLAY_OPTIONS_INVALID', { cause: new Error(why) });
const finite = (value) => typeof value === 'number' && Number.isFinite(value);
/** The most frames a second, as given; what the loop would refuse is refused here, with Play's own code. */
const readFrameRate = (value) => {
    if (value === undefined || (finite(value) && value >= 10 && value <= 1000))
        return value;
    throw invalid('frameRate is a number from 10 to 1000 frames a second, or undefined for no limit');
};
const colour = (value) => typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 0xffffff;
const KEY_NAMES = {
    left: 'ArrowLeft',
    right: 'ArrowRight',
    up: 'ArrowUp',
    down: 'ArrowDown',
    space: 'Space',
    enter: 'Enter',
    escape: 'Escape',
    esc: 'Escape',
    shift: 'ShiftLeft',
    tab: 'Tab'
};
/** Keys a game uses that would otherwise scroll or move about the page. */
const KEPT_FROM_PAGE = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Tab']);
/** Frames in a row in which update made one kind of thing before play tells PLAY_MADE_EVERY_FRAME. */
const MADE_EVERY_FRAMES = 60;
/** The buttons of a pad a key name may be, as `'pad:a'`: the standard layout, by where each button is. */
const PAD_BUTTONS = Object.freeze([
    'a',
    'b',
    'x',
    'y',
    'l1',
    'r1',
    'l2',
    'r2',
    'select',
    'start',
    'l3',
    'r3',
    'up',
    'down',
    'left',
    'right'
]);
function codeOf(key) {
    if (/^pad:/i.test(key))
        return 'Pad:' + key.slice(4).toLowerCase();
    const named = KEY_NAMES[key.toLowerCase()];
    if (named !== undefined)
        return named;
    if (/^[a-zA-Z]$/.test(key))
        return 'Key' + key.toUpperCase();
    if (/^[0-9]$/.test(key))
        return 'Digit' + key;
    return key;
}
const SWIPE = 24;
// A picture is smooth, and read from its smaller copies when drawn small; or sharp, every texel kept.
const SMOOTH = createSharedMaterial2D({ filter: 'linear', mipmapFilter: 'linear' }), LINEAR = createSharedMaterial2D({ filter: 'linear' }), SHARP = createSharedMaterial2D({});
const PIECES = 256;
// Where the pointer of each game of `play` last went down, on its stage.
const pressOrigins = new WeakMap();
const readySessions = new WeakMap();
/**
 * The sprite `game.image` gives, which holds its picture. Neither belongs to a scope, so a sprite that holds them ends
 * them when it is disposed, whatever made it: `play`, a plain `new Sprite()` or another scope. Owned by the game's
 * scope, they were only taken off by a sprite that the scope does not own, and kept the texture until the game ended.
 * It tells `ended` once it has ended, however it ends: removed itself, with a sprite that holds it, with the round or
 * with the game. Its picture has ended first, unless the game put it elsewhere.
 */
class PlayImage extends Sprite {
    #ended;
    constructor(ended) {
        super();
        this.#ended = ended;
    }
    dispose() {
        if (this.isDisposed)
            return;
        try {
            super.dispose();
        }
        finally {
            if (this.isDisposed)
                this.#ended();
        }
    }
}
/** Internal companion admission. A setup or restart remains pending through arrange and cleanup. */
export function playSetupReady(game) {
    return readySessions.get(game)?.() ?? false;
}
/**
 * Where the pointer of a game of `play` last went down, on its stage; undefined for a game `play` did not make. A
 * mouse can move on between a press and the next update, so what is found at that update is found where it went down.
 */
export function playPressOrigin(game) {
    return pressOrigins.get(game)?.();
}
/** Starts a game in the page. See the guide `play.md`. */
export function play(options) {
    return createPlaySession(options);
}
/** Shared game logic stays in Play. The public launcher always creates a browser host. */
export async function createPlaySession(options, driver, world3dInterface = false) {
    if (options === null || typeof options !== 'object')
        throw invalid('play takes an object of options');
    if (driver && (options.parent !== undefined || options.canvas !== undefined))
        throw invalid('an injected Play session owns the drawing surface');
    const { width, height, background = 0, setup, update, onError, onFrameTiming } = options;
    if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width <= 0 || height <= 0)
        throw invalid('width and height are whole numbers above 0');
    if (!colour(background))
        throw invalid('background is a colour from 0 to 0xffffff');
    if (setup !== undefined && typeof setup !== 'function')
        throw invalid('setup is a function');
    if (update !== undefined && typeof update !== 'function')
        throw invalid('update is a function');
    if (options.staticLayers !== undefined && typeof options.staticLayers !== 'boolean')
        throw invalid('staticLayers is true or false');
    if (options.measureSharedFrames !== undefined && typeof options.measureSharedFrames !== 'boolean')
        throw invalid('measureSharedFrames is true or false');
    const renderMode = options.renderMode ?? 'continuous';
    if (renderMode !== 'continuous' && renderMode !== 'on-demand')
        throw invalid("renderMode is 'continuous' or 'on-demand'");
    const frameRate = readFrameRate(options.frameRate);
    const pageBatching = options.webgl2PageBatching;
    if (pageBatching !== undefined && pageBatching !== 'single-page' && pageBatching !== 'multi-page')
        throw invalid("webgl2PageBatching is 'single-page' or 'multi-page'");
    const webgl2Sampling = options.webgl2Sampling;
    if (webgl2Sampling !== undefined && webgl2Sampling !== 'exact' && webgl2Sampling !== 'hardware')
        throw invalid("webgl2Sampling is 'exact' or 'hardware'");
    const inputMaxNodes = options.inputMaxNodes;
    if (inputMaxNodes !== undefined && (!Number.isInteger(inputMaxNodes) || inputMaxNodes < 1 || inputMaxNodes > 65536))
        throw invalid('inputMaxNodes is a whole number from 1 to 65536');
    if (onError !== undefined && typeof onError !== 'function')
        throw invalid('onError is a function');
    if (onFrameTiming !== undefined && typeof onFrameTiming !== 'function')
        throw invalid('onFrameTiming is a function');
    if (options.afterFrame !== undefined && typeof options.afterFrame !== 'function')
        throw invalid('afterFrame is a function');
    const fitAsked = options.fit ?? 'contain';
    if (!['contain', 'expand', 'fixedWidth', 'fixedHeight', 'fixedNarrow', 'fixedWide'].includes(fitAsked))
        throw invalid("fit is 'contain', 'expand', 'fixedWidth', 'fixedHeight', 'fixedNarrow' or 'fixedWide'");
    const wholeScale = options.wholeScale ?? false;
    const uiBounds = options.uiScale;
    if (uiBounds !== undefined) {
        const bound = (value) => value === undefined || (typeof value === 'number' && Number.isFinite(value) && value > 0);
        if (uiBounds === null ||
            typeof uiBounds !== 'object' ||
            !bound(uiBounds.min) ||
            !bound(uiBounds.max) ||
            (uiBounds.min !== undefined && uiBounds.max !== undefined && uiBounds.min > uiBounds.max))
            throw invalid('uiScale is { min, max }, CSS pixels a unit above 0, min not above max');
    }
    if (typeof options.pixelRatio === 'string' && options.pixelRatio !== 'screen')
        throw invalid("pixelRatio is a number above 0 or 'screen'");
    if (typeof wholeScale !== 'boolean')
        throw invalid('wholeScale is true or false');
    if (wholeScale && (options.canvas !== undefined || (options.pixelRatio !== undefined && options.pixelRatio !== 1)))
        throw invalid('wholeScale needs a canvas of play itself, drawn at pixelRatio 1');
    if (options.portrait !== undefined &&
        (options.portrait === null ||
            typeof options.portrait !== 'object' ||
            !Number.isSafeInteger(options.portrait.width) ||
            !Number.isSafeInteger(options.portrait.height) ||
            options.portrait.width <= 0 ||
            options.portrait.height <= 0))
        throw invalid('portrait is { width, height } of whole numbers above 0');
    const { orientation = 'any' } = options;
    if (orientation !== 'any' && orientation !== 'portrait' && orientation !== 'landscape')
        throw invalid("orientation is 'any', 'portrait' or 'landscape'");
    if (options.insets !== undefined &&
        (options.insets === null ||
            typeof options.insets !== 'object' ||
            [options.insets.top, options.insets.right, options.insets.bottom, options.insets.left].some(edge => !finite(edge) || edge < 0)))
        throw invalid('insets is { top, right, bottom, left } of numbers 0 or more');
    if (options.arrange !== undefined && typeof options.arrange !== 'function')
        throw invalid('arrange is a function');
    if (options.onWarning !== undefined && typeof options.onWarning !== 'function')
        throw invalid('onWarning is a function');
    if (options.semantics !== undefined &&
        (options.semantics === null ||
            typeof options.semantics !== 'object' ||
            typeof options.semantics.add !== 'function' ||
            typeof options.semantics.publish !== 'function'))
        throw invalid('semantics is a tree made by createUiSemantics');
    if (options.audio !== undefined && typeof options.audio !== 'boolean')
        throw invalid('audio is true or false');
    if (options.reducedMotion !== undefined && typeof options.reducedMotion !== 'boolean')
        throw invalid('reducedMotion is true or false');
    const blendSpace = options.blendSpace ?? 'srgb';
    if (blendSpace !== 'linear' && blendSpace !== 'srgb')
        throw invalid("blendSpace is 'srgb' or 'linear'");
    let fontFamily = options.fontFamily === undefined ? 'sans-serif' : playFontFamily(options.fontFamily);
    // The game checks the option again; this check names it before a page is needed.
    let ktx2;
    try {
        ktx2 = readBrowserKtx2Options(options.ktx2);
    }
    catch (cause) {
        throw invalid(cause instanceof Error ? cause.message : 'ktx2 is { transcoder } or { transcoderUrl, wasmUrl }');
    }
    const page = driver
        ? undefined
        : (options.canvas?.ownerDocument ?? options.parent?.ownerDocument ?? globalThis.document);
    if (!driver && page === undefined)
        throw invalid('play needs a page');
    const sceneCanvas = options.passThroughTo;
    if (sceneCanvas !== undefined &&
        (page === undefined ||
            options.transparent !== true ||
            !sceneCanvas ||
            sceneCanvas === options.canvas ||
            sceneCanvas.ownerDocument !== page ||
            !sceneCanvas.isConnected ||
            !page.defaultView ||
            typeof page.defaultView.Window !== 'function' ||
            typeof page.defaultView.HTMLCanvasElement !== 'function' ||
            !(sceneCanvas instanceof page.defaultView.HTMLCanvasElement)))
        throw invalid('passThroughTo needs a transparent game and another canvas attached to the same page');
    const win = driver?.events ?? page?.defaultView ?? globalThis;
    // Omitted audio is a convenience: a host without either native live audio constructor
    // still starts the game. Explicit true is a requirement and fails before owning page resources.
    const audioAvailable = driver
        ? driver.mixer !== undefined
        : typeof globalThis.AudioContext === 'function' ||
            typeof globalThis.webkitAudioContext === 'function';
    if (options.audio === true && !audioAvailable)
        throw new EgretError('AUDIO_HOST_UNAVAILABLE');
    const enableAudio = options.audio ?? audioAvailable;
    // Given, it is the game's; not given, it follows the system's setting.
    let reduced = options.reducedMotion ?? prefersReducedMotion(), followSystem = options.reducedMotion === undefined;
    // The canvas: the caller's as it stands, or one of our own in a holder it is fitted into.
    const embedded = options.parent !== undefined || options.canvas !== undefined;
    // On the desktop, a second layer fills the same window. No holder or HTML is involved.
    const desktop = page;
    const openLayer = !embedded && options.transparent === true ? desktop?.openEgretOverlay : undefined;
    const nativeLayer = typeof openLayer === 'function';
    if (nativeLayer &&
        (options.backend === 'webgl2' ||
            (options.fit !== undefined && fitAsked !== 'expand') ||
            orientation !== 'any' ||
            wholeScale))
        throw invalid("The desktop overlay needs WebGPU, fit: 'expand' and the window's orientation");
    if (sceneCanvas !== undefined &&
        typeof desktop?.openEgretOverlay === 'function' &&
        (!nativeLayer || page?.querySelector('canvas') !== sceneCanvas))
        throw invalid('passThroughTo needs the main desktop canvas');
    const overlay = nativeLayer ? openLayer.call(desktop) : undefined;
    const shape = orientation === 'portrait' && options.portrait !== undefined ? options.portrait : { width, height };
    let holder, canvas = driver?.surface ?? options.canvas ?? overlay?.canvas;
    if (canvas === undefined) {
        if (page === undefined)
            throw invalid('play needs a drawing surface');
        holder = page.createElement('div');
        const parent = options.parent;
        holder.style.cssText =
            parent === undefined
                ? 'position:fixed;left:0;top:0;width:100%;height:100%;overflow:hidden'
                : 'position:relative;width:100%;overflow:hidden;' +
                    // A parent with no height of its own is given the stage's shape.
                    (parent.clientHeight > 0 ? 'height:100%' : `aspect-ratio:${shape.width}/${shape.height}`);
        // Bars are black. Behind a canvas that fills the window is the colour of the stage, seen until its first frame.
        const around = fitAsked === 'contain' || wholeScale ? 0 : background;
        holder.style.background = options.transparent === true ? 'transparent' : '#' + around.toString(16).padStart(6, '0');
        canvas = page.createElement('canvas');
        canvas.style.cssText = 'display:block;touch-action:none';
        if (!embedded)
            canvas.style.outline = 'none';
        holder.appendChild(canvas);
        (parent ?? page.body).appendChild(holder);
    }
    const surface = canvas;
    const sizeFrom = overlay ? page?.body : holder;
    const unwatchMotion = watchReducedMotion(next => {
        if (followSystem)
            reduced = next;
    });
    let api;
    const pageDensity = Number(globalThis.devicePixelRatio), deviceDensity = pageDensity > 0 ? pageDensity : 1, usualDensity = wholeScale ? 1 : Math.min(deviceDensity, 2);
    // Reading an intrinsic canvas as a layout target would enlarge it again on each restart.
    const suppliedDensity = () => {
        if (!world3dInterface || !options.canvas || typeof surface.getBoundingClientRect !== 'function')
            return undefined;
        const box = surface.getBoundingClientRect();
        const independent = (side) => {
            const length = surface.style?.[side];
            return box[side] !== surface[side] || (!!length && length !== 'auto');
        };
        if (!independent('width') || !independent('height'))
            return undefined;
        return displayedDensity({ width, height }, box, Number(surface.ownerDocument?.defaultView?.devicePixelRatio ?? deviceDensity));
    };
    const playDensity = options.pixelRatio !== 'screen' && !(nativeLayer && options.pixelRatio === undefined)
        ? (options.pixelRatio ?? usualDensity)
        : ((sizeFrom &&
            screenDensity({
                canvas: surface,
                holder: sizeFrom,
                fit: overlay ? 'expand' : fitAsked,
                design: { width, height },
                portrait: options.portrait,
                orientation,
                shape,
                deviceRatio: deviceDensity,
                reserveTurn: world3dInterface
            })) ??
            suppliedDensity() ??
            usualDensity);
    const baseBrowser = driver?.game ??
        (await createBrowserGame({
            canvas: surface,
            width,
            height,
            clearColor: options.transparent === true ? 0 : background,
            ...(options.transparent === true ? { clearAlpha: 0 } : {}),
            blendSpace,
            // Masks, glows, outlines, blurs and colour matrices are drawn, as Egret 5 code expects of them.
            effects: true,
            ...(options.staticLayers === undefined ? {} : { staticLayers: options.staticLayers }),
            ...(options.measureSharedFrames === undefined ? {} : { measureSharedFrames: options.measureSharedFrames }),
            autoStart: false,
            renderMode,
            keyboard: false,
            ...(holder === undefined
                ? overlay
                    ? { fit: 'expand', insets: { top: 0, left: 0, bottom: 0, right: 0 } }
                    : {}
                : { fit: fitAsked, fitTo: holder, orientation, ...(wholeScale ? { wholeScale } : {}) }),
            ...(options.portrait === undefined ? {} : { portrait: options.portrait }),
            ...(options.insets === undefined ? {} : { insets: options.insets }),
            ...(overlay ? { backend: 'webgpu' } : options.backend === undefined ? {} : { backend: options.backend }),
            ...(pageBatching === undefined ? {} : { webgl2PageBatching: pageBatching }),
            ...(webgl2Sampling === undefined ? {} : { webgl2Sampling }),
            ...(inputMaxNodes === undefined ? {} : { inputMaxNodes }),
            ...(ktx2 === undefined ? {} : { ktx2 }),
            ...(options.textWorkBudgetMs === undefined ? {} : { textWorkBudgetMs: options.textWorkBudgetMs }),
            ...(options.textWorkBudgetWhen === undefined ? {} : { textWorkBudgetWhen: options.textWorkBudgetWhen }),
            pixelRatio: playDensity,
            ...(options.beforeRender === undefined ? {} : { beforeRender: options.beforeRender }),
            ...(options.renderRetry === undefined ? {} : { renderRetry: options.renderRetry }),
            ...(onError === undefined ? {} : { onError }),
            ...(options.onWarning === undefined ? {} : { onWarning: options.onWarning })
        }).catch((cause) => {
            unwatchMotion();
            overlay?.dispose();
            holder?.remove();
            throw cause;
        }));
    const { engine, scope, stage } = baseBrowser;
    let stopPassing;
    const revision = renderMode === 'on-demand' ? engine.watchDisplayRevision(scope) : undefined;
    let lastFrame, lastRevision = -1, lastLayerRevision = -1, lastGeneration = -1;
    // The generation of the game's Host changes when it makes a lost context or device again: the frame shown before is
    // gone then, and an on-demand game draws one, as the game's own loop does. A WebGPU canvas has no restored event.
    const hostGeneration = () => {
        const host = baseBrowser.host;
        return typeof host.getSessionStatus === 'function' ? host.getSessionStatus().generation : 0;
    };
    const invalidate = () => requestDisplayFrame(stage);
    let sourceSeconds = 0, clockSeconds = 0, realStep = 0, playStep = 0, generation = 0;
    let lastDrawAccepted = false;
    let lastPreparation;
    // Rendering keeps its wall-clock cadence; the real Engine clock advances only by gameplay time.
    const playLoop = (driver?.createLoop ?? createBrowserFrameLoop)({
        engine: {
            clock: engine.clock,
            advanceTime(source) {
                realStep = Math.max(0, source - sourceSeconds);
                sourceSeconds = source;
                playStep = api === undefined || paused ? 0 : realStep * timeScale;
                if (api !== undefined && !paused && stopped > 0) {
                    stopped = Math.max(0, stopped - realStep);
                    playStep = 0;
                }
                const end = clockSeconds + playStep, version = generation;
                // Use headroom so subtraction of large absolute timestamps cannot exceed the admitted delta by rounding.
                const limit = engine.clock.maxDeltaSeconds / 2;
                const valid = () => !disposed &&
                    api !== undefined &&
                    !paused &&
                    stopped <= 0 &&
                    generation === version &&
                    playLoop.state === 'running';
                playStep = 0;
                do {
                    const next = Math.min(end, clockSeconds + limit);
                    const delta = next - clockSeconds;
                    clockSeconds = next;
                    playStep += delta;
                    time += delta;
                    engine.advanceTime(clockSeconds);
                    // Tween callbacks can pause, restart or dispose the game from inside a clock tick.
                    if (!valid())
                        return;
                } while (clockSeconds < end);
            },
            renderSharedFrame(frame) {
                // A refusal or a late mutation must leave the request pending.
                const next = revision?.revision, nextLayer = baseBrowser.staticLayers?.revision ?? 0, nextGeneration = next === undefined ? -1 : hostGeneration();
                // Drawn as the game draws: a frame of too many images is left undrawn with a warning, not the game stopped.
                const submitted = baseBrowser.drawFrame(frame);
                if (onFrameTiming !== undefined) {
                    lastDrawAccepted = submitted !== undefined;
                    if (options.measureSharedFrames)
                        lastPreparation = baseBrowser.getFrameUsage().preparation;
                }
                if (submitted === undefined)
                    return undefined;
                if (next !== undefined) {
                    lastFrame = frame;
                    lastRevision = next;
                    lastLayerRevision = nextLayer;
                    lastGeneration = nextGeneration;
                }
                return submitted;
            }
        },
        host: baseBrowser.host,
        frame: () => baseBrowser.frame,
        ...(options.beforeRender === undefined ? {} : { beforeRender: options.beforeRender }),
        ...(options.afterFrame === undefined ? {} : { afterFrame: options.afterFrame }),
        ...(options.renderRetry === undefined ? {} : { renderRetry: options.renderRetry }),
        ...(revision === undefined
            ? {}
            : {
                shouldRender: () => lastRevision !== revision.revision ||
                    lastLayerRevision !== (baseBrowser.staticLayers?.revision ?? 0) ||
                    lastGeneration !== hostGeneration() ||
                    lastFrame !== baseBrowser.frame
            }),
        // Play owns the active loop. The BrowserGame below it is deliberately not auto-started.
        ...(onFrameTiming === undefined
            ? {}
            : {
                onFrameTiming: sample => {
                    const outcome = sample.outcome === 'rendered' ? (lastDrawAccepted ? 'submitted' : 'refused') : sample.outcome;
                    onFrameTiming(Object.freeze({
                        ...sample,
                        outcome,
                        ...(outcome === 'submitted' && lastPreparation !== undefined ? { preparation: lastPreparation } : {})
                    }));
                }
            }),
        update: () => {
            if (!disposed && playLoop.state === 'running')
                step(realStep, playStep);
        },
        ...(onError === undefined ? {} : { onError })
    });
    // Set rather than given above, so that it reads back from the loop of an injected host that has no limit of its own.
    if (frameRate !== undefined)
        playLoop.frameRate = frameRate;
    const browser = Object.freeze({
        ...baseBrowser,
        // The game that a host gives may do nothing when it is asked.
        invalidate,
        // These change with the window, so they are read of the game's own each time they are asked for.
        get frame() {
            return baseBrowser.frame;
        },
        get screen() {
            return baseBrowser.screen;
        },
        get unitsPerCssPixel() {
            return baseBrowser.unitsPerCssPixel;
        },
        loop: playLoop,
        get frameRate() {
            return playLoop.frameRate;
        },
        set frameRate(value) {
            playLoop.frameRate = readFrameRate(value);
        },
        dispose() {
            playLoop.dispose();
            stopMotions();
            return baseBrowser.dispose();
        }
    });
    const layer = () => stage.addChild(scope.use(new Sprite()));
    const world = layer(), effects = layer(), ui = layer(), glass = layer(), cover = layer();
    // Where the design is on the stage: the layers are moved there, so (0, 0) is the design's corner however much of
    // the stage the window shows around it. The cover is the stage's own, over all of it.
    let shown = baseBrowser.screen;
    const view = { x: 0, y: 0 };
    // The last sampled shake belongs to the presented state. A resize projects
    // that state again, even while paused, without advancing the play clock.
    let shiftX = 0, shiftY = 0;
    const placeWorldLayers = () => {
        world.x = effects.x = shown.designRect.x + shiftX - view.x;
        world.y = effects.y = shown.designRect.y + shiftY - view.y;
    };
    const placeLayers = () => {
        placeWorldLayers();
        ui.x = glass.x = shown.designRect.x;
        ui.y = glass.y = shown.designRect.y;
    };
    placeLayers();
    const random = createRandom(options.seed ?? Date.now() + ':' + Math.random());
    // What the player used last, for hints in the player's own words.
    let device = (() => {
        try {
            if (driver)
                return driver.pointer === 'fine' ? 'keyboard' : 'touch';
            return win.matchMedia?.('(pointer: coarse)').matches === true ? 'touch' : 'keyboard';
        }
        catch {
            return 'keyboard';
        }
    })();
    const badges = createBadges();
    // Keys: a set of what is held, and what changed since the last update.
    const physicalKeys = new Set(), gameplayPadCodes = new Set(), held = new Set(), wentDown = new Set(), cameUp = new Set();
    const keyClaims = new Set();
    const typing = (target) => {
        const element = target;
        return (element?.isContentEditable === true ||
            element?.tagName === 'INPUT' ||
            element?.tagName === 'TEXTAREA' ||
            element?.tagName === 'SELECT');
    };
    const keyDown = (event) => {
        if (typing(event.target) || (embedded && event.target !== surface) || event.defaultPrevented)
            return;
        let claimed = false;
        if (!widgets.asking &&
            !views.modalActive &&
            (embedded || !page || page.activeElement === surface || page.activeElement === page.body)) {
            try {
                claimed = [...keyClaims].some(entry => entry.code === event.code && entry.when());
            }
            catch (cause) {
                failure ??= { cause };
                return;
            }
        }
        if (!claimed && (!widgets.asking || views.modalActive) && views.keyDown(event, embedded)) {
            device = 'keyboard';
            event.preventDefault();
            return;
        }
        // An embedded view's final control leaves Tab to the page.
        if (!claimed && embedded && event.code === 'Tab')
            return;
        if (claimed || KEPT_FROM_PAGE.has(event.code))
            event.preventDefault();
        if (event.repeat)
            return;
        device = 'keyboard';
        physicalKeys.add(event.code);
        if (held.has(event.code))
            return;
        held.add(event.code);
        wentDown.add(event.code);
    };
    const releasePhysicalKey = (code) => {
        if (physicalKeys.delete(code) && !touchHeld.has(code) && held.delete(code))
            cameUp.add(code);
    };
    const keyUp = (event) => releasePhysicalKey(event.code);
    const leaveCanvas = () => {
        // A keyup can go to a page control after focus moves. Retire only this keyboard's presses.
        for (const code of physicalKeys) {
            releasePhysicalKey(code);
            if (!held.has(code))
                wentDown.delete(code);
        }
    };
    const letGo = () => {
        touch.cancelFloating('blur');
        touch.cancel();
        touchHeld.clear();
        touchStick.x = touchStick.y = 0;
        for (const code of held)
            cameUp.add(code);
        held.clear();
        physicalKeys.clear();
        gameplayPadCodes.clear();
        padActive = false;
        padSampled = false;
        pointerOwner = undefined;
        pointerKind = undefined;
        mouse.clear();
        cancelPointerLock();
    };
    const any = (set, keys) => keys.some(key => set.has(codeOf(String(key))));
    // A gamepad, where the page has them: polled once a step. Its sticks count in `axis` and `look`.
    const pads = typeof globalThis.navigator?.getGamepads === 'function'
        ? scope.use(createBrowserGamepadInput({ optional: true }))
        : undefined;
    let padSampled = false;
    const currentPad = () => !disposed && padActive && padSampled && page?.visibilityState !== 'hidden' ? pads?.input.pads[0] : undefined;
    const stick = (name) => {
        const pad = currentPad();
        if (pad === undefined)
            return { x: 0, y: 0 };
        try {
            const at = pad.stick(name);
            return { x: finite(at.x) ? at.x : 0, y: finite(at.y) ? at.y : 0 };
        }
        catch {
            return { x: 0, y: 0 };
        }
    };
    const padDown = new Set(), padPressed = new Set();
    let padActive = true, padIndex, padId;
    const activatePad = () => {
        padActive = true;
        padSampled = false;
    };
    const releasePad = (name) => {
        const code = 'Pad:' + name;
        if (gameplayPadCodes.delete(code) && !touchHeld.has(code) && held.delete(code)) {
            wentDown.delete(code);
            cameUp.add(code);
        }
    };
    const retirePadSample = () => {
        padSampled = false;
        // Keep the hardware latch until the next successful sample sees a release; an uncertain
        // input is not another press, and a UI-consumed button must not reenter gameplay.
        for (const name of padDown)
            releasePad(name);
    };
    // A consumed hardware press stays consumed until release, even if it resumed or restarted the game.
    const pollPadButtons = () => {
        if (!padActive || page?.visibilityState === 'hidden')
            return;
        const pad = pads?.input.pads[0];
        if (padIndex !== pad?.index || padId !== pad?.id) {
            for (const name of padDown)
                releasePad(name);
            padDown.clear();
            padIndex = pad?.index;
            padId = pad?.id;
        }
        if (pad === undefined)
            return;
        padPressed.clear();
        for (const name of PAD_BUTTONS) {
            let down = false;
            try {
                down = pad.standard && pad.pressed(name);
            }
            catch {
                down = false;
            }
            if (down) {
                if (!padDown.has(name))
                    padPressed.add(name);
                padDown.add(name);
            }
            else if (padDown.delete(name)) {
                releasePad(name);
            }
        }
        if (padDown.size === 0)
            return;
        if (padPressed.size > 0)
            device = 'gamepad';
        const version = generation;
        const claimed = views.padButtons(padPressed, widgets.asking);
        if (disposed || version !== generation)
            return;
        for (const name of claimed)
            releasePad(name);
        for (const name of padPressed) {
            if (claimed.has(name))
                continue;
            const code = 'Pad:' + name;
            gameplayPadCodes.add(code);
            if (!held.has(code)) {
                held.add(code);
                wentDown.add(code);
            }
        }
    };
    // Keys a finger holds through a button on the glass, and where a stick on the glass is.
    const touchHeld = new Set(), touchStick = { x: 0, y: 0 };
    const keys = {
        claim(name, when) {
            if (typeof name !== 'string' || name.trim() === '' || typeof when !== 'function')
                throw invalid('claim takes a key and a predicate');
            if (disposed)
                return () => { };
            const entry = { code: codeOf(name), when };
            keyClaims.add(entry);
            return () => {
                keyClaims.delete(entry);
            };
        },
        down: (...names) => any(held, names),
        pressed: (...names) => any(wentDown, names),
        released: (...names) => any(cameUp, names),
        axis() {
            let x = (any(held, ['right', 'd', 'pad:right']) ? 1 : 0) - (any(held, ['left', 'a', 'pad:left']) ? 1 : 0), y = (any(held, ['down', 's', 'pad:down']) ? 1 : 0) - (any(held, ['up', 'w', 'pad:up']) ? 1 : 0);
            const length = x !== 0 && y !== 0 ? Math.SQRT1_2 : 1;
            x *= length;
            y *= length;
            // A stick on the glass, then the pad's left stick, when no key is held.
            const pushed = touchStick.x !== 0 || touchStick.y !== 0 ? touchStick : stick('left');
            if (x === 0 && y === 0 && (pushed.x !== 0 || pushed.y !== 0)) {
                const reach = Math.hypot(pushed.x, pushed.y);
                return reach > 1 ? { x: pushed.x / reach, y: pushed.y / reach } : pushed;
            }
            return { x, y };
        },
        look: () => stick('right'),
        gamepad: currentPad
    };
    // The pointer: where it is, on the stage, and what changed since the last update.
    const point = {
        x: width / 2,
        y: height / 2,
        dx: 0,
        dy: 0,
        wheel: 0,
        pressed: false,
        released: false,
        swipe: undefined,
        fromX: 0,
        fromY: 0
    };
    // The first move a page sees has no move before it, and some browsers give it the whole way from the corner.
    let seenMove = false;
    // This convenience view follows one drag; the shared UI router still receives every contact.
    let pointerOwner;
    let pointerKind;
    const ownsLock = () => page?.pointerLockElement === surface;
    const mouse = playMouseButtons(surface, ownsLock);
    // What the pointer moved by, along the stage's axes: on a turned canvas they are the page's the other way about.
    const addMove = (event) => {
        const by = stageMove(canvasTurn(surface), event.movementX, event.movementY);
        if (finite(by.x))
            point.dx += by.x;
        if (finite(by.y))
            point.dy += by.y;
    };
    const moved = (event) => {
        touch.move(event);
        mouse.move(event);
        if (event.pointerType === 'mouse' && ownsLock()) {
            addMove(event);
            seenMove = true;
            place(event);
            return;
        }
        if (pointerOwner !== undefined
            ? event.pointerId !== pointerOwner
            : event.pointerType === 'touch' || event.buttons !== 0)
            return;
        if (seenMove || page?.pointerLockElement === surface)
            addMove(event);
        seenMove = true;
        place(event);
    };
    const turned = (event) => {
        if (!event.ctrlKey && !widgets.asking && finite(event.deltaY) && event.deltaY !== 0) {
            const at = browser.toStage(event.clientX, event.clientY);
            if (finite(at.x) && finite(at.y) && views.wheel(at.x, at.y, event.deltaY, event.deltaMode)) {
                event.preventDefault();
                return;
            }
        }
        if (finite(event.deltaY))
            point.wheel += event.deltaY > 0 ? 1 : event.deltaY < 0 ? -1 : 0;
        // The wheel turns the game, not the page under it.
        event.preventDefault();
    };
    const place = (event) => {
        const at = browser.toStage(event.clientX, event.clientY);
        if (finite(at.x) && finite(at.y)) {
            point.x = at.x - shown.designRect.x;
            point.y = at.y - shown.designRect.y;
        }
    };
    // The sprites a tap is given to. A press on one of them is the sprite's, and is not also told as `pressed`: a game
    // that places something wherever the stage is pressed would place it under its own buttons.
    let tappable = [];
    let tappableLimit = 64;
    const listTappable = (node) => {
        if (tappable.includes(node))
            return;
        // A press lets go of the ended ones as well, but a game played with keys or a gamepad may never be pressed.
        if (tappable.length >= tappableLimit) {
            tappable = tappable.filter(listed => !listed.isDisposed);
            tappableLimit = Math.max(64, tappable.length * 2);
        }
        tappable.push(node);
    };
    const boundsAreas = new Map();
    const sameArea = (a, b) => a === b ||
        (a !== undefined && b !== undefined && a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height);
    const fitBoundsArea = (node) => {
        const given = boundsAreas.get(node);
        if (given === undefined || node.isDisposed || !sameArea(node.hitArea, given.area)) {
            // Ended, or the game gave it an area of its own.
            boundsAreas.delete(node);
            return;
        }
        if (!given.mayDiffer())
            return;
        const bounds = boundsOf(node);
        const next = bounds.width > 0 && bounds.height > 0
            ? { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height }
            : undefined;
        if (sameArea(next, given.area))
            return;
        node.hitArea = next;
        boundsAreas.set(node, { ...given, area: next });
    };
    // How much larger than the game's units play's views are drawn, from the CSS pixels a unit the screen shows now.
    const uiScaleNow = () => {
        if (uiBounds === undefined || !(shown.scale > 0))
            return 1;
        const kept = Math.min(uiBounds.max ?? Infinity, Math.max(uiBounds.min ?? 0, shown.scale));
        return kept / shown.scale;
    };
    const pinned = new Map();
    const onStage = (node) => {
        let at = node;
        while (at !== undefined && at !== stage)
            at = at.parent;
        return at === stage;
    };
    const placePinned = (node, held, again) => {
        if (node.isDisposed) {
            pinned.delete(node);
            return;
        }
        const parent = node.parent;
        if (parent === undefined || !onStage(node))
            return;
        // The node's box on the stage, children, scale and turn included.
        const local = boundsOf(node);
        const corners = [
            node.localToGlobal(local.x, local.y),
            node.localToGlobal(local.x + local.width, local.y),
            node.localToGlobal(local.x, local.y + local.height),
            node.localToGlobal(local.x + local.width, local.y + local.height)
        ];
        const left = Math.min(...corners.map(c => c.x)), top = Math.min(...corners.map(c => c.y));
        const box = {
            x: left,
            y: top,
            width: Math.max(...corners.map(c => c.x)) - left,
            height: Math.max(...corners.map(c => c.y)) - top
        };
        const area = held.area === 'screen' ? { x: 0, y: 0, width: shown.width, height: shown.height } : shown.safe;
        const key = [area.x, area.y, area.width, area.height, box.width, box.height].join(',');
        if (!again && key === held.last)
            return;
        held.last = key;
        const to = pinBox(area, box, held.pin);
        if (to.x === box.x && to.y === box.y)
            return;
        // The move on the stage, as a move in the parent's units.
        const from = parent.globalToLocal(box.x, box.y), moved = parent.globalToLocal(to.x, to.y);
        node.x += moved.x - from.x;
        node.y += moved.y - from.y;
    };
    const placeAllPinned = (again) => {
        for (const [node, held] of [...pinned])
            placePinned(node, held, again);
    };
    // A tool that runs the game for an agent (tools/verify-screens.mjs) is told, about four times a second, where the
    // nodes that take taps are on the page and where the safe part is, in CSS pixels, to check them on many screens.
    let toldControls = Infinity;
    const tellControls = (seconds) => {
        const agent = globalThis.__egretAgent;
        if (typeof agent?.controls !== 'function')
            return;
        toldControls += seconds;
        if (toldControls < 0.25)
            return;
        toldControls = 0;
        try {
            const box = surface.getBoundingClientRect(), turn = canvasTurn(surface);
            const canvas = { x: box.left, y: box.top, width: box.width, height: box.height };
            if (!(canvas.width > 0 && canvas.height > 0))
                return;
            const page = (r) => pageRect(box, turn, shown.width, shown.height, r);
            const registered = new Set(tappable);
            const claims = options.semantics?.snapshot.nodes;
            const controls = collectNativeScreenControls({
                stage: browser.stage,
                pointer: browser.pointer,
                page,
                canvas,
                ...(claims === undefined ? {} : { claims }),
                legacyName(node) {
                    if (!registered.has(node))
                        return undefined;
                    const label = node.label;
                    return node.name || tapNames.get(node) || (label instanceof PlayText ? label.text : '');
                }
            });
            agent.controls(controls, {
                safe: page(shown.safe),
                canvas
            });
        }
        catch {
            /* A tooling observation must never stop the game or its input. */
        }
    };
    const areaFromBounds = (node) => {
        if (boundsAreas.has(node) || node.hitArea !== undefined)
            return;
        if (!(node instanceof Sprite) || node.numChildren === 0)
            return;
        boundsAreas.set(node, { area: undefined, mayDiffer: watchDisplayBounds(node) });
        fitBoundsArea(node);
    };
    // Sprites of onTap with a name: their buttons in the semantic tree.
    const tapButtons = new Map();
    // The name onTap was given, by which a tool names the control.
    const tapNames = new WeakMap();
    let tapButtonCount = 0;
    const pointerDown = (event) => {
        device = event.pointerType === 'touch' ? 'touch' : 'mouse';
        mouse.down(event);
        if (embedded)
            surface.focus({ preventScroll: true });
        // A finger on a stick or a button on the glass is that control's, and not the game's pointer.
        if (touch.claim(event)) {
            event.preventDefault();
            return;
        }
        if (pointerOwner !== undefined)
            return;
        pointerOwner = event.pointerId;
        pointerKind = event.pointerType;
        place(event);
        tappable = tappable.filter(node => !node.isDisposed);
        point.pressed = !tappable.some(node => pointer.over(node));
        point.fromX = point.x;
        point.fromY = point.y;
        // Keys reach the page only once it has been clicked, where the game sits in a frame.
        if (!embedded)
            win.focus?.();
    };
    const pointerUp = (event) => {
        mouse.up(event);
        if (touch.end(event))
            return;
        if (event.pointerId !== pointerOwner)
            return;
        pointerOwner = undefined;
        pointerKind = undefined;
        place(event);
        point.released = true;
        const dx = point.x - point.fromX, dy = point.y - point.fromY;
        if (Math.max(Math.abs(dx), Math.abs(dy)) >= SWIPE)
            point.swipe = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    };
    const pointerCancel = (event) => {
        if (touch.end(event))
            return;
        mouse.cancel(event);
        if (event.pointerId === pointerOwner) {
            pointerOwner = undefined;
            pointerKind = undefined;
        }
    };
    let lockRequest;
    let lastLock = ownsLock();
    let lockListeners = true;
    const exitLock = () => {
        try {
            if (ownsLock())
                page?.exitPointerLock?.();
        }
        catch {
            /* browser refused */
        }
    };
    const removeLockListeners = () => {
        if (!lockListeners)
            return;
        lockListeners = false;
        page?.removeEventListener('pointerlockchange', lockChange);
        page?.removeEventListener('pointerlockerror', lockError);
    };
    const settleLock = (request, status) => {
        if (lockRequest !== request)
            return;
        lockRequest = undefined;
        if (request.abort !== undefined)
            request.signal?.removeEventListener('abort', request.abort);
        const result = request.canceled || disposed ? 'canceled' : status;
        if (!request.settled) {
            request.settled = true;
            request.resolve({ status: result });
        }
        if (result !== 'locked' && ownsLock())
            exitLock();
        if (disposed)
            removeLockListeners();
    };
    const lockChange = () => {
        const locked = ownsLock();
        if (locked !== lastLock) {
            lastLock = locked;
            mouse.clear();
            point.dx = point.dy = 0;
            seenMove = false;
            if (pointerKind === 'mouse') {
                pointerOwner = undefined;
                pointerKind = undefined;
            }
            invalidate();
        }
        if (locked && lockRequest !== undefined)
            settleLock(lockRequest, 'locked');
    };
    const lockError = () => {
        if (lockRequest !== undefined)
            settleLock(lockRequest, 'denied');
    };
    const cancelPointerLock = () => {
        const request = lockRequest;
        if (request !== undefined && !request.canceled) {
            request.canceled = request.settled = true;
            if (request.abort !== undefined)
                request.signal?.removeEventListener('abort', request.abort);
            request.resolve({ status: 'canceled' });
        }
        mouse.clear();
        exitLock();
    };
    page?.addEventListener('pointerlockchange', lockChange);
    page?.addEventListener('pointerlockerror', lockError);
    const pointer = {
        get x() {
            return point.x;
        },
        get y() {
            return point.y;
        },
        get down() {
            return pointerOwner !== undefined;
        },
        get pressed() {
            return point.pressed;
        },
        get released() {
            return point.released;
        },
        get buttons() {
            return mouse.buttons;
        },
        get pressedButtons() {
            return mouse.pressed;
        },
        get releasedButtons() {
            return mouse.released;
        },
        get swipe() {
            return point.swipe;
        },
        get dx() {
            return point.dx;
        },
        get dy() {
            return point.dy;
        },
        get wheel() {
            return point.wheel;
        },
        lock(options = {}) {
            if (options === null ||
                typeof options !== 'object' ||
                (options.unadjustedMovement !== undefined && typeof options.unadjustedMovement !== 'boolean') ||
                (options.signal !== undefined &&
                    (typeof options.signal.aborted !== 'boolean' ||
                        typeof options.signal.addEventListener !== 'function' ||
                        typeof options.signal.removeEventListener !== 'function')))
                throw invalid('lock takes a raw movement option and an abort signal');
            if (disposed || options.signal?.aborted)
                return Promise.resolve({ status: 'canceled' });
            if (lockRequest !== undefined)
                return lockRequest.canceled ? Promise.resolve({ status: 'canceled' }) : lockRequest.promise;
            if (ownsLock())
                return Promise.resolve({ status: 'locked' });
            const ask = surface.requestPointerLock;
            if (typeof ask !== 'function')
                return Promise.resolve({ status: 'unavailable' });
            let resolve;
            const promise = new Promise(done => {
                resolve = done;
            });
            const request = {
                promise,
                resolve,
                signal: options.signal,
                abort: undefined,
                canceled: false,
                settled: false
            };
            lockRequest = request;
            if (options.signal !== undefined) {
                request.abort = () => {
                    if (lockRequest === request)
                        cancelPointerLock();
                };
                options.signal.addEventListener('abort', request.abort, { once: true });
            }
            try {
                const asked = options.unadjustedMovement === undefined
                    ? ask.call(surface)
                    : ask.call(surface, { unadjustedMovement: options.unadjustedMovement });
                if (asked !== null && typeof asked === 'object' && 'then' in asked)
                    Promise.resolve(asked).then(() => {
                        if (ownsLock())
                            settleLock(request, 'locked');
                    }, () => settleLock(request, 'denied'));
                if (ownsLock())
                    settleLock(request, 'locked');
            }
            catch {
                settleLock(request, 'denied');
            }
            return promise;
        },
        get lockPending() {
            return lockRequest !== undefined && !lockRequest.canceled;
        },
        unlock() {
            cancelPointerLock();
        },
        get locked() {
            return ownsLock();
        },
        over(node) {
            if (!seen(node))
                return false;
            const box = boxOf(node);
            return (box !== undefined && point.x >= box.left && point.x <= box.right && point.y >= box.top && point.y <= box.bottom);
        }
    };
    const keyboardTarget = embedded ? surface : win;
    const addedTabIndex = embedded && !surface.hasAttribute('tabindex');
    if (addedTabIndex)
        surface.tabIndex = 0;
    const listening = [
        [keyboardTarget, 'keydown', keyDown],
        [keyboardTarget, 'keyup', keyUp],
        [win, 'blur', letGo],
        [win, 'focus', activatePad],
        [win, 'pagehide', retirePadSample],
        [surface, 'pointerdown', pointerDown],
        [win, 'pointermove', moved],
        [surface, 'wheel', turned],
        [win, 'pointerup', pointerUp],
        [win, 'pointercancel', pointerCancel],
        [win, 'mousedown', mouse.mouse],
        [win, 'mouseup', mouse.mouse]
    ];
    if (page)
        listening.push([
            page,
            'visibilitychange',
            () => {
                if (page.hidden) {
                    retirePadSample();
                    mouse.clear();
                    cancelPointerLock();
                }
            }
        ]);
    if (embedded)
        listening.push([surface, 'blur', leaveCanvas]);
    let resizeObserver;
    if (revision !== undefined && page) {
        // Input is observed after its ordinary dispatch. A burst of events requests only the next submitted frame.
        for (const [target, type] of [...listening])
            listening.push([target, type, invalidate]);
        listening.push([win, 'resize', invalidate], [page, 'visibilitychange', invalidate], [surface, 'webglcontextrestored', invalidate]);
        if (typeof ResizeObserver === 'function') {
            // An observer's first notice tells the size the canvas already had, after the first frame may have been drawn
            // at it. A draw is asked for when the size is another than the last one known; unknown, it is.
            const box = typeof surface.getBoundingClientRect === 'function'
                ? uprightSize(surface.getBoundingClientRect(), canvasTurn(surface))
                : undefined;
            let knownWidth = box?.width ?? Number.NaN, knownHeight = box?.height ?? Number.NaN;
            resizeObserver = new ResizeObserver(entries => {
                const size = entries[entries.length - 1]?.contentRect;
                if (size !== undefined && size.width === knownWidth && size.height === knownHeight)
                    return;
                knownWidth = size?.width ?? Number.NaN;
                knownHeight = size?.height ?? Number.NaN;
                invalidate();
            });
            resizeObserver.observe(surface);
        }
    }
    // Another page of the origin changed the storage: what it holds is no longer what this game last saved there.
    listening.push([win, 'storage', ((event) => saves.changed(event.key))]);
    for (const [target, type, listener] of listening)
        target.addEventListener(type, listener, { passive: false });
    // Sound effects and music, from the game's own mixer.
    const audio = createPlayAudio({
        enabled: enableAudio,
        scope,
        disposed: () => disposed,
        paused: () => paused,
        ...(driver?.mixer && { mixer: driver.mixer })
    });
    const { sfx, music } = audio;
    let timers = [];
    /**
     * The most calls of one repeat in one step. A step brings at most 0.8 s of play, a tenth of a second at a time scale
     * of 8, which holds 192 calls of the shortest repeat; this guards a frame against a timer that would never end it.
     */
    const MOST_REPEATS_PER_STEP = 1000;
    /** Seconds of steps round when they are added up, so three sixtieths of a second may come to a little less than 0.05. */
    const ROUNDING = 1e-6;
    const timer = (seconds, callback, repeat) => {
        if (!finite(seconds) || seconds < 0 || typeof callback !== 'function')
            throw invalid('a timer is a number of seconds, 0 or more, and a function');
        // A repeat of no length would never let the frame end.
        const entry = { at: time + seconds, every: repeat ? Math.max(seconds, 1 / 240) : 0, callback, live: true };
        timers.push(entry);
        return () => {
            entry.live = false;
        };
    };
    // Tweens start by themselves at the next update, so a chain is written without a last `.start()`. Each is
    // watched until it has finished or been stopped, which is when its `done` resolves.
    let waiting = [];
    let moving = [];
    function stopMotions() {
        waiting = [];
        const ending = moving;
        moving = [];
        for (const entry of ending) {
            entry.motion.stop();
            entry.settle();
        }
    }
    const pieces = [];
    let nextPiece = 0;
    // Text.
    const removers = new WeakMap();
    // The pictures of `game.image` that have not ended, each with the sprite that holds it. No scope owns them, so the
    // game's scope ends what is left of them when it closes, newest first, as it did when it owned them.
    const images = new Set();
    scope.use({
        dispose() {
            let failure;
            for (const { picture, holder } of [...images].reverse())
                for (const part of [picture, holder])
                    try {
                        part.dispose();
                    }
                    catch (cause) {
                        failure ??= { cause };
                    }
            images.clear();
            if (failure !== undefined)
                throw failure.cause;
        }
    });
    // What update makes in every frame, to be told once: a text, a shape or a sprite made each frame is drawn anew each
    // frame, where made once in setup it would only change.
    let inUpdate = false, making = 0;
    const madeThisFrame = new Set(), madeStreak = new Map(), toldMade = new Set();
    const made = (call) => {
        if (inUpdate && making === 0)
            madeThisFrame.add(call);
    };
    const noteMade = () => {
        for (const call of new Set([...madeStreak.keys(), ...madeThisFrame])) {
            if (!madeThisFrame.has(call)) {
                madeStreak.delete(call);
                continue;
            }
            const frames = (madeStreak.get(call) ?? 0) + 1;
            madeStreak.set(call, frames);
            if (frames === MADE_EVERY_FRAMES && !toldMade.has(call)) {
                toldMade.add(call);
                tellWarning({
                    code: 'PLAY_MADE_EVERY_FRAME',
                    message: `${call} was called in update in each of the last ${MADE_EVERY_FRAMES} frames: make it once in setup and change it when it changes.`
                });
            }
        }
        madeThisFrame.clear();
    };
    const tellWarning = (warning) => {
        const frozen = Object.freeze(warning);
        const agent = globalThis.__egretAgent;
        if (typeof agent?.warning === 'function')
            try {
                agent.warning(frozen);
            }
            catch {
                /* The tool's own failure, not the game's. */
            }
        // A handler that throws is a failure of the frame, as an update that throws is.
        options.onWarning?.(frozen);
    };
    const texts = createPlayTexts({
        browser,
        page,
        ...(driver?.measureTextInk && { measureTextInk: driver.measureTextInk }),
        fontFamily: () => fontFamily,
        density: playDensity,
        scope,
        stage,
        world,
        ui,
        glass,
        cover,
        removers,
        generation: () => generation,
        disposed: () => disposed,
        made
    });
    const text = texts.text;
    // The step of every frame.
    let time = 0, timeScale = 1, paused = false, stopped = 0, shakeAmount = 0, shakeLeft = 0, shakeSpan = 1, flashLeft = 0, flashSpan = 1, disposed = false;
    // What `remove` took off the stage, until it is ended.
    const left = new WeakSet();
    let leaving = [];
    const endRemoved = () => {
        if (leaving.length === 0)
            return;
        const ending = leaving;
        leaving = [];
        for (const node of ending)
            if (!node.isDisposed)
                node.dispose();
    };
    // The seconds of the wall this frame, for what follows the state at its end: the views and their semantics.
    let frameSeconds = 0;
    const endFrame = () => {
        const seconds = frameSeconds;
        frameSeconds = 0;
        if (!disposed) {
            placeAllPinned(false);
            views.tick(seconds);
            texts.syncVisibility();
            if (options.semantics !== undefined)
                try {
                    options.semantics.publish();
                }
                catch (cause) {
                    failure ??= { cause };
                }
            // The receipt describes the same freshly published names and geometry.
            tellControls(seconds);
        }
        endRemoved();
        touch.sync();
        wentDown.clear();
        cameUp.clear();
        point.pressed = false;
        point.released = false;
        mouse.endStep();
        point.swipe = undefined;
        point.dx = point.dy = point.wheel = 0;
    };
    // What the function of a tap threw, now or when its promise failed: it stops the game at the next step, as what
    // `update` throws does, and is told the same way.
    let failure;
    let disposal;
    let setupRequest;
    // Publish the promise before invoking code that can reenter restart or disposal.
    function pending() {
        let resolve, reject;
        const promise = new Promise((done, fail) => {
            resolve = done;
            reject = fail;
        });
        return { promise, resolve, reject };
    }
    function step(real, seconds) {
        frameSeconds = real;
        for (const node of [...boundsAreas.keys()])
            fitBoundsArea(node);
        for (const [node, button] of [...tapButtons])
            if (node.isDisposed) {
                tapButtons.delete(node);
                button.remove();
            }
        if (failure !== undefined) {
            const { cause } = failure;
            failure = undefined;
            throw cause;
        }
        const version = generation;
        padSampled = false;
        if (pads !== undefined && padActive && page?.visibilityState !== 'hidden') {
            try {
                pads.poll();
                padSampled = true;
            }
            catch {
                // A failed browser read must not retain the analog face or gameplay button state.
                pads.input.release();
                retirePadSample();
            }
        }
        if (padSampled)
            pollPadButtons();
        // A modal may open between steps while the floating stick's owner stays down.
        touch.sync();
        if (disposed || version !== generation || playLoop.state !== 'running') {
            endFrame();
            return;
        }
        const active = () => !disposed &&
            api !== undefined &&
            !paused &&
            stopped <= 0 &&
            version === generation &&
            playLoop.state === 'running';
        // Bars, boxes of words and menus answer while the game is paused, as buttons do, and while `setup` awaits one.
        if (!disposed && playLoop.state === 'running') {
            widgets.tick(real);
            audio.tick(real);
        }
        if (api === undefined || paused || disposed || playLoop.state !== 'running') {
            endFrame();
            return;
        }
        if (seconds > 0 && stopped <= 0) {
            if (waiting.length > 0) {
                const starting = waiting;
                waiting = [];
                for (let index = 0; index < starting.length; index++) {
                    const motion = starting[index];
                    if (motion.state === 'idle')
                        motion.start();
                    if (!active()) {
                        if (!disposed && version === generation && api !== undefined)
                            waiting.push(...starting.slice(index + 1).filter(motion => motion.state === 'idle'));
                        endFrame();
                        return;
                    }
                }
            }
            if (moving.length > 0)
                moving = moving.filter(entry => {
                    if (entry.motion.state !== 'finished' && entry.motion.state !== 'stopped')
                        return true;
                    entry.settle();
                    return false;
                });
            if (timers.length > 0) {
                // A timer may add or call off timers; those added now wait for the next step. A repeat is called once for each
                // time it falls due in the step, as at a high time scale or after a long frame, and keeps its phase.
                const due = timers;
                timers = [];
                for (let index = 0; index < due.length; index++) {
                    const entry = due[index];
                    for (let calls = 0; entry.live && entry.at <= time + ROUNDING; calls++) {
                        if (entry.every <= 0)
                            entry.live = false;
                        else if (calls < MOST_REPEATS_PER_STEP)
                            entry.at += entry.every;
                        else {
                            // More than a step should hold: the rest of the calls due now are left out, and the next comes in phase.
                            entry.at += Math.floor((time + ROUNDING - entry.at) / entry.every + 1) * entry.every;
                            break;
                        }
                        entry.callback();
                        if (disposed || version !== generation || api === undefined) {
                            endFrame();
                            return;
                        }
                        // Paused or stopped by a hit: the calls still due come when the game goes on.
                        if (!active())
                            break;
                    }
                    if (entry.live)
                        timers.push(entry);
                    if (!active()) {
                        timers.push(...due.slice(index + 1).filter(entry => entry.live));
                        endFrame();
                        return;
                    }
                }
            }
            inUpdate = true;
            try {
                update?.(seconds, api);
            }
            finally {
                inUpdate = false;
            }
            noteMade();
            if (!active()) {
                endFrame();
                return;
            }
            for (const piece of pieces) {
                if (piece.life <= 0)
                    continue;
                piece.life -= seconds;
                if (piece.life <= 0) {
                    piece.node.visible = false;
                    continue;
                }
                piece.vy += piece.gravity * seconds;
                piece.node.x += piece.vx * seconds;
                piece.node.y += piece.vy * seconds;
                const left = piece.life / piece.span;
                piece.node.alpha = left;
                piece.node.scaleX = piece.node.scaleY = 0.4 + 0.6 * left;
            }
        }
        // The shake and the flash run on the clock of the wall, so a hit stop does not freeze them.
        let dx = 0, dy = 0;
        if (shakeLeft > 0) {
            shakeLeft -= real;
            const strength = shakeAmount * Math.max(0, shakeLeft / shakeSpan);
            dx = (Math.random() * 2 - 1) * strength;
            dy = (Math.random() * 2 - 1) * strength;
        }
        shiftX = dx;
        shiftY = dy;
        placeWorldLayers();
        if (flashLeft > 0) {
            flashLeft -= real;
            cover.alpha = Math.max(0, flashLeft / flashSpan) * (reduced ? 0.3 : 0.85);
            if (flashLeft <= 0)
                cover.visible = false;
        }
        endFrame();
    }
    const storage = driver?.storage ??
        (() => {
            try {
                return win.localStorage;
            }
            catch {
                return undefined;
            }
        })();
    const saves = playSaves(storage, key => 'egret.play:' + (options.saveKey ?? win.location?.pathname ?? '') + ':' + key);
    function resetRound() {
        keyClaims.clear();
        mouse.clear();
        audio.endMusic(0.3);
        widgets.reset();
        views.reset();
        badges.clear();
        touch.reset();
        touchHeld.clear();
        touchStick.x = touchStick.y = 0;
        timers = [];
        audio.stopLoops();
        stopMotions();
        for (const made of [world, ui, glass])
            while (made.numChildren > 0)
                game.remove(made.getChildAt(0));
        endRemoved();
        for (const piece of pieces) {
            piece.life = 0;
            piece.node.visible = false;
        }
        view.x = view.y = 0;
        time = 0;
        timeScale = 1;
        paused = false;
        stopped = shakeLeft = flashLeft = 0;
        shiftX = shiftY = 0;
        placeWorldLayers();
        cover.visible = false;
    }
    function runSetup(restarting) {
        if (setupRequest !== undefined)
            return setupRequest.promise;
        const request = pending();
        setupRequest = request;
        generation++;
        api = undefined;
        void (async () => {
            try {
                if (restarting) {
                    failure = undefined;
                    resetRound();
                }
                if (disposed)
                    return;
                await setup?.(game);
                if (disposed)
                    return;
                placeWorldLayers();
                options.arrange?.(game);
                if (disposed)
                    return;
                placeWorldLayers();
                // A tap that returned an unsuccessful restart may have failed the loop.
                // An explicit retry resumes it, while a deliberately stopped loop stays idle.
                if (restarting && playLoop.state === 'failed')
                    playLoop.start();
                api = game;
                request.resolve();
            }
            catch (cause) {
                // Failed setup may already have placed objects or scheduled work.
                // Keep updates suspended and leave a clean scene for the next attempt.
                if (restarting && !disposed) {
                    try {
                        resetRound();
                    }
                    catch (cleanupFailure) {
                        request.reject(new AggregateError([cause, cleanupFailure], 'Play restart and cleanup failed'));
                        return;
                    }
                }
                request.reject(cause);
            }
            finally {
                if (setupRequest === request)
                    setupRequest = undefined;
            }
        })();
        return request.promise;
    }
    // The screen kept awake while the game asks: made when it first asks, and let go with the game.
    let wake;
    const game = {
        invalidate,
        get width() {
            return shown.design.width;
        },
        get height() {
            return shown.design.height;
        },
        get orientation() {
            return shown.orientation;
        },
        get screen() {
            return Object.freeze({
                // Never -0, which a test of equality tells from 0.
                x: -shown.designRect.x || 0,
                y: -shown.designRect.y || 0,
                width: shown.width,
                height: shown.height
            });
        },
        get safe() {
            return Object.freeze({
                x: shown.safe.x - shown.designRect.x || 0,
                y: shown.safe.y - shown.designRect.y || 0,
                width: shown.safe.width,
                height: shown.safe.height
            });
        },
        get time() {
            return time;
        },
        world,
        ui,
        view,
        keys,
        pointer,
        sfx,
        random,
        get timeScale() {
            return timeScale;
        },
        set timeScale(value) {
            if (finite(value) && value >= 0)
                timeScale = Math.min(value, 8);
        },
        get frameRate() {
            return playLoop.frameRate;
        },
        set frameRate(value) {
            playLoop.frameRate = readFrameRate(value);
        },
        get fontFamily() {
            return fontFamily;
        },
        set fontFamily(value) {
            fontFamily = playFontFamily(value);
        },
        sprite(draw, into = world) {
            made('game.sprite');
            const node = scope.use(new Sprite());
            if (draw !== undefined)
                draw(node.graphics);
            into.addChild(node);
            return node;
        },
        rect(x, y, w, h, color, into) {
            if (![x, y, w, h].every(finite) || w < 0 || h < 0 || !colour(color))
                throw invalid('rect takes x, y, a width, a height and a colour');
            if (into !== undefined && !(into instanceof Sprite))
                throw invalid('the layer of a rect is a sprite');
            made('game.rect');
            making++;
            let node;
            try {
                node = game.sprite(g => {
                    g.beginFill(color)
                        .drawRect(-w / 2, -h / 2, w, h)
                        .endFill();
                }, into);
            }
            finally {
                making--;
            }
            node.x = x;
            node.y = y;
            return node;
        },
        circle(x, y, radius, color, into) {
            if (![x, y, radius].every(finite) || radius < 0 || !colour(color))
                throw invalid('circle takes x, y, a radius and a colour');
            if (into !== undefined && !(into instanceof Sprite))
                throw invalid('the layer of a circle is a sprite');
            made('game.circle');
            making++;
            let node;
            try {
                node = game.sprite(g => {
                    g.beginFill(color).drawCircle(0, 0, radius).endFill();
                }, into);
            }
            finally {
                making--;
            }
            node.x = x;
            node.y = y;
            return node;
        },
        text,
        button(words, o, onTap) {
            if (o === null || typeof o !== 'object' || !finite(o.x) || !finite(o.y) || typeof onTap !== 'function')
                throw invalid('a button takes its words, { x, y } and a function');
            const { width: w = 160, height: h = 44, color = 0x3b82f6, textColor = 0xffffff } = o;
            if (!finite(w) || !finite(h) || w <= 0 || h <= 0 || !colour(color) || !colour(textColor))
                throw invalid('a button has a width and a height above 0 and colours');
            made('game.button');
            making++;
            try {
                const node = game.sprite(g => {
                    g.beginFill(color)
                        .drawRoundRect(-w / 2, -h / 2, w, h, Math.min(w, h) * 0.25)
                        .endFill();
                }, o.layer ?? ui);
                node.x = o.x;
                node.y = o.y;
                node.label = text(words, {
                    size: finite(o.size) && o.size > 0 ? o.size : h * 0.45,
                    color: textColor,
                    align: 'center',
                    baseline: 'middle',
                    layer: node
                });
                game.onTap(node, onTap);
                return node;
            }
            finally {
                making--;
            }
        },
        toFront(node) {
            if (node === undefined || node === null || node.isDisposed)
                return;
            node.parent?.addChild(node);
        },
        remove(node) {
            if (node === undefined || node === null || node.isDisposed || left.has(node))
                return;
            left.add(node);
            removers.get(node)?.();
            // Off the stage at once, and ended when the step is over: the rest of an update that still holds it, as a
            // loop over a list it was in does, may set it without failing.
            node.parent?.removeChild(node);
            leaving.push(node);
        },
        onTap(node, callback, tapOptions) {
            if (typeof callback !== 'function')
                throw invalid('onTap takes a sprite and a function');
            if (tapOptions !== undefined && (tapOptions === null || typeof tapOptions !== 'object'))
                throw invalid('the options of onTap are { name }');
            const name = tapOptions?.name;
            if (name !== undefined && (typeof name !== 'string' || name.trim() === '' || name.length > 1024))
                throw invalid('the name of a tap is words');
            if (name !== undefined)
                tapNames.set(node, name);
            const tap = (activation) => {
                const round = generation;
                tapListener(() => callback(activation), cause => {
                    // A delayed input callback belongs to the round that received the press.
                    if (!disposed && generation === round)
                        failure ??= { cause };
                })();
            };
            if (name !== undefined && options.semantics !== undefined) {
                tapButtons.get(node)?.remove();
                tapButtons.set(node, options.semantics.add({
                    id: 'play-tap-' + ++tapButtonCount,
                    role: 'button',
                    describe: () => {
                        const box = node.isDisposed ? undefined : boxOf(node);
                        let shownNow = box !== undefined;
                        for (let at = node; shownNow && at !== undefined; at = at.parent) {
                            if (at.isDisposed || !at.visible || at.alpha === 0)
                                shownNow = false;
                            else if (at === stage)
                                break;
                            else if (at.parent === undefined)
                                shownNow = false;
                        }
                        return {
                            name,
                            bounds: box === undefined
                                ? { x: 0, y: 0, width: 0, height: 0 }
                                : { x: box.left, y: box.top, width: box.right - box.left, height: box.bottom - box.top },
                            hidden: !shownNow
                        };
                    },
                    onActivate: () => tap(semanticTapActivation(node))
                }));
            }
            if (browser.pointer === undefined)
                return;
            node.touchEnabled = true;
            node.on(browser.pointer.events.tap, event => tap(pointerTapActivation(node, event)));
            areaFromBounds(node);
            listTappable(node);
        },
        toStage(x, y) {
            if (!finite(x) || !finite(y))
                throw invalid('toStage takes two numbers');
            return { x: x + shown.designRect.x, y: y + shown.designRect.y };
        },
        fromStage(x, y) {
            if (!finite(x) || !finite(y))
                throw invalid('fromStage takes two numbers');
            return { x: x - shown.designRect.x, y: y - shown.designRect.y };
        },
        gestures(node, handlers) {
            if (handlers === null || typeof handlers !== 'object')
                throw invalid('gestures takes a sprite and { hold, doubleTap, drag, swipe, pinch }');
            for (const name of ['doubleTap', 'hold', 'drag', 'swipe', 'pinch'])
                if (handlers[name] !== undefined && typeof handlers[name] !== 'function')
                    throw invalid('gestures: ' + name + ' is a function');
            const input = browser.pointer;
            if (input === undefined)
                return () => { };
            node.touchEnabled = true;
            areaFromBounds(node);
            listTappable(node);
            const round = generation;
            // Places in the game's units; what a handler throws stops the game, as a tap's does.
            const told = (handler, place) => handler === undefined
                ? undefined
                : (value) => {
                    if (disposed || generation !== round)
                        return;
                    try {
                        handler(place(value));
                    }
                    catch (cause) {
                        failure ??= { cause };
                    }
                };
            const inGame = (value) => Object.freeze({ ...value, x: value.x - shown.designRect.x, y: value.y - shown.designRect.y });
            const made = createGestures({
                engine,
                scope,
                input,
                target: node,
                ...(handlers.doubleTap === undefined ? {} : { onDoubleTap: told(handlers.doubleTap, inGame) }),
                ...(handlers.hold === undefined ? {} : { onHold: told(handlers.hold, inGame) }),
                ...(handlers.drag === undefined ? {} : { onDrag: told(handlers.drag, inGame) }),
                ...(handlers.swipe === undefined ? {} : { onSwipe: told(handlers.swipe, swipe => swipe) }),
                ...(handlers.pinch === undefined ? {} : { onPinch: told(handlers.pinch, inGame) })
            });
            return () => made.dispose();
        },
        show(description, viewOptions) {
            return views.view(description, viewOptions);
        },
        dragAndDrop() {
            const input = browser.pointer;
            if (input === undefined)
                throw invalid('drag and drop needs pointer input');
            const made = createDragAndDrop({ engine, scope, input, layer: glass });
            const guarded = (fn) => (...args) => {
                try {
                    fn(...args);
                }
                catch (cause) {
                    failure ??= { cause };
                }
            };
            return {
                source(node, o) {
                    if (o === null || typeof o !== 'object' || typeof o.data !== 'function')
                        throw invalid('source takes a sprite and { data, ghost }');
                    node.touchEnabled = true;
                    areaFromBounds(node);
                    listTappable(node);
                    return made.source({ node, data: o.data, ...(o.ghost === undefined ? {} : { ghost: o.ghost }) });
                },
                target(node, o) {
                    if (o === null || typeof o !== 'object' || typeof o.drop !== 'function')
                        throw invalid('target takes a sprite and { drop, accepts, hover }');
                    return made.target({
                        node,
                        drop: guarded((data) => o.drop(data)),
                        ...(o.accepts === undefined ? {} : { accepts: o.accepts }),
                        ...(o.hover === undefined ? {} : { hover: guarded(o.hover) })
                    });
                },
                get dragging() {
                    return made.dragging;
                }
            };
        },
        overlaps,
        hits,
        hitsAll,
        pushOut,
        near,
        tiles: (rows, o = {}) => createPlayTiles(rows, o, layer => game.sprite(undefined, layer), world),
        mix(a, b, t) {
            if (!colour(a) || !colour(b) || !finite(t))
                throw invalid('mix takes two colours 0xRRGGBB and a number');
            const k = Math.min(1, Math.max(0, t)), part = (shift) => Math.round(((a >> shift) & 255) + (((b >> shift) & 255) - ((a >> shift) & 255)) * k) << shift;
            return part(16) | part(8) | part(0);
        },
        tween(target) {
            const motion = animate(engine, scope, target);
            let settle;
            const done = new Promise(resolve => {
                settle = resolve;
            });
            Object.defineProperty(motion, 'done', { value: done, enumerable: true });
            waiting.push(motion);
            moving.push({ motion: motion, settle });
            return motion;
        },
        wait(seconds) {
            return new Promise(resolve => {
                timer(seconds, resolve, false);
            });
        },
        after: (seconds, callback) => timer(seconds, callback, false),
        every: (seconds, callback) => timer(seconds, callback, true),
        get reducedMotion() {
            return reduced;
        },
        set reducedMotion(value) {
            if (typeof value !== 'boolean')
                throw invalid('reducedMotion is true or false');
            reduced = value;
            followSystem = false;
            if (value)
                shakeLeft = 0;
        },
        shake(amount = 6, seconds = 0.25) {
            if (reduced || !finite(amount) || !finite(seconds) || amount <= 0 || seconds <= 0)
                return;
            shakeAmount = Math.max(shakeLeft > 0 ? shakeAmount : 0, Math.min(amount, Math.max(game.width, game.height)));
            shakeLeft = shakeSpan = Math.min(seconds, 5);
        },
        flash(color = 0xffffff, seconds = 0.15) {
            if (!colour(color) || !finite(seconds) || seconds <= 0)
                return;
            cover.graphics.clear().beginFill(color).drawRect(0, 0, shown.width, shown.height).endFill();
            cover.visible = true;
            cover.alpha = reduced ? 0.3 : 0.85;
            flashLeft = flashSpan = Math.min(seconds, 5);
        },
        hitStop(seconds = 0.06) {
            if (finite(seconds) && seconds > 0)
                stopped = Math.max(stopped, Math.min(seconds, 1));
        },
        burst(x, y, o = {}) {
            if (!finite(x) || !finite(y) || o === null || typeof o !== 'object')
                return;
            const color = colour(o.color) ? o.color : 0xffffff, size = finite(o.size) && o.size > 0 ? o.size : 3, count = Math.max(0, Math.min(64, finite(o.count) ? Math.round(o.count) : 12)), speed = finite(o.speed) ? o.speed : 160, life = finite(o.life) && o.life > 0 ? o.life : 0.5, gravity = finite(o.gravity) ? o.gravity : 0;
            const drawn = color + ':' + size;
            for (let i = 0; i < count; i++) {
                let piece = pieces[nextPiece];
                if (piece === undefined) {
                    piece = {
                        node: effects.addChild(scope.use(new Sprite())),
                        vx: 0,
                        vy: 0,
                        gravity: 0,
                        life: 0,
                        span: 1,
                        drawn: ''
                    };
                    pieces[nextPiece] = piece;
                }
                nextPiece = (nextPiece + 1) % PIECES;
                if (piece.drawn !== drawn) {
                    piece.node.graphics.clear().beginFill(color).drawCircle(0, 0, size).endFill();
                    piece.drawn = drawn;
                }
                const angle = Math.random() * Math.PI * 2, fast = speed * (0.35 + Math.random() * 0.65);
                piece.vx = Math.cos(angle) * fast;
                piece.vy = Math.sin(angle) * fast;
                piece.gravity = gravity;
                piece.life = piece.span = life * (0.6 + Math.random() * 0.4);
                piece.node.x = x;
                piece.node.y = y;
                piece.node.alpha = 1;
                piece.node.scaleX = piece.node.scaleY = 1;
                piece.node.visible = true;
            }
        },
        save: saves.save,
        load: saves.load,
        pause() {
            paused = true;
            touch.cancelFloating();
            audio.hold(true);
        },
        resume() {
            paused = false;
            audio.hold(false);
        },
        get paused() {
            return paused;
        },
        restart() {
            return disposed ? Promise.resolve() : runSetup(true);
        },
        keepAwake(on) {
            if (typeof on !== 'boolean')
                throw invalid('keepAwake takes true or false');
            if (disposed || (wake === undefined && !on))
                return Promise.resolve('off');
            wake ??= createBrowserWakeLock(page ? { document: page, navigator: win.navigator ?? {} } : (driver?.wakePage ?? { navigator: {} }));
            return wake.keepAwake(on);
        },
        get wakeLock() {
            return wake?.status ?? 'off';
        },
        async image(url, o = {}) {
            if (typeof url !== 'string' || url === '')
                throw invalid('image takes the address of a picture');
            if (o === null || typeof o !== 'object')
                throw invalid('the options of an image are an object');
            const into = o.layer === undefined || o.layer === 'world' ? world : o.layer === 'ui' ? ui : o.layer;
            if (!(into instanceof Sprite) || into.isDisposed)
                throw invalid("layer is 'ui', 'world' or a sprite");
            const round = generation;
            const lease = await browser.loadTexture(url);
            if (disposed || generation !== round || into.isDisposed || left.has(into)) {
                lease.release();
                throw invalid('the layer stopped accepting this image while it loaded');
            }
            // No scope takes the picture or the sprite that holds it: they end with the sprite they are in, whoever made it.
            let picture;
            try {
                picture = new Bitmap(lease);
            }
            catch (cause) {
                lease.release();
                throw cause;
            }
            const image = {
                picture,
                holder: new PlayImage(() => {
                    // A picture the game has put elsewhere keeps the texture it shows until the game ends, as it always did.
                    if (!picture.isDisposed)
                        return;
                    images.delete(image);
                    lease.release();
                })
            };
            images.add(image);
            const { holder } = image;
            try {
                // The portable atlas, and a picture of compressed blocks, have only the base level. Keep linear sampling
                // without requesting a mip chain.
                picture.sharedMaterial =
                    o.smooth === false ? SHARP : driver || lease.value.compressedImageData !== null ? LINEAR : SMOOTH;
                const own = { width: picture.width, height: picture.height }, w = finite(o.width) && o.width > 0 ? o.width : undefined, h = finite(o.height) && o.height > 0 ? o.height : undefined;
                const sx = w !== undefined ? w / own.width : h !== undefined ? h / own.height : 1, sy = h !== undefined ? h / own.height : sx;
                picture.scaleX = sx;
                picture.scaleY = sy;
                picture.x = (-own.width * sx) / 2;
                picture.y = (-own.height * sy) / 2;
                holder.addChild(picture);
                holder.x = finite(o.x) ? o.x : 0;
                holder.y = finite(o.y) ? o.y : 0;
                into.addChild(holder);
            }
            catch (cause) {
                // Nothing holds it, so it ends here with its picture and lets the texture go.
                picture.dispose();
                holder.dispose();
                throw cause;
            }
            removers.set(holder, () => {
                // Detach the bitmap before revoking its texture lease. Its disposal still follows the normal frame boundary.
                game.remove(picture);
                lease.release();
            });
            return holder;
        },
        bar: options => widgets.bar(options),
        toast: (words, options) => widgets.toast(words, options),
        say: (words, options) => widgets.say(words, options),
        menu: (items, options) => widgets.menu(items, options),
        get asking() {
            return widgets.asking || views.asking;
        },
        get device() {
            return device;
        },
        confirm: (question, confirmOptions) => views.confirm(question, confirmOptions),
        select: (choices, selectOptions) => views.select(choices, selectOptions),
        get editing() {
            return views.editing;
        },
        hints: list => views.hints(list),
        get uiScale() {
            return uiScaleNow();
        },
        pin(node, pin, options = {}) {
            if (node === null || typeof node !== 'object' || typeof node.getBounds !== 'function')
                throw invalid('pin takes a node of the game');
            if (!isScreenPin(pin))
                throw invalid('a pin is at most one of left, right, centerX and one of top, bottom, centerY');
            const area = options?.area ?? 'safe';
            if (area !== 'safe' && area !== 'screen')
                throw invalid("a pin's area is 'safe' or 'screen'");
            const held = { pin: Object.freeze({ ...pin }), area, last: undefined };
            pinned.set(node, held);
            placePinned(node, held, true);
            return Object.freeze({
                get pin() {
                    return held.pin;
                },
                set(next) {
                    if (!isScreenPin(next))
                        throw invalid('a pin is at most one of left, right, centerX and one of top, bottom, centerY');
                    held.pin = Object.freeze({ ...next });
                    if (pinned.get(node) === held)
                        placePinned(node, held, true);
                },
                dispose() {
                    if (pinned.get(node) === held)
                        pinned.delete(node);
                }
            });
        },
        loading: (tasks, loadingOptions) => views.loading(tasks, loadingOptions),
        badges,
        compact: (value, compactOptions) => formatCompact(value, { locale: /^zh\b/i.test(win.navigator?.language ?? '') ? 'zh' : 'en', ...compactOptions }),
        request: send => createRequest(send),
        touchStick: options => touch.stick(options),
        touchButton: (words, options) => touch.button(words, options),
        music,
        browser,
        engine,
        scope,
        canvas: surface,
        dispose() {
            if (disposal !== undefined)
                return disposal;
            const close = pending();
            disposal = close.promise;
            disposed = true;
            api = undefined;
            keyClaims.clear();
            cancelPointerLock();
            if (lockRequest === undefined)
                removeLockListeners();
            unwatchMotion();
            stopPassing?.();
            wake?.dispose();
            // Caller-controlled loading can outlive the game. Release its waiters now;
            // late completion cannot re-enable updates or restart the closed loop.
            setupRequest?.reject(new EgretError('SCOPE_CLOSED'));
            setupRequest = undefined;
            void (async () => {
                let touchFailure;
                try {
                    touch.cancelFloating('dispose');
                }
                catch (cause) {
                    touchFailure = { cause };
                }
                try {
                    audio.stopLoops();
                    views.reset();
                    resizeObserver?.disconnect();
                    for (const [target, type, listener] of listening)
                        target.removeEventListener(type, listener);
                    if (addedTabIndex && surface.getAttribute('tabindex') === '0')
                        surface.removeAttribute('tabindex');
                    await browser.dispose();
                    if (touchFailure !== undefined)
                        throw touchFailure.cause;
                }
                finally {
                    overlay?.dispose();
                    holder?.remove();
                }
            })().then(close.resolve, close.reject);
            return disposal;
        }
    };
    pressOrigins.set(game, () => ({ x: point.fromX, y: point.fromY }));
    readySessions.set(game, () => !disposed && setupRequest === undefined && api === game);
    cover.visible = false;
    // A menu or a box of words that the first `setup` awaits starts the frames, so it is seen and answered. Otherwise
    // they start when `setup` has finished, as they always have. The game's own steps, timers and tweens begin then.
    const widgets = createPlayWidgets(game, () => {
        if (!disposed && browser.loop.state === 'idle')
            browser.loop.start();
    });
    const views = createPlayViews(game, {
        failed: cause => {
            failure ??= { cause };
        },
        semantics: () => options.semantics,
        uiScale: () => uiScaleNow()
    });
    const touch = createPlayTouch(game, {
        hold(key) {
            const code = codeOf(key);
            touchHeld.add(code);
            if (!held.has(code)) {
                held.add(code);
                wentDown.add(code);
            }
        },
        letGo(key) {
            const code = codeOf(key);
            touchHeld.delete(code);
            if (!physicalKeys.has(code) && !gameplayPadCodes.has(code) && held.delete(code))
                cameUp.add(code);
        },
        stick(x, y) {
            touchStick.x = x;
            touchStick.y = y;
        },
        toStage: (x, y) => {
            const at = browser.toStage(x, y);
            return { x: at.x - shown.designRect.x, y: at.y - shown.designRect.y };
        },
        cssScale() {
            const box = uprightSize(surface.getBoundingClientRect(), canvasTurn(surface));
            return { x: box.width / browser.frame.width, y: box.height / browser.frame.height };
        },
        allowFloating: () => !disposed && !paused && !widgets.asking && !views.modalActive,
        modal: () => !disposed && views.modalActive,
        failed: cause => {
            failure ??= { cause };
        },
        layer: glass
    });
    // The window changed size or turned: the layers move to the design's new place and the game arranges itself.
    baseBrowser.onScreenChange(next => {
        shown = next;
        placeLayers();
        point.x = Math.min(point.x, game.width);
        point.y = Math.min(point.y, game.height);
        if (!disposed)
            views.arrange();
        if (api !== undefined && !disposed && options.arrange !== undefined)
            try {
                options.arrange(game);
                // The callback may choose a new camera for the changed design.
                if (!disposed)
                    placeWorldLayers();
            }
            catch (cause) {
                // As what `update` throws: the game stops at its next step and is told.
                failure ??= { cause };
            }
        if (!disposed)
            placeAllPinned(true);
    });
    try {
        if (overlay || sceneCanvas) {
            const hit = (x, y) => {
                if (widgets.asking || views.modalActive)
                    return true;
                const at = baseBrowser.toStage(x, y);
                return hitTestStage(stage, at.x, at.y) !== undefined;
            };
            if (overlay)
                overlay.hitTest = hit;
            else if (sceneCanvas)
                stopPassing = forwardOverlayPointers(surface, sceneCanvas, baseBrowser, event => {
                    const { clientX: x, clientY: y } = event;
                    const box = sceneCanvas.getBoundingClientRect();
                    if (!sceneCanvas.isConnected || x < box.left || y < box.top || x >= box.right || y >= box.bottom)
                        return false;
                    return !hit(x, y);
                }, onError ? { onError } : {});
        }
        if (audio.mixed)
            await audio.makePresets();
        await runSetup(false);
        if (disposed)
            throw new EgretError('SCOPE_CLOSED');
        if (browser.loop.state === 'idle')
            browser.loop.start();
    }
    catch (cause) {
        try {
            await game.dispose();
        }
        catch (cleanupFailure) {
            throw new AggregateError([cause, cleanupFailure], 'Play setup and cleanup failed');
        }
        throw cause;
    }
    return game;
}
