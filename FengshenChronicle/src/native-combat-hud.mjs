import { createActionControl, createMovementControl } from '@egret/engine/ui';
import { createHudArt } from './art/hud.mjs';
import { english, t, translateBindings } from './locale.mjs';

const skin = {
  panel: 0x152829, panelAlpha: .92, text: 0xffedca, button: 0x2c5348, buttonText: 0xffefca,
  disabled: 0x242f32, accent: 0xffdf87, track: 0x1b344e, radius: 2, size: 15
};

const abilities = ['potion', 'artifact', 'class-skill', 'rage', 'attack'];
const utilities = ['journal', 'inventory', 'pause'];
const keys = { journal: 'J', inventory: 'B', pause: 'Esc', potion: '1', artifact: 'Q', 'class-skill': 'X',
  rage: 'R', attack: '空格', pickup: 'F', interact: 'E' };
const targets = [...utilities, ...abilities, 'quest-toggle', 'track', 'interact', 'pickup', 'compare-weapon', 'decline-weapon', 'joystick'];
const pointerSource = source => source === 'touch' || source === 'mouse' || source === 'pen';
const ratio = value => Math.max(0, Math.min(1, Number(value) || 0));
const cream = 0xfff4d6, gold = 0xffd686, mint = 0x9ce8d1;

