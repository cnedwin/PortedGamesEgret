import { assertManagedMutable } from "./ui/managedState.js";
import { assertLive, isDisplayNode } from "./displayNodeState.js";
import { engineOf } from "./engineAffinity.js";
import { EgretError } from "./EgretError.js";
import { textureWrites } from "./Texture.js";
import { forgetShapeMaskImage } from "./graphicsShape.js";
// Authoritative per-node visual state excludes overridable public accessors.
const states = new WeakMap();
const readRevisionState = states.get.bind(states);
const sameValue = Object.is;
const observedEngines = new WeakMap();
const readObserved = observedEngines.get.bind(observedEngines);
let observations = 0;
// Custom shaders are shared by engines: a program that became ready, or a value of a material, counts for each of them.
let shaderChanges = 0, shaderPrograms = 0;
/** A value of a custom shader changed; `program` also has every node ask again what it is drawn with. */
export function recordShaderChange(program) {
    shaderChanges++;
    if (program)
        shaderPrograms++;
}
/** Changes when a program became ready, failed or was replaced. */
export function shaderProgramRevision() {
    return shaderPrograms;
}
const following = (revision) => (revision >= REVISION_RESTART ? 0 : revision + 1);
/** Counts what was changed without a call, once until a capture takes it for drawn. */
function countChanged(state) {
    if (state.counted || state.moving?.changed() !== true)
        return;
    state.counted = true;
    state.revision = following(state.revision);
}
/** Before any capture. It takes such a change for drawn, though what it captures may never be shown on the screen. */
export function expectMovingFrame(context) {
    if (observations === 0)
        return;
    const observed = readObserved(context);
    if (observed !== undefined)
        countChanged(observed);
}
/** The frame a capture just made of the stage moves by itself, or does not. Read by the watch of an engine alone. */
export function recordMovingFrame(context, moving) {
    if (observations === 0)
        return;
    const observed = readObserved(context);
    if (observed === undefined)
        return;
    observed.moving = moving;
    observed.counted = false;
}
/** `seconds` reads the clock of the engine, the time that the shaders of its frames are given. */
export function watchDisplayRevision(context, seconds) {
    const state = readObserved(context) ?? {
        revision: 0,
        watches: 0,
        moving: undefined,
        seconds: undefined,
        counted: false
    };
    observedEngines.set(context, state);
    observations++;
    state.watches++;
    let live = true;
    return Object.freeze({
        get revision() {
            // At the same time a shader shows the same: a frame that reads the clock is out of date once that has moved on,
            // and stays good while it rests, as in a paused game.
            if (state.moving?.timed === true) {
                // Without a clock, keep the 7.6 behavior of invalidating a timed frame on every read.
                const at = seconds?.();
                if (at === undefined || at !== state.seconds) {
                    state.seconds = at;
                    state.revision = following(state.revision);
                }
            }
            countChanged(state);
            return state.revision + textureWrites() + shaderChanges;
        },
        dispose() {
            if (!live)
                return;
            live = false;
            observations--;
            if (--state.watches === 0)
                observedEngines.delete(context);
        }
    });
}
export const VISUAL_STRUCTURE = 1;
export const VISUAL_TRANSFORM = 2;
export const VISUAL_APPEARANCE = 4;
export const VISUAL_CONTENT = 8;
export const VISUAL_BINDING = 16;
// Never publish MAX_SAFE_INTEGER: invalidate every old key before restarting.
const REVISION_RESTART = 9007199254740990;
// A conservative hint for the direct-draw path. Unrelated edits also invalidate the hint.
// No ancestor walks, allocations or observer callbacks on visual writes.
export let visualEditCount = 0;
// Only active cache readers compare edits. A frame consults the ownership table once, before the walk.
export let bitmapCacheOwners;
let cacheCount = 0;
export function trackBitmapCache(context, delta) {
    const owners = (bitmapCacheOwners ??= new WeakMap());
    owners.set(context, (owners.get(context) ?? 0) + delta);
    cacheCount += delta;
    if (!cacheCount)
        bitmapCacheOwners = undefined;
}
/**
 * Publish after the original authoritative write. No lifecycle check, callback or
 * explicit allocation may enter tree/ticket commits or terminal cleanup here.
 * Non-display affinity values have no visual state and need no capture revision.
 */
