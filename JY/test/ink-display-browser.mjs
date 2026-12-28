// In a disposable origin enter creation through the real local pack, exercise
// the optional native effects, then cancel. No storage or save fixtures.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {serve,launch,identifyGpu} from '../../tools/lib/browser.mjs';
const out=process.argv[2];
assert(out,'Choose an evidence folder');
await mkdir(out,{recursive:true});
let browser,context,server,page;
const visual=process.argv[3]??'jyx2';
assert(['jyx2','classic','enhanced'].includes(visual));
const result={visual,errors:[],visits:[]};
try{
  server=await serve();
  browser=await launch({nativeGpu:true});
  result.renderer=await identifyGpu(browser);
  result.version=browser.version();
  context=await browser.newContext({hasTouch:true,reducedMotion:'reduce',viewport:{width:1000,height:540}});
  // Simulate a browser that exposes no WebGPU. The real Play fallback
  // must select WebGL2 and report it on the live host.
  if(process.argv.includes('--webgl2')){
    result.webgpuHidden=true;
    await context.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}));
  }
  page=await context.newPage();
  page.on('pageerror',error=>result.errors.push(error.message));
  page.on('console',msg=>{if(msg.type()==='warning'||msg.type()==='error')console.log(msg.text())});
  await page.goto(server.url+'JY/?qa=1&lang=zh&seed=7&visual='+visual,{waitUntil:'domcontentloaded'});
  await page.waitForURL(url=>url.pathname.endsWith('/play/'));
  const ready=id=>page.waitForFunction(id=>globalThis.__jyNativeQa?.front?.stack?.snapshot()?.active==='front-'+id,id,{timeout:12000});
  await ready('title');
  result.backend=await page.evaluate(async()=>{
    const {game,front,semantics}=globalThis.__jyNativeQa;
    const D=await import('@egret/engine/display');
    const {createUiTester}=await import('@egret/engine/ui/testing');
    const t=createUiTester({semantics,screens:front.stack});
    const counters=()=>({paper:front.birthPaperStatus(),textures:D.getDisplayTextureStats(game.engine),lifecycle:D.getDisplayLifecycleStats(),
      pixels:D.getPixelHitStats(game.browser.stage),scope:game.scope.size});
    const watch=()=>{
      const holder=front.getView('birth').get('face');
      const face=D.getDrawOrder(holder).find(n=>n.numChildren>=2);
      const layers=D.getDrawOrder(face);
      const photo=layers.at(-1);
      const at=f=>{
        const p=photo.localToGlobal(photo.naturalWidth*f,photo.naturalHeight*f);
        const r=game.canvas.getBoundingClientRect(),frame=game.browser.frame;
        return [r.left+p.x*r.width/frame.width,r.top+p.y*r.height/frame.height];
      };
      const events=[];
      D.observeDisplay(face,{removedFromStage:()=>events.push('removed'),disposed:()=>events.push('disposed')});
      globalThis.retired=()=>({events,disposed:face.isDisposed});
      return {layers:layers.map(n=>D.getZIndex(n)),status:D.getDrawOrderStatus(face),
        corner:at(.04),center:at(.5),...counters()};
    };
    globalThis.reportInk={watch,counters,press:name=>t.press(name)};
    return game.browser.backend;
  });
  const press=name=>page.evaluate(name=>globalThis.reportInk.press(name),name);
  const counters=()=>page.evaluate(()=>globalThis.reportInk.counters());
  const photo=name=>page.screenshot({path:join(out,name+'.png')});
  await page.waitForTimeout(300);
  await photo('title');
  result.before=await counters();
  for(let i=0;i<3;i++){
    await press('開始新旅程');
    await ready('birth');
    await page.waitForTimeout(300);
    const live=await page.evaluate(()=>globalThis.reportInk.watch());
    const visit={live};result.visits.push(visit);
    if(i===0){
      await photo('hero');
      await page.touchscreen.tap(...live.corner);
      await page.waitForTimeout(100);
      visit.transparent=await page.getByRole('textbox').count();
      await page.touchscreen.tap(...live.center);
      await page.waitForTimeout(160);
      visit.opaque=await page.getByRole('textbox').count();
      if(visit.opaque)await page.keyboard.press('Escape');
    }
    for(let j=0;j<4;j++){
      await press(j%2?'還原':'重擲天賦');await page.waitForTimeout(85);
    }
    visit.rerolled=await counters();
    await press('返回');await ready('title');await page.waitForTimeout(125);
    visit.retired=await page.evaluate(()=>globalThis.retired());
    visit.closed=await counters();
  }
  if(process.argv.includes('--webgl2'))assert.equal(result.backend,'webgl2');
  console.log(result.version,result.renderer,result.backend,visual);
  console.table(result.visits.map(({rerolled,closed})=>({hits:rerolled.paper.hits,rebuilds:rerolled.paper.rebuilds,
    residentBytes:rerolled.textures.residentBytes,afterClose:closed.textures.residentBytes,bindings:closed.pixels.active})));
  assert.deepEqual(result.errors,[]);
  for(const visit of result.visits){
    assert.deepEqual(visit.live.layers,[-1,1]);
    assert(visit.live.status.enabled&&visit.live.status.sorts>0);
    assert.equal(visit.live.pixels.active,1);
    assert.equal(visit.rerolled.textures.updates,visit.live.textures.updates);
    assert.deepEqual(visit.retired,{disposed:true,events:['removed','disposed']});
    assert.equal(visit.closed.lifecycle.pending,0);
    assert.equal(visit.closed.lifecycle.errors,0);
    assert.equal(visit.closed.pixels.active,0);
    assert.equal(visit.closed.textures.residentBytes,0);
  }
  const first=result.visits[0];
  assert.equal(first.transparent,0);
  assert.equal(first.opaque,1);
  assert(first.live.textures.updates>result.before.textures.updates);
  assert(result.visits.at(-1).rerolled.textures.cacheHits>result.before.textures.cacheHits);
  assert.equal(result.visits.at(-1).closed.scope,result.visits[1].closed.scope);
}finally{
  try{await context?.close()}
  finally{
    try{await browser?.close()}
    finally{await server?.close()}
  }
  result.cleanup={browserDisconnected:!browser?.isConnected(),serverClosed:true};
  await writeFile(join(out,'evidence.json'),JSON.stringify(result,null,2));
}
