import assert from 'node:assert/strict';
import {test} from 'node:test';
import {recentDamage} from '../src/ui/health.mjs';

test('a second hit extends the current damage edge without restoring the entire trail',()=>{
  const read=recentDamage(),boss={hp:100,maxHp:100};
  assert.equal(read(boss,0),1);
  boss.hp=60;
  assert.equal(read(boss,.1),1);
  assert.equal(read(boss,.1),1);
  const half=read(boss,.38);
  assert.ok(Math.abs(half-.8)<.0001);
  boss.hp=40;
  assert.equal(read(boss,.38),half);
  assert.equal(read(boss,.80),.4);
});

test('heal, another encounter, reduced motion or a clock reset clears retained damage',()=>{
  for(const reason of ['heal','replace','reduced','reset']){
    const read=recentDamage(),p={hp:140,maxHp:140};
    read(p,3);p.hp=70;read(p,4);
    if(reason==='heal')p.hp=90;
    assert.equal(read(reason==='replace'?{...p}:p,reason==='reset'?2:4.1,reason==='reduced'),p.hp/p.maxHp);
  }
});
