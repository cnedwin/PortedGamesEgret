// 双语 2D 战术叠加界面（主界面 3D 机库选车与模式台、战术设置页、战斗实时 HUD + 触屏虚拟双摇杆、胜负战报结算页）。
// 严格执行按需挂载与原地更新：不同界面切换彻底卸载旧节点，战斗中所有标签与血条仅初始化一次，杜绝 FRAME_BUDGET_EXCEEDED。
// Egret 7.5.0 2D overlay screens: Hangar Title, Settings, Combat HUD + Touch Pads, Pause Modal, and Battle Summary.

import { mountBadge, cut } from './ui/emblems.mjs';
import { DisplayObjectContainer, Sprite } from '@egret/engine';
import { projectToViewport3D } from '@egret/engine/world3d';
import { getLanguage, t } from './i18n.mjs';
import { medalTotal, recordBattleResult } from './saves.mjs';
import { countMedals, earnedMedals, sectorOrder } from './sim/campaign.mjs';
import { createTargeting, mountArmorReadout } from './ui/targeting.mjs';
import { brief, hangarMedals, missionHud, missionReport } from './ui/mission.mjs';
import { HERO_ORDER, HERO_TANKS, effectiveWeaponStats } from './sim/catalog.mjs';
import { clamp } from './sim/rng.mjs';
import { createWorld, stepWorld } from './sim/world.mjs';
import { AMBER, INK, PAPER, RED, SANS, TEAL, createScreenKit } from './ui/kit.mjs';

const combatCues = new Set(['shieldBlock', 'armorPop', 'steelBreak', 'bossVentOpen', 'bossPartBreak', 'hqHit',
  'ramBoost', 'phaseDash', 'mineDrop', 'barrelDeploy', 'waveAdvance', 'bossSpawn', 'allyRespawn']);

function stageLayout(app) {
  const screen = app.game.screen ?? { width: app.stage.width, height: app.stage.height };
  return {
    w: screen.width,
    h: screen.height
  };
}

