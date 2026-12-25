// Generated from StarBanner and vendored Egret sources. See vendor/LICENSE, vendor/NOTICE and third-party licences.
import{a as q,d as V,e as h,f as F,g as S,h as G}from"./chunk-E6IXEBUB.mjs";import{d as x}from"./chunk-3KTKN4PH.mjs";import{a as B,b as P,e as X}from"./chunk-CYGXUESW.mjs";import{a as s}from"./chunk-2PKRZAXY.mjs";var H=`(function () {
  'use strict';
  var basis = null;
  var started = false;
  function text(error) {
    try {
      if (error && typeof error.message === 'string' && error.message !== '')
        return String(error.name || 'Error') + ': ' + error.message;
      return String(error);
    } catch (ignored) {
      return 'an error that could not be read';
    }
  }
  function flag(value) {
    return value === true || value === 1;
  }
  function refusal(id, reason, message) {
    return { type: 'error', id: id, reason: reason, message: message };
  }
  async function start(data) {
    try {
      importScripts(data.transcoderUrl);
    } catch (error) {
      self.postMessage({ type: 'failed', stage: 'script', message: text(error) });
      return;
    }
    var factory = self.BASIS;
    if (typeof factory !== 'function') {
      self.postMessage({ type: 'failed', stage: 'script', message: 'the script defines no BASIS function' });
      return;
    }
    var wasm;
    try {
      var response = await fetch(data.wasmUrl);
      if (!response.ok) throw new Error('HTTP status ' + response.status);
      wasm = new Uint8Array(await response.arrayBuffer());
    } catch (error) {
      self.postMessage({ type: 'failed', stage: 'wasm', message: text(error) });
      return;
    }
    try {
      var instance = await factory({ wasmBinary: wasm });
      instance.initializeBasis();
      basis = instance;
    } catch (error) {
      self.postMessage({ type: 'failed', stage: 'module', message: text(error) });
      return;
    }
    self.postMessage({ type: 'ready' });
  }
  function run(data) {
    var file = new basis.KTX2File(new Uint8Array(data.file));
    try {
      if (!file.isValid()) return refusal(data.id, 'rejected', 'the transcoder rejected the file');
      var hasAlpha = flag(file.getHasAlpha());
      if (!file.startTranscoding()) return refusal(data.id, 'start', 'transcoding could not start');
      var levels = [];
      for (var level = data.firstLevel; level < data.firstLevel + data.levelCount; level++) {
        var size = file.getImageTranscodedSizeInBytes(level, 0, 0, data.format);
        if (typeof size !== 'number' || !Number.isSafeInteger(size) || size < 0)
          return refusal(data.id, 'output', 'level ' + level + ' has no transcoded size');
        var pixels = new Uint8Array(size);
        if (!file.transcodeImage(pixels, level, 0, 0, data.format, 0, -1, -1))
          return refusal(data.id, 'level', 'level ' + level + ' could not be transcoded');
        levels.push(pixels.buffer);
      }
      return { type: 'result', id: data.id, hasAlpha: hasAlpha, levels: levels };
    } finally {
      file.close();
      file.delete();
    }
  }
  function transcode(data) {
    var reply;
    try {
      reply = run(data);
    } catch (error) {
      reply = refusal(data.id, 'module', text(error));
    }
    if (reply.type === 'result') self.postMessage(reply, reply.levels);
    else self.postMessage(reply);
  }
  self.addEventListener('message', function (event) {
    var data = event.data;
    if (!data || typeof data !== 'object') return;
    if (data.type === 'init' && !started) {
      started = true;
      start(data);
    } else if (data.type === 'transcode' && basis !== null) transcode(data);
  });
})();
`;function ee(e,t){return{message:{type:"init",transcoderUrl:e,wasmUrl:t}}}s(ee,"basisWorkerInit");function te(e,t){let r=t.file.slice().buffer;return{message:{type:"transcode",id:e,file:r,format:t.format,firstLevel:t.firstLevel,levelCount:t.levelCount},transfer:[r]}}s(te,"basisWorkerJob");var re=["script","wasm","module"],ne=["rejected","start","level","module","output"];function b(e){throw new h("worker","the worker answered "+e)}s(b,"protocol");function w(e,t){return Object.getOwnPropertyDescriptor(e,t)?.value}s(w,"own");function ae(e){(typeof e!="object"||e===null)&&b("with no message");let t=w(e,"type");if(t==="ready")return{type:t};if(t==="failed"){let o=w(e,"stage"),c=w(e,"message");return(typeof o!="string"||!re.includes(o)||typeof c!="string")&&b("a failure it did not name"),{type:t,stage:o,message:c}}let r=w(e,"id");if((typeof r!="number"||!Number.isSafeInteger(r))&&b("with no request"),t==="result"){let o=w(e,"hasAlpha"),c=w(e,"levels");return(typeof o!="boolean"||!Array.isArray(c)||!c.every(f=>f instanceof ArrayBuffer))&&b("a result without its levels"),{type:t,id:r,hasAlpha:o,levels:c}}if(t==="error"){let o=w(e,"reason"),c=w(e,"message");return(typeof o!="string"||!ne.includes(o)||typeof c!="string")&&b("an error it did not name"),{type:t,id:r,reason:o,message:c}}return b("a message this protocol does not have")}s(ae,"readBasisWorkerReply");function J(e){let{start:t,transcoderUrl:r,wasmUrl:o,workers:c}=e,f=[],d=[],p=!1,y=1,I=s(n=>{try{n.signal?.removeEventListener("abort",n.abort)}catch{}},"detach"),u=s((n,a,i)=>{I(n),n.aborted!==void 0?n.reject(n.aborted.reason):a!==void 0?n.reject(a.cause):n.resolve(i)},"settle"),l=s((n,a)=>{if(n.state==="ended")return;let i=n.state==="starting";n.state="ended";let g=f.indexOf(n);g>=0&&f.splice(g,1);try{n.port?.terminate()}catch{}let U=n.job;if(n.job=void 0,U!==void 0&&u(U,{cause:a}),i)for(let R of d.splice(0))u(R,{cause:a});j()},"end"),m=s((n,a)=>{let i=n.job;n.job=void 0,n.state="idle",a.type==="error"?u(i,{cause:new h(a.reason,a.message)}):a.type==="result"&&(a.levels.length!==i.request.levelCount?u(i,{cause:new h("output","the worker returned another number of levels")}):u(i,void 0,Object.freeze({width:i.request.width,height:i.request.height,hasAlpha:a.hasAlpha,levels:Object.freeze(a.levels.map(g=>new Uint8Array(g)))}))),j()},"finish"),E=s((n,a)=>{if(n.state==="ended"||p)return;let i;try{i=ae(a),(i.type==="ready"||i.type==="failed")!=(n.state==="starting")&&b("out of turn"),(i.type==="result"||i.type==="error")&&i.id!==n.job?.id&&b("for another request")}catch(g){l(n,g);return}i.type==="ready"?(n.state="idle",j()):i.type==="failed"?l(n,new h("load","the worker could not load the transcoder "+i.stage+": "+i.message)):m(n,i)},"receive"),O=s(()=>{let n={port:void 0,state:"starting",job:void 0};f.push(n);try{let a=t({message:s(i=>E(n,i),"message"),error:s(i=>{n.state==="ended"||p||l(n,new h(n.state==="starting"?"load":"worker","the worker failed",{cause:i}))},"error")});if(n.port=a,n.state==="ended"){a.terminate();return}a.post(ee(r,o).message,[])}catch(a){l(n,new h("load","the worker could not be started",{cause:a}))}},"launch"),j=s(()=>{if(p)return;for(let a of f){if(d.length===0)break;if(a.state!=="idle")continue;let i=d.shift();a.state="busy",a.job=i;try{let g=te(i.id,i.request);a.port.post(g.message,g.transfer)}catch(g){l(a,new h("worker","the request could not be sent to the worker",{cause:g}));return}}let n=f.filter(a=>a.state==="starting").length;for(;d.length>n&&f.length<c;)O(),n++},"pump");return Object.freeze({transcode(n,a){return new Promise((i,g)=>{if(p)throw new h("closed","the transcoder was closed");let U=S(a);if(U!==void 0)throw U.reason;let R=F(n),k={id:y++,request:R,signal:a,resolve:i,reject:g,aborted:void 0,abort:s(()=>{let K;try{K=S(a)??{reason:void 0}}catch(z){K={reason:z}}let N=d.indexOf(k);N>=0?(d.splice(N,1),k.aborted=K,u(k,void 0)):f.some(z=>z.job===k)&&(k.aborted??=K)},"abort")};a?.addEventListener("abort",k.abort,{once:!0}),d.push(k),j()})},close(){if(p)return;p=!0;let n=new h("closed","the transcoder was closed");for(let a of f.splice(0)){a.state="ended";try{a.port?.terminate()}catch{}a.job!==void 0&&u(a.job,{cause:n}),a.job=void 0}for(let a of d.splice(0))u(a,{cause:n})}})}s(J,"createBasisWorkerPool");var Q=Object.freeze(["astc-4x4","bc7","etc2-rgba8"]);function A(e,t){throw new h("invalid",e,t===void 0?void 0:{cause:t})}s(A,"invalid");function v(e,t){throw new h("output",e,t===void 0?void 0:{cause:t})}s(v,"output");function T(e,t,r){try{return e[t]}catch(o){return r(t+" could not be read",o)}}s(T,"read");function _(e){e instanceof Uint8Array||A("a KTX2 picture is a Uint8Array");let t=V(e,B.maxSourceEdge,B.maxSourcePixels);return Object.freeze({width:t.width,height:t.height,hasAlpha:t.hasAlpha})}s(_,"readKtx2ImageInfo2D");function se(e){(typeof e!="object"||e===null)&&A("the options are an object");let t=T(e,"transcoder",A),r=T(e,"formats",A);(typeof t!="object"&&typeof t!="function"||t===null||typeof T(t,"transcode",A)!="function")&&A("transcoder is not a KTX2 transcoder"),Array.isArray(r)||A("formats is not an array");let o=[...r];for(let c of o)(typeof c!="string"||!Q.includes(c))&&A("formats names a format a 2D page does not take");return{transcoder:t,format:Q.find(c=>o.includes(c))}}s(se,"readOptions");async function Y(e,t,r){let{transcoder:o,format:c}=se(t),{width:f,height:d}=_(e),p=S(r);if(p!==void 0)throw p.reason;let y=await o.transcode({file:e,target:c??"rgba8",firstLevel:0,levelCount:1},r),I=S(r);if(I!==void 0)throw I.reason;(typeof y!="object"||y===null)&&v("the transcoder returned no result");let u=T(y,"levels",v);(T(y,"width",v)!==f||T(y,"height",v)!==d)&&v("the transcoder returned another size"),(!Array.isArray(u)||u.length!==1||!(u[0]instanceof Uint8Array))&&v("the transcoder returned another number of levels");let l=u[0],m=Math.ceil(f/4),E=Math.ceil(d/4),O=c===void 0?f*d*4:m*E*16;l.byteLength!==O&&v("the transcoder returned "+l.byteLength+" bytes for "+O);let j;try{j=c===void 0?P({width:f,height:d,pixels:de(l.slice())}):X({width:m*4,height:E*4,format:c,blocks:l})}catch(W){v("the transcoded bytes do not make an image",W)}return Object.freeze({image:j,width:f,height:d})}s(Y,"transcodeKtx2Image2D");var oe=s(e=>e<=.04045?e/12.92:((e+.055)/1.055)**2.4,"decode"),ie=s(e=>e<=.0031308?12.92*e:1.055*e**(1/2.4)-.055,"encode"),M;function ce(){if(M!==void 0)return M;let e=new Uint8Array(256*256);for(let t=1;t<256;t++){let r=t/255;for(let o=0;o<256;o++)e[t<<8|o]=Math.floor(255*ie(Math.min(1,oe(o/255)/r))+.5)}return M=e}s(ce,"restoreTable");function de(e){let t=ce();for(let r=0;r+3<e.length;r+=4){let o=e[r+3];if(o===255)continue;if(o===0){e[r]=e[r+1]=e[r+2]=0;continue}let c=o<<8;e[r]=t[c|e[r]],e[r+1]=t[c|e[r+1]],e[r+2]=t[c|e[r+2]]}return e}s(de,"restoreStraightAlpha2D");function D(e,t){if(e instanceof x)return e;if(t!==void 0)try{if(t.aborted&&t.reason===e)return e}catch{}if(e instanceof q)return new x("KTX2_INVALID",{cause:e});if(e instanceof h){if(e.reason==="closed")return new x("KTX2_TRANSCODER_CLOSED");if(e.reason==="invalid"||e.reason==="rejected")return new x("KTX2_INVALID",{cause:e})}return new x("KTX2_TRANSCODE_FAILED",{cause:e})}s(D,"egretError");function L(e,t){return new x("KTX2_INVALID",{cause:new h("invalid",e,t===void 0?void 0:{cause:t})})}s(L,"invalid");function $(e,t){return Object.freeze({transcode(o,c){let f;try{f=e.transcode(o,c)}catch(d){return Promise.reject(D(d,c))}return f.then(void 0,d=>{throw D(d,c)})},close:t})}s($,"egretTranscoder");function ke(e){let t;try{t=G(e)}catch(r){throw D(r)}return $(t,()=>t.close())}s(ke,"createBasisTranscoder2D");function fe(){if(typeof document<"u"&&typeof document.baseURI=="string")return document.baseURI;if(typeof location<"u"&&typeof location.href=="string")return location.href}s(fe,"pageAddress");function Z(e,t){if(typeof e!="string"||e==="")throw L(t+" is not an address");let r=fe();try{return new URL(e,r).href}catch(o){throw L(t+" is not an address"+(r===void 0?" this page can read":""),o)}}s(Z,"address");function C(e,t){try{return e[t]}catch(r){throw L(t+" could not be read",r)}}s(C,"read");function xe(e){if(typeof e!="object"||e===null)throw L("the options are an object");let t=C(e,"transcoderUrl"),r=C(e,"wasmUrl"),o=C(e,"workers"),c=Z(t,"transcoderUrl"),f=Z(r,"wasmUrl"),d=o??1;if(typeof d!="number"||!Number.isSafeInteger(d)||d<1||d>4)throw L("workers is a whole number from 1 to 4");let p,y=!1,I=J({transcoderUrl:c,wasmUrl:f,workers:d,start(u){p??=URL.createObjectURL(new Blob([H],{type:"text/javascript"}));let l=new Worker(p,{name:"egret-basis-transcoder"});return l.addEventListener("message",m=>u.message(m.data)),l.addEventListener("messageerror",()=>u.error(new Error("a message of the worker could not be read"))),l.addEventListener("error",m=>{m.preventDefault(),u.error(new Error(typeof m.message=="string"&&m.message!==""?m.message:"the worker failed"))}),{post:s((m,E)=>l.postMessage(m,[...E]),"post"),terminate:s(()=>l.terminate(),"terminate")}}});return $(I,()=>{y||(y=!0,I.close(),p!==void 0&&URL.revokeObjectURL(p),p=void 0)})}s(xe,"createBasisWorkerTranscoder2D");async function Ee(e,t,r){try{return await Y(e,t,r)}catch(o){throw D(o,r)}}s(Ee,"decodeKtx2Image2D");function Se(e){try{return _(e)}catch(t){throw D(t)}}s(Se,"inspectKtx2Image2D");export{ke as createBasisTranscoder2D,xe as createBasisWorkerTranscoder2D,Ee as decodeKtx2Image2D,Se as inspectKtx2Image2D};
