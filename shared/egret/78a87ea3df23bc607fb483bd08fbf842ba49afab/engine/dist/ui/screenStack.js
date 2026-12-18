// SPDX-License-Identifier: Apache-2.0
// The screens of a game and which is in front: pages in a stack, popups over them and one modal at a time, with
// what each screen gives back when it closes. The stack draws nothing. A screen is made by its definition's `open`
// and told, through its handle, when it is shown, covered, revealed, made active or closed; the application, or the
// data-described screens built on this, shows and hides what it drew.
import { CancellationController, EgretError } from '@egret/runtime';
const ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;
const invalid = (what) => new EgretError('UI_SCREENS_DEFINITION_INVALID', { cause: what });
/** Equal parameters: the same value, or plain objects and arrays of equal values, whatever the order of their keys. */
function sameParams(a, b, depth = 0) {
    if (Object.is(a, b))
        return true;
    if (depth > 16 || a === null || b === null || typeof a !== 'object' || typeof b !== 'object')
        return false;
    if (Array.isArray(a) !== Array.isArray(b))
        return false;
    if (Array.isArray(a))
        return (a.length === b.length && a.every((item, i) => sameParams(item, b[i], depth + 1)));
    const plain = (value) => [Object.prototype, null].includes(Object.getPrototypeOf(value));
    if (!plain(a) || !plain(b))
        return false;
    const keys = Object.keys(a);
    return (keys.length === Object.keys(b).length &&
        keys.every(key => Object.prototype.hasOwnProperty.call(b, key) &&
            sameParams(a[key], b[key], depth + 1)));
}
/** Whether two snapshots give the same stack. */
function sameSnapshot(a, b) {
    const same = (x, y) => x.length === y.length && x.every((id, i) => id === y[i]);
    return (a.state === b.state &&
        a.modal === b.modal &&
        a.active === b.active &&
        same(a.pages, b.pages) &&
        same(a.popups, b.popups) &&
        same(a.waiting, b.waiting) &&
        same(a.covered, b.covered));
}
function checkScreen(screen) {
    if (screen === null || typeof screen !== 'object')
        throw invalid('screen');
    const s = screen;
    if (typeof s.id !== 'string' || !ID.test(s.id))
        throw invalid('id');
    if (s.layer !== 'page' && s.layer !== 'popup' && s.layer !== 'modal')
        throw invalid('layer');
    if (s.fullScreen !== undefined && typeof s.fullScreen !== 'boolean')
        throw invalid('fullScreen');
    if (s.back !== undefined && s.back !== 'close' && s.back !== 'none' && typeof s.back !== 'function')
        throw invalid('back');
    if (typeof s.open !== 'function')
        throw invalid('open');
    return s;
}
/**
 * Makes a screen stack. No call that changes it waits for a screen's own `open`: a screen being made holds its place,
 * and one closed while it is made is never shown. With `calls: 'in-turn'`, the order of 7.2, each call waits for the
 * ones before, so a screen opened from a button while another is being made opens after it. Screens are told, in this
 * order: when one opens, `show`, then `cover` on the
 * pages it hides, then `deactivate` on the screen that was in front and `activate` on the new one; when one closes,
 * `deactivate` if it was in front, `hide`, `close`, then `reveal` and `activate` on what is in front after it.
 */