export function recordVisualChange(node, changes) {
    const state = readRevisionState(node);
    if (state === undefined)
        return;
    if (observations !== 0) {
        const context = engineOf(node);
        const observed = context === undefined ? undefined : readObserved(context);
        // A synchronous counter is safe in a commit. Never run an observer callback here.
        if (observed !== undefined)
            observed.revision = observed.revision >= REVISION_RESTART ? 0 : observed.revision + 1;
    }
    if (bitmapCacheOwners)
        visualEditCount = visualEditCount >= REVISION_RESTART ? 0 : visualEditCount + 1;
    state.changes++;
    if (((changes & VISUAL_STRUCTURE) !== 0 && state.structureRevision >= REVISION_RESTART) ||
        ((changes & VISUAL_TRANSFORM) !== 0 && state.transformRevision >= REVISION_RESTART) ||
        ((changes & VISUAL_APPEARANCE) !== 0 && state.appearanceRevision >= REVISION_RESTART) ||
        ((changes & VISUAL_CONTENT) !== 0 && state.contentRevision >= REVISION_RESTART) ||
        ((changes & VISUAL_BINDING) !== 0 && state.bindingRevision >= REVISION_RESTART)) {
        state.structureRevision = 0;
        state.transformRevision = 0;
        state.appearanceRevision = 0;
        state.contentRevision = 0;
        state.bindingRevision = 0;
    }
    if ((changes & VISUAL_STRUCTURE) !== 0)
        state.structureRevision++;
    if ((changes & VISUAL_TRANSFORM) !== 0)
        state.transformRevision++;
    if ((changes & VISUAL_APPEARANCE) !== 0)
        state.appearanceRevision++;
    if ((changes & VISUAL_CONTENT) !== 0)
        state.contentRevision++;
    if ((changes & VISUAL_BINDING) !== 0)
        state.bindingRevision++;
}
/**
 * Asks the loops that watch the engine of this stage for a frame: of a change that no node shows, or in place of one
 * that was not drawn. It counts as a change of the stage, so each of those loops sees it, whichever of them draws.
 */
export function requestDisplayFrame(stage) {
    recordVisualChange(stage, 0);
}
export function registerVisual(node) {
    states.set(node, {
        structureRevision: 0,
        transformRevision: 0,
        appearanceRevision: 0,
        contentRevision: 0,
        bindingRevision: 0,
        x: 0,
        y: 0,
        scaleX: 1,
        scaleY: 1,
        rotation: 0,
        skewX: 0,
        skewY: 0,
        name: "",
        alpha: 1,
        anchorOffsetX: 0,
        anchorOffsetY: 0,
        visible: true,
        renderEffect: undefined,
        shading: undefined,
        maskUsers: undefined,
        sharedMaterial: null,
        renderBoundary: "none",
        clipRect: undefined,
        primitives: [],
        shape: undefined,
        sharedCapture: undefined,
        changes: 0,
        seenBy: 0
    });
}
export function visualOf(node) {
    return states.get(node);
}
/** `node` takes `mask` as its shape mask. While any live node does, the mask is not drawn. */
export function takeShapeMask(mask, node) {
    const state = visualOf(mask);
    (state.maskUsers ??= new Set()).add(node);
    recordVisualChange(mask, VISUAL_APPEARANCE);
}
/** `node` no longer takes `mask`. A mask that no node takes is drawn again; a disposed one has no users left. */
export function releaseShapeMask(mask, node) {
    const state = visualOf(mask), users = state.maskUsers;
    if (users === undefined || !users.delete(node))
        return;
    if (users.size === 0)
        state.maskUsers = undefined;
    recordVisualChange(mask, VISUAL_APPEARANCE);
}
/** An effect as `mask = null` leaves it: its other parts when any of them does something, and none otherwise. */
function withoutShapeMask(effect) {
    const { shapeMask: _mask, ...rest } = effect;
    return Object.keys(rest).some(key => key !== "blurRadius" || rest.blurRadius !== 0) ? Object.freeze(rest) : undefined;
}
/**
 * What a node lets go of when it is disposed, once it is terminal; no callback runs here. Its effect goes, so the shape
 * mask it took is drawn again once no other node takes it. As a mask, it stops masking: each node it masked keeps the
 * rest of its effect, as `mask = null` would leave it, and draws as unmasked. What the capture kept of it is forgotten.
 */
