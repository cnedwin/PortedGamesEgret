import test from 'node:test';
import assert from 'node:assert/strict';
import {controls} from '../src/controls.mjs';

function fixture(){
 let dispatch,zoom=1,playing=true;
 const released=[];
 const zero=()=>({x:0,y:0});
 const game={scope:{use(){}},browser:{pointer:{observe(fn){dispatch=fn;return ()=>{}},cancel(session,reason){
     released.push([session.id,reason]);
     dispatch({kind:'cancel',contact:{session,globalX:0,globalY:0}});
   }}},
   keys:{axis:zero,look:zero,pressed:()=>false,down:()=>false},pointer:{}};
 const ui={w:1000,h:600,point:(x,y)=>({x,y}),pick:(x,y)=>x>850?'attack':x>720&&y>485?'dodge':x>720?'skill':undefined};
 const input=controls(game,ui,()=>{},f=>{zoom*=f},()=>playing);
 const hand=id=>{
   const session={id,pointerType:'touch'};
   return (kind,x,y)=>dispatch({kind,contact:{session,globalX:x,globalY:y}});
 };
 return {input,hand,released,setPlaying(value){playing=value},get zoom(){return zoom}};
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

test('a deliberate second drag can reclaim the stick without interrupting the attacking hand',()=>{
 const {input,hand,released}=fixture();
 const old=hand(-1003),next=hand(-1002),right=hand(-1001);
 old('begin',110,472);old('move',172,472);right('begin',910,480);
 next('begin',115,504);next('move',108,504);
 assert.equal(input.read().x,1,'a brief brush must not steal a live stick');
 next('move',51,504);
 const i=input.read();
 assert.equal(i.x,-1);
 assert.ok(i.attack);
 assert.deepEqual(released,[[-1003,'owner']]);
 old('move',172,400);old('end',172,400);
 assert.equal(input.read().x,-1);
 next('end',51,504);assert.equal(input.read().x,0);
 right('end',910,480);assert.deepEqual(input.touches(),[]);
});
test('an overlapping thumb can finish a handoff after the old owner ends or cancels',()=>{
 for(const kind of ['end','cancel']){
   const {input,hand}=fixture(),a=hand(-31),b=hand(-30);
   a('begin',120,490);b('begin',96,510);a(kind,120,490);
   b('move',189,510);hand(7)('begin',797,345);
   const i=input.read();assert.equal(i.x,1);assert.ok(i.skill);
 }
});
test('a surviving left touch resumes from neutral after a pinch, in either contact order',()=>{
 for(const first of [true,false])for(const kind of ['end','cancel']){
   const f=fixture(),a=f.hand(-22),b=f.hand(-21);
   if(!first)b('begin',630,300);
   a('begin',370,300);
   if(first)b('begin',630,300);
   a('move',304,300);b('move',712,300);
   assert.ok(f.zoom>1.4);
   b(kind,712,300);assert.equal(f.input.read().x,0,'no lurch after zoom');
   a('move',243,300);assert.equal(f.input.read().x,-1);
   a('end',243,300);assert.deepEqual(f.input.touches(),[]);
 }
});
test('a stream wait keeps only a live stick, never a buffered attack or a released thumb',()=>{
 const f=fixture(),a=f.hand(-51),b=f.hand(-50);
 a('begin',130,480);a('move',130,410);b('begin',930,433);
 f.setPlaying(false);f.input.stream(true);
 a('move',195,466);f.input.stream(false);f.setPlaying(true);
 const i=f.input.read();
 assert.equal(i.x,1);assert.ok(!i.attack&&!i.attackPressed);
 f.setPlaying(false);f.input.stream(true);a('cancel',195,480);f.input.stream(false);
 assert.equal(f.input.read().x,0);
 f.input.stream(true);a('begin',110,470);a('move',110,410);f.input.stream(false);
 f.setPlaying(true);assert.equal(f.input.read().z,-1);
 f.input.reset();a('move',110,310);assert.equal(f.input.read().z,0);
});

test('cancelled skill never fires on the first tick back and leaves a held stick intact',()=>{
 const {input,hand}=fixture();
 const walk=hand(-4),cast=hand(-3);
 walk('begin',80,500);walk('move',140,500);
 cast('begin',750,400);cast('cancel',750,400);
 const after=input.read();
 assert.equal(after.x,1);
 assert.ok(!after.skill);
 cast('begin',750,400);cast('end',750,400);
 assert.equal(input.read().skill,true);
 assert.ok(!input.read().skill);
});
