// 卷宗既可先点词签，也可先点空位只看同类词。词囊和正文分开更新，不重复加载肖像。
// Both directions work. A slip can precede its blank, or an empty blank can narrow the pouch to its kind.
import { semanticBoundsOf } from '@egret/engine/ui/semantics';
import { Sprite } from '@egret/engine';
import { KINDS, KIND_ORDER } from '../sim/kinds.mjs';
import { wordsOfSpot, blanksOfPage, checkPage, pageFull, pagesDone } from '../sim/rules.mjs';
import { draftEdits, passage, slipPages, tapArea } from './dossier-tools.mjs';
import { INK, PAPER, VERMILION } from './type.mjs';
import { RULE, WOOD, at, fitSize, hitBox, kids, shown, touchHeight } from './ui.mjs';

const gold = 0xc4a366;
const gap = 10;

export async function openDossier(layer, c, app, startPage) {
  const { game, type, kit, st } = app;
  const lang = app.lang();
  const zh = lang === 'zh';
  const portrait = game.screen.height > game.screen.width;
  const scope = game.engine.createScope();
  const root = new Sprite();
  layer.addChild(root);
  kit.veil(root, 0.52);
  const W = game.screen.width - 24, H = game.screen.height - 24;
  const touch = touchHeight(game, portrait ? 82 : 54);
  const compact = touch > 70;
  const panel = kit.panel(root, 12, 12, W, H, { fill: 0xf3ead4 });
  const backdrop = new Sprite();
  panel.addChild(backdrop);
  hitBox(backdrop, 0, 0, W, H);
  game.onTap(backdrop, () => resetChoice());
  const edits = draftEdits(st, c);
  let current = startPage && c.pages.some((p) => p.id === startPage) ? startPage : (c.pages.find((p) => !st.sealed.includes(p.id)) ?? c.pages[0]).id;
  const sealed = () => st.sealed.includes(current);
  const mayWrite = () => !!c.verdict && !st.solved && pagesDone(st, c);
  const hintBlank = () => wanted?.pageId === current && !sealed() ? wanted.blank : undefined;
  const fit = (text, width, size, brush = false) => fitSize(type, text, size, width, brush);
  const label = (holder, word, x, y, opts) => at(type.label(holder, word, { middle: true, ...opts }), x, y);

  // 页签、案名和工具同栏。竖屏让页签独占一行，长英文标题仍然完整。
  // A second header row keeps the tabs legible in portrait, including the English case titles.
  const top = portrait ? 2 * touch + 44 : touch + 34;
  const page = { x: 36, y: top + 18, w: portrait ? W - 72 : Math.round(W * 0.607) - 18 };
  const pouch = portrait
    ? { x: 32, y: H - Math.max(350, touch * 3 + 64, H - 1000), w: W - 64 }
    : { x: page.x + page.w + 46, y: page.y, w: W - page.x - page.w - 78 };
  pouch.h = H - pouch.y - 34;
  page.h = (portrait ? pouch.y - 22 : H - 32) - page.y - touch - 20;
  const g = backdrop.graphics;
  g.beginFill(WOOD).drawRect(10, 10, W - 20, top - 10).endFill();
  g.beginFill(gold).drawRect(10, top - 3, W - 20, 3).endFill();
  g.beginFill(0xe9ddc1, 0.65).drawRect(pouch.x - 14, pouch.y - 10, pouch.w + 28, pouch.h + 24).endFill();
  g.beginFill(gold, 0.8);
  if (portrait) g.drawRect(pouch.x - 14, pouch.y - 10, pouch.w + 28, 2);
  else g.drawRect(pouch.x - 15, pouch.y - 10, 2, pouch.h + 24);
  g.endFill();
  const rowY = 20 + touch / 2;
  const titleW = portrait ? W - 318 : zh ? 162 : 274;
  label(panel, c.title[lang], 34, rowY, { size: fit(c.title[lang], titleW, 35, true), brush: true, colour: PAPER });
  const closeBtn = kit.button(panel, app.say('close'), { x: W - 82, y: rowY, w: 118, h: touch, size: compact ? 28 : 22, dark: true }, close);
  const hintBtn = kit.button(panel, app.say('hint'), { x: W - 210, y: rowY, w: 118, h: touch, size: compact ? 28 : 22, dark: true }, () => app.onHint(current, hintBlank()));
  const tabsX = portrait ? 24 : titleW + 62;
  const tabsY = rowY + (portrait ? touch + gap : 0);
  const available = W - tabsX - (portrait ? 24 : 290) - gap * (c.pages.length - 1);
  const natural = c.pages.map(p => Math.max(126, Math.ceil(type.measure(p.title[lang], compact ? 26 : 22)) + 60));
  const total = natural.reduce((a, b) => a + b, 0);
  let tabX = tabsX;
  const tabButtons = c.pages.map((p, i) => {
    const w = Math.floor(natural[i] * Math.min(portrait ? 2 : 1.3, available / total));
    const text = p.title[lang];
    const size = fit('✓ ' + text, w - 18, compact ? 26 : 21);
    const tab = kit.button(panel, text, { x: tabX + w / 2, y: tabsY, w, h: touch, size, brush: false }, () => show(p.id));
    tabX += w + gap;
    return tab;
  });
  const active = new Sprite();
  panel.addChild(active);
  function updateTabs() {
    c.pages.forEach((p, i) => {
      const tab = tabButtons[i];
      tab.setText((st.sealed.includes(p.id) ? '✓ ' : '') + p.title[lang]);
      if (current !== p.id) return;
      active.graphics.clear().beginFill(gold).drawRect(tab.x - tab.buttonWidth / 2, tabsY + touch / 2 + 3, tab.buttonWidth, 5).endFill();
    });
  }

  const pageLayer = at(new Sprite(), page.x, page.y);
  panel.addChild(pageLayer);
  const foot = at(new Sprite(), page.x, page.y + page.h + 20);
  panel.addChild(foot);
  foot.graphics.beginFill(gold, 0.8).drawRect(0, -10, page.w, 2).endFill();
  const checkBtn = kit.button(foot, app.say('check'), { x: page.w - 74, y: touch / 2, w: 148, h: touch, primary: true, size: compact ? 30 : 25 }, () => {
    if (closed) return;
    if (mayWrite()) return app.onVerdict();
    if (!sealed()) return check();
    const next = c.pages.find(p => !st.sealed.includes(p.id));
    if (next) show(next.id);
  });
  const undoBtn = kit.button(foot, zh ? '撤销' : 'Undo', { x: page.w - 218, y: touch / 2, w: 118, h: touch, size: compact ? 28 : 22 }, () => {
    if (edits.undo(current)) afterEdit(null);
  });
  const result = label(foot, '', 0, touch / 2, { size: compact ? (zh ? 26 : 22) : 21, colour: WOOD });
  if (app.semantics) {
    const status = app.semantics.add({
      id: 'dossier-result', role: 'status',
      describe: () => ({ name: result.text(), hidden: !shown(result), bounds: semanticBoundsOf(result) })
    });
    result.dropSemantic = () => status.remove();
  }
  function refreshActions() {
    const done = pagesDone(st, c);
    checkBtn.setText(mayWrite() ? app.say('verdict') : sealed() ? (zh ? '下一页' : 'Next') : app.say('check'));
    checkBtn.setEnabled(!done || mayWrite());
    hintBtn.setEnabled(!done);
    undoBtn.setEnabled(edits.canUndo(current));
    updateTabs();
  }

  // Each slip is built once and moved between rows, never recreated on a keystroke or a page turn.
  const pouchLayer = at(new Sprite(), pouch.x, pouch.y);
  panel.addChild(pouchLayer);
  const rowH = touch;
  const chips = at(new Sprite(), 0, rowH + 14);
  pouchLayer.addChild(chips);
  const side = Math.max(touch, 58);
  const headerSpace = pouch.w - 2 * side - 86;
  const name = app.say('pouch') + '  ' + st.found.length;
  const pouchTitle = label(pouchLayer, name, 0, rowH / 2, { size: fit(name, headerSpace, compact ? 30 : 26, true), colour: WOOD, brush: true });
  const cancel = kit.button(pouchLayer, zh ? '全部' : 'All', { x: side / 2, y: rowH / 2, w: side, h: rowH, size: compact ? 25 : 19 }, () => resetChoice());
  const kindTitle = label(pouchLayer, '', side + 14, rowH / 2, { size: compact ? 25 : 21 });
  const prev = kit.button(pouchLayer, '<', { x: pouch.w - 1.5 * side - 76, y: rowH / 2, w: side, h: rowH, size: 28 }, () => turn(-1));
  const next = kit.button(pouchLayer, '>', { x: pouch.w - side / 2, y: rowH / 2, w: side, h: rowH, size: 28 }, () => turn(1));
  const counter = label(pouchLayer, '', pouch.w - side - 38, rowH / 2, { size: 21, align: 'center' });
  const peek=kit.button(pouchLayer,zh?'回看原物':'View source',{x:headerSpace/2,y:rowH/2,w:headerSpace,h:rowH,size:compact?24:20},showSource);
  let returnToBook;
  const sourceFor=word=>st.seen.find(id=>Object.hasOwn(c.spots,id)&&wordsOfSpot(c,id).includes(word));
  function showSource(){
    const id=selected && sourceFor(selected);
    if(!id || returnToBook || !app.peekSource)return;
    const restore=app.peekSource(id);
    const guard=new Sprite();layer.addChild(guard);
    root.visible=false;
    const finish=()=>{
      if(returnToBook!==finish)return;
      returnToBook=null;type.discard(guard);restore();
      root.visible=true;refreshFocus();
    };
    returnToBook=finish;
    kit.veil(guard,.03,finish);
    const button=kit.button(guard,c.spots[id].title[lang]+(zh?' · 返回卷宗':' · Return'),
      {x:game.screen.width/2,y:game.screen.height-touch,w:Math.min(540,W-36),h:touch,size:compact?26:22},finish);
    app.onFocus?.([button.focusRecord]);
    game.after(1.8,finish);
  }
  const dnd = game.dragAndDrop();
  const kindOf = (id) => c.words[id]?.kind;
  const chipSprites = new Map(), removers = [];
  let selected = null, wanted = null, sheet = 0, pages = [];
  let hovered = null;
  // The drag ghost borrows the slip's styling and can be reused across drags in this session.
  const ghosts = new Map();
  for (const kind of KIND_ORDER) {
    for (const id of st.found.filter(w => kindOf(w) === kind)) {
      const word = c.words[id][lang];
      const size = fit(word, pouch.w - 64, compact ? 27 : 21);
      const s = new Sprite();
      chips.addChild(s);
      s.slipWidth = Math.max(rowH, 54 + Math.ceil(type.measure(word, size)));
      s.slipHeight = rowH;
      const colour = KINDS[kind].colour;
      const swatch = zh ? 34 : 8;
      s.graphics.beginFill(PAPER).drawRect(0, 0, s.slipWidth, rowH).endFill();
      s.graphics.beginFill(colour).drawRect(0, 0, swatch, rowH).endFill();
      s.graphics.lineStyle(1.5, colour, 0.7).drawRect(0, 0, s.slipWidth, rowH).lineStyle(0, 0, 0);
      if (zh) label(s, KINDS[kind].zh, swatch / 2, rowH / 2, { size: compact ? 22 : 18, colour: PAPER, align: 'center', brush: true });
      label(s, word, (s.slipWidth + swatch) / 2, rowH / 2, { size, align: 'center', locale: lang });
      chipSprites.set(id, s);
      semantic(s, 'slip-' + id, word, () => choose(id));
      game.onTap(s, () => choose(id));
      removers.push(dnd.source(s, { data: () => id, ghost: () => {
        if (!ghosts.has(id)) ghosts.set(id, kit.slip(null, c.words[id], lang, { size: 19, hot: true }));
        return ghosts.get(id);
      } }));
    }
  }
  const empty = type.paragraph(scope, { text: app.say('pouchEmpty'), width: pouch.w - 16, size: compact ? 26 : 21, locale: lang, colour: RULE });
  chips.addChild(empty.holder);
  const missing = app.say('noWordOfKind');
  const emptyKind = label(chips, missing, 0, rowH / 2, { size: fit(missing, pouch.w - 8, compact ? 26 : 21), colour: RULE });
  function layoutSlips() {
    const items = [...chipSprites].filter(([id]) => !wanted || kindOf(id) === wanted.kind).map(([id, s]) => ({ id, w: s.slipWidth }));
    pages = slipPages(items, pouch.w, pouch.h - rowH - 14, rowH, gap);
    sheet = Math.max(0, Math.min(pages.length - 1, sheet));
    for (const [id, s] of chipSprites) {
      s.visible = false;
      s.alpha = !selected || id === selected ? 1 : 0.52;
    }
    for (const { id, x, y } of pages[sheet]) at(chipSprites.get(id), x, y).visible = true;
    empty.holder.visible = !items.length && !wanted;
    emptyKind.visible = !items.length && !!wanted;
    cancel.visible = kindTitle.visible = !!wanted;
    peek.visible=!!(selected && !wanted && app.peekSource && sourceFor(selected));
    pouchTitle.visible = !wanted && !peek.visible;
    if (wanted) {
      const title = KINDS[wanted.kind].name[lang] + '  ' + items.length;
      kindTitle.visible = pages.length < 2 || type.measure(title, compact ? 25 : 21) <= headerSpace - side - 14;
      kindTitle.setText(title);
      kindTitle.setColour(KINDS[wanted.kind].colour);
    }
    counter.visible = prev.visible = next.visible = pages.length > 1;
    counter.setText((sheet + 1) + ' / ' + pages.length);
    prev.setEnabled(sheet > 0);
    next.setEnabled(sheet + 1 < pages.length);
  }
  function turn(step) {
    sheet += step;
    selected = null;
    layoutSlips();
    paintTargets();
    refreshFocus(true);
  }
  function resetChoice() {
    selected = wanted = null;
    layoutSlips();
    paintTargets();
    refreshFocus();
  }
  function choose(id) {
    if (sealed()) return;
    app.dismissLesson?.();
    if (wanted) return put(wanted, id);
    selected = selected === id ? null : id;
    layoutSlips();refreshFocus();
    for (const [key, s] of chipSprites) s.alpha = !selected || key === selected ? 1 : 0.52;
    paintTargets();
  }

  const targetsLayer = new Sprite();
  const decor = new Sprite();
  const targets = [], targetSprites = [], targetRemovers = [];
  const progress = label(pageLayer, '', page.w, 20, { size: compact ? 25 : 21, align: 'right', colour: WOOD });
  const content = at(new Sprite(), 0, 64);
  pageLayer.addChild(content);
  pageLayer.addChild(decor);
  pageLayer.addChild(targetsLayer);
  pageLayer.graphics.beginFill(gold, 0.6).drawRect(0, 46, page.w, 1).endFill();
  pageLayer.graphics.beginFill(VERMILION).drawRect(0, 5, 6, 30).endFill();
  let heading, sealSprite, docNode, visiblePage;
  let closed = false;
  let rendering = Promise.resolve();
  const render = () => (rendering = rendering.then(renderNow, renderNow));
  async function renderNow() {
    if (closed) return;
    clearTargets();
    const p = c.pages.find(x => x.id === current);
    const values = st.place[p.id] ?? {};
    const blanks = blanksOfPage(c, p.id);
    const n = blanks.filter(b => values[b.id]).length;
    progress.setText((zh ? '已填 ' : 'Filled ') + n + ' / ' + blanks.length);
    if (visiblePage !== current) {
      visiblePage = current;
      if (heading) type.discard(heading);
      if (sealSprite) type.discard(sealSprite);
      sealSprite = null;
      for (const ch of kids(content)) type.discard(ch);
      docNode = null;
      heading = label(pageLayer, p.title[lang], 20, 20, { size: fit(p.title[lang], page.w - 216, 30, true), brush: true });
    }
    if (p.names) await renderNames(p, values);
    else await renderText(p, values, blanks);
    if (closed || current !== p.id) return;
    if (sealed() && !sealSprite) sealSprite = kit.seal(pageLayer, page.w - 164, 20, 46, '核实');
    refreshActions();
    layoutSlips();
    buildTargets();
    refreshFocus(!!wanted);
    result.setText(sealed() ? app.say('pageSealed') : '');
    paintTargets();
  }

  async function renderText(p, filled, blanks) {
    const doc = passage(p.text[lang], filled, c.words, lang, blanks);
    const kinds = new Map(blanks.map(b => [b.id, b.kind]));
    const runs = doc.blanks.map(b => ({ start: b.start, end: b.end, fillColor: KINDS[kinds.get(b.id)].colour }));
    let size = zh ? (compact ? 32 : 29) : 26;
    let lineHeight;
    for (;;) {
      lineHeight = Math.round(size * (zh ? 1.84 : 1.6));
      const opts = { text: doc.plain, width: page.w - 10, size, lineHeight, runs, locale: lang };
      let metrics;
      if (docNode) metrics = await docNode.set(opts);
      else {
        docNode = type.paragraph(scope, opts);
        content.addChild(docNode.holder);
        metrics = await docNode.ready;
      }
      if (closed || p.id !== current || !metrics) return;
      if (metrics.height <= page.h - content.y || size <= 18) break;
      size -= 2;
    }
    const geo = docNode.geometry();
    for (const b of doc.blanks) {
      const rects = geo.getSelectionRects(b.start, b.end)
        .filter(r => r.right > r.left)
        .map(r => ({ x: r.left, y: r.top + content.y, w: r.right - r.left, h: r.bottom - r.top }));
      if (!rects.length) continue;
      const box = rects.reduce((a, r) => a.w >= r.w ? a : r);
      targets.push({ blank: b.id, kind: kinds.get(b.id), word: b.word, box, rects, pageId: p.id });
    }
  }
  async function renderNames(p, filled) {
    const n = p.portraits.length;
    const perRow = portrait ? (n === 4 ? 2 : 3) : n;
    const rows = Math.ceil(n / perRow);
    const cellW = Math.floor((page.w + gap) / perRow);
    const w = cellW - gap;
    const rowH = Math.floor((page.h - content.y + gap) / rows);
    const picH = Math.min(Math.round(w * 1.46), rowH - touch - 20);
    const loads = [];
    p.portraits.forEach((pt, i) => {
      const x = (i % perRow) * cellW, y = Math.floor(i / perRow) * rowH;
      const box = { x, y: y + picH + 8 + content.y, w, h: touch };
      targets.push({ blank: pt.id, kind: 'person', word: filled[pt.id] ?? null, box, rects: [box], pageId: p.id, plate: true, hit: { ox: 0, oy: -picH - 8, w, h: picH + 8 + touch } });
      if (content.numChildren > i) return;
      const cell = at(new Sprite(), x, y);
      content.addChild(cell);
      cell.graphics.beginFill(0xe7dcc2).drawRect(0, 0, w, picH).endFill();
      cell.graphics.lineStyle(1, RULE, 0.7).drawRect(0, 0, w, picH);
      const id = app.picture(pt.id);
      const info = id && app.artInfo(id);
      if (!info) return;
      const holder = new Sprite();
      cell.addChild(holder);
      holder.mask = { x: 0, y: 0, width: w, height: picH };
      const s = Math.min(w * 1.25, picH * 1.5) / info.w;
      loads.push(app.pictures.image(app.art(id), { layer: holder, x: w / 2, y: (info.h * s) / 2 + 6, width: info.w * s, height: info.h * s, scope }));
    });
    await Promise.all(loads);
  }

  function clearTargets() {
    for (const remove of targetRemovers.splice(0)) remove();
    for (const sprite of kids(targetsLayer)) type.discard(sprite);
    targetSprites.length = targets.length = 0;
    hovered = null;
    decor.graphics.clear();
  }
  function paintTargets() {
    const g = decor.graphics;
    g.clear();
    for (const t of targets) {
      const colour = KINDS[t.kind].colour;
      const hot = hintBlank() === t.blank || hovered === t;
      const want = !sealed() && (hot || (selected && kindOf(selected) === t.kind));
      for (const r of t.rects) {
        g.beginFill(colour, want ? 0.23 : t.word ? 0.06 : 0.12).drawRect(r.x, r.y, r.w, r.h).endFill();
        g.beginFill(colour, want ? 1 : 0.78).drawRect(r.x, r.y + r.h - 3, r.w, 3).endFill();
        if (hot) g.lineStyle(3, colour, 1).drawRect(r.x, r.y, r.w, r.h).lineStyle(0, 0, 0);
      }
    }
    if (sealed()) return;
    result.setColour(wanted || selected || pageFull(st, c, current) ? VERMILION : WOOD);
    if (wanted) result.setText(emptyKind.visible
      ? (zh ? '点提示，回现场查证' : 'Use Hint to investigate')
      : (zh ? '选词填入 · 或点提示' : 'Pick a slip or use Hint'));
    else if (selected) result.setText(zh ? '点同色空位 · 再点词签取消' : 'Pick a matching blank');
    else if (pageFull(st, c, current)) result.setText(zh ? '已填满，可以核验' : 'Ready to check');
    else result.setText(zh ? '点空位选词 · 点已填处清空' : 'Tap a blank to filter slips');
  }

  // If a word wraps onto two lines, each line gets its own drop target. A union of their bounds
  // would also catch the unrelated words at the middle of the paragraph.
  function buildTargets() {
    const rects = targets.flatMap(t => t.rects);
    for (const t of targets) {
      for (const r of t.rects) {
        const sprite = at(new Sprite(), r.x, r.y);
        targetsLayer.addChild(sprite);
        const hit = t.plate ? t.hit : tapArea(r, rects, page, touch);
        if (r === t.box) t.hit = hit;
        hitBox(sprite, hit.ox, hit.oy, hit.w, hit.h);
        if (t.plate) {
          const text = t.word ? c.words[t.word][lang] : KINDS.person[lang];
          label(sprite, text, r.w / 2, r.h / 2, { size: fit(text, r.w - 8, compact ? 28 : 22), colour: t.word ? INK : KINDS.person.colour, align: 'center' });
        }
        if (r === t.box) {
          targetSprites.push(sprite);
          const word = t.word ? c.words[t.word][lang] : KINDS[t.kind].name[lang];
          semantic(sprite, 'slot-' + t.blank, (targetSprites.length + '. ' + word), () => tapTarget(t));
        }
        if (sealed()) continue;
        game.onTap(sprite, () => tapTarget(t));
        targetRemovers.push(dnd.target(sprite, {
          accepts: id => !sealed() && kindOf(id) === t.kind,
          drop: id => put(t, id),
          hover: (_, inside) => {
            hovered = inside ? t : null;
            paintTargets();
          }
        }));
      }
    }
  }
  function semantic(sprite, key, name, activate) {
    if (!app.semantics) return;
    const entry = app.semantics.add({
      id: 'dossier-' + key, role: 'button', onActivate: activate,
      describe: () => ({ name, hidden: !shown(sprite), disabled: sealed(), bounds: semanticBoundsOf(sprite) })
    });
    sprite.dropSemantic = () => entry.remove();
  }
  function tapTarget(t) {
    if (sealed() || t.pageId !== current) return;
    app.dismissLesson?.();
    if (selected && kindOf(selected) === t.kind) return put(t, selected);
    if (t.word && !selected) return put(t, null);
    if (hintBlank() === t.blank) return resetChoice();
    selected = null;
    wanted = t;
    sheet = 0;
    layoutSlips();
    paintTargets();
    refreshFocus(true);
  }
  function afterEdit(id, cleared) {
    app.sound?.play(id ? 'place' : 'paper');
    app.save();
    // A cleared guess stays selected through reflow, even before its replacement has been collected.
    selected = null;
    wanted = cleared ? { pageId: current, blank: cleared.blank, kind: cleared.kind } : null;
    if (wanted) sheet = 0;
    void render();
  }
  function put(t, wordId) {
    if (closed || current !== t.pageId || !edits.put(current, t.blank, wordId)) return false;
    afterEdit(wordId, wordId === null && t.kind ? t : null);
    return true;
  }
  function check() {
    if (closed || sealed()) return;
    app.dismissLesson?.();
    const r = checkPage(st, c, current);
    app.save();
    if (r.result === 'incomplete') {
      kit.toast(app.say('checkFull'));
      return;
    }
    if (r.result === 'sealed') {
      app.sound?.play('right');
      resetChoice();
      refreshActions();
      sealSprite = kit.stamp(pageLayer, page.w - 164, 20, 46, '核实');
      result.setColour(VERMILION);
      result.setText(app.say('sealed'));
      game.after(game.reducedMotion ? 0.3 : 1.2, app.onSealed);
      return;
    }
    app.sound?.play(r.result === 'near' ? 'near' : 'wrong');
    result.setColour(VERMILION);
    result.setText(app.say(r.result));
    app.onChecked?.(r.result);
    if (!game.reducedMotion) game.shake(3, 0.2);
  }
  function show(pageId) {
    if (closed || current === pageId || !c.pages.some(p => p.id === pageId)) return;
    app.dismissLesson?.();
    current = pageId;
    selected = wanted = null;
    sheet = 0;
    app.sound?.play('paper');
    void render();
  }

  // When a blank is picked first, the matching slips become the first keyboard stops.
  let focusList = [];
  function refreshFocus(slipsFirst = false) {
    const slips = sealed() ? [] : pages[sheet].map(({ id }) => {
      const sprite = chipSprites.get(id);
      return { sprite, ox: 0, oy: 0, w: sprite.slipWidth, h: sprite.slipHeight, activate: () => choose(id) };
    });
    const fields = sealed() ? [] : targets.map((t, i) => ({
      sprite: targetSprites[i], ...t.hit, activate: () => tapTarget(t)
    }));
    const done = pagesDone(st, c);
    const hintFirst = slipsFirst && wanted && !slips.length;
    focusList = [
      ...(hintFirst ? [hintBtn.focusRecord] : []),
      ...(slipsFirst ? slips : []),
      ...tabButtons.map(b => b.focusRecord), ...fields,
      ...(!done || mayWrite() ? [checkBtn.focusRecord] : []),
      ...(edits.canUndo(current) ? [undoBtn.focusRecord] : []),
      ...(wanted ? [cancel.focusRecord] : []),
      ...(peek.visible ? [peek.focusRecord] : []),
      ...(!slipsFirst ? slips : []),
      ...(sheet > 0 ? [prev.focusRecord] : []),
      ...(sheet < pages.length - 1 ? [next.focusRecord] : []),
      ...(!hintFirst && !done ? [hintBtn.focusRecord] : []), closeBtn.focusRecord
    ];
    if (!slipsFirst) {
      // Continue with the next open field in reading order, then the seal, even on a gamepad.
      const first = fields[targets.findIndex(t => !t.word)] ?? checkBtn.focusRecord;
      const at = focusList.indexOf(first);
      if (at > 0) focusList.push(...focusList.splice(0, at));
    }
    app.onFocus?.(focusList);
  }

  // A third-level question stays over the open dossier until the reader dismisses it.
  let question;
  async function showHint(text) {
    if (closed) return;
    if (question) type.discard(question);
    const strip = question = new Sprite();
    panel.addChild(strip);
    const w = Math.min(900, W - 64);
    const answer = type.paragraph(scope, { text, width: w - 48, size: compact ? 26 : 22, locale: lang });
    const metrics = await answer.ready;
    if (closed || question !== strip || !metrics) return;
    const h = metrics.height + 42;
    at(strip, (W - w) / 2, top + 12);
    const box = kit.panel(strip, 0, 0, w, h);
    box.addChild(at(answer.holder, 24, 22));
    hitBox(strip, 0, 0, w, h);
    game.onTap(strip, () => type.discard(strip));
    game.after(9, () => { if (!closed && question === strip) type.discard(strip); });
  }
  function close() {
    if (closed) return;
    closed = true;
    returnToBook?.();
    for (const r of removers.splice(0)) r?.();
    clearTargets();
    for (const sprite of ghosts.values()) type.discard(sprite);
    type.discard(root);
    scope.dispose();
    app.onClose?.();
  }
  await render();
  root.alpha = 0;
  game.tween(root).to({ alpha: 1 }, game.reducedMotion ? 0.01 : 0.2);
  return {
    close,
    show,
    showHint,
    lessonArea: { x: 12 + page.x, y: 12 + page.y, w: page.w, h: page.h },
    get page() {
      return current;
    },
    get hintBlank() {
      return hintBlank();
    },
    get focus() {
      return focusList;
    },
    /** For tests and the keyboard: put a word in a blank of the page shown. */
    place: (blankId, wordId) => put({ pageId: current, blank: blankId }, wordId),
    settled: () => rendering,
    check,
    full: () => pageFull(st, c, current),
    /** For tests: what the page said after the last check. */
    resultText: () => result.text(),
    /** For tests: where a word slip sits and where a blank of the page shown is, both in stage units. */
    dragPoints: (wordId, blankId) => {
      const s = chipSprites.get(wordId),
        t = targets.find((x) => x.blank === blankId),
        ts = targetSprites[targets.indexOf(t)];
      if (!s || !ts) return null;
      const a = s.localToGlobal(s.slipWidth / 2, s.slipHeight / 2),
        b = ts.localToGlobal(t.box.w / 2, t.box.h / 2);
      return { from: { x: a.x, y: a.y }, to: { x: b.x, y: b.y } };
    },
    root
  };
}
