// SPDX-License-Identifier: Apache-2.0
// Buttons and switches. How one looks is its skin: a function that puts parts in it and may tell its states apart.
import { createActionControl } from '@egret/engine/ui';
import { hitTestStage } from '../internal/stageQueries.js';
import { SkinBox } from './box.js';
import { wait } from './moves.js';
import { merge } from './part.js';
import { takesTaps, whenTaken } from './touch.js';
/** How far a finger may stray while it holds a button down for `onHold`. */
const STRAY = 12;
/** Something to tap. It is held down while a finger is on it, and tapped when the finger is lifted there. */
export class SkinButton extends SkinBox {
    /** Called when a finger that came down on it is lifted over it. */
    onTap;
    /** Called when a finger has rested on it for `holdSeconds`. Lifting it is then no tap. */
    onHold;
    /** Played with each tap instead of the sound of the interface; false for silence. */
    sound;
    /** The parts that its skin gave, by their names. */
    parts = {};
    ui;
    #look = {};
    #skin;
    #pressed = false;
    #shown = '';
    #control;
    constructor(ui, options) {
        super(ui, options, false);
        this.ui = ui;
        this.onTap = options.onTap;
        this.onHold = options.onHold;
        this.sound = options.sound;
        let held = false, isOver = false, from = { globalX: 0, globalY: 0 }, endHold = () => { };
        const input = ui.game.browser.pointer;
        this.touchChildren = false;
        takesTaps(this);
        this.onSize(({ width, height }) => void (this.hitArea = { x: 0, y: 0, width, height }));
        this.on(input.events.begin, ({ payload }) => {
            if (this.#pressed)
                return;
            from = payload;
            whenTaken(payload.session, () => this.letGo());
        });
        // Something else may lie over it by then, as a window that another finger has opened. Heard before the control hears it.
        this.on(input.events.end, ({ payload: { globalX, globalY } }) => {
            isOver = hitTestStage(ui.game.browser.stage, globalX, globalY) === this;
        });
        this.#control = createActionControl({
            input,
            target: this,
            activation: 'releaseInside',
            onPressChange: pressed => {
                this.#pressed = pressed;
                endHold();
                if (pressed)
                    held = false;
                if (pressed && this.onHold !== undefined) {
                    const waiting = wait(this, options.holdSeconds ?? 0.42, () => {
                        held = true;
                        ui.call(this.onHold);
                    });
                    endHold = () => waiting.stop();
                }
                this.paint();
            },
            onActivate: () => void (held || !isOver || this.tap())
        });
        this.on(input.events.move, ({ payload: at }) => {
            if (Math.hypot(at.globalX - from.globalX, at.globalY - from.globalY) > STRAY)
                endHold();
        });
        this.own(() => this.#control.dispose());
        this.skin = options.skin;
        this.set({ text: options.text, icon: options.icon, enabled: options.enabled ?? true });
        this.begin(options);
    }
    /** The words that its skin shows as `label`. */
    get text() {
        return this.#look.text;
    }
    set text(text) {
        this.set({ text });
    }
    /** The part of its skin that shows its words. */
    get label() {
        return this.parts.label;
    }
    /** The picture that its skin shows as `icon`, or its name. */
    get icon() {
        return this.#look.icon;
    }
    set icon(icon) {
        this.set({ icon });
    }
    /** Whether it takes taps. */
    get enabled() {
        return this.#look.enabled !== false;
    }
    set enabled(enabled) {
        this.set({ enabled });
    }
    /** Whether a finger holds it down. */
    get pressed() {
        return this.#pressed;
    }
    /** The state that its skin shows. */
    get state() {
        return !this.enabled ? 'disabled' : this.#pressed ? 'down' : 'up';
    }
    /** The skin it wears. Another one takes its place, and shows the same words and the same state. */
    get skin() {
        return this.#skin;
    }
    set skin(skin) {
        if (skin === this.#skin && this.numChildren > 0)
            return;
        this.#skin = skin;
        this.together(() => {
            this.clear();
            this.natural({}, true);
            this.parts = this.ui.dress(this, skin ?? this.bare);
            this.#shown = '';
            this.write();
            this.paint();
        });
    }
    /** Changes its words, its icon, whether it is enabled, or its place; what is left out stays. */
    set(changes) {
        this.#look = merge(this.#look, changes, ['text', 'icon', 'enabled']);
        super.set(changes);
        if ('text' in changes || 'icon' in changes)
            this.write();
        if (!('enabled' in changes))
            return;
        this.touchEnabled = this.enabled;
        this.#control.setEnabled(this.enabled);
        this.paint();
    }
    /** What was never said is left to the skin. */
    write() {
        const look = this.#look;
        if ('text' in look)
            this.parts.label?.set({ text: look.text });
        if ('icon' in look)
            this.parts.icon?.set({ picture: look.icon });
    }
    /** The finger that holds it down scrolls what it lies on: it comes up at once, and there is no tap. */
    letGo() {
        if (this.isDisposed)
            return;
        this.#control.setEnabled(false);
        this.#control.setEnabled(this.enabled);
    }
    /** What it wears without a skin of its own. */
    get bare() {
        return this.ui.skins.button;
    }
    /** Whether it is on, for a switch. */
    get lit() {
        return false;
    }
    paint() {
        const key = `${this.state} ${this.lit}`;
        if (key === this.#shown)
            return;
        this.#shown = key;
        this.ui.call(() => this.parts.show?.(this.state, this.lit));
    }
    /** Does what a tap does, for a key or a script. */
    tap() {
        if (!this.enabled)
            return;
        if (this.sound !== false)
            this.ui.call(this.sound ?? this.ui.sound);
        this.act();
        this.ui.call(this.onTap);
    }
    act() { }
}
/** A switch, or a box to tick. */
export class SkinToggle extends SkinButton {
    /** Called when a tap has turned it on or off, before `onTap`. */
    onChange;
    #on = false;
    constructor(ui, options) {
        super(ui, options);
        this.onChange = options.onChange;
        this.turn(options.on === true);
    }
    /** Whether it is on. Setting it calls nothing back. It is not called `on`, because that is how a sprite listens. */
    get isOn() {
        return this.#on;
    }
    set isOn(on) {
        this.turn(on);
    }
    /** Changes its words, its icon, whether it is on or enabled, or its place; what is left out stays. */
    set(changes) {
        super.set(changes);
        if (changes.on !== undefined)
            this.isOn = changes.on;
    }
    turn(on) {
        this.#on = on;
        this.paint();
    }
    get bare() {
        return this.ui.skins.toggle;
    }
    get lit() {
        // Asked while the button that it is made of is dressed, too.
        return #on in this && this.#on;
    }
    act() {
        this.isOn = !this.#on;
        this.ui.call(this.onChange, this.#on);
    }
}
/** One of several of which one is on. */
export class SkinRadio extends SkinToggle {
    /** What the group is worth while this one is on. */
    value;
    /** The group it belongs to: `radio.group.onChange` hears of every choice in it. */
    group;
    constructor(ui, options) {
        super(ui, options);
        this.value = options.value ?? options.text;
        this.group = ui.group(options.group);
        this.group.join(this, on => this.turn(on));
        this.own(() => this.group.leave(this));
        if (options.on === true)
            this.isOn = true;
    }
    get isOn() {
        return super.isOn;
    }
    /** Turning one on turns the others of its group off. */
    set isOn(on) {
        if (on)
            this.group.choose(this);
        else
            this.turn(false);
    }
    get bare() {
        return this.ui.skins.radio;
    }
    act() {
        if (this.isOn)
            return;
        super.act();
        this.ui.call(this.group.onChange, this.value);
    }
}
/** Several radio buttons of which one is on. */
export class SkinGroup {
    /** Called with the value of the one that a tap has turned on. */
    onChange;
    #members = new Map();
    /** Takes a radio button in, with what turns it on and off. One does this by itself. */
    join(member, turn) {
        this.#members.set(member, turn);
    }
    /** Lets a radio button go, as when it is disposed. */
    leave(member) {
        this.#members.delete(member);
    }
    /** Turns one on and the others off; without one, all of them off. Calls nothing back. */
    choose(chosen) {
        for (const [member, turn] of this.#members)
            turn(member === chosen);
    }
    /** Its radio buttons, in the order in which they were made. */
    get members() {
        return [...this.#members.keys()];
    }
    /**
     * The value of the one that is on. Setting it turns that one on and calls nothing back. Of several with the value it is
     * the one made last: a panel that is opened again stands beside the old one until that has left.
     */
    get value() {
        return this.members.find(member => member.isOn)?.value;
    }
    set value(value) {
        this.choose([...this.members].reverse().find(member => member.value === value));
    }
}
