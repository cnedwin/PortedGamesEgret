/** How often a frame brings a copy up to date. Draws past that read the copy as it is. */
export const SHARED_SCREEN_COPIES_2D = 16;
/** What a Host tells once, when a frame first needed more copies than that. */
export const screenCopiesError = () => new Error(`Custom shaders that read the screen needed more than ${SHARED_SCREEN_COPIES_2D} copies of it in one frame, which is the most: those after read an older copy, and what they show may lack something or be black. Put the objects that read the screen one right after another, with nothing else drawn between them, or draw them under one filter.`);
const joined = (a, b) => a === undefined || b === undefined
    ? (a ?? b)
    : {
        left: Math.min(a.left, b.left),
        top: Math.min(a.top, b.top),
        right: Math.max(a.right, b.right),
        bottom: Math.max(a.bottom, b.bottom)
    };
/** The place on their target that the vertices of a draw cover: 13 numbers a vertex, its place first. */
export function sharedDrawPlace2D(data, target) {
    let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
    for (let i = 0; i + 1 < data.length; i += 13) {
        left = Math.min(left, data[i]);
        right = Math.max(right, data[i]);
        top = Math.min(top, data[i + 1]);
        bottom = Math.max(bottom, data[i + 1]);
    }
    return left < right && top < bottom
        ? { x: left - target.x, y: top - target.y, width: right - left, height: bottom - top }
        : undefined;
}
/** The copies of one frame, by the depth of the target they are of: 0 for the frame's own, 1 for that of a group. */
export class SharedScreenReads2D {
    #copies = new Map();
    copies = 0;
    skipped = 0;
    /** The target of this depth is read by a draw or a filter of the frame. */
    need(depth, size) {
        if (!this.#copies.has(depth))
            this.#copies.set(depth, {
                width: size.width,
                height: size.height,
                made: false,
                dirty: undefined,
                readers: undefined
            });
    }
    /** The depths that are read, each once, in the order a Host makes their copies. */
    get depths() {
        return [...this.#copies.keys()];
    }
    sizeOf(depth) {
        return this.#copies.get(depth);
    }
    /** A group begins: its target is cleared, and nothing copied from it before holds. */
    cleared(depth) {
        const copy = this.#copies.get(depth);
        if (copy === undefined)
            return;
        copy.made = false;
        copy.dirty = copy.readers = undefined;
    }
    /** Something was drawn. `place` is asked only when it matters; without a place it may be anywhere. */
    drew(depth, reads, place) {
        const copy = this.#copies.get(depth);
        if (copy === undefined || !copy.made)
            return;
        const at = place(), box = at === undefined
            ? { left: 0, top: 0, right: copy.width, bottom: copy.height }
            : { left: at.x, top: at.y, right: at.x + at.width, bottom: at.y + at.height };
        if (reads)
            copy.readers = joined(copy.readers, box);
        else
            copy.dirty = joined(copy.dirty, box);
    }
    /**
     * A draw that reads the target is next. Gives the part to copy first, in whole pixels, or undefined when the copy
     * serves: draws that read one after another share a copy and do not see each other.
     */
    read(depth) {
        const copy = this.#copies.get(depth);
        if (copy.made && copy.dirty === undefined)
            return undefined;
        if (copy.made && this.copies >= SHARED_SCREEN_COPIES_2D) {
            this.skipped++;
            return undefined;
        }
        const box = copy.made ? joined(copy.dirty, copy.readers) : { left: 0, top: 0, right: Infinity, bottom: Infinity }, x = Math.max(0, Math.floor(box.left)), y = Math.max(0, Math.floor(box.top)), width = Math.min(copy.width, Math.ceil(box.right)) - x, height = Math.min(copy.height, Math.ceil(box.bottom)) - y;
        copy.made = true;
        copy.dirty = copy.readers = undefined;
        if (!(width > 0 && height > 0))
            return undefined;
        this.copies++;
        return { x, y, width, height };
    }
}
