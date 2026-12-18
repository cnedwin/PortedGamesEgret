// Generated from StarBanner and vendored Egret sources. See vendor/LICENSE, vendor/NOTICE and third-party licences.
import{A as ot,C as lt,D as ct,E as he,F,G as ut,H as fe,I as dt,a as We,b as Xe,c as ze,d as Ve,e as He,f as je,g as qe,h as Ke,i as Ye,j as $e,k as Ze,m as K,n as Z,o as Je,p as Qe,q as te,r as et,s as tt,t as ie,u as it,v as rt,w as at,y as st,z as nt}from"./chunk-2D3PMDQA.mjs";import{d as Ie}from"./chunk-B3A7JAAO.mjs";import{a as Ne,b as De,d as ke,e as Ce,n as Ge,o as Me}from"./chunk-WMAHO7A3.mjs";import{c as Oe,d as ee,g as de,h as Ue}from"./chunk-ONAKCO4Q.mjs";import{c as Pe}from"./chunk-4MAIMQHO.mjs";import{j as Fe}from"./chunk-T45O44WB.mjs";import{a as p}from"./chunk-2PKRZAXY.mjs";var pe=Object.freeze({pixelRatio:1,maxBackingPixels:16777216,maxCommands:65536,maxClipRectangles:262144,maxPreparedVertices:1048576,maxClipEdgeTests:4194304,maxUploadBytes:33554432,maxPendingUploadBytes:67108864,maxPendingFrames:2,maxReadbackBytes:67108864,enableReadback:!1,enableEffects:!1,maxSourceTriangles:65536,maxFrameGeometryBytes:16777216,maxPendingGeometryBytes:33554432,maxTupleComparisons:1048576,outputAlpha:"premultiplied",restoreTimeoutMs:1e4,maxFrameRegions:4096,maxFramePageBytes:67108864,maxReadyPageBytes:134217728,blendSpace:"linear",pageBatching:"multi-page",preserveDrawingBuffer:!1,presentationResize:"direct",prepareLayerPrograms:!1,sampling:"exact"}),It=["canvas","onDiagnostic","pixelRatio","maxBackingPixels","maxCommands","maxClipRectangles","maxPreparedVertices","maxClipEdgeTests","maxUploadBytes","maxPendingUploadBytes","maxPendingFrames","maxReadbackBytes","enableReadback","maxSourceTriangles","maxFrameGeometryBytes","maxPendingGeometryBytes","maxTupleComparisons","enableEffects","outputAlpha","restoreTimeoutMs","measureSharedFrames","maxFrameRegions","maxFramePageBytes","maxReadyPageBytes","blendSpace","pageBatching","preserveDrawingBuffer","presentationResize","prepareLayerPrograms","sampling"];function ht(u){return typeof u=="object"&&u!==null}p(ht,"object");function ft(u){if(!ht(u))throw new TypeError("options");let e={};for(let r of It)e[r]=u[r];if(!ht(e.canvas))throw new TypeError("canvas");if(e.onDiagnostic!==void 0&&typeof e.onDiagnostic!="function")throw new TypeError("diagnostic callback");if(e.measureSharedFrames!==void 0&&typeof e.measureSharedFrames!="boolean")throw new TypeError("measureSharedFrames");let t={};for(let r of Object.keys(pe)){let a=e[r]===void 0?pe[r]:e[r];if(r==="enableReadback"||r==="enableEffects"||r==="preserveDrawingBuffer"||r==="prepareLayerPrograms"){if(typeof a!="boolean")throw new TypeError(r)}else if(r==="outputAlpha"){if(a!=="premultiplied"&&a!=="opaque")throw new TypeError(r)}else if(r==="blendSpace"){if(a!=="linear"&&a!=="srgb")throw new TypeError(r)}else if(r==="presentationResize"){if(a!=="direct"&&a!=="stable")throw new TypeError(r)}else if(r==="pageBatching"){if(a!=="multi-page"&&a!=="single-page")throw new TypeError(r)}else if(r==="sampling"){if(a!=="exact"&&a!=="hardware")throw new TypeError(r)}else{if(typeof a!="number"||!Number.isFinite(a)||r!=="pixelRatio"&&!Number.isSafeInteger(a))throw new TypeError(r);let i=r==="restoreTimeoutMs"?3e4:pe[r];if(a<=0||r!=="pixelRatio"&&a>i)throw new RangeError(r)}Object.defineProperty(t,r,{value:a,enumerable:!0})}if(t.presentationResize==="stable"&&t.enableReadback)throw new TypeError("presentationResize");return{surface:e.canvas,configuration:Object.freeze(t),callback:e.onDiagnostic,measureSharedFrames:e.measureSharedFrames===!0}}p(ft,"admitSharedWebGL2Options");var pt=52,ge=341,gt=16368,Ot=33554432,Ut=16777216,Nt=50331648,Dt=67108864,kt=33554432,Ct=100663296;function Y(u){throw Ne(new te(u))}p(Y,"fail");function Ee(u){return(!Number.isSafeInteger(u)||u<4||u>256||u%4!==0)&&Y("device"),{sharedStride:Math.ceil(128/u)*u}}p(Ee,"qualifySharedWebGL2Alignment");function mt(u,e,t){let{sharedStride:r}=Ee(e),a=u.length;(!Number.isSafeInteger(a)||a<0||a>65536)&&Y("budget");let i=a*r,s=[],o=0;for(let l=0;l<a;l++){let g=u[l],f=g.data.byteLength;(!Number.isSafeInteger(g.vertexCount)||g.vertexCount<=0||!Number.isSafeInteger(f)||f<=0||f!==pt*g.vertexCount||f>Ot-o||g.uniform.byteLength!==128)&&Y("budget"),s.push({draw:g,vertexOffset:o,firstVertex:o/pt,uniformOffset:l*r,uniformSize:128}),o+=f}(i>Ut||i>Nt-o)&&Y("budget");let n;if(u.some(l=>l.regionWindow>=0)){let l=t?t.length/12:0,g=Math.ceil(l/ge);(!t||!Number.isSafeInteger(l)||l<=0||l>4096||u.some(v=>v.regionWindow>=g))&&Y("budget");let f=Math.ceil(gt/e)*e,d=[];for(let v=0;v<g;v++)d.push({offset:v*f,data:t.subarray(12*ge*v,Math.min(t.length,12*ge*(v+1)))});n={bytes:(g-1)*f+gt,stride:f,windows:d}}return{vertexBytes:o,uniformBytes:i,sharedRanges:s,regionTable:n}}p(mt,"planSharedWebGL2Arenas");function ve(u){let e=u.sharedRanges;return e.length===1?e[0].draw.data:Et(u,new Float32Array(u.vertexBytes/4))}p(ve,"packSharedWebGL2Vertices");function Et(u,e){for(let t of u.sharedRanges)e.set(t.draw.data,t.vertexOffset/4);return e}p(Et,"fillVertexRows");var re=class{static{p(this,"SharedWebGL2VertexUpload")}rows;writing=!1;write(e,t){if(e.sharedRanges.length<2||this.writing||e.vertexBytes>2*1024*1024){t(ve(e));return}let r=e.vertexBytes/4;(!this.rows||this.rows.length<r)&&(this.rows=new Float32Array(r));let a=this.rows.length===r?this.rows:this.rows.subarray(0,r);this.writing=!0;try{t(Et(e,a))}finally{this.writing=!1}}clear(){this.rows=void 0}};function Te(u){let e=u.sharedRanges,t=e[e.length-1],r=new Uint8Array(t.uniformOffset+t.uniformSize);for(let a of e)r.set(a.draw.uniform,a.uniformOffset);return r}p(Te,"packSharedWebGL2Uniforms");function Re(u){let e=u.windows,t=e[e.length-1];if(e.length===1)return t.data;let r=new Uint32Array((t.offset+t.data.byteLength)/4);for(let a of e)r.set(a.data,a.offset/4);return r}p(Re,"packSharedWebGL2RegionTable");function me(u,e,t){(!Number.isSafeInteger(u)||u<0||!Number.isSafeInteger(e)||e<0||e>t-u)&&Y("backpressure")}p(me,"pending");function ye(u,e){me(e.pendingVertexArenaBytes,u.vertexBytes,Dt),me(e.pendingUniformArenaBytes,u.uniformBytes,kt),me(e.pendingVertexArenaBytes+e.pendingUniformArenaBytes,u.vertexBytes+u.uniformBytes,Ct)}p(ye,"checkSharedWebGL2ArenaCapacity");var vt=new WeakSet;function c(u,e,t){let r=new Pe(u,{cause:e,details:t});return vt.add(r),r}p(c,"glFailure");function D(u){return typeof u=="object"&&u!==null&&vt.has(u)}p(D,"isGLFailure");var Gt=["getContextAttributes","getError","isContextLost","getParameter","getShaderPrecisionFormat","getFramebufferAttachmentParameter","checkFramebufferStatus","bindFramebuffer","bindBuffer","bufferData","bufferSubData","getBufferSubData","readPixels","shaderSource","attachShader","getShaderParameter","getProgramParameter","getShaderInfoLog","getProgramInfoLog","getUniformBlockIndex","getActiveUniformBlockParameter","getUniformIndices","getActiveUniforms","getUniformLocation","useProgram","clientWaitSync","activeTexture","bindTexture","bindRenderbuffer","bindVertexArray","bindSampler","bindBufferRange","enable","disable","colorMask","depthMask","depthFunc","frontFace","clearDepth","clearColor","clear","viewport","scissor","depthRange","blendEquationSeparate","blendFuncSeparate","pixelStorei","texParameteri","texStorage2D","texSubImage2D","renderbufferStorage","framebufferTexture2D","framebufferRenderbuffer","drawBuffers","readBuffer","compileShader","linkProgram","detachShader","uniformBlockBinding","uniform1i","uniform1f","uniform2f","enableVertexAttribArray","disableVertexAttribArray","vertexAttribPointer","vertexAttribDivisor","drawArrays","drawElements","flush"],Mt=["Buffer","Texture","Renderbuffer","Framebuffer","Shader","Program","VertexArray","Sync"],ae=class{static{p(this,"GLNativeSession")}context;gate;diagnostics;timing;gl;owners=new Set;invalidated=!1;cleanupFailure;recordOwners;timingSerial=null;codedTargets=!1;hardwarePages=!1;calls=new Map;qualifiedColorTargets=new WeakSet;qualifiedDepthTargets=new WeakMap;constructor(e,t,r,a){this.context=e,this.gate=t,this.diagnostics=r,this.timing=a;let i=Object.create(null);for(let o of[...Gt,...Mt.flatMap(n=>[n==="Sync"?"fenceSync":"create"+n,"delete"+n])]){let n=e[o];if(t(),typeof n!="function")throw new TypeError(o);let l=n.bind(e);this.calls.set(o,l);let g=a&&o==="texSubImage2D"?(...f)=>{let d=this.recordOwners?this.startTiming():void 0;try{return l(...f)}finally{this.finishTiming("texture-upload",d)}}:l;Object.defineProperty(i,o,{value:p((...f)=>{t();let d=g(...f);if(o==="texSubImage2D"&&this.diagnostics){let v=this.diagnostics,T=f[4]*f[5]*4;(v.totals.pageWriteCalls===Number.MAX_SAFE_INTEGER||T>Number.MAX_SAFE_INTEGER-v.totals.pageWriteBytes)&&(v.saturated=!0),v.totals.pageWriteCalls=Math.min(Number.MAX_SAFE_INTEGER,v.totals.pageWriteCalls+1),v.totals.pageWriteBytes=Math.min(Number.MAX_SAFE_INTEGER,v.totals.pageWriteBytes+T)}return t(),d},"value")})}Object.assign(i,{NO_ERROR:0,OUT_OF_MEMORY:1285,CONTEXT_LOST_WEBGL:37442,ARRAY_BUFFER:34962,ELEMENT_ARRAY_BUFFER:34963,UNIFORM_BUFFER:35345,PIXEL_PACK_BUFFER:35051,PIXEL_UNPACK_BUFFER:35052,DYNAMIC_DRAW:35048,STREAM_READ:35041,TEXTURE_2D:3553,TEXTURE0:33984,TEXTURE1:33985,TEXTURE_MIN_FILTER:10241,TEXTURE_MAG_FILTER:10240,TEXTURE_WRAP_S:10242,TEXTURE_WRAP_T:10243,TEXTURE_BASE_LEVEL:33084,TEXTURE_MAX_LEVEL:33085,NEAREST:9728,NEAREST_MIPMAP_NEAREST:9984,LINEAR_MIPMAP_NEAREST:9985,NEAREST_MIPMAP_LINEAR:9986,LINEAR_MIPMAP_LINEAR:9987,LINEAR:9729,REPEAT:10497,CLAMP_TO_EDGE:33071,MIRRORED_REPEAT:33648,RGBA:6408,RGBA8:32856,SRGB8_ALPHA8:35907,SRGB:35904,UNSIGNED_NORMALIZED:35863,UNSIGNED_BYTE:5121,UNSIGNED_INT:5125,FLOAT:5126,FRAMEBUFFER:36160,DRAW_FRAMEBUFFER:36009,READ_FRAMEBUFFER:36008,RENDERBUFFER:36161,FRAMEBUFFER_COMPLETE:36053,COLOR_ATTACHMENT0:36064,DEPTH_ATTACHMENT:36096,BACK:1029,FRAMEBUFFER_ATTACHMENT_COLOR_ENCODING:33296,FRAMEBUFFER_ATTACHMENT_COMPONENT_TYPE:33297,FRAMEBUFFER_ATTACHMENT_RED_SIZE:33298,FRAMEBUFFER_ATTACHMENT_GREEN_SIZE:33299,FRAMEBUFFER_ATTACHMENT_BLUE_SIZE:33300,FRAMEBUFFER_ATTACHMENT_ALPHA_SIZE:33301,DEPTH_COMPONENT32F:36012,COLOR_BUFFER_BIT:16384,DEPTH_BUFFER_BIT:256,VERTEX_SHADER:35633,FRAGMENT_SHADER:35632,COMPILE_STATUS:35713,LINK_STATUS:35714,HIGH_FLOAT:36338,MAX_TEXTURE_SIZE:3379,MAX_RENDERBUFFER_SIZE:34024,MAX_VIEWPORT_DIMS:3386,MAX_VERTEX_ATTRIBS:34921,MAX_UNIFORM_BLOCK_SIZE:35376,UNIFORM_BUFFER_OFFSET_ALIGNMENT:35380,MAX_UNIFORM_BUFFER_BINDINGS:35375,MAX_VERTEX_UNIFORM_BLOCKS:35371,MAX_FRAGMENT_UNIFORM_BLOCKS:35373,MAX_TEXTURE_IMAGE_UNITS:34930,UNIFORM_BLOCK_DATA_SIZE:35392,UNIFORM_OFFSET:35387,INVALID_INDEX:4294967295,PACK_ALIGNMENT:3333,PACK_ROW_LENGTH:3330,PACK_SKIP_ROWS:3331,PACK_SKIP_PIXELS:3332,UNPACK_ALIGNMENT:3317,UNPACK_ROW_LENGTH:3314,UNPACK_SKIP_ROWS:3315,UNPACK_SKIP_PIXELS:3316,UNPACK_IMAGE_HEIGHT:32878,UNPACK_SKIP_IMAGES:32877,UNPACK_FLIP_Y_WEBGL:37440,UNPACK_PREMULTIPLY_ALPHA_WEBGL:37441,UNPACK_COLORSPACE_CONVERSION_WEBGL:37443,NONE:0,BLEND:3042,DEPTH_TEST:2929,STENCIL_TEST:2960,SCISSOR_TEST:3089,CULL_FACE:2884,DITHER:3024,RASTERIZER_DISCARD:35977,SAMPLE_ALPHA_TO_COVERAGE:32926,SAMPLE_COVERAGE:32928,POLYGON_OFFSET_FILL:32823,FUNC_ADD:32774,ONE:1,ZERO:0,ONE_MINUS_SRC_ALPHA:771,ONE_MINUS_SRC_COLOR:769,DST_COLOR:774,GREATER:516,CCW:2305,TRIANGLES:4,SYNC_GPU_COMMANDS_COMPLETE:37143,ALREADY_SIGNALED:37146,TIMEOUT_EXPIRED:37147,CONDITION_SATISFIED:37148,WAIT_FAILED:37149}),this.gl=i}startTiming(){if(this.timing)try{let e=performance.now();return Number.isFinite(e)?e:void 0}catch{return}}finishTiming(e,t){if(t!==void 0)try{this.timing(e,t,this.timingSerial)}catch{}}observeResource(e){let t=this.diagnostics;if(!t)return;let r=e.page===!0&&e.value!==void 0&&(e.outcome==="owned"||e.outcome==="unknown");if(r!==!!e.diagnosticPageOwned&&(t.pageBytes+=(r?1:-1)*e.bytes,e.diagnosticPageOwned=r,t.highPageBytes=Math.max(t.highPageBytes,t.pageBytes)),e.outcome==="unknown"&&e.accounting==="native"&&!e.diagnosticUnknown){let i=t.unknown,s=i.knownLogicalBytes+e.bytes,o=i.objects+1;(s>Number.MAX_SAFE_INTEGER||o>Number.MAX_SAFE_INTEGER)&&(i.saturated=!0),i.knownLogicalBytes=Math.min(Number.MAX_SAFE_INTEGER,s),i.objects=Math.min(Number.MAX_SAFE_INTEGER,o),i.highKnownLogicalBytes=Math.max(i.highKnownLogicalBytes,i.knownLogicalBytes),i.highObjects=Math.max(i.highObjects,i.objects),e.diagnosticUnknown=!0}}create(e,t=0,r,a){this.gate();let i={kind:e,bytes:t,value:void 0,outcome:"owned",accounting:"native",page:a!==void 0};this.owners.add(i),this.recordOwners?.push(i);let s=this.calls.get(e==="Sync"?"fenceSync":"create"+e),o;try{o=e==="Sync"?s(37143,0):e==="Shader"?s(r):s()}catch(n){throw i.outcome="unknown",i.cleanupCause=n,this.cleanupFailure??={cause:n},this.observeResource(i),n}if(o!==null&&typeof o=="object")i.value=o;else throw i.outcome="deleted",this.owners.delete(i),new Error("WebGL2 allocation returned null: "+e);return a&&(a.reservedPageBytes-=t,this.diagnostics&&(this.diagnostics.reservedPageBytes-=t)),this.observeResource(i),this.gate(),i}cleanup(e){if(e.outcome!=="owned")return e.outcome!=="unknown";if(!e.value)return e.outcome="deleted",this.observeResource(e),this.owners.delete(e),!0;if(this.invalidated)return e.outcome="context-invalidated",this.observeResource(e),this.owners.delete(e),!0;e.outcome="unknown";try{this.calls.get("delete"+e.kind)(e.value);let t=this.calls.get("isContextLost")(),r=this.calls.get("getError"),a;if(this.timing&&e.kind==="Sync"){let i=this.startTiming();try{a=r()}finally{this.finishTiming("sync-delete-error-query",i)}}else a=r();t===!0?(this.invalidated=!0,e.outcome="context-invalidated"):a===0?e.outcome="deleted":e.cleanupCause=a}catch(t){e.cleanupCause=t}return this.observeResource(e),e.outcome!=="unknown"?this.owners.delete(e):this.cleanupFailure??={cause:e.cleanupCause},e.outcome!=="unknown"}lose(){this.invalidated=!0;for(let e of this.owners)e.outcome==="owned"&&(e.outcome="context-invalidated",this.observeResource(e),this.owners.delete(e))}cleanupAll(){let e=!0;for(let t of this.owners)this.cleanup(t)||(e=!1);return e}unknown(){let e=0,t=0;for(let r of this.owners)r.outcome==="unknown"&&r.accounting==="native"&&(e+=r.bytes,t++);return{bytes:e,objects:t}}check(){let e=this.gl.getError();if(e!==0)throw c(e===1285?"WEBGL2_OUT_OF_MEMORY":e===37442?"WEBGL2_CONTEXT_LOST":"WEBGL2_VALIDATION",e)}program(e,t){return this.finishProgram(this.submitProgram(e,t,!0))}preparePrograms(e,t){this.gate();let r=this.context.getExtension;this.gate();let a=typeof r=="function"?r.call(this.context,"KHR_parallel_shader_compile"):null;this.gate();let i=a?.COMPLETION_STATUS_KHR;return this.gate(),i===37297?this.prepareTogether(e,i,t):void 0}async prepareTogether(e,t,r){let a=e.map(([s,o])=>this.submitProgram(s,o,!1)),i=a;for(;i.length;)i=i.filter(({program:s})=>!this.gl.getProgramParameter(s,t)),i.length&&await r();return a.map(s=>this.finishProgram(s))}submitProgram(e,t,r){let a=this.gl,i=this.create("Shader",0,a.VERTEX_SHADER),s=this.create("Shader",0,a.FRAGMENT_SHADER);for(let[l,g]of[[i,e],[s,t]]){let f=l.value;if(a.shaderSource(f,g),a.compileShader(f),r&&!a.getShaderParameter(f,a.COMPILE_STATUS))throw new Error(a.getShaderInfoLog(f)??"Shader compilation")}let o=this.create("Program"),n=o.value;return a.attachShader(n,i.value),a.attachShader(n,s.value),a.linkProgram(n),{program:n,v:i,f:s,verified:r}}finishProgram({program:e,v:t,f:r,verified:a}){let i=this.gl;if(!i.getProgramParameter(e,i.LINK_STATUS)){if(!a){for(let n of[t,r])if(!i.getShaderParameter(n.value,i.COMPILE_STATUS))throw new Error(i.getShaderInfoLog(n.value)??"Shader compilation")}throw new Error(i.getProgramInfoLog(e)??"Program link")}i.detachShader(e,t.value),i.detachShader(e,r.value);let s=this.cleanup(t),o=this.cleanup(r);if(!s||!o)throw c("WEBGL2_CLOSE_UNSAFE",this.cleanupFailure?.cause);return e}block(e,t,r,a,i=0){let s=this.gl,o=s.getUniformBlockIndex(e,t);if(o===s.INVALID_INDEX||s.getActiveUniformBlockParameter(e,o,s.UNIFORM_BLOCK_DATA_SIZE)!==a)throw c("WEBGL2_CONTEXT_LIMIT");let n=s.getUniformIndices(e,[...r]);if(!n||n.some(g=>g===s.INVALID_INDEX))throw c("WEBGL2_CONTEXT_LIMIT");let l=s.getActiveUniforms(e,n,s.UNIFORM_OFFSET);if(l.length!==r.length||l.some((g,f)=>g!==f*16))throw c("WEBGL2_CONTEXT_LIMIT");s.uniformBlockBinding(e,o,i)}workingAttachment(e,t){if(t===null){if(this.qualifiedColorTargets.has(e)){this.check();return}this.attachment(!0),this.qualifiedColorTargets.add(e);return}let r=this.qualifiedDepthTargets.get(e);if(r?.has(t)){this.check();return}this.attachment(!0),r||this.qualifiedDepthTargets.set(e,r=new WeakSet),r.add(t)}attachment(e){let t=this.gl,r=e?t.COLOR_ATTACHMENT0:t.BACK,a=this.recordOwners?this.startTiming():void 0;try{for(let[i,s]of[[t.FRAMEBUFFER_ATTACHMENT_COLOR_ENCODING,e&&!this.codedTargets?t.SRGB:t.LINEAR],[t.FRAMEBUFFER_ATTACHMENT_COMPONENT_TYPE,t.UNSIGNED_NORMALIZED],[t.FRAMEBUFFER_ATTACHMENT_RED_SIZE,8],[t.FRAMEBUFFER_ATTACHMENT_GREEN_SIZE,8],[t.FRAMEBUFFER_ATTACHMENT_BLUE_SIZE,8],[t.FRAMEBUFFER_ATTACHMENT_ALPHA_SIZE,8]])if(t.getFramebufferAttachmentParameter(t.FRAMEBUFFER,r,i)!==s)throw c("WEBGL2_FORMAT_UNSUPPORTED");if(e&&t.checkFramebufferStatus(t.FRAMEBUFFER)!==t.FRAMEBUFFER_COMPLETE)throw c("WEBGL2_FORMAT_UNSUPPORTED")}finally{this.finishTiming(e?"working-framebuffer-validation":"default-framebuffer-validation",a)}this.check()}reset(e,t){let r=this.gl;for(let a of[r.BLEND,r.DEPTH_TEST,r.STENCIL_TEST,r.SCISSOR_TEST,r.CULL_FACE,r.DITHER,r.RASTERIZER_DISCARD,r.SAMPLE_ALPHA_TO_COVERAGE,r.SAMPLE_COVERAGE,r.POLYGON_OFFSET_FILL])r.disable(a);r.colorMask(!0,!0,!0,!0),r.depthMask(!1),r.depthRange(0,1),r.viewport(0,0,e,t),r.scissor(0,0,e,t),r.blendEquationSeparate(r.FUNC_ADD,r.FUNC_ADD),r.activeTexture(r.TEXTURE0),r.bindSampler(0,null),r.bindBuffer(r.PIXEL_UNPACK_BUFFER,null),r.bindBuffer(r.PIXEL_PACK_BUFFER,null);for(let a of[r.UNPACK_ROW_LENGTH,r.UNPACK_SKIP_ROWS,r.UNPACK_SKIP_PIXELS,r.UNPACK_IMAGE_HEIGHT,r.UNPACK_SKIP_IMAGES,r.PACK_ROW_LENGTH,r.PACK_SKIP_ROWS,r.PACK_SKIP_PIXELS])r.pixelStorei(a,0);r.pixelStorei(r.UNPACK_ALIGNMENT,1),r.pixelStorei(r.PACK_ALIGNMENT,1),r.pixelStorei(r.UNPACK_FLIP_Y_WEBGL,!1),r.pixelStorei(r.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),r.pixelStorei(r.UNPACK_COLORSPACE_CONVERSION_WEBGL,r.NONE)}texture(e,t,r,a,i=1){let s=this.gl,o=a?!this.codedTargets:this.hardwarePages;s.bindTexture(s.TEXTURE_2D,e.value),s.texStorage2D(s.TEXTURE_2D,i,o?s.SRGB8_ALPHA8:s.RGBA8,t,r);for(let[n,l]of[[s.TEXTURE_MIN_FILTER,i>1?s.NEAREST_MIPMAP_NEAREST:s.NEAREST],[s.TEXTURE_MAG_FILTER,s.NEAREST],[s.TEXTURE_WRAP_S,s.CLAMP_TO_EDGE],[s.TEXTURE_WRAP_T,s.CLAMP_TO_EDGE],[s.TEXTURE_BASE_LEVEL,0],[s.TEXTURE_MAX_LEVEL,i-1]])s.texParameteri(s.TEXTURE_2D,n,l)}};var Tt=`#version 300 es
precision highp float;
uniform vec2 origin, extent, viewportSize;
out vec2 layerUV;
const vec2 corners[6] = vec2[6](vec2(0,0), vec2(0,1), vec2(1,0), vec2(1,0), vec2(0,1), vec2(1,1));
void main() {
    vec2 corner = corners[gl_VertexID];
    vec2 position = (origin + extent * corner) / viewportSize;
    gl_Position = vec4(2.0 * position.x - 1.0, 1.0 - 2.0 * position.y, 0.0, 1.0);
    layerUV = vec2(corner.x, 1.0 - corner.y);
}`,Rt=`#version 300 es
precision highp float;
uniform sampler2D layerTexture;
in vec2 layerUV;
out vec4 color;
void main() { color = texture(layerTexture, layerUV); }`,yt=`#version 300 es
precision highp float;
uniform sampler2D layerTexture;
uniform vec2 viewportSize, effectMin, effectMax, multiplyRG, multiplyBAddR, addGB;
in vec2 layerUV;
out vec4 color;
void main() {
    color = texture(layerTexture, layerUV);
    vec2 center = vec2(gl_FragCoord.x, viewportSize.y - gl_FragCoord.y);
    if (all(greaterThanEqual(center, effectMin)) && all(lessThan(center, effectMax))) {
        vec3 scale = vec3(multiplyRG, multiplyBAddR.x);
        vec3 add = vec3(multiplyBAddR.y, addGB);
        // Add light in linear premultiplied space and preserve coverage.
        color.rgb = min(color.rgb * scale + color.a * add, vec3(color.a));
    }
}`,J=`layout(std140) uniform DrawUniform {
    vec4 viewport;
    vec4 materialLight;
    vec4 materialDark;
    uvec4 pageUnits0;
    uvec4 pageUnits1;
    uvec4 domain;
    uvec4 samplerPolicy;
    uvec4 pageExecution;
};
`,Wt=`layout(std140) uniform RegionWindow {
    uvec4 regions[1023];
};
`,_t=`    // Prepared positions use top-left backing pixels; the GL viewport starts at (0, 0).
    gl_Position = vec4(2.0 * position.x / viewport.x - 1.0,
        1.0 - 2.0 * position.y / viewport.y, 0.0, 1.0);
    vertexUV = uv;
    vertexLight = light;
    vertexDark = dark;
    drawOpacity = slotOpacity.y;
`,bt=p(u=>`vec4 sampleCodes(vec2 texels, vec2 extent) {
    vec2 shifted = texels - vec2(0.5);
    vec2 first = floor(shifted) + vec2(0.5);
    vec2 weight = fract(shifted);
    vec4 total = vec4(0.0);
    for (int i = 0; i < 4; ++i) {
        vec2 offset = vec2(i & 1, i >> 1);
        vec2 uv = (first + offset) / extent;
        vec4 tap = ${u?"hardwareSampled(uv, 0.0)":"sampled(uv)"};
        if (tap.a > 0.0) {
            vec3 light = clamp(tap.rgb / tap.a, vec3(0.0), vec3(1.0));
            vec3 code = mix(12.92 * light, 1.055 * pow(light, vec3(1.0 / 2.4)) - vec3(0.055),
                greaterThan(light, vec3(0.0031308)));
            vec2 w = mix(vec2(1.0) - weight, weight, offset);
            total += vec4(code, 1.0) * (tap.a * w.x * w.y);
        }
    }
    if (total.a == 0.0) { return vec4(0.0); }
    vec3 code = total.rgb / total.a;
    vec3 light = mix(code / 12.92, pow((code + vec3(0.055)) / 1.055, vec3(2.4)),
        greaterThan(code, vec3(0.04045)));
    return vec4(light * total.a, total.a);
}
`,"codeFilter"),_e=`vec4 tinted(vec4 value) {
    float a = clamp(value.a, 0.0, 1.0);
    // A numerical guard after sampling, never a per-tap recipe change.
    vec3 p = clamp(value.rgb, vec3(0.0), vec3(a));
    vec3 v = p * vertexLight.rgb + (vec3(a) - p) * vertexDark;
    float factor = drawOpacity * vertexLight.a * materialLight.a;
    return vec4(factor * (v * materialLight.rgb + (vec3(a) - v) * materialDark.rgb), factor * a);
}
`,be=p(u=>u?`vec4 finished(vec4 c) {
    float a = clamp(c.a, 0.0, 1.0);
    vec3 u = clamp(a > 0.0 ? c.rgb / a : c.rgb, vec3(0.0), vec3(1.0));
    vec3 e = mix(12.92 * u, 1.055 * pow(u, vec3(1.0 / 2.4)) - vec3(0.055), greaterThan(u, vec3(0.0031308)));
    return vec4(a > 0.0 ? a * e : e, a);
}
`:`vec4 finished(vec4 c) { return c; }
`,"finished"),se=`#version 300 es
precision highp float;
precision highp int;
${J}
${Wt}
layout(location = 0) in vec2 position;
layout(location = 1) in vec2 uv;
layout(location = 2) in vec4 light;
layout(location = 3) in vec3 dark;
layout(location = 4) in vec2 slotOpacity;
out vec2 vertexUV;
out vec4 vertexLight;
out vec3 vertexDark;
flat out float drawOpacity;
flat out uvec4 logicalTrim;
flat out uvec4 contentOrigin;
flat out uint quarterTurn;
// The texture unit that holds the page of the region, and the page's width and height.
flat out uvec3 pageOfRegion;
void main() {
${_t}
    int row = 3 * int(slotOpacity.x);
    logicalTrim = regions[row];
    contentOrigin = regions[row + 1];
    uvec4 last = regions[row + 2];
    quarterTurn = last.x;
    uint unit = 0u;
    for (int i = 1; i < 4; i++) { if (pageUnits0[i] == last.y) { unit = uint(i); } }
    for (int i = 0; i < 4; i++) { if (pageUnits1[i] == last.y) { unit = uint(i + 4); } }
    pageOfRegion = uvec3(unit, last.zw);
}
`,At=`#version 300 es
precision highp float;
precision highp int;
${J}
layout(location = 0) in vec2 position;
layout(location = 1) in vec2 uv;
layout(location = 2) in vec4 light;
layout(location = 3) in vec3 dark;
layout(location = 4) in vec2 slotOpacity;
out vec2 vertexUV;
out vec4 vertexLight;
out vec3 vertexDark;
flat out float drawOpacity;
void main() {
${_t}
}
`,Ae=p(u=>`#version 300 es
precision highp float;
precision highp int;
${J}
in vec2 vertexUV;
in vec4 vertexLight;
in vec3 vertexDark;
flat in float drawOpacity;
layout(location = 0) out vec4 fragmentColor;

${_e}
${be(u)}
void main() { fragmentColor = finished(tinted(vec4(1.0))); }
`,"sharedWebGL2SolidFragment"),ai=Ae(!1),wt=`ivec2 regionIndex(ivec2 logical, ivec2 extent) {
    return ivec2(addressed(logical.x, extent.x, samplerPolicy.x), addressed(logical.y, extent.y, samplerPolicy.y));
}

vec2 regionCoordinate(vec2 coordinate, vec2 extent) {
    vec2 q = coordinate * extent;
    return mix(clamp(q, vec2(0.0), extent), q, notEqual(samplerPolicy.xy, uvec2(0u)));
}
`,Xt=p(u=>`// One texel at (at, level): of the page, addressed by modes on a level of size texels; or, of a region, its logical
${u?`// texel on that level, wrapped or clamped to its logical extent, turned as it is packed and transparent outside its
// content.`:"// texel on that level, clamped to its logical extent, turned as it is packed and transparent outside its content."}
vec4 levelTap(ivec2 at, int level, bool region, ivec2 size, uvec2 modes) {
    ivec2 index;
    if (region) {
        ivec2 clamped = ${u?"regionIndex(at, ivec2(logicalTrim.xy) >> level)":"clamp(at, ivec2(0), (ivec2(logicalTrim.xy) >> level) - ivec2(1))"};
        ivec2 local = clamped - (ivec2(logicalTrim.zw) >> level);
        ivec2 content = ivec2(contentOrigin.xy) >> level;
        if (any(lessThan(local, ivec2(0))) || any(greaterThanEqual(local, content))) { return vec4(0.0); }
        ivec2 packedCoordinate = local;
        switch (quarterTurn) {
            case 1u: packedCoordinate = ivec2(content.y - 1 - local.y, local.x); break;
            case 2u: packedCoordinate = content - ivec2(1) - local; break;
            case 3u: packedCoordinate = ivec2(local.y, content.x - 1 - local.x); break;
            default: break;
        }
        index = (ivec2(contentOrigin.zw) >> level) + packedCoordinate;
    } else {
        index = ivec2(addressed(at.x, size.x, modes.x), addressed(at.y, size.y, modes.y));
    }
    return decodedLevelTap(index, level);
}

vec4 atLevel(vec2 coordinate, int level) {
    ivec2 size = max(ivec2(1), ivec2(pageOfRegion.yz) >> level);
    vec2 extent = vec2(logicalTrim.xy);
    vec2 q = ${u?"regionCoordinate(coordinate, extent)":"clamp(coordinate * extent, vec2(0.0), extent)"};
    vec2 shifted;
    bool region = false;
${u?`    // A region's address modes are clamp, or repeat on an axis that repeats.
    uvec2 modes = samplerPolicy.xy;`:"    uvec2 modes = uvec2(0u);"}
    if (domain.w == 1u) {
        vec2 position = coordinate * vec2(pageOfRegion.yz);
        shifted = position * vec2(size) / vec2(pageOfRegion.yz) - vec2(0.5);${u?"":`
        modes = samplerPolicy.xy;`}
    } else if (domain.z == 1u) {
        shifted = q * vec2(size) / vec2(pageOfRegion.yz) - vec2(0.5);
    } else {
        shifted = q / float(1 << level) - vec2(0.5);
        region = true;
    }
    ivec2 base = ivec2(floor(shifted));
    vec2 weight = fract(shifted);
    // The two taps of each row are mixed first, then the rows, in the order the separate taps were mixed.
    vec4 top = vec4(0.0), bottom = vec4(0.0);
    for (int i = 0; i < 4; i++) {
        vec4 value = levelTap(base + ivec2(i & 1, i >> 1), level, region, size, modes);
        if (i == 0) { top = value; }
        else if (i == 1) { top = mix(top, value, weight.x); }
        else if (i == 2) { bottom = value; }
        else { bottom = mix(bottom, value, weight.x); }
    }
    return mix(top, bottom, weight.y);
}

vec4 mipmapped(vec4 top, vec2 coordinate, float rho) {
    int deepest = int(domain.y);
    float lod = clamp(log2(max(rho, 1e-6)), 0.0, float(deepest));
    if (lod <= 0.0) { return top; }
    int level = int(floor(lod));
    float blend = lod - float(level);
    vec4 near = level == 0 ? top : atLevel(coordinate, level);
    if (level >= deepest || blend == 0.0) { return near; }
    return mix(near, atLevel(coordinate, level + 1), blend);
}`,"mipmapped"),Q=p((u,e,t=!1)=>`#version 300 es
precision highp float;
precision highp int;
${J}
${u?[0,1,2,3,4,5,6,7].map(r=>`uniform highp sampler2D page${r};`).join(`
`):"uniform highp sampler2D page;"}
in vec2 vertexUV;
in vec4 vertexLight;
in vec3 vertexDark;
flat in float drawOpacity;
flat in uvec4 logicalTrim;
flat in uvec4 contentOrigin;
flat in uint quarterTurn;
flat in uvec3 pageOfRegion;
layout(location = 0) out vec4 fragmentColor;

vec3 decoded(vec3 value) {
    return mix(value / 12.92, pow((value + vec3(0.055)) / 1.055, vec3(2.4)),
        greaterThan(value, vec3(0.04045)));
}

vec4 decodedLevelTap(ivec2 index, int level) {
    // Canonical rows retain their CPU order on upload. RGBA8 performs no sRGB decode.
    // Every read of a page is this one fetch${u?" from the unit that holds the region's page":""}.
${u?`    vec4 value;
    switch (pageOfRegion.x) {
${[1,2,3,4,5,6,7].map(r=>`        case ${r}u: value = texelFetch(page${r}, index, level); break;`).join(`
`)}
        default: value = texelFetch(page0, index, level); break;
    }`:"    vec4 value = texelFetch(page, index, level);"}
    return vec4(decoded(value.rgb), value.a);
}

vec4 decodedPageTap(ivec2 index) { return decodedLevelTap(index, 0); }

int wrapped(int value, int period) {
    // GLSL ES leaves negative integer remainder undefined. Both % operands stay non-negative.
    return value < 0 ? period - 1 - ((-1 - value) % period) : value % period;
}

int addressed(int value, int extent, uint mode) {
    if (mode == 0u) { return clamp(value, 0, extent - 1); }
    if (mode == 1u) { return wrapped(value, extent); }
    int period = 2 * extent;
    int index = wrapped(value, period);
    return index >= extent ? period - 1 - index : index;
}
${t?wt:""}
vec4 pageTap(ivec2 index, uvec2 modes) {
    return decodedPageTap(ivec2(addressed(index.x, int(pageOfRegion.y), modes.x),
        addressed(index.y, int(pageOfRegion.z), modes.y)));
}

// The texel of the page at shifted, or, when linear, the four from shifted on, mixed by its fraction: a linear read
// has shifted its position by half a texel. Decode each integer tap before interpolation, including at repeat/mirror
// seams.
vec4 pageTaps(vec2 shifted, bool linear, uvec2 modes) {
    ivec2 base = ivec2(floor(shifted));
    vec4 top = pageTap(base, modes);
    if (!linear) { return top; }
    vec2 weight = fract(shifted);
    return mix(mix(top, pageTap(base + ivec2(1, 0), modes), weight.x),
        mix(pageTap(base + ivec2(0, 1), modes), pageTap(base + ivec2(1, 1), modes), weight.x), weight.y);
}

vec4 regionTap(ivec2 logical) {
    ivec2 index = ${t?"regionIndex(logical, ivec2(logicalTrim.xy))":"clamp(logical, ivec2(0), ivec2(logicalTrim.xy) - ivec2(1))"};
    ivec2 local = index - ivec2(logicalTrim.zw);
    ivec2 size = ivec2(contentOrigin.xy);
    if (any(lessThan(local, ivec2(0))) || any(greaterThanEqual(local, size))) { return vec4(0.0); }
    ivec2 packedCoordinate = local;
    switch (quarterTurn) {
        case 1u: packedCoordinate = ivec2(size.y - 1 - local.y, local.x); break;
        case 2u: packedCoordinate = size - ivec2(1) - local; break;
        case 3u: packedCoordinate = ivec2(local.y, size.x - 1 - local.x); break;
        default: break;
    }
    return decodedPageTap(ivec2(contentOrigin.zw) + packedCoordinate);
}

// The same for the logical texels of the region.
vec4 regionTaps(vec2 shifted, bool linear) {
    ivec2 base = ivec2(floor(shifted));
    vec4 top = regionTap(base);
    if (!linear) { return top; }
    vec2 weight = fract(shifted);
    return mix(mix(top, regionTap(base + ivec2(1, 0)), weight.x),
        mix(regionTap(base + ivec2(0, 1)), regionTap(base + ivec2(1, 1)), weight.x), weight.y);
}

vec4 sampled(vec2 coordinate) {
    // A nearest read and a linear read of the same texels share their taps, and each shifts its position in the
    // expression that computes it.
    if (domain.w == 1u) {
        // Existing preparation bounds these interpolated texel coordinates to 8192 or 2^20.
        vec2 q = coordinate * vec2(pageOfRegion.yz);
        bool linear = samplerPolicy.z == 1u;
        return pageTaps(linear ? q - vec2(0.5) : q, linear, samplerPolicy.xy);
    }
    vec2 extent = vec2(logicalTrim.xy);
    // Clamp after fragment interpolation, before integer conversion.
${t?["    vec2 q = regionCoordinate(coordinate, extent);","    // A region that repeats mixes its four wrapped taps, so that tiles meet as the texels of one image do.","    if (samplerPolicy.z != 1u || samplerPolicy.w == 1u || any(notEqual(samplerPolicy.xy, uvec2(0u)))) {"].join(`
`):["    vec2 q = clamp(coordinate * extent, vec2(0.0), extent);","    if (samplerPolicy.z != 1u || samplerPolicy.w == 1u) {"].join(`
`)}
        bool linear = samplerPolicy.z == 1u;
        return regionTaps(linear ? q - vec2(0.5) : q, linear);
    }
    vec2 r = clamp(q, vec2(0.5), extent - vec2(0.5));
    vec2 trim = vec2(logicalTrim.zw);
    vec2 size = vec2(contentOrigin.xy);
    vec2 c = clamp(r, trim + vec2(0.5), trim + size - vec2(0.5));
    vec2 coverage = min(vec2(1.0), min(max(vec2(0.0), r - trim + vec2(0.5)),
        max(vec2(0.0), trim + size + vec2(0.5) - r)));
    vec2 local = c - trim;
    vec2 packedCoordinate = local;
    switch (quarterTurn) {
        case 1u: packedCoordinate = vec2(size.y - local.y, local.x); break;
        case 2u: packedCoordinate = size - local; break;
        case 3u: packedCoordinate = vec2(local.y, size.x - local.x); break;
        default: break;
    }
    return pageTaps(vec2(contentOrigin.zw) + packedCoordinate - vec2(0.5), true, uvec2(0u)) * (coverage.x * coverage.y);
}