function layout(play, actions, data) {
  const scale = play.browser.screen.scale || 1;
  const unit = 1 / scale;
  const width = Math.floor(play.safe.width * scale);
  const height = Math.floor(play.safe.height * scale);
  const mobile = globalThis.matchMedia?.('(pointer: coarse)').matches ?? false;
  const narrow = width < 540;
  const short = height < 480;
  const roomy = width >= 950 && height >= 600;
  const margin = narrow || short ? 6 : roomy ? 16 : 10;
  const gap = narrow ? 3 : short ? 5 : 8;
  const edge = width - margin;
  const utilityWidth = narrow ? (width < 390 ? 44 : 49) : roomy ? 65 : 55;
  const utilityHeight = narrow || short ? 58 : roomy ? 76 : 66;
  const utilityX = edge - 3 * utilityWidth - 2 * gap;
  const heroWidth = Math.min(roomy ? 320 : short ? 246 : 276, utilityX - 2 * margin);
  const heroHeight = narrow || short ? 72 : roomy ? 90 : 80;
  const stickSize = !mobile ? 0 : narrow ? Math.max(60, Math.min(92, width - 258)) : short ? 90 : 100;
  const stickReserve = mobile ? stickSize + 2 * gap : 0;
  const attackExtra = narrow ? 6 : short ? 10 : 18;
  const rowSpace = width - 2 * margin - stickReserve;
  const split = rowSpace < 5 * 44 + 4 * gap + attackExtra;
  const columns = split ? 3 : 5;
  const slot = Math.min(roomy ? 78 : short ? 57 : 68,
    Math.floor((rowSpace - attackExtra - gap * (columns - 1)) / columns));
  const slotHeight = Math.max(narrow ? 60 : 62, slot + 5);
  const attackSize = Math.max(slotHeight, slot + attackExtra);
  const rowHeight = attackSize + (split ? slotHeight + gap : 0);
  const actionY = height - margin - rowHeight;
  const actionX = edge - (columns - 1) * (slot + gap) - slot - attackExtra;
  const contextY = height - margin - Math.max(rowHeight, stickSize) - 46 - gap;
  const contextWidth = Math.min(195, Math.floor((width - 2 * margin - gap) / 2));
  const role = data.professionId ?? 'guard';
  const bind = {}, ui = [], art = [];

  function box(x, y, w, h) {
    return { x: x * unit, y: y * unit, width: w * unit, height: h * unit };
  }

  function text(name, value, bounds, { size = 14, color = cream, bold = false, align = 'left', show } = {}) {
    const dynamic = typeof value === 'function';
    if (dynamic || show) bind[name] = { ...(dynamic ? { text: value } : {}), ...(show ? { visible: show } : {}) };
    return { type: 'text', name, ...bounds, text: dynamic ? '' : t(value), size: size * unit, color, bold, align };
  }

  // Keep each line on the same native text path as the health and skill captions.
  // At fractional world scales a packed paragraph can lose strokes inside a glyph.
  function lines(name, value, bounds, { size, lines: count, show, ...style }) {
    const width = Math.max(1, Math.floor((bounds.width / unit - 2) / (size * (english ? .55 : 1))));
    const lineHeight = bounds.height / count;
    let previous, rows;
    function row(d, index) {
      const next = t(value(d) || '');
      if (previous !== next) {
        previous = next;
        rows = [];
        let rest = next;
        while (rest.length > width && rows.length + 1 < count) {
          // Prefer a complete sentence, reserving enough space for the remaining lines.
          const minimum = Math.max(1, rest.length - width * (count - rows.length - 1));
          const head = rest.slice(0, width);
          let cut = head.lastIndexOf(english ? ' ' : '。') + 1;
          if (cut < minimum) cut = head.lastIndexOf('，') + 1;
          if (cut < minimum) cut = width;
          if (cut > 1 && /[，。、！？]/.test(rest[cut])) cut--;
          rows.push(rest.slice(0, cut).trimEnd());
          rest = rest.slice(cut).trimStart();
        }
        rows.push(rest);
      }
      const offset = Math.floor((count - rows.length) / 2);
      return rows[index - offset] ?? '';
    }
    return Array.from({ length: count }, (_, i) => {
      const id = i ? name + '-' + i : name;
      const part = text(id, d => row(d, i), { ...bounds, y: bounds.y + i * lineHeight, height: lineHeight },
        { ...style, size, show });
      // The semantic label is one complete message, including when the first row is for spacing.
      if (i === 0) bind[id].label = value;
      else part.semantic = false;
      return part;
    });
  }

  function panel(name, bounds, children, { motif, show, label, opacity = 1 } = {}) {
    if (show || label) bind[name] = { ...(show ? { visible: show } : {}), ...(label ? { label } : {}) };
    if (motif) art.push([name, motif, opacity]);
    return { type: 'panel', name, layout: 'free', ...bounds, children };
  }

  function motif(name, pattern, bounds, opacity = 1) {
    return { ...panel(name, bounds, [], { motif: pattern, opacity }), semantic: false };
  }

  function button(name, caption, bounds, children, { show, enabled, pattern } = {}) {
    const label = d => t(caption(d)) + (keys[name] ? '，快捷键 ' + keys[name] : '');
    const control = panel(name, bounds, children, { label, show, motif: pattern });
    if (enabled) bind[name].disabled = d => !enabled(d);
    bind[name].tap = (_data, activation) => {
      activation.stopPropagation();
      // Press/hold owns pointer attacks. A keyboard or accessibility activation is a single strike.
      if (name !== 'attack' || !pointerSource(activation.source)) actions[name]?.();
    };
    return { ...control, role: 'button' };
  }

  function keycap(id, x = 0, y = 0, compact = false) {
    const key = keys[id], size = compact ? 11 : 13;
    const w = (compact ? 18 : 22) + (key.length > 1 ? (id === 'attack' ? 13 : 10) : 0);
    const h = compact ? 18 : 21;
    return panel(id + '-keycap', box(x, y, w, h), [
      text(id + '-key', key, box(0, 0, w, h), { size, align: 'center', bold: true, color: 0xffe2a3 })
    ], { motif: 'key' });
  }

  function gauge(name, value, label, bounds, color) {
    bind[name] = { value: d => ratio(value(d)), label };
    art.push([name, 'glass', 1]);
    return { type: 'bar', name, ...bounds, value: 0, color };
  }

  const portrait = heroWidth >= (english ? 208 : 187) ? Math.min(heroHeight, heroWidth - (english ? 146 : 133)) : 0;
  const left = portrait || 11;
  const span = heroWidth - left - 16;
  const small = heroHeight === 72;
  const top = small ? 6 : 8, barY = small ? 26 : roomy ? 34 : 29;
  const barH = small ? 17 : roomy ? 21 : 18;
  const xpY = barY + barH + 3;
  const barText = small ? 12 : 13;
  const hero = [
    motif('combat-tablet', 'plaque', box(portrait / 2, 0, heroWidth - portrait / 2, heroHeight)),
    text('combat-profession', d => d.profession + '  ' + d.level, box(left, top, span, barY - top - 1),
      { size: span < 139 ? 12 : roomy ? 18 : 15, bold: true, color: gold }),
    text('combat-wallet', d => english ? d.wallet.replace(' 文','g') : d.wallet, box(left, top, span - 9, barY - top - 1),
      { size: span < 139 ? 11 : 13, color: 0xffdb90, align: 'right' })
  ];
  if (portrait) hero.push(motif('combat-portrait', role + '-portrait', box(0, (heroHeight - portrait) / 2, portrait, portrait)));
  for (const [id, title, y, color] of [['hp', '生命', barY, 0xb82f29], ['xp', '经验', xpY, 0x186aaf]]) {
    const name = 'combat-' + id;
    const amount = d => d[id + 'Text'] ?? Math.round(ratio(d[id]) * 100) + '%';
    hero.push(
      gauge(name, d => d[id], d => title + ' ' + amount(d), box(left, y, span, barH), color),
      text(name + '-label', title, box(left + 6, y, 32, barH), { size: barText, bold: true, color: id === 'xp' ? 0xbfe9ff : cream }),
      text(name + '-caption', amount, box(left + 34, y, span - 41, barH), { size: barText, align: 'right', bold: true })
    );
  }
  ui.push(panel('combat-player', box(margin, margin, heroWidth, heroHeight), hero, { label: () => '角色状态' }));

  utilities.forEach((id, i) => {
    const title = ['札记', '行囊', '暂停'][i];
    const w = utilityWidth, h = utilityHeight, icon = Math.round(h * .49);
    ui.push(button(id, () => title, box(utilityX + i * (w + gap), margin, w, h), [
      motif(id + '-icon', id, box((w - icon) / 2 + 1, 11, icon, icon)),
      text(id + '-caption', title, box(0, h - 24, w, 20), { size: narrow || short ? 12 : 14, bold: true, align: 'center' }),
      keycap(id, 0, 0, !roomy)
    ], { pattern: 'utility' }));
  });

  // Keep both route and quest details available without occupying a second column of the field.
  const questY = margin + heroHeight + gap;
  const questW = Math.min(width - margin * 2, roomy ? 336 : short ? Math.max(265, Math.min(300, Math.floor(width * .4))) : 314);
  const questH = short ? 54 : roomy ? 63 : 58;
  const routeW = Math.floor(questW * .42);
  const titleW = questW - routeW;
  const questSize = questW < 288 ? 12 : roomy ? 16 : 14;
  const longTitle = d => t(d.questTitle).length > (english ? 16 : 12);
  const foldLabel = d => d.questExpanded ? '收起' : '详情';
  const destination = d => (d.routeLabel ?? '').replace(/^寻路\s*·\s*/, '').replace(/^前往/, '').replace(/^归营阵\s*·\s*/, '');
  ui.push(panel('combat-objective', box(margin, questY, questW, questH), [
    button('quest-toggle', d => foldLabel(d) + ' · ' + d.mapName + ' · ' + d.questTitle, box(0, 0, titleW, questH), [
      text('combat-map', d => d.mapName, box(20, 6, titleW - 59, 18), { size: 12, color: mint }),
      text('combat-quest-fold', foldLabel, box(titleW - 43, 6, 35, 18), { size: 12, align: 'right', color: gold }),
      text('combat-quest', d => d.questTitle, box(20, 22, titleW - 28, questH - 27),
        { size: questSize, bold: true, show: d => !longTitle(d) }),
      ...lines('combat-quest-progress', d => d.questTitle.replaceAll(' · ', ' '), box(20, 22, titleW - 28, questH - 23),
        { size: 12, lines: 2, show: longTitle })
    ]),
    button('track', d => d.routeLabel || '寻路', box(titleW, 3, routeW - 4, questH - 6), [
      motif('route-emblem', 'route', box(9, (questH - 26) / 2, 20, 20)),
      text('route-caption', '寻 路', box(29, 5, routeW - 43, 17), { size: 12, color: mint, align: 'center' }),
      text('route-target', destination, box(29, 20, routeW - 43, questH - 31), { size: routeW < 130 ? 12 : 14, align: 'center', color: gold, bold: true })
    ], { show: d => Boolean(d.routeLabel), pattern: 'jade' })
  ], { motif: 'plaque', label: () => '任务追踪' }));
  const detailH = 70;
  const oneLine = d => t(d.questText).length * (english ? 8 : 14) <= questW - 36;
  ui.push(panel('combat-objective-details', box(margin, questY + questH, questW, detailH), [
    panel('short-detail', box(0, 0, questW, 43), [
      text('combat-quest-short', d => d.questText, box(18, 0, questW - 36, 43), { size: 14 })
    ], { motif: 'strip', opacity: .93, show: oneLine }),
    panel('long-detail', box(0, 0, questW, detailH), [
      ...lines('combat-quest-description', d => d.questText, box(18, 10, questW - 36, detailH - 14), { size: 14, lines: 3 })
    ], { motif: 'strip', opacity: .93, show: d => !oneLine(d) })
  ], { show: d => Boolean(d.questExpanded && d.questText) }));

  // The upper warning must clear both the objective and utilities, even on a short landscape phone.
  const available = utilityX - questW - margin * 3;
  const besideHero = available >= 220;
  const besideQuest = !besideHero && width - questW - margin * 3 >= 200;
  const bossW = besideHero ? Math.min(384, available)
    : besideQuest ? Math.min(310, width - questW - margin * 3) : Math.min(365, width - margin * 2);
  const bossX = besideHero ? Math.max(margin * 2 + questW, Math.floor((width - bossW) / 2))
    : besideQuest ? edge - bossW : (width - bossW) / 2;
  const bossY = besideHero ? margin : besideQuest ? questY : questY + questH + gap;
  const stackBoss = !besideHero && !besideQuest;
  const bossTop = d => (bossY + (stackBoss && d.questExpanded && d.questText ? (oneLine(d) ? 43 : detailH) : 0)) * unit;
  ui.push(panel('combat-boss', box(bossX, bossY, bossW, 47), [
    text('combat-boss-name', d => d.bossName, box(14, 6, bossW - 28, 22), { size: 16, bold: true, align: 'center' }),
    gauge('combat-boss-hp', d => d.bossHp, d => d.bossName + '生命', box(19, 30, bossW - 38, 9), 0xe84432)
  ], { motif: 'cinnabar', show: d => Boolean(d.bossName) }));
  ui.push(panel('combat-boss-alert', box(bossX, bossY + 47, bossW, 65), [
    ...lines('combat-boss-warning', d => d.bossWarning, box(15, 8, bossW - 30, 51), { size: roomy ? 15 : 13, lines: 3, align: 'center', bold: true })
  ], { motif: 'cinnabar', show: d => Boolean(d.bossName && d.bossWarning) }));

  const toastX = mobile ? margin + stickSize + gap : margin;
  const spare = actionX - gap - toastX;
  const besideActions = spare >= 130 && !narrow;
  const noticeWidth = Math.min(322, besideActions ? spare : width - 2 * margin);
  const noticeX = besideActions ? Math.min((width - noticeWidth) / 2, actionX - gap - noticeWidth) : (width - noticeWidth) / 2;
  const noticeH = noticeWidth < 235 ? 59 : 45;
  const oneLineNotice = d => t(d.notice).length * (english ? 9 : 15) <= noticeWidth - 40;
  const noticeY = besideActions ? height - margin - (attackSize + noticeH) / 2 : contextY - noticeH - gap;
  ui.push(panel('combat-notice', box(noticeX, noticeY, noticeWidth, noticeH), [
    text('combat-notice-label', d => d.notice, box(14, 0, noticeWidth - 28, noticeH),
      { size: roomy ? 15 : 14, bold: true, color: gold, align: 'center', show: oneLineNotice }),
    ...lines('combat-notice-long', d => d.notice, box(15, 7, noticeWidth - 30, noticeH - 10),
      { size: 12.5, color: gold, align: 'center', lines: noticeH > 50 ? 3 : 2, show: d => !oneLineNotice(d) })
  ], { show: d => Boolean(d.notice && !d.offer), motif: 'plaque', opacity: .95 }));
  const inlineOffer = besideActions && spare >= 258;
  const offerW = Math.min(388, inlineOffer ? spare : width - 2 * margin);
  const offerX = inlineOffer ? Math.min((width - offerW) / 2, actionX - gap - offerW) : (width - offerW) / 2;
  const offerY = inlineOffer ? height - margin - (attackSize + 48) / 2 : contextY - 48 - gap;
  ui.push(button('compare-weapon', d => d.offer || '比较兵器', box(offerX, offerY, offerW - 66, 48), [
    ...lines('compare-label', d => d.offer, box(13, 7, offerW - 92, 34), { size: 13, lines: 2, align: 'center' })
  ], { show: d => Boolean(d.offer), pattern: 'jade' }));
  ui.push(button('decline-weapon', () => '暂缓', box(offerX + offerW - 63, offerY, 63, 48), [
    text('decline-label', '暂缓', box(0, 0, 63, 48), { size: 13, align: 'center' })
  ], { show: d => Boolean(d.offer), pattern: 'caption' }));
  for (const id of ['interact', 'pickup']) {
    const interact = id === 'interact';
    const label = d => d[id + 'Label'] || (interact ? '互动' : '拾取');
    const x = edge - contextWidth - (interact ? 0 : contextWidth + gap);
    ui.push(button(id, label, box(x, contextY, contextWidth, 46), [
      keycap(id, 8, 13),
      text(id + '-caption', label, box(32, 0, contextWidth - 41, 46), {
        size: contextWidth < 175 ? 12 : 14, align: 'center', bold: true
      })
    ], { show: d => Boolean(d[id + 'Label']), pattern: interact ? 'cinnabar' : 'jade' }));
  }

  const specs = {
    potion: { caption: d => d.potionName, badge: d => d.potionCount, enabled: d => d.potionEnabled, icon: d => d.potionIcon },
    artifact: { caption: d => d.skillName, badge: d => d.skillClock || (d.skillEnabled ? '' : '未装备'),
      enabled: d => d.skillEnabled, icon: d => d.skillIcon },
    'class-skill': { caption: d => d.classSkillName, badge: d => d.classSkillClock, enabled: d => d.classSkillEnabled },
    rage: { caption: d => d.rageEnabled ? '怒技' : '怒气', badge: d => d.rageLabel, enabled: d => d.rageEnabled },
    attack: { caption: () => '攻击', icon: d => d.weaponIcon }
  };
  abilities.forEach((id, i) => {
    const { caption, badge, enabled, icon } = specs[id];
    const attack = id === 'attack', rage = id === 'rage';
    const w = attack ? slot + attackExtra : slot;
    const h = attack ? attackSize : slotHeight;
    const topRow = split && i < 2;
    const x = topRow ? actionX + i * (slot + gap) : edge - slot - attackExtra - (4 - i) * (slot + gap);
    const y = topRow ? actionY : height - margin - h;
    const smallSlot = w < 64;
    const imageSize = Math.floor(Math.min(w - 5, h - 16) * (attack ? .83 : .8));
    const iconBox = box((w - imageSize) / 2, (h - imageSize - 12) / 2, imageSize, imageSize);
    const label = d => [caption(d), rage && d.rageName, badge?.(d), attack && '长按连击'].filter(Boolean).join(' · ');
    const symbol = icon ? icon(data) : rage ? 'rage' : role;
    const children = [motif(id + '-art', symbol, iconBox)];
    if (enabled) children.push({
      ...panel(id + '-cooldown', box(5, 5, w - 10, h - 12), [], { show: d => !enabled(d) }),
      color: 0x0b141c, alpha: .27
    });
    if (badge) {
      const counter = rage || id === 'potion';
      const badgeW = counter ? Math.min(w - 18, smallSlot ? 31 : 36) : Math.min(w - 7, 48);
      const badgeH = smallSlot ? 17 : 20;
      const badgeBox = counter ? box(w - badgeW, 0, badgeW, badgeH) : box((w - badgeW) / 2, h - 22 - badgeH, badgeW, badgeH);
      children.push(panel(id + '-badge', badgeBox, [
        text(id + '-amount', badge, box(0, 0, badgeW, badgeH), { size: badgeW < 29 ? 10 : smallSlot ? 11 : 12, color: gold, bold: true, align: 'center' })
      ], { show: d => Boolean(badge(d)), motif: 'key' }));
    }
    if (rage) children.push(gauge('rage-meter', d => d.rage, () => '怒气', box(6, h - 27, w - 12, 5), 0xf69335));
    if (attack) children.push(motif('attack-gleam', 'attack-ring', box(0, 0, w, h), .34));
    children.push(
      motif(id + '-ribbon', 'caption', box(0, h - 22, w, 22)),
      text(id + '-caption', caption, box(0, h - 22, w, 22), { size: attack ? 15 : w < 48 ? 11 : smallSlot ? 12 : 13, align: 'center', bold: true }),
      keycap(id, 0, 0, smallSlot)
    );
    ui.push(button(id, label, box(x, y, w, h), children, { pattern: id + '-ring', enabled }));
  });

  const thumbSize = Math.ceil(stickSize * .42);
  if (mobile) {
    const offset = (stickSize - thumbSize) / 2;
    ui.push(panel('joystick', box(margin, height - margin - stickSize, stickSize, stickSize), [
      motif('joystick-thumb', 'thumb', box(offset, offset, thumbSize, thumbSize))
    ], { motif: 'stick' }));
    bind.joystick = { label: () => '移动摇杆', pointerOnly: true, tap: () => {} };
  } else if (noticeX > 330) {
    ui.push(panel('combat-movement', box(margin, height - margin - 45, 269, 45), [
      text('combat-movement-keys', 'WASD / 方向键 移动     Shift 慢走', box(0, 0, 269, 45),
        { size: 13, align: 'center', bold: true, color: gold })
    ], { motif: 'plaque', opacity: .9, label: () => '移动方式' }));
  }
  const root = { type: 'panel', layout: 'free', width: 'fill', height: 'fill', children: ui };
  translateBindings(bind);
  return { description: { label: t('战斗界面'), uiScale: false, skin, root }, bind, mobile, unit, stickSize, thumbSize, art, bossTop };
}

