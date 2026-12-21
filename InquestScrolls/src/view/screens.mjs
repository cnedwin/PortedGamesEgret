// 卷外的几页：标题、序言、卷目、每案前的申状与结案、终卷、设置、说明。每一页都是在 `layer` 里搭出的精灵，
// 返回键盘焦点的列表；横屏和竖屏各排一种版式。
// The pages outside the cases: the title, the prologue, the list of cases, each case's report before and its closing
// after, the end, settings and help. Each is built from sprites in `layer` and returns its list of keyboard stops,
// with one arrangement for a wide screen and one for a tall one.
import { semanticBoundsOf } from '@egret/engine/ui/semantics';
import { Sprite } from '@egret/engine';
import { planLinearLayout } from '@egret/engine/layout';
import { CASES, PROLOGUE, SCROLLS, caseById } from '../sim/cases/index.mjs';
import { currentCase, summary } from '../sim/rules.mjs';
import { INK, PAPER, VERMILION } from './type.mjs';
import { FAINT, RULE, WOOD, at, fitSize, hitBox, shown, touchHeight } from './ui.mjs';

/** Cover the full stage, including the expanded margins. */
async function backdrop(app, layer, artId, { dim = 0 } = {}) {
  const { game } = app;
  const info = app.artInfo(artId);
  const holder = new Sprite();
  layer.addChild(holder);
  if (!info) return { update() {} };
  const s = Math.max(game.screen.width / info.w, game.screen.height / info.h);
  const w = info.w * s,
    h = info.h * s;
  // The half-size picture whenever it is enough for the pixels it covers (and always at low quality): a backdrop drawn
  // every frame costs much less from it.
  const low = app.quality === 'low' || w * app.type.density() <= (info.w / 2) * 1.15;
  await app.pictures.image(app.art(artId + (low ? '-low' : '')), { layer: holder, x: game.screen.width / 2, y: artId === 'bg-rain' ? h / 2 : game.screen.height / 2, width: w, height: h });
  if (dim) {
    const veil = new Sprite();
    veil.graphics.beginFill(0x1a120a, dim).drawRect(0, 0, game.screen.width, game.screen.height).endFill();
    holder.addChild(veil);
  }
  // The backdrop stands still: a still screen keeps its last frame (play draws on demand), where a slow drift of the
  // whole painting made every frame be drawn again.
  return { update() {} };
}

