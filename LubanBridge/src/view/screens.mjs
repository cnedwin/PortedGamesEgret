// 标题、选关、结算、手记、菜单、设置、帮助和确认。选关的版面由引擎的 web/view 按描述排好（横屏五章一行一章，
// 竖屏一样），这里照排好的方框画按钮。
// The title, level choice, results, the carpenter's notes, the menu, settings, help and questions. The level choice is
// laid out by the engine's web/view from a description (a row a chapter, wide or tall), and buttons are drawn in the
// boxes it gives.
import { titleInk } from './titleInk.mjs';
import { mark } from './marks.mjs';
import { Sprite } from '@egret/engine';
import { titleArt, makeArtRetry } from './art.mjs';
import { planView } from '@egret/engine/web/view';
import { CHAPTERS, LEVELS, levelById } from '../sim/levels.mjs';
import { VEHICLES, weightOf } from '../sim/vehicles.mjs';
import { nextLevel, sealCount, unlocked } from '../saves.mjs';
import { wrap } from './build.mjs';
import { C, brackets, hitBox, panel, landscapeTouchSize, SERIF } from './kit.mjs';
import { paintScenery } from './paint.mjs';

/** A full-screen veil that dims what is under it and takes its taps. */
function veil(game, parent, alpha = 0.5, onTap) {
  const v = new Sprite();
  v.graphics
    .beginFill(C.ink, alpha)
    .drawRect(-2000, -2000, game.width + 4000, game.height + 4000)
    .endFill();
  parent.addChild(v);
  game.onTap(v, () => onTap?.());
  return v;
}

function sealTally(kit, layer, x, y, app, dark = false) {
  const { got, of } = sealCount(app.data());
  const s = new Sprite();
  s.x = x;
  s.y = y;
  layer.addChild(s);
  s.graphics.beginFill(C.lacquer, 0.92).drawRoundRect(0, -24, 178, 48, 6).endFill();
  if (!dark) s.graphics.lineStyle(1, C.brass, 0.65).drawRoundRect(1, -23, 176, 46, 6).lineStyle(0);
  mark(s.graphics, 'seal', 24, 0, 26, C.brass);
  kit.spoken(s, app.say('seals') + '  ' + got + ' / ' + of, { x: 46, y: 0, size: 19, color: C.white, baseline: 'middle' }, 'status');
}

/** A mini game's expanded stage extends past both sides of the design rectangle. */
function mountBounds({ game, miniGame }) {
  const o = miniGame ? game.ui.localToGlobal(0, 0) : { x: 0, y: 0 };
  return { x: -o.x, y: -o.y, w: game.width + 2 * o.x, h: game.height + 2 * o.y };
}

