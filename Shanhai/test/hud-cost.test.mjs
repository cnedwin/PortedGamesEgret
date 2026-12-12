import test from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';

const {createEngine,Sprite}=await import('@egret/engine');
const {battleBand}=await import('../src/ui/hud.mjs');
const {ring}=await import('../src/ui/ornament.mjs');

test('native HUD bands retain the cooldown sweep and hollow centre at half the stroke cost',async t=>{
  const engine=await createEngine({host:{surface:{},now:()=>performance.now(),close(){},
    setTimeout(fn,ms){const timer=setTimeout(fn,ms);return ()=>clearTimeout(timer)}}});
  t.after(()=>engine.dispose());
  const g=engine.stage.addChild(new Sprite()).graphics;
  const capture=()=>engine.captureSharedFrame({width:200,height:200}).geometries[0];
  const tint=0xf8b257;
  for(const [r,width,steps] of [[71,3.2,16],[45,2.6,32],[48,4.4,100],[6,1.2,1]]){
    g.clear();ring(g,100,100,r,tint,1,width);
    const reference=capture();
    g.clear();battleBand(g,100,100,r,0,tint,1,width);
    assert.equal(capture(),undefined);
    for(let i=1;i<=steps;i++){
      g.clear();battleBand(g,100,100,r,i/steps,tint,1,width);
      const {positions:v,indices:k,triangleCount}=capture();
      let area=0;
      for(let j=0;j<k.length;j+=3){
        const a=k[j]*2,b=k[j+1]*2,c=k[j+2]*2;
        const cx=(v[a]+v[b]+v[c])/3-100,cy=(v[a+1]+v[b+1]+v[c+1])/3-100;
        assert.ok(Math.hypot(cx,cy)>=r-width/2-.251,'no fill in the centre');
        area+=Math.abs((v[a]-v[c])*(v[b+1]-v[c+1])-(v[b]-v[c])*(v[a+1]-v[c+1]))/2;
      }
      const sweep=area/(2*Math.PI*r*width*i/steps);
      assert.ok(sweep>.95&&sweep<=1.001,'matches the visible fraction of the ring');
      if(i===steps)assert.ok(triangleCount<=.56*reference.triangleCount);
    }
  }
});