${Xt(t)}
${bt(!1)}
${_e}
${be(e)}
void main() {
    // Derivatives are taken here, where every fragment of the draw runs: the block is the same for all of them.
    vec2 extent = domain.w == 1u ? vec2(pageOfRegion.yz) : vec2(logicalTrim.xy);
    vec2 texels = vertexUV * extent;
    float rho = max(length(dFdx(texels)), length(dFdy(texels)));
    vec4 value = samplerPolicy.z == 2u ? sampleCodes(texels, extent) : sampled(vertexUV);
    if (domain.x == 1u) { value = mipmapped(value, vertexUV, rho); }
    fragmentColor = finished(tinted(value));
}
`,"sampledFragmentSource"),si=Q(!1,!1),ni=Q(!0,!1),zt=`int wrapped(int value, int period) {
    // GLSL ES leaves negative integer remainder undefined. Both % operands stay non-negative.
    return value < 0 ? period - 1 - ((-1 - value) % period) : value % period;
}

int addressed(int value, int extent, uint mode) {
    return mode == 1u ? wrapped(value, extent) : clamp(value, 0, extent - 1);
}
${wt}
// A region that repeats, on one level: the four logical texels around q, each wrapped into the region and read at its
// centre, mixed by hand so that tiles meet as the texels of one image do. A texel of a trimmed margin is transparent.
vec4 hardwareRegionTexel(ivec2 logical, int level) {
    ivec2 index = regionIndex(logical, max(ivec2(1), ivec2(logicalTrim.xy) >> level));
    ivec2 local = index - (ivec2(logicalTrim.zw) >> level);
    ivec2 content = ivec2(contentOrigin.xy) >> level;
    if (any(lessThan(local, ivec2(0))) || any(greaterThanEqual(local, content))) { return vec4(0.0); }
    ivec2 packedCoordinate = local;
    switch (quarterTurn) {
        case 1u: packedCoordinate = ivec2(content.y - 1 - local.y, local.x); break;
        case 2u: packedCoordinate = content - ivec2(1) - local; break;
        case 3u: packedCoordinate = ivec2(local.y, content.x - 1 - local.x); break;
        default: break;
    }
    vec2 size = vec2(max(ivec2(1), ivec2(pageOfRegion.yz) >> level));
    return hardwareTap((vec2((ivec2(contentOrigin.zw) >> level) + packedCoordinate) + vec2(0.5)) / size, float(level));
}