/** The panorama keeps the whole bridge between the title in the sky and the controls below the deck. */
export function titleScreen(app, layer) {
  const { game, kit } = app;
  const W = game.width,
    H = game.height,
    tall = H > W,
    mid = W / 2;
  const zh = app.lang() === 'zh',
    thumb = landscapeTouchSize(game);
  const data = app.data();
  // The full vector site is only needed when decoding the panorama fails. Keep the first frame lightweight.
  const fallback = new Sprite();
  layer.addChild(fallback);
  const frame = mountBounds(app);
  const art = titleArt(game, layer, frame, fallback);
  art.status.watch((state) => {
    if (state !== 'fallback' || fallback.numChildren) return;
    const level = levelById('3-3'),
      scene = paintScenery(level);
    const zoom = Math.min(W / 25, H / 12);
    scene.scaleX = scene.scaleY = zoom;
    scene.x = mid - (level.span * zoom) / 2;
    scene.y = H * 0.58;
    fallback.addChild(scene);
    app.drawReference(scene, level);
  });
  const mount = new Sprite();
  layer.addChild(mount);
  const g = mount.graphics;
  g.beginRadialGradientFill(
    mid,
    tall ? 225 : 90,
    420,
    [
      { offset: 0, color: C.white, alpha: 0.92 },
      { offset: 0.64, color: C.white, alpha: 0.55 },
      { offset: 1, color: C.white, alpha: 0 }
    ],
    tall ? 250 : 155
  )
    .drawRect(0, 0, W, H / 2)
    .endFill();
  g.beginLinearGradientFill(0, H * 0.62, 0, H, [
    { offset: 0, color: C.lacquer, alpha: 0 },
    { offset: 0.45, color: 0x062223, alpha: 0.72 },
    { offset: 1, color: 0x071e20 }
  ])
    .drawRect(frame.x, H * 0.62, frame.w, H * 0.38 - frame.y)
    .endFill();
  g.lineStyle(1.4, C.brass, 0.84).drawRect(frame.x + 10, frame.y + 10, frame.w - 20, frame.h - 20);
  brackets(g, frame.x + 15, frame.y + 15, frame.w - 30, frame.h - 30, C.brass);
  // A few split-brush swallows in the evening haze.
  for (const [x, y, r] of [
    [-197, 58, 9],
    [-221, 34, 16],
    [-257, 55, 11],
    [258, 18, 8],
    [276, 9, 5]
  ]) {
    const cy = (tall ? 354 : 180) + y;
    g.beginFill(C.lacquer, 0.86)
      .moveTo(mid + x - r, cy - r * 0.56)
      .curveTo(mid + x - r * 0.25, cy - r * 0.43, mid + x, cy)
      .curveTo(mid + x + r * 0.42, cy - r * 0.44, mid + x + r, cy - r * 0.47)
      .curveTo(mid + x + r * 0.43, cy - r * 0.26, mid + x, cy + r * 0.28)
      .lineTo(mid + x - r, cy - r * 0.56)
      .endFill();
  }

  const titleY = tall ? 173 : 34;
  if (zh) {
    const logo = new Sprite();
    logo.x = mid - 238;
    logo.y = titleY;
    titleInk(logo.graphics);
    layer.addChild(logo);
    kit.describe(logo, app.say('title'), 'heading');
    const seal = new Sprite();
    seal.x = mid + 215;
    seal.y = titleY + 65;
    seal.rotation = -5;
    seal.graphics.beginFill(0xb53820, 0.97).drawRoundRect(0, 0, 40, 40, 5).endFill();
    seal.graphics.lineStyle(1.3, C.white).drawRect(3, 3, 34, 34);
    layer.addChild(seal);
    kit.text(seal, '班', { x: 20, y: 20, size: 27, fontFamily: SERIF, align: 'center', baseline: 'middle', color: C.white, bold: true });
  } else {
    kit.spoken(
      layer,
      app.say('title'),
      { x: mid, y: titleY + 49, size: tall ? 73 : 66, align: 'center', fontFamily: SERIF, color: C.lacquer, bold: true, baseline: 'middle' },
      'heading'
    );
  }
  const sub = titleY + (zh ? 142 : 114);
  const pad = zh ? (tall ? 161 : 123) : tall ? 276 : 248;
  for (const d of [-1, 1]) {
    g.lineStyle(1.4, 0x8e602d)
      .moveTo(mid + d * pad, sub)
      .lineTo(mid + d * (pad + 54), sub)
      .lineStyle(0);
    g.beginFill(C.cinnabar)
      .drawCircle(mid + d * pad, sub, 3.5)
      .endFill();
  }
  kit.text(layer, app.say('subtitle'), {
    x: mid,
    y: sub,
    align: 'center',
    baseline: 'middle',
    size: zh ? (tall ? 30 : 23) : tall ? 22 : 20,
    fontFamily: SERIF,
    bold: zh,
    color: C.lacquer
  });
  const goal = levelById(nextLevel(data)),
    started = Object.values(data.progress).some((p) => p.passed);
  const by = H - (tall ? 235 : thumb ? 101 : 92);
  const destination = [CHAPTERS[goal.chapter].name[app.lang()], goal.id, goal.name[app.lang()]].join('  ·  ');
  kit.spoken(
    layer,
    destination,
    { x: mid, y: by - (tall ? 94 : 80), size: tall ? (zh ? 26 : 22) : 22, align: 'center', baseline: 'middle', color: C.white, bold: true },
    'status'
  );
  const byMenu = tall ? H - 111 : by,
    dx = tall ? 136 : 283;
  const h = tall ? 100 : thumb || 64,
    mainWidth = tall ? 534 : 308;
  const smallY = tall ? 74 : 28 + Math.max(48, thumb) / 2;
  const buttons = [
    kit.button(
      layer,
      app.say(started ? 'resume' : 'begin'),
      { x: mid, y: by, w: mainWidth, h: h + 14, size: 34, kind: 'primary', icon: 'draw' },
      () => app.go('build', goal.id)
    ),
    kit.button(
      layer,
      app.say('levels'),
      { x: mid - dx, y: byMenu, w: tall ? 260 : 212, h, size: tall ? 30 : 25, kind: 'dark', icon: 'levels' },
      () => app.go('levels')
    ),
    kit.button(
      layer,
      app.say('sandbox'),
      { x: mid + dx, y: byMenu, w: tall ? 260 : 212, h, size: tall ? 30 : 25, kind: 'dark', icon: 'sandbox' },
      () => app.go('build', 'sandbox')
    ),
    kit.button(
      layer,
      app.say('settings'),
      { x: W - (tall ? 286 : 225), y: smallY, w: tall ? 164 : 126, h: tall ? 100 : 48, size: tall ? 26 : 19, kind: 'dark', icon: 'settings' },
      () => app.overlay('settings')
    ),
    kit.button(
      layer,
      app.say('language'),
      { x: W - (tall ? 110 : 93), y: smallY, w: tall ? 164 : 124, h: tall ? 100 : 48, size: tall ? 26 : 19, kind: 'dark', icon: 'language' },
      () => app.setLanguage(zh ? 'en' : 'zh')
    )
  ];
  if (started) sealTally(kit, layer, 30, smallY, app);
  if (app.notice) {
    g.beginFill(C.paper)
      .drawRect(12, H / 2 - 35, W - 24, 70)
      .endFill();
    wrap(app.notice, W - 54, 20).forEach((line, i) =>
      kit.spoken(layer, line, { x: mid, y: H / 2 - 23 + 24 * i, size: 20, color: C.cinnabar, align: 'center' }, 'status')
    );
    app.notice = null;
  }
  const retry = makeArtRetry(app, layer, [art.status], { x: W - 120, y: tall ? 472 : 206, w: 174, h: tall ? 100 : 52, size: tall ? 24 : 20 });
  return { name: 'title', art: art.status, dispose: () => art.status.dispose(), focus: [...buttons, retry].map((b) => b.focusRecord) };
}

