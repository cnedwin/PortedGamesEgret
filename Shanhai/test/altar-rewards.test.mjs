import test from 'node:test';
import assert from 'node:assert/strict';
import {altarPanel,words} from '../src/i18n.mjs';
import {dropGear} from '../src/sim/forge.mjs';
import {depths} from '../src/sim/depth.mjs';
import {realms} from '../src/sim/realms.mjs';

test('every altar describes its own boss, final chest and accessible difficulty choices',()=>{
  for(const [index,realm] of realms.entries())for(const en of [false,true]){
    const chapter=index+1;
    for(const clears of [0,1,2,10]){
      const s={chapter,profile:{clears}};
      const altar=altarPanel(s,en,false);
      assert.ok(altar.heading.includes(en?realm.foe:realm.boss));
      assert.match(altar.tip,en?/chest/:/开宝箱/);
      assert.match(altar.foot,en?/turn loot into gold/:/折为金币/);
      assert.deepEqual(altar.rows.map(r=>r.id),['choice0','choice1','choice2']);
      assert.equal(altar.rows[0].reward,altar.rows[1].reward);
      assert.ok(altar.rows[2].reward.includes(words('depthMore',en)));
      const preview=altarPanel(s,en,true);
      for(const [i,row] of preview.rows.entries()){
        const depth=i+1,rule=depths[depth];
        assert.equal(row.locked,i>clears);
        assert.equal(row.id,'depth'+depth);
        assert.ok(row.reward.includes(String(rule.gold)));
        assert.ok(row.detail.includes('+'+Math.round(rule.harm*100)+'%'));
        assert.ok(row.detail.includes('−'+Math.round(rule.loss*100)+'%'));
        if(row.locked)assert.ok(row.name.includes(' '+i+' '));
      }
    }
  }
});

test('the shown minimum grade matches actual final chest drops for 10 chapters and all five routes',()=>{
  for(let chapter=1;chapter<=10;chapter++){
    const s={chapter,profile:{clears:2}};
    const normal=altarPanel(s,false,false).rows.slice(0,2);
    const challenge=altarPanel(s,false,true).rows;
    const english=[...altarPanel(s,true,false).rows.slice(0,2),...altarPanel(s,true,true).rows];
    for(const [i,row] of [...normal,...challenge].entries()){
      const power=Math.min(i,2),depth=power===2?i-1:undefined;
      const rolls=Array.from({length:96},(_,seed)=>
        dropGear({seed,chapter,power,depth,profile:{},events:[]},5).tier);
      const actual=Math.min(...rolls);
      assert.equal(row.floor,actual);
      assert.ok(row.reward.includes(words('grade'+actual,false)+'色或更高品质装备'));
      assert.ok(english[i].reward.includes(words('grade'+actual,true)+' gear or better'));
      assert.ok(Math.max(...rolls)>actual);
    }
  }
});
