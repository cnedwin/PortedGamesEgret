// SPDX-License-Identifier: Apache-2.0
// The texts of a play game: `game.text` makes a sprite whose words are drawn on pages shared with the game's other
// texts and given the words it was last told once they are drawn. Its size is measured in its font as it is made, so
// it is known before the words are drawn. A text hidden on the stage keeps its words drawn, within a budget, so that
// it shows them on the frame it is shown; one taken off the stage gives them back.
import { EgretError } from '@egret/runtime';
import { Sprite } from '@egret/engine';
import { textDensity } from '../game/browserGameDensity.js';
import { cssFontFamilies, firstCssFontFamily } from '../text/cssFontFamilies.js';
import { inkReach } from '../text/textInk.js';
import { verticalPlayWords } from './playWidgets.js';
const invalid = (why) => new EgretError('PLAY_OPTIONS_INVALID', { cause: new Error(why) });
const finite = (value) => typeof value === 'number' && Number.isFinite(value);
const colour = (value) => typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 0xffffff;
const within = (value, low, high) => finite(value) && value >= low && value <= high;
/** How far an outline may reach past the letters, as the text cache takes it. */
const strokeWidth = (value) => within(value, 0, 512);
/** A shadow with every part of it, kept from later changes; undefined for what is not one. */
function textShadow(value) {
    if (value === null || typeof value !== 'object')
        return undefined;
    const { color, alpha = 1, offsetX = 0, offsetY = 0, blur = 0 } = value;
    return colour(color) &&
        within(alpha, 0, 1) &&
        within(offsetX, -512, 512) &&
        within(offsetY, -512, 512) &&
        within(blur, 0, 128)
        ? Object.freeze({ color, alpha, offsetX, offsetY, blur })
        : undefined;
}
/**
 * The device pixels of words that the texts hidden on the stage keep drawn, ready to show: those last shown are kept
 * first, and the rest give their words back until they are shown. Four MiB of pixels, a page of the shared pages.
 */
