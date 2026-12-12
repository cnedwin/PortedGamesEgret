// EDGE=1 QUERY='&source=1' QA_DIR=/tmp/shanhai-jade node test/refine.mjs
// A new browser context starts with one real save. Reload must read the
// checkpoint written by the game, so never reseed with an init script.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {launch,serve} from '../../tools/lib/browser.mjs';
import {createGame} from '../src/sim/game.mjs';
import {KEY,load,save} from '../src/saves.mjs';

const dir=process.env.QA_DIR||'test/result';
await mkdir(dir,{recursive:true});
const host=await serve();
const url=host.url+'Shanhai/?verify=1'+(process.env.QUERY||'');
const items=[0,1,2,3,4],seed=417;
const issues=[],checks=[];
let browser;

async function run(en,width,height){
  const locale=en?'en':'zh-CN',prefix='refine-'+locale+'-'+width+'x'+height;
  const slot={getItem(){return this.value??null},setItem(name,value){this.name=name;this.value=value}};
  assert.ok(save(slot,createGame(seed,{items,gold:400}),{en,muted:true}));
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,locale,
    storageState:{cookies:[],origins:[{origin:new URL(url).origin,localStorage:[{name:slot.name,value:slot.value}]}]}});
  page.on('pageerror',e=>issues.push(prefix+' '+e.message));
  page.on('console',m=>{if(m.type()==='error')issues.push(prefix+' '+m.text().slice(0,300))});
  page.on('response',r=>{if(r.status()>=400)issues.push(prefix+' '+r.url())});
  const read=()=>page.evaluate(()=>window.liubo.read());
  const panel=async(name,key)=>{
    await page.waitForFunction(([name,key])=>{
      const v=window.liubo?.read();
      return v?.ready&&v.panel===name&&!!v.buttons[key];
    },[name,key],{timeout:15000});
    return read();
  };
  // The overlay changes during input. Wait for the next HUD publication
  // before checking controls shared by both screens, such as "back".
  async function touch({x,y}){
    await page.touchscreen.tap(x*width,y*height);
    await page.waitForFunction(frame=>liubo.read().frames>frame,(await read()).frames);
  }
  async function tap(key){
    const b=(await read()).buttons[key];
    assert.ok(b&&b.x>0&&b.x<1&&b.y>0&&b.y<1,prefix+' missing or clipped '+key);
    await touch(b);
  }
  async function check(name,gold,level,equipped,snapshot=true){
    const {profile,player,warning,tick,panel,buttons}=await read();
    assert.equal(warning,false);
    assert.equal(profile.gold,gold,name);
    assert.deepEqual(profile.items,items);
    assert.deepEqual(profile.jade??[0,0,0],[level,0,0]);
    assert.equal(profile.equipped,equipped);
    assert.equal(player.maxHp,equipped===0?170+level*10:140);
    assert.equal(player.hp,140,'upgrading cannot grant a free heal');
    const raw=await page.evaluate(key=>localStorage.getItem(key),KEY);
    const stored=load({getItem:()=>raw});
    assert.equal(stored.state?.seed,seed,'checkpoint must stay resumable');
    assert.deepEqual(stored.state.profile,profile);
    assert.equal(stored.state.player.maxHp,player.maxHp);
    const dialog=await page.locator('[aria-modal=true]').getAttribute('aria-label',{timeout:3000});
    if(panel==='refine'){
      const price=level===1?260:120;
      assert.ok(dialog.includes((en?'Cost ':'所需 ')+price),dialog);
      assert.ok(dialog.includes((en?'Owned ':'持有 ')+gold),dialog);
      if(gold<price)assert.match(dialog,en?/Not enough gold/:/金币不足/);
    }
    checks.push({prefix,name,panel,tick,profile,maxHp:player.maxHp,buttons:Object.keys(buttons),dialog});
    if(snapshot){
      await page.waitForFunction(frame=>liubo.read().frames>frame,(await read()).frames);
      await page.screenshot({path:join(dir,prefix+'-'+name+'.png')});
    }
    return buttons;
  }
  async function resume(){
    const title=await panel(null,'begin');
    assert.ok(title.title&&title.buttons.abandon,'expected a resumable run');
    assert.equal(await page.locator('html').getAttribute('lang'),locale);
    await tap('begin');
    await panel(null,'bag');
    await tap('bag');
    await panel('bag','polish0');
  }
  try{
    assert.equal((await page.goto(url)).status(),200);
    await resume();
    const bag=await check('bag',400,0,-1);
    for(const id of items)assert.ok(bag['equip'+id]);
    assert.deepEqual(Object.keys(bag).filter(k=>k.startsWith('polish')).sort(),['polish0','polish1','polish2']);
    await tap('polish0');
    await panel('refine','commit0-0');
    await check('offer',400,0,-1);
    await tap('back');
    await panel('bag','polish0');
    await check('cancel',400,0,-1,false);
    await tap('polish0');
    await panel('refine','commit0-0');
    await tap('commit0-0');
    await panel('bag','equip0');
    await check('purchased',280,1,-1,false);
    await tap('equip0');
    await page.waitForFunction(()=>liubo.read().profile.equipped===0);
    await check('equipped',280,1,0,false);
    await page.reload();
    await resume();
    await check('restored',280,1,0);
    await tap('polish0');
    await panel('refine','commit0-1');
    const quote=await check('second',280,1,0);
    await tap('commit0-1');
    await panel('bag','polish1');
    const capped=await check('max',20,2,0);
    assert.ok(!capped.polish0,'fully refined jade must have no further offer');
    await tap('polish1');
    await panel('refine','back');
    const blocked=await check('insufficient',20,2,0);
    assert.ok(!Object.keys(blocked).some(id=>id.startsWith('commit')));
    // A touch at the previous confirmation position must not reuse its quote.
    await touch(quote['commit0-1']);
    await check('blocked',20,2,0,false);
    console.log(prefix,'passed');
  }catch(error){
    await page.screenshot({path:join(dir,prefix+'-error.png')}).catch(()=>{});
    throw error;
  }finally{await page.close()}
}

try{
  browser=process.env.EDGE?await chromium.launch({channel:'msedge',args:['--use-angle=metal']}):await launch();
  for(const [width,height] of [[932,320],[320,568]]){
    for(const en of [false,true])await run(en,width,height);
  }
  assert.deepEqual(issues,[]);
}finally{
  await browser?.close();
  await host.close();
  await writeFile(join(dir,'refine.json'),JSON.stringify({issues,checks},null,2));
}
