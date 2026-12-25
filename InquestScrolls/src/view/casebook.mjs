// 一案的画面：现场在下，上面一条木色的横栏写着案名，右边是卷宗、笔录、提示、菜单；左下角是词囊里的词数。
// 点证物打开卷片，卷宗里核验，全部核实就结案（最后一案还要写判词）。第一案由仵作老秦一步一步教。
// One case on screen: the scene underneath, a wooden bar across the top with the case's name and, on the right, the
// dossier, notes, hint and menu; the number of words in the pouch at the bottom left. Tapping evidence opens its card,
// the dossier is where pages are checked, and when every page is sealed the case closes (the last case asks for the
// verdict first). In the first case Old Qin, the coroner's aide, teaches each step.
import { Sprite } from '@egret/engine';
import { createBrowserHoverInput } from '@egret/engine/web/hover';
import { planLinearLayout } from '@egret/engine/layout';
import { linkedSpot } from '../sim/inquiry.mjs';
import { caseById } from '../sim/cases/index.mjs';
import { caseState, collect, nextHint, pagesDone, seeSpot, wordsOfSpot } from '../sim/rules.mjs';
import { openCard } from './card.mjs';
import { openDossier } from './dossier.mjs';
import { openReview } from './review.mjs';
import { openArchive } from './archive.mjs';
import { openNotes } from './notes.mjs';
import { openVerdict } from './verdict.mjs';
import { buildScene } from './scene.mjs';
import { SCENES, caseArt, pictureOf } from './scenes.mjs';
import { INK, PAPER, VERMILION } from './type.mjs';
import { WOOD, at, fitSize, touchHeight, hitBox, kids, shown } from './ui.mjs';

