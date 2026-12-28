import { observeDisplay } from '@egret/engine/display';
// 五行牌阵 · 入口：把逻辑层的事件表翻译成演出。
//
// 这一层只做四件事：
//   1. 搭台——背景、立绘、棋盘；
//   2. 收输入——拖相邻两格、点选两格、点手牌、结束回合；
//   3. 演事件——把 battle.mjs 吐出来的事件表排进演出队列；
//   4. 走流程——三关、奖励三选一、胜负。
//
// 一条纪律：**这里只读 battle 的状态，绝不改它。**
// 一旦表现层开始顺手改状态，就会出现"动画播完了但数据没变"或反过来的一类 bug，
// 而且查起来毫无线索——因为真相有两个地方在写。
//
// 演出是串行的：队列非空时锁输入。玩家连点会把几段演出叠在一起，
// 画面立刻变成一团乱麻（设计文档 10.2）。

import { Bitmap, createSharedMaterial2D, DisplayObjectContainer, Sprite } from '@egret/engine';
import { play as enginePlay } from '@egret/engine/play';
import { createUiSemantics } from '@egret/engine/ui/semantics';
import { createUiTester } from '@egret/engine/ui/testing';
import { createBrowserSemantics } from '@egret/engine/web/semantics';

import { BONDS, ENEMIES, addCard, canPlay, createBattle, endTurn, playCard, previewSwap, forecastSwap, movesFrom, nextForecast, rewardChoices, swapAndSettle } from './core/battle.mjs';
import { createAutoPass } from './core/auto-pass.mjs';
import { ELEMENT_INFO, ELEMENT_ORDER, STARTER_DECK } from './core/cards.mjs';
import { loadPortraitAtlas } from './portrait/atlas.mjs';
import { artUrl } from './view/art-url.mjs';
import { createHud } from './ui/hud.mjs';
import { createBoardInput } from './view/board-input.mjs';
import { createAudio } from './view/audio.mjs';
import { cascadeTempo, createBoardView } from './view/board-view.mjs';
import { PALETTE } from './view/draw.mjs';
import { createFx } from './view/fx.mjs';
import { BOARD, ENEMY_SPOT, ENERGY_SLOTS, HERO_SPOT, STAGE, cellCentre } from './view/layout.mjs';
import { preparePhaseLight, createPhaseLight } from './view/phase-light.mjs';
import { buildPortrait } from './view/portrait.mjs';
import { createSequence, ease } from './view/sequence.mjs';
import { createSpinePortrait } from './view/spine43-portrait.mjs';
import { createTilePainter } from './view/tile-atlas.mjs';

const canvas = document.querySelector('#stage');
const stageBox = document.querySelector('#stage-box');
const semantics = createUiSemantics({ maxNodes: 2048 });
const observeSpine = new URLSearchParams(location.search).has('spine-check');
let boardInput, titleArt, battleArt, enemyLayer, encounters, ready = false;
let currentRewards = [];

import { bosses, moves, bonds, elements } from './ui/english.mjs';

const english = new URLSearchParams(location.search).get('lang') === 'en';
const currentBoss = enemy => english ? bosses[enemy.id].name : enemy.name;
const audio = createAudio();
const sequence = createSequence();
const autoPass = createAutoPass();

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let shakeOn = !reducedMotion.matches;
const shake = (power, seconds) => {
  if (shakeOn && !reducedMotion.matches) fx?.shake(power, seconds);
};

// ── 状态 ────────────────────────────────────────────────────────
// battle 是唯一真相；view / hud / fx 都是它的投影。
let battle = null;
let view = null;
let hud = null;
let fx = null;
let light = null;
let hero = null;
let enemy = null;
let enemySprite = null;
const enemyRigs = new Map();
const heroMotion = { name: 'idle', time: 0 };
const enemyMotion = { name: 'idle', time: 0 };
// The prepared motion peaks put the focus just above the open palm.
const gatherSpots = { gather: { x: 194, y: 578 }, gatherBurst: { x: 182, y: 579 } };
const bossAttacks = {
  shanjiao: { label: '山魈·沉肩', cue: 'guard', kind: 'wood', shake: 12 },
  chijiao: { label: '赤蛟·卷潮', cue: 'cast', kind: 'water', shake: 15 },
  hundun: { label: '混沌·踏阵', cue: 'boom', kind: 'earth', shake: 19 },
};
let lastImpact = null;
let vitals = null;
let enemyStrike = null;
let world = null;
let boardLayer = null;
let paintTile = null;
let fxLayer = null;
let flashLayer = null;
/** 引擎的 Scope：所有显示对象都登记在它下面，关页面时统一回收。 */
let gameScope = null;
/** 引擎给的那个冻结对象，报错重启帧循环时要用。 */
let runtime = null;

/** 一局（三关）的进度：打到第几关、还剩多少气血、额外拿到的牌。 */
let run = null;
/** 覆盖层锁：'title' / 'reward' / 'over' / 'pending' / null。非 null 时输入全关。 */
let lock = 'title';

// One portrait canvas: the engine uses the same design units for board art, UI and input.

// ── 背景 ────────────────────────────────────────────────────────
function paintBackdrop(g) {
  g.beginFill(0x080705, 0.52).drawEllipse(360, 309, 318, 36).endFill();
}