export function releaseVisualReferences(node) {
    const state = readRevisionState(node);
    if (state === undefined)
        return;
    const effect = state.renderEffect;
    if (effect !== undefined) {
        state.renderEffect = undefined;
        recordVisualChange(node, VISUAL_APPEARANCE);
        if (effect.shapeMask !== undefined)
            releaseShapeMask(effect.shapeMask, node);
    }
    const users = state.maskUsers;
    state.maskUsers = undefined;
    if (users !== undefined)
        for (const user of users) {
            const held = visualOf(user), masked = held.renderEffect;
            if (masked?.shapeMask !== node)
                continue;
            held.renderEffect = withoutShapeMask(masked);
            recordVisualChange(user, VISUAL_APPEARANCE);
        }
    state.shading = undefined;
    forgetShapeMaskImage(node);
    if (state.renderView)
        delete state.renderView;
    state.sharedCapture = undefined;
}
/** Authenticate private node identity before lifecycle or caller values. */
function anchorState(receiver) {
    if (!isDisplayNode(receiver))
        throw new EgretError("INVALID_DISPLAY_OBJECT");
    return visualOf(receiver);
}
export function readAnchorOffset(receiver, axis) {
    return anchorState(receiver)[axis];
}
export function writeAnchorOffset(receiver, axis, value) {
    const state = anchorState(receiver);
    assertVisualMutable(receiver);
    if (!finite(value))
        throw new EgretError("DISPLAY_VALUE_INVALID");
    const changed = !sameValue(state[axis], value);
    state[axis] = value;
    if (changed)
        recordVisualChange(receiver, VISUAL_TRANSFORM);
}
export function assertVisualMutable(node) {
    assertManagedMutable(node);
    assertLive(node);
    engineOf(node)?.assertOpen();
}
/** A refused display value: the error says which property was set and what it was given. */
export function invalidDisplayValue(property, value) {
    // An object is named by its kind alone: a refused value is never read.
    const given = typeof value === "string"
        ? JSON.stringify(value.length > 40 ? value.slice(0, 40) + "…" : value)
        : value === null || (typeof value !== "object" && typeof value !== "function" && typeof value !== "symbol")
            ? String(value)
            : typeof value === "object"
                ? "an object"
                : "a " + typeof value;
    return new EgretError("DISPLAY_VALUE_INVALID", { cause: new RangeError(`${property} was given ${given}`) });
}
export function finite(value) {
    return typeof value === "number" && Number.isFinite(value);
}
export function color(value) {
    return finite(value) && Number.isInteger(value) && value >= 0 && value <= 0xffffff;
}
/**
 * An alpha as it is kept: a finite number, held to 0 and 1. A game's arithmetic often lands a hair outside (a fade
 * that runs one step long, an easing that overshoots), and that is not worth stopping a frame for. What is not a
 * finite number gives undefined, for the caller to refuse.
 */
export function alphaOf(value) {
    return finite(value) ? (value < 0 ? 0 : value > 1 ? 1 : value) : undefined;
}
export function unit(value) {
    return finite(value) && value >= 0 && value <= 1;
}
export function copyRect(value, code) {
    const { x, y, width, height } = value;
    if (![x, y, width, height].every(finite) || width < 0 || height < 0)
        throw new EgretError(code);
    return Object.freeze({ x, y, width, height });
}
