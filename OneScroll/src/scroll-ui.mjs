import { english, stamp, switchLanguage, words as translate } from './language.mjs';
import { Sprite } from '@egret/engine';
import { createUiSemantics, semanticBoundsOf } from '@egret/engine/ui/semantics';
import { createBrowserSemantics } from '@egret/engine/web/semantics';
import { createGestures } from '@egret/engine/web/gestures';
import { createDragTrace } from './framing.mjs';
import { GOLDEN_MAX, GOLDEN_MIN, plateAngle, TRAVELER_NAME, vermilionAngle } from './expedition.mjs';
import { SEALS } from './scroll-album.mjs';
import {
  INK, BLUE, VERMILION, PAPER, RED, GOLD,
  fill, line, oval, landscape, impression, vermilionImpression, skiff, griddle,
  steleBoard, pigmentBench, archStudyBoard, manuscriptBoard,
} from './scroll-prints.mjs';

export const WIDTH = 400;
export const HEIGHT = 860;
const SONG = 'Songti SC, Source Han Serif SC, Noto Serif CJK SC, serif';
const SANS = 'PingFang SC, Microsoft YaHei, Noto Sans CJK SC, sans-serif';
const COOKING = {
  raw: ['下锅', '摊主把铁鏊烧热，金琥珀区翻起即为虎皮金边。'],
  first: ['翻面', '紧盯火候槽，指针入琥珀金区时趁热翻面。'],
  second: ['趁鲜起锅', '第二面再入琥珀金区即可起锅，成双面虎皮。'],
  ready: ['分一碟', '两面皆已煎熟，可分予同行或重煎追金边。'],
};

