// SPDX-License-Identifier: Apache-2.0
import { EgretError } from '@egret/runtime';
import { screenControlFor, trackScreenControl } from '../internal/uiControlReportState.js';
import { uiInputEngine } from '../internal/uiFactoryState.js';
import { claimContact } from './contactClaims.js';
import { GLIDE_DEFAULTS, createReleaseSamples, glideTravel, runGlide } from './scrollMomentum.js';
function length(value) {
    return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}
function displayTarget(value) {
    if (value === null || typeof value !== 'object' || typeof value.on !== 'function')
        throw new EgretError('UI_CONTROL_OPTIONS');
    return value;
}
const gestures = new WeakMap();
/** The drags of other controls: a contact that begins on one of them is theirs, not a pan. */
const DRAGGED = new Set(['range', 'movement', 'scroll']);
/**
 * Moves one contact on. The first viewport, innermost first, whose contact has gone further than its slop along its own
 * axis pans; one it went across, or one already at its end when a viewport outside it could still move, leaves the
 * contact to the next. A viewport still within its slop holds back those outside it.
 */
function advancePan(gesture, contact) {
    if (contact.sequence === gesture.sequence)
        return;
    gesture.sequence = contact.sequence;
    if (gesture.winner !== undefined) {
        gesture.winner.note(contact);
        gesture.winner.follow(contact);
        return;
    }
    const { candidates } = gesture;
    for (const candidate of candidates)
        if (!candidate.abandoned)
            candidate.note(contact);
    for (let index = 0; index < candidates.length; index++) {
        const candidate = candidates[index];
        if (candidate.abandoned)
            continue;
        const measured = candidate.live() ? candidate.measure(contact) : undefined;
        if (measured === undefined) {
            candidate.abandoned = true;
            continue;
        }
        if (measured.distance <= candidate.slop)
            return;
        if (Math.abs(measured.along) < Math.abs(measured.cross) ||
            (!candidate.canMove(measured.along) && candidates.some((other, at) => at > index && !other.abandoned))) {
            candidate.abandoned = true;
            continue;
        }
        gesture.winner = candidate;
        try {
            candidate.win(contact);
        }
        finally {
            // Whatever the callback of the pan does, the press of what the contact began on ends here.
            claimContact(gesture.input, contact.session);
        }
        return;
    }
}
function endPan(contact, released) {
    const gesture = gestures.get(contact.session);
    if (gesture === undefined)
        return;
    gestures.delete(contact.session);
    gesture.winner?.end(contact, released);
}
/** A list of kinds of pointer: one to three of touch, mouse and pen, each once. */
function pointerKinds(kinds) {
    if (!Array.isArray(kinds) ||
        kinds.length === 0 ||
        kinds.length > 3 ||
        kinds.some(kind => kind !== 'touch' && kind !== 'mouse' && kind !== 'pen') ||
        new Set(kinds).size !== kinds.length)
        throw new EgretError('UI_CONTROL_OPTIONS');
    return new Set(kinds);
}
/** The fastest glide that can be asked for, in the viewport's units per second. */
const MOST_GLIDE_SPEED = 1_000_000;
const TOUCH = new Set(['touch']);
/** Undefined when the glide is off. */
function admitMomentum(value) {
    if (value === false)
        return undefined;
    if (value === undefined || value === true)
        return { pointerTypes: TOUCH, ...GLIDE_DEFAULTS };
    if (value === null || typeof value !== 'object' || Array.isArray(value))
        throw new EgretError('UI_CONTROL_OPTIONS');
    const given = value;
    const kinds = given.pointerTypes, timeConstant = given.timeConstant ?? GLIDE_DEFAULTS.timeConstant, maxSpeed = given.maxSpeed ?? GLIDE_DEFAULTS.maxSpeed, minSpeed = given.minSpeed ?? GLIDE_DEFAULTS.minSpeed;
    const pointerTypes = kinds === undefined ? TOUCH : pointerKinds(kinds);
    if (!length(timeConstant) ||
        timeConstant === 0 ||
        timeConstant > 10 ||
        !length(maxSpeed) ||
        maxSpeed === 0 ||
        maxSpeed > MOST_GLIDE_SPEED ||
        !length(minSpeed) ||
        minSpeed > maxSpeed)
        throw new EgretError('UI_CONTROL_OPTIONS');
    return { pointerTypes, timeConstant, maxSpeed, minSpeed };
}
/** Scrolls content past a viewport along one axis, by wheel, by dragging a thumb, or by calls. */
export function createScrollControl(options) {
    if (options === null || typeof options !== 'object' || Array.isArray(options))
        throw new EgretError('UI_CONTROL_OPTIONS');
    const { axis = 'y', wheel, thumb, pan, onScroll, onDragChange, onPanChange, onGlideChange } = options;
    let { viewportLength, contentLength } = options;
    const initial = options.offset ?? 0;
    if ((axis !== 'x' && axis !== 'y') ||
        !length(viewportLength) ||
        viewportLength <= 0 ||
        !length(contentLength) ||
        !length(initial) ||
        (onScroll !== undefined && typeof onScroll !== 'function') ||
        (onDragChange !== undefined && typeof onDragChange !== 'function') ||
        (onPanChange !== undefined && typeof onPanChange !== 'function') ||
        (onGlideChange !== undefined && typeof onGlideChange !== 'function'))
        throw new EgretError('UI_CONTROL_OPTIONS');
    let lineLength = 40, trackLength = 0, minimumLength = 16;
    if (wheel !== undefined) {
        if (wheel === null ||
            typeof wheel !== 'object' ||
            wheel.hover === null ||
            typeof wheel.hover !== 'object' ||
            wheel.hover.events === null ||
            typeof wheel.hover.events !== 'object')
            throw new EgretError('UI_CONTROL_OPTIONS');
        displayTarget(wheel.target);
        lineLength = wheel.lineLength ?? 40;
        if (!length(lineLength) || lineLength <= 0)
            throw new EgretError('UI_CONTROL_OPTIONS');
        if (wheel.crossAxis !== undefined && typeof wheel.crossAxis !== 'boolean')
            throw new EgretError('UI_CONTROL_OPTIONS');
    }
    if (thumb !== undefined) {
        if (thumb === null ||
            typeof thumb !== 'object' ||
            thumb.input === null ||
            typeof thumb.input !== 'object' ||
            typeof thumb.input.observe !== 'function')
            throw new EgretError('UI_CONTROL_OPTIONS');
        displayTarget(thumb.target);
        trackLength = thumb.trackLength;
        minimumLength = thumb.minimumLength ?? 16;
        if (!length(trackLength) || trackLength <= 0 || !length(minimumLength))
            throw new EgretError('UI_CONTROL_OPTIONS');
    }
    let slop = 12;
    let panTypes = new Set(['touch']);
    if (pan !== undefined) {
        if (pan === null ||
            typeof pan !== 'object' ||
            pan.input === null ||
            typeof pan.input !== 'object' ||
            typeof pan.input.observe !== 'function' ||
            pan.input.events === null ||
            typeof pan.input.events !== 'object')
            throw new EgretError('UI_CONTROL_OPTIONS');
        displayTarget(pan.target);
        slop = pan.slop ?? 12;
        if (!length(slop))
            throw new EgretError('UI_CONTROL_OPTIONS');
        if (pan.pointerTypes !== undefined)
            panTypes = pointerKinds(pan.pointerTypes);
    }
    const momentum = pan === undefined ? undefined : admitMomentum(pan.momentum);
    let closed = false, enabled = true;
    const range = () => Math.max(0, contentLength - viewportLength);
    let offset = Math.min(initial, range());
    let drag;
    // The contact that pans the content, and where it was along the axis of the viewport when last seen.
    let panned;
    // The glide after a released pan: the call that stops it, and its speed now in units per second of game time.
    let glide;
    function open() {
        if (closed)
            throw new EgretError('UI_CONTROL_CLOSED');
    }
    function move(next) {
        const clamped = Math.min(range(), Math.max(0, next));
        if (clamped === offset)
            return false;
        offset = clamped;
        onScroll?.(clamped);
        return true;
    }
    function stopGlide() {
        const was = glide;
        if (was === undefined)
            return;
        glide = undefined;
        try {
            was.stop();
        }
        finally {
            onGlideChange?.(false);
        }
    }
    function request(next) {
        open();
        if (typeof next !== 'number' || !Number.isFinite(next))
            throw new EgretError('UI_CONTROL_OPTIONS');
        // The application takes the offset over: a glide ends where it is.
        stopGlide();
        return enabled ? move(next) : false;
    }
    /**
     * Glides on from a released pan at `speed`, the offset's units per second, on the clock of the input's Engine. It
     * ends by itself where it was going, or at an end of the range; nothing past either end is shown.
     */
    function startGlide(speed) {
        if (momentum === undefined || pan === undefined || closed || !enabled || drag !== undefined || panned !== undefined)
            return;
        const velocity = Math.max(-momentum.maxSpeed, Math.min(momentum.maxSpeed, speed));
        if (velocity === 0 || Math.abs(velocity) < momentum.minSpeed)
            return;
        // A glide toward the end the offset is already at goes nowhere.
        if (velocity > 0 ? offset >= range() : offset <= 0)
            return;
        const engine = uiInputEngine(pan.input);
        if (engine === undefined)
            return;
        const from = offset, { timeConstant } = momentum;
        const record = { stop: () => { }, speed: velocity };
        const stop = runGlide(engine, seconds => {
            if (glide !== record || closed)
                return;
            const travel = glideTravel(velocity, timeConstant, seconds);
            const requested = from + travel.distance;
            const done = travel.settled || requested <= 0 || requested >= range();
            record.speed = done ? 0 : travel.speed;
            let moved = false;
            try {
                move(requested);
                moved = true;
            }
            finally {
                // A glide whose callback fails ends there; the failure goes on to the clock.
                if (done || !moved)
                    stopGlide();
            }
        });
        if (stop === undefined)
            return;
        record.stop = stop;
        glide = record;
        onGlideChange?.(true);
    }
    /** The share of the content that shows, on the track; a content that fits fills it. */
    function thumbLength() {
        return Math.min(trackLength, Math.max(minimumLength, (trackLength * viewportLength) / contentLength));
    }
    function setDragging(next) {
        const was = drag !== undefined;
        drag = next;
        if (was !== (next !== undefined))
            onDragChange?.(next !== undefined);
    }
    function setPanning(next) {
        const was = panned !== undefined;
        panned = next;
        if (was !== (next !== undefined))
            onPanChange?.(next !== undefined);
    }
    const along = (contact) => (axis === 'y' ? contact.globalY : contact.globalX);
    const subscriptions = [];
    if (wheel !== undefined) {
        subscriptions.push(wheel.target.on(wheel.hover.events.wheel, event => {
            // A viewport inside this one that could still move has already taken the wheel.
            if (closed || !enabled || event.defaultPrevented)
                return;
            const point = event.payload;
            // The zoom gesture of the platform is not a scroll.
            if (point.zoom === true)
                return;
            const own = axis === 'y' ? point.deltaY : point.deltaX, other = axis === 'y' ? point.deltaX : point.deltaY;
            const delta = own === 0 && wheel.crossAxis === true ? other : own;
            const step = point.unit === 'pixel' ? delta : point.unit === 'line' ? delta * lineLength : delta * viewportLength;
            // A turn of the wheel takes a glide over.
            stopGlide();
            // At its end the viewport leaves the wheel to whatever is outside it.
            if (move(offset + step))
                event.preventDefault();
        }));
    }
    if (thumb !== undefined) {
        const { input, target } = thumb;
        const owns = (contact) => drag !== undefined && contact.session === drag.session;
        const thumbAlong = (contact) => {
            const space = target.parent ?? target;
            if (typeof space.globalToLocal !== 'function')
                return along(contact);
            try {
                const point = space.globalToLocal(contact.globalX, contact.globalY);
                if (!Number.isFinite(point.x) || !Number.isFinite(point.y))
                    return undefined;
                return axis === 'y' ? point.y : point.x;
            }
            catch {
                return undefined;
            }
        };
        subscriptions.push(target.on(input.events.begin, event => {
            // One contact drags the thumb. A second is refused rather than taking over, as is one while the content pans.
            if (closed || !enabled || drag !== undefined || panned !== undefined)
                return;
            const origin = thumbAlong(event.payload);
            if (origin === undefined)
                return;
            stopGlide();
            setDragging({ session: event.payload.session, origin, from: offset });
        }), target.on(input.events.move, event => {
            if (closed || !owns(event.payload))
                return;
            const current = thumbAlong(event.payload);
            if (current === undefined)
                return;
            const travel = trackLength - thumbLength();
            // A thumb that fills its track has nowhere to go.
            if (travel > 0)
                move(drag.from + ((current - drag.origin) * range()) / travel);
        }), target.on(input.events.end, event => {
            if (!closed && owns(event.payload))
                setDragging(undefined);
        }), target.on(input.events.cancel, event => {
            if (!closed && owns(event.payload))
                setDragging(undefined);
        }), 
        // A thumb that has left the stage receives no event; the stream of the input still ends the drag.
        input.observe(notification => {
            if (closed || !owns(notification.contact))
                return;
            if (notification.kind === 'end' || notification.kind === 'cancel')
                setDragging(undefined);
        }));
    }
    if (pan !== undefined) {
        const { input, target } = pan;
        /** Where a contact is in the viewport, along and across its axis; undefined where the viewport cannot say. */
        const local = (contact) => {
            try {
                const point = target.globalToLocal(contact.globalX, contact.globalY);
                if (!Number.isFinite(point.x) || !Number.isFinite(point.y))
                    return undefined;
                return axis === 'y' ? { along: point.y, cross: point.x } : { along: point.x, cross: point.y };
            }
            catch {
                // A viewport that was disposed or cannot be inverted pans nothing.
                return undefined;
            }
        };
        /** Whether the contact began on another control that drags, such as a slider or a scrollbar inside the viewport. */
        const onDraggedControl = (from) => {
            let node = from;
            for (let steps = 0; node !== undefined && node !== target && steps < 4096; steps++, node = node.parent) {
                const control = screenControlFor(input, node);
                if (control?.enabled === true && DRAGGED.has(control.kind))
                    return true;
            }
            return false;
        };
        subscriptions.push(target.on(input.events.begin, event => {
            const contact = event.payload;
            if (closed)
                return;
            // A contact that begins on the viewport catches a glide: the content stops where it is. One that catches it
            // while it still moves visibly presses nothing, as a finger that stops a list does not tap the row under it.
            if (glide !== undefined) {
                const moving = Math.abs(glide.speed) >= momentum.minSpeed;
                stopGlide();
                if (moving)
                    claimContact(input, contact.session);
            }
            // One contact pans at a time; content that fits its viewport has nothing to pan.
            if (!enabled ||
                drag !== undefined ||
                panned !== undefined ||
                range() <= 0 ||
                !panTypes.has(contact.session.pointerType) ||
                onDraggedControl(event.target))
                return;
            const origin = local(contact);
            if (origin === undefined)
                return;
            let gesture = gestures.get(contact.session);
            if (gesture === undefined) {
                gesture = { input, candidates: [], winner: undefined, sequence: contact.sequence };
                gestures.set(contact.session, gesture);
            }
            // Where the contact has been and when, from its begin, for the speed of its release.
            const samples = createReleaseSamples();
            samples.add(contact.timestamp, origin.along);
            // A viewport inside this one heard the begin first and stands before it.
            gesture.candidates.push({
                slop,
                abandoned: false,
                live: () => !closed && enabled && drag === undefined,
                note: moved => {
                    const now = local(moved);
                    if (now !== undefined)
                        samples.add(moved.timestamp, now.along);
                },
                measure: moved => {
                    const now = local(moved);
                    if (now === undefined)
                        return undefined;
                    return {
                        distance: Math.hypot(moved.globalX - contact.globalX, moved.globalY - contact.globalY),
                        along: now.along - origin.along,
                        cross: now.cross - origin.cross
                    };
                },
                // A finger that goes toward the end of the axis carries the content back toward its start.
                canMove: along => (along > 0 ? offset > 0 : offset < range()),
                win: moved => {
                    // The content follows from where the contact is now: it does not jump by the slop.
                    setPanning({ session: moved.session, last: local(moved).along });
                },
                follow: moved => {
                    if (closed || !enabled || panned === undefined || panned.session !== moved.session)
                        return;
                    const now = local(moved);
                    if (now === undefined)
                        return;
                    const delta = now.along - panned.last;
                    panned.last = now.along;
                    // At either end the content stays, and moves again at once when the finger turns back.
                    move(offset - delta);
                },
                end: (last, released) => {
                    if (panned?.session !== contact.session)
                        return;
                    if (released) {
                        const now = local(last);
                        if (now !== undefined)
                            samples.add(last.timestamp, now.along);
                    }
                    setPanning(undefined);
                    // A lifted contact of a kind that glides carries the content on; a cancelled one leaves it where it is.
                    // The content moves against the finger, so its speed is the finger's, turned round.
                    if (released && momentum?.pointerTypes.has(contact.session.pointerType) === true)
                        startGlide(-samples.speed());
                }
            });
        }), 
        // Moves and ends are followed wherever they are delivered: a pan keeps the contact on the target it began on.
        input.observe(notification => {
            const { contact } = notification;
            if (notification.kind === 'move') {
                const gesture = gestures.get(contact.session);
                if (gesture !== undefined)
                    advancePan(gesture, contact);
            }
            else if (notification.kind === 'end' || notification.kind === 'cancel')
                endPan(contact, notification.kind === 'end');
        }));
    }
    const untrack = thumb === undefined ? undefined : trackScreenControl(thumb.input, thumb.target, 'scroll', () => enabled && !closed);
    return Object.freeze({
        axis,
        get offset() {
            return offset;
        },
        get maximum() {
            return range();
        },
        get viewportLength() {
            return viewportLength;
        },
        get contentLength() {
            return contentLength;
        },
        get thumb() {
            if (thumb === undefined)
                return undefined;
            const size = thumbLength(), most = range();
            return Object.freeze({ start: most === 0 ? 0 : ((trackLength - size) * offset) / most, length: size });
        },
        get dragging() {
            return drag !== undefined;
        },
        get panning() {
            return panned !== undefined;
        },
        get gliding() {
            return glide !== undefined;
        },
        get enabled() {
            return enabled;
        },
        scrollTo(next) {
            return request(next);
        },
        scrollBy(delta) {
            return request(offset + delta);
        },
        line(direction) {
            return request(offset + direction * lineLength);
        },
        page(direction) {
            return request(offset + direction * Math.max(lineLength, viewportLength - lineLength));
        },
        toStart() {
            return request(0);
        },
        toEnd() {
            return request(range());
        },
        setLengths(nextViewport, nextContent) {
            open();
            if (!length(nextViewport) || nextViewport <= 0 || !length(nextContent))
                throw new EgretError('UI_CONTROL_OPTIONS');
            viewportLength = nextViewport;
            contentLength = nextContent;
            move(offset);
        },
        setEnabled(next) {
            open();
            if (typeof next !== 'boolean')
                throw new EgretError('UI_CONTROL_OPTIONS');
            if (enabled === next)
                return;
            enabled = next;
            // A disabled scrollbar does not keep a drag, a pan or a glide. The contact of a pan stays taken: it presses nothing.
            if (!enabled) {
                try {
                    setDragging(undefined);
                }
                finally {
                    try {
                        setPanning(undefined);
                    }
                    finally {
                        stopGlide();
                    }
                }
            }
        },
        dispose() {
            if (closed)
                return;
            closed = true;
            untrack?.();
            let failure;
            try {
                stopGlide();
            }
            catch (cause) {
                failure = cause;
            }
            try {
                setDragging(undefined);
            }
            catch (cause) {
                failure ??= cause;
            }
            try {
                setPanning(undefined);
            }
            catch (cause) {
                failure ??= cause;
            }
            for (const unsubscribe of subscriptions)
                try {
                    unsubscribe();
                }
                catch (cause) {
                    failure ??= cause;
                }
            if (failure !== undefined)
                throw failure;
        }
    });
}
