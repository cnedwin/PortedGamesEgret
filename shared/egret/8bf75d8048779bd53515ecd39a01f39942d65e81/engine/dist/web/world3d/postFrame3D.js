/** Views not drawn for this many frames of the chain are let go. */
const KEPT_FRAMES = 240;
/**
 * Where a chain of passes and effects leaves its picture. With a viewport each view goes through the chain alone, at
 * the size of its part, so depth, positions and what an effect gathered are its own from edge to edge.
 */
export class PostParts3D {
    #part = { x: 0, y: 0, bottom: 0, width: 0, height: 0, clear: true };
    #target;
    /** The scene the chain holds is this very part's, so a view drawn without clearing goes over it. */
    same = false;
    /** Undefined where the view fills the output. */
    of(viewport, width, height, target, clear) {
        const part = this.#part;
        if (viewport) {
            const w = Math.max(Math.round(viewport[2] * width), 1), h = Math.max(Math.round(viewport[3] * height), 1), low = Math.round(viewport[1] * height), x = Math.min(Math.max(Math.round(viewport[0] * width), 0), width - 1), y = Math.min(Math.max(height - low - h, 0), height - 1), partWidth = Math.min(w, width - x), partHeight = Math.min(h, height - y);
            if (partWidth < width || partHeight < height) {
                this.same =
                    part.x === x &&
                        part.y === y &&
                        part.width === partWidth &&
                        part.height === partHeight &&
                        this.#target === target;
                part.x = x;
                part.y = y;
                part.bottom = height - y - partHeight;
                part.width = partWidth;
                part.height = partHeight;
                part.clear = clear;
                this.#target = target;
                return part;
            }
        }
        this.forget();
        return undefined;
    }
    /** What the chain holds is no part's any more. */
    forget() {
        this.#part.width = 0;
        this.#target = undefined;
    }
}
export class PostViewState3D {
    camera;
    target;
    over;
    /** Frames this view was drawn. */
    count = 0;
    /** The chain's frame that last drew it. */
    used = 0;
    /** What the view was last drawn with, for the backend whose scenes do not follow it themselves. */
    history;
    /** The view whose picture this frame of it goes over, in the same output. */
    under;
    constructor(camera, target, 
    /** It leaves what is there. The same camera may show another scene below it. */
    over) {
        this.camera = camera;
        this.target = target;
        this.over = over;
    }
}
export class PostViews3D {
    retire;
    #views = [];
    #frame = 0;
    /** `retire` is told of each view that is let go. */
    constructor(retire) {
        this.retire = retire;
    }
    /**
     * The view's state. Call once for each frame of it, before its scene is drawn. `over` says that the scene is drawn
     * without clearing, over what another view may have left since this one's last frame.
     */
    next(camera, target, over = false) {
        this.#frame++;
        let view;
        for (let i = this.#views.length - 1; i >= 0; i--) {
            const other = this.#views[i];
            if (other.camera === camera && other.target === target && other.over === over)
                view = other;
            else if (this.#frame - other.used > KEPT_FRAMES) {
                this.#views.splice(i, 1);
                this.retire?.(other);
            }
        }
        if (!view)
            this.#views.push((view = new PostViewState3D(camera, target, over)));
        view.under = undefined;
        if (over)
            for (const other of this.#views)
                if (other.target === target && other.used > (view.under ?? view).used)
                    view.under = other;
        view.count++;
        view.used = this.#frame;
        return view;
    }
    clear() {
        if (this.#views.length === 0)
            return;
        if (this.retire)
            for (const view of this.#views)
                this.retire(view);
        this.#views.length = 0;
    }
}
