import {test} from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';

const {createMemorySaveStorage}=await import('@egret/engine/kit');
const {createPreferencesStore,normalizePreferences}=await import('../web/jyx2/ui/native/preferences.mjs');
const {createShellWords}=await import('../web/jyx2/ui/native/words.mjs');
const {preparationPolicy,preparationStatus,normalizeSlots,buildTitle,slotCopy}=await import('../web/jyx2/ui/native/screens.mjs');

test('both title documents can open a fresh surface after automatic WebGPU startup fails',async()=>{
  const {startTitle}=await import('../web/jyx2/ui/native/theme.mjs');
  const error=Object.assign(new Error('startup'),{
    code:'ENGINE_START_FAILED',cause:{code:'WEBGPU_START_FAILED'}
  });
  const attempts=[];
  const play=async options=>{
    attempts.push(options);
    if(options.backend!=='webgl2')throw error;
    return options.parent;
  };
  for(const parent of [{},{}]){
    assert.equal(await startTitle(play,{parent}),parent);
    assert.equal(attempts.at(-2).parent,parent);
    assert.equal(attempts.at(-1).backend,'webgl2');
  }
  assert.equal(attempts.length,4);
  await assert.rejects(startTitle(play,{backend:'webgpu'}),e=>e===error);
  await assert.rejects(startTitle(play,{canvas:{}}),e=>e===error);
  assert.equal(attempts.length,6);
  let calls=0;
  const failure=new Error('application error');
  await assert.rejects(startTitle(async()=>{calls++;throw failure},{}),e=>e===failure);
  assert.equal(calls,1);
  await assert.rejects(startTitle(async()=>{calls++;throw error},{}),e=>e===error);
  assert.equal(calls,3);
});

test('legacy preferences migrate once into the native versioned store without deleting legacy data',()=>{
  const storage=createMemorySaveStorage();
  const old=JSON.stringify({visual:'classic',sound:false});
  storage.setItem('kys-game-preferences',old);
  const migrated=createPreferencesStore(storage);
  assert.deepEqual(migrated.data,{visual:'classic',sound:false,language:'zh'});
  assert.equal(storage.getItem('kys-game-preferences'),old);
  assert.equal(migrated.save({visual:'enhanced',sound:true,language:'en'}),true);
  assert.deepEqual(createPreferencesStore(storage).data,{visual:'enhanced',sound:true,language:'en'});
});
test('malformed or unsupported preferences fall back safely',()=>{
  const storage=createMemorySaveStorage();
  storage.setItem('kys-game-preferences','not-json');
  assert.deepEqual(createPreferencesStore(storage).data,{visual:'jyx2',sound:true,language:'zh'});
  assert.deepEqual(normalizePreferences({visual:'unknown',sound:false,language:'xx'}),{visual:'jyx2',sound:false,language:'zh'});
  storage.setItem('kys-game-preferences-v1','not-json');
  assert.deepEqual(createPreferencesStore(storage).data,{visual:'jyx2',sound:true,language:'zh'});
  assert.equal(storage.getItem('kys-game-preferences-v1.unread'),'not-json');
});
test('native title copy is bilingual and preparation gates only valid starts',()=>{
  const words=createShellWords({language:'zh'});
  assert.deepEqual(words.missing(),{zh:[],en:[]});
  assert.equal(words.text('title.new'),'開始新旅程');
  words.setLanguage('en');
  assert.equal(words.text('title.new'),'New journey');
  assert.equal(preparationPolicy({phase:'downloading'}).ready,false);
  assert.equal(preparationPolicy({phase:'downloading'}).cancel,true);
  assert.equal(preparationPolicy({phase:'error'}).retry,true);
  assert.equal(preparationPolicy({phase:'ready'}).ready,true);
  const desc=buildTitle({words,showPreparation:false});
  const names=[];
  function visit(part){if(part.name)names.push(part.name);for(const child of part.children??[])visit(child)}
  for(const variant of ['root','portrait','tablet','tabletPortrait'])visit(desc[variant]);
  assert.ok(names.includes('new'));
  assert.ok(!names.includes('data-progress'));
});
test('unsupported browser capabilities show localized instructions without a dead-end retry',async()=>{
  const {createPreparationController,requirePackSupport,withPackAccess}=await import('../browser/preparation-controller.mjs');
  const supported={isSecureContext:true,navigator:{serviceWorker:{register(){}}},indexedDB:{open(){}}};
  const denied=()=>{throw new DOMException('Access denied','SecurityError')};
  const words=createShellWords({language:'zh'});
  assert.doesNotThrow(()=>requirePackSupport(supported));
  for(const [reason,prepare] of [
    ['https',()=>requirePackSupport({isSecureContext:false})],
    ['service',()=>requirePackSupport({...supported,navigator:{}})],
    ['storage',()=>requirePackSupport({...supported,get indexedDB(){return denied()}})],
    ['service',()=>withPackAccess('service',async()=>denied())],
    ['storage',()=>withPackAccess('storage',denied)]
  ]){
    const job=createPreparationController({prepare});
    assert.equal(await job.start(),false);
    assert.equal(job.state.blocked,reason);
    assert.equal(preparationPolicy(job.state).retry,false);
    for(const lang of ['zh','en']){
      words.setLanguage(lang);
      assert.equal(preparationStatus(words,job.state),words.text('prep.'+reason));
    }
  }
  await assert.rejects(withPackAccess('service',()=>{throw Error('offline')}),/offline/);
});
test('save-row stable identity and localized names cannot make bad slots actionable',()=>{
  const words=createShellWords({language:'en'});
  const [auto,bad]=normalizeSlots([{id:'auto',title:'Trail',detail:'Today'},{id:4,incompatible:true}]);
  assert.equal(auto.name,'slot-auto');
  assert.equal(slotCopy(auto,words).complete,'Auto record · Trail · Today');
  assert.equal(bad.eligible,false);
  assert.throws(()=>normalizeSlots([{id:4},{id:'4'}]),/slot/i);
});


