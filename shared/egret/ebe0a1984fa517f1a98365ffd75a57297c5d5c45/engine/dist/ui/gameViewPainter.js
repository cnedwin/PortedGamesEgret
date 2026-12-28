// SPDX-License-Identifier: Apache-2.0
// The parts of a view of play: what a part is made into, how its description and bindings are checked, how a
// binding is read into it every frame, how it is painted, and the rows of a collection it may hold.
import { EgretError } from '@egret/runtime';
import { boundsOf } from '../internal/stageQueries.js';
import { checkView, planView } from './gameView.js';
/** No area: the bounds of a part that is not on the stage. */
export const EMPTY = Object.freeze({ x: 0, y: 0, width: 0, height: 0 });
/** How far, in stage units, laid-out words may reach past their box before they are clipped: rounding, not words. */
const PARAGRAPH_FIT = 0.001;
const KEYS_OF = {
    panel: ['label', 'disabled', 'visible', 'color', 'tap', 'tapTargetOnly', 'pointerOnly', 'badge'],
    text: ['label', 'text', 'pick', 'format', 'roll', 'retainLastText', 'visible', 'color', 'badge'],
    button: [
        'label',
        'text',
        'pick',
        'format',
        'roll',
        'disabled',
        'visible',
        'color',
        'tap',
        'tapTargetOnly',
        'badge',
        'selected'
    ],
    bar: ['label', 'value', 'visible', 'color'],
    toggle: ['label', 'text', 'checked', 'disabled', 'visible', 'tap', 'tapTargetOnly', 'badge'],
    space: ['visible'],
    image: ['label', 'visible', 'src']
};
/** The parts of every variant a description has: `root` first, then portrait, tablet and tablet upright. */
export function variantsOf(description) {
    return [description.root, description.portrait, description.tablet, description.tabletPortrait].filter((parts) => parts !== undefined);
}
/** The paragraph style of a part laid out as a paragraph, if it is one. */
export const richStyle = (part) => part.type === 'text' || part.type === 'button' ? part.paragraph : undefined;
/** Whether a part, or a part inside it, is laid out as a paragraph. */
export const usesParagraph = (part) => richStyle(part) !== undefined || (part.type === 'panel' && (part.children?.some(usesParagraph) ?? false));
/** Checks a description and its bindings: every bound name is a part, and binds what that part can. */
export function checkBindings(description, bind) {
    const names = checkView(description);
    for (const [name, binding] of Object.entries(bind)) {
        const type = names.get(name);
        if (type === undefined)
            throw new EgretError('UI_VIEW_BINDING_UNKNOWN', {
                cause: name + ' is not a name of the view; it has ' + ([...names.keys()].join(', ') || 'no names')
            });
        if (binding === null || typeof binding !== 'object')
            throw new EgretError('UI_VIEW_BINDING_INVALID', { cause: name + ': a binding is an object' });
        for (const [key, value] of Object.entries(binding)) {
            if (!KEYS_OF[type].includes(key))
                throw new EgretError('UI_VIEW_BINDING_INVALID', {
                    cause: name + ' is a ' + type + ', which binds ' + KEYS_OF[type].join(', ') + ', not ' + key
                });
            const ok = key === 'roll'
                ? typeof value === 'number' && Number.isFinite(value) && value >= 0
                : key === 'pointerOnly' || key === 'tapTargetOnly' || key === 'retainLastText'
                    ? typeof value === 'boolean'
                    : typeof value === 'function';
            if (!ok)
                throw new EgretError('UI_VIEW_BINDING_INVALID', { cause: name + ': ' + key });
        }
        if (binding.text !== undefined && binding.pick !== undefined)
            throw new EgretError('UI_VIEW_BINDING_INVALID', { cause: name + ': text or pick, not both' });
        if (binding.pointerOnly === true && binding.tap === undefined)
            throw new EgretError('UI_VIEW_BINDING_INVALID', { cause: name + ': pointerOnly needs tap' });
        if (binding.tapTargetOnly === true && binding.tap === undefined)
            throw new EgretError('UI_VIEW_BINDING_INVALID', { cause: name + ': tapTargetOnly needs tap' });
    }
    const checkRoles = (part) => {
        const binding = part.name === undefined ? undefined : bind[part.name];
        if (part.type === 'text' && part.paragraph !== undefined && binding?.retainLastText !== undefined)
            throw new EgretError('UI_VIEW_BINDING_INVALID', { cause: part.name + ': retainLastText needs a short text' });
        if (part.type === 'button' && part.role !== 'tab' && binding?.selected !== undefined)
            throw new EgretError('UI_VIEW_BINDING_INVALID', { cause: part.name + ': selected needs a tab role' });
        if (part.type !== 'panel')
            return;
        if (part.role === 'button' && (binding?.tap === undefined || binding.pointerOnly === true))
            throw new EgretError('UI_VIEW_BINDING_INVALID', {
                cause: part.name + ': button role needs a non-pointerOnly tap'
            });
        if (part.role === 'tablist' && (binding?.tap !== undefined || binding?.disabled !== undefined))
            throw new EgretError('UI_VIEW_BINDING_INVALID', {
                cause: part.name + ': tablist is a container; bind tap and disabled on its tabs'
            });
        for (const child of part.children ?? [])
            checkRoles(child);
    };
    for (const parts of variantsOf(description))
        checkRoles(parts);
    return names;
}
/** Checks the options of a view against its description, and gives what the view reads of them. */
export function checkViewRequest(description, options) {
    if (options === null || typeof options !== 'object')
        throw new EgretError('UI_VIEW_BINDING_INVALID', { cause: 'options' });
    const supplied = options.bind ?? {};
    if (supplied === null || typeof supplied !== 'object')
        throw new EgretError('UI_VIEW_BINDING_INVALID', { cause: 'bind' });
    const bind = Object.assign(Object.create(null), supplied);
    const names = checkBindings(description, bind);
    const initialFocus = options.initialFocus;
    if (initialFocus !== undefined) {
        const type = typeof initialFocus === 'string' ? names.get(initialFocus) : undefined;
        const interactive = type === 'button' ||
            type === 'toggle' ||
            (type === 'panel' && bind[initialFocus]?.tap !== undefined && bind[initialFocus]?.pointerOnly !== true);
        if (description.modal !== true || !interactive)
            throw new EgretError('UI_VIEW_BINDING_INVALID', {
                cause: 'initialFocus names a focusable part on a modal view'
            });
    }
    if (options.built !== undefined && typeof options.built !== 'function')
        throw new EgretError('UI_VIEW_BINDING_INVALID', { cause: 'built' });
    const paragraphCache = options.paragraphCache;
    if (paragraphCache === undefined && variantsOf(description).some(usesParagraph))
        throw new EgretError('UI_VIEW_BINDING_INVALID', { cause: 'paragraph parts need a paragraphCache' });
    if (options.gamepad !== undefined && typeof options.gamepad !== 'boolean')
        throw new EgretError('UI_VIEW_BINDING_INVALID', { cause: 'gamepad takes a boolean' });
    for (const key of ['dismiss', 'resume'])
        if (options[key] !== undefined && (description.modal !== true || typeof options[key] !== 'function'))
            throw new EgretError('UI_VIEW_BINDING_INVALID', { cause: key + ' takes a callback on a modal view' });
    return { bind, initialFocus, paragraphCache };
}
/** Set in what `readBinding` gives when the part was shown or hidden. */
export const READ_VISIBILITY = 1;
/** Set in what `readBinding` gives when anything the part draws changed. */
export const READ_CHANGED = 2;
/**
 * Reads one part's binding into the part, with `seconds` for a number rolling to a new value. Gives READ_VISIBILITY
 * and READ_CHANGED, as they apply.
 */
