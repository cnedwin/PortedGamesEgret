import { createClassicBattle, resolveClassicTeam } from './classic-battle.mjs';
import { unpackMap } from './kys-navigation.mjs';
import { createBattleView } from './battle-view.mjs';
import { nativeBattleName } from './jyx2/scene/native-battle-fields.mjs';
import { loadArt, bakeGround } from './map-art.mjs';

// One encounter owns its renderer, action model, audio cancellation and replay.
// The exploring scene remains alive until the result is accepted or cancelled.
export async function runEncounter({
  drill, leaveTraining, id, getExp, inventory, party, roleState, game, canvas, notice, hint, tr, json,
  listeners, effects, music, sound, menu, touchExploration, viewSettings, width, height, scale,
  engine, nativeHost, worldBoard, overlayBoard, textPressure, onArena, onMusic, activate,
}) {
  canvas.dataset.trainer = 'loading';
  canvas.dataset.battleId = String(id);
  notice.hidden = false;
  notice.textContent=tr('loading.battle');
  const spec = unpackMap(await json(`/api/battle/${id}?party=${party.join(',')}`));
  for (const role of [...spec.roster, ...spec.enemy]) {
    const saved = roleState.find(entry => entry.id === role.id);
    if (saved) Object.assign(role, saved);
  }
  listeners.signal.throwIfAborted();
  let soundSession = new AbortController();
  let soundSignal = AbortSignal.any([listeners.signal, soundSession.signal]);
  let view;
  let arena;
  let musicLive = false;
  function playSound(group, id) {
    void effects.play(group, id, { signal: soundSignal });
  }
  function resetSound() {
    soundSession.abort();
    soundSession = new AbortController();
    soundSignal = AbortSignal.any([listeners.signal, soundSession.signal]);
  }
  try {
    const roster = spec.party.map(roleId => spec.roster.find(role => role.id === roleId));
    Object.assign(canvas.dataset, { trainer: 'team', teamCount: roster.length, battleMusic: game.sound ? 'loading' : 'muted',
      battleMusicTrack: spec.music, battleMusicLevel: 0, battleCue: '', battleCueCount: 0 });
    delete canvas.dataset.battleItemId;
    delete canvas.dataset.battleItemCount;
    delete canvas.dataset.battleDartHit;
    delete canvas.dataset.battleCastRole;
    delete canvas.dataset.battleResult;
    notice.hidden = true;
    hint.textContent=tr(touchExploration.matches?'battle.team.touch':'battle.team.key');
    musicLive = game.sound;
    onMusic(musicLive);
    sound.acoustics.enter('battle');
    const track = music.play(spec.music);
    void track.catch(() => {
      if (musicLive) canvas.dataset.battleMusic = 'unavailable';
    });
    const fixed = spec.autoTeamMate[0] >= 0;
    const selected = fixed ? undefined : await menu.chooseTeam(roster, listeners.signal, leaveTraining ? {
      canCancel: true, title: drill ? tr('training.drill') : tr('training.foes', { name: spec.name, count: spec.enemy.length }),
    } : {});
    if (!fixed && !selected && leaveTraining) throw leaveTraining;
    spec.team = resolveClassicTeam(spec, selected);
    if (drill) {
      const hero = spec.team[0], partner = spec.enemy[0];
      // This private rehearsal borrows a single real opponent and the same
      // combat rules. Real trainer and story encounters never pass here.
      Object.assign(hero, {hp:hero.maxHp, mp:hero.maxMp, physicalPower:100});
      Object.assign(partner, {speed:1, attack:8, defence:8, maxHp:18, hp:18});
      // Two clear paving steps on battlefield 5. Change the rehearsal's
      // private participants only, never the template or the story party.
      if (spec.battlefieldId === 5 && spec.team.length === 1 && spec.enemy.length === 1) {
        Object.assign(hero, { x:27, y:29 });
        Object.assign(partner, { x:25, y:29 });
      }
      spec.name = tr('training.drill');
    }
    // Warm a bounded set of opening skills while the arena and actors load.
    const skillIds = new Set([...spec.team, ...spec.enemy]
      .flatMap(role => (role.learnedMagics ?? []).slice(0, 2).map(skill => skill.id)));
    for (const id of [...skillIds].slice(0, 6)) {
      const skill = spec.magics[id];
      if (!skill) continue;
      void effects.preload('wave', skill.soundId);
      void effects.preload('hit', skill.effectId);
    }
    Object.assign(canvas.dataset, { trainer: 'loading', battleTeam: spec.team.map(role => role.id).join(',') });
    notice.hidden = false;
    notice.textContent=tr('loading.battle');
    const makeModel = () => createClassicBattle(spec, {
      getExp, inventory, tileWidth: 18 * scale,
      onEvent(event) {
        sound.acoustics.contact(event);
        if (event.type === 'cast' || event.type === 'parry') playSound('wave', event.soundId);
        if (event.type === 'cast') canvas.dataset.battleCastRole = String(event.role);
        if ((event.type === 'hit' || event.type === 'guard') && event.itemId === undefined) playSound('hit', event.effectId);
        if (['hit', 'guard', 'parry', 'defeat'].includes(event.type)) {
          canvas.dataset.battleCue = event.type;
          canvas.dataset.battleCueCount = String(Number(canvas.dataset.battleCueCount) + 1);
          if (event.itemId !== undefined) canvas.dataset.battleDartHit = String(event.itemId);
        }
        if (event.type === 'item') {
          canvas.dataset.battleItemId = String(event.itemId);
          canvas.dataset.battleItemCount = String(event.count);
        }
      },
    });
    const model = makeModel();
    if (game.visualStyle === 'jyx2' && viewSettings.get('battle') !== '2d') {
      if (nativeBattleName(spec.battlefieldId)) {
        try {
          const { createNativeBattleArena } = await import('./jyx2/scene/native-battle-view.mjs');
          arena = await createNativeBattleArena(canvas, spec, width, height, scale, { loadArt, json, stroke: sound.acoustics.stroke });
          onArena(arena);
        } catch (error) {
          console.warn('白鷺 World3D 戰場無法載入，沿用原作戰場', error);
        }
      }
    }
    canvas.dataset.battleView = arena?.name ?? '2d';
    canvas.dataset.battleLiveActors = arena?.actors ?? '';
    const usedItems = new Set([...inventory.keys(), ...spec.enemy.flatMap(role => role.carriedItems.map(item => item.id))]);
    const itemEffectIds = [0, 30, 36, ...[...usedItems].map(id => spec.items[id]).filter(item => item?.type === 4)
      .map(item => item.hiddenWeaponEffectId)];
    const prepared = arena?.prepareOpeningPrograms(model.state.roles,{signal:listeners.signal}).catch(error => {
      console.warn('白鷺 World3D 戰場程式預備未完成', error);
    });
    view = await createBattleView({ engine, browser: nativeHost.game.browser, worldParent: worldBoard, overlayParent: overlayBoard,
      spec, width, height, scale, loadArt, bakeGround, json, visualStyle: game.visualStyle, arena,
      itemEffectIds, textPressure, language: game.language });
    await prepared;
    listeners.signal.throwIfAborted();

    const state = await activate({ model, makeModel, view, arena, resetSound }, spec);
    return { id, name: spec.name, won: state.result, settlement: state.settlement, inventoryDelta: state.inventoryDelta };
  } finally {
    soundSession.abort();
    menu.close();
    musicLive = false;
    onMusic(false);
    music.stop();
    view?.close();
    arena?.dispose();
    if (arena) onArena(undefined);
  }
}