/** Miniature elevations of a truss, stone arch, chain bridge, pontoons and roofed crossing. */
function elevation(g, i, x, y, tone) {
  const draw = (...points) => {
    g.moveTo(x + points[0], y + points[1]);
    for (let j = 2; j < points.length; j += 2) g.lineTo(x + points[j], y + points[j + 1]);
  };
  g.smoothing = 0.7;
  g.lineStyle(1.9, tone, 1);
  draw(-43, 9, 43, 9);
  if (i === 0) {
    draw(-39, 9, -26, -12, -13, 9, 0, -12, 13, 9, 26, -12, 39, 9);
    draw(-26, -12, 26, -12);
  } else if (i === 1) {
    g.moveTo(x - 40, y + 12).curveTo(x, y - 37, x + 40, y + 12);
    g.moveTo(x - 40, y + 12).curveTo(x, y - 22, x + 40, y + 12);
    for (const d of [-1, 1]) draw(d * 21, -5, d * 19, -1);
    draw(0, -11, 0, -5);
  } else if (i === 2) {
    g.moveTo(x - 33, y - 18).curveTo(x, y + 18, x + 33, y - 18);
    for (const d of [-1, 1]) {
      draw(d * 42, 6, d * 33, -18, d * 33, 9);
      for (const k of [10, 21]) draw(d * k, -18 * (k / 33) ** 2, d * k, 9);
    }
  } else if (i === 3) {
    draw(-40, 4, 40, 4);
    for (let at = -30; at <= 30; at += 20) {
      draw(at - 8, 9, at - 5, 15, at + 5, 15, at + 8, 9);
      draw(at, 4, at, 9);
    }
  } else {
    for (const at of [-25, 0, 25]) {
      const eave = at ? -6 : -13;
      draw(at - 12, eave, at, eave - 6, at + 12, eave, at - 12, eave);
      for (const d of [-1, 1]) draw(at + 8 * d, eave, at + 8 * d, 9);
    }
  }
  g.lineStyle(1.3, tone, 0.7);
  draw(-35, 20, -8, 20);
  draw(2, 20, 35, 20);
  draw(-17, 24, 11, 24);
  g.lineStyle(0);
  g.smoothing = 0;
}

