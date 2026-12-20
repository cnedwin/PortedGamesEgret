import { professionPortrait } from './rpg-ui.mjs';
import { PROFESSIONS } from './sim/arsenal.mjs';

const GOLD = 0xe5bd78, PAPER = 0xffe4ae, MUTED = 0xdfd1ad;
const JADE = 0x34473b, ACTIVE = 0x67512f, PRIMARY = 0x99703b;
const border = { color: 0xa38755, width: 1 };
const skin = {
  panel: 0x192724, panelAlpha: 0.94, text: PAPER, button: JADE, buttonText: PAPER,
  accent: GOLD, disabled: 0x343c35, track: 0x36483b, radius: 5, size: 15, dim: 0.44
};
const roles = { guard: '持盾近战', ritualist: '远程群攻', ranger: '远程追击' };
const slotNames = ['一', '二', '三'];
const description = '西岐城外，风起四关。持兵、执符或张弓，踏上封神之途。';
const selectedProfession = model => PROFESSIONS[model.profession] ?? PROFESSIONS.guard;

export function createFrontUi(game, actions, paragraphCache) {
  let model, view, key;

  function build(mode, unit, safeWidth, safeHeight, density) {
    const binds = {};
    const portrait = safeWidth < 610;
    const compact = safeHeight < 390;
    const metrics = (x, y, width, height) => ({ x: x * unit, y: y * unit, width: width * unit, height: height * unit });
    const text = (name, words, x, y, width, height, { size = 15, lines, ...style } = {}) => {
      if (typeof words === 'function') binds[name] = { text: words };
      return {
        type: 'text', name, text: typeof words === 'function' ? '' : words,
        ...metrics(x, y, width, height), size: size * unit, color: PAPER, ...style,
        ...(lines === undefined ? {} : { paragraph: {
          fontFamilies: ['sans-serif'], locale: 'zh-CN', maxLines: lines, density,
          lineHeight: Math.ceil(size * 1.3 * unit)
        } })
      };
    };
    const fire = callback => state => {
      actions.onAction?.();
      callback(state);
    };
    const button = (name, words, callback, x, y, width, height, { fill, label, visible, disabled } = {}) => {
      binds[name] = {
        tap: fire(callback),
        ...(typeof words === 'function' ? { text: words } : {}),
        ...(fill ? { color: fill } : {}),
        ...(label ? { label } : {}),
        ...(visible ? { visible } : {}),
        ...(disabled ? { disabled } : {})
      };
      return {
        type: 'button', name, text: typeof words === 'function' ? '' : words, fontWeight: 700,
        ...metrics(x, y, width, height), size: 16 * unit, color: JADE, border
      };
    };
    const panel = (width, height, children, extra = {}) => ({
      type: 'panel', anchor: 'center', width: width * unit, height: height * unit,
      layout: 'free', card: true, color: skin.panel, border, children, ...extra
    });
    const heading = (words, x, y, width, height, size) => text(
      'front-heading', words, x, y, width, height, { size, bold: true, fontFamily: 'serif' }
    );
    const slot = state => state.slot ?? 1;
    const failed = state => Boolean(state.progress?.error);
    const loading = state => !state.ready && !failed(state);
    const saved = state => state.recordStatus === 'ok';
    const modalActions = { dismiss: fire(() => actions.cancel()) };

    if (mode === 'title') {
      const width = Math.min(portrait ? 470 : 520, safeWidth - 24);
      const height = compact ? 273 : 360;
      const padding = portrait ? 16 : 24;
      const content = width - 2 * padding;
      const buttonWidth = (content - 10) / 2;
      const slotWidth = (content - 16) / 3;
      const slotY = compact ? 124 : 166;
      const statusY = slotY + (compact ? 48 : 54);
      const actionY = compact ? 205 : 274;
      const actionHeight = compact ? 46 : 52;
      const status = text('title-status', state => typeof state.progress?.error === 'string'
        ? state.progress.error : state.recordDescription || '', padding, statusY, content, compact ? 31 : 44,
      { size: 13, lines: 2, color: MUTED });
      const progressText = text('boot-stage', state => state.progress?.text || '正在载入游戏…',
        padding, actionY, content, 22, { size: 14, color: GOLD });
      binds['boot-stage'].visible = loading;
      binds['boot-progress'] = {
        value: state => Math.max(0, Math.min(1, state.progress?.ratio || 0)),
        visible: loading,
        label: () => '游戏加载进度'
      };
      return {
        label: '封神·西岐战纪', uiScale: false, root: panel(width, height, [
          text('title-chapter', '封神演义', padding, compact ? 11 : 20, content, 20, { size: 13, color: GOLD }),
          heading('封神 · 西岐战纪', padding, compact ? 32 : 46, content, compact ? 41 : 60, portrait ? 32 : compact ? 37 : 44),
          text('title-description', description, padding, compact ? 73 : 108, content, 37,
            { size: 14, lines: 2, color: MUTED }),
          text('slot-heading', '选择存档位', padding, slotY - 22, content, 18, { size: 13, color: GOLD }),
          ...slotNames.map((name, index) => {
            const number = index + 1;
            return button('slot-' + number, '存档' + name, () => actions.selectSlot(number),
              padding + index * (slotWidth + 8), slotY, slotWidth, compact ? 45 : 48, {
                fill: state => state.slot === number ? ACTIVE : JADE,
                label: state => '存档' + name + (slot(state) === number ? '，已选择' : '')
              });
          }),
          status,
          button('new-game', state => saved(state) ? '另起战纪' : '初入西岐', () => actions.newGame(),
            padding, actionY, buttonWidth, actionHeight, {
              fill: () => PRIMARY, visible: state => !failed(state) && state.ready, disabled: state => !state.ready
            }),
          button('continue-game', '继续战纪', () => actions.continueGame(),
            padding + buttonWidth + 10, actionY, buttonWidth, actionHeight, {
              visible: state => state.ready && saved(state), disabled: state => !state.ready
            }),
          progressText,
          { type: 'bar', name: 'boot-progress', value: 0, color: GOLD, ...metrics(padding, actionY + 24, content, 10) },
          button('boot-retry', '重试加载', () => actions.retry(), padding, actionY, buttonWidth, actionHeight,
            { fill: () => PRIMARY, visible: failed })
        ], portrait ? {} : { anchor: 'left', x: Math.min(48, (safeWidth - width) / 9) * unit }),
        binds, options: { gamepad: true }
      };
    }

    if (mode === 'overwrite') {
      const width = Math.min(424, safeWidth - 24);
      const content = width - 40, buttonWidth = (content - 10) / 2;
      return {
        label: '覆盖此存档？', modal: true, uiScale: false, root: panel(width, 190, [
          heading('覆盖此存档？', 20, 16, content, 38, 28),
          text('overwrite-description', '选择另一个存档位可保留原来的战纪。', 20, 64, content, 45,
            { size: 15, lines: 2, color: MUTED }),
          button('new-cancel', '返回', () => actions.cancel(), 20, 121, buttonWidth, 48, { fill: () => PRIMARY }),
          button('new-overwrite', '重新出发', () => actions.overwrite(), 30 + buttonWidth, 121, buttonWidth, 48)
        ]), binds, options: { ...modalActions, initialFocus: 'new-cancel' }
      };
    }

    const width = Math.min(portrait ? 465 : 870, safeWidth - 24);
    const padding = portrait ? 14 : 18, content = width - 2 * padding, gap = 8;
    const cardWidth = portrait ? content : (content - gap * 2) / 3;
    const cardY = compact ? 45 : 58;
    const cardHeight = portrait
      ? Math.max(74, Math.min(110, Math.floor((safeHeight - cardY - 100) / 3)))
      : Math.max(94, Math.min(170, safeHeight - cardY - 92));
    const actionY = cardY + (portrait ? 3 * cardHeight + 2 * gap : cardHeight) + 13;
    const actionWidth = (content - 10) / 2;
    const cards = Object.values(PROFESSIONS).map((role, index) => {
      const name = 'profession-' + role.id;
      const imageWidth = portrait ? 65 : Math.min(88, Math.floor(cardWidth * .31));
      const artHeight = Math.min(cardHeight - 16, portrait ? 94 : 137);
      const bodyX = imageWidth + 16, bodyWidth = cardWidth - bodyX - 8;
      const descriptionHeight = cardHeight - 54;
      binds[name] = {
        tap: fire(() => actions.choose(role.id)),
        label: state => role.name + '，' + roles[role.id] + (state.profession === role.id ? '，已选择' : ''),
        color: state => state.profession === role.id ? ACTIVE : JADE
      };
      return {
        type: 'panel', role: 'button', name, layout: 'free', card: true, color: JADE, border,
        ...metrics(padding + (portrait ? 0 : index * (cardWidth + gap)),
          cardY + (portrait ? index * (cardHeight + gap) : 0), cardWidth, cardHeight),
        children: [
          { type: 'image', src: professionPortrait(role.id), ...metrics(7, (cardHeight - artHeight) / 2, imageWidth, artHeight) },
          text(name + '-title', role.name + ' · ' + roles[role.id], bodyX, 6, bodyWidth, 22, { size: 15, bold: true }),
          text(name + '-description', role.description, bodyX, 28, bodyWidth, descriptionHeight,
            { size: 12, color: MUTED, lines: Math.max(1, Math.floor(descriptionHeight / 15.6)) }),
          text(name + '-skills', role.active.name + ' · ' + role.rage.name,
            bodyX, cardHeight - 22, bodyWidth, 19, { size: 12, color: GOLD })
        ]
      };
    });
    return {
      label: '择一道入西岐', modal: true, uiScale: false, root: panel(width, actionY + 61, [
        heading('择一道入西岐', padding, 8, content, compact ? 29 : 37, compact ? 23 : 28),
        ...cards,
        button('profession-cancel', '返回', () => actions.cancel(), padding, actionY, actionWidth, 46),
        button('profession-confirm', state => '以' + selectedProfession(state).name + '启程',
          state => actions.startProfession(selectedProfession(state).id),
          padding + actionWidth + 10, actionY, actionWidth, 46, {
            fill: () => PRIMARY,
            label: state => '以' + selectedProfession(state).name + '启程 · ' + selectedProfession(state).weaponType
          })
      ]), binds, options: { ...modalActions, initialFocus: 'profession-' + selectedProfession(model).id }
    };
  }

  function render(next) {
    const newlyReady = next.ready && !model?.ready;
    const sameMode = next.mode === model?.mode;
    model = next;
    const { screen, safe, canvas } = game;
    const rect = canvas.getBoundingClientRect();
    const unit = Math.max(screen.width / rect.width, screen.height / rect.height);
    if (!Number.isFinite(unit) || unit <= 0) return;
    const width = Math.floor(safe.width / unit), height = Math.floor(safe.height / unit);
    const nextKey = [next.mode, unit, width, height].join(':');
    if (view && key === nextKey) {
      view.refresh();
      if (newlyReady && next.mode === 'title') view.focus('new-game');
      return;
    }
    const priorFocus = sameMode ? view?.focused : undefined;
    view?.close();
    const density = Math.max(1, Math.min(2.5, globalThis.devicePixelRatio / unit || 1));
    const { binds, options, ...page } = build(next.mode, unit, width, height, density);
    view = game.show({ ...page, skin }, { ...options, state: () => model, bind: binds, paragraphCache });
    key = nextKey;
    canvas.focus({ preventScroll: true });
    if (priorFocus && view.focus(priorFocus)) return;
    if (next.mode === 'title') view.focus(next.progress?.error ? 'boot-retry' : 'new-game');
  }

  function close() {
    view?.close();
    view = key = model = undefined;
  }

  function titleReady() {
    const names = ['front-heading', 'title-chapter', 'slot-heading', 'slot-1', 'slot-2', 'slot-3',
      'title-status', 'new-game', 'continue-game'];
    return Promise.allSettled(names.filter(name => view?.shows(name)).map(name => view.textReady(name)));
  }

  return { render, close, titleReady };
}
