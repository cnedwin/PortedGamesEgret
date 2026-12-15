import {test} from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';
const {createMoveOwnership,exploreControlDescription}=await import('../web/jyx2/ui/native/explore-controls.mjs');

test('one captured cardinal direction cannot be stolen or cleared by a second contact',()=>{
  const events=[];const move=createMoveOwnership({onDown:(...v)=>events.push(['down',...v]),onUp:(...v)=>events.push(['up',...v])});
  assert.equal(move.press('right','touch'),true);assert.equal(move.press('up','touch'),false);
  assert.equal(move.release('up'),false);assert.equal(move.held,'right');assert.equal(move.release('right'),true);
  assert.deepEqual(events,[['down','right','touch'],['up','right','release']]);
});
test('modal or rotation clears one held contact without double release, then a fresh semantic action pairs',()=>{
  const events=[];const move=createMoveOwnership({onDown:(...v)=>events.push(['down',...v]),onUp:(...v)=>events.push(['up',...v])});
  assert.equal(move.press('left'),true);assert.equal(move.clear('modal'),true);assert.equal(move.release('left'),false);
  assert.equal(move.pulse('down','semantic'),true);assert.equal(move.clear('blur'),false);
  assert.deepEqual(events,[['down','left','pointer'],['up','left','modal'],['down','down','semantic'],['up','down','release']]);
});
test('all four screen variants expose the same named action targets',()=>{
  const description=exploreControlDescription();const names=root=>[...(root.name?[root.name]:[]),...(root.children??[]).flatMap(names)].sort();
  assert.deepEqual(names(description.root),names(description.portrait));assert.deepEqual(names(description.root),names(description.tablet));
  assert.deepEqual(names(description.root),names(description.tabletPortrait));assert.equal(names(description.root).filter(name=>name.startsWith('explore-move-')).length,4);
});

test('compass and thumb cluster keep independent touch targets clear of travel status',async()=>{
  const {planView}=await import('@egret/engine/web/view');
  const {createMapHud}=await import('../web/jyx2/ui/native/map-hud.mjs');
  let hud;
  createMapHud({show(description){hud=description;}});
  for (const [width,height,form] of [[640,360,'phone'],[806,299,'phone'],[360,640,'phone'],
    [932,320,'phone'],[792,566,'tablet'],[566,792,'tablet']]) {
    const area={x:12,y:6,width,height};
    const frame={orientation:width>height?'landscape':'portrait',form,screen:area,safe:area};
    const view=planView(exploreControlDescription(),frame),overlay=planView(hud,frame);
    const rect=(v,key)=>v.parts[v.names.get(key)].rect;
    const taken=['scene-card','hint-ribbon'].map(key=>rect(overlay,key));
    for(const key of ['move-up','move-left','move-down','move-right','bag','menu','talk','exit']) {
      const r=rect(view,'explore-'+key);
      assert.ok(r.width>=50&&r.height>=50,key);
      assert.ok(r.x>=area.x&&r.y>=area.y&&r.x+r.width<=area.x+width&&r.y+r.height<=area.y+height,key);
      for(const q of taken)assert.ok(r.x>=q.x+q.width||q.x>=r.x+r.width||r.y>=q.y+q.height||q.y>=r.y+r.height,
        JSON.stringify({width,height,key,r,q}));
      taken.push(r);
    }
  }
});
