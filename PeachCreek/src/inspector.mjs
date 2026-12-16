import { Bitmap } from '@egret/engine';
import { getLanguage, t } from './i18n.mjs';

const INK = 0x293b38;
const JADE = 0x345d4d;
const SOFT = 0x586e65;
const RED = 0x9c493b;
const PAPER = 0xfcf7eb;
const LINE = 0xdbceb5;
const SCALE = 0.75;

const measure = document.createElement('canvas').getContext('2d');
const breaks = new Map();

/** Canvas text metrics keep English words together and allow breaks between Chinese words. */
export function wrapText(value, width, size, bold = false) {
  const words = String(value ?? '');
  if (!words || !measure) return [words];
  const language = getLanguage();
  if (!breaks.has(language)) breaks.set(language, new Intl.Segmenter(language, { granularity: 'word' }));
  measure.font = (bold ? '700 ' : '') + size + 'px sans-serif';
  return words.split('\n').flatMap((paragraph) => {
    const lines = [];
    let current = '';
    // Attach closing punctuation to the previous word before measuring the line.
    const units = [];
    for (const { segment } of breaks.get(language).segment(paragraph)) {
      if (units.length && /^[，。！？、；：）》」』…,.!?;:]+$/u.test(segment)) units[units.length - 1] += segment;
      else units.push(segment);
    }
    for (const segment of units) {
      if (current && measure.measureText(current + segment).width > width) {
        lines.push(current.trimEnd());
        current = segment.trimStart();
      } else current += segment;
    }
    lines.push(current.trimEnd());
    return lines;
  });
}

/** Localized county content and its rule callbacks are independent of the layout. */
export function part(type, props = {}, ...children) {
  return { type, ...props, children: children.filter((value) => value != null && value !== false) };
}

const paper = { radius: 7, border: LINE };
const child = (type, x, y, w, h, options = {}) => ({ type, x, y, w, h, ...options });
const background = (x, y, w, h, color, options = {}) => child('panel', x, y, w, h, { color, card: paper, ...options });

function parchment(node, { w, h }) {
  const inset = 5 * SCALE;
  node.graphics.clear().lineStyle(SCALE, 0xa78c60)
    .beginFill(PAPER).drawRoundRect(0, 0, w, h, 14 * SCALE).endFill()
    .lineStyle(SCALE, 0xc8b189).drawRoundRect(inset, inset, w - inset * 2, h - inset * 2, 6 * SCALE);
}

function wordsOf(entry) {
  return String(entry.text ?? entry.children.map(wordsOf).join(' '));
}

