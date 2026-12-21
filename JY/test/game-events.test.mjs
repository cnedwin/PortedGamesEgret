import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseGameScript, runGameScript } from '../src/cifa-game.mjs';
import { playGameEvent } from '../src/game-events.mjs';

function scene(id) {
  return {
    id, width: 1, height: 1,
    events: [{ x: 0, y: 0, event1: -1, event2: -1, event3: -1, cannotWalk: 0, index: 0,
      currentPic: -1, beginPic: -1, endPic: -1, picDelay: 0 }],
    layers: Object.fromEntries(['earth', 'building', 'decoration', 'eventIndex', 'buildingHeight', 'decorationHeight']
      .map(name => [name, new Int16Array(1)])),
  };
}

test('the tournament keeps its solo rule and restores original recruit events when companions leave', async () => {
  const home = scene(70);
  const returns = new Map([[0, scene(0)], [40, scene(40)]]);
  const departures = new Map([
    [950, parseGameScript('Talk("離隊",0,1); LeaveTeam(1); ModifyEvent(0,0,1,1,951,-1,-1,5166,5166,5166,0,-2,-2);')],
    [972, parseGameScript('Talk("離隊",0,1); LeaveTeam(38); ModifyEvent(40,0,1,1,973,-1,-1,6410,6410,6410,0,-2,-2);')],
  ]);
  const shown = [];
  const party = [0, 1, 38];
  const progress = await playGameEvent({
    program: parseGameScript('Talk("邀請",0,1); AllLeave();'), run: runGameScript,
    game: { party, inventory: new Map(), roleState: [], scenePatches: new Map() },
    catalog: { leaveEvents: new Map([[1, 950], [38, 972]]) },
    sceneId: 70, eventSlot: 0,
    view: {
      getScene: id => id === 70 ? home : returns.get(id),
      getProgram: id => departures.get(id),
      talk: text => shown.push(text),
    },
  });
  assert.deepEqual(shown, ['邀請']);
  assert.deepEqual(progress.party, [0]);
  assert.deepEqual(party, [0, 1, 38]);
  assert.equal(returns.get(0).events[0].event1, -1);
  assert.equal(progress.scenePatches.get(0).events[0][1].event1, 951);
  assert.equal(progress.scenePatches.get(40).events[0][1].event1, 973);
  assert.equal(progress.shouldSave, true);
});

test('common invitation scripts keep original save and choice semantics, including the source dialogue', async () => {
  for (const [accept, morale, full, line, note] of [
    [false, 0, true, '', undefined], [true, 5, false, '改日吧', 'join.stance'],
    [true, 5, false, '公子應多做善事', undefined],
    [true, 83, true, '', 'join.full'], [true, 83, true, '隊伍已滿', undefined],
    [true, 83, false, '', undefined],
  ]) {
    const party = full ? [0, 1, 2, 3, 4, 5] : [0];
    const shown = [];
    const result = await playGameEvent({
      program: parseGameScript(`if(!AskJoin()){exit();}
        if(!CheckRoleMorality(0,40,100)){Talk("${line}",0,1);exit();}
        if(TeamIsFull()){Talk("${line}",0,1);exit();} Join(6);`), run: runGameScript,
      game: { party, inventory: new Map(), roleState: [], scenePatches: new Map() },
      catalog: { roles: { 0: { morality: morale }, 6: { carriedItems: [] } } },
      view: { ask: async () => accept, talk: text => shown.push(text) },
    });
    assert.equal(result.invitationNote, note);
    const joined = accept && !full && morale >= 40;
    assert.deepEqual(shown, !accept || joined ? [] : [line]);
    assert.deepEqual(result.party, joined ? [0, 6] : party);
    assert.equal(result.shouldSave, joined);
  }
});