/** Every chapter keeps its own illustrated header. In portrait the header is above its five stops. */
export function levelsScreen(app, layer) {
  const { game, kit } = app,
    W = game.width,
    H = game.height,
    tall = H > W;
  const lang = app.lang(),
    zh = lang === 'zh',
    data = app.data(),
    thumb = landscapeTouchSize(game);
  const bg = new Sprite();
  layer.addChild(bg);
  const g = bg.graphics, frame = mountBounds(app);
  g.beginLinearGradientFill(0, 0, W, H, [
    { offset: 0, color: 0x184745 },
    { offset: 1, color: 0x061d23 }
  ])
    .drawRect(frame.x, frame.y, frame.w, frame.h)
    .endFill();
  g.lineStyle(1, C.brass, 0.78).drawRect(frame.x + 9, frame.y + 9, frame.w - 18, frame.h - 18);
  brackets(g, frame.x + 9, frame.y + 9, frame.w - 18, frame.h - 18, C.brass);
  const row = (chapter, i) => ({
    type: 'panel',
    name: 'chapter-' + i,
    layout: tall ? 'column' : 'row',
    gap: 8,
    width: 'fill',
    height: 'fill',
    children: [
      { type: 'text', name: 'head-' + i, text: chapter.name[lang], width: tall ? 'fill' : 245, height: tall ? 62 : 'fill' },
      {
        type: 'panel',
        name: 'path-' + i,
        layout: 'row',
        width: 'fill',
        height: 'fill',
        gap: 8,
        children: LEVELS.filter((q) => q.chapter === i).map((l) => ({
          type: 'button',
          name: 'level-' + l.id,
          text: l.id,
          width: 'fill',
          height: 'fill'
        }))
      }
    ]
  });
  const root = {
    type: 'panel',
    name: 'levels',
    layout: 'column',
    padding: 24,
    gap: tall ? 14 : 10,
    width: 'fill',
    height: 'fill',
    children: [
      { type: 'text', name: 'title', text: app.say('levels'), height: tall ? 102 : Math.max(74, thumb), width: 'fill' },
      ...CHAPTERS.map(row)
    ]
  };
  const plan = planView({ label: app.say('levels'), root }, app.frame());
  const rect = (name) => plan.parts[plan.names.get(name)].rect;
  const t = rect('title'),
    midY = t.y + t.height / 2;
  mark(g, 'levels', t.x + 28, midY, 38, C.brass);
  kit.spoken(
    layer,
    app.say('levels'),
    { x: t.x + 62, y: midY, size: 36, fontFamily: SERIF, color: C.white, bold: true, baseline: 'middle' },
    'heading'
  );
  sealTally(kit, layer, t.x + t.width - 350, midY, app, true);
  const back = kit.button(layer, app.say('back'), { x: t.x + t.width - 72, y: midY, w: 144, h: tall ? 100 : 50, size: 24, icon: 'back' }, () =>
    app.go('title')
  );
  const buttons = [],
    next = nextLevel(data);
  CHAPTERS.forEach((chapter, i) => {
    const h = rect('head-' + i),
      cy = h.y + h.height / 2;
    g.beginLinearGradientFill(h.x, h.y, h.x + h.width, h.y + h.height, [
      { offset: 0, color: [0x257064, 0x4a6863, 0x2b5968, 0x216c73, 0x61553a][i] },
      { offset: 1, color: 0x112f33 }
    ])
      .drawRect(h.x, h.y, h.width, h.height)
      .endFill();
    g.beginFill(C.brass).drawRect(h.x, h.y, 3, h.height).endFill();
    elevation(g, i, h.x + 55, cy - 3, C.brass);
    kit.text(layer, chapter.name[lang], {
      x: h.x + 108,
      y: cy,
      size: zh ? 30 : 19,
      bold: true,
      fontFamily: SERIF,
      color: C.white,
      baseline: 'middle'
    });
    if (tall && zh)
      kit.text(layer, chapter.lesson[lang], { x: h.x + h.width - 15, y: cy, size: 20, align: 'right', color: C.paper, baseline: 'middle' });
    for (const l of LEVELS.filter((q) => q.chapter === i)) {
      const r = rect('level-' + l.id),
        open = unlocked(data, l.id, app.allOpen),
        rec = data.progress[l.id],
        current = l.id === next && !rec?.passed;
      const name = l.id + ' ' + l.name[lang] + (open ? '' : ' · ' + app.say('locked'));
      const size = zh ? 24 : l.name[lang].length > 25 ? 16 : tall ? 18 : 17;
      const rows = zh ? [l.name[lang]] : wrap(l.name[lang], r.width - 16, size);
      const button = kit.button(
        layer,
        rows[0],
        {
          x: r.x + r.width / 2,
          y: r.y + r.height / 2,
          w: r.width,
          h: r.height,
          size,
          kind: current ? 'primary' : open ? 'plain' : 'dark',
          name
        },
        () => app.go('build', l.id)
      );
      button.setEnabled(open);
      const ink = current ? C.white : open ? C.ink : 0xc2d3c5;
      button.label.color = ink;
      button.label.y = -(rows.length - 1) * size * 0.54;
      for (let n = 1; n < rows.length; n++)
        kit.text(button, rows[n], { x: 0, y: button.label.y + n * size * 1.08, size, color: ink, align: 'center', baseline: 'middle' });
      const sy = r.height / 2 - (tall ? 22 : 18);
      kit.text(button, l.id, {
        x: 0,
        y: -sy,
        size: tall ? 21 : 16,
        color: current ? C.white : open ? C.inkSoft : C.brass,
        align: 'center',
        baseline: 'middle',
        bold: true
      });
      const marks = new Sprite();
      button.addChild(marks);
      const m = marks.graphics;
      if (l.famous) {
        m.lineStyle(1.5, C.brass);
        for (const d of [-1, 1]) m.moveTo(d * 26, -sy).lineTo(d * (r.width / 2 - 15), -sy);
        m.lineStyle(0);
      }
      if (open) {
        ['pass', 'thrift', 'intact'].forEach((key, j) => {
          const earned = rec?.seals?.[key],
            x = (j - 1) * 19 - 5;
          m.lineStyle(1.5, current ? C.paper : 0xa46539);
          if (earned) m.beginFill(C.cinnabar);
          m.drawRect(x, sy - 5, 10, 10)
            .endFill()
            .lineStyle(0);
        });
      } else mark(m, 'lock', 0, sy, tall ? 21 : 17, 0xaac1b7);
      buttons.push(button);
    }
  });
  return {
    name: 'levels',
    focus: [...buttons, back].map((b) => b.focusRecord),
    focusStart: LEVELS.findIndex((l) => l.id === next),
    back: () => app.go('title')
  };
}

