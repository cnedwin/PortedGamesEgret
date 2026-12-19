// 《天穹轰炸：奥术铁砧》五大核心界面：
// 1) titleScreen: 3D 实时浮空群岛动态微缩战场背景 + 欧美潮玩指挥台主菜单；
// 2) setupScreen: 浮空战役选关 / 巨龙突袭编队 / AI 自由对抗 / 双人热座 / 神射靶场整备面板；
// 3) playScreen:  原汁原味《弹弹堂》双模式战斗 HUD（风向罗盘、CT 行动队列、巨龙多部位血条与破招预警、
//                地形坡度仰角扇区、带上次力度记忆游标的蓄力槽、触屏/鼠标反向拉弓手势、8 格战术增幅栏与位图暴击飘字）；
// 4) endScreen:   星章战术评级与伤害统计结算界面；
// 5) settingsScreen: 音效、战歌、减弱特效开关与帧同步协议状态面板。

import { mountCrest } from './ui/emblems.mjs';
import { DisplayObjectContainer, Sprite } from '@egret/engine';
import { createActionControl } from '@egret/engine/ui';
import { createGestures } from '@egret/engine/web/gestures';
import { CAMPAIGN_STAGES, TRICK_TRIALS } from './sim/arenas.mjs';
import { HEROES, HERO_ORDER, MOD_ORDER, TACTICAL_MODS } from './sim/heroes.mjs';
import {
  applyTurnCommand,
  createMatch,
  executeActiveAiTurn,
  getActiveActor,
  getActorAngleBounds,
  predictTurnOrder,
  stepMatch
} from './sim/match.mjs';
import { COMMAND_TYPES } from './sim/protocol.mjs';
import { getLanguage, t } from './i18n.mjs';
import { recordMatchResult, totalCampaignStars } from './saves.mjs';
import { createCombatBitmapFont } from './ui/combat-font.mjs';
import { CYAN, GOLD, INK, ORANGE, PURPLE, createScreenKit } from './ui/kit.mjs';

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}



const HERO_KEYS = {
  buck: 'hero_buck',
  vex: 'hero_vex',
  fizz: 'hero_fizz',
  rex: 'hero_rex'
};

// Modal pages keep their designed proportions in the expanded logical viewport.
function modalRoot(app, scope) {
  const tall = app.stage.height > app.stage.width;
  const width = tall ? 540 : 1280;
  const height = tall ? 960 : 720;
  const root = app.game.stage.addChild(scope.use(new DisplayObjectContainer()));
  root.x = (app.stage.width - width) / 2;
  root.y = (app.stage.height - height) / 2;
  return { root, width, remove: () => root.parent?.removeChild(root) };
}

export async function titleScreen(app) {
  const scope = app.game.engine.createScope();
  const tall = app.stage.height > app.stage.width;
  const kit = createScreenKit(app.game, scope, {
    semantics: app.semantics,
    sound: app.sound,
    prefix: 'title',
    locale: getLanguage()
  });

  // 背景挂载实时 3D 浮空飞艇群岛动态微缩景观
  if (!app.match || app.screenName === 'title') {
    const diorama = createMatch({ mode: 'skirmish', arenaId: 'skyship_dock', teamSize: 2, seed: app.seed });
    app.dioramaMatch = diorama;
    app.worldView.mountMatch(diorama, { showcase: true });
    app.requestWorldDraw?.(3);
  }
  app.sound.playMusic('bgm_sky');

  const stage = app.game.stage;
  const deck = stage.addChild(scope.use(new Sprite()));
  kit.own({ remove: () => deck.parent?.removeChild(deck) });
  const g = deck.graphics;
  const shade = (x1, y1, x2, y2, strength) => {
    g.beginLinearGradientFill(x1,y1,x2,y2,[
      { offset: 0, color: 0x171535, alpha: strength },
      { offset: 0.55, color: 0x211735, alpha: strength * 0.66 },
      { offset: 1, color: 0x231539, alpha: 0 }
    ]).drawRect(0,0,app.stage.width,app.stage.height).endFill();
  };
  const { width: w, height: h } = app.stage;
  const shiftY = tall ? h - 960 : (h - 720) / 2;
  const cx = tall ? w / 2 : Math.max(268, w * 0.20);
  if (tall) shade(0,h,0,h-560,0.96);
  else shade(0,0,cx+410,0,0.93);
  const full = tall ? 496 : 422;
  const left = cx - full / 2;
  const firstY = shiftY + (tall ? 559 : 219);
  await mountCrest(app.game, kit, cx, tall ? h * 0.014 : shiftY + 16, tall ? 356 : 473);

  const saveData = app.save.data;
  const statsY = shiftY + (tall ? 510 : 653);
  g.beginFill(0x1a1834, 0.77).drawRoundRect(left, statsY, full, 40, 20, 20).endFill();
  await kit.label(stage, t('careerStats', {
    stars: totalCampaignStars(saveData), boss: saveData.bossClears,
    wins: saveData.wins, pitfalls: saveData.pitfallKos
  }), { x: left + 7, y: statsY + 9, width: full - 14, align: 'center', size: 17, color: 0xffe6ad });

  const btnCampaign = await kit.button({
    x: left, y: firstY, width: full, height: 88, fontSize: 30, emblem: 'campaign',
    text: t('modeCampaign'), sub: t('modeCampaignSub'), primary: true,
    onActivate: () => app.go('setup', { mode: 'campaign' })
  });
  for (const [i, mode] of ['boss', 'skirmish', 'hotseat', 'range'].entries()) {
    const key = 'mode' + mode[0].toUpperCase() + mode.slice(1);
    const half = (full - 14) / 2;
    await kit.button({
      x: left + (tall ? (i % 2) * (half + 14) : 0),
      y: firstY + 101 + (tall ? Math.floor(i / 2) * 94 : i * 82),
      width: tall ? half : full, height: tall ? 80 : 70,
      fontSize: tall ? 22 : 24, emblem: mode,
      text: t(key), sub: t(key + 'Sub'), accent: mode === 'boss' ? 'boss' : null,
      onActivate: () => app.go('setup', { mode })
    });
  }
  const optionsY = tall ? shiftY + 863 : 29;
  const optionsX = tall ? left : w - 309;
  const optionsW = tall ? (full - 14) / 2 : 124;
  await kit.button({
    x: optionsX, y: optionsY, width: optionsW, height: tall ? 66 : 54,
    text: t('settings'), onActivate: () => app.go('settings')
  });
  await kit.button({
    x: optionsX + optionsW + 14, y: optionsY, width: optionsW, height: tall ? 66 : 54,
    text: t('language'), name: t('languageName'), onActivate: () => app.switchLanguage()
  });

  if (app.notice) {
    const nx = tall ? left : w - 692;
    const ny = tall ? shiftY + 430 : h - 104;
    const nw = tall ? 496 : 650;
    kit.panel({ x: nx, y: ny, width: nw, height: 68, alpha: 0.92, accentColor: ORANGE });
    await kit.label(app.game.stage, app.notice, {
      x: nx + 20, maxWidth: nw - 40,
      y: ny + 22,
      size: 13,
      color: 0xffe3b8
    });
  }

  return {
    kit,
    focusFirst: () => btnCampaign.focus(false),
    confirm: () => app.go('setup', { mode: 'campaign' }),
    update(dt) {
      // 主菜单背景让微缩战场轻缓呼吸动画
      if (app.dioramaMatch) {
        stepMatch(app.dioramaMatch, dt * 0.2);
      }
    },
    dispose: () => kit.dispose()
  };
}

