// 判词：最后一案各页都核实之后，玩家亲手写下主使、同谋和罪名。点一个框，引擎的画布文字输入就在框上放一个平台
// 文本框（中文输入法照常可用），写完收起，字由游戏自己画。小游戏只有一块画布、没有文本框，改用字盘：点字拼出判词。
// The verdict: once the last case's pages are all sealed, the player writes who was behind it, who helped and what
// they did. Tapping a box makes the engine's canvas text input put a platform text field over it (Chinese input
// methods work as usual); when it is done the field goes and the game draws the words. A mini game has one canvas
// and no text field, so there the player builds the verdict from a board of characters instead.
import { Sprite } from '@egret/engine';
import { semanticBoundsOf } from '@egret/engine/ui/semantics';
import { breakLines } from './plainText.mjs';
import { createBrowserTextInput } from '@egret/engine/web/text-input';
import { judgeVerdict, submitVerdict } from '../sim/rules.mjs';
import { INK, PAPER, VERMILION } from './type.mjs';
import { buildBoard } from './board.mjs';
import { FAINT, RULE, WOOD, at, fitSize, hitBox, shown, touchHeight } from './ui.mjs';

/**
 * Open the verdict of case `c` over `layer`. `app` gives game, type, kit, lang(), say(key), st, save(), board (true
 * when there is no text field), onDone(), onClose().
 */
