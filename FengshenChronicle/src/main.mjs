import { play } from '@egret/engine/play';
import { createParagraphCache } from '@egret/engine/paragraph';
import { createUiSemantics } from '@egret/engine/ui/semantics';
import { createCanvasParagraphProvider } from '@egret/engine/web/paragraph';
import { createBrowserSemantics } from '@egret/engine/web/semantics';
import { createView } from './view.mjs';
import { CAMPAIGN_CHAPTERS, CHAPTER, ITEMS, MAPS, SIDE_QUESTS } from './sim/data.mjs';
import { PROFESSIONS } from './sim/arsenal.mjs';
import { sideQuestUnlocked } from './sim/progression.mjs';
import { createSession, dispatch, firstWeaponOffer, nextRecovery, update } from './sim/world.mjs';
import { tideEscapeGuide } from './sim/tide-guide.mjs';
import { isMuted, readSlot, setMuted, writeSlot } from './saves.mjs';
import { createSound } from './audio.mjs';
import { campaignObjective, createRpgPanels, destinations, gearArt } from './rpg-ui.mjs';
import { createInventoryPanel } from './inventory-ui.mjs';
import { createCommercePanels } from './commerce-ui.mjs';
import { createNativeRpgUi } from './native-rpg-ui.mjs';
import { createFrontUi } from './native-front-ui.mjs';
import { createCombatHud } from './native-combat-hud.mjs';
import { sharedWorldPixelRatio } from './render-density.mjs';
import { oathBook, oathStatus } from './sim/oaths.mjs';
import { createJournal } from './journal.mjs';
import { locale, localizeShell, t } from './locale.mjs';

const $ = id => document.getElementById(id);
localizeShell($('game-shell'));
const field = $('field');
const storage = {
  getItem: key => window.localStorage.getItem(key),
  setItem: (key, value) => window.localStorage.setItem(key, value)
};
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const compactQuest = matchMedia('(pointer: coarse)').matches;
const sound = createSound(storage);
const keys = new Set();
const history = [];
const autoSaveEvents = new Set(['portal','quest','chapter','campaign','sideQuest','pickup','equip','unequip','buy','sell','forge','gather','reward','kill','death']);
const prizedTiers = ['rare','epic','legendary'];
const controlKeys = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'ShiftLeft', 'ShiftRight']);
function sizeFor() {
  const aspect = field.clientWidth / Math.max(1, field.clientHeight);
  const height = aspect < 1 ? 870 : 540;
  const width = Math.round(height * Math.max(.42, Math.min(2.8, aspect)));
  return { width, height };
}
const range = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const isGatherable = target => target.kind === 'herb' || Boolean(target.questId);
const targetName = target => target.name ?? ITEMS[target.itemId]?.name ?? '目标';
const panelIds = {
  pause:'pause-panel', dead:'death-panel', won:'victory-panel',
  dialogue:'dialogue-panel', journal:'journal-panel'
};
const nativePhases = new Set(['inventory', 'shop', 'forge']);

const semantics = createUiSemantics({ maxNodes: 1024 });
let game, native, view, size = sizeFor(), stageCanvas, projection, projectionSize, state = createSession(), phase = 'title';
let front, combatHud, frontMode = 'title', selectedProfession = 'guard', titleRecord;
let ready = false, slot = 1, muted = isMuted(storage), questExpanded = !compactQuest;
let progress = { ratio: 0, text: '正在载入游戏…', error: '' };
let pauseOnBlur = false, saveAge = 0, hudAge = 0, noticeFor = 0, savedAt = 0;
let holdingAttack = false, pendingAction = null, noticeText = '', viewportWidth = field.clientWidth;
let contextPerson, contextDrop, route, tideGuide;
let questFocus = 'main';
const nativeRpg = createNativeRpgUi({
  host: $('native-rpg'),
  build: (kind, layout) => kind === 'inventory' ? bag.build(layout) : commerce.build(kind, layout),
  backend: () => game.backend,
  onAction: () => { sound.unlock(); sound.play('ui'); },
  onFailure(error) {
    console.error('RPG interface', error);
    if (!nativePhases.has(phase)) return;
    closeNativePhase();
    notify('界面加载失败，请重试。', 3);
  }
});
const bag = createInventoryPanel({ current: () => state, command: panelCommand, repaint: repaintNative, close: closeNativePhase });
const commerce = createCommercePanels({ current: () => state, command: panelCommand, repaint: repaintNative });

function repaintNative(options) {
  if (nativePhases.has(phase)) nativeRpg.refresh(phase, options);
}
function closeNativePhase() {
  if (phase === 'inventory') showPhase('play');
  else if (phase === 'shop') panelCommand({type:'closeShop'});
  else if (phase === 'forge') panelCommand({type:'closeForge'});
}
const rpg = createRpgPanels({
  command: panelCommand, current: () => state, tracked: () => questFocus,
  track(id) { questFocus = id; showPhase('play'); }
});
const journal = createJournal({
  renderStories: rpg.renderJournal,
  read: () => oathBook(state),
  choose(id) {
    if (phase !== 'journal' || !dispatch(state, { type:'selectOath', id })) return;
    questFocus = id ? 'oath' : 'main';
    questExpanded = Boolean(id) || !compactQuest;
    showPhase('play');
    consumeEvents(update(state, 0));
  },
  follow() { questFocus = 'oath'; questExpanded = true; showPhase('play'); }
});
sound.setMute(muted);