/** A mounted sheet, with a dark title strip that leaves the writing area clear. */
function sheet(app, layer, w, h, title, icon, close, side) {
  const { game, kit } = app;
  veil(game, layer, 0.52, close);
  const p = panel(layer, (game.width - w) / 2, (game.height - h) / 2, w, h);
  hitBox(p, 0, 0, w, h);
  game.onTap(p, () => {});
  const g = p.graphics;
  g.beginLinearGradientFill(0, 0, w, 0, [
    { offset: 0, color: 0x103335 },
    { offset: 1, color: 0x235a50 }
  ])
    .drawRect(6, 6, w - 12, 73)
    .endFill();
  g.beginFill(C.gold)
    .drawRect(6, 79, w - 12, 3)
    .endFill();
  mark(g, icon, 46, 42, 34, C.brass);
  kit.spoken(p, title, { x: 77, y: 42, size: 31, baseline: 'middle', bold: true, fontFamily: SERIF, color: C.white }, 'heading');
  if (side) kit.text(p, side, { x: w - 32, y: 42, size: 21, baseline: 'middle', align: 'right', color: C.paper });
  return p;
}

function actionHeight(game) {
  return game.height > game.width ? 100 : landscapeTouchSize(game) || 56;
}

/** Measure and display wrapped lines together so no translation can trespass on the action row. */
function paragraph(kit, p, text, x, y, width, size, color = C.ink, lineHeight = Math.ceil(size * 1.4)) {
  const rows = wrap(text, width, size);
  rows.forEach((line, n) => {
    if (line) kit.spoken(p, line, { x, y: y + n * lineHeight, size, color });
  });
  return y + rows.length * lineHeight;
}

