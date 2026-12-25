/*! Lantern Shadows, with Egret Rebuild and Egret Bones (Apache-2.0). Sources: src/ and vendor/; notices: vendor/NOTICE, vendor/SOURCE.md. Packed by tools/bundle.mjs. */
import{a as H,b as J,c as Q}from"./lantern-chunk-3DY3GTO2.js";import{d as T}from"./lantern-chunk-IB3VM4AU.js";import{a as C,b as V,e as G}from"./lantern-chunk-HPMGUQJA.js";import"./lantern-chunk-NW5746ES.js";var Y=Object.freeze({"etc2-rgb8":0,"etc2-rgba8":1,bc1:2,bc3:3,bc7:6,"astc-4x4":10,rgba8:13}),d=class extends Error{reason;constructor(t,r,n){super(r,n),this.reason=t,this.name="Ktx2TranscodeError"}};function U(e,t,...r){let n=e[t];if(typeof n!="function")throw new d("module","decoder module has no "+t);return n.apply(e,r)}function se(e,t){let r=U(e,t);return r===!0||r===1}function ae(e,t,r,n){let s=[];for(let a=r;a<n;a++){let c=U(e,"getImageTranscodedSizeInBytes",a,0,0,t);if(typeof c!="number"||!Number.isSafeInteger(c)||c<0)throw new d("output","level "+a+" has no transcoded size");let u=new Uint8Array(c);if(!U(e,"transcodeImage",u,a,0,0,t,0,-1,-1))throw new d("level","level "+a+" could not be transcoded");s.push(u)}return s}function y(e,t){throw new d("invalid",e,t===void 0?void 0:{cause:t})}function R(e,t){try{return e[t]}catch(r){return y("the request could not be read",r)}}var Z=(e,t)=>Math.max(1,Math.floor(e/2**t));function _(e){(typeof e!="object"||e===null)&&y("a request is an object");let t=R(e,"file"),r=R(e,"target"),n=R(e,"firstLevel"),s=R(e,"levelCount");t instanceof Uint8Array||y("the file is not a Uint8Array"),(!J(t)||t.byteLength<80)&&y("the file is not a KTX 2.0 file"),(typeof r!="string"||!Object.hasOwn(Y,r))&&y("target "+(typeof r=="string"?JSON.stringify(r):typeof r)+" is not known");let a=new DataView(t.buffer,t.byteOffset,t.byteLength),c=a.getUint32(20,!0),u=a.getUint32(24,!0),m=Math.max(1,a.getUint32(40,!0));(c===0||u===0)&&y("the file has no size");let h=n===void 0?0:n;(typeof h!="number"||!Number.isSafeInteger(h)||h<0||h>=m)&&y("firstLevel is not a level of the file");let l=s===void 0?m-h:s;(typeof l!="number"||!Number.isSafeInteger(l)||l<1||h+l>m)&&y("levelCount is not a count of levels of the file");let p=r;return Object.freeze({file:t,target:p,format:Y[p],firstLevel:h,levelCount:l,width:Z(c,h),height:Z(u,h)})}function b(e){if(e!==void 0)return e.aborted?{reason:e.reason}:void 0}function ie(e){let t;for(let r of["close","delete"])try{U(e,r)}catch(n){t??={cause:n}}if(t!==void 0)throw t.cause}function ce(e,t){let r;try{r=new e.KTX2File(t.file)}catch(a){throw new d("module","the module could not open the file",{cause:a})}let n,s;try{if(!U(r,"isValid"))throw new d("rejected","the transcoder rejected the file");let a=se(r,"getHasAlpha");if(!U(r,"startTranscoding"))throw new d("start","transcoding could not start");let c=ae(r,t.format,t.firstLevel,t.firstLevel+t.levelCount);n=Object.freeze({width:t.width,height:t.height,hasAlpha:a,levels:Object.freeze(c)})}catch(a){s={cause:a}}try{ie(r)}catch(a){s??={cause:new d("module","the file could not be released",{cause:a})}}if(s!==void 0)throw s.cause;return n}function $(e){(typeof e!="object"&&typeof e!="function"||e===null||typeof e.KTX2File!="function"||typeof e.initializeBasis!="function")&&y("not an initialized Basis Universal transcoder module");let t=!1,r=!1;return Object.freeze({async transcode(s,a){if(r)throw new d("closed","the transcoder was closed");let c=b(a);if(c!==void 0)throw c.reason;let u=_(s);if(!t){try{e.initializeBasis()}catch(l){throw new d("module","the module could not be initialized",{cause:l})}t=!0}let m=ce(e,u);if(r)throw new d("closed","the transcoder was closed");let h=b(a);if(h!==void 0)throw h.reason;return m},close(){r=!0}})}var q=`(function () {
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
`;function fe(e,t){return{message:{type:"init",transcoderUrl:e,wasmUrl:t}}}function de(e,t){let r=t.file.slice().buffer;return{message:{type:"transcode",id:e,file:r,format:t.format,firstLevel:t.firstLevel,levelCount:t.levelCount},transfer:[r]}}var le=["script","wasm","module"],ue=["rejected","start","level","module","output"];function A(e){throw new d("worker","the worker answered "+e)}function v(e,t){return Object.getOwnPropertyDescriptor(e,t)?.value}function he(e){(typeof e!="object"||e===null)&&A("with no message");let t=v(e,"type");if(t==="ready")return{type:t};if(t==="failed"){let n=v(e,"stage"),s=v(e,"message");return(typeof n!="string"||!le.includes(n)||typeof s!="string")&&A("a failure it did not name"),{type:t,stage:n,message:s}}let r=v(e,"id");if((typeof r!="number"||!Number.isSafeInteger(r))&&A("with no request"),t==="result"){let n=v(e,"hasAlpha"),s=v(e,"levels");return(typeof n!="boolean"||!Array.isArray(s)||!s.every(a=>a instanceof ArrayBuffer))&&A("a result without its levels"),{type:t,id:r,hasAlpha:n,levels:s}}if(t==="error"){let n=v(e,"reason"),s=v(e,"message");return(typeof n!="string"||!ue.includes(n)||typeof s!="string")&&A("an error it did not name"),{type:t,id:r,reason:n,message:s}}return A("a message this protocol does not have")}function ee(e){let{start:t,transcoderUrl:r,wasmUrl:n,workers:s}=e,a=[],c=[],u=!1,m=1,h=o=>{try{o.signal?.removeEventListener("abort",o.abort)}catch{}},l=(o,i,f)=>{h(o),o.aborted!==void 0?o.reject(o.aborted.reason):i!==void 0?o.reject(i.cause):o.resolve(f)},p=(o,i)=>{if(o.state==="ended")return;let f=o.state==="starting";o.state="ended";let w=a.indexOf(o);w>=0&&a.splice(w,1);try{o.port?.terminate()}catch{}let E=o.job;if(o.job=void 0,E!==void 0&&l(E,{cause:i}),f)for(let B of c.splice(0))l(B,{cause:i});I()},g=(o,i)=>{let f=o.job;o.job=void 0,o.state="idle",i.type==="error"?l(f,{cause:new d(i.reason,i.message)}):i.type==="result"&&(i.levels.length!==f.request.levelCount?l(f,{cause:new d("output","the worker returned another number of levels")}):l(f,void 0,Object.freeze({width:f.request.width,height:f.request.height,hasAlpha:i.hasAlpha,levels:Object.freeze(i.levels.map(w=>new Uint8Array(w)))}))),I()},k=(o,i)=>{if(o.state==="ended"||u)return;let f;try{f=he(i),(f.type==="ready"||f.type==="failed")!=(o.state==="starting")&&A("out of turn"),(f.type==="result"||f.type==="error")&&f.id!==o.job?.id&&A("for another request")}catch(w){p(o,w);return}f.type==="ready"?(o.state="idle",I()):f.type==="failed"?p(o,new d("load","the worker could not load the transcoder "+f.stage+": "+f.message)):g(o,f)},K=()=>{let o={port:void 0,state:"starting",job:void 0};a.push(o);try{let i=t({message:f=>k(o,f),error:f=>{o.state==="ended"||u||p(o,new d(o.state==="starting"?"load":"worker","the worker failed",{cause:f}))}});if(o.port=i,o.state==="ended"){i.terminate();return}i.post(fe(r,n).message,[])}catch(i){p(o,new d("load","the worker could not be started",{cause:i}))}},I=()=>{if(u)return;for(let i of a){if(c.length===0)break;if(i.state!=="idle")continue;let f=c.shift();i.state="busy",i.job=f;try{let w=de(f.id,f.request);i.port.post(w.message,w.transfer)}catch(w){p(i,new d("worker","the request could not be sent to the worker",{cause:w}));return}}let o=a.filter(i=>i.state==="starting").length;for(;c.length>o&&a.length<s;)K(),o++};return Object.freeze({transcode(o,i){return new Promise((f,w)=>{if(u)throw new d("closed","the transcoder was closed");let E=b(i);if(E!==void 0)throw E.reason;let B=_(o),S={id:m++,request:B,signal:i,resolve:f,reject:w,aborted:void 0,abort:()=>{let D;try{D=b(i)??{reason:void 0}}catch(M){D={reason:M}}let F=c.indexOf(S);F>=0?(c.splice(F,1),S.aborted=D,l(S,void 0)):a.some(M=>M.job===S)&&(S.aborted??=D)}};i?.addEventListener("abort",S.abort,{once:!0}),c.push(S),I()})},close(){if(u)return;u=!0;let o=new d("closed","the transcoder was closed");for(let i of a.splice(0)){i.state="ended";try{i.port?.terminate()}catch{}i.job!==void 0&&l(i.job,{cause:o}),i.job=void 0}for(let i of c.splice(0))l(i,{cause:o})}})}var te=Object.freeze(["astc-4x4","bc7","etc2-rgba8"]);function j(e,t){throw new d("invalid",e,t===void 0?void 0:{cause:t})}function x(e,t){throw new d("output",e,t===void 0?void 0:{cause:t})}function O(e,t,r){try{return e[t]}catch(n){return r(t+" could not be read",n)}}function W(e){e instanceof Uint8Array||j("a KTX2 picture is a Uint8Array");let t=Q(e,C.maxSourceEdge,C.maxSourcePixels);return Object.freeze({width:t.width,height:t.height,hasAlpha:t.hasAlpha})}function pe(e){(typeof e!="object"||e===null)&&j("the options are an object");let t=O(e,"transcoder",j),r=O(e,"formats",j);(typeof t!="object"&&typeof t!="function"||t===null||typeof O(t,"transcode",j)!="function")&&j("transcoder is not a KTX2 transcoder"),Array.isArray(r)||j("formats is not an array");let n=[...r];for(let s of n)(typeof s!="string"||!te.includes(s))&&j("formats names a format a 2D page does not take");return{transcoder:t,format:te.find(s=>n.includes(s))}}async function re(e,t,r){let{transcoder:n,format:s}=pe(t),{width:a,height:c}=W(e),u=b(r);if(u!==void 0)throw u.reason;let m=await n.transcode({file:e,target:s??"rgba8",firstLevel:0,levelCount:1},r),h=b(r);if(h!==void 0)throw h.reason;(typeof m!="object"||m===null)&&x("the transcoder returned no result");let l=O(m,"levels",x);(O(m,"width",x)!==a||O(m,"height",x)!==c)&&x("the transcoder returned another size"),(!Array.isArray(l)||l.length!==1||!(l[0]instanceof Uint8Array))&&x("the transcoder returned another number of levels");let p=l[0],g=Math.ceil(a/4),k=Math.ceil(c/4),K=s===void 0?a*c*4:g*k*16;p.byteLength!==K&&x("the transcoder returned "+p.byteLength+" bytes for "+K);let I;try{I=s===void 0?V({width:a,height:c,pixels:ye(p.slice())}):G({width:g*4,height:k*4,format:s,blocks:p})}catch(P){x("the transcoded bytes do not make an image",P)}return Object.freeze({image:I,width:a,height:c})}var me=e=>e<=.04045?e/12.92:((e+.055)/1.055)**2.4,ge=e=>e<=.0031308?12.92*e:1.055*e**(1/2.4)-.055,N;function we(){if(N!==void 0)return N;let e=new Uint8Array(256*256);for(let t=1;t<256;t++){let r=t/255;for(let n=0;n<256;n++)e[t<<8|n]=Math.floor(255*ge(Math.min(1,me(n/255)/r))+.5)}return N=e}function ye(e){let t=we();for(let r=0;r+3<e.length;r+=4){let n=e[r+3];if(n===255)continue;if(n===0){e[r]=e[r+1]=e[r+2]=0;continue}let s=n<<8;e[r]=t[s|e[r]],e[r+1]=t[s|e[r+1]],e[r+2]=t[s|e[r+2]]}return e}function L(e,t){if(e instanceof T)return e;if(t!==void 0)try{if(t.aborted&&t.reason===e)return e}catch{}if(e instanceof H)return new T("KTX2_INVALID",{cause:e});if(e instanceof d){if(e.reason==="closed")return new T("KTX2_TRANSCODER_CLOSED");if(e.reason==="invalid"||e.reason==="rejected")return new T("KTX2_INVALID",{cause:e})}return new T("KTX2_TRANSCODE_FAILED",{cause:e})}function z(e,t){return new T("KTX2_INVALID",{cause:new d("invalid",e,t===void 0?void 0:{cause:t})})}function oe(e,t){return Object.freeze({transcode(n,s){let a;try{a=e.transcode(n,s)}catch(c){return Promise.reject(L(c,s))}return a.then(void 0,c=>{throw L(c,s)})},close:t})}function Ke(e){let t;try{t=$(e)}catch(r){throw L(r)}return oe(t,()=>t.close())}function be(){if(typeof document<"u"&&typeof document.baseURI=="string")return document.baseURI;if(typeof location<"u"&&typeof location.href=="string")return location.href}function ne(e,t){if(typeof e!="string"||e==="")throw z(t+" is not an address");let r=be();try{return new URL(e,r).href}catch(n){throw z(t+" is not an address"+(r===void 0?" this page can read":""),n)}}function X(e,t){try{return e[t]}catch(r){throw z(t+" could not be read",r)}}function De(e){if(typeof e!="object"||e===null)throw z("the options are an object");let t=X(e,"transcoderUrl"),r=X(e,"wasmUrl"),n=X(e,"workers"),s=ne(t,"transcoderUrl"),a=ne(r,"wasmUrl"),c=n??1;if(typeof c!="number"||!Number.isSafeInteger(c)||c<1||c>4)throw z("workers is a whole number from 1 to 4");let u,m=!1,h=ee({transcoderUrl:s,wasmUrl:a,workers:c,start(l){u??=URL.createObjectURL(new Blob([q],{type:"text/javascript"}));let p=new Worker(u,{name:"egret-basis-transcoder"});return p.addEventListener("message",g=>l.message(g.data)),p.addEventListener("messageerror",()=>l.error(new Error("a message of the worker could not be read"))),p.addEventListener("error",g=>{g.preventDefault(),l.error(new Error(typeof g.message=="string"&&g.message!==""?g.message:"the worker failed"))}),{post:(g,k)=>p.postMessage(g,[...k]),terminate:()=>p.terminate()}}});return oe(h,()=>{m||(m=!0,h.close(),u!==void 0&&URL.revokeObjectURL(u),u=void 0)})}async function Re(e,t,r){try{return await re(e,t,r)}catch(n){throw L(n,r)}}function Be(e){try{return W(e)}catch(t){throw L(t)}}export{Ke as createBasisTranscoder2D,De as createBasisWorkerTranscoder2D,Re as decodeKtx2Image2D,Be as inspectKtx2Image2D};
