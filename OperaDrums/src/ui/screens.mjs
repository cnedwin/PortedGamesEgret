// 画面：标题（选戏、选难度）、怎么敲、压轴说明、设置、延迟校准、暂停、谢幕和跟练结束。每个画面都是引擎的数据
// 界面（game.show）：这里写它的部件和每个有名字的部件跟着什么状态走，横屏和竖屏各一套部件，名字相同。画面由引擎的
// 屏幕栈（createUiScreenStack）管：标题、演出和谢幕是页面，其余是一次只开一个的对话框；Esc 和手柄 B 关掉最前面的
// 对话框。界面上的每一个字都从 t(key) 来。
//
// The screens: the title (an act and a difficulty), how to strike, the encore, the settings, the delay, the pause, the
// curtain call and the end of the lesson. Each is one of the engine's views described as data (`game.show`): here are
// its parts, and what state each named part follows, one set of parts for a wide screen and one for a tall one, with the
// same names. The engine's screen stack (`createUiScreenStack`) holds them: the title, the performance and the curtain
// call are pages, the rest dialogs shown one at a time; Escape and the pad's B close the dialog in front. Every word
// comes from t(key).
import { createUiScreenStack } from '@egret/engine/ui';
import { songOf } from '../sim/chart.mjs';
import { BRASS, C, EDGE, SKIN, button, primary } from './skin.mjs';
import { breakAtDot, fitBroken, fitSize, fitWords, wrapLines, wrapped } from './wrap.mjs';

const ACT_IDS = ['qiba', 'tangma', 'jijifeng'];
const LEVELS = ['easy', 'normal', 'hard'];
const RANKS = ['fail', 'clear', 'fullCombo', 'perfect'];
/** A score longer than any a run makes, for measuring the widest line a best score can need. */
const WIDEST_SCORE = 888888;
/** The widths the views are laid out at, at the least: the wide design, and a phone held upright. */
const WIDE = 960, TALL = 540;
// Landscape phones can have just 325 CSS pixels for the full 680-unit page.
const THUMB = 94;
import { beatMarks } from '../sim/reprise.mjs';
function phoneType(part) {
  // Live labels are measured against the widest score and all three titles.
  // Use the same type size to lay them out and to draw the bound value.
  if (part.name?.startsWith('level-') || ['start', 'encore', 'about', 'bpm'].includes(part.name)) return part;
  if (part.type === 'button' || part.type === 'toggle') return { ...part, size: Math.max(22, part.size ?? 0) };
  if (part.type === 'text' && part.height >= 26 && !part.text.includes('\n')) return { ...part, size: Math.max(19, part.size ?? SKIN.size) };
  return part.children ? { ...part, children: part.children.map(phoneType) } : part;
}
const card = (more) => ({ type: 'panel', card: true, color: C.sheet, border: BRASS, ...more });
const text = (name, words, more = {}) => ({ type: 'text', ...(name === undefined ? {} : { name }), text: words, ...more });

/**
 * The screens of the game, over `game`. `words` is { t, language, songName, levelName }; `app` is the state the
 * screens read; `act` holds what their buttons do.
 */
