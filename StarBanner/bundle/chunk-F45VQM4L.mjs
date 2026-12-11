// Generated from StarBanner and vendored Egret sources. See vendor/LICENSE, vendor/NOTICE and third-party licences.
import{$ as ae,Aa as it,Ba as be,C as Ge,Ca as st,Da as rt,Ea as we,Ma as nt,Na as ot,Oa as at,Pa as lt,Qa as ct,R as We,Ra as ut,S as Ue,W as j,X as fe,_ as je,a as E,aa as le,ca as $e,da as H,ga as qe,m as Be,ma as Ye,n as Ne,na as He,oa as pe,pa as Xe,qa as se,ra as me,sa as ge,ta as Ke,ua as Je,v as Ve,va as ve,wa as Qe,xa as Ze,ya as et,za as tt}from"./chunk-45XEEWDJ.mjs";import{a as w}from"./chunk-2PKRZAXY.mjs";function xe(a){return a.geometry.topology==="triangles"&&a.material.depthWrite&&!a.material.billboard&&!a.material.screenSpace}w(xe,"writesSceneDepth3D");function ye(a){return a.isTransparent||a.transmission>0}w(ye,"transparent");function*ht(a,e,t,i,o,s){let r=[],n=new Map,l=!1,c=!1,h=!1,u=a.overrideMaterial?.isDisposed?void 0:a.overrideMaterial;function d(g,p,T,M,P,_){if(!p.visible||p.isDisposed||_<=0)return;let D=g.geometry,S={mesh:g,geometry:D,material:p,start:P,count:_,depth:0};!M&&ye(p)&&p.softness>0&&(h=!0);let A=s>1&&!g.isInstanced&&!T&&!g.skeleton&&!D.morphTargets.length&&!p.billboard&&!p.screenSpace&&!p.wireframe&&(M?!Array.isArray(g.material):!ye(p))?[D.id,p.id,M,M?!1:g.receiveShadow].join("/"):"";A&&n.set(A,(n.get(A)??0)+1),r.push({item:S,mirrored:T,shadow:M,group:A})}w(d,"add");function*f(g,p,T=!1){if(yield void 0,!g.visible&&!T)return;let M=g.scale,P=M[0]*M[1]*M[2]<0,_=p!==P;if(g.kind==="light"){let D=g;D.castShadow&&D.intensity>0&&["directional","spot","point"].includes(D.lightType)&&(l=!0)}else if(g.kind==="mesh"){let D=g,S=D.geometry;if(!S.isDisposed&&S.drawCount&&S.getAttribute("position")){let v=o&&D.castShadow;c||=v;let A=w((k,R,I)=>{let z=D.materialAt(k);z.visible&&(D.layers&e.layerMask&&d(D,u??z,_,!1,R,I),v&&S.topology==="triangles"&&!z.billboard&&d(D,z,_,!0,R,I))},"range");if(Array.isArray(D.material)&&S.groups.length)for(let k of S.groups)A(k.materialIndex,k.start,k.count),yield void 0;else A(0,0,S.drawCount)}}for(let D of g.children)yield*f(D,_,g instanceof qe&&g.levels.some(S=>S.object===D))}w(f,"visit");let m=!1;for(let g=a.parent;g;g=g.parent){let p=g.scale;p[0]*p[1]*p[2]<0&&(m=!m)}yield*f(a,m);let b=l&&c;for(let{item:g,mirrored:p,shadow:T,group:M}of r){if(T&&!b){yield void 0;continue}let P=g.material,_=i!==void 0&&se(P),D=T?"depth":_?i:t,S=!T&&!_&&P.transmission>0&&P.shading==="standard",v=!T&&b&&g.mesh.receiveShadow,A=!T&&h&&!ye(P),k=M&&(n.get(M)??0)>=s?2:1;for(let R=0;R<k;R++){let I={item:g,mirrored:p,kind:D,shadows:b,soft:h,grab:S,batch:R===1};yield I,v&&(yield{...I,shadows:!1}),A&&(P.softness>0&&(yield{...I,soft:!1},v&&(yield{...I,soft:!1,shadows:!1})),xe(g)&&(yield{...I,kind:"scene-depth"}))}}}w(ht,"preparationDraws3D");var Me=["internal","geometry","instances","animation","materials","textures","targets","canvas","shadows","post","readback"];function It({size:a,format:e,mipLevelCount:t=1,sampleCount:i=1}){let[o=1,s=1,r=1]=a,n=e.startsWith("bc")||e.startsWith("etc2-")||e.startsWith("astc-"),l=n?4:1,c=n?e.startsWith("bc1-")||e.startsWith("etc2-rgb8unorm")?8:16:e==="rgba16float"?8:4,h=0;for(let u=0;u<t;u++)h+=Math.ceil(o/l)*Math.ceil(s/l),o=Math.max(1,Math.floor(o/2)),s=Math.max(1,Math.floor(s/2));return h*c*r*i}w(It,"textureBytes");var ce=class{static{w(this,"WebGPUMemoryTracker3D")}#s;#t={};#r=new WeakMap;#c;#o=0;#h=0;constructor(e){if(e!==void 0&&(!Number.isSafeInteger(e)||e<0))throw new E("WORLD3D_INPUT_INVALID","memoryBudgetBytes");this.#s=e;for(let t of Me)this.#t[t]={bytes:0,count:0}}prepare(e){let t=this.#c,i=[];this.#c=i;try{return e()}catch(o){for(let s of i)try{this.destroy(s)}catch{}throw o}finally{this.#c=t}}buffer(e,t,i){let o=e.createBuffer(i);return this.charge(o,t,i.size),o}texture(e,t,i){let o=e.createTexture(i);return this.charge(o,t,It(i)),o}charge(e,t,i){if(this.#r.has(e))return;this.#c?.push(e);let o=this.#t[t];this.#r.set(e,{usage:o,bytes:i}),o.bytes+=i,o.count++,this.#o+=i,this.#h=Math.max(this.#h,this.#o)}destroy(e){if(!e)return;e.destroy();let t=this.#r.get(e);t&&(this.#r.delete(e),t.usage.bytes-=t.bytes,t.usage.count--,this.#o-=t.bytes)}forgetDevice(){this.#r=new WeakMap,this.#o=0;for(let e of Me)this.#t[e]={bytes:0,count:0}}snapshot(){let e={};for(let i of Me)e[i]=Object.freeze({...this.#t[i]});let t=this.#s===void 0?0:Math.max(0,this.#o-this.#s);return Object.freeze({budgetBytes:this.#s,usedBytes:this.#o,peakBytes:this.#h,overBudget:t>0,excessBytes:t,byCategory:Object.freeze(e)})}};var Ft=4,Se=32,dt=Se*16,Bt=512,Nt=4,Vt=8,mt=1,X=w(a=>Object.freeze({status:a}),"missing");function ft(a,e){return!a||!e?X("unavailable"):e<a?X("inverted"):e===a?X("equal"):Object.freeze({status:"ready",milliseconds:Number(e-a)/1e6})}w(ft,"interval");function re(a,e){a.span.time=X(e);for(let{cell:t}of a.samples)t.time=a.span.time}w(re,"fail");function Gt(a,e){let t=0n,i=0n,o;for(let{index:s,cell:r}of a.samples){let n=e[s]??0n,l=e[s+1]??0n;r.time=ft(n,l),!n||!l?o="unavailable":(n<i||l<n)&&(o??="inverted"),t||(t=n),i=l}a.span.time.status==="pending"&&(a.span.time=o?X(o):ft(t,i))}w(Gt,"publish");async function Wt(a,e){try{if(await a.read.mapAsync(mt),a.batch!==e)return;try{e.words=new BigUint64Array(a.read.getMappedRange()).slice(),e.words.length<e.samples.length*2&&(e.words=null)}finally{a.read.unmap()}}catch{e.words=null}}w(Wt,"readSlot");function pt(a,e){delete a.batch,a.queries.destroy(),e.destroy(a.resolve),e.destroy(a.read)}w(pt,"release");function Ut(a,e,t,i){let o=0,s=0;for(let r of a)o+=r.drawCalls,s+=r.triangles;return Object.freeze({drawCalls:o,triangles:s,cpuSubmissionMs:t,reflections:Object.freeze(i),passes:Object.freeze(a),get gpuTime(){return e.time},get gpuCoverage(){let r=0,n=0,l=0;for(let{gpuTime:c}of a)c.status!=="disabled"&&(r++,c.status==="ready"&&n++,c.status==="pending"&&l++);return Object.freeze({total:r,ready:n,pending:l,validRatio:r?n/r:null})}})}w(Ut,"summary");var De=class{static{w(this,"Capture")}slot;span;passes=[];samples=[];encoded=new Map;active=[];reflections={rendered:0,reused:0};view="main";viewIndex=-1;cpuMs=0;count=0;constructor(e,t){this.slot=e,this.span={time:X(t)}}},ue=class{static{w(this,"WebGPUFrameRecorder3D")}memory;#s=[];#t;constructor(e){this.memory=e}get current(){return this.#t}acquire(e){let t=this.#s.find(s=>!s.batch);if(t||this.#s.length>=Ft)return t;let i=e.createQuerySet({type:"timestamp",count:Se*2}),o;try{o=this.memory.buffer(e,"readback",{size:dt,usage:Bt|Nt});let s=this.memory.buffer(e,"readback",{size:dt,usage:Vt|mt}),r={queries:i,resolve:o,read:s};return this.#s.push(r),r}catch(s){throw i.destroy(),this.memory.destroy(o),s}}capture(e,t,i,o){if(this.#t)throw new E("WORLD3D_INPUT_INVALID","nested frame measurement");this.poll();let s,r=o?t?"context-lost":"unsupported":"disabled";if(o&&!t&&e.features?.has("timestamp-query"))try{s=this.acquire(e),r=s?"pending":"busy"}catch{r="unavailable"}let n=new De(s,r);this.#t=n;try{let l=i();if(l&&typeof l.then=="function")throw Promise.resolve(l).catch(()=>{}),new E("WORLD3D_INPUT_INVALID","frame measurement must be synchronous");return s&&this.#s.includes(s)&&(n.encoded.size||n.active.length?(re(n,"unavailable"),this.discard(s)):n.samples.length?this.resolve(e,s,n):n.span.time=X("unavailable")),Ut(n.passes,n.span,n.cpuMs,n.reflections)}catch(l){throw s&&this.#s.includes(s)&&this.discard(s),l}finally{this.#t=void 0}}discard(e){this.#s.splice(this.#s.indexOf(e),1),pt(e,this.memory)}resolve(e,t,i){let o={span:i.span,samples:i.samples};t.batch=o;try{let s=e.createCommandEncoder(),r=o.samples.length*2;s.resolveQuerySet(t.queries,0,r,t.resolve,0),s.copyBufferToBuffer(t.resolve,0,t.read,0,r*8),e.queue.submit([s.finish()]),Wt(t,o)}catch{re(o,"unavailable"),this.discard(t)}}poll(){for(let e=this.#s.length-1;e>=0;e--){let t=this.#s[e];if(!t)continue;let i=t.batch;!i||i.words===void 0||(i.words===null?(re(i,"unavailable"),this.discard(t)):(Gt(i,i.words),delete t.batch))}}reset(e){let t=e?"context-lost":"unavailable";this.#t&&re(this.#t,t);for(let i of this.#s)i.batch&&re(i.batch,t),pt(i,this.memory);this.#s.length=0}begin(e,t,i,o,s,r,n){let l=this.#t;if(!l)return e.beginRenderPass(t);let c={time:l.span.time},h={view:l.view,viewIndex:l.viewIndex,kind:i,stage:r,width:o,height:s,...n?{shadowMapSizes:Object.freeze(n)}:{},drawCalls:0,triangles:0,cpuSubmissionMs:0,get gpuTime(){return c.time}},u=l.count++*2;l.slot&&c.time.status==="pending"&&(u<Se*2?t.timestampWrites={querySet:l.slot.queries,beginningOfPassWriteIndex:u,endOfPassWriteIndex:u+1}:(l.span.time=X("overflow"),c.time=l.span.time));let d=l.encoded.get(e);return d||(d=[],l.encoded.set(e,d)),d.push({pass:h,index:u,cell:c}),l.active.push({pass:h,start:performance.now()}),e.beginRenderPass(t)}record(e){let t=this.#t?.active.at(-1)?.pass;t&&(t.drawCalls++,t.triangles+=e)}end(e,t=!1){e.end();let i=this.#t?.active.pop();i&&(t&&(i.pass.drawCalls=i.pass.triangles=1),i.pass.cpuSubmissionMs=performance.now()-i.start,Object.freeze(i.pass))}submitted(e){let t=this.#t;if(!t)return;let i=t.encoded.get(e);if(i){for(let o of i)t.passes.push(o.pass),o.cell.time.status==="pending"&&t.samples.push(o);t.encoded.delete(e)}}};var jt=64,$t=8,qt=2,gt=16,Te=4,Q=2,ne="rgba16float",oe="rgba8unorm",Yt={down:ot,up:at,fxaa:ut,ssao:nt,dof:lt},he=class{static{w(this,"PostChainWebGPU3D")}metrics;scene=new H(1,1,{format:"rgba16f",depthTexture:!0,name:"world3d.post.scene"});mask=new H(1,1,{name:"world3d.post.mask"});maskMaterial=(()=>{let e=new Ge("unlit",{side:"double"});return e.fog=!1,e.toneMapped=!1,e})();#s;#t;#r;#c;#o;#h;#A;#j=new Map;#w=new Map;#a=[];#e=[];#y;#n;#d;#f=0;#N=new Float32Array(tt);#p;#O;#i;#u;#x={inverseProjection:new Float32Array(16)};#V;#m;#g;#E=1;#P=1;constructor(e,t,i){this.metrics=i,this.#t=t,this.#s=e,this.#r=e.createBindGroupLayout({entries:[{binding:0,visibility:Q,buffer:{}},{binding:1,visibility:Q,texture:{}},{binding:2,visibility:Q,sampler:{}},{binding:3,visibility:Q,texture:{}},{binding:4,visibility:Q,texture:{sampleType:"depth"}},{binding:5,visibility:Q,texture:{}},{binding:6,visibility:Q,texture:{}}]}),this.#c=e.createPipelineLayout({bindGroupLayouts:[this.#r]}),this.#o=e.createSampler({magFilter:"linear",minFilter:"linear",addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge"}),this.#h=this.#t.texture(e,"post",{size:[1,1],format:oe,usage:Te|qt}),e.queue.writeTexture({texture:this.#h},new Uint8Array(4),{},[1,1]),this.#A=this.#h.createView(),this.#i=this.#t.texture(e,"post",{size:[1,1],format:"depth24plus",usage:Te|gt}),this.#u=this.#i.createView()}surface(e,t,i,o){if(e&&e.width===t&&e.height===i)return e;let s=this.#t.prepare(()=>{let r=this.#t.texture(this.#s,"post",{size:[t,i],format:o,usage:gt|Te});return{texture:r,view:r.createView(),width:t,height:i}});return this.#t.destroy(e?.texture),s}pipeline(e,t,i){let o=e==="composite"?this.#g:void 0,s=o?"composite|"+o.key:e,r=s+"/"+t+(i?"/add":""),n=this.#w.get(r);if(n)return n;let l=this.#j.get(s);l||this.#j.set(s,l=this.#s.createShaderModule({code:e==="composite"?ct(o?.wgsl):Yt[e],label:"post/"+s}));let c={color:{srcFactor:"one",dstFactor:"one"},alpha:{srcFactor:"one",dstFactor:"one"}};return n=this.#s.createRenderPipeline({label:"post/"+r,layout:this.#c,vertex:{module:l,entryPoint:"vertexMain"},fragment:{module:l,entryPoint:"fragmentMain",targets:[{format:t,...i?{blend:c}:{}}]},primitive:{topology:"triangle-list"}}),this.#w.set(r,n),n}pass(e,t,i,o,s,r,n,l,c,h=this.#E,u=this.#P){let d=this.#s,f=this.#e[this.#f];f||(f=this.#e[this.#f]={buffer:this.#t.buffer(d,"post",{size:this.#N.byteLength,usage:jt|$t}),group:void 0,source:void 0,bloom:void 0,depth:void 0,ao:void 0,mask:void 0}),this.#f++;let m=this.#N,b=this.#V??this.#u,g=this.#m??this.#A,p=this.#p??this.#A;it(m,n,l,this.#x,this.#m!==void 0,this.#E,this.#P,this.#g,this.#O),d.queue.writeBuffer(f.buffer,0,m);let T=g===s?this.#A:g;(!f.group||f.source!==i||f.bloom!==o||f.depth!==b||f.ao!==T||f.mask!==p)&&(f.group=d.createBindGroup({layout:this.#r,entries:[{binding:0,resource:{buffer:f.buffer}},{binding:1,resource:i},{binding:2,resource:this.#o},{binding:3,resource:o},{binding:4,resource:b},{binding:5,resource:T},{binding:6,resource:p}]}),f.source=i,f.bloom=o,f.depth=b,f.ao=T,f.mask=p);let M=this.metrics.begin(e,{colorAttachments:[{view:s,loadOp:r?"load":"clear",storeOp:"store",clearValue:[0,0,0,0]}]},"postprocess",h,u,c);M.setPipeline(t),M.setBindGroup(0,f.group),M.draw(3),this.metrics.end(M,!0)}run(e,t,i,o,s,r,n,l,c,h,u,d){this.#f=0,this.#x=s,this.#V=i,this.#m=void 0,this.#g=void 0,this.#E=r,this.#P=n,this.#p=o,this.#O=o?u:void 0;let f=this.#A;if(u.ssao&&i&&u.ssaoIntensity>0){let p=this.#n=this.surface(this.#n,r,n,oe);this.pass(e,this.pipeline("ssao",oe,!1),t,f,p.view,!1,[Math.max(u.ssaoRadius,.001),u.ssaoIntensity,u.ssaoBias,0],[0,0,0,0],"ssao"),this.#m=p.view}if(u.dof&&i&&u.dofRadius>0){let p=this.#d=this.surface(this.#d,r,n,ne);this.pass(e,this.pipeline("dof",ne,!1),t,f,p.view,!1,[u.dofFocus,Math.max(u.dofRange,.001),u.dofRadius,0],[0,0,0,0],"dof"),t=p.view}let m=rt(u,r,n);if(m>0){let p=this.pipeline("down",ne,!1),T=this.pipeline("up",ne,!0),M=r,P=n,_=t;for(let D=0;D<m;D++){let S=M,v=P;M=Math.max(M>>1,1),P=Math.max(P>>1,1);let A=this.#a[D]=this.surface(this.#a[D],M,P,ne);this.pass(e,p,_,f,A.view,!1,[1/S,1/v,u.bloomThreshold,Math.min(Math.max(u.bloomKnee,0),1)],[D===0?1:0,0,0,0],"bloom-down",M,P),_=A.view}for(let D=m-1;D>0;D--){let S=this.#a[D],v=this.#a[D-1];this.pass(e,T,S.view,f,v.view,!0,[1/S.width,1/S.height,0,0],[0,0,0,0],"bloom-up",v.width,v.height)}}this.#g=i&&u.custom?.wgsl!==void 0?u.custom:void 0;let b=m>0?this.#a[0].view:f,g=new Float32Array(8);if(u.fxaa){let p=this.#y=this.surface(this.#y,r,n,oe);we(g,u,m,d,!0),this.pass(e,this.pipeline("composite",oe,!1),t,b,p.view,!1,[...g.subarray(0,4)],[...g.subarray(4,8)],"composite"),this.pass(e,this.pipeline("fxaa",c,!1),p.view,f,l,!1,[1/r,1/n,h?1:0,0],[0,0,0,0],"fxaa")}else we(g,u,m,d,!h),this.pass(e,this.pipeline("composite",c,!1),t,b,l,!1,[...g.subarray(0,4)],[...g.subarray(4,8)],"composite");return this.#f}dispose(){for(let e of this.#a)this.#t.destroy(e.texture);this.#t.destroy(this.#y?.texture),this.#t.destroy(this.#n?.texture),this.#t.destroy(this.#d?.texture),this.#t.destroy(this.#i);for(let e of this.#e)this.#t.destroy(e.buffer);this.#t.destroy(this.#h),this.#a.length=0,this.#e.length=0,this.#y=void 0,this.#n=void 0,this.#d=void 0,this.#w.clear(),this.#j.clear(),this.scene.dispose(),this.mask.dispose(),this.maskMaterial.dispose()}};var Ht=`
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
`,Xt=`
struct Frame {
    viewProjection: mat4x4f,
    view: mat4x4f,
}
@group(0) @binding(0) var<uniform> frame: Frame;
`,Kt=`
const PI = 3.141592653589793;
var<private> sceneDistance: f32 = 1.0e9;
var<private> surfaceDistance: f32 = 0.0;
var<private> surfacePixel: vec2f = vec2f(0.0);
`,Jt=`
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
`;function Qt(a){let e=["@location(0) position: vec3f","@builtin(vertex_index) vertexIndex: u32"];return a.normal&&e.push("@location(1) normal: vec3f"),a.uv&&e.push("@location(2) uv: vec2f"),a.tangent&&e.push("@location(3) tangent: vec4f"),a.vertexColor&&e.push("@location(4) color: vec4f"),a.uv1&&e.push("@location(7) uv1: vec2f"),(a.skinning||a.skinInstancing)&&e.push("@location(5) joints: vec4u","@location(6) weights: vec4f"),a.skinInstancing&&e.push("@location(13) instanceAnimation: vec4f","@location(14) instanceAnimation2: vec4f","@location(15) instanceLook: vec4f"),a.instancing&&e.push("@location(8) instance0: vec4f","@location(9) instance1: vec4f","@location(10) instance2: vec4f","@location(11) instance3: vec4f"),a.instanceColor&&e.push("@location(12) instanceColor: vec4f"),`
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
`}w(Qt,"vertexSource");function Zt(a){let e=a.shading!=="unlit"&&a.shading!=="matcap";if(a.depthOnly)return`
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
`}w(Zt,"fragmentSource");function vt(a){return(a.depthOnly?Xt+(a.customWgsl!==void 0?Kt:""):Ht)+Jt+(a.customVertexWgsl??"")+`
`+Qt(a)+(a.customWgsl??"")+`
`+(a.customNormalWgsl??"")+`
`+Zt(a)}w(vt,"buildMaterialWgsl3D");function bt(a){let e=a.shading;for(let t of Object.keys(a).sort())t!=="shading"&&a[t]===!0&&(e+=" "+t);return a.customKey!==void 0&&(e+=" custom:"+a.customKey),e}w(bt,"shaderFeatureKey3D");var wt=`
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
`,yt=`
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
`,xt=`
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
`;var St=[["normal",1,3],["uv",2,2],["tangent",3,4],["color",4,4],["uv1",7,2]],Ae={2:"float32x2",3:"float32x3",4:"float32x4"};function Dt(a,e){return{slots:a,words:e,key:a.map(t=>t.name+t.components+"@"+t.offset).join(",")+"/"+e}}w(Dt,"streamLayout");function Ee(a){let e=0;for(let[t,i]of St)a.getAttribute(t)?.dynamic&&(e|=1<<i);return e}w(Ee,"surfaceHints3D");function Pe(a,e,t){let i=St.filter(([r])=>a.getAttribute(r)),o=[],s=w(r=>{let n=[],l=0;for(let[c,h,u]of r){let d=c==="color"&&a.getAttribute(c).itemSize===3?3:u;n.push({name:c,location:h,offset:l,components:d,integer:!1}),l+=d}o.push(Dt(n,l))},"group");for(;i.length>1&&o.length+1<e;){let r=i.findIndex(([,n])=>(t&1<<n)!==0);if(r<0&&(r=i.findIndex(([n])=>n==="color")),r<0&&(r=i.findIndex(([n])=>n==="normal")),r<0)break;s(i.splice(r,1))}return i.length&&s(i),o}w(Pe,"surfaceLayouts3D");var ei=Dt([{name:"joints",location:5,offset:0,components:4,integer:!0},{name:"weights",location:6,offset:4,components:4,integer:!1}],8);function ke(a){return a.getAttribute("joints")&&a.getAttribute("weights")?ei:void 0}w(ke,"skinLayout3D");var Tt=new Map;for(let a of[0,3,4])for(let e of[!1,!0]){let t=a+(e?"a":""),i=a===0?void 0:{offset:16,components:a};Tt.set(t,{words:16+(i?4:0)+(e?12:0),color:i,animation:e?16+(i?4:0):void 0,key:t})}function Ce(a,e){return Tt.get(a+(e?"a":""))}w(Ce,"instanceLayout3D");function At(a,e,t,i){let o=["position"],s=[{arrayStride:12,attributes:[{shaderLocation:0,offset:0,format:"float32x3"}]}],r=["position (position)"],n=1,l={normal:a.normal,uv:a.uv,tangent:a.tangent,color:a.vertexColor,uv1:a.uv1};for(let h=0;h<e.length;h++){let u=e[h],d=u.slots.filter(f=>l[f.name]===!0);d.length&&(o.push(h),s.push({arrayStride:u.words*4,attributes:d.map(f=>({shaderLocation:f.location,offset:f.offset*4,format:Ae[f.components]}))}),n+=d.length,r.push("surface ("+d.map(f=>f.name).join(", ")+")"))}if(t&&(a.skinning||a.skinInstancing===!0)&&(o.push("skin"),s.push({arrayStride:t.words*4,attributes:t.slots.map(h=>({shaderLocation:h.location,offset:h.offset*4,format:h.integer?"uint32x4":Ae[h.components]}))}),n+=t.slots.length,r.push("skin ("+t.slots.map(h=>h.name).join(", ")+")")),i&&a.instancing){let h=[0,1,2,3].map(d=>({shaderLocation:8+d,offset:d*16,format:"float32x4"})),u=["matrix"];if(a.instanceColor&&i.color&&(h.push({shaderLocation:12,offset:i.color.offset*4,format:Ae[i.color.components]}),u.push("color")),a.skinInstancing===!0&&i.animation!==void 0){for(let d=0;d<3;d++)h.push({shaderLocation:13+d,offset:(i.animation+d*4)*4,format:"float32x4"});u.push("animation")}o.push("instance"),s.push({arrayStride:i.words*4,stepMode:"instance",attributes:h}),n+=h.length,r.push("instance ("+u.join(", ")+")")}let c=s.map(h=>h.arrayStride+(h.stepMode==="instance"?"i":"")+":"+[...h.attributes].map(u=>u.shaderLocation+"@"+u.offset+u.format).join(",")).join("|");return{streams:o,buffers:s,attributes:n,description:r.join(", "),key:c}}w(At,"vertexInputs3D");function Et(a,e,t,i,o,s){let r=t,n=0;if(o===2)for(let l=0;l<s;l++,r+=e,n+=2)a[r]=i[n],a[r+1]=i[n+1];else if(o===3)for(let l=0;l<s;l++,r+=e,n+=3)a[r]=i[n],a[r+1]=i[n+1],a[r+2]=i[n+2];else if(o===4)for(let l=0;l<s;l++,r+=e,n+=4)a[r]=i[n],a[r+1]=i[n+1],a[r+2]=i[n+2],a[r+3]=i[n+3];else for(let l=0;l<s;l++,r+=e,n+=o)for(let c=0;c<o;c++)a[r+c]=i[n+c]}w(Et,"copyWords");var ti=w(a=>a instanceof Uint32Array?a:new Uint32Array(a.buffer,a.byteOffset,a.length),"wordsOf");function Pt(a,e,t,i,o,s){let r=o.data,n=o.itemSize,l=i.components,c=i.integer?e:a,h=Math.min(s,Math.floor(r.length/n)),u=Math.min(n,l);if(u===n&&(i.integer?r instanceof Uint32Array:r instanceof Float32Array))Et(e,t,i.offset,ti(r),n,h);else{let d=i.integer||!o.normalized||r instanceof Float32Array?0:r instanceof Int8Array?127:r instanceof Int16Array?32767:r instanceof Uint8Array?255:r instanceof Uint16Array?65535:4294967295,f=r instanceof Int8Array||r instanceof Int16Array;for(let m=0,b=i.offset,g=0;m<h;m++,b+=t,g+=n)for(let p=0;p<u;p++)c[b+p]=d===0?r[g+p]:f?Math.max(r[g+p]/d,-1):r[g+p]/d}if(u<l)for(let d=0,f=i.offset;d<h;d++,f+=t)for(let m=u;m<l;m++)c[f+m]=m===3?1:0;for(let d=h,f=i.offset+h*t;d<s;d++,f+=t)for(let m=0;m<l;m++)c[f+m]=m===3?1:0}w(Pt,"packStreamSlot3D");function Oe(a,e,t,i,o,s,r){r<=s||Et(a,e,s*e+t,new Uint32Array(i.buffer,i.byteOffset+s*o*4,(r-s)*o),o,r-s)}w(Oe,"packInstanceStream3D");function kt(a,e){let t=e.data;if(a==="joints")return t instanceof Uint32Array?t:Uint32Array.from(t);if(t instanceof Float32Array)return t;let i=new Float32Array(t.length);if(!e.normalized)return i.set(t),i;let o=t instanceof Int8Array||t instanceof Int16Array,s=o?t instanceof Int8Array?127:32767:t instanceof Uint8Array?255:t instanceof Uint16Array?65535:4294967295;for(let r=0;r<t.length;r++)i[r]=o?Math.max(t[r]/s,-1):t[r]/s;return i}w(kt,"convertVertexAttribute3D");function Ct(a,e,t){let i=new Float32Array(a.length*e*t*4);return a.forEach((o,s)=>{[o.position,o.normal].slice(0,e).forEach((r,n)=>{if(!r)return;let l=(s*e+n)*t*4;for(let c=0;c<t;c++)i[l+c*4]=r[c*3],i[l+c*4+1]=r[c*3+1],i[l+c*4+2]=r[c*3+2]})}),i}w(Ct,"packMorphStorage3D");function Ot(a){let e=a.index?.data,t=Math.floor(a.drawCount/3),i=new Uint32Array(t*6);for(let o=0;o<t;o++){let s=e?e[o*3]:o*3,r=e?e[o*3+1]:o*3+1,n=e?e[o*3+2]:o*3+2;i.set([s,r,r,n,n,s],o*6)}return i}w(Ot,"packWireIndices3D");function Lt(a,e,t,i,o){let s=a.morphWeights,r=o+48,n=o+56,l=0;for(let c=0;c<s.length;c++){let h=s[c];if(h===0)continue;if(l<8){i[r+l]=c,t[n+l]=h,l++;continue}let u=0;for(let d=1;d<l;d++)Math.abs(t[n+d])<Math.abs(t[n+u])&&(u=d);Math.abs(h)>Math.abs(t[n+u])&&(i[r+u]=c,t[n+u]=h)}a instanceof j&&!a.skeleton&&(l=Math.min(8,a.animations.morphCount,a.geometry.morphTargets.length)),i[o+44]=e.morph.vertexCount,i[o+45]=e.morph.channels,i[o+46]=l,i[o+47]=0}w(Lt,"writeObjectMorph3D");function Rt(a,e){return a.topology==="line-strip"?e.index?.format:void 0}w(Rt,"stripIndexFormat");function ii(a){let e=ke(a),t=a.morphTargets;return{skin:e&&{layout:e},morph:t.length?{channels:t.some(i=>i.normal)?2:1}:void 0,index:a.index?{format:a.index.data instanceof Uint32Array?"uint32":"uint16"}:void 0}}w(ii,"preparationInputs");var B=Object.freeze({VERTEX:1,FRAGMENT:2}),O=Object.freeze({MAP_READ:1,COPY_DST:8,INDEX:16,VERTEX:32,UNIFORM:64,STORAGE:128}),L=Object.freeze({COPY_SRC:1,COPY_DST:2,TEXTURE_BINDING:4,RENDER_ATTACHMENT:16}),si=1,Le="rgba8unorm-srgb",Z="rgba16float",_e="depth32float",te="depth24plus",ri=new Set(["rgba16float","rgba8unorm","rgba8unorm-srgb","bgra8unorm","bgra8unorm-srgb"]),Re=w(a=>ri.has(a)?4:1,"multisampleCount3D"),ni=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),ze=600;function Ie(a){let e=a;return[Math.max(1,e.videoWidth??e.width??1),Math.max(1,e.videoHeight??e.height??1)]}w(Ie,"hostSize");function oi(a,e){return a.lost.then(t=>{let i=e;e=void 0,i?.(t)}),()=>{e=void 0}}w(oi,"observeDeviceLoss");async function zt(a){if(typeof navigator>"u"||!navigator.gpu)throw new E("WORLD3D_CONTEXT_UNAVAILABLE","webgpu");let e=await navigator.gpu.requestAdapter({powerPreference:a??"high-performance"});if(!e)throw new E("WORLD3D_CONTEXT_UNAVAILABLE","webgpu adapter");let t=["texture-compression-bc","texture-compression-etc2","texture-compression-astc","timestamp-query"].filter(i=>e.features.has(i));try{return await e.requestDevice({requiredFeatures:t})}catch(i){throw new E("WORLD3D_CONTEXT_UNAVAILABLE","webgpu device",i)}}w(zt,"requestDevice3D");function ai(a){let{customWgsl:e,depthHook:t,customKey:i,...o}=a;return i!==void 0&&(a.customVertexWgsl!==void 0||a.customNormalWgsl!==void 0)?{...o,customKey:i}:o}w(ai,"withoutDepthHook3D");function Fe(a){return a.name?'mesh "'+a.name+'"':"mesh #"+a.id}w(Fe,"meshName3D");var de=class{static{w(this,"WebGPURenderer3D")}canvas;toneMapping;exposure;shadowsEnabled;postProcess=be();viewport;autoClear=!0;#s;#t=!1;#r;#c=!1;#o;#h=[];#A={fog:!1,environment:!1};#j=be();#w;#a="none";info={frame:0,drawCalls:0,triangles:0,visited:0,culled:0,lightsDropped:0,lightsTiled:0,shadowMaps:0,programs:0,geometries:0,textures:0,postSamples:1};#e;#y;#n;#d;#f;#N;#p;#O;#i;#u=new Ye;#x=new Float32Array(me);#V=new Float32Array(ve.width*ve.rows*4);#m;#g;#E;#P;#ee;#te;#ie;#Pe;#ke;#Ce;#Oe;#fe;#pe;#se;#Le;#G;#me;#ge;#re;#ne;#_e;#$;#L;#ve;#oe=new Map;#v=new Map;#_=new Map;#M=new Map;#R=new Map;#S=new Map;#D=new Map;#z=new Map;#I=new Map;#F=new Map;#l;#be=!1;#Re=0;#we=new WeakMap;#ye=new Map;#xe=new Map;#ze=new Map;#ae=[];#q;#Me;#W;#Y=new Map;#Se="";#H=256;#X=new ArrayBuffer(256*256);#Ie=new Float32Array(this.#X);#Fe=new Int32Array(this.#X);#k=0;#B;#U;#le="";#K;#J;#ce;#Q;#C=0;#De=0;#b=!1;#Be;#T=!1;#Ne=new Float32Array(16);#Ve=new Float32Array(9);#Ge=new Float32Array(256/4);constructor(e,t,i){this.#e=new ce(e.memoryBudgetBytes),this.#i=new ue(this.#e);let o=e.canvas,s=o.getContext("webgpu");if(!s)throw new E("WORLD3D_CONTEXT_UNAVAILABLE","webgpu canvas context");this.canvas=o,this.#y=e,this.#p=t,this.#O=i,this.#n=s,this.#d=navigator.gpu.getPreferredCanvasFormat(),this.#N=e.alpha??!1,this.#f=e.antialias??!0?4:1,this.toneMapping=e.toneMapping??"aces",this.exposure=e.exposure??1,this.shadowsEnabled=e.shadows??!0,this.#e.prepare(()=>this.build(t))}get memory(){return this.#e.snapshot()}get device(){return this.#p}build(e){let t=this.#n;this.#$=Math.min(this.#y.shadowAtlasSize??2048,e.limits.maxTextureDimension2D),t.configure({device:e,format:this.#d,alphaMode:this.#N?"premultiplied":"opaque",usage:L.RENDER_ATTACHMENT|L.COPY_SRC});let i=[];for(let n=0;n<7;n++)i.push({binding:1+n*2,visibility:B.FRAGMENT,texture:{}}),i.push({binding:2+n*2,visibility:B.FRAGMENT,sampler:{}});let o=B.VERTEX|B.FRAGMENT;this.#E=e.createBindGroupLayout({entries:[{binding:0,visibility:o,buffer:{}},{binding:1,visibility:B.FRAGMENT,texture:{sampleType:"depth"}},{binding:2,visibility:B.FRAGMENT,sampler:{type:"comparison"}},{binding:3,visibility:B.FRAGMENT,texture:{viewDimension:"cube"}},{binding:4,visibility:B.FRAGMENT,sampler:{}},{binding:5,visibility:B.FRAGMENT,texture:{}},{binding:6,visibility:B.FRAGMENT,sampler:{}},{binding:7,visibility:B.FRAGMENT,texture:{sampleType:"depth"}},{binding:8,visibility:B.FRAGMENT,buffer:{type:"read-only-storage"}}]}),this.#P=e.createBindGroupLayout({entries:[{binding:0,visibility:o,buffer:{}}]}),this.#ee=e.createBindGroupLayout({entries:[{binding:0,visibility:o,buffer:{}},...i]}),this.#te=e.createBindGroupLayout({entries:[{binding:0,visibility:o,buffer:{hasDynamicOffset:!0,minBindingSize:256}}]}),this.#ie=e.createBindGroupLayout({entries:[{binding:0,visibility:B.VERTEX,buffer:{type:"read-only-storage"}},{binding:1,visibility:B.VERTEX,buffer:{type:"read-only-storage"}}]}),this.#Pe=e.createPipelineLayout({bindGroupLayouts:[this.#E,this.#ee,this.#te,this.#ie]}),this.#ke=e.createPipelineLayout({bindGroupLayouts:[this.#P,this.#ee,this.#te,this.#ie]}),this.#m=this.#e.buffer(e,"internal",{size:me*4,usage:O.UNIFORM|O.COPY_DST}),this.#g=this.#e.buffer(e,"internal",{size:this.#V.byteLength,usage:O.STORAGE|O.COPY_DST}),this.#L=this.createObjectBuffer(this.#H),this.#ve=this.createObjectGroup(this.#L);let s=this.#Ce=this.#e.texture(e,"internal",{size:[1,1],format:"rgba8unorm",usage:L.TEXTURE_BINDING|L.COPY_DST});e.queue.writeTexture({texture:s},new Uint8Array([255,255,255,255]),{},[1,1]),this.#fe=s.createView();let r=this.#Oe=this.#e.texture(e,"internal",{size:[1,1,6],format:"rgba8unorm",usage:L.TEXTURE_BINDING|L.COPY_DST});for(let n=0;n<6;n++)e.queue.writeTexture({texture:r,origin:[0,0,n]},new Uint8Array([255,255,255,255]),{},[1,1]);this.#pe=r.createView({dimension:"cube"}),this.#se=void 0,this.#G=e.createSampler({magFilter:"linear",minFilter:"linear",mipmapFilter:"linear"}),this.#me=e.createSampler({compare:"less-equal",magFilter:"linear",minFilter:"linear"}),this.#ge=e.createSampler({magFilter:"linear",minFilter:"linear",addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge"}),this.#re=this.#e.buffer(e,"internal",{size:64,usage:O.STORAGE}),this.#ne=this.#e.buffer(e,"internal",{size:16,usage:O.STORAGE}),this.#_e=this.createSkinGroup(this.#re,this.#ne),this.#Le=oi(e,n=>{this.#b=!0,this.forgetDevice(),this.#y.onDeviceLost?.(n.message)})}forgetDevice(){this.#i.reset(!0),this.#e.forgetDevice();for(let e of this.#M.values())e.unsubscribe();for(let e of this.#S.values())e.unsubscribe();for(let e of this.#D.values())e.unsubscribe();for(let e of this.#z.values())e.unsubscribe();this.#M.clear(),this.#S.clear(),this.#D.clear(),this.#z.clear(),this.#R.clear(),this.#I.clear(),this.#F.clear(),this.#oe.clear(),this.#v.clear(),this.cancelCompilation(),this.#ye.clear(),this.#xe.clear(),this.#Y.clear(),this.#ae.length=0,this.#we=new WeakMap,this.#he=new WeakMap,this.#s=void 0,this.#r=void 0,this.#w=void 0,this.#l=void 0,this.#q=this.#Me=void 0,this.#W=void 0,this.#Se="",this.#B=this.#U=void 0,this.#le="",this.#K=void 0,this.#J=void 0,this.#ce=void 0,this.resetPassState()}get isDeviceLost(){return this.#b}restoreDevice(e){return this.#T?Promise.reject(new E("WORLD3D_DISPOSED","renderer")):this.#b?e!==void 0&&(typeof e!="object"||e===null)?Promise.reject(new E("WORLD3D_INPUT_INVALID","device")):this.#Be??=this.restore(e).finally(()=>{this.#Be=void 0}):Promise.reject(new E("WORLD3D_INPUT_INVALID","the device is not lost"))}async restore(e){let t=e??await zt(this.#y.powerPreference);if(this.#T)throw e||t.destroy(),new E("WORLD3D_DISPOSED","renderer");this.#O&&this.#p.destroy(),this.#p=t,this.#O=e===void 0,this.#b=!1;try{this.#e.prepare(()=>this.build(t))}catch(i){throw this.#b=!0,this.forgetDevice(),new E("WORLD3D_CONTEXT_LOST","webgpu device restore",i)}}setSize(e,t,i=1){let o=Math.max(1,Math.floor(e*i)),s=Math.max(1,Math.floor(t*i));if(!Number.isFinite(o)||!Number.isFinite(s))throw new E("WORLD3D_INPUT_INVALID","size");this.canvas.width!==o&&(this.canvas.width=o),this.canvas.height!==s&&(this.canvas.height=s)}resizeToDisplaySize(e=1){let t=this.canvas;if(typeof t.clientWidth!="number")return!1;let i=Math.max(1,Math.floor(t.clientWidth*e)),o=Math.max(1,Math.floor(t.clientHeight*e));return t.width===i&&t.height===o?!1:(t.width=i,t.height=o,!0)}createObjectBuffer(e){return this.#e.buffer(this.device,"internal",{size:e*256,usage:O.UNIFORM|O.COPY_DST})}createObjectGroup(e){return this.device.createBindGroup({layout:this.#te,entries:[{binding:0,resource:{buffer:e,size:256}}]})}createSkinGroup(e,t){return this.device.createBindGroup({layout:this.#ie,entries:[{binding:0,resource:{buffer:e}},{binding:1,resource:{buffer:t}}]})}writeBuffer(e,t,i,o="geometry",s=t.length,r=s,n=0){let l=Math.max(4,Math.ceil(Math.max(s,r)*t.BYTES_PER_ELEMENT/4)*4);if(e&&e.bytes>=l)return this.uploadBuffer(e.buffer,t,s,n),e;let c=this.#e.prepare(()=>{let h=this.#e.buffer(this.device,o,{size:l,usage:i|O.COPY_DST});return this.uploadBuffer(h,t,s,0),{buffer:h,version:-1,bytes:l}});return this.#e.destroy(e?.buffer),c}uploadBuffer(e,t,i,o){if(i*t.BYTES_PER_ELEMENT%4===0)this.device.queue.writeBuffer(e,o*t.BYTES_PER_ELEMENT,t.buffer,t.byteOffset+o*t.BYTES_PER_ELEMENT,(i-o)*t.BYTES_PER_ELEMENT);else{let s=new Uint16Array(i+1);s.set(t.subarray(0,i)),this.device.queue.writeBuffer(e,0,s)}}sampler(e){let t=e.magFilter==="linear"&&e.minFilter==="linear"&&e.mipmaps?Math.min(Math.max(Math.floor(e.anisotropy),1),16):1,i=e.wrapS+e.wrapT+e.magFilter+e.minFilter+e.mipmaps+t,o=this.#ye.get(i);if(!o){let s=w(r=>r==="clamp"?"clamp-to-edge":r==="mirror"?"mirror-repeat":"repeat","wrap");o=this.device.createSampler({addressModeU:s(e.wrapS),addressModeV:s(e.wrapT),addressModeW:"clamp-to-edge",magFilter:e.magFilter,minFilter:e.minFilter,mipmapFilter:e.mipmaps?"linear":"nearest",maxAnisotropy:t}),this.#ye.set(i,o)}return o}uploadSource(e,t,i,o){let s=this.device.queue;if(le(t)){let l=t.data;if(o){let c=t.width*4,h=new Uint8Array(l.length);for(let u=0;u<t.height;u++)h.set(l.subarray(u*c,u*c+c),(t.height-1-u)*c);l=h}s.writeTexture({texture:e,origin:[0,0,i]},l.buffer,{offset:l.byteOffset,bytesPerRow:t.width*4,rowsPerImage:t.height},[t.width,t.height]);return}let[r,n]=Ie(t);s.copyExternalImageToTexture({source:t,flipY:o},{texture:e,origin:[0,0,i]},[r,n])}generateMipmaps(e,t){let i=this.device,o=e.format,s=this.#xe.get(o);if(!s){let n=i.createShaderModule({code:yt});s=i.createRenderPipeline({layout:"auto",vertex:{module:n,entryPoint:"vertexMain"},fragment:{module:n,entryPoint:"fragmentMain",targets:[{format:o}]},primitive:{topology:"triangle-list"}}),this.#xe.set(o,s)}let r=i.createCommandEncoder();for(let n=0;n<t;n++)for(let l=1;l<e.mipLevelCount;l++){let c=e.createView({dimension:"2d",baseMipLevel:l-1,mipLevelCount:1,baseArrayLayer:n,arrayLayerCount:1}),h=this.#i.begin(r,{colorAttachments:[{view:e.createView({dimension:"2d",baseMipLevel:l,mipLevelCount:1,baseArrayLayer:n,arrayLayerCount:1}),loadOp:"clear",storeOp:"store"}]},"mipmap",Math.max(1,e.width>>l),Math.max(1,e.height>>l),"mipmap");h.setPipeline(s),h.setBindGroup(0,i.createBindGroup({layout:s.getBindGroupLayout(0),entries:[{binding:0,resource:c},{binding:1,resource:this.#G}]})),h.draw(3),this.#i.end(h,!0)}i.queue.submit([r.finish()]),this.#i.submitted(r)}createColorTexture(e,t,i,o){let s=this.device.limits.maxTextureDimension2D;if(e>s||t>s)throw new E("WORLD3D_BUDGET","texture size");return this.#e.texture(this.device,"textures",{size:[e,t,i],format:o.colorSpace==="srgb"?"rgba8unorm-srgb":"rgba8unorm",mipLevelCount:o.mipmaps?Math.floor(Math.log2(Math.max(e,t)))+1:1,usage:L.TEXTURE_BINDING|L.COPY_DST|L.RENDER_ATTACHMENT})}textureEntry(e,t){let i=this.#S.get(e);if(i&&i.version===e.version)return i;let{texture:o,view:s}=this.#e.prepare(t),r=i?.texture;if(i)i.texture=o,i.view=s;else{let n={texture:o,view:s,sampler:this.#G,version:-1,maxMip:0,unsubscribe:e.onDispose(()=>{let l=this.#S.get(e);l&&this.#S.delete(e)&&this.#e.destroy(l.texture)})};this.#S.set(e,i=n)}return this.#e.destroy(r),i.sampler=this.sampler(e),i.maxMip=o.mipLevelCount-1,i.version=e.version,i}texture2d(e){let t=e.source;if(t instanceof H)return t===this.#Q?{view:(this.#se??=(()=>{let r=this.#e.texture(this.device,"internal",{size:[1,1],format:"rgba8unorm",usage:L.TEXTURE_BINDING|L.COPY_DST});return{texture:r,view:r.createView()}})()).view,sampler:this.sampler(e),key:"drawing"}:{view:this.target(t).colorView,sampler:this.sampler(e),key:"t"+t.id+":"+t.version};let i=this.textureEntry(e,()=>{if(ae(t)){let n=this.compressedFormat(t.format,e.colorSpace==="srgb");if(!n)throw new E("WORLD3D_RESOURCE_FAILED","compressed format "+t.format+" is not supported by this device");let l=this.#e.texture(this.device,"textures",{size:[Math.ceil(t.width/4)*4,Math.ceil(t.height/4)*4],format:n,mipLevelCount:t.levels.length,usage:L.TEXTURE_BINDING|L.COPY_DST});return this.writeCompressedChain(l,t,0),{texture:l,view:l.createView()}}let[o,s]=le(t)?[t.width,t.height]:Ie(t),r=this.createColorTexture(o,s,1,e);return this.uploadSource(r,t,0,e.flipY),r.mipLevelCount>1&&this.generateMipmaps(r,1),{texture:r,view:r.createView()}});return{view:i.view,sampler:i.sampler,key:e.id+":"+e.version}}writeCompressedChain(e,t,i){let o=je[t.format],s=t.width,r=t.height;t.levels.forEach((n,l)=>{let c=Math.ceil(s/4),h=Math.ceil(r/4);this.device.queue.writeTexture({texture:e,mipLevel:l,origin:[0,0,i]},n.buffer,{offset:n.byteOffset,bytesPerRow:c*o,rowsPerImage:h},[c*4,h*4]),s=Math.max(1,s>>1),r=Math.max(1,r>>1)})}compressedFormat(e,t){let o={bc1:["texture-compression-bc","bc1-rgba-unorm"],bc3:["texture-compression-bc","bc3-rgba-unorm"],bc7:["texture-compression-bc","bc7-rgba-unorm"],"etc2-rgb8":["texture-compression-etc2","etc2-rgb8unorm"],"etc2-rgba8":["texture-compression-etc2","etc2-rgba8unorm"],"astc-4x4":["texture-compression-astc","astc-4x4-unorm"]}[e];if(!(!o||!this.device.features.has(o[0])))return o[1]+(t?"-srgb":"")}supportsCompressedFormat(e,t){return t!==void 0?this.compressedFormat(e,t==="srgb")!==void 0:this.compressedFormat(e,!1)!==void 0&&this.compressedFormat(e,!0)!==void 0}textureCube(e){return this.textureEntry(e,()=>{let t=e.faces[0];if(ae(t)){let s=this.compressedFormat(t.format,e.colorSpace==="srgb");if(!s)throw new E("WORLD3D_RESOURCE_FAILED","compressed format "+t.format+" is not supported by this device");let r=e.faces.filter(ae);if(r.length!==6||r.some(c=>c.format!==t.format||c.width!==t.width||c.height!==t.width||c.levels.length!==t.levels.length))throw new E("WORLD3D_INPUT_INVALID","cube faces differ in size, format or levels");let n=Math.ceil(t.width/4)*4,l=this.#e.texture(this.device,"textures",{size:[n,n,6],format:s,mipLevelCount:t.levels.length,usage:L.TEXTURE_BINDING|L.COPY_DST});return r.forEach((c,h)=>this.writeCompressedChain(l,c,h)),{texture:l,view:l.createView({dimension:"cube"})}}let i=le(t)?t.width:Ie(t)[0],o=this.createColorTexture(i,i,6,e);return e.faces.forEach((s,r)=>this.uploadSource(o,s,r,!1)),o.mipLevelCount>1&&this.generateMipmaps(o,6),{texture:o,view:o.createView({dimension:"cube"})}})}target(e){if(e.isDisposed)throw new E("WORLD3D_DISPOSED","render target");let t=this.#D.get(e);if(t&&t.version===e.version)return t;let i=this.device.limits.maxTextureDimension2D;if(e.width>i||e.height>i)throw new E("WORLD3D_BUDGET","render target size");let o=e===this.#s?.scene||e===this.#s?.mask?"post":"targets",{color:s,colorView:r,depth:n,depthView:l}=this.#e.prepare(()=>{let c=this.#e.texture(this.device,o,{size:[e.width,e.height],format:e.format==="rgba16f"?Z:Le,usage:L.RENDER_ATTACHMENT|L.TEXTURE_BINDING|L.COPY_SRC}),h=e.depth?this.#e.texture(this.device,o,{size:[e.width,e.height],format:te,usage:e.depthTexture?L.RENDER_ATTACHMENT|L.TEXTURE_BINDING:L.RENDER_ATTACHMENT}):void 0;return{color:c,colorView:c.createView(),depth:h,depthView:h?.createView()}});if(t)this.#e.destroy(t.color),this.#e.destroy(t.depth),t.color=s,t.colorView=r,t.depth=n,t.depthView=l;else{let c={color:s,colorView:r,depth:n,depthView:l,version:-1,unsubscribe:e.onDispose(()=>{let h=this.#D.get(e);h&&this.#D.delete(e)&&(this.#e.destroy(h.color),this.#e.destroy(h.depth))})};this.#D.set(e,t=c)}return t.version=e.version,t}geometry(e){let t=this.#M.get(e);if(t&&t.serial===this.#C)return t;if(!t){let r={position:void 0,surfaces:new Map,hints:0,inputVersion:0,skin:void 0,index:void 0,wire:void 0,morph:void 0,layoutVersion:-1,serial:-1,unsubscribe:e.onDispose(()=>this.releaseGeometry(e))};this.#M.set(e,t=r)}let i=e.getAttribute("position");if(!i)this.#e.destroy(t.position?.buffer),t.position=void 0;else if(t.position?.attribute!==i||t.position.version!==i.version){let r=this.writeBuffer(t.position,kt("position",i),O.VERTEX);t.position={buffer:r.buffer,bytes:r.bytes,version:i.version,attribute:i}}let o=Ee(e);if(t.layoutVersion!==e.layoutVersion||t.hints!==o){t.hints=o,t.inputVersion++;for(let[r,n]of t.surfaces)n.streams=this.planSurface(e,r,o,n.streams);t.skin=this.restream(t.skin,ke(e),e.vertexCount)}t.skin&&this.packStream(t.skin,e);let s=e.index;if(s){if(t.index?.attribute!==s||t.index.version!==s.version){let r=s.data instanceof Uint32Array||s.data instanceof Uint16Array?s.data:Uint16Array.from(s.data),n=this.writeBuffer(t.index,r,O.INDEX);t.index={buffer:n.buffer,bytes:n.bytes,version:s.version,attribute:s,format:r instanceof Uint32Array?"uint32":"uint16"}}}else t.index&&(this.#e.destroy(t.index.buffer),t.index=void 0);if(t.layoutVersion!==e.layoutVersion){this.#e.destroy(t.morph?.buffer),t.morph=void 0;let r=e.morphTargets;if(r.length>0){let n=e.vertexCount,l=r.some(h=>h.normal)?2:1,c=Ct(r,l,n);if(c.byteLength>this.device.limits.maxStorageBufferBindingSize)throw new E("WORLD3D_BUDGET","morph target data");t.morph={buffer:this.writeBuffer(void 0,c,O.STORAGE,"animation").buffer,channels:l,vertexCount:n}}this.#e.destroy(t.wire?.buffer),t.wire=void 0,t.layoutVersion=e.layoutVersion}return t.serial=this.#C,t}wireframe(e,t){if(t.wire&&t.wire.version===e.version)return t.wire;let i=Ot(e);this.#e.destroy(t.wire?.buffer);let o={buffer:this.writeBuffer(void 0,i,O.INDEX).buffer,count:i.length,version:e.version};return t.wire=o,o}releaseGeometry(e){let t=this.#M.get(e);if(t){this.#M.delete(e),this.#e.destroy(t.position?.buffer);for(let i of t.surfaces.values())for(let o of i.streams)this.#e.destroy(o.gpu?.buffer);this.#e.destroy(t.skin?.gpu?.buffer),this.#e.destroy(t.index?.buffer),this.#e.destroy(t.wire?.buffer),this.#e.destroy(t.morph?.buffer)}}planSurface(e,t,i,o){let s=Pe(e,t,i);for(let r=s.length;r<o.length;r++)this.#e.destroy(o[r].gpu?.buffer);return s.map((r,n)=>this.restream(o[n],r,e.vertexCount))}surfaceBudget(e,t,i){let o=t.skin&&(e.skeleton||e instanceof j)?1:0,s=Math.min(4,this.device.limits.maxVertexBuffers??4);return Math.max(1,s-1-o-Number(i))}surfaceStreams(e,t,i){let o=this.surfaceBudget(e,i,e.isInstanced),s=i.surfaces.get(o);if(s||(s={streams:this.planSurface(t,o,i.hints,[]),serial:-1},i.surfaces.set(o,s)),s.serial!==this.#C){for(let r of s.streams)this.packStream(r,t);s.serial=this.#C}return s.streams}restream(e,t,i){if(!t){this.#e.destroy(e?.gpu?.buffer);return}return e&&e.layout.key===t.key&&e.vertexCount===i?e:{gpu:e?.gpu,layout:t,vertexCount:i,records:void 0,attributes:t.slots.map(()=>{}),versions:t.slots.map(()=>-1)}}packStream(e,t){let{layout:i,attributes:o,versions:s}=e,r=i.slots,n=!1,l=!1;for(let d=0;d<r.length;d++){let f=t.getAttribute(r[d].name);(o[d]!==f||s[d]!==f.version)&&(n=!0),f.dynamic&&(l=!0)}if(!n)return;if(r.length===1){let d=r[0],f=t.getAttribute(d.name),m=f.data;if(m instanceof Float32Array&&f.itemSize===d.components&&m.length===e.vertexCount*i.words){e.gpu=this.writeBuffer(e.gpu,m,O.VERTEX),e.records=void 0,o[0]=f,s[0]=f.version;return}}let c=e.gpu!==void 0&&e.versions.some(d=>d>=0),h=e.records,u=h===void 0;if(!h){let d=new ArrayBuffer(e.vertexCount*i.words*4);h={floats:new Float32Array(d),integers:new Uint32Array(d)}}for(let d=0;d<r.length;d++){let f=r[d],m=t.getAttribute(f.name);(u||o[d]!==m||s[d]!==m.version)&&Pt(h.floats,h.integers,i.words,f,m,e.vertexCount)}try{e.gpu=this.writeBuffer(e.gpu,h.floats,O.VERTEX)}catch(d){throw s.fill(-1),d}for(let d=0;d<r.length;d++){let f=t.getAttribute(r[d].name);o[d]=f,s[d]=f.version}e.records=c||l?h:void 0}instanceLayout(e){return Ce(e.instanceColors?e.instanceColorSize:0,e instanceof j)}instances(e,t){let i=e instanceof j?e:void 0,o=i?void 0:Ue(e),s=i?.drawMatrices??e.instanceMatrices,r=i?i.drawColors:e.instanceColors,n=i?.drawAnimation,l=this.instanceLayout(e),c=l.words,h=e.instanceColorSize,u=this.#R.get(e);u||(u={gpu:void 0,layout:l,records:void 0,sources:[void 0,void 0,void 0],revisions:[-1,-1,-1],packed:0,lastFrame:t},this.#R.set(e,u)),u.lastFrame=t,u.layout!==l&&(u.layout=l,u.records=void 0,u.sources.fill(void 0),u.packed=0);let d=Math.floor(s.length/16),f=Math.min(i?i.drawCount:e.count,d,r?Math.floor(r.length/h):d,n?Math.floor(n.length/12):d),m=o?.matrices??e.instanceVersion,b=u.sources[0]===s&&u.sources[1]===r,g=o&&u.revisions[0]===m&&(c===16||u.revisions[1]===o.colors);if(g&&b&&u.gpu&&f<=u.packed)return u.revisions[1]=o.colors,u;if(o&&!g&&b&&u.gpu){let v=We(o,u.revisions[0],u.revisions[1]);if(v){for(let A of v){let k=Math.floor(A/2),R=A%2!==0;if(k>=f||k>=u.packed||R&&!r)continue;let I=R?h:16,z=R?l.color.offset:0,F=R?r:s,N=k*c+z,K=u.records;K&&Oe(K,c,z,F,I,k,k+1);let V=K??s;this.device.queue.writeBuffer(u.gpu.buffer,N*4,V.buffer,V.byteOffset+N*4,I*4)}if(u.revisions[0]=m,u.revisions[1]=o.colors,f<=u.packed)return u.packed=f,u}}if(c===16){let v=b&&u.revisions[0]===m?u.packed*16:0;return u.gpu=this.writeBuffer(u.gpu,s,O.VERTEX,"instances",f*16,d*16,v),u.sources[0]=s,u.revisions[0]=m,u.revisions[1]=o?.colors??e.instanceVersion,u.packed=f,u}let p=u.records;(!p||p.length<d*c)&&(p=u.records=new Uint32Array(d*c),u.sources.fill(void 0),u.packed=0);let T=[s,r,n],M=[m,o?.colors??e.instanceVersion,e.instanceVersion],P=[16,h,12],_=[0,l.color?.offset??0,l.animation??0],D=!1,S=!1;for(let v=0;v<3;v++){let A=T[v];if(!A)continue;let k=u.sources[v]!==A||u.revisions[v]!==M[v],R=k?0:u.packed;R<f&&(Oe(p,c,_[v],A,P[v],R,f),D=!0),k&&(S=!0)}if((D||!u.gpu)&&(u.gpu=this.writeBuffer(u.gpu,p,O.VERTEX,"instances",f*c,d*c,S?0:u.packed*c)),S)for(let v=0;v<T.length;v++)u.sources[v]=T[v],u.revisions[v]=M[v];return u.packed=S?f:Math.max(u.packed,f),u}skin(e,t,i,o){let s=!i&&e instanceof j?e.animations:void 0;if(!i&&!t.morph&&!s)return this.#_e;let r=this.#re;if(s){let c=this.#F.get(s);if(!c){c=this.#e.buffer(this.device,"animation",{size:s.data.byteLength,usage:O.STORAGE|O.COPY_DST}),this.device.queue.writeBuffer(c,0,s.data.buffer,s.data.byteOffset,s.data.byteLength),this.#F.set(s,c);let h=c;s.onDispose(()=>{this.#F.get(s)===h&&(this.#e.destroy(h),this.#F.delete(s))})}r=c}if(i){let c=e.skeleton,h=c.bones.length,u=this.#I.get(c);(!u||u.count!==h)&&(this.#e.destroy(u?.buffer),u={buffer:this.#e.buffer(this.device,"animation",{size:Math.max(h,1)*64,usage:O.STORAGE|O.COPY_DST}),version:-1,count:h,lastFrame:o},this.#I.set(c,u)),u.lastFrame=o,u.version!==c.version&&h>0&&(this.device.queue.writeBuffer(u.buffer,0,c.boneMatrices.buffer,c.boneMatrices.byteOffset,c.boneMatrices.byteLength),u.version=c.version),r=u.buffer}let n=t.morph?.buffer??this.#ne,l=this.#we.get(e);return(!l||l.bones!==r||l.morph!==n)&&(l={group:this.createSkinGroup(r,n),bones:r,morph:n},this.#we.set(e,l)),l.group}material(e){let t=this.#z.get(e);if(!t){let b=this.#e.buffer(this.device,"materials",{size:256,usage:O.UNIFORM|O.COPY_DST}),g={buffer:b,group:void 0,key:"",serial:-1,unsubscribe:e.onDispose(()=>{this.#z.delete(e)&&this.#e.destroy(b)})};this.#z.set(e,t=g)}if(t.serial===this.#C&&t.group)return t.group;t.serial=this.#C;let i=this.#Ge,o=e.emissiveIntensity,s=e.map;i[0]=e.color[0],i[1]=e.color[1],i[2]=e.color[2],i[3]=e.opacity,i[4]=e.emissive[0]*o,i[5]=e.emissive[1]*o,i[6]=e.emissive[2]*o,i[7]=e.softness,i[8]=e.metallic,i[9]=e.roughness,i[10]=e.normalScale,i[11]=e.occlusionStrength,i[12]=e.specular[0],i[13]=e.specular[1],i[14]=e.specular[2],i[15]=e.shading==="toon"?e.toonSteps:e.shininess,i[16]=e.alphaCutoff,i[17]=e.environmentIntensity,i[18]=e.clearcoat,i[19]=e.clearcoatRoughness;let r=1,n=0,l=0,c=0,h=1,u=0;if(s?.hasTransform){let b=Math.cos(s.rotation),g=Math.sin(s.rotation);r=b*s.repeat[0],n=-g*s.repeat[1],l=s.offset[0],c=g*s.repeat[0],h=b*s.repeat[1],u=s.offset[1]}s?.source instanceof H&&(c=-c,h=-h,u=1-u),i[20]=r,i[21]=n,i[22]=l,i[23]=0,i[24]=c,i[25]=h,i[26]=u,i[27]=0,i[28]=e.rotation,i[29]=e.sizeAttenuation?1:0,i[30]=e.reflectionDistortion,i[31]=e.reflectionStrength,e.shader?i.set(e.shader.uniforms,32):i.fill(0,32,48),i[48]=e.sheenColor[0]*e.sheen,i[49]=e.sheenColor[1]*e.sheen,i[50]=e.sheenColor[2]*e.sheen,i[51]=e.sheenRoughness,i[52]=e.lightMapIntensity,i[53]=e.transmission,i[54]=e.ior,i[55]=e.thickness,i[56]=e.attenuationColor[0],i[57]=e.attenuationColor[1],i[58]=e.attenuationColor[2],i[59]=Number.isFinite(e.attenuationDistance)?e.attenuationDistance:0;let d=e.splat;i[60]=d?.repeat[0]??1,i[61]=d?.repeat[1]??1,i[62]=d?.repeat[2]??1,i[63]=d?.repeat[3]??1,this.device.queue.writeBuffer(t.buffer,0,i);let f=[{binding:0,resource:{buffer:t.buffer}}],m="";return(d?[d.layers[0],e.normalMap,d.layers[3]??d.layers[0],d.layers[2]??d.layers[0],d.layers[1]??d.layers[0],d.weights,e.reflectionMap]:[e.map,e.normalMap,e.metallicRoughnessMap,e.occlusionMap,e.emissiveMap,e.lightMap,e.reflectionMap]).forEach((b,g)=>{let p=b&&!b.isDisposed?this.texture2d(b):void 0;f.push({binding:1+g*2,resource:p?.view??this.#fe},{binding:2+g*2,resource:p?.sampler??this.#G}),m+=(p?.key??"-")+"|"}),(!t.group||t.key!==m)&&(t.group=this.device.createBindGroup({layout:this.#ee,entries:f}),t.key=m),t.group}async preparePipelines(e,t,i){let o=this.#p,s=w(()=>{if(this.#T)throw new E("WORLD3D_DISPOSED","renderer");if(this.#b||this.#p!==o)throw new E("WORLD3D_CONTEXT_LOST","pipeline preparation");if(i?.isDisposed)throw new E("WORLD3D_DISPOSED","render target")},"check");if(s(),typeof o.createRenderPipelineAsync!="function")return!1;let r=w(()=>new Promise(p=>setTimeout(p,0)),"pause");await r(),s();let n=this.postProcess.enabled,l=i?i.format==="rgba16f"?"hdr":"target":"canvas",c=n?this.postProcess.msaa&&Re(Z)>1?"hdr-msaa":"hdr":l,h=n?l==="canvas"?"canvas-single":l:void 0,u={fog:e.fog!==void 0,environment:!!e.environment&&!e.environment.isDisposed},d=n?"none":pe(this.toneMapping,i),f=new Map,m=new Set,b=w(async()=>{let p=await Promise.all(Array.from(m,T=>T.done));m.clear(),s();for(let T of p)if(T)throw T},"drain"),g=0;for(let p of ht(e,t,c,h,this.shadowsEnabled,this.#u.autoInstanceThreshold)){if((++g>=128||m.size>=8)&&(await b(),await r(),s(),g=0),!p)continue;let{item:T,kind:M,mirrored:P}=p,{geometry:_,material:D}=T;if(_.isDisposed||D.isDisposed)continue;let S=f.get(_);S||f.set(_,S=ii(_));let v=this.features(T,S,M,u,p,d),A=D.wireframe&&M!=="depth"&&_.topology==="triangles",k=this.surfaceBudget(T.mesh,S,T.mesh.isInstanced||p.batch===!0),R=Pe(_,k,Ee(_)).map(I=>({layout:I}));this.pipeline(v,T,S,R,M,P&&!v.skinning,A,m)}return await b(),s(),!0}cancelCompilation(){for(let e of this.#_.values())e!=="refused"&&e.finish();this.#_.clear()}compilePipeline(e,t,i){let o,r={done:new Promise(n=>{o=n}),finish:w((n,l)=>{r.finish=()=>{},this.#_.delete(e),n?this.#v.has(e)||this.#v.set(e,n):i&&this.#_.set(e,"refused"),o(n?void 0:new E("WORLD3D_SHADER_FAILED",e,l))},"finish")};this.#_.set(e,r);try{Promise.resolve(this.#p.createRenderPipelineAsync(t)).then(n=>r.finish(n),n=>r.finish(void 0,n))}catch(n){r.finish(void 0,n)}return r}features(e,t,i,o,s,r=this.#a){let{mesh:n,material:l}=e,c=i==="depth"||i==="scene-depth",h=l.shading!=="unlit"&&l.shading!=="matcap"&&!c,u=e.geometry.getAttribute("uv")!==void 0,d=n.isInstanced||s?.batch===!0,f=e.geometry.getAttribute("uv1")!==void 0&&!c,m=f&&h&&l.occlusionMap?.channel===1,b=f&&l.shading!=="matcap"&&l.emissiveMap?.channel===1,g=f&&h&&l.lightMap?.channel===1,p=h&&l.lightMap!==void 0&&(u||g),T=n.skeleton!==void 0&&t.skin!==void 0,M=d&&!T&&n instanceof j,P=c&&He(l.shader?.wgsl);return{shading:l.shading,depthOnly:c,normal:e.geometry.getAttribute("normal")!==void 0&&(!c||l.shader?.wgslVertex!==void 0||P),uv:u&&(!c||l.map!==void 0&&l.alphaMode!=="opaque"||l.shader?.wgslVertex!==void 0||P),tangent:h&&u&&l.normalMap!==void 0&&e.geometry.getAttribute("tangent")!==void 0&&!M,vertexColor:l.vertexColors&&e.geometry.getAttribute("color")!==void 0&&!M,skinning:T,morph:t.morph!==void 0,morphNormals:t.morph?.channels===2,skinInstancing:d&&!T&&n instanceof j&&t.skin!==void 0,splat:!c&&u&&l.splat!==void 0,gpuParticles:d&&!c&&n instanceof fe,softDepth:!c&&l.softness>0&&(s?.soft??this.#be),instancing:d,instanceColor:d&&!c&&n.instanceColors!==void 0,billboard:l.billboard&&!l.screenSpace,screenSpace:l.screenSpace,map:u&&l.map!==void 0&&(!c||l.alphaMode!=="opaque"||P),mapFromTarget:!c&&u&&l.map?.source instanceof H,normalMap:h&&u&&l.normalMap!==void 0,metallicRoughnessMap:h&&u&&l.metallicRoughnessMap!==void 0&&l.shading==="standard",occlusionMap:h&&(u||m)&&l.occlusionMap!==void 0,uv1:(m||b||g)&&!M,occlusionUv1:m&&!M,emissiveUv1:b&&!M,lightMap:p,lightUv1:g&&!M,transmission:!c&&(s?.grab??this.#de)&&l.shading==="standard"&&l.transmission>0,emissiveMap:!c&&(u||b)&&l.emissiveMap!==void 0&&l.shading!=="matcap",alphaMask:l.alphaMode==="mask",alphaBlend:l.alphaMode==="blend",...!c&&l.alphaMode==="mask"&&this.passSamples(i)>1?{alphaToCoverage:!0}:{},premultipliedAlpha:!c&&l.alphaMode==="blend"&&l.blending==="premultiplied",flatShading:l.flatShading,doubleSided:l.side==="double",receiveShadow:h&&n.receiveShadow&&(s?.shadows??this.#De>0),environment:h&&o.environment,fog:!c&&o.fog&&l.fog,...(!c||P)&&l.shader?.wgsl!==void 0?{customKey:l.shader.key,customWgsl:l.shader.wgsl}:{},...P?{depthHook:!0}:{},...l.shader?.wgslVertex!==void 0?{customKey:l.shader.key,customVertexWgsl:l.shader.wgslVertex}:{},...h&&l.shader?.wgslNormal!==void 0?{customKey:l.shader.key,customNormalWgsl:l.shader.wgslNormal}:{},reflectionMap:h&&l.shading==="standard"&&l.reflectionMap!==void 0,toneMapped:!c&&r!=="none"&&l.toneMapped,linearOutput:i==="target"||i==="hdr"||i==="hdr-msaa"}}pipeline(e,t,i,o,s,r,n,l){let{geometry:c,material:h,mesh:u}=t,d=s==="depth",f=d||s==="scene-depth",m=bt(e),b=At(e,o.map(G=>G.layout),i.skin?.layout,u.isInstanced?this.instanceLayout(u):e.instancing?Ce(0,!1):void 0),g=b.streams,p=n?"line-list":c.topology==="triangles"?"triangle-list":c.topology==="lines"?"line-list":c.topology==="line-strip"?"line-strip":"point-list",T=d||h.side==="double"||h.billboard?"none":h.side==="back"?"front":"back",M=!f&&h.alphaMode==="blend"?h.blending:"off",P=d||h.depthWrite,_=d?"1.5,2":h.polygonOffset?h.polygonOffset.join(","):"",D=Rt(c,i),S=[m,s,p,T,r?"cw":"ccw",M,P,h.depthTest,_,b.key,D].join("/"),v=this.#v.get(S);if(v)return{key:S,pipeline:v,streams:g};let A=this.device,k=e.depthHook===!0&&typeof A.createRenderPipelineAsync=="function";if(k||l){let G=this.#_.get(S);if(G){if(G==="refused"){if(l)throw new E("WORLD3D_SHADER_FAILED",S)}else l?.add(G);return{key:S,pipeline:void 0,streams:g}}}let{maxVertexBuffers:R,maxVertexAttributes:I}=A.limits;if(typeof R=="number"&&b.buffers.length>R||typeof I=="number"&&b.attributes>I)throw new E("WORLD3D_BUDGET",Fe(u)+" reads "+b.buffers.length+" vertex buffers and "+b.attributes+" vertex attributes: "+b.description+"; this device allows "+R+" buffers and "+I+" attributes");let z=A.limits.maxVertexBufferArrayStride;for(let G of b.buffers){if(typeof z=="number"&&G.arrayStride>z)throw new E("WORLD3D_BUDGET",Fe(u)+" vertex stride "+G.arrayStride+" exceeds "+z);for(let ee of G.attributes)if(typeof I=="number"&&ee.shaderLocation>=I)throw new E("WORLD3D_BUDGET",Fe(u)+" vertex location "+ee.shaderLocation+" requires maxVertexAttributes above "+ee.shaderLocation)}let F=this.#oe.get(m);if(!F){let G=(k||l!==void 0)&&typeof A.pushErrorScope=="function";G&&A.pushErrorScope("validation");try{F=A.createShaderModule({code:vt(e),label:m})}finally{G&&Promise.resolve(A.popErrorScope()).catch(()=>{})}this.#oe.set(m,F)}let N=M==="off"?void 0:M==="additive"?{color:{srcFactor:"src-alpha",dstFactor:"one"},alpha:{srcFactor:"zero",dstFactor:"one"}}:M==="multiply"?{color:{srcFactor:"dst",dstFactor:"zero"},alpha:{srcFactor:"zero",dstFactor:"one"}}:M==="premultiplied"?{color:{srcFactor:"one",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}},K=!f||e.alphaMask||e.alphaBlend||e.depthHook===!0,V=p==="triangle-list",Y={label:S,layout:f?this.#ke:this.#Pe,vertex:{module:F,entryPoint:"vertexMain",buffers:b.buffers},primitive:{topology:p,cullMode:T,frontFace:r?"cw":"ccw",...D?{stripIndexFormat:D}:{}},depthStencil:{format:f?_e:te,depthWriteEnabled:P,depthCompare:h.depthTest||d?"less-equal":"always",...V&&d?{depthBias:2,depthBiasSlopeScale:1.5}:{},...V&&!d&&h.polygonOffset?{depthBias:Math.round(h.polygonOffset[1]),depthBiasSlopeScale:h.polygonOffset[0]}:{}},multisample:{count:this.passSamples(s),...e.alphaToCoverage===!0?{alphaToCoverageEnabled:!0}:{}},...K?{fragment:{module:F,entryPoint:"fragmentMain",targets:f?[]:[{format:this.colorFormat(s),...N?{blend:N}:{}}]}}:{}};if(k||l){let G=this.compilePipeline(S,Y,k);return l?.add(G),{key:S,pipeline:void 0,streams:g}}return v=A.createRenderPipeline(Y),this.#v.set(S,v),{key:S,pipeline:v,streams:g}}writeObject(e,t,i){let o=this.#k++,s=o*(256/4),r=this.#Ie,n=this.#Fe;if(i)r.set(ni,s),r.set(e.bindMatrix,s+28);else{r.set(e.matrixWorld,s);let l=Ne(this.#Ve,e.matrixWorld);for(let c=0;c<3;c++)r[s+16+c*4]=l[c*3],r[s+17+c*4]=l[c*3+1],r[s+18+c*4]=l[c*3+2]}return t.morph?Lt(e,t,r,n,s):n[s+46]=0,o*256}#ue;#Te;#Ae;#Ee;#Z;#he=new WeakMap;#de=!1;resetPassState(){this.#ue=void 0,this.#Te=void 0,this.#Ae=void 0,this.#Ee=void 0,this.#Z=void 0}draw(e,t,i,o){let{mesh:s,geometry:r,material:n}=t,l=this.#u.frame,c=this.geometry(r);if(!c.position)return;let h=s.isInstanced,u=s instanceof j?s.drawCount:h?s.count:1;if(u<=0||this.#k>=this.#H)return;let d=this.surfaceStreams(s,r,c),f=s.matrixWorld,m=f[0]*(f[5]*f[10]-f[6]*f[9])-f[4]*(f[1]*f[10]-f[2]*f[9])+f[8]*(f[1]*f[6]-f[2]*f[5]),b=n.wireframe&&i!=="depth"&&r.topology==="triangles",g=(i==="canvas"?0:i==="target"?1:i==="depth"?2:i==="hdr"?3:i==="hdr-msaa"?65539:i==="canvas-single"?65537:65536)|(b?4:0)|(m<0?8:0)|(h?16:0)|(h&&s.instanceColors?32:0)|(s.skeleton?64:0)|(s.receiveShadow&&this.#De>0?128:0)|(o.fog?256:0)|(o.environment?512:0)|(this.#a!=="none"?1024:0)|(h&&s.instanceColorSize===4?2048:0)|(n.side==="double"?4096:n.side==="back"?8192:0)|(s instanceof j?16384:0)|(s instanceof fe?32768:0),p=this.#he.get(n),T=n.polygonOffset?.[0],M=n.polygonOffset?.[1];(!p||p.version!==n.version||p.slope!==T||p.bias!==M)&&this.#he.set(n,p={version:n.version,slope:T,bias:M,variants:new Map});let P=n.map,D=((P?1:0)|(P?.source instanceof H?2:0)|(n.normalMap?4:0)|(n.metallicRoughnessMap?8:0)|(n.occlusionMap?16:0)|(n.emissiveMap?32:0)|(n.alphaMode==="mask"?64:n.alphaMode==="blend"?128:0)|(n.blending==="premultiplied"?256:n.blending==="additive"?32768:n.blending==="multiply"?65536:0)|(n.flatShading?512:0)|(n.vertexColors?1024:0)|(n.billboard?2048:0)|(n.screenSpace?4096:0)|(n.depthTest?8192:0)|(n.depthWrite?16384:0)|(n.fog?131072:0)|(n.toneMapped?262144:0)|(n.polygonOffset?524288:0)|(n.occlusionMap?.channel===1?1048576:0)|(n.emissiveMap?.channel===1?2097152:0)|(n.lightMap?4194304:0)|(n.lightMap?.channel===1?8388608:0)|(n.reflectionMap?16777216:0)|(n.softness>0&&this.#be?33554432:0)|(n.splat?67108864:0)|(n.transmission>0&&this.#de&&n.shading==="standard"?134217728:0))*131072+g,S=p.variants.get(r.id);S||p.variants.set(r.id,S=new Map);let v=S.get(D),A=Rt(r,c);if(!v||v.layoutVersion!==c.inputVersion||v.topology!==r.topology||v.strip!==A){let z=this.features(t,c,i,o),F=m<0&&!z.skinning,N=this.pipeline(z,t,c,d,i,F,b);v={features:z,pipeline:N.pipeline??this.pipeline(ai(z),t,c,d,i,F,b).pipeline,topology:r.topology,strip:A,layoutVersion:c.inputVersion,streams:N.streams,upgrade:N.pipeline?void 0:N.key},S.set(D,v)}else if(v.upgrade!==void 0){let z=this.#v.get(v.upgrade);z?(v.pipeline=z,v.upgrade=void 0):this.#_.get(v.upgrade)==="refused"&&(v.upgrade=void 0)}let k=v.features;v.pipeline!==this.#ue&&(e.setPipeline(v.pipeline),this.#ue=v.pipeline);let R=this.material(n);R!==this.#Te&&(e.setBindGroup(1,R),this.#Te=R),e.setBindGroup(2,this.#ve,[this.writeObject(s,c,k.skinning)]);let I=this.skin(s,c,k.skinning,l);if(I!==this.#Ae&&(e.setBindGroup(3,I),this.#Ae=I),h||this.#Ee!==v||this.#ue!==v.pipeline){let z=v.streams;for(let F=0;F<z.length;F++){let N=z[F];e.setVertexBuffer(F,N==="position"?c.position.buffer:typeof N=="number"?d[N].gpu.buffer:N==="skin"?c.skin.gpu.buffer:this.instances(s,l).gpu.buffer)}this.#Ee=h?void 0:v,this.#Z=void 0}if(b){let z=this.wireframe(r,c);e.setIndexBuffer(z.buffer,"uint32"),e.drawIndexed(z.count,u),this.#Z=void 0}else c.index?(c.index.buffer!==this.#Z&&(e.setIndexBuffer(c.index.buffer,c.index.format),this.#Z=c.index.buffer),e.drawIndexed(t.count,u,t.start)):e.draw(t.count,u,t.start);this.#i.current&&this.#i.record(!b&&r.topology==="triangles"?Math.floor(t.count/3)*u:0),i!=="depth"&&i!=="scene-depth"&&(this.info.drawCalls++,!b&&r.topology==="triangles"&&(this.info.triangles+=t.count/3*u))}depthItem={mesh:void 0,geometry:void 0,material:void 0,start:0,count:0,depth:0};drawDepth(e,t){let i=t.geometry,o=this.depthItem,s=i.groups,r={fog:!1,environment:!1};if(i.topology==="triangles")if(o.mesh=t,o.geometry=i,Array.isArray(t.material)&&s.length>0)for(let n of s)o.material=t.materialAt(n.materialIndex),o.start=n.start,o.count=n.count,o.material.visible&&!o.material.isDisposed&&!o.material.billboard&&this.draw(e,o,"depth",r);else o.material=t.materialAt(0),o.start=0,o.count=i.drawCount,o.material.visible&&!o.material.isDisposed&&!o.material.billboard&&this.draw(e,o,"depth",r)}ensureShadowAtlas(){if(!this.#q){let e=this.#$;this.#q=this.#e.texture(this.device,"shadows",{size:[e,e],format:_e,usage:L.RENDER_ATTACHMENT|L.TEXTURE_BINDING}),this.#Me=this.#q.createView()}return this.#Me}canvasAttachments(e){let t=e.width+"x"+e.height;if(t!==this.#le||!this.#B){this.#e.destroy(this.#B),this.#e.destroy(this.#U),this.#B=void 0,this.#U=void 0,this.#le="";let{depth:i,color:o}=this.#e.prepare(()=>{let s=w(r=>this.#e.texture(this.device,"canvas",{size:[e.width,e.height],format:r,sampleCount:this.#f,usage:L.RENDER_ATTACHMENT}),"attachment");return{depth:s(te),color:this.#f>1?s(this.#d):void 0}});this.#B=i,this.#U=o,this.#le=t}return{color:this.#U?.createView(),depth:this.#B.createView()}}multisample(e,t){let i=Re(Z);if(i<2)return;let o=this.#r;return o&&o.color.width===e&&o.color.height===t&&o.samples===i?o:(this.releaseMultisample(),this.#r=this.#e.prepare(()=>{let s=this.#e.texture(this.device,"post",{size:[e,t],format:Z,sampleCount:i,usage:L.RENDER_ATTACHMENT}),r=this.#e.texture(this.device,"post",{size:[e,t],format:te,sampleCount:i,usage:L.RENDER_ATTACHMENT|L.TEXTURE_BINDING});return{color:s,depth:r,colorView:s.createView(),depthView:r.createView(),samples:i}}),this.#r)}releaseMultisample(){this.#e.destroy(this.#r?.color),this.#e.destroy(this.#r?.depth),this.#r=void 0}resolveDepth(e,t,i,o,s){let r=this.device;if(!this.#w){let c=r.createBindGroupLayout({entries:[{binding:0,visibility:B.FRAGMENT,texture:{sampleType:"depth",multisampled:!0}}]}),h=r.createShaderModule({code:xt,label:"depth resolve"});this.#w={layout:c,source:void 0,group:void 0,pipeline:r.createRenderPipeline({label:"depth resolve",layout:r.createPipelineLayout({bindGroupLayouts:[c]}),vertex:{module:h,entryPoint:"vertexMain"},fragment:{module:h,entryPoint:"fragmentMain",targets:[]},primitive:{topology:"triangle-list"},depthStencil:{format:te,depthWriteEnabled:!0,depthCompare:"always"}})}}let n=this.#i.begin(e,{colorAttachments:[],depthStencilAttachment:{view:i,depthLoadOp:"clear",depthClearValue:1,depthStoreOp:"store"}},"depth-resolve",o,s,"depth-resolve"),l=this.#w;l.source!==t&&(l.source=t,l.group=r.createBindGroup({layout:l.layout,entries:[{binding:0,resource:t}]})),n.setPipeline(l.pipeline),n.setBindGroup(0,l.group),n.draw(3),this.#i.end(n,!0),this.resetPassState()}colorFormat(e){return e==="target"?Le:e==="hdr"||e==="hdr-msaa"?Z:this.#d}passSamples(e){return e==="canvas"?this.#f:e==="hdr-msaa"?Re(Z):1}drawSkybox(e,t,i,o,s){let r=this.device,n="skybox/"+s;if(!Be(this.#Ne,o.viewProjectionMatrix))return;let l=this.#v.get(n);if(!l){this.#ce??=r.createBindGroupLayout({entries:[{binding:0,visibility:B.VERTEX|B.FRAGMENT,buffer:{}},{binding:1,visibility:B.FRAGMENT,texture:{viewDimension:"cube"}},{binding:2,visibility:B.FRAGMENT,sampler:{}}]});let d=r.createShaderModule({code:wt,label:"skybox"});l=r.createRenderPipeline({label:n,layout:r.createPipelineLayout({bindGroupLayouts:[this.#ce]}),vertex:{module:d,entryPoint:"vertexMain"},fragment:{module:d,entryPoint:"fragmentMain",targets:[{format:this.colorFormat(s)}]},primitive:{topology:"triangle-list"},depthStencil:{format:te,depthWriteEnabled:!1,depthCompare:"less-equal"},multisample:{count:this.passSamples(s)}}),this.#v.set(n,l)}this.#K??=this.#e.buffer(r,"internal",{size:80,usage:O.UNIFORM|O.COPY_DST});let c=new Float32Array(20);c.set(this.#Ne),c[16]=i,c[17]=s==="canvas"?0:1,c[18]=this.exposure,c[19]=this.#a==="aces"?2:this.#a==="reinhard"?1:0,r.queue.writeBuffer(this.#K,0,c);let h=this.textureCube(t),u=t.id+":"+t.version;(!this.#J||this.#J.key!==u)&&(this.#J={key:u,group:r.createBindGroup({layout:this.#ce,entries:[{binding:0,resource:{buffer:this.#K}},{binding:1,resource:h.view},{binding:2,resource:h.sampler}]})}),e.setPipeline(l),e.setBindGroup(0,this.#J.group),e.draw(3),this.#i.record(1),this.info.drawCalls++}get tiledLights(){return this.#u.tiledLights}set tiledLights(e){this.#u.tiledLights=!!e}get autoInstancing(){return this.#u.autoInstanceThreshold>1}set autoInstancing(e){this.#u.autoInstanceThreshold=e?8:0}measureFrame(e,t){if(this.#T)throw new E("WORLD3D_DISPOSED","renderer");return this.#i.capture(this.device,this.#b,e,t?.gpuTiming===!0)}pollFrameTimings(){this.#i.poll()}render(e,t,i){return this.#t?this.renderView(e,t,i):this.renderMeasuredView(e,t,i)}renderMeasuredView(e,t,i,o){let s=this.#i.current;if(!s)return this.renderView(e,t,i,o);s.view=o?"reflection":i?"offscreen":"main",s.viewIndex++;let r=performance.now();try{let n=this.renderView(e,t,i,o);return n&&o&&s.reflections.rendered++,n}finally{s.cpuMs+=performance.now()-r}}renderReflectionPass(e,t,i){return this.renderMeasuredView(e,t,i.target,i)}reuseReflection(e){let t=!this.#T&&!this.#b&&this.#D.get(e)?.version===e.version,i=this.#i.current;return t&&i&&i.reflections.reused++,t}renderView(e,t,i,o){if(this.#T)throw new E("WORLD3D_DISPOSED","renderer");if(this.#b)return!1;if(!o&&this.postProcess.enabled&&!this.#t)return this.renderPost(e,t,i);let s=this.device,r=this.#u,n=this.info,l=i?i.format!=="rgba16f"?"target":this.#c&&i===this.#s?.scene?"hdr-msaa":"hdr":"canvas";if(i?.isDisposed)throw new E("WORLD3D_DISPOSED","render target");let c=this.#o;this.#o=void 0,this.#Q=i,this.#a=pe(Xe(this.toneMapping,this.postProcess.enabled,o),i),r.build(e,t,o),this.#C++,this.#k=0,n.frame=r.frame,n.drawCalls=n.triangles=0,n.visited=r.stats.visited,n.culled=r.stats.culled,n.lightsDropped=r.stats.lightsDropped;let h=this.ensureShadowAtlas(),u=Je(this.#x,r,this.#$,this.shadowsEnabled&&(o?.shadows??!0),!0,this.#ze,t);this.#De=u.length;let d=e.environment&&!e.environment.isDisposed?this.textureCube(e.environment):void 0;Ke(this.#x,e,t,r,this.#ze,{exposure:this.exposure,toneMapping:this.#a,environmentMaxMip:d?.maxMip??0}),this.#x[ge.clipInfo+2]=this.viewport?this.viewport[2]:1,this.#x[ge.clipInfo+3]=this.viewport?this.viewport[3]:1;{let x=i?i.width:this.#n.getCurrentTexture().width,y=i?i.height:this.#n.getCurrentTexture().height,C=this.viewport,W=C?Math.max(Math.round(C[2]*x),1):x,U=C?Math.max(Math.round(C[3]*y),1):y,$=C?Math.round(C[0]*x):0,J=C?Math.max(y-Math.round(C[1]*y)-U,0):0,ie=Qe(this.#x,this.#V,r.tiledPointLights,t.viewProjectionMatrix,W,U,!0,$,J);ie>0&&s.queue.writeBuffer(this.#g,0,this.#V),this.info.lightsTiled=ie}s.queue.writeBuffer(this.#m,0,this.#x);let f=r.transparent.some(x=>x.material.softness>0),m=i?i.width:this.#n.getCurrentTexture().width,b=i?i.height:this.#n.getCurrentTexture().height;if(f&&(!this.#l||this.#l.texture.width!==m||this.#l.texture.height!==b)){let x=this.#e.prepare(()=>{let y=this.#e.texture(s,"targets",{size:[m,b],format:_e,usage:L.RENDER_ATTACHMENT|L.TEXTURE_BINDING}),C=this.#e.buffer(s,"internal",{size:128,usage:O.UNIFORM|O.COPY_DST});return{texture:y,view:y.createView(),buffer:C,group:s.createBindGroup({layout:this.#P,entries:[{binding:0,resource:{buffer:C}}]})}});this.#e.destroy(this.#l?.texture),this.#e.destroy(this.#l?.buffer),this.#l=x,this.#Re++}this.#be=f;let g=f?this.#l.view:h,p=(d?e.environment.id+":"+e.environment.version:"-")+(f?"|d"+this.#Re:"");(!this.#W||this.#Se!==p)&&(this.#W=s.createBindGroup({layout:this.#E,entries:[{binding:0,resource:{buffer:this.#m}},{binding:1,resource:h},{binding:2,resource:this.#me},{binding:3,resource:d?.view??this.#pe},{binding:4,resource:d?.sampler??this.#G},{binding:5,resource:this.#fe},{binding:6,resource:this.#ge},{binding:7,resource:g},{binding:8,resource:{buffer:this.#g}}]}),this.#Se=p);let T=r.opaque.length*(f?2:1)+r.transparent.length;for(let x of u)for(let y of x.casters)T+=Array.isArray(y.material)?Math.max(y.geometry.groups.length,1):1;if(T>this.#H){let x=this.#H;for(;x<T;)x*=2;let y=new ArrayBuffer(x*256),C=new Float32Array(y),W=new Int32Array(y),{buffer:U,group:$}=this.#e.prepare(()=>{let J=this.createObjectBuffer(x);return{buffer:J,group:this.createObjectGroup(J)}});this.#e.destroy(this.#L),this.#L=U,this.#ve=$,this.#X=y,this.#Ie=C,this.#Fe=W,this.#H=x}let M=s.createCommandEncoder();if(u.length>0){this.resetPassState();let x=this.#i.begin(M,{colorAttachments:[],depthStencilAttachment:{view:h,depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"store"}},"shadow",this.#$,this.#$,"shadow",this.#i.current?u.map(y=>y.tile):void 0);for(let y of u){let C=this.#ae[y.slot];if(!C){let W=this.#e.buffer(s,"shadows",{size:128,usage:O.UNIFORM|O.COPY_DST});C=this.#ae[y.slot]={buffer:W,group:s.createBindGroup({layout:this.#P,entries:[{binding:0,resource:{buffer:W}}]})}}s.queue.writeBuffer(C.buffer,0,y.matrix),x.setViewport(y.x,y.y,y.tile,y.tile,0,1),x.setScissorRect(y.x,y.y,y.tile,y.tile),x.setBindGroup(0,C.group);for(let W of y.casters)this.drawDepth(x,W)}this.#i.end(x)}if(f){let x=this.#l;s.queue.writeBuffer(x.buffer,0,t.viewProjectionMatrix),s.queue.writeBuffer(x.buffer,64,t.viewMatrix),this.resetPassState();let y=this.#i.begin(M,{colorAttachments:[],depthStencilAttachment:{view:x.view,depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"store"}},"depth-prepass",m,b,"depth-prepass"),C=this.viewport;if(C){let U=Math.max(Math.round(C[2]*m),1),$=Math.max(Math.round(C[3]*b),1),J=Math.min(Math.max(Math.round(C[0]*m),0),m-1),ie=Math.min(Math.max(b-Math.round(C[1]*b)-$,0),b-1);y.setViewport(J,ie,Math.min(U,m-J),Math.min($,b-ie),0,1)}y.setBindGroup(0,x.group);let W={fog:!1,environment:!1};for(let U of r.opaque)xe(U)&&this.draw(y,U,"scene-depth",W);this.#i.end(y)}let P=e.background,_=i?x=>x:Ve,D=Array.isArray(P)?[_(P[0]),_(P[1]),_(P[2]),1]:[0,0,0,(i||this.#N)&&!P?0:1],S,v,A,k,R,I=w(x=>!c||!se(x.material)?!0:(c.push(x),!1),"drawn");c&&(this.#A={fog:e.fog!==void 0,environment:d!==void 0});let z=r.transparent.some(x=>x.material.transmission>0&&x.material.shading==="standard"&&!(c&&se(x.material))),F=this.autoClear?"clear":"load";if(i){let x=this.target(i),y=l==="hdr-msaa"?this.#r:void 0;if(S=y?{view:y.colorView,resolveTarget:x.colorView,clearValue:D,loadOp:F,storeOp:"store"}:{view:x.colorView,clearValue:D,loadOp:F,storeOp:"store"},v=y?y.depthView:x.depthView,R=x.color,A=i.width,k=i.height,!v)throw new E("WORLD3D_INPUT_INVALID","the WebGPU backend requires render targets with depth")}else{let x=this.#n.getCurrentTexture(),y=this.canvasAttachments(x),C=x.createView();S=y.color?{view:y.color,resolveTarget:C,clearValue:D,loadOp:F,storeOp:"store"}:{view:C,clearValue:D,loadOp:F,storeOp:"store"},v=y.depth,R=x,A=x.width,k=x.height}this.resetPassState();let N=i&&i===this.#s?.mask?"outline-mask":"color",K=i?.depthTexture||z?"store":"discard",V=this.#i.begin(M,{colorAttachments:[S],depthStencilAttachment:{view:v,depthClearValue:1,depthLoadOp:"clear",depthStoreOp:K}},N,A,k,N),Y=this.viewport,G=w(()=>{if(!Y)return;let x=Math.max(Math.round(Y[2]*A),1),y=Math.max(Math.round(Y[3]*k),1),C=Math.min(Math.max(Math.round(Y[0]*A),0),A-1),W=Math.min(Math.max(k-Math.round(Y[1]*k)-y,0),k-1),U=Math.min(x,A-C),$=Math.min(y,k-W);V.setViewport(C,W,U,$,0,1),V.setScissorRect(C,W,U,$)},"frame");G();let ee={fog:e.fog!==void 0,environment:d!==void 0};V.setBindGroup(0,this.#W);for(let x of r.opaque)I(x)&&this.draw(V,x,l,ee);if(P instanceof $e&&!P.isDisposed&&(this.drawSkybox(V,P,e.backgroundIntensity,t,l),this.resetPassState(),V.setBindGroup(0,this.#W)),z){this.#i.end(V);let x=this.colorFormat(l),y=this.#Y.get(l);if(!y||y.texture.width!==A||y.texture.height!==k||y.texture.format!==x){this.#e.destroy(y?.texture);let C=this.#e.texture(s,"targets",{size:[A,k],format:x,usage:L.TEXTURE_BINDING|L.COPY_DST});this.#Y.set(l,y={texture:C,view:C.createView(),group:void 0,key:""})}(!y.group||y.key!==p)&&(y.group=s.createBindGroup({layout:this.#E,entries:[{binding:0,resource:{buffer:this.#m}},{binding:1,resource:h},{binding:2,resource:this.#me},{binding:3,resource:d?.view??this.#pe},{binding:4,resource:d?.sampler??this.#G},{binding:5,resource:y.view},{binding:6,resource:this.#ge},{binding:7,resource:g},{binding:8,resource:{buffer:this.#g}}]}),y.key=p),M.copyTextureToTexture({texture:R},{texture:y.texture},[A,k]),V=this.#i.begin(M,{colorAttachments:[{...S,loadOp:"load"}],depthStencilAttachment:{view:v,depthLoadOp:"load",depthStoreOp:i?.depthTexture?"store":"discard"}},"color",A,k,"transmission"),G(),this.resetPassState(),V.setBindGroup(0,y.group),this.#de=!0}for(let x of r.transparent)I(x)&&this.draw(V,x,l,ee);return this.#de=!1,this.#i.end(V),this.#k>0&&s.queue.writeBuffer(this.#L,0,this.#X,0,this.#k*256),s.queue.submit([M.finish()]),this.#i.submitted(M),this.#Q=void 0,this.prune(r.frame),n.programs=this.#v.size,n.geometries=this.#M.size,n.textures=this.#S.size,n.shadowMaps=u.length,!0}renderPost(e,t,i){if(i?.isDisposed)throw new E("WORLD3D_DISPOSED","render target");let o=i?void 0:this.#n.getCurrentTexture(),s=i?i.width:o.width,r=i?i.height:o.height,n=this.#s??=this.#e.prepare(()=>new he(this.device,this.#e,this.#i));n.scene.setSize(Math.max(s,1),Math.max(r,1));let l=this.postProcess.msaa?this.multisample(n.scene.width,n.scene.height):void 0;l||this.releaseMultisample(),this.info.postSamples=l?.samples??1;let c;if(et(this.postProcess)){n.mask.setSize(Math.max(s,1),Math.max(r,1));let b={layerMask:t.layerMask,override:e.overrideMaterial,background:e.background,shadows:this.shadowsEnabled,planes:e.clippingPlanes};t.layerMask=this.postProcess.outlineLayers,e.overrideMaterial=n.maskMaterial,e.background=[0,0,0],this.shadowsEnabled=!1,this.#t=!0;let g={...this.info};try{this.render(e,t,n.mask)&&(c=this.target(n.mask).colorView)}finally{this.#t=!1,t.layerMask=b.layerMask,e.overrideMaterial=b.override,e.background=b.background,this.shadowsEnabled=b.shadows,Object.assign(this.info,g)}}let h=this.#h;h.length=0,this.#o=h,this.#t=!0,this.#c=l!==void 0;try{if(!this.render(e,t,n.scene))return h.length=0,!1}finally{this.#o=void 0,this.#t=!1,this.#c=!1}let u=this.device.createCommandEncoder();l&&this.resolveDepth(u,l.depthView,this.target(n.scene).depthView,s,r);let d=i?this.target(i).colorView:o.createView(),f=i?i.format==="rgba16f"?Z:Le:this.#d,m=this.target(n.scene);this.info.drawCalls+=n.run(u,m.colorView,m.depthView,c,Ze(t),s,r,d,f,i!==void 0,st(this.postProcess,l?.samples??1,this.#j),i?.format==="rgba16f"?"none":this.toneMapping);try{h.length>0&&this.drawAfterPost(u,h,d,m.depthView,i)}finally{h.length=0}return this.device.queue.submit([u.finish()]),this.#i.submitted(u),!0}drawAfterPost(e,t,i,o,s){let r=s?s.format==="rgba16f"?"hdr":"target":"canvas-single";this.#Q=s,this.#C++,this.#k=0,this.resetPassState();let n=this.#i.begin(e,{colorAttachments:[{view:i,loadOp:"load",storeOp:"store"}],depthStencilAttachment:{view:o,depthLoadOp:"load",depthStoreOp:"discard"}},"color",s?.width??this.canvas.width,s?.height??this.canvas.height,"after-post"),l=this.viewport;if(l){let c=s?s.width:this.#n.getCurrentTexture().width,h=s?s.height:this.#n.getCurrentTexture().height,u=Math.max(Math.round(l[2]*c),1),d=Math.max(Math.round(l[3]*h),1),f=Math.min(Math.max(Math.round(l[0]*c),0),c-1),m=Math.min(Math.max(h-Math.round(l[1]*h)-d,0),h-1),b=Math.min(u,c-f),g=Math.min(d,h-m);n.setViewport(f,m,b,g,0,1),n.setScissorRect(f,m,b,g)}n.setBindGroup(0,this.#W);try{for(let c of t)this.draw(n,c,r,this.#A)}finally{this.#i.end(n),this.#Q=void 0}this.#k>0&&this.device.queue.writeBuffer(this.#L,0,this.#X,0,this.#k*256)}prune(e){if(e%ze===0){for(let[t,i]of this.#R)e-i.lastFrame<ze||(this.#e.destroy(i.gpu?.buffer),this.#R.delete(t));for(let[t,i]of this.#I)e-i.lastFrame<ze||(this.#e.destroy(i.buffer),this.#I.delete(t))}}async readRenderTargetPixels(e){if(e.format==="rgba16f")throw new E("WORLD3D_INPUT_INVALID","half-float targets cannot be read back as bytes");if(this.#T)throw new E("WORLD3D_DISPOSED","renderer");if(this.#b)throw new E("WORLD3D_CONTEXT_LOST","readback");let t=this.device,i=this.target(e),o=e.width,s=e.height,r=Math.ceil(o*4/256)*256,n=this.#e.buffer(t,"readback",{size:r*s,usage:O.COPY_DST|O.MAP_READ});try{let l=t.createCommandEncoder();l.copyTextureToBuffer({texture:i.color},{buffer:n,bytesPerRow:r,rowsPerImage:s},[o,s]),t.queue.submit([l.finish()]),await n.mapAsync(si);let c=new Uint8Array(n.getMappedRange()),h=new Uint8Array(o*s*4);for(let u=0;u<s;u++)h.set(c.subarray(u*r,u*r+o*4),u*o*4);return n.unmap(),h}catch(l){throw new E("WORLD3D_RESOURCE_FAILED","render target readback",l)}finally{this.#e.destroy(n)}}dispose(){if(!this.#T){this.#T=!0,this.cancelCompilation(),this.#he=new WeakMap,this.resetPassState(),this.#Le(),this.#i.reset(!1),this.#u.clear(),this.#s?.dispose(),this.#s=void 0,this.releaseMultisample(),this.#w=void 0;for(let e of[...this.#M.keys()])this.#M.get(e).unsubscribe(),this.releaseGeometry(e);for(let e of this.#S.values())e.unsubscribe(),this.#e.destroy(e.texture);for(let e of this.#D.values())e.unsubscribe(),this.#e.destroy(e.color),this.#e.destroy(e.depth);for(let e of this.#z.values())e.unsubscribe(),this.#e.destroy(e.buffer);for(let e of this.#R.values())this.#e.destroy(e.gpu?.buffer);for(let e of this.#I.values())this.#e.destroy(e.buffer);for(let e of this.#F.values())this.#e.destroy(e);this.#F.clear();for(let e of this.#ae)this.#e.destroy(e?.buffer);this.#S.clear(),this.#D.clear(),this.#z.clear(),this.#R.clear(),this.#I.clear(),this.#v.clear(),this.#oe.clear(),this.#e.destroy(this.#m),this.#e.destroy(this.#g),this.#e.destroy(this.#L),this.#e.destroy(this.#K),this.#e.destroy(this.#re),this.#e.destroy(this.#ne),this.#e.destroy(this.#Ce),this.#e.destroy(this.#Oe),this.#e.destroy(this.#se?.texture),this.#se=void 0;for(let e of this.#Y.values())this.#e.destroy(e.texture);this.#Y.clear(),this.#e.destroy(this.#q),this.#e.destroy(this.#B),this.#e.destroy(this.#U),this.#e.destroy(this.#l?.texture),this.#e.destroy(this.#l?.buffer),this.#l=void 0;try{this.#n.unconfigure()}catch{}this.#O&&this.device.destroy()}}};async function ji(a){let e=a?.canvas;if(!e||typeof e.getContext!="function")throw new E("WORLD3D_INPUT_INVALID","canvas");if(a.device)return new de(a,a.device,!1);let t=await zt(a.powerPreference);try{return new de(a,t,!0)}catch(i){throw t.destroy(),i}}w(ji,"createWebGPURenderer3D");export{de as WebGPURenderer3D,ji as createWebGPURenderer3D};