/** Bronze rim and engraved wells are static, below the moving tiles. */
function paintBoardTray(g) {
  const { x, y, cell, size } = BOARD;
  const side = cell * size;
  g.beginFill(0x090d0b).drawRoundRect(x - 18, y - 13, side + 36, side + 30, 28).endFill();
  g.beginFill(0x51422d).drawRoundRect(x - 16, y - 15, side + 32, side + 27, 24).endFill();
  g.beginFill(0xad8951).drawRoundRect(x - 13, y - 12, side + 26, side + 22, 21).endFill();
  g.beginFill(0x293d34).drawRoundRect(x - 10, y - 9, side + 20, side + 16, 17).endFill();
  g.beginFill(0x152321).drawRoundRect(x - 6, y - 5, side + 12, side + 9, 13).endFill();

  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const left = x + col * cell + 3;
      const top = y + row * cell + 3;
      const span = cell - 6;
      g.beginFill(0x0c1411).drawRoundRect(left, top, span, span, 16).endFill();
      g.beginFill((row + col) % 2 === 0 ? 0x172825 : 0x1a2c29)
        .drawRoundRect(left + 2, top + 3, span - 4, span - 6, 14).endFill();
    }
  }

  // Small copper inlays mark the corners without encroaching on the puzzle cells.
  for (const edge of [x - 11, x + side + 11]) {
    for (const top of [y + 8, y + side - 9]) {
      g.beginFill(0xe2bd7d).drawCircle(edge, top, 2.4).endFill();
    }
  }
}

// ── 搭台 ────────────────────────────────────────────────────────
function coverBitmap(parent, scope, lease, verticalAlignment = 0.5) {
  const node = parent.addChild(scope.use(new Bitmap(lease)));
  const { width, height } = lease.value;
  const scale = Math.max(STAGE.width / width, STAGE.height / height);
  node.scaleX = node.scaleY = scale;
  node.x = (STAGE.width - width * scale) / 2;
  node.y = (STAGE.height - height * scale) * verticalAlignment;
  return node;
}

function buildArena(game, arenaTexture, tileTexture) {
  const { scope } = game;
  paintTile = createTilePainter({ Bitmap, Sprite, scope, textureLease: tileTexture });
  coverBitmap(battleArt, scope, arenaTexture);

  // 背景和整屏闪光固定在舞台上，避免贴边图形被镜头震动裁断。
  const backdrop = battleArt.addChild(scope.use(new Sprite()));
  paintBackdrop(backdrop.graphics);
  world = battleArt.addChild(scope.use(new DisplayObjectContainer()));

  enemyLayer = world.addChild(scope.use(new DisplayObjectContainer()));
  const heroLayer = world.addChild(scope.use(new DisplayObjectContainer()));
  heroLayer.addChild(hero.holder);

  const tray = world.addChild(scope.use(new Sprite()));
  paintBoardTray(tray.graphics);
  boardLayer = world.addChild(scope.use(new DisplayObjectContainer()));
  world.addChild(fxLayer);
  flashLayer = battleArt.addChild(scope.use(new DisplayObjectContainer()));
  fx = createFx({ Sprite, createSharedMaterial2D, scope, world, layer: fxLayer, flashLayer, reducedMotion: () => reducedMotion.matches });
}

function buildCover(game, titleTexture, material) {
  const { world: stage, scope } = game;
  battleArt = stage.addChild(scope.use(new DisplayObjectContainer()));
  battleArt.visible = false;
  fxLayer = scope.use(new DisplayObjectContainer());
  titleArt = stage.addChild(scope.use(new DisplayObjectContainer()));
  coverBitmap(titleArt, scope, titleTexture, 0.38);
  // Same dark-jade fade as the original cover, now rendered by Egret.
  const shade = titleArt.addChild(scope.use(new Sprite()));
  const stops = [[0, 0.18], [0.27, 0], [0.42, 0], [0.56, 0.25], [0.74, 0.85], [0.92, 0.98], [1, 1]];
  shade.graphics.beginLinearGradientFill(0, 0, 0, STAGE.height,
    stops.map(([offset, alpha]) => ({ offset, alpha, color: 0x0d1715 })))
    .drawRect(0, 0, STAGE.width, STAGE.height).endFill();
  light = createPhaseLight({scope, title:titleArt, board:fxLayer, material, reduced:()=>reducedMotion.matches});
}

// ── 一局的开始与结束 ────────────────────────────────────────────

function paintEnemy(id) {
  if (enemy) enemy.holder.visible = false;
  enemy = enemyRigs.get(id);
  enemySprite = enemy.holder;
  const { x, y, width } = ENEMY_SPOT.placement[id];
  enemy.place(x, y, width / enemy.width);
  enemySprite.alpha = 1;
  enemySprite.visible = true;
  setMotion(enemyMotion, 'idle');
  setMotion(heroMotion, 'idle');
  hero.place(HERO_SPOT.x, HERO_SPOT.y, HERO_SPOT.width / hero.width);
}

function startBattle(index) {
  sequence.clear();
  fx.clear();
  light.clear();
  clearSelection();
  closeAttackCue();
  lastImpact = null;
  vitals = null;
  enemyStrike = null;

  battle = createBattle({
    seed: (Date.now() ^ (index * 7919)) >>> 0,
    deck: [...STARTER_DECK, ...run.extra],
    enemy: ENEMIES[index],
    heroHp: run.heroHp, mastery:run.mastery,
  });

  if (view) view.reset(battle.board);
  else view = createBoardView({
    battle,
    Sprite,
    scope: gameScope,
    layer: boardLayer,
    geometry: { x: BOARD.x, y: BOARD.y, cell: BOARD.cell },
    paintTile, light,
  });

  paintEnemy(battle.enemy.id);
  if (lock !== 'title') audio.setScene(battle.enemy.id);
  hud.resetHand();
  hud.render(battle);
  hud.banner(english ? bosses[battle.enemy.id].entrance : `${battle.enemy.name}　${battle.enemy.title}`, 1700);
}

/** A native page or modal owns the input; the board stays untouched beneath it. */
function hideOverlays() {
  boardInput?.cancel();
  hud.hideOverlays();
  if (titleArt) titleArt.visible = false;
  if (battleArt) battleArt.visible = true;
}

