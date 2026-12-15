// Exercise the actual bundled WebGL2 game. The down/move/up come from Chromium's
// touch source. A delayed move is intentionally replayed within its live session.
import assert from 'node:assert/strict';
import { launch, serve } from '../../tools/lib/browser.mjs';
const server=await serve(), browser=await launch();
const errors=[];
try {
 const page=await browser.newPage({viewport:{width:430,height:775},hasTouch:true});
 page.on('pageerror',err=>errors.push(err.message));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.goto(server.url+'FiveRegiments/?lang=zh');
 await page.waitForFunction(()=>window.egretGame?.screens?.current==='title'&&egretGame.screens.view?.visibleRect('practice'));
 const start=await page.evaluate(()=>{
   const g=egretGame,ui=g.uiGame,c=ui.canvas.getBoundingClientRect(),s=ui.screen,r=g.screens.view.visibleRect('practice');
   return [c.x+(r.x+r.width/2-s.x)*c.width/s.width,c.y+(r.y+r.height/2-s.y)*c.height/s.height];
 });
 await page.touchscreen.tap(...start);
 await page.waitForFunction(()=>egretGame.mode==='fight');
 const cdp=await page.context().newCDPSession(page);
 const positions=await page.evaluate(()=>{
   const ui=egretGame.uiGame,c=ui.canvas.getBoundingClientRect(),s=ui.screen;
   const pos=id=>{
    const n=egretGame.touch.targets[id],b=n.hitArea,p=n.localToGlobal(b.width/2,b.height/2);
    return {x:c.x+(p.x-s.x)*c.width/s.width,y:c.y+(p.y-s.y)*c.height/s.height};
   };
   const log=globalThis.observed={events:[],late:[]};
   ui.browser.pointer.observe(n=>log.events.push([n.kind,n.contact.session.pointerId,n.contact.timestamp,n.contact.globalX]));
   let old;
   window.addEventListener('pointerdown',e=>{
    if(!old)old=new PointerEvent('pointermove',{bubbles:true,pointerId:e.pointerId,pointerType:e.pointerType,
     clientX:e.clientX,clientY:e.clientY,buttons:e.buttons,pressure:e.pressure});
   });
   window.addEventListener('pointermove',e=>{
    if(e.isTrusted&&old&&log.late.length===0&&e.pointerId===old.pointerId&&e.timeStamp>old.timeStamp){
     log.late=[old.timeStamp,e.timeStamp];e.target.dispatchEvent(old);
    }
   });
   return [pos('stick'),pos('attack')];
 });
 const a={...positions[0],id:1},b={...positions[1],id:2};
 const fire=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
 await fire('touchStart',a);
 await fire('touchStart',a,b);
 await page.waitForTimeout(55);
 a.x+=12;a.y-=42;
 await fire('touchMove',a,b);
 await page.waitForFunction(()=>observed.late.length>0);
 assert.equal(await page.evaluate(()=>egretGame.status.error),null);
 b.x-=28;b.y-=22;
 await fire('touchMove',a,b);
 await fire('touchEnd',b);
 await fire('touchEnd',a);
 await page.touchscreen.tap(positions[1].x,positions[1].y);
 const report=await page.evaluate(()=>({...observed,state:egretGame.uiGame.browser.pointer.state,
  active:egretGame.uiGame.browser.pointer.contacts.length,error:egretGame.status.error,mode:egretGame.mode}));
 assert.equal(report.error,null);assert.equal(report.mode,'fight');assert.equal(report.state,'active');
 assert.equal(report.active,0);
 for(const kind of ['begin','end'])assert.equal(report.events.filter(e=>e[0]===kind).length,3);
 assert.equal(report.events.filter(e=>e[0]==='cancel').length,0);
 assert.ok(report.events.every((v,i,a)=>!i||v[2]>=a[i-1][2]));
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify(report));
}finally{await browser.close();await server.close();}