export function readBinding(item, binding, now, seconds, rolls, requestImage) {
    let changed = 0;
    const before = `${item.visible}|${item.disabled}|${item.checked}|${item.value}|${item.color}|${item.text}|${item.badge}`;
    if (binding.badge !== undefined) {
        const value = binding.badge(now);
        item.badge = value === true ? true : typeof value === 'number' && value >= 1 ? Math.floor(value) : false;
    }
    if (binding.visible !== undefined) {
        const visible = binding.visible(now) === true;
        if (item.visible !== visible)
            changed |= READ_VISIBILITY;
        item.visible = visible;
    }
    if (binding.disabled !== undefined)
        item.disabled = binding.disabled(now) === true;
    if (binding.checked !== undefined)
        item.checked = binding.checked(now) === true;
    // Selection describes the tab to assistive technology; its colour remains a separate binding.
    if (binding.selected !== undefined)
        item.selected = binding.selected(now) === true;
    if (binding.value !== undefined) {
        const value = binding.value(now);
        item.value = typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
    }
    if (binding.color !== undefined) {
        const value = binding.color(now);
        item.color = Number.isInteger(value) && value >= 0 && value <= 0xffffff ? value : undefined;
    }
    if (binding.label !== undefined) {
        const label = binding.label(now);
        item.semanticLabel =
            typeof label === 'string' && /\S/u.test(label)
                ? label
                    .slice(0, 1024)
                    .replace(/[\uD800-\uDBFF]$/u, '')
                    .trimEnd() || undefined
                : undefined;
    }
    if (binding.text !== undefined)
        item.text = String(binding.text(now));
    if (binding.src !== undefined)
        requestImage(item, binding.src(now));
    if (binding.pick !== undefined) {
        const target = binding.pick(now);
        const name = item.part.name;
        let roll = rolls.get(name);
        if (typeof target === 'number' && Number.isFinite(target)) {
            if (roll === undefined) {
                roll = { from: target, to: target, shown: target, left: 0 };
                rolls.set(name, roll);
            }
            else if (roll.to !== target) {
                roll.from = roll.shown;
                roll.to = target;
                roll.left = binding.roll ?? 0;
            }
            if (roll.left > 0 && seconds > 0) {
                roll.left = Math.max(0, roll.left - seconds);
                const t = 1 - roll.left / (binding.roll ?? 1);
                const eased = 1 - (1 - t) * (1 - t);
                roll.shown = roll.left === 0 ? roll.to : roll.from + (roll.to - roll.from) * eased;
            }
            else if (roll.left <= 0)
                roll.shown = roll.to;
            const whole = roll.left > 0 ? Math.round(roll.shown) : roll.shown;
            item.text = binding.format !== undefined ? String(binding.format(whole)) : String(Math.round(whole));
        }
    }
    const after = `${item.visible}|${item.disabled}|${item.checked}|${item.value}|${item.color}|${item.text}|${item.badge}`;
    if (after !== before)
        changed |= READ_CHANGED;
    return changed;
}
/** How wide a part's border is drawn: no wider than half the part. */
export function borderWidth({ part, rect }) {
    return Math.min(part.border?.width ?? 0, rect.width / 2, rect.height / 2);
}
/** Fits a part's picture inside its border, at its middle. */
export function placeImage(item) {
    if (item.image === undefined)
        return;
    const { width, height } = item.rect;
    const border = borderWidth(item);
    const source = boundsOf(item.image);
    // The cover fits inside the same edge used by the border paint.
    const scale = source.width > 0 && source.height > 0
        ? Math.min((width - border * 2) / source.width, (height - border * 2) / source.height)
        : 0;
    item.image.visible = scale > 0;
    item.image.x = width / 2;
    item.image.y = height / 2;
    item.image.scaleX = item.image.scaleY = scale;
}
/** Draws the parts of one view: their shapes, words, paragraphs, pictures and dots. */
export function createViewPainter(context) {
    const { game } = context;
    const colourOf = (part, item) => {
        const skin = context.skin();
        if (part.type === 'panel' && item.disabled && context.hasAction(item))
            return skin.disabled;
        if (item.color !== undefined)
            return item.color;
        if (part.type === 'button')
            return item.disabled ? skin.disabled : (part.color ?? skin.button);
        if (part.type === 'bar')
            return part.color ?? skin.accent;
        if (part.type === 'panel')
            return part.color ?? skin.panel;
        if (part.type === 'text')
            return part.color ?? skin.text;
        return skin.text;
    };
    const requestImage = (item, address) => {
        if (address !== undefined && typeof address !== 'string')
            throw new EgretError('UI_VIEW_BINDING_INVALID', {
                cause: item.part.name + ': src takes an address or undefined'
            });
        const src = address === '' ? undefined : address;
        if (item.imageRevision !== undefined && item.imageSrc === src)
            return;
        const revision = (item.imageRevision ?? 0) + 1;
        item.imageRevision = revision;
        item.imageSrc = src;
        item.cancelImage?.();
        item.cancelImage = undefined;
        if (src === undefined) {
            if (item.image !== undefined)
                game.remove(item.image);
            item.image = undefined;
            return;
        }
        const current = () => !context.ended() && context.made().includes(item) && item.imageRevision === revision;
        item.cancelImage = context.queueImage(() => game.image(src, { layer: item.node }).then(image => {
            if (!current()) {
                game.remove(image);
                return;
            }
            const previous = item.image;
            item.image = image;
            placeImage(item);
            if (previous !== undefined)
                game.remove(previous);
        }, cause => {
            if (current())
                context.failed(cause);
        }));
    };
    /**
     * Clips a paragraph to its box only while the words it shows are laid out past it: more lines than the box is tall,
     * or a line wider than it. A clip of its own would part its draw from the draws beside it, which could otherwise be
     * drawn together, and give every edge of it a test; the clips of the panels round it still apply. The decision follows
     * the words shown now, which stay until those of a new request are laid out.
     */
    const clipParagraph = (paragraph, width, height) => {
        const metrics = paragraph.text.getStatus().metrics;
        const over = metrics !== undefined &&
            (metrics.height > height + PARAGRAPH_FIT || metrics.lines.some(line => line.width > width + PARAGRAPH_FIT));
        const clip = paragraph.box.clipRect;
        if (!over) {
            if (clip !== undefined)
                paragraph.box.clipRect = undefined;
        }
        else if (clip === undefined || clip.x !== 0 || clip.y !== 0 || clip.width !== width || clip.height !== height)
            paragraph.box.clipRect = { x: 0, y: 0, width, height };
    };
    const paintParagraph = (item) => {
        const { paragraph, part, rect } = item;
        if (part.type !== 'text' && part.type !== 'button')
            return;
        const style = part.paragraph;
        if (paragraph === undefined || style === undefined)
            return;
        const button = part.type === 'button';
        const at = button ? Math.min(8, rect.width / 2) : 0;
        const y = button ? Math.min(rect.height, Math.ceil((part.size ?? Math.round(context.skin().size * 0.9)) + 12)) : 0;
        const width = rect.width - at * 2;
        const height = rect.height - y;
        paragraph.box.x = at;
        paragraph.box.y = y;
        paragraph.box.visible = width >= 1 && height > 0;
        if (!paragraph.box.visible) {
            paragraph.key = undefined;
            return;
        }
        clipParagraph(paragraph, width, height);
        const text = button ? part.description : item.text;
        const size = button ? Math.ceil((part.size ?? context.skin().size) * 0.72) : (part.size ?? context.skin().size);
        const color = button ? (part.textColor ?? context.skin().buttonText) : colourOf(part, item);
        const density = style.density ?? 1;
        const key = JSON.stringify([text, size, color, width, density]);
        if (key === paragraph.key)
            return;
        paragraph.key = key;
        paragraph.text.setRequest({
            ...style,
            text,
            width,
            fontSize: size,
            direction: style.direction ?? 'ltr',
            locale: style.locale ?? 'en',
            textAlign: !button && part.type === 'text' ? (part.align ?? 'left') : 'center',
            fillColor: color,
            density
        });
        void paragraph.text.prepare().then(() => {
            // The words now shown were laid out for this request: clip them if they reach past the box they are in now.
            if (context.ended() ||
                paragraph.text.isDisposed ||
                paragraph.key !== key ||
                item.paragraph !== paragraph ||
                !context.made().includes(item))
                return;
            try {
                paintParagraph(item);
            }
            catch (cause) {
                context.failed(cause);
            }
        }, cause => {
            if (!(cause instanceof EgretError && cause.code === 'PARAGRAPH_STALE') &&
                !context.ended() &&
                !paragraph.text.isDisposed &&
                paragraph.key === key)
                context.failed(cause);
        });
    };
    const paint = (item) => {
        const { part, node, rect } = item, skin = context.skin(), g = node.graphics, r = skin.radius;
        g.clear();
        node.hitArea = { x: 0, y: 0, width: rect.width, height: rect.height };
        if (part.type === 'panel' && (part.card === true || part.color !== undefined || item.color !== undefined))
            g.beginFill(colourOf(part, item), part.alpha ?? skin.panelAlpha)
                .drawRoundRect(0, 0, rect.width, rect.height, r * 2)
                .endFill();
        if (part.type === 'button')
            g.beginFill(colourOf(part, item))
                .drawRoundRect(0, 0, rect.width, rect.height, r * 2)
                .endFill();
        if (part.type === 'bar') {
            g.beginFill(skin.track)
                .drawRoundRect(0, 0, rect.width, rect.height, Math.min(r * 2, rect.height))
                .endFill();
            const fill = Math.max(0, Math.min(1, item.value)) * rect.width;
            if (fill > 0)
                g.beginFill(colourOf(part, item))
                    .drawRoundRect(0, 0, fill, rect.height, Math.min(r * 2, rect.height, fill))
                    .endFill();
        }
        if (part.type === 'toggle') {
            const h = Math.min(rect.height * 0.7, 30), w = h * 1.8, x = rect.width - w, y = (rect.height - h) / 2;
            g.beginFill(item.disabled ? skin.disabled : item.checked ? skin.accent : skin.track)
                .drawRoundRect(x, y, w, h, h)
                .endFill()
                .beginFill(0xffffff)
                .drawCircle(item.checked ? x + w - h / 2 : x + h / 2, y + h / 2, h / 2 - 3)
                .endFill();
        }
        if (part.border !== undefined) {
            const { width, height } = rect;
            const edge = borderWidth(item);
            if (edge > 0) {
                g.beginFill(part.border.color)
                    .drawRect(0, 0, width, edge)
                    .drawRect(0, height - edge, width, edge)
                    .drawRect(0, edge, edge, height - edge * 2)
                    .drawRect(width - edge, edge, edge, height - edge * 2)
                    .endFill();
            }
        }
        const words = item.words;
        if (words !== undefined) {
            words.text = item.text;
            if (part.type === 'button') {
                words.x = rect.width / 2;
                words.color = part.textColor ?? skin.buttonText;
            }
            else if (part.type === 'text') {
                words.x = part.align === 'center' ? rect.width / 2 : part.align === 'right' ? rect.width : 0;
                words.color = colourOf(part, item);
            }
            else
                words.x = 0;
            words.y =
                part.type === 'button' && part.description !== undefined
                    ? Math.min(rect.height / 2, (part.size ?? Math.round(skin.size * 0.9)) / 2 + 6)
                    : rect.height / 2;
            if (part.type === 'toggle')
                words.alpha = item.disabled ? 0.5 : 1;
        }
        paintParagraph(item);
        placeImage(item);
        node.visible = item.visible;
        if (item.dot !== undefined) {
            const { node: dot, words: count } = item.dot;
            dot.visible = item.badge !== false;
            if (item.badge !== false) {
                const label = item.badge === true ? '' : item.badge > 99 ? '99+' : String(item.badge), h = label === '' ? 12 : 20, w = label === '' ? 12 : Math.max(20, label.length * 8 + 10);
                dot.x = rect.width - w / 2 - 2;
                dot.y = 2 - h / 4;
                dot.graphics
                    .clear()
                    .beginFill(0xef4444)
                    .drawRoundRect(-w / 2, -h / 2, w, h, h)
                    .endFill();
                count.text = label;
                count.x = 0;
                count.y = 0;
            }
        }
    };
    const attachParagraph = (item, node) => {
        const owner = context.paragraphScope();
        const box = game.sprite(undefined, node);
        void context
            .paragraphModule()
            .then(({ createParagraph }) => {
            if (context.ended() || !context.made().includes(item) || owner.state !== 'open')
                return;
            const text = createParagraph(game.engine, owner, context.paragraphCache);
            box.addChild(text);
            item.paragraph = { box, text, key: undefined };
            paintParagraph(item);
        })
            .catch(cause => {
            if (!context.ended() && context.made().includes(item))
                context.failed(cause);
        });
    };
    return { paint, requestImage, attachParagraph };
}
/** Where a part's descendants end: plans are pre-order, so they follow it, one after another. */
export function endOf(p, at) {
    let end = at + 1;
    while (end < p.parts.length && p.parts[end].parent >= at)
        end++;
    return end;
}
/** The names of the rows of a collection and of everything in them; a row needs a name. */
function rowNames(children) {
    const names = new Set();
    const collect = (part) => {
        if (part.name !== undefined)
            names.add(part.name);
        if (part.type === 'panel')
            for (const child of part.children ?? [])
                collect(child);
    };
    for (const child of children) {
        if (child?.name === undefined)
            throw new EgretError('UI_VIEW_BINDING_INVALID', { cause: 'collection rows need stable names' });
        collect(child);
    }
    return names;
}
/** The panel of a name, anywhere in a variant. */
function collectionPanel(root, name) {
    if (root.type !== 'panel')
        return undefined;
    if (root.name === name)
        return root;
    for (const child of root.children ?? []) {
        const result = collectionPanel(child, name);
        if (result !== undefined)
            return result;
    }
    return undefined;
}
/** A variant with the children of one panel replaced; what does not change stays the same object. */
function withChildren(root, name, children) {
    if (root.type !== 'panel')
        return root;
    if (root.name === name)
        return { ...root, children };
    const nested = root.children?.map(child => withChildren(child, name, children));
    return nested === undefined || nested.every((child, index) => child === root.children[index])
        ? root
        : { ...root, children: nested };
}
/** Whether two descriptions say the same. They are data: the order of their properties does not count. */
function sameDescription(a, b) {
    if (Object.is(a, b))
        return true;
    if (a === null ||
        b === null ||
        typeof a !== 'object' ||
        typeof b !== 'object' ||
        Array.isArray(a) !== Array.isArray(b))
        return false;
    const left = a, right = b;
    const keys = Object.keys(left);
    return (keys.length === Object.keys(right).length &&
        keys.every(key => Object.hasOwn(right, key) && sameDescription(left[key], right[key])));
}
/** Whether two bindings bind the same keys, functions where functions were. */
function compatibleBindings(before, after) {
    const a = before ?? {}, b = after ?? {};
    const keys = Object.keys(a);
    return (keys.length === Object.keys(b).length &&
        keys.every(key => (typeof a[key] === 'function' ? typeof b[key] === 'function' : a[key] === b[key])));
}
/**
 * Checks a replacement of the rows of the collection panel `name` and plans the view with it. A row whose part, size
 * and bindings did not change keeps its made parts. Nothing of the view changes here.
 */
