// 双语 2D 战术叠加界面（主界面 3D 机库选车与模式台、战术设置页、战斗实时 HUD + 触屏虚拟双摇杆、胜负战报结算页）。
// 严格执行按需挂载与原地更新：不同界面切换彻底卸载旧节点，战斗中所有标签与血条仅初始化一次，杜绝 FRAME_BUDGET_EXCEEDED。
// Egret 7.3.0 2D overlay screens: Hangar Title, Settings, Combat HUD + Touch Pads, Pause Modal, and Battle Summary.

import { DisplayObjectContainer, Sprite } from '@egret/engine';
import { projectToViewport3D } from '@egret/engine/world3d';
import { getLanguage, t } from './i18n.mjs';
import { recordBattleResult } from './saves.mjs';
import { HERO_ORDER, HERO_TANKS } from './sim/catalog.mjs';
import { clamp } from './sim/rng.mjs';
import { createWorld, stepWorld } from './sim/world.mjs';
import { AMBER, INK, PAPER, RED, SANS, TEAL, createScreenKit } from './ui/kit.mjs';

function stageLayout(app) {
  const screen = app.game.screen ?? { width: app.stage.width, height: app.stage.height };
  return {
    w: screen.width,
    h: screen.height
  };
}

/** Title & 3D Hangar Chassis Selection Screen: left command deck leaves right stage clear for the live 3D rotating tank! */
export async function titleScreen(app) {
  const root = app.game.stage.addChild(app.game.scope.use(new DisplayObjectContainer()));
  const kit = createScreenKit(app.game, app.game.scope, {
    semantics: app.semantics,
    sound: app.sound,
    parent: root,
    prefix: 'title',
    locale: getLanguage()
  });
  const { w, h } = stageLayout(app);
  const data = app.save.data;
  let chosenSector = clamp(app.selectedStage ?? data.unlockedStage ?? 1, 1, 12);
  app.selectedStage = chosenSector;

  app.scene3d?.enterHangar(data.selectedChassis);

  const compact = w < 560;
  const leftX = compact ? 14 : 24;
  const cardW = Math.min(476, w - leftX * 2);
  kit.panel({ x: leftX, y: 18, width: cardW, height: h - 36, alpha: 0.9 });

  await kit.label(root, t('title'), { x: leftX + 20, y: 32, size: compact ? 22 : 27, weight: 700, color: 0xffe4a3 });
  await kit.label(root, t('subtitle'), { x: leftX + 20, y: 66, size: compact ? 11 : 13, family: SANS, color: 0x9ec5e8 });

  const recordText =
    data.plays > 0
      ? t('bestRecord', { score: data.bestScore, stage: data.unlockedStage, boss: data.bossClears })
      : t('noRecord');
  const recordLbl = await kit.label(root, app.notice ?? recordText, {
    x: leftX + 20,
    y: 90,
    size: compact ? 11 : 12,
    family: SANS,
    color: app.notice ? 0xffb49a : 0xd8cdb4
  });

  // 4-Hero Chassis Selection Group (updates 3D Hangar tank immediately!)
  const chassisDesc = await kit.label(root, t(`hero_${data.selectedChassis}_desc`), {
    x: leftX + 20,
    y: 188,
    size: compact ? 10 : 12,
    family: SANS,
    color: 0xffd584
  });

  await kit.choice({
    x: leftX + 18,
    y: 134,
    width: cardW - 36,
    height: 46,
    text: '',
    options: HERO_ORDER.map((id) => [id, t(`hero_${id}`)]),
    selected: data.selectedChassis,
    onChange: (chassisId) => {
      app.save.update((d) => {
        d.selectedChassis = chassisId;
      });
      app.scene3d?.enterHangar(chassisId);
      void chassisDesc.set(t(`hero_${chassisId}_desc`));
    }
  });

  // Sector picker + Primary Campaign Deploy button
  const sectorLbl = await kit.label(
    root,
    `${t('stageSelect', { stage: chosenSector })} · ${t(`stage${String(chosenSector).padStart(2, '0')}`)}`,
    { x: leftX + 20, y: 214, size: compact ? 13 : 15, weight: 600, family: SANS, color: PAPER }
  );

  const updateSector = (delta) => {
    chosenSector = clamp(chosenSector + delta, 1, 12);
    app.selectedStage = chosenSector;
    void sectorLbl.set(`${t('stageSelect', { stage: chosenSector })} · ${t(`stage${String(chosenSector).padStart(2, '0')}`)}`);
  };

  const startBtn = await kit.button({
    x: leftX + 18,
    y: 242,
    width: cardW - 168,
    height: 50,
    text: t('start'),
    primary: true,
    onActivate: () => app.go('play', { mode: 'campaign', stage: chosenSector })
  });
  await kit.button({
    x: leftX + cardW - 142,
    y: 242,
    width: 58,
    height: 50,
    small: true,
    text: '◀',
    name: t('prevSector'),
    onActivate: () => updateSector(-1)
  });
  await kit.button({
    x: leftX + cardW - 76,
    y: 242,
    width: 58,
    height: 50,
    small: true,
    text: '▶',
    name: t('nextSector'),
    onActivate: () => updateSector(1)
  });

  // Mode Grid: 3x2 in landscape, 2x3 in narrow portrait so every button is >= 48px tall and wide!
  const cols = compact ? 2 : 3;
  const cellW = Math.floor((cardW - 36 - (cols - 1) * 8) / cols);
  const modes = [
    { label: t('modeBoss'), go: () => app.go('play', { mode: 'boss', stage: 12 }) },
    { label: t('modeCoop'), go: () => app.go('play', { mode: 'coop', stage: chosenSector }) },
    { label: t('modeVersus'), go: () => app.go('play', { mode: 'versus' }) },
    { label: t('modeEndless'), go: () => app.go('play', { mode: 'endless', stage: 5 }) },
    { label: t('modeTrial'), go: () => app.go('play', { mode: 'trial', trial: 1 }) },
    { label: t('settings'), go: () => app.go('settings') }
  ];

  for (let i = 0; i < modes.length; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    await kit.button({
      x: leftX + 18 + col * (cellW + 8),
      y: 304 + row * 54,
      width: cellW,
      height: 48,
      small: true,
      text: modes[i].label,
      onActivate: modes[i].go
    });
  }

  // Quick Language Toggle in bottom strip of command card
  await kit.button({
    x: leftX + 18,
    y: h - 76,
    width: 112,
    height: 46,
    small: true,
    text: getLanguage() === 'zh' ? 'English' : '中文',
    onActivate: () => app.switchLanguage()
  });

  if (!compact) {
    await kit.label(root, t('controlsHint'), {
      x: leftX + 140,
      y: h - 62,
      size: 12,
      family: SANS,
      color: 0xb6c4d8
    });
  }

  return {
    kit,
    recordLbl,
    focusFirst: () => startBtn.focus(false),
    confirm: () => app.go('play', { mode: 'campaign', stage: chosenSector }),
    dispose: () => {
      kit.dispose();
      if (root.parent) root.parent.removeChild(root);
    }
  };
}