export async function setupScreen(app, options = {}, resume) {
  const scope = app.game.engine.createScope();
  const mode = resume?.config?.mode ?? options.mode ?? 'campaign';
  const modal = modalRoot(app, scope);
  const kit = createScreenKit(app.game, scope, {
    parent: modal.root,
    semantics: app.semantics,
    sound: app.sound,
    prefix: 'setup',
    locale: getLanguage()
  });
  kit.own(modal);

  const config = {
    mode,
    stageId: options.stageId ?? `stage-${Math.min(6, app.save.data.unlockedStage || 1)}`,
    trialId: options.trialId ?? 'trial-high-arc',
    heroId: options.heroId ?? 'buck',
    secondHeroId: options.secondHeroId ?? 'vex',
    arenaId: options.arenaId ?? 'skyship_dock',
    aiDifficulty: options.aiDifficulty ?? 'veteran',
    teamSize: options.teamSize ?? 1,
    ...resume?.config
  };

  const tall = app.stage.height > app.stage.width;
  const outer = tall ? 14 : 140;
  const width = tall ? 512 : 1000;
  const x = tall ? 34 : 190;
  const inner = modal.width - x * 2;
  const heroOptions = HERO_ORDER.map((id) => [id, t(HERO_KEYS[id] + (tall ? '_short' : ''))]);
  kit.panel({ x: outer, y: tall ? 72 : 54, width, height: tall ? 810 : 612, alpha: 0.96, accentColor: GOLD });

  const headerMap = {
    campaign: 'modeCampaign',
    boss: 'modeBoss',
    skirmish: 'modeSkirmish',
    hotseat: 'modeHotseat',
    range: 'modeRange'
  };
  await kit.label(modal.root, t(headerMap[mode] ?? 'modeCampaign'), {
    x: outer,
    y: tall ? 104 : 78,
    width,
    align: 'center',
    size: 32,
    color: GOLD,
    weight: 900
  });

  const heroDescLabel = await kit.label(modal.root, t(`${HERO_KEYS[config.heroId]}_desc`), {
    x,
    y: tall ? 265 : 236,
    width: inner,
    align: 'center',
    size: 16,
    color: CYAN
  });

  await kit.choice({
    x,
    y: tall ? 200 : 174,
    width: inner,
    text: t('pickHero'),
    selected: config.heroId,
    options: heroOptions,
    onChange: (id) => {
      config.heroId = id;
      void heroDescLabel.set(t(`${HERO_KEYS[id]}_desc`));
    }
  });

  if (mode === 'campaign') {
    const stars = app.save.data.campaignStars ?? {};
    const cols = tall ? 2 : 3;
    const gap = tall ? 12 : 24;
    const itemW = (inner - gap * (cols-1)) / cols;
    const stageBtns = [];

    await kit.label(modal.root, t('pickStage'), { x, y: tall ? 318 : 278, size: 17, color: GOLD });
    for (const [i, st] of CAMPAIGN_STAGES.entries()) {
        const stStars = '★'.repeat(stars[st.id] ?? 0) + '☆'.repeat(3 - (stars[st.id] ?? 0));
        const btn = await kit.button({
          x: x + (i % cols) * (itemW + gap),
          y: (tall ? 358 : 312) + Math.floor(i / cols) * (tall ? 104 : 82),
          width: itemW,
          height: tall ? 88 : 68,
          fontSize: tall ? 18 : 20,
          text: t(`stage_${st.index}`),
          sub: `${stStars} · ${t(`arena_${st.arenaId}`)}`,
          active: config.stageId === st.id,
          accent: st.isBossStage ? 'boss' : null,
          onActivate: () => {
            config.stageId = st.id;
            for (const item of stageBtns) item.btn.setActive(item.id === st.id);
          }
        });
        stageBtns.push({ id: st.id, btn });
    }
  } else if (mode === 'boss') {
    kit.panel({ x, y: tall ? 345 : 294, width: inner, height: tall ? 240 : 185, alpha: 0.78, accentColor: ORANGE });
    await kit.label(modal.root, t('bossName'), {
      x,
      y: tall ? 377 : 320,
      width: inner,
      align: 'center',
      size: 24,
      color: GOLD
    });
    await kit.label(modal.root, t('bossAlertBreath'), {
      x,
      y: tall ? 449 : 368,
      maxWidth: inner - 28,
      width: inner,
      align: 'center',
      size: 16,
      color: 0xffc8a2
    });
    await kit.label(modal.root, t('bossTurretsIntact'), {
      x,
      y: tall ? 515 : 412,
      width: inner,
      align: 'center',
      size: 15,
      color: CYAN
    });
  } else if (mode === 'range') {
    const tStars = app.save.data.trialStars ?? {};
    const trialBtns = [];
    await kit.label(modal.root, t('pickTrial'), { x, y: tall ? 322 : 294, size: 17, color: GOLD });
    for (let i = 0; i < TRICK_TRIALS.length; i++) {
      const tr = TRICK_TRIALS[i];
      const earned = '★'.repeat(tStars[tr.id] ?? 0) + '☆'.repeat(3 - (tStars[tr.id] ?? 0));
      const btn = await kit.button({
        x: tall ? x : 190 + i * 308,
        y: tall ? 360 + i * 100 : 332,
        width: tall ? inner : 284,
        height: 84,
        text: t(`trial_${tr.index}`),
        sub: earned,
        active: config.trialId === tr.id,
        onActivate: () => {
          config.trialId = tr.id;
          for (const item of trialBtns) item.btn.setActive(item.id === tr.id);
        }
      });
      trialBtns.push({ id: tr.id, btn });
    }
  } else {
    // skirmish 或 hotseat
    await kit.choice({
      x,
      y: tall ? 367 : 310,
      width: inner,
      text: t('pickArena'),
      selected: config.arenaId,
      options: [
        ['skyship_dock', t('arena_skyship_dock')],
        ['tempest_crystals', t('arena_tempest_crystals')],
        ['molten_anvil', t('arena_molten_anvil')]
      ],
      onChange: (id) => {
        config.arenaId = id;
      }
    });

    if (mode === 'skirmish') {
      await kit.choice({
        x,
        y: tall ? 480 : 416,
        width: tall ? inner : 430,
        text: t('pickAi'),
        selected: config.aiDifficulty,
        options: [
          ['rookie', t('ai_rookie')],
          ['veteran', t('ai_veteran')],
          ['grandmaster', t('ai_grandmaster')]
        ],
        onChange: (v) => {
          config.aiDifficulty = v;
        }
      });
      await kit.choice({
        x: tall ? x : 660,
        y: tall ? 590 : 416,
        width: tall ? inner : 430,
        text: t('pickTeamSize'),
        selected: String(config.teamSize),
        options: [
          ['1', t('team_1v1')],
          ['2', t('team_2v2')]
        ],
        onChange: (v) => {
          config.teamSize = Number(v);
        }
      });
    } else {
      await kit.choice({
        x,
        y: tall ? 513 : 416,
        width: inner,
        text: t('pickSecondHero'),
        selected: config.secondHeroId,
        options: heroOptions,
        onChange: (id) => {
          config.secondHeroId = id;
        }
      });
    }
  }

  const startBattle = () => {
    const second = HERO_ORDER.find((h) => h !== config.heroId) ?? 'vex';
    app.go('play', {
      mode: config.mode,
      stageId: config.stageId,
      trialId: config.trialId,
      arenaId: config.arenaId,
      aiDifficulty: config.aiDifficulty,
      teamSize: config.teamSize,
      playerHeroes: [config.heroId, second],
      enemyHeroes: config.mode === 'hotseat' ? [config.secondHeroId, 'rex'] : ['rex', 'fizz']
    });
  };

  const launchBtn = await kit.button({
    x: tall ? 219 : 490,
    y: tall ? 754 : 572,
    width: tall ? 287 : 340,
    height: 64,
    text: t('deploy'),
    primary: true,
    onActivate: startBattle
  });

  await kit.button({
    x,
    y: tall ? 754 : 578,
    width: tall ? 163 : 180,
    height: tall ? 64 : 52,
    text: t('back'),
    onActivate: () => app.go('title')
  });

  return {
    kit,
    resumeState: () => ({ config: { ...config } }),
    focusFirst: () => launchBtn.focus(false),
    confirm: startBattle,
    escape: () => app.go('title'),
    dispose: () => kit.dispose()
  };
}