/** Show the local bridge type, the current task, and the actual convoy before handing over the tools. */
export function tipCard(app, layer, level, close) {
  const { game, kit } = app,
    tall = game.height > game.width,
    lang = app.lang(),
    zh = lang === 'zh';
  const w = tall ? 666 : 784,
    width = w - 80,
    bh = actionHeight(game);
  const lesson = CHAPTERS[level.chapter].lesson[lang];
  const who = level.vehicles.map((v) => app.say('v_' + v) + ' ' + app.say('weight', { n: weightOf(v) })).join(zh ? '、' : ', ');
  const convoy = app.say('vehicles', { list: who }),
    tip = level.tip[lang];
  const size = tall ? 27 : 24,
    meta = tall ? 22 : 20;
  const hintY = 205;
  const divider = hintY + wrap(tip, width, size).length * Math.ceil(size * 1.4) + 12;
  const h = divider + 68 + wrap(convoy, width, meta).length * Math.ceil(meta * 1.4) + bh;
  const p = sheet(app, layer, w, h, app.say('tipTitle'), 'notes', close, CHAPTERS[level.chapter].name[lang] + '  ·  ' + level.id);
  const g = p.graphics;
  g.beginFill(0xb49655, 0.13)
    .drawRect(24, 97, w - 48, 85)
    .endFill();
  elevation(g, level.chapter, 86, 137, C.azurite);
  const lessonSize = zh ? 26 : 20;
  const lessonRows = wrap(lesson, width - 117, lessonSize).length;
  paragraph(kit, p, lesson, 157, 139 - lessonRows * lessonSize * 0.65, width - 117, lessonSize, C.azurite);
  paragraph(kit, p, tip, 40, hintY, width, size);
  g.lineStyle(1.2, C.gold)
    .moveTo(40, divider)
    .lineTo(w - 40, divider)
    .lineStyle(0);
  paragraph(kit, p, convoy, 40, divider + 17, width, meta, C.inkSoft);
  const by = h - 29 - bh / 2;
  kit.spoken(p, Number.isFinite(level.budget) ? app.say('budget', { budget: level.budget }) : app.say('noBudget'), {
    x: 40,
    y: by,
    size: 23,
    baseline: 'middle',
    color: C.cinnabar,
    bold: true
  });
  const ok = kit.button(p, app.say('gotIt'), { x: w - 167, y: by, w: 254, h: bh, size: 25, kind: 'primary', icon: 'check' }, close);
  return { focus: [ok.focusRecord], close };
}

function imprint(app, p, key, x, y, earned, fresh) {
  const { game, kit, sound } = app,
    zh = app.lang() === 'zh';
  const s = new Sprite();
  s.x = x;
  s.y = y;
  s.rotation = earned ? (key === 'thrift' ? 3 : -4) : 0;
  p.addChild(s);
  const g = s.graphics;
  g.beginFill(earned ? C.cinnabar : 0xd4c6a6, 0.96)
    .drawRoundRect(-55, -48, 110, 96, 8)
    .endFill();
  const tone = earned ? C.white : C.inkSoft;
  g.lineStyle(1.5, tone).drawRoundRect(-49, -42, 98, 84, 5).lineStyle(0);
  mark(g, earned ? 'check' : 'close', 0, -22, 21, tone);
  const word = app.say({ pass: 'sealPass', thrift: 'sealThrift', intact: 'sealIntact' }[key]);
  kit.spoken(s, word, { x: 0, y: 11, size: zh ? 31 : 17, align: 'center', baseline: 'middle', color: tone, bold: true, fontFamily: SERIF });
  const description = app.say({ pass: 'sealPassDesc', thrift: 'sealThriftDesc', intact: 'sealIntactDesc' }[key]);
  kit.text(p, description, { x, y: y + 64, size: zh ? 20 : 16, align: 'center', color: C.inkSoft });
  if (fresh && !game.reducedMotion) {
    s.alpha = 0;
    game.after({ pass: 0.18, thrift: 0.41, intact: 0.64 }[key], () => {
      if (s.isDisposed) return;
      s.alpha = 1;
      sound.play('seal');
      game.invalidate?.();
    });
  }
}

