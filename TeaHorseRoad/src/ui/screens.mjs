// 几块整屏的界面：标题（画面是缓缓转动的出发驿站）、开场字卡、结尾短片（引擎的 createBrowserVideo 播放）和结算。
// 其余的对话（暂停、设置、驿站、营地）是 card.mjs 的卡片。
// The whole-screen parts of the interface: the title (over a slow turn round the first station), the opening cards,
// the closing film (played by the engine's `createBrowserVideo`) and the account of the journey. The other dialogs —
// pause, settings, stations, the camp — are cards from card.mjs.
import { DisplayObjectContainer, Sprite, animate } from '@egret/engine';
import { createBrowserVideo } from '@egret/engine/web/video';
import { FLAG_RED, FONT, INK, PAPER, SAFFRON, SANS, CONTROL, controlScale, createScreenKit } from './kit.mjs';
import { diamond, ridge } from './engraving.mjs';
import { routeNames, speechLines } from './language.mjs';
import { OPENING } from '../play/story.mjs';

const stops = (...pairs) => pairs.map(([offset, color, alpha = 1]) => ({ offset, color, alpha }));

/** Reserve the footer and all touch targets before fitting the decorative heading into the safe height. */
export function titleVerticalLayout(screen, { buttons, best, footerHeight }) {
  const { safe, scale } = screen,
    f = controlScale(screen),
    margin = 12 / scale,
    resumedBest = buttons === 3 && best,
    start = resumedBest ? 248 : 270,
    normalHeight = start + buttons * CONTROL + (buttons - 1) * 8 + (best ? 38 : 0),
    compactStart = 194,
    compactHeight = compactStart + buttons * CONTROL + (buttons - 1) * 4 + (best ? 26 : 0),
    available = (safe.height - 2 * margin) / f - footerHeight - 8,
    squeeze = Math.max(0, Math.min(1, (normalHeight - available) / (normalHeight - compactHeight))),
    blend = (normal, compact) => normal + (compact - normal) * squeeze,
    buttonStart = blend(start, compactStart),
    gap = blend(8, 4),
    columnHeight = buttonStart + buttons * CONTROL + (buttons - 1) * gap + (best ? blend(38, 26) : 0),
    footerY = safe.y + safe.height - margin - footerHeight * f,
    y = Math.max(safe.y + margin, Math.min(
      safe.y + (safe.height - columnHeight * f - 32 * f) / 2,
      footerY - (columnHeight + 8) * f
    ));
  const heroScale = blend(1, 0.72);
  return {
    y, footerY, f, columnHeight, buttonStart, gap, heroScale,
    heroY: blend(32, 20), subtitleY: blend(147, 104), routeY: blend(resumedBest ? 209 : 217, 157),
    bestY: buttonStart + buttons * CONTROL + (buttons - 1) * gap + blend(12, 6)
  };
}

