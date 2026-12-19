// 《天穹轰炸：奥术铁砧》五大核心界面：
// 1) titleScreen: 3D 实时浮空群岛动态微缩战场背景 + 欧美潮玩指挥台主菜单；
// 2) setupScreen: 浮空战役选关 / 巨龙突袭编队 / AI 自由对抗 / 双人热座 / 神射靶场整备面板；
// 3) playScreen:  原汁原味《弹弹堂》双模式战斗 HUD（风向罗盘、CT 行动队列、巨龙多部位血条与破招预警、
//                地形坡度仰角扇区、带上次力度记忆游标的蓄力槽、触屏/鼠标反向拉弓手势、8 格战术增幅栏与位图暴击飘字）；
// 4) endScreen:   星章战术评级与伤害统计结算界面；
// 5) settingsScreen: 音效、战歌、减弱特效开关与帧同步协议状态面板。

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

const STAGE_W = 1280;
const STAGE_H = 720;

const HERO_KEYS = {
  buck: 'hero_buck',
  vex: 'hero_vex',
  fizz: 'hero_fizz',
  rex: 'hero_rex'
};

export async function titleScreen(app) {
  const tall = app.stage.height > app.stage.width;
  const kit = createScreenKit(app.game, app.game.scope, {
    semantics: app.semantics,
    sound: app.sound,
    prefix: 'title',
    locale: getLanguage()
  });

  // 背景挂载实时 3D 浮空飞艇群岛动态微缩景观
  if (!app.match || app.screenName === 'title') {
    const diorama = createMatch({ mode: 'skirmish', arenaId: 'skyship_dock', teamSize: 2, seed: app.seed });
    app.dioramaMatch = diorama;
    app.worldView.mountMatch(diorama);
    app.requestWorldDraw?.(3);
  }
  app.sound.playMusic('bgm_sky');

  const panelX = tall ? 22 : 42;
  const panelW = tall ? 496 : 516;
  const innerX = panelX + 26;
  const fullBtnW = panelW - 52;
  const halfBtnW = Math.floor((fullBtnW - 16) / 2);

  // 左侧（竖屏居中）潮玩半透明指挥舱面板，展现后方 3D 浮空水晶群岛与巡航蒸汽飞艇！
  kit.panel({ x: panelX, y: tall ? 110 : 34, width: panelW, height: tall ? 730 : 652, alpha: 0.88, accentColor: GOLD });

  await kit.label(app.game.stage, t('title'), {
    x: innerX,
    y: tall ? 136 : 58,
    size: tall ? 32 : 38,
    color: GOLD,
    weight: 900
  });
  await kit.label(app.game.stage, t('subtitle'), {
    x: innerX + 2,
    y: tall ? 182 : 108,
    size: tall ? 13 : 15,
    color: CYAN,
    weight: 700
  });

  const saveData = app.save.data;
  await kit.label(app.game.stage, t('careerStats', {
    stars: totalCampaignStars(saveData),
    boss: saveData.bossClears,
    wins: saveData.wins,
    pitfalls: saveData.pitfallKos
  }), {
    x: innerX + 2,
    y: tall ? 208 : 136,
    size: 12,
    color: 0xd0e2ff,
    weight: 600
  });

  const baseY = tall ? 246 : 174;
  const btnCampaign = await kit.button({
    x: innerX,
    y: baseY,
    width: fullBtnW,
    height: 68,
    text: t('modeCampaign'),
    sub: t('modeCampaignSub'),
    primary: true,
    onActivate: () => app.go('setup', { mode: 'campaign' })
  });

  await kit.button({
    x: innerX,
    y: baseY + 80,
    width: halfBtnW,
    height: 66,
    text: t('modeBoss'),
    sub: t('modeBossSub'),
    accent: 'boss',
    onActivate: () => app.go('setup', { mode: 'boss' })
  });

  await kit.button({
    x: innerX + halfBtnW + 16,
    y: baseY + 80,
    width: halfBtnW,
    height: 66,
    text: t('modeSkirmish'),
    sub: t('modeSkirmishSub'),
    onActivate: () => app.go('setup', { mode: 'skirmish' })
  });

  await kit.button({
    x: innerX,
    y: baseY + 158,
    width: halfBtnW,
    height: 66,
    text: t('modeHotseat'),
    sub: t('modeHotseatSub'),
    onActivate: () => app.go('setup', { mode: 'hotseat' })
  });

  await kit.button({
    x: innerX + halfBtnW + 16,
    y: baseY + 158,
    width: halfBtnW,
    height: 66,
    text: t('modeRange'),
    sub: t('modeRangeSub'),
    onActivate: () => app.go('setup', { mode: 'range' })
  });

  // 四大英雄速览铭牌
  const infoY = baseY + 236;
  kit.panel({ x: innerX, y: infoY, width: fullBtnW, height: 176, alpha: 0.72, accentColor: CYAN });
  let hy = infoY + 16;
  for (const hid of HERO_ORDER) {
    await kit.label(app.game.stage, `${t(HERO_KEYS[hid])} — ${t(`${HERO_KEYS[hid]}_desc`)}`, {
      x: innerX + 14,
      y: hy,
      size: tall ? 12 : 13,
      color: 0xeaf2ff,
      weight: 600
    });
    hy += 38;
  }

  await kit.button({
    x: innerX,
    y: infoY + 192,
    width: halfBtnW,
    height: 66,
    text: t('settings'),
    onActivate: () => app.go('settings')
  });

  await kit.button({
    x: innerX + halfBtnW + 16,
    y: infoY + 192,
    width: halfBtnW,
    height: 66,
    text: t('language'),
    name: t('languageName'),
    onActivate: () => app.switchLanguage()
  });

  if (app.notice) {
    const nx = tall ? 22 : 588;
    const ny = tall ? 856 : 616;
    const nw = tall ? 496 : 650;
    kit.panel({ x: nx, y: ny, width: nw, height: 68, alpha: 0.92, accentColor: ORANGE });
    await kit.label(app.game.stage, app.notice, {
      x: nx + 20,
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

export async function setupScreen(app, options = {}) {
  const mode = options.mode ?? 'campaign';
  const kit = createScreenKit(app.game, app.game.scope, {
    semantics: app.semantics,
    sound: app.sound,
    prefix: 'setup',
    locale: getLanguage()
  });

  const config = {
    mode,
    stageId: options.stageId ?? `stage-${Math.min(6, app.save.data.unlockedStage || 1)}`,
    trialId: options.trialId ?? 'trial-high-arc',
    heroId: options.heroId ?? 'buck',
    secondHeroId: options.secondHeroId ?? 'vex',
    arenaId: options.arenaId ?? 'skyship_dock',
    aiDifficulty: options.aiDifficulty ?? 'veteran',
    teamSize: options.teamSize ?? 1
  };

  kit.panel({ x: 140, y: 54, width: 1000, height: 612, alpha: 0.93, accentColor: GOLD });

  const headerMap = {
    campaign: 'modeCampaign',
    boss: 'modeBoss',
    skirmish: 'modeSkirmish',
    hotseat: 'modeHotseat',
    range: 'modeRange'
  };
  await kit.label(app.game.stage, t(headerMap[mode] ?? 'modeCampaign'), {
    x: 140,
    y: 78,
    width: 1000,
    align: 'center',
    size: 32,
    color: GOLD,
    weight: 900
  });

  const heroDescLabel = await kit.label(app.game.stage, t(`${HERO_KEYS[config.heroId]}_desc`), {
    x: 190,
    y: 236,
    width: 900,
    align: 'center',
    size: 16,
    color: CYAN
  });

  await kit.choice({
    x: 190,
    y: 174,
    width: 900,
    text: t('pickHero'),
    selected: config.heroId,
    options: HERO_ORDER.map((id) => [id, t(HERO_KEYS[id])]),
    onChange: (id) => {
      config.heroId = id;
      void heroDescLabel.set(t(`${HERO_KEYS[id]}_desc`));
    }
  });

  if (mode === 'campaign') {
    const stars = app.save.data.campaignStars ?? {};
    const row1 = CAMPAIGN_STAGES.slice(0, 3);
    const row2 = CAMPAIGN_STAGES.slice(3, 6);
    const stageBtns = [];

    await kit.label(app.game.stage, t('pickStage'), { x: 190, y: 278, size: 17, color: GOLD });
    for (const [rIdx, list] of [row1, row2].entries()) {
      for (let i = 0; i < list.length; i++) {
        const st = list[i];
        const stStars = '★'.repeat(stars[st.id] ?? 0) + '☆'.repeat(3 - (stars[st.id] ?? 0));
        const btn = await kit.button({
          x: 190 + i * 308,
          y: 312 + rIdx * 82,
          width: 284,
          height: 68,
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
    }
  } else if (mode === 'boss') {
    kit.panel({ x: 190, y: 294, width: 900, height: 185, alpha: 0.78, accentColor: ORANGE });
    await kit.label(app.game.stage, t('bossName'), {
      x: 190,
      y: 320,
      width: 900,
      align: 'center',
      size: 24,
      color: GOLD
    });
    await kit.label(app.game.stage, t('bossAlertBreath'), {
      x: 190,
      y: 368,
      width: 900,
      align: 'center',
      size: 16,
      color: 0xffc8a2
    });
    await kit.label(app.game.stage, t('bossTurretsIntact'), {
      x: 190,
      y: 412,
      width: 900,
      align: 'center',
      size: 15,
      color: CYAN
    });
  } else if (mode === 'range') {
    const tStars = app.save.data.trialStars ?? {};
    const trialBtns = [];
    await kit.label(app.game.stage, t('pickTrial'), { x: 190, y: 294, size: 17, color: GOLD });
    for (let i = 0; i < TRICK_TRIALS.length; i++) {
      const tr = TRICK_TRIALS[i];
      const earned = '★'.repeat(tStars[tr.id] ?? 0) + '☆'.repeat(3 - (tStars[tr.id] ?? 0));
      const btn = await kit.button({
        x: 190 + i * 308,
        y: 332,
        width: 284,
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
      x: 190,
      y: 310,
      width: 900,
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
        x: 190,
        y: 416,
        width: 430,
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
        x: 660,
        y: 416,
        width: 430,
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
        x: 190,
        y: 416,
        width: 900,
        text: '2P Hero',
        selected: config.secondHeroId,
        options: HERO_ORDER.map((id) => [id, t(HERO_KEYS[id])]),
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
    x: 490,
    y: 572,
    width: 340,
    height: 64,
    text: t('deploy'),
    primary: true,
    onActivate: startBattle
  });

  await kit.button({
    x: 190,
    y: 578,
    width: 180,
    height: 52,
    text: t('back'),
    onActivate: () => app.go('title')
  });

  return {
    kit,
    focusFirst: () => launchBtn.focus(false),
    confirm: startBattle,
    escape: () => app.go('title'),
    dispose: () => kit.dispose()
  };
}

export async function playScreen(app, matchOptions = {}) {
  const kit = createScreenKit(app.game, app.game.scope, {
    semantics: app.semantics,
    sound: app.sound,
    prefix: 'play',
    locale: getLanguage()
  });

  const bmpFont = await createCombatBitmapFont(app.game, app.game.scope);
  kit.own({ dispose: () => {} });

  // 建立确定性对局核心并挂载到 2.5D World3D 立体场景
  const match = createMatch({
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
  app.worldView.mountMatch(match);

  const isBossTheme = match.theme.biome === 'volcano' || match.theme.biome === 'boss_volcano';
  app.sound.playMusic(isBossTheme ? 'bgm_boss' : 'bgm_sky');

  // 1) 底层全屏手势层（支持触屏/鼠标反向拉弓瞄准 & 双指捏合缩放看全图）
  const aimSurface = app.game.stage.addChild(app.game.scope.use(new Sprite()));
  kit.own({ remove: () => aimSurface.parent?.removeChild(aimSurface) });
  aimSurface.touchEnabled = true;
  aimSurface.hitArea = { x: 0, y: 0, width: STAGE_W, height: STAGE_H };
  aimSurface.graphics.beginFill(0x000000, 0.001).drawRect(0, 0, STAGE_W, STAGE_H).endFill();

  // 2) 动态战斗矢量叠加画布（世界坐标投影角色血条、仰角扇区量角器、力度蓄力槽与上次力度游标）
  const worldHudSprite = app.game.stage.addChild(app.game.scope.use(new Sprite()));
  kit.own({ remove: () => worldHudSprite.parent?.removeChild(worldHudSprite) });

  // 3) 浮动位图伤害数字容器
  const popupLayer = app.game.stage.addChild(app.game.scope.use(new DisplayObjectContainer()));
  kit.own({ remove: () => popupLayer.parent?.removeChild(popupLayer) });
  const popups = [];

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

  // 4) 顶部《弹弹堂》风向罗盘 + CT 行动顺序条 + 撤退/镜头复位
  kit.panel({ x: 420, y: 12, width: 440, height: 64, alpha: 0.88, accentColor: CYAN });
  const windLabel = await kit.label(app.game.stage, t('windCalm'), {
    x: 436,
    y: 23,
    width: 196,
    align: 'center',
    size: 20,
    color: CYAN,
    weight: 900
  });
  const turnStatusLabel = await kit.label(app.game.stage, '', {
    x: 436,
    y: 49,
    width: 408,
    align: 'center',
    size: 13,
    color: 0xdceaff,
    weight: 700
  });
  const ctQueueLabel = await kit.label(app.game.stage, '', {
    x: 636,
    y: 25,
    width: 212,
    align: 'center',
    size: 13,
    color: GOLD,
    weight: 800
  });

  // 顶部中央巨兽 Boss 血条与破招预警条
  let bossPanel = null;
  let bossTitleLabel = null;
  let bossSubLabel = null;
  if (match.boss) {
    bossPanel = kit.panel({ x: 310, y: 82, width: 660, height: 54, alpha: 0.88, accentColor: ORANGE });
    bossTitleLabel = await kit.label(app.game.stage, `${t('bossName')}  ${match.boss.hp}/${match.boss.maxHp}`, {
      x: 326,
      y: 90,
      width: 628,
      align: 'center',
      size: 15,
      color: GOLD,
      weight: 900
    });
    bossSubLabel = await kit.label(app.game.stage, t('bossTurretsIntact'), {
      x: 326,
      y: 113,
      width: 628,
      align: 'center',
      size: 12,
      color: CYAN
    });
  }
  void bossPanel;

  let bannerAlertTimer = 0;
  const bannerAlertLabel = await kit.label(app.game.stage, '', {
    x: 200,
    y: match.boss ? 142 : 84,
    width: 880,
    align: 'center',
    size: 17,
    color: 0xffd166,
    weight: 900
  });

  await kit.button({
    x: 18,
    y: 16,
    width: 116,
    height: 44,
    text: t('pauseExit'),
    small: true,
    onActivate: () => app.go('title')
  });

  await kit.button({
    x: 144,
    y: 16,
    width: 124,
    height: 44,
    text: t('zoomReset'),
    small: true,
    onActivate: () => app.worldView.resetCameraFraming()
  });

  await kit.button({
    x: 1132,
    y: 16,
    width: 130,
    height: 44,
    text: t('skipTurn'),
    small: true,
    onActivate: () => {
      const actor = getHumanControllableActor(match);
      if (actor) {
        applyTurnCommand(match, { actorId: actor.id, type: COMMAND_TYPES.SKIP, payload: {} });
      }
    }
  });

  // 5) 底部《弹弹堂》双模式战术控制台（左侧走位与仰角微调 + 中部力度蓄力槽 & 8 格战术道具栏 + 右侧蓄力发射巨钮）
  kit.panel({ x: 18, y: 586, width: 1244, height: 122, alpha: 0.9, accentColor: GOLD });

  // 触屏/鼠标友好的走位与精确调角按钮
  await kit.button({
    x: 34,
    y: 602,
    width: 58,
    height: 46,
    text: '◀',
    small: true,
    onActivate: () => stepHumanMove(-1, 0.24)
  });
  await kit.button({
    x: 98,
    y: 602,
    width: 58,
    height: 46,
    text: '▶',
    small: true,
    onActivate: () => stepHumanMove(1, 0.24)
  });
  await kit.button({
    x: 168,
    y: 602,
    width: 58,
    height: 46,
    text: '▲°',
    small: true,
    onActivate: () => adjustHumanAngle(2)
  });
  await kit.button({
    x: 232,
    y: 602,
    width: 58,
    height: 46,
    text: '▼°',
    small: true,
    onActivate: () => adjustHumanAngle(-2)
  });

  const angleBmp = bmpFont.createText(app.game.stage, '42°', { x: 105, y: 676, size: 24, color: CYAN });
  const powerBmp = bmpFont.createText(app.game.stage, '62%', { x: 230, y: 676, size: 24, color: GOLD });

  // 8 格战术增幅道具栏（+1 / +2 / 三叉戟 / 过载 / 跃迁飞梭 / 护盾 / 急救 / POW 必杀）
  const modButtons = new Map();
  for (let i = 0; i < MOD_ORDER.length; i++) {
    const modId = MOD_ORDER[i];
    const modDef = TACTICAL_MODS[modId];
    const btn = await kit.button({
      x: 310 + i * 86,
      y: 598,
      width: 80,
      height: 50,
      text: t(`mod_${modId}`),
      sub: `[${modDef.slot}]`,
      small: true,
      accent: modId === 'pow' ? 'pow' : null,
      onActivate: () => triggerHumanMod(modId)
    });
    modButtons.set(modId, btn);
  }

  // 右侧「按住蓄力松手开火」主按钮（支持鼠标/触屏长按蓄力松手即射，与 Space 同步！）
  const fireFace = app.game.stage.addChild(app.game.scope.use(new Sprite()));
  kit.own({ remove: () => fireFace.parent?.removeChild(fireFace) });
  fireFace.x = 1012;
  fireFace.y = 598;
  fireFace.touchEnabled = true;
  fireFace.hitArea = { x: 0, y: 0, width: 234, height: 96 };
  const fireCaption = await kit.label(app.game.stage, t('holdFire'), {
    x: 1012,
    y: 634,
    width: 234,
    align: 'center',
    size: 17,
    color: 0xfff8ea,
    weight: 900
  });

  // 顶层前景计量条画布（挂载在底部与顶部面板之上，清晰绘制刻度力度槽、黄金记忆游标、体力槽、怒气槽与巨龙血条！）
  const foregroundHudSprite = app.game.stage.addChild(app.game.scope.use(new Sprite()));
  kit.own({ remove: () => foregroundHudSprite.parent?.removeChild(foregroundHudSprite) });

  let chargingKey = false;
  let chargingButton = false;
  let chargePower = 0;
  let chargeDir = 1;
  let dragAim = null; // { facing, angle, power, active }
  let aiThinkTimer = 0;
  let angleSoundCooldown = 0;
  let endTransitionTimer = 0;

  const fireControl = kit.own(
    createActionControl({
      input: app.game.pointer,
      target: fireFace,
      onPressChange: (pressed) => {
        if (pressed) {
          if (canHumanAct()) {
            chargingButton = true;
            chargePower = 6;
            chargeDir = 1;
          }
        } else if (chargingButton) {
          chargingButton = false;
          commitChargeFire();
        }
        paintFireButton();
      }
    })
  );

  function paintFireButton() {
    const active = chargingButton || chargingKey;
    const g = fireFace.graphics;
    g.clear();
    g.beginFill(0x060a14, 0.85).drawRoundRect(0, 4, 234, 96, 16, 16).endFill();
    g.lineStyle(2.5, INK, 1)
      .beginFill(active ? 0xff3b1f : 0xff6e24, 1)
      .drawRoundRect(0, active ? 2 : 0, 234, 96, 16, 16)
      .endFill();
    g.lineStyle(2, GOLD, 0.95).drawRoundRect(3, (active ? 2 : 0) + 3, 228, 90, 13, 13).lineStyle(0);
    void fireControl;
  }
  paintFireButton();

  // 手势绑定：在战场空白处拖拽反向拉弓瞄准，双指捏合缩放视距
  let lastPinchScale = 1;
  kit.own(
    createGestures({
      engine: app.game.engine,
      scope: app.game.scope,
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
          if (gesture.phase === 'move') {
            app.worldView.panBy(-gesture.deltaX * 0.025, gesture.deltaY * 0.025);
          }
          return;
        }
        if (gesture.phase === 'start' || gesture.phase === 'move') {
          // 反向弹弓矢量：向后下方拉，炮弹向前上方射！
          const pullX = gesture.startX - gesture.x;
          const pullY = -(gesture.startY - gesture.y); // 屏幕向下拉 = 向上仰射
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

  function commitChargeFire() {
    const actor = getHumanControllableActor(match);
    if (!actor) {
      chargePower = 0;
      return;
    }
    const power = clamp(Math.round(chargePower), 6, 100);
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
      const headPt = app.projectWorldToStage(actor.x, actor.y + 2.85);
      const barW = 76;
      const barH = 9;
      const bx = headPt.x - barW * 0.5;
      const by = headPt.y;
      const ratio = clamp(actor.hp / actor.maxHp, 0, 1);
      const barColor = actor.team === 0 ? 0x35f08a : 0xff4c42;

      g.beginFill(0x070d19, 0.88).drawRoundRect(bx - 2, by - 2, barW + 4, barH + 4, 5, 5).endFill();
      g.beginFill(barColor, 0.96).drawRoundRect(bx, by, Math.max(2, barW * ratio), barH, 3, 3).endFill();
      if (actor.shieldTurns > 0) {
        g.lineStyle(2, CYAN, 0.95).drawRoundRect(bx - 3, by - 3, barW + 6, barH + 6, 6, 6).lineStyle(0);
      }
    }

    // 2) 为当前操作英雄绘制经典《弹弹堂》坡度仰角扇区量角器（Protractor Sector）
    if (activeHuman) {
      const center = app.projectWorldToStage(activeHuman.x, activeHuman.y + 1.32);
      const bounds = getActorAngleBounds(match, activeHuman);
      const r = 68;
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
    const barX = 310;
    const barY = 658;
    const barW = 682;
    const barH = 20;

    fg.lineStyle(2, 0x3b5884, 0.95).beginFill(0x091120, 0.96).drawRoundRect(barX, barY, barW, barH, 8, 8).endFill().lineStyle(0);
    const displayPower = dragAim?.active
      ? dragAim.power
      : (chargingKey || chargingButton)
        ? chargePower
        : (activeHuman?.lastPower ?? 62);

    if (displayPower > 0) {
      const fillW = clamp(displayPower / 100, 0, 1) * (barW - 4);
      const fillCol = (chargingKey || chargingButton || dragAim?.active) ? ORANGE : 0x1eaad6;
      const fillAlpha = (chargingKey || chargingButton || dragAim?.active || activeHuman?.lastPower !== null) ? 0.94 : 0.42;
      fg.beginFill(fillCol, fillAlpha).drawRoundRect(barX + 2, barY + 2, Math.max(4, fillW), barH - 4, 6, 6).endFill();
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
      fg.lineStyle(1, 0x2e4a72, 0.8).beginFill(0x09101d, 0.95).drawRoundRect(barX, 686, 330, 11, 5, 5).endFill().lineStyle(0);
      fg.beginFill(0x2ee6a6, 0.96).drawRoundRect(barX + 1, 687, Math.max(2, 328 * staRatio), 9, 4, 4).endFill();

      fg.lineStyle(1, 0x2e4a72, 0.8).beginFill(0x09101d, 0.95).drawRoundRect(barX + 352, 686, 330, 11, 5, 5).endFill().lineStyle(0);
      fg.beginFill(rageRatio >= 1 ? PURPLE : GOLD, 0.96)
        .drawRoundRect(barX + 353, 687, Math.max(2, 328 * rageRatio), 9, 4, 4)
        .endFill();
    }

    // Boss 顶部前景进度血条绘制
    if (match.boss && match.boss.alive) {
      const bRatio = clamp(match.boss.hp / match.boss.maxHp, 0, 1);
      fg.beginFill(0x13080e, 0.92).drawRoundRect(334, 126, 612, 8, 4, 4).endFill();
      fg.beginFill(match.boss.coreExposed ? CYAN : 0xff4626, 0.98)
        .drawRoundRect(335, 127, Math.max(4, 610 * bRatio), 6, 3, 3)
        .endFill();
    }
  }

  return {
    kit,
    escape: () => app.go('title'),
    update(rawDt) {
      angleSoundCooldown = Math.max(0, angleSoundCooldown - rawDt);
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
        void fireCaption.set(t('holdFire'));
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
          p.node.display.parent?.removeChild(p.node.display);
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
  const kit = createScreenKit(app.game, app.game.scope, {
    semantics: app.semantics,
    sound: app.sound,
    prefix: 'end',
    locale: getLanguage()
  });

  const match = app.match;
  const victory = match?.outcome === 'victory';
  const headingKey = victory ? 'victoryTitle' : match?.outcome === 'draw' ? 'drawTitle' : 'defeatTitle';

  kit.panel({
    x: 310,
    y: 140,
    width: 660,
    height: 430,
    alpha: 0.93,
    accentColor: victory ? GOLD : ORANGE
  });

  await kit.label(app.game.stage, t(headingKey), {
    x: 310,
    y: 178,
    width: 660,
    align: 'center',
    size: 42,
    color: victory ? GOLD : ORANGE,
    weight: 900
  });

  const starStr = victory
    ? '★'.repeat(match.stars || 1) + '☆'.repeat(3 - (match.stars || 1))
    : '☆☆☆';
  await kit.label(app.game.stage, t('starsEarned', { stars: starStr }), {
    x: 310,
    y: 254,
    width: 660,
    align: 'center',
    size: 24,
    color: CYAN
  });

  const st = match?.stats ?? { damageDealt: 0, shotsHit: 0, shotsFired: 0, pitfallKos: 0, turnsPlayed: 0 };
  await kit.label(app.game.stage, t('resultSummary', {
    dmg: st.damageDealt,
    hits: st.shotsHit,
    shots: st.shotsFired,
    pitfalls: st.pitfallKos,
    turns: st.turnsPlayed
  }), {
    x: 310,
    y: 318,
    width: 660,
    align: 'center',
    size: 16,
    color: 0xe6f0ff
  });

  const hasNextCampaign = victory && match?.mode === 'campaign' && match?.stageId && Number(match.stageId.split('-')[1]) < 6;
  const replayOpts = options.lastOptions ?? { mode: match?.mode ?? 'campaign', stageId: match?.stageId ?? 'stage-1' };

  const primaryBtn = await kit.button({
    x: 360,
    y: 454,
    width: 260,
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
    x: 660,
    y: 454,
    width: 260,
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
  const kit = createScreenKit(app.game, app.game.scope, {
    semantics: app.semantics,
    sound: app.sound,
    prefix: 'settings',
    locale: getLanguage()
  });
  const settings = app.save.data.settings;

  kit.panel({ x: 320, y: 110, width: 640, height: 500, alpha: 0.93, accentColor: CYAN });

  await kit.label(app.game.stage, t('settings'), {
    x: 320,
    y: 142,
    width: 640,
    align: 'center',
    size: 32,
    color: GOLD,
    weight: 900
  });

  const firstSwitch = await kit.toggle({
    x: 410,
    y: 222,
    width: 460,
    text: t('sound'),
    checked: settings.sound,
    onChange: (on) => app.setSetting('sound', on)
  });

  await kit.toggle({
    x: 410,
    y: 286,
    width: 460,
    text: t('music'),
    checked: settings.music,
    onChange: (on) => app.setSetting('music', on)
  });

  await kit.toggle({
    x: 410,
    y: 350,
    width: 460,
    text: t('reducedMotion'),
    checked: settings.reducedMotion,
    onChange: (on) => app.setSetting('reducedMotion', on)
  });

  await kit.label(app.game.stage, t('netSeamNote'), {
    x: 340,
    y: 428,
    width: 600,
    align: 'center',
    size: 13,
    color: CYAN
  });

  await kit.button({
    x: 410,
    y: 494,
    width: 210,
    height: 56,
    text: t('language'),
    name: t('languageName'),
    onActivate: () => app.switchLanguage()
  });

  await kit.button({
    x: 660,
    y: 494,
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