export async function playScreen(app, matchOptions = {}, resume) {
  const scope = app.game.engine.createScope();
  const kit = createScreenKit(app.game, scope, {
    semantics: app.semantics,
    sound: app.sound,
    prefix: 'play',
    locale: getLanguage()
  });

  const {width: STAGE_W, height: STAGE_H} = app.stage;
  const tall = STAGE_H > STAGE_W;
  const bmpFont = await createCombatBitmapFont(app.game);

  // 建立确定性对局核心并挂载到 2.5D World3D 立体场景
  const match = resume?.match ?? createMatch({
    seed: app.seed,
    mode: matchOptions.mode ?? 'campaign',
    stageId: matchOptions.stageId ?? 'stage-1',
    trialId: matchOptions.trialId ?? 'trial-high-arc',
    arenaId: matchOptions.arenaId ?? 'skyship_dock',
    aiDifficulty: matchOptions.aiDifficulty ?? 'veteran',
    teamSize: matchOptions.teamSize ?? 1,
    playerHeroes: matchOptions.playerHeroes ?? ['buck', 'vex'],
    enemyHeroes: matchOptions.enemyHeroes ?? ['rex', 'fizz']
  });
  app.match = match;
  app.dioramaMatch = null;
  if (!resume?.match) app.worldView.mountMatch(match);

  const isBossTheme = match.theme.biome === 'volcano' || match.theme.biome === 'boss_volcano';
  if (!resume?.match) app.sound.playMusic(isBossTheme ? 'bgm_boss' : 'bgm_sky');

  // 1) 底层全屏手势层（支持触屏/鼠标反向拉弓瞄准 & 双指捏合缩放看全图）
  const aimSurface = app.game.stage.addChild(scope.use(new Sprite()));
  kit.own({ remove: () => aimSurface.parent?.removeChild(aimSurface) });
  aimSurface.touchEnabled = true;
  aimSurface.hitArea = { x: 0, y: 0, width: STAGE_W, height: STAGE_H };
  aimSurface.graphics.beginFill(0x000000, 0.001).drawRect(0, 0, STAGE_W, STAGE_H).endFill();

  // 2) 动态战斗矢量叠加画布（世界坐标投影角色血条、仰角扇区量角器、力度蓄力槽与上次力度游标）
  const worldHudSprite = app.game.stage.addChild(scope.use(new Sprite()));
  kit.own({ remove: () => worldHudSprite.parent?.removeChild(worldHudSprite) });

  // 3) 浮动位图伤害数字容器
  const popupLayer = app.game.stage.addChild(scope.use(new DisplayObjectContainer()));
  kit.own({ remove: () => popupLayer.parent?.removeChild(popupLayer) });
  const popups = [];
  kit.own({ dispose() { for (const popup of popups) popup.node.dispose(); } });

  function spawnPopup(worldX, worldY, text, color = 0xffe45e, scale = 28) {
    const pt = app.projectWorldToStage(worldX, worldY);
    const node = bmpFont.createText(popupLayer, text, {
      x: pt.x,
      y: pt.y,
      size: scale,
      color,
      align: 'center'
    });
    popups.push({
      node,
      worldX,
      worldY,
      rise: 0,
      age: 0,
      life: 1.15
    });
  }

  app.onCombatToast = (ev) => {
    if (ev.kind === 'floating_damage') {
      const prefix = ev.weakPoint ? '★-' : ev.crit ? '!-' : '-';
      const col = ev.weakPoint ? 0x28f4ff : ev.crit ? 0xffbf2e : 0xff6842;
      spawnPopup(ev.x, ev.y + 0.6, `${prefix}${ev.amount}`, col, ev.crit || ev.weakPoint ? 34 : 26);
      if (ev.airtimeBonus >= 15) {
        spawnPopup(ev.x, ev.y + 1.45, `+${ev.airtimeBonus}%`, PURPLE, 21);
      }
    } else if (ev.kind === 'pitfall_ko') {
      spawnPopup(ev.x, ev.y + 2.4, 'K.O.!', 0xff3b2f, 38);
    } else if (ev.kind === 'boss_part_shattered') {
      spawnPopup(ev.x, ev.y + 1.2, `-${ev.bonusDamage}!`, CYAN, 36);
      void bannerAlertLabel.set(t('bossPartBrokenMsg'));
      bannerAlertTimer = 3.2;
    } else if (ev.kind === 'boss_staggered') {
      void bannerAlertLabel.set(t('bossStaggeredMsg'));
      bannerAlertTimer = 3.2;
    } else if (ev.kind === 'boss_telegraph') {
      void bannerAlertLabel.set(t('bossAlertBreath'));
      bannerAlertTimer = 4.2;
    } else if (ev.kind === 'support_used' && ev.modId === 'heal') {
      spawnPopup(ev.x, ev.y + 0.8, `+${ev.amount}`, 0x4dff98, 28);
    }
  };

  // Wind, turn order and warnings share the center line on both orientations.
  const cx = STAGE_W / 2;
  const deckX = tall ? cx - 270 : Math.max(0,(STAGE_W-1680)/2);
  const deckY = STAGE_H - (tall ? 960 : 720);
  const spread = tall ? 0 : STAGE_W - 1280 - deckX * 2;
  const bannerY = tall ? 79 : 14;
  const badgeW = tall ? 504 : 510;
  const bossW = tall ? 504 : 640;
  const bossY = bannerY + 82;
  kit.panel({x: cx - badgeW/2, y: bannerY, width: badgeW, height: 72, alpha: 0.96, accentColor: CYAN});
  const hudLine = (text, x, y, width, size, color) => kit.label(app.game.stage, text, {
    x,y,width,align:'center',size,color,weight:800
  });
  const windLabel = await hudLine(t('windCalm'),cx-237,bannerY+9,200,23,CYAN);
  const turnStatusLabel = await hudLine('',cx-232,bannerY+41,464,16,0xf8eaf2);
  const ctQueueLabel = await hudLine('',cx-20,bannerY+13,249,16,GOLD);
  let bossTitleLabel, bossSubLabel;
  if (match.boss) {
    kit.panel({x:cx-bossW/2,y:bossY,width:bossW,height:72,alpha:0.95,accentColor:ORANGE});
    bossTitleLabel = await hudLine(t('bossName'),cx-bossW/2+12,bossY+7,bossW-24,17,GOLD);
    bossSubLabel = await hudLine(t('bossTurretsIntact'),cx-bossW/2+12,bossY+30,bossW-24,15,CYAN);
  }
  let bannerAlertTimer = 0;
  const alertW = Math.min(STAGE_W-36,840);
  const alertY = match.boss ? bossY+80 : bossY;
  const alertPlate = kit.panel({x:cx-alertW/2,y:alertY,width:alertW,height:48,accentColor:ORANGE});
  alertPlate.visible = false;
  const bannerAlertLabel = await hudLine('',cx-alertW/2+12,alertY+11,alertW-24,18,GOLD);

  await kit.button({
    x:deckX+18,y:16,width:tall?130:116,height:50,text:t('pauseExit'),small:true,onActivate:()=>app.go('title')
  });
  await kit.button({
    x:deckX+(tall?164:144),y:16,width:tall?174:138,height:50,text:t('zoomReset'),small:true,
    onActivate:()=>app.worldView.resetCameraFraming()
  });
  await kit.button({
    x:deckX+(tall?354:1112+spread),y:16,width:tall?168:150,height:50,text:t('skipTurn'),small:true,
    onActivate:()=>{
      const actor = getHumanControllableActor(match);
      if (actor) applyTurnCommand(match, { actorId: actor.id, type: COMMAND_TYPES.SKIP, payload: {} });
    }
  });

  // In portrait the eight tactical slots reflow to two rows above the movement and fire keys.
  const barX = deckX + (tall ? 30 : 310);
  const barY = deckY + (tall ? 796 : 651);
  const barW = tall ? 480 : 682 + spread;
  const barH = 20;
  const meterY = barY + 31;
  const halfBar = (barW-20)/2;
  const keysY = deckY + (tall ? 853 : 581);
  kit.panel({x:deckX+(tall?12:18),y:deckY+(tall?638:568),width:tall?516:1244+spread,height:tall?310:140,alpha:0.96,accentColor:GOLD});
  const keys = [
    ['◀',()=>stepHumanMove(-1,0.24)], ['▶',()=>stepHumanMove(1,0.24)],
    ['▲°',()=>adjustHumanAngle(2)], ['▼°',()=>adjustHumanAngle(-2)]
  ];
  for (const [i,[text,onActivate]] of keys.entries()) {
    await kit.button({
      x:deckX+(tall?28:34)+i*65,y:keysY,width:58,height:tall?52:55,
      text,small:true,fontSize:21,onActivate
    });
  }
  const readoutY = deckY + (tall ? 926 : 669);
  const angleBmp = bmpFont.createText(app.game.stage,'42°',{ x:deckX+93,y:readoutY,size:28,color:CYAN });
  const powerBmp = bmpFont.createText(app.game.stage,'62%',{ x:deckX+225,y:readoutY,size:28,color:GOLD });
  kit.own(angleBmp);
  kit.own(powerBmp);
  const modButtons = new Map();
  for (let i=0;i<MOD_ORDER.length;i++) {
    const modId = MOD_ORDER[i];
    const modDef = TACTICAL_MODS[modId];
    const btn = await kit.button({
      x:deckX+(tall ? 28 + (i % 4)*123 : 310+i*(86+spread/8)),
      y:deckY+(tall ? 651 + Math.floor(i/4)*68 : 581),
      width:tall ? 115 : 80+spread/8,height:tall ? 58 : 55,
      mod:modId,text:t('mod_'+modId),sub:app.touch ? null : '['+modDef.slot+']',
      fontSize:tall?19:app.touch && spread>150?20:16,small:true,accent:modId==='pow'?'pow':null,
      onActivate:()=>triggerHumanMod(modId)
    });
    modButtons.set(modId,btn);
  }

  // Reuse the same press target and power oscillator for keyboard and touch.
  const fireFace = app.game.stage.addChild(scope.use(new Sprite()));
  kit.own({ remove: () => fireFace.parent?.removeChild(fireFace) });
  const fireW = tall ? 214 : 234;
  const fireH = tall ? 80 : 111;
  fireFace.x = deckX + (tall ? 298 : 1012 + spread);
  fireFace.y = keysY;
  fireFace.touchEnabled = true;
  fireFace.hitArea = { x:0, y:0, width:fireW, height:fireH };
  const holdKey = app.touch ? 'touchFire' : 'holdFire';
  const fireCaption = await hudLine(t(holdKey),fireFace.x+10,keysY+fireH/2-14,fireW-20,21,0x471f24);

  // 顶层前景计量条画布（挂载在底部与顶部面板之上，清晰绘制刻度力度槽、黄金记忆游标、体力槽、怒气槽与巨龙血条！）
  const foregroundHudSprite = app.game.stage.addChild(scope.use(new Sprite()));
  kit.own({ remove: () => foregroundHudSprite.parent?.removeChild(foregroundHudSprite) });

  let chargingKey = false;
  let chargingButton = false;
  let chargePower = 0;
  let chargeDir = 1;
  let dragAim = null; // { facing, angle, power, active }
  let aiThinkTimer = resume?.aiThinkTimer ?? 0;
  let angleSoundCooldown = 0;
  let endTransitionTimer = resume?.endTransitionTimer ?? 0;

  // The engine ends a press on both release and cancellation. Only an
  // accepted release activates the button, so a lost contact must not fire.
  let releasedPower = 0;
  const fireControl = kit.own(
    createActionControl({
      input: app.game.pointer,
      target: fireFace,
      onPressChange: (pressed) => {
        if (pressed) {
          releasedPower = 0;
          if (canHumanAct() && !chargingKey) {
            chargingButton = true;
            chargePower = 6;
            chargeDir = 1;
          }
        } else if (chargingButton) {
          chargingButton = false;
          releasedPower = chargePower;
          chargePower = 0;
        }
        paintFireButton();
      },
      onActivate: () => {
        if (releasedPower && canHumanAct()) commitChargeFire(releasedPower);
        releasedPower = 0;
      }
    })
  );

  function paintFireButton() {
    const active = chargingButton || chargingKey;
    const g = fireFace.graphics;
    g.clear();
    const dy = active ? 3 : 0;
    g.beginFill(0x110e22).drawRoundRect(0,5,fireW,fireH,18,18).endFill();
    g.lineStyle(2.5,INK).beginLinearGradientFill(0,dy,0,dy+fireH,[
      {offset:0,color:active?0xffab45:0xffed94},{offset:1,color:active?0xff623e:0xff9628}
    ]).drawRoundRect(0,dy,fireW,fireH,18,18).endFill();
    g.lineStyle(2.5,0xfff2be).drawRoundRect(4,dy+4,fireW-8,fireH-8,14,14).lineStyle(0);
    for (const dir of [-1,1]) {
      const y = dy + fireH/2 + dir*(fireH/2-15);
      g.beginFill(0xa54a28,0.65).drawRect(fireW*0.28,y,fireW*0.44,2).endFill();
    }
    void fireControl;
  }
  paintFireButton();

  // 手势绑定：在战场空白处拖拽反向拉弓瞄准，双指捏合缩放视距
  let lastPinchScale = 1;
  kit.own(
    createGestures({
      engine: app.game.engine,
      scope,
      input: app.game.pointer,
      target: aimSurface,
      slop: 10,
      onTap: () => {
        if (match.hotseatBannerPending) {
          match.hotseatBannerPending = false;
        }
      },
      onDrag: (gesture) => {
        const actor = getHumanControllableActor(match);
        if (!actor || match.hotseatBannerPending) {
          // 非瞄准阶段拖拽可自由平移侦察全图
          if (gesture.phase === 'start' || gesture.phase === 'move') {
            app.worldView.panBy(-gesture.dx * 0.025, gesture.dy * 0.025);
          }
          return;
        }
        if (gesture.phase === 'start' || gesture.phase === 'move') {
          // 反向弹弓矢量：向后下方拉，炮弹向前上方射！
          const pullX = -gesture.totalX;
          const pullY = gesture.totalY; // 屏幕向下拉 = 向上仰射
          const dist = Math.hypot(pullX, pullY);
          if (dist < 14) {
            dragAim = null;
            return;
          }
          const facing = pullX >= 0 ? 1 : -1;
          const rawDeg = (Math.atan2(pullY, Math.max(6, Math.abs(pullX))) * 180) / Math.PI;
          const bounds = getActorAngleBounds(match, actor);
          const angle = clamp(Math.round(rawDeg), bounds.minAngle, bounds.maxAngle);
          const power = clamp(Math.round(dist / 2.25), 8, 100);
          applyTurnCommand(match, { actorId: actor.id, type: COMMAND_TYPES.AIM, payload: { angle, facing } });
          dragAim = { facing, angle, power, active: true };
        } else if (gesture.phase === 'end') {
          if (dragAim && dragAim.active) {
            const { angle, power, facing } = dragAim;
            dragAim = null;
            applyTurnCommand(match, {
              actorId: actor.id,
              type: COMMAND_TYPES.FIRE,
              payload: { angle, power, facing }
            });
          } else {
            dragAim = null;
          }
        } else {
          dragAim = null;
        }
      },
      onPinch: (pinch) => {
        if (pinch.phase === 'start') {
          lastPinchScale = 1;
        } else if (pinch.scale > 0.05) {
          const ratio = lastPinchScale / pinch.scale;
          lastPinchScale = pinch.scale;
          app.worldView.adjustZoom(ratio);
        }
      }
    })
  );

  function getHumanControllableActor(m) {
    if (m.phase !== 'aim') return null;
    const active = getActiveActor(m);
    if (!active) return null;
    if (active.controller === 'human' || active.controller === 'hotseat') return active;
    return null;
  }

  function canHumanAct() {
    return Boolean(getHumanControllableActor(match)) && !match.hotseatBannerPending;
  }

  function stepHumanMove(dir, duration) {
    const actor = getHumanControllableActor(match);
    if (!actor || match.hotseatBannerPending) return;
    applyTurnCommand(match, {
      actorId: actor.id,
      type: COMMAND_TYPES.MOVE,
      payload: { dir, duration }
    });
  }

  function adjustHumanAngle(deltaDeg) {
    const actor = getHumanControllableActor(match);
    if (!actor || match.hotseatBannerPending) return;
    const bounds = getActorAngleBounds(match, actor);
    const nextAngle = clamp(Math.round(actor.aimAngle + deltaDeg), bounds.minAngle, bounds.maxAngle);
    if (nextAngle !== Math.round(actor.aimAngle)) {
      applyTurnCommand(match, {
        actorId: actor.id,
        type: COMMAND_TYPES.AIM,
        payload: { angle: nextAngle, facing: actor.facing }
      });
      if (angleSoundCooldown <= 0) {
        app.sound.play('tick_angle', { volume: 0.5 });
        angleSoundCooldown = 0.06;
      }
    }
  }

  function triggerHumanMod(modId) {
    const actor = getHumanControllableActor(match);
    if (!actor || match.hotseatBannerPending) return;
    const mod = TACTICAL_MODS[modId];
    if (!mod) return;
    const cmdType = mod.kind === 'support' ? COMMAND_TYPES.USE_SUPPORT : COMMAND_TYPES.TOGGLE_MOD;
    const res = applyTurnCommand(match, {
      actorId: actor.id,
      type: cmdType,
      payload: { modId }
    });
    if (res.ok) app.sound.play('mod_toggle');
  }

  function commitChargeFire(amount = chargePower) {
    const actor = getHumanControllableActor(match);
    if (!actor) {
      chargePower = 0;
      return;
    }
    const power = clamp(Math.round(amount), 6, 100);
    chargePower = 0;
    applyTurnCommand(match, {
      actorId: actor.id,
      type: COMMAND_TYPES.FIRE,
      payload: { angle: actor.aimAngle, power, facing: actor.facing }
    });
  }

  // 键盘数字快捷键（1~4, F, Q, E, R）直接切换《弹弹堂》道具栏
  const onKeyDown = (event) => {
    if (match.hotseatBannerPending) {
      match.hotseatBannerPending = false;
      return;
    }
    const map = {
      Digit1: 'plus1',
      Digit2: 'plus2',
      Digit3: 'trident',
      Digit4: 'overcharge',
      KeyF: 'blink',
      KeyQ: 'shield',
      KeyE: 'heal',
      KeyR: 'pow'
    };
    const modId = map[event.code];
    if (modId) {
      event.preventDefault();
      triggerHumanMod(modId);
    } else if (event.code === 'Space' && !event.repeat && canHumanAct() && !chargingKey && !chargingButton) {
      event.preventDefault();
      chargingKey = true;
      chargePower = Math.max(5, chargePower || 5);
      chargeDir = 1;
      paintFireButton();
    }
  };

  const onKeyUp = (event) => {
    if (event.code === 'Space' && chargingKey) {
      event.preventDefault();
      chargingKey = false;
      paintFireButton();
      commitChargeFire();
    }
  };

  const onWheel = (event) => {
    event.preventDefault();
    app.worldView.adjustZoom(event.deltaY > 0 ? 1.08 : 0.92);
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  app.worldCanvas.addEventListener('wheel', onWheel, { passive: false });
  kit.own({
    dispose: () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      app.worldCanvas.removeEventListener('wheel', onWheel);
      app.onCombatToast = null;
    }
  });

  function drawDynamicHud() {
    const g = worldHudSprite.graphics;
    const fg = foregroundHudSprite.graphics;
    g.clear();
    fg.clear();

    const activeHuman = getHumanControllableActor(match);
    const activeAny = getActiveActor(match);

    // 1) 绘制每位存活角色的悬浮血条、护盾/冻结标记
    for (const actor of match.actors) {
      if (!actor.alive) continue;
      const headPt = app.projectWorldToStage(actor.x, actor.y + 3.22);
      const barW = tall ? 55 : 76;
      const barH = tall ? 7 : 9;
      const bx = headPt.x - barW * 0.5;
      const by = headPt.y;
      const ratio = clamp(actor.hp / actor.maxHp, 0, 1);
      const barColor = actor.team === 0 ? 0x43f0af : 0xff514a;

      g.beginFill(0x070d19, 0.88).drawRoundRect(bx - 2, by - 2, barW + 4, barH + 4, 5, 5).endFill();
      g.beginFill(barColor, 0.96).drawRoundRect(bx, by, Math.max(2, barW * ratio), barH, 3, 3).endFill();
      g.lineStyle(1.1,INK,0.52);
      for (let n=1;n<4;n++) {
        const tickX = bx+barW*n/4;
        g.moveTo(tickX,by).lineTo(tickX,by+barH);
      }
      g.lineStyle(0);
      if (actor === activeHuman) {
        const x = headPt.x;
        g.lineStyle(2,INK).beginFill(GOLD).moveTo(x-8,by-16).lineTo(x+8,by-16)
          .lineTo(x,by-6).lineTo(x-8,by-16).endFill().lineStyle(0);
      }
      if (actor.shieldTurns > 0) {
        g.lineStyle(2, CYAN, 0.95).drawRoundRect(bx - 3, by - 3, barW + 6, barH + 6, 6, 6).lineStyle(0);
      }
    }

    // 2) 为当前操作英雄绘制经典《弹弹堂》坡度仰角扇区量角器（Protractor Sector）
    if (activeHuman) {
      const center = app.projectWorldToStage(activeHuman.x, activeHuman.y + 1.32);
      const bounds = getActorAngleBounds(match, activeHuman);
      const r = tall ? 43 : 68;
      const dir = activeHuman.facing >= 0 ? 1 : -1;

      g.lineStyle(2, CYAN, 0.48);
      for (const deg of [bounds.minAngle, bounds.maxAngle]) {
        const rad = (deg * Math.PI) / 180;
        g.moveTo(center.x, center.y);
        g.lineTo(center.x + Math.cos(rad) * r * dir, center.y - Math.sin(rad) * r);
      }
      // 当前精确炮口射线
      const aimRad = (activeHuman.aimAngle * Math.PI) / 180;
      g.lineStyle(3.2, GOLD, 0.96);
      g.moveTo(center.x, center.y);
      g.lineTo(center.x + Math.cos(aimRad) * (r + 18) * dir, center.y - Math.sin(aimRad) * (r + 18));
      g.lineStyle(0);
    }

    // 3) 底部前景力度蓄力槽（含上回合黄金力度记忆游标 ▲，以及体力槽、POW 怒气槽）


    fg.lineStyle(2, 0x3b5884, 0.95).beginFill(0x091120, 0.96).drawRoundRect(barX, barY, barW, barH, 8, 8).endFill().lineStyle(0);
    const displayPower = dragAim?.active
      ? dragAim.power
      : (chargingKey || chargingButton)
        ? chargePower
        : (activeHuman?.lastPower ?? 62);

    if (displayPower > 0) {
      const fillW = clamp(displayPower / 100, 0, 1) * (barW - 4);
      const engaged = chargingKey || chargingButton || dragAim?.active;
      const fillAlpha = (chargingKey || chargingButton || dragAim?.active || activeHuman?.lastPower !== null) ? 0.94 : 0.42;
      fg.beginLinearGradientFill(barX,0,barX+barW,0,[
        {offset:0,color:engaged?0xffef85:0x31b7ef,alpha:fillAlpha},
        {offset:1,color:engaged?0xff542a:0x3cfad6,alpha:fillAlpha}
      ]).drawRoundRect(barX + 2, barY + 2, Math.max(4, fillW), barH - 4, 6, 6).endFill();
    }
    fg.lineStyle(1.2, 0xffffff, 0.28);
    for (let tick = 10; tick < 100; tick += 10) {
      const tx = barX + (tick / 100) * barW;
      fg.moveTo(tx, barY + 2);
      fg.lineTo(tx, barY + barH - 2);
    }
    fg.lineStyle(0);

    // 上一发黄金记忆游标（▲）
    if (activeHuman && activeHuman.lastPower !== null) {
      const mx = barX + (activeHuman.lastPower / 100) * barW;
      fg.beginFill(GOLD, 1);
      fg.moveTo(mx, barY + 1);
      fg.lineTo(mx - 6, barY - 9);
      fg.lineTo(mx + 6, barY - 9);
      fg.lineTo(mx, barY + 1);
      fg.endFill();
    }

    // 下方并列细条：左半体力条（青绿），右半 POW 怒气条（紫金）
    if (activeAny) {
      const staRatio = clamp(activeAny.stamina / activeAny.maxStamina, 0, 1);
      const rageRatio = clamp(activeAny.rage / 100, 0, 1);
      for (const [x, ratio, color] of [[barX,staRatio,0x2ee6a6],[barX+halfBar+20,rageRatio,rageRatio>=1?PURPLE:GOLD]]) {
        fg.lineStyle(1,0x476189).beginFill(0x09101d).drawRoundRect(x,meterY,halfBar,11,5,5).endFill().lineStyle(0);
        if (ratio > 0) fg.beginFill(color).drawRoundRect(x+1,meterY+1,Math.max(2,(halfBar-2)*ratio),9,4,4).endFill();
      }
    }

    // Boss 顶部前景进度血条绘制
    if (match.boss && match.boss.alive) {
      const bRatio = clamp(match.boss.hp / match.boss.maxHp, 0, 1);
      fg.beginFill(0x13080e, 0.92).drawRoundRect(cx-bossW/2+16,bossY+53,bossW-32, 8, 4, 4).endFill();
      fg.beginFill(match.boss.coreExposed ? CYAN : 0xff4626, 0.98)
        .drawRoundRect(cx-bossW/2+17,bossY+54,Math.max(4,(bossW-34)*bRatio), 6, 3, 3)
        .endFill();
    }
  }

  return {
    kit,
    escape: () => app.go('title'),
    resumeState: () => ({ match, aiThinkTimer, endTransitionTimer }),
    update(rawDt) {
      angleSoundCooldown = Math.max(0, angleSoundCooldown - rawDt);
      alertPlate.visible = bannerAlertTimer > 0;
      if (bannerAlertTimer > 0) {
        bannerAlertTimer -= rawDt;
        if (bannerAlertTimer <= 0) void bannerAlertLabel.set('');
      }

      // 键盘持续走位与持续调角
      if (canHumanAct() && !chargingKey && !chargingButton) {
        const moveAxis = app.actions.value('walkX');
        if (Math.abs(moveAxis) > 0.2) {
          stepHumanMove(moveAxis > 0 ? 1 : -1, rawDt);
        }
        const aimAxis = -app.actions.value('walkY'); // W/Up = negative axis -> +1 抬高仰角
        if (Math.abs(aimAxis) > 0.2) {
          adjustHumanAngle(aimAxis * 48 * rawDt);
        }
      }

      // 蓄力条往复推进
      if (chargingKey || chargingButton) {
        chargePower += chargeDir * 72 * rawDt;
        if (chargePower >= 100) {
          chargePower = 100;
          chargeDir = -1;
        } else if (chargePower <= 6) {
          chargePower = 6;
          chargeDir = 1;
        }
        void fireCaption.set(t('releaseFire'));
      } else {
        void fireCaption.set(t(holdKey));
      }

      // AI 回合自动思考与执行
      const active = getActiveActor(match);
      if (match.phase === 'aim' && active && active.controller === 'ai') {
        aiThinkTimer += rawDt;
        if (aiThinkTimer >= 0.48) {
          aiThinkTimer = 0;
          executeActiveAiTurn(match);
        }
      } else {
        aiThinkTimer = 0;
      }

      // 推进确定性战斗物理与子弹时间缩放
      const simDt = app.worldView.consumeTimeScale(rawDt);
      stepMatch(match, simDt);

      // 计算 3D 渐隐预测弹道弧线显示状态
      const human = getHumanControllableActor(match);
      if (human && !match.hotseatBannerPending) {
        const previewPower = dragAim?.active
          ? dragAim.power
          : (chargingKey || chargingButton)
            ? chargePower
            : (human.lastPower ?? 62);
        const element = human.activeMods.includes('blink')
          ? 'blink'
          : human.heroId === 'vex'
            ? 'plasma'
            : human.heroId === 'fizz'
              ? 'cryo'
              : human.heroId === 'rex'
                ? 'singularity'
                : 'fire';
        app.aimPreviewState = {
          visible: true,
          angleDeg: dragAim?.active ? dragAim.angle : human.aimAngle,
          power: previewPower,
          facing: dragAim?.active ? dragAim.facing : human.facing,
          element
        };
        angleBmp.setText(`${Math.round(human.aimAngle)}°`);
        powerBmp.setText(`${Math.round(previewPower)}%`);
      } else {
        app.aimPreviewState = { visible: false };
      }

      // 同步顶部风向、CT 队列与道具栏激活态
      const wVal = Math.abs(match.wind).toFixed(1);
      void windLabel.set(
        Math.abs(match.wind) < 0.05
          ? t('windCalm')
          : match.wind > 0
            ? t('windRight', { val: wVal })
            : t('windLeft', { val: wVal })
      );

      const queue = predictTurnOrder(match, 5)
        .map((u) => (u.isBoss ? 'BOSS' : u.id.toUpperCase()))
        .join(' → ');
      void ctQueueLabel.set(queue);

      if (match.hotseatBannerPending && human) {
        void turnStatusLabel.set(t('hotseatReady', { player: human.team === 0 ? '1P' : '2P' }));
      } else if (match.activeUnitId === 'mecha_drake') {
        void turnStatusLabel.set(t('bossTurn'));
      } else if (active && active.controller === 'ai') {
        void turnStatusLabel.set(t('aiTurn'));
      } else if (human) {
        const hName = t(HERO_KEYS[human.heroId]);
        const key = match.mode === 'hotseat' ? (human.team === 0 ? 'p1Turn' : 'p2Turn') : 'yourTurn';
        const shotExtra = match.shotLimit !== null
          ? ` · ${t('shotsLeft', { left: Math.max(0, match.shotLimit - match.shotsFiredByPlayer), max: match.shotLimit })}`
          : '';
        void turnStatusLabel.set(t(key, { hero: hName }) + shotExtra);
      }

      for (const modId of MOD_ORDER) {
        const btn = modButtons.get(modId);
        const mod = TACTICAL_MODS[modId];
        if (!btn) continue;
        if (!human) {
          btn.setEnabled(false);
          btn.setActive(false);
        } else {
          const isOn = human.activeMods.includes(modId);
          const cd = human.cooldowns[modId] ?? 0;
          const enoughRage = !mod.rageCost || human.rage >= mod.rageCost;
          const enoughSta = isOn || human.stamina >= mod.stamina || (mod.exclusiveWith ?? []).some((ex) => human.activeMods.includes(ex));
          btn.setActive(isOn || (modId === 'pow' && human.rage >= 100));
          btn.setEnabled(cd <= 0 && enoughRage && enoughSta);
        }
      }

      if (match.boss && bossTitleLabel && bossSubLabel) {
        void bossTitleLabel.set(`${t('bossName')}  ${match.boss.hp}/${match.boss.maxHp}`);
        void bossSubLabel.set(
          match.boss.parts.dorsal_turrets?.broken ? t('bossTurretsBroken') : t('bossTurretsIntact')
        );
      }

      // 更新位图伤害飘字动画
      for (let i = popups.length - 1; i >= 0; i--) {
        const p = popups[i];
        p.age += rawDt;
        p.rise += rawDt * 42;
        const pt = app.projectWorldToStage(p.worldX, p.worldY);
        p.node.setPosition(pt.x, pt.y - p.rise);
        p.node.display.alpha = Math.max(0, 1 - p.age / p.life);
        if (p.age >= p.life) {
          p.node.dispose();
          popups.splice(i, 1);
        }
      }

      drawDynamicHud();

      // 胜负结算延时跳转（留出 0.9s 欣赏终结爆破慢镜头）
      if (match.phase === 'ended') {
        if (endTransitionTimer === 0) {
          const kept = app.save.update((data) => {
            recordMatchResult(data, match);
          });
          if (!kept) app.notice = t('saveRefused');
          if (match.outcome === 'victory') app.sound.play('victory');
        }
        endTransitionTimer += rawDt;
        if (endTransitionTimer >= 0.9) {
          endTransitionTimer = -999;
          void app.go('end', { lastOptions: matchOptions });
        }
      }
    },
    dispose: () => kit.dispose()
  };
}

