import { professionPortrait } from './rpg-ui.mjs';
import { PROFESSIONS } from './sim/arsenal.mjs';
import { english, locale, t, translateBindings } from './locale.mjs';

const GOLD = 0xffdc94, PAPER = 0xfff2d5, MUTED = 0xf3e3c4;
const JADE = 0x162e32, ACTIVE = 0x804026, PRIMARY = 0x993e27;
const border = { color: 0xc89e5d, width: 1 };
const skin = {
  panel: 0x0d2024, panelAlpha: 0.97, text: PAPER, button: JADE, buttonText: PAPER,
  accent: GOLD, disabled: 0x343c35, track: 0x36483b, radius: 2, size: 15, dim: 0.44
};
const roles = { guard: '持盾近战', ritualist: '远程群攻', ranger: '远程追击' };
const slotNames = ['一', '二', '三'];
const crest = new URL('../assets/ui/mandate.png', import.meta.url).href;
const dial = new URL('../assets/ui/bronze-dial.png', import.meta.url).href;
const selectedProfession = model => PROFESSIONS[model.profession] ?? PROFESSIONS.guard;
const saved = state => state.recordStatus === 'ok';

export function createFrontUi(game, actions, paragraphCache) {
  let model, view, key;

  function build(mode, unit, safeWidth, safeHeight, density) {
    const binds = {};
    const portrait = safeWidth < 610;
    const compact = safeHeight < 450;
    const metrics = (x, y, width, height) => ({ x: x * unit, y: y * unit, width: width * unit, height: height * unit });
    const text = (name, words, x, y, width, height, { size = 15, lines, ...style } = {}) => {
      if (typeof words === 'function') binds[name] = { text: words };
      return {
        type: 'text', name, text: typeof words === 'function' ? '' : t(words),
        ...metrics(x, y, width, height), size: size * unit, color: PAPER, ...style,
        ...(lines === undefined ? {} : { paragraph: {
          fontFamilies: ['sans-serif'], locale, maxLines: lines, density,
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
        type: 'button', name, text: typeof words === 'function' ? '' : t(words), fontWeight: 700,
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
    const modalActions = { dismiss: fire(() => actions.cancel()) };

    if (mode === 'title') {
      const width = Math.min(safeWidth - 26, portrait ? 410 : Math.max(330, safeWidth * .47), 492);
      const content = width - 20, padding = 10;
      const slotWidth = (content - 16) / 3;
      const buttonWidth = saved(model) ? (content - 12) / 2 : content;
      const emblemH = Math.min(Math.floor(width * 5 / 12), compact ? Math.max(62, safeHeight - 196) : 204);
      const slotY = emblemH + (compact ? 23 : 52);
      const statusY = slotY + (compact ? 48 : 57);
      const actionY = statusY + (compact ? 33 : 53);
      const actionHeight = compact ? 46 : 56;
      const height = actionY + actionHeight + 10;
      const rule = (x, y, w) => ({ type:'panel', layout:'free', color:0xbd914e,
        children:[], ...metrics(x, y, w, 1) });
      const status = text('title-status', state => state.progress?.error ||
        state.recordDescription || '新战纪 · 任选玄甲、方士或游侠启程',
        padding, statusY, content, compact ? 33 : 45, { size: compact ? 13 : 15, align: 'center', color: MUTED, lines: 2 });
      const progressText = text('boot-stage', state => state.progress?.text || '正在载入游戏…',
        padding, actionY, content, 23, { size: 15, color: GOLD, align: 'center' });
      binds['boot-stage'].visible = loading;
      binds['boot-progress'] = {
        value: state => Math.max(0, Math.min(1, state.progress?.ratio || 0)),
        visible: loading, label: () => '游戏加载进度'
      };
      const frame = portrait
        ? {anchor:'bottom', y:Math.min(48, Math.max(6, (safeHeight-height)*.10))*unit}
        : {anchor:'left', x:Math.min(76, safeWidth*.057)*unit};
      return {
        label: '封神·西岐战纪', uiScale: false, root: panel(width, height, [
          ...(english ? [
            {type:'image', src:dial, ...metrics((width - emblemH) / 2, 0, emblemH, emblemH)},
            text('crest', 'FENGSHEN', 0, 0, width, emblemH * .82,
              { size:Math.min(width / 7, emblemH * .45), bold:true, color:GOLD, fontFamily:'serif', align:'center' }),
            text('crest-tag', 'C H R O N I C L E', 0, emblemH * .59, width, emblemH * .34,
              { size:Math.min(18, emblemH * .22), bold:true, color:PAPER, align:'center' })
          ] : [{type:'image', name:'crest', label:'封神 · 西岐战纪', src:crest, ...metrics(0,0,width,emblemH)}]),
          rule(padding, slotY-14, content/2-68), rule(padding+content/2+68, slotY-14, content/2-68),
          text('slot-heading', '选择战纪', padding, slotY-26, content, 24, { size: 15, bold:true, color: GOLD, align:'center' }),
          ...slotNames.map((name, index) => {
            const number = index + 1;
            return button('slot-' + number, state => (slot(state) === number ? '◆ ' : '') + '存档' + name,
              () => actions.selectSlot(number), padding + index * (slotWidth + 8), slotY, slotWidth, compact ? 45 : 50, {
                fill: state => state.slot === number ? ACTIVE : JADE,
                label: state => '存档' + name + (slot(state) === number ? '，已选择' : '')
              });
          }),
          status,
          button('new-game', state => saved(state) ? '另起战纪' : '初入西岐', () => actions.newGame(),
            padding, actionY, buttonWidth, actionHeight, {
              fill: state => saved(state) ? JADE : PRIMARY, visible: state => !failed(state) && state.ready, disabled: state => !state.ready
            }),
          button('continue-game', '继续战纪', () => actions.continueGame(),
            padding + content - buttonWidth, actionY, buttonWidth, actionHeight, {
              fill: () => PRIMARY, visible: state => state.ready && saved(state), disabled: state => !state.ready
            }),
          progressText,
          { type:'bar', name:'boot-progress', value:0, color:GOLD, ...metrics(padding, actionY + 28, content, 8) },
          button('boot-retry', '重试加载', () => actions.retry(), padding, actionY, content, actionHeight,
            { fill: () => PRIMARY, visible: failed })
        ], {...frame, card:false, alpha:0, border:undefined}),
        binds, options:{gamepad:true}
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

    const stacked = portrait && safeHeight >= 415;
    const gallery = !stacked && safeWidth >= 715 && safeHeight >= 472;
    const width = Math.min(stacked ? 490 : 948, safeWidth - 24);
    const padding = stacked ? 14 : 18, content = width - 2 * padding, gap = 8;
    const cardWidth = stacked ? content : (content - gap * 2) / 3;
    const cardY = compact ? 45 : 58;
    const cardHeight = stacked
      ? Math.max(74, Math.min(135, Math.floor((safeHeight - cardY - 100) / 3)))
      : Math.max(94, Math.min(gallery ? 389 : 228, safeHeight - cardY - 92));
    const actionY = cardY + (stacked ? 3 * cardHeight + 2 * gap : cardHeight) + 13;
    const actionWidth = (content - 10) / 2;
    const cards = Object.values(PROFESSIONS).map((role, index) => {
      const name = 'profession-' + role.id;
      const small = !stacked && !gallery && cardWidth < 218;
      const imageWidth = stacked ? Math.min(97,Math.floor(cardWidth*.24)) : Math.min(110, Math.floor(cardWidth * .37));
      const artHeight = Math.min(cardHeight - 16, stacked ? 120 : 178);
      const bodyX = imageWidth + 16, bodyWidth = cardWidth - bodyX - 8;
      const descriptionHeight = cardHeight - 54;
      const bust = Math.min(cardHeight - 145,cardWidth - 20);
      const art = (x,y,w,h) => [
        { type:'image', src:dial, ...metrics(x,y,w,h) },
        { type:'image', src:professionPortrait(role.id), ...metrics(x,y,w,h) }
      ];
      const skills = role.active.name + ' · ' + role.rage.name;
      const summary = name + '-description';
      const synopsis = {guard:'近身破阵，持盾承伤。',ritualist:'布阵控场，符杖远攻。',ranger:'快速走位，穿云追击。'};
      const smallTop = Math.max(44,cardHeight-98);
      binds[name] = {
        tap: fire(() => actions.choose(role.id)),
        label: state => role.name + '，' + roles[role.id] + (state.profession === role.id ? '，已选择' : ''),
        color: state => state.profession === role.id ? ACTIVE : JADE
      };
      return {
        type: 'panel', role: 'button', name, layout: 'free', card: true, color: JADE, border,
        ...metrics(padding + (stacked ? 0 : index * (cardWidth + gap)),
          cardY + (stacked ? index * (cardHeight + gap) : 0), cardWidth, cardHeight),
        children: gallery ? [
          ...art(4,6,cardWidth-8,bust),
          { type:'panel',layout:'free',color:0xb98b4b,children:[],...metrics(12,bust+6,cardWidth-24,1) },
          text(name+'-title',role.name+'  ·  '+roles[role.id],8,bust+15,cardWidth-16,30,
            {size:21,bold:true,fontFamily:'serif',align:'center',color:GOLD}),
          text(summary,role.description,16,bust+53,cardWidth-32,60,{size:15,lines:3,align:'center'}),
          text(name+'-skills',skills,6,cardHeight-39,cardWidth-12,26,{size:15,color:GOLD,align:'center'})
        ] : small ? [
          ...art(3,2,cardWidth*.44,smallTop),
          text(name+'-title',role.name,cardWidth*.45,smallTop/2-21,cardWidth*.53,24,{size:18,bold:true,color:GOLD}),
          text(name+'-play',roles[role.id],cardWidth*.45,smallTop/2+3,cardWidth*.53,19,{size:14}),
          text(summary,cardHeight < 139 ? synopsis[role.id] : role.description,7,smallTop+5,cardWidth-14,62,
            {size:13,lines:3,align:'center'}),
          text(name+'-skills',skills,3,cardHeight-26,cardWidth-6,22,{size:13,color:GOLD,align:'center'})
        ] : [
          ...art(7, (cardHeight - artHeight) / 2, imageWidth, artHeight),
          text(name + '-title', role.name + ' · ' + roles[role.id], bodyX, 6, bodyWidth, 22, { size: 15, bold: true }),
          text(summary, role.description, bodyX, 28, bodyWidth, descriptionHeight,
            { size: 14, color: MUTED, lines: Math.max(1, Math.floor(descriptionHeight / 18.2)) }),
          text(name + '-skills', skills,
            bodyX, cardHeight - 22, bodyWidth, 19, { size: 13, color: GOLD })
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
    const returning = next.mode === 'title' && ['profession', 'overwrite'].includes(model?.mode);
    model = next;
    const { screen, safe, canvas } = game;
    const rect = canvas.getBoundingClientRect();
    const unit = Math.max(screen.width / rect.width, screen.height / rect.height);
    if (!Number.isFinite(unit) || unit <= 0) return;
    const width = Math.floor(safe.width / unit), height = Math.floor(safe.height / unit);
    const nextKey = [next.mode, next.recordStatus, unit, width, height].join(':');
    if (view && key === nextKey) {
      view.refresh();
      if (newlyReady && next.mode === 'title') view.focus('new-game');
      return;
    }
    const priorFocus = sameMode ? view?.focused : undefined;
    view?.close();
    const density = Math.min(4, Math.max(2, (globalThis.devicePixelRatio || 1) * 1.6 / unit));
    const { binds, options, ...page } = build(next.mode, unit, width, height, density);
    translateBindings(binds);
    view = game.show({ ...page, label:t(page.label), skin }, { ...options, state: () => model, bind: binds, paragraphCache });
    key = nextKey;
    canvas.focus({ preventScroll: true });
    if (priorFocus && view.focus(priorFocus)) return;
    if (next.mode === 'title') view.focus(next.progress?.error ? 'boot-retry' : !returning && saved(next) ? 'continue-game' : 'new-game');
  }

  function close() {
    view?.close();
    view = key = model = undefined;
  }

  function titleReady() {
    const names = ['slot-heading', 'slot-1', 'slot-2', 'slot-3',
      'title-status', 'new-game', 'continue-game'];
    return Promise.allSettled(names.filter(name => view?.shows(name)).map(name => view.textReady(name)));
  }

  return { render, close, titleReady };
}
