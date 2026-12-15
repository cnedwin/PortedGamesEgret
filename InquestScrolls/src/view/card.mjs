// 证物卷片。正文保留引擎的字形几何，翻页只挪动已排好的整行，点词和键盘焦点共用同一份位置。
// The evidence card moves complete lines of one typeset document. Hit testing and keyboard focus share its geometry.
import { Sprite } from '@egret/engine';
import { semanticBoundsOf } from '@egret/engine/ui/semantics';
import { KINDS } from '../sim/kinds.mjs';
import { parseEvidence } from '../sim/text.mjs';
import { SCENES } from './scenes.mjs';
import { breakLines } from './plainText.mjs';
import { INK, PAPER, VERMILION } from './type.mjs';
import { RULE, at, fitSize, hitBox, kids, shown } from './ui.mjs';

const JADE = 0x225147;
const kindLabel = {
  body: ['验伤', 'Chart'],
  person: ['人证', 'Witness'],
  object: ['物证', 'Object'],
  doc: ['文书', 'Record']
};

export async function openCard(layer, c, spotId, app) {
  const { game, type, kit } = app;
  const lang = app.lang(), zh = lang === 'zh';
  const spot = c.spots[spotId], chart = spot.kind === 'body';
  const ev = parseEvidence(spot.text[lang], c.words, lang);
  const words = [...new Set(ev.runs.map((r) => r.word))];
  const scope = game.engine.createScope();
  const root = new Sprite();
  layer.addChild(root);
  const portrait = game.screen.height > game.screen.width;
  const touch = portrait || globalThis.matchMedia?.('(pointer: coarse)').matches;
  const W = portrait ? game.screen.width - 24 : Math.min(game.screen.width - 60, touch ? 1152 : 924);
  const H = portrait ? Math.min(game.screen.height - 50, 1010) : game.screen.height - 56;
  const X = portrait ? 12 : game.screen.width - W - 30, Y = game.screen.height - H - 24;
  const edge = 26, bh = portrait ? 86 : touch ? 100 : 52, by = H - edge - bh / 2;
  const picW = portrait ? 222 : touch ? 298 : 268, top = edge + bh + 20;
  const textX = edge + picW + 24, textW = W - textX - edge;
  const buttonSize = touch ? 26 : 22;
  const focus = [], chartFocus = [];
  let closed = false, mark = null;
  root.visible = false;
  kit.veil(root, 0.38, close);
  const panel = kit.panel(root, X, Y, W, H);
  hitBox(panel, 0, 0, W, H);
  game.onTap(panel, () => {});
  const tagW = zh ? 86 : 108;
  panel.graphics.beginFill(JADE, 1).drawRect(edge, edge + bh / 2 - 20, tagW, 40).endFill();
  panel.graphics.beginFill(RULE, 0.38).drawRect(edge, top - 10, W - 2 * edge, 1.5).endFill();
  at(type.label(panel, kindLabel[spot.kind][zh ? 0 : 1], { size: touch ? 24 : 21, colour: PAPER, align: 'center', middle: true }), edge + tagW / 2, edge + bh / 2);
  const titleX = edge + tagW + 16, titleWidth = W - edge - 146 - titleX;
  const titleSize = fitSize(type, spot.title[lang], touch ? 38 : 34, titleWidth, true);
  at(type.label(panel, spot.title[lang], { size: titleSize, brush: true, colour: INK, middle: true }), titleX, edge + bh / 2);
  const closer = kit.button(panel, app.say('close'), { x: W - edge - 66, y: edge + bh / 2, w: 132, h: bh, size: buttonSize }, close);

  // A chart's caption is outside both the picture and the turn button. The two sides are held only for this card.
  const picH = H - top - edge - (chart ? bh + 14 : 0);
  const captionH = chart ? (portrait ? 190 : touch ? 124 : 112) : 0;
  const picture = at(new Sprite(), edge, top);
  panel.addChild(picture);
  picture.graphics.beginFill(0xe8dbbb, 0.85).drawRect(0, 0, picW, picH).endFill();
  picture.graphics.lineStyle(1, RULE, 0.55).drawRect(0, 0, picW, picH);
  picture.graphics.lineStyle(0, 0, 0);
  const artH = picH - captionH;
  const art = new Sprite();
  art.mask = { x: 0, y: 0, width: picW, height: artH };
  picture.addChild(art);
  const sides = {}, chartMarks = new Sprite(), caption = at(new Sprite(), 0, artH);
  let side = 'front', flip;
  async function paint(key, id) {
    const info = id && app.artInfo(id);
    if (!info) {
      // Some evidence (the vat, boat or bare ground) exists only in the painted landscape.
      const scene = SCENES[c.id], rect = scene.spots?.[spotId];
      if (!rect) return;
      const [x, y, w, h] = rect, [sw, sh] = scene.size;
      const s = Math.max(picW / sw, artH / sh, Math.min(picW / w, artH / h));
      const midX = Math.max(picW / 2, Math.min(sw * s - picW / 2, (x + w / 2) * s));
      const midY = Math.max(artH / 2, Math.min(sh * s - artH / 2, (y + h / 2) * s));
      await app.pictures.image(app.art(scene.bg + (app.quality === 'low' ? '-low' : '')), {
        layer: art, width: sw * s, height: sh * s, x: (picW + sw * s) / 2 - midX, y: (artH + sh * s) / 2 - midY, scope
      });
      return;
    }
    const s = Math.min((picW - 18) / info.w, (artH - 20) / info.h);
    const w = info.w * s, h = info.h * s;
    const node = await app.pictures.image(app.art(id), { layer: art, width: w, height: h, x: picW / 2, y: artH / 2, scope });
    sides[key] = { node, w, h };
    node.visible = key === side;
  }
  function describeMark() {
    for (const ch of kids(caption)) type.discard(ch);
    const available = spot.marks.some((m) => m.side === side);
    const copy = mark?.[lang] ?? (available ? (zh ? '点数字查看伤痕' : 'Tap a number') : (zh ? '本面无标记' : 'No marks here'));
    const size = touch ? 24 : 20;
    const lines = breakLines(copy, picW - 22, (ch) => type.measure(ch, size));
    const leading = Math.min(size + 7, Math.floor((captionH - 6) / (1 + lines.length)));
    const firstY = (captionH - lines.length * leading) / 2;
    caption.graphics.clear();
    caption.graphics.beginFill(PAPER, 0.92).drawRect(1, 0, picW - 2, captionH - 1).endFill();
    at(type.label(caption, side === 'front' ? (zh ? '正面' : 'Front') : (zh ? '背面' : 'Back'), {
      size, colour: JADE, align: 'center', middle: true, brush: true
    }), picW / 2, firstY);
    lines.forEach((line, i) => at(type.label(caption, copy.slice(line.start, line.end), {
      size, colour: mark ? VERMILION : INK, align: 'center', middle: true
    }), picW / 2, firstY + (i + 1) * leading));
  }
  function drawChart() {
    for (const [name, data] of Object.entries(sides)) data.node.visible = name === side;
    const { w, h } = sides[side];
    mark = null;
    describeMark();
    for (const ch of kids(chartMarks)) type.discard(ch);
    chartFocus.length = 0;
    const g = chartMarks.graphics;
    g.clear();
    // Split near-coincident marks (e.g. mouth and throat) into two rails. The small endpoint remains anatomical.
    const next = [bh / 2, bh / 2];
    for (const [i, m] of spot.marks.entries()) {
      if (m.side !== side) continue;
      const mx = picW / 2 + (m.x - 0.5) * w, my = artH / 2 + (m.y - 0.5) * h;
      const right = m.x === 0.5 ? Number(next[0] > next[1]) : Number(m.x > 0.5);
      const x = right ? picW - bh / 2 : bh / 2;
      const target = Math.abs(x - mx) < 32 ? my + 42 : my;
      const y = Math.max(next[right], Math.min(artH - bh / 2, target));
      next[right] = y + bh + 4;
      g.lineStyle(2, VERMILION, 1).moveTo(x, y).lineTo(mx, my);
      g.lineStyle(0, 0, 0);
      g.beginFill(VERMILION, 0.95).drawCircle(mx, my, 5).endFill();
      const button = at(new Sprite(), x, y);
      chartMarks.addChild(button);
      hitBox(button, -bh / 2, -bh / 2, bh, bh);
      const radius = touch ? 22 : 17;
      button.graphics.beginFill(VERMILION, 1).drawCircle(0, 0, radius).endFill();
      button.graphics.lineStyle(1, PAPER, 1).drawCircle(0, 0, radius - 3);
      type.label(button, String(i + 1), { size: buttonSize, colour: PAPER, align: 'center', middle: true });
      const inspect = () => {
        mark = m;
        describeMark();
        app.sound?.play('brush');
      };
      game.onTap(button, inspect);
      const semantic = app.semantics?.add({
        id: 'chart-' + i, role: 'button', onActivate: inspect,
        describe: () => ({ name: (zh ? '验伤 ' : 'Mark ') + (i + 1), bounds: semanticBoundsOf(button), hidden: !shown(button) })
      });
      button.dropSemantic = () => semantic?.remove();
      chartFocus.push({ sprite: button, w: bh, h: bh, activate: inspect });
    }
  }
  if (chart) {
    await Promise.all([paint('front', 'p-chart-front'), paint('back', 'p-chart-back')]);
    picture.addChild(chartMarks);
    picture.addChild(caption);
    drawChart();
    flip = kit.button(panel, zh ? '翻身' : 'Turn over', { x: edge + picW / 2, y: by, w: picW, h: bh, size: buttonSize }, () => {
      side = side === 'front' ? 'back' : 'front';
      drawChart();
      refreshFocus(true);
      app.sound?.play('paper');
    });
  } else await paint('front', app.picture(spotId));

  // One paragraph per card. A collected word changes the ink underneath it, never the glyph raster or the hit boxes.
  const size = portrait ? (zh ? 29 : 26) : touch ? 28 : zh ? 24 : 22;
  const lineHeight = Math.round(size * 1.54);
  const bodyH = by - bh / 2 - 74 - top;
  const viewport = at(new Sprite(), textX, top);
  panel.addChild(viewport);
  const body = new Sprite();
  viewport.addChild(body);
  const under = new Sprite();
  body.addChild(under);
  const runs = ev.runs.map((r) => ({ start: r.start, end: r.end, fillColor: KINDS[c.words[r.word].kind].colour }));
  const para = type.paragraph(scope, { text: ev.plain, width: textW - (type.plain ? size : 0), size, lineHeight, runs, locale: lang });
  body.addChild(para.holder);
  const metrics = await para.ready;
  const geo = para.geometry();
  const edges = [0];
  for (const row of geo.clusters) {
    if (row.bottom > edges.at(-1) + bodyH && row.top > edges.at(-1)) edges.push(row.top);
  }
  edges.push(Math.max(metrics.height, geo.clusters.at(-1)?.bottom ?? 0));
  const pages = edges.length - 1;
  let page = Math.min(pages - 1, app.bookPage ?? 0);
  const visibleBoxes = (r) => geo.getSelectionRects(r.start, r.end).filter((b) => {
    const y = (b.top + b.bottom) / 2;
    return y >= edges[page] && y < edges[page + 1];
  });
  const stripY = by - bh / 2 - 38;
  const collecting = zh ? app.say('tapWords') : 'Tap underlined words';
  const collected = zh ? '已收齐，可摘录到笔录' : 'Collected · Add to notes';
  const transcript = zh ? '可将全文摘录到笔录' : 'Excerpt adds this text to notes';
  const availableWidth = words.length ? textW - 90 : textW;
  const messages = words.length ? [collecting, collected] : [transcript];
  const tipSize = Math.min(...messages.map((s) => fitSize(type, s, touch ? 26 : 20, availableWidth)));
  const hint = at(type.label(panel, '', { size: tipSize, colour: JADE, middle: true }), textX, stripY);
  const count = at(type.label(panel, '', { size: touch ? 24 : 20, colour: VERMILION, middle: true, align: 'right' }), W - edge, stripY);
  panel.graphics.beginFill(RULE, 0.36).drawRect(textX, stripY - 28, textW, 1.5).endFill();
  const drawUnder = () => {
    const g = under.graphics;
    g.clear();
    for (const r of ev.runs) {
      const colour = KINDS[c.words[r.word].kind].colour;
      const got = app.found(r.word);
      for (const b of geo.getSelectionRects(r.start, r.end)) {
        if (!got) g.beginFill(colour, 0.12).drawRect(b.left, b.top + 2, b.right - b.left, b.bottom - b.top - 2).endFill();
        g.beginFill(colour, got ? 0.35 : 1).drawRect(b.left, b.bottom - (got ? 2 : 4), b.right - b.left, got ? 2 : 4).endFill();
      }
    }
    const found = words.filter(app.found).length;
    hint.setText(!words.length ? transcript : found === words.length ? collected : collecting, tipSize);
    count.setText(words.length ? found + ' / ' + words.length : '');
  };
  drawUnder();
  // Keep rapid pickups and excerpts on the status line, clear of the evidence.
  let message = 0;
  function feedback(text) {
    const generation = ++message;
    hint.setText(text, fitSize(type, text, tipSize, availableWidth));
    game.after(1.6, () => {
      if (!closed && message === generation) drawUnder();
    });
  }
  const take = (wordId) => {
    if (!closed && words.includes(wordId) && app.collect(wordId)) {
      drawUnder();
      feedback(app.say('collected', { w: c.words[wordId][lang] }));
    }
  };
  hitBox(viewport, 0, 0, textW, bodyH);
  game.onTap(viewport, () => {
    const o = game.ui.localToGlobal(0, 0);
    const p = para.node.globalToLocal(game.pointer.x + o.x, game.pointer.y + o.y);
    let nearest, dist = touch ? 24 : 10;
    for (const r of ev.runs) {
      for (const b of visibleBoxes(r)) {
        const d = Math.hypot(Math.max(0, b.left - p.x, p.x - b.right), Math.max(0, b.top - p.y, p.y - b.bottom));
        if (d < dist) {
          dist = d;
          nearest = r;
        }
      }
    }
    if (nearest) take(nearest.word);
  });

  // Copy discovered clues and the inspected mark. Plain testimony with no collectible words can be copied in full.
  const copy = () => {
    const parts = words.filter(app.found).map((id) => c.words[id][lang]);
    if (!words.length) parts.push(ev.plain);
    if (mark) parts.push(mark[lang]);
    if (!parts.length) return feedback(app.say('tapWords'));
    const line = spot.title[lang] + (zh ? '：' : ': ') + parts.join(zh ? '、' : ', ');
    if (('\n' + app.st.notes + '\n').includes('\n' + line + '\n')) return feedback(zh ? '笔录已有此条' : 'Already in your notes');
    const next = app.st.notes + (app.st.notes && !app.st.notes.endsWith('\n') ? '\n' : '') + line;
    if (next.length > 2000) return feedback(zh ? '笔录已满' : 'Not enough room in notes');
    app.st.notes = next;
    const ok = app.save();
    app.sound?.play('brush');
    feedback(ok === false ? (zh ? '存档失败' : 'Could not save') : (zh ? '已写入笔录' : 'Added to notes'));
  };
  const noteW = portrait ? 132 : 162;
  const excerpt = kit.button(panel, zh ? '摘录' : 'Excerpt', {
    x: W - edge - noteW / 2, y: by, w: noteW, h: bh, size: buttonSize, primary: true
  }, copy);
  let previous, next, pageNumber;
  if (pages > 1) {
    const w = portrait ? 92 : 124;
    const gap = portrait ? 68 : 92;
    const turn = (step) => {
      if (closed || page + step < 0 || page + step >= pages) return;
      page += step;
      refreshFocus();
      app.sound?.play('paper');
    };
    previous = kit.button(panel, zh ? '上页' : 'Prev', { x: textX + w / 2, y: by, w, h: bh, size: buttonSize }, () => turn(-1));
    next = kit.button(panel, zh ? '下页' : 'Next', { x: textX + 1.5 * w + gap, y: by, w, h: bh, size: buttonSize }, () => turn(1));
    pageNumber = at(type.label(panel, '', { size: 22, colour: JADE, align: 'center', middle: true }), textX + w + gap / 2, by);
  }
  const wordFocus = ev.runs.map((r, i) => {
    const button = at(new Sprite(), 0, 0);
    body.addChild(button);
    game.onTap(button, () => take(r.word));
    const node = app.semantics?.add({
      id: 'evidence-word-' + i, role: 'button', onActivate: () => take(r.word),
      describe: () => ({
        name: c.words[r.word][lang] + (app.found(r.word) ? (zh ? ' 已收' : ' collected') : ''),
        bounds: semanticBoundsOf(button), hidden: !shown(button)
      })
    });
    button.dropSemantic = () => node?.remove();
    return { sprite: button, ox: 0, oy: 0, activate: () => take(r.word) };
  });
  function refreshFocus(chartFirst = false) {
    body.y = -edges[page];
    viewport.mask = { x: 0, y: 0, width: textW, height: edges[page + 1] - edges[page] };
    if (pages > 1) {
      previous.setEnabled(page > 0);
      next.setEnabled(page < pages - 1);
      pageNumber.setText(page + 1 + '/' + pages);
    }
    const reading = [];
    for (const [i, item] of wordFocus.entries()) {
      const b = visibleBoxes(ev.runs[i])[0];
      item.sprite.visible = !!b;
      if (!b) continue;
      item.sprite.x = b.left;
      item.sprite.y = b.top;
      item.sprite.graphics.clear();
      item.w = b.right - b.left;
      item.h = b.bottom - b.top;
      hitBox(item.sprite, 0, 0, item.w, item.h);
      reading.push(item);
    }
    if (page > 0) reading.push(previous.focusRecord);
    if (page + 1 < pages) reading.push(next.focusRecord);
    const diagram = flip ? [...chartFocus, flip.focusRecord] : [];
    focus.length = 0;
    focus.push(...(chartFirst ? diagram : reading), ...(chartFirst ? reading : diagram));
    focus.push(excerpt.focusRecord, closer.focusRecord);
    app.setFocus(focus);
  }
  refreshFocus();

  function close() {
    if (closed) return;
    closed = true;
    type.discard(root);
    scope.dispose();
    app.onClose?.();
  }
  root.visible = true;
  root.alpha = 0;
  game.tween(root).to({ alpha: 1 }, game.reducedMotion ? 0.01 : 0.18);
  const wordRect = (wordId) => {
    const b = ev.runs.filter((r) => r.word === wordId).flatMap(visibleBoxes)[0];
    if (!b) return null;
    const p = para.node.localToGlobal((b.left + b.right) / 2, (b.top + b.bottom) / 2);
    return { x: p.x, y: p.y };
  };
  return { close, focus, spotId, take, wordRect, root, get page() { return page; } };
}
