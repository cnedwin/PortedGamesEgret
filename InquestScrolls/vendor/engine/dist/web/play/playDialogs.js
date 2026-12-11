// SPDX-License-Identifier: Apache-2.0
// The ready-made views of a play game: a question answered yes or no, a list to choose one value from, hints in the
// words of the player's own keys, pad or finger, and a bar that counts what is loading. Each is a view of its own,
// made from a description; questions are asked one at a time.
import { EgretError } from '@egret/runtime';
import { keyCap } from './viewParts.js';
import { planConfirmLayout, prepareConfirmCopy } from './playConfirm.js';
import { cssFontFamilies } from '../text/cssFontFamilies.js';
/** Makes the ready-made views of a game. */
export function createPlayDialogs(context) {
    const { game, uiScale, topView, failed } = context;
    const view = context.view, api = view;
    const selectionViews = new Set();
    const cancelSelections = new Set();
    // Questions asked one at a time; each waits for the one before it to be answered.
    let asked = Promise.resolve(), open, 
    // A question opened this frame does not take the key that opened it.
    openedAt = -1, frame = 0;
    let confirmMeasure;
    const measureConfirm = (words, size, bold) => {
        confirmMeasure ??= game.canvas.ownerDocument.createElement('canvas').getContext('2d') ?? undefined;
        if (confirmMeasure === undefined)
            throw new EgretError('UI_VIEW_BINDING_INVALID', { cause: 'confirm requires canvas text measurement' });
        // Match the normal PlayText rasterizer: the game's font family and weights 400/700.
        confirmMeasure.font = `normal ${bold ? 700 : 400} ${size}px ${cssFontFamilies(game.fontFamily)}`;
        return confirmMeasure.measureText(words).width;
    };
    const confirm = (message, options = {}) => {
        const copy = prepareConfirmCopy(message, options);
        const turn = asked.then(() => new Promise(resolve => {
            let view, layoutKey = '';
            const answer = (yes) => {
                if (open?.answer !== answer)
                    return;
                open = undefined;
                view?.close();
                resolve(yes);
            };
            const relayout = () => {
                const scale = uiScale(), width = game.safe.width / scale, height = game.safe.height / scale, cssScale = game.browser.screen.scale * scale, key = `${width}:${height}:${cssScale}`;
                if (key === layoutKey)
                    return;
                const previous = view, focused = previous?.focused === 'no' ? 'no' : 'yes';
                // Retain the old modal until the replacement has been built; a failed reflow must not resolve the question.
                let offset;
                try {
                    offset = previous?.scroll('confirmCopy').offset;
                }
                catch {
                    /* An unscrolled question has no viewport. */
                }
                view = api(planConfirmLayout(copy, { width, height, cssScale }, measureConfirm), {
                    initialFocus: focused,
                    dismiss: () => answer(false),
                    bind: {
                        question: { label: () => copy.message },
                        ...(copy.title === undefined ? {} : { confirmTitle: { label: () => copy.title } }),
                        no: { label: () => copy.no, tap: () => answer(false) },
                        yes: { label: () => copy.yes, tap: () => answer(true) }
                    }
                });
                layoutKey = key;
                open = { answer, view, relayout };
                if (offset !== undefined)
                    try {
                        view.scroll('confirmCopy').scrollTo(offset);
                    }
                    catch {
                        /* The new size may no longer need scrolling. */
                    }
                previous?.close();
            };
            relayout();
            openedAt = frame;
        }));
        // Even if a queued modal cannot be built, later valid confirmations still get a turn.
        asked = turn.then(() => undefined, () => undefined);
        return turn;
    };
    const select = (choices, options = {}) => {
        if (!Array.isArray(choices) || choices.length > 1000)
            throw new EgretError('UI_VIEW_BINDING_INVALID', { cause: 'select takes at most 1000 choices' });
        const values = new Set();
        for (const choice of choices) {
            if (!choice ||
                typeof choice !== 'object' ||
                !(typeof choice.value === 'string' || (typeof choice.value === 'number' && Number.isFinite(choice.value))) ||
                typeof choice.text !== 'string' ||
                !choice.text.trim() ||
                (choice.disabled !== undefined && typeof choice.disabled !== 'boolean') ||
                values.has(choice.value))
                throw new EgretError('UI_VIEW_BINDING_INVALID', {
                    cause: 'select choices need unique values, text and optional disabled'
                });
            values.add(choice.value);
        }
        if (options.signal?.aborted)
            return Promise.resolve(undefined);
        return new Promise((resolve, reject) => {
            let shown, finished = false;
            const finish = (value) => {
                if (finished)
                    return;
                finished = true;
                cancelSelections.delete(cancel);
                options.signal?.removeEventListener('abort', cancel);
                if (shown !== undefined) {
                    selectionViews.delete(shown);
                    shown.close();
                }
                resolve(value);
            };
            const cancel = () => finish();
            const bind = {};
            const firstEnabled = choices.findIndex(choice => !choice.disabled);
            const selectedIndex = choices.findIndex(choice => choice.value === options.value && !choice.disabled);
            const items = choices.map((choice, index) => {
                const name = 'choice' + index;
                const selected = choice.value === options.value;
                bind[name] = {
                    label: () => choice.text,
                    disabled: () => choice.disabled === true,
                    tap: () => finish(choice.value)
                };
                return {
                    type: 'button',
                    name,
                    text: (selected ? '✓ ' : '') + choice.text,
                    width: 'fill',
                    height: 52,
                    ...(selected ? { color: options.skin?.accent ?? 0x38604f } : {})
                };
            });
            bind.cancel = { tap: cancel };
            const parts = [
                ...(options.title === undefined
                    ? []
                    : [
                        {
                            type: 'text',
                            name: 'title',
                            text: options.title,
                            width: 'fill',
                            height: 40,
                            bold: true
                        }
                    ]),
                {
                    type: 'panel',
                    name: 'choices',
                    layout: 'column',
                    width: 'fill',
                    height: 'fill',
                    scroll: 'vertical',
                    gap: 5,
                    children: items
                },
                { type: 'button', name: 'cancel', text: options.cancel ?? 'Cancel', width: 'fill', height: 48 }
            ];
            try {
                shown = view({
                    modal: true,
                    ...(options.title === undefined ? {} : { label: options.title }),
                    ...(options.skin === undefined ? {} : { skin: options.skin }),
                    root: {
                        type: 'panel',
                        layout: 'column',
                        anchor: 'center',
                        width: '92%',
                        height: '90%',
                        card: true,
                        padding: 8,
                        gap: 6,
                        children: parts
                    }
                }, {
                    initialFocus: selectedIndex >= 0 ? 'choice' + selectedIndex : firstEnabled >= 0 ? 'choice' + firstEnabled : 'cancel',
                    bind,
                    dismiss: cancel
                });
                selectionViews.add(shown);
                cancelSelections.add(cancel);
                options.signal?.addEventListener('abort', cancel, { once: true });
            }
            catch (cause) {
                reject(cause);
            }
        });
    };
    const hints = (list) => {
        let current = [], view, device = '', shown = [], ended = false;
        const check = (next) => {
            if (!Array.isArray(next))
                throw new EgretError('UI_VIEW_BINDING_INVALID', { cause: 'hints take a list' });
            for (const hint of next)
                if (hint === null ||
                    typeof hint !== 'object' ||
                    typeof hint.action !== 'string' ||
                    ['key', 'pad', 'touch'].some(key => hint[key] !== undefined && typeof hint[key] !== 'string'))
                    throw new EgretError('UI_VIEW_BINDING_INVALID', { cause: 'a hint is { action, key, pad, touch }' });
            return Object.freeze([...next]);
        };
        const capOf = (hint, on) => on === 'gamepad'
            ? hint.pad === undefined
                ? undefined
                : keyCap(hint.pad, 'gamepad')
            : on === 'touch'
                ? hint.touch
                : hint.key === undefined
                    ? undefined
                    : keyCap(hint.key, 'keyboard');
        // A rough width of words, for the bar is laid out before they are drawn: wide characters take a whole size.
        const across = (words, size) => [...words].reduce((sum, character) => sum + ((character.codePointAt(0) ?? 0) >= 0x2e80 ? size : size * 0.56), 0);
        const draw = () => {
            view?.close();
            view = undefined;
            device = game.device;
            const shownHints = current.flatMap(hint => {
                const cap = capOf(hint, device);
                return cap === undefined || cap === '' ? [] : [{ hint, cap }];
            });
            shown = Object.freeze(shownHints.map(({ hint, cap }) => cap + ' ' + hint.action));
            if (ended || shownHints.length === 0)
                return;
            view = api({
                area: 'safe',
                root: {
                    type: 'panel',
                    anchor: 'bottom',
                    y: 8,
                    height: 36,
                    layout: 'row',
                    gap: 20,
                    justify: 'center',
                    children: shownHints.map(({ hint, cap }) => ({
                        type: 'panel',
                        layout: 'row',
                        gap: 8,
                        align: 'center',
                        width: Math.ceil(Math.max(30, across(cap, 16) + 18) + 8 + across(hint.action, 18)),
                        children: [
                            {
                                type: 'panel',
                                color: 0x334155,
                                alpha: 0.95,
                                width: Math.ceil(Math.max(30, across(cap, 16) + 18)),
                                height: 30,
                                children: [
                                    {
                                        type: 'text',
                                        text: cap,
                                        size: 16,
                                        bold: true,
                                        align: 'center',
                                        width: 'fill',
                                        height: 'fill'
                                    }
                                ]
                            },
                            { type: 'text', text: hint.action, size: 18, width: 'fill' }
                        ]
                    }))
                }
            });
        };
        current = check(list);
        const record = {
            tick() {
                if (!ended && game.device !== device)
                    draw();
            },
            end() {
                ended = true;
                hintBars.delete(record);
                view?.close();
                view = undefined;
            }
        };
        hintBars.add(record);
        draw();
        return {
            set(next) {
                current = check(next);
                draw();
            },
            get visible() {
                return view?.visible === true;
            },
            get shown() {
                return shown;
            },
            dispose: () => record.end()
        };
    };
    const hintBars = new Set();
    const loading = async (tasks, options = {}) => {
        if (!Array.isArray(tasks) || options === null || typeof options !== 'object')
            throw new EgretError('UI_VIEW_BINDING_INVALID', { cause: 'loading takes a list of promises or functions' });
        const atOnce = options.atOnce ?? 4;
        if (!Number.isInteger(atOnce) || atOnce < 1)
            throw new EgretError('UI_VIEW_BINDING_INVALID', { cause: 'loading: atOnce is a whole number above 0' });
        const total = tasks.length, label = options.label ?? 'Loading';
        const state = { done: 0 };
        const view = api({
            label,
            modal: true,
            root: {
                type: 'panel',
                card: true,
                alpha: 1,
                anchor: 'center',
                width: 320,
                height: 96,
                padding: 18,
                layout: 'column',
                gap: 12,
                children: [
                    { type: 'text', name: 'count', align: 'center' },
                    { type: 'bar', name: 'progress', label, height: 12 }
                ]
            }
        }, {
            state,
            bind: {
                count: { text: s => label + ' ' + s.done + ' / ' + total },
                progress: { value: s => (total === 0 ? 1 : s.done / total) }
            }
        });
        const results = new Array(total);
        let next = 0;
        const worker = async () => {
            while (next < total) {
                const index = next++, task = tasks[index];
                results[index] = await (typeof task === 'function' ? task() : task);
                state.done++;
            }
        };
        try {
            await Promise.all(Array.from({ length: Math.min(atOnce, Math.max(1, total)) }, worker));
            view.refresh();
            return results;
        }
        finally {
            view.close();
        }
    };
    return {
        confirm,
        select,
        hints,
        loading,
        get asking() {
            return open !== undefined || cancelSelections.size !== 0;
        },
        isSelection: shown => selectionViews.has(shown),
        tick(seconds) {
            frame++;
            if (open !== undefined && topView() === open.view && frame > openedAt + 1) {
                const keys = game.keys;
                // Virtual touch buttons can also send these key names. Hardware decisions go through the active view above.
                if (keys.pressed('enter', 'space', 'pad:a'))
                    open.answer(true);
                else if (keys.pressed('escape', 'pad:b'))
                    open.answer(false);
            }
            for (const record of [...hintBars])
                record.tick(seconds);
        },
        arrange() {
            if (open !== undefined)
                try {
                    open.relayout();
                }
                catch (cause) {
                    failed(cause);
                }
        },
        answerAll() {
            open?.answer(false);
            for (const cancel of [...cancelSelections])
                cancel();
        },
        endHints() {
            for (const record of [...hintBars])
                record.end();
        }
    };
}