/** Title & 3D Hangar Chassis Selection Screen: left command deck leaves right stage clear for the live 3D rotating tank! */
export async function titleScreen(app) {
  app.sound.stopMusic();
  const scope = app.game.engine.createScope();
  const root = app.game.stage.addChild(scope.use(new DisplayObjectContainer()));
  const kit = createScreenKit(app.game, scope, {
    semantics: app.semantics,
    sound: app.sound,
    parent: root,
    prefix: 'title',
    locale: getLanguage()
  });
  const { w, h } = stageLayout(app);
  const data = app.save.data;
  let chosenSector = clamp(Number.isInteger(app.selectedStage) ? app.selectedStage : data.unlockedStage, 1, 12);
  app.selectedStage = chosenSector;

  app.scene3d?.enterHangar(data.selectedChassis);

  const compact = h > w;
  const wideTouch = !compact && app.touch && w > 1250;
  const cardW = compact ? Math.min(440, w - 32) : wideTouch ? 408 : 340;
  const left = compact ? (w - cardW) / 2 : Math.max(30, w*0.195 - cardW/2);
  const top = compact ? h - 329 : Math.max(156, (h - 236) / 2);
  const railW = compact ? cardW : Math.min((w * 0.7 - cardW - 45) * 2, w*0.6-36, 530);
  const railX = compact ? left : w * 0.7 - railW / 2;
  const railY = compact ? top - 65 : h - 69;
  const backdrop = root.addChild(scope.use(new Sprite())).graphics;
  function shade(x1,y1,x2,y2,alpha) {
    backdrop.beginLinearGradientFill(x1,y1,x2,y2,[
      {offset: 0, color: 0x060c15, alpha},
      {offset: 0.51, color: 0x091525, alpha: alpha*0.91},
      {offset: 1, color: 0x0a1320, alpha: 0}
    ]).drawRect(0,0,w,h).endFill();
  }
  if (compact) shade(0,h-235,0,railY-95,1);
  else {
    shade(0,0,left+462,65,0.99);
    shade(0,h,0,h-146,0.97);
    backdrop.beginFill(AMBER).drawRect(left-30,top+63,5,54).endFill();
  }
  await mountBadge(app.game,root,kit,left-5,compact ? 10 : top - 142,compact ? cardW-82 : Math.min(372,cardW + 14));
  const recordText = () => {
    if (app.notice) return app.notice;
    if (!data.plays) return t('noRecord');
    const best = data.sectors[chosenSector - 1].best;
    return t(best ? 'sectorRecord' : 'campaignRecord', {
      score: data.bestScore, stage: data.unlockedStage, total: medalTotal(data), best: best.toFixed(1)
    });
  };
  const recordLbl = await kit.label(root, recordText(), {
    x: left, y: compact ? h-36 : top-35, size: wideTouch ? 18 : 14, maxWidth: cardW, color: app.notice ? 0xffb49a : 0xc0d3e4
  });

  // Keep the live preview and its four-way selector in the same field of view.
  const chassisDesc = await kit.label(root, t('hero_' + data.selectedChassis + '_desc'), {
    x: railX, y: railY-28, width: railW, align: 'center', size: compact ? 13 : wideTouch ? 19 : 15, color: 0xffe2a2
  });
  await kit.choice({
    x: railX, y: railY, width: railW, height: 48,
    options: HERO_ORDER.map((id) => [id, t('hero_' + id + (compact ? '_short' : ''))]), selected: data.selectedChassis,
    onChange: (chassisId) => {
      app.save.update((d) => { d.selectedChassis = chassisId; });
      app.scene3d?.enterHangar(chassisId);
      void chassisDesc.set(t('hero_' + chassisId + '_desc'));
    }
  });

  const stageName = () => t('stage' + String(chosenSector).padStart(2, '0'));
  backdrop.beginFill(0x07101e,0.86).drawRect(left+46,top,cardW-92,48).endFill();
  const drawMedals = hangarMedals(root, scope, left+63, top+14);
  drawMedals(data.sectors[chosenSector - 1].medals);
  const sectorLbl = await kit.label(root, stageName(), {
    x: left+111, y: top+2, width: cardW-169, align: 'center', size: wideTouch ? 19 : 17, weight: 800, color: PAPER
  });
  const orderLbl = await kit.label(root, brief(sectorOrder(chosenSector)), {
    x: left+55, y: top+25, width: cardW-110, align: 'center', size: wideTouch ? 16 : 14, color: 0xffdb81
  });
  const updateSector = (delta) => {
    chosenSector = clamp(chosenSector + delta, 1, 12);
    app.selectedStage = chosenSector;
    void sectorLbl.set(stageName());
    drawMedals(data.sectors[chosenSector - 1].medals);
    void orderLbl.set(brief(sectorOrder(chosenSector)));
    void recordLbl.set(recordText());
  };
  const startBtn = await kit.button({
    x: left, y: top+59, width: cardW, height: 58, text: t('start'), icon: 'go', primary: true,
    onActivate: () => app.go('play', { mode: 'campaign', stage: chosenSector })
  });
  for(const dir of [-1,1]) {
    await kit.button({
      x: dir < 0 ? left : left+cardW-50, y: top, width: 50, height: 48, small: true,
      text: dir < 0 ? '◀' : '▶', name: t(dir < 0 ? 'prevSector' : 'nextSector'),
      onActivate: () => updateSector(dir)
    });
  }

  const modes = [
    ['modeBoss', { mode: 'boss', stage: 12 }], ['modeCoop', { mode: 'coop' }],
    ['modeVersus', { mode: 'versus' }], ['modeEndless', { mode: 'endless', stage: 5 }],
    ['modeTrial', { mode: 'trial', trial: 1 }], ['settings', null]
  ];
  const half = (cardW - 10) / 2;
  for (const [i,[icon, opts]] of modes.entries()) {
    await kit.button({
      x: left+(i%2)*(half+10), y: top+130+Math.floor(i/2)*55, width: half, height: 47, small: true,
      icon, size: wideTouch ? 20 : 16, text: t(icon), onActivate: () => opts ? app.go('play', opts.mode === 'coop' ? {...opts, stage: chosenSector} : opts) : app.go('settings')
    });
  }

  await kit.button({
    x: w-(compact ? 102 : 133), y: 22, width: compact ? 88 : 108, height: 44, small: true,
    text: t('switchLanguage'), onActivate: () => app.switchLanguage()
  });
  if (!compact || app.touch) {
    await kit.label(root, t(app.touch ? 'touchHint' : 'controlsHint'), {
      x: left, y: compact ? h-19 : top+316, size: wideTouch ? 20 : 14, maxWidth: cardW, color: 0xb9d1e5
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
  const scope = app.game.engine.createScope();
  const root = app.game.stage.addChild(scope.use(new DisplayObjectContainer()));
  const kit = createScreenKit(app.game, scope, {
    semantics: app.semantics,
    sound: app.sound,
    parent: root,
    prefix: 'settings',
    locale: getLanguage()
  });
  const { w, h } = stageLayout(app);
  const settings = app.save.data.settings;
  app.scene3d?.enterHangar(app.save.data.selectedChassis);

  const panelW = Math.min(404, w - 32);
  const px = w < 740 ? (w - panelW)/2 : Math.max(24, w*0.2-panelW/2);
  const slideY = (h-540)/2;
  kit.panel({ x: px, y: slideY + 18, width: panelW, height: 504, alpha: 0.92 });

  await kit.label(root, t('settings'), { x: px + 20, y: slideY + 34, size: 25, weight: 700, color: 0xffe4a3 });

  const soundSwitch = await kit.toggle({
    x: px + 20,
    y: slideY + 84,
    width: panelW - 40,
    text: t('sound'),
    checked: settings.sound,
    onChange: (v) => app.setSetting('sound', v)
  });

  await kit.toggle({
    x: px + 20,
    y: slideY + 136,
    width: panelW - 40,
    text: t('music'),
    checked: settings.music ?? true,
    onChange: (v) => app.setSetting('music', v)
  });

  await kit.toggle({
    x: px + 20,
    y: slideY + 188,
    width: panelW - 40,
    text: t('reducedMotion'),
    checked: settings.reducedMotion,
    onChange: (v) => app.setSetting('reducedMotion', v)
  });

  await kit.choice({
    x: px + 20,
    y: slideY + 266,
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
    y: slideY + 350,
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
    y: slideY + 436,
    width: panelW - 40,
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
export async function playScreen(app, options = {}, resume) {
  const scope = app.game.engine.createScope();
  const root = app.game.stage.addChild(scope.use(new DisplayObjectContainer()));
  const kit = createScreenKit(app.game, scope, {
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

  const world = resume?.world ?? createWorld({
    mode,
    stage: stageNum,
    trial: trialNum,
    chassis,
    seed: app.seed + stageNum * 13,
    autoBot: app.autoBot
  });
  app.notice = null;
  app.world = world;
  if (!resume?.world) {
    app.scene3d?.enterBattle(world);
    app.sound.startMusic(world.isBossStage ? 'boss' : 'battle');
    if (world.isBossStage) app.sound.play('bossSpawn');
  }

  // Use a second instrument row on narrow stages so the armor plate, wave and score stay legible.
  const compact = w < 840;
  const wideTouch = app.touch && w > 1250;
  const minTap = app.touch ? Math.ceil(44 / app.overlay.box.scale) : 0;
  const edge = 12;
  const hudWidth = w - 128;
  const armorX = compact ? edge + 10 : edge + hudWidth * 0.259;
  const armorW = compact ? Math.min(170, hudWidth * 0.61) : hudWidth * 0.184;
  const armorY = compact ? 63 : 14;
  const metricsX = compact ? edge : edge + hudWidth * 0.552;
  const metricsW = compact ? w - 2*edge : hudWidth * 0.448;
  const metricsY = compact ? 106 : 8;
  const bossY = compact ? world.mission ? 190 : 156 : 60;
  const bossW = Math.min(446,w-2*edge);
  const bossX = (w-bossW)/2;
  const metersX = compact ? w/2 - 170 : edge;
  const hullBars = [world.hero,world.player2].filter(Boolean).map(tank =>
    mountArmorReadout(root, scope, tank, w, h, app.overlay.box.scale));
  const hudChrome = root.addChild(scope.use(new Sprite()));
  const drawHudBars = (force = false) => {
    const hero = world.hero;
    const boss = world.tanks.find((unit) => unit.alive && unit.isBoss);
    const key = `${Math.round(hero.hp)}|${Math.round(hero.overdrive)}|${Math.round(hero.subCooldownLeft * 10)}|${Math.round(world.hq?.hp ?? 0)}|${Math.round(boss?.hp ?? 0)}|${boss?.ventOpen}`;
    if (!force && drawHudBars.last === key) return;
    drawHudBars.last = key;
    const g = hudChrome.graphics;
    g.clear();
    function plate(x,y,width,height,trim) {
      g.lineStyle(1.4,0x53697e).beginFill(0x071321,0.92);
      cut(g,x,y,width,height).endFill().lineStyle(0);
      g.beginFill(trim).drawRect(x+12,y,width*0.21,3).endFill();
    }
    function gauge(x,y,width,height,ratio,color,steps) {
      g.beginFill(0x304055).drawRect(x,y,width,height).endFill();
      if (ratio > 0) g.beginFill(color).drawRect(x,y,width*ratio,height).endFill();
      g.lineStyle(1.5,INK,0.8);
      for (let i=1;i<steps;i++) {
        const px = x+width*i/steps;
        g.moveTo(px,y).lineTo(px,y+height);
      }
      g.lineStyle(0);
    }
    plate(edge,8,hudWidth,44,AMBER);
    if (compact) {
      plate(edge,57,w-2*edge,44,TEAL);
      plate(metricsX,metricsY,metricsW,42,0x85bfc9);
    }
    const hpPct = clamp(hero.hp/Math.max(1,hero.maxHp),0,1);
    gauge(armorX,armorY+24,armorW,7,hpPct,hpPct > 0.35 ? 0x39e2cc : 0xff5252,10);
    for(const j of [0,1,2]) {
      if (!j && compact) continue;
      g.beginFill(0x4e647d).drawRect(metricsX+metricsW*j*0.306,metricsY+11,1,22).endFill();
    }

    const subSpec = HERO_TANKS[hero.chassis] ?? HERO_TANKS.bulldog;
    const subPct = 1 - clamp(hero.subCooldownLeft / Math.max(0.1, subSpec.subCooldown), 0, 1);
    const ultPct = clamp(hero.overdrive / 100, 0, 1);
    plate(metersX,h-60,340,48,0x61d6fb);
    gauge(metersX+12,h-30,148,8,subPct,subPct>=1?0x50ceff:0x9fb9d4,5);
    gauge(metersX+178,h-30,150,8,ultPct,ultPct>=1?0xffda46:0xff9139,10);
    if (boss) {
      const color = boss.ventOpen ? 0xffb820 : 0xff5546;
      plate(bossX,bossY,bossW,41,color);
      gauge(bossX+9,bossY+27,bossW-18,8,clamp(boss.hp/boss.maxHp,0,1),color,12);
    }
  };

  const hudText = (x,y,width,color,size=15,text='') => kit.label(root,text,{
    x,y: wideTouch ? y-2 : y,width,align:'center',size: wideTouch ? size + 4 : size,weight:800,color
  });
  const sectorTitle = await hudText(edge+6,20,compact ? hudWidth-12 : hudWidth*0.249-12,AMBER,15,t(world.stageNameKey ?? 'stage01'));
  const hpLbl = await hudText(armorX,armorY+1,armorW,PAPER,14);
  const starLbl = await hudText(armorX+armorW+6,armorY+6,compact?w-armorX-armorW-edge-10:hudWidth*0.105-6,0xffcf57);
  const hqLbl = await hudText(metricsX+5,metricsY+12,metricsW*0.306-10,0x77eaff);
  const enemyLbl = await hudText(metricsX+metricsW*0.306+5,metricsY+12,metricsW*0.306-10,0xff9784);
  const scoreLbl = await hudText(metricsX+metricsW*0.612+5,metricsY+12,metricsW*0.388-10,PAPER);
  const subLbl = await hudText(metersX+12,h-54,148,0x85ddff,13);
  const ultLbl = await hudText(metersX+178,h-54,150,0xffdb68,13);
  const bossLbl = await hudText(bossX+8,bossY+5,bossW-16,0xffded8,14);
  const calloutLbl = await hudText(12,bossY+(world.isBossStage ? 47 : 5),w-24,0xffda6a,18);
  // Keep the upper spawn lanes visible. On touch screens the space below
  // belongs to weapons, while on desktop the right of the gauges is clear.
  const dockOrders = !compact && !app.touch;
  const orderWidth = compact ? w-2*edge : wideTouch ? 390 : dockOrders ? 262 : Math.min(250, bossX-edge-4);
  const updateMission = world.mission ? await missionHud(root, scope, kit, world.mission,
    dockOrders ? w-orderWidth-edge : edge, dockOrders ? h-52 : compact ? 154 : 56, orderWidth, wideTouch) : null;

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
    app.touches?.clear();
    if (paused) app.sound.setPaused?.(false);
    paused = false;
    for (const button of weapons) button.setEnabled(true);
    pauseKit?.dispose();
    pauseKit = null;
    if (pauseLayer?.parent) pauseLayer.parent.removeChild(pauseLayer);
    pauseLayer = null;
  };

  const openPause = async () => {
    if (paused) return;
    paused = true;
    app.sound.setPaused?.(true);
    clearInput();
    const pauseScope = app.game.engine.createScope();
    pauseLayer = app.game.stage.addChild(pauseScope.use(new DisplayObjectContainer()));
    pauseKit = createScreenKit(app.game, pauseScope, {
      semantics: app.semantics,
      sound: app.sound,
      parent: pauseLayer,
      prefix: 'pause',
      locale: getLanguage()
    });
    const shade = pauseLayer.addChild(pauseScope.use(new Sprite()));
    shade.graphics.beginFill(0x06101c,0.57).drawRect(0,0,w,h).endFill();
    if (app.touch) {
      const scale = Math.min((h - 12) / 250, (w - 10) / 340, Math.max(1, 1.06 / app.overlay.box.scale));
      pauseLayer.scaleX = pauseLayer.scaleY = scale;
      pauseLayer.x = w * (1 - scale) / 2;
      pauseLayer.y = h * (1 - scale) / 2;
    }
    pauseKit.panel({ x: w / 2 - 170, y: h / 2 - 125, width: 340, height: 250, alpha: 0.95 });
    await pauseKit.label(pauseLayer, t('paused'), { x: w / 2 - 170, y: h / 2 - 111, width: 340, align: 'center', size: 24, weight: 700 });
    if (app.touch) {
      await pauseKit.label(pauseLayer, t('aimTip'), {
        x: w / 2 - 156, y: h / 2 - 75, width: 312, size: 16, align: 'center', color: 0xffda78
      });
    }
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
      height: 44,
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
      height: 44,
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
    height: Math.max(46, Math.min(minTap, compact ? 48 : 92)),
    small: true,
    text: t('pauseBtn'),
    onActivate: () => (paused ? closePause() : openPause())
  });

  // Touch Virtual Controls (mounted only on touch / ?touch=1 devices!)
  const touchState = { moveX: 0, moveZ: 0, fireMain: false, fireSub: false, fireUlt: false };
  const cleanups = [];
  const weapons = [];
  let fireControl;
  let showReload;
  let sampledHold = false;
  let releaseStick;
  let stickPointerId = null;
  const targeting = app.touch ? createTargeting(app, world, root, scope, w, h, resume?.locked) : null;
  if (app.touch) {
    const pad = root.addChild(scope.use(new Sprite()));
    const padCx = compact ? 79 : wideTouch ? 112 : 94;
    const padCy = h - (wideTouch ? 158 : 137);
    const padR = wideTouch ? 76 : 54;
    const paintPad = (kx = 0, kz = 0) => {
      const g = pad.graphics;
      g.clear();
      g.lineStyle(2, 0x89d5ed, 0.7).beginFill(INK, 0.65).drawCircle(padCx, padCy, padR).endFill();
      g.lineStyle(1.5,0x81aec8,0.6).drawCircle(padCx,padCy,padR-10);
      for (const dir of [-1,1]) {
        g.moveTo(padCx,padCy+dir*(padR-18)).lineTo(padCx,padCy+dir*(padR+3));
        g.moveTo(padCx+dir*(padR-18),padCy).lineTo(padCx+dir*(padR+3),padCy);
      }
      g.lineStyle(2,0xffde8b).beginFill(AMBER, 0.9).drawCircle(padCx + kx * padR*0.55, padCy + kz * padR*0.55, padR*0.38).endFill();
    };
    paintPad();

    const fireHeight = Math.max(wideTouch ? 86 : 64, Math.min(92, minTap));
    const fireY = h - 71 - fireHeight;
    const sideHeight = Math.min(92, Math.max(wideTouch ? 66 : 48, minTap));
    const fireBtn = await kit.button({
      x: w - (wideTouch ? 146 : 112),
      y: fireY,
      width: wideTouch ? 126 : 92,
      height: fireHeight,
      primary: true,
      text: t('touchFire'),
      onActivate: () => {
        // A quick tap can begin and end between ticks. A sampled hold already fired.
        if (!sampledHold) touchState.fireMain = true;
        sampledHold = false;
      }
    });
    const subBtn = await kit.button({
      x: w - (wideTouch ? 266 : 208),
      y: fireY + (fireHeight - sideHeight) / 2,
      width: wideTouch ? 108 : 86,
      height: sideHeight,
      size: wideTouch ? 22 : 16,
      small: true,
      text: t('touchSub'),
      onActivate: () => {
        touchState.fireSub = true;
      }
    });
    const ultBtn = await kit.button({
      x: w - (wideTouch ? 146 : 112),
      y: fireY - sideHeight - 10,
      width: wideTouch ? 126 : 92,
      height: sideHeight,
      size: wideTouch ? 22 : 16,
      small: true,
      text: t('touchUlt'),
      onActivate: () => {
        touchState.fireUlt = true;
      }
    });
    weapons.push(fireBtn, subBtn, ultBtn);
    fireControl = fireBtn.action;

    // Keep the targeting state and spare hulls in the thumb area. The thin
    // unframed readout leaves the actual fire controls visually distinct.
    const x = subBtn.root.x, width = subBtn.face.hitArea.width;
    const cy = ultBtn.root.y + sideHeight/2;
    const gap = wideTouch ? 14 : 10;
    const readout = root.addChild(scope.use(new Sprite())).graphics;
    const half = (world.hq ? gap : 0) + (wideTouch ? 18 : 13);
    readout.beginFill(0x071321, 0.76);
    cut(readout, x+2, cy-half, width-4, 2*half, 6).endFill();
    const aimLabel = await hudText(x, cy-(world.hq ? gap : 0)-9, width, 0xffdb72, 15);
    const reserves = world.hq ? await hudText(x, cy+gap-8, width, 0xc4eaff, 13) : null;
    const ready = ultBtn.root.addChild(scope.use(new Sprite()));
    const accent = ready.graphics;
    accent.lineStyle(3, 0xffdc4e);
    cut(accent, 1, 1, ultBtn.face.hitArea.width-2, sideHeight-2, 8).lineStyle(0);

    // The barrel still reloads between manual taps. Scale a single strip
    // using the simulation's timer, without queuing a shot after release.
    const track = fireBtn.root.addChild(scope.use(new Sprite()));
    const fill = track.addChild(scope.use(new Sprite()));
    const length = fireBtn.face.hitArea.width - 26;
    track.x = 13;
    track.y = fireHeight - 13;
    track.graphics.beginFill(0x694326).drawRect(0, 0, length, 6).endFill();
    fill.graphics.beginFill(0x8cfff2).drawRect(0, 0, length, 6).endFill();
    let reload = effectiveWeaponStats(world.hero).reload;
    let remaining = world.hero.reloadLeft;
    showReload = hero => {
      setCached('aim', aimLabel, t(targeting.locked ? 'aimLocked' : 'aimAuto'));
      if (reserves) setCached('reserves', reserves, t('reserves', { n: world.playerLives }));
      ready.visible = hero.overdrive >= 100;
      if (ready.visible) ready.alpha = app.reducedMotion ? 1 : 0.8 + Math.cos(world.time*6)*0.2;
      if (hero.reloadLeft > remaining) reload = effectiveWeaponStats(hero).reload;
      remaining = hero.reloadLeft;
      track.visible = remaining > 0;
      if (track.visible) fill.scaleX = clamp(1 - remaining / reload, 0.001, 1);
    };

    const onDown = (e) => {
      if (paused || e.pointerType !== 'touch') return;
      const rect = app.overlayCanvas.getBoundingClientRect();
      const sx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * w;
      const sy = ((e.clientY - rect.top) / Math.max(1, rect.height)) * h;
      if (Math.hypot(sx - padCx, sy - padCy) <= padR * 1.45) {
        if (stickPointerId !== null) return;
        stickPointerId = e.pointerId;
        const dx = clamp((sx - padCx) / padR, -1, 1);
        const dz = clamp((sy - padCy) / padR, -1, 1);
        touchState.moveX = dx;
        touchState.moveZ = dz;
        paintPad(dx, dz);
      } else if (sy > (compact ? 148 : 52) && sy < h - 60) {
        // Button touches stop in capture. A separate contact can aim while
        // steering, without becoming a weapon press or stealing the stick.
        targeting.begin(e, sx, sy);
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
    releaseStick = () => {
      if (stickPointerId === null) return;
      stickPointerId = null;
      touchState.moveX = 0;
      touchState.moveZ = 0;
      paintPad(0, 0);
    };
    const onUp = (e) => {
      if (e.pointerId === stickPointerId) releaseStick();
      else targeting.finish(e);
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

  function clearPointerAim() {
    pointerAim.active = pointerAim.lmb = pointerAim.rmb = false;
  }
  function clearInput() {
    keysDown.clear();
    app.touches?.clear();
    clearPointerAim();
    targeting?.cancel();
    releaseStick?.();
    sampledHold = touchState.fireMain = touchState.fireSub = touchState.fireUlt = false;
    for (const button of weapons) {
      button.setEnabled(false);
      if (!paused) button.setEnabled(true);
    }
  }

  const onKeyDown = (e) => {
    if (!paused) keysDown.add(e.code);
  };
  const onKeyUp = (e) => {
    keysDown.delete(e.code);
  };
  // Touch taps also synthesize mouse events. Only a real mouse may take over aim.
  const onPointerMove = (e) => {
    if (paused || e.pointerType !== 'mouse') return;
    targeting?.cancel();
    targeting?.drop();
    pointerAim.active = true;
    pointerAim.clientX = e.clientX;
    pointerAim.clientY = e.clientY;
    if (e.button === 0 || e.button === 2) updateButtons(e);
  };
  function updateButtons(e) {
    pointerAim.lmb = Boolean(e.buttons & 1) && (pointerAim.lmb || e.clientY > 58);
    pointerAim.rmb = Boolean(e.buttons & 2);
  }
  const onPointerDown = (e) => {
    if (paused) return;
    if (e.pointerType === 'touch') return clearPointerAim();
    if (e.pointerType === 'mouse' && (e.button === 2 || e.button === 0 && e.clientY > 58)) {
      onPointerMove(e);
    }
  };
  const onPointerUp = (e) => {
    if (e.pointerType === 'mouse') updateButtons(e);
  };
  const onContext = (e) => e.preventDefault();

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerdown', onPointerDown, true);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);
  window.addEventListener('blur', clearInput);
  window.addEventListener('contextmenu', onContext);
  cleanups.push(() => {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerdown', onPointerDown, true);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerUp);
    window.removeEventListener('blur', clearInput);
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
    updateMission?.();
    showReload?.(hero);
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
      hero.subCooldownLeft <= 0.05 ? t(app.touch ? 'touchSubReady' : 'hudSubReady') : t('hudSubWait', { sec: hero.subCooldownLeft.toFixed(1) })
    );
    setCached(
      'ult',
      ultLbl,
      hero.overdrive >= 100 ? t(app.touch ? 'touchUltReady' : 'hudUltReady') : t('hudUltCharge', { pct: Math.floor(hero.overdrive) })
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
  if (resume?.paused) await openPause();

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
    } else if (targeting && world.hero) {
      p1Aim = targeting.aim();
    }

    sampledHold = Boolean(fireControl?.pressed);
    const p1Cmd = {
      slot: 'p1',
      moveX: clamp(p1x, -1, 1),
      moveZ: clamp(p1z, -1, 1),
      aimAngle: p1Aim,
      fireMain: Boolean(pointerAim.lmb || keysDown.has('Space') || keysDown.has('KeyJ') && !twoPlayers || touchState.fireMain || sampledHold),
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
    get steering() { return stickPointerId !== null; },
    get paused() { return paused; },
    get activeKit() { return paused ? pauseKit : kit; },
    clearInput,
    resumeState: () => ({ world, paused, locked: targeting?.locked }),
    pause: () => {
      if (!paused) void openPause();
    },
    escape: () => (paused ? closePause() : openPause()),
    update(dt) {
      if (paused) return;
      const cmds = buildPlayerCommands();
      const priorProgress = world.mission?.progress;
      const charged = world.hero.overdrive >= 100;
      const reloading = world.hero.reloadLeft > 0;
      const wasSafe = world.hero.hp > world.hero.maxHp * .35;
      const events = stepWorld(world, dt, cmds);
      if (app.scene3d) for (const update of hullBars) update(app.scene3d.camera, world.time);
      // A quiet breech click between aimed shots. Sustained fire has its own
      // cadence, and running out of shells must never sound like a reload.
      if (reloading && world.hero.reloadLeft === 0 && !cmds[0].fireMain &&
          world.hero.alive && world.ammoLeft > 0 && world.outcome === 'playing') {
        app.sound.play('reload', { volume: 0.65 });
      }
      targeting?.sync(dt);
      if (!charged && world.hero.overdrive >= 100) app.sound.play('ready');
      if (world.mission && priorProgress < world.mission.goal && world.mission.progress === world.mission.goal) {
        app.sound.play('medal');
        showCallout(t('taskDone'), 1.4);
      }

      for (const ev of events) {
        const pan = clamp((ev.x ?? 0) / 20, -0.7, 0.7);
        if (combatCues.has(ev.kind)) app.sound.play(ev.kind, { pan });
        if (ev.kind === 'fire') {
          if (ev.chassis === 'badger') app.sound.play('flame', { pan });
          else if (ev.chassis === 'phantom') app.sound.play('railgun', { pan, volume: ev.team === 'ally' ? 0.85 : 0.45 });
          else if (ev.chassis === 'mammoth' || ev.chassis === 'anvil') app.sound.play('heavyCannon', { pan, volume: 0.9 });
          else app.sound.play('cannon', { pan, volume: ev.team === 'ally' ? 0.8 : 0.45 });
        } else if (ev.kind === 'bankHint') {
          showCallout(t('bankHint'), 2.6);
        } else if (ev.kind === 'ricochet') {
          app.sound.play('ricochet', { pan, volume: 0.78, rate: 0.95 + (ev.bounce ?? 1) * 0.12 });
        } else if (ev.kind === 'brickShatter') {
          app.sound.play('brickBreak', { pan, volume: 0.65 });
        } else if (ev.kind === 'explosion' || ev.kind === 'barrelExplode' || ev.kind === 'tankDestroy' || ev.kind === 'bossDestroy') {
          app.sound.play('explode', { pan, volume: ev.isBoss ? 1.0 : 0.82 });
        } else if (ev.kind === 'powerupPickup') {
          app.sound.play('powerup', { pan, volume: 0.9 });
          if (ev.powerKind === 'star') {
            const message = ev.capped
              ? t(ev.charge ? 'pow_cap' : 'pow_full', { charge: Math.round(ev.charge) })
              : t(ev.twinShot ? 'pow_twins' : 'pow_star', {
                stars: ev.stars, damage: ev.perShell, reload: ev.reload, steel: ev.steel ? t('pow_steel') : ''
              });
            showCallout(message, 3);
          } else showCallout(t(`pow_${ev.powerKind}`), 2.4);
        } else if (ev.kind === 'ultCast') {
          app.sound.play('ult', { pan, volume: 0.95 });
        } else if (ev.kind === 'bossPartBreak') {
          showCallout(t('calloutBossPart'), 2.5);
        } else if (ev.kind === 'hqHit') {
          showCallout(t('calloutHqAlert'), 2.0);
        } else if (ev.kind === 'allyRespawn') {
          showCallout(t('calloutRespawn', { n: ev.livesLeft }), 1.6);
          if (ev.tankId === world.hero.id) targeting?.drop();
        } else if (ev.kind === 'tankHit') {
          if (ev.damage >= 5 || ev.tankId === world.hero.id) app.sound.play('tankHit', { pan });
          spawnFloater(ev.x, ev.z, ev.crit ? `${ev.damage}!` : `${ev.damage}`);
          if (ev.bankShot) showCallout(t('calloutBank'), 1.6);
        }
      }

      if (wasSafe && world.hero.alive && world.hero.hp <= world.hero.maxHp * .35) {
        showCallout(t('armorWarning'), 1.8);
      }

      if (calloutTimer > 0) {
        calloutTimer -= dt;
        if (calloutTimer <= 0) {
          lastCallout = '';
          void calloutLbl.set('');
        }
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
        app.sound.stopMusic();
        app.sound.play(world.outcome === 'victory' ? 'victory' : 'defeat');
        const previousRecord = { ...app.save.data.sectors[world.stageNumber - 1] };
        let isNewBest = false;
        const kept = app.save.update((data) => {
          isNewBest = recordBattleResult(data, {
            victory: world.outcome === 'victory',
            mode: world.mode,
            stage: world.stageNumber,
            medals: earnedMedals(world),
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
          previousRecord,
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
export async function endScreen(app, { world, playOptions = {}, isNewBest = false, previousRecord = {} } = {}) {
  const scope = app.game.engine.createScope();
  const root = app.game.stage.addChild(scope.use(new DisplayObjectContainer()));
  const kit = createScreenKit(app.game, scope, {
    semantics: app.semantics,
    sound: app.sound,
    parent: root,
    prefix: 'end',
    locale: getLanguage()
  });
  const { w, h } = stageLayout(app);
  const victory = world?.outcome === 'victory';
  const mission = world?.mission;

  const panelW = Math.min(540, w - 48);
  const scale = app.touch ? Math.max(1, Math.min((h - 24) / 320, (w - 12) / panelW, 1 / app.overlay.box.scale)) : 1;
  const buttonHeight = app.touch ? clamp(Math.ceil(44 / (scale * app.overlay.box.scale)), 48, 68) : 48;
  root.scaleX = root.scaleY = scale;
  root.x = w * (1 - scale) / 2;
  root.y = h * (1 - scale) / 2;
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
    x: px + 18,
    y: py + (mission ? 14 : 32),
    width: panelW - 36,
    align: 'center',
    size: mission ? 24 : 28,
    weight: 700,
    color: victory ? 0xffe082 : 0xff8a80
  });

  if (mission) {
    const earned = earnedMedals(world);
    const best = app.save.data.sectors[world.stageNumber - 1].best;
    const total = medalTotal(app.save.data);
    const n = countMedals(earned & ~previousRecord.medals);
    const line = (text, dy, size, color) => kit.label(root, text, {
      x: px+16, y: py+dy, width: panelW-32, align: 'center', size, weight: 700, color
    });
    await line(victory ? t(n ? 'resultsNew' : 'resultsTotal', { total, n })
      : t(world.hq?.alive ? 'resultsLost' : 'resultsHq'), 47, 16, victory ? 0x6cf4d7 : 0xffc9aa);
    await missionReport(root, scope, kit, mission, px+12, py+74, panelW-24, earned, previousRecord.medals);
    await line(t('resultsStats', { score: world.score, kills: world.kills, bank: world.ricochetHits, blocks: world.bricksDestroyed }),
      145, 16, PAPER);
    const improved = victory && previousRecord.best && previousRecord.best > best;
    const time = world.time.toFixed(1);
    await line(best ? t(improved ? 'resultsFaster' : 'resultsTime', {
      time, best: best.toFixed(1), delta: (previousRecord.best - best).toFixed(1)
    }) : t('summaryTime', { time }), 168, 16, improved ? 0x6cf4d7 : AMBER);
    await line(app.notice ?? t('medalsHint'), 193, 14, 0xbacfe4);
  } else if (isNewBest) {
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

  const rows = [
    t('summaryScore', { score: world?.score ?? 0, kills: world?.kills ?? 0 }),
    t('summaryDamage', { bank: world?.ricochetHits ?? 0, bricks: world?.bricksDestroyed ?? 0 }),
    t('summaryTime', { time: (world?.time ?? 0).toFixed(1) })
  ];
  for (const [n, words] of (mission ? [] : rows).entries()) {
    await kit.label(root, words, {
      x: px + 18, y: py + 107 + n*32, width: panelW - 36, align: 'center',
      size: n === 0 ? 18 : 16, weight: 700, color: n === 0 ? AMBER : PAPER
    });
  }

  const canAdvance = victory && (world?.mode === 'campaign' || world?.mode === 'coop') && (world?.stageNumber ?? 1) < 12;
  const canAdvanceTrial = victory && world?.mode === 'trial' && (world?.stageNumber ?? 1) < 3;
  const buttonWidth = canAdvance ? (panelW - 56) / 3 : (panelW - 48) / 2;

  const primaryBtn = await kit.button({
    x: px + 18,
    y: py + 256 - buttonHeight / 2,
    width: buttonWidth,
    small: panelW < 420 || canAdvance,
    height: buttonHeight,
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

  if (canAdvance) await kit.button({
    x: px + (panelW - buttonWidth)/2,
    y: py + 256 - buttonHeight / 2,
    width: buttonWidth,
    small: true,
    height: buttonHeight,
    text: t('repeat'),
    onActivate: () => app.go('play', playOptions)
  });
  await kit.button({
    x: px + panelW - 18 - buttonWidth,
    y: py + 256 - buttonHeight / 2,
    width: buttonWidth,
    small: panelW < 420 || canAdvance,
    height: buttonHeight,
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