function layout(parts, width, compact, imageFor, allowPointer, touch, tall) {
  const items = [];
  let actionIndex = 0, artIndex = 0, textIndex = 0;
  const font = compact ? 22 : 16;
  function text(value, x, y, w, { size = font, color = INK, bold = false, align = 'left', name = 'sheet-text-' + ++textIndex, role, semantic = true } = {}) {
    const lines = wrapText(value, w - 4, size, bold), h = Math.ceil(size * 1.38);
    lines.forEach((line, i) => items.push(child('text', x, y + h * i, w, h, {
      ...(i === 0 && semantic ? { name, role, label: String(value) } : {}),
      text: line, color, size, bold, align
    })));
    return h * lines.length;
  }
  function action(entry, x, y, w) {
    const { appearance = '', name = 'sheet-action-' + ++actionIndex, disabled, pressed } = entry;
    const style = appearance.includes('primary')
      ? { color: RED, textColor: 0xfff8ef }
      : appearance.includes('jade') || pressed ? { color: 0xe3ecdf, textColor: JADE } : { color: 0xfffdf5, textColor: INK };
    const contentWidth = w - 20;
    const first = entry.children[0];
    const heading = first ? wordsOf(first) : wordsOf(entry);
    const notes = entry.children.slice(1).map((line) => ({ text: wordsOf(line), color: line.appearance === 'planScore' ? JADE : style.textColor }))
      .filter(({ text }) => text);
    const position = items.length;
    const linesH = text(heading, x + 10, y + 6, contentWidth, { color: style.textColor, bold: true, size: compact ? 22 : 17, semantic: false });
    let contentH = linesH;
    for (const note of notes) contentH += text(note.text, x + 10, y + 7 + contentH, contentWidth, { color: note.color, size: compact ? 20 : 14, semantic: false });
    const h = Math.max(touch, contentH + 15);
    if (h > contentH + 15) for (const item of items.slice(position)) item.y += (h - contentH - 15) / 2;
    if (disabled) for (const item of items.slice(position)) item.alpha = 0.58;
    items.splice(position, 0, child('button', x, y, w, h, {
      name, text: '', label: [heading, ...notes.map((note) => note.text)].join(' · '), ...style, disabled, selected: pressed,
      card: paper, action: (event) => { if (allowPointer(event)) entry.action?.(); },
      onDisabledTap: entry.onDisabledTap ? (event) => { if (allowPointer(event)) entry.onDisabledTap(); } : undefined
    }));
    return h;
  }
  function flow(entries, x, y, w, gap = 6) {
    let next = y;
    for (const entry of entries) next += render(entry, x, next, w) + gap;
    return entries.length ? next - y - gap : 0;
  }
  function section(entry, x, y, w, inset, color) {
    const index = items.length;
    const height = flow(entry.children, x + inset, y + inset, w - inset * 2) + inset * 2;
    items.splice(index, 0, background(x, y, w, height, color));
    return height;
  }
  function columns(entries, x, y, w, count = 2) {
    const colW = (w - (count - 1) * 7) / count;
    let next = y;
    for (let i = 0; i < entries.length; i += count) {
      const row = entries.slice(i, i + count).map((entry, j) => render(entry, x + j * (colW + 7), next, colW));
      next += Math.max(...row) + 7;
    }
    return entries.length ? next - y - 7 : 0;
  }
  function render(entry, x, y, w) {
    const { type, appearance, children } = entry;
    const value = entry.text === undefined ? '' : entry.text;
    if (type === 'action') return action(entry, x, y, w);
    if (type === 'heading') {
      const h = text(value, x, y, Math.max(w - 74, 120), { size: 24, bold: true, name: 'sheet-heading', role: 'heading' });
      items.push(child('panel', x, y + h + 4, 35, 2, { color: RED }));
      return h + 11;
    }
    if (type === 'subheading') return 5 + text(value, x, y + 5, w, { color: JADE, size: font + 2, bold: true, role: 'heading' });
    if (type === 'paragraph' || type === 'label' || type === 'strong' || type === 'note' || (type === 'group' && entry.text !== undefined)) {
      if (!value) return 0;
      return text(value, x, y, w, {
        color: appearance === 'planScore' ? JADE : appearance === 'petitionSeason' ? RED : ['muted', 'stats'].includes(appearance) ? SOFT : INK,
        size: type === 'note' || appearance === 'stats' ? font - 2 : font,
        bold: type === 'strong' || appearance === 'planScore'
      });
    }
    if (appearance === 'neighbors') return columns(children, x, y, w, getLanguage() === 'zh' ? 4 : 2);
    if (type === 'keepsake') {
      const side = tall ? 144 : 92;
      const left = x + side + 23, room = w - side - 36;
      const pos = items.length;
      const title = text(entry.name, left, y + 12, room, { color: RED, size: font + 3, bold: true });
      const lines = text(entry.text, left, y + 16 + title, room, { color: INK });
      const h = Math.max(side + 20, lines + title + 26);
      items.splice(pos, 0, background(x, y, w, h, 0xfff5e2),
        background(x + 9, y + (h - side) / 2, side, side, 0xfff6e7, { name: 'gift-' + entry.tile, decorate: entry.decorate }));
      return h + 4;
    }
    if (type === 'portraitCard') {
      const side = tall ? 179 : 112;
      const left = x + side + 19, room = w - side - 30;
      const pos = items.length;
      const pad = tall ? 34 : 10;
      let body = text(entry.stamp, left, y + pad, room, { color: 0xf5c687, size: font - 2, bold: true });
      body += text(entry.caption, left, y + body + pad + 2, room, { size: font + 6, color: 0xfff3cd, bold: true });
      body += text(entry.name, left, y + body + pad + 5, room, { color: 0xf1ead3 });
      const h = Math.max(side + 16, body + 2 * pad + 2);
      items.splice(pos, 0, background(x, y, w, h, 0x173d3d),
        background(x + 8, y + (h - side) / 2, side, side, 0xe4d5b8, { name: 'letter-portrait-' + entry.key, decorate: entry.decorate }));
      return h + 4;
    }
    if (appearance === 'architecture') {
      const cardW = (w - 7 * (children.length - 1)) / children.length;
      const pictureH = Math.min(142, cardW * 190 / 320);
      children.forEach((figure, index) => {
        const left = x + (cardW + 7) * index;
        const [picture, caption] = figure.children;
        const name = 'sheet-art-' + artIndex++;
        items.push(background(left, y + 2, cardW, pictureH + font + 11, 0xe7ecdd, { name, decorate: imageFor(picture.image, pictureH) }),
          background(left + 1, y + pictureH + 2, cardW - 2, font + 9, 0xf8f1df));
        text(wordsOf(caption), left + 3, y + pictureH + 3, cardW - 6, { size: font - 2, align: 'center', color: SOFT });
      });
      return pictureH + font + 14;
    }
    if (appearance === 'choices' || (appearance === 'row' && children.length > 1)) return columns(children, x, y, w);
    if (appearance === 'petition') return section(entry, x, y, w, 12, 0xf5e7cb);
    if (appearance === 'defenceSide') return section(entry, x, y, w, 9, 0xfffaf1);
    if (appearance === 'talent') {
      const [portrait, detail] = children;
      const colors = { 'r-clerk': 0x697d7b, 'r-able': 0x557f65, 'r-worthy': 0x56738b, 'r-hero': 0xa15839 };
      const index = items.length;
      const side = compact ? 96 : 74;
      const h = Math.max(side + 14, flow(detail.children, x + side + 21, y + 7, w - side - 30, 1) + 14);
      items.splice(index, 0, background(x, y, w, h, 0xedf0e8));
      items.push(background(x + 8, y + (h - side) / 2, side, side, colors[portrait.appearance.split(' ')[1]],
        { name: 'clerk-art-' + artIndex++, decorate: portrait.decorate }));
      return h;
    }
    if (appearance === 'needs') {
      return children.reduce((used, row) => {
        const [name, meter, counts] = row.children;
        const y0 = y + used;
        text(wordsOf(name), x, y0, 84, { size: font - 2 });
        text(wordsOf(counts), x + w - 119, y0, 119, { size: font - 2, align: 'right' });
        items.push(child('bar', x + 89, y0 + 7, w - 214, 8, { color: row.appearance === 'met' ? 0x527a68 : 0x9d7438, value: meter.value }));
        return used + (compact ? 55 : 38);
      }, 0);
    }
    if (appearance === 'almanacSeason') return section(entry, x, y, w, 9, 0xe9ead5);
    if (type === 'entry') {
      if (children.length === 1 && children[0].type === 'action') return render(children[0], x, y, w);
      const index = items.length;
      const trailing = children.at(-1);
      let h;
      if (children.length > 1 && trailing.type === 'action') {
        const actionW = w * 0.53;
        h = Math.max(flow(children.slice(0, -1), x + 7, y + 8, w - actionW - 22), action(trailing, x + w - actionW - 7, y + 5, actionW));
      } else if (children.length === 2 && !children[0].action) {
        h = Math.max(text(wordsOf(children[0]), x + 7, y + 6, w * .65 - 10),
          text(wordsOf(trailing), x + w * .65, y + 6, w * .35 - 7, { align: 'right', color: SOFT }));
      } else h = flow(children, x + 7, y + 6, w - 14);
      items.splice(index, 0, background(x, y, w, h + 12, 0xe9ebdf));
      return h + 12;
    }
    return flow(children, x, y, w, appearance === 'row' ? 7 : 5);
  }
  const height = flow(parts.filter(Boolean), 0, 0, width);
  return { height, items };
}

