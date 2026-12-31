import { SkinBox } from './box.js';
import { SkinList } from './list.js';
/** Holds pages, each a part in it, and shows one of them. */
export class SkinPages extends SkinBox {
    /** Called when another page is seen, whether a tab or the game turned to it. */
    onTurn;
    /** Told when pages come or go, and when another one is seen: tabs follow it. */
    watchers = new Set();
    ui;
    #selected;
    #seen;
    #known = [];
    constructor(ui, options) {
        super(ui, options, false);
        this.ui = ui;
        this.#selected = options.selected ?? 0;
        this.onTurn = options.onTurn;
        this.begin(options);
    }
    /** Its pages, in their order. */
    get pages() {
        return Array.from({ length: this.numChildren }, (_, i) => this.getChildAt(i));
    }
    /** The index of the page that is seen. Setting it turns to another one. */
    get selected() {
        return this.#selected;
    }
    set selected(index) {
        if (index === this.#selected)
            return;
        this.#selected = index;
        this.turn();
    }
    /** Changes which page is seen, or its place; what is left out stays. */
    set(changes) {
        super.set(changes);
        if (changes.selected !== undefined)
            this.selected = changes.selected;
    }
    turn() {
        const { pages } = this, before = this.#seen, seen = (this.#seen = pages[this.#selected]);
        this.together(() => pages.forEach(page => page.place({ visible: page === seen, collapse: true })));
        for (const told of this.watchers)
            told();
        if (before !== undefined && before !== seen)
            this.ui.call(this.onTurn, this.#selected);
    }
    childChanged(child) {
        const { pages } = this, seen = this.#seen;
        if (pages.length !== this.#known.length || pages.some((page, index) => page !== this.#known[index])) {
            this.#known = pages;
            // The page that is seen stays, wherever it stands now. Once it is gone the first one is seen.
            if (seen !== undefined)
                this.#selected = Math.max(0, pages.indexOf(seen));
            this.turn();
        }
        super.childChanged(child);
    }
}
/** A row of tabs of which one is always selected. */
export class SkinTabs extends SkinList {
    #named;
    #pages;
    constructor(ui, options) {
        super(ui, {
            ...options,
            layout: options.layout ?? 'row',
            needsSelection: options.needsSelection ?? true,
            item: options.item ?? ui.skins.tab
        });
        this.#named = options.items === undefined;
        this.own(() => this.#pages?.watchers.delete(this.#follow));
        this.pages = options.pages;
    }
    #follow = () => {
        const pages = this.#pages;
        if (this.#named)
            this.items = pages.pages.map(page => page.name);
        this.mark([pages.selected]);
    };
    /** The pages that its tabs turn. A page that the game turns to selects its tab. */
    get pages() {
        return this.#pages;
    }
    set pages(pages) {
        this.#pages?.watchers.delete(this.#follow);
        this.#pages = pages;
        if (pages === undefined)
            return;
        pages.watchers.add(this.#follow);
        this.#follow();
    }
    get allSelected() {
        return super.allSelected;
    }
    set allSelected(indexes) {
        this.mark(indexes);
        if (this.#pages !== undefined)
            this.#pages.selected = this.selected;
    }
    tapped() {
        if (this.#pages !== undefined)
            this.#pages.selected = this.selected;
        super.tapped();
    }
}
/** Several parts that move together, as a skin describes them. */
export class SkinMotion {
    /** Called when the last part has come to rest. */
    onEnd;
    #ui;
    #tracks;
    /** Of each track, what it changes of its part: as that was before the motion, and as the motion left it. */
    #before = [];
    #after = [];
    #running = [];
    constructor(ui, tracks) {
        this.#ui = ui;
        this.#tracks = tracks;
    }
    /** Whether a part of it still moves, or will once `resume` lets it. */
    get isPlaying() {
        return this.#running.length > 0;
    }
    /** Holds everything where it is until `resume`. */
    pause() {
        for (const motion of this.#running)
            motion.pause();
    }
    /** Goes on from where `pause` held it. */
    resume() {
        for (const motion of this.#running)
            motion.resume();
    }
    /**
     * Runs all of it from the start; resolves when the last part has come to rest. Played again, it begins with what its
     * parts had before the first time, except for what something else has changed since the last.
     */
    play() {
        this.stop();
        let left = this.#tracks.length;
        if (left === 0)
            return Promise.resolve();
        return new Promise(resolve => {
            const motions = this.#tracks.map(([target, steps, options], index) => {
                const motion = this.#ui.time.animate(target), before = this.begin(index);
                if (options?.loop === true) {
                    let isRound = false;
                    motion.loop().call(() => {
                        // It would go round for ever without its part.
                        if (target.isDisposed)
                            motion.stop();
                        else if (isRound)
                            Object.assign(target, before);
                        isRound = true;
                    });
                }
                for (const { to, seconds, ease, wait } of steps) {
                    if (wait !== undefined)
                        motion.wait(wait);
                    if (to === undefined)
                        continue;
                    if (seconds === undefined || seconds <= 0)
                        motion.call(() => void (target.isDisposed || Object.assign(target, to)));
                    else
                        motion.to(to, seconds, ease ?? 'linear');
                }
                return motion.onFinish(() => {
                    this.#after[index] = this.seen(index);
                    if (--left > 0)
                        return;
                    this.#running = [];
                    resolve();
                    this.#ui.call(this.onEnd);
                });
            });
            this.#running = motions;
            for (const motion of motions)
                motion.start();
        });
    }
    /** Ends it where it is. */
    stop() {
        for (const [index, motion] of this.#running.splice(0).entries()) {
            if (motion.state === 'finished')
                continue;
            motion.stop();
            this.#after[index] = this.seen(index);
        }
    }
    /** What a track changes of its part, as the part has it now. */
    seen(index) {
        const [target, steps] = this.#tracks[index], now = target;
        if (target.isDisposed)
            return {};
        return Object.fromEntries(steps.flatMap(({ to = {} }) => Object.keys(to).map(name => [name, now[name]])));
    }
    /** Gives the part of a track back what it had before, unless something else has changed it by now, and tells what it begins with. */
    begin(index) {
        const now = this.seen(index), before = this.#before[index], after = this.#after[index], back = before === undefined || after === undefined
            ? {}
            : Object.fromEntries(Object.entries(before).filter(([name]) => name in now && Object.is(now[name], after[name])));
        Object.assign(this.#tracks[index][0], back);
        return (this.#before[index] = { ...now, ...back });
    }
}