export function createUiScreenStack(options = {}) {
    if (options === null || typeof options !== 'object')
        throw new EgretError('UI_SCREENS_OPTIONS_INVALID');
    const limit = options.maxScreens ?? 32, onError = options.onError, calls = options.calls === undefined ? 'at-once' : options.calls;
    if (!Number.isSafeInteger(limit) ||
        limit < 1 ||
        limit > 256 ||
        (onError !== undefined && typeof onError !== 'function') ||
        (calls !== 'in-turn' && calls !== 'at-once'))
        throw new EgretError('UI_SCREENS_OPTIONS_INVALID');
    const inTurn = calls === 'in-turn';
    // Screens in their places, from the bottom up. A screen holds its place from the step that places it: while it is
    // being made, and once it is shown. Only shown screens cover, take the front or appear in a snapshot.
    const pages = [], popups = [], waiting = [];
    let modal, front, closed = false, disposal;
    const entries = new Map();
    const listeners = new Set();
    // With 'at-once' listeners are told after each change to the snapshot and only then: `told` is the stack they were
    // last told of, first as it is made. With 'in-turn' they are told where 7.2 told them, which left out the queue and
    // told of some calls that changed nothing.
    let told = snapshot();
    // Calls take effect in steps: one at a time, in the order of the calls, each in a turn of its own after its call has
    // returned. A step calls hooks and listeners and waits for nothing. With 'in-turn', while a screen's own `open` is
    // pending no later step is applied; `release` is the step that ends that making and lets the others go on. A call
    // whose own step began a making, the next modal's when it closed the modal, settles as in 7.2 once no making is
    // pending: when that modal is shown, or it and those after it have failed. `settleMade` holds its settling till then.
    // In 7.2 listeners were also told of a modal that failed to be made only once the making it began for the next modal
    // was over: `toldAfter` counts those tellings, all of the stack as it then is.
    const steps = [];
    let pumping = false, held = false, release, settleMade, toldAfter = 0;
    /** Tells `onError`, or the page, of a failure no promise is given. It never throws, so a step runs to its end. */
    function report(cause) {
        const page = (what) => {
            try {
                globalThis.reportError?.(what);
            }
            catch {
                // Nothing is left to tell.
            }
        };
        if (onError === undefined)
            return page(cause);
        try {
            onError(cause);
        }
        catch (again) {
            page(cause);
            page(again);
        }
    }
    const ready = () => release !== undefined || (!held && steps.length > 0);
    /** Applies one step, then the next in a turn of its own, so code that awaited an earlier call goes on before it. */
    function pump() {
        let step;
        if (release !== undefined) {
            step = release;
            release = undefined;
            held = false;
        }
        else if (!held)
            step = steps.shift();
        if (step !== undefined)
            try {
                step();
            }
            catch (cause) {
                // A step catches what it calls; this keeps the stack going whatever a definition does.
                report(cause);
            }
        if (!held) {
            for (; toldAfter > 0; toldAfter--)
                tell();
            if (settleMade !== undefined) {
                const settle = settleMade;
                settleMade = undefined;
                settle();
            }
        }
        if (ready())
            void Promise.resolve().then(pump);
        else
            pumping = false;
    }
    function schedule() {
        if (pumping || !ready())
            return;
        pumping = true;
        // A resolved promise rather than a host function: the core uses nothing outside the language.
        void Promise.resolve().then(pump);
    }
    /** Asks for a step after the ones asked for before it. */
    function enqueue(step) {
        steps.push(step);
        schedule();
    }
    /**
     * A step asked for by a call: its promise settles with what the step gives or throws, in the step, or with 'in-turn',
     * when the step began a making, once no making is pending.
     */
    function ask(step) {
        return new Promise((resolve, reject) => enqueue(() => {
            let settle;
            try {
                const value = step();
                settle = () => resolve(value);
            }
            catch (cause) {
                settle = () => reject(cause);
            }
            // Only 'in-turn' holds; a step begins with nothing held, so what holds now is this step's own making.
            if (held)
                settleMade = settle;
            else
                settle();
        }));
    }
    /** The step that ends a screen's making: after the steps asked for before it, or, held behind it, before them. */
    function ended(step) {
        if (!inTurn)
            return enqueue(step);
        release = step;
        schedule();
    }
    /** Calls a hook of a handle; what it throws is kept to give or tell once the step is done. */
    function call(entry, name, errors) {
        try {
            const hook = entry.handle?.[name];
            if (typeof hook === 'function')
                hook.call(entry.handle);
        }
        catch (cause) {
            errors.push(cause);
        }
    }
    /** For a call whose promise stands for the change: the first failure rejects it, and the others are told. */
    function settleErrors(errors) {
        if (errors.length === 0)
            return;
        for (const extra of errors.slice(1))
            report(extra);
        throw errors[0];
    }
    const placed = (entry) => entry.state === 'open' || entry.state === 'opening';
    /** The top shown screen of a list. */
    function lastShown(list) {
        for (let i = list.length - 1; i >= 0; i--)
            if (list[i].state === 'open')
                return list[i];
        return undefined;
    }
    const shownTop = () => (modal?.state === 'open' ? modal : undefined) ?? lastShown(popups) ?? lastShown(pages);
    /** Covers and reveals pages, and moves the front, as the shown screens now stand. */
    function arrange(errors) {
        let hidden = false;
        for (let i = pages.length - 1; i >= 0; i--) {
            const page = pages[i];
            if (page.state !== 'open')
                continue;
            if (hidden !== page.covered) {
                page.covered = hidden;
                call(page, hidden ? 'cover' : 'reveal', errors);
            }
            if (page.screen.fullScreen !== false)
                hidden = true;
        }
        const next = shownTop();
        if (next !== front) {
            const before = front;
            front = next;
            if (before !== undefined && before.state === 'open' && before.active) {
                before.active = false;
                call(before, 'deactivate', errors);
            }
            if (next !== undefined) {
                next.active = true;
                call(next, 'activate', errors);
            }
        }
    }
    /** Tells listeners of the stack as it is now; with 'at-once', only when it is not what they were last told of. */
    function tell() {
        const now = snapshot();
        if (!inTurn) {
            if (sameSnapshot(now, told))
                return;
            told = now;
        }
        for (const listener of [...listeners])
            try {
                listener(now);
            }
            catch (cause) {
                report(cause);
            }
    }
    function listOf(layer) {
        return layer === 'page' ? pages : popups;
    }
    /** Takes a screen out of its place. True when it held the modal's place. */
    function leave(entry) {
        if (entry === modal) {
            modal = undefined;
            return true;
        }
        const list = listOf(entry.screen.layer), at = list.indexOf(entry);
        if (at >= 0)
            list.splice(at, 1);
        return false;
    }
    /** Gives a screen its place and makes it. A modal waits while another holds the modal's place. */
    function place(entry) {
        if (entry.state === 'closed')
            return;
        if (entry.screen.layer === 'modal' && modal !== undefined && modal !== entry) {
            entry.state = 'waiting';
            if (!waiting.includes(entry))
                waiting.push(entry);
            // 7.2 told listeners nothing of the queue.
            if (!inTurn)
                tell();
            return;
        }
        if (entry.screen.layer === 'modal')
            modal = entry;
        else
            listOf(entry.screen.layer).push(entry);
        entry.state = 'opening';
        make(entry);
    }
    /**
     * Calls the screen's own `open`. A handle it returns is shown in this step; a promise is shown in the step that
     * follows its settling, and with 'in-turn' the steps asked for meanwhile wait for that one.
     */
    function make(entry) {
        let made, then;
        try {
            made = entry.screen.open(contextOf(entry));
            // Read once, as `await` reads it.
            if (made !== null && (typeof made === 'object' || typeof made === 'function'))
                then = made.then;
        }
        catch (cause) {
            failed(entry, cause);
            return;
        }
        if (typeof then !== 'function') {
            commit(entry, made);
            return;
        }
        if (inTurn)
            held = true;
        const later = then;
        void new Promise((resolve, reject) => later.call(made, resolve, reject)).then(handle => ended(() => commit(entry, handle)), cause => ended(() => failed(entry, cause)));
    }
    /** A screen's `open` gave its handle: a screen still in its place is shown; one closed meanwhile only lets go. */
    function commit(entry, handle) {
        if (handle !== undefined && (handle === null || typeof handle !== 'object')) {
            failed(entry, invalid('handle'));
            return;
        }
        entry.handle = handle;
        const errors = [];
        if (entry.state === 'closed')
            call(entry, 'close', errors);
        else {
            entry.state = 'open';
            call(entry, 'show', errors);
            arrange(errors);
            tell();
        }
        // The promise of `open` is the screen's result, not this change: every failure here is told.
        for (const cause of errors)
            report(cause);
    }
    /** A screen's `open` threw or rejected: one still in its place is not kept, and its promise rejects with it. */
    function failed(entry, cause) {
        // Closed first, it has given its result: what its `open` threw then, an aborted request as a rule, concerns nobody.
        if (entry.state === 'closed')
            return;
        const freed = leave(entry);
        if (entries.get(entry.screen.id) === entry)
            entries.delete(entry.screen.id);
        entry.state = 'closed';
        entry.abort.abort();
        entry.fail(cause);
        const errors = [];
        arrange(errors);
        if (freed)
            showNextModal();
        // Only 'in-turn' holds, and only for the making of the next modal begun just now: tell of this once it is over.
        if (held)
            toldAfter++;
        else
            tell();
        for (const failure of errors)
            report(failure);
    }
    function showNextModal() {
        while (modal === undefined && waiting.length > 0)
            place(waiting.shift());
    }
    /**
     * Closes screens, top first, and arranges the stack once after. Gives back what their hooks threw. Listeners are
     * told then, with 'in-turn', as in 7.2, even when none closed, and with 'at-once' also of the next modal leaving the
     * queue to be made.
     */
    function shut(closing, result) {
        const errors = [];
        let freed = false;
        for (const entry of closing) {
            if (entry.state === 'closed')
                continue;
            const shown = entry.state === 'open';
            if (entry.state === 'waiting') {
                // A modal waiting its turn leaves the queue.
                const at = waiting.indexOf(entry);
                if (at >= 0)
                    waiting.splice(at, 1);
            }
            else {
                if (entry.active) {
                    entry.active = false;
                    call(entry, 'deactivate', errors);
                }
                if (front === entry)
                    front = undefined;
                if (leave(entry))
                    freed = true;
            }
            // Out of the names before its hooks run, so that a hook may open the same screen again.
            if (entries.get(entry.screen.id) === entry)
                entries.delete(entry.screen.id);
            entry.state = 'closed';
            // A screen being made leaves its place without a word; the handle it is given later is told to close.
            if (shown) {
                call(entry, 'hide', errors);
                call(entry, 'close', errors);
            }
            entry.abort.abort();
            entry.settle(result);
        }
        arrange(errors);
        tell();
        if (freed) {
            showNextModal();
            if (!inTurn)
                tell();
        }
        return errors;
    }
    function contextOf(entry) {
        return Object.freeze({
            params: entry.params,
            close: (result) => {
                if (entry.state === 'closed' || disposal !== undefined)
                    return;
                enqueue(() => {
                    for (const cause of shut([entry], result))
                        report(cause);
                });
            },
            signal: entry.abort.signal,
            get covered() {
                return entry.covered;
            },
            get active() {
                return entry.active;
            }
        });
    }
    function refuseClosed() {
        // From the call of dispose, not from its end.
        if (disposal !== undefined)
            throw new EgretError('UI_SCREENS_CLOSED');
    }
    function begin(screen, params) {
        const known = entries.get(screen.id);
        if (known !== undefined) {
            if (known.screen === screen && sameParams(known.params, params))
                return { entry: known, fresh: false };
            throw new EgretError('UI_SCREENS_ALREADY_OPEN', { cause: screen.id });
        }
        if (entries.size >= limit)
            throw new EgretError('UI_SCREENS_FULL', { cause: limit });
        let settle, fail;
        const result = new Promise((resolve, reject) => {
            settle = resolve;
            fail = reject;
        });
        const entry = {
            screen,
            params,
            result,
            settle,
            fail,
            abort: new CancellationController(),
            state: 'waiting',
            handle: undefined,
            covered: false,
            active: false
        };
        entries.set(screen.id, entry);
        return { entry, fresh: true };
    }
    /** Every screen in its place or waiting for one, from the one in front down. */
    function stacked() {
        return [...[...waiting].reverse(), ...(modal ? [modal] : []), ...[...popups].reverse(), ...[...pages].reverse()];
    }
    function snapshot() {
        const shown = (list) => Object.freeze(list.filter(entry => entry.state === 'open').map(entry => entry.screen.id));
        return Object.freeze({
            state: closed ? 'closed' : 'open',
            pages: shown(pages),
            popups: shown(popups),
            modal: modal?.state === 'open' ? modal.screen.id : undefined,
            waiting: Object.freeze(waiting.map(entry => entry.screen.id)),
            active: front?.screen.id,
            covered: Object.freeze(pages.filter(entry => entry.state === 'open' && entry.covered).map(entry => entry.screen.id))
        });
    }
    const stack = {
        open(screen, params) {
            refuseClosed();
            checkScreen(screen);
            const { entry, fresh } = begin(screen, params);
            if (fresh)
                enqueue(() => place(entry));
            return entry.result;
        },
        close(screen, result) {
            refuseClosed();
            checkScreen(screen);
            // Which screen is meant is settled now: one opened after this call is another.
            const entry = entries.get(screen.id);
            return ask(() => {
                // One closed since is left alone, and nobody is told, as in 7.2.
                if (entry !== undefined && entry.screen === screen && entry.state !== 'closed')
                    settleErrors(shut([entry], result));
            });
        },
        replace(screen, params) {
            refuseClosed();
            if (checkScreen(screen).layer !== 'page')
                throw invalid('replace takes a page');
            const { entry, fresh } = begin(screen, params);
            if (fresh)
                enqueue(() => {
                    // The page on top when this takes effect, not when it was called.
                    const top = pages.at(-1);
                    // The promise is the new page's result: what the old page's hooks throw is told, and the new page opens.
                    if (top !== undefined && top !== entry)
                        for (const cause of shut([top]))
                            report(cause);
                    place(entry);
                });
            return entry.result;
        },
        back() {
            refuseClosed();
            return ask(() => {
                // The top screen in its place, shown or being made; a modal waiting its turn does not count.
                const top = stacked().find(placed);
                if (top === undefined)
                    return false;
                // The page at the bottom is where a game starts again; the back key does not close it.
                if (top.screen.layer === 'page' && pages.length === 1)
                    return false;
                const back = top.screen.back ?? 'close';
                if (back === 'none')
                    return false;
                if (typeof back === 'function') {
                    // A screen answers the back key itself once it is shown.
                    if (top.state !== 'open')
                        return false;
                    back();
                    return true;
                }
                settleErrors(shut([top]));
                return true;
            });
        },
        popTo(screen) {
            refuseClosed();
            checkScreen(screen);
            const target = entries.get(screen.id);
            return ask(() => {
                if (target === undefined || target.screen !== screen || !placed(target))
                    return;
                const all = stacked();
                settleErrors(shut(all.slice(0, all.indexOf(target))));
            });
        },
        closeAll(layer) {
            refuseClosed();
            if (layer !== undefined && layer !== 'page' && layer !== 'popup' && layer !== 'modal')
                throw invalid('layer');
            return ask(() => settleErrors(shut(stacked().filter(entry => layer === undefined || entry.screen.layer === layer))));
        },
        isOpen(screen) {
            return screen !== null && typeof screen === 'object' && entries.get(screen.id)?.screen === screen;
        },
        get active() {
            return front?.screen;
        },
        snapshot,
        onChange(listener) {
            if (typeof listener !== 'function')
                throw new EgretError('UI_SCREENS_OPTIONS_INVALID');
            listeners.add(listener);
            return () => {
                listeners.delete(listener);
            };
        },
        dispose() {
            disposal ??= ask(() => {
                const errors = shut(stacked());
                closed = true;
                tell();
                listeners.clear();
                settleErrors(errors);
            });
            return disposal;
        }
    };
    return Object.freeze(stack);
}