export async function endScreen(app, options = {}) {
  const scope = app.game.engine.createScope();
  const modal = modalRoot(app, scope);
  const kit = createScreenKit(app.game, scope, {
    parent: modal.root,
    semantics: app.semantics,
    sound: app.sound,
    prefix: 'end',
    locale: getLanguage()
  });
  kit.own(modal);

  const tall = app.stage.height > app.stage.width;
  const x = tall ? 18 : 310;
  const width = modal.width - 2*x;
  const y = tall ? 134 : 0;
  const match = app.match;
  const victory = match?.outcome === 'victory';
  const headingKey = victory ? 'victoryTitle' : match?.outcome === 'draw' ? 'drawTitle' : 'defeatTitle';

  kit.panel({
    x,
    y: y + 140,
    width,
    height: 430,
    alpha: 0.93,
    accentColor: victory ? GOLD : ORANGE
  });

  await kit.label(modal.root, t(headingKey), {
    x,
    y: y + 178,
    width,
    align: 'center',
    size: 42,
    color: victory ? GOLD : ORANGE,
    weight: 900
  });

  const starStr = victory
    ? '★'.repeat(match.stars || 1) + '☆'.repeat(3 - (match.stars || 1))
    : '☆☆☆';
  await kit.label(modal.root, t('starsEarned', { stars: starStr }), {
    x,
    y: y + 254,
    width,
    align: 'center',
    size: 24,
    color: CYAN
  });

  const st = match?.stats ?? { damageDealt: 0, shotsHit: 0, shotsFired: 0, pitfallKos: 0, turnsPlayed: 0 };
  await kit.label(modal.root, t('resultSummary', {
    dmg: st.damageDealt,
    hits: st.shotsHit,
    shots: st.shotsFired,
    pitfalls: st.pitfallKos,
    turns: st.turnsPlayed
  }), {
    x,
    y: y + 318,
    width,
    align: 'center',
    size: 16, maxWidth: width - 36,
    color: 0xe6f0ff
  });

  const hasNextCampaign = victory && match?.mode === 'campaign' && match?.stageId && Number(match.stageId.split('-')[1]) < 6;
  const replayOpts = options.lastOptions ?? { mode: match?.mode ?? 'campaign', stageId: match?.stageId ?? 'stage-1' };

  const primaryBtn = await kit.button({
    x: x + 30,
    y: y + 454,
    width: (width - 80) / 2,
    height: 62,
    text: hasNextCampaign ? t('nextStage') : t('again'),
    primary: true,
    onActivate: () => {
      if (hasNextCampaign) {
        const nextNum = Number(match.stageId.split('-')[1]) + 1;
        app.go('play', { ...replayOpts, stageId: `stage-${nextNum}` });
      } else {
        app.go('play', replayOpts);
      }
    }
  });

  await kit.button({
    x: x + width/2 + 10,
    y: y + 454,
    width: (width - 80) / 2,
    height: 62,
    text: t('toTitle'),
    onActivate: () => app.go('title')
  });

  return {
    kit,
    focusFirst: () => primaryBtn.focus(false),
    confirm: () => app.go('play', replayOpts),
    escape: () => app.go('title'),
    dispose: () => kit.dispose()
  };
}

