// SPDX-License-Identifier: Apache-2.0
// How words fill lines: their fonts, their widths and where a line breaks. Nothing here draws or touches a stage.
import { said } from './part.js';
const NAMES = { '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'", '&amp;': '&' };
/** Reads words with marks: b, i, u, font (color, size, stroke, strokecolor), a (href) and br. */
export function textRuns(markup) {
    const runs = [], open = [{}];
    for (const [piece, close, tag, marks = ''] of markup.matchAll(/<(\/?)(\w+)([^>]*)>|[^<]+|</g)) {
        const look = open[open.length - 1];
        if (tag === undefined || tag === 'br')
            runs.push({ ...look, text: tag ? '\n' : piece.replace(/&\w+;/g, name => NAMES[name] ?? name) });
        else if (close)
            open.length > 1 && open.pop();
        else {
            const given = new Map([...marks.matchAll(/(\w+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"']+))/g)].map(m => [m[1], m[2] ?? m[3] ?? m[4]]));
            // What is no number, as the name of a colour, is left out.
            const number = (mark, name) => {
                const value = Number(given.get(mark)?.replace('#', '0x') || NaN);
                return Number.isNaN(value) ? {} : { [name]: value };
            };
            open.push({
                ...look,
                ...((tag === 'b' || given.get('bold') === 'true') && { bold: true }),
                ...((tag === 'i' || given.get('italic') === 'true') && { italic: true }),
                ...(tag === 'u' && { underline: true }),
                ...number('color', 'color'),
                ...number('size', 'size'),
                ...number('stroke', 'stroke'),
                ...number('strokecolor', 'strokeColor'),
                ...(given.has('href') && { link: given.get('href').replace(/^event:/, '') })
            });
        }
    }
    return runs;
}
const pens = new Map(), drops = new WeakMap();
/** The style as a CSS font. */
export const fontOf = (style, { family }) => `${style.italic ? 'italic ' : ''}${style.bold ? 'bold ' : ''}${style.size}px ${family}`;
/** Measures words as a canvas draws them: in the same font and the same language. */
const onCanvas = (text, font, locale, baseline) => {
    let pen = pens.get(locale);
    if (pen === undefined) {
        const canvas = document.createElement('canvas');
        // Browsers that do not know it for the pen take it from the canvas.
        canvas.lang = locale;
        pens.set(locale, (pen = Object.assign(canvas.getContext('2d'), { lang: locale })));
    }
    pen.font = font;
    pen.textBaseline = baseline;
    return pen.measureText(text);
};
/** The width of words. */
export const widthOf = (text, font, { locale, measure = onCanvas }) => measure(text, font, locale, 'alphabetic').width;
/** How far the line on which letters stand lies below the middle of their font. */
export function dropOf(font, { locale, measure = onCanvas }, size) {
    const key = `${locale} ${font}`;
    let known = drops.get(measure);
    if (known === undefined)
        drops.set(measure, (known = new Map()));
    let drop = known.get(key);
    if (drop === undefined) {
        drop =
            measure('H', font, locale, 'alphabetic').actualBoundingBoxAscent -
                measure('H', font, locale, 'middle').actualBoundingBoxAscent;
        if (!Number.isFinite(drop))
            drop = size * 0.36;
        known.set(key, drop);
    }
    return drop;
}
/** What never begins a line, and what always may. Elsewhere a line breaks where a Latin word begins or ends. */
const NEVER = /[\d!),.:?\]}…”、。，！）》】]/, ALWAYS = /[\s\u00bf-\u1fff\u2c00-\ud7ff]/;
/** Cuts words into the pieces between which a line may break. */
function piecesOf(text, wordWrap, never = NEVER) {
    if (!wordWrap)
        return [...text];
    const pieces = [text.charAt(0)];
    for (let i = 1; i < text.length; i++) {
        const next = text[i];
        if (!never.test(next) && (ALWAYS.test(next) || /\w/.test(next) !== /\w/.test(text[i - 1])))
            pieces.push(next);
        else
            pieces[pieces.length - 1] += next;
    }
    return pieces;
}
/** Words longer than this are drawn in pieces, as in a line that runs across the screen: one drawing can only be so wide. */
const LONGEST = 800;
/** Cuts a stretch into pieces that can be drawn, after a word where one ends soon. */
function cut({ text, width, x, at, style }, face) {
    const each = Math.ceil(([...text].length * LONGEST) / width), font = fontOf(style, face);
    let before = '';
    return text.match(new RegExp(`.{${each}}(?:\\S{0,20}\\s)?|.+`, 'gsu')).map(words => {
        const from = widthOf(before, font, face), piece = { text: words, x: x + from, at: at + before.length, style };
        before += words;
        return { ...piece, width: widthOf(before, font, face) - from };
    });
}
/** Breaks words into lines, held to a width if one is given. Nothing is drawn. */
export function planText(options, face, room = Infinity) {
    const { size = 30, color = 0xffffff, bold = false, italic = false, stroke = 0, strokeColor = 0 } = options, { underline = false, text = '', lineSpacing = 0, wordWrap = false } = options, lines = [];
    let line, at = 0;
    const begin = (height) => void lines.push((line = { y: 0, height, width: 0, parts: [] }));
    const put = (words, width, style) => {
        const last = line.parts[line.parts.length - 1];
        if (last?.style === style) {
            last.text += words;
            last.width += width;
        }
        else if (words !== '')
            line.parts.push({ text: words, x: line.width, width, at, style });
        line.width += width;
        at += words.length;
    };
    begin(0);
    for (const run of typeof text === 'object' ? text : [String(text)]) {
        const { text: given, ...own } = typeof run === 'string' ? { text: run } : run, style = { size, color, bold, italic, stroke, strokeColor, underline, ...said(own) }, font = fontOf(style, face);
        given.split('\n').forEach((words, index) => {
            if (index > 0) {
                begin(style.size);
                at++;
            }
            for (let rest = words;; begin(style.size)) {
                // Larger letters raise the line on which they begin, even when none of them fits on it.
                line.height = Math.max(line.height, style.size);
                const whole = widthOf(rest, font, face);
                if (line.width + whole <= room)
                    return put(rest, whole, style);
                let pieces = piecesOf(rest, wordWrap, face.neverFirst), taken = 0;
                // A word longer than a line is cut anywhere.
                if (line.width === 0 && widthOf(pieces[0], font, face) > room)
                    pieces = [...pieces[0]];
                for (const piece of pieces) {
                    const width = widthOf(piece, font, face);
                    if (line.width + width > room && line.width > 0)
                        break;
                    put(piece, width, style);
                    taken += piece.length;
                }
                // The spaces at which a line breaks are not seen.
                const left = rest.slice(taken);
                rest = left.replace(/^ +/, '');
                at += left.length - rest.length;
                if (rest === '')
                    return;
            }
        });
    }
    let y = 0;
    for (const one of lines) {
        one.y = y;
        one.parts = one.parts.flatMap(part => (part.width > LONGEST ? cut(part, face) : part));
        y += one.height + lineSpacing;
    }
    // No words take no room.
    if (at === 0)
        return { lines: [], width: 0, height: 0 };
    return { lines, width: Math.max(...lines.map(one => one.width)), height: y - lineSpacing };
}