export function createScrollUI(game, actions, savedLeaf) {
  function node(parent, x = 0, y = 0) {
    const sprite = game.scope.use(new Sprite());
    if (parent) parent.addChild(sprite);
    sprite.x = x;
    sprite.y = y;
    sprite.graphics.smoothing = 0.72;
    return sprite;
  }
  function mount(parent, child, active) {
    if (active) {
      if (child.parent !== parent) parent.addChild(child);
    } else if (child.parent === parent) {
      parent.removeChild(child);
    }
    child.visible = Boolean(active);
  }
  // PlayText measures each new string in its own font. Fit the English run
  // inside the actual paper panel, red stamp or key face, once per revision.
  function fitLine(text, width) {
    if (!english || !width) return;
    text.scaleX = text.scaleY = 1;
    const scale = Math.min(1, width / Math.max(1, text.width));
    text.scaleX = text.scaleY = scale;
  }
  function put(text, source, width) {
    const translated = translate(source);
    if (text.text === translated) return;
    text.text = translated;
    fitLine(text, width);
  }
  let openingWords = [];
  function label(parent, words, x, y, size, color = INK, serif = true, align = 'center') {
    const text = game.text(translate(words), {
      layer: parent, x, y, size, align, color, baseline: 'middle', locale: english ? 'en' : 'zh',
      fontFamily: serif ? SONG : SANS, fontWeight: serif ? 600 : 500,
      // A thin dark impression keeps reversed seal lettering clear over the red wash.
      shadow: color === PAPER ? { color: 0x541b15, alpha: .78, offsetX: 0, offsetY: 1, blur: 1 } : undefined,
    });
    text.touchEnabled = false;
    openingWords?.push(text);
    return text;
  }
  function tap(parent, x, y, w, h, press) {
    const sprite = node(parent, x, y);
    sprite.hitArea = { x: -w / 2, y: -h / 2, width: w, height: h };
    game.onTap(sprite, press);
    return sprite;
  }
  function seal(parent, x, y, words, size = 17) {
    words = stamp(words);
    const mark = node(parent, x, y);
    mark.rotation = -4;
    const g = mark.graphics, h = words.length * size + 6, w = size + 6;
    g.beginFill(RED, 0.95).drawRoundRect(-w / 2, -h / 2, w, h, 5).endFill();
    g.lineStyle(0.65, PAPER, 0.86).drawRoundRect(-w / 2 + 1.7, -h / 2 + 1.7, w - 3.4, h - 3.4, 4).lineStyle(0);
    for (const [i, char] of [...words].entries()) label(mark, char, 0, (i - (words.length - 1) / 2) * size, size - 1, PAPER);
    return mark;
  }
  function rule(g, x, y, length, color = GOLD) {
    for (const sign of [-1, 1]) {
      line(g, color, 0.65, 0.78, x + sign * 7, y, x + sign * length, y);
      const cx = x + sign * (length + 4);
      fill(g, color, 0.86, cx - 2, y, cx, y - 1.6, cx + 2, y, cx, y + 1.6);
    }
    fill(g, color, 0.95, x - 4, y, x, y - 2.8, x + 4, y, x, y + 2.8);
  }
  function drawButton(face, w, h, primary) {
    const g = face.graphics;
    g.clear();
    const r = 8;
    const edge = (d) => {
      const l = w / 2 - d, t = h / 2 - d;
      return [-l + r, -t, l - r, -t, l, -t + r, l, t - r, l - r, t, -l + r, t, -l, t - r, -l, -t + r, -l + r, -t];
    };
    if (primary) {
      fill(g, 0x712718, 1, ...edge(0));
      fill(g, RED, 1, ...edge(1));
      fill(g, 0xd8573b, 0.55, -w / 2 + 2, -h / 2 + r, -w / 2 + r, -h / 2 + 2, w / 2 - r, -h / 2 + 2, w / 2 - 2, -h / 2 + r, w / 2 - 2, 0, -w / 2 + 2, 4);
    } else fill(g, PAPER, 0.94, ...edge(0));
    line(g, primary ? 0xfad697 : GOLD, 0.85, 0.95, ...edge(primary ? 3.25 : 0.5));
  }
  function button(parent, words, x, y, w, action, primary = false, h = 46) {
    const face = tap(parent, x, y, w, Math.max(h, 50), action);
    drawButton(face, w, h, primary);
    const text = label(face, words, 0, -1, h > 50 ? 20 : w < 70 ? 14.5 : w < 90 ? 16 : 17, primary ? PAPER : INK);
    fitLine(text, w - 10);
    return { face, text };
  }
  function medallion(g, r, primary = false) {
    oval(g, 0, 2, r + 1, r + 1, 0x102614, 0.17);
    oval(g, 0, 0, r, r, primary ? RED : PAPER, 0.96);
    const color = primary ? 0xf6cf8c : GOLD;
    g.lineStyle(0.8, color, 0.84).drawCircle(0, 0, r - 3).lineStyle(0);
    for (const a of [0, Math.PI]) {
      g.lineStyle(1.3, color, 0.83).drawArc(0, 0, r - 0.9, a - 0.73, a + 0.73).lineStyle(0);
    }
  }

  const title = node(game.ui), hud = node(game.ui), overlay = node(game.ui), mist = node(game.ui);
  const titleFade = node(title);
  titleFade.graphics.beginLinearGradientFill(0, 0, 0, 272, [
    { offset: 0, color: PAPER }, { offset: 0.65, color: PAPER, alpha: 0.94 }, { offset: 1, color: PAPER, alpha: 0 },
  ]).drawRect(0, 0, WIDTH, 276).endFill();
  const titleBrush = node(title, 192, 108);
  titleBrush.rotation = -2.3;
  const alternate = label(titleBrush, english ? 'Huizhou' : '墨印徽州', 0, english ? -23 : 0, english ? 59 : 66, INK);
  if (english) label(titleBrush, 'I N   I N K', 0, 28, 24, 0x804536);
  const markUrl = new URL('../assets/art/huizhou-title.png', import.meta.url).href;
  let titlePainted = false;
  const lettering = english ? alternate.ready.then(() => { titlePainted = true; }) : game.image(markUrl, { layer: titleBrush, width: 342 }).then(() => {
    alternate.visible = false;
  }).catch(error => {
    if (game.scope.state === 'open') console.warn('Title lettering', error);
  });
  seal(title, 364, 138, '入画', 14);
  const chapter = node(title, 200, 190);
  for (const sign of [-1, 1]) {
    line(chapter.graphics, GOLD, 0.75, 0.89, sign * 57, 0, sign * 103, 0);
    const x = sign * 51;
    fill(chapter.graphics, RED, 1, x - 3, 0, x, -2.4, x + 3, 0, x, 2.4);
  }
  label(chapter, '雨 后 开 卷', 0, -1, english ? 15 : 17, 0x714431);
  const start = button(title, savedLeaf ? '接着上回看' : '展 开 游 记', 200, 709, 190, actions.start, true, 54);
  const language = { face: tap(title, 74, 795, 82, 46, switchLanguage) };
  language.text = label(language.face, english ? 'Chinese' : 'English', 0, -1, 14, INK, false);
  const opening = openingWords;
  openingWords = null;
  const fresh = button(title, '另起一卷', 200, 772, 128, actions.fresh);
  const bookmark = node(title, 200, 649);
  bookmark.graphics.beginFill(PAPER, .95).drawRoundRect(-102, -17, 204, 34, 8).endFill();
  const bookmarkText = label(bookmark, '', 0, 0, 15);
  openingWords = opening;
  const sound = tap(title, 326, 795, 82, 46, actions.sound);
  // Keep the visual face, pointer area and semantic rectangle together.
  // Enlarging the frame instead of the sprite keeps the lettering undistorted.
  function arrangeTitle() {
    const scale = game.canvas.getBoundingClientRect().width / game.screen.width || 1;
    const minimum = Math.min(61, Math.ceil(45 / scale));
    for (const [face, width, natural, primary] of [
      [start.face, 190, 54, true], [fresh.face, 128, 46, false],
      [language.face, 82, 46, false], [sound, 82, 46, false]
    ]) {
      const height = Math.max(natural, minimum);
      face.hitArea = { x: -width / 2, y: -height / 2, width, height };
      if (face === language.face || face === sound) {
        face.graphics.clear();
        face.graphics.beginFill(PAPER, .93).drawRoundRect(-width / 2, -height / 2, width, height, height).endFill();
      } else drawButton(face, width, height, primary);
    }
    for (const d of [-1, 1]) {
      const x = d * 72;
      line(start.face.graphics, 0xffd799, 1, 0.94, x - 5, 0, x, -4, x + 5, 0, x, 4, x - 5, 0);
      oval(start.face.graphics, x, 0, 1.2, 1.2, 0xffd799);
    }
  }
  arrangeTitle();
  const speaker = node(sound, -20, 0);
  fill(speaker.graphics, INK, 1, -9, -3, -5, -3, 0, -8, 0, 8, -5, 3, -9, 3);
  const waves = node(speaker), muted = node(speaker);
  for (const radius of [5, 8.5]) waves.graphics.lineStyle(1.2, INK).drawArc(0, 0, radius, -0.83, 0.83).lineStyle(0);
  line(muted.graphics, RED, 1.6, 1, 3, -3, 9, 3);
  line(muted.graphics, RED, 1.6, 1, 9, -3, 3, 3);
  const soundLabel = label(sound, '静音', 13, -1, 14, INK, false);

  // Share the painted controls and their real hit areas with keyboard and screen readers.
  const semantics = createUiSemantics();
  game.canvas.tabIndex = 0;
  const mirror = game.scope.use(createBrowserSemantics({
    semantics, canvas: game.canvas, width: game.screen.width, height: game.screen.height,
    label: document.title
  }));
  let selected = 0, showFocus = false, previous = '';
  const keyRing = node(title);
  keyRing.touchEnabled = false;
  const commands = [
    [start.face, () => start.text.text, actions.start],
    [fresh.face, () => fresh.text.text, actions.fresh],
    [sound, () => soundLabel.text, actions.sound],
    [language.face, () => language.text.text, switchLanguage],
  ];
  function select(index) {
    selected = index;
    showFocus = true;
    if (document.activeElement !== game.canvas) game.canvas.focus({ preventScroll: true });
  }
  const focusTitle = () => { if (title.parent) select(selected); };
  game.canvas.addEventListener('focus', focusTitle);
  game.scope.use({ dispose: () => game.canvas.removeEventListener('focus', focusTitle) });
  function syncCommands() {
    const signature = [!!title.parent, !!fresh.face.parent, selected, showFocus, start.text.text,
      soundLabel.text, game.screen.width, game.screen.height, sound.hitArea.height].join('|');
    if (signature === previous) return;
    previous = signature;
    keyRing.graphics.clear();
    if (showFocus && title.parent) {
      const [face] = commands[selected];
      const box = face.hitArea;
      keyRing.graphics.lineStyle(2, 0xfad395).drawRoundRect(face.x + box.x - 3, face.y + box.y - 3,
        box.width + 6, box.height + 6, 9).lineStyle(0);
    }
    semantics.publish();
    mirror.sync({ width: game.screen.width, height: game.screen.height });
  }
  for (const [index, [face, name, action]] of commands.entries()) {
    const item = semantics.add({
      id: ['open', 'fresh', 'sound', 'language'][index], role: 'button',
      describe: () => ({ name: name(), bounds: semanticBoundsOf(face),
        hidden: !title.parent || !face.parent, focused: selected === index && showFocus }),
      onActivate: () => { if (title.parent && face.parent) action(); },
      onFocus: () => select(index)
    });
    game.scope.use({ dispose: () => item.remove() });
  }
  function titleInput(confirm) {
    const reverse = game.keys.pressed('up', 'left', 'pad:up', 'pad:left');
    if (reverse || game.keys.pressed('tab', 'down', 'right', 'pad:down', 'pad:right')) {
      const direction = reverse ? -1 : 1;
      let next = showFocus ? selected + direction : 0;
      next = (next + commands.length) % commands.length;
      if (!commands[next][0].parent) next = (next + direction + commands.length) % commands.length;
      select(next);
    } else if (confirm) commands[selected][2]();
  }

  // Wait for the visible PlayText revisions, including the native fallback when the brush art fails.
  const titleWords = openingWords;
  openingWords = null;
  const titleReady = lettering.then(() => Promise.all(titleWords.filter(word => word.visible).map(word => word.ready)));

  // The scenery between the location and the small journal tab stays unobscured.
  const place = node(hud, 15, 40);
  const placeWash = place.graphics;
  placeWash.beginLinearGradientFill(0, 0, 192, 0, [
    { offset: 0, color: PAPER, alpha: 0.98 }, { offset: 0.72, color: PAPER, alpha: 0.96 }, { offset: 1, color: PAPER, alpha: 0 },
  ]).drawRoundRect(0, 0, 196, 56, 7).endFill();
  const chapterMarks = ['壹', '贰', '叁'].map(char => seal(place, 19, 24, char, 18));
  const district = label(place, '', 38, 18, english ? 17 : 18, INK, true, 'left');
  const sealProgress = label(place, '', 38, 41, 12.5, 0x86502f, false, 'left');
  line(placeWash, GOLD, 0.8, 0.74, 38, 30, 132, 30);
  const journal = tap(hud, 348, 66, 70, 66, actions.journal);
  medallion(journal.graphics, 29);
  const book = journal.graphics;
  for (const side of [-1, 1]) {
    const x = side * 13;
    book.lineStyle(1.45, INK).moveTo(0, -14).curveTo(x * 0.4, -18, x, -16).lineTo(x, -2)
      .curveTo(x * 0.4, -4, 0, 0).lineTo(0, -14).lineStyle(0);
    for (let i = 0; i < 3; i++) line(book, INK, 0.7, 0.8, side * 3, -12 + i * 3, side * 10, -13 + i * 3);
  }
  fill(book, RED, 1, 5, -16, 9, -16, 9, -7, 7, -9, 5, -7);
  label(journal, '游记', 0, 10, english ? 12 : 13);

  const impressions = SEALS.map(entry => [entry.seal, seal(hud, 311, 78, entry.seal, 18)]);
  const storageNote = node(game.ui, 200, 26);
  storageNote.graphics.beginFill(PAPER, .95).drawRoundRect(-136, -13, 272, 26, 9).endFill();
  label(storageNote, '本地存储不可用 · 进度仅在本页保留', 0, 0, 13, RED);
  const prompt = node(hud, 200, 662);
  const wash = prompt.graphics;
  wash.beginLinearGradientFill(-168, 0, 168, 0, [
    { offset: 0, color: PAPER, alpha: 0 }, { offset: 0.14, color: PAPER, alpha: 0.94 },
    { offset: 0.86, color: PAPER, alpha: 0.94 }, { offset: 1, color: PAPER, alpha: 0 },
  ]).drawRect(-168, -20, 336, 40).endFill();
  const hint = label(prompt, '', 0, -2, english ? 14 : 15.5);
  for (const side of [-1, 1]) {
    const x = side * 124;
    fill(wash, RED, 1, x - 3.8, 0, x, -3.8, x + 3.8, 0, x, 3.8);
    line(wash, GOLD, 0.75, 0.9, x + side * 7, 0, x + side * 22, 0);
  }
  const target = node(hud);
  target.touchEnabled = false;
  target.graphics.lineStyle(3, PAPER, .96).drawEllipse(-15,-8,30,16).lineStyle(1.5, RED).drawEllipse(-15,-8,30,16).lineStyle(0);
  fill(target.graphics, RED, 1, -5,0,0,-4,5,0,0,4);
  const stick = node(hud, 82, 747);
  const rim = stick.graphics;
  oval(rim, 0, 0, 42, 42, 0x133831, 0.16);
  rim.lineStyle(0.9, PAPER, 0.86).drawCircle(0, 0, 42).lineStyle(0);
  rim.lineStyle(1.1, PAPER, 0.7, { dash: [2, 4] }).drawCircle(0, 0, 35).lineStyle(0);
  oval(rim, 0, 0, 14, 14, PAPER, 0.76);
  for (let i = 0; i < 4; i++) {
    const arrow = node(stick);
    arrow.rotation = 90 * i;
    line(arrow.graphics, PAPER, 1.6, 0.94, -4, -25, 0, -29, 4, -25);
  }
  const moveHelp = node(stick, 0, 62);
  moveHelp.graphics.beginFill(PAPER, 0.83).drawRoundRect(-68, -13, 136, 26, 26).endFill();
  const walkHelp = label(moveHelp, '点地面或拖动行走', 0, -1, 13, INK, false);
  fitLine(walkHelp,122);
  const context = tap(hud, 324, 728, 106, 78, actions.act);
  medallion(context.graphics, 40, true);
  const contextText = label(context, '落笔', 0, -1, 20, PAPER);
  const zoom = node(hud, 324, 826);
  for (const sign of [-1, 1]) {
    const control = tap(zoom, sign * 28, 0, 50, 52, () => actions.zoom(sign > 0 ? 1.2 : 0.83));
    medallion(control.graphics, 20);
    line(control.graphics, INK, 1.9, 1, -7, 0, 7, 0);
    if (sign > 0) line(control.graphics, INK, 1.9, 1, 0, -7, 0, 7);
  }

  const shade = tap(overlay, 200, 430, WIDTH * 3, HEIGHT * 2, () => {});
  shade.graphics.beginFill(0x102725, 0.56).drawRect(-600, -860, WIDTH * 3, HEIGHT * 2).endFill();
  const sheet = node(overlay);
  const paper = sheet.graphics;
  paper.beginFill(0x1c241e, 0.19).drawRoundRect(20, 152, 364, 494, 12).endFill();
  paper.beginLinearGradientFill(0, 144, 0, 636, [
    { offset: 0, color: 0xe7d5af }, { offset: 0.06, color: 0xfff9eb }, { offset: 0.81, color: 0xfaf3df }, { offset: 1, color: 0xf0e0bb },
  ]).drawRoundRect(20, 144, 360, 490, 8).endFill();
  paper.lineStyle(0.8, GOLD, 0.76).drawRect(28, 152, 344, 474).lineStyle(0);
  for (const x of [28, 372]) for (const y of [152, 626]) {
    const sx = x === 28 ? 1 : -1, sy = y === 152 ? 1 : -1;
    line(paper, GOLD, 1, 0.83, x, y + sy * 21, x + sx * 7, y + sy * 21, x + sx * 7, y + sy * 7, x + sx * 21, y + sy * 7, x + sx * 21, y);
    line(paper, GOLD, 0.65, 0.73, x + sx * 11, y + sy * 11, x + sx * 11, y + sy * 16, x + sx * 16, y + sy * 16, x + sx * 16, y + sy * 11, x + sx * 11, y + sy * 11);
  }
  const heading = label(sheet, '', 200, 191, 29);
  rule(paper, 200, 218, 112);
  const subtitle = label(sheet, '', 200, 243, 15, 0x86502f);

  // Shared woodcut frame for printing, reflection and ending views.
  const picture = node(sheet, 200, 364);
  const frame = picture.graphics;
  frame.beginFill(0xfffae9).drawRect(-149, -101, 298, 202).endFill();
  frame.lineStyle(0.68, GOLD, 0.71).drawRect(-149, -101, 298, 202).lineStyle(0);
  landscape(frame);
  const key = node(picture), ghost = node(picture), plate = node(picture);
  const vermilionGhost = node(picture), vermilionPlate = node(picture);
  impression(key.graphics, INK);
  impression(ghost.graphics, BLUE, true);
  impression(plate.graphics, BLUE, true);
  vermilionImpression(vermilionGhost.graphics, VERMILION);
  vermilionImpression(vermilionPlate.graphics, VERMILION);
  const boatSketch = node(picture);
  skiff(boatSketch.graphics);
  const signed = seal(picture, 123, 68, '水影', 13);
  const firstProof = seal(picture, -122, -66, '初拓', 14);
  const threeColourSeal = seal(picture, 123, -66, '饾版', 14);
  const colourSkiff = node(plate);
  skiff(colourSkiff.graphics, BLUE);

  // Five-step horizontal registration ruler for the third cinnabar plate.
  const shiftScale = node(sheet, 200, 476);
  line(shiftScale.graphics, GOLD, 1, 0.82, -56, 0, 56, 0);
  for (let step = -2; step <= 2; step++) {
    const sx = step * 26;
    if (step === 0) fill(shiftScale.graphics, GOLD, 0.96, -4, 0, 0, -5, 4, 0, 0, 5);
    else line(shiftScale.graphics, GOLD, 1.1, 0.85, sx, -4, sx, 4);
  }
  const shiftCursor = node(shiftScale);
  fill(shiftCursor.graphics, VERMILION, 0.96, -5, -7, 5, -7, 0, 1);

  // One recognizer owns both interactions. A drag, a pinch or a cancelled
  // contact must never fire the tap that makes an impression.
  const paperTouch = node(picture);
  paperTouch.touchEnabled = true;
  paperTouch.hitArea = { x: -149, y: -101, width: 298, height: 202 };
  let previewAngle = 0;
  const tracePlate = createDragTrace();
  if (game.browser.pointer) createGestures({
    engine: game.engine, scope: game.scope, input: game.browser.pointer, target: paperTouch,
    onTap() { if (overlay.visible && paperTouch.visible) actions.press(); },
    onDrag(raw) {
      const { phase, totalX, totalY } = tracePlate(raw);
      const horizontal = Math.abs(totalX) > Math.abs(totalY);
      const rotatable = plate.visible || vermilionPlate.visible;
      const canTurn = overlay.visible && paperTouch.visible && rotatable && horizontal;
      const released = phase === 'end' || phase === 'cancel';
      previewAngle = canTurn && !released ? Math.max(-75, Math.min(75, totalX)) : 0;
      if (phase === 'end' && canTurn && Math.abs(totalX) >= 28) actions.rotate(Math.sign(totalX));
    },
  });

  // New interactive vignette boards.
  const steleGroup = node(sheet);
  const updateStele = steleBoard(node, label, steleGroup);
  const steleSeal = seal(steleGroup, 314, 424, '古渡', 14);
  [-33, 6, 43].forEach((offsetY, index) => {
    tap(steleGroup, 200, 364 + offsetY, 150, 34, () => actions.stele(index));
  });

  const pigmentGroup = node(sheet);
  const updatePigment = pigmentBench(node, label, pigmentGroup);
  const pigmentSeal = seal(pigmentGroup, 322, 424, '丹青', 14);
  tap(pigmentGroup, 108, 322, 74, 56, () => actions.pigment('azurite'));
  tap(pigmentGroup, 200, 312, 74, 56, () => actions.pigment('cinnabar'));
  tap(pigmentGroup, 292, 322, 74, 56, () => actions.pigment('gamboge'));
  tap(pigmentGroup, 200, 402, 116, 56, actions.grind);

  const archGroup = node(sheet);
  const updateArch = archStudyBoard(node, label, archGroup);
  const archSeal = seal(archGroup, 322, 424, '石坊', 14);

  const collateGroup = node(sheet);
  const updateCollate = manuscriptBoard(node, label, collateGroup);
  const collateSeal = seal(collateGroup, 322, 424, '校书', 14);

  const note = label(sheet, '', 200, 502, english ? 14 : 14.5, INK, false);
  const footnote = label(sheet, '', 200, 526, 12.5, 0x855233, false);

  // Printing buttons
  const keyPress = button(sheet, '压墨版', 190, 572, 155, actions.press, true);
  const left = button(sheet, '逆转', 80, 572, 66, () => actions.rotate(-1));
  const right = button(sheet, '顺转', 156, 572, 66, () => actions.rotate(1));
  const press = button(sheet, '压色版', 238, 572, 83, actions.press, true);

  const vermTurn = button(sheet, '转版', 68, 572, 58, () => actions.rotate(1));
  const vermLeft = button(sheet, '左移', 130, 572, 54, () => actions.shift(-1));
  const vermRight = button(sheet, '右移', 188, 572, 54, () => actions.shift(1));
  const vermPress = button(sheet, '压朱砂', 259, 572, 76, actions.press, true);

  const back = button(sheet, '返回', 329, 572, 56, actions.back);
  const collect = button(sheet, '收入游记', 200, 572, 156, actions.back, true);

  // Stele buttons
  const steleWetBtn = button(sheet, '覆纸润水', 184, 572, 156, () => actions.stele(), true);
  const stelePartBtns = [
    button(sheet, '拓碑额', 80, 572, 68, () => actions.stele(0), true),
    button(sheet, '拓诗句', 156, 572, 68, () => actions.stele(1), true),
    button(sheet, '拓题记', 232, 572, 68, () => actions.stele(2), true),
  ];

  // Pigment buttons
  const pigmentPickBtns = [
    button(sheet, '取石青', 80, 572, 68, () => actions.pigment('azurite')),
    button(sheet, '取辰砂', 156, 572, 68, () => actions.pigment('cinnabar'), true),
    button(sheet, '取藤黄', 232, 572, 68, () => actions.pigment('gamboge')),
  ];
  const pigmentGrindBtn = button(sheet, '顺研辰砂', 184, 572, 156, actions.grind, true);

  // Arch buttons
  const archLeftBtn = button(sheet, '四面八柱', 106, 572, 118, () => actions.arch(0), true);
  const archRightBtn = button(sheet, '单面四柱', 234, 572, 118, () => actions.arch(1));

  // Collate buttons
  const collateBtns = [
    button(sheet, '饾版', 80, 572, 68, () => actions.slip('block'), true),
    button(sheet, '落墨', 156, 572, 68, () => actions.slip('ink'), true),
    button(sheet, '银杏', 232, 572, 68, () => actions.slip('ginkgo'), true),
  ];

  // Tofu cooking dish with golden heat window
  const dish = node(sheet);
  const cook = griddle(node, dish);
  const tofuSeal = seal(dish, 316, 314, '知味', 14);
  const track = node(dish, 91, 464);
  track.graphics.beginFill(0xd9c8a9).drawRoundRect(0, 0, 218, 7, 5).endFill();
  const goldenStart = 218 * GOLDEN_MIN;
  const goldenWidth = 218 * (GOLDEN_MAX - GOLDEN_MIN);
  track.graphics.beginFill(0xe8a838, 0.85).drawRoundRect(goldenStart, -1.5, goldenWidth, 10, 3).endFill();
  track.graphics.lineStyle(0.9, RED, 0.8).drawRoundRect(goldenStart, -1.5, goldenWidth, 10, 3).lineStyle(0);
  const progress = node(track);
  progress.graphics.beginFill(0xb05628).drawRoundRect(0, 0, 218, 7, 5).endFill();
  const goldenTag = label(dish, '金边区', 91 + goldenStart + goldenWidth / 2, 450, 11, 0x99421f, false);
  const foodRetry = button(dish, '重煎', 82, 572, 68, actions.retryFood);
  const food = button(dish, '下锅', 187, 572, 157, actions.food, true);

  // Ending & completion buttons
  const masterpiece = button(sheet, '徽衢三家合卷 · 珍藏全本', 200, 518, 244, () => actions.end('scroll'), true, 42);
  const boat = button(sheet, '渡工的口述', 116, 572, 140, () => actions.end('boat'), true);
  const artist = button(sheet, '刻版匠的底稿', 283, 572, 144, () => actions.end('artist'));
  const again = button(sheet, '重游画卷', 200, 572, 160, actions.restart, true);

  // Travel journal & seal album tabs
  const journalRows = node(sheet);
  const journalPortalBtn = button(journalRows, english ? 'Portrait' : `${TRAVELER_NAME}小像`, 145, 572, 136, actions.portrait, true);
  const journalTabBtn = button(sheet, '风物印谱', 254, 572, 78, actions.journalTab);

  // Keep plain Tab for the next cover choice or an open journal. The last
  // choice, modified Tab and ordinary exploration leave focus to the browser.
  game.scope.use({ dispose: game.keys.claim('tab', () => {
    if (game.keys.down('ShiftLeft', 'ShiftRight', 'AltLeft', 'AltRight',
      'ControlLeft', 'ControlRight', 'MetaLeft', 'MetaRight')) return false;
    if (title.parent) return selected < commands.length - 1;
    return Boolean(overlay.parent && journalTabBtn.face.parent);
  }) });

  const sealAlbum = node(sheet);
  const sealCards = SEALS.map((entry, idx) => {
    const col = idx % 2, row = Math.floor(idx / 2);
    const cx = col === 0 ? 114 : 286;
    const cy = 298 + row * 74;
    const card = node(sealAlbum, cx, cy);
    card.graphics.beginFill(0xfffcf2, 0.92).drawRoundRect(-78, -30, 156, 60, 6).endFill();
    card.graphics.lineStyle(0.75, GOLD, 0.72).drawRoundRect(-78, -30, 156, 60, 6).lineStyle(0);
    const emptyBox = node(card, -54, 0);
    emptyBox.graphics.lineStyle(0.9, GOLD, 0.75, { dash: [3, 3] }).drawRoundRect(-11, -21, 22, 42, 4).lineStyle(0);
    const stamped = seal(card, -54, 0, entry.seal, 13);
    const cardTitle = label(card, entry.title, -34, -10, 14.5, INK, true, 'left');
    fitLine(cardTitle, 105);
    const cardState = label(card, '', -34, 11, english ? 12 : 11.5, 0x6c5a49, false, 'left');
    return { entry, emptyBox, stamped, cardTitle, cardState };
  });

  const portrait = node(game.ui);
  const head = node(portrait, 200, 66);
  head.graphics.beginLinearGradientFill(-145, 0, 145, 0, [
    { offset: 0, color: PAPER, alpha: 0 }, { offset: .25, color: PAPER, alpha: .96 },
    { offset: .75, color: PAPER, alpha: .96 }, { offset: 1, color: PAPER, alpha: 0 },
  ]).drawRect(-145, -31, 290, 62).endFill();
  label(head, english ? translate(TRAVELER_NAME) : [...TRAVELER_NAME].join(' '), -9, -6, english ? 18 : 24);
  seal(head, english ? 72 : 53, -7, '修书', 11);
  label(head, '一管笔，半匣书，行过江南。', 0, 17, 13, 0x704933);
  const lens = tap(portrait, 354, 66, 65, 66, actions.portraitZoom);
  medallion(lens.graphics, 27);
  lens.graphics.lineStyle(1.65, INK).drawCircle(-2, -9, 6.4).lineStyle(0);
  line(lens.graphics, INK, 2, 1, 3, -4, 9, 2);
  line(lens.graphics, INK, .95, 1, -5, -9, 1, -9);
  const lensPlus = node(lens);
  line(lensPlus.graphics, INK, .95, 1, -2, -12, -2, -6);
  const lensLabel = label(lens, '近看', 0, 11, 13);
  button(portrait, '回到旅途', 200, 791, 146, actions.back, true);
  const spin = node(portrait, 200, 733);
  spin.graphics.beginFill(0x1d3334, .75).drawRoundRect(-68, -14, 136, 28, 28).endFill();
  label(spin, '‹   左右滑动转身   ›', 0, -1, 14, PAPER, false);
  portrait.visible = false;

  const records = Array.from({ length: 4 }, (_, i) => {
    const y = 283 + i * 60;
    const mark = node(journalRows, 58, y + 6);
    mark.graphics.lineStyle(1.1, GOLD).drawCircle(0, 0, 9).lineStyle(0);
    const dot = node(mark);
    oval(dot.graphics, 0, 0, 5.5, 5.5, RED);
    if (i < 3) line(journalRows.graphics, GOLD, 0.85, 0.68, 58, y + 16, 58, y + 56);
    const name = label(journalRows, '', 82, y - 4, 17.5, INK, true, 'left');
    const memo = label(journalRows, '', 82, y + 19, 13.5, 0x5e6453, false, 'left');
    return { dot, name, memo };
  });
  const story = node(sheet);
  const lines = [408, 434, 460, 486].map(y => label(story, '', 200, y, 15.5));
  mist.graphics.beginFill(0xfff4d9).drawRect(-400, -430, WIDTH * 3, HEIGHT * 2).endFill();

  function showBtn(btn, active, host = sheet) {
    mount(host, btn.face, active);
  }
  function hideInteractiveControls() {
    for (const btn of [
      keyPress, left, right, press, vermTurn, vermLeft, vermRight, vermPress,
      steleWetBtn, ...stelePartBtns, ...pigmentPickBtns, pigmentGrindBtn,
      archLeftBtn, archRightBtn, ...collateBtns,
      masterpiece, boat, artist, again, journalTabBtn, back, collect,
    ]) showBtn(btn, false);
    showBtn(foodRetry, false, dish);
    showBtn(journalPortalBtn, false, journalRows);
    mount(sheet, shiftScale, false);
    mount(sheet, picture, false);
    mount(sheet, steleGroup, false);
    mount(sheet, pigmentGroup, false);
    mount(sheet, archGroup, false);
    mount(sheet, collateGroup, false);
    mount(sheet, dish, false);
    mount(sheet, journalRows, false);
    mount(sheet, sealAlbum, false);
    mount(sheet, story, false);
  }

  function drawPanel(view) {
    hideInteractiveControls();
    const { panel, observed } = view;
    const printing = panel === 'print';
    const colour = printing && view.printPass === 'color';
    const vermilion = printing && view.printPass === 'vermilion';
    const cooking = panel === 'food', reading = panel === 'journal';
    const reflection = panel === 'reflection', ending = panel === 'ending', complete = panel === 'complete';
    const stele = panel === 'stele', pigment = panel === 'pigment', arch = panel === 'arch', collate = panel === 'collate';
    const misprint = (colour && view.printFeedback === 'misaligned') || (vermilion && view.printFeedback === 'vermilion-misaligned');
    const turn = plateAngle(view.turn, observed);
    const vermTurnDeg = vermilionAngle(view.vermilionTurn);

    const showPicture = printing || reflection || ending || complete;
    mount(sheet, picture, showPicture);
    // Leave the subtitle at y=243 and the first line of the signature clear.
    picture.y = complete ? 344 : ending ? 326 : 364;
    picture.scaleX = picture.scaleY = complete ? 0.79 : ending ? 0.63 : 1;
    key.alpha = printing && view.printPass === 'key' ? 0.49 : 1;
    mount(picture, ghost, colour && Number.isInteger(view.offsetTurn));
    ghost.rotation = ghost.visible ? plateAngle(view.offsetTurn, observed) : 0;
    ghost.alpha = misprint ? 0.42 : 0.13;

    mount(picture, plate, colour || vermilion || complete || reflection);
    if (!colour && !vermilion) previewAngle = 0;
    plate.rotation = colour ? turn + previewAngle : 0;
    plate.alpha = colour ? 0.77 : (vermilion || complete ? 0.68 : 0.47);

    mount(picture, vermilionGhost, vermilion && Boolean(view.vermilionOffset));
    if (vermilionGhost.visible) {
      vermilionGhost.rotation = vermilionAngle(view.vermilionOffset.turn);
      vermilionGhost.x = view.vermilionOffset.shift * 14;
      vermilionGhost.alpha = 0.34;
    }
    mount(picture, vermilionPlate, vermilion || ((ending || complete) && view.vermilionPrinted));
    vermilionPlate.rotation = vermilion ? vermTurnDeg + previewAngle : 0;
    vermilionPlate.x = vermilion ? view.vermilionShift * 14 : 0;
    vermilionPlate.alpha = vermilion ? 0.84 : 0.9;
    if (showPicture && paperTouch.parent === picture) picture.addChild(paperTouch);

    paperTouch.visible = printing;
    boatSketch.visible = Boolean(observed) || (complete && (view.ending === 'boat' || view.ending === 'scroll'));
    colourSkiff.visible = Boolean(observed) && (colour || vermilion || complete);
    signed.visible = Boolean(observed);
    firstProof.visible = complete && view.printAttempts === 1;
    threeColourSeal.visible = (ending || complete) && Boolean(view.vermilionPrinted);

    note.visible = !ending && !complete && !reading;
    note.color = misprint || String(view.steleFeedback ?? '').startsWith('already')
      || String(view.pigmentFeedback ?? '').startsWith('wrong')
      || String(view.archFeedback ?? '').startsWith('wrong')
      || view.collateFeedback === 'wrong-slip'
      || view.foodFeedback === 'too-soon' ? RED : INK;

    let titleText = view.heading, subText = '', smallText = '';

    if (printing) {
      titleText = view.hasVermilion ? '饾版套印' : '两色套印';
      if (view.printPass === 'key') {
        subText = '壹  ·  墨版勾形';
        put(note, '先压墨版，留下水亭门与天王塔的轮廓。', 322);
        smallText = '轻点画纸，压下墨版';
        showBtn(keyPress, true);
      } else if (colour) {
        subText = observed ? '贰  ·  水影花青版' : '贰  ·  花青设色';
        put(note, !misprint ? '转动花青版，让楼檐和塔影贴合墨线。'
          : turn === 180 ? '塔影与城门错了位，水路也断开了。' : '檐线留下了重影，花青还没套准。', 322);
        smallText = misprint ? '底稿已保留，横划转版后再试' : '左右轻划转版，轻点画纸压印';
        showBtn(left, true);
        showBtn(right, true);
        showBtn(press, true);
      } else {
        subText = '叁  ·  朱砂点景版';
        mount(sheet, shiftScale, true);
        shiftCursor.x = view.vermilionShift * 26;
        if (!misprint) {
          put(note, '转正版向并微移游标，让晓日、檐灯与塔刹合缝。', 322);
        } else if (vermTurnDeg !== 0) {
          put(note, '朱砂版朝向尚反，先转正日轮与丹枫方位。', 322);
        } else {
          put(note, view.vermilionShift < 0 ? '朱砂略偏左，向右微调使晓日入圈。' : '朱砂略偏右，向左微调使晓日入圈。', 322);
        }
        smallText = english ? (view.vermilionShift === 0 ? 'Plate centred' : `Plate offset: ${Math.abs(view.vermilionShift)} ${view.vermilionShift > 0 ? 'right' : 'left'}`) : `水平校准：${view.vermilionShift === 0 ? '正中合位' : (view.vermilionShift > 0 ? `偏右 ${view.vermilionShift} 格` : `偏左 ${-view.vermilionShift} 格`)}`;
        showBtn(vermTurn, true);
        showBtn(vermLeft, true);
        showBtn(vermRight, true);
        showBtn(vermPress, true);
      }
      showBtn(back, true);
    } else if (reflection) {
      titleText = '水中一景';
      subText = '信安湖  ·  倒影笺';
      put(note, '笺上水亭门居左，右上是天王塔影。', 322);
      smallText = '已得【水影】印，印坊底稿添一叶扁舟。';
      put(collect.text, '收入游记', 142);
      showBtn(collect, true);
    } else if (stele) {
      titleText = '古渡传拓';
      subText = '信安湖  ·  水亭渡碑';
      mount(sheet, steleGroup, true);
      updateStele(view.steleWet, view.steleParts);
      steleSeal.visible = Boolean(view.steleRubbed);
      if (!view.steleWet) {
        put(note, '古碑刻着徽衢水路旧诗，先覆上宣纸润水贴合。', 322);
        smallText = '轻点碑面或按「覆纸润水」开始传拓';
        showBtn(steleWetBtn, true);
        showBtn(back, true);
      } else if (!view.steleRubbed) {
        const doneCount = view.steleParts.filter(Boolean).length;
        put(note, view.steleFeedback === 'already-rubbed'
          ? '此处字口已拓清，请扑打其余碑段。'
          : english ? `Dab each band of the stone · ${doneCount}/3` : `用墨扑依次轻拓三段碑文（已拓 ${doneCount}/3）。`, 322);
        smallText = '碑文末句“晓日映朱枫”，恰是印坊朱砂点景之法';
        stelePartBtns.forEach((btn, i) => {
          showBtn(btn, true);
          btn.face.alpha = view.steleParts[i] ? 0.45 : 1;
        });
        showBtn(back, true);
      } else {
        put(note, '乌金拓片字口清朗：“水亭望徽道，一棹入烟岚”。', 322);
        smallText = '已收录【古渡】朱印入谱';
        put(collect.text, '收拓入卷', 142);
        showBtn(collect, true);
      }
    } else if (pigment) {
      titleText = '研朱调色';
      subText = '徽州  ·  东巷丹青铺';
      mount(sheet, pigmentGroup, true);
      updatePigment(view.pigmentChoice, view.pigmentGrind);
      pigmentSeal.visible = Boolean(view.hasVermilion);
      if (view.pigmentChoice !== 'cinnabar') {
        put(note, view.pigmentFeedback === 'wrong-azurite' ? '石青色冷宜染江水，套印晓日朱灯当选辰砂。'
          : view.pigmentFeedback === 'wrong-gamboge' ? '藤黄色明偏黄，印坊点景正红需取徽州辰砂。'
          : '掌柜摆出三碟矿色，请辨认用于点染晓日丹枫的正红矿砂。', 322);
        smallText = '点选案上矿碟或下方按钮择色';
        for (const btn of pigmentPickBtns) showBtn(btn, true);
        showBtn(back, true);
      } else if (!view.hasVermilion) {
        put(note, english ? `Grind to a fine paste · ${view.pigmentGrind}/3` : `辰砂已入乳钵，顺势细研使朱色匀润（${view.pigmentGrind}/3）。`, 322);
        smallText = '轻点乳钵或「顺研辰砂」研磨成泥';
        showBtn(pigmentGrindBtn, true);
        showBtn(back, true);
      } else {
        put(note, '朱砂细腻生光，回印坊即可加印第三块朱砂点景版！', 322);
        smallText = '已收录【丹青】朱印，解锁印坊三色套印';
        put(collect.text, '携朱砂归', 142);
        showBtn(collect, true);
      }
    } else if (arch) {
      titleText = '石坊辨纹';
      subText = '歙县  ·  许国石坊';
      mount(sheet, archGroup, true);
      updateArch(view.archStep);
      archSeal.visible = Boolean(view.archStudied);
      if (view.archStep === 0) {
        put(note, view.archFeedback === 'wrong-pillars'
          ? '再仰观石坊进深：南北各四柱、东西横坊合围成井。'
          : '仰观眼前石坊，其柱列与坊面是何罕见形制？', 322);
        smallText = '辨考实景形制（壹 / 贰）';
        put(archLeftBtn.text, '四面八柱', 108);
        put(archRightBtn.text, '单面四柱', 108);
        showBtn(archLeftBtn, true);
        showBtn(archRightBtn, true);
        showBtn(back, true);
      } else if (!view.archStudied) {
        put(note, view.archFeedback === 'wrong-carving'
          ? '细看柱脚镇石有卷鬃狮首，额枋浅浮雕为双鸟相向。'
          : '八脚牌楼已明！再察横梁花心与柱础守卫各刻何物？', 322);
        smallText = '辨考石雕纹饰（贰 / 贰）';
        put(archLeftBtn.text, '仙鹤镇犀', 108);
        put(archRightBtn.text, '双鸟石狮', 108);
        showBtn(archLeftBtn, true);
        showBtn(archRightBtn, true);
        showBtn(back, true);
      } else {
        put(note, '四面八柱合围成井，双鸟花心与卷鬃石狮皆已入画。', 322);
        smallText = '已收录【石坊】朱印入谱';
        put(collect.text, '记入画稿', 142);
        showBtn(collect, true);
      }
    } else if (collate) {
      titleText = '南孔校书';
      subText = '书屋西案  ·  补缀残页';
      mount(sheet, collateGroup, true);
      updateCollate(view.collateStep);
      collateSeal.visible = Boolean(view.manuscriptCollated);
      if (!view.manuscriptCollated) {
        const prompts = [
          '首句追忆信安湖渡口开路之举，当补何词？',
          '次句记述徽州印坊分版设色之艺，当补何词？',
          '末句描绘南孔庭院秋夜落叶之景，当补何词？',
        ];
        put(note, view.collateFeedback === 'wrong-slip'
          ? '词意与本段行旅未合，回想一路见闻再择一签。'
          : prompts[view.collateStep], 322);
        smallText = english ? `Choose a slip for the red box · ${view.collateStep}/3` : `点选下方竹纸词签补入朱框（${view.collateStep}/3）`;
        const used = new Set(['ink', 'block', 'ginkgo'].slice(0, view.collateStep));
        const ids = ['block', 'ink', 'ginkgo'];
        collateBtns.forEach((btn, i) => {
          showBtn(btn, true);
          btn.face.alpha = used.has(ids[i]) ? 0.42 : 1;
        });
        showBtn(back, true);
      } else {
        put(note, '三句残文严丝合缝，陆青禾拂纸颔首，请往堂前收卷。', 322);
        smallText = '已收录【校书】朱印，若兼备三色套印可成三家合卷';
        put(collect.text, '合卷归案', 142);
        showBtn(collect, true);
      }
    } else if (cooking) {
      const stage = view.foodStage, amount = view.foodProgress;
      const inGolden = (stage === 'first' || stage === 'second') && amount >= GOLDEN_MIN && amount <= GOLDEN_MAX;
      titleText = '煎毛豆腐';
      subText = '徽州  ·  巷口小摊';
      mount(sheet, dish, true);
      cook(stage, amount, inGolden);
      tofuSeal.visible = Boolean(view.foodFirstGolden && (inGolden || view.foodPerfect));
      track.visible = stage !== 'raw';
      goldenTag.visible = stage !== 'raw';
      progress.scaleX = amount;
      if (stage === 'ready' && !view.foodPerfect) {
        showBtn(foodRetry, true, dish);
        food.face.x = 204;
      } else {
        food.face.x = 187;
      }
      put(food.text, inGolden ? (stage === 'first' ? '金边翻面' : '金边起锅') : COOKING[stage][0], 145);
      food.face.alpha = stage === 'second' && amount < GOLDEN_MIN ? 0.58 : 1;
      showBtn(food, true, dish);
      showBtn(back, true);
      put(note, view.foodFeedback === 'too-soon' ? '火候尚早，等指针入琥珀金边区再动铲。'
        : view.foodFeedback === 'golden-flip' ? '正值虎皮金边好火候，快趁热翻面！'
        : view.foodFeedback === 'golden-serve' ? '双面泛起虎皮金光，趁鲜起锅即得【知味】印！'
        : view.foodFeedback === 'first-golden' ? '第一面已得虎皮金边！再盯准第二面金区起锅。'
        : view.foodFeedback === 'flip-ready' ? '这一面熟透了，可以翻面。'
        : stage === 'ready' ? '家常熟度已成，可分予同行，或点「重煎」挑战双面金边。'
        : COOKING[stage][1], 322);
      smallText = view.foodFirstGolden ? '首面品相：虎皮金边' : (stage === 'raw' ? '双面皆在金边区翻起可获【知味】朱印' : '紧盯火候槽上的金边区间');
    } else if (reading) {
      const showSeals = view.journalTab === 'seals';
      showBtn(journalTabBtn, true);
      showBtn(back, true);
      put(journalTabBtn.text, showSeals ? '行旅纪事' : '风物印谱', 68);
      if (showSeals) {
        titleText = '风物印谱';
        subText = english ? `This trip ${view.seals.length}/6   ·   Collection ${view.album.seals.length}/6` : `本卷已集 ${view.seals.length}/6 印  ·  总谱 ${view.album.seals.length}/6 印`;
        mount(sheet, sealAlbum, true);
        const currentSet = new Set(view.seals);
        const albumSet = new Set(view.album.seals);
        for (const card of sealCards) {
          const hasNow = currentSet.has(card.entry.id);
          const hasEver = hasNow || albumSet.has(card.entry.id);
          card.stamped.visible = hasEver;
          card.emptyBox.visible = !hasEver;
          card.stamped.alpha = hasNow ? 1 : 0.62;
          card.cardState.color = hasNow ? RED : (hasEver ? 0x3b675e : 0x7b6a58);
          put(card.cardState, hasNow ? '今卷已录' : (hasEver ? '旧谱已藏' : english ? card.entry.clue : card.entry.clue.slice(0, 8)), 104);
        }
        const rankText = view.album.bestRank ? english ? `Best: ${translate(view.album.bestRank)}` : `最高品第：${view.album.bestRank}` : '尚待收卷评定品第';
        smallText = english ? `Endings ${view.album.endings.length}/3 · ${translate(rankText)}` : `累计解锁落款 ${view.album.endings.length}/3 种 · ${rankText}`;
      } else {
        titleText = '行旅手记';
        subText = english ? `Seals ${view.seals.length}/6 · ${view.vermilionPrinted ? 'Full colour' : observed ? 'Reflection' : 'Huizhou in Ink'}` : `本卷风物印 ${view.seals.length}/6  ·  ${view.vermilionPrinted ? '三色饾版已成' : (observed ? '已录信安倒影' : '墨 印 徽 州')}`;
        mount(sheet, journalRows, true);
        showBtn(journalPortalBtn, true, journalRows);
        const entries = [
          [
            '衢州 · 水亭门',
            view.steleRubbed && observed ? '左收倒影笺，右拓古渡碑，栈桥横波。'
              : observed ? '收下倒影笺；右岸尚有一通古渡诗碑。'
              : view.steleRubbed ? '拓下古渡诗碑；左岸尚可临水观倒影。'
              : view.inked ? '旧栈桥已铺开；两岸可寻倒影与古碑。' : '左岸观倒影，右岸拓古碑，中渡落笔。',
            view.inked || observed || view.steleRubbed,
          ],
          [
            '徽州 · 印坊与丹青',
            view.vermilionPrinted ? '墨骨、花青与辰砂三版合璧，彩墨生辉。'
              : view.printed ? (view.hasVermilion ? '辰砂已备，可回印桌补印第三色朱砂版。' : '两色已通；东巷丹青铺可寻辰砂补第三色。')
              : view.hasVermilion ? '已携徽州辰砂，赴印桌可成三色饾版。' : '印坊套印开路；东巷丹青铺可研辰砂。',
            view.printed || view.hasVermilion,
          ],
          [
            '徽州 · 街巷与石坊',
            view.foodPerfect && view.archStudied ? '尝过虎皮毛豆腐，亦辨明八脚许国石坊。'
              : view.archStudied ? '辨明八脚石坊雕纹；西巷小摊正煎毛豆腐。'
              : view.foodShared ? (view.foodPerfect ? '虎皮毛豆腐知味；石坊南畔可细辨雕纹。' : '分食毛豆腐；石坊南畔可辨八柱雕纹。')
              : '西巷煎虎皮毛豆腐，北渠畔仰观许国石坊。',
            view.foodShared || view.archStudied,
          ],
          [
            '衢州 · 南孔书屋',
            view.manuscriptCollated ? '西案残页三句已校勘合拢，可赴堂前收卷。' : '西案有洇湿残卷待校勘，堂前可收卷落款。',
            view.manuscriptCollated || view.district.includes('南孔'),
          ],
        ];
        records.forEach(({ name, memo, dot }, i) => {
          put(name, entries[i][0], 262);
          put(memo, entries[i][1], 262);
          dot.visible = Boolean(entries[i][2]);
        });
        smallText = '点「风物印谱」查阅六方朱印与跨局收藏进度。';
      }
    } else if (ending || complete) {
      mount(sheet, story, true);
      if (complete) {
        subText = english ? `${translate(view.evaluation.title)} · ${view.seals.length}/6 seals` : `${view.evaluation.title}  ·  本卷 ${view.seals.length}/6 印`;
        titleText = view.ending === 'scroll' ? '徽衢合卷'
          : view.ending === 'artist' ? '刻版匠留稿' : '渡工留记';
        showBtn(again, true);
        smallText = english ? `Seals ${view.album.seals.length}/6 · Endings ${view.album.endings.length}/3` : `总谱累计 ${view.album.seals.length}/6 印 · 落款 ${view.album.endings.length}/3 种`;
      } else {
        titleText = '南孔夜读';
        subText = view.canMasterpiece ? '三色饾版与残卷皆备 · 可成三家合卷' : english ? `Seals ${view.seals.length}/6` : `已集风物印 ${view.seals.length}/6`;
        showBtn(boat, true);
        showBtn(artist, true);
        showBtn(masterpiece, Boolean(view.canMasterpiece));
        if (!view.canMasterpiece) {
          smallText = '若集辰砂印齐三色并校勘西案残卷，可解锁珍藏合卷';
        }
      }
      for (const [i, text] of lines.entries()) {
        const base = complete ? 444 : (view.canMasterpiece ? 404 : 419);
        text.y = base + (view.canMasterpiece && !complete ? 24 : 28) * i;
        put(text, view.lines[i] ?? '', 315);
      }
    }
    put(heading, titleText, 315);
    put(subtitle, subText, 324);
    put(footnote, smallText, 326);
  }

  function draw(view) {
    const showTitle = view.mode === 'title';
    const showPortrait = view.panel === 'portrait';
    const showHud = view.mode === 'game' && !view.panel;
    const showOverlay = Boolean(view.panel) && !showPortrait;
    const showMist = view.transition > 0.015;
    mount(game.ui, title, showTitle);
    titleFade.visible = !view.coverReady;
    mount(title, fresh.face, Boolean(view.leaf) && !view.pendingBegin);
    bookmark.visible = Boolean(view.leaf);
    put(bookmarkText, view.leaf ? translate('上回 · ') + translate(view.leaf) : '', 190);
    put(start.text, view.pendingBegin ? '正在铺开画卷…' : view.leaf ? '接着上回看' : '展 开 游 记', 130);
    mount(game.ui, storageNote, !view.storageReady && !view.panel);
    waves.visible = !view.muted;
    muted.visible = view.muted;
    put(soundLabel, view.muted ? '开声' : '静音', 48);
    if (!showTitle || !commands[selected][0].parent) { selected = 0; showFocus = false; }
    syncCommands();
    mount(game.ui, hud, showHud);
    mount(game.ui, overlay, showOverlay);
    mount(game.ui, portrait, showPortrait);
    if (portrait.visible) {
      put(lensLabel, view.closePortrait ? '全身' : '近看', 43);
      lensPlus.visible = !view.closePortrait;
    }
    if (hud.visible) {
      const section = view.district.includes('南孔') ? 2 : view.district.includes('徽州') ? 1 : 0;
      chapterMarks.forEach((mark, i) => { mark.visible = i === section; });
      put(district, english ? view.district : view.district.replaceAll(' ', ''), 142);
      put(sealProgress, view.resuming ? translate('上回 · ') + translate(view.leaf) : english ? `Seals ${view.seals.length}/6${view.vermilionPrinted ? ' · 3 colours' : view.hasVermilion ? ' · Red' : ''}` : `风物印 ${view.seals.length}/6${view.vermilionPrinted ? ' · 三色全' : (view.hasVermilion ? ' · 携辰砂' : '')}`, 148);
      const nearShore = section === 0 && (!view.observed || !view.steleRubbed) && !view.inked && view.z > 3;
      const nearStall = section === 1 && (!view.foodShared || !view.hasVermilion) && view.z > 1.3;
      put(hint, view.context === '观倒影' ? '左岸临水，收录一页信安倒影笺'
        : view.context === '拓古碑' ? '右岸古渡诗碑，可覆纸传拓乌金帖'
        : view.context === '落笔' ? '沿水面向上划一笔，补一座旧栈桥'
        : view.context === '套印' ? (view.hasVermilion ? '辰砂已备，可印三色饾版开路' : '印坊到了，先试两色套印开路')
        : view.context === '补印朱砂' ? '携辰砂再上印桌，补齐第三色点景版'
        : view.context === '访丹青铺' ? '东巷丹青铺，辨选辰砂细研朱泥'
        : view.context === '辨石坊纹' ? '仰观许国石坊，考辨八柱与雕纹'
        : view.context === '尝毛豆腐' ? '铁鏊正热，盯准琥珀金区煎虎皮豆腐'
        : view.context === '校勘残卷' ? '西案摊着洇湿末页，择签校勘三句'
        : section === 1 && view.printed && view.hasVermilion && !view.vermilionPrinted ? '已携辰砂 · 回印坊可补印朱砂版'
        : section === 1 && view.printed && view.z > -5 ? (!view.archStudied ? '左前石坊可辨纹 · 穿坊往南孔' : '彩墨路通 · 穿过石坊往南孔')
        : section === 2 && !view.manuscriptCollated ? '西案可校勘残卷 · 堂前收卷落款'
        : nearShore ? '左岸观影 · 右岸拓碑 · 中渡落笔'
        : nearStall ? '西巷毛豆腐 · 东巷寻辰砂 · 中路印坊' : view.hint, 230);
      for (const [name, mark] of impressions) {
        mark.visible = view.stampTime > 0 && name === view.sealName;
        if (!mark.visible) continue;
        mark.alpha = Math.min(1, view.stampTime * 4);
        const press = view.calm ? 0 : Math.max(0, (view.stampTime - 1.42) * 2);
        mark.scaleX = mark.scaleY = 1 + press * press * .4;
      }
      prompt.visible = !view.stampTime && view.context !== '去南孔';
      target.visible = Boolean(view.destination);
      if (target.visible) { target.x = view.destination.x; target.y = view.destination.y; }
      stick.visible = !view.moving && !view.stampTime && view.context !== '去南孔';
      zoom.visible = !view.resuming;
      context.visible = Boolean(view.context);
      contextText.size = english ? (translate(view.context).length > 5 ? 14 : 17) : view.context.length > 3 ? 14 : view.context.length > 2 ? 17 : 20;
      put(contextText, view.context, 63);
    }
    if (overlay.visible) drawPanel(view);
    else previewAngle = 0;
    mount(game.ui, mist, showMist);
    if (showMist) game.ui.addChild(mist);
    mist.alpha = view.transition;
  }
  // Play may submit a frame between setup and the first update.
  hideInteractiveControls();
  mount(game.ui, hud, false);
  mount(game.ui, overlay, false);
  mount(game.ui, portrait, false);
  mount(game.ui, mist, false);
  return { draw, arrangeTitle, titleInput, titleReady, get letteringReady() { return titlePainted || !alternate.visible; } };
}