/** The painting stays still on idle frames. Gold rules, title and seal are live type. */
export async function titleScreen(app, layer) {
  const { game, type, kit } = app;
  const W = game.screen.width, H = game.screen.height, tall = H > W, zh = app.lang() === 'zh';
  const back = await backdrop(app, layer, 'bg-rain');
  const mist = new Sprite();
  layer.addChild(mist);
  const deep = 0x081f22;
  for (let i = 0; i < 40; i++) {
    const t = i / 40;
    if (tall) {
      const y = H * (0.42 + t * 0.58);
      mist.graphics.beginFill(deep, Math.min(0.97, 1.65 * t)).drawRect(0, y, W, H * 0.58 / 40 + 0.3).endFill();
    } else {
      const dx = W * 0.34 / 40;
      mist.graphics.beginFill(deep, 0.83 * (1 - t) ** 1.6).drawRect(i * dx, 0, dx + 0.2, H)
        .drawRect(W - (i + 1) * dx, 0, dx + 0.2, H).endFill();
    }
  }
  const gold = 0xf0d6a1;
  const line = (text, x, y, size, colour = PAPER, brush = false) =>
    at(type.label(layer, text, { size, colour, brush, align: 'center', middle: true }), x, y);
  const started = Object.values(app.progress().cases).some(s => s.opened);
  const complete = CASES.filter(c => app.progress().cases[c.id]?.solved).length;
  const cx = tall ? W / 2 : W - Math.min(200, W * 0.142);
  const cy = tall ? H - 555 : H * 0.48;
  const size = tall ? 96 : Math.min(114, Math.round(H * 0.15));
  const word = app.say('title', {}, 'zh');
  for (const [i, ch] of [...word].entries()) {
    const x = tall ? cx + (i - 1.5) * 104 - 22 : cx;
    const y = tall ? cy : cy + (i - 1.5) * size * 1.04;
    line(ch, x + 3, y + 4, size, deep, true);
    line(ch, x, y, size, 0xfff3d6, true);
  }
  kit.seal(layer, tall ? cx + 222 : cx + 74, tall ? cy + 13 : cy + size * 1.83, tall ? 56 : 52, '洗冤');
  const cap = tall ? cy + 88 : cy + size * 2.15 + 30;
  line(zh ? app.say('subtitle') : app.say('title'), cx, cap, tall ? 32 : 24, gold);
  if (!tall) line(zh ? app.say('title', {}, 'en') : app.say('subtitle'), cx, cap + 34, 18);
  const menuX = tall ? W / 2 : Math.min(240, W * 0.155);
  const bh = tall ? 92 : touchHeight(game, 64);
  const menuY = tall ? H - 303 : H - (bh * 3 + 76);
  const mw = tall ? 492 : 300;
  const chapter = started && complete < 6 ? caseById(currentCase(app.progress())).title[app.lang()] : '';
  const legend = started ? (zh ? '已结 ' : 'Closed ') + complete + ' / 6' + (chapter ? '   ·   ' + chapter : '') : (zh ? '淳祐年间    ·    白蘋县' : 'Baipin County   ·   Southern Song');
  line(legend, menuX, menuY - bh / 2 - 38, fitSize(type, legend, tall ? 27 : 22, mw + 20), gold);
  const focus = [];
  function action(key, x, y, w, primary, handler) {
    const text = app.say(key);
    const b = kit.button(layer, text, { x, y, w, h: bh, size: tall ? 35 : primary ? 33 : 26, primary, dark: true }, handler);
    focus.push(b.focusRecord);
  }
  const finished = complete === CASES.length;
  action(finished ? 'end' : started ? 'resume' : 'begin', menuX, menuY, mw, true,
    () => app.go(finished ? 'ending' : started ? 'resume' : 'begin'));
  action('caseList', menuX, menuY + bh + 16, mw, false, () => app.go('list'));
  action('settings', menuX - (mw + 12) / 4, menuY + 2 * (bh + 16), mw / 2 - 6, false, () => app.overlay('settings'));
  action('help', menuX + (mw + 12) / 4, menuY + 2 * (bh + 16), mw / 2 - 6, false, () => app.overlay('help'));
  const langBtn = kit.button(layer, zh ? 'English' : '中文', { x: W - (tall ? 116 : 100), y: 22 + bh / 2, w: tall ? 182 : 154, h: bh, size: tall ? 28 : 22, dark: true, brush: false }, () => app.setLanguage(zh ? 'en' : 'zh'));
  focus.push(langBtn.focusRecord);
  if (app.notice) {
    const width = Math.min(W - 230, 720);
    const note = kit.panel(layer, 16, 20, width, 76);
    at(type.label(note, app.notice, { size: fitSize(type, app.notice, 23, width - 32), colour: VERMILION, align: 'center', middle: true }), width / 2, 38);
    app.notice = null;
  }
  return { name: 'title', focus, update: back.update };
}

/** A page of story: a painting behind, a sheet of paper with a heading and paragraphs, and buttons under it. */
async function storyPage(app, layer, { art, heading, paragraphs, buttons: given, seal }) {
  const { game, type, kit } = app;
  const lang = app.lang();
  const portrait = game.screen.height > game.screen.width;
  const back = await backdrop(app, layer, art, { dim: 0.35 });
  const scope = game.engine.createScope();
  const W = portrait ? game.screen.width - 40 : Math.min(game.screen.width - 80, lang === 'en' ? 996 : 880);
  const X = (game.screen.width - W) / 2;
  const height = Math.min(game.screen.height - 62, portrait ? 1060 : 800);
  const sheet = kit.panel(layer, X, (game.screen.height - height) / 2, W, height);
  sheet.graphics.beginFill(RULE, 0.55).drawRect(48, 90, W - 96, 2).endFill();
  const head = type.label(sheet, heading, { size: fitSize(type, heading, 40, W - (seal ? 236 : 90), true), brush: true, align: 'center' });
  head.x = W / 2;
  head.y = 34;
  const bh = touchHeight(game, portrait ? 88 : 60);
  let size = lang === 'zh' ? (portrait ? 31 : 28) : portrait ? 26 : 23;
  const para = type.paragraph(scope, { text: paragraphs.join('\n\n'), width: W - 100, size, lineHeight: Math.round(size * 1.75), locale: lang });
  para.holder.x = 50;
  para.holder.y = 104;
  sheet.addChild(para.holder);
  try {
    let metrics = await para.ready;
    while (metrics?.height > height - bh - 156 && size > 16) {
      size--;
      metrics = await para.set({ size, lineHeight: Math.ceil(size * 1.48) });
    }
  } catch (error) {
    scope.dispose();
    throw error;
  }
  if (seal) kit.stamp(sheet, W - 80, 70, 84, seal);
  const row = new Sprite();
  sheet.addChild(row);
  const plan = planLinearLayout({ axis: 'horizontal', items: given.map(() => ({ width: 210, height: bh })), gap: 18 });
  row.x = (W - plan.width) / 2;
  row.y = sheet.panelHeight - bh - 36;
  const buttons = given.map(([text, onTap, primary], i) => kit.button(row, text, { x: plan.placements[i].x + 105, y: bh / 2, w: 210, h: bh, primary, size: portrait ? 30 : 25 }, onTap));
  // The primary button (open, next) holds the focus first, so Enter goes on with the story.
  return { focus: buttons.map((b) => b.focusRecord), focusStart: Math.max(0, given.findIndex((b) => b[2])), update: (dt) => back.update(dt), dispose: () => scope.dispose() };
}