export function prepareRowReplacement(current, name, children, replacement) {
    const description = current.description;
    const original = collectionPanel(description.root, name);
    if (original === undefined)
        throw new EgretError('UI_VIEW_BINDING_INVALID', { cause: name + ': expected a named panel' });
    const oldNames = rowNames(original.children ?? []);
    for (const parts of variantsOf(description).slice(1)) {
        const other = collectionPanel(parts, name);
        const otherNames = other === undefined ? undefined : rowNames(other.children ?? []);
        if (otherNames === undefined ||
            otherNames.size !== oldNames.size ||
            [...oldNames].some(key => !otherNames.has(key)))
            throw new EgretError('UI_VIEW_VARIANT_MISMATCH', {
                cause: name + ': collection descendants must belong to the same panel in every variant'
            });
    }
    const nextDescription = {
        ...description,
        root: withChildren(description.root, name, children),
        ...(description.portrait === undefined ? {} : { portrait: withChildren(description.portrait, name, children) }),
        ...(description.tablet === undefined ? {} : { tablet: withChildren(description.tablet, name, children) }),
        ...(description.tabletPortrait === undefined
            ? {}
            : { tabletPortrait: withChildren(description.tabletPortrait, name, children) })
    };
    // Validate shape, size, depth and globally unique names before traversing supplied rows.
    checkView(nextDescription);
    const newNames = rowNames(children), nextBind = Object.create(null);
    for (const [key, binding] of Object.entries(current.bind))
        if (!oldNames.has(key) || (replacement === undefined && newNames.has(key)))
            nextBind[key] = binding;
    if (replacement !== undefined)
        for (const [key, binding] of Object.entries(replacement)) {
            if (!newNames.has(key))
                throw new EgretError('UI_VIEW_BINDING_UNKNOWN', { cause: key + ' is outside the replacement rows' });
            nextBind[key] = binding;
        }
    checkBindings(nextDescription, nextBind);
    if (current.paragraphCache === undefined && variantsOf(nextDescription).some(usesParagraph))
        throw new EgretError('UI_VIEW_BINDING_INVALID', { cause: 'paragraph parts need a paragraphCache' });
    const nextPlan = planView(nextDescription, current.frame());
    const oldPlan = current.plan, oldMade = current.made, oldBind = current.bind;
    const at = oldPlan.names.get(name), nextAt = nextPlan.names.get(name);
    if (nextAt !== at || nextPlan.variant !== oldPlan.variant)
        throw new EgretError('UI_VIEW_BINDING_INVALID', { cause: 'arrange the view before replacing rows' });
    const oldEnd = endOf(oldPlan, at), nextEnd = endOf(nextPlan, at);
    const reuse = new Map();
    for (let i = 0; i <= at; i++)
        reuse.set(i, oldMade[i]);
    for (let i = nextEnd; i < nextPlan.parts.length; i++)
        reuse.set(i, oldMade[oldEnd + i - nextEnd]);
    for (let i = at + 1; i < nextEnd;) {
        const planned = nextPlan.parts[i], end = endOf(nextPlan, i);
        const old = oldPlan.names.get(planned.part.name);
        if (old !== undefined &&
            oldPlan.parts[old].parent === at &&
            endOf(oldPlan, old) - old === end - i &&
            sameDescription(oldPlan.parts[old].part, planned.part)) {
            let stable = true;
            for (let n = i; n < end; n++) {
                const key = nextPlan.parts[n].part.name;
                if (key !== undefined && !compatibleBindings(oldBind[key], nextBind[key]))
                    stable = false;
            }
            if (stable)
                for (let n = i; n < end; n++)
                    reuse.set(n, oldMade[old + n - i]);
        }
        i = end;
    }
    return {
        description: nextDescription,
        bind: nextBind,
        plan: nextPlan,
        at,
        oldEnd,
        nextEnd,
        oldNames,
        newNames,
        reuse
    };
}
/** The role a named part has in a view's semantic tree. */
export function semanticRoleOf(part) {
    const type = part.type;
    return type === 'panel'
        ? part.type === 'panel'
            ? (part.role ?? 'group')
            : 'group'
        : type === 'text'
            ? 'text'
            : type === 'button'
                ? part.type === 'button'
                    ? (part.role ?? 'button')
                    : 'button'
                : type === 'bar'
                    ? 'progressbar'
                    : type === 'image'
                        ? 'image'
                        : 'switch';
}
/** The semantic id of a planned part's nearest named panel, or the view's own id when it has none. */
export function semanticParentOf(parts, planned, id) {
    let parent = id;
    for (let at = planned.parent; at >= 0; at = parts[at].parent) {
        const above = parts[at].part;
        if (above.name !== undefined) {
            parent = id + ':' + above.name;
            break;
        }
    }
    return parent;
}
/**
 * What a view's semantic tree reads of one named part, from what the view knows of it: its place on the stage, whether
 * it is hidden, takes input or holds the focus, and, for a group, whether it is disabled.
 */
