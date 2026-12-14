import {test} from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';

const {Sprite,Bitmap,createEngine,createTexture,createImageData2D,createAssetType,createAssetRef,isTexture}=
  await import('@egret/engine');
const {planView}=await import('@egret/engine/web/view');
const {createShellWords}=await import('../web/jyx2/ui/native/words.mjs');
const {titleBranding}=await import('../web/jyx2/ui/native/branding.mjs');
const {buildTitle}=await import('../web/jyx2/ui/native/screens.mjs');
const {createRpgFrontEnd}=await import('../web/jyx2/ui/native/front-end.mjs');
const {refitDecorations,preparePaintings,pressFinish}=await import('../web/jyx2/ui/native/theme.mjs');
const {buildBattleHud,battleWords}=await import('../web/jyx2/ui/native/battle-ui.mjs');

function planned(description,width,height,form='phone'){
  const area={x:7,y:12,width,height};
  const plan=planView(description,{screen:area,safe:area,orientation:width<height?'portrait':'landscape',form});
  return name=>plan.parts[plan.names.get(name)];
}

test('localized title and journey actions fit the native safe areas before the optional painting is ready',()=>{
  for(const language of ['zh','en'])for(const showPreparation of [true,false]){
    const words=createShellWords({language});
    const title=language==='zh'?'江湖俠客夢':'A Wuxia Dream';
    assert.equal(words.text('title.name'),title);
    const desc=buildTitle({words,branding:titleBranding,art:'test',showPreparation});
    assert.equal(desc.label,title);
    for(const [width,height,form] of [[400,710],[600,400],[710,400],[800,400],[1007,374],[456,900],[980,695,'tablet'],[620,825,'tablet']]){
      const part=planned(desc,width,height,form);
      assert.equal(part('title-name').part.text,title);
      const keys=showPreparation?['retry','data']:['new','continue','load'];
      const used=[];
      for(const name of [...keys,'settings','help']){
        const b=part(name).rect;
        assert.ok(b.width>=55&&b.height>=55,name);
        assert.ok(b.x>=7&&b.y>=12&&b.x+b.width<=width+7&&b.y+b.height<=height+12,name);
        for(const a of used)assert.ok(a.x+a.width<=b.x||a.y+a.height<=b.y||b.x+b.width<=a.x||b.y+b.height<=a.y,name);
        used.push(b);
      }
    }
  }
});

// Supply only the host's geometry and an independently constructed 3:1 texture.
// The stack, brush bitmap, focusable parts and graphics use public Egret objects.
test('a late Chinese brush cannot replace the English title and refits without fetching a second copy',async t=>{
  const host={surface:{width:540,height:960},close(){},
    setTimeout(callback,ms){const timer=setTimeout(callback,ms);return ()=>clearTimeout(timer)}};
  const engine=await createEngine({host});
  const scope=engine.createScope(),ui=new Sprite();
  const type=createAssetType('dream-ui-test',isTexture);
  engine.assets.register(type,{load:async()=>createTexture(createImageData2D({width:3,height:1,pixels:new Uint8Array(12)})),
    dispose(texture){texture.dispose()}});
  const lease=scope.use(await engine.assets.acquire(createAssetRef(type,'brush')));
  const brush=Promise.withResolvers();
  let loads=0,rect,width=480;
  const nodes=new Map();
  const game={scope,ui,invalidate(){},get screen(){return this.safe},get safe(){return {x:7,y:12,width,height:960}},
    browser:{loadTexture(url){
      if(url===titleBranding.script){loads++;return brush.promise}
      return Promise.reject(new Error('No optional surfaces in this fixture'));
    }},
    show(desc,options){
      rect=name=>planned(desc,width,960)(name).rect;
      const view={show(){},hide(){},activate(){},deactivate(){},focus(){},refresh(){},close(){ui.dispose()},
        variant:'portrait',rect,
        get(name){if(!nodes.has(name))nodes.set(name,ui.addChild(new Sprite()));return nodes.get(name)}};
      options.built(view);
      return view;
    }};
  const front=createRpgFrontEnd(game,{branding:titleBranding,words:createShellWords({language:'en'})});
  t.after(async()=>{await front.dispose();scope.dispose();await engine.dispose()});
  const opened=front.openTitle();
  await new Promise(resolve=>setImmediate(resolve));
  const title=front.getView('title'),fallback=title.get('title-name'),mark=title.get('title-script');
  assert.equal(loads,0);
  front.setLanguage('zh');
  assert.equal(loads,1);assert.equal(fallback.alpha,1);
  front.setLanguage('en');brush.resolve(lease);await brush.promise;
  const picture=mark.getChildAt(mark.numChildren-1);
  assert.ok(picture instanceof Bitmap);
  assert.equal(picture.visible,false);assert.equal(fallback.alpha,1);
  front.setLanguage('zh');
  assert.equal(picture.visible,true);assert.equal(fallback.alpha,0);
  const previous=picture.scaleX;
  width=380;refitDecorations(game);
  assert.ok(picture.scaleX<previous);
  assert.equal(picture.scaleX,picture.scaleY);
  assert.equal(picture.naturalWidth*picture.scaleX,rect('title-script').width);
  assert.equal(loads,1);
  await front.closeTitle();await opened;
});

