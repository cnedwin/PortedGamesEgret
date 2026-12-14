import {test} from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';

const {planView}=await import('@egret/engine/web/view');
const {buildChoiceDescription,choiceFilters,choiceLabels,createChoiceMenu,normalizeChoiceRows}=
  await import('../web/jyx2/ui/native/choice-menu.mjs');

const sizes=[[578,325],[844,390],[320,568],[390,844],[980,695,'tablet'],[620,825,'tablet']];
const actions=['bag','party','history','save','load','import','export','new','title'];
const commands=actions.map(value=>({value,label:value,dataset:{worldAction:value}}));

function layout(options,[width,height,form='phone']){
  const description=buildChoiceDescription({labels:choiceLabels('en'),title:'Menu',...options});
  const area={x:7,y:12,width,height};
  const plan=planView(description,{screen:area,safe:area,orientation:width<height?'portrait':'landscape',form});
  const rect=name=>plan.parts[plan.names.get(name)].rect;
  const used=[];
  function control(name,box=area){
    const b=rect(name);
    assert.ok(b.width>=44&&b.height>=44,name+' touch area');
    assert.ok(b.x>=box.x-.01&&b.y>=box.y-.01&&b.x+b.width<=box.x+box.width+.01&&b.y+b.height<=box.y+box.height+.01,name+' is fully visible');
    for(const a of used)assert.ok(a.x+a.width<=b.x||a.y+a.height<=b.y||a.x>=b.x+b.width||a.y>=b.y+b.height,name+' overlaps another action');
    used.push(b);
  }
  return {control,rect};
}

test('all travel commands including desktop saves fit without a scroll, with or without history',()=>{
  for(const includeHistory of [true,false])for(const size of sizes){
    const rows=normalizeChoiceRows(commands.filter(row=>includeHistory||row.value!=='history'));
    const {control,rect}=layout({mode:'world',rows},size);
    for(const row of rows)control(row.name,rect('choice-list'));
    control('back');
    assert.ok(rect('choice-shell').height<size[1]);
    if(size[0]>size[1]){
      assert.ok(rect('choice-shell').width<size[0]*.8);
      assert.equal(rect('choice-0').y,rect('choice-1').y);
    }else assert.ok(rect('choice-1').y>rect('choice-0').y);
  }
});

test('the solo portrait fills its row, and a full party leaves both team controls visible',()=>{
  for(const count of [1,6])for(const size of sizes){
    const rows=normalizeChoiceRows(Array.from({length:count},(_,id)=>({value:id,title:'Hero',portrait:true,headId:id})),{portraitUrl:()=>'/portrait'});
    const {control,rect}=layout({mode:'team',rows,columns:2,showBack:false},size);
    for(const row of rows)control(row.name,rect('choice-list'));
    control('team-all');
    control('team-confirm');
    if(count===1){
      assert.equal(rect('choice-0').width,rect('choice-list').width);
      assert.equal(rect('choice-0').height,rect('choice-list').height);
      assert.ok(rect('choice-shell').height<240);
    }
  }
});

test('all starting inventory tiles, tabs, inspector and use action fit on a short phone',()=>{
  const rows=normalizeChoiceRows([0,2,10,21].map(value=>({value,title:'Item',itemType:3})));
  const filters=choiceFilters(rows,choiceLabels('en'),[0,1,2,3,4].map(type=>({type})));
  assert.deepEqual(filters.map(tab=>tab.count),[4,0,0,0,4,0]);
  for(const size of sizes){
    const {control,rect}=layout({mode:'inventory',rows,columns:2,filters},size);
    for(const row of rows)control(row.name,rect('choice-list'));
    for(const tab of filters)control(tab.name);
    control('back');
    control('use-focused');
    assert.ok(rect('item-focus-detail').height>=140);
  }
});

test('keyboard navigation follows the full-width history row before paired save actions',async t=>{
  let view;
  const menu=createChoiceMenu({show(_desc,options){
    view={focused:options.initialFocus,focus(name){this.focused=name},show(){},hide(){},activate(){},deactivate(){},close(){}};
    return view;
  }});
  t.after(()=>menu.dispose());
  const result=menu.choose('Travel',commands,undefined,1,{variant:'world'});
  await new Promise(resolve=>setImmediate(resolve));
  const move=code=>{
    menu.handleKey(code,false);
    menu.handleKey(code,true);
    return commands[Number(view.focused.slice('choice-'.length))]?.value;
  };
  assert.equal(move('ArrowRight'),'party');
  assert.equal(move('ArrowDown'),'history');
  assert.equal(move('ArrowDown'),'save');
  assert.equal(move('ArrowRight'),'load');
  assert.equal(move('ArrowDown'),'export');
  assert.equal(move('ArrowUp'),'load');
  menu.close();
  assert.equal(await result,undefined);
});