function setText(id, text) {
  const element = $(id);
  text = t(text);
  if (element.textContent !== String(text)) element.textContent = text;
}

function clearInput() {
  keys.clear();
  combatHud?.cancelInput?.();
  holdingAttack = false;
}

function showPhase(nextPhase) {
  phase = nextPhase;
  clearInput();
  for (const [name, id] of Object.entries(panelIds)) $(id).hidden = name !== phase;
  field.classList.toggle('title-backdrop', phase === 'title');
  if (view) view.root.visible = phase !== 'title';
  if (phase === 'title') {
    frontMode = 'title';
    refreshTitle();
  } else front?.close();
  if (phase === 'play') renderHud();
  else combatHud?.close();
  nativeRpg.refresh(nativePhases.has(phase) ? phase : null);
  if (phase === 'pause') saveStatus();
  if (phase === 'dialogue') rpg.renderDialogue();
  if (phase === 'journal') journal.open(questFocus === 'oath');
  const focus = {
    play:'stage', pause:'resume', dead:'retry', won:'victory-continue',
    dialogue:'dialogue-next', journal:'journal-close'
  }[phase];
  $(focus)?.focus({ preventScroll: true });
}

function refreshTitle() {
  titleRecord = readSlot(storage, slot);
  renderFront();
}

function renderFront() {
  if (!front || phase !== 'title') return;
  const record = titleRecord ?? readSlot(storage, slot);
  let description = '';
  if (record.status === 'ok') {
    const save = record.snapshot;
    description = [MAPS[save.mapId]?.name, (PROFESSIONS[save.profession] ?? PROFESSIONS.guard).name,
      'Lv.' + (save.hero?.level ?? 1)].filter(Boolean).join(' · ');
  }
  if (record.status === 'invalid') description = '此存档无法读取，可另选存档位或重新开始。';
  if (record.status === 'unavailable') description = '浏览器禁止使用本地存档，本次游玩仍可继续。';
  // Lay out the final controls behind the loading curtain, then enable
  // interaction only when the complete view has reached the screen.
  front.render({ mode: frontMode, ready: progress.ratio === 1, slot, recordStatus: record.status,
    recordDescription: description, progress, profession: selectedProfession });
}

function updateStartupProgress({ completed, total, phase, mapId }) {
  if (ready || progress.error) return;
  const ratio = (completed + 1) / (total + 2); // Final scene binding is still pending.
  globalThis.egretLaunch?.stage('assets', ratio);
  const text = phase === 'decode' ? '载入原画与职业素材…'
    : phase === 'atlas' ? '生成角色与装备图集…'
    : '准备' + (MAPS[mapId]?.name ?? '地图') + '场景…';
  progress = { ratio, text, error: '' };
  renderFront();
}

function showStartupFailure(message) {
  globalThis.egretLaunch?.fail();
  ready = false;
  progress = { ratio: 0, text: '游戏加载失败', error: message };
  if (front) renderFront();
  else {
    setText('boot-stage', message);
    $('boot-retry').hidden = false;
  }
}

function saveStatus(message = null) {
  const time = savedAt ? new Date(savedAt).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' }) : '';
  setText('save-status', message ?? (time ? '已保存 · ' + time : '进度保存在本浏览器 · 存档 ' + slot));
}

function saveGame(explicit = false) {
  if (phase === 'title') return false;
  const now = Date.now();
  if (writeSlot(storage, slot, state, now)) {
    savedAt = now;
    saveAge = 0;
    if (explicit) saveStatus('已保存 · 存档 ' + slot);
    return true;
  }
  saveAge = 0;
  saveStatus('浏览器未能保存进度，请检查存储权限。');
  if (phase === 'play') notify('浏览器未能保存进度', 2.4);
  return false;
}

let waitingForMap = false;
async function waitForMap(id, resume) {
  if (waitingForMap) return;
  waitingForMap = true;
  clearInput();
  try {
    // Keep the last complete picture until both the ground and depth layers exist.
    await native.loading([() => view.prepareMap(id)], { label: t(MAPS[id].name) });
  } catch {
    showPhase('title');
    showStartupFailure('无法启动画面，请重试加载或使用支持 WebGL2 的浏览器。');
    return;
  } finally {
    clearInput();
    waitingForMap = false;
  }
  resume();
}

function startGame(record = null, profession = 'guard') {
  if (!ready || waitingForMap) return;
  const savedMap = record?.snapshot?.mapId;
  if (Object.hasOwn(MAPS, savedMap) && !view.hasMap(savedMap)) {
    void waitForMap(savedMap, () => startGame(record, profession));
    return;
  }
  const seed = record ? undefined : crypto.getRandomValues(new Uint32Array(1))[0];
  state = createSession(record?.snapshot ?? null, {profession,seed});
  savedAt = record?.savedAt ?? 0;
  pendingAction = null;
  bag.reset();
  questFocus = state.oaths.selected ? 'oath' : 'main';
  questExpanded = !compactQuest;
  history.length = 0;
  noticeFor = 0;
  noticeText = '';
  showPhase(state.phase === 'dead' ? 'dead' : 'play');
  syncMusic();
  view.update(state, 0, []);
  if (!record) {
    saveGame();
    notify('前往城中与姜尚交谈', 3);
  }
  renderHud();
}

