import { createActionControl, createMovementControl } from '@egret/engine/ui';

const skin = {
  panel: 0x1e3029, panelAlpha: 0.91, text: 0xf5e6c5,
  button: 0x34483e, buttonText: 0xffefca, disabled: 0x333c36,
  accent: 0xe1b36f, track: 0x364a3f, radius: 6, size: 15
};
const bronze = { color: 0xb59059, width: 1 };
const gold = 0xffd68b;
const inert = () => {};
const abilityIds = ['potion', 'artifact', 'class-skill', 'rage', 'attack'];
const utilityIds = ['journal', 'inventory', 'pause'];
const targets = [...utilityIds, ...abilityIds, 'quest-toggle', 'track', 'interact', 'pickup', 'compare-weapon', 'decline-weapon', 'joystick'];
const pointerSource = source => source === 'touch' || source === 'mouse' || source === 'pen';
const ratio = value => Math.max(0, Math.min(1, Number(value) || 0));

function countLabel(value) {
  return value == null || value === '' ? '' : ` · ${String(value).replace(/^×?\s*/, '×')}`;
}

function layout(play, actions) {
  const scale = play.browser.screen.scale || 1;
  const unit = 1 / scale;
  const width = play.safe.width * scale;
  const height = play.safe.height * scale;
  const margin = 9, gap = 6, utilityWidth = 50, tap = 47;
  const edge = width - margin;
  const utilities = 3 * utilityWidth + 2 * gap;
  const heroWidth = Math.max(100, Math.min(225, width - utilities - 3 * margin));
  const centerQuest = width >= 710 && height < 650;
  const objectiveX = centerQuest ? heroWidth + margin * 2 : margin;
  const objectiveY = centerQuest ? margin : 84;
  const objectiveWidth = Math.min(330, centerQuest ? edge - utilities - margin - objectiveX : width - 2 * margin);
  const mobile = globalThis.matchMedia?.('(pointer: coarse)').matches ?? false;
  const stickSize = 82;
  const reserveStick = mobile ? stickSize + 2 * margin : margin;
  const abilityWidth = Math.max(tap, Math.min(64, Math.floor((edge - reserveStick - 4 * gap) / 5)));
  const columns = Math.max(2, Math.min(5, Math.floor((edge - reserveStick + gap) / (abilityWidth + gap))));
  const rows = Math.ceil(abilityIds.length / columns);
  const actionY = height - margin - rows * (tap + gap) + gap;
  const contextY = actionY - tap - gap;
  const contextWidth = Math.min(185, (width - 2 * margin - gap) / 2);
  const sideBoss = !centerQuest && height < 560 && width >= 512;
  const bossWidth = Math.min(340, centerQuest ? heroWidth : sideBoss ? width - objectiveWidth - 3 * margin : width - 2 * margin);
  const bossX = centerQuest ? margin : edge - bossWidth;
  const bossY = centerQuest || sideBoss ? 83 : objectiveY + 177;
  const bind = {};
  const ui = [];

  function box(x, y, w, h) {
    return { x: x * unit, y: y * unit, width: w * unit, height: h * unit };
  }

  function text(name, value, bounds, { size = 14, color = skin.text, bold = false, align = 'left', show, lines } = {}) {
    bind[name] = { text: value, ...(show ? { visible: show } : {}) };
    return { type: 'text', name, ...bounds, text: '', size: size * unit, color, bold, align,
      ...(lines ? { paragraph: { fontFamilies: ['sans-serif'], locale: 'zh-CN', lineHeight: size * unit * 1.28, maxLines: lines } } : {}) };
  }

  function button(name, caption, bounds, { label, show, enabled, color = skin.button, size = 14 } = {}) {
    bind[name] = {
      text: caption,
      ...(label ? { label } : {}), ...(show ? { visible: show } : {}),
      ...(enabled ? { disabled: data => !enabled(data) } : {}),
      tap: (_data, activation) => {
        activation.stopPropagation();
        actions[name]?.();
      }
    };
    return { type: 'button', name, ...bounds, color, text: '', size: size * unit, border: bronze };
  }

  function image(name, url, bounds) {
    bind[name] = { src: url, visible: data => Boolean(url(data)) };
    return { type: 'image', name, ...bounds, src: './assets/gear/bronze-sword.webp' };
  }

  function panel(name, bounds, children, show, color = skin.panel) {
    if (show) bind[name] = { visible: show };
    return { type: 'panel', name, ...bounds, layout: 'free', card: true, color, border: bronze, children };
  }

  function bar(name, value, label, bounds, color) {
    bind[name] = { value: data => ratio(value(data)), label };
    return { type: 'bar', name, ...bounds, value: 0, color };
  }

  ui.push(panel('combat-player', box(margin, margin, heroWidth, 67), [
    text('combat-profession', d => `${d.profession || ''}  ${d.level ?? ''}`, box(9, 5, heroWidth - 18, 18), { size: 15, bold: true }),
    bar('combat-hp', d => d.hp, d => `生命 ${d.hpText ?? ''}`, box(9, 27, heroWidth - 18, 12), 0x9b4c49),
    text('combat-hp-caption', d => d.hpText ?? '', box(9, 23, heroWidth - 18, 20), { size: 12, align: 'center' }),
    bar('combat-xp', d => d.xp, () => '经验', box(9, 43, heroWidth - 18, 4), 0xca9d53),
    text('combat-wallet', d => String(d.wallet ?? ''), box(9, 48, heroWidth - 18, 16), { size: 12, color: gold, align: 'right' })
  ]));

  utilityIds.forEach((id, index) => {
    const caption = ['札记', '行囊', '暂停'][index];
    ui.push(button(id, () => caption, box(edge - utilities + index * (utilityWidth + gap), margin, utilityWidth, tap)));
  });

  const detailShown = d => Boolean(d.questExpanded && d.questText);
  ui.push(panel('combat-objective', box(objectiveX, objectiveY, objectiveWidth, 59), [
    text('combat-map', d => d.mapName ?? '', box(9, 6, objectiveWidth - 72, 20), { size: 13, color: gold }),
    text('combat-quest', d => d.questTitle ?? '', box(9, 26, objectiveWidth - 72, 25), { size: 15, bold: true }),
    button('quest-toggle', d => d.questExpanded ? '收起' : '详情', box(objectiveWidth - 57, 6, 51, tap))
  ]));
  ui.push(button('track', d => d.routeLabel ?? '', box(objectiveX, objectiveY + 61, objectiveWidth, tap), {
    show: d => Boolean(d.routeLabel)
  }));
  ui.push(panel('combat-objective-details', box(objectiveX, objectiveY + 113, objectiveWidth, 58), [
    text('combat-quest-description', d => d.questText ?? '', box(9, 6, objectiveWidth - 18, 46), { size: 13, lines: 3 })
  ], detailShown));

  ui.push(panel('combat-boss', box(bossX, bossY, bossWidth, 37), [
    text('combat-boss-name', d => d.bossName ?? '', box(9, 3, bossWidth - 18, 18), { size: 15, bold: true, align: 'center' }),
    bar('combat-boss-hp', d => d.bossHp, d => `${d.bossName ?? ''}生命`, box(9, 25, bossWidth - 18, 5), 0xa95f4f)
  ], d => Boolean(d.bossName), 0x502f2d));
  ui.push(panel('combat-boss-alert', box(bossX, bossY + 39, bossWidth, 51), [
    text('combat-boss-warning', d => d.bossWarning ?? '', box(8, 3, bossWidth - 16, 45), { size: 12, bold: true, lines: 3, align: 'center' })
  ], d => Boolean(d.bossName && d.bossWarning), 0x71392d));
  bind['combat-boss-alert'].color = d => d.bossFocus ? 0x8e4536 : 0x71392d;

  const noticeWidth = Math.min(360, width - 2 * margin);
  ui.push(panel('combat-notice', box((width - noticeWidth) / 2, Math.max(66, contextY - 42), noticeWidth, 37), [
    text('combat-notice-label', d => d.notice ?? '', box(7, 3, noticeWidth - 14, 32), { size: 13, color: gold, align: 'center', lines: 2 })
  ], d => Boolean(d.notice && !d.offer)));
  const offerX=(width-noticeWidth)/2, offerY=Math.max(66,contextY-51);
  ui.push(button('compare-weapon',d=>d.offer??'',box(offerX,offerY,noticeWidth-65,45),
    {show:d=>Boolean(d.offer),color:0x406151,size:13}));
  ui.push(button('decline-weapon',()=> '暂缓',box(offerX+noticeWidth-60,offerY,60,45),
    {show:d=>Boolean(d.offer),size:13}));
  ui.push(button('interact', d => d.interactLabel ?? '', box(edge - contextWidth, contextY, contextWidth, tap), {
    show: d => Boolean(d.interactLabel), color: 0x635234
  }));
  ui.push(button('pickup', d => d.pickupLabel ?? '', box(edge - 2 * contextWidth - gap, contextY, contextWidth, tap), {
    show: d => Boolean(d.pickupLabel)
  }));

  const abilities = {
    potion: { caption: d => d.potionCount == null ? '回春' : `回春${countLabel(d.potionCount)}`,
      label: d => `${d.potionName || '回春'}${countLabel(d.potionCount)}`, enabled: d => d.potionEnabled, icon: d => d.potionIcon },
    artifact: { caption: d => d.skillClock || '法宝', label: d => `${d.skillName || '法宝'}${d.skillClock ? ` · ${d.skillClock}` : ''}`,
      enabled: d => d.skillEnabled, icon: d => d.skillIcon },
    'class-skill': { caption: d => d.classSkillClock || '职业技', label: d => `${d.classSkillName || '职业技'}${d.classSkillClock ? ` · ${d.classSkillClock}` : ''}`,
      enabled: d => d.classSkillEnabled },
    rage: { caption: d => d.rageLabel ? `怒 ${d.rageLabel}` : '怒技', label: d => `怒技${d.rageLabel ? ` · ${d.rageLabel}` : ''}`,
      enabled: d => d.rageEnabled },
    attack: { caption: () => '攻击', label: () => '攻击', icon: d => d.weaponIcon, color: 0x725334 }
  };
  abilityIds.forEach((id, i) => {
    const row = Math.floor(i / columns), column = i % columns;
    const rowCount = Math.min(columns, abilityIds.length - row * columns);
    const x = edge - (rowCount - column) * (abilityWidth + gap) + gap;
    const y = actionY + row * (tap + gap);
    const { caption, label, enabled, icon, color } = abilities[id];
    if (!icon) {
      ui.push(button(id, caption, box(x, y, abilityWidth, tap), { label, enabled, color, size: 13 }));
      return;
    }
    // A single native hit target spans the illustration and its full caption.
    bind[id] = { label, ...(enabled ? { disabled: d => !enabled(d) } : {}), tap: (_data, activation) => {
      activation.stopPropagation();
      if (id !== 'attack' || !pointerSource(activation.source)) actions[id]?.();
    } };
    ui.push({ ...panel(id, box(x, y, abilityWidth, tap), [
      image(id + '-art', icon, box((abilityWidth - 20) / 2, 3, 20, 20)),
      text(id + '-caption', caption, box(1, 23, abilityWidth - 2, 20), { size: 12, align: 'center', bold: id === 'attack' })
    ], undefined, color ?? skin.button), role: 'button' });
  });

  if (mobile) {
    bind.joystick = { label: () => '移动摇杆', pointerOnly: true, tap: inert };
    ui.push({ ...panel('joystick', box(margin, height - margin - stickSize, stickSize, stickSize), [
      panel('joystick-thumb', box(24, 24, 34, 34), [], undefined, 0x71886e)
    ]), role: 'group' });
  }
  return { description: { label: '战斗界面', uiScale: false, skin, root: { type: 'panel', layout: 'free', width: 'fill', height: 'fill', children: ui } }, bind, mobile, unit, stickSize };
}