/** On a failed crossing, replace the unavailable seals with the actual failure and a repair suggestion. */
export function resultCard(app, layer, { level, outcome, cost, fresh = {}, diagnosis, broken, trial, baseline, delta }, actions) {
  const { game, kit } = app,
    tall = game.height > game.width,
    won = outcome.won;
  const w = tall ? 674 : 808,
    bh = actionHeight(game),
    zh = app.lang() === 'zh';
  const last = LEVELS[LEVELS.length - 1].id === level.id;
  const advance = won && !level.sandbox && !last;
  const items = [
    ...(advance ? [['next', actions.next, 'next']] : []),
    ['again', actions.again, 'draw'],
    ['replay', actions.replay, 'test'],
    ['toLevels', actions.levels, 'levels']
  ];
  const rows = tall && items.length === 4 ? 2 : 1;
  const advice = diagnosis || level.tip[app.lang()];
  const size = tall ? 25 : 23;
  const body = won ? (level.sandbox ? 199 : last ? 372 : 326) : 250 + wrap(advice, w - 103, size).length * Math.ceil(size * 1.4);
  const extra=delta?54:0;
  const h = body + extra + (bh + 12) * rows + 26;
  const p = sheet(
    app,
    layer,
    w,
    h,
    app.say(won ? 'won' : 'lost'),
    won ? 'seal' : 'notes',
    null,
    null
  );
  const pin=kit.button(p,app.say(baseline?'newPin':'pinTrial'),
    {x:w-113,y:42,w:182,h:58,size:22,kind:'plain'},actions.pin);
  if(delta){
    const signed=x=>(x>0?'+':'')+x;
    const brokenAt=t=>t.first?'#'+(t.first.member+1)+(t.first.pull?app.say('pullMark'):app.say('pushMark')):'—';
    const line=delta.different?app.say('loadChanged'):
      app.say('compareCost')+baseline.cost+' → '+trial.cost+'    '+app.say('compareArrive')+baseline.arrived+' → '+trial.arrived+
      (delta.peak===null?'':'    '+app.say('comparePeak')+signed(delta.peak)+app.say('pts'));
    kit.spoken(p,line,{x:w/2,y:body,size:20,align:'center',color:C.azurite},'status');
    if(!delta.different)kit.spoken(p,app.say('firstBroken')+brokenAt(baseline)+' → '+brokenAt(trial)+
      '     '+app.say('beamsChanged')+'+'+delta.added.length+' / −'+delta.removed.length,
      {x:w/2,y:body+26,size:19,align:'center',color:C.ink},'status');
  }
  const metrics = [
    app.say('cost', { cost }),
    Number.isFinite(outcome.time) && app.say('time', { n: outcome.time.toFixed(1) }),
    Number.isFinite(broken ?? outcome.broken) && app.say('brokenCount', { n: broken ?? outcome.broken })
  ].filter(Boolean);
  const budget = Number.isFinite(level.budget) && !level.sandbox;
  if (won && level.sandbox) kit.text(p, app.say('noBudget'), { x: w / 2, y: 165, align: 'center', size: 22, color: C.inkSoft });
  const col = (w - 40) / metrics.length;
  metrics.forEach((text, i) => {
    kit.spoken(
      p,
      text,
      {
        x: 20 + (i + 0.5) * col,
        y: 119,
        size: zh ? 22 : 19,
        baseline: 'middle',
        align: 'center',
        bold: true,
        color: (i === 0 && budget && cost > level.budget) || (i === 2 && (broken ?? outcome.broken) > 0) ? C.cinnabar : C.ink
      },
      'status'
    );
    if (i)
      p.graphics
        .beginFill(C.gold)
        .drawRect(20 + i * col, 109, 1.25, 20)
        .endFill();
  });
  p.graphics
    .beginFill(C.gold, 0.75)
    .drawRect(28, 151, w - 56, 1.3)
    .endFill();
  if (won && !level.sandbox) {
    const seals = { pass: true, thrift: cost <= level.budget, intact: (broken ?? outcome.broken ?? 0) === 0 };
    Object.keys(seals).forEach((key, i) => imprint(app, p, key, w / 2 + (i - 1) * ((w - 46) / 3), 224, seals[key], fresh[key]));
    if (last) kit.spoken(p, app.say('finished'), { x: w / 2, y: 337, size: 19, align: 'center', color: C.azurite });
  } else if (!won) {
    kit.spoken(p, app.say(outcome.reason), { x: 43, y: 177, size: zh ? 27 : 22, color: C.cinnabar, bold: true }, 'status');
    p.graphics
      .beginFill(C.gold)
      .drawRect(43, 230, 3, body - 240)
      .endFill();
    paragraph(kit, p, advice, 62, 228, w - 103, size);
  }
  const columns = items.length / rows,
    bw = (w - 50) / columns;
  const buttons = items.map(([word, fn, icon], i) =>
    kit.button(
      p,
      app.say(word),
      {
        x: 25 + ((i % columns) + 0.5) * bw,
        y: body + extra + 12 + bh / 2 + Math.floor(i / columns) * (bh + 12),
        w: bw - 10,
        h: bh,
        size: tall ? 24 : 21,
        kind: i === 0 ? 'primary' : 'plain',
        icon
      },
      fn
    )
  );
  return { focus: [...buttons,pin].map((b) => b.focusRecord) };
}