function notify(text, seconds = 3.1) {
  if (!text) return;
  noticeText = text;
  noticeFor = seconds;
}

function questDestination(map) {
  const mission = campaignObjective(state), stage = mission.progress?.stage ?? 'locked';
  const elder = map.npcs.find(npc => npc.id === 'elder');
  const nearest = targets => targets.sort((a,b) => range(a,state.hero) - range(b,state.hero))[0];
  const exitTo = id => (map.portals ?? [map.portal]).find(portal => portal?.to === id);
  const order = questFocus === 'oath' ? oathStatus(state) : null;
  if (order) {
    if (map.id === 'city') return exitTo(order.mapId);
    if (map.id !== order.mapId) return map.portal;
    const living = state.enemies.filter(foe => !foe.dead);
    return nearest(living) ?? map.portal;
  }
  const side = state.sideQuests?.[questFocus];
  if (side && side.stage !== 'complete' && sideQuestUnlocked(state,questFocus)) {
    const sideMap = {herbs:'trail',parts:'trail',ferry:'ford',beacons:'siege'}[questFocus];
    if (map.id === 'city') {
      if (['available','ready'].includes(side.stage)) {
        return map.npcs.find(npc => npc.id === SIDE_QUESTS[questFocus].npcId);
      }
      if (stage === 'unaccepted') return elder;
      return exitTo(sideMap) ?? elder;
    }
    if (side.stage === 'ready' || map.id !== sideMap) return map.portal;
    const targets = questFocus === 'parts' ?
      [...state.drops.filter(drop => drop.itemId === 'scrap-iron'),...state.enemies.filter(enemy => !enemy.dead)] :
      (state.gatherables ?? []).filter(point => !point.collected &&
        (point.questId === questFocus || (questFocus === 'herbs' && point.kind === 'herb')));
    return nearest(targets) ?? map.portal;
  }
  if (map.id === 'city') {
    if ([mission.huntStage,'boss'].includes(stage)) return exitTo(mission.mapId) ?? elder;
    if (stage === 'complete') return map.npcs.find(npc => npc.id === 'scout');
    return elder;
  }
  if (stage === 'return' || (map.id !== mission.mapId && map.id !== 'trial')) return map.portal;
  const alive = state.enemies.filter(enemy => !enemy.dead);
  return (stage === 'boss' ? alive.find(enemy => enemy.boss) : nearest(alive)) ?? map.portal;
}

function closestWithin(candidates, hero, reachFor) {
  let closest, minimum = Infinity;
  for (const target of candidates) {
    const dx = target.x - hero.x, dy = target.y - hero.y;
    const distance = dx * dx + dy * dy, reach = reachFor(target);
    if (distance <= reach * reach && distance < minimum) {
      minimum = distance;
      closest = target;
    }
  }
  return closest;
}