function beginRun(index = 0) {
  return encounters.enter({ index, heroHp: 1000, extra: [], bestChain: 0 });
}

/** 打完一关：先让演出把最后一帧画完，再切界面。 */
function endOfBattle() {
  run.bestChain = Math.max(run.bestChain, battle.bestChain);
  const won = battle.over === 'win';
  lock = 'pending';
  setMotion(heroMotion, won ? 'win' : 'lose');
  setMotion(enemyMotion, won ? 'lose' : 'win');
  if (won) {
    run.heroHp = Math.max(1, Math.round(battle.hero.hp));
    audio.win();
    fx.burst(ENEMY_SPOT.x, ENEMY_SPOT.y, null, 20);
    fx.flash(0.18, 0.25);
  } else {
    audio.lose();
    fx.flash(0.28, 0.3);
  }
  const duration = Math.max(hero.clips[heroMotion.name].duration, enemy.clips[enemyMotion.name].duration);
  sequence.wait(duration * 1000);
  sequence.call(() => {
    if (won && run.index < ENEMIES.length - 1) showReward();
    else showOver(battle.over);
  });
}

function showReward() {
  lock = 'reward';
  boardInput?.cancel();
  currentRewards = rewardChoices(battle, 3);
  hud.showReward({enemyName: currentBoss(battle.enemy), heroHp: run.heroHp, cards: currentRewards});
}

function chooseReward(id) {
  if (lock !== 'reward') return;
  const card = currentRewards.find(item => item.id === id);
  if (!card) return;
  audio.unlock();
  audio.reward();
  run.extra.push(card.id);
  run.mastery=card.mastery??null;
  addCard(battle, card);
  nextBattle();
}

function nextBattle() {
  // The choice was already applied. Waiting or retrying must never grant it again.
  return encounters.enter({ ...run, index: run.index + 1 });
}

function showOver(result) {
  lock = 'over';
  boardInput?.cancel();
  audio.setScene(null);
  hud.showOver({ result, index: run.index, enemyName: currentBoss(battle.enemy), heroHp: Math.round(battle.hero.hp), bestChain: run.bestChain });
}

// ── 锁 ──────────────────────────────────────────────────────────
const locked = () => lock !== null || hud?.modalOpen || !battle || sequence.busy || battle.phase !== 'player' || battle.over !== null;

// ── 演出：事件表 → 画面 ─────────────────────────────────────────
//
// 按事件顺序排入队列。格子归属在各段开始或完成时更新，让下落能接上
// 前一段刚生成的特殊块，也让下一次消除找到已经落定的方块。

function showEnergy(event) {
  const index = ELEMENT_ORDER.indexOf(event.element);
  const slot = ENERGY_SLOTS[index] ?? ENERGY_SLOTS[0];
  const from = {
    x: BOARD.x + (event.centre.x + .5) * BOARD.cell,
    y: BOARD.y + (event.centre.y + .5) * BOARD.cell,
  };
  const shown = vitals;
  const onArrive = () => {
    if (vitals !== shown) return;
    const previous = shown.energy[event.element];
    const gain = event.total - previous;
    if (gain <= 0) return;
    shown.energy[event.element] = event.total;
    hud.pulse(event.element);
    if (!reducedMotion.matches && battle.hand.some(card => card.element === event.element && card.cost > previous && card.cost <= event.total)) {
      hud.floater('+' + gain, { x: slot.x, y: slot.y - 29, kind: 'info', element: event.element });
    }
    renderBattle();
  };
  if (reducedMotion.matches) onArrive();
  else fx.orb(from, slot, index, { ms: 280, via: gatherSpots[heroMotion.name], onArrive });
  // 球是并行飞的，不进队列等它——不然每消一次都要多等小半秒
}

function snapshotVitals() {
  const { hero, enemy, energy, turn, steps } = battle;
  return { hero: { hp: hero.hp, shield: hero.shield }, enemy: { hp: enemy.hp, shield: enemy.shield }, energy: { ...energy }, turn, steps };
}

// 逻辑已结算。画面上的血条和护盾沿演出队列逐次结算。
const renderBattle = () => hud.render(battle, {
  vitals: vitals ?? battle,
  resolving: vitals !== null,
  enemyStrike,
});

