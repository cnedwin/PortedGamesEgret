// SPDX-License-Identifier: Apache-2.0
// Common game drag/drop. Consume the existing routed PointerInput; never create a second router or page listener.
import { DisplayObject, EgretError, Scope, Stage } from '@egret/runtime';
import { leave } from '../internal/scopeHold.js';
import { boundsOf } from '../internal/stageQueries.js';
/** Whether a stage point is inside what an object draws, by its bounds on the stage. */
function contains(node, x, y) {
    // Shown, with everything it is in, and on a stage.
    let top = node;
    for (let at = node; at != null; at = at.parent) {
        if (!at.visible)
            return false;
        top = at;
    }
    if (!(top instanceof Stage))
        return false;
    try {
        const local = node.globalToLocal(x, y), bounds = boundsOf(node);
        return (local.x >= bounds.x &&
            local.y >= bounds.y &&
            local.x <= bounds.x + bounds.width &&
            local.y <= bounds.y + bounds.height);
    }
    catch {
        return false;
    }
}
const inside = (node, outer) => {
    for (let at = node.parent; at != null; at = at.parent)
        if (at === outer)
            return true;
    return false;
};
const invalid = (what) => new EgretError('GESTURE_OPTIONS_INVALID', { cause: what });
const MAX_BINDINGS = 4096;
const SWEEP_FROM = 64;
/** One exact source/contact owns a drag until release, cancellation or source retirement. */
export function createDragAndDrop(options) {
    if (options === null || typeof options !== 'object')
        throw invalid('options');
    const { engine, scope, input, layer } = options, slop = options.slop ?? 12;
    if (layer === null ||
        typeof layer !== 'object' ||
        typeof layer.addChild !== 'function' ||
        input === null ||
        typeof input !== 'object' ||
        typeof input.observe !== 'function' ||
        engine === null ||
        typeof engine !== 'object' ||
        scope === null ||
        typeof scope !== 'object' ||
        scope.state !== 'open' ||
        !Number.isFinite(slop) ||
        slop <= 0 ||
        (options.sourceAllowed !== undefined && typeof options.sourceAllowed !== 'function') ||
        (options.targetAt !== undefined && typeof options.targetAt !== 'function') ||
        (options.ignoreAdditionalContacts !== undefined && typeof options.ignoreAdditionalContacts !== 'boolean') ||
        (options.admitGhost !== undefined && typeof options.admitGhost !== 'function') ||
        (options.retireGhost !== undefined && typeof options.retireGhost !== 'function'))
        throw invalid('drag/drop owner');
    const targets = new Set(), sources = new Set();
    let active, closed = false, sourceLimit = SWEEP_FROM, targetLimit = SWEEP_FROM;
    // An object does not tell that it ended, and a game may deal and end cards for hours: the ended ones are let go of
    // as the lists grow, and never count towards the most that may be registered.
    const sweepSources = () => {
        if (sources.size < sourceLimit)
            return;
        for (const registration of sources)
            if (registration.source.node.isDisposed && active?.registration !== registration) {
                sources.delete(registration);
                for (const remove of registration.removals)
                    remove();
            }
        sourceLimit = Math.min(MAX_BINDINGS, Math.max(SWEEP_FROM, sources.size * 2));
    };
    const sweepTargets = () => {
        if (targets.size < targetLimit)
            return;
        for (const target of targets)
            if (target.node.isDisposed)
                targets.delete(target);
        targetLimit = Math.min(MAX_BINDINGS, Math.max(SWEEP_FROM, targets.size * 2));
    };
    const allowed = (registration) => sources.has(registration) &&
        !registration.source.node.isDisposed &&
        (options.sourceAllowed?.(registration.source.node) ?? true);
    const under = (x, y, data) => {
        let best;
        for (const each of [...targets]) {
            if (each.node.isDisposed || !(options.targetAt ?? contains)(each.node, x, y))
                continue;
            if (each.accepts !== undefined && !each.accepts(data))
                continue;
            if (closed || !targets.has(each))
                continue;
            if (best === undefined || inside(each.node, best.node))
                best = each;
        }
        return best;
    };
    function point(node, x, y) {
        let localX = x, localY = y;
        try {
            const local = node.globalToLocal(x, y);
            localX = local.x;
            localY = local.y;
        }
        catch { }
        return Object.freeze({ x, y, localX, localY });
    }
    function finish(track, at) {
        if (active !== track)
            return;
        // Clear active before invoking application callbacks; they may remove registrations, open a modal or rebuild views.
        active = undefined;
        const done = track.carry;
        track.carry = undefined;
        if (done === undefined)
            return;
        let failure, failed = false;
        try {
            done.ghost?.parent?.removeChild(done.ghost);
        }
        catch (cause) {
            failed = true;
            failure = cause;
        }
        try {
            if (done.ghost !== undefined)
                options.retireGhost?.(done.ghost, 'detached');
        }
        catch (cause) {
            if (!failed)
                failure = cause;
            failed = true;
        }
        try {
            done.over?.hover?.(done.data, false);
        }
        catch (cause) {
            if (!failed)
                failure = cause;
            failed = true;
        }
        if (failed)
            throw failure;
        if (at !== undefined && !closed && allowed(track.registration)) {
            const target = under(at.x, at.y, done.data);
            // Acceptance is game code: it may remove a registration or open a modal. Recheck live ownership before dropping.
            if (target !== undefined &&
                !closed &&
                allowed(track.registration) &&
                targets.has(target) &&
                (options.targetAt ?? contains)(target.node, at.x, at.y))
                target.drop(done.data, at);
        }
    }
    function begin(registration, contact) {
        if (closed ||
            !allowed(registration) ||
            (contact.session.pointerType === 'mouse' && contact.buttons !== 0 && (contact.buttons & 1) === 0))
            return;
        if (active !== undefined) {
            // The old generic gesture recognizer cancelled a same-source drag on a pinch. Never let another source steer it.
            if (active.session !== contact.session &&
                active.registration === registration &&
                !options.ignoreAdditionalContacts)
                finish(active);
            return;
        }
        active = {
            registration,
            session: contact.session,
            x: contact.globalX,
            y: contact.globalY,
            attempted: false,
            carry: undefined
        };
    }
    function move(registration, contact) {
        const track = active;
        if (track === undefined || track.session !== contact.session || track.registration !== registration)
            return;
        if (closed || !allowed(registration)) {
            finish(track);
            return;
        }
        try {
            if (!track.attempted) {
                if (Math.hypot(contact.globalX - track.x, contact.globalY - track.y) <= slop)
                    return;
                track.attempted = true;
                const data = registration.source.data();
                if (data === undefined || active !== track || !allowed(registration))
                    return;
                const ghost = registration.source.ghost?.(data);
                if (ghost !== undefined) {
                    if (active !== track || !allowed(registration)) {
                        options.retireGhost?.(ghost, 'abandoned');
                        return;
                    }
                    try {
                        options.admitGhost?.(ghost);
                    }
                    catch (cause) {
                        options.retireGhost?.(ghost, 'abandoned');
                        throw cause;
                    }
                    if (active !== track || !allowed(registration)) {
                        options.retireGhost?.(ghost, 'abandoned');
                        return;
                    }
                }
                if (active !== track || !allowed(registration))
                    return;
                track.carry = { data, ghost, over: undefined };
                if (ghost !== undefined) {
                    ghost.touchEnabled = false;
                    layer.addChild(ghost);
                }
            }
            const carry = track.carry;
            if (carry === undefined)
                return;
            if (carry.ghost !== undefined) {
                const at = layer.globalToLocal(contact.globalX, contact.globalY);
                carry.ghost.x = at.x;
                carry.ghost.y = at.y;
            }
            const over = under(contact.globalX, contact.globalY, carry.data);
            if (active !== track)
                return;
            if (over !== carry.over) {
                const previous = carry.over;
                carry.over = undefined;
                previous?.hover?.(carry.data, false);
                if (active !== track)
                    return;
                carry.over = targets.has(over) ? over : undefined;
                carry.over?.hover?.(carry.data, true);
            }
        }
        catch (cause) {
            try {
                finish(track);
            }
            catch { }
            throw cause;
        }
    }
    function end(registration, contact, cancelled) {
        const track = active;
        if (track === undefined || track.session !== contact.session || track.registration !== registration)
            return;
        finish(track, cancelled ? undefined : point(registration.source.node, contact.globalX, contact.globalY));
    }
    // The notification is emitted even if a captured display target was removed
    // before terminal delivery. This path only retires; no undelivered event may drop.
    const stopObserve = input.observe(notification => {
        const track = active;
        if (track !== undefined &&
            track.session === notification.contact.session &&
            (notification.kind === 'cancel' || notification.kind === 'end'))
            finish(track);
    });
    const dnd = {
        source(source) {
            if (closed)
                throw new EgretError('GESTURE_CLOSED');
            sweepSources();
            if (source === null ||
                typeof source !== 'object' ||
                typeof source.data !== 'function' ||
                !(source.node instanceof DisplayObject) ||
                (source.ghost !== undefined && typeof source.ghost !== 'function') ||
                sources.size >= MAX_BINDINGS)
                throw invalid('source');
            const node = source.node;
            const registration = {
                source,
                removals: [
                    node.on(input.events.begin, event => begin(registration, event.payload)),
                    node.on(input.events.move, event => move(registration, event.payload)),
                    node.on(input.events.end, event => end(registration, event.payload, false)),
                    node.on(input.events.cancel, event => end(registration, event.payload, true))
                ]
            };
            sources.add(registration);
            return () => {
                if (!sources.delete(registration))
                    return;
                for (const remove of registration.removals)
                    remove();
                if (active?.registration === registration)
                    finish(active);
            };
        },
        target(given) {
            if (closed)
                throw new EgretError('GESTURE_CLOSED');
            sweepTargets();
            if (given === null ||
                typeof given !== 'object' ||
                typeof given.drop !== 'function' ||
                !(given.node instanceof DisplayObject) ||
                (given.accepts !== undefined && typeof given.accepts !== 'function') ||
                (given.hover !== undefined && typeof given.hover !== 'function') ||
                targets.size >= MAX_BINDINGS)
                throw invalid('target');
            targets.add(given);
            return () => {
                if (!targets.delete(given))
                    return;
                const carry = active?.carry;
                if (carry?.over === given) {
                    carry.over = undefined;
                    given.hover?.(carry.data, false);
                }
            };
        },
        get dragging() {
            return active?.carry?.data;
        },
        sync() {
            if (active !== undefined && !allowed(active.registration))
                finish(active);
        },
        dispose() {
            if (closed)
                return;
            closed = true;
            if (scope instanceof Scope)
                leave(scope, dnd);
            let failure, failed = false;
            try {
                if (active !== undefined)
                    finish(active);
            }
            catch (cause) {
                failed = true;
                failure = cause;
            }
            stopObserve();
            for (const registration of sources)
                for (const remove of registration.removals)
                    remove();
            sources.clear();
            targets.clear();
            if (failed)
                throw failure;
        }
    };
    try {
        scope.use(dnd);
    }
    catch (cause) {
        dnd.dispose();
        throw cause;
    }
    return Object.freeze(dnd);
}
/** Existing browser gestures resolve the same owner through the already required Engine root import. */
export const gameDragRuntime = Object.freeze({ createDragAndDrop });