/** The title: the name, a line about the road, and the ways in. */
export async function titleScreen(ui, { journey, best, onNew, onContinue, onSettings, onLanguage, animateIn = true }) {
  const { game, semantics, sound, english } = ui,
    scope = game.engine.createScope(),
    kit = createScreenKit(game, scope, { semantics, sound, prefix: 'title' }),
    root = game.stage.addChild(scope.use(new DisplayObjectContainer()));
  // Give the live camera the right half of the title composition.
  const wash = root.addChild(scope.use(new Sprite()));
  const column = root.addChild(scope.use(new DisplayObjectContainer()));
  const ornament = column.addChild(scope.use(new Sprite())).graphics;
  const labels = [];
  const titleLabel = async (text, options) => {
    const made = await kit.label(column, text, options);
    labels.push(made.display);
    return made;
  };
  // Independent labels share one raster pass. Keep the button registrations
  // sequential below so keyboard focus always follows the visual order.
  const stopsZh = english ? routeNames : ['滇南茶山', '金沙峡谷', '梅里雪山'];
  const [{display:brand}, {display:hero}, {display:seal}, {display:chapter}, {display:chapterEn}, region, footer] = await Promise.all([
    titleLabel(english ? 'Y U N N A N   /   T I B E T' : 'T E A   H O R S E   R O A D', { x: 90, size: 16, color: SAFFRON, family: SANS, weight: 600 }),
    titleLabel(english ? 'Tea Horse Road' : '茶马古道', { x: -4, size: english ? 47 : 92, maxWidth: 366, weight: 900, color: PAPER, family: FONT }),
    titleLabel(english ? 'T' : '茶', { size: 22, weight: 700, color: PAPER, family: FONT }),
    titleLabel(english ? 'Above the Clouds' : '云 巅 之 路', { size: 27, weight: 600, color: SAFFRON, family: FONT }),
    titleLabel(english ? '' : 'ABOVE THE CLOUDS', { size: 14, weight: 500, color: PAPER, family: SANS }),
    Promise.all(stopsZh.map((name) => titleLabel(name, { size: 17, maxWidth: 110, weight: 500, family: SANS, color: PAPER }))),
    kit.label(root, english ? 'POWERED BY EGRET 7' : '白鹭引擎  7     /     POWERED BY EGRET', { size: 14, color: 0xd4c6a3, family: SANS })
  ]);
  const buttons = [];
  const resumable = journey && (journey.station > 0 || journey.configured);
  if (resumable) {
    buttons.push(await kit.button({ x: 0, y: 0, width: 320, text: english ? 'Continue' : '继续旅程', sub: english ? `${journey.stationName} · ${journey.cargoLeft} bundles` : `从 ${journey.stationName} 出发 · ${journey.cargoLeft} 捆茶`, primary: true, onActivate: onContinue, container: column, name: english ? 'Continue' : '继续旅程' }));
  }
  buttons.push(await kit.button({ x: 0, y: 0, width: 320, text: english ? 'New journey' : resumable ? '重新出发' : '出发', sub: english ? 'From the tea hills' : 'New journey', primary: !resumable, onActivate: onNew, container: column, name: english ? 'New journey' : '出发 新的旅程' }));
  buttons.push(await kit.button({ x: 0, y: 0, width: 178, text: english ? 'Settings' : '设置', icon: 'settings', onActivate: onSettings, container: column, small: true }));
  const language = await kit.button({ x: 188, y: 0, width: 132, text: english ? 'Chinese' : 'English',
    icon: 'language', onActivate: onLanguage, container: column, small: true });
  const bestLabel = best ? (await titleLabel(english ? `Best: ${best.delivered} bundles · ${Math.floor(best.seconds / 60)}m ${Math.round(best.seconds % 60)}s` : `最好的一趟：送到 ${best.delivered} 捆 · ${Math.floor(best.seconds / 60)} 分 ${Math.round(best.seconds % 60)} 秒`, { x: 4, size: 15, color: 0xd8c08a, family: SANS })).display : null;
  const footerHeight = footer.display.height;
  kit.onScreenChange(({ width, height, safe, scale }) => {
    const margin = 12 / scale,
      left = safe.x + Math.max(margin, Math.min(64, safe.width * 0.06)),
      right = safe.x + safe.width - margin,
      layout = titleVerticalLayout(game.screen, { buttons: buttons.length, best: Boolean(best), footerHeight }),
      f = layout.f;
    const g = wash.graphics;
    g.clear();
    const washWidth = Math.min(width, Math.max(655 * f, width * 0.62));
    g.beginLinearGradientFill(0, 0, washWidth, 0, stops([0, 0x031c20, 0.96], [0.37, 0x082428, 0.86], [0.71, 0x0d2224, 0.44], [1, INK, 0]))
      .drawRect(0, 0, washWidth, height).endFill();
    g.beginLinearGradientFill(0, height * 0.69, 0, height, stops([0, INK, 0], [1, 0x051a1c, 0.82])).drawRect(0, height * 0.69, width, height * 0.31).endFill();
    const h = layout.heroScale;
    hero.y = layout.heroY + (english ? 23 * h : 0);
    hero.scaleX = hero.scaleY = h;
    if (english) hero.scaleX *= Math.min(1, 354 * h / Math.max(1, hero.width));
    brand.x = 90 * h;
    brand.y = h * 6;
    const sealX = 376 * h, sealY = layout.heroY + 16 * h;
    seal.x = sealX + 5 * h;
    seal.y = sealY + 3 * h;
    seal.scaleX = seal.scaleY = h;
    chapter.x = 1;
    chapter.y = layout.subtitleY;
    chapterEn.x = 170;
    chapterEn.y = layout.subtitleY + 10;
    ornament.clear();
    ridge(ornament, 0, 0, SAFFRON, h);
    ornament.beginFill(FLAG_RED, 0.94).drawRoundRect(sealX, sealY, 32 * h, 32 * h, 5 * h).endFill();
    ornament.lineStyle(1, PAPER, 0.8).drawRoundRect(sealX + 3 * h, sealY + 3 * h, 26 * h, 26 * h, 4 * h).lineStyle(0);
    if (!english) ornament.lineStyle(1.25, SAFFRON, 0.9).moveTo(150, layout.subtitleY + 16).lineTo(150, layout.subtitleY + 22).lineStyle(0);
    if (!english) diamond(ornament, 150, layout.subtitleY + 17, 3.5, SAFFRON);
    const rail = layout.routeY - 6;
    ornament.lineStyle(1, SAFFRON, 0.57).moveTo(5, rail).lineTo(316, rail).lineStyle(0);
    region.forEach(({ display }, i) => {
      const x = [0, 124, 252][i];
      display.x = x;
      display.y = layout.routeY;
      diamond(ornament, x + 5, rail, 4.4, SAFFRON);
    });
    buttons.forEach((button, i) => { button.root.y = layout.buttonStart + i * (CONTROL + layout.gap); });
    language.root.y = buttons.at(-1).root.y;
    if (bestLabel) bestLabel.y = layout.bestY;
    const fullWidth = Math.max(408, ...labels.map((d) => d.x + d.width));
    // Keep the button height independent of the width of the title words on very narrow screens.
    column.x = left;
    column.y = layout.y;
    column.scaleX = Math.min(f, (right - left) / fullWidth);
    column.scaleY = f;
    footer.display.x = left;
    footer.display.y = layout.footerY;
    footer.display.scaleX = footer.display.scaleY = f;
  });
  if (animateIn) {
    root.alpha = 0;
    animate(game.engine, scope, root).to({ alpha: 1 }, 0.8, 'quadOut').start();
  }
  kit.own(semantics.add({
    id: 'title-heading', role: 'heading', describe: () => ({ level: 1, name: english ? 'Tea Horse Road · Above the Clouds' : '茶马古道 · 云巅之路  Tea Horse Road · Above the Clouds',
      bounds: { x: column.x, y: column.y, width: 410 * column.scaleX, height: 178 * column.scaleY } })
  }));
  semantics.publish();
  return {
    kit,
    focusFirst: () => buttons[0]?.focus(false),
    confirm: () => void (resumable ? onContinue() : onNew()),
    dispose() {
      kit.dispose();
      scope.dispose();
    }
  };
}

