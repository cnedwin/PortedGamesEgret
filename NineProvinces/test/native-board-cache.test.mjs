import {test} from 'node:test';
import assert from 'node:assert/strict';
await import('../vendor/node-register.mjs');
const {bakeBoardTexture}=await import('../src/ui/native-board-art.mjs');

test('native board bake queues previews, never draws an already canceled queue entry, and retires drawing scopes',async()=>{
  const calls=[],resolvers=[],leases=[],scopes=[];
  const game={
    engine:{createScope(){const scope={used:[],closed:false,use(obj){this.used.push(obj);return obj;},async dispose(){this.closed=true;}};scopes.push(scope);return scope;}},
    browser:{textureFromStaticGraphics(root,options){
      assert.equal(root.parent,undefined);
      assert.ok(root.numChildren>0);
      calls.push({root,options});
      return new Promise(resolve=>resolvers.push(()=>{const lease={id:leases.length,release(){}};leases.push(lease);resolve(lease);}));
    }}
  };
  const tiles=Array(308).fill('forest'),first=bakeBoardTexture(game,tiles);
  const canceled=new AbortController(),middle=bakeBoardTexture(game,tiles,{signal:canceled.signal,thumbnail:true,density:.5});
  const last=bakeBoardTexture(game,tiles,{thumbnail:true,density:.5});
  canceled.abort();
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(calls.length,1);assert.equal(calls[0].options.density,1.5);
  assert.equal(scopes.length,1);
  resolvers[0]();
  assert.equal(await first,leases[0]);
  assert.equal(await middle,null);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(calls.length,2);assert.equal(calls[1].options.density,.5);
  assert.equal(scopes.length,2);assert(scopes[0].closed);assert(!scopes[1].closed);
  resolvers[1]();
  assert.equal(await last,leases[1]);assert(scopes.every(s=>s.closed));
});

test('canceling the active board bake settles its caller and admits the next visible board',async()=>{
  let calls=0,disposed=0;
  const game={engine:{createScope(){return {use:x=>x,async dispose(){disposed++;}}}},
    browser:{textureFromStaticGraphics(_root,{signal}){
      if(++calls===1)return new Promise((_resolve,reject)=>signal.addEventListener('abort',()=>reject(Error('canceled')),{once:true}));
      return Promise.resolve({id:'new'});
    }}};
  const controller=new AbortController(),tiles=Array(308).fill('plain');
  const old=bakeBoardTexture(game,tiles,{signal:controller.signal}),next=bakeBoardTexture(game,tiles);
  await new Promise(resolve=>setImmediate(resolve));
  controller.abort();
  assert.equal(await old,null);assert.equal((await next).id,'new');
  assert.equal(calls,2);assert.equal(disposed,2);
});
