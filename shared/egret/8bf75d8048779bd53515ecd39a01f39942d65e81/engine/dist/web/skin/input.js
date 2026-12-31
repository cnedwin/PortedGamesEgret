// SPDX-License-Identifier: Apache-2.0
// Editable words. A browser field covers the label while typing. A desktop
// overlay or a mini game keeps the label visible behind its keyboard.
import { createBrowserTextInput } from '../textInput.js';
import { createWechatTextInput } from '../wechatTextInput.js';
import { createTextFieldControl } from '@egret/engine/ui';
import { SkinBox } from './box.js';
import { takesTaps, whenTaken } from './touch.js';
import { SkinLabel, lookOf } from './label.js';
import { merge, SkinPart } from './part.js';
import { overlayInput, OverlayInput } from './overlayInput.js';
const TYPING = [
    'password',
    'maxLength',
    'restrict',
    'lines',
    'enabled',
    'inputMode',
    'enterKeyHint'
], FIELD = [...TYPING, 'text', 'prompt', 'promptColor'];
/** What each game types into: a field of the page, which stands over one box at a time, or in a mini game the keyboard of WeChat or Douyin. */
const editors = new WeakMap();
/** Whether the keyboard of a mini game is typed into. It has a field of its own, so nothing stands over the box. */
function hasPlatformKeyboard() {
    const { wx, tt } = globalThis;
    return typeof (wx ?? tt)?.showKeyboard === 'function';
}
function editorOf({ game: { engine, scope, canvas, browser }, textInput }) {
    let editor = textInput ?? editors.get(engine);
    if (editor === undefined) {
        const made = (editor = scope.use(overlayInput(canvas, browser.frame.width, browser.frame.height) ??
            (hasPlatformKeyboard()
                ? createWechatTextInput()
                : createBrowserTextInput({ canvas, logicalWidth: browser.frame.width, logicalHeight: browser.frame.height }))));
        editors.set(engine, made);
        const stop = browser.onScreenChange(() => made.resize(browser.frame.width, browser.frame.height));
        if (made instanceof OverlayInput)
            scope.use({ dispose: stop });
    }
    return editor;
}
/** Whether a character is taken. A string holds ranges as a regular expression does; what follows `^` is not taken. */
function testOf(restrict) {
    if (restrict === undefined || restrict === '')
        return undefined;
    if (typeof restrict !== 'string') {
        // A search that goes on where the last one ended would miss every other character.
        const test = new RegExp(restrict, restrict.flags.replace(/[gy]/g, ''));
        return character => test.test(character);
    }
    const [, yes, no] = restrict.match(/^((?:\\.|[^\\^])*)\^?(.*)$/s), [taken, refused] = [yes, no].map(set => (set === '' ? undefined : new RegExp(`[${set}]`)));
    return character => taken?.test(character) !== false && refused?.test(character) !== true;
}
/** The room of a field whose place gives it no size, whatever stands in it. */
const ROOM = { width: 100, height: 30 };
/** Words that are typed, without a frame. */
export class SkinField extends SkinPart {
    /** Called when somebody begins to type. */
    onFocus;
    /** Called with what stands in it whenever a character is typed or taken away. */
    onInput;
    /** Called when typing has ended: by Enter, by a press elsewhere, or by the keyboard being put away. */
    onBlur;
    /** Told whenever it shows something else: the frame around it changes its look there. */
    onLook;
    ui;
    #words;
    #look;
    #target = this;
    #control;
    #overlay;
    #steps;
    constructor(ui, options) {
        super(ui);
        this.ui = ui;
        this.#look = this.lookOf({}, options);
        this.onFocus = options.onFocus;
        this.onInput = options.onInput;
        this.onBlur = options.onBlur;
        this.#words = new SkinLabel(ui, { ...lookOf(options), text: '', in: this });
        this.hear(this);
        this.#control = this.control(options.text ?? '');
        this.own(() => {
            this.#control.commit();
            this.#control.dispose();
        });
        this.begin(options);
        this.paint();
    }
    lookOf(before, changes) {
        return { ...merge(before, changes, FIELD), ...lookOf(changes) };
    }
    measure(_room) {
        return ROOM;
    }
    layOut() {
        const { width, height } = this.area;
        this.clipRect = this.hitArea = { x: 0, y: 0, width, height };
        this.#words.fit(width, height);
        this.#words.moveTo(0, 0);
    }
    childChanged() {
        if (this.isPlaced)
            this.layOut();
    }
    layOutAgain() {
        super.layOutAgain();
        this.#words.layOutAgain();
    }
    /** Opens when another part is tapped, as the frame around the field. */
    connect(target) {
        this.#target = target;
        this.hear(target);
        this.again();
    }
    hear(target) {
        target.touchChildren = false;
        target.touchEnabled = true;
        takesTaps(target);
        target.on(this.ui.game.browser.pointer.events.begin, ({ payload }) => 
        // A drag that scrolls the area around it does not open it.
        whenTaken(payload.session, () => {
            if (this.#target !== target || this.editing)
                return;
            this.#control.setEnabled(false);
            this.#control.setEnabled(this.enabled);
        }));
    }
    /** Listens to its target with what can be typed now. */
    again() {
        this.#control.commit();
        const { text } = this;
        this.#control.dispose();
        this.#control = this.control(text);
    }
    control(value) {
        const { lines = false, password = false, maxLength = 0, restrict, prompt, inputMode, enterKeyHint } = this.#look, editor = editorOf(this.ui), taken = testOf(restrict), control = createTextFieldControl({
            input: this.ui.game.browser.pointer,
            target: this.#target,
            editor,
            field: () => {
                const { scale, ...box } = this.where(), { size = 30, color = 0xffffff, align = 'left', fontFamily = this.ui.game.fontFamily, bold = false, lineSpacing = 0 } = this.#look;
                return {
                    ...{
                        ...box,
                        fontSize: size * scale,
                        padding: 0,
                        color,
                        textAlign: align,
                        fontFamily,
                        fontWeight: bold ? 700 : 400,
                        locale: this.ui.locale
                    },
                    ...(editor instanceof OverlayInput
                        ? { accept: taken, preview: () => this.paint(), measure: this.ui.measureText }
                        : {}),
                    ...(lines ? { lineHeight: Math.max(1, (size + lineSpacing) * scale) } : {}),
                    ...(inputMode === undefined ? {} : { inputMode }),
                    ...(enterKeyHint === undefined ? {} : { enterKeyHint })
                };
            },
            multiline: lines,
            password,
            value,
            ...(maxLength > 0 ? { maxLength } : {}),
            // Said by a screen reader; the prompt itself goes once somebody types.
            ...(prompt === undefined ? {} : { label: prompt }),
            onInput: ({ value, composing }) => {
                if (composing)
                    return;
                const isTaken = taken === undefined || [...value].every(taken);
                if (!isTaken) {
                    // Characters that it does not take go again, and the caret stays where it was among the others.
                    const field = globalThis.document?.activeElement, kept = (words) => [...words].filter(taken).join(''), caret = kept(value.slice(0, field?.selectionStart ?? value.length)).length;
                    control.setValue(kept(value));
                    field?.setSelectionRange?.(caret, caret);
                }
                if (this.#overlay || hasPlatformKeyboard())
                    this.paint();
                if (isTaken)
                    this.ui.call(this.onInput, value);
            },
            onEditingChange: editing => {
                this.paint();
                if (editing)
                    this.follow();
                else {
                    this.#steps?.stop();
                    this.#steps = undefined;
                }
                if (editing)
                    this.ui.call(this.onFocus);
                else
                    this.ui.call(this.onBlur, this.text);
            }
        });
        this.#overlay = editor instanceof OverlayInput ? editor : undefined;
        control.setEnabled(this.enabled);
        return control;
    }
    /** While somebody types, the browser's field goes where this one goes, and closes when this one is not seen any more. */
    follow() {
        const { time } = this.ui, editor = editorOf(this.ui);
        let was = this.where();
        this.#steps = time.follow(() => {
            const at = this.where();
            if (!this.isSeen)
                this.commit();
            else if (at.x !== was.x || at.y !== was.y || at.width !== was.width || at.height !== was.height)
                editor.move((was = at));
        });
    }
    get isSeen() {
        let on = this;
        while (on.visible && on.parent !== undefined)
            on = on.parent;
        return on.visible && on === this.ui.game.browser.stage;
    }
    /** Where the field is on the stage, whatever it lies in. */
    where() {
        const { width, height } = this.area, { lines = false, lineSpacing = 0 } = this.#look, 
        // A browser stands the letters in the middle of a line, and the canvas has the space between two lines below them.
        above = lines ? lineSpacing / 2 : 0, from = this.localToGlobal(0, -above), to = this.localToGlobal(width, height + above);
        return { x: from.x, y: from.y, width: to.x - from.x, height: to.y - from.y, scale: (to.x - from.x) / (width || 1) };
    }
    paint() {
        const { editing } = this, value = editing && this.#overlay ? this.#overlay.getSnapshot().value : this.text, { prompt = '', color = 0xffffff, promptColor = 0x666666, password = false } = this.#look, empty = value === '', words = password ? '•'.repeat([...value].length) : value, text = editing ? (this.#overlay || hasPlatformKeyboard() ? words : '') : empty ? prompt : words;
        this.#words.set({ text, color: empty ? promptColor : color });
        this.onLook?.();
    }
    /** What stands in it, also while it is typed. Setting it calls nothing back. */
    get text() {
        return this.#control.draft;
    }
    set text(text) {
        this.set({ text });
    }
    /** Whether somebody types in it. */
    get editing() {
        return this.#control.editing;
    }
    /** Whether it can be typed in. */
    get enabled() {
        return this.#look.enabled !== false;
    }
    set enabled(enabled) {
        this.set({ enabled });
    }
    /** Changes words, look, what can be typed, or its place; what is left out stays. */
    set(changes) {
        this.#look = this.lookOf(this.#look, changes);
        const { text: _, onLink: _link, ...look } = lookOf(changes);
        this.#words.set(look);
        this.place(changes);
        if (changes.text !== undefined)
            this.#control.setValue(changes.text);
        if ('prompt' in changes || TYPING.some(key => key in changes))
            this.again();
        this.paint();
    }
    /** Opens it as a tap does. A phone shows its keyboard only when this comes from a touch. */
    edit() {
        this.#control.edit();
    }
    /** Ends typing and keeps the words. */
    commit() {
        this.#control.commit();
    }
}
/** A box to type in, with a frame. */
export class SkinInput extends SkinBox {
    /** Called when somebody begins to type. */
    onFocus;
    /** Called with what stands in it whenever a character is typed or taken away. */
    onInput;
    /** Called when typing has ended: by Enter, by a press elsewhere, or by the keyboard being put away. */
    onBlur;
    /** The parts that its skin gave, by their names. */
    parts = {};
    ui;
    #shown = '';
    constructor(ui, options) {
        super(ui, options, false);
        this.ui = ui;
        this.onFocus = options.onFocus;
        this.onInput = options.onInput;
        this.onBlur = options.onBlur;
        this.parts = ui.dress(this, options.skin ?? ui.skins.input);
        const { text } = this.parts;
        if (text !== undefined) {
            text.connect(this);
            text.onFocus = () => this.onFocus?.();
            text.onInput = value => this.onInput?.(value);
            text.onBlur = value => this.onBlur?.(value);
            text.onLook = () => this.paint();
        }
        this.onSize(({ width, height }) => void (this.hitArea = { x: 0, y: 0, width, height }));
        this.hitArea = { x: 0, y: 0, width: this.area.width, height: this.area.height };
        this.write(options);
        this.paint();
        this.begin(options);
    }
    /** Hands on what is said of the words. */
    write(look) {
        const given = [...TYPING, 'text', 'color'].filter(key => look[key] !== undefined);
        if (look.prompt !== undefined)
            this.parts.prompt?.set({ text: look.prompt });
        if (given.length > 0)
            this.parts.text?.set(merge({}, look, given));
    }
    paint() {
        const { state, prompts } = this, key = `${state} ${prompts}`;
        // A look that changes the words is not asked for again by them.
        if (key === this.#shown)
            return;
        this.#shown = key;
        this.ui.call(() => this.parts.show?.(state, prompts));
    }
    /** What stands in it. Setting it calls nothing back. */
    get text() {
        return this.parts.text?.text ?? '';
    }
    set text(text) {
        this.set({ text });
    }
    /** Whether somebody types in it. */
    get editing() {
        return this.parts.text?.editing ?? false;
    }
    /** Whether it can be typed in. */
    get enabled() {
        return this.parts.text?.enabled ?? true;
    }
    set enabled(enabled) {
        this.set({ enabled });
    }
    /** The state that its skin shows. */
    get state() {
        return this.enabled ? 'normal' : 'disabled';
    }
    /** Whether its prompt is seen: there is one, nothing stands in the box, and nobody types. */
    get prompts() {
        const { text, prompt } = this.parts;
        return text !== undefined && text.text === '' && !text.editing && (prompt?.text ?? '') !== '';
    }
    /** Changes its words, what can be typed, or its place; what is left out stays. */
    set(changes) {
        super.set(changes);
        this.write(changes);
        this.paint();
    }
    /** Opens it as a tap does. A phone shows its keyboard only when this comes from a touch. */
    edit() {
        this.parts.text?.edit();
    }
    /** Ends typing and keeps the words. */
    commit() {
        this.parts.text?.commit();
    }
}
