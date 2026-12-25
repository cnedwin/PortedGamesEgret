import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadSign,prepareSigns,drawSign} from '../src/ui/signs.mjs';
import {textFor} from '../src/ui/i18n.mjs';
import '../vendor/node-register.mjs';
const {Sprite}=await import('@egret/engine');

test('preparing the two signs skips vector fallbacks and tolerates a full cache',async()=>{
  const calls=[];
  const overlay={async prepareTextures(images){calls.push(images);return false;}};
  const titleLease={},sealLease={};
  await prepareSigns(overlay,null,null);
  await prepareSigns(overlay,null,sealLease);
  await prepareSigns(overlay,titleLease,sealLease);
  assert.deepEqual(calls,[[sealLease],[titleLease,sealLease]]);
  assert.equal(calls[0][0],sealLease);
  assert.equal(calls[1][0],titleLease);
});

const base='https://example.test/games/SkyboundPress/';
const seal=await readFile(new URL('../assets/press/seal.png',import.meta.url));
const game=()=>({scope:new AbortController(),loadTexture:async()=>assert.fail('unexpected decode')});

test('the same sign URL and bytes reach the decoder from source and bundled pages',async()=>{
  for(const page of [base+'?source=1&lang=en',base+'index.html?seed=1']){
    const urls=[],decoded=[],overlay=game(),lease={};
    overlay.loadTexture=async local=>{
      decoded.push(Buffer.from(await (await fetch(local)).arrayBuffer()));
      return lease;
    };
    const request=async url=>{urls.push(url);return new Response(seal);};
    assert.equal(await loadSign(overlay,'seal.png',{base:page,request}),lease);
    assert.deepEqual(urls,[base+'assets/press/seal.png']);
    assert.deepEqual(decoded,[seal]);
  }
});

test('an interrupted transfer retries once with a fresh signal and cache key',async()=>{
  const requests=[],progress=[],overlay=game(),lease={};
  overlay.loadTexture=async()=>lease;
  const request=async(url,options)=>{
    requests.push({url,...options});
    if(requests.length===1)return new Response(new ReadableStream({
      start(controller){controller.enqueue(seal.subarray(0,56));controller.error(new Error('reset'));}
    }));
    return new Response(seal);
  };
  const retrying=(file,n)=>progress.push([file,n]);
  assert.equal(await loadSign(overlay,'seal.png',{base,request,retrying}),lease);
  assert.deepEqual(requests.map(r=>r.cache),['default','reload']);
  assert.equal(requests[1].url,base+'assets/press/seal.png?retry=1');
  assert.notEqual(requests[0].signal,requests[1].signal);
  assert.deepEqual(progress,[['seal.png',1]]);
});

test('stalled requests are aborted and settle on the fallback',async()=>{
  const signals=[],warnings=[];
  const request=async(url,{signal})=>{
    signals.push(signal);
    return new Promise(()=>{});
  };
  const title=await loadSign(game(),'title.png',{base,request,timeout:8,warn:s=>warnings.push(s)});
  assert.equal(title,null);
  assert.equal(signals.length,2);
  assert.ok(signals.every(signal=>signal.aborted));
  assert.equal(warnings.length,1);
  assert.match(warnings[0],/title\.png/);
});

test('a late texture cannot replace a successful retry or leak a lease',async()=>{
  const overlay=game(),lease={},late=Promise.withResolvers();
  let calls=0,released=0;
  overlay.loadTexture=async()=>++calls===1?late.promise:lease;
  const request=async()=>new Response(seal);
  assert.equal(await loadSign(overlay,'seal.png',{base,request,timeout:10}),lease);
  late.resolve({release(){released++;}});
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(released,1);
  assert.equal(calls,2);
});

test('closing the owner interrupts loading without retries or fallback',async()=>{
  const overlay=game(),signals=[];
  const request=async(url,{signal})=>{signals.push(signal);return new Promise(()=>{});};
  const task=loadSign(overlay,'seal.png',{base,request});
  overlay.scope.abort(new Error('closed'));
  await assert.rejects(task,/closed/);
  assert.equal(signals.length,1);
  assert.equal(signals[0].aborted,true);
});

test('HTTP errors and oversized bodies never reach the decoder',async()=>{
  let calls=0,decoded=0;
  const overlay=game();
  overlay.loadTexture=async()=>{decoded++;};
  const request=async()=>++calls===1?new Response(null,{status:503}):new Response(new Uint8Array(1024*1024+1));
  assert.equal(await loadSign(overlay,'title.png',{base,request}),null);
  assert.equal(calls,2);
  assert.equal(decoded,0);
});

test('missing art still gives a localized title and a drawable seal',t=>{
  for(const lang of ['zh','en']){
    const parent=new Sprite();
    t.after(()=>parent.dispose());
    const stage={...textFor(lang),
      label:(root,name)=>({slot:name}),
      group:(root,x,y)=>root.addChild(Object.assign(new Sprite(),{x,y})),
    };
    assert.equal(drawSign(stage,parent,'title',0,0,360),textFor(lang).t('title'));
    const mark=drawSign(stage,parent,'seal',7,4,32);
    mark.alpha=.86;
    assert.deepEqual([mark.x,mark.y,mark.width,mark.height],[7,4,32,32]);
  }
});
