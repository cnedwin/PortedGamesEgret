// SPDX-License-Identifier: Apache-2.0
// A filled or outlined rectangle in a box, its corners square or round.
import { merge, SkinPart } from './part.js';
const LOOK = ['color', 'opacity', 'stroke', 'strokeColor', 'strokeAlpha', 'radius'];
/** A rectangle in one colour. */
export class SkinShape extends SkinPart {
    /** What it was told to look like. `set` changes it. */
    look;
    constructor(shared, options) {
        super(shared);
        this.look = merge({}, options, LOOK);
        this.begin(options);
        const again = () => this.layOut();
        shared.sharp.add(again);
        this.own(() => void shared.sharp.delete(again));
    }
    /** Changes its look or its place; what is left out stays. */
    set(changes) {
        const before = this.look;
        this.look = merge(before, changes, LOOK);
        this.renew(changes, this.look !== before);
    }
    measure() {
        return { width: 0, height: 0 };
    }
    layOut() {
        const { width, height } = this.area, { color = 0xffffff, opacity = 1, stroke = 0, strokeColor = 0, strokeAlpha = 1, radius = 0 } = this.look, [rx, ry] = typeof radius === 'number' ? [radius, radius] : radius, 
        // Round corners fade over a pixel, half of it on each side of the edge, and straight edges on whole pixels stay sharp.
        soft = rx > 0 && ry > 0 ? 1 / this.shared.density : 0, g = this.graphics.clear();
        g.smoothing = soft;
        const draw = (inset, less = 0) => {
            const wide = width - inset * 2, high = height - inset * 2;
            if (wide <= 0 || high <= 0)
                return;
            if (rx <= less || ry <= less)
                g.drawRect(inset, inset, wide, high);
            else
                g.drawRoundRect(inset, inset, wide, high, Math.min((rx - less) * 2, wide), Math.min((ry - less) * 2, high));
        };
        if (opacity > 0) {
            g.beginFill(color, opacity);
            // It goes on below an outline that hides it, and else ends where the outline begins: no gap shows in the corners.
            if (stroke === 0)
                draw(soft / 2, soft / 2);
            else if (strokeAlpha < 1)
                draw(stroke + soft / 2, (stroke + soft) / 2);
            else
                draw(stroke / 2);
            g.endFill();
        }
        if (stroke > 0 && strokeAlpha > 0) {
            g.lineStyle(Math.max(stroke - soft, 0.01), strokeColor, strokeAlpha);
            draw(stroke / 2);
            g.lineStyle();
        }
    }
}