function play(events, before) {
  vitals = before;
  const cast = events.find((event) => event.type === 'cast')?.card;
  if (cast) vitals.energy[cast.element] -= cast.cost;
  const incoming = events.find((event) => event.type === 'damage' && event.to === 'hero');
  // 本次攻击播完再显示下一招和新回合，避免上下两处分别显示两招。
  enemyStrike = incoming ? { name: incoming.source, damage: incoming.total } : null;
  renderBattle();
  const tempo = cascadeTempo(events);
  let strikeCard = null;

  for (let i = 0; i < events.length; i++) {
    const event = events[i];
    switch (event.type) {
      case 'swap':
        view.playSwap(event, sequence);
        sequence.call(() => audio.swap());
        break;

      case 'combo':
        sequence.call(() => audio.combo());
        break;

      case 'clearStep': {
        const chain = event.chain ?? 1;
        const durationScale = tempo(chain);
        const next = events[i + 1];
        const charge = next?.type === 'energy' ? next : null;
        if (charge) i++;
        view.playClear(event, sequence, fx, durationScale, () => {
          // 连锁中间层都显示到账，密集声画重音每三层触发一次。
          const accent = durationScale >= .5 || chain % 3 === 0;
          if (accent) gatherFromBoard(event.combo);
          if (charge) showEnergy(charge);
          if (!accent) return;
          audio.clear(chain, event);
          if (chain >= 2) hud.chain(chain);
          if (event.combo) {
            hud.combo(event.cleared.length);
            shake(14, 0.25);
          } else {
            shake(1.5 + Math.min(chain, 6) * 1.6, 0.15);
          }
        });
        break;
      }

      case 'fall':
        view.playFall(event, sequence, tempo(event.chain));
        break;

      case 'paint':
        view.playRepaint(event, sequence);
        sequence.call(() => audio.guard());
        break;

      case 'clear':
        view.playCleared(event, sequence, fx, () => {
          gatherFromBoard(false);
          audio.boom();
        });
        break;

      case 'flood':
        sequence.call(() => hud.banner(english ? `${elements[event.kind]} flood` : `水淹全场　落下的都是${ELEMENT_INFO[event.kind]?.name ?? '同色'}`, 1300));
        break;

      case 'energy':
        sequence.call(() => showEnergy(event));
        break;

      case 'cast':
        if (events.some((entry) => entry.type === 'damage' && entry.to === 'enemy' && entry.source === event.card.name)) {
          strikeCard = event.card;
        } else {
          queueAttack(hero, heroMotion, () => audio.cast(Boolean(event.card.ult)));
        }
        break;

      case 'echo':
        sequence.call(() => hud.banner(english ? 'Echo · cast again' : '残响　再触发一次', 900));
        break;

      case 'bond': {
        const bond = BONDS[event.id];
        sequence.call(() => hud.banner(english ? `${bonds[event.id]} active` : bond ? `${bond.name}　触发` : event.id, 1000));
        break;
      }

      case 'damage':
        if (strikeCard?.name === event.source && event.to === 'enemy') {
          const card = strikeCard;
          queueAttack(hero, heroMotion, () => audio.cast(Boolean(card.ult)), () => showImpact(event));
          strikeCard = null;
        } else if (event.to === 'hero') {
          const boss = bossAttacks[battle.enemy.id];
          queueAttack(enemy, enemyMotion, () => {
            hud.attackCue(english ? `${bosses[battle.enemy.id].cue} · ${moves[event.source]}` : boss.label + '　' + event.source, battle.enemy.id);
            audio[boss.cue]();
          }, () => showImpact(event, boss));
        } else {
          sequence.call(() => showImpact(event));
          sequence.wait(130);
        }
        break;

      case 'absorb':
        // 核心紧接着发出 damage，护盾和伤害数字共用它的命中关键帧。
        break;

      case 'shield':
        sequence.call(() => {
          audio.guard();
          const at = event.to === 'enemy' ? enemyFloat() : heroFloat();
          vitals[event.to ?? 'hero'].shield += event.amount;
          hud.floater(english ? `+${event.amount} shield` : `+盾 ${event.amount}`, { ...at, kind: 'shield' });
          renderBattle();
        });
        break;

      case 'heal':
        sequence.call(() => {
          if (event.amount > 0) {
            audio.heal();
            vitals.hero.hp += event.amount;
            hud.floater(`+${event.amount}`, { ...heroFloat(), kind: 'heal' });
          }
          renderBattle();
        });
        break;

      case 'regrow':
        sequence.call(() => hud.floater(english ? `+${event.amount} HP` : `回春 ${event.amount}`, { ...heroFloat(), kind: 'heal' }));
        break;

      case 'poison':
        sequence.call(() => {
          const at = event.to === 'hero' ? heroFloat() : enemyFloat();
          hud.floater(english ? `Poison ${event.amount}` : `毒 ${event.amount}`, { ...at, kind: 'info' });
          renderBattle();
        });
        break;

      case 'poisonTick':
        sequence.call(() => {
          const at = event.to === 'hero' ? heroFloat() : enemyFloat();
          vitals[event.to].hp = Math.max(0, vitals[event.to].hp - event.amount);
          hud.floater(`-${event.amount}`, { ...at, kind: 'damage' });
          renderBattle();
        });
        sequence.wait(120);
        break;

      case 'draw':
        sequence.call(() => audio.draw());
        break;

      case 'delay':
        sequence.call(() => hud.banner(english ? `Delay +${event.amount}` : `敌人出手推迟 ${event.amount} 步`, 900));
        break;

      case 'buff':
        sequence.call(() => hud.banner(english ? 'Attack up' : '下一击加重', 900));
        break;

      case 'reshuffle':
        sequence.call(() => {
          view.reset();
          clearSelection();
          hud.banner(english ? 'Reshuffling…' : '无解，重排', 1000);
          audio.refuse();
        });
        break;

      case 'wait':
        // 敌人这回合不动手，但要给玩家一个"它确实动过"的停顿
        sequence.call(() => hud.banner(english ? `Countdown ${event.countdown}` : `倒计时 ${event.countdown} 步`, 800));
        sequence.wait(240);
        break;

      case 'turn':
        sequence.call(() => {
          vitals.hero.shield = battle.hero.shield;
          renderBattle();
          audio.draw();
        });
        break;

      default:
        break;
    }
  }

  // 收尾：把界面同步到最终状态，再看要不要切场景
  sequence.call(() => {
    vitals = null;
    enemyStrike = null;
    hud.render(battle);
    if (battle.over) endOfBattle();
  });
}

const heroFloat = () => ({ x: HERO_SPOT.x + 40, y: HERO_SPOT.y - 170 });
const enemyFloat = () => ({ x: ENEMY_SPOT.x, y: ENEMY_SPOT.y - 30 });

