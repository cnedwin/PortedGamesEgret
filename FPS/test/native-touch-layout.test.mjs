import assert from 'node:assert/strict';import{test}from'node:test';import{register}from'node:module';register('../tools/egret-resolve.mjs',import.meta.url);
const {layoutTouchControls}=await import('../src/ui/touch.mjs');
test('native touch geometry is safe, ≥44 CSS px and nonoverlapping on phone and tablet profiles',()=>{for(const [w,h,scale,left,right,top,bottom] of [[873,325,.602,0,0,0,0],[852,393,.72,59,59,0,21],[393,852,.93,0,0,59,34],[375,667,.85,0,0,0,0],[1024,768,1,0,0,0,0],[768,1024,1.3,0,0,24,16]]){const safe={x:-left/scale,y:-top/scale,width:(w-left-right)/scale,height:(h-top-bottom)/scale};const boxes=layoutTouchControls(safe,scale);assert.equal(Object.keys(boxes).length,11);const entries=Object.entries(boxes);for(const[name,a]of entries){assert(a.w*scale>=44&&a.h*scale>=44,name);assert(a.x>=safe.x&&a.y>=safe.y&&a.x+a.w<=safe.x+safe.width+1e-8&&a.y+a.h<=safe.y+safe.height+1e-8,name);for(const[other,b]of entries){if(name===other)continue;assert(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y,name+' '+other)}}}});
test('fire has a distinct target, reload sits by the magazine and low cover enables jump',async()=>{
 const {canVault}=await import('../src/ui/touch.mjs');
 const boxes=layoutTouchControls({x:0,y:0,width:873,height:325},1);
 assert.equal(boxes.fire.w,68);
 assert.ok(boxes.reload.y<boxes.fire.y);
 assert.ok(canVault({x:3,z:24}));
 assert.ok(!canVault({x:3,z:24,crouching:true}));
 assert.ok(!canVault({x:33,z:-18}));
});