export function openVerdict(layer, c, app) {
  const { game, type, kit } = app;
  const lang = app.lang();
  const v = c.verdict;
  const st = app.st;
  const portrait = game.screen.height > game.screen.width;
  const zh = lang === 'zh';
  const answers = Object.fromEntries(v.fields.map(({ id }) => {
    const value = st.verdict?.answers?.[id];
    return [id, typeof value === 'string' ? value : ''];
  }));
  const root = new Sprite();
  layer.addChild(root);
  kit.veil(root, 0.55);
  const bh = touchHeight(game, portrait ? 86 : 56);
  const W = portrait ? game.screen.width - 24 : Math.min(game.screen.width - 48, 1080),
    H = portrait ? Math.min(game.screen.height - 40, app.board ? 1200 : 914) : Math.min(game.screen.height - 50, 820);
  const X = (game.screen.width - W) / 2,
    Y = portrait && !app.board ? Math.min(62, (game.screen.height - H) / 2) : (game.screen.height - H) / 2;
  const panel = kit.panel(root, X, Y, W, H);
  hitBox(panel, 0, 0, W, H);
  game.onTap(panel, () => {});
  const headH = bh + 26, headY = 12 + headH / 2;
  const size = portrait ? 29 : 24;
  panel.graphics.beginFill(WOOD).drawRect(12, 12, W - 24, headH).endFill();
  panel.graphics.beginFill(0xb78a47).drawRect(12, headH + 12, W - 24, 3).endFill();
  at(type.label(panel, v.title[lang], { size: 38, colour: PAPER, brush: true, middle: true }), 34, headY);
  const past = app.onArchive && kit.button(panel, zh ? '前案' : 'Past cases', {
    x: W - 282, y: headY, w: 164, h: bh, size, dark: true
  }, () => { if (!st.solved) app.onArchive(); });
  const inspect = kit.button(panel, zh ? '查卷' : 'Dossier', {
    x: W - 110, y: headY, w: 144, h: bh, size, dark: true
  }, () => { if (!st.solved) app.onDossier(); });

  const scope = game.engine.createScope();
  const boardH = app.board ? (portrait ? 330 : 210) : 0;
  const fieldTop = headH + (portrait ? 122 : 74), fieldGap = 12;
  const footerH = bh + 50;
  const promptText = zh ? '写下主使、同谋与至少两类罪名。' : 'Name the instigator, the accomplice and at least two crimes.';
  const prompt = type.paragraph(scope, { text: promptText, width: W - 68, size: portrait ? 27 : 22, locale: lang });
  at(prompt.holder, 34, headH + 30);
  panel.addChild(prompt.holder);
  const fieldH = Math.min(bh, Math.floor((H - fieldTop - footerH - boardH - fieldGap * 2) / 3));
  const heights = { chief: fieldH, partner: fieldH, crimes: H - fieldTop - fieldH * 2 - fieldGap * 2 - footerH - boardH };
  const fields = {};
  let y = fieldTop;
  let active = 'chief';
  for (const f of v.fields) {
    const box = { x: 34 + 130, y, w: W - 34 - 130 - 34, h: heights[f.id] };
    const l = type.label(panel, f.label[lang], { size: fitSize(type, f.label[lang], size, 118, true), brush: true, middle: true });
    l.x = 34;
    l.y = y + fieldH / 2;
    const s = new Sprite();
    s.x = box.x;
    s.y = box.y;
    panel.addChild(s);
    const step = size + 9;
    const count = f.multiline ? Math.max(1, Math.floor((box.h - 16) / step)) : 1;
    const lines = Array.from({ length: count }, (_, i) => at(type.label(s, '', {
      size, middle: true, colour: INK, locale: lang
    }), 14, count > 1 ? 10 + step * (i + 0.5) : box.h / 2));
    fields[f.id] = { f, box, s, lines };
    if (app.semantics) {
      const field = app.semantics.add({
        id: 'verdict-' + f.id, role: 'button', onActivate: () => focusField(f.id),
        describe: () => ({
          name: [f.label[lang], answers[f.id]].filter(Boolean).join(' · '),
          bounds: semanticBoundsOf(s), hidden: !shown(s), disabled: st.solved
        })
      });
      s.dropSemantic = () => field.remove();
    }
    hitBox(s, 0, 0, box.w, box.h);
    game.onTap(s, () => focusField(f.id));
    y += box.h + fieldGap;
  }
  const draw = () => {
    for (const [id, fl] of Object.entries(fields)) {
      const g = fl.s.graphics;
      g.clear();
      g.beginFill(0xfbf6ea, 1).drawRect(0, 0, fl.box.w, fl.box.h).endFill();
      g.lineStyle(id === active ? 3 : 1.5, id === active ? VERMILION : RULE, 1).drawRect(0, 0, fl.box.w, fl.box.h);
      g.lineStyle(0, 0, 0);
      hitBox(fl.s, 0, 0, fl.box.w, fl.box.h);
      const text = answers[id], width = fl.box.w - 28;
      const rows = breakLines(text, width - size, ch => type.measure(ch, size));
      fl.lines.forEach((line, i) => {
        const row = rows[i];
        let part = row ? text.slice(row.start, row.end) : '';
        if (rows.length > fl.lines.length && i === fl.lines.length - 1) part = part.trimEnd() + '…';
        if (!text && !i) part = app.board ? (zh ? '选字' : 'Pick a tile') : (zh ? '点此书写' : 'Tap to write');
        line.setText(part, fitSize(type, part, size, width));
        line.setColour(text ? INK : FAINT);
      });
    }
  };

  // Both input methods share the same version-one draft. Never persist an uncommitted IME candidate.
  function saveDraft() {
    if (st.solved) return;
    st.verdict = { answers: { ...answers }, ok: false };
    const saved = app.save() !== false;
    if (!closed) showStatus(saved ? (zh ? '草稿已存' : 'Draft saved') : (zh ? '存档失败' : 'Save failed'), !saved);
  }

  // The platform text field, or the board.
  let input = null;
  if (!app.board)
    input = createBrowserTextInput({ canvas: game.canvas, logicalWidth: game.screen.width, logicalHeight: game.screen.height, onError: (e) => console.warn('verdict', e) });
  function focusField(id) {
    if (closed || st.solved) return;
    active = id;
    draw();
    if (!input) return;
    const fl = fields[id];
    const original = answers[id];
    app.editing = true;
    input.open({
      x: X + fl.box.x,
      y: Y + fl.box.y,
      width: fl.box.w,
      height: fl.box.h,
      value: answers[id],
      multiline: !!fl.f.multiline,
      maxLength: fl.f.multiline ? 120 : 20,
      fontFamily: `${app.type.families.song}, serif`,
      fontSize: size,
      color: INK,
      backgroundColor: 0xfffdf6,
      padding: 12,
      label: fl.f.label[lang],
      locale: lang === 'zh' ? 'zh-CN' : 'en',
      onChange({ value, composing }) {
        if (composing || closed || st.solved || answers[id] === value) return;
        answers[id] = value;
        saveDraft();
      },
      onCommit(value) {
        app.editing = false;
        if (st.solved) return;
        answers[id] = value.trim();
        saveDraft();
        if (!closed) draw();
      },
      onCancel() {
        app.editing = false;
        if (closed || st.solved) return;
        answers[id] = original;
        saveDraft();
        draw();
      }
    });
  }

  let board = null;
  if (app.board) {
    const area = { x: 34, y: H - footerH - boardH, w: W - 68, h: boardH - 10 };
    const tiles = [{ text: app.say('boardClear'), strong: true, back: true }, ...(lang === 'zh' ? [...v.board.zh] : v.board.en).map((t) => ({ text: t }))];
    board = buildBoard(app, panel, area, tiles, (t) => {
      if (closed || st.solved) return;
      if (t.back) answers[active] = lang === 'zh' ? [...answers[active]].slice(0, -1).join('') : answers[active].replace(/(^|,\s*)[^,]*$/, '');
      else answers[active] = lang === 'zh' ? answers[active] + t.text : answers[active] ? answers[active] + ', ' + t.text : t.text;
      saveDraft();
      draw();
    });
  }
  const boardTap = board && ((t) => board.tap(t));

  const result = type.label(panel, '', { size: 22, colour: VERMILION, middle: true });
  result.x = 34;
  result.y = H - 24 - bh / 2;
  function showStatus(message, failed = false) {
    result.setText(message, fitSize(type, message, size, W - 436));
    result.setColour(failed ? VERMILION : WOOD);
  }
  if (st.verdict) showStatus(zh ? '续写判词' : 'Draft restored');
  const submit = kit.button(panel, app.say('submit'), { x: W - 120, y: result.y, w: 170, h: bh, primary: true, size: 26 }, () => send());
  const back = kit.button(panel, app.say('back'), { x: W - 310, y: result.y, w: 150, h: bh, size: 24 }, () => close());
  function send() {
    if (closed || st.solved) return;
    input?.commit?.();
    const judged = submitVerdict(st, c, answers);
    app.save();
    if (judged.ok) {
      app.sound?.play('right');
      showStatus(zh ? '定谳' : 'Sealed');
      kit.stamp(panel, W - 113, headH + 64, 84, '定谳');
      past?.setEnabled(false);
      inspect.setEnabled(false);
      back.setEnabled(false);
      submit.setEnabled(false);
      game.after(game.reducedMotion ? 0.3 : 1.6, () => {
        close();
        app.onDone();
      });
    } else {
      app.sound?.play('wrong');
      const incomplete = v.fields.some(f => !answers[f.id].trim());
      showStatus(incomplete ? (zh ? '尚未写全' : 'Fill all fields') : (zh ? '有疑，查卷再判' : 'Recheck the files'), true);
    }
  }
  draw();
  let closed = false;
  function close() {
    if (closed) return;
    closed = true;
    input?.commit?.();
    if (app.board && !st.solved) {
      st.verdict = { answers: { ...answers }, ok: false };
      app.save();
    }
    input?.dispose();
    app.editing = false;
    type.discard(root);
    scope.dispose();
    app.onClose?.();
  }
  return {
    close,
    send,
    focusField,
    /** For tests: write the answers directly, as a player would type them. */
    write: (given) => {
      Object.assign(answers, given);
      draw();
    },
    judge: () => judgeVerdict(c, answers),
    /** For tests: build each answer by tapping the board's tiles, as a mini game player would. */
    boardWrite: (given) => {
      if (!boardTap) return false;
      for (const [id, text] of Object.entries(given)) {
        active = id;
        answers[id] = '';
        for (const piece of lang === 'zh' ? [...text] : text.split(/,\s*/)) if (!boardTap(piece)) return false;
      }
      draw();
      return Object.keys(given).every((id) => answers[id] === given[id]);
    },
    focus: [
      ...Object.keys(fields).map((id) => ({ sprite: fields[id].s, ox: 0, oy: 0, w: fields[id].box.w, h: fields[id].box.h, activate: () => focusField(id) })),
      ...(board?.focus ?? []),
      ...(past ? [past.focusRecord] : []), inspect.focusRecord,
      back.focusRecord,
      submit.focusRecord
    ],
    root
  };
}