export function describeSemanticPart(role, name, item, rect, hidden, enabled, focused, groupDisabled) {
    const label = item.semanticLabel ?? item.part.label;
    const base = { bounds: rect ?? EMPTY, hidden, focused };
    if (role === 'group')
        return { ...base, name: label ?? name, disabled: groupDisabled };
    if (role === 'tablist')
        return { ...base, name: label ?? name };
    if (role === 'image') {
        const imageLabel = item.part.type === 'image' ? item.part.label : undefined;
        const imageName = label ?? imageLabel;
        return { ...base, name: imageName ?? '', hidden: hidden || !imageName };
    }
    if (role === 'progressbar')
        return { ...base, name: label ?? name, range: { now: Math.round(item.value * 100), min: 0, max: 100 } };
    if (role === 'switch')
        return { ...base, name: label ?? item.text, checked: item.checked, disabled: !enabled };
    if (role === 'button' || role === 'tab') {
        const selected = role === 'tab' ? { selected: item.selected } : {};
        if (item.part.type === 'panel')
            return { ...base, name: label ?? name, disabled: !enabled };
        if (item.semanticLabel !== undefined)
            return { ...base, ...selected, name: item.semanticLabel, disabled: !enabled };
        const detail = item.part.type === 'button' ? item.part.description?.replace(/\s+/gu, ' ').trim() : '';
        // Preserve the title and keep its optional detail within the semantic name limit.
        const detailLimit = 1024 - item.text.length - 2;
        const suffix = detailLimit > 0
            ? detail
                ?.slice(0, detailLimit)
                .replace(/[\uD800-\uDBFF]$/u, '')
                .trimEnd()
            : '';
        return { ...base, ...selected, name: suffix ? item.text + '. ' + suffix : item.text, disabled: !enabled };
    }
    // Optional noninteractive text has no semantic content while blank.
    // Retain an explicit accessible label, and keep interactive names strict.
    const textName = label ?? item.text;
    return { ...base, name: textName, hidden: hidden || !/\S/u.test(textName) };
}
/**
 * Whether a text part keeps its last words on screen while new ones are prepared: as its binding says, or, with a
 * `pick` binding, unless a button, a toggle or a tapped panel holds it. A paragraph does not.
 */