export async function settingsScreen(app) {
  const scope = app.game.engine.createScope();
  const modal = modalRoot(app, scope);
  const kit = createScreenKit(app.game, scope, {
    parent: modal.root,
    semantics: app.semantics,
    sound: app.sound,
    prefix: 'settings',
    locale: getLanguage()
  });
  kit.own(modal);
  const settings = app.save.data.settings;
  const tall = app.stage.height > app.stage.width;
  const left = tall ? 16 : 320;
  const width = modal.width - left*2;
  const inner = tall ? 436 : 460;
  const x = (modal.width-inner) / 2;
  const y = tall ? 104 : 0;

  kit.panel({ x: left, y: y + 110, width, height: 500, alpha: 0.93, accentColor: CYAN });

  await kit.label(modal.root, t('settings'), {
    x: left,
    y: y + 142,
    width,
    align: 'center',
    size: 32,
    color: GOLD,
    weight: 900
  });

  const firstSwitch = await kit.toggle({
    x,
    y: y + 222,
    width: inner,
    text: t('sound'),
    checked: settings.sound,
    onChange: (on) => app.setSetting('sound', on)
  });

  await kit.toggle({
    x,
    y: y + 286,
    width: inner,
    text: t('music'),
    checked: settings.music,
    onChange: (on) => app.setSetting('music', on)
  });

  await kit.toggle({
    x,
    y: y + 350,
    width: inner,
    text: t('reducedMotion'),
    checked: settings.reducedMotion,
    onChange: (on) => app.setSetting('reducedMotion', on)
  });

  await kit.label(modal.root, t('aimHint'), {
    x: left + 20,
    y: y + 428,
    width: width - 40,
    align: 'center',
    size: 13,
    color: CYAN
  });

  await kit.button({
    x,
    y: y + 494,
    width: 210,
    height: 56,
    text: t('language'),
    name: t('languageName'),
    onActivate: () => app.switchLanguage()
  });

  await kit.button({
    x: x + inner - 210,
    y: y + 494,
    width: 210,
    height: 56,
    text: t('close'),
    primary: true,
    onActivate: () => app.go('title')
  });

  return {
    kit,
    focusFirst: () => app.game.keyboard?.focus(firstSwitch.id, { visible: false }),
    escape: () => app.go('title'),
    dispose: () => kit.dispose()
  };
}