/** The opening: card after card of words over the hills; a press or a key goes to the next. */
export async function openingScreen(ui, { onDone, startAt = 0 }) {
  const { game, semantics, sound, english } = ui,
    scope = game.engine.createScope(),
    kit = createScreenKit(game, scope, { semantics, sound, prefix: 'opening' }),
    root = game.stage.addChild(scope.use(new DisplayObjectContainer()));
  const veil = root.addChild(scope.use(new Sprite()));
  veil.touchEnabled = true;
  const words = root.addChild(scope.use(new DisplayObjectContainer()));
  const zh = await kit.label(words, '', { x: 0, y: 0, size: english ? 24 : 30, color: PAPER, family: FONT, weight: 700 });
  const en = await kit.label(words, '', { x: 0, y: english ? 34 : 46, size: english ? 24 : 16, color: english ? PAPER : 0xd7c9ac, family: english ? FONT : SANS, weight: english ? 700 : 400 });
  const pages = root.addChild(scope.use(new Sprite()));
  let index = startAt - 1,
    finished = false,
    changing = false;
  async function next() {
    if (finished || changing) return;
    changing = true;
    try {
      index++;
      if (index >= OPENING.length) {
        finished = true;
        onDone();
        return;
      }
      const card = OPENING[index];
      const [first, second] = english ? speechLines(card.en) : [card.zh, card.en];
      await zh.set(first);
      await en.set(second);
      placeWords(game.screen);
      words.alpha = 0;
      animate(game.engine, scope, words).to({ alpha: 1 }, 0.45, 'quadOut').start();
      pages.graphics.clear();
      for (let i = 0; i < OPENING.length; i++) {
        const x = 32 * i;
        if (i) pages.graphics.lineStyle(1, SAFFRON, 0.6).moveTo(x - 28, 1).lineTo(x - 4, 1).lineStyle(0);
        diamond(pages.graphics, x, 1, i === index ? 6 : 3.5, i === index ? SAFFRON : PAPER, i === index ? 1 : 0.8);
      }
      shownFor = 0;
      semantics.publish();
    } finally {
      changing = false;
    }
  }
  let shownFor = 0;
  kit.own({ dispose: veil.on(game.pointer.events.tap, () => void next()) });
  const skip = await kit.button({ x: 0, y: 0, width: 152, text: english ? 'Skip ›' : '跳过 ›', name: english ? 'Skip opening' : '跳过开场', onActivate: () => {
    if (finished) return;
    finished = true;
    onDone();
  }, container: root, small: true });
  function placeWords({ safe, scale }) {
    const f = controlScale(game.screen),
      margin = 12 / scale,
      w = Math.max(1, zh.display.width, en.display.width);
    words.scaleX = words.scaleY = Math.min(f, (safe.width - margin * 2) / w);
    zh.display.x = -zh.display.width / 2;
    en.display.x = -en.display.width / 2;
    words.x = safe.x + safe.width / 2;
    words.y = safe.y + safe.height - margin - CONTROL * f - 82 * f;
  }
  kit.onScreenChange(({ width, height, safe, scale }) => {
    const f = controlScale(game.screen), margin = 12 / scale;
    veil.graphics.clear();
    veil.graphics.beginLinearGradientFill(0, height * 0.36, 0, height, stops([0, INK, 0], [0.56, INK, 0.8], [1, INK, 0.98])).drawRect(0, 0, width, height).endFill();
    veil.hitArea = { x: 0, y: 0, width, height };
    placeWords(game.screen);
    skip.root.scaleX = skip.root.scaleY = f;
    skip.root.x = safe.x + safe.width - margin - 152 * f;
    skip.root.y = safe.y + safe.height - margin - CONTROL * f;
    pages.scaleX = pages.scaleY = f;
    pages.x = safe.x + safe.width / 2 - 50 * f;
    pages.y = skip.root.y - 14 * f;
  });
  kit.own(semantics.add({ id: 'opening-words', role: 'status', describe: () => ({ name: OPENING[Math.max(0, index)]?.[english ? 'en' : 'zh'] ?? '', bounds: { x: game.screen.safe.x, y: words.y, width: game.screen.safe.width, height: 100 * words.scaleY } }) }));
  await next();
  return {
    kit,
    get index() { return Math.min(index, OPENING.length - 1); },
    focusFirst: () => skip.focus(false),
    confirm: () => next(),
    update(seconds) {
      shownFor += seconds;
      if (shownFor > 5.5) next();
    },
    dispose() {
      kit.dispose();
      scope.dispose();
    }
  };
}