function renderHud() {
  if (phase !== 'play' || !combatHud) return;
  const hero = state.hero, map = MAPS[state.mapId];
  const role = PROFESSIONS[state.profession ?? 'guard'];
  const weapon = state.inventory.find(item => item.uid === state.equipment.weapon)?.itemId ?? role.starterWeapon;
  const { data, progress, huntStage } = campaignObjective(state);
  const stage = progress?.stage ?? 'locked';
  const count = stage === huntStage ? ' · ' + Math.min(progress.kills, data.requiredKills) + ' / ' + data.requiredKills : '';
  let side = state.sideQuests?.[questFocus];
  if (side && (side.stage === 'complete' || !sideQuestUnlocked(state, questFocus))) {
    questFocus = 'main';
    side = undefined;
  }
  const sideInfo = SIDE_QUESTS[questFocus];
  const questTitle = sideInfo ? sideInfo.name + ' · ' + Math.min(side?.amount ?? 0, sideInfo.required) + ' / ' + sideInfo.required : data.name + count;
  const questText = side?.stage === 'ready' ? '回西岐交付任务并选择报酬。' : sideInfo ? sideInfo.description :
    state.mapId === 'trial' ? '击败演武镇将取得战利品。清场后可由归营阵返回。' : data.descriptions[stage];
  route = questDestination(map);
  const boss = state.enemies.find(enemy => enemy.boss && !enemy.dead);
  const bossNearby = Boolean(boss && range(boss, hero) < 520);
  const warning = bossNearby && boss.telegraph?.skillId ? boss.telegraph : null;
  tideGuide = warning && size.width < size.height && viewportWidth <= 620 ? tideEscapeGuide(state.mapId, hero, warning) : null;
  let bossWarning = '';
  if (warning) {
    let hint = warning.hint;
    if (tideGuide?.kind === 'outer') hint = '沿箭头向' + tideGuide.direction + '退到外缘，也可进青色内圈。';
    if (tideGuide?.kind === 'inner') hint = '外撤路线太远，沿箭头进青色内圈。';
    if (tideGuide?.kind === 'safe') hint = '站位安全，留在红区外。';
    bossWarning = warning.name + ' · ' + hint;
  }
  contextPerson = closestWithin([...map.npcs, ...(map.portals ?? [map.portal])], hero, () => 135);
  contextDrop = closestWithin([...state.drops, ...(state.gatherables ?? []).filter(node => !node.collected)],
    hero, drop => isGatherable(drop) ? 76 : 95);
  const verb = { herb: '采集', rescue: '解救', beacon: '拆除' }[contextDrop?.kind] ?? '拾取';
  const recovery = nextRecovery(hero);
  const recoveryKey = recovery?.key ?? (hero.potions || !hero.tonics ? 'potions' : 'tonics');
  const activeSkill = state.inventory.find(item => item.uid === state.equipment.skill)?.itemId;
  const anger = Math.floor(hero.anger ?? 0);
  const skillCooldown = state.artifact.cooldown;
  const classCooldown = hero.classCooldown ?? 0;
  const offer=firstWeaponOffer(state);
  const order = oathStatus(state);
  const trackedOrder = order && (questFocus === 'oath' || (order.mapId === map.id && order.stage === 'active'));
  combatHud.render({
    professionId: role.id, rageName: role.rage.name, rage: anger / 100, xpText: hero.xp + ' / ' + hero.needXp,
    offer:offer ? offer.old+' → '+offer.name+' · 攻击 '+(offer.delta>=0?'+':'')+offer.delta : '',
    profession: role.name, level: 'Lv.' + hero.level, wallet: hero.gold + ' 文',
    hp: hero.hp / hero.maxHp, hpText: Math.ceil(hero.hp) + ' / ' + hero.maxHp, xp: hero.xp / hero.needXp,
    mapName: map.name, questTitle: trackedOrder ? order.title : questTitle,
    questText: trackedOrder ? order.text : questText ?? '', questExpanded,
    routeLabel: route ? '寻路 · ' + targetName(route) : '',
    bossName: bossNearby ? boss.name : '', bossHp: bossNearby ? boss.hp / boss.maxHp : 0,
    bossWarning, bossFocus: bossNearby && Boolean(CAMPAIGN_CHAPTERS[state.mapId]), notice: noticeText,
    interactLabel: contextPerson ? (contextPerson.to ? contextPerson.name : '与' + contextPerson.name + '交谈') : '',
    pickupLabel: contextDrop ? verb + ' · ' + targetName(contextDrop) : '',
    potionName: recoveryKey === 'tonics' ? '回春丹' : '回春散',
    potionCount: '×' + (hero[recoveryKey] ?? 0), potionEnabled: Boolean(recovery), potionIcon: 'potion',
    skillName: activeSkill ? ITEMS[activeSkill].name : '法宝', skillIcon: gearArt(activeSkill ?? 'qiankun-ring'),
    skillEnabled: Boolean(activeSkill) && skillCooldown <= .001, skillClock: activeSkill && skillCooldown > .001 ? Math.ceil(skillCooldown) + 's' : '',
    classSkillName: role.active.name, classSkillClock: classCooldown > .001 ? Math.ceil(classCooldown) + 's' : '',
    classSkillEnabled: classCooldown <= .001, rageLabel: anger >= 100 ? '满' : anger + '%', rageEnabled: anger >= 100,
    weaponIcon: gearArt(weapon)
  });
}

function syncMusic() {
  const hasBoss = state.enemies.some(enemy => enemy.boss && !enemy.dead);
  sound.setScene(state.mapId === 'city' ? 'city' : state.quest.stage === 'boss' || hasBoss ? 'boss' : 'trail');
}

function eventSound(event) {
  let cue = event.type;
  if (cue === 'attack') cue = { ranger:'bow', ritualist:'sigil' }[event.profession] ?? 'attack';
  else if (cue === 'hit') {
    if (event.cause === 'artifact') return;
    if (event.id === 'hero') cue = 'hero-hurt';
    else if (event.cause === 'arrow' || event.cause === 'classSkill-arrow') cue = 'arrowHit';
    else if (['rage','classSkill'].includes(event.cause)) return;
  } else if (cue === 'telegraph' && (event.skillId || event.id === 'boss')) cue = 'telegraphBoss';
  else if (cue === 'bossPhase') cue = 'telegraphBoss';
  else if (cue === 'hazardAttack') cue = 'enemyAttack';
  else if (cue === 'interrupt') cue = 'equip';
  else if (cue === 'loot' && prizedTiers.includes(ITEMS[event.itemId]?.tier)) cue = 'rareLoot';
  else if (cue === 'classSkill') cue = { guard:'ward', ritualist:'arc', ranger:'volley' }[state.profession];
  else if (cue === 'rageTelegraph' || cue === 'skillCast') cue = 'artifactCast';
  else if (cue === 'skillPulse') cue = 'artifactReturn';
  else if (cue === 'castHit' && event.kind === 'spirit-array') cue = 'arc';
  else if (cue === 'gather') cue = 'pickup';
  else if (cue === 'buy' || cue === 'sell') cue = 'pickup';
  else if (cue === 'chapter' || cue === 'campaign' || cue === 'sideQuest' || cue === 'forge') cue = 'quest';
  const pan = Number.isFinite(event.x) ? (event.x - state.hero.x) / 420 : 0;
  const velocity = event.type === 'castHit' ? .5 : event.type === 'hit' && event.cause === 'sigil' ? .65 : 1;
  sound.play(cue, pan, velocity);
}

