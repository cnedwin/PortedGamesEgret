// Generated from StarBanner and vendored Egret sources. See vendor/LICENSE, vendor/NOTICE and third-party licences.
import{$ as U,A as Xe,Aa as nt,Ba as ot,Ca as we,Da as at,Ea as lt,Fa as ct,Ga as ht,H as Ke,Ha as ut,Ia as ye,Ja as dt,Ka as ft,La as xe,Ta as pt,Ua as mt,Va as gt,W as Je,Wa as vt,X as Qe,Xa as bt,Ya as wt,Za as yt,a as A,aa as pe,da as Ze,e as We,ea as et,f as Ue,fa as ie,g as je,ga as le,h as $e,i as qe,ia as ce,ja as X,ma as tt,qa as me,r as Ye,s as He,ta as it,ua as st,va as ge,wa as rt,xa as se,ya as ve,za as be}from"./chunk-AYPOBQFR.mjs";import{a as b}from"./chunk-2PKRZAXY.mjs";function Se(a){return a.geometry.topology==="triangles"&&a.material.depthWrite&&!a.material.billboard&&!a.material.screenSpace}b(Se,"writesSceneDepth3D");function Me(a){return a.isTransparent||a.transmission>0}b(Me,"transparent");function*xt(a,e,t,i,r,s){let n=[],o=new Map,l=!1,c=!1,u=!1,h=a.overrideMaterial?.isDisposed?void 0:a.overrideMaterial;function d(g,p,T,S,C,L){if(!p.visible||p.isDisposed||L<=0)return;let M=g.geometry,D={mesh:g,geometry:M,material:p,start:C,count:L,depth:0};!S&&Me(p)&&p.softness>0&&(u=!0);let E=s>1&&!g.isInstanced&&!T&&!g.skeleton&&!M.morphTargets.length&&!p.billboard&&!p.screenSpace&&!p.wireframe&&(S?!Array.isArray(g.material):!Me(p))?[M.id,p.id,S,S?!1:g.receiveShadow].join("/"):"";E&&o.set(E,(o.get(E)??0)+1),n.push({item:D,mirrored:T,shadow:S,group:E})}b(d,"add");function*f(g,p,T=!1){if(yield void 0,!g.visible&&!T)return;let S=g.scale,C=S[0]*S[1]*S[2]<0,L=p!==C;if(g.kind==="light"){let M=g;M.castShadow&&M.intensity>0&&["directional","spot","point"].includes(M.lightType)&&(l=!0)}else if(g.kind==="mesh"){let M=g,D=M.geometry;if(!D.isDisposed&&D.drawCount&&D.getAttribute("position")){let v=r&&M.castShadow;c||=v;let E=b((_,P,k)=>{let z=M.materialAt(_);z.visible&&(M.layers&e.layerMask&&d(M,h??z,L,!1,P,k),v&&D.topology==="triangles"&&!z.billboard&&d(M,z,L,!0,P,k))},"range");if(Array.isArray(M.material)&&D.groups.length)for(let _ of D.groups)E(_.materialIndex,_.start,_.count),yield void 0;else E(0,0,D.drawCount)}}for(let M of g.children)yield*f(M,L,g instanceof tt&&g.levels.some(D=>D.object===M))}b(f,"visit");let m=!1;for(let g=a.parent;g;g=g.parent){let p=g.scale;p[0]*p[1]*p[2]<0&&(m=!m)}yield*f(a,m);let y=l&&c;for(let{item:g,mirrored:p,shadow:T,group:S}of n){if(T&&!y){yield void 0;continue}let C=g.material,L=i!==void 0&&se(C),M=T?"depth":L?i:t,D=!T&&!L&&C.transmission>0&&C.shading==="standard",v=!T&&y&&g.mesh.receiveShadow,E=!T&&u&&!Me(C),_=S&&(o.get(S)??0)>=s?2:1;for(let P=0;P<_;P++){let k={item:g,mirrored:p,kind:M,shadows:y,soft:u,grab:D,batch:P===1};yield k,v&&(yield{...k,shadows:!1}),E&&(C.softness>0&&(yield{...k,soft:!1},v&&(yield{...k,soft:!1,shadows:!1})),Se(g)&&(yield{...k,kind:"scene-depth"}))}}}b(xt,"preparationDraws3D");var De=["internal","geometry","instances","animation","materials","textures","targets","canvas","shadows","post","readback"];function Yt({size:a,format:e,mipLevelCount:t=1,sampleCount:i=1}){let[r=1,s=1,n=1]=a,o=e.startsWith("bc")||e.startsWith("etc2-")||e.startsWith("astc-"),l=o?4:1,c=o?e.startsWith("bc1-")||e.startsWith("etc2-rgb8unorm")?8:16:e==="rgba16float"?8:4,u=0;for(let h=0;h<t;h++)u+=Math.ceil(r/l)*Math.ceil(s/l),r=Math.max(1,Math.floor(r/2)),s=Math.max(1,Math.floor(s/2));return u*c*n*i}b(Yt,"textureBytes");var he=class{static{b(this,"WebGPUMemoryTracker3D")}#s;#t={};#r=new WeakMap;#h;#o=0;#u=0;constructor(e){if(e!==void 0&&(!Number.isSafeInteger(e)||e<0))throw new A("WORLD3D_INPUT_INVALID","memoryBudgetBytes");this.#s=e;for(let t of De)this.#t[t]={bytes:0,count:0}}prepare(e){let t=this.#h,i=[];this.#h=i;try{return e()}catch(r){for(let s of i)try{this.destroy(s)}catch{}throw r}finally{this.#h=t}}buffer(e,t,i){let r=e.createBuffer(i);return this.charge(r,t,i.size),r}texture(e,t,i){let r=e.createTexture(i);return this.charge(r,t,Yt(i)),r}charge(e,t,i){if(this.#r.has(e))return;this.#h?.push(e);let r=this.#t[t];this.#r.set(e,{usage:r,bytes:i}),r.bytes+=i,r.count++,this.#o+=i,this.#u=Math.max(this.#u,this.#o)}destroy(e){if(!e)return;e.destroy();let t=this.#r.get(e);t&&(this.#r.delete(e),t.usage.bytes-=t.bytes,t.usage.count--,this.#o-=t.bytes)}forgetDevice(){this.#r=new WeakMap,this.#o=0;for(let e of De)this.#t[e]={bytes:0,count:0}}snapshot(){let e={};for(let i of De)e[i]=Object.freeze({...this.#t[i]});let t=this.#s===void 0?0:Math.max(0,this.#o-this.#s);return Object.freeze({budgetBytes:this.#s,usedBytes:this.#o,peakBytes:this.#u,overBudget:t>0,excessBytes:t,byCategory:Object.freeze(e)})}};var Ht=4,Te=32,Mt=Te*16,Xt=512,Kt=4,Jt=8,Tt=1,K=b(a=>Object.freeze({status:a}),"missing");function St(a,e){return!a||!e?K("unavailable"):e<a?K("inverted"):e===a?K("equal"):Object.freeze({status:"ready",milliseconds:Number(e-a)/1e6})}b(St,"interval");function re(a,e){a.span.time=K(e);for(let{cell:t}of a.samples)t.time=a.span.time}b(re,"fail");function Qt(a,e){let t=0n,i=0n,r;for(let{index:s,cell:n}of a.samples){let o=e[s]??0n,l=e[s+1]??0n;n.time=St(o,l),!o||!l?r="unavailable":(o<i||l<o)&&(r??="inverted"),t||(t=o),i=l}a.span.time.status==="pending"&&(a.span.time=r?K(r):St(t,i))}b(Qt,"publish");async function Zt(a,e){try{if(await a.read.mapAsync(Tt),a.batch!==e)return;try{e.words=new BigUint64Array(a.read.getMappedRange()).slice(),e.words.length<e.samples.length*2&&(e.words=null)}finally{a.read.unmap()}}catch{e.words=null}}b(Zt,"readSlot");function Dt(a,e){delete a.batch,a.queries.destroy(),e.destroy(a.resolve),e.destroy(a.read)}b(Dt,"release");function ei(a,e,t,i){let r=0,s=0;for(let n of a)r+=n.drawCalls,s+=n.triangles;return Object.freeze({drawCalls:r,triangles:s,cpuSubmissionMs:t,reflections:Object.freeze(i),passes:Object.freeze(a),get gpuTime(){return e.time},get gpuCoverage(){let n=0,o=0,l=0;for(let{gpuTime:c}of a)c.status!=="disabled"&&(n++,c.status==="ready"&&o++,c.status==="pending"&&l++);return Object.freeze({total:n,ready:o,pending:l,validRatio:n?o/n:null})}})}b(ei,"summary");var Ae=class{static{b(this,"Capture")}slot;span;passes=[];samples=[];encoded=new Map;active=[];reflections={rendered:0,reused:0};view="main";viewIndex=-1;cpuMs=0;count=0;constructor(e,t){this.slot=e,this.span={time:K(t)}}},ue=class{static{b(this,"WebGPUFrameRecorder3D")}memory;#s=[];#t;constructor(e){this.memory=e}get current(){return this.#t}acquire(e){let t=this.#s.find(s=>!s.batch);if(t||this.#s.length>=Ht)return t;let i=e.createQuerySet({type:"timestamp",count:Te*2}),r;try{r=this.memory.buffer(e,"readback",{size:Mt,usage:Xt|Kt});let s=this.memory.buffer(e,"readback",{size:Mt,usage:Jt|Tt}),n={queries:i,resolve:r,read:s};return this.#s.push(n),n}catch(s){throw i.destroy(),this.memory.destroy(r),s}}capture(e,t,i,r){if(this.#t)throw new A("WORLD3D_INPUT_INVALID","nested frame measurement");this.poll();let s,n=r?t?"context-lost":"unsupported":"disabled";if(r&&!t&&e.features?.has("timestamp-query"))try{s=this.acquire(e),n=s?"pending":"busy"}catch{n="unavailable"}let o=new Ae(s,n);this.#t=o;try{let l=i();if(l&&typeof l.then=="function")throw Promise.resolve(l).catch(()=>{}),new A("WORLD3D_INPUT_INVALID","frame measurement must be synchronous");return s&&this.#s.includes(s)&&(o.encoded.size||o.active.length?(re(o,"unavailable"),this.discard(s)):o.samples.length?this.resolve(e,s,o):o.span.time=K("unavailable")),ei(o.passes,o.span,o.cpuMs,o.reflections)}catch(l){throw s&&this.#s.includes(s)&&this.discard(s),l}finally{this.#t=void 0}}discard(e){this.#s.splice(this.#s.indexOf(e),1),Dt(e,this.memory)}resolve(e,t,i){let r={span:i.span,samples:i.samples};t.batch=r;try{let s=e.createCommandEncoder(),n=r.samples.length*2;s.resolveQuerySet(t.queries,0,n,t.resolve,0),s.copyBufferToBuffer(t.resolve,0,t.read,0,n*8),e.queue.submit([s.finish()]),Zt(t,r)}catch{re(r,"unavailable"),this.discard(t)}}poll(){for(let e=this.#s.length-1;e>=0;e--){let t=this.#s[e];if(!t)continue;let i=t.batch;!i||i.words===void 0||(i.words===null?(re(i,"unavailable"),this.discard(t)):(Qt(i,i.words),delete t.batch))}}reset(e){let t=e?"context-lost":"unavailable";this.#t&&re(this.#t,t);for(let i of this.#s)i.batch&&re(i.batch,t),Dt(i,this.memory);this.#s.length=0}begin(e,t,i,r,s,n,o){let l=this.#t;if(!l)return e.beginRenderPass(t);let c={time:l.span.time},u={view:l.view,viewIndex:l.viewIndex,kind:i,stage:n,width:r,height:s,...o?{shadowMapSizes:Object.freeze(o)}:{},drawCalls:0,triangles:0,cpuSubmissionMs:0,get gpuTime(){return c.time}},h=l.count++*2;l.slot&&c.time.status==="pending"&&(h<Te*2?t.timestampWrites={querySet:l.slot.queries,beginningOfPassWriteIndex:h,endOfPassWriteIndex:h+1}:(l.span.time=K("overflow"),c.time=l.span.time));let d=l.encoded.get(e);return d||(d=[],l.encoded.set(e,d)),d.push({pass:u,index:h,cell:c}),l.active.push({pass:u,start:performance.now()}),e.beginRenderPass(t)}record(e){let t=this.#t?.active.at(-1)?.pass;t&&(t.drawCalls++,t.triangles+=e)}end(e,t=!1){e.end();let i=this.#t?.active.pop();i&&(t&&(i.pass.drawCalls=i.pass.triangles=1),i.pass.cpuSubmissionMs=performance.now()-i.start,Object.freeze(i.pass))}submitted(e){let t=this.#t;if(!t)return;let i=t.encoded.get(e);if(i){for(let r of i)t.passes.push(r.pass),r.cell.time.status==="pending"&&t.samples.push(r);t.encoded.delete(e)}}};var ti=64,ii=8,si=2,At=16,Ee=4,Q=2,ne="rgba16float",oe="rgba8unorm",ri={down:mt,up:gt,fxaa:wt,ssao:pt,dof:vt},de=class{static{b(this,"PostChainWebGPU3D")}metrics;scene=new X(1,1,{format:"rgba16f",depthTexture:!0,name:"world3d.post.scene"});mask=new X(1,1,{name:"world3d.post.mask"});maskMaterial=(()=>{let e=new Ke("unlit",{side:"double"});return e.fog=!1,e.toneMapped=!1,e})();#s;#t;#r;#h;#o;#u;#A;#$=new Map;#y=new Map;#a=[];#e=[];#x;#n;#d;#f=0;#N=new Float32Array(ht);#p;#O;#i;#l;#M={inverseProjection:new Float32Array(16)};#V;#m;#g;#E=1;#P=1;constructor(e,t,i){this.metrics=i,this.#t=t,this.#s=e,this.#r=e.createBindGroupLayout({entries:[{binding:0,visibility:Q,buffer:{}},{binding:1,visibility:Q,texture:{}},{binding:2,visibility:Q,sampler:{}},{binding:3,visibility:Q,texture:{}},{binding:4,visibility:Q,texture:{sampleType:"depth"}},{binding:5,visibility:Q,texture:{}},{binding:6,visibility:Q,texture:{}}]}),this.#h=e.createPipelineLayout({bindGroupLayouts:[this.#r]}),this.#o=e.createSampler({magFilter:"linear",minFilter:"linear",addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge"}),this.#u=this.#t.texture(e,"post",{size:[1,1],format:oe,usage:Ee|si}),e.queue.writeTexture({texture:this.#u},new Uint8Array(4),{},[1,1]),this.#A=this.#u.createView(),this.#i=this.#t.texture(e,"post",{size:[1,1],format:"depth24plus",usage:Ee|At}),this.#l=this.#i.createView()}surface(e,t,i,r){if(e&&e.width===t&&e.height===i)return e;let s=this.#t.prepare(()=>{let n=this.#t.texture(this.#s,"post",{size:[t,i],format:r,usage:At|Ee});return{texture:n,view:n.createView(),width:t,height:i}});return this.#t.destroy(e?.texture),s}pipeline(e,t,i){let r=e==="composite"?this.#g:void 0,s=r?"composite|"+r.key:e,n=s+"/"+t+(i?"/add":""),o=this.#y.get(n);if(o)return o;let l=this.#$.get(s);l||this.#$.set(s,l=this.#s.createShaderModule({code:e==="composite"?bt(r?.wgsl):ri[e],label:"post/"+s}));let c={color:{srcFactor:"one",dstFactor:"one"},alpha:{srcFactor:"one",dstFactor:"one"}};return o=this.#s.createRenderPipeline({label:"post/"+n,layout:this.#h,vertex:{module:l,entryPoint:"vertexMain"},fragment:{module:l,entryPoint:"fragmentMain",targets:[{format:t,...i?{blend:c}:{}}]},primitive:{topology:"triangle-list"}}),this.#y.set(n,o),o}pass(e,t,i,r,s,n,o,l,c,u=this.#E,h=this.#P){let d=this.#s,f=this.#e[this.#f];f||(f=this.#e[this.#f]={buffer:this.#t.buffer(d,"post",{size:this.#N.byteLength,usage:ti|ii}),group:void 0,source:void 0,bloom:void 0,depth:void 0,ao:void 0,mask:void 0}),this.#f++;let m=this.#N,y=this.#V??this.#l,g=this.#m??this.#A,p=this.#p??this.#A;ut(m,o,l,this.#M,this.#m!==void 0,this.#E,this.#P,this.#g,this.#O),d.queue.writeBuffer(f.buffer,0,m);let T=g===s?this.#A:g;(!f.group||f.source!==i||f.bloom!==r||f.depth!==y||f.ao!==T||f.mask!==p)&&(f.group=d.createBindGroup({layout:this.#r,entries:[{binding:0,resource:{buffer:f.buffer}},{binding:1,resource:i},{binding:2,resource:this.#o},{binding:3,resource:r},{binding:4,resource:y},{binding:5,resource:T},{binding:6,resource:p}]}),f.source=i,f.bloom=r,f.depth=y,f.ao=T,f.mask=p);let S=this.metrics.begin(e,{colorAttachments:[{view:s,loadOp:n?"load":"clear",storeOp:"store",clearValue:[0,0,0,0]}]},"postprocess",u,h,c);S.setPipeline(t),S.setBindGroup(0,f.group),S.draw(3),this.metrics.end(S,!0)}run(e,t,i,r,s,n,o,l,c,u,h,d){this.#f=0,this.#M=s,this.#V=i,this.#m=void 0,this.#g=void 0,this.#E=n,this.#P=o,this.#p=r,this.#O=r?h:void 0;let f=this.#A;if(h.ssao&&i&&h.ssaoIntensity>0){let p=this.#n=this.surface(this.#n,n,o,oe);this.pass(e,this.pipeline("ssao",oe,!1),t,f,p.view,!1,[Math.max(h.ssaoRadius,.001),h.ssaoIntensity,h.ssaoBias,0],[0,0,0,0],"ssao"),this.#m=p.view}if(h.dof&&i&&h.dofRadius>0){let p=this.#d=this.surface(this.#d,n,o,ne);this.pass(e,this.pipeline("dof",ne,!1),t,f,p.view,!1,[h.dofFocus,Math.max(h.dofRange,.001),h.dofRadius,0],[0,0,0,0],"dof"),t=p.view}let m=ft(h,n,o);if(m>0){let p=this.pipeline("down",ne,!1),T=this.pipeline("up",ne,!0),S=n,C=o,L=t;for(let M=0;M<m;M++){let D=S,v=C;S=Math.max(S>>1,1),C=Math.max(C>>1,1);let E=this.#a[M]=this.surface(this.#a[M],S,C,ne);this.pass(e,p,L,f,E.view,!1,[1/D,1/v,h.bloomThreshold,Math.min(Math.max(h.bloomKnee,0),1)],[M===0?1:0,0,0,0],"bloom-down",S,C),L=E.view}for(let M=m-1;M>0;M--){let D=this.#a[M],v=this.#a[M-1];this.pass(e,T,D.view,f,v.view,!0,[1/D.width,1/D.height,0,0],[0,0,0,0],"bloom-up",v.width,v.height)}}this.#g=i&&h.custom?.wgsl!==void 0?h.custom:void 0;let y=m>0?this.#a[0].view:f,g=new Float32Array(8);if(h.fxaa){let p=this.#x=this.surface(this.#x,n,o,oe);xe(g,h,m,d,!0),this.pass(e,this.pipeline("composite",oe,!1),t,y,p.view,!1,[...g.subarray(0,4)],[...g.subarray(4,8)],"composite"),this.pass(e,this.pipeline("fxaa",c,!1),p.view,f,l,!1,[1/n,1/o,u?1:0,0],[0,0,0,0],"fxaa")}else xe(g,h,m,d,!u),this.pass(e,this.pipeline("composite",c,!1),t,y,l,!1,[...g.subarray(0,4)],[...g.subarray(4,8)],"composite");return this.#f}dispose(){for(let e of this.#a)this.#t.destroy(e.texture);this.#t.destroy(this.#x?.texture),this.#t.destroy(this.#n?.texture),this.#t.destroy(this.#d?.texture),this.#t.destroy(this.#i);for(let e of this.#e)this.#t.destroy(e.buffer);this.#t.destroy(this.#u),this.#a.length=0,this.#e.length=0,this.#x=void 0,this.#n=void 0,this.#d=void 0,this.#y.clear(),this.#$.clear(),this.scene.dispose(),this.mask.dispose(),this.maskMaterial.dispose()}};var ni=`
struct Frame {
    viewProjection: mat4x4f,
    view: mat4x4f,
    cameraPosition: vec4f,
    fogColor: vec4f,
    fogParams: vec4f,
    ambient: vec4f,
    hemisphereSky: vec4f,
    hemisphereGround: vec4f,
    lightCounts: vec4f,
    directionalDirection: array<vec4f, 4>,
    directionalColor: array<vec4f, 4>,
    pointPosition: array<vec4f, 8>,
    pointColor: array<vec4f, 8>,
    spotPosition: array<vec4f, 4>,
    spotDirection: array<vec4f, 4>,
    spotColor: array<vec4f, 4>,
    spotCone: array<vec4f, 4>,
    shadowMatrix: array<mat4x4f, 4>,
    shadowRect: array<vec4f, 4>,
    shadowParams: array<vec4f, 4>,
    output: vec4f,
    cascadeSplits: vec4f,
    cascadeInfo: vec4f,
    pointShadow: vec4f,
    clipPlanes: array<vec4f, 4>,
    clipInfo: vec4f,
    tileGrid: vec4f,   // tiles across, tiles down, tile edge in pixels, viewport origin x
    tileInfo: vec4f,   // x: tiled point lights (0 = none), y: header base, z: index base, w: viewport origin y
}
@group(0) @binding(0) var<uniform> frame: Frame;
@group(0) @binding(8) var<storage, read> tiledLights: array<vec4f>;
@group(0) @binding(1) var shadowMap: texture_depth_2d;
@group(0) @binding(2) var shadowSampler: sampler_comparison;
@group(0) @binding(3) var environmentMap: texture_cube<f32>;
@group(0) @binding(4) var environmentSampler: sampler;
@group(0) @binding(5) var sceneColor: texture_2d<f32>;
@group(0) @binding(6) var sceneColorSampler: sampler;
@group(0) @binding(7) var sceneDepthMap: texture_depth_2d;
// Distance from the camera plane to the solid scene behind this pixel and to the surface itself;
// hooks may read them. Without a depth image the scene counts as far away.
var<private> sceneDistance: f32 = 1.0e9;
var<private> surfaceDistance: f32 = 0.0;
// This pixel's place on the output, counted from the top row.
var<private> surfacePixel: vec2f = vec2f(0.0);
`,oi=`
struct Frame {
    viewProjection: mat4x4f,
    view: mat4x4f,
}
@group(0) @binding(0) var<uniform> frame: Frame;
`,ai=`
const PI = 3.141592653589793;
var<private> sceneDistance: f32 = 1.0e9;
var<private> surfaceDistance: f32 = 0.0;
var<private> surfacePixel: vec2f = vec2f(0.0);
`,li=`
struct Material {
    color: vec4f,
    emissive: vec4f,
    surface: vec4f,      // metallic, roughness, normal scale, occlusion strength
    specular: vec4f,     // rgb and shininess
    params: vec4f,       // alpha cutoff, environment scale, clearcoat strength, clearcoat roughness
    uvRow0: vec4f,       // uv' = (dot(uvRow0.xyz, (uv, 1)), dot(uvRow1.xyz, (uv, 1)))
    uvRow1: vec4f,
    sprite: vec4f,       // rotation, size attenuation flag, mirror image distortion and strength
    custom: array<vec4f, 4>, // parameters of the optional fragment hook
    sheen: vec4f,        // color scaled by strength, roughness
    extra: vec4f,        // light map intensity, transmission, index of refraction, thickness
    attenuation: vec4f,  // color after the attenuation distance; w: that distance (0 = none)
    splat: vec4f,        // how often each ground layer repeats
}
@group(1) @binding(0) var<uniform> material: Material;
@group(1) @binding(1) var mapTexture: texture_2d<f32>;
@group(1) @binding(2) var mapSampler: sampler;
@group(1) @binding(3) var normalTexture: texture_2d<f32>;
@group(1) @binding(4) var normalSampler: sampler;
@group(1) @binding(5) var metallicRoughnessTexture: texture_2d<f32>;
@group(1) @binding(6) var metallicRoughnessSampler: sampler;
@group(1) @binding(7) var occlusionTexture: texture_2d<f32>;
@group(1) @binding(8) var occlusionSampler: sampler;
@group(1) @binding(9) var emissiveTexture: texture_2d<f32>;
@group(1) @binding(10) var emissiveSampler: sampler;
@group(1) @binding(11) var lightTexture: texture_2d<f32>;
@group(1) @binding(12) var lightSampler: sampler;
@group(1) @binding(13) var reflectionTexture: texture_2d<f32>;
@group(1) @binding(14) var reflectionSampler: sampler;

struct Object {
    model: mat4x4f,
    normal0: vec4f,
    normal1: vec4f,
    normal2: vec4f,
    bind: mat4x4f,
    morph: vec4i,                    // vertex count, channels per target, active count
    morphIndices: array<vec4i, 2>,
    morphWeights: array<vec4f, 2>,
}
@group(2) @binding(0) var<uniform> object: Object;
@group(3) @binding(0) var<storage, read> bones: array<mat4x4f>;
@group(3) @binding(1) var<storage, read> morphData: array<vec4f>;
`;function ci(a){let e=["@location(0) position: vec3f","@builtin(vertex_index) vertexIndex: u32"];return a.normal&&e.push("@location(1) normal: vec3f"),a.uv&&e.push("@location(2) uv: vec2f"),a.tangent&&e.push("@location(3) tangent: vec4f"),a.vertexColor&&e.push("@location(4) color: vec4f"),a.uv1&&e.push("@location(7) uv1: vec2f"),(a.skinning||a.skinInstancing)&&e.push("@location(5) joints: vec4u","@location(6) weights: vec4f"),a.skinInstancing&&e.push("@location(13) instanceAnimation: vec4f","@location(14) instanceAnimation2: vec4f","@location(15) instanceLook: vec4f"),a.instancing&&e.push("@location(8) instance0: vec4f","@location(9) instance1: vec4f","@location(10) instance2: vec4f","@location(11) instance3: vec4f"),a.instanceColor&&e.push("@location(12) instanceColor: vec4f"),`
struct VertexInput {
    ${e.join(`,
    `)},
}
struct VertexOutput {
    @builtin(position) clip: vec4f,
    @location(0) worldPosition: vec3f,
    @location(1) normal: vec3f,
    @location(2) uv: vec2f,
    @location(3) tangent: vec4f,
    @location(4) color: vec4f,
    @location(5) uv1: vec2f,
}
fn morphDelta(targetIndex: i32, channel: i32, vertexIndex: u32) -> vec3f {
    let texel = (targetIndex * object.morph.y + channel) * object.morph.x + i32(vertexIndex);
    return morphData[texel].xyz;
}
${a.skinInstancing?`
// The bones table holds every frame of every clip. The fourth float of an instance carries what all
// instances share: matrices per frame, and the bone that may turn.
fn bakedBone(joint: u32, frame: f32, packed: f32) -> mat4x4f {
    return bones[u32(frame) * (u32(packed) % 2048u) + joint];
}
// One table entry for an instance: between two frames of its clip, and of a second clip when it has one.
fn bakedBlend(joint: u32, a: vec4f, b: vec4f) -> mat4x4f {
    var pose = bakedBone(joint, a.x, a.w) * (1.0 - a.z) + bakedBone(joint, a.y, a.w) * a.z;
    if (b.w > 0.0) { pose = pose * (1.0 - b.w) + (bakedBone(joint, b.x, a.w) * (1.0 - b.z) + bakedBone(joint, b.y, a.w) * b.z) * b.w; }
    return pose;
}
fn bakedJoint(joint: u32, a: vec4f, b: vec4f, look: vec4f) -> mat4x4f {
    var pose = bakedBlend(joint, a, b);
    let bone = i32(u32(a.w) / 2048u) - 1;
    if (i32(joint) == bone) {
        // Turn the bone about its joint, whose place in the bind pose is kept in frame 0.
        let pivot = bakedBone(joint, 0.0, a.w)[3].xyz;
        let v = look.xyz;
        let w = look.w;
        let turn = mat3x3f(1.0 - 2.0 * (v.y * v.y + v.z * v.z), 2.0 * (v.x * v.y + v.z * w), 2.0 * (v.x * v.z - v.y * w),
            2.0 * (v.x * v.y - v.z * w), 1.0 - 2.0 * (v.x * v.x + v.z * v.z), 2.0 * (v.y * v.z + v.x * w),
            2.0 * (v.x * v.z + v.y * w), 2.0 * (v.y * v.z - v.x * w), 1.0 - 2.0 * (v.x * v.x + v.y * v.y));
        pose = pose * mat4x4f(vec4f(turn[0], 0.0), vec4f(turn[1], 0.0), vec4f(turn[2], 0.0), vec4f(pivot - turn * pivot, 1.0));
    }
    return pose;
}`:""}

@vertex
fn vertexMain(input: VertexInput) -> VertexOutput {
    var position = input.position;
    var normal = ${a.normal?"input.normal":"vec3f(0.0, 0.0, 1.0)"};
    ${a.morph&&a.skinInstancing?`
    // Baked instances read their morph weights from the last entry of their frames.
    let bakedWeights = bakedBlend(u32(input.instanceAnimation.w) % 2048u - 1u, input.instanceAnimation, input.instanceAnimation2);
    for (var i = 0; i < object.morph.z; i++) {
        position += morphDelta(i, 0, input.vertexIndex) * bakedWeights[i / 4][i % 4];
        ${a.morphNormals&&(!a.depthOnly||a.customVertexWgsl!==void 0)?"normal += morphDelta(i, 1, input.vertexIndex) * bakedWeights[i / 4][i % 4];":""}
    }`:a.morph?`
    for (var i = 0; i < object.morph.z; i++) {
        let targetIndex = object.morphIndices[i / 4][i % 4];
        let weight = object.morphWeights[i / 4][i % 4];
        position += morphDelta(targetIndex, 0, input.vertexIndex) * weight;
        ${a.morphNormals&&(!a.depthOnly||a.customVertexWgsl!==void 0)?"normal += morphDelta(targetIndex, 1, input.vertexIndex) * weight;":""}
    }`:""}
    var model = object.model;
    var normalMatrix = mat3x3f(object.normal0.xyz, object.normal1.xyz, object.normal2.xyz);
    ${a.skinning?`
    let skin = input.weights.x * bones[input.joints.x] + input.weights.y * bones[input.joints.y]
        + input.weights.z * bones[input.joints.z] + input.weights.w * bones[input.joints.w];
    model = skin * object.bind;
    normalMatrix = mat3x3f(model[0].xyz, model[1].xyz, model[2].xyz);`:""}
    var spriteTurn = 0.0;
    ${a.gpuParticles?`
    // The instance slots carry a particle's start and birth, velocity and life, sizes and angles;
    // where it is now follows from the time alone.
    let particleLife = max(input.instance1.w, 0.0001);
    var particleTime = material.custom[0].x - input.instance0.w;
    var particleAlive = true;
    if (material.custom[0].y > 0.5) { particleTime = particleTime - floor(particleTime / particleLife) * particleLife; }
    else { particleAlive = particleTime >= 0.0 && particleTime <= particleLife; }
    let particleAge = clamp(particleTime / particleLife, 0.0, 1.0);
    var particleTravel = particleTime;
    if (material.custom[1].w > 0.0001) { particleTravel = (1.0 - exp(-material.custom[1].w * particleTime)) / material.custom[1].w; }
    var particleCenter = input.instance0.xyz + input.instance1.xyz * particleTravel + material.custom[1].xyz * (0.5 * particleTime * particleTime);
    if (material.custom[3].y > 0.5) {
        // A floor: find when the particle comes down on it, then let it leave again slower, once. Drag is not applied on this path.
        let pull = material.custom[1].xyz;
        let launch = input.instance1.xyz;
        let a = 0.5 * pull.y;
        let b = launch.y;
        let c = input.instance0.y - material.custom[3].z;
        var hit = -1.0;
        if (c == 0.0 && (b < 0.0 || (b == 0.0 && a < 0.0))) { hit = 0.0; }
        else if (abs(a) > 0.000001) {
            let discriminant = b * b - 4.0 * a * c;
            if (discriminant > 0.0) {
                let root = sqrt(discriminant);
                if (b < 0.0) { hit = 2.0 * c / (root - b); } else { hit = (-b - root) / (2.0 * a); }
            }
        } else if (b < 0.0) { hit = -c / b; }
        particleCenter = input.instance0.xyz + launch * particleTime + pull * (0.5 * particleTime * particleTime);
        if (c >= 0.0 && hit >= 0.0 && particleTime >= hit) {
            let landed = input.instance0.xyz + launch * hit + pull * (0.5 * hit * hit);
            let away = (launch + pull * hit) * vec3f(material.custom[3].w, -material.custom[3].w, material.custom[3].w);
            let since = particleTime - hit;
            particleCenter = landed + away * since + pull * (0.5 * since * since);
            particleCenter.y = max(particleCenter.y, material.custom[3].z);
        }
    }
    // Particles left behind in the world carry world positions and ignore the emitter's transform.
    if (material.custom[3].x > 0.5) { model = mat4x4f(vec4f(1.0, 0.0, 0.0, 0.0), vec4f(0.0, 1.0, 0.0, 0.0), vec4f(0.0, 0.0, 1.0, 0.0), vec4f(0.0, 0.0, 0.0, 1.0)); }
    let particleSize = mix(input.instance2.x, input.instance2.y, particleAge);
    model = model * mat4x4f(vec4f(particleSize, 0.0, 0.0, 0.0), vec4f(0.0, particleSize, 0.0, 0.0), vec4f(0.0, 0.0, particleSize, 0.0), vec4f(particleCenter, 1.0));
    spriteTurn = input.instance2.z + input.instance2.w * particleTime;`:""}
    ${a.instancing&&!a.gpuParticles?`
    let instance = mat4x4f(input.instance0, input.instance1, input.instance2, input.instance3);
    model = model * instance;
    normalMatrix = normalMatrix * mat3x3f(instance[0].xyz, instance[1].xyz, instance[2].xyz);`:""}
    ${a.skinInstancing?`
    // Each instance is posed in its own space before its transform places it.
    let first = input.instanceAnimation;
    let second = input.instanceAnimation2;
    model = model * (input.weights.x * bakedJoint(input.joints.x, first, second, input.instanceLook) + input.weights.y * bakedJoint(input.joints.y, first, second, input.instanceLook)
        + input.weights.z * bakedJoint(input.joints.z, first, second, input.instanceLook) + input.weights.w * bakedJoint(input.joints.w, first, second, input.instanceLook));
    normalMatrix = mat3x3f(model[0].xyz, model[1].xyz, model[2].xyz);`:""}
    var world = model * vec4f(position, 1.0);
    ${a.customVertexWgsl!==void 0?`world = vec4f(customVertex(world.xyz, position, normal, ${a.uv?"input.uv":"vec2f(0.0)"}, ${a.vertexColor?"input.color":"vec4f(1.0)"}), world.w);`:""}
    ${a.billboard?`
    // Expand the quad along the camera's right and up axes around the node origin.
    let origin = model * vec4f(0.0, 0.0, 0.0, 1.0);
    let right = vec3f(frame.view[0].x, frame.view[1].x, frame.view[2].x);
    let up = vec3f(frame.view[0].y, frame.view[1].y, frame.view[2].y);
    var scale = vec2f(length(model[0].xyz), length(model[1].xyz));
    if (material.sprite.y < 0.5) { scale *= -(frame.view * origin).z; }
    let c = cos(material.sprite.x + spriteTurn);
    let s = sin(material.sprite.x + spriteTurn);
    let corner = position.xy * scale;
    let turned = vec2f(c * corner.x - s * corner.y, s * corner.x + c * corner.y);
    world = vec4f(origin.xyz + right * turned.x + up * turned.y, 1.0);
    normal = vec3f(0.0, 0.0, 1.0);
    normalMatrix = transpose(mat3x3f(frame.view[0].xyz, frame.view[1].xyz, frame.view[2].xyz));`:""}
    var output: VertexOutput;
    var clip = frame.viewProjection * world;
    ${a.screenSpace?`// Positions are already in normalized device coordinates; depth is remapped below.
    clip = vec4f(position.xy, -1.0, 1.0);`:""}
    // Matrices follow OpenGL clip conventions; WebGPU depth spans [0, 1].
    output.clip = vec4f(clip.xy, (clip.z + clip.w) * 0.5, clip.w);
    output.worldPosition = world.xyz;
    output.normal = normalMatrix * normal;
    let uv = vec3f(${a.uv?"input.uv":"vec2f(0.0)"}, 1.0);
    output.uv = vec2f(dot(material.uvRow0.xyz, uv), dot(material.uvRow1.xyz, uv));
    ${a.tangent?`// A model matrix that mirrors turns the surface over, and with it the bitangent the fragment stage builds from the
    // normal and the tangent: the handedness is turned too.
    let tangentBasis = mat3x3f(model[0].xyz, model[1].xyz, model[2].xyz);
    output.tangent = vec4f(tangentBasis * input.tangent.xyz, select(1.0, -1.0, input.tangent.w < 0.0) * select(1.0, -1.0, determinant(tangentBasis) < 0.0));`:"output.tangent = vec4f(1.0, 0.0, 0.0, 1.0);"}
    output.color = ${a.vertexColor?"input.color":"vec4f(1.0)"};
    output.uv1 = ${a.uv1?"input.uv1":"vec2f(0.0)"};
    ${a.instanceColor?"output.color *= input.instanceColor;":""}
    ${a.gpuParticles?`
    // From the instance's color to the shared end color over the particle's life, fading at both ends.
    output.color = mix(input.instanceColor, material.custom[2], particleAge);
    output.color.a *= smoothstep(0.0, max(material.custom[0].z, 0.0001), particleAge) * (1.0 - smoothstep(1.0 - max(material.custom[0].w, 0.0001), 1.0, particleAge));
    if (!particleAlive) { output.clip = vec4f(2.0, 2.0, 2.0, 1.0); }`:""}
    return output;
}
`}b(ci,"vertexSource");function hi(a){let e=a.shading!=="unlit"&&a.shading!=="matcap";if(a.depthOnly)return`
@fragment
fn fragmentMain(input: VertexOutput) {
    ${a.customWgsl!==void 0?"surfacePixel = input.clip.xy;":""}
    var base = material.color * input.color;
    ${a.map?"base *= textureSample(mapTexture, mapSampler, input.uv);":""}
    ${a.alphaMask?"if (base.a < material.params.x) { discard; }":""}
    ${a.customWgsl!==void 0?`// The hook runs for its discard, given the unlit color; a blended surface keeps the hook's alpha.
    base.a = customFragment(base, input.worldPosition, normalize(input.normal), input.uv).a;`:""}
    ${a.alphaBlend?"if (base.a < 0.5) { discard; }":""}
}
`;let t=a.shading==="lambert"?"return s.albedo * radiance * nl;":a.shading==="toon"?"return s.albedo * radiance * (ceil(nl * material.specular.w - 0.001) / max(material.specular.w, 1.0));":a.shading==="phong"?`
    let h = normalize(l + s.view);
    let specular = pow(max(dot(s.normal, h), 0.0), max(material.specular.w, 1.0));
    return (s.albedo + material.specular.rgb * specular) * radiance * nl;`:`
    let h = normalize(l + s.view);
    let nv = max(dot(s.normal, s.view), 0.0001);
    let nh = max(dot(s.normal, h), 0.0);
    let vh = max(dot(s.view, h), 0.0);
    let a = s.roughness * s.roughness;
    let a2 = a * a;
    let d = nh * nh * (a2 - 1.0) + 1.0;
    let distribution = a2 / (PI * d * d);
    let visibility = 0.5 / max(nl * sqrt(nv * nv * (1.0 - a2) + a2) + nv * sqrt(nl * nl * (1.0 - a2) + a2), 0.0001);
    let fresnel = s.f0 + (1.0 - s.f0) * pow(1.0 - vh, 5.0);
    let diffuse = s.albedo * (1.0 - s.metallic) * (1.0 - fresnel);
    // Light units are scaled by PI so a unit white light fully lights a white diffuse surface.
    var lit = diffuse + distribution * visibility * fresnel * PI;
    if (material.sheen.r + material.sheen.g + material.sheen.b > 0.0) {
        // Cloth lobe: an inverted Gaussian that brightens toward grazing angles.
        let inverse = 1.0 / max(material.sheen.w, 0.07);
        lit += material.sheen.rgb * ((2.0 + inverse) * pow(max(1.0 - nh * nh, 0.0), inverse * 0.5) / (2.0 * PI)) / (4.0 * (nl + nv - nl * nv)) * PI;
    }
    if (material.params.z > 0.0) {
        // A second, dielectric lobe on top; the base layer loses what the coat reflects.
        var ca = max(material.params.w, 0.045);
        ca *= ca;
        let ca2 = ca * ca;
        let cd = nh * nh * (ca2 - 1.0) + 1.0;
        let coatFresnel = (0.04 + 0.96 * pow(1.0 - vh, 5.0)) * material.params.z;
        lit = lit * (1.0 - coatFresnel) + ca2 / (PI * cd * cd) * (0.25 / max(vh * vh, 0.0001)) * coatFresnel * PI;
    }
    return lit * radiance * nl;`;return`
const PI = 3.141592653589793;
struct Surface {
    albedo: vec3f,
    normal: vec3f,
    view: vec3f,
    f0: vec3f,
    roughness: f32,
    metallic: f32,
}
fn shadowFactor(slot: i32, worldPosition: vec3f, normal: vec3f) -> f32 {
    let params = frame.shadowParams[slot];
    let clip = frame.shadowMatrix[slot] * vec4f(worldPosition + normal * params.y, 1.0);
    if (clip.w <= 0.0) { return 1.0; }
    let ndc = clip.xyz / clip.w * 0.5 + 0.5;
    if (any(ndc < vec3f(0.0)) || any(ndc > vec3f(1.0))) { return 1.0; }
    let rect = frame.shadowRect[slot];
    let depth = ndc.z - params.x;
    let corner = rect.xy + rect.zw;
    // Comparison filtering reads the 2x2 texels around a tap, so taps keep half a texel inside the tile even
    // when the filter radius is smaller; nearer the edge they would read the neighbouring light's depth.
    let margin = max(vec2f(params.z), 0.5 / vec2f(textureDimensions(shadowMap)));
    let lower = min(rect.xy, corner) + margin;
    let upper = max(rect.xy, corner) - margin;
    var lit = 0.0;
    // 3x3 taps on top of hardware comparison filtering.
    for (var y = -1; y <= 1; y++) {
        for (var x = -1; x <= 1; x++) {
            let uv = clamp(rect.xy + ndc.xy * rect.zw + vec2f(f32(x), f32(y)) * params.z, lower, upper);
            lit += textureSampleCompareLevel(shadowMap, shadowSampler, uv, depth);
        }
    }
    return lit / 9.0;
}
// One unfiltered lookup for a point in the air, as fog marching needs many; the flag picks the cascade for that depth.
fn volumeShadow(first: i32, at: vec3f, cascaded: bool) -> f32 {
    var slot = first;
    if (cascaded) {
        let viewDepth = -(frame.view * vec4f(at, 1.0)).z;
        let count = i32(frame.cascadeInfo.y);
        var cascade = 0;
        for (var c = 0; c < 3; c++) { if (c < count - 1 && viewDepth > frame.cascadeSplits[c]) { cascade = c + 1; } }
        if (viewDepth >= frame.cascadeSplits[cascade]) { return 1.0; }
        slot += cascade;
    }
    let clip = frame.shadowMatrix[slot] * vec4f(at, 1.0);
    if (clip.w <= 0.0) { return 1.0; }
    let ndc = clip.xyz / clip.w * 0.5 + 0.5;
    if (any(ndc < vec3f(0.0)) || any(ndc > vec3f(1.0))) { return 1.0; }
    let rect = frame.shadowRect[slot];
    let corner = rect.xy + rect.zw;
    let margin = 0.5 / vec2f(textureDimensions(shadowMap));
    let uv = clamp(rect.xy + ndc.xy * rect.zw, min(rect.xy, corner) + margin, max(rect.xy, corner) - margin);
    return textureSampleCompareLevel(shadowMap, shadowSampler, uv, ndc.z - frame.shadowParams[slot].x);
}
fn pointShadowFactor(slot: i32, fromLight: vec3f, worldPosition: vec3f, normal: vec3f) -> f32 {
    // Faces of the tetrahedron the four maps were rendered through.
    let k = 0.5773502691896258;
    let d1 = dot(fromLight, vec3f(-k, -k, k));
    let d2 = dot(fromLight, vec3f(-k, k, -k));
    let d3 = dot(fromLight, vec3f(k, -k, -k));
    var face = 0;
    var best = dot(fromLight, vec3f(k, k, k));
    if (d1 > best) { best = d1; face = 1; }
    if (d2 > best) { best = d2; face = 2; }
    if (d3 > best) { face = 3; }
    return shadowFactor(slot + face, worldPosition, normal);
}
fn cascadedShadowFactor(slot: i32, worldPosition: vec3f, normal: vec3f) -> f32 {
    let viewDepth = -(frame.view * vec4f(worldPosition, 1.0)).z;
    let count = i32(frame.cascadeInfo.y);
    var cascade = 0;
    for (var c = 0; c < 3; c++) { if (c < count - 1 && viewDepth > frame.cascadeSplits[c]) { cascade = c + 1; } }
    let edge = frame.cascadeSplits[cascade];
    if (viewDepth >= edge) { return 1.0; }
    var visible = shadowFactor(slot + cascade, worldPosition, normal);
    // Blend into the next cascade, or out to unshadowed past the last one.
    let t = smoothstep(edge * (1.0 - frame.cascadeInfo.z), edge, viewDepth);
    if (t > 0.0) {
        var next = 1.0;
        if (cascade < count - 1) { next = shadowFactor(slot + cascade + 1, worldPosition, normal); }
        visible = mix(visible, next, t);
    }
    return visible;
}
fn rangeFalloff(dist: f32, range: f32) -> f32 {
    let inverseSquare = 1.0 / max(dist * dist, 0.0001);
    if (range <= 0.0) { return inverseSquare; }
    let ratio = dist / range;
    let window = clamp(1.0 - ratio * ratio * ratio * ratio, 0.0, 1.0);
    return inverseSquare * window * window;
}
fn shade(s: Surface, l: vec3f, radiance: vec3f) -> vec3f {
    let nl = max(dot(s.normal, l), 0.0);
    if (nl <= 0.0) { return vec3f(0.0); }
    ${e?t:"return vec3f(0.0);"}
}
fn toneMap(input: vec3f) -> vec3f {
    var color = input * frame.output.z;
    if (frame.output.w > 1.5) {
        // Filmic curve fit commonly used for ACES-like output.
        color = clamp((color * (2.51 * color + 0.03)) / (color * (2.43 * color + 0.59) + 0.14), vec3f(0.0), vec3f(1.0));
    } else if (frame.output.w > 0.5) { color = color / (1.0 + color); }
    return color;
}
fn encodeSrgb(input: vec3f) -> vec3f {
    let color = clamp(input, vec3f(0.0), vec3f(1.0));
    return mix(color * 12.92, 1.055 * pow(color, vec3f(1.0 / 2.4)) - 0.055, step(vec3f(0.0031308), color));
}
@fragment
fn fragmentMain(input: VertexOutput, @builtin(front_facing) frontFacing: bool) -> @location(0) vec4f {
    // Implicit-derivative operations run first, before any non-uniform control flow.
    surfacePixel = input.clip.xy;
    let dpx = dpdx(input.worldPosition);
    let dpy = dpdy(input.worldPosition);
    let duvx = dpdx(input.uv);
    let duvy = dpdy(input.uv);
    var base = material.color * input.color;
    ${a.mapFromTarget?`
    let mapColor = textureSample(mapTexture, mapSampler, input.uv);
    // Target pixels carry alpha-weighted RGB. Material shading uses straight color.
    var straightColor = vec3f(0.0);
    if (mapColor.a > 0.0) { straightColor = mapColor.rgb / mapColor.a; }
    base *= vec4f(straightColor, mapColor.a);`:a.map?"base *= textureSample(mapTexture, mapSampler, input.uv);":""}
    ${a.splat?`
    {
        // Ground layers, each weighted by its channel of the weight map.
        var share = textureSample(lightTexture, lightSampler, input.uv);
        let total = share.r + share.g + share.b + share.a;
        if (total > 0.0001) { share = share / total; } else { share = vec4f(1.0, 0.0, 0.0, 0.0); }
        base = vec4f(base.rgb * (textureSample(mapTexture, mapSampler, input.uv * material.splat.x).rgb * share.r + textureSample(emissiveTexture, emissiveSampler, input.uv * material.splat.y).rgb * share.g
            + textureSample(occlusionTexture, occlusionSampler, input.uv * material.splat.z).rgb * share.b + textureSample(metallicRoughnessTexture, metallicRoughnessSampler, input.uv * material.splat.w).rgb * share.a), base.a);
    }`:""}
    ${a.softDepth?`
    {
        // Fade out over the last stretch before the solid surface behind this pixel.
        let stored = textureLoad(sceneDepthMap, vec2i(input.clip.xy), 0) * 2.0 - 1.0;
        sceneDistance = frame.pointShadow.w / (stored + frame.pointShadow.z);
        if (frame.lightCounts.w > 0.5) { sceneDistance = (frame.pointShadow.w - stored) / frame.pointShadow.z; }
        surfaceDistance = -(frame.view * vec4f(input.worldPosition, 1.0)).z;
        ${a.transmission?"":"base.a *= clamp((sceneDistance - surfaceDistance) / max(material.emissive.w, 0.0001), 0.0, 1.0);"}
    }`:""}
    ${a.normalMap?"let normalSample = textureSample(normalTexture, normalSampler, input.uv).xyz;":""}
    ${a.metallicRoughnessMap?"let mrSample = textureSample(metallicRoughnessTexture, metallicRoughnessSampler, input.uv);":""}
    ${a.occlusionMap?"let occlusionSample = textureSample(occlusionTexture, occlusionSampler, "+(a.occlusionUv1?"input.uv1":"input.uv")+").r;":""}
    ${a.lightMap?"let lightSample = textureSample(lightTexture, lightSampler, "+(a.lightUv1?"input.uv1":"input.uv")+").rgb;":""}
    ${a.emissiveMap?"let emissiveSample = textureSample(emissiveTexture, emissiveSampler, "+(a.emissiveUv1?"input.uv1":"input.uv")+").rgb;":""}
    ${a.shading==="matcap"?`
    var matcapNormal = normalize(${a.normal?"input.normal":"cross(dpx, -dpy)"});
    ${a.doubleSided?"if (!frontFacing) { matcapNormal = -matcapNormal; }":""}
    let matcapView = normalize((frame.view * vec4f(matcapNormal, 0.0)).xyz);
    let matcapSample = textureSampleLevel(emissiveTexture, emissiveSampler, matcapView.xy * 0.5 + 0.5, 0.0).rgb;`:""}
    ${a.alphaToCoverage?`
    // The cut is spread over about a pixel, and the multisampled pass covers that share of the pixel's samples.
    let alphaCoverage = clamp((base.a - material.params.x) / max(fwidth(base.a), 0.0001) + 0.5, 0.0, 1.0);
    if (alphaCoverage <= 0.0) { discard; }`:a.alphaMask?"if (base.a < material.params.x) { discard; }":""}
    for (var plane = 0; plane < i32(frame.clipInfo.x); plane++) {
        if (dot(input.worldPosition, frame.clipPlanes[plane].xyz) + frame.clipPlanes[plane].w < 0.0) { discard; }
    }
    var color = base.rgb${a.shading==="matcap"?" * matcapSample":""};
    ${e?`
    var s: Surface;
    ${a.flatShading||!a.normal?"var n = normalize(cross(dpy, dpx));":`var n = normalize(input.normal);
    ${a.doubleSided?"if (!frontFacing) { n = -n; }":""}`}
    ${a.normalMap?`
    var mapped = normalSample * 2.0 - 1.0;
    mapped = vec3f(mapped.xy * material.surface.z, mapped.z);
    ${a.tangent?`
    // The frame is built on the side the tangents were made for: the tangent is made perpendicular to that side's
    // normal, and the bitangent follows the handedness. Seen from behind, the whole mapped normal is turned round, as the
    // derived frame gives it.
    let facing = ${a.flatShading||!a.normal||a.doubleSided?"select(-1.0, 1.0, frontFacing)":"1.0"};
    let front = n * facing;
    let t = normalize(input.tangent.xyz - front * dot(front, input.tangent.xyz));
    let b = cross(front, t) * select(1.0, -1.0, input.tangent.w < 0.0);
    n = normalize(mat3x3f(t, b, front) * mapped) * facing;`:`
    // Derive a cotangent frame from screen-space derivatives. Framebuffer Y
    // points down in WebGPU, so the Y derivatives are negated first.
    let dp2perp = cross(-dpy, n);
    let dp1perp = cross(n, dpx);
    var t = dp2perp * duvx.x - dp1perp * duvy.x;
    var b = dp2perp * duvx.y - dp1perp * duvy.y;
    let invmax = inverseSqrt(max(max(dot(t, t), dot(b, b)), 1e-12));
    t *= invmax;
    b *= invmax;
    n = normalize(mat3x3f(t, b, n) * mapped);`}`:""}
    ${a.customNormalWgsl!==void 0?"n = normalize(customNormal(n, input.worldPosition, "+(a.uv?"input.uv":"vec2f(0.0)")+"));":""}
    s.normal = n;
    s.view = normalize(frame.cameraPosition.xyz - input.worldPosition);
    s.albedo = base.rgb;
    s.metallic = material.surface.x;
    s.roughness = material.surface.y;
    ${a.metallicRoughnessMap?"s.metallic *= mrSample.b; s.roughness *= mrSample.g;":""}
    s.roughness = clamp(s.roughness, 0.045, 1.0);
    s.f0 = mix(vec3f(0.04), s.albedo, s.metallic);
    var occlusion = 1.0;
    ${a.occlusionMap?"occlusion = mix(1.0, occlusionSample, material.surface.w);":""}
    ${a.transmission?`
    // Light that passes through replaces that share of the diffuse reflection.
    // What the surface reflects at this angle does not pass through it.
    var through = material.extra.y * (1.0 - s.metallic) * (1.0 - (0.04 + 0.96 * pow(1.0 - max(dot(s.normal, s.view), 0.0), 5.0)));
    var passed = vec3f(0.0);
    {
        let bent = refract(-s.view, s.normal, 1.0 / max(material.extra.z, 1.0));
        let here = frame.viewProjection * vec4f(input.worldPosition, 1.0);
        let there = frame.viewProjection * vec4f(input.worldPosition + bent * material.extra.w, 1.0);
        let shift = (there.xy / max(there.w, 0.0001) - here.xy / here.w) * 0.5 * frame.clipInfo.zw;
        let at = input.clip.xy / vec2f(textureDimensions(sceneColor)) + vec2f(shift.x, -shift.y);
        // A rough surface scatters the view: average a spiral of taps that widens with roughness.
        let spread = s.roughness * s.roughness * 0.25 / max(here.w, 1.0);
        for (var i = 0; i < 12; i++) {
            let turn = f32(i) * 2.399963;
            let reach = sqrt((f32(i) + 0.5) / 12.0) * spread;
            // The stored image is top row first, so an upward step is a downward one in it.
            passed += textureSampleLevel(sceneColor, sceneColorSampler, clamp(at + vec2f(cos(turn), -sin(turn)) * reach, vec2f(0.0), vec2f(1.0)), 0.0).rgb;
        }
        passed /= 12.0;
    }
    // Tint of the material, deepened by the distance travelled inside it.
    var tint = s.albedo;
    // With a depth image the light's path through the material is the real gap to what lies behind.
    let travelled = ${a.softDepth?"max(sceneDistance - surfaceDistance, 0.0)":"material.extra.w"};
    if (material.attenuation.w > 0.0) { tint *= pow(max(material.attenuation.rgb, vec3f(0.0001)), vec3f(travelled / material.attenuation.w)); }
    s.albedo *= 1.0 - through;
    var clear = 1.0;`:""}
    ${a.reflectionMap?`
    var mirrorClear = 1.0;
    // The mirror camera sees the scene flipped left to right; stored images are top row first.
    let mirrorAt = frame.viewProjection * vec4f(input.worldPosition, 1.0);
    let mirrorNdc = mirrorAt.xy / max(mirrorAt.w, 0.0001);
    let mirrorUv = vec2f(0.5 - mirrorNdc.x * 0.5, 0.5 - mirrorNdc.y * 0.5) + vec2f(s.normal.x, -s.normal.z) * material.sprite.z;
    let mirrored = textureSampleLevel(reflectionTexture, reflectionSampler, clamp(mirrorUv, vec2f(0.002), vec2f(0.998)), 0.0).rgb
        * (s.f0 + (1.0 - s.f0) * pow(1.0 - max(dot(s.normal, s.view), 0.0), 5.0)) * material.sprite.w;`:""}
    var diffuseAlbedo = s.albedo;
    ${a.shading==="standard"?"diffuseAlbedo *= 1.0 - s.metallic;":""}
    var irradiance = frame.ambient.rgb + mix(frame.hemisphereGround.rgb, frame.hemisphereSky.rgb, s.normal.y * 0.5 + 0.5);
    ${a.environment?"irradiance += textureSampleLevel(environmentMap, environmentSampler, s.normal, frame.output.y).rgb * frame.output.x * material.params.y;":""}
    ${a.lightMap?"irradiance += lightSample * material.extra.x;":""}
    color = diffuseAlbedo * irradiance * occlusion;
    ${a.shading==="standard"&&!a.reflectionMap?`
    {
        let reflected = reflect(-s.view, s.normal);
        let nv = max(dot(s.normal, s.view), 0.0);
        ${a.environment?"let prefiltered = textureSampleLevel(environmentMap, environmentSampler, reflected, s.roughness * frame.output.y).rgb * frame.output.x * material.params.y;":"let prefiltered = (frame.ambient.rgb + mix(frame.hemisphereGround.rgb, frame.hemisphereSky.rgb, reflected.y * 0.5 + 0.5)) * material.params.y;"}
        // Analytic approximation of the split-sum environment BRDF.
        let r = s.roughness * vec4f(-1.0, -0.0275, -0.572, 0.022) + vec4f(1.0, 0.0425, 1.04, -0.04);
        let a004 = min(r.x * r.x, exp2(-9.28 * nv)) * r.x + r.y;
        let scaleBias = vec2f(-1.04, 1.04) * a004 + r.zw;
        color += prefiltered * (s.f0 * scaleBias.x + scaleBias.y) * occlusion;
    }`:""}
    let directionalCount = i32(frame.lightCounts.x);
    let pointCount = i32(frame.lightCounts.y);
    let spotCount = i32(frame.lightCounts.z);
    for (var i = 0; i < directionalCount; i++) {
        var visible = 1.0;
        ${a.receiveShadow?`if (frame.directionalDirection[i].w >= 0.0) {
            if (f32(i) == frame.cascadeInfo.x) { visible = cascadedShadowFactor(i32(frame.directionalDirection[i].w), input.worldPosition, s.normal); }
            else { visible = shadowFactor(i32(frame.directionalDirection[i].w), input.worldPosition, s.normal); }
        }`:""}
        color += shade(s, -frame.directionalDirection[i].xyz, frame.directionalColor[i].rgb) * visible;
    }
    for (var i = 0; i < pointCount; i++) {
        let toLight = frame.pointPosition[i].xyz - input.worldPosition;
        let dist = length(toLight);
        var visible = 1.0;
        ${a.receiveShadow?"if (f32(i) == frame.pointShadow.x) { visible = pointShadowFactor(i32(frame.pointShadow.y), -toLight, input.worldPosition, s.normal); }":""}
        color += shade(s, toLight / max(dist, 0.0001), frame.pointColor[i].rgb * rangeFalloff(dist, frame.pointPosition[i].w)) * visible;
    }
    // Point lights past the eight: only those whose range reaches this pixel's screen tile are visited.
    if (frame.tileInfo.x > 0.5) {
        let tileAt = clamp(vec2i((input.clip.xy - vec2f(frame.tileGrid.w, frame.tileInfo.w)) / frame.tileGrid.z), vec2i(0), vec2i(frame.tileGrid.xy) - vec2i(1));
        let head = tiledLights[i32(frame.tileInfo.y) + tileAt.y * i32(frame.tileGrid.x) + tileAt.x];
        let first = i32(head.x);
        let tileCount = min(i32(head.y), 32);
        for (var k = 0; k < tileCount; k++) {
            let slot = first + k;
            let lightIndex = i32(tiledLights[i32(frame.tileInfo.z) + slot / 4][slot % 4]);
            let lightPosition = tiledLights[lightIndex * 2];
            let lightColor = tiledLights[lightIndex * 2 + 1];
            let toLight = lightPosition.xyz - input.worldPosition;
            let dist = length(toLight);
            if (dist >= lightPosition.w) { continue; }
            color += shade(s, toLight / max(dist, 0.0001), lightColor.rgb * rangeFalloff(dist, lightPosition.w));
        }
    }
    for (var i = 0; i < spotCount; i++) {
        let toLight = frame.spotPosition[i].xyz - input.worldPosition;
        let dist = length(toLight);
        let l = toLight / max(dist, 0.0001);
        let cone = smoothstep(frame.spotCone[i].x, frame.spotCone[i].y, dot(-l, frame.spotDirection[i].xyz));
        var visible = 1.0;
        ${a.receiveShadow?"if (cone > 0.0 && frame.spotDirection[i].w >= 0.0) { visible = shadowFactor(i32(frame.spotDirection[i].w), input.worldPosition, s.normal); }":""}
        color += shade(s, l, frame.spotColor[i].rgb * rangeFalloff(dist, frame.spotPosition[i].w) * cone) * visible;
    }`:""}
    ${a.shading==="matcap"?"":`
    var emissive = material.emissive.rgb;
    ${a.emissiveMap?"emissive *= emissiveSample;":""}
    color += emissive;`}
    ${a.customWgsl!==void 0?`
    let customized = customFragment(vec4f(color, base.a), input.worldPosition, normalize(input.normal), input.uv);
    color = customized.rgb;
    base.a = customized.a;
    ${a.transmission?`// On a see-through material the hook's alpha is how much still passes: 0 covers what lies behind.
    through *= clamp(customized.a, 0.0, 1.0);`:""}`:""}
    ${a.fog?`
    if (frame.fogParams.x > 0.5) {
        let dist = length(frame.cameraPosition.xyz - input.worldPosition);
        var fog = smoothstep(frame.fogParams.y, frame.fogParams.z, dist);
        if (frame.fogParams.x > 1.5) { fog = 1.0 - exp(-frame.fogParams.y * frame.fogParams.y * dist * dist); }
        color = mix(color, frame.fogColor.rgb, clamp(fog, 0.0, 1.0));
        ${a.transmission?"clear = 1.0 - clamp(fog, 0.0, 1.0);":""}
        ${a.reflectionMap?"mirrorClear = 1.0 - clamp(fog, 0.0, 1.0);":""}
    }`:""}
    ${a.toneMapped?"color = toneMap(color);":""}
    ${a.transmission?`
    // The stored scene is display-ready, so it joins after tone mapping; the canvas holds it sRGB-encoded.
    ${a.linearOutput?"":"passed = mix(passed / 12.92, pow((passed + 0.055) / 1.055, vec3f(2.4)), step(vec3f(0.04045), passed));"}
    color += passed * tint * through * clear;`:""}
    ${a.reflectionMap?"color += mirrored * mirrorClear;":""}
    ${a.linearOutput?"color = max(color, vec3f(0.0));":"color = encodeSrgb(color);"}
    ${a.premultipliedAlpha?"color *= base.a;":""}
    return vec4f(color, ${a.alphaBlend?"base.a":a.alphaToCoverage?"alphaCoverage":"1.0"});
}
`}b(hi,"fragmentSource");function Et(a){return(a.depthOnly?oi+(a.customWgsl!==void 0?ai:""):ni)+li+(a.customVertexWgsl??"")+`
`+ci(a)+(a.customWgsl??"")+`
`+(a.customNormalWgsl??"")+`
`+hi(a)}b(Et,"buildMaterialWgsl3D");function Pt(a){let e=a.shading;for(let t of Object.keys(a).sort())t!=="shading"&&a[t]===!0&&(e+=" "+t);return a.customKey!==void 0&&(e+=" custom:"+a.customKey),e}b(Pt,"shaderFeatureKey3D");var kt=`
struct Sky {
    inverseViewProjection: mat4x4f,
    output: vec4f, // x: intensity, y: 1 keeps linear output, z: exposure, w: tone mapping
}
@group(0) @binding(0) var<uniform> sky: Sky;
@group(0) @binding(1) var skyMap: texture_cube<f32>;
@group(0) @binding(2) var skySampler: sampler;
struct SkyOutput {
    @builtin(position) clip: vec4f,
    @location(0) direction: vec3f,
}
@vertex
fn vertexMain(@builtin(vertex_index) index: u32) -> SkyOutput {
    let corner = vec2f(f32((index << 1u) & 2u), f32(index & 2u)) * 2.0 - 1.0;
    let far = sky.inverseViewProjection * vec4f(corner, 1.0, 1.0);
    let near = sky.inverseViewProjection * vec4f(corner, -1.0, 1.0);
    var output: SkyOutput;
    output.direction = far.xyz / far.w - near.xyz / near.w;
    output.clip = vec4f(corner, 1.0, 1.0);
    return output;
}
@fragment
fn fragmentMain(input: SkyOutput) -> @location(0) vec4f {
    var color = textureSample(skyMap, skySampler, normalize(input.direction)).rgb * sky.output.x * sky.output.z;
    if (sky.output.w > 1.5) { color = clamp((color * (2.51 * color + 0.03)) / (color * (2.43 * color + 0.59) + 0.14), vec3f(0.0), vec3f(1.0)); }
    else if (sky.output.w > 0.5) { color = color / (1.0 + color); }
    if (sky.output.y < 0.5) { color = clamp(color, vec3f(0.0), vec3f(1.0)); color = mix(color * 12.92, 1.055 * pow(color, vec3f(1.0 / 2.4)) - 0.055, step(vec3f(0.0031308), color)); }
    return vec4f(color, 1.0);
}
`,Ct=`
@group(0) @binding(0) var source: texture_2d<f32>;
@group(0) @binding(1) var sourceSampler: sampler;
struct MipOutput {
    @builtin(position) clip: vec4f,
    @location(0) uv: vec2f,
}
@vertex
fn vertexMain(@builtin(vertex_index) index: u32) -> MipOutput {
    let corner = vec2f(f32((index << 1u) & 2u), f32(index & 2u));
    var output: MipOutput;
    output.uv = vec2f(corner.x, 1.0 - corner.y);
    output.clip = vec4f(corner * 2.0 - 1.0, 0.0, 1.0);
    return output;
}
@fragment
fn fragmentMain(input: MipOutput) -> @location(0) vec4f {
    return textureSample(source, sourceSampler, input.uv);
}
`,Ot=`
@group(0) @binding(0) var source: texture_depth_multisampled_2d;
@vertex
fn vertexMain(@builtin(vertex_index) index: u32) -> @builtin(position) vec4f {
    let corner = vec2f(f32((index << 1u) & 2u), f32(index & 2u));
    return vec4f(corner * 2.0 - 1.0, 0.0, 1.0);
}
@fragment
fn fragmentMain(@builtin(position) at: vec4f) -> @builtin(frag_depth) f32 {
    return textureLoad(source, vec2i(at.xy), 0);
}
`;var _t=[["normal",1,3],["uv",2,2],["tangent",3,4],["color",4,4],["uv1",7,2]],Pe={2:"float32x2",3:"float32x3",4:"float32x4"};function Rt(a,e){return{slots:a,words:e,key:a.map(t=>t.name+t.components+"@"+t.offset).join(",")+"/"+e}}b(Rt,"streamLayout");function ke(a){let e=0;for(let[t,i]of _t)a.getAttribute(t)?.dynamic&&(e|=1<<i);return e}b(ke,"surfaceHints3D");function Ce(a,e,t){let i=_t.filter(([n])=>a.getAttribute(n)),r=[],s=b(n=>{let o=[],l=0;for(let[c,u,h]of n){let d=c==="color"&&a.getAttribute(c).itemSize===3?3:h;o.push({name:c,location:u,offset:l,components:d,integer:!1}),l+=d}r.push(Rt(o,l))},"group");for(;i.length>1&&r.length+1<e;){let n=i.findIndex(([,o])=>(t&1<<o)!==0);if(n<0&&(n=i.findIndex(([o])=>o==="color")),n<0&&(n=i.findIndex(([o])=>o==="normal")),n<0)break;s(i.splice(n,1))}return i.length&&s(i),r}b(Ce,"surfaceLayouts3D");var ui=Rt([{name:"joints",location:5,offset:0,components:4,integer:!0},{name:"weights",location:6,offset:4,components:4,integer:!1}],8);function Oe(a){return a.getAttribute("joints")&&a.getAttribute("weights")?ui:void 0}b(Oe,"skinLayout3D");var It=new Map;for(let a of[0,3,4])for(let e of[!1,!0]){let t=a+(e?"a":""),i=a===0?void 0:{offset:16,components:a};It.set(t,{words:16+(i?4:0)+(e?12:0),color:i,animation:e?16+(i?4:0):void 0,key:t})}function Le(a,e){return It.get(a+(e?"a":""))}b(Le,"instanceLayout3D");function zt(a,e,t,i){let r=["position"],s=[{arrayStride:12,attributes:[{shaderLocation:0,offset:0,format:"float32x3"}]}],n=["position (position)"],o=1,l={normal:a.normal,uv:a.uv,tangent:a.tangent,color:a.vertexColor,uv1:a.uv1};for(let u=0;u<e.length;u++){let h=e[u],d=h.slots.filter(f=>l[f.name]===!0);d.length&&(r.push(u),s.push({arrayStride:h.words*4,attributes:d.map(f=>({shaderLocation:f.location,offset:f.offset*4,format:Pe[f.components]}))}),o+=d.length,n.push("surface ("+d.map(f=>f.name).join(", ")+")"))}if(t&&(a.skinning||a.skinInstancing===!0)&&(r.push("skin"),s.push({arrayStride:t.words*4,attributes:t.slots.map(u=>({shaderLocation:u.location,offset:u.offset*4,format:u.integer?"uint32x4":Pe[u.components]}))}),o+=t.slots.length,n.push("skin ("+t.slots.map(u=>u.name).join(", ")+")")),i&&a.instancing){let u=[0,1,2,3].map(d=>({shaderLocation:8+d,offset:d*16,format:"float32x4"})),h=["matrix"];if(a.instanceColor&&i.color&&(u.push({shaderLocation:12,offset:i.color.offset*4,format:Pe[i.color.components]}),h.push("color")),a.skinInstancing===!0&&i.animation!==void 0){for(let d=0;d<3;d++)u.push({shaderLocation:13+d,offset:(i.animation+d*4)*4,format:"float32x4"});h.push("animation")}r.push("instance"),s.push({arrayStride:i.words*4,stepMode:"instance",attributes:u}),o+=u.length,n.push("instance ("+h.join(", ")+")")}let c=s.map(u=>u.arrayStride+(u.stepMode==="instance"?"i":"")+":"+[...u.attributes].map(h=>h.shaderLocation+"@"+h.offset+h.format).join(",")).join("|");return{streams:r,buffers:s,attributes:o,description:n.join(", "),key:c}}b(zt,"vertexInputs3D");function Ft(a,e,t,i,r,s){let n=t,o=0;if(r===2)for(let l=0;l<s;l++,n+=e,o+=2)a[n]=i[o],a[n+1]=i[o+1];else if(r===3)for(let l=0;l<s;l++,n+=e,o+=3)a[n]=i[o],a[n+1]=i[o+1],a[n+2]=i[o+2];else if(r===4)for(let l=0;l<s;l++,n+=e,o+=4)a[n]=i[o],a[n+1]=i[o+1],a[n+2]=i[o+2],a[n+3]=i[o+3];else for(let l=0;l<s;l++,n+=e,o+=r)for(let c=0;c<r;c++)a[n+c]=i[o+c]}b(Ft,"copyWords");var di=b(a=>a instanceof Uint32Array?a:new Uint32Array(a.buffer,a.byteOffset,a.length),"wordsOf");function Bt(a,e,t,i,r,s){let n=r.data,o=r.itemSize,l=i.components,c=i.integer?e:a,u=Math.min(s,Math.floor(n.length/o)),h=Math.min(o,l);if(h===o&&(i.integer?n instanceof Uint32Array:n instanceof Float32Array))Ft(e,t,i.offset,di(n),o,u);else{let d=i.integer||!r.normalized||n instanceof Float32Array?0:n instanceof Int8Array?127:n instanceof Int16Array?32767:n instanceof Uint8Array?255:n instanceof Uint16Array?65535:4294967295,f=n instanceof Int8Array||n instanceof Int16Array;for(let m=0,y=i.offset,g=0;m<u;m++,y+=t,g+=o)for(let p=0;p<h;p++)c[y+p]=d===0?n[g+p]:f?Math.max(n[g+p]/d,-1):n[g+p]/d}if(h<l)for(let d=0,f=i.offset;d<u;d++,f+=t)for(let m=h;m<l;m++)c[f+m]=m===3?1:0;for(let d=u,f=i.offset+u*t;d<s;d++,f+=t)for(let m=0;m<l;m++)c[f+m]=m===3?1:0}b(Bt,"packStreamSlot3D");function _e(a,e,t,i,r,s,n){n<=s||Ft(a,e,s*e+t,new Uint32Array(i.buffer,i.byteOffset+s*r*4,(n-s)*r),r,n-s)}b(_e,"packInstanceStream3D");function Nt(a,e){let t=e.data;if(a==="joints")return t instanceof Uint32Array?t:Uint32Array.from(t);if(t instanceof Float32Array)return t;let i=new Float32Array(t.length);if(!e.normalized)return i.set(t),i;let r=t instanceof Int8Array||t instanceof Int16Array,s=r?t instanceof Int8Array?127:32767:t instanceof Uint8Array?255:t instanceof Uint16Array?65535:4294967295;for(let n=0;n<t.length;n++)i[n]=r?Math.max(t[n]/s,-1):t[n]/s;return i}b(Nt,"convertVertexAttribute3D");function Vt(a,e,t){let i=new Float32Array(a.length*e*t*4);return a.forEach((r,s)=>{[r.position,r.normal].slice(0,e).forEach((n,o)=>{if(!n)return;let l=(s*e+o)*t*4;for(let c=0;c<t;c++)i[l+c*4]=n[c*3],i[l+c*4+1]=n[c*3+1],i[l+c*4+2]=n[c*3+2]})}),i}b(Vt,"packMorphStorage3D");function Gt(a){let e=a.index?.data,t=Math.floor(a.drawCount/3),i=new Uint32Array(t*6);for(let r=0;r<t;r++){let s=e?e[r*3]:r*3,n=e?e[r*3+1]:r*3+1,o=e?e[r*3+2]:r*3+2;i.set([s,n,n,o,o,s],r*6)}return i}b(Gt,"packWireIndices3D");function Wt(a,e,t,i,r){let s=a.morphWeights,n=r+48,o=r+56,l=0;for(let c=0;c<s.length;c++){let u=s[c];if(u===0)continue;if(l<8){i[n+l]=c,t[o+l]=u,l++;continue}let h=0;for(let d=1;d<l;d++)Math.abs(t[o+d])<Math.abs(t[o+h])&&(h=d);Math.abs(u)>Math.abs(t[o+h])&&(i[n+h]=c,t[o+h]=u)}a instanceof U&&!a.skeleton&&(l=Math.min(8,a.animations.morphCount,a.geometry.morphTargets.length)),i[r+44]=e.morph.vertexCount,i[r+45]=e.morph.channels,i[r+46]=l,i[r+47]=0}b(Wt,"writeObjectMorph3D");function jt(a,e){return a.topology==="line-strip"?e.index?.format:void 0}b(jt,"stripIndexFormat");function fi(a){let e=Oe(a),t=a.morphTargets;return{skin:e&&{layout:e},morph:t.length?{channels:t.some(i=>i.normal)?2:1}:void 0,index:a.index?{format:a.index.data instanceof Uint32Array?"uint32":"uint16"}:void 0}}b(fi,"preparationInputs");var $t={slots:[{name:"position",location:0,offset:0,components:3,integer:!1}],words:3,key:"position"},B=Object.freeze({VERTEX:1,FRAGMENT:2}),I=Object.freeze({MAP_READ:1,COPY_DST:8,INDEX:16,VERTEX:32,UNIFORM:64,STORAGE:128}),R=Object.freeze({COPY_SRC:1,COPY_DST:2,TEXTURE_BINDING:4,RENDER_ATTACHMENT:16}),pi=1,Re="rgba8unorm-srgb",Z="rgba16float",Ie="depth32float",ee="depth24plus",mi=new Set(["rgba16float","rgba8unorm","rgba8unorm-srgb","bgra8unorm","bgra8unorm-srgb"]),ze=b(a=>mi.has(a)?4:1,"multisampleCount3D"),gi=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),Fe=600;function Be(a){let e=a;return[Math.max(1,e.videoWidth??e.naturalWidth??e.width??1),Math.max(1,e.videoHeight??e.naturalHeight??e.height??1)]}b(Be,"hostSize");function vi(a,e){return a.lost.then(t=>{let i=e;e=void 0,i?.(t)}),()=>{e=void 0}}b(vi,"observeDeviceLoss");async function qt(a){if(typeof navigator>"u"||!navigator.gpu)throw new A("WORLD3D_CONTEXT_UNAVAILABLE","webgpu");let e=await navigator.gpu.requestAdapter({powerPreference:a??"high-performance"});if(!e)throw new A("WORLD3D_CONTEXT_UNAVAILABLE","webgpu adapter");let t=["texture-compression-bc","texture-compression-etc2","texture-compression-astc","timestamp-query"].filter(i=>e.features.has(i));try{return await e.requestDevice({requiredFeatures:t})}catch(i){throw new A("WORLD3D_CONTEXT_UNAVAILABLE","webgpu device",i)}}b(qt,"requestDevice3D");function bi(a){let{customWgsl:e,depthHook:t,customKey:i,...r}=a;return i!==void 0&&(a.customVertexWgsl!==void 0||a.customNormalWgsl!==void 0)?{...r,customKey:i}:r}b(bi,"withoutDepthHook3D");function Ne(a){return a.name?'mesh "'+a.name+'"':"mesh #"+a.id}b(Ne,"meshName3D");var fe=class{static{b(this,"WebGPURenderer3D")}canvas;toneMapping;exposure;shadowsEnabled;postProcess=ye();viewport;autoClear=!0;#s;#t=!1;#r;#h=!1;#o;#u=[];#A={fog:!1,environment:!1};#$=ye();#y;#a="none";info={frame:0,drawCalls:0,triangles:0,visited:0,culled:0,lightsDropped:0,lightsTiled:0,shadowMaps:0,programs:0,geometries:0,textures:0,postSamples:1};#e;#x;#n;#d;#f;#N;#p;#O;#i;#l=new it;#M=new Float32Array(ve);#V=new Float32Array(we.width*we.rows*4);#m;#g;#E;#P;#ie;#se;#re;#Oe;#Le;#_e;#Re;#me;#ge;#ne;#Ie;#G;#ve;#be;#oe;#ae;#ze;#q;#Fe;#L;#we;#le=new Map;#v=new Map;#_=new Map;#S=new Map;#Y=new Map;#Be=new WeakMap;#$e=0;#R=new Map;#b=new Map;#W=new yt(this,(e,t)=>this.prepareChain(e,t),e=>this.releaseTexture(e));#D=new Map;#I=new Map;#z=new Map;#F=new Map;#c;#ye=!1;#Ne=0;#xe=new WeakMap;#Me=new Map;#Se=new Map;#Ve=new Map;#ce=[];#De=!1;#H;#Te;#U;#X=new Map;#Ae="";#K=256;#J=new ArrayBuffer(256*256);#Ge=new Float32Array(this.#J);#We=new Int32Array(this.#J);#k=0;#B;#j;#he="";#Q;#Z;#ue;#ee;#C=0;#Ee=0;#w=!1;#Ue;#T=!1;#je=new Float32Array(16);#qe=new Float32Array(9);#Ye=new Float32Array(256/4);constructor(e,t,i){this.#e=new he(e.memoryBudgetBytes),this.info.textureResidency=this.#W.info,this.#i=new ue(this.#e);let r=e.canvas,s=r.getContext("webgpu");if(!s)throw new A("WORLD3D_CONTEXT_UNAVAILABLE","webgpu canvas context");this.canvas=r,this.#x=e,this.#p=t,this.#O=i,this.#n=s,this.#d=navigator.gpu.getPreferredCanvasFormat(),this.#N=e.alpha??!1,this.#f=e.antialias??!0?4:1,this.toneMapping=e.toneMapping??"aces",this.exposure=e.exposure??1,this.shadowsEnabled=e.shadows??!0,this.#e.prepare(()=>this.build(t))}get memory(){return this.#e.snapshot()}get device(){return this.#p}build(e){let t=this.#n,i=e.limits.maxTextureDimension2D;this.#q=Math.min(this.#x.shadowAtlasSize??2048,i),this.#Fe=Math.min(Ze.maxEdge,i),t.configure({device:e,format:this.#d,alphaMode:this.#N?"premultiplied":"opaque",usage:R.RENDER_ATTACHMENT|R.COPY_SRC});let r=[];for(let l=0;l<7;l++)r.push({binding:1+l*2,visibility:B.FRAGMENT,texture:{}}),r.push({binding:2+l*2,visibility:B.FRAGMENT,sampler:{}});let s=B.VERTEX|B.FRAGMENT;this.#E=e.createBindGroupLayout({entries:[{binding:0,visibility:s,buffer:{}},{binding:1,visibility:B.FRAGMENT,texture:{sampleType:"depth"}},{binding:2,visibility:B.FRAGMENT,sampler:{type:"comparison"}},{binding:3,visibility:B.FRAGMENT,texture:{viewDimension:"cube"}},{binding:4,visibility:B.FRAGMENT,sampler:{}},{binding:5,visibility:B.FRAGMENT,texture:{}},{binding:6,visibility:B.FRAGMENT,sampler:{}},{binding:7,visibility:B.FRAGMENT,texture:{sampleType:"depth"}},{binding:8,visibility:B.FRAGMENT,buffer:{type:"read-only-storage"}}]}),this.#P=e.createBindGroupLayout({entries:[{binding:0,visibility:s,buffer:{}}]}),this.#ie=e.createBindGroupLayout({entries:[{binding:0,visibility:s,buffer:{}},...r]}),this.#se=e.createBindGroupLayout({entries:[{binding:0,visibility:s,buffer:{hasDynamicOffset:!0,minBindingSize:256}}]}),this.#re=e.createBindGroupLayout({entries:[{binding:0,visibility:B.VERTEX,buffer:{type:"read-only-storage"}},{binding:1,visibility:B.VERTEX,buffer:{type:"read-only-storage"}}]}),this.#Oe=e.createPipelineLayout({bindGroupLayouts:[this.#E,this.#ie,this.#se,this.#re]}),this.#Le=e.createPipelineLayout({bindGroupLayouts:[this.#P,this.#ie,this.#se,this.#re]}),this.#m=this.#e.buffer(e,"internal",{size:ve*4,usage:I.UNIFORM|I.COPY_DST}),this.#g=this.#e.buffer(e,"internal",{size:this.#V.byteLength,usage:I.STORAGE|I.COPY_DST}),this.#L=this.createObjectBuffer(this.#K),this.#we=this.createObjectGroup(this.#L);let n=this.#_e=this.#e.texture(e,"internal",{size:[1,1],format:"rgba8unorm",usage:R.TEXTURE_BINDING|R.COPY_DST});e.queue.writeTexture({texture:n},new Uint8Array([255,255,255,255]),{},[1,1]),this.#me=n.createView();let o=this.#Re=this.#e.texture(e,"internal",{size:[1,1,6],format:"rgba8unorm",usage:R.TEXTURE_BINDING|R.COPY_DST});for(let l=0;l<6;l++)e.queue.writeTexture({texture:o,origin:[0,0,l]},new Uint8Array([255,255,255,255]),{},[1,1]);this.#ge=o.createView({dimension:"cube"}),this.#ne=void 0,this.#G=e.createSampler({magFilter:"linear",minFilter:"linear",mipmapFilter:"linear"}),this.#ve=e.createSampler({compare:"less-equal",magFilter:"linear",minFilter:"linear"}),this.#be=e.createSampler({magFilter:"linear",minFilter:"linear",addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge"}),this.#oe=this.#e.buffer(e,"internal",{size:64,usage:I.STORAGE}),this.#ae=this.#e.buffer(e,"internal",{size:16,usage:I.STORAGE}),this.#ze=this.createSkinGroup(this.#oe,this.#ae),this.#Ie=vi(e,l=>{this.#w=!0,this.forgetDevice(),this.#x.onDeviceLost?.(l.message)})}forgetDevice(){this.#i.reset(!0),this.#W.clear(!0),this.#e.forgetDevice();for(let e of this.#S.values())e.unsubscribe();for(let e of this.#b.values())e.unsubscribe();for(let[e,t]of this.#D)me(e),t.unsubscribe();for(let e of this.#I.values())e.unsubscribe();this.#S.clear(),this.#Y.clear(),this.#b.clear(),this.#D.clear(),this.#I.clear(),this.#R.clear(),this.#z.clear(),this.#F.clear(),this.#le.clear(),this.#v.clear(),this.cancelCompilation(),this.#Me.clear(),this.#Se.clear(),this.#X.clear(),this.#ce.length=0,this.#xe=new WeakMap,this.#fe=new WeakMap,this.#s=void 0,this.#r=void 0,this.#y=void 0,this.#c=void 0,this.#H=this.#Te=void 0,this.#U=void 0,this.#Ae="",this.#B=this.#j=void 0,this.#he="",this.#Q=void 0,this.#Z=void 0,this.#ue=void 0,this.resetPassState()}get isDeviceLost(){return this.#w}restoreDevice(e){return this.#T?Promise.reject(new A("WORLD3D_DISPOSED","renderer")):this.#w?e!==void 0&&(typeof e!="object"||e===null)?Promise.reject(new A("WORLD3D_INPUT_INVALID","device")):this.#Ue??=this.restore(e).finally(()=>{this.#Ue=void 0}):Promise.reject(new A("WORLD3D_INPUT_INVALID","the device is not lost"))}async restore(e){let t=e??await qt(this.#x.powerPreference);if(this.#T)throw e||t.destroy(),new A("WORLD3D_DISPOSED","renderer");this.#O&&this.#p.destroy(),this.#p=t,this.#O=e===void 0,this.#w=!1;try{this.#e.prepare(()=>this.build(t))}catch(i){throw this.#w=!0,this.forgetDevice(),new A("WORLD3D_CONTEXT_LOST","webgpu device restore",i)}}setSize(e,t,i=1){let r=Math.max(1,Math.floor(e*i)),s=Math.max(1,Math.floor(t*i));if(!Number.isFinite(r)||!Number.isFinite(s))throw new A("WORLD3D_INPUT_INVALID","size");this.canvas.width!==r&&(this.canvas.width=r),this.canvas.height!==s&&(this.canvas.height=s)}resizeToDisplaySize(e=1){let t=this.canvas,i=t.clientWidth;if(typeof i!="number")return!1;let r=t.clientHeight,s=Math.min(e,this.#Fe/Math.max(1,i,r)),n=Math.max(1,Math.floor(i*s)),o=Math.max(1,Math.floor(r*s));return t.width===n&&t.height===o?!1:(t.width=n,t.height=o,!0)}createObjectBuffer(e){return this.#e.buffer(this.device,"internal",{size:e*256,usage:I.UNIFORM|I.COPY_DST})}createObjectGroup(e){return this.device.createBindGroup({layout:this.#se,entries:[{binding:0,resource:{buffer:e,size:256}}]})}createSkinGroup(e,t){return this.device.createBindGroup({layout:this.#re,entries:[{binding:0,resource:{buffer:e}},{binding:1,resource:{buffer:t}}]})}writeBuffer(e,t,i,r="geometry",s=t.length,n=s,o=0){let l=Math.max(4,Math.ceil(Math.max(s,n)*t.BYTES_PER_ELEMENT/4)*4);if(e&&e.bytes>=l)return this.uploadBuffer(e.buffer,t,s,o),e;let c=this.#e.prepare(()=>{let u=this.#e.buffer(this.device,r,{size:l,usage:i|I.COPY_DST});return this.uploadBuffer(u,t,s,0),{buffer:u,version:-1,bytes:l}});return this.#e.destroy(e?.buffer),c}uploadBuffer(e,t,i,r){if(i*t.BYTES_PER_ELEMENT%4===0)this.device.queue.writeBuffer(e,r*t.BYTES_PER_ELEMENT,t.buffer,t.byteOffset+r*t.BYTES_PER_ELEMENT,(i-r)*t.BYTES_PER_ELEMENT);else{let s=new Uint16Array(i+1);s.set(t.subarray(0,i)),this.device.queue.writeBuffer(e,0,s)}}sampler(e,t=0){let i=e.magFilter==="linear"&&e.minFilter==="linear"&&e.mipmaps?Math.min(Math.max(Math.floor(e.anisotropy),1),16):1,r=e.wrapS+e.wrapT+e.magFilter+e.minFilter+e.mipmaps+i+":"+t,s=this.#Me.get(r);if(!s){let n=b(o=>o==="clamp"?"clamp-to-edge":o==="mirror"?"mirror-repeat":"repeat","wrap");s=this.device.createSampler({addressModeU:n(e.wrapS),addressModeV:n(e.wrapT),addressModeW:"clamp-to-edge",magFilter:e.magFilter,minFilter:e.minFilter,mipmapFilter:e.mipmaps?"linear":"nearest",lodMinClamp:t,maxAnisotropy:i}),this.#Me.set(r,s)}return s}uploadSource(e,t,i,r){let s=this.device.queue;if(le(t)){let l=t.data;if(r){let c=t.width*4,u=new Uint8Array(l.length);for(let h=0;h<t.height;h++)u.set(l.subarray(h*c,h*c+c),(t.height-1-h)*c);l=u}s.writeTexture({texture:e,origin:[0,0,i]},l.buffer,{offset:l.byteOffset,bytesPerRow:t.width*4,rowsPerImage:t.height},[t.width,t.height]);return}let[n,o]=Be(t);s.copyExternalImageToTexture({source:t,flipY:r},{texture:e,origin:[0,0,i]},[n,o])}generateMipmaps(e,t){let i=this.device,r=e.format,s=this.#Se.get(r);if(!s){let o=i.createShaderModule({code:Ct});s=i.createRenderPipeline({layout:"auto",vertex:{module:o,entryPoint:"vertexMain"},fragment:{module:o,entryPoint:"fragmentMain",targets:[{format:r}]},primitive:{topology:"triangle-list"}}),this.#Se.set(r,s)}let n=i.createCommandEncoder();for(let o=0;o<t;o++)for(let l=1;l<e.mipLevelCount;l++){let c=e.createView({dimension:"2d",baseMipLevel:l-1,mipLevelCount:1,baseArrayLayer:o,arrayLayerCount:1}),u=this.#i.begin(n,{colorAttachments:[{view:e.createView({dimension:"2d",baseMipLevel:l,mipLevelCount:1,baseArrayLayer:o,arrayLayerCount:1}),loadOp:"clear",storeOp:"store"}]},"mipmap",Math.max(1,e.width>>l),Math.max(1,e.height>>l),"mipmap");u.setPipeline(s),u.setBindGroup(0,i.createBindGroup({layout:s.getBindGroupLayout(0),entries:[{binding:0,resource:c},{binding:1,resource:this.#G}]})),u.draw(3),this.#i.end(u,!0)}i.queue.submit([n.finish()]),this.#i.submitted(n)}createColorTexture(e,t,i,r){let s=this.device.limits.maxTextureDimension2D;if(e>s||t>s)throw new A("WORLD3D_BUDGET","texture size");return this.#e.texture(this.device,"textures",{size:[e,t,i],format:r.colorSpace==="srgb"?"rgba8unorm-srgb":"rgba8unorm",mipLevelCount:r.mipmaps?Math.floor(Math.log2(Math.max(e,t)))+1:1,usage:R.TEXTURE_BINDING|R.COPY_DST|R.RENDER_ATTACHMENT})}textureEntry(e,t){let i=this.#b.get(e);if(i&&i.version===e.version)return i;let{texture:r,view:s}=this.#e.prepare(t),n=i?.texture;if(i)i.texture=r,i.view=s;else{let o={texture:r,view:s,sampler:this.#G,version:-1,maxMip:0,bytes:0,firstMip:0,revision:0,unsubscribe:e.onDispose(()=>this.releaseTexture(e))};this.#b.set(e,i=o)}return this.#e.destroy(n),i.sampler=this.sampler(e),i.maxMip=r.mipLevelCount-1,i.version=e.version,e instanceof ce||this.#W.register(e,i,r.width,r.height,r.mipLevelCount),i}releaseTexture(e){let t=this.#b.get(e);t&&(this.#b.delete(e),t.unsubscribe(),e instanceof ce||this.#W.release(e,t),this.#e.destroy(t.texture))}createCompressedTexture(e,t){let i=this.compressedFormat(t.format,e.colorSpace==="srgb");if(!i)throw new A("WORLD3D_RESOURCE_FAILED","compressed format "+t.format+" is not supported by this device");let r=this.#e.texture(this.device,"textures",{size:[Math.ceil(t.width/4)*4,Math.ceil(t.height/4)*4],format:i,mipLevelCount:t.levels.length,usage:R.TEXTURE_BINDING|R.COPY_DST});return this.writeCompressedChain(r,t,0),r}prepareChain(e,t){let i=this.device,r=this.#b.get(e),s="pending",{gpu:n,view:o,sampler:l}=this.#e.prepare(()=>{let c=0,u=[];try{for(let m of["validation","out-of-memory","internal"])i.pushErrorScope(m),c++;let h=this.createCompressedTexture(e,t),d=h.createView(),f=this.sampler(e);return u.push(i.queue.onSubmittedWorkDone()),{gpu:h,view:d,sampler:f}}finally{for(;c-- >0;)u.push(i.popErrorScope());Promise.all(u).then(h=>{s=h.some(Boolean)?"failed":"ready"},()=>{s="failed"})}});return{poll:b(()=>s,"poll"),finish:b(c=>{let u=r.texture;c&&(r.texture=n,r.view=o,r.sampler=l),this.#e.destroy(c?u:n)},"finish")}}texture2d(e,t){let i=e.source;if(i instanceof X)return i===this.#ee?{view:(this.#ne??=(()=>{let l=this.#e.texture(this.device,"internal",{size:[1,1],format:"rgba8unorm",usage:R.TEXTURE_BINDING|R.COPY_DST});return{texture:l,view:l.createView()}})()).view,sampler:this.sampler(e),key:"drawing"}:{view:this.target(i).colorView,sampler:this.sampler(e),key:"t"+i.id+":"+i.version};let r=this.textureEntry(e,()=>{if(ie(i)){let c=this.createCompressedTexture(e,i);return{texture:c,view:c.createView()}}let[n,o]=le(i)?[i.width,i.height]:Be(i),l=this.createColorTexture(n,o,1,e);return this.uploadSource(l,i,0,e.flipY),l.mipLevelCount>1&&this.generateMipmaps(l,1),{texture:l,view:l.createView()}}),s=0;if(t&&$e(e)){let n=ie(i)?i:r.texture;s=Math.max(0,qe(this,n.width,n.height,r.maxMip)-r.firstMip)}return{view:r.view,sampler:s?this.sampler(e,s):r.sampler,key:e.id+":"+r.revision+":"+s}}writeCompressedChain(e,t,i){let r=et[t.format],s=t.width,n=t.height;t.levels.forEach((o,l)=>{let c=Math.ceil(s/4),u=Math.ceil(n/4);this.device.queue.writeTexture({texture:e,mipLevel:l,origin:[0,0,i]},o.buffer,{offset:o.byteOffset,bytesPerRow:c*r,rowsPerImage:u},[c*4,u*4]),s=Math.max(1,s>>1),n=Math.max(1,n>>1)})}compressedFormat(e,t){let r={bc1:["texture-compression-bc","bc1-rgba-unorm"],bc3:["texture-compression-bc","bc3-rgba-unorm"],bc7:["texture-compression-bc","bc7-rgba-unorm"],"etc2-rgb8":["texture-compression-etc2","etc2-rgb8unorm"],"etc2-rgba8":["texture-compression-etc2","etc2-rgba8unorm"],"astc-4x4":["texture-compression-astc","astc-4x4-unorm"]}[e];if(!(!r||!this.device.features.has(r[0])))return r[1]+(t?"-srgb":"")}supportsCompressedFormat(e,t){return t!==void 0?this.compressedFormat(e,t==="srgb")!==void 0:this.compressedFormat(e,!1)!==void 0&&this.compressedFormat(e,!0)!==void 0}textureCube(e){return this.textureEntry(e,()=>{let t=e.faces[0];if(ie(t)){let s=this.compressedFormat(t.format,e.colorSpace==="srgb");if(!s)throw new A("WORLD3D_RESOURCE_FAILED","compressed format "+t.format+" is not supported by this device");let n=e.faces.filter(ie);if(n.length!==6||n.some(c=>c.format!==t.format||c.width!==t.width||c.height!==t.width||c.levels.length!==t.levels.length))throw new A("WORLD3D_INPUT_INVALID","cube faces differ in size, format or levels");let o=Math.ceil(t.width/4)*4,l=this.#e.texture(this.device,"textures",{size:[o,o,6],format:s,mipLevelCount:t.levels.length,usage:R.TEXTURE_BINDING|R.COPY_DST});return n.forEach((c,u)=>this.writeCompressedChain(l,c,u)),{texture:l,view:l.createView({dimension:"cube"})}}let i=le(t)?t.width:Be(t)[0],r=this.createColorTexture(i,i,6,e);return e.faces.forEach((s,n)=>this.uploadSource(r,s,n,!1)),r.mipLevelCount>1&&this.generateMipmaps(r,6),{texture:r,view:r.createView({dimension:"cube"})}})}target(e){if(e.isDisposed)throw new A("WORLD3D_DISPOSED","render target");let t=this.#D.get(e);if(t&&t.version===e.version)return t;let i=this.device.limits.maxTextureDimension2D;if(e.width>i||e.height>i)throw new A("WORLD3D_BUDGET","render target size");let r=e===this.#s?.scene||e===this.#s?.mask?"post":"targets",{color:s,colorView:n,depth:o,depthView:l}=this.#e.prepare(()=>{let c=this.#e.texture(this.device,r,{size:[e.width,e.height],format:e.format==="rgba16f"?Z:Re,usage:R.RENDER_ATTACHMENT|R.TEXTURE_BINDING|R.COPY_SRC}),u=e.depth?this.#e.texture(this.device,r,{size:[e.width,e.height],format:ee,usage:e.depthTexture?R.RENDER_ATTACHMENT|R.TEXTURE_BINDING:R.RENDER_ATTACHMENT}):void 0;return{color:c,colorView:c.createView(),depth:u,depthView:u?.createView()}});if(t)this.#e.destroy(t.color),this.#e.destroy(t.depth),t.color=s,t.colorView=n,t.depth=o,t.depthView=l;else{let c={color:s,colorView:n,depth:o,depthView:l,version:-1,unsubscribe:e.onDispose(()=>{let u=this.#D.get(e);u&&this.#D.delete(e)&&(this.#e.destroy(u.color),this.#e.destroy(u.depth))})};this.#D.set(e,t=c)}return t.version=e.version,t}geometry(e){let t=this.#S.get(e);if(t&&t.serial===this.#C)return t;if(!t){let n={position:void 0,surfaces:new Map,hints:0,inputVersion:0,skin:void 0,index:void 0,wire:void 0,morph:void 0,layoutVersion:-1,serial:-1,unsubscribe:e.onDispose(()=>this.releaseGeometry(e))};this.#S.set(e,t=n)}let i=e.getAttribute("position"),r=ke(e)|(i?.dynamic?1:0)|(e.getAttribute("joints")?.dynamic?32:0)|(e.getAttribute("weights")?.dynamic?64:0);if(t.layoutVersion!==e.layoutVersion||t.hints!==r){t.hints=r,t.inputVersion++,t.position=this.restream(t.position,i&&$t,e);for(let[n,o]of t.surfaces)o.streams=this.planSurface(e,n,r,o.streams);t.skin=this.restream(t.skin,Oe(e),e)}t.position&&this.packStream(t.position,e),t.skin&&this.packStream(t.skin,e);let s=e.index;if(s){if(t.index?.attribute!==s||t.index.version!==s.version){let n=s.data instanceof Uint32Array||s.data instanceof Uint16Array?s.data:Uint16Array.from(s.data),o=this.writeBuffer(t.index,n,I.INDEX);t.index={buffer:o.buffer,bytes:o.bytes,version:s.version,attribute:s,format:n instanceof Uint32Array?"uint32":"uint16"}}}else t.index&&(this.#e.destroy(t.index.buffer),t.index=void 0);if(t.layoutVersion!==e.layoutVersion){this.#e.destroy(t.morph?.buffer),t.morph=void 0;let n=e.morphTargets;if(n.length>0){let o=e.vertexCount,l=n.some(u=>u.normal)?2:1,c=Vt(n,l,o);if(c.byteLength>this.device.limits.maxStorageBufferBindingSize)throw new A("WORLD3D_BUDGET","morph target data");t.morph={buffer:this.writeBuffer(void 0,c,I.STORAGE,"animation").buffer,channels:l,vertexCount:o}}this.#e.destroy(t.wire?.buffer),t.wire=void 0,t.layoutVersion=e.layoutVersion}return t.serial=this.#C,t}wireframe(e,t){if(t.wire&&t.wire.version===e.version)return t.wire;let i=Gt(e);this.#e.destroy(t.wire?.buffer);let r={buffer:this.writeBuffer(void 0,i,I.INDEX).buffer,count:i.length,version:e.version};return t.wire=r,r}releaseGeometry(e){let t=this.#S.get(e);if(t){this.#S.delete(e),this.releaseStream(t.position);for(let i of t.surfaces.values())for(let r of i.streams)this.releaseStream(r);this.releaseStream(t.skin),this.#e.destroy(t.index?.buffer),this.#e.destroy(t.wire?.buffer),this.#e.destroy(t.morph?.buffer)}}planSurface(e,t,i,r){let s=Ce(e,t,i);for(let n=s.length;n<r.length;n++)this.releaseStream(r[n]);return s.map((n,o)=>this.restream(r[o],n,e))}surfaceBudget(e,t,i){let r=t.skin&&(e.skeleton||e instanceof U)?1:0,s=Math.min(4,this.device.limits.maxVertexBuffers??4);return Math.max(1,s-1-r-Number(i))}surfaceStreams(e,t,i){let r=this.surfaceBudget(e,i,e.isInstanced),s=i.surfaces.get(r);if(s||(s={streams:this.planSurface(t,r,i.hints,[]),serial:-1},i.surfaces.set(r,s)),s.serial!==this.#C){for(let n of s.streams)this.packStream(n,t);s.serial=this.#C}return s.streams}streamKey(e,t){let i=e.key+":"+t.vertexCount;for(let r of e.slots){let s=t.getAttribute(r.name);if(s.dynamic)return;let n=this.#Be.get(s);n===void 0&&this.#Be.set(s,n=++this.#$e),i+=":"+n}return i}releaseStream(e){!e||--e.owners>0||(e.key!==void 0&&this.#Y.delete(e.key),this.#e.destroy(e.gpu?.buffer))}restream(e,t,i){if(!t){this.releaseStream(e);return}let r=this.streamKey(t,i),s=r===void 0?void 0:this.#Y.get(r);if(s)return e!==s&&(s.owners++,this.releaseStream(e)),s;e&&e.owners>1&&(this.releaseStream(e),e=void 0),e?.key!==void 0&&this.#Y.delete(e.key);let n=i.vertexCount;return e&&e.layout.key===t.key&&e.vertexCount===n?e.key=r:e={owners:1,key:r,gpu:e?.gpu,layout:t,vertexCount:n,records:void 0,attributes:t.slots.map(()=>{}),versions:t.slots.map(()=>-1)},r!==void 0&&this.#Y.set(r,e),e}packStream(e,t){let{layout:i,attributes:r,versions:s}=e,n=i.slots,o=!1,l=!1;for(let d=0;d<n.length;d++){let f=t.getAttribute(n[d].name);(r[d]!==f||s[d]!==f.version)&&(o=!0),f.dynamic&&(l=!0)}if(!o)return;if(n.length===1){let d=n[0],f=t.getAttribute(d.name),m=f.data;if(i===$t||m instanceof Float32Array&&f.itemSize===d.components&&m.length===e.vertexCount*i.words){let y=m instanceof Float32Array?m:Nt(d.name,f);e.gpu=this.writeBuffer(e.gpu,y,I.VERTEX),e.records=void 0,r[0]=f,s[0]=f.version;return}}let c=e.gpu!==void 0&&e.versions.some(d=>d>=0),u=e.records,h=u===void 0;if(!u){let d=new ArrayBuffer(e.vertexCount*i.words*4);u={floats:new Float32Array(d),integers:new Uint32Array(d)}}for(let d=0;d<n.length;d++){let f=n[d],m=t.getAttribute(f.name);(h||r[d]!==m||s[d]!==m.version)&&Bt(u.floats,u.integers,i.words,f,m,e.vertexCount)}try{e.gpu=this.writeBuffer(e.gpu,u.floats,I.VERTEX)}catch(d){throw s.fill(-1),d}for(let d=0;d<n.length;d++){let f=t.getAttribute(n[d].name);r[d]=f,s[d]=f.version}e.records=c||l?u:void 0}instanceLayout(e){return Le(e.instanceColors?e.instanceColorSize:0,e instanceof U)}instances(e,t){let i=e instanceof U?e:void 0,r=i?void 0:Qe(e),s=i?.drawMatrices??e.instanceMatrices,n=i?i.drawColors:e.instanceColors,o=i?.drawAnimation,l=this.instanceLayout(e),c=l.words,u=e.instanceColorSize,h=this.#R.get(e);h||(h={gpu:void 0,layout:l,records:void 0,sources:[void 0,void 0,void 0],revisions:[-1,-1,-1],packed:0,lastFrame:t},this.#R.set(e,h)),h.lastFrame=t,h.layout!==l&&(h.layout=l,h.records=void 0,h.sources.fill(void 0),h.packed=0);let d=Math.floor(s.length/16),f=Math.min(i?i.drawCount:e.count,d,n?Math.floor(n.length/u):d,o?Math.floor(o.length/12):d),m=r?.matrices??e.instanceVersion,y=h.sources[0]===s&&h.sources[1]===n,g=r&&h.revisions[0]===m&&(c===16||h.revisions[1]===r.colors);if(g&&y&&h.gpu&&f<=h.packed)return h.revisions[1]=r.colors,h;if(r&&!g&&y&&h.gpu){let v=Je(r,h.revisions[0],h.revisions[1]);if(v){for(let E of v){let _=Math.floor(E/2),P=E%2!==0;if(_>=f||_>=h.packed||P&&!n)continue;let k=P?u:16,z=P?l.color.offset:0,N=P?n:s,V=_*c+z,j=h.records;j&&_e(j,c,z,N,k,_,_+1);let H=j??s;this.device.queue.writeBuffer(h.gpu.buffer,V*4,H.buffer,H.byteOffset+V*4,k*4)}if(h.revisions[0]=m,h.revisions[1]=r.colors,f<=h.packed)return h.packed=f,h}}if(c===16){let v=y&&h.revisions[0]===m?h.packed*16:0;return h.gpu=this.writeBuffer(h.gpu,s,I.VERTEX,"instances",f*16,d*16,v),h.sources[0]=s,h.revisions[0]=m,h.revisions[1]=r?.colors??e.instanceVersion,h.packed=f,h}let p=h.records;(!p||p.length<d*c)&&(p=h.records=new Uint32Array(d*c),h.sources.fill(void 0),h.packed=0);let T=[s,n,o],S=[m,r?.colors??e.instanceVersion,e.instanceVersion],C=[16,u,12],L=[0,l.color?.offset??0,l.animation??0],M=!1,D=!1;for(let v=0;v<3;v++){let E=T[v];if(!E)continue;let _=h.sources[v]!==E||h.revisions[v]!==S[v],P=_?0:h.packed;P<f&&(_e(p,c,L[v],E,C[v],P,f),M=!0),_&&(D=!0)}if((M||!h.gpu)&&(h.gpu=this.writeBuffer(h.gpu,p,I.VERTEX,"instances",f*c,d*c,D?0:h.packed*c)),D)for(let v=0;v<T.length;v++)h.sources[v]=T[v],h.revisions[v]=S[v];return h.packed=D?f:Math.max(h.packed,f),h}skin(e,t,i,r){let s=!i&&e instanceof U?e.animations:void 0;if(!i&&!t.morph&&!s)return this.#ze;let n=this.#oe;if(s){let c=this.#F.get(s);if(!c){c=this.#e.buffer(this.device,"animation",{size:s.data.byteLength,usage:I.STORAGE|I.COPY_DST}),this.device.queue.writeBuffer(c,0,s.data.buffer,s.data.byteOffset,s.data.byteLength),this.#F.set(s,c);let u=c;s.onDispose(()=>{this.#F.get(s)===u&&(this.#e.destroy(u),this.#F.delete(s))})}n=c}if(i){let c=e.skeleton,u=c.bones.length,h=this.#z.get(c);(!h||h.count!==u)&&(this.#e.destroy(h?.buffer),h={buffer:this.#e.buffer(this.device,"animation",{size:Math.max(u,1)*64,usage:I.STORAGE|I.COPY_DST}),version:-1,count:u,lastFrame:r},this.#z.set(c,h)),h.lastFrame=r,h.version!==c.version&&u>0&&(this.device.queue.writeBuffer(h.buffer,0,c.boneMatrices.buffer,c.boneMatrices.byteOffset,c.boneMatrices.byteLength),h.version=c.version),n=h.buffer}let o=t.morph?.buffer??this.#ae,l=this.#xe.get(e);return(!l||l.bones!==n||l.morph!==o)&&(l={group:this.createSkinGroup(n,o),bones:n,morph:o},this.#xe.set(e,l)),l.group}material(e){let t=this.#I.get(e);if(!t){let g=this.#e.buffer(this.device,"materials",{size:256,usage:I.UNIFORM|I.COPY_DST}),p={buffer:g,group:void 0,key:"",serial:-1,unsubscribe:e.onDispose(()=>{this.#I.delete(e)&&this.#e.destroy(g)})};this.#I.set(e,t=p)}if(t.serial===this.#C&&t.group)return t.group;t.serial=this.#C;let i=this.#Ye,r=e.emissiveIntensity,s=e.map;i[0]=e.color[0],i[1]=e.color[1],i[2]=e.color[2],i[3]=e.opacity,i[4]=e.emissive[0]*r,i[5]=e.emissive[1]*r,i[6]=e.emissive[2]*r,i[7]=e.softness,i[8]=e.metallic,i[9]=e.roughness,i[10]=e.normalScale,i[11]=e.occlusionStrength,i[12]=e.specular[0],i[13]=e.specular[1],i[14]=e.specular[2],i[15]=e.shading==="toon"?e.toonSteps:e.shininess,i[16]=e.alphaCutoff,i[17]=e.environmentIntensity,i[18]=e.clearcoat,i[19]=e.clearcoatRoughness;let n=1,o=0,l=0,c=0,u=1,h=0;if(s?.hasTransform){let g=Math.cos(s.rotation),p=Math.sin(s.rotation);n=g*s.repeat[0],o=-p*s.repeat[1],l=s.offset[0],c=p*s.repeat[0],u=g*s.repeat[1],h=s.offset[1]}s?.source instanceof X&&(c=-c,u=-u,h=1-h),i[20]=n,i[21]=o,i[22]=l,i[23]=0,i[24]=c,i[25]=u,i[26]=h,i[27]=0,i[28]=e.rotation,i[29]=e.sizeAttenuation?1:0,i[30]=e.reflectionDistortion,i[31]=e.reflectionStrength,e.shader?i.set(e.shader.uniforms,32):i.fill(0,32,48),i[48]=e.sheenColor[0]*e.sheen,i[49]=e.sheenColor[1]*e.sheen,i[50]=e.sheenColor[2]*e.sheen,i[51]=e.sheenRoughness,i[52]=e.lightMapIntensity,i[53]=e.transmission,i[54]=e.ior,i[55]=e.thickness,i[56]=e.attenuationColor[0],i[57]=e.attenuationColor[1],i[58]=e.attenuationColor[2],i[59]=Number.isFinite(e.attenuationDistance)?e.attenuationDistance:0;let d=e.splat;i[60]=d?.repeat[0]??1,i[61]=d?.repeat[1]??1,i[62]=d?.repeat[2]??1,i[63]=d?.repeat[3]??1,this.device.queue.writeBuffer(t.buffer,0,i);let f=[{binding:0,resource:{buffer:t.buffer}}],m="",y=je(e,this.#l);return(d?[d.layers[0],e.normalMap,d.layers[3]??d.layers[0],d.layers[2]??d.layers[0],d.layers[1]??d.layers[0],d.weights,e.reflectionMap]:[e.map,e.normalMap,e.metallicRoughnessMap,e.occlusionMap,e.emissiveMap,e.lightMap,e.reflectionMap]).forEach((g,p)=>{let T=g&&!g.isDisposed?this.texture2d(g,y):void 0;f.push({binding:1+p*2,resource:T?.view??this.#me},{binding:2+p*2,resource:T?.sampler??this.#G}),m+=(T?.key??"-")+"|"}),(!t.group||t.key!==m)&&(t.group=this.device.createBindGroup({layout:this.#ie,entries:f}),t.key=m),t.group}async preparePipelines(e,t,i){let r=this.#p,s=b(()=>{if(this.#T)throw new A("WORLD3D_DISPOSED","renderer");if(this.#w||this.#p!==r)throw new A("WORLD3D_CONTEXT_LOST","pipeline preparation");if(i?.isDisposed)throw new A("WORLD3D_DISPOSED","render target")},"check");if(s(),typeof r.createRenderPipelineAsync!="function")return!1;let n=b(()=>new Promise(p=>setTimeout(p,0)),"pause");await n(),s();let o=this.postProcess.enabled,l=i?i.format==="rgba16f"?"hdr":"target":"canvas",c=o?this.postProcess.msaa&&ze(Z)>1?"hdr-msaa":"hdr":l,u=o?l==="canvas"?"canvas-single":l:void 0,h={fog:e.fog!==void 0,environment:!!e.environment&&!e.environment.isDisposed},d=o?"none":ge(this.toneMapping,i),f=new Map,m=new Set,y=b(async()=>{let p=await Promise.all(Array.from(m,T=>T.done));m.clear(),s();for(let T of p)if(T)throw T},"drain"),g=0;for(let p of xt(e,t,c,u,this.shadowsEnabled,this.#l.autoInstanceThreshold)){if((++g>=128||m.size>=8)&&(await y(),await n(),s(),g=0),!p)continue;let{item:T,kind:S,mirrored:C}=p,{geometry:L,material:M}=T;if(L.isDisposed||M.isDisposed)continue;let D=f.get(L);D||f.set(L,D=fi(L));let v=this.features(T,D,S,h,p,d),E=M.wireframe&&S!=="depth"&&L.topology==="triangles",_=this.surfaceBudget(T.mesh,D,T.mesh.isInstanced||p.batch===!0),P=Ce(L,_,ke(L)).map(k=>({layout:k}));this.pipeline(v,T,D,P,S,C&&!v.skinning,E,m)}return await y(),s(),!0}cancelCompilation(){for(let e of this.#_.values())e!=="refused"&&e.finish();this.#_.clear()}compilePipeline(e,t,i){let r,n={done:new Promise(o=>{r=o}),finish:b((o,l)=>{n.finish=()=>{},this.#_.delete(e),o?this.#v.has(e)||this.#v.set(e,o):i&&this.#_.set(e,"refused"),r(o?void 0:new A("WORLD3D_SHADER_FAILED",e,l))},"finish")};this.#_.set(e,n);try{Promise.resolve(this.#p.createRenderPipelineAsync(t)).then(o=>n.finish(o),o=>n.finish(void 0,o))}catch(o){n.finish(void 0,o)}return n}features(e,t,i,r,s,n=this.#a){let{mesh:o,material:l}=e,c=i==="depth"||i==="scene-depth",u=l.shading!=="unlit"&&l.shading!=="matcap"&&!c,h=e.geometry.getAttribute("uv")!==void 0,d=o.isInstanced||s?.batch===!0,f=e.geometry.getAttribute("uv1")!==void 0&&!c,m=f&&u&&l.occlusionMap?.channel===1,y=f&&l.shading!=="matcap"&&l.emissiveMap?.channel===1,g=f&&u&&l.lightMap?.channel===1,p=u&&l.lightMap!==void 0&&(h||g),T=o.skeleton!==void 0&&t.skin!==void 0,S=d&&!T&&o instanceof U,C=c&&st(l.shader?.wgsl);return{shading:l.shading,depthOnly:c,normal:e.geometry.getAttribute("normal")!==void 0&&(!c||l.shader?.wgslVertex!==void 0||C),uv:h&&(!c||l.map!==void 0&&l.alphaMode!=="opaque"||l.shader?.wgslVertex!==void 0||C),tangent:u&&h&&l.normalMap!==void 0&&e.geometry.getAttribute("tangent")!==void 0&&!S,vertexColor:l.vertexColors&&e.geometry.getAttribute("color")!==void 0&&!S,skinning:T,morph:t.morph!==void 0,morphNormals:t.morph?.channels===2,skinInstancing:d&&!T&&o instanceof U&&t.skin!==void 0,splat:!c&&h&&l.splat!==void 0,gpuParticles:d&&!c&&o instanceof pe,softDepth:!c&&l.softness>0&&(s?.soft??this.#ye),instancing:d,instanceColor:d&&!c&&o.instanceColors!==void 0,billboard:l.billboard&&!l.screenSpace,screenSpace:l.screenSpace,map:h&&l.map!==void 0&&(!c||l.alphaMode!=="opaque"||C),mapFromTarget:!c&&h&&l.map?.source instanceof X,normalMap:u&&h&&l.normalMap!==void 0,metallicRoughnessMap:u&&h&&l.metallicRoughnessMap!==void 0&&l.shading==="standard",occlusionMap:u&&(h||m)&&l.occlusionMap!==void 0,uv1:(m||y||g)&&!S,occlusionUv1:m&&!S,emissiveUv1:y&&!S,lightMap:p,lightUv1:g&&!S,transmission:!c&&(s?.grab??this.#pe)&&l.shading==="standard"&&l.transmission>0,emissiveMap:!c&&(h||y)&&l.emissiveMap!==void 0&&l.shading!=="matcap",alphaMask:l.alphaMode==="mask",alphaBlend:l.alphaMode==="blend",...!c&&l.alphaMode==="mask"&&this.passSamples(i)>1?{alphaToCoverage:!0}:{},premultipliedAlpha:!c&&l.alphaMode==="blend"&&l.blending==="premultiplied",flatShading:l.flatShading,doubleSided:l.side==="double",receiveShadow:u&&o.receiveShadow&&(s?.shadows??this.#Ee>0),environment:u&&r.environment,fog:!c&&r.fog&&l.fog,...(!c||C)&&l.shader?.wgsl!==void 0?{customKey:l.shader.key,customWgsl:l.shader.wgsl}:{},...C?{depthHook:!0}:{},...l.shader?.wgslVertex!==void 0?{customKey:l.shader.key,customVertexWgsl:l.shader.wgslVertex}:{},...u&&l.shader?.wgslNormal!==void 0?{customKey:l.shader.key,customNormalWgsl:l.shader.wgslNormal}:{},reflectionMap:u&&l.shading==="standard"&&l.reflectionMap!==void 0,toneMapped:!c&&n!=="none"&&l.toneMapped,linearOutput:i==="target"||i==="hdr"||i==="hdr-msaa"}}pipeline(e,t,i,r,s,n,o,l){let{geometry:c,material:u,mesh:h}=t,d=s==="depth",f=d||s==="scene-depth",m=Pt(e),y=zt(e,r.map(F=>F.layout),i.skin?.layout,h.isInstanced?this.instanceLayout(h):e.instancing?Le(0,!1):void 0),g=y.streams,p=o?"line-list":c.topology==="triangles"?"triangle-list":c.topology==="lines"?"line-list":c.topology==="line-strip"?"line-strip":"point-list",T=d||u.side==="double"||u.billboard?"none":u.side==="back"?"front":"back",S=!f&&u.alphaMode==="blend"?u.blending:"off",C=d||u.depthWrite,L=d?"1.5,2":u.polygonOffset?u.polygonOffset.join(","):"",M=jt(c,i),D=[m,s,p,T,n?"cw":"ccw",S,C,u.depthTest,L,y.key,M].join("/"),v=this.#v.get(D);if(v)return{key:D,pipeline:v,streams:g};let E=this.device,_=e.depthHook===!0&&typeof E.createRenderPipelineAsync=="function";if(_||l){let F=this.#_.get(D);if(F){if(F==="refused"){if(l)throw new A("WORLD3D_SHADER_FAILED",D)}else l?.add(F);return{key:D,pipeline:void 0,streams:g}}}let{maxVertexBuffers:P,maxVertexAttributes:k}=E.limits;if(typeof P=="number"&&y.buffers.length>P||typeof k=="number"&&y.attributes>k)throw new A("WORLD3D_BUDGET",Ne(h)+" reads "+y.buffers.length+" vertex buffers and "+y.attributes+" vertex attributes: "+y.description+"; this device allows "+P+" buffers and "+k+" attributes");let z=E.limits.maxVertexBufferArrayStride;for(let F of y.buffers){if(typeof z=="number"&&F.arrayStride>z)throw new A("WORLD3D_BUDGET",Ne(h)+" vertex stride "+F.arrayStride+" exceeds "+z);for(let $ of F.attributes)if(typeof k=="number"&&$.shaderLocation>=k)throw new A("WORLD3D_BUDGET",Ne(h)+" vertex location "+$.shaderLocation+" requires maxVertexAttributes above "+$.shaderLocation)}let N=this.#le.get(m);if(!N){let F=(_||l!==void 0)&&typeof E.pushErrorScope=="function";F&&E.pushErrorScope("validation");try{N=E.createShaderModule({code:Et(e),label:m})}finally{F&&Promise.resolve(E.popErrorScope()).catch(()=>{})}this.#le.set(m,N)}let V=S==="off"?void 0:S==="additive"?{color:{srcFactor:"src-alpha",dstFactor:"one"},alpha:{srcFactor:"zero",dstFactor:"one"}}:S==="multiply"?{color:{srcFactor:"dst",dstFactor:"zero"},alpha:{srcFactor:"zero",dstFactor:"one"}}:S==="premultiplied"?{color:{srcFactor:"one",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}},j=!f||e.alphaMask||e.alphaBlend||e.depthHook===!0,H=p==="triangle-list",ae={label:D,layout:f?this.#Le:this.#Oe,vertex:{module:N,entryPoint:"vertexMain",buffers:y.buffers},primitive:{topology:p,cullMode:T,frontFace:n?"cw":"ccw",...M?{stripIndexFormat:M}:{}},depthStencil:{format:f?Ie:ee,depthWriteEnabled:C,depthCompare:u.depthTest||d?"less-equal":"always",...H&&d?{depthBias:2,depthBiasSlopeScale:1.5}:{},...H&&!d&&u.polygonOffset?{depthBias:Math.round(u.polygonOffset[1]),depthBiasSlopeScale:u.polygonOffset[0]}:{}},multisample:{count:this.passSamples(s),...e.alphaToCoverage===!0?{alphaToCoverageEnabled:!0}:{}},...j?{fragment:{module:N,entryPoint:"fragmentMain",targets:f?[]:[{format:this.colorFormat(s),...V?{blend:V}:{}}]}}:{}};if(_||l){let F=this.compilePipeline(D,ae,_);return l?.add(F),{key:D,pipeline:void 0,streams:g}}return v=E.createRenderPipeline(ae),this.#v.set(D,v),{key:D,pipeline:v,streams:g}}writeObject(e,t,i){let r=this.#k++,s=r*(256/4),n=this.#Ge,o=this.#We;if(i)n.set(gi,s),n.set(e.bindMatrix,s+28);else{n.set(e.matrixWorld,s);let l=He(this.#qe,e.matrixWorld);for(let c=0;c<3;c++)n[s+16+c*4]=l[c*3],n[s+17+c*4]=l[c*3+1],n[s+18+c*4]=l[c*3+2]}return t.morph?Wt(e,t,n,o,s):o[s+46]=0,r*256}#de;#Pe;#ke;#Ce;#te;#fe=new WeakMap;#pe=!1;resetPassState(){this.#de=void 0,this.#Pe=void 0,this.#ke=void 0,this.#Ce=void 0,this.#te=void 0}draw(e,t,i,r){let{mesh:s,geometry:n,material:o}=t,l=this.#l.frame,c=this.geometry(n);if(!c.position)return;let u=s.isInstanced,h=s instanceof U?s.drawCount:u?s.count:1;if(h<=0||this.#k>=this.#K)return;let d=this.surfaceStreams(s,n,c),f=s.matrixWorld,m=f[0]*(f[5]*f[10]-f[6]*f[9])-f[4]*(f[1]*f[10]-f[2]*f[9])+f[8]*(f[1]*f[6]-f[2]*f[5]),y=o.wireframe&&i!=="depth"&&n.topology==="triangles",g=(i==="canvas"?0:i==="target"?1:i==="depth"?2:i==="hdr"?3:i==="hdr-msaa"?65539:i==="canvas-single"?65537:65536)|(y?4:0)|(m<0?8:0)|(u?16:0)|(u&&s.instanceColors?32:0)|(s.skeleton?64:0)|(s.receiveShadow&&this.#Ee>0?128:0)|(r.fog?256:0)|(r.environment?512:0)|(this.#a!=="none"?1024:0)|(u&&s.instanceColorSize===4?2048:0)|(o.side==="double"?4096:o.side==="back"?8192:0)|(s instanceof U?16384:0)|(s instanceof pe?32768:0),p=this.#fe.get(o),T=o.polygonOffset?.[0],S=o.polygonOffset?.[1];(!p||p.version!==o.version||p.slope!==T||p.bias!==S)&&this.#fe.set(o,p={version:o.version,slope:T,bias:S,variants:new Map});let C=o.map,M=((C?1:0)|(C?.source instanceof X?2:0)|(o.normalMap?4:0)|(o.metallicRoughnessMap?8:0)|(o.occlusionMap?16:0)|(o.emissiveMap?32:0)|(o.alphaMode==="mask"?64:o.alphaMode==="blend"?128:0)|(o.blending==="premultiplied"?256:o.blending==="additive"?32768:o.blending==="multiply"?65536:0)|(o.flatShading?512:0)|(o.vertexColors?1024:0)|(o.billboard?2048:0)|(o.screenSpace?4096:0)|(o.depthTest?8192:0)|(o.depthWrite?16384:0)|(o.fog?131072:0)|(o.toneMapped?262144:0)|(o.polygonOffset?524288:0)|(o.occlusionMap?.channel===1?1048576:0)|(o.emissiveMap?.channel===1?2097152:0)|(o.lightMap?4194304:0)|(o.lightMap?.channel===1?8388608:0)|(o.reflectionMap?16777216:0)|(o.softness>0&&this.#ye?33554432:0)|(o.splat?67108864:0)|(o.transmission>0&&this.#pe&&o.shading==="standard"?134217728:0))*131072+g,D=p.variants.get(n.id);D||p.variants.set(n.id,D=new Map);let v=D.get(M),E=jt(n,c);if(!v||v.layoutVersion!==c.inputVersion||v.topology!==n.topology||v.strip!==E){let z=this.features(t,c,i,r),N=m<0&&!z.skinning,V=this.pipeline(z,t,c,d,i,N,y);v={features:z,pipeline:V.pipeline??this.pipeline(bi(z),t,c,d,i,N,y).pipeline,topology:n.topology,strip:E,layoutVersion:c.inputVersion,streams:V.streams,upgrade:V.pipeline?void 0:V.key},D.set(M,v)}else if(v.upgrade!==void 0){let z=this.#v.get(v.upgrade);z?(v.pipeline=z,v.upgrade=void 0):this.#_.get(v.upgrade)==="refused"&&(v.upgrade=void 0)}let _=v.features;v.pipeline!==this.#de&&(e.setPipeline(v.pipeline),this.#de=v.pipeline);let P=this.material(o);P!==this.#Pe&&(e.setBindGroup(1,P),this.#Pe=P),e.setBindGroup(2,this.#we,[this.writeObject(s,c,_.skinning)]);let k=this.skin(s,c,_.skinning,l);if(k!==this.#ke&&(e.setBindGroup(3,k),this.#ke=k),u||this.#Ce!==v||this.#de!==v.pipeline){let z=v.streams;for(let N=0;N<z.length;N++){let V=z[N];e.setVertexBuffer(N,V==="position"?c.position.gpu.buffer:typeof V=="number"?d[V].gpu.buffer:V==="skin"?c.skin.gpu.buffer:this.instances(s,l).gpu.buffer)}this.#Ce=u?void 0:v,this.#te=void 0}if(y){let z=this.wireframe(n,c);e.setIndexBuffer(z.buffer,"uint32"),e.drawIndexed(z.count,h),this.#te=void 0}else c.index?(c.index.buffer!==this.#te&&(e.setIndexBuffer(c.index.buffer,c.index.format),this.#te=c.index.buffer),e.drawIndexed(t.count,h,t.start)):e.draw(t.count,h,t.start);this.#i.current&&this.#i.record(!y&&n.topology==="triangles"?Math.floor(t.count/3)*h:0),i!=="depth"&&i!=="scene-depth"&&(this.info.drawCalls++,!y&&n.topology==="triangles"&&(this.info.triangles+=t.count/3*h))}depthItem={mesh:void 0,geometry:void 0,material:void 0,start:0,count:0,depth:0};drawDepth(e,t){let i=t.geometry,r=this.depthItem,s=i.groups,n={fog:!1,environment:!1};if(i.topology==="triangles")if(r.mesh=t,r.geometry=i,Array.isArray(t.material)&&s.length>0)for(let o of s)r.material=t.materialAt(o.materialIndex),r.start=o.start,r.count=o.count,r.material.visible&&!r.material.isDisposed&&!r.material.billboard&&this.draw(e,r,"depth",n);else r.material=t.materialAt(0),r.start=0,r.count=i.drawCount,r.material.visible&&!r.material.isDisposed&&!r.material.billboard&&this.draw(e,r,"depth",n)}ensureShadowAtlas(e){if(!this.#H||e&&this.#De){let t=e?this.#q:1,{texture:i,view:r}=this.#e.prepare(()=>{let s=this.#e.texture(this.device,"shadows",{size:[t,t],format:Ie,usage:R.RENDER_ATTACHMENT|R.TEXTURE_BINDING});return{texture:s,view:s.createView()}});this.#e.destroy(this.#H),this.#H=i,this.#Te=r,this.#De=!e}return this.#Te}canvasAttachments(e){let t=e.width+"x"+e.height;if(t!==this.#he||!this.#B){this.#e.destroy(this.#B),this.#e.destroy(this.#j),this.#B=void 0,this.#j=void 0,this.#he="";let{depth:i,color:r}=this.#e.prepare(()=>{let s=b(n=>this.#e.texture(this.device,"canvas",{size:[e.width,e.height],format:n,sampleCount:this.#f,usage:R.RENDER_ATTACHMENT}),"attachment");return{depth:s(ee),color:this.#f>1?s(this.#d):void 0}});this.#B=i,this.#j=r,this.#he=t}return{color:this.#j?.createView(),depth:this.#B.createView()}}multisample(e,t){let i=ze(Z);if(i<2)return;let r=this.#r;return r&&r.color.width===e&&r.color.height===t&&r.samples===i?r:(this.releaseMultisample(),this.#r=this.#e.prepare(()=>{let s=this.#e.texture(this.device,"post",{size:[e,t],format:Z,sampleCount:i,usage:R.RENDER_ATTACHMENT}),n=this.#e.texture(this.device,"post",{size:[e,t],format:ee,sampleCount:i,usage:R.RENDER_ATTACHMENT|R.TEXTURE_BINDING});return{color:s,depth:n,colorView:s.createView(),depthView:n.createView(),samples:i}}),this.#r)}releaseMultisample(){this.#e.destroy(this.#r?.color),this.#e.destroy(this.#r?.depth),this.#r=void 0}resolveDepth(e,t,i,r,s){let n=this.device;if(!this.#y){let c=n.createBindGroupLayout({entries:[{binding:0,visibility:B.FRAGMENT,texture:{sampleType:"depth",multisampled:!0}}]}),u=n.createShaderModule({code:Ot,label:"depth resolve"});this.#y={layout:c,source:void 0,group:void 0,pipeline:n.createRenderPipeline({label:"depth resolve",layout:n.createPipelineLayout({bindGroupLayouts:[c]}),vertex:{module:u,entryPoint:"vertexMain"},fragment:{module:u,entryPoint:"fragmentMain",targets:[]},primitive:{topology:"triangle-list"},depthStencil:{format:ee,depthWriteEnabled:!0,depthCompare:"always"}})}}let o=this.#i.begin(e,{colorAttachments:[],depthStencilAttachment:{view:i,depthLoadOp:"clear",depthClearValue:1,depthStoreOp:"store"}},"depth-resolve",r,s,"depth-resolve"),l=this.#y;l.source!==t&&(l.source=t,l.group=n.createBindGroup({layout:l.layout,entries:[{binding:0,resource:t}]})),o.setPipeline(l.pipeline),o.setBindGroup(0,l.group),o.draw(3),this.#i.end(o,!0),this.resetPassState()}colorFormat(e){return e==="target"?Re:e==="hdr"||e==="hdr-msaa"?Z:this.#d}passSamples(e){return e==="canvas"?this.#f:e==="hdr-msaa"?ze(Z):1}drawSkybox(e,t,i,r,s){let n=this.device,o="skybox/"+s;if(!Ye(this.#je,r.viewProjectionMatrix))return;let l=this.#v.get(o);if(!l){this.#ue??=n.createBindGroupLayout({entries:[{binding:0,visibility:B.VERTEX|B.FRAGMENT,buffer:{}},{binding:1,visibility:B.FRAGMENT,texture:{viewDimension:"cube"}},{binding:2,visibility:B.FRAGMENT,sampler:{}}]});let d=n.createShaderModule({code:kt,label:"skybox"});l=n.createRenderPipeline({label:o,layout:n.createPipelineLayout({bindGroupLayouts:[this.#ue]}),vertex:{module:d,entryPoint:"vertexMain"},fragment:{module:d,entryPoint:"fragmentMain",targets:[{format:this.colorFormat(s)}]},primitive:{topology:"triangle-list"},depthStencil:{format:ee,depthWriteEnabled:!1,depthCompare:"less-equal"},multisample:{count:this.passSamples(s)}}),this.#v.set(o,l)}this.#Q??=this.#e.buffer(n,"internal",{size:80,usage:I.UNIFORM|I.COPY_DST});let c=new Float32Array(20);c.set(this.#je),c[16]=i,c[17]=s==="canvas"?0:1,c[18]=this.exposure,c[19]=this.#a==="aces"?2:this.#a==="reinhard"?1:0,n.queue.writeBuffer(this.#Q,0,c);let u=this.textureCube(t),h=t.id+":"+t.version;(!this.#Z||this.#Z.key!==h)&&(this.#Z={key:h,group:n.createBindGroup({layout:this.#ue,entries:[{binding:0,resource:{buffer:this.#Q}},{binding:1,resource:u.view},{binding:2,resource:u.sampler}]})}),e.setPipeline(l),e.setBindGroup(0,this.#Z.group),e.draw(3),this.#i.record(1),this.info.drawCalls++}get tiledLights(){return this.#l.tiledLights}set tiledLights(e){this.#l.tiledLights=!!e}get autoInstancing(){return this.#l.autoInstanceThreshold>1}set autoInstancing(e){this.#l.autoInstanceThreshold=e?8:0}measureFrame(e,t){if(this.#T)throw new A("WORLD3D_DISPOSED","renderer");return this.#i.capture(this.device,this.#w,e,t?.gpuTiming===!0)}pollFrameTimings(){this.#i.poll()}render(e,t,i){return this.#t?this.renderView(e,t,i):this.renderMeasuredView(e,t,i)}renderMeasuredView(e,t,i,r){let s=this.#i.current;if(!s)return this.renderView(e,t,i,r);s.view=r?"reflection":i?"offscreen":"main",s.viewIndex++;let n=performance.now();try{let o=this.renderView(e,t,i,r);return o&&r&&s.reflections.rendered++,o}finally{s.cpuMs+=performance.now()-n}}renderReflectionPass(e,t,i){return this.renderMeasuredView(e,t,i.target,i)}reuseReflection(e){let t=!this.#T&&!this.#w&&this.#D.get(e)?.version===e.version,i=this.#i.current;return t&&i&&i.reflections.reused++,t}renderView(e,t,i,r){if(this.#T)throw new A("WORLD3D_DISPOSED","renderer");if(this.#w)return!1;if(i&&me(i),!r&&this.postProcess.enabled&&!this.#t)return this.renderPost(e,t,i);let s=this.device,n=this.#l,o=this.info,l=i?i.format!=="rgba16f"?"target":this.#h&&i===this.#s?.scene?"hdr-msaa":"hdr":"canvas";if(i?.isDisposed)throw new A("WORLD3D_DISPOSED","render target");let c=this.#o;this.#o=void 0,this.#ee=i,this.#a=ge(rt(this.toneMapping,this.postProcess.enabled,r),i);let u=i!==void 0&&i===this.#s?.mask,h=!u&&this.shadowsEnabled&&(r?.shadows??!0);We(n,Ue(this)),n.build(e,t,r,h),this.#W.begin(n,!r&&(!i||i===this.#s?.scene)),this.#C++,this.#k=0,o.frame=n.frame,o.drawCalls=o.triangles=0,o.visited=n.stats.visited,o.culled=n.stats.culled,o.lightsDropped=n.stats.lightsDropped;let d=this.ensureShadowAtlas(h),f=ot(this.#M,n,this.#q,h,!0,this.#Ve,t);this.#Ee=f.length;let m=e.environment&&!e.environment.isDisposed?this.textureCube(e.environment):void 0;nt(this.#M,e,t,n,this.#Ve,{exposure:this.exposure,toneMapping:this.#a,environmentMaxMip:m?.maxMip??0}),this.#M[be.clipInfo+2]=this.viewport?this.viewport[2]:1,this.#M[be.clipInfo+3]=this.viewport?this.viewport[3]:1;{let x=i?i.width:this.#n.getCurrentTexture().width,w=i?i.height:this.#n.getCurrentTexture().height,O=this.viewport,G=O?Math.max(Math.round(O[2]*x),1):x,W=O?Math.max(Math.round(O[3]*w),1):w,q=O?Math.round(O[0]*x):0,J=O?Math.max(w-Math.round(O[1]*w)-W,0):0,te=at(this.#M,this.#V,n.tiledPointLights,t.viewProjectionMatrix,G,W,!0,q,J);te>0&&s.queue.writeBuffer(this.#g,0,this.#V),this.info.lightsTiled=te}s.queue.writeBuffer(this.#m,0,this.#M);let y=n.transparent.some(x=>x.material.softness>0),g=i?i.width:this.#n.getCurrentTexture().width,p=i?i.height:this.#n.getCurrentTexture().height;if(y&&(!this.#c||this.#c.texture.width!==g||this.#c.texture.height!==p)){let x=this.#e.prepare(()=>{let w=this.#e.texture(s,"targets",{size:[g,p],format:Ie,usage:R.RENDER_ATTACHMENT|R.TEXTURE_BINDING}),O=this.#e.buffer(s,"internal",{size:128,usage:I.UNIFORM|I.COPY_DST});return{texture:w,view:w.createView(),buffer:O,group:s.createBindGroup({layout:this.#P,entries:[{binding:0,resource:{buffer:O}}]})}});this.#e.destroy(this.#c?.texture),this.#e.destroy(this.#c?.buffer),this.#c=x,this.#Ne++}this.#ye=y;let T=y?this.#c.view:d,S=(this.#De?"fallback|":"atlas|")+(m?e.environment.id+":"+e.environment.version:"-")+(y?"|d"+this.#Ne:"");(!this.#U||this.#Ae!==S)&&(this.#U=s.createBindGroup({layout:this.#E,entries:[{binding:0,resource:{buffer:this.#m}},{binding:1,resource:d},{binding:2,resource:this.#ve},{binding:3,resource:m?.view??this.#ge},{binding:4,resource:m?.sampler??this.#G},{binding:5,resource:this.#me},{binding:6,resource:this.#be},{binding:7,resource:T},{binding:8,resource:{buffer:this.#g}}]}),this.#Ae=S);let C=n.opaque.length*(y?2:1)+n.transparent.length;for(let x of f)for(let w of x.casters)C+=Array.isArray(w.material)?Math.max(w.geometry.groups.length,1):1;if(C>this.#K){let x=this.#K;for(;x<C;)x*=2;let w=new ArrayBuffer(x*256),O=new Float32Array(w),G=new Int32Array(w),{buffer:W,group:q}=this.#e.prepare(()=>{let J=this.createObjectBuffer(x);return{buffer:J,group:this.createObjectGroup(J)}});this.#e.destroy(this.#L),this.#L=W,this.#we=q,this.#J=w,this.#Ge=O,this.#We=G,this.#K=x}let L=s.createCommandEncoder();if(f.length>0){this.resetPassState();let x=this.#i.begin(L,{colorAttachments:[],depthStencilAttachment:{view:d,depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"store"}},"shadow",this.#q,this.#q,"shadow",this.#i.current?f.map(w=>w.tile):void 0);for(let w of f){let O=this.#ce[w.slot];if(!O){let G=this.#e.buffer(s,"shadows",{size:128,usage:I.UNIFORM|I.COPY_DST});O=this.#ce[w.slot]={buffer:G,group:s.createBindGroup({layout:this.#P,entries:[{binding:0,resource:{buffer:G}}]})}}s.queue.writeBuffer(O.buffer,0,w.matrix),x.setViewport(w.x,w.y,w.tile,w.tile,0,1),x.setScissorRect(w.x,w.y,w.tile,w.tile),x.setBindGroup(0,O.group);for(let G of w.casters)this.drawDepth(x,G)}this.#i.end(x)}if(y){let x=this.#c;s.queue.writeBuffer(x.buffer,0,t.viewProjectionMatrix),s.queue.writeBuffer(x.buffer,64,t.viewMatrix),this.resetPassState();let w=this.#i.begin(L,{colorAttachments:[],depthStencilAttachment:{view:x.view,depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"store"}},"depth-prepass",g,p,"depth-prepass"),O=this.viewport;if(O){let W=Math.max(Math.round(O[2]*g),1),q=Math.max(Math.round(O[3]*p),1),J=Math.min(Math.max(Math.round(O[0]*g),0),g-1),te=Math.min(Math.max(p-Math.round(O[1]*p)-q,0),p-1);w.setViewport(J,te,Math.min(W,g-J),Math.min(q,p-te),0,1)}w.setBindGroup(0,x.group);let G={fog:!1,environment:!1};for(let W of n.opaque)Se(W)&&this.draw(w,W,"scene-depth",G);this.#i.end(w)}let M=e.background,D=i?x=>x:Xe,v=Array.isArray(M)?[D(M[0]),D(M[1]),D(M[2]),1]:[0,0,0,(i||this.#N)&&!M?0:1],E,_,P,k,z,N=b(x=>!c||!se(x.material)?!0:(c.push(x),!1),"drawn");c&&(this.#A={fog:e.fog!==void 0,environment:m!==void 0});let V=n.transparent.some(x=>x.material.transmission>0&&x.material.shading==="standard"&&!(c&&se(x.material))),j=this.autoClear?"clear":"load";if(i){let x=this.target(i),w=l==="hdr-msaa"?this.#r:void 0;if(E=w?{view:w.colorView,resolveTarget:x.colorView,clearValue:v,loadOp:j,storeOp:"store"}:{view:x.colorView,clearValue:v,loadOp:j,storeOp:"store"},_=w?w.depthView:x.depthView,z=x.color,P=i.width,k=i.height,!_)throw new A("WORLD3D_INPUT_INVALID","the WebGPU backend requires render targets with depth")}else{let x=this.#n.getCurrentTexture(),w=this.canvasAttachments(x),O=x.createView();E=w.color?{view:w.color,resolveTarget:O,clearValue:v,loadOp:j,storeOp:"store"}:{view:O,clearValue:v,loadOp:j,storeOp:"store"},_=w.depth,z=x,P=x.width,k=x.height}this.resetPassState();let H=u?"outline-mask":"color",ae=i?.depthTexture||V?"store":"discard",F=this.#i.begin(L,{colorAttachments:[E],depthStencilAttachment:{view:_,depthClearValue:1,depthLoadOp:"clear",depthStoreOp:ae}},H,P,k,H),$=this.viewport,Ve=b(()=>{if(!$)return;let x=Math.max(Math.round($[2]*P),1),w=Math.max(Math.round($[3]*k),1),O=Math.min(Math.max(Math.round($[0]*P),0),P-1),G=Math.min(Math.max(k-Math.round($[1]*k)-w,0),k-1),W=Math.min(x,P-O),q=Math.min(w,k-G);F.setViewport(O,G,W,q,0,1),F.setScissorRect(O,G,W,q)},"frame");Ve();let Ge={fog:e.fog!==void 0,environment:m!==void 0};F.setBindGroup(0,this.#U);for(let x of n.opaque)N(x)&&this.draw(F,x,l,Ge);if(M instanceof ce&&!M.isDisposed&&(this.drawSkybox(F,M,e.backgroundIntensity,t,l),this.resetPassState(),F.setBindGroup(0,this.#U)),V){this.#i.end(F);let x=this.colorFormat(l),w=this.#X.get(l);if(!w||w.texture.width!==P||w.texture.height!==k||w.texture.format!==x){this.#e.destroy(w?.texture);let O=this.#e.texture(s,"targets",{size:[P,k],format:x,usage:R.TEXTURE_BINDING|R.COPY_DST});this.#X.set(l,w={texture:O,view:O.createView(),group:void 0,key:""})}(!w.group||w.key!==S)&&(w.group=s.createBindGroup({layout:this.#E,entries:[{binding:0,resource:{buffer:this.#m}},{binding:1,resource:d},{binding:2,resource:this.#ve},{binding:3,resource:m?.view??this.#ge},{binding:4,resource:m?.sampler??this.#G},{binding:5,resource:w.view},{binding:6,resource:this.#be},{binding:7,resource:T},{binding:8,resource:{buffer:this.#g}}]}),w.key=S),L.copyTextureToTexture({texture:z},{texture:w.texture},[P,k]),F=this.#i.begin(L,{colorAttachments:[{...E,loadOp:"load"}],depthStencilAttachment:{view:_,depthLoadOp:"load",depthStoreOp:i?.depthTexture?"store":"discard"}},"color",P,k,"transmission"),Ve(),this.resetPassState(),F.setBindGroup(0,w.group),this.#pe=!0}for(let x of n.transparent)N(x)&&this.draw(F,x,l,Ge);return this.#pe=!1,this.#i.end(F),this.#k>0&&s.queue.writeBuffer(this.#L,0,this.#J,0,this.#k*256),s.queue.submit([L.finish()]),this.#i.submitted(L),this.#ee=void 0,this.prune(n.frame),o.programs=this.#v.size,o.geometries=this.#S.size,o.textures=this.#b.size,o.shadowMaps=f.length,!0}renderPost(e,t,i){if(i?.isDisposed)throw new A("WORLD3D_DISPOSED","render target");let r=i?void 0:this.#n.getCurrentTexture(),s=i?i.width:r.width,n=i?i.height:r.height,o=this.#s??=this.#e.prepare(()=>new de(this.device,this.#e,this.#i));o.scene.setSize(Math.max(s,1),Math.max(n,1));let l=this.postProcess.msaa?this.multisample(o.scene.width,o.scene.height):void 0;l||this.releaseMultisample(),this.info.postSamples=l?.samples??1;let c;if(ct(this.postProcess)){o.mask.setSize(Math.max(s,1),Math.max(n,1));let y={layerMask:t.layerMask,override:e.overrideMaterial,background:e.background};t.layerMask=this.postProcess.outlineLayers,e.overrideMaterial=o.maskMaterial,e.background=[0,0,0],this.#t=!0;let g={...this.info};try{this.render(e,t,o.mask)&&(c=this.target(o.mask).colorView)}finally{this.#t=!1,t.layerMask=y.layerMask,e.overrideMaterial=y.override,e.background=y.background,Object.assign(this.info,g)}}let u=this.#u;u.length=0,this.#o=u,this.#t=!0,this.#h=l!==void 0;try{if(!this.render(e,t,o.scene))return u.length=0,!1}finally{this.#o=void 0,this.#t=!1,this.#h=!1}let h=this.device.createCommandEncoder();l&&this.resolveDepth(h,l.depthView,this.target(o.scene).depthView,s,n);let d=i?this.target(i).colorView:r.createView(),f=i?i.format==="rgba16f"?Z:Re:this.#d,m=this.target(o.scene);this.info.drawCalls+=o.run(h,m.colorView,m.depthView,c,lt(t),s,n,d,f,i!==void 0,dt(this.postProcess,l?.samples??1,this.#$),i?.format==="rgba16f"?"none":this.toneMapping);try{u.length>0&&this.drawAfterPost(h,u,d,m.depthView,i)}finally{u.length=0}return this.device.queue.submit([h.finish()]),this.#i.submitted(h),!0}drawAfterPost(e,t,i,r,s){let n=s?s.format==="rgba16f"?"hdr":"target":"canvas-single";this.#ee=s,this.#C++,this.#k=0,this.resetPassState();let o=this.#i.begin(e,{colorAttachments:[{view:i,loadOp:"load",storeOp:"store"}],depthStencilAttachment:{view:r,depthLoadOp:"load",depthStoreOp:"discard"}},"color",s?.width??this.canvas.width,s?.height??this.canvas.height,"after-post"),l=this.viewport;if(l){let c=s?s.width:this.#n.getCurrentTexture().width,u=s?s.height:this.#n.getCurrentTexture().height,h=Math.max(Math.round(l[2]*c),1),d=Math.max(Math.round(l[3]*u),1),f=Math.min(Math.max(Math.round(l[0]*c),0),c-1),m=Math.min(Math.max(u-Math.round(l[1]*u)-d,0),u-1),y=Math.min(h,c-f),g=Math.min(d,u-m);o.setViewport(f,m,y,g,0,1),o.setScissorRect(f,m,y,g)}o.setBindGroup(0,this.#U);try{for(let c of t)this.draw(o,c,n,this.#A)}finally{this.#i.end(o),this.#ee=void 0}this.#k>0&&this.device.queue.writeBuffer(this.#L,0,this.#J,0,this.#k*256)}prune(e){if(e%Fe===0){for(let[t,i]of this.#R)e-i.lastFrame<Fe||(this.#e.destroy(i.gpu?.buffer),this.#R.delete(t));for(let[t,i]of this.#z)e-i.lastFrame<Fe||(this.#e.destroy(i.buffer),this.#z.delete(t))}}async readRenderTargetPixels(e){if(e.format==="rgba16f")throw new A("WORLD3D_INPUT_INVALID","half-float targets cannot be read back as bytes");if(this.#T)throw new A("WORLD3D_DISPOSED","renderer");if(this.#w)throw new A("WORLD3D_CONTEXT_LOST","readback");let t=this.device,i=this.target(e),r=e.width,s=e.height,n=Math.ceil(r*4/256)*256,o=this.#e.buffer(t,"readback",{size:n*s,usage:I.COPY_DST|I.MAP_READ});try{let l=t.createCommandEncoder();l.copyTextureToBuffer({texture:i.color},{buffer:o,bytesPerRow:n,rowsPerImage:s},[r,s]),t.queue.submit([l.finish()]),await o.mapAsync(pi);let c=new Uint8Array(o.getMappedRange()),u=new Uint8Array(r*s*4);for(let h=0;h<s;h++)u.set(c.subarray(h*n,h*n+r*4),h*r*4);return o.unmap(),u}catch(l){throw new A("WORLD3D_RESOURCE_FAILED","render target readback",l)}finally{this.#e.destroy(o)}}dispose(){if(!this.#T){this.#T=!0,this.cancelCompilation(),this.#fe=new WeakMap,this.resetPassState(),this.#Ie(),this.#i.reset(!1),this.#W.clear(!1),this.#l.clear(),this.#s?.dispose(),this.#s=void 0,this.releaseMultisample(),this.#y=void 0;for(let e of[...this.#S.keys()])this.#S.get(e).unsubscribe(),this.releaseGeometry(e);for(let e of this.#b.values())e.unsubscribe(),this.#e.destroy(e.texture);for(let e of this.#D.values())e.unsubscribe(),this.#e.destroy(e.color),this.#e.destroy(e.depth);for(let e of this.#I.values())e.unsubscribe(),this.#e.destroy(e.buffer);for(let e of this.#R.values())this.#e.destroy(e.gpu?.buffer);for(let e of this.#z.values())this.#e.destroy(e.buffer);for(let e of this.#F.values())this.#e.destroy(e);this.#F.clear();for(let e of this.#ce)this.#e.destroy(e?.buffer);this.#b.clear(),this.#D.clear(),this.#I.clear(),this.#R.clear(),this.#z.clear(),this.#v.clear(),this.#le.clear(),this.#e.destroy(this.#m),this.#e.destroy(this.#g),this.#e.destroy(this.#L),this.#e.destroy(this.#Q),this.#e.destroy(this.#oe),this.#e.destroy(this.#ae),this.#e.destroy(this.#_e),this.#e.destroy(this.#Re),this.#e.destroy(this.#ne?.texture),this.#ne=void 0;for(let e of this.#X.values())this.#e.destroy(e.texture);this.#X.clear(),this.#e.destroy(this.#H),this.#e.destroy(this.#B),this.#e.destroy(this.#j),this.#e.destroy(this.#c?.texture),this.#e.destroy(this.#c?.buffer),this.#c=void 0;try{this.#n.unconfigure()}catch{}this.#O&&this.device.destroy()}}};async function rs(a){let e=a?.canvas;if(!e||typeof e.getContext!="function")throw new A("WORLD3D_INPUT_INVALID","canvas");if(a.device)return new fe(a,a.device,!1);let t=await qt(a.powerPreference);try{return new fe(a,t,!0)}catch(i){throw t.destroy(),i}}b(rs,"createWebGPURenderer3D");export{fe as WebGPURenderer3D,rs as createWebGPURenderer3D};