export function prologueScreen(app, layer) {
  return storyPage(app, layer, {
    art: 'bg-title',
    heading: app.say('prologueTitle'),
    paragraphs: PROLOGUE[app.lang()],
    buttons: [[app.say('next'), () => app.go('intro', 'c1'), true]]
  }).then((s) => ({ ...s, name: 'prologue' }));
}

export function introScreen(app, layer, caseId) {
  const c = caseById(caseId);
  const lang = app.lang();
  return storyPage(app, layer, {
    art: app.sceneArt(caseId),
    heading: `${c.title[lang]}`,
    paragraphs: [`${c.place[lang]} · ${c.time[lang]}`, ...c.intro[lang]],
    buttons: [
      [app.say('back'), () => app.go('list')],
      [app.say('open'), () => app.go('case', caseId), true]
    ]
  }).then((s) => ({ ...s, name: 'intro' }));
}

export function outroScreen(app, layer, caseId) {
  const c = caseById(caseId);
  const lang = app.lang();
  const i = CASES.findIndex((x) => x.id === caseId);
  const next = CASES[i + 1];
  const buttons = [[app.say('toList'), () => app.go('list')]];
  if (next) buttons.push([app.say('nextCase'), () => app.go('intro', next.id), true]);
  else buttons.push([app.say('end'), () => app.go('ending'), true]);
  return storyPage(app, layer, { art: app.sceneArt(caseId), heading: `${app.say('caseClosed')} · ${c.title[lang]}`, paragraphs: c.outro[lang], buttons, seal: '结案' }).then((s) => ({ ...s, name: 'outro' }));
}

export function endingScreen(app, layer) {
  const c = caseById('c6');
  return storyPage(app, layer, {
    art: 'bg-title',
    heading: app.say('end'),
    paragraphs: c.ending[app.lang()],
    buttons: [
      [app.say('toList'), () => app.go('list')],
      [app.say('title'), () => app.go('title'), true]
    ],
    seal: '洗冤'
  }).then((s) => ({ ...s, name: 'ending' }));
}