function consumeEvents(events) {
  let autosave = false;
  for (const event of events) {
    history.push({ ...event, mapId: state.mapId, time: state.time });
    eventSound(event);
    autosave ||= autoSaveEvents.has(event.type);
    switch (event.type) {
      case 'talk': notify(event.text, 5.5); break;
      case 'loot': if (prizedTiers.includes(ITEMS[event.itemId]?.tier)) notify('掉落 · ' + ITEMS[event.itemId].name); break;
      case 'hit': if (event.weaponGain!=null) autosave=true; break;
      case 'pickup': if (ITEMS[event.itemId].slot) notify('已拾取 · ' + event.name + '，可在行囊中装备'); break;
      case 'equip': notify('已装备 · ' + event.name); break;
      case 'level': notify((PROFESSIONS[state.profession] ?? PROFESSIONS.guard).name + '晋升至 ' + event.level + ' 级'); break;
      case 'portal': notify('进入 · ' + MAPS[state.mapId].name); break;
      case 'gather': notify('已完成 · ' + (event.name ?? ITEMS[event.itemId]?.name ?? '调查目标')); break;
      case 'bossSpawn': notify('敌军主将已现身'); break;
      case 'bossPhase': notify('首领进入第二阶段，招式间隔缩短'); break;
      case 'interrupt': notify('已打断首领蓄力', 1.8); break;
      case 'death': showPhase('dead'); break;
      case 'victory':
        $('victory-panel').classList.remove('earned-seal');
        setText('victory-chapter',CAMPAIGN_CHAPTERS[state.mapId]?.name ??
          (state.mapId === 'pass' ? CHAPTER.name : state.mapId === 'trial' ? '演武旧营' : MAPS.trail.name));
        setText('victory-title',state.mapId === 'trial' ? '演武告捷' : '敌将已伏');
        setText('victory-text',state.mapId === 'trial' ? '没有退兵的急令，先收拢战利品，再返回西岐。' : '收好战利品，经归营阵回城，向姜尚复命。');
        showPhase('won'); break;
    }
  }
  // A victory, a weapon milestone and a seal can arrive on the same tick.
  const order = events.findLast(event => event.type.startsWith('oath'));
  if (order) {
    autosave = true;
    // Repeatable camps emit roomClear without a story victory.
    if (order.type === 'oathWon' && (phase === 'won' || phase === 'play')) {
      $('victory-panel').classList.add('earned-seal');
      setText('victory-chapter', order.seal + ' · ' + order.rank);
      setText('victory-title', '演武告捷');
      setText('victory-text', order.text + '　最快 ' + order.bestTime.toFixed(2) + ' 秒\n' + order.lore + '\n收好战利品，归营后可再战。');
      if (phase !== 'won') showPhase('won');
    }
    if (order.type === 'oathStart') questFocus = 'oath';
    notify(order.text, order.type === 'oathWon' ? 4.6 : 2.7);
  }
  if (events.some(event => ['portal','quest','chapter','campaign','bossSpawn','victory','roomClear','oathWon'].includes(event.type))) syncMusic();
  if (history.length > 180) history.splice(0, history.length - 180);
  const first=events.find(event=>event.weaponGain!=null);
  if(first) notify('换装首击 · 伤害 '+first.amount+'  兵器贡献 '+(first.weaponGain>=0?'+':'')+first.weaponGain,3);
  if (autosave) saveGame();
}

function interact() {
  if (phase !== 'play') return;
  const person = contextPerson;
  if (person) dispatch(state, { type: 'interact', id: person.id });
  else notify('走近人物或归营阵，再互动', 1.8);
}

function pickUp() {
  if (phase === 'play' && contextDrop) dispatch(state, { type: isGatherable(contextDrop) ? 'gather' : 'pickup', id: contextDrop.id });
}

function combat(type) {
  if (phase === 'play') dispatch(state, { type });
}

function worldPoint(x, y) {
  if (!view) return null;
  const { left, top, width, height } = stageCanvas.getBoundingClientRect();
  const point = view.screenAt(x, y);
  return { x: left + point.x * width / size.width, y: top + point.y * height / size.height };
}

function entity(id) {
  return [...destinations(state),...state.enemies,...state.drops].find(item => item.id === id && !item.dead);
}

function syncPanels() {
  if (!['play','dialogue','shop','forge'].includes(phase)) return;
  const next = state.forge ? 'forge' : state.shop ? 'shop' : state.dialogue ? 'dialogue' : 'play';
  if (next !== phase) {
    pendingAction = null;
    if (next === 'shop') commerce.resetShop();
    if (next === 'forge') commerce.resetForge();
    showPhase(next);
  } else if (next === 'dialogue') rpg.renderDialogue();
  else repaintNative();
}

function panelCommand(action) {
  if (!['shop','dialogue','forge','inventory'].includes(phase)) return;
  const changed = dispatch(state,action);
  const events = update(state,0);
  consumeEvents(events);
  if (changed) saveGame();
  syncPanels();
  if (phase === 'inventory') bag.notify(events);
  else if (phase === 'shop' || phase === 'forge') commerce.notify(events);
  repaintNative();
}