function showImpact(event, boss) {
  const toHero = event.to === 'hero';
  const at = toHero ? heroFloat() : enemyFloat();
  const shown = vitals[event.to];
  const absorbed = event.total - event.amount;
  const attacker = toHero ? enemyMotion : heroMotion;
  lastImpact = {
    actor: toHero ? 'enemy' : 'hero', boss: battle.enemy.id,
    at: performance.now(), time: attacker.time, clip: attacker.name,
  };
  if (absorbed > 0) {
    shown.shield = Math.max(0, shown.shield - absorbed);
    hud.floater(english ? `Block ${absorbed}` : `挡 ${absorbed}`, { ...at, x: at.x + 68, kind: 'shield' });
  }
  if (event.amount > 0) {
    setMotion(toHero ? heroMotion : enemyMotion, 'hit');
    light.hit(toHero ? hero.holder : enemySprite, toHero);
    shown.hp = Math.max(0, shown.hp - event.amount);
    hud.floater(`-${event.amount}`, { ...at, kind: 'damage' });
  }
  if (boss) {
    audio.enemyHit();
    shake(boss.shake, 0.24);
    fx.bossImpact(battle.enemy.id, at.x, at.y);
    fx.burst(at.x, at.y, ELEMENT_ORDER.indexOf(boss.kind), 10);
  } else {
    audio.hit();
    shake(event.crit ? 16 : 9, 0.22);
    fx.burst(ENEMY_SPOT.x, ENEMY_SPOT.y, null, event.crit ? 16 : 9);
    fx.ring(ENEMY_SPOT.x, ENEMY_SPOT.y, PALETTE.gold, event.crit ? 150 : 100);
  }
  renderBattle();
}

// ── 两个角色的动作 ──────────────────────────────────────────────

function setMotion(motion, name) {
  motion.name = name;
  motion.time = 0;
}

/** A match is a reaction on the pose clock. Only cards drive attack markers. */
function gatherFromBoard(fusion) {
  if (heroMotion.name === 'attack' || heroMotion.name === 'hit') return;
  if (heroMotion.name !== 'idle' && !fusion) return;
  const name = fusion && !reducedMotion.matches ? 'gatherBurst' : 'gather';
  if (!hero.clips[name]) return;
  setMotion(heroMotion, name);
}

function closeAttackCue() {
  hud?.clearAttackCue();
}

/** 关键帧和命中事件一起推进，即使一帧跨过事件，也只触发一次。 */
function queueAttack(rig, motion, onWindup, onImpact) {
  const { duration, events } = rig.clips.attack;
  let marker = 0;
  sequence.tween(duration * 1000, (progress) => {
    motion.name = 'attack';
    motion.time = progress * duration;
    while (marker < events.length && events[marker][0] <= motion.time + 1e-8) {
      const [time, event] = events[marker++];
      if (event === 'windup') onWindup();
      else {
        motion.time = time;
        onImpact?.();
      }
    }
  }, {
    ease: ease.linear,
    done: () => {
      setMotion(motion, 'idle');
      if (motion === enemyMotion) closeAttackCue();
    },
  });
}

function posePortrait(rig, motion, dt) {
  if (!rig.holder.visible) return;
  const duration = rig.clips[motion.name].duration;
  if (motion.name === 'idle') motion.time = (motion.time + dt) % duration;
  else if (motion.name !== 'attack') {
    const prior = motion.time;
    motion.time = Math.min(duration, motion.time + dt);
    if (motion.name === 'gatherBurst' && prior < .19 && motion.time >= .19) {
      const spot = gatherSpots.gatherBurst;
      fx.ring(spot.x, spot.y, PALETTE.gold, 62);
    }
    if (motion.time === duration && (motion.name === 'hit' || motion.name.startsWith('gather'))) {
      setMotion(motion, 'idle');
    }
  }
  rig.sample(motion.name, motion.time);
}

// ── 操作 ────────────────────────────────────────────────────────

function runSwap(a, b) {
  if (locked()) return;
  clearSelection();
  const before = snapshotVitals();
  const events = swapAndSettle(battle, a, b);
  if (!events) {
    audio.refuse();
    return;
  }
  play(events, before);
}

function tryPlay(uid) {
  if (locked()) return;
  const card = battle.hand.find((item) => item.uid === uid);
  if (!card) return;

  if (!canPlay(battle, uid)) {
    audio.refuse();
    const missing = card.cost - battle.energy[card.element];
    hud.floater(english ? `Need ${missing} ${elements[card.element]}` : `还差 ${missing} 点${ELEMENT_INFO[card.element].name}能量`, {
      x: STAGE.width / 2,
      y: 525,
      kind: 'info',
    });
    hud.pulse(card.element);
    return;
  }

  const before = snapshotVitals();
  boardInput?.cancel();
  clearSelection();
  const events = playCard(battle, uid);
  if (events) play(events, before);
}

function tryEndTurn() {
  if (locked()) return;
  boardInput?.cancel();
  clearSelection();
  const before = snapshotVitals();
  const events = endTurn(battle);
  play(events, before);
}

// 拖动 / 点选
let selected = -1;
let inspected = -1;
let forecast = null;
let choices = [];

function clearSelection() {
  light?.clearPath();
  hud?.preview(null);
  inspected = selected = -1;
  choices = [];
  forecast = null;
}

function preview(from, to, predicted) {
  if (battle.steps <= 0) return;
  if (inspected !== from) choices = movesFrom(battle, from);
  inspected = from;
  const target = to ?? choices[0];
  forecast = predicted ?? (choices.includes(target) ? forecastSwap(battle, from, target) : null);
  light.path(view, battle.board, from, choices, forecast);
  hud.preview(forecast, true);
}

function select(cell) {
  if (cell < 0 || battle.steps <= 0) return clearSelection();
  selected = cell;
  // Preserve a short drag's chosen direction after the pointer is released.
  if (inspected !== cell || !forecast) preview(cell);
}

