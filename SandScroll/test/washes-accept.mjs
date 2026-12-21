// Same-sized wall-to-wall runs, with only the first pigment swapped.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {launch,openPage,serve,until} from '../../tools/lib/browser.mjs';
const server=await serve(),browser=await launch(),out=process.env.OUT;
try{
  if(out)await mkdir(out,{recursive:true});
  const colours=[];
  for(const [first,second,lang] of [[1,2,'zh'],[5,2,'en']]){
    const page=await openPage(browser,server.url+'SandScroll/?seed=8&lang='+lang,{width:960,height:540});
    const snap=async name=>{
      if(out)await page.screenshot({path:out+'/'+first+'-'+name+'.png'});
      console.log(first,name);
    };
    const strip=async(id,rows)=>{
      const before=await page.evaluate(({id,rows})=>{
        const g=window.egretGame.app.round;
        g.color.fill(id,g.color.length-200*rows);
        g.grains+=200*rows;
        g.unsettled=true;g.dirtyTop=300-rows;g.dirtyBottom=299;
        return g.cleared;
      },{id,rows});
      await page.waitForFunction(n=>window.egretGame.app.round.cleared===n,before+rows*200);
      assert.equal(await page.evaluate(()=>window.egretGame.app.round.washes.first),first);
    };
    await until(page,()=>window.egretGame?.ready);
    await page.evaluate(()=>window.egretGame.app.go('play',{level:0}));
    await until(page,()=>window.egretGame.ready&&window.egretGame.screen==='play');
    await strip(first,20);await page.waitForTimeout(340);await snap('flight');
    await page.waitForFunction(id=>window.egretGame.current.detail===id,first);
    await page.waitForTimeout(990);await snap('wash');
    await strip(second,20);await page.waitForFunction(id=>window.egretGame.current.detail===id,second);
    await page.waitForTimeout(990);await snap('pines');
    await page.mouse.move(808,120);await page.mouse.down();await page.mouse.move(468,180,{steps:8});
    await page.waitForTimeout(120);await snap('fold');
    assert.equal(await page.evaluate(()=>window.egretGame.current.detail),0);
    await page.mouse.move(808,120);await page.mouse.up();
    await strip(first,200);
    await until(page,()=>window.egretGame.ready&&window.egretGame.screen==='end');
    await page.waitForTimeout(500);await snap('done');
    const pixels=()=>page.evaluate(()=>{
      const c=document.querySelector('#back'),g=c.getContext('2d');
      const data=g.getImageData(c.width*.31,c.height*.26,Math.floor(c.width*.34),Math.floor(c.height*.15)).data;
      return [0,1,2].map(k=>data.filter((_,i)=>i%4===k).reduce((a,b)=>a+b,0)*4/data.length);
    });
    colours.push(await pixels());
    await page.mouse.click(747,176);await page.waitForTimeout(280);
    await snap('seal');
    assert.equal(await page.evaluate(()=>window.egretGame.app.round.cleared),48000);
    assert.deepEqual(page.problems,[]);
    await page.close();
  }
  console.log(colours);
  assert.ok(colours[0][2]>colours[1][2]+10&&colours[0][0]<colours[1][0]-10);
}finally{await browser.close();await server.close();}