export async function listScreen(app, layer) {
  const { game, type, kit } = app;
  const lang = app.lang(), zh = lang === 'zh';
  const W = game.screen.width, H = game.screen.height, tall = H > W;
  const back = await backdrop(app, layer, 'bg-title', { dim: 0.66 });
  const focus = [], previews = [];
  const top = tall ? 134 : touchHeight(game, 58) + 40;
  at(type.label(layer, app.say('caseList'), { size: tall ? 52 : 42, brush: true, colour: PAPER, align: 'center', middle: true }), W / 2, top / 2);
  const colW = tall ? W - 48 : Math.min(520, (W - 100) / 3);
  const colH = tall ? (H - top - 60) / 3 : Math.min(H - top - 40, 700);
  const deskX = (W - 3 * colW - 44) / 2;
  const current = currentCase(app.progress());
  for (const [i, scroll] of SCROLLS.entries()) {
    const x = tall ? 24 : deskX + i * (colW + 22);
    const y = tall ? top + i * (colH + 18) : (H + top - colH) / 2 - 8;
    const p = kit.panel(layer, x, y, colW, colH);
    p.graphics.beginFill(WOOD).drawRect(12, 12, colW - 24, 56).endFill();
    at(type.label(p, scroll.title[lang], { size: 28, brush: true, colour: 0xf6deb3, middle: true, align: 'center' }), colW / 2, 40);
    for (const [j, id] of scroll.cases.entries()) {
      const c = caseById(id), s = summary(app.progress(), id);
      const cw = colW - 36, ch = (colH - 110) / 2;
      const card = at(new Sprite(), 18, 78 + j * (ch + 12));
      p.addChild(card);
      const artW = tall ? Math.floor(cw * 0.32) : cw, artH = tall ? ch : Math.floor(ch * 0.44);
      const crop = new Sprite();
      card.addChild(crop);
      crop.mask = { x: 0, y: 0, width: artW, height: artH };
      const info = app.artInfo(app.sceneArt(id));
      const scale = Math.max(artW / info.w, artH / info.h);
      previews.push(app.pictures.image(app.art(app.sceneArt(id) + '-low'), { layer: crop, x: artW / 2, y: artH / 2, width: info.w * scale, height: info.h * scale }));
      crop.alpha = s.unlocked ? 1 : 0.53;
      const tx = (tall ? artW : 0) + 14, ty = tall ? 0 : artH;
      const lineH = (ch - ty) / 3, available = cw - tx - 10;
      const title = (zh ? '一二三四五六'[CASES.indexOf(c)] : CASES.indexOf(c) + 1) + ' · ' + c.title[lang];
      const status = !s.unlocked ? app.say('locked') : s.solved ? app.say('solved') : app.say('sealedOf', { n: s.sealed, m: s.pages });
      const detail = s.unlocked ? app.say('pouch') + ' ' + s.found + ' / ' + s.words + (s.hints ? '    ' + app.say('hintsUsed', {n:s.hints}) : '') : c.place[lang];
      const flag = (app.progress().cases[id]?.inference || app.progress().cases[id]?.widthCompared) ? (zh ? '   ·   已对勘' : '   ·   Linked') : '';
      const label = (text, line, colour, size) => at(type.label(card, text, { size: fitSize(type, text, size, available, line === 0), brush: line === 0, middle: true, colour }), tx, ty + (line + 0.5) * lineH);
      label(title, 0, s.unlocked ? INK : FAINT, tall ? 32 : 27);
      label(detail, 1, FAINT, tall ? 23 : 19);
      label(status + flag, 2, s.unlocked ? VERMILION : FAINT, tall ? 25 : 21);
      card.graphics.beginFill(s.unlocked ? 0xfff9ec : 0xe6ddc9).drawRect(0, 0, cw, ch).endFill();
      if (s.solved) kit.seal(card, artW - 40, artH / 2, 62, '结案');
      const open = () => {
        if (!s.unlocked) return kit.toast(zh ? '请先结前一案' : 'Close the previous case first');
        app.sound.play('paper');
        app.go(s.solved || app.progress().cases[id]?.opened ? 'case' : 'intro', id);
      };
      const target = new Sprite();
      card.addChild(target);
      hitBox(target, 0, 0, cw, ch);
      game.onTap(target, open);
      focus.push({ sprite: target, ox: 0, oy: 0, w: cw, h: ch, activate: open });
      const node = app.semantics.add({ id: 'volume-' + id, role: 'button', onActivate: open,
        describe: () => ({ name: title + ' ' + status, bounds: semanticBoundsOf(target), disabled: !s.unlocked, hidden: !shown(target) }) });
      target.dropSemantic = () => node.remove();
    }
  }
  const bh = tall ? 88 : touchHeight(game, 54);
  focus.push(kit.button(layer, app.say('back'), { x: 112, y: top / 2, w: 168, h: bh, size: tall ? 30 : 24, dark: true }, () => app.go('title')).focusRecord);
  await Promise.all(previews);
  return { focus, focusStart: CASES.findIndex(c => c.id === current), update: back.update, name: 'list' };
}