function hint() {
  if (locked() || boardInput.active) return;
  const move = nextForecast(battle, forecast);
  if (!move) return clearSelection();
  selected = -1;
  preview(move.from, move.to, move);
}

function confirm() {
  if (locked() || boardInput.active || !forecast) return;
  audio.unlock();
  runSwap(forecast.from, forecast.to);
}

// Play supplies the key edges. Remember only a veto from the original
// event: a modifier can already be held when this canvas receives focus,
// or can be released again before the next step. Leave browser actions alone.
const vetoed = new Set();
function observeModifiers(event) {
  if (event.repeat || (event.code !== 'KeyH' && event.code !== 'KeyF')) return;
  if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.isComposing) vetoed.add(event.code);
  else vetoed.delete(event.code);
}

function updatePreview(game) {
  if (locked() || boardInput.active) return;
  const { keys, pointer } = game;
  if (keys.pressed('escape')) return clearSelection();
  if (pointer.down) return;
  if (keys.pressed('h') && !vetoed.has('KeyH')) return hint();
  if (keys.pressed('f') && !vetoed.has('KeyF')) return confirm();
  if (selected < 0 || choices.length <= 1) return;
  const { x, y, dx, dy } = game.pointer;
  if (!dx && !dy) return;
  const target = view.cellAt(x, y);
  if (target !== forecast?.to && choices.includes(target)) preview(selected, target);
}

/** 沿拖动方向取邻格；越界返回 -1。 */
function neighbourOf(cell, dx, dy) {
  const size = BOARD.size;
  const col = cell % size;
  const row = Math.floor(cell / size);
  if (Math.abs(dx) > Math.abs(dy)) {
    const next = col + (dx > 0 ? 1 : -1);
    return next < 0 || next >= size ? -1 : row * size + next;
  }
  const next = row + (dy > 0 ? 1 : -1);
  return next < 0 || next >= size ? -1 : next * size + col;
}

function isNeighbour(a, b) {
  const size = BOARD.size;
  const ax = a % size;
  const ay = Math.floor(a / size);
  const bx = b % size;
  const by = Math.floor(b / size);
  return Math.abs(ax - bx) + Math.abs(ay - by) === 1;
}

function bindTouch(game) {
  const hit = game.world.addChild(game.scope.use(new Sprite()));
  const side = BOARD.cell * BOARD.size;
  // The whole board accepts swipes, including gaps between the painted tiles.
  hit.hitArea = { x: BOARD.x, y: BOARD.y, width: side, height: side };
  hit.touchEnabled = true;
  boardInput = createBoardInput({
    cellAt: (x,y) => view?.cellAt(x,y) ?? -1,
    acceptTarget: target => target === hit,
    locked, selected: () => selected, select, clear: clearSelection,
    neighbour: neighbourOf, adjacent: isNeighbour, reach: BOARD.cell * .4,
    inspect: cell=>preview(cell), preview,
    swap: runSwap, unlock: audio.unlock
  });
  const cancel = () => { boardInput.cancel(); clearSelection(); };
  game.scope.use({ dispose: observeDisplay(hit, { removedFromStage: cancel }) });
  const stop = game.browser.pointer.observe(boardInput.contact);
  game.scope.use({ dispose: stop });
}

// ── 启动 ────────────────────────────────────────────────────────

function describe(cause) {
  const parts = [];
  for (let at = cause; at && parts.length < 5; at = at.cause) parts.push(String(at.code ?? at.message ?? at));
  return parts.join(' ← ');
}

// Keep unknown/update failures strict. Only a specifically observed transient
// WebGL2 geometry-budget preparation refusal can retry the render.
function report(cause) {
  console.error(`引擎报错：${describe(cause)}`, cause);
}
function retryGeometry(cause, attempt) {
  for(let error=cause, depth=0;error&&depth<8;error=error.cause,depth++){
    if(error.code==='WEBGL2_GEOMETRY_RANGE' && /Geometry preparation budget/i.test(String(error.cause?.message??error.cause??''))){
      console.warn(`渲染准备预算拒绝，重试第 ${attempt} 次`);
      return true;
    }
  }
  return false;
}