vec4 hardwareRepeatRegion(vec2 q, int level, bool linear) {
    vec2 shifted = q / float(1 << level) - (linear ? vec2(0.5) : vec2(0.0));
    ivec2 base = ivec2(floor(shifted));
    vec4 top = hardwareRegionTexel(base, level);
    if (!linear) { return top; }
    vec2 weight = fract(shifted);
    return mix(mix(top, hardwareRegionTexel(base + ivec2(1, 0), level), weight.x),
        mix(hardwareRegionTexel(base + ivec2(0, 1), level), hardwareRegionTexel(base + ivec2(1, 1), level), weight.x),
        weight.y);
}

`,we=p((u,e,t=!1)=>`#version 300 es
precision highp float;
precision highp int;
${J}
${u?[0,1,2,3,4,5,6,7].map(r=>`uniform highp sampler2D page${r};`).join(`
`):"uniform highp sampler2D page;"}
in vec2 vertexUV;
in vec4 vertexLight;
in vec3 vertexDark;
flat in float drawOpacity;
flat in uvec4 logicalTrim;
flat in uvec4 contentOrigin;
flat in uint quarterTurn;
flat in uvec3 pageOfRegion;
layout(location = 0) out vec4 fragmentColor;

vec4 hardwareTap(vec2 uv, float lod) {
${u?`    switch (pageOfRegion.x) {
${[1,2,3,4,5,6,7].map(r=>`        case ${r}u: return textureLod(page${r}, uv, lod);`).join(`
`)}
        default: return textureLod(page0, uv, lod);
    }`:"    return textureLod(page, uv, lod);"}
}

${t?zt:""}vec4 hardwareLinearRegion(vec2 q, vec2 extent, float scale, float lod) {
    float halfTexel = 0.5 * scale;
    vec2 r = clamp(q, vec2(halfTexel), max(vec2(halfTexel), extent - vec2(halfTexel)));
    vec2 trim = vec2(logicalTrim.zw);
    vec2 size = vec2(contentOrigin.xy);
    vec2 lo = trim + vec2(halfTexel);
    vec2 hi = max(lo, trim + size - vec2(halfTexel));
    vec2 c = clamp(r, lo, hi);
    vec2 coverage = min(vec2(1.0), min(max(vec2(0.0), (r - trim) / scale + vec2(0.5)),
        max(vec2(0.0), (trim + size - r) / scale + vec2(0.5))));
    vec2 local = c - trim;
    vec2 packedCoordinate = local;
    switch (quarterTurn) {
        case 1u: packedCoordinate = vec2(size.y - local.y, local.x); break;
        case 2u: packedCoordinate = size - local; break;
        case 3u: packedCoordinate = vec2(local.y, size.x - local.x); break;
        default: break;
    }
    return hardwareTap((vec2(contentOrigin.zw) + packedCoordinate) / vec2(pageOfRegion.yz), lod)
        * (coverage.x * coverage.y);
}

