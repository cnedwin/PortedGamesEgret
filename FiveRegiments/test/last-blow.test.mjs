import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createFight,step,aimAt} from '../src/sim/fight.mjs';
import {recordLastBlow} from '../src/sim/last-blow.mjs';

for (const [regiment,line,gap] of [['plume','T',1.9],['vanguard','O',1.8],['archer',null,7]]) {
  test('Last blow restores ' + regiment + ' windup and leaves results unchanged',()=>{
    const game=createFight({hero:{regiment:'yulin',at:[0,gap]},foes:[{regiment,at:[0,0]}]});
    game.hero.hp=1;
    const recorder=recordLastBlow();
    for (let i=0;i<180 && !game.over;i++) {
      const inputs={foe0:{attack:line ? i===0 : i<70, line, aim:aimAt(game.men[1],game.hero,42)}};
      step(game,inputs);
      recorder.capture(game,inputs,Math.PI,.14);
    }
    assert.equal(game.over,'lost');
    const blow=recorder.fatal;
    assert.ok(blow.replay.length > 5);
    assert.equal(blow.distance,gap);
    assert.equal(blow.line ?? null,line);
    const drill=blow.attempt(game.place);
    assert.equal(drill.game.hero.hp,1);
    assert.equal(drill.game.men[1].regiment,regiment);
    for (let i=0;i<drill.limit;i++) step(drill.game,{foe0:drill.command(i)});
    assert.equal(drill.game.over,'lost');
    drill.game.hero.dressings=0;
    assert.ok(game.hero.dressings>0);
    assert.equal(blow.attempt(game.place).game.hero.hp,1);
  });
}
