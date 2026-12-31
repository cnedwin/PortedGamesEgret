// SPDX-License-Identifier: Apache-2.0
// Windows over the game, one above another, each on a shade that takes the touches meant for what is under it; and toasts.
import { Sprite } from '@egret/engine';
import { hitTestStage } from '../internal/stageQueries.js';
import { SkinBox, layoutOf, windowBox } from './box.js';
import { run, wait } from './moves.js';
import { lengthIn, placeOf, said } from './part.js';
/** What nobody said otherwise. */
const USUAL = {
    ...{ shade: 0, dim: 0.6, shadeIn: 0.18, shadeOut: 0.14, tapOutside: true },
    enter: { scale: 0.72, alpha: 0, seconds: 0.26, ease: 'backOut' },
    leave: { scale: 0.8, alpha: 0, seconds: 0.14, ease: 'quadIn' }
};
/** A window: put parts in its `body`. */
export class SkinPopup {
    /** The window itself: a box that is as large as what is put in it, unless its options say how large. */
    body;
    /** Resolves when it is gone, with what `close` was given. */
    closed;
    #ui;
    #options;
    #screen;
    #shade;
    #mover;
    #stack;
    #moves = [];
    #closing = false;
    #resolve;
    /** How far it is from its place while it moves. */
    #off = { x: 0, y: 0 };
    constructor(ui, layer, stack, options) {
        const { game } = ui, input = game.browser.pointer;
        this.#ui = ui;
        this.#stack = stack;
        this.#options = { ...USUAL, ...said(options) };
        this.closed = new Promise(resolve => void (this.#resolve = resolve));
        const { shade: color, dim, shadeIn, enter } = this.#options;
        this.#screen = windowBox(ui, layer);
        const shade = (this.#shade = new Sprite()), cover = () => {
            const { width, height } = this.#screen.area;
            shade.hitArea = { x: 0, y: 0, width, height };
            shade.graphics.clear().beginFill(color).drawRect(0, 0, width, height).endFill();
        };
        this.#screen.addChild(shade);
        cover();
        this.#screen.onSize(cover);
        shade.touchEnabled = true;
        shade.alpha = 0;
        shade.on(input.events.end, ({ payload }) => {
            if (this.#options.tapOutside && hitTestStage(game.browser.stage, payload.globalX, payload.globalY) === shade)
                this.close();
        });
        // Moves alone, so that the place, and what the game does with the window itself, are left as they are.
        const place = placeOf(options), { minWidth, minHeight, maxWidth, maxHeight } = place, given = (...sides) => sides.some(side => place[side] !== undefined), frame = new SkinBox(ui, {
            ...(!given('x', 'left', 'right') && { centerX: 0 }),
            ...(!given('y', 'top', 'bottom') && { centerY: 0 }),
            ...place,
            in: this.#screen
        }), mover = (this.#mover = new SkinBox(ui, { in: frame, loose: true })), fit = ({ width, height }) => mover.place({ width, height, anchor: [width / 2, height / 2], x: width / 2, y: height / 2 });
        fit(frame.area);
        frame.onSize(fit);
        // The window is as large as its body, or the body as large as the window where its place decides that.
        this.body = new SkinBox(ui, {
            ...{ in: mover, solid: true, minWidth, minHeight, maxWidth, maxHeight, ...layoutOf(options) },
            ...((given('width') || (given('left') && given('right'))) && { width: '100%' }),
            ...((given('height') || (given('top') && given('bottom'))) && { height: '100%' })
        });
        this.body.onSize(({ width, height }) => frame.natural({ width, height }));
        const { scale = 1, alpha = 1, x = 0, y = 0, seconds, ease } = enter, { width, height } = mover.area;
        this.#off = { x, y };
        mover.place({ scale, alpha, x: width / 2 + x, y: height / 2 + y });
        this.#moves = [
            run(mover, shadeIn, 'linear', share => void (shade.alpha = dim * share)),
            this.move({ seconds, ease }, () => ui.call(options.onOpened))
        ];
        stack.push(this);
    }
    /** Runs from where the window is to another pose. */
    move({ scale = 1, alpha = 1, x = 0, y = 0, seconds, ease = 'linear' }, done) {
        const mover = this.#mover, from = { ...this.#off, scale: mover.scaleX, alpha: mover.alpha }, show = (share) => {
            const at = (start, end) => start + (end - start) * share, { width, height } = mover.area, size = at(from.scale, scale);
            this.#off = { x: at(from.x, x), y: at(from.y, y) };
            mover.scaleX = mover.scaleY = size;
            mover.alpha = Math.min(1, Math.max(0, at(from.alpha, alpha)));
            mover.moveTo(this.#off.x + (width - width * size) / 2, this.#off.y + (height - height * size) / 2);
        };
        return run(mover, seconds, ease, show, done);
    }
    /** True from `close` on. The window takes no more touches then. */
    get closing() {
        return this.#closing;
    }
    /** Closes the window, also while it still opens, and gives back a result. */
    close(result) {
        if (this.#closing)
            return;
        this.#closing = true;
        const { shadeOut, leave, onClosed } = this.#options, shade = this.#shade, dark = shade.alpha;
        this.#stack.splice(this.#stack.indexOf(this), 1);
        for (const move of this.#moves)
            move.stop();
        this.#mover.touchChildren = false;
        let left = 2;
        const gone = () => {
            if (--left === 0)
                this.#screen.dispose();
        };
        this.#moves = [
            run(this.#screen, shadeOut, 'linear', share => void (shade.alpha = dark * (1 - share)), gone),
            this.move(leave, () => {
                this.#ui.call(onClosed, result);
                this.#resolve(result);
                gone();
            })
        ];
    }
    /** What the back key does: closes it, if `back` lets it. */
    back() {
        if (this.#options.back ?? this.#options.tapOutside)
            this.close();
    }
}
/** The windows of a screen. Make them after the screen: later lies above. */
export class SkinPopups {
    /** What holds the windows: hide it to hide them all. */
    view;
    /** The open windows, the one on top last. */
    stack = [];
    #ui;
    #style;
    constructor(ui, style = {}) {
        this.#ui = ui;
        this.#style = style;
        this.view = (style.layer ?? ui.game.ui).addChild(new Sprite());
    }
    /** Opens a window over those that are open. */
    open(options = {}) {
        return new SkinPopup(this.#ui, this.view, this.stack, { ...this.#style, ...said(options) });
    }
    /** For the back key: the window on top closes, unless it only closes by its own buttons. False if none was open. */
    back() {
        const top = this.stack.at(-1);
        top?.back();
        return top !== undefined;
    }
    /** Closes every open window. */
    closeAll() {
        for (const popup of [...this.stack])
            popup.close();
    }
}
/** Short notes that come up over everything, take no touch and go by themselves. */
export class SkinToasts {
    #ui;
    #screen;
    #skin;
    #options;
    #live = [];
    constructor(ui, { skin = ui.skins.toast, layer = ui.game.ui, top = '33%', step = 76, most = 3, seconds = 1.7 } = {}) {
        this.#ui = ui;
        this.#skin = skin;
        this.#options = { top, step, most, seconds };
        this.#screen = windowBox(ui, layer);
        this.#screen.touchChildren = false;
    }
    /** Shows a text for a while. */
    show(text) {
        const { step, most, seconds } = this.#options;
        let top = Math.round(lengthIn(this.#options.top, this.#screen.area.height));
        const box = new SkinBox(this.#ui, { in: this.#screen, centerX: 0, top, alpha: 0 }), toast = { box, end: wait(box, seconds, () => this.drop(toast)), move: undefined };
        this.#ui.dress(box, this.#skin).label?.set({ text });
        this.#live.push(toast);
        if (this.#live.length > most)
            this.drop(this.#live[0]);
        for (const each of [...this.#live].reverse()) {
            if (each !== toast)
                top -= Math.max(step, each.box.height);
            each.move?.stop();
            each.move = this.slide(each.box, top, 1, 0.16, 'sineOut');
        }
    }
    slide(box, to, alpha, seconds, easing, done) {
        const top = box.spot.top, seen = box.alpha;
        return run(box, seconds, easing, share => {
            box.alpha = seen + (alpha - seen) * share;
            box.place({ top: top + (to - top) * share });
        }, done);
    }
    drop(toast) {
        const index = this.#live.indexOf(toast), { box, end, move } = toast;
        if (index < 0)
            return;
        this.#live.splice(index, 1);
        end.stop();
        move?.stop();
        this.slide(box, box.spot.top - 30, 0, 0.2, 'linear', () => box.dispose());
    }
}
