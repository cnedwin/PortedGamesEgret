import '../vendor/node-register.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {button,compile,ink,row} from '../src/ui/native-kit.mjs';
import {createImagePresentation} from '../src/ui/native-images.mjs';
import {createPage} from '../src/ui/native-pages.mjs';
const {commandSection,fitNativeLabels}=await import('../src/ui/native-fit.mjs');
const {planView,checkView}=await import('@egret/engine/ui/view');

test('brush lettering and all HUD marks have local PNG headers and positive dimensions',async()=>{
  for(const key of ['wulin','line','dusk','mist','seal','seat','disciples','world','battle','chronicle','saves','settings','silver','grain','renown','virtue']){
    const mark=ink(key,24);
    assert.equal(mark.semantic,false);
    const bytes=await readFile(new URL('../'+mark.src,import.meta.url));
    assert.equal(bytes.toString('hex',0,8),'89504e470d0a1a0a',key);
    assert.ok(bytes.readUInt32BE(16)>0&&bytes.readUInt32BE(20)>0,key);
  }
});

test('native opening art covers the viewport and every action is tappable in both languages',()=>{
  for(const [width,height,form] of [[1280,800,'tablet'],[768,1024,'tablet'],[390,844,'phone'],[844,390,'phone'],[873,325,'phone']]){
    const box={x:0,y:0,width,height};
    for(const language of ['zh','en']){
      const pages=createPage({ui:{page:'title',language},helpers:{sceneUrl:()=>'/title.webp'},music:{},viewport:box});
      const view=Object.fromEntries(Object.entries(pages).map(([key,raw])=>[key,compile(raw).root]));
      checkView(view);
      const {parts}=planView(view,{screen:box,safe:box,orientation:width>height?'landscape':'portrait',form});
      const art=parts.find(p=>p.part.name==='scene-backdrop').rect;
      assert.ok(art.x<=0&&art.y<=0&&art.x+art.width>=width&&art.y+art.height>=height);
      const actions=parts.filter(p=>p.part.type==='button');
      assert.equal(actions.length,5);
      for(const {part,rect:r} of actions){
        assert.ok(r.width>=44&&r.height>=44,part.text);
        assert.ok(r.x>=0&&r.y>=0&&r.x+r.width<=width+.01&&r.y+r.height<=height+.01,part.text);
      }
    }
  }
});

test('English compact controls wrap without changing their input label or payload',()=>{
  const label='Visit recruitment and meet applicants';
  const live={next:{},current:{}};
  let action;
  const {root,bind}=compile(row([button(label,'guide-go',{tab:'recruit'},{name:'guide',width:190,height:48})]),{
    live,dispatch:(id,data)=>{action=[id,data];}
  });
  fitNativeLabels(root,live.next,{width:390,height:844});
  live.current=live.next;
  assert.match(live.current.guide.text,/\n/);
  assert.equal(live.current.guide.text.replace('\n',' '),label);
  assert.equal(bind.guide.label(),label);
  bind.guide.tap();
  assert.deepEqual(action,['guide-go',{tab:'recruit'}]);
});

test('reading position follows a new post or building but survives ordinary clock and ledger updates',()=>{
  const ui={page:'world',mapPlace:'songshan',journeyOpen:true};
  const world={day:3,journey:{marks:[]}};
  const read=()=>commandSection({ui,world});
  const start=read();
  world.day++;
  assert.equal(read(),start);
  world.journey.marks.push('trade');
  assert.notEqual(read(),start);
  const second=read();
  ui.mapPlace='wudang';
  assert.notEqual(read(),second);
  ui.commandCollapsed=true;
  assert.equal(read(),null);
  Object.assign(ui,{commandCollapsed:false,page:'seat',seatTab:'build',building:1});
  const seat=read();
  ui.building++;
  assert.notEqual(read(),seat);
  ui.seatTab='recruit';
  assert.notEqual(read(),seat);
});

test('late native portraits prompt one repaint per arrival and release all timers on close',()=>{
  const jobs=new Set();
  let redraws=0;
  const pictures=createImagePresentation({
    invalidate(){redraws++;},
    schedule(fn){jobs.add(fn);return fn;},cancel(fn){jobs.delete(fn);}
  });
  const tick=()=>{for(const fn of [...jobs]){jobs.delete(fn);fn();}};
  const node={numChildren:0,getChildAt(){return this.child;}},view={get:()=>node};
  const sync=src=>pictures.sync(view,{face:{src}});
  sync('a');tick();assert.equal(redraws,0);
  node.child={};node.numChildren=1;
  tick();sync('a');tick();assert.equal(redraws,1);assert.equal(jobs.size,0);
  sync('b');tick();assert.equal(redraws,1);
  node.child={};tick();assert.equal(redraws,2);
  sync('c');pictures.dispose();assert.equal(jobs.size,0);
});