/** Settings Screen: Sound switch holds initial keyboard focus so Space toggles SFX immediately in accessibility & automated checks. */
export async function settingsScreen(app) {
  const root = app.game.stage.addChild(app.game.scope.use(new DisplayObjectContainer()));
  const kit = createScreenKit(app.game, app.game.scope, {
    semantics: app.semantics,
    sound: app.sound,
    parent: root,
    prefix: 'settings',
    locale: getLanguage()
  });
  const { w, h } = stageLayout(app);
  const settings = app.save.data.settings;
  app.scene3d?.enterHangar(app.save.data.selectedChassis);

  const px = w < 560 ? 14 : 24;
  const panelW = Math.min(500, w - px * 2);
  kit.panel({ x: px, y: 18, width: panelW, height: h - 36, alpha: 0.92 });

  await kit.label(root, t('settings'), { x: px + 20, y: 34, size: 25, weight: 700, color: 0xffe4a3 });

  const soundSwitch = await kit.toggle({
    x: px + 20,
    y: 84,
    width: panelW - 40,
    text: t('sound'),
    checked: settings.sound,
    onChange: (v) => app.setSetting('sound', v)
  });

  await kit.toggle({
    x: px + 20,
    y: 136,
    width: panelW - 40,
    text: t('music'),
    checked: settings.music ?? true,
    onChange: (v) => app.setSetting('music', v)
  });

  await kit.toggle({
    x: px + 20,
    y: 188,
    width: panelW - 40,
    text: t('reducedMotion'),
    checked: settings.reducedMotion,
    onChange: (v) => app.setSetting('reducedMotion', v)
  });

  await kit.choice({
    x: px + 20,
    y: 266,
    width: panelW - 40,
    height: 46,
    text: t('quality'),
    options: [
      ['auto', t('qAuto')],
      ['low', t('qLow')],
      ['mid', t('qMid')],
      ['high', t('qHigh')]
    ],
    selected: settings.quality ?? 'auto',
    onChange: (v) => app.setSetting('quality', v)
  });

  await kit.choice({
    x: px + 20,
    y: 350,
    width: panelW - 40,
    height: 46,
    text: t('language'),
    options: [
      ['zh', '中文'],
      ['en', 'English']
    ],
    selected: getLanguage(),
    onChange: (lang) => {
      if (lang !== getLanguage()) void app.switchLanguage(lang);
    }
  });

  const doneBtn = await kit.button({
    x: px + 20,
    y: h - 84,
    width: 180,
    height: 48,
    primary: true,
    text: t('done'),
    onActivate: () => app.go('title')
  });

  return {
    kit,
    focusFirst: () => app.game.keyboard?.focus(soundSwitch.id, { visible: false }),
    escape: () => app.go('title'),
    confirm: () => doneBtn.action.enabled && app.go('title'),
    dispose: () => {
      kit.dispose();
      if (root.parent) root.parent.removeChild(root);
    }
  };
}