function fieldPress(event) {
  if (phase !== 'play' || event.button !== 0 || !view) return;
  const bounds = stageCanvas.getBoundingClientRect();
  const x = (event.clientX - bounds.left) * size.width / bounds.width;
  const y = (event.clientY - bounds.top) * size.height / bounds.height;
  if (combatHud.blocksPoint(x, y)) return;
  event.preventDefault();
  stageCanvas.focus({ preventScroll: true });
  const point = view.worldAt(x, y);
  const candidates = [
    ...state.enemies.filter(enemy => !enemy.dead).map(enemy => ({ target: enemy, type: 'target', distance: 34 })),
    ...state.drops.map(drop => ({ target: drop, type: 'pickup', distance: 20 })),
    ...destinations(state).map(target => ({target, type: isGatherable(target) ? 'gather' : 'interact', distance: isGatherable(target) ? 25 : 39 }))
  ].map(candidate => {
    const projected = view.screenAt(candidate.target.x, candidate.target.y);
    const feet = range({ x, y }, projected);
    const chest = candidate.distance >= 34 ? range({ x, y }, { ...projected, y: projected.y - 24 }) : feet;
    return { ...candidate, score: Math.min(feet, chest) / candidate.distance };
  }).filter(candidate => candidate.score <= 1).sort((a, b) => a.score - b.score);
  pendingAction = null;
  const selected = candidates[0];
  if (!selected) {
    if (point.y < 0 || point.y > MAPS[state.mapId].height) return;
    dispatch(state, { type: 'moveTo', x: point.x, y: point.y });
  } else if (selected.type === 'target') {
    dispatch(state, { type: 'target', id: selected.target.id });
  } else {
    const reach = selected.type === 'interact' ? 135 : selected.type === 'gather' ? 76 : 95;
    if (range(state.hero, selected.target) <= reach) {
      dispatch(state, { type: selected.type, id: selected.target.id });
    } else {
      dispatch(state, { type: 'moveTo', x: selected.target.x, y: selected.target.y });
      pendingAction = { type: selected.type, id: selected.target.id, reach };
    }
  }
}

function frame(seconds) {
  if (!view || waitingForMap) return;
  const dt = Math.min(seconds, .075);
  let events = [];
  if (phase === 'play' && !document.hidden && !pauseOnBlur) {
    const stick = combatHud.stick();
    const moveX = Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft')) + stick.x;
    const moveY = Number(keys.has('KeyS') || keys.has('ArrowDown')) - Number(keys.has('KeyW') || keys.has('ArrowUp')) + stick.y;
    if (pendingAction && (Math.abs(moveX) + Math.abs(moveY) > .04)) pendingAction = null;
    if (pendingAction) {
      const target = entity(pendingAction.id);
      if (!target || range(state.hero, target) <= pendingAction.reach) {
        if (target) dispatch(state, pendingAction);
        pendingAction = null;
      }
    }
    if (!view.hasMap(state.mapId)) {
      void waitForMap(state.mapId, () => view.update(state, 0, []));
      return;
    }
    events = update(state, dt, {
      moveX, moveY, walk: keys.has('ShiftLeft') || keys.has('ShiftRight'),
      attack: holdingAttack || keys.has('Space')
    });
    if (events.length) consumeEvents(events);
    if (state.dialogue || state.shop || state.forge) syncPanels();
    saveAge += dt;
    if (saveAge >= 12) saveGame();
    if (noticeFor > 0) {
      noticeFor -= dt;
      if (noticeFor <= 0) noticeText = '';
    }
    hudAge += dt;
    if (events.length || hudAge >= .08) {
      renderHud();
      hudAge = 0;
    }
  }
  // Finish a falling pose behind the result panel while combat remains paused.
  const animate = !document.hidden && !pauseOnBlur && (phase === 'play' || phase === 'dead' || phase === 'won');
  if (animate || events.length) view.update(state, animate ? dt : 0, events, phase === 'play' ? tideGuide : null);
}

function followQuest() {
  if (phase !== 'play' || !route) return;
  pendingAction = null;
  if (route.hp !== undefined) dispatch(state, { type: 'target', id: route.id });
  else {
    const type = isGatherable(route) ? 'gather' : route.itemId ? 'pickup' : 'interact';
    const reach = type === 'gather' ? 76 : type === 'pickup' ? 95 : 130;
    if (range(route,state.hero) > reach) dispatch(state,{type:'moveTo',x:route.x,y:route.y});
    else dispatch(state,{type,id:route.id});
  }
}

function openUtility(next) {
  sound.play('ui');
  showPhase(next);
}