const HIDDEN_TEXT_PIXELS = 1 << 20;
/** A font family a game gives, as a CSS family list: refused unless it is words of at most 256 characters. */
export function playFontFamily(value) {
    if (typeof value !== 'string' || !value.trim() || value.length > 256 || /[\x00-\x1f\x7f]/.test(value))
        throw invalid("fontFamily is a CSS font family list of at most 256 characters, such as 'Georgia, serif'");
    return value;
}
/** A line of text: a sprite to place, fade, tween and remove like any other, with words that can be changed. */
export class PlayText extends Sprite {
    #text;
    #color;
    #size;
    #stroke;
    #strokeColor;
    #shadow;
    #changed;
    #styled;
    #readReady;
    #ended;
    constructor(text, changed, color = 0xffffff, size = 24, styled = () => { }, readReady = () => Promise.resolve(), ended = () => { }, outline = {}) {
        super();
        this.#text = text;
        this.#changed = changed;
        this.#color = color;
        this.#size = size;
        this.#stroke = outline.stroke ?? 0;
        this.#strokeColor = outline.strokeColor ?? 0;
        this.#shadow = textShadow(outline.shadow);
        this.#styled = styled;
        this.#readReady = readReady;
        this.#ended = ended;
    }
    /** The current words/style are installed on the display when this resolves. Read again after a change.
     * A superseded or removed pending revision rejects with AbortError, as does one of a text that gives its words back
     * while it is off the stage, or hidden past the budget of hidden texts; raster failures reject too.
     * This is not a promise that the GPU has presented a frame.
     */
    get ready() {
        return this.#readReady();
    }
    dispose() {
        if (this.isDisposed)
            return;
        try {
            super.dispose();
        }
        finally {
            if (this.isDisposed)
                this.#ended();
        }
    }
    get text() {
        return this.#text;
    }
    set text(value) {
        const next = String(value);
        if (next === this.#text)
            return;
        this.#text = next;
        this.#changed(next);
    }
    /** The colour of the words, `0xRRGGBB`. What is not a colour is not taken. */
    get color() {
        return this.#color;
    }
    set color(value) {
        if (!Number.isInteger(value) || value < 0 || value > 0xffffff || value === this.#color)
            return;
        this.#color = value;
        this.#styled({ color: value });
    }
    /** The size of the words. What is not a size above 0 is not taken. */
    get size() {
        return this.#size;
    }
    set size(value) {
        if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0 || value === this.#size)
            return;
        this.#size = value;
        this.#styled({ size: value });
    }
    /** How far the outline reaches past the letters; 0 is none. What is not from 0 to 512 is not taken. */
    get stroke() {
        return this.#stroke;
    }
    set stroke(value) {
        if (!strokeWidth(value) || value === this.#stroke)
            return;
        this.#stroke = value;
        this.#styled({ stroke: value });
    }
    /** The colour of the outline, `0xRRGGBB`, kept while there is none. What is not a colour is not taken. */
    get strokeColor() {
        return this.#strokeColor;
    }
    set strokeColor(value) {
        if (!colour(value) || value === this.#strokeColor)
            return;
        this.#strokeColor = value;
        if (this.#stroke > 0)
            this.#styled({ strokeColor: value });
    }
    /** The shadow under the letters and their outline; `undefined` takes it away. What is not a shadow is not taken. */
    get shadow() {
        return this.#shadow;
    }
    set shadow(value) {
        const next = textShadow(value), now = this.#shadow;
        if (value !== undefined && next === undefined)
            return;
        if (next?.color === now?.color &&
            next?.alpha === now?.alpha &&
            next?.offsetX === now?.offsetX &&
            next?.offsetY === now?.offsetY &&
            next?.blur === now?.blur)
            return;
        this.#shadow = next;
        this.#styled({ shadow: next });
    }
}
/** Makes `game.text` for a game. */
export function createPlayTexts(context) {
    const { browser, density: playDensity, scope, stage, world, ui, glass, cover, removers, generation, disposed, made } = context;
    // Pixels for a unit in the pictures of words, which the canvas may have more or fewer of.
    const rasterDensity = textDensity(playDensity);
    // A promise published before code that may change or end the text runs.
    function pending() {
        let resolve, reject;
        const promise = new Promise((done, fail) => {
            resolve = done;
            reject = fail;
        });
        return { promise, resolve, reject };
    }
    // Match the atlas provider, placing each line's ink on the pixels of the game's density.
    let ruler;
    const measureWords = (words, style) => {
        try {
            const lines = words.split(/\r\n|\r|\n/);
            const native = context.measureTextInk?.(lines, style);
            if (!native) {
                if (ruler === undefined)
                    ruler = context.page?.createElement('canvas').getContext('2d') ?? null;
                const pen = ruler;
                if (pen === null)
                    return undefined;
                const prefix = (style.italic ? 'italic' : 'normal') + ' ' + style.weight + ' ' + style.size + 'px ';
                pen.font = '0.5px serif';
                const sentinel = pen.font;
                pen.font = prefix + cssFontFamilies(style.family);
                const first = pen.font === sentinel ? firstCssFontFamily(style.family) : undefined;
                if (first !== undefined)
                    pen.font = prefix + first;
                if (pen.font === sentinel)
                    return undefined;
                const lang = pen;
                if ('lang' in lang)
                    lang.lang = style.locale;
                else
                    pen.canvas.lang = style.locale;
            }
            let advance = 0, ink = false, left = 0, top = 0, right = 0, bottom = 0;
            for (let index = 0; index < lines.length; index++) {
                const read = native ? native[index] : ruler.measureText(lines[index]);
                advance = Math.max(advance, read.width);
                const l = -read.actualBoundingBoxLeft, t = -read.actualBoundingBoxAscent, r = read.actualBoundingBoxRight, b = read.actualBoundingBoxDescent;
                if (![l, t, r, b].every(Number.isFinite))
                    return undefined;
                if (!(l < r && t < b))
                    continue;
                const baseline = style.size + index * style.lineHeight;
                if (ink) {
                    left = Math.min(left, l);
                    top = Math.min(top, baseline + t);
                    right = Math.max(right, r);
                    bottom = Math.max(bottom, baseline + b);
                }
                else {
                    left = l;
                    top = baseline + t;
                    right = r;
                    bottom = baseline + b;
                    ink = true;
                }
            }
            const height = lines.length * style.lineHeight;
            if (!ink)
                return { content: { width: advance, height }, picture: undefined, pixels: 0 };
            // The plan of the text cache: the ink, its outline and its shadow on the device's pixels, two clear pixels around
            // them. A host that measures for itself draws no shadow.
            const reach = inkReach(style.stroke, native ? undefined : style.shadow), pixelLeft = Math.floor((left - reach.left) * rasterDensity) - 2, pixelTop = Math.floor((top - reach.top) * rasterDensity) - 2, pixelWidth = Math.ceil((right + reach.right) * rasterDensity) + 2 - pixelLeft, pixelHeight = Math.ceil((bottom + reach.bottom) * rasterDensity) + 2 - pixelTop;
            return {
                content: {
                    width: Math.max(advance, right) - Math.min(0, left),
                    height: Math.max(height, bottom) - Math.min(0, top)
                },
                picture: {
                    x: pixelLeft / rasterDensity,
                    y: pixelTop / rasterDensity,
                    width: pixelWidth / rasterDensity,
                    height: pixelHeight / rasterDensity
                },
                pixels: pixelWidth * pixelHeight
            };
        }
        catch {
            return undefined;
        }
    };
    const watched = new Set();
    let looks = 0;
    let labelVisibilityQueued = false;
    // Shown texts keep their words; texts off the stage give theirs back; hidden ones keep theirs while the budget lasts,
    // those last shown first, so that a panel hidden a moment ago shows its words on the frame it is shown again.
    const hidden = [];
    const syncLabelVisibility = () => {
        looks++;
        hidden.length = 0;
        // A text that has ended leaves the set as it is looked at, which a set allows while it is gone through.
        for (const one of watched) {
            const state = one.look();
            if (state === 'shown') {
                one.seen = looks;
                one.keep(true);
            }
            else if (state === 'off')
                one.keep(false);
            else if (state === 'hidden')
                hidden.push(one);
        }
        hidden.sort((a, b) => b.seen - a.seen);
        let kept = 0;
        for (const one of hidden) {
            const pixels = one.pixels(), keep = kept + pixels <= HIDDEN_TEXT_PIXELS;
            if (keep)
                kept += pixels;
            one.keep(keep);
        }
    };
    const prepareLabelVisibility = () => {
        if (labelVisibilityQueued)
            return;
        labelVisibilityQueued = true;
        // A page switch can hide a group and create its replacement in one event turn, before the next frame.
        queueMicrotask(() => {
            labelVisibilityQueued = false;
            if (!disposed())
                syncLabelVisibility();
        });
    };
    const text = (given, o = {}) => {
        made('game.text');
        if (o === null || typeof o !== 'object')
            throw invalid('the options of a text are an object');
        const { size = 24, color = 0xffffff, align = 'left', bold = false } = o;
        const { fontWeight = bold ? 700 : 400, italic = false } = o;
        if (o.retainLastText !== undefined && typeof o.retainLastText !== 'boolean')
            throw invalid('retainLastText is a boolean');
        const retainLastText = o.retainLastText === true;
        const fontFamily = o.fontFamily === undefined ? context.fontFamily() : playFontFamily(o.fontFamily);
        if (!Number.isInteger(fontWeight) || fontWeight < 1 || fontWeight > 1000 || typeof italic !== 'boolean')
            throw invalid('fontWeight is an integer from 1 to 1000, italic is true or false');
        if (!finite(size) || size <= 0 || !colour(color))
            throw invalid('a text has a size above 0 and a colour');
        const { stroke = 0, strokeColor = 0 } = o;
        if (!strokeWidth(stroke) || !colour(strokeColor))
            throw invalid('stroke is a width from 0 to 512 and strokeColor a colour');
        const shadow = textShadow(o.shadow);
        if (o.shadow !== undefined && shadow === undefined)
            throw invalid('shadow is { color } with an alpha from 0 to 1, offsetX and offsetY from -512 to 512, blur from 0 to 128');
        if (align !== 'left' && align !== 'center' && align !== 'right')
            throw invalid("align is 'left', 'center' or 'right'");
        const vertical = o.vertical;
        if (vertical !== undefined &&
            typeof vertical !== 'boolean' &&
            (vertical === null ||
                typeof vertical !== 'object' ||
                (vertical.column !== undefined && !(Number.isInteger(vertical.column) && vertical.column >= 1))))
            throw invalid('vertical is true or { column } with a whole number of characters');
        if (o.baseline !== undefined && o.baseline !== 'top' && o.baseline !== 'middle')
            throw invalid("baseline is 'top' or 'middle'");
        const into = o.layer === undefined || o.layer === 'ui' ? ui : o.layer === 'world' ? world : o.layer;
        if (!(into instanceof Sprite) || into.isDisposed)
            throw invalid("layer is 'ui', 'world' or a sprite");
        const upright = vertical !== undefined && vertical !== false;
        // What the label draws: the words, or their rows when written vertically.
        const drawn = (words) => upright
            ? verticalPlayWords(words, typeof vertical === 'object' ? (vertical.column ?? Infinity) : Infinity)
            : words;
        const locale = o.locale ?? (/[぀-ヿ㐀-鿿가-힯]/.test(String(given)) ? 'zh' : 'en');
        // The words are drawn on pages shared with the game's other texts, so a screen of many short texts takes few of
        // the images a frame may hold.
        let label, rasterActive = true, gone = false, alignRaster = false, wasAligned = false, onceOnStage = false, restyled = false, rasterReleasedAfterFailure = false;
        const round = generation();
        const newRevision = () => {
            const next = pending();
            // A label may be changed or closed without any caller waiting for the old words.
            void next.promise.catch(() => { });
            return next;
        };
        let revision = newRevision();
        let creationFailure;
        let pendingReady;
        const abortRevision = (reason) => {
            const cause = new DOMException(reason, 'AbortError');
            revision.reject(cause);
            revision = newRevision();
            revision.reject(cause);
            pendingReady = undefined;
        };
        const changeRevision = (keepFlight = false) => {
            revision.reject(new DOMException('Text revision was superseded', 'AbortError'));
            revision = newRevision();
            if (!keepFlight)
                pendingReady = undefined;
            if (creationFailure !== undefined)
                revision.reject(creationFailure.cause);
            else if (!rasterActive)
                revision.reject(new DOMException('Text is hidden', 'AbortError'));
        };
        // The text as the end of each frame looks at it; its parts are defined below, once the text is made.
        const watch = {
            look: () => look(),
            keep: next => keep(next),
            pixels() {
                if (measured !== undefined)
                    return measured.pixels;
                const bounds = label?.bounds;
                return bounds === undefined
                    ? 0
                    : Math.ceil(bounds.width * rasterDensity) * Math.ceil(bounds.height * rasterDensity);
            },
            seen: looks
        };
        // The size of drawn words in a look, measured in their font: the box the text takes until a picture of them stands
        // in it.
        const measureNow = (words, look) => measureWords(words, {
            family: fontFamily,
            size: look.size,
            weight: fontWeight,
            italic,
            lineHeight: look.size * (upright ? 1.1 : 1.25),
            locale,
            stroke: look.stroke,
            shadow: look.shadow
        });
        let measured = measureNow(drawn(String(given)), { size, stroke, shadow }), box, boxed;
        // Where the words are placed in the text: by `align` and `baseline`, from the box they are laid out in.
        const offset = (content) => ({
            x: align === 'center' ? -content.width / 2 : align === 'right' ? -content.width : 0,
            y: o.baseline === 'middle' ? -content.height / 2 : 0
        });
        // While the text shows no picture of words, a child that is never drawn stands first in it, where the picture of
        // its words will be, so that the text's width and height, and those of what holds it, are its words' from the
        // start. Out of the text while its words show, so that a text showing its words holds what it always held.
        const fitBox = () => {
            if (gone || node.isDisposed || box?.isDisposed)
                return;
            if (label !== undefined && label.display.visible && label.display.parent === node) {
                if (box?.parent === node)
                    node.removeChild(box);
                return;
            }
            let wanted;
            if (measured?.picture !== undefined) {
                const at = offset(measured.content);
                wanted = { ...measured.picture, x: measured.picture.x + at.x, y: measured.picture.y + at.y };
            }
            if (box === undefined) {
                box = scope.use(new Sprite());
                box.visible = false;
            }
            // `boxed` is what the box holds: nothing when it is made.
            if (wanted !== boxed &&
                (wanted === undefined ||
                    boxed === undefined ||
                    wanted.x !== boxed.x ||
                    wanted.y !== boxed.y ||
                    wanted.width !== boxed.width ||
                    wanted.height !== boxed.height)) {
                boxed = wanted;
                box.graphics.clear();
                if (wanted !== undefined)
                    box.graphics.beginFill(0).drawRect(wanted.x, wanted.y, wanted.width, wanted.height).endFill();
            }
            if (box.parent !== node)
                node.addChildAt(box, 0);
        };
        // The raster's logical origin is on its own texel grid. Middle baselines and centre alignment can move that
        // origin by half a physical pixel, producing inconsistent sampling (notably missing stems at density 1).
        // Snap only the atlas display, in device pixels, not the authored PlayText/layout position. Keep the transform
        // continuous in the world or under rotated/skewed parents. Reapply after scroll, layout or surface size changes.
        let laidOut;
        // The scale of the text on the stage and the place of its origin there, while nothing on the way turns it.
        let scaleX = 1, scaleY = 1, originX = 0, originY = 0;
        // What the place of its picture was worked out from. While that is the same, so is the place.
        let placed;
        const isPlaced = (made) => placed !== undefined &&
            placed.originX === originX &&
            placed.originY === originY &&
            placed.scaleX === scaleX &&
            placed.scaleY === scaleY &&
            placed.bounds === made.bounds &&
            placed.width === browser.frame.width &&
            placed.height === browser.frame.height;
        const position = (made) => {
            const { bounds } = made, { width, height } = browser.frame;
            placed = alignRaster ? { bounds, scaleX, scaleY, originX, originY, width, height } : undefined;
            const at = offset(laidOut ?? bounds);
            let x = at.x, y = at.y;
            if (alignRaster && made.display.numChildren > 0) {
                const picture = made.display.getChildAt(0);
                const lx = x + picture.x, ly = y + picture.y;
                const global = node.localToGlobal(lx, ly);
                const sx = Math.ceil(width * playDensity) / width;
                const sy = Math.ceil(height * playDensity) / height;
                const ax = Math.round(global.x * sx) / sx, ay = Math.round(global.y * sy) / sy;
                if (Math.abs(ax - global.x) > 1e-8 || Math.abs(ay - global.y) > 1e-8) {
                    const local = node.globalToLocal(ax, ay);
                    x += local.x - lx;
                    y += local.y - ly;
                }
            }
            made.display.x = x;
            made.display.y = y;
        };
        // A picture of words that are not the text's now is taken out of it, so it neither shows nor counts in its size.
        const hideLabel = (made) => {
            made.display.visible = false;
            if (made.display.parent === node)
                node.removeChild(made.display);
            fitBox();
        };
        const showLabel = (made) => {
            if (made.display.parent !== node)
                node.addChildAt(made.display, 0);
            // The label's bounds take in an outline and a shadow, which must not move the letters: the letters' own box
            // places them. The label can be a step behind the words of a text that keeps its last ones.
            laidOut =
                node.stroke === 0 && node.shadow === undefined
                    ? undefined
                    : (made.text === drawn(node.text) ? measured : measureNow(made.text, node))?.content;
            position(made);
            made.display.visible = true;
            fitBox();
        };
        const settle = () => {
            if (label === undefined || gone || !rasterActive)
                return;
            const made = label;
            const ready = made.ready;
            if (ready === pendingReady?.ready && revision === pendingReady.revision)
                return;
            const request = { ready, revision };
            pendingReady = request;
            // The retained branch sends one snapshot at a time to the atlas. Setting new words
            // on every animation tick would supersede an in-progress raster indefinitely.
            const advanceQueued = () => {
                const latest = drawn(node.text);
                if (!retainLastText || latest === made.text)
                    return false;
                made.text = latest;
                settle();
                return true;
            };
            const failed = (cause) => {
                if (pendingReady !== request)
                    return;
                pendingReady = undefined;
                if (retainLastText) {
                    hideLabel(made);
                    if (advanceQueued())
                        return;
                    // A failed revision is not a license to keep outdated pixels or a hidden atlas borrow.
                    made.setRasterActive(false);
                    rasterReleasedAfterFailure = true;
                }
                revision.reject(cause);
            };
            void ready
                .then(() => {
                if (gone || pendingReady !== request)
                    return;
                lookNow();
                if (!rasterActive || pendingReady !== request)
                    return;
                showLabel(made);
                pendingReady = undefined;
                if (!advanceQueued())
                    revision.resolve();
            }, failed)
                .catch(failed);
        };
        const removeText = () => {
            if (gone)
                return;
            gone = true;
            abortRevision('Text was removed');
            watched.delete(watch);
            label?.dispose();
            if (box !== undefined && !box.isDisposed)
                box.dispose();
        };
        const node = scope.use(new PlayText(String(given), next => {
            if (gone)
                return;
            const latest = drawn(next);
            measured = measureNow(latest, node);
            const keep = retainLastText && rasterActive && label !== undefined && /\S/u.test(label.text) && /\S/u.test(latest);
            // Preserve the one underlying flight, but reject every superseded public revision as before.
            const defer = keep && pendingReady !== undefined;
            changeRevision(defer);
            if (label === undefined || defer) {
                fitBox();
                return;
            }
            // Strict/action text, empty words, and style changes take the old raster out at once.
            if (!keep)
                hideLabel(label);
            label.text = latest;
            if (rasterReleasedAfterFailure && rasterActive) {
                rasterReleasedAfterFailure = false;
                label.setRasterActive(true);
            }
            settle();
            fitBox();
        }, color, size, style => {
            if (gone)
                return;
            // A colour takes no more room than another.
            if (style.color === undefined && style.strokeColor === undefined)
                measured = measureNow(drawn(node.text), node);
            changeRevision();
            if (label === undefined) {
                restyled = true;
                fitBox();
                return;
            }
            hideLabel(label);
            label.set({
                // A retained text revision may still be queued when a strict style change supersedes it.
                ...(retainLastText && label.text !== drawn(node.text) ? { text: drawn(node.text) } : {}),
                ...labelLook()
            });
            if (rasterReleasedAfterFailure && rasterActive) {
                rasterReleasedAfterFailure = false;
                label.setRasterActive(true);
            }
            settle();
        }, () => revision.promise, removeText, { stroke, strokeColor, shadow }));
        /** The look of the text now, as its label takes it. */
        const labelLook = () => ({
            fontSize: node.size,
            // A column's characters stand one under another, as close as their size.
            ...(upright ? { lineHeight: node.size * 1.1 } : {}),
            color: node.color,
            strokeWidth: node.stroke,
            strokeColor: node.strokeColor,
            shadow: node.shadow
        });
        node.x = finite(o.x) ? o.x : 0;
        node.y = finite(o.y) ? o.y : 0;
        into.addChild(node);
        fitBox();
        /** Where the text stands: shown on the stage, hidden on it, off it after it was on it, or ended. */
        const look = () => {
            if (node.isDisposed || generation() !== round) {
                removeText();
                return 'gone';
            }
            let shown = true, onStage = false, inUi = false, axisAligned = true, wide = 1, high = 1, x = 0, y = 0;
            for (let current = node; current !== undefined; current = current.parent) {
                if (!current.visible || current.alpha === 0)
                    shown = false;
                if (current === ui || current === glass || current === cover)
                    inUi = true;
                if (axisAligned) {
                    const { scaleX: across, scaleY: down } = current;
                    if (current.rotation % 360 !== 0 || current.skewX !== 0 || current.skewY !== 0 || across === 0 || down === 0)
                        axisAligned = false;
                    else {
                        x = (x - current.anchorOffsetX) * across + current.x;
                        y = (y - current.anchorOffsetY) * down + current.y;
                        wide *= across;
                        high *= down;
                    }
                }
                if (current === stage) {
                    onStage = true;
                    break;
                }
            }
            wasAligned = alignRaster;
            alignRaster = inUi && axisAligned;
            scaleX = wide;
            scaleY = high;
            originX = x;
            originY = y;
            if (onStage)
                onceOnStage = true;
            // A text made off the stage is being built to be put on it, and is drawn as a hidden one is.
            return onStage ? (shown ? 'shown' : 'hidden') : onceOnStage ? 'off' : 'hidden';
        };
        const keep = (next) => {
            if (gone)
                return;
            if (rasterActive !== next) {
                rasterActive = next;
                if (next) {
                    changeRevision();
                }
                else {
                    abortRevision('Text is hidden');
                }
                if (label !== undefined) {
                    hideLabel(label);
                    label.setRasterActive(next);
                    if (next)
                        rasterReleasedAfterFailure = false;
                    // Giving the words back ends the outstanding flight and releases the existing raster. Capture
                    // any unsent latest words while inactive, ready for the next reveal.
                    if (!next && retainLastText && label.text !== drawn(node.text))
                        label.text = drawn(node.text);
                }
                if (next)
                    settle();
            }
            if (next &&
                label !== undefined &&
                label.display.visible &&
                (alignRaster ? !isPlaced(label) : wasAligned !== alignRaster))
                position(label);
        };
        /** One text looked at alone: a hidden one keeps what the frame's last look decided for it. */
        const lookNow = () => {
            const state = look();
            if (state === 'shown') {
                watch.seen = looks;
                keep(true);
            }
            else if (state === 'off')
                keep(false);
        };
        const words = node.text;
        watched.add(watch);
        prepareLabelVisibility();
        browser
            .createAtlasLabel({
            text: drawn(words),
            ...labelLook(),
            fontFamily,
            fontWeight,
            italic,
            locale
        })
            .then(made => {
            if (gone || node.isDisposed || generation() !== round) {
                made.dispose();
                removeText();
                return;
            }
            label = made;
            // Out of the text until its words are drawn, so centred words never show at the wrong place first.
            made.display.visible = false;
            made.setRasterActive(rasterActive);
            lookNow();
            if (node.text !== words && !(retainLastText && rasterActive && /\S/u.test(words) && /\S/u.test(node.text)))
                made.text = drawn(node.text);
            // What was set while the words were being made.
            if (restyled)
                made.set({
                    ...(retainLastText && made.text !== drawn(node.text) ? { text: drawn(node.text) } : {}),
                    ...labelLook()
                });
            settle();
        }, cause => {
            // No label exists to retry the request. Preserve the actual failure for later revisions as well.
            if (gone)
                return;
            creationFailure = { cause };
            revision.reject(cause);
        });
        removers.set(node, removeText);
        return node;
    };
    return { text, syncVisibility: syncLabelVisibility };
}
