// Independent classroom fixture. The action budget and all course answers
// still run through the live engine, timetable and semantic hit regions.
import assert from 'node:assert/strict';
import { launch, openPage, serve } from '../../tools/lib/browser.mjs';
import { resolve } from 'node:path';
import { COURSES, reels, constellations, filters, flavours } from '../src/data/electives.mjs';
import { courseIds, cuts, recipes, rules } from '../src/electives.mjs';

const root = await serve();
const browser = await launch().catch(async e => { await root.close(); throw e; });
const out = process.env.LOVE_QA_SHOTS;
try {
  for (const [lang,width,height] of [['zh',390,844],['en',1280,720],['en',844,390],['en',390,655]]) {
    if(process.env.LOVE_VIEW && !process.env.LOVE_VIEW.split(',').includes(width+'x'+height))continue;
    const touch=width!==1280;
    const page=await openPage(browser,root.url+'LoveElective/?lang='+lang,{width,height,touch});
    const L=pair=>pair[lang==='zh'?0:1];
    await page.waitForFunction(()=>window.loveElective?.stage&&window.loveElective.ui?.panels?.length);
    const open=async(id,slot)=>{
      await page.evaluate(async ({id,slot})=>{
        const game=window.loveElective;
        for(const p of game.ui.panels)p.node.visible=false;
        for(let i=0;i<game.ui.layer.numChildren;i++) game.ui.layer.getChildAt(i).visible=false;
        const { newGame, sleep }=await import('./src/sim.mjs');
        const { enroll }=await import('./src/electives.mjs');
        if (id!=='resume') {
          game.state=newGame();
          if(id)enroll(game.state,[id,id==='qingge'?'linxia':'qingge']);
        } else if (slot!=null) sleep(game.state);
        if(slot!=null)game.state.slot=slot;
        const {openElectives}=await import('./src/screens/electives.mjs');
        window.inClass=true;
        void openElectives(game).finally(()=>{window.inClass=false;});
        await game.fadeIn(.1);
      },{id,slot});
    };
    const wait=async label=>{
      try {await page.waitForFunction(n=>!!window.loveElective.ui.point(n),label,{timeout:5000});}
      catch(e){
        console.error(page.problems,await page.evaluate(()=>window.loveElective.ui.panels.at(-1)?.words?.map(w=>w.text)));
        throw new Error('Missing '+label,{cause:e});
      }
    };
    const tap=async label=>{
      await wait(label);
      const {x,y}=await page.evaluate(n=>window.loveElective.ui.point(n),label);
      if(touch)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y);
      await page.waitForTimeout(112);
    };
    const snap=async tag=>{
      await page.waitForTimeout(245);
      const dimensions=await page.evaluate(()=>{
        const game=window.loveElective, p=game.ui.panels.at(-1);
        return {words:p.words.filter(w=>w.x<0||w.y<0||w.x+w.w>p.w||w.y+w.h>p.h),
          tiny:p.controlBoxes.filter(b=>b.width<50||b.height<50),stage:game.stage.layout};
      });
      if(out)await page.screenshot({path:resolve(out,'elective-'+width+'-'+height+'-'+tag+'.png')});
      assert.deepEqual(dimensions.words,[],tag+' overflows');
      assert.deepEqual(dimensions.tiny,[],tag+' targets too small');
    };
    await open(null,0);
    await wait(L(COURSES.qingge.name));
    await snap('signup');
    await tap(L(COURSES.qingge.name));
    await tap(L(COURSES.linxia.name));
    await tap(L(['確認這兩門','Confirm both']));
    const now=id=>L(COURSES[id].name)+' · '+L(['正課 · 好感再 +1','In session · +1 bond']);
    await wait(now('qingge'));
    await snap('schedule');
    const run=async (id,i)=>{
      const lesson=COURSES[id].lessons[i];
      await tap(now(id));
      await wait(L(['重試','Reset']));
      if(!i)await snap(id);
      if(id==='qingge')for(const k of cuts[i])await tap(L(reels[i][k]));
      if(id==='linxia')for(let j=0;j<3;j++)await tap(L(['交棒','Pass']));
      if(id==='wanqing')await tap(L(['換鏡頭','Zoom']));
      if(id==='xinglan')for(const key of ['A','A','B','B'])await tap(L(['琴鍵 ','Play '])+key);
      if(id==='zhiwei')for(let j=0;j<3;j++)if(rules[i]&(4>>j))await tap(L(filters[j]));
      if(id==='tangmi')for(const [j,n] of recipes[i].entries())for(let z=0;z<n;z++)await tap(L(flavours[j]));
      if(id==='bailu')await tap(L(constellations[i]));
      await tap(id==='wanqing'?L(['拍下照片','Take photo']):L(['交作業','Hand in']));
      if(id==='qingge'&&!i)await snap('dialogue');
      await tap(L(lesson.answers[i%2]));
      if(id==='qingge'&&!i)await snap('result');
      await tap(L(['下課','Leave class']));
      await page.waitForFunction(()=>!window.inClass,null,{timeout:3500});
      const log=await page.evaluate(()=>window.loveElective.state.electives[0].log);
      assert.equal(log.length,i+1);
      assert.equal(log[i].answer,i%2);
      assert.equal(log[i].slot,COURSES[id].slot);
    };
    await run('qingge',0);
    for(const i of [1,2]){
      await open('resume',0);
      await run('qingge',i);
    }
    await open('resume');
    await tap(L(COURSES.qingge.name)+' · '+L(['翻閱共同作品','View our project']));
    await tap('DAY 3');
    await snap('portfolio');
    await tap(L(['回到課表','Timetable']));
    await tap(L(['返回','Back']));
    await page.waitForFunction(()=>!window.inClass,null,{timeout:3500});
    for(const id of courseIds.slice(1)){
      await open(id,COURSES[id].slot);
      await run(id,0);
    }
    assert.deepEqual(page.problems,[]);
    console.log(lang,width,height,'seven courses, pairing and portfolio OK');
    await page.context().close();
  }
}finally{
  await browser.close();
  await root.close();
}
