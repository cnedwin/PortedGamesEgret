// SPDX-License-Identifier: Apache-2.0
// The engine's own 2D interface over a World3D scene: menus, bars, buttons,
// text and dialogs drawn by the 2D stage on a transparent canvas laid exactly
// over the 3D one. A touch or click that lands on 2D content goes to the 2D
// stage; one that lands where the interface is empty goes on to the 3D canvas
// below, so the scene can still be orbited, aimed at and picked.
import { EgretError } from '@egret/runtime';
import { createBrowserGame } from '../game.js';
import { displayedDensity, screenDensity } from '../game/browserGameDensity.js';
import { createOverlayScreenReporter } from './overlayScreenReport.js';
import { hitTestStage } from '../internal/stageQueries.js';
import { forwardOverlayPointers } from '../shared/overlayPointer.js';
/** The fits an overlay takes: three that lay a stage of fixed size over the 3D canvas, and five that fill it. */
const PLANNED = ['expand', 'fixedWidth', 'fixedHeight', 'fixedNarrow', 'fixedWide'];
const OVERLAY_FITS = ['stretch', 'contain', 'cover', ...PLANNED];
/**
 * Lays a transparent 2D stage over `canvas` (the 3D canvas, which must sit in a positioned parent) and starts it.
 * Give interface nodes hit areas as usual; presses elsewhere fall through to the 3D canvas.
 */