/** Keep the HUD display objects and input contacts stable as combat values change. */
export function createCombatHud(play, { semantics, actions, paragraphCache }) {
  let data, view, hold, movement, stopLayout, mobile = false;
  let vector = { x: 0, y: 0 };

  function releaseView() {
    hold?.dispose();
    movement?.dispose();
    hold = movement = undefined;
    vector = { x: 0, y: 0 };
    view?.close();
    view = undefined;
  }

  function arrange() {
    const priorFocus = view?.focused;
    releaseView();
    const metrics = layout(play, actions);
    mobile = metrics.mobile;
    view = play.show(metrics.description, { state: () => data, bind: metrics.bind, paragraphCache });
    const pointer = play.browser.pointer;
    hold = createActionControl({ input: pointer, target: view.get('attack'), onPressChange: pressed => actions.attackHeld?.(pressed) });
    if (mobile) {
      const ring = view.get('joystick'), thumb = view.get('joystick-thumb');
      const { unit, stickSize } = metrics;
      const radius = stickSize * unit / 2;
      const center = { x: radius, y: radius };
      ring.graphics.clear().beginFill(skin.panel, 0.77).drawCircle(radius, radius, radius).endFill()
        .lineStyle(unit, bronze.color, 0.88).drawCircle(radius, radius, radius - unit);
      thumb.graphics.clear().beginFill(0x71886e, 0.92).drawCircle(17 * unit, 17 * unit, 17 * unit).endFill()
        .lineStyle(unit, gold, 0.76).drawCircle(17 * unit, 17 * unit, 16 * unit);
      movement = createMovementControl({ input: pointer, target: ring, radius: 34 * unit, deadZone: 6 * unit, center,
        onMovement(next) {
          vector = next;
          thumb.x = (24 + vector.x * 21) * unit;
          thumb.y = (24 + vector.y * 21) * unit;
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
    data = next;
    if (view) {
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
