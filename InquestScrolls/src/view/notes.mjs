// 手记和证物摘录共用每案的笔录。读时按行翻页，写时用原生多行输入，小游戏用字盘。
// Case notes and excerpts share the original save field. Read in pages, edit with an IME or the word board.
import { Sprite } from '@egret/engine';
import { semanticBoundsOf } from '@egret/engine/ui/semantics';
import { createBrowserTextInput } from '@egret/engine/web/text-input';
import { widthFinding } from '../sim/inquiry.mjs';
import { KINDS } from '../sim/kinds.mjs';
import { WORDS } from '../words.mjs';
import { buildBoard } from './board.mjs';
import { breakLines } from './plainText.mjs';
import { INK, VERMILION } from './type.mjs';
import { FAINT, RULE, at, fitSize, hitBox, kids } from './ui.mjs';

const LIMIT = 2000;
const PAPER = 0xfbf6ea;
const JADE = 0x225147;

// The editor counts code points. The existing save contract caps UTF-16 units. Keep the tail after an insertion
// and never cut an emoji in two when a composition or paste reaches the cap.
function fitEdit(before, value) {
  if (value.length <= LIMIT) return value;
  const prev = [...before], next = [...value];
  let end = next.length, old = prev.length;
  while (old && end && prev[old - 1] === next[end - 1]) {
    old--;
    end--;
  }
  let excess = value.length - LIMIT, keep = end;
  while (excess > 0 && keep) excess -= next[--keep].length;
  return next.slice(0, keep).concat(next.slice(end)).join('');
}