/**
 * The closing film, played by the engine's video player; the account of the journey follows it. `film` holds the
 * addresses of the film in its two forms.
 */
export async function filmScreen(ui, { film, onDone }) {
  const { game, semantics, sound, english } = ui,
    scope = game.engine.createScope(),
    kit = createScreenKit(game, scope, { semantics, sound, prefix: 'film' }),
    root = game.stage.addChild(scope.use(new DisplayObjectContainer()));
  const black = root.addChild(scope.use(new Sprite()));
  const video = scope.use(
    createBrowserVideo({
      assets: game.engine.assets,
      src: film,
      maxWidth: 1280,
      muted: true
    })
  );
  root.addChild(video.display);
  let finished = false;
  const done = () => {
    if (finished) return;
    finished = true;
    onDone();
  };
  video.onEnded(done);
  try {
    await video.play();
  } catch {
    done();
  }
  const skip = await kit.button({ x: 0, y: 0, width: 140, text: english ? 'Skip ›' : '跳过 ›', name: english ? 'Skip epilogue' : '跳过结尾短片', onActivate: done, container: root, small: true });
  skip.root.alpha = 0;
  animate(game.engine, scope, skip.root).wait(1.5).to({ alpha: 1 }, 0.4).start();
  kit.onScreenChange(({ width, height, safe, scale }) => {
    black.graphics.clear();
    black.graphics.beginFill(0x000000, 1).drawRect(0, 0, width, height).endFill();
    const f = controlScale(game.screen), margin = 12 / scale;
    skip.root.scaleX = skip.root.scaleY = f;
    skip.root.x = safe.x + safe.width - margin - 140 * f;
    skip.root.y = safe.y + safe.height - margin - CONTROL * f;
  });
  kit.own(semantics.add({ id: 'film', role: 'image', describe: () => ({ name: english ? 'The convoy enters Plateau Station at dusk as the flags flutter.' : '结尾短片：车队在黄昏驶进高原驿站，经幡在风里飘。', bounds: { x: 0, y: 0, width: game.screen.width, height: game.screen.height } }) }));
  semantics.publish();
  let waited = 0;
  return {
    kit,
    /** True once the account has been asked for: at once, when no source of the film could play. */
    get finished() {
      return finished;
    },
    focusFirst: () => skip.focus(false),
    confirm: done,
    update(seconds) {
      // A page that never gets the film's first picture goes on to the account.
      waited += seconds;
      if (!video.width && waited > 6) done();
      void video.update();
      if (video.width) {
        const { width, height } = game.screen;
        const s = Math.min(width / video.width, height / video.height);
        video.display.scaleX = video.display.scaleY = s;
        video.display.x = (width - video.width * s) / 2;
        video.display.y = (height - video.height * s) / 2;
      }
    },
    dispose() {
      kit.dispose();
      scope.dispose();
    }
  };
}