const hudActions = {
  attack: () => combat('attack'),
  attackHeld(on) {
    if (on && !holdingAttack) combat('attack');
    holdingAttack = Boolean(on && phase === 'play');
  },
  artifact: () => combat('artifact'),
  'class-skill': () => combat('classSkill'),
  rage: () => combat('rage'),
  potion: () => combat('potion'),
  interact,
  pickup: pickUp,
  'compare-weapon'() {
    const offer=firstWeaponOffer(state);
    if(!offer) return;
    state.flags.weaponSeen=true;
    bag.compare(offer.uid);
    openUtility('inventory');
    repaintNative({focus:'bag-gear-'+offer.uid, resetScroll:true});
    saveGame();
  },
  'decline-weapon'() { state.flags.weaponSeen=true; saveGame(); renderHud(); },
  track: followQuest,
  'quest-toggle'() {
    questExpanded = !questExpanded;
    renderHud();
  },
  inventory: () => openUtility('inventory'),
  journal: () => openUtility('journal'),
  pause: () => openUtility('pause')
};
$('journal-close').addEventListener('click', () => showPhase('play'));
$('resume').addEventListener('click', () => showPhase('play'));
$('save').addEventListener('click', () => saveGame(true));
$('return-title').addEventListener('click', () => { saveGame(); showPhase('title'); sound.setScene('city'); });
$('victory-continue').addEventListener('click', () => showPhase('play'));
$('retry').addEventListener('click', () => {
  dispatch(state, { type: 'retry' });
  pendingAction = null;
  showPhase('play');
  saveGame();
  renderHud();
});
function changeFront(mode) {
  frontMode = mode;
  if (mode === 'profession') selectedProfession = 'guard';
  renderFront();
}
const frontActions = {
  selectSlot(value) {
    slot = value;
    refreshTitle();
  },
  newGame() {
    if (!ready) return;
    titleRecord = readSlot(storage, slot);
    changeFront(titleRecord.status === 'ok' ? 'overwrite' : 'profession');
  },
  continueGame() {
    const record = readSlot(storage, slot);
    if (ready && record.status === 'ok') startGame(record);
  },
  cancel: () => changeFront('title'),
  overwrite() {
    titleRecord = readSlot(storage, slot);
    changeFront('profession');
  },
  choose(id) {
    if (Object.hasOwn(PROFESSIONS, id)) {
      selectedProfession = id;
      renderFront();
    }
  },
  startProfession() {
    const current = readSlot(storage, slot);
    if (current.status === 'ok' && (titleRecord.status !== 'ok' || current.savedAt !== titleRecord.savedAt)) {
      titleRecord = current;
      changeFront('overwrite');
      return;
    }
    startGame(null, selectedProfession);
  },
  retry: () => location.reload(),
  onAction() {
    sound.unlock();
    sound.play('ui');
  }
};
$('audio').addEventListener('click', () => {
  muted = !muted;
  sound.setMute(muted);
  setMuted(storage, muted);
  if (!muted) sound.unlock();
  $('audio').setAttribute('aria-pressed', String(!muted));
  setText('audio', muted ? '声音关闭' : '声音开启');
});
setText('audio', muted ? '声音关闭' : '声音开启');
$('audio').setAttribute('aria-pressed', String(!muted));
for (const [channel, level] of Object.entries(sound.inspect().levels)) {
  const slider = $(channel + '-volume');
  slider.value = String(Math.round(level * 100));
  slider.addEventListener('input', () => sound.setLevel(channel, Number(slider.value) / 100));
}
$('game-shell').addEventListener('pointerdown', () => sound.unlock(), { capture: true, passive: true });
$('game-shell').addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (event.detail === 0) sound.unlock();
  if (button.closest('.card, .utility, .title-actions')) sound.play('ui');
}, { capture: true });

document.addEventListener('keydown', event => {
  if (waitingForMap) return;
  if (event.altKey || event.metaKey || event.ctrlKey) return;
  const code = event.code;
  if (code === 'Tab' && panelIds[phase]) {
    const choices = [...$(panelIds[phase]).querySelectorAll('button:enabled, input:enabled, select:enabled, summary, [tabindex="0"]')]
      .filter(el => el.getClientRects().length);
    const index = choices.indexOf(document.activeElement);
    if (choices.length && (index < 0 || index === (event.shiftKey ? 0 : choices.length - 1))) {
      event.preventDefault();
      choices[event.shiftKey ? choices.length - 1 : 0].focus();
    }
    return;
  }
  if (code === 'Escape') {
    if (event.repeat) return;
    if (nativePhases.has(phase)) {
      event.preventDefault();
      event.stopPropagation();
      closeNativePhase();
      return;
    }
    if (phase === 'title' && frontMode !== 'title') {
      event.preventDefault();
      changeFront('title');
    } else if (phase === 'dialogue') panelCommand({type:'closeDialogue'});
    else if (phase === 'play') showPhase('pause');
    else if (phase === 'pause' || phase === 'journal') showPhase('play');
    else if (phase === 'won') showPhase('play');
    return;
  }
  if (phase === 'inventory' && nativeRpg.focusName()?.startsWith('bag-tab-') && bag.stepTab(code)) {
    event.preventDefault();
    event.stopPropagation();
    return;
  }
  if (event.target.tagName === 'SELECT') return;
  if (phase === 'dialogue' && code === 'Enter' && !event.repeat && !$('dialogue-next').hidden && event.target !== $('dialogue-close')) {
    event.preventDefault(); rpg.nextLine(); return;
  }
  if (code === 'KeyJ' && !event.repeat && (phase === 'play' || phase === 'journal')) {
    showPhase(phase === 'play' ? 'journal' : 'play'); return;
  }
  if (code === 'KeyB' && !event.repeat && (phase === 'play' || phase === 'inventory')) {
    showPhase(phase === 'play' ? 'inventory' : 'play'); return;
  }
  if (phase !== 'play') return;
  if (controlKeys.has(code) || code === 'Space') {
    if (code === 'Space' && (event.target instanceof HTMLButtonElement || combatHud.focusName())) return;
    event.preventDefault();
    keys.add(code);
    if (code === 'Space' && !event.repeat) combat('attack');
  } else if (!event.repeat) {
    const action = { KeyQ: () => combat('artifact'), KeyX: () => combat('classSkill'), KeyR: () => combat('rage'), KeyE: interact, KeyF: pickUp, Digit1: () => combat('potion') }[code];
    action?.();
  }
}, { capture: true });
document.addEventListener('keyup', event => keys.delete(event.code));
window.addEventListener('blur', () => { pauseOnBlur = true; clearInput(); });
window.addEventListener('focus', () => { pauseOnBlur = false; });
window.addEventListener('storage', () => {
  if (phase === 'title' && frontMode === 'title') refreshTitle();
});
document.addEventListener('visibilitychange', () => {
  sound.setVisible(!document.hidden);
  if (document.hidden) { clearInput(); saveGame(); }
});
window.addEventListener('pagehide', () => saveGame());