/** Keep native display objects, focus and contacts stable as combat values change. */
export async function createCombatHud(play, { semantics, actions, paragraphCache }) {
  let data, view, hold, movement, stopLayout, mobile = false;
  let vector = { x: 0, y: 0 };
  const ornaments = await createHudArt(play.browser);
  let detach, placeBoss;

  function releaseView() {
    hold?.dispose();
    movement?.dispose();
    hold = movement = undefined;
    vector = { x: 0, y: 0 };
    detach?.();
    detach = placeBoss = undefined;
    view?.close();
    view = undefined;
  }

  function arrange() {
    const priorFocus = view?.focused;
    releaseView();
    const metrics = layout(play, actions, data);
    mobile = metrics.mobile;
    view = play.show(metrics.description, { state: () => data, bind: metrics.bind, paragraphCache });
    detach = ornaments.mount(view, metrics.art);
    placeBoss = () => {
      const y = metrics.bossTop(data);
      view.get('combat-boss').y = y;
      view.get('combat-boss-alert').y = y + 47 * metrics.unit;
    };
    placeBoss();
    const pointer = play.browser.pointer;
    const gleam = view.get('attack-gleam');
    gleam.alpha = 0;
    hold = createActionControl({ input: pointer, target: view.get('attack'), onPressChange(pressed) {
      gleam.alpha = pressed ? 1 : 0;
      actions.attackHeld?.(pressed);
      play.invalidate();
    } });
    if (mobile) {
      const ring = view.get('joystick'), thumb = view.get('joystick-thumb');
      const { unit, stickSize, thumbSize } = metrics;
      const radius = stickSize * unit / 2;
      const travel = (stickSize - thumbSize) * unit / 2;
      movement = createMovementControl({ input: pointer, target: ring, radius: radius * .8, deadZone: 6 * unit,
        center: { x: radius, y: radius },
        onMovement(next) {
          vector = next;
          thumb.x = (1 + vector.x) * travel;
          thumb.y = (1 + vector.y) * travel;
          play.invalidate();
        }
      });
    }
    if (priorFocus) view.focus(priorFocus);
    semantics?.publish();
    play.invalidate();
  }

  function render(next) {
    if (view && Object.keys(next).every(key => Object.is(data[key], next[key]))) return;
    const rearm = !!view && (data.weaponIcon !== next.weaponIcon || data.skillIcon !== next.skillIcon);
    data = next;
    if (rearm) return arrange();
    if (view) {
      placeBoss();
      view.refresh();
      return;
    }
    arrange();
    stopLayout = play.browser.onScreenChange(arrange);
  }

  function close() {
    stopLayout?.();
    stopLayout = undefined;
    if (!view) return;
    releaseView();
    semantics?.publish();
    play.invalidate();
  }

  function cancelInput() {
    hold?.setEnabled(false);
    movement?.setEnabled(false);
    hold?.setEnabled(true);
    movement?.setEnabled(true);
  }

  function blocksPoint(x, y) {
    return Boolean(view && targets.some(name => {
      if (name === 'joystick' && !mobile) return false;
      const bounds = view.visibleRect(name);
      return bounds && x >= bounds.x && y >= bounds.y && x < bounds.x + bounds.width && y < bounds.y + bounds.height;
    }));
  }

  return { render, close, cancelInput, blocksPoint, focusName: () => view?.focused, stick: () => vector };
}
