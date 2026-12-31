import { hitTestStage } from '../internal/stageQueries.js';
import { SkinBox, windowBox } from './box.js';
import { SkinButton, SkinGroup, SkinRadio, SkinToggle } from './button.js';
import { SkinDigits } from './digits.js';
import { SkinLabel } from './label.js';
import { Time } from './moves.js';
import { SkinPart, said } from './part.js';
import { SkinPicture } from './picture.js';
import { Pictures } from './pictures.js';
import { SkinField, SkinInput } from './input.js';
import { SkinList } from './list.js';
import { SkinPages, SkinTabs, SkinMotion } from './pages.js';
import { SkinPopups, SkinToasts } from './popup.js';
import { SkinBar, SkinSlider } from './range.js';
import { SkinScroll, SkinScrollBar } from './scroll.js';
import { SkinShape } from './shape.js';
import { takesTaps, tappedAt, whenTaken } from './touch.js';
const BLUE = 0x3568d4, DEEP = 0x244a9c, NIGHT = 0x223050, GREY = 0x9aa3b5, WHITE = 0xffffff;
/** Skins drawn from shapes and words, so that an interface is there before its pictures are. */
const PLAIN = {
    button(ui, root) {
        root.natural({ minWidth: 160, minHeight: 64 });
        const shape = ui.shape({ in: root, width: '100%', height: '100%', color: BLUE, radius: 14 }), 
        // A row of its own, so that what a game puts in the button, as a badge, stands where it says.
        row = ui.box({
            in: root,
            left: 16,
            right: 16,
            centerY: 0,
            layout: 'row',
            padding: [12, 0, 12, 0],
            align: 'center',
            justify: 'center',
            gap: 10
        }), icon = ui.picture({ in: row, collapse: 'empty', width: 36, height: 36 }), 
        // The words have the room that the icon leaves, and break where it ends.
        label = ui.label({ in: row, collapse: 'empty', width: '100%', align: 'center', wordWrap: true, size: 28 });
        return {
            icon,
            label,
            show(state) {
                shape.set({ color: state === 'disabled' ? 0x5c667c : state === 'down' ? DEEP : BLUE });
                for (const part of [icon, label])
                    part.alpha = state === 'disabled' ? 0.6 : 1;
            }
        };
    },
    toggle(ui, root) {
        root.natural({ minHeight: 48 });
        root.arrange({ layout: 'row', align: 'center', gap: 14 });
        const box = ui.box({ in: root, width: 72, height: 40 }), track = ui.shape({ in: box, width: 72, height: 40, radius: 20 }), knob = ui.shape({ in: box, x: 4, y: 4, width: 32, height: 32, radius: 16 }), label = ui.label({ in: root, collapse: 'empty', width: '100%', wordWrap: true, size: 26 });
        return {
            label,
            show(state, on = false) {
                track.set({ color: on ? BLUE : NIGHT, opacity: state === 'disabled' ? 0.5 : 1 });
                knob.set({ x: on ? 36 : 4, color: state === 'up' ? WHITE : GREY });
            }
        };
    },
    radio(ui, root) {
        root.natural({ minHeight: 48 });
        root.arrange({ layout: 'row', align: 'center', gap: 14 });
        const box = ui.box({ in: root, width: 40, height: 40 }), ring = ui.shape({ in: box, width: 40, height: 40, color: NIGHT, radius: 20, stroke: 3 }), dot = ui.shape({ in: box, x: 10, y: 10, width: 20, height: 20, radius: 10 }), label = ui.label({ in: root, collapse: 'empty', width: '100%', wordWrap: true, size: 26 });
        return {
            label,
            show(state, on = false) {
                ring.set({ strokeColor: on && state !== 'disabled' ? BLUE : GREY });
                dot.set({ visible: on, color: state === 'up' ? WHITE : GREY });
            }
        };
    },
    bar(ui, root) {
        root.natural({ minWidth: 200, minHeight: 20 });
        ui.shape({ in: root, width: '100%', height: '100%', color: NIGHT, radius: 10 });
        const fill = ui.shape({ in: root, width: '100%', height: '100%', color: 0x4fb06a, radius: 10 });
        // It is thin, and says something only where a game asks for it.
        return root.words === undefined
            ? { fill }
            : { fill, label: ui.label({ in: root, centerX: 0, centerY: 0, size: 16 }) };
    },
    slider(ui, root) {
        const stands = root.vertical, line = stands ? { width: 12, centerX: 0 } : { height: 12, centerY: 0 };
        root.natural(stands ? { minWidth: 40, minHeight: 200 } : { minWidth: 200, minHeight: 40 });
        const track = ui.shape({
            in: root,
            ...line,
            ...(stands ? { height: '100%' } : { width: '100%' }),
            color: NIGHT,
            radius: 6
        }), fill = ui.shape({ in: root, ...line, color: BLUE, radius: 6 }), thumb = ui.shape({ in: root, ...line, width: 40, height: 40, color: WHITE, radius: 20 });
        return { track, fill, thumb };
    },
    scrollBar(ui, root) {
        const stands = root.vertical;
        root.natural(stands ? { minWidth: 8, minHeight: 40 } : { minWidth: 40, minHeight: 8 });
        return {
            thumb: ui.shape({
                in: root,
                width: stands ? 6 : 60,
                height: stands ? 60 : 6,
                color: WHITE,
                opacity: 0.5,
                radius: 3
            })
        };
    },
    row(ui, root) {
        root.natural({ minWidth: 200, minHeight: 60 });
        const shape = ui.shape({ in: root, width: '100%', height: '100%', color: NIGHT }), label = ui.label({
            in: root,
            left: 16,
            right: 16,
            top: 12,
            bottom: 12,
            verticalAlign: 'middle',
            wordWrap: true,
            size: 24
        });
        return {
            update: item => void label.set({ text: String(item) }),
            show: (state, selected) => void shape.set({ color: selected === true ? BLUE : state === 'down' ? 0x2c4070 : NIGHT })
        };
    },
    tab(ui, root) {
        root.natural({ minWidth: 120, minHeight: 60 });
        const shape = ui.shape({ in: root, width: '100%', height: '100%', color: NIGHT }), line = ui.shape({ in: root, left: 0, right: 0, bottom: 0, height: 4, color: WHITE }), label = ui.label({
            in: root,
            left: 16,
            right: 16,
            top: 12,
            bottom: 12,
            align: 'center',
            verticalAlign: 'middle',
            wordWrap: true,
            size: 24
        });
        return {
            update: item => void label.set({ text: String(item) }),
            show(state, selected = false) {
                shape.set({ color: selected ? BLUE : state === 'down' ? 0x2c4070 : NIGHT });
                line.set({ visible: selected });
            }
        };
    },
    input(ui, root) {
        root.natural({ minWidth: 240, minHeight: 56 });
        ui.shape({ in: root, width: '100%', height: '100%', color: WHITE, stroke: 2, strokeColor: GREY, radius: 8 });
        const text = ui.field({
            in: root,
            left: 14,
            right: 14,
            top: 0,
            bottom: 0,
            size: 24,
            color: 0x222222,
            verticalAlign: 'middle'
        }), prompt = ui.label({ in: root, left: 14, right: 14, centerY: 0, size: 24, color: GREY, maxLines: 1 });
        return { text, prompt, show: (_, prompts) => void prompt.set({ visible: prompts === true }) };
    },
    toast(ui, root) {
        root.arrange({ layout: 'row', padding: [14, 28, 14, 28] });
        ui.shape({ in: root, loose: true, width: '100%', height: '100%', color: 0x101522, opacity: 0.85, radius: 12 });
        return {
            label: ui.label({ in: root, maxWidth: ui.game.screen.width * 0.7, align: 'center', wordWrap: true, size: 26 })
        };
    }
};
/** Makes the parts of an interface: `ui.button({ in: ui.screen(), text: 'Start' })`. */
export class SkinUi {
    /** The game that the interface belongs to. */
    game;
    /** What everything goes by that moves in it: it goes on while the game is paused. */
    time;
    /** The language of its words. */
    locale;
    /** Measures its words where there is no canvas to do so. */
    measureText;
    /** What never begins a line of them. */
    neverFirst;
    /** Into what words are typed, where the game gave something for it. */
    textInput;
    /** Its pictures and bitmap fonts, by name. */
    pictures;
    /** What controls wear that are given no skin of their own. */
    skins;
    /** Played with every tap on a button. */
    sound;
    /** Told what could not be loaded, and what a callback or a skin threw. */
    onError;
    /** Told of every part that a skin makes, and of the box it dresses, while two versions of it are compared. */
    trace;
    /** What is told when a unit takes other pixels: the canvas has its size from the first frame on. */
    sharp = new Set();
    #slices;
    #groups = new Map();
    #onView;
    constructor(game, options = {}) {
        this.game = game;
        this.time = new Time(game, error => this.onError(error));
        this.locale = options.locale ?? (globalThis.navigator?.language || 'en');
        this.measureText = options.measureText;
        this.neverFirst = options.neverFirst;
        this.textInput = options.textInput;
        this.sound = options.sound;
        this.#onView = options.onView;
        this.onError = options.onError ?? (error => console.error(error));
        this.skins = { ...PLAIN, ...said(options.skins ?? {}) };
        this.#slices = options.slices ?? {};
        let { density } = this;
        game.engine.clock.onTick(game.scope, () => {
            if (density !== (density = this.density))
                for (const told of this.sharp)
                    told();
            return undefined;
        });
        this.pictures = new Pictures(game.browser, game.engine, options.picture ?? (name => name), options.fonts);
    }
    /**
     * Loads pictures and bitmap fonts by name, so that they are there when they are shown; one that is not loaded comes
     * later. `onProgress` is told how much is there, from 0 to 1, for a loading bar. Load small pictures in one call: they
     * share pages, and are drawn faster.
     */
    async load(names, fonts = [], onProgress) {
        const list = (given) => typeof given === 'string' ? [given] : [...new Set(given)], pictures = list(names), faces = list(fonts), 
        // The last step is to put them on their pages.
        steps = pictures.length + faces.length + 1;
        let done = 0;
        const came = () => this.call(onProgress, ++done / steps);
        await Promise.all([this.pictures.load(pictures, came), this.pictures.loadFonts(faces, came)]);
        came();
    }
    /** How many pixels of the canvas a unit takes. */
    get density() {
        const { canvas, browser } = this.game;
        return canvas.width / browser.frame.width;
    }
    /** The borders of a picture that keep their size. */
    sliceOf(name) {
        return this.#slices[name];
    }
    /** Calls something back, and hands on what it answers; what it throws is told, and stops nothing here. */
    call(callback, ...args) {
        try {
            return callback?.(...args);
        }
        catch (error) {
            this.onError(error);
            return undefined;
        }
    }
    /**
     * Makes what a skin describes and gives back its parts by name, with the box around them as `root`. The box is as large
     * as the window unless `in` says what holds it.
     */
    view(skin, options = {}) {
        const root = options.in === undefined ? this.screen(options) : new SkinBox(this, options);
        const parts = this.dress(root, skin);
        this.call(this.#onView, root, Object.fromEntries(Object.entries(parts).filter(([, part]) => part instanceof SkinPart)));
        return Object.assign(parts, { root });
    }
    /** Puts a skin in a box, places everything in it once, and gives the parts that the skin returns their names. */
    dress(root, skin) {
        const parts = root.together(() => skin(this, root) ?? {});
        for (const [name, part] of Object.entries(parts))
            if (part instanceof SkinPart && part !== root && part.name === '')
                part.name = name;
        return parts;
    }
    /**
     * Calls `run` when a finger comes down on a thing and is lifted from it, however far it went in between: any part, and any
     * other display object, takes taps as a button does. `game.onTap` gives up after 12 units, a millimetre or two of a phone.
     * One that slides from a button in it, or from another thing with taps of its own, to what is beside that taps neither.
     * Of a thing in another the inner one is told first, and `event.stopPropagation()` keeps the tap from the outer one. It
     * is the finger's `end` event that is stopped then: an outer thing that listens for `end` itself does not hear it either.
     * Gives back a function that ends it.
     */
    onTap(node, run) {
        const { pointer, stage } = this.game.browser, { begin, end } = pointer.events, holds = (at) => at !== undefined && (at === node || holds(at.parent)), 
        // What each finger came down on: the thing itself, or one in it that takes taps too.
        down = new WeakMap(), stops = [
            takesTaps(node),
            node.on(begin, ({ target, payload: { session } }) => {
                down.set(session, tappedAt(target));
                whenTaken(session, () => void down.delete(session));
            }),
            node.on(end, event => {
                const { session, globalX, globalY } = event.payload;
                if (!down.has(session))
                    return;
                const from = down.get(session), at = hitTestStage(stage, globalX, globalY);
                down.delete(session);
                if (holds(at) && tappedAt(at) === from)
                    this.call(run, event);
            })
        ];
        // The engine knows it as a thing to tap then, and gives a sprite that only holds others their room to be tapped in.
        if (node instanceof SkinPart)
            node.solid = true;
        this.game.onTap(node, () => { });
        return () => {
            for (const stop of stops)
                stop();
        };
    }
    /** Which of the switches of a name is on. */
    group(name) {
        let group = this.#groups.get(name);
        if (group === undefined)
            this.#groups.set(name, (group = new SkinGroup()));
        return group;
    }
    /** A box as large as the window, and which stays so when the window changes. */
    screen(options = {}) {
        return windowBox(this, options.layer ?? this.game.ui, options);
    }
    /** A box that holds parts and places them: freely, or in a row, a column or a grid. */
    box(options) {
        return new SkinBox(this, options);
    }
    /** A picture by its name, stretched to its size unless `fill` says otherwise. */
    picture(options) {
        return new SkinPicture(this, options);
    }
    /** Words. */
    label(options) {
        return new SkinLabel(this, options);
    }
    /** A rectangle in a colour, its corners round if it has a `radius`. */
    shape(options) {
        return new SkinShape(this, options);
    }
    /** Words in a bitmap font. */
    digits(options) {
        return new SkinDigits(this, options);
    }
    /** A button. */
    button(options) {
        return new SkinButton(this, options);
    }
    /** A switch, or a box to tick: each tap turns it on or off. */
    toggle(options) {
        return new SkinToggle(this, options);
    }
    /** One of several of which one is on: those with the same `group`. */
    radio(options) {
        return new SkinRadio(this, options);
    }
    /** A bar that shows how much there is. */
    bar(options) {
        return new SkinBar(this, options);
    }
    /** A slider: a thumb that is dragged along a track. */
    slider(options) {
        return new SkinSlider(this, options);
    }
    /** An area whose content is scrolled. */
    scroll(options) {
        return new SkinScroll(this, options);
    }
    /** A bar that shows where the content of a scroll area is. The skin of the area gives it as `barX` or `barY`. */
    scrollBar(options) {
        return new SkinScrollBar(this, options);
    }
    /** Rows for the items of a list. Put it in a scroll area to scroll it. */
    list(options) {
        return new SkinList(this, options);
    }
    /** Tabs of which one is selected, and which turn `pages` if they are given. */
    tabs(options) {
        return new SkinTabs(this, options);
    }
    /** Pages of which one is seen: each part put in it is one. */
    pages(options) {
        return new SkinPages(this, options);
    }
    /** Words that are typed, without a frame: what the skin of an input gives as `text`. */
    field(options) {
        return new SkinField(this, options);
    }
    /** A box to type in. */
    input(options) {
        return new SkinInput(this, options);
    }
    /** Parts that move together, each along its own steps. */
    motion(tracks) {
        return new SkinMotion(this, tracks);
    }
    /** The place for windows, above what is there now. */
    popups(style = {}) {
        return new SkinPopups(this, style);
    }
    /** The place for short notes: `ui.toasts().show('Saved')`. */
    toasts(options = {}) {
        return new SkinToasts(this, options);
    }
}
/** The interface of a game. One is enough for all of its screens. */
export function createSkinUi(game, options = {}) {
    return new SkinUi(game, options);
}