test('press feedback follows the specific contact and retires on pan, cancel and scope cleanup',()=>{
  let deliver,cleanup,stopped=0;
  const game={scope:{use(owner){cleanup=()=>owner.dispose()}},ui:new Sprite(),invalidate(){},
    browser:{loadTexture:async()=>{throw Error('No surface')},pointer:{observe(callback){
      deliver=callback;return ()=>{stopped++};
    }}}};
  preparePaintings(game);preparePaintings(game);
  const node=game.ui.addChild(new Sprite());
  node.hitArea={x:0,y:0,width:88,height:52};
  let enabled=false;
  pressFinish(node,()=>enabled);
  const send=(kind,session,x=0)=>deliver({target:node,kind,contact:{session,globalX:x,globalY:0}});
  send('begin',1);assert.equal(node.numChildren,0);
  enabled=true;send('begin',2);send('begin',3);assert.equal(node.numChildren,2);
  assert.equal(node.getChildAt(0).touchEnabled,false);
  send('cancel',1);send('move',3,4);assert.equal(node.numChildren,2);
  send('move',3,30);send('end',3);assert.equal(node.numChildren,1);
  send('cancel',2);assert.equal(node.numChildren,0);
  send('begin',4);cleanup();assert.equal(node.numChildren,0);assert.equal(stopped,1);
  game.ui.dispose();
});

test('the vector battle compass retains its localized command names and rectangular hit targets',()=>{
  for(const language of ['en','zh']){
    const words=battleWords(language);
    for(const [width,height] of [[640,360],[320,568]]){
      const part=planned(buildBattleHud(words,{compact:true}),width,height);
      for(const [name,key] of [['KeyW','up'],['KeyA','left'],['KeyD','right'],['KeyS','down']]){
        const {part:arrow,rect}=part(name);
        assert.equal(arrow.role,'button');assert.equal(arrow.label,words[key]);
        assert.ok(rect.width>=56&&rect.height>=56);
      }
    }
  }
});

test('inventory wraps to the measured paper and does not strand Chinese punctuation after a resize',async t=>{
  const {createChoiceMenu}=await import('../web/jyx2/ui/native/choice-menu.mjs');
  let bind,width=150;
  const game={invalidate(){},show(_description,options){
    bind=options.bind;
    return {variant:'landscape',rect:()=>({width}),focus(){},show(){},hide(){},activate(){},deactivate(){},close(){}};
  }};
  const menu=createChoiceMenu(game);
  t.after(()=>menu.dispose());
  const description='甲乙丙丁戊己庚辛壬癸，山路入雲。';
  const result=menu.choose('行囊',[{title:'青玉佩',description,value:0}],undefined,1,{variant:'inventory',inspect:true});
  await new Promise(resolve=>setImmediate(resolve));
  const lines=()=>Array.from({length:8},(_,i)=>bind['item-focus-line-'+i]).filter(b=>b.visible()).map(b=>b.text());
  const narrow=lines();
  assert.equal(narrow.join(''),description);
  assert.ok(narrow.length>1&&!narrow.some(line=>/^[，。]/u.test(line)));
  width=300;assert.deepEqual(lines(),[description]);
  bind['use-focused'].tap();
  assert.equal(await result,0);
});
