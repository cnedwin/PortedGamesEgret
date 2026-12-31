import { SkinBox } from './box.js';
import { run } from './moves.js';
import { merge } from './part.js';
import { keep, takesTaps } from './touch.js';
/** The value of a step that is nearest to one. The last step is shorter where the range does not divide into steps. */
function near(value, min, max, step = max - min > 1 ? 1 : 0) {
    const inside = Math.min(max, Math.max(min, value));
    if (step <= 0)
        return inside;
    const low = Math.floor((inside - min) / step + 1e-9) * step, high = Math.min(max - min, low + step), digits = Math.max(...[step, min, max].map(one => (String(one).split('.')[1] ?? '').length));
    return Number((min + (inside - min - low >= (high - low) / 2 ? high : low)).toFixed(digits));
}
const BAR = ['min', 'max', 'value', 'step', 'from', 'seconds', 'words'];
/** Shows how much there is of something. */
export class SkinBar extends SkinBox {
    /** The parts that its skin gave, by their names. */
    parts = {};
    ui;
    #look = {};
    #value = 0;
    #shown = 0;
    #run;
    constructor(ui, options) {
        super(ui, options, false);
        this.ui = ui;
        this.#look = merge(this.#look, options, BAR);
        this.#value = this.#shown = this.near(options.value ?? this.min);
        this.parts = ui.dress(this, options.skin ?? ui.skins.bar);
        this.parts.fill?.onSize(() => this.draw());
        this.draw();
        this.begin(options);
    }
    near(value) {
        return near(value, this.min, this.max, this.#look.step);
    }
    /** The least it can be. */
    get min() {
        return this.#look.min ?? 0;
    }
    /** The most it can be. */
    get max() {
        return this.#look.max ?? 100;
    }
    /** What it is. It runs to another value from what it shows. */
    get value() {
        return this.#value;
    }
    set value(value) {
        this.set({ value });
    }
    /** What it shows while it runs to its value. */
    get shown() {
        return this.#shown;
    }
    /** What it says of its value, if it was told. */
    get words() {
        return this.#look.words;
    }
    /** Changes its value, how it shows it, or its place; what is left out stays. */
    set(changes) {
        super.set(changes);
        this.#look = merge(this.#look, changes, BAR);
        const value = this.near(changes.value ?? this.#value), { min, max } = this, { seconds = 0.5 } = this.#look;
        this.#shown = this.near(this.#shown);
        if (value !== this.#value || this.#run === undefined) {
            this.#run?.stop();
            this.#run = undefined;
            this.#value = value;
            const from = this.#shown, time = max > min ? (seconds * Math.abs(value - from)) / (max - min) : 0;
            if (time > 0 && this.isShown)
                this.#run = run(this, time, 'sineInOut', share => {
                    this.#shown = this.near(from + (value - from) * share);
                    this.draw();
                }, () => void (this.#run = undefined));
            else
                this.#shown = value;
        }
        this.draw();
    }
    draw() {
        const { fill, label } = this.parts, { from = 'left', words = (value, max) => `${value} / ${max}` } = this.#look;
        if (fill !== undefined) {
            const { width, height } = fill.area, share = this.max > 0 ? Math.max(0, this.#shown / this.max) : 0, wide = Math.round(share * width), high = Math.round(share * height);
            fill.clipRect =
                from === 'left'
                    ? { x: 0, y: 0, width: wide, height }
                    : from === 'right'
                        ? { x: width - wide, y: 0, width: wide, height }
                        : from === 'top'
                            ? { x: 0, y: 0, width, height: high }
                            : { x: 0, y: height - high, width, height: high };
        }
        if (label === undefined)
            return;
        const text = this.ui.call(words, this.#shown, this.max);
        if (text !== undefined)
            label.set({ text });
    }
}
const SLIDER = ['min', 'max', 'value', 'step', 'enabled', 'seconds'];
/** Sets a number with a thumb that is dragged. */
export class SkinSlider extends SkinBox {
    /** Called when a finger takes the thumb, or presses the track. */
    onStart;
    /** Called with each value while the thumb is dragged, and once it has slid to where the track was pressed. */
    onChange;
    /** Called when the finger is lifted, or the thumb has slid to where the track was pressed. */
    onEnd;
    /** The parts that its skin gave, by their names. */
    parts = {};
    /** Whether it stands. Its value then grows upwards. */
    vertical;
    ui;
    #look = {};
    #value = 0;
    /** Where the thumb is shown, from 0 to 1. */
    #share = 0;
    #finger;
    #run;
    constructor(ui, options) {
        super(ui, options, false);
        this.ui = ui;
        this.vertical = options.vertical === true;
        this.onStart = options.onStart;
        this.onChange = options.onChange;
        this.onEnd = options.onEnd;
        this.#look = merge(this.#look, options, SLIDER);
        this.#value = this.near(options.value ?? this.min);
        this.#share = this.shareOf(this.#value);
        this.parts = ui.dress(this, options.skin ?? ui.skins.slider);
        this.parts.track?.onSize(() => this.draw());
        this.parts.thumb?.onSize(() => this.draw());
        this.onSize(() => this.draw());
        this.listen();
        this.draw();
        this.begin(options);
    }
    near(value) {
        return near(value, this.min, this.max, this.#look.step);
    }
    shareOf(value) {
        return this.max > this.min ? (value - this.min) / (this.max - this.min) : 0;
    }
    /** The least it can be. */
    get min() {
        return this.#look.min ?? 0;
    }
    /** The most it can be. */
    get max() {
        return this.#look.max ?? 10;
    }
    /** What it is. Setting it calls nothing back. */
    get value() {
        return this.#value;
    }
    set value(value) {
        this.set({ value });
    }
    /** Whether it can be dragged. */
    get enabled() {
        return this.#look.enabled !== false;
    }
    set enabled(enabled) {
        this.set({ enabled });
    }
    /** Whether a finger drags the thumb. */
    get dragging() {
        return this.#finger !== undefined;
    }
    /** Changes its numbers, whether it can be dragged, or its place; what is left out stays. */
    set(changes) {
        super.set(changes);
        this.#look = merge(this.#look, changes, SLIDER);
        this.#run?.stop();
        this.#run = undefined;
        this.#value = this.near(changes.value ?? this.#value);
        this.#share = this.shareOf(this.#value);
        this.draw();
    }
    /** Where the thumb begins and how far it goes, along the slider. */
    rail() {
        const { track, thumb } = this.parts, key = this.vertical ? 'height' : 'width', size = thumb?.area[key] ?? 0;
        return track === undefined
            ? { start: 0, way: Math.max(0, this.area[key] - size), size }
            : { start: this.vertical ? track.y : track.x, way: Math.max(0, track.area[key] - size), size };
    }
    listen() {
        const input = this.ui.game.browser.pointer, along = (at) => this.globalToLocal(at.globalX, at.globalY)[this.vertical ? 'y' : 'x'], on = (part, at) => {
            const { x, y } = part.globalToLocal(at.globalX, at.globalY);
            return x >= 0 && y >= 0 && x < part.area.width && y < part.area.height;
        }, 
        // The value whose thumb begins at a place.
        valueAt = (at) => {
            const { start, way } = this.rail(), share = way > 0 ? Math.min(1, Math.max(0, (at - start) / way)) : 0;
            return this.near(this.min + (this.vertical ? 1 - share : share) * (this.max - this.min));
        };
        let beside = 0;
        this.touchChildren = false;
        this.touchEnabled = true;
        takesTaps(this);
        this.on(input.events.begin, ({ payload }) => {
            const { track, thumb } = this.parts;
            if (!this.enabled || thumb === undefined || this.#finger !== undefined)
                return;
            const onThumb = on(thumb, payload);
            if (!onThumb && (track === undefined || !on(track, payload)))
                return;
            // An area that scrolls leaves it this touch.
            keep(payload.session);
            this.arrive();
            const at = along(payload);
            if (onThumb) {
                beside = at - (this.vertical ? thumb.y : thumb.x);
                this.#finger = payload.session;
                input.capture(payload.session, this);
                this.ui.call(this.onStart);
            }
            else
                this.slide(valueAt(at - this.rail().size / 2));
        });
        this.on(input.events.move, ({ payload }) => {
            if (this.#finger === payload.session)
                this.tell(valueAt(along(payload) - beside));
        });
        this.own(input.observe(({ kind, contact }) => {
            if ((kind !== 'end' && kind !== 'cancel') || this.#finger !== contact.session)
                return;
            this.#finger = undefined;
            this.ui.call(this.onEnd, this.#value);
        }));
    }
    /** Takes a value that a finger gave. */
    tell(value) {
        if (value === this.#value)
            return;
        this.#value = value;
        this.#share = this.shareOf(value);
        this.draw();
        this.ui.call(this.onChange, value);
    }
    /** Moves the thumb to a value, which the slider has once the thumb is there. */
    slide(value) {
        if (value === this.#value)
            return;
        const { seconds = 0.3 } = this.#look, from = this.#share, to = this.shareOf(value), time = seconds * Math.abs(to - from);
        this.ui.call(this.onStart);
        if (time <= 0) {
            this.tell(value);
            return this.ui.call(this.onEnd, value);
        }
        this.#run = run(this, time, 'sineInOut', share => {
            this.#share = from + (to - from) * share;
            this.draw();
        }, () => this.arrive());
    }
    /** The thumb has slid to its value, or is stopped on the way: the slider has the value where it is. */
    arrive() {
        if (this.#run === undefined)
            return;
        this.#run.stop();
        this.#run = undefined;
        this.tell(this.near(this.min + this.#share * (this.max - this.min)));
        this.#share = this.shareOf(this.#value);
        this.draw();
        this.ui.call(this.onEnd, this.#value);
    }
    draw() {
        const { thumb, fill } = this.parts, { width, height } = this.area;
        if (thumb === undefined)
            return;
        const { start, way, size } = this.rail();
        if (this.vertical) {
            const at = Math.round((1 - this.#share) * way);
            thumb.place({ y: start + at });
            fill?.place({ y: start + at + size, height: Math.round(this.#share * way) });
            this.hitArea = {
                x: Math.min(0, thumb.x),
                y: Math.min(0, start),
                width: Math.max(width, thumb.area.width),
                height: Math.max(height, way + size)
            };
        }
        else {
            const at = Math.round(this.#share * way);
            thumb.place({ x: start + at });
            fill?.place({ x: start, width: at });
            this.hitArea = {
                x: Math.min(0, start),
                y: Math.min(0, thumb.y),
                width: Math.max(width, way + size),
                height: Math.max(height, thumb.area.height)
            };
        }
    }
}