vec4 hardwareSampled(vec2 coordinate, float rho) {
    float lod = domain.x == 1u ? clamp(log2(max(rho, 1e-6)), 0.0, float(domain.y)) : 0.0;
    if (domain.w == 1u) {
        return hardwareTap(coordinate, lod);
    }
    vec2 extent = vec2(logicalTrim.xy);
${t?["    vec2 q = regionCoordinate(coordinate, extent);","    if (any(notEqual(samplerPolicy.xy, uvec2(0u)))) {","        bool linear = samplerPolicy.z == 1u;","        if (!linear || lod <= 0.0) { return hardwareRepeatRegion(q, 0, linear); }","        int level = int(floor(lod));","        float blend = lod - float(level);","        vec4 near = hardwareRepeatRegion(q, level, true);","        if (level >= int(domain.y) || blend == 0.0) { return near; }","        return mix(near, hardwareRepeatRegion(q, level + 1, true), blend);","    }"].join(`
`):"    vec2 q = clamp(coordinate * extent, vec2(0.0), extent);"}
    if (samplerPolicy.z != 1u) {
        vec2 index = clamp(floor(q), vec2(0.0), extent - vec2(1.0));
        vec2 local = index - vec2(logicalTrim.zw);
        vec2 size = vec2(contentOrigin.xy);
        if (any(lessThan(local, vec2(0.0))) || any(greaterThanEqual(local, size))) { return vec4(0.0); }
        vec2 center = local + vec2(0.5);
        vec2 packedCoordinate = center;
        switch (quarterTurn) {
            case 1u: packedCoordinate = vec2(size.y - center.y, center.x); break;
            case 2u: packedCoordinate = size - center; break;
            case 3u: packedCoordinate = vec2(center.y, size.x - center.x); break;
            default: break;
        }
        return hardwareTap((vec2(contentOrigin.zw) + packedCoordinate) / vec2(pageOfRegion.yz), 0.0);
    }
    if (domain.x == 1u && domain.z == 1u) {
        return hardwareTap(clamp(coordinate, vec2(0.0), vec2(1.0)), lod);
    }
    if (lod <= 0.0) {
        return hardwareLinearRegion(q, extent, 1.0, 0.0);
    }
    int level = int(floor(lod));
    float blend = lod - float(level);
    vec4 near = hardwareLinearRegion(q, extent, float(1 << level), float(level));
    if (level >= int(domain.y) || blend == 0.0) { return near; }
    return mix(near, hardwareLinearRegion(q, extent, float(1 << (level + 1)), float(level + 1)), blend);
}