test('the installer offers recovery and settings, the runtime owns journey controls',()=>{
  const words=createShellWords({language:'zh'});
  for(const showPreparation of [true,false]){
    const desc=buildTitle({words,art:'painting',showPreparation});
    for(const profile of ['root','portrait','tablet','tabletPortrait']){
      const names=new Set();
      function walk(part){
        if(part.name)names.add(part.name);
        for(const child of part.children??[])walk(child);
      }
      walk(desc[profile]);
      for(const name of ['data','data-status','data-progress','retry','cancel']){
        assert.equal(names.has(name),name==='data-status'||showPreparation,name);
      }
      for(const name of ['new','continue','load'])assert.equal(names.has(name),!showPreparation,name);
      for(const name of ['settings','help','title-name','title-script','title-art-holder'])assert.ok(names.has(name),name);
    }
  }
});

test('native title fits the presentation pixels without an unbounded phone target',async()=>{
  const {titleDensity}=await import('../web/jyx2/ui/native/theme.mjs');
  assert.equal(titleDensity(1152,792,1),1.2);
  assert.equal(titleDensity(792,1152,1),1.2);
  assert.equal(titleDensity(932,430,3),2);
  assert.equal(titleDensity(600,330,1),1);
  assert.equal(titleDensity(3840,2160,2),2);
});

test('portrait phones keep three full-width, readable visual choices and the language row in reach',async()=>{
  const {planView}=await import('@egret/engine/web/view');
  const {buildSettings}=await import('../web/jyx2/ui/native/screens.mjs');
  const {visualOptions}=await import('../web/jyx2/ui/native/preferences.mjs');
  for(const language of ['zh','en'])for(const [width,height] of [[320,568],[390,844]]){
    const words=createShellWords({language});
    const screen={x:0,y:0,width:width/.8,height:height/.8};
    const safe={...screen,y:44/.8,height:(height-78)/.8};
    const v=planView(buildSettings({words,visualOptions}),{orientation:'portrait',form:'phone',screen,safe});
    const part=name=>v.parts[v.names.get(name)];
    const body=part('settings-body').rect;
    let bottom=body.y;
    for(const name of ['visual-jyx2','visual-enhanced','visual-classic','sound','language-en']){
      const {rect:r,part:{size}}=part(name);
      assert.ok(r.y>=bottom&&r.height*.8>=44&&r.y+r.height<=body.y+body.height,name);
      if(name.startsWith('visual-'))assert.ok(size*.8>=16&&r.width>body.width*.9,name);
      bottom=r.y+r.height;
    }
    assert.ok(bottom<=part('apply').rect.y);
  }
});

test('short Safari landscape keeps audio and language controls above the fixed footer',async()=>{
  const {planView}=await import('@egret/engine/web/view');
  const {buildSettings}=await import('../web/jyx2/ui/native/screens.mjs');
  for(const language of ['zh','en']){
    const words=createShellWords({language});
    const area={x:79,y:0,width:1007.5,height:373.75};
    const v=planView(buildSettings({words}),{orientation:'landscape',form:'phone',screen:area,safe:area});
    const rect=name=>v.parts[v.names.get(name)].rect;
    const body=rect('settings-body');
    for(const name of ['language-zh','language-en','sound']){
      const r=rect(name);
      assert.ok(r.height*.8>=44);
      assert.ok(r.y+r.height<=body.y+body.height,JSON.stringify({r,body}));
    }
  }
});