const diagnostics = Object.freeze({
  get ready() { return ready; },
  inspect: () => ({
    ready, phase, backend: game?.backend, state: structuredClone(state), slot,
    maps: view?.readyMaps() ?? [], waitingForMap,
    hud: { history: structuredClone(history), savedAt, tideGuide: structuredClone(tideGuide),
      notice: noticeText },
    audio: sound.inspect()
  }),
  ui: () => nativeRpg.snapshot(),
  mainUi: mainUiSnapshot,
  point: worldPoint,
  target: id => {
    const target = entity(id);
    return target ? worldPoint(target.x, target.y) : null;
  }
});
Object.defineProperty(window, 'egretGame', { value: diagnostics });

function mainUiSnapshot() {
  if (!stageCanvas) return [];
  const rect = stageCanvas.getBoundingClientRect();
  const sx = rect.width / size.width, sy = rect.height / size.height;
  return semantics.publish().nodes.map(node => {
    const b = node.bounds;
    return {
      id: node.id.slice(node.id.lastIndexOf(':') + 1), semanticId: node.id,
      name: node.name, role: node.role, disabled: node.disabled, inert: node.inert,
      hidden: node.hidden, focused: node.focused, selected: node.selected ?? node.checked,
      value: node.range?.max === 100 ? node.range.now / 100 : node.value,
      bounds: { x: rect.left + b.x * sx, y: rect.top + b.y * sy, width: b.width * sx, height: b.height * sy }
    };
  });
}

function arrangeStage() {
  if (!native) return;
  const screen = native.screen;
  viewportWidth = field.clientWidth;
  size = { width: screen.width, height: screen.height };
  if (view) {
    // Play positions its world layer at the authored design origin. The view
    // itself draws into the complete viewport, including expanded margins.
    view.root.x = screen.x;
    view.root.y = screen.y;
    view.resize(size.width, size.height);
    if (phase !== 'title' && view.hasMap(state.mapId)) view.update(state, 0, [], phase === 'play' ? tideGuide : null);
  }
  const key = size.width + ':' + size.height;
  if (key !== projectionSize) {
    projection?.dispose();
    projection = createBrowserSemantics({ semantics, canvas: stageCanvas, ...size, label: t('封神 · 西岐战纪') });
    projectionSize = key;
  }
  clearInput();
  if (phase === 'title') renderFront();
  else if (phase === 'play') renderHud();
}

async function boot() {
  const backend = new URLSearchParams(location.search).get('backend') === 'webgpu' ? 'webgpu' : 'webgl2';
  const build = kind => play({
    parent: field, width: 720, height: 540, portrait: { width: 360, height: 870 }, backend: kind,
    fit: 'expand', transparent: true, audio: false, renderMode: 'on-demand', uiScale: { min: 1, max: 1.25 },
    pixelRatio: sharedWorldPixelRatio(size, { width: field.clientWidth, height: field.clientHeight }, devicePixelRatio),
    blendSpace: 'srgb', semantics, reducedMotion, arrange: arrangeStage, update: frame
  });
  try {
    native = await build(backend);
  } catch (error) {
    if (backend === 'webgl2') throw error;
    native = await build('webgl2');
  }
  game = native.browser;
  stageCanvas = native.canvas;
  stageCanvas.id = 'stage';
  stageCanvas.tabIndex = 0;
  stageCanvas.addEventListener('pointerdown', fieldPress);
  stageCanvas.addEventListener('contextmenu', event => event.preventDefault());
  const provider = native.scope.use(createCanvasParagraphProvider({ families: ['sans-serif'] }));
  const paragraphCache = createParagraphCache(native.engine.assets, { provider });
  // Keep the resource-free retry available until the HUD atlas can be built.
  // Constructing the front view earlier lets a resize request its crest even
  // while the entire art provider is unavailable.
  combatHud = await createCombatHud(native, { semantics, actions: hudActions, paragraphCache });
  front = createFrontUi(native, frontActions, paragraphCache);
  refreshTitle();
  arrangeStage();
  $('boot-fallback').hidden = true;
  globalThis.egretLaunch?.stage('assets');
  view = await createView(game, game.scope, {
    ...size, reducedMotion, onProgress: updateStartupProgress,
    onFootstep: run => { if (phase === 'play') sound.play('step', 0, .5 + .5 * run); }
  });
  globalThis.egretLaunch?.stage('scene');
  view.root.visible = false;
  native.world.addChild(view.root);
  arrangeStage();
  view.update(state, 0, []);
  progress = { ratio: 1, text: '', error: '' };
  globalThis.egretLaunch?.stage('ui');
  refreshTitle();
  await front.titleReady();
  native.invalidate();
  await globalThis.egretLaunch?.ready();
  ready = true;
  // Prioritize the last save. A failed speculative request is retried on demand.
  requestAnimationFrame(() => view.warmMaps(titleRecord?.snapshot?.mapId).catch(() => {}));
}

boot().catch(error => {
  console.error(error);
  showStartupFailure('无法启动画面，请重试加载或使用支持 WebGL2 的浏览器。');
});