// An encounter uses four shared resources and exactly one opponent. Warm
// requests never replace an open guide, an active fight or a retry panel.
function streamEncounters(game, texture) {
  const { scope } = game;
  const asset = (label, load) => ({ label, load, request:null, ready:false, error:null });
  const cancel = new AbortController();
  scope.use({ dispose: () => cancel.abort() });
  // Prepare each successful request once. The queue still advances one opponent at a time.
  async function prepare(request) {
    const loaded = await request;
    if (scope.state === 'open') await game.browser.prepareTextures([loaded.textureLease ?? loaded]);
    return loaded;
  }
  const portrait = id => prepare(loadPortraitAtlas(game.browser, id, url =>
    fetch(url, { signal:AbortSignal.any([cancel.signal, AbortSignal.timeout(20000)]) })));
  const tiles = asset(english ? 'Tiles' : '棋子图集', () => prepare(texture('tiles.webp')));
  const arena = asset(english ? 'Arena' : '战场绘卷', () => prepare(texture('arena.webp')));
  const player = asset(english ? 'Hero' : '主角立绘', async () => {
    const atlas = await portrait('fire');
    if (scope.state !== 'open') return;
    const fallback = buildPortrait({ ...atlas, Bitmap, Sprite, scope });
    const holder = scope.use(new DisplayObjectContainer());
    hero = createSpinePortrait({ game, fallback, holder, observe: observeSpine });
    hero.place(HERO_SPOT.x, HERO_SPOT.y, HERO_SPOT.width / hero.width);
    // The layered portrait is playable while optional Spine content arrives.
    void hero.load();
  });
  const common = [tiles, arena, player, asset(english ? 'Battle panel' : '战斗界面', () => hud.prepareArt('battle'))];
  const opponents = ENEMIES.map(({ id, name }) => asset(english ? bosses[id].name : name + '立绘', () => portrait(id)));
  let current, warming = false;

  function warm(item) {
    // Remember a prefetch failure until this encounter is requested. A
    // successful sibling retains its lease and never needs another request.
    return item.request ??= Promise.resolve().then(item.load).then(value => {
      item.value = value;
      item.ready = true;
    }, cause => { item.error = cause ?? new Error(item.label); });
  }

  async function prefetchRemaining() {
    if (warming) return;
    warming = true;
    for (const opponent of opponents.slice(1)) {
      if (scope.state !== 'open') return;
      await warm(opponent);
    }
  }

  async function enter(next) {
    const opponent = opponents[next.index];
    if (!opponent) throw new RangeError('未知关卡');
    current = next;
    const needed = [...common, opponent];
    const pending = needed.filter(item => !item.ready);
    if (pending.length) {
      sequence.clear();
      boardInput.cancel();
      lock = 'loading';
      battleArt.visible = titleArt.visible = false;
      const progress = () => {
        const active = needed.filter(item => !item.ready);
        if (active.length && current === next && lock === 'loading' && scope.state === 'open') {
          hud.showLoading((needed.length - active.length) / needed.length,
            (english ? `Stage ${next.index + 1} · ` : '第 ' + (next.index + 1) + ' 阵 · ') + active[0].label);
        }
      };
      progress();
      try {
        await Promise.all(pending.map(async item => {
          await warm(item);
          if (item.error) throw item.error;
          progress();
        }));
      } catch (cause) {
        if (current !== next || scope.state !== 'open') return;
        lock = 'retry';
        hud.showError(english ? `Stage ${next.index + 1} could not load. Check your connection and retry.` : '第 ' + (next.index + 1) + ' 阵 · ' + describe(cause), () => {
          if (current !== next || lock !== 'retry') return;
          for (const item of needed) if (item.error) item.request = item.error = null;
          void enter({ ...next });
        });
        return;
      }
      if (current !== next || scope.state !== 'open') return;
    }

    if (!world) buildArena(game, arena.value, tiles.value);
    const { id } = ENEMIES[next.index];
    if (!enemyRigs.has(id)) {
      const rig = buildPortrait({ ...opponent.value, Bitmap, Sprite, scope });
      enemyLayer.addChild(rig.holder);
      enemyRigs.set(id, rig);
    }
    hideOverlays();
    run = next;
    lock = null;
    startBattle(next.index);
    void prefetchRemaining();
  }

  return {
    enter,
    preload() {
      for (const item of [...common, opponents[0]]) void warm(item);
    },
  };
}