export function openNotes(layer, app) {
  const { game, type, kit, st } = app;
  const boardMode = app.board;
  const lang = app.lang(), zh = lang === 'zh';
  const portrait = game.screen.height > game.screen.width;
  const touch = portrait || globalThis.matchMedia?.('(pointer: coarse)').matches;
  const fontSize = touch ? 30 : 24, lineHeight = Math.ceil(fontSize * 1.6);
  const buttonHeight = portrait ? 86 : touch ? 100 : 54;
  const buttonSize = touch ? 27 : 22;
  const W = portrait ? game.screen.width - 30 : Math.min(game.screen.width - 64, touch ? 1110 : 920);
  const H = portrait ? Math.min(game.screen.height - 70, boardMode ? 1180 : 860) : game.screen.height - 56;
  const X = (game.screen.width - W) / 2, Y = portrait ? 34 : 28;
  const edge = 26, buttonY = edge + buttonHeight / 2;
  const rubbing=widthFinding(app.case,st,lang);
  const artH=rubbing?(portrait?184:160):0;
  const padding = 18, width = W - edge * 2, y = edge + buttonHeight + 20 + artH;
  const height = boardMode ? Math.round((H - y - buttonHeight - edge) * 0.42) : H - y - buttonHeight - edge - 14;
  const rowCount = Math.max(1, Math.floor((height - 2 * padding) / lineHeight));
  let closed = false, current = 0, lines = [];
  const focus = [];
  const root = new Sprite();
  layer.addChild(root);
  kit.veil(root, 0.45, close);
  const panel = kit.panel(root, X, Y, W, H);
  hitBox(panel, 0, 0, W, H);
  game.onTap(panel, () => {});
  const titleWidth = W - 2 * edge - (boardMode ? 168 : 330) - (app.onArchive ? 132 : 0);
  const heading = app.say('notes') + ' · ' + app.case.title[lang];
  const headingSize = fitSize(type, heading, touch ? 38 : 34, titleWidth, true);
  if (touch && headingSize < 25) {
    const name = app.case.title[lang];
    at(type.label(panel, app.say('notes'), { size: 32, brush: true, colour: JADE, middle: true }), edge + 16, buttonY - 17);
    at(type.label(panel, name, { size: fitSize(type, name, 24, titleWidth), colour: INK, middle: true }), edge + 16, buttonY + 19);
  } else {
    at(type.label(panel, heading, { size: headingSize, brush: true, colour: JADE, middle: true }), edge + 16, buttonY);
  }
  panel.graphics.beginFill(VERMILION, 1).drawRect(edge, buttonY - 20, 5, 40).endFill();
  panel.graphics.beginFill(RULE, 0.5).drawRect(edge, y - 10, width, 1.5).endFill();
  const editBtn = boardMode ? null : kit.button(panel, app.say('edit'), {
    x: W - edge - 228, y: buttonY, w: 144, h: buttonHeight, size: buttonSize, dark: true
  }, edit);
  const archiveBtn = app.onArchive && kit.button(panel, zh ? '前案' : 'Past cases', {
    x: W - edge - (boardMode ? 216 : 372), y: buttonY, w: 120, h: buttonHeight, size: buttonSize
  }, app.onArchive);
  const closeBtn = kit.button(panel, app.say('close'), {
    x: W - edge - 72, y: buttonY, w: 144, h: buttonHeight, size: buttonSize, primary: true
  }, close);

  if(rubbing){
    const gx=panel.graphics, top=y-artH;
    const note=(text,x,cy,w)=>at(type.label(panel,text,{size:fitSize(type,text,fontSize,w),colour:INK,middle:true}),x,cy);
    const pitch=Math.min(width*.04,artH*.22), left=edge+width*.39, base=top+artH*.31;
    gx.beginFill(0xe9dabd).drawRect(edge,top,width,artH-8).endFill();
    note(zh?'麻绳 · 粗如小指':'Hemp · finger thick',edge+14,base,width*.35);
    note(zh?'青布腰带 · 阔一寸':'Sash · one inch',edge+14,base+pitch*1.3,width*.35);
    gx.lineStyle(2,INK);
    for(let i=0;i<15;i++)gx.moveTo(left+i*pitch,top+8).lineTo(left+i*pitch,top+(i%5?13:20));
    gx.lineStyle(0).beginFill(0x825730).drawRoundRect(left,base-6,14*pitch,12,7).endFill();
    gx.lineStyle(1.7,0xd3a46a);
    for(let i=8;i<14*pitch-2;i+=9)gx.moveTo(left+i,base-5).lineTo(left+i-6,base+5);
    const band=base+pitch*.8;
    gx.lineStyle(0).beginFill(0x3d6570).drawRect(left,band,14*pitch,pitch).endFill();
    for(const dy of [4,pitch-4])for(let i=0;i<14*pitch-7;i+=12)
      gx.beginFill(PAPER,.75).drawRect(left+i,band+dy,7,1.4).endFill();
    note(zh?'同尺拓印 · 回看项下勒痕':'Same scale · Revisit the neck marks',edge+14,y-24,width-32);
  }
  // Use normal label fallback for player-entered names/characters outside the bundled case font subset.
  // Only visible rows need a texture, even if the note consists of 2,000 line breaks.
  const paper = at(new Sprite(), edge, y);
  panel.addChild(paper);
  paper.graphics.beginFill(PAPER).drawRect(0, 0, width, height).endFill();
  paper.graphics.beginFill(VERMILION, 0.6).drawRect(4, 4, 2, height - 8).endFill();
  for (let i = 1; i <= rowCount; i++) {
    paper.graphics.beginFill(RULE, 0.25).drawRect(padding, padding + i * lineHeight, width - 2 * padding, 1.5).endFill();
  }
  const paperTip = app.say(boardMode ? 'notesBoard' : 'notesEmpty');
  const footY = y + height + 14 + buttonHeight / 2;
  const count = at(type.label(panel, '', { size: touch ? 25 : 20, colour: JADE, middle: true, align: 'right' }), W - edge, footY);
  const prev = kit.button(panel, zh ? '上页' : 'Prev', {
    x: edge + 62, y: footY, w: 124, h: buttonHeight, size: buttonSize
  }, () => turn(-1));
  const next = kit.button(panel, zh ? '下页' : 'Next', {
    x: edge + 308, y: footY, w: 124, h: buttonHeight, size: buttonSize
  }, () => turn(1));
  const number = at(type.label(panel, '', { size: touch ? 24 : 20, colour: INK, middle: true, align: 'center' }), edge + 185, footY);
  const hint = zh ? (boardMode ? '点词签记下推想' : '点纸面也可书写') : (boardMode ? 'Tap a word below' : 'Tap the paper to write');
  const guide = at(type.label(panel, hint, { size: touch ? 24 : 20, colour: FAINT, middle: true }), edge, footY);
  const input = boardMode ? null : createBrowserTextInput({
    canvas: game.canvas, logicalWidth: game.screen.width, logicalHeight: game.screen.height,
    onError: (cause) => console.warn('notes', cause)
  });
  const board = boardMode ? notesBoard(app, panel, {
    x: edge, y: footY + buttonHeight / 2 + 16, w: width, h: H - footY - buttonHeight / 2 - edge - 16
  }, save, redraw, touch) : null;
  if (!boardMode) game.onTap(paper, edit);
  const pageCount = () => Math.max(1, Math.ceil(lines.length / rowCount));
  function drawPage() {
    for (const ch of kids(paper)) type.discard(ch);
    const start = current * rowCount;
    for (const [i, text] of lines.slice(start, start + rowCount).entries()) {
      if (!text) continue;
      const size = fitSize(type, text, fontSize, width - 2 * padding);
      const line = type.label(paper, text, { size, middle: true, colour: st.notes ? INK : FAINT, locale: lang });
      at(line, padding, padding + (i + 0.5) * lineHeight);
    }
    const pages = pageCount();
    prev.visible = next.visible = number.visible = pages > 1;
    guide.visible = pages === 1;
    prev.setEnabled(current > 0);
    next.setEnabled(current + 1 < pages);
    number.setText(current + 1 + '/' + pages);
    focus.length = 0;
    if (editBtn) focus.push(editBtn.focusRecord);
    if (archiveBtn) focus.push(archiveBtn.focusRecord);
    if (board) focus.push(...board.focus);
    if (current > 0) focus.push(prev.focusRecord);
    if (current + 1 < pages) focus.push(next.focusRecord);
    focus.push(closeBtn.focusRecord);
  }
  function turn(step) {
    if (closed || current + step < 0 || current + step >= pageCount()) return;
    current += step;
    drawPage();
    app.setFocus(focus);
    app.sound?.play('paper');
  }
  function updateCount() {
    count.setColour(st.notes.length === LIMIT ? VERMILION : JADE);
    count.setText(st.notes.length + ' / ' + LIMIT);
  }
  function save(value) {
    if (value === st.notes) return;
    const clipped = fitEdit(st.notes, value);
    if (value !== clipped) {
      if (input?.getSnapshot().state === 'open') input.setValue(clipped);
      kit.toast(zh ? '笔录已满' : 'Notes are full');
    }
    if (clipped === st.notes) return;
    st.notes = clipped;
    if (app.save() === false) kit.toast(zh ? '存档失败' : 'Could not save');
    if (!closed) updateCount();
  }
  function redraw() {
    if (closed) return;
    const before = pageCount();
    const value = st.notes || paperTip;
    const advances = new Map();
    const rows = breakLines(value, width - 2 * padding - fontSize, (ch) => {
      if (!advances.has(ch)) advances.set(ch, type.measure(ch, fontSize));
      return advances.get(ch);
    });
    // The breaker reports UTF-16 offsets. Keep surrogate pairs together on forced wraps.
    const boundary = (at) => /[\uDC00-\uDFFF]/.test(value[at]) ? at + 1 : at;
    lines = rows.map((line) => value.slice(boundary(line.start), boundary(line.end)));
    current = pageCount() - 1;
    drawPage();
    if (before !== pageCount()) app.setFocus(focus);
  }
  redraw();
  updateCount();

  const doc = boardMode ? null : game.canvas.ownerDocument;
  const viewport = doc?.defaultView?.visualViewport;
  let closePress = null, pendingResize = null;
  function deferResize(resume) {
    if (!closePress) return false;
    pendingResize = resume;
    return true;
  }
  function flushResize() {
    if (pendingResize) queueMicrotask(pendingResize);
    pendingResize = null;
  }
  // Preserve a tap on Close when native input blurs or moves the viewport before the finger lifts.
  function rememberClose(event) {
    if (event.pointerType !== 'touch' || !event.isPrimary || event.target !== game.canvas || input.getSnapshot().state !== 'open') return;
    const r = game.canvas.getBoundingClientRect();
    const b = semanticBoundsOf(closeBtn);
    const x = (event.clientX - r.left) * game.screen.width / r.width;
    const y = (event.clientY - r.top) * game.screen.height / r.height;
    if (x < b.x || x > b.x + b.width || y < b.y || y > b.y + b.height) return;
    closePress = { id: event.pointerId, x: event.clientX, y: event.clientY, left: viewport.offsetLeft, top: viewport.offsetTop };
  }
  function releaseClose(event) {
    if (event.pointerId !== closePress?.id) return;
    const press = closePress;
    closePress = null;
    const dx = viewport.offsetLeft - press.left, dy = viewport.offsetTop - press.top;
    if (event.type === 'pointerup' && Math.hypot(event.clientX - press.x - dx, event.clientY - press.y - dy) <= 12) {
      queueMicrotask(close);
    }
    flushResize();
  }
  if (viewport) {
    doc.addEventListener('pointerdown', rememberClose, true);
    doc.addEventListener('pointerup', releaseClose, true);
    doc.addEventListener('pointercancel', releaseClose, true);
  }

  function edit() {
    if (closed || !input || input.getSnapshot().state === 'open') return;
    input.open({
      x: X + edge, y: Y + y, width, height,
      value: st.notes, multiline: true, maxLength: LIMIT,
      fontFamily: type.families.song + ', serif',
      fontSize, lineHeight, color: INK, backgroundColor: PAPER, padding,
      label: app.say('notes'), locale: zh ? 'zh-CN' : 'en',
      onChange({ value, composing }) {
        if (!composing) save(value);
      },
      onCommit(value) {
        save(value);
        redraw();
      },
      onCancel: redraw
    });
    app.sound?.play('brush');
  }
  function finish() {
    input?.commit();
  }
  function close() {
    if (closed) return;
    closed = true;
    if (viewport) {
      doc.removeEventListener('pointerdown', rememberClose, true);
      doc.removeEventListener('pointerup', releaseClose, true);
      doc.removeEventListener('pointercancel', releaseClose, true);
    }
    flushResize();
    finish();
    input?.dispose();
    type.discard(root);
    app.onClose?.();
  }
  return {
    close, edit, finish, deferResize, value: () => st.notes, focus, root,
    ...(board ? { tap: (...texts) => texts.every((t) => board.tap(t)) } : {})
  };
}