${bt(!0)}
${_e}
${be(e)}
void main() {
    vec2 extent = domain.w == 1u ? vec2(pageOfRegion.yz) : vec2(logicalTrim.xy);
    vec2 texels = vertexUV * extent;
    float rho = max(length(dFdx(texels)), length(dFdy(texels)));
    vec4 value = samplerPolicy.z == 2u ? sampleCodes(texels, extent) : hardwareSampled(vertexUV, rho);
    fragmentColor = finished(tinted(value));
}
`,"hardwareSampledFragmentSource"),Le=`#version 300 es
precision highp float;
precision highp int;
void main() {
    vec2 position = gl_VertexID == 0 ? vec2(-1.0, -1.0) :
        (gl_VertexID == 1 ? vec2(3.0, -1.0) : vec2(-1.0, 3.0));
    gl_Position = vec4(position, 0.0, 1.0);
}
`,xe=p((u,e=!1)=>`#version 300 es
precision highp float;
precision highp int;
uniform highp sampler2D workingTexture;
uniform bool opaque;${e?`
uniform vec2 outputSize;`:""}
layout(location = 0) out vec4 fragmentColor;
vec3 encoded(vec3 value) {
    return mix(12.92 * value, 1.055 * pow(value, vec3(1.0 / 2.4)) - vec3(0.055),
        greaterThan(value, vec3(0.0031308)));
}
void main() {
    // SRGB8_ALPHA8 integer fetch already decodes RGB; an RGBA8 target holds codes. Both targets use the same GL row.
    ${e?`
    ivec2 size = textureSize(workingTexture, 0);
    vec4 value;
    if (all(equal(size, ivec2(outputSize)))) {
        value = texelFetch(workingTexture, ivec2(gl_FragCoord.xy), 0);
    } else {
        // Resample the premultiplied working target in its blend space, with clamped edge texels.
        vec2 source = gl_FragCoord.xy * vec2(size) / outputSize - vec2(0.5);
        ivec2 base = ivec2(floor(source));
        vec2 weight = fract(source);
        ivec2 lo = ivec2(0);
        ivec2 hi = size - ivec2(1);
        vec4 a = mix(texelFetch(workingTexture, clamp(base, lo, hi), 0),
            texelFetch(workingTexture, clamp(base + ivec2(1, 0), lo, hi), 0), weight.x);
        vec4 b = mix(texelFetch(workingTexture, clamp(base + ivec2(0, 1), lo, hi), 0),
            texelFetch(workingTexture, clamp(base + ivec2(1, 1), lo, hi), 0), weight.x);
        value = mix(a, b, weight.y);
    }`:"vec4 value = texelFetch(workingTexture, ivec2(gl_FragCoord.xy), 0);"}
    if (opaque) {
        fragmentColor = vec4(${u?"clamp(value.rgb, vec3(0.0), vec3(1.0))":"encoded(clamp(value.rgb, vec3(0.0), vec3(1.0)))"}, 1.0);
        return;
    }
    float a = clamp(value.a, 0.0, 1.0);
    vec3 c = clamp(value.rgb, vec3(0.0), vec3(a));
    if (a == 0.0) { fragmentColor = vec4(0.0); }
    else { fragmentColor = ${u?"vec4(c, a)":"vec4(a * encoded(c / a), a)"}; }
}
`,"sharedWebGL2ResolveFragment"),oi=xe(!1);function Lt(u){switch(u){case"normal":return[1,771,1,771];case"add-accumulate":return[1,1,1,1];case"add-preserve":return[1,1,0,1];case"multiply-factor":return[774,771,1,771];case"screen":return[1,769,1,771];case"erase":return[0,771,0,771];default:throw new TypeError("Unsupported shared blend")}}p(Lt,"sharedWebGL2BlendFactors");var Vt=p(()=>{throw c("WEBGL2_LAYER_EFFECT_INVALID")},"effectInvalid"),Ht=p(()=>{throw c("WEBGL2_LAYER_INVALID")},"placementInvalid");function xt(u,e,t,r){return lt(u.enableEffects,u.pixelRatio,e,t,r,Vt)}p(xt,"readWebGL2LayerEffect");function St(u,e,t,r,a,i,s){return ct(u,e,t,r,a,i,s,Ht)}p(St,"readWebGL2LayerPlacement");function ne(u){return[Tt,u?yt:Rt]}p(ne,"webGL2LayerProgramSources");function oe(u,e,t){let r=u.gl,a=t??u.program(...ne(e)),i=p(o=>r.getUniformLocation(a,o),"location");return{program:a,origin:i("origin"),extent:i("extent"),viewport:i("viewportSize"),texture:i("layerTexture"),effect:e?{min:i("effectMin"),max:i("effectMax"),scaleRG:i("multiplyRG"),scaleBAddR:i("multiplyBAddR"),addGB:i("addGB")}:void 0}}p(oe,"createWebGL2LayerProgram");var $=globalThis.setTimeout.bind(globalThis),le=globalThis.clearTimeout.bind(globalThis),Bt=Reflect.apply,w=p(()=>performance.now(),"clock"),ce=2048,Pt=["texture-prepare","texture-upload","working-framebuffer-validation","default-framebuffer-validation","submit","fence-poll","completion-error-query","retire","sync-delete-error-query"];function jt(){return{totals:Object.fromEntries(Pt.map(e=>[e,{count:0,totalMs:0,maxMs:0}])),samples:[],next:0,dropped:0}}p(jt,"createFrameTiming");var qt=Object.freeze({alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1,preserveDrawingBuffer:!1}),Ft=p((u,e)=>u.width===1&&u.height===1&&e.length===4&&e[0]===255&&e[1]===255&&e[2]===255&&e[3]===255,"whitePixel"),ue=["viewport","materialLight","materialDark","pageUnits0","pageUnits1","domain","samplerPolicy","pageExecution"],Be=class{static{p(this,"SharedGLHost")}surface;sharedFrameProfile=Fe;sharedBlendSpace;options;callback;state="new";generation=0;attempt=0;serial=0;firstFailure=null;generationFailure=null;callbackFailureCount=0;lastCallbackFailure=null;cleanupOutcome="not-started";ready;starting;closing;cpu=F();busy=!1;phase;uploading;token={};lossToken;native;context;lostNative;frameTiming;resourceCpu=We();resourceUnknown=Xe();resourceReuse=ze(this.resourceUnknown);resourceHighPending=Ve();resourceHighImages=He();resourceTotals=je();resourceSaturated=!1;resourceReadyBytes=0;resourcePinnedBytes=0;resourcePinnedEntries=0;resourceNative={pageBytes:0,highPageBytes:0,reservedPageBytes:0,highReservedPageBytes:0,unknown:this.resourceUnknown,totals:this.resourceTotals,saturated:!1};pool=fe(this.token,this.resourceReuse);scratch=new dt;vertexUpload=new re;retention=new Ze;records=new Set;settledHandles=new WeakSet;pages=new Map;layers=new ut;layerBytes=0;layerProgram;layerEffectProgram;ticket;limits;framebuffer;program;solidProgram;pagedProgram;repeatPrograms=new Map;effectPrograms=new Map;uniformLocations=new WeakMap;startupTiming;resolveProgram;drawVAO;resolveVAO;pump;restoreTimer;restoreDeadline=0;restoreAttempt=!1;removeListeners;unsafe=!1;retiredUnknownBytes=0;frameDrawCalls=0;presentationSize;retiredUnknownObjects=0;constructor(e){try{let t=ft(e);this.surface=t.surface,this.options=t.configuration,this.sharedBlendSpace=t.configuration.blendSpace,this.callback=t.callback,this.frameTiming=t.measureSharedFrames?jt():void 0}catch(t){throw c("WEBGL2_OPTIONS_INVALID",t)}Object.defineProperty(this,"surface",{writable:!1,configurable:!1}),Object.defineProperty(this,"sharedFrameProfile",{writable:!1,configurable:!1}),Object.defineProperty(this,"sharedBlendSpace",{writable:!1,configurable:!1}),this.cpu.resolve()}recordTiming(e,t,r,a){let i=this.frameTiming,s=w()-t,o=i.totals[e];!Number.isFinite(s)||s<0||(o.count<Number.MAX_SAFE_INTEGER&&(o.count++,o.totalMs+=s,o.maxMs=Math.max(o.maxMs,s)),i.samples.length===ce&&(i.dropped=Math.min(i.dropped+1,Number.MAX_SAFE_INTEGER)),i.samples[i.next]={phase:e,startMs:t,durationMs:s,generation:r,serial:a},i.next=(i.next+1)%ce)}getSharedFrameTiming(){let e=this.frameTiming;if(!e)return null;let t=e.samples.length===ce?e.next:0,r=Array.from({length:e.samples.length},(i,s)=>Object.freeze({...e.samples[(t+s)%ce]})),a=Object.fromEntries(Pt.map(i=>[i,Object.freeze({...e.totals[i]})]));return Object.freeze({totals:Object.freeze(a),recent:Object.freeze(r),dropped:e.dropped})}reservePageDiagnostics(e){this.resourceNative.reservedPageBytes+=e.reservedPageBytes,this.resourceNative.highReservedPageBytes=Math.max(this.resourceNative.highReservedPageBytes,this.resourceNative.reservedPageBytes),this.sampleResourcePending(),this.sampleResourceImages()}pinPageDiagnostics(e){e.pins===0&&this.pages.get(e.source)===e&&(this.resourcePinnedBytes+=e.source.byteLength,this.resourcePinnedEntries++,this.sampleResourceImages())}sampleResourcePending(){qe(this.resourceHighPending,this.resourcePending())}resourcePending(){let e=this.snapshot();return{frames:e.pendingFrames,uploadCreditBytes:e.pendingUploadBytes,pageCreditBytes:e.pendingTextureBytes,readbackCreditBytes:e.pendingReadbackBytes,geometryCreditBytes:e.pendingGeometryBytes,colorCreditBytes:e.pendingColorBytes}}sampleResourceImages(){Ke(this.resourceHighImages,this.resourceImages())}resourceImages(){return{readyBytes:this.resourceReadyBytes,readyEntries:this.pages.size,pinnedReadyBytes:this.resourcePinnedBytes,pinnedReadyEntries:this.resourcePinnedEntries,allocatedLogicalBytes:this.resourceNative.pageBytes,reservedCreditBytes:this.resourceNative.reservedPageBytes}}resourceTotal(e,t){Ye(this.resourceTotals,e,t)&&(this.resourceSaturated=!0)}resourceStatus(){return $e({pending:this.resourcePending(),images:this.resourceImages(),cpu:this.resourceCpu,reuse:this.resourceReuse,unknown:this.resourceUnknown,highPending:this.resourceHighPending,highImages:{...this.resourceHighImages,allocatedLogicalBytes:this.resourceNative.highPageBytes,reservedCreditBytes:this.resourceNative.highReservedPageBytes},totals:this.resourceTotals,saturated:this.resourceSaturated||this.resourceNative.saturated})}stateError(){let e=this.state==="lost"?"WEBGL2_CONTEXT_LOST":this.state==="restoring"?"WEBGL2_CONTEXT_RESTORING":this.state==="stopped"?"WEBGL2_STOPPED":this.state==="closing"||this.state==="closed"?"WEBGL2_CLOSED":this.state==="failed"?"WEBGL2_FAILED":"WEBGL2_NOT_STARTED";return c(e,this.generationFailure?.cause)}active(){if(this.state!=="active")throw this.retention.clear(),this.stateError()}generationState(e){if(e!==this.token||this.state==="lost"||this.state==="closed")throw this.stateError();if((this.phase==="render"||this.phase==="upload")&&this.state!=="active")throw this.stateError();if(this.phase==="upload"&&this.uploading?.upload?.control.revoked)throw this.uploading.upload.control.failure??c("WEBGL2_UPLOAD_ABORTED");if(this.phase==="initialize"&&this.state!=="starting"&&this.state!=="restoring")throw this.stateError()}generationGate(e){if(this.generationState(e),this.lostNative?.())throw this.onLoss(),c("WEBGL2_CONTEXT_LOST");if(this.generationState(e),this.state==="restoring"&&w()>=this.restoreDeadline)throw c("WEBGL2_RESTORE_TIMEOUT")}note(e,t,r,a=null){let i=Object.freeze({code:e,cause:t,phase:r,serial:a,generation:this.generation});this.firstFailure??=i,this.generationFailure??=i;let s=this.callback;return s&&queueMicrotask(()=>{if(this.state==="closed")return;let o=p(n=>{this.callbackFailureCount=Math.min(Number.MAX_SAFE_INTEGER,this.callbackFailureCount+1),this.lastCallbackFailure=Object.freeze({code:"WEBGL2_DIAGNOSTIC_CALLBACK_FAILED",cause:n,phase:"callback",serial:a,generation:i.generation})},"failed");try{Promise.resolve(s.call(void 0,Object.freeze({...i,severity:"error"}))).catch(o)}catch(n){o(n)}}),c(e,t)}rejectUnbound(e){this.ticket&&!this.ticket.bound&&(this.ticket.reject(e),this.ticket=void 0)}start(){if(this.state==="starting"||this.state==="active")return this.starting;if(this.state!=="new"){let e=F();return e.reject(this.stateError()),e.promise}return this.state="starting",this.ready=F(),this.starting=this.ready.promise,queueMicrotask(()=>{this.initialize(!1)}),this.starting}whenReady(){if(this.state==="starting"||this.state==="active"||this.state==="lost"||this.state==="restoring")return this.ready.promise;let e=F();return e.reject(this.stateError()),e.promise}whenIdle(){let e=F(),t=this.state!=="active"&&this.state!=="stopped"?this.stateError():void 0;return Promise.allSettled([...this.records].map(r=>r.done.promise)).then(r=>{let a=r.find(i=>i.status==="rejected");a?.status==="rejected"?e.reject(a.reason):t?e.reject(t):e.resolve()}),e.promise}requestReadback(){let e=F();return this.state!=="active"?e.reject(this.stateError()):this.options.enableReadback?this.ticket?e.reject(c("WEBGL2_READBACK_PENDING")):this.ticket={...e,bound:!1}:e.reject(c("WEBGL2_READBACK_DISABLED")),e.promise}stop(){if(this.state==="closed"||this.state==="closing"||this.state==="failed"||this.state==="stopped")return;this.state="stopped",this.vertexUpload.clear();let e=c("WEBGL2_STOPPED");this.ready?.reject(e),this.cancelRestore(),this.rejectUnbound(e),this.revokeUploads(e)}setTimeout(e,t){let r=$(e,t);return()=>le(r)}cancelRestore(){this.restoreTimer!==void 0&&(le(this.restoreTimer),this.restoreTimer=void 0)}bindListeners(){let e=p(o=>{this.lostNative?.()&&(o.preventDefault(),this.onLoss())},"lost"),t=p(()=>{this.state!=="lost"||this.restoreAttempt||this.lostNative?.()||(this.restoreAttempt=!0,this.state="restoring",this.cpu.promise.then(()=>this.initialize(!0)))},"restored"),r=this.surface.addEventListener.bind(this.surface),a=this.surface.removeEventListener.bind(this.surface),i=!1,s=!1;this.removeListeners=()=>{let o;if(i){i=!1;try{a("webglcontextlost",e)}catch(n){o={cause:n}}}if(s){s=!1;try{a("webglcontextrestored",t)}catch(n){o??={cause:n}}}if(o)throw o.cause},i=!0,r("webglcontextlost",e),s=!0,r("webglcontextrestored",t)}onLoss(){if(this.state==="closed"||this.state==="lost"||this.lossToken===this.token)return;let e=this.state==="closing",t=this.state==="stopped",r=this.state==="active"||this.state==="restoring";this.lossToken=this.token;let a=this.note("WEBGL2_CONTEXT_LOST",void 0,"context");this.native?.lose(),this.layers.dropAll(),this.pool.invalidate(),this.pages.clear(),this.vertexUpload.clear(),this.resourceReadyBytes=0,this.resourcePinnedBytes=0,this.resourcePinnedEntries=0,this.sampleResourceImages(),this.rejectUnbound(a);for(let i of this.pool.detachIdleForClose())this.settledHandles.has(i)||(this.pool.settled(i,"context-invalidated"),this.settledHandles.add(i));for(let i of this.records)i.failure??=a;r&&!this.unsafe?(this.ready?.reject(a),this.cancelRestore(),this.state="lost",this.ready=F(),this.restoreAttempt=!1,this.restoreDeadline=w()+this.options.restoreTimeoutMs,this.restoreTimer=$(()=>{if(this.restoreTimer=void 0,this.state!=="lost"&&this.state!=="restoring")return;let i=this.note("WEBGL2_RESTORE_TIMEOUT",void 0,"restore");this.state="failed",this.ready.reject(i)},this.options.restoreTimeoutMs)):(this.state=e?"closing":t?"stopped":"failed",this.ready?.reject(a),this.cancelRestore()),this.revokeUploads(a),this.busy||(this.retireLost(),this.sweepLayers())}retireLost(){for(let e of[...this.records])e.native.invalidated&&this.retire(e)}async initialize(e){let t=w();this.startupTiming=void 0;let r=this.ready;this.busy=!0,this.cpu=F(),this.phase="initialize";try{if(e&&this.state!=="restoring"||!e&&this.state!=="starting")throw this.stateError();if(e&&(w()>=this.restoreDeadline||this.records.size||this.unsafe))throw c("WEBGL2_RESTORE_TIMEOUT");if(this.generation>=Number.MAX_SAFE_INTEGER||e&&this.attempt>=Number.MAX_SAFE_INTEGER)throw c("WEBGL2_GENERATION_EXHAUSTED");e&&this.attempt++,this.framebuffer=void 0,this.program=void 0,this.solidProgram=void 0,this.pagedProgram=void 0,this.repeatPrograms.clear(),this.resolveProgram=void 0,this.layerProgram=void 0,this.layerEffectProgram=void 0,this.effectPrograms.clear(),this.drawVAO=void 0,this.resolveVAO=void 0,this.limits=void 0,this.native=void 0,this.generation++,this.token={};let a=this.token;this.pool=fe(a,this.resourceReuse);let i=Object.freeze({...qt,preserveDrawingBuffer:this.options.preserveDrawingBuffer}),s=this.surface.getContext("webgl2",i);if(!s)throw c("WEBGL2_CONTEXT_UNAVAILABLE");this.context=s,this.lostNative=s.isContextLost.bind(s),this.generationGate(a),e||this.bindListeners();let o=this.generation,n=new ae(s,()=>this.generationGate(a),this.resourceNative,this.frameTiming?(h,R,m)=>this.recordTiming(h,R,o,m):void 0);n.codedTargets=this.options.blendSpace==="srgb",n.hardwarePages=this.options.sampling==="hardware",this.native=n;let l=n.gl,g=l.getContextAttributes();if(s.canvas!==this.surface||!g||Object.entries(i).some(([h,R])=>g[h]!==R))throw c("WEBGL2_CONTEXT_ATTRIBUTES_UNSUPPORTED");if("drawingBufferColorSpace"in s&&(s.drawingBufferColorSpace="srgb",this.generationGate(a),s.drawingBufferColorSpace!=="srgb"))throw c("WEBGL2_FORMAT_UNSUPPORTED");let f=p((h,R)=>{let m=l.getParameter(h);if(typeof m!="number"||!Number.isSafeInteger(m)||m<R)throw c("WEBGL2_CONTEXT_LIMIT");return m},"integer"),d=f(l.UNIFORM_BUFFER_OFFSET_ALIGNMENT,4);try{Ee(d)}catch(h){throw c("WEBGL2_CONTEXT_LIMIT",h)}f(l.MAX_UNIFORM_BLOCK_SIZE,K),f(l.MAX_UNIFORM_BUFFER_BINDINGS,2),f(l.MAX_VERTEX_UNIFORM_BLOCKS,2),f(l.MAX_FRAGMENT_UNIFORM_BLOCKS,1),f(l.MAX_TEXTURE_IMAGE_UNITS,Z),f(l.MAX_VERTEX_ATTRIBS,5);let v=l.getParameter(l.MAX_VIEWPORT_DIMS);if(!v||v.length!==2||![v[0],v[1]].every(h=>h!==void 0&&Number.isSafeInteger(h)&&h>0))throw c("WEBGL2_CONTEXT_LIMIT");this.limits={alignment:d,texture:f(l.MAX_TEXTURE_SIZE,1),renderbuffer:f(l.MAX_RENDERBUFFER_SIZE,1),viewportWidth:v[0],viewportHeight:v[1]};for(let h of[l.VERTEX_SHADER,l.FRAGMENT_SHADER]){let R=l.getShaderPrecisionFormat(h,l.HIGH_FLOAT);if(!R||R.precision<23||R.rangeMin<126||R.rangeMax<127)throw c("WEBGL2_CONTEXT_LIMIT")}l.bindFramebuffer(l.FRAMEBUFFER,null),n.attachment(!1),this.framebuffer=n.create("Framebuffer").value;let T=n.create("Texture",4);if(n.reset(1,1),n.texture(T,1,1,!0),l.bindFramebuffer(l.FRAMEBUFFER,this.framebuffer),l.framebufferTexture2D(l.FRAMEBUFFER,l.COLOR_ATTACHMENT0,l.TEXTURE_2D,T.value,0),n.attachment(!0),l.framebufferTexture2D(l.FRAMEBUFFER,l.COLOR_ATTACHMENT0,l.TEXTURE_2D,null,0),l.bindFramebuffer(l.FRAMEBUFFER,null),!n.cleanup(T))throw c("WEBGL2_CLOSE_UNSAFE",n.cleanupFailure?.cause);let E=n.codedTargets,y=this.options.sampling==="hardware"?we:Q,_=w(),x=this.options.enableEffects?at:[],L=[[se,y(!1,E)],[At,Ae(E)],[Le,xe(E,this.options.presentationResize==="stable")],...x.map(h=>[Le,ot(h,E)])];this.options.pageBatching==="multi-page"&&L.push([se,y(!0,E)]),this.options.prepareLayerPrograms&&(L.push(ne(!1)),this.options.enableEffects&&L.push(ne(!0)));let I=n.preparePrograms(L,()=>new Promise(h=>$(h,8))),C=I===void 0?void 0:await I;this.generationGate(a);let U=w(),k=0,P=p(async()=>{let h=k++;return C?C[h]:(h>0&&(await new Promise(R=>$(R,0)),this.generationGate(a)),n.program(...L[h]))},"nextProgram");this.program=await P(),n.block(this.program,"DrawUniform",ue,128),n.block(this.program,"RegionWindow",["regions"],K,1);let G=w();this.solidProgram=await P(),n.block(this.solidProgram,"DrawUniform",ue,128);let X=w();this.resolveProgram=await P();let M=w();for(let h of x){let R=await P(),m=l.getUniformBlockIndex(R,"Effect");if(m===l.INVALID_INDEX)throw c("WEBGL2_CONTEXT_LIMIT");l.uniformBlockBinding(R,m,0),this.effectPrograms.set(h,R)}let V=w();if(this.options.pageBatching==="multi-page"){this.pagedProgram=await P(),n.block(this.pagedProgram,"DrawUniform",ue,128),n.block(this.pagedProgram,"RegionWindow",["regions"],K,1),l.useProgram(this.pagedProgram);for(let h=0;h<Z;h++)l.uniform1i(l.getUniformLocation(this.pagedProgram,"page"+h),h);l.useProgram(null)}let H=w();this.options.prepareLayerPrograms&&(this.layerProgram=oe(n,!1,await P()),this.options.enableEffects&&(this.layerEffectProgram=oe(n,!0,await P()))),this.drawVAO=n.create("VertexArray").value,this.resolveVAO=n.create("VertexArray").value,n.check(),this.generationGate(a),this.state="active",this.generationFailure=null;let j=w();this.startupTiming=Object.freeze({generation:o,contextMs:_-t,parallelPrograms:C!==void 0,programPreparationMs:U-_,sampledMs:G-U,solidMs:X-G,resolveMs:M-X,effectsMs:V-M,pagedMs:this.options.pageBatching==="single-page"?0:H-V,finishMs:j-H,totalMs:j-t}),this.cancelRestore(),r.resolve()}catch(a){if(this.state==="lost"&&this.ready!==r){r.reject(c("WEBGL2_CONTEXT_LOST",a));return}let i=D(a)?a.code:e?"WEBGL2_RESTORE_FAILED":"WEBGL2_START_FAILED",s=this.note(i,D(a)?a.cause:a,e?"restore":"startup");this.state!=="closing"&&this.state!=="closed"&&this.state!=="stopped"&&(this.state="failed"),this.cancelRestore(),r.reject(s)}finally{this.phase=void 0,this.busy=!1,this.retireLost(),this.cpu.resolve()}}snapshot(){let e={pendingFrames:this.records.size,pendingUploadBytes:0,pendingReadbackBytes:0,pendingTextureBytes:0,pendingGeometryBytes:0,pendingColorBytes:0,pendingCanonicalBytes:0,serial:this.serial},t=e;for(let r of this.records)t.pendingUploadBytes+=r.storage.upload,t.pendingReadbackBytes+=r.storage.staging+r.storage.output,t.pendingTextureBytes+=r.storage.prepared.pageBytes,t.pendingGeometryBytes+=r.storage.prepared.geometryBytes,t.pendingColorBytes+=r.storage.colorBytes+r.storage.effectBytes,t.pendingCanonicalBytes+=r.canonicalBytes;return e}arenaOwner(){let e=0,t=0;for(let r of this.records)e+=r.vertexArenaBytes,t+=r.uniformArenaBytes;return{pendingVertexArenaBytes:e,pendingUniformArenaBytes:t}}createSharedLayer2D(){if(this.active(),this.busy)throw c("WEBGL2_REENTRANT");if(this.layers.slots.size>=512)throw c("WEBGL2_LAYER_BUDGET");let e=this.layers.open(),t=this,r=Object.freeze({get state(){return t.layers.state(e,t.state,a=>a?.owner.outcome==="owned")},update:p(a=>this.updateLayer(e,a),"update"),dispose:p(()=>this.disposeLayer(r,e),"dispose")});return this.layers.slots.set(r,e),r}getSharedLayerStatus(){return this.layers.status(e=>e?.owner.outcome==="owned",this.layerBytes)}renderSharedFrameWithLayers(e,t){return this.renderOwned(e,void 0,{placements:t})}updateLayer(e,t){return this.layers.write(e,{disposed:p(()=>c("WEBGL2_LAYER_DISPOSED"),"disposed"),admit:p(()=>{if(this.active(),this.busy)throw c("WEBGL2_REENTRANT")},"admit"),pending:p(()=>c("WEBGL2_LAYER_PENDING"),"pending"),render:p(r=>this.renderOwned(t,void 0,{write:r}),"render")})}disposeLayer(e,t){if(this.layers.retire(e,t,()=>c("WEBGL2_LAYER_DISPOSED"))&&!this.busy){this.busy=!0,this.cpu=F(),this.phase="poll";try{this.sweepLayers()}finally{this.phase=void 0,this.busy=!1,this.retireLost(),this.cpu.resolve()}}}sweepLayers(){for(let e of this.layers.garbage){this.layers.garbage.delete(e),this.layerBytes-=e.owner.bytes;let t=e.native;if(!t.cleanup(e.owner)){this.unsafe=!0;let r=this.note("WEBGL2_CLOSE_UNSAFE",t.cleanupFailure?.cause,"cleanup");this.state==="active"&&(this.state="failed",this.revokeUploads(r))}t.invalidated&&t===this.native&&this.onLoss()}}readLayers(e,t,r){if(!Array.isArray(e))throw c("WEBGL2_LAYER_INVALID");let a=e.length;if(a>512)throw c("WEBGL2_LAYER_BUDGET");if(!Number.isSafeInteger(a)||a<0)throw c("WEBGL2_LAYER_INVALID");let i=[],s=this.options.pixelRatio;for(let o=0;o<a;o++){let n=e[o];if(!n||typeof n!="object")throw c("WEBGL2_LAYER_INVALID");let{layer:l,x:g,y:f,width:d,height:v,effect:T}=n,E=T===void 0?void 0:xt(this.options,T,t,r);this.active();let y=this.layers.slots.get(l);if(!y)throw c("WEBGL2_LAYER_INVALID");let _=y.ready;if(!_||_.native!==this.native||_.owner.outcome!=="owned")throw c("WEBGL2_LAYER_NOT_READY");i.push(St(_,g,f,d,v,s,E))}if(i.some(o=>!o.revision.retained))throw c("WEBGL2_LAYER_NOT_READY");return i}finishLayerRecord(e){for(let s of e.layerReads??[])this.layers.unpin(s.revision);let t=e.layerWrite;if(!t){this.sweepLayers();return}let{slot:r,revision:a}=t,i=e.failure;!i&&r.disposed&&(i=c("WEBGL2_LAYER_DISPOSED")),!i&&(this.state!=="active"||e.native.invalidated)&&(i=this.stateError()),!i&&this.unsafe&&(i=c("WEBGL2_CLOSE_UNSAFE",e.native.cleanupFailure?.cause)),!i&&a?.owner.outcome!=="owned"&&(i=c("WEBGL2_RENDER_FAILED")),!i&&a&&this.layers.publish(r,a),a&&this.layers.unpin(a),this.sweepLayers(),!i&&this.unsafe&&(i=c("WEBGL2_CLOSE_UNSAFE",e.native.cleanupFailure?.cause)),!i&&(this.state!=="active"||e.native.invalidated)&&(i=this.stateError()),r.pending=void 0,!i&&r.disposed&&(i=c("WEBGL2_LAYER_DISPOSED")),i?t.done.reject(i):t.done.resolve()}renderSharedFrame(e){return this.renderOwned(e)}stageSharedFrame(e,t){return this.stageOwned(e,t)}stageOwned(e,t){if(this.active(),this.busy)throw c("WEBGL2_REENTRANT");return this.renderOwned(e,{options:t,token:this.token,end:w()+1e4,signal:void 0})}renderOwned(e,t,r){if(this.active(),this.busy)throw c("WEBGL2_REENTRANT");this.busy=!0,this.cpu=F(),this.phase="render";let a,i=0;try{let s,o;try{o=De(()=>{let n=Ie(e);if(!n)throw c("WEBGL2_FRAME_PROFILE_UNSUPPORTED");t&&(t.signal=this.captureSignal(t.options,t.token));let l=r&&"write"in r?r.write:void 0,g=r&&"placements"in r?this.readLayers(r.placements,n.width,n.height):void 0,f=l?{...this.options,pixelRatio:1}:this.options,d=l?"premultiplied":f.outputAlpha,v=Oe(n,this.options.blendSpace,d);if(v)throw c(v==="profile"?"WEBGL2_FRAME_PROFILE_UNSUPPORTED":"WEBGL2_FRAME_INVALID");if(l){let m=he(n,this.layerBytes);if(m)throw c(m==="invalid"?"WEBGL2_LAYER_INVALID":"WEBGL2_LAYER_BUDGET")}let T=Ge(n,f.pixelRatio,f.maxBackingPixels);if(!T)throw c("WEBGL2_BACKING_LIMIT");let{width:E,height:y}=T,_=Me(n,E,y,f,l?void 0:this.retention),x=!l&&!t&&this.ticket&&!this.ticket.bound?this.ticket:void 0,L=t?f.enableReadback:!!x,I=et(_,f),C=tt(I,{rowPitch:L?4*E:0,staging:L?I.colorBytes:0,output:L?I.colorBytes:0}),U=this.limits;if(E>U.texture||y>U.texture||E>U.viewportWidth||y>U.viewportHeight)throw c("WEBGL2_CONTEXT_LIMIT");let k={views:n.pages.map(({source:m},S)=>{let N=_.pageLevels?.[S]??1;return{image:m,region:{x:0,y:0,width:m.width,height:m.height},byteLength:N===1?m.byteLength:Ue(m.width,m.height,N),levels:N}}),commandViews:[],projectionBytes:_.pageBytes,scratchBytes:0};if(k.views.some(({image:m})=>m.width>U.texture||m.height>U.texture))throw c("WEBGL2_CONTEXT_LIMIT");let P={...C,projectionPlan:k};ie(P,this.snapshot());let G=Qe(_,!1);this.active();let X=new Set,M=new Map,V=p(m=>{let S=this.pages.get(k.views[m].image);S?.ready&&S.generation===this.generation&&S.native.outcome==="owned"&&S.levels>=(k.views[m].levels??1)?M.set(m,S):X.add(m)},"trackPage");for(let m of G)"barrier"in m||!m.vertexCount||m.prepared.pageIndex===void 0||V(m.prepared.pageIndex);for(let m of _.effects.groups)m.maskPageIndex!==void 0&&V(m.maskPageIndex);let H=X.size?this.native:void 0,j=H?.startTiming(),h;try{h=it(P,X,this.snapshot(),this.resourceCpu)}finally{H?.finishTiming("texture-prepare",j)}i=h.canonicalBytes,this.active(),ie(P,this.snapshot(),h.canonicalBytes),a=rt(G,f.maxUploadBytes,this.scratch,t?void 0:_.retention,f.pageBatching==="single-page"?1:Z),this.active();let R=mt(a.draws,U.alignment,a.draws.some(m=>m.regionWindow>=0)?Je(n):void 0);return ye(R,this.arenaOwner()),{storage:P,arena:R,batch:a,...h,ticket:x,hits:M,layerWrite:l,layerReads:g}},n=>{s=n})}catch(n){if(t&&this.stageLife(t.token),this.state!=="active")throw this.stateError();if(D(n))throw n;if(n===s){if(n instanceof Ce)throw c(n.reason==="profile"?"WEBGL2_FRAME_PROFILE_UNSUPPORTED":n.reason==="budget"?"WEBGL2_FRAME_BUDGET":n.reason==="precision"?"WEBGL2_PRECISION_UNSUPPORTED":"WEBGL2_FRAME_INVALID",n);if(n instanceof te)throw c(n.reason==="device"?"WEBGL2_CONTEXT_LIMIT":n.reason==="backpressure"?"WEBGL2_BACKPRESSURE":n.reason==="serial"?"WEBGL2_SERIAL_EXHAUSTED":"WEBGL2_FRAME_BUDGET",n,n.details);if(n instanceof ke)throw c("WEBGL2_GEOMETRY_RANGE",n)}throw c("WEBGL2_FRAME_INVALID",n)}return t?this.admitUpload(o,t):this.submit(o)}finally{a?.transferred||(this.resourceCpu.canonicalBytes-=i),a&&!a.transferred&&this.scratch.release(a),this.sweepLayers(),this.phase=void 0,this.busy=!1,this.retireLost(),this.cpu.resolve()}}planRecord(e){let{width:t,height:r,effects:a}=e.storage.prepared,i=[],s=p((T,E,y=0,_=0)=>{let x=i.length,L=Object.freeze({id:x,role:T,byteLength:E,width:y,height:_});return i.push({request:L,key:T+":"+E+":"+L.width+":"+L.height}),x},"add"),o=e.arena.vertexBytes?s("vertex",e.arena.vertexBytes):-1,n=e.arena.uniformBytes?s("uniform",e.arena.uniformBytes):-1,l=e.layerWrite?-1:s("color",e.storage.colorBytes,t,r),g=e.arena.regionTable?s("uniform",e.arena.regionTable.bytes):-1,f=[];for(let{width:T,height:E}of a.levels){let y=4*T*E;f.push(s("color",y,T,E),s("color",y,T,E))}let d=a.groups.map(T=>s("uniform",T.uniform.byteLength)),v=this.pool.plan(i);this.active(),ie(e.storage,this.snapshot(),e.canonicalBytes),ye(e.arena,this.arenaOwner());for(let[T,E]of e.hits)if(this.pages.get(e.storage.projectionPlan.views[T].image)!==E||!E.ready)throw c("WEBGL2_FRAME_INVALID");return{requests:i,plan:v,layout:{vertex:o,uniform:n,regions:g,color:l,effectTargets:f,effectUniforms:d,pageTextures:new Map}}}stageLife(e){if(this.active(),e!==this.token)throw c("WEBGL2_UPLOAD_STALE")}signalRead(e,t){let r;try{r=t()}catch(a){throw this.stageLife(e),c("WEBGL2_UPLOAD_OPTIONS_INVALID",a)}return this.stageLife(e),r}captureSignal(e,t){if(e===void 0)return;if(typeof e!="object"||e===null)throw c("WEBGL2_UPLOAD_OPTIONS_INVALID");let r=this.signalRead(t,()=>e.signal);if(r===void 0)return;if(typeof r!="object"||r===null)throw c("WEBGL2_UPLOAD_OPTIONS_INVALID");let a=this.signalRead(t,()=>r.aborted);if(typeof a!="boolean")throw c("WEBGL2_UPLOAD_OPTIONS_INVALID");if(a)throw this.abortFailure(r,t);let i=this.signalRead(t,()=>r.addEventListener),s=this.signalRead(t,()=>r.removeEventListener);if(typeof i!="function"||typeof s!="function")throw c("WEBGL2_UPLOAD_OPTIONS_INVALID");let o={source:r,add:i,remove:s,token:t,listener:p(()=>{},"listener"),subscribed:!1,aborted:!1,failure:void 0,control:void 0};return o.listener=()=>{o.subscribed&&o.control&&!o.control.revoked&&this.observeAbort(o)},o}abortFailure(e,t){try{let r=e.reason;return this.stageLife(t),c("WEBGL2_UPLOAD_ABORTED",r)}catch(r){return this.stageLife(t),c("WEBGL2_UPLOAD_OPTIONS_INVALID",r)}}observeAbort(e){let t=e.control;if(e.aborted||t?.revoked||t?.transferred||t?.phase==="retired")return;e.aborted=!0,t&&(t.revoked=!0);let r=!this.busy;r&&(this.busy=!0,this.cpu=F(),this.phase="poll");try{let a;try{a=this.abortFailure(e.source,e.token)}catch(i){a=i}e.failure=a,t&&this.revokeUpload(t,a)}finally{r&&(this.phase=void 0,this.busy=!1,this.retireLost(),this.cpu.resolve(),this.schedulePump())}}removeUploadSignal(e){let t=e.signal;if(t?.subscribed){t.subscribed=!1;try{Bt(t.remove,t.source,["abort",t.listener])}catch(r){let a;try{this.stageLife(e.token),a=c("WEBGL2_UPLOAD_OPTIONS_INVALID",r)}catch(i){a=i}e.failure??=a,e.record&&(e.record.failure??=a),e.ready.reject(a)}}}clearUploadAdmission(e){if(e.timer!==void 0){let t=e.timer;e.timer=void 0,le(t)}this.removeUploadSignal(e)}revokeUpload(e,t){if(e.transferred||e.phase==="retired")return;let r=!this.busy;r&&(this.busy=!0,this.cpu=F(),this.phase="poll");try{e.revoked=!0,e.failure??=t;let a=e.record;a&&(a.failure??=e.failure),e.ready.reject(e.failure),this.clearUploadAdmission(e),a&&r&&!a.sync?this.retire(a):this.schedulePump()}finally{r&&(this.phase=void 0,this.busy=!1,this.retireLost(),this.cpu.resolve(),this.schedulePump())}}revokeUploads(e){let t=[...this.records].flatMap(r=>!r.retired&&r.upload&&!r.upload.control.transferred?[r.upload.control]:[]);for(let r of t)r.revoked=!0,r.failure??=e,r.record.failure??=r.failure,r.ready.reject(r.failure);for(let r of t)this.revokeUpload(r,e)}admitUpload(e,t){this.stageLife(t.token);let{requests:r,plan:a,layout:i}=this.planRecord(e),s=this.native,o={token:t.token,generation:this.generation,frameId:e.storage.prepared.frame.frameId,end:t.end,ready:F(),record:void 0,signal:t.signal,timer:void 0,phase:"admitted",transferred:!1,revoked:!1,failure:void 0},n={serial:0,generation:this.generation,storage:e.storage,vertexArenaBytes:e.arena.vertexBytes,uniformArenaBytes:e.arena.uniformBytes,canonicalBytes:e.canonicalBytes,reservedPageBytes:e.canonicalBytes,projections:e.projections,done:F(),leases:[],pages:[],native:s,pool:this.pool,rawOwners:[],readback:void 0,ticket:void 0,pbo:void 0,sync:void 0,failure:void 0,retired:!1,deadline:0};n.upload={control:o,requests:r,plan:a,layout:i,arena:e.arena,batch:e.batch,writes:[],claimed:!1,allocated:!1,writeIndex:0},o.record=n,this.records.add(n),e.batch.transferred=!0,this.reservePageDiagnostics(n);try{let l=t.signal;if(l){l.control=o,l.subscribed=!0;try{Bt(l.add,l.source,["abort",l.listener,{once:!0}])}catch(v){throw this.stageLife(t.token),l.failure??c("WEBGL2_UPLOAD_OPTIONS_INVALID",v)}if(this.stageLife(t.token),l.failure)throw l.failure;let d=this.signalRead(t.token,()=>l.source.aborted);if(typeof d!="boolean")throw c("WEBGL2_UPLOAD_OPTIONS_INVALID");if(d&&this.observeAbort(l),this.stageLife(t.token),l.failure)throw l.failure}if(w()>=o.end)throw c("WEBGL2_UPLOAD_EXPIRED");if(o.failure)throw o.failure;n.pool.claim(a),n.upload.claimed=!0;for(let d of a.leases)n.leases[d.requestId]=d;for(let[d,v]of e.hits)this.pinPageDiagnostics(v),v.pins++,n.pages.push(v),i.pageTextures.set(d,v);let g=this,f=Object.freeze({ready:o.ready.promise,submit(){if(this!==f)throw c("WEBGL2_UPLOAD_INVALID");return g.submitUpload(o)},dispose(){if(this!==f)throw c("WEBGL2_UPLOAD_INVALID");g.revokeUpload(o,c("WEBGL2_UPLOAD_DISPOSED"))}});return o.timer=$(()=>this.revokeUpload(o,c("WEBGL2_UPLOAD_EXPIRED")),Math.max(0,o.end-w())),this.schedulePump(),f}catch(l){let g;try{this.stageLife(t.token),g=o.failure??(D(l)?l:c("WEBGL2_UPLOAD_OPTIONS_INVALID",l))}catch(f){g=f}throw this.revokeUpload(o,g),this.retire(n),g}}allocateRequests(e,t){let r=e.native,a=r.gl;for(let i of t){let{request:s}=i;if(e.leases[s.id])continue;let o=r.create(s.role==="color"?"Texture":"Buffer",s.byteLength),n=e.pool.registerCreated(i,o);if(e.leases[s.id]=n,o.accounting="retention",s.role==="color")r.texture(o,s.width,s.height,!0);else{let l=s.role==="vertex"?a.ARRAY_BUFFER:a.UNIFORM_BUFFER;a.bindBuffer(l,o.value),a.bufferData(l,s.byteLength,a.DYNAMIC_DRAW)}}}allocateUpload(e){let t=e.upload,r=e.native,a=r.gl;for(let l of t.plan.victims)this.disposeHandle(l,r,e.pool);if(this.unsafe)throw c("WEBGL2_CLOSE_UNSAFE");this.allocateRequests(e,t.requests);for(let l=0;l<e.projections.length;l++){let g=e.projections[l];if(!g)continue;let f=e.storage.projectionPlan.views[l],d=f.image,v=f.levels??1,T=r.create("Texture",f.byteLength,void 0,e),E={source:d,native:T,generation:e.generation,white:Ft(d,g),levels:v,minFilter:v>1?a.NEAREST_MIPMAP_NEAREST:a.NEAREST,magFilter:a.NEAREST,wrapS:a.CLAMP_TO_EDGE,wrapT:a.CLAMP_TO_EDGE,ready:!1,pins:1};e.pages.push(E),t.layout.pageTextures.set(l,E),r.texture(T,d.width,d.height,!1,v);for(let[y,{width:_,height:x,offset:L}]of de(d.width,d.height,v).entries())t.writes.push({kind:"page",page:E,pixels:g.subarray(L,L+4*_*x),row:0,level:y,width:_,height:x})}let i=p((l,g,f,d,v)=>{d.byteLength&&t.writes.push({kind:"buffer",target:l,lease:g,offset:f,data:d,unit:v,cursor:0})},"buffer"),{vertex:s,uniform:o,regions:n}=t.layout;s>=0&&i(a.ARRAY_BUFFER,s,0,ve(t.arena),52),o>=0&&i(a.UNIFORM_BUFFER,o,0,Te(t.arena),16),n>=0&&i(a.UNIFORM_BUFFER,n,0,Re(t.arena.regionTable),16);for(let l=0;l<e.storage.prepared.effects.groups.length;l++)i(a.UNIFORM_BUFFER,t.layout.effectUniforms[l],0,e.storage.prepared.effects.groups[l].uniform,16);t.allocated=!0}uploadChunk(e){let t=e.upload,r=t.control,a=e.native,i=a.gl;if(r.revoked){this.retire(e);return}this.phase="upload",this.uploading=e,a.recordOwners=e.rawOwners,r.phase="uploading";let s=!1;try{if(this.stageLife(r.token),w()>=r.end)throw this.revokeUpload(r,c("WEBGL2_UPLOAD_EXPIRED")),r.failure;s=!0,a.reset(e.storage.prepared.width,e.storage.prepared.height),t.allocated||this.allocateUpload(e);let o=4194304;for(;t.writeIndex<t.writes.length;){let n=t.writes[t.writeIndex];if(n.kind==="page"){let l=n.width*4;if(l>4194304)throw c("WEBGL2_FRAME_BUDGET");let g=Math.min(n.height-n.row,Math.floor(o/l));if(g===0)break;i.bindTexture(i.TEXTURE_2D,n.page.native.value);let f=g*l,d=n.row*l;i.texSubImage2D(i.TEXTURE_2D,n.level,0,n.row,n.width,g,i.RGBA,i.UNSIGNED_BYTE,n.pixels.subarray(d,d+f)),n.row+=g,o-=f,n.row===n.height&&t.writeIndex++}else{let l=Math.min(n.data.byteLength-n.cursor,Math.floor(o/n.unit)*n.unit);if(l===0)break;i.bindBuffer(n.target,e.leases[n.lease].handle.resource.value);let g=new Uint8Array(n.data.buffer,n.data.byteOffset+n.cursor,l);i.bufferSubData(n.target,n.offset+n.cursor,g),n.cursor+=l,o-=l,n.cursor===n.data.byteLength&&t.writeIndex++}if(w()>=r.end)throw this.revokeUpload(r,c("WEBGL2_UPLOAD_EXPIRED")),r.failure}a.check()}catch(o){if(!e.failure){let n=this.note(D(o)?o.code:"WEBGL2_RENDER_FAILED",D(o)?o.cause:o,"frame");e.failure=n,this.state==="active"?(this.state="failed",this.revokeUploads(n)):this.revokeUpload(r,n)}}finally{this.uploading=void 0,this.phase="poll";try{s?this.issueUploadFence(e):e.failure&&this.retire(e)}finally{a.recordOwners=void 0}}}issueUploadFence(e){let t=e.native;if(!t.invalidated)try{this.detachContainers(t),e.sync=t.create("Sync"),e.deadline=w()+3e4,t.gl.flush(),t.check()}catch(r){e.failure??=this.note("WEBGL2_SYNC_FAILED",r,"frame",e.serial||null),t.invalidated||(this.unsafe=!0,this.markUnknown(e),this.state==="active"&&(this.state="failed",this.revokeUploads(e.failure))),e.upload&&!e.upload.control.transferred&&this.revokeUpload(e.upload.control,e.failure)}(t.invalidated||!e.sync)&&this.retire(e)}submitUpload(e){if(this.stageLife(e.token),this.busy)throw c("WEBGL2_REENTRANT");if(e.transferred)throw c("WEBGL2_UPLOAD_USED");if(w()>=e.end&&this.revokeUpload(e,c("WEBGL2_UPLOAD_EXPIRED")),e.failure)throw e.failure;if(e.phase!=="ready"||!e.record)throw c("WEBGL2_UPLOAD_NOT_READY");if(this.serial>=Number.MAX_SAFE_INTEGER)throw c("WEBGL2_SERIAL_EXHAUSTED");let t=e.record,r=t.upload,a=t.native,i=a.startTiming();this.busy=!0,this.cpu=F(),this.phase="render";try{this.generationGate(e.token);let s=this.ticket&&!this.ticket.bound?this.ticket:void 0;t.serial=++this.serial,this.frameTiming&&(a.timingSerial=t.serial),t.ticket=s,s&&(s.bound=!0),t.completion=F(),e.transferred=!0,e.phase="submitted",this.clearUploadAdmission(e),a.recordOwners=t.rawOwners;let o=!1;try{if(this.stageLife(e.token),t.failure)throw t.failure;this.generationGate(e.token),o=!0,this.prepareSurface(t),this.drawRecord(t,r.layout,r.arena)}catch(n){t.failure??=!o&&D(n)?n:this.note(D(n)?n.code:"WEBGL2_RENDER_FAILED",D(n)?n.cause:n,"frame",t.serial),this.state==="active"&&(o||!D(n))&&(this.state="failed",this.revokeUploads(t.failure))}if(this.phase="poll",o?this.issueUploadFence(t):this.retire(t),a.recordOwners=void 0,this.schedulePump(),t.failure)throw t.completion.reject(t.failure),t.failure;return Object.freeze({generation:t.generation,frameId:e.frameId,serial:t.serial,completed:t.completion.promise})}finally{i!==void 0&&(a.finishTiming("submit",i),a.timingSerial=null),a.recordOwners=void 0,this.phase=void 0,this.busy=!1,this.retireLost(),this.cpu.resolve()}}submit(e){let t=this.native,r=t.gl,{width:a,height:i}=e.storage.prepared,{requests:s,plan:o,layout:n}=this.planRecord(e),{vertex:l,uniform:g,regions:f}=n,d={serial:this.serial+1,generation:this.generation,storage:e.storage,vertexArenaBytes:e.arena.vertexBytes,uniformArenaBytes:e.arena.uniformBytes,canonicalBytes:e.canonicalBytes,reservedPageBytes:e.canonicalBytes,projections:e.projections,done:F(),leases:[],pages:[],native:t,pool:this.pool,rawOwners:[],readback:void 0,ticket:e.ticket,pbo:void 0,sync:void 0,failure:void 0,retired:!1,deadline:w()+3e4};for(let T of o.leases)d.leases[T.requestId]=T;if(this.records.add(d),this.serial=d.serial,e.batch.transferred=!0,this.reservePageDiagnostics(d),e.ticket&&(e.ticket.bound=!0),e.layerWrite&&(d.layerWrite=e.layerWrite,e.layerWrite.submitted=!0),e.layerReads){d.layerReads=e.layerReads;for(let T of e.layerReads)T.revision.pins++}t.recordOwners=d.rawOwners;let v=t.startTiming();v!==void 0&&(t.timingSerial=d.serial);try{this.pool.claim(o);for(let E of o.victims)this.disposeHandle(E,t,this.pool);if(this.unsafe)throw c("WEBGL2_CLOSE_UNSAFE");if(this.allocateRequests(d,s),d.layerWrite){let E=t.create("Texture",e.storage.colorBytes),y={native:t,owner:E,pins:1,retained:!1};d.layerWrite.revision=y,this.layerBytes+=E.bytes,t.reset(a,i),t.texture(E,a,i,!0)}else this.prepareSurface(d);let T=n.pageTextures;for(let[E,y]of e.hits)this.pinPageDiagnostics(y),y.pins++,d.pages.push(y),T.set(E,y);for(let E=0;E<e.projections.length;E++){let y=e.projections[E];if(!y)continue;let _=e.storage.projectionPlan.views[E],x=_.image,L=_.levels??1,I=t.create("Texture",_.byteLength,void 0,d),C={source:x,native:I,generation:this.generation,white:Ft(x,y),levels:L,minFilter:L>1?r.NEAREST_MIPMAP_NEAREST:r.NEAREST,magFilter:r.NEAREST,wrapS:r.CLAMP_TO_EDGE,wrapT:r.CLAMP_TO_EDGE,ready:!1,pins:1};d.pages.push(C),T.set(E,C),t.texture(I,x.width,x.height,!1,L);for(let[U,{width:k,height:P,offset:G}]of de(x.width,x.height,L).entries())r.texSubImage2D(r.TEXTURE_2D,U,0,0,k,P,r.RGBA,r.UNSIGNED_BYTE,y.subarray(G,G+4*k*P))}l>=0&&(r.bindBuffer(r.ARRAY_BUFFER,d.leases[l].handle.resource.value),this.vertexUpload.write(e.arena,E=>r.bufferSubData(r.ARRAY_BUFFER,0,E))),g>=0&&(r.bindBuffer(r.UNIFORM_BUFFER,d.leases[g].handle.resource.value),r.bufferSubData(r.UNIFORM_BUFFER,0,Te(e.arena))),f>=0&&(r.bindBuffer(r.UNIFORM_BUFFER,d.leases[f].handle.resource.value),r.bufferSubData(r.UNIFORM_BUFFER,0,Re(e.arena.regionTable)));for(let E=0;E<d.storage.prepared.effects.groups.length;E++)r.bindBuffer(r.UNIFORM_BUFFER,d.leases[n.effectUniforms[E]].handle.resource.value),r.bufferSubData(r.UNIFORM_BUFFER,0,d.storage.prepared.effects.groups[E].uniform);this.drawRecord(d,n,e.arena)}catch(T){d.failure=this.note(D(T)?T.code:"WEBGL2_RENDER_FAILED",D(T)?T.cause:T,"frame",d.serial),this.state==="active"&&(this.state="failed",this.revokeUploads(d.failure))}finally{this.scratch.release(e.batch)}if(!t.invalidated){let T=this.phase;this.phase="poll";try{this.detachContainers(t),d.sync=t.create("Sync"),d.deadline=w()+3e4,r.flush(),t.check()}catch(E){d.failure??=this.note("WEBGL2_SYNC_FAILED",E,"frame",d.serial),t.invalidated||(this.unsafe=!0,this.markUnknown(d))}finally{this.phase=T}}if(v!==void 0&&(t.finishTiming("submit",v),t.timingSerial=null),t.recordOwners=void 0,t.invalidated?this.retireLost():d.sync?this.schedulePump():this.retire(d),d.failure)throw d.failure}prepareSurface(e){let t=e.native,{width:r,height:a}=e.storage.prepared,i=this.presentationSize??{width:r,height:a};if(this.presentationSize===void 0&&(this.surface.width!==i.width&&(this.surface.width=i.width),this.generationGate(this.token),this.surface.height!==i.height&&(this.surface.height=i.height),this.generationGate(this.token)),this.surface.width!==i.width||this.surface.height!==i.height)throw new Error("Canvas rejected dimensions");if(this.context.drawingBufferWidth!==i.width||this.context.drawingBufferHeight!==i.height)throw c("WEBGL2_BACKING_LIMIT");this.generationGate(this.token),this.options.presentationResize==="stable"&&(this.presentationSize=i),t.reset(r,a)}drawLayers(e,t,r){let a=e.layerReads;if(!a?.length)return;let i=e.native,s=i.gl;s.bindVertexArray(this.resolveVAO),s.activeTexture(s.TEXTURE0),s.enable(s.BLEND),s.blendFuncSeparate(s.ONE,s.ONE_MINUS_SRC_ALPHA,s.ONE,s.ONE_MINUS_SRC_ALPHA);let o;for(let n of a){let l=this.getLayerProgram(i,n.effect!==void 0);if(o!==l&&(o=l,s.useProgram(l.program),s.uniform1i(l.texture,0),s.uniform2f(l.viewport,t,r)),n.effect&&l.effect){let{left:g,top:f,right:d,bottom:v,scale:T,emission:E}=n.effect,y=l.effect;s.uniform2f(y.min,g,f),s.uniform2f(y.max,d,v),s.uniform2f(y.scaleRG,T[0],T[1]),s.uniform2f(y.scaleBAddR,T[2],E[0]),s.uniform2f(y.addGB,E[1],E[2])}s.bindTexture(s.TEXTURE_2D,n.revision.owner.value),s.uniform2f(l.origin,n.x,n.y),s.uniform2f(l.extent,n.width,n.height),s.drawArrays(s.TRIANGLES,0,6),this.frameDrawCalls++}s.bindTexture(s.TEXTURE_2D,null)}regionRepeatProgram(e,t){let r=this.repeatPrograms.get(t);if(r)return r;let a=e.gl,i=this.options.sampling==="hardware"?we:Q,s=e.program(se,i(t,e.codedTargets,!0));if(e.block(s,"DrawUniform",ue,128),e.block(s,"RegionWindow",["regions"],K,1),a.useProgram(s),t)for(let o=0;o<Z;o++)a.uniform1i(a.getUniformLocation(s,"page"+o),o);else a.uniform1i(a.getUniformLocation(s,"page"),0);return this.repeatPrograms.set(t,s),s}getLayerProgram(e,t){let r=t?this.layerEffectProgram:this.layerProgram;if(r)return r;let a=oe(e,t);return t?this.layerEffectProgram=a:this.layerProgram=a,a}uniformLocation(e,t,r){let a=this.uniformLocations.get(t);if(a===void 0&&(a=new Map,this.uniformLocations.set(t,a)),a.has(r))return a.get(r);let i=e.getUniformLocation(t,r);return a.set(r,i),i}drawRecord(e,t,r){this.frameDrawCalls=0;let a=e.native,i=a.gl,{width:s,height:o,frame:n}=e.storage.prepared,{vertex:l,uniform:g,regions:f,color:d,pageTextures:v}=t,T=(e.layerWrite?.revision?.owner??e.leases[d].handle.resource).value;i.bindFramebuffer(i.FRAMEBUFFER,this.framebuffer),i.framebufferTexture2D(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,T,0),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.DEPTH_ATTACHMENT,i.RENDERBUFFER,null),a.workingAttachment(T,null),i.drawBuffers([i.COLOR_ATTACHMENT0]);let E=n.clearColor,y=n.clearAlpha,_=this.options.blendSpace;i.clearColor(y*ee(_,E>>>16),y*ee(_,E>>>8),y*ee(_,E),y),i.clear(i.COLOR_BUFFER_BIT);let x,L=-1,I=[],C=r.regionTable,U,k=p(()=>{if(U=void 0,x=this.program,L=-1,i.activeTexture(i.TEXTURE0),i.useProgram(x),i.bindVertexArray(this.drawVAO),l>=0){i.bindBuffer(i.ARRAY_BUFFER,e.leases[l].handle.resource.value);for(let[h,R,m]of[[0,2,0],[1,2,8],[2,4,16],[3,3,32],[4,2,44]])i.enableVertexAttribArray(h),i.vertexAttribPointer(h,R,i.FLOAT,!1,52,m),i.vertexAttribDivisor(h,0)}i.uniform1i(this.uniformLocation(i,this.program,"page"),0),i.enable(i.BLEND)},"bindDraw"),P=new Map,G=p(h=>{let R=P.get(h);return R===void 0&&(R=v.get(h).white&&n.regions.every(m=>m.pageIndex!==h||m.logicalWidth===1&&m.logicalHeight===1&&m.trimX===0&&m.trimY===0),P.set(h,R)),R},"plainPage"),X=this.options.sampling==="hardware",M=p(h=>h==="repeat"?i.REPEAT:h==="mirror-repeat"?i.MIRRORED_REPEAT:i.CLAMP_TO_EDGE,"wrapToken"),V=p((h,R)=>{let m=R.filter==="linear",S=m?i.LINEAR:i.NEAREST,N=R.mipmapFilter==="linear"&&h.levels>1?m?i.LINEAR_MIPMAP_LINEAR:i.NEAREST_MIPMAP_LINEAR:S,b=R.samplingDomain==="page",A=b?M(R.addressU):i.CLAMP_TO_EDGE,B=b?M(R.addressV):i.CLAMP_TO_EDGE;h.minFilter!==N&&(i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MIN_FILTER,N),h.minFilter=N),h.magFilter!==S&&(i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MAG_FILTER,S),h.magFilter=S),h.wrapS!==A&&(i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_S,A),h.wrapS=A),h.wrapT!==B&&(i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_T,B),h.wrapT=B)},"syncHardwarePage"),H=p((h,R)=>{let m=R.filter==="linear",S=m?i.LINEAR:i.NEAREST,N=R.mipmapFilter==="linear"&&h.levels>1?m?i.LINEAR_MIPMAP_LINEAR:i.NEAREST_MIPMAP_LINEAR:S,b=R.samplingDomain==="page",A=b?M(R.addressU):i.CLAMP_TO_EDGE,B=b?M(R.addressV):i.CLAMP_TO_EDGE;return h.minFilter!==N||h.magFilter!==S||h.wrapS!==A||h.wrapT!==B},"needsHardwareSync"),j=p(h=>{let R=h.draw,m=R.prepared.material,S=R.prepared.pageIndex,N=S===void 0||R.pages.length===1&&G(R.pages[0]),b=!N&&m.samplingDomain==="region"&&(m.addressU!=="clamp-to-edge"||m.addressV!=="clamp-to-edge"),A=N?this.solidProgram:b?this.regionRepeatProgram(a,R.pages.length>1):R.pages.length>1?this.pagedProgram:this.program;A!==x&&(i.useProgram(A),x=A),R.regionWindow>=0&&R.regionWindow!==L&&(L=R.regionWindow,i.bindBufferRange(i.UNIFORM_BUFFER,1,e.leases[f].handle.resource.value,L*C.stride,K));let B=S===void 0?void 0:v.get(R.pages[0]);i.bindTexture(i.TEXTURE_2D,B===void 0?null:B.native.value),X&&!N&&B!==void 0&&V(B,m);for(let O=1;O<R.pages.length;O++){let z=R.pages[O],W=v.get(z),q=X&&H(W,m);I[O]===z&&!q||(i.activeTexture(i.TEXTURE0+O),I[O]!==z&&(i.bindTexture(i.TEXTURE_2D,W.native.value),I[O]=z),q&&V(W,m),i.activeTexture(i.TEXTURE0))}i.bindBufferRange(i.UNIFORM_BUFFER,0,e.leases[g].handle.resource.value,h.uniformOffset,128),U!==m.blend&&(i.blendFuncSeparate(...Lt(m.blend)),U=m.blend),i.drawArrays(i.TRIANGLES,h.firstVertex,R.vertexCount),this.frameDrawCalls++},"drawOne");if(this.drawLayers(e,s,o),k(),e.storage.prepared.effects.groups.length===0)for(let h of r.sharedRanges)j(h);else{let h=t.effectTargets.map(b=>e.leases[b].handle.resource.value),R=p((b,A,B,O)=>{i.bindFramebuffer(i.FRAMEBUFFER,this.framebuffer),i.framebufferTexture2D(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,b,0),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.DEPTH_ATTACHMENT,i.RENDERBUFFER,null),a.workingAttachment(b,null);let z=O?B.x-O.x:0,W=O?O.height-(B.y-O.y)-B.height:0;i.viewport(z,W,B.width,B.height),i.scissor(z,W,B.width,B.height),A&&(i.clearColor(0,0,0,0),i.clear(i.COLOR_BUFFER_BIT))},"setTarget"),m=e.storage.prepared.effects.groups,S=new Map(r.sharedRanges.map(b=>[b.draw.prepared.command.ordinal,b])),N=p((b,A,B,O,z)=>{let W=A==="composite";R(B,!W,b.rect,W?b.parent:void 0);let q=this.effectPrograms.get(A);i.useProgram(q),i.bindVertexArray(this.resolveVAO),i.activeTexture(i.TEXTURE0),i.bindTexture(i.TEXTURE_2D,O),i.uniform1i(this.uniformLocation(i,q,"sourceTexture"),0),W?(i.activeTexture(i.TEXTURE1),i.bindSampler(1,null),i.bindTexture(i.TEXTURE_2D,b.maskPageIndex===void 0?O:v.get(b.maskPageIndex).native.value),i.uniform1i(this.uniformLocation(i,q,"maskTexture"),1),i.activeTexture(i.TEXTURE0+2),i.bindSampler(2,null),i.bindTexture(i.TEXTURE_2D,z??O),i.uniform1i(this.uniformLocation(i,q,"glowTexture"),2),i.activeTexture(i.TEXTURE0),i.enable(i.BLEND),i.blendFuncSeparate(i.ONE,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA)):i.disable(i.BLEND),i.bindBufferRange(i.UNIFORM_BUFFER,0,e.leases[t.effectUniforms[m.indexOf(b)]].handle.resource.value,0,nt),i.drawArrays(i.TRIANGLES,0,3),this.frameDrawCalls++,i.activeTexture(i.TEXTURE0+2),i.bindTexture(i.TEXTURE_2D,null),I[2]=void 0,i.activeTexture(i.TEXTURE1),i.bindTexture(i.TEXTURE_2D,null),I[1]=void 0,i.activeTexture(i.TEXTURE0),i.bindTexture(i.TEXTURE_2D,null)},"effectPass");i.enable(i.SCISSOR_TEST);try{st(n.commands,m,h,T,{enter:p((b,A)=>{R(b,!0,A.rect),i.viewport(-A.rect.x,A.rect.y+A.rect.height-o,s,o),k()},"enter"),leave:p(()=>{},"leave"),pass:N,resume:p((b,A)=>{R(b,!1,A.parent),i.viewport(-A.parent.x,A.parent.y+A.parent.height-o,s,o),k()},"resume"),draw:p(b=>{let A=S.get(b);A&&j(A)},"draw")})}finally{!a.invalidated&&this.state==="active"&&i.disable(i.SCISSOR_TEST)}}for(let h=1;h<I.length;h++)I[h]!==void 0&&(i.activeTexture(i.TEXTURE0+h),i.bindTexture(i.TEXTURE_2D,null),i.activeTexture(i.TEXTURE0));if(e.layerWrite){a.check();return}if(i.disable(i.BLEND),i.bindFramebuffer(i.FRAMEBUFFER,null),i.drawBuffers([i.BACK]),a.attachment(!1),i.useProgram(this.resolveProgram),i.bindVertexArray(this.resolveVAO),i.bindTexture(i.TEXTURE_2D,T),i.uniform1i(this.uniformLocation(i,this.resolveProgram,"workingTexture"),0),i.uniform1i(this.uniformLocation(i,this.resolveProgram,"opaque"),this.options.outputAlpha==="opaque"?1:0),this.presentationSize!==void 0){let h=this.presentationSize;i.viewport(0,0,h.width,h.height),i.scissor(0,0,h.width,h.height),i.uniform2f(this.uniformLocation(i,this.resolveProgram,"outputSize"),h.width,h.height)}i.drawArrays(i.TRIANGLES,0,3),this.frameDrawCalls++,e.ticket&&(e.pbo=a.create("Buffer",e.storage.staging),i.bindBuffer(i.PIXEL_PACK_BUFFER,e.pbo.value),i.bufferData(i.PIXEL_PACK_BUFFER,e.storage.staging,i.STREAM_READ),i.readBuffer(i.BACK),i.readPixels(0,0,s,o,i.RGBA,i.UNSIGNED_BYTE,0),i.bindBuffer(i.PIXEL_PACK_BUFFER,null)),a.check()}disposeHandle(e,t,r){if(this.settledHandles.has(e))return;r.detach(e);let a=t.cleanup(e.resource);t.invalidated&&(t.lose(),r.invalidate(),this.onLoss()),r.settled(e,a?e.resource.outcome==="context-invalidated"?"context-invalidated":"destroyed":"unknown"),this.settledHandles.add(e),a||(this.unsafe=!0)}schedulePump(){this.pump!==void 0||![...this.records].some(e=>!e.retired&&(!e.upload||e.sync||e.failure||e.upload.control.phase!=="ready"))||(this.pump=$(()=>{this.pump=void 0,this.poll()},0))}detachContainers(e){let t=e.gl;for(let[r,a]of[[this.drawVAO,[[0,2],[1,2],[2,4],[3,3],[4,2]]]])if(r){t.bindVertexArray(r),t.bindBuffer(t.ARRAY_BUFFER,null);for(let[i,s]of a)t.disableVertexAttribArray(i),t.vertexAttribPointer(i,s,t.FLOAT,!1,0,0),t.vertexAttribDivisor(i,0);t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,null)}t.bindVertexArray(null),t.bindBuffer(t.ARRAY_BUFFER,null),t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,null),t.bindBufferRange(t.UNIFORM_BUFFER,0,null,0,128),t.bindBufferRange(t.UNIFORM_BUFFER,1,null,0,K),t.bindBuffer(t.UNIFORM_BUFFER,null),this.options.enableEffects&&(t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,null)),t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,null),t.bindRenderbuffer(t.RENDERBUFFER,null),this.framebuffer&&(t.bindFramebuffer(t.FRAMEBUFFER,this.framebuffer),t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,null,0),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.RENDERBUFFER,null)),t.bindFramebuffer(t.FRAMEBUFFER,null),t.useProgram(null)}poll(){if(this.busy){this.schedulePump();return}this.busy=!0,this.cpu=F(),this.phase="poll";let e=!1;try{for(let t of[...this.records]){if(t.retired)continue;if(t.native.invalidated){this.retire(t);continue}let r=t.upload;if(r&&!r.control.transferred&&!t.sync){if(t.failure){this.retire(t);continue}r.control.phase!=="ready"&&!e&&(e=!0,this.uploadChunk(t));continue}if(t.sync){try{if(w()>=t.deadline)throw c("WEBGL2_SYNC_TIMEOUT");let a=t.native,i=a.gl,s=a.startTiming(),o;s!==void 0&&(a.timingSerial=t.serial||null);try{o=i.clientWaitSync(t.sync.value,0,0)}finally{a.finishTiming("fence-poll",s)}if(o===i.TIMEOUT_EXPIRED){if(w()<t.deadline)continue;throw c("WEBGL2_SYNC_TIMEOUT")}if(o!==i.ALREADY_SIGNALED&&o!==i.CONDITION_SATISFIED)throw c("WEBGL2_SYNC_FAILED",o);let n=a.startTiming();try{a.check()}finally{a.finishTiming("completion-error-query",n)}if(w()>=t.deadline)throw c("WEBGL2_SYNC_TIMEOUT");if(r&&!r.control.transferred){let l=t.sync;if(t.sync=void 0,!t.native.cleanup(l))throw c("WEBGL2_CLOSE_UNSAFE",t.native.cleanupFailure?.cause);if(t.native.invalidated){t.native.lose(),this.onLoss(),this.retire(t);continue}if(t.failure){this.retire(t);continue}if(this.stageLife(r.control.token),w()>=r.control.end){this.revokeUpload(r.control,c("WEBGL2_UPLOAD_EXPIRED")),this.retire(t);continue}r.writeIndex===r.writes.length&&(r.control.phase="ready",r.control.ready.resolve(Object.freeze({generation:t.generation,frameId:r.control.frameId})));continue}if(t.failure?t.completion?.reject(t.failure):t.completion?.resolve(),t.ticket&&!t.failure){let{width:l,height:g,frame:f}=t.storage.prepared,d=new Uint8Array(t.storage.output);i.bindBuffer(i.PIXEL_PACK_BUFFER,t.pbo.value),i.getBufferSubData(i.PIXEL_PACK_BUFFER,0,d),i.bindBuffer(i.PIXEL_PACK_BUFFER,null),t.native.check();let v=4*l;for(let T=0;T<Math.floor(g/2);T++)for(let E=0;E<v;E++){let y=T*v+E,_=(g-1-T)*v+E,x=d[y];d[y]=d[_],d[_]=x}if(w()>=t.deadline)throw c("WEBGL2_SYNC_TIMEOUT");t.readback=Object.freeze({generation:t.generation,serial:t.serial,frameId:f.frameId,width:l,height:g,format:"rgba8unorm",sourceFormat:"rgba8unorm",colorSpace:"srgb",alphaMode:this.options.outputAlpha,bytes:d})}}catch(a){t.failure??=this.note(D(a)?a.code:"WEBGL2_READBACK_FAILED",a,"readback",t.serial||null),t.native.invalidated||(this.unsafe=!0,this.markUnknown(t)),this.state==="active"&&(this.state="failed",this.revokeUploads(t.failure))}finally{this.frameTiming&&(t.native.timingSerial=null)}this.retire(t)}}}finally{this.phase=void 0,this.busy=!1,this.retireLost(),this.cpu.resolve(),this.schedulePump()}}markUnknown(e){e.pool.invalidate();for(let t of e.leases)t&&!this.settledHandles.has(t.handle)&&(t.handle.resource.outcome="unknown",e.native.observeResource(t.handle.resource),e.pool.settled(t.handle,"unknown"),this.settledHandles.add(t.handle));for(let t of e.rawOwners)t.outcome==="owned"&&(t.outcome="unknown",e.native.observeResource(t));for(let t of e.pages)t.native.outcome="unknown",e.native.observeResource(t.native);for(let t of e.layerReads??[])t.revision.owner.outcome="unknown",e.native.observeResource(t.revision.owner);e.pbo&&(e.pbo.outcome="unknown",e.native.observeResource(e.pbo)),e.sync&&(e.sync.outcome="unknown",e.native.observeResource(e.sync))}retire(e){if(e.retired)return;e.retired=!0;let t=e.native,r=e.upload,a=t.startTiming(),i=t.timingSerial;a!==void 0&&(t.timingSerial=e.serial||null),r&&(r.control.phase="retired",this.clearUploadAdmission(r.control));try{if(r?.claimed)for(let s of r.plan.victims)this.disposeHandle(s,t,e.pool);if(t.invalidated&&e.pool.invalidate(),e.failure||this.state!=="active"||t.invalidated||this.unsafe)for(let s of e.leases)s&&this.disposeHandle(s.handle,t,e.pool);else{let s=e.pool.reserveReturns(e.leases);try{e.pool.publishReturns(s)}catch(o){for(let n of e.pool.cancelReturns(s))this.disposeHandle(n,t,e.pool);throw o}for(let o of s.transient)this.disposeHandle(o,t,e.pool)}for(let s of e.pages)if(this.pages.get(s.source)===s&&s.pins===1&&(this.resourcePinnedBytes-=s.source.byteLength,this.resourcePinnedEntries--),s.pins--,this.sampleResourceImages(),!e.failure&&!t.invalidated&&this.state==="active"&&!this.unsafe){let o=this.pages.get(s.source);if(o===s)continue;if(o){s.pins===0&&!t.cleanup(s.native)&&(this.unsafe=!0);continue}let n=0;for(let l of this.pages.values())n+=l.source.byteLength;for(let[l,g]of this.pages)this.pages.size<256&&n+s.source.byteLength<=this.options.maxReadyPageBytes||g.pins>0||(this.pages.delete(l),n-=g.source.byteLength,this.resourceReadyBytes-=g.source.byteLength,this.resourceTotal("readyCapacityEvictions",1),this.sampleResourceImages(),t.cleanup(g.native)||(this.unsafe=!0));!this.unsafe&&this.pages.size<256&&n+s.source.byteLength<=this.options.maxReadyPageBytes?(s.ready=!0,this.pages.set(s.source,s),this.resourceReadyBytes+=s.source.byteLength,s.pins>0&&(this.resourcePinnedBytes+=s.source.byteLength,this.resourcePinnedEntries++),this.sampleResourceImages()):s.pins===0&&!t.cleanup(s.native)&&(this.unsafe=!0)}else s.pins===0&&(this.pages.get(s.source)===s&&(this.pages.delete(s.source),this.resourceReadyBytes-=s.source.byteLength,this.sampleResourceImages()),t.cleanup(s.native)||(this.unsafe=!0));if(e.pbo&&!t.cleanup(e.pbo)&&(this.unsafe=!0),e.sync&&!t.cleanup(e.sync)&&(this.unsafe=!0),r||e.layerWrite)for(let s of e.rawOwners)s===e.layerWrite?.revision?.owner||s.accounting==="retention"||e.pages.some(o=>o.native===s&&(o.pins>0||this.pages.get(o.source)===o))||t.cleanup(s)||(this.unsafe=!0)}catch(s){this.unsafe=!0,e.failure??=this.note("WEBGL2_CLOSE_UNSAFE",s,"cleanup",e.serial)}finally{t.cleanupFailure&&(this.unsafe=!0),this.finishLayerRecord(e),this.unsafe&&(e.failure??=this.note("WEBGL2_CLOSE_UNSAFE",t.cleanupFailure?.cause,"cleanup",e.serial),this.state!=="closing"&&this.state!=="closed"&&this.state!=="stopped"&&(this.state="failed",this.revokeUploads(e.failure))),this.resourceCpu.canonicalBytes-=e.canonicalBytes,this.resourceNative.reservedPageBytes-=e.reservedPageBytes,e.reservedPageBytes=0,e.projections=[],r&&this.scratch.release(r.batch),this.records.delete(e),e.ticket&&(e.failure?e.ticket.reject(e.failure):e.readback?e.ticket.resolve(e.readback):e.ticket.reject(c("WEBGL2_READBACK_FAILED")),this.ticket===e.ticket&&(this.ticket=void 0)),e.failure?e.done.reject(e.failure):e.done.resolve(),e.failure?e.completion?.reject(e.failure):e.completion?.resolve(),r&&(e.failure&&(r.control.failure??=e.failure,r.control.ready.reject(e.failure)),r.control.signal&&(r.control.signal.control=void 0),r.control.signal=void 0,r.control.record=void 0,r.writes.length=0,r.layout.pageTextures.clear()),a!==void 0&&(t.finishTiming("retire",a),t.timingSerial=i)}}close(){if(this.closing)return this.closing;let e=F();this.closing=e.promise,this.state="closing",this.vertexUpload.clear(),this.cleanupOutcome="pending",this.cancelRestore(),this.retention.clear();let t=c("WEBGL2_CLOSED");return this.ready?.reject(t),this.rejectUnbound(t),this.revokeUploads(t),this.layers.dropAll(),this.layers.slots.clear(),this.cpu.promise.then(async()=>{await Promise.allSettled([...this.records].map(s=>s.done.promise));let a=this.native?.cleanupFailure,i=p(s=>{try{s()}catch(o){this.unsafe=!0,a??={cause:o}}},"attempt");if(i(()=>{if(this.native&&!this.native.invalidated)try{this.detachContainers(this.native),this.native.check()}catch(s){if(!this.native.invalidated)throw s}}),i(()=>{for(let s of this.pool.detachIdleForClose())i(()=>this.disposeHandle(s,this.native,this.pool))}),i(()=>this.pool.invalidate()),this.pages.clear(),this.resourceReadyBytes=0,this.resourcePinnedBytes=0,this.resourcePinnedEntries=0,this.sampleResourceImages(),i(()=>this.sweepLayers()),i(()=>{this.native&&!this.native.cleanupAll()&&(this.unsafe=!0)}),a??=this.native?.cleanupFailure,i(()=>this.removeListeners?.()),this.removeListeners=void 0,this.pump!==void 0){let s=this.pump;this.pump=void 0,i(()=>le(s))}this.state="closed",this.cleanupOutcome=this.unsafe?"unsafe":"safe",this.unsafe?e.reject(c("WEBGL2_CLOSE_UNSAFE",a?.cause)):e.resolve()}),this.closing}getStartupTiming(){return this.startupTiming}getSessionStatus(){return Object.freeze({state:this.state==="active"?"ready":this.state,generation:this.generation,attempt:this.attempt,firstFailure:this.firstFailure,generationFailure:this.generationFailure})}getStatus(){let e=this.snapshot();return Object.freeze({state:this.state,generation:this.generation,lastSerial:this.serial,pendingFrames:e.pendingFrames,pendingUploadBytes:e.pendingUploadBytes,pendingReadbackBytes:e.pendingReadbackBytes,firstFailure:this.firstFailure,generationFailure:this.generationFailure,callbackFailureCount:this.callbackFailureCount,lastCallbackFailure:this.lastCallbackFailure,cleanupOutcome:this.cleanupOutcome})}observeSharedPreparation(){return this.retention.observe()}getFrameDrawCalls(){return this.frameDrawCalls}getSharedStatus(){let e=this.snapshot(),t=this.native?.unknown()??{bytes:0,objects:0},r=this.pool.getStatus();return Object.freeze({host:this.getStatus(),pendingGeometryBytes:e.pendingGeometryBytes,pendingColorBytes:e.pendingColorBytes,pendingCanonicalBytes:e.pendingCanonicalBytes,resources:this.resourceStatus(),retention:Object.freeze({idleBytes:r.idleBytes,idleEntries:r.idleEntries,reservedBytes:r.reservedBytes,reservedEntries:r.reservedEntries,unknownBytes:r.unknownBytes,unknownEntries:r.unknownEntries,unknownNativeBytes:this.retiredUnknownBytes+t.bytes,unknownNativeObjects:this.retiredUnknownObjects+t.objects})})}};function Kt(u){return new Be(u)}p(Kt,"createSharedWebGL2Host");export{Kt as createSharedWebGL2Host};