export function retainsLastText(planned, plan, bind) {
    const { part } = planned;
    const textBinding = part.name === undefined ? undefined : bind[part.name];
    if (part.type !== 'text' || part.paragraph !== undefined)
        return false;
    if (textBinding?.retainLastText !== undefined)
        return textBinding.retainLastText;
    if (textBinding?.pick === undefined)
        return false;
    for (let at = planned.parent; at >= 0; at = plan.parts[at].parent) {
        const ancestor = plan.parts[at].part;
        if (ancestor.type === 'button' ||
            ancestor.type === 'toggle' ||
            (ancestor.type === 'panel' && ancestor.name !== undefined && bind[ancestor.name]?.tap !== undefined))
            return false;
    }
    return true;
}
/**
 * The options of the words a text, a button or a toggle draws on `layer`, or undefined for a part that draws none.
 * `retain` is asked only of a text.
 */
export function partTextOptions(part, layer, skin, retain) {
    return (part.type === 'text' && part.paragraph === undefined) || part.type === 'button' || part.type === 'toggle'
        ? {
            layer,
            size: part.size ?? (part.type === 'text' ? skin.size : Math.round(skin.size * 0.9)),
            align: part.type === 'button' ? 'center' : part.type === 'text' ? (part.align ?? 'left') : 'left',
            baseline: 'middle',
            ...(part.type === 'text' ? { retainLastText: retain() } : {}),
            ...(part.type === 'text' && part.bold !== undefined ? { bold: part.bold } : {}),
            ...(part.type === 'button' ? { bold: true } : {}),
            ...(part.fontFamily !== undefined ? { fontFamily: part.fontFamily } : {}),
            ...(part.fontWeight !== undefined ? { fontWeight: part.fontWeight } : {}),
            ...(part.italic !== undefined ? { italic: part.italic } : {})
        }
        : undefined;
}
/** A part as it is made, before any binding is read: what its description says, inside its container. */
export function newMade(planned, plan, node, scroll, container, words, text) {
    const { part } = planned;
    return {
        part,
        node,
        scroll,
        scrollParent: container?.scroll === undefined ? container?.scrollParent : container,
        words,
        paragraph: undefined,
        image: undefined,
        rect: relative(planned.rect, planned.parent < 0 ? undefined : plan.parts[planned.parent].rect),
        visible: part.visible ?? true,
        disabled: false,
        checked: part.type === 'toggle' ? (part.checked ?? false) : false,
        selected: part.type === 'button' && part.role === 'tab' ? (part.selected ?? false) : false,
        value: part.type === 'bar' ? (part.value ?? 1) : 0,
        color: undefined,
        text,
        semanticLabel: undefined,
        badge: false,
        dot: undefined,
        focusMark: undefined
    };
}
/** The red dot of a part with a `badge` binding: a sprite on the part, and the number on it. */
export function makeBadge(game, node) {
    const dot = game.sprite(undefined, node);
    return {
        node: dot,
        words: game.text('', {
            layer: dot,
            size: 13,
            align: 'center',
            baseline: 'middle',
            bold: true,
            color: 0xffffff
        })
    };
}
/** A rectangle measured from the corner of the one it is in. */
export function relative(rect, parent) {
    return parent === undefined
        ? rect
        : { x: rect.x - parent.x, y: rect.y - parent.y, width: rect.width, height: rect.height };
}