export async function caseScreen(app, layer, caseId) {
  const { game, type, kit } = app;
  const lang = app.lang();
  const c = caseById(caseId);
  const st = caseState(app.progress(), caseId);
  const alreadySolved = st.solved;
  const portrait = game.screen.height > game.screen.width;
  if (!st.opened) {
    st.opened = true;
    app.save();
  }
  const th = touchHeight(game, portrait ? 86 : 54);
  const topH = portrait ? 86 : th + 20, bottomH = portrait ? th + 36 : 0;
  const area = { x: 0, y: 0, w: game.screen.width, h: game.screen.height - bottomH };
  const sceneLayer = new Sprite();
  layer.addChild(sceneLayer);
  const layout = SCENES[caseId];
  // On a narrow first visit, start with Old Qin and the mat together in the frame.
  const L = portrait && caseId === 'c1' && !st.seen.length ? { ...layout, start: [1180, 1] } : layout;
  // The case's pictures as one group, held while the case is open.
  const pictureScope = game.engine.createScope();
  const low = app.quality === 'low';
  const onScroll = new Set([app.art(layout.bg + (low ? '-low' : '')), ...layout.items.map(item => app.art(item.art))]);
  await app.pictures.group(caseArt(caseId, low).map(app.art), pictureScope, onScroll);
  const scene = await buildScene(sceneLayer, c, L, {
    game,
    art: app.art,
    artInfo: app.artInfo,
    pictures: app.pictures,
    quality: app.quality,
    area,
    topH, progress: () => st.seen.length + st.found.length + Number(!!st.inference) + Number(!!st.widthCompared),
    linked:id=>linkedSpot(c,st,id),
    seen: (id) => st.seen.includes(id),
    wordsLeft: (id) => wordsOfSpot(c, id).filter((w) => !st.found.includes(w)).length
  });

  // Input on the scene: tap to open evidence, drag to pan, pinch to zoom; the mouse hovers and its wheel zooms.
  const input = new Sprite();
  layer.addChild(input);
  hitBox(input, area.x, area.y, area.w, area.h);
  game.onTap(input, () => {
    const x = game.pointer.x - game.screen.x, y = game.pointer.y - game.screen.y;
    if (scene.tapEdge(x, y)) return;
    const [sx, sy] = scene.toScene(x, y);
    const hit = scene.spotAt(sx, sy);
    if (hit) openSpot(hit.id);
  });
  let pinchFrom = 1;
  game.gestures(input, {
    drag: (d) => {
      hintStrip.visible = false;
      scene.pan(d.dx, d.dy);
    },
    pinch: (p) => {
      if (p.phase === 'start' || p.scale === 1) pinchFrom = 1;
      scene.zoomBy(p.scale / pinchFrom);
      pinchFrom = p.scale;
    }
  });
  let hover = null;
  const hoverScope = game.engine.createScope();
  try {
    hover = createBrowserHoverInput({ engine: game.engine, scope: hoverScope, canvas: game.canvas, width: game.screen.width, height: game.screen.height });
    // A lost WebGL context suspends this adapter, and the restored context does not resume it.
    const resume = () => {
      if (hover.state === 'suspended') hover.setInteractive(true);
    };
    game.canvas.addEventListener('webglcontextrestored', resume);
    hoverScope.use({ dispose: () => game.canvas.removeEventListener('webglcontextrestored', resume) });
    // Hover gives stage points; the scene works in the game's units.
    const inGame = (e) => {
      const o = layer.localToGlobal(0, 0);
      hoverAt(e.payload.globalX - o.x, e.payload.globalY - o.y);
    };
    input.on?.(hover.events.move, inGame);
    input.on?.(hover.events.enter, inGame);
    input.on?.(hover.events.leave, () => hoverAt(null));
    input.on?.(hover.events.wheel, (e) => {
      scene.zoomBy(e.payload.deltaY < 0 ? 1.12 : 1 / 1.12, game.pointer.x - game.screen.x, game.pointer.y - game.screen.y);
      e.preventDefault?.();
    });
  } catch (cause) {
    hover = null;
  }
  function hoverAt(x, y) {
    const id = x === null || overlay ? null : scene.spotAt(...scene.toScene(x, y))?.id ?? null;
    if (id !== hoverId) {
      hoverId = id;
      scene.setHover(id);
      if (game.canvas?.style) game.canvas.style.cursor = id ? 'pointer' : 'grab';
      tag.visible = !!id;
      if (id) tag.setText(c.spots[id].title[lang]);
    }
    if (id) {
      tag.x = Math.min(game.screen.width - 120, x + 18);
      tag.y = Math.max(topH + 6, y - 44);
    }
  }
  let hoverId = null;
  const tag = type.label(layer, '', { size: 20, colour: PAPER });
  tag.visible = false;

  // ---- chrome ----
  const bar = new Sprite();
  layer.addChild(bar);
  bar.graphics.beginFill(WOOD, 0.9).drawRect(0, 0, game.screen.width, topH).endFill();
  bar.graphics.beginFill(0xc9a75a, 0.9).drawRect(0, topH - 3, game.screen.width, 3).endFill();
  const tools = [
    ['dossier', () => openDossierNow()],
    [lang === 'zh' ? '对勘' : 'Compare', openReviewNow],
    ['notes', openNotesNow],
    ['hint', () => hint()],
    ['menu', openMenu]
  ];
  const toolLayer = new Sprite();
  layer.addChild(toolLayer);
  const bw = portrait ? Math.floor((game.screen.width - 64) / 5) : th > 70 ? 138 : 118;
  const plan = planLinearLayout({ axis: 'horizontal', items: tools.map(() => ({ width: bw, height: th })), gap: 8 });
  toolLayer.x = portrait ? (game.screen.width - plan.width) / 2 : game.screen.width - plan.width - 16;
  toolLayer.y = portrait ? game.screen.height - bottomH + 18 : 10;
  if (portrait) {
    bar.graphics.beginFill(WOOD, 0.97).drawRect(0, game.screen.height - bottomH, game.screen.width, bottomH).endFill();
  }
  const toolButtons = tools.map(([key, fn], i) => kit.button(toolLayer, i === 1 ? key : app.say(key), {
    x: plan.placements[i].x + bw / 2, y: th / 2, w: bw, h: th, size: portrait ? 32 : th > 70 ? 29 : 24,
    primary: i === 0, dark: i > 1
  }, fn));
  const barEnd = portrait ? game.screen.width - 14 : toolLayer.x - 14;
  const titleW = Math.floor(barEnd * 0.51);
  const title = type.label(bar, c.title[lang], { size: fitSize(type, c.title[lang], portrait ? 37 : 32, titleW - 30, true), brush: true, colour: PAPER, middle: true });
  at(title, 22, topH / 2);
  const progress = at(type.label(bar, '', { size: 22, colour: 0xfadeae, middle: true, align: 'right' }), barEnd - 7, topH / 2);
  function drawPouch() {
    const label = app.say('pouch') + ' ' + st.found.length + '/' + Object.keys(c.words).length +
      (lang === 'zh' ? '    已核 ' : '    Sealed ') + st.sealed.length + '/' + c.pages.length;
    progress.setText(label, fitSize(type, label, portrait ? 27 : 23, barEnd - titleW - 8));
  }
  drawPouch();
  hitBox(progress, titleW - barEnd + 7, -topH / 2, barEnd - titleW, topH - 3);
  game.onTap(progress, () => openDossierNow());

  // A hint shows on a strip of paper above the bottom edge.
  const hintStrip = new Sprite();
  layer.addChild(hintStrip);
  hintStrip.visible = false;
  const hintScope = game.engine.createScope();
  let hintPara = null, fadeHint, hintSpots = [];
  async function showHintText(text) {
    fadeHint?.stop();
    for (const ch of kids(hintStrip)) type.discard(ch);
    hintStrip.graphics.clear();
    const w = Math.min(game.screen.width - 40, 900);
    const own = hintPara = type.paragraph(hintScope, { text, width: w - 80, size: 22, locale: lang, colour: INK });
    const m = await own.ready;
    if (disposed || own !== hintPara || !m) return;
    const h = m.height + 36;
    hintStrip.x = (game.screen.width - w) / 2;
    // Leave the lower foreground (especially the fifth case) free to inspect.
    // Reserve the opposite edge when the clue itself points at a high object.
    const high = st.hint && hintSpots.some(id => {
      const spot = scene.spots.find(s => s.id === id);
      return spot && scene.toStage(spot.pin.x, spot.pin.y)[1] < topH + h + 48;
    });
    hintStrip.y = high ? area.h - h - 34 : topH + 16;
    hintStrip.graphics.beginFill(PAPER, 0.97).drawRect(0, 0, w, h).endFill();
    hintStrip.graphics.beginFill(0xc9a75a, 1).drawRect(0, 0, 6, h).endFill();
    hintStrip.graphics.lineStyle(1, 0x6b5236, 0.8).drawRect(0, 0, w, h);
    hintStrip.graphics.lineStyle(0, 0, 0);
    hintPara.holder.x = 30;
    hintPara.holder.y = 18;
    hintStrip.addChild(hintPara.holder);
    hitBox(hintStrip, 0, 0, w, h);
    hintStrip.visible = true;
    hintStrip.alpha = 1;
    fadeHint = game.tween(hintStrip).wait(9).to({ alpha: 0 }, 0.6).call(() => (hintStrip.visible = false));
  }
  game.onTap(hintStrip, () => {
    hintStrip.visible = false;
    const [sx, sy] = scene.toScene(game.pointer.x - game.screen.x, game.pointer.y - game.screen.y);
    const hit = scene.spotAt(sx, sy);
    if (hit) openSpot(hit.id);
  });

  const qin = new Sprite();
  layer.addChild(qin);
  // ---- overlays ----
  const overlayLayer = new Sprite();
  layer.addChild(overlayLayer);
  let overlay = null;
  let disposed = false;
  let closingCase = false;
  const common = {
    ...app,
    st,
    lang: app.lang,
    case: c,
    onArchive: caseId === 'c1' ? undefined : () => openPast(overlay?.kind),
    picture: (spotId) => pictureOf(caseId, spotId),
    onClose: () => {
      overlay = null;
      if (disposed) return;
      scene.root.visible = true;
      // A lesson given over the dossier goes with it.
      if (layer.getChildIndex(qin) > layer.getChildIndex(overlayLayer)) {
        qin.visible = false;
        layer.setChildIndex(qin, layer.getChildIndex(overlayLayer));
      }
      app.setFocus(screenFocus());
      drawPouch();
    }
  };
  async function openSpot(id, bookPage = 0) {
    if (overlay) return;
    hoverAt(null);
    dismissLesson();
    hintStrip.visible = false;
    const fresh = seeSpot(st, c, id);
    if (fresh) app.save();
    app.sound.play('paper');
    overlay = { kind: 'card' };
    overlay = await openCard(overlayLayer, c, id, {
      ...common,
      bookPage,
      found: (w) => st.found.includes(w),
      collect: (w) => {
        const got = collect(st, c, w);
        if (got) {
          app.save();
          app.sound.play('collect');
          drawPouch();
          teach('words', st.found.length >= 4);
        }
        return got;
      }
    });
    if (disposed) return overlay.close();
    overlay.kind = 'card';
    app.setFocus(overlay.focus);
  }
  // Reading a closed file must not select a different case or move the save's resume point.
  function openPast(from, saved) {
    if (disposed) return;
    overlay?.close?.();
    const book = openArchive(overlayLayer, {
      ...common,
      onClose() {
        common.onClose();
        if (disposed) return;
        if (from === 'verdict') openVerdictNow();
        else openNotesNow();
      }
    }, saved);
    book.from = from;
    overlay = book;
    app.setFocus(book.focus);
  }
  async function openDossierNow(page) {
    if (overlay && overlay.kind !== 'card') return;
    if (!page && c.verdict && pagesDone(st, c) && !st.solved) return openVerdictNow();
    overlay?.close?.();
    overlay = { kind: 'dossier' };
    dismissLesson();
    app.sound.play('open');
    overlay = await openDossier(
      overlayLayer,
      c,
      {
        ...common,
        dismissLesson,
        onFocus: (list) => app.setFocus(list),
        peekSource(id){
          const before={...scene.cam};
          scene.root.visible=true;
          scene.showSpots([id],{seconds:1.6});
          return ()=>{
            if(disposed)return;
            scene.clearGlow();
            Object.assign(scene.cam,before);scene.setArea(area);
            scene.root.visible=false;
          };
        },
        onSealed: finishCase,
        onChecked: (result) => result === 'near' && teach('near', true),
        onHint: hint,
        onVerdict: openVerdictNow
      },
      page
    );
    if (disposed) return overlay.close();
    overlay.kind = 'dossier';
    // The dossier covers the whole stage: the scene under it is not drawn meanwhile (fewer images in each frame).
    scene.root.visible = false;
    teach('names', true);
  }
  function openReviewNow(saved) {
    if (overlay) return;
    hoverAt(null);
    dismissLesson();
    hintStrip.visible = false;
    app.sound.play('open');
    overlay = openReview(overlayLayer, common, { saved, read: openSpot, locate: (id) => scene.showSpots([id], { seconds: 4 }) });
  }
  function openNotesNow() {
    if (overlay && !overlay.close) return;
    dismissLesson();
    qin.visible = hintStrip.visible = false;
    overlay?.close();
    try {
      overlay = { ...openNotes(overlayLayer, common), kind: 'notes' };
      app.setFocus(overlay.focus);
    } catch (cause) {
      common.onClose();
      console.warn('notes', cause);
      kit.toast(app.say('loadFailed'));
    }
  }
  function openVerdictNow() {
    if (disposed || overlay?.kind === 'verdict') return;
    overlay?.close?.();
    overlay = openVerdict(overlayLayer, c, {
      ...common,
      board: app.board,
      onDossier() {
        overlay?.close?.();
        void openDossierNow(c.pages.at(-1).id);
      },
      onDone: () => {
        if (disposed) return;
        app.sound.music('closed');
        app.go('outro', caseId);
      }
    });
    overlay.kind = 'verdict';
    app.setFocus(overlay.focus);
  }
  function openMenu() {
    dismissLesson();
    if (overlay) overlay.close?.();
    overlay = app.pauseMenu(overlayLayer, caseId, () => {
      overlay?.root && type.discard(overlay.root);
      common.onClose();
    });
    overlay.kind = 'menu';
    app.setFocus(overlay.focus);
  }
  function finishCase() {
    // Adjacent page seals can finish animating after all pages are already checked.
    if (disposed || closingCase || !pagesDone(st, c)) return;
    closingCase = true;
    if (c.verdict) {
      if (!st.solved) openVerdictNow();
      return;
    }
    app.sound.music('closed');
    game.after(game.reducedMotion ? 0.2 : 0.8, () => {
      if (!disposed) void app.go('outro', caseId);
    });
  }
  function hint(pageId, blankId) {
    const h = nextHint(st, c, pageId, blankId);
    app.save();
    if (!h) return void showHintText(app.say('hintNone'));
    app.sound.play('hint');
    if (overlay && overlay.kind === 'dossier' && h.level < 3) overlay.close();
    const page = c.pages.find((p) => p.id === h.page);
    const where = app.say('hintFor', { page: page.title[lang] });
    let text;
    if (h.level === 1) text = `${where}：${app.say('hintArea')}`;
    else if (h.level === 2) text = `${where}：${app.say('hintSpots', { spots: h.evidenceNames[lang].join(lang === 'zh' ? '、' : ', ') })}`;
    else text = `${where}：${app.say('hintWhy', { why: h.why[lang] })}`;
    if (lang === 'en') text = text.replace('：', ': ');
    if (h.level < 3) scene.showSpots(h.spots);
    if (overlay?.kind === 'dossier') return void overlay.showHint(text);
    hintSpots = h.spots;
    void showHintText(text);
  }

  // Old Qin's lessons, once each, in the first case only.
  let qinUntil = 0, lessonId = 0, lessonStep;
  function dismissLesson() {
    lessonId++;
    qin.visible = false;
  }
  async function teach(step, when, restoring = false) {
    if (!c.teach?.[step] || !when) return;
    st.taught ??= [];
    if (!restoring && st.taught.includes(step)) return;
    const lesson = ++lessonId;
    lessonStep = step;
    if (!restoring) {
      st.taught.push(step);
      app.save();
    }
    for (const ch of kids(qin)) type.discard(ch);
    qin.graphics.clear();
    // A short lesson in the centre keeps tabs and the seal button reachable.
    const onDossier = overlay?.kind === 'dossier';
    const below = layer.getChildIndex(overlayLayer) - (layer.getChildIndex(qin) < layer.getChildIndex(overlayLayer) ? 1 : 0);
    layer.setChildIndex(qin, onDossier ? layer.numChildren - 1 : below);
    const box = onDossier && overlay.lessonArea;
    const w = Math.min(box ? box.w : game.screen.width - 48, 790);
    const words = type.paragraph(hintScope, { text: c.teach[step][lang], width: w - 170, size: portrait ? 26 : 21, locale: lang });
    const measured = await words.ready;
    if (disposed || !measured || lesson !== lessonId) return;
    const h = Math.max(150, (measured?.height ?? 90) + 66);
    qin.x = box ? box.x + (box.w - w) / 2 : (game.screen.width - w) / 2;
    qin.y = box ? box.y + box.h - h : topH + 12;
    qin.graphics.beginFill(PAPER, 0.98).drawRect(0, 0, w, h).endFill();
    qin.graphics.lineStyle(2, 0x6b5236, 0.9).drawRect(5, 5, w - 10, h - 10);
    qin.graphics.lineStyle(0, 0, 0);
    const face = new Sprite();
    face.mask = { x: 0, y: 0, width: 120, height: Math.min(h - 20, 180) };
    face.x = 12;
    face.y = 10;
    qin.addChild(face);
    const info = app.artInfo('f-qin');
    if (info) await app.pictures.image(app.art('f-qin'), { layer: face, x: 70, y: (info.h * (200 / info.w)) / 2 - 6, width: 200, height: info.h * (200 / info.w) });
    if (disposed || lesson !== lessonId) return;
    const who = type.label(qin, lang === 'zh' ? '仵作老秦' : 'Old Qin', { size: 20, brush: true, colour: VERMILION });
    who.x = 146;
    who.y = 16;
    words.holder.x = 146;
    words.holder.y = 48;
    qin.addChild(words.holder);
    hitBox(qin, 0, 0, w, h);
    qin.size = { w, h };
    qin.visible = true;
    qin.alpha = 1;
    qinUntil = game.time + (onDossier ? 3.5 : 12);
  }
  game.onTap(qin, () => (qin.visible = false));
  qin.visible = false;

  function screenFocus() {
    const spots = scene.spots.map((s) => ({
      get sprite() {
        return input;
      },
      get ox() {
        return scene.toStage(s.rect[0], s.rect[1])[0];
      },
      get oy() {
        return scene.toStage(s.rect[0], s.rect[1])[1];
      },
      get w() {
        return s.rect[2] * (scene.toStage(1, 0)[0] - scene.toStage(0, 0)[0]);
      },
      get h() {
        return s.rect[3] * (scene.toStage(1, 0)[0] - scene.toStage(0, 0)[0]);
      },
      activate: () => openSpot(s.id),
      onFocus: () => scene.focusSpot(s.id)
    }));
    return [...spots, ...toolButtons.map((b) => b.focusRecord)];
  }
  app.setFocus(screenFocus());
  // Each piece of evidence is a button in the semantic tree too, where it is drawn, while no card or page covers it.
  const spotNodes = (app.semantics ? scene.spots : []).map((sp) =>
    app.semantics.add({
      id: `spot-${caseId}-${sp.id}`,
      role: 'button',
      onActivate: () => openSpot(sp.id),
      describe: () => {
        const [x0, y0] = scene.toStage(sp.rect[0], sp.rect[1]),
          [x1, y1] = scene.toStage(sp.rect[0] + sp.rect[2], sp.rect[1] + sp.rect[3]),
          o = layer.localToGlobal(0, 0);
        const off = x1 < 0 || x0 > game.screen.width || y1 < 0 || y0 > game.screen.height;
        return { name: c.spots[sp.id]?.title[lang] ?? sp.id, bounds: { x: x0 + o.x, y: y0 + o.y, width: x1 - x0, height: y1 - y0 }, hidden: !!overlay || off || !shown(sceneLayer) };
      }
    })
  );
  app.sound.music('scene');
  void teach('start', true);
  if (st.solved === false && c.verdict && pagesDone(st, c)) game.after(0.5, () => {
    if (!overlay && !disposed) openVerdictNow();
  });

  return {
    name: 'case',
    caseId,
    focus: screenFocus(),
    scene,
    get overlay() {
      return overlay;
    },
    openSpot,
    /** For tests: the stage point at the middle of a spot. */
    /** For tests: the middle of Old Qin's note while it shows, in stage units. */
    teachPoint: () => (qin.visible && qin.size ? qin.localToGlobal(qin.size.w / 2, qin.size.h / 2) : null),
    spotPoint: (id) => {
      const r = scene.spots.find((x) => x.id === id)?.rect;
      if (!r) return null;
      const [x, y] = scene.toStage(r[0] + r[2] / 2, r[1] + r[3] / 2),
        p = scene.root.parent.localToGlobal(x, y);
      return [p.x, p.y];
    },
    openDossier: openDossierNow,
    openNotes: openNotesNow,
    openReview: openReviewNow,
    openVerdict: openVerdictNow,
    bookmark() {
      return {
        pendingOutro: !alreadySolved && st.solved, cam: { ...scene.cam }, kind: overlay?.kind,
        spotId: overlay?.spotId, page: overlay?.page, picks: overlay?.picks?.(),
        archive: overlay?.bookmark?.(), from: overlay?.from,
        lesson: qin.visible ? lessonStep : undefined
      };
    },
    async restore({ cam, kind, spotId, page, picks, lesson, archive, from }) {
      Object.assign(scene.cam, cam);
      scene.setArea(area);
      if (kind === 'card' && spotId) await openSpot(spotId, page);
      if (kind === 'dossier') await openDossierNow(page);
      if (kind === 'notes') openNotesNow();
      if (kind === 'archive') openPast(from, archive);
      if (kind === 'review') openReviewNow(picks);
      if (kind === 'menu') openMenu();
      if (kind === 'verdict' && !st.solved) openVerdictNow();
      if (lesson) await teach(lesson, true, true);
    },
    hint,
    back() {
      if (overlay) {
        if (overlay.kind === 'review') overlay.back();
        else if (overlay.kind === 'menu') {
          type.discard(overlay.root);
          common.onClose();
        } else overlay.close?.();
        return true;
      }
      openMenu();
      return true;
    },
    keys: {
      e: () => overlay?.kind === 'review' ? overlay.close() : openReviewNow(),
      j: () => (overlay?.kind === 'dossier' ? overlay.close?.() : openDossierNow()),
      n: () => { if (!overlay) openNotesNow(); else if (overlay.kind === 'notes') overlay.close(); },
      h: () => { if (!overlay || overlay.kind === 'dossier') hint(overlay?.page, overlay?.hintBlank); }
    },
    pan: (dx, dy) => !overlay && scene.pan(dx, dy),
    zoom: (f) => !overlay && scene.zoomBy(f),
    update(dt) {
      if (scene.root.visible) scene.update(dt);
      if (qin.visible && game.time > qinUntil) qin.visible = false;
      if (!hover && game.device === 'mouse' && !game.pointer.down) hoverAt(game.pointer.x - game.screen.x, game.pointer.y - game.screen.y);
      if (game.pointer.wheel && !hover && !overlay) scene.zoomBy(game.pointer.wheel < 0 ? 1.12 : 1 / 1.12, game.pointer.x - game.screen.x, game.pointer.y - game.screen.y);
    },
    dispose() {
      disposed = true;
      overlay?.close?.();
      for (const node of spotNodes) node.remove();
      fadeHint?.stop();
      hintScope.dispose();
      hoverScope.dispose();
      pictureScope.dispose();
      if (game.canvas?.style) game.canvas.style.cursor = '';
    }
  };
}
