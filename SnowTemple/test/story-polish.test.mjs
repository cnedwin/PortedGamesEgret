import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';
import { DIALOGUE } from '../src/dialogue.mjs';
const { createEngine, DisplayObjectContainer, Sprite } = await import('@egret/engine');
const { createSnowStory } = await import('../src/ui/story.mjs');
const { combatPadLayout } = await import('../src/ui/combat-hud.mjs');
const { createSnowLocale } = await import('../src/i18n.mjs');

test('spoken lines and speaker names stay readable inside the safe area and above or beside the action controls', async t => {
  const engine=await createEngine({host:{surface:{},start(){},stop(){},async close(){},setTimeout(){return()=>{};}}});
  const scope=engine.createScope(),stage=engine.stage,locale=createSnowLocale('zh');
  const combatLayer=scope.use(new DisplayObjectContainer()),menuLayer=scope.use(new DisplayObjectContainer());
  stage.addChild(combatLayer);stage.addChild(menuLayer);
  let metrics={screen:{width:1024,height:576},safe:{x:0,y:0,width:1024,height:576},scale:1,touch:false};
  const labels=new Map(),jobs=[];
  const story=createSnowStory({
    scope,stage,combatLayer,menuLayer,metrics:()=>metrics,
    game:{engine,async createAtlasLabel({scope,text,fontSize,lineHeight}){
      const display=scope.use(new Sprite()),bounds={x:-1,y:-1,width:text.length*fontSize,height:lineHeight};
      display.graphics.beginFill(0xffffff).drawRect(-1,-1,bounds.width,bounds.height).endFill();
      return {display,bounds,ready:Promise.resolve()};
    }},
    track:job=>jobs.push(job),addSemantic(item,owner){
      labels.set(item.role,item);
      owner.use({dispose(){labels.delete(item.role);}});
    },
    registerUpdate(){return()=>{};},registerLayout(){return()=>{};},requestPublish(){}
  },{locale});
  t.after(async()=>{story.dispose();await engine.dispose();});
  const clear=(a,b)=>a.x+a.width<=b.x||a.y+a.height<=b.y||a.x>=b.x+b.width||a.y>=b.y+b.height;
  for(const [width,height,touch,left,top] of [[1024,576,false,0,0],[953,354,true,64,0],[409,728,true,0,32]]){
    const safe={x:left,y:top,width:width-2*left,height:height-2*top},scale=44/48;
    metrics={screen:{width,height},safe,scale,touch};
    const controls=touch?combatPadLayout(safe,scale).cluster:{x:0,y:height-82,width,height:82};
    for(const lang of ['zh','en'])for(const [cue,line] of Object.entries(DIALOGUE)){
      locale.set(lang);story.stage(!['lin-yard','lin-wave','lin-gate'].includes(cue));
      story.say(line.text,line.who);await Promise.all(jobs.splice(0));
      const speech=labels.get('status').describe(),who=labels.get('text').describe();
      assert.equal(speech.name,locale.t(line.text));assert.equal(who.name,locale.t(line.who));
      assert.ok(clear(who.bounds,speech.bounds),cue+' speaker and text');
      for(const {bounds:b,hidden} of [speech,who]){
        assert.ok(!hidden&&b.width>0&&b.height>0);
        assert.ok(b.x>=safe.x-.01&&b.y>=safe.y-.01&&b.x+b.width<=safe.x+safe.width+.01&&b.y+b.height<=safe.y+safe.height+.01);
        if(!story.staged)assert.ok(clear(b,controls),width+' '+lang+' '+cue);
      }
    }
  }
  story.clearSpeech();assert.equal(labels.size,0);
});

test('cinematic letterbox stays below the playable HUD throughout the return to combat', async t => {
  const engine = await createEngine({host:{surface:{},start(){},stop(){},async close(){},setTimeout(){return()=>{};}}});
  t.after(()=>engine.dispose());
  const scope=engine.createScope(),stage=engine.stage;
  const combatLayer=scope.use(new DisplayObjectContainer()),menuLayer=scope.use(new DisplayObjectContainer());
  stage.addChild(combatLayer);stage.addChild(menuLayer);
  let tick;
  const story=createSnowStory({
    scope,stage,combatLayer,menuLayer,game:{engine},
    metrics:()=>({screen:{width:960,height:540},safe:{x:0,y:0,width:960,height:540}}),
    registerUpdate(fn){tick=fn;return()=>{};},registerLayout(){return()=>{};},requestPublish(){}
  },{locale:createSnowLocale('zh')});
  t.after(()=>story.dispose());
  assert.equal(stage.numChildren,3,'letterbox has a dedicated stage layer');
  const shade=stage.getChildAt(0);
  assert.equal(stage.getChildAt(1),combatLayer);
  assert.equal(stage.getChildAt(2),menuLayer);
  story.stage(true);tick(.7);
  assert.ok(shade.getBounds().height>0,'cinematic bars still draw');
  story.stage(false);tick(.1);
  assert.equal(stage.getChildAt(1),combatLayer,'partially fading bars never cover the now-active HUD');
  tick(.7);
  assert.equal(shade.getBounds().height,0,'the letterbox still completely clears');
});
