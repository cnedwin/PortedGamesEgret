import test from 'node:test';
import assert from 'node:assert/strict';
import {padPosition,readStick} from '../src/sim/pad.mjs';
test('thumb centre includes iPhone safe margins and forward motion stays on axis',()=>{
 const pad=padPosition({width:1864,height:640,safe:{x:118,y:0,width:1628,height:640}},{left:0,top:0,width:932,height:320});
 assert.ok(Math.abs(pad.x-172.96)<.01);
 assert.deepEqual(readStick(pad,pad.x,pad.y),{side:0,forward:0});
 assert.deepEqual(readStick(pad,pad.x+3,pad.y-37),{side:0,forward:1});
 assert.deepEqual(readStick(pad,pad.x-32,pad.y+32),{side:-1,forward:-1});
});
test('portrait pad uses the smaller artwork and honours offsets',()=>{
 const pad=padPosition({width:450,height:812,safe:{x:0,y:4,width:450,height:800}},{left:3,top:12,width:337.5,height:609});
 assert.ok(Math.abs(pad.x-50.25)<1e-8);
 assert.equal(pad.y,519);
 assert.ok(readStick(pad,pad.x+11,pad.y).side>0);
 assert.equal(readStick(pad,pad.x,pad.y-34).forward,1);
});
test('a shifted overlay after rotation uses its displayed bounds exactly once',()=>{
 const screen={left:0,top:0,width:1628,height:640,scale:.5,safe:{x:0,y:0,width:1628,height:600}};
 const box={left:59,top:0,width:814,height:320};
 const pad=padPosition(screen,box);
 assert.ok(Math.abs(pad.x-172.96)<.01);
 assert.equal(pad.y,252);
});