function notesBoard(app, panel, area, save, redraw, touch) {
  const { st, kit } = app, lang = app.lang(), zh = lang === 'zh';
  const tiles = [
    { text: app.say('boardNewline'), strong: true, newline: true },
    { text: app.say('boardClear'), strong: true, back: true },
    ...WORDS.notesMarks[lang].map((text) => ({ text })),
    ...st.found.map((id) => {
      const word = app.case.words[id];
      return { text: word[lang], colour: KINDS[word.kind].colour };
    })
  ];
  const board = buildBoard(app, panel, area, tiles, (tile) => {
    let text = st.notes;
    if (tile.back) text = zh ? [...text].slice(0, -1).join('') : text.endsWith('\n') ? text.slice(0, -1) : text.replace(/[ \t]*\S+[ \t]*$/, '');
    else if (tile.newline) text += '\n';
    else text += zh || !text || text.endsWith('\n') ? tile.text : ' ' + tile.text;
    if (text.length > LIMIT) return kit.toast(zh ? '笔录已满' : 'Notes are full');
    save(text);
    redraw();
  }, { size: touch ? 28 : 23 });
  // Keep keyboard focus within the board even when the pouch has many rows of slips.
  for (const item of board.focus) {
    item.onFocus = () => {
      const row = item.sprite;
      const content = row.parent;
      const top = row.y + content.y;
      if (top < 0) content.y = -row.y;
      else if (top + item.h > area.h) content.y = area.h - item.h - row.y;
    };
  }
  return board;
}
