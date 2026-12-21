// 对勘只从玩家翻过的证物取原文。连起两处记录，逐页并读，仍须自己填卷、核验。
import { Sprite } from '@egret/engine';
import { parseEvidence } from '../sim/text.mjs';
import { wordsOfSpot } from '../sim/rules.mjs';
import { compare, inquiry, isPair, QUESTIONS, widthFinding, linkedSpot } from '../sim/inquiry.mjs';
import { at, fitSize, hitBox, kids, RULE, WOOD, FAINT, touchHeight } from './ui.mjs';
import { INK, PAPER, VERMILION } from './type.mjs';

function linesOf(type, text, width, size) {
  const out = [];
  for (const block of text.split('\n')) {
    let line = '';
    for (const token of block.match(/[a-zA-Z0-9'’-]+|./gu) ?? []) {
      if (line && type.measure(line + token, size) > width && !/^[，。！？、；：”.,?!]/.test(token)) {
        out.push(line.trimEnd());
        line = '';
      }
      if (line || token.trim()) line += token;
    }
    if (line) out.push(line.trimEnd());
  }
  return out;
}

export function openReview(layer, app, { read, locate, saved }) {
  const { game, kit, type, st, case: c } = app;
  const lang = app.lang(), zh = lang === 'zh', t = (a, b) => zh ? a : b;
  const { width: W, height: H } = game.screen, tall = H > W;
  const w = Math.min(W - 32, tall ? 930 : 1430), h = Math.min(H - 36, tall ? 1360 : 820);
  const bh = touchHeight(game, tall ? 86 : 58);
  const root = new Sprite();
  layer.addChild(root);
  kit.veil(root, 0.62, close);
  const sheet = kit.panel(root, (W - w) / 2, (H - h) / 2, w, h);
  hitBox(sheet, 0, 0, w, h);
  game.onTap(sheet, () => {});
  const content = new Sprite();
  sheet.addChild(content);
  const focus = [];
  let [first, second] = saved ?? [];
  let last = 0, closed = false;
  const label = (text, x, y, size, limit, colour = INK, brush = false) =>
    at(type.label(content, text, { size: fitSize(type, text, size, limit, brush), middle: true, colour, brush }), x, y);
  const button = (text, x, y, width, fn, primary = false, height = bh) => {
    const b = kit.button(content, text, { x, y, w: width, h: height, size: tall ? 28 : 23, primary }, fn);
    focus.push(b.focusRecord);
    return b;
  };
  const title = id => c.spots[id].title[lang];
  function pick(id) {
    if (!first || first === id) first = first ? undefined : id;
    else {
      second = id;
      last = 0;
      const had = linkedSpot(c,st,first);
      if (compare(c, st, first, second) && !had) {
        app.save();
        app.sound.play('seal');
      }
    }
    paint();
  }
  function clear() { first = second = undefined; paint(); }
  function close() {
    if (closed) return;
    closed = true;
    type.discard(root);
    app.onClose();
  }
  function paint() {
    for (const child of kids(content)) type.discard(child);
    content.graphics.clear();
    focus.length = 0;
    const state = inquiry(c, st, lang);
    const headY = 22 + bh / 2;
    label(t('对勘', 'Cross-check'), 34, headY, tall ? 42 : 35, 212, WOOD, true);
    label(t('已阅 ', 'Seen ') + st.seen.length + ' / ' + Object.keys(c.spots).length, 260, headY, 23, w - 475, FAINT);
    const top = 38 + bh;
    const stripH = tall ? 136 : bh > 85 && !second ? 64 : 82;
    content.graphics.beginFill(WOOD).drawRect(24, top, w - 48, stripH).endFill();
    const match = second && isPair(c, st, first, second);
    const width=widthFinding(c,st,lang);
    const caption = match ? (c.id==='c1' && [first,second].includes('rope') ? width : state.finding)
      : !second && width ? width : state.question;
    const lines = linesOf(type, caption, w - 106, tall ? 27 : 24);
    const spacing = Math.min(tall ? 38 : 32, (stripH - 12) / lines.length);
    lines.forEach((line, i) => label(line, 52, top + stripH / 2 + (i - (lines.length - 1) / 2) * spacing, Math.min(spacing - 3, tall ? 27 : 24), w - 104, match ? 0xffdb96 : PAPER));
    const y = top + stripH + 16;
    const foot = h - 26 - bh / 2;
    if (!second) {
      const cols = tall ? 2 : bh > 70 ? 4 : 3, rows = Math.ceil(Object.keys(c.spots).length / cols);
      const step = Math.floor((w - 54) / cols);
      const row = Math.min(tall ? 143 : 110, Math.floor((foot - bh / 2 - y) / rows));
      // Never disclose the name, type or words of an unopened spot.
      const seen = [...new Set(st.seen)].filter(id => Object.hasOwn(c.spots, id));
      for (let i = 0; i < Object.keys(c.spots).length; i++) {
        const id = seen[i], x = 27 + step * (i % cols), cy = y + (Math.floor(i / cols) + 0.5) * row;
        if (id) {
          const words = wordsOfSpot(c, id);
          const count = words.length ? '   ' + words.filter(v => st.found.includes(v)).length + '/' + words.length : '';
          button(title(id) + count, x + step / 2, cy, step - 12, () => pick(id), first === id, row - 9);
        } else {
          content.graphics.beginFill(0xe8ddc4).drawRect(x + 6, cy - (row - 9) / 2, step - 12, row - 9).endFill();
          label(t('未阅', 'Unseen') + '  ' + String(i + 1).padStart(2, '0'), x + 24, cy, 21, step - 52, FAINT);
        }
      }
      if (first) {
        button(t('重读', 'Read'), w - 278, foot, 150, () => { close(); read(first); }, true);
        button(t('定位', 'Locate'), w - 110, foot, 150, () => { close(); locate(first); });
        label(t('再选一件对勘', 'Pick a second source'), 34, foot, 25, w - 408, VERMILION);
      } else {
        const help = seen.length < 2 ? t('先在现场查看两件证物', 'Inspect two sources at the scene first')
          : state.linked ? t('疑点已明，可继续比对', 'Finding recorded. Compare any pair.') : t('选择两件已阅证物，对照原文', 'Choose two sources to compare their accounts');
        label(help, 34, foot, tall ? 28 : 24, w - (state.linked ? 264 : 78), state.linked ? VERMILION : RULE);
        if (state.linked) button(t('重看疑点', 'Revisit'), w - 132, foot, 192, () => {
          [first, second] = QUESTIONS[c.id];
          last = 0;
          paint();
        }, true);
      }
    } else {
      const height = foot - bh / 2 - y - 18;
      const cw = tall ? w - 56 : (w - 70) / 2;
      const ch = tall ? (height - 14) / 2 : height;
      const size = tall ? 26 : bh >= 80 ? 25 : 22, line = Math.round(size * 1.46);
      const rows = Math.max(1, Math.floor((ch - 61) / line));
      let pages = 1;
      [first, second].forEach((id, index) => {
        const cx = 28 + (tall ? 0 : index * (cw + 14)), cy = y + (tall ? index * (ch + 14) : 0);
        content.graphics.beginFill(0xece1c9).drawRect(cx, cy, cw, ch).endFill();
        label(title(id), cx + 18, cy + 26, 29, cw - 42, VERMILION, true);
        const text = parseEvidence(c.spots[id].text[lang], c.words, lang).plain;
        const body = linesOf(type, text, cw - 40, size);
        const pageCount = Math.ceil(body.length / rows);
        pages = Math.max(pages, pageCount);
        const start = Math.min(last, pageCount - 1) * rows;
        body.slice(start, start + rows).forEach((s, j) => label(s, cx + 18, cy + 52 + (j + 0.5) * line, size, cw - 36));
      });
      button(t('另选', 'New pair'), 116, foot, 174, clear, true);
      if (pages > 1) {
        const turn = (d) => { last += d; paint(); };
        if (last) button(t('上页', 'Prev'), w - 325, foot, 116, () => turn(-1));
        label((last + 1) + ' / ' + pages, w - 238, foot, 22, 71);
        if (last + 1 < pages) button(t('下页', 'Next'), w - 98, foot, 116, () => turn(1));
      } else label(match ? t('疑点已明', 'Finding recorded') : t('再换一件看看', 'Try another pair'), 236, foot, 24, w - 270, match ? VERMILION : FAINT);
    }
    button(app.say('close'), w - 114, headY, 168, close);
    app.setFocus(focus);
  }
  paint();
  return { kind: 'review', picks: () => [first, second], focus, close, root, back() { if (first) clear(); else close(); } };
}