/** Settings as an overlay on whatever screen is showing. */
export function settingsOverlay(app, layer, close) {
  const { game, type, kit } = app;
  const lang = app.lang();
  const root = new Sprite();
  layer.addChild(root);
  kit.veil(root, 0.45, close);
  const bh = touchHeight(game, game.screen.height > game.screen.width ? 86 : 52);
  const W = Math.min(650, game.screen.width - 40), H = 175 + bh * 5;
  const p = kit.panel(root, (game.screen.width - W) / 2, (game.screen.height - H) / 2, W, H);
  hitBox(p, 0, 0, W, H);
  game.onTap(p, () => {});
  const head = type.label(p, app.say('settings'), { size: 34, brush: true, align: 'center' });
  head.x = W / 2;
  head.y = 24;
  const rows = [
    ['language', () => (lang === 'zh' ? '中文' : 'English'), () => app.setLanguage(lang === 'zh' ? 'en' : 'zh')],
    ['sound', () => app.say(app.settings().sound ? 'on' : 'off'), () => app.setSetting('sound', !app.settings().sound)],
    ['music', () => app.say(app.settings().music ? 'on' : 'off'), () => app.setSetting('music', !app.settings().music)],
    ['reducedMotion', () => app.say(app.settings().reducedMotion ? 'on' : 'off'), () => app.setSetting('reducedMotion', !app.settings().reducedMotion)]
  ];
  const focus = [];
  const plan = planLinearLayout({ axis: 'vertical', items: rows.map(() => ({ width: W - 80, height: bh })), gap: 9 });
  rows.forEach(([key, value, toggle], i) => {
    const y = 96 + plan.placements[i].y;
    const l = type.label(p, app.say(key), { size: 24, middle: true });
    l.x = 44;
    l.y = y + bh / 2;
    const b = kit.button(p, value(), { x: W - 130, y: y + bh / 2, w: 170, h: bh, size: 26, brush: false }, () => {
      toggle();
      b.setText(value());
    });
    focus.push(b.focusRecord);
  });
  const reset = kit.button(p, app.say('resetProgress'), { x: 161, y: H - 23 - bh / 2, w: 250, h: bh, size: 25 }, () => app.confirm(app.say('resetAsk'), () => app.resetProgress()));
  const done = kit.button(p, app.say('close'), { x: W - 128, y: H - 23 - bh / 2, w: 196, h: bh, primary: true, size: 26 }, close);
  focus.push(reset.focusRecord, done.focusRecord);
  return { root, focus };
}

export function helpOverlay(app, layer, close) {
  const { game, type, kit } = app;
  const lang = app.lang();
  const root = new Sprite();
  layer.addChild(root);
  kit.veil(root, 0.45, close);
  const portrait = game.screen.height > game.screen.width;
  const bh = touchHeight(game, portrait ? 86 : 56);
  const W = portrait ? Math.min(860, game.screen.width - 30) : Math.min(1190, game.screen.width - 60);
  const H = Math.min(portrait ? 1200 : 830, game.screen.height - 40);
  const p = kit.panel(root, (game.screen.width - W) / 2, (game.screen.height - H) / 2, W, H);
  hitBox(p, 0, 0, W, H);
  game.onTap(p, () => {});
  const head = type.label(p, app.say('help'), { size: 34, brush: true, align: 'center' });
  head.x = W / 2;
  head.y = 22;
  const scope = game.engine.createScope();
  const size = portrait ? (lang === 'zh' ? 28 : 24) : (lang === 'zh' ? 26 : 22);
  const body = type.paragraph(scope, { text: app.say('helpBody') + '\n\n' + app.say('keysHint'), width: W - 80, size, lineHeight: Math.round(size * 1.7), locale: lang });
  body.holder.x = 40;
  body.holder.y = 86;
  p.addChild(body.holder);
  void body.ready.then(async metrics => {
    let current = size;
    while (metrics && !scope.signal.aborted && metrics.height > H - bh - 136 && current > 16) {
      current--;
      metrics = await body.set({ size: current, lineHeight: Math.ceil(current * 1.52) });
    }
  });
  const done = kit.button(p, app.say('close'), { x: W / 2, y: H - 24 - bh / 2, w: 200, h: bh, primary: true, size: 26 }, close);
  return { root, focus: [done.focusRecord], dispose: () => scope.dispose() };
}

/** A yes-or-no question over everything. */
export function confirmOverlay(app, layer, question, yes, close) {
  const { game, type, kit } = app;
  const root = new Sprite();
  layer.addChild(root);
  kit.veil(root, 0.5, close);
  const bh = touchHeight(game, game.screen.height > game.screen.width ? 86 : 54);
  const W = Math.min(600, game.screen.width - 40), H = 190 + bh;
  const p = kit.panel(root, (game.screen.width - W) / 2, (game.screen.height - H) / 2, W, H);
  hitBox(p, 0, 0, W, H);
  game.onTap(p, () => {});
  const scope = game.engine.createScope();
  const q = type.paragraph(scope, { text: question, width: W - 70, size: 23, locale: app.lang(), align: 'center' });
  q.holder.x = 35;
  q.holder.y = 34;
  p.addChild(q.holder);
  const no = kit.button(p, app.say('no'), { x: W / 2 - 110, y: H - 24 - bh / 2, w: 190, h: bh, size: 24 }, close);
  const ok = kit.button(p, app.say('yes'), { x: W / 2 + 110, y: H - 24 - bh / 2, w: 190, h: bh, primary: true, size: 24 }, () => {
    close();
    yes();
  });
  return { root, focus: [no.focusRecord, ok.focusRecord], dispose: () => scope.dispose() };
}