/** An Egret scroll panel owns clipping and input. The county supplies the parchment thumb. */
export function createInspector(game, ui, { close, frame, allowPointer }) {
  let model = null, geometry, scroll, scrollbar, paintedOffset, paintedMaximum;
  const previews = new Map();
  const bitmaps = new WeakMap();
  const offset = () => (scroll?.offset ?? 0) / SCALE;

  function imageFor(image, pictureH) {
    let entry = previews.get(image);
    if (!entry) {
      entry = { lease: null, pending: null, active: true };
      previews.set(image, entry);
      if (previews.size > 36) {
        const first = previews.keys().next().value;
        const removed = previews.get(first);
        removed.active = false;
        removed.lease?.release();
        previews.delete(first);
      }
    } else {
      previews.delete(image);
      previews.set(image, entry);
    }
    // Reuse the preview texture when the inspector refreshes.
    return (node, { w }) => {
      const fit = Math.min(w / image.width, pictureH * SCALE / image.height);
      const attach = (lease) => {
        if (!entry.active || node.isDisposed || bitmaps.get(node)?.image !== image) return;
        const existing = bitmaps.get(node);
        const bitmap = existing.bitmap ?? new Bitmap(lease);
        if (!existing.bitmap) {
          existing.bitmap = bitmap;
          node.addChild(bitmap);
        }
        bitmap.width = image.width * fit;
        bitmap.height = image.height * fit;
        bitmap.x = (w - bitmap.width) / 2;
      };
      const previous = bitmaps.get(node);
      if (previous?.image !== image) {
        previous?.bitmap?.dispose();
        bitmaps.set(node, { image });
      }
      if (entry.lease) return attach(entry.lease);
      entry.pending ??= game.browser.textureFromCanvas(image).then((lease) => {
        if (!entry.active) lease.release();
        else entry.lease = lease;
        return lease;
      }).catch((error) => { console.warn('County preview could not be displayed.', error); });
      void entry.pending.then((lease) => { if (lease) attach(lease); });
    };
  }
  function setContent(parts) {
    const { height, left, right, tabY, base, touch, small, tall } = frame();
    const w = tall ? right - left : small ? 572 : 468;
    const x = right - w;
    const page = parts.find((item) => item?.type === 'heading');
    const letter = parts.some((item) => item?.type === 'portraitCard');
    model = layout(parts.filter((item) => item !== page), w - 39, small, imageFor, allowPointer, touch, tall);
    const header = touch + 24;
    const available = tall ? Math.min(tabY - base - 10, height * (letter ? .73 : .6)) : tabY - base - 10;
    const h = tall ? Math.min(available, model.height + header + 36) : available;
    const y = tabY - h - 10;
    geometry = { x, y, w, h, inset: 18, height: h - header - 16, closeHeight: touch, header, small };
    model.title = page?.text ?? '';
    render();
  }
  function render() {
    if (!model) return;
    const { x, y, w, h, inset, height, closeHeight, header, small } = geometry;
    const previous = scroll?.offset ?? 0;
    const content = model.items.map((item, index) => ({
      ...item, parent: 'sheet-content', name: item.name ?? '_sheet-' + index,
      decorative: item.name === undefined && item.role === undefined && item.label === undefined
    }));
    const items = [
      background(x, y, w, h, PAPER, { name: 'sheet', intercept: true, decorate: parchment, role: 'dialog' }),
      child('text', x + inset, y + 10, w - closeHeight - 74, closeHeight, {
        name: 'sheet-heading', role: 'heading', color: JADE, bold: true, text: model.title, label: model.title, size: small ? 28 : 23
      }),
      child('panel', x + inset, y + header - 6, w - 36, 1, { color: 0xc5a26d }),
      child('panel', x + inset, y + header, w - 36, height, { name: 'sheet-content', scroll: 'vertical' }),
      ...content,
      child('space', 0, model.height, 1, 4, { parent: 'sheet-content' }),
      child('panel', x + w - 10, y + header, 4, height, { name: 'sheet-scrollbar', decorative: true }),
      child('button', x + w - (closeHeight + 42), y + 10, closeHeight + 29, closeHeight, {
        name: 'sheetClose', text: t('close'), size: small ? 21 : 16, color: 0x234c46, textColor: PAPER, card: paper,
        action: close
      })
    ];
    const view = ui.show('inspector', { label: model.title, items });
    scroll = view.scroll('sheet-content');
    scroll.scrollTo(previous);
    scrollbar = view.get('sheet-scrollbar');
    paintedOffset = paintedMaximum = undefined;
    syncScroll();
  }
  function syncScroll() {
    if (!scroll || !scrollbar) return;
    const { offset, maximum } = scroll, height = geometry.height * SCALE;
    if (offset === paintedOffset && maximum === paintedMaximum) return;
    paintedOffset = offset;
    paintedMaximum = maximum;
    // Native frame capture culls fully clipped descendants; keep rows available to native text.
    const graphics = scrollbar.graphics.clear();
    if (maximum > 0) {
      const barHeight = Math.max(22 * SCALE, height * height / (height + maximum));
      const y = (height - barHeight) * offset / maximum;
      graphics.beginFill(0xb6bcaa).drawRoundRect(0, y, 4 * SCALE, barHeight, 4 * SCALE).endFill();
    }
    ui.refreshFocus();
  }
  function scrollBy(distance) {
    const moved = scroll?.scrollBy(distance * SCALE) ?? false;
    syncScroll();
    return moved;
  }
  function reveal(name) {
    const item = model?.items.find((entry) => entry.name === name);
    if (!item) return false;
    const top = offset();
    if (item.y < top || item.y + item.h > top + geometry.height) {
      scroll.scrollTo(Math.max(0, item.y - 35) * SCALE);
      syncScroll();
    }
    return ui.focus(name);
  }
  return {
    setContent,
    reveal,
    scrollBy,
    syncScroll,
    get offset() { return offset(); },
    reset() {
      model = null;
      scroll?.scrollTo(0);
      syncScroll();
    },
    hide() {
      model = null;
      scroll = scrollbar = undefined;
      ui.hide('inspector');
    },
    focusFirst() {
      const first = model?.items.find((item) => item.type === 'button' && item.y < geometry.height && !item.disabled);
      ui.focus(first?.name ?? 'sheetClose');
    },
    advanceFocus(event) {
      if (!model || !ui.focused) return false;
      const available = model.items.filter((item) => item.type === 'button' && !item.disabled);
      const index = available.findIndex((item) => item.name === ui.focused);
      const next = index >= 0 ? available[index + (event.shiftKey ? -1 : 1)] : null;
      const top = offset();
      if (!next || (next.y >= top && next.y + next.h <= top + geometry.height)) return false;
      reveal(next.name);
      return true;
    },
    dispose() {
      scroll = scrollbar = undefined;
      for (const entry of previews.values()) {
        entry.active = false;
        entry.lease?.release();
      }
      previews.clear();
    }
  };
}