async function boot() {
  const game = await enginePlay({
    canvas, parent: stageBox,
    width: STAGE.width, height: STAGE.height,
    background: 0x101b19,
    pixelRatio: Math.min(2, Math.max(1, window.devicePixelRatio || 1)),
    // The cover and modal screens can stand still. Play tracks input,
    // display changes and texture readiness while continuing the game clock.
    backend: 'webgl2', fit: 'contain', renderMode: 'on-demand', audio: false, semantics,
    setup(made) {
      runtime = made.browser;
      gameScope = made.scope;
      hud = createHud({
        game: made, audio, autoPass, onCard: tryPlay,
        english,
        onHint: hint, onConfirm: confirm, onDetails: () => { boardInput?.cancel(); clearSelection(); }, onEndTurn: tryEndTurn,
        onStart: start, onRestart: start, onReward: chooseReward,
        onSkip: () => { if (lock === 'reward') { audio.unlock(); audio.ui(); run.mastery=null; nextBattle(); } },
        onToggleMute: () => { audio.unlock(); audio.toggleMute(); },
        onShake: value => { shakeOn = Boolean(value); },
        getShake: () => shakeOn
      });
      made.scope.use(createBrowserSemantics({semantics, canvas: made.canvas, width: STAGE.width, height: STAGE.height, label:english ? 'Five Phases' : '五行牌阵', onError:report}));
      hud.showLoading(0, english ? 'Preparing the board…' : '正在备阵…');
      document.querySelector('#boot')?.remove();
    },
    update,
    renderRetry:{maxConsecutive:5,shouldRetry:retryGeometry},
    onError: report
  });

  // Load only what the title and its guide need. Keep battle traffic off
  // the browser's four image slots until the cover can really be used.
  globalThis.egretLaunch?.stage('assets');
  let complete = 0;
  const step = (promise, label) => promise.then(value => {
    if (hud.active === 'loading') {
      const progress = ++complete / 3;
      hud.showLoading(progress, label);
      globalThis.egretLaunch?.stage('assets', progress);
    }
    return value;
  });
  const texture = file => game.browser.loadTexture(artUrl(file));
  const [titleTexture, material] = await Promise.all([
    step(texture('title.webp'), english ? 'Cover' : '封面绘卷'),
    step(preparePhaseLight(game), english ? 'Elemental effects' : '五行光效'),
    step(hud.prepareArt('title'), english ? 'Interface' : '界面纹饰'),
  ]);
  globalThis.egretLaunch?.stage('scene');
  buildCover(game, titleTexture, material);
  encounters = streamEncounters(game, texture);
  audio.setScene('title');
  bindTouch(game);
  canvas.addEventListener('keydown', observeModifiers, { passive:true });
  game.scope.use({dispose: () => canvas.removeEventListener('keydown', observeModifiers)});
  const visibility = () => { if (document.hidden) { boardInput.cancel(); clearSelection(); } };
  document.addEventListener('visibilitychange', visibility);
  game.scope.use({dispose: () => document.removeEventListener('visibilitychange', visibility)});
  globalThis.egretLaunch?.stage('ui');
  hud.setReady(true);
  await hud.showTitle();
  game.invalidate();
  // Cached native images attach asynchronously to their panels. Let that frame
  // paint before declaring the title ready for input and screenshot capture.
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  await globalThis.egretLaunch?.ready();
  ready = true;
  if (observeSpine) window.__spine43 = Object.freeze({
    snapshot: () => hero?.snapshot() ?? { state:'loading', renderer:'layers', geometry:null },
  });

  function start() {
    if (!ready || (lock !== 'title' && lock !== 'over')) return;
    audio.unlock(); audio.ui(); beginRun();
  }
  function clientRect(rect) {
    if (!rect) return null;
    const b = game.canvas.getBoundingClientRect();
    return {x:b.left+rect.x*b.width/STAGE.width,y:b.top+rect.y*b.height/STAGE.height,width:rect.width*b.width/STAGE.width,height:rect.height*b.height/STAGE.height};
  }
  const ui = {
    buttons: () => hud.buttons(),
    rect: name => hud.rect(name),
    clientRect: name => clientRect(hud.rect(name)),
    boardRect: () => clientRect({x:BOARD.x,y:BOARD.y,width:BOARD.cell*BOARD.size,height:BOARD.cell*BOARD.size}),
    get active() { return hud.active; },
    get modalOpen() { return hud.modalOpen; },
    tester: createUiTester({semantics}),
    get backend() { return game.browser.backend; },
    get forecast() { return forecast && structuredClone(forecast); },
    get shaders() { return game.browser.host?.getSharedStatus?.()?.resources?.shaders; }
  };

  // 给自动化测试和手感实测留一个入口：不靠像素点，直接调状态。
  window.fivephases = {
    ui, get ready() { return ready; },
    get battle() {
      return battle;
    },
    get busy() {
      return sequence.busy || lock !== null || hud.modalOpen;
    },
    get lock() {
      return lock;
    },
    fx(next) {
      fx?.configure(next);
    },
    setShake(value) {
      shakeOn = Boolean(value);
    },
    /** 分块开关，用来定位"哪一层把几何预算撑爆了"。 */
    hide(which, value) {
      const target = { board: boardLayer, hero: hero?.holder, enemy: enemySprite, fx: fxLayer }[which];
      if (target) target.visible = value !== false;
      if (which === 'fx' && flashLayer) flashLayer.visible = value !== false;
    },
    start: () => beginRun(),
    /** 直接跳到第 n 关，调美术和验收用。 */
    stage(index) {
      return beginRun(index);
    },
    swap: runSwap,
    play: tryPlay,
    endTurn: tryEndTurn,
    /** 找一个当前能消的交换，给自动化测试和"发呆时给个提示"用。 */
    hint() {
      if (!battle) return null;
      for (let i = 0; i < BOARD.size * BOARD.size; i += 1) {
        for (const j of [i + 1, i + BOARD.size]) {
          if (j >= BOARD.size * BOARD.size) continue;
          if (!isNeighbour(i, j)) continue;
          if (previewSwap(battle, i, j).length) return [i, j];
        }
      }
      return null;
    },
    cellAt: (x, y) => view?.cellAt(x, y),
    centre: (cell) => cellCentre(cell),
    /** 显示列表里的节点总数。用来盯"越玩越卡"：这个数应该基本不涨。 */
    stats() {
      const count = (node) => {
        let total = 1;
        for (let i = 0; i < (node.numChildren ?? 0); i += 1) total += count(node.getChildAt(i));
        return total;
      };
      return {
        nodes: world ? count(world) : 0, queued: sequence.pending, updateFaults,
        loop: game.browser.loop.snapshot(),
        heroClip: heroMotion.name, enemyClip: enemyMotion.name, lastImpact,
      };
    },
  };
  encounters.preload();
}

let updateFaults = 0;

function update(seconds, game) {
  // 切走标签页再回来，seconds 会是一个很大的值；不夹住的话补间会一帧跳完
  const dt = Math.min(Math.max(seconds, 0), 0.05);
  // 一帧里抛出去，引擎只会报一句 FRAME_RENDER_FAILED，真正的原因就丢了。
  // 自己接住，把原始错误打出来——这是排查"画面卡住"唯一有用的线索。
  try {
    if (document.hidden) return;
    hud?.tick(dt);
    if (!ready) return;
    if (lock === 'title') {
      // A cover flourish uses elapsed presentation time. The battle retains
      // its own bounded clock even when a software renderer falls behind.
      light.tick(Math.max(0, seconds));
      return;
    }
    if (lock === 'loading' || lock === 'retry') return;
    light.tick(dt);
    updatePreview(game);
    sequence.update(dt);
    if (autoPass.advance(battle, locked(), dt)) tryEndTurn();
    fx.update(dt);
    posePortrait(hero, heroMotion, dt);
    posePortrait(enemy, enemyMotion, dt);
  } catch (error) {
    updateFaults += 1;
    if (updateFaults < 4) console.error(error);
    if (updateFaults === 4) console.error('每帧都在出错，后面不再重复打印。');
  }
}

boot().catch((cause) => {
  globalThis.egretLaunch?.fail();
  report(cause);
  if (hud) {
    hud.showError(english ? 'Check your connection and retry.' : describe(cause), () => location.reload());
  } else {
    const status = document.querySelector('#boot');
    if (!status) return;
    status.textContent = english ? 'Startup failed. Check your connection and retry.' : '引擎未能启动，请重试。';
    const retry = document.createElement('button');
    retry.textContent = english ? 'Retry' : '重新加载';
    retry.addEventListener('click', () => location.reload(), {once:true});
    status.append(retry);
  }
});
