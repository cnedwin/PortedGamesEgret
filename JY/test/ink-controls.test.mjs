import test from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';
const {openBirth,birthDescription}=await import('../web/jyx2/ui/native/birth-view.mjs');
const {createOrigins}=await import('../web/jyx2/ui/native/origins.mjs');
const {planView}=await import('@egret/engine/web/view');
const {showWorldMenu}=await import('../web/world-menu.mjs');

test('all 13 trait rows fit the ruled paper without covering the name or actions',()=>{
  for(const en of [true,false])for(const [width,height,form='phone'] of [[400,710],[710,400],[1091,406],[540,960],[962,682,'tablet'],[672,886,'tablet']]){
    const safe={x:8,y:14,width,height};
    const plan=planView(birthDescription(en),{form,orientation:width>height?'landscape':'portrait',safe,screen:safe});
    const rect=name=>plan.parts[plan.names.get(name)].rect;
    const paper=rect('traits-paper');
    const rows=plan.parts.filter(p=>p.part.name?.startsWith('stat-'));
    assert.equal(rows.length,13);
    for(const {rect:r,part} of rows){
      assert(r.x>=paper.x&&r.y>=paper.y&&r.x+r.width<=paper.x+paper.width+.01&&r.y+r.height<=paper.y+paper.height+.01,part.name);
      assert(r.y+r.height<=rect('hint').y);
    }
    assert(rect('face').height>=88);
  }
});

test('a narrow nameplate elides ink only, preserving all twelve characters on edit, undo and departure',()=>{
  const full='甲乙丙丁戊己庚辛壬癸子丑';
  const draft=createOrigins({id:0,name:full},()=>.5);
  let bind,input,saved;
  const view={rect:()=>({width:150}),refresh(){},edit(name,opts){assert.equal(name,'hero-name');input=opts.value}};
  openBirth({game:{invalidate(){}},draft,words:{language:'zh'},context:{signal:{},close:data=>saved=data},
    viewFor(_id,_description,bindings){bind=bindings;return {view}}});
  assert.match(bind['hero-name'].text(),/…$/u);
  bind['hero-name'].tap();assert.equal(input,full);
  bind.reroll.tap();bind.undo.tap();bind.depart.tap();
  assert.equal(saved.name,full);
});

test('a member sheet marks all equipped slots while retaining the caller’s skill id and original party',async()=>{
  const hero={id:0,name:'甲',level:4,hp:3,maxHp:7,mp:5,maxMp:8,learnedMagics:[{id:42,level:380}],equippedMagics:[42,3,42,4]};
  const before=structuredClone(hero);
  for(const language of ['zh','en']){
    const seen=[];
    const menu={choose(title,rows){seen.push(rows);return ['party',0,undefined][seen.length-1]}};
    const game={language,roleState:[hero],party:[0]};
    const catalog={roles:[hero],items:{},magics:{42:{name:'示例招式'}},leaveEvents:new Set()};
    await showWorldMenu({menu,game,catalog,actions:{}});
    assert.equal(seen[1][0].hp,3);assert.equal(seen[1][0].maxHp,7);
    const skill=seen[2][1];
    assert.equal(skill.value,42);assert.equal(skill.title,'示例招式');
    assert.equal(skill.detail,(language==='zh'?'已裝備':'Equipped')+' · 1 / 3');
    assert(skill.label.includes(skill.detail));
    assert.deepEqual(hero,before);
  }
});

test('a reroll distinguishes gains, losses and unchanged values and never invents a specialty for a tie',()=>{
  const values=Array(32).fill(.5);
  values[7]=.99; values[16]=.99; values[17]=0; values[16+6]=values[16+7]=.99;
  const draft=createOrigins({id:0,name:'雲'},()=>values.shift());
  let bind;
  const view={refresh(){}};
  openBirth({game:{invalidate(){}},draft,words:{language:'zh'},context:{signal:{}},
    viewFor(_id,_description,bindings){bind=bindings;return {view}}});
  assert.match(bind.hint.text(),/御劍/);
  bind.reroll.tap();
  assert.equal(bind['delta-0'].text(),'+12');
  assert.equal(bind['delta-1'].text(),'−13');
  assert.equal(bind['delta-2'].text(),'');
  assert.notEqual(bind['delta-0'].color(),bind['delta-1'].color());
  assert.doesNotMatch(bind.hint.text(),/御劍|拳掌/);
  bind.undo.tap();
  assert.match(bind.hint.text(),/御劍/);
  assert.equal(bind['delta-0'].text(),'');
});