function menuLayout(app, layer, close, id) {
  const { game } = app,
    bh = actionHeight(game),
    w = game.height > game.width ? 620 : 568;
  const step = bh + 11,
    h = 121 + step * 5;
  const p = sheet(app, layer, w, h, app.say(id), id, close);
  return { p, row: (i) => ({ x: w / 2, y: 103 + bh / 2 + i * step, w: w - 76, h: bh, size: bh > 80 ? 26 : 23 }) };
}

export function pauseMenu(app, layer, close, { levelId }) {
  const { kit } = app,
    { p, row } = menuLayout(app, layer, close, 'menu');
  const items = [
    ['back', close],
    ['levels', () => app.go('levels')],
    ['settings', () => app.overlay('settings')],
    ['help', () => app.overlay('help')],
    ['title', () => app.go('title')]
  ];
  const buttons = items.map(([id, fn], i) =>
    kit.button(p, app.say(id), { ...row(i), kind: i === 0 ? 'primary' : 'plain', icon: id === 'title' ? 'notes' : id }, fn)
  );
  return { focus: buttons.map((b) => b.focusRecord), levelId };
}

/** One shared action row keeps Close clear of the reset control on narrow touch screens. */
export function settingsOverlay(app, layer, close) {
  const { kit } = app,
    { p, row } = menuLayout(app, layer, close, 'settings');
  const toggle = (key, i) => {
    const words = () => app.say(key) + '  ·  ' + app.say(app.settings()[key] ? 'on' : 'off');
    const b = kit.button(p, words(), row(i), () => {
      app.setSetting(key, !app.settings()[key]);
      b.setText(words());
      b.setOn(app.settings()[key]);
    });
    b.setOn(app.settings()[key]);
    return b;
  };
  const r = row(4),
    half = r.w / 2;
  const buttons = [
    kit.button(p, app.say('language'), { ...row(0), icon: 'language' }, () => app.setLanguage(app.lang() === 'zh' ? 'en' : 'zh')),
    toggle('sound', 1),
    toggle('music', 2),
    toggle('reducedMotion', 3),
    kit.button(p, app.say('resetProgress'), { ...r, w: half - 6, x: r.x - half / 2, icon: 'clear' }, () =>
      app.confirm(app.say('resetAsk'), () => app.resetProgress())
    ),
    kit.button(p, app.say('close'), { ...r, w: half - 6, x: r.x + half / 2, icon: 'close', kind: 'primary' }, close)
  ];
  return { focus: buttons.map((b) => b.focusRecord) };
}

export function helpOverlay(app, layer, close) {
  const { game, kit } = app,
    tall = game.height > game.width,
    w = tall ? 668 : 968,
    bh = actionHeight(game);
  const copy = app.say('helpText'),
    width = w - 78;
  let size = tall ? 25 : 21;
  const height = () => wrap(copy, width, size).length * Math.ceil(size * 1.37) + bh + 165;
  while (size > 14 && height() > game.height - 30) size--;
  const h = height(),
    p = sheet(app, layer, w, h, app.say('help'), 'help', close);
  paragraph(kit, p, copy, 39, 108, width, size, C.ink, Math.ceil(size * 1.37));
  const ok = kit.button(p, app.say('close'), { x: w / 2, y: h - bh / 2 - 29, w: 245, h: bh, size: 24, kind: 'primary', icon: 'close' }, close);
  return { focus: [ok.focusRecord] };
}

export function confirmCard(app, layer, question, yes, close) {
  const { game, kit } = app,
    w = 600,
    bh = actionHeight(game),
    h = 245 + bh;
  const p = sheet(app, layer, w, h, app.say('title'), 'clear');
  paragraph(kit, p, question, 44, 128, w - 88, 26);
  const options = { y: h - bh / 2 - 30, w: 236, h: bh, size: 25 };
  const b1 = kit.button(p, app.say('yes'), { ...options, x: w / 2 - 126, kind: 'primary', icon: 'check' }, () => {
    close();
    yes();
  });
  const b2 = kit.button(p, app.say('no'), { ...options, x: w / 2 + 126, icon: 'close' }, close);
  return { focus: [b2.focusRecord, b1.focusRecord] };
}

export { VEHICLES };