export function createScreens(game, { words, app, act, semantics }) {
  const { t } = words;
  const stack = createUiScreenStack({ onError: (cause) => console.error('screens', cause) });
  const settings = () => app.save.data.settings;
  const bestLine = (songId, level) => {
    const kept = app.save.data.best[songId]?.[level];
    return kept ? t('bestOf', { rank: t(kept.rank), score: kept.score }) : t('bestNone');
  };
  // Words too wide for their part are made smaller before the engine sees them (wrap.mjs).
  let menuRefresh;
  let titlePaint;
  const view = (description, options) => {
    const page = game.show({
      skin: SKIN,
      ...description,
      root: fitWords(phoneType(description.root), WIDE, SKIN),
      ...(description.tablet ? { tablet: fitWords(description.tablet, WIDE, SKIN) } : {}),
      ...(description.portrait ? { portrait: fitWords(description.portrait, TALL, SKIN) } : {})
    }, options);
    // A single delayed present keeps static WebKit menus visible without a continuous loop.
    clearTimeout(menuRefresh);
    menuRefresh = setTimeout(() => game.invalidate(), 250);
    return page;
  };
  const modal = (context, description, options = {}) =>
    view({ modal: true, ...description }, { dismiss: () => context.close(), ...options });

  /** Moves the keyboard focus to the part named `name` of the screen in front, as a press of Tab would. */
  function focus(name) {
    const snapshot = semantics.publish();
    const node = snapshot.nodes.filter((n) => n.id.endsWith(':' + name) && !n.hidden && !n.inert && n.actions.includes('focus')).at(-1);
    if (node) semantics.perform(node.id, 'focus');
  }

  // ---- The title: the brand, the three acts, the difficulty and the way in. ----
  // The title column is 560 wide on a wide screen; upright, the page is 540 less 18 on each side.
  const PROGRAM = { wide: 560, tall: TALL - 36 };
  const actWidth = (shape) => (PROGRAM[shape] - 20) / 3;
  const actNameSize = (shape) => fitSize(ACT_IDS.map((id) => words.songName(id)), actWidth(shape) - 14, 21, { bold: true, min: 12 });
  // Upright, the three difficulties stand one above another, each the width of the page.
  const levelRoom = (shape) => (PROGRAM[shape] - 16) / 3 - 16;
  const bestLines = [t('bestNone'), ...RANKS.map((rank) => t('bestOf', { rank: t(rank), score: WIDEST_SCORE }))];
  const levelWords = (level, best, chosen) => `${chosen ? '✓ ' : ''}${words.levelName(level)} · ${best}`;
  const levelSize = (shape) => fitBroken(LEVELS.flatMap((level) => bestLines.map((best) => levelWords(level, best, true))), levelRoom(shape), shape === 'tall' ? 19 : 17, { bold: true, min: 11 });
  const startWords = (song, level) => t('startChart', { song: words.songName(song), level: words.levelName(level) });
  const startRoom = (shape) => PROGRAM[shape] - 150 - 12 - 16;
  const startSize = (shape) => fitBroken(ACT_IDS.flatMap((song) => LEVELS.map((level) => startWords(song, level))), startRoom(shape), 20, { bold: true, min: 12 });
  const encoreWidth = { wide: 280, tall: 210 };
  const encoreWords = (best) => (best ? `${t('encore')} · ${t('bestOf', { rank: t(best.rank), score: best.score })}` : t('encore'));
  const encoreSize = (shape) => fitBroken([t('encore'), ...RANKS.map((rank) => encoreWords({ rank, score: WIDEST_SCORE }))], encoreWidth[shape] - 16, 16, { bold: true, min: 11 });
  function actCard(id, height, nameSize) {
    return {
      type: 'panel', name: 'act-' + id, label: words.songName(id), width: 'fill', height, color: C.lacquer, border: EDGE,
      children: [
        // The picture says nothing the act's name does not; it stays out of the tree.
        { type: 'image', src: `assets/${id}.webp`, width: 'fill', height: 'fill' },
        { type: 'panel', anchor: 'bottom', width: 'fill', height: 40, color: 0x090e1a, alpha: 0.92, children: [
          text('act-name-' + id, words.songName(id), { anchor: 'center', width: 'fill', height: 40, size: nameSize, bold: true, align: 'center' })
        ] },
        { type: 'panel', name: 'chosen-' + id, label: t('chosen'), width: 'fill', height: 'fill', border: { color: C.bright, width: 3 }, children: [
          { type: 'panel', anchor: 'top-right', x: 6, y: 6, width: 66, height: 26, color: C.bright, alpha: 1, children: [
            text(undefined, t('chosen'), { anchor: 'center', width: 'fill', height: 26, size: 14, bold: true, align: 'center', color: C.gongText })
          ] }
        ] }
      ]
    };
  }
  const titleHead = (shape, h) => ({ type: 'panel', layout: 'row', gap: 10, height: Math.max(44, h), align: 'center', children: [
    text('songs', t('songs'), { width: 'fill', height: 32, size: 24, bold: true, color: C.gold }),
    button('encore', t('encore'), { width: encoreWidth[shape], height: h, size: encoreSize(shape), color: 0x263546, textColor: C.gold })
  ] });
  const titleActs = (shape, height) => ({ type: 'panel', layout: 'row', gap: 10, height, children: ACT_IDS.map((id) => actCard(id, height, actNameSize(shape))) });
  const notes = () => ACT_IDS.map((id) => (words.language() === 'zh' ? songOf(id).noteZh : songOf(id).noteEn));
  const titleAbout = (shape) => ({ type: 'panel', layout: 'row', gap: 8, height: 26, align: 'center', children: [
    text('about', '', { width: 'fill', height: 26, size: fitSize(notes(), PROGRAM[shape] - 158, 15, { min: 11 }), color: C.muted }),
    text('bpm', '', { width: 150, height: 26, size: 15, color: C.gold, align: 'right' })
  ] });
  const titleLevels = (shape, height) => ({ type: 'panel', name: 'levels', label: t('chooseLevel'), gap: 8,
    layout: 'row', height,
    children: LEVELS.map((level) => button('level-' + level, words.levelName(level), { width: 'fill', height, size: levelSize(shape), color: C.well })) });
  // The way in names the act and the difficulty; where that is too long for one line it takes two.
  const titleLaunch = (shape, h) => ({ type: 'panel', layout: 'row', gap: 12, height: h, align: 'center', children: [
    button('practice', t('practice'), { width: 150, height: Math.max(48, h), textColor: C.gold }),
    primary('start', t('play'), { width: 'fill', height: h, size: startSize(shape) })
  ] });
  /** The name of the game as large as it goes, on up to `lines` lines of `width`. */
  function brand(width, size, lines, more) {
    const fitted = fitSize([t('title')], width, size, { bold: true, lines, min: 32 });
    const broken = wrapLines(t('title'), width, fitted, { bold: true });
    return text('brand', broken.join('\n'), { width, height: Math.ceil(broken.length * fitted * 1.12), size: fitted, bold: true, color: 0xffe6b8, ...more });
  }
  const noticeLines = (width) => (app.notice ? wrapLines(t(app.notice), width, 14).join('\n') : '');

  function openTitle(context) {
    const mark = (width) => words.language() === 'zh'
      ? { type: 'image', name: 'brand', src: 'assets/brush-title.webp', width, height: Math.round(width / 3) }
      : brand(width, width > 280 ? 65 : 50, 2);
    const tools = (height) => ({ type: 'panel', layout: 'row', gap: 10, width: 250, height, children: [
      button('guide', t('howTitle'), { width: 132, height, size: 18 }),
      button('options', t('settings'), { width: 108, height, size: 18 })
    ] });
    const programme = (shape, tall) => [
      titleHead(shape, tall ? 70 : 52), titleActs(shape, tall ? 236 : 266), titleAbout(shape),
      titleLevels(shape, tall ? 70 : 60), titleLaunch(shape, tall ? 76 : 64)
    ];
    const landscape = (phone) => ({
      type: 'panel', width: 'fill', height: 'fill', children: [
        { type: 'panel', anchor: 'bottom-left', x: 36, y: 24, width: 316, height: 280, layout: 'column', gap: 10, justify: 'end', align: 'start', children: [
          mark(310),
          text('tagline', t('tagline'), { width: 312, height: 30, size: 22, color: C.paper, bold: true }),
          tools(phone ? THUMB : 52)
        ] },
        text('notice', '', { anchor: 'top-left', x: 28, y: 20, width: 322, height: 72, size: 16, color: C.cream }),
        { type: 'panel', anchor: 'right', x: 22, width: 584, height: phone ? 628 : 560, color: C.night, alpha: .85, border: BRASS,
          padding: 12, layout: 'column', gap: 14, justify: 'center', children: phone
            ? [titleHead('wide', THUMB), titleActs('wide', 234), titleAbout('wide'), titleLevels('wide', THUMB), titleLaunch('wide', THUMB)]
            : programme('wide', false) }
      ]
    });
    const portrait = {
      type: 'panel', width: 'fill', height: 'fill', children: [
        { type: 'panel', anchor: 'top-right', x: 16, y: 42, width: 256, height: 280, layout: 'column', gap: 10, justify: 'center', children: [
          mark(250),
          text('tagline', t('tagline'), { height: 30, size: 18, color: C.paper, bold: true }),
          tools(70)
        ] },
        { type: 'panel', anchor: 'bottom', y: 18, width: 528, height: 572, padding: 12, layout: 'column', gap: 14, justify: 'center',
          color: C.night, alpha: .95, border: BRASS, children: programme('tall', true) },
        text('notice', '', { anchor: 'bottom', y: 595, width: 500, height: 46, size: 16, bold: true, align: 'center', color: C.cream })
      ]
    };
    const chosen = (id) => app.chosenAct.id === id;
    const shape = () => (app.portrait() ? 'tall' : 'wide');
    const bind = {
      guide: { tap: () => act.openGuide() },
      options: { tap: () => act.openOptions('title') },
      notice: { text: () => noticeLines(app.portrait() ? 500 : 300) },
      encore: { text: () => breakAtDot(encoreWords(app.save.data.best.encore?.normal), encoreWidth[shape()] - 16, encoreSize(shape()), { bold: true }), tap: () => act.openEncore() },
      about: { text: () => (words.language() === 'zh' ? app.chosenAct.noteZh : app.chosenAct.noteEn) },
      bpm: { text: () => t('bpm', { n: app.chosenAct.bpm }) },
      practice: { tap: () => act.startLesson() },
      start: { text: () => breakAtDot(startWords(app.chosenAct.id, app.chosenLevel), startRoom(shape()), startSize(shape()), { bold: true }), tap: () => act.startChosen() }
    };
    for (const id of ACT_IDS) {
      bind['act-' + id] = { tap: () => act.chooseAct(id), color: () => (chosen(id) ? C.chosen : C.lacquer) };
      bind['act-name-' + id] = { color: () => (chosen(id) ? C.bright : C.paper) };
      bind['chosen-' + id] = { visible: () => chosen(id) };
    }
    for (const level of LEVELS)
      bind['level-' + level] = {
        text: () => breakAtDot(levelWords(level, bestLine(app.chosenAct.id, level), app.chosenLevel === level), levelRoom(shape()), levelSize(shape()), { bold: true }),
        color: () => (app.chosenLevel === level ? C.chosen : C.well),
        tap: () => act.chooseLevel(level)
      };
    const page = view({ label: t('title'), root: landscape(true), tablet: landscape(false), portrait }, { bind, gamepad: true });
    titlePaint = Promise.allSettled([...Object.keys(bind), 'brand', 'tagline', 'songs'].map(name => page.textReady(name)));
    return page;
  }

  // ---- How to strike, and the encore: words and two buttons. ----
  function openGuide(context) {
    // Upright on a phone the page is drawn at about three quarters of its units, so the words are a little larger there.
    const describe = (width, h, size) => card({ anchor: 'center', width: width + 48, padding: 24, layout: 'column', gap: 10, height: 'fill', children: [
      text('heading', t('howTitle'), { height: 44, size: 32, bold: true }),
      wrapped('how1', '1. ' + t('how1'), width, { size }),
      wrapped('how2', '2. ' + t('how2'), width, { size }),
      wrapped('how3', '3. ' + t('how3'), width, { size }),
      wrapped('keys', t('keysLine'), width, { size: size - 2, color: C.muted }),
      { type: 'panel', layout: 'row', gap: 10, height: h, children: [
        button('sample-drum', '□ ' + t('sampleDrum'), { width: 'fill', height: h, size: 16 }),
        button('sample-gong', '◇ ' + t('sampleGong'), { width: 'fill', height: h, size: 16 })
      ] },
      { type: 'panel', layout: 'row', gap: 10, height: Math.max(50, h), children: [
        primary('lesson', t('practice'), { width: 'fill', height: Math.max(50, h) }),
        button('close', t('close'), { width: 110, height: Math.max(50, h) })
      ] }
    ] });
    const sized = (part) => ({ ...part, height: part.children.reduce((sum, child) => sum + child.height, 0) + (part.children.length - 1) * part.gap + part.padding * 2 });
    return modal(context, { label: t('howTitle'), root: sized(describe(790, THUMB, 20)), tablet: sized(describe(520, 44, 16)), portrait: sized(describe(452, 70, 18)) }, { bind: {
      'sample-drum': { tap: () => act.sample('drum') },
      'sample-gong': { tap: () => act.sample('tai') },
      lesson: { tap: () => act.startLesson() },
      close: { tap: () => context.close() }
    } });
  }

  function openEncore(context) {
    const describe = (width, h, size) => {
      const brief = wrapped('brief', t('encoreBrief'), width, { size });
      return card({ anchor: 'center', width: width + 48, height: 44 + brief.height + h + 20 + 48, padding: 24, layout: 'column', gap: 10, children: [
        text('heading', t('encore'), { height: 44, size: 32, bold: true }),
        brief,
        { type: 'panel', layout: 'row', gap: 10, height: h, children: [
          primary('encore-start', t('play'), { width: 'fill', height: h }),
          button('close', t('close'), { width: 110, height: h })
        ] }
      ] });
    };
    return modal(context, { label: t('encore'), root: describe(720, THUMB, 20), tablet: describe(480, 50, 17), portrait: describe(452, 70, 19) }, { bind: {
      'encore-start': { tap: () => act.startEncore() },
      close: { tap: () => context.close() }
    } });
  }

  // ---- The settings: switches, steppers, the language and the delay. ----
  function stepper(key, label, h) {
    return { type: 'panel', name: 'step-' + key, label, layout: 'row', gap: 8, height: h + 2, align: 'center', children: [
      text('step-label-' + key, label, { width: 'fill', height: 30, size: 17 }),
      button(key + '-down', '−', { width: Math.max(48, h), height: h, size: 22 }),
      text(key + '-value', '', { width: 104, height: 30, size: 17, align: 'center', color: C.gold }),
      button(key + '-up', '+', { width: Math.max(48, h), height: h, size: 22 })
    ] };
  }
  function openOptions(context) {
    const fromTitle = context.params?.from !== 'pause';
    const describe = (width, h, split = false) => {
      const rows = [
        text('heading', t('settings'), { height: 44, size: 32, bold: true }),
        { type: 'toggle', name: 'sound', text: t('sound'), height: h },
        { type: 'toggle', name: 'motion', text: t('reducedMotion'), height: h },
        { type: 'panel', name: 'language-row', label: t('languageLabel'), layout: 'row', gap: 8, height: h + 2, align: 'center', children: [
          text('language-label', t('languageLabel'), { width: 'fill', height: 30, size: 17 }),
          button('language', t('language'), { width: 120, height: h, size: 16 })
        ] },
        stepper('music', t('musicVolume'), h),
        stepper('speed', t('speed'), h),
        stepper('offset', t('offset'), h),
        ...(fromTitle ? [button('calibrate', t('calibrate'), { height: h, size: 16 })] : []),
        primary('close', t('close'), { height: Math.max(50, h) })
      ];
      if (split) {
        // Keep the three steppers in one column and the toggles in the other.
        const columns = [rows.splice(1, 3), rows.splice(1, 3)];
        rows.splice(1, 0, { type: 'panel', layout: 'row', gap: 14, height: (h + 2) * 3 + 16,
          children: columns.map(children => ({ type: 'panel', layout: 'column', width: 'fill', height: 'fill', gap: 8, children })) });
      }
      return card({ anchor: 'center', width: width + 48, padding: 24, layout: 'column', gap: 8,
        height: rows.reduce((sum, row) => sum + row.height, 0) + (rows.length - 1) * 8 + 48, children: rows });
    };
    const s = settings;
    const bind = {
      sound: { checked: () => s().sound, tap: () => act.toggle('sound') },
      motion: { checked: () => s().reducedMotion, tap: () => act.toggle('reducedMotion') },
      language: { tap: () => act.switchLanguage() },
      'music-value': { text: () => Math.round(s().music * 100) + '%' },
      'music-down': { disabled: () => s().music <= 0, tap: () => act.step('music', -1) },
      'music-up': { disabled: () => s().music >= 1, tap: () => act.step('music', 1) },
      'speed-value': { text: () => '×' + s().speed },
      'speed-down': { disabled: () => act.speedAt(-1), tap: () => act.step('speed', -1) },
      'speed-up': { disabled: () => act.speedAt(1), tap: () => act.step('speed', 1) },
      'offset-value': { text: () => t('offsetValue', { n: s().offset }) },
      'offset-down': { disabled: () => s().offset <= -300, tap: () => act.step('offset', -1) },
      'offset-up': { disabled: () => s().offset >= 300, tap: () => act.step('offset', 1) },
      close: { tap: () => context.close() }
    };
    if (fromTitle) bind.calibrate = { tap: () => act.openCalibration() };
    return modal(context, { label: t('settings'), root: describe(896, THUMB, true), tablet: describe(440, 44), portrait: describe(444, 70) }, { bind });
  }

  // ---- The delay: strokes with the clapper's clicks. ----
  function openCalibration(context) {
    const describe = (width, h, size) => {
      const how = wrapped('how', t('calHow', { n: 8 }), width, { size });
      const rows = [
        text('heading', t('calTitle'), { height: 44, size: 32, bold: true }),
        how,
        text('count', '', { height: 52, size: 16, color: C.gold }),
        { type: 'panel', name: 'tap', role: 'button', label: t('calTap'), height: Math.max(84, h), color: C.drum, alpha: 1, border: BRASS, children: [
          text('tap-word', t('calTap'), { anchor: 'center', width: 'fill', height: 40, size: 22, bold: true, align: 'center', color: C.cream })
        ] },
        ...(settings().sound ? [] : [wrapped('needs-sound', t('calNeedsSound'), width, { size: size - 1, color: C.rose })]),
        { type: 'panel', layout: 'row', gap: 10, height: h, children: [
          primary('cal-start', t(settings().sound ? 'calStart' : 'enableSound'), { width: 'fill', height: h }),
          button('close', t('close'), { width: 110, height: h })
        ] }
      ];
      return card({ anchor: 'center', width: width + 48, padding: 24, layout: 'column', gap: 10,
        height: rows.reduce((sum, row) => sum + row.height, 0) + (rows.length - 1) * 10 + 48, children: rows });
    };
    return modal(context, { label: t('calTitle'), root: describe(700, THUMB, 20), tablet: describe(440, 50, 16), portrait: describe(444, 70, 18) }, { bind: {
      // The engine omits empty optional text from semantic publication.
      count: { text: () => app.cal.message },
      // The pad stands there from the start, dim until the clapper plays, so the dialog does not change its shape.
      tap: { color: () => (!app.cal.running ? 0x3a2a22 : app.cal.beat ? C.drumLit : C.drum), tap: (_state, activation) => act.calKey(activation) },
      'cal-start': { visible: () => !app.cal.running, tap: () => act.calStart() },
      close: { tap: () => context.close() }
    }, built: (made) => act.calBuilt(made) });
  }

  // ---- The pause. ----
  function openPause(context) {
    // Wide, the three ways out share a row; upright, each takes the width, where a thumb finds it.
    const describe = (width, h, stacked) => {
      const ways = [
        primary('resume', t('resume'), { width: 'fill', height: h }),
        button('restart', t('restart'), { width: 'fill', height: h }),
        button('quit', t('quit'), { width: 'fill', height: h })
      ];
      const rows = [
        text('heading', t('paused'), { height: 44, size: 32, bold: true }),
        ...(stacked ? ways : [{ type: 'panel', layout: 'row', gap: 10, height: h, children: ways }]),
        button('pause-settings', t('settings'), { height: h, textColor: C.gold })
      ];
      return card({ anchor: 'center', width: width + 48, padding: 24, layout: 'column', gap: 10,
        height: rows.reduce((sum, row) => sum + row.height, 0) + (rows.length - 1) * 10 + 48, children: rows });
    };
    return modal(context, { label: t('paused'), root: describe(680, THUMB, false), tablet: describe(480, 52, false), portrait: describe(452, 70, true) }, {
      dismiss: () => act.resume(),
      resume: () => act.resume(),
      bind: {
        resume: { tap: () => act.resume() },
        restart: { tap: () => act.restart() },
        quit: { tap: () => act.quit() },
        'pause-settings': { tap: () => act.openOptions('pause') }
      }
    });
  }

  // ---- The curtain call, and the end of the lesson. ----
  function openEnd() {
    const r = app.result;
    const drill = r.mode === 'reprise', slow=r.passage?.rate===.8;
    const portraitId = app.song.id === 'encore' ? 'jijifeng' : app.song.id;
    const nextEncore = r.cleared && r.mode === 'song' && app.song.id === 'qiba' && app.difficulty === 'easy';
    const stat = (key, value, small) => ({ type: 'panel', name: 'stat-' + key, label: t(key) + ' ' + value, card: true, color: C.cell, layout: 'column', padding: 6, height: 'fill', width: 'fill', children: [
      text('stat-value-' + key, String(value), { height: 'fill', size: 21, bold: true, align: 'center' }),
      text('stat-name-' + key, t(key), { height: small + 8, size: small, align: 'center', color: C.muted })
    ] });
    // `small` is the size of the least words: larger upright, where the page is drawn smaller.
    const describe = (width, leadHeight, h, small) => {
      const notes = [
        ...(drill ? [wrapped('reprise-report', t(slow?'slowReport':'repriseCompare', r.passage), width, { size: small + 1, color: C.gold })] : []),
        ...(r.kept ? [] : [wrapped('save-notice', t('saveRefused'), width, { size: small, color: C.cream })]),
        ...(nextEncore ? [wrapped('encore-hint', t('encoreNextHint'), width, { size: small + 1, color: C.gold })] : [])
      ];
      const rows = [
        { type: 'panel', layout: 'row', gap: 12, height: 44, align: 'center', children: [
          text('heading', t(drill ? 'reprise' : 'curtainCall'), { width: 'fill', height: 44, size: 32, bold: true }),
          text('subtitle', r.mode === 'encore' ? words.songName('encore') : t('resultTitle', { song: words.songName(app.song.id), level: words.levelName(app.difficulty) }),
            { width: 300, height: 26, size: 15, align: 'right', color: C.gold })
        ] },
        { type: 'panel', layout: 'row', gap: 18, height: leadHeight, align: 'center', children: [
          { type: 'image', src: `assets/${portraitId}.webp`, width: Math.round(leadHeight * 0.75), height: leadHeight, border: EDGE },
          { type: 'panel', layout: 'column', gap: 4, width: 'fill', height: leadHeight, justify: 'center', children: [
            text('rank', t(slow?'slowDone':r.rank), { height: 64, size: slow?31:52, bold: true, color: !slow && r.rank === 'fail' ? C.rose : C.bright }),
            text('end-score', slow?t('repriseBeats',r.passage):t('score', { n: r.score }), { height: 34, size: 24 }),
            ...(r.best ? [text('new-best', t('newBest'), { height: 24, size: 16, color: C.gold })] : []),
            ...(app.encore ? [text('encore-bonus', t('encoreBonus', { n: app.encore.rallies, score: app.encore.bonus }), { height: 24, size: 15, color: C.gold })] : [])
          ] }
        ] },
        { type: 'panel', layout: 'column', gap: 6, height: 2 * 66 + 6, children: [
          { type: 'panel', layout: 'row', gap: 6, height: 66, children: ['great', 'ok', 'miss'].map(key =>
            stat(key, drill && !slow ? `${r.passage.original[key]} → ${r.counts[key]}` : r.counts[key], small)) },
          drill ? {type:'panel',layout:'row',gap:3,height:66,children:beatMarks(r.passage.chart).map((marks,i)=>({
            type:'panel',width:'fill',height:'fill',color:C.cell,layout:'column',children:[
              text('beat-'+i,String(r.passage.from+i),{height:23,size:14,align:'center',color:C.muted}),
              text('marks-'+i,marks,{height:36,size:Math.min(21,Math.floor((width/8-8)/marks.length)),align:'center',color:C.gold})
            ]}))} :
          { type: 'panel', layout: 'row', gap: 6, height: 66, children: [stat('maxCombo', r.maxCombo, small), stat('rollCount', r.rolls, small), stat('doubleCount', r.doubles, small)] }
        ] },
        ...notes,
        ...(r.passage && !drill ? [{type:'panel',layout:'row',height:h,gap:10,children:[
          button('drill',t('repriseAction',r.passage),{width:'fill',height:h,size:19,color:0x13423e,textColor:C.paper}),
          button('slow',t('slowAction'),{width:'fill',height:h,size:19,color:0x5f3019,textColor:C.paper})
        ]}] : []),
        { type: 'panel', layout: 'row', gap: 10, height: h, children: [
          ...(drill ? [button('full-song', t('repriseWhole'), { width: 'fill', height: h })] : []),
          ...(nextEncore ? [primary('encore-next', t('encoreNext'), { width: 'fill', height: h })] : []),
          (nextEncore ? button : primary)('again', t(slow?'restoreTempo':'again'), { width: 'fill', height: h }),
          button('quit', t('quit'), { width: nextEncore || drill ? 'fill' : 190, height: h })
        ] }
      ];
      return card({ anchor: 'center', width: width + 48, padding: 22, layout: 'column', gap: 12,
        height: rows.reduce((sum, row) => sum + row.height, 0) + (rows.length - 1) * 12 + 44, children: rows });
    };
    const bind = {
      again: { tap: () => slow?act.drill(false):act.again() },
      quit: { tap: () => act.quit() }
    };
    if (drill) bind['full-song'] = { tap: () => act.fullSong() };
    else if (r.passage) { bind.drill = { tap: () => act.drill(false) }; bind.slow={tap:()=>act.drill(true)}; }
    if (nextEncore) bind['encore-next'] = { tap: () => act.startEncore() };
    return view({ label: t('curtainCall'), root: describe(780, 160, THUMB, 18), tablet: describe(620, 156, 50, 14), portrait: describe(452, 150, 70, 16) }, { bind, gamepad: true });
  }

  function openLessonEnd() {
    const done = new Set(app.result.skills);
    const skill = (id, title, h) => ({ type: 'panel', name: 'skill-' + id, label: title, card: true, color: C.well, border: EDGE, layout: 'row', padding: 8, gap: 6, align: 'center', width: 'fill', height: 'fill', children: [
      text('skill-name-' + id, title, { width: 'fill', height: 30, size: 17 }),
      done.has(id)
        ? text('skill-done-' + id, t('practicePassed'), { width: 80, height: 30, size: 16, bold: true, color: C.gold, align: 'right' })
        : button('retry-' + id, t('practiceAgain'), { width: 150, height: h, size: 15, textColor: C.gold })
    ] });
    const describe = (width, columns, h) => {
      const skills = [['drum', 'Drum'], ['gong', 'Gong'], ['double', 'Double'], ['roll', 'Roll']].map(([id, key]) => skill(id, t('practiceSkill' + key), h));
      const cell = h + 16;
      const grid = columns === 2
        ? [{ type: 'panel', layout: 'row', gap: 8, height: cell, children: skills.slice(0, 2) }, { type: 'panel', layout: 'row', gap: 8, height: cell, children: skills.slice(2) }]
        : skills.map((part) => ({ type: 'panel', layout: 'row', height: cell, children: [part] }));
      const rows = [
        { type: 'panel', layout: 'row', gap: 12, height: 44, align: 'center', children: [
          text('heading', t('practiceDone'), { width: 'fill', height: 44, size: 32, bold: true }),
          text('learned', t('practiceLearned', { n: done.size }), { width: 200, height: 26, size: 15, align: 'right', color: C.gold })
        ] },
        { type: 'panel', layout: 'column', gap: 8, height: grid.length * cell + (grid.length - 1) * 8, children: grid },
        { type: 'panel', layout: 'row', gap: 10, height: Math.max(52, h), children: [
          primary('play-song', t('play'), { width: 'fill', height: Math.max(52, h) }),
          button('again', t('practiceRetry'), { width: 'fill', height: Math.max(52, h) }),
          button('quit', t('quit'), { width: 'fill', height: Math.max(52, h) })
        ] }
      ];
      return card({ anchor: 'center', width: width + 48, padding: 22, layout: 'column', gap: 14,
        height: rows.reduce((sum, row) => sum + row.height, 0) + (rows.length - 1) * 14 + 44, children: rows });
    };
    const bind = {
      'play-song': { tap: () => act.startChosen() },
      again: { tap: () => act.startLesson() },
      quit: { tap: () => act.quit('practice') }
    };
    for (const id of ['drum', 'gong', 'double', 'roll']) if (!done.has(id)) bind['retry-' + id] = { tap: () => act.retryStep(id) };
    return view({ label: t('practiceDone'), root: describe(840, 2, THUMB), tablet: describe(560, 2, 44), portrait: describe(452, 1, 70) }, { bind, gamepad: true });
  }

  const SCREENS = {
    title: { id: 'title', layer: 'page', back: 'none', open: openTitle },
    guide: { id: 'guide', layer: 'modal', open: openGuide },
    encore: { id: 'encore', layer: 'modal', open: openEncore },
    options: { id: 'options', layer: 'modal', open: openOptions },
    calibration: { id: 'calibration', layer: 'modal', open: openCalibration },
    pause: { id: 'pause', layer: 'modal', back: 'none', open: openPause },
    end: { id: 'end', layer: 'page', back: 'none', open: (context) => (app.result.mode === 'lesson' ? openLessonEnd(context) : openEnd(context)) }
  };
  return { stack, SCREENS, focus, titleReady: () => titlePaint };
}
