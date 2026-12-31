// SPDX-License-Identifier: Apache-2.0
// Words in a bitmap font, in a box.
import { createBitmapText } from '@egret/engine/bitmapfont';
import { merge, SkinPart } from './part.js';
import { material } from './picture.js';
const LOOK = [
    'text',
    'font',
    'letterSpacing',
    'lineSpacing',
    'align',
    'verticalAlign',
    'tint'
];
/** Words in a bitmap font, whose characters are pictures. */
export class SkinDigits extends SkinPart {
    /** What it was told to show. `set` changes it. */
    look = {};
    /** Resolves when the font last given is loaded. */
    ready = Promise.resolve();
    #words;
    #glyphs;
    #font;
    ui;
    constructor(ui, options) {
        super(ui);
        this.ui = ui;
        this.dressed(options);
        this.begin(options);
    }
    /** What it shows. */
    get text() {
        return this.look.text ?? '';
    }
    set text(text) {
        this.set({ text });
    }
    /** Changes what it shows, its look or its place; what is left out stays. */
    set(changes) {
        const before = this.look;
        this.dressed(changes);
        this.renew(changes, this.look !== before);
    }
    dressed(changes) {
        this.look = merge(this.look, changes, LOOK);
        const { font } = this.look;
        if (font === undefined || font === this.#font)
            return;
        const glyphs = this.ui.pictures.glyphs(font);
        if (glyphs !== undefined) {
            this.#words?.dispose();
            this.#font = font;
            this.#glyphs = glyphs.font;
            this.#words = createBitmapText({ font: glyphs.font, pages: [glyphs.art], text: '' });
            this.#words.display.sharedMaterial = material(this.look.tint);
            this.addChild(this.#words.display);
            return;
        }
        this.ready = this.ui.pictures.loadFonts([font]).then(() => {
            if (this.isDisposed || this.look.font !== font)
                return;
            this.dressed({});
            this.changed();
        });
        this.ready.catch(error => this.ui.onError(error));
    }
    write(room) {
        const { text = '', letterSpacing = 0, lineSpacing = 0, align = 'left' } = this.look, words = this.#words, next = { text: String(text), letterSpacing, lineSpacing, align, maxWidth: room };
        if (words === undefined)
            return;
        for (const key of Object.keys(next))
            if (words[key] !== next[key])
                words[key] = next[key];
    }
    measure(room) {
        this.write(room);
        return { width: this.#words?.width ?? 0, height: this.tall };
    }
    /** A line in a font that says how high each of its characters stands is as high as the highest in it. */
    get tall() {
        const words = this.#words;
        if (words === undefined)
            return 0;
        const { lines } = words.layout, highs = [...(lines.length === 1 ? lines[0].text : '')].map(one => this.#glyphs?.glyph(one.codePointAt(0))?.lineHeight ?? 0), most = Math.max(0, ...highs);
        return most > 0 ? most : words.height;
    }
    layOut() {
        const words = this.#words;
        if (words === undefined)
            return;
        const { align, verticalAlign, tint } = this.look, { width, height } = this.area;
        this.write(this.held ? width : undefined);
        words.display.sharedMaterial = material(tint);
        words.display.x =
            align === 'center'
                ? Math.round((width - words.width) / 2)
                : align === 'right'
                    ? Math.round(width - words.width)
                    : 0;
        words.display.y =
            verticalAlign === 'middle'
                ? Math.round((height - this.tall) / 2)
                : verticalAlign === 'bottom'
                    ? Math.round(height - this.tall)
                    : 0;
    }
}