/** Active 3D Tank Battle Screen + Real-Time Tactical HUD + Multi-Input Controller (Keyboard/Mouse/Gamepad/2P/Touch). */
export async function playScreen(app, options = {}) {
  const root = app.game.stage.addChild(app.game.scope.use(new DisplayObjectContainer()));
  const kit = createScreenKit(app.game, app.game.scope, {
    semantics: app.semantics,
    sound: app.sound,
    parent: root,
    prefix: 'play',
    locale: getLanguage()
  });
  const { w, h } = stageLayout(app);
  const mode = options.mode ?? app.defaultMode ?? 'campaign';
  const stageNum = options.stage ?? app.selectedStage ?? 1;
  const trialNum = options.trial ?? 1;
  const chassis = options.chassis ?? app.save.data.selectedChassis ?? 'bulldog';

  const world = createWorld({
    mode,
    stage: stageNum,
    trial: trialNum,
    chassis,
    seed: app.seed + stageNum * 13,
    autoBot: app.autoBot
  });
  app.notice = null;
  app.world = world;
  app.scene3d?.enterBattle(world);
  app.sound.startMusic(world.isBossStage ? 'boss' : 'battle');

  // Top HUD Bar
  const hudChrome = root.addChild(app.game.scope.use(new Sprite()));
  const drawHudBars = (force = false) => {
    const hero = world.hero;
    const boss = world.tanks.find((unit) => unit.alive && unit.isBoss);
    const key = `${Math.round(hero.hp)}|${Math.round(hero.overdrive)}|${Math.round(hero.subCooldownLeft * 10)}|${Math.round(world.hq?.hp ?? 0)}|${Math.round(boss?.hp ?? 0)}|${boss?.ventOpen}`;
    if (!force && drawHudBars.last === key) return;
    drawHudBars.last = key;

    const g = hudChrome.graphics;
    g.clear();
    // Top command strip
    g.beginFill(0x0b1322, 0.78).drawRoundRect(14, 10, w - 130, 40, 10, 10).endFill();
    g.lineStyle(1.5, AMBER, 0.45).drawRoundRect(14, 10, w - 130, 40, 10, 10).lineStyle(0);

    // Hero Armor bar
    const hpPct = clamp(hero.hp / Math.max(1, hero.maxHp), 0, 1);
    g.beginFill(0x1e293b, 0.95).drawRoundRect(244, 21, 132, 18, 6, 6).endFill();
    g.beginFill(hpPct > 0.35 ? TEAL : RED, 1).drawRoundRect(246, 23, Math.max(4, 128 * hpPct), 14, 5, 5).endFill();

    // Bottom-left Sub-Weapon & Overdrive Ultimate meters
    const subSpec = HERO_TANKS[hero.chassis] ?? HERO_TANKS.bulldog;
    const subPct = 1 - clamp(hero.subCooldownLeft / Math.max(0.1, subSpec.subCooldown), 0, 1);
    const ultPct = clamp(hero.overdrive / 100, 0, 1);

    g.beginFill(0x0b1322, 0.8).drawRoundRect(14, h - 62, 340, 48, 10, 10).endFill();
    g.lineStyle(1.2, 0x4b6584, 0.6).drawRoundRect(14, h - 62, 340, 48, 10, 10).lineStyle(0);

    g.beginFill(0x1e293b, 1).drawRoundRect(24, h - 34, 146, 10, 5, 5).endFill();
    g.beginFill(subPct >= 1 ? 0x38bdf8 : 0x64748b, 1).drawRoundRect(24, h - 34, Math.max(3, 146 * subPct), 10, 5, 5).endFill();

    g.beginFill(0x1e293b, 1).drawRoundRect(190, h - 34, 152, 10, 5, 5).endFill();
    g.beginFill(ultPct >= 1 ? 0xffca28 : 0xf97316, 1).drawRoundRect(190, h - 34, Math.max(3, 152 * ultPct), 10, 5, 5).endFill();

    // Boss Multi-Part Health Bar at top-center!
    if (boss) {
      const bw = Math.min(440, w - 160);
      const bx = (w - bw) / 2;
      const bp = clamp(boss.hp / boss.maxHp, 0, 1);
      g.beginFill(0x140c14, 0.88).drawRoundRect(bx, 56, bw, 32, 8, 8).endFill();
      g.lineStyle(1.5, boss.ventOpen ? 0xffea00 : 0xff5252, 0.85).drawRoundRect(bx, 56, bw, 32, 8, 8).lineStyle(0);
      g.beginFill(boss.ventOpen ? 0xff9100 : 0xd32f2f, 1).drawRoundRect(bx + 6, 74, Math.max(4, (bw - 12) * bp), 9, 4, 4).endFill();
    }
  };

  const sectorTitle = await kit.label(root, t(world.stageNameKey ?? 'stage01'), {
    x: 24,
    y: 21,
    size: 13,
    weight: 700,
    family: SANS,
    color: 0xffe4a3
  });
  const hpLbl = await kit.label(root, '', { x: 252, y: 21, size: 12, weight: 600, family: SANS, color: 0xffffff });
  const starLbl = await kit.label(root, '', { x: 388, y: 20, size: 14, weight: 700, family: SANS, color: 0xffd54f });
  const hqLbl = await kit.label(root, '', { x: 472, y: 20, size: 14, weight: 600, family: SANS, color: 0x7be0ff });
  const enemyLbl = await kit.label(root, '', { x: 580, y: 20, size: 14, weight: 600, family: SANS, color: 0xffab91 });
  const scoreLbl = await kit.label(root, '', { x: 696, y: 20, size: 14, weight: 700, family: SANS, color: PAPER });

  const subLbl = await kit.label(root, '', { x: 24, y: h - 55, size: 12, weight: 600, family: SANS, color: 0x93c5fd });
  const ultLbl = await kit.label(root, '', { x: 190, y: h - 55, size: 12, weight: 700, family: SANS, color: 0xfde047 });
  const bossLbl = await kit.label(root, '', { x: 0, y: 58, width: w, align: 'center', size: 12, weight: 700, family: SANS, color: 0xffcdd2 });
  const calloutLbl = await kit.label(root, '', { x: 0, y: 94, width: w, align: 'center', size: 18, weight: 700, color: 0xffe082 });

  // Pooled 3D-projected floating combat damage numbers (4 slots, created once!)
  const floaters = [];
  for (let i = 0; i < 4; i++) {
    const lbl = await kit.label(root, '', { x: -200, y: -200, size: 16, weight: 700, family: SANS, color: 0xfff59d });
    lbl.display.visible = false;
    floaters.push({ lbl, active: false, wx: 0, wz: 0, age: 0, text: '' });
  }
  let floaterCursor = 0;

  function spawnFloater(wx, wz, words) {
    const f = floaters[floaterCursor++ % floaters.length];
    f.active = true;
    f.wx = wx;
    f.wz = wz;
    f.age = 0;
    if (f.text !== words) {
      f.text = words;
      void f.lbl.set(words);
    }
    f.lbl.display.visible = true;
  }

  let paused = false;
  let pauseLayer = null;
  let pauseKit = null;

  const closePause = () => {
    paused = false;
    pauseKit?.dispose();
    pauseKit = null;
    if (pauseLayer?.parent) pauseLayer.parent.removeChild(pauseLayer);
    pauseLayer = null;
  };

  const openPause = async () => {
    if (paused) return;
    paused = true;
    pauseLayer = app.game.stage.addChild(app.game.scope.use(new DisplayObjectContainer()));
    pauseKit = createScreenKit(app.game, app.game.scope, {
      semantics: app.semantics,
      sound: app.sound,
      parent: pauseLayer,
      prefix: 'pause',
      locale: getLanguage()
    });
    pauseKit.panel({ x: w / 2 - 170, y: h / 2 - 125, width: 340, height: 250, alpha: 0.95 });
    await pauseKit.label(pauseLayer, t('paused'), { x: w / 2 - 170, y: h / 2 - 102, width: 340, align: 'center', size: 24, weight: 700 });
    const resBtn = await pauseKit.button({
      x: w / 2 - 110,
      y: h / 2 - 48,
      width: 220,
      height: 44,
      primary: true,
      text: t('resume'),
      onActivate: closePause
    });
    await pauseKit.button({
      x: w / 2 - 110,
      y: h / 2 + 6,
      width: 220,
      height: 42,
      text: t('retry'),
      onActivate: () => {
        closePause();
        void app.go('play', options);
      }
    });
    await pauseKit.button({
      x: w / 2 - 110,
      y: h / 2 + 58,
      width: 220,
      height: 42,
      text: t('backTitle'),
      onActivate: () => {
        closePause();
        void app.go('title');
      }
    });
    resBtn.focus(false);
    app.semantics.publish();
  };

  await kit.button({
    x: w - 106,
    y: 8,
    width: 92,
    height: 46,
    small: true,
    text: t('pauseBtn'),
    onActivate: () => (paused ? closePause() : openPause())
  });

  // Touch Virtual Controls (mounted only on touch / ?touch=1 devices!)
  const touchState = { moveX: 0, moveZ: 0, fireMain: false, fireSub: false, fireUlt: false };
  const cleanups = [];
  if (app.touch) {
    const pad = root.addChild(app.game.scope.use(new Sprite()));
    const padCx = 94;
    const padCy = h - 134;
    const padR = 54;
    const paintPad = (kx = 0, kz = 0) => {
      const g = pad.graphics;
      g.clear();
      g.lineStyle(2, AMBER, 0.55).beginFill(INK, 0.45).drawCircle(padCx, padCy, padR).endFill();
      g.beginFill(AMBER, 0.85).drawCircle(padCx + kx * 30, padCy + kz * 30, 20).endFill();
    };
    paintPad();

    const fireBtn = await kit.button({
      x: w - 112,
      y: h - 128,
      width: 92,
      height: 64,
      primary: true,
      text: t('touchFire'),
      onActivate: () => {
        touchState.fireMain = true;
      }
    });
    await kit.button({
      x: w - 208,
      y: h - 118,
      width: 86,
      height: 48,
      small: true,
      text: t('touchSub'),
      onActivate: () => {
        touchState.fireSub = true;
      }
    });
    await kit.button({
      x: w - 112,
      y: h - 186,
      width: 92,
      height: 46,
      small: true,
      text: t('touchUlt'),
      onActivate: () => {
        touchState.fireUlt = true;
      }
    });
    void fireBtn;

    let stickPointerId = null;
    const onDown = (e) => {
      const rect = app.overlayCanvas.getBoundingClientRect();
      const sx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * w;
      const sy = ((e.clientY - rect.top) / Math.max(1, rect.height)) * h;
      if (Math.hypot(sx - padCx, sy - padCy) <= padR * 1.45) {
        stickPointerId = e.pointerId;
        const dx = clamp((sx - padCx) / padR, -1, 1);
        const dz = clamp((sy - padCy) / padR, -1, 1);
        touchState.moveX = dx;
        touchState.moveZ = dz;
        paintPad(dx, dz);
      }
    };
    const onMove = (e) => {
      if (e.pointerId !== stickPointerId) return;
      const rect = app.overlayCanvas.getBoundingClientRect();
      const sx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * w;
      const sy = ((e.clientY - rect.top) / Math.max(1, rect.height)) * h;
      const dx = clamp((sx - padCx) / padR, -1, 1);
      const dz = clamp((sy - padCy) / padR, -1, 1);
      touchState.moveX = dx;
      touchState.moveZ = dz;
      paintPad(dx, dz);
    };
    const onUp = (e) => {
      if (e.pointerId !== stickPointerId) return;
      stickPointerId = null;
      touchState.moveX = 0;
      touchState.moveZ = 0;
      paintPad(0, 0);
    };
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    cleanups.push(() => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    });
  }

  // Direct Mouse Aiming + LMB/RMB Combat Triggers + Raw Key Tracking for responsive 2P hotseat & twin-stick!
  const keysDown = new Set();
  const pointerAim = { active: false, clientX: 0, clientY: 0, lmb: false, rmb: false };

  const onKeyDown = (e) => {
    keysDown.add(e.code);
  };
  const onKeyUp = (e) => {
    keysDown.delete(e.code);
  };
  const onPointerMove = (e) => {
    if (e.pointerType === 'touch') return;
    pointerAim.active = true;
    pointerAim.clientX = e.clientX;
    pointerAim.clientY = e.clientY;
  };
  const onMouseDown = (e) => {
    if (e.button === 0 && e.clientY > 58) {
      pointerAim.active = true;
      pointerAim.clientX = e.clientX;
      pointerAim.clientY = e.clientY;
      pointerAim.lmb = true;
    } else if (e.button === 2) {
      pointerAim.rmb = true;
    }
  };
  const onMouseUp = (e) => {
    if (e.button === 0) pointerAim.lmb = false;
    if (e.button === 2) pointerAim.rmb = false;
  };
  const onContext = (e) => e.preventDefault();

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
  window.addEventListener('contextmenu', onContext);
  cleanups.push(() => {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('mousedown', onMouseDown);
    window.removeEventListener('mouseup', onMouseUp);
    window.removeEventListener('contextmenu', onContext);
  });

  let calloutTimer = 0;
  let lastCallout = '';
  const showCallout = (words, dur = 2.0) => {
    calloutTimer = dur;
    if (lastCallout !== words) {
      lastCallout = words;
      void calloutLbl.set(words);
    }
  };

  let hudStrings = {};
  const setCached = (key, lbl, val) => {
    if (hudStrings[key] !== val) {
      hudStrings[key] = val;
      void lbl.set(val);
    }
  };

  function syncHudText() {
    const hero = world.hero;
    setCached('hp', hpLbl, t('hudHp', { hp: Math.ceil(hero.hp), max: hero.maxHp }));
    setCached('star', starLbl, t('hudStar', { stars: hero.stars }));
    if (world.mode === 'trial') {
      setCached('hq', hqLbl, t('hudAmmo', { ammo: world.ammoLeft }));
      setCached('en', enemyLbl, t('hudEnemies', { left: world.barrels.filter((b) => b.alive).length }));
    } else if (world.mode === 'endless') {
      setCached('hq', hqLbl, world.hq ? t('hudHq', { hp: Math.ceil(world.hq.hp) }) : '');
      setCached('en', enemyLbl, t('hudWave', { wave: world.wave }));
    } else {
      setCached('hq', hqLbl, world.hq ? t('hudHq', { hp: Math.ceil(world.hq.hp) }) : '');
      const hostiles = world.tanks.filter((u) => u.alive && u.team === 'enemy').length + world.remainingSpawns;
      setCached('en', enemyLbl, t('hudEnemies', { left: hostiles }));
    }
    setCached('sc', scoreLbl, t('hudScore', { score: world.score }));

    setCached(
      'sub',
      subLbl,
      hero.subCooldownLeft <= 0.05 ? t('hudSubReady') : t('hudSubWait', { sec: hero.subCooldownLeft.toFixed(1) })
    );
    setCached(
      'ult',
      ultLbl,
      hero.overdrive >= 100 ? t('hudUltReady') : t('hudUltCharge', { pct: Math.floor(hero.overdrive) })
    );

    const boss = world.tanks.find((u) => u.alive && u.isBoss);
    if (boss) {
      const words = boss.ventOpen
        ? t('hudBossVent')
        : t('hudBoss', { l: boss.sponsonL?.alive ? 'ON' : 'OFF', r: boss.sponsonR?.alive ? 'ON' : 'OFF' });
      setCached('boss', bossLbl, words);
    } else {
      setCached('boss', bossLbl, '');
    }
    drawHudBars();
  }
  syncHudText();

  const projectedPt = { x: 0, y: 0, z: 0, visible: false };
  let endingTriggered = false;

  function buildPlayerCommands() {
    if (world.autoBotP1) return undefined;
    const twoPlayers = world.mode === 'coop' || world.mode === 'versus';

    // Player 1 movement: WASD (+ Arrow keys when solo!) + InputActions/Gamepad + Touch stick
    let p1x = app.actions.value('walkX') + touchState.moveX;
    let p1z = app.actions.value('walkY') + touchState.moveZ;
    if (!twoPlayers) {
      if (keysDown.has('KeyD') || keysDown.has('ArrowRight')) p1x = 1;
      else if (keysDown.has('KeyA') || keysDown.has('ArrowLeft')) p1x = -1;
      if (keysDown.has('KeyS') || keysDown.has('ArrowDown')) p1z = 1;
      else if (keysDown.has('KeyW') || keysDown.has('ArrowUp')) p1z = -1;
    }
    if (twoPlayers) {
      // Reserve Arrow keys / IJKL exclusively for Player 2 in 2P modes!
      p1x = (keysDown.has('KeyD') ? 1 : 0) - (keysDown.has('KeyA') ? 1 : 0);
      p1z = (keysDown.has('KeyS') ? 1 : 0) - (keysDown.has('KeyW') ? 1 : 0);
    }

    let p1Aim = null;
    if (pointerAim.active && app.scene3d && world.hero) {
      const hit = app.scene3d.screenToBattlePlane(pointerAim.clientX, pointerAim.clientY);
      if (hit) p1Aim = Math.atan2(hit.z - world.hero.z, hit.x - world.hero.x);
    } else if (app.touch && world.hero) {
      // Touch smart auto-aim toward closest visible hostile or barrel
      const hostiles = [
        ...world.tanks.filter((u) => u.alive && u.team !== 'ally'),
        ...world.barrels.filter((b) => b.alive)
      ];
      if (hostiles.length > 0) {
        hostiles.sort((a, b) => Math.hypot(a.x - world.hero.x, a.z - world.hero.z) - Math.hypot(b.x - world.hero.x, b.z - world.hero.z));
        p1Aim = Math.atan2(hostiles[0].z - world.hero.z, hostiles[0].x - world.hero.x);
      }
    }

    const p1Cmd = {
      slot: 'p1',
      moveX: clamp(p1x, -1, 1),
      moveZ: clamp(p1z, -1, 1),
      aimAngle: p1Aim,
      fireMain: Boolean(pointerAim.lmb || keysDown.has('Space') || keysDown.has('KeyJ') && !twoPlayers || touchState.fireMain),
      fireSub: Boolean(pointerAim.rmb || keysDown.has('KeyE') || keysDown.has('ShiftLeft') || touchState.fireSub),
      fireUlt: Boolean(keysDown.has('KeyQ') || touchState.fireUlt)
    };
    touchState.fireMain = false;
    touchState.fireSub = false;
    touchState.fireUlt = false;

    const cmds = [p1Cmd];
    if (twoPlayers && world.player2) {
      const p2x = (keysDown.has('ArrowRight') || keysDown.has('KeyL') ? 1 : 0) - (keysDown.has('ArrowLeft') || keysDown.has('KeyJ') ? 1 : 0);
      const p2z = (keysDown.has('ArrowDown') || keysDown.has('KeyK') ? 1 : 0) - (keysDown.has('ArrowUp') || keysDown.has('KeyI') ? 1 : 0);
      cmds.push({
        slot: 'p2',
        moveX: p2x,
        moveZ: p2z,
        aimAngle: Math.hypot(p2x, p2z) > 0.1 ? Math.atan2(p2z, p2x) : null,
        fireMain: keysDown.has('KeyU') || keysDown.has('Enter') || keysDown.has('Numpad1'),
        fireSub: keysDown.has('KeyO') || keysDown.has('Numpad2'),
        fireUlt: keysDown.has('KeyP') || keysDown.has('Numpad3')
      });
    }
    return cmds;
  }

  return {
    kit,
    sectorTitle,
    pause: () => {
      if (!paused) void openPause();
    },
    escape: () => (paused ? closePause() : openPause()),
    update(dt) {
      if (paused) return;
      const cmds = buildPlayerCommands();
      const events = stepWorld(world, dt, cmds);

      for (const ev of events) {
        if (ev.kind === 'fire') {
          if (ev.chassis === 'phantom') app.sound.play('railgun', { volume: ev.team === 'ally' ? 0.85 : 0.45 });
          else if (ev.chassis === 'mammoth' || ev.chassis === 'anvil') app.sound.play('heavyCannon', { volume: 0.9 });
          else app.sound.play('cannon', { volume: ev.team === 'ally' ? 0.8 : 0.45 });
        } else if (ev.kind === 'ricochet') {
          app.sound.play('ricochet', { volume: 0.78, rate: 0.95 + (ev.bounce ?? 1) * 0.12 });
        } else if (ev.kind === 'brickShatter' || ev.kind === 'steelBreak') {
          app.sound.play('brickBreak', { volume: 0.65 });
        } else if (ev.kind === 'explosion' || ev.kind === 'barrelExplode' || ev.kind === 'tankDestroy' || ev.kind === 'bossDestroy') {
          app.sound.play('explode', { volume: ev.isBoss ? 1.0 : 0.82 });
        } else if (ev.kind === 'powerupPickup') {
          app.sound.play('powerup', { volume: 0.9 });
          showCallout(t(`pow_${ev.powerKind}`), 2.4);
        } else if (ev.kind === 'ultCast') {
          app.sound.play('ult', { volume: 0.95 });
        } else if (ev.kind === 'bossPartBreak') {
          app.sound.play('explode', { volume: 0.95 });
          showCallout(t('calloutBossPart'), 2.5);
        } else if (ev.kind === 'hqHit') {
          showCallout(t('calloutHqAlert'), 2.0);
        } else if (ev.kind === 'tankHit') {
          spawnFloater(ev.x, ev.z, ev.crit ? `${ev.damage}!` : `${ev.damage}`);
          if (ev.bankShot) showCallout(t('calloutBank'), 1.6);
        }
      }

      if (calloutTimer > 0) {
        calloutTimer -= dt;
        if (calloutTimer <= 0) setCached('callout', calloutLbl, '');
      }

      // Update projected 3D -> 2D floating damage numbers
      if (app.scene3d) {
        for (const f of floaters) {
          if (!f.active) continue;
          f.age += dt;
          if (f.age >= 0.75) {
            f.active = false;
            f.lbl.display.visible = false;
            continue;
          }
          projectToViewport3D(app.scene3d.camera, [f.wx, 1.1 + f.age * 1.4, f.wz], w, h, projectedPt);
          f.lbl.display.x = projectedPt.x - 14;
          f.lbl.display.y = projectedPt.y - 12;
          f.lbl.display.alpha = 1 - f.age / 0.75;
        }
      }

      syncHudText();

      if (world.outcome !== 'playing' && !endingTriggered) {
        endingTriggered = true;
        if (world.outcome === 'victory') app.sound.play('victory');
        let isNewBest = false;
        const kept = app.save.update((data) => {
          isNewBest = recordBattleResult(data, {
            victory: world.outcome === 'victory',
            mode: world.mode,
            stage: world.stageNumber,
            score: world.score,
            wave: world.wave,
            seconds: world.time,
            isBoss: world.isBossStage
          });
        });
        if (!kept) app.notice = t('saveRefused');
        void app.go('end', {
          world,
          playOptions: options,
          isNewBest
        });
      }
    },
    dispose() {
      closePause();
      for (const fn of cleanups) fn();
      kit.dispose();
      if (root.parent) root.parent.removeChild(root);
    }
  };
}

