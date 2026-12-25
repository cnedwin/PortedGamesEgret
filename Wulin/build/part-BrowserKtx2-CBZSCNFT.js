/*! Wulin / Egret Rebuild (Apache-2.0). Original modules, licenses and notices in src/ and vendor/. */
import{a as l,b as V,c as E,d as F}from"./part-chunk-H5ZVGDY2.js";import{a as X,d as q}from"./part-chunk-TV3XSCLF.js";import{c as k}from"./part-chunk-JTXFHEVD.js";import{a as z,b as N,e as P}from"./part-chunk-MRXFFE3B.js";var G=`(function () {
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
`;function $(e,t){return{message:{type:"init",transcoderUrl:e,wasmUrl:t}}}function ee(e,t){let r=t.file.slice().buffer;return{message:{type:"transcode",id:e,file:r,format:t.format,firstLevel:t.firstLevel,levelCount:t.levelCount},transfer:[r]}}var te=["script","wasm","module"],re=["rejected","start","level","module","output"];function w(e){throw new l("worker","the worker answered "+e)}function y(e,t){return Object.getOwnPropertyDescriptor(e,t)?.value}function ne(e){(typeof e!="object"||e===null)&&w("with no message");let t=y(e,"type");if(t==="ready")return{type:t};if(t==="failed"){let s=y(e,"stage"),i=y(e,"message");return(typeof s!="string"||!te.includes(s)||typeof i!="string")&&w("a failure it did not name"),{type:t,stage:s,message:i}}let r=y(e,"id");if((typeof r!="number"||!Number.isSafeInteger(r))&&w("with no request"),t==="result"){let s=y(e,"hasAlpha"),i=y(e,"levels");return(typeof s!="boolean"||!Array.isArray(i)||!i.every(d=>d instanceof ArrayBuffer))&&w("a result without its levels"),{type:t,id:r,hasAlpha:s,levels:i}}if(t==="error"){let s=y(e,"reason"),i=y(e,"message");return(typeof s!="string"||!re.includes(s)||typeof i!="string")&&w("an error it did not name"),{type:t,id:r,reason:s,message:i}}return w("a message this protocol does not have")}function H(e){let{start:t,transcoderUrl:r,wasmUrl:s,workers:i}=e,d=[],c=[],h=!1,g=1,A=n=>{try{n.signal?.removeEventListener("abort",n.abort)}catch{}},f=(n,a,o)=>{A(n),n.aborted!==void 0?n.reject(n.aborted.reason):a!==void 0?n.reject(a.cause):n.resolve(o)},u=(n,a)=>{if(n.state==="ended")return;let o=n.state==="starting";n.state="ended";let m=d.indexOf(n);m>=0&&d.splice(m,1);try{n.port?.terminate()}catch{}let T=n.job;if(n.job=void 0,T!==void 0&&f(T,{cause:a}),o)for(let K of c.splice(0))f(K,{cause:a});I()},p=(n,a)=>{let o=n.job;n.job=void 0,n.state="idle",a.type==="error"?f(o,{cause:new l(a.reason,a.message)}):a.type==="result"&&(a.levels.length!==o.request.levelCount?f(o,{cause:new l("output","the worker returned another number of levels")}):f(o,void 0,Object.freeze({width:o.request.width,height:o.request.height,hasAlpha:a.hasAlpha,levels:Object.freeze(a.levels.map(m=>new Uint8Array(m)))}))),I()},x=(n,a)=>{if(n.state==="ended"||h)return;let o;try{o=ne(a),(o.type==="ready"||o.type==="failed")!=(n.state==="starting")&&w("out of turn"),(o.type==="result"||o.type==="error")&&o.id!==n.job?.id&&w("for another request")}catch(m){u(n,m);return}o.type==="ready"?(n.state="idle",I()):o.type==="failed"?u(n,new l("load","the worker could not load the transcoder "+o.stage+": "+o.message)):p(n,o)},L=()=>{let n={port:void 0,state:"starting",job:void 0};d.push(n);try{let a=t({message:o=>x(n,o),error:o=>{n.state==="ended"||h||u(n,new l(n.state==="starting"?"load":"worker","the worker failed",{cause:o}))}});if(n.port=a,n.state==="ended"){a.terminate();return}a.post($(r,s).message,[])}catch(a){u(n,new l("load","the worker could not be started",{cause:a}))}},I=()=>{if(h)return;for(let a of d){if(c.length===0)break;if(a.state!=="idle")continue;let o=c.shift();a.state="busy",a.job=o;try{let m=ee(o.id,o.request);a.port.post(m.message,m.transfer)}catch(m){u(a,new l("worker","the request could not be sent to the worker",{cause:m}));return}}let n=d.filter(a=>a.state==="starting").length;for(;c.length>n&&d.length<i;)L(),n++};return Object.freeze({transcode(n,a){return new Promise((o,m)=>{if(h)throw new l("closed","the transcoder was closed");let T=E(a);if(T!==void 0)throw T.reason;let K=V(n),j={id:g++,request:K,signal:a,resolve:o,reject:m,aborted:void 0,abort:()=>{let O;try{O=E(a)??{reason:void 0}}catch(R){O={reason:R}}let W=c.indexOf(j);W>=0?(c.splice(W,1),j.aborted=O,f(j,void 0)):d.some(R=>R.job===j)&&(j.aborted??=O)}};a?.addEventListener("abort",j.abort,{once:!0}),c.push(j),I()})},close(){if(h)return;h=!0;let n=new l("closed","the transcoder was closed");for(let a of d.splice(0)){a.state="ended";try{a.port?.terminate()}catch{}a.job!==void 0&&f(a.job,{cause:n}),a.job=void 0}for(let a of c.splice(0))f(a,{cause:n})}})}var J=Object.freeze(["astc-4x4","bc7","etc2-rgba8"]);function v(e,t){throw new l("invalid",e,t===void 0?void 0:{cause:t})}function b(e,t){throw new l("output",e,t===void 0?void 0:{cause:t})}function S(e,t,r){try{return e[t]}catch(s){return r(t+" could not be read",s)}}function M(e){e instanceof Uint8Array||v("a KTX2 picture is a Uint8Array");let t=q(e,z.maxSourceEdge,z.maxSourcePixels);return Object.freeze({width:t.width,height:t.height,hasAlpha:t.hasAlpha})}function ae(e){(typeof e!="object"||e===null)&&v("the options are an object");let t=S(e,"transcoder",v),r=S(e,"formats",v);(typeof t!="object"&&typeof t!="function"||t===null||typeof S(t,"transcode",v)!="function")&&v("transcoder is not a KTX2 transcoder"),Array.isArray(r)||v("formats is not an array");let s=[...r];for(let i of s)(typeof i!="string"||!J.includes(i))&&v("formats names a format a 2D page does not take");return{transcoder:t,format:J.find(i=>s.includes(i))}}async function Q(e,t,r){let{transcoder:s,format:i}=ae(t),{width:d,height:c}=M(e),h=E(r);if(h!==void 0)throw h.reason;let g=await s.transcode({file:e,target:i??"rgba8",firstLevel:0,levelCount:1},r),A=E(r);if(A!==void 0)throw A.reason;(typeof g!="object"||g===null)&&b("the transcoder returned no result");let f=S(g,"levels",b);(S(g,"width",b)!==d||S(g,"height",b)!==c)&&b("the transcoder returned another size"),(!Array.isArray(f)||f.length!==1||!(f[0]instanceof Uint8Array))&&b("the transcoder returned another number of levels");let u=f[0],p=Math.ceil(d/4),x=Math.ceil(c/4),L=i===void 0?d*c*4:p*x*16;u.byteLength!==L&&b("the transcoder returned "+u.byteLength+" bytes for "+L);let I;try{I=i===void 0?N({width:d,height:c,pixels:ce(u.slice())}):P({width:p*4,height:x*4,format:i,blocks:u})}catch(C){b("the transcoded bytes do not make an image",C)}return Object.freeze({image:I,width:d,height:c})}var se=e=>e<=.04045?e/12.92:((e+.055)/1.055)**2.4,oe=e=>e<=.0031308?12.92*e:1.055*e**(1/2.4)-.055,B;function ie(){if(B!==void 0)return B;let e=new Uint8Array(256*256);for(let t=1;t<256;t++){let r=t/255;for(let s=0;s<256;s++)e[t<<8|s]=Math.floor(255*oe(Math.min(1,se(s/255)/r))+.5)}return B=e}function ce(e){let t=ie();for(let r=0;r+3<e.length;r+=4){let s=e[r+3];if(s===255)continue;if(s===0){e[r]=e[r+1]=e[r+2]=0;continue}let i=s<<8;e[r]=t[i|e[r]],e[r+1]=t[i|e[r+1]],e[r+2]=t[i|e[r+2]]}return e}function U(e,t){if(e instanceof k)return e;if(t!==void 0)try{if(t.aborted&&t.reason===e)return e}catch{}if(e instanceof X)return new k("KTX2_INVALID",{cause:e});if(e instanceof l){if(e.reason==="closed")return new k("KTX2_TRANSCODER_CLOSED");if(e.reason==="invalid"||e.reason==="rejected")return new k("KTX2_INVALID",{cause:e})}return new k("KTX2_TRANSCODE_FAILED",{cause:e})}function D(e,t){return new k("KTX2_INVALID",{cause:new l("invalid",e,t===void 0?void 0:{cause:t})})}function Z(e,t){return Object.freeze({transcode(s,i){let d;try{d=e.transcode(s,i)}catch(c){return Promise.reject(U(c,i))}return d.then(void 0,c=>{throw U(c,i)})},close:t})}function Ae(e){let t;try{t=F(e)}catch(r){throw U(r)}return Z(t,()=>t.close())}function de(){if(typeof document<"u"&&typeof document.baseURI=="string")return document.baseURI;if(typeof location<"u"&&typeof location.href=="string")return location.href}function Y(e,t){if(typeof e!="string"||e==="")throw D(t+" is not an address");let r=de();try{return new URL(e,r).href}catch(s){throw D(t+" is not an address"+(r===void 0?" this page can read":""),s)}}function _(e,t){try{return e[t]}catch(r){throw D(t+" could not be read",r)}}function Ie(e){if(typeof e!="object"||e===null)throw D("the options are an object");let t=_(e,"transcoderUrl"),r=_(e,"wasmUrl"),s=_(e,"workers"),i=Y(t,"transcoderUrl"),d=Y(r,"wasmUrl"),c=s??1;if(typeof c!="number"||!Number.isSafeInteger(c)||c<1||c>4)throw D("workers is a whole number from 1 to 4");let h,g=!1,A=H({transcoderUrl:i,wasmUrl:d,workers:c,start(f){h??=URL.createObjectURL(new Blob([G],{type:"text/javascript"}));let u=new Worker(h,{name:"egret-basis-transcoder"});return u.addEventListener("message",p=>f.message(p.data)),u.addEventListener("messageerror",()=>f.error(new Error("a message of the worker could not be read"))),u.addEventListener("error",p=>{p.preventDefault(),f.error(new Error(typeof p.message=="string"&&p.message!==""?p.message:"the worker failed"))}),{post:(p,x)=>u.postMessage(p,[...x]),terminate:()=>u.terminate()}}});return Z(A,()=>{g||(g=!0,A.close(),h!==void 0&&URL.revokeObjectURL(h),h=void 0)})}async function je(e,t,r){try{return await Q(e,t,r)}catch(s){throw U(s,r)}}function ke(e){try{return M(e)}catch(t){throw U(t)}}export{Ae as createBasisTranscoder2D,Ie as createBasisWorkerTranscoder2D,je as decodeKtx2Image2D,ke as inspectKtx2Image2D};
