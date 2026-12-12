import test from 'node:test';
import assert from 'node:assert/strict';
import {controls} from '../src/controls.mjs';

function fixture(){
 let dispatch,zoom=1;
 const zero=()=>({x:0,y:0});
 const game={scope:{use(){}},browser:{pointer:{observe(fn){dispatch=fn;return ()=>{}}}},
   keys:{axis:zero,look:zero,pressed:()=>false,down:()=>false},pointer:{}};
 const ui={w:1000,h:600,point:(x,y)=>({x,y}),pick:(x,y)=>x>850?'attack':x>720&&y>485?'dodge':undefined};
 const input=controls(game,ui,()=>{},f=>{zoom*=f},()=>true);
 const hand=id=>{
   const session={id,pointerType:'touch'};
   return (kind,x,y)=>dispatch({kind,contact:{session,globalX:x,globalY:y}});
 };
 return {input,hand,get zoom(){return zoom}};
}
test('isolated negative contacts hold movement and attack independently and clear on cancellation',()=>{
 const {input,hand}=fixture();
 const walk=hand(-2019653878),fight=hand(-2019653877);
 walk('begin',120,490);walk('move',120,418);fight('begin',915,483);
 let i=input.read();assert.ok(i.z<-.99&&i.attack);
 fight('cancel',915,483);i=input.read();assert.ok(i.z<-.99&&!i.attack);
 input.reset();walk('move',120,499);
 assert.equal(input.read().z,0);
});
test('pinch owns both empty contacts until released, a later right drag can zoom independently',()=>{
 const f=fixture(),a=f.hand(-22),b=f.hand(-21);
 a('begin',460,280);b('begin',560,280);b('move',610,280);assert.equal(f.zoom,1.5);
 b('end',610,280);a('move',440,340);a('end',440,340);assert.equal(f.zoom,1.5);
 b('begin',600,330);b('move',600,290);b('end',600,290);assert.ok(f.zoom>1.5);
 assert.deepEqual(f.input.touches(),[]);
});
test('dodge is immediate and a quick directional flick survives lift independently of the stick',()=>{
 const {input,hand}=fixture();
 const left=hand(-10),right=hand(-11);
 left('begin',100,500);left('move',165,500);
 right('begin',750,520);
 const start=input.read();
 assert.ok(start.dodge&&start.x===1);
 right('move',750,474);right('end',750,474);
 const turn=input.read();
 assert.equal(turn.dodgeZ,-1);
 assert.equal(turn.x,1);
 assert.ok(!turn.dodge);
 assert.equal(input.read().dodgeZ,undefined);
 right('begin',750,520);right('move',715,520);right('end',715,520);
 const flick=input.read();
 assert.equal(flick.dodgeX,-1);
 assert.equal(flick.dodge,true);
 assert.equal(flick.x,1);
});
test('dragging strike aims the attack, and returning to center restores automatic targeting',()=>{
 const {input,hand}=fixture();
 const attack=hand(-446);
 attack('begin',915,483);
 assert.equal(input.read().aimX,undefined);
 attack('move',905,430);
 const aimed=input.read();
 assert.ok(aimed.attack&&aimed.aimZ<-.95);
 attack('move',914,480);
 assert.equal(input.read().aimX,undefined);
 attack('end',914,480);
 assert.equal(input.read().attack,false);
});
test('an idle contact away from the stick joins a pinch instead of moving the hero',()=>{
 const f=fixture(),a=f.hand(-22),b=f.hand(-21);
 a('begin',370,300);b('begin',630,300);
 a('move',330,300);b('move',670,300);
 assert.ok(f.zoom>1.25);
 assert.equal(f.input.read().x,0);
});
