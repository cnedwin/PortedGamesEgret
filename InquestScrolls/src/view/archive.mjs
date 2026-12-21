// 查阅已结前案。只看自己留下的笔录和已发现的疑点，不新建或修改案件进度。
// Review earlier cases without creating progress, revealing an unsolved case or marking evidence seen.
import { Sprite } from '@egret/engine';
import { semanticBoundsOf } from '@egret/engine/ui/semantics';
import { CASES } from '../sim/cases/index.mjs';
import { inquiry, widthFinding } from '../sim/inquiry.mjs';
import { breakLines } from './plainText.mjs';
import { at, fitSize, hitBox, kids, shown, touchHeight, WOOD, FAINT } from './ui.mjs';
import { INK, PAPER, VERMILION } from './type.mjs';

export function openArchive(layer, app, saved) {
  const { game, kit, type } = app;
  const lang = app.lang(), zh = lang === 'zh';
  const t = (cn, en) => zh ? cn : en;
  const records = app.progress().cases;
  const limit = CASES.findIndex(c => c.id === app.case.id);
  const past = CASES.filter((c, i) => i < limit && records[c.id]?.solved === true);
  const previous = past.find(c => c.id === saved?.caseId);
  let current = previous ?? past.at(-1);
  let section = previous ? saved.section : 'outro';
  let offset = previous && Number.isInteger(saved.offset) ? saved.offset : 0;
  const { width, height } = game.screen;
  const tall = height > width, w = Math.min(width - 24, tall ? 960 : 1480), h = Math.min(height - 32, tall ? 1390 : 880);
  const bh = touchHeight(game, tall ? 86 : 56);
  const root = new Sprite(), focus = [];
  layer.addChild(root);
  let closed = false;
  function close() {
    if (closed) return;
    closed = true;
    type.discard(root);
    app.onClose();
  }
  kit.veil(root, 0.56, close);
  const panel = kit.panel(root, (width - w) / 2, (height - h) / 2, w, h);
  hitBox(panel, 0, 0, w, h);
  game.onTap(panel, () => {});
  const header = bh + 38, gold = 0xc5a468;
  panel.graphics.beginFill(WOOD).drawRect(11, 11, w - 22, header - 11).endFill();
  panel.graphics.beginFill(gold).drawRect(11, header - 3, w - 22, 3).endFill();
  const content = new Sprite();
  panel.addChild(content);
  function word(text, x, y, size, max, colour = INK, brush = false, align = 'left') {
    return at(type.label(content, text, {
      size: fitSize(type, text, size, max, brush), middle: true, align, colour, brush, locale: lang
    }), x, y);
  }
  function button(text, x, y, w, fn, primary = false, dark = false) {
    const b = kit.button(content, text, { x, y, w, h: bh, size: tall ? 27 : 24, primary, dark }, fn);
    focus.push(b.focusRecord);
  }

  // Reflow by source position instead of page number. Only the current leaf gets text textures.
  const inset = 26, gap = 10, rail = tall ? 0 : (zh ? 262 : 354);
  const x = inset + rail, span = w - inset - x;
  const top = header + 18, tabs = top + (tall ? bh + 16 : 0);
  const start = tabs + bh + 23, foot = h - inset - bh / 2;
  const size = tall ? 29 : bh > 70 ? 28 : 25;
  const line = Math.round(size * 1.53), rows = Math.max(1, Math.floor((foot - bh / 2 - start - 22) / line));
  const cache = new Map(), advances = new Map();
  function reflow(key, text) {
    if (cache.has(key)) return cache.get(key);
    const advance = ch => {
      if (!advances.has(ch)) advances.set(ch, type.measure(ch, size));
      return advances.get(ch);
    };
    const parts = breakLines(text, span - 38 - size, advance);
    const boundary = n => /[\uDC00-\uDFFF]/.test(text[n]) ? n + 1 : n;
    const lines = [];
    for (const r of parts) {
      let start = boundary(r.start), end = boundary(r.end);
      // Long runs of punctuation can stay glued to a single line under normal typesetting rules.
      if (r.width > span - 38) {
        let at = start, used = 0;
        for (const ch of text.slice(start, end)) {
          const width = advance(ch);
          if (used && used + width > span - 38) {
            lines.push({ start, text: text.slice(start, at) });
            start = at;
            used = 0;
          }
          used += width;
          at += ch.length;
        }
      }
      lines.push({ start, text: text.slice(start, end) });
    }
    cache.set(key, lines);
    return lines;
  }
  let spoken = '';
  const status = app.semantics?.add({
    id: 'archive-reading', role: 'status',
    describe: () => ({ name: spoken, hidden: !shown(panel), bounds: semanticBoundsOf(panel) })
  });
  if (status) root.dropSemantic = () => status.remove();

  function paint() {
    if (closed) return;
    for (const item of kids(content)) type.discard(item);
    content.graphics.clear();
    focus.length = 0;
    const center = 22 + bh / 2;
    word(t('前案', 'Archive'), 32, center, 37, 142, PAPER, true);
    if (!current) {
      spoken = t('还没有已结的前案。', 'There are no earlier closed cases.');
      word(spoken, w / 2, h / 2, size, w - 76, FAINT, false, 'center');
      button(app.say('back'), w - 103, center, 152, close, false, true);
      app.setFocus(focus);
      return;
    }
    const st = records[current.id], record = inquiry(current, st, lang);
    const sections = [
      ['outro', t('结案', 'Closing'), current.outro[lang].join('\n')],
      ...(record.linked || widthFinding(current,st,lang) ? [['finding',t('对勘','Finding'),
        [record.linked && record.question,record.finding,widthFinding(current,st,lang)].filter(Boolean).join('\n')]] : []),
      ['notes', app.say('notes'), st.notes || t('本案未留笔录。', 'No notes for this case.')]
    ];
    const entry = sections.find(([key]) => key === section) ?? sections[0];
    section = entry[0];
    const title = current.title[lang];
    word(title, w / 2, center, 34, w - 402, 0xffe4aa, true, 'center');
    const step = Math.floor((w - inset * 2 + gap) / past.length);
    const pitch = Math.min(bh + gap, Math.floor((h - top - bh - 16) / Math.max(1, past.length - 1)));
    past.forEach((c, i) => {
      const cx = tall ? inset + i * step + (step - gap) / 2 : inset + (rail - 24) / 2;
      const cy = top + bh / 2 + (tall ? 0 : i * pitch);
      const name = tall && !zh ? 'Case ' + (CASES.indexOf(c) + 1) : c.title[lang];
      button(name, cx, cy, tall ? step - gap : rail - 24, () => {
        if (current === c) return;
        current = c;
        offset = 0;
        paint();
      }, false, current === c);
    });
    const col = Math.floor((span + gap) / sections.length);
    sections.forEach(([key, name], i) => {
      button(name, x + i * col + (col - gap) / 2, tabs + bh / 2, col - gap, () => {
        if (key === section) return;
        section = key;
        offset = 0;
        paint();
      }, section === key);
    });
    const lines = reflow(current.id + '-' + section, entry[2]);
    let page = 0;
    while (lines[(page + 1) * rows]?.start <= offset) page++;
    const count = Math.ceil(lines.length / rows);
    const visible = lines.slice(page * rows, (page + 1) * rows);
    content.graphics.beginFill(0xfbf6ea).drawRect(x, start - 8, span, rows * line + 14).endFill();
    content.graphics.beginFill(section === 'notes' ? VERMILION : gold, 0.7).drawRect(x, start - 8, 4, rows * line + 14).endFill();
    visible.forEach(({ text }, i) => {
      const y = start + i * line;
      if (section === 'notes') content.graphics.beginFill(gold, 0.35).drawRect(x + 14, y + line, span - 28, 1).endFill();
      if (text) word(text, x + 19, y + line / 2, size, span - 38, section === 'finding' && page === 0 && !i ? VERMILION : INK);
    });
    spoken = [title, entry[1], ...visible.map(l => l.text)].join(' ');
    word((page + 1) + ' / ' + count, x + span / 2, foot, 24, span - 330, FAINT, false, 'center');
    const turn = target => {
      offset = lines[rows * target].start;
      paint();
    };
    if (page) button(t('上页', 'Prev'), x + 75, foot, 150, () => turn(page - 1));
    if (page + 1 < count) {
      button(t('下页', 'Next'), x + span - 75, foot, 150, () => turn(page + 1), false, true);
      focus.unshift(focus.pop());
    }
    button(app.say('back'), w - 103, center, 152, close, false, true);
    app.setFocus(focus);
  }
  paint();
  return { kind: 'archive', focus, close, root, bookmark: () => ({ caseId: current?.id, section, offset }) };
}