/** Post-Battle Tactical Debrief Screen (Victory / Defeat / Next Sector / Replay). */
export async function endScreen(app, { world, playOptions = {}, isNewBest = false } = {}) {
  const root = app.game.stage.addChild(app.game.scope.use(new DisplayObjectContainer()));
  const kit = createScreenKit(app.game, app.game.scope, {
    semantics: app.semantics,
    sound: app.sound,
    parent: root,
    prefix: 'end',
    locale: getLanguage()
  });
  const { w, h } = stageLayout(app);
  const victory = world?.outcome === 'victory';

  const panelW = Math.min(540, w - 48);
  const px = (w - panelW) / 2;
  const py = Math.max(36, (h - 330) / 2);
  kit.panel({ x: px, y: py, width: panelW, height: 320, alpha: 0.94 });

  const headline =
    world?.mode === 'versus'
      ? world.winnerSlot === 'p1'
        ? t('p1Wins')
        : t('p2Wins')
      : victory
        ? t('victoryTitle')
        : t('defeatTitle');

  await kit.label(root, headline, {
    x: px,
    y: py + 32,
    width: panelW,
    align: 'center',
    size: 28,
    weight: 700,
    color: victory ? 0xffe082 : 0xff8a80
  });

  if (isNewBest) {
    await kit.label(root, t('newBestBanner'), {
      x: px,
      y: py + 76,
      width: panelW,
      align: 'center',
      size: 16,
      weight: 700,
      family: SANS,
      color: 0x69f0ae
    });
  }

  await kit.label(
    root,
    t('summaryStats', {
      score: world?.score ?? 0,
      kills: world?.kills ?? 0,
      bank: world?.ricochetHits ?? 0,
      bricks: world?.bricksDestroyed ?? 0,
      time: (world?.time ?? 0).toFixed(1)
    }),
    {
      x: px + 18,
      y: py + 118,
      width: panelW - 36,
      align: 'center',
      size: 14,
      family: SANS,
      color: PAPER
    }
  );

  const canAdvance = victory && (world?.mode === 'campaign' || world?.mode === 'coop') && (world?.stageNumber ?? 1) < 12;
  const canAdvanceTrial = victory && world?.mode === 'trial' && (world?.stageNumber ?? 1) < 3;

  const primaryBtn = await kit.button({
    x: px + 44,
    y: py + 216,
    width: (panelW - 108) / 2,
    height: 48,
    primary: true,
    text: canAdvance || canAdvanceTrial ? t('nextStage') : t('retry'),
    onActivate: () => {
      if (canAdvance) {
        app.selectedStage = world.stageNumber + 1;
        return app.go('play', { ...playOptions, stage: world.stageNumber + 1 });
      }
      if (canAdvanceTrial) {
        return app.go('play', { ...playOptions, trial: world.stageNumber + 1 });
      }
      return app.go('play', playOptions);
    }
  });

  await kit.button({
    x: px + 64 + (panelW - 108) / 2,
    y: py + 216,
    width: (panelW - 108) / 2,
    height: 48,
    text: t('backTitle'),
    onActivate: () => app.go('title')
  });

  return {
    kit,
    focusFirst: () => primaryBtn.focus(false),
    escape: () => app.go('title'),
    confirm: () => primaryBtn.action.enabled && (primaryBtn.action.press(), primaryBtn.action.release()),
    dispose: () => {
      kit.dispose();
      if (root.parent) root.parent.removeChild(root);
    }
  };
}