export async function createWorld3DOverlay(canvas, options) {
    const started = performance.now();
    if (!canvas || typeof canvas.getBoundingClientRect !== 'function' || !canvas.parentElement)
        throw new EgretError('WORLD3D_OVERLAY_OPTIONS_INVALID');
    if (!options || !(options.width > 0) || !(options.height > 0))
        throw new EgretError('WORLD3D_OVERLAY_OPTIONS_INVALID');
    if ((options.renderMode !== undefined && options.renderMode !== 'continuous' && options.renderMode !== 'on-demand') ||
        (options.effects !== undefined && typeof options.effects !== 'boolean') ||
        (options.hover !== undefined && typeof options.hover !== 'boolean') ||
        (options.onFrameTiming !== undefined && typeof options.onFrameTiming !== 'function') ||
        (options.measureSharedFrames !== undefined && typeof options.measureSharedFrames !== 'boolean') ||
        (options.webgl2PageBatching !== undefined &&
            options.webgl2PageBatching !== 'single-page' &&
            options.webgl2PageBatching !== 'multi-page') ||
        (options.webgl2Sampling !== undefined &&
            options.webgl2Sampling !== 'exact' &&
            options.webgl2Sampling !== 'hardware'))
        throw new EgretError('WORLD3D_OVERLAY_OPTIONS_INVALID');
    if (options.orientation !== undefined)
        throw new EgretError('WORLD3D_OVERLAY_OPTIONS_INVALID', {
            cause: 'an overlay takes no orientation: it lies over a 3D picture, which is not turned'
        });
    const fit = options.fit ?? 'stretch';
    if (!OVERLAY_FITS.includes(fit))
        throw new EgretError('WORLD3D_OVERLAY_OPTIONS_INVALID');
    // With a fit that fills the 3D canvas, the 2D game plans its own stage in an element laid exactly over it.
    const fills = PLANNED.includes(fit);
    if ((options.portrait !== undefined || options.insets !== undefined || options.uiScale !== undefined) && !fills)
        throw new EgretError('WORLD3D_OVERLAY_OPTIONS_INVALID', {
            cause: 'portrait, insets and uiScale go with a fit that fills the 3D canvas: ' + PLANNED.join(', ')
        });
    let placed = { x: 0, y: 0, width: 0, height: 0, scale: 0 };
    const doc = canvas.ownerDocument;
    const overlay = doc.createElement('canvas');
    overlay.className = 'egret-world3d-overlay';
    overlay.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;touch-action:none;background:transparent';
    const holder = fills ? doc.createElement('div') : undefined;
    if (holder !== undefined) {
        holder.className = 'egret-world3d-overlay-box';
        holder.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;overflow:hidden;pointer-events:none';
        overlay.style.pointerEvents = 'auto';
        // The whole element until the 2D game sizes it, so that its input has a surface to measure from the start.
        overlay.style.width = overlay.style.height = '100%';
        holder.appendChild(overlay);
    }
    canvas.parentElement.appendChild(holder ?? overlay);
    // The overlay follows the 3D canvas's box, wherever the page lays it out.
    const place = () => {
        const parent = canvas.parentElement.getBoundingClientRect(), box = canvas.getBoundingClientRect();
        if (holder !== undefined) {
            // The 2D game sizes its canvas inside this element, and plans its stage, as the element changes.
            holder.style.left = `${box.left - parent.left + canvas.parentElement.scrollLeft}px`;
            holder.style.top = `${box.top - parent.top + canvas.parentElement.scrollTop}px`;
            holder.style.width = `${box.width}px`;
            holder.style.height = `${box.height}px`;
            return;
        }
        let width = box.width, height = box.height;
        if (fit !== 'stretch' && width > 0 && height > 0) {
            const wide = width / options.width, tall = height / options.height, scale = fit === 'contain' ? Math.min(wide, tall) : Math.max(wide, tall);
            width = options.width * scale;
            height = options.height * scale;
        }
        const x = (box.width - width) / 2, y = (box.height - height) / 2;
        placed = Object.freeze({ x, y, width, height, scale: width / options.width });
        overlay.style.left = `${box.left - parent.left + canvas.parentElement.scrollLeft + x}px`;
        overlay.style.top = `${box.top - parent.top + canvas.parentElement.scrollTop + y}px`;
        overlay.style.width = `${width}px`;
        overlay.style.height = `${height}px`;
    };
    place();
    const Resize = globalThis.ResizeObserver;
    const observer = Resize ? new Resize(place) : undefined;
    observer?.observe(canvas);
    const win = doc.defaultView ?? globalThis;
    win.addEventListener('resize', place);
    // Only the overlay gets more pixels. A stretched stage needs the larger of its two displayed scales.
    const automaticDensity = () => {
        const ratio = Number(win.devicePixelRatio ?? globalThis.devicePixelRatio), deviceRatio = ratio > 0 && Number.isFinite(ratio) ? ratio : 1;
        if (holder === undefined)
            return displayedDensity(options, placed, deviceRatio);
        return screenDensity({
            canvas: overlay,
            holder,
            fit: fit,
            design: { width: options.width, height: options.height },
            portrait: options.portrait,
            orientation: 'any',
            shape: options,
            deviceRatio,
            reserveTurn: true,
            ...(options.uiScale === undefined ? {} : { uiScale: options.uiScale })
        });
    };
    const placedAt = performance.now();
    let game;
    try {
        const pixelRatio = options.pixelRatio ?? automaticDensity();
        game = await createBrowserGame({
            canvas: overlay,
            width: options.width,
            height: options.height,
            backend: options.backend ?? 'webgl2',
            clearColor: 0,
            clearAlpha: 0,
            ...(options.renderMode === 'on-demand' ? { webgl2MaxPendingFrames: 1 } : {}),
            effects: options.effects ?? true,
            ...(options.renderMode === undefined ? {} : { renderMode: options.renderMode }),
            ...(options.hover === undefined ? {} : { hover: options.hover }),
            ...(options.onFrameTiming === undefined ? {} : { onFrameTiming: options.onFrameTiming }),
            ...(options.measureSharedFrames === undefined ? {} : { measureSharedFrames: options.measureSharedFrames }),
            ...(options.webgl2PageBatching === undefined ? {} : { webgl2PageBatching: options.webgl2PageBatching }),
            ...(options.webgl2Sampling === undefined ? {} : { webgl2Sampling: options.webgl2Sampling }),
            ...(options.uiScale === undefined ? {} : { uiScale: options.uiScale }),
            ...(fills && holder !== undefined ? { fit: fit, fitTo: holder } : {}),
            ...(options.portrait === undefined ? {} : { portrait: options.portrait }),
            ...(options.insets === undefined ? {} : { insets: options.insets }),
            ...(options.blendSpace === undefined ? {} : { blendSpace: options.blendSpace }),
            ...(pixelRatio === undefined ? {} : { pixelRatio }),
            ...(options.update ? { update: options.update } : {}),
            ...(options.onError ? { onError: options.onError } : {}),
            ...(options.onWarning ? { onWarning: options.onWarning } : {})
        });
    }
    catch (cause) {
        observer?.disconnect();
        win.removeEventListener('resize', place);
        (holder ?? overlay).remove();
        throw cause;
    }
    const empty = (event) => {
        const box = overlay.getBoundingClientRect();
        if (!(box.width > 0 && box.height > 0))
            return true;
        // The stage's size now: the design, or with a fit that fills the 3D canvas, the plan's.
        const stage = fills ? game.screen : options;
        const x = ((event.clientX - box.left) / box.width) * stage.width, y = ((event.clientY - box.top) / box.height) * stage.height;
        try {
            return hitTestStage(game.stage, x, y) === undefined;
        }
        catch {
            return true;
        }
    };
    const stopPassing = forwardOverlayPointers(overlay, canvas, game, empty, options);
    const stopScreenReport = createOverlayScreenReporter(game, overlay, canvas);
    const ready = performance.now();
    return {
        game,
        canvas: overlay,
        getStartupTiming: () => Object.freeze({ placementMs: placedAt - started, readyMs: ready - started, game: game.getStartupTiming() }),
        get box() {
            if (!fills)
                return placed;
            const screen = game.screen, 
            // The overlay is as large as the 3D canvas is, to the part of a unit that the whole units of the stage leave.
            size = (written, units) => Number.parseFloat(written) || units * screen.scale;
            return Object.freeze({
                x: screen.left,
                y: screen.top,
                width: size(overlay.style.width, screen.width),
                height: size(overlay.style.height, screen.height),
                scale: screen.scale
            });
        },
        async dispose() {
            stopScreenReport();
            stopPassing();
            observer?.disconnect();
            win.removeEventListener('resize', place);
            await game.dispose();
            (holder ?? overlay).remove();
        }
    };
}
