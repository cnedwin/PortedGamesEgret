import { hitTestStage } from '../internal/stageQueries.js';
import { SkinBox } from './box.js';
import { edgesOf, measureLayout, placeLayout } from './layout.js';
import { merge, SkinPart, within } from './part.js';
import { SkinScroll } from './scroll.js';
import { takesTaps, whenTaken } from './touch.js';
/** One row, which shows one item after another. */
export class SkinRow extends SkinBox {
    /** The parts that its skin gave, by their names. */
    parts = {};
    /** Which item it shows. */
    index = -1;
    /** The item that it shows. */
    item;
    /** `'down'` while a finger holds it. */
    state = 'up';
    /** Whether its item is selected. */
    selected = false;
    /** The skin it wears. */
    skin;
    /** Whether it was told how large it is while it was given an item: with another one it may be larger. */
    varies = false;
    #taking = false;
    #shown = '';
    constructor(ui, options, skin) {
        super(ui, options, false);
        this.skin = skin;
        this.parts = ui.dress(this, skin);
        this.solid = true;
        takesTaps(this);
        this.begin(options);
    }
    /** Is given an item by its list. */
    take(item, index, show) {
        this.item = item;
        this.index = index;
        this.#taking = true;
        try {
            this.together(show);
        }
        finally {
            this.#taking = false;
        }
    }
    natural(size, afresh = false) {
        this.varies ||= this.#taking;
        super.natural(size, afresh);
    }
    place(changes) {
        this.varies ||= this.#taking && ('width' in changes || 'height' in changes);
        super.place(changes);
    }
    /** Shows itself in a state. Its list says which. */
    turn(state, selected) {
        this.state = state;
        this.selected = selected;
        const key = `${state} ${selected}`;
        if (key === this.#shown)
            return;
        this.#shown = key;
        this.parts.show?.(state, selected);
    }
}
const LOOK = ['selects', 'several', 'needsSelection'];
/** Rows that have no size yet, as while their pictures are on the way, all stand in one place. So many of them are made at a time. */
const WITHOUT_SIZE = 20;
/** Rows, one for each item. In a scroll area it makes only those that are in sight, however many items there are. */
export class SkinList extends SkinBox {
    /** Called with every tap on a row, when its item is selected already. `onButton` says that the finger was on a button in the row. */
    onTap;
    /** Called after `onTap` when a tap has changed what is selected, with what `selected` is now. */
    onSelect;
    /** Called when a row comes to show an item, be it to be measured, after its skin has shown what it knows of it. */
    onShow;
    /** Picks the skin of a row by its item, where not all of them wear the same. */
    itemFor;
    ui;
    #skin;
    #look;
    #items = [];
    /** What is selected, the last one that was at the end. */
    #selected = new Set();
    #live = new Map();
    #spare = [];
    /** The sizes of the rows that were measured, by the index of their items. */
    #sizes = [];
    /** What a skin says of the size of its rows whatever the item is: one of them is measured then, and else each. */
    #alike = new Map();
    #boxes = [];
    #reach = { width: 0, height: 0 };
    /** The length of the longest row, along the list. */
    #longest = 0;
    /** While it makes and places rows itself, what they change is not to be placed again. */
    #filling = false;
    /** The rows that fingers hold. */
    #pressed = new Map();
    /** The rows that fingers came down on, held or scrolled with, until they are lifted. */
    #touched = new Map();
    #area;
    constructor(ui, options) {
        // Rows as wide as the list, one below another, unless it says how they stand.
        super(ui, options.layout === undefined ? { ...options, layout: 'column', align: options.align ?? 'stretch' } : options, false);
        this.ui = ui;
        this.#skin = options.item ?? ui.skins.row;
        this.#look = merge({}, options, LOOK);
        this.onTap = options.onTap;
        this.onSelect = options.onSelect;
        this.onShow = options.onShow;
        this.itemFor = options.itemFor;
        for (let on = options.in; on !== undefined; on = on.parent)
            if (on instanceof SkinScroll) {
                this.#area = on;
                break;
            }
        const area = this.#area;
        if (area !== undefined) {
            const follow = () => this.showRows();
            area.watchers.add(follow);
            this.own(() => void area.watchers.delete(follow));
        }
        this.listen();
        if (options.selected !== undefined && options.selected >= 0)
            this.#selected.add(options.selected);
        if (options.items !== undefined)
            this.items = options.items;
        // One by itself in a scroll area is as large as its window, and its rows reach over the edges.
        this.begin(area !== undefined &&
            (options.in === area || options.in === area.content) &&
            area.content.layout.layout === undefined
            ? { width: '100%', height: '100%', ...options }
            : options);
    }
    get reach() {
        return this.#reach;
    }
    /**
     * Gives it its items and what is done with them. The list knows from here on what they are, where the skin that made it
     * did not: `view.listQuests.fill(quests, { onTap: quest => open(quest.id) })`.
     */
    fill(items, work = {}) {
        const list = this;
        for (const key of ['itemFor', 'onShow', 'onTap', 'onSelect'])
            if (key in work)
                list[key] = work[key];
        list.items = items;
        return list;
    }
    /** What it shows. Other items keep the place of the list, and what is selected as far as they reach. */
    get items() {
        return this.#items;
    }
    set items(items) {
        this.#alike.clear();
        this.put(items, []);
    }
    put(items, sizes) {
        this.#items = items;
        this.#sizes = sizes;
        for (const index of this.#selected)
            if (index >= items.length)
                this.#selected.delete(index);
        this.need();
        this.renewRows();
    }
    /**
     * Takes `remove` items out at an index and puts others there. What is selected stays selected, wherever it stands then;
     * as many items as were taken out take their places.
     */
    splice(start, remove, ...items) {
        const next = [...this.#items], 
        // Those that stay need not be measured again.
        sizes = next.map((_, index) => this.#sizes[index]), from = within(start < 0 ? next.length + start : start, 0, next.length), end = within(from + remove, from, next.length), more = items.length - (end - from);
        next.splice(from, end - from, ...items);
        sizes.splice(from, end - from, ...items.map(() => undefined));
        this.#selected = new Set([...this.#selected].flatMap(index => index < from || (more === 0 && index < end) ? index : index < end ? [] : index + more));
        this.put(next, sizes);
    }
    /** Whether several items can be selected. */
    get several() {
        return this.#look.several === true;
    }
    /** The index of what is selected, or -1; of several, the one that was selected last. Setting it calls nothing back. */
    get selected() {
        return [...this.#selected].at(-1) ?? -1;
    }
    set selected(index) {
        this.allSelected = index < 0 ? [] : [index];
    }
    /** The item that is selected. */
    get selectedItem() {
        return this.#items[this.selected];
    }
    /** The indexes of all that is selected, the one selected last at the end. Setting them calls nothing back. */
    get allSelected() {
        return [...this.#selected];
    }
    set allSelected(indexes) {
        this.mark(indexes);
    }
    mark(indexes) {
        const selected = indexes.filter(index => index >= 0 && index < this.#items.length);
        // One that needs a selection keeps the one it has.
        if (selected.length === 0 && this.#look.needsSelection === true && this.#selected.size > 0)
            return;
        const before = this.#selected, now = (this.#selected = new Set(selected));
        for (const [index, row] of this.#live)
            this.paint(index, row);
        // One that is not in sight may have another size as well, now that it is selected or no longer is.
        const other = [...before, ...now].filter(index => before.has(index) !== now.has(index) && this.#sizes[index] !== undefined && !this.#live.has(index));
        for (const index of other)
            this.#sizes[index] = undefined;
        if (other.length > 0)
            this.changed();
    }
    /** Selects the first item where one has to be. */
    need() {
        if (this.#look.needsSelection === true && this.#selected.size === 0 && this.#items.length > 0)
            this.mark([0]);
    }
    /** Changes what it shows, what is selected, what a tap does, how the rows stand, or its place; what is left out stays. */
    set(changes) {
        this.#look = merge(this.#look, changes, LOOK);
        super.set(changes);
        if (changes.items !== undefined)
            this.items = changes.items;
        if (changes.selected !== undefined)
            this.selected = changes.selected;
        this.need();
    }
    /** The row that shows an item, while it is in sight. */
    row(index) {
        return this.#live.get(index);
    }
    /** Shows the items again after they changed in themselves; with an index, that one alone. */
    refresh(index) {
        if (index === undefined) {
            this.items = this.#items;
            return;
        }
        const row = this.#live.get(index);
        if (row !== undefined && row.skin === this.skinAt(index))
            return this.write(row, index);
        this.#sizes[index] = undefined;
        if (row !== undefined)
            this.quietly(() => this.rest(index, row));
        this.changed();
    }
    /** Rows stay where they are, and show what is there now. */
    renewRows() {
        this.quietly(() => {
            for (const [at, row] of this.#live) {
                if (at < this.#items.length && row.skin === this.skinAt(at))
                    this.write(row, at);
                else
                    this.rest(at, row);
            }
        });
        this.changed();
    }
    /** Scrolls until an item stands at the start, the middle or the end of the window. */
    scrollToItem(index, seconds = 0, align = 'start') {
        const box = this.#boxes[index], area = this.#area;
        if (box === undefined || area === undefined)
            return;
        const part = align === 'start' ? 0 : align === 'center' ? 0.5 : 1, [x, y] = this.cornerIn(area);
        area.scrollTo({ x: x + box.x - (area.area.width - box.width) * part, y: y + box.y - (area.area.height - box.height) * part }, seconds);
    }
    write(row, index, isSeen = true) {
        const item = this.#items[index], { pictures } = this.ui, before = pictures.wanted;
        row.take(item, index, () => {
            pictures.wanted = before && isSeen;
            try {
                this.ui.call(() => row.parts.update?.(item));
                this.ui.call(this.onShow, row, item, index);
            }
            finally {
                pictures.wanted = before;
            }
            this.paint(index, row);
        });
    }
    paint(index, row) {
        const pressed = [...this.#pressed.values()].some(each => each.index === index);
        this.ui.call(() => row.turn(pressed ? 'down' : 'up', this.#selected.has(index)));
    }
    rowFor(index) {
        let row = this.#live.get(index);
        if (row !== undefined)
            return row;
        row = this.take(index);
        this.#live.set(index, row);
        row.visible = true;
        this.write(row, index);
        return row;
    }
    skinAt(index) {
        return this.itemFor?.(this.#items[index], index) ?? this.#skin;
    }
    /** A row for an item: one that rests and wears its skin, or a new one. */
    take(index) {
        const skin = this.skinAt(index), at = this.#spare.map(row => row.skin).lastIndexOf(skin);
        return at < 0
            ? new SkinRow(this.ui, { in: this, collapse: true }, skin)
            : this.#spare.splice(at, 1)[0];
    }
    rest(index, row) {
        this.#live.delete(index);
        this.#spare.push(row);
        row.visible = false;
    }
    /** What it does with its rows itself moves nothing: they are placed afterwards. */
    quietly(work) {
        const before = this.#filling;
        this.#filling = true;
        try {
            work();
        }
        finally {
            this.#filling = before;
        }
    }
    childChanged(child) {
        if (this.#filling || !(child instanceof SkinRow) || this.#live.get(child.index) !== child)
            return;
        // A row that grows, as when its words change, moves those after it.
        this.#sizes[child.index] = {};
        super.childChanged(child);
    }
    /** A scroll area has to know how far the rows reach, even where the list stays as large as it is. */
    needsTheSame() {
        return super.needsTheSame() && this.#area === undefined;
    }
    /** A row that shows an item, to be measured: the one in sight, or one that rests. */
    showing(index) {
        let row = this.#live.get(index);
        if (row === undefined)
            this.quietly(() => {
                if (this.#area === undefined)
                    return void (row = this.rowFor(index));
                this.#spare.push((row = this.take(index)));
                row.visible = false;
                this.write(row, index, false);
            });
        return row;
    }
    /** How large the row of an item is, in a width if it is given one. */
    sizeOf(index, width) {
        let known = this.#sizes[index];
        if (known === undefined) {
            const skin = this.skinAt(index);
            let all = this.#alike.get(skin);
            if (all === undefined) {
                const row = this.showing(index), said = row.varies ? {} : row.ownSize, { width, height } = row.wish();
                all = said.height !== undefined && {
                    ...(said.width !== undefined && { width }),
                    height,
                    low: row.spot.minWidth,
                    high: row.spot.maxWidth
                };
                this.#alike.set(skin, all);
            }
            if (all) {
                if (width !== undefined)
                    return { width: within(width, all.low, all.high), height: all.height };
                if (all.width !== undefined)
                    return all;
            }
            known = this.#sizes[index] = {};
        }
        if (width === undefined)
            return (known.own ??= this.showing(index).wish());
        if (known.wide !== width) {
            known.held = this.showing(index).wish(width);
            known.wide = width;
        }
        return known.held;
    }
    /** The rows as numbers. */
    get slots() {
        const share = {};
        return {
            count: this.#items.length,
            size: (index, width, height) => {
                const own = this.sizeOf(index, width);
                return height === undefined ? own : { width: own.width, height };
            },
            share: () => share
        };
    }
    contentSize(room) {
        if (this.#items.length === 0)
            return { width: 0, height: 0 };
        return measureLayout(this.layout, this.slots, { width: room, height: this.fixed('height') });
    }
    placeAll() {
        this.#boxes = this.#items.length === 0 ? [] : placeLayout(this.layout, this.slots, this.area);
        const { right, bottom } = edgesOf(this.layout);
        let [width, height] = [0, 0];
        this.#longest = 1;
        for (const box of this.#boxes) {
            width = Math.max(width, box.x + box.width);
            height = Math.max(height, box.y + box.height);
            this.#longest = Math.max(this.#longest, this.goesDown ? box.height : box.width);
        }
        this.#reach =
            this.#boxes.length === 0
                ? { width: 0, height: 0 }
                : { width: Math.ceil(width + right), height: Math.ceil(height + bottom) };
        this.showRows();
    }
    /** Whether its rows, or the rows of its grid, follow each other downwards. */
    get goesDown() {
        return this.layout.layout === 'grid' ? this.layout.down !== true : this.layout.layout === 'column';
    }
    /** Where it stands in what is scrolled. */
    cornerIn(area) {
        let [x, y] = [0, 0];
        for (let on = this; on !== undefined && on !== area?.content; on = on.parent) {
            // Where a box has put it, also while a motion holds it aside.
            const corner = on instanceof SkinPart ? on.frame() : { x: -on.anchorOffsetX * on.scaleX, y: -on.anchorOffsetY * on.scaleY };
            x += on.x + corner.x;
            y += on.y + corner.y;
        }
        return [x, y];
    }
    /** Gives each item in sight a row, and takes back the rows of the others. */
    showRows() {
        // Where its rows stand is found again first.
        if (this.#filling || this.stale)
            return;
        let wrong = false;
        this.quietly(() => {
            const area = this.#area, boxes = this.#boxes, show = (index) => {
                const row = this.rowFor(index), box = boxes[index];
                row.fit(box.wide, box.high);
                row.moveTo(box.x, box.y);
                if ((row.area.width === box.width && row.area.height === box.height) || this.#sizes[index]?.again === true)
                    return;
                this.#sizes[index] = { again: true };
                wrong = true;
            };
            if (area === undefined)
                return boxes.forEach((_, index) => show(index));
            const [atX, atY] = this.cornerIn(area), [left, top] = [area.scrollX - atX, area.scrollY - atY], [right, bottom] = [left + area.area.width, top + area.area.height], 
            // One without a size is seen where it would be: it gets one once it is there.
            isSeen = (box) => box !== undefined &&
                box.x + (box.width || 1) > left &&
                box.y + (box.height || 1) > top &&
                box.x < right &&
                box.y < bottom, down = this.goesDown, startOf = (box) => (down ? box.y : box.x), [start, end] = down ? [top, bottom] : [left, right];
            // A touch ends with what it came down on, and the area would stop under the finger: that row stays, out of sight.
            const touched = new Set(this.#touched.values());
            for (const [index, row] of this.#live) {
                if (isSeen(boxes[index]))
                    continue;
                if (touched.has(row) && boxes[index] !== undefined)
                    show(index);
                else
                    this.rest(index, row);
            }
            // The boxes follow each other, so the first one that can be in sight is found by halves.
            let [from, to] = [0, boxes.length];
            while (from < to) {
                const middle = (from + to) >> 1;
                if (startOf(boxes[middle]) + this.#longest <= start)
                    from = middle + 1;
                else
                    to = middle;
            }
            let few = WITHOUT_SIZE;
            for (let index = from; index < boxes.length && startOf(boxes[index]) < end + this.#longest; index++) {
                const { width, height } = boxes[index];
                if (isSeen(boxes[index]) && ((width > 0 && height > 0) || few-- > 0))
                    show(index);
            }
        });
        // One that comes into sight may be larger than it was when it was measured, as when a picture in it has come.
        if (wrong)
            this.changed();
    }
    /** The row that something lies in, and whether it is something in the row that takes touches itself. */
    rowAt(target) {
        for (let on = target; on !== undefined && on !== this; on = on.parent)
            if (on instanceof SkinRow && on.parent === this)
                return { row: on, onButton: target !== on };
        return undefined;
    }
    /** A row is tapped when a finger that came down on it is lifted over it and did not scroll. */
    listen() {
        const { pointer, stage } = this.ui.game.browser, input = pointer;
        this.on(input.events.begin, ({ target, payload: { session } }) => {
            const at = this.rowAt(target);
            if (at === undefined)
                return;
            this.#touched.set(session, at.row);
            this.#pressed.set(session, { index: at.row.index, onButton: at.onButton });
            whenTaken(session, () => this.lift(session));
            this.paint(at.row.index, at.row);
        });
        // Heard on the way down, so that a row is told of its tap before a button in it is.
        this.on(input.events.end, ({ payload: { session, globalX, globalY } }) => this.lift(session, this.rowAt(hitTestStage(stage, globalX, globalY))?.row), { capture: true });
        this.own(input.observe(({ kind, contact: { session } }) => {
            if (kind !== 'end' && kind !== 'cancel')
                return;
            this.lift(session);
            if (this.#touched.delete(session))
                this.showRows();
        }));
    }
    /** A finger that holds a row is lifted over a row, or lets go of it without a tap. */
    lift(session, over) {
        const pressed = this.#pressed.get(session);
        if (pressed === undefined)
            return;
        this.#pressed.delete(session);
        const { index, onButton } = pressed, item = this.#items[index];
        if (over?.index === index && item !== undefined)
            this.tap(item, index, onButton);
        const row = this.#live.get(index);
        if (row !== undefined && !row.isDisposed)
            this.paint(index, row);
    }
    tap(item, index, onButton) {
        const { selects = true, several = false, needsSelection = false } = this.#look, was = this.#selected.has(index), changes = selects && (!was || (several && (this.#selected.size > 1 || !needsSelection)));
        if (changes)
            this.mark(!several ? [index] : was ? this.allSelected.filter(one => one !== index) : [...this.allSelected, index]);
        this.ui.call(this.onTap, item, index, onButton);
        if (changes)
            this.tapped();
    }
    /** A tap has changed what is selected. */
    tapped() {
        this.ui.call(this.onSelect, this.selected);
    }
}
