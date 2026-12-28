// SPDX-License-Identifier: Apache-2.0
import { DisplayObject, EgretError, Event, createEventType } from '@egret/runtime';
import { requireMouseInputEngine } from '../internal/mouseInputFactoryState.js';
import { captureUiInputDelivery } from '../internal/uiFactoryState.js';
import { acceptsRoutedInput, createRoutedOperations, runCleanup, tellPage } from '../internal/routedInput.js';
const reasons = Object.freeze([
    'target',
    'outside',
    'contact',
    'pointercancel',
    'owner',
    'viewport',
    'blur',
    'hidden',
    'pagehide',
    'suspended',
    'dispose',
    'error'
]);
/**
 * The node budget of a pick when the options give none: the nodes one frame takes (the node limit of the shared
 * frame capture in `@egret/runtime`), so that a stage which can be drawn can be hovered.
 */
const STAGE_NODES = 65536;
const finite = (value) => typeof value === 'number' && Number.isFinite(value);
const count = (value) => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
/**
 * Hover and wheel routing over the display tree of a started Engine. It holds no contact: a press
 * belongs to the pointer input, and a pointer that presses stops hovering until it is released.
 */
export function createHoverInput(options) {
    if (options === null || typeof options !== 'object' || Array.isArray(options))
        throw new EgretError('HOVER_INPUT_OPTIONS_INVALID');
    const engine = options.engine;
    let owner = requireMouseInputEngine(engine);
    const deliver = captureUiInputDelivery(engine);
    let scope = owner.scope(options.scope);
    const width = options.width, height = options.height, maxNodes = options.maxNodes ?? STAGE_NODES, capacity = options.capacity ?? 4;
    let onHover = options.onHover, onWheel = options.onWheel;
    if (!finite(width) ||
        width <= 0 ||
        !finite(height) ||
        height <= 0 ||
        !Number.isInteger(maxNodes) ||
        maxNodes < 1 ||
        maxNodes > STAGE_NODES ||
        !Number.isInteger(capacity) ||
        capacity < 1 ||
        capacity > 16 ||
        (onHover !== undefined && typeof onHover !== 'function') ||
        (onWheel !== undefined && typeof onWheel !== 'function'))
        throw new EgretError('HOVER_INPUT_OPTIONS_INVALID');
    owner.assertReady();
    scope.assertOpen();
    let operations = owner.operations;
    const events = Object.freeze({
        enter: createEventType('egret.pointer.enter', { bubbles: true, cancelable: false }),
        move: createEventType('egret.pointer.hover', { bubbles: true, cancelable: false }),
        leave: createEventType('egret.pointer.leave', {
            bubbles: true,
            cancelable: false
        }),
        wheel: createEventType('egret.pointer.wheel', { bubbles: true, cancelable: true })
    });
    const entries = new Map();
    const closers = new Set();
    // Late subscribers to the same stream. They see what happened; they cannot fail it.
    const listeners = new Set();
    let input, state = 'active', closed = false, releaseEngine;
    let revision = 0, sequence = 0, observedTime = 0, sampling = 0, failure;
    const eligible = (target) => acceptsRoutedInput(target, owner, scope, operations, maxNodes);
    function closeNative() {
        if (closed)
            return;
        closed = true;
        releaseEngine?.();
        releaseEngine = undefined;
        scope?.remove(retire);
        const callbacks = [...closers];
        closers.clear();
        const cleanup = runCleanup(callbacks);
        owner = undefined;
        scope = undefined;
        operations = undefined;
        onHover = undefined;
        onWheel = undefined;
        listeners.clear();
        if (cleanup.failed)
            throw new EgretError('HOVER_INPUT_CLEANUP_FAILED', { cause: cleanup.first, cleanupErrors: cleanup.others });
    }
    /** Every public operation: the first failure of a callback is kept, and a closed input lets go of the Engine. */
    const invoke = createRoutedOperations(() => {
        failure = undefined;
        if (state === 'closed')
            closeNative();
    }, (cause, cleanup) => new EgretError('HOVER_INPUT_CALLBACK_FAILED', { cause, cleanupErrors: [cleanup] }));
    function stamp(value) {
        if (!Number.isSafeInteger(sequence + 1))
            throw new EgretError('HOVER_INPUT_EXHAUSTED');
        return Object.freeze({ ...value, sequence: ++sequence, viewportRevision: revision });
    }
    /** One observation: the observer first, then the target path while the target can still be reached. */
    function publish(kind, point, target, reason, related) {
        deliver(() => {
            const notification = Object.freeze({
                kind,
                point,
                target,
                ...(reason === undefined ? {} : { reason }),
                ...(related === undefined ? {} : { related })
            });
            try {
                onHover?.(notification);
                if (operations === undefined || !eligible(target))
                    return;
                const other = related === undefined ? {} : { related };
                if (kind === 'leave')
                    operations.dispatch(target, Object.freeze(new Event(events.leave, Object.freeze({ ...point, reason: reason, ...other }))), maxNodes);
                else if (kind === 'enter')
                    operations.dispatch(target, Object.freeze(new Event(events.enter, related === undefined ? point : Object.freeze({ ...point, ...other }))), maxNodes);
                else
                    operations.dispatch(target, Object.freeze(new Event(events.move, point)), maxNodes);
            }
            finally {
                // Told whatever the target path did, so that a subscriber never keeps a hover the input has dropped.
                for (const listener of [...listeners])
                    try {
                        listener(notification);
                    }
                    catch (cause) {
                        tellPage(cause);
                    }
            }
        });
    }
    // A failed callback closes the input. What was hovered is told once, with every later failure kept apart.
    function fail(cause) {
        if (failure !== undefined)
            throw failure;
        state = 'closed';
        const pending = [...entries.values()];
        entries.clear();
        const cleanupErrors = [];
        for (const entry of pending) {
            if (entry.target === undefined)
                continue;
            try {
                publish('leave', stamp({ ...entry.point }), entry.target, 'error');
            }
            catch (error) {
                cleanupErrors.push(error);
            }
        }
        failure = new EgretError('HOVER_INPUT_CALLBACK_FAILED', { cause, cleanupErrors });
        throw failure;
    }
    function guarded(action) {
        try {
            const value = action();
            if (failure !== undefined)
                throw failure;
            return value;
        }
        catch (cause) {
            return fail(cause);
        }
    }
    /**
     * What is under a point. The pick is a query of the scene: when it throws, as a stage over the node budget makes
     * it, the sample is refused and the input stays open. The eligibility check that follows is the input's own
     * bookkeeping, and its failure closes the input.
     */
    function pick(x, y) {
        let target;
        try {
            owner.assertReady();
            scope.assertOpen();
            target = operations.pick(x, y, maxNodes);
        }
        catch (cause) {
            if (failure !== undefined)
                throw failure;
            throw new EgretError('HOVER_INPUT_CALLBACK_FAILED', { cause, cleanupErrors: [] });
        }
        return guarded(() => (target === undefined || !eligible(target) ? undefined : target));
    }
    /** A pointer whose point cannot be routed leaves what it hovers, with reason error; the others go on. */
    function refuse(id, refusal) {
        if (state !== 'closed')
            drop(id, 'error');
        throw refusal;
    }
    /** Moves one pointer from what it was over to what it is over now. */
    function settle(id, entry, point, next, reason) {
        const previous = entry.target;
        entry.point = point;
        if (previous === next) {
            if (next !== undefined)
                guarded(() => publish('move', point, next));
            return;
        }
        // Over nothing while the old target is told: a listener that ends this hover must not leave a target that was never entered.
        entry.target = undefined;
        if (previous !== undefined)
            guarded(() => publish('leave', point, previous, reason, next));
        // A leave listener may have removed this pointer or closed the input.
        if (next === undefined || state !== 'active' || entries.get(id) !== entry || entry.point !== point)
            return;
        entry.target = next;
        guarded(() => publish('enter', point, next, undefined, previous));
    }
    function drop(id, reason) {
        const entry = entries.get(id);
        if (entry === undefined)
            return false;
        entries.delete(id);
        if (entry.target !== undefined) {
            const target = entry.target;
            guarded(() => publish('leave', stamp({ ...entry.point }), target, reason));
        }
        return true;
    }
    function dropAll(reason) {
        for (const id of [...entries.keys()])
            if (state !== 'closed' || reason === 'dispose')
                drop(id, reason);
    }
    // A callback run by an operation may close the input behind a check made before it.
    function isClosed() {
        return state === 'closed';
    }
    function checkReason(reason) {
        if (!reasons.includes(reason))
            throw new EgretError('HOVER_INPUT_REASON');
    }
    /** A sample may not arrive while another sample or wheel is being routed. */
    function exclusive(action) {
        if (sampling !== 0)
            throw new EgretError('HOVER_INPUT_REENTRANT');
        sampling++;
        try {
            return action();
        }
        finally {
            sampling--;
        }
    }
    function retire() {
        invoke(() => {
            if (state === 'closed')
                return;
            state = 'closed';
            try {
                dropAll('dispose');
            }
            finally {
                entries.clear();
            }
        });
    }
    input = Object.freeze({
        get state() {
            return state;
        },
        events,
        width,
        height,
        get viewportRevision() {
            return revision;
        },
        get hovers() {
            return Object.freeze([...entries.values()].map(entry => Object.freeze({ point: entry.point, target: entry.target })));
        },
        sample: (sample) => invoke(() => exclusive(() => {
            let pointerId, pointerType, globalX, globalY, timestamp;
            try {
                if (sample === null || typeof sample !== 'object')
                    throw new EgretError('HOVER_INPUT_SAMPLE');
                ({ pointerId, pointerType, globalX, globalY, timestamp } = sample);
            }
            catch (cause) {
                if (cause instanceof EgretError)
                    throw cause;
                throw new EgretError('HOVER_INPUT_SAMPLE', { cause });
            }
            if (!count(pointerId) ||
                (pointerType !== 'mouse' && pointerType !== 'pen') ||
                !finite(globalX) ||
                !finite(globalY) ||
                !finite(timestamp) ||
                timestamp < 0 ||
                timestamp < observedTime)
                throw new EgretError('HOVER_INPUT_SAMPLE');
            if (state !== 'active')
                return undefined;
            let entry = entries.get(pointerId);
            if (entry !== undefined && entry.point.pointerType !== pointerType)
                throw new EgretError('HOVER_INPUT_SAMPLE');
            if (entry === undefined && entries.size >= capacity)
                throw new EgretError('HOVER_INPUT_CAPACITY');
            let next;
            try {
                next = pick(globalX, globalY);
            }
            catch (refusal) {
                refuse(pointerId, refusal);
            }
            if (state !== 'active')
                return undefined;
            const point = stamp({ pointerId, pointerType, globalX, globalY, timestamp });
            observedTime = timestamp;
            // The pick may have run a callback that removed this pointer; it then arrives afresh.
            entry = entries.get(pointerId);
            if (entry === undefined) {
                entry = { point, target: undefined };
                entries.set(pointerId, entry);
            }
            // What it was over may have left the stage since: that is the owner's doing, not the pointer's.
            const reason = entry.target !== undefined && entry.target !== next && !guarded(() => eligible(entry.target))
                ? 'owner'
                : 'target';
            settle(pointerId, entry, point, next, reason);
            return state === 'active' && entries.get(pointerId) === entry ? entry.target : undefined;
        })),
        leave: (pointerId, reason) => invoke(() => {
            checkReason(reason);
            return state === 'closed' ? false : drop(pointerId, reason);
        }),
        leaveAll: (reason) => invoke(() => {
            checkReason(reason);
            if (state !== 'closed')
                dropAll(reason);
        }),
        wheel: (sample) => invoke(() => exclusive(() => {
            let globalX, globalY, deltaX, deltaY, deltaZ, unit, timestamp, zoom;
            try {
                if (sample === null || typeof sample !== 'object')
                    throw new EgretError('HOVER_INPUT_SAMPLE');
                ({ globalX, globalY, deltaX, deltaY, deltaZ, unit, timestamp, zoom } = sample);
            }
            catch (cause) {
                if (cause instanceof EgretError)
                    throw cause;
                throw new EgretError('HOVER_INPUT_SAMPLE', { cause });
            }
            if (!finite(globalX) ||
                !finite(globalY) ||
                !finite(deltaX) ||
                !finite(deltaY) ||
                (deltaZ !== undefined && !finite(deltaZ)) ||
                (unit !== 'pixel' && unit !== 'line' && unit !== 'page') ||
                !finite(timestamp) ||
                timestamp < 0 ||
                timestamp < observedTime ||
                (zoom !== undefined && typeof zoom !== 'boolean'))
                throw new EgretError('HOVER_INPUT_SAMPLE');
            if (state !== 'active')
                return false;
            const target = pick(globalX, globalY);
            if (state !== 'active')
                return false;
            const point = stamp({
                globalX,
                globalY,
                deltaX,
                deltaY,
                ...(deltaZ === undefined ? {} : { deltaZ }),
                unit,
                timestamp,
                ...(zoom === undefined ? {} : { zoom })
            });
            observedTime = timestamp;
            return guarded(() => {
                let consumed = false;
                deliver(() => {
                    if (target !== undefined && eligible(target))
                        consumed = !operations.dispatch(target, Object.freeze(new Event(events.wheel, point)), maxNodes);
                    if (onWheel?.(Object.freeze({ point, target, consumed })) === true)
                        consumed = true;
                });
                return consumed;
            });
        })),
        sync: () => invoke(() => exclusive(() => {
            if (state !== 'active')
                return;
            // Each pointer is routed on its own: one whose pick is refused leaves, and the first refusal is thrown
            // once every other pointer has been routed.
            let refused = false, first;
            for (const [id, entry] of [...entries]) {
                if (state !== 'active')
                    break;
                if (entries.get(id) !== entry)
                    continue;
                let next;
                try {
                    next = pick(entry.point.globalX, entry.point.globalY);
                }
                catch (refusal) {
                    try {
                        refuse(id, refusal);
                    }
                    catch (thrown) {
                        if (thrown !== refusal)
                            throw thrown;
                    }
                    if (!refused)
                        first = refusal;
                    refused = true;
                    continue;
                }
                if (state !== 'active' || entries.get(id) !== entry || next === entry.target)
                    continue;
                const reason = entry.target !== undefined && !guarded(() => eligible(entry.target)) ? 'owner' : 'target';
                settle(id, entry, stamp({
                    pointerId: id,
                    pointerType: entry.point.pointerType,
                    globalX: entry.point.globalX,
                    globalY: entry.point.globalY,
                    timestamp: entry.point.timestamp
                }), next, reason);
            }
            if (refused)
                throw first;
        })),
        setViewportRevision: (next) => invoke(() => {
            if (!count(next) || next <= revision)
                throw new EgretError('HOVER_INPUT_VIEWPORT');
            if (state === 'closed')
                return;
            // What was hovered is told under the old mapping; only later samples use the new one.
            dropAll('viewport');
            if (!isClosed())
                revision = next;
        }),
        setInteractive: (interactive) => invoke(() => {
            if (typeof interactive !== 'boolean')
                throw new EgretError('HOVER_INPUT_OPTIONS_INVALID');
            if (state === 'closed')
                return;
            if (interactive)
                state = 'active';
            else {
                state = 'suspended';
                dropAll('suspended');
            }
        }),
        observe: (listener) => {
            if (typeof listener !== 'function')
                throw new EgretError('HOVER_INPUT_OPTIONS_INVALID');
            if (closed)
                return () => { };
            listeners.add(listener);
            return () => {
                listeners.delete(listener);
            };
        },
        onClose: (listener) => {
            if (typeof listener !== 'function')
                throw new EgretError('HOVER_INPUT_OPTIONS_INVALID');
            if (closed) {
                listener();
                return () => { };
            }
            closers.add(listener);
            return () => {
                closers.delete(listener);
            };
        },
        dispose: retire
    });
    try {
        releaseEngine = owner.onClose(retire);
        scope.add(retire);
        scope.use(input);
        owner.assertReady();
        scope.assertOpen();
        return input;
    }
    catch (cause) {
        try {
            retire();
        }
        catch (cleanup) {
            throw new EgretError('HOVER_INPUT_SETUP_FAILED', { cause, cleanupErrors: [cleanup] });
        }
        throw cause;
    }
}
